# Site analytics (Umami)

Decided Dec 3, 2026 (DEC-037). The portfolio (www.contextswitch.tech) and the State app (state.contextswitch.tech) count traffic with **Umami Cloud on the free Hobby plan**. Keeping it free mattered more than using the same tool as Please Rewind (PostHog). Vercel Web Analytics is no longer loaded anywhere in this repository.

State's own first-party usage events (`context-analytics.js`, [ANALYTICS_FOUNDATION.md](ANALYTICS_FOUNDATION.md)) are separate and unchanged. Umami adds only page views on State. Do not duplicate State's usage events in Umami.

This is portfolio and demo-visitor traffic. It is never customer adoption or production usage.

## Questions it answers (Paige, Dec 3)

1. Do case studies get read? `read_depth` on each page, plus Umami's own page flow (journeys) for "opened the next one".
2. Does the portfolio lead to State? `state_demo_click`, and State page views tagged `state`.
3. Do visitors reach out? `contact_click`.
4. Which cheat sheets are used? Cheat-sheet page views (new: they were not counted before), `print`, and `outbound_click` for further-reading links.

## Setup

- One Umami website (the Hobby plan allows one): id `238c100f-0a08-472c-9eb3-22acc2c795fa`, the portfolio's existing site. State shares it. Every page view and event carries Umami's `tag`: `portfolio` or `state`. Filter on the tag (or on hostname) to separate them.
- One loader, `site-analytics.js`. The portfolio serves it at `/site-analytics.js`. The State Vercel project serves only `implementation-context-prototype/`, so a byte-identical copy lives there. `state-site-analytics-tests.js` fails if the copies differ. **Edit both.**
- Every portfolio page and cheat sheet has `<script defer src="/site-analytics.js"></script>`. The State app's `index.html` and `state-product-health.html` add it only on the production State host.

## Free-plan limits (umami.is/pricing, Dec 3)

| Limit | Value |
|---|---|
| Websites | 1 |
| Events a month | 100,000. **Each page view is one event and each event property counts as one more.** |
| Retention | 6 months |
| API access | None on Hobby. So Project Health cannot read Umami. Its State card says the numbers are in Umami instead. |

Keep event properties to one per event. Read depth sends up to 4 events (2 billable each) per page view, so watch the monthly count in Umami's dashboard if traffic grows.

## Privacy rules (same as Please Rewind's)

Nothing is loaded or sent when:

- the page is not on `www.contextswitch.tech`, `contextswitch.tech` or `state.contextswitch.tech` (staging, previews, localhost and file:// never count);
- the browser sends **Global Privacy Control** or **Do Not Track** (the loader checks both; Umami's own `data-do-not-track` covers DNT only);
- this browser opted out: open any page once with `?nostats` (or the older `?owner=true`). `?stats` (or `?owner=false`) undoes it. The flag is `localStorage.paigeOwnerMode`, which State's first-party collector also honours. It is per site, so do it once on www.contextswitch.tech and once on state.contextswitch.tech, on each device.

When it does send:

| Sent | Never sent |
|---|---|
| Page path, title, screen size, language (Umami's defaults) | Cookies (Umami sets none) |
| Query parameters `utm_source`, `utm_medium`, `utm_campaign`, `ref`, reduced to short lowercase tokens | Every other query parameter, and the `#hash` |
| Referrer **origin** (e.g. `https://www.linkedin.com`) | Full referrer URLs |
| Event names and one fixed-token property | Email addresses, link URLs, typed text, page content |

`beforeSend` in `site-analytics.js` does the URL and referrer trimming. `state-site-analytics-tests.js` checks the host, GPC/DNT and opt-out rules, the trimming, and that no event carries an `@` or a URL.

## Events (portfolio pages only)

| Event | Property | When |
|---|---|---|
| `read_depth` | `depth`: 25 / 50 / 75 / 100 | the visitor scrolls that far down the page; each once per page view. A page too short to scroll sends none. |
| `state_demo_click` | — | a link to state.contextswitch.tech is clicked |
| `contact_click` | `type`: email / linkedin / github / resume | the mailto link, LinkedIn, a GitHub profile or repo link (not a link to a file in it), or `resume.pdf` |
| `outbound_click` | `host` (e.g. `openai.com`) | any other link to another site, such as a cheat sheet's further reading. A GitHub link to a file is counted here as `github.com`. |
| `print` | — | the browser is about to print (the Print / Save PDF button or Cmd-P) |

Umami records the page URL with every event, so the page an event came from needs no property.

## The town (`/town`)

Added Dec 9, 2026 (Paige), after a walk to the arcade was found to give up silently ([#760](https://github.com/pedringt/ai-learning/issues/760)). The question these answer is **where do visitors get stuck**, not what they look at. They are sent through `window.siteTrack`, so the privacy rules above apply unchanged.

| Event | Property | When |
|---|---|---|
| `town_entered` | — | the "Explore the town" button is pressed. Against `/town` page views, this is how many visitors actually go in. |
| `town_ready` | `wait`: `0-3s` / `3-6s` / `6-12s` / `12-30s` / `30s+`, and the same band again as `first` or `repeat` | the town finished loading. Sent from `bootDone()`, not from the Explore button, so it also covers returning visitors, who skip the intro entirely. A bucket, never the raw time. Since Dec 11 the band is also sent as `first` (this browser had not yet finished a load of this build of the town, so its shaders may be uncompiled: #770) or `repeat` (it had), so first loads can be read apart from repeat loads. |
| `town_slow` | — | twenty seconds have passed and the town is still not ready, so the loading screen offers the classic site. This is the only signal that a visitor was left waiting; it should be rare, and a rise in it is the thing to act on. |
| `town_walk_gave_up` | `place`: a place id, or `spot` for a walk to a clicked spot | the town could not finish a walk and abandoned it. Nothing is sent when the visitor stops a walk themselves. |
| `town_left_loading` | `wait`: the same bands | the visitor left `/town` before the town was ready. `wait` is how long they had waited. Sent once, from an inline `pagehide` handler in `town.html`, so it still works when `town.js` never arrives. |

`town_ready` replaced `town_load` on Dec 10. `town_load` fired on the Explore click, which returning visitors never press, so its absence meant nothing and it could not be used as a load-health signal.

**Reading `first` and `repeat` (Dec 11, Paige).** `first` means the note the town leaves in the browser (`cs-town-warm`) did not match this build when the page opened. That is a browser's first finished load, and also its first load after each release that changes the town script, and every load in a browser that blocks storage. The second and third cases already have most shaders cached, so `first` overstates true cold loads a little.

**Reading `town_left_loading` (Dec 11, Paige).** It undercounts: browsers can drop a send made as a page closes, mostly on phones, and a phone that only backgrounds the tab sends nothing. If Umami's own script had not loaded yet, only Paige's collector can receive it, and the collector accepts it only once the event name is on its list. `town_slow` followed by no `town_ready` remains the other sign of the same thing.

**Paige's collector (DEC-040)** keeps one token per event, the first property, so it stores `wait` and not `first`/`repeat`. Telling them apart there needs a collector change.

`town_walk_gave_up` should be rare. If one place keeps appearing, that place is unreachable from somewhere, which is #760.

**Cost.** `town_entered` is 1 event; `town_ready` is 3 (event plus two properties; 2 before Dec 11); `town_slow` is 1 and only on a slow load; `town_walk_gave_up` is 2 and only on failure; `town_left_loading` is 2 and only when someone leaves before the town is ready. So an ordinary visit adds 4 to the monthly count (3 before Dec 11).

`tools/town/test/town-analytics.test.js` fails if a call is added that could carry free text, if an event is not listed here, or if the town reaches Umami directly instead of through `window.siteTrack`.

## Reading it (suggested Umami views)

- **Case study reading.** Events → `read_depth`, filter by page URL, break down by `depth`. Compare 75/100 counts with the page's views.
- **Portfolio → State.** `state_demo_click` count by page; then State page views (filter tag `state`).
- **Reach-outs.** `contact_click` by `type` and page.
- **Cheat sheets.** Pages report filtered to `/cheat-sheets/`; `print` and `outbound_click` by page.
- Traffic sources: Umami's referrer and UTM reports.

## Checking it after a deploy

Open a production page, open the network panel, and look for `cloud.umami.is/script.js` and a request to `api-gateway.umami.dev/api/send` (or `cloud.umami.is/api/send`). Then open it with `?nostats` and confirm neither loads. On staging, neither should ever load.

## Second sink: Site Insights (Dec 10, DEC-040)

`site-analytics.js` also sends the portfolio's page views and events to Paige's own collector: a Cloudflare Worker and D1 database (repo `pedringt/site-insights`, plan in its `PLAN.md`). It exists because Umami's free plan has no API, so nothing could read the numbers back, and it has no error or load-health data. Umami keeps running alongside until the two have been compared for a couple of weeks.

- `COLLECTOR_URL` in the loader is the production Worker's `/collect`. Setting it to an empty string turns the sink off again.
- Portfolio pages only. State keeps its own usage events and sends nothing here.
- It sits behind the same gates as Umami: production hosts only, and Global Privacy Control, Do Not Track and `?nostats` all stop it, because it is only reached after `blockReason()` passes. The collector also refuses unknown origins and honours GPC and DNT on its side. `state-site-analytics-tests.js` checks each of these.
- Sends: path, `utm_*`/`ref` tokens, referrer origin, screen size and language (page views); event name plus one short token (events). Same trimming as above.
- Never sends or stores: an IP address, cookies, typed text, full URLs, the `#hash`, a raw user agent. The collector derives only country, region, city, device class, browser and OS at the edge, then discards the originals.
- `client_error` goes to this sink only, never Umami: `errorname:scriptfile:line`, at most 5 distinct per page view, no message text.
- The collector's visitor id is a keyed hash of IP + user agent + the calendar month, so one device counts as one visitor for a month and everyone resets on the 1st. Counts are estimates (a phone changing network looks like two visitors).
- Raw events are deleted after about 6 months (183 days) by a daily job. Reading the data needs a private dashboard behind an emailed sign-in code (not built yet); Project Health must not show any of it.
