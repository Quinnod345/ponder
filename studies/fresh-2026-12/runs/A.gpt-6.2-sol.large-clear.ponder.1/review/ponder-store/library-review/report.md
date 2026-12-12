# Ponder — Greenfield Library server and UI against SPEC.md

`library-review` · lens **library** · status **converged** · 4 passes of a 6-pass budget · generated 2026-12-11T20:26:44.009Z

| | |
|---|---|
| Subject | Greenfield Library server and UI against SPEC.md |
| Lens | library — unit = review-unit, 7 dimensions |
| Project | `$WS` |
| Passes | 4 run · min 3 · max 6 |
| Coverage | 1.00 — 94 of 94 review-units graded |
| Findings | 100 total · 100 open · 0 resolved · 0 deferred · 0 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.00 | 0.02 | 0.00 | 0.02 | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 3 | 1.00 | 0.00 | 0.00 | 0.00 | 0.01 | 1 | 0.00 | 4 | stop (converged) | continue |
| 4 | 1.00 | 0.00 | 0.00 | 0.00 | 0.00 | 2 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

- **Pass 3** — advice `stop` (converged), decided `continue`.
  > Pass 2 corrected two evidence anchors. One more fully quiet pass will confirm that the final set stands without further edits.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.45 | — | — | The initial sweep will find mismatches at API boundaries and missing or misleading UI states. |
| 2 | 0.04 | 0.02 | 0.02 | The contract failures will hold, with possible changes to boundary-case wording or priority after rechecking callers. |
| 3 | 0.01 | 0.00 | 0.01 | Boundary tests will confirm the timing and UI failure findings without opening a new issue. |
| 4 | 0.00 | 0.00 | 0.00 | A final requirement and evidence cross-check will leave the issue set unchanged. |

## Coverage

94 review-units enumerated, 94 graded.

## Findings

### server/app.js `file.server.app.js`
`server/app.js`

- **f-0001** · must · score 1 · confidence 0.99 · effort m · correctness — The documented app URL returns JSON 404
  The startup command launches only the JSON API. The request handler sends a JSON 404 for the home page, all other HTML entries, scripts, and stylesheets. The documented URL cannot open the library UI.
  Evidence: `README.md:10`, `server/app.js:18-35`, `server/app.js:68-91`
  Do: Serve the UI entry pages and their assets on the API origin, including index.html at /.
  _Revised: p2 edit evidence_

- **f-0003** · must · score 1 · confidence 0.99 · effort s · error-handling — URL parsing can reject the HTTP callback and stop the process
  The incoming target is parsed before the try block. Node's HTTP parser can pass an absolute-form target that the URL constructor rejects. The async request listener has no rejection handler, so the exception can terminate Node under its default unhandled-rejection behavior.
  Evidence: `server/app.js:56-65`, `server/app.js:81-93`
  Do: Catch target parsing failures at the request boundary and return 400.

- **f-0005** · must · score 1 · confidence 0.99 · effort s · boundary-conditions — Request bytes split across chunks corrupt non-ASCII text
  Appending each Buffer to a string decodes it independently. Splitting the UTF-8 bytes for é across chunks turns Café into Caf�� in a successful profile update. The same reader handles catalogue and other mutations.
  Evidence: `server/app.js:50-54`, `server/app.js:73`, `server/routes/members.js:15-18`
  Do: Decode the entire body as UTF-8 after concatenation, or use a streaming UTF-8 decoder.

- **f-0004** · should · score 2 · confidence 0.99 · effort m · error-handling — Malformed API inputs become internal errors
  Invalid JSON and malformed path encoding throw inside the generic error boundary and become 500s. Parsed JSON null reaches checkout or hold handlers and throws on field access. Book import also checks coerced ISBN text and then invokes string methods on unvalidated input types.
  Evidence: `server/app.js:38-53`, `server/app.js:68-83`, `server/middleware/errors.js:6-11`, `server/routes/loans.js:7-9`, `server/routes/holds.js:4-6`, `server/services/catalog-import.js:6-16`, `server/util/validate.js:8-20`
  Do: Validate target segments, JSON shape, and field types at their boundaries and return specific 400 responses.

### server/db.js `file.server.db.js`
`server/db.js`

- **f-0002** · must · score 1 · confidence 0.99 · effort l · correctness — A clean startup has no way to sign in or provision core records
  The in-memory collections start empty. Every protected operation resolves an existing session and member, but the route table and startup have no login, seed, or provisioning path. Even with the HTML served, members and staff cannot obtain a session, and copies, branches, and events cannot be populated through the app.
  Evidence: `server/db.js:5-15`, `server/app.js:18-35`, `server/app.js:87-93`, `server/middleware/auth.js:4-19`, `ui/account.js:7`
  Do: Provide a documented bootstrap path for staff, member sessions, and initial catalogue and branch data, with a sign-in flow for the UI.

### server/middleware/rate-limit.js `file.server.middleware.rate-limit.js`
`server/middleware/rate-limit.js`

- **f-0006** · must · score 1 · confidence 0.99 · effort m · boundary-conditions — The request counter can exceed 60 in a rolling minute
  The counter resets as a whole based on the age of its first request. The clock-controlled check admitted 119 requests within two milliseconds on either side of a reset, violating the 60-per-minute maximum when measured over a rolling minute.
  Evidence: `SPEC.md:20`, `server/middleware/rate-limit.js:4-21`
  Do: Enforce the limit over the preceding 60 seconds for each client.

### server/routes/books.js `file.server.routes.books.js`
`server/routes/books.js`

- **f-0008** · must · score 1 · confidence 0.99 · effort s · boundary-conditions — One-based pages skip the first batch of matches
  Page 1 starts at index size, so a one-match query can show a positive total and return zero items. The unexplained 10,000-page clamp also makes later pages unreachable with a sufficiently large result set and small page size.
  Evidence: `SPEC.md:6`, `server/routes/books.js:8-13`, `server/config.js:10-11`
  Do: Slice from (page - 1) * size and accept positive page numbers without an arbitrary upper bound.

