# Production smoke test — 9 Dec 2026

Against `main d39be02` (the release earlier today). Read-only: nothing was changed, and no
production demo data was touched. The project pointer was deliberately left alone, since it is
shared with anyone else on the live site.

## Summary

| Area | Result |
|---|---|
| Pages and links | pass |
| State app | pass |
| Project Health | pass |
| Town — signs | **2 defects** |
| Town — walking | **1 defect** |

---

## Defect 1 — the signal pole runs through both street-name signs

**Where:** both crossings, `x = -24` and `x = 17`.
**Severity:** cosmetic, but it is on the two signs a visitor reads most, and it is unmissable.

The blades are centred on the pole's own axis, so the pole passes through the middle of the
lettering rather than the sign hanging off it. In `town-src/04-nature.js`:

```js
blade('Main St', px, 3.5, pz, 0);
blade('Palm Ave', px, 3.14, pz, Math.PI/2)
```

`px, pz` is the signal pole's position, and `blade()` builds a 1.5 x 0.3 box centred there. It is a
true intersection, not an occlusion from one angle — the geometry overlaps at every angle.

**Fix:** shift each blade along its own length so it starts at the pole and extends outward —
roughly `px + 0.85` for Main St and `pz + 0.85` for Palm Ave, each keeping its current rotation.

## Defect 2 — palms stand in front of two signs

**Where:** the Fountain Park ground sign (around `-51.6, 17.6`), and the "Welcome to Context
Switch" sign as seen from the `west` view.

A palm trunk covers part of "Fountain Park", and a frond hangs across "Welcome to". Unlike
defect 1 I did not confirm these intersect — they may only be in front from these angles. Either
way the sign is partly unreadable from the angle a visitor arrives at.

The existing palm-hiding rule does not help here: it only hides a palm standing between the
camera and the visitor, not one between the camera and a sign.

## Defect 3 — walking to the arcade stops partway

**Severity:** this one is functional. One of the ten places cannot reliably be reached.

Walking to the arcade from the far side of town stops in the roadway around `x = 20, z = -3.5` —
just past the `x = 17` crossing, mid-road — and the walk is abandoned. The status line clears, so
nothing tells the visitor the walk gave up.

Reproduced 3 times out of 4 from the default start or from Fountain Park. It *succeeded* on the
short hop from the Post Office (arrived `37.8, -6.7`), so it depends on the route, not the
destination.

**Likely cause, and it is probably mine from today.** The movement batch released this morning
added, in `town-src/06-play.js`:

```js
if (i >= colliders.length && path.length) { sl = 0; stopWalk() }
```

That cancels the walk outright when a *dynamic* obstacle — a car or the bus — blocks the path.
It was the fix for "if I click on a car that's driving I glitch and shake". The side effect is
that a car crossing her route cancels a long walk, and the arcade route crosses the road at
exactly the point where she stalls. Waiting for the obstacle to pass, or re-routing, would fix it
without bringing the shake back.

This is a hypothesis fitted to the evidence, not a confirmed trace.

---

## What passed

**Pages and links.** Every page and every internal link on the home page returns 200: 45 links
checked. Home 79 KB / 0.35 s, town 26 KB / 0.09 s, project health 82 KB / 0.11 s, town script
330 KB / 0.16 s, preview image 611 KB / 0.16 s. API healthy. (LinkedIn returns 999 to automated
requests — that is LinkedIn refusing bots, not a broken link.)

**State app.** All six views render with no `undefined`, `NaN` or `[object Object]` in the text;
no page errors and no failed requests. The Ask drawer opens with its five starter questions and
closes on Escape. The launcher hides while the drawer is open and comes back after. Open Items
shows 11.

One thing to look at, not necessarily wrong: the drawer has no `textarea` or text input until you
pick a starter question. If typing a free question is meant to be possible from the moment it
opens, it is not.

**Project Health.** Four tabs, no clipped project names, no "not connected" / "unavailable" /
"still finishing" text anywhere. No page errors, no failed requests. State still shows "Needs
attention", as agreed.

**Town, everything else.** Nine of ten places reached. All ten places present, no page errors
across six separate runs. Night mode, the pier view and the free camera all work. The other signs
are clean: Town Hall, Case Study Office, Career Path, Post Office, Tastemake, the bus stop.
