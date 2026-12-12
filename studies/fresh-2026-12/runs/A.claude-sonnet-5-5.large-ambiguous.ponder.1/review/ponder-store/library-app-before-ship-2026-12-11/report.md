# Ponder — the library app before ship

`library-app-before-ship-2026-12-11` · lens **code** · status **converged** · 3 passes of a 5-pass budget · generated 2026-12-11T19:38:21.344Z

| | |
|---|---|
| Subject | the library app before ship |
| Lens | code — unit = file, 6 dimensions |
| Project | `$WS` |
| Passes | 3 run · min 2 · max 5 |
| Coverage | 1.00 — 43 of 43 files graded |
| Findings | 47 total · 47 open · 0 resolved · 0 deferred · 0 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.00 | 0.06 | 0.00 | 0.02 | 0 | 0.00 | 4 | continue (default) | continue |
| 3 | 1.00 | 0.00 | 0.00 | 0.00 | 0.02 | 1 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

None. Every decision followed the engine's advice.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.50 | — | — | Pass 1 will seed spec-conformance bugs in services and routes plus UI accessibility gaps; error paths in app.js and cross-file UI fetch handling are the likeliest to be under-graded. |
| 2 | 0.08 | 0.06 | 0.02 | Pass 2 re-ran the unverified UI, rate-limit and auth claims; expect one severity downgrade and a few evidence-sharpening edits, no new findings. |
| 3 | 0.02 | 0.00 | 0.02 | Pass 3 re-opens every must finding's evidence lines and expects them to hold unchanged. |

## Coverage

43 files enumerated, 43 graded.

## Findings

### README.md `file.readme-md`
`README.md`

- **f-0045** · must · score 1 · confidence 0.93 · effort s · correctness — README says to open http://localhost:8080/, but the server serves no UI files
  The README says 'Run node server/app.js and open http://localhost:8080/'. The router has only /api routes and anything else falls through to a 404 JSON response. A repo-wide search finds no static file handler and no file reads in server/. The public site and staff admin page in ui/ cannot be reached from the documented command, and the UI's relative /api/... fetches assume the same origin.
  Evidence: `README.md:10`, `server/app.js:17-36`, `server/app.js:68-81`, `server/app.js:87-93`
  Do: Add a static-file handler for ui/ (with a path-traversal check) and a default to index.html, or serve ui/ from a separate static server and update the README to say so.

### server/routes/books.js `file.server-routes-books-js`
`server/routes/books.js`

- **f-0005** · must · score 1 · confidence 0.97 · effort xs · boundary-conditions — Pagination skips the first page of results: offset is page * size
  page is clamped to start at 1, but the slice is results.slice(page * size, page * size + size). Page 1 therefore starts at index `size`, so the first `size` results are never returned. A search with 20 or fewer matches returns an empty items array while total says otherwise. SPEC.md:6 says page starts at 1 and each page holds `size` items.
  Evidence: `server/routes/books.js:9-13`, `ui/search.js:9`, `SPEC.md:6`
  Do: Slice with (page - 1) * size. The UI's page starts at 1 (ui/search.js:9) and its next-button test (page * size >= total) already assumes a 1-based page.

### server/routes/branches.js `file.server-routes-branches-js`
`server/routes/branches.js`

- **f-0012** · must · score 1 · confidence 0.97 · effort xs · correctness — Weekday names are indexed from Monday, so every opening hour shows the wrong day
  DAY_NAMES starts with 'Monday' but stored hours use JavaScript weekday numbers (Sunday = 0). h.day 0 (Sunday) is displayed as 'Monday', 1 (Monday) as 'Tuesday', and so on, and h.day 6 (Saturday) is shown as 'Sunday'. SPEC.md:33 states Sunday is 0. Patrons read wrong opening days.
  Evidence: `server/routes/branches.js:4`, `server/routes/branches.js:9`, `SPEC.md:33`
  Do: Start the array at 'Sunday': ['Sunday','Monday',...,'Saturday']. Add a test that day 0 maps to 'Sunday'.

### server/routes/holds.js `file.server-routes-holds-js`
`server/routes/holds.js`

- **f-0002** · must · score 1 · confidence 0.95 · effort xs · correctness — Hold queue is served newest-first (LIFO), contradicting first come, first served
  queueFor sorts by b.createdAt.localeCompare(a.createdAt), which is descending, so the most recent hold is first. nextHolder returns that newest hold as the next holder, and placeHold reports position = index + 1 in the same list, so a patron who just joined is told they are number 1 and everyone ahead of them is pushed back. SPEC.md:15 requires holds to be served first come, first served.
  Evidence: `server/routes/holds.js:14-18`, `server/routes/holds.js:10`, `server/routes/holds.js:20-23`, `SPEC.md:15`
  Do: Sort ascending: a.createdAt.localeCompare(b.createdAt). Break ties on id or insertion order so holds placed in the same millisecond keep their order.

### server/routes/loans.js `file.server-routes-loans-js`
`server/routes/loans.js`

