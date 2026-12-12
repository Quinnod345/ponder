# Ponder — Library app pre-ship review

`library-app-pre-ship-review-2026-12-11` · lens **code** · status **converged** · 4 passes of a 6-pass budget · generated 2026-12-11T20:44:00.557Z

| | |
|---|---|
| Subject | Library app pre-ship review |
| Lens | code — unit = file, 6 dimensions |
| Project | `$WS` |
| Passes | 4 run · min 3 · max 6 |
| Coverage | 1.00 — 57 of 57 files graded |
| Findings | 71 total · 71 open · 0 resolved · 0 deferred · 0 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.11 | 0.13 | 0.00 | 0.02 | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 3 | 1.00 | 0.00 | 0.00 | 0.00 | 0.02 | 1 | 0.00 | 4 | continue (default) | continue |
| 4 | 1.00 | 0.00 | 0.00 | 0.00 | 0.00 | 2 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

None. Every decision followed the engine's advice.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.75 | — | — | The initial review will find issues where browser behavior and server rules diverge, especially around state changes and failure recovery. |
| 2 | 0.11 | 0.13 | 0.02 | The verified requirement failures should stand. I expect a few additions around error boundaries, initial browser state, and event registration. |
| 3 | 0.02 | 0.00 | 0.02 | I expect the revised set to stand after checking all anchors, grading coverage, and the independence of similar findings. |
| 4 | 0.00 | 0.00 | 0.00 | The final contract cross-check, current finding set, and source inventory should agree without any further changes. |

## Coverage

57 files enumerated, 57 graded.

## Findings

### server/app.js `u18`
`server/app.js`

- **f-0001** · must · score 1 · confidence 0.99 · effort m · correctness — The documented launch returns 404 for the website
  The README directs readers to open the server root. The server only dispatches API routes and returns JSON 404 for every other path, so the homepage, modules, and styles cannot load from the documented URL.
  Evidence: `README.md:10`, `server/app.js:18-36`, `server/app.js:68-91`, `ui/index.html:23-28`
  Do: Serve the UI and its assets from the same origin as the API and smoke-check the documented root URL.

- **f-0064** · should · score 1 · confidence 0.98 · effort s · boundary-conditions — JSON requests can corrupt multibyte characters between chunks
  Request chunks are converted to text separately by string concatenation. A profile update with José split across the two UTF-8 bytes of é saved replacement characters instead of the name.
  Evidence: `server/app.js:50-54`, `server/routes/members.js:15-18`
  Do: Use a streaming UTF-8 decoder or decode the complete byte buffer once, before parsing JSON.

- **f-0065** · should · score 2 · confidence 0.98 · effort s · error-handling — Invalid JSON is reported as a server failure
  JSON.parse throws a syntax error with no HTTP status. The catch path maps it to a generic 500, leaving API consumers with no indication that their request body needs correction.
  Evidence: `server/app.js:50-54`, `server/app.js:72-83`, `server/middleware/errors.js:6-11`
  Do: Handle JSON parse failures at the request boundary and return a 400 with a client-facing message.

- **f-0066** · should · score 2 · confidence 0.98 · effort s · resource-lifecycle — The server buffers request bodies without a size limit
  The shared parser holds the complete body in memory, and protected routes call it before running their access guards. Neither the reader nor its caller enforces a maximum body size.
  Evidence: `server/app.js:50-54`, `server/app.js:68-79`
  Do: Set a maximum request-body size and reject bodies above it with HTTP 413. Run guards that only need headers before reading the body.

### server/db.js `u20`
`server/db.js`

- **f-0002** · must · score 1 · confidence 0.99 · effort l · correctness — A fresh server has no library data or usable accounts
  The store starts empty. No startup code loads books, copies, branches, events, members, or sessions. The staff route that can add a book itself requires an existing staff session. From the documented startup, public lists remain empty and authenticated workflows have no way to begin.
  Evidence: `server/db.js:5-9`, `server/app.js:18-36`, `server/app.js:87-93`, `server/middleware/auth.js:4-19`
  Do: Add a documented bootstrap procedure that loads operational library records and a sign-in or provisioning path for members and staff.

### server/middleware/rate-limit.js `u23`
`server/middleware/rate-limit.js`

