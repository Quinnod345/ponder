ponder apply --dry-run — 31 findings at should or above

`greenfield-library-pre-ship-code-review-2026-12-11` · lens **code** · 31 open findings at severity **should** or above · generated 2026-12-11T18:52:10.840Z

Work top to bottom. Ponder does not edit source — this plan is the handoff.

## 1. server/routes/books.js `u8`
`server/routes/books.js`

- [ ] **f-0009 · must · score 1 · effort s** — Page one skips the first page of results
      The slice offset uses page times size even though page numbering starts at one. A query with one match returns zero items on page one.
      Evidence: `server/routes/books.js:8-13`
      Do: Calculate the offset as (page - 1) times size.

## 2. server/routes/branches.js `u9`
`server/routes/branches.js`

- [ ] **f-0010 · must · score 1 · effort s** — Branch hours display the wrong weekday
      Index zero produces Monday even though stored weekday zero means Sunday.
      Evidence: `server/routes/branches.js:4-9`
      Do: Index a Sunday-first array using the stored weekday.

## 3. server/routes/events.js `u10`
`server/routes/events.js`

- [ ] **f-0011 · must · score 1 · effort s** — Upcoming events are listed latest first
      The comparator orders later timestamp strings first. Calendar offsets also make string sorting unreliable for arbitrary ISO timestamps.
      Evidence: `server/routes/events.js:4-8`
      Do: Sort the parsed timestamps in ascending order.
- [ ] **f-0012 · should · score 2 · effort s** — Repeat registrations consume extra event seats
      The capacity lookup counts all registrations and a second request from the same member inserts another row. The handler also accepts existing events after their start.
      Evidence: `server/routes/events.js:11-17`
      Do: Make registration idempotent per member and event and enforce the event start cutoff.

## 4. server/routes/holds.js `u12`
`server/routes/holds.js`

- [ ] **f-0014 · must · score 1 · effort s** — The hold queue serves the newest request first
      Descending timestamps put the most recent hold at the front of the queue and display the wrong position.
      Evidence: `server/routes/holds.js:9-22`
      Do: Serve waiting holds in insertion order or sort oldest first with an explicit tie-breaker.

## 5. server/services/availability.js `u15`
`server/services/availability.js`

- [ ] **f-0018 · must · score 1 · effort s** — Availability includes reserved copies
      The public count includes hold-shelf copies while checkout accepts only shelf copies.
      Evidence: `server/services/availability.js:4-10`
      Do: Count only copies with shelf state as publicly available.

## 6. server/services/fines.js `u17`
`server/services/fines.js`

- [ ] **f-0020 · must · score 1 · effort s** — Fines charge for partial days
      Rounding up charges 25 cents for a return one hour late. The specification charges only for full days.
      Evidence: `server/services/fines.js:5-9`
      Do: Round down the number of elapsed days before applying the per-day amount and cap.

## 7. server/services/search.js `u19`
`server/services/search.js`

- [ ] **f-0022 · must · score 1 · effort s** — Search misses mixed-case catalogue entries
      The query is lowercased but stored titles and authors are compared as written. Searching DUNE misses a book titled Dune.
      Evidence: `server/services/search.js:4-7`
      Do: Normalize both stored fields and the query before comparing them.

## 8. server/util/validate.js `u25`
`server/util/validate.js`

- [ ] **f-0028 · must · score 1 · effort s** — ISBN-13 check digit uses reversed weights
      The first digit is multiplied by 3 and the second by 1. The correct check digit for prefix 978014032872 is 1. The validator rejects that digit and accepts 5.
      Evidence: `server/util/validate.js:17-26`
      Do: Apply weight 1 to even zero-based indices and weight 3 to odd indices.

## 9. ui/account.js `u27`
`ui/account.js`

- [ ] **f-0030 · must · score 1 · effort s** — Overdue loans have no text status
      The overdue branch only changes the CSS class. The loan text contains its title and due date.
      Evidence: `ui/account.js:19-24`
      Do: Include the word Overdue in the rendered loan text.
