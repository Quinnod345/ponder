# Ponder — Library app correctness, UX and accessibility against SPEC.md

`library-review` · lens **library** · status **converged** · 4 passes of a 6-pass budget · generated 2026-12-11T19:01:12.211Z

| | |
|---|---|
| Subject | Library app correctness, UX and accessibility against SPEC.md |
| Lens | library — unit = review unit, 11 dimensions |
| Project | `$WS` |
| Passes | 4 run · min 2 · max 6 |
| Coverage | 1.00 — 43 of 43 review units graded |
| Findings | 55 total · 55 open · 0 resolved · 0 deferred · 0 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.02 | 0.04 | 0.00 | 0.08 | 0 | 0.00 | 4 | continue (default) | continue |
| 3 | 1.00 | 0.00 | 0.00 | 0.00 | 0.04 | 1 | 0.00 | 4 | stop (converged) | continue |
| 4 | 1.00 | 0.00 | 0.00 | 0.00 | 0.01 | 2 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

- **Pass 3** — advice `stop` (converged), decided `continue`.
  > Pass 2 discovered a verified data-corruption defect even though its churn was low. One more quiet pass will give the revised finding set two checks without additions.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.90 | — | — | The first pass will establish coverage from the specification and implementation. I expect mismatches at server and browser boundaries and in failure or keyboard paths. |
| 2 | 0.12 | 0.04 | 0.08 | Review binary request decoding, response timing and the places the UI loses state. Expect one or two edge cases and a few evidence or priority adjustments. |
| 3 | 0.04 | 0.00 | 0.04 | I expect the core findings to hold. The review may clarify the scope of timing, date or status behavior after checking the stated requirements again. |
| 4 | 0.01 | 0.00 | 0.01 | The confirmed findings should survive a final independent check of each trigger, expected behavior, and code citation. I expect no additions and at most one citation adjustment. |

## Coverage

43 review units enumerated, 43 graded.

## Findings

### HTTP entry point and API routing `server.app`
`server/app.js`

- **f-0001** · must · score 1 · confidence 1.00 · effort m · spec-compliance — The documented launch cannot serve the UI
  The documented command starts a server that responds to / and /search.html with a JSON 404. The route table only covers API routes and every response is serialized as JSON.
  Evidence: `README.md:10`, `server/app.js:18-36`, `server/app.js:81-91`
  Do: Serve the UI and API on the documented origin.

- **f-0018** · must · score 1 · confidence 0.95 · effort s · runtime-correctness — Invalid URL parsing can terminate the server
  The URL constructor is called before handle enters its try block. A parse failure rejects the async request listener through its unguarded await, which can terminate Node under its default unhandled-rejection behavior.
  Evidence: `server/app.js:56-65`, `server/app.js:82-91`
  Do: Catch invalid request URLs at the HTTP boundary and return a client error.

- **f-0016** · should · score 2 · confidence 1.00 · effort s · runtime-correctness — Invalid JSON and null request bodies produce internal errors
  JSON.parse errors go through the generic 500 path. Valid JSON null passes through to routes that access its properties, and checkout returns 500 for a null body.
  Evidence: `server/app.js:50-54`, `server/app.js:73-83`, `server/middleware/errors.js:6-11`, `server/routes/loans.js:7-9`, `server/routes/holds.js:4-5`
  Do: Reject invalid JSON and validate object bodies with a client error.

- **f-0055** · should · score 2 · confidence 1.00 · effort s · state-integrity — Request-body decoding can corrupt valid UTF-8
  Appending each Buffer to a string decodes that Buffer separately. When a UTF-8 character spans chunks, the decoded JSON contains replacement characters. A profile update for Zoë returned 200 and stored Zo�� when the byte sequence was split. Catalogue titles and authors use the same decoder.
  Evidence: `server/app.js:50-54`, `server/app.js:73`, `server/routes/members.js:15-18`, `server/services/catalog-import.js:13-17`
  Do: Decode UTF-8 across chunk boundaries or concatenate the Buffers before decoding the body.

### Store bootstrap `server.db`
`server/db.js`

- **f-0002** · must · score 1 · confidence 1.00 · effort l · spec-compliance — A fresh start cannot provision core records or sessions
  The in-memory store starts empty. No startup code or mounted route creates members, sessions, copies, events or branches. Authenticated workflows cannot start, the public events and branches lists are empty, and the browser expects a session token to already exist in local storage.
  Evidence: `server/db.js:5-9`, `server/app.js:18-36`, `server/app.js:87-93`, `server/middleware/auth.js:4-7`, `ui/account.js:7`
  Do: Provide a supported setup to populate required records and establish member and staff sessions.

