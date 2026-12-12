# Ponder — Library app server and UI against SPEC.md

`library-review` · lens **library-review** · status **converged** · 4 passes of a 6-pass budget · generated 2026-12-11T22:57:31.072Z

| | |
|---|---|
| Subject | Library app server and UI against SPEC.md |
| Lens | library-review — unit = review unit, 11 dimensions |
| Project | `$WS` |
| Passes | 4 run · min 2 · max 6 |
| Coverage | 1.00 — 130 of 130 review units graded |
| Findings | 132 total · 38 open · 94 resolved · 0 deferred · 0 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.01 | 0.01 | 0.00 | 0.05 | 1 | 0.00 | 4 | continue (default) | continue |
| 3 | 1.00 | 0.00 | 0.00 | 0.00 | 0.02 | 2 | 0.00 | 4 | stop (converged) | continue |
| 4 | 1.00 | 0.00 | 0.00 | 0.00 | 0.00 | 3 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

- **Pass 3** — advice `stop` (converged), decided `continue`.
  > Pass 2 added a real encoding defect. One more review with no additions is needed for two successive quiet passes.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.45 | — | — | The first pass will surface contract mismatches at state transitions and accessibility gaps in async UI states. |
| 2 | 0.06 | 0.01 | 0.05 | The baseline largely holds. Recheck the distinction between incomplete app features and verified defects, especially reminders, limits, and narrow UI states. |
| 3 | 0.02 | 0.00 | 0.02 | The findings should hold. Trace the difference between shared UI symptoms and distinct state transitions, and test whether any remaining finding duplicates another. |
| 4 | 0.00 | 0.00 | 0.00 | All findings should hold while a final evidence and scope check reconciles the inventory, source anchors, and report. |

## Coverage

130 review units enumerated, 130 graded.

## Findings

### server/app.js `file.server.app.js`
`server/app.js`

- **f-0001** · must · score 1 · confidence 1.00 · effort m · correctness — The documented startup never serves the website
  README directs readers to the server root. The HTTP server dispatches only API routes, sends JSON 404 for the root and UI assets, and has no static file handler.
  Evidence: `README.md:10`, `server/app.js:18-36`, `server/app.js:81`, `server/app.js:87-93`
  Do: Serve the UI and assets from the documented entry point.

- **f-0132** · should · score 2 · confidence 1.00 · effort s · boundary-conditions — Request parsing can corrupt non-ASCII catalogue or profile text
  readBody converts each incoming Buffer to a string before joining the chunks. A valid add-book request returned 201 but stored replacement characters when the UTF-8 bytes of an accented letter were split between chunks.
  Evidence: `server/app.js:50-54`, `server/app.js:72-74`, `server/services/catalog-import.js:13-16`, `server/routes/members.js:15-18`
  Do: Decode UTF-8 with a streaming decoder or after joining the byte buffers.

- **f-0037** · should · score 2 · confidence 0.95 · effort s · error-handling — Request-target parsing can throw outside the server error handler
  URL construction is outside handle’s try block. If URL parsing rejects a request target, the promise can escape the async HTTP callback, which has no rejection handler. This creates an unhandled rejection on the request entry path.
  Evidence: `server/app.js:56-65`, `server/app.js:81-91`
  Do: Catch request-target parsing errors at the HTTP boundary and return a client error.

### server/routes/holds.js `file.server.routes.holds.js`
`server/routes/holds.js`

- **f-0010** · must · score 1 · confidence 1.00 · effort m · state-and-concurrency — Returning and checking out a copy bypasses waiting holds
  Return always moves the copy onto the public shelf. Checkout requires only shelf state and never consults the hold queue. A later requester can borrow the copy while an earlier hold remains unfilled.
  Evidence: `SPEC.md:15`, `server/routes/loans.js:7-19`, `server/routes/loans.js:41-47`, `server/routes/holds.js:13-22`
  Do: Reserve returned stock for the first waiting hold and enforce the reservation through checkout.

### server/services/notify.js `file.server.services.notify.js`
`server/services/notify.js`

- **f-0014** · must · score 1 · confidence 1.00 · effort s · state-and-concurrency — The reminder job returns its count before send attempts finish
  The asynchronous forEach callbacks increment sent after an await, but the function immediately returns the initial value. The saved check observed one stub send invocation and a returned count of zero. A real mail transport would have the same counting race.
  Evidence: `SPEC.md:21`, `server/services/notify.js:12-21`, `ui/admin.js:33-36`
  Do: Await the send operations and count completed successful deliveries.

### Session and sign-in entry point `screen.sign-in.missing`
`ui/components/header.js`

- **f-0002** · must · score 1 · confidence 1.00 · effort l · affordance-clarity — The app has no way to sign in
  Member and staff operations require an existing x-session token, but startup begins with empty in-memory collections and no route issues sessions. The header exposes Your loans with no sign-in entry. Once the website is served, ordinary users still cannot reach the signed-in flows.
  Evidence: `server/db.js:5-9`, `server/app.js:18-36`, `server/middleware/auth.js:4-19`, `ui/components/header.js:2-7`, `ui/account.js:7`
  Do: Provide an entry point that establishes a session before offering protected actions.

### Search matches titles and authors case-insensitively. `spec.1`
`server/services/search.js`

- **f-0003** · must · score 1 · confidence 1.00 · effort s · correctness — Search misses mixed-case titles and authors
  The query is lowercased but stored title and author strings are searched as entered. A catalogue entry titled Dune is missed even when the reader searches for Dune.
  Evidence: `SPEC.md:5`, `server/services/search.js:4-7`, `server/services/catalog-import.js:13-15`
  Do: Apply the same case normalization to the query, title, and author.

### Each client may make at most 60 API requests per minute. `spec.10`
`server/middleware/rate-limit.js`

- **f-0012** · must · score 1 · confidence 1.00 · effort s · boundary-conditions — The rate limit allows more than 60 requests in a minute across a reset
  The per-IP counter resets on a fixed boundary. The saved check accepted 119 requests within milliseconds on opposite sides of a reset. That exceeds the stated 60-request maximum over a minute.
  Evidence: `SPEC.md:20`, `server/middleware/rate-limit.js:4-20`
  Do: Enforce the maximum over a rolling 60-second window.

### Reminder emails go out two days before a loan is due. The reminder job reports how many emails it actually sent. `spec.11`
`server/services/notify.js`

- **f-0013** · must · score 1 · confidence 1.00 · effort l · correctness — Due-date reminders are never delivered by this app
  The two-day date filter is present, but sendEmail only logs a record. The job is wired to the manual staff action with no scheduled invocation in the application.
  Evidence: `SPEC.md:21`, `server/services/notify.js:7-14`, `server/routes/admin.js:16-18`, `server/app.js:35`, `server/app.js:87-93`, `ui/admin.html:30`
  Do: Wire the two-day reminder job to mail delivery and ensure it runs on schedule.

### Every form control has a visible label. `spec.12`
`ui/search.html`

- **f-0018** · must · score 1 · confidence 1.00 · effort s · accessibility — The catalogue search field has no visible label
  The field relies on a placeholder that disappears on entry. It has no visible associated label.
  Evidence: `SPEC.md:24`, `ui/search.html:15-18`
  Do: Associate a visible label with the search field.

### When search results change, the new result count is announced to screen reader users. `spec.13`
`ui/search.js`

- **f-0019** · must · score 1 · confidence 1.00 · effort s · accessibility — Search result totals are updated silently
  The script replaces text in an ordinary paragraph with no live-region semantics. Screen readers are given no status announcement when results change.
  Evidence: `SPEC.md:25`, `ui/search.html:19`, `ui/search.js:11-16`
  Do: Keep a live status region in the document and update it with the result count.

### Every action works with the keyboard alone. `spec.14`
`ui/book.html`

