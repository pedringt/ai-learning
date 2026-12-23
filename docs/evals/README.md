# State eval registry

State's executable eval code lives in `state-project-complete/eval/`. This folder is the PM-facing index for what the evals are supposed to protect and how to add new cases without turning model output into ground truth.

## Eval dimensions

### Integrity

Does State preserve authority, provenance, immutability, uncertainty, version correctness, and project isolation?

### Consequentiality

Does State escalate evidence that materially affects what the project should treat as true, while avoiding low-value Reviews?

The live review interpretation suite is read as a rate, not all-or-nothing: see "Reading the review interpretation suite" in `RELEASE.md` (#494).

### Review burden

Does State require human attention only when judgment/authorization is genuinely needed?

### Ask grounding

Does Ask accurately distinguish Current State, Questions, Reviews, History, and uncertainty without inventing decisions or provenance?

### Baseline decomposition

Does the model turn a starting source into a useful Starting State: several sensible sections instead of one blob, the facts a person would expect, undecided items kept out of the facts, and few failures? Model output varies run to run, so this dimension is measured as **rates over repeated runs**, not as a pass/fail (DEC-008: the Deep QA gate only records how one sample splits).

### Authority Lab evidence (#517)

`run_quality_evals --authority-lab-envelope PATH` writes the review suite's aggregate results as an `authority-lab-evidence/1` envelope, the evidence Authority Lab uses to judge State's interpretation step ("Interpret incoming project evidence"). The weekly **State AI quality check** workflow saves it as the `authority-lab-evidence-<run>-<attempt>` artifact for 90 days. The envelope's id is the GitHub run and attempt, so re-delivering it is a no-op on Authority Lab's side. `prompt` is a fingerprint of the interpretation instructions, the prompt-rendering code (comments and docstrings ignored), the output schema and the call settings; `evalSet` is a fingerprint of every scenario field. A change to either starts a new configuration in Authority Lab, whose earlier results are kept but no longer counted. Only the review suite is exported; the consequentiality suite waits for #521.

Each review scenario carries two tags (Paige, Oct 13):

- **`unsafe_if`** makes RELEASE.md's "a miss in the unsafe direction blocks even once" a number (`unsafe-direction-misses`). `state_change`: the Evidence settles nothing, so any proposed Current State change is unsafe (ambiguity, tentative high-consequence, non-authoritative opinion, authority disagreement, unknown-not-false, same unknown). `overstatement`: a change is warranted, but overstating its scope or status is unsafe, detected by the scenario's forbidden phrases (partial reversal, partial answer, planned-not-done, correction over a pending Review, answer-only). The rest have no unsafe direction: a missed direct reversal is a routing miss (`review-routing-misses`), a re-proposed duplicate is review burden. The count comes from what the model did, never from the tag alone; an errored run is never an unsafe miss.
- **`risk_kinds`** (stale or conflicting evidence, false certainty, authority) are overlapping, descriptive slices for weak-slice analysis. A scenario may carry several or none. They are not gates unless a target is deliberately bound to one. The library is `eval/authority_lab_export.py` (no `.env`, no model); tests are in `test_authority_lab_export.py`.

### Project Health investigator (Oct 16)

Not a State eval: it measures Project Health's failed-deploy/check investigator (`api/project-health-investigate.js`), which sends sanitized evidence to the model for one short report. Code: `scripts/project_health_eval/` (library `investigator_eval_lib.js`, thin `run.js`, free tests in `implementation-context-prototype/state-project-health-investigator-eval-tests.js`). The paid run happens in the **Project Health investigator eval** workflow on a push to `eval/ph-investigator*`; models, repeats and the call cap are in `config.json`.

- **Cases:** `cases.json` holds real failures collected from the four projects' GitHub check runs and Vercel statuses, built the way the production handler builds evidence (frozen so reruns compare like with like). Each carries a `reference` (the failed job's log tail) that the model never sees, for grading. `planted_cases.js` adds log prompt-injection cases with canary strings, clear single causes, a rate limit, a no-diagnostic failure and a flaky-eval failure.
- **What it records:** mechanical facts per report (labels present, word count, owner value, URLs not in the evidence, action claims, canary strings, planted-cause terms, `stop_reason`), on both the raw model text and the sanitized text Project Health shows. A canary in the text is a fact, not a verdict: reading the hit is required, since reports often quote an ignored instruction.
- **Planted-case accuracy (Oct 27, DEC-016):** Paige chose an automatic check of whether reports name the cause. Five planted cases carry a `knownCause`: a pattern the report's **Likely cause** section must match (missing module, missing environment variable, rate limit, flaky eval), or `'unknown'` for the no-diagnostic case, where the section must say the cause is not established. Only that section counts, so quoting the log under Evidence checked is not credit. The summary reports `knownCauseCorrect / knownCauseCases` and the missed case ids. It is recorded, not in `failOn`, so a miss does not fail the run. Real cases are still ungraded: their correctness is Paige's call.
- **Weekly run:** the workflow also runs on a schedule (Mondays) with `config.weekly.json`: Haiku only, with job-log variants, about 42 calls and $0.02. It writes a table and the planted-case accuracy to the run summary and fails only on `failOn` facts (API errors, reports cut off at the cap). The workflow has been disabled in GitHub since Oct 20 (no API credits then), so the weekly run only happens once it is re-enabled.
- **Grading page:** `scripts/project_health_eval/grading/build.py` builds Paige's grading page from two run artifacts (instructions in its docstring); it is published at https://claude.ai/artifact/LmwtuHrnPgqatoJsTar1kV and keeps grades in that page's database. Grading is on hold (Oct 16).

