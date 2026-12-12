# State data and privacy assumptions

## Current portfolio reality

State is a portfolio/learning product, not a deployed company system with real teams. Public/demo data should be seeded, synthetic, or test content. Portfolio reviewers should not submit confidential employer information, customer data, credentials, regulated data, or sensitive personal information.

Do not describe hypothetical enterprise controls as already implemented unless the repository and deployed system enforce them.

## Product Analytics privacy boundary

The internal Product Analytics page is intentionally **content-minimizing**. Its purpose is to understand product use, workflow burden, reliability, and controlled AI quality without turning analytics access into project-content access.

### What may be persisted as product analytics

Only approved metadata such as:

- anonymous per-tab session id;
- project id when known;
- environment and build label;
- referral label;
- approved State view name;
- event outcome/status;
- bounded duration in milliseconds;
- outbound destination origin only.

The browser and server both use explicit schemas/allowlists. Unknown properties are not treated as safe by default.

The server also records `review_conflict_refused` (#522, Oct 20) when a Review accept is refused because its proposal no longer matches State. It holds only the project id, the kind of conflict (`stale_state_version`, `state_not_active` or `other_conflict`) and the 409 status: no Review id, statement or Evidence text.

### What product analytics must not contain

- raw Ask query text or Ask answer bodies;
- Evidence bodies;
- Review decision text/rationale;
- Question text;
- Current State statements;
- uploaded file contents or filenames when avoidable;
- model prompts/responses;
- traces containing source content;
- credentials, secrets, access tokens, or full external URLs with paths/query strings.

Authoritative Evidence/Review/Question/History records remain in State because the product itself needs them. The analytics store does not copy that content.

## Analytics storage and retention

State's first-party usage metadata is stored in `product_analytics_events` in the existing State database. Controlled eval aggregates are stored separately in `product_eval_runs`.

- usage events: retain up to **90 days**;
- controlled eval aggregates: retain up to **365 days**;
- pruning happens opportunistically during analytics reads/writes;
- staging remains ephemeral and may lose analytics data after deploys/restarts.

Because State has no authenticated admin role in the portfolio demo, the current cross-project Product Analytics page is appropriate only for synthetic/demo data. A real company deployment would require authenticated admin authorization/RBAC before exposing cross-project aggregate analytics.

Product Analytics access should not imply permission to open the underlying project. The dashboard therefore avoids a direct `Open State` project-content affordance.

## Controlled eval data

Reusable eval fixtures should remain synthetic/curated unless a separately approved privacy-safe process exists for real customer data.

The dashboard may ingest aggregate eval results such as precision, recall, miss/error counts, build, provider, and model identifier. It must not ingest scenario Evidence, prompts, model responses, or trace bodies merely to make a dashboard richer.

**Exception: synthetic eval excerpts (Paige, Nov 7, #643).** A failed scenario in a controlled eval run may carry one short excerpt of the model's answer, because these answers come only from deliberately constructed synthetic test fixtures and the excerpt is what makes a failure assessable. Its limits:

- at most 200 characters, cut at that length;
- only for failed scenarios, and only in `controlled_eval` runs; never production, demo or visitor project content;
- stored in its own field, `synthetic_answer_excerpt`, and always shown labeled as a synthetic eval excerpt, separate from the software-generated explanation of what failed;
- kept and pruned with the eval record (365 days, as above).

**Full controlled-eval reports (Paige, Nov 7).** The "State AI quality check" workflow saves its full report, with every synthetic-fixture answer (passing ones too), the build, model and scoring version, as a GitHub Actions artifact kept **30 days**, so passing answers can be read for mistakes the scorer missed. It is never sent to the dashboard or any other service. The #640 diagnostic runner's report (`eval/run_ask_diagnostic.py`) also holds each call's exact prompt (State's instructions plus the synthetic fixture) and the model's raw output before post-processing, under the same artifact and 30-day retention (Paige, Nov 7).

Eval result ingestion requires a server-side `STATE_EVAL_INGEST_KEY`. The key must never be shipped to the browser.

### Authority Lab evidence export (#517)

The review interpretation suite's results can be exported as evidence for Authority Lab (`pedringt/authority-lab`, a **public** repository), which judges what State's interpretation step may do. The export (`eval/authority_lab_export.py`) is aggregate-only:

- counts and rates (scenarios passed, interpretation quality, high-severity failures, consequential evidence that missed Review, unnecessary Reviews, unsafe-direction misses, errors), with severity groups and kinds of risk as segments;
- version identifiers: provider, model, build, a prompt fingerprint (a hash of the instruction text and prompt-rendering code, not of any rendered prompt) and an eval-set fingerprint;
- the run's id and its GitHub Actions link.

It never includes scenario ids, Evidence, Current State, Questions, proposals, rationales, prompts, model output or traces; a test checks this. Only controlled synthetic eval runs are exported. Production activity is not, because production holds seeded demo data and resettable visitor activity, which isn't meaningful production evidence (Paige, Oct 12). Delivery to Authority Lab is a pull request to that repository (#518), so anything exported becomes public.

## Withheld Ask statements (Paige, Nov 14, #662)

When Ask's checks leave a claim or card out of an answer, the person sees only how many statements were left out and what kind. So that removals can be checked, State keeps what was left out, as an approved exception to "no Ask answer text":

- **Stored:**
  - the withheld statement and the person's question, each cut to 300 characters;
  - the check's reason and its kind;
  - the cited record id and basis;
  - the project id, build and time.
- **Where:** its own table, `ask_withheld_units` (`ask_withheld_log.py`). It is not Product Analytics, and no page reads it. It is read from the Render shell or by a script.
- **Scope:** every project on production and staging, including visitor-created projects. Visitors can type anything into Ask, so the question text may contain whatever they wrote.
- **Retention:** 90 days. Older rows are deleted on each write.
- It is never sent to a model, the dashboard or any other service. A write failure never fails Ask.

## If State were a real company product

Before connecting real Slack channels, documents, transcripts, or other company sources, product and engineering would need explicit controls for:

### Source authorization and least privilege
- Connect only sources a customer/admin explicitly approved.
- Use narrow scopes and preserve source identity/provenance.
- Never let an AI model expand its own access.

### Sensitive data and secrets
- Define which categories of personal, financial, health, legal, credential, and customer data may enter State.
- Detect/block obvious secrets where practical.
- Keep unnecessary source text out of logs, traces, errors, and analytics.

### Model/provider data handling
Verify provider retention, training use, residency, subprocessors, deletion, and incident expectations. A provider/model change can be a privacy change.

### Retention and deletion
Define retention independently for Evidence, Current State, Questions, Reviews, History, source files, traces, logs, usage analytics, and eval aggregates. Account/project deletion behavior must include analytics metadata where applicable.

### Tenant/project isolation
Project/customer identity must be explicit at every read/write boundary. Cross-project exposure is a release-blocking integrity/privacy failure. Authorization belongs in software, not prompts.

### Human transparency
Make it clear when information is sent to an AI model and which sources are connected. Meeting/transcription sources require explicit notice/consent decisions before use.

## Change-review rule

A PR should explicitly call out data/privacy impact when it:

- adds a new source or connector;
- sends new data to a model/third party;
- changes logging/tracing/analytics payloads;
- changes retention/deletion behavior;
- changes tenant/admin authorization boundaries;
- changes provider/model data handling.

Update `RISKS.md` and this file when those changes are material.


## Site traffic analytics (Umami)

Since Dec 3 (DEC-037) the portfolio and the State app count page views and a few click events with Umami Cloud (free plan), replacing Vercel Web Analytics. [SITE_ANALYTICS.md](SITE_ANALYTICS.md) is the full reference. In short:

- Production hosts only. Nothing loads on staging, previews or localhost, when the browser sends Global Privacy Control or Do Not Track, or after `?nostats`.
- Umami sets no cookies. URLs lose every query parameter except `utm_*` and `ref` (reduced to short tokens) and the hash. Referrers are cut to their origin.
- Events are fixed names with fixed-token properties (one, or two on the town's `town_ready` since Dec 11): never link URLs, email addresses, typed text or page content. State pages send page views only; State's own usage events stay first-party.
- Data is held by Umami (a third party) for 6 months.
- Since Dec 10 (DEC-040) the portfolio (not State) also sends the same page views and events to Paige's own collector on Cloudflare, plus a scrubbed `client_error` signal that never goes to Umami. It stores country, region and city (looked up from the request, which is then discarded), device class, browser, OS and a monthly-resetting keyed hash instead of an IP address; raw events are deleted after about 6 months. Same gates as Umami. It is read only through a private dashboard; the public Project Health page must not show any of it. See [SITE_ANALYTICS.md](SITE_ANALYTICS.md#second-sink-site-insights-dec-10-dec-040).

## Project Health privacy boundary

Project Health is a portfolio-operations surface across State, Tastemake, NARC, Authority Lab and Please Rewind. It may read deployment, infrastructure, database-project metadata, aggregate site analytics, and controlled quality results from external providers.

Allowed Project Health data is intentionally narrow:

- repository/branch/commit identifiers and CI/deployment status;
- Render service reachability, build identifier, and bounded response latency;
- Neon project/branch health metadata such as project name, region, branch count, and primary-branch state;
- whether Vercel Web Analytics is connected and receiving page views (30 days) and whether any arrived in the last 7 days, as booleans; the server reads aggregate counts but does not return them (Oct 11);
- for State, since Dec 3 (DEC-037): no analytics read. State's page views are in Umami, whose free plan has no API, so the card says where they are;
- for Please Rewind, built Dec 4 and active only once Paige sets the keys in Vercel: (a) the Cloudflare Workers deployment list for the `please-rewind` script, read with a read-only `CLOUDFLARE_API_TOKEN` (Workers Scripts: Read) and `CLOUDFLARE_ACCOUNT_ID`, reduced to deploy times, ids and source (author emails and annotations are dropped on the server); (b) whether PostHog is receiving `site_opened` events (30 days) and whether any arrived in the last 7 days, as booleans, read with a read-only personal API key scoped to the game's PostHog project (`PROJECT_HEALTH_POSTHOG_KEY_PLEASE_REWIND`). The query returns two aggregate counts that never leave the server, the same rule as Vercel above. No player-level rows, properties or identifiers are read. Cloudflare Web Analytics is not read;
- the same content-free controlled eval aggregates already allowed above.

Project Health must not expose provider API keys, database connection strings, raw logs, visitor identities, request bodies, State project content, model prompts/responses, or detailed traces merely to make the dashboard richer. Provider credentials stay server-side in environment variables. Missing provider credentials or telemetry are shown as "not connected" rather than inferred.

The dashboard-run control is a separate authorization boundary from read-only health data. Since Sept 28 (064ddac) it no longer uses an admin key: it needs a server-side GitHub credential, a configured cost estimate and an explicit paid-call confirmation, and anyone who can open the dashboard can start a run (DEC-012), limited to one active run at a time with a 10-minute cooldown. The earlier protected-deployment guard was removed to match. Those secrets must never be shipped to the browser.

Since Nov 8 (DEC-012 guards) those cooldowns, and a 5-minute cooldown per investigated failure, are held as claims in the State backend (`project_health_claims`). A claim stores only an identifier key (action, project, environment or branch, commit, signal), a random token and an expiry; never content, evidence, prompts or reports. Rows are deleted a day after they expire.

The failure investigator (`api/project-health-investigate.js`) sends one bounded evidence bundle to Anthropic per request: failed check names, titles and summaries, the Vercel deployment's error fields and filtered build-output lines, the related commit message, and (Oct 16) an excerpt of each of the first two failed GitHub Actions job logs: at most 25 error-looking lines (or the last 25 lines), 300 characters a line and 3,000 characters a job. Every line goes through the same redaction as the rest of the evidence (bearer tokens, Anthropic/GitHub/Slack/Vercel tokens, `*_KEY`/`*_TOKEN`/`*_SECRET`/`*_PASSWORD` assignments, and every URL outside github.com and vercel.com). Job logs come only from the four allowlisted repositories, which are public, and are read with the server-side `GITHUB_TOKEN`. They are not stored. The investigator does not check an admin key, so anyone who can reach the endpoint can trigger one Haiku call while a project has a current failure; Paige accepted that for now (DEC-012). Since Oct 19 each investigation's model call is recorded in the State backend's `model_call_metrics` table (`project_health_usage_api.py`): the Project Health project name, model, token counts and duration only, never evidence, the report or the prompt. Production records to the production API and other deployments to staging, with a separate `PROJECT_HEALTH_USAGE_KEY`. The read (`GET /api/admin/project-health-usage`) is public and aggregate-only, like quality analytics. State's own AI metrics and its daily spend cap (DEC-014) exclude these rows.

Since Oct 27 (DEC-016) Project Health's decision and change log is stored in the State backend's `project_health_decisions` table: the Project Health project name, the entry type (decision, change or experiment), Paige's text (at most 1,000 characters) and the time. It is public to read on the dashboard. Writing or removing needs `PROJECT_HEALTH_DECISION_KEY`, which the browser sends through `api/project-health-decisions.js` and the State API checks; the key is held only in the page's memory, never stored. Entries are Paige's own notes. Do not paste State project content, prompts, evidence or model output into them. Production writes to the production API; previews and staging write to staging, which re-seeds on each backend deploy.

Since Nov 15 (DEC-025) investigation records are stored in the State backend's `project_health_investigations` table and are public to read on the dashboard. A record holds the Project Health project name, a problem key (for example `production:vercel` or `ai-eval`), a trigger label, evidence source names (labels such as "Vercel deployment", never their content), a one-line summary, the times, and the outcome Paige records with an optional note of at most 500 characters. **The summary of an AI-investigated failure is model output:** the first plain line of the investigator's report, passed through the same redaction as its evidence and cut to 300 characters. This is the one place an investigator report leaves the response; the rest of the report, the evidence bundle and the prompt are still not stored. The State eval summary is written by the backend from the recorded run (suite, build, failed scenario ids). Browsers never send record text: the investigator's Vercel function writes its records with `PROJECT_HEALTH_USAGE_KEY` after verifying a current failure, and a browser can only ask the backend to record a State eval investigation, which it does only while the latest recorded run has failures. Outcomes need `PROJECT_HEALTH_DECISION_KEY`. Records are kept with no expiry; the dashboard shows the newest 20 per project. Production writes to the production API; previews and staging to staging, which re-seeds on each backend deploy.
