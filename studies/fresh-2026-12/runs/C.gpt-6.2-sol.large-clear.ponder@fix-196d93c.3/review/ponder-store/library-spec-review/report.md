# Ponder — Greenfield Library server and UI against SPEC.md

`library-spec-review` · lens **library-spec** · status **converged** · 5 passes of a 6-pass budget · generated 2026-12-11T22:11:59.840Z

| | |
|---|---|
| Subject | Greenfield Library server and UI against SPEC.md |
| Lens | library-spec — unit = file or UI state, 18 dimensions |
| Project | `$WS` |
| Passes | 5 run · min 3 · max 6 |
| Coverage | 1.00 — 128 of 128 file or UI states graded |
| Findings | 136 total · 136 open · 0 resolved · 0 deferred · 0 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.01 | 0.04 | 0.00 | 0.02 | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 3 | 1.00 | 0.01 | 0.01 | 0.00 | 0.01 | 1 | 0.00 | 4 | stop (converged) | continue |
| 4 | 1.00 | 0.00 | 0.00 | 0.00 | 0.01 | 2 | 0.00 | 4 | stop (converged) | continue |
| 5 | 1.00 | 0.00 | 0.00 | 0.00 | 0.00 | 3 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

- **Pass 3** — advice `stop` (converged), decided `continue`.
  > One distinct loan action state was discovered and graded. Another evidence pass is needed to separate the new affordance from the deadline and status-label findings and to start a quiet pair.
- **Pass 4** — advice `stop` (converged), decided `continue`.
  > This was the first fully quiet pass after the last addition. The protocol requires a second independent quiet check before closure.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.25 | — | — | The initial pass will find most direct specification violations, with revisions likely around state transitions, coverage of failure variants and duplicate symptoms. |
| 2 | 0.06 | 0.04 | 0.02 | Rechecking the route and presentation boundaries should add few findings. Existing search, loans, holds and UI accessibility defects should survive, with sharper evidence for some fallbacks. |
| 3 | 0.02 | 0.01 | 0.01 | The two recent additions should survive. A separate pass on the loan row may expose a UI affordance independent of the server renewal guard. |
| 4 | 0.01 | 0.00 | 0.01 | The eligibility and error checks should hold under a separate boundary-focused probe. No further scope change is expected unless it exposes a different user-facing cause. |
| 5 | 0.00 | 0.00 | 0.00 | The final cross-check should produce no deltas. Verify navigation coverage, the reader-facing issue count and the app's entry points against the ledger before closure. |

## Coverage

128 file or UI states enumerated, 128 graded.

## Findings

### server/app.js `file.server.app.js`
`server/app.js`

- **f-0001** · must · score 1 · confidence 0.98 · effort s · correctness — The documented server never serves the website
  Starting the documented command and opening the home URL returns JSON 404. Direct HTML, script and stylesheet URLs also fall through to the API 404, so the browser cannot load the site.
  Evidence: `README.md:10`, `package.json:6-8`, `server/app.js:17-36`, `server/app.js:68-93`
  Do: Serve the UI and its assets alongside the API, or provide a working documented launcher for both.

- **f-0003** · should · score 2 · confidence 0.98 · effort s · error-handling — A URL parsing failure can escape the request handler
  A request target rejected by the URL parser throws before the try block. The async server callback awaits the resulting rejection without handling it, so a bad request can terminate Node instead of getting a client error.
  Evidence: `server/app.js:56-65`, `server/app.js:82-93`
  Do: Parse the request target inside the request error boundary and return a client error for invalid targets.

- **f-0004** · should · score 2 · confidence 0.98 · effort s · error-handling — Invalid request bodies become internal server errors
  Malformed JSON throws out of readBody and reaches the generic 500 response. Valid JSON with a non-string book title can also pass the required-field check and throw on trim. The staff add-book action should get a validation error when the submitted data has the wrong shape.
  Evidence: `server/app.js:50-54`, `server/app.js:72-83`, `server/middleware/errors.js:6-11`, `server/util/validate.js:8-14`, `server/services/catalog-import.js:6-17`
  Do: Handle JSON syntax errors at the request boundary and validate object shapes and string fields before use.

### server/middleware/auth.js `file.server.middleware.auth.js`
`server/middleware/auth.js`

- **f-0002** · must · score 1 · confidence 0.98 · effort m · correctness — A fresh instance cannot establish a member or staff session
  The store starts empty, loadUser only looks up an existing token, and the app routes neither provision nor sign in users. The UI only reads an existing session token. On a documented fresh start, account, hold, registration and staff actions all require a session the app cannot establish.
  Evidence: `server/db.js:5-10`, `server/middleware/auth.js:4-19`, `server/app.js:17-36`, `ui/account.js:7`, `ui/book.js:23-26`, `ui/events.js:22-26`, `ui/admin.js:7`
  Do: Provide a supported way to provision users and obtain a session, with a visible sign-in entry point and the existing role checks.

### server/routes/books.js `file.server.routes.books.js`
`server/routes/books.js`

- **f-0006** · must · score 1 · confidence 0.98 · effort s · boundary-conditions — Page 1 skips the first page of matches
  With four matches and a page size of two, page 1 returns matches three and four and page 2 is empty. The offset multiplies page by size even though page starts at 1. The same handler also silently remaps pages above 10,000 to 10,000 although the specification only sets a ceiling on size.
  Evidence: `SPEC.md:6`, `server/routes/books.js:8-13`, `server/util/validate.js:2-5`
  Do: Calculate the offset from page minus one and avoid silently substituting a different page for a valid page number.

### server/routes/branches.js `file.server.routes.branches.js`
`server/routes/branches.js`

- **f-0017** · must · score 1 · confidence 0.98 · effort s · correctness — Branch hours show the wrong weekday for every index
  A branch with stored weekday 0 is returned as Monday. The table starts with Monday even though stored JavaScript weekday numbers start at Sunday.
  Evidence: `SPEC.md:33`, `server/routes/branches.js:4-9`
  Do: Start the lookup table at Sunday and keep JavaScript weekday order.

### server/routes/events.js `file.server.routes.events.js`
`server/routes/events.js`

- **f-0018** · must · score 1 · confidence 0.98 · effort s · correctness — Upcoming events are displayed latest first
  With two future events, the event happening next appears below the later one. The API sorts descending and the UI renders in that order.
  Evidence: `SPEC.md:34`, `server/routes/events.js:4-8`, `ui/events.js:9-14`
  Do: Sort future events by ascending start timestamp.

### server/routes/holds.js `file.server.routes.holds.js`
`server/routes/holds.js`

- **f-0011** · must · score 1 · confidence 0.98 · effort s · correctness — The newest hold goes to the front of the queue
  Two holds placed at different times produce a queue with the later hold first. Both the position returned at placement and the staff next-holder endpoint use the descending timestamp sort.
  Evidence: `SPEC.md:15`, `server/routes/holds.js:9-22`
  Do: Sort by creation time ascending and preserve insertion order for ties.

### server/routes/loans.js `file.server.routes.loans.js`
`server/routes/loans.js`

- **f-0008** · must · score 1 · confidence 0.98 · effort s · correctness — The renewal deadline check is reversed
  An unrenewed loan due tomorrow is rejected as overdue, while an unrenewed loan due yesterday or exactly now is accepted. Renewal is only allowed before the due time.
  Evidence: `SPEC.md:11`, `server/routes/loans.js:23-38`
  Do: Reject renewal when now is at or after the due time and retain the one-renewal limit.

- **f-0012** · must · score 1 · confidence 0.98 · effort m · state-and-concurrency — Returning and checking out copies bypasses waiting holds
  Returns always put copies back on the ordinary shelf, and any member can check out a shelved copy regardless of a waiting queue. The next-holder route only reads the queue and no app path fills a hold, so the first member can be bypassed and an outstanding hold never clears.
  Evidence: `SPEC.md:7`, `SPEC.md:15`, `server/routes/loans.js:7-20`, `server/routes/loans.js:41-48`, `server/routes/holds.js:7-22`
  Do: Use the queue when assigning returned copies and record fulfillment when an eligible patron collects a reserved copy.

