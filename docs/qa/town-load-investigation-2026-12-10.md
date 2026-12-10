# Why /town is slow to open — investigation, 10 Dec 2026

Read-only. Nothing changed, no issue opened. Measured against production `main 839bd7d`.

Prompted by a report that the town "wouldn't open" at ~2:30am PT on Dec 10, relayed from the
session watching the analytics.

## First: two corrections to the relayed findings

**`assets/models/convert.json` is not a build artefact.** It is the convertible car. It is
fetched by `town-src/03-street.js:128` along with `sedan`, `muscle`, `hatch` and `pickup`.
Deleting it would remove a car from the street.

**Converting the people to GLB is probably not the largest win.** It is the largest *byte*
saving, but bytes are not what the wait is made of. Blocking all seven people models outright:

| | transferred | time to ready |
|---|---|---|
| normal | 5135 KB | 28630 ms |
| people blocked | 3964 KB | 25632 ms |

23% of the bytes removed bought 10% of the time. (Headless numbers — see the caveat below —
but the *ratio* is measured under identical conditions.)

## What a first visit costs

5.0 MB over the wire, 61 requests, on an empty cache. Uncompressed 8.7 MB against the 10 MB
budget in `tools/town/test/town-weight.test.js`.

| group | over the wire | note |
|---|---|---|
| webp (30 files) | 2.2 MB | biggest group; mostly baked shading and people skins |
| people json (7) | 1.17 MB | **on the critical path** — the loading screen waits for these |
| glb (12) | 1.2 MB | already meshopt-compressed |
| js (6) | 0.3 MB | three.js r128 is 589 KB raw, 0.15 MB compressed |
| car json (5) | 0.26 MB | compresses well (74%), unlike the people (42%) |

## The caveat that makes most timings here useless

Headless Chrome has no GPU. It rasterises in software, so absolute load times from this
investigation are inflated roughly tenfold: I measured 21–29 s where the same page measures
~2.1 s warm on a real machine. **No absolute number in this document is a user-facing number.**
Only the ratios and the byte counts are trustworthy.

This is the same class of trap as the rAF-throttling one: timing the town needs a visible,
fronted tab on real hardware.

## What is actually on the critical path

`bootStep(1)` registers something the loading screen waits for; `bootStep()` completes it.
The screen waits for ground textures, buildings, plants — and all seven dressed people
(`05-people.js:217-221`). The 12-second timer there is a **backstop, not a floor**: the step
also completes via `Promise.all(...).then(peopleIn)` as soon as the people are dressed.

Blocking people is safe by construction — `dressPerson(...).then(ok,ok)` resolves on failure,
so a failed fetch cannot hang the loading screen.

## Three real gaps, independent of speed

**1. The 45-second watchdog has no error state.** `town.html:229` removes the loading screen
unconditionally:

```html
<script>setTimeout(function(){var b=document.getElementById('boot');if(b)b.remove()},45000)</script>
```

If the town is not ready, the visitor is dropped into a partially built scene with no
explanation and no offer of the classic site. On a slow device that is exactly what
"it wouldn't open" looks like, and nothing anywhere records it.

**2. There is no load-health signal at all.** `town_entered` and `town_load` both fire on the
Explore click (`06-play.js:69`). Returning visitors skip the intro entirely
(`06-play.js:75`, `sv.seen`), so neither event ever fires for them however the load goes.
Absence of `town_load` therefore says nothing about whether loading succeeded. I shipped
these events on Dec 9 described as "how many who open /town actually go in" — that is
first-time visitors only, and I should have said so.

**3. Good news: no-WebGL is handled.** `01-setup.js:3-5` catches a failed renderer, removes the
loading screen, and opens the directory with "3D is not available on this device, so here is
the directory instead." A device too old for WebGL gets a clean fallback, not a hang.

## On the 2:30am report

Not diagnosable from here, and I would not guess. Her device and browser are unknown; the
Umami gap is ambiguous because the loader honours GPC/DNT, so Firefox, Brave, DuckDuckGo and
content blockers are invisible to it. A visitor who waited through the 45-second watchdog
would leave no trace either way.

## Options

**A. Make the failure visible and measurable, before optimising anything.**
Replace the silent 45-second removal with a message and a way out ("still loading — open the
classic site"), and fire a load event at `bootDone` rather than on the Explore click so
returning visitors count too. Small, low-risk, and converts an invisible failure into a
reported one.

**B. People JSON to GLB.** The machinery exists (buildings already use meshopt + GLTFLoader).
~1.2 MB down to perhaps 0.4 MB. Real, but the A/B above says the time saving is modest.

**C. Stop making the loading screen wait for the people.** The town would appear sooner and
the people would pop in afterwards. That is a *look* trade-off, deliberately chosen once
already (`05-people.js:216`), so it is Paige's call, not a technical one.

**D. Trim the images.** 30 webp files, 2.2 MB, the single biggest group. Needs a file-by-file
look at dimensions and quality.

## Recommendation

**A first, then re-measure, then choose between B, C and D.**

Three real data points (`0-3s`, `3-6s`, `6-12s`) and one unconfirmed report are not enough to
aim at. B is a few hours of work against a number I cannot currently predict, and my own
measurement suggests it would disappoint. A is small, makes the next decision an informed one,
and fixes a genuine UX hole whether or not the town is ever made faster.
