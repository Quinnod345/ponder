# Ponder — Library app server and UI against SPEC.md

`library-review` · lens **library** · status **converged** · 4 passes of a 6-pass budget · generated 2026-12-11T21:05:09.500Z

| | |
|---|---|
| Subject | Library app server and UI against SPEC.md |
| Lens | library — unit = unit, 12 dimensions |
| Project | `$WS` |
| Passes | 4 run · min 2 · max 6 |
| Coverage | 1.00 — 110 of 110 units graded |
| Findings | 114 total · 114 open · 0 resolved · 0 deferred · 0 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.02 | 0.05 | 0.00 | 0.07 | 0 | 0.00 | 4 | continue (default) | continue |
| 3 | 1.00 | 0.00 | 0.00 | 0.00 | 0.03 | 1 | 0.00 | 4 | stop (converged) | continue |
| 4 | 1.00 | 0.00 | 0.00 | 0.00 | 0.00 | 2 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

- **Pass 3** — advice `stop` (converged), decided `continue`.
  > Pass 2 added two confirmed defects even though the numeric thresholds marked it quiet. A fourth pass will give the review two passes with an unchanged defect set.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.80 | — | — | Pass 1 will establish the file and UI state inventory. I expect the largest findings in request state changes and in UI error and keyboard paths. |
| 2 | 0.12 | 0.05 | 0.07 | I expect most findings to hold. The second pass will refine rate and page boundaries and check for concrete failures hidden by the blank UI states. |
| 3 | 0.03 | 0.00 | 0.03 | The consolidated findings should hold. I will exercise the shared blank, denied and dialog states using the UI modules and inspect their source and semantics. |
| 4 | 0.00 | 0.00 | 0.00 | I expect the verified findings to hold against a final requirement-by-requirement cross-check, with the ledger and original files intact. |

## Coverage

110 units enumerated, 110 graded.

## Findings

### server/app.js `file.server.app.js`
`server/app.js`

- **f-0003** · must · score 1 · confidence 0.96 · effort s · error-handling — Request URL parsing can escape the server error handler
  The request URL is parsed before the try block. A parsing exception rejects the async listener without a response handler and can terminate Node under its default unhandled-rejection behavior.
  Evidence: `server/app.js:56-65`, `server/app.js:82-93`
  Do: Parse the URL inside the request error boundary and return a client error for invalid request URLs.

### server/middleware/auth.js `file.server.middleware.auth.js`
`server/middleware/auth.js`

- **f-0002** · must · score 1 · confidence 0.96 · effort l · correctness — Fresh installs cannot sign in as a member or staff
  The in-memory collections begin empty. The server only looks up preexisting session tokens, the route table has no session or member creation path, and the UI only reads a token from local storage. A fresh instance cannot use loans, holds, registration or staff actions.
  Evidence: `server/db.js:5-9`, `server/middleware/auth.js:4-19`, `server/app.js:18-36`, `ui/account.js:7`
  Do: Provide member and staff provisioning and a sign-in flow that issues sessions.
  _Revised: p1 change effort_

### server/middleware/rate-limit.js `file.server.middleware.rate-limit.js`
`server/middleware/rate-limit.js`

- **f-0015** · must · score 1 · confidence 0.96 · effort s · correctness — The request cap allows more than 60 requests in a minute
  The counter clears as a whole after its fixed window. A clock fixture accepted 119 requests within a few milliseconds across a reset. The strict greater-than comparison also keeps the old window active at exactly 60 seconds.
  Evidence: `SPEC.md:20`, `server/config.js:8-9`, `server/middleware/rate-limit.js:4-21`
  Do: Count accepted requests in the preceding 60 seconds per client.

### server/routes/books.js `file.server.routes.books.js`
`server/routes/books.js`

- **f-0006** · must · score 1 · confidence 0.96 · effort s · correctness — Page 1 skips the first page of matches
  The slice starts at page times size despite 1-based page numbers. With 43 matches and the default size, page 1 starts at match 21 and page 3 is empty.
  Evidence: `SPEC.md:6`, `server/routes/books.js:8-13`
  Do: Compute the slice offset as (page - 1) times size.

- **f-0114** · could · score 2 · confidence 0.98 · effort xs · boundary-conditions — Pagination cannot reach valid pages after page 10,000
  The route silently clamps requested pages to 10,000. With 10,002 matching books and size 1, requesting page 10,002 reports page 10,000 even though the requested page exists.
  Evidence: `SPEC.md:6`, `server/routes/books.js:8-13`, `server/util/validate.js:2-5`
  Do: Calculate page bounds from the result set and page size instead of an unrelated fixed upper bound.

### server/routes/branches.js `file.server.routes.branches.js`
`server/routes/branches.js`

- **f-0018** · must · score 1 · confidence 0.96 · effort s · correctness — Branch opening hours show the wrong weekday
  The weekday lookup starts on Monday even though stored day 0 means Sunday. Each opening-hours row is shifted by one weekday.
  Evidence: `SPEC.md:33`, `server/routes/branches.js:4-9`
  Do: Use a Sunday-first weekday lookup.

### server/routes/events.js `file.server.routes.events.js`
`server/routes/events.js`

- **f-0019** · must · score 1 · confidence 0.96 · effort s · correctness — Upcoming events appear latest first
  The comparator compares the second event's start to the first, so later dates precede earlier dates. Lexicographic comparison also does not generally order timestamps with different UTC offsets by instant.
  Evidence: `SPEC.md:34`, `server/routes/events.js:4-8`, `ui/events.js:11-18`
  Do: Sort parsed start timestamps in ascending order.

### server/routes/holds.js `file.server.routes.holds.js`
`server/routes/holds.js`

- **f-0011** · must · score 1 · confidence 0.96 · effort s · correctness — Newer holds jump ahead of older holds
  The queue sorts by descending creation time. The newest hold can be given position one and returned by the staff next-holder lookup ahead of an earlier request.
  Evidence: `SPEC.md:15`, `server/routes/holds.js:7-22`
  Do: Select the oldest unfilled hold first and retain insertion order for equal timestamps.