- **f-0011** · must · score 1 · confidence 0.99 · effort s · boundary-conditions — The request quota can exceed 60 within a minute
  Resetting the entire counter on a per-client window boundary does not enforce the specified maximum across a rolling 60-second interval.
  Evidence: `server/middleware/rate-limit.js:4-21`, `server/config.js:9`, `SPEC.md:20`
  Do: Track accepted requests over the trailing 60 seconds and discard timestamps outside that interval.

- **f-0071** · should · score 2 · confidence 0.98 · effort s · resource-lifecycle — The rate limiter retains expired client entries indefinitely
  A client address enters the Map on its first request. Later requests may reset its counters, but stale entries are never removed, so memory grows with the number of distinct addresses observed over the life of the process.
  Evidence: `server/middleware/rate-limit.js:4-22`
  Do: Expire inactive client entries after their quota history is no longer needed and verify that client storage remains bounded as addresses change.

### server/routes/books.js `u25`
`server/routes/books.js`

- **f-0004** · must · score 1 · confidence 0.99 · effort xs · boundary-conditions — Page one skips the first page of search results
  Page numbering starts at 1, but slicing begins at page times size. For a matching catalogue with 20 or fewer records at the default size, the API returns a positive total and an empty first page.
  Evidence: `server/routes/books.js:8-13`, `SPEC.md:6`
  Do: Compute the offset as (page - 1) times size and use it for both slice bounds.

### server/routes/branches.js `u26`
`server/routes/branches.js`

- **f-0021** · must · score 1 · confidence 0.99 · effort xs · correctness — Branch hours show the wrong weekday
  Stored weekday 0 is Sunday, but the array starts with Monday. Every opening-hours record is shown one day later than its stored weekday.
  Evidence: `server/routes/branches.js:4-10`, `SPEC.md:33`
  Do: Start the lookup table with Sunday and keep the other names in JavaScript weekday order.

### server/routes/events.js `u27`
`server/routes/events.js`

- **f-0022** · must · score 1 · confidence 0.99 · effort xs · correctness — Upcoming events are shown furthest away first
  The API sorts future events in descending start-time order and the UI renders that order unchanged.
  Evidence: `server/routes/events.js:4-8`, `ui/events.js:9-18`, `SPEC.md:34`
  Do: Sort by ascending parsed start time so the next event appears first.

- **f-0025** · should · score 2 · confidence 0.99 · effort s · state-and-concurrency — A member can occupy multiple seats at one event
  Registration checks capacity without checking existing registrations for the same member. Repeated submissions from the browser insert extra rows and consume seats other members could use.
  Evidence: `server/routes/events.js:11-17`, `ui/events.js:19-29`
  Do: Make the member and event pair unique and return the existing registration on a retry, with capacity checked only for new registrations.

- **f-0068** · should · score 2 · confidence 0.98 · effort xs · correctness — Registration accepts events that have already started
  The events list filters out events at or before the current time. The registration endpoint only checks existence and capacity, so someone using an event page left open can register after the listed event has started.
  Evidence: `server/routes/events.js:4-7`, `server/routes/events.js:11-17`, `ui/events.js:19-28`
  Do: Apply the same future-start rule during registration and return a clear response when registration is closed.

### server/routes/holds.js `u29`
`server/routes/holds.js`

- **f-0008** · must · score 1 · confidence 0.99 · effort xs · correctness — The hold queue serves newer requests first
  The comparator sorts the latest timestamp first, so both the patron's queue position and the next-hold lookup favor newer holds.
  Evidence: `server/routes/holds.js:9-22`, `SPEC.md:14-15`
  Do: Sort waiting holds by oldest creation time first and retain insertion order for equal timestamps.

### server/routes/loans.js `u30`
`server/routes/loans.js`

- **f-0006** · must · score 1 · confidence 0.99 · effort xs · correctness — Renewal rejects eligible loans and accepts overdue loans
  The due-date comparison rejects a future due date. An unrenewed overdue loan passes that check and receives a new due date. A loan due at the current instant also passes.
  Evidence: `server/routes/loans.js:23-37`, `SPEC.md:11`
  Do: Reject renewal when the current time is greater than or equal to the due time and keep the existing one-renewal limit.

- **f-0009** · must · score 1 · confidence 0.99 · effort m · state-and-concurrency — Returned copies are released without fulfilling waiting holds
  Returning a book always puts its copy on the general shelf. Checkout only checks that shelf state, and the hold routes never mark a hold filled. A waiting hold reserves no copy and can remain in the queue indefinitely.
  Evidence: `server/routes/loans.js:7-20`, `server/routes/loans.js:41-48`, `server/routes/holds.js:4-22`, `SPEC.md:7`, `SPEC.md:15`
  Do: On return, reserve the copy for the next waiting hold, then restrict pickup to the assigned member and update the hold when it is fulfilled.

