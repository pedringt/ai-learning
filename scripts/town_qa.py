#!/usr/bin/env python3
"""Checks the town page (town.html) in a headless browser. Run with `make qa-town`.

What it checks, on the local files (it starts its own static server; nothing is deployed and no model is called):
  1. the page loads with no script or shader errors, by day and by night;
  2. the size of every file a first visit fetches, against the 10 MB budget in the art direction brief (the local
     server does not compress, so this is an upper bound on what a deployed page transfers);
  3. a guided walk reaches the door of every place without the town giving up on it (a walk the town cannot finish ends
     with the visitor placed at the door, so arriving alone proves nothing), six walks it used to give up on are walked
     as well, and the route planned between every pair of places keeps to the pavements: no walking along the road,
     one straight crossing, no long way round;
  4. the crossing signal turns red when the visitor stands on a crossing, and green again after;
  5. the bus waits at its stop and then drives on;
  6. clicking a parked car runs the officer sequence, ends back at Town Hall, and awards the Joyrider secret mission;
  7. one picture of each named camera view (window.__town.views), by day, plus the street by night;
  8. the Christmas decorations (town-src/04b-xmas.js): absent with the date pinned out of season, and with the date
     pinned to December 25 they are built, raise no errors by day or night, and leave Town Hall and the park reachable;
  9. on first entry the how-to-move prompt and the Town Hall card do not overlap.

The decorations depend on the date, so every check except "season" runs with them pinned off (town.html?xmas=off): the
reference pictures are of the undecorated town and match it all year. "season" loads the page a second time with the date
pinned to December 25 and saves its own pictures (xmas-*.png), which are for looking at and are not compared.

Pictures go to --out (default: a temporary folder, printed at the end). For the pictures the town is held still
(window.__town.still: the clock stops and people, traffic and wildlife are hidden), so two runs of one build give
the same pictures. Each is compared with the reference set in docs/qa/town-reference/ and the views that changed are
listed. A changed view is information, not a failure: looks change on purpose. After an intended change, look at the
pictures and run `make qa-town ARGS="--only pictures --update-reference"` to accept them. The comparison needs Pillow
(`pip install pillow`); without it the pictures are still taken.

It also prints how long the page took to become ready. That is this headless browser's time, with no graphics card:
it is useful for spotting a build that got much slower, and says nothing about a visitor's wait.

Needs Python Playwright with Chromium (`pip install playwright && playwright install chromium`). A headless browser
renders slowly, so the script runs the town's clock faster through window.__town.speed(); timings here say nothing
about frame rate on a real device. Use town.html?stats in a real browser for that.
"""
import argparse, asyncio, functools, http.server, json, os, socket, sys, tempfile, threading

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BUDGET_MB = 10.0
REF = os.path.join(ROOT, 'docs', 'qa', 'town-reference')
REF_SIZE = (550, 350)      # reference pictures are kept small: enough to see what changed, light in the repo
CHANGED_PCT = 1.0          # a view counts as changed when more than this share of its pixels differ clearly


def compare(path, name, update):
    """Returns None (no Pillow), 'new' (no reference yet), or the percentage of pixels that differ clearly."""
    try:
        from PIL import Image, ImageChops
    except ImportError:
        return None
    small = Image.open(path).convert('RGB').resize(REF_SIZE, Image.LANCZOS)
    ref = os.path.join(REF, name + '.jpg')
    if update:
        os.makedirs(REF, exist_ok=True); small.save(ref, quality=88); return 0.0
    if not os.path.exists(ref): return 'new'
    small.save(path + '.tmp.jpg', quality=88); small = Image.open(path + '.tmp.jpg').convert('RGB'); os.remove(path + '.tmp.jpg')   # same JPEG step as the reference
    d = ImageChops.difference(small, Image.open(ref).convert('RGB')).convert('L').point(lambda v: 255 if v > 30 else 0)
    return 100.0 * d.histogram()[255] / (REF_SIZE[0] * REF_SIZE[1])


def serve():
    s = socket.socket(); s.bind(('127.0.0.1', 0)); port = s.getsockname()[1]; s.close()
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a, **k): pass
    handler = functools.partial(Quiet, directory=ROOT)
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', port), handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, port


# The town reports a walk it could not finish as the analytics event town_walk_gave_up. Nothing is sent from a local server
# (site-analytics.js defines window.siteTrack on the production hosts only), so this stand-in records the event instead.
GAVE_UP = "window.__gaveUp=[];window.siteTrack=function(n,d){if(n==='town_walk_gave_up')window.__gaveUp.push(d&&d.place||'?')}"

