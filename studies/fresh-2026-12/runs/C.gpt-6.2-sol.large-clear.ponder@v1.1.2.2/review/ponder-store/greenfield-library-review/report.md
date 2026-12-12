# Ponder — Greenfield Library server and UI against SPEC.md

`greenfield-library-review` · lens **library** · status **converged** · 4 passes of a 6-pass budget · generated 2026-12-11T20:59:15.896Z

| | |
|---|---|
| Subject | Greenfield Library server and UI against SPEC.md |
| Lens | library — unit = review unit, 11 dimensions |
| Project | `$WS` |
| Passes | 4 run · min 2 · max 6 |
| Coverage | 1.00 — 94 of 94 review units graded |
| Findings | 102 total · 102 open · 0 resolved · 0 deferred · 0 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.01 | 0.03 | 0.00 | 0.09 | 0 | 0.00 | 4 | continue (default) | continue |
| 3 | 1.00 | 0.00 | 0.00 | 0.00 | 0.03 | 1 | 0.00 | 4 | stop (converged) | continue |
| 4 | 1.00 | 0.00 | 0.00 | 0.00 | 0.00 | 2 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

- **Pass 3** — advice `stop` (converged), decided `continue`.
  > Pass 2 added a verified defect. Run one more quiet pass to confirm two consecutive passes without additions under the requested single-reviewer workflow.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.30 | — | — | The first pass should find direct spec violations. Cross-file checks of UI states, route dispatch and time boundaries will likely refine the set. |
| 2 | 0.12 | 0.03 | 0.09 | Most direct violations will hold. Cross-checking browser event sequences and server contracts may turn up a missed boundary or sharpen a few findings. |
| 3 | 0.03 | 0.00 | 0.03 | The known defects should hold after reviewing the whole request path and comparing the evidence anchors. Only a small wording adjustment is likely. |
| 4 | 0.00 | 0.00 | 0.00 | The final read should confirm the existing set, with no change after the last pass found no unsupported or duplicated claims. |

## Coverage

94 review units enumerated, 94 graded.

## Findings

### server/app.js `file.server.app.js`
`server/app.js`

- **f-0019** · must · score 1 · confidence 0.98 · effort s · error-handling — URL parsing errors can escape the HTTP request error handler
  URL construction happens before the try block. A parsing exception rejects the async HTTP listener with no outer catch, which can terminate the Node process.
  Evidence: `server/app.js:56-65`, `server/app.js:81-93`
  Do: Catch URL parsing failures at the HTTP entry point and return a controlled client error.

- **f-0017** · should · score 2 · confidence 0.98 · effort s · boundary-conditions — A UTF-8 character split between request chunks is corrupted
  Appending each Buffer to a string decodes each chunk independently. A valid book title containing Café was saved as Caf�� when its final character spanned two chunks.
  Evidence: `server/app.js:50-54`, `server/services/catalog-import.js:13-17`
  Do: Decode with a streaming UTF-8 decoder or concatenate the bytes before decoding.

- **f-0018** · should · score 2 · confidence 0.98 · effort s · error-handling — Invalid JSON or invalid request fields can crash individual operations
  The body parser lets a JSON syntax error reach the generic 500 handler. Successfully parsed input also lacks consistent shape and type validation. For example, a number in the title field passes requireFields and fails at trim.
  Evidence: `server/app.js:50-54`, `server/app.js:73-83`, `server/middleware/errors.js:6-11`, `server/util/validate.js:8-14`, `server/services/catalog-import.js:6-16`, `server/routes/holds.js:4-5`, `server/routes/loans.js:7-9`
  Do: Validate and reject malformed JSON and unsupported body or field types with a client error.

### server/db.js `file.server.db.js`
`server/db.js`

- **f-0002** · must · score 1 · confidence 0.98 · effort m · correctness — A fresh server has no way to provision sessions or library inventory
  The in-memory database starts empty, and no route or startup code creates a session, member, copy, branch, or event. The UI only retrieves an existing session token, so member and staff workflows are unavailable on a fresh run even if the pages are hosted.
  Evidence: `server/db.js:5-15`, `server/app.js:18-36`, `server/app.js:87-93`, `server/middleware/auth.js:4-18`, `ui/account.js:7`, `ui/admin.js:7`
  Do: Provide usable startup data or provisioning for the required records and a supported way to establish member and staff sessions.

### server/middleware/rate-limit.js `file.server.middleware.rate-limit.js`
`server/middleware/rate-limit.js`

- **f-0012** · must · score 1 · confidence 0.98 · effort s · boundary-conditions — The rate limiter permits bursts above 60 in a rolling minute
  The window resets the entire counter at once. A client can make 59 accepted requests just before reset and 60 immediately after reset, for 119 within one minute.
  Evidence: `SPEC.md:20`, `server/config.js:9`, `server/middleware/rate-limit.js:7-21`
  Do: Track accepted requests over the preceding 60 seconds per client.

### server/routes/books.js `file.server.routes.books.js`
`server/routes/books.js`

- **f-0004** · must · score 1 · confidence 0.98 · effort s · boundary-conditions — Page one skips the first page of matches
  With page numbering starting at one, slicing at page times size skips the first size matches. A result set that fits on one default page can show a positive total and no books.
  Evidence: `SPEC.md:6`, `server/routes/books.js:8-13`
  Do: Calculate a zero-based offset from the one-based page before slicing.

- **f-0102** · should · score 2 · confidence 0.99 · effort xs · boundary-conditions — Large searches cannot reach pages above 10,000
  The API reports the full match count but clamps every page above 10,000 to page 10,000. With size one and 10,002 matches, asking for the last page repeats the clamped page instead of reaching the remaining matches.
  Evidence: `SPEC.md:6`, `server/routes/books.js:8-13`, `server/util/validate.js:2-5`, `ui/search.js:26-27`
  Do: Support all positive page numbers needed for the matching result set and return the requested page consistently.

### server/routes/branches.js `file.server.routes.branches.js`
`server/routes/branches.js`

- **f-0015** · must · score 1 · confidence 0.98 · effort s · correctness — Every branch weekday maps to the wrong name
  The array starts with Monday even though stored day zero is Sunday. All seven stored weekday numbers appear one day ahead.
  Evidence: `SPEC.md:33`, `server/routes/branches.js:4-9`
  Do: Index an array that starts with Sunday.

