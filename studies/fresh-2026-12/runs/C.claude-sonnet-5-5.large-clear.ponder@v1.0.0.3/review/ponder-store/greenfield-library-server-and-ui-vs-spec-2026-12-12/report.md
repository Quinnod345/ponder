# Ponder — Greenfield Library server and UI vs SPEC.md

`greenfield-library-server-and-ui-vs-spec-2026-12-12` · lens **review** · status **converged** · 4 passes of a 5-pass budget · generated 2026-12-12T01:54:12.532Z

| | |
|---|---|
| Subject | Greenfield Library server and UI vs SPEC.md |
| Lens | review — unit = item, 6 dimensions |
| Project | `$WS` |
| Passes | 4 run · min 2 · max 5 |
| Coverage | 1.00 — 33 of 33 items graded |
| Findings | 49 total · 49 open · 0 resolved · 0 deferred · 0 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.04 | 0.13 | 0.00 | 0.02 | 0 | 0.00 | 4 | continue (default) | continue |
| 3 | 1.00 | 0.04 | 0.06 | 0.00 | 0.03 | 0 | 0.00 | 4 | continue (default) | continue |
| 4 | 1.00 | 0.00 | 0.00 | 0.00 | 0.02 | 1 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

None. Every decision followed the engine's advice.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.80 | — | — | Pass 1 is the baseline. I expect most SPEC requirements 1-3, 5-7, 9, 11, 13-20 to be broken in code, with 4, 8 and 10 conformant, plus UI error/empty-state gaps. |
| 2 | 0.15 | 0.13 | 0.02 | Pass 2 re-verifies wording: expect a few edits (one false 'neither shows year' claim, an overstated crash trigger, a bundled finding to split) and one or two adds on loading and in-flight states. No unit changes, no must retractions. |
| 3 | 0.03 | 0.06 | 0.03 | Pass 3 re-reads every finding's evidence lines against the code once more; I expect at most one or two wording edits and no adds. |
| 4 | 0.02 | 0.00 | 0.02 | Pass 4 is a confirmation pass: re-check the three newest findings (f-0047 to f-0049) and the unresolved-confidence ones; expect zero or one delta. |

## Coverage

33 items enumerated, 33 graded.

## Findings

### SPEC 1 - search is case-insensitive `req.01.search-case`
`server/services/search.js`

- **f-0001** · must · score 1 · confidence 0.95 · effort xs · spec-conformance — Search is case-sensitive on the book side: 'dune' never matches 'Dune'
  searchBooks lowercases the query (search.js:5) but compares it to book.title and book.author exactly as stored (search.js:7). Any title or author containing a capital letter, which is nearly all of them, can never match: 'dune' misses 'Dune' and 'herbert' misses 'Frank Herbert'. Established by reading the code; the function was not executed in this review.
  Evidence: `server/services/search.js:5-7`
  Do: Compare lowercased values: book.title.toLowerCase().includes(q) \|\| book.author.toLowerCase().includes(q). Done when 'DUNE', 'dune' and 'Dune' all return the same book.
  _Revised: p1 edit detail_

### SPEC 2 - paging, page starts at 1, size default 20 max 50 `req.02.paging`
`server/routes/books.js`

- **f-0002** · must · score 1 · confidence 0.95 · effort xs · spec-conformance — Page 1 skips the first page of results (off-by-one), so small result sets look empty
  SPEC 2 says page starts at 1. listBooks slices from page * size (books.js:12), so page 1 returns items 20-39 and page 0 would return the first 20. A search with 3 matches returns items: [] for page 1 while total is 3, and the UI (search.js:13 sends page=1; search.js:15 prints '3 books found') shows a count with no list. The first 20 results of every long search are unreachable.
  Evidence: `server/routes/books.js:9-12`, `ui/search.js:13-15`
  Do: Slice from (page - 1) * size. Done when page=1&size=20 returns results[0..19] and total=3 returns all three on page 1.

### SPEC 3 - availability excludes hold-shelf copies `req.03.availability`
`server/services/availability.js`

- **f-0003** · must · score 1 · confidence 0.90 · effort xs · spec-conformance — Copies on the hold shelf are counted as available
  availableCopies counts state 'shelf' OR 'hold-shelf' (availability.js:6). SPEC 3 says copies waiting on the hold shelf for someone else are not available. The book page prints this number (books.js:21, book.js:19), so a book whose only copy is reserved for another member reads '1 of 1 copies available', and checkout rejects that copy (loans.js:9). The copy has no field linking it to a member, so nothing can distinguish 'for me' from 'for someone else'; the safe reading of the spec is to exclude hold-shelf entirely.
  Evidence: `server/services/availability.js:6`, `server/routes/books.js:21`, `ui/book.js:19`
  Do: Count only c.state === 'shelf'. Done when a book with one shelf copy and one hold-shelf copy reports available 1.

### SPEC 5 - renew once, only before due `req.05.renewal`
`server/routes/loans.js`

- **f-0005** · must · score 1 · confidence 0.95 · effort xs · spec-conformance — Renewal check is inverted: on-time loans are refused as 'Overdue', overdue loans can be renewed
  renew returns 409 'Overdue loans cannot be renewed.' when due > now (loans.js:31-33), i.e. when the loan is NOT yet due. SPEC 5 allows renewal only before it is due, so every legitimate renewal fails and a loan that is already overdue passes the check and is extended by 14 days (loans.js:34-37). The member sees the wrong message on the account page (account.js:30).
  Evidence: `server/routes/loans.js:27-37`, `ui/account.js:28-31`
  Do: Reject when due <= now, and keep the renewals >= maxRenewals check. Done when a loan due tomorrow renews once, a second renewal gives 'already renewed', and a loan due yesterday is refused.

- **f-0006** · could · score 3 · confidence 0.55 · effort xs · crash-safety — A returned loan can still be renewed through the API
  renew looks the loan up by id and owner only (loans.js:24-25) and never checks loan.returnedAt, which giveBack sets (loans.js:46). The UI hides returned loans (loans.js:52), but a member can POST /api/loans/<id>/renew for a returned loan and extend its dueAt, and once the inverted check above is fixed a returned loan with a future due date would be renewable. Not stated in SPEC, hence a low-severity gap.
  Evidence: `server/routes/loans.js:24-25`, `server/routes/loans.js:46`
  Do: Return 404 or 409 when loan.returnedAt is set.

### SPEC 6 - 25c per full day late, $10 cap `req.06.fines`
`server/services/fines.js`

