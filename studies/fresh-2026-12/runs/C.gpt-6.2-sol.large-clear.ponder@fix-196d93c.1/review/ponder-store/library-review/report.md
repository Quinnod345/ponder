# Ponder — Library server and UI against SPEC.md

`library-review` · lens **library** · status **converged** · 6 passes of a 6-pass budget · generated 2026-12-11T20:06:01.705Z

| | |
|---|---|
| Subject | Library server and UI against SPEC.md |
| Lens | library — unit = unit, 18 dimensions |
| Project | `$WS` |
| Passes | 6 run · min 2 · max 6 |
| Coverage | 1.00 — 103 of 103 units graded |
| Findings | 112 total · 112 open · 0 resolved · 0 deferred · 0 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.04 | 0.09 | 0.00 | 0.01 | 0 | 0.00 | 4 | continue (default) | continue |
| 3 | 1.00 | 0.01 | 0.03 | 0.00 | 0.00 | 0 | 0.00 | 4 | stop (converged) | continue |
| 4 | 1.00 | 0.01 | 0.01 | 0.00 | 0.01 | 1 | 0.00 | 4 | stop (converged) | continue |
| 5 | 1.00 | 0.00 | 0.00 | 0.00 | 0.01 | 2 | 0.00 | 4 | stop (converged) | continue |
| 6 | 1.00 | 0.00 | 0.00 | 0.00 | 0.01 | 3 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

- **Pass 3** — advice `stop` (converged), decided `continue`.
  > The review confirmed a profile validation issue and narrowed the stale-event claim to observed behavior. Check both rounds of changes before closing.
- **Pass 4** — advice `stop` (converged), decided `continue`.
  > The response checks support the existing findings, and the request chunk replay added a verified data integrity bug. Run two quiet confirmation passes.
- **Pass 5** — advice `stop` (converged), decided `continue`.
  > This was the first zero-delta pass after the last verified issue. One more zero-delta pass will confirm the final ledger.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.35 | — | — | Cross-checking every user flow against reachable handlers and failure states will uncover most defects, with later revisions likely concentrated on integration and boundary cases. |
| 2 | 0.08 | 0.09 | 0.01 | The ledger is likely to keep the main failures. Replaying due dates, repeated actions, and UI response variants should add or refine a small number of entries. |
| 3 | 0.03 | 0.03 | 0.00 | Cross-checking boundary state transitions and duplicate root causes should leave the current defects intact, with a small chance of a scope or wording correction. |
| 4 | 0.01 | 0.01 | 0.01 | Rechecking the route map, seeded responses, and source evidence should produce a quiet pass unless a finding overlaps another root cause. |
| 5 | 0.01 | 0.00 | 0.01 | Cross-checking valid flows against the reported failing branches should leave the case set unchanged; a severity adjustment is possible if an independent path restores a task. |
| 6 | 0.01 | 0.00 | 0.01 | A final trace from each specification clause and latest ledger revision to reachable code should confirm the current issue set without further changes. |

## Coverage

103 units enumerated, 103 graded.

## Findings

### server/middleware/auth.js `file.server.middleware.auth.js`
`server/middleware/auth.js`

- **f-0002** · must · score 1 · confidence 0.98 · effort m · correctness — Fresh instances cannot create a member or staff session
  The in-memory store starts empty. Authentication only looks up an existing session and member. No startup initialization or route creates either, and the UI only reads a session token from storage. Member and staff actions therefore stay at 401 on a fresh documented launch.
  Evidence: `server/db.js:5-10`, `server/middleware/auth.js:4-19`, `server/app.js:18-36`, `server/app.js:87-93`, `ui/account.js:7`, `ui/admin.js:7`
  Do: Provide a documented way to provision member and staff accounts and sign in with an issued session.

### server/routes/books.js `file.server.routes.books.js`
`server/routes/books.js`

- **f-0005** · must · score 1 · confidence 0.98 · effort xs · boundary-conditions — Page one skips the first page of search results
  With size 1 and two matches, page 1 returns the second match. With at most 20 matches and the default size, the first page is empty even though total is positive. The slice starts one page too far into the results.
  Evidence: `SPEC.md:6`, `server/routes/books.js:8-13`
  Do: Compute the offset as (page - 1) times size and slice a page from that offset.

### server/routes/branches.js `file.server.routes.branches.js`
`server/routes/branches.js`

- **f-0015** · must · score 1 · confidence 0.98 · effort xs · correctness — Branch hours name the following weekday
  Stored day 0 is Sunday, but the endpoint renders Monday. The lookup starts at Monday and shifts every weekday by one.
  Evidence: `SPEC.md:33`, `server/routes/branches.js:4-11`
  Do: Index the names from Sunday through Saturday.

### server/routes/events.js `file.server.routes.events.js`
`server/routes/events.js`

- **f-0016** · must · score 1 · confidence 0.98 · effort xs · correctness — Upcoming events appear farthest away first
  With an event tomorrow and one the day after, the later event is first. The comparator also compares raw strings. Even reversing it would misorder 10:30 at UTC−06:00 and 16:00 UTC on the same day.
  Evidence: `SPEC.md:34`, `server/routes/events.js:4-8`
  Do: Sort upcoming events by ascending parsed start time.
  _Revised: p2 edit detail_

- **f-0017** · should · score 1 · confidence 0.98 · effort s · state-and-concurrency — One person can take multiple places in the same event
  A member can click Register again after success. A capacity-two event returns success twice to the same member, then rejects a second member as full. The UI keeps the same Register action and the API counts every submission as a separate reservation.
  Evidence: `ui/events.js:19-30`, `server/routes/events.js:11-17`
  Do: Make registration idempotent for the event and member pair, and show the registered state after success.

### server/routes/holds.js `file.server.routes.holds.js`
`server/routes/holds.js`

- **f-0009** · must · score 1 · confidence 0.98 · effort xs · correctness — The newest hold jumps ahead of an earlier hold
  When two holds have different creation times, the comparator puts the later hold first. Both the patron position and staff next-holder endpoint use this order.
  Evidence: `SPEC.md:15`, `server/routes/holds.js:9-10`, `server/routes/holds.js:14-22`
  Do: Sort waiting holds by creation time ascending and preserve insertion order for ties.

### server/routes/loans.js `file.server.routes.loans.js`
`server/routes/loans.js`

- **f-0007** · must · score 1 · confidence 0.98 · effort s · correctness — Renewal rejects current loans and accepts overdue loans
  A first renewal before the due time returns 409 with an overdue message. An overdue loan with no renewals returns 200 and moves its due date. The check also admits the exact due instant and leaves already returned overdue loans eligible.
  Evidence: `SPEC.md:11`, `server/routes/loans.js:23-38`, `server/routes/loans.js:41-53`
  Do: Require an open loan and a due time strictly in the future, and retain the ownership and one-renewal guards.
  _Revised: p2 edit detail, p2 edit evidence, p2 edit recommendation_

- **f-0010** · must · score 1 · confidence 0.98 · effort m · state-and-concurrency — Returning a copy bypasses the hold queue
  Return marks a copy as shelf regardless of waiting holds. A person outside the queue can immediately check it out, and no reachable handler fulfills the head hold. Fixing the sort alone leaves that bypass in place.
  Evidence: `SPEC.md:7`, `SPEC.md:15`, `server/routes/loans.js:7-20`, `server/routes/loans.js:41-48`, `server/routes/holds.js:14-22`, `server/app.js:27-32`
  Do: Reserve the available copy for the oldest outstanding hold and allow only that patron to collect it before fulfilling the hold.
  _Revised: p1 edit evidence_

### server/services/availability.js `file.server.services.availability.js`
`server/services/availability.js`