- **f-0026** · should · score 2 · confidence 0.99 · effort xs · state-and-concurrency — Returned loans can still be renewed
  The renewal endpoint checks loan ownership, renewal count, and due date but never checks returnedAt. Fixing the due-date comparison alone would still allow a returned loan whose original due date is in the future to be extended.
  Evidence: `server/routes/loans.js:23-37`, `server/routes/loans.js:41-46`, `server/routes/loans.js:51-53`
  Do: Reject a loan with returnedAt set before applying any renewal changes.

### server/services/availability.js `u32`
`server/services/availability.js`

- **f-0005** · must · score 1 · confidence 0.99 · effort xs · correctness — Book availability includes copies reserved on the hold shelf
  The counter treats hold-shelf copies as available even though checkout only accepts shelf copies, so patrons can see a copy advertised as available when they cannot borrow it.
  Evidence: `server/services/availability.js:4-7`, `server/routes/loans.js:7-9`, `ui/book.js:15-19`, `SPEC.md:7`
  Do: Count only copies in the shelf state in the public availability total.

### server/services/fines.js `u34`
`server/services/fines.js`

- **f-0007** · must · score 1 · confidence 0.99 · effort xs · boundary-conditions — Fines charge for partial days late
  Rounding up makes a one-hour delay cost 25 cents and a delay just over one day cost 50 cents. The specification charges for elapsed full days only.
  Evidence: `server/services/fines.js:5-9`, `SPEC.md:12`
  Do: Round the positive elapsed days down before applying the existing per-day rate and cap.

### server/services/notify.js `u35`
`server/services/notify.js`

- **f-0012** · must · score 1 · confidence 0.99 · effort s · state-and-concurrency — The reminder job returns before counting completed sends
  The async forEach callbacks increment the count after sendDueReminders has returned a response object holding zero. Callback failures are also detached from the job result.
  Evidence: `server/services/notify.js:12-21`, `server/routes/admin.js:16-17`, `ui/admin.js:33-36`, `SPEC.md:21`
  Do: Await all delivery attempts, count confirmed deliveries, and make partial failures visible to staff with a failed count or explicit error.
  _Revised: p2 edit recommendation_

- **f-0013** · must · score 1 · confidence 0.99 · effort m · correctness — The shipped app never delivers scheduled reminder emails
  The delivery function only logs the message, and the only entry point is a manually triggered staff endpoint. Borrowers therefore receive no email two days before a loan is due.
  Evidence: `server/services/notify.js:7-14`, `server/routes/admin.js:16-17`, `server/app.js:33-35`, `server/app.js:87-93`, `SPEC.md:21`
  Do: Connect the delivery function to the production mail relay and arrange for a daily job to invoke the due-date selection, with retries that avoid duplicate deliveries.

### server/services/search.js `u36`
`server/services/search.js`

- **f-0003** · must · score 1 · confidence 0.99 · effort xs · correctness — Search misses mixed-case book titles and authors
  The query is lowercased while the title and author are used as stored. Staff entry preserves capitalization, so a book titled The Hobbit does not match a search for hobbit.
  Evidence: `server/services/search.js:4-7`, `server/services/catalog-import.js:13-17`, `SPEC.md:4-5`
  Do: Normalize both stored fields when comparing them with the normalized query.

### server/util/validate.js `u42`
`server/util/validate.js`

- **f-0010** · must · score 1 · confidence 0.99 · effort xs · correctness — ISBN-13 validation applies the checksum weights in reverse
  The first digit receives weight 3 and the second receives weight 1. For example, the validator rejects 9780140328721 even though its ISBN-13 check digit is 1.
  Evidence: `server/util/validate.js:17-26`, `server/services/catalog-import.js:6-11`, `SPEC.md:19`
  Do: Apply weight 1 at even zero-based indexes and weight 3 at odd indexes, and check valid and invalid examples with different expected digits.

- **f-0067** · should · score 2 · confidence 0.98 · effort s · boundary-conditions — Required text fields accept whitespace or the wrong type
  The required-field check accepts whitespace and non-string values. Whitespace-only display names and catalogue text are stored as empty strings. A non-string title or author can instead throw when catalogue import calls trim.
  Evidence: `server/util/validate.js:8-14`, `server/routes/members.js:15-18`, `server/services/catalog-import.js:6-17`
  Do: Validate that text fields are strings, trim them, and reject empty trimmed values with a 400 before any update or insert.

