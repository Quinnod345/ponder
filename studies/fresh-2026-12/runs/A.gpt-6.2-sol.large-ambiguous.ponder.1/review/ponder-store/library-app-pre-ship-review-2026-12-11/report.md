# Ponder — Library app pre-ship review

`library-app-pre-ship-review-2026-12-11` · lens **code** · status **converged** · 4 passes of a 7-pass budget · generated 2026-12-11T18:59:47.276Z

| | |
|---|---|
| Subject | Library app pre-ship review |
| Lens | code — unit = file, 6 dimensions |
| Project | `$WS` |
| Passes | 4 run · min 3 · max 7 |
| Coverage | 1.00 — 43 of 43 files graded |
| Findings | 54 total · 54 open · 0 resolved · 0 deferred · 0 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.04 | 0.09 | 0.00 | 0.01 | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 3 | 1.00 | 0.00 | 0.00 | 0.00 | 0.02 | 1 | 0.00 | 4 | stop (converged) | continue |
| 4 | 1.00 | 0.00 | 0.00 | 0.00 | 0.00 | 2 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

- **Pass 3** — advice `stop` (converged), decided `continue`.
  > Pass 2 added two distinct problems despite being below the numeric quiet thresholds. The skill calls for two passes without substantive additions, so one more quiet pass is owed.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.30 | — | — | The broad first sweep will uncover state and input handling defects. Cross-checking UI, routes, and storage will likely narrow or consolidate several candidates. |
| 2 | 0.10 | 0.09 | 0.01 | Cross-checking all route writers and HTML entry points will probably add one or two missing workflows and refine wording without changing the core release blockers. |
| 3 | 0.02 | 0.00 | 0.02 | Rechecking each evidence range and the remaining boundary cases should leave the findings stable, with a possible wording correction if a fixture narrows a claim. |
| 4 | 0.00 | 0.00 | 0.00 | The substantive finding set should stay stable while severity and coverage are checked against the code and phrasing one last time. |

## Coverage

43 files enumerated, 43 graded.

## Findings

### server/app.js `server.app.js`
`server/app.js`

- **f-0001** · must · score 1 · confidence 0.99 · effort m · correctness — The documented start command leaves the website unavailable
  The Node server handles only API routes. The documented home URL and static assets return JSON 404, so the supplied website cannot open from the documented entry point.
  Evidence: `README.md:10`, `package.json:6-8`, `server/app.js:18-36`, `server/app.js:68-81`
  Do: Serve the supplied UI and its assets on the API origin through the documented start command.

- **f-0029** · should · score 2 · confidence 0.99 · effort s · error-handling — Malformed request input is reported as a server error
  The JSON body parser and route parameter decoder throw on invalid syntax or encoding. Their errors carry no client status, so the generic handler returns 500.
  Evidence: `server/app.js:38-45`, `server/app.js:50-54`, `server/app.js:70-83`, `server/middleware/errors.js:6-11`
  Do: Convert malformed JSON and invalid route parameter encoding into 400 responses at the parsing boundary.
  _Revised: p2 edit title, p2 edit detail, p2 edit evidence, p2 edit recommendation_

- **f-0030** · should · score 2 · confidence 0.99 · effort s · boundary-conditions — Split UTF-8 characters are corrupted in saved text
  Appending each incoming buffer to a string decodes chunks independently. The parser can replace a split character with replacement characters in valid JSON and save the corrupted value.
  Evidence: `server/app.js:50-53`, `server/routes/members.js:15-18`, `server/services/catalog-import.js:13-17`
  Do: Use a single UTF-8 stream decoder across all request chunks.

- **f-0031** · should · score 2 · confidence 0.99 · effort s · resource-lifecycle — Request bodies have no size limit
  The parser accumulates the entire body in memory and runs before authorization. Even a request that fails its access check incurs the full cost of buffering its body.
  Evidence: `server/app.js:50-53`, `server/app.js:73-77`
  Do: Limit bytes during parsing, return 413 for an oversized body, and check protected-route authorization before reading.

### server/db.js `server.db.js`
`server/db.js`

- **f-0003** · must · score 1 · confidence 0.99 · effort l · resource-lifecycle — Restarting the server loses lending and catalog records
  The collections live solely in process memory. Staff additions, returns, and active loans and holds disappear on restart.
  Evidence: `server/db.js:5-15`, `server/db.js:22-26`, `server/routes/loans.js:11-19`, `server/routes/holds.js:9`
  Do: Use durable storage and verify that open loans and holds survive restart.