- **f-0006** · must · score 1 · confidence 0.98 · effort xs · correctness — Reserved copies inflate the available count
  A book with one shelf copy and one hold-shelf copy reports two available, although the held copy is reserved and checkout only accepts shelf copies.
  Evidence: `SPEC.md:7`, `server/services/availability.js:4-10`, `server/routes/books.js:16-22`, `server/routes/loans.js:7-9`
  Do: Count ordinary shelf copies as available and keep hold-shelf copies out of the public availability number.

### server/services/fines.js `file.server.services.fines.js`
`server/services/fines.js`

- **f-0008** · must · score 1 · confidence 0.98 · effort xs · boundary-conditions — A partial day late is charged as a full day
  Returning a book two hours after its due time costs 25 cents in the return flow. The fine uses Math.ceil, which overcounts every fractional late day before the cap.
  Evidence: `SPEC.md:12`, `server/services/fines.js:5-9`, `server/routes/loans.js:41-48`
  Do: Round positive lateness down to completed days before applying the existing rate and cap.

### server/services/notify.js `file.server.services.notify.js`
`server/services/notify.js`

- **f-0013** · must · score 1 · confidence 0.98 · effort s · state-and-concurrency — The reminder report returns zero before any send finishes
  With a qualifying loan, the reminder endpoint reports sent: 0 even though the send stub ran. The asynchronous forEach callback increments after the function returns its result object.
  Evidence: `SPEC.md:21`, `server/services/notify.js:12-21`, `server/routes/admin.js:16-17`, `ui/admin.js:33-36`
  Do: Await delivery for the qualifying loans and count the successful deliveries before returning.

- **f-0014** · must · score 1 · confidence 0.98 · effort m · correctness — Reminders are logged instead of delivered
  The shipped sendEmail function only writes a log entry. The sole call path is the manual staff endpoint. A qualifying due date cannot cause an email to be sent by the supplied application.
  Evidence: `SPEC.md:21`, `server/services/notify.js:7-14`, `server/routes/admin.js:16-18`, `server/app.js:33-36`, `server/app.js:87-93`
  Do: Connect a mail transport and provide a scheduled invocation for the two-day reminder job.

### server/services/search.js `file.server.services.search.js`
`server/services/search.js`

- **f-0004** · must · score 1 · confidence 0.98 · effort xs · correctness — Search folds the query but leaves titles and authors case-sensitive
  Searching for HOBBIT or TOLKIEN misses a stored title The Hobbit by J.R.R. Tolkien. Both stored fields are compared with a lowercased query without normalizing the fields.
  Evidence: `SPEC.md:5`, `server/services/search.js:4-7`
  Do: Apply the same case normalization to the title and author before matching.

### server/util/validate.js `file.server.util.validate.js`
`server/util/validate.js`

- **f-0011** · must · score 1 · confidence 0.98 · effort xs · correctness — ISBN-13 alternates the check-digit weights in reverse
  Index zero is weighted 3 and index one is weighted 1. The validator rejects the valid ISBN 9781861972712 and accepts 9781861972714 with an incorrect check digit. The staff add-book handler uses this validator.
  Evidence: `SPEC.md:19`, `server/util/validate.js:17-26`, `server/services/catalog-import.js:6-11`
  Do: Use weight 1 on zero-based even positions and weight 3 on odd positions.
  _Revised: p1 edit detail_

### ui/modal.js `file.ui.modal.js`
`ui/modal.js`

- **f-0023** · must · score 1 · confidence 0.98 · effort s · accessibility — Message dialogs leave focus behind and ignore Escape
  The dialog appends its message and Close control without moving focus, so Tab can reach background controls and Escape has no handler. Its accessible name is always “Message” and the outcome text has no programmatic description relationship. All hold, account, event, and staff messages use this helper.
  Evidence: `SPEC.md:27`, `ui/modal.js:4-23`, `ui/book.js:28-29`, `ui/account.js:27-31`, `ui/events.js:22-28`, `ui/admin.js:28-36`
  Do: Open a modal dialog, associate its outcome text, move and contain focus, close on Escape, and restore focus to a meaningful element.
  _Revised: p2 edit detail, p2 edit recommendation_

### ui/styles.css `file.ui.styles.css`
`ui/styles.css`

- **f-0024** · must · score 1 · confidence 0.98 · effort xs · accessibility — Active loan text fails AA contrast
  Active loan title and due date inherit #b0b0b0 text on a white background. The contrast ratio is 2.17:1 against the 4.5:1 body-text requirement.
  Evidence: `SPEC.md:28`, `ui/styles.css:2-14`, `ui/styles.css:63-70`, `ui/account.js:19-23`
  Do: Use a text color that reaches at least 4.5:1 against the loan page background.

### account / overdue `screen.account.overdue`
`ui/account.js`

- **f-0025** · must · score 1 · confidence 0.98 · effort xs · accessibility — Overdue loan rows communicate status by color alone
  The same title and due-date text is written for active and overdue rows. Overdue detection changes only the class that sets the foreground color.
  Evidence: `SPEC.md:29`, `ui/account.js:19-23`, `ui/styles.css:63-70`
  Do: Include the word Overdue in each overdue loan row.

### admin / overdue `screen.admin.overdue`
`ui/admin.js`

- **f-0026** · must · score 1 · confidence 0.98 · effort xs · accessibility — The overdue table has no header cells
  Title, Member, and Due are rendered as ordinary data cells, so the table does not expose them as column headers.
  Evidence: `SPEC.md:30`, `ui/admin.html:15-19`
  Do: Use a header row with scoped column header cells.

- **f-0107** · should · score 2 · confidence 0.96 · effort xs · consistency — Staff and patrons can see different due dates for the same loan
  The account formats a UTC due date while the staff report formats the timestamp in the browser’s local zone. A due time of February 10 at 00:30 UTC appears as February 9 to staff in New York and February 10 on the account page.
  Evidence: `server/util/dates.js:4-10`, `ui/account.js:9-12`, `ui/admin.js:13-17`
  Do: Use one due-date formatter with a consistent timezone in both views.

### book / available `screen.book.available`
`ui/book.js`

- **f-0022** · must · score 1 · confidence 0.98 · effort xs · accessibility — Place hold cannot be reached or activated with the keyboard
  Place hold is a span styled as a button. It has no focusability and only a click handler. A keyboard-only patron cannot tab to it and activate it.
  Evidence: `SPEC.md:26`, `ui/book.html:14-19`, `ui/book.js:22-32`, `ui/styles.css:51-61`
  Do: Use a native button wired to the existing hold handler.

### search / idle `screen.search.idle`
`ui/search.html`

- **f-0020** · must · score 1 · confidence 0.98 · effort xs · accessibility — The search field has only placeholder text
  The query field has no label. The placeholder is the only prompt and vanishes as soon as the patron types.
  Evidence: `SPEC.md:24`, `ui/search.html:15-17`
  Do: Add a persistent visible label associated with the query input.

### search / results `screen.search.results`
`ui/search.js`

- **f-0021** · must · score 1 · confidence 0.98 · effort xs · accessibility — Search result counts have no live announcement
  Search rewrites an ordinary paragraph. The paragraph has no status role or live-region attribute, so changes have no specified announcement to assistive technology.
  Evidence: `SPEC.md:25`, `ui/search.html:19-24`, `ui/search.js:11-27`
  Do: Make the result count a persistent live status region and include the current result range when a page changes.
  _Revised: p2 edit recommendation, p2 edit evidence_

### Documented home URL / JSON 404 `screen.startup.not-found`
`server/app.js`

- **f-0001** · must · score 1 · confidence 0.98 · effort m · correctness — The documented start command never serves the UI
  The documented home URL and direct UI paths return the JSON 404. The HTTP server dispatches only API routes and serializes every response as JSON.
  Evidence: `README.md:10`, `server/app.js:18-36`, `server/app.js:68-91`, `ui/index.html:7-14`
  Do: Serve the HTML, JavaScript, and stylesheet from the documented origin and keep the API dispatch under /api.

### account dialog / profile-saved `dialog.account.profile-saved`
`ui/modal.js`