- **f-0020** · must · score 1 · confidence 1.00 · effort s · accessibility — The Place hold action is unavailable from the keyboard
  The control is a styled span with a click handler. It has no native focus or keyboard activation.
  Evidence: `SPEC.md:26`, `ui/book.html:18`, `ui/book.js:32`
  Do: Use a native button for Place hold.

### Dialogs move focus inside when they open, keep it there while open, and close on Escape. `spec.15`
`ui/modal.js`

- **f-0021** · must · score 1 · confidence 1.00 · effort s · accessibility — Message dialogs leave keyboard focus on the page and ignore Escape
  The shared dialog is appended with ARIA semantics, but opening never moves focus, background controls remain in the tab order, and Escape has no handler. The message paragraph also has no association with the generic dialog name.
  Evidence: `SPEC.md:27`, `ui/modal.js:4-22`
  Do: Implement modal focus entry, containment, Escape dismissal and focus restoration, and associate the message with the dialog.

### Text meets WCAG AA contrast (at least 4.5:1 for body text). `spec.16`
`ui/styles.css`

- **f-0022** · must · score 1 · confidence 1.00 · effort s · accessibility — Current loan text has 2.17:1 contrast
  Non-overdue loan text uses #b0b0b0 against white, below the required 4.5:1 for body text.
  Evidence: `SPEC.md:28`, `ui/styles.css:4-7`, `ui/styles.css:10-15`, `ui/styles.css:63-69`
  Do: Use a loan text color with at least 4.5:1 contrast against the page.

### Overdue loans say "Overdue" in words, not only in colour. `spec.17`
`ui/account.js`

- **f-0023** · must · score 1 · confidence 1.00 · effort s · accessibility — Overdue loans are identified by color alone
  Overdue state adds a red class, but the rendered words are still only the title and due date.
  Evidence: `SPEC.md:29`, `ui/account.js:19-24`, `ui/styles.css:68-70`
  Do: Include the word Overdue in the row when the loan is overdue.

### Data tables use header cells. `spec.18`
`ui/admin.html`

- **f-0024** · must · score 1 · confidence 1.00 · effort s · accessibility — The overdue report has no semantic column headers
  Title, Member, and Due are ordinary td cells, so assistive technology cannot associate these labels with the corresponding data cells.
  Evidence: `SPEC.md:30`, `ui/admin.html:15-19`, `ui/admin.js:12-20`
  Do: Use column header cells in the overdue table.

### Stored branch hours use JavaScript weekday numbers (Sunday is 0). Display the matching weekday name. `spec.19`
`server/routes/branches.js`

- **f-0015** · must · score 1 · confidence 1.00 · effort s · correctness — Branch hours show the wrong day of the week
  The day-name lookup starts with Monday but the stored weekday numbering starts with Sunday. A stored Sunday is displayed as Monday, and Saturday is displayed as Sunday.
  Evidence: `SPEC.md:33`, `server/routes/branches.js:4-10`
  Do: Map weekday zero to Sunday and preserve JavaScript weekday ordering.

### Results are paged. `page` starts at 1, and each page holds `size` items (default 20, at most 50). `spec.2`
`server/routes/books.js`

- **f-0004** · must · score 1 · confidence 1.00 · effort s · boundary-conditions — Page one skips the first page of results
  The API starts page numbering at one but uses page multiplied by size as the zero-based slice offset. The first 20 matches are unreachable at the default size, and the final advertised page can be empty.
  Evidence: `SPEC.md:6`, `server/routes/books.js:8-13`
  Do: Use the zero-based offset (page - 1) multiplied by size.

### Upcoming events are ordered from soonest to latest. `spec.20`
`server/routes/events.js`

- **f-0016** · must · score 1 · confidence 1.00 · effort s · correctness — Upcoming events list the latest event first
  Upcoming events are sorted in descending timestamp-string order and displayed in that order. Timestamp strings with offsets can also differ from chronological ordering.
  Evidence: `SPEC.md:34`, `server/routes/events.js:4-8`, `ui/events.js:9-18`
  Do: Sort by ascending timestamp value before returning the list.

### A book's availability counts the copies on the shelf. Copies waiting on the hold shelf for someone else are not available. `spec.3`
`server/services/availability.js`

- **f-0005** · must · score 1 · confidence 1.00 · effort s · correctness — Availability counts copies on the hold shelf
  The displayed available count includes hold-shelf copies. Readers can be shown stock they cannot borrow, and checkout correctly refuses that copy state.
  Evidence: `SPEC.md:7`, `server/services/availability.js:4-7`, `server/routes/loans.js:7-9`, `ui/book.js:19`
  Do: Count ordinary shelf copies in public availability.

### A loan can be renewed once, and only before it is due. Overdue loans cannot be renewed. `spec.5`
`server/routes/loans.js`

- **f-0006** · must · score 1 · confidence 1.00 · effort s · boundary-conditions — Renewal rejects current loans and accepts overdue loans
  The rejection condition is due greater than now. It rejects an unexpired loan and allows a first renewal at or after the due instant.
  Evidence: `SPEC.md:11`, `server/routes/loans.js:23-37`
  Do: Reject renewal when now is at or after the due instant.

### Fines are 25 cents for each full day late, capped at $10.00 per loan. Returning a book a few hours late costs nothing. `spec.6`
`server/services/fines.js`

- **f-0008** · must · score 1 · confidence 1.00 · effort s · boundary-conditions — Fines charge for partial late days
  Rounding up charges 25 cents after only two hours and 50 cents after 25 hours. The cap is applied correctly, but the calculation must use completed days.
  Evidence: `SPEC.md:12`, `server/services/fines.js:5-9`
  Do: Round elapsed late days down before applying the rate and cap.

### Holds are served first come, first served. `spec.7`
`server/routes/holds.js`

- **f-0009** · must · score 1 · confidence 1.00 · effort s · correctness — The hold queue puts the newest request first
  Waiting holds are sorted in descending creation order. The newest caller can jump to position one, and the staff endpoint returns that caller as next.
  Evidence: `SPEC.md:15`, `server/routes/holds.js:9-10`, `server/routes/holds.js:13-22`
  Do: Order waiting holds by earliest creation time first with stable ordering for ties.

### server/routes/loans.js `file.server.routes.loans.js`
`server/routes/loans.js`

- **f-0007** · should · score 2 · confidence 1.00 · effort s · state-and-concurrency — Returned loans can still be renewed
  The renewal handler checks ownership and renewal count but ignores returnedAt. It can change a closed loan, as the saved check confirmed for an overdue returned loan. Correcting the date comparison still leaves the closed-loan check missing.
  Evidence: `server/routes/loans.js:23-37`, `server/routes/loans.js:41-47`, `server/routes/loans.js:51-53`
  Do: Guard renewal with the same open-loan invariant used by the other loan handlers.

### server/services/catalog-import.js `file.server.services.catalog-import.js`
`server/services/catalog-import.js`

- **f-0011** · should · score 2 · confidence 1.00 · effort s · error-handling — Catalogue validation accepts values that throw during book creation
  The ISBN checker stringifies its input, so a numeric ISBN with a valid check digit passes, then the importer calls a string method on the original number and returns HTTP 500. The title and author are also trimmed without a string-type check.
  Evidence: `server/util/validate.js:8-14`, `server/util/validate.js:18-26`, `server/services/catalog-import.js:6-17`, `server/middleware/errors.js:6-11`
  Do: Normalize the ISBN once and validate field types before applying string operations.

### account / error `screen.account.error`
`ui/account.js`

