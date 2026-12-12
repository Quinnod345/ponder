# Ponder — Library app correctness, UX and accessibility

`library-review` · lens **library-review** · status **converged** · 4 passes of a 6-pass budget · generated 2026-12-11T18:58:10.130Z

| | |
|---|---|
| Subject | Library app correctness, UX and accessibility |
| Lens | library-review — unit = file or screen state, 15 dimensions |
| Project | `$WS` |
| Passes | 4 run · min 2 · max 6 |
| Coverage | 1.00 — 87 of 87 file or screen states graded |
| Findings | 94 total · 94 open · 0 resolved · 0 deferred · 0 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.01 | 0.02 | 0.00 | 0.06 | 0 | 0.00 | 4 | continue (default) | continue |
| 3 | 1.00 | 0.00 | 0.00 | 0.00 | 0.01 | 1 | 0.00 | 4 | stop (converged) | continue |
| 4 | 1.00 | 0.00 | 0.00 | 0.00 | 0.00 | 2 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

- **Pass 3** — advice `stop` (converged), decided `continue`.
  > This is the first pass with no changes after the last new issue. Run a final independent check to confirm two consecutive quiet passes.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.35 | — | — | The initial inventory will expose contracts shared across API routes and UI scripts, with most first-pass findings coming from data flow and client state handling. |
| 2 | 0.08 | 0.02 | 0.06 | Most recorded behaviors will hold against independent fixtures. Request parsing may reveal another failure path, and the error and priority wording may need narrow adjustments. |
| 3 | 0.01 | 0.00 | 0.01 | Evidence checks will hold. Closely related findings have different triggers or fixes, so consolidation is unlikely. |
| 4 | 0.00 | 0.00 | 0.00 | The final pass will leave findings unchanged after it rechecks the SPEC.md requirements, the representative fixtures, and the shared UI findings. |

## Coverage

87 file or screen states enumerated, 87 graded.

## Findings

### server/app.js `file.server.app.js`
`server/app.js`

- **f-0001** · must · score 1 · confidence 0.95 · effort m · correctness — The documented start command serves JSON 404s for the entire UI
  The documented home URL, direct HTML pages, and asset URLs have no handlers. Starting the server exposes only the JSON API, so the public and staff pages cannot be opened through the documented entry point.
  Evidence: `README.md:6-10`, `server/app.js:18-36`, `server/app.js:68-92`
  Do: Serve the repository UI at the documented URL and route its same-origin API calls to the JSON handlers.

- **f-0094** · must · score 1 · confidence 0.94 · effort s · error-handling — URL parsing errors escape the HTTP request handler
  The server constructs the URL before entering its try block, and the async HTTP callback has no rejection handler. A request target the URL constructor rejects produces no response and can terminate Node under its default unhandled-rejection behavior.
  Evidence: `server/app.js:56-65`, `server/app.js:81-93`
  Do: Validate and parse the request target inside the request error boundary, and respond with 400 when it cannot be parsed.

- **f-0018** · should · score 2 · confidence 0.95 · effort s · error-handling — Malformed JSON returns a server error
  A JSON syntax error reaches the generic 500 handler. Help with correcting the request is lost even though the server is working.
  Evidence: `server/app.js:50-54`, `server/app.js:70-83`, `server/middleware/errors.js:6-11`
  Do: Catch JSON syntax errors at the body parser and return a 400 with a clear message.

- **f-0019** · should · score 2 · confidence 0.95 · effort s · boundary-conditions — Request bodies corrupt UTF-8 characters split across chunks
  Appending each Buffer to a string decodes each chunk independently. In an in-process check, splitting the bytes of é in Café saved Caf�� as the book title.
  Evidence: `server/app.js:50-54`, `server/services/catalog-import.js:13-17`
  Do: Decode the complete body once or use a streaming UTF-8 decoder.

### server/middleware/rate-limit.js `file.server.middleware.rate-limit.js`
`server/middleware/rate-limit.js`

- **f-0011** · must · score 1 · confidence 0.95 · effort s · boundary-conditions — The API limit allows bursts above 60 requests in a minute
  The limiter resets the count at the end of a fixed window. A client can get 59 requests through just before reset and 60 just after it, all within a fraction of a second.
  Evidence: `SPEC.md:20`, `server/config.js:9`, `server/middleware/rate-limit.js:4-20`
  Do: Enforce the limit across a rolling 60-second interval per client.

### server/routes/books.js `file.server.routes.books.js`
`server/routes/books.js`

- **f-0003** · must · score 1 · confidence 0.95 · effort xs · boundary-conditions — Page one skips the first page of matching books
  The server defaults to page 1 and starts the slice at page × size. With 42 matches at size 20, page 1 starts at match 21 and page 2 starts at match 41.
  Evidence: `SPEC.md:6`, `server/routes/books.js:8-13`
  Do: Use (page − 1) × size as the slice offset.

### server/routes/branches.js `file.server.routes.branches.js`
`server/routes/branches.js`

- **f-0014** · must · score 1 · confidence 0.95 · effort xs · correctness — Branch hours are labeled with the wrong weekdays
  The lookup starts with Monday at index 0, so stored Sunday hours are shown on Monday and the other six days are shifted too.
  Evidence: `SPEC.md:33`, `server/routes/branches.js:4-9`
  Do: Use a Sunday-first lookup for JavaScript weekday numbers.

