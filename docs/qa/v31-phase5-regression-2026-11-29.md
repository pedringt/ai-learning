# State V3.1 Phase 5: regression and accessibility report (Nov 29, 2026)

**Scope:** branch `state-v3-redesign` at `53a8f0f` (#729, DEC-035), compared with production `main` at `f1c02e6`. The comparison ran both frontends against the same local data.

**Method:** a disposable local API with no model calls and no access to production or staging. It used two data sets:
- the seeded Northstar demo;
- a stress set: long statements and questions, a 120-character unbroken link, a long Evidence note, 24 extra Reviews, 40 extra History entries, and an empty second project.

The checks were headless Chromium sweeps, axe-core 4.10.3, keyboard scripts, and workflow scripts.

**Read-only.** Nothing was fixed in this phase. The workflow tests wrote only to the throwaway local database.

## Summary

| Area | Result |
|---|---|
| `make qa-fast` (Phase 4 commit) | Pass: 1758 Python tests, every JS suite passing, no model calls |
| Protected workflows | Pass (details below) |
| Keyboard and focus | Same as production; the new More menu passes |
| Contrast (axe) | V3.1 removes roughly 70 failures per long page that production has; 1 remains, from before V3.1 |
| Widths 320 / 375 / 768 / 1024 / 1280 and 200% zoom | No page-level sideways scroll introduced by V3.1; long unbroken text spills on both branches |
| Problems introduced by V3.1 | 3 (R1, R3, R4); R2 turned out to be in production already. All CSS-only to fix |
| Problems already in production | 8 (P1–P8) |

## Problems introduced by V3.1

**R1. Empty project: placeholder Stage and Outcome get the lime "treated as true" marker.** (Trust; fix first.)
- In a project with no Current State, "Stage not yet established in Current State." shows the same lime marker as an accepted item, which breaks the colour role.
- Cause: the marker rule matches `div[data-state-id]`, and the placeholders carry `data-state-id=""`.
- Fix: exclude empty ids.

**R2. Empty Workspace states lose their styling.** *Correction, made while fixing it: production `main` has the same dark red heading, hidden explanation and blank Current State card, so R2 was already there before V3.1, not introduced by it.*
- "You're caught up" renders in the old dark red.
- Its explanation line and the Current State preview title are invisible. The cause is the `font-size:0` rule on the preview's eyebrow, which also hides text that sits directly in it on an empty project.
- Fix: restyle `.workspace-attention.is-clear`, and replace the `font-size:0` approach.

**R3. Most Review context boxes in Open Items keep the old soft grey, rounded style.**
- "Current understanding", "What the evidence says" and "Related open reviews" lose to an older rule with higher specificity (`html body .open-items-page .review-context-block`).
- Only the pink proposal box got the V3.1 style, which is why the Phase 4 screenshot of the budget Review looked right.
- Fix: add `.open-items-page` to the V3.1 selectors.

**R4. Zero counts are pink.**
- An empty project shows "Needs your attention 0" with a pink badge. The Workspace review and re-check tiles also stay pink at 0.
- Pink means a person is needed, and at zero nobody is.
- Fix: neutral style when the count is 0.

## Problems already in production (also on `main`)

**P1. Long unbroken text spills out of its box.**
- A pasted URL or long token in a Current State item widens the page by 41–647px at 768–1280px.
- In the phone "Show dates" view it widens the list, so every item's text is cut off at the right edge.
- Fix: CSS-only, `overflow-wrap:anywhere` on statement text.

**P2. Phone help card fails contrast.** axe rates it serious: the "Need help?" card (`show-demo-help`) at 375px.

**P3. Opening a Review with the keyboard sends focus to the top of the page.** The list re-renders, so a keyboard user loses their place.

**P4. The first Tab stop shows no focus ring.**

**P5. axe moderate and minor issues.**
- `region`: the product bar sits outside a landmark.
- `aria-allowed-role` on the Ask drawer.

**P6. Add Evidence failure path.**
- With no model key, the dialog shows the raw configuration text: "ANTHROPIC_API_KEY is required when STATE_PROVIDER=anthropic".
- The note is not kept: `POST /evidence` returned 503.
- This was seen only in the keyless local setup. Production has a key, but the wording would surface on any provider failure.

**P7. The floating Ask button covers text while scrolling on phones.** The bundle already lists this as a known compromise.

**P8. The related-Question offer makes the destructive choice primary.**
- After "Keep Current State as is", the "Keep tracking this question?" dialog's primary button is "No, close it".
- An automated click on the primary button closed a Question.
- This is a product question, not styling.

## Protected workflows (throwaway local data, V3.1 frontend)

| Workflow | Result |
|---|---|
| Accept a proposed addition | Confirm dialog explains the change and History. Current State gains the item; History's top entry shows BEFORE "Not previously established" / NOW the new item |
| Keep Current State as is (change Review) | Review closes. The related-Question offer appears; answering "Yes, keep tracking" leaves the Question open |
| Keep tracking (concern) | Review closes |
| Bulk keep-as-is on 2 Reviews | DEC-027 confirm wording shown; Workspace count 32 → 30 |
| Still true (re-check filter) | Confirm dialog; re-check count 2 → 1 (DEC-026) |
| Ask "What is still open?" | Software-counted answer (DEC-031); Current State unchanged |
| Add Evidence | Not testable without a model; see P6 |
| Workspace total vs Open Items badge | Equal at every step (#685) |

## Keyboard and focus (V3.1 and `main`, identical except More)

- **Add Evidence dialog:** focus moves into the text box on open, Tab stays inside, and Escape closes and returns focus to the button that opened it.
- **Ask drawer:** focus moves to the question field, and Escape closes and returns focus to the Ask button.
- **Review decision buttons:** reachable in order.
- **Focus ring:** every control in the first 25 Tab stops shows the 3px ring, except the one in P4.
- **More menu (new):** Enter opens it with focus on Notes, and Escape closes it and returns focus to More. A tap outside also closes it.

## Not covered

- **Real-model paths:** Add Evidence analysis and model-written Ask answers. These need the State Deep QA workflow on staging, and staging is pushed only when Paige asks.
- **A real screen reader:** only automated checks of names and roles were run, no VoiceOver pass.
- **First-time-user comprehension without the legend:** needs a person who hasn't seen State.
- **Tablet:** checked at 768px only.

## Evidence

The scripts, stress-data server and screenshots are in this session's scratchpad. They were not committed: `p5_sweep.py`, `p5_keys.py`, `p5_flows.py`, `v31_stress_api.py`, and `p5shots/`.

## Fixes (Paige authorized R1–R4 and P1, Nov 29)

All five are CSS-only, plus a `class` on zero-count Workspace tiles.

- **R1:** the lime marker applies only to a real Current State item. Placeholders show no marker and muted italic text.
- **R2:** "You're caught up" uses an ink heading and shows its explanation, with Open Items as a link. An empty project's Current State card shows its title and its existing status lines ("0 established facts", "No open questions").
- **R3:** the Open Items context boxes use the V3.1 style: ink border, square corners, a lime rule on Current understanding, and a pink dashed box for a proposal.
- **R4:** a zero tile or zero section count is neutral (white, ink outline), not pink.
- **P1:** long unbroken text wraps (`overflow-wrap:anywhere`).

**Re-check after the fixes:**
- The sweep found no sideways scroll at any width or at 200% zoom, and no text spilling out of its box.
- Text in the phone dates view is no longer cut off.
- The only axe contrast failure left is P2, the phone help card, which is already in production.
- The empty-project screenshots show R1, R2 and R4 fixed.

**Regression tests** in `test_state_final_ui_regressions.py`:
- a placeholder has no marker, and a real item keeps it;
- the Open Items context box has square corners and an ink border;
- a zero tile is white, and a non-zero tile is the pink tint;
- long unbroken text does not overflow at 375 or 1024px.