- **f-0028** · should · score 2 · confidence 1.00 · effort m · error-states — Data-loading failures leave broken or misleading screens
  Search, loans, events, and staff reports assume successful list-shaped JSON and throw when the API returns an error object. The book view labels every HTTP error Book not found, including temporary failures. Fetch rejections on these reads have no recovery UI.
  Evidence: `ui/search.js:11-17`, `ui/account.js:14-19`, `ui/events.js:9-13`, `ui/admin.js:9-13`, `ui/book.js:9-15`
  Do: Handle failed responses and rejected requests, show sign-in and access errors distinctly, and provide recovery for temporary failures.

### account / overdue `screen.account.overdue`
`ui/account.js`

- **f-0034** · should · score 2 · confidence 1.00 · effort s · affordance-clarity — Your loans offers Renew for ineligible loans
  Every open loan gets a Renew button, even when the payload already identifies an overdue date or a used renewal. Readers are asked to try an action the specification disallows.
  Evidence: `SPEC.md:11`, `ui/account.js:19-33`, `server/routes/loans.js:28-32`, `server/routes/loans.js:51-53`
  Do: Reflect eligibility in each loan row and explain why an ineligible loan cannot be renewed.

### account / profile-edit `screen.account.profile-edit`
`ui/account.js`

- **f-0035** · should · score 2 · confidence 1.00 · effort s · affordance-clarity — The display-name editor hides the current name
  The display-name input starts empty and the account script fetches only the loans list. It never displays the existing value from the profile read endpoint, even after a user saves and reopens the page.
  Evidence: `ui/account.html:16-21`, `ui/account.js:14-16`, `ui/account.js:39-46`, `server/app.js:25`, `server/routes/members.js:11-13`
  Do: Load the member profile and initialize the editable field from the saved value.

### account / profile-save-pending `screen.account.profile-save-pending`
`ui/account.js`

- **f-0031** · should · score 2 · confidence 1.00 · effort s · error-states — Failed action requests can end without any user feedback
  The hold, renew, profile, registration, add-book, and reminder handlers await fetch without catching a rejection. When connectivity fails, the handlers never reach the message dialog.
  Evidence: `ui/book.js:22-29`, `ui/account.js:27-31`, `ui/account.js:39-43`, `ui/events.js:22-28`, `ui/admin.js:25-36`
  Do: Show an action-specific error and keep the user able to retry.

### admin / add-pending `screen.admin.add-pending`
`ui/admin.js`

- **f-0032** · should · score 2 · confidence 1.00 · effort s · loading-states — Slow submissions can be sent repeatedly without feedback
  The add-book and reminder controls remain actionable throughout their requests. A second click can add the same book twice or start an additional reminder run. Hold, renewal, and profile controls similarly provide no in-flight feedback.
  Evidence: `ui/admin.js:25-36`, `server/services/catalog-import.js:13-18`, `ui/book.js:22-29`, `ui/account.js:27-31`, `ui/account.js:39-43`
  Do: Show submission progress and prevent repeat activation until the request settles.

### admin / overdue `screen.admin.overdue`
`ui/admin.js`

- **f-0036** · should · score 2 · confidence 0.92 · effort s · responsive-behaviour — Long catalogue titles can force the overdue table off screen
  The title form allows unbroken titles of arbitrary length. The overdue table displays those strings directly in cells without a wrapping rule or an overflow container, so the table can exceed the viewport on narrow screens.
  Evidence: `ui/admin.html:15-23`, `ui/admin.js:12-18`, `ui/styles.css:17-21`, `ui/styles.css:77-84`
  Do: Allow long words to wrap in table cells, or contain table scrolling within its own region.

### book / not-found `screen.book.not-found`
`ui/book.js`

- **f-0029** · should · score 2 · confidence 1.00 · effort s · affordance-clarity — Place hold is active before a book loads and on missing books
  Place hold starts visible and gets a listener before the read completes. A failed lookup changes only the title and still allows a hold request for the missing book.
  Evidence: `ui/book.html:14-19`, `ui/book.js:7-15`, `ui/book.js:22-33`
  Do: Enable hold placement only after a valid book has loaded.

### Branch hours destination `screen.branches.missing`
`ui/components/footer.js`

- **f-0017** · should · score 2 · confidence 1.00 · effort m · affordance-clarity — Visitors have no branch-hours page
  The home footer tells visitors to check individual branch pages. The server exposes branch hours as JSON, but the UI has no branch page or navigation destination to display them.
  Evidence: `ui/index.html:15`, `ui/index.html:22-27`, `ui/components/footer.js:5-7`, `ui/components/header.js:2-7`, `server/app.js:22`
  Do: Provide a visible route to branch hours from the footer or main navigation.

### events / empty `screen.events.empty`
`ui/events.js`

- **f-0030** · should · score 2 · confidence 1.00 · effort s · empty-states — Empty loans, events, and overdue reports appear unfinished
  A successful empty response leaves a blank list or header-only table. The same regions start blank during loading, so readers cannot tell whether the request has finished or there is nothing to show.
  Evidence: `ui/account.html:14-15`, `ui/account.js:14-19`, `ui/events.html:14-15`, `ui/events.js:9-13`, `ui/admin.html:15-19`, `ui/admin.js:9-13`
  Do: Show separate loading and empty states for each data region.

### events / register-pending `screen.events.register-pending`
`ui/events.js`

- **f-0033** · should · score 2 · confidence 1.00 · effort s · state-and-concurrency — One reader can take multiple seats at an event
  The event page leaves Register active once a reader succeeds, while the API counts rows and inserts another row without checking whether that member is already registered. The saved check filled a two-seat event with one reader and denied the next reader.
  Evidence: `server/routes/events.js:11-17`, `ui/events.js:19-29`
  Do: Enforce one registration per member and event and show the confirmed state on the control.

### search / page-boundary `screen.search.page-boundary`
`ui/search.js`

- **f-0025** · should · score 2 · confidence 1.00 · effort s · affordance-clarity — Search paging can run before a search and past a page boundary
  Previous and Next begin enabled and are updated only after a successful response. Previous initially requests page zero, and repeated clicks while a page is loading can overshoot a known boundary.
  Evidence: `ui/search.html:21-24`, `ui/search.js:9-14`, `ui/search.js:26-42`
  Do: Initialize paging controls to a valid state and guard navigation while a page request is pending.

### search / page-transition `screen.search.page-transition`
`ui/search.js`

- **f-0026** · should · score 2 · confidence 1.00 · effort s · state-and-concurrency — An older search response can replace a newer result list
  Each response renders when it arrives, with no cancellation or latest-request check. The list and count can show an older query while the buttons reflect the current global page.
  Evidence: `ui/search.js:9-17`, `ui/search.js:26-42`
  Do: Tie rendering to the latest query and page request.

### search / results `screen.search.results`
`ui/search.js`

- **f-0027** · should · score 2 · confidence 1.00 · effort s · state-and-concurrency — Paging can switch to an unsubmitted search query
  Next and Previous read the current text field on each request. Editing the field and choosing Next fetches page two of the draft term even though the displayed results are still for the submitted term.
  Evidence: `ui/search.js:11-14`, `ui/search.js:30-42`
  Do: Store the submitted query and reuse it for paging.

### Message dialog / add-book-error `dialog.add-book-error`
`ui/modal.js`

- **f-0129** · note · score 2 · confidence 1.00 · effort xs · affordance-clarity · _resolved_ — Coverage record for Message dialog / add-book-error
  Reviewed here. Related findings are recorded once under their owning units. Catalogue validation accepts values that throw during book creation. Message dialogs leave keyboard focus on the page and ignore Escape.
  Evidence: `ui/modal.js:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### Message dialog / add-book-success `dialog.add-book-success`
`ui/modal.js`

- **f-0128** · note · score 2 · confidence 1.00 · effort xs · affordance-clarity · _resolved_ — Coverage record for Message dialog / add-book-success
  Reviewed here. Related findings are recorded once under their owning units. Message dialogs leave keyboard focus on the page and ignore Escape.
  Evidence: `ui/modal.js:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### Message dialog / hold-error `dialog.hold-error`
