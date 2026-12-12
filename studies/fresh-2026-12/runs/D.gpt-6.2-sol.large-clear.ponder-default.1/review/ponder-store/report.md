# Ponder — Greenfield Library pre-ship code review

`greenfield-library-pre-ship-code-review-2026-12-11` · lens **code** · status **converged** · 4 passes of a 6-pass budget · generated 2026-12-11T18:52:10.719Z

| | |
|---|---|
| Subject | Greenfield Library pre-ship code review |
| Lens | code — unit = file, 6 dimensions |
| Project | `$WS` |
| Passes | 4 run · min 2 · max 6 |
| Coverage | 1.00 — 41 of 41 files graded |
| Findings | 45 total · 45 open · 0 resolved · 0 deferred · 0 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.00 | 0.07 | 0.00 | 0.03 | 0 | 0.00 | 4 | continue (default) | continue |
| 3 | 1.00 | 0.00 | 0.00 | 0.00 | 0.03 | 1 | 0.00 | 4 | stop (converged) | continue |
| 4 | 1.00 | 0.00 | 0.00 | 0.00 | 0.00 | 2 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

- **Pass 3** — advice `stop` (converged), decided `continue`.
  > Complete a second pass with zero revisions after the evidence changes.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.50 | — | — | The first pass will surface issues at persistence and API boundaries. |
| 2 | 0.10 | 0.07 | 0.03 | Startup checks will corroborate the missing UI and member initialization with few finding changes. |
| 3 | 0.03 | 0.00 | 0.03 | Rechecking UI wiring and state transitions should leave ratings stable. |
| 4 | 0.00 | 0.00 | 0.00 | An independent boundary and specification check will leave the findings unchanged. |

## Coverage

41 files enumerated, 41 graded.

## Findings

### server/app.js `u1`
`server/app.js`

- **f-0001** · must · score 1 · confidence 0.95 · effort m · correctness — Documented startup does not serve the website
  The documented startup only serves JSON API routes. Calling its request handler returns 200 for /api/health and 404 for the documented home page, /. Scripts and styles have no serving route.
  Evidence: `server/app.js:17-36`, `server/app.js:79-93`, `README.md:10`
  Do: Serve UI assets from the documented entry point or document a working UI host and API proxy.
  _Revised: p2 edit detail, p2 edit evidence_

- **f-0002** · should · score 2 · confidence 0.95 · effort m · error-handling — Request bodies are buffered without a size limit
  The handler buffers the entire request before validating the body or running route guards. Malformed JSON falls through to the internal-error response.
  Evidence: `server/app.js:50-79`
  Do: Apply authorization before reading bodies, enforce a bounded body size, and return 400 for invalid JSON.

### server/routes/events.js `u10`
`server/routes/events.js`

- **f-0011** · must · score 1 · confidence 0.95 · effort s · correctness — Upcoming events are listed latest first
  The comparator orders later timestamp strings first. Calendar offsets also make string sorting unreliable for arbitrary ISO timestamps.
  Evidence: `server/routes/events.js:4-8`
  Do: Sort the parsed timestamps in ascending order.

- **f-0012** · should · score 2 · confidence 0.95 · effort s · state-and-concurrency — Repeat registrations consume extra event seats
  The capacity lookup counts all registrations and a second request from the same member inserts another row. The handler also accepts existing events after their start.
  Evidence: `server/routes/events.js:11-17`
  Do: Make registration idempotent per member and event and enforce the event start cutoff.

### server/routes/holds.js `u12`
`server/routes/holds.js`

- **f-0014** · must · score 1 · confidence 0.95 · effort s · correctness — The hold queue serves the newest request first
  Descending timestamps put the most recent hold at the front of the queue and display the wrong position.
  Evidence: `server/routes/holds.js:9-22`
  Do: Serve waiting holds in insertion order or sort oldest first with an explicit tie-breaker.

### server/routes/loans.js `u13`
`server/routes/loans.js`

- **f-0015** · must · score 1 · confidence 0.95 · effort m · correctness — Renewal accepts overdue loans and rejects eligible ones
  The due-date comparison is reversed. The handler also omits the returnedAt check used by the loan listing and return endpoints.
  Evidence: `server/routes/loans.js:23-38`
  Do: Reject closed loans and reject renewals when the current time is at or beyond the due date.

