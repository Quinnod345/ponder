# Ponder — Greenfield Library server and UI against SPEC.md

`library-review` · lens **library-review** · status **converged** · 4 passes of a 6-pass budget · generated 2026-12-11T19:12:59.938Z

| | |
|---|---|
| Subject | Greenfield Library server and UI against SPEC.md |
| Lens | library-review — unit = file, 18 dimensions |
| Project | `$WS` |
| Passes | 4 run · min 2 · max 6 |
| Coverage | 1.00 — 87 of 87 files graded |
| Findings | 97 total · 97 open · 0 resolved · 0 deferred · 0 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.01 | 0.01 | 0.00 | 0.03 | 1 | 0.00 | 4 | continue (default) | continue |
| 3 | 1.00 | 0.00 | 0.00 | 0.00 | 0.02 | 2 | 0.00 | 4 | stop (converged) | continue |
| 4 | 1.00 | 0.00 | 0.00 | 0.00 | 0.01 | 3 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

- **Pass 3** — advice `stop` (converged), decided `continue`.
  > Pass 2 meets the numerical quiet threshold but introduced a substantive data provisioning defect. One more pass gives the final set two passes with no changes.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.25 | — | — | Pass 1 should expose business-rule mismatches and shared UI accessibility issues. Boundary and failure paths are most likely to change the initial set. |
| 2 | 0.04 | 0.01 | 0.03 | Rechecking deadline equality, page limits, visibility, and denied-state rendering should leave the core findings intact, with a small number of wording or scope changes. |
| 3 | 0.02 | 0.00 | 0.02 | The new data bootstrap finding should remain independent of sign-in. A workflow pass may adjust the description of one interface failure if it shows a materially different user outcome. |
| 4 | 0.01 | 0.00 | 0.01 | The final source-anchor and requirement check should leave the defect set unchanged. |

## Coverage

87 files enumerated, 87 graded.

## Findings

### server/app.js `file.server.app.js`
`server/app.js`

- **f-0001** · must · score 1 · confidence 0.99 · effort m · correctness — The documented launch serves no UI
  The README tells users to open the server root. The HTTP handler only routes JSON API requests. The root, index.html, and styles.css all returned JSON 404 in the handler check.
  Evidence: `README.md:10`, `server/app.js:18-36`, `server/app.js:81-91`, `ui/index.html:13-21`
  Do: Serve the UI and its assets at the documented origin so its relative API calls work.

- **f-0018** · must · score 1 · confidence 0.97 · effort s · error-handling — Request-target parsing can escape the HTTP error handler
  URL construction happens before the try block. If parsing throws, the awaited handler rejects inside the async HTTP callback before it writes any response. An unhandled rejection can terminate Node.
  Evidence: `server/app.js:56-65`, `server/app.js:81-91`
  Do: Handle request-target parsing at the request boundary and return a client error for invalid targets.

- **f-0019** · should · score 2 · confidence 0.99 · effort s · correctness — Multibyte characters can be corrupted in request bodies
  The body converts each incoming Buffer to a string independently. A request split in the middle of é in Café stored replacement characters in the book's title while returning 201.
  Evidence: `server/app.js:50-54`, `server/app.js:73`, `server/services/catalog-import.js:13-15`
  Do: Use a streaming UTF-8 decoder or combine the raw bytes before decoding.

### server/db.js `file.server.db.js`
`server/db.js`

- **f-0097** · must · score 1 · confidence 0.99 · effort m · correctness — Fresh installations cannot populate copies, branch hours, or events
  The store starts empty and startup does not seed it. The staff create route inserts a book record only, and there is no route to add copies, branches, or events. Checkout requires an existing shelf copy. Even after staff authentication is solved, new titles therefore cannot be checked out and the branch and event feeds remain empty.
  Evidence: `server/db.js:5-9`, `server/app.js:18-36`, `server/app.js:87-93`, `server/services/catalog-import.js:13-18`, `server/routes/loans.js:7-9`, `server/routes/branches.js:6-10`, `server/routes/events.js:4-8`
  Do: Provide a documented loading or management path for copies, branch records, and events.

- **f-0039** · note · score 3 · confidence 0.95 · effort xs · correctness — File coverage
  Traced collection creation, insertion order, and update behavior while verifying sessions, holds, loans, and registrations.
  Evidence: `server/db.js:5`

### server/middleware/auth.js `file.server.middleware.auth.js`
`server/middleware/auth.js`

- **f-0002** · must · score 1 · confidence 0.99 · effort l · correctness — Fresh installations cannot establish member or staff sessions
  Every protected workflow needs a session already in the in-memory store. The application starts with empty Maps and provides no member/session provisioning route or sign-in UI. The browser only reads a preexisting token. Account, holds, event signup, and staff actions start inaccessible.
  Evidence: `server/db.js:5-9`, `server/middleware/auth.js:4-7`, `server/app.js:18-36`, `ui/account.js:7`, `ui/book.js:25`, `ui/events.js:25`, `ui/admin.js:7`
  Do: Provide account and session provisioning for a fresh install and a browser sign-in flow.

### server/middleware/rate-limit.js `file.server.middleware.rate-limit.js`
`server/middleware/rate-limit.js`

- **f-0012** · must · score 1 · confidence 0.99 · effort m · boundary-conditions — A client can exceed 60 requests within one minute
  SPEC 10 caps each client at 60 requests per minute. The per-IP fixed window resets the entire count together. A controlled-clock test admitted 119 calls within two milliseconds around a window boundary.
  Evidence: `SPEC.md:20`, `server/middleware/rate-limit.js:4-20`, `server/config.js:9`
  Do: Enforce the cap over a rolling 60-second interval.