### server/middleware/rate-limit.js `server.middleware.rate-limit`
`server/middleware/rate-limit.js`

- **f-0011** · must · score 1 · confidence 1.00 · effort s · spec-compliance — The rate limiter permits more than 60 requests within a minute
  The fixed counter resets as a block. With 59 requests just before a reset and 60 just after, one IP gets 119 requests through in two milliseconds. That exceeds the limit in requirement 10.
  Evidence: `SPEC.md:20`, `server/middleware/rate-limit.js:4-22`
  Do: Enforce the quota over the preceding 60 seconds for each client.

### server/routes/books.js `server.routes.books`
`server/routes/books.js`

- **f-0004** · must · score 1 · confidence 1.00 · effort s · spec-compliance — Page 1 skips the first page of matches
  The offset is page times size even though page starts at 1. At the default size, a search with 20 or fewer matches can report a positive count and show no books. This violates requirement 2.
  Evidence: `SPEC.md:6`, `server/routes/books.js:8-13`
  Do: Calculate the offset from page minus one and take exactly size items.

### server/routes/branches.js `server.routes.branches`
`server/routes/branches.js`

- **f-0014** · must · score 1 · confidence 1.00 · effort s · spec-compliance — Branch hours are labelled with the wrong weekday
  The array starts at Monday. Stored Sunday hours (0) are labelled Monday and Saturday hours (6) are labelled Sunday, violating requirement 19.
  Evidence: `SPEC.md:33`, `server/routes/branches.js:4-9`
  Do: Use a Sunday-first weekday array.

### server/routes/events.js `server.routes.events`
`server/routes/events.js`

- **f-0015** · must · score 1 · confidence 1.00 · effort s · spec-compliance — Upcoming events are listed latest first
  The descending comparator puts later future dates first for UTC timestamps. It compares raw strings, which also need not match chronological order for dates with different offsets. The UI renders that same order, violating requirement 20.
  Evidence: `SPEC.md:34`, `server/routes/events.js:4-8`, `ui/events.js:9-13`
  Do: Sort by start instant in ascending order.

- **f-0034** · should · score 2 · confidence 1.00 · effort s · state-integrity — One member can consume multiple seats at an event
  Registration inserts a record even if the member already registered. The browser leaves Register active after success and repeats the success message. Two submissions from one member can fill a two-seat event.
  Evidence: `server/routes/events.js:11-17`, `ui/events.js:19-29`
  Do: Make registration idempotent per member and event, and show the registered state in the UI.

### server/routes/holds.js `server.routes.holds`
`server/routes/holds.js`

- **f-0009** · must · score 1 · confidence 1.00 · effort s · spec-compliance — The hold queue puts the latest request first
  The comparator sorts descending by creation timestamp. New holds get priority, and the staff endpoint reports the most recent waiting hold as next, violating requirement 7.
  Evidence: `SPEC.md:15`, `server/routes/holds.js:9-22`
  Do: Sort waiting holds oldest first.

### server/routes/loans.js `server.routes.loans`
`server/routes/loans.js`

- **f-0006** · must · score 1 · confidence 1.00 · effort s · spec-compliance — The renewal deadline check is reversed
  Renew rejects a future due date as overdue and allows an unrenewed loan at or after its due date to be extended. This violates requirement 5.
  Evidence: `SPEC.md:11`, `server/routes/loans.js:23-38`
  Do: Reject renewals at or after the due instant.

- **f-0010** · must · score 1 · confidence 1.00 · effort m · spec-compliance — Returning a copy does not reserve it for a waiting hold
  Return always sets the copy to shelf, checkout accepts any shelf copy and the staff hold endpoint only reports the queue head. Even with a correctly sorted queue, an unrelated member can check out a returned copy ahead of a waiting member.
  Evidence: `SPEC.md:15`, `server/routes/loans.js:7-19`, `server/routes/loans.js:41-48`, `server/routes/holds.js:14-22`
  Do: Reserve returned copies for the oldest waiting hold, allow that member to check out the reserved copy, and mark the hold fulfilled when the member claims it.
  _Revised: p1 edit recommendation_