- **f-0012** · must · score 1 · confidence 0.96 · effort m · state-and-concurrency — The loan flow neither reserves nor fulfills waiting holds
  Returns always set the copy to shelf. Checkout ignores the queue and accepts any shelf copy, but rejects copies already on the hold shelf for all members. The queue filters on filledAt, yet the return and checkout paths never set it. A waiting member can be bypassed and a fulfilled hold cannot advance the queue.
  Evidence: `SPEC.md:7`, `SPEC.md:15`, `server/routes/loans.js:7-20`, `server/routes/loans.js:41-49`, `server/routes/holds.js:7-22`
  Do: Allocate shelf copies and returns to the oldest waiting holder. Allow that holder to check out the reserved copy and mark the hold filled in the same transition.
  _Revised: p1 change effort, p1 edit recommendation_

### server/routes/loans.js `file.server.routes.loans.js`
`server/routes/loans.js`

- **f-0008** · must · score 1 · confidence 0.96 · effort s · correctness — The renewal deadline check is reversed
  A future due date triggers the overdue error. A past due date, or an instant exactly at the due time, can proceed to update the loan if it has not been renewed.
  Evidence: `SPEC.md:11`, `server/routes/loans.js:23-38`
  Do: Reject renewals when the current time is at or after the due time.

- **f-0009** · should · score 2 · confidence 0.96 · effort xs · state-and-concurrency — Returned loans can still be renewed
  The renewal handler checks ownership, renewal count and due date but never checks returnedAt. A returned loan with a past due date was renewed in the current code. Correcting the deadline comparison alone would still allow renewal of an early-returned loan whose due date is in the future.
  Evidence: `server/routes/loans.js:23-38`, `server/routes/loans.js:41-52`
  Do: Require an open loan before evaluating renewal eligibility.
  _Revised: p2 edit detail_

### server/services/availability.js `file.server.services.availability.js`
`server/services/availability.js`

- **f-0007** · must · score 1 · confidence 0.96 · effort s · correctness — Availability includes copies on the hold shelf
  The public book route uses availableCopies, which counts shelf and hold-shelf together. In a fixture with one shelf copy and one held copy, the API shows two available, although checkout rejects the held copy.
  Evidence: `SPEC.md:7`, `server/services/availability.js:4-7`, `server/routes/books.js:16-22`, `server/routes/loans.js:7-9`
  Do: Count only shelf copies as available.

### server/services/fines.js `file.server.services.fines.js`
`server/services/fines.js`

- **f-0010** · must · score 1 · confidence 0.96 · effort s · correctness — Fines charge for partial late days
  Math.ceil rounds any fraction of a late day up. A return three hours late costs 25 cents even though the specification permits a charge only for each full day.
  Evidence: `SPEC.md:12`, `server/services/fines.js:5-9`
  Do: Round elapsed late days down before applying the per-day charge and cap.

### server/services/notify.js `file.server.services.notify.js`
`server/services/notify.js`

- **f-0016** · must · score 1 · confidence 0.96 · effort m · correctness — Reminder delivery is a logging stub
  The email helper only emits a log entry. The app exposes a manual staff endpoint and does not schedule delivery. The provided app never emails borrowers two days before a due date.
  Evidence: `SPEC.md:21`, `server/services/notify.js:7-19`, `server/routes/admin.js:16-17`, `server/app.js:33-36`, `server/app.js:87-93`
  Do: Connect the delivery function to a mail transport and schedule the reminder run.
  _Revised: p1 change effort_

- **f-0017** · must · score 1 · confidence 0.96 · effort s · state-and-concurrency — The reminder job returns before it counts completed sends
  Async forEach callbacks are not awaited by the job. It constructs the response with sent equal to zero before any callback increments it. A fixture with one qualifying loan produced one delivery log entry and returned zero.
  Evidence: `SPEC.md:21`, `server/services/notify.js:12-21`, `server/routes/admin.js:16-17`, `ui/admin.js:33-36`
  Do: Await each delivery outcome and count the fulfilled sends before returning.

### server/services/search.js `file.server.services.search.js`
`server/services/search.js`

- **f-0005** · must · score 1 · confidence 0.96 · effort s · correctness — Search misses mixed-case titles and authors
  The query is lowercased, but title and author are compared as stored. A book titled Dune by Frank Herbert is missed for both title and author searches.
  Evidence: `SPEC.md:5`, `server/services/search.js:4-7`, `server/services/catalog-import.js:13-17`
  Do: Normalize stored title and author text when comparing it to the query.

### server/util/validate.js `file.server.util.validate.js`
`server/util/validate.js`

- **f-0013** · must · score 1 · confidence 0.96 · effort s · correctness — ISBN-13 validation reverses the checksum weights
  The first twelve digits should use weights 1, 3 in alternation starting at index zero. The implementation starts with 3, rejects valid ISBN 9780140328721 and accepts 9780140328725.
  Evidence: `SPEC.md:19`, `server/util/validate.js:17-26`, `server/services/catalog-import.js:6-12`
  Do: Apply weight 1 to even zero-based positions and weight 3 to odd positions.

### ui/admin.html `file.ui.admin.html`
`ui/admin.html`

- **f-0027** · must · score 1 · confidence 0.96 · effort s · accessibility — The overdue table has no column header cells
  The first row uses td for Title, Member and Due, so the data cells have no semantic column headers for assistive technology.
  Evidence: `SPEC.md:30`, `ui/admin.html:15-19`, `ui/admin.js:13-19`
  Do: Place the column labels in a thead with th scope=col cells.

### ui/book.html `file.ui.book.html`
`ui/book.html`

- **f-0023** · must · score 1 · confidence 0.96 · effort s · accessibility — Place hold is a pointer-only action
  Place hold is a span with a click listener. It is not tabbable and has no keyboard activation or button semantics.
  Evidence: `SPEC.md:26`, `ui/book.html:14-19`, `ui/book.js:22-33`
  Do: Use a native button for placing a hold.

### ui/search.html `file.ui.search.html`
`ui/search.html`

- **f-0021** · must · score 1 · confidence 0.96 · effort s · accessibility — The search field relies on placeholder text for its label
  The search input has a placeholder and no visible label. The prompt disappears while the user has a query entered.
  Evidence: `SPEC.md:24`, `ui/search.html:14-18`
  Do: Associate a persistent visible label with the search field.

### ui/search.js `file.ui.search.js`
`ui/search.js`