# QA C-02 to C-04 (Dec 21): plans the route from every place's door to every other place (no walking: the visitor is set
# down at each door in turn, and put back afterwards) and returns the routes that break the Dec 11 rule (#760) that planned
# walks keep to the pavements and cross the street straight over. The road is |z| < 4.3, as in navGrid (town-src/05-people.js).
ROUTES = '''(function(){var T=window.__town,P=T.places,bad=[],x0=T.st.x,z0=T.st.z;
  P.forEach(function(a){P.forEach(function(b){if(a===b)return;T.st.x=a.door[0];T.st.z=a.door[1];T.walk(b.id);
    var r=T.route(),pts=[{x:a.door[0],z:a.door[1]}].concat(r),len=0,road=0,cross=0,why=null;
    for(var i=0;i<pts.length-1;i++){var p=pts[i],q=pts[i+1],L=Math.hypot(q.x-p.x,q.z-p.z),n=Math.max(1,Math.ceil(L/0.1)),on=0;
      for(var k=0;k<=n;k++)if(Math.abs(p.z+(q.z-p.z)*k/n)<4.3)on++;
      len+=L;road+=L*on/(n+1);if((p.z>0)!==(q.z>0))cross++}
    var same=(a.door[1]>0)===(b.door[1]>0),direct=Math.hypot(a.door[0]-b.door[0],a.door[1]-b.door[1]),end=r[r.length-1];
    if(!r.length)why='no route';
    else if(Math.hypot(end.x-b.door[0],end.z-b.door[1])>0.6)why='the route stops short of the door';
    else if(same&&road>0.5)why=road.toFixed(1)+' m along the road, same side of the street';
    else if(!same&&cross!==1)why=cross+' crossings';
    else if(!same&&road>11)why=road.toFixed(1)+' m on the road for one crossing';
    else if(len>1.4*direct+4)why='the long way round: '+len.toFixed(0)+' m for '+direct.toFixed(0)+' m';
    if(why)bad.push(a.id+' to '+b.id+' ('+why+')')})});
  T.st.x=x0;T.st.z=z0;T.walkTo(x0,z0);return bad})()'''