- **f-0009** · should · score 2 · confidence 0.98 · effort s · state-and-concurrency — Returned loans can still be renewed
  After staff returns a late loan, the loan record remains and is marked returned. The member can still renew that closed loan by ID while it has a renewal left. The renewal route checks ownership and renewals but never checks the returned timestamp.
  Evidence: `server/routes/loans.js:23-38`, `server/routes/loans.js:41-53`
  Do: Restrict renewal to open loans in addition to enforcing the deadline and renewal count.

### server/services/availability.js `file.server.services.availability.js`
`server/services/availability.js`

- **f-0007** · must · score 1 · confidence 0.98 · effort s · correctness — Copies reserved on the hold shelf inflate availability
  A book with one shelf copy and one hold-shelf copy shows two available. Checkout requires shelf state, so the number includes a copy unavailable to the searching patron.
  Evidence: `SPEC.md:7`, `server/services/availability.js:4-6`, `server/routes/books.js:16-22`, `server/routes/loans.js:7-9`, `ui/book.js:19`
  Do: Count positions available for ordinary checkout and exclude hold-shelf copies reserved for another patron.

### server/services/fines.js `file.server.services.fines.js`
`server/services/fines.js`

- **f-0010** · must · score 1 · confidence 0.98 · effort s · correctness — Fines charge for fractions of a late day
  Returning a book two hours past due incurs 25 cents and a day plus two hours incurs 50 cents. The specification charges for full elapsed days only, with a 10 dollar cap.
  Evidence: `SPEC.md:12`, `server/services/fines.js:5-9`, `server/config.js:6-7`, `server/routes/loans.js:41-48`
  Do: Round positive lateness down to full days before multiplying and applying the existing cap.

### server/services/notify.js `file.server.services.notify.js`
`server/services/notify.js`

- **f-0015** · must · score 1 · confidence 0.98 · effort s · state-and-concurrency — The reminder job reports zero before delivery work completes
  With one eligible loan, the mail stub logs one reminder while the admin API reports zero. The async forEach callbacks increment sent after the function has already returned its count.
  Evidence: `SPEC.md:21`, `server/services/notify.js:12-21`, `server/routes/admin.js:16-17`, `ui/admin.js:33-36`
  Do: Await the reminder attempts and count completed successful deliveries before returning.

- **f-0016** · must · score 1 · confidence 0.98 · effort m · correctness — Reminders are logged without being sent
  A loan due in two days reaches sendEmail, which writes a log and returns without handing the message to a transport. The shipped server runs the job only when staff calls its endpoint, so the two-day window depends on an external trigger that is absent from the documented launch.
  Evidence: `SPEC.md:21`, `server/services/notify.js:7-19`, `server/app.js:33-36`, `server/app.js:87-93`
  Do: Connect the job to a mail transport and provide a documented trigger for the UTC two-day eligibility window. Verify that an eligible loan results in a delivered message.
  _Revised: p2 edit detail, p2 edit recommendation_

### server/services/search.js `file.server.services.search.js`
`server/services/search.js`

- **f-0005** · must · score 1 · confidence 0.98 · effort s · correctness — Search only folds the query to lowercase
  A search for blue or lane misses a title of Blue River or an author of Asha Lane. The stored title and author are compared as written, breaking the case-insensitive match requirement.
  Evidence: `SPEC.md:5`, `server/services/search.js:4-7`, `server/services/catalog-import.js:13-16`
  Do: Apply the same case-insensitive normalization to the stored title and author as to the query.

### server/util/validate.js `file.server.util.validate.js`
`server/util/validate.js`

- **f-0013** · must · score 1 · confidence 0.98 · effort s · correctness — ISBN-13 validation applies the weights in reverse
  Staff creation rejects valid ISBN 9783161484100 and accepts 9783161484102. The first digit gets weight 3 and the second gets weight 1, reversing the ISBN-13 algorithm.
  Evidence: `SPEC.md:19`, `server/util/validate.js:17-26`, `server/services/catalog-import.js:6-12`
  Do: Apply weights 1 and 3 starting with weight 1 on the first digit.

### ui/admin.html `file.ui.admin.html`
`ui/admin.html`

- **f-0026** · must · score 1 · confidence 0.98 · effort s · accessibility — The overdue report has no semantic column headers
  Title, Member and Due are rendered as data cells. Assistive technology cannot associate the cells below with columns through table header semantics.
  Evidence: `SPEC.md:30`, `ui/admin.html:15-19`, `ui/admin.js:12-19`
  Do: Move the column labels into a table header row with scoped column header cells.

### ui/book.html `file.ui.book.html`
`ui/book.html`

- **f-0022** · must · score 1 · confidence 0.98 · effort s · accessibility — Place hold cannot be reached or activated by keyboard
  Tab skips Place hold because the styled span is outside the tab order. It exposes plain text and a pointer click listener, which blocks a keyboard-only patron from submitting a hold.
  Evidence: `SPEC.md:26`, `ui/book.html:14-18`, `ui/book.js:22-32`
  Do: Use a native button for Place hold with its existing click behavior.
  _Revised: p2 edit detail_

### ui/modal.js `file.ui.modal.js`
`ui/modal.js`

- **f-0023** · must · score 1 · confidence 0.98 · effort s · accessibility — Shared dialogs leave keyboard focus outside and ignore Escape
  The message dialog is appended with ARIA attributes and a click-to-close button but no focus management or key handling. Opening it leaves focus on the originating control, tabbing can reach the background, and Escape cannot close it. Account, book, event and staff action messages all use this component.
  Evidence: `SPEC.md:27`, `ui/modal.js:4-23`, `ui/account.js:27-31`, `ui/book.js:28-29`, `ui/events.js:27-28`, `ui/admin.js:29-36`
  Do: Use modal behavior that places and contains focus, supports Escape, and restores focus to a valid control on dismissal. Associate the result text with the dialog so it is available when focus enters.
  _Revised: p2 edit recommendation_

### ui/search.html `file.ui.search.html`
`ui/search.html`

- **f-0020** · must · score 1 · confidence 0.98 · effort s · accessibility — The search field has no visible label
  The only description of the control is a placeholder that disappears on input. The form has no visible label naming the field or explaining that it accepts a title or author.
  Evidence: `SPEC.md:24`, `ui/search.html:14-18`
  Do: Add a persistent visible label associated with the search field.

- **f-0021** · must · score 1 · confidence 0.98 · effort s · accessibility — Updated result counts are not announced
  Search replaces the text of an ordinary paragraph without a live region or focus announcement. A screen reader user can submit a query and receive no announcement of the new count.
  Evidence: `SPEC.md:25`, `ui/search.html:15-20`, `ui/search.js:11-17`
  Do: Set up a persistent polite live region for the count before results are updated.

### ui/styles.css `file.ui.styles.css`
`ui/styles.css`

- **f-0024** · must · score 1 · confidence 0.98 · effort s · accessibility — Ordinary loan text misses AA contrast
  Non-overdue loan titles and dates are rendered in #b0b0b0 on white, a measured ratio of 2.17:1 against the required 4.5:1 for body text.
  Evidence: `SPEC.md:28`, `ui/styles.css:2-14`, `ui/styles.css:63-70`, `ui/account.js:20-23`
  Do: Darken the ordinary loan text to a color that reaches at least 4.5:1 on white.