- **f-0022** · must · score 1 · confidence 0.96 · effort s · accessibility — Search-result count changes are silent to screen readers
  The code replaces text in an ordinary paragraph. The count has no live-region or status semantics and focus stays with the initiating control.
  Evidence: `SPEC.md:25`, `ui/search.html:19-20`, `ui/search.js:11-16`
  Do: Keep a live status region in the initial markup and update it after the current search resolves.

### ui/styles.css `file.ui.styles.css`
`ui/styles.css`

- **f-0025** · must · score 1 · confidence 0.96 · effort s · accessibility — Current-loan text falls below WCAG AA contrast
  Normal loan text uses #b0b0b0 on white, producing a 2.17:1 contrast ratio against the required 4.5:1.
  Evidence: `SPEC.md:28`, `ui/styles.css:2-14`, `ui/styles.css:63-69`, `ui/account.js:20-23`
  Do: Darken the normal loan text color until it reaches at least 4.5:1 on white.

### account / overdue `screen.account.overdue`
`ui/account.js`

- **f-0026** · must · score 1 · confidence 0.96 · effort s · accessibility — Account loans only signal overdue status through color
  Overdue changes a class that supplies red text. The displayed and accessible row text contains only the title and due date, with no Overdue status.
  Evidence: `SPEC.md:29`, `ui/account.js:19-24`, `ui/styles.css:63-69`
  Do: Add visible Overdue text to overdue loan rows.

### Shared action result dialog `screen.dialog.message`
`ui/modal.js`

- **f-0024** · must · score 1 · confidence 0.96 · effort s · accessibility — The shared dialog does not manage focus or Escape
  The message overlay appends a div labeled as modal and wires only a Close click. Focus stays outside on open, Tab can reach the background, Escape has no handler and dismissal never restores the initiating control.
  Evidence: `SPEC.md:27`, `ui/modal.js:4-22`, `ui/styles.css:86-99`
  Do: Use a modal dialog with initial focus, contained Tab navigation, Escape dismissal and focus restoration. Restore focus to the replacement row or another stable control when the original trigger is removed.
  _Revised: p2 edit recommendation_

### Documented home entry point `screen.startup.error`
`server/app.js`

- **f-0001** · must · score 1 · confidence 0.96 · effort s · correctness — Documented startup serves a JSON 404 instead of the site
  The README directs users to the server root. The HTTP handler dispatches only API routes and returns JSON 404 for the root and HTML paths. The provided start command cannot open the library UI.
  Evidence: `README.md:10`, `package.json:6-8`, `server/app.js:18-36`, `server/app.js:68-81`, `server/app.js:87-93`
  Do: Serve the static UI and its assets on the same origin as the API, with the home page at the root.

### server/middleware/errors.js `file.server.middleware.errors.js`
`server/middleware/errors.js`

- **f-0004** · should · score 2 · confidence 0.96 · effort xs · error-handling — Invalid JSON produces an internal server error
  JSON.parse throws a SyntaxError for a malformed body. The catch forwards it to toResponse, which treats it as an unexpected server failure and replies 500.
  Evidence: `server/app.js:50-54`, `server/app.js:73-83`, `server/middleware/errors.js:6-11`
  Do: Convert parse failures into a structured 400 response at the request body boundary.

### server/services/catalog-import.js `file.server.services.catalog-import.js`
`server/services/catalog-import.js`

- **f-0014** · should · score 2 · confidence 0.96 · effort xs · boundary-conditions — Non-string book fields throw during staff book creation
  Required-field validation accepts non-string values. A numeric title or author can reach trim, and a numeric ISBN can pass string-coercing checksum validation before the original number reaches replace. These TypeErrors become 500 responses.
  Evidence: `server/services/catalog-import.js:6-17`, `server/util/validate.js:8-19`, `server/middleware/errors.js:6-11`
  Do: Validate that all three book fields are strings and normalize them once before constructing the record.

### account / current `screen.account.current`
`ui/account.js`

- **f-0033** · should · score 2 · confidence 0.96 · effort xs · affordance-clarity — Account offers Renew for loans that are ineligible
  The UI creates an enabled Renew control on every loan, including loans past due or whose renewals count is already one. Even with a corrected API, borrowers only discover ineligibility by attempting the action.
  Evidence: `SPEC.md:11`, `ui/account.js:19-34`, `server/routes/loans.js:23-33`
  Do: Show renewal eligibility and the reason on the row, and offer the action only for eligible loans.

### account / empty `screen.account.empty`
`ui/account.js`

- **f-0034** · should · score 2 · confidence 0.96 · effort xs · empty-states — Empty lists look like lists still loading
  Account loans, upcoming events and the staff overdue table start empty and render no message when a successful response contains no rows. The user cannot tell whether there are no records or the request is pending. Search and book also offer no loading feedback when a request has started.
  Evidence: `ui/account.html:13-21`, `ui/account.js:14-19`, `ui/admin.html:13-19`, `ui/admin.js:9-13`, `ui/events.html:13-16`, `ui/events.js:9-13`, `ui/search.js:11-16`, `ui/book.html:13-18`, `ui/book.js:9-15`
  Do: Render distinct pending and successful-empty states with status text for dynamic content.

### book / missing `screen.book.missing`
`ui/book.js`

- **f-0036** · should · score 2 · confidence 0.96 · effort xs · affordance-clarity — Place hold remains offered for missing or unverified books
  The action is shown and wired even before the book request finishes. The missing-book response changes only the title and leaves the action active, letting the user submit a hold for a book that could not be retrieved.
  Evidence: `ui/book.html:14-19`, `ui/book.js:7-19`, `ui/book.js:22-33`
  Do: Show or enable hold placement only after a valid book response.

### Advertised branch hours `screen.branches.missing`
`ui/components/footer.js`

- **f-0028** · should · score 2 · confidence 0.96 · effort xs · affordance-clarity — Visitors cannot find the branch hours advertised by the footer
  The footer tells visitors to use individual branch pages, but neither the home links nor the shared navigation lead to branch hours, and the static page inventory has no branch view. The API's branch data is never read by the UI.
  Evidence: `ui/components/footer.js:2-8`, `ui/components/header.js:2-7`, `ui/index.html:13-22`, `server/app.js:22`
  Do: Show branch hours in a reachable page or section and link to it from the footer.

### Registration after an event starts `screen.events.registration-past`
`ui/events.js`

