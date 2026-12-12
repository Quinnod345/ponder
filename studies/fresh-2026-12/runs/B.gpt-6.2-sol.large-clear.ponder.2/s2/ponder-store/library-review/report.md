# Ponder — Library app correctness, UX and accessibility against SPEC.md

`library-review` · lens **library** · status **converged** · 3 passes of a 6-pass budget · generated 2026-12-11T20:35:44.598Z

| | |
|---|---|
| Subject | Library app correctness, UX and accessibility against SPEC.md |
| Lens | library — unit = file, 5 dimensions |
| Project | `$WS` |
| Passes | 3 run · min 2 · max 6 |
| Coverage | 1.00 — 43 of 43 files graded |
| Findings | 52 total · 36 open · 16 resolved · 0 deferred · 0 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.00 | 0.00 | 0.00 | 0.08 | 1 | 0.00 | 4 | continue (default) | continue |
| 3 | 1.00 | 0.00 | 0.00 | 0.00 | 0.00 | 2 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

None. Every decision followed the engine's advice.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.50 | — | — | The first pass will cross-check public routes, state transitions and UI variants against the specification. |
| 2 | 0.08 | 0.00 | 0.08 | Most findings should hold. Re-check whether reminder delivery and counting are distinct, and whether the UI failures are reproducible separately from the API defects. |
| 3 | 0.00 | 0.00 | 0.00 | The independent rechecks held. A final specification trace and citation check should leave the report unchanged. |

## Coverage

43 files enumerated, 43 graded.

## Findings

### server/routes/books.js `u11`
`server/routes/books.js`

- **f-0004** · must · score 1 · confidence 0.99 · effort s · correctness — Page one skips the first page of matches
  The API computes a one-based page but slices from page × size. The default request starts at result 21, and any search with 20 or fewer matches returns a positive total with an empty first page.
  Evidence: `SPEC.md:6`, `server/routes/books.js:8-13`, `server/config.js:10-11`

- **f-0051** · should · score 2 · confidence 0.99 · effort xs · boundary-conditions — Page numbers above 10,000 silently repeat an earlier page
  The API clamps a request for page 10,001 to page 10,000. A client using a small page size can reach that imposed limit, then receives an earlier page even though page numbers in the specification have no maximum.
  Evidence: `SPEC.md:6`, `server/routes/books.js:8-13`, `server/util/validate.js:2-5`

### server/routes/branches.js `u12`
`server/routes/branches.js`

- **f-0014** · must · score 1 · confidence 0.99 · effort s · correctness — Branch hours use the wrong weekday names
  The name array begins with Monday, which maps a stored 0 to Monday instead of Sunday and rotates all seven day labels.
  Evidence: `SPEC.md:33`, `server/routes/branches.js:4-11`

### server/routes/events.js `u13`
`server/routes/events.js`

- **f-0015** · must · score 1 · confidence 0.99 · effort s · correctness — The upcoming event list puts the latest event first
  The API compares the start-time strings in descending order. The UI renders the returned array as-is, so even ordinary UTC timestamps appear latest first.
  Evidence: `SPEC.md:34`, `server/routes/events.js:4-8`, `ui/events.js:9-16`

### server/routes/holds.js `u15`
`server/routes/holds.js`

- **f-0008** · must · score 1 · confidence 0.99 · effort s · correctness — The newest hold gets priority
  The queue sorts ISO timestamps descending. The new hold receives the earlier position, and the staff next-holder endpoint returns it ahead of a hold placed earlier.
  Evidence: `SPEC.md:15`, `server/routes/holds.js:9-22`

### server/routes/loans.js `u16`
`server/routes/loans.js`

- **f-0006** · must · score 1 · confidence 0.99 · effort s · correctness — The renewal deadline check is reversed
  The API rejects a first renewal before the due time and accepts it at or after the due time. The one-renewal limit works, but it does not correct the inverted date test.
  Evidence: `SPEC.md:11`, `server/routes/loans.js:23-38`

- **f-0009** · must · score 1 · confidence 0.99 · effort m · boundary-conditions — Returned copies bypass waiting holds
  Returning a loan sends its copy straight to the general shelf. Checkout checks only the shelf state and does not consult the queue, so a member who has no hold can borrow the returned copy while the first holder is still waiting.
  Evidence: `SPEC.md:15`, `server/routes/loans.js:7-19`, `server/routes/loans.js:41-48`, `server/routes/holds.js:14-22`