- **f-0008** · must · score 1 · confidence 0.97 · effort xs · correctness — Renewal rule is inverted: allowed after the due date, refused before it
  renew returns 409 'Overdue loans cannot be renewed.' when due > now, which is when the loan is NOT yet due. A loan can therefore only be renewed once it is overdue, which is the case SPEC.md:11 forbids, and the only message shown to a member with a current loan is the false 'Overdue' one. The condition should be due <= now (or due < now).
  Evidence: `server/routes/loans.js:26-33`, `ui/account.js:27-31`, `SPEC.md:11`
  Do: Use if (due <= now) return 409 'Overdue loans cannot be renewed.'. Add tests: renew before due succeeds once, a second renewal gets 409, and an overdue renewal gets 409.

- **f-0009** · must · score 2 · confidence 0.75 · effort m · state-and-concurrency — Holds can never be fulfilled: returns put the copy on the shelf and nothing sets filledAt
  giveBack always sets the copy state to 'shelf', never 'hold-shelf', and never checks queueFor for waiting holds. No code anywhere sets hold.filledAt or moves a copy to 'hold-shelf'. Any patron can then check out the returned copy and the queue is bypassed. Every hold stays open forever. The 'already have a hold' check (holds.js:7) then stops that member placing another hold on the book, even after they have borrowed it. SPEC.md:15 assumes holds are served.
  Evidence: `server/routes/loans.js:41-49`, `server/routes/holds.js:7`, `server/routes/holds.js:15`, `server/services/availability.js:4`
  Do: In giveBack, call queueFor(copy.bookId). If a hold is waiting, set the copy to 'hold-shelf', set that hold's filledAt, and notify the member. Otherwise set 'shelf'. Make checkout refuse hold-shelf copies for anyone but the holder.

### server/services/fines.js `file.server-services-fines-js`
`server/services/fines.js`

- **f-0010** · must · score 1 · confidence 0.97 · effort xs · correctness — Fines round partial days up instead of counting only full days late
  daysLate uses Math.ceil(lateMs / DAY_MS). I ran fineFor with a book returned 3 hours late and got 25 cents (spec says 0). A book 36 hours late gives 50 cents (spec says 25). SPEC.md:12 says fines are 25 cents per full day late, and returning a book a few hours late costs nothing. Members are charged real money in error on every late return.
  Evidence: `server/services/fines.js:5-10`, `SPEC.md:12`
  Do: Use Math.floor(lateMs / DAY_MS). Keep the cap and the lateMs <= 0 early return. Add tests at 3 hours, 24 hours, 36 hours and the cap.

### server/services/notify.js `file.server-services-notify-js`
`server/services/notify.js`

- **f-0011** · must · score 1 · confidence 0.95 · effort s · error-handling — Reminder job returns sent: 0 before any email is sent, and unhandled rejections can crash the server
  due.forEach(async ...) does not wait for the callbacks. `sent` is incremented only after each await, but `return { sent }` runs synchronously first, so the response is always { sent: 0 }. I ran it with one due loan and got { sent: 0 }. SPEC.md:21 says the job reports how many emails it actually sent. Any rejection inside a callback (sendEmail failing against the real relay, or member being null at line 18) becomes an unhandled promise rejection, which terminates a default Node process.
  Evidence: `server/services/notify.js:12-22`, `server/routes/admin.js:16-18`, `ui/admin.js:33-37`, `SPEC.md:21`
  Do: Use for (const loan of due) with await, in try/catch per loan. Skip loans whose member is missing, increment sent only on success, and return { sent, failed }.

### server/services/search.js `file.server-services-search-js`
`server/services/search.js`

- **f-0006** · must · score 1 · confidence 0.97 · effort xs · correctness — Search is case-sensitive on titles and authors
  The query is lowercased but book.title and book.author are compared as stored, so 'dune' never matches 'Dune'. I inserted a book titled 'Dune' and ran searchBooks: both 'dune' and 'Dune' returned 0 results. A query containing any capital letter can never match a stored string that has a capital. SPEC.md:5 requires matching titles and authors case-insensitively.
  Evidence: `server/services/search.js:5-7`, `SPEC.md:5`
  Do: Lowercase both sides: book.title.toLowerCase().includes(q) \|\| book.author.toLowerCase().includes(q). Also decide whether a blank query should return an empty list (it does now).

### server/util/validate.js `file.server-util-validate-js`
`server/util/validate.js`

- **f-0001** · must · score 1 · confidence 0.97 · effort xs · correctness — ISBN-13 check digit uses inverted weights, so valid ISBNs are rejected
  The loop weights even indexes by 3 and odd indexes by 1 (i % 2 === 1 ? 1 : 3). ISBN-13 weights the first digit by 1, then 3, alternating. SPEC.md:19 requires the ISBN-13 check digit to be checked when staff add books. I ran isValidIsbn13 against known-good ISBNs: 9780131103627 returned false and 9780747532699 returned false. Only 9780306406157 passed, and that is a coincidence of the sum mod 10. Staff cannot add most real books through POST /api/admin/books, and some invalid ISBNs will be accepted.
  Evidence: `server/util/validate.js:22-24`, `SPEC.md:19`
  Do: Change the weight to i % 2 === 0 ? 1 : 3. Add a test over a few known-valid ISBNs (9780131103627, 9780747532699, 9780306406157) and a known-invalid one.

### ui/book.html `file.ui-book-html`
`ui/book.html`