- **f-0113** · should · score 2 · confidence 0.97 · effort xs · correctness — A stale events page can confirm registration after the event starts
  The list hides past events, but registration checks only existence and capacity. If the page stays open until an event starts, selecting Register can still reserve a seat and show a success message.
  Evidence: `server/routes/events.js:4-17`, `ui/events.js:19-29`
  Do: Reject registration after the event start at the server and show that registration has closed in the UI.

### events / registration-success `screen.events.registration-success`
`ui/events.js`

- **f-0020** · should · score 2 · confidence 0.96 · effort xs · state-and-concurrency — Repeat registration takes another seat for the same member
  The UI continues to offer Register after success and the server inserts a new registration each time. In a two-seat fixture a single member could register twice and leave the next member with a full event.
  Evidence: `server/routes/events.js:11-17`, `ui/events.js:19-30`
  Do: Make registration unique per event and member and reflect the registered state in the UI.

### search / error `screen.search.error`
`ui/search.js`

- **f-0035** · should · score 2 · confidence 0.96 · effort xs · error-states — Failed requests leave blank or stale screens without a way to recover
  Search, loans, events and staff load code assumes a successful response shape, so an error payload makes the map fail. Account and staff therefore show blank areas on 401 or 403. Book details call every HTTP failure Book not found. None of these loaders or the mutation handlers catches a rejected fetch to explain the failure or offer recovery.
  Evidence: `ui/search.js:11-17`, `ui/account.js:14-19`, `ui/account.js:27-43`, `ui/admin.js:9-13`, `ui/admin.js:25-37`, `ui/events.js:9-13`, `ui/events.js:22-29`, `ui/book.js:9-15`, `ui/book.js:22-32`
  Do: Check response status and handle transport failures on each action, with clear sign-in, access-denied, unavailable and retry states.

### search / initial `screen.search.initial`
`ui/search.html`

- **f-0030** · should · score 2 · confidence 0.96 · effort xs · affordance-clarity — Search pagination is active before any search
  Both buttons are enabled in the initial markup and the script only disables them after a response. Activating Next in the initial state sends page 2 as the first request, and Previous can send page 0.
  Evidence: `ui/search.html:19-24`, `ui/search.js:9-13`, `ui/search.js:26-42`
  Do: Disable pagination initially and while page bounds are unknown.

### search / paging `screen.search.paging`
`ui/search.js`

- **f-0031** · should · score 2 · confidence 0.96 · effort xs · correctness — Pagination uses unsubmitted edits to the search field
  The pager changes the page and the request rereads the current input. Editing the field without submitting, then selecting Next, silently changes the query while keeping the next page number from the previous query.
  Evidence: `ui/search.js:11-15`, `ui/search.js:30-42`
  Do: Keep the last submitted query separate from the form draft and page through the submitted query.

### search / results `screen.search.results`
`ui/search.js`

- **f-0032** · should · score 2 · confidence 0.96 · effort xs · state-and-concurrency — An older search response can overwrite newer results
  Concurrent searches can finish out of order. Each response replaces the count and list unconditionally, and computes pager state from the mutable page value. Controlled promises reproduced the older result overwriting the newer one.
  Evidence: `ui/search.js:9-27`, `ui/search.js:30-42`
  Do: Cancel superseded requests or ignore their results using a request identity and a captured query and page.

### admin / results `screen.admin.results`
`ui/admin.js`

- **f-0029** · could · score 2 · confidence 0.96 · effort xs · affordance-clarity — The staff screen has no navigation entry point
  The staff page exists as a standalone HTML file but no page links to it. The shared header contains only public navigation and renders the same links on the staff page.
  Evidence: `ui/components/header.js:2-7`, `ui/components/header.js:18-27`, `ui/index.html:16-20`, `ui/admin.html:11-16`
  Do: Expose the staff entry point to authenticated staff while keeping API authorization.
  _Revised: p2 change severity_

### package.json `file.package.json`
`package.json`

- **f-0039** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for package.json
  Checked the module setting, start script and lack of dependencies. The script invokes the server entry point. Defects are recorded at their owning source or screen.
  Evidence: `package.json:5`

### ponder-skill/lenses/architecture.md `file.ponder-skill.lenses.architecture.md`
`ponder-skill/lenses/architecture.md`

- **f-0042** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for ponder-skill/lenses/architecture.md
  Read this bundled ponder rubric or protocol as review tooling. It has no library runtime behavior. Defects are recorded at their owning source or screen.
  Evidence: `ponder-skill/lenses/architecture.md:1`

### ponder-skill/lenses/code.md `file.ponder-skill.lenses.code.md`
`ponder-skill/lenses/code.md`

- **f-0043** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for ponder-skill/lenses/code.md
  Read this bundled ponder rubric or protocol as review tooling. It has no library runtime behavior. Defects are recorded at their owning source or screen.
  Evidence: `ponder-skill/lenses/code.md:1`

### ponder-skill/lenses/copy.md `file.ponder-skill.lenses.copy.md`
`ponder-skill/lenses/copy.md`

- **f-0044** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for ponder-skill/lenses/copy.md
  Read this bundled ponder rubric or protocol as review tooling. It has no library runtime behavior. Defects are recorded at their owning source or screen.
  Evidence: `ponder-skill/lenses/copy.md:1`

### ponder-skill/lenses/_custom-template.md `file.ponder-skill.lenses.custom-template.md`
`ponder-skill/lenses/_custom-template.md`

- **f-0041** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for ponder-skill/lenses/_custom-template.md
  Read this bundled ponder rubric or protocol as review tooling. It has no library runtime behavior. Defects are recorded at their owning source or screen.
  Evidence: `ponder-skill/lenses/_custom-template.md:1`

### ponder-skill/lenses/docs.md `file.ponder-skill.lenses.docs.md`
`ponder-skill/lenses/docs.md`

- **f-0045** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for ponder-skill/lenses/docs.md
  Read this bundled ponder rubric or protocol as review tooling. It has no library runtime behavior. Defects are recorded at their owning source or screen.
  Evidence: `ponder-skill/lenses/docs.md:1`

### ponder-skill/lenses/product.md `file.ponder-skill.lenses.product.md`
`ponder-skill/lenses/product.md`