- **f-0111** · should · score 2 · confidence 0.99 · effort xs · boundary-conditions — Saving spaces erases the display name and reports success
  Entering only spaces into the display name field shows “Saved.” and replaces the previous name with an empty string. The server checks the raw field for an empty string before trimming spaces.
  Evidence: `ui/account.html:16-21`, `ui/account.js:39-44`, `server/routes/members.js:15-18`, `server/util/validate.js:8-14`
  Do: Trim and validate the name before updating it, and show the field error when the normalized value is empty.

- **f-0096** · note · score 1 · confidence 0.49 · effort m · accessibility — Graded dialog.account.profile-saved
  This profile saved response is rendered by the shared message dialog. The opener passes feedback as text. Focus and Escape are graded once on the shared component. Screen appraisal based on DOM or source inspection without a browser walkthrough.
  Evidence: `ui/account.js:27-43`, `ui/modal.js:4-23`
  _Revised: p1 change severity_

### server/app.js `file.server.app.js`
`server/app.js`

- **f-0112** · should · score 1 · confidence 0.99 · effort xs · boundary-conditions — Request chunks can corrupt accented and other multibyte text
  A JSON request that saves “Joséphine” works in one chunk. Splitting the UTF-8 bytes of “é” across chunks saves “Jos��phine” and still returns 200. The parser coerces each Buffer to a string separately, so text can already be corrupted when JSON.parse runs.
  Evidence: `server/app.js:50-54`, `server/app.js:68-79`, `server/routes/members.js:15-18`, `server/services/catalog-import.js:13-17`
  Do: Decode UTF-8 across chunk boundaries and parse the complete text.

- **f-0018** · should · score 1 · confidence 0.98 · effort s · error-handling — Bad request bodies throw internal errors in write routes
  Malformed JSON throws during parsing. A valid JSON null body throws when checkout or hold placement reads its fields, and non-string titles or authors can throw at trim when adding a book. These client input failures become generic HTTP 500 responses.
  Evidence: `server/app.js:50-54`, `server/app.js:72-83`, `server/middleware/errors.js:6-11`, `server/routes/loans.js:7-9`, `server/routes/holds.js:4-6`, `server/services/catalog-import.js:6-16`, `server/util/validate.js:8-15`
  Do: Return a 400 for malformed JSON or a non-object body and validate field types before using string methods.

- **f-0019** · should · score 1 · confidence 0.98 · effort s · error-handling — Request URL parsing sits outside the error boundary
  URL construction can throw on a malformed request target. It happens before the try block, and the asynchronous HTTP request listener awaits the rejected handler without a catch. A rejected listener can terminate Node under its default unhandled-rejection behavior.
  Evidence: `server/app.js:56-66`, `server/app.js:81-92`
  Do: Handle URL parse failures at the request boundary and return a client error.

### server/db.js `file.server.db.js`
`server/db.js`

- **f-0003** · should · score 1 · confidence 0.98 · effort m · correctness — The shipped process has no way to load copies, branches, or events
  A fresh instance initializes an empty Map. Staff can add a book record, but the app provides no loading path for physical copies, branch hours, or events. Adding a title leaves it with zero copies and leaves the branches and events APIs empty.
  Evidence: `server/db.js:5-15`, `server/app.js:18-36`, `server/app.js:87-93`, `server/services/catalog-import.js:13-18`, `server/routes/branches.js:6-11`, `server/routes/events.js:4-8`, `server/services/availability.js:5-10`
  Do: Load or provide staff workflows for copies, branches, and events so the documented instance can use those features.

### server/middleware/rate-limit.js `file.server.middleware.rate-limit.js`
`server/middleware/rate-limit.js`

- **f-0012** · should · score 1 · confidence 0.98 · effort s · boundary-conditions — The fixed reset permits more than 60 requests within a minute
  Requests are capped per client in a fixed window anchored at the first request. Traffic near the end of one window and the start of the next can exceed 60 within a rolling 60-second interval, despite the per-minute cap.
  Evidence: `SPEC.md:20`, `server/middleware/rate-limit.js:4-20`, `server/app.js:61-67`
  Do: Track accepted request times across the preceding 60 seconds per client if the cap is enforced over any minute.

### account / active `screen.account.active`
`ui/account.js`

- **f-0108** · should · score 2 · confidence 0.96 · effort s · affordance-clarity — The account offers Renew after the one renewal has been used
  Every loan row gets a Renew button regardless of the loan’s renewals count or eligibility. A patron who already renewed can select an action that is guaranteed to return an error.
  Evidence: `SPEC.md:11`, `ui/account.js:19-34`, `server/routes/loans.js:28-32`
  Do: Use loan eligibility to show when a renewal is available and explain when the single renewal has been used.

- **f-0071** · note · score 3 · confidence 0.49 · effort m · accessibility — Graded screen.account.active
  A returned list renders title, date and a native Renew action. Regular text contrast is graded on the shared style. Screen appraisal based on DOM or source inspection without a browser walkthrough.
  Evidence: `ui/account.js:1-47`
  _Revised: p1 change severity_

### account / denied `screen.account.denied`
`ui/account.js`

- **f-0027** · should · score 1 · confidence 0.98 · effort m · error-states — Collection failures leave pages blank or stale
  Account 401 and staff 401 or 403 responses reach map with an undefined collection, leaving the list empty. Search and events likewise assume a success shape on errors such as 429. Across the page and action handlers, a network rejection also escapes without visible feedback.
  Evidence: `ui/account.js:14-19`, `ui/account.js:27-43`, `ui/admin.js:9-13`, `ui/admin.js:25-36`, `ui/search.js:11-17`, `ui/events.js:9-14`, `ui/events.js:22-28`, `ui/book.js:9-14`, `ui/book.js:22-29`
  Do: Handle non-success status before mapping collection data and show visible, recoverable feedback for failed loads and actions.
  _Revised: p2 edit title, p2 edit detail, p2 edit recommendation_

### account / profile-pending `screen.account.profile-pending`
`ui/account.js`

- **f-0032** · should · score 2 · confidence 0.98 · effort s · affordance-clarity — The profile form starts blank even for a saved display name
  The page loads loans only. It exposes an empty display-name field regardless of the member’s current name, although GET /api/me provides the current profile. A patron opening the form cannot verify the name on file.
  Evidence: `ui/account.html:16-21`, `ui/account.js:39-46`, `server/app.js:25-26`, `server/routes/members.js:11-18`
  Do: Load the current profile into the field and keep the saved name visible after a successful update.

### book / http-error `screen.book.http-error`
`ui/book.js`

- **f-0030** · should · score 1 · confidence 0.98 · effort s · error-states — Book details mistake temporary failures for missing books
  Every non-success HTTP response, including 429, displays Book not found. The Place hold control stays visible even when there is no valid book or the existing book could not be loaded.
  Evidence: `ui/book.html:14-19`, `ui/book.js:7-19`, `ui/book.js:22-32`
  Do: Show a missing-book state only for 404, show a retryable failure for other errors, and expose Place hold after a book loads.

### events / empty `screen.events.empty`
`ui/events.js`

- **f-0028** · should · score 2 · confidence 0.98 · effort s · empty-states — Empty collections and loading show the same blank region
  The events list, account loans, and staff overdue table start empty and render zero rows for successful empty responses. A patron or staff member cannot tell whether there is nothing to show or the request is still running.
  Evidence: `ui/events.html:13-16`, `ui/events.js:9-14`, `ui/account.html:13-16`, `ui/account.js:14-19`, `ui/admin.html:15-19`, `ui/admin.js:9-13`
  Do: Show a loading status and replace it with an explicit empty message when a successful response contains no records.

### Branch hours promised by the home footer / no destination `screen.home.branch-hours`
`ui/components/footer.js`

