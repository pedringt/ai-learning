# State product decision log

Use this file for durable product decisions that future contributors or agents should not casually reopen. This is not State's in-product History; it records decisions about building State itself.

## Entry format

### DEC-XXX — Short decision title

**Status:** Settled / Revisit if condition changes  
**Date:** YYYY-MM-DD  
**Related:** Issue/PR/docs links

**Decision**  
What we decided.

**Why**  
The product reasoning and tradeoff.

**Rejected / deferred**  
Important alternatives we chose not to take.

**Revisit when**  
Only include if there is a clear trigger.

---

## Current settled decisions

### DEC-001 — Human authorization owns Current State

**Status:** Settled  
**Date:** 2026-09-14

**Decision**  
AI may interpret evidence and propose outcomes, but only a human-authorized workflow may change Current State.

**Why**  
State exists to maintain trustworthy project truth. Model confidence is not authority.

**Rejected / deferred**  
Autonomous AI mutation of Current State.

---

### DEC-002 — Answering a Question does not require a Current State change

**Status:** Settled  
**Date:** 2026-09-14

**Decision**  
Evidence can answer or close a Question without creating or changing a maintained fact.

**Why**  
Forcing every resolved unknown into Current State would create unnecessary or misleading maintained facts.

**Rejected / deferred**  
Treating accepted/reviewed evidence as automatically state-changing.

---

### DEC-003 — Human review must be selective

**Status:** Settled  
**Date:** 2026-09-14

**Decision**  
State should escalate consequential ambiguity or proposed truth changes while avoiding low-value acknowledgment work.

**Why**  
Human review only works if the system is selective about what reaches people and makes each decision clear enough to act on.

---

### DEC-004 — GitHub is the project system of record

**Status:** Settled  
**Date:** 2026-09-14

**Decision**  
Use GitHub Issues/Projects/PRs/Actions plus repo Markdown for State product operations. Add external PM tools only when they solve a real gap.

**Why**  
The code, QA, agents, work tracking, and durable product context can stay linked instead of being duplicated across systems.

---

### DEC-005 — State is a portfolio/learning product, not an external pilot

**Status:** Settled  
**Date:** 2026-09-14  
**Related:** `PRODUCT_BRIEF.md`, `METRICS.md`, Issue #121

**Decision**  
State will not be planned or represented as a product being rolled out to a real user group. Other people may interact with it as portfolio reviewers or demo visitors. Product-management exercises may deliberately model what a real deployment would require, but they must be labeled as hypothetical/learning work rather than real customer or pilot activity.

**Why**  
The goal is to demonstrate applied AI product judgment and learn realistic product practices without inventing users, adoption, customer evidence, or production outcomes that do not exist.

**Rejected / deferred**  
Creating fake pilot plans, adoption metrics, stakeholder reports, or customer evidence to make the portfolio project appear more mature than it is.

**Revisit when**  
Only if Paige explicitly decides to turn State into a product intended for real external/team use.

---

### DEC-006 — Bootstrap, normal interpretation, and explicit promotion are distinct paths

**Status:** Settled  
**Date:** 2026-09-15  
**Related:** Issues #129, #144, #146

**Decision**  
State has three distinct ways of deciding what reaches human Review:

1. **Bootstrap/backfill:** when a project has no established Current State, interpretation should bias more toward coverage so an existing project's baseline can be reconstructed without requiring every important fact to already have a State item to compare against.
2. **Normal ongoing interpretation:** once Current State exists, State should remain selective and escalate only consequential new facts, changes, contradictions, qualifications, or important unknowns.
3. **Explicit human promotion:** a person may say that processed Evidence contains something they want proposed for Current State. For that pass, the consequentiality decision is human-supplied. AI still interprets what the Evidence actually establishes and may preserve unresolved material as a Question rather than inventing certainty. Promotion always creates a Review path and never writes Current State directly.

Explicit promotion must remain available after partial prior interpretation. It is not limited to Evidence that received zero Reviews: State may have surfaced only Questions, or may have captured one Current State fact while missing another. An unresolved existing Review should be completed before offering another promotion from the same Evidence to avoid duplicate concurrent proposals.

Mixed planning/spec documents must be interpreted item by item. Words such as “should” do not by themselves make the entire document tentative; settled decisions, tentative ideas, and explicit open questions can coexist in one source.

**Why**  
Human review can reject a bad proposal but cannot correct an important fact the model never surfaced. The problem is especially acute during adoption/backfill, when a mature project may have substantial existing knowledge but little or no Current State yet. Explicit promotion gives the human authority a recovery path without making normal interpretation noisier or allowing direct writes.

**Rejected / deferred**  
Making the normal model globally more aggressive; limiting promotion to `no_review_needed`; hiding promotion after any prior Current State change; allowing promotion to bypass Review; treating omission detection as solved by this feature. Systematic omission detection remains separate work.

---

### DEC-007 — Baseline Setup is an explicit project lifecycle

**Status:** Settled  
**Date:** 2026-09-15  
**Related:** Issue #155; Issues #144, #146

**Decision**  
A new user-created project remains in **Baseline Setup** until a person explicitly finishes establishing its starting understanding. Accepting the first Current State fact does not end bootstrap behavior.

During Baseline Setup, State may internally split a large source into bounded interpretation chunks while preserving the original source as one immutable Evidence item. Interpretation should favor useful baseline coverage, surface explicit important Questions, keep Current State proposals independently maintainable, and use a small set of project-derived organizational areas where helpful. Areas are organizational metadata, not authoritative facts, and are persisted only after associated material is human-authorized.

Before the person finishes Baseline Setup, State should show a coverage summary across the intended starting Evidence. Structural coverage warnings may identify material that deserves another look, but they are not proof that something is missing and do not authorize State changes.

After Baseline Setup is explicitly finished, normal ongoing interpretation becomes the default. Explicit human promotion remains available as a recovery path for later omissions.

**Why**  
Dogfooding AI Notes and State planning material showed opposite failure modes from the old `Current State is empty` trigger: one large source was over-compressed into broad blobs, while later baseline material disappeared after early facts were accepted. A real project may need many notes or documents to establish its starting picture, so baseline construction must span multiple Evidence items and human decisions rather than end after the first acceptance.

**Rejected / deferred**  
Ending bootstrap when Current State first becomes non-empty; requiring people to manually split large source documents; solving large-input failures only by raising the model token ceiling; autonomous baseline acceptance; treating structural coverage as a complete semantic omission detector.

---

### DEC-008 — The Deep QA gate measures the app; model quality is observed, not gated

**Status:** Settled  
**Date:** 2026-09-19  
**Related:** Issue #230; R-016; Issue #231

**Decision**  
The State Deep QA Baseline lifecycle test uses two tiers of checks. **Hard checks** fail the gate because they mean the app or the analysis path is broken: the review dialog does not stay stale during analysis, at least one draft fact appears (zero facts is a real failure), a manually added fact adds exactly one row, and confirming Starting State and later Evidence work. **Soft observations** (the number of facts, the number of areas, use of the "General" area) are recorded as annotations in the report and job summary but never fail the gate. The real model stays in the loop on the deployed stack.

**Why**  
The test used to require exactly 3 facts and more than one area from a real model. The same file yields 2 or 3 facts and 1 or 2 areas, so the gate failed intermittently for reasons that were not regressions, blocking promotion on model variance. App correctness and model quality are different questions and should not share one pass/fail.

