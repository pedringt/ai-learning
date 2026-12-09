# Town QA

How to test Context Switch Town (`/town`, source `town.html`). The town is on `staging` only. A QA or review request is
read-only: report findings, do not fix them, until Paige authorises fixes.

Findings go in [town-findings.md](town-findings.md), one row each, with the next free ID.

## 1. Automated pass

```bash
make qa-town
```

Starts its own local server, makes no deploy and no model call. It checks: script and shader errors by day and night,
bytes transferred against the 10 MB budget, a guided walk to every place, the crossing signal, the bus stop, the
parked-car sequence, and it saves one picture per named camera view. A headless browser renders slowly, so its
timings say nothing about frame rate on a real device (see section 4).

Run it before any manual pass. Do not spend a reviewer's time on what it already covers.

## 2. Manual checklist

Work through every line. Mark each pass, fail (with a finding ID), or not tested (say why).

**Arrival**
- [ ] Loading screen shows, then fades; no flat grey frame, no abrupt change of look a few seconds in
- [ ] First visit: welcome dialog reads correctly, "Classic site" and the start button both work
- [ ] Return visit: resumes where the visitor left off

**Each place** (Town Hall, State, Tastemake, Project Health, Library, Case Study Office, Career Path, Post Office, Arcade, Park)
- [ ] Guided walk arrives at the door without passing through anything
- [ ] On arrival the visitor is visible and the building is framed; nothing large is in the way
- [ ] Card: correct name and text, every link opens the right page, item list present where the place has items
- [ ] Sign readable from the arrival view and after flipping the view
- [ ] Day and night

**Interiors** (State, Tastemake, Project Health, Post Office, Arcade, Library, Case Study Office)
- [ ] Every clickable object opens an item card with a working link
- [ ] Nothing floating, clipping through a wall, or unreadable; furniture visible at night

**Movement**
- [ ] One held arrow key walks in a straight line; the camera settles when the visitor stops
- [ ] Fences, hedges, benches, posts, pots, parked and moving cars, the kiosk and the pier are solid
- [ ] Passers-by and the visitor do not walk through each other
- [ ] Click-to-walk on open ground, on the minimap, and to a building

**Camera**
- [ ] Drag to both tilt limits, zoom fully in and out, flip (Q), reset (R)
- [ ] The visitor is never hidden with no way back; reset always recovers a usable view
- [ ] The place card does not cover the visitor or jump about

**Street life**
- [ ] Parked car: walk to the door, door opens, get in, officer walks over, dialogue line, back at Town Hall
- [ ] Crossing signal turns red when the visitor steps up; cars wait and do not honk
- [ ] Bus stops at the shelter, waits, drives on; cars behind it wait

**Controls and pages**
- [ ] Top bar, Directory, Skills, Missions, minimap, hint text, toasts, "Exit town"
- [ ] Keyboard only: focus order is sensible, Escape closes what is open
- [ ] Opening "More controls" does not move the card

**Phone width (390 px, touch)**
- [ ] Nothing overlaps in the header; no text cut off
- [ ] Card arrives as a bar and opens; tap targets are large enough

**Fallbacks**
- [ ] Reduced motion: no camera sweeps or leaning
- [ ] No WebGL: the Directory fallback shows

**Rules from the art direction brief** (check on any change that adds content)
- [ ] Nothing names, copies or traces a game; no real brands, vehicle makes or recognisable people
- [ ] Every downloaded asset has a row in `ASSETS.md` with source, licence and date

## 3. What a headless or automated pass cannot judge

Say so in the report instead of guessing: frame rate and smoothness, real phones and tablets, Safari and Firefox,
sound, screen readers, and whether something simply looks good.

## 4. Real-device spot check (about five minutes per device)

Needs a build that has the `?stats` readout. Open the town with `?stats` added to the address
(for example `https://ai-learning-git-staging-cairn10.vercel.app/town?stats`). A small readout appears bottom left.

On each device (a laptop, a phone, and Safari on one of them):
1. Note "ready after" (target: about 4 s).
2. Walk the length of the street and note the frame rate and "slowest frame" (target: 30 fps or better; flag anything under 20).
3. Go inside the Library and the Arcade and note the frame rate again.
4. Switch to night and repeat step 2.
5. Note the quality step shown: if it drops, the page is already lowering quality to keep up.

Record the device, browser, and the five numbers as a finding only if a target is missed; otherwise add one line
under "Device checks" in the findings file.