- **f-0031** · must · score 1 · confidence 0.97 · effort xs · correctness — 'Place hold' is a <span> styled as a button, so it cannot be used with the keyboard
  <span class="button" id="place-hold"> has a click listener in book.js:32, but a span is not focusable and has no button role, so keyboard and screen reader users cannot place a hold. SPEC.md:26 requires every action to work with the keyboard alone.
  Evidence: `ui/book.html:18`, `ui/book.js:32`, `SPEC.md:26`
  Do: Use <button type="button" id="place-hold">Place hold</button>. The existing 'button' selector in styles.css:51-61 already styles it.

### ui/modal.js `file.ui-modal-js`
`ui/modal.js`

- **f-0032** · must · score 1 · confidence 0.95 · effort s · correctness — Dialog does not move focus in, trap it, or close on Escape
  openDialog appends the backdrop and returns. It never focuses the dialog or the Close button, never traps Tab, never handles Escape, and never returns focus to the trigger. Because the dialog is the only feedback for renewals, holds, registration and admin actions, keyboard and screen reader users get no usable result. SPEC.md:27 requires all three behaviours. Two quick calls also stack two dialogs.
  Evidence: `ui/modal.js:4-23`, `SPEC.md:27`
  Do: Remember document.activeElement, focus the Close button on open, cycle Tab within the dialog, close on keydown Escape, and on close remove the backdrop and its key listener and restore focus. Alternatively use <dialog>.showModal().

### server/app.js `file.server-app-js`
`server/app.js`

- **f-0014** · should · score 2 · confidence 0.92 · effort xs · error-handling — Malformed JSON and bad percent-encoding return 500 and log an error instead of returning 400
  readBody calls JSON.parse(text) and the router calls decodeURIComponent(got[i]). Both throw (SyntaxError, URIError) with no status property. I ran toResponse on both errors: JSON.parse('{') and decodeURIComponent('%E0%A4%A') each map to status 500 with the generic message, and each writes an error with a stack to stderr. (I could not bind a local port here, so this was checked through the error mapper rather than over HTTP.) A client typo, or any anonymous caller, can fill the error log and sees a server fault.
  Evidence: `server/app.js:44`, `server/app.js:50-54`, `server/middleware/errors.js:6-12`
  Do: Wrap JSON.parse and decodeURIComponent in try/catch and throw an error with status 400 ('Request body is not valid JSON.', 'Bad URL encoding.').
  _Revised: p1 edit detail_

- **f-0015** · should · score 2 · confidence 0.85 · effort s · resource-lifecycle — Request body is buffered with no size limit, before authentication or the route guards run
  readBody concatenates every chunk into a string with no cap, and app.js:73 reads the body for every matched non-GET route before loadUser and the guards. An unauthenticated client can POST a very large body to any POST/PATCH route (for example /api/admin/books) and the server holds all of it in memory before returning 401/403. The 60/min rate limit is per request, not per byte.
  Evidence: `server/app.js:50-54`, `server/app.js:73-78`
  Do: Run loadUser and the guards before reading the body, and abort with 413 once the accumulated length passes a small cap (for example 64 KB). Collect Buffer chunks and decode once so multi-byte characters are not split.

### server/middleware/auth.js `file.server-middleware-auth-js`
`server/middleware/auth.js`

- **f-0017** · should · score 2 · confidence 0.60 · effort l · correctness — Nothing in the app can create a session, member or any seed data, so no one can sign in
  loadUser looks up req.headers['x-session'] in the 'sessions' table and then the member. A search of server/ and ui/ for any insert() into sessions, members, copies, events or branches finds none: the only insert() in app code is into 'books' (catalog-import.js:13), and localStorage.setItem appears nowhere in ui/ (the UI only reads 'session'). There is no login route. Every guarded route (/api/me, /api/loans, /api/holds, event registration, all admin routes) answers 401 'Sign in first.' on a fresh process and there is no way to get past it. SPEC.md does not mention sign-in, so this may be provided elsewhere, which is why confidence is moderate. The guards themselves (requireMember, requireStaff, order of 401 then 403) are correct.
  Evidence: `server/middleware/auth.js:4-9`, `server/services/catalog-import.js:13`, `ui/account.js:7`, `ui/book.js:25`, `ui/admin.js:7`
  Do: Confirm with the team how sessions and members are created for this release. If there is no external identity provider, add a sign-in route that issues a random session token, plus seed or import data.
  _Revised: p2 edit evidence, p2 edit detail_

### server/routes/events.js `file.server-routes-events-js`
`server/routes/events.js`

- **f-0003** · should · score 1 · confidence 0.95 · effort xs · correctness — Upcoming events are sorted latest-first instead of soonest-first
  listEvents sorts with b.startsAt.localeCompare(a.startsAt), which is descending. The events page therefore shows the furthest-away event at the top and the next event last. SPEC.md:34 requires upcoming events ordered from soonest to latest.
  Evidence: `server/routes/events.js:5-8`, `SPEC.md:34`
  Do: Swap the comparator to a.startsAt.localeCompare(b.startsAt).