### server/routes/books.js `file.server.routes.books.js`
`server/routes/books.js`

- **f-0004** · must · score 1 · confidence 0.99 · effort s · boundary-conditions — Pagination skips the first page of matches
  SPEC 2 uses one-based pages. Slicing at page × size skips the first size items. With 25 matches and the default size, page 1 returned the final five and page 2 returned none.
  Evidence: `SPEC.md:6`, `server/routes/books.js:8-13`
  Do: Calculate the offset as (page - 1) × size and slice from it.

### server/routes/branches.js `file.server.routes.branches.js`
`server/routes/branches.js`

- **f-0015** · must · score 1 · confidence 0.99 · effort s · correctness — Branch hours show the wrong weekday
  SPEC 19 stores weekday 0 as Sunday. The array starts at Monday, so day 0 displayed Monday and day 1 displayed Tuesday in the fixture.
  Evidence: `SPEC.md:33`, `server/routes/branches.js:4-9`
  Do: Index a Sunday-first weekday array with the stored JavaScript weekday.

### server/routes/events.js `file.server.routes.events.js`
`server/routes/events.js`

- **f-0017** · must · score 1 · confidence 0.99 · effort s · correctness — Upcoming events are shown latest first
  SPEC 20 requires soonest first. The API sorts descending by startsAt, and the UI renders that order. The two-event fixture showed the later event first.
  Evidence: `SPEC.md:34`, `server/routes/events.js:4-8`, `ui/events.js:11-18`
  Do: Sort upcoming events by ascending start instant.

### server/routes/holds.js `file.server.routes.holds.js`
`server/routes/holds.js`

- **f-0009** · must · score 1 · confidence 0.99 · effort s · correctness — Newer holds jump ahead of older holds
  SPEC 7 requires first come, first served. The shared queue sorts descending by creation time, and both the returned position and the staff next-holder route use it. In a two-person fixture the latest hold took position 1.
  Evidence: `SPEC.md:15`, `server/routes/holds.js:9-10`, `server/routes/holds.js:13-22`
  Do: Sort waiting holds from oldest to newest.

### server/routes/loans.js `file.server.routes.loans.js`
`server/routes/loans.js`

- **f-0006** · must · score 1 · confidence 0.99 · effort s · correctness — The renewal deadline check is reversed
  SPEC 5 allows one renewal before the due time. The condition rejects future due dates and permits overdue or exactly-due loans through to the update. Timely and overdue fixtures produced the opposite outcomes from the specification.
  Evidence: `SPEC.md:11`, `server/routes/loans.js:26-38`
  Do: Reject at or after the due instant and retain the one-renewal check.

- **f-0010** · must · score 1 · confidence 0.99 · effort m · state-and-concurrency — Returned copies bypass the hold queue
  Returning a copy puts it straight on the general shelf. Checkout accepts any member for a shelf copy and neither checks nor fills a hold. In the fixture, an unrelated reader borrowed the returned copy while both prior holds stayed open. Sorting the queue alone leaves this path intact.
  Evidence: `SPEC.md:15`, `server/routes/loans.js:7-19`, `server/routes/loans.js:41-48`, `server/routes/holds.js:14-22`
  Do: Reserve the returned copy for the next waiting member and mark the hold filled when that member checks it out.

- **f-0007** · should · score 2 · confidence 0.99 · effort s · state-and-concurrency — Returned loans can still reach the renewal update
  After ownership is checked, the handler never checks returnedAt. A returned loan with an elapsed original due time was renewed. Fixing the deadline alone would still let an early-returned loan with a future due date through.
  Evidence: `server/routes/loans.js:23-38`, `server/routes/loans.js:41-47`, `server/routes/loans.js:51-53`
  Do: Require the loan to be open before evaluating its renewal eligibility.

### server/services/availability.js `file.server.services.availability.js`
`server/services/availability.js`

- **f-0005** · must · score 1 · confidence 0.99 · effort s · correctness — Availability includes reserved copies
  SPEC 3 excludes copies waiting on the hold shelf for someone else. The counter includes every hold-shelf copy, and the book page renders that value as available.
  Evidence: `SPEC.md:7`, `server/services/availability.js:4-6`, `server/routes/books.js:19-21`, `ui/book.js:19`
  Do: Count copies on the open shelf in public availability.

### server/services/fines.js `file.server.services.fines.js`
`server/services/fines.js`

- **f-0008** · must · score 1 · confidence 0.99 · effort s · boundary-conditions — Partial late days are charged as full days
  SPEC 6 charges only for full late days. The calculation rounds up. A return three hours after the due time was assessed 25 cents.
  Evidence: `SPEC.md:12`, `server/services/fines.js:5-9`, `server/routes/loans.js:44-46`
  Do: Round elapsed late days down before applying the per-day amount and cap.

### server/services/notify.js `file.server.services.notify.js`
`server/services/notify.js`

- **f-0013** · must · score 1 · confidence 0.99 · effort l · correctness — Due-date reminders are neither delivered nor scheduled by the app
  SPEC 11 says reminders go out two days before the due date. The mail function only logs a simulated message, and the only trigger in the app is a manually called staff route. A qualifying fixture produced a log entry and no email delivery.
  Evidence: `SPEC.md:21`, `server/services/notify.js:7-14`, `server/routes/admin.js:16-17`, `server/app.js:33-35`, `ui/admin.js:33-36`
  Do: Connect reminder delivery to a mail transport and run the job on the schedule needed to cover each due date.