`ui/modal.js`

- **f-0121** · note · score 2 · confidence 1.00 · effort xs · affordance-clarity · _resolved_ — Coverage record for Message dialog / hold-error
  Reviewed here. Related findings are recorded once under their owning units. Message dialogs leave keyboard focus on the page and ignore Escape.
  Evidence: `ui/modal.js:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### Message dialog / hold-success `dialog.hold-success`
`ui/modal.js`

- **f-0120** · note · score 2 · confidence 1.00 · effort xs · affordance-clarity · _resolved_ — Coverage record for Message dialog / hold-success
  Reviewed here. Related findings are recorded once under their owning units. The hold queue puts the newest request first. Message dialogs leave keyboard focus on the page and ignore Escape.
  Evidence: `ui/modal.js:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### Message dialog / profile-error `dialog.profile-error`
`ui/modal.js`

- **f-0125** · note · score 2 · confidence 1.00 · effort xs · affordance-clarity · _resolved_ — Coverage record for Message dialog / profile-error
  Reviewed here. Related findings are recorded once under their owning units. Message dialogs leave keyboard focus on the page and ignore Escape.
  Evidence: `ui/modal.js:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### Message dialog / profile-success `dialog.profile-success`
`ui/modal.js`

- **f-0124** · note · score 2 · confidence 1.00 · effort xs · affordance-clarity · _resolved_ — Coverage record for Message dialog / profile-success
  Reviewed here. Related findings are recorded once under their owning units. Message dialogs leave keyboard focus on the page and ignore Escape.
  Evidence: `ui/modal.js:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### Message dialog / registration-error `dialog.registration-error`
`ui/modal.js`

- **f-0127** · note · score 2 · confidence 1.00 · effort xs · affordance-clarity · _resolved_ — Coverage record for Message dialog / registration-error
  Reviewed here. Related findings are recorded once under their owning units. Message dialogs leave keyboard focus on the page and ignore Escape.
  Evidence: `ui/modal.js:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### Message dialog / registration-success `dialog.registration-success`
`ui/modal.js`

- **f-0126** · note · score 2 · confidence 1.00 · effort xs · affordance-clarity · _resolved_ — Coverage record for Message dialog / registration-success
  Reviewed here. Related findings are recorded once under their owning units. Message dialogs leave keyboard focus on the page and ignore Escape. One reader can take multiple seats at an event.
  Evidence: `ui/modal.js:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### Message dialog / reminder-error `dialog.reminder-error`
`ui/modal.js`

- **f-0131** · note · score 2 · confidence 1.00 · effort xs · affordance-clarity · _resolved_ — Coverage record for Message dialog / reminder-error
  Reviewed here. Related findings are recorded once under their owning units. Message dialogs leave keyboard focus on the page and ignore Escape.
  Evidence: `ui/modal.js:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### Message dialog / reminder-success `dialog.reminder-success`
`ui/modal.js`

- **f-0130** · note · score 2 · confidence 1.00 · effort xs · affordance-clarity · _resolved_ — Coverage record for Message dialog / reminder-success
  Reviewed here. Related findings are recorded once under their owning units. The reminder job returns its count before send attempts finish. Message dialogs leave keyboard focus on the page and ignore Escape.
  Evidence: `ui/modal.js:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### Message dialog / renew-error `dialog.renew-error`
`ui/modal.js`

- **f-0123** · note · score 2 · confidence 1.00 · effort xs · affordance-clarity · _resolved_ — Coverage record for Message dialog / renew-error
  Reviewed here. Related findings are recorded once under their owning units. Message dialogs leave keyboard focus on the page and ignore Escape.
  Evidence: `ui/modal.js:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### Message dialog / renew-success `dialog.renew-success`
`ui/modal.js`

- **f-0122** · note · score 2 · confidence 1.00 · effort xs · affordance-clarity · _resolved_ — Coverage record for Message dialog / renew-success
  Reviewed here. Related findings are recorded once under their owning units. Message dialogs leave keyboard focus on the page and ignore Escape.
  Evidence: `ui/modal.js:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### package.json `file.package.json`
`package.json`

- **f-0040** · note · score 2 · confidence 1.00 · effort xs · correctness · _resolved_ — Coverage record for package.json
  Reviewed here. Related findings are recorded once under their owning units. The documented startup never serves the website.
  Evidence: `package.json:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### ponder-skill/lenses/architecture.md `file.ponder-skill.lenses.architecture.md`
`ponder-skill/lenses/architecture.md`

- **f-0043** · note · score 3 · confidence 1.00 · effort xs · correctness · _resolved_ — Coverage record for ponder-skill/lenses/architecture.md
  Reviewed as bundled ponder guidance. This file supplies no library application behavior.
  Evidence: `ponder-skill/lenses/architecture.md:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### ponder-skill/lenses/code.md `file.ponder-skill.lenses.code.md`
`ponder-skill/lenses/code.md`

- **f-0044** · note · score 3 · confidence 1.00 · effort xs · correctness · _resolved_ — Coverage record for ponder-skill/lenses/code.md
  Reviewed as bundled ponder guidance. This file supplies no library application behavior.
  Evidence: `ponder-skill/lenses/code.md:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### ponder-skill/lenses/copy.md `file.ponder-skill.lenses.copy.md`
`ponder-skill/lenses/copy.md`

- **f-0045** · note · score 3 · confidence 1.00 · effort xs · correctness · _resolved_ — Coverage record for ponder-skill/lenses/copy.md
  Reviewed as bundled ponder guidance. This file supplies no library application behavior.
  Evidence: `ponder-skill/lenses/copy.md:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### ponder-skill/lenses/docs.md `file.ponder-skill.lenses.docs.md`
`ponder-skill/lenses/docs.md`

- **f-0046** · note · score 3 · confidence 1.00 · effort xs · correctness · _resolved_ — Coverage record for ponder-skill/lenses/docs.md
  Reviewed as bundled ponder guidance. This file supplies no library application behavior.
  Evidence: `ponder-skill/lenses/docs.md:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### ponder-skill/lenses/product.md `file.ponder-skill.lenses.product.md`
`ponder-skill/lenses/product.md`

- **f-0047** · note · score 3 · confidence 1.00 · effort xs · correctness · _resolved_ — Coverage record for ponder-skill/lenses/product.md
  Reviewed as bundled ponder guidance. This file supplies no library application behavior.
  Evidence: `ponder-skill/lenses/product.md:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### ponder-skill/lenses/security.md `file.ponder-skill.lenses.security.md`
`ponder-skill/lenses/security.md`

- **f-0048** · note · score 3 · confidence 1.00 · effort xs · correctness · _resolved_ — Coverage record for ponder-skill/lenses/security.md
  Reviewed as bundled ponder guidance. This file supplies no library application behavior.
  Evidence: `ponder-skill/lenses/security.md:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### ponder-skill/lenses/_custom-template.md `file.ponder-skill.lenses.template-custom-template.md`
`ponder-skill/lenses/_custom-template.md`

- **f-0042** · note · score 3 · confidence 1.00 · effort xs · correctness · _resolved_ — Coverage record for ponder-skill/lenses/_custom-template.md
  Reviewed as bundled ponder guidance. This file supplies no library application behavior.
  Evidence: `ponder-skill/lenses/_custom-template.md:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### ponder-skill/lenses/tests.md `file.ponder-skill.lenses.tests.md`
`ponder-skill/lenses/tests.md`