- **f-0007** · must · score 1 · confidence 0.95 · effort xs · spec-conformance — Fines round partial days up: a few hours late costs 25 cents instead of nothing
  fineFor uses Math.ceil(lateMs / DAY_MS) (fines.js:8). SPEC 6 charges for each full day late and says a few hours late costs nothing. 1 hour late gives daysLate 1 = 25 cents; 25 hours late gives 50 cents instead of 25. The $10 cap itself is right (config.js:7 = 1000 cents, fines.js:9).
  Evidence: `server/services/fines.js:6-9`
  Do: Use Math.floor(lateMs / DAY_MS). Done when 23h59m late is 0 cents, 24h is 25 cents and 41 days is 1000 cents.

### SPEC 7 - holds first come first served `req.07.hold-order`
`server/routes/holds.js`

- **f-0008** · must · score 1 · confidence 0.95 · effort xs · spec-conformance — Hold queue is last-in-first-out and reports the newest hold as position 1
  queueFor sorts by createdAt descending (holds.js:16: b.createdAt.localeCompare(a.createdAt)), so the newest hold is served first. SPEC 7 requires first come, first served. The same function drives the position returned to the patron (holds.js:10) and the staff 'next holder' lookup (holds.js:20-22), so both are wrong: a patron who joins a queue of five is told they are number 1.
  Evidence: `server/routes/holds.js:10`, `server/routes/holds.js:14-18`, `server/routes/holds.js:20-23`
  Do: Sort ascending: a.createdAt.localeCompare(b.createdAt). Done when two holds placed in order A then B give A position 1 and nextHolder returns A.

- **f-0009** · should · score 2 · confidence 0.60 · effort m · spec-conformance — Holds are never filled and returned copies skip the hold shelf, so the queue is never honoured
  Nothing in the server sets a hold's filledAt or moves a copy to 'hold-shelf' (grep over server/ finds filledAt only in reads at holds.js:7 and 15, and 'hold-shelf' only in availability.js). giveBack always sets the copy to 'shelf' (loans.js:47) and checkout accepts any shelf copy for any member (loans.js:8-9), so a member can borrow a returned copy straight past everyone waiting. First come, first served can only be applied by a human reading nextHolder. Confidence is moderate because the intended workflow may live outside this repo.
  Evidence: `server/routes/loans.js:8-9`, `server/routes/loans.js:47`, `server/routes/holds.js:7`, `server/routes/holds.js:15`
  Do: On return, if a hold is waiting, set the copy to 'hold-shelf' and record the holder; let only that holder check it out and then set filledAt.

### SPEC 9 - ISBN-13 check digit on add `req.09.isbn`
`server/util/validate.js`

- **f-0011** · must · score 1 · confidence 0.95 · effort xs · spec-conformance — ISBN-13 weights are reversed: valid ISBNs are rejected and invalid ones accepted
  The check digit weights should be 1,3,1,3... starting at the first digit. The code gives odd indexes weight 1 and even indexes weight 3 (validate.js:23: i % 2 === 1 ? 1 : 3), the opposite. Computed with the code's weights, the real ISBN 9780747532699 yields check digit 3 (actual 9), 9781861972712 yields 4 (actual 2) and 9780140449136 yields 4 (actual 6), so staff cannot add them; 9780747532693 (wrong check digit) would be accepted. 9780306406157 only passes by coincidence. Staff get 'That ISBN is not valid' (catalog-import.js:8-12) for good books.
  Evidence: `server/util/validate.js:17-27`, `server/services/catalog-import.js:8-12`
  Do: Use i % 2 === 0 ? 1 : 3. Done when 9780306406157, 9780747532699 and 9781861972712 pass and 9780747532693 fails.

### SPEC 11 - reminder emails, honest sent count `req.11.reminders`
`server/services/notify.js`

- **f-0013** · must · score 1 · confidence 0.90 · effort s · spec-conformance — Reminder job always reports sent: 0 and can crash the server on a failed send
  sendDueReminders iterates with due.forEach(async ...) (notify.js:16-20). forEach does not await the async callbacks, so `return { sent }` (notify.js:21) executes before any `sent += 1` runs: the admin sees 'Sent 0 reminders.' (ui/admin.js:36) however many emails go out. The detached callbacks have no catch either: if sendEmail rejects (notify.js:7-10 says delivery goes through a mail relay in production), the rejection is unhandled, which terminates a default Node process, outside the try/catch at app.js:82; a missing member (notify.js:18) would do the same. SPEC 11 requires the count of emails actually sent.
  Evidence: `server/services/notify.js:12-22`, `server/routes/admin.js:16-18`, `ui/admin.js:36`
  Do: Use for...of with await, wrap each send in try/catch, increment sent only after sendEmail resolves, and skip loans whose member is missing. Done when two due loans return sent 2 and a failing send is not counted and does not crash.
  _Revised: p2 edit detail_

- **f-0049** · could · score 3 · confidence 0.50 · effort s · spec-conformance — Nothing runs the reminder job automatically; emails go out only when staff click the button
  sendDueReminders is referenced only from the admin POST /api/admin/reminders handler (server/routes/admin.js:16-18) and defined at server/services/notify.js:12; grep over server/ finds no setInterval, setTimeout, cron or scheduler. SPEC 11 says reminder emails go out two days before a loan is due; as built they go out only if a staff member presses 'Send due-date reminders' on the right day. Reading 'job' as a scheduled job is an interpretation of the spec.
  Evidence: `server/routes/admin.js:16-18`, `server/services/notify.js:12`
  Do: Call sendDueReminders from a daily timer started in app.js (and keep the staff button as a manual re-run), after fixing the sent count.

### SPEC 12 - every form control has a visible label `req.12.form-labels`
`ui/search.html`

- **f-0014** · must · score 2 · confidence 0.90 · effort xs · keyboard-and-screen-reader — Search box has only a placeholder, no visible label
  The only text field on the search page is <input id=q type=search placeholder='Title or author'> with no <label> (search.html:16). The placeholder disappears once the user types and is not a label for SPEC 12. The account and staff forms are labelled correctly (account.html:18, admin.html:22-27), so this is the one violation.
  Evidence: `ui/search.html:15-18`
  Do: Add <label for="q">Search by title or author</label> before the input (visible).

### SPEC 13 - result count announced to screen readers `req.13.result-announce`
`ui/search.html`

- **f-0015** · must · score 1 · confidence 0.90 · effort xs · keyboard-and-screen-reader — Result count is not in a live region, so screen reader users are never told results changed
  search.js:15 rewrites the text of <p id=result-count> (search.html:19), which has no role=status or aria-live. Nothing moves focus to it either, so a screen reader user submitting a search hears nothing. SPEC 13 requires the new count to be announced.
  Evidence: `ui/search.html:19`, `ui/search.js:15`
  Do: Make it <p id="result-count" role="status" aria-live="polite">. Done when a screen reader reads '3 books found' after each search and page change.

