# State V3.1: implementation map (draft, mockup level)

Approved direction candidate: V3.1 (D + F hybrid). Principle: make authoritative information feel calm and stable; make things requiring human judgment visually interrupt that calm.

## Styling only (no product change)
- Palette, fonts (Archivo / IBM Plex Sans / IBM Plex Mono), square lime markers, pink attention labels, highlighter section titles
- Tab styling, buttons, focus rings, sticky section nav, legend
- Phone nav ("More" text), bottom Ask / Evidence bar
- Ask drawer visual treatment: footnote-style source cards, "Asking never changes Current State" line promoted

## Needs verification against the live app before building
- Current State: "Show dates and controls" toggle. The live app already hides dates by default; confirm whether it has a toggle or only hover/expand.
- Open Items: intro line (proposed copy); decision question on the tracking row ("Should State keep tracking this concern?") is new copy; "Needs your attention 8" heading
- Re-check wording: mockups now say "2 statements", grouped as 1 Open Items item. Confirm the live app really groups them as one item (Workspace shows 1).
- History: BEFORE / NOW text in the mockup is placeholder, not recorded values. "Why / source" link and any "accepted by <person>" line only if History stores actor, time and evidence. The mockup shows only "Human accepted this change · date".
- Notes, Settings: layout only; fields and content are placeholders
- Ask: single question, read-only, sources. Numbered [1] [2] markers assume answers can cite sources individually; verify.

## Product changes (not approved, do not build from the mockups)
- Add Evidence states (processing / submitted / could not interpret) and their copy
- Add Evidence "Submitting does not change Current State" strip
- Ask answer categorization (still only a proposal)
- Any new statement-level metadata

## Protected during redesign
Review workflows, authorization rules, re-check behavior, withheld-statement handling, evidence integrity. None of these should change as a side effect of styling.

## Accessibility checks (computed contrast)
- Ink on paper 15.9:1; muted text on paper 8.9, on white 9.9, on pink tint 8.6
- Ink on pink tag 8.3; white on blue 7.5; blue links on paper 6.7; lime on ink 15.4 (all pass AA)
- Lime and pink markers are 1.0 and 1.9:1 against paper alone, so every marker has an ink border and a text label; color never carries meaning alone
- Divider rules are 1.7:1 and decorative only; interactive controls use ink borders
- Added: 3px blue focus ring on all controls, with a lime halo on buttons. Not yet tested with a real keyboard or screen reader.
