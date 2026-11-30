# Project status

This is the canonical current-state handoff for State and the surrounding portfolio. Read this first, then verify the repository and live environments before relying on older notes or conversation memory.

_Last updated: November 30, 2026, Pacific time. One dated current-state section, then durable reference. Earlier handoff sections (Sept 19 to Oct 27) were moved verbatim to `docs/history/PROJECT_STATUS_THROUGH_2026-10-27.md` (#630). When you update this file, replace "Current state" rather than adding a new dated section above it; move what it replaces to `docs/history/` if it is worth keeping._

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

## Deploy verification rule

After any push that changes `state-project-complete/` on a Render-backed branch, verify the code actually being served before trusting further smoke tests.

Use:

```bash
scripts/verify-render-deploy.sh <service>/health [expected-sha]
```

This checks the `/health` response's actual build SHA. Do not rely only on the Render dashboard/API reporting a deploy as live. A September 14 incident showed the dashboard could report the expected commit while the service still served older code.

## Current product invariants

Do not weaken these without an explicit product decision:

- AI never authorizes Current State changes.
- Evidence is immutable.
- Accepted state changes and History are written atomically.
- Stale proposals fail closed.
- Unknown is not equivalent to `0`, `false`, or absent.
- Schema-valid model output can still be semantically wrong.
- Ask does not directly authorize mutations and cannot present pending proposals or uncertainty as settled fact. An unanswered Ask may hand a Question to a person to review/add.
- Review resolution is review-level in the current implementation: multiple pending proposals bundled into one Review receive the same Review decision.
- Project data must stay isolated across projects.
- Provenance must remain available for consequential accepted changes and human-adjusted AI proposals.

## Infrastructure reference

_Mostly a Sept snapshot; check before relying on it. Since then `render.yaml` declares the `/health` check path and the Vercel plan is Hobby (`CLAUDE.md` has the current deployment rules)._

- **Vercel** (team `team_UxrzvAczWhPiXlO3nvWPAu5b`, one team): project `ai-learning` = `prj_acxPDHf89pEox4gOGMsVcHJLtoUc` (portfolio and, for now, State at the old path; domains `www.` and apex `authenticignorance.site`; DNS is managed by Vercel: `ns1/ns2.vercel-dns.com`); project `state` = `prj_zQtHJg96oM7Ol4qTapiwk1mV8iRl`. Hobby plan: builds are rate-limited, so batch pushes.
- **Render** (workspace `tea-dabo6p3tqb8s73d21u2g`, the only one): `state-api-staging` = `srv-dadloi8n74is73ajsg50` (branch `staging`, free, deploys only on `state-project-complete/**` changes); `state-api` = `srv-dabogoajnfac73dp7h1g` (branch `main`, persistent disk at `/var/data`). The Render MCP tool can write env vars but **cannot read them**; read a value in the dashboard (Environment tab, "Show secret") before changing it, and add to it, never blindly replace it (staging's `CORS_ORIGINS` had four origins that were not documented anywhere).
- **GitHub Actions secrets** (names only): `VERCEL_TOKEN`, `VERCEL_AUTOMATION_BYPASS_SECRET` (both used by Deep QA for the portfolio project). `VERCEL_AUTOMATION_BYPASS_SECRET_STATE` **exists** (Paige created it in the Vercel `state` project and set it as a GitHub Actions secret on Sept 20); the drafted step 6 uses it to run Deep QA against the `state` project, and takes effect only once that code is pushed.
- **`STATE_EVAL_INGEST_KEY`** is set on the staging backend only. Recorded eval runs live in staging's ephemeral database and vanish on restart; re-record with `python -m eval.run_quality_evals --record-url https://state-api-staging.onrender.com` from `state-project-complete/`. Keep the key out of chat and shell history (use a hidden prompt), and rotate it if it was ever displayed.

- **Render production has no health-check path** (`state-api`, `healthCheckPath` empty), so a deploy is not zero-downtime: requests during the roughly 90-second swap get 502 (a test session hit this on Sept 21 during PR #250's deploy). Optional dashboard fix: Settings, Health Check Path `/health` (my tools cannot set it; Paige chose to wait). Render production deploys are scoped by root directory, so docs-only and frontend-only merges do not restart it (PR #235 did not).
- **The Vercel free plan caps deployments at 100 per day, team-wide** (the `state` and `ai-learning` projects and Tastemake share it; skipped builds appear to count). A refused deployment shows as the `Vercel – <project>` status "Deployment rate limited" and the API returns 402 `api-deployments-free-per-day` with a quoted reset time; on Sept 21 the cap lifted earlier than quoted, so check the real status instead of waiting. Redeploying through the Vercel API is subject to the project's Ignored Build Step, which now compares against the last deployed commit (see `implementation-context-prototype/README.md`).
- **Slack apps** (api.slack.com/apps): "State" is the staging app and "State prod" is the production app; each was checked on Sept 20 to point its Redirect URL and its Event Subscriptions request URL (Verified) at its own backend.
- **Production data safety net:** Render takes an automatic disk snapshot every 24 hours (kept at least 7 days; no manual snapshot exists, and a restore loses everything written after it). A read-only export of everything production held on Sept 20 was saved on Paige's Mac at `~/state-prod-export-2026-09-20.json` (outside the repo). Nothing on production is unique today: it is the seed data.

## Working notes for the next session (lessons from Sept 19-21)

- **Test the real deployed URL shape before claiming a frontend change works.** Vercel `cleanUrls` serves the app at `/implementation-context-prototype` (no trailing slash); plain relative asset URLs broke staging for a few minutes because my local server did not emulate that. Emulate `cleanUrls` locally, and check that *every* loaded asset returns 200.
- **One model sample proves nothing.** The Baseline flow varies run to run (2-3 facts, 1-2 areas, occasionally malformed output). Compare code versions with repeated runs on the same machine at the same time. Check your probe before trusting its conclusion: an early probe here read the wrong response field and produced a false "stuck for 2 minutes" finding.
- **Rehearse migrations on a production-shaped database:** build it with `main`'s own code (including its lazily created tables), then boot `staging`'s code on a copy.
- **Confirm which origin/backend a page really uses** (`window.STATE_API_BASE`); a new Vercel project's first deployment is labelled production.
- **Shell traps on this machine:** the default shell is zsh (no word-splitting of unquoted variables; `$var:x` is a modifier). Use `bash -c '...'` for loops over a variable. Python from python.org lacks root certificates: set `SSL_CERT_FILE="$(.venv/bin/python -c 'import certifi;print(certifi.where())')"` for HTTPS from scripts. Do not name a script `inspect.py`.
- **Log search tools:** the Render log filter does not support `|` alternation; use one term per query.
- **The browser's HTTP cache lies during local verification.** Serve with `Cache-Control: no-store` and clear localStorage before snapshotting; saved state changes what the app renders.
- **Paige prefers hand-run steps one at a time**, `cd` first, and never pasting secrets into chat.
- **Batch pushes (Paige, Sept 20).** About two dozen `staging` pushes in one session hit the Vercel Hobby limit, which put a failing check on the promotion PR. Stack finished work on a local branch, verify the combination, fold doc updates into the same push as the code, and push once. Do not spend a push to test whether a limit has cleared.
- **The `state` project's Ignored Build Step used to look only at the last commit of a push** (`git diff HEAD^ HEAD --quiet .`); **Paige approved changing it on Sept 20 and it now compares against the last successfully deployed commit (`VERCEL_GIT_PREVIOUS_SHA`), failing open** (exact command and rollback in `implementation-context-prototype/README.md`; the tool cannot read the setting back, and it has **not yet been observed on a real push**, so check that the first batched push actually builds `state`). Old behavior: A multi-commit push whose tip commit is docs-only skips the build even when earlier commits changed the app, so a batched push can leave the `state` staging frontend stale (this happened on the Sept 20 push: `state` staging stayed on `1943f45`, missing #135 and #239, while `ai-learning` built). Check what the `state` project actually built before verifying a frontend change on it. A fix (compare against `VERCEL_GIT_PREVIOUS_SHA`, failing open) is a Vercel project setting and needs Paige's go-ahead. A promotion merge commit is not affected, because its diff against the first parent includes everything.
- **A harness that disagrees with the deployed app is a wiring bug until proven otherwise.** The first Baseline eval run measured a plain provider, not the deployed one, and reported "all General" as a model finding. A result that is identical in every run is a smell. Build test providers the way the deployed app does (`baseline_setup._provider_from_env`).
- **Run schema-touching changes on real Postgres before shipping.** No Postgres or Docker is installed locally; use the embedded `pgserver` recipe (scratch venv on the system Python, project venv with `STATE_TEST_POSTGRES_URL`); CI runs `postgres:16`.
- **Never present pending proposals as settled truth; never weaken the authority model to make a test pass.** Report failures faithfully, including your own mistakes.

- **Check the neighbouring layer before reporting a finding from one layer.** On Sept 20 I said the finished Ask answer shows raw internal ids because I read the frontend and missed that the backend scrubs first; measuring with the real scrubber showed 0 to 1 of 12 answers affected (#247). Measure with the real function.
- **A conditional approval is a decision.** "I like your recommendation" (measure first, act only if the number is high) was the decision (DEC-009); report the condition's outcome, do not keep listing it as open.
- **Paid model calls:** state the call count and the estimated cost, dry-run first, and get a yes. Reusable eval code goes in a library module with no `load_local_env()`; the runnable script stays thin and is the only thing that loads `.env`; add the script to `ENTRYPOINTS` and the library to the import-time guard in `test_eval_env_isolation.py`. A test that imports a script un-skips the live tests and makes `make qa-fast` call the model (it happened twice on Sept 20; the tell was the skipped count moving from 104 to 103).
- **A prompt change needs a before/after measurement on the affected suites.** For #246 the shape eval looked good while the Ask-quality eval caught a regression the shape eval could not see (fixed section titles leaking into a plain fact answer); the fix scoped the guidance to the `meeting_prep` job and both suites were re-measured. Do not loosen a scorer to make it pass.
- **Reproduce concurrency bugs with both threads alive.** A finished thread's id can be reused by the next one and hide a same-thread SQLite error (#249).
- **Other agents and sessions may test on the live site and write to the demo data.** Compare with the baseline above and reset Northstar the same way, with Paige's OK.
- **Deploys and 502s:** a "Failed to fetch" or 502 right after a merge is probably the deploy window, not a crash: check the Render deploy list first.

## Documentation ownership

Use these as the current sources of truth:

- `README.md`: project overview and repository map
- `docs/PROJECT_STATUS.md`: current handoff
- `docs/product/PRODUCT_BRIEF.md`: product definition and portfolio boundary
- `docs/product/DECISIONS.md`: settled product decisions
- `docs/product/RISKS.md`: risk register
- `QA.md`: QA contract
- `RELEASE.md`: release and rollback gate
- `CLAUDE.md`: AI coding/workflow instructions
- `docs/architecture/BACKEND_RUNTIME_MAP.md`: the live backend runtime path, test-only files, and the one canonical import path (#138)
- `docs/architecture/FRONTEND_MODULE_MAP.md`: the 28 frontend modules, their layers, overlaps, and the decision to keep the historical patch layers (#135)
- `docs/architecture/PORTFOLIO_INLINE_STYLES.md`: why the homepage inline styles stay inline, and how to verify a cleanup with `tools/style_parity.py` (#139)

`docs/history/` contains point-in-time records. Historical files are useful for provenance, but they are not current operating instructions.

## Resume checklist

When starting a new work session:

1. Read this file.
2. Verify `main`/`staging` heads and any relevant open PRs.
3. Read "Current state" at the top. Older handoff sections are in `docs/history/PROJECT_STATUS_THROUGH_2026-10-27.md` (history, not instructions). Check the relevant Issue only if Paige asks for something specific.
4. Read `docs/product/PRODUCT_BRIEF.md` and `docs/product/DECISIONS.md` if product behavior is involved.
5. Read `QA.md` before testing or changing QA behavior.
6. Do not deploy or promote because tests passed. Follow `RELEASE.md` and get explicit authorization.