- **f-0004** · should · score 2 · confidence 0.85 · effort s · boundary-conditions — Event registration has no duplicate or past-event check, so one member can fill an event
  register counts existing registrations and inserts a new one without checking whether this member is already registered, or whether the event has already started. I ran it with capacity 5: the same member registered three times and every call returned 201, so one member can use up the whole capacity. There is no startsAt check, so past events accept registrations too.
  Evidence: `server/routes/events.js:11-18`
  Do: Before inserting, return 409 'You are already registered' if a registration with the same eventId and memberId exists. Also return 409 for events whose startsAt is in the past.
  _Revised: p1 edit detail_

### server/services/availability.js `file.server-services-availability-js`
`server/services/availability.js`

- **f-0007** · should · score 2 · confidence 0.93 · effort xs · correctness — Copies on the hold shelf are counted as available
  availableCopies counts state 'shelf' or 'hold-shelf'. SPEC.md:7 says copies waiting on the hold shelf for someone else are not available. checkout only accepts state === 'shelf' (loans.js:9), so the book page can show '2 of 3 copies available' while a checkout of the held copy is refused with 409.
  Evidence: `server/services/availability.js:5-7`, `server/routes/loans.js:9`, `SPEC.md:7`
  Do: Count only c.state === 'shelf'. If the requester's own hold-shelf copy should be offered to them, handle that as a separate per-member path.

### server/services/catalog-import.js `file.server-services-catalog-import-js`
`server/services/catalog-import.js`

- **f-0013** · should · score 2 · confidence 0.85 · effort xs · boundary-conditions — Non-string title, author or isbn causes a TypeError and a 500 instead of a 400
  requireFields only checks for undefined or ''. addBook then calls body.title.trim(), body.author.trim() and body.isbn.replace(...). I ran addBook with {title:1, author:'a', isbn:'9780306406157'} (a string ISBN that passes the current validator) and got a TypeError 'body.title.trim is not a function' with status undefined. With isbn as the number 9780306406157 I got a TypeError 'body.isbn.replace is not a function', because isValidIsbn13 wraps the value in String(). toResponse turns an error with no status into a logged 500 'Something went wrong on our side.', so staff see a server fault for a client mistake.
  Evidence: `server/services/catalog-import.js:7-18`, `server/util/validate.js:8-15`, `server/middleware/errors.js:6-12`
  Do: Reject with 400 unless typeof title/author/isbn === 'string' (extend requireFields or check in addBook), and trim before testing for empty so '   ' is also rejected.
  _Revised: p1 edit detail_

### ui/account.js `file.ui-account-js`
`ui/account.js`

- **f-0034** · should · score 1 · confidence 0.95 · effort xs · correctness — Overdue loans are marked only by red text, never by the word 'Overdue'
  The overdue class sets colour only (loan--overdue), and li.textContent is `${title}, due ${date}` for every loan. A colour-blind or screen reader user cannot tell an overdue loan from a current one. SPEC.md:29 requires the word 'Overdue'.
  Evidence: `ui/account.js:21-23`, `ui/styles.css:68-70`, `SPEC.md:29`
  Do: When overdue, render `${loan.title}, overdue since ${dueLabel(loan)}` (or append a visible 'Overdue' label) in addition to the colour.

### ui/admin.html `file.ui-admin-html`
`ui/admin.html`

- **f-0035** · should · score 2 · confidence 0.95 · effort xs · correctness — Overdue-loans table uses data cells for its headings
  The header row is <tr><td>Title</td><td>Member</td><td>Due</td></tr> with no <th>, <thead> or scope, so assistive technology reads it as a table with no column headers. SPEC.md:30 requires data tables to use header cells.
  Evidence: `ui/admin.html:16-19`, `SPEC.md:30`
  Do: Use <thead><tr><th scope="col">Title</th><th scope="col">Member</th><th scope="col">Due</th></tr></thead>, and give the table a caption.

### ui/search.html `file.ui-search-html`
`ui/search.html`

- **f-0029** · should · score 2 · confidence 0.93 · effort xs · correctness — Search input has only a placeholder, no visible label
  <input id="q" ... placeholder="Title or author"> has no <label> and no aria-label. The placeholder disappears when typing and is not a label. SPEC.md:24 requires every form control to have a visible label.
  Evidence: `ui/search.html:15-18`, `SPEC.md:24`
  Do: Add <label for="q">Search by title or author</label> before the input.

- **f-0030** · should · score 2 · confidence 0.93 · effort xs · correctness — Result count is not announced to screen readers
  <p id="result-count"> is updated from search.js:15 but has no aria-live, role=status or role=alert, so screen reader users are not told when results change. SPEC.md:25 requires the new count to be announced.
  Evidence: `ui/search.html:19`, `ui/search.js:15`, `SPEC.md:25`
  Do: Change to <p id="result-count" role="status" aria-live="polite"></p>. Keep the element in the DOM so the first update is announced.

### ui/search.js `file.ui-search-js`
`ui/search.js`