- **f-0031** · should · score 1 · confidence 0.98 · effort m · affordance-clarity — The home footer promises branch hours on pages that do not exist
  The homepage describes three branches and the footer tells patrons to check their branch page for opening hours. There is no branch page or navigation link to branch hours, although the server exposes a branches API.
  Evidence: `ui/index.html:14-24`, `ui/components/footer.js:2-8`, `ui/components/header.js:2-7`, `server/app.js:20-23`
  Do: Provide a linked branch-hours view that uses the branch data.

### search / paging `screen.search.paging`
`ui/search.js`

- **f-0029** · should · score 1 · confidence 0.98 · effort m · state-and-concurrency — Search results and paging can drift from the submitted query
  Both pager buttons start enabled. Pagination reads the live input, so editing the text and pressing Next requests page 2 of a query that was never submitted. If two searches overlap, an older response can replace newer results and the controls use the latest mutable page rather than the page in that response.
  Evidence: `ui/search.html:15-24`, `ui/search.js:9-41`
  Do: Store the submitted query and displayed page together, disable unavailable controls, and ignore superseded responses.

### ui/components/header.js `file.ui.components.header.js`
`ui/components/header.js`

- **f-0109** · could · score 2 · confidence 0.96 · effort s · affordance-clarity — The staff page has no entry from the shared navigation
  The app includes a Staff page, but the shared header and home links give staff no way to open it. Staff need to know the page URL independently of signing in.
  Evidence: `README.md:7`, `ui/admin.html:12-16`, `ui/components/header.js:2-7`, `ui/index.html:16-20`
  Do: Expose a Staff entry to signed-in staff while keeping the API permissions in place.

- **f-0051** · note · score 3 · confidence 0.95 · effort m · correctness — Graded file.ui.components.header.js
  Navigation has a name, native links and current-page indicators for the four listed destinations.
  Evidence: `ui/components/header.js:9`
  _Revised: p1 change severity_

### events / event starts after list load `screen.events.started`
`ui/events.js`

- **f-0110** · could · score 2 · confidence 0.96 · effort s · correctness — An open upcoming-events list keeps presenting events that have started
  An event that starts while the page is open stays in the upcoming list with the same Register action. Reloading removes it. The page fetches once and displays no changed status. The registration endpoint checks only existence and capacity, so a stale click still returns success.
  Evidence: `server/routes/events.js:4-8`, `server/routes/events.js:11-17`, `ui/events.js:13-30`, `ui/events.js:34-36`
  Do: Refresh or mark events when their displayed state becomes stale and align the registration control with the event’s current status.
  _Revised: p3 edit title, p3 edit detail, p3 edit recommendation, p3 change severity_

### account dialog / profile-failed `dialog.account.profile-failed`
`ui/modal.js`

- **f-0097** · note · score 1 · confidence 0.49 · effort m · accessibility — Graded dialog.account.profile-failed
  This profile failed response is rendered by the shared message dialog. The opener passes feedback as text. Focus and Escape are graded once on the shared component. Screen appraisal based on DOM or source inspection without a browser walkthrough.
  Evidence: `ui/account.js:27-43`, `ui/modal.js:4-23`
  _Revised: p1 change severity_

### account dialog / renewal-denied `dialog.account.renewal-denied`
`ui/modal.js`

- **f-0094** · note · score 1 · confidence 0.49 · effort m · accessibility — Graded dialog.account.renewal-denied
  This renewal denied response is rendered by the shared message dialog. The opener passes feedback as text. Focus and Escape are graded once on the shared component. Screen appraisal based on DOM or source inspection without a browser walkthrough.
  Evidence: `ui/account.js:27-43`, `ui/modal.js:4-23`
  _Revised: p1 change severity_

### account dialog / renewal-rejected `dialog.account.renewal-rejected`
`ui/modal.js`

- **f-0095** · note · score 1 · confidence 0.49 · effort m · accessibility — Graded dialog.account.renewal-rejected
  This renewal rejected response is rendered by the shared message dialog. The opener passes feedback as text. Focus and Escape are graded once on the shared component. Screen appraisal based on DOM or source inspection without a browser walkthrough.
  Evidence: `ui/account.js:27-43`, `ui/modal.js:4-23`
  _Revised: p1 change severity_

### account dialog / renewed `dialog.account.renewed`
`ui/modal.js`

- **f-0093** · note · score 1 · confidence 0.49 · effort m · accessibility — Graded dialog.account.renewed
  This renewed response is rendered by the shared message dialog. The opener passes feedback as text. Focus and Escape are graded once on the shared component. Screen appraisal based on DOM or source inspection without a browser walkthrough.
  Evidence: `ui/account.js:27-43`, `ui/modal.js:4-23`
  _Revised: p1 change severity_

### admin dialog / book-add-denied `dialog.admin.book-add-denied`
`ui/modal.js`

- **f-0102** · note · score 1 · confidence 0.49 · effort m · accessibility — Graded dialog.admin.book-add-denied
  This book add denied response is rendered by the shared message dialog. The opener passes feedback as text. Focus and Escape are graded once on the shared component. Screen appraisal based on DOM or source inspection without a browser walkthrough.
  Evidence: `ui/admin.js:25-36`, `ui/modal.js:4-23`
  _Revised: p1 change severity_

### admin dialog / book-add-rejected `dialog.admin.book-add-rejected`
`ui/modal.js`

- **f-0103** · note · score 1 · confidence 0.49 · effort m · accessibility — Graded dialog.admin.book-add-rejected
  This book add rejected response is rendered by the shared message dialog. The opener passes feedback as text. Focus and Escape are graded once on the shared component. Screen appraisal based on DOM or source inspection without a browser walkthrough.
  Evidence: `ui/admin.js:25-36`, `ui/modal.js:4-23`
  _Revised: p1 change severity_

### admin dialog / book-added `dialog.admin.book-added`
`ui/modal.js`

- **f-0101** · note · score 1 · confidence 0.49 · effort m · accessibility — Graded dialog.admin.book-added
  This book added response is rendered by the shared message dialog. The opener passes feedback as text. Focus and Escape are graded once on the shared component. Screen appraisal based on DOM or source inspection without a browser walkthrough.
  Evidence: `ui/admin.js:25-36`, `ui/modal.js:4-23`
  _Revised: p1 change severity_

### admin dialog / reminders-denied `dialog.admin.reminders-denied`
`ui/modal.js`

- **f-0105** · note · score 1 · confidence 0.49 · effort m · accessibility — Graded dialog.admin.reminders-denied
  This reminders denied response is rendered by the shared message dialog. The opener passes feedback as text. Focus and Escape are graded once on the shared component. Screen appraisal based on DOM or source inspection without a browser walkthrough.
  Evidence: `ui/admin.js:25-36`, `ui/modal.js:4-23`
  _Revised: p1 change severity_

### admin dialog / reminders-failed `dialog.admin.reminders-failed`
`ui/modal.js`

- **f-0106** · note · score 1 · confidence 0.49 · effort m · accessibility — Graded dialog.admin.reminders-failed
  This reminders failed response is rendered by the shared message dialog. The opener passes feedback as text. Focus and Escape are graded once on the shared component. Screen appraisal based on DOM or source inspection without a browser walkthrough.
  Evidence: `ui/admin.js:25-36`, `ui/modal.js:4-23`
  _Revised: p1 change severity_

### admin dialog / reminders-sent `dialog.admin.reminders-sent`
`ui/modal.js`

- **f-0104** · note · score 1 · confidence 0.49 · effort m · accessibility — Graded dialog.admin.reminders-sent
  This reminders sent response is rendered by the shared message dialog. The opener passes feedback as text. Focus and Escape are graded once on the shared component. Screen appraisal based on DOM or source inspection without a browser walkthrough.
  Evidence: `ui/admin.js:25-36`, `ui/modal.js:4-23`
  _Revised: p1 change severity_

### book dialog / hold-denied `dialog.book.hold-denied`
`ui/modal.js`