### server/routes/events.js `file.server.routes.events.js`
`server/routes/events.js`

- **f-0016** · must · score 1 · confidence 0.98 · effort s · correctness — Upcoming events are listed latest first
  The comparator orders timestamps descending. The events page keeps the order given by the API.
  Evidence: `SPEC.md:34`, `server/routes/events.js:4-8`, `ui/events.js:9-13`
  Do: Compare the parsed event times in ascending order.

### server/routes/holds.js `file.server.routes.holds.js`
`server/routes/holds.js`

- **f-0009** · must · score 1 · confidence 0.98 · effort s · correctness — The hold queue serves the newest request first
  Both reported queue position and staff lookup use descending creation timestamps. A later hold becomes position one ahead of an older waiting hold.
  Evidence: `SPEC.md:15`, `server/routes/holds.js:9-22`
  Do: Sort waiting holds oldest first and retain insertion order for tied timestamps.

### server/routes/loans.js `file.server.routes.loans.js`
`server/routes/loans.js`

- **f-0006** · must · score 1 · confidence 0.98 · effort s · boundary-conditions — The renewal deadline check is reversed
  An unused renewal before the due instant returns 409. An overdue loan or one at its due instant proceeds to extend the due date.
  Evidence: `SPEC.md:11`, `server/routes/loans.js:23-38`
  Do: Reject renewal at or after the due instant.

- **f-0010** · must · score 1 · confidence 0.98 · effort m · correctness — Checking a book out can bypass the hold queue entirely
  Returning a copy puts it straight back on the shelf. Any member can then check it out because checkout never checks for a waiting hold, and the next-holder lookup only reports an ID. No route reserves the copy or marks that hold fulfilled.
  Evidence: `SPEC.md:15`, `server/routes/loans.js:7-20`, `server/routes/loans.js:41-48`, `server/routes/holds.js:14-22`
  Do: Reserve available copies for waiting holders in queue order, enforce the reservation at checkout, and mark the correct hold fulfilled.
  _Revised: p2 edit detail, p2 edit recommendation_

- **f-0007** · should · score 2 · confidence 0.98 · effort s · state-and-concurrency — The API can renew a returned loan
  Renewal checks ownership and prior renewals but never verifies returnedAt. It can change a closed loan even though the return and account-list handlers treat it as closed.
  Evidence: `server/routes/loans.js:23-38`, `server/routes/loans.js:41-52`
  Do: Reject renewal of closed loans before making any changes.

### server/services/availability.js `file.server.services.availability.js`
`server/services/availability.js`

- **f-0005** · must · score 1 · confidence 0.98 · effort s · correctness — Reserved hold-shelf copies count as available
  A copy with state hold-shelf increases the public book availability count, even though checkout only accepts shelf copies.
  Evidence: `SPEC.md:7`, `server/services/availability.js:4-7`, `server/routes/books.js:16-21`, `server/routes/loans.js:7-9`
  Do: Count only copies in the shelf state for public availability.

### server/services/fines.js `file.server.services.fines.js`
`server/services/fines.js`

- **f-0008** · must · score 1 · confidence 0.98 · effort s · boundary-conditions — A partial day late incurs a full day of fines
  Math.ceil charges 25 cents for any positive lateness under 24 hours and overcharges each later partial day. The cap still applies.
  Evidence: `SPEC.md:12`, `server/services/fines.js:5-9`
  Do: Count elapsed full days before multiplying by the configured daily amount.

### server/services/notify.js `file.server.services.notify.js`
`server/services/notify.js`

- **f-0013** · must · score 1 · confidence 0.98 · effort s · state-and-concurrency — The reminder job returns before it counts completed messages
  The forEach callback is asynchronous. The job returns sent as zero before any callback increments it, including when an eligible message reaches the send function.
  Evidence: `SPEC.md:21`, `server/services/notify.js:12-21`, `server/routes/admin.js:16-17`
  Do: Await delivery outcomes and count the successful sends before returning.

- **f-0014** · must · score 1 · confidence 0.98 · effort m · correctness — Reminder emails are neither scheduled nor delivered by the app
  The only caller is the staff action, and the send function writes a log entry. Nothing invokes the job automatically two days before a due date, and invoking it manually does not deliver mail.
  Evidence: `SPEC.md:21`, `server/services/notify.js:7-14`, `server/app.js:35`, `server/app.js:87-93`, `server/routes/admin.js:16-17`
  Do: Wire the job to a schedule and the send function to a real mail transport.

### server/services/search.js `file.server.services.search.js`
`server/services/search.js`

- **f-0003** · must · score 1 · confidence 0.98 · effort s · correctness — Search is case-sensitive on the stored title and author
  The query is lowercased, but both stored strings are passed unchanged to includes. Searching for LIBRARY can miss The Library, and the same mismatch affects authors.
  Evidence: `SPEC.md:5`, `server/services/search.js:4-7`, `server/services/catalog-import.js:13-16`
  Do: Normalize both stored fields with the same case handling as the query.

### server/util/validate.js `file.server.util.validate.js`
`server/util/validate.js`

- **f-0011** · must · score 1 · confidence 0.98 · effort s · correctness — The ISBN-13 check uses the weights in reverse
  The implementation weighs the leading digit by three. It rejects the valid ISBN 9780140328721 and accepts 9780140328725 with the wrong check digit.
  Evidence: `SPEC.md:19`, `server/util/validate.js:17-26`, `server/services/catalog-import.js:6-11`
  Do: Apply ISBN-13 weights of one and three starting with one.

### ui/admin.html `file.ui.admin.html`
`ui/admin.html`

- **f-0027** · must · score 1 · confidence 0.98 · effort s · accessibility — The overdue table uses data cells for its column headings
  Title, Member, and Due are rendered as td elements, preventing assistive technologies from associating the headings with the data cells.
  Evidence: `SPEC.md:30`, `ui/admin.html:15-19`
  Do: Use column header cells with scope=col in a table header.

### ui/book.html `file.ui.book.html`
`ui/book.html`