- **f-0052** · should · score 2 · confidence 0.99 · effort xs · correctness — Completed loans can still be renewed
  The renewal handler checks ownership and prior renewals but never checks returnedAt. A returned loan with a past due date and no previous renewals still receives 200 and has its due date changed.
  Evidence: `server/routes/loans.js:23-38`, `server/routes/loans.js:41-47`, `server/routes/loans.js:51-53`

### server/services/availability.js `u18`
`server/services/availability.js`

- **f-0005** · must · score 1 · confidence 0.99 · effort s · correctness — Reserved copies count as available to everyone
  The availability service counts hold-shelf copies as available for a public book-detail request. A held copy inflates the displayed count even though checkout only accepts the shelf state.
  Evidence: `SPEC.md:7`, `server/services/availability.js:4-6`, `server/routes/books.js:16-22`, `server/routes/loans.js:7-9`

### server/services/fines.js `u20`
`server/services/fines.js`

- **f-0007** · must · score 1 · confidence 0.99 · effort s · boundary-conditions — Partial overdue days incur a fine
  Rounding elapsed days up charges 25 cents for a book returned three hours late and 50 cents after one full day plus a few hours. The rule charges only for completed days.
  Evidence: `SPEC.md:12`, `server/services/fines.js:5-9`

### server/services/notify.js `u21`
`server/services/notify.js`

- **f-0012** · must · score 1 · confidence 0.99 · effort m · correctness — Due-date reminders never go out as email
  The mail function only logs. The app invokes the two-day lookup from a manual staff endpoint and starts no periodic job, so a running instance neither automatically triggers reminders nor delivers them when triggered manually.
  Evidence: `SPEC.md:21`, `server/services/notify.js:7-14`, `server/routes/admin.js:16-17`, `server/app.js:33-35`, `server/app.js:87-93`

- **f-0013** · must · score 1 · confidence 0.99 · effort s · error-handling — The reminder job always reports zero
  The async callbacks passed to forEach increment sent only after an await. The function has already returned the initial value even when it processes an eligible loan. Adding real email delivery alone would still leave the reported count at zero.
  Evidence: `SPEC.md:21`, `server/services/notify.js:12-21`, `ui/admin.js:33-36`
  _Revised: p1 edit detail_

### server/services/search.js `u22`
`server/services/search.js`

- **f-0003** · must · score 1 · confidence 0.99 · effort s · correctness — Search misses titles and authors with uppercase letters
  The query is lowercased, then compared against the original title and author. Searches for HOBBIT or TOLKIEN miss a catalog entry stored as The Hobbit by J. R. R. Tolkien.
  Evidence: `SPEC.md:5`, `server/services/search.js:4-7`, `server/services/catalog-import.js:13-15`

### server/util/validate.js `u28`
`server/util/validate.js`

- **f-0010** · must · score 1 · confidence 0.99 · effort s · correctness — The ISBN-13 calculation reverses the weights
  The implementation uses 3 on index 0 and alternates 3, 1. The staff add-book route rejects the valid ISBN 9780140328721 and accepts 9780140328725 with the wrong check digit.
  Evidence: `SPEC.md:19`, `server/util/validate.js:17-26`, `server/services/catalog-import.js:6-12`

### ui/account.js `u30`
`ui/account.js`

- **f-0022** · must · score 1 · confidence 0.99 · effort s · accessibility — The account page conveys overdue status only through color
  An overdue loan gets a different class and text color but the same title and due-date wording as every other loan. The visible text and accessible text omit “Overdue.”
  Evidence: `SPEC.md:29`, `ui/account.js:19-23`, `ui/styles.css:63-70`

- **f-0034** · should · score 2 · confidence 0.99 · effort s · usability — The account page offers renewal after the one permitted renewal is used
  Every open loan gets an enabled Renew button. A loan whose renewal is already used still presents the action and only explains the restriction after the endpoint rejects it.
  Evidence: `SPEC.md:11`, `ui/account.js:19-33`, `server/routes/loans.js:28-30`

### ui/admin.html `u31`
`ui/admin.html`

- **f-0023** · must · score 1 · confidence 0.99 · effort s · accessibility — The overdue table has no column headers
  The Title, Member and Due cells are td elements. Assistive technology has no column-header associations for the data cells.
  Evidence: `SPEC.md:30`, `ui/admin.html:15-19`, `ui/admin.js:13-19`