### server/routes/events.js `file.server.routes.events.js`
`server/routes/events.js`

- **f-0015** · must · score 1 · confidence 0.95 · effort xs · correctness — Upcoming events are sorted latest first
  The comparator sorts timestamp strings in descending order and the UI preserves that order. Even an ascending string sort can misorder timestamps with different time-zone offsets.
  Evidence: `SPEC.md:34`, `server/routes/events.js:4-8`, `ui/events.js:9-13`
  Do: Sort by ascending parsed start time.

- **f-0016** · should · score 2 · confidence 0.95 · effort s · state-and-concurrency — One member can use multiple places at the same event
  The same member can press Register again after a success. The API inserts a new row every time and counts every row toward capacity. One member can take both places in a two-person event.
  Evidence: `server/routes/events.js:11-17`, `ui/events.js:19-30`
  Do: Enforce one registration per member per event and show when the member is already registered.

### server/routes/holds.js `file.server.routes.holds.js`
`server/routes/holds.js`

- **f-0008** · must · score 1 · confidence 0.95 · effort xs · correctness — Newer holds jump ahead of older holds
  The queue sorts by createdAt descending. The same queue sets the displayed position and chooses the next holder, so a later request can enter at position 1.
  Evidence: `SPEC.md:15`, `server/routes/holds.js:7-10`, `server/routes/holds.js:13-22`
  Do: Order holds by earliest creation time and retain submission order when timestamps tie.

- **f-0009** · must · score 1 · confidence 0.95 · effort m · state-and-concurrency — Waiting holds never reserve shelf copies
  Placing a hold inserts a queue record without reserving stock. A return always sets the copy to the ordinary shelf state, and checkout accepts that copy for any member. A member with no hold can borrow it while earlier holds remain waiting.
  Evidence: `SPEC.md:7`, `SPEC.md:15`, `server/routes/holds.js:4-22`, `server/routes/loans.js:7-20`, `server/routes/loans.js:41-48`
  Do: Reserve a copy for the earliest eligible hold when shelf stock is available at placement or return. Permit the entitled member to collect it and complete the hold.
  _Revised: p2 edit title, p2 edit detail, p2 edit recommendation_

### server/routes/loans.js `file.server.routes.loans.js`
`server/routes/loans.js`

- **f-0005** · must · score 1 · confidence 0.95 · effort xs · correctness — Renewal rejects loans before they are due and accepts overdue loans
  The overdue guard rejects only when the due time is in the future. Once that time is reached, an unused renewal extends the loan.
  Evidence: `SPEC.md:11`, `server/routes/loans.js:23-38`
  Do: Reject renewals at or after the due instant, while retaining the one-renewal limit.

- **f-0006** · should · score 2 · confidence 0.95 · effort xs · state-and-concurrency — The renewal handler can modify a returned loan
  Returning a loan sets returnedAt. The renewal handler checks ownership and renewal count without checking returnedAt, so a retained loan ID can renew a returned loan if the date guard allows it.
  Evidence: `server/routes/loans.js:23-38`, `server/routes/loans.js:41-47`, `server/routes/loans.js:51-53`
  Do: Require an open loan before changing its due date or renewal count.

### server/services/availability.js `file.server.services.availability.js`
`server/services/availability.js`

- **f-0004** · must · score 1 · confidence 0.95 · effort xs · correctness — Copies on the hold shelf are counted as available
  Book detail adds ordinary shelf copies and hold-shelf copies to the available count. Checkout rejects the hold-shelf state, so availability can advertise copies users cannot borrow.
  Evidence: `SPEC.md:7`, `server/services/availability.js:4-6`, `server/routes/books.js:16-22`, `server/routes/loans.js:7-9`
  Do: Count ordinary shelf copies as generally available.

### server/services/fines.js `file.server.services.fines.js`
`server/services/fines.js`

- **f-0007** · must · score 1 · confidence 0.95 · effort xs · boundary-conditions — Fines charge for partial days late
  Rounding up charges 25 cents for a two-hour delay and 50 cents for a delay of one day and two hours. The requirement charges for completed days.
  Evidence: `SPEC.md:12`, `server/services/fines.js:5-9`
  Do: Round positive elapsed days down before applying the daily rate and cap.

### server/services/notify.js `file.server.services.notify.js`
`server/services/notify.js`

- **f-0012** · must · score 1 · confidence 0.95 · effort l · correctness — Due-date reminders are neither scheduled nor delivered by the app
  The only entry point is a manual staff route, and sendEmail writes a log event. There is no scheduled invocation or mail transport in the app, so reaching the two-day reminder date produces no delivered email.
  Evidence: `SPEC.md:21`, `server/app.js:30-36`, `server/app.js:87-93`, `server/routes/admin.js:16-18`, `server/services/notify.js:7-18`
  Do: Run the job on a schedule and use a configured mail transport.

- **f-0013** · must · score 1 · confidence 0.95 · effort s · state-and-concurrency — The reminder job returns its count before email attempts finish
  Async forEach callbacks increment sent after awaiting sendEmail. The job returns the initial zero before any increment, even when it selected a due loan and invoked sendEmail.
  Evidence: `SPEC.md:21`, `server/services/notify.js:12-21`, `server/routes/admin.js:16-18`
  Do: Await deliveries and count completed successful sends before returning.