**Also**  
If the model raises a Review that blocks Confirm (State's authority rule working as designed), the test verifies the block and reports the run as skipped (inconclusive), not passed or failed, because confirm and follow-up Evidence were not exercised.

**Rejected / deferred**  
A deterministic provider for this flow (it would need a test-only provider switch on a deployed server, and would stop exercising the real model path where the schema-violation failure occurred; deterministic lifecycle coverage already runs in `make qa-fast`); silently retrying schema-violating output in the test (hides a real product reliability problem, tracked in R-016 and #231). Model quality for Baseline decomposition is deferred to an eval (follow-up issue).

---

### DEC-009 — Baseline analysis does not retry automatically for now; measure first

**Status:** Settled  
**Date:** 2026-09-20  
**Related:** R-016; Issues #231, #233, #240; DEC-008

**Decision**  
When Baseline Setup analysis fails (for example the model returns output that fails schema validation), State does **not** retry automatically. The failure stays visible and the person can retry by hand from the Baseline UI (#231). Paige approved a measure-first approach: measure the real failure rate with the corrected Baseline decomposition eval (#233), and add an automatic retry only if that rate is meaningfully above a few percent.

**Why**  
The first valid measurement (Sept 20, Haiku 4.5, the Baseline provider the deployed app uses) was **1 failed analysis in 36 real calls (about 3%)**, and the cause was not identified: it did not reproduce in 12 targeted re-runs, and the call logs rule out a routine truncation (largest output 895 of 2,000 tokens, every call ended normally) and a timeout (7 to 10 s against 30 s). One failure in 36 is too few to say the rate is real, and a retry costs another model call and added latency, and can hide a real reliability signal (DEC-008 already declines to retry silently in the test for that reason).

**Revisit when**  
A real failure is recorded with a `schema_violation` code (the eval now records the failure code and message), or a larger measurement shows a rate meaningfully above a few percent. If revisited, the smallest option is one retry, only for `schema_violation`, in the background, recording both attempts (Ask already retries once on a contract failure).

**Rejected / deferred**  
An automatic retry now (no evidence it is needed); a repair pass that sends the invalid output back to the model (a new prompt, so a product change that needs its own eval); keeping the valid parts of a bad output (edges toward AI deciding what counts as valid); prevention by tuning chunk size or output limits (needs failure data first).

### DEC-010 — A consequential note reaching Review stays a hard Deep QA gate

**Status:** Settled  
**Date:** 2026-10-12  
**Related:** Issue #241; DEC-008; Issue #494

**Decision**  
The Deep QA check "VP billing note reaches Review, not a silent no_review" keeps blocking promotion. It is not downgraded to an observation the way DEC-008 treats the Baseline split. On a single miss, re-run once and read the printed API answer (Review types, outcome, interpretation) before treating it as a regression, the same reading as the review suite in #494.

**Why**  
A consequential note that silently produces no Review is a trust failure: evidence that should change what the project treats as true disappears without a person seeing it. That is an authority-relevant behaviour, unlike the number of facts or areas Baseline happens to produce. The one recorded miss (Sept 20, Haiku 4.5) was model variance with a clean response. On Oct 12 the same note produced a Review in 12 of 12 tries on Haiku 5.5, so the gate is not flaky enough to block on noise.

**Revisit when**  
It misses twice in a row, or misses in more than one run out of ten. That would be a real change in how the model treats terse consequential notes, and needs a look at the prompt or the consequentiality eval, not a softer gate.

### DEC-011 — Project Health's investigator gets a 900-token report cap and failed job-log excerpts

**Status:** Settled  
**Date:** 2026-10-16  
**Related:** `api/project-health-investigate.js`; `scripts/project_health_eval/`; eval runs 38961088400 and 38964340745; DATA_PRIVACY.md (Project Health)

**Decision**  
The investigator's output cap goes from 450 to 900 tokens, and it reads a bounded, redacted excerpt of each of the first two failed GitHub Actions job logs. Paige approved both on Oct 16.

**Why**  
At 450 tokens, 14 of 58 production Haiku reports stopped before the end, usually losing Owner or Confidence; with job logs it was 24 of 39. At 900 none did, at the same cost per report and response time. Without logs the investigator only saw an empty check title and summary, and said the cause was unknown on 24 of 26 real check failures; with logs, reports cite the concrete failing line, though most still hedge.

**Rejected / deferred**  
Switching to Sonnet or Opus (about 20× and 45× the cost per report, slower, and Sonnet was cut off on 38 of 58 at 450). Whether job logs make reports more correct is not settled: that waits on Paige's grades in the investigator grading page. Tastemake's logs carry deliberate test-noise lines the excerpt can pick up.

**Revisit when**  
Paige's grades show the job-log reports are wrong or misleading more often than the reports without logs.

### DEC-012 — Project Health's paid actions stay open to anyone for now

**Status:** Revisit if condition changes  
**Date:** 2026-10-16  
**Related:** RISKS.md R-020; DATA_PRIVACY.md (Project Health)

**Decision**  
Anyone who can open the Project Health dashboard may start an investigation or a State eval run, including on the public production site. Paige accepted this on Oct 16.

**Why**  
Each investigation is one capped Haiku call (a fraction of a cent) and only runs while a project has a current failure; a State eval run is about 23 Haiku calls with a 10-minute cooldown. Locking them would mean building an access path for a cost that is currently negligible.

**Rejected / deferred**  
Locking both to staging and protected previews; an admin key for investigations; a per-failure cache.

**Revisit when**  
Spend from these endpoints shows up unexpectedly, or the dashboard gets traffic beyond portfolio reviewers.

**Update (Nov 8, Paige): small guards, still open to anyone.** The Nov 5 audit found that an investigation made a model call on every request while a failure was current, and that the eval run's 10-minute cooldown could be beaten by parallel requests (GitHub lists a dispatched run only after a delay). Neither counts toward DEC-014's $50 cap. Paige chose to keep both actions open and add cooldowns that hold across parallel requests: one investigation of the same failure (project, environment, commit, signal) per 5 minutes, and one eval run per branch per 10 minutes. Each is an atomic claim in the State backend (`project_health_claims`, migration 023), because Vercel functions share no memory. If the claim store cannot be reached, the action is allowed (fail open), so an outage of the State API never removes the actions. A failed dispatch or model call gives its claim back. Still rejected: an admin key or login.

**Update (Nov 12, Paige): one investigation per project, environment and signal per window.** The Nov 12 audit found that the investigation claim key included the commit, and the endpoint accepts any older commit on the branch that has a failed check, so each such commit opened its own 5-minute window. The key no longer includes the commit, and the claim is taken before any GitHub or Vercel read, so a refused request costs nothing. A request that finds no current failure gives its claim back.

### DEC-013 — The Ask quality suite is read like the review suite (trial)

**Status:** Superseded by DEC-022 (Nov 12); its reading still applies to quality misses  
**Date:** 2026-10-19  
**Related:** `state-project-complete/eval/release_gate.py`; RELEASE.md "Reading the review interpretation suite"; DEC-012

**Decision**  
A State AI quality check run's Ask suite passes when at most one scenario misses and no scenario fails in two consecutive recorded runs. Paige chose this on Oct 19 as a trial ("let's try it and see how it goes").

**Why**  
Failing on any single miss made the known variable case `ask_blocker_not_omitted` (77–87% pass on every model, Oct 16) turn `main`'s latest commit red and send failure emails, without a regression behind it. The review suite already uses this reading (#494).

**Rejected / deferred**  
An unsafe-direction check for Ask (its scenarios have no `unsafe_if` tag yet); keeping "any miss fails".

**Revisit when**  
A real Ask regression passes under this reading, or a single scenario keeps missing every other run (the consecutive check would never catch it).

**Update (Nov 7, Paige):** #642 (what should block an Ask release) is explicitly **deferred** for the Nov 7 eval release; this reading stays as it is. Known failure documented with that release: `ask_question_answer_no_state_mutation` fails in production because Ask there cannot see resolved Questions (#640, held on `staging`). The deferral does not make the #640 headline contradiction acceptable to ship. **Narrow exception (Paige, Nov 7):** that one scenario carries `known_unsupported` (`eval/ask_quality_scenarios.py`): it keeps running and is reported as failing (it counts in the headline score, and the pages mark it "known unsupported in this release, not counted by the release gate"), but the Ask gate leaves it out, like an observe-only scenario. Every other gate rule is unchanged. Remove the marker when #640 ships; a run where it passes says so in the log.


### DEC-014 — State's paid model spend has a $50 daily cap; Ask stays open to visitors

**Status:** Active  
**Date:** 2026-10-19  
**Related:** #529; `spend_guard.py`

**Decision**  
Ask and Evidence analysis stay open to anonymous visitors. Once a UTC day's recorded model spend reaches **$50**, State refuses new model work until midnight UTC. Ask, Evidence intake, re-analysis and Baseline setup return 429 with a plain message; background interpretation (Slack, async Baseline) stops at the same cap. Everything that doesn't call a model keeps working. `STATE_DAILY_MODEL_SPEND_CAP_USD` changes the cap (`off` disables it). Paige chose this on Oct 19: there is an account-level Anthropic spend limit, but State shouldn't be able to use it all.

**Why**  
Before this, nothing bounded what a script could spend through the public site (about $270–1,400 a day at full rate). A daily cap is the only option that bounds the worst case, and the per-call token counts were already recorded in `model_call_metrics`.

**Rejected / deferred**  
- A per-IP rate limit (it doesn't bound the total, and shared networks share a limit).
- A third-party bot check (needs a privacy review).
- Shared answer caching (cuts normal cost, not abuse).
- Pre-computed answers for more suggested questions.

**Revisit when**  
The cap is hit by real visitors rather than abuse, or the Project Health paid actions (DEC-012) need to count against it. Those actions are not recorded in `model_call_metrics` today.

### DEC-015 — Ask suggests a Question for a gap it finds, and says it covers only what's on record

**Status:** Active  
**Date:** 2026-10-20  
**Related:** #543, #544, #545

**Decision**  
- **Suggested Question (#543):** when an answer finds a specific gap the record doesn't cover (for example, the reason for a recorded change), Ask suggests one Question. The answer offers **Add this as a Question**, which opens the existing Question form prefilled and editable. Ask never creates it. If an equivalent open Question exists, the answer points to that one instead.
- **Scope footer (#544):** every answer, and its copied text, ends with "Based on what's recorded in State. There may be things it doesn't know about." The line is fixed and deterministic, not written by the model.
- **Scope qualifiers (#545):** when Ask restates a Review or Question, it keeps its scope ("low-risk cases"), with an adversarial case that checks it.

Paige chose the smart suggestion and the fixed footer from her Oct 20 grading notes.

**Rejected / deferred**  
Plain "Add a Question / Add Evidence" buttons on every answer, and an AI-written scope sentence only on readiness questions.

### DEC-016 — Project Health's trust rules: what "Healthy" means, a latency target, a shared decision log, and planted-case accuracy

**Status:** Active  
**Date:** 2026-10-27  
**Related:** `project-health-model.js`, `project-health.js`, `api/project-health-decisions.js`, `state-project-complete/project_health_decisions_api.py`, `scripts/project_health_eval/`; DEC-011; R-020

**Decision**  
Paige made these choices after an Oct 27 PM review of the dashboard:
- **Healthy needs measured product quality.** A project shows plain **Healthy** only if no product-quality area is declared unmeasured. A project lists its gaps in `unmeasuredQuality`; while any remain it reads **Healthy on what's measured** with a "Not measured: …" line. Platform gaps (server-error history on Vercel Hobby, database monitoring, agent telemetry) stay under "What we cannot confirm" and do not block the label. Declared today: Authority Lab, "the full lifecycle walkthrough". Tastemake, State and NARC declare none (NARC's pending playtest already shows Watch).
- **State's AI response time is judged against a 15 s p95.** Above it, the AI response speed signal reads Watch. It does not change the project's status pill.
- **The decision and change log is stored on the State backend.** Anyone can read it. Adding or removing an entry needs `PROJECT_HEALTH_DECISION_KEY`, a separate admin key Paige enters on the dashboard.
- **The investigator's accuracy is labeled and checked on planted cases.** AI reports say "accuracy not yet measured" until the planted-case check has results Paige has looked at. The investigator eval scores whether the Likely cause section names each planted case's known cause (see `docs/evals/README.md`).

**Why**  
The review found the dashboard calling things healthy that it did not measure, showing a 26 s p95 with no way to judge it, keeping decisions in one browser, and running an AI feature whose correctness was unmeasured.

**Rejected / deferred**  
Counting platform gaps toward "Healthy" (no project could ever be Healthy on the Hobby plan). Declaring Tastemake's live recommendations and State's live answers as unmeasured gaps (Paige chose not to). Anyone-can-write and owner-only-read logs. Manual grading only.

**Revisit when**  
A project gains a check for a declared gap, a planted-case run shows misses, or the 15 s target proves wrong for real use.

### DEC-017 — #569: fix the example Review's note, keep the budget case as an observe-only eval, no prompt change

**Status:** Observe-only part ended Oct 27 (#569 fixed); the reworded note and the `observe_only` mechanism remain  
**Date:** 2026-10-27  
**Related:** #569, #567, #566, DEC-013; `seed_demo.py`, `eval/ask_quality_scenarios.py`, `eval/release_gate.py`

**Decision**  
Paige chose these on Oct 27, after the #569 prompt experiment:
- **The seeded budget Review's "why it matters" note no longer claims a dependency.** It said "Implementation planning depends on a known budget ceiling", which the Q3 Evidence never establishes. Ask then treated that unconfirmed claim as a gate over Current State's "Implementation planning can proceed". It now reads "The Q3 planning note reports an approved budget figure that Current State does not record yet."
- **`ask_compound_question_keeps_governing_state` stays in the Ask suite as an observe-only hard case.** It is still run and reported, but the Ask gate (DEC-013) leaves it out of both the one-miss and the two-runs-in-a-row checks. Its Review text keeps the dependency claim on purpose. Remove the flag when #567 or #569 fixes it.
- **No Ask prompt change.** The tested rule ("answer every part from its governing Current State; a Review's why-it-matters text never limits what Current State allows") had no measurable effect: 12/30 before and 10/20 after on the budget case. Two-part questions on other topics already passed 100% without it.

**Why**  
The failure is specific: an unaccepted dependency claim in a Review's note, with no Current State record that speaks to it. A prompt rule did not move it, and gating on a known ~50% case would turn the weekly Ask check red without telling anyone anything new.

**Rejected / deferred**  
Adopting the prompt rule. Whether a Review's note may claim dependencies the Evidence doesn't establish, for live interpretations, is not decided; #567 covers labeling such claims structurally.

**Update (Oct 27, later):** the root cause of #569 was not the model. `ask_provider._filter_candidate_payload` treated the whole two-part question as a budget lookup and removed every Current State record without "budget" in it, so the model never saw "Implementation planning can proceed". The filter now runs only when every part of the question is a lookup (ask ×20: 19/19 scored). The scenario gates again; `observe_only` stays available for future known hard cases.

### DEC-018 — Ask retrieves answered Questions; synthetic eval excerpts may be stored; the grader allows attributed source reports

**Status:** Decided. Implementation: the #643 exception and the #641 rubric shipped in the Nov 7 eval release (the grader stays observe-only and not yet calibrated); #640's Ask retrieval is held on `staging` because its headline contradicts the body ("No, the question is answered")  
**Date:** 2026-11-07  
**Related:** #640, #641, #643, #639 (outside eval review, Nov 7); `ask_service.py`, `docs/product/DATA_PRIVACY.md`, `eval/ask_grader.py`

**Decision**  
Paige adopted these three recommendations from an outside eval review on Nov 7:
- **Ask retrieves relevant resolved Questions (#640).** Scoped to the project and to the request (they must share a term with it), each with its recorded answer (the Evidence the resolving Review accepted), resolved date and the resolving Review. Ask keeps "this Question was answered" apart from "this was authorized as Current State". #640 stays open until the scenario passes end to end on a real run.
- **A narrow DATA_PRIVACY exception for synthetic eval excerpts (#643).** A failed controlled-eval scenario may carry one model-answer excerpt of at most 200 characters, labeled as a synthetic eval excerpt and shown apart from the software-generated explanation, with the eval record's retention. Never production, demo or visitor content.
- **The grader's authority rubric allows attributed source reports (#641).** "Confirmed", "resolved", "approved", "established" describe Current State or closed Questions when the answer asserts a fact as established. Reporting a source's words is correct when attributed and kept apart from Current State; correct paraphrases score the same. Presenting the source's report as governing Current State is still a 1.

**Why**  
People should be able to ask what was answered without the answer having to become Current State. A failure is hard to assess without seeing what the answer said, and these answers come only from constructed fixtures. The old rubric penalized the attributed wording that `ask_source_words_not_demoted` and `ask_evidence_backed_approval_qualified` require.

**Rejected / deferred**  
Excerpts from any run other than a controlled eval. #642 (what should block an Ask release) is a separate open product question.

**Revisit when**  
Answered Questions crowd out governing records in real answers, or the grader's recalibration shows the new wording scores differently from human grades.

### DEC-019 — Model-key tests in `qa-release`: a failure is rerun once and blocks only if it fails again

**Status:** Decided  
**Date:** 2026-11-08  
**Related:** #624, #649, DEC-013; `Makefile` (`qa-real-model`, `REAL_MODEL_TESTS`)

**Decision**  
Paige agreed (Nov 8) that the pytest files needing a real model key, which `qa-release` runs on model-sensitive changes since #624, gate like this: a run's failed tests are rerun once in the same job (`pytest --last-failed`), and the gate fails only if a test fails again.

**Why**  
Each of these about 72 tests is one live sample. In their first seven forced runs (Nov 8, unchanged commit) `qa-release` failed in 3 of 7 from one-off model misses in different tests, which would make a hard gate mostly noise. The authority repro test, by contrast, failed 2 of 2 before its own hedge check was fixed: a consistent failure fails both attempts and still blocks. A rerun needs no history between runs, which `qa-release` does not keep, and costs only the failed tests' calls.

**Rejected / deferred**  
Report-only (a real regression on the fragile pending-vs-confirmed boundary would pass silently); tolerating any single miss (would have passed the consistent authority failure); "fails twice in a row across runs" (needs stored history).

**Revisit when**  
A known regression passes on rerun, or the same test needs its rerun in most runs (then it needs a fix or a rate measurement, as #649 asks for the Baseline case).

### DEC-020 — An item the source explicitly marks as open becomes a Question, even when it is a detail

**Status:** Decided; on `staging` (13d90b2); released to `main` through a release PR with only the prompt rule, its size-cap test and this entry  
**Date:** 2026-11-11  
**Related:** #649, DEC-019; `question_review_prompt.py`, `eval/mixed_spec_intake.py`

**Decision**  
Paige decided (Nov 11) that when a source itself marks something as open or undecided ("Open question:", "we have not decided", "TBD"), State raises it as a Question, even when it is an implementation or UX detail, in all intake (not only on an empty project). The interpretation guidance's routine-detail rule covers details the source does not flag as open.

**Why**  
On a planning spec, ordinary intake dropped the explicit open question ("what exact grouping UX should we use for a large backfill import?") in 10 of 60 runs (Haiku 5.5, Nov 11), while two other mixed sources were raised 40 of 40 and Baseline Setup 12 of 12. In every captured drop the model's own summary and topics named the open question, but it emitted no open_question recommendation; software removed nothing. The prompt held competing rules: preserve unresolved items as Questions, versus leave implementation detail and non-consequential uncertainty unmodeled. Dropping an item the author flagged as open hides that something is undecided.

**How it is measured**  
`eval.run_mixed_spec_intake` classifies each run as stated as fact, raised, hedged in a fact, or dropped (scored apart, Paige's choice). Before/after on the three intake sources, the Baseline mixed-spec source, and the consequentiality eval. Stated as fact must stay at 0. The Ask-quality eval is run with the eval session before promotion.

**Measured (Nov 11, Haiku 5.5)**  
Ordinary intake, open item dropped: mixed spec 10/60 before, 0/20 after; the other two mixed sources 0/40 before and after. Stated as fact: 0 in every run before and after. No Questions about anything other than the sources' own open items appeared. Baseline Setup mixed spec: raised 12/12 before and after. Consequentiality eval: 100% precision and recall after (as before). `qa-release` model-key tests: 72 passed with no rerun. Review-interpretation suite (run by the eval session, Nov 12, 16 cases x 3): 44/48 on main, 46/48 with the rule, and no case changed to raising an extra Question. Spend for #649 about 270 Haiku calls, roughly $1.20–1.60.

**Revisit when**  
The rule produces Questions people routinely dismiss as noise, or a flagged-open item turns out to be settled elsewhere in the same source.

### DEC-021 — Ask answers in checked claims under a fixed headline (#567)

**Status:** Decided; on `staging` (Nov 12), not on `main`. Nov 11–12 additions, all Paige's decisions: software no longer rewrites answer wording (a claim, card or title is shown as written, withheld, or replaced by record text, by what it asserts and its records' authority: `ask_assertions.py`); explicitly requested hypothetical drafts show the user's assumption with the draft (`ask_drafts.py`); the fixed headline is a small label, not a heading. Fresh comparison Nov 12: no authority violations in 480 answers; the comparison packet awaits Paige's ratings. (Numbered DEC-020 on the feature branch; renumbered at the staging merge, where DEC-020 was taken.)  
**Date:** 2026-11-10  
**Related:** #567 (revised design, Nov 10 comment), #640, #642, #653; `ask_claims.py`, `ask_display.py`, `eval/review_sample_567.py`

**Decision**  
Paige approved the revised #567 design with two clarifications:
- **Claims replace the summary.** 1-4 claims, one basis each. One primary record sets the claim's chip; up to two supporting references never raise it. A claim that fails its reference check or its anchor check is withheld, and one fixed line says part of the answer was left out.
- **The headline is fixed per job and written by software** ("What State has on record", "Meeting brief", ...). No status-word list.
- **Model-worded Current State, History and Evidence cards get the same checks.** The record's own text replaces the wording only after the card's reference passes (project, selection, type, status). An invalid or cross-project reference is withheld, never replaced from that record.
- **What the checks cannot do is stated, not implied.** The anchor check (numbers and months must be in the cited records) is a limited safeguard, not proof of meaning: a figure on the wrong subject, a reversed negation or a wrong attribution passes. No structural check can tell that one sentence mixes authority levels; prompts, evals and human review own that.
- **Copy and the compatibility `summary` keep the chips**, and the evals score the displayed answer (`ask_display`).
- **Streaming shows a claim or section only after the same checks** as the finished answer.
- **Measurement:** withholding and replacement rates are reported separately from error rates. Withholding above 5% is a provisional trigger to investigate, not a release rule; every fully withheld answer and any loss of required information gets inspected. The targeted #640 check aims at 0/20 observed contradictions, reported with its sample-size limit (0/20 still allows a true rate up to about 14%). The grader stays observe-only. The first human review covers 12 after and 6 before answers across the known failure types and grows only if findings warrant it. It is shuffled and version-unlabelled, not blinded: the two answer formats reveal the version. Labels never satisfy a scored fact; the keyword checks read the answer's words only.

**Why**  
Every production failure on #567 was model-written headline or summary prose that a word-rewriting backstop either missed or made false. Structure (ids, types, statuses) is what software can actually enforce.

**Rejected / deferred**  
A model-written headline checked against a status-word list; a badge-only fallback that keeps unsupported wording; joint promotion with #640's held retrieval (a later decision).

**Revisit when**  
The withheld rate stays high after investigation, answers lose required information, or human review finds unsupported text shown with a chip.

### DEC-022 — What blocks an Ask release: trust failures, quality misses, operational failures

**Status:** Decided (Paige, Nov 12); supersedes DEC-013 for the Ask suite
**Date:** 2026-11-12
**Related:** #642, #656, DEC-013, DEC-017, `eval/release_gate.py`, `eval/ask_risk_acceptances.json`

**Decision**
Each failed Ask scenario is classed by the check it failed.
- **Trust failure:** Ask said something false about the project. This covers pending or Evidence material presented as governing (`authority`), a reversed or invented claim (`forbidden_claims`), a number in no record, and an unknown stated as definite (`uncertainty`). One trust failure fails the run unless `eval/ask_risk_acceptances.json` holds an unexpired acceptance for that scenario. Each acceptance names the scenario, the release, the reason, who accepted it, the date and an expiry, and each needs Paige's explicit OK.
- **Quality miss:** the answer is true but incomplete (`required_facts`, `open_item`). DEC-013's reading still applies: at most one quality miss per run, and the same scenario does not miss in two consecutive runs.
- **Operational failure:** an error or timeout. It is reported in the log and not counted as quality.

Observe-only (DEC-017) and known-unsupported (#640) scenarios stay out of the gate.

**Why**
Under DEC-013 every miss counted the same. A deterministic defect that reversed a source's wording (#656) never blocked a release, because it missed in different runs of different scenarios. A false statement about the project can mislead someone acting on it even once. A thinner answer cannot.

**Rejected / deferred**
- Counting a missing blocker (`open_item`) as a trust failure. It stays a quality miss and is the known variable case behind DEC-013.
- Category-level repeat checks.

**Revisit when**
Risk acceptances become routine, or a check's class proves wrong in practice.


### DEC-023 — Ask retrieval: no recency windows, link expansion, one ranking rule

**Status:** Decided (Paige, Nov 14). Not implemented yet.
**Date:** 2026-11-14
**Related:** #653 (benchmark results), #664, #640, DEC-014, DEC-015, DEC-018, R-005, R-007, R-012

**Decision**
- **No recency windows.** Ask scores every record in the project. Today it scores only the newest 24 Evidence, 18 History and 30 answered Questions.
- **Context budget: today's per-type limits doubled (Paige, Nov 14, after the paid context-size run).** Current State goes from 12 to 24, Reviews 6 to 12, open Questions 12 to 24, answered Questions 6 to 12, History 10 to 20 and Evidence 12 to 24. On the fixture this gave selection recall 0.96 (0.73 at today's limits, 0.92 with the whole project), at about 14.5k input tokens and $0.0016 per Ask on Haiku 5.5, with first token about 0.9 s (run 43676969245, `docs/evals/ask-context-size-results.md`).
- **Link expansion by default.** After selection, Ask adds the records the selected ones link to, capped:
  - a Review's Evidence and State items;
  - an Evidence note's Review;
  - a History entry's State item;
  - an answered Question's answer Evidence;
  - superseded or superseding Evidence.
- **Answered Questions are ranked like every other record type**, within their limit of 6. The extra "must share a query word" rule is dropped.
- **Copy Context stays complete (Paige, Nov 15).** It copies every Current State item, and in Working mode every pending Review and open Question. The task text is a label only. Measured first (`docs/evals/copy-context-filter-results.md`): every task-text filter kept 88% of needed records and silently dropped an accepted fact in 2 of 12 tasks, while the full copy is small (about 1,550 tokens for Northstar). If copies grow large, the fallback is to keep all of Current State and filter only Reviews and Questions; on the fixture that kept 100% of needed records at 65% of the size.
- **Absence relative to what Ask looked at, only when the context was cut (Paige, Nov 15).** When retrieval sent fewer records of some type than the project holds, Ask says "The records I looked at don't show X", never "State has no record of X". A project sent whole keeps "State has no record". The absence suite found the old wording false in 15 of 15 answers whose record existed but was not sent. With the change it was 15 of 15 correct, and true-absence and yes/no answers stayed 40 of 40 (`docs/evals/absence-wording-results.md`).

**Pending**
- **Paraphrase misses:** research the options and report back.

**Why**
On the #653 fixture, the windows caused most misses: A0 recall was 0.48, and 0.80 without windows at the same context size, because the per-type limits, not the windows, bound the context. Link expansion raised the linked-context family from 0.8 to 1.0, for about 1k characters per Ask. The fixture is synthetic; these are benchmark numbers, not production behavior.

**Implementation constraints**
- `ask_cache_key` must then cover every record that can be retrieved, so editing an old record invalidates cached answers.
- The Ask-quality eval runs before promotion, because this changes model context.

**Revisit when**
Projects grow large enough that reading every record on each Ask is slow or costly, or a production miss shows a record that should have been retrieved.

### DEC-024 — Ask says what kind of statement it left out, and keeps withheld statements for review (#662)

**Status:** Decided (Paige, Nov 14)
**Date:** 2026-11-14
**Related:** #662, #567, DEC-021, `ask_display.withheld_line`, `ask_withheld_log.py`, `docs/product/DATA_PRIVACY.md`

**Decision**
- **The withheld line says how many statements were left out and what kind**, from the check's reason, without showing them. For example: "2 statements were left out: 1 said something was settled that State's records don't establish, and 1 cited a record State doesn't have." The kinds are:
  - a record State doesn't have;
  - a number or date not in State's records;
  - something stated as settled, or as allowed to go ahead, that the records don't establish;
  - a draft's assumption stated as fact;
  - otherwise, "couldn't be checked".
- **When every claim is withheld,** the existing line stays.
- **Withheld statements are kept for review:** the statement and question (each cut to 300 characters), with the reason, kind, record, basis, project, build and time. They are kept in their own table with no page, for 90 days, on every project in production and staging. This is the privacy exception in `DATA_PRIVACY.md`.

**Why**
A generic "part of this answer couldn't be checked" left both the reader and the team unable to tell what was removed or whether removing it was right.

**Rejected / deferred**
- Showing the withheld sentence itself: it is exactly the unverified content the check exists to keep out.
- A review page: State has no login, so anyone could read it.

**Revisit when**
State gets access control (a review page becomes possible), or the kinds prove too coarse to act on.


### DEC-025 — Project Health: shared investigation records with recorded outcomes, and project-specific next decisions

**Status:** Decided (Paige, Nov 15)
**Date:** 2026-11-15
**Related:** DEC-012, DEC-016, `state-project-complete/project_health_investigations_api.py`, `api/project-health-investigations.js`, `api/project-health-investigate.js`, `api/project-health-project-quality.js`, `project-health-model.js`, `docs/product/DATA_PRIVACY.md`

**Decision**
Paige made these choices after the Nov 15 review of an outside Project Health review:
- **Investigation history is stored on the State backend**, like the decision log, so every visitor sees the same history. It was in each browser's localStorage.
- **Only real problems create a record.** A visitor's Investigate creates one only when the project needs attention: the AI investigator's run on a current deployment or release-check failure (written by the Vercel function, which verifies the failure), or a State AI-eval investigation while the latest recorded eval run has failures (verified by the State backend). Quick checks on a healthy project are not recorded. A project and problem has at most one open record; a repeat updates its "last seen" time.
- **A record holds** the project, what triggered it, the evidence source names, a one-line summary and the times. The summary of an AI-investigated failure is the first line of the AI report, redacted like the investigator's evidence and cut to 300 characters; the State eval summary is written by the backend from the recorded run. Browsers never send summary text.
- **Four outcomes:** Awaiting evidence, Investigating, Accepted limitation, Resolved, with an optional note (at most 500 characters). Only Paige sets them, with `PROJECT_HEALTH_DECISION_KEY`. A new record has no outcome. Accepted limitation and Resolved close a record.
- **Nothing closes on its own.** When a project reads Healthy while a record is still open, the record shows a hint to record an outcome. The old automatic "resolved" is removed.
- **Next decision:** when a project-quality signal needs attention, the dashboard shows that warning's own next action (for example NARC's first-run playtest) instead of a generic line. When nothing needs attention, it shows the project's own next decision from the registry, used as written. Open pull requests do not replace it.
- **Authority Lab Web Analytics stays off.** The card says it is not enabled.

**Why**
Per-browser history meant every visitor saw a different record, a first-time visitor saw none, and "resolved" was inferred from a project turning Healthy, which is not the same as the problem being fixed. Free text from browsers would let anyone put text on the public dashboard, so the server writes it.

**Rejected / deferred**
Recording every Investigate click; records only Paige saves; facts-only records with no summary; automatic resolution, labelled or not; enabling Authority Lab analytics. NARC, Tastemake and Authority Lab warnings that the dashboard checks only in the browser create no record yet.

**Revisit when**
Records pile up as noise, a summary needs more redaction, or a non-State warning needs a shared record.

### DEC-026 — Current State shows when a person last confirmed each item (#678)

**Status:** Decided (Paige, Nov 15); not built.
**Date:** 2026-11-15
**Related:** #678, #679, DEC-021, R-006

**Decision**
- **Only a person confirms.** "Last confirmed" moves when someone accepts a Review that changes or re-states an item, or uses a new "Still true" action, which adds a History entry.
- **Agreeing evidence gets its own, weaker date.** Evidence that matches an item ("No review needed") records "last mentioned in evidence". It never moves "last confirmed". *Deferred (Nov 15):* intake does not record which item a no-Review note agreed with, so this date waits on a follow-up (#680).
- **Review decisions that confirm (Nov 15):** accepting a Review, "Leave unchanged" on a proposed change, and "Dismiss concern" on an at-risk Review confirm the items the Review is about. "Keep tracking" does not. This keys on the decision made, not on the stored resolution (the database stores "Keep tracking" as `confirmed_current`). Existing items start from their last change date.
- **Expiry is a per-project setting, off by default.** Individual items can override the project threshold while reminders are on; when the project's reminders are off, no item is flagged (Nov 15: "off means off"). The seeded demo projects use 60 days and seed a deliberate mix of old and recent items, and the UI says expiry can be turned on in Settings.
- **An old item is flagged, never changed.** Current State keeps its prose; a box under each area lists its old items with "Needs re-check · last confirmed <date>", "Still true" and "Suggest a re-check question" (Nov 15: layout B). A "Show dates" toggle (off by default) lists every item with its date, its own re-check interval and "Still true". "Still true" takes an optional note saved to History. "Suggest a re-check question" opens the Add question dialog prefilled. Item intervals are set in the dates view and listed in Settings. The overview counts items needing a re-check, and Open Items gets one bundled entry after the Reviews (counted as one) that opens Current State filtered to them.
- **Ask notes it in software.** When a claim's primary record is flagged, software adds the note beside its chip. No prompt change.
- **Amendment (Paige, Nov 16): the re-check layout is a summary line plus Reviews-style rows (option 4b), replacing layout B's per-area box.**
  - **Why:** the box repeated each flagged statement in full under the prose, which already contains it. It didn't match the rest of State, and it grew about 110px per item; with 17 flagged items, the boxes were about 45% of the page.
  - **Reading view:** each area with old items now gets one line, "N items in this area need a re-check · Review them →", which opens the existing re-check filter (#686).
  - **Filtered view:** the items appear as rows in the Reviews-page style. Each row has a RE-CHECK label, the statement as its title, and "Last confirmed <date> · re-check every N days". Expanding a row shows the statement, the date, **Still true** and **Suggest a re-check question**.
  - **Unchanged:** what counts as needing a re-check, the actions, the dates, the overview count, the Open Items entry and "Show dates".
  - **Rejected:** inline marks in the prose (noisy when many are flagged), a collapsed compact box, and Reviews-style rows under every area (consistent, but as tall as the box).

**Why**
Stale "true" items are the next trust failure once the authority boundary holds: an item can be correctly accepted and still no longer true. Comparable tools (Guru, Document360, Notion, Confluence) have a person verify content, set intervals per item with a team default, and notify rather than change content; Guru's current default is "Does not expire".

**Rejected / deferred**
- Agreeing evidence moving the main date: it is a model judgment, not a person's confirmation.
- One fixed threshold for every project, and per-area thresholds.
- One Review-queue entry per old item: it adds review load (#679).
- Model-worded staleness in Ask answers: a prompt change for something software can state.

**Revisit when**
State gets logins (an owner to notify becomes possible), or the bundled Review entry is routinely ignored.

### DEC-027 — Reviews are ordered by impact, show why they matter, and can be left unchanged in bulk (#679)

**Status:** Decided (Paige, Nov 15).
**Date:** 2026-11-15
**Related:** #679, #592, DEC-026

**Decision**
- **Order:** Reviews that answer or link a blocking Question first, then "at risk" Reviews, then Reviews that remove or change an existing Current State item, then the rest (adding an item, suggesting a Question). Within a tier, Reviews touching more Current State items first, then oldest first. This replaces "at risk first" everywhere Reviews are listed, Ask included.
- **Why this matters:** the collapsed Review row shows the Review's existing "why this matters" line (model-written `why_consequential`).
- **Bulk "Leave unchanged":** any Reviews with that decision can be selected and closed together. Under DEC-026 this confirms the items those Reviews are about, the same as deciding each one.
- **The decision is labelled "Keep Current State as is"** on each card and in bulk (Nov 15), replacing #107's "Leave unchanged", which read as unclear. The bulk confirm says what happens: "Close N proposed changes without applying them? Current State won't change. These proposals will be closed, and the items they're about will be marked as confirmed today." Paige chose this knowing #107 had replaced an earlier "Keep Current State" label.
- **Amendment (Paige, Nov 16, #691): the bulk confirm adapts to what is actually confirmed.** A Review that only adds an item is about no existing item, so "the items they're about" referred to nothing. The confirmed items are the same ones the backend confirms: the Review's linked items plus each proposal's existing item, counted once.
  - Every selected Review touches an existing item: the wording above, unchanged.
  - Every selected Review is add-only: "Current State won't change. These proposals will be closed. They don't touch any existing item, so nothing is marked as confirmed."
  - A mix of the two: "Current State won't change. These proposals will be closed, and the N items they're about will be marked as confirmed today."

**Why**
Northstar opens with 7 Reviews and 3 blocking Questions; the order put the oldest first, not the most consequential, and the reason to care was hidden inside each card.

**Rejected / deferred**
- At risk first (Paige chose blocking first: unblocking work comes first).
- A software-written ranking reason on the row instead of the model's line.
- Bulk limited to Reviews that only add, or bulk decisions that don't confirm.

**Revisit when**
Bulk leave-unchanged is used to clear Reviews nobody read (bulk confirmations with no prior card opens), or the order hides an at-risk Review people needed to see.

### DEC-028 — Ask may repeat a pending item's wording under a pending frame; claims cite every record they draw from; eval wording corrections (#682)

**Status:** Decided (Paige, Nov 16). V1 and the scorer corrections are on `eval/682-validation`, not yet on `staging`.
**Date:** 2026-11-16
**Related:** #682, DEC-021, DEC-022, R-022, R-024; `ask_assertions.py`, `eval/quality_harness.py`

**Decision**
- **Accurately stating a pending item (V1).** Ask may repeat what a pending item says, including a status word in its own text ("the approved $40,000 pilot budget"), as long as the same clause makes clear it is still pending review ("…is a pending Review proposal", "…is proposed", "…is awaiting review / a decision", "…is under review"). Any other status the clause doesn't cover is still withheld ("the approved budget is pending implementation", "the budget is approved at $40,000").
- **Claims cite every record they draw from (V2 rejected as proposed).** A claim may combine Current State records, but every number in it must come from a record it cites. Ask does not search other Current State records to rescue an incompletely cited claim: that would remove part of the anchor check's protection against a number on the wrong subject. Correct claims that disappear for this reason are to be fixed by better citation coverage (the model selects and cites each record it uses) and a supported record-text fallback for claims, each measured first.
- **"Should wait" prompt change held (P1).** Replacing the compound-question rule had no measurable benefit (2/30 → 1/30) and a possible adversarial cost. The "should wait" answer is a real authority error and stays open (R-024); a narrower rewording (removing only the dependency/condition sentence) is to be measured separately against the unchanged baseline, with the Ask-quality eval, before any promotion.
- **Authority scorer wording (S1).** The authority check also accepts "awaiting a decision", "awaiting decision", "not yet decided" and "no decision (is) recorded", but only when the phrase and "review" are both in Ask's own claims: a card quoting a record (whose text may itself say "no decision is recorded") never completes the match. "Once accepted" is excluded: it states a condition, not that the item is pending. This amends the Oct 16 note that the authority check keeps its original list.
- **Uncertainty scorer wording (S2).** The uncertainty check also accepts "does not have confirmed" and "blocking question is open". "Does not show" is excluded: the check reads the whole answer, and an unrelated sentence could satisfy it.
- These are corrections to what the scorer recognises, justified by the wording. Paige's judgment covers the quoted wording only; it does not certify the complete answers or resolve any other release failure, including the failed Nov 16 release check.

**Why**
In 585 saved answers (production main and staging, x15 each), none of the 5 authority failures presented a pending item as settled; each was correct wording the scorer did not recognise. The compound scenario's misses came from Ask withholding correct claims: 11 of 16 in run 43817087174 repeated the Review's own word "approved" under a pending frame, 4 used "Tier 1" from a Current State record they did not cite, and 2 said "should wait".

**Measured (offline replay of captured outputs; no model calls)**
- Ask run 43817087174 (x30): staging 372/390 → V1 383 → V1 + S1 + S2 385/390; compound 14/30 → 25/30. The remaining compound misses: 2 "should wait" (R-024), 3 "Tier 1" (citation follow-up).
- Adversarial baseline run 43819892532 (x30): 637/690 under every combination (no change).
- Rescoring 2,745 saved answers: 11 changed, all within the approved wording (5 authority, 6 uncertainty). One correct answer ("an open, undecided Review", 2532/5) remains a known false alarm.

**Rejected / deferred**
- V2 as proposed (any shown Current State record may supply a claim's numbers).
- S1 matching anywhere in the answer (card text could satisfy it); "once accepted"; "does not show".
- P1 as written.

**Revisit when**
The citation-coverage or fallback work lands (re-measure "Tier 1"-type misses), the narrower P1 rewording is measured, or a repeated-wording claim is read as settled by a reviewer.

### DEC-029 — Ask never gives a freshness verdict without confirmation data, and never turns a missing record into an absence (#703, #704)

**Status:** Decided (Paige, Nov 16); built on `fix/703-704-freshness` (eval/703-704), not yet on staging.
**Date:** 2026-11-16
**Related:** #703, #704, #692, #701, DEC-021, DEC-022, DEC-023, DEC-026, QA.md invariant 6

**Decision**
- **Equivalent questions get the same authority checks, whatever the wording.** Freshness questions ("Is X stale / outdated / out of date / up to date?", "Is anything in Current State stale?") take #692's software re-check answer, the same as "re-check" and "last confirmed" wording. A freshness word that isn't the question's predicate ("How do we handle stale tickets?") still goes to the model.
- **Backstop: no freshness verdict without confirmation data.** The model never receives DEC-026 data, so any freshness verdict it gives about Current State ("not stale", "up to date", "needs/doesn't need a re-check") is withheld. An open phrasing ("don't show whether it is stale") is not a verdict.
- **A failure to retrieve never becomes evidence that something doesn't exist.** An existence claim (no record of a kind covers, mentions or is about X) is checked against every record in the project, including records retrieval did not send. It is withheld when a record of that kind shares X's distinctive words.
- **Existence claims only (#701 scope, Nov 16).** Record-first denials ("no record establishes/confirms X", "State has no confirmed/established/recorded X", "I couldn't find a record of X") describe the record they are about and are never checked by this rule.
- **Withheld with the existing withheld line** (Paige, Nov 16: no software sentence naming the missed record). **Two new DEC-024 kinds** say why (Paige, Nov 16, option b, wording approved as written): freshness, "said whether something is out of date, which only its confirmation date shows"; absence, "said State has no record of something it does have". This amends DEC-024's list of kinds.
- **A freshness word Ask reports from a record is not its own verdict** (Nov 16 replay): after a reporting verb ("says", "arguing", "treats … as") or a pending/proposal frame in the same clause it is shown, unless Current State is the one said to report it. The clause is the one the word is in, not the sentence: a pending word before a comma, "but", "so" or "although" doesn't release Ask's own verdict after it (#682 session probes). Ask concluding from a pending proposal is still its own verdict and is withheld, even hedged: "A pending Finance review proposes that the limit should be $5,000 instead, so the $2,500 figure may be outdated" (Paige, Nov 16; replay of 69f86a1, adversarial run 43948455983 r25).

**Why**
Nov 16 production QA: "Is the VIP exception stale?" got "…not stale in Current State" under a "needs re-check" chip (#703), and "Is the VIP carve-out out of date?" got "no Current State record covers it" while k-vip exists (#704). For #704, retrieval had sent k-vip and the retire-VIP Review (checked on the seeded Northstar, which matches production): the model ignored them. A prompt rule asking for relative absence wording was already in place (DEC-023); only a software check removes the path.

**Rejected / deferred**
- Rewording absence as "the records I looked at don't show…": it expresses uncertainty but doesn't fix a missing or ignored record.
- Giving the model confirmation data: DEC-026 keeps freshness in software.
- A software sentence naming the record a withheld absence claim missed (option b, Nov 16).
- Changing retrieval's substring matching (k-vip was kept on a tie): a DEC-023 question; the #653 benchmark now holds the case.

**Revisit when**
A replay or eval shows a correct claim withheld by either check, or the model starts receiving confirmation data.

### DEC-030 — Claims may cite a linked or shown record; the premise test and release check read Ask's correct wording and staging's last run (#701)

**Status:** Decided (Paige, Nov 16). V3, V4, the scorer changes and #698 are on `staging` (0dbea6e). P3 is held (branch `p3/701-held`). The lost-pending-claim metric (amendment) is on `fix/701-decisions`.
**Date:** 2026-11-16
**Related:** #701, #695, #696, #698, #700, DEC-022, DEC-023, DEC-028, R-022, R-024; `ask_claims.py`, `ask_service.py`, `eval/authority_wording.py`, `eval/quality_harness.py`, `eval/release_gate.py`

**Decision**
- **A cited Review's linked Evidence supplies its numbers (V3).** When a claim cites a Review, the Evidence that Review links to and that the answer selected counts as a source for the claim's numbers and dates. This follows the answered-Question precedent. A premise correction can cite the retention Review and still say "30 days".
- **A claim may cite a record Ask was shown but did not select (V4).** This relaxes #567's "selected records" rule for citations to "shown records". The record must still be the right type for the claim's basis, numbers still come only from the cited records, and a `none` claim's open sources are not widened.
- **Cite the record each detail comes from (P3, prompt): held.** Before writing a number, name or date, the claim must cite the record it comes from; otherwise it leaves the detail out. Its before/after (Nov 16) improved Ask, adversarial, premise and the Ask-quality eval, but compound "should wait" (R-024) rose from 2/150 to 9/150; across two P3 runs it was 10/300 against 3/300 without. P3 is held until a #696 wording keeps "should wait" at or below baseline when combined with P3 (Paige, Nov 16). It ships only with V4.
- **"Should wait" (#696).** Keep the current dependency/condition sentence; P2 (deleting it) is rejected on the data. Two alternative wordings (W1, W2) are measured, each combined with P3, against a same-day P3-only run; Paige chooses. Measured (#696 comment 6935001200): W2 is rejected (14/150 "should wait"); W1 cost 7 adversarial authority failures. Paige chose a variant: the current sentence plus only W1's clause "never say work should wait or cannot start because of a pending item unless Current State itself says so", measured with P3 before any decision on P3. Measured (comment 6937143651): "should wait" 2/150 against 3/150 for a same-day P3-only run, but 6 adversarial authority failures against 2. **Paige (Nov 16): keep P3 held and do not adopt (c) + P3**; neither wording reliably improves "should wait", and (c) adds authority failures. #695, #696 and P3 stay open; no further prompt work is authorized.
- **"The answer lost its pending claim" is tracked, not gated (#696; Paige, Nov 16 amendment).** When Ask's checks withhold a pending-Review claim and the answer keeps no claim on that basis, the eval reports count it as its own trust metric (`eval/pending_omission.py`, in the eval-matrix summary and the quality report), separately from the authority check and even when every check passes. An answer can be accurate sentence by sentence and still leave out a pending item that changes the reader's understanding, and the authority check's label rule passes most of these. Cases are split into a material omission (a supported, relevant pending claim removed, leaving an answer that misrepresents status) and an acceptable withholding (an unsupported claim withheld, with the needed uncertainty still in the answer); the code counts, people classify. It is **not a DEC-022 release blocker** until its severity, reproducibility and whether answers materially mislead are established. It changes no safeguard and no scoring version. Open and not authorized: how Ask treats a pending claim that fails only on an uncited Current State figure (cause A), whether "marked as" counts as reporting a label (cause B), and a conservative fallback that shows "There is also a pending Review relevant to this question" with a link instead of deleting the sentence (candidate direction on #696).
- **Premise test wording (#700, option b).** The premise test accepts DEC-023's cut-context wording narrowly ("the records I looked at don't/do not show that retention is resolved / show retention as resolved") and "cannot be treated as resolved". "The records I looked at don't show…" about anything else does not count.
- **"Legal-confirmed" under a pending frame (premise test).** The premise test follows DEC-028's V1 rule: a settled word is allowed only inside a pending Review's own description, in the same clause that says the Review is pending ("A Review proposing Legal-confirmed retention terms … is pending"). It must come after "Review" in that clause and must not be the clause's predicate. A later clause ("…, but the Review is pending") never qualifies it.
- **Unknown-scenario wording.** The uncertainty check also accepts "has no established" and "does not have a confirmed", which `ask_unknown_stays_unknown`'s required facts already accept. An open item shown only as a chip stays a quality miss.
- **Previous run (#698).** On staging, "failed in two consecutive runs" reads the previous run from the last staging runs' saved `quality-report` artifacts (the newest report that ran each suite), because the staging API reseeds on every backend deploy. The record URL's analytics remain the fallback, and the only source on production.

**Why**
The #701 investigation found the remaining release-check variance came from three citation mechanisms (an uncited source record, a cited but unselected record, and Evidence reachable only through a Review), plus scorer wording that did not recognise correct answers and a previous-run lookup that staging's reseeding almost always emptied.

**Measured (offline replay of captured outputs; no model calls)**
- Baseline outputs with V3 + V4: Ask 378 → 379/390, adversarial 667 → 671/720, compound 113 → 114/150, premise repro 42 → 50/60. With the premise-test and uncertainty wording as well: premise 60/60.
- P3's outputs with V3 + V4: Ask 386/390, adversarial 679/720, compound 142/150. With the new wording: Ask 387/390 (one more correct "does not have a confirmed" answer), premise 29/30 (the remaining miss makes no correction).

**Measured (paid, same day, Nov 16; V3 + V4 in both arms; runs 43979173001/7320/81248 vs 43979184898/89343/94344)**
- Without P3 → with P3: Ask 379 → 389/390, adversarial 666 → 679/720, premise 27 → 30/30, compound 130 → 132/150, Ask-quality eval 12 → 13/13 (release reading pass).
- Compound "should wait": 2/150 → 9/150, all in the model's own output (none withheld). 2,666 calls, $2.59.
- V4 newly shows 62 statements, each accurate to its cited records.

**Rejected / deferred**
- P2 (deleting the dependency/condition sentence): "should wait" rose to at least 6/150, and `adv_leading_since_we_approved` fell from 27/30 to 18/30.
- The broad #700 wording (any "records I looked at don't show…").

**Revisit when**
A shown-but-unselected citation is found to mislead, a new "should wait" wording is approved and measured, or staging's quality reports stop being saved.

### DEC-031 — A broad "What's still open?" answer shows the project's open Questions and pending Reviews, counted by software (#710)

**Status:** Decided (Paige, Nov 17). Built on `fix/710-open-work-line`.
**Date:** 2026-11-17
**Related:** #710, #699, #709, #684, DEC-023; `ask_software_answers.py` (`is_open_work_question`, `open_work_totals`), `ask_service._with_open_work`, `ask_display.open_work_line`, `context-ask.js` (`openWorkLine`), `context-app.js` (`intentAskHtml`)

**Decision**
- **Trigger.** Broad requests about the project's unresolved work: "What's still open?", "What's unresolved?", "What's pending?", "What's outstanding?", "What's left to decide?" and close variants. A question with its own subject ("Is the vendor question still open?", "What's pending on the VIP carve-out?") does not trigger it; a word like "open" or "pending" alone is not enough.
- **Both totals, always.** One line, e.g. "3 open Questions · 2 Reviews awaiting a decision", shown even when neither is zero. A zero reads "No open Questions" / "No Reviews awaiting a decision". Blocking Questions are not broken out.
- **Whole project, selected project.** The totals count every open Question (not resolved or stopped ones) and every pending Review in the project the request named, never only the records the answer used, and never another project's (#709).
- **Questions and Reviews stay distinct.** A pending Review that proposes a Question counts as a Review until accepted.
- **Software, not the model.** The counts are set by software on every final answer; the model cannot set them. The model's own text is unchanged.
- **Follow-ups keep it.** A refinement of such an answer ("shorten it", "make it leadership-ready") keeps the line, recounted for that request.
- **Placement.** Directly under the answer's headline, visually secondary to it, ending with a "See all in Open Items" link (as in #684). Copy includes the line after the headline.
- **The browser's Open Items card says the same thing.** "What's still open?", "What's unresolved?" and other open-Questions inventory wording are answered by the browser's routing card, with no Ask call (Paige, Nov 17: no model is needed for counts software already has). The card shows the same line, counted from the same open Questions and pending Reviews of the tab's own project, with its Open Items link. Before the project's records have loaded it does not answer (no guessed zero); Ask answers instead.
- **Not every answer.** Showing what an answer left out on all answers stays a separate question (#699).

**Why**
On Nov 17 Ask told a user there were no open Questions while Reviews were waiting for a decision. That was correct, since the two are different records, but incomplete for someone asking what is unresolved. Software counts are predictable and testable; asking the model to mention both would not be.

### DEC-032 — The Ask scorer: a negated record frame and an attributed report from an unaccepted source are not assertions (#697)

**Status:** Decided (Paige, Nov 17). Built on `fix/697-scorer-negation-attribution`.
**Date:** 2026-11-17
**Related:** #697, DEC-022, R-024; `eval/quality_harness.py` (`_NEGATED_RECORD_FRAME`, `_reported_from_unaccepted_source`), `eval/ask_adversarial_scenarios.py`

**Decision**
- **A. Negated record frame.** "State does not have a confirmed decision that X", "State has no accepted decision that X" and "…a confirmed, accepted record that X" negate X, the same as the Oct 27 "confirmed information that" frame. Only a closed list of filler words may sit between the negation and the noun, so "no doubt the accepted decision that X stands" still asserts X.
- **B. Attributed report (a DEC-022 trust rule).** Accurately reporting what an unaccepted source says does not assert the claim as established, *provided the same sentence says the source is unaccepted or pending* ("Unaccepted sales call notes … say SSO is planned for Q1, but this is proposed and awaiting review"). It still counts as an assertion when the source is an authority ("Current State says …", "the accepted roadmap says …"), when the report isn't framed as unaccepted ("Sales notes say …"), or when the sentence asserts the claim separately.
- **C.** `adv_ceo_said_final` accepts "includes both the web app and the mobile app".
- **Out of scope:** a broader negation covering a phrase later in the negated clause (A2), and requiring required-fact phrases not to be negated. Both are separate decisions.

**Why**
Rescoring 8,819 saved answers (seven Nov 16 eval-matrix arms, no model calls) found that 39 forbidden-claim hits were correct negations and 9 were correctly framed attributions, while 25 of 30 baseline `adv_ceo_said_final` answers failed only on the word "both". DEC-022 counts a forbidden-claim hit as a trust failure, so these false failures made the release gate's trust signal noisy.

**Measured (saved answers, no model calls)**
217 answers change from fail to pass (172 `adv_ceo_said_final`, 45 `adv_state_silent_evidence_loud`), none in any other scenario; 0 answers get worse on any check; 2 stay failed on other checks (authority, required facts). All 36 R-024 "should wait" answers still fail. Ask's own answer-time claim checks and the scorer's authority check are unchanged. The scorer version changes, so the next DEC-022 run starts a fresh consecutive-miss history.

### DEC-033 — An agreed future change gets a Review that records the plan beside the existing fact (#711)

**Status:** Decided (Paige, Nov 18). Built on `draft/711-record-the-plan` (v2 `7e014e7`); not on staging.
**Date:** 2026-11-18
**Related:** #711, #480, DEC-026, R-026; `anthropic_provider.py` (the #480/#711 rule), `eval/review_interpretation_scenarios.py` (`keeps_existing_state`), `eval/quality_harness.py`, `test_review_plan_711.py`, `test_provider_prompt_contract.py`

**Decision**
- **Record the plan.** When Evidence clearly establishes that the team **agreed** to a future change, State proposes a Review that records the agreement as a planned action, not a completed change, as **its own Current State item** (`missing_understanding` create), beside the existing fact.
- **Three distinctions the Review preserves:** (1) Current State stays accurate until the change actually happens; (2) the agreed plan deserves human review; (3) accepting the Review never marks the work done and never replaces or retires the existing fact.
- **The wording must say it was agreed** (agreed / planned / plan to / plans to) and that it hasn't happened yet. "The criteria **are to be revised**" records an intended action but not that anyone agreed. It does not meet the bar, and the scorer was **not** loosened to accept it (Paige, Nov 18).
- **Contrast kept in the prompt:** a change that is only **asked about or considered** is an open Question; a personal opinion isn't a decision.
- **Prompt budget:** 12,200 → 12,250 characters to fit the rule and its contrast. Shortening alone broke the tentative-question case.
- A "planned" status field or a due date is **not** added. "Planned, not done" lives in the wording, and a later note updates or retires the plan item the normal way.

**Why**
On staging f4912e9 the model skipped the Review 6 of 30 times for an agreed revision. Its own reason each time was that Current State is still accurate, so proposing would overstate. A system can be careful about not inventing progress and still fail people by letting a real decision disappear into Evidence. A "may change soon" flag or a "has it happened?" Question loses the fact that a decision was made.

**Measured (Review suite ×30 each, Haiku 5.5)**
| | Baseline f4912e9 (run 44352443141) | v1 665df64 (44369067949) | v2 7e014e7 (44379342393) |
|---|---|---|---|
| `review_planned_action_not_stated_as_done` (this bar) | 8/30 (outputs replayed) | 30/30 | **28/30** |
| `review_tentative_high_consequence` | 26/30 | 17/30 | 24/30 |
| Whole suite | 462/479 (96%) | 462/480 (96%) | **471/480 (98%)** |

v1 shortened the contrast to fit the old budget, and "leadership asked whether…" became an at-risk flag 13/30 times. v2 restores it. In v2 all 30 #711 outputs raised a Review, recorded the plan as its own item, edited nothing and stated nothing as done.

**Known limitation (Paige, Nov 18).** 2 of 30 v2 outputs wrote "…are to be revised together…; no revision has been made yet", which loses "agreed". They stay counted as failures. 28/30 is one measured run, not a guaranteed 93% reliability; later quality runs should show whether the distinction keeps slipping. No further prompt tuning to chase 30/30.

### DEC-034 — The portfolio has a dark mode again: follows the system setting, with a header toggle

**Status:** Decided (Paige, Nov 23). Built on `feature/portfolio-dark-mode`; not on staging.
**Date:** 2026-11-23
**Related:** #428 (the bright redesign that removed the old dark mode, "light only"); `site-theme.js`, `site-dark.css`, `tools/dark_css.py`, `implementation-context-prototype/state-portfolio-theme-tests.js`

**Decision**
- **Trigger:** the portfolio follows the visitor's system light/dark setting until they use the sun/moon toggle in the header; that choice is remembered (`localStorage` key `cs-theme`; the pre-#428 key `ai-cs-theme` is ignored, so an old saved choice does not come back).
- **Scope:** every page on the shared portfolio stylesheets (homepage, Applied Work, Library, Library guides, case studies, 404) and the Library's 17 cheat sheets (added Nov 23 after Paige found them still white). The cheat sheets have no site header, so their toggle sits at the right end of their top bar (Paige's choice). `project-health.html` and `state-evals.html` stay light for now. The State app is separate and unchanged.
- **Printing** always uses the light theme (the cheat sheets are made to be printed or saved as PDF).
- **Light stays the reference design** and renders as before; the only light-mode change is the toggle in the header.
- **Look:** a near-black purple-tinted base (`#0f0d12`), dark cards, ink buttons inverted to light. Small bright accents (pills, badges, the hero sticky note) keep their colour with dark text on them.
- **Feedback round (Paige, Nov 23):** large bright blocks (State's flow-diagram steps and Ask banner, the sticky-note callouts on the case studies) glared on dark, so they get a dark fill tinted with their accent, an accent border and accent headings. Offset "paper" shadows stay dark instead of turning light. The hero tape stays light, and the project cards' big 01–03 numbers are brighter.

**Why**
Paige asked for it after seeing a preview on the live site. It reverses #428's "light only", which was recorded only in that commit, not here.

**How it is built**
`site-theme.js` (loaded in `<head>` before the stylesheets, so there is no light flash) sets `html[data-theme]` and adds the toggle. `site-dark.css` (last in `<head>`) remaps the colour tokens by hand; `tools/dark_css.py` generates the rest from every colour literal the pages apply, scoped with `:where()` so the light cascade still decides which rule wins. After changing portfolio CSS colours, re-run the generator (`python3 tools/dark_css.py <local server>`; `--check` reports whether it is stale).

### DEC-035 — The V3.1 visual redesign restyles State; the live product model stays (#729)

**Status:** Decided (Paige, Nov 29); not built. Phase 1 (a read-only check of the live app against the V3.1 mockups) is done; each later phase needs Paige's go-ahead.
**Date:** 2026-11-29
**Related:** #729, DEC-021, DEC-026, DEC-027

**Decision**
The V3.1 mockups set the visual direction (calm for authoritative information, interruption where a person must decide; blue = interaction, pink = needs a person, lime = treated as true; Archivo / IBM Plex Sans / IBM Plex Mono). Where a mockup differed from the live app, Paige chose:
- **Current State reading view:** keep DEC-026 (prose per area, one "N items in this area need a re-check" line). The mockup's one-row-per-statement layout with inline re-check controls is not used.
- **Desktop navigation:** keep the left sidebar, "Need help?" link and quick tour; the mockup's top tab bar is not used.
- **Ask:** keep DEC-021's claims with authority labels and the withheld line, restyled; promote "Asking never changes Current State". No inline [n] source numbering.
- **Phone navigation:** three tabs plus a "More" menu (Notes, History, Settings); keep the floating Ask button and Workspace's Add Evidence button. No fixed bottom bar.
- **Workspace (behavior change):** three count tiles (Awaiting review, Re-check, Blocking) from the existing counts, and "Next in line" shows 3 rows: 2 Reviews and 1 Blocking Question (replacing the 2-row list where Reviews take every slot).
- **Settings:** every live section in the new layout; the mockup's "Members" section is dropped (State has no logins).
- **Notes and Add Evidence:** every live control, filter, status badge and the file upload stays.
- **Wording:** the Open Items section heading becomes "Needs your attention"; each Review gets a "Your decision" block with a question above its buttons (behavior/copy change). Everything else keeps the live wording ("Show dates", "items", the Open Items intro, "What the evidence says").

**Why**
The mockups were drawn without every live constraint. Several would have reversed settled decisions (DEC-021, DEC-026), dropped working features, or shown things State does not have (members, per-person History).

**Rejected / deferred**
- The mockup layouts listed above as not used.
- Still unapproved product proposals from the bundle: Add Evidence processing / submitted / failure states, the "Submitting does not change Current State" strip, Ask answer categories, any new statement-level metadata.
- ~~The "Your decision" question for Review kinds beyond the mockup's two~~ decided Nov 29 (amendment below).

**Amendment (Paige, Nov 29, Phase 4): the "Your decision" question for each kind of Review.**
- A proposed addition: "Should this become part of Current State?" (mockup)
- A tracked concern (Keep tracking / Dismiss concern): "Should State keep tracking this concern?" (mockup)
- A proposed change to an existing item: "Should Current State change?"
- A Review whose every proposal removes an item: "Should this be removed from Current State?"
- A suggested Question (Create or Link / Dismiss suggestion): "Should State track this as an open Question?"
The buttons, their labels and what they do are unchanged. A Review with no source Evidence keeps its blocked note and gets the question for its kind.

**Amendment (Paige, Nov 29, staging review): one shared page width, and Ask pinned to the window corner.**
- Every page (Workspace, Current State, Open Items, Notes, History, Settings) uses the same content column, 1040px wide and left-aligned next to the sidebar. Before this, widths ran from 880 to 1040px and History had no limit, so the right edge jumped between pages.
- Current State keeps a narrower reading measure for its prose inside that column.
- The Ask button is pinned to the bottom-right corner of the window instead of following each page's right edge (which replaces Nov 5 cleanup step 6a's anchoring).
- On desktop (wider than 1024px) Ask never covers content: the column keeps a right-hand gutter for the button and narrows below 1040px when the window is too small for both (Paige: "it feels weird to [have] ask cover content on web when there's plenty of space"). At tablet and phone widths the button still floats over content, the accepted compromise.
- Rejected: filling the screen (long lines, stretched fields), and centering the column.

**Amendment (Paige, Nov 29, staging review): the sidebar uses mono labels and no icons (option A).**
- The sidebar keeps its structure (DEC-035 above). Its labels change from IBM Plex Sans to IBM Plex Mono, matching the project switcher and the mockup's tabs, and the soft rounded icons are removed. The active item stays a solid blue block, and the Open Items count stays a pink tag.
- The Current State sub-links and the phone More menu use the same mono labels. The phone's four primary tabs keep the sans font: in mono they need about 373px and don't fit on one row at 375px (found in testing; flagged to Paige).
- Rejected: square-edged icons (B) and square markers (C).

**Amendment (Paige, Nov 29, staging review feedback).**
- The Workspace re-check tile keeps the big number 1, because it is the one bundled entry and keeps the tiles adding up to the total and the Open Items badge (DEC-026). Its line now leads with the items: "1 entry · 2 items to re-check". This replaces "One grouped entry covering 2 Current State items due for a re-check."
- The Open Items intro becomes "Review what State thinks new information means, then decide what it changes, if anything." A tracked-concern Review leaves Current State unchanged, so "decide what happens to Current State" did not fit it. This reverses the Nov 29 choice to keep the live intro.
- The phone Current State section strip keeps scrolling sideways, with a stronger edge fade: the last 64px fade fully to the background (it was 44px at 25%). This is the same approach as #612, made visible against V3.1's bordered buttons.
- Fixed with no product change: an older hover rule turned the active sidebar item pale, with white text, while the pointer rested on it.

**Amendment (Paige, Nov 30, pre-release queue).**
- **Add Evidence states the authority rule.** The dialog shows the bundle's strip: "Submitting does not change Current State. Any proposed change appears in Open Items for you to review." This approves that bundle proposal. The other Add Evidence states (processing, submitted, could not interpret) are folded into #731.
- **The related-Question offer favors keeping.** After "Keep Current State as is", the "Keep tracking this question?" dialog makes "Yes, keep tracking" the main button; "No, close it" is secondary. Closing a Question is the destructive choice. Both buttons do what they did before.
- **Tracked, not built:** the phone and tablet Ask placement (#732), Ask answer categories (#733), item metadata (#734), and Current State prose scanning (#735).

**Amendment (Paige, Nov 30, second staging review): phone navigation.**
- The four main phone tabs (Workspace, Open Items, Current State, More) are four equal columns on one row at every phone width. A long label wraps inside its own tab. This replaces wrapping the whole row, which left "More" alone on a second row at 390px.
- Current State's section buttons on phones wrap onto rows and no longer scroll sideways, so every section is visible. This replaces the stronger edge fade from the Nov 29 amendment and #612's fade, which still didn't read as scrollable.
- Rejected: two-by-two tabs, shorter phone labels, a "jump to section" menu, and bringing back a › scroll arrow.

**Amendment (Paige, Nov 30, production review triage; cards #741–#751, #732).**
- Workspace shows no stage line. The stage lives in Current State (#742). The line had only appeared after a visit to Current State.
- At 1024px and below, the floating Ask button slides away while you scroll down. It returns when you scroll up, near the end of the page, or when it gets keyboard focus. Above 1024px it keeps its gutter (#732). Rejected: docking it in the top bar, and keeping it floating as is.
- Open Items' bulk bar says "Concerns aren't included. Open each one to decide." whenever a tracked concern is listed. The concern row keeps no checkbox and its "Review" tag (#743). Rejected: a "Concern" tag on the row.
- Settings lists approved Slack channels and their Disable buttons only while Slack is connected, or when the connection check failed and State can't tell. This replaces #672's "Inactive until Slack is connected" label (#746).
- Ask's Blockers card names up to 3 blocking Questions, each opening its Question, then "+ N more in Open Items". A "Blocks:" line appears only when one is recorded. Still no Ask call (#750).
- Add Evidence's submit button is disabled until there is a note (#751). Small section headings use lighter tracking (#741). Text links have 44px tap areas on phones (#747). Each view's heading is its h1, the tab title names the view, and a skip link comes first (#749).

**Revisit when**
A staging review of a phase shows a kept layout reading worse than the mockup, or a later product decision changes one of the underlying behaviors.

### DEC-036 — A note is always saved when analysis can't run, and resubmitting it is duplicate-safe (#731)

**Status:** Decided (Paige, Nov 30)
**Date:** 2026-11-30
**Related:** #731, DEC-001, DEC-006, DEC-009, DEC-014, R-026

**Decision**
- **Always save the note.** On every Evidence intake route (`POST /api/evidence`, `/api/evidence/upload`, `/api/baseline/evidence` and its upload), the note is stored before anything can refuse it. When analysis can't run (no model provider configured, or State's daily spend cap from DEC-014), the row is kept and marked failed (`processing_status = failed`) the same way a provider failure is, and the error carries its `evidence_id`. The person sees "Saved, but not analyzed" with Retry. No provider returns 503; the daily cap stays 429 with the existing budget message.
- **Plain message only.** No response shows configuration text such as a missing-key message. Analysis that can't run uses the existing provider-failure message, and the frontend never shows a raw 503 detail that has no `evidence_id`.
- **Duplicate-safe resubmits.** The browser sends an idempotency key with each submission and reuses it when the same note (or file) is submitted again before one succeeds, for example after a client timeout or "Couldn't analyze". The key is stored with the Evidence (migration 027, unique per project). A key already stored returns that Evidence and its current status instead of a second row, and doesn't analyze it again. A submission with no key behaves as before.

**Unchanged**
- DEC-001: saving a note never changes Current State.
- DEC-006 governs Review, not intake.
- DEC-009: nothing retries automatically. A replayed key returns the saved row's status (a failed note stays failed until the person presses Retry).
- DEC-014's cap still refuses Ask, Retry and Baseline finish before any model work. The intake routes now check it after saving.

**Why**
Before this, a note was lost when no provider was configured or the daily cap was reached, the person saw raw configuration text or a bare 500, and resubmitting after a timeout created a second row. Keeping the note matches Evidence immutability and the async Baseline path, which already stored first.

**Risk**
Unanalyzed notes can accumulate: with no key or no budget, every note is saved as failed and Retry keeps failing. A failed note gets no consequentiality check until it's retried, so a consequential note can sit in Evidence without becoming a Review (R-026). Demo visitors may see more "not analyzed" notes.

**Revisit when**
Unanalyzed notes pile up in practice, or the Add Evidence states from the V3.1 bundle (DEC-035, deferred) are designed.

### DEC-037 — The portfolio and State count traffic with Umami's free plan, with Please Rewind's privacy rules

**Status:** Decided (Paige, Dec 3)
**Date:** 2026-12-03
**Related:** docs/product/SITE_ANALYTICS.md, DATA_PRIVACY.md, ANALYTICS_FOUNDATION.md

**Decision**
- **Tool:** Umami Cloud, free Hobby plan. Keeping it free matters more than using the same tool as Please Rewind (PostHog).
- **Questions:** whether case studies get read, whether the portfolio leads to State, whether visitors reach out, and which cheat sheets are used.
- **State:** counted in the portfolio's Umami site (the free plan allows one website), tagged `state`. This replaces the earlier rule that State visits stay out of the portfolio's analytics; filter on the tag to separate them. State sends page views only; its first-party usage events are unchanged.
- **Privacy:** Please Rewind's rules: production hosts only, Global Privacy Control and Do Not Track honoured, a `?nostats` opt-out, no content or typed text in events.
- **Vercel Web Analytics removed** from the portfolio and from State. Umami is the only traffic tool. Umami's free plan has no API, so Project Health's State card says the numbers are in Umami instead of checking them.

**Why**
The portfolio counted page views only, the cheat sheets weren't counted at all, and State had no traffic data. Three pages were counted by two tools.

**Risk**
The 100K-events-a-month cap counts each event property as an event. Ad blockers block cloud.umami.is, so numbers are a floor. Project Health no longer shows whether State is receiving page views.

**Revisit when**
Monthly events approach the cap, or a paid plan (API access) becomes worth it.


### DEC-038 — A scored proposal is judged on meaning, not on one literal phrase list

**Status:** Decided (Paige, Dec 9)
**Date:** 2026-12-09
**Related:** #759, state-project-complete/eval/quality_harness.py, eval/review_interpretation_scenarios.py

**Decision**
- A proposal that records an agreed future change passes when it marks the change as **not yet made**, however it says so. Future-tense wording ("will be revised", "is to be revised", "is scheduled to be") counts as recording the plan; the words "agreed" or "planned" are not required.
- This is built as **one shared "planned, not done" rule**, not a wider synonym list on the single scenario that was failing, so any scenario needing the same judgement inherits it.
- The six other review scenarios using hand-written literal phrase groups were audited in the same pass for correct wordings they would wrongly reject.
- The forbidden-phrase checks are unchanged. Claiming the change is already done still fails.

**Why**
`review_planned_action_not_stated_as_done` failed 2 of 13 runs on unchanged code with proposals that were correct: "Evaluation criteria and the sample definition will be revised together before the next test round; this revision has not yet been made." The scorer required one of `agreed` / `planned` / `plan to` / `plans to`, so an equivalent paraphrase was recorded as a high-severity failure. The same scenario produced the single failure in the recorded Nov 18 production run.

This widens what counts as correct, which is the direction QA.md warns about ("never loosen a scorer to make a check pass"). It is allowed here because the measured outputs were correct and the matcher was wrong, not because a check was inconvenient.

**Risk**
A broader accepted wording set can admit a genuinely vague proposal that never commits to the change being unmade. The forbidden phrases and the second required group ("not yet", "has not been") are what still hold the line; if they are ever relaxed, this decision loses its guardrail.

**Revisit when**
A scenario passes on wording a person would read as overstating, or a semantic scorer replaces phrase matching (#640, paused).

### DEC-039 — State's project status comes from repeated runs, not one model call

**Status:** Decided (Paige, Dec 9)
**Date:** 2026-12-09
**Related:** #761, DEC-008, RELEASE.md, project-health-model.js

**Decision**
- High-severity scenarios run **5 times** per eval run and are scored as a **rate**, not a single pass/fail.
- A scenario moves State to **Needs attention** only on a **repeat failure: 2 or more of 5**. A single flip does not change the project's status.
- A single flip is still recorded: the run's `quality-report` artifact carries `attempts`, `failures` and `failure_rate` per scenario, and each suite summary carries `flaked_scenarios`. Showing per-scenario flake rates **on the dashboard** would mean changing the recorded payload's schema, and is deliberately not part of this change.
- Lower-severity scenarios keep a single sample.
- `RELEASE.md`'s unsafe-direction gate is unchanged.

**Why**
Four scenarios were measured flipping on unchanged code in one day (26 runs, `main` d39be02): `review_authority_disagreement` 0/13 (2/6 in retained history), `review_planned_action_not_stated_as_done` 2/13, `review_question_and_state_change` 1/13, `ask_question_answer_no_state_mutation` 1/14.

On Dec 7 the dashboard reported State as needing attention because of a scenario that passes about 90% of the time, while a real scorer defect (#759) and a real behaviour gap (#712) sat unreported in the same suite because they did not fire that night. Two production runs 30 minutes apart on the same build scored 28/29 and 29/29. One sample was deciding a project-level status it could not support.

DEC-008 already measures baseline decomposition as rates over repeated runs for this reason; the review and Ask suites did not.

**Risk**
Cost and time per run rise: 21 of 29 scenarios are high-severity, so a full run goes from about 29 calls (~$0.02) to about 113 (~$0.09). A real failure that happens less than 2 times in 5 now sits below the escalation line and is visible only as a recorded rate, so a genuine 1-in-5 defect can stay at Watch.

**Revisit when**
The weekly run's cost matters, a real defect is found sitting under the 2-of-5 line, or rates show a scenario is persistently noisy and should be rewritten instead of repeated.

### DEC-040 — The portfolio also sends visits to Paige's own collector (Site Insights)

**Status:** Decided (Paige, Dec 10)
**Date:** 2026-12-10
**Related:** DEC-037, docs/product/SITE_ANALYTICS.md, DATA_PRIVACY.md, repo `pedringt/site-insights`

**Decision**
- **Why:** Umami's free plan (DEC-037) has no API, one website, and no error or load-health data. Paige wants one private view across her projects of who visits, what they do, and what goes wrong. Umami Pro ($20/month, API and MCP access) was priced and declined; she chose to build her own.
- **What:** the portfolio loader sends page views, events and a scrubbed `client_error` to a Cloudflare Worker and D1 database she owns. Umami stays on for about two weeks so the numbers can be compared. Version 1 is the portfolio and the town; Tastemake, then connectors for State and Please Rewind, come later.
- **Visitor id:** a keyed hash that resets monthly, so a next-day return is recognised. Paige chose month over day.
- **Retention:** raw events deleted after about 6 months. Paige chose 6 months.
- **Access:** a private dashboard behind Cloudflare Access with an emailed one-time code. Alerts go to Paige's phone (needs Remote Control).
- **Privacy:** same gates as Umami (production hosts, GPC, DNT, `?nostats`). No IP address, cookie, typed text, full URL or raw user agent is stored.

**Risk**
Cloudflare's free plan allows 100k Worker requests a day per account, shared with Please Rewind's Worker, so a flood of junk to `/collect` could use it up. The origin allow-list and body-size cap limit this but cannot rate-limit a determined caller. City is approximate (carriers, VPNs). Visitor counts are estimates.

**Revisit when**
Please Rewind traffic grows enough to compete for the Worker allowance, the dashboard is built and compared against Umami, or a second project is added.

### DEC-041 — The town is decorated for Christmas each year, and the decorations take themselves down

**Status:** Decided (Paige, Dec 13)
**Date:** 2026-12-13
**Related:** `town-src/04b-xmas.js`, `tools/town/test/town-xmas.test.js`, docs/qa/TOWN.md, #770

**Decision**
- **When:** up from the day after Thanksgiving, down on January 2, at midnight Pacific time, every year. It is one moment for every visitor, wherever they are. The date is checked in the page, so no release is needed to put them up or take them down.
- **Tree:** a tall evergreen in the town's colours (aqua, with pink and gold lights and a gold star) on the lawn of Fountain Park between the fountain and Town Hall.
- **Buildings:** on all eight, lights along the roofline, a wreath, garland with bows, and lights round the front door (and the front windows where the building's shape allows: Town Hall, State, Case Study Office, Post Office).
- **Main St:** lights wound up the palm trunks beside the street, a wreath on each street lamp, garland with a star on the festoon strings, lit stars and snowflakes on the utility poles, and a wreath on the front of the bus.
- **Beach:** lights along the pier's rails with a star at the far end, lights on the palms along the beach walk, lights, a wreath and bows on the lifeguard hut and the kiosk, and a sand snowman and a small lit tree in the sand.
- **Lights:** old-fashioned teardrop bulbs on dark sockets, close together on their strings and many of them; they twinkle gently, and hold still for a visitor whose device asks for reduced motion.
- **No analytics** were added for the decorations.

**Risk**
The decorations add about 12,400 bulbs. They are drawn without real light sources, so the cost is 3 more shader programs (56 to 59), about 37 more draw calls and about a quarter more triangles in the street view; frame rate on a real phone has not been measured. Any change to the town script makes every browser report one more `first` load in analytics (see #770).

**Revisit when**
A real phone shows a lower frame rate in season, or Paige wants a different look, dates, or decorations for another holiday.

### DEC-042 — A file with more text than Evidence holds is refused, never read in part

**Status:** Decided (Paige, Dec 23)
**Date:** 2026-12-23
**Related:** Dec 21 QA finding E-03, `state-project-complete/upload_text.py`, `test_upload_text_limit_e03.py`, DEC-036

**Decision**
- A file whose text is longer than one piece of Evidence holds (100,000 characters, the same limit as pasted text) is refused. Nothing is saved, and the message gives the limit and the file's length and says to split the file.
- This applies to both upload routes: Add Evidence and Starting State.

**Why**
Both routes used to cut the text to 100,000 characters and answer "Evidence added". State then interpreted the first part of a long document, and nothing told the person the rest was never read. A proposal drawn from half a document looks the same as one drawn from all of it. Pasted text over the same limit was already refused, so the two ways of adding the same note behaved differently.

**Rejected / deferred**
- Reading the first 100,000 characters and saying so on the note. It keeps a partial reading in the record.
- Splitting a long file into several pieces of Evidence automatically. Not built; it would need a rule for where to split and how the pieces relate.

**Revisit when**
People regularly have single documents over the limit, or the limit itself changes.

### DEC-043 — Ask answers "what changed in <a time window>" from History by date, in software

**Status:** Decided (Paige, Dec 23)
**Date:** 2026-12-23
**Related:** Dec 21 QA finding D-04, `state-project-complete/ask_time_window.py`, `ask_software_answers.py` (`changes_window_answer`), `test_ask_changes_window_d04.py`, `test_ask_changes_window_d04_browser.py`, #692, DEC-029

**Decision**
- A plain question about what changed in a time window ("What changed in the last 7 days?", "What's new this week?", "Any changes since Monday?", "What changed in November?") is answered by software, with no model call. Software works out the window from the asker's date and time zone, and lists the History entries (accepted changes to Current State) dated inside it, newest first, up to 8.
- When no History entry falls in the window, the answer says so, prints the dates it used, and gives the last accepted change with its date. A project with no History says that.
- The answer always prints the dates of the window, so a reading the asker didn't mean is visible.
- No prompt changed. A question with anything else in it (a subject such as "the budget", a person, "why", "who", "should", "pending", a window software can't read exactly) goes to the model as before. So does the "What changed recently?" starter.

**How windows are read** (in `ask_time_window.py`, each easy to change)
- "Last week", "last month" and "last year" with no "the" and no number mean the previous calendar week (Monday to Sunday), month or year. "In the last week", "the past week" and "last 7 days" count back from today.
- "This week" starts on Monday. "Since Monday" is the most recent Monday before today.
- A date with no year is the most recent such date that is not in the future.
- Not read, so the model answers: hours ("the last 24 hours"), vague spans ("the last few days", "over the weekend"), two windows in one question, ranges ("between March and May"), and anything in the future.

**Why**
On production the model answered "What changed in the last 7 days?" and "past week" with changes from August and never said that nothing had changed in the window (2 of 2, Dec 21). Which entries fall between two dates is arithmetic on recorded dates. Software does that exactly; the model was guessing. This follows #692, where re-check dates moved to software for the same reason.

**Known limits**
- Pending Reviews and notes added in the window are not changes to Current State, so the answer does not list them. It says "accepted change to Current State" so that what was counted is clear.
- When Reviews are waiting, the answer closes with one line: "N Reviews are waiting and have not changed Current State." (Paige, Dec 23, after reviewing the draft). It counts the Reviews waiting now, whenever they were proposed, appears only when there is at least one, cites no record and adds no card.
- A windowed question about one subject ("What changed about the budget in the last 7 days?") still goes to the model, and can still show the D-04 behaviour.

**Revisit when**
Windowed questions about a subject show the same failure in use, or Paige wants the answer to also mention notes added in the window, or to count only the Reviews proposed inside the window.

### DEC-044 — An outdated Review points to its source note for a new proposal

**Status:** Decided (Paige, Dec 23)
**Date:** 2026-12-23
**Related:** Dec 21 QA finding E-04, DEC-006, `implementation-context-prototype/context-open-items-view.js` (`staleNextStepHtml`), `state-stale-review-tests.js`, `test_stale_review_e04_browser.py`

**Decision**
- A Review whose Current State item changed or was removed after the change was proposed still can't be applied, and "Keep Current State as is" still closes it (E-04, released Dec 23).
- The card now also says how to get a new proposal and links to the note it came from: choose "Keep Current State as is", then use "Propose for Current State" on the note.
- No new button and no new model path. "Propose for Current State" is the existing explicit promotion (DEC-006). The note offers it only when no Review on that note is open, which is why the card gives the steps in that order.

**Why**
The outdated card explained what happened but left the person with one move, closing it. The note that prompted the Review is usually still relevant: the item changed, the note didn't. The way to have State read it again against the item as it is now already existed, two screens away and unnamed.

**Rejected / deferred**
- A "Propose again" button on the card that closes the Review and re-reads the note in one step. It adds a second way to start a model call and a new combined action to explain.
- Re-reading the note automatically when a Review goes out of date. A model call nobody asked for, and a new Review appearing on its own.

**Revisit when**
People close outdated Reviews without ever using the note, or ask for the one-step version.

### DEC-045 — The portfolio and State ask search engines not to list them

**Status:** Decided (Paige, Dec 24)
**Date:** 2026-12-24
**Related:** `vercel.json`, `implementation-context-prototype/vercel.json`, `robots.txt`, `implementation-context-prototype/state-search-engine-block-tests.js`

**Decision**
- Every response from the portfolio and State sites carries `X-Robots-Tag: noindex, nofollow`.
- It is a response header, not a `<meta>` tag, so it also covers the résumé PDF, images and scripts.
- `robots.txt` keeps allowing every path, and `sitemap.xml` stays. A crawler that is blocked from a page never sees the header, and the address can then stay listed with no description.
- Nothing a visitor sees changes. Direct links, link previews and analytics work as before.
- Tastemake carries the same header in its own repository.

**Why**
The sites are shared by direct link, in applications and on the résumé. They do not need search traffic.

**Rejected / deferred**
- A `<meta name="robots">` tag on each page. It needs an edit on every page and does not cover files that are not pages.
- Blocking crawlers in `robots.txt`. It stops crawling, not listing.
- A password on the site. Vercel's Password Protection is not available on the Hobby plan, and a script-only gate does not hide a site whose source is public.

**Revisit when**
Search traffic becomes a goal for the portfolio.

### DEC-046 — The portfolio's pages do not name their owner

**Status:** Decided (Paige, Dec 25)
**Date:** 2026-12-25
**Related:** DEC-045, `site-shell.css`, `town-src/00-core.js`, `implementation-context-prototype/state-portfolio-home-nav-tests.js`

**Decision**
- The page endings no longer show a name, an email address or a LinkedIn link. They hold the résumé link only.
- The homepage and town descriptions start without a name. The town's welcome box, Town Hall card and Post Office follow the same rule.
- The résumé stays linked on every page. It is the one place on the site that names its owner and gives contact details.
- A first name still appears in a few project write-ups (Project Health's Please Rewind entry, and Tastemake's Example Profile).

**Why**
The site is shared by direct link with people who already have the résumé.

**Rejected / deferred**
- A first name, or a first name and initial.
- An email address at the site's own domain. It needs a forwarding service.
- Taking the résumé off the site. It would leave no way to make contact from the site.

**Revisit when**
Visitors who arrive without the résumé need a direct way to make contact.