- **f-0135** · could · score 2 · confidence 0.88 · effort s · responsive-behaviour — Long unbroken book titles can overflow narrow screens
  Staff can save an uninterrupted title and the UI inserts it into result links, the overdue table, and the add-book message. A token wider than the viewport has no wrap opportunity. The table has no scrolling container and the dialog only caps its box width, leaving overflowing text and requiring horizontal movement to read it. This follows from the markup and styles; no browser layout was measured.
  Evidence: `ui/admin.html:16-27`, `server/services/catalog-import.js:13-17`, `ui/search.js:18-22`, `ui/admin.js:14-18`, `ui/admin.js:28-30`, `ui/styles.css:17-21`, `ui/styles.css:77-99`
  Do: Allow long text to wrap inside results, table cells and dialogs, and contain horizontal scrolling inside the table area if its columns still exceed the viewport.

### Account with overdue loans `screen.account.overdue`
`ui/account.js`

- **f-0025** · must · score 1 · confidence 0.98 · effort s · accessibility — Overdue loans do not say Overdue
  The account applies a red class when a due time passes, but the rendered row still says only the title and due date. A user who cannot distinguish the color does not get the status in words.
  Evidence: `SPEC.md:29`, `ui/account.js:19-23`, `ui/styles.css:63-70`
  Do: Include a visible Overdue label in the loan row.

### server/middleware/rate-limit.js `file.server.middleware.rate-limit.js`
`server/middleware/rate-limit.js`

- **f-0014** · should · score 2 · confidence 0.98 · effort s · boundary-conditions — The limiter cannot enforce a 60-request rolling minute
  Each client's count resets when its initial fixed window expires. Requests just before the reset are forgotten even though they still fall within the preceding minute, so the configured limit can be exceeded in that interval.
  Evidence: `SPEC.md:20`, `server/middleware/rate-limit.js:4-21`, `server/config.js:9`
  Do: Account for accepted requests in the preceding 60 seconds across window boundaries.

### Account loan with its renewal used `screen.account.renewal-exhausted`
`ui/account.js`

- **f-0136** · should · score 2 · confidence 0.98 · effort s · affordance-clarity — The account offers renewal on ineligible loans
  An already-renewed loan and a past-due loan both show an enabled Renew button. The client renders that button for every row, so it invites patrons to start an action the loan policy disallows and explains the restriction only after an attempted renewal.
  Evidence: `SPEC.md:11`, `ui/account.js:19-33`, `server/routes/loans.js:23-33`
  Do: Show renewal only for eligible loans and explain when a loan is overdue or has used its renewal.

### Book details pending `screen.book.loading`
`ui/book.js`

- **f-0031** · should · score 2 · confidence 0.98 · effort s · loading-states — Data loads have no pending feedback
  On a slow connection, search leaves the old results or no content while waiting. Book details, loans, events and the overdue report leave their data areas blank on initial load without visible or announced loading feedback.
  Evidence: `ui/search.js:11-16`, `ui/book.html:14-18`, `ui/book.js:9-19`, `ui/account.js:14-19`, `ui/events.js:9-13`, `ui/admin.js:9-13`
  Do: Show a loading status for pending requests and distinguish refresh from initial load while preserving useful content.

### Missing book or identifier `screen.book.missing`
`ui/book.js`

- **f-0032** · should · score 2 · confidence 0.98 · effort s · affordance-clarity — Missing book pages still offer Place hold
  Open a book URL with a missing or unknown identifier. The unavailable book message changes the heading only and leaves the active Place hold control, which submits the unusable ID and gets another failure.
  Evidence: `ui/book.html:14-18`, `ui/book.js:7-14`, `ui/book.js:22-32`, `server/routes/holds.js:4-6`
  Do: Show the hold action only after a book has loaded successfully.

### Branch pages promised on the home page `screen.branch.unavailable`
`ui/components/footer.js`

- **f-0034** · should · score 2 · confidence 0.98 · effort s · affordance-clarity — The home page points readers to branch pages that do not exist
  The footer says branch pages contain opening hours, but the site has no branch page, branch link, or UI call to the existing branches API. A visitor cannot find the hours promised on the home page.
  Evidence: `ui/components/footer.js:2-8`, `ui/index.html:15-27`, `ui/components/header.js:2-7`, `server/app.js:22`, `server/routes/branches.js:6-11`
  Do: Expose a branches and opening-hours view from the home page and main navigation.

### No upcoming events `screen.events.empty`
`ui/events.js`

- **f-0030** · should · score 2 · confidence 0.98 · effort s · empty-states — Empty loan, event and overdue lists are unexplained
  Successful empty arrays render a blank list on account and events, or a header-only table in staff. Visitors cannot tell whether there are no records, content has not loaded, or the view failed.
  Evidence: `ui/account.html:13-18`, `ui/account.js:14-19`, `ui/admin.html:15-19`, `ui/admin.js:9-13`, `ui/events.html:13-16`, `ui/events.js:9-13`
  Do: Render a distinct successful empty message for each list.

### Registration confirmation `screen.events.register-ok`
`ui/events.js`

- **f-0019** · should · score 2 · confidence 0.98 · effort s · state-and-concurrency — Repeated registration consumes another seat
  A member can click Register again after success and receive a second confirmation for the same event. Each call inserts a row and counts all rows toward capacity, so another patron can be told the event is full because one member is counted twice.
  Evidence: `server/routes/events.js:11-17`, `ui/events.js:19-29`
  Do: Enforce one registration per member and event and reflect the registered state on the button.

- **f-0134** · should · score 2 · confidence 0.98 · effort s · state-and-concurrency — Registration can succeed after an event starts
  Leave the events page open until an event starts, then press its Register button. The list endpoint excludes it after the start, but the registration endpoint checks only existence and capacity. A completed event accepted a new registration and the UI would say the patron is registered.
  Evidence: `server/routes/events.js:4-8`, `server/routes/events.js:11-17`, `ui/events.js:19-29`
  Do: Recheck the event start time during registration and surface an event-closed message for stale pages.

### Search API rejects the request `screen.search.http-error`
`ui/search.js`

- **f-0029** · should · score 2 · confidence 0.98 · effort m · error-states — Failed API calls leave panels blank, stale or misleading
  A failed search response displays undefined books found and then throws before clearing the old rows. Signed-out loan loads and staff 403 responses throw when mapping missing arrays, public event failures do likewise, and book details label any HTTP failure Book not found. A rejected fetch in these loaders or action handlers has no user feedback.
  Evidence: `ui/search.js:11-24`, `ui/account.js:14-19`, `ui/account.js:27-44`, `ui/admin.js:9-13`, `ui/admin.js:25-39`, `ui/events.js:9-13`, `ui/events.js:22-29`, `ui/book.js:9-15`, `ui/book.js:22-29`
  Do: Check status before using a success-only response shape. Show sign-in guidance for 401, a staff-only message for 403, a missing-record message for 404, and a retryable message for network or server failures.
  _Revised: p2 edit recommendation_

### Search before submission `screen.search.initial`
`ui/search.js`

- **f-0028** · should · score 2 · confidence 0.98 · effort s · affordance-clarity — The pager can run before a search or with an unsubmitted query
  Both pager buttons start enabled. Previous can request page zero before any search, and editing the field then pressing Next switches to page two of the unsubmitted text instead of paging the displayed results.
  Evidence: `ui/search.html:15-24`, `ui/search.js:9-13`, `ui/search.js:26-42`
  Do: Bind paging to committed search results and enable controls only when a page exists in that direction.

### Late previous response after a newer search `screen.search.stale-response`
`ui/search.js`

- **f-0027** · should · score 2 · confidence 0.98 · effort s · state-and-concurrency — An older search can overwrite newer results
  Submit two different searches and let the first resolve last. The first response overwrites the second result list and count, and its pager state is computed using the current shared page value.
  Evidence: `ui/search.js:9-27`, `ui/search.js:30-42`
  Do: Apply a response only if it still matches the latest submitted query and page.

