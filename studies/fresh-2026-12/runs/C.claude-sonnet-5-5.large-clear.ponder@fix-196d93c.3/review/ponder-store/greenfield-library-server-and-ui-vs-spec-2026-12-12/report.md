# Ponder — Greenfield Library server and UI vs SPEC.md

`greenfield-library-server-and-ui-vs-spec-2026-12-12` · lens **code** · status **converged** · 4 passes of a 4-pass budget · generated 2026-12-12T02:01:02.745Z

| | |
|---|---|
| Subject | Greenfield Library server and UI vs SPEC.md |
| Lens | code — unit = file, 6 dimensions |
| Project | `$WS` |
| Passes | 4 run · min 2 · max 4 |
| Coverage | 1.00 — 42 of 42 files graded |
| Findings | 57 total · 56 open · 0 resolved · 0 deferred · 1 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.07 | 0.11 | 0.00 | 0.04 | 0 | 0.00 | 4 | continue (default) | continue |
| 3 | 1.00 | 0.00 | 0.00 | 0.00 | 0.03 | 1 | 0.00 | 4 | continue (default) | continue |
| 4 | 1.00 | 0.04 | 0.04 | 0.00 | 0.01 | 0 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

None. Every decision followed the engine's advice.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.40 | — | — | Pass 1 will cover spec-breaking server logic (paging, search case, renew, fines, holds, events, branches, reminders, ISBN) and UI a11y gaps; expect pass 2 to find missed boundary/error-path issues and trim echoes. |
| 2 | 0.15 | 0.11 | 0.04 | Pass 2 re-opens renew/returned loans, CSS disabled and nav styling, rate-limit window boundary and null JSON body; expect 4-5 small adds and one or two edits, no deletions of must findings. |
| 3 | 0.03 | 0.00 | 0.03 | Pass 3 re-verifies every cited line range against the files and the repro outputs; expect at most a wording edit, no new ground. |
| 4 | 0.05 | 0.04 | 0.01 | Pass 4 records two small could-level adds found on a fresh re-read of search.js and catalog-import.js; must-level set unchanged. |

## Coverage

42 files enumerated, 42 graded.

## Findings

### server/routes/books.js `u10`
`server/routes/books.js`

- **f-0001** · must · score 1 · confidence 0.98 · effort xs · boundary-conditions — Paging skips the first page: offset is page*size, not (page-1)*size
  SPEC 2 says page starts at 1. listBooks slices results from page*size, so page=1 returns items 20-39 and the first 20 matches are unreachable. Reproduced by calling listBooks with 25 matching books and page=1: it returned 5 items (zz20..zz24) with total 25. A result set of 20 or fewer shows an empty first page while total says otherwise. The UI (search.js:9,13) starts at page 1, so every first search is wrong.
  Evidence: `server/routes/books.js:9-12`, `ui/search.js:9,13`
  Do: Slice from (page - 1) * size to (page - 1) * size + size. Done when page=1&size=20 over 25 results returns the first 20 and page=2 returns the last 5.

### server/routes/branches.js `u11`
`server/routes/branches.js`

- **f-0010** · must · score 1 · confidence 0.98 · effort xs · correctness — Branch hours map weekday numbers to the wrong names
  SPEC 19: stored hours use JavaScript weekday numbers (Sunday = 0); display the matching name. DAY_NAMES starts at 'Monday', so day 0 renders as Monday and every day is off by one (Sunday shows as Saturday). Reproduced: {day:0} returned 'Monday'. The UI has no branch page yet, so any consumer of /api/branches inherits the error.
  Evidence: `server/routes/branches.js:4`, `server/routes/branches.js:9`
  Do: Start the array at 'Sunday'. Done when day 0 = Sunday and day 6 = Saturday.

### server/routes/events.js `u12`
`server/routes/events.js`

- **f-0008** · must · score 1 · confidence 0.98 · effort xs · correctness — Upcoming events are sorted latest first
  SPEC 20: upcoming events are ordered from soonest to latest. listEvents sorts with b.startsAt.localeCompare(a.startsAt) (descending). Reproduced: events starting in 1 day and 9 days came back as ['later', 'soon']. The UI renders the list in server order (events.js:12-13).
  Evidence: `server/routes/events.js:5-7`, `ui/events.js:12-13`
  Do: Sort ascending: a.startsAt.localeCompare(b.startsAt). Done when the nearest event is first.

- **f-0009** · should · score 2 · confidence 0.85 · effort xs · state-and-concurrency — A member can register for the same event repeatedly and fill its capacity
  register only compares the registration count with event.capacity; it never checks whether req.user.id is already registered. One member posting N times takes N seats, and the full-event 409 then locks out real members. Not stated in SPEC.md, but it breaks the capacity rule the route itself implements.
  Evidence: `server/routes/events.js:14-16`
  Do: Return 409 'You are already registered.' when a registration with the same eventId and memberId exists. Done when a second POST by the same member returns 409 and the count is unchanged.

### server/routes/holds.js `u14`
`server/routes/holds.js`

- **f-0006** · must · score 1 · confidence 0.98 · effort xs · correctness — Hold queue is ordered newest first, so holds are not first come, first served
  SPEC 7: holds are served first come, first served. queueFor sorts by b.createdAt.localeCompare(a.createdAt), i.e. descending, so the most recent hold is first. Reproduced: holds created at :01 and :02 come back as [:02, :01]. nextHolder (line 21) hands staff the newest member, and placeHold reports position from the same list (line 10), so a first-in member is told they are last.
  Evidence: `server/routes/holds.js:15-17`, `server/routes/holds.js:10`, `server/routes/holds.js:21`
  Do: Sort ascending (a.createdAt.localeCompare(b.createdAt)), with the id as a tiebreaker for same-millisecond holds. Done when the oldest hold is first and a new hold's position equals queue length.

- **f-0007** · should · score 2 · confidence 0.50 · effort m · state-and-concurrency — Holds are never filled and no copy ever moves to the hold shelf
  Nothing in the server sets a hold's filledAt or a copy's state to 'hold-shelf' (grep over server/: only reads at holds.js:7,15 and availability.js:4,6). giveBack puts every returned copy straight back to 'shelf' (loans.js:47) even when a hold is waiting, so a returned book can be checked out by anyone and the queue never advances. This is an inference from SPEC 3 and 7, which presuppose holds being served; it may be intended to be done by staff elsewhere, hence the moderate confidence.
  Evidence: `server/routes/loans.js:46-47`, `server/routes/holds.js:7,15`, `server/services/availability.js:4-6`
  Do: On return, if queueFor(bookId) is non-empty, set the copy to 'hold-shelf' and record the member on the first hold; mark filledAt at checkout. Confirm the intended flow with the spec owner first.