### server/services/search.js `file.server.services.search.js`
`server/services/search.js`

- **f-0002** · must · score 1 · confidence 0.95 · effort xs · correctness — Search misses mixed-case titles and authors
  The search term is lowercased and compared to the stored title and author as written. Books added with normal capitalization can disappear from title and author searches.
  Evidence: `SPEC.md:5`, `server/services/search.js:4-7`, `server/services/catalog-import.js:13-16`
  Do: Normalize the query and both searchable fields using the same case conversion.

### server/util/validate.js `file.server.util.validate.js`
`server/util/validate.js`

- **f-0010** · must · score 1 · confidence 0.95 · effort xs · correctness — ISBN-13 validation uses reversed weights
  The loop applies weight 3 to the first digit and 1 to the second. The staff route rejects valid ISBN 9780140328721 and accepts the same ISBN prefix with the invalid check digit 5.
  Evidence: `SPEC.md:19`, `server/util/validate.js:17-26`, `server/services/catalog-import.js:6-12`
  Do: Apply weight 1 to even zero-based indices and weight 3 to odd indices.

### Current loans and renewal action `screen.account.current`
`ui/account.html`

- **f-0025** · must · score 1 · confidence 0.95 · effort xs · accessibility — Current-loan text fails AA contrast
  Ordinary loan rows use #b0b0b0 on the white page background. That is 2.17:1 contrast against the 4.5:1 body text requirement.
  Evidence: `SPEC.md:28`, `ui/styles.css:2-14`, `ui/styles.css:63-70`, `ui/account.js:20-23`
  Do: Darken the standard loan text color to reach at least 4.5:1 against the background.

### Overdue loans `screen.account.overdue`
`ui/account.html`

- **f-0026** · must · score 1 · confidence 0.95 · effort xs · accessibility — Overdue status is communicated by colour alone
  Overdue rows receive a different CSS class. The rendered words for current and overdue loans follow the same title-and-due-date format.
  Evidence: `SPEC.md:29`, `ui/account.js:19-23`, `ui/styles.css:63-70`
  Do: Add an explicit Overdue label to each overdue row.

### Populated overdue report `screen.admin.overdue`
`ui/admin.html`

- **f-0027** · must · score 1 · confidence 0.95 · effort xs · accessibility — The overdue table has no semantic column headers
  The Title, Member, and Due labels are data cells, so assistive technology cannot associate the labels with their columns.
  Evidence: `SPEC.md:30`, `ui/admin.html:15-19`
  Do: Use a table head with th scope="col" for the three column labels.

### Book details and hold action `screen.book.detail`
`ui/book.html`

- **f-0023** · must · score 1 · confidence 0.95 · effort xs · accessibility — Place hold works only with a pointer
  Place hold is a span with a click listener and no keyboard semantics. A keyboard user cannot Tab to it and activate it.
  Evidence: `SPEC.md:26`, `ui/book.html:14-18`, `ui/book.js:22-33`
  Do: Use a native button for Place hold.

### Success message dialog `screen.dialog.success`
`ui/modal.js`

- **f-0024** · must · score 1 · confidence 0.95 · effort s · accessibility — Dialogs leave keyboard focus outside and ignore Escape
  The shared dialog declares itself modal but simply appends the overlay. Focus stays on the page, Tab can move through the background, and Escape has no handler. Close only removes the overlay, with no focus restoration.
  Evidence: `SPEC.md:27`, `ui/modal.js:4-22`
  Do: Use native modal dialog behavior or move and contain focus explicitly, handle Escape, and restore focus on close.

### Search request rejected or failed `screen.search.error`
`ui/search.html`

- **f-0030** · must · score 1 · confidence 0.95 · effort m · error-states — Failed page loads leave blank or misleading content
  Search treats API errors as result data and can display “undefined books found” before throwing. The events, loans, and staff lists also call map on absent arrays, including for signed-out and unauthorized responses. Book detail calls every non-OK response “Book not found,” including a 429. Network rejections have no visible recovery on these pages.
  Evidence: `ui/search.js:11-17`, `ui/events.js:9-13`, `ui/account.js:14-19`, `ui/admin.js:9-13`, `ui/book.js:9-19`
  Do: Handle failed responses before rendering data, distinguish access and missing-record errors, and show recoverable failures with a retry action.
  _Revised: p1 change severity, p1 change score_

### Search before submission `screen.search.initial`
`ui/search.html`

- **f-0021** · must · score 1 · confidence 0.95 · effort xs · accessibility — The search field has no visible label
  The field uses placeholder text as its only label. The prompt disappears when a user types.
  Evidence: `SPEC.md:24`, `ui/search.html:14-18`
  Do: Add a visible label associated with the search input.

### Search results with links `screen.search.populated`
`ui/search.html`

- **f-0022** · must · score 1 · confidence 0.95 · effort xs · accessibility — Search result counts are silent to screen readers
  The client changes the text of an ordinary paragraph. It has no live region or status role, and the script leaves focus where it was.
  Evidence: `SPEC.md:25`, `ui/search.html:19-23`, `ui/search.js:11-17`
  Do: Keep a live status region in the initial DOM and update it with the new count and page context after each search.
  _Revised: p1 edit recommendation_