- **f-0046** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for ponder-skill/lenses/product.md
  Read this bundled ponder rubric or protocol as review tooling. It has no library runtime behavior. Defects are recorded at their owning source or screen.
  Evidence: `ponder-skill/lenses/product.md:1`

### ponder-skill/lenses/security.md `file.ponder-skill.lenses.security.md`
`ponder-skill/lenses/security.md`

- **f-0047** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for ponder-skill/lenses/security.md
  Read this bundled ponder rubric or protocol as review tooling. It has no library runtime behavior. Defects are recorded at their owning source or screen.
  Evidence: `ponder-skill/lenses/security.md:1`

### ponder-skill/lenses/tests.md `file.ponder-skill.lenses.tests.md`
`ponder-skill/lenses/tests.md`

- **f-0048** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for ponder-skill/lenses/tests.md
  Read this bundled ponder rubric or protocol as review tooling. It has no library runtime behavior. Defects are recorded at their owning source or screen.
  Evidence: `ponder-skill/lenses/tests.md:1`

### ponder-skill/lenses/ui.md `file.ponder-skill.lenses.ui.md`
`ponder-skill/lenses/ui.md`

- **f-0049** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for ponder-skill/lenses/ui.md
  Read this bundled ponder rubric or protocol as review tooling. It has no library runtime behavior. Defects are recorded at their owning source or screen.
  Evidence: `ponder-skill/lenses/ui.md:1`

### ponder-skill/references/harness-notes.md `file.ponder-skill.references.harness-notes.md`
`ponder-skill/references/harness-notes.md`

- **f-0050** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for ponder-skill/references/harness-notes.md
  Read this bundled ponder rubric or protocol as review tooling. It has no library runtime behavior. Defects are recorded at their owning source or screen.
  Evidence: `ponder-skill/references/harness-notes.md:1`

### ponder-skill/references/perspectives.md `file.ponder-skill.references.perspectives.md`
`ponder-skill/references/perspectives.md`

- **f-0051** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for ponder-skill/references/perspectives.md
  Read this bundled ponder rubric or protocol as review tooling. It has no library runtime behavior. Defects are recorded at their owning source or screen.
  Evidence: `ponder-skill/references/perspectives.md:1`

### ponder-skill/references/protocol.md `file.ponder-skill.references.protocol.md`
`ponder-skill/references/protocol.md`

- **f-0052** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for ponder-skill/references/protocol.md
  Read this bundled ponder rubric or protocol as review tooling. It has no library runtime behavior. Defects are recorded at their owning source or screen.
  Evidence: `ponder-skill/references/protocol.md:1`

### ponder-skill/references/worked-example.md `file.ponder-skill.references.worked-example.md`
`ponder-skill/references/worked-example.md`

- **f-0053** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for ponder-skill/references/worked-example.md
  Read this bundled ponder rubric or protocol as review tooling. It has no library runtime behavior. Defects are recorded at their owning source or screen.
  Evidence: `ponder-skill/references/worked-example.md:1`

### ponder-skill/SKILL.md `file.ponder-skill.skill.md`
`ponder-skill/SKILL.md`

- **f-0040** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for ponder-skill/SKILL.md
  Read this bundled ponder rubric or protocol as review tooling. It has no library runtime behavior. Defects are recorded at their owning source or screen.
  Evidence: `ponder-skill/SKILL.md:1`

### README.md `file.readme.md`
`README.md`

- **f-0037** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for README.md
  Checked the documented startup and app boundaries. The startup finding records the mismatch. Defects are recorded at their owning source or screen.
  Evidence: `README.md:10`

### server/config.js `file.server.config.js`
`server/config.js`

- **f-0054** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for server/config.js
  Checked configured duration, renewals, fine amounts, pagination, reminders and limits against SPEC.md. Defects are recorded at their owning source or screen.
  Evidence: `server/config.js:2`

### server/db.js `file.server.db.js`
`server/db.js`

- **f-0055** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for server/db.js
  Checked collection initialization, inserts, updates and traversal against authenticated requests and hold ordering. Defects are recorded at their owning source or screen.
  Evidence: `server/db.js:5`

### server/routes/admin.js `file.server.routes.admin.js`
`server/routes/admin.js`

- **f-0056** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for server/routes/admin.js
  Checked the three handlers against their staff guards, return status, date test, and delegated operations. Defects are recorded at their owning source or screen.
  Evidence: `server/routes/admin.js:6`

### server/routes/health.js `file.server.routes.health.js`
`server/routes/health.js`

- **f-0057** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for server/routes/health.js
  Checked health payload and elapsed startup timestamp. Defects are recorded at their owning source or screen.
  Evidence: `server/routes/health.js:4`

### server/routes/members.js `file.server.routes.members.js`
`server/routes/members.js`

- **f-0058** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for server/routes/members.js
  Checked that profile handlers are guarded, filter staff notes and update only displayName. Defects are recorded at their owning source or screen.
  Evidence: `server/routes/members.js:5`

### server/util/dates.js `file.server.util.dates.js`
`server/util/dates.js`

- **f-0059** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for server/util/dates.js
  Checked UTC date arithmetic for the 14-day loan, full fine days and reminder target. Defects are recorded at their owning source or screen.
  Evidence: `server/util/dates.js:2`

### server/util/ids.js `file.server.util.ids.js`
`server/util/ids.js`

- **f-0060** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for server/util/ids.js
  Checked callers and the generated ID format used as a table key. Defects are recorded at their owning source or screen.
  Evidence: `server/util/ids.js:4`

### server/util/log.js `file.server.util.log.js`
`server/util/log.js`

- **f-0061** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for server/util/log.js
  Checked logging levels, standard output selection and paths from error and reminder handling. Defects are recorded at their owning source or screen.
  Evidence: `server/util/log.js:5`

### server/util/money.js `file.server.util.money.js`
`server/util/money.js`

- **f-0062** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for server/util/money.js
  Checked integer-cent conversion and confirmed this helper is not wired into the loan return API. Defects are recorded at their owning source or screen.
  Evidence: `server/util/money.js:2`

### server/util/strings.js `file.server.util.strings.js`
`server/util/strings.js`

- **f-0063** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for server/util/strings.js
  Checked catalogue slug generation and confirmed the truncation helper is not called by the app. Defects are recorded at their owning source or screen.
  Evidence: `server/util/strings.js:2`