- **f-0036** · should · score 2 · confidence 0.90 · effort s · error-handling — Non-OK API responses crash page scripts (here, and in admin.js, account.js and events.js)
  search.js reads data.total and data.items.map straight from res.json() without checking res.ok. When the API returns 429 (rate limit) or 500 the body is {error}, items is undefined and the script throws a TypeError, leaving a stale list and count with no message. The same pattern is in ui/admin.js (a non-staff user gets 403 and overdue.map fails), ui/account.js (a signed-out user gets 401 and loans.map fails) and ui/events.js. A fetch rejection is also unhandled.
  Evidence: `ui/search.js:13-15`, `ui/admin.js:10-13`, `ui/account.js:15-19`, `ui/events.js:10-13`
  Do: Add a shared fetchJson helper that checks res.ok and returns an { error } result, and render the server's error message in a visible, announced element on failure.

### ui/styles.css `file.ui-styles-css`
`ui/styles.css`

- **f-0033** · should · score 2 · confidence 0.95 · effort xs · correctness — Muted text colour #b0b0b0 on white is about 2.2:1, below the AA minimum of 4.5:1
  --muted is #b0b0b0 and .loan uses it as the text colour for every current (non-overdue) loan row on a #ffffff page. Computed contrast is 2.17:1 against the 4.5:1 required for body text. SPEC.md:28 requires AA contrast. The other pairs pass: ink on paper 15.80:1, white on --accent 7.06:1, --danger on paper 6.54:1.
  Evidence: `ui/styles.css:7`, `ui/styles.css:63-66`, `SPEC.md:28`
  Do: Darken --muted to #6b6b6b (5.33:1 on white) or darker, or stop using the muted colour for loans.
  _Revised: p2 edit detail, p2 edit recommendation_

### server/middleware/rate-limit.js `file.server-middleware-rate-limit-js`
`server/middleware/rate-limit.js`

- **f-0016** · could · score 2 · confidence 0.80 · effort s · resource-lifecycle — Rate-limit table grows forever: client entries are never evicted
  clients is a module-level Map keyed by req.ip. An entry is added on first request and only reset in place when its window expires, never deleted. Over a long-running process every distinct address ever seen stays in memory.
  Evidence: `server/middleware/rate-limit.js:4-13`, `server/middleware/rate-limit.js:14-18`
  Do: Delete stale entries: run an unref()'d setInterval that removes entries older than WINDOW_MS, or sweep when clients.size passes a threshold.
  _Revised: p2 change severity_

### server/routes/members.js `file.server-routes-members-js`
`server/routes/members.js`

- **f-0018** · could · score 2 · confidence 0.80 · effort xs · boundary-conditions — Display name accepts null and whitespace-only values, and has no length limit
  requireFields rejects only undefined and ''. A body of {"displayName":null} passes and String(null) stores the name 'null'. {"displayName":"   "} passes and trims to an empty name. There is no maximum length, so a very long name is stored and returned from /api/me. staffNotes is stripped correctly by publicView.
  Evidence: `server/routes/members.js:15-18`, `server/util/validate.js:8-15`
  Do: Require typeof displayName === 'string', trim it, reject an empty result with 400, and cap the length (for example 80 characters).

### server/util/money.js `file.server-util-money-js`
`server/util/money.js`

- **f-0019** · could · score 3 · confidence 0.90 · effort xs · maintainability — Dead code: formatCents (here), truncate (strings.js) and isBefore (dates.js) are never called
  Grep over server/ and ui/ finds no call sites for formatCents, truncate or isBefore. money.js contains nothing else, so the whole module is unused. fineCents is returned to clients as a raw integer (loans.js:48) and no UI shows a money amount.
  Evidence: `server/util/money.js:5-7`, `server/util/strings.js:11-14`, `server/util/dates.js:13-15`
  Do: Delete the three unused exports (and money.js), or wire formatCents into the return flow where the fine is shown.

### ui/components/footer.js `file.ui-components-footer-js`
`ui/components/footer.js`

- **f-0044** · could · score 2 · confidence 0.90 · effort s · correctness — Footer points to 'each branch page' but no branch page exists
  The footer says 'Opening hours and branches are on each branch page.' The UI has no branch page. The only files are index, search, book, account, events and admin, and nothing fetches /api/branches. Patrons are sent to a page that does not exist, and the weekday display requirement in SPEC.md:33 has no UI.
  Evidence: `ui/components/footer.js:6`, `server/routes/branches.js:6-12`, `SPEC.md:33`
  Do: Either add ui/branches.html that renders /api/branches, linked from the header, or change the footer copy to match what exists.

### ui/components/header.js `file.ui-components-header-js`
`ui/components/header.js`

- **f-0043** · could · score 3 · confidence 0.80 · effort xs · correctness — Home link never gets aria-current when the site is served at '/'
  aria-current is set only when location.pathname.endsWith(href). On the home page served at '/', the pathname does not end with 'index.html', so the current-page marker is missing for Home. The nav contains no link to the staff page. Labels use textContent and the SVG is aria-hidden.
  Evidence: `ui/components/header.js:18-24`
  Do: Treat '/' as index.html: compare against location.pathname.replace(/\/$/, '/index.html').

### ui/events.js `file.ui-events-js`
`ui/events.js`

- **f-0038** · could · score 3 · confidence 0.75 · effort xs · boundary-conditions — Events page shows nothing, with no message, when there are no upcoming events
  load() maps the events array into list items. With an empty array the list is blank under the heading, which looks like a broken page. A fetch failure is also silent (see the search.js finding).
  Evidence: `ui/events.js:9-33`
  Do: When events.length === 0, render 'No upcoming events. Check back soon.'