### server/routes/branches.js `file.server.routes.branches.js`
`server/routes/branches.js`

- **f-0017** · must · score 1 · confidence 0.99 · effort s · correctness — Branch weekday names are shifted by one day
  The name array begins with Monday. A stored weekday value of 0 displays as Monday, and 6 displays as Sunday.
  Evidence: `SPEC.md:33`, `server/routes/branches.js:4-11`
  Do: Index a Sunday-first weekday array with the JavaScript weekday value.

### server/routes/events.js `file.server.routes.events.js`
`server/routes/events.js`

- **f-0018** · must · score 1 · confidence 0.99 · effort s · correctness — Upcoming events are ordered latest first
  The server filters future events and then compares timestamp strings in reverse order. The UI renders that order directly. String comparison would also misorder timestamps with different UTC offsets.
  Evidence: `SPEC.md:34`, `server/routes/events.js:4-8`, `ui/events.js:9-18`
  Do: Sort by parsed start instant in ascending order.

### server/routes/holds.js `file.server.routes.holds.js`
`server/routes/holds.js`

- **f-0012** · must · score 1 · confidence 0.99 · effort s · correctness — The hold queue puts newer requests first
  queueFor sorts creation timestamps in descending order. The newest member can see position 1 and staff see that same hold as next, even when another member waited longer.
  Evidence: `SPEC.md:15`, `server/routes/holds.js:4-22`
  Do: Sort waiting holds oldest first and retain insertion order for equal timestamps.

### server/routes/loans.js `file.server.routes.loans.js`
`server/routes/loans.js`

- **f-0010** · must · score 1 · confidence 0.99 · effort s · correctness — Renewal accepts overdue and returned loans while rejecting eligible loans
  The date check rejects a future due date and lets a due or overdue loan proceed. The ownership check also accepts a returned loan. The one-renewal guard is present, so even an improper renewal consumes the member's allowance.
  Evidence: `SPEC.md:11`, `server/routes/loans.js:23-38`, `server/routes/loans.js:41-46`
  Do: Require an open loan with a due instant strictly in the future and an unused renewal.

- **f-0013** · must · score 1 · confidence 0.99 · effort l · state-and-concurrency — Returning and checking out copies bypasses the hold queue
  Every return marks the copy shelf. Any member can then check out the copy regardless of waiting holds, and no route marks the winning hold filled. Correcting the sort alone would still leave waiting members unserved.
  Evidence: `SPEC.md:7`, `SPEC.md:15`, `server/routes/loans.js:7-20`, `server/routes/loans.js:41-48`, `server/routes/holds.js:7-22`
  Do: Reserve available copies for waiting holds in queue order and mark the matching hold filled when its member checks out the reserved copy.

### server/services/availability.js `file.server.services.availability.js`
`server/services/availability.js`

- **f-0009** · must · score 1 · confidence 0.99 · effort s · correctness — Availability includes copies set aside for holds
  The book detail count increments for hold-shelf copies, even though checkout requires the shelf state. A book with only a hold-shelf copy was reported as having one copy available.
  Evidence: `SPEC.md:7`, `server/services/availability.js:4-7`, `server/routes/books.js:16-22`, `server/routes/loans.js:7-9`
  Do: Count only shelf copies in general availability.

### server/services/fines.js `file.server.services.fines.js`
`server/services/fines.js`

- **f-0011** · must · score 1 · confidence 0.99 · effort s · boundary-conditions — Partial late days are charged as full days
  The calculator rounds up every positive overdue interval. A return one hour late costs 25 cents and a return one day plus one hour late costs 50 cents. The $10 cap still applies.
  Evidence: `SPEC.md:12`, `server/services/fines.js:5-9`, `server/routes/loans.js:44-46`
  Do: Round elapsed 24-hour intervals down before applying the daily rate and cap.

### server/services/notify.js `file.server.services.notify.js`
`server/services/notify.js`

- **f-0015** · must · score 1 · confidence 0.99 · effort m · state-and-concurrency — The reminder job returns before counting completed sends
  The async forEach callbacks increment sent after an await, while the function returns its snapshot immediately. A dated fixture produced an email log entry and a result of sent: 0. A rejection inside a detached callback also escapes the route's error boundary.
  Evidence: `SPEC.md:21`, `server/services/notify.js:12-21`, `server/routes/admin.js:16-17`
  Do: Await the individual delivery outcomes and count successful sends after they settle.

- **f-0016** · must · score 1 · confidence 0.99 · effort l · correctness — Due-date reminders have no delivery or automatic trigger
  The email function only writes a log entry. The only call path is the manual staff endpoint, and startup starts no reminder schedule. A loan reaching the two-day mark receives no email from this app.
  Evidence: `SPEC.md:21`, `server/services/notify.js:7-14`, `server/routes/admin.js:16-17`, `server/app.js:33-35`, `server/app.js:87-93`
  Do: Connect the reminder job to an email transport and run it on a schedule aligned to the two-day eligibility window.

### server/services/search.js `file.server.services.search.js`
`server/services/search.js`

- **f-0007** · must · score 1 · confidence 0.99 · effort s · correctness — Search misses mixed-case titles and authors
  The query is lowercased and compared against stored titles and authors as entered. Mixed Case and Author Name both failed to match their corresponding queries.
  Evidence: `SPEC.md:5`, `server/services/search.js:4-7`, `server/services/catalog-import.js:13-16`
  Do: Normalize the query and both searchable fields the same way before matching.

### server/util/validate.js `file.server.util.validate.js`
`server/util/validate.js`