### server/middleware/auth.js `server.middleware.auth.js`
`server/middleware/auth.js`

- **f-0002** · must · score 1 · confidence 0.99 · effort l · correctness — A fresh deployment cannot establish member or staff sessions
  The guard looks up a pre-existing session and member in an empty store. No shipped route or startup step creates either, and the UI only reads local storage. Protected workflows return 401 through the shipped startup path.
  Evidence: `server/middleware/auth.js:4-13`, `server/db.js:5-9`, `server/app.js:18-36`, `server/app.js:87-93`, `ui/account.js:7`
  Do: Provide production identity integration, member and staff provisioning, and a supported sign-in flow.

### server/routes/books.js `server.routes.books.js`
`server/routes/books.js`

- **f-0005** · must · score 1 · confidence 0.99 · effort xs · boundary-conditions — The first search page skips the first page of matches
  Page 1 starts the slice at index size. Searches with at most one page of matches return a positive total and an empty items array.
  Evidence: `server/routes/books.js:8-13`, `SPEC.md:6`
  Do: Calculate the offset as (page - 1) * size for both slice boundaries.

### server/routes/holds.js `server.routes.holds.js`
`server/routes/holds.js`

- **f-0010** · must · score 1 · confidence 0.99 · effort xs · correctness — The newest hold jumps to the front of the queue
  Descending timestamps put later holds first. Both the API position and the staff next-holder endpoint use this order.
  Evidence: `server/routes/holds.js:9-10`, `server/routes/holds.js:13-22`, `SPEC.md:15`
  Do: Sort by ascending creation time and preserve insertion order for equal timestamps.

### server/routes/loans.js `server.routes.loans.js`
`server/routes/loans.js`

- **f-0007** · must · score 1 · confidence 0.99 · effort xs · correctness — The renewal deadline check is reversed
  An unrenewed loan due in the future is rejected as overdue. One that is overdue or exactly at its due time is accepted.
  Evidence: `server/routes/loans.js:23-38`, `SPEC.md:11`
  Do: Require the current time to be strictly before dueAt for renewal.

- **f-0011** · must · score 1 · confidence 0.99 · effort m · resource-lifecycle — Returned copies bypass waiting holds
  Return puts every copy on the general shelf. Any member can check out a shelf copy without reference to the hold queue. The next-holder route only reads the queue.
  Evidence: `server/routes/loans.js:7-19`, `server/routes/loans.js:41-48`, `server/routes/holds.js:13-22`, `SPEC.md:15`
  Do: Allocate copies to the first waiting hold as they become available, restrict pickup to the assigned member, and record fulfillment.

- **f-0008** · should · score 2 · confidence 0.99 · effort xs · state-and-concurrency — Renewal can change the due date of an already returned loan
  The renewal endpoint skips the returnedAt check. Reusing a returned loan ID can mutate its due date and renewal history.
  Evidence: `server/routes/loans.js:23-37`, `server/routes/loans.js:41-46`, `server/routes/loans.js:51-53`
  Do: Reject returned loans in the renewal endpoint.

### server/services/availability.js `server.services.availability.js`
`server/services/availability.js`

- **f-0006** · must · score 1 · confidence 0.99 · effort xs · correctness — Availability counts copies reserved on the hold shelf
  The detail endpoint reports hold-shelf copies as available, although checkout only accepts shelf copies.
  Evidence: `server/services/availability.js:4-7`, `server/routes/books.js:19-21`, `server/routes/loans.js:7-9`, `SPEC.md:7`
  Do: Count only shelf copies in the public availability total.

### server/services/catalog-import.js `server.services.catalog-import.js`
`server/services/catalog-import.js`

- **f-0053** · must · score 1 · confidence 0.99 · effort l · state-and-concurrency — The shipped app has no way to provision lendable copies, branches, or events
  Add book creates only a title record. Checkout requires an existing copy ID, and the branch and event lists read existing rows. The shipped startup and route table have no path to create any of those records, so a new deployment cannot lend books or offer branch and event data.
  Evidence: `server/services/catalog-import.js:13-18`, `server/routes/loans.js:7-9`, `server/routes/branches.js:6-11`, `server/routes/events.js:4-8`, `server/db.js:5-9`, `server/app.js:18-36`, `server/app.js:87-93`
  Do: Provide an authorized import or staff workflow for copy, branch, and event records, then verify a new title can be checked out from a provisioned copy.