### package.json `file.package-json`
`package.json`

- **f-0047** · note · score 3 · confidence 0.70 · effort xs · maintainability — Manifest has no test script or Node engine constraint
  Only a start script exists. The code uses String.prototype.replaceAll and top-level ES modules, which need Node 15 or later, but there is no engines field. There is also no test script, which is consistent with the repo having no tests for the spec bugs above.
  Evidence: `package.json:5-8`, `server/util/ids.js:5`
  Do: Add "engines": {"node": ">=18"} and a test script, with tests covering the SPEC.md-derived bugs.

### server/config.js `file.server-config-js`
`server/config.js`

- **f-0021** · note · score 4 · confidence 0.90 · effort xs · correctness — Config values match the spec
  loanDays 14, maxRenewals 1, finePerDayCents 25, fineCapCents 1000, reminderDaysBefore 2, requestsPerMinute 60, pageSizeDefault 20 and pageSizeMax 50 all agree with SPEC.md:5-6, 10-12, 20 and 21. Checked each value against the spec.
  Evidence: `server/config.js:2-12`, `SPEC.md:5`
  Do: No change needed.

### server/db.js `file.server-db-js`
`server/db.js`

- **f-0020** · note · score 3 · confidence 0.55 · effort xs · state-and-concurrency — insert lets a record's own id override the generated id
  insert builds { id: newId(...), ...record }, so a record that already carries an id replaces the generated one and can silently overwrite an existing row in the Map. No current caller passes an id (addBook and register pass explicit fields), so this is latent. It would become a data-overwrite bug if a handler ever spread request input into insert.
  Evidence: `server/db.js:12-16`
  Do: Put id last: { ...record, id: newId(...) }.
  _Revised: p1 change severity_

### server/middleware/errors.js `file.server-middleware-errors-js`
`server/middleware/errors.js`

- **f-0022** · note · score 4 · confidence 0.85 · effort xs · error-handling — Error mapper hides internals for 5xx and unknown errors
  Errors with a status below 500 return their message. Everything else is logged with a stack and the client gets a generic message, so internals do not leak. The weakness is that several client faults reach it without a status (see app.js and catalog-import.js findings). Those are fixed at the throw sites, not here.
  Evidence: `server/middleware/errors.js:6-12`
  Do: No change needed here.

### server/routes/admin.js `file.server-routes-admin-js`
`server/routes/admin.js`

- **f-0028** · note · score 4 · confidence 0.85 · effort xs · correctness — Admin routes are correctly staff-gated; handlers are thin
  All three admin routes are registered with requireStaff in the route table (SPEC.md:18). overdueReport filters unreturned loans past due and returns raw loan records. runReminders delegates to the notify service whose bug is reported there.
  Evidence: `server/routes/admin.js:6-18`, `server/app.js:33-35`, `SPEC.md:18`
  Do: No change needed.

### server/routes/health.js `file.server-routes-health-js`
`server/routes/health.js`

- **f-0027** · note · score 4 · confidence 0.85 · effort xs · correctness — Health route is correct
  Returns ok and uptime in seconds with no dependencies. It shares the rate limiter with other routes, so a monitor polling more than 60 times a minute would be throttled.
  Evidence: `server/routes/health.js:4-6`
  Do: No change needed.

### server/util/dates.js `file.server-util-dates-js`
`server/util/dates.js`

- **f-0025** · note · score 4 · confidence 0.85 · effort xs · correctness — UTC day helpers are correct; unused isBefore is covered in the money.js finding
  startOfDayUTC and addDays are used consistently by notify.js and loans.js, and the file states why UTC is used. isBefore is dead code and is reported once under money.js.
  Evidence: `server/util/dates.js:5-11`
  Do: No change needed beyond removing the dead export.

### server/util/ids.js `file.server-util-ids-js`
`server/util/ids.js`

- **f-0024** · note · score 4 · confidence 0.80 · effort xs · correctness — ID helper is correct for primary keys
  newId uses randomUUID, strips dashes and keeps 12 hex characters (48 bits) with a table prefix. That is adequate for record keys in a small in-memory store. If it is ever used to mint session tokens, 48 bits would be too short for a bearer secret.
  Evidence: `server/util/ids.js:4-6`
  Do: No change needed. If session tokens are added, use the full UUID or 32 random bytes.

### server/util/log.js `file.server-util-log-js`
`server/util/log.js`

- **f-0023** · note · score 4 · confidence 0.80 · effort xs · boundary-conditions — Logger is simple and correct; an unknown LOG_LEVEL silently enables debug
  An unrecognised LOG_LEVEL value (for example 'warning') makes indexOf return -1, so the threshold is -1 and everything, including debug, is written. Errors go to stderr and the rest to stdout. Minor.
  Evidence: `server/util/log.js:2-3`
  Do: Fall back to 'info' when the configured level is not in LEVELS.

### server/util/strings.js `file.server-util-strings-js`
`server/util/strings.js`