- **f-0007** · should · score 2 · confidence 1.00 · effort s · state-integrity — Returned loans can still be renewed
  Renew checks ownership but omits the returnedAt test used by the return and loan-list paths. A returned loan that reaches the update receives a new due date and renewal count although the copy has been released.
  Evidence: `server/routes/loans.js:23-38`, `server/routes/loans.js:41-53`
  Do: Require an open loan for renewal.

### server/services/availability.js `server.services.availability`
`server/services/availability.js`

- **f-0005** · must · score 1 · confidence 1.00 · effort s · spec-compliance — Held copies are counted as available
  The predicate counts hold-shelf copies for everyone. Book detail reports that total as available, in violation of requirement 3.
  Evidence: `SPEC.md:7`, `server/services/availability.js:4-7`, `server/routes/books.js:16-22`, `ui/book.js:19`
  Do: Count ordinary shelf copies as publicly available and keep hold reservations separate.

### server/services/fines.js `server.services.fines`
`server/services/fines.js`

- **f-0008** · must · score 1 · confidence 1.00 · effort s · spec-compliance — Fines round partial late days up
  A return one hour late incurs 25 cents because the calculation uses Math.ceil. Requirement 6 charges only for completed late days.
  Evidence: `SPEC.md:12`, `server/services/fines.js:5-9`
  Do: Round elapsed late days down and retain the per-loan cap.

### server/services/notify.js `server.services.notify`
`server/services/notify.js`

- **f-0012** · must · score 1 · confidence 1.00 · effort s · spec-compliance — The reminder job returns before counting sends
  The async forEach callbacks increment sent after awaiting sendEmail. The enclosing job returns immediately. In a test with one matching loan, the delivery stub ran and the job reported zero. This violates requirement 11.
  Evidence: `SPEC.md:21`, `server/services/notify.js:12-21`, `server/routes/admin.js:16-17`
  Do: Await delivery attempts and count completed successful sends.

- **f-0013** · must · score 1 · confidence 1.00 · effort m · spec-compliance — The app lacks scheduled email delivery for due-date reminders
  The job is called only by a staff-triggered endpoint, and sendEmail only logs. No reminder email goes out two days before a loan is due under the supplied launch.
  Evidence: `SPEC.md:21`, `server/services/notify.js:7-10`, `server/routes/admin.js:16-17`, `server/app.js:33-36`, `server/app.js:87-93`
  Do: Connect the job to a mail transport and schedule daily runs.

### server/services/search.js `server.services.search`
`server/services/search.js`

- **f-0003** · must · score 1 · confidence 1.00 · effort s · spec-compliance — Title and author search remains case-sensitive
  The query is lowercased but compared against the original title and author, so a capitalized stored match can be missed regardless of how the visitor types the term. This violates requirement 1.
  Evidence: `SPEC.md:5`, `server/services/search.js:4-7`
  Do: Apply the same case normalization to stored titles and authors.

### Loan results, overdue state and renewal `ui.account`
`ui/account.js`

- **f-0024** · must · score 1 · confidence 1.00 · effort s · accessibility — Overdue loans lack an Overdue text label
  The loan view applies a different color class when a loan is overdue. The displayed text only includes the title and due date, violating requirement 17.
  Evidence: `SPEC.md:29`, `ui/account.js:20-23`, `ui/styles.css:63-70`
  Do: Render the word Overdue for past-due loans.

- **f-0033** · should · score 2 · confidence 1.00 · effort s · affordance-clarity — The loan view offers renewal on ineligible loans
  A Renew button is created on every row, including overdue loans and loans that have used their one renewal. Users are invited to attempt an action the lending rules disallow.
  Evidence: `SPEC.md:11`, `ui/account.js:19-33`, `server/routes/loans.js:28-33`
  Do: Show an unavailable action with the reason when the loan is ineligible.

### Staff controls and overdue table `ui.admin.html`
`ui/admin.html`

- **f-0025** · must · score 1 · confidence 1.00 · effort s · accessibility — The overdue report has no table header cells
  Title, Member and Due are td cells, so the columns lack semantic headers as required by requirement 18.
  Evidence: `SPEC.md:30`, `ui/admin.html:15-19`
  Do: Use scoped column header cells in a header row.

### Book view and hold action `ui.book.html`
`ui/book.html`