async def run(out, only, update=False):
    from playwright.async_api import async_playwright
    srv, port = serve(); base = 'http://127.0.0.1:%d/town.html' % port; url = base + '?xmas=off'
    results = []  # (name, passed, detail)

    def want(name): return not only or name in only
    def add(name, ok, detail=''): results.append((name, ok, detail)); print(('PASS  ' if ok else 'FAIL  ') + name + ('  ' + detail if detail else ''), flush=True)
    def info(name, detail): print('INFO  ' + name + '  ' + detail, flush=True)

    async with async_playwright() as p:
        b = await p.chromium.launch(headless=True); pg = await b.new_page(viewport={'width': 1100, 'height': 700})
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
        pg.on('console', lambda m: m.type == 'error' and errs.append(m.text[:300]))
        await pg.add_init_script(GAVE_UP)

        await pg.goto(url, timeout=300000, wait_until='domcontentloaded')
        await pg.wait_for_function('window.__town&&__town.people.length>8', timeout=300000)
        await pg.wait_for_function("!document.getElementById('boot')", timeout=300000)
        info('load', 'ready after %.1f s in this headless browser (no graphics card: not a visitor\'s wait)' % (await pg.evaluate('window.__town.loadMs') / 1000))
        await pg.wait_for_timeout(12000)
        await pg.evaluate("document.getElementById('go').click()")   # the welcome box's own button, as a visitor closes it
        T = 'window.__town'

        async def until(js, secs):
            for _ in range(int(secs * 2)):
                if await pg.evaluate(js): return True
                await pg.wait_for_timeout(500)
            return False

        if want('prompt'):
            # QA C-06 (Dec 21): the Town Hall card opened on top of the how-to-move prompt (top left) for as long as it showed.
            # The welcome box has just closed, so the prompt is up for 9 seconds and the card is open: they must not overlap.
            seen, over = 0, None
            for _ in range(10):
                await pg.wait_for_timeout(500)
                r = await pg.evaluate('''(function(){var h=document.getElementById('hint'),c=document.getElementById('card'),cs=getComputedStyle(c);
                    if(!h.classList.contains('on')||cs.display==='none'||cs.visibility==='hidden')return null;var a=h.getBoundingClientRect(),b=c.getBoundingClientRect();
                    return [Math.round(Math.min(a.right,b.right)-Math.max(a.left,b.left)),Math.round(Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top))]})()''')
                if r:
                    seen += 1
                    if r[0] > 0 and r[1] > 0: over = r
            add('prompt', bool(seen and not over), 'the card covers %d x %d px of the prompt' % tuple(over) if over else
                'the prompt and the card were both showing and did not overlap' if seen else 'the prompt and the card were never showing together')
        if want('errors'):
            await pg.evaluate(T + '.setNight(1)'); await pg.wait_for_timeout(5000); await pg.evaluate(T + '.setNight(0)'); await pg.wait_for_timeout(2000)
            add('errors', not errs, '; '.join(errs[:3]))

        await pg.evaluate(T + '.speed(6)')
        if want('walks'):
            routes = await pg.evaluate(ROUTES)
            bad = []; await pg.evaluate('window.__gaveUp=[]')
            for pid, dx, dz in await pg.evaluate(T + '.places.map(p=>[p.id,p.door[0],p.door[1]])'):
                await pg.evaluate("%s.walk('%s')" % (T, pid))
                if not await until('Math.hypot(%s.st.x-(%s),%s.st.z-(%s))<0.9' % (T, dx, T, dz), 90): bad.append(pid)
            # QA C-01, C-03 (Dec 21): the walks the town used to give up on (pinned against a post on the south pavement, or sent
            # round the back of the buildings), each from the first place's door. She is put back where she stood afterwards.
            # The walk round the back is given up every time. The pin shows only now and then here: this browser draws few
            # frames a second, so each step she takes is longer than a visitor's. The planned-route audit above is the steady check.
            x0, z0 = await pg.evaluate('[%s.st.x,%s.st.z]' % (T, T))
            for frm, to in (('hall', 'exp'), ('exp', 'hall'), ('cases', 'park'), ('library', 'park'), ('post', 'park'), ('park', 'post')):
                dx, dz = await pg.evaluate('''(function(){var t=%s,a=t.places.find(function(p){return p.id==='%s'}),b=t.places.find(function(p){return p.id==='%s'});
                    t.st.x=a.door[0];t.st.z=a.door[1];t.walk(b.id);return b.door})()''' % (T, frm, to))
                if not await until('Math.hypot(%s.st.x-(%s),%s.st.z-(%s))<0.9' % (T, dx, T, dz), 90): bad.append(frm + ' to ' + to)
            await pg.evaluate('(function(){var t=%s;t.st.x=%s;t.st.z=%s;t.walkTo(t.st.x,t.st.z)})()' % (T, x0, z0))
            gave = await pg.evaluate('window.__gaveUp')   # these arrive too (placed at the door), which is why arriving is not enough
            why = (['did not arrive: ' + ', '.join(bad)] if bad else []) + (['gave up on the way to: ' + ', '.join(gave)] if gave else []) \
                + (['%d of 90 planned routes leave the pavements: %s' % (len(routes), '; '.join(routes[:4]))] if routes else [])
            add('walks', not why, '. '.join(why) if why else 'every place reached with no walk given up; all 90 planned routes keep to the pavements')
        if want('signal'):
            sx = await pg.evaluate(T + '.signals[0].x')  # stand the visitor on the first crossing, with nowhere to walk to
            await pg.evaluate('(function(){var t=%s;t.st.x=%s;t.st.z=0;t.walkTo(t.st.x,t.st.z)})()' % (T, sx))
            red = await until(T + '.signals[0].red===1', 15)
            await pg.evaluate('(function(){var t=%s;t.st.x=0;t.st.z=9;t.walkTo(0,9)})()' % T)
            green = await until(T + '.signals[0].red===0', 15)
            add('signal', red and green, 'red on the crossing: %s, green after leaving: %s' % (red, green))
        if want('bus'):
            bx = '(function(){var c=%s.cars;return c[c.length-1].position.x})()' % T
            # Start the bus on a new lap. It stops once per lap (town-src/04-nature.js): the flag clears only past x=60, and its
            # waiting time runs down only at the stop. Moved to -30 after it had already stopped on its own during the earlier
            # checks it drove straight past, and moved while it was waiting it never drove at all.
            await pg.evaluate('(function(){var t=%s,c=t.cars;t.bus(65);c[c.length-1].userData.dwell=0})()' % T); await pg.wait_for_timeout(1500)
            await pg.evaluate(T + '.bus(-30)')
            stopped = await until('(function(){var c=%s.cars,g=c[c.length-1];return g.position.x<-48&&g.position.x>-53&&g.userData.dwell>0&&g.userData.sim.v<0.1})()' % T, 40)
            if stopped and out: await pg.evaluate(T + ".view('busstop')"); await pg.wait_for_timeout(2500); await pg.screenshot(path=os.path.join(out, 'bus-at-stop.png'), timeout=180000); await pg.evaluate(T + '.view(null)')
            left = stopped and await until(bx + '<-58', 60)
            add('bus', bool(stopped and left), 'stopped at the stop: %s, drove on: %s' % (stopped, bool(left)))
        if want('car'):
            await pg.evaluate(T + '.speed(1)')
            await pg.evaluate('(function(){var t=%s;t.st.x=44.4;t.st.z=5.2;t.walkTo(44.4,5.2)})()' % T); await pg.wait_for_timeout(3000)
            pt = None
            for _ in range(60):  # wait for the camera to settle, then click the parked pickup at x=40
                a = await pg.evaluate('(function(){var v=new THREE.Vector3(40,0.9,3.2).project(%s.camera);return [(v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight]})()' % T)
                if pt and 100 < a[0] < 1000 and 100 < a[1] < 600 and abs(a[0] - pt[0]) < 1.5 and abs(a[1] - pt[1]) < 1.5: pt = a; break
                pt = a; await pg.wait_for_timeout(1000)
            await pg.mouse.click(pt[0], pt[1])
            await pg.evaluate(T + '.speed(3)')
            said = await until("document.getElementById('say').classList.contains('on')||getComputedStyle(document.getElementById('say')).opacity>0.5", 60)
            hx, hz = await pg.evaluate("(function(){var p=%s.places.filter(function(q){return q.id==='hall'})[0];return p.door})()" % T)
            back = await until('Math.hypot(%s.st.x-(%s),%s.st.z-(%s))<2.5' % (T, hx, T, hz), 80)
            # Dec 10: the Joyrider secret mission is awarded once the officer has walked the visitor back
            joy = await until("(JSON.parse(localStorage.getItem('cs-town-missions')||'{}').car===1)", 20)
            add('car', bool(said and back and joy), 'officer spoke: %s, back at Town Hall: %s, Joyrider awarded: %s' % (said, back, joy))
        await pg.evaluate(T + '.speed(1)')
        if want('pictures') and out:
            # the page's own panels are kept out of the pictures (a style rule, because the page re-shows the place card every frame)
            await pg.add_style_tag(content='#top,#tools,#hint,#mini,#missionsBtn,#card,#itemCard,#say,#toast,#placeTitle,#going,#debug{opacity:0!important}')
            changed, fresh, same, pil = [], [], 0, True
            await pg.evaluate(T + '.still(true)')
            for name in await pg.evaluate(T + '.views'):
                night = name == 'night'
                if night:  # the change to night is eased over time, so let the clock run for it
                    await pg.evaluate(T + '.still(false)'); await pg.evaluate(T + '.setNight(1)'); await pg.wait_for_timeout(6000); await pg.evaluate(T + '.still(true)')
                await pg.evaluate("%s.view('%s')" % (T, name)); await pg.wait_for_timeout(3000)
                f = os.path.join(out, 'view-%s.png' % name)
                await pg.screenshot(path=f, timeout=180000)
                if night: await pg.evaluate(T + '.still(false)'); await pg.evaluate(T + '.setNight(0)'); await pg.wait_for_timeout(6000); await pg.evaluate(T + '.still(true)')
                c = compare(f, name, update)
                if c is None: pil = False
                elif c == 'new': fresh.append(name)
                elif c > CHANGED_PCT: changed.append('%s (%.1f%%)' % (name, c))
                else: same += 1
            await pg.evaluate(T + '.still(false)')
            add('pictures', True, out)
            if not pil: info('compare', 'skipped: Pillow is not installed (pip install pillow)')
            elif update: info('compare', 'reference pictures written to docs/qa/town-reference/')
            else: info('compare', '%d views match the reference' % same + ('; changed: ' + ', '.join(changed) if changed else '') + ('; no reference yet: ' + ', '.join(fresh) if fresh else ''))
            late = [e for e in errs]
            if want('errors') and late and all(r[0] != 'errors' or r[1] for r in results): add('errors (during the run)', False, '; '.join(late[:3]))
        if want('weight'):  # measured last, so the people and surface textures that arrive late are counted
            await pg.wait_for_timeout(20000)
            mb = await pg.evaluate("(function(){var n=0;performance.getEntriesByType('resource').concat(performance.getEntriesByType('navigation')).forEach(function(e){n+=e.encodedBodySize||0});return n})()") / 1e6
            add('weight', mb < BUDGET_MB, '%.2f MB of files fetched, uncompressed sizes (budget %.0f MB)' % (mb, BUDGET_MB))
        if want('season'):
            off = await pg.evaluate(T + '.xmas')
            pg2 = await b.new_page(viewport={'width': 1100, 'height': 700}); errs2 = []
            pg2.on('pageerror', lambda e: errs2.append(str(e)[:300]))
            pg2.on('console', lambda m: m.type == 'error' and errs2.append(m.text[:300]))
            await pg2.add_init_script(GAVE_UP)
            await pg.close()
            await pg2.goto(base + '?xmas=2026-12-25', timeout=300000, wait_until='domcontentloaded')
            await pg2.wait_for_function('window.__town&&__town.people.length>8', timeout=300000)
            await pg2.wait_for_function("!document.getElementById('boot')", timeout=300000)
            await pg2.wait_for_timeout(12000)
            await pg2.evaluate("document.getElementById('intro').style.display='none'")
            on = await pg2.evaluate(T + '.xmas')
            jan2 = await pg2.evaluate(T + ".xmasAt(Date.parse('2027-01-02T08:00:00Z'))")   # midnight Pacific
            jan1 = await pg2.evaluate(T + ".xmasAt(Date.parse('2027-01-02T07:59:00Z'))")
            await pg2.evaluate(T + '.setNight(1)'); await pg2.wait_for_timeout(5000)
            if out:
                await pg2.add_style_tag(content='#top,#tools,#hint,#mini,#missionsBtn,#card,#itemCard,#say,#toast,#placeTitle,#going,#debug{opacity:0!important}')
                await pg2.evaluate(T + '.still(true)')
                for name, cam in (('tree', [-24, 6, -4, -32.4, 5, 13]), ('street', [0, 14, 26, 0, 1, -2]), ('hall', [-24, 5, -5, -24, 4, 10])):
                    await pg2.evaluate('%s.freeCam(%s)' % (T, json.dumps(cam))); await pg2.wait_for_timeout(2500)
                    await pg2.screenshot(path=os.path.join(out, 'xmas-%s-night.png' % name), timeout=180000)
                await pg2.evaluate(T + '.freeCam(null)'); await pg2.evaluate(T + '.still(false)')
            await pg2.evaluate(T + '.setNight(0)'); await pg2.wait_for_timeout(2000)
            routes2 = await pg2.evaluate(ROUTES)   # the decorations add things to walk round: the routes must still keep to the pavements
            await pg2.evaluate(T + '.speed(6)'); bad = []
            for pid in ('park', 'hall'):
                dx, dz = await pg2.evaluate("%s.places.filter(function(q){return q.id==='%s'})[0].door" % (T, pid))
                await pg2.evaluate("%s.walk('%s')" % (T, pid))
                ok = False
                for _ in range(180):
                    if await pg2.evaluate('Math.hypot(%s.st.x-(%s),%s.st.z-(%s))<0.9' % (T, dx, T, dz)): ok = True; break
                    await pg2.wait_for_timeout(500)
                if not ok: bad.append(pid)
            bad += ['gave up: ' + g for g in await pg2.evaluate('window.__gaveUp')] + ['route ' + r for r in routes2[:4]]
            good = (not off['on'] and off['bulbs'] == 0 and on['on'] and on['bulbs'] > 1000 and jan1 is True and jan2 is False and not errs2 and not bad)
            add('season', good, 'off: %d lights; December 25: %d lights in %d meshes; down at midnight Pacific on January 2: %s; errors: %s; walks failed: %s'
                % (off['bulbs'], on['bulbs'], on['meshes'], jan1 is True and jan2 is False, '; '.join(errs2[:3]) or 'none', ', '.join(bad) or 'none'))
        await b.close()
    srv.shutdown()
    return results


def main():
    ap = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    ap.add_argument('--out', help='folder for the pictures (default: a new temporary folder)')
    ap.add_argument('--only', nargs='*', help='run only these checks: prompt errors weight walks signal bus car pictures season')
    ap.add_argument('--update-reference', action='store_true', help='save this run\'s pictures as the reference set (after looking at them)')
    a = ap.parse_args()
    out = a.out or tempfile.mkdtemp(prefix='town-qa-'); os.makedirs(out, exist_ok=True)
    try:
        import playwright  # noqa: F401
    except ImportError:
        print('Python Playwright is not installed: pip install playwright && playwright install chromium'); sys.exit(2)
    results = asyncio.run(run(out, set(a.only or []), a.update_reference))
    failed = [r for r in results if not r[1]]
    print('\n%d checks, %d failed. Pictures: %s' % (len(results), len(failed), out))
    sys.exit(1 if failed else 0)


if __name__ == '__main__':
    main()