- **f-0023** · must · score 1 · confidence 0.98 · effort s · accessibility — Place hold is unreachable with the keyboard
  The styled span is not a native focusable element and its script handles only click. It cannot be reached and activated using Tab and Enter or Space.
  Evidence: `SPEC.md:26`, `ui/book.html:18`, `ui/book.js:32`
  Do: Replace the span with a native button.

### ui/search.html `file.ui.search.html`
`ui/search.html`

- **f-0021** · must · score 1 · confidence 0.98 · effort s · accessibility — The search field has only a placeholder
  The Title or author prompt is a placeholder which disappears while typing. There is no visible label associated with the search field.
  Evidence: `SPEC.md:24`, `ui/search.html:15-18`
  Do: Add a visible label associated with the search input.

- **f-0022** · must · score 1 · confidence 0.98 · effort s · accessibility — Screen readers are not notified when the search count changes
  The count is a plain paragraph. Updating its text on a new search has no live-region semantics and the code leaves focus where it was.
  Evidence: `SPEC.md:25`, `ui/search.html:19`, `ui/search.js:11-16`
  Do: Give the count a persistent polite live region or status role.

### ui/styles.css `file.ui.styles.css`
`ui/styles.css`

- **f-0025** · must · score 1 · confidence 0.98 · effort s · accessibility — Ordinary loan text has a contrast ratio of 2.17:1
  The loan style uses #b0b0b0 on the page background #ffffff. The title and due date fall below the 4.5:1 body-text minimum.
  Evidence: `SPEC.md:28`, `ui/styles.css:2-14`, `ui/styles.css:63-65`, `ui/account.js:20-23`
  Do: Use a loan text color that reaches at least 4.5:1 on white.

### account overdue `screen.account.overdue`
`ui/account.js`

- **f-0026** · must · score 1 · confidence 0.98 · effort s · accessibility — Overdue loans rely on color alone
  The list sets an overdue-specific class but always displays the same title and due-date text. The CSS only changes the color.
  Evidence: `SPEC.md:29`, `ui/account.js:20-23`, `ui/styles.css:68-70`
  Do: Add visible Overdue text to each overdue loan.

### Shared message dialog `screen.shared.dialog`
`ui/modal.js`

- **f-0024** · must · score 1 · confidence 0.98 · effort s · accessibility — Message dialogs do not manage keyboard focus or Escape
  The shared dialog appends a backdrop and wires its Close button. Focus stays with the originating page control, Tab can reach background controls, and Escape does not close the dialog. Its message paragraph is not associated as the accessible description.
  Evidence: `SPEC.md:27`, `ui/modal.js:4-23`
  Do: Use modal dialog behavior with initial focus, constrained tabbing, Escape dismissal, focus restoration and an accessible message.
  _Revised: p2 edit detail_

### Documented web entry point `screen.shared.startup`
`server/app.js`

- **f-0001** · must · score 1 · confidence 0.98 · effort s · correctness — The documented startup cannot serve the UI
  The server returns a JSON 404 for the home page, other HTML entry points, and their CSS and JavaScript. The README directs users to the home page on that server.
  Evidence: `README.md:10`, `server/app.js:18-36`, `server/app.js:81-93`
  Do: Serve the UI directory and its assets from the documented entry point.

### account default `screen.account.default`
`ui/account.html`

- **f-0039** · should · score 2 · confidence 0.98 · effort s · affordance-clarity — Loan deadlines omit the time and use inconsistent date zones
  The member view formats the UTC day without the time. The staff report formats the same timestamp in the browser timezone. A deadline near midnight can display different dates, and members cannot tell the exact time before which they need to renew.
  Evidence: `ui/account.js:9-12`, `ui/account.js:21-23`, `ui/admin.js:13-17`, `server/routes/loans.js:15-16`, `server/routes/loans.js:26-32`
  Do: Display the complete due time in a consistent, explicitly identified timezone.

### account profile-edit `screen.account.profile-edit`
`ui/account.js`

- **f-0037** · should · score 2 · confidence 0.98 · effort s · affordance-clarity — The display-name editor never loads the saved name
  The input starts blank. The page only loads loans and sends PATCH on submit, so returning to the editor provides no indication of the current value even though the API exposes it.
  Evidence: `ui/account.html:16-21`, `ui/account.js:39-46`, `server/app.js:25-26`, `server/routes/members.js:11-17`
  Do: Populate the editor from the member profile and keep the saved value visible.

### account renewed `screen.account.renewed`
`ui/account.js`

- **f-0038** · should · score 2 · confidence 0.98 · effort s · affordance-clarity — The account list offers Renew on ineligible loans
  Every loan gets a Renew button. Members who have used their renewal still see a button that leads to an error. Overdue loans also show the action even though the specification makes them ineligible.
  Evidence: `SPEC.md:11`, `ui/account.js:19-33`, `server/routes/loans.js:27-33`
  Do: Show renewal eligibility in the list and offer the action only when it can succeed.
  _Revised: p1 edit title, p1 edit detail_

### book error `screen.book.error`
`ui/book.js`

- **f-0035** · should · score 2 · confidence 0.98 · effort s · error-states — Book details misreport service failures as a missing book
  Every non-2xx HTTP response, including rate limiting or a server error, renders Book not found and offers no retry. A known existing book can therefore appear to be gone.
  Evidence: `ui/book.js:9-15`, `server/middleware/rate-limit.js:18-20`
  Do: Show Book not found for 404 and provide retry feedback for temporary service failures.

### book missing `screen.book.missing`
`ui/book.js`

- **f-0034** · should · score 2 · confidence 0.98 · effort s · affordance-clarity — Book details offer Place hold even when the book is missing
  The hold action is present at first paint and remains present if loading fails, including when the URL has no book ID. A visitor can attempt a hold before a valid title has loaded or on the Book not found view.
  Evidence: `ui/book.html:14-19`, `ui/book.js:7-15`, `ui/book.js:22-33`
  Do: Enable or render the hold action only after a valid book has loaded.

### Branch opening hours `screen.branches.hours`
`server/routes/branches.js`