- **f-0014** · must · score 1 · confidence 0.99 · effort s · state-and-concurrency — The reminder report is returned before sends complete
  The routine starts async forEach callbacks and returns while sent is still zero. The fixture returned sent=0 while the simulated send ran. With real delivery wired in, that response would still miss successful sends and the job would leave delivery failures outside its result.
  Evidence: `SPEC.md:21`, `server/services/notify.js:15-21`, `server/routes/admin.js:16-17`
  Do: Await all selected sends and count only successful deliveries.

### server/services/search.js `file.server.services.search.js`
`server/services/search.js`

- **f-0003** · must · score 1 · confidence 0.99 · effort s · correctness — Search misses mixed-case titles and authors
  SPEC 1 requires case-insensitive title and author search. The query is lowercased, but both stored fields are matched verbatim. Separate title and author fixture queries returned zero matches.
  Evidence: `SPEC.md:5`, `server/services/search.js:4-7`, `server/services/catalog-import.js:13-16`
  Do: Apply the same case normalization to the query, title, and author.

### server/util/validate.js `file.server.util.validate.js`
`server/util/validate.js`

- **f-0011** · must · score 1 · confidence 0.99 · effort s · correctness — ISBN-13 check digit weights are reversed
  SPEC 9 requires the ISBN-13 check digit. The first digit is weighted 3 and the second 1, then the pattern repeats. Catalogue import rejected valid 9780131103627 and accepted invalid 9780131103629.
  Evidence: `SPEC.md:19`, `server/util/validate.js:17-26`, `server/services/catalog-import.js:6-11`
  Do: Apply alternating weights of 1 and 3 starting at the first digit.

### ui/account.js `file.ui.account.js`
`ui/account.js`

- **f-0026** · must · score 1 · confidence 0.99 · effort s · accessibility — Overdue loans are marked only by color
  SPEC 17 requires the word Overdue. The overdue branch changes only the CSS class while visible text stays in the same title-and-date format.
  Evidence: `SPEC.md:29`, `ui/account.js:19-23`, `ui/styles.css:63-69`
  Do: Include the visible word Overdue in the overdue row text.

- **f-0032** · should · score 2 · confidence 0.99 · effort s · affordance-clarity — The profile form never displays the current name
  The account page starts with a blank display-name field and only submits to PATCH /api/me. Revisiting the page leaves members unable to confirm or edit the already-saved value in place even though GET /api/me exists.
  Evidence: `ui/account.html:16-20`, `ui/account.js:39-46`, `server/app.js:25-26`, `server/routes/members.js:11-17`
  Do: Load the current display name into the profile form and keep the saved value visible.

- **f-0033** · should · score 2 · confidence 0.99 · effort s · affordance-clarity — The renew button stays available for ineligible loans
  The account UI appends a Renew button to every loan, including ones already renewed or overdue, with no advance explanation. Even with the deadline corrected on the server, the member still has to make a doomed request to understand eligibility.
  Evidence: `ui/account.js:19-33`, `server/routes/loans.js:26-32`
  Do: Show renewal eligibility in each row and offer Renew only when the loan qualifies.

### ui/admin.html `file.ui.admin.html`
`ui/admin.html`

- **f-0027** · must · score 1 · confidence 0.99 · effort s · accessibility — The overdue table has no column headers
  SPEC 18 requires header cells. The Title, Member, and Due cells are td elements, so assistive technology cannot associate them as column headers.
  Evidence: `SPEC.md:30`, `ui/admin.html:16-19`
  Do: Use scoped column header cells in a thead.

### ui/book.html `file.ui.book.html`
`ui/book.html`

- **f-0023** · must · score 1 · confidence 0.99 · effort s · accessibility — Place hold is inaccessible by keyboard
  SPEC 14 requires keyboard-only actions. Place hold is a span without a keyboard focus target or native activation, and the script registers only a click listener.
  Evidence: `SPEC.md:26`, `ui/book.html:18`, `ui/book.js:32`
  Do: Use a native button for Place hold.

### ui/modal.js `file.ui.modal.js`
`ui/modal.js`

- **f-0024** · must · score 1 · confidence 0.99 · effort s · accessibility — Message dialogs leave focus outside and ignore Escape
  SPEC 15 requires focus to move into the dialog, stay inside, and close on Escape. The shared dialog appends a div with ARIA attributes and only removes it via Close. It has no focus transfer, containment, Escape handling, or focus restoration.
  Evidence: `SPEC.md:27`, `ui/modal.js:4-22`
  Do: Use native modal dialog behavior or implement equivalent focus management and Escape handling.

### ui/search.html `file.ui.search.html`
`ui/search.html`

- **f-0021** · must · score 1 · confidence 0.99 · effort s · accessibility — The search field has no persistent visible label
  SPEC 12 requires visible control labels. The search input relies on a placeholder that disappears when users type.
  Evidence: `SPEC.md:24`, `ui/search.html:15-17`
  Do: Associate a visible title-or-author label with the search input.

- **f-0022** · must · score 1 · confidence 0.99 · effort s · accessibility — Search result counts are not announced
  SPEC 13 requires announcing the new result count. The script only updates the text of an ordinary paragraph with no live semantics.
  Evidence: `SPEC.md:25`, `ui/search.html:19`, `ui/search.js:14-16`
  Do: Expose result counts through an existing live status region.

### ui/styles.css `file.ui.styles.css`
`ui/styles.css`