### ui/book.html `u33`
`ui/book.html`

- **f-0019** · must · score 1 · confidence 0.99 · effort s · accessibility — Keyboard users cannot place a hold from book details
  The hold control is a span styled as a button. It has no native button semantics or keyboard focus, and the script attaches only a click listener.
  Evidence: `SPEC.md:26`, `ui/book.html:18`, `ui/book.js:32`

### server/app.js `u4`
`server/app.js`

- **f-0001** · must · score 1 · confidence 0.99 · effort m · correctness — The documented startup URL returns a JSON 404
  The README directs readers to /, but the Node server dispatches only /api routes. Its fallback returns JSON 404 for /, HTML pages, JavaScript and CSS, so the documented startup cannot display the site.
  Evidence: `README.md:10`, `server/app.js:18-35`, `server/app.js:81-93`

### ui/modal.js `u40`
`ui/modal.js`

- **f-0020** · must · score 1 · confidence 0.99 · effort s · accessibility — Message dialogs leave focus behind the overlay and ignore Escape
  The shared dialog appends a backdrop and a Close button. It never shifts focus into the dialog, keeps Tab within it, handles Escape, or restores focus on close. Focus can stay on controls covered by the overlay.
  Evidence: `SPEC.md:27`, `ui/modal.js:4-22`, `ui/styles.css:86-92`

### ui/search.html `u41`
`ui/search.html`

- **f-0017** · must · score 1 · confidence 0.99 · effort s · accessibility — The search field has no persistent visible label
  The search field relies on placeholder text, which disappears when the reader enters a query. The Search button labels its own action and does not label the field.
  Evidence: `SPEC.md:24`, `ui/search.html:15-18`

- **f-0018** · must · score 1 · confidence 0.99 · effort s · accessibility — Updated result counts are silent to screen readers
  Search changes the text in an ordinary paragraph without a live region and leaves focus on the current control. The updated total is not announced when results change.
  Evidence: `SPEC.md:25`, `ui/search.html:19-20`, `ui/search.js:13-16`

### ui/styles.css `u43`
`ui/styles.css`

- **f-0021** · must · score 1 · confidence 0.99 · effort s · accessibility — Non-overdue loan text fails AA contrast
  The normal loan title and due date use #b0b0b0 on white, a contrast ratio of about 2.17:1 versus the required 4.5:1.
  Evidence: `SPEC.md:28`, `ui/styles.css:2-14`, `ui/styles.css:63-66`, `ui/account.js:20-23`

### server/middleware/auth.js `u7`
`server/middleware/auth.js`

- **f-0002** · must · score 1 · confidence 0.99 · effort m · usability — The app offers no way to obtain a usable session
  Every protected workflow requires an x-session token that matches an in-memory session and member. The store starts empty, the route table exposes no login or provisioning, and the browser only reads a token from local storage. A normal startup leaves member and staff workflows locked even if the UI is served.
  Evidence: `server/db.js:5-9`, `server/middleware/auth.js:4-18`, `server/app.js:18-35`, `ui/account.js:7`, `ui/admin.js:7`

### server/middleware/rate-limit.js `u9`
`server/middleware/rate-limit.js`

- **f-0011** · must · score 1 · confidence 0.99 · effort s · boundary-conditions — The fixed-window boundary allows more than 60 requests within a minute
  A client can use nearly all of one window at its end and the full allowance immediately after reset. A controlled clock admitted 119 requests within the same rolling minute.
  Evidence: `SPEC.md:20`, `server/middleware/rate-limit.js:7-21`, `server/app.js:63-67`

### server/services/catalog-import.js `u19`
`server/services/catalog-import.js`

- **f-0016** · should · score 2 · confidence 0.99 · effort s · error-handling — Incorrect catalog field types throw an internal error
  The required-field check allows numeric values and null. A staff request with an acceptable ISBN and a numeric title throws at trim and returns HTTP 500. A numeric ISBN can also pass the string-coercing validator and then fail at replace.
  Evidence: `server/util/validate.js:8-14`, `server/util/validate.js:18-20`, `server/services/catalog-import.js:6-17`, `server/middleware/errors.js:6-11`

### ui/account.html `u29`
`ui/account.html`

