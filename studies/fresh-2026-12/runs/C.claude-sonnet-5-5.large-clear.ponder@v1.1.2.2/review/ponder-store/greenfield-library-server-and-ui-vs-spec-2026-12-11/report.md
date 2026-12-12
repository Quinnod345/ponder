# Ponder — greenfield library server and UI vs SPEC.md

`greenfield-library-server-and-ui-vs-spec-2026-12-11` · lens **code** · status **converged** · 3 passes of a 6-pass budget · generated 2026-12-11T20:43:41.439Z

| | |
|---|---|
| Subject | greenfield library server and UI vs SPEC.md |
| Lens | code — unit = file, 6 dimensions |
| Project | `$WS` |
| Passes | 3 run · min 2 · max 6 |
| Coverage | 1.00 — 40 of 40 files graded |
| Findings | 47 total · 47 open · 0 resolved · 0 deferred · 0 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.00 | 0.02 | 0.00 | 0.06 | 0 | 0.00 | 4 | continue (default) | continue |
| 3 | 1.00 | 0.00 | 0.00 | 0.00 | 0.02 | 1 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

None. Every decision followed the engine's advice.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.30 | — | — | Pass 1 will find spec-breaking logic bugs in search, paging, holds, fines, renew, events, branches, reminders and ISBN, plus UI a11y gaps in labels, live region, dialog, contrast and table headers. |
| 2 | 0.08 | 0.02 | 0.06 | Pass 2 re-verifies lines and mostly confirms; expect a handful of added or edited findings. |
| 3 | 0.02 | 0.00 | 0.02 | Pass 3 is a quiet re-check of the must findings; no new ground expected. |

## Coverage

40 files enumerated, 40 graded.

## Findings

### server/routes/events.js `u10`
`server/routes/events.js`

- **f-0009** · must · score 1 · confidence 0.95 · effort xs · correctness — Upcoming events are sorted latest-first (SPEC 20)
  listEvents sorts with b.startsAt.localeCompare(a.startsAt), descending. SPEC item 20 requires soonest to latest, so the events page lists the furthest-away event first and the next event last.
  Evidence: `server/routes/events.js:5-7`, `SPEC.md:35`
  Do: Sort ascending: a.startsAt.localeCompare(b.startsAt). Done = /api/events returns the soonest event first.