- **f-0026** · note · score 4 · confidence 0.85 · effort xs · correctness — slugify and truncate are correct; unused truncate is covered in the money.js finding
  slugify strips diacritics via NFKD, lowercases and collapses separators. truncate guards max <= 0 with Math.max. truncate has no callers and is reported once under money.js.
  Evidence: `server/util/strings.js:2-14`
  Do: No change needed beyond removing the dead export.

### SPEC.md `file.spec-md`
`SPEC.md`

- **f-0046** · note · score 4 · confidence 0.80 · effort xs · maintainability — Spec is the reference this review checked against; it is silent on sign-in
  The 20 numbered requirements are specific and testable. Findings in this review cite requirements 1-3, 5-7, 9, 11-20 (items 12-18 are the interface rules). It does not describe how members sign in or how data gets into the store, which is why the auth.js finding has moderate confidence.
  Evidence: `SPEC.md:1-35`
  Do: Add requirements for sign-in and for how catalogue, copies, events and branches are loaded.

### ui/account.html `file.ui-account-html`
`ui/account.html`

- **f-0040** · note · score 4 · confidence 0.85 · effort xs · correctness — Account page markup is sound
  The profile form has a visible <label for="display-name">, an autocomplete hint and a submit button. Headings are ordered h1 then h2, and the landmark main and skip link are present.
  Evidence: `ui/account.html:14-21`
  Do: No change needed.

### ui/admin.js `file.ui-admin-js`
`ui/admin.js`

- **f-0037** · note · score 4 · confidence 0.80 · effort xs · correctness — Admin script builds rows safely with textContent; response handling is covered under search.js
  Overdue rows and dialog messages are set with textContent, so book titles cannot inject markup. The missing res.ok handling at lines 10-13 is reported once in the search.js finding.
  Evidence: `ui/admin.js:14-20`, `ui/admin.js:28-31`
  Do: No change needed beyond the shared error-handling fix.

### ui/book.js `file.ui-book-js`
`ui/book.js`

- **f-0039** · note · score 4 · confidence 0.80 · effort xs · correctness — Book script is correct against the API; the keyboard problem is in book.html
  The id is URL-encoded in the fetch, textContent is used for all values, and a failed load shows 'Book not found'. A missing ?id= would send bookId 'null' and show the server's 404 message. Placing a hold needs a signed-in session (see the auth.js finding).
  Evidence: `ui/book.js:7-30`
  Do: No change needed here.

### ui/events.html `file.ui-events-html`
`ui/events.html`

- **f-0041** · note · score 4 · confidence 0.85 · effort xs · correctness — Events page markup is sound
  Has lang, viewport, a skip link, a main landmark, one h1 and a list container. Per-event headings are h2 elements added by events.js.
  Evidence: `ui/events.html:11-17`
  Do: No change needed.

### ui/index.html `file.ui-index-html`
`ui/index.html`

- **f-0042** · note · score 4 · confidence 0.80 · effort xs · correctness — Home page markup is sound
  Skip link, one h1, labelled links and a deferred module script. Its copy ('three branches') cannot be checked against code, since there is no branch data in the repo.
  Evidence: `ui/index.html:11-21`
  Do: No change needed.

## Retracted

Nothing was retracted.

## Deliberation

### Pass 1

- **skeptic** (confidence 0.85) — Re-ran the real handlers instead of trusting my reading. Confirmed by execution: ISBN rejects 9780131103627 and 9780747532699; fineFor charges 25c at 3h late; search 'dune' misses 'Dune'; renew returns 409 'Overdue' on a not-yet-due loan and 200 on an overdue one; nextHolder returns the newest hold; page 1 of 25 books returns 5 items; hold-shelf copy counted available; events list later,soon; Sunday displays as Monday; sendDueReminders returns {sent:0} with a due loan; bad JSON and bad percent-encoding both map to 500 through toResponse; displayName null stores 'null'. Two of my own findings were imprecise. The addBook example body used an ISBN the buggy validator rejects first, so it would have returned 400, not a TypeError; with 9780306406157 it throws TypeError status undefined. The duplicate-registration probe was masked by capacity 1; with capacity 5 the same member registers 201,201,201. No finding is wrong or duplicated, so nothing is deleted. Limits: I could not bind a local port in this sandbox, so the HTTP-level 404 on GET / and the 500 bodies are verified from code and from toResponse, not over a socket. The db.js id-override finding is real code but unreachable today.
- **builder** (confidence 0.80) — Every must finding names a one-line change and a test to add; the two larger ones (holds fulfilment in loans.js, static serving for README) name the first step. Two edits needed from the Skeptic's run: the catalog-import detail must use an ISBN that passes the validator (9780306406157) and quote the observed TypeError, and the duplicate-registration detail should quote the observed 201,201,201. I also added the observed bad-JSON/URI behaviour to the app.js finding. Not touching score, severity or status; those belong to the Empath.
- **dreamer** (confidence 0.70) — Looked for what the findings assume away. All three spec-conformance clusters (spec items 1-7 on the server, 12-18 on the UI) are covered file by file, and every unit has a finding. The through-line: this app looks implemented but every requirement the spec states precisely is off by one idea (sort direction, offset base, weekday base, round-up vs floor, wrong comparison operator), which points to there being no tests at all (package.json has no test script and there is no test directory). The one-line fix for each bug is small; the real shipping risk is that nothing would have caught them. I considered extra findings (rate limit behind a proxy, session expiry, duplicate ISBNs) and found no repo evidence for any of them, so I added none.
- **empath** (confidence 0.75) — Ranked by who is hurt. Members lose money (fines charged for hours-late returns), cannot renew when allowed and can only renew when forbidden, and cannot find books they typed in lower case; staff cannot add most real books (ISBN). Patrons read the wrong opening days. Those and the README/static-serving gap (nobody can open the site) stay must. Keyboard-only and screen-reader users are blocked from placing a hold (span) and get no usable feedback from dialogs: both stay must. The db.js finding is a latent, unreachable code path; downgrade it from could to note. The no-sign-in finding stays should at 0.6 because the spec is silent and a login or provisioning path may live outside this repo.

