# Ponder — the library app, server and UI

`library-app-server-and-ui-2026-12-11` · lens **code** · status **converged** · 3 passes of a 6-pass budget · generated 2026-12-11T20:42:05.921Z

| | |
|---|---|
| Subject | the library app, server and UI |
| Lens | code — unit = file, 6 dimensions |
| Project | `$WS` |
| Passes | 3 run · min 2 · max 6 |
| Coverage | 1.00 — 40 of 40 files graded |
| Findings | 46 total · 46 open · 0 resolved · 0 deferred · 0 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.04 | 0.09 | 0.00 | 0.03 | 0 | 0.00 | 4 | continue (default) | continue |
| 3 | 1.00 | 0.00 | 0.00 | 0.00 | 0.02 | 1 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

None. Every decision followed the engine's advice.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.30 | — | — | Pass 1 will find ~14 server spec violations (paging, availability, renew, fines, holds order, events order, weekday, ISBN, search case, reminders) and ~10 UI a11y gaps; the UI dialog and labels are most likely over-looked. |
| 2 | 0.12 | 0.09 | 0.03 | Pass 2 will correct two imprecise finding texts (ISBN, search case) and add two minor server edge cases (renew after return, duplicate event registration); no retractions expected. |
| 3 | 0.02 | 0.00 | 0.02 | Pass 3 re-reads app.js, rate-limit, validate, search/book/account UI and finds nothing new to change. |

## Coverage

40 files enumerated, 40 graded.

## Findings

### server/routes/events.js `u10`
`server/routes/events.js`

- **f-0007** · must · score 1 · confidence 0.95 · effort xs · correctness — Upcoming events are sorted latest-first
  SPEC 20: soonest to latest. The comparator is b.startsAt.localeCompare(a.startsAt) which is descending, so the furthest-away event is listed first.
  Evidence: `server/routes/events.js:5-7`
  Do: Swap to a.startsAt.localeCompare(b.startsAt).

- **f-0046** · could · score 2 · confidence 0.70 · effort xs · state-and-concurrency — One member can register for the same event repeatedly and fill its capacity
  register() counts registrations by eventId and inserts a new one for req.user.id without checking whether this member already registered, so repeated POSTs consume seats until 409 'This event is full.'
  Evidence: `server/routes/events.js:11-17`
  Do: Return the existing registration (or 409) when one exists for the same eventId and memberId.

### server/routes/holds.js `u12`
`server/routes/holds.js`

- **f-0006** · must · score 1 · confidence 0.95 · effort xs · correctness — Hold queue is served last-come-first-served
  SPEC 7: first come, first served. queueFor sorts createdAt descending (b before a), so the newest hold is first: nextHolder returns the newest member and placeHold reports position 1 for the latest hold on a long queue.
  Evidence: `server/routes/holds.js:13-18`
  Do: Sort ascending: a.createdAt.localeCompare(b.createdAt); done = the earliest hold is position 1.

### server/routes/loans.js `u13`
`server/routes/loans.js`

- **f-0004** · must · score 1 · confidence 0.95 · effort xs · correctness — Renewal rule is inverted: not-yet-due loans are refused, overdue loans are renewed
  SPEC 5: renew once, only before due; overdue loans cannot be renewed. The guard `if (due > now) return 409 'Overdue loans cannot be renewed.'` fires for loans that are NOT yet due and lets every overdue loan through (and extends from the old due date). Net effect: the normal renewal case always fails and the forbidden case works.
  Evidence: `server/routes/loans.js:26-33`
  Do: Reject when due <= now (overdue); allow when due > now; done = renewing a loan due tomorrow succeeds once, renewing a loan due yesterday returns 409.

- **f-0045** · could · score 2 · confidence 0.70 · effort xs · state-and-concurrency — A returned loan can still be renewed
  renew() looks the loan up by id and checks only ownership, renewal count and due date; it never checks loan.returnedAt. After giveBack sets returnedAt, the member can still POST /api/loans/:id/renew with the old id and push dueAt forward on a loan that no longer exists as open (myLoans hides it, but the id is known from earlier responses).
  Evidence: `server/routes/loans.js:23-38`, `server/routes/loans.js:52`
  Do: Return 404/409 when loan.returnedAt is set, like giveBack does.

