# Town QA

How to test Context Switch Town (`/town`). The page is `town.html`; its script lives in `town-src/*.js` and is joined into
`assets/town/town.js` by `make town-build` (run it after editing a source file: the JS tests fail if the built file is stale).
`make qa-town` compares its pictures with `docs/qa/town-reference/` and lists the views that changed (information, not a failure);
accept an intended change with `make qa-town ARGS="--only pictures --update-reference"`. The same check can be started by hand on
GitHub as the **Town QA** Action once the workflow is on `main`.
`/town?debug` shows a small testing menu: jump to a place, day or night, freeze motion, speed, flat view, finish or clear progress. The town is on `staging` only. A QA or review request is
read-only: report findings, do not fix them, until Paige authorises fixes.

Findings go in [town-findings.md](town-findings.md), one row each, with the next free ID.

## 1. Automated pass

```bash
make qa-town
```

Starts its own local server on a free port, makes no deploy and no model call, and takes roughly 10 to 12 minutes.
A pass is nine PASS lines and exit code 0: `9 checks, 0 failed. Pictures: <folder>`.

| Check | What it does |
|---|---|
| prompt | On first entry the how-to-move prompt (top left) and the Town Hall card are both showing and do not overlap |
| errors | Loads the page by day and by night and fails on any script or shader error |
| walks | A guided walk reaches the door of every place and the town gives up on none of them (a walk it cannot finish ends with the visitor placed at the door, so arriving alone proves nothing); six walks the town used to give up on are walked as well. Also plans the route between all 90 pairs of places and fails if one walks along the road, crosses more than once, or goes the long way round |
| signal | Stands the visitor on the first crossing: the signal goes red, then green again after leaving |
| bus | The bus waits at its stop, then drives on |
| car | Clicks the parked pickup, waits for the officer's line and the return to Town Hall |
| pictures | Saves one picture of each named camera view by day, plus the street by night |
| weight | Adds up every file a first visit fetches (uncompressed sizes, so an upper bound on what the deployed page transfers) against the 10 MB budget |
| season | Christmas decorations: none with the date pinned off; with the date pinned to December 25 they are built, raise no errors by day or night, Town Hall and the park are still reachable, and the 90 planned routes still keep to the pavements. Saves `xmas-*-night.png` for looking at |

Run part of it with `make qa-town ARGS="--only walks bus --out <folder>"`.

It runs the town's clock faster through a test hook. A headless browser renders slowly, so its timings say nothing
about frame rate on a real device (see section 4). The pictures are for looking at: two sets from the same build
differ a lot (moving people, cars, water), so they cannot be compared automatically yet (T-028).

**Seasonal decorations.** The Christmas decorations (`town-src/04b-xmas.js`, DEC-041) show from the day after Thanksgiving
until January 2, Pacific time, so the town looks different for five weeks a year. Every check except `season` loads
`town.html?xmas=off`, which keeps the reference pictures undecorated and comparable all year: do not update the reference
set from a decorated town. To look at either state by hand, add `?xmas=on`, `?xmas=off` or a date such as
`?xmas=2027-01-02` (noon Pacific that day) to the address. The override works on a local server and on the staging preview
only; the live site ignores it.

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
