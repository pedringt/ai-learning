// The loading screen's bar (QA C-05, Dec 21). The screen lifts only when the first frame has been drawn AND every arrival is
// in. The bar used to fill on the first drawn frame alone; on a slow connection that frame is drawn at the 6 second limit with
// most files still to come, so the bar sat at 100% for another 5 to 15 seconds.
// These tests run the two real functions (barSet and bootBar, lifted out of town-src/02-buildings.js) against a stand-in
// page, so they fail if the bar can read full while the screen is still waiting, or if it can move backwards.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const SRC = fs.readFileSync(path.join(__dirname, '..', '..', '..', 'town-src', '02-buildings.js'), 'utf8');

function fn(name) {
  const i = SRC.indexOf('function ' + name + '(');
  assert.ok(i >= 0, name + ' is in town-src/02-buildings.js');
  let depth = 0;
  for (let k = SRC.indexOf('{', i); k < SRC.length; k++) {
    if (SRC[k] === '{') depth++;
    else if (SRC[k] === '}' && --depth === 0) return SRC.slice(i, k + 1);
  }
  throw new Error('could not read ' + name);
}

// n arrivals expected; warm: a first visit, where the shader warm-up (#770) is running and reports its own progress
function page(n, warm) {
  const em = { style: {} };
  const frames = [];
  const ctx = {
    BOOT: { n, d: 0, s: 0, end: 0, t0: 0 },
    WARM: warm ? { p: 0, prog() { return this.p; } } : null,
    document: { getElementById: () => ({ querySelector: () => em }) },
    requestAnimationFrame: (f) => { frames.push(f); return frames.length; },
  };
  vm.createContext(ctx);
  vm.runInContext(fn('barSet') + '\n' + fn('bootBar'), ctx);
  return {
    ctx,
    // one step of the page: progress is recorded, then the next drawn frame hands the bar its target
    draw() { ctx.bootBar(); while (frames.length) frames.shift()(); return this.bar(); },
    bar() { const m = /scaleX\(([\d.]+)\)/.exec(em.style.transform || ''); return m ? Number(m[1]) : 0; },
    // what frame() in 06-play.js does when it draws the first frame
    firstFrame() { ctx.BOOT.s = 1; if (ctx.WARM) { ctx.BOOT.warm = { made: 1 }; ctx.WARM = null; } },
  };
}

for (const warm of [true, false]) {
  const who = warm ? 'first visit (shader warm-up running)' : 'repeat visit (no warm-up)';

  test(`slow connection, ${who}: the bar is not full while arrivals are still outstanding`, () => {
    const p = page(10, warm);
    p.ctx.BOOT.d = 3; p.draw();
    if (warm) p.ctx.WARM.p = 1;
    p.firstFrame();                       // the 6 second limit: drawn with 7 of 10 arrivals still to come
    const seen = [p.draw()];
    assert.ok(seen[0] < 1, `bar reads ${seen[0]} with 3 of 10 arrivals in`);
    assert.ok(seen[0] <= 0.95);
    assert.ok(!p.ctx.BOOT.fin, 'the bar has not been finished');
    for (let d = 4; d <= 9; d++) { p.ctx.BOOT.d = d; seen.push(p.draw()); assert.ok(seen[seen.length - 1] < 1, `bar reads full with ${d} of 10 in`); }
    assert.ok(seen[seen.length - 1] > seen[0], 'the bar keeps moving as the rest arrives');
    p.ctx.BOOT.d = 10;
    assert.strictEqual(p.draw(), 1, 'the bar fills when the last arrival is in');
  });

  test(`fast connection, ${who}: everything is in before the first frame, and that frame fills the bar`, () => {
    const p = page(10, warm);
    p.ctx.BOOT.d = 10;
    if (warm) p.ctx.WARM.p = 0.5;
    assert.ok(p.draw() < 1, 'not full before the first frame is drawn');
    p.firstFrame();
    assert.strictEqual(p.draw(), 1);
  });

  test(`${who}: the bar never moves backwards`, () => {
    const p = page(10, warm);
    let last = 0;
    const step = (what) => { const b = p.draw(); assert.ok(b >= last, `bar went from ${last} to ${b} at: ${what}`); last = b; };
    step('start');
    for (let d = 1; d <= 4; d++) { p.ctx.BOOT.d = d; if (warm) p.ctx.WARM.p = d / 8; step(`arrival ${d}`); }
    p.firstFrame(); step('first frame, warm-up cut short');
    for (let d = 5; d <= 10; d++) { p.ctx.BOOT.d = d; step(`arrival ${d}`); }
    assert.strictEqual(last, 1);
  });
}