### Signed-out visitors have no sign-in action `screen.site.sign-in-missing`
`ui/components/header.js`

- **f-0020** · must · score 1 · confidence 0.95 · effort l · affordance-clarity — There is no way to sign in through the app
  Member and staff actions require a stored session. The app starts with an empty session store, exposes no session creation route, and the UI only reads a token from local storage. A fresh visitor cannot open their loans, place holds, or register for events through the site.
  Evidence: `server/db.js:5-9`, `server/middleware/auth.js:4-19`, `server/app.js:18-36`, `ui/components/header.js:2-7`, `ui/account.js:7`, `ui/book.js:23-26`, `ui/events.js:22-26`
  Do: Provide a sign-in entry point that establishes a valid session and returns users to the action they started.

### server/services/catalog-import.js `file.server.services.catalog-import.js`
`server/services/catalog-import.js`

- **f-0017** · should · score 2 · confidence 0.95 · effort s · error-handling — Invalid book field types throw an internal error
  The required-fields check accepts null and other non-string field values. Book creation then calls string methods directly. With an ISBN the validator accepts, a null title produces a 500 instead of a field error.
  Evidence: `server/util/validate.js:8-14`, `server/util/validate.js:18-26`, `server/services/catalog-import.js:6-17`, `server/middleware/errors.js:6-11`
  Do: Validate the title, author, and ISBN as nonempty strings before ISBN validation and normalization.

### Loan with its renewal already used `screen.account.already-renewed`
`ui/account.html`

- **f-0035** · should · score 2 · confidence 0.95 · effort s · affordance-clarity — The account page offers renewals that are already ineligible
  Every open loan gets an enabled Renew button. Members are invited to renew overdue loans or loans whose one renewal has already been used.
  Evidence: `SPEC.md:11`, `ui/account.js:19-33`, `server/routes/loans.js:26-33`
  Do: Show a reason when renewal is unavailable, and offer the action only while the loan is eligible.

### Book request pending `screen.book.loading`
`ui/book.html`

- **f-0032** · should · score 2 · confidence 0.95 · effort s · loading-states — Pages give no visible feedback while data loads
  A slow book request leaves an empty title, author, and availability. Events, account, staff, and search also leave their data regions blank or unchanged without telling the user a request is underway.
  Evidence: `ui/book.html:13-19`, `ui/book.js:9-19`, `ui/events.js:9-13`, `ui/account.js:14-19`, `ui/admin.js:9-13`, `ui/search.js:11-17`
  Do: Mark the affected data regions as loading until their current request settles.

### Missing ID or book not found `screen.book.missing`
`ui/book.html`

- **f-0034** · should · score 2 · confidence 0.95 · effort xs · affordance-clarity — The book page offers Place hold for a missing book
  The control appears before the lookup and stays visible if the book is missing. A pointer user can submit a hold against a missing or unknown book ID.
  Evidence: `ui/book.html:14-19`, `ui/book.js:7-14`, `ui/book.js:22-33`, `server/routes/holds.js:4-6`
  Do: Expose the hold control only after the page has resolved a valid book.

### No upcoming events `screen.events.empty`
`ui/events.html`

- **f-0031** · should · score 2 · confidence 0.95 · effort s · empty-states — An empty list looks unfinished
  When there are no events, loans, or overdue loans, the renderers produce only an empty list or a table with its headings. Visitors cannot tell that the completed load found nothing.
  Evidence: `ui/events.html:13-17`, `ui/events.js:9-13`, `ui/account.html:13-16`, `ui/account.js:14-19`, `ui/admin.html:15-19`, `ui/admin.js:9-13`
  Do: Show an explicit zero-items message on these screens after a successful load.

### Registration request pending `screen.events.register-pending`
`ui/events.html`

- **f-0033** · should · score 2 · confidence 0.95 · effort m · error-states — Network failures during actions leave the user without a result
  Hold, registration, renewal, profile save, catalogue add, and reminder actions only create feedback after fetch resolves. If the connection drops, their listeners reject without a message. Users cannot tell whether to retry or first check whether the action succeeded.
  Evidence: `ui/book.js:22-29`, `ui/events.js:22-29`, `ui/account.js:27-32`, `ui/account.js:39-44`, `ui/admin.js:25-37`
  Do: Catch request failures and present action-specific feedback, including how to confirm outcomes before retrying a write.

### Search or pagination request pending `screen.search.loading`
`ui/search.html`

- **f-0029** · should · score 2 · confidence 0.95 · effort s · state-and-concurrency — A slow search can overwrite the latest results
  Search and pagination can launch overlapping requests. Every response renders, so an earlier request that resolves last replaces the latest results and can also set pager bounds using the wrong result total.
  Evidence: `ui/search.js:9-28`, `ui/search.js:30-42`
  Do: Abort or ignore stale requests and update the pager only for the response that owns the current query and page.

### First, intermediate and last result pages `screen.search.pagination`
`ui/search.html`

- **f-0028** · should · score 2 · confidence 0.95 · effort s · affordance-clarity — The pager can navigate with the wrong page or query
  Both controls are enabled before the first search, so Previous can request page 0. Pagination also reads the text field again, so editing it and pressing Next jumps into page 2 of an unsubmitted query. The server clamps page 0 to 1, but the local page counter stays at 0.
  Evidence: `ui/search.html:15-23`, `ui/search.js:9-14`, `ui/search.js:26-42`, `server/routes/books.js:8-13`
  Do: Use the returned page for pager bounds, keep the submitted query separate from the draft field, and disable paging until results have loaded.
  _Revised: p1 edit recommendation_