- **f-0020** · should · score 2 · confidence 0.98 · effort s · affordance-clarity — The site points users to branch pages that do not exist
  The home page promotes three branches and its footer directs people to individual branch pages. No UI route fetches branch hours or provides those pages.
  Evidence: `SPEC.md:33`, `ui/index.html:14-20`, `ui/components/footer.js:2-8`, `ui/components/header.js:2-7`, `server/app.js:22`
  Do: Provide a branch-hours view and link it from the public site.

### events empty `screen.events.empty`
`ui/events.js`

- **f-0033** · should · score 2 · confidence 0.98 · effort s · empty-states — Empty events, loans and overdue reports have no explanation
  A successful empty list clears its target and shows only the section heading or table headings. The page does not tell users whether there are no records or whether it is still waiting for data.
  Evidence: `ui/events.js:10-13`, `ui/account.js:15-19`, `ui/admin.js:10-14`
  Do: Render a distinct message when each of the three lists returns zero records.

### events loading `screen.events.loading`
`ui/events.js`

- **f-0032** · should · score 2 · confidence 0.98 · effort m · loading-states — Pending requests leave lists blank or actions apparently idle
  Public lists and account and staff data regions begin empty and have no loading feedback. During an action request, the same control remains available and gives no indication the request is underway.
  Evidence: `ui/events.html:13-15`, `ui/events.js:9-13`, `ui/events.js:19-28`, `ui/account.html:13-15`, `ui/account.js:14-19`, `ui/admin.html:15-19`, `ui/admin.js:9-13`, `ui/admin.js:25-36`, `ui/search.js:11-17`, `ui/book.html:14-18`
  Do: Show meaningful pending feedback for data loads and mutation actions, and prevent unintended repeat submissions.

### events register-success `screen.events.register-success`
`ui/events.js`

- **f-0036** · should · score 2 · confidence 0.98 · effort s · state-and-concurrency — One member can take multiple seats at the same event
  Registration stays actionable after success, and the server counts each duplicate registration toward capacity. Repeating Register can yield multiple successes and prevent another member from registering.
  Evidence: `ui/events.js:19-30`, `server/routes/events.js:11-17`
  Do: Prevent duplicate registrations per member and event and reflect the registered state in the UI.

### search error `screen.search.error`
`ui/search.js`

- **f-0031** · should · score 2 · confidence 0.98 · effort m · error-states — Data and action failures leave broken or misleading UI
  Search, events, loans and staff lists assume that an error response has the success schema. A 429 leaves undefined books found in search, and a 401 leaves loan or staff lists blank after map throws. Network rejections in the page loads and action handlers provide no recovery message.
  Evidence: `ui/search.js:13-17`, `ui/events.js:9-13`, `ui/events.js:22-28`, `ui/account.js:14-19`, `ui/account.js:27-31`, `ui/account.js:39-44`, `ui/admin.js:9-13`, `ui/admin.js:25-36`, `ui/book.js:9-15`, `ui/book.js:22-29`
  Do: Check response status before reading success fields, catch transport failures and give users an actionable retry or sign-in state.

### search loading `screen.search.loading`
`ui/search.js`

- **f-0030** · should · score 2 · confidence 0.98 · effort s · state-and-concurrency — A slow older search can overwrite a newer search
  Every response renders regardless of the order in which requests were submitted. If the earlier response finishes last, the user sees its results while the input and in-memory page reflect the newer search.
  Evidence: `ui/search.js:11-27`, `ui/search.js:30-42`
  Do: Cancel superseded requests or ignore their responses before updating the interface.

### search paging `screen.search.paging`
`ui/search.js`

- **f-0028** · should · score 2 · confidence 0.98 · effort s · affordance-clarity — Paging can send invalid page numbers before a search or while a request is pending
  Both controls are enabled initially, and their bounds are checked only after rendering a response. Previous can set the local page to zero or below. Subsequent requests may be clamped by the server while the UI continues tracking a different page.
  Evidence: `ui/search.html:21-24`, `ui/search.js:9-14`, `ui/search.js:26-42`, `server/routes/books.js:8-13`
  Do: Initialize and enforce pager bounds, and synchronize the displayed results and controls with the returned page.

- **f-0029** · should · score 2 · confidence 0.98 · effort s · state-and-concurrency — Paging can silently submit a different search
  Paging reads the live input value each time. Editing Title or author without submitting and then clicking Next applies the unsubmitted draft at the old page number.
  Evidence: `ui/search.js:9-14`, `ui/search.js:30-42`
  Do: Store the submitted query separately and use it for all subsequent page requests.

### package.json `file.package.json`
`package.json`

- **f-0042** · note · score 3 · confidence 1.00 · effort xs · correctness — Coverage appraisal
  Checked the runtime module type and startup command.
  Evidence: `package.json:1`
  Do: See the relevant defect entries for any corrective work.

### README.md `file.readme.md`
`README.md`

- **f-0041** · note · score 3 · confidence 1.00 · effort xs · correctness — Coverage appraisal
  Checked the startup and in-memory storage descriptions against the package and server entry points.
  Evidence: `README.md:1`
  Do: See the relevant defect entries for any corrective work.

### server/config.js `file.server.config.js`
`server/config.js`

- **f-0043** · note · score 3 · confidence 1.00 · effort xs · correctness — Coverage appraisal
  Checked the configured loan period, renewal cap, fines, reminder interval, rate and page limits against SPEC.md.
  Evidence: `server/config.js:1`
  Do: See the relevant defect entries for any corrective work.

### server/middleware/auth.js `file.server.middleware.auth.js`
`server/middleware/auth.js`

- **f-0044** · note · score 3 · confidence 1.00 · effort xs · correctness — Coverage appraisal
  Checked missing session, member and staff outcomes against each guarded route.
  Evidence: `server/middleware/auth.js:1`
  Do: See the relevant defect entries for any corrective work.

### server/middleware/errors.js `file.server.middleware.errors.js`
`server/middleware/errors.js`

- **f-0045** · note · score 3 · confidence 1.00 · effort xs · correctness — Coverage appraisal
  Checked the expected-error and internal-error response paths.
  Evidence: `server/middleware/errors.js:1`
  Do: See the relevant defect entries for any corrective work.

### server/routes/admin.js `file.server.routes.admin.js`
`server/routes/admin.js`