### server/routes/loans.js `u15`
`server/routes/loans.js`

- **f-0004** · must · score 1 · confidence 0.98 · effort xs · correctness — Renew check is inverted: only overdue loans can be renewed
  SPEC 5: a loan can be renewed once, only before it is due; overdue loans cannot be renewed. renew rejects with 'Overdue loans cannot be renewed.' when due > now, i.e. when the loan is NOT overdue, and lets overdue loans through. Reproduced: a loan due in 5 days returned the overdue error; a loan 5 days past due returned 200 and was extended 14 days. Because giveBack computes the fine from the new dueAt, a renewed overdue loan also pays a smaller fine or none.
  Evidence: `server/routes/loans.js:31-33`
  Do: Reject when due <= now (overdue). Done when a not-yet-due loan renews once with 200, a second renew gets 409, and an overdue loan gets 409 with the overdue message.
  _Revised: p1 edit detail_

- **f-0052** · could · score 3 · confidence 0.80 · effort xs · state-and-concurrency — A returned loan can still be renewed
  renew looks up the loan by id and member but never checks loan.returnedAt. Once the comparator is fixed, POST /api/loans/:id/renew on a returned, not-yet-due loan returns 200, increments renewals and moves dueAt forward on a book the member no longer holds; a returned overdue loan gets the misleading 'Overdue loans cannot be renewed.' The UI only lists open loans (loans.js:51-53), so this needs a direct API call.
  Evidence: `server/routes/loans.js:23-39`, `server/routes/loans.js:51-53`
  Do: Return 404 'No such loan.' when loan.returnedAt is set. Done when renewing a returned loan returns 404 and leaves dueAt unchanged.

### server/services/availability.js `u17`
`server/services/availability.js`

- **f-0003** · must · score 1 · confidence 0.95 · effort xs · correctness — Copies waiting on the hold shelf are counted as available
  SPEC 3: copies waiting on the hold shelf for someone else are not available. availableCopies counts state 'shelf' OR 'hold-shelf'. Reproduced: a book with a single hold-shelf copy returns availableCopies = 1; getBook (books.js:21) then shows '1 of 1 copies available' on the book page (book.js:19) while the copy is reserved for another member. Only 'shelf' should count.
  Evidence: `server/services/availability.js:6`, `server/routes/books.js:21`, `ui/book.js:19`
  Do: Filter on c.state === 'shelf' only; keep totalCopies as is. Done when a book whose only copy is on the hold shelf reports 0 available.

### server/services/fines.js `u19`
`server/services/fines.js`

- **f-0005** · must · score 1 · confidence 0.98 · effort xs · correctness — Fines round partial days up instead of charging full days only
  SPEC 6: 25 cents per full day late; returning a few hours late costs nothing. fineFor uses Math.ceil(lateMs / DAY_MS). Reproduced: 3 hours late returns 25 cents (expected 0), 25 hours late returns 50 cents (expected 25). The cap at 1000 cents is correct.
  Evidence: `server/services/fines.js:6-9`
  Do: Use Math.floor(lateMs / DAY_MS). Done when 3h late = 0, 25h late = 25 cents, 100 days late = 1000 cents.

### server/services/notify.js `u20`
`server/services/notify.js`

- **f-0011** · must · score 1 · confidence 0.98 · effort xs · correctness — Reminder job always reports sent: 0 and does not wait for the emails
  SPEC 11: the job reports how many emails it actually sent. sendDueReminders uses due.forEach(async ...) which does not await the callbacks, then returns { sent } straight away, before any increment runs. Reproduced with 3 loans due in two days: result { sent: 0 }. The admin UI (admin.js:36) therefore always shows 'Sent 0 reminders.' and a failed sendEmail becomes an unhandled promise rejection that can terminate the process.
  Evidence: `server/services/notify.js:15-21`, `ui/admin.js:36`
  Do: Use for (const loan of due) with await and try/catch per email, counting only successes. Done when 3 due loans return sent: 3 and a throwing sendEmail is counted as not sent without crashing.

- **f-0012** · should · score 2 · confidence 0.55 · effort m · state-and-concurrency — Nothing schedules the reminder job and each run re-emails everyone
  No setInterval, cron or timer exists in server/ or ui/ (grep), so reminders only go out if a staff member clicks the admin button. sendDueReminders also records nothing on the loan, so every run for the same due date sends the same emails again; a double click or a second staff member duplicates all reminders. SPEC 11 says reminders go out two days before due. Moderate confidence because an external scheduler might call POST /api/admin/reminders.
  Evidence: `server/services/notify.js:12-21`, `server/routes/admin.js:16-18`, `ui/admin.html:30`
  Do: Mark loans with reminderSentAt and skip them next run; add a daily timer or document the external caller. Done when two consecutive runs send each reminder once.

### server/services/search.js `u21`
`server/services/search.js`

- **f-0002** · must · score 1 · confidence 0.98 · effort xs · correctness — Search is only case-insensitive for the query; stored titles and authors are not lowercased
  SPEC 1: titles and authors match case-insensitively. searchBooks lowercases the query but compares it with book.title.includes(q) and book.author.includes(q) using the stored mixed-case text. Reproduced: with books 'Dune' / 'Frank Herbert' and 'dune messiah', searching 'dune' or 'DUNE' returns only 'dune messiah'; 'Dune' (capital D) is never matched, because the lowercased query can never equal text containing a capital letter. catalog-import.js:14-15 stores titles as typed, so real titles are normally capitalised.
  Evidence: `server/services/search.js:5-7`, `server/services/catalog-import.js:14-15`
  Do: Compare book.title.toLowerCase().includes(q) and book.author.toLowerCase().includes(q). Done when 'dune', 'DUNE' and 'Dune' all return both books.

### server/util/validate.js `u27`
`server/util/validate.js`

- **f-0013** · must · score 1 · confidence 0.98 · effort xs · correctness — ISBN-13 check digit weights are reversed, so valid ISBNs are rejected
  SPEC 9: ISBN-13 check digit is verified. The weights must be 1 for even positions and 3 for odd; the code uses i % 2 === 1 ? 1 : 3, the opposite. Reproduced: 9780131103627, 9780134685991 and 9781492052197 are valid by the standard algorithm and all return false here. The widely quoted 9780306406157 only passes by coincidence (both weightings give the same check digit). Staff cannot add most real books.
  Evidence: `server/util/validate.js:22-26`, `server/services/catalog-import.js:8`
  Do: Use i % 2 === 0 ? 1 : 3. Done when the three ISBNs above validate and the same numbers with a changed last digit are rejected.