### Branch pages referenced by the home footer `screen.site.branch-missing`
`ui/components/footer.js`

- **f-0037** · should · score 2 · confidence 0.95 · effort m · affordance-clarity — The footer sends users looking for branch pages that do not exist
  The home page tells visitors that opening hours are on each branch page. There is no branch page or link to the branch-hours data in the public navigation.
  Evidence: `ui/index.html:15-27`, `ui/components/footer.js:2-8`, `ui/components/header.js:2-7`, `server/app.js:20-23`
  Do: Provide a reachable branch-hours view and link it directly from the footer.

### Display name form and save `screen.account.profile`
`ui/account.html`

- **f-0036** · could · score 2 · confidence 0.95 · effort s · affordance-clarity — The display-name form never shows the saved name
  The page displays a blank input for the account name every time it opens. Although the API exposes the current profile, the page only fetches loans and sends name changes.
  Evidence: `ui/account.html:16-21`, `ui/account.js:14-16`, `ui/account.js:39-46`, `server/app.js:25-26`, `server/routes/members.js:11-13`
  Do: Load the member profile and prefill the saved display name.

### package.json `file.package.json`
`package.json`

- **f-0040** · note · score 3 · confidence 0.95 · effort xs · coverage — Review coverage
  Checked the runtime and start script against the documented launch.
  Evidence: `package.json:5-8`

### README.md `file.readme.md`
`README.md`

- **f-0039** · note · score 3 · confidence 0.95 · effort xs · coverage — Review coverage
  Checked the documented launch and application entry point.
  Evidence: `README.md:4-10`

### server/config.js `file.server.config.js`
`server/config.js`

- **f-0041** · note · score 3 · confidence 0.95 · effort xs · coverage — Review coverage
  Checked configured business rules against the specification.
  Evidence: `server/config.js:4-11`

### server/db.js `file.server.db.js`
`server/db.js`

- **f-0042** · note · score 3 · confidence 0.95 · effort xs · coverage — Review coverage
  Checked collection initialization, enumeration order, and update semantics.
  Evidence: `server/db.js:5-34`

### server/middleware/auth.js `file.server.middleware.auth.js`
`server/middleware/auth.js`

- **f-0043** · note · score 3 · confidence 0.95 · effort xs · coverage — Review coverage
  Checked authenticated role lookup and denial responses.
  Evidence: `server/middleware/auth.js:4-19`

### server/middleware/errors.js `file.server.middleware.errors.js`
`server/middleware/errors.js`

- **f-0044** · note · score 3 · confidence 0.95 · effort xs · coverage — Review coverage
  Checked the two response paths and their request parsing callers.
  Evidence: `server/middleware/errors.js:4-11`

### server/routes/admin.js `file.server.routes.admin.js`
`server/routes/admin.js`

- **f-0045** · note · score 3 · confidence 0.95 · effort xs · coverage — Review coverage
  Checked staff handler dispatch, overdue selection, and reminder wrapper.
  Evidence: `server/routes/admin.js:6-18`

### server/routes/health.js `file.server.routes.health.js`
`server/routes/health.js`

- **f-0046** · note · score 3 · confidence 0.95 · effort xs · coverage — Review coverage
  Checked that the health handler provides a stable response.
  Evidence: `server/routes/health.js:2-5`

### server/routes/members.js `file.server.routes.members.js`
`server/routes/members.js`

- **f-0047** · note · score 3 · confidence 0.95 · effort xs · coverage — Review coverage
  Checked profile projection and member-only update fields.
  Evidence: `server/routes/members.js:5-18`

### server/util/dates.js `file.server.util.dates.js`
`server/util/dates.js`

- **f-0048** · note · score 3 · confidence 0.95 · effort xs · coverage — Review coverage
  Checked UTC due-date arithmetic and the shared day length.
  Evidence: `server/util/dates.js:2-14`

### server/util/ids.js `file.server.util.ids.js`
`server/util/ids.js`

- **f-0049** · note · score 3 · confidence 0.95 · effort xs · coverage — Review coverage
  Checked how collection keys are generated and reused.
  Evidence: `server/util/ids.js:2-5`

### server/util/log.js `file.server.util.log.js`
`server/util/log.js`

- **f-0050** · note · score 3 · confidence 0.95 · effort xs · coverage — Review coverage
  Checked the severity filters and the distinction between logging and delivery.
  Evidence: `server/util/log.js:2-15`

### server/util/money.js `file.server.util.money.js`
`server/util/money.js`

- **f-0051** · note · score 3 · confidence 0.95 · effort xs · coverage — Review coverage
  Checked integer cent formatting and its lack of a runtime caller.
  Evidence: `server/util/money.js:2-6`

### server/util/strings.js `file.server.util.strings.js`
`server/util/strings.js`

- **f-0052** · note · score 3 · confidence 0.95 · effort xs · coverage — Review coverage
  Checked normalization and the helpers that do not drive the audited flows.
  Evidence: `server/util/strings.js:2-13`