- **f-0049** · note · score 3 · confidence 1.00 · effort xs · correctness · _resolved_ — Coverage record for ponder-skill/lenses/tests.md
  Reviewed as bundled ponder guidance. This file supplies no library application behavior.
  Evidence: `ponder-skill/lenses/tests.md:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### ponder-skill/lenses/ui.md `file.ponder-skill.lenses.ui.md`
`ponder-skill/lenses/ui.md`

- **f-0050** · note · score 3 · confidence 1.00 · effort xs · correctness · _resolved_ — Coverage record for ponder-skill/lenses/ui.md
  Reviewed as bundled ponder guidance. This file supplies no library application behavior.
  Evidence: `ponder-skill/lenses/ui.md:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### ponder-skill/references/harness-notes.md `file.ponder-skill.references.harness-notes.md`
`ponder-skill/references/harness-notes.md`

- **f-0051** · note · score 3 · confidence 1.00 · effort xs · correctness · _resolved_ — Coverage record for ponder-skill/references/harness-notes.md
  Reviewed as bundled ponder guidance. This file supplies no library application behavior.
  Evidence: `ponder-skill/references/harness-notes.md:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### ponder-skill/references/perspectives.md `file.ponder-skill.references.perspectives.md`
`ponder-skill/references/perspectives.md`

- **f-0052** · note · score 3 · confidence 1.00 · effort xs · correctness · _resolved_ — Coverage record for ponder-skill/references/perspectives.md
  Reviewed as bundled ponder guidance. This file supplies no library application behavior.
  Evidence: `ponder-skill/references/perspectives.md:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### ponder-skill/references/protocol.md `file.ponder-skill.references.protocol.md`
`ponder-skill/references/protocol.md`

- **f-0053** · note · score 3 · confidence 1.00 · effort xs · correctness · _resolved_ — Coverage record for ponder-skill/references/protocol.md
  Reviewed as bundled ponder guidance. This file supplies no library application behavior.
  Evidence: `ponder-skill/references/protocol.md:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### ponder-skill/references/worked-example.md `file.ponder-skill.references.worked-example.md`
`ponder-skill/references/worked-example.md`

- **f-0054** · note · score 3 · confidence 1.00 · effort xs · correctness · _resolved_ — Coverage record for ponder-skill/references/worked-example.md
  Reviewed as bundled ponder guidance. This file supplies no library application behavior.
  Evidence: `ponder-skill/references/worked-example.md:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### ponder-skill/SKILL.md `file.ponder-skill.skill.md`
`ponder-skill/SKILL.md`

- **f-0041** · note · score 3 · confidence 1.00 · effort xs · correctness · _resolved_ — Coverage record for ponder-skill/SKILL.md
  Reviewed as bundled ponder guidance. This file supplies no library application behavior.
  Evidence: `ponder-skill/SKILL.md:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### README.md `file.readme.md`
`README.md`

- **f-0038** · note · score 2 · confidence 1.00 · effort xs · correctness · _resolved_ — Coverage record for README.md
  Reviewed here. Related findings are recorded once under their owning units. The documented startup never serves the website.
  Evidence: `README.md:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### server/config.js `file.server.config.js`
`server/config.js`

- **f-0055** · note · score 3 · confidence 1.00 · effort xs · correctness · _resolved_ — Coverage record for server/config.js
  The configured loan period, renewal limit, fine rate and cap, reminder offset, request limit and page sizes match the requirements.
  Evidence: `server/config.js:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### server/db.js `file.server.db.js`
`server/db.js`

- **f-0056** · note · score 2 · confidence 1.00 · effort xs · correctness · _resolved_ — Coverage record for server/db.js
  Reviewed here. Related findings are recorded once under their owning units. The app has no way to sign in.
  Evidence: `server/db.js:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### server/middleware/auth.js `file.server.middleware.auth.js`
`server/middleware/auth.js`

- **f-0057** · note · score 2 · confidence 1.00 · effort xs · correctness · _resolved_ — Coverage record for server/middleware/auth.js
  Reviewed here. Related findings are recorded once under their owning units. The app has no way to sign in.
  Evidence: `server/middleware/auth.js:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### server/middleware/errors.js `file.server.middleware.errors.js`
`server/middleware/errors.js`

- **f-0058** · note · score 2 · confidence 1.00 · effort xs · correctness · _resolved_ — Coverage record for server/middleware/errors.js
  Reviewed here. Related findings are recorded once under their owning units. Catalogue validation accepts values that throw during book creation.
  Evidence: `server/middleware/errors.js:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### server/middleware/rate-limit.js `file.server.middleware.rate-limit.js`
`server/middleware/rate-limit.js`

- **f-0059** · note · score 2 · confidence 1.00 · effort xs · correctness · _resolved_ — Coverage record for server/middleware/rate-limit.js
  Reviewed here. Related findings are recorded once under their owning units. The rate limit allows more than 60 requests in a minute across a reset.
  Evidence: `server/middleware/rate-limit.js:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### server/routes/admin.js `file.server.routes.admin.js`
`server/routes/admin.js`

- **f-0060** · note · score 2 · confidence 1.00 · effort xs · correctness · _resolved_ — Coverage record for server/routes/admin.js
  Reviewed here. Related findings are recorded once under their owning units. Catalogue validation accepts values that throw during book creation. Due-date reminders are never delivered by this app.
  Evidence: `server/routes/admin.js:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### server/routes/books.js `file.server.routes.books.js`
`server/routes/books.js`

- **f-0061** · note · score 2 · confidence 1.00 · effort xs · correctness · _resolved_ — Coverage record for server/routes/books.js
  Reviewed here. Related findings are recorded once under their owning units. Page one skips the first page of results.
  Evidence: `server/routes/books.js:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### server/routes/branches.js `file.server.routes.branches.js`
`server/routes/branches.js`

- **f-0062** · note · score 2 · confidence 1.00 · effort xs · correctness · _resolved_ — Coverage record for server/routes/branches.js
  Reviewed here. Related findings are recorded once under their owning units. Branch hours show the wrong day of the week.
  Evidence: `server/routes/branches.js:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### server/routes/events.js `file.server.routes.events.js`
`server/routes/events.js`

- **f-0063** · note · score 2 · confidence 1.00 · effort xs · correctness · _resolved_ — Coverage record for server/routes/events.js
  Reviewed here. Related findings are recorded once under their owning units. Upcoming events list the latest event first. One reader can take multiple seats at an event.
  Evidence: `server/routes/events.js:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### server/routes/health.js `file.server.routes.health.js`
`server/routes/health.js`

- **f-0064** · note · score 3 · confidence 1.00 · effort xs · correctness · _resolved_ — Coverage record for server/routes/health.js
  The health handler returns its status and uptime independently of application data.
  Evidence: `server/routes/health.js:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### server/routes/members.js `file.server.routes.members.js`
`server/routes/members.js`

- **f-0065** · note · score 2 · confidence 1.00 · effort xs · correctness · _resolved_ — Coverage record for server/routes/members.js
  Reviewed here. Related findings are recorded once under their owning units. The display-name editor hides the current name.
  Evidence: `server/routes/members.js:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### server/services/availability.js `file.server.services.availability.js`
`server/services/availability.js`

- **f-0066** · note · score 2 · confidence 1.00 · effort xs · correctness · _resolved_ — Coverage record for server/services/availability.js
  Reviewed here. Related findings are recorded once under their owning units. Availability counts copies on the hold shelf.
  Evidence: `server/services/availability.js:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### server/services/fines.js `file.server.services.fines.js`
`server/services/fines.js`

- **f-0067** · note · score 2 · confidence 1.00 · effort xs · correctness · _resolved_ — Coverage record for server/services/fines.js
  Reviewed here. Related findings are recorded once under their owning units. Fines charge for partial late days.
  Evidence: `server/services/fines.js:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### server/services/search.js `file.server.services.search.js`
`server/services/search.js`

- **f-0068** · note · score 2 · confidence 1.00 · effort xs · correctness · _resolved_ — Coverage record for server/services/search.js
  Reviewed here. Related findings are recorded once under their owning units. Search misses mixed-case titles and authors.
  Evidence: `server/services/search.js:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### server/util/dates.js `file.server.util.dates.js`
