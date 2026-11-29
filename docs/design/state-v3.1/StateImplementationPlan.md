# State V3.1: implementation plan (draft for approval)

Status: V3.1 proposed as the approved visual direction. Nothing below is built or deployed. Each phase needs your go-ahead, and production needs a separate one after a staging review.

## Phases
| Phase | Scope | Output | Your approval |
|---|---|---|---|
| 1 | Inspect existing components, data and workflows against the implementation map | Verified/unsupported list, read-only | Before phase 2 |
| 2 | Shared tokens: fonts, colors, spacing, buttons, tags, focus rings | Style layer only | Before phase 3 |
| 3 | Current State and Workspace | Staging only | Before phase 4 |
| 4 | Open Items, Notes, History, Settings, Ask, Add Evidence (styling only) | Staging only | Before phase 5 |
| 5 | Regression testing of existing behavior | Test report | Before phase 6 |
| 6 | Staging review | Decision on production | Explicit production approval |

Rule throughout: styling and product proposals are separate work. Proposals ship only if you approve each one.

## Phase 1 verification list
- Current State: does a dates/controls toggle exist, or only the live app's current hide behavior?
- Re-check: is it one grouped Open Items item covering 2 statements, as Workspace shows?
- History: what is actually stored (before/after values, actor, time, evidence link)? Mockup BEFORE/NOW text is placeholder.
- Ask: can an answer tie each claim to a specific source? Keep footnote-style source cards either way; use inline [1] [2] numbering only if it can.
- Notes, Settings: replace placeholder fields with the real ones.

## Add Evidence states: unapproved product proposals
| Proposed copy | Must be verified first |
|---|---|
| "Your evidence is saved." | Evidence is actually persisted |
| "You can close this and come back." | Processing survives closing the dialog |
| "State proposed changes for your review." | Proposals were generated successfully |
| "Try again" | Retry cannot duplicate evidence or proposals |
| "Keep as note" | Existing status and provenance are preserved |
Missing from the mockup: a successful outcome where State finds nothing needing human review. Needs a design if these states are approved.

## Test plan during implementation
- Data: very long statements, many reviews, long evidence excerpts, empty states, large histories
- Widths: narrow phones, tablet, desktop; browser zoom at 200%
- Accessibility: keyboard-only navigation, drawer/dialog focus management, screen-reader labels, sticky elements not covering content
- Comprehension check: a first-time user, without the legend, can tell what is treated as true, what needs a human decision, what is unknown, and which actions change Current State. Keep the legend at first; aim to need it less.
- Regression: review workflows, authorization rules, re-check behavior, withheld-statement handling, evidence integrity

## Design direction to lock
State: project understanding. Calm by default (readable, maintained knowledge; clear line between evidence and authority; decisions and history inspectable). Interrupt the calm with purpose when human judgment is needed. Archivo / IBM Plex Sans / IBM Plex Mono; blue = interaction, pink = needs a person, lime = treated as true.