- **f-0014** · must · score 1 · confidence 0.99 · effort s · correctness — ISBN-13 uses the wrong check-digit weights
  The validator uses weights 3, 1 on the first two digits. The staff route rejects valid ISBN 9780131103627 and accepts 9780131103629, which follows the reversed weighting.
  Evidence: `SPEC.md:19`, `server/util/validate.js:17-26`, `server/services/catalog-import.js:6-16`, `server/routes/admin.js:6-8`
  Do: Use weight 1 on zero-based even indexes and weight 3 on odd indexes.

### ui/admin.html `file.ui.admin.html`
`ui/admin.html`

- **f-0029** · must · score 1 · confidence 0.99 · effort xs · accessibility — The overdue report uses data cells as column headers
  Title, Member, and Due are td cells in the first row. The report has no column-header semantics for assistive technology.
  Evidence: `SPEC.md:30`, `ui/admin.html:15-19`
  Do: Put the headings in a thead row with th scope=col cells.

### ui/book.html `file.ui.book.html`
`ui/book.html`

- **f-0024** · must · score 1 · confidence 0.99 · effort xs · accessibility — Keyboard users cannot place a hold
  Place hold is a styled span with a click listener. It is excluded from the tab order and has no keyboard activation behavior.
  Evidence: `SPEC.md:26`, `ui/book.html:14-19`, `ui/book.js:22-33`
  Do: Use a native button for Place hold.

### ui/search.html `file.ui.search.html`
`ui/search.html`

- **f-0020** · must · score 1 · confidence 0.99 · effort xs · accessibility — The search input has no visible label
  Title or author appears only as placeholder text, which disappears on entry. The search input has no associated label.
  Evidence: `SPEC.md:24`, `ui/search.html:15-18`
  Do: Add a persistent label associated with the search field.

- **f-0021** · must · score 1 · confidence 0.99 · effort xs · accessibility — Search result counts are not announced
  The script replaces text in a plain paragraph with no live semantics. Screen readers receive no explicit result-count status update when search or paging changes the results.
  Evidence: `SPEC.md:25`, `ui/search.html:19-23`, `ui/search.js:11-27`
  Do: Use a live status element and update it on completed searches and page changes.

### ui/styles.css `file.ui.styles.css`
`ui/styles.css`

- **f-0027** · must · score 1 · confidence 0.99 · effort xs · accessibility — Current-loan text has 2.17:1 contrast
  Normal loan text uses #b0b0b0 on #fff at body-text size. Its contrast is 2.17:1 against the required 4.5:1.
  Evidence: `SPEC.md:28`, `ui/styles.css:2-15`, `ui/styles.css:63-70`
  Do: Use a current-loan text color that reaches 4.5:1 against the page background.

### account / overdue `screen.account.overdue`
`ui/account.js`

- **f-0028** · must · score 1 · confidence 0.99 · effort xs · accessibility — Overdue loan rows omit the word Overdue
  The due date comparison changes the CSS class only. The text uses the same title and due-date wording as a current loan, leaving color as the only explicit overdue indicator.
  Evidence: `SPEC.md:29`, `ui/account.js:19-26`, `ui/styles.css:63-70`
  Do: Include the word Overdue in the visible text of an overdue row.

### dialog / open `screen.dialog.open`
`ui/modal.js`

- **f-0026** · must · score 1 · confidence 0.99 · effort m · accessibility — Message dialogs leave keyboard focus behind and ignore Escape
  The shared modal appends a div with aria-modal and a click-only dismissal. It leaves focus on the opener, allows Tab to reach the background, and has no Escape handler. The dialog name is generic and the message is not associated as its description.
  Evidence: `SPEC.md:27`, `ui/modal.js:4-22`, `ui/styles.css:86-99`, `ui/account.js:18-31`
  Do: Use native modal dialog behavior, associate the message with the dialog, and restore focus to the invoking control or a stable fallback when that control is replaced.
  _Revised: p1 edit evidence, p1 edit recommendation_

### ui/account.js `file.ui.account.js`
`ui/account.js`

- **f-0036** · should · score 2 · confidence 0.99 · effort s · feedback — Loan deadlines are shown in inconsistent time zones and omit the cutoff time
  Account formats a UTC month and day while the staff report formats in the browser's time zone. A due instant just after UTC midnight can show as January 2 to the member and January 1 to staff in New York. Both omit the time that determines renewal and lateness.
  Evidence: `SPEC.md:11`, `SPEC.md:12`, `ui/account.js:9-12`, `ui/account.js:21-23`, `ui/admin.js:13-17`, `server/routes/loans.js:26-35`
  Do: Show the due date and time in a consistently labeled time zone on both pages.

### ui/components/header.js `file.ui.components.header.js`
`ui/components/header.js`

- **f-0033** · should · score 2 · confidence 0.99 · effort s · interaction — Staff have no in-app route to the staff page
  The Staff page is a standalone HTML entry. The home cards and shared navigation omit it, so even a staff user with a valid session would need to know its URL.
  Evidence: `ui/components/header.js:2-7`, `ui/index.html:16-20`, `ui/admin.html:13-15`
  Do: Give authenticated staff a navigation link to their tools.

### account / current `screen.account.current`
`ui/account.js`

- **f-0035** · should · score 2 · confidence 0.99 · effort s · interaction — The loans UI offers renewal after the allowance is used or the loan is overdue
  Every row receives an enabled Renew button without checking its overdue flag or renewal count. Members with an ineligible loan have to attempt the action to discover the restriction.
  Evidence: `SPEC.md:11`, `ui/account.js:19-34`, `server/routes/loans.js:23-33`
  Do: Show the renewal action only for eligible loans and explain when the allowance has been used or the deadline has passed.

### account / empty `screen.account.empty`
`ui/account.js`