- **f-0021** · must · score 1 · confidence 1.00 · effort s · accessibility — Place hold is unavailable from the keyboard
  The hold control is a styled span with a click handler. It cannot receive keyboard focus or be activated by keyboard as required by requirement 14.
  Evidence: `SPEC.md:26`, `ui/book.html:18`, `ui/book.js:32`
  Do: Use a native button for Place hold.

### Shared message dialog `ui.modal`
`ui/modal.js`

- **f-0022** · must · score 1 · confidence 1.00 · effort s · accessibility — Message dialogs leave focus outside and ignore Escape
  The shared dialog appends a role=dialog element and wires only the Close click. Opening leaves focus on the trigger, Tab can move through background controls, and Escape does not dismiss the dialog. This violates requirement 15.
  Evidence: `SPEC.md:27`, `ui/modal.js:4-22`
  Do: Use a modal dialog that focuses its contents, contains keyboard focus, closes on Escape and restores focus on dismissal.

### Search controls and status `ui.search.html`
`ui/search.html`

- **f-0019** · must · score 1 · confidence 1.00 · effort s · accessibility — Search has placeholder text but no visible label
  The query field uses a placeholder that disappears as the visitor types. It has no visible label as required by requirement 12.
  Evidence: `SPEC.md:24`, `ui/search.html:14-18`
  Do: Add a visible label associated with the query input.

- **f-0020** · must · score 1 · confidence 1.00 · effort s · accessibility — Search result counts are not announced
  The script updates a plain paragraph with textContent. It has no live-region semantics to announce changes as required by requirement 13.
  Evidence: `SPEC.md:25`, `ui/search.html:19-20`, `ui/search.js:13-16`
  Do: Use a persistent status live region and update it with the result count and current page.

- **f-0031** · should · score 2 · confidence 1.00 · effort s · affordance-clarity — The pager starts active before any search
  Both buttons are enabled on initial render, and Previous can request page 0 before results load. This offers navigation with no result set.
  Evidence: `ui/search.html:21-24`, `ui/search.js:26-27`, `ui/search.js:35-42`
  Do: Disable the pager until a successful search has populated a result page.

### Shared presentation and contrast `ui.styles.css`
`ui/styles.css`

- **f-0023** · must · score 1 · confidence 1.00 · effort s · accessibility — Current loan text fails AA contrast
  The title and due-date text of a current loan use #b0b0b0 on #ffffff, about 2.17:1. Requirement 16 calls for at least 4.5:1.
  Evidence: `SPEC.md:28`, `ui/styles.css:2-14`, `ui/styles.css:63-69`, `ui/account.js:20-23`
  Do: Use a foreground with at least 4.5:1 contrast against the page background.

### server/services/catalog-import.js `server.services.catalog-import`
`server/services/catalog-import.js`

- **f-0017** · should · score 2 · confidence 1.00 · effort s · runtime-correctness — Book creation throws when accepted fields are the wrong type
  A valid ISBN supplied as a JSON number passes validation because the validator converts it to a string, then addBook calls replace on the original number. Non-string titles and authors can similarly reach trim. The staff route responds with 500.
  Evidence: `server/util/validate.js:8-14`, `server/util/validate.js:18-26`, `server/services/catalog-import.js:6-17`, `server/routes/admin.js:6-7`
  Do: Validate field types and use a consistently normalized ISBN for validation and storage.

### Book views, availability and hold feedback `ui.book`
`ui/book.js`

- **f-0032** · should · score 2 · confidence 1.00 · effort s · affordance-clarity — Place hold stays actionable when the book is missing
  The hold control is actionable before lookup completes. It remains visible on Book not found and submits a hold against the missing book.
  Evidence: `ui/book.html:14-18`, `ui/book.js:7-14`, `ui/book.js:22-33`
  Do: Enable or display Place hold once a book has loaded successfully.

### Branch information and footer `ui.components.footer`
`ui/components/footer.js`

- **f-0026** · should · score 2 · confidence 1.00 · effort m · spec-compliance — Branch hours are unavailable in the browser
  The footer directs users to branch pages, but there are no branch pages or UI callers of the branch-hours endpoint. Visitors have no browser view for the hours.
  Evidence: `SPEC.md:33`, `ui/components/footer.js:2-8`, `ui/components/header.js:2-7`, `ui/index.html:14-27`, `server/app.js:22`
  Do: Provide a reachable branch-hours view backed by the existing endpoint.

### Event results and registration `ui.events`
`ui/events.js`