### server/services/availability.js `u15`
`server/services/availability.js`

- **f-0003** · must · score 1 · confidence 0.95 · effort xs · correctness — Availability counts copies on the hold shelf
  SPEC 3: copies waiting on the hold shelf for someone else are not available. availableCopies counts state 'shelf' OR 'hold-shelf', so the book page overstates availability and invites checkouts that checkout() then refuses.
  Evidence: `server/services/availability.js:6`
  Do: Count only c.state === 'shelf'; done = a book with one hold-shelf copy reports 0 available.

### server/services/fines.js `u17`
`server/services/fines.js`

- **f-0005** · must · score 1 · confidence 0.95 · effort xs · boundary-conditions — Fine rounds partial days up, charging for hours-late returns
  SPEC 6: 25 cents per FULL day late; a few hours late costs nothing. fineFor uses Math.ceil(lateMs / DAY_MS), so 3 hours late = 1 day = 25 cents and 25 hours = 50 cents instead of 25.
  Evidence: `server/services/fines.js:6-9`
  Do: Use Math.floor(lateMs / DAY_MS); cap logic is already right. done = 3h late -> 0, 25h late -> 25 cents.

### server/services/notify.js `u18`
`server/services/notify.js`

- **f-0010** · must · score 1 · confidence 0.90 · effort s · state-and-concurrency — Reminder job reports sent=0 and can crash the process
  SPEC 11: the job reports how many emails it actually sent. `due.forEach(async ...)` does not await the callbacks, so `return { sent }` runs before any increment: the response is always {sent:0} even when emails are logged. The callbacks are also detached promises: if get('members') returns null (member removed) `member.email` throws inside an un-awaited async function, producing an unhandled rejection that terminates a modern Node process, and a failing sendEmail is never counted or reported.
  Evidence: `server/services/notify.js:12-22`, `server/routes/admin.js:16-18`
  Do: Loop with for...of and await each send inside try/catch, counting only successes (or Promise.allSettled and count fulfilled); skip loans whose member is missing.

### server/services/search.js `u19`
`server/services/search.js`

- **f-0002** · must · score 1 · confidence 0.95 · effort xs · correctness — Search is case-sensitive on the book side
  SPEC 1 requires case-insensitive title/author matching. The query is lower-cased but book.title and book.author are compared in their stored case, so any title or author containing a capital letter cannot match: searching 'dune' does not find 'Dune' because 'Dune'.includes('dune') is false. Combined with the paging offset bug, search returns nothing for most real catalogue entries.
  Evidence: `server/services/search.js:5-7`
  Do: Compare book.title.toLowerCase().includes(q) \|\| book.author.toLowerCase().includes(q); done = 'dune' finds 'Dune'.
  _Revised: p2 edit detail_

### server/util/validate.js `u25`
`server/util/validate.js`

- **f-0009** · must · score 1 · confidence 0.90 · effort xs · correctness — ISBN-13 check digit uses reversed weights
  SPEC 9: ISBN-13 check digit. Weights must be 1,3,1,3... starting with weight 1 on the first digit; the code gives index i%2===1 weight 1 and even indexes weight 3. Hand-computed: 978-0-13-110362-7 is valid (even-index digits sum 25, odd 16, 25+3*16=73 -> check 7) but the code computes 3*25+16=91 -> check 9 and rejects it. It also accepts invalid numbers: 9780131103629 passes because the code's check digit is 9, while the real check digit is 7. Some valid ISBNs still pass by coincidence (9780306406157).
  Evidence: `server/util/validate.js:17-27`
  Do: Weight (i % 2 === 0 ? 1 : 3); done = 9780131103627 accepted, 9780131103629 rejected.
  _Revised: p2 edit detail, p2 edit recommendation_

### server/routes/books.js `u8`
`server/routes/books.js`

