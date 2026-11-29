# Hand-off to Claude Code: State V3.1 visual redesign

## Task
Implement the V3.1 visual redesign of State on its own branch for testing and review. Repo (to confirm): `pedringt/ai-learning` (State is part of the contextswitch.tech portfolio; staging is `ai-learning-git-staging-...vercel.app`). Suggested branch: `state-v3-redesign`.

## Hard rules
- **Do not merge, deploy to production, or change main.** A staging/preview deployment for review is fine only if Paige asks for it.
- **Styling and layout only.** Do not change review workflows, authorization rules, re-check behavior, withheld-statement handling, evidence integrity, API contracts or data.
- **No invented data or behavior.** Mockups contain placeholder content (see "Placeholders" below); use the live app's real data and strings.
- **Unapproved product proposals stay out** unless Paige approves each: Add Evidence processing/submitted/failure states, the "Submitting does not change Current State" strip, Ask answer categories, inline [1][2] Ask numbering, new decision-question copy, any new statement-level metadata.
- Never use Paige's saved data when testing; use test data or a fresh profile.

## Design principle
Make authoritative information feel calm and stable. Make things requiring human judgment visually interrupt that calm.
Color roles: blue = interaction; pink = needs a person; lime = treated as true. Color never carries meaning alone: every marker has a text label or sits beside text.
Tokens are in `tokens.css`. Fonts: Archivo, IBM Plex Sans, IBM Plex Mono.

## Phases (approval needed between each; see StateImplementationPlan.md)
1. Read-only inspection of existing components, data and workflows against `implementation-map.md`. Report what's supported, unsupported and unknown before editing anything.
2. Shared tokens and component styles.
3. Current State and Workspace.
4. Open Items, Notes, History, Settings, Ask, Add Evidence (styling only).
5. Regression and accessibility testing.
6. Staging review; production only on explicit approval.

## Files
- `mockups/` static HTML for every screen (open in a browser); `screenshots/` PNGs of the same
- `implementation-map.md`: styling vs needs-verification vs product-change
- `StateImplementationPlan.md`: phases, verification list, test plan
- `tokens.css`

## Screen notes
- **Current State:** reading-first. Dates and "Still true"/cadence controls hidden by default behind "Show dates and controls" (verify the toggle exists; live app already hides dates by default). Re-check statements always show their controls. Stage and Outcome use the same lime marker as other statements. Sticky "On this page" nav. Mockup `2b` shows the controls-visible state.
- **Workspace:** "11 items need attention" (7 awaiting review, 1 re-check item covering 2 statements, 3 blocking). Current State preview is 2 statements plus a link.
- **Open Items:** heading "Needs your attention 8"; expanded row order: Current understanding / Proposed addition, then Supporting evidence (short quote + "Read full note"), then Your decision. First row has no checkbox, as in the live app.
- **History:** BEFORE / NOW panels, "Human accepted this change · date". Do not add "who" or evidence links unless the data stores them.
- **Ask:** single question, read-only; "Asking never changes Current State" is prominent; sources as footnote-style cards.
- **Phone:** nav with pinned "More" (Notes, History, Settings); bottom bar with Ask (primary) and Evidence; bottom bar must not cover the last item.

## Placeholders in the mockups (replace with real content)
History BEFORE/NOW text; all of Notes and Settings content; the Ask answer and sources; Open Items intro ("Review State's interpretation of new information and decide what, if anything, should change.") and the tracking-row decision question are proposed copy; Add Evidence copy and states are proposed.

## Test plan
Long statements, many reviews, long evidence excerpts, empty states, large histories; phone/tablet/desktop; 200% zoom; keyboard-only navigation; drawer/dialog focus management; screen-reader labels; sticky elements not covering content; first-time-user comprehension without the legend (true / needs a human decision / unknown / which actions change Current State). Compute contrast again on the final CSS.

## Known compromises
Current State is ~3,000px tall by default; at tablet width the floating Ask button covers text while scrolling; "On this page" nav stacks above content at narrow widths; phone Current State omits the per-statement cadence select; focus rings not yet tested with real keyboard or screen reader.