### Display name edit form `screen.account.profile`
`ui/account.js`

- **f-0033** · could · score 2 · confidence 0.90 · effort s · affordance-clarity — The display-name form never shows the saved value
  Opening the account screen for a member with a saved display name shows an empty input. The client only loads loans and never calls the existing profile read endpoint, so members must retype values to make even a small correction.
  Evidence: `ui/account.html:16-20`, `ui/account.js:14-19`, `ui/account.js:39-46`, `server/app.js:25-26`, `server/routes/members.js:11-17`
  Do: Populate the editor with the member's current display name when the account page loads.

### Staff report with rows and staff actions `screen.admin.ready`
`ui/admin.js`

- **f-0035** · could · score 2 · confidence 0.90 · effort s · affordance-clarity — Staff cannot navigate to the staff page
  Even after the UI is hosted and a valid staff session exists, the main and home navigation never link to the staff page. Staff must already know the file URL to find the report and staff actions.
  Evidence: `ui/components/header.js:2-7`, `ui/index.html:16-20`, `ui/admin.html:13-32`
  Do: Provide a discoverable staff navigation entry for authorized users.

### package.json `file.package.json`
`package.json`

- **f-0038** · note · score 4 · confidence 0.95 · effort m · maintainability — The ES module setting matches the source syntax, the start command resolves to the entry point and no test or setup command is declared.
  Evidence: `package.json:6`

### ponder-skill/lenses/architecture.md `file.ponder-skill.lenses.architecture.md`
`ponder-skill/lenses/architecture.md`

- **f-0041** · note · score 3 · confidence 0.95 · effort m · maintainability — Bundled review reference for architecture boundaries. The review scope is the app behavior and interface.
  Evidence: `ponder-skill/lenses/architecture.md:137`
  _Revised: p1 change severity_

### ponder-skill/lenses/code.md `file.ponder-skill.lenses.code.md`
`ponder-skill/lenses/code.md`

- **f-0042** · note · score 3 · confidence 0.95 · effort m · maintainability — Applied the code lens to source inventory, direct callers, error paths, time and data boundaries and lifecycle checks.
  Evidence: `ponder-skill/lenses/code.md:29`
  _Revised: p1 change severity_

### ponder-skill/lenses/copy.md `file.ponder-skill.lenses.copy.md`
`ponder-skill/lenses/copy.md`

- **f-0043** · note · score 3 · confidence 0.95 · effort m · maintainability — Bundled copy review reference. Interface wording was checked where it changes status, meaning or discoverability.
  Evidence: `ponder-skill/lenses/copy.md:28`
  _Revised: p1 change severity_

### ponder-skill/lenses/_custom-template.md `file.ponder-skill.lenses.custom-template.md`
`ponder-skill/lenses/_custom-template.md`

- **f-0040** · note · score 3 · confidence 0.95 · effort m · maintainability — Checked the custom rubric format for combining code files and UI states in one session.
  Evidence: `ponder-skill/lenses/_custom-template.md:2`
  _Revised: p1 change severity_

### ponder-skill/lenses/docs.md `file.ponder-skill.lenses.docs.md`
`ponder-skill/lenses/docs.md`

- **f-0044** · note · score 3 · confidence 0.95 · effort m · maintainability — Bundled documentation review reference. Startup instructions were checked against the actual server.
  Evidence: `ponder-skill/lenses/docs.md:27`
  _Revised: p1 change severity_

### ponder-skill/lenses/product.md `file.ponder-skill.lenses.product.md`
`ponder-skill/lenses/product.md`

- **f-0045** · note · score 3 · confidence 0.95 · effort m · maintainability — Bundled product review reference. SPEC.md defines the expected product behavior for this review.
  Evidence: `ponder-skill/lenses/product.md:83`
  _Revised: p1 change severity_

### ponder-skill/lenses/security.md `file.ponder-skill.lenses.security.md`
`ponder-skill/lenses/security.md`

- **f-0046** · note · score 3 · confidence 0.95 · effort m · maintainability — Bundled security review reference. Checked the explicit staff guards and request count spec in the app.
  Evidence: `ponder-skill/lenses/security.md:40`
  _Revised: p1 change severity_

### ponder-skill/lenses/tests.md `file.ponder-skill.lenses.tests.md`
`ponder-skill/lenses/tests.md`

- **f-0047** · note · score 3 · confidence 0.95 · effort m · maintainability — Bundled test review reference. The app has no existing tests, so local probes verified representative behavior.
  Evidence: `ponder-skill/lenses/tests.md:29`
  _Revised: p1 change severity_

### ponder-skill/lenses/ui.md `file.ponder-skill.lenses.ui.md`
`ponder-skill/lenses/ui.md`

- **f-0048** · note · score 3 · confidence 0.95 · effort m · maintainability — Applied route, state, overlay and navigation sweeps and the UI criteria to the static app and its scripts.
  Evidence: `ponder-skill/lenses/ui.md:161`
  _Revised: p1 change severity_

### ponder-skill/references/harness-notes.md `file.ponder-skill.references.harness-notes.md`
`ponder-skill/references/harness-notes.md`

- **f-0049** · note · score 3 · confidence 0.95 · effort m · maintainability — Bundled execution reference. Review work stays inside the folder with sequential perspectives.
  Evidence: `ponder-skill/references/harness-notes.md:1`
  _Revised: p1 change severity_

### ponder-skill/references/perspectives.md `file.ponder-skill.references.perspectives.md`
`ponder-skill/references/perspectives.md`

- **f-0050** · note · score 3 · confidence 0.95 · effort m · maintainability — Applied the four perspective roles, mechanical evidence checks and sequential deliberation.
  Evidence: `ponder-skill/references/perspectives.md:1`
  _Revised: p1 change severity_

### ponder-skill/references/protocol.md `file.ponder-skill.references.protocol.md`
`ponder-skill/references/protocol.md`

- **f-0051** · note · score 3 · confidence 0.95 · effort m · maintainability — Checked input shapes, strict scan, grade, delta, decision and reconciliation semantics.
  Evidence: `ponder-skill/references/protocol.md:1`
  _Revised: p1 change severity_

### ponder-skill/references/worked-example.md `file.ponder-skill.references.worked-example.md`
`ponder-skill/references/worked-example.md`

- **f-0052** · note · score 3 · confidence 0.95 · effort m · maintainability — Bundled example of inventory, findings, revision and convergence for a UI review.
  Evidence: `ponder-skill/references/worked-example.md:1`
  _Revised: p1 change severity_

### ponder-skill/SKILL.md `file.ponder-skill.skill.md`
`ponder-skill/SKILL.md`

- **f-0039** · note · score 3 · confidence 0.95 · effort m · maintainability — Read the local review workflow, coverage rules, per-pass sequence and stopping requirements.
  Evidence: `ponder-skill/SKILL.md:6`
  _Revised: p1 change severity_

### README.md `file.readme.md`
`README.md`

- **f-0036** · note · score 4 · confidence 0.95 · effort m · maintainability — Reviewed the sole startup command and stated division between the JSON API and plain HTML UI. The server startup defect is recorded on the server entry point.
  Evidence: `README.md:2`

### server/config.js `file.server.config.js`
`server/config.js`

- **f-0053** · note · score 4 · confidence 0.95 · effort m · maintainability — The duration, renewal count, fine values, time horizon, rate limit and page sizes match the specified constants.
  Evidence: `server/config.js:2`

### server/db.js `file.server.db.js`
`server/db.js`

- **f-0054** · note · score 4 · confidence 0.95 · effort m · maintainability — Reviewed lazy in-memory tables, insertion order, identity lookup, live object updates and snapshot filtering. The session establishment defect is recorded at the auth boundary.
  Evidence: `server/db.js:3`

### server/middleware/errors.js `file.server.middleware.errors.js`
`server/middleware/errors.js`