- **f-0091** · note · score 1 · confidence 0.49 · effort m · accessibility — Graded dialog.book.hold-denied
  This hold denied response is rendered by the shared message dialog. The opener passes feedback as text. Focus and Escape are graded once on the shared component. Screen appraisal based on DOM or source inspection without a browser walkthrough.
  Evidence: `ui/book.js:22-29`, `ui/modal.js:4-23`
  _Revised: p1 change severity_

### book dialog / hold-placed `dialog.book.hold-placed`
`ui/modal.js`

- **f-0090** · note · score 1 · confidence 0.49 · effort m · accessibility — Graded dialog.book.hold-placed
  This hold placed response is rendered by the shared message dialog. The opener passes feedback as text. Focus and Escape are graded once on the shared component. Screen appraisal based on DOM or source inspection without a browser walkthrough.
  Evidence: `ui/book.js:22-29`, `ui/modal.js:4-23`
  _Revised: p1 change severity_

### book dialog / hold-rejected `dialog.book.hold-rejected`
`ui/modal.js`

- **f-0092** · note · score 1 · confidence 0.49 · effort m · accessibility — Graded dialog.book.hold-rejected
  This hold rejected response is rendered by the shared message dialog. The opener passes feedback as text. Focus and Escape are graded once on the shared component. Screen appraisal based on DOM or source inspection without a browser walkthrough.
  Evidence: `ui/book.js:22-29`, `ui/modal.js:4-23`
  _Revised: p1 change severity_

### events dialog / registered `dialog.events.registered`
`ui/modal.js`

- **f-0098** · note · score 1 · confidence 0.49 · effort m · accessibility — Graded dialog.events.registered
  This registered response is rendered by the shared message dialog. The opener passes feedback as text. Focus and Escape are graded once on the shared component. Screen appraisal based on DOM or source inspection without a browser walkthrough.
  Evidence: `ui/events.js:22-28`, `ui/modal.js:4-23`
  _Revised: p1 change severity_

### events dialog / registration-denied `dialog.events.registration-denied`
`ui/modal.js`

- **f-0099** · note · score 1 · confidence 0.49 · effort m · accessibility — Graded dialog.events.registration-denied
  This registration denied response is rendered by the shared message dialog. The opener passes feedback as text. Focus and Escape are graded once on the shared component. Screen appraisal based on DOM or source inspection without a browser walkthrough.
  Evidence: `ui/events.js:22-28`, `ui/modal.js:4-23`
  _Revised: p1 change severity_

### events dialog / registration-rejected `dialog.events.registration-rejected`
`ui/modal.js`

- **f-0100** · note · score 1 · confidence 0.49 · effort m · accessibility — Graded dialog.events.registration-rejected
  This registration rejected response is rendered by the shared message dialog. The opener passes feedback as text. Focus and Escape are graded once on the shared component. Screen appraisal based on DOM or source inspection without a browser walkthrough.
  Evidence: `ui/events.js:22-28`, `ui/modal.js:4-23`
  _Revised: p1 change severity_

### package.json `file.package.json`
`package.json`

- **f-0059** · note · score 3 · confidence 0.95 · effort m · correctness — Graded file.package.json
  The package declares ES modules and starts the same Node entry point as the README.
  Evidence: `package.json:5`
  _Revised: p1 change severity_

### README.md `file.readme.md`
`README.md`

- **f-0057** · note · score 3 · confidence 0.95 · effort m · correctness — Graded file.readme.md
  The description identifies the two app components. The documented start instructions are covered by the startup finding.
  Evidence: `README.md:6`
  _Revised: p1 change severity_

### server/config.js `file.server.config.js`
`server/config.js`

- **f-0033** · note · score 3 · confidence 0.95 · effort m · correctness — Graded file.server.config.js
  Loan length, renewal maximum, fine rate and cap, reminder lead, limit, and size defaults match the specified constants.
  Evidence: `server/config.js:4`
  _Revised: p1 change severity_

### server/middleware/errors.js `file.server.middleware.errors.js`
`server/middleware/errors.js`

- **f-0034** · note · score 3 · confidence 0.95 · effort m · correctness — Graded file.server.middleware.errors.js
  Known client errors retain their messages. Unexpected failures become a generic 500 with a server log.
  Evidence: `server/middleware/errors.js:6`
  _Revised: p1 change severity_

### server/routes/admin.js `file.server.routes.admin.js`
`server/routes/admin.js`

- **f-0035** · note · score 3 · confidence 0.95 · effort m · correctness — Graded file.server.routes.admin.js
  Handlers delegate catalogue and reminders operations and exclude returned loans from the overdue report.
  Evidence: `server/routes/admin.js:6`
  _Revised: p1 change severity_

### server/routes/health.js `file.server.routes.health.js`
`server/routes/health.js`

- **f-0036** · note · score 3 · confidence 0.95 · effort m · correctness — Graded file.server.routes.health.js
  Health reports uptime from module start and a successful status.
  Evidence: `server/routes/health.js:4`
  _Revised: p1 change severity_

### server/routes/members.js `file.server.routes.members.js`
`server/routes/members.js`

- **f-0037** · note · score 3 · confidence 0.95 · effort m · correctness — Graded file.server.routes.members.js
  Member profile responses exclude staff notes and updates target the authenticated member.
  Evidence: `server/routes/members.js:5`
  _Revised: p1 change severity_

### server/services/catalog-import.js `file.server.services.catalog-import.js`
`server/services/catalog-import.js`

- **f-0038** · note · score 3 · confidence 0.95 · effort m · correctness — Graded file.server.services.catalog-import.js
  The importer delegates checksum, normalizes stored ISBN separators and makes a slug. Validation errors are graded at the checksum or input boundary.
  Evidence: `server/services/catalog-import.js:6`
  _Revised: p1 change severity_

### server/util/dates.js `file.server.util.dates.js`
`server/util/dates.js`

- **f-0039** · note · score 3 · confidence 0.95 · effort m · correctness — Graded file.server.util.dates.js
  Loan duration uses fixed UTC milliseconds and reminders normalize dates consistently.
  Evidence: `server/util/dates.js:4`
  _Revised: p1 change severity_

### server/util/ids.js `file.server.util.ids.js`
`server/util/ids.js`

- **f-0040** · note · score 3 · confidence 0.95 · effort m · correctness — Graded file.server.util.ids.js
  Identifiers use prefixed UUID-derived values and match the caller’s Map-key representation.
  Evidence: `server/util/ids.js:4`
  _Revised: p1 change severity_

### server/util/log.js `file.server.util.log.js`
`server/util/log.js`

- **f-0041** · note · score 3 · confidence 0.95 · effort m · correctness — Graded file.server.util.log.js
  Structured log entries follow configured severity and direct errors to stderr.
  Evidence: `server/util/log.js:5`
  _Revised: p1 change severity_

### server/util/money.js `file.server.util.money.js`
`server/util/money.js`

- **f-0042** · note · score 3 · confidence 0.95 · effort m · correctness — Graded file.server.util.money.js
  The standalone helper formats cents as USD and has no application caller.
  Evidence: `server/util/money.js:4`
  _Revised: p1 change severity_

### server/util/strings.js `file.server.util.strings.js`
`server/util/strings.js`

- **f-0043** · note · score 3 · confidence 0.95 · effort m · correctness — Graded file.server.util.strings.js
  Catalogue slug generation normalizes and trims separators. The standalone truncate helper has no caller.
  Evidence: `server/util/strings.js:2`
  _Revised: p1 change severity_

### SPEC.md `file.spec.md`
`SPEC.md`

- **f-0058** · note · score 3 · confidence 0.95 · effort m · correctness — Graded file.spec.md
  All 20 requirements were traced to code or a recorded integration gap.
  Evidence: `SPEC.md:4`
  _Revised: p1 change severity_

### ui/account.html `file.ui.account.html`
`ui/account.html`