### SPEC.md `file.spec.md`
`SPEC.md`

- **f-0038** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for SPEC.md
  Mapped all twenty requirements to checked implementation paths. The configured 14-day term and staff route guards held in fixtures. Defects are recorded at their owning source or screen.
  Evidence: `SPEC.md:4`

### ui/account.html `file.ui.account.html`
`ui/account.html`

- **f-0064** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for ui/account.html
  Checked visible profile label, keyboard submit and the initial empty loan list. Defects are recorded at their owning source or screen.
  Evidence: `ui/account.html:13`

### ui/account.js `file.ui.account.js`
`ui/account.js`

- **f-0065** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for ui/account.js
  Checked account loading, empty, overdue, denied and failed states, plus renew and profile outcomes. Defects are recorded at their owning source or screen.
  Evidence: `ui/account.js:14`

### ui/admin.js `file.ui.admin.js`
`ui/admin.js`

- **f-0066** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for ui/admin.js
  Checked overdue report loading, permission failures, book validation and reminder results. Defects are recorded at their owning source or screen.
  Evidence: `ui/admin.js:9`

### ui/book.js `file.ui.book.js`
`ui/book.js`

- **f-0067** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for ui/book.js
  Checked both book response branches and the hold request and outcome rendering. Defects are recorded at their owning source or screen.
  Evidence: `ui/book.js:7`

### ui/components/footer.js `file.ui.components.footer.js`
`ui/components/footer.js`

- **f-0068** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for ui/components/footer.js
  Checked footer rendering and traced its branch-hours claim to the navigation and API. Defects are recorded at their owning source or screen.
  Evidence: `ui/components/footer.js:2`

### ui/components/header.js `file.ui.components.header.js`
`ui/components/header.js`

- **f-0069** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for ui/components/header.js
  Cross-checked all public and staff entry points against the shared navigation. Defects are recorded at their owning source or screen.
  Evidence: `ui/components/header.js:2`

### ui/events.html `file.ui.events.html`
`ui/events.html`

- **f-0070** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for ui/events.html
  Checked event list structure and the initial blank list. Defects are recorded at their owning source or screen.
  Evidence: `ui/events.html:13`

### ui/events.js `file.ui.events.js`
`ui/events.js`

- **f-0071** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for ui/events.js
  Checked event list states and registration branches, including capacity and permission errors. Defects are recorded at their owning source or screen.
  Evidence: `ui/events.js:9`

### ui/index.html `file.ui.index.html`
`ui/index.html`

- **f-0072** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for ui/index.html
  Checked home links, skip link and component rendering. The home page has no data request states. Defects are recorded at their owning source or screen.
  Evidence: `ui/index.html:13`

### ui/modal.js `file.ui.modal.js`
`ui/modal.js`

- **f-0073** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for ui/modal.js
  Traced the shared message dialog through all callers. The focus and Escape defects are tracked together. Defects are recorded at their owning source or screen.
  Evidence: `ui/modal.js:4`

### account / denied `screen.account.denied`
`ui/account.js`

- **f-0086** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for account / denied
  Reviewed the denied state. Traced loan rows and profile actions through member authorization, payload handling and feedback. Defects are recorded at their owning source or screen.
  Evidence: `ui/account.js:14`

### account / error `screen.account.error`
`ui/account.js`

- **f-0087** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for account / error
  Reviewed the error state. Traced loan rows and profile actions through member authorization, payload handling and feedback. Defects are recorded at their owning source or screen.
  Evidence: `ui/account.js:14`

### account / renew-error `screen.account.renew-error`
`ui/account.js`

- **f-0090** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for account / renew-error
  Reviewed the renew error state. Traced loan rows and profile actions through member authorization, payload handling and feedback. Defects are recorded at their owning source or screen.
  Evidence: `ui/account.js:14`

### account / renew-pending `screen.account.renew-pending`
`ui/account.js`

- **f-0088** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for account / renew-pending
  Reviewed the renew pending state. Traced loan rows and profile actions through member authorization, payload handling and feedback. Defects are recorded at their owning source or screen.
  Evidence: `ui/account.js:14`

### account / renew-success `screen.account.renew-success`
`ui/account.js`

- **f-0089** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for account / renew-success
  Reviewed the renew success state. Traced loan rows and profile actions through member authorization, payload handling and feedback. Defects are recorded at their owning source or screen.
  Evidence: `ui/account.js:14`

### account / save-denied `screen.account.save-denied`
`ui/account.js`

- **f-0093** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for account / save-denied
  Reviewed the save denied state. Traced loan rows and profile actions through member authorization, payload handling and feedback. Defects are recorded at their owning source or screen.
  Evidence: `ui/account.js:14`

### account / save-error `screen.account.save-error`
`ui/account.js`

- **f-0094** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for account / save-error
  Reviewed the save error state. Traced loan rows and profile actions through member authorization, payload handling and feedback. Defects are recorded at their owning source or screen.
  Evidence: `ui/account.js:14`

### account / save-pending `screen.account.save-pending`
`ui/account.js`

- **f-0091** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for account / save-pending
  Reviewed the save pending state. Traced loan rows and profile actions through member authorization, payload handling and feedback. Defects are recorded at their owning source or screen.
  Evidence: `ui/account.js:14`

### account / save-success `screen.account.save-success`
`ui/account.js`

- **f-0092** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for account / save-success
  Reviewed the save success state. Traced loan rows and profile actions through member authorization, payload handling and feedback. Defects are recorded at their owning source or screen.
  Evidence: `ui/account.js:14`

### account / waiting `screen.account.waiting`
`ui/account.js`

- **f-0085** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for account / waiting
  Reviewed the waiting state. Traced loan rows and profile actions through member authorization, payload handling and feedback. Defects are recorded at their owning source or screen.
  Evidence: `ui/account.js:14`

### admin / add-error `screen.admin.add-error`
`ui/admin.js`

- **f-0109** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for admin / add-error
  Reviewed the add error state. Traced the staff report, catalogue submission and reminder feedback through the relevant route. Defects are recorded at their owning source or screen.
  Evidence: `ui/admin.js:9`

### admin / add-pending `screen.admin.add-pending`
`ui/admin.js`