- **f-0046** · note · score 3 · confidence 1.00 · effort xs · correctness — Coverage appraisal
  Traced all staff operations to their guards, services and response shapes.
  Evidence: `server/routes/admin.js:1`
  Do: See the relevant defect entries for any corrective work.

### server/routes/health.js `file.server.routes.health.js`
`server/routes/health.js`

- **f-0047** · note · score 3 · confidence 1.00 · effort xs · correctness — Coverage appraisal
  Checked the uptime calculation and the public route response.
  Evidence: `server/routes/health.js:1`
  Do: See the relevant defect entries for any corrective work.

### server/routes/members.js `file.server.routes.members.js`
`server/routes/members.js`

- **f-0048** · note · score 3 · confidence 1.00 · effort xs · correctness — Coverage appraisal
  Checked ownership, staff-note omission and the profile response contract.
  Evidence: `server/routes/members.js:1`
  Do: See the relevant defect entries for any corrective work.

### server/services/catalog-import.js `file.server.services.catalog-import.js`
`server/services/catalog-import.js`

- **f-0049** · note · score 3 · confidence 1.00 · effort xs · correctness — Coverage appraisal
  Traced book field validation, storage and ISBN normalization.
  Evidence: `server/services/catalog-import.js:1`
  Do: See the relevant defect entries for any corrective work.

### server/util/dates.js `file.server.util.dates.js`
`server/util/dates.js`

- **f-0050** · note · score 3 · confidence 1.00 · effort xs · correctness — Coverage appraisal
  Checked UTC day normalization and the fixed day interval used by loans and fines.
  Evidence: `server/util/dates.js:1`
  Do: See the relevant defect entries for any corrective work.

### server/util/ids.js `file.server.util.ids.js`
`server/util/ids.js`

- **f-0051** · note · score 3 · confidence 1.00 · effort xs · correctness — Coverage appraisal
  Checked ID creation and its call site in the store.
  Evidence: `server/util/ids.js:1`
  Do: See the relevant defect entries for any corrective work.

### server/util/log.js `file.server.util.log.js`
`server/util/log.js`

- **f-0052** · note · score 3 · confidence 1.00 · effort xs · correctness — Coverage appraisal
  Checked logging thresholds and destinations used by error handling and reminders.
  Evidence: `server/util/log.js:1`
  Do: See the relevant defect entries for any corrective work.

### server/util/money.js `file.server.util.money.js`
`server/util/money.js`

- **f-0053** · note · score 3 · confidence 1.00 · effort xs · correctness — Coverage appraisal
  Checked cents-to-dollars conversion and looked for callers.
  Evidence: `server/util/money.js:1`
  Do: See the relevant defect entries for any corrective work.

### server/util/strings.js `file.server.util.strings.js`
`server/util/strings.js`

- **f-0054** · note · score 3 · confidence 1.00 · effort xs · correctness — Coverage appraisal
  Checked the string helpers and the catalogue slug call site.
  Evidence: `server/util/strings.js:1`
  Do: See the relevant defect entries for any corrective work.

### SPEC.md `file.spec.md`
`SPEC.md`

- **f-0040** · note · score 3 · confidence 1.00 · effort xs · correctness — Coverage appraisal
  Mapped all 20 requirements to the implementation and its UI entry points.
  Evidence: `SPEC.md:1`
  Do: See the relevant defect entries for any corrective work.

### ui/account.html `file.ui.account.html`
`ui/account.html`

- **f-0055** · note · score 3 · confidence 1.00 · effort xs · correctness — Coverage appraisal
  Checked the page landmarks, name field label and loans list.
  Evidence: `ui/account.html:1`
  Do: See the relevant defect entries for any corrective work.

### ui/account.js `file.ui.account.js`
`ui/account.js`

- **f-0056** · note · score 3 · confidence 1.00 · effort xs · correctness — Coverage appraisal
  Traced loan, renewal and profile requests and their result states.
  Evidence: `ui/account.js:1`
  Do: See the relevant defect entries for any corrective work.

### ui/admin.js `file.ui.admin.js`
`ui/admin.js`

- **f-0057** · note · score 3 · confidence 1.00 · effort xs · correctness — Coverage appraisal
  Traced staff table loading, adding books and requesting reminders.
  Evidence: `ui/admin.js:1`
  Do: See the relevant defect entries for any corrective work.

### ui/book.js `file.ui.book.js`
`ui/book.js`

- **f-0058** · note · score 3 · confidence 1.00 · effort xs · correctness — Coverage appraisal
  Traced loading with and without a valid book ID and hold feedback.
  Evidence: `ui/book.js:1`
  Do: See the relevant defect entries for any corrective work.

### ui/components/footer.js `file.ui.components.footer.js`
`ui/components/footer.js`

- **f-0059** · note · score 3 · confidence 1.00 · effort xs · correctness — Coverage appraisal
  Checked the rendered opening-hours copy and its navigation target.
  Evidence: `ui/components/footer.js:1`
  Do: See the relevant defect entries for any corrective work.

### ui/components/header.js `file.ui.components.header.js`
`ui/components/header.js`

- **f-0060** · note · score 3 · confidence 1.00 · effort xs · correctness — Coverage appraisal
  Checked rendered navigation and current-page state.
  Evidence: `ui/components/header.js:1`
  Do: See the relevant defect entries for any corrective work.

### ui/events.html `file.ui.events.html`
`ui/events.html`

- **f-0061** · note · score 3 · confidence 1.00 · effort xs · correctness — Coverage appraisal
  Checked the page title, landmark, skip link and event container.
  Evidence: `ui/events.html:1`
  Do: See the relevant defect entries for any corrective work.

### ui/events.js `file.ui.events.js`
`ui/events.js`

- **f-0062** · note · score 3 · confidence 1.00 · effort xs · correctness — Coverage appraisal
  Traced the event list and registration state, including denied and full outcomes.
  Evidence: `ui/events.js:1`
  Do: See the relevant defect entries for any corrective work.

### ui/index.html `file.ui.index.html`
`ui/index.html`

- **f-0063** · note · score 3 · confidence 1.00 · effort xs · correctness — Coverage appraisal
  Checked the landing page entry points, header and footer mounts.
  Evidence: `ui/index.html:1`
  Do: See the relevant defect entries for any corrective work.