- **f-0025** · must · score 1 · confidence 0.99 · effort s · accessibility — Ordinary loan text fails AA contrast
  SPEC 16 requires 4.5:1 for body text. Regular loan text uses #b0b0b0 on white, a calculated contrast ratio of 2.17:1.
  Evidence: `SPEC.md:28`, `ui/styles.css:2-14`, `ui/styles.css:63-69`, `ui/account.js:21-23`
  Do: Use a loan text color that meets 4.5:1 against the page background.

### server/services/catalog-import.js `file.server.services.catalog-import.js`
`server/services/catalog-import.js`

- **f-0020** · should · score 2 · confidence 0.99 · effort s · error-handling — Invalid request bodies produce server errors and blank catalogue entries
  Malformed JSON reaches the generic 500 handler. Parsed requests also lack shape and type validation: a numeric title reaches trim(), and a numeric ISBN can pass the validator before replace() throws. The staff form accepts spaces in required title and author fields, and the import stores them as empty strings.
  Evidence: `server/app.js:50-54`, `server/app.js:73-83`, `server/middleware/errors.js:6-11`, `server/util/validate.js:8-19`, `server/services/catalog-import.js:6-16`, `ui/admin.html:22-27`
  Do: Return a client error for malformed JSON or invalid field types, and validate title and author after trimming.

### ui/account.html `file.ui.account.html`
`ui/account.html`

- **f-0031** · should · score 2 · confidence 0.99 · effort s · empty-states — Empty lists look like unfinished loads
  Loans, events, and the staff overdue report initially show empty containers. Successful zero-record responses render those same empty containers. A reader cannot distinguish no loans or events from a request that is still pending, and the staff table retains only its heading row.
  Evidence: `ui/account.html:14-15`, `ui/account.js:14-19`, `ui/events.html:14-15`, `ui/events.js:9-13`, `ui/admin.html:15-19`, `ui/admin.js:9-13`
  Do: Show loading status while fetching and an explicit no-records message on an empty success.

### ui/book.js `file.ui.book.js`
`ui/book.js`

- **f-0029** · should · score 2 · confidence 0.99 · effort s · affordance-clarity — A missing book still offers Place hold
  The hold control is exposed and bound before the book is fetched. A failed lookup changes only the heading, leaving a clickable action that cannot apply to a nonexistent book.
  Evidence: `ui/book.html:14-19`, `ui/book.js:9-14`, `ui/book.js:22-33`
  Do: Enable the hold action only after a known book loads.

### ui/components/footer.js `file.ui.components.footer.js`
`ui/components/footer.js`

- **f-0016** · should · score 2 · confidence 0.99 · effort m · affordance-clarity — The site promises branch pages that users cannot reach
  The footer directs visitors to branch pages for opening hours, but offers no link. The navigation has no branch destination and the home page has no hours. The only branch surface is a JSON endpoint.
  Evidence: `ui/components/footer.js:5-7`, `ui/components/header.js:2-7`, `ui/index.html:15-20`, `server/app.js:22`
  Do: Provide a linked branch-hours page using the branch API.

### ui/events.js `file.ui.events.js`
`ui/events.js`

- **f-0034** · should · score 2 · confidence 0.99 · effort s · state-and-concurrency — One member can reserve multiple seats by registering again
  The action remains enabled after success and the endpoint inserts a fresh registration each time. In a two-seat fixture the same person registered twice and a second member was told the event was full.
  Evidence: `ui/events.js:19-29`, `server/routes/events.js:11-17`
  Do: Make repeat registration idempotent and show the registered state on the event card.

### ui/search.js `file.ui.search.js`
`ui/search.js`

- **f-0028** · should · score 2 · confidence 0.99 · effort s · state-and-concurrency — Search and paging can render an obsolete response
  Both pager buttons start enabled, including Previous on page 1. Paging rereads the unsubmitted input and changes a shared page counter. Requests can finish out of order, so an older response can overwrite current rows and calculate controls against a different page. The DOM fixture reproduced page 0 and a stale overwrite.
  Evidence: `ui/search.html:21-24`, `ui/search.js:9-27`, `ui/search.js:30-42`
  Do: Initialize paging controls, track the submitted query, and apply results only to the current request.

- **f-0030** · should · score 2 · confidence 0.99 · effort m · error-states — Failed API requests leave users without accurate feedback
  Search writes an undefined count and throws when an error payload has no items. Account, events, and staff list loaders also map missing arrays, including on permission denial. Book detail labels every unsuccessful response Book not found. None of these loaders catches a rejected fetch, and action handlers also leave rejected requests silent.
  Evidence: `ui/search.js:11-17`, `ui/account.js:14-19`, `ui/account.js:27-43`, `ui/events.js:9-13`, `ui/events.js:22-28`, `ui/admin.js:9-13`, `ui/admin.js:25-36`, `ui/book.js:9-15`, `ui/book.js:22-29`
  Do: Show accurate statuses for denied, missing, and failed loads and for failed submissions. Keep the displayed data coherent and make retries possible.
  _Revised: p1 edit title, p1 edit detail, p1 edit evidence, p1 edit recommendation_

### package.json `file.package.json`
`package.json`

- **f-0037** · note · score 3 · confidence 0.95 · effort xs · correctness — File coverage
  The module type matches the imported JavaScript, and the start script invokes the reviewed server entry point.
  Evidence: `package.json:5`

### README.md `file.readme.md`
`README.md`