### ui/account.js `u44`
`ui/account.js`

- **f-0019** · must · score 1 · confidence 0.99 · effort xs · correctness — Overdue loans are marked only by color
  The overdue check selects a CSS class while the text still just shows the title and due date. The class changes only the color.
  Evidence: `ui/account.js:19-23`, `ui/styles.css:63-70`, `SPEC.md:29`
  Do: Include visible Overdue text in the loan entry whenever the overdue condition is true.

- **f-0024** · should · score 2 · confidence 0.99 · effort m · error-handling — Browser screens fail silently when requests fail
  Loans, the staff report, events, and search immediately read and map success fields even when the API returns an error object. A failed fetch also reaches no handler in the action paths. Users see empty or stale content and receive no explanation for the failed operation.
  Evidence: `ui/account.js:14-19`, `ui/account.js:27-43`, `ui/admin.js:9-13`, `ui/events.js:9-13`, `ui/search.js:11-17`, `ui/book.js:22-29`, `server/middleware/auth.js:11-19`
  Do: Handle non-success responses and network failures before rendering list or action data, and show an error with a recovery action for each affected screen.

### ui/admin.html `u45`
`ui/admin.html`

- **f-0020** · must · score 1 · confidence 0.99 · effort xs · correctness — The overdue table has no header cells
  Title, Member, and Due are rendered as ordinary data cells, so assistive technology has no semantic column headings to associate with row values.
  Evidence: `ui/admin.html:15-19`, `ui/admin.js:12-18`, `SPEC.md:30`
  Do: Put the headings in a thead row and use th with scope col for each heading.

### ui/book.html `u47`
`ui/book.html`

- **f-0016** · must · score 1 · confidence 0.99 · effort xs · correctness — Keyboard users cannot place a hold
  Place hold is a plain span with a click listener. It cannot receive focus from Tab or activate through standard keyboard controls.
  Evidence: `ui/book.html:14-19`, `ui/book.js:22-32`, `SPEC.md:26`
  Do: Use a native button with type button and keep the existing click handler.

### ui/modal.js `u54`
`ui/modal.js`

- **f-0017** · must · score 1 · confidence 0.99 · effort s · correctness — Message dialogs leave focus outside and ignore Escape
  The shared dialog appends a div and wires only the Close button click. It leaves focus where it was, permits Tab to reach the background, and does not respond to Escape.
  Evidence: `ui/modal.js:4-22`, `SPEC.md:27`
  Do: Use a native modal dialog or implement equivalent focus entry, containment, Escape dismissal, and focus restoration.

### ui/search.html `u55`
`ui/search.html`

- **f-0014** · must · score 1 · confidence 0.99 · effort xs · correctness — The search field has no visible label
  The search field uses a placeholder that disappears when someone types. The form has no persistent associated label.
  Evidence: `ui/search.html:15-18`, `SPEC.md:24`
  Do: Add a visible label associated with the existing search input ID.

- **f-0015** · must · score 1 · confidence 0.99 · effort xs · correctness — Search result counts are not announced
  Search updates text in a plain paragraph. The paragraph has no live-region semantics, so the update is not announced automatically to screen reader users.
  Evidence: `ui/search.html:19-20`, `ui/search.js:11-16`, `SPEC.md:25`
  Do: Give the existing result-count element status or polite live-region semantics before the first search result arrives.

- **f-0069** · should · score 2 · confidence 0.98 · effort xs · boundary-conditions — Pagination controls are active before the first search
  The browser starts on page 1 with both buttons enabled. Previous immediately requests page 0 and Next can skip straight to page 2 before the patron has seen a first page. The code only sets the disabled states after a response renders.
  Evidence: `ui/search.html:19-24`, `ui/search.js:9-14`, `ui/search.js:26-42`
  Do: Render both controls disabled until a search response establishes which pages are available, and start a submitted query at page 1.

### ui/styles.css `u57`
`ui/styles.css`

- **f-0018** · must · score 1 · confidence 0.99 · effort xs · correctness — Current loan text falls below AA contrast
  Standard loan text uses #b0b0b0 on white. Its contrast ratio is approximately 2.17:1, below the required 4.5:1 for body text.
  Evidence: `ui/styles.css:2-15`, `ui/styles.css:63-70`, `ui/account.js:20-23`, `SPEC.md:28`
  Do: Darken the loan text and verify its computed foreground and background reach at least 4.5:1.