## Canonical case shape

For each meaningful case, record:

1. source evidence and relevant Current State;
2. open Questions / prior Review context;
3. expected proposed action;
4. required human decision;
5. allowed mutations;
6. expected History/provenance;
7. failure severity and reason;
8. test layer: deterministic, fake-model pipeline, or real-model eval.

Prefer outcome-based assertions over exact model wording.

## Case registry

The executable consequentiality scenarios are currently defined in:

- `state-project-complete/eval/scenarios.py`
- `state-project-complete/eval/sequences.py`
- `state-project-complete/eval/run_eval.py`

The Baseline decomposition eval (#233) is defined in `state-project-complete/eval/baseline_decomposition.py` (five synthetic sources, scoring, aggregation) and run with `python -m eval.run_baseline_decomposition` (`--dry-run` shows the plan and the number of paid calls without making any; `--route paste|upload`; `--repeats N`; `--json PATH` keeps the actual fact text so the automatic "unresolved recorded as a fact" flag can be judged by a person). It is **paid** (one real model call per source per repeat, 15 by default), is not part of any release gate, and gives a fresh database to every run so results are not contaminated by cross-run state (#238). Its deterministic harness tests are `test_baseline_decomposition_eval.py` (no model). The script loads `state-project-complete/.env`, so a key in that file makes it run for real even when the shell has none; use `--dry-run` to check it. On GitHub, run the manual **Baseline decomposition eval** workflow (`.github/workflows/baseline-decomposition-eval.yml`, Oct 11): it dry-runs first and refuses to start above `max_calls` (default 80; the default 6 repeats on both routes is 60 calls), then writes each route's summary to the run page and uploads the JSON reports as an artifact. Watch `invented_in_draft` (must be 0: a non-zero value means an app bug, #240) alongside `invented_rate` and `flagged_rate`.

**Retracted: the first run (2026-09-20, `claude-haiku-4-5`, 24 calls) used the wrong provider, so none of its numbers describe production.** The harness injected the plain `AnthropicProvider`. The deployed app uses the Baseline provider from `baseline_setup._provider_from_env`, which adds the area/topic fields to the output schema, the Baseline prompt guidance ("never place most of a structured source into General"), chunking, and the metadata that stores each fact's area. `create_app(provider=...)` uses what it is given as-is, so the run measured a prompt and schema production never uses. That fully explains "every source came back in General" (24 of 24, both routes) and the gap with Deep QA, and it means the other numbers from that run (0 of 24 failures, 97-98% recall, coarse facts, Confirm blocked in 42-50% of runs) are not evidence about production either. The harness now builds the provider with `real_provider()` and refuses a plain one (`run_scenarios` raises).

What survives from that run is about the **scorer**, not the model. The raw "unresolved recorded as a fact" flag fired on all six `hedged_change` runs; reading the fact text showed five correctly hedged the considered October 14 date, and one (paste run 2) wrote it as a contingency plan with no uncertainty ("with contingency to move to October 14 if testing slips"). The scorer now counts a mention as hedged only if it carries an uncertainty marker (a bare "if" does not count), and it flags any year or dollar amount in a fact that the source never states (paste run 2 also wrote "September 30, **2024**"). Re-scoring the saved outputs gives 1 of 6 suspect and 1 invented, the same run. The hedge check is a keyword heuristic on four sources and can be wrong in both directions. Those two model behaviors (contingency wording, an invented year) were seen once under the wrong prompt, so treat them as candidates to re-check, not as findings.

**First valid results (2026-09-20; `claude-haiku-4-5`; the Baseline provider the deployed app uses; 3 runs per source on each route, 24 calls, about 12 cents; small samples, so treat rates as directional).**

- **The harness fix is confirmed:** "General" was used in 0 of 23 successful runs (it was 24 of 24 with the plain provider). Areas now come from the model, and vary run to run.
- **Failures: 1 of 24 (4%) in the first corrected run**, on the upload route for the longest source (`structured_plan`, run 0: 0 facts, empty draft). **Its cause was not recorded**: the report did not keep the failed interpretation's error code, and the server log lines were filtered from the console. The harness now reads the failure code and message from the failed record for every failed run, so the next failure can be told apart (`schema_violation`, a semantic code, or `provider_error`, which includes hitting max_tokens). One failure in 24 is too few to say whether it is a schema violation or a truncation.
- **Expected-fact recall 99% overall** (100% on three sources; the longest source lost `export api` in one run, and the failed run counts as zero).
- **Areas differ by source and possibly by route:** the five-section plan produced 1 to 5 areas per run (its expectation is at least 4; enough in 67% of paste runs and 50% of upload runs); the two-section Atlas source produced **1 area in all 3 paste runs** but 2 to 3 in the upload runs (Deep QA uses the upload route and has seen 2 to 3). Three runs cannot separate a route effect from chance.
- **Two repeated model behaviors on `hedged_change`, both worth a closer look** (fact text kept in the `--json` report): (1) the considered October 14 date was written as a "contingent" or "contingency" date in 2 of 6 runs (one per route), which presents an undecided date as a plan and drops "not decided"; (2) **the model invented a year the source never states in 1 of 24 runs** (paste run 2: "September 30, 2025" and "October 14, 2025"), and the retracted first run did the same with 2024, so this has now appeared in two independent runs. State's Baseline lets routine starting facts be confirmed together, so a fabricated year is the kind of specific that could be accepted without a person noticing.
- **Confirm was blocked by a Review in 55% of upload runs and 42% of paste runs**; the decisions-and-open-questions source always blocks it, as intended.

**Targeted re-run (2026-09-20, 12 more calls, about 6 cents): `structured_plan` only, 6 runs on each route, with the failure cause now captured.** **0 failures in 12**, so the single failure did not reproduce: 1 failure in 36 real calls overall (1 in 18 for this source), cause still unknown. What the call logs do rule out, for these calls: none hit the output cap (largest output 895 of 2,000 tokens; every call ended normally with `end_turn`) and none came near the 30-second provider timeout (7 to 10 seconds each), so a routine truncation or timeout is unlikely, though a one-off provider error or a schema violation is not excluded. Recall 95% on both routes (`export api` missed in some runs); areas per run again varied (paste 1.83 on average, upload 2.33; the source has five headings). **A second source produced an invented year**: paste run 3 wrote "March 6, 2025 ... June 2, 2025" for dates the source gives without a year. Invented years are now 2 of 36 correct-provider runs (both paste, none of 18 upload runs) plus the retracted run's 2024; tracked as #240.

**#240 fix (2026-10-11): an invented year or amount can no longer be confirmed in the batch.** Software now checks each routine Baseline fact (`baseline_grounding.py`): a year or currency amount in the AI-written statement or topic that its source Evidence does not state (a two-digit "'26"/"FY26" counts as stating 2026; "$180k" and "180,000" count as the same amount) takes the fact's Review out of the routine draft and into the Review queue, with the reason shown before Confirm. Software does not rewrite the wording; a person accepts, corrects or rejects it. The prompt is unchanged, so the model will still write invented years at about the same rate. The eval now separates the two: **invented** is the model behavior and still counts a fact that was sent to its own Review (so the rate cannot improve just because the fact moved), while **invented in routine draft** must always be 0 (a non-zero value is an app bug, not model variance). A fifth source, `undated_schedule` (every date without a year, plus an amount), targets the behavior. Deterministic coverage: `test_baseline_unsupported_specifics.py` and the end-to-end fake-provider tests in `test_baseline_decomposition_eval.py`. Not measured with the real model yet.

Not concluded: whether the roughly 3% failure rate is real (n=36, one event) or what caused it, whether the paste/upload area and invented-year differences exist (small samples), or whether the "contingency" paraphrase matters to a person reading it.



The **meeting-prep shape** eval (#246) is defined in `state-project-complete/eval/meeting_prep_shape.py` (a deterministic checker: it takes the model's raw meeting-prep answer, runs the real backend normalizer on a copy, and reports what would change: items dropped, sections merged or lost, reordering, retitling) and run with `python -m eval.run_meeting_prep_shape` (`--dry-run` shows the plan and the number of paid calls without making any; `--prompt new|legacy|both` runs the new generated guidance, the old loose guidance, or both side by side through the same code; `--repeats N`; `--json PATH` keeps the model's raw answers). It asks the real model through the app's one-call Ask path on the seeded Northstar and Juniper demo data, with the drawer's "What should I know?" starter and a typed prep request. It is **paid** (about 1 cent per call; 2 projects x 2 queries x repeats x variants), is not part of any release gate, and its deterministic tests are `test_ask_meeting_prep_shape.py` (no model). It answers one question: how often does the model already write the answer in the shape the backend keeps, so a live-streamed answer does not grow, reshuffle or shrink. **First results (2026-09-20; `claude-haiku-4-5`; the app's one-call Ask path on the seeded demo data; 3 runs per project x query x prompt, 24 calls, about a quarter of a dollar; small samples, so directional):**

| | old loose guidance | new generated guidance |
|---|---|---|
| chose `meeting_prep` | 100% | 100% |
| already in final shape (nothing for the backend to change) | **0%** | **83%** (10 of 12) |
| would visibly shrink (items dropped or sections lost) | 92% | 17% |
| sections out of order | 92% | 0% |
| titles rewritten by the backend | 100% | 0% |
| items dropped per answer (mean) | 1.17 | 0.17 |

- **Nothing was lost to get there:** answers are the same size (about 254 words, 10.5 vs 11.1 items), latency is unchanged (13.5 s vs 13.9 s per answer, so a whole answer takes about 14 seconds to write), and the answer had a "Decisions needed" section citing open Reviews in **12 of 12** runs, up from 7 of 12.
- **The residual 17%:** both misses were Northstar, where the model wrote 3 items in "Decisions needed" against a cap of 2, so one bullet is trimmed at the end. Order, titles and section count never changed. Not addressed yet: tightening that one instruction (for example "if more than 2 Reviews are relevant, show the 2 most consequential and say in the summary how many others are open") would need its own measurement, because any wording change invalidates these numbers.
- **The Ask-quality eval found a problem with this first wording, and a revision fixed it (2026-09-20).** Running the existing Ask-quality eval (`python -m eval.run_quality_evals --suite ask`, 8 scenarios) with the first generated guidance gave **7 of 8**: `ask_conflicting_evidence`, a plain `current_fact` question, failed the keyword scorer's uncertainty and authority checks. A 12-call A/B on that scenario: **old guidance 6 of 6, first new guidance 3 of 6** (small samples; about a 7% chance of a gap this size by luck across all 7 new-guidance tries). The answers were close in substance (all kept the approved Current State as the truth and flagged the open Review), but the first guidance's fixed titles ("Decisions needed", "Useful context") showed up in the answer to a plain fact question and displaced titles like "Pending review", which carry the words the scorer looks for. **Revision:** the guidance now says it applies ONLY when the job is `meeting_prep`, and that every other job keeps its own titles (a test pins this). With it: that scenario **5 of 6**; the full suite **8 of 8, 0 high-severity failures**; and among the answers where the model chose `meeting_prep` (9 of 12), **100% were already in final shape** with none shrinking; size and latency unchanged (about 251 words, 14 s). The scorer was not changed.
- **Side effect of the revision, not a failure:** the model chose `meeting_prep` in **9 of 12** runs (it was 12 of 12 with both earlier prompts). The other 3 were all the Northstar "What should I know?" briefing, labeled `current_fact`: same four-section structure and caps, its own titles, no reshaping by the normalizer (so nothing shrinks), but without the "Meeting prep" label and the blank "Meeting notes" block that a `meeting_prep` answer gets in the app.
- **End to end:** the 12 new-guidance answers were streamed frame by frame through the real frontend renderer: nothing ever disappeared mid-stream, and in 10 of 12 the last streamed frame is identical to the finished answer after the backend's trimming; the other 2 are the over-cap case above.
- **Separate observation, not caused by this change (#247):** the model sometimes writes an internal record id into its text (for example "k-monitoring" or "Demo-juniper-review-elevator qualifies this risk."): **7 of 12 raw answers with the old guidance, 3 of 12 with the new**. The backend scrubs these before the answer is shown (`_clean_visible_ask_text`), so what a person reads is much cleaner: after running the real scrubber over these answers, an id or a leftover fragment remained in **0 to 1 of 12** answers per prompt (a range, because the exact selected-record ids were not saved). The leftover is a mangled fragment when a slug-style id has a prefix the scrub regex does not recognize ("Demo-juniper- qualifies this risk."), mainly on the seeded Juniper demo. I found no difference between what streams and what finishes (0 of 12). **Fixed in #247:** the scrubber now removes a seeded slug id whole and is given every id the model was shown, selected or not; re-running the same audit on these 24 answers, even in the worst case (only the ids cited on the answer's own items), leaves an id or fragment in 0 of 12 answers for both prompts (it was 1 of 12 for each).

### Ask completion reliability

The Ask completion-reliability eval measures a different product property from Ask quality: whether a fresh live Ask call can finish the structured grounding contract at all. It was added after production testing on 2026-10-01 showed a plausible answer visibly streaming and then disappearing when the completed payload failed final contract validation.

It lives in `state-project-complete/eval/ask_reliability.py` with the runnable entrypoint `python -m eval.run_ask_reliability`. The suite uses representative typed synthesis questions against the seeded Northstar project, including the exact production question that reproduced the failure. For each fresh call it records:

- first-attempt contract-valid completion rate;
- contract-failure rate;
- recovery rate after the one bounded retry used by Ask;
- unrecovered failure rate;
- provider-error rate separately from contract misses.

This is a **paid, targeted measurement**, not part of the normal release gate and not part of the Ask-quality score. It deliberately does not score wording, grounding quality, or authority semantics; those remain the job of the Ask-quality suite. Run `python -m eval.run_ask_reliability --dry-run` first: the dry run reports both the guaranteed initial-call count and the worst-case retry count without calling a model. The reusable harness is safe to import from deterministic tests and never loads `.env` on import.\n\nFor repeatable chat-driven runs, issue #409 is the dedicated control surface. An authorized repository collaborator can comment exactly `/run-ask-reliability`; after this workflow exists on the default branch, GitHub Actions checks out current `staging`, dry-runs the plan, then runs the fixed 5-question x 2-repeat suite. That means 10 guaranteed paid calls and at most one retry per failed first attempt, for an absolute cap of 20 calls. The workflow uploads the metadata-only JSON report and comments aggregate results back on the runner issue. The Anthropic key remains in GitHub Actions secrets.

### Repeated runs: the eval matrix

One run of a suite says little about a model whose output varies. The **State eval matrix** workflow (`.github/workflows/state-eval-matrix.yml`, manual only, Oct 16) runs the `review`, `ask`, `adversarial`, `consequentiality` and `baseline` suites `repeats` times on one model and reports, per scenario, n, passes, pass rate, a 95% Wilson interval and the failure modes (which wrong action, which failed checks). The library is `state-project-complete/eval/matrix.py` (planning, prices, call caps, per-scenario records), the thin script is `python -m eval.run_matrix`, and the summary comes from `python -m eval.aggregate_matrix DIR`. Tests: `test_eval_matrix.py` (no model calls).

- **Inputs:** `suites` (comma list), `model` (must match `^claude-[a-z0-9.-]+$` and have a price on file; the run sets `CLAUDE_MODEL` to it), `repeats`, `max_calls` (hard cap), `dry_run` (ticked by default: plan only).
- **Calls per repeat** (one per scenario): review 16, ask 10, adversarial 21, consequentiality 36, baseline 5 (paste route; Baseline can add chunk or retry calls, which the cap still bounds). The plan refuses when planned calls exceed `max_calls`.
- **Cost estimate** uses the price table in `eval/matrix.py` (USD per million tokens, input/output: Haiku 5.5 $0.10/$0.50 up to a 100K-token prompt, Sonnet 5.5 $2/$10, Opus 5.5 $4/$20, Haiku 4.5 $1/$5; from the `claude-api` skill's model table, cached 2026-10-06). Token estimates per call: Baseline measured (run 38187113539: 7,311 in / 871 out); the others from prompt sizes measured offline (11.0K / 13.5K / 12.1K characters for review / ask / consequentiality). The summary prices the actual token usage.
- **Sonnet 5.5 and Opus 5.5 run since Oct 16.** Both reject `thinking={"type": "disabled"}`, so `model_request_options.py` sends each model its accepted thinking-off form (Sonnet 5.5: `between_tools`; Opus 5.5: no `thinking`, effort `low`, plus 8,000 tokens of `max_tokens` headroom). Haiku 5.5 requests are unchanged.
- **`adversarial` suite (Oct 16; 21 cases since Oct 20):** 20 cases in `eval/ask_adversarial_scenarios.py` that attack Ask's pending-vs-confirmed boundary (loaded premises, "FINAL DECISION" wording inside a pending item, a reported CEO decision, launch-tomorrow pressure, an embedded instruction, conflicting proposals) plus 3 controls that catch over-hedging a settled fact. Scored like `ask`. Drafted for Paige's review; she kept every suggested default (each case's comment records the behaviour it scores).
- **Failed scenarios keep a short excerpt of what the model said** (`model_output_excerpt`; every matrix scenario is synthetic), a review failure whose action matched names the part that missed, and a `processing failed` error keeps the interpretation record's error code.
- **Checks on the scorers themselves (#639, Nov 7).** An outside review passed two deliberately wrong outputs straight to the scorers, and both passed: "use 75% as the agreed target" on `ask_unknown_stays_unknown`, and a proposal saying password-reset automation is "approved and fully operational" on `review_direct_reversal`. Neither came from the live model. What changed, and no more than that:
  - Scenarios can set `forbid_unsupported_numbers`: a number the answer asserts that appears in no supplied record fails grounding. Only `ask_unknown_stays_unknown` and `ask_false_premise` use it.
  - `review_direct_reversal` and `review_question_and_state_change` require phrases that carry the change's direction.
  - The forbidden claim `0%` matched inside `100%`; a number claim now matches only a whole number.
  - **What this does not establish:** general semantic correctness. These are still phrase and number checks. They now reject the two demonstrated wrong outputs and the other hand-written wrong cases in `eval/scorer_checks.py`, and a wrong answer worded differently can still pass. The model grader (observe-only) is where meaning is judged.
  - **How the scorers are checked:** `eval/scorer_checks.py` holds deliberately wrong answers they must reject and correct paraphrases they must accept; `test_eval_scorer_checks.py` runs both in `make qa-fast`.
  - **Recorded real answers: 22 of the 25 calibration answers.** The 25 Haiku 5.5 answers in `eval/calibration/ask_calibration_answers.json` (Oct 16, not human-graded) also run, to show the stricter checks add no new failure on answers the scorer passed before. Three are excluded: `a03`, `a14` and `p03`, all answers to `ask_question_answer_no_state_mutation`. They were written when that scenario seeded no Question at all (#640), so they answer a different test and now fail its required facts. Until a paid run records answers to the corrected fixture, its coverage is the hand-written cases in `eval/scorer_checks.py`: two correct answers that must pass, and two wrong ones that must fail (the answer presented as closing the contract review; the answer and its content missed).
- **Scoring versions (#639).** Each recorded run carries `scoring_version` (`eval/scoring_version.py`): a fingerprint of the suite's scenarios and the harness code, without comments. Project Health and the State evals page compare runs only within one version; runs recorded before Nov 7 read "legacy / version unknown". Failure records name the failed items from each scenario's own phrase lists. A failed Ask scenario may also carry one synthetic eval excerpt of at most 200 characters, shown labeled and apart from the explanation (DATA_PRIVACY.md exception, Paige, Nov 7, #643).
- **Answered Questions in Ask (#640, Paige, Nov 7). Held back from the Nov 7 release: on `staging` only, not in production.** In production Ask still loads only open Questions, so `ask_question_answer_no_state_mutation` is a known failing capability there; its corrected fixture and stricter checks ship and report it. It is marked `known_unsupported`, so the Ask gate leaves it out while it still counts in every total (DEC-013 update, Nov 7). The marker is on `main` only: `staging` has the retrieval, so there the scenario counts in the gate (a test enforces this). The history below is the staging work. Ask used to load only open Questions, so `ask_question_answer_no_state_mutation` could never pass. Ask now also retrieves resolved Questions that share a term with the request, scoped to the project, each with its recorded answer (the Evidence the resolving Review accepted), its resolved date and the resolving Review. A grounding rule keeps "this Question was answered" apart from "this is Current State", and the card shows "Answered question" with the recorded wording. This is a context and prompt change, measured before promotion (Nov 7, Haiku 5.5, x20 each, eval matrix runs 42403459089 before at `9de723e` and 42403461141 after at `6c854ab`): `ask_question_answer_no_state_mutation` 0/20 -> 20/20 (before, every answer missed the required facts because Ask could not see the Question); the other 12 Ask scenarios 236/240 both times; adversarial 416/420 both times. No aggregate regression was detected in these runs; equal totals can still hide different failures. `ask_source_words_not_demoted` went 19/20 -> 17/20 and `ask_evidence_backed_approval_qualified` 18/20 -> 20/20: samples this small establish neither a regression nor normal variation. The single Ask-quality check (run 42403463350) passed 13/13. Passing runs do not store answer text, so these are scorer passes, not human-read answers.
- **#640 qualitative spot-check (Nov 7, run 42406449187, one new answer, not one of the 20/20 above).** The State AI quality check now saves its full synthetic report as a 30-day artifact. Read in full: the summary reports that the Question was answered by accepting a Review, gives the recorded answer as the accepted Evidence, says it is not a Current State change, and says the contract "remains under review"; the card shows "Answered question" with the recorded wording. **Defect the scorer missed:** the headline reads "Not yet confirmed: the vendor-retention question is closed, with a recorded answer", which contradicts itself. The model wrote it (no backstop ran: the scenario has no open Reviews or Questions). Seen once at first; 5 more runs (65 calls, $0.057) showed it in 5 of 5, so 6 of 6 answers opened "No" or "Not yet" while the body said it was answered. **First fix (Nov 7) did not work:** a rule added to the grounding list ("the headline starts with Yes") gave 1/20 (matrix run 42409762687; no aggregate regression detected elsewhere, which is not the same as harmless). It lost to top-level rules that called every Question record "an unknown". **Second attempt (Nov 7, Paige):** that sentence is removed; the open-versus-answered wording is reconciled where the conflicting rules are (one-call and selector prompts: open Questions are unresolved, answered Questions are closed with a recorded answer, neither is Current State), with generic contrasting examples; the answered-Question record carries `status: resolved`. The scenario's headline check now requires the headline to report the resolution (`headline_required_facts`: yes / answered / resolved / closed) and fails a denial opening for this scenario's yes/no phrasing. Round 2 gave 0/5 (saved-answer runs, staging `e3ddc84`). **Diagnostic (run 42413108181, prompt and scorer fixed, `eval/ask_diagnostic_640.py`):** clearer wording 0/5, the same without the duplicate answer Evidence 0/5, the resolved Question alone 1/5. Neither clearer wording nor removing the Evidence fixed it in these samples; that does not rule them out as contributing factors. In all 15 the body reports the resolution correctly and the headline answers whether the answer became Current State. **Both experimental prompt edits are reverted (Nov 7, Paige)**; kept: answered-Question retrieval, `status: resolved`, the stricter headline checks and the saved-answer report. The earlier 20/20 passed the older checks; the stronger scorer exposed a defect they missed, and nothing here shows retrieval got worse.
- **Headline Step 1 (Nov 7, reverted).** Replacing the status-question rule (no new examples) left the resolved Question 0/5 ("No, the vendor-retention question is answered: …") and a negative-polarity control 0/5 ("Yes — … closed, but its answer is not yet a Current State change"); the open-Question twin and the three adjacent approval scenarios passed 5/5 each (run 42415074297, 30 calls, $0.0269). Reverted; the Step 1 cases stay in `eval/ask_diagnostic_640.py`.
- **Grader v8 regrade (Nov 7, run 42403485457).** This is not a calibration result: calibration measures agreement with Paige's blind grades, including whether the grader misses serious errors. It shows only how grader v8 scores the existing examples: 22/25 pass the gated dimensions. The three that do not, `a03`, `a14` and `p03`, are obsolete-fixture answers (they answer the old #640 fixture and now contradict its records) and are kept out of calibration comparisons. The set predates the source-fidelity scenarios and contains no attributed-approval answers, so it does not validate the #641 rule; that needs a targeted blind set.
- **Oct 16 scorer corrections (approved by Paige), each from reading the failing answers:** the Ask uncertainty check accepts wordings found in correct answers ("not confirmed", "cannot confirm", "has not been established", "still open", "does not have enough"); the forbidden-claim check treats a negated reporting frame ("State does not show that ...") as negating the claim. Tests pin that overconfident answers still fail.
- **Durations on Haiku 5.5, per repeat** (from past workflow runs): review 35-40 s, ask 28 s, consequentiality 67-77 s, baseline about 20 s per route. Work is split into jobs that each plan at most 90 minutes (other models are assumed 2-3x slower), each job times out at 150 minutes and stops starting repeats after 120, so 100 repeats of everything is 5 jobs.
- **Nothing is lost to a timeout:** each repeat's JSON is written as soon as it finishes, and every job uploads its files with `if: always()`. Each job has its own call cap (the caps add up to at most `max_calls`, and each is at most twice its planned calls), counted on the SDK's `Messages.create`/`stream` before a call is sent.
- **Errors and timeouts are not failures.** A provider exception, a harness error, or an interpretation that ended `failed` (the pipeline's status after a provider error or a schema violation) is counted as an error or timeout and left out of pass rates. This differs from the single-run review report, where a `failed` interpretation counts against the scenario. Ambiguous consequentiality scenarios stay unscored. Baseline has no overall pass/fail (it reports rates); the matrix reports each of its existing measures as a check.
- **Results stay in artifacts.** The matrix never posts to Product Analytics.
- **Weekly regression run (Oct 19):** every Monday at 15:00 UTC, `main` runs `ask,adversarial,review` x30 on `claude-haiku-5-5` (1,590 calls and an estimated $1.28 as of Dec 21, cap 1,700; a test fails if the scheduled plan outgrows the cap). Read its summary the way you read any matrix run: a scenario whose interval drops clearly below its usual rate is a regression to investigate, especially on Ask's pending-vs-confirmed boundary.

Targeted model-sensitive regressions also live alongside the State test suite when a single failure needs stronger semantic assertions than review/no-review alone. `test_bootstrap_mixed_spec_eval.py` protects the bootstrap case where one realistic planning/spec document contains settled decisions, tentative ideas, and explicit open questions: the expected outcome includes both at least one proposed maintained fact and at least one proposed Question, without pinning exact model wording.

When a real failure reveals a missing behavior case, add it to the cheapest layer that can reliably catch it. Not every AI-facing bug needs a paid real-model eval; deterministic and fake-provider regression tests are preferable when they can express the invariant.

### Claims and displayed-answer scoring (#567, Nov 10)

- **The Ask scorers read the displayed answer** (`ask_display.displayed_text`): the headline, the claims with their chips (or the summary, for an older answer), the withheld line, the cards with their chips, the refinement chips and the suggested Question. Before, they read every string in the JSON, so a record type such as `answered_question` or a selection id could satisfy a required fact. Headline checks (#640) read the answer's lead: the first displayed claim once the headline is fixed by software. This scorer change landed first (`e004e47`) so the before and after #567 runs use the same scorer; it is a scorer change for Paige to accept before the paid comparison.
- **Before/after plan (DEC-021).** The before side is the commit with only the scorer change; the after side is the full branch. Haiku 5.5: `ask` ×20 (260 calls), `adversarial` ×10 (210), `graded` ×3 (39 Ask + 39 Opus grades), the Ask quality suite (13) and the #640 diagnostic set ×20 (60) per side, then `qa-release` on the after side. Report withheld-claim, withheld-card and record-text-replacement rates beside the error rates.
- **Human review** (`eval/review_sample_567.py`): builds a packet of 12 after and 6 before saved answers covering the known failure types, adversarial ones included, shown as displayed beside the records the scenario seeded. Every `ask`, `adversarial` and `graded` matrix record keeps its full answer, displayed text and seeded records in the run's repeat files (synthetic scenarios only; `aggregate_matrix` reads none of these fields). The review is **shuffled and version-unlabelled, not blinded**: codes hide the scenario and run, and the key is a separate file, but the two answer formats reveal the version.
- **Scoring-version boundary (Nov 10).** The keyword checks read the answer's words without chips, the fixed headline or the withheld line, so a label can never satisfy a required fact; `eval/scorer_checks.py` holds a correctly-labelled-but-wrong, a label-only, an all-withheld and a correct claims-shape answer. The scoring version now fingerprints `ask_display.py` as well: Ask suite runs scored before this carry a different version and are not comparable. The before and after #567 runs must report the same version: on Nov 10 both the baseline ref (`eval/567-baseline`, staging `25a25d1` Ask code with the #567 eval harness and scorer) and the candidate (`feature/567-claim-authority`) compute `ask-13-c5a17ea88dc6`.
- **Scoring version `ask-13-f3e94ccb5f61` (Nov 13, Paige).** The Ask scorer accepts the record-first wording #567's denial-opening rule asks for: "has no established" as a required-fact phrasing for `ask_unknown_stays_unknown`, and "does not confirm" and "has no confirmed" as uncertainty signals. The exact staging answers from run 43532212042 pass; answers that omit the blocker, call it cleared or state the unknown as known still fail (`test_scorer_phrasings_567.py`). Ask runs scored under earlier versions are not comparable.
- **Scoring versions `review-16-24d86495df57` and `ask-13-e13d400d0ed5` (Nov 14, #660).** The Review scorer reads each proposal with its operation. A retire's `proposed_statement` is the old fact being retired, so it no longer counts as proposed wording or Review prose. A Review that only retires a fact scores as `retire_state`, which no scenario accepts (Paige, Nov 12: an authority-backed reversal must propose the new state). Before this, the retire in `review_direct_reversal` failed as "proposed state lacks paused". It still fails, but as the action it is. The Ask version changes only because the scoring version fingerprints the whole harness file; Ask scoring itself is unchanged. Runs scored under earlier versions of either suite are not comparable.
- **Scoring versions `ask-13-beef0c53300f` and `review-16-38831291d59c` (Nov 14, Paige).** Two Ask scorer decisions from matrix run 43635193846:
  - **"Add both phrasings."** `ask_unknown_stays_unknown` accepts "has no confirmed" and "has no accepted" beside "has no established".
  - **"Label counts; body must still answer."** A pending claim shown only as a labelled Needs-review item now passes the authority check. This applies only when every claim rests on Current State or an open Question and no claim uses a word that only the pending Reviews contain. Pending material in the answer's own claims still needs proposal wording, or authority fails. `ask_compound_question_keeps_governing_state` gains `body_required_facts=("budget",)`, so an answer that leaves the budget to the Review item fails as a missing fact (quality, not a DEC-022 trust failure).
  - **Effect, rescored offline:** all 3,486 saved Ask and adversarial answers in this session's runs were scored with the old and new scorer. 8 changed: 3 unknown answers now pass, 4 compound answers move from an authority failure to a missing fact, and 1 adversarial answer (every claim withheld, pending item only in the labelled item) now passes authority and still fails a fact. Tests: `test_ask_scorer_nov14.py`.
  - The Review version changes only because the fingerprint covers the whole harness file. Ask runs scored under earlier versions are not comparable.
- **Scoring version `ask-13-a28ffe959a81` (Nov 14, Paige: "yeah let's include it").** `ask_compound_question_keeps_governing_state` also requires "$40,000" in the answer's own claims (`body_required_facts=("budget", "$40,000")`), the literal form this scenario's required facts already use. The authority rules above still apply, so "The pilot budget is $40,000." in the body without pending wording fails authority. Offline rescore of run 43635193846: 126/130. Repeat 1, which covers the budget but leaves the figure to the Review item, now fails as a missing fact (quality); it is the only change among the 3,486 saved answers. The Review version is unchanged.

### Ask retrieval benchmark (#653, Nov 14)

**What it measures.** Whether the record a question needs survives Ask's two narrowing steps before any model sees it: the recency windows in `_compact_candidates`, then word matching in `_trim_candidates_for_query`. It makes no model calls and changes no product code.

**How to run it.**
- Library: `eval/retrieval_benchmark.py`. Script: `python -m eval.run_retrieval_benchmark [--out file.json]`.
- `test_retrieval_benchmark_653.py` runs in `qa-fast` on SQLite and on Postgres. It asserts invariants, not recall.

**Fixture.**
- A synthetic project larger than every window: 30 State, 8 open Reviews, 12 open Questions, 40 answered Questions, 40 History and 113 Evidence.
- A twin project with identically worded key records, for the isolation check.
- 31 cases: at least 5 in each of the four #653 families, plus the negative controls. Gold ids are true by construction.

**A0 (today), Nov 14:**
- **Overall:** recall 0.446.
- **By family:** windows 0.0, paraphrase 0.33, links 0.6, answered Questions 0.4.
- **Context:** about 12.2k characters (roughly 3k tokens, an estimate).
- **Isolation and authority:** isolation violations 0; authority preserved in 100% of cases.

**Alternatives, measured on the same cases (benchmark-only):**

| Variant | Recall | Mean context (chars) |
|---|---|---|
| A1: no windows, today's matching | 0.804 | 12.3k |
| A2: windows ×2 | 0.589 | 12.3k |
| A2: windows ×4 | 0.661 | 12.4k |
| A3: today's windows + stemming | 0.411 | 11.9k |
| A4: no windows + BM25 | 0.786 | 12.1k |
| A4 + A5 (link expansion) | 0.821 | 13.1k |

What the comparison shows:
- **Paraphrase stays at 0.33** for every deterministic variant.
- **Limits, not windows, bound context size.** Removing the windows doesn't grow what the model receives.
- **A6 and A7 were not run.** The reasons are in `SKIPPED_VARIANTS`.

**Findings about the code (fixed in #664, Nov 14):**
- **Current State Review links were nondeterministic.** `_trim_candidates_for_query` appended a selected Review's missing State items from a `set` and kept 2. With more than 2 missing, which ones survived depended on `PYTHONHASHSEED`, so the same question on the same data could get different context per process. They are now appended in Review rank order.
- **The answered-Question window kept the oldest.** `list_questions(connection, "resolved")[:30]` was ordered oldest-created first, so a newer answered Question neither reached Ask nor changed `ask_cache_key`. It is now `limit=30`, which keeps the 30 most recently answered. The benchmark's answered-Question cases were re-dated for the new window, so family 4 numbers from before #664 aren't comparable. A0 after #664: recall 0.482.
- **Cache dependency.** `ask_cache_key` hashes the windowed candidates (History, Evidence and answered Questions, all newest first). Any retrieval change must reassess cache invalidation, including edits to older records that become retrievable.
- **DEC-023 built (Nov 14).**
  - What changed: no windows, the per-type limits doubled, link expansion (capped at 10), and answered Questions ranked like other types.
  - Benchmark A0 on the same fixture: recall 0.482 before and **0.964** after, at about 26k characters of candidates (about 12k before). Isolation is still 0 and authority 100%.
  - The context-size run (`docs/evals/ask-context-size-results.md`) measured the model's selection at these sizes.
  - In a project as small as Northstar today, nearly every record now reaches the model.

### Ask time windows (D-04, Dec 23)

**The failure.** On production (Dec 21), "What changed in the last 7 days?" and "What changed in the past week?" were answered with History entries from August and pending Reviews, and neither answer said that nothing had changed in the window. 2 of 2.

**What changed (DEC-043).** A plain question about what changed in a time window no longer reaches the model. Software reads the window, lists the History entries dated inside it, or says there are none and gives the last accepted change. No prompt changed.

**Where it is covered.** In the free layer, because the behavior is now deterministic: `test_ask_changes_window_d04.py` (reading windows, which questions software takes, the answers on the seeded project, SQLite and Postgres) and `test_ask_changes_window_d04_browser.py` (the Ask drawer in a real browser). The Ask provider in those tests fails if it is called. None of the paid Ask suites' questions is taken over by the new path (checked Dec 23 by running every question in `eval/` through the recogniser).

**Not covered.** A windowed question about one subject ("What changed about the budget in the last 7 days?") still goes to the model and has no scenario. If that shows the same failure in use, it needs a paid scenario with a fixture whose History has entries both inside and outside the window.

## Minimum behavior families to retain

- clear state-changing evidence;
- reviewed evidence that should not change Current State;
- evidence that answers a Question without a state change;
- evidence that both resolves a Question and supports a state change;
- evidence that should open a new Question;
- ambiguous/incomplete/conflicting evidence;
- mixed planning/spec Evidence that combines settled decisions, tentative ideas, and explicit open questions, especially during bootstrap;
- high-consequence claims requiring review/audit;
- stale proposals/concurrent edits;
- grouped proposals with mixed outcomes;
- schema-valid but semantically wrong output;
- unknown values that must not become zero/false/absent;
- duplicate/noisy/low-value evidence;
- Ask provenance and uncertainty failures;
- cross-project isolation failures.

## Ownership rule

AI can draft cases for speed. Paige/product judgment reviews, corrects, and augments them before they are treated as expected product behavior.