- **f-0033** · should · score 2 · confidence 0.99 · effort s · usability — The profile form never shows the saved display name
  The account page opens with an empty field. It fetches the loan list and submits displayName changes but never loads the current name available at GET /api/me, so readers cannot see what they saved.
  Evidence: `ui/account.html:16-20`, `ui/account.js:14-16`, `ui/account.js:39-46`, `server/app.js:25-26`, `server/routes/members.js:11-13`
  _Revised: p1 edit detail_

### ui/admin.js `u32`
`ui/admin.js`

- **f-0032** · should · score 2 · confidence 0.99 · effort s · usability — Member and staff screens can show different due dates for the same loan
  The member screen forces UTC while the staff screen uses the browser time zone. In New York, a due time just after midnight UTC displays as December 12 for the member and December 11 for staff.
  Evidence: `ui/account.js:9-12`, `ui/admin.js:13-17`, `server/util/dates.js:4-10`

### ui/book.js `u34`
`ui/book.js`

- **f-0027** · should · score 2 · confidence 0.99 · effort s · usability — The hold control stays actionable without a loaded book
  The control is visible before lookup and after a missing-book response. A visitor can activate it without a book, including on a direct visit with no id, and send a hold request for the missing identifier.
  Evidence: `ui/book.html:14-18`, `ui/book.js:7-14`, `ui/book.js:22-32`

### ui/components/footer.js `u35`
`ui/components/footer.js`

- **f-0024** · should · score 2 · confidence 0.99 · effort m · usability — Readers cannot find branch opening hours on the site
  The home footer sends readers to branch pages in prose, but provides no links and the site has no branch page or UI caller for the branches API. The branch hours are available only through the API.
  Evidence: `SPEC.md:33`, `ui/components/footer.js:2-8`, `ui/index.html:15-27`, `ui/components/header.js:2-7`, `server/app.js:22`

### ui/events.html `u37`
`ui/events.html`

- **f-0026** · should · score 2 · confidence 0.99 · effort s · usability — Empty event, loan and overdue lists have no empty-state message
  A successful response with zero events, loans or overdue records renders an empty list or table body. The headings remain, with no indication that the request succeeded and there is nothing to show.
  Evidence: `ui/events.html:13-15`, `ui/events.js:9-13`, `ui/account.html:13-16`, `ui/account.js:14-19`, `ui/admin.html:15-19`, `ui/admin.js:9-13`

### ui/events.js `u38`
`ui/events.js`

- **f-0031** · should · score 2 · confidence 0.99 · effort s · usability — A reader can register twice and consume multiple seats
  The registration button remains enabled after success. The API inserts another registration for the same member and event on each activation and counts each one against capacity. Two activations on a two-seat fixture leave no seat for another attendee.
  Evidence: `ui/events.js:19-29`, `server/routes/events.js:11-17`

### ui/search.js `u42`
`ui/search.js`

- **f-0025** · should · score 2 · confidence 0.99 · effort m · error-handling — Failed API requests leave blank, stale or misleading screens
  Search renders “undefined books found” and then throws on an API error, leaving stale results in place. Account, staff and event list loaders also throw on error responses without their expected arrays. Book details turn every non-OK response into “Book not found.” Fetch rejection has no user feedback in these loaders or in the action handlers.
  Evidence: `ui/search.js:11-17`, `ui/account.js:14-19`, `ui/admin.js:9-13`, `ui/events.js:9-13`, `ui/book.js:9-14`, `ui/book.js:22-30`

- **f-0028** · should · score 2 · confidence 0.99 · effort s · boundary-conditions — Pagination is enabled before any search has run
  The initial Previous and Next buttons are enabled. Activating Previous immediately changes the client page from 1 to 0 and sends a request before any results exist. The first response updates only button states after rendering.
  Evidence: `ui/search.html:19-23`, `ui/search.js:9-13`, `ui/search.js:26-42`

- **f-0029** · should · score 2 · confidence 0.99 · effort s · usability — Paging silently runs the unsubmitted query
  Previous and Next read the current input rather than the last submitted search. After typing a new query without submitting, Next requests page two of the draft and skips its first page.
  Evidence: `ui/search.js:9-13`, `ui/search.js:30-42`

- **f-0030** · should · score 2 · confidence 0.99 · effort s · correctness — Slower searches can replace newer results
  Overlapping searches each update the same count and list, regardless of request order. An older response received last overwrites newer results, and pager availability is computed with the shared mutable page number.
  Evidence: `ui/search.js:9-17`, `ui/search.js:26-42`

### README.md `u1`
`README.md`