- **f-0031** · should · score 2 · confidence 0.99 · effort m · feedback — Successful empty lists look the same as pending lists
  Loans, events, and staff overdue lists start blank and remain blank after a successful empty response. Search and book fetches also lack pending feedback. Users cannot tell whether the app is still loading or there is nothing to show.
  Evidence: `ui/account.html:14-15`, `ui/account.js:14-19`, `ui/events.html:14-15`, `ui/events.js:9-13`, `ui/admin.html:15-19`, `ui/admin.js:9-13`, `ui/search.js:11-15`, `ui/book.html:14-18`
  Do: Render a loading state while requests are pending and a specific empty message when a successful list has no rows.

### account / profile ready `screen.account.profile-ready`
`ui/account.js`

- **f-0034** · should · score 2 · confidence 0.99 · effort s · interaction — The display-name editor opens blank and accepts a blank saved name
  The form never loads the current display name. An empty string triggers a generic failure on Save, but a whitespace-only entry is trimmed and persists as an empty name while the dialog reports Saved.
  Evidence: `ui/account.html:16-20`, `ui/account.js:39-46`, `server/routes/members.js:11-18`, `server/util/validate.js:8-14`
  Do: Prefill the current name, validate the trimmed value, and explain the field error when the name is empty.

### book / missing `screen.book.missing`
`ui/book.js`

- **f-0025** · should · score 2 · confidence 0.99 · effort s · interaction — The hold action is available before a book is loaded and after a 404
  The hold control is rendered immediately and wired independently of the detail request. A missing book changes only the heading, so the page still offers an action that submits the missing ID.
  Evidence: `ui/book.html:14-19`, `ui/book.js:7-14`, `ui/book.js:22-33`
  Do: Enable or reveal the hold action only after a book has loaded successfully.

### branches / missing `screen.branches.missing`
`ui/components/footer.js`

- **f-0032** · should · score 1 · confidence 0.99 · effort m · interaction — The UI promises branch pages and hours that users cannot find
  The home page advertises three branches and the footer directs people to branch pages for opening hours. The navigation contains no branch entry, no branch page exists, and no UI module reads the branches endpoint.
  Evidence: `SPEC.md:33`, `ui/index.html:14-27`, `ui/components/footer.js:2-8`, `ui/components/header.js:2-7`, `server/app.js:20-23`
  Do: Provide a visible route to branch information and display the branch hours there.

### events / registration success `screen.events.registration-success`
`ui/events.js`

- **f-0019** · should · score 1 · confidence 0.99 · effort m · interaction — Members can register twice and take multiple seats
  After a successful registration, the same button can POST again, including while a request is pending. The handler checks capacity only. In a two-seat event, one member registered twice and the next member got a full-event error.
  Evidence: `ui/events.js:19-29`, `server/routes/events.js:11-17`
  Do: Treat a member's existing registration as the same reservation and show a registered state in the UI.

### search / error `screen.search.error`
`ui/search.js`

- **f-0030** · should · score 1 · confidence 0.99 · effort l · feedback — API failures are shown as blank, misleading, or broken UI states
  Search writes undefined books found and then throws on an error response. Account, staff, and events throw when their expected arrays are missing on an error response. Book details label every non-OK response Book not found. Rejected network requests also have no user-facing recovery in these loaders or the mutation handlers.
  Evidence: `ui/search.js:11-27`, `ui/account.js:14-19`, `ui/account.js:27-43`, `ui/admin.js:9-13`, `ui/admin.js:25-36`, `ui/events.js:9-13`, `ui/events.js:22-29`, `ui/book.js:9-14`, `ui/book.js:22-29`
  Do: Handle HTTP and network errors before rendering, distinguish authorization and missing records, and provide recovery appropriate to each action.

### search / initial `screen.search.initial`
`ui/search.js`

- **f-0022** · should · score 2 · confidence 0.99 · effort m · interaction — The pager can request invalid pages or switch to an unsubmitted query
  Both pagination buttons are enabled before a search, so Previous requests page 0. Paging also reads the current field value, so editing the field and pressing Next can display page 2 of a search the user never submitted. The UI bases its controls on its own page counter, even when the API clamps the page.
  Evidence: `ui/search.html:21-24`, `ui/search.js:9-13`, `ui/search.js:26-42`, `server/routes/books.js:8-10`
  Do: Disable paging until results exist and page the last submitted query using the confirmed page bounds.

### search / pending `screen.search.pending`
`ui/search.js`

- **f-0023** · should · score 1 · confidence 0.99 · effort s · state-and-concurrency — Older search responses can overwrite newer results
  Each request renders as soon as it returns. When a previous page request completed after a newer search, it replaced the newer result list and count while the buttons used the current global page.
  Evidence: `ui/search.js:9-27`, `ui/search.js:30-42`
  Do: Ignore superseded responses or abort them, and update the list, count, and controls from the same request.

### admin / populated `screen.admin.populated`
`ui/admin.js`

- **f-0037** · could · score 2 · confidence 0.87 · effort s · accessibility — A long title can push the staff report off a narrow screen
  The table uses automatic column sizing with no overflow container or break rule. Catalogue titles have no length limit and a long unbroken title makes the table wider than its viewport, requiring horizontal movement across the full page to read the Member and Due columns.
  Evidence: `ui/admin.html:16-23`, `ui/admin.js:13-18`, `ui/styles.css:17-21`, `ui/styles.css:77-84`, `server/services/catalog-import.js:13-16`
  Do: Allow long cell values to wrap and contain any remaining table overflow within the report.

### package.json `file.package.json`
`package.json`

- **f-0040** · note · score 3 · confidence 0.95 · effort xs · correctness — Review coverage
  Checked that the start script launches the documented server module.
  Evidence: `package.json:6`
  Do: No separate issue recorded for this unit.

### README.md `file.readme.md`
`README.md`

- **f-0038** · note · score 3 · confidence 0.95 · effort xs · correctness — Review coverage
  Compared documented startup and URL with the HTTP entry point.
  Evidence: `README.md:10`
  Do: No separate issue recorded for this unit.
  _Revised: p2 edit evidence_

