# Project status: Nov 18, 2026 current-state section

Moved verbatim from `docs/PROJECT_STATUS.md` on Nov 30, 2026, when the V3.1 release replaced it. History, not instructions.

## Current state (Nov 18, 2026)

- **`main` (production):** `3c5b67d` (PR #715, Nov 18). It ships #711 (an agreed future change gets a Review that records the plan beside the existing fact, DEC-033; this was an intake prompt change, with the prompt budget at 12,250), #705 (Ask needs a cue before declining a question that uses another project's one-word name), and #697 (Ask scorer fix, DEC-032). The previous release was PR #714 on Nov 17 (`dadf855`): #701 V3/V4, #703/#704 freshness and absence (DEC-029), #709 deleted-project refusal, #710 counted open work (DEC-031), #707, #708, and the portfolio case-study copy.
- **Release checks on `e69e847`:** Deep QA 17/17. `qa-release` passed (1944 fast tests; 61 real-model tests passed, 2 skipped, no retry). The AI quality check scored Walkthrough 8/8, Review 16/16 and Ask 13/13 (29 calls, $0.022). Scoring versions are `review-16-2b9a16bd5df9` and `ask-13-c1cf0f8aeced`. #711's scenario changed, so its DEC-022 history starts fresh (expected about 28/30; two wording misses are recorded in DEC-033).
- **`staging`:** equal to `main` plus this status update.
- **Production:** portfolio `https://www.contextswitch.tech/`, State `https://state.contextswitch.tech/`, API `https://state-api-6waw.onrender.com`. **Data** is SQLite on the `state-api` persistent disk (`/var/data/state.db`), not Postgres; backups per `CLAUDE.md`. No schema change is pending. Paige should delete the old backups `state-pre-662.db` (about Nov 28) and `state-pre-025-026.db` (about Nov 30) from the Render Shell.
- **Model:** `claude-haiku-5-5` (code default). Rollback and model history: `docs/history/PROJECT_STATUS_THROUGH_2026-10-27.md` (Oct 10 and Oct 20 sections).
- **Spend:** State has a $50/day cap on recorded model spend (DEC-014). Project Health's paid actions are open to anyone with cooldowns (DEC-012, updated Nov 12).
- **Release checks:** `make qa-fast` (free, no model calls) and `make qa-release` (paid on model-sensitive changes). Deep QA on staging is the browser gate, and the AI quality check (`question-review-live.yml`) runs after it, alone. Paid workflows are pre-approved for testing; report calls and cost afterwards. Details: `QA.md`, `RELEASE.md`, `docs/evals/`.
- **Open and held:** #696 and #701 P3 are held (no further implementation authorized). #712 and #713 are in Backlog (#713 is not a release blocker, and its test stays strict). #594 visitor isolation is parked, and #142 is a learning placeholder. GitHub Issues and the **State Product** Project are the source of truth for open work.
- **Other repos:** Tastemake (`~/code/tastemake`, see its `docs/HANDOFF.md`); Authority Lab (`~/code/authority-lab`).