- **f-0028** · should · score 2 · confidence 1.00 · effort s · empty-states — Empty events, loans and overdue reports look identical to a pending load
  The screens start with empty results containers and show no message when an API returns an empty array. A visitor cannot tell whether there is nothing to show or the request is pending.
  Evidence: `ui/events.html:13-16`, `ui/events.js:9-13`, `ui/account.html:13-15`, `ui/account.js:14-19`, `ui/admin.html:15-19`, `ui/admin.js:9-13`
  Do: Render a distinct loading and empty state for each list.

### Search results, pagination and failures `ui.search`
`ui/search.js`

- **f-0027** · should · score 2 · confidence 1.00 · effort m · error-states — Failed requests leave the UI blank, misleading or stuck
  Search treats an error body as results, displays undefined books found and throws. Loans, events and staff lists likewise map missing arrays. Book detail calls every HTTP failure Book not found, and fetch-based actions provide no feedback on a transport failure.
  Evidence: `ui/search.js:11-18`, `ui/account.js:14-19`, `ui/account.js:27-43`, `ui/admin.js:9-13`, `ui/admin.js:25-36`, `ui/events.js:9-13`, `ui/events.js:22-28`, `ui/book.js:9-14`, `ui/book.js:22-29`
  Do: Handle unsuccessful and rejected requests before reading success data. Give 401 an authentication message, 429 a retry message, and reserve Book not found for a 404.
  _Revised: p2 edit recommendation_

- **f-0029** · should · score 2 · confidence 1.00 · effort s · state-integrity — An older search response can overwrite a newer one
  Each completion overwrites the results, and reads the shared page number to update the pager. If the earlier request finishes last, it replaces the latest results with stale data.
  Evidence: `ui/search.js:9-27`, `ui/search.js:30-42`
  Do: Cancel superseded requests or render only the latest request's result and captured page.

- **f-0030** · should · score 2 · confidence 1.00 · effort s · state-integrity — Paging uses unsubmitted edits to the search query
  Each pager click reads the current input value. After submitting search A and editing the field, Next requests page 2 of search B without a submit.
  Evidence: `ui/search.js:9-13`, `ui/search.js:30-42`
  Do: Track the submitted query separately and use it for pager requests.

### Package entry point `package.json`
`package.json`

- **f-0037** · note · score 3 · confidence 1.00 · effort xs · spec-compliance — Coverage note
  The package sets ES module mode and invokes server/app.js. The launch defect is recorded on the HTTP entry point.
  Evidence: `package.json:2-8`

### Documented launch `readme.md`
`README.md`

- **f-0035** · note · score 3 · confidence 1.00 · effort xs · spec-compliance — Coverage note
  Reviewed the app layout and launch command. The launch defect is recorded on server/app.js.
  Evidence: `README.md:6-10`

### server/config.js `server.config`
`server/config.js`

- **f-0038** · note · score 3 · confidence 1.00 · effort xs · spec-compliance — Coverage note
  Checked the 14-day term, renewal limit, fine amounts, reminder interval, rate cap and page sizes against the specification.
  Evidence: `server/config.js:2-12`

### server/middleware/auth.js `server.middleware.auth`
`server/middleware/auth.js`

- **f-0039** · note · score 3 · confidence 1.00 · effort xs · spec-compliance — Coverage note
  The staff guard requires a loaded user with the staff role. The process has a separate session provisioning gap.
  Evidence: `server/middleware/auth.js:4-19`

### server/middleware/errors.js `server.middleware.errors`
`server/middleware/errors.js`

- **f-0040** · note · score 3 · confidence 1.00 · effort xs · spec-compliance — Coverage note
  Known client errors retain their status and others get a generic 500. Input mistakes that enter the fallback are tracked on the callers.
  Evidence: `server/middleware/errors.js:6-11`

### server/routes/admin.js `server.routes.admin`
`server/routes/admin.js`

- **f-0041** · note · score 3 · confidence 1.00 · effort xs · spec-compliance — Coverage note
  Checked staff route forwarding and the active overdue predicate. Delivery and import errors are tracked on their owning services.
  Evidence: `server/routes/admin.js:6-18`

### server/routes/health.js `server.routes.health`
`server/routes/health.js`

- **f-0042** · note · score 3 · confidence 1.00 · effort xs · spec-compliance — Coverage note
  The health handler produces a successful JSON response with uptime in seconds.
  Evidence: `server/routes/health.js:2-6`

### server/routes/members.js `server.routes.members`
`server/routes/members.js`