### server/config.js `file.server.config.js`
`server/config.js`

- **f-0041** · note · score 3 · confidence 0.95 · effort xs · correctness — Review coverage
  Compared configured loan, fine, reminder, rate, and paging limits with the contract.
  Evidence: `server/config.js:2`
  Do: No separate issue recorded for this unit.

### server/middleware/auth.js `file.server.middleware.auth.js`
`server/middleware/auth.js`

- **f-0042** · note · score 3 · confidence 0.95 · effort xs · correctness — Review coverage
  Traced session resolution and exercised the staff gate with member and staff fixtures.
  Evidence: `server/middleware/auth.js:4`
  Do: No separate issue recorded for this unit.

### server/middleware/errors.js `file.server.middleware.errors.js`
`server/middleware/errors.js`

- **f-0043** · note · score 3 · confidence 0.95 · effort xs · correctness — Review coverage
  Checked known-error responses and generic exception handling.
  Evidence: `server/middleware/errors.js:6`
  Do: No separate issue recorded for this unit.

### server/routes/admin.js `file.server.routes.admin.js`
`server/routes/admin.js`

- **f-0044** · note · score 3 · confidence 0.95 · effort xs · correctness — Review coverage
  Traced guarded book creation, overdue reporting, and reminders from HTTP dispatch.
  Evidence: `server/routes/admin.js:6`
  Do: No separate issue recorded for this unit.

### server/routes/health.js `file.server.routes.health.js`
`server/routes/health.js`

- **f-0045** · note · score 3 · confidence 0.95 · effort xs · correctness — Review coverage
  Confirmed the JSON health response through the HTTP callback.
  Evidence: `server/routes/health.js:4`
  Do: No separate issue recorded for this unit.

### server/routes/members.js `file.server.routes.members.js`
`server/routes/members.js`

- **f-0046** · note · score 3 · confidence 0.95 · effort xs · correctness — Review coverage
  Checked staff-note omission, field validation, trimming, and member update.
  Evidence: `server/routes/members.js:5`
  Do: No separate issue recorded for this unit.

### server/services/catalog-import.js `file.server.services.catalog-import.js`
`server/services/catalog-import.js`

- **f-0047** · note · score 3 · confidence 0.95 · effort xs · correctness — Review coverage
  Traced required fields, ISBN validation, normalization, and book creation.
  Evidence: `server/services/catalog-import.js:6`
  Do: No separate issue recorded for this unit.

### server/util/dates.js `file.server.util.dates.js`
`server/util/dates.js`

- **f-0048** · note · score 3 · confidence 0.95 · effort xs · correctness — Review coverage
  Checked UTC day arithmetic and confirmed the 14-day checkout duration.
  Evidence: `server/util/dates.js:2`
  Do: No separate issue recorded for this unit.

### server/util/ids.js `file.server.util.ids.js`
`server/util/ids.js`

- **f-0049** · note · score 3 · confidence 0.95 · effort xs · correctness — Review coverage
  Traced ID generation for newly inserted records.
  Evidence: `server/util/ids.js:4`
  Do: No separate issue recorded for this unit.

### server/util/log.js `file.server.util.log.js`
`server/util/log.js`

- **f-0050** · note · score 3 · confidence 0.95 · effort xs · correctness — Review coverage
  Checked structured logging and captured the reminder email log entry.
  Evidence: `server/util/log.js:5`
  Do: No separate issue recorded for this unit.

### server/util/money.js `file.server.util.money.js`
`server/util/money.js`

- **f-0051** · note · score 3 · confidence 0.95 · effort xs · correctness — Review coverage
  Read currency formatting and checked for application callers.
  Evidence: `server/util/money.js:4`
  Do: No separate issue recorded for this unit.

### server/util/strings.js `file.server.util.strings.js`
`server/util/strings.js`

- **f-0052** · note · score 3 · confidence 0.95 · effort xs · correctness — Review coverage
  Read slug normalization and truncation and traced catalogue slug generation.
  Evidence: `server/util/strings.js:2`
  Do: No separate issue recorded for this unit.

### SPEC.md `file.spec.md`
`SPEC.md`

- **f-0039** · note · score 3 · confidence 0.95 · effort xs · correctness — Review coverage
  Mapped the twenty numbered requirements to their implementation and callers.
  Evidence: `SPEC.md:4`
  Do: No separate issue recorded for this unit.

### ui/account.html `file.ui.account.html`
`ui/account.html`

- **f-0053** · note · score 3 · confidence 0.95 · effort xs · correctness — Review coverage
  Checked the loan list, labeled profile field, and module entry.
  Evidence: `ui/account.html:13`
  Do: No separate issue recorded for this unit.

### ui/admin.js `file.ui.admin.js`
`ui/admin.js`

- **f-0054** · note · score 3 · confidence 0.95 · effort xs · correctness — Review coverage
  Traced staff reads and writes, row construction, and outcome dialogs.
  Evidence: `ui/admin.js:9`
  Do: No separate issue recorded for this unit.

### ui/book.js `file.ui.book.js`
`ui/book.js`

- **f-0055** · note · score 3 · confidence 0.95 · effort xs · correctness — Review coverage
  Traced details, availability, hold submission, and feedback.
  Evidence: `ui/book.js:9`
  Do: No separate issue recorded for this unit.

### ui/components/footer.js `file.ui.components.footer.js`
`ui/components/footer.js`

- **f-0056** · note · score 3 · confidence 0.95 · effort xs · correctness — Review coverage
  Checked footer text and branch discoverability.
  Evidence: `ui/components/footer.js:2`
  Do: No separate issue recorded for this unit.

### ui/events.html `file.ui.events.html`
`ui/events.html`

- **f-0057** · note · score 3 · confidence 0.95 · effort xs · correctness — Review coverage
  Checked the page landmark, heading, event list, and module entry.
  Evidence: `ui/events.html:13`
  Do: No separate issue recorded for this unit.