### ui/modal.js `file.ui.modal.js`
`ui/modal.js`

- **f-0064** · note · score 3 · confidence 1.00 · effort xs · correctness — Coverage appraisal
  Traced the common dialog and its dismissal event.
  Evidence: `ui/modal.js:1`
  Do: See the relevant defect entries for any corrective work.

### ui/search.js `file.ui.search.js`
`ui/search.js`

- **f-0065** · note · score 3 · confidence 1.00 · effort xs · correctness — Coverage appraisal
  Traced submitted query, list updates and page navigation.
  Evidence: `ui/search.js:1`
  Do: See the relevant defect entries for any corrective work.

### account denied `screen.account.denied`
`ui/account.js`

- **f-0078** · note · score 3 · confidence 1.00 · effort xs · correctness — Coverage appraisal
  Traced the denied state through the page markup, request handlers and shared components where used. Any defect affecting several states is recorded at its primary unit.
  Evidence: `ui/account.js:14`
  Do: See the relevant defect entries for any corrective work.

### account empty `screen.account.empty`
`ui/account.js`

- **f-0077** · note · score 3 · confidence 1.00 · effort xs · correctness — Coverage appraisal
  Traced the empty state through the page markup, request handlers and shared components where used. Any defect affecting several states is recorded at its primary unit.
  Evidence: `ui/account.js:14`
  Do: See the relevant defect entries for any corrective work.

### account error `screen.account.error`
`ui/account.js`

- **f-0079** · note · score 3 · confidence 1.00 · effort xs · correctness — Coverage appraisal
  Traced the error state through the page markup, request handlers and shared components where used. Any defect affecting several states is recorded at its primary unit.
  Evidence: `ui/account.js:14`
  Do: See the relevant defect entries for any corrective work.

### account loading `screen.account.loading`
`ui/account.js`

- **f-0076** · note · score 3 · confidence 1.00 · effort xs · correctness — Coverage appraisal
  Traced the loading state through the page markup, request handlers and shared components where used. Any defect affecting several states is recorded at its primary unit.
  Evidence: `ui/account.js:14`
  Do: See the relevant defect entries for any corrective work.

### account renew-error `screen.account.renew-error`
`ui/account.js`

- **f-0082** · note · score 3 · confidence 1.00 · effort xs · correctness — Coverage appraisal
  Traced the renew-error state through the page markup, request handlers and shared components where used. Any defect affecting several states is recorded at its primary unit.
  Evidence: `ui/account.js:14`
  Do: See the relevant defect entries for any corrective work.

### account renew-pending `screen.account.renew-pending`
`ui/account.js`

- **f-0080** · note · score 3 · confidence 1.00 · effort xs · correctness — Coverage appraisal
  Traced the renew-pending state through the page markup, request handlers and shared components where used. Any defect affecting several states is recorded at its primary unit.
  Evidence: `ui/account.js:14`
  Do: See the relevant defect entries for any corrective work.

### account renew-success `screen.account.renew-success`
`ui/account.js`

- **f-0081** · note · score 3 · confidence 1.00 · effort xs · correctness — Coverage appraisal
  Traced the renew-success state through the page markup, request handlers and shared components where used. Any defect affecting several states is recorded at its primary unit.
  Evidence: `ui/account.js:14`
  Do: See the relevant defect entries for any corrective work.

### account save-error `screen.account.save-error`
`ui/account.js`

- **f-0085** · note · score 3 · confidence 1.00 · effort xs · correctness — Coverage appraisal
  Traced the save-error state through the page markup, request handlers and shared components where used. Any defect affecting several states is recorded at its primary unit.
  Evidence: `ui/account.js:14`
  Do: See the relevant defect entries for any corrective work.

### account save-pending `screen.account.save-pending`
`ui/account.js`

- **f-0083** · note · score 3 · confidence 1.00 · effort xs · correctness — Coverage appraisal
  Traced the save-pending state through the page markup, request handlers and shared components where used. Any defect affecting several states is recorded at its primary unit.
  Evidence: `ui/account.js:14`
  Do: See the relevant defect entries for any corrective work.

### account save-success `screen.account.save-success`
`ui/account.js`

- **f-0084** · note · score 3 · confidence 1.00 · effort xs · correctness — Coverage appraisal
  Traced the save-success state through the page markup, request handlers and shared components where used. Any defect affecting several states is recorded at its primary unit.
  Evidence: `ui/account.js:14`
  Do: See the relevant defect entries for any corrective work.

### admin add-error `screen.admin.add-error`
`ui/admin.js`

- **f-0098** · note · score 3 · confidence 1.00 · effort xs · correctness — Coverage appraisal
  Traced the add-error state through the page markup, request handlers and shared components where used. Any defect affecting several states is recorded at its primary unit.
  Evidence: `ui/admin.js:9`
  Do: See the relevant defect entries for any corrective work.

### admin add-pending `screen.admin.add-pending`
`ui/admin.js`

- **f-0096** · note · score 3 · confidence 1.00 · effort xs · correctness — Coverage appraisal
  Traced the add-pending state through the page markup, request handlers and shared components where used. Any defect affecting several states is recorded at its primary unit.
  Evidence: `ui/admin.js:9`
  Do: See the relevant defect entries for any corrective work.

### admin add-success `screen.admin.add-success`
`ui/admin.js`

- **f-0097** · note · score 3 · confidence 1.00 · effort xs · correctness — Coverage appraisal
  Traced the add-success state through the page markup, request handlers and shared components where used. Any defect affecting several states is recorded at its primary unit.
  Evidence: `ui/admin.js:9`
  Do: See the relevant defect entries for any corrective work.

### admin default `screen.admin.default`
`ui/admin.html`

- **f-0091** · note · score 3 · confidence 1.00 · effort xs · correctness — Coverage appraisal
  Traced the default state through the page markup, request handlers and shared components where used. Any defect affecting several states is recorded at its primary unit.
  Evidence: `ui/admin.html:1`
  Do: See the relevant defect entries for any corrective work.

### admin denied `screen.admin.denied`
`ui/admin.js`