### SPEC.md `file.spec.md`
`SPEC.md`

- **f-0038** · note · score 3 · confidence 0.95 · effort xs · coverage — Review coverage
  Used all twenty requirements as acceptance criteria.
  Evidence: `SPEC.md:4-34`

### ui/account.html `file.ui.account.html`
`ui/account.html`

- **f-0053** · note · score 3 · confidence 0.95 · effort xs · coverage — Review coverage
  Checked the account landmarks, empty list region, and linked form label.
  Evidence: `ui/account.html:13-23`

### ui/account.js `file.ui.account.js`
`ui/account.js`

- **f-0054** · note · score 3 · confidence 0.95 · effort xs · coverage — Review coverage
  Checked the list states, status text, and profile and renewal handlers.
  Evidence: `ui/account.js:9-46`

### ui/admin.html `file.ui.admin.html`
`ui/admin.html`

- **f-0055** · note · score 3 · confidence 0.95 · effort xs · coverage — Review coverage
  Checked the overdue table, form labels, and staff controls.
  Evidence: `ui/admin.html:13-32`

### ui/admin.js `file.ui.admin.js`
`ui/admin.js`

- **f-0056** · note · score 3 · confidence 0.95 · effort xs · coverage — Review coverage
  Checked report rendering, permission responses, and both staff actions.
  Evidence: `ui/admin.js:9-39`

### ui/book.html `file.ui.book.html`
`ui/book.html`

- **f-0057** · note · score 3 · confidence 0.95 · effort xs · coverage — Review coverage
  Checked the detail landmarks, identifying content, and hold control.
  Evidence: `ui/book.html:13-21`

### ui/book.js `file.ui.book.js`
`ui/book.js`

- **f-0058** · note · score 3 · confidence 0.95 · effort xs · coverage — Review coverage
  Checked lookup states and hold action request and response handling.
  Evidence: `ui/book.js:7-33`

### ui/components/footer.js `file.ui.components.footer.js`
`ui/components/footer.js`

- **f-0059** · note · score 3 · confidence 0.95 · effort xs · coverage — Review coverage
  Checked navigation and hours copy from the home page.
  Evidence: `ui/components/footer.js:2-8`

### ui/components/header.js `file.ui.components.header.js`
`ui/components/header.js`

- **f-0060** · note · score 3 · confidence 0.95 · effort xs · coverage — Review coverage
  Checked the shared navigation, current page flag, and sign-in entry.
  Evidence: `ui/components/header.js:2-28`

### ui/events.html `file.ui.events.html`
`ui/events.html`

- **f-0061** · note · score 3 · confidence 0.95 · effort xs · coverage — Review coverage
  Checked the event list region and script entry point.
  Evidence: `ui/events.html:13-17`

### ui/events.js `file.ui.events.js`
`ui/events.js`

- **f-0062** · note · score 3 · confidence 0.95 · effort xs · coverage — Review coverage
  Checked time formatting, list rendering, and the registration flow.
  Evidence: `ui/events.js:7-36`

### ui/index.html `file.ui.index.html`
`ui/index.html`

- **f-0063** · note · score 3 · confidence 0.95 · effort xs · coverage — Review coverage
  Checked home navigation, footer inclusion, and public entry links.
  Evidence: `ui/index.html:13-27`

### ui/modal.js `file.ui.modal.js`
`ui/modal.js`

- **f-0064** · note · score 3 · confidence 0.95 · effort xs · coverage — Review coverage
  Checked dialog naming, action, and focus behavior across callers.
  Evidence: `ui/modal.js:4-22`

### ui/search.html `file.ui.search.html`
`ui/search.html`

- **f-0065** · note · score 3 · confidence 0.95 · effort xs · coverage — Review coverage
  Checked the form, result counter, list, and pagination controls.
  Evidence: `ui/search.html:13-26`

### ui/search.js `file.ui.search.js`
`ui/search.js`

- **f-0066** · note · score 3 · confidence 0.95 · effort xs · coverage — Review coverage
  Checked query submission, request ordering, results, and pagination.
  Evidence: `ui/search.js:9-42`

### ui/styles.css `file.ui.styles.css`
`ui/styles.css`

- **f-0067** · note · score 3 · confidence 0.95 · effort xs · coverage — Review coverage
  Checked visible focus, foreground and background colours, and shared layout.
  Evidence: `ui/styles.css:2-104`

### Save or renewal request pending `screen.account.action-pending`
`ui/account.html`

- **f-0078** · note · score 3 · confidence 0.45 · effort xs · coverage — Review coverage
  Checked the pending period before renewal feedback.
  Evidence: `ui/account.js:27-32`

### Signed-out access to account `screen.account.denied`
`ui/account.html`

- **f-0076** · note · score 3 · confidence 0.45 · effort xs · coverage — Review coverage
  Checked how an API access denial reaches the loans renderer.
  Evidence: `ui/account.js:14-19`

### Member with no open loans `screen.account.empty`
`ui/account.html`

- **f-0075** · note · score 3 · confidence 0.45 · effort xs · coverage — Review coverage
  Checked the output path for a successful empty loans list.
  Evidence: `ui/account.js:14-19`

### Loans or account request failed `screen.account.error`
`ui/account.html`

- **f-0077** · note · score 3 · confidence 0.45 · effort xs · coverage — Review coverage
  Checked how failed reads affect the loans region.
  Evidence: `ui/account.js:14-19`