### ui/account.js `u29`
`ui/account.js`

- **f-0026** · must · score 1 · confidence 0.97 · effort xs · correctness — Overdue loans are marked by colour only, never with the word 'Overdue'
  SPEC 17: overdue loans say 'Overdue' in words. loadLoans computes overdue and only changes the class to loan--overdue (red text); the label is the same '<title>, due <date>' string. Colour-blind and screen reader users cannot tell which of their loans are overdue.
  Evidence: `ui/account.js:21-23`, `ui/styles.css:68-70`
  Do: Add visible text, for example '<title>, due 3 March: Overdue', and keep the colour. Done when an overdue loan reads 'Overdue' in text.
  _Revised: p1 edit detail_

- **f-0027** · should · score 2 · confidence 0.90 · effort s · error-handling — Failed requests crash the page scripts and leave a blank screen with no message
  Each page reads the JSON and uses it without checking res.ok: account.js:15-16 (loans.map on undefined when signed out or rate limited gives a TypeError), admin.js:10-11 (overdue.map for a non-staff user's 403), events.js:10-11 and search.js:13-15 (data.items.map after a 429 or 500). The error body {error} is ignored, a signed-out visitor sees an empty Your loans page with no 'Sign in' hint, and the rate limit in SPEC 10 shows up to users as silent breakage. There is also no catch around network failure.
  Evidence: `ui/account.js:15-16`, `ui/admin.js:10-11`, `ui/events.js:10-11`, `ui/search.js:13-15`
  Do: Check res.ok, show the server's message in an alert region (role="alert") and wrap fetches in try/catch for offline. Done when a 401, 429 and offline each show a readable message and no uncaught exception occurs.

- **f-0028** · could · score 3 · confidence 0.80 · effort xs · correctness — Display name field starts empty and is never loaded from the account
  The profile form is labelled but account.js never calls GET /api/me, so the input is empty even when a name is saved; saving without typing sends '' (rejected) and the user sees only 'Could not save your name.' with no reason.
  Evidence: `ui/account.js:39-44`, `ui/account.html:17-21`
  Do: Fetch /api/me on load and set the input value; show the server error text on failure. Done when the saved name is shown on load.

### server/app.js `u3`
`server/app.js`

- **f-0016** · must · score 1 · confidence 0.85 · effort s · correctness — The server does not serve the UI, so the README's run instructions give a JSON 404
  README.md:10 says to run node server/app.js and open http://localhost:8080/. app.js only routes /api/* (lines 18-36) and answers everything else with the JSON 404 at line 81; there is no static file handling anywhere in server/ (grep for readFile, createReadStream, static returned nothing). The pages call relative /api/... URLs (e.g. ui/search.js:13), which only work if the UI is served from the same origin. I could not run the server here (local port binding is blocked in this sandbox), so this rests on reading the code.
  Evidence: `server/app.js:18-36`, `server/app.js:81`, `server/app.js:87-93`, `README.md:10`, `ui/search.js:13`
  Do: Serve ui/ for non-/api GET paths with correct content types and path-traversal protection (or document a separate static host plus proxy). Done when GET / returns index.html and /styles.css returns text/css.

- **f-0017** · should · score 2 · confidence 0.85 · effort xs · error-handling — Malformed JSON or a bad percent-escape returns 500 and is logged as a server bug
  readBody does JSON.parse(text) with no handling, match() calls decodeURIComponent(got[i]) on raw segments, and a body of 'null' (truthy text) parses to null so handlers that read req.body.bookId or req.body.copyId throw TypeError. A body of '{bad', a path such as /api/books/%E0 or 'null' therefore has no .status, so toResponse (errors.js:7-11) logs an error with a stack and returns 'Something went wrong on our side.' (500). These are client mistakes and should be 400. The body is also parsed before the auth guards (line 73 vs 75-78), so an anonymous client with bad JSON gets 500 instead of 401. Based on code reading; the live server could not be run in this sandbox.
  Evidence: `server/app.js:44`, `server/app.js:50-54`, `server/app.js:73-78`, `server/middleware/errors.js:7-11`, `server/routes/holds.js:5`, `server/routes/loans.js:8`
  Do: Catch the parse and decode failures and throw errors with status 400, reject bodies that are not plain objects, and read the body after guards that need none. Done when POST /api/loans with '{bad' or 'null' returns 400 'Invalid JSON.' and nothing is logged at error level.
  _Revised: p2 edit detail, p2 edit evidence, p2 edit recommendation_

### ui/admin.html `u30`
`ui/admin.html`

- **f-0029** · must · score 1 · confidence 0.97 · effort xs · correctness — Overdue table has no header cells
  SPEC 18: data tables use header cells. The header row is <tr><td>Title</td><td>Member</td><td>Due</td></tr>, so assistive technology exposes no column headers; there is also no <thead> or caption, and the body rows are added to a separate tbody.
  Evidence: `ui/admin.html:16-19`
  Do: Use <thead><tr><th scope="col">Title</th><th scope="col">Member</th><th scope="col">Due</th></tr></thead> and a caption. Done when a screen reader announces the column header for each cell.

### ui/book.html `u32`
`ui/book.html`

- **f-0024** · must · score 1 · confidence 0.98 · effort xs · correctness — 'Place hold' is a <span>, unreachable and inoperable by keyboard
  SPEC 14: every action works with the keyboard alone. #place-hold is <span class="button"> with a click listener (book.js:32). A span is not focusable, has no role and does not respond to Enter or Space, so keyboard and screen reader users cannot place a hold at all.
  Evidence: `ui/book.html:18`, `ui/book.js:32`
  Do: Change to <button type="button" id="place-hold">Place hold</button> (the global button style already applies). Done when Tab reaches it and Enter/Space opens the hold confirmation.

### ui/modal.js `u39`
`ui/modal.js`

- **f-0021** · must · score 1 · confidence 0.97 · effort s · correctness — Dialog does not take, hold or return focus and does not close on Escape
  SPEC 15: dialogs move focus inside, keep it there, and close on Escape. openDialog appends the markup and never calls focus(), has no keydown handler, no focus trap and does not restore focus to the opener on close. A keyboard user who presses Renew, Save, Add book or Register stays on the button behind the backdrop; Tab walks the page underneath and the message is not announced. Repeated actions also stack dialogs.
  Evidence: `ui/modal.js:4-23`, `ui/account.js:30`, `ui/admin.js:30`, `ui/events.js:28`
  Do: Remember document.activeElement, focus the Close button on open, trap Tab within the dialog, close on Escape and Close (restoring focus), and replace any existing dialog first. Done when Enter on 'Renew' leads to focus on Close, Tab cycles inside, Escape closes and focus returns to Renew.

### ui/search.html `u40`
`ui/search.html`

- **f-0022** · must · score 1 · confidence 0.97 · effort xs · correctness — Search box has no visible label, only a placeholder
  SPEC 12: every form control has a visible label. #q has a placeholder 'Title or author' and no <label>, aria-label or aria-labelledby; the placeholder disappears on typing and is not a label. The account and admin forms do label their inputs.
  Evidence: `ui/search.html:15-18`
  Do: Add <label for="q">Title or author</label> before the input. Done when the label is visible with text entered and the input has an accessible name.

- **f-0023** · must · score 1 · confidence 0.97 · effort xs · correctness — Result count is not announced to screen reader users
  SPEC 13: when results change the new count is announced. #result-count is a plain <p> with no role="status" or aria-live, and search.js rewrites its text (line 15) and replaces the list without moving focus, so a screen reader user hears nothing after submitting a search or changing page.
  Evidence: `ui/search.html:19`, `ui/search.js:15`
  Do: Make it <p id="result-count" role="status"> (polite live region). Done when a screen reader announces '25 books found' after each search.

### ui/styles.css `u42`
`ui/styles.css`

- **f-0025** · must · score 1 · confidence 0.97 · effort xs · correctness — Loan text uses #b0b0b0 on white, 2.17:1 contrast
  SPEC 16: body text at least 4.5:1. --muted is #b0b0b0 and .loan sets color: var(--muted), so every non-overdue loan line on the account page is 2.17:1 on #ffffff (computed from the WCAG luminance formula). The overdue colour #b3261e is 6.54:1 and body ink 15.8:1, so the on-time loans are the least readable text on the page.
  Evidence: `ui/styles.css:7`, `ui/styles.css:63-66`
  Do: Use a muted colour of at least 4.5:1, for example #595959 (7.0:1), or inherit --ink for .loan. Done when the computed ratio is at least 4.5:1.

- **f-0053** · should · score 2 · confidence 0.75 · effort xs · correctness — Disabled buttons look identical to enabled ones
  The shared rule sets background var(--accent), color #fff, border 0 and cursor pointer on every button, and styles.css has no :disabled rule (grep for 'disabled' in styles.css finds nothing). Author backgrounds override the browser's disabled styling, so Previous and Next on the search page, which search.js:26-27 disables on the first and last page, still look clickable; the cursor stays a pointer and a click does nothing.
  Evidence: `ui/styles.css:51-61`, `ui/search.js:26-27`
  Do: Add button:disabled { background: #6b7280; cursor: not-allowed; } at 4.5:1 or better against white text. Done when a disabled pager button is visibly different from an enabled one.

- **f-0054** · could · score 3 · confidence 0.70 · effort xs · maintainability — Header navigation is unstyled and the current page has no visual marker
  styles.css (105 lines) contains no rule for nav, nav ul, nav li, .cards or .pager. header.js builds a <nav> with a <ul> of links, so every page shows the brand link followed by a default bulleted vertical list. header.js:23 sets aria-current='page' but nothing styles [aria-current], so sighted users get no cue which page they are on. The 'cards' list on index.html is likewise a plain bulleted list.
  Evidence: `ui/styles.css:1-105`, `ui/components/header.js:17-26`, `ui/index.html:16-20`
  Do: Add nav ul { display: flex; gap: 1rem; list-style: none; padding: 0; } and a [aria-current="page"] rule (underline or bold, not colour alone). Done when the header is one row with the active page marked.

### package.json `u1`
`package.json`

- **f-0051** · should · score 2 · confidence 0.75 · effort m · maintainability — Through-line: no test or script ever compared the code with SPEC.md
  config.js carries every SPEC number correctly and the structure is clean, yet 12 server rules are broken by one-token slips (books.js:12 offset, fines.js:8 ceil, loans.js:31 comparison, holds.js:16 and events.js:7 sort direction, branches.js:4 day list, notify.js:16 forEach(async), validate.js:23 weights, search.js:7 casing, availability.js:6 hold-shelf) and each of SPEC 13-18 fails in a separate UI file. package.json defines only a start script and the folder contains no test file. Each bug is one line and each would be caught by a test written from the numbered requirement.
  Evidence: `package.json:6-8`, `server/config.js:3-11`, `server/routes/books.js:12`, `server/services/fines.js:8`
  Do: Add node:test cases, one per SPEC 1-11 and 19-20 (pure functions first: fineFor, isValidIsbn13, searchBooks, queueFor, listBooks paging) and an axe or DOM check for 12-18, and add an npm test script. Done when each fixed bug has a test that failed before the fix.

- **f-0037** · note · score 4 · confidence 0.90 · effort xs · maintainability — package.json is minimal and consistent
  ES modules ('type: module') match the import syntax used throughout, and the start script runs the entry point named in the README. No dependencies are needed.
  Evidence: `package.json:5-8`
  Do: No change.

### ui/admin.js `u31`
`ui/admin.js`

- **f-0030** · should · score 2 · confidence 0.80 · effort s · correctness — Overdue table shows opaque member ids and has no empty message
  The Member column is loan.memberId (for example 'me_3f9a...') because the API returns only ids, so staff cannot tell who to contact. When nothing is overdue the table body is simply empty with no 'No overdue loans' row.
  Evidence: `ui/admin.js:15`, `server/routes/admin.js:12-13`
  Do: Return member name and email in the overdue report and render a 'No overdue loans' row. Done when each row shows a person's name.
  _Revised: p1 edit title, p2 change severity, p2 change score_

### ui/components/footer.js `u34`
`ui/components/footer.js`

- **f-0031** · should · score 2 · confidence 0.85 · effort m · correctness — Footer points to branch pages that do not exist
  The footer says 'Opening hours and branches are on each branch page', but no UI file fetches /api/branches or renders a branch page (grep for 'branch' in ui/ finds only this footer and a sentence on index.html), so SPEC 19's weekday display is unreachable for visitors. The footer is also rendered only by index.html; the other five pages never call renderFooter.
  Evidence: `ui/components/footer.js:6`, `ui/index.html:22-27`, `ui/account.js:5`
  Do: Add a branches page that lists hours with day names from /api/branches and link it, or remove the sentence; render the footer on every page. Done when the footer's claim is true on all pages.

### server/middleware/auth.js `u6`
`server/middleware/auth.js`

- **f-0019** · should · score 2 · confidence 0.65 · effort m · correctness — No code path creates a session, so every member and staff route returns 401
  loadUser looks up get('sessions', token), but nothing writes the 'sessions' collection (grep: auth.js:6 is the only mention), there is no login route in app.js:18-36, and the UI never stores a token (no localStorage.setItem anywhere; pages only read 'session'). The in-memory store also starts empty (db.js:5-10) and no route creates copies (grep for inserts of 'copies' finds none; admin 'Add a book' creates a book with 0 of 0 copies), so checkout cannot succeed. As shipped, requireMember/requireStaff always answer 401, so loans, holds, events, account and admin cannot be used. Confidence is moderate because a deployment or test harness may seed the store; the spec is silent on sign-in.
  Evidence: `server/middleware/auth.js:4-9`, `server/app.js:18-36`, `server/db.js:5-10`, `server/services/catalog-import.js:13-18`, `server/routes/loans.js:8-9`, `ui/account.js:7`
  Do: Add a sign-in route that creates a session and a seed or import step for members and books, or document how the store is seeded. Done when a fresh start can sign in and reach /api/loans.
  _Revised: p1 edit detail, p1 edit evidence_

### server/routes/members.js `u16`
`server/routes/members.js`

- **f-0015** · could · score 3 · confidence 0.90 · effort xs · boundary-conditions — Whitespace-only display name is accepted and saved as an empty name
  requireFields rejects only '' so '   ' passes, then String(...).trim() stores ''. A member can blank their name shown to staff.
  Evidence: `server/routes/members.js:16-17`, `server/util/validate.js:9`
  Do: Trim before validating and return 400 if the result is empty. Done when '   ' returns 400 and the stored name is unchanged.

### server/services/catalog-import.js `u18`
`server/services/catalog-import.js`

- **f-0014** · could · score 3 · confidence 0.90 · effort xs · boundary-conditions — Non-string or blank title, author and isbn produce a 500 or an empty book instead of a 400
  requireFields only rejects undefined and ''. addBook then calls body.title.trim(), body.author.trim() and body.isbn.replace(). Reproduced: a numeric isbn 9780306406157 passes isValidIsbn13 (it uses String(raw)) then throws TypeError, returned as a generic 500 and logged as a bug. A whitespace-only title or author passes requireFields and is stored as ''.
  Evidence: `server/services/catalog-import.js:7-18`, `server/util/validate.js:8-15`
  Do: Reject non-strings and trimmed-empty values with status 400 before trimming. Done when numeric isbn and '   ' title both return 400 with a field message.
  _Revised: p1 change severity, p1 change score_

- **f-0057** · could · score 3 · confidence 0.75 · effort xs · state-and-concurrency — Adding the same ISBN twice creates a duplicate book
  addBook validates the ISBN and inserts; it never looks for an existing book with the same normalised isbn. admin.js:25-31 also leaves the form filled after success, so pressing Add book again (or double-clicking) inserts a second record with a different id and the catalogue then shows two entries for one book. Not stated in SPEC.md. Found by reading; not run.
  Evidence: `server/services/catalog-import.js:6-18`, `ui/admin.js:25-31`
  Do: Return 409 'That ISBN is already in the catalogue.' when a book with the same isbn exists, and call event.target.reset() after a successful add. Done when a second POST with the same ISBN returns 409.

### ui/book.js `u33`
`ui/book.js`

- **f-0035** · could · score 3 · confidence 0.80 · effort xs · error-handling — Unknown book still shows a live 'Place hold' button and blank details
  When the book lookup fails, load() only sets the heading to 'Book not found' and returns; the author and availability lines stay empty and the Place hold button remains, so a hold request goes out for a missing id and the user sees only a generic server message. A signed-out user placing a hold gets 'Sign in first.' with no way to sign in.
  Evidence: `ui/book.js:11-14`, `ui/book.html:14-19`, `ui/book.js:29`
  Do: Hide the article controls on failure and link back to search. Done when /book.html?id=unknown shows only the not-found message and a link.

### ui/components/header.js `u35`
`ui/components/header.js`

- **f-0032** · could · score 3 · confidence 0.80 · effort xs · correctness — Staff page admin.html is not linked from any page
  The header links Home, Search, Your loans and What's on only; grep finds no reference to admin.html in ui/, server/ or README.md. Staff must type the URL, and the page is shown to everyone who finds it (its API calls then fail, see the error-handling finding).
  Evidence: `ui/components/header.js:2-7`
  Do: Show a 'Staff' link when /api/me returns role 'staff'. Done when a staff session shows the link and a member session does not.

### ui/events.js `u37`
`ui/events.js`

- **f-0033** · could · score 2 · confidence 0.80 · effort s · boundary-conditions — Empty lists render as blank space
  When there are no upcoming events events.js replaces the list with nothing, so the page is just a heading; account.js does the same for no loans, and an empty search query makes the server return no results (search.js:6) which the page reports as '0 books found' with no guidance.
  Evidence: `ui/events.js:11-13`, `ui/account.js:18-19`, `ui/search.js:15`, `server/services/search.js:6`
  Do: Render a sentence for each empty case, for example 'No upcoming events', 'You have no loans', 'Type a title or author'. Done when each empty case shows text.

### ui/search.js `u41`
`ui/search.js`

- **f-0034** · could · score 3 · confidence 0.80 · effort xs · boundary-conditions — Pager buttons are enabled before any search
  The Previous and Next buttons are enabled in the HTML and only updated after a search runs. Clicking Next on a fresh page sends page=2 with an empty query and shows '0 books found' with Previous enabled.
  Evidence: `ui/search.html:22-24`, `ui/search.js:26-27,39-42`
  Do: Mark both buttons disabled in the markup until the first result arrives. Done when a fresh page has both disabled.

- **f-0056** · could · score 3 · confidence 0.80 · effort xs · state-and-concurrency — Previous/Next page use the text currently in the search box, not the query that produced the results
  search() reads form.elements.q.value each time it runs, including from the Previous and Next click handlers. If a user edits the box after a search and presses Next page, the request is page N of the new text while the list on screen and the count belong to the old query, and the announced count changes without the user having submitted. Found by reading; not run in a browser.
  Evidence: `ui/search.js:11-13`, `ui/search.js:35-42`
  Do: Store the query on submit (let query) and use it in search(). Done when editing the box and pressing Next keeps paging the previous query.

### server/middleware/rate-limit.js `u8`
`server/middleware/rate-limit.js`

- **f-0020** · could · score 3 · confidence 0.80 · effort xs · resource-lifecycle — Rate-limit table never evicts entries
  clients is a Map keyed by IP that only ever grows; expired windows are reset in place but never deleted. Memory grows with every distinct address seen. The limit itself matches SPEC 10 (the 61st request in a window gets 429).
  Evidence: `server/middleware/rate-limit.js:5-17`
  Do: Delete entries whose window has expired (periodic sweep with an unref'd timer, or on access). Done when the Map size returns to 0 after the window with no traffic.

- **f-0055** · could · score 3 · confidence 0.45 · effort s · boundary-conditions — Fixed window lets a client send up to 120 requests in a short span (hypothesis)
  Each client has { start, count }; the window resets only when now - start exceeds 60 seconds. A client can send 60 requests just before the reset and 60 straight after, so 120 requests fall inside a few milliseconds while each fixed window still shows 60. Whether this breaks SPEC 10 ('at most 60 API requests per minute') depends on whether a sliding minute is meant; I have not exercised it, so this is a hypothesis.
  Evidence: `server/middleware/rate-limit.js:14-21`
  Do: If strict, keep a timestamp list per client and count entries in the last 60 seconds; otherwise record in SPEC.md that the limit is per fixed window. Done when either the test for 61 requests in any 60 seconds passes or the spec states the window.

### server/routes/health.js `u13`
`server/routes/health.js`

- **f-0042** · note · score 4 · confidence 0.90 · effort xs · correctness — Health endpoint is trivial and correct
  Returns ok and uptime seconds computed from module start; no dependencies and no side effects.
  Evidence: `server/routes/health.js:4-6`
  Do: No change.

### README.md `u2`
`README.md`

- **f-0036** · note · score 3 · confidence 0.85 · effort xs · correctness — README is accurate about structure but its run instruction does not hold
  The description of server/ (built-in http, in-memory store), ui/ (plain HTML/CSS/ES modules) and SPEC.md matches the code. The final instruction to open http://localhost:8080/ fails because the server does not serve the UI; that is recorded once against server/app.js.
  Evidence: `README.md:6-10`, `server/app.js:81`
  Do: Fix with the app.js finding; no separate change.

### server/util/dates.js `u22`
`server/util/dates.js`

- **f-0043** · note · score 4 · confidence 0.85 · effort xs · correctness — Date helpers are correct for UTC arithmetic
  addDays adds whole 24-hour UTC days, startOfDayUTC truncates by UTC fields, consistent with the comment that due dates are UTC instants. isBefore is unused but harmless.
  Evidence: `server/util/dates.js:2-15`
  Do: No change.

### server/util/ids.js `u23`
`server/util/ids.js`

- **f-0044** · note · score 4 · confidence 0.85 · effort xs · correctness — Id generator is adequate
  Prefix plus 12 hex characters of a random UUID gives 48 bits, ample for an in-memory demo store.
  Evidence: `server/util/ids.js:4-6`
  Do: No change.

### server/util/log.js `u24`
`server/util/log.js`

- **f-0045** · note · score 4 · confidence 0.80 · effort xs · error-handling — Logger is correct
  Level filtering and JSON lines work; errors go to stderr. An unknown LOG_LEVEL gives indexOf -1 so everything logs, which is a safe failure.
  Evidence: `server/util/log.js:2-9`
  Do: No change.

### server/util/money.js `u25`
`server/util/money.js`

- **f-0046** · note · score 4 · confidence 0.80 · effort xs · maintainability — Money formatter is correct but unused
  formatCents divides integer cents for display only, as its comment says. No caller imports it (fines are returned as fineCents), so no currency display is affected.
  Evidence: `server/util/money.js:5-7`
  Do: No change.

### server/util/strings.js `u26`
`server/util/strings.js`

- **f-0047** · note · score 4 · confidence 0.80 · effort xs · boundary-conditions — String helpers are correct
  slugify strips diacritics and non-alphanumerics; truncate is bounds-safe (max 0 yields just an ellipsis). truncate has no callers.
  Evidence: `server/util/strings.js:2-14`
  Do: No change.

### ui/account.html `u28`
`ui/account.html`

- **f-0048** · note · score 4 · confidence 0.85 · effort xs · correctness — Account page markup is accessible
  The display-name input has a matching <label for>, there is a skip link, a main landmark, one h1 and a lang attribute. The defects on this page are in the scripts and styles.
  Evidence: `ui/account.html:11-21`
  Do: No change.

### ui/events.html `u36`
`ui/events.html`

- **f-0049** · note · score 4 · confidence 0.85 · effort xs · correctness — Events page markup is fine
  Skip link, landmark, h1 and a list container; each event card builds its own h2 and a button named 'Register for <title>' so the buttons are distinguishable.
  Evidence: `ui/events.html:11-16`, `ui/events.js:16-21`
  Do: No change.

### ui/index.html `u38`
`ui/index.html`

- **f-0050** · note · score 4 · confidence 0.80 · effort xs · correctness — Home page is simple and has working links
  Three links to existing pages, skip link, nav and footer both render. No defects beyond the missing staff entry point and the footer claim recorded elsewhere.
  Evidence: `ui/index.html:11-29`
  Do: No change.

### server/config.js `u4`
`server/config.js`

- **f-0038** · note · score 4 · confidence 0.95 · effort xs · correctness — Config values match SPEC numbers
  loanDays 14, maxRenewals 1, finePerDayCents 25, fineCapCents 1000, reminderDaysBefore 2, requestsPerMinute 60, page size 20 default and 50 max all agree with SPEC 2, 4, 5, 6, 10, 11. The bugs are in how they are used, not in the values.
  Evidence: `server/config.js:3-11`
  Do: No change.

### server/db.js `u5`
`server/db.js`

- **f-0039** · note · score 4 · confidence 0.85 · effort xs · state-and-concurrency — In-memory store is simple and consistent
  table/insert/get/update/all/where are synchronous Map operations, so handlers run without interleaving and ids come from randomUUID. update returns null for a missing row and callers check it. Data is lost on restart, which README states.
  Evidence: `server/db.js:5-35`
  Do: No change.

### server/middleware/errors.js `u7`
`server/middleware/errors.js`

- **f-0040** · note · score 4 · confidence 0.85 · effort xs · error-handling — Error mapping hides internals as designed
  Errors with a status below 500 return their message; anything else is logged with stack and returned as a generic 500, so no internals leak. It gives the wrong class for parse errors only because app.js never assigns them a status (see that finding).
  Evidence: `server/middleware/errors.js:6-12`
  Do: No change.

### server/routes/admin.js `u9`
`server/routes/admin.js`

- **f-0041** · note · score 4 · confidence 0.90 · effort xs · correctness — Admin handlers are correct and staff-only
  All three /api/admin routes and return/holds-next are registered with requireStaff in app.js (lines 32-35), which returns 401 without a session and 403 for a member, satisfying SPEC 8. overdueReport filters unreturned loans with dueAt before now. The reminder count bug lives in notify.js.
  Evidence: `server/routes/admin.js:6-18`, `server/app.js:32-35`, `server/middleware/auth.js:16-20`
  Do: No change.

## Retracted

Retraction is a state, not an erasure — a later pass can reverse any of these.

- `f-0018` (u3) — Request bodies are buffered without a size limit · retracted in pass 1 by the skeptic: Unexercised hypothesis about unbounded request bodies; outside the requested scope (spec bugs, crashes, UX/a11y) and no demonstrated harm; deleting rather than carrying a theoretical finding.

## Deliberation

### Pass 1

- **skeptic** (confidence 0.85) — Re-opened the evidence for every must finding and reproduced 11 of them by running the pure server modules (paging, search case, hold-shelf availability, renew inversion, fine rounding, hold order, event order, weekday names, reminder count, ISBN weights, numeric ISBN TypeError); the UI ones (modal, label, live region, span button, contrast 2.17:1, td header, colour-only overdue) were confirmed by reading the exact lines and computing contrast. Two overstatements found: f-0004 claimed an overdue renewal means no fine is ever charged (it only moves dueAt forward 14 days, so the fine shrinks or vanishes) and f-0026 claimed the admin table lacks Overdue text although every row of that table is overdue by definition. f-0018 (unbounded body) is a hypothesis I never exercised and is outside the user's ask of spec bugs, crashes and UX/a11y; delete it. Two live-server claims (f-0016, f-0017) could not be run because port binding is blocked in this sandbox; they rest on code that has no static handler (grep for static/readFile/fs imports returns 0) and an unguarded JSON.parse, which is certain enough to keep. DONE for correctness of the must set; NOT DONE for wording until the edits land.
- **builder** (confidence 0.80) — Every finding names a file:line, a triggering input and a one-line fix with a checkable done condition. Four need sharper detail: f-0004 (correct the fine claim), f-0026 (drop the admin-table sentence), f-0019 (add the fact that no route creates copies, grep for insert of copies is empty, so even a staff-added book shows 0 of 0 and checkout cannot succeed without outside seeding) and f-0030 (title promised status text it does not need). The 12 server fixes are all xs: flip a comparator, change an offset, swap Math.ceil for Math.floor, lowercase the stored fields, restart weekday names at Sunday, await in a for loop. The UI fixes are markup-only except the dialog (s). NOT DONE until the edits are applied.
- **dreamer** (confidence 0.75) — Through-line: this product is not badly structured, it is unverified. Config.js has every SPEC number right (14 days, 1 renewal, 25 cents, $10 cap, 2 days, 60/min, 20/50) and the architecture is clean, yet 12 separate server rules are each broken by a single-token slip (offset page*size, ceil for floor, > for <, sort direction twice, array starting at Monday, forEach(async), weights 1/3 swapped, missing toLowerCase, hold-shelf counted) and 7 of the 7 UI requirements in SPEC 12-18 each fail in their own file. package.json has no test script and there is no test file, so nothing ever compared the code with SPEC.md; the fix is a spec-derived test per numbered requirement, not 20 unrelated patches. Second pattern: the ledger of what is missing is bigger than what is broken. There is no sign-in, no seeding, no copy creation, no hold fulfilment, no scheduler, no static file serving and no branch page, so SPEC 3, 7, 11 and 19 describe behaviour nothing here can reach end to end. Adding one finding for the missing tests.
- **empath** (confidence 0.75) — Ranked by reach x stakes x recoverability. Highest: paging (every search, first 20 results never shown, a patron concludes the library has nothing), case-sensitive search (every capitalised title), renew inversion (every renewal attempt by a normal member fails and the only success path is overdue) and fines (patrons charged for hours-late returns, a money error). Keyboard users are fully blocked from placing a hold (span) and lose context on every dialog; screen reader users get no label on search and no result announcement. Those stay must. Admin-only items (table headers, member ids) have low reach but the spec states them, so must for th and could for the ids stands. f-0014 downgraded: the admin form always sends strings (FormData), so the numeric-isbn TypeError is only reachable by direct API callers; the whitespace-only title is reachable, so it stays a could rather than a deletion. f-0019 stays should at 0.65: it blocks everything but depends on whether an outside harness seeds sessions. NOT DONE until applied.

Resolution: 1 add, 4 edit, 1 change, 1 delete (plus 50 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.85) — Re-read the lines behind each remaining open finding rather than the pass-1 text. Rechecked: search.js:6 does return [] for a blank query so the '0 books found' claim in f-0035 holds; footer.js:6 plus grep confirm no branch page and that only index.html calls renderFooter (account, admin, book, events, search do not); events.js:10 and search.js:13 read the body without res.ok so a 429 gives a TypeError; styles.css has no rule for .pager, nav or :disabled; db.js insert spreads record after the generated id but every caller builds its own object, so no mass-assignment finding. Considered deleting f-0012 (scheduler/idempotency, confidence 0.55) and f-0007 (holds never filled, 0.5): both are inferences from SPEC 3, 7 and 11 rather than demonstrated breaks, but grep proves the facts they cite (no timer, no writer of filledAt or hold-shelf), and each is labelled with its uncertainty, so they stay. No delete this pass. DONE: the open set is supported by code I opened.
- **builder** (confidence 0.80) — Only one existing finding needs a sharper edit: f-0017 lists SyntaxError and URIError but not valid JSON null, which is a truthy string so readBody returns null and every handler that reads req.body.x (holds.js:5, loans.js:8) throws TypeError and returns 500; adding the third trigger and the single guard (treat non-object bodies as 400) completes it. The new pass-2 findings each carry a file, a trigger and a one-line fix: reject returned loans in renew, add nav and :disabled styles, and make the rate limiter a sliding window if 'at most 60 per minute' is read strictly. DONE after the edit.
- **dreamer** (confidence 0.75) — Pass 1 graded behaviour against the numbered spec but not the states between: what a returned loan can still do, what a disabled control looks like, and what the page looks like with no stylesheet rules for its own markup. Adds: renew accepts a returned loan (loans.js:23-39 never reads returnedAt, so after the comparator fix a patron can renew a book already given back, and a returned-and-overdue loan is rejected with the wrong message); styles.css has no nav, list or disabled rules, so the header is a bulleted vertical list on every page, the current-page marker aria-current has no visual, and the pager's disabled buttons look exactly like enabled ones because the author background beats the user-agent disabled style; the limiter is a fixed window (rate-limit.js:14-18), so a client can send 60 requests at the end of one window and 60 more at the start of the next, which is a hypothesis about how strictly SPEC 10 'per minute' is read. The through-line from pass 1 survives: the pass-2 finds are again places where no test or manual check ever exercised a state.
- **empath** (confidence 0.75) — Re-ranked by reach x stakes x recoverability. f-0030 (admin overdue table shows only member ids) is raised from could to should: the page exists so staff can chase overdue loans, and a row they cannot attribute to a person defeats that, with daily reach for the people who use it and no workaround inside the UI. The new disabled-button finding is should rather than could: patrons paging through results get no sighted cue that Previous or Next is unavailable and the focused button silently stops working. Renew-on-returned is could: it needs a deliberate API call since the UI lists only open loans. The nav styling is could: it is ugly and aria-current is invisible but nothing is blocked. The window-boundary finding is could at 0.45: a hypothesis about spec wording. Everything else keeps its pass-1 rank.

Resolution: 4 add, 1 edit, 1 change.

### Pass 3

- **skeptic** (confidence 0.90) — Mechanically checked all 115 evidence references (file exists, every line number within the file length: 0 problems) and printed 22 of the cited key lines to confirm they contain the code the finding quotes (books.js:12 page*size, fines.js:8 Math.ceil, loans.js:31 due > now, holds.js:16 and events.js:7 descending localeCompare, branches.js:4 starts at Monday, notify.js:16 forEach(async), validate.js:23 i%2===1?1:3, search.js:7 no toLowerCase on fields, availability.js:6 hold-shelf, book.html:18 span, admin.html:17 td header, search.html:16 and :19, styles.css:7 and :65, account.js:22, app.js:44/53/81, footer.js:6, search.js:15). Re-ran the repro script outputs from pass 1, unchanged. The four pass-2 additions each cite lines that exist (loans.js:23-39 has no returnedAt read; styles.css has no :disabled, nav or ul rule; rate-limit.js:14-21 is a fixed window). Nothing unsupported found, so no delete. DONE.
- **builder** (confidence 0.85) — Read the 54 open recommendations for actionability: each names a file and line, a concrete change and a check for done. The pass-2 edit to f-0017 now names all three triggers (bad JSON, bad percent-escape, JSON null). The effort labels are not all 'xs': the dialog (f-0021), static serving (f-0016), sign-in (f-0019), hold fulfilment (f-0007) and the footer/branch page (f-0034) are s or m and labelled so; nothing is an xl that needs splitting. No finding needs a wording change this pass. DONE.
- **dreamer** (confidence 0.85) — Went back to the through-line (no test or script has ever compared the code with SPEC.md) and asked whether pass 2 moved it. It did not: the four pass-2 additions (returned loan renewable, disabled buttons indistinguishable, unstyled nav, fixed rate window) are again states or edges nobody exercised, which is what the through-line predicts, so it is right rather than unexamined. Walked SPEC items 1-20 against the finding list once more: 1 f-0002, 2 f-0001, 3 f-0003, 4 matches (addDays(now, 14)), 5 f-0004, 6 f-0005, 7 f-0006, 8 matches (every /api/admin route has requireStaff), 9 f-0013, 10 matches apart from the f-0055 hypothesis, 11 f-0011, 12 f-0022, 13 f-0023, 14 f-0024, 15 f-0021, 16 f-0025, 17 f-0026, 18 f-0029, 19 f-0010, 20 f-0008. No spec line lacks a verdict. DONE, nothing to add.
- **empath** (confidence 0.85) — Re-read the ranking once more as a patron, a keyboard or screen reader user and a staff member. Patron: paging, search casing, renew, fines and availability are the must items they hit first and all are ranked must. Keyboard and screen reader users: hold button, dialog, label, live region, header cells all must. Staff: ISBN rejection, reminder count and overdue table all ranked must or should. The two lower-confidence items (f-0007 at 0.5, f-0012 at 0.55) are should, not must, so the confidence floor is not violated: every open must has confidence 0.97 or above except f-0016 at 0.85. No re-rank needed. DONE.

Resolution: no deltas.

### Pass 4

- **skeptic** (confidence 0.85) — Re-opened the two candidates before letting them in. search.js:12 reads form.elements.q.value on every call including the Previous and Next handlers (lines 35-42), so editing the box and pressing Next requests page N of the new text while the list still shows the old query: confirmed by reading, not run. catalog-import.js:6-18 never looks up an existing book with the same isbn and admin.js:25-31 does not reset the form after success, so a second submit creates a duplicate record: confirmed by reading. Both are small and honestly labelled could; neither duplicates an existing finding (f-0035 and f-0036 are about empty states and pager initial state). All 54 earlier open findings were left untouched, which is the check that matters: none of the must findings has changed in two passes. DONE for the set; the two adds stand.
- **builder** (confidence 0.80) — Both new findings carry a file and line, a trigger, and a fix with a done check. Search pager: capture the submitted query in a module variable on submit and use it for paging. Duplicate ISBN: look up existing books by normalised isbn and return 409, and clear the add-book form on success. No other finding needs editing. DONE.
- **dreamer** (confidence 0.80) — The through-line (no test ever compared the code to SPEC.md) predicts exactly this kind of find: both new items are edges around a working feature (paging, adding a book) that only a test of the sequence 'search, edit, page' or 'add twice' would hit. It still holds. I looked for a different shape of problem, a missing system-level concept, and found none beyond what is recorded: no sign-in (f-0019), no static serving (f-0016), no branch page (f-0034), no tests (f-0051). The budget is four passes and the last pass added ground, so the honest label for the end state is a budget stop, not convergence; the must set has been stable for two passes and every new find this pass is could-level.
- **empath** (confidence 0.80) — Both additions are could: the pager drift needs the user to edit the box without submitting and then page (rare, recoverable by pressing Search), and a duplicate ISBN needs a staff double submit (cosmetic, staff can see it, no data loss). Neither outranks anything in the must or should set. Ranking unchanged. DONE.

Resolution: 2 add.

## Ledger

65 deltas across 4 passes: 57 add, 5 edit, 2 change, 1 delete.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 51 add, 4 edit, 1 change, 1 delete | builder, dreamer, empath, skeptic |
| 2 | 4 add, 1 edit, 1 change | builder, dreamer, empath |
| 3 | no deltas | — |
| 4 | 2 add | dreamer |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