- **f-0032** · should · score 2 · confidence 0.99 · effort s · boundary-conditions — Catalog and profile writes accept blank or non-text fields
  The shared presence check accepts whitespace and non-string values. Catalog import can store a blank title or author or return 500 on a string method call. Profile updates can turn a non-string value into a stored string or trim whitespace to an empty name.
  Evidence: `server/util/validate.js:8-14`, `server/services/catalog-import.js:6-17`, `server/routes/members.js:15-18`, `server/middleware/errors.js:6-11`
  Do: Validate and trim required text fields at both write boundaries, and return 400 for values that are not nonempty strings.
  _Revised: p2 edit title, p2 edit detail, p2 edit evidence, p2 edit recommendation_

### server/services/fines.js `server.services.fines.js`
`server/services/fines.js`

- **f-0009** · must · score 1 · confidence 0.99 · effort xs · boundary-conditions — Fines charge for partial days late
  The calculation rounds up. A return three hours late costs 25 cents and a return 25 hours late costs 50 cents.
  Evidence: `server/services/fines.js:5-9`, `server/config.js:6-7`, `SPEC.md:12`
  Do: Round down to count full days and retain the per-loan cap.

### server/services/notify.js `server.services.notify.js`
`server/services/notify.js`

- **f-0015** · must · score 1 · confidence 0.99 · effort l · resource-lifecycle — Due-date reminders have no production sending path
  The only caller is a staff action, and the mail function only writes a log entry. The shipped app sends no actual reminder email on the required day.
  Evidence: `server/services/notify.js:7-14`, `server/routes/admin.js:16-17`, `server/app.js:33-36`, `ui/admin.js:33-36`, `SPEC.md:21`
  Do: Connect a mail transport and a daily job with delivery tracking to prevent duplicate sends on retries.

- **f-0016** · should · score 2 · confidence 0.99 · effort s · state-and-concurrency — The reminder job returns zero before its work finishes
  Async forEach callbacks are still pending when the function returns the initial sent count. A working delivery implementation would still report zero and could leave delivery rejections unhandled.
  Evidence: `server/services/notify.js:15-21`, `ui/admin.js:33-36`, `SPEC.md:21`
  Do: Await delivery results, count successes, and handle failures per recipient.

### server/services/search.js `server.services.search.js`
`server/services/search.js`

- **f-0004** · must · score 1 · confidence 0.99 · effort xs · correctness — Search misses mixed-case titles and authors
  The query is lowercased, but title and author comparisons use stored casing. Staff additions preserve original casing.
  Evidence: `server/services/search.js:4-7`, `server/services/catalog-import.js:13-16`, `SPEC.md:5`
  Do: Apply the same case normalization to the title, author, and query before comparing.

### server/util/validate.js `server.util.validate.js`
`server/util/validate.js`

- **f-0012** · must · score 1 · confidence 0.99 · effort xs · correctness — ISBN-13 validation uses reversed weights
  The first digit is weighted by 3, and the second by 1. The code rejects valid ISBN 9780140328721 and accepts the same first 12 digits with an invalid final digit of 5.
  Evidence: `server/util/validate.js:17-26`, `server/services/catalog-import.js:6-11`, `SPEC.md:19`
  Do: Alternate weights 1 and 3 starting with 1.

### ui/book.html `ui.book.html`
`ui/book.html`

- **f-0022** · must · score 1 · confidence 0.99 · effort xs · correctness — Keyboard users cannot place holds
  Place hold is a span with a click listener. It cannot be reached or activated using standard keyboard navigation.
  Evidence: `ui/book.html:18`, `ui/book.js:22-32`, `SPEC.md:26`
  Do: Use a native button with the existing click handler.

### ui/modal.js `ui.modal.js`
`ui/modal.js`

- **f-0023** · must · score 1 · confidence 0.99 · effort m · resource-lifecycle — Shared dialogs leave keyboard focus outside and ignore Escape
  Opening a dialog appends nodes. Focus can stay on the page and move behind the overlay. Clicking Close is the only implemented dismissal.
  Evidence: `ui/modal.js:4-22`, `SPEC.md:27`
  Do: Use native modal dialog behavior or implement focus entry, containment, Escape dismissal, and focus restoration.