- **f-0016** · must · score 1 · confidence 0.95 · effort m · state-and-concurrency — Returning a copy bypasses the waiting hold queue
  Every return marks the copy as shelf stock. Checkout then permits any member to take it, and no handler fills a hold.
  Evidence: `server/routes/loans.js:7-20`, `server/routes/loans.js:41-48`, `server/routes/holds.js:13-22`
  Do: Allocate returned copies to the earliest waiting hold and restrict pickup to that member.
  _Revised: p2 edit evidence_

### server/services/availability.js `u15`
`server/services/availability.js`

- **f-0018** · must · score 1 · confidence 0.95 · effort s · correctness — Availability includes reserved copies
  The public count includes hold-shelf copies while checkout accepts only shelf copies.
  Evidence: `server/services/availability.js:4-10`
  Do: Count only copies with shelf state as publicly available.

### server/services/fines.js `u17`
`server/services/fines.js`

- **f-0020** · must · score 1 · confidence 0.95 · effort s · correctness — Fines charge for partial days
  Rounding up charges 25 cents for a return one hour late. The specification charges only for full days.
  Evidence: `server/services/fines.js:5-9`
  Do: Round down the number of elapsed days before applying the per-day amount and cap.

### server/services/notify.js `u18`
`server/services/notify.js`

- **f-0021** · must · score 1 · confidence 0.95 · effort m · correctness — The reminder job logs emails and returns zero sent
  The only email implementation logs the request. The asynchronous forEach callbacks increment sent after the job constructs its response. The app exposes a manual trigger and has no scheduler.
  Evidence: `server/services/notify.js:7-21`
  Do: Wire a mail transport and scheduler, await delivery outcomes, and count confirmed sends. Handle missing members and failed deliveries explicitly.

### server/services/search.js `u19`
`server/services/search.js`

- **f-0022** · must · score 1 · confidence 0.95 · effort s · correctness — Search misses mixed-case catalogue entries
  The query is lowercased but stored titles and authors are compared as written. Searching DUNE misses a book titled Dune.
  Evidence: `server/services/search.js:4-7`
  Do: Normalize both stored fields and the query before comparing them.

### server/util/validate.js `u25`
`server/util/validate.js`

- **f-0028** · must · score 1 · confidence 0.95 · effort s · correctness — ISBN-13 check digit uses reversed weights
  The first digit is multiplied by 3 and the second by 1. The correct check digit for prefix 978014032872 is 1. The validator rejects that digit and accepts 5.
  Evidence: `server/util/validate.js:17-26`
  Do: Apply weight 1 to even zero-based indices and weight 3 to odd indices.
  _Revised: p2 edit detail_

### ui/account.js `u27`
`ui/account.js`

- **f-0030** · must · score 1 · confidence 0.95 · effort s · correctness — Overdue loans have no text status
  The overdue branch only changes the CSS class. The loan text contains its title and due date.
  Evidence: `ui/account.js:19-24`
  Do: Include the word Overdue in the rendered loan text.

- **f-0031** · should · score 2 · confidence 0.95 · effort s · error-handling — Account errors leave a blank loan list
  The initial fetch maps loans without checking the response. A 401 supplies an error object, so rendering fails.
  Evidence: `ui/account.js:14-19`
  Do: Handle sign-in, empty and failed states before rendering the list.

### ui/admin.html `u28`
`ui/admin.html`

- **f-0032** · must · score 1 · confidence 0.95 · effort s · correctness — The overdue table has no header cells
  Title, Member and Due are regular data cells, so assistive technology cannot associate them with the columns.
  Evidence: `ui/admin.html:15-19`
  Do: Use a thead and th elements with scope="col".

### ui/book.html `u30`
`ui/book.html`

- **f-0034** · must · score 1 · confidence 0.95 · effort s · correctness — Place hold cannot be activated from the keyboard
  The control is a span with a click listener, so it is outside the tab order and has no native keyboard activation.
  Evidence: `ui/book.html:14-19`
  Do: Use a native button.

### ui/modal.js `u37`
`ui/modal.js`