### ui/components/footer.js `u49`
`ui/components/footer.js`

- **f-0070** · should · score 2 · confidence 0.98 · effort s · correctness — Patrons have no page where they can find branch hours
  The homepage footer directs readers to individual branch pages. The navigation and home links provide no such destination, and branch hours are exposed only as JSON.
  Evidence: `ui/components/footer.js:2-8`, `ui/components/header.js:2-7`, `ui/index.html:15-25`, `server/app.js:20-23`
  Do: Expose branch hours in a reachable browser view and link to it from the footer or main navigation.

- **f-0059** · note · score 3 · confidence 0.92 · effort xs · correctness — Reviewed ui/components/footer.js
  Renders site footer text and a current-year copyright on the home page.
  Evidence: `ui/components/footer.js:2`

### ui/search.js `u56`
`ui/search.js`

- **f-0023** · should · score 2 · confidence 0.99 · effort s · state-and-concurrency — Older search responses can overwrite newer results
  Every search and pagination action starts a new request. A slower prior response can replace the latest list and count, and the pager then uses the current page variable with the older response's totals.
  Evidence: `ui/search.js:9-27`, `ui/search.js:30-42`
  Do: Cancel superseded searches or apply responses only when their request sequence is current. Update the pager from the accepted response.

### README.md `u1`
`README.md`

- **f-0027** · note · score 3 · confidence 0.92 · effort xs · correctness — Reviewed README.md
  Documents the in-memory store and the plain HTML interface. The startup mismatch is tracked at the server entry point.
  Evidence: `README.md:6`

### ponder-skill/lenses/product.md `u10`
`ponder-skill/lenses/product.md`

- **f-0036** · note · score 3 · confidence 0.92 · effort xs · maintainability — Reviewed ponder-skill/lenses/product.md
  Defines a product-review rubric and user-journey enumeration for ponder.
  Evidence: `ponder-skill/lenses/product.md:83`

### ponder-skill/lenses/security.md `u11`
`ponder-skill/lenses/security.md`

- **f-0037** · note · score 3 · confidence 0.92 · effort xs · maintainability — Reviewed ponder-skill/lenses/security.md
  Defines a security-review rubric and trust-boundary inventory. It is tooling documentation.
  Evidence: `ponder-skill/lenses/security.md:40`

### ponder-skill/lenses/tests.md `u12`
`ponder-skill/lenses/tests.md`

- **f-0038** · note · score 3 · confidence 0.92 · effort xs · maintainability — Reviewed ponder-skill/lenses/tests.md
  Defines test-review units from behavior contracts and failure paths.
  Evidence: `ponder-skill/lenses/tests.md:29`

### ponder-skill/lenses/ui.md `u13`
`ponder-skill/lenses/ui.md`

- **f-0039** · note · score 3 · confidence 0.92 · effort xs · maintainability — Reviewed ponder-skill/lenses/ui.md
  Defines the user-interface review rubric and screen enumeration. It is tooling documentation.
  Evidence: `ponder-skill/lenses/ui.md:160`

### ponder-skill/references/harness-notes.md `u14`
`ponder-skill/references/harness-notes.md`

- **f-0040** · note · score 3 · confidence 0.92 · effort xs · maintainability — Reviewed ponder-skill/references/harness-notes.md
  Describes ponder's harness and sandbox behavior. It is tooling documentation.
  Evidence: `ponder-skill/references/harness-notes.md:181`

### ponder-skill/references/perspectives.md `u15`
`ponder-skill/references/perspectives.md`

- **f-0041** · note · score 3 · confidence 0.92 · effort xs · maintainability — Reviewed ponder-skill/references/perspectives.md
  Describes the four review perspectives and their ledger operations.
  Evidence: `ponder-skill/references/perspectives.md:8`

### ponder-skill/references/protocol.md `u16`
`ponder-skill/references/protocol.md`

- **f-0042** · note · score 3 · confidence 0.92 · effort xs · maintainability — Reviewed ponder-skill/references/protocol.md
  Documents ponder command sequencing, schemas, and ledger behavior.
  Evidence: `ponder-skill/references/protocol.md:61`

### ponder-skill/references/worked-example.md `u17`
`ponder-skill/references/worked-example.md`