- **f-0055** · note · score 4 · confidence 0.95 · effort m · maintainability — Client errors with explicit 4xx status keep their text and unexpected errors receive a generic response. The request parsing and error-containment defects are anchored at the dispatcher.
  Evidence: `server/middleware/errors.js:2`

### server/routes/admin.js `file.server.routes.admin.js`
`server/routes/admin.js`

- **f-0056** · note · score 4 · confidence 0.95 · effort m · maintainability — Reviewed the add, overdue and reminder routes with the caller guards. The overdue list excludes returned loans and reports only past due dates.
  Evidence: `server/routes/admin.js:2`

### server/routes/health.js `file.server.routes.health.js`
`server/routes/health.js`

- **f-0057** · note · score 4 · confidence 0.95 · effort m · maintainability — Reviewed readiness response and process-relative uptime output. The API returns the expected health payload.
  Evidence: `server/routes/health.js:4`

### server/routes/members.js `file.server.routes.members.js`
`server/routes/members.js`

- **f-0058** · note · score 4 · confidence 0.95 · effort m · maintainability — The profile read strips staff notes and updates only the display name. The missing prepopulation is recorded at the account UI.
  Evidence: `server/routes/members.js:2`

### server/services/catalog-import.js `file.server.services.catalog-import.js`
`server/services/catalog-import.js`

- **f-0059** · note · score 3 · confidence 0.95 · effort m · maintainability — Followed required fields, check-digit validation, normalization and insertion. The validator and malformed-request findings cover the observed defects.
  Evidence: `server/services/catalog-import.js:2`
  _Revised: p1 change severity_

### server/util/dates.js `file.server.util.dates.js`
`server/util/dates.js`

- **f-0060** · note · score 4 · confidence 0.95 · effort m · maintainability — Whole-day arithmetic operates in UTC and avoids local daylight-saving transitions. The fine rounding defect is in its caller.
  Evidence: `server/util/dates.js:2`

### server/util/ids.js `file.server.util.ids.js`
`server/util/ids.js`

- **f-0061** · note · score 4 · confidence 0.95 · effort m · maintainability — Reviewed the collection prefix and generated random UUID suffix used by the in-memory store.
  Evidence: `server/util/ids.js:2`

### server/util/log.js `file.server.util.log.js`
`server/util/log.js`

- **f-0062** · note · score 4 · confidence 0.95 · effort m · maintainability — Reviewed threshold filtering, structured payload and stdout or stderr selection. The reminder delivery defect is in the caller.
  Evidence: `server/util/log.js:11`

### server/util/money.js `file.server.util.money.js`
`server/util/money.js`

- **f-0063** · note · score 4 · confidence 0.95 · effort m · maintainability — Reviewed integer cents conversion for display and confirmed the formatter has no app caller.
  Evidence: `server/util/money.js:5`

### server/util/strings.js `file.server.util.strings.js`
`server/util/strings.js`

- **f-0064** · note · score 4 · confidence 0.95 · effort m · maintainability — Reviewed title and author slug normalization and confirmed truncate has no app caller.
  Evidence: `server/util/strings.js:2`

### SPEC.md `file.spec.md`
`SPEC.md`

- **f-0037** · note · score 4 · confidence 0.95 · effort m · maintainability — Read all 20 requirements across catalogue, loans, holds, safety, interface, branches and events. Used these as the acceptance criteria.
  Evidence: `SPEC.md:2`

### ui/account.html `file.ui.account.html`
`ui/account.html`

- **f-0065** · note · score 4 · confidence 0.95 · effort m · maintainability — The account editor has a visible associated label and a native submit button. The dynamic loan-list variants cover the missing status feedback.
  Evidence: `ui/account.html:1`

### ui/account.js `file.ui.account.js`
`ui/account.js`

- **f-0066** · note · score 4 · confidence 0.95 · effort m · maintainability — Reviewed overdue rendering, profile form, loading and refusal paths, and both dialog call sites. The distinct defects are attached to their UI states or shared components.
  Evidence: `ui/account.js:2`

### ui/admin.js `file.ui.admin.js`
`ui/admin.js`

- **f-0067** · note · score 4 · confidence 0.95 · effort m · maintainability — Reviewed report rendering, validation responses and reminder completion states. Response handling defects are recorded on their UI state or server service.
  Evidence: `ui/admin.js:2`

### ui/book.js `file.ui.book.js`
`ui/book.js`

- **f-0068** · note · score 4 · confidence 0.95 · effort m · maintainability — Reviewed details lookup, hold submission and feedback from each HTTP branch. Keyboard behavior belongs to the hold markup and failure states to their screen units.
  Evidence: `ui/book.js:2`

### ui/components/footer.js `file.ui.components.footer.js`
`ui/components/footer.js`

- **f-0069** · note · score 3 · confidence 0.95 · effort m · maintainability — The markup creates a footer landmark. The promise about absent branch pages is recorded once on the branch UI state.
  Evidence: `ui/components/footer.js:2`
  _Revised: p1 change severity_

### ui/components/header.js `file.ui.components.header.js`
`ui/components/header.js`

- **f-0070** · note · score 3 · confidence 0.95 · effort m · maintainability — The shared navigation exposes native links, an accessible landmark name and a current-page attribute on explicit filenames. Missing staff and branch navigation have their own findings.
  Evidence: `ui/components/header.js:9`
  _Revised: p1 change severity_

### ui/events.html `file.ui.events.html`
`ui/events.html`

- **f-0071** · note · score 4 · confidence 0.95 · effort m · maintainability — The event page provides a heading, main landmark, skip link and a list container for dynamically loaded events.
  Evidence: `ui/events.html:1`

### ui/events.js `file.ui.events.js`
`ui/events.js`

- **f-0072** · note · score 4 · confidence 0.95 · effort m · maintainability — Reviewed event list date formatting and the accessible native register controls. Registration and load failures are recorded on their state units.
  Evidence: `ui/events.js:2`

### ui/index.html `file.ui.index.html`
`ui/index.html`

- **f-0073** · note · score 4 · confidence 0.95 · effort m · maintainability — The landing page has a named heading, main landmark, skip link and three native destination links. Missing branch navigation is recorded at the promised branch surface.
  Evidence: `ui/index.html:1`

### ui/search.js `file.ui.search.js`
`ui/search.js`

- **f-0074** · note · score 4 · confidence 0.95 · effort m · maintainability — Traced query submission, result construction, count updates, pagination, stale results and failure responses. Findings are anchored on the affected screen states.
  Evidence: `ui/search.js:2`

### Account opened while signed out `screen.account.denied`
`ui/account.js`

- **f-0097** · note · score 2 · confidence 0.90 · effort m · correctness — A signed-out response has no loans key and triggers an unhandled map error in the fixture.
  Evidence: `ui/account.js:3`
  _Revised: p1 change severity_

### Member with no loans `screen.account.empty`
`ui/account.js`

- **f-0095** · note · score 2 · confidence 0.90 · effort m · correctness — Successful zero loans leaves a blank list. This is one of the shared empty-list cases.
  Evidence: `ui/account.js:3`
  _Revised: p1 change severity_

### Loan list API failure `screen.account.http-error`
`ui/account.js`

- **f-0098** · note · score 2 · confidence 0.90 · effort m · correctness — An error response does not have the array needed for rendering.
  Evidence: `ui/account.js:3`
  _Revised: p1 change severity_

### Initial or post-renewal loan fetch pending `screen.account.loading`
`ui/account.js`

- **f-0096** · note · score 2 · confidence 0.90 · effort m · correctness — Initial and refresh requests perform no pending announcement or status update.
  Evidence: `ui/account.js:3`
  _Revised: p1 change severity_

### Loan list request fails offline `screen.account.network-error`
`ui/account.js`