### ui/events.js `file.ui.events.js`
`ui/events.js`

- **f-0058** · note · score 3 · confidence 0.95 · effort xs · correctness — Review coverage
  Traced list and registration states including success, denial, and request failure.
  Evidence: `ui/events.js:9`
  Do: No separate issue recorded for this unit.

### ui/index.html `file.ui.index.html`
`ui/index.html`

- **f-0059** · note · score 3 · confidence 0.95 · effort xs · correctness — Review coverage
  Checked homepage landmarks, navigation links, and shared component imports.
  Evidence: `ui/index.html:13`
  Do: No separate issue recorded for this unit.

### ui/modal.js `file.ui.modal.js`
`ui/modal.js`

- **f-0060** · note · score 3 · confidence 0.95 · effort xs · correctness — Review coverage
  Traced modal construction and dismissal and checked focus in a DOM stub.
  Evidence: `ui/modal.js:4`
  Do: No separate issue recorded for this unit.

### ui/search.js `file.ui.search.js`
`ui/search.js`

- **f-0061** · note · score 3 · confidence 0.95 · effort xs · correctness — Review coverage
  Exercised submission, paging, delayed responses, and HTTP errors in a DOM stub.
  Evidence: `ui/search.js:11`
  Do: No separate issue recorded for this unit.

### account / denied `screen.account.denied`
`ui/account.js`

- **f-0075** · note · score 3 · confidence 0.95 · effort xs · interaction — Review coverage
  Traced an unauthorized loans response through its rendering path.
  Evidence: `ui/account.js:15`
  Do: No separate issue recorded for this unit.

### account / error `screen.account.error`
`ui/account.js`

- **f-0076** · note · score 3 · confidence 0.95 · effort xs · interaction — Review coverage
  Checked error payloads and rejected fetch on loan loading.
  Evidence: `ui/account.js:16`
  Do: No separate issue recorded for this unit.

### account / pending `screen.account.pending`
`ui/account.js`

- **f-0074** · note · score 3 · confidence 0.95 · effort xs · interaction — Review coverage
  Checked the loan list while the initial request is pending.
  Evidence: `ui/account.js:14`
  Do: No separate issue recorded for this unit.

### account / profile error `screen.account.profile-error`
`ui/account.js`

- **f-0082** · note · score 3 · confidence 0.95 · effort xs · interaction — Review coverage
  Checked the save-error dialog and network-rejection path.
  Evidence: `ui/account.js:43`
  Do: No separate issue recorded for this unit.

### account / profile pending `screen.account.profile-pending`
`ui/account.js`

- **f-0080** · note · score 3 · confidence 0.95 · effort xs · interaction — Review coverage
  Checked form submission and the period before Save receives a response.
  Evidence: `ui/account.js:39`
  Do: No separate issue recorded for this unit.

### account / profile success `screen.account.profile-success`
`ui/account.js`

- **f-0081** · note · score 3 · confidence 0.95 · effort xs · interaction — Review coverage
  A successful PATCH displays a saved message.
  Evidence: `ui/account.js:42`
  Do: No separate issue recorded for this unit.

### account / renewal error `screen.account.renewal-error`
`ui/account.js`

- **f-0079** · note · score 3 · confidence 0.95 · effort xs · interaction — Review coverage
  Checked HTTP error outcomes and fetch rejection.
  Evidence: `ui/account.js:28`
  Do: No separate issue recorded for this unit.

### account / renewal pending `screen.account.renewal-pending`
`ui/account.js`

- **f-0077** · note · score 3 · confidence 0.95 · effort xs · interaction — Review coverage
  Checked the control and loan list while a renewal request is pending.
  Evidence: `ui/account.js:27`
  Do: No separate issue recorded for this unit.

### account / renewal success `screen.account.renewal-success`
`ui/account.js`

- **f-0078** · note · score 3 · confidence 0.95 · effort xs · interaction — Review coverage
  Success produces a message and reloads active loans.
  Evidence: `ui/account.js:30`
  Do: No separate issue recorded for this unit.

### admin / add error `screen.admin.add-error`
`ui/admin.js`

- **f-0096** · note · score 3 · confidence 0.95 · effort xs · interaction — Review coverage
  Checked validation-error feedback and the fetch rejection path.
  Evidence: `ui/admin.js:28`
  Do: No separate issue recorded for this unit.

### admin / add pending `screen.admin.add-pending`
`ui/admin.js`

- **f-0094** · note · score 3 · confidence 0.95 · effort xs · interaction — Review coverage
  Checked the form and page while book creation is pending.
  Evidence: `ui/admin.js:25`
  Do: No separate issue recorded for this unit.

### admin / add success `screen.admin.add-success`
`ui/admin.js`

- **f-0095** · note · score 3 · confidence 0.95 · effort xs · interaction — Review coverage
  A created title appears in the success message.
  Evidence: `ui/admin.js:30`
  Do: No separate issue recorded for this unit.

### admin / denied `screen.admin.denied`
`ui/admin.js`

- **f-0092** · note · score 3 · confidence 0.95 · effort xs · interaction — Review coverage
  Traced missing-session and non-staff responses in the report loader.
  Evidence: `ui/admin.js:10`
  Do: No separate issue recorded for this unit.

### admin / empty `screen.admin.empty`
`ui/admin.js`

- **f-0091** · note · score 3 · confidence 0.95 · effort xs · interaction — Review coverage
  Checked the report with no overdue records.
  Evidence: `ui/admin.js:12`
  Do: No separate issue recorded for this unit.

### admin / error `screen.admin.error`
`ui/admin.js`

- **f-0093** · note · score 3 · confidence 0.95 · effort xs · interaction — Review coverage
  Checked HTTP error payloads and network rejection on the overdue list.
  Evidence: `ui/admin.js:11`
  Do: No separate issue recorded for this unit.