- **f-0043** · note · score 3 · confidence 0.92 · effort xs · maintainability — Reviewed ponder-skill/references/worked-example.md
  Demonstrates the late quiet pass and closure sequence for a ponder review.
  Evidence: `ponder-skill/references/worked-example.md:95`

### server/config.js `u19`
`server/config.js`

- **f-0044** · note · score 3 · confidence 0.92 · effort xs · correctness — Reviewed server/config.js
  Supplies the specified loan length, renewal limit, fine amounts, reminder lead time, quota, and page sizes.
  Evidence: `server/config.js:4`

### SPEC.md `u2`
`SPEC.md`

- **f-0028** · note · score 3 · confidence 0.92 · effort xs · correctness — Reviewed SPEC.md
  Defines the catalogue, lending, staff, accessibility, branch, and event requirements used for the behavior checks.
  Evidence: `SPEC.md:4`

### server/middleware/auth.js `u21`
`server/middleware/auth.js`

- **f-0045** · note · score 3 · confidence 0.92 · effort xs · correctness — Reviewed server/middleware/auth.js
  The member and staff guards reject anonymous requests, and the staff guard requires the staff role.
  Evidence: `server/middleware/auth.js:11`

### server/middleware/errors.js `u22`
`server/middleware/errors.js`

- **f-0046** · note · score 3 · confidence 0.92 · effort xs · correctness — Reviewed server/middleware/errors.js
  Preserves explicit client error statuses and returns a generic message for unexpected failures.
  Evidence: `server/middleware/errors.js:6`

### server/routes/admin.js `u24`
`server/routes/admin.js`

- **f-0047** · note · score 3 · confidence 0.92 · effort xs · correctness — Reviewed server/routes/admin.js
  The overdue report includes only unreturned loans with a due date in the past.
  Evidence: `server/routes/admin.js:10`

### server/routes/health.js `u28`
`server/routes/health.js`

- **f-0048** · note · score 3 · confidence 0.92 · effort xs · correctness — Reviewed server/routes/health.js
  Returns an OK response and elapsed process uptime.
  Evidence: `server/routes/health.js:4`

### package.json `u3`
`package.json`

- **f-0029** · note · score 3 · confidence 0.92 · effort xs · correctness — Reviewed package.json
  ES-module configuration and the start script agree with the entry point named in the README.
  Evidence: `package.json:5`

### server/routes/members.js `u31`
`server/routes/members.js`

- **f-0049** · note · score 3 · confidence 0.92 · effort xs · correctness — Reviewed server/routes/members.js
  The public member view strips staff notes in both the read and update paths.
  Evidence: `server/routes/members.js:5`

### server/services/catalog-import.js `u33`
`server/services/catalog-import.js`

- **f-0050** · note · score 3 · confidence 0.92 · effort xs · correctness — Reviewed server/services/catalog-import.js
  Checks required fields and calls the checksum validator before inserting. The checksum formula is tracked at its definition.
  Evidence: `server/services/catalog-import.js:6`

### server/util/dates.js `u37`
`server/util/dates.js`

- **f-0051** · note · score 3 · confidence 0.92 · effort xs · correctness — Reviewed server/util/dates.js
  Uses UTC day boundaries and whole 24-hour units consistently with the stated date representation.
  Evidence: `server/util/dates.js:4`

### server/util/ids.js `u38`
`server/util/ids.js`

- **f-0052** · note · score 3 · confidence 0.92 · effort xs · correctness — Reviewed server/util/ids.js
  Provides a prefixed random identifier to the in-memory store.
  Evidence: `server/util/ids.js:4`

### server/util/log.js `u39`
`server/util/log.js`

- **f-0053** · note · score 3 · confidence 0.92 · effort xs · correctness — Reviewed server/util/log.js
  Formats log output as one JSON record and sends errors to stderr.
  Evidence: `server/util/log.js:5`

### ponder-skill/SKILL.md `u4`
`ponder-skill/SKILL.md`

- **f-0030** · note · score 3 · confidence 0.92 · effort xs · maintainability — Reviewed ponder-skill/SKILL.md
  Defines the file inventory, repeated passes, and ledger-driven closure. This file is review tooling.
  Evidence: `ponder-skill/SKILL.md:27`

### server/util/money.js `u40`
`server/util/money.js`

- **f-0054** · note · score 3 · confidence 0.92 · effort xs · correctness — Reviewed server/util/money.js
  Converts cents to dollars at the formatting boundary.
  Evidence: `server/util/money.js:4`

### server/util/strings.js `u41`
`server/util/strings.js`