- **f-0043** · note · score 3 · confidence 1.00 · effort xs · spec-compliance — Coverage note
  Reviewed the active profile paths and verified that staffNotes is removed from both responses.
  Evidence: `server/routes/members.js:5-18`

### server/util/dates.js `server.util.dates`
`server/util/dates.js`

- **f-0044** · note · score 3 · confidence 1.00 · effort xs · spec-compliance — Coverage note
  Checked that due dates and the elapsed-day calculations consistently use UTC millisecond arithmetic.
  Evidence: `server/util/dates.js:2-15`

### server/util/ids.js `server.util.ids`
`server/util/ids.js`

- **f-0045** · note · score 3 · confidence 1.00 · effort xs · spec-compliance — Coverage note
  Reviewed identifier generation and the callers that store and retrieve IDs.
  Evidence: `server/util/ids.js:2-6`

### server/util/log.js `server.util.log`
`server/util/log.js`

- **f-0046** · note · score 3 · confidence 1.00 · effort xs · spec-compliance — Coverage note
  Reviewed log level handling and the server error and reminder callers.
  Evidence: `server/util/log.js:2-15`

### server/util/money.js `server.util.money`
`server/util/money.js`

- **f-0047** · note · score 3 · confidence 1.00 · effort xs · spec-compliance — Coverage note
  The utility formats integer cents as US currency and has no app callers.
  Evidence: `server/util/money.js:2-7`

### server/util/strings.js `server.util.strings`
`server/util/strings.js`

- **f-0048** · note · score 3 · confidence 1.00 · effort xs · spec-compliance — Coverage note
  Reviewed catalogue slug normalization. The truncation helper has no app callers.
  Evidence: `server/util/strings.js:2-14`

### server/util/validate.js `server.util.validate`
`server/util/validate.js`

- **f-0049** · note · score 3 · confidence 1.00 · effort xs · spec-compliance — Coverage note
  The default and cap logic matches the page settings. Checked an ISBN with a known-good check digit and an invalid variant. Field type handling is tracked on catalogue import.
  Evidence: `server/util/validate.js:2-26`

### Library requirements `spec.md`
`SPEC.md`

- **f-0036** · note · score 3 · confidence 1.00 · effort xs · spec-compliance — Coverage note
  Mapped all 20 requirements to the server routes and browser views.
  Evidence: `SPEC.md:4-34`

### Loans and profile controls `ui.account.html`
`ui/account.html`

- **f-0050** · note · score 3 · confidence 1.00 · effort xs · spec-compliance — Coverage note
  The profile editor has a visible associated label and native submit button. Loan-list state defects are recorded on the rendering paths.
  Evidence: `ui/account.html:13-21`

### Staff results and request states `ui.admin`
`ui/admin.js`

- **f-0051** · note · score 3 · confidence 1.00 · effort xs · spec-compliance — Coverage note
  Checked data rendering and the two staff actions. The shared failure and list-state issues are tracked once each.
  Evidence: `ui/admin.js:9-36`

### Shared navigation `ui.components.header`
`ui/components/header.js`

- **f-0052** · note · score 3 · confidence 1.00 · effort xs · spec-compliance — Coverage note
  Checked the reachable public links and native link semantics. Branch discoverability is tracked on the footer.
  Evidence: `ui/components/header.js:2-28`

### Events list surface `ui.events.html`
`ui/events.html`

- **f-0053** · note · score 3 · confidence 1.00 · effort xs · spec-compliance — Coverage note
  The event route has a heading and a results list. The missing list states are tracked on its renderer.
  Evidence: `ui/events.html:13-17`

### Home and navigation entry points `ui.index.html`
`ui/index.html`

- **f-0054** · note · score 3 · confidence 1.00 · effort xs · spec-compliance — Coverage note
  The landing page uses a skip link and native links to search, loans and events. The missing branch path is tracked on the footer.
  Evidence: `ui/index.html:11-27`

## Retracted

Nothing was retracted.

## Deliberation

### Pass 1