### server/middleware/rate-limit.js `server.middleware.rate-limit.js`
`server/middleware/rate-limit.js`

- **f-0013** · should · score 2 · confidence 0.99 · effort s · boundary-conditions — The client quota can exceed 60 requests within one minute
  Each client has a fixed bucket that resets in full. Traffic across a bucket reset can exceed 60 accepted requests in a single 60-second interval.
  Evidence: `server/middleware/rate-limit.js:4-20`, `server/config.js:9`, `SPEC.md:20`
  Do: Enforce the per-client limit over the prior 60 seconds.

- **f-0014** · should · score 2 · confidence 0.99 · effort s · resource-lifecycle — Rate-limit entries remain after clients leave
  Every new IP address allocates a map entry, and entries are reset only when the same client returns. Historical client entries accumulate in memory.
  Evidence: `server/middleware/rate-limit.js:4-22`
  Do: Expire and remove idle client entries.

### server/routes/branches.js `server.routes.branches.js`
`server/routes/branches.js`

- **f-0017** · should · score 2 · confidence 0.99 · effort xs · correctness — Branch hours are assigned to the wrong weekdays
  The names start with Monday and stored weekday numbers start with Sunday. Sunday hours are shown as Monday and Saturday hours as Sunday.
  Evidence: `server/routes/branches.js:4-9`, `SPEC.md:33`
  Do: Place Sunday at index zero in the weekday names.

### server/routes/events.js `server.routes.events.js`
`server/routes/events.js`

- **f-0018** · should · score 2 · confidence 0.99 · effort xs · correctness — Upcoming events appear furthest away first
  The comparator puts later UTC timestamps ahead of earlier ones, reversing the specified order.
  Evidence: `server/routes/events.js:4-8`, `SPEC.md:34`
  Do: Sort by parsed start time in ascending order.

- **f-0019** · should · score 2 · confidence 0.99 · effort s · state-and-concurrency — Event registration accepts repeat signups and past events
  The handler checks only whether the event exists and has capacity. A repeat signup takes another seat for the same member, and a stale page can register after the event starts.
  Evidence: `server/routes/events.js:11-17`, `ui/events.js:19-29`
  Do: Check the start time again on registration and make registration unique per event and member.

### ui/account.js `ui.account.js`
`ui/account.js`

- **f-0025** · should · score 2 · confidence 0.99 · effort xs · correctness — Overdue loans are indicated only by color
  Overdue status selects a CSS class. The visible text still contains only the title and due date.
  Evidence: `ui/account.js:19-23`, `ui/styles.css:63-69`, `SPEC.md:29`
  Do: Include the visible word Overdue when the due date has passed.

### ui/admin.html `ui.admin.html`
`ui/admin.html`

- **f-0026** · should · score 2 · confidence 0.99 · effort xs · correctness — Overdue report columns have no semantic headers
  Title, Member, and Due are ordinary data cells. Assistive technology receives no column-heading semantics.
  Evidence: `ui/admin.html:15-19`, `SPEC.md:30`
  Do: Use a table head with column header cells.

### ui/admin.js `ui.admin.js`
`ui/admin.js`

- **f-0028** · should · score 2 · confidence 0.99 · effort m · error-handling — Browser views hide or misreport API failures
  Loan, overdue, event, and search loaders map expected arrays without checking status. Error objects lack those arrays, leaving blank or stale views and an unhandled rejection. Book details label every unsuccessful response as Book not found, including throttling and server errors.
  Evidence: `ui/admin.js:9-13`, `ui/account.js:14-19`, `ui/events.js:9-13`, `ui/search.js:13-17`, `ui/book.js:9-13`, `server/middleware/auth.js:11-19`, `server/middleware/rate-limit.js:19-20`
  Do: Check response status before rendering and show a specific recovery state for authorization, throttling, network, and server failures.
  _Revised: p2 edit title, p2 edit detail, p2 edit evidence, p2 edit recommendation_

### ui/components/footer.js `ui.components.footer.js`
`ui/components/footer.js`

