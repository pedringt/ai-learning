# Project status: the current-state section as of November 30, 2026

_Moved verbatim from `docs/PROJECT_STATUS.md` on December 23, 2026, when that section was replaced._

## Current state (Nov 30, 2026)

- **Latest release:** `main` is `2eac77b` (PR #752, merged Nov 30), the **Nov 30 production-review batch**. These are Paige's triage decisions on an outside review of production, recorded as a DEC-035 amendment:
  - #741: small headings get their word gaps back.
  - #742: Workspace has no stage line.
  - #743: the bulk-bar note about concerns.
  - #746: Slack channels show only while Slack is connected.
  - #747: 44px phone tap areas.
  - #748: sentence-case source labels.
  - #749: the view heading is the h1, plus per-view tab titles, a skip link and favicon.ico.
  - #750: the Ask Blockers card lists up to 3 Questions.
  - #751: Add Evidence submit is disabled until there is a note.
  - #732: at 1024px and below, the Ask button hides while scrolling down.

  Checks: qa-fast 1781 passed, Deep QA 17/17 (run 46521812480), both Vercel projects deployed, `state-api` `/health` verified at `2eac77b`, and a read-only live smoke test. There was no schema change and no backup.

  Open from the review: #744 (Settings loading, couldn't reproduce) and #745 (project renaming), both in Backlog. The Slack channel PATCH endpoint has no auth (noted on #746; awaits Paige's risk call). Next: the paid State eval rerun for Project Health.
- **Previous release:** `758283a` (PR #739, merged Nov 30), the **Nov 30 bug batch**:
  - #723: a different question replaces one still loading.
  - #716: "the <Name> folks/team…" names the other project.
  - #717: re-check synonyms.
  - #731: DEC-036, so Evidence is always saved when analysis can't run, resubmits are idempotent (**migration 027**), and the spend guard's Postgres query is fixed.
  - #718: /state-evals staleness.
  - #719: the archived LexisNexis link.
  - #721: portfolio contrast, the /state-evals header and meta, the tracing credit line, and /state-testing-debugging redirected to /debugging-ai-systems.

  Checks: staging Deep QA 17/17 and qa-fast 1781 passed. After the merge, both Vercel projects deployed and `state-api` `/health` was verified at `758283a`. Backup taken first: `state-pre-027.db`. Follow-up: #738.
- **Release before that:** `642fc18` (PR #737, merged Nov 30) shipped the **State V3.1 visual redesign** (#729, DEC-035 and its Nov 29–30 amendments):
  - New tokens and fonts across every screen.
  - Workspace count tiles with "Next in line".
  - The Current State restyle, keeping DEC-026's reading view.
  - The "Your decision" block on each Review.
  - One shared 1040px page width, with the Ask button pinned to the corner and never over content above 1024px.
  - A mono sidebar with no icons, and phone tabs as four equal columns with a More menu.
  - Accessibility fixes: axe shows no violations on the main pages at 375px and 1280px.

  The release also carried another session's portfolio change (`e6ae5cf`, same-tab links) and #730 (Project Health, merged into staging first).
- **Release checks on `ce44c0f` (staging):**
  - CI (`python`, `javascript`, `changes`) green.
  - Both Vercel projects built.
  - State Deep QA 17/17 on `1029c7b` (State code identical; `ce44c0f` only added #730's Project Health file).
  - `make qa-fast` 1766 passed locally.
  - No model-sensitive change, so no `qa-release`.
  - After the merge, both Vercel projects deployed and `state-api` `/health` was verified at `642fc18`. The live app showed the V3.1 Workspace against the production API with the Northstar baseline (7 / 1 / 3).
- **Phase 5 report:** `docs/qa/v31-phase5-regression-2026-11-29.md`. Design reference: `docs/design/state-v3.1/` (DEC-035 wins where they differ).
- **`staging`:** equal to `main` plus this status update.
- **Production:** portfolio `https://www.contextswitch.tech/`, State `https://state.contextswitch.tech/`, API `https://state-api-6waw.onrender.com`.
  - **Data:** SQLite on the `state-api` persistent disk (`/var/data/state.db`), not Postgres; backups per `CLAUDE.md`.
  - **Backups on the disk (Nov 30):** `state-pre-027.db` (before #739), plus older `state-pre-022-eval-scoring-version.db`, `state-pre-023-project-health-claims.db`, `state-pre-nov13-promotion.db`, `state-pre-662.db` and `state-pre-025-026.db`. Paige chose on Nov 30 to keep them for now.
- **Model:** `claude-haiku-5-5` (code default). Rollback and model history: `docs/history/PROJECT_STATUS_THROUGH_2026-10-27.md`.
- **Spend:** State has a $50/day cap on recorded model spend (DEC-014). Project Health's paid actions are open to anyone with cooldowns (DEC-012).
- **Release checks:** `make qa-fast` (free, no model calls) and `make qa-release` (paid on model-sensitive changes). Deep QA on staging is the browser gate. CI runs on Linux: check its result after every staging push, because two V3.1 tests passed on macOS and failed there.
- **Open from V3.1 (Backlog unless noted):**
  - #731 (closed): the bundle's Add Evidence states are still to be designed; there is no card for them yet.
  - #732: phone and tablet Ask placement (released in #752: hides on scroll down).
  - #733: Ask answer categories.
  - #734: Current State item metadata.
  - #735: Current State prose scanning.
  - #736 (Ready): a hands-on VoiceOver pass.
- **Open and held from before:** #696 and #701 P3 held; #712 and #713 in Backlog; #594 visitor isolation parked; #142 a learning placeholder. GitHub Issues and the **State Product** Project are the source of truth for open work.
- **Earlier current-state section:** `docs/history/PROJECT_STATUS_2026-11-18.md`.
- **Other repos:** Tastemake (`~/code/tastemake`, see its `docs/HANDOFF.md`); Authority Lab (`~/code/authority-lab`).