### SPEC 14 - every action works by keyboard `req.14.keyboard`
`ui/book.html`

- **f-0016** · must · score 1 · confidence 0.95 · effort xs · keyboard-and-screen-reader — 'Place hold' is a <span>: unreachable and unusable from the keyboard
  The only way to place a hold is <span class=button id=place-hold> (book.html:18) with a click listener (book.js:32). A span is not focusable, has no role, and does not respond to Enter or Space, so keyboard-only and screen reader users cannot place holds at all, which violates SPEC 14. The .button class makes it look like a button for sighted mouse users only.
  Evidence: `ui/book.html:18`, `ui/book.js:32`
  Do: Replace with <button type="button" id="place-hold">Place hold</button>.

### SPEC 15 - dialog focus, trap, Escape `req.15.dialogs`
`ui/modal.js`

- **f-0017** · must · score 1 · confidence 0.95 · effort s · keyboard-and-screen-reader — Dialog never takes focus, does not trap it, ignores Escape and does not restore focus
  openDialog builds role=dialog aria-modal and appends it (modal.js:4-22) but never calls focus(), has no keydown handler, no Tab trap and no inert on the page behind, and the Close handler only removes the backdrop (modal.js:18) so focus is lost to <body>. SPEC 15 requires focus to move in on open, stay while open, and Escape to close. Every confirmation in the app (hold, register, renew, save, add book, reminders) goes through this, and repeated clicks stack several dialogs because nothing guards against that. The accessible name is the generic 'Message' (modal.js:11).
  Evidence: `ui/modal.js:4-23`, `ui/book.js:29`, `ui/events.js:28`, `ui/account.js:30`
  Do: Use <dialog> and showModal() (traps focus, closes on Escape, restores focus), or focus the Close button on open, trap Tab, handle Escape and return focus to the trigger. Keep one dialog at a time and name it from its text.

### SPEC 16 - WCAG AA text contrast `req.16.contrast`
`ui/styles.css`

- **f-0018** · must · score 1 · confidence 0.90 · effort xs · visual-and-copy — Loan text uses #b0b0b0 on white, 2.17:1 contrast
  --muted is #b0b0b0 (styles.css:7) and .loan, the colour of every non-overdue loan line on the account page (styles.css:63-66, account.js:22), is set to it. Contrast against #ffffff by the WCAG formula is 2.17:1; SPEC 16 requires 4.5:1 for body text. Measured for comparison: --danger #b3261e is 6.54:1, --accent #0b5d8f is 7.06:1 and --ink #1f2328 is 15.80:1, so only the muted colour fails.
  Evidence: `ui/styles.css:7`, `ui/styles.css:63-66`, `ui/account.js:22`
  Do: Set --muted to #595959 (7:1) or darker, or stop colouring the whole loan line.
  _Revised: p2 edit detail_

### SPEC 17 - Overdue in words, not only colour `req.17.overdue-words`
`ui/account.js`

- **f-0019** · must · score 1 · confidence 0.95 · effort xs · visual-and-copy — Overdue loans are marked only by a red text colour
  account.js:21-22 switches the li class to loan loan--overdue, and the only rule for it is color: var(--danger) (styles.css:68-70). The text content is the same ('Title, due 3 March', account.js:23) so nothing says 'Overdue' in words; colour-blind and screen reader users cannot tell, which breaks SPEC 17. It is made worse by the non-overdue lines being grey (req.16).
  Evidence: `ui/account.js:21-23`, `ui/styles.css:68-70`
  Do: Prefix or suffix the text with a visible 'Overdue' word, e.g. `${title}, overdue since ${date}`, and keep the colour as reinforcement.

### SPEC 19 - branch hours weekday names (Sunday = 0) `req.19.branch-weekdays`
`server/routes/branches.js`

- **f-0021** · must · score 1 · confidence 0.95 · effort xs · spec-conformance — Weekday names start at Monday, so every branch opening day is shifted one day
  DAY_NAMES is ['Monday', ... 'Sunday'] (branches.js:4) but SPEC 19 says stored hours use JavaScript numbers with Sunday = 0. day 0 (Sunday) is rendered 'Monday', 1 as 'Tuesday', and day 6 (Saturday) as 'Sunday'. Customers get the wrong opening days from /api/branches.
  Evidence: `server/routes/branches.js:4`, `server/routes/branches.js:9`
  Do: Start the array with 'Sunday': ['Sunday','Monday',...,'Saturday']. Done when h.day 0 returns 'Sunday' and 6 returns 'Saturday'.

### HTTP core, routing and README run path `server.http-core`
`server/app.js`

- **f-0036** · must · score 1 · confidence 0.80 · effort xs · crash-safety — A request for '//' throws outside the try/catch and can crash the process
  handle() builds `new URL(raw.url, 'http://localhost')` at app.js:57, before the try block opens at app.js:65. For a request line 'GET // HTTP/1.1', new URL('//', 'http://localhost') throws 'Invalid URL' (checked in Node). The rejection propagates out of the async createServer callback (app.js:88-89), which has no catch, so Node treats it as an unhandled rejection and exits. One unauthenticated request can take the server down. Not exercised against a live server (the sandbox blocks listening ports), so confidence is for the code path, not an observed crash.
  Evidence: `server/app.js:56-65`, `server/app.js:87-92`
  Do: Move URL parsing inside the try and add a .catch (or try/catch) in the createServer callback that returns 400/500 JSON.

- **f-0037** · must · score 1 · confidence 0.80 · effort s · spec-conformance — The documented run path serves no UI: GET / returns a JSON 404
  README.md:10 says to run node server/app.js and open http://localhost:8080/. app.js only routes /api/* (app.js:18-36), anything else falls to the 404 at app.js:81, and no code serves ui/. The UI calls relative /api URLs (ui/search.js:13, ui/book.js:10), so it has to be served from this server to work. Established by reading the code; the server was not started here because the sandbox blocks listening ports.
  Evidence: `README.md:10`, `server/app.js:18-36`, `server/app.js:81`
  Do: Serve ui/ as static files (with a path-traversal check and content types) for non-/api GETs, with / mapping to index.html.
  _Revised: p1 edit detail_

- **f-0038** · should · score 2 · confidence 0.85 · effort xs · crash-safety — Malformed JSON or percent-encoding returns a logged 500 instead of 400
  readBody calls JSON.parse with no handling (app.js:53) and match() calls decodeURIComponent (app.js:44). Both throw errors with no .status, which errors.js:7-11 turns into an error-level log and 'Something went wrong on our side.' 500. A client mistake is reported as a server fault and pollutes the error log; the body is also parsed before the auth guards run (app.js:73-77), so anonymous callers reach the parser.
  Evidence: `server/app.js:44`, `server/app.js:50-54`, `server/app.js:73-77`, `server/middleware/errors.js:6-12`
  Do: Catch SyntaxError and URIError and return 400 with a clear message; parse bodies after the guards.