- **f-0099** · note · score 2 · confidence 0.90 · effort m · correctness — The list remains blank or stale when the fetch rejects.
  Evidence: `ui/account.js:3`
  _Revised: p1 change severity_

### Display name request rejected `screen.account.profile-error`
`ui/account.js`

- **f-0106** · note · score 2 · confidence 0.90 · effort m · correctness — An HTTP failure gives a generic save message. Denial and recovery limitations are recorded centrally.
  Evidence: `ui/account.js:3`
  _Revised: p1 change severity_

### Display name save fails offline `screen.account.profile-network-error`
`ui/account.js`

- **f-0107** · note · score 2 · confidence 0.90 · effort m · correctness — A rejected save does not reach the confirmation or error dialogue.
  Evidence: `ui/account.js:3`
  _Revised: p1 change severity_

### Display name saved `screen.account.profile-ok`
`ui/account.js`

- **f-0105** · note · score 3 · confidence 0.90 · effort m · correctness — A response marked successful opens a Saved confirmation.
  Evidence: `ui/account.js:3`
  _Revised: p1 change severity_

### Display name save pending `screen.account.profile-pending`
`ui/account.js`

- **f-0104** · note · score 2 · confidence 0.90 · effort m · correctness — Saving awaits the response with the form unchanged and no pending state.
  Evidence: `ui/account.js:3`
  _Revised: p1 change severity_

### Loans with due dates and renewal buttons `screen.account.ready`
`ui/account.js`

- **f-0094** · note · score 2 · confidence 0.90 · effort m · correctness — Each loan has a title, date and native renewal button. Contrast and deadline logic are recorded at their sources.
  Evidence: `ui/account.js:3`
  _Revised: p1 change severity_

### Renewal rejected, including expired session `screen.account.renew-conflict`
`ui/account.js`

- **f-0102** · note · score 3 · confidence 0.90 · effort m · correctness — HTTP renewal refusal supplies its reason to the shared dialog.
  Evidence: `ui/account.js:3`
  _Revised: p1 change severity_

### Renewal request fails offline `screen.account.renew-network-error`
`ui/account.js`

- **f-0103** · note · score 2 · confidence 0.90 · effort m · correctness — A rejected renewal does not reach the message or reload calls.
  Evidence: `ui/account.js:3`
  _Revised: p1 change severity_

### Renewal confirmation `screen.account.renew-ok`
`ui/account.js`

- **f-0101** · note · score 3 · confidence 0.90 · effort m · correctness — The success path gives a short confirmation and refreshes the list.
  Evidence: `ui/account.js:3`
  _Revised: p1 change severity_

### Renewal pending `screen.account.renew-pending`
`ui/account.js`

- **f-0100** · note · score 2 · confidence 0.90 · effort m · correctness — The renewal keeps its button while waiting and puts no status on screen.
  Evidence: `ui/account.js:3`
  _Revised: p1 change severity_

### Book creation fails offline `screen.admin.add-network-error`
`ui/admin.js`

- **f-0126** · note · score 2 · confidence 0.90 · effort m · correctness — A rejected creation request gives no outcome message.
  Evidence: `ui/admin.js:3`
  _Revised: p1 change severity_

### Book creation confirmation `screen.admin.add-ok`
`ui/admin.js`

- **f-0123** · note · score 3 · confidence 0.90 · effort m · correctness — Success tells staff which title was added.
  Evidence: `ui/admin.js:3`
  _Revised: p1 change severity_

### Book creation pending `screen.admin.add-pending`
`ui/admin.js`

- **f-0122** · note · score 2 · confidence 0.90 · effort m · correctness — A request is pending with no change to the form state or feedback.
  Evidence: `ui/admin.js:3`
  _Revised: p1 change severity_

### Book creation rejected by API `screen.admin.add-rejected`
`ui/admin.js`

- **f-0125** · note · score 3 · confidence 0.90 · effort m · correctness — An input validation response is passed through to the shared message dialog.
  Evidence: `ui/admin.js:3`
  _Revised: p1 change severity_

### Browser blocks empty title, author, or ISBN `screen.admin.add-validation`
`ui/admin.js`

- **f-0124** · note · score 3 · confidence 0.90 · effort m · correctness — Native required controls block omitted text and associate each field with its visible label.
  Evidence: `ui/admin.js:3`
  _Revised: p1 change severity_

### Staff report opened while signed out or nonstaff `screen.admin.denied`
`ui/admin.js`

- **f-0119** · note · score 2 · confidence 0.90 · effort m · correctness — Both 401 and 403 omit overdue and the UI attempts to map the missing array.
  Evidence: `ui/admin.js:3`
  _Revised: p1 change severity_

### Staff report without overdue loans `screen.admin.empty`
`ui/admin.js`

- **f-0117** · note · score 2 · confidence 0.90 · effort m · correctness — With zero overdue items, the server succeeds but the table contains only column labels.
  Evidence: `ui/admin.js:3`
  _Revised: p1 change severity_

### Staff report API failure `screen.admin.http-error`
`ui/admin.js`

- **f-0120** · note · score 2 · confidence 0.90 · effort m · correctness — A failing response lacks the array consumed by the renderer.
  Evidence: `ui/admin.js:3`
  _Revised: p1 change severity_

### Staff report pending `screen.admin.loading`
`ui/admin.js`

- **f-0118** · note · score 2 · confidence 0.90 · effort m · correctness — Before the request completes only the labels and action controls render.
  Evidence: `ui/admin.js:3`
  _Revised: p1 change severity_

### Staff report fails offline `screen.admin.network-error`
`ui/admin.js`

- **f-0121** · note · score 2 · confidence 0.90 · effort m · correctness — A rejection leaves the header-only table with no diagnostic.
  Evidence: `ui/admin.js:3`
  _Revised: p1 change severity_

### Reminder job rejected `screen.admin.reminders-error`
`ui/admin.js`

- **f-0129** · note · score 3 · confidence 0.90 · effort m · correctness — The reminder HTTP rejection message is passed to the shared dialog.
  Evidence: `ui/admin.js:3`
  _Revised: p1 change severity_

### Reminder request fails offline `screen.admin.reminders-network-error`
`ui/admin.js`

- **f-0130** · note · score 2 · confidence 0.90 · effort m · correctness — A rejected reminder request gives no outcome message.
  Evidence: `ui/admin.js:3`
  _Revised: p1 change severity_

### Reminder count confirmation `screen.admin.reminders-ok`
`ui/admin.js`

- **f-0128** · note · score 2 · confidence 0.90 · effort m · correctness — The UI prints the returned count, whose incorrect value is recorded at the reminder job.
  Evidence: `ui/admin.js:3`
  _Revised: p1 change severity_

### Reminder job pending `screen.admin.reminders-pending`
`ui/admin.js`

- **f-0127** · note · score 2 · confidence 0.90 · effort m · correctness — The staff control remains shown while its job request is pending.
  Evidence: `ui/admin.js:3`
  _Revised: p1 change severity_

### Duplicate or otherwise rejected hold `screen.book.hold-conflict`
`ui/book.js`

- **f-0092** · note · score 3 · confidence 0.90 · effort m · correctness — The hold conflict response is passed through as the dialog message.
  Evidence: `ui/book.js:3`
  _Revised: p1 change severity_

### Hold attempted while signed out `screen.book.hold-denied`
`ui/book.js`

- **f-0091** · note · score 2 · confidence 0.90 · effort m · correctness — The dialog receives the sign-in error but the application has no way to establish that session.
  Evidence: `ui/book.js:3`
  _Revised: p1 change severity_

### Hold submission fails offline `screen.book.hold-network-error`
`ui/book.js`

- **f-0093** · note · score 2 · confidence 0.90 · effort m · correctness — A rejected hold fetch never reaches the dialog and the page gives no failure feedback.
  Evidence: `ui/book.js:3`
  _Revised: p1 change severity_