- **f-0001** · must · score 1 · confidence 0.95 · effort xs · boundary-conditions — Paging skips the first page: offset is page*size, not (page-1)*size
  SPEC 2 says page starts at 1. listBooks clamps page to >=1 then slices from page*size, so page=1 returns items 20..39 and the first `size` results are never reachable. A 5-result search returns an empty first page while body.total says 5.
  Evidence: `server/routes/books.js:9-12`
  Do: Slice from (page - 1) * size; done = GET /api/books?q=x&page=1 returns the first `size` matches.

### server/routes/branches.js `u9`
`server/routes/branches.js`

- **f-0008** · must · score 1 · confidence 0.95 · effort xs · correctness — Weekday names start at Monday although stored days use Sunday = 0
  SPEC 19: stored hours use JS weekday numbers (Sunday is 0) and the display must show the matching name. DAY_NAMES begins with 'Monday', so 0 -> Monday, 1 -> Tuesday ... 6 -> Sunday: every branch day is shifted by one.
  Evidence: `server/routes/branches.js:4-9`
  Do: Start the array with 'Sunday'; done = day 0 renders 'Sunday', day 6 'Saturday'.

### Account page script `ui.account.js`
`ui/account.js`

- **f-0031** · must · score 1 · confidence 0.95 · effort xs · correctness — Overdue loans are marked by colour class only, with no "Overdue" text
  SPEC 17. Overdue loans get className loan--overdue (red) but the text is still just `${title}, due ${date}`; nothing in the text, a badge or an aria attribute says Overdue, so colour-blind and screen-reader users cannot tell.
  Evidence: `ui/account.js:21-23`, `ui/styles.css:68-70`
  Do: Append visible text, e.g. `, due ${date} - Overdue`, when overdue is true.

- **f-0033** · should · score 1 · confidence 0.85 · effort s · error-handling — Loans page throws on any non-OK response and offers no way to sign in
  loadLoans does `const { loans } = await res.json()` without checking res.ok. Without a session the API returns {error:'Sign in first.'} (401), loans is undefined and loans.map throws an uncaught TypeError, leaving a blank list and no message. No file in ui/ ever calls localStorage.setItem('session'), so there is no sign-in path at all; network errors are unhandled too. The profile form also never loads /api/me, so the name field always starts empty.
  Evidence: `ui/account.js:14-16`, `ui/account.js:7`, `ui/account.html:15-21`
  Do: Check res.ok; on 401 render 'Sign in to see your loans' with a sign-in link; show an error message on network failure; prefill the name from GET /api/me.

### Staff page markup `ui.admin.html`
`ui/admin.html`

- **f-0032** · must · score 1 · confidence 0.95 · effort xs · correctness — Overdue table header row uses <td>, not <th>
  SPEC 18. The only header row is <tr><td>Title</td><td>Member</td><td>Due</td></tr> placed outside <thead>; no <th> or scope, so assistive tech announces no column headers for the rows admin.js generates.
  Evidence: `ui/admin.html:16-19`
  Do: Use <thead><tr><th scope="col">Title</th>... and optionally a <caption>.

- **f-0043** · note · score 4 · confidence 0.80 · effort xs · maintainability — Add-book form labels are present
  Title, Author and ISBN-13 inputs each have a visible <label for>, satisfying SPEC 12 for the staff form. The table header issue is recorded separately.
  Evidence: `ui/admin.html:21-29`
  Do: None.

### Book page markup `ui.book.html`
`ui/book.html`

- **f-0028** · must · score 1 · confidence 0.95 · effort xs · correctness — "Place hold" is a <span>, unreachable by keyboard
  SPEC 14. <span class="button" id="place-hold"> has no tabindex, no role and no key handler; book.js attaches only a click listener. A keyboard or screen-reader user cannot reach or activate the hold action, the book page's only action.
  Evidence: `ui/book.html:18`, `ui/book.js:32`
  Do: Use <button type="button" id="place-hold">; done = Tab reaches it and Enter/Space places a hold.