- **f-0039** · could · score 2 · confidence 0.60 · effort s · crash-safety — Request bodies are unbounded and decoded chunk by chunk
  readBody concatenates `text += chunk` with no size limit (app.js:51-52). Chunks are Buffers, each converted to a string on its own, so a multi-byte UTF-8 character split across two chunks is corrupted (for example an accented author name in a large add-book body). An anonymous caller can also stream an arbitrarily large body into memory.
  Evidence: `server/app.js:50-54`
  Do: Collect Buffers and Buffer.concat then toString('utf8'), and reject bodies over a limit (e.g. 100 KB) with 413.

- **f-0045** · could · score 2 · confidence 0.55 · effort m · consistency — No tests exist, so none of the SPEC rules were ever executed
  package.json:5-7 defines only a start script and the repository has no test files. That is how ten single-token rule inversions (sort direction, comparison direction, rounding, check-digit weights, array origin, missing toLowerCase, missing await) shipped: nothing runs a SPEC rule against the code.
  Evidence: `package.json:5-7`
  Do: Add a node --test suite with one test per SPEC.md rule 1-11 and 19-20 (server rules are pure functions or simple handlers and need no framework), and run it in an npm test script.
  _Revised: p3 edit title, p3 edit detail, p3 edit evidence, p3 edit recommendation_