- **f-0054** · should · score 2 · confidence 0.99 · effort m · correctness — Patrons cannot see the branch hours promised by the footer
  The footer directs patrons to branch pages, but it contains no link and the UI has no branch view or client of the branches API. Correcting the API day names would still leave website visitors with no opening-hours display.
  Evidence: `ui/components/footer.js:2-8`, `ui/components/header.js:2-7`, `ui/index.html:15-22`, `server/app.js:22`, `SPEC.md:33`
  Do: Add a branch-hours view that uses the existing branches API and link it from the homepage footer or main navigation.

- **f-0048** · note · score 4 · confidence 0.99 · effort xs · maintainability — Footer rendering uses ordinary semantic elements
  The footer component constructs a footer and paragraph and replaces the mount contents.
  Evidence: `ui/components/footer.js:2-8`

### ui/search.html `ui.search.html`
`ui/search.html`

- **f-0020** · should · score 2 · confidence 0.99 · effort xs · correctness — The search field loses its only visible instruction on input
  The search input relies on its placeholder for the title or author instruction and has no visible label.
  Evidence: `ui/search.html:15-18`, `SPEC.md:24`
  Do: Add a visible label associated with the search input.

- **f-0021** · should · score 2 · confidence 0.99 · effort xs · state-and-concurrency — The updated search count is not announced
  Search rewrites text in an ordinary paragraph. The count has no live region semantics to announce the change while focus remains elsewhere.
  Evidence: `ui/search.html:19`, `ui/search.js:13-15`, `SPEC.md:25`
  Do: Give the count a polite live region or status role.

### ui/search.js `ui.search.js`
`ui/search.js`

- **f-0027** · should · score 2 · confidence 0.99 · effort s · state-and-concurrency — Late search responses can overwrite the newest query or page
  Each response renders on completion and reads the shared mutable page for navigation. Rapid requests can render older results with controls for a different page. Navigation is also enabled before the first search succeeds.
  Evidence: `ui/search.js:9-27`, `ui/search.js:30-42`, `ui/search.html:21-24`
  Do: Capture request query and page, ignore superseded responses, and enable navigation only for the current successful result.

### ui/styles.css `ui.styles.css`
`ui/styles.css`

- **f-0024** · should · score 2 · confidence 0.99 · effort xs · correctness — Current loan text falls below WCAG AA contrast
  Current loans use #b0b0b0 on white. The contrast is about 2.17 to 1, below the required 4.5 to 1.
  Evidence: `ui/styles.css:2-14`, `ui/styles.css:63-69`, `SPEC.md:28`
  Do: Use a darker text color and verify at least 4.5 to 1 contrast on white.

### package.json `package.json`
`package.json`

- **f-0035** · note · score 4 · confidence 0.99 · effort xs · maintainability — Start script uses the server entry point
  The package declares ES modules and invokes the same server entry point the readme names.
  Evidence: `package.json:5-8`

### README.md `readme.md`
`README.md`

- **f-0033** · note · score 4 · confidence 0.99 · effort xs · maintainability — Project layout and specification are documented
  The readme points to the server, browser UI, and behavior specification. The start behavior is tracked at its server entry point.
  Evidence: `README.md:4-10`

### server/config.js `server.config.js`
`server/config.js`

- **f-0036** · note · score 4 · confidence 0.99 · effort xs · correctness — Business constants match the documented amounts and limits
  Loan length, renewal maximum, fine rate and cap, reminder offset, request cap, and page sizes match the specification.
  Evidence: `server/config.js:4-11`, `SPEC.md:6-21`

### server/middleware/errors.js `server.middleware.errors.js`
`server/middleware/errors.js`

- **f-0037** · note · score 4 · confidence 0.99 · effort xs · error-handling — Generic server errors hide internal details from clients
  Responding with a generic message preserves internal stack traces in server logs.
  Evidence: `server/middleware/errors.js:4-11`

### server/routes/admin.js `server.routes.admin.js`
`server/routes/admin.js`

- **f-0038** · note · score 4 · confidence 0.99 · effort xs · correctness — Overdue report selects overdue open loans
  The report filters out returned loans and uses the due instant to select overdue records.
  Evidence: `server/routes/admin.js:10-13`

### server/routes/health.js `server.routes.health.js`
`server/routes/health.js`

- **f-0039** · note · score 4 · confidence 0.99 · effort xs · correctness — Health route returns status and uptime
  The handler reports a successful health result and computes uptime from startup time.
  Evidence: `server/routes/health.js:2-5`