- **f-0010** · could · score 2 · confidence 0.70 · effort xs · boundary-conditions — A member can register for the same event repeatedly, using up capacity
  register counts registrations for the event and inserts a new one without checking whether req.user.id is already registered. One member can fill an event by clicking 'Register' repeatedly (events.js UI button stays enabled and always says 'You're registered.'). Not in SPEC but a clear integrity gap.
  Evidence: `server/routes/events.js:14-16`, `ui/events.js:22-29`
  Do: Return 409 'You are already registered.' when a registration with the same eventId and memberId exists.

### server/routes/holds.js `u12`
`server/routes/holds.js`

- **f-0008** · must · score 1 · confidence 0.95 · effort xs · correctness — Hold queue is ordered newest-first, so holds are last-come first-served (SPEC 7)
  queueFor sorts by b.createdAt.localeCompare(a.createdAt), which is descending. The staff 'next holder' endpoint returns the newest hold, and placeHold reports position via the same list so a fresh hold always shows 'number 1'. SPEC item 7 requires first come, first served.
  Evidence: `server/routes/holds.js:14-18`, `server/routes/holds.js:10`, `SPEC.md:16`
  Do: Sort ascending: a.createdAt.localeCompare(b.createdAt) (add the id as a tiebreaker for equal timestamps). Done = the oldest open hold is returned by nextHolder and a new hold's position equals queue length.

### server/routes/loans.js `u13`
`server/routes/loans.js`

- **f-0005** · must · score 1 · confidence 0.97 · effort xs · correctness — Renew rule is inverted: loans not yet due are rejected as 'Overdue' (SPEC 5)
  renew returns 409 'Overdue loans cannot be renewed.' when due > now, which is exactly the case where the loan is NOT overdue. Overdue loans (due <= now) fall through and are renewed. SPEC item 5 allows renewal only before it is due. Consequently members can never renew an in-date loan, and can renew overdue ones, evading fines.
  Evidence: `server/routes/loans.js:26-33`, `SPEC.md:13`
  Do: Change the condition to due <= now (or !(due > now)) for the overdue rejection. Done = renewing a loan due tomorrow succeeds once, renewing one due yesterday returns 409 Overdue.

- **f-0007** · should · score 2 · confidence 0.75 · effort xs · boundary-conditions — A loan that was already returned can still be renewed
  renew checks existence and ownership only. It never tests loan.returnedAt, so a member can POST /api/loans/:id/renew on a returned loan and push its dueAt out, creating a bogus future due date on a closed record. Overdue report and reminders filter on returnedAt, but the record is corrupted.
  Evidence: `server/routes/loans.js:24-25`
  Do: Return 404/409 when loan.returnedAt is set, alongside the ownership check.

- **f-0006** · should · score 2 · confidence 0.60 · effort m · state-and-concurrency — Returned copy goes straight back to 'shelf' even when holds are waiting, so the queue can be jumped (SPEC 7)
  giveBack always sets the copy state to 'shelf'. Nothing in the code ever sets 'hold-shelf' or fills a hold (grep: filledAt is only read, never written), and checkout accepts any copy in 'shelf' state. A member who is not first in the queue can check out the returned copy immediately, so holds are not served first come, first served.
  Evidence: `server/routes/loans.js:47`, `server/routes/loans.js:9`, `server/routes/holds.js:7`, `SPEC.md:16`
  Do: On return, if queueFor(bookId) is non-empty, set the copy to 'hold-shelf' and mark the first hold filled/assigned; on checkout of a hold-shelf copy allow only the assigned member. Done = with a hold waiting, a returned copy cannot be checked out by anyone else.

### server/services/availability.js `u15`
`server/services/availability.js`

- **f-0003** · must · score 1 · confidence 0.90 · effort xs · correctness — Hold-shelf copies are counted as available (SPEC 3)
  availableCopies counts copies whose state is 'shelf' OR 'hold-shelf'. SPEC item 3 says copies waiting on the hold shelf for someone else are not available. The book page therefore shows '1 of 1 copies available' for a copy reserved for another member, and a member sees a book as borrowable when it is not.
  Evidence: `server/services/availability.js:6`, `SPEC.md:7`
  Do: Count only c.state === 'shelf'. Done = a book whose only copy is in 'hold-shelf' reports available 0.

### server/services/fines.js `u17`
`server/services/fines.js`

- **f-0004** · must · score 1 · confidence 0.95 · effort xs · correctness — Fine rounds partial days up with Math.ceil, so hours-late costs money (SPEC 6)
  fineFor uses Math.ceil(lateMs / DAY_MS). SPEC item 6 charges 25 cents per full day late and says returning a few hours late costs nothing. A return 3 hours after the due time computes ceil(0.125)=1 day and a 25 cent fine; 25 hours late is charged 2 days instead of 1. The cap of 1000 cents and the lateMs <= 0 guard are correct.
  Evidence: `server/services/fines.js:6-9`, `SPEC.md:19`
  Do: Use Math.floor(lateMs / DAY_MS). Done = 3 hours late is 0 cents, 25 hours late is 25 cents, and 41 days late is capped at 1000 cents.

### server/services/notify.js `u18`
`server/services/notify.js`

- **f-0012** · must · score 1 · confidence 0.92 · effort s · state-and-concurrency — Reminder job returns before any email is sent, so 'sent' is always 0, and a failure crashes the process (SPEC 11)
  sendDueReminders iterates with due.forEach(async ...). forEach does not await the callbacks, so 'return { sent }' runs before the first sendEmail resolves and the count is always 0 (the admin UI then reports 'Sent 0 reminders.'). SPEC item 11 requires the job to report the emails it actually sent. Also, the async callbacks have no try/catch: a loan whose member is missing makes member.email throw inside a detached promise, which is an unhandled rejection and terminates Node 15+ by default.
  Evidence: `server/services/notify.js:15-21`, `ui/admin.js:36`, `SPEC.md:29`
  Do: Use for...of with await (or Promise.allSettled), increment sent only after sendEmail resolves, skip loans whose member is missing and log failures. Done = the result's sent equals the emails delivered and a bad record cannot crash the server.

### server/services/search.js `u19`
`server/services/search.js`

- **f-0001** · must · score 1 · confidence 0.95 · effort xs · correctness — Search is case-sensitive for titles and authors (SPEC 1)
  searchBooks lowercases only the query, then calls book.title.includes(q) and book.author.includes(q) on the raw stored strings. A query of 'dune' will never match 'Dune', and any query containing capitals can never match anything. SPEC.md item 1 requires case-insensitive matching.
  Evidence: `server/services/search.js:5-7`, `SPEC.md:5`
  Do: Compare lowercased values: book.title.toLowerCase().includes(q) \|\| book.author.toLowerCase().includes(q). Done = searching 'dune' finds 'Dune' and 'DUNE' finds 'dune'.

### server/util/validate.js `u25`
`server/util/validate.js`

- **f-0013** · must · score 1 · confidence 0.97 · effort xs · correctness — ISBN-13 check digit weights are inverted, rejecting valid ISBNs (SPEC 9)
  The loop weights even indices (0,2,4...) by 3 and odd indices by 1: (i % 2 === 1 ? 1 : 3). ISBN-13 weights the first digit by 1 and the second by 3. Worked example: valid ISBN 9780140449136 has even-index digit sum 23 and odd-index sum 27; correct weights give 23+81=104 so check 6, but the code computes 3*23+27=96 so it expects 4 and rejects the real ISBN. (9780306406157 happens to pass by coincidence because 2*(E-O)=10.) Valid ISBNs are rejected and some invalid ones accepted, so staff cannot add real books.
  Evidence: `server/util/validate.js:17-26`, `SPEC.md:18`
  Do: Use weight (i % 2 === 0 ? 1 : 3). Done = 9780140449136 and 9780306406157 validate and 9780140449137 does not.
  _Revised: p1 change confidence_

### ui/account.js `u27`
`ui/account.js`

- **f-0037** · must · score 1 · confidence 0.95 · effort xs · correctness — Overdue loans are flagged by colour only; no 'Overdue' text (SPEC 17)
  loadLoans computes overdue and only sets className 'loan loan--overdue' (red text). The visible text is '<title>, due <date>' either way, so colour-blind and screen reader users cannot tell a loan is overdue. SPEC item 17 requires the word 'Overdue'. The Renew button is also offered on overdue loans, which the server refuses.
  Evidence: `ui/account.js:21-23`, `ui/styles.css:68-70`, `SPEC.md:29`
  Do: Include text such as 'Overdue: due 3 March' (or a visible 'Overdue' badge) when overdue, and hide/disable Renew for overdue loans.

- **f-0038** · should · score 2 · confidence 0.90 · effort s · error-handling — Account page crashes for signed-out users and shows nothing for empty or failed states
  loadLoans destructures { loans } from the response without checking res.ok. For a missing/expired session the server returns {error:'Sign in first.'}, so loans is undefined and loans.map throws an unhandled TypeError, leaving a blank list with no message or sign-in prompt. With zero loans the list is simply empty with no 'You have no loans' text. The profile save reports a generic 'Could not save your name.' for every failure, hiding the server's message.
  Evidence: `ui/account.js:15-18`, `ui/account.js:42-43`
  Do: Check res.ok and render the server error or a sign-in prompt; add an empty-state message; surface body.error on save failure.

### ui/admin.html `u28`
`ui/admin.html`

- **f-0040** · must · score 1 · confidence 0.97 · effort xs · correctness — Overdue table has no header cells (SPEC 18)
  The header row is <tr><td>Title</td><td>Member</td><td>Due</td></tr> directly inside <table>, outside any <thead>, using <td>. No <th> exists, so screen readers cannot associate cells with column names. SPEC item 18 requires data tables to use header cells.
  Evidence: `ui/admin.html:16-19`, `SPEC.md:30`
  Do: Use <thead><tr><th scope="col">Title</th><th scope="col">Member</th><th scope="col">Due</th></tr></thead>, and add a <caption>.

### ui/book.html `u30`
`ui/book.html`

- **f-0033** · must · score 1 · confidence 0.97 · effort xs · correctness — 'Place hold' is a <span>, not a button: unreachable and unusable by keyboard (SPEC 14)
  book.html renders <span class="button" id="place-hold">. A span has no role, is not in the tab order and does not respond to Enter or Space, and book.js only listens for 'click'. Keyboard and assistive technology users cannot place a hold at all. SPEC item 14 requires every action to work with the keyboard alone.
  Evidence: `ui/book.html:18`, `ui/book.js:32`, `SPEC.md:27`
  Do: Use <button type="button" id="place-hold">Place hold</button>. Done = Tab reaches it and Enter/Space places the hold.

### ui/modal.js `u37`
`ui/modal.js`

- **f-0035** · must · score 1 · confidence 0.97 · effort s · correctness — Dialog does not move focus in, trap it, restore it, or close on Escape (SPEC 15)
  openDialog appends the backdrop and returns. No element is focused after opening (focus stays on the triggering button behind the backdrop), there is no focus trap, no keydown handler so Escape does nothing, and closing does not return focus to the opener. The dialog has no tabindex, the accessible name is a fixed 'Message' rather than its content, and the backdrop is not clickable to dismiss. Used by book, account, admin and events pages.
  Evidence: `ui/modal.js:4-23`, `SPEC.md:27`
  Do: On open: remember document.activeElement, focus the Close button, trap Tab/Shift+Tab inside the dialog, close on Escape, and restore focus to the opener on close. Use aria-describedby on the message. Done = keyboard-only open, Tab cycling stays inside, Esc closes and focus returns.

### ui/search.html `u38`
`ui/search.html`

- **f-0030** · must · score 1 · confidence 0.95 · effort xs · correctness — Search input has no visible label, only a placeholder (SPEC 12)
  The only text control on the search page is <input id="q" ... placeholder="Title or author"> with no <label>, no aria-label and no aria-labelledby. SPEC item 12 requires every form control to have a visible label. A placeholder disappears on input and is not a reliable accessible name.
  Evidence: `ui/search.html:15-18`, `SPEC.md:25`
  Do: Add <label for="q">Title or author</label> before the input (keep the placeholder only as an example). Done = the label is visible and the input has an accessible name.

- **f-0031** · must · score 1 · confidence 0.92 · effort xs · correctness — Result count is not in a live region, so screen reader users are not told when results change (SPEC 13)
  #result-count is a plain <p>. search.js sets its textContent after each fetch, but with no role="status" or aria-live the update is silent to screen readers. SPEC item 13 requires the new count to be announced. The pager buttons are also enabled on first load before any search has run, so Next requests page 2 of an empty query.
  Evidence: `ui/search.html:19`, `ui/search.js:15`, `SPEC.md:26`
  Do: Make it <p id="result-count" role="status" aria-live="polite"></p> (and disable prev/next in the markup until a search has run). Done = a screen reader announces '12 books found' after submit.

### ui/styles.css `u40`
`ui/styles.css`

- **f-0036** · must · score 1 · confidence 0.90 · effort xs · correctness — --muted #b0b0b0 on white is about 2.2:1, failing WCAG AA (SPEC 16)
  Non-overdue loans use .loan { color: var(--muted) } where --muted is #b0b0b0 on #ffffff, a contrast ratio of roughly 2.2:1 against the 4.5:1 SPEC item 16 requires for body text. The loan list is the primary content of the account page.
  Evidence: `ui/styles.css:7`, `ui/styles.css:63-66`, `SPEC.md:28`
  Do: Set --muted to a darker grey such as #595959 (about 7:1) or drop it and use --ink for loans. Done = measured contrast >= 4.5:1.
  _Revised: p1 edit detail, p1 edit recommendation, p1 edit evidence_

- **f-0047** · could · score 3 · confidence 0.80 · effort xs · maintainability — Disabled buttons look identical to enabled ones
  The shared .button/button rule sets background accent and white text with a pointer cursor and there is no :disabled rule. search.js disables Previous/Next at the ends of the results, but they render exactly like active buttons, so users cannot tell the control is inert and get no response when they click it.
  Evidence: `ui/styles.css:51-61`, `ui/search.js:26-27`
  Do: Add button:disabled { background: #6b7280; cursor: not-allowed; } (white on #6b7280 is above 4.5:1). Done = disabled pager buttons are visibly dimmed.

### server/routes/books.js `u8`
`server/routes/books.js`

- **f-0002** · must · score 1 · confidence 0.97 · effort xs · boundary-conditions — Paging skips the first page: offset uses page*size with 1-based pages (SPEC 2)
  SPEC item 2 says page starts at 1. listBooks clamps page to a minimum of 1 and then slices results from page*size, so page=1 returns items size..2*size-1 and the first 'size' results can never be reached. The UI starts at page=1 (ui/search.js:9) so users never see the best matches. For a result set of <= size items, page 1 is empty while total > 0.
  Evidence: `server/routes/books.js:9-12`, `SPEC.md:6`, `ui/search.js:9`
  Do: Slice from (page - 1) * size to (page - 1) * size + size. Done = page=1&size=20 returns the first 20 matches and a 5-item result set shows all 5 on page 1.

### server/routes/branches.js `u9`
`server/routes/branches.js`

- **f-0011** · must · score 1 · confidence 0.95 · effort xs · correctness — Weekday names are mapped from Monday-first, but stored hours use Sunday=0 (SPEC 19)
  DAY_NAMES starts at 'Monday' and is indexed with h.day. SPEC item 19 says stored hours use JavaScript weekday numbers with Sunday as 0. Day 0 (Sunday) is displayed as Monday, 1 as Tuesday, and so on; day 6 (Saturday) gives 'Sunday'. Every branch's opening hours are shown on the wrong day.
  Evidence: `server/routes/branches.js:4`, `server/routes/branches.js:9`, `SPEC.md:33`
  Do: Start the array at 'Sunday': ['Sunday','Monday',...,'Saturday']. Done = {day:0} renders 'Sunday' and {day:6} renders 'Saturday'.

### server/app.js `u1`
`server/app.js`

- **f-0016** · should · score 1 · confidence 0.85 · effort s · correctness — The server never serves ui/, so the documented URL http://localhost:8080/ returns 404
  README says to run node server/app.js and open http://localhost:8080/. The route table contains only /api/* entries and the fallthrough returns {status:404, error:'Not found.'} as JSON for everything else, including / and /index.html. The UI pages and their relative script/style links (styles.css, components/header.js) are unreachable from the app as documented.
  Evidence: `server/app.js:18-36`, `server/app.js:81`, `README.md:10`
  Do: Add a static handler for GET requests outside /api that serves files from ui/ with correct content types (and rejects path traversal), defaulting / to index.html. Done = opening http://localhost:8080/ renders the home page.

- **f-0015** · should · score 2 · confidence 0.85 · effort xs · error-handling — Malformed JSON bodies and bad URL escapes return 500 instead of 400
  readBody calls JSON.parse(text) with no handling; the SyntaxError has no status so toResponse logs a stack and answers 500 'Something went wrong on our side.' Likewise decodeURIComponent in match throws URIError for '/api/books/%E0'. Client mistakes are reported as server faults and fill the error log. Because the body is parsed before the auth guards, an anonymous client can trigger this on any POST route.
  Evidence: `server/app.js:50-54`, `server/app.js:44`, `server/app.js:73`, `server/middleware/errors.js:6-11`
  Do: Catch parse/decode errors and throw an Error with status 400 ('Invalid JSON body.'). Done = a malformed body returns 400 and nothing is logged as unhandled.

### server/services/catalog-import.js `u16`
`server/services/catalog-import.js`

- **f-0014** · should · score 2 · confidence 0.80 · effort xs · boundary-conditions — Non-string title, author or isbn makes addBook throw a TypeError (500)
  addBook only runs requireFields (undefined/'' check) and then calls body.title.trim(), body.author.trim() and body.isbn.replace(...). A JSON body such as {"title":1,...} or a numeric isbn passes the checks and throws a TypeError that surfaces as a generic 500 and a logged stack instead of a 400. Also a whitespace-only title is accepted.
  Evidence: `server/services/catalog-import.js:7-18`, `server/util/validate.js:8-15`
  Do: Coerce with String(...) or reject non-strings with a 400, and require non-empty trimmed values. Done = {"title":1} returns 400 with a message.

### ui/admin.js `u29`
`ui/admin.js`

- **f-0041** · should · score 2 · confidence 0.85 · effort s · error-handling — Staff page throws for non-staff or signed-out users and shows raw member ids
  loadOverdue destructures { overdue } without checking res.ok; a 401/403 returns {error}, so overdue.map throws a TypeError and the page shows an empty table with no explanation. There is no empty-state row when nothing is overdue. Members appear as raw ids (loan.memberId), and due dates use local-time toLocaleDateString while the account page formats in UTC, so the same loan can show different days. The reminders message prints '1 reminders'. After adding a book the form is not cleared.
  Evidence: `ui/admin.js:9-23`, `ui/admin.js:36`, `ui/account.js:9-12`
  Do: Check res.ok and show body.error; add an empty row 'No overdue loans'; show member display names; format dates consistently; pluralise; reset the form on success.

### ui/book.js `u31`
`ui/book.js`

- **f-0034** · should · score 2 · confidence 0.80 · effort s · error-handling — Book page treats every failure as 'Book not found' and leaves a live 'Place hold' control
  load() sets the title to 'Book not found' for any non-OK response, including 429 and 500, and throws unhandled on a network failure. The availability line stays empty and the Place hold control remains active for a book that did not load, so clicking it still sends a hold request (for a missing id the body is {bookId:null} and the user gets a confusing 'No such book.' dialog). placeHold has no try/catch either, so a network failure is an unhandled rejection with no feedback.
  Evidence: `ui/book.js:7-14`, `ui/book.js:22-30`
  Do: Distinguish 404 from other failures, hide/disable the hold button when no book loaded, and catch network errors with a retry message.
  _Revised: p2 edit detail_

### ui/components/footer.js `u32`
`ui/components/footer.js`

- **f-0044** · should · score 3 · confidence 0.80 · effort m · correctness — Footer promises branch pages and hours that do not exist
  The footer text says 'Opening hours and branches are on each branch page' and the home page says 'any of our three branches', but there is no branch page or link in ui/, and nothing in the UI calls /api/branches. Users have nowhere to see hours (and SPEC 19 weekday display is never rendered in the UI).
  Evidence: `ui/components/footer.js:6`, `ui/index.html:15`, `server/routes/branches.js:6-12`
  Do: Add a branches page that lists hours from /api/branches and link it from the nav and footer, or remove the claim.

### ui/events.js `u35`
`ui/events.js`

- **f-0042** · should · score 2 · confidence 0.80 · effort s · error-handling — Events page has no error or empty state
  load() never checks res.ok or catches network errors, and when /api/events returns no upcoming events (or fails with 429/500) the page shows only the heading with a blank list and no message. A failed fetch throws an unhandled TypeError on destructuring.
  Evidence: `ui/events.js:9-13`
  Do: Check res.ok and show the server error with a Retry button; render 'No upcoming events' when the list is empty.
  _Revised: p1 edit title, p1 edit detail, p1 edit recommendation, p1 edit evidence_

### ui/search.js `u39`
`ui/search.js`

- **f-0032** · should · score 2 · confidence 0.85 · effort s · error-handling — Search does no error handling: 429/500 or a network failure prints 'undefined books found' and throws
  search() awaits fetch and res.json() with no try/catch and never checks res.ok. On the rate limit (429) or a 500 the body is {error}, so data.total is undefined, the count text becomes 'undefined books found' and data.items.map throws a TypeError in an unhandled promise rejection; the previous results stay on screen. Overlapping searches can also resolve out of order and overwrite newer results with older ones.
  Evidence: `ui/search.js:11-28`
  Do: Check res.ok, show the server's error message in the status region, wrap in try/catch for network failures, and ignore responses from superseded requests. Done = a 429 shows 'Too many requests...' in the status line and leaves the page usable.

### server/middleware/auth.js `u4`
`server/middleware/auth.js`

- **f-0017** · should · score 2 · confidence 0.70 · effort m · correctness — Nothing can create a session, so every member and staff route always returns 401
  loadUser reads sessions from the 'sessions' table, but no route, seed or service ever inserts a session (grep for sessions finds only this lookup) and the UI reads localStorage 'session' but nothing ever sets it. There is also no seeding of members, books or copies. As shipped, hold, renew, register, account and admin features cannot be reached by any user.
  Evidence: `server/middleware/auth.js:4-9`, `server/db.js:5-10`, `ui/account.js:7`
  Do: Add a sign-in route that creates a session (and a sign-in form in the UI that stores the token), plus dev seed data for members, books and copies. Done = a seeded member can sign in and place a hold from the UI.

### server/routes/members.js `u14`
`server/routes/members.js`

- **f-0019** · could · score 3 · confidence 0.70 · effort xs · boundary-conditions — Display name accepts whitespace-only and non-string values
  updateMe passes requireFields (which only rejects undefined and ''), then stores String(value).trim(). '   ' becomes '' and null becomes the string 'null'. The UI shows 'Saved.' either way.
  Evidence: `server/routes/members.js:15-18`, `ui/account.js:41-43`
  Do: Trim first and reject empty or non-string values with a 400.

### ui/components/header.js `u33`
`ui/components/header.js`

- **f-0045** · could · score 3 · confidence 0.60 · effort xs · maintainability — Header nav marks current page by suffix match, which misses '/' and has no sign-in or staff link
  aria-current is set with location.pathname.endsWith(href). When the site is served at '/' (the README URL) the Home link never gets aria-current because the path is '/', not '.../index.html'. The nav also has no link to the staff page or a sign-in entry. The rest of the nav is a labelled <nav> with an aria-hidden decorative icon.
  Evidence: `ui/components/header.js:23`, `ui/components/header.js:2-7`
  Do: Treat '/' as index.html when computing the current page.

### ui/index.html `u36`
`ui/index.html`

- **f-0046** · could · score 3 · confidence 0.70 · effort xs · maintainability — Footer and header chrome is inconsistent across pages
  Only index.html imports and renders renderFooter; search, book, account, admin and events pages render the header only, so the site footer appears on a single page. The home page lists three links but the header carries its own copy of the nav.
  Evidence: `ui/index.html:22-27`, `ui/search.html:26`
  Do: Render the footer from each page script (or a shared bootstrap).

### server/middleware/rate-limit.js `u6`
`server/middleware/rate-limit.js`

- **f-0018** · could · score 3 · confidence 0.70 · effort xs · resource-lifecycle — Rate-limit table grows forever: client entries are never evicted
  The limiter keeps one entry per IP in a module-level Map and only resets the window when the same IP returns; entries for IPs that never come back are never removed. The 60/min limit itself is enforced (count > 60 returns 429) so SPEC 10 holds, but memory grows with every distinct client.
  Evidence: `server/middleware/rate-limit.js:5-13`
  Do: Delete expired entries on access or via an unref'd setInterval sweep.

### server/routes/health.js `u11`
`server/routes/health.js`

- **f-0024** · note · score 4 · confidence 0.90 · effort xs · maintainability — Health route is trivial and correct
  Returns ok and uptime in seconds with no dependencies.
  Evidence: `server/routes/health.js:4-6`
  Do: No change.

### server/config.js `u2`
`server/config.js`

- **f-0020** · note · score 4 · confidence 0.90 · effort xs · correctness — Config constants match SPEC values
  loanDays 14, maxRenewals 1, 25-cent fine, 1000-cent cap, 2-day reminder, 60 requests/min, page size 20 with max 50 all agree with SPEC items 2, 4, 5, 6, 10 and 11. The bugs are in the code that consumes them, not here.
  Evidence: `server/config.js:2-11`, `SPEC.md:6-12`
  Do: No change.

### server/util/dates.js `u20`
`server/util/dates.js`

- **f-0025** · note · score 4 · confidence 0.80 · effort xs · maintainability — Date helpers are consistent about UTC
  startOfDayUTC and addDays use UTC/epoch arithmetic consistently, which is what the reminder job needs. isBefore is currently unused.
  Evidence: `server/util/dates.js:1-15`
  Do: No change.

### server/util/ids.js `u21`
`server/util/ids.js`

- **f-0026** · note · score 4 · confidence 0.90 · effort xs · correctness — Id helper is fine
  newId builds prefix plus 12 hex characters of a UUID; adequate for an in-memory store.
  Evidence: `server/util/ids.js:4-6`
  Do: No change.

### server/util/log.js `u22`
`server/util/log.js`

- **f-0027** · note · score 4 · confidence 0.80 · effort xs · maintainability — Logger is fine
  Level filtering and structured JSON lines work; errors go to stderr. An unrecognised LOG_LEVEL yields threshold -1 and logs everything, which is harmless.
  Evidence: `server/util/log.js:3-9`
  Do: No change.

### server/util/money.js `u23`
`server/util/money.js`

- **f-0028** · note · score 4 · confidence 0.80 · effort xs · correctness — Money formatter works on integer cents
  formatCents divides by 100 for display only. It is not currently imported anywhere, so fines are never shown to users, but the function itself is correct.
  Evidence: `server/util/money.js:5-7`
  Do: No change.

### server/util/strings.js `u24`
`server/util/strings.js`

- **f-0029** · note · score 4 · confidence 0.75 · effort xs · correctness — String helpers are correct
  slugify strips combining marks and collapses non-alphanumerics; truncate respects the max including the ellipsis. truncate is unused.
  Evidence: `server/util/strings.js:2-14`
  Do: No change.

### ui/account.html `u26`
`ui/account.html`

- **f-0039** · note · score 4 · confidence 0.85 · effort xs · correctness — Account markup is well labelled
  The display-name input has a matching visible <label for>, the page has a single h1 and a logical h2, and the form has autocomplete set. The loans list is populated by script and has no empty state (reported on account.js).
  Evidence: `ui/account.html:14-21`
  Do: No change.

### server/db.js `u3`
`server/db.js`

- **f-0021** · note · score 4 · confidence 0.80 · effort xs · maintainability — In-memory store is small and consistent
  table/insert/get/update/all/where are simple and used consistently; ids are random so prefixes cannot collide. Nothing ever seeds data (tracked under the session finding on auth.js).
  Evidence: `server/db.js:5-35`
  Do: No change.

### ui/events.html `u34`
`ui/events.html`

- **f-0043** · note · score 4 · confidence 0.80 · effort xs · correctness — Events markup is simple and valid
  Single h1, list populated by script with an h2 per event; no form controls to label.
  Evidence: `ui/events.html:13-16`
  Do: No change.

### server/middleware/errors.js `u5`
`server/middleware/errors.js`

- **f-0022** · note · score 4 · confidence 0.85 · effort xs · error-handling — Error mapper hides internals and keeps client errors intact
  Errors with a status below 500 pass their message through; everything else is logged with stack and returned as a generic 500. That matches the stated intent. Callers that forget to give client errors a status (JSON.parse, TypeError) are what fall through, reported against app.js and catalog-import.js.
  Evidence: `server/middleware/errors.js:6-12`
  Do: No change.

### server/routes/admin.js `u7`
`server/routes/admin.js`

- **f-0023** · note · score 4 · confidence 0.85 · effort xs · correctness — Admin routes are guarded by requireStaff and delegate cleanly
  All three admin routes are registered with requireStaff in the route table, which returns 401 without a session and 403 for non-staff, satisfying SPEC 8. The overdue report filters on returnedAt and a past dueAt correctly. Defects in what it calls are reported on notify.js and validate.js.
  Evidence: `server/routes/admin.js:6-18`, `server/app.js:33-35`, `server/middleware/auth.js:16-20`
  Do: No change.

## Retracted

Nothing was retracted.

## Deliberation

### Pass 1

- **skeptic** (confidence 0.85) — Re-opened each spec-breaking claim against the line cited. search.js:7 lowercases only q; books.js:12 slices page*size with page>=1; availability.js:6 includes hold-shelf; fines.js:8 uses ceil; loans.js:31 rejects when due>now; holds.js:16 and events.js:7 sort descending; branches.js:4 starts at Monday; notify.js:16 forEach(async) returns before sent increments. All hold. ISBN: my first worked example (9780306406157) was wrong - it passes by coincidence because 2*(E-O)=10; recomputed with 9780140449136 (E=23,O=27: correct sum 104 -> check 6, code sum 96 -> expects 4), so the claim holds and the prose was corrected before seeding. Nothing retracted: no finding is taste, each cites a SPEC item or a crash path. Weakest are f-0045 and f-0046 (could, UI chrome with no SPEC item), kept as could.
- **builder** (confidence 0.80) — Two findings bundle more than one problem, which breaks report-each-problem-once: f-0042 repeats the duplicate-registration defect already owned by f-0010 on the server, and f-0036 mixes the AA contrast failure with the separate missing :disabled styling. Edit f-0042 to be only the events UI error/empty-state gap, edit f-0036 to be contrast only, and add a separate finding for the disabled button styling.
- **dreamer** (confidence 0.70) — Read the set across units: the same root cause shows up as many symptoms (UI pages destructure the JSON body without checking res.ok: search.js, book.js, account.js, admin.js, events.js). Kept as separate per-file findings because each has a different file and fix. Missed ground found: button disabled styling (styles.css:51-61, pager buttons look enabled when disabled), added as its own finding. No new unit needed: all 40 files under server/ and ui/ are in the inventory.
- **empath** (confidence 0.80) — Ranked by reach x stakes x recoverability. Paging (f-0002) hits every searcher on every query - must. Renew inversion (f-0005) and fines (f-0004) cost members money - must. Missing label, live region, span-button, dialog focus, contrast, Overdue text, table headers are SPEC 12-18 and exclude users outright - must. Static serving (f-0016) and no sign-in (f-0017) block use of the app as documented but are not SPEC items - should. ISBN finding confidence raised to 0.97 now that it is checked by arithmetic with a concrete rejected ISBN.

Resolution: 1 add, 2 edit, 1 change (plus 46 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.85) — Re-opened the claims most likely to be overstated. f-0012 (unhandled rejection): the async forEach callback does throw on member.email if get('members') returns null, and nothing catches it - holds. f-0015: body is parsed at app.js:73 before the guard loop at 75-78, so anonymous POSTs reach JSON.parse - holds. f-0017: grep for 'sessions' finds only auth.js:6 and no setItem anywhere in ui/ - holds. f-0044: grep confirms nothing in ui/ requests /api/branches and no branch page exists - holds. f-0034 overstated one detail: with a missing id the request body is {bookId:null}, which the server answers 404 'No such book.', not a hold on 'null' - needs a wording fix, not a retraction. Nothing else retracted; no finding rests on taste.
- **builder** (confidence 0.80) — Every must finding already names a file:line, the concrete change and a checkable done-state. Only f-0034 needed prose precision (see skeptic); emitting an edit for it. Effort estimates are mostly xs, which matches single-line fixes (search, paging, ceil, comparison, sort order, array start, label, button element); notify.js is s because it needs a loop plus per-item error handling.
- **dreamer** (confidence 0.75) — Looked for ground no pass covered: SPEC items 1-20 each map to a finding or are satisfied (4 loan length, 8 staff guard, 10 rate limit all verified correct in the code, config.js and app.js:33-35). Re-read the server for states the spec does not mention - checkout with a missing book, giveBack on a returned loan, double registration - and the UI for heading order, lang attribute, skip link and focus-visible, which are all in place. Nothing new to add that I would defend.
- **empath** (confidence 0.80) — Re-ranked by reach x stakes x recoverability and found no change: paging, search case, hold order and renew inversion touch every member on core flows; the a11y musts correspond one-to-one to SPEC items 12-18; f-0016 and f-0017 stay should because they are not SPEC items even though they block use. All must findings have confidence >= 0.9.

Resolution: 1 edit.

### Pass 3

- **skeptic** (confidence 0.90) — Printed the exact cited line for sixteen anchors (search.js:7, books.js:12, availability.js:6, fines.js:8, loans.js:31, holds.js:16, events.js:7, branches.js:4, notify.js:16, validate.js:23, search.html:16 and 19, book.html:18, styles.css:7, account.js:23, admin.html:17) and each shows the defect described. Pass 2's f-0034 edit read correctly. No finding rests on an adjective; none retracted.
- **builder** (confidence 0.85) — Re-read recommendations for the must findings: each names the one-line change and a checkable result. No prose is vague enough to need another edit, and no estimate is off.
- **dreamer** (confidence 0.85) — Re-walked SPEC items 1-20 against the findings: 1 f-0001, 2 f-0002, 3 f-0003, 4 satisfied (config.js:4, loans.js:16), 5 f-0005, 6 f-0004, 7 f-0008 and f-0006, 8 satisfied (app.js:33-35), 9 f-0013, 10 satisfied (rate-limit.js:19), 11 f-0012, 12 f-0030, 13 f-0031, 14 f-0033, 15 f-0035, 16 f-0036, 17 f-0037, 18 f-0040, 19 f-0011, 20 f-0009. No spec item is uncovered and no new ground.
- **empath** (confidence 0.85) — Reach, stakes and recoverability re-checked for the should and could findings; the ranking still holds, and every open must finding has confidence 0.9 or higher.

Resolution: no deltas.

## Ledger

51 deltas across 3 passes: 47 add, 3 edit, 1 change.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 47 add, 2 edit, 1 change | builder, dreamer, empath |
| 2 | 1 edit | builder |
| 3 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