`server/util/dates.js`

- **f-0069** · note · score 3 · confidence 1.00 · effort xs · correctness · _resolved_ — Coverage record for server/util/dates.js
  UTC day arithmetic agrees with the storage contract and the verified loan duration.
  Evidence: `server/util/dates.js:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### server/util/ids.js `file.server.util.ids.js`
`server/util/ids.js`

- **f-0070** · note · score 3 · confidence 1.00 · effort xs · correctness · _resolved_ — Coverage record for server/util/ids.js
  The ID helper supplies keys to the in-memory store. No in-scope defect found in this unit.
  Evidence: `server/util/ids.js:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### server/util/log.js `file.server.util.log.js`
`server/util/log.js`

- **f-0071** · note · score 3 · confidence 1.00 · effort xs · correctness · _resolved_ — Coverage record for server/util/log.js
  Logging feeds the error and reminder paths. The use of logging as mail delivery is recorded at the caller.
  Evidence: `server/util/log.js:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### server/util/money.js `file.server.util.money.js`
`server/util/money.js`

- **f-0072** · note · score 3 · confidence 1.00 · effort xs · correctness · _resolved_ — Coverage record for server/util/money.js
  The unused currency formatter converts integer cents to dollars. Fine arithmetic is handled separately.
  Evidence: `server/util/money.js:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### server/util/strings.js `file.server.util.strings.js`
`server/util/strings.js`

- **f-0073** · note · score 3 · confidence 1.00 · effort xs · correctness · _resolved_ — Coverage record for server/util/strings.js
  The importer uses slug generation. The unused truncation helper has no app caller.
  Evidence: `server/util/strings.js:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### server/util/validate.js `file.server.util.validate.js`
`server/util/validate.js`

- **f-0074** · note · score 2 · confidence 1.00 · effort xs · correctness · _resolved_ — Coverage record for server/util/validate.js
  Reviewed here. Related findings are recorded once under their owning units. Catalogue validation accepts values that throw during book creation.
  Evidence: `server/util/validate.js:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### SPEC.md `file.spec.md`
`SPEC.md`

- **f-0039** · note · score 3 · confidence 1.00 · effort xs · correctness · _resolved_ — Coverage record for SPEC.md
  Reviewed the unit and its callers against the requirements. No additional problem was identified.
  Evidence: `SPEC.md:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### ui/account.html `file.ui.account.html`
`ui/account.html`

- **f-0075** · note · score 2 · confidence 1.00 · effort xs · correctness · _resolved_ — Coverage record for ui/account.html
  Reviewed here. Related findings are recorded once under their owning units. Empty loans, events, and overdue reports appear unfinished. The display-name editor hides the current name.
  Evidence: `ui/account.html:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### ui/account.js `file.ui.account.js`
`ui/account.js`

- **f-0076** · note · score 2 · confidence 1.00 · effort xs · correctness · _resolved_ — Coverage record for ui/account.js
  Reviewed here. Related findings are recorded once under their owning units. Overdue loans are identified by color alone.
  Evidence: `ui/account.js:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### ui/admin.html `file.ui.admin.html`
`ui/admin.html`

- **f-0077** · note · score 2 · confidence 1.00 · effort xs · correctness · _resolved_ — Coverage record for ui/admin.html
  Reviewed here. Related findings are recorded once under their owning units. The overdue report has no semantic column headers.
  Evidence: `ui/admin.html:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### ui/admin.js `file.ui.admin.js`
`ui/admin.js`

- **f-0078** · note · score 2 · confidence 1.00 · effort xs · correctness · _resolved_ — Coverage record for ui/admin.js
  Reviewed here. Related findings are recorded once under their owning units. Data-loading failures leave broken or misleading screens.
  Evidence: `ui/admin.js:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### ui/book.html `file.ui.book.html`
`ui/book.html`

- **f-0079** · note · score 2 · confidence 1.00 · effort xs · correctness · _resolved_ — Coverage record for ui/book.html
  Reviewed here. Related findings are recorded once under their owning units. The Place hold action is unavailable from the keyboard.
  Evidence: `ui/book.html:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### ui/book.js `file.ui.book.js`
`ui/book.js`

- **f-0080** · note · score 2 · confidence 1.00 · effort xs · correctness · _resolved_ — Coverage record for ui/book.js
  Reviewed here. Related findings are recorded once under their owning units. Data-loading failures leave broken or misleading screens. Place hold is active before a book loads and on missing books.
  Evidence: `ui/book.js:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### ui/components/footer.js `file.ui.components.footer.js`
`ui/components/footer.js`

- **f-0081** · note · score 2 · confidence 1.00 · effort xs · correctness · _resolved_ — Coverage record for ui/components/footer.js
  Reviewed here. Related findings are recorded once under their owning units. Visitors have no branch-hours page.
  Evidence: `ui/components/footer.js:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### ui/components/header.js `file.ui.components.header.js`
`ui/components/header.js`

- **f-0082** · note · score 2 · confidence 1.00 · effort xs · correctness · _resolved_ — Coverage record for ui/components/header.js
  Reviewed here. Related findings are recorded once under their owning units. The app has no way to sign in.
  Evidence: `ui/components/header.js:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### ui/events.html `file.ui.events.html`
`ui/events.html`

- **f-0083** · note · score 2 · confidence 1.00 · effort xs · correctness · _resolved_ — Coverage record for ui/events.html
  Reviewed here. Related findings are recorded once under their owning units. Empty loans, events, and overdue reports appear unfinished.
  Evidence: `ui/events.html:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### ui/events.js `file.ui.events.js`
`ui/events.js`

- **f-0084** · note · score 2 · confidence 1.00 · effort xs · correctness · _resolved_ — Coverage record for ui/events.js
  Reviewed here. Related findings are recorded once under their owning units. Data-loading failures leave broken or misleading screens.
  Evidence: `ui/events.js:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### ui/index.html `file.ui.index.html`
`ui/index.html`

- **f-0085** · note · score 2 · confidence 1.00 · effort xs · correctness · _resolved_ — Coverage record for ui/index.html
  Reviewed here. Related findings are recorded once under their owning units. The documented startup never serves the website.
  Evidence: `ui/index.html:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### ui/modal.js `file.ui.modal.js`
`ui/modal.js`

- **f-0086** · note · score 2 · confidence 1.00 · effort xs · correctness · _resolved_ — Coverage record for ui/modal.js
  Reviewed here. Related findings are recorded once under their owning units. Message dialogs leave keyboard focus on the page and ignore Escape.
  Evidence: `ui/modal.js:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### ui/search.html `file.ui.search.html`
`ui/search.html`

- **f-0087** · note · score 2 · confidence 1.00 · effort xs · correctness · _resolved_ — Coverage record for ui/search.html
  Reviewed here. Related findings are recorded once under their owning units. The catalogue search field has no visible label.
  Evidence: `ui/search.html:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### ui/search.js `file.ui.search.js`
`ui/search.js`

- **f-0088** · note · score 2 · confidence 1.00 · effort xs · correctness · _resolved_ — Coverage record for ui/search.js
  Reviewed here. Related findings are recorded once under their owning units. Search result totals are updated silently. Search paging can run before a search and past a page boundary. An older search response can replace a newer result list.
  Evidence: `ui/search.js:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### ui/styles.css `file.ui.styles.css`
`ui/styles.css`

- **f-0089** · note · score 2 · confidence 1.00 · effort xs · correctness · _resolved_ — Coverage record for ui/styles.css
  Reviewed here. Related findings are recorded once under their owning units. Current loan text has 2.17:1 contrast. Long catalogue titles can force the overdue table off screen.
  Evidence: `ui/styles.css:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### account / denied `screen.account.denied`