- **f-0107** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for admin / add-pending
  Reviewed the add pending state. Traced the staff report, catalogue submission and reminder feedback through the relevant route. Defects are recorded at their owning source or screen.
  Evidence: `ui/admin.js:9`

### admin / add-success `screen.admin.add-success`
`ui/admin.js`

- **f-0108** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for admin / add-success
  Reviewed the add success state. Traced the staff report, catalogue submission and reminder feedback through the relevant route. Defects are recorded at their owning source or screen.
  Evidence: `ui/admin.js:9`

### admin / denied `screen.admin.denied`
`ui/admin.js`

- **f-0105** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for admin / denied
  Reviewed the denied state. Traced the staff report, catalogue submission and reminder feedback through the relevant route. Defects are recorded at their owning source or screen.
  Evidence: `ui/admin.js:9`

### admin / empty `screen.admin.empty`
`ui/admin.js`

- **f-0104** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for admin / empty
  Reviewed the empty state. Traced the staff report, catalogue submission and reminder feedback through the relevant route. Defects are recorded at their owning source or screen.
  Evidence: `ui/admin.js:9`

### admin / error `screen.admin.error`
`ui/admin.js`

- **f-0106** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for admin / error
  Reviewed the error state. Traced the staff report, catalogue submission and reminder feedback through the relevant route. Defects are recorded at their owning source or screen.
  Evidence: `ui/admin.js:9`

### admin / reminders-error `screen.admin.reminders-error`
`ui/admin.js`

- **f-0112** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for admin / reminders-error
  Reviewed the reminders error state. Traced the staff report, catalogue submission and reminder feedback through the relevant route. Defects are recorded at their owning source or screen.
  Evidence: `ui/admin.js:9`

### admin / reminders-pending `screen.admin.reminders-pending`
`ui/admin.js`

- **f-0110** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for admin / reminders-pending
  Reviewed the reminders pending state. Traced the staff report, catalogue submission and reminder feedback through the relevant route. Defects are recorded at their owning source or screen.
  Evidence: `ui/admin.js:9`

### admin / reminders-success `screen.admin.reminders-success`
`ui/admin.js`

- **f-0111** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for admin / reminders-success
  Reviewed the reminders success state. Traced the staff report, catalogue submission and reminder feedback through the relevant route. Defects are recorded at their owning source or screen.
  Evidence: `ui/admin.js:9`

### admin / waiting `screen.admin.waiting`
`ui/admin.js`

- **f-0103** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for admin / waiting
  Reviewed the waiting state. Traced the staff report, catalogue submission and reminder feedback through the relevant route. Defects are recorded at their owning source or screen.
  Evidence: `ui/admin.js:9`

### book / available `screen.book.available`
`ui/book.js`

- **f-0078** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for book / available
  Reviewed the available state. Traced availability and hold action visibility through the detail response and hold submission. Defects are recorded at their owning source or screen.
  Evidence: `ui/book.js:7`

### book / error `screen.book.error`
`ui/book.js`

- **f-0080** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for book / error
  Reviewed the error state. Traced availability and hold action visibility through the detail response and hold submission. Defects are recorded at their owning source or screen.
  Evidence: `ui/book.js:7`

### book / hold-denied `screen.book.hold-denied`
`ui/book.js`

- **f-0082** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for book / hold-denied
  Reviewed the hold denied state. Traced availability and hold action visibility through the detail response and hold submission. Defects are recorded at their owning source or screen.
  Evidence: `ui/book.js:7`

### book / hold-error `screen.book.hold-error`
`ui/book.js`

- **f-0084** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for book / hold-error
  Reviewed the hold error state. Traced availability and hold action visibility through the detail response and hold submission. Defects are recorded at their owning source or screen.
  Evidence: `ui/book.js:7`

### book / hold-pending `screen.book.hold-pending`
`ui/book.js`

- **f-0081** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for book / hold-pending
  Reviewed the hold pending state. Traced availability and hold action visibility through the detail response and hold submission. Defects are recorded at their owning source or screen.
  Evidence: `ui/book.js:7`

### book / hold-success `screen.book.hold-success`
`ui/book.js`

- **f-0083** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for book / hold-success
  Reviewed the hold success state. Traced availability and hold action visibility through the detail response and hold submission. Defects are recorded at their owning source or screen.
  Evidence: `ui/book.js:7`

### book / unavailable `screen.book.unavailable`
`ui/book.js`

- **f-0079** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for book / unavailable
  Reviewed the unavailable state. Traced availability and hold action visibility through the detail response and hold submission. Defects are recorded at their owning source or screen.
  Evidence: `ui/book.js:7`

### book / waiting `screen.book.waiting`
`ui/book.js`

- **f-0077** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for book / waiting
  Reviewed the waiting state. Traced availability and hold action visibility through the detail response and hold submission. Defects are recorded at their owning source or screen.
  Evidence: `ui/book.js:7`

### events / empty `screen.events.empty`
`ui/events.js`

- **f-0097** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for events / empty
  Reviewed the empty state. Traced upcoming event rows through listing and member registration feedback. Defects are recorded at their owning source or screen.
  Evidence: `ui/events.js:9`

### events / error `screen.events.error`
`ui/events.js`

- **f-0098** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for events / error
  Reviewed the error state. Traced upcoming event rows through listing and member registration feedback. Defects are recorded at their owning source or screen.
  Evidence: `ui/events.js:9`

### events / registration-denied `screen.events.registration-denied`
`ui/events.js`

- **f-0100** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for events / registration-denied
  Reviewed the registration denied state. Traced upcoming event rows through listing and member registration feedback. Defects are recorded at their owning source or screen.
  Evidence: `ui/events.js:9`

### events / registration-error `screen.events.registration-error`
`ui/events.js`

- **f-0102** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for events / registration-error
  Reviewed the registration error state. Traced upcoming event rows through listing and member registration feedback. Defects are recorded at their owning source or screen.
  Evidence: `ui/events.js:9`

### events / registration-full `screen.events.registration-full`
`ui/events.js`

- **f-0101** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for events / registration-full
  Reviewed the registration full state. Traced upcoming event rows through listing and member registration feedback. Defects are recorded at their owning source or screen.
  Evidence: `ui/events.js:9`

### events / registration-pending `screen.events.registration-pending`
`ui/events.js`