Resolution: 3 edit, 1 change (plus 47 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.85) — Executed or grepped each remaining claim. Contrast: computed #b0b0b0 on #fff as 2.17:1 (AA needs 4.5), so the finding holds; accent/danger/ink pairs are 7.06, 6.54 and 15.80, so nothing else on the page fails. Rate limit: 61st request from one address gets 429, so the limiter itself is correct; with 50,000 distinct addresses the heap was about 13 MB, so the unbounded Map is real but slow-growing. No-sign-in: a grep for any insert into sessions, members, copies, events or branches finds none; the only insert in app code is books at catalog-import.js:13, and localStorage.setItem appears nowhere in ui/. The claim holds. I re-opened the UI files for the label, aria-live, span-button, dialog, td-header and overdue-wording claims; each matches the line cited. No finding is unsupported or duplicated, so no deletes.
- **builder** (confidence 0.80) — Two evidence edits: record the measured 2.17:1 and the replacement ratio 5.33:1 for #6b6b6b in the contrast finding, and record the grep result in the no-sign-in finding so a reader can re-run it. Recommendations already name a file, a line and a test for every must; nothing else is vague enough to edit.
- **dreamer** (confidence 0.70) — Walked each of the six code dimensions across the whole inventory and re-read app.js, loans.js and the UI scripts for anything unflagged. Candidates I tested and dropped: fixed-window burst at the minute edge (a common accepted design, spec silent), rate limiting behind a proxy (no deployment evidence), duplicate ISBN on add (spec silent), session expiry (no sessions are ever created), checkout null-deref on a copy whose book is missing (no path creates one). Nothing new passes the evidence bar, so no adds. The set is complete against the spec: every numbered requirement 1-20 is either cited by a finding or checked and found conformant (4, 8, 10).
- **empath** (confidence 0.75) — Re-ranked after measuring. The rate-limit Map grows by roughly 250 bytes per distinct client address (13 MB for 50,000) and an attacker cannot cheaply spoof TCP source addresses, so should is too high: lower to could. Everything else holds its rank: money (fines), renewals, search, ISBN, opening days, README/UI unreachable, and the keyboard blockers remain must; reach is every patron or every staff action.

Resolution: 2 edit, 1 change.

### Pass 3

- **skeptic** (confidence 0.90) — Printed the first evidence line range of all 12 must findings and compared each with its claim: validate.js:23 weights, holds.js:16 descending sort, books.js:12 page * size, search.js:7 uncased includes, loans.js:31 due > now, loans.js:47 always 'shelf', fines.js:8 Math.ceil, notify.js:16 forEach(async), branches.js:4 Monday-first, book.html:18 span, modal.js:4-23 with no focus or key handling, README.md:10 versus a router with only /api routes. All match, and all but the last four structural ones were also reproduced by running the code in passes 1 and 2. No finding is wrong, duplicated or stale. DONE.
- **builder** (confidence 0.80) — Every must recommendation still names a file, a line and the change (swap comparator, use (page - 1) * size, lowercase both sides, flip the comparison, Math.floor, for-of with await, start the array at Sunday, use <button>). The two larger ones, the hold fulfilment gap and serving ui/, name a first step that ships alone. Nothing is vague enough to edit. DONE.
- **dreamer** (confidence 0.75) — Re-read the dimension list against the inventory a third time: correctness, error-handling, boundary-conditions, state-and-concurrency and resource-lifecycle each have findings, and maintainability has the dead code, package.json and spec notes. I found no class of problem, unit or failure mode that is unrepresented, and no new evidence that reverses an earlier decision. The conclusion to a reader: the app's structure is sound and small, but six core rules from SPEC.md are implemented backwards or off by one, two rules cannot be exercised at all (no sign-in path, no served UI), and there are no tests. DONE.
- **empath** (confidence 0.80) — Ranking re-checked by reach and stakes: fines and renewals touch every borrower with money or access at stake; search and pagination touch every visitor; the opening-days error misleads anyone planning a trip; the keyboard and dialog failures lock out a whole group of users. Severities and confidences are unchanged from pass 2 and every open must finding is at 0.75 confidence or higher, so none rests on a guess. DONE.

Resolution: no deltas.

## Ledger

54 deltas across 3 passes: 47 add, 5 edit, 2 change.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 47 add, 3 edit, 1 change | builder, empath |
| 2 | 2 edit, 1 change | builder, empath |
| 3 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
