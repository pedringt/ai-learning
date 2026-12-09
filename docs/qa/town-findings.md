# Town findings

One row per finding. IDs are never reused. Status: **open**, **fixed locally** (committed, not on staging),
**on staging**, **could not reproduce**, **on hold**, **won't fix** (Paige's call only).
Severity: broken, looks wrong, friction, polish.

Sources: qa-town is the automated check. A and B are the two review passes Paige shared on 2026-12-08. P is Paige's own notes that day.

| ID | Sev | Finding | Source | Status | Note |
|---|---|---|---|---|---|
| T-001 | looks wrong | Career Path plaques are blank gold rectangles; order contradicts "oldest first"; sign crossbeam in front of them | A, B | fixed locally | 2d880e8. Plaques lettered, face the path, oldest first |
| T-002 | broken | Visitor passes through fences on guided walks | A, B | fixed locally | 22f447b. Fences, benches, posts, pots, bins are solid |
| T-003 | friction | Free camera can produce an unusable view with no way back | A | fixed locally | 2d880e8. Reset button (R) and reset on arrival (Paige's decision) |
| T-004 | friction | "See my work" leads to Case Study Office, whose card has no links on desktop | A | fixed locally | 2d880e8. Both cards list their items (Paige's decision) |
| T-005 | friction | Library books are small targets | A | fixed locally | 2d880e8. Every title listed in the card |
| T-006 | friction | Arcade machines do nothing when clicked | A | fixed locally | 2d880e8 |
| T-007 | looks wrong | Night lighting hides interiors; Tastemake screen very bright | A | fixed locally | 2d880e8 adds a room light. Screen brightness not changed; not checked in a picture |
| T-008 | broken | Holding one arrow key does not walk straight; camera stays crooked after stopping | B | fixed locally | 2d880e8. Not checked in a picture |
| T-009 | broken | Flower beds are walk-through | B | open | |
| T-010 | looks wrong | People walk through each other and the visitor | B | open | |
| T-011 | broken | Clicking a car does nothing visible | B | could not reproduce | Works in automated runs and for Paige |
| T-012 | looks wrong | Visitor hidden behind a building, pin showing through the wall | B | open | 22f447b dissolves hedges, fences and trees near the visitor, not buildings |
| T-013 | looks wrong | Zoomed out at a low angle the camera ends up behind other buildings; palm trunks cover a third | B | open | Reset recovers it |
| T-014 | looks wrong | At a door the visitor is cropped off the bottom; at full zoom-in they leave the screen | B | open | |
| T-015 | polish | Zoomed in at a low angle the star pin fills the top of the screen | B | open | |
| T-016 | looks wrong | Place card covers the visitor and jumps between positions | B | open | |
| T-017 | broken | Phone header: controls hint overlaps the nav row at 375 px | B | fixed locally | 2d880e8. Not checked in a picture |
| T-018 | looks wrong | Doubled place titles over signs, a truck and an interior | B | open | |
| T-019 | looks wrong | Abrupt look change a few seconds after load (flat grey pavement to pavers) | B | open | |
| T-020 | broken | Opening "More controls" pushes the card down so a click misses | B | fixed locally | 2d880e8 |
| T-021 | looks wrong | Car door opens but a closed door still shows; visitor slides through the car | P | fixed locally | 22f447b. Doorway not seen close up |
| T-022 | looks wrong | Palm fronds near the camera block the view | P | fixed locally | 22f447b |
| T-023 | looks wrong | Things between the camera and the visitor should clear | P | fixed locally | 22f447b. Not checked in a picture |
| T-024 | polish | Weeds look like stars | P | fixed locally | 22f447b. Removed |
| T-025 | friction | Tastemake sign hard to read; signs should differ | P | fixed locally | 2d880e8 |
| T-026 | polish | Friendlier faces | P | on hold | Paige, Dec 8: not sure it is worth it |
| T-027 | polish | Thin edge of the bus-stop sign shows a squashed "BUS" | internal | open | |
| T-028 | friction | Pictures from two runs of the same build differ by 7 to 98% of pixels per view, so automatic picture comparison is not possible | qa-town | open | Needs a freeze hook (stop people, cars, water) |
| T-029 | friction | In a headless browser the page spends about 27 s in one unbroken main-thread task building the town before the first frame | qa-town | open | Software rendering, so not a real-device number; measure with `?stats` on a device |

## Not yet verified

- New street and beach props at night (729a49e). The crossing signal and bus stop pass in `make qa-town`.
- New car and officer lines on screen (d0c33e9).

## Device checks

None recorded yet. Frame rate has never been measured on a real device. See section 4 of [TOWN.md](TOWN.md).