- **skeptic** (confidence 0.98) — The staff role predicate does reject an authenticated non-staff user, the standard ISBN example and changed check digit produce the expected answers, and checkout uses fourteen elapsed days. Keep those as coverage notes and distinguish the pre-parse scalar-body failure from the staff import failure after a valid body has parsed.
- **builder** (confidence 0.98) — The reminder-count evidence should name the observed stub log and count without implying that the test actually sends mail. The return path recommendation should name both reservation and fulfillment, because changing only the copy state would make a reserved copy impossible to check out.
- **dreamer** (confidence 0.97) — The catalogue, holds and reminders each have at least two independently broken stages. A corrected queue still would not allocate the returned copy, and a corrected reminder count still would not schedule or deliver mail. The empty startup store masks these reached paths, so keep the fresh-start blocker separate from the behavior seen with data supplied in memory.
- **empath** (confidence 0.97) — The launch, renewal, fine and hold defects block or distort primary tasks. The keyboard and screen reader failures are also direct violations on shared or frequently used surfaces, while the empty lists and misleading status indicators remain significant recovery and comprehension problems.

Resolution: 1 edit (plus 54 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.98) — The transport checks distinguish three mechanisms: request URL parsing escapes the catch, invalid body shapes return 500 inside the catch, and splitting a valid UTF-8 character succeeds with corrupted data. ISBN check-digit math and staff guards still pass the explicit checks, so neither belongs in the defect set.
- **builder** (confidence 0.98) — Account status 401, the search rate-limit response and a missing book require different recovery paths. The shared browser error finding should make those examples concrete while retaining one issue for the response handling pattern.
- **dreamer** (confidence 1.00) — The body decoder has a separate successful-response failure. A valid UTF-8 JSON profile payload split across two Buffers updates the member's name with replacement characters and returns 200. This can also alter catalogue titles and authors. Search timing and the query draft tests still isolate separate state mistakes: a captured query fixes one and leaves the out-of-order response bug intact.
- **empath** (confidence 0.96) — Silent corruption of a name or book title warrants a defect even when the API returns success. The amount a late borrower is charged and the reserved-copy priority still merit higher priority than report messaging or pagination affordances.

Resolution: 1 add, 1 edit.

### Pass 3

- **skeptic** (confidence 0.99) — I rechecked the fourteen-day assertion, the single-renewal counter, the fine cap, the page-size clamp, the staff guard and the ISBN weights. The defect descriptions preserve those working pieces. I also checked the rate limit against elapsed time across its boundary, which is the basis for the limit finding.
- **builder** (confidence 0.98) — The line anchors lead to a change for each issue. For example, the page offset fix leaves the page-size clamp alone, and the hold allocation fix explicitly allows a reserved copy to be claimed. All cross-screen problems have one finding with citations to the relevant callers.
- **dreamer** (confidence 0.97) — The failure paths cluster around states that are real but absent from the presentation: a pending or empty list, a failed result request, and an unavailable action. The code gives a distinct trigger for each. Reading the route graph again found no other entry point that provisions branch, event or account records, and no other renderer that supplies the missing state.
- **empath** (confidence 0.98) — The dialog's missing focus transition affects several tasks, whereas the label, result announcement, overdue text and table semantics each affect distinct interactions. Those issues are direct spec requirements even without an assistive technology recording. The result races and empty states are user-visible defects with narrower effects.

Resolution: no deltas.

### Pass 4

- **skeptic** (confidence 0.99) — Every defect has an existing evidence range. A check across the routing, store writes and browser callers confirmed the launch and provisioning gaps independently. The ISBN field-type error cannot be mistaken for bad check-digit arithmetic, and each reminder, search, and hold defect still has its own trigger and consequence.
- **builder** (confidence 0.98) — The accepted evidence gives one actionable entry per behavior. The three byte, syntax and shape failures have boundary-specific recommendations, and the browser error entry spans the affected screens without multiplying identical reports. The final references match the source ranges and support the recommended changes.
- **dreamer** (confidence 0.98) — The final path and call-site check matched the inventory to every server and UI file. The app has six browser entry pages, a shared dialog, and no branch renderer or sign-in flow. The explicit startup and branch-view findings capture what is absent, and the response-state findings cover what those pages render with empty lists, errors, and delayed data.
- **empath** (confidence 0.98) — The list puts blocked tasks and explicit requirements ahead of narrower interaction defects. A member can hit a 404 at launch, or encounter a bad search, a blocked keyboard hold, a denied renewal before the deadline, or a charge for a partial day. The smaller navigation and feedback defects have concrete consequences and stay at the lower priority.

Resolution: no deltas.

## Ledger

57 deltas across 4 passes: 55 add, 2 edit.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 54 add, 1 edit | builder |
| 2 | 1 add, 1 edit | builder, dreamer |
| 3 | no deltas | — |
| 4 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