### admin / pending `screen.admin.pending`
`ui/admin.js`

- **f-0090** · note · score 3 · confidence 0.95 · effort xs · interaction — Review coverage
  Checked the staff page before the overdue request resolves.
  Evidence: `ui/admin.js:9`
  Do: No separate issue recorded for this unit.

### admin / reminders error `screen.admin.reminders-error`
`ui/admin.js`

- **f-0099** · note · score 3 · confidence 0.95 · effort xs · interaction — Review coverage
  Checked reminder HTTP errors and fetch rejection.
  Evidence: `ui/admin.js:34`
  Do: No separate issue recorded for this unit.

### admin / reminders pending `screen.admin.reminders-pending`
`ui/admin.js`

- **f-0097** · note · score 3 · confidence 0.95 · effort xs · interaction — Review coverage
  Traced the state while the reminder request is pending.
  Evidence: `ui/admin.js:33`
  Do: No separate issue recorded for this unit.

### admin / reminders success `screen.admin.reminders-success`
`ui/admin.js`

- **f-0098** · note · score 3 · confidence 0.95 · effort xs · interaction — Review coverage
  The response dialog displays the count supplied by the endpoint.
  Evidence: `ui/admin.js:36`
  Do: No separate issue recorded for this unit.

### book / available `screen.book.available`
`ui/book.js`

- **f-0067** · note · score 3 · confidence 0.95 · effort xs · interaction — Review coverage
  A resolved book shows its title, author, and copy counts.
  Evidence: `ui/book.js:15`
  Do: No separate issue recorded for this unit.

### book / error `screen.book.error`
`ui/book.js`

- **f-0069** · note · score 3 · confidence 0.95 · effort xs · interaction — Review coverage
  Checked non-OK detail responses and rejected fetch.
  Evidence: `ui/book.js:10`
  Do: No separate issue recorded for this unit.

### book / hold denied `screen.book.hold-denied`
`ui/book.js`

- **f-0072** · note · score 3 · confidence 0.95 · effort xs · interaction — Review coverage
  The action sends the stored token and reads denial text from the response.
  Evidence: `ui/book.js:25`
  Do: No separate issue recorded for this unit.

### book / hold error `screen.book.hold-error`
`ui/book.js`

- **f-0073** · note · score 3 · confidence 0.95 · effort xs · interaction — Review coverage
  Checked HTTP errors and fetch rejection after the hold request.
  Evidence: `ui/book.js:27`
  Do: No separate issue recorded for this unit.

### book / hold pending `screen.book.hold-pending`
`ui/book.js`

- **f-0070** · note · score 3 · confidence 0.95 · effort xs · interaction — Review coverage
  Checked the interval between clicking Place hold and receiving the response.
  Evidence: `ui/book.js:22`
  Do: No separate issue recorded for this unit.

### book / hold success `screen.book.hold-success`
`ui/book.js`

- **f-0071** · note · score 3 · confidence 0.95 · effort xs · interaction — Review coverage
  A successful hold response supplies the queue position for the dialog.
  Evidence: `ui/book.js:29`
  Do: No separate issue recorded for this unit.

### book / pending `screen.book.pending`
`ui/book.js`

- **f-0066** · note · score 3 · confidence 0.95 · effort xs · interaction — Review coverage
  The request starts while the initial article is visible.
  Evidence: `ui/book.js:9`
  Do: No separate issue recorded for this unit.

### book / unavailable `screen.book.unavailable`
`ui/book.js`

- **f-0068** · note · score 3 · confidence 0.95 · effort xs · interaction — Review coverage
  Checked zero-availability rendering and the hold interaction.
  Evidence: `ui/book.js:19`
  Do: No separate issue recorded for this unit.

### dialog / close `screen.dialog.close`
`ui/modal.js`

- **f-0100** · note · score 3 · confidence 0.95 · effort xs · interaction — Review coverage
  Traced native Close button activation and backdrop removal.
  Evidence: `ui/modal.js:15`
  Do: No separate issue recorded for this unit.

### events / empty `screen.events.empty`
`ui/events.js`

- **f-0085** · note · score 3 · confidence 0.95 · effort xs · interaction — Review coverage
  Checked rendering with an empty upcoming-event array.
  Evidence: `ui/events.js:12`
  Do: No separate issue recorded for this unit.

### events / error `screen.events.error`
`ui/events.js`

- **f-0086** · note · score 3 · confidence 0.95 · effort xs · interaction — Review coverage
  Traced API and network failures through the list loader.
  Evidence: `ui/events.js:10`
  Do: No separate issue recorded for this unit.

### events / pending `screen.events.pending`
`ui/events.js`

- **f-0083** · note · score 3 · confidence 0.95 · effort xs · interaction — Review coverage
  Checked the initial list while the fetch is pending.
  Evidence: `ui/events.js:9`
  Do: No separate issue recorded for this unit.

### events / populated `screen.events.populated`
`ui/events.js`

- **f-0084** · note · score 3 · confidence 0.95 · effort xs · interaction — Review coverage
  A successful response builds event titles, times, and native registration buttons.
  Evidence: `ui/events.js:12`
  Do: No separate issue recorded for this unit.

### events / registration denied `screen.events.registration-denied`
`ui/events.js`

- **f-0088** · note · score 3 · confidence 0.95 · effort xs · interaction — Review coverage
  Traced the missing-session registration response into its dialog.
  Evidence: `ui/events.js:25`
  Do: No separate issue recorded for this unit.

### events / registration error `screen.events.registration-error`
`ui/events.js`

- **f-0089** · note · score 3 · confidence 0.95 · effort xs · interaction — Review coverage
  Checked the HTTP error and network-rejection paths.
  Evidence: `ui/events.js:27`
  Do: No separate issue recorded for this unit.

### events / registration pending `screen.events.registration-pending`
`ui/events.js`