- **f-0035** · note · score 3 · confidence 0.95 · effort xs · correctness — File coverage
  Traced the documented startup command to the HTTP entry point and checked the returned root response.
  Evidence: `README.md:10`

### server/config.js `file.server.config.js`
`server/config.js`

- **f-0038** · note · score 3 · confidence 0.95 · effort xs · correctness — File coverage
  The configured loan term, renewal ceiling, fine cap, reminder offset, request ceiling, and page-size limits match the stated values.
  Evidence: `server/config.js:4`

### server/middleware/errors.js `file.server.middleware.errors.js`
`server/middleware/errors.js`

- **f-0040** · note · score 3 · confidence 0.95 · effort xs · correctness — File coverage
  Confirmed explicit client errors are preserved and unexpected errors return a generic 500.
  Evidence: `server/middleware/errors.js:6`

### server/routes/admin.js `file.server.routes.admin.js`
`server/routes/admin.js`

- **f-0041** · note · score 3 · confidence 0.95 · effort xs · correctness — File coverage
  Traced staff catalogue imports, open overdue-loan filtering, and propagation of the reminder report.
  Evidence: `server/routes/admin.js:6`

### server/routes/health.js `file.server.routes.health.js`
`server/routes/health.js`

- **f-0042** · note · score 3 · confidence 0.95 · effort xs · correctness — File coverage
  The health handler returned a JSON success response through the HTTP entry point.
  Evidence: `server/routes/health.js:4`

### server/routes/members.js `file.server.routes.members.js`
`server/routes/members.js`

- **f-0043** · note · score 3 · confidence 0.95 · effort xs · correctness — File coverage
  The profile response removes staff notes, and the update changes only displayName.
  Evidence: `server/routes/members.js:5`

### server/util/dates.js `file.server.util.dates.js`
`server/util/dates.js`

- **f-0044** · note · score 3 · confidence 0.95 · effort xs · correctness — File coverage
  UTC date arithmetic produces a 14-day duration and selects calendar days for the reminder job.
  Evidence: `server/util/dates.js:4`

### server/util/ids.js `file.server.util.ids.js`
`server/util/ids.js`

- **f-0045** · note · score 3 · confidence 0.95 · effort xs · correctness — File coverage
  Checked the generated record IDs used by store insertion and route lookups.
  Evidence: `server/util/ids.js:4`

### server/util/log.js `file.server.util.log.js`
`server/util/log.js`

- **f-0046** · note · score 3 · confidence 0.95 · effort xs · correctness — File coverage
  Confirmed the mail simulation writes a log entry through this logger.
  Evidence: `server/util/log.js:5`

### server/util/money.js `file.server.util.money.js`
`server/util/money.js`

- **f-0047** · note · score 3 · confidence 0.95 · effort xs · correctness — File coverage
  The helper converts integer cents to a display amount; it has no callers in the app.
  Evidence: `server/util/money.js:4`

### server/util/strings.js `file.server.util.strings.js`
`server/util/strings.js`

- **f-0048** · note · score 3 · confidence 0.95 · effort xs · correctness — File coverage
  Traced slug generation from catalogue import and checked the unused truncation helper.
  Evidence: `server/util/strings.js:2`

### SPEC.md `file.spec.md`
`SPEC.md`

- **f-0036** · note · score 3 · confidence 0.95 · effort xs · correctness — File coverage
  Checked all 20 requirements against the route, service, or interface responsible for each one.
  Evidence: `SPEC.md:5`

### ui/admin.js `file.ui.admin.js`
`ui/admin.js`

- **f-0049** · note · score 3 · confidence 0.95 · effort xs · correctness — File coverage
  Checked this file and its reachable callers against the contract.
  Evidence: `ui/admin.js:1`

### ui/components/header.js `file.ui.components.header.js`
`ui/components/header.js`

- **f-0050** · note · score 3 · confidence 0.95 · effort xs · correctness — File coverage
  Traced each navigation link and the current-page marker through the six HTML entry points.
  Evidence: `ui/components/header.js:2`

### ui/events.html `file.ui.events.html`
`ui/events.html`

- **f-0051** · note · score 3 · confidence 0.95 · effort xs · correctness — File coverage
  Checked the events list scaffold, skip target, and script entry point.
  Evidence: `ui/events.html:13`

### ui/index.html `file.ui.index.html`
`ui/index.html`

- **f-0052** · note · score 3 · confidence 0.95 · effort xs · correctness — File coverage
  Checked the home page links, skip target, and shared header and footer rendering.
  Evidence: `ui/index.html:15`

### account · active `screen.account.active`
`ui/account.html`

- **f-0069** · note · score 3 · confidence 0.45 · effort xs · consistency — Checked account · active
  Reviewed the loan list, profile submission, renewal and denied states in account.js and its markup.
  Evidence: `ui/account.html:14`

### account · denied `screen.account.denied`
`ui/account.html`

- **f-0072** · note · score 3 · confidence 0.45 · effort xs · consistency — Checked account · denied
  Reviewed the loan list, profile submission, renewal and denied states in account.js and its markup.
  Evidence: `ui/account.html:14`

### account · empty `screen.account.empty`
`ui/account.html`

- **f-0071** · note · score 3 · confidence 0.45 · effort xs · consistency — Checked account · empty
  Reviewed the loan list, profile submission, renewal and denied states in account.js and its markup.
  Evidence: `ui/account.html:14`

### account · error `screen.account.error`
`ui/account.html`

- **f-0073** · note · score 3 · confidence 0.45 · effort xs · consistency — Checked account · error
  Reviewed the loan list, profile submission, renewal and denied states in account.js and its markup.
  Evidence: `ui/account.html:14`