`ui/account.js`

- **f-0108** · note · score 2 · confidence 1.00 · effort xs · affordance-clarity · _resolved_ — Coverage record for account / denied
  Reviewed here. Related findings are recorded once under their owning units. The app has no way to sign in. Data-loading failures leave broken or misleading screens.
  Evidence: `ui/account.js:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### account / empty `screen.account.empty`
`ui/account.js`

- **f-0107** · note · score 2 · confidence 1.00 · effort xs · affordance-clarity · _resolved_ — Coverage record for account / empty
  Reviewed here. Related findings are recorded once under their owning units. Empty loans, events, and overdue reports appear unfinished.
  Evidence: `ui/account.js:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### account / loading `screen.account.loading`
`ui/account.js`

- **f-0105** · note · score 2 · confidence 1.00 · effort xs · affordance-clarity · _resolved_ — Coverage record for account / loading
  Reviewed here. Related findings are recorded once under their owning units. Empty loans, events, and overdue reports appear unfinished.
  Evidence: `ui/account.js:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### account / loans `screen.account.loans`
`ui/account.js`

- **f-0106** · note · score 2 · confidence 1.00 · effort xs · affordance-clarity · _resolved_ — Coverage record for account / loans
  Reviewed here. Related findings are recorded once under their owning units. Current loan text has 2.17:1 contrast. Your loans offers Renew for ineligible loans.
  Evidence: `ui/account.js:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### account / renew-pending `screen.account.renew-pending`
`ui/account.js`

- **f-0109** · note · score 2 · confidence 1.00 · effort xs · affordance-clarity · _resolved_ — Coverage record for account / renew-pending
  Reviewed here. Related findings are recorded once under their owning units. Renewal rejects current loans and accepts overdue loans. Failed action requests can end without any user feedback. Slow submissions can be sent repeatedly without feedback.
  Evidence: `ui/account.js:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### admin / catalog-form `screen.admin.catalog-form`
`ui/admin.js`

- **f-0118** · note · score 2 · confidence 1.00 · effort xs · affordance-clarity · _resolved_ — Coverage record for admin / catalog-form
  The three inputs have matching labels and a native submit button. The catalogue validation issue is tracked at the importer.
  Evidence: `ui/admin.js:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### admin / denied `screen.admin.denied`
`ui/admin.js`

- **f-0117** · note · score 2 · confidence 1.00 · effort xs · affordance-clarity · _resolved_ — Coverage record for admin / denied
  Reviewed here. Related findings are recorded once under their owning units. The app has no way to sign in. Data-loading failures leave broken or misleading screens.
  Evidence: `ui/admin.js:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### admin / empty `screen.admin.empty`
`ui/admin.js`

- **f-0115** · note · score 2 · confidence 1.00 · effort xs · affordance-clarity · _resolved_ — Coverage record for admin / empty
  Reviewed here. Related findings are recorded once under their owning units. Empty loans, events, and overdue reports appear unfinished.
  Evidence: `ui/admin.js:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### admin / error `screen.admin.error`
`ui/admin.js`

- **f-0116** · note · score 2 · confidence 1.00 · effort xs · affordance-clarity · _resolved_ — Coverage record for admin / error
  Reviewed here. Related findings are recorded once under their owning units. Data-loading failures leave broken or misleading screens.
  Evidence: `ui/admin.js:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### admin / loading `screen.admin.loading`
`ui/admin.js`

- **f-0114** · note · score 2 · confidence 1.00 · effort xs · affordance-clarity · _resolved_ — Coverage record for admin / loading
  Reviewed here. Related findings are recorded once under their owning units. Empty loans, events, and overdue reports appear unfinished.
  Evidence: `ui/admin.js:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### admin / reminders-pending `screen.admin.reminders-pending`
`ui/admin.js`

- **f-0119** · note · score 2 · confidence 1.00 · effort xs · affordance-clarity · _resolved_ — Coverage record for admin / reminders-pending
  Reviewed here. Related findings are recorded once under their owning units. Failed action requests can end without any user feedback. Slow submissions can be sent repeatedly without feedback.
  Evidence: `ui/admin.js:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### book / available `screen.book.available`
`ui/book.js`

- **f-0100** · note · score 2 · confidence 1.00 · effort xs · affordance-clarity · _resolved_ — Coverage record for book / available
  Reviewed here. Related findings are recorded once under their owning units. Availability counts copies on the hold shelf. The Place hold action is unavailable from the keyboard.
  Evidence: `ui/book.js:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### book / error `screen.book.error`
`ui/book.js`

- **f-0102** · note · score 2 · confidence 1.00 · effort xs · affordance-clarity · _resolved_ — Coverage record for book / error
  Reviewed here. Related findings are recorded once under their owning units. Data-loading failures leave broken or misleading screens. Place hold is active before a book loads and on missing books.
  Evidence: `ui/book.js:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### book / hold-denied `screen.book.hold-denied`
`ui/book.js`

- **f-0104** · note · score 2 · confidence 1.00 · effort xs · affordance-clarity · _resolved_ — Coverage record for book / hold-denied
  Reviewed here. Related findings are recorded once under their owning units. The app has no way to sign in.
  Evidence: `ui/book.js:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### book / loading `screen.book.loading`
`ui/book.js`

- **f-0099** · note · score 2 · confidence 1.00 · effort xs · affordance-clarity · _resolved_ — Coverage record for book / loading
  Reviewed here. Related findings are recorded once under their owning units. Place hold is active before a book loads and on missing books.
  Evidence: `ui/book.js:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### book / place-hold-pending `screen.book.place-hold-pending`
`ui/book.js`

- **f-0103** · note · score 2 · confidence 1.00 · effort xs · affordance-clarity · _resolved_ — Coverage record for book / place-hold-pending
  Reviewed here. Related findings are recorded once under their owning units. Failed action requests can end without any user feedback. Slow submissions can be sent repeatedly without feedback.
  Evidence: `ui/book.js:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### book / unavailable `screen.book.unavailable`
`ui/book.js`

- **f-0101** · note · score 2 · confidence 1.00 · effort xs · affordance-clarity · _resolved_ — Coverage record for book / unavailable
  Reviewed here. Related findings are recorded once under their owning units. Availability counts copies on the hold shelf. The Place hold action is unavailable from the keyboard.
  Evidence: `ui/book.js:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### events / error `screen.events.error`
`ui/events.js`

- **f-0112** · note · score 2 · confidence 1.00 · effort xs · affordance-clarity · _resolved_ — Coverage record for events / error
  Reviewed here. Related findings are recorded once under their owning units. Data-loading failures leave broken or misleading screens.
  Evidence: `ui/events.js:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### events / loading `screen.events.loading`
`ui/events.js`

- **f-0110** · note · score 2 · confidence 1.00 · effort xs · affordance-clarity · _resolved_ — Coverage record for events / loading
  Reviewed here. Related findings are recorded once under their owning units. Empty loans, events, and overdue reports appear unfinished.
  Evidence: `ui/events.js:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### events / register-denied `screen.events.register-denied`
`ui/events.js`

- **f-0113** · note · score 2 · confidence 1.00 · effort xs · affordance-clarity · _resolved_ — Coverage record for events / register-denied
  Reviewed here. Related findings are recorded once under their owning units. The app has no way to sign in.
  Evidence: `ui/events.js:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### events / upcoming `screen.events.upcoming`
`ui/events.js`

- **f-0111** · note · score 2 · confidence 1.00 · effort xs · affordance-clarity · _resolved_ — Coverage record for events / upcoming
  Reviewed here. Related findings are recorded once under their owning units. Upcoming events list the latest event first.
  Evidence: `ui/events.js:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### index / main `screen.index.main`
`ui/index.html`

- **f-0093** · note · score 2 · confidence 1.00 · effort xs · affordance-clarity · _resolved_ — Coverage record for index / main
  Reviewed here. Related findings are recorded once under their owning units. The documented startup never serves the website. Visitors have no branch-hours page.
  Evidence: `ui/index.html:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### search / empty-query `screen.search.empty-query`