- **f-0044** · note · score 3 · confidence 0.95 · effort m · correctness — Graded file.ui.account.html
  Account uses an explicit name label and a native Save action. The list states and generated loan rows are graded separately.
  Evidence: `ui/account.html:13`
  _Revised: p1 change severity_

### ui/account.js `file.ui.account.js`
`ui/account.js`

- **f-0045** · note · score 3 · confidence 0.95 · effort m · correctness — Graded file.ui.account.js
  Loan rows are generated using text nodes and real Renew buttons. Error handling, overdue copy and profile initialization are graded separately.
  Evidence: `ui/account.js:19`
  _Revised: p1 change severity_

### ui/admin.html `file.ui.admin.html`
`ui/admin.html`

- **f-0046** · note · score 3 · confidence 0.95 · effort m · correctness — Graded file.ui.admin.html
  The add-book form uses explicit labels and native controls. Table headers are graded on the report state.
  Evidence: `ui/admin.html:20`
  _Revised: p1 change severity_

### ui/admin.js `file.ui.admin.js`
`ui/admin.js`

- **f-0047** · note · score 3 · confidence 0.95 · effort m · correctness — Graded file.ui.admin.js
  Staff submissions parse API feedback and display it as text. Initial report failures and dialog behavior are graded separately.
  Evidence: `ui/admin.js:25`
  _Revised: p1 change severity_

### ui/book.html `file.ui.book.html`
`ui/book.html`

- **f-0048** · note · score 3 · confidence 0.95 · effort m · correctness — Graded file.ui.book.html
  The detail page contains dedicated title, author, and availability elements. The hold control is graded on the populated state.
  Evidence: `ui/book.html:13`
  _Revised: p1 change severity_

### ui/book.js `file.ui.book.js`
`ui/book.js`

- **f-0049** · note · score 3 · confidence 0.95 · effort m · correctness — Graded file.ui.book.js
  Book detail loads by URL ID and writes text without injecting markup. Error-state and control defects are graded separately.
  Evidence: `ui/book.js:9`
  _Revised: p1 change severity_

### ui/components/footer.js `file.ui.components.footer.js`
`ui/components/footer.js`

- **f-0050** · note · score 3 · confidence 0.95 · effort m · correctness — Graded file.ui.components.footer.js
  The footer uses a semantic element and text content. Its branch-hours link gap is graded on Home.
  Evidence: `ui/components/footer.js:2`
  _Revised: p1 change severity_

### ui/events.html `file.ui.events.html`
`ui/events.html`

- **f-0052** · note · score 3 · confidence 0.95 · effort m · correctness — Graded file.ui.events.html
  The heading and list establish event content. Populated, empty, and failure states are graded separately.
  Evidence: `ui/events.html:13`
  _Revised: p1 change severity_

### ui/events.js `file.ui.events.js`
`ui/events.js`

- **f-0053** · note · score 3 · confidence 0.95 · effort m · correctness — Graded file.ui.events.js
  Event rows use plain text, headings and native registration buttons. Request feedback and duplicate registration are graded separately.
  Evidence: `ui/events.js:13`
  _Revised: p1 change severity_

### ui/index.html `file.ui.index.html`
`ui/index.html`

- **f-0054** · note · score 3 · confidence 0.95 · effort m · correctness — Graded file.ui.index.html
  Home has a named main area, skip link, and links to search, loans and events. Branch hours are graded on the corresponding destination gap.
  Evidence: `ui/index.html:13`
  _Revised: p1 change severity_

### ui/search.html `file.ui.search.html`
`ui/search.html`

- **f-0055** · note · score 3 · confidence 0.95 · effort m · correctness — Graded file.ui.search.html
  The page has distinct search and pagination landmarks. Labels, status region and pager are graded on their visible states.
  Evidence: `ui/search.html:13`
  _Revised: p1 change severity_

### ui/search.js `file.ui.search.js`
`ui/search.js`

- **f-0056** · note · score 3 · confidence 0.95 · effort m · correctness — Graded file.ui.search.js
  Form submission encodes queries and book links encode IDs. State coordination and failure behavior are graded separately.
  Evidence: `ui/search.js:11`
  _Revised: p1 change severity_

### account / empty `screen.account.empty`
`ui/account.js`

- **f-0073** · note · score 2 · confidence 0.49 · effort m · empty-states — Graded screen.account.empty
  An empty successful response leaves the loans area empty. This shares the list feedback finding. Screen appraisal based on DOM or source inspection without a browser walkthrough.
  Evidence: `ui/account.js:1-47`
  _Revised: p1 change severity_

### account / http-error `screen.account.http-error`
`ui/account.js`

- **f-0074** · note · score 1 · confidence 0.49 · effort m · error-states — Graded screen.account.http-error
  An API failure response leaves loan contents unavailable. This shares the request failure finding. Screen appraisal based on DOM or source inspection without a browser walkthrough.
  Evidence: `ui/account.js:1-47`
  _Revised: p1 change severity_

### account / loading `screen.account.loading`
`ui/account.js`

- **f-0070** · note · score 2 · confidence 0.49 · effort m · loading-states — Graded screen.account.loading
  The loans area is empty while awaiting a response and profile controls are visible. This shares the list feedback finding. Screen appraisal based on DOM or source inspection without a browser walkthrough.
  Evidence: `ui/account.js:1-47`
  _Revised: p1 change severity_

### account / mixed `screen.account.mixed`
`ui/account.js`

- **f-0072** · note · score 3 · confidence 0.49 · effort m · accessibility — Graded screen.account.mixed
  Each loan independently takes the active or overdue styling and keeps its own action; contrast and explicit status are graded at their owning paths. Screen appraisal based on DOM or source inspection without a browser walkthrough.
  Evidence: `ui/account.js:1-47`
  _Revised: p1 change severity_

### account / network-error `screen.account.network-error`
`ui/account.js`

- **f-0075** · note · score 1 · confidence 0.49 · effort m · error-states — Graded screen.account.network-error
  A request rejection escapes without messaging. This shares the request failure finding. Screen appraisal based on DOM or source inspection without a browser walkthrough.
  Evidence: `ui/account.js:1-47`
  _Revised: p1 change severity_

### account / renewal-pending `screen.account.renewal-pending`
`ui/account.js`

- **f-0076** · note · score 2 · confidence 0.49 · effort m · loading-states — Graded screen.account.renewal-pending
  Activation posts the individual loan ID then reloads the list after a response. Transport and dialog issues are graded at their shared paths. Screen appraisal based on DOM or source inspection without a browser walkthrough.
  Evidence: `ui/account.js:1-47`
  _Revised: p1 change severity_

### admin / add-pending `screen.admin.add-pending`
`ui/admin.js`

- **f-0088** · note · score 2 · confidence 0.49 · effort m · loading-states — Graded screen.admin.add-pending
  The form posts title, author and ISBN as JSON. Confirmation and request failure are graded at their shared paths. Screen appraisal based on DOM or source inspection without a browser walkthrough.
  Evidence: `ui/admin.js:1-40`
  _Revised: p1 change severity_

### admin / empty `screen.admin.empty`
`ui/admin.js`

- **f-0083** · note · score 2 · confidence 0.49 · effort m · empty-states — Graded screen.admin.empty
  The headings remain with no body rows or message on a successful empty response. This shares the list feedback finding. Screen appraisal based on DOM or source inspection without a browser walkthrough.
  Evidence: `ui/admin.js:1-40`
  _Revised: p1 change severity_

### admin / forbidden `screen.admin.forbidden`
`ui/admin.js`

- **f-0085** · note · score 1 · confidence 0.49 · effort m · error-states — Graded screen.admin.forbidden
  Staff report 403 leaves the visible controls and empty table in place. This shares the request failure finding. Screen appraisal based on DOM or source inspection without a browser walkthrough.
  Evidence: `ui/admin.js:1-40`
  _Revised: p1 change severity_

### admin / http-error `screen.admin.http-error`
`ui/admin.js`