### account · overdue `screen.account.overdue`
`ui/account.html`

- **f-0070** · note · score 3 · confidence 0.45 · effort xs · consistency — Checked account · overdue
  Reviewed the loan list, profile submission, renewal and denied states in account.js and its markup.
  Evidence: `ui/account.html:14`

### account · pending `screen.account.pending`
`ui/account.html`

- **f-0068** · note · score 3 · confidence 0.45 · effort xs · consistency — Checked account · pending
  Reviewed the loan list, profile submission, renewal and denied states in account.js and its markup.
  Evidence: `ui/account.html:14`

### account · profile-error `screen.account.profile-error`
`ui/account.html`

- **f-0078** · note · score 3 · confidence 0.45 · effort xs · consistency — Checked account · profile-error
  Reviewed the loan list, profile submission, renewal and denied states in account.js and its markup.
  Evidence: `ui/account.html:14`

### account · profile-form `screen.account.profile-form`
`ui/account.html`

- **f-0076** · note · score 3 · confidence 0.45 · effort xs · consistency — Checked account · profile-form
  Reviewed the loan list, profile submission, renewal and denied states in account.js and its markup.
  Evidence: `ui/account.html:14`

### account · profile-saved `screen.account.profile-saved`
`ui/account.html`

- **f-0077** · note · score 3 · confidence 0.45 · effort xs · consistency — Checked account · profile-saved
  Reviewed the loan list, profile submission, renewal and denied states in account.js and its markup.
  Evidence: `ui/account.html:14`

### account · renew-accepted `screen.account.renew-accepted`
`ui/account.html`

- **f-0074** · note · score 3 · confidence 0.45 · effort xs · consistency — Checked account · renew-accepted
  Reviewed the loan list, profile submission, renewal and denied states in account.js and its markup.
  Evidence: `ui/account.html:14`

### account · renew-rejected `screen.account.renew-rejected`
`ui/account.html`

- **f-0075** · note · score 3 · confidence 0.45 · effort xs · consistency — Checked account · renew-rejected
  Reviewed the loan list, profile submission, renewal and denied states in account.js and its markup.
  Evidence: `ui/account.html:14`

### admin · add-book `screen.admin.add-book`
`ui/admin.html`

- **f-0091** · note · score 3 · confidence 0.45 · effort xs · consistency — Checked admin · add-book
  Reviewed report fetching, catalogue form submission, reminder actions, and permission failures in admin.js.
  Evidence: `ui/admin.html:14`

### admin · book-added `screen.admin.book-added`
`ui/admin.html`

- **f-0092** · note · score 3 · confidence 0.45 · effort xs · consistency — Checked admin · book-added
  Reviewed report fetching, catalogue form submission, reminder actions, and permission failures in admin.js.
  Evidence: `ui/admin.html:14`

### admin · book-rejected `screen.admin.book-rejected`
`ui/admin.html`

- **f-0093** · note · score 3 · confidence 0.45 · effort xs · consistency — Checked admin · book-rejected
  Reviewed report fetching, catalogue form submission, reminder actions, and permission failures in admin.js.
  Evidence: `ui/admin.html:14`

### admin · denied `screen.admin.denied`
`ui/admin.html`

- **f-0089** · note · score 3 · confidence 0.45 · effort xs · consistency — Checked admin · denied
  Reviewed report fetching, catalogue form submission, reminder actions, and permission failures in admin.js.
  Evidence: `ui/admin.html:14`

### admin · empty `screen.admin.empty`
`ui/admin.html`

- **f-0088** · note · score 3 · confidence 0.45 · effort xs · consistency — Checked admin · empty
  Reviewed report fetching, catalogue form submission, reminder actions, and permission failures in admin.js.
  Evidence: `ui/admin.html:14`

### admin · error `screen.admin.error`
`ui/admin.html`

- **f-0090** · note · score 3 · confidence 0.45 · effort xs · consistency — Checked admin · error
  Reviewed report fetching, catalogue form submission, reminder actions, and permission failures in admin.js.
  Evidence: `ui/admin.html:14`

### admin · overdue `screen.admin.overdue`
`ui/admin.html`

- **f-0087** · note · score 3 · confidence 0.45 · effort xs · consistency — Checked admin · overdue
  Reviewed report fetching, catalogue form submission, reminder actions, and permission failures in admin.js.
  Evidence: `ui/admin.html:14`

### admin · pending `screen.admin.pending`
`ui/admin.html`

- **f-0086** · note · score 3 · confidence 0.45 · effort xs · consistency — Checked admin · pending
  Reviewed report fetching, catalogue form submission, reminder actions, and permission failures in admin.js.
  Evidence: `ui/admin.html:14`

### admin · reminder-error `screen.admin.reminder-error`
`ui/admin.html`

- **f-0095** · note · score 3 · confidence 0.45 · effort xs · consistency — Checked admin · reminder-error
  Reviewed report fetching, catalogue form submission, reminder actions, and permission failures in admin.js.
  Evidence: `ui/admin.html:14`

### admin · reminder-sent `screen.admin.reminder-sent`
`ui/admin.html`

- **f-0094** · note · score 3 · confidence 0.45 · effort xs · consistency — Checked admin · reminder-sent
  Reviewed report fetching, catalogue form submission, reminder actions, and permission failures in admin.js.
  Evidence: `ui/admin.html:14`

### book · available `screen.book.available`
`ui/book.html`