### Loans request pending `screen.account.loading`
`ui/account.html`

- **f-0074** · note · score 3 · confidence 0.45 · effort xs · coverage — Review coverage
  Checked the initially empty loans region and immediately visible profile form.
  Evidence: `ui/account.html:13-17`

### Book creation or reminder request pending `screen.admin.action-pending`
`ui/admin.html`

- **f-0089** · note · score 3 · confidence 0.45 · effort xs · coverage — Review coverage
  Checked both requests while feedback is pending.
  Evidence: `ui/admin.js:25-37`

### Add a book form with validation `screen.admin.add-book`
`ui/admin.html`

- **f-0088** · note · score 3 · confidence 0.45 · effort xs · coverage — Review coverage
  Checked visible labels, native required fields, and submission.
  Evidence: `ui/admin.html:20-29`

### Staff screen with missing or non-staff session `screen.admin.denied`
`ui/admin.html`

- **f-0086** · note · score 3 · confidence 0.45 · effort xs · coverage — Review coverage
  Checked how a staff API denial reaches the page renderer.
  Evidence: `ui/admin.js:9-13`

### No overdue loans `screen.admin.empty`
`ui/admin.html`

- **f-0085** · note · score 3 · confidence 0.45 · effort xs · coverage — Review coverage
  Checked the zero-row output of the overdue report.
  Evidence: `ui/admin.js:9-21`

### Staff request failed `screen.admin.error`
`ui/admin.html`

- **f-0087** · note · score 3 · confidence 0.45 · effort xs · coverage — Review coverage
  Checked what happens when the overdue report request fails.
  Evidence: `ui/admin.js:9-13`

### Overdue report pending `screen.admin.loading`
`ui/admin.html`

- **f-0084** · note · score 3 · confidence 0.45 · effort xs · coverage — Review coverage
  Checked the initial report table while its request is pending.
  Evidence: `ui/admin.html:15-21`

### Reminder action and result `screen.admin.reminders`
`ui/admin.html`

- **f-0090** · note · score 3 · confidence 0.45 · effort xs · coverage — Review coverage
  Checked which server result the staff reminder dialog presents.
  Evidence: `ui/admin.js:33-36`

### Book request rejected or failed `screen.book.error`
`ui/book.html`

- **f-0071** · note · score 3 · confidence 0.45 · effort xs · coverage — Review coverage
  Checked the lookup error branches and what remains in the detail layout.
  Evidence: `ui/book.js:9-19`

### Hold rejected for a signed-out user or an existing hold `screen.book.hold-denied`
`ui/book.html`

- **f-0073** · note · score 3 · confidence 0.45 · effort xs · coverage — Review coverage
  Checked how authentication and duplicate-hold messages are passed to the dialog.
  Evidence: `ui/book.js:23-29`

### Hold request pending `screen.book.hold-pending`
`ui/book.html`

- **f-0072** · note · score 3 · confidence 0.45 · effort xs · coverage — Review coverage
  Checked the hold request period and the expected transition to a result dialog.
  Evidence: `ui/book.js:22-29`

### Book with no shelf copies `screen.book.unavailable`
`ui/book.html`

- **f-0070** · note · score 3 · confidence 0.45 · effort xs · coverage — Review coverage
  The page represents a valid zero-shelf result numerically and retains the hold action for a known book.
  Evidence: `ui/book.js:15-19`

### Sign-in or staff access message dialog `screen.dialog.denied`
`ui/modal.js`

- **f-0092** · note · score 3 · confidence 0.45 · effort xs · coverage — Review coverage
  Checked access-denial messages through the same dialog component.
  Evidence: `ui/modal.js:7-22`

### Rejected action message dialog `screen.dialog.error`
`ui/modal.js`

- **f-0091** · note · score 3 · confidence 0.45 · effort xs · coverage — Review coverage
  Checked rejection messages through the same dialog component.
  Evidence: `ui/modal.js:7-22`

### Events request rejected or failed `screen.events.error`
`ui/events.html`

- **f-0081** · note · score 3 · confidence 0.45 · effort xs · coverage — Review coverage
  Checked the event list response parsing and failed-read behavior.
  Evidence: `ui/events.js:9-13`

### Events request pending `screen.events.loading`
`ui/events.html`

- **f-0079** · note · score 3 · confidence 0.45 · effort xs · coverage — Review coverage
  Checked the initial events layout while fetch is pending.
  Evidence: `ui/events.html:13-17`

### Upcoming events and registration `screen.events.populated`
`ui/events.html`

- **f-0080** · note · score 3 · confidence 0.45 · effort xs · coverage — Review coverage
  Checked the event headings, date display, and each registration control.
  Evidence: `ui/events.js:13-31`

### Registration refused for a signed-out user or full event `screen.events.register-denied`
`ui/events.html`

- **f-0082** · note · score 3 · confidence 0.45 · effort xs · coverage — Review coverage
  Checked how capacity and access denials reach the dialog.
  Evidence: `ui/events.js:22-28`

### Event after successful registration `screen.events.registered`
`ui/events.html`

- **f-0083** · note · score 3 · confidence 0.45 · effort xs · coverage — Review coverage
  Checked the retained action after a registration confirmation.
  Evidence: `ui/events.js:19-30`