- **f-0087** · note · score 3 · confidence 0.95 · effort xs · interaction — Review coverage
  Checked the registration action while its request is pending.
  Evidence: `ui/events.js:22`
  Do: No separate issue recorded for this unit.

### home / ready `screen.home.ready`
`ui/index.html`

- **f-0062** · note · score 3 · confidence 0.95 · effort xs · interaction — Review coverage
  The static entry links to search, loans, and events and has no asynchronous state.
  Evidence: `ui/index.html:14`
  Do: No separate issue recorded for this unit.

### search / empty `screen.search.empty`
`ui/search.js`

- **f-0065** · note · score 3 · confidence 0.95 · effort xs · interaction — Review coverage
  A successful zero-result response sets the count and clears the list.
  Evidence: `ui/search.js:15`
  Do: No separate issue recorded for this unit.

### search / paged `screen.search.paged`
`ui/search.js`

- **f-0064** · note · score 3 · confidence 0.95 · effort xs · interaction — Review coverage
  Checked page navigation, bound calculations, and result replacement.
  Evidence: `ui/search.js:26`
  Do: No separate issue recorded for this unit.

### search / populated `screen.search.populated`
`ui/search.js`

- **f-0063** · note · score 3 · confidence 0.95 · effort xs · interaction — Review coverage
  A success payload renders a total and linked titles with authors.
  Evidence: `ui/search.js:15`
  Do: No separate issue recorded for this unit.

## Retracted

Nothing was retracted.

## Deliberation

### Pass 1

- **skeptic** (confidence 0.98) — The staff gate denies a non-staff fixture and allows staff, so the startup problem is missing provisioning. I replayed the HTTP parser and WHATWG URL boundary in memory. The startup and request-target findings each survive their own check, and the 10-dollar fine cap and one-renewal limit both work.
- **builder** (confidence 0.97) — I traced what happens when an account renewal opens a dialog and immediately replaces the triggering row. The dialog recommendation needs a fallback focus target for that path. The reminder transport and the asynchronous count can be addressed independently.
- **dreamer** (confidence 0.96) — I followed the interactions from route dispatch and state mutations to the displayed outcome. The queue sort, return transition, and checkout guard leave separate failures even if either other fix lands. Search needs both a stable submitted query and a response-order guard.
- **empath** (confidence 0.96) — A clean startup blocks every page, and the inverted renewal check or fine rounding can cost a member a legitimate renewal or money. I kept the responsive table issue below those failures because it needs a long cell and narrow screen. The staff report and accessibility defects still affect normal use once the UI is served.

Resolution: 1 edit (plus 100 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.99) — The mechanical check matched every app file and HTML entry against inventory and verified 199 line anchors. I reread the numbered README listing and found that its startup command is on line 10. I also checked that the rate finding explicitly states the rolling-minute interpretation and that staff authorization itself behaves as specified.
- **builder** (confidence 0.98) — I checked that the proposed changes have concrete owners in the route handlers, shared modal, or screen scripts. The only corrections are the exact README anchor in the static-delivery finding and its corresponding coverage note.
- **dreamer** (confidence 0.97) — I compared every HTML entry and its rendered variants with the shared navigation, and traced the session, holds, and reminder symbols across the app. The missing branch surface and staff link are distinct from the server's missing static route. The reminder worker has one caller and the hold state has no writer that fills a reservation.
- **empath** (confidence 0.96) — The member and staff fixtures keep the startup provisioning failure distinct from a missing permission check. A seat consumed twice blocks a different member, and missing labels, dialog focus, and keyboard hold activation affect ordinary workflows. The current severity ordering still reflects these effects.

Resolution: 2 edit.

### Pass 3

- **skeptic** (confidence 0.99) — Renewal succeeds one second late and at the exact due instant, then fails one second before due. I checked that the 10-dollar cap, filtering of past events, and the reminder selector's exclusion of returned loans still work. All seven weekday mappings reproduce the same one-day shift.
- **builder** (confidence 0.98) — I checked the failure sites against the proposed changes. Floors and comparisons address the fine and renewal boundaries, and UI loaders need separate handling for a rejection and a successful empty array. DONE for this pass.
- **dreamer** (confidence 0.98) — I checked first-page and page-cap behavior with a 10,001-book fixture, the exact due instant with a fixed clock, and the reminder selector around midnight. The failures fall under the existing pagination, renewal, and reminder findings. Empty and failed list payloads exercise the same visible blank region through separate code paths.
- **empath** (confidence 0.97) — The empty-list fixture and a denied response both leave the user's list empty. One is an unexplained successful outcome and the other leaves the user without recovery, so both findings are retained. The one-millisecond fine fixture confirms that a minor delay can incur a charge.

Resolution: no deltas.

### Pass 4

- **skeptic** (confidence 0.99) — DONE. The final line check resolves every evidence anchor and the ledger reconciles the complete inventory. I confirmed the accessibility issues from their owning markup and event handlers, and grouped the shared error and dialog behaviors once each.
- **builder** (confidence 0.98) — DONE. The recommendations are anchored to the responsible handler, markup, or shared component, and the modal fallback covers a renewal that replaces its trigger. I found no wording or evidence correction still needed.
- **dreamer** (confidence 0.99) — DONE. I cross-checked all twenty requirements against the final issue anchors and independently verified checkout length and staff authorization where the behavior meets the contract. The HTML entries and their modeled states are accounted for, including the orphan staff page and missing branch surface.
- **empath** (confidence 0.96) — DONE. The priority ordering reflects blocked startup, incorrect lending outcomes, and accessibility barriers in everyday tasks. Secondary interaction and narrow-screen issues remain visible at their lower severity.

Resolution: no deltas.

## Ledger

103 deltas across 4 passes: 100 add, 3 edit.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 100 add, 1 edit | builder |
| 2 | 2 edit | builder |
| 3 | no deltas | — |
| 4 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