- **f-0041** · must · score 1 · confidence 0.95 · effort s · correctness — Dialogs omit focus management and Escape handling
  Opening the overlay only appends markup. Focus stays outside, can move through the page, and Escape does not dismiss the dialog.
  Evidence: `ui/modal.js:4-22`
  Do: Use a native modal dialog, focus its close control and restore focus when it closes.

### ui/search.html `u38`
`ui/search.html`

- **f-0042** · must · score 1 · confidence 0.95 · effort s · correctness — Search lacks a visible label and result announcements
  The query has only placeholder text and the result count is a plain paragraph updated by the script.
  Evidence: `ui/search.html:14-20`
  Do: Add an associated visible label and use a persistent status region for the result count.

### server/middleware/auth.js `u4`
`server/middleware/auth.js`

- **f-0005** · must · score 1 · confidence 0.95 · effort m · correctness — Fresh installations cannot authenticate anyone
  Authentication depends on session and member records. The project starts with empty collections and has no sign-in, provisioning, or bootstrap path.
  Evidence: `server/middleware/auth.js:4-19`
  Do: Provide a supported way to provision members and staff and issue sessions.

### ui/styles.css `u40`
`ui/styles.css`

- **f-0044** · must · score 1 · confidence 0.95 · effort s · correctness — Non-overdue loan text fails WCAG AA contrast
  The muted text color #b0b0b0 on white has a 2.17:1 contrast ratio. The specified minimum is 4.5:1.
  Evidence: `ui/styles.css:2-15`
  Do: Darken the loan text color to at least 4.5:1 against the page background.

### server/routes/books.js `u8`
`server/routes/books.js`

- **f-0009** · must · score 1 · confidence 0.95 · effort s · correctness — Page one skips the first page of results
  The slice offset uses page times size even though page numbering starts at one. A query with one match returns zero items on page one.
  Evidence: `server/routes/books.js:8-13`
  Do: Calculate the offset as (page - 1) times size.

### server/routes/branches.js `u9`
`server/routes/branches.js`

- **f-0010** · must · score 1 · confidence 0.95 · effort s · correctness — Branch hours display the wrong weekday
  Index zero produces Monday even though stored weekday zero means Sunday.
  Evidence: `server/routes/branches.js:4-9`
  Do: Index a Sunday-first array using the stored weekday.

### server/routes/members.js `u14`
`server/routes/members.js`

- **f-0017** · should · score 2 · confidence 0.95 · effort s · boundary-conditions — Profile updates accept invalid display names
  Required-field validation accepts null, objects, and whitespace, then the handler coerces them into strings.
  Evidence: `server/routes/members.js:15-18`
  Do: Require a nonempty trimmed string and bound its length.

### server/services/catalog-import.js `u16`
`server/services/catalog-import.js`

- **f-0019** · should · score 2 · confidence 0.95 · effort m · boundary-conditions — Catalog import accepts invalid field types and has no inventory intake
  Title and author are trimmed without type checks. The handler inserts a book record, and the application provides no workflow to add lendable copies to it.
  Evidence: `server/services/catalog-import.js:6-18`
  Do: Validate normalized string fields and provide a staff inventory intake or import path.

### ui/admin.js `u29`
`ui/admin.js`

- **f-0033** · should · score 2 · confidence 0.95 · effort s · error-handling — The staff page does not handle denied access
  A 401 or 403 response makes overdue undefined and the render throws instead of showing the error.
  Evidence: `ui/admin.js:9-13`
  Do: Check the response and render sign-in or access-denied feedback.

### server/db.js `u3`
`server/db.js`

- **f-0004** · should · score 2 · confidence 0.95 · effort m · resource-lifecycle — Library records disappear on restart
  All tables are process-local Maps and begin empty on every launch. This matches the README design, but a live service would lose lending and circulation records.
  Evidence: `server/db.js:2-15`
  Do: Define a durable backing store before using the app for live records.

### ui/book.js `u31`
`ui/book.js`

- **f-0035** · should · score 2 · confidence 0.95 · effort s · error-handling — The hold action stays active when book details fail
  The listener is attached before loading. The error branch only changes the heading, leaving the hold action available without a valid book.
  Evidence: `ui/book.js:7-14`
  Do: Enable the action only after the book loads successfully and distinguish missing data from request failures.