- [ ] **f-0031 · should · score 2 · effort s** — Account errors leave a blank loan list
      The initial fetch maps loans without checking the response. A 401 supplies an error object, so rendering fails.
      Evidence: `ui/account.js:14-19`
      Do: Handle sign-in, empty and failed states before rendering the list.

## 10. ui/admin.html `u28`
`ui/admin.html`

- [ ] **f-0032 · must · score 1 · effort s** — The overdue table has no header cells
      Title, Member and Due are regular data cells, so assistive technology cannot associate them with the columns.
      Evidence: `ui/admin.html:15-19`
      Do: Use a thead and th elements with scope="col".

## 11. ui/book.html `u30`
`ui/book.html`

- [ ] **f-0034 · must · score 1 · effort s** — Place hold cannot be activated from the keyboard
      The control is a span with a click listener, so it is outside the tab order and has no native keyboard activation.
      Evidence: `ui/book.html:14-19`
      Do: Use a native button.

## 12. ui/modal.js `u37`
`ui/modal.js`

- [ ] **f-0041 · must · score 1 · effort s** — Dialogs omit focus management and Escape handling
      Opening the overlay only appends markup. Focus stays outside, can move through the page, and Escape does not dismiss the dialog.
      Evidence: `ui/modal.js:4-22`
      Do: Use a native modal dialog, focus its close control and restore focus when it closes.

## 13. ui/search.html `u38`
`ui/search.html`

- [ ] **f-0042 · must · score 1 · effort s** — Search lacks a visible label and result announcements
      The query has only placeholder text and the result count is a plain paragraph updated by the script.
      Evidence: `ui/search.html:14-20`
      Do: Add an associated visible label and use a persistent status region for the result count.

## 14. ui/styles.css `u40`
`ui/styles.css`

- [ ] **f-0044 · must · score 1 · effort s** — Non-overdue loan text fails WCAG AA contrast
      The muted text color #b0b0b0 on white has a 2.17:1 contrast ratio. The specified minimum is 4.5:1.
      Evidence: `ui/styles.css:2-15`
      Do: Darken the loan text color to at least 4.5:1 against the page background.

## 15. server/app.js `u1`
`server/app.js`

- [ ] **f-0001 · must · score 1 · effort m** — Documented startup does not serve the website
      The documented startup only serves JSON API routes. Calling its request handler returns 200 for /api/health and 404 for the documented home page, /. Scripts and styles have no serving route.
      Evidence: `server/app.js:17-36`, `server/app.js:79-93`, `README.md:10`
      Do: Serve UI assets from the documented entry point or document a working UI host and API proxy.
- [ ] **f-0002 · should · score 2 · effort m** — Request bodies are buffered without a size limit
      The handler buffers the entire request before validating the body or running route guards. Malformed JSON falls through to the internal-error response.
      Evidence: `server/app.js:50-79`
      Do: Apply authorization before reading bodies, enforce a bounded body size, and return 400 for invalid JSON.

## 16. server/middleware/auth.js `u4`
`server/middleware/auth.js`

- [ ] **f-0005 · must · score 1 · effort m** — Fresh installations cannot authenticate anyone
      Authentication depends on session and member records. The project starts with empty collections and has no sign-in, provisioning, or bootstrap path.
      Evidence: `server/middleware/auth.js:4-19`
      Do: Provide a supported way to provision members and staff and issue sessions.

## 17. server/routes/loans.js `u13`
`server/routes/loans.js`

- [ ] **f-0015 · must · score 1 · effort m** — Renewal accepts overdue loans and rejects eligible ones
      The due-date comparison is reversed. The handler also omits the returnedAt check used by the loan listing and return endpoints.
      Evidence: `server/routes/loans.js:23-38`
      Do: Reject closed loans and reject renewals when the current time is at or beyond the due date.
- [ ] **f-0016 · must · score 1 · effort m** — Returning a copy bypasses the waiting hold queue
      Every return marks the copy as shelf stock. Checkout then permits any member to take it, and no handler fills a hold.
      Evidence: `server/routes/loans.js:7-20`, `server/routes/loans.js:41-48`, `server/routes/holds.js:13-22`
      Do: Allocate returned copies to the earliest waiting hold and restrict pickup to that member.

## 18. server/services/notify.js `u18`
`server/services/notify.js`