- **f-0086** · note · score 1 · confidence 0.49 · effort m · error-states — Graded screen.admin.http-error
  A 429 or 500 JSON response leaves an undefined collection. This shares the request failure finding. Screen appraisal based on DOM or source inspection without a browser walkthrough.
  Evidence: `ui/admin.js:1-40`
  _Revised: p1 change severity_

### admin / loading `screen.admin.loading`
`ui/admin.js`

- **f-0082** · note · score 2 · confidence 0.49 · effort m · loading-states — Graded screen.admin.loading
  Only the static table headings show before data arrives. This shares the list feedback finding. Screen appraisal based on DOM or source inspection without a browser walkthrough.
  Evidence: `ui/admin.js:1-40`
  _Revised: p1 change severity_

### admin / network-error `screen.admin.network-error`
`ui/admin.js`

- **f-0087** · note · score 1 · confidence 0.49 · effort m · error-states — Graded screen.admin.network-error
  A rejected request has no visible result. This shares the request failure finding. Screen appraisal based on DOM or source inspection without a browser walkthrough.
  Evidence: `ui/admin.js:1-40`
  _Revised: p1 change severity_

### admin / reminders-pending `screen.admin.reminders-pending`
`ui/admin.js`

- **f-0089** · note · score 2 · confidence 0.49 · effort m · loading-states — Graded screen.admin.reminders-pending
  The button posts the job request. Delivery, reported count, and response handling are graded at their owning paths. Screen appraisal based on DOM or source inspection without a browser walkthrough.
  Evidence: `ui/admin.js:1-40`
  _Revised: p1 change severity_

### admin / signed-out `screen.admin.signed-out`
`ui/admin.js`

- **f-0084** · note · score 1 · confidence 0.49 · effort m · error-states — Graded screen.admin.signed-out
  Staff report 401 leaves the table body empty. This shares the request failure finding. Screen appraisal based on DOM or source inspection without a browser walkthrough.
  Evidence: `ui/admin.js:1-40`
  _Revised: p1 change severity_

### book / hold-pending `screen.book.hold-pending`
`ui/book.js`

- **f-0069** · note · score 2 · confidence 0.49 · effort m · loading-states — Graded screen.book.hold-pending
  The click waits for a server reply. Transport failure and confirmation focus are graded at their shared paths. Screen appraisal based on DOM or source inspection without a browser walkthrough.
  Evidence: `ui/book.js:1-34`
  _Revised: p1 change severity_

### book / loading `screen.book.loading`
`ui/book.js`

- **f-0065** · note · score 2 · confidence 0.49 · effort m · loading-states — Graded screen.book.loading
  Title, author and availability start blank while the hold control is already present. The hold control gating is graded on the failed-load state. Screen appraisal based on DOM or source inspection without a browser walkthrough.
  Evidence: `ui/book.js:1-34`
  _Revised: p1 change severity_

### book / network-error `screen.book.network-error`
`ui/book.js`

- **f-0068** · note · score 1 · confidence 0.49 · effort m · error-states — Graded screen.book.network-error
  No handler replaces the blank book content on a rejected fetch. This shares the request failure finding. Screen appraisal based on DOM or source inspection without a browser walkthrough.
  Evidence: `ui/book.js:1-34`
  _Revised: p1 change severity_

### book / not-found `screen.book.not-found`
`ui/book.js`

- **f-0067** · note · score 2 · confidence 0.49 · effort m · accessibility — Graded screen.book.not-found
  A 404 renders a clear title but preserves the hold action. This shares the book failure finding. Screen appraisal based on DOM or source inspection without a browser walkthrough.
  Evidence: `ui/book.js:1-34`
  _Revised: p1 change severity_

### book / unavailable `screen.book.unavailable`
`ui/book.js`

- **f-0066** · note · score 3 · confidence 0.49 · effort m · accessibility — Graded screen.book.unavailable
  A successful response can show zero copies available and supply the hold affordance. It shares the book detail’s hold control. Screen appraisal based on DOM or source inspection without a browser walkthrough.
  Evidence: `ui/book.js:1-34`
  _Revised: p1 change severity_

### events / http-error `screen.events.http-error`
`ui/events.js`

- **f-0079** · note · score 1 · confidence 0.49 · effort m · error-states — Graded screen.events.http-error
  An API error response lacks events and fails at map. This shares the request failure finding. Screen appraisal based on DOM or source inspection without a browser walkthrough.
  Evidence: `ui/events.js:1-37`
  _Revised: p1 change severity_

### events / loading `screen.events.loading`
`ui/events.js`

- **f-0077** · note · score 2 · confidence 0.49 · effort m · loading-states — Graded screen.events.loading
  The empty list is shown until the fetch resolves. This shares the list feedback finding. Screen appraisal based on DOM or source inspection without a browser walkthrough.
  Evidence: `ui/events.js:1-37`
  _Revised: p1 change severity_

### events / network-error `screen.events.network-error`
`ui/events.js`

- **f-0080** · note · score 1 · confidence 0.49 · effort m · error-states — Graded screen.events.network-error
  A network failure leaves an empty events region. This shares the request failure finding. Screen appraisal based on DOM or source inspection without a browser walkthrough.
  Evidence: `ui/events.js:1-37`
  _Revised: p1 change severity_

### events / registration-pending `screen.events.registration-pending`
`ui/events.js`

- **f-0081** · note · score 2 · confidence 0.49 · effort m · loading-states — Graded screen.events.registration-pending
  The clicked button posts the event ID. Repeat submission and transport problems are graded at their owning paths. Screen appraisal based on DOM or source inspection without a browser walkthrough.
  Evidence: `ui/events.js:1-37`
  _Revised: p1 change severity_

### events / upcoming `screen.events.upcoming`
`ui/events.js`

- **f-0078** · note · score 3 · confidence 0.49 · effort m · accessibility — Graded screen.events.upcoming
  A populated list displays the title, localized time and action for each event. Order and repeat registrations are graded on the server. Screen appraisal based on DOM or source inspection without a browser walkthrough.
  Evidence: `ui/events.js:1-37`
  _Revised: p1 change severity_

### home / base `screen.home.base`
`ui/index.html`

- **f-0060** · note · score 3 · confidence 0.49 · effort m · accessibility — Graded screen.home.base
  The static page has a clear title and native links. No async data, permission gate, or variant exists. Screen appraisal based on DOM or source inspection without a browser walkthrough.
  Evidence: `ui/index.html:1-31`
  _Revised: p1 change severity_

### search / http-error `screen.search.http-error`
`ui/search.js`

- **f-0063** · note · score 1 · confidence 0.49 · effort m · error-states — Graded screen.search.http-error
  An error-shaped JSON body reaches items.map. This shares the request failure finding. Screen appraisal based on DOM or source inspection without a browser walkthrough.
  Evidence: `ui/search.js:1-43`
  _Revised: p1 change severity_

### search / network-error `screen.search.network-error`
`ui/search.js`

- **f-0064** · note · score 1 · confidence 0.49 · effort m · error-states — Graded screen.search.network-error
  A rejected search fetch leaves the prior state. This shares the request failure finding. Screen appraisal based on DOM or source inspection without a browser walkthrough.
  Evidence: `ui/search.js:1-43`
  _Revised: p1 change severity_

### search / no-results `screen.search.no-results`
`ui/search.js`

- **f-0061** · note · score 3 · confidence 0.49 · effort m · empty-states — Graded screen.search.no-results
  A successful zero-result response says “0 books found”, clears the list, and disables both pager bounds at page 1. Screen appraisal based on DOM or source inspection without a browser walkthrough.
  Evidence: `ui/search.js:1-43`
  _Revised: p1 change severity_

### search / searching `screen.search.searching`
`ui/search.js`