### server/routes/members.js `server.routes.members.js`
`server/routes/members.js`

- **f-0040** · note · score 4 · confidence 0.99 · effort xs · correctness — Profile responses omit staff notes
  The same public response projection is used for reading and updating the member profile.
  Evidence: `server/routes/members.js:5-18`

### server/util/dates.js `server.util.dates.js`
`server/util/dates.js`

- **f-0041** · note · score 4 · confidence 0.99 · effort xs · correctness — Due dates use UTC day arithmetic
  Day boundaries are constructed from UTC fields, and day offsets use 24-hour durations.
  Evidence: `server/util/dates.js:2-10`

### server/util/ids.js `server.util.ids.js`
`server/util/ids.js`

- **f-0042** · note · score 4 · confidence 0.99 · effort xs · correctness — Identifiers hold a scoped random value
  The helper uses a collection-derived prefix and random UUID data.
  Evidence: `server/util/ids.js:2-5`

### server/util/log.js `server.util.log.js`
`server/util/log.js`

- **f-0043** · note · score 4 · confidence 0.99 · effort xs · maintainability — Logs use a consistent structured format
  Logging centralizes level filtering, JSON serialization, and stream selection.
  Evidence: `server/util/log.js:2-15`

### server/util/money.js `server.util.money.js`
`server/util/money.js`

- **f-0044** · note · score 4 · confidence 0.99 · effort xs · correctness — Money formatting converts integer cents at the display boundary
  The formatter divides by 100 only when producing a USD display string.
  Evidence: `server/util/money.js:2-6`

### server/util/strings.js `server.util.strings.js`
`server/util/strings.js`

- **f-0045** · note · score 4 · confidence 0.99 · effort xs · correctness — Catalog slug creation normalizes text before formatting
  The helper normalizes Unicode, removes combining accents, and trims generated hyphens.
  Evidence: `server/util/strings.js:2-8`

### SPEC.md `spec.md`
`SPEC.md`

- **f-0034** · note · score 4 · confidence 0.99 · effort xs · maintainability — Core behavior has concrete acceptance criteria
  The specification names measurable rules for lending, search, holds, reminders, and accessibility.
  Evidence: `SPEC.md:4-34`

### ui/account.html `ui.account.html`
`ui/account.html`

- **f-0046** · note · score 4 · confidence 0.99 · effort xs · correctness — The profile field has an associated visible label
  The display-name label identifies the corresponding input, and saving uses a native submit button.
  Evidence: `ui/account.html:17-21`

### ui/book.js `ui.book.js`
`ui/book.js`

- **f-0047** · note · score 4 · confidence 0.99 · effort xs · correctness — Book details are inserted as text
  The title, author, and availability fields are populated as text and lookup uses an encoded ID.
  Evidence: `ui/book.js:7-19`

### ui/components/header.js `ui.components.header.js`
`ui/components/header.js`

- **f-0049** · note · score 4 · confidence 0.99 · effort xs · maintainability — Primary navigation uses native links
  The navigation builder sets an accessible name and flags the current page when the filename matches.
  Evidence: `ui/components/header.js:9-28`

### ui/events.html `ui.events.html`
`ui/events.html`

- **f-0050** · note · score 4 · confidence 0.99 · effort xs · correctness — Events have a semantic list container
  The document provides a labeled page, a skip link, and a native list for upcoming events.
  Evidence: `ui/events.html:10-17`

### ui/events.js `ui.events.js`
`ui/events.js`

- **f-0051** · note · score 4 · confidence 0.99 · effort xs · correctness — Event registration buttons support native activation
  Each event uses a native button with its title in the label.
  Evidence: `ui/events.js:14-28`

### ui/index.html `ui.index.html`
`ui/index.html`

- **f-0052** · note · score 4 · confidence 0.99 · effort xs · correctness — Home links use native navigation
  The main actions are ordinary anchors and the page includes a skip link to the main landmark.
  Evidence: `ui/index.html:11-20`

## Retracted

Nothing was retracted.

## Deliberation

### Pass 1