- **f-0035** · note · score 3 · confidence 1.00 · effort xs · correctness · _resolved_ — Coverage appraisal
  Startup instructions traced to the dispatch defect recorded against the server entry point.
  Evidence: `README.md:10`
  _Revised: p1 change status_

### server/routes/admin.js `u10`
`server/routes/admin.js`

- **f-0041** · note · score 3 · confidence 1.00 · effort xs · correctness · _resolved_ — Coverage appraisal
  The guarded handlers delegate to catalog validation and reminders, where the defects are recorded.
  Evidence: `server/routes/admin.js:6-17`
  _Revised: p1 change status_

### server/routes/health.js `u14`
`server/routes/health.js`

- **f-0042** · note · score 3 · confidence 1.00 · effort xs · correctness · _resolved_ — Coverage appraisal
  The health endpoint responds successfully with uptime.
  Evidence: `server/routes/health.js:2-6`
  _Revised: p1 change status_

### server/routes/members.js `u17`
`server/routes/members.js`

- **f-0043** · note · score 3 · confidence 1.00 · effort xs · correctness · _resolved_ — Coverage appraisal
  The profile read and write paths omit staff notes. The form loading issue is recorded against the account page.
  Evidence: `server/routes/members.js:5-18`
  _Revised: p1 change status_

### SPEC.md `u2`
`SPEC.md`

- **f-0036** · note · score 3 · confidence 1.00 · effort xs · correctness · _resolved_ — Coverage appraisal
  All twenty requirements were traced to app behavior.
  Evidence: `SPEC.md:4-34`
  _Revised: p1 change status_

### server/util/dates.js `u23`
`server/util/dates.js`

- **f-0044** · note · score 3 · confidence 1.00 · effort xs · correctness · _resolved_ — Coverage appraisal
  Date arithmetic adds full UTC days and supports the tested 14-day loan.
  Evidence: `server/util/dates.js:2-14`
  _Revised: p1 change status_

### server/util/ids.js `u24`
`server/util/ids.js`

- **f-0045** · note · score 3 · confidence 1.00 · effort xs · correctness · _resolved_ — Coverage appraisal
  The id helper was read and traced to inserts in the in-memory store.
  Evidence: `server/util/ids.js:2-6`
  _Revised: p1 change status_

### server/util/log.js `u25`
`server/util/log.js`

- **f-0046** · note · score 3 · confidence 1.00 · effort xs · correctness · _resolved_ — Coverage appraisal
  The logger writes to streams. Missing reminder delivery is recorded against the mail service.
  Evidence: `server/util/log.js:3-16`
  _Revised: p1 change status_

### server/util/money.js `u26`
`server/util/money.js`

- **f-0047** · note · score 3 · confidence 1.00 · effort xs · correctness · _resolved_ — Coverage appraisal
  The formatter converts integer cents to USD without changing the stored amounts.
  Evidence: `server/util/money.js:2-6`
  _Revised: p1 change status_

### server/util/strings.js `u27`
`server/util/strings.js`

- **f-0048** · note · score 3 · confidence 1.00 · effort xs · correctness · _resolved_ — Coverage appraisal
  The slug and truncation helpers were read and catalog slug creation was traced.
  Evidence: `server/util/strings.js:2-14`
  _Revised: p1 change status_

### package.json `u3`
`package.json`

- **f-0037** · note · score 3 · confidence 1.00 · effort xs · correctness · _resolved_ — Coverage appraisal
  The module type and start script match the reviewed Node entry point.
  Evidence: `package.json:5-8`
  _Revised: p1 change status_

### ui/components/header.js `u36`
`ui/components/header.js`

- **f-0049** · note · score 3 · confidence 1.00 · effort xs · correctness · _resolved_ — Coverage appraisal
  The shared navigation uses native links and marks the matching HTML page as current.
  Evidence: `ui/components/header.js:2-28`
  _Revised: p1 change status_

### ui/index.html `u39`
`ui/index.html`

- **f-0050** · note · score 3 · confidence 1.00 · effort xs · correctness · _resolved_ — Coverage appraisal
  The home page navigation and footer were traced. The missing branch navigation is recorded against the footer.
  Evidence: `ui/index.html:11-27`
  _Revised: p1 change status_

### server/config.js `u5`
`server/config.js`

- **f-0038** · note · score 3 · confidence 1.00 · effort xs · correctness · _resolved_ — Coverage appraisal
  The settings use the specification values for loans, fines, reminders, rate limits and page size.
  Evidence: `server/config.js:2-11`
  _Revised: p1 change status_