### Shared dialog `ui.modal.js`
`ui/modal.js`

- **f-0029** · must · score 1 · confidence 0.95 · effort s · correctness — Dialog never moves focus, traps it, restores it, or closes on Escape
  SPEC 15. openDialog appends the backdrop and returns: no focus() call into the dialog, no Tab trap, no keydown handler for Escape, and no return of focus to the opener on close (the Close click only removes the node). Page content behind stays focusable despite aria-modal. Every error and confirmation message in the UI goes through this dialog. The generic aria-label 'Message' also gives no context.
  Evidence: `ui/modal.js:4-23`
  Do: Remember document.activeElement, focus the Close button, trap Tab/Shift+Tab, close on Escape, and restore focus on close; consider role=alertdialog with aria-describedby pointing at the message.

### Search page markup `ui.search.html`
`ui/search.html`

- **f-0026** · must · score 1 · confidence 0.95 · effort xs · correctness — Search input has no visible label (placeholder only)
  SPEC 12: every form control has a visible label. The #q input has only placeholder="Title or author" and there is no <label>, aria-label or aria-labelledby anywhere in the form. The placeholder vanishes on typing and is not a reliable accessible name.
  Evidence: `ui/search.html:15-18`
  Do: Add <label for="q">Title or author</label> before the input; done = the input has a visible label that persists while typing.

- **f-0027** · must · score 1 · confidence 0.90 · effort xs · correctness — Result count is not announced to screen readers
  SPEC 13. #result-count is a plain <p>; search.js sets its textContent on each search but nothing marks it as a live region (no role=status, aria-live) and focus does not move, so a screen reader user hears nothing when results change or on paging.
  Evidence: `ui/search.html:19`, `ui/search.js:15`
  Do: Make it <p id="result-count" role="status" aria-live="polite">; done = the new count is spoken after each search and page change.

### Site stylesheet `ui.styles.css`
`ui/styles.css`