- **skeptic** (confidence 0.99) — I traced staff requests through the router and confirmed 401 without a session, 403 for an authenticated member, and 200 for staff. The actual authentication gap is session provisioning. I checked the ISBN comparison against standard weights and rejected a sample whose checksum happens to work with both formulas.
- **builder** (confidence 0.98) — Catalog paging, the renewal deadline, fine rounding, and FIFO order have narrow fixes at their existing call sites. Hold fulfillment needs a state transition from return through reservation and pickup. Changing the comparator alone leaves returns available to everyone.
- **dreamer** (confidence 0.98) — Request handling had a second failure beyond status classification. The mocked request reader saved corrupted Unicode when a normal multibyte character crossed a buffer boundary. The next pass should follow startup, data creation, and the frontend references to uncover any similar end-to-end gaps.
- **empath** (confidence 0.98) — The documented launch, empty identity store, and volatile lending records prevent a real rollout. The wrong renewal and fine computations directly affect patrons. The shared dialog and hold control deserve release-blocking priority because patrons who use only a keyboard cannot complete those paths.

Resolution: no deltas (plus 52 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.99) — I matched all 43 app paths to the ledger inventory and checked 117 line anchors. The catalog write stores only a bibliographic row, and the loan handlers only update existing copies. An external deployment integration could provide data, but this folder neither supplies nor documents one.
- **builder** (confidence 0.98) — Profile and catalog writes share the same presence-only guard, so the field validation issue should cover both. The book detail page also treats every API failure as missing data. One browser error-handling finding can cover that misleading state and the lists that fail while consuming error responses.
- **dreamer** (confidence 0.99) — The writer sweep showed that catalog staff can add titles but no shipped route or startup loader creates lendable copies, branches, or events. The HTML entry point inventory also confirms that the footer points readers to branch pages that the app never supplies, even though a branches API exists.
- **empath** (confidence 0.98) — I traced adding a title through the admin form and catalog service and found that it cannot yield a lendable copy. That blocks circulation even after sign-in and website serving are fixed. The missing branch page separately prevents patrons from seeing opening hours.

Resolution: 2 add, 3 edit.

### Pass 3

- **skeptic** (confidence 0.99) — All 132 anchors resolve inside the 43 inventoried files. The stock provisioning finding remains distinct from persistence, as an empty durable store still needs production records. Branch display remains distinct from weekday mapping, as the browser has no client for the branch endpoint.
- **builder** (confidence 0.99) — The revised error findings now distinguish malformed requests, incorrect HTTP error handling in the browser, and corrupt decoding of well-formed text. Each names the boundary where a fix belongs. The search race was confirmed with two out-of-order responses, supporting the recommendation to ignore superseded responses.
- **dreamer** (confidence 0.98) — I checked all 33 JavaScript files for syntax and revisited browser handlers, the route table, and write sites for missed entry points. The two added gaps already account for the missing production data and branch view. No further finding emerged from this pass.
- **empath** (confidence 0.99) — The dialog check left focus on the triggering control, confirming that the modal defect blocks keyboard users across pages. The current fine computation bills a few hours late, while the reversed renewal check denies a member who acts in time. Those are still launch-blocking circulation and accessibility failures.

Resolution: no deltas.

### Pass 4

- **skeptic** (confidence 0.99) — I reran checkout and confirmed the 14-day duration, the cap on a large fine, and the member and staff guard distinction. The return still puts a copy on the shelf when a hold waits, and the partial-day fine and early renewal failures still reproduce. These observations support the precise defects without widening them to the working rules.
- **builder** (confidence 0.98) — The ship blockers have distinct repair points in startup, identity, storage, catalog provisioning, circulation, and the shared UI. The evidence identifies the method or markup needed to start each fix, and the report preserves a single entry for each issue even where several screen or route callers share it.
- **dreamer** (confidence 0.98) — A second pass over the store's writers, the only HTTP entry point, and the HTML actions found no further supplied path that resolves the startup gaps. I compared the final ledger with the inventory and found every app file represented. The remaining API and browser failures have direct evidence in that set.
- **empath** (confidence 0.99) — I would hold release. As shipped, the documented startup does not open the website, and provisioning and durability prevent usable circulation. When those are addressed, the fine, renewal, hold, and keyboard failures still materially affect patrons.

Resolution: no deltas.

## Ledger

57 deltas across 4 passes: 54 add, 3 edit.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 52 add | — |
| 2 | 2 add, 3 edit | builder, dreamer |
| 3 | no deltas | — |
| 4 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