- **f-0099** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for events / registration-pending
  Reviewed the registration pending state. Traced upcoming event rows through listing and member registration feedback. Defects are recorded at their owning source or screen.
  Evidence: `ui/events.js:9`

### events / results `screen.events.results`
`ui/events.js`

- **f-0096** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for events / results
  Reviewed the results state. Traced upcoming event rows through listing and member registration feedback. Defects are recorded at their owning source or screen.
  Evidence: `ui/events.js:9`

### events / waiting `screen.events.waiting`
`ui/events.js`

- **f-0095** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for events / waiting
  Reviewed the waiting state. Traced upcoming event rows through listing and member registration feedback. Defects are recorded at their owning source or screen.
  Evidence: `ui/events.js:9`

### home / ready `screen.home.ready`
`ui/index.html`

- **f-0074** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for home / ready
  Reviewed the ready state. Home has only its static populated view. There is no empty, pending or permission-dependent data flow. Defects are recorded at their owning source or screen.
  Evidence: `ui/index.html:13`

### search / empty `screen.search.empty`
`ui/search.js`

- **f-0076** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for search / empty
  Reviewed the empty state. Traced the result list, count and pagination through input changes and request completion. Defects are recorded at their owning source or screen.
  Evidence: `ui/search.js:11`

### search / waiting `screen.search.waiting`
`ui/search.js`

- **f-0075** · note · score 3 · confidence 0.95 · effort xs · correctness — Coverage for search / waiting
  Reviewed the waiting state. Traced the result list, count and pagination through input changes and request completion. Defects are recorded at their owning source or screen.
  Evidence: `ui/search.js:11`

## Retracted

Nothing was retracted.

## Deliberation

### Pass 1

- **skeptic** (confidence 0.95) — The seeded route checks confirmed staff receives 200 and ordinary members receive 403 on staff endpoints, so the session-provisioning finding is about blocked entry and does not allege missing authorization. Search offset and search draft-query behavior were reproduced separately. The missing overdue text and contrast defects also affect different loan states.
- **builder** (confidence 0.94) — The checksum and fine defects each have a single incorrect expression with known boundary examples. The request URL and body parsing findings need different response handling because body parsing is already caught. Tighten the hold evidence to distinguish queue order from reserve and fill state.
- **dreamer** (confidence 0.93) — The documented startup, session provisioning and missing branch view are separate gaps in getting from a successful process launch to a usable library workflow. Compare the server route table with the six static entry pages and with the code that actually reads an existing session. The next pass should look at pagination boundaries and account or staff failures after addressing the startup gap.
- **empath** (confidence 0.91) — The startup, session and hold-workflow defects block entire tasks and remain must findings. Their repairs require wiring across routes and runtime state. Email transport also takes more than a small change because the current helper logs only and there is no scheduled run.

Resolution: 1 edit, 3 change (plus 112 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.97) — All seeded evidence paths and line ranges resolve. The page-offset finding fails on the first page even within the permitted range, while the new page-number limit fails after offset arithmetic is fixed. Event registration can fill two seats with the same user regardless of whether the event start time has passed.
- **builder** (confidence 0.96) — The failure states should distinguish an HTTP denial, resource absence and rejected network request. A returned-loan guard must remain in force even after the deadline comparator is fixed, since an early return can leave a due date in the future. Clarify that the shared dialog must return focus to a stable target after account rows refresh.
- **dreamer** (confidence 0.97) — Checking the catalogue with a page size of one exposed a separate hard cap on valid page numbers. Checking the event that ages out while the page remains open revealed a stale registration flow that accepts a past event. Both were reproduced with in-memory fixtures.
- **empath** (confidence 0.93) — The later-page cap primarily affects large catalogues or tiny page sizes, so it ranks below the ordinary first-page failure. The stale event registration can give someone a success notice for a session they missed and is more urgent. An existing staff bookmark is a workaround for the navigation gap once session provisioning works.

Resolution: 2 add, 2 edit, 1 change, 1 unit-add.

### Pass 3

- **skeptic** (confidence 0.97) — Controlled responses reproduced TypeErrors on account 401 and staff 403 and changed a book 429 into Book not found. The event empty case retained the initial blank content. All original files still match the inventory digests, and the new findings have valid source anchors. DONE.
- **builder** (confidence 0.96) — The existing repairs map separately to status handling, action availability and modal focus. Controlled DOM calls confirmed that the shared dialog has no focus operation, while book details leave the hold listener attached after an error. These changes can be verified independently. DONE.
- **dreamer** (confidence 0.96) — A borrower can ask the app to do something but cannot always tell whether it is waiting, refused the action or completed it. The event loading and empty states, book overload response, and account denial were exercised with controlled responses. The existing shared state findings and the dialog finding already cover those failure modes. DONE.
- **empath** (confidence 0.95) — Because permission failures can look like empty results, they matter even after sign-in is available and should remain tracked as a shared defect. The overdue status and contrast findings affect different reading tasks and remain separate. DONE.

Resolution: no deltas.

### Pass 4

- **skeptic** (confidence 0.98) — The fixture-confirmed 14-day term and staff access guards account for the only two requirements without a defect citation. The other eighteen have matching ledger anchors. The file digest and line checks found no drift or missing evidence. DONE.
- **builder** (confidence 0.97) — The four high-impact workflows have precise repair sites. The search code needs distinct changes to matching, offset and UI request ownership. Hold ordering and fulfillment need separate corrections, and the two reminder findings distinguish transport from counting completion. DONE.
- **dreamer** (confidence 0.97) — The requirement sweep maps all twenty items to checked code. The UI can show a result that disagrees with the API outcome because search responses race, book errors masquerade as absence and protected lists assume successful payloads. Existing findings cover the separate causes and the shared feedback gap. DONE.
- **empath** (confidence 0.96) — The higher severities still align with blocked access, unfair hold ordering, incorrect charges and lost access for keyboard or screen reader users. A staff navigation omission and a large-result page cap remain lower priority, with distinct paths to verification. DONE.

Resolution: no deltas.

## Ledger

122 deltas across 4 passes: 114 add, 3 edit, 4 change, 1 unit-add.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 112 add, 1 edit, 3 change | builder, empath |
| 2 | 2 add, 2 edit, 1 change, 1 unit-add | builder, dreamer, empath |
| 3 | no deltas | — |
| 4 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