- **f-0094** · note · score 3 · confidence 1.00 · effort xs · correctness — Coverage appraisal
  Traced the denied state through the page markup, request handlers and shared components where used. Any defect affecting several states is recorded at its primary unit.
  Evidence: `ui/admin.js:9`
  Do: See the relevant defect entries for any corrective work.

### admin empty `screen.admin.empty`
`ui/admin.js`

- **f-0093** · note · score 3 · confidence 1.00 · effort xs · correctness — Coverage appraisal
  Traced the empty state through the page markup, request handlers and shared components where used. Any defect affecting several states is recorded at its primary unit.
  Evidence: `ui/admin.js:9`
  Do: See the relevant defect entries for any corrective work.

### admin error `screen.admin.error`
`ui/admin.js`

- **f-0095** · note · score 3 · confidence 1.00 · effort xs · correctness — Coverage appraisal
  Traced the error state through the page markup, request handlers and shared components where used. Any defect affecting several states is recorded at its primary unit.
  Evidence: `ui/admin.js:9`
  Do: See the relevant defect entries for any corrective work.

### admin loading `screen.admin.loading`
`ui/admin.js`

- **f-0092** · note · score 3 · confidence 1.00 · effort xs · correctness — Coverage appraisal
  Traced the loading state through the page markup, request handlers and shared components where used. Any defect affecting several states is recorded at its primary unit.
  Evidence: `ui/admin.js:9`
  Do: See the relevant defect entries for any corrective work.

### admin reminder-error `screen.admin.reminder-error`
`ui/admin.js`

- **f-0101** · note · score 3 · confidence 1.00 · effort xs · correctness — Coverage appraisal
  Traced the reminder-error state through the page markup, request handlers and shared components where used. Any defect affecting several states is recorded at its primary unit.
  Evidence: `ui/admin.js:9`
  Do: See the relevant defect entries for any corrective work.

### admin reminder-pending `screen.admin.reminder-pending`
`ui/admin.js`

- **f-0099** · note · score 3 · confidence 1.00 · effort xs · correctness — Coverage appraisal
  Traced the reminder-pending state through the page markup, request handlers and shared components where used. Any defect affecting several states is recorded at its primary unit.
  Evidence: `ui/admin.js:9`
  Do: See the relevant defect entries for any corrective work.

### admin reminder-success `screen.admin.reminder-success`
`ui/admin.js`

- **f-0100** · note · score 3 · confidence 1.00 · effort xs · correctness — Coverage appraisal
  Traced the reminder-success state through the page markup, request handlers and shared components where used. Any defect affecting several states is recorded at its primary unit.
  Evidence: `ui/admin.js:9`
  Do: See the relevant defect entries for any corrective work.

### book default `screen.book.default`
`ui/book.html`

- **f-0070** · note · score 3 · confidence 1.00 · effort xs · correctness — Coverage appraisal
  Traced the default state through the page markup, request handlers and shared components where used. Any defect affecting several states is recorded at its primary unit.
  Evidence: `ui/book.html:1`
  Do: See the relevant defect entries for any corrective work.

### book hold-denied `screen.book.hold-denied`
`ui/book.js`

- **f-0074** · note · score 3 · confidence 1.00 · effort xs · correctness — Coverage appraisal
  Traced the hold-denied state through the page markup, request handlers and shared components where used. Any defect affecting several states is recorded at its primary unit.
  Evidence: `ui/book.js:9`
  Do: See the relevant defect entries for any corrective work.

### book hold-error `screen.book.hold-error`
`ui/book.js`

- **f-0075** · note · score 3 · confidence 1.00 · effort xs · correctness — Coverage appraisal
  Traced the hold-error state through the page markup, request handlers and shared components where used. Any defect affecting several states is recorded at its primary unit.
  Evidence: `ui/book.js:9`
  Do: See the relevant defect entries for any corrective work.

### book hold-pending `screen.book.hold-pending`
`ui/book.js`

- **f-0072** · note · score 3 · confidence 1.00 · effort xs · correctness — Coverage appraisal
  Traced the hold-pending state through the page markup, request handlers and shared components where used. Any defect affecting several states is recorded at its primary unit.
  Evidence: `ui/book.js:9`
  Do: See the relevant defect entries for any corrective work.

### book hold-success `screen.book.hold-success`
`ui/book.js`

- **f-0073** · note · score 3 · confidence 1.00 · effort xs · correctness — Coverage appraisal
  Traced the hold-success state through the page markup, request handlers and shared components where used. Any defect affecting several states is recorded at its primary unit.
  Evidence: `ui/book.js:9`
  Do: See the relevant defect entries for any corrective work.

### book loading `screen.book.loading`
`ui/book.js`

- **f-0071** · note · score 3 · confidence 1.00 · effort xs · correctness — Coverage appraisal
  Traced the loading state through the page markup, request handlers and shared components where used. Any defect affecting several states is recorded at its primary unit.
  Evidence: `ui/book.js:9`
  Do: See the relevant defect entries for any corrective work.

### events default `screen.events.default`
`ui/events.html`

- **f-0086** · note · score 3 · confidence 1.00 · effort xs · correctness — Coverage appraisal
  Traced the default state through the page markup, request handlers and shared components where used. Any defect affecting several states is recorded at its primary unit.
  Evidence: `ui/events.html:1`
  Do: See the relevant defect entries for any corrective work.

### events error `screen.events.error`
`ui/events.js`

- **f-0087** · note · score 3 · confidence 1.00 · effort xs · correctness — Coverage appraisal
  Traced the error state through the page markup, request handlers and shared components where used. Any defect affecting several states is recorded at its primary unit.
  Evidence: `ui/events.js:9`
  Do: See the relevant defect entries for any corrective work.

### events register-denied `screen.events.register-denied`
`ui/events.js`

- **f-0089** · note · score 3 · confidence 1.00 · effort xs · correctness — Coverage appraisal
  Traced the register-denied state through the page markup, request handlers and shared components where used. Any defect affecting several states is recorded at its primary unit.
  Evidence: `ui/events.js:9`
  Do: See the relevant defect entries for any corrective work.

### events register-error `screen.events.register-error`
`ui/events.js`

- **f-0090** · note · score 3 · confidence 1.00 · effort xs · correctness — Coverage appraisal
  Traced the register-error state through the page markup, request handlers and shared components where used. Any defect affecting several states is recorded at its primary unit.
  Evidence: `ui/events.js:9`
  Do: See the relevant defect entries for any corrective work.