- [ ] **f-0021 · must · score 1 · effort m** — The reminder job logs emails and returns zero sent
      The only email implementation logs the request. The asynchronous forEach callbacks increment sent after the job constructs its response. The app exposes a manual trigger and has no scheduler.
      Evidence: `server/services/notify.js:7-21`
      Do: Wire a mail transport and scheduler, await delivery outcomes, and count confirmed sends. Handle missing members and failed deliveries explicitly.

## 19. server/middleware/rate-limit.js `u6`
`server/middleware/rate-limit.js`

- [ ] **f-0007 · should · score 2 · effort s** — Rate limiting retains every address indefinitely
      Expired entries reset only when the same address returns. The map has no eviction and the fixed window permits bursts across a reset.
      Evidence: `server/middleware/rate-limit.js:4-22`
      Do: Expire idle entries and implement a rolling limit if the 60-request ceiling applies to every rolling minute.

## 20. server/routes/members.js `u14`
`server/routes/members.js`

- [ ] **f-0017 · should · score 2 · effort s** — Profile updates accept invalid display names
      Required-field validation accepts null, objects, and whitespace, then the handler coerces them into strings.
      Evidence: `server/routes/members.js:15-18`
      Do: Require a nonempty trimmed string and bound its length.

## 21. ui/admin.js `u29`
`ui/admin.js`

- [ ] **f-0033 · should · score 2 · effort s** — The staff page does not handle denied access
      A 401 or 403 response makes overdue undefined and the render throws instead of showing the error.
      Evidence: `ui/admin.js:9-13`
      Do: Check the response and render sign-in or access-denied feedback.

## 22. ui/book.js `u31`
`ui/book.js`

- [ ] **f-0035 · should · score 2 · effort s** — The hold action stays active when book details fail
      The listener is attached before loading. The error branch only changes the heading, leaving the hold action available without a valid book.
      Evidence: `ui/book.js:7-14`
      Do: Enable the action only after the book loads successfully and distinguish missing data from request failures.

## 23. ui/events.js `u35`
`ui/events.js`

- [ ] **f-0039 · should · score 2 · effort s** — Event loading and registration lack failure states
      The initial render assumes a successful payload and shows a blank list for zero events. A rejected registration fetch gives the reader no feedback.
      Evidence: `ui/events.js:9-28`
      Do: Render explicit empty and failed states and show request errors during registration.

## 24. ui/search.js `u39`
`ui/search.js`

- [ ] **f-0043 · should · score 2 · effort s** — Overlapping searches can render stale results
      Every response paints the list and updates pagination using the current mutable page value. The pager starts enabled before results are available.
      Evidence: `ui/search.js:9-42`
      Do: Track the submitted query and page, ignore stale responses, and initialize the pager disabled.

## 25. server/db.js `u3`
`server/db.js`

- [ ] **f-0004 · should · score 2 · effort m** — Library records disappear on restart
      All tables are process-local Maps and begin empty on every launch. This matches the README design, but a live service would lose lending and circulation records.
      Evidence: `server/db.js:2-15`
      Do: Define a durable backing store before using the app for live records.

## 26. server/services/catalog-import.js `u16`
`server/services/catalog-import.js`

- [ ] **f-0019 · should · score 2 · effort m** — Catalog import accepts invalid field types and has no inventory intake
      Title and author are trimmed without type checks. The handler inserts a book record, and the application provides no workflow to add lendable copies to it.
      Evidence: `server/services/catalog-import.js:6-18`
      Do: Validate normalized string fields and provide a staff inventory intake or import path.

## 27. package.json `u41`
`package.json`

- [ ] **f-0045 · should · score 2 · effort m** — The package defines no automated release checks
      The package exposes only a startup command and the source inventory has no tests.
      Evidence: `package.json:1-9`
      Do: Add focused tests for catalogue, loan boundaries, hold sequencing, reminders and keyboard workflows.

## Shape of the work

27 files · 31 findings · effort 22×s, 9×m

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*

  dry run  nothing written, session untouched

NEXT: apply — ponder apply --severity should --session greenfield-library-pre-ship-code-review-2026-12-11   # writes apply-plan.md and closes the session