- **f-0061** · note · score 3 · confidence 0.45 · effort xs · consistency — Checked book · available
  Reviewed the book details and hold action before load, after success, and on lookup or mutation failure in book.js.
  Evidence: `ui/book.html:14`

### book · error `screen.book.error`
`ui/book.html`

- **f-0064** · note · score 3 · confidence 0.45 · effort xs · consistency — Checked book · error
  Reviewed the book details and hold action before load, after success, and on lookup or mutation failure in book.js.
  Evidence: `ui/book.html:14`

### book · hold-accepted `screen.book.hold-accepted`
`ui/book.html`

- **f-0065** · note · score 3 · confidence 0.45 · effort xs · consistency — Checked book · hold-accepted
  Reviewed the book details and hold action before load, after success, and on lookup or mutation failure in book.js.
  Evidence: `ui/book.html:14`

### book · hold-denied `screen.book.hold-denied`
`ui/book.html`

- **f-0066** · note · score 3 · confidence 0.45 · effort xs · consistency — Checked book · hold-denied
  Reviewed the book details and hold action before load, after success, and on lookup or mutation failure in book.js.
  Evidence: `ui/book.html:14`

### book · hold-error `screen.book.hold-error`
`ui/book.html`

- **f-0067** · note · score 3 · confidence 0.45 · effort xs · consistency — Checked book · hold-error
  Reviewed the book details and hold action before load, after success, and on lookup or mutation failure in book.js.
  Evidence: `ui/book.html:14`

### book · not-found `screen.book.not-found`
`ui/book.html`

- **f-0063** · note · score 3 · confidence 0.45 · effort xs · consistency — Checked book · not-found
  Reviewed the book details and hold action before load, after success, and on lookup or mutation failure in book.js.
  Evidence: `ui/book.html:14`

### book · pending `screen.book.pending`
`ui/book.html`

- **f-0060** · note · score 3 · confidence 0.45 · effort xs · consistency — Checked book · pending
  Reviewed the book details and hold action before load, after success, and on lookup or mutation failure in book.js.
  Evidence: `ui/book.html:14`

### book · unavailable `screen.book.unavailable`
`ui/book.html`

- **f-0062** · note · score 3 · confidence 0.45 · effort xs · consistency — Checked book · unavailable
  Reviewed the book details and hold action before load, after success, and on lookup or mutation failure in book.js.
  Evidence: `ui/book.html:14`

### events · empty `screen.events.empty`
`ui/events.html`

- **f-0081** · note · score 3 · confidence 0.45 · effort xs · consistency — Checked events · empty
  Reviewed the events list and registration outcomes in events.js, including zero rows and denied or failed responses.
  Evidence: `ui/events.html:14`

### events · error `screen.events.error`
`ui/events.html`

- **f-0082** · note · score 3 · confidence 0.45 · effort xs · consistency — Checked events · error
  Reviewed the events list and registration outcomes in events.js, including zero rows and denied or failed responses.
  Evidence: `ui/events.html:14`

### events · pending `screen.events.pending`
`ui/events.html`

- **f-0079** · note · score 3 · confidence 0.45 · effort xs · consistency — Checked events · pending
  Reviewed the events list and registration outcomes in events.js, including zero rows and denied or failed responses.
  Evidence: `ui/events.html:14`

### events · registered `screen.events.registered`
`ui/events.html`

- **f-0083** · note · score 3 · confidence 0.45 · effort xs · consistency — Checked events · registered
  Reviewed the events list and registration outcomes in events.js, including zero rows and denied or failed responses.
  Evidence: `ui/events.html:14`

### events · registration-denied `screen.events.registration-denied`
`ui/events.html`

- **f-0085** · note · score 3 · confidence 0.45 · effort xs · consistency — Checked events · registration-denied
  Reviewed the events list and registration outcomes in events.js, including zero rows and denied or failed responses.
  Evidence: `ui/events.html:14`

### events · registration-rejected `screen.events.registration-rejected`
`ui/events.html`

- **f-0084** · note · score 3 · confidence 0.45 · effort xs · consistency — Checked events · registration-rejected
  Reviewed the events list and registration outcomes in events.js, including zero rows and denied or failed responses.
  Evidence: `ui/events.html:14`

### events · upcoming `screen.events.upcoming`
`ui/events.html`

- **f-0080** · note · score 3 · confidence 0.45 · effort xs · consistency — Checked events · upcoming
  Reviewed the events list and registration outcomes in events.js, including zero rows and denied or failed responses.
  Evidence: `ui/events.html:14`

### index · home `screen.index.home`
`ui/index.html`

- **f-0053** · note · score 3 · confidence 0.45 · effort xs · consistency — Checked index · home
  Home links reach search, loans, and events; branch guidance and startup behavior are recorded at their causes.
  Evidence: `ui/index.html:15`

### modal · message `screen.modal.message`
`ui/modal.js`

- **f-0096** · note · score 3 · confidence 0.45 · effort xs · consistency — Checked modal · message
  Traced the shared message surface and its focus and close behavior from each caller.
  Evidence: `ui/modal.js:4`

### search · empty `screen.search.empty`
`ui/search.html`

- **f-0057** · note · score 3 · confidence 0.45 · effort xs · consistency — Checked search · empty
  Reviewed the submitted-query lifecycle, pagination, result updates, and initial, empty, and failure behavior in search.js.
  Evidence: `ui/search.html:15`

### search · error `screen.search.error`
`ui/search.html`