- **f-0062** · note · score 3 · confidence 0.49 · effort m · accessibility — Graded screen.search.searching
  While waiting, the script leaves the old result region in place with no new status. Pager coordination is graded on the paging state. Screen appraisal based on DOM or source inspection without a browser walkthrough.
  Evidence: `ui/search.js:1-43`
  _Revised: p1 change severity_

## Retracted

Nothing was retracted.

## Deliberation

### Pass 1

- **skeptic** (confidence 0.97) — Dispatching the shipped HTTP callback with in-memory records confirmed the pagination, renewal, fine, hold, capacity and reporting failures. A correct ISBN that happened to satisfy both parity assignments was an invalid control, so I checked a second prefix and independently calculated the two check digits. NOT DONE. The rolling rate-limit interpretation and repeat-action timing still need focused review.
- **builder** (confidence 0.97) — The ISBN entry can give a pair of concrete acceptance and rejection cases, and the return-flow recommendation needs the first-come rule at the point where a copy changes state. I rechecked the service caller links so the suggested changes target the actual route paths. NOT DONE. Recheck the returned-loan and action-pending states before handoff.
- **dreamer** (confidence 0.96) — The route inventory, footer, and startup callback expose a missing setup path as well as individual feature defects. An ordinary start cannot reach the interface, and supplying the pages separately still leaves branch navigation and authentication without a working path. NOT DONE. Recheck user-visible boundaries with data and varied response order after the initial inventory.
- **empath** (confidence 0.99) — The bootstrap failures prevent almost every member or staff task, while the silent response failures strand witnesses who reach the interface. I reviewed the ledger’s generated grade entries and their evidence. Treat their default priority assignments as coverage notes because the underlying defects each have an actionable entry. NOT DONE.

Resolution: 2 edit, 74 change (plus 106 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.99) — A direct clock-controlled check admitted 61 requests within a rolling minute even though the first fixed window rejected its 61st request. Fine boundaries at zero, one and 40 days retain the required rate and cap. NOT DONE. The evidence supports those issues without expanding them into claims about ordinary guard behavior.
- **builder** (confidence 0.99) — A returned overdue record accepted renewal in a direct call. The same eligibility fix should require an open loan as well as a future due date. The result-count status also needs page-specific feedback because paging can change the visible titles without changing the hit total. NOT DONE.
- **dreamer** (confidence 0.94) — Navigation exposes a second dead end for staff: the shared menu has no path to the existing staff page. On a different workflow, an already opened event list can stay on screen after an event starts and still produce a successful registration request. NOT DONE. Verify these states independently of startup and the empty-data problems.
- **empath** (confidence 0.96) — The staff overdue table and member loan page can show different dates for the same loan around UTC midnight. That discrepancy matters when a patron questions a return charge, and the always-enabled Renew action misleads patrons when the one renewal has already been used. NOT DONE. Rank the kiosk and staff-side issues by the affected action instead of the underlying code size.

Resolution: 4 add, 5 edit, 1 unit-add.

### Pass 3

- **skeptic** (confidence 0.98) — I rechecked API dispatch and the HTML entry inventory. Missing UI serving, session provisioning, and catalogue provisioning survive as separate prerequisites. The stale event case demonstrates an out-of-date upcoming list, but the spec does not set a cutoff for registering for an ongoing event. NOT DONE until the wording reflects that boundary.
- **builder** (confidence 0.97) — The remaining recommendations can be verified at the failing boundary. The hold counter changes in the availability predicate, while queue fulfillment must change in the return and checkout flow. Frame the event fix around keeping the visible upcoming list current and matching the registration rule the service chooses. NOT DONE.
- **dreamer** (confidence 0.97) — The account form shows a concrete normalization gap: the update route rejects an empty name yet accepts spaces and persists an empty name. Across the app, pages expose controls and headings before the record or permission state has been established. NOT DONE. The profile case needs its own grade because prefilling the existing name would still leave this save behavior.
- **empath** (confidence 0.96) — I compared the consequences of blank pages, a bad lookup status, and permanently inaccessible controls. Account and staff failures warrant visible guidance, and the event-when-started finding warrants a smaller priority because a user must leave the list open across the start time and the allowed registration period is unspecified. NOT DONE.

Resolution: 1 add, 1 edit, 1 change.

### Pass 4

- **skeptic** (confidence 0.99) — I matched the complete 43-file application listing to the inventory and resolved every open issue’s line anchors. The empty-name finding and split-character finding have independent failures: the first accepts spaces as a name and the second corrupts a valid nonempty string. DONE on scope and proof.
- **builder** (confidence 0.99) — The request body parser can preserve the bytes until it has a complete UTF-8 sequence. The existing empty body and malformed JSON branches can retain their intended contracts while valid input round-trips across arbitrary chunk boundaries. DONE on the intended repair and verification case.
- **dreamer** (confidence 0.99) — Reading request bodies in changes of chunk size exposed a new data-integrity issue. The same valid UTF-8 profile request succeeded twice, but a split at the accented character stored replacement characters rather than the member’s name. NOT DONE until valid transport chunking is represented in the ledger.
- **empath** (confidence 0.98) — The corrupted display name looks like a successful save until the patron sees staff-facing data. It also affects valid catalogue input in the same shared parser. The error carries more consequence than the separate profile prefill gap, but remains recoverable with a corrected save. DONE on priority.

Resolution: 1 add.

### Pass 5

- **skeptic** (confidence 0.99) — Staff, member, and no-session controls confirmed the authorization behavior. A normal ISBN, an altered check digit, a missing book, shelf and hold-shelf copies all produced the outcomes described in the ledger. I found no reason to retract one of the distinct defects or broaden it to the working controls. DONE.
- **builder** (confidence 0.99) — I checked the exact-day fine and $10 cap, filtered filled holds, and inspected the route consuming each service result. The recommendations isolate the off-by-one, rounding, sort and eligibility decisions while preserving the working guardrails. DONE.
- **dreamer** (confidence 0.98) — I replayed the UI modules with reversed search replies, an empty event list, a denied account load, a denied staff load and a rate-limited book lookup. These states all follow the current ledger. Their common user effect is that the static page looks ready before its data and actions are ready. DONE.
- **empath** (confidence 0.98) — I compared the placeholders, renewal action, status copy and modal with the explicit acceptance criteria. An inaccessible action and color-only status affect the ability to complete a loan task, while the orphan staff link and stale events remain narrower and recoverable. DONE.

Resolution: no deltas.

### Pass 6

- **skeptic** (confidence 0.99) — I checked all 43 original app files against inventory and all ledger anchors against their files. The positive tests for the 14-day checkout and the staff-only guards still pass, while branch weekdays, future-event order, and renewal branching fail in the recorded ways. DONE.
- **builder** (confidence 0.99) — I traced the final UTF-8 entry from the shared body reader to a data update and rechecked the reminder report against the one qualifying logged reminder. The two reminder recommendations address different boundaries, scheduling and delivery on one side and completion accounting on the other. Each is independently testable. DONE.
- **dreamer** (confidence 0.99) — I compared all 20 specification clauses with the reachable branches and the last ledger revisions. The cross-screen pattern holds: most pages render their controls immediately, while their scripts assume data and authorization will be available. Empty loads, denied loads, and stale actions are covered by separate observed symptoms in the existing findings. DONE.
- **empath** (confidence 0.98) — I walked the patron and staff loops again in code. Session and UI startup obstruct the whole task, keyboard and color failures exclude users who reach it, and clock or calendar disagreements affect people reconciling a loan. The priorities match the difference in reach and recoverability. DONE.

Resolution: no deltas.

## Ledger

196 deltas across 6 passes: 112 add, 8 edit, 75 change, 1 unit-add.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 106 add, 2 edit, 74 change | builder, empath |
| 2 | 4 add, 5 edit, 1 unit-add | builder, dreamer |
| 3 | 1 add, 1 edit, 1 change | builder, dreamer, empath |
| 4 | 1 add | dreamer |
| 5 | no deltas | — |
| 6 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