### Hold confirmation and queue position `screen.book.hold-ok`
`ui/book.js`

- **f-0090** · note · score 3 · confidence 0.90 · effort m · correctness — Success reports placement and queue position. The ordering and modal accessibility defects are recorded at their sources.
  Evidence: `ui/book.js:3`
  _Revised: p1 change severity_

### Hold submission pending `screen.book.hold-pending`
`ui/book.js`

- **f-0089** · note · score 2 · confidence 0.90 · effort m · correctness — The same control remains presented while the request waits. The shared loading and action failure paths were checked.
  Evidence: `ui/book.js:3`
  _Revised: p1 change severity_

### Book API fails or rate limits `screen.book.http-error`
`ui/book.js`

- **f-0087** · note · score 2 · confidence 0.90 · effort m · correctness — Any unsuccessful response shows the missing-book heading. The system-level failure finding includes this path.
  Evidence: `ui/book.js:3`
  _Revised: p1 change severity_

### Book details request fails offline `screen.book.network-error`
`ui/book.js`

- **f-0088** · note · score 2 · confidence 0.90 · effort m · correctness — Rejected details fetch leaves blank fields and an active hold control.
  Evidence: `ui/book.js:3`
  _Revised: p1 change severity_

### Book details with availability and hold action `screen.book.ready`
`ui/book.js`

- **f-0086** · note · score 2 · confidence 0.90 · effort m · correctness — The title, author and availability are explicit. The hold action and availability defects are recorded separately.
  Evidence: `ui/book.js:3`
  _Revised: p1 change severity_

### Event list API failure `screen.events.http-error`
`ui/events.js`

- **f-0110** · note · score 2 · confidence 0.90 · effort m · correctness — An API error lacks an events array and the module fails at map.
  Evidence: `ui/events.js:3`
  _Revised: p1 change severity_

### Upcoming events pending `screen.events.loading`
`ui/events.js`

- **f-0109** · note · score 2 · confidence 0.90 · effort m · correctness — The list is blank while the request is pending.
  Evidence: `ui/events.js:3`
  _Revised: p1 change severity_

### Event list fails offline `screen.events.network-error`
`ui/events.js`

- **f-0111** · note · score 2 · confidence 0.90 · effort m · correctness — An offline request leaves the events area blank.
  Evidence: `ui/events.js:3`
  _Revised: p1 change severity_

### Upcoming events with registration actions `screen.events.ready`
`ui/events.js`

- **f-0108** · note · score 3 · confidence 0.90 · effort m · correctness — Every item renders a named heading, formatted date and native button. The API ordering defect is recorded at the sort.
  Evidence: `ui/events.js:3`
  _Revised: p1 change severity_

### Registration attempted while signed out `screen.events.register-denied`
`ui/events.js`

- **f-0115** · note · score 2 · confidence 0.90 · effort m · correctness — The API gives a sign-in error but the user has no sign-in route.
  Evidence: `ui/events.js:3`
  _Revised: p1 change severity_

### Registration denied because event is full `screen.events.register-full`
`ui/events.js`

- **f-0113** · note · score 3 · confidence 0.90 · effort m · correctness — The API gives a specific full message which the UI passes to the shared dialog.
  Evidence: `ui/events.js:3`
  _Revised: p1 change severity_

### Registration after event disappears `screen.events.register-missing`
`ui/events.js`

- **f-0114** · note · score 3 · confidence 0.90 · effort m · correctness — The API gives a missing event message which the UI passes to the shared dialog.
  Evidence: `ui/events.js:3`
  _Revised: p1 change severity_

### Registration fails offline `screen.events.register-network-error`
`ui/events.js`

- **f-0116** · note · score 2 · confidence 0.90 · effort m · correctness — A rejected registration request does not reach its message.
  Evidence: `ui/events.js:3`
  _Revised: p1 change severity_

### Registration pending `screen.events.register-pending`
`ui/events.js`

- **f-0112** · note · score 2 · confidence 0.90 · effort m · correctness — The button remains actionable during the request. The duplicate reservation defect is recorded once.
  Evidence: `ui/events.js:3`
  _Revised: p1 change severity_

### Landing page when shared navigation fails to load `screen.home.module-error`
`ui/index.html`

- **f-0076** · note · score 2 · confidence 0.90 · effort m · correctness — With the shared header modules unavailable, the in-page cards still provide the main public destinations. The missing static hosting path is recorded once.
  Evidence: `ui/index.html:13`
  _Revised: p1 change severity_

### Static landing page, cards, header and footer `screen.home.ready`
`ui/index.html`

- **f-0075** · note · score 3 · confidence 0.90 · effort m · correctness — Static content gives visitors a clear heading and native links to the three main tasks.
  Evidence: `ui/index.html:13`
  _Revised: p1 change severity_

### Return to the underlying screen after closing the dialog `screen.modal.closed`
`ui/modal.js`

- **f-0132** · note · score 2 · confidence 0.90 · effort m · correctness — The native Close button removes the overlay but the component has no focus restoration.
  Evidence: `ui/modal.js:4`
  _Revised: p1 change severity_

### Shared message dialog open with text and Close `screen.modal.opened`
`ui/modal.js`

- **f-0131** · note · score 1 · confidence 0.90 · effort m · correctness — The modal accessibility defect covers focus entry, containment and Escape behavior.
  Evidence: `ui/modal.js:4`
  _Revised: p1 change severity_

### Submitted query has no matches `screen.search.empty-filtered`
`ui/search.js`

- **f-0081** · note · score 3 · confidence 0.90 · effort m · correctness — A successful empty query result explicitly says zero books found and leaves the search control available.
  Evidence: `ui/search.js:13`
  _Revised: p1 change severity_

### Blank query has no matches `screen.search.empty-query`
`ui/search.js`

- **f-0082** · note · score 3 · confidence 0.90 · effort m · correctness — Submitting an empty search returns zero results and allows immediate editing.
  Evidence: `ui/search.js:13`
  _Revised: p1 change severity_

### First result page `screen.search.first-page`
`ui/search.js`

- **f-0083** · note · score 2 · confidence 0.90 · effort m · correctness — A successful response disables Previous at page one. Incorrect row offsets are recorded on the API.
  Evidence: `ui/search.js:13`
  _Revised: p1 change severity_

### Last result page `screen.search.last-page`
`ui/search.js`

- **f-0084** · note · score 2 · confidence 0.90 · effort m · correctness — The Next condition includes reported total and size. The server page offset and client race are recorded separately.
  Evidence: `ui/search.js:13`
  _Revised: p1 change severity_

### First search pending `screen.search.loading`
`ui/search.js`

- **f-0077** · note · score 2 · confidence 0.90 · effort m · correctness — A pending first query leaves the count and list empty. The shared loading issue covers this state.
  Evidence: `ui/search.js:13`
  _Revised: p1 change severity_

### Search request fails offline `screen.search.network-error`
`ui/search.js`

- **f-0085** · note · score 2 · confidence 0.90 · effort m · correctness — A rejected search request has no failure handler and leaves earlier UI state in place.
  Evidence: `ui/search.js:13`
  _Revised: p1 change severity_

### Page change pending `screen.search.paging`
`ui/search.js`

- **f-0079** · note · score 2 · confidence 0.90 · effort m · correctness — The earlier page remains in view while the next request waits. Paging and stale-response defects are recorded separately.
  Evidence: `ui/search.js:13`
  _Revised: p1 change severity_

### New search pending over earlier results `screen.search.refetching`
`ui/search.js`

- **f-0078** · note · score 2 · confidence 0.90 · effort m · correctness — The previous result count and rows stay visible without pending feedback while a new query runs.
  Evidence: `ui/search.js:13`
  _Revised: p1 change severity_

### Search results with title and author `screen.search.results`
`ui/search.js`