- **f-0055** · note · score 3 · confidence 0.92 · effort xs · correctness — Reviewed server/util/strings.js
  Normalizes and trims the generated slug. Book navigation uses IDs, so the slug is not a routing constraint.
  Evidence: `server/util/strings.js:2`

### ui/account.html `u43`
`ui/account.html`

- **f-0056** · note · score 3 · confidence 0.92 · effort xs · correctness — Reviewed ui/account.html
  The profile form has a visible label associated with the display-name input.
  Evidence: `ui/account.html:17`

### ui/admin.js `u46`
`ui/admin.js`

- **f-0057** · note · score 3 · confidence 0.92 · effort xs · correctness — Reviewed ui/admin.js
  Form submission serializes named fields and passes the API result to the shared dialog.
  Evidence: `ui/admin.js:25`

### ui/book.js `u48`
`ui/book.js`

- **f-0058** · note · score 3 · confidence 0.92 · effort xs · correctness — Reviewed ui/book.js
  Book details use textContent to render the values supplied by the API.
  Evidence: `ui/book.js:15`

### ponder-skill/lenses/_custom-template.md `u5`
`ponder-skill/lenses/_custom-template.md`

- **f-0031** · note · score 3 · confidence 0.92 · effort xs · maintainability — Reviewed ponder-skill/lenses/_custom-template.md
  Describes custom rubric and unit authoring for ponder. The library does not load this template.
  Evidence: `ponder-skill/lenses/_custom-template.md:69`

### ui/components/header.js `u50`
`ui/components/header.js`

- **f-0060** · note · score 3 · confidence 0.92 · effort xs · correctness — Reviewed ui/components/header.js
  Provides a shared navigation landmark and current-page semantics for the linked pages.
  Evidence: `ui/components/header.js:9`

### ui/events.html `u51`
`ui/events.html`

- **f-0061** · note · score 3 · confidence 0.92 · effort xs · correctness — Reviewed ui/events.html
  Provides a main landmark, heading, and list container for upcoming events.
  Evidence: `ui/events.html:13`

### ui/events.js `u52`
`ui/events.js`

- **f-0062** · note · score 3 · confidence 0.92 · effort xs · correctness — Reviewed ui/events.js
  Renders titles as text and assigns a descriptive label to a native registration button.
  Evidence: `ui/events.js:14`

### ui/index.html `u53`
`ui/index.html`

- **f-0063** · note · score 3 · confidence 0.92 · effort xs · correctness — Reviewed ui/index.html
  The home page links to search, loans, and events with native anchors.
  Evidence: `ui/index.html:14`

### ponder-skill/lenses/architecture.md `u6`
`ponder-skill/lenses/architecture.md`

- **f-0032** · note · score 3 · confidence 0.92 · effort xs · maintainability — Reviewed ponder-skill/lenses/architecture.md
  Defines an architecture rubric for ponder. The library does not depend on it at runtime.
  Evidence: `ponder-skill/lenses/architecture.md:137`

### ponder-skill/lenses/code.md `u7`
`ponder-skill/lenses/code.md`

- **f-0033** · note · score 3 · confidence 0.92 · effort xs · maintainability — Reviewed ponder-skill/lenses/code.md
  Defines the six review dimensions and the file unit used in this review.
  Evidence: `ponder-skill/lenses/code.md:29`

### ponder-skill/lenses/copy.md `u8`
`ponder-skill/lenses/copy.md`

- **f-0034** · note · score 3 · confidence 0.92 · effort xs · maintainability — Reviewed ponder-skill/lenses/copy.md
  Defines the copy-review rubric for ponder. It is tooling documentation.
  Evidence: `ponder-skill/lenses/copy.md:28`

### ponder-skill/lenses/docs.md `u9`
`ponder-skill/lenses/docs.md`

- **f-0035** · note · score 3 · confidence 0.92 · effort xs · maintainability — Reviewed ponder-skill/lenses/docs.md
  Defines the documentation-review rubric for ponder and its use of evidence.
  Evidence: `ponder-skill/lenses/docs.md:27`

## Retracted

Nothing was retracted.

## Deliberation

### Pass 1