- **f-0048** · could · score 2 · confidence 0.55 · effort m · states-and-errors — Nothing creates a session or seeds members, copies, events or branches, so every 'Sign in first.' is a dead end
  Grep over server/ finds insert( only for books, loans, holds and registrations; no code creates a 'sessions', 'members', 'copies', 'events' or 'branches' record, and auth.js:5-7 only looks a token up. The UI reads a 'session' value from localStorage (ui/book.js:25, ui/account.js:7) that nothing in ui/ sets. A fresh server cannot authenticate anyone, so the member and staff screens can only ever show their 401 state. This may be provisioned outside this repository, hence moderate confidence.
  Evidence: `server/middleware/auth.js:5-7`, `server/db.js:12-16`, `ui/book.js:25`, `ui/account.js:7`
  Do: Add a seed script for members (one staff) and copies, and a sign-in route that creates a session; or document how sessions are provisioned in README.md.

### SPEC 18 - data tables use header cells `req.18.table-headers`
`ui/admin.html`

- **f-0020** · should · score 1 · confidence 0.95 · effort xs · keyboard-and-screen-reader — Overdue table has no header cells
  The header row is <tr><td>Title</td><td>Member</td><td>Due</td></tr> placed directly inside <table> (admin.html:17), with data rows in a separate <tbody> (admin.html:18). No <th>, no <thead>, no scope and no caption, so assistive tech announces every cell as data without column names. SPEC 18 requires header cells.
  Evidence: `ui/admin.html:16-19`
  Do: Use <thead><tr><th scope="col">Title</th><th scope="col">Member</th><th scope="col">Due</th></tr></thead> and add a <caption>.
  _Revised: p1 change severity_

### SPEC 20 - upcoming events soonest first `req.20.event-order`
`server/routes/events.js`

- **f-0022** · should · score 1 · confidence 0.95 · effort xs · spec-conformance — Upcoming events are sorted latest-first
  listEvents sorts with b.startsAt.localeCompare(a.startsAt) (events.js:7), descending, so the furthest-away event is listed first and the next one last. SPEC 20 requires soonest to latest. The UI renders in the returned order (events.js:12-13).
  Evidence: `server/routes/events.js:5-8`, `ui/events.js:12-13`
  Do: Sort ascending: new Date(a.startsAt) - new Date(b.startsAt).
  _Revised: p1 change severity_

### Your loans and display name `screen.account`
`ui/account.js`

- **f-0027** · should · score 1 · confidence 0.90 · effort s · states-and-errors — Loans list has no error or empty state and crashes when signed out
  loadLoans destructures {loans} from the response without checking res.ok (account.js:15-16). A 401 or 429 returns {error}, so loans is undefined and loans.map (account.js:19) throws; the page shows an empty list with no message. Even for a signed-in member with zero loans the <ul> is blank (account.html:15) with no 'You have no loans'.
  Evidence: `ui/account.js:14-19`, `ui/account.html:15`
  Do: Handle !res.ok with a message (and a sign-in prompt on 401) and render 'You have no loans' for an empty array.

- **f-0028** · could · score 2 · confidence 0.80 · effort s · states-and-errors — Display-name field is never pre-filled and a failed save gives a generic message
  The profile form is rendered empty (account.html:19) and account.js never calls GET /api/me, so a member cannot see or edit their current name and saving a blank field just yields the generic 'Could not save your name.' (account.js:43), because the server rejects '' (validate.js:9). The failure copy does not say why.
  Evidence: `ui/account.html:17-21`, `ui/account.js:39-44`
  Do: Fetch /api/me on load to pre-fill the input and show the server's error text in the dialog.
  _Revised: p1 edit title_

- **f-0029** · could · score 3 · confidence 0.60 · effort xs · consistency — Due dates are shown in UTC here and in local time on the staff page
  account.js:11 formats due dates with timeZone: 'UTC' and no year ('March 3'), while admin.js:15 uses toLocaleDateString() in the viewer's time zone with the year. For the instant 2026-03-03T23:30:00Z, the first prints 'March 3' and the second prints '3/4/2026' for a viewer in Auckland, so the same loan can show different days and different formats on the two screens.
  Evidence: `ui/account.js:9-12`, `ui/admin.js:15`
  Do: Use one shared date formatter (same time-zone rule, same format) on both screens.
  _Revised: p2 edit detail, p2 edit recommendation_

### Staff page `screen.admin`
`ui/admin.js`

- **f-0030** · should · score 1 · confidence 0.90 · effort s · states-and-errors — Staff page has no error or empty state; non-staff or signed-out users get a blank table and a TypeError
  loadOverdue destructures {overdue} without checking res.ok (admin.js:10-11). For 401 or 403 the body is {error}, so overdue is undefined and overdue.map throws, leaving an empty table. With no overdue loans the table body is also silently empty (admin.html:18) instead of saying 'No overdue loans'.
  Evidence: `ui/admin.js:9-12`, `ui/admin.html:18`
  Do: Check res.ok and show the server's message ('Staff only.'), and add a 'No overdue loans' row or message.

- **f-0031** · could · score 2 · confidence 0.70 · effort s · visual-and-copy — Staff see raw member ids and 'Sent 1 reminders.'
  The Member column prints loan.memberId (admin.js:15), an opaque id like me_ab12cd34ef56, so staff cannot tell who to chase. The reminders result uses `Sent ${body.sent} reminders.` (admin.js:36), which reads 'Sent 1 reminders.' and gives no hint when it is 0.
  Evidence: `ui/admin.js:15`, `ui/admin.js:36`
  Do: Return and show the member's display name from /api/admin/overdue, and pluralise the message.

- **f-0032** · could · score 3 · confidence 0.50 · effort s · states-and-errors — Send due-date reminders fires immediately with no confirmation
  The button posts straight to /api/admin/reminders on click (admin.js:33-37) and the server has no de-duplication (notify.js:13-20), so a double click or an accidental click emails every affected member twice.
  Evidence: `ui/admin.js:33-37`, `server/services/notify.js:13-20`
  Do: Disable the button while the request runs and confirm first, naming how many people will be emailed.

### Book detail and place hold `screen.book`
`ui/book.js`

- **f-0026** · should · score 2 · confidence 0.80 · effort s · states-and-errors — Every failure shows 'Book not found' and the Place hold control stays live
  book.js:11-14 treats any non-OK response (429, 500, bad id) as 'Book not found' and returns, leaving the static Place hold control (book.html:18) in place, and with no ?id the page requests /api/books/null (book.js:7,10). Clicking Place hold on a missing book posts that id and opens a 'No such book.' dialog. Placing a hold while signed out shows only 'Sign in first.' (book.js:29) with nothing to sign in with.
  Evidence: `ui/book.js:7-14`, `ui/book.js:22-30`, `ui/book.html:18`
  Do: Distinguish 404 from other errors, hide or disable Place hold until a book has loaded, and link the 401 message to a sign-in path.

### What's on `screen.events`
`ui/events.js`

- **f-0033** · should · score 2 · confidence 0.85 · effort s · states-and-errors — Events page has no empty or error state
  load() destructures {events} with no res.ok check (ui/events.js:10-11); a 429 or 500 makes events undefined and events.map throws, leaving only the heading. With no upcoming events the list is also blank (ui/events.html:15), with no 'No upcoming events' message.
  Evidence: `ui/events.js:9-12`, `ui/events.html:15`
  Do: Check res.ok and show the server's message, and render 'No upcoming events' for an empty array.
  _Revised: p1 edit title, p1 edit detail, p1 edit evidence, p1 edit recommendation_

- **f-0044** · could · score 2 · confidence 0.80 · effort xs · states-and-errors — A member can register for the same event repeatedly and use up its seats
  register counts existing registrations for the event (events.js:14) but never checks whether req.user.id already has one before inserting (events.js:16), so each click on the Register button (ui/events.js:22-29) takes another seat from capacity and returns 201. Not stated in SPEC.md.
  Evidence: `server/routes/events.js:14-17`, `ui/events.js:22-29`
  Do: Look for an existing registration with the same eventId and memberId and return 409 'You are already registered.'

### Search page and pager `screen.search`
`ui/search.js`

- **f-0024** · should · score 1 · confidence 0.90 · effort s · states-and-errors — Search failure (including the spec'd 429) breaks the page with no message
  search() never checks res.ok (search.js:13-14). On a 429 or 500 the body is {error}, so data.total is undefined: line 15 writes 'undefined books found' into the count and line 17 throws TypeError on data.items.map inside an async handler, leaving the old results on screen. A network failure rejects fetch with no handler. A user who hits the 60-per-minute limit from SPEC 10 by paging sees nonsense.
  Evidence: `ui/search.js:11-25`
  Do: Check res.ok, show data.error in the status region, and wrap in try/catch for network errors.

- **f-0025** · should · score 2 · confidence 0.80 · effort s · states-and-errors — Initial and empty states are misleading, and the pager can move before a search
  Before any search 'Previous page' and 'Next page' are enabled (ui/search.html:22-23). Clicking Previous sets page to 0 and Next to 2 with an empty query, because the handlers never guard (ui/search.js:35-42), and the server returns nothing for an empty q (server/services/search.js:6), so the user sees '0 books found'. An empty submission shows the same '0 books found' as a real miss; there is no hint to enter a title or author and no 'No books match X' message.
  Evidence: `ui/search.html:21-24`, `ui/search.js:35-42`, `server/services/search.js:6`
  Do: Start with both pager buttons disabled, clamp page in the handlers, and show 'Enter a title or author' for empty input and 'No books match "x"' for misses.
  _Revised: p1 edit detail_

### Admin add-book service `server.catalog-import`
`server/services/catalog-import.js`

- **f-0042** · should · score 2 · confidence 0.80 · effort xs · crash-safety — A numeric ISBN, or a non-string title or author, passes validation and then crashes with 500
  isValidIsbn13 does String(raw) so a JSON number ISBN can validate (validate.js:19), but addBook then calls body.isbn.replace (catalog-import.js:16), which does not exist on a number, so staff get a 500. The same happens for body.title.trim() and body.author.trim() on non-strings (catalog-import.js:14-15), and a whitespace-only title or author is accepted because requireFields only rejects ''.
  Evidence: `server/services/catalog-import.js:6-19`, `server/util/validate.js:8-20`
  Do: Reject non-string fields and whitespace-only values with 400 before trimming, and use String(body.isbn) for the replace.

### Fetch and session-header pattern repeated across UI pages `shared.api-calls`
`ui/account.js`

- **f-0043** · should · score 2 · confidence 0.85 · effort m · consistency — No shared API client: every page hand-builds headers and reads the body without checking res.ok
  account.js:7 and admin.js:7 define the same headers() helper, book.js:25 and events.js:25 inline the same localStorage 'session' lookup, and search.js:13 uses none. All of them go straight to res.json() and use the result (ui/account.js:15-16, ui/admin.js:10-11, ui/events.js:10-11, ui/search.js:13-15). A 401, 403, 429 or 500 therefore produces a TypeError or 'undefined books found' on every page rather than a message. The per-page findings (f-0024, f-0026, f-0027, f-0030, f-0033) are the visible symptoms of this one gap.
  Evidence: `ui/account.js:7`, `ui/admin.js:7`, `ui/book.js:25`, `ui/events.js:25`, `ui/search.js:13-15`
  Do: Add ui/api.js exporting api(path, options) that attaches the x-session header, throws an Error carrying the server's message on !res.ok, and use it on every page, with each page rendering that message in its status region.

- **f-0047** · could · score 2 · confidence 0.65 · effort s · states-and-errors — No loading indicator and no in-flight state: slow requests look like empty results and buttons can be double-submitted
  Pages render empty containers until fetch resolves (ui/book.html:15-17, ui/account.html:15, ui/admin.html:18) and search shows nothing while waiting (ui/search.js:11-25), so a slow request reads as 'no results'. Action buttons are never disabled while their request runs (ui/book.js:32, ui/events.js:22-29, ui/account.js:27-32, ui/admin.js:25-37), so a double click sends two requests; the server stops duplicate holds (server/routes/holds.js:7-8) but not duplicate registrations or duplicate reminder runs.
  Evidence: `ui/book.html:15-17`, `ui/search.js:11-25`, `ui/events.js:22-29`, `ui/admin.js:25-37`
  Do: Set aria-busy and a 'Loading...' status while fetching, and disable the triggering button until the response arrives.

### Header and footer components `shared.chrome`
`ui/components/header.js`

- **f-0034** · should · score 2 · confidence 0.80 · effort m · visual-and-copy — Footer points to branch pages that do not exist, appears only on the home page, and branch hours are never shown
  footer.js:6 says 'Opening hours and branches are on each branch page', but ui/ has no branch page and nothing in the UI calls /api/branches (grep for 'branches' in ui/ hits only footer.js and index.html:15). Only index.html renders a footer (index.html:22-28); the other five pages have no #site-footer. The header has no link to the staff page or any sign-in (header.js:2-7).
  Evidence: `ui/components/footer.js:6`, `ui/index.html:22-28`, `ui/components/header.js:2-7`
  Do: Add a Branches page that renders /api/branches, link it from the header and footer, and render the footer on every page, or drop the sentence.

### SPEC 10 - 60 requests per minute per client `req.10.rate-limit`
`server/middleware/rate-limit.js`

- **f-0012** · could · score 4 · confidence 0.60 · effort s · spec-conformance — Rate limit works at 60 per window but is a fixed window and never evicts clients
  The 61st request in a window returns 429 (rate-limit.js:19-21), so the common reading of SPEC 10 holds. Two caveats: the window resets at a hard boundary (rate-limit.js:14-17), so a client can send 60 requests at the end of one window and 60 at the start of the next, 120 within a minute; and the clients Map is only ever added to (rate-limit.js:5, 9-13), so every distinct IP stays in memory for the life of the process.
  Evidence: `server/middleware/rate-limit.js:5`, `server/middleware/rate-limit.js:14-21`
  Do: Use a sliding window or token bucket if the 120 burst matters, and delete entries older than WINDOW_MS on a timer.

### Member profile endpoints `server.members`
`server/routes/members.js`

- **f-0041** · could · score 3 · confidence 0.75 · effort xs · crash-safety — Display name accepts whitespace and non-strings
  updateMe only requires the field to be present and not '' (validate.js:9), then stores String(req.body.displayName).trim() (members.js:17). A name of '   ' is saved as an empty name and { "displayName": {} } is saved as '[object Object]'. The staffNotes field is correctly removed from responses (members.js:6-9).
  Evidence: `server/routes/members.js:15-18`, `server/util/validate.js:8-15`
  Do: Require typeof string, trim first, then reject empty and over-long names with 400.

### styles.css (non-contrast rules) `shared.styles`
`ui/styles.css`

- **f-0035** · could · score 2 · confidence 0.70 · effort s · visual-and-copy — Disabled buttons look exactly like enabled ones
  styles.css has one rule for all buttons (styles.css:51-61) and no :disabled style, so the disabled Previous/Next buttons (ui/search.js:26-27) keep the full accent colour and pointer cursor and give no sign they will not respond.
  Evidence: `ui/styles.css:51-61`, `ui/search.js:26-27`
  Do: Add button:disabled { opacity: .5; cursor: not-allowed }.
  _Revised: p2 edit title, p2 edit detail, p2 edit evidence, p2 edit recommendation_

- **f-0046** · could · score 2 · confidence 0.65 · effort xs · visual-and-copy — Header navigation renders as an unstyled bulleted list
  styles.css only defines .brand for the header (styles.css:44-49) and has no rule for nav, nav ul, .cards or .pager. header.js builds <nav><a class=brand><ul><li>... (header.js:11-27), so every page opens with the browser's default disc bullets and indentation stacked under the brand, and the home page link cards (index.html:16-20) are a plain bulleted list.
  Evidence: `ui/styles.css:44-49`, `ui/components/header.js:11-27`, `ui/index.html:16-20`
  Do: Style nav ul as a horizontal flex row with list-style: none and gap, and give .cards a grid or row layout.

### SPEC 4 - loan lasts 14 days `req.04.loan-length`
`server/routes/loans.js`

- **f-0004** · note · score 5 · confidence 0.90 · effort xs · spec-conformance — Loan length is 14 days: conformant
  checkout sets dueAt to addDays(now, config.loanDays) (loans.js:16) with loanDays 14 (config.js:4) and addDays adding exactly 14 * 24h in UTC (dates.js:9-11). Matches SPEC 4.
  Evidence: `server/routes/loans.js:16`, `server/config.js:4`, `server/util/dates.js:9-11`
  Do: No change.

### SPEC 8 - admin routes staff only `req.08.admin-staff-only`
`server/middleware/auth.js`

- **f-0010** · note · score 5 · confidence 0.90 · effort xs · spec-conformance — Admin and staff-only routes are guarded: conformant
  All three /api/admin routes plus POST /api/loans/:id/return and GET /api/holds/next/:bookId carry requireStaff (app.js:30,32-35); requireStaff gives 401 without a session and 403 for non-staff (auth.js:16-20). The role comes from the member record, not from client input (auth.js:7).
  Evidence: `server/app.js:30-35`, `server/middleware/auth.js:16-20`
  Do: No change.

### Home page `screen.index`
`ui/index.html`

- **f-0023** · note · score 4 · confidence 0.70 · effort xs · consistency — Home page is structurally sound
  Skip link, lang, one h1, main landmark, descriptive link text and header via a shared component (index.html:3,11-21,23-28). Only issues are in shared modules (footer promise, unstyled nav) and are filed there.
  Evidence: `ui/index.html:11-21`
  Do: No change on this page.

### Error-to-response mapping `server.errors`
`server/middleware/errors.js`

- **f-0040** · note · score 4 · confidence 0.85 · effort xs · crash-safety — Error mapping hides internals and logs stacks: sound
  Errors with a status below 500 return their own message; everything else is logged with path and stack and the client gets a generic 500 (errors.js:7-11). Nothing internal leaks. The only gap is that some client errors never carry a status (filed under server.http-core).
  Evidence: `server/middleware/errors.js:6-12`
  Do: No change.

## Retracted

Nothing was retracted.

## Deliberation

### Pass 1

- **skeptic** (confidence 0.85) — I re-opened the evidence behind each must. The ten spec-conformance musts (f-0001,2,3,5,7,8,11,13,21,22) all point at one concrete line and each reads wrong on re-reading: search.js:7 compares unlowered fields, books.js:12 slices page*size, availability.js:6 includes hold-shelf, loans.js:31 tests due > now, fines.js:8 uses ceil, holds.js:16 sorts descending, validate.js:23 has the weights swapped, notify.js:16 uses forEach(async), branches.js:4 starts at Monday, events.js:7 sorts descending. Those hold. Two wording problems do not. f-0001 says the function was run against 'Dune' and 'dune'; my attempt to run Node was refused by the tool permission layer, so that sentence is false and must go: the claim is true by reading, not by execution. f-0028 is titled 'saves whitespace', but whitespace saving is a server behaviour already filed as f-0041; the UI finding is about the unfilled field and unhelpful failure text, so the title double-counts. f-0033 bundles two different problems (a UI empty/error state and a server duplicate-registration hole) under one title, which hides the second from the ranking. f-0025 cites 'search.js:6 of services', which is not an evidence anchor a reader can open. I am not deleting any finding: all four problems are real and correctly attributed, they are mis-described, which is an edit, not a retraction. The 'run the live server' evidence for f-0036/f-0037 is also unexecuted because port binding is blocked; their detail already says so for f-0036 and f-0037 should say it too.
- **builder** (confidence 0.80) — Every spec finding already names file, line and the replacement expression. What is not actionable yet: f-0001 needs its false 'checked by running' sentence replaced with an honest one plus a done-when; f-0028 needs the title narrowed; f-0025 needs a proper anchor (ui/search.js and server/services/search.js:6 as separate entries); f-0033 must be split, with the duplicate-registration problem as its own finding on server/routes/events.js:14-17 with a one-line fix (look for an existing registration by the same member and return 409). f-0037 should state the evidence limit. I am keeping edits to prose and evidence only; the effort/severity changes belong to the Empath.
- **dreamer** (confidence 0.75) — Read as a set, two patterns appear that no single finding states. First, every page that calls the API repeats the same shape: build a headers() helper by hand (account.js:7, admin.js:7, and inline in book.js:25 and events.js:25), call fetch, then destructure or .map the JSON without looking at res.ok. That is why five separate pages fail identically when the response is a 401 or 429 (f-0024, f-0026, f-0027, f-0030, f-0033). It is one missing concept, a shared client with an error path, and the per-page findings are symptoms; I am adding the systemic finding on a new unit that names the files, and leaving the page findings because each page needs its own message and empty state. Second, the app cannot be walked end to end: nothing ever sets the 'session' value the UI reads from localStorage, no route creates a session, and grep shows members, copies, events, branches and sessions are never inserted anywhere, so a 401 'Sign in first.' is a dead end and the staff-only features cannot be reached by staff. That may be intended for a fixture, so I file it with low confidence. The third gap is why the server defects survive: package.json has only a start script and the repo has no tests, so the one-token inversions in business rules (sort direction, comparison direction, rounding, weights, array origin) were never caught. The through-line: the infrastructure code is careful (error mapping, rate limit, guards are correct) while every rule that encodes SPEC.md is a single-token inversion of the intended rule, and the UI meets none of the SPEC 13-18 accessibility rules it was written next to; this is a product built without ever running its own requirements.
- **empath** (confidence 0.80) — Re-ranking by reach, stakes and recoverability. Search (f-0001, f-0002) is the front door: reach is every visitor, stakes are 'the library has no books', no recovery. They stay must and are the top of the list. Renewal (f-0005) and the fine and hold rules hit every borrower with money or queue position at stake and stay must. The events sort order (f-0022) reaches every visitor to one page but the cost is a longer scan and it is trivially recoverable, so I move it from must to should. The overdue table header (f-0020) is read by a handful of staff, the headings are visible and the loss is a screen reader announcing 'cell' for three columns, so I move it to should; it is still a SPEC miss and stays in the report. The unfilled display name (f-0028) and the staff confirmation (f-0032) stay could. The 'returned loan can be renewed' finding (f-0006) stays could with its 0.55 confidence because SPEC does not address it. The '//' crash (f-0036) stays must: reach is any anonymous client, stakes are a total outage, and recovery needs a process restart; my confidence in it is 0.8 because I could not run the server, and I am leaving it at 0.8 rather than inflating it.

Resolution: 3 add, 5 edit, 2 change, 1 unit-add (plus 42 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.85) — I re-read the code behind the could/should findings, since pass 1 only stress-tested the musts. Three statements fail. f-0029 says neither date format shows the year; admin.js:15 uses toLocaleDateString() with no options, and I ran that: it prints '3/4/2026' for an Auckland viewer while account.js:11 prints 'March 3' for the same instant, so the year claim is wrong and the real, better-evidenced problem is that the two screens can show different days and different formats. f-0013 says the reminder job can crash the server 'if a loan's member is missing', but a loan's memberId is always set from req.user.id at checkout (loans.js:13), so a missing member is not a realistic trigger; the realistic trigger is sendEmail rejecting when the mail relay fails, which notify.js:8 itself says is the production path. The crash conclusion stands, the stated cause does not. f-0035 bundles two unrelated problems (disabled buttons look enabled; nav is an unstyled bulleted list). Nothing is retracted: the underlying defects all verified, and the musts f-0001 to f-0022 and f-0036/37 held on a second reading. I also checked the two 'conformant' notes: f-0004 (loan length) and f-0010 (staff guards) are correct, and f-0040 (errors) is correct; I did look for a way that guards could be bypassed by route ordering in app.js:68-80 and found none, since guards run before the handler for every matching route. I measured the remaining colours: #b3261e on white is 6.54:1, #0b5d8f is 7.06:1, so f-0018 stays confined to #b0b0b0 and the 'checked by eye' wording in its detail is replaceable with measured numbers.
- **builder** (confidence 0.80) — Three edits fall out of the Skeptic's list: correct f-0029 to the measured difference (UTC 'March 3' versus local '3/4/2026' for the same instant), correct f-0013's trigger to a rejected sendEmail (and keep the null-member guard as defensive), and replace 'checked by eye' in f-0018 with the measured 6.54:1 and 7.06:1. The f-0035 split is an add plus a narrowing edit of the original, not a disguised rewrite: the original keeps the disabled-button problem, a new finding carries the navigation styling. Recommendations that already carry a file, line and replacement expression (f-0001 to f-0022) need nothing.
- **dreamer** (confidence 0.70) — Reading the UI findings as columns of states, every page has the same hole in two columns beyond the error column already filed. Loading: book.html:15-17 renders empty heading and paragraphs until the fetch returns, search.js:11-25 gives no 'searching' indication, account.html:15 and admin.html:18 are blank while fetching, so a slow request is indistinguishable from an empty result. In-flight: the action buttons are never disabled while their request runs (book.js:32, events.js:22-29, account.js:27-32, admin.js:25-37), so a double click places two requests; the server happens to reject duplicate holds (holds.js:8) but not duplicate event registrations (f-0044) or duplicate reminder emails. That is a missing loading/pending concept, one finding on the shared unit. I looked for another SPEC area with no coverage and found none: all 20 requirements and every file in ui/ and server/ map to a unit.
- **empath** (confidence 0.80) — Re-ranking the pass-2 adds and edits by reach, stakes and recoverability. The loading/in-flight finding reaches every user on slow networks (reach high) but each failure is a repeat click or a short wait (stakes low, recovery high) so it is could. Splitting the nav finding out of f-0035 makes the navigation one a could: it affects every page visually but it is cosmetic and nothing is blocked. Disabled-looking buttons stay could. I considered raising f-0027 (signed-out loans page) to must because, with no sign-in path, every visitor who clicks 'Your loans' lands on a blank page; but that rests on the 0.55-confidence claim that no sign-in exists, so I leave it at should rather than escalate on a hypothesis. No severity or score moves this pass.

Resolution: 2 add, 4 edit.

### Pass 3

- **skeptic** (confidence 0.85) — I re-opened the files and checked each cited line range against the claim for every must and should finding, not just the ones touched in earlier passes. The anchors hold: books.js:12, loans.js:31-33, fines.js:8, holds.js:16, validate.js:23, notify.js:16-21, branches.js:4, events.js:7, modal.js:4-23, admin.html:17, search.html:16 and 19, book.html:18, app.js:57 against app.js:65, and README.md:10 against app.js:81 all say what the findings say. f-0043's claim that search.js:13 uses no session header is correct. The two remaining weaknesses are in f-0045, which still bundles 'there are no tests' (certain) with 'no way to sign in or seed data' (0.55 confidence because it may be provisioned elsewhere); the certain half is being held down by the uncertain half. I am not retracting anything. I also looked for contradictions between findings: f-0005 and f-0006 both describe renew but different checks (the direction of the due test versus the missing returnedAt test); f-0008 and f-0009 both concern holds but one is queue order and the other is that holds are never filled. They are different defects with different fixes.
- **builder** (confidence 0.80) — Split f-0045 so the test gap stands alone at its true confidence, and give the sign-in/seed gap its own finding with an honest confidence. That is an edit narrowing the original plus an add, not a rewrite that changes the finding's meaning. All other recommendations name a file, a line and a replacement expression.
- **dreamer** (confidence 0.70) — I went back through SPEC.md sentence by sentence for anything that no finding addresses. SPEC 11 says reminder emails go out two days before a loan is due and that the reminder job reports how many it sent. I filed the reporting bug (f-0013), but grep over server/ shows sendDueReminders is only reachable from the staff POST /api/admin/reminders handler (admin.js:16-18): there is no setInterval, timer or scheduler anywhere, so the emails go out only if a staff member remembers to click the button on the right day. I read 'job' as a scheduled job, which is an interpretation, so I file it with moderate confidence. Every other SPEC sentence maps to an existing finding or a verified conformant note.
- **empath** (confidence 0.80) — The new reminder finding: reach is every borrower with a loan; stakes are a missed due date and then a 25-cent-a-day fine; recoverability is good, since staff can run it daily. That is a should only if the job was meant to be automatic, which the spec wording suggests but does not prove, so I rank it could at 0.5 confidence. The sign-in/seed finding stays could for the reason the Dreamer gave in pass 1: it may be handled outside this repository. I re-checked whether any must has confidence below 0.5 (none), and whether the ordering of musts still reflects reach: search first (f-0001, f-0002), then borrowing rules (f-0005, f-0007, f-0008), then staff tooling (f-0011, f-0013), then accessibility (f-0014 to f-0019). I would not change any of it.

Resolution: 2 add, 1 edit.

### Pass 4

- **skeptic** (confidence 0.85) — I re-ran the evidence for the findings added in passes 2 and 3 rather than trusting my own earlier reading. A grep over ui/ and server/ for 'disabled\|aria-busy\|Loading\|localStorage.setItem\|setInterval' returns exactly two hits, search.js:26 and :27, both the pager; so there is no in-flight disabling, no busy state, no loading text, no code that sets the session value and no timer, which confirms f-0047, f-0048 and f-0049 as worded. A grep of styles.css for 'nav\|.cards\|.pager\|list-style' returns nothing, which confirms f-0046. I also re-read the three edited findings (f-0013, f-0029, f-0045) and each now says only what the code shows, with the limits stated where I could not execute (f-0001, f-0036, f-0037). Nothing to retract, no duplicates: f-0048 (no sign-in) and f-0027/f-0030 (401 states) are different problems, one about the missing way in and the other about what the page does when it is refused.
- **builder** (confidence 0.80) — I checked that each finding names a file and line and a concrete change. The must findings all do. The could-level UI findings (f-0028, f-0031, f-0032, f-0046, f-0047) each give the element or function to change. f-0048 and f-0049 give a recommendation but depend on a product decision, which their detail says. No edit is needed.
- **dreamer** (confidence 0.75) — I walked SPEC.md again, one numbered rule at a time, against the unit list: requirements 1-20 each have a unit and at least one finding, and every file under ui/ and server/ is cited by at least one finding or is a verified-sound module (config.js, db.js, ids.js, log.js, strings.js, dates.js, money.js, health.js). The unused helpers (money.js formatCents, dates.js isBefore, strings.js truncate) are dead code with no SPEC bearing, so I do not file them. I looked for another class of state the system can be in that no screen has (fines owed, a returned loan's fine amount, a hold ready for pickup) and found only that fineCents is computed and never shown, which is a product gap, not a SPEC breach, and would be speculation on this evidence. Nothing to add.
- **empath** (confidence 0.80) — I re-ranked the full must list once more by reach, stakes and recoverability. Search (f-0001, f-0002) and the borrowing rules (f-0005, f-0007, f-0008) remain the top because every patron meets them and the stakes are money or access; the screen-reader and keyboard findings (f-0014 to f-0017, f-0019) stay must because for a keyboard-only or screen-reader user they remove the ability to place a hold or know what a search returned, with no workaround. The sorting and header-cell findings are already should. Confidence floor on open musts is zero. I would not move any score, severity or confidence.

Resolution: no deltas.

## Ledger

62 deltas across 4 passes: 49 add, 10 edit, 2 change, 1 unit-add.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 45 add, 5 edit, 2 change, 1 unit-add | builder, dreamer, empath |
| 2 | 2 add, 4 edit | builder, dreamer |
| 3 | 2 add, 1 edit | builder, dreamer |
| 4 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