- **f-0080** · note · score 3 · confidence 0.90 · effort m · correctness — Results present a book title as a native link followed by its author, with singular and plural count text.
  Evidence: `ui/search.js:13`
  _Revised: p1 change severity_

### Documented startup yields a JSON 404 at home `screen.startup.route-missing`
`server/app.js`

- **f-0133** · note · score 1 · confidence 0.90 · effort m · correctness — The documented startup was exercised through the request listener and returned JSON 404 at home.
  Evidence: `server/app.js:50`
  _Revised: p1 change severity_

## Retracted

Nothing was retracted.

## Deliberation

### Pass 1

- **skeptic** (confidence 0.96) — The in-memory API probe reproduced the main specification errors and confirmed the configured fine cap, 14-day duration, pagination sizes and staff 403 still work. The ISBN claim needed an example with differing sums, which is now checked both ways. I kept the startup failure distinct from the independent defects reached by invoking the server listener and UI modules separately. NOT DONE pending another pass over the omitted and edge states.
- **builder** (confidence 0.95) — The primary fixes have separable seams: the UI can be served at the HTTP entry point, catalog search and pagination are independent server operations, and modal behavior is shared by all four action pages. The closed-loan guard needs to survive the deadline correction because a returned loan can have a future due timestamp. NOT DONE pending a precise check of the reminder and registration recovery paths.
- **dreamer** (confidence 0.94) — The route-to-navigation comparison found two separate gaps after the hosting failure: staff has an HTML page with no navigation entry, while the footer promises branch pages with no corresponding document. The seeded API calls also traced holds past queue lookup into return and checkout, where the queue has no effect on lending. NOT DONE. The next pass should check stale registration links and view behavior with long titles.
- **empath** (confidence 0.98) — The launch and sign-in problems prevent whole workflows, and the missing button and dialog keyboard behavior prevents some patrons from using the same actions even after launch is repaired. The engine's summary input assigned task priorities from severity of the screen state, which gives repeated grade records the appearance of separate work. Mark those records as notes so the user can act on each problem once. NOT DONE until priorities and coverage notes are reconciled.

Resolution: 76 change (plus 133 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.97) — The staff role guard returns 403 for a member in the dispatcher probe, and the deadline and returned-loan findings need separate guards. The repeat-registration and expired-registration claims have distinct causes: there is neither a member-event identity check nor a start-time check. The wrong weekday and descending event order are direct, and the long-title claim is bounded to an uninterrupted token. DONE for the claims checked, with a fresh pass still owed for the additions.
- **builder** (confidence 0.97) — The failure-state recommendation now needs to distinguish absent sessions, missing books and temporary API problems from a legitimate empty response. For reminders, the count bug persists even with a production transport because the job does not await it. Clarify the actual log-only behavior separately and include a verified end-to-end criterion for the transport. DONE for proposed corrections pending convergence review.
- **dreamer** (confidence 0.95) — The events read and write paths apply different eligibility rules. A page can stay open until the event begins and then obtain a new registration for an event the API already considers past. A second cross-surface gap comes from unbounded catalogue titles feeding the search, loan and staff UI, which has no long-word wrapping or scoped table overflow. NOT DONE until the new claims receive an independent evidence check.
- **empath** (confidence 0.95) — An accepted registration for a completed event is misleading even if the attendee opens the page only a minute before start. Long catalogue titles hurt narrow and zoomed views, but the review has code evidence and no browser measurement of the rendered extent. The findings should preserve the distinction between payment and keyboard barriers and these narrower paths. DONE for priority, with the new paths to be rechecked.

Resolution: 2 add, 4 edit.

### Pass 3

- **skeptic** (confidence 0.98) — All 240 anchors resolve inside the folder, every source path is represented, and the repeated unit and dimension pairs concern different conditions. I compared the event start check against the independent capacity counter, and checked that long title text is placed into both table cells and the modal without a wrapping rule. DONE for the earlier set. The new loan affordance can be tested with the existing module fixture.
- **builder** (confidence 0.97) — The account list can use an eligibility value from its existing loan response and explain unavailable renewal in the row. The server still needs its own deadline and closed-loan checks. The past-event registration fix should likewise run in the write handler because the browser's view can become stale. DONE for fix boundaries.
- **dreamer** (confidence 0.97) — Account, events and staff reuse the same pattern of a completion dialog after offering an action whose current eligibility is left implicit. The last reproducible omission is a Renew button on an already-renewed or overdue loan, which the UI renders unconditionally even though one renewal is the limit. NOT DONE until the new state has been recorded and reviewed again.
- **empath** (confidence 0.95) — The overdue label and renewal availability can fail independently. Even with the overdue status in words, a patron can be invited to press Renew when the permitted renewal has already been spent. The outbound form feedback and asynchronous data panel findings retain their distinct effects. DONE for rank, with the renewal offer below the actual deadline correctness bug.

Resolution: 1 add, 1 unit-add.

### Pass 4

- **skeptic** (confidence 0.99) — A separate check passed the explicit staff guards, 14-day duration, renewal count limit and returned-loan exclusion from the normal account list. It also reproduced the queue still waiting after a return and second checkout, the fine changing at a partial day and the stale event accepting registration. The anchor validator passed all source and state entries, including the new renewal state. DONE.
- **builder** (confidence 0.97) — Checked that the status-handling recommendation can preserve existing API payloads and native controls. The UI can show clear loading, successful-empty and failure states in the same containers, while the server guards the write paths regardless of what a stale page shows. The existing 403, renewal-cap and return-list behavior give specific checks to retain. DONE.
- **dreamer** (confidence 0.97) — The most consequential failures happen where a policy check should feed the next action. The queue is recorded but lending ignores it, the upcoming-event filter never informs registration, and loan eligibility never informs the Renew control. I exercised those handoffs with an actual checkout and return and with a full event reached by repeat registration. DONE. The coverage now captures this pattern without a separate duplicate finding.
- **empath** (confidence 0.96) — A return and reborrow can bypass a waiting patron, and the additional UI affordance affects patrons who have already renewed or missed a deadline. They have different scopes, so the hold and actual renewal-rule violations keep their urgency above misleading controls. The source-based long-title finding remains a narrow usability issue. DONE.

Resolution: no deltas.

### Pass 5

- **skeptic** (confidence 0.99) — The final evidence check accounted for all 57 original paths, 128 graded units and 243 valid line anchors. Fresh fixture runs reproduced the specification bugs, confirmed common failure states and kept genuine guards and bounded defaults out of the issue list. The four shared unit-dimension pairs have different inputs, mechanisms and corrections. DONE.
- **builder** (confidence 0.98) — The last pass traces separate changes for startup and session establishment, hold service and hold ordering, and email delivery and email count. Those issues can be verified independently. For the interface, one shared dialog behavior and consistent responses to pending, empty and failed loads address the affected screens while preserving each page's useful native controls. DONE.
- **dreamer** (confidence 0.98) — Cross-checking the six HTML entries against static, shared and generated navigation accounted for book detail links and confirmed the two documented navigation gaps. Across the API and UI, the library often has a rule for a record but fails to carry it into the next action. The hold queue, event window and loan eligibility show where that disconnect matters to patrons. DONE.
- **empath** (confidence 0.97) — The main-workflow failures still deserve priority over minor navigation and profile inconvenience. The final markup sweep confirmed the keyboard hold barrier, unexplained search control, unannounced count and nonsemantic report headers, while the contrast calculation independently supports the low-vision finding. Browser reflow and screen-reader output were outside this fixture-based verification. DONE.

Resolution: no deltas.

## Ledger

217 deltas across 5 passes: 136 add, 4 edit, 76 change, 1 unit-add.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 133 add, 76 change | empath |
| 2 | 2 add, 4 edit | builder, dreamer |
| 3 | 1 add, 1 unit-add | dreamer |
| 4 | no deltas | — |
| 5 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