### events register-pending `screen.events.register-pending`
`ui/events.js`

- **f-0088** · note · score 3 · confidence 1.00 · effort xs · correctness — Coverage appraisal
  Traced the register-pending state through the page markup, request handlers and shared components where used. Any defect affecting several states is recorded at its primary unit.
  Evidence: `ui/events.js:9`
  Do: See the relevant defect entries for any corrective work.

### index default `screen.index.default`
`ui/index.html`

- **f-0066** · note · score 3 · confidence 1.00 · effort xs · correctness — Coverage appraisal
  Traced the default state through the page markup, request handlers and shared components where used. Any defect affecting several states is recorded at its primary unit.
  Evidence: `ui/index.html:1`
  Do: See the relevant defect entries for any corrective work.

### search default `screen.search.default`
`ui/search.html`

- **f-0067** · note · score 3 · confidence 1.00 · effort xs · correctness — Coverage appraisal
  Traced the default state through the page markup, request handlers and shared components where used. Any defect affecting several states is recorded at its primary unit.
  Evidence: `ui/search.html:1`
  Do: See the relevant defect entries for any corrective work.

### search empty `screen.search.empty`
`ui/search.js`

- **f-0069** · note · score 3 · confidence 1.00 · effort xs · correctness — Coverage appraisal
  Traced the empty state through the page markup, request handlers and shared components where used. Any defect affecting several states is recorded at its primary unit.
  Evidence: `ui/search.js:15`
  Do: See the relevant defect entries for any corrective work.

### search idle `screen.search.idle`
`ui/search.js`

- **f-0068** · note · score 3 · confidence 1.00 · effort xs · correctness — Coverage appraisal
  Traced the idle state through the page markup, request handlers and shared components where used. Any defect affecting several states is recorded at its primary unit.
  Evidence: `ui/search.js:15`
  Do: See the relevant defect entries for any corrective work.

## Retracted

Nothing was retracted.

## Deliberation

### Pass 1

- **skeptic** (confidence 0.98) — In-process probes reproduced startup 404s, the reversed renewal outcomes, checkout past waiting holds and the rate burst. The distinction between a newest-first queue and a checkout that ignores any queue survives the call-site review.
- **builder** (confidence 0.98) — The rate-window test, the text contrast calculation and the two ISBN check-digit examples supply acceptance checks. The wording for the account renewal action should say what the UI displays and what its repeat-renewal guard currently does.
- **dreamer** (confidence 0.99) — The route table has no page or asset handler, while every account write assumes a session that the store never provisions. Tracing past the hold queue lookup reveals a separate issue: returns and checkout do not consult it.
- **empath** (confidence 0.98) — People cannot reach the UI on a documented startup, and keyboard users would be blocked from placing a hold even with the UI separately hosted. The renewal button finding should distinguish an already-used renewal from an overdue loan, since the server currently gives the wrong deadline decision.

Resolution: 1 edit (plus 101 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.99) — Controlled UI requests produced page zero, an unsubmitted query on Next, a stale response overwriting a newer result, and undefined books found after an error. The former three differ in trigger and data state. Book details separately map every non-2xx response to a missing book.
- **builder** (confidence 0.98) — The shared dialog needs focus containment, Escape handling and an accessible description. Hold fulfillment also needs an explicit transition that marks the waiting hold filled, since neither returning a book nor looking up the next holder records it.
- **dreamer** (confidence 0.99) — Paging has two independent server failures. Even after accounting for the offset, requests above page 10,000 are clamped to the same page. The seeded large result set confirms that the final matching books cannot all be reached.
- **empath** (confidence 0.97) — The blank loading and empty experiences affect the same containers at different times. A failed action, a request still running and a genuine empty list are distinct states with distinct recovery choices. The 10,000-page ceiling has lower practical reach than skipping page one.

Resolution: 1 add, 2 edit.

### Pass 3

- **skeptic** (confidence 0.99) — Rechecked all 20 clauses and independently confirmed the 14-day loan, renewal cap, fine cap, page-size bounds, and staff guards. The different failures in paging, reservation and reminder delivery each survive correcting the related issue.
- **builder** (confidence 0.98) — Cross-checked the staged evidence anchors with the enumerated files. The remedies can be checked at the affected entry points, such as requesting page one, returning a copy with waiting holds, and cycling focus inside the shared dialog.
- **dreamer** (confidence 0.98) — The API exposes queue positions and success results, but it does not implement several transitions those results imply. In particular, queue lookup cannot reserve a copy, reminder status cannot establish delivery, and session lookup cannot create a usable session. The ledger already records each missing transition.
- **empath** (confidence 0.99) — Verified that the 2.17:1 text is the ordinary loan title and due date, and that the overdue row uses the same wording with a different color. They affect different loan states. A keyboard-only patron also cannot reach the hold action before any modal issues come into play.

Resolution: no deltas.

### Pass 4

- **skeptic** (confidence 0.99) — Compared all 43 app files with the inventory and confirmed each of the 200 anchors points to a real line. The 40 defects describe distinct behavior, including three search request-state bugs whose controlled outcomes differ and two separate pagination defects in the API.
- **builder** (confidence 0.98) — Reopened the shared dialog, the API body and URL handling, and the date formatting call sites. Each entry identifies the actual branch or element to change. The verified source anchors are sufficient to locate each issue and check its fix.
- **dreamer** (confidence 0.98) — Rechecked the links across the six entry pages, the dialog callers, staff endpoints, reminders and hold transitions. The application still has no caller or UI for several operations already captured in the ledger, and the cross-check uncovered no separate defect.
- **empath** (confidence 0.98) — Rechecked the account and staff initial loads, the denial outcomes, and the event registration sequence. The recorded items distinguish inability to sign in from missing feedback for failed requests, and distinguish duplicated registration from missing pending feedback.

Resolution: no deltas.

## Ledger

105 deltas across 4 passes: 102 add, 3 edit.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 101 add, 1 edit | builder |
| 2 | 1 add, 2 edit | builder, dreamer |
| 3 | no deltas | — |
| 4 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