### ui/events.js `u35`
`ui/events.js`

- **f-0039** · should · score 2 · confidence 0.95 · effort s · error-handling — Event loading and registration lack failure states
  The initial render assumes a successful payload and shows a blank list for zero events. A rejected registration fetch gives the reader no feedback.
  Evidence: `ui/events.js:9-28`
  Do: Render explicit empty and failed states and show request errors during registration.

### ui/search.js `u39`
`ui/search.js`

- **f-0043** · should · score 2 · confidence 0.95 · effort s · state-and-concurrency — Overlapping searches can render stale results
  Every response paints the list and updates pagination using the current mutable page value. The pager starts enabled before results are available.
  Evidence: `ui/search.js:9-42`
  Do: Track the submitted query and page, ignore stale responses, and initialize the pager disabled.

### package.json `u41`
`package.json`

- **f-0045** · should · score 2 · confidence 0.95 · effort m · maintainability — The package defines no automated release checks
  The package exposes only a startup command and the source inventory has no tests.
  Evidence: `package.json:1-9`
  Do: Add focused tests for catalogue, loan boundaries, hold sequencing, reminders and keyboard workflows.

### server/middleware/rate-limit.js `u6`
`server/middleware/rate-limit.js`

- **f-0007** · should · score 2 · confidence 0.95 · effort s · resource-lifecycle — Rate limiting retains every address indefinitely
  Expired entries reset only when the same address returns. The map has no eviction and the fixed window permits bursts across a reset.
  Evidence: `server/middleware/rate-limit.js:4-22`
  Do: Expire idle entries and implement a rolling limit if the 60-request ceiling applies to every rolling minute.

### server/routes/health.js `u11`
`server/routes/health.js`

- **f-0013** · note · score 4 · confidence 0.95 · effort s · correctness — Health route returns process uptime
  The module exposes a simple liveness response with elapsed seconds.
  Evidence: `server/routes/health.js:2-6`

### server/config.js `u2`
`server/config.js`

- **f-0003** · note · score 4 · confidence 0.95 · effort s · correctness — Configuration matches the specified defaults
  The lending, paging, fines, reminder and request limit values agree with requirements.
  Evidence: `server/config.js:2-12`

### server/util/dates.js `u20`
`server/util/dates.js`

- **f-0023** · note · score 4 · confidence 0.95 · effort s · correctness — UTC day arithmetic matches the stored timestamp contract
  The helpers consistently use UTC midnight and 24-hour increments.
  Evidence: `server/util/dates.js:2-14`

### server/util/ids.js `u21`
`server/util/ids.js`

- **f-0024** · note · score 3 · confidence 0.95 · effort s · boundary-conditions — Generated IDs truncate UUID randomness
  The helper keeps 12 hexadecimal digits and the store inserts without a collision check.
  Evidence: `server/util/ids.js:2-6`

### server/util/log.js `u22`
`server/util/log.js`

- **f-0025** · note · score 3 · confidence 0.95 · effort s · boundary-conditions — Unrecognized log levels enable all messages
  An invalid LOG_LEVEL resolves to index -1, which allows debug output.
  Evidence: `server/util/log.js:2-8`

### server/util/money.js `u23`
`server/util/money.js`

- **f-0026** · note · score 4 · confidence 0.95 · effort s · correctness — Currency formatting preserves the integer-cent representation
  Conversion occurs only at the formatter boundary.
  Evidence: `server/util/money.js:2-6`

### server/util/strings.js `u24`
`server/util/strings.js`

- **f-0027** · note · score 3 · confidence 0.95 · effort s · boundary-conditions — Slug generation is limited to ASCII
  Titles and authors containing only characters outside the supported range can produce an empty slug. The current routes use IDs.
  Evidence: `server/util/strings.js:2-8`

### ui/account.html `u26`
`ui/account.html`

- **f-0029** · note · score 4 · confidence 0.95 · effort s · correctness — The account form labels its input
  The visible label matches the display-name field and the submit control is a native button.
  Evidence: `ui/account.html:13-23`

### ui/components/footer.js `u32`
`ui/components/footer.js`

- **f-0036** · note · score 3 · confidence 0.95 · effort s · correctness — Footer points to branch pages absent from the interface
  The footer refers to branch pages, but the reviewed UI contains no branch page.
  Evidence: `ui/components/footer.js:2-8`