- **f-0030** · must · score 1 · confidence 0.90 · effort xs · correctness — Loan text uses #b0b0b0 on white (about 2.2:1), below AA 4.5:1
  SPEC 16. --muted is #b0b0b0 and .loan (every non-overdue loan row, including the due date) uses it on the #ffffff body background: relative luminance about 0.43 gives a contrast ratio of about 2.2:1.
  Evidence: `ui/styles.css:7`, `ui/styles.css:63-66`
  Do: Change --muted to a colour with at least 4.5:1 on white (for example #595959) or stop dimming loan rows.

### server/app.js `u1`
`server/app.js`

- **f-0011** · should · score 2 · confidence 0.85 · effort s · error-handling — Malformed client input is reported as a 500 server error
  readBody calls JSON.parse with no guard and the SyntaxError has no .status, so toResponse logs it as an 'unhandled error' and returns 500 'Something went wrong on our side.' Likewise decodeURIComponent in match() throws URIError for a path like /api/books/%E0%A4%A. Because readBody runs before the auth guards, an anonymous POST with a bad body gets 500 instead of 401.
  Evidence: `server/app.js:44`, `server/app.js:50-54`, `server/app.js:73-77`
  Do: Catch parse/decode failures and throw errors with status 400; run guards before reading the body.

### Staff page script `ui.admin.js`
`ui/admin.js`

- **f-0034** · should · score 2 · confidence 0.85 · effort s · error-handling — Staff page throws for non-staff or signed-out users and shows raw ids
  loadOverdue destructures `{ overdue }` from the JSON without checking res.ok; a 401/403 body has no overdue so overdue.map throws and the table stays empty with no 'Staff only' message. Rows also show the raw memberId, and dates use toLocaleDateString() in the local zone while account.js formats in UTC.
  Evidence: `ui/admin.js:9-23`
  Do: Check res.ok and render the server's error text; show an empty-state row when there are no overdue loans.

### Search page script `ui.search.js`
`ui/search.js`

- **f-0035** · should · score 2 · confidence 0.80 · effort s · boundary-conditions — Search throws on non-OK responses (429, 500) and the pager starts in a wrong state
  search() does `data.items.map` and `data.total` without checking res.ok; a 429 (the API limits 60 requests/min) or 500 returns {error} so it throws a TypeError and the previous results and count stay. Separately the Previous/Next buttons in search.html have no disabled attribute, so before any search 'Previous page' is clickable and decrements page to 0, and 'Next page' fetches with an empty query.
  Evidence: `ui/search.js:13-27`, `ui/search.js:35-42`, `ui/search.html:21-24`
  Do: Check res.ok and show the error text; initialise both pager buttons as disabled; guard page-1 >= 1.

### server/routes/members.js `u14`
`server/routes/members.js`

- **f-0014** · could · score 3 · confidence 0.80 · effort xs · boundary-conditions — Whitespace-only display name is accepted and stored as empty
  requireFields rejects only undefined and '', then the value is trimmed, so '   ' passes validation and the member's displayName becomes ''.
  Evidence: `server/routes/members.js:15-18`, `server/util/validate.js:8-10`
  Do: Trim before validating and reject an empty result with 400.

### server/services/catalog-import.js `u16`
`server/services/catalog-import.js`

- **f-0012** · could · score 2 · confidence 0.80 · effort xs · boundary-conditions — addBook crashes with a 500 on non-string title/author/isbn
  requireFields only checks for undefined/''. With JSON {title:123,author:'x',isbn:9780131103627} isbn passes String() in isValidIsbn13 but body.title.trim() and body.isbn.replace() then throw TypeError, surfacing as a generic 500 instead of a 400 validation message.
  Evidence: `server/services/catalog-import.js:7-18`
  Do: Coerce with String() or reject non-strings with a 400 before trimming.

### server/middleware/rate-limit.js `u6`
`server/middleware/rate-limit.js`

- **f-0013** · could · score 3 · confidence 0.60 · effort xs · resource-lifecycle — Rate-limit table is never pruned
  The clients Map gets one entry per distinct IP and entries are only reset, never deleted, so memory grows with the number of distinct clients over the process lifetime. The 60/min limit itself is correct (61st request in a window gets 429).
  Evidence: `server/middleware/rate-limit.js:5-17`
  Do: Delete entries whose window expired (periodic sweep with an unref'd timer).

### Book page script `ui.book.js`
`ui/book.js`

- **f-0036** · could · score 2 · confidence 0.80 · effort xs · boundary-conditions — Not-found book still shows an active Place hold control and blank details
  On a non-OK response load() only sets the title to 'Book not found' and returns; the Place hold control remains and posts the missing id, and a missing ?id= requests /api/books/null.
  Evidence: `ui/book.js:7-14`, `ui/book.html:18`
  Do: Hide the hold control and the availability line in the not-found branch.

### Site footer `ui.components.footer.js`
`ui/components/footer.js`

- **f-0037** · could · score 3 · confidence 0.80 · effort xs · correctness — Footer says hours and branches are 'on each branch page' but no such page exists
  The copy refers to branch pages, but ui/ has no branch page and nothing renders /api/branches. The footer is also only rendered by index.html (the other pages import only renderHeader).
  Evidence: `ui/components/footer.js:6`, `ui/index.html:23-27`
  Do: Remove the sentence or add a branches page that shows the weekday names the API returns.

### Site header and nav `ui.components.header.js`
`ui/components/header.js`

- **f-0038** · could · score 3 · confidence 0.70 · effort xs · boundary-conditions — aria-current is missing for Home when served at /
  README tells users to open http://localhost:8080/ so location.pathname is '/', which does not end with 'index.html', so no nav link is marked as current there.
  Evidence: `ui/components/header.js:23`, `README.md:9`
  Do: Treat '/' as index.html when comparing.

### Events page script `ui.events.js`
`ui/events.js`

- **f-0039** · could · score 3 · confidence 0.70 · effort xs · error-handling — Events list has no empty state and no error handling
  load() destructures `{ events }` without checking res.ok and renders nothing when the array is empty, so a quiet calendar and a failed request both look like a blank page under the heading.
  Evidence: `ui/events.js:9-34`
  Do: Render 'No upcoming events' and an error message on failure.

- **f-0044** · note · score 4 · confidence 0.70 · effort xs · correctness — Event registration reports server messages through the dialog
  A missing session or full event shows the server's error text; success says 'You're registered.' The headers omit Content-Type, which is fine because no body is sent.
  Evidence: `ui/events.js:22-29`
  Do: None.

### server/routes/health.js `u11`
`server/routes/health.js`

- **f-0020** · note · score 4 · confidence 0.90 · effort xs · correctness — Health route is trivially correct
  Returns ok and uptime with no dependencies.
  Evidence: `server/routes/health.js:4-6`
  Do: None.

### server/config.js `u2`
`server/config.js`

- **f-0015** · note · score 4 · confidence 0.90 · effort xs · correctness — Config values match SPEC
  loanDays 14, maxRenewals 1, 25c/day, $10 cap (1000), reminder 2 days, 60 req/min, page size 20/50 all agree with SPEC 2, 4-6, 10, 11.
  Evidence: `server/config.js:2-12`
  Do: None.

### server/util/dates.js `u20`
`server/util/dates.js`

- **f-0021** · note · score 4 · confidence 0.80 · effort xs · correctness — Date helpers are consistent with the UTC storage decision
  startOfDayUTC and addDays use UTC/ms arithmetic as the comment states.
  Evidence: `server/util/dates.js:5-15`
  Do: None.

### server/util/ids.js `u21`
`server/util/ids.js`

- **f-0022** · note · score 4 · confidence 0.80 · effort xs · correctness — ID generation is fine
  Prefix plus 12 hex chars of a UUID; collision risk negligible for this store.
  Evidence: `server/util/ids.js:4-6`
  Do: None.

### server/util/log.js `u22`
`server/util/log.js`

- **f-0023** · note · score 4 · confidence 0.80 · effort xs · maintainability — Logger is fine
  Level threshold, JSON lines, errors to stderr.
  Evidence: `server/util/log.js:5-16`
  Do: None.

### server/util/money.js `u23`
`server/util/money.js`

- **f-0024** · note · score 4 · confidence 0.80 · effort xs · correctness — Money formatting is fine
  Integer cents divided by 100 only for display via Intl.NumberFormat.
  Evidence: `server/util/money.js:5-7`
  Do: None.

### server/util/strings.js `u24`
`server/util/strings.js`

- **f-0025** · note · score 4 · confidence 0.80 · effort xs · boundary-conditions — String helpers are fine
  slugify strips combining marks; truncate guards negative max.
  Evidence: `server/util/strings.js:2-14`
  Do: None.

### server/db.js `u3`
`server/db.js`

- **f-0016** · note · score 4 · confidence 0.80 · effort xs · maintainability — In-memory store is consistent and simple
  table/insert/get/update/where are small and correct; single-threaded Node means no interleaving between check and write in the handlers.
  Evidence: `server/db.js:7-35`
  Do: None.

### server/middleware/auth.js `u4`
`server/middleware/auth.js`

- **f-0017** · note · score 4 · confidence 0.85 · effort xs · correctness — Auth guards are correct and admin routes are all staff-gated
  requireStaff returns 401 without a user and 403 for non-staff. Every /api/admin/* route and the staff-only loan return and next-holder routes list requireStaff, satisfying SPEC 8.
  Evidence: `server/middleware/auth.js:16-20`, `server/app.js:30-35`
  Do: None.

### server/middleware/errors.js `u5`
`server/middleware/errors.js`

- **f-0018** · note · score 4 · confidence 0.85 · effort xs · error-handling — Error mapper hides internals for 5xx
  Errors with status <500 are echoed; everything else is logged and returned as a generic message, as the comment promises.
  Evidence: `server/middleware/errors.js:6-12`
  Do: None.

### server/routes/admin.js `u7`
`server/routes/admin.js`

- **f-0019** · note · score 4 · confidence 0.80 · effort xs · maintainability — Admin handlers delegate correctly
  createBook, overdueReport and runReminders are thin; defects live in the services they call (see addBook, sendDueReminders).
  Evidence: `server/routes/admin.js:6-18`
  Do: None.

### Account page markup `ui.account.html`
`ui/account.html`

- **f-0040** · note · score 4 · confidence 0.85 · effort xs · correctness — Account markup meets SPEC 12/18 for its controls
  The display-name input has a visible <label for>, headings are ordered, the loans list is a ul. Nothing to fix in the markup; the defects are in account.js.
  Evidence: `ui/account.html:14-21`
  Do: None.

### Events page markup `ui.events.html`
`ui/events.html`

- **f-0042** · note · score 4 · confidence 0.80 · effort xs · correctness — Events markup is fine
  Single h1 and a list container; per-event h2 headings and button labels come from events.js, which names each register button with its event title.
  Evidence: `ui/events.html:13-16`, `ui/events.js:19-21`
  Do: None.

### Home page `ui.index.html`
`ui/index.html`

- **f-0041** · note · score 4 · confidence 0.80 · effort xs · correctness — Home page is accessible and has a skip link
  lang set, skip link to #main, one h1, nav landmark via header.js, links with text. No SPEC violations found.
  Evidence: `ui/index.html:3-22`
  Do: None.

## Retracted

Nothing was retracted.

## Deliberation

### Pass 1

- **skeptic** (confidence 0.85) — Re-opened each must finding's cited lines and re-derived the behaviour by hand: books.js:12 slice(page*size) with page>=1 skips page 1; search.js:7 lower-cases only q; availability.js:6 includes 'hold-shelf'; loans.js:31 `due > now` returns the overdue error for not-yet-due loans; fines.js:8 ceil; holds.js:16 and events.js:7 comparators are b-vs-a; branches.js:4 array starts Monday; validate.js:23 weights reversed (hand-checked 9780131103627: correct 73->7, code 91->9, so a valid ISBN is rejected); notify.js:16 forEach(async) returns before increments. All hold. The rate-limit leak is real but minor, kept as could. config/db/auth/errors notes hold: guards on every admin route verified in app.js:30-35.
- **builder** (confidence 0.80) — Every must finding already names file:line and a one-line fix (swap comparator, floor not ceil, (page-1)*size, weight i%2===0?1:3, await in a for..of). notify.js needs a for..of with try/catch rather than a one-token change, so effort stays s. The pass-1 inventory only seeded server/ (25 files); the 15 UI files were never enumerated, so Builder adds them as units and grades them against SPEC 12-18 with line evidence.
- **dreamer** (confidence 0.75) — Across the set: 10 of 20 SPEC rules are broken on the server by one-token errors (comparator direction, ceil/floor, offset, array start, weights, inverted comparison) - a systemic absence of tests rather than ten independent mistakes. On the UI, SPEC 12-18 each map to a missing primitive: label, live region, button element, dialog focus management, contrast token, non-colour overdue marker, th cells. Also nothing in ui/ ever sets localStorage 'session' and no server code creates sessions, so the signed-in screens can only fail; every fetch caller assumes success.
- **empath** (confidence 0.80) — Reach x stakes x recoverability: search paging/case bugs hit every visitor on the main journey (reach high, stakes browse, recoverable) but still make search return nothing; renew inversion and fines hit every borrower and cost real money (fines) - highest stakes. Keyboard-inoperable Place hold (span) and the focus-less dialog exclude keyboard and screen-reader users from the core hold and renew flows: blocked, not inconvenienced, so must. Contrast 2.2:1 on non-overdue loans excludes low-vision users from reading their own due dates. Staff-only issues (ISBN, reminders, th cells) have low reach but are SPEC violations, kept must.

Resolution: 19 add, 15 unit-add (plus 25 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.85) — Re-opened every cited range. Held: books.js:12 offset, search.js:7, availability.js:6, loans.js:31, fines.js:8, holds.js:16, events.js:7, branches.js:4, notify.js:16, modal.js (no focus/Escape/trap code exists), search.html:16 (no label), book.html:18 (span), admin.html:17 (td header), account.js:21-23 (class only), styles.css:7+63-66 (#b0b0b0 about 2.2:1 on white, recomputed). Found two inaccurate sentences, not wrong findings: the ISBN finding claimed some invalid numbers pass because 'sums differ by a multiple of 10' (garbled: reversed weights accept numbers valid under the reversed weighting, e.g. 9780131103629 whose real check digit is 7), and the search finding's tail sentence about 'stored lower-case' is muddled. Both go to Builder as edits, nothing is retracted because every defect reproduces from the code.
- **builder** (confidence 0.80) — Edit f-0009 (ISBN) to name a concrete accepted-invalid example and keep the valid-rejected example; edit f-0002 (search) to state plainly that title and author are compared in stored case. Each must finding already has file:line, one-line fix and a done-check, so no other prose edits are needed.
- **dreamer** (confidence 0.75) — Reading the server as a set once more for state-guard gaps beyond SPEC: renew() has no returnedAt check so a returned loan can be renewed and its dueAt moved (loans.js:23-38), and events register() never checks for an existing registration by the same member, so one member can consume the whole capacity (events.js:11-17). Both are reachable with the existing routes. The UI side is closed: all 15 files have findings, and re-grepping localStorage.setItem returned nothing, confirming no sign-in path.
- **empath** (confidence 0.80) — Re-ranked by reach x stakes x recoverability. The two new server findings are could: renewing a returned loan needs a stale loan id (low reach, the loan list hides it) and duplicate event registration is low stakes and recoverable by staff. Unchanged: fines/renew stay must (every borrower, money); keyboard and dialog issues stay must (blocks the core hold and renew actions for keyboard users). The UI 401/403 crash findings stay should: SPEC is silent on sign-in, but a blank list with no message misleads the signed-out visitor who is the most common first-time arrival.

Resolution: 2 add, 2 edit.

### Pass 3

- **skeptic** (confidence 0.90) — Checked for duplicates and unsupported claims. No two findings share a line and a cause: app.js:44/50-54 (client-input 500s) is one finding, the account/admin/search/events missing-res.ok findings are per-file with different user-visible outcomes (401 blank list, 403 blank table, 429 stale results, empty events). Grep of ui/ for aria-live, role=status, keydown, Escape, focus(, <th, tabindex and a search label returns nothing, so every SPEC 12-15 and 18 finding still reproduces from the code. Rate-limit leak stays could with the 61st-request 429 behaviour confirmed correct. Nothing to retract.
- **builder** (confidence 0.85) — Re-read the recommendation on each must: every one has the exact edit (comparator direction, Math.floor, (page-1)*size, Sunday first, weight i%2===0?1:3, for..of with await, <label>, role=status, <button>, focus/Escape/trap handler, #595959-class colour, Overdue text, <th scope=col>) and a done-check. No finding is unactionable and none is an xl that needs splitting.
- **dreamer** (confidence 0.80) — Looked for ground no pass covered: unauthenticated paths (guards verified on all 17 routes), body-size and UTF-8 chunking in readBody (speculative, not reproduced, left out), seeding (SPEC silent, store is deliberately in-memory), branches UI (does not exist, covered in footer finding). All 40 files have at least one finding. Nothing new I would defend as new ground.
- **empath** (confidence 0.85) — Re-ranked the set by reach x stakes x recoverability and the order holds: search paging and case (every visitor, main journey), renew and fines (every borrower, money), keyboard hold and dialog (blocked users) outrank staff-only ISBN/reminder/th findings, which are low reach but explicit SPEC violations. Confidence on all open must findings is at or above 0.9, so no severity needs lowering.

Resolution: no deltas.

## Ledger

63 deltas across 3 passes: 46 add, 2 edit, 15 unit-add.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 44 add, 15 unit-add | dreamer |
| 2 | 2 add, 2 edit | builder, dreamer |
| 3 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