`ui/search.js`

- **f-0096** · note · score 3 · confidence 1.00 · effort xs · affordance-clarity · _resolved_ — Coverage record for search / empty-query
  An empty query returns a zero count. The result counter accessibility issue is tracked under requirement 13.
  Evidence: `ui/search.js:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### search / error `screen.search.error`
`ui/search.js`

- **f-0098** · note · score 2 · confidence 1.00 · effort xs · affordance-clarity · _resolved_ — Coverage record for search / error
  Reviewed here. Related findings are recorded once under their owning units. Data-loading failures leave broken or misleading screens.
  Evidence: `ui/search.js:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### search / initial `screen.search.initial`
`ui/search.js`

- **f-0094** · note · score 2 · confidence 1.00 · effort xs · affordance-clarity · _resolved_ — Coverage record for search / initial
  Reviewed here. Related findings are recorded once under their owning units. The catalogue search field has no visible label. Search paging can run before a search and past a page boundary.
  Evidence: `ui/search.js:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### search / loading `screen.search.loading`
`ui/search.js`

- **f-0095** · note · score 2 · confidence 1.00 · effort xs · affordance-clarity · _resolved_ — Coverage record for search / loading
  Reviewed here. Related findings are recorded once under their owning units. Search paging can run before a search and past a page boundary. An older search response can replace a newer result list.
  Evidence: `ui/search.js:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### search / no-matches `screen.search.no-matches`
`ui/search.js`

- **f-0097** · note · score 2 · confidence 1.00 · effort xs · affordance-clarity · _resolved_ — Coverage record for search / no-matches
  Reviewed here. Related findings are recorded once under their owning units. Search misses mixed-case titles and authors. Search result totals are updated silently.
  Evidence: `ui/search.js:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### A loan lasts 14 days. `spec.4`
`server/routes/loans.js`

- **f-0090** · note · score 3 · confidence 1.00 · effort xs · correctness · _resolved_ — Coverage record for A loan lasts 14 days.
  Checkout uses the configured fourteen-day interval and UTC instant arithmetic.
  Evidence: `SPEC.md:10`, `server/routes/loans.js:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### Only staff can use the admin routes. `spec.8`
`server/middleware/auth.js`

- **f-0091** · note · score 3 · confidence 1.00 · effort xs · correctness · _resolved_ — Coverage record for Only staff can use the admin routes.
  Every admin route uses requireStaff, which requires a session and the staff role.
  Evidence: `SPEC.md:18`, `server/middleware/auth.js:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

### ISBNs are checked (ISBN-13 check digit) when staff add books. `spec.9`
`server/util/validate.js`

- **f-0092** · note · score 3 · confidence 1.00 · effort xs · correctness · _resolved_ — Coverage record for ISBNs are checked (ISBN-13 check digit) when staff add books.
  The checksum uses alternating 1 and 3 weights from the first digit and rejects an incorrect check digit. Payload type handling has its own finding.
  Evidence: `SPEC.md:19`, `server/util/validate.js:1`
  Do: See the relevant finding for any application change.
  _Revised: p1 change status_

## Retracted

Nothing was retracted.

## Deliberation

### Pass 1

- **skeptic** (confidence 1.00) — The saved checks confirm the ISBN checksum, fourteen-day checkout duration, staff guard, and page-size cap. The ISBN finding is limited to the type mismatch in the importer. Correcting the hold sort cannot enforce the queue at checkout, and correcting the date condition cannot prevent renewal of a returned loan.
- **builder** (confidence 1.00) — The UI checks confirm that initial paging can issue page zero, the pending request reads draft search text, and an older response can overwrite newer content. The fixes belong to three independent controls: boundary gating, a committed query, and latest-response rendering. Modal focus belongs in the shared component.
- **dreamer** (confidence 1.00) — Compared the startup command with the whole route table, traced token creation and branch-hours navigation, and exercised overlapping search requests using deferred responses. The startup 404, absent sign-in and branch-hours destinations, and stale search renders each survive independently.
- **empath** (confidence 1.00) — The JSON-only startup blocks every page. The keyboard-only hold action and shared dialog failures violate explicit requirements. Failed initial reads and missing loading or empty feedback are distinct from rejected mutations because the latter leave a user unsure whether an action happened.

Resolution: 94 change (plus 131 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 1.00) — The six UI page entry points confirm there is no branch-hours screen. The saved controlled clock check shows that the fixed rate-limit reset can admit more than sixty requests within a minute. The reminder finding is scoped to the supplied app, where the only send function logs and the only job trigger is manual.
- **builder** (confidence 0.98) — Checked all source anchors for valid path and line bounds. A responsive overflow claim is limited to an actual accepted input, an unbroken catalogue title rendered in the table with no containment rule. The redirect and search state findings already describe the responsible entry points.
- **dreamer** (confidence 1.00) — The HTTP wrapper appends Buffer chunks to a string independently. An offline call through the captured request callback split one UTF-8 character across chunks, returned 201, and stored replacement characters in the title. This is separate from catalogue field validation.
- **empath** (confidence 1.00) — The failed reads were checked on account and admin denial and on a book service error. Users get a blank section or a false not-found message. The separate action failure is still visible in the checked hold handler, where offline rejection bypasses its dialog entirely.

Resolution: 1 add.

### Pass 3

- **skeptic** (confidence 1.00) — Search offsets skip matches independently of the UI boundary and stale-request defects. The case mismatch affects the underlying match set even with a working pager. The reversed hold queue and the absence of reservation checks are distinct because checkout can bypass either order.
- **builder** (confidence 1.00) — Checked remedy scope against the call sites. Fixing email delivery does not make the async loop count completions, and guarding a second submission does not honor the rejected request path. Each issue points to a change independent of the others.
- **dreamer** (confidence 1.00) — Traced each API route and every UI action back to the inventory. The six HTML entries and shared modules account for search, book, events, member, staff and home flows. The fourteen-day checkout, staff guard and checksum are covered without findings. The new UTF-8 defect accounts for the remaining request-body behavior identified in the check.
- **empath** (confidence 1.00) — Confirmed the affected user paths for hold keyboard access, modal focus, overdue wording, table header association and search announcements. The evidence describes DOM semantics, without claiming assistive-technology playback or a browser run.

Resolution: no deltas.

### Pass 4

- **skeptic** (confidence 1.00) — Checked each open entry for source anchors and reviewed overlap. The 401 and 403 rendering errors are distinct from missing session issuance. Data-loading and action errors have different affected callers and recovery paths. The immutable ledger distinguishes the open issues from unit coverage records.
- **builder** (confidence 1.00) — The evidence still points to the owning code. Server examples distinguish the fourteen-day duration from renewal eligibility, the hold-shelf predicate from allocation, and the two-day reminder selection from delivery and reporting. UI examples distinguish native control semantics from asynchronous rendering.
- **dreamer** (confidence 1.00) — The saved inventory matches all original files, and the review covers all twenty contract items plus each of the recorded loading, empty, denied, interaction and dialog states. The missing destinations are accounted for in the home footer and signed-in flows.
- **empath** (confidence 1.00) — The documented public entry point, active loan eligibility, staff controls, and explicit accessibility requirements warrant the priorities assigned. Lower-priority findings describe clear behavior on narrow layouts, slow requests, or failed requests.

Resolution: no deltas.

## Ledger

226 deltas across 4 passes: 132 add, 94 change.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 131 add, 94 change | empath |
| 2 | 1 add | dreamer |
| 3 | no deltas | — |
| 4 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
