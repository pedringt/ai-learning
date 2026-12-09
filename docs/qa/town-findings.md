# Town findings

One row per finding. IDs are never reused. Status: **open**, **fixed locally** (committed, not on staging),
**on staging** (60b481b, Dec 8), **could not reproduce**, **on hold**, **won't fix** (Paige's call only).
Severity: broken, looks wrong, friction, polish.

Sources: deep QA is the subagent review of the local build on 2026-12-08 (headless, about 1 frame a second, so nothing timing-dependent was judged). qa-town is the automated check. A and B are the two review passes Paige shared on 2026-12-08. P is Paige's own notes that day.

| ID | Sev | Finding | Source | Status | Note |
|---|---|---|---|---|---|
| T-001 | looks wrong | Career Path plaques are blank gold rectangles; order contradicts "oldest first"; sign crossbeam in front of them | A, B | on staging | 2d880e8. Plaques lettered, face the path, oldest first |
| T-002 | broken | Visitor passes through fences on guided walks | A, B | on staging | 22f447b. Fences, benches, posts, pots, bins are solid |
| T-003 | friction | Free camera can produce an unusable view with no way back | A | on staging | 2d880e8. Reset button (R) and reset on arrival (Paige's decision) |
| T-004 | friction | "See my work" leads to Case Study Office, whose card has no links on desktop | A | on staging | 2d880e8. Both cards list their items (Paige's decision) |
| T-005 | friction | Library books are small targets | A | on staging | 2d880e8. Every title listed in the card |
| T-006 | friction | Arcade machines do nothing when clicked | A | on staging | 2d880e8 |
| T-007 | looks wrong | Night lighting hides interiors; Tastemake screen very bright | A | on staging | 2d880e8 adds a room light. Screen brightness not changed; not checked in a picture |
| T-008 | broken | Holding one arrow key does not walk straight; camera stays crooked after stopping | B | on staging | 2d880e8. Not checked in a picture |
| T-009 | broken | Flower beds are walk-through | B | fixed locally | Beds are solid; all guided walks still arrive |
| T-010 | looks wrong | People walk through each other and the visitor | B, deep QA | fixed locally | Passers-by step aside for the visitor. People still pass through each other. Not checked in a picture |
| T-011 | broken | Clicking a car does nothing visible | B | could not reproduce | Works in automated runs and for Paige |
| T-012 | looks wrong | Visitor hidden behind a building, pin showing through the wall | B | fixed locally | Camera tips overhead when a building still hides the visitor at full lift |
| T-013 | looks wrong | Zoomed out at a low angle the camera ends up behind other buildings; palm trunks cover a third | B | open (by choice) | Paige wants a flat street-level view (Dec 8), so the camera no longer lifts when the view is pulled flat; it moves in closer instead. Reset view recovers |
| T-014 | looks wrong | At a door the visitor is cropped off the bottom; at full zoom-in they leave the screen | B | fixed locally | The lean into a room gives way when it would push the visitor off screen; checked at the Post Office and State |
| T-015 | polish | Zoomed in at a low angle the star pin fills the top of the screen | B | fixed locally | Pin shrinks as the camera closes in |
| T-016 | looks wrong | Place card covers the visitor and jumps between positions | B | fixed locally | The card moves aside when it would cover the visitor, and glides to a new spot instead of jumping. Not checked in motion |
| T-017 | broken | Phone header: controls hint overlaps the nav row at 375 px | B | on staging | 2d880e8. Not checked in a picture |
| T-018 | looks wrong | Doubled place titles over signs, a truck and an interior | fixed locally | Reproduced Dec 9: the large arrival title and the place card (same name) appeared together and overlapped. Paige: title first, then card. The card now waits until the title has faded. Order checked headless |
| T-019 | looks wrong | Abrupt look change a few seconds after load (flat grey pavement to pavers) | B | fixed locally | The loading screen now waits for the ground textures. Not confirmed by eye on a real first visit |
| T-020 | broken | Opening "More controls" pushes the card down so a click misses | B | on staging | 2d880e8 |
| T-021 | looks wrong | Car door opens but a closed door still shows; visitor slides through the car | P | on staging | 22f447b. Doorway not seen close up |
| T-022 | looks wrong | Palm fronds near the camera block the view | P | on staging | 22f447b |
| T-023 | looks wrong | Things between the camera and the visitor should clear | P | on staging | 22f447b. Not checked in a picture |
| T-024 | polish | Weeds look like stars | P | on staging | 22f447b. Removed |
| T-025 | friction | Tastemake sign hard to read; signs should differ | P | on staging | 2d880e8 |
| T-026 | polish | Friendlier faces | P | on hold | Paige, Dec 8: not sure it is worth it |
| T-027 | polish | Thin edge of the bus-stop sign shows a squashed "BUS" | internal | fixed locally | Plain edges on the bus-stop sign. Not checked in a picture |
| T-028 | friction | Pictures from two runs of the same build differ by 7 to 98% of pixels per view, so automatic picture comparison is not possible | qa-town | fixed locally | `__town.still(true)` stops the clock and hides people, traffic and wildlife; qa-town uses it for its pictures and compares them with `docs/qa/town-reference/`. Two runs of one build: 12 of 12 views match |
| T-029 | friction | In a headless browser the page spends about 27 s in one unbroken main-thread task building the town before the first frame | qa-town | fixed locally | Loading screen now stays up until the town is complete (Paige: "loading until done is good"). Measured on a cold start: screen lifts at about 7.3 s with no freeze after; repeat visit 2.0 s. First visit is still over the 4 s target. Untested: phone, Safari, Firefox, slow network |
| T-030 | broken | "Hands-on" achievement reads (0/1) and cannot be completed | deep QA | on staging | The bus code reused a variable name; introduced in 729a49e, never on staging |
| T-031 | broken | Parked hatchback outside the Case Study Office: the car sequence starts, then silently stops | deep QA | on staging | A litter bin blocked the walk to its door; bin moved. Not re-run on this car |
| T-032 | broken | Reduced motion: clicking a parked car walks the visitor over, then nothing happens | deep QA | on staging | Now shows the line only, with no walk or sequence. Not re-run under reduced motion |
| T-033 | broken | Car click boxes are lost when the car models load; stale boxes sit over empty road | deep QA | on staging | Boxes kept through the model swap; only parked cars are clickable |
| T-034 | looks wrong | Town Hall, flipped view: the roof hides the visitor | deep QA | fixed locally | Checked in a picture: flipped view now looks down past the hall |
| T-035 | looks wrong | Post Office arrival: the visitor is below the bottom edge of the screen | deep QA | fixed locally | Checked in a picture |
| T-036 | looks wrong | State at full zoom-in and high tilt: the visitor is far off screen | deep QA | fixed locally | Visitor stays at the bottom edge at full zoom and tilt |
| T-037 | friction | Library, default view: the card covers six books; a signal pole stands in the foreground | deep QA | fixed locally | Card sits in the bottom corner at the Library (Paige: move the card). Checked in a picture |
| T-038 | friction | Card item lists cut the last row mid-line with nothing to show they scroll | deep QA | on staging | Fade at the bottom edge of the list. Not checked in a picture |
| T-039 | looks wrong | Fountain Park arrival faces the street; the fountain is out of frame until flipped | deep QA | fixed locally | Arrival faces the fountain (Paige). Checked in a picture |
| T-040 | looks wrong | Career Path plaques unreadable at night; off the bottom of the screen when flipped | deep QA | fixed locally | Night: plaque faces glow a little. Flipped: the plaques turn on their posts to face the camera and the view aims at them. Checked in a picture. In the flipped view they read newest first from the left |
| T-041 | looks wrong | Car sequence: the visitor is not visible in the cab while seated | deep QA | fixed locally | Windows of the car you sit in go clear (Paige: show me in the seat). Not checked in a picture |
| T-042 | looks wrong | Phone: item card sits over the nav row and camera buttons; Directory buttons 60x21 px, links 17 px tall | deep QA | fixed locally | Item card sits low on phones; larger Directory tap targets. Not checked in a picture |
| T-043 | friction | No-WebGL fallback: Escape does not close the Directory; the sheet covers the nav | deep QA | on staging (Escape) / open (cover) | Not re-run without WebGL |
| T-044 | looks wrong | Zoomed out and tilted low on the south pavement, a building wall blocks the visitor | deep QA | open (by choice) | Same as T-013 |
| T-045 | friction | A walk freezes while a sheet is open; clicking the canvas closes the sheet and starts a walk; Escape does not cancel a walk; arrow keys always swallowed | deep QA | fixed locally | A click with a panel open only closes it; Escape stops a walk; a walk under way carries on behind an open panel; arrow, Page, Home and End keys scroll an open panel. Checked headless |
| T-046 | polish | New-tab arrow wraps alone onto a second line in three card links | deep QA | on staging | |
| T-047 | polish | Welcome dialog opens over an open Town Hall card; Skills links lack the arrow; "Mission complete" toast hard to read over the crosswalk; top-bar lettering overlaps signs in some views | deep QA | fixed locally | Welcome/card, Skills arrows, a dark plate behind toasts, and a soft dark fade behind the top-bar lettering |
| T-048 | note | "Exit town" target changes with the nearest place (at State it opens the State case page) | deep QA | fixed locally | Always the main site (Paige) |
| T-049 | looks wrong | A sign close to the camera fills the screen (Career Path sign from the road) | P | fixed locally | Signs within 9 m of the camera are not drawn |
| T-050 | looks wrong | A palm trunk in front of the visitor shows a hole punched through it | P | fixed locally | The whole trunk in line with the visitor clears. Not checked in a picture |
| T-051 | friction | Arrival camera swinging to a fixed side feels odd | P | fixed locally | Paige: do not turn me. Camera keeps its side except at Town Hall, Career Path and the park. Not tested |
| T-052 | bug | Cars stop for a visitor standing on the north pavement | P | fixed locally | Cars hold only while the visitor is on the roadway in their lane. Not re-walked |
| T-053 | looks wrong | Townspeople walk through each other | P | fixed locally | They step to opposite sides when they meet. Not checked in a picture |
| T-054 | bug | A tree at the foot of the pier blocked the way onto it | P | fixed locally | Sea grape moved from x=-21 to x=-29. Checked in a picture |
| T-055 | looks wrong | Faded patches on the visitor's jeans read as skin | P | fixed locally | Denim evened out in `visitor.webp` |
| T-056 | looks wrong | Getting out of the car, the visitor sinks into the road; the opened door looks shut | P | fixed locally | Rise while coming across; door panel placed on the body's real surface. Not confirmed in a picture |
| T-057 | friction | No flat street-level view; trackpad cannot tilt | P | fixed locally | Flat view allowed; two-finger scroll tilts, pinch zooms, mouse wheel zooms. Trackpad not testable headless |
| T-058 | polish | Street touches asked for by Paige (Dec 8): festoon lights over Main St, a welcome sign, a postcard rack, coin binoculars | P | fixed locally | Sign reads "WELCOME TO / CONTEXT SWITCH" and stands beside Town Hall; the Town Hall card opens on the other side so it does not cover it. Checked in pictures |
| T-059 | friction | Hint said "scroll to zoom", untrue on a trackpad | P | fixed locally | "Drag to turn and tilt. Scroll wheel or pinch to zoom." |
| T-060 | upkeep | `town.html` held 2,800 lines of script | P | fixed locally | Script split into `town-src/*.js`, joined by `make town-build` into `assets/town/town.js` (same code, one scope). Size budget and stale-build tests run in CI. `?debug` testing menu added |

## Not yet verified

- New street and beach props at night (729a49e). The crossing signal and bus stop pass in `make qa-town`.
- New car and officer lines on screen (d0c33e9).

## Not covered by the deep QA

Timing-dependent behaviour (toast and speech duration, fades, loading screen, easing, frame rate), whether moving cars stop for a visitor in the lane, the car sequence at night, pinch and two-finger gestures, phone landscape, sound, screen readers, browsers other than headless Chromium.

## Device checks

None recorded yet. Frame rate has never been measured on a real device. See section 4 of [TOWN.md](TOWN.md).