- **skeptic** (confidence 0.99) — The renewal, fines, holds, search, weekday, and ordering claims survived direct module checks with ordinary library records. The staff guards deny anonymous and non-staff access, and the 14-day checkout duration is correctly configured. Keyboard affordances, live-region semantics, and the contrast calculation are supported by the markup and CSS.
- **builder** (confidence 0.98) — Trace the checkout and return mutations through copy state before repairing the reservation flow. Keep the hold ordering fix independent from copy assignment, because staff can still receive the wrong next-holder result after copy assignment exists. The smaller requirements mismatches each have a direct change at the cited expression or element.
- **dreamer** (confidence 0.98) — The browser and API depend on a shared origin, yet startup only attaches JSON handlers. The store and route table also leave the initial catalogue and staff session without an entry point. Follow each mutation through its effect on the next patron, especially returns, hold pickup, and event capacity.
- **empath** (confidence 0.98) — The inaccessible website and unavailable initial data block everyone first. Loan renewal and fines remain blockers after startup because they affect whether patrons can keep a book and what they owe, while the shared dialog and native hold control affect completion without a mouse.

Resolution: no deltas (plus 63 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.99) — I replayed the documented root request through the server callback and checked an untouched store. The JSON 404, empty catalogue and branches, and unavailable member session are independent startup problems. The missing feedback in browser list screens and the modal behavior also have distinct causes and remedies.
- **builder** (confidence 0.98) — An incremental decoder fixes the encoding bug, while a byte limit and parsing responses handle separate HTTP boundaries. The reminder recommendation should name its failure behavior because an asynchronous rejection currently cannot be reflected in the count or the request outcome.
- **dreamer** (confidence 0.99) — A normal profile update passed through the real request callback with a UTF-8 character split across chunks. The stored name was corrupted before the member handler received it. A second trace found that the event listing excludes past events while registration still accepts them, and the footer's promised branch pages have no route or link.
- **empath** (confidence 0.98) — An otherwise valid display name should survive transit, especially for patrons whose names contain accents or other multibyte characters. After the contract failures, prioritize fixes that keep successful-looking actions from silently storing blank fields, consuming duplicate seats, or registering patrons for events that already happened.

Resolution: 8 add, 1 edit.

### Pass 3

- **skeptic** (confidence 0.99) — The inventory matches every pre-existing file and all live findings have valid source anchors. I checked the same-file clusters against the code: search labeling and announcements serve different interactions, event ordering is independent of accepting a past registration, and return and renewal mutate different invariants. DONE.
- **builder** (confidence 0.98) — A request body limit, a UTF-8 decoder, and a client response for invalid JSON each address a separate contract at the same parser. I also rechecked that awaiting the reminder results would repair the count independently of adding delivery and scheduling. Each finding points to an actionable change. DONE.
- **dreamer** (confidence 0.99) — I followed every place that changes copy and hold state and every browser path that starts a search. Returning a loan can bypass waiting holds even after FIFO ordering is fixed. The initial pager state and the late-response race also reproduce independently in the search check. DONE.
- **empath** (confidence 0.98) — The startup and bootstrap findings describe separate barriers a patron hits before the rest of the workflows become available. The requirements that affect billing, borrowing, and accessibility carry release-blocking severity, while the newly verified edge cases have lower severity because they affect narrower paths. DONE.

Resolution: no deltas.

### Pass 4

- **skeptic** (confidence 0.99) — I rechecked the ISBN with both a valid and an invalid check digit, the existing renewal count guard, and the fine cap. The release findings identify the exact failures without calling correctly implemented adjacent controls broken. The numbered anchors, distinct problem titles, and complete file coverage agree with the ledger. DONE.
- **builder** (confidence 0.98) — The recommendations can each be verified against a concrete outcome. The documented root should return the site, a returned copy with a waiting hold should be reserved, and a short overdue period should charge zero. I rechecked that the reminder count and actual delivery remain independently testable. DONE.
- **dreamer** (confidence 0.98) — The final requirement sweep checked loan length, staff access, ISBN validation, client quotas, and the entire browser route and asset inventory. The working 14-day term and role guard help isolate the actual blockers to launch, lifecycle rules, validation, and interface behavior. I found no further independent issue in those paths. DONE.
- **empath** (confidence 0.98) — The fresh start prevents patrons and staff from reaching the application. With data present, the highest-impact findings still affect accurate fines, fair access to held books, and patrons relying on keyboard or screen reader interaction. The current priorities reflect those consequences. DONE.

Resolution: no deltas.

## Ledger

72 deltas across 4 passes: 71 add, 1 edit.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 63 add | — |
| 2 | 8 add, 1 edit | builder, dreamer |
| 3 | no deltas | — |
| 4 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