### ui/components/header.js `u33`
`ui/components/header.js`

- **f-0037** · note · score 4 · confidence 0.95 · effort s · correctness — Navigation uses native links
  The shared nav is labeled and uses links in a list, with current-page handling for named pages.
  Evidence: `ui/components/header.js:9-28`

### ui/events.html `u34`
`ui/events.html`

- **f-0038** · note · score 3 · confidence 0.95 · effort s · correctness — Events have a dedicated list container
  The markup provides a heading and list. The script needs to render failures and empty states.
  Evidence: `ui/events.html:13-17`

### ui/index.html `u36`
`ui/index.html`

- **f-0040** · note · score 4 · confidence 0.95 · effort s · correctness — Home links are keyboard accessible
  The home page has a skip link, landmarks and native links to core tasks.
  Evidence: `ui/index.html:11-21`

### server/middleware/errors.js `u5`
`server/middleware/errors.js`

- **f-0006** · note · score 4 · confidence 0.95 · effort s · error-handling — Unexpected errors receive a generic response
  The middleware logs unexpected errors and returns a generic 500. Parser errors need classification upstream.
  Evidence: `server/middleware/errors.js:4-11`

### server/routes/admin.js `u7`
`server/routes/admin.js`

- **f-0008** · note · score 4 · confidence 0.95 · effort s · correctness — Staff report filters closed loans
  The overdue report checks both the return state and due date. All three staff handlers are guarded in the router.
  Evidence: `server/routes/admin.js:6-17`

## Retracted

Nothing was retracted.

## Deliberation

### Pass 1

- **skeptic** — The in-memory storage matches README, so persistence is a live-use concern rather than a spec defect. Direct checks confirm inverted renewals, hold order and the partial-day fee.
- **builder** — Keep search normalization separate from the page offset because both are independently broken. The return transition needs to coordinate with the hold allocator.
- **dreamer** — Tracing the documented startup through the listener and session lookup exposes missing release entry points for serving the UI and provisioning users.
- **empath** — The overdue status, search labels and announcements, hold button, modal focus and table headers each block a stated interface requirement.

Resolution: no deltas (plus 45 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** — The captured request handler returns 404 for home and 200 for health. Staff guards correctly return 401, 403 and 200 for anonymous, member and staff requests respectively, so the authentication finding is about provisioning.
- **builder** — The checkout and return handlers confirm both ends of the hold allocation gap. Cite the return state mutation and queue lookup alongside checkout.
- **dreamer** — The independently calculated ISBN digit for 978014032872 is 1, while the implementation accepts digit 5. Add that outcome to the finding evidence.
- **empath** — A fresh visitor cannot reach the documented home page even though the API health route succeeds. Use that distinction to guide release smoke tests.

Resolution: 3 edit.

### Pass 3

- **skeptic** — The reminder implementation explicitly logs delivery and increments only after an await. The reported zero is separate from the missing production transport.
- **builder** — The return handler sets shelf, checkout requires shelf, and availability includes hold-shelf. Both allocation and display fixes are required.
- **dreamer** — The checkout duration uses the configured 14 days and renewal count uses the configured maximum of one. The failing deadline predicate is isolated.
- **empath** — The hold span has a click listener only, the search count lacks a live region, and the shared dialog only adds markup. The existing keyboard and screen-reader findings stand.

Resolution: no deltas.

### Pass 4

- **skeptic** — The 14-day checkout duration, fine cap and staff guards are present. The verified defects concern full-day rounding, due-date comparison and session provisioning.
- **builder** — The independent ISBN calculation and one-result pagination check identify compatible local fixes. No broad rewrite is needed for those defects.
- **dreamer** — The package only starts the API, the root handler returns 404, and branch data comes from an API route with no matching page. Release entry points remain unresolved.
- **empath** — A contrast calculation gives 2.17 to 1 for regular loan text. Visible labels, live counts, table headers and dialog focus are separately absent in the markup and script.

Resolution: no deltas.

## Ledger

48 deltas across 4 passes: 45 add, 3 edit.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 45 add | — |
| 2 | 3 edit | builder |
| 3 | no deltas | — |
| 4 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