### Home and public navigation `screen.home.default`
`ui/index.html`

- **f-0068** · note · score 3 · confidence 0.45 · effort xs · coverage — Review coverage
  The landing page presents the three primary public links. Its fixed content defines no loading, permission, or data-empty states.
  Evidence: `ui/index.html:13-28`

### Search with zero matches `screen.search.empty`
`ui/search.html`

- **f-0069** · note · score 3 · confidence 0.45 · effort xs · coverage — Review coverage
  A successful zero-match query renders an explicit zero count and disables forward paging.
  Evidence: `ui/search.js:13-27`

### Documented launch and direct navigation return JSON 404s `screen.site.entry-unserved`
`server/app.js`

- **f-0093** · note · score 3 · confidence 0.45 · effort xs · coverage — Review coverage
  Checked the documented home and direct UI URLs through the request listener.
  Evidence: `server/app.js:68-92`

## Retracted

Nothing was retracted.

## Deliberation

### Pass 1

- **skeptic** (confidence 0.95) — Rechecked the date boundaries and limiter arithmetic with fixtures. Fourteen-day checkout, the cap on fines, and the staff guard behaved as specified. An unrelated borrower must be used to isolate the hold reservation issue from the order bug.
- **builder** (confidence 0.93) — The pager fix can use the server-returned page and capture the submitted query separately from the editable text. The live region should announce a page-specific result count where the total remains constant across a page change.
- **dreamer** (confidence 0.93) — Following the hold from creation through return and checkout showed why queue order and reservation are independent. Following pending, empty, and denied responses through the page scripts showed repeated missing states at different stages of the request, so the grades put each shared failure in one finding.
- **empath** (confidence 0.94) — A signed-out member and a forbidden staff visitor both get a blank data region after the script throws. The impact extends to ordinary errors encountered in public search and events, so failed page loads warrant immediate priority.

Resolution: 2 edit, 1 change (plus 93 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.97) — Checked the inventory against every server and UI path and validated every evidence line against its source. A third member with no hold was able to check out a returned copy while both earlier holds remained waiting, so the reservation fault survives independently of queue sorting.
- **builder** (confidence 0.94) — Book lookup should permit a hold only for a resolved book, while the API must enforce the reservation itself. The server recommendation should include ordinary shelf stock at placement as well as copies returned later, because neither path currently completes a hold.
- **dreamer** (confidence 0.95) — URL construction executes before the request try block. A handler-level check showed that an unparseable target rejects the outer HTTP callback before any response is possible. This is distinct from bad JSON, which is parsed inside the catch and converted to a 500.
- **empath** (confidence 0.93) — Rechecked that expired sessions and forbidden staff requests reach the same blank-region crash as other failed list loads. The accessible label, hold operability, modal and low-contrast defects have independent user impacts. Their deterministic source evidence supports their priority, with browser and assistive technology verification still unavailable.

Resolution: 1 add, 1 edit.

### Pass 3

- **skeptic** (confidence 0.98) — Revalidated all 185 line anchors and compared findings sharing a unit and dimension. The malformed JSON 500 and the uncaught URL parser rejection have different boundaries and user outcomes. Older responses overwriting results is also independent of paging an unsubmitted query.
- **builder** (confidence 0.95) — Rechecked the client-side markup and handlers through the DOM harness. Each accessibility recommendation identifies the element or shared dialog to change. Each search and reservation recommendation has a distinct acceptance condition, so no edits are needed.
- **dreamer** (confidence 0.94) — Cross-checked schedule and delivery against all invocations of sendDueReminders, and checked branch navigation against the six HTML entry points. The manual-only log stub and the dead branch-hours instruction both have direct source evidence. No additional state or defect appeared.
- **empath** (confidence 0.94) — Compared failing list responses with successful empty responses. A crash leaves users without recovery, and a successful empty result leaves them unsure whether the request completed. The separate priorities and fixes still match those experiences.

Resolution: no deltas.

### Pass 4

- **skeptic** (confidence 0.98) — Reran the server and DOM fixtures and checked the source-backed cases independently of the documented launch failure. All 25 server files and 15 UI files are present in the inventory. No distinct issue shares both its trigger and consequence with another issue.
- **builder** (confidence 0.96) — Traced the remedies through the caller paths a final time. Fixing route serving does not establish a session, fixing hold ordering does not reserve a returned copy, and fixing result announcements does not stop stale responses. The evidence supports each change at its own boundary.
- **dreamer** (confidence 0.95) — Mapped all twenty requirements against the live findings and the positive loan-duration and staff-role checks. The hold reservation, authentication, and reminder findings capture missing workflows and remain separate from their local query and counting defects. The four perspectives were applied sequentially in one context as requested.
- **empath** (confidence 0.94) — Rechecked ordinary paths for patrons and staff. Before the API or layout is fixed, the launch, sign-in, permission display, keyboard, and data correctness cases still prevent tasks whose result would otherwise be available. The lower-priority empty and pending states leave the task recoverable.

Resolution: no deltas.

## Ledger

98 deltas across 4 passes: 94 add, 3 edit, 1 change.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 93 add, 2 edit, 1 change | builder, empath |
| 2 | 1 add, 1 edit | builder, dreamer |
| 3 | no deltas | — |
| 4 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