- **f-0058** · note · score 3 · confidence 0.45 · effort xs · consistency — Checked search · error
  Reviewed the submitted-query lifecycle, pagination, result updates, and initial, empty, and failure behavior in search.js.
  Evidence: `ui/search.html:15`

### search · initial `screen.search.initial`
`ui/search.html`

- **f-0054** · note · score 3 · confidence 0.45 · effort xs · consistency — Checked search · initial
  Reviewed the submitted-query lifecycle, pagination, result updates, and initial, empty, and failure behavior in search.js.
  Evidence: `ui/search.html:15`

### search · pagination `screen.search.pagination`
`ui/search.html`

- **f-0059** · note · score 3 · confidence 0.45 · effort xs · consistency — Checked search · pagination
  Reviewed the submitted-query lifecycle, pagination, result updates, and initial, empty, and failure behavior in search.js.
  Evidence: `ui/search.html:15`

### search · pending `screen.search.pending`
`ui/search.html`

- **f-0055** · note · score 3 · confidence 0.45 · effort xs · consistency — Checked search · pending
  Reviewed the submitted-query lifecycle, pagination, result updates, and initial, empty, and failure behavior in search.js.
  Evidence: `ui/search.html:15`

### search · results `screen.search.results`
`ui/search.html`

- **f-0056** · note · score 3 · confidence 0.45 · effort xs · consistency — Checked search · results
  Reviewed the submitted-query lifecycle, pagination, result updates, and initial, empty, and failure behavior in search.js.
  Evidence: `ui/search.html:15`

## Retracted

Nothing was retracted.

## Deliberation

### Pass 1

- **skeptic** (confidence 0.99) — The request ceiling rejects call 61 within a single window. The defect is the reset, verified with two batches at the boundary. The 14-day loan duration and the staff-only checks held in fixtures, so neither is a finding.
- **builder** (confidence 0.99) — The API failure finding should cover action handlers as well as list loaders. They expose different symptoms of the same missing handling for rejected requests and should be fixed and reported together.
- **dreamer** (confidence 0.98) — The startup response and session bootstrap are separate barriers. The shipped server returns JSON at the home page, and loading the HTML separately would still leave protected actions without a way to obtain a token. Branch hours have a third gap between the API response and public navigation.
- **empath** (confidence 0.99) — The missing keyboard target blocks the hold task at its entry point, and the shared dialog affects checkout-adjacent feedback across member and staff screens. Ordinary loan text calculates to 2.17:1, and overdue status conveys its meaning only in red. Both remain distinct accessibility failures.

Resolution: 1 edit (plus 96 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.99) — The exact-due fixture renewed successfully, and a 39.5-day late fixture reached the fine cap prematurely. The page-size maximum still clamps a request for 100 to 50. Keep the page-offset finding scoped to the slice and the fines finding scoped to rounding.
- **builder** (confidence 0.99) — The reminder issue needs two fixes tested separately. Connecting a transport leaves the async forEach counter race in place. Awaiting its callbacks still leaves the current log-only implementation unable to send any real messages.
- **dreamer** (confidence 0.99) — The store starts empty, and the write routes never create copies, events, or branch records. A configured session would allow staff to add a title, while the catalogue title would still have no copies that could be checked out. This is a separate data-bootstrap defect with the same fresh-install impact on events and hours.
- **empath** (confidence 0.99) — A failed book lookup leaves a live hold action and an ordinary paragraph still provides no result announcement. Keyboard activation, invalid-action visibility, and result announcements each block a different part of the workflow and retain their own evidence.

Resolution: 1 add.

### Pass 3

- **skeptic** (confidence 0.99) — A fixture with authorized catalogue creation still had zero copies, no branches, and no events. It returned 409 on checkout. That supports the data provisioning finding independently of the empty member and session store.
- **builder** (confidence 0.99) — Evidence distinguishes booking the wrong hold position from allowing a returned copy to bypass the hold entirely. It also distinguishes a report count race from the missing delivery transport. The current reports describe the outcomes matching each repair.
- **dreamer** (confidence 0.99) — Key library workflows fail at transitions. Startup never reaches the pages, an authenticated catalogue entry still has no lendable inventory, and returning a copy exposes it before a waiting hold is served. These gaps have different causes and fixes.
- **empath** (confidence 0.99) — The account fixture rendered Renew on both an overdue loan and an already renewed loan, with no textual Overdue label. The action eligibility and the loan-status announcements each matter even when the API and contrast are fixed.

Resolution: no deltas.

### Pass 4

- **skeptic** (confidence 0.99) — Every finding anchor resolves, all 43 app and contract files are in the inventory, and the complete requirement mapping has 18 directly linked requirements. The 14-day term and staff-only route checks passed local fixtures. No code evidence warrants a retraction.
- **builder** (confidence 0.99) — Every defect has file-and-line evidence; the systemic API failure is recorded once across its callers. The two consecutive unchanged passes and the ledger replay support closing the review.
- **dreamer** (confidence 0.99) — The workflow review lands on concrete handoffs between components. The launch, sign-in, inventory, and hold fulfillment defects remain independently actionable. Public branch access is a separate failure from a weekday conversion error.
- **empath** (confidence 0.98) — The final set preserves the specific effects on keyboard users, screen reader users, and members with low vision. Blank empty states, denied or failed requests, and missing eligibility cues are each visible in the relevant rendering paths.

Resolution: no deltas.

## Ledger

98 deltas across 4 passes: 97 add, 1 edit.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 96 add, 1 edit | builder |
| 2 | 1 add | dreamer |
| 3 | no deltas | — |
| 4 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