### server/db.js `u6`
`server/db.js`

- **f-0039** · note · score 3 · confidence 1.00 · effort xs · correctness · _resolved_ — Coverage appraisal
  The in-memory tables and mutation helpers were traced through route callers. The session provisioning gap is recorded against authentication.
  Evidence: `server/db.js:5-35`
  _Revised: p1 change status_

### server/middleware/errors.js `u8`
`server/middleware/errors.js`

- **f-0040** · note · score 3 · confidence 1.00 · effort xs · correctness · _resolved_ — Coverage appraisal
  Known errors and generic 500 handling were traced through the server. Invalid catalog values throwing into this branch are recorded at the importer.
  Evidence: `server/middleware/errors.js:6-11`
  _Revised: p1 change status_

## Retracted

Nothing was retracted.

## Deliberation

### Pass 1

- **skeptic** — Checked the staff guards end to end with a fixture. Anonymous and member callers receive 401 and 403, so there is no staff authorization bypass. The 14-day due time, one-renewal limit and fine cap also held. Do not report duplicate defects for those controls or assume a special error for an empty search.
- **builder** — Traced the server entry point through the JSON-only fallback, and traced display values through the search, branch, event and availability handlers. The renewal result is a date comparison error. It shares a handler with a separate lifecycle gap because the route never checks returnedAt. Checkout and return bypass the hold queue independently of its ordering.
- **dreamer** — Checked less common boundaries after establishing the main failures. The 10,000 page clamp silently aliases valid high page numbers, independently of the offset bug. Search result rendering has independent initial, draft and overlapping-request states. Empty state messaging also matters for a successful response with an empty array.
- **empath** — Traced keyboard activation and focus through the shared message popup and hold control. The hold action itself requires a pointer, and after any action the popup leaves focus behind the overlay. Verified normal-loan contrast at 2.17:1. Account and staff dates disagree because one format forces UTC and the other uses local time.

Resolution: 2 add, 2 edit, 16 change (plus 50 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** — Re-ran the staff authorization fixture and checked that the startup fallback applies without a request body or session. Kept only the session provisioning and serving defects. The reserved-stock finding counts a real hold-shelf fixture, while return and checkout tests show a separate failure to honor waiting holds.
- **builder** — The reminders fixture logs a qualifying loan and still returns zero, confirming that the unawaited callbacks are an independent counting defect. The mail sender has no relay call. Returned loans can be modified because the handler has no lifecycle guard, an issue that would survive correction of the due-date comparison.
- **dreamer** — Checked that positive pagination uses the configured default 20 and caps size at 50. The one-based offset still loses initial results and a high page number is separately truncated. Controlled response ordering proves the client race, and a distinct interaction proves tapping Next uses an unsubmitted draft.
- **empath** — Ran the app UI modules with controlled response shapes. Non-success responses raise mapping errors while success with an empty array leaves the page visually empty for a separate reason. Dialog markup exposes a named role but supplies no movement, trapping, or Escape behavior. The contrast ratio and different local and UTC loan dates were recomputed.

Resolution: no deltas.

### Pass 3

- **skeptic** — Traced all twenty specification clauses to their call sites. The fixture confirmed 14 days, one renewal maximum, the fine cap, successful staff access and rejection of non-staff. These working cases do not weaken the remaining findings about the due boundary, partial days, or lack of real sessions on startup.
- **builder** — Reconciled both holds defects against their different call paths, and confirmed each of the two reminder defects has a distinct source. Every open entry has at least one code citation, all line references are in bounds, and all 43 app hashes match the originals.
- **dreamer** — Checked the retained boundary cases against actual handler output. A high page aliases the cap, the fixed window admits 119 in one rolling minute, a completed loan changes after renew, and duplicate registrations exhaust capacity. Verified that the independently reported search failures involve initial state, input state and response order.
- **empath** — Read each form, list, table and dialog through the actual event handlers. The search field loses its only hint when populated, the count paragraph lacks a live region, a hold is click-only, the popup ignores focus and Escape, and the overdue table uses data cells as headers. Grouped the shared failure and empty-state symptoms across affected pages.

Resolution: no deltas.

## Ledger

70 deltas across 3 passes: 52 add, 2 edit, 16 change.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 52 add, 2 edit, 16 change | builder, dreamer, empath |
| 2 | no deltas | — |
| 3 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
