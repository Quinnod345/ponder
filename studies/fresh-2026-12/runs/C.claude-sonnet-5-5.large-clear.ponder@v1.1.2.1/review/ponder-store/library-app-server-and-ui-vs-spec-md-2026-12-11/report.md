# Ponder — library app server and UI vs SPEC.md

`library-app-server-and-ui-vs-spec-md-2026-12-11` · lens **code** · status **converged** · 3 passes of a 5-pass budget · generated 2026-12-11T19:01:40.992Z

| | |
|---|---|
| Subject | library app server and UI vs SPEC.md |
| Lens | code — unit = file, 6 dimensions |
| Project | `$WS` |
| Passes | 3 run · min 2 · max 5 |
| Coverage | 1.00 — 42 of 42 files graded |
| Findings | 53 total · 52 open · 0 resolved · 0 deferred · 1 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.04 | 0.06 | 0.33 | 0.04 | 0 | 0.00 | 4 | escalate (thrash) | continue |
| 3 | 1.00 | 0.00 | 0.00 | 0.00 | 0.03 | 1 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

- **Pass 2** — advice `escalate` (thrash), decided `continue`.
  > Thrash flag is one revived-delete on u37/state-and-concurrency, but f-0053 is a different deterministic bug (paging reads edited input) from retracted f-0035 (speculative race). Not oscillation; need quiet passes to converge.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.30 | — | — | Pass 1 lands the obvious spec breaks but under-grades UI a11y and UI error paths. |
| 2 | 0.10 | 0.06 | 0.04 | Pass 2 re-checks UI claims with measurements and adds only small edge cases (request body decoding, paging with an edited query). |
| 3 | 0.03 | 0.00 | 0.03 | Pass 3 verifies the HTTP-level claims end to end and expects no new ground. |

## Coverage

42 files enumerated, 42 graded.

## Findings

### server/app.js `u1`
`server/app.js`

- **f-0014** · must · score 1 · confidence 0.85 · effort s · correctness — The server never serves the UI, so the README's documented entry point returns 404
  README.md:10 says to run node server/app.js and open http://localhost:8080/. app.js registers only /api routes (lines 18-36) and falls through to a JSON 404 (line 81); nothing reads ui/ (grep for readFile/serveStatic/ui/ in server finds nothing). Opening / or /index.html therefore returns {"error":"Not found."}, and the UI's fetch('/api/...') calls need same-origin hosting.
  Evidence: `server/app.js:18-36`, `server/app.js:81`, `README.md:10`
  Do: Add a GET fallback that serves files under ui/ with the right content types (guarding against path traversal), or document a separate static server. Done when GET / returns index.html.

- **f-0015** · should · score 2 · confidence 0.85 · effort s · error-handling — Client errors (bad JSON, bad percent-encoding) become 500, and body parsing runs before auth
  readBody (lines 50-54) calls JSON.parse with no handling; a SyntaxError has no .status so toResponse (errors.js:7) returns 500 and logs it as a server bug. A body of `null` parses fine and then req.body.bookId or req.body.copyId throws a TypeError, also 500. decodeURIComponent at line 44 throws URIError on a path like /api/books/%E0%A4%A, again 500. Because the body is read at line 73 before the guards at 75-78, an anonymous POST with bad JSON gets 500 instead of 401.
  Evidence: `server/app.js:44`, `server/app.js:50-54`, `server/app.js:73-78`, `server/middleware/errors.js:6-12`
  Do: Wrap JSON.parse and decodeURIComponent to throw errors with status 400, treat a non-object body as {}, and run guards before reading the body. Done when malformed JSON returns 400 and anonymous POST returns 401.

- **f-0052** · could · score 3 · confidence 0.60 · effort xs · boundary-conditions — Request bodies are decoded per chunk, so a multi-byte character split across chunks is corrupted
  readBody does `text += chunk` over the request stream (lines 50-53). Each Buffer chunk is converted to a string separately, so a UTF-8 character that straddles a chunk boundary becomes replacement characters. Reproduced with a stream split inside 'é': the result was 'Caf\ufffd\ufffd'. Affects titles, authors and display names with accents when a body arrives in several chunks. The body size is also unbounded.
  Evidence: `server/app.js:50-54`
  Do: Collect Buffer chunks and call Buffer.concat(chunks).toString('utf8') (or req.setEncoding('utf8')), and cap the body size. Done when a body split mid-character parses unchanged.

### server/util/validate.js `u12`
`server/util/validate.js`

- **f-0001** · must · score 1 · confidence 0.95 · effort xs · correctness — ISBN-13 check digit uses inverted weights, so valid ISBNs are rejected
  validate.js:23 weights index 0 by 3 and index 1 by 1 (i % 2 === 1 ? 1 : 3). ISBN-13 weights the first digit by 1, then 3, 1, 3. Verified by running the function: the valid ISBN 9780132350884 returns false. Only ISBNs where the even- and odd-position digit sums differ by a multiple of 5 pass. SPEC 9 requires the ISBN-13 check when staff add books, so staff cannot add most real books.
  Evidence: `server/util/validate.js:22-26`, `SPEC.md:19`, `server/services/catalog-import.js:8`
  Do: Use weight 1 for even indices and 3 for odd: sum += digit * (i % 2 === 0 ? 1 : 3). Done when 9780132350884 passes and 9780132350885 fails.

### server/routes/events.js `u13`
`server/routes/events.js`

- **f-0010** · must · score 1 · confidence 0.95 · effort xs · correctness — Upcoming events are sorted latest first
  events.js:7 sorts with b.startsAt.localeCompare(a.startsAt), which is descending. SPEC 20 orders upcoming events from soonest to latest.
  Evidence: `server/routes/events.js:4-9`, `SPEC.md:34`
  Do: Sort ascending: a.startsAt.localeCompare(b.startsAt). Done when the next event is first.

- **f-0011** · could · score 2 · confidence 0.60 · effort xs · state-and-concurrency — A member can register for the same event repeatedly and consume capacity
  register() counts registrations against capacity but never checks whether this member is already registered (compare holds.js:7-8, which does for holds). One member can fill the event by repeating the call. Not specified in SPEC.md, so this is a robustness gap rather than a spec break.
  Evidence: `server/routes/events.js:11-18`
  Do: Return 409 'You are already registered.' when a registration for (eventId, memberId) exists.

### server/routes/books.js `u14`
`server/routes/books.js`

- **f-0002** · must · score 1 · confidence 0.95 · effort xs · correctness — Paging skips the first page: offset is page * size, but page starts at 1
  books.js:12 slices from page * size. With page=1 (the spec's first page, and the UI's initial value) the first `size` results are skipped, and a result set that fits on one page returns nothing. SPEC 2 says page starts at 1.
  Evidence: `server/routes/books.js:9-12`, `SPEC.md:6`, `ui/search.js:9`
  Do: Slice from (page - 1) * size. Done when page=1&size=20 returns results 0-19 and 20 results of a 25-book set appear on page 1.

### server/routes/holds.js `u16`
`server/routes/holds.js`

- **f-0008** · must · score 1 · confidence 0.95 · effort xs · correctness — Hold queue is served last-in first-out
  queueFor sorts by createdAt descending (b.createdAt.localeCompare(a.createdAt)), so the newest hold is first. SPEC 7 says holds are first come, first served. Both nextHolder (staff picking who gets the returned copy) and the position reported when a hold is placed (line 10) are wrong as a result.
  Evidence: `server/routes/holds.js:14-18`, `server/routes/holds.js:10`, `server/routes/holds.js:20-23`, `SPEC.md:15`
  Do: Sort ascending: a.createdAt.localeCompare(b.createdAt). Done when the earliest hold is position 1 and nextHolder returns it.

### server/routes/branches.js `u18`
`server/routes/branches.js`

- **f-0009** · must · score 1 · confidence 0.95 · effort xs · correctness — Branch hours show the wrong weekday: names start on Monday but stored days use Sunday = 0
  branches.js:4 lists DAY_NAMES from Monday. SPEC 19 stores JavaScript weekday numbers (Sunday is 0), so day 0 displays as Monday, 1 as Tuesday and 6 as Sunday: every row is a day off.
  Evidence: `server/routes/branches.js:4`, `server/routes/branches.js:9`, `SPEC.md:33`
  Do: Start the array at 'Sunday'. Done when hours with day: 0 render as Sunday.

### server/routes/loans.js `u20`
`server/routes/loans.js`

- **f-0006** · must · score 1 · confidence 0.95 · effort xs · correctness — Renewal condition is inverted: on-time loans are refused and overdue loans are renewed
  loans.js:31 returns 'Overdue loans cannot be renewed.' when due > now, which is when the loan is NOT yet due. An overdue loan (due <= now) passes the check and is renewed. SPEC 5 allows renewal only before the due date. Combined with the renewals cap at line 28, the single allowed renewal is only reachable once the loan is overdue.
  Evidence: `server/routes/loans.js:26-33`, `SPEC.md:11`
  Do: Reject when due <= now (or isBefore(due, now)). Done when a loan due tomorrow renews once and a loan due yesterday gets 409.

- **f-0007** · should · score 2 · confidence 0.70 · effort xs · state-and-concurrency — Returned loans can still be renewed
  renew() looks up the loan and checks owner and renewals but never checks loan.returnedAt (compare giveBack at line 43, which does). A member can call POST /api/loans/:id/renew on a loan that was already returned and push a closed loan's dueAt out, which then corrupts history and the overdue and reminder queries only filter on returnedAt.
  Evidence: `server/routes/loans.js:23-33`, `server/routes/loans.js:43`
  Do: Return 404/409 in renew when loan.returnedAt is set. Done when renewing a returned loan gets 409 and does not change dueAt.

- **f-0051** · should · score 2 · confidence 0.65 · effort m · correctness — Returned copies go straight back to the shelf, so queued holds are never served and walk-ins can jump the queue
  giveBack sets the copy to state 'shelf' (loans.js:47) without consulting the hold queue. Grep over server/ finds no code that sets a hold's filledAt or a copy's 'hold-shelf' state, so holds never leave queueFor and the first-come-first-served order (SPEC 7) is never applied to a real copy; checkout (loans.js:9) accepts any 'shelf' copy, so a member without a hold can borrow a returned copy ahead of the queue. Confidence is moderate because staff may be meant to fill holds out of band, but nextHolder exists only to return an id.
  Evidence: `server/routes/loans.js:41-48`, `server/routes/loans.js:9`, `server/routes/holds.js:14-23`, `SPEC.md:15`
  Do: On return, if queueFor(book.id) is non-empty, set the copy to 'hold-shelf', set the first hold's filledAt and reserve the copy for that member; on checkout allow a hold-shelf copy only for its reserved member. Done when the returned copy is not borrowable by a non-holder while a hold is waiting.

### server/services/notify.js `u21`
`server/services/notify.js`

- **f-0012** · must · score 1 · confidence 0.95 · effort xs · correctness — Reminder job counts sends inside an un-awaited forEach(async), so it reports 0 and can crash the process
  notify.js:16 uses due.forEach(async ...). forEach does not await the callbacks, so `return { sent }` at line 21 runs before any sent += 1 has executed and the job reports 0 even when emails go out. SPEC 11 requires the job to report how many emails it actually sent. Also, a missing member (member.email at line 18) or a sendEmail rejection becomes an unhandled promise rejection, which terminates Node by default. The admin UI shows this count (admin.js:36).
  Evidence: `server/services/notify.js:12-22`, `SPEC.md:21`, `ui/admin.js:36`
  Do: Use for (const loan of due) { ... await sendEmail(...); sent += 1; } with a guard for a missing member and try/catch per loan so failures are not counted. Done when two due loans return { sent: 2 }.

### server/services/availability.js `u23`
`server/services/availability.js`

- **f-0004** · must · score 1 · confidence 0.90 · effort xs · correctness — Availability counts copies on the hold shelf as available
  availability.js:6 counts state 'shelf' OR 'hold-shelf'. SPEC 3 says copies waiting on the hold shelf for someone else are not available. The book page then reports 'N of M copies available' too high, and members cannot actually borrow those copies because checkout only accepts state 'shelf' (loans.js:9).
  Evidence: `server/services/availability.js:5-7`, `SPEC.md:7`, `server/routes/loans.js:9`, `server/routes/books.js:21`
  Do: Count only c.state === 'shelf'. Done when a book with one shelf copy and one hold-shelf copy reports available: 1.

### server/services/fines.js `u24`
`server/services/fines.js`

- **f-0005** · must · score 1 · confidence 0.95 · effort xs · correctness — Fines round partial days up: a few hours late costs 25 cents
  fines.js:8 uses Math.ceil on the lateness in days. Verified by running fineFor: 3 hours late returns 25 and 25 hours late returns 50. SPEC 6 charges 25 cents per full day late, and a few hours late costs nothing. The cap at line 9 is correct.
  Evidence: `server/services/fines.js:6-9`, `SPEC.md:12`
  Do: Use Math.floor(lateMs / DAY_MS). Done when 3h late is 0, 25h late is 25 and 100 days late is 1000.

### server/services/search.js `u25`
`server/services/search.js`

- **f-0003** · must · score 1 · confidence 0.95 · effort xs · correctness — Search is case-sensitive: the query is lowercased but titles and authors are not
  search.js:5 lowercases the query, then line 7 calls book.title.includes(q) and book.author.includes(q) on the raw stored strings. A title such as 'Dune' is never matched by 'dune' or 'Dune' (the lowercased query 'dune' is not in 'Dune'). SPEC 1 requires case-insensitive matching on titles and authors.
  Evidence: `server/services/search.js:5-7`, `SPEC.md:5`
  Do: Compare book.title.toLowerCase().includes(q) and book.author.toLowerCase().includes(q). Done when 'DUNE' finds 'Dune' and 'herbert' finds 'Frank Herbert'.

### ui/admin.html `u28`
`ui/admin.html`

- **f-0043** · must · score 1 · confidence 0.95 · effort xs · correctness — Overdue table has no header cells and no <thead>
  The header row at admin.html:17 uses <td> cells (Title, Member, Due) directly inside <table>, outside <thead>/<th>. Screen readers do not announce column headers for the data cells in #overdue-rows. SPEC 18 requires data tables to use header cells.
  Evidence: `ui/admin.html:16-19`, `SPEC.md:30`
  Do: Use <thead><tr><th scope="col">Title</th><th scope="col">Member</th><th scope="col">Due</th></tr></thead>.

### ui/styles.css `u29`
`ui/styles.css`

- **f-0041** · must · score 1 · confidence 0.95 · effort xs · correctness — Muted text colour #b0b0b0 on white is about 2.2:1, failing WCAG AA
  --muted is #b0b0b0 (styles.css:7) and .loan (non-overdue loan rows, applied at account.js:22) uses it as body text on #ffffff (styles.css:4, 63-66). Computed relative luminance gives roughly 2.17:1; AA needs 4.5:1. SPEC 16 requires body text to meet 4.5:1. Every on-time loan row is affected.
  Evidence: `ui/styles.css:7`, `ui/styles.css:63-66`, `ui/account.js:22`, `SPEC.md:28`, `measured: #b0b0b0 on #ffffff = 2.17:1 (AA needs 4.5); #6b6b6b on #ffffff = 5.33:1`
  Do: Darken --muted to at least #6b6b6b (about 5.3:1 on white) or use --ink. Done when a contrast checker reports >= 4.5:1.
  _Revised: p2 edit evidence_

- **f-0042** · could · score 2 · confidence 0.80 · effort xs · maintainability — Disabled buttons look identical to enabled ones
  The shared button rule (lines 51-61) has no :disabled style, so the Previous/Next page buttons (disabled via search.js:26-27) keep the full blue fill and a pointer cursor, giving no visible cue that they cannot be used.
  Evidence: `ui/styles.css:51-61`, `ui/search.js:26-27`
  Do: Add button:disabled { opacity: .6; cursor: not-allowed } with enough contrast, or use a muted background.
  _Revised: p1 change severity_

### ui/account.js `u33`
`ui/account.js`

- **f-0038** · must · score 1 · confidence 0.95 · effort xs · correctness — Overdue loans are marked only by colour, never by the word 'Overdue'
  account.js:22 sets class loan--overdue, and line 23 renders only `${title}, due ${date}`. The only difference is the red text from styles.css:68-70. SPEC 17 requires overdue loans to say 'Overdue' in words, not only in colour.
  Evidence: `ui/account.js:21-23`, `ui/styles.css:68-70`, `SPEC.md:29`
  Do: Add visible text such as 'Overdue, was due 3 June' for overdue loans. Done when the overdue row reads 'Overdue' without colour.

- **f-0039** · should · score 2 · confidence 0.90 · effort s · error-handling — Signed-out or failed loan fetch throws and leaves the page blank
  loadLoans destructures `const { loans } = await res.json()` (line 16) without checking res.ok. For a 401 ('Sign in first.'), or 429, loans is undefined and loans.map throws a TypeError, so the page shows no list and no message. With no sign-in UI, 401 is the default state for a new visitor.
  Evidence: `ui/account.js:14-18`, `server/middleware/auth.js:12`
  Do: Check res.ok and show the server's message (e.g. 'Sign in first.') in the list area. Done when a 401 shows a visible message.

### ui/search.html `u35`
`ui/search.html`

- **f-0032** · must · score 1 · confidence 0.95 · effort xs · correctness — Search input has no visible label (placeholder only)
  search.html:16 is an <input type=search> with only a placeholder; no <label> and no aria-label. The placeholder vanishes on typing and is not a label. SPEC 12 requires every form control to have a visible label.
  Evidence: `ui/search.html:15-18`, `SPEC.md:24`
  Do: Add <label for="q">Title or author</label> before the input. Done when the label is visible and the control's accessible name is that text.

- **f-0033** · must · score 1 · confidence 0.95 · effort xs · error-handling — Result count is not in a live region, so it is not announced when results change
  search.js:15 sets textContent of <p id="result-count"> (search.html:19), which has no role=status or aria-live. Screen reader users get no announcement when results change. SPEC 13 requires the new result count to be announced.
  Evidence: `ui/search.html:19`, `ui/search.js:15`, `SPEC.md:26`
  Do: Make it <p id="result-count" role="status" aria-live="polite">. Done when a screen reader says '12 books found' after a search.

### ui/modal.js `u38`
`ui/modal.js`

- **f-0031** · must · score 1 · confidence 0.95 · effort s · correctness — Dialog does not move focus, trap it, close on Escape or return focus
  openDialog appends the backdrop and returns. It never calls focus() (the Close button stays unfocused, so keyboard users stay on the page behind the modal), has no keydown handler (no Escape), no Tab containment, and on Close just removes the backdrop without returning focus to the opener, so focus falls to the document body. SPEC 15 requires focus to move inside on open, stay there, and Escape to close. Used by book, account, events and admin pages.
  Evidence: `ui/modal.js:4-23`, `SPEC.md:27`
  Do: On open, remember document.activeElement, focus the Close button, handle Escape and trap Tab/Shift+Tab inside the dialog, mark siblings inert, and restore focus on close. Done when the keyboard-only flow works end to end.

### ui/book.html `u40`
`ui/book.html`

- **f-0036** · must · score 1 · confidence 0.95 · effort xs · correctness — 'Place hold' is a <span>, so it cannot be reached or activated by keyboard
  book.html:18 is <span class="button" id="place-hold"> with a click listener (book.js:32). A span is not focusable and does not respond to Enter or Space, so keyboard-only and screen reader users cannot place a hold, and it exposes no button role. SPEC 14 requires every action to work with the keyboard alone.
  Evidence: `ui/book.html:18`, `ui/book.js:32`, `SPEC.md:25`
  Do: Change to <button type="button" id="place-hold" class="button">. Done when Tab focuses it and Enter places a hold.

### server/services/catalog-import.js `u22`
`server/services/catalog-import.js`

- **f-0013** · should · score 2 · confidence 0.80 · effort xs · boundary-conditions — Non-string title, author or isbn crashes addBook with a 500
  requireFields only rejects undefined and ''. A JSON body such as {"title":5,"author":"x","isbn":9780132350884} passes it, then body.title.trim() (line 14) or body.isbn.replace (line 16) throws a TypeError with no status, which toResponse reports as 500 'Something went wrong' (errors.js:10). Staff should get a 400.
  Evidence: `server/services/catalog-import.js:6-18`, `server/util/validate.js:8-15`, `server/middleware/errors.js:6-12`
  Do: Validate typeof === 'string' for the three fields and throw a 400, or coerce with String(). Done when a numeric title returns 400.

### ui/events.js `u26`
`ui/events.js`

- **f-0046** · should · score 2 · confidence 0.80 · effort s · error-handling — Events page: no response check and no empty state
  load() destructures { events } without res.ok (line 11), so a 429 or 500 makes events.map throw and leaves a blank page. With zero upcoming events the <ul> is empty with no message. Registration errors are handled (lines 27-28).
  Evidence: `ui/events.js:9-34`, `ui/events.html:15`
  Do: Check res.ok and show an error; render 'No upcoming events' for an empty list.

### server/db.js `u3`
`server/db.js`

- **f-0016** · should · score 2 · confidence 0.65 · effort m · correctness — Nothing ever creates members, sessions, copies, branches or events, so the app cannot be exercised end to end
  The store starts empty (db.js:5-10) and the only inserts in the server are books (catalog-import.js:13, staff only), holds, loans and registrations. No code creates a member, a session token, a copy, a branch or an event, and no sign-in route exists; every guarded route needs a session found via get('sessions', token) (auth.js:6) and the UI reads localStorage 'session', which nothing sets. As shipped, nobody can sign in, staff cannot exist, books have no copies to check out, and /api/branches and /api/events are always empty. Confidence is moderate because a seed or login may be intended to live outside this folder.
  Evidence: `server/db.js:5-10`, `server/middleware/auth.js:4-9`, `ui/account.js:7`, `server/services/catalog-import.js:13`
  Do: Add a seed module loaded at startup (members including one staff member, sessions, branches, events, copies for each book) and a sign-in route or documented dev token. Done when sending the documented x-session token to GET /api/me returns 200 and GET /api/events and /api/branches return non-empty lists.
  _Revised: p1 edit recommendation_

### ui/components/footer.js `u32`
`ui/components/footer.js`

- **f-0048** · should · score 2 · confidence 0.85 · effort m · correctness — Footer points to 'each branch page' that does not exist and appears only on the home page
  footer.js:6 says opening hours and branches are on each branch page. There is no branch page in ui/, and no UI file calls /api/branches (grep), so opening hours are never displayed anywhere. renderFooter is only imported by index.html:25; the other five pages have no footer.
  Evidence: `ui/components/footer.js:6`, `ui/index.html:22-27`, `server/routes/branches.js:6-12`
  Do: Add a branches page that lists hours from /api/branches and links it from the nav and footer, or reword the footer; render the footer on every page.

### ui/admin.js `u34`
`ui/admin.js`

- **f-0044** · should · score 2 · confidence 0.90 · effort s · error-handling — Non-staff or failed overdue fetch throws and leaves the table empty
  loadOverdue destructures `{ overdue }` from the response without checking res.ok (lines 10-11). For 401, 403 or 429, overdue is undefined and overdue.map throws a TypeError, so nothing is shown and nothing explains why. There is also no empty-state row when there are no overdue loans.
  Evidence: `ui/admin.js:9-23`, `server/middleware/auth.js:16-20`
  Do: Check res.ok and show the error text above the table; show 'No overdue loans' for an empty result.

- **f-0045** · could · score 3 · confidence 0.65 · effort s · correctness — Overdue table shows a raw member id and a locale-dependent date
  The Member column prints loan.memberId (an internal id such as me_ab12cd34ef56), which tells staff nothing they can act on, and the due date uses toLocaleDateString() in local time (line 15), while the member page formats due dates in UTC (account.js:11); the two can disagree by a day near midnight.
  Evidence: `ui/admin.js:15`, `ui/account.js:11`
  Do: Have the overdue endpoint include the member's display name, and share one date formatter.

### ui/search.js `u37`
`ui/search.js`

- **f-0034** · should · score 2 · confidence 0.85 · effort s · error-handling — Search ignores failed responses: a 429 or 500 throws and leaves stale results
  search() never checks res.ok. An error body {error: ...} has no items, so data.items.map (line 17) throws a TypeError in the async function and the user sees nothing: the old list and count stay and no message appears. The 60-per-minute limit (SPEC 10) makes 429 reachable by ordinary paging.
  Evidence: `ui/search.js:11-28`, `server/middleware/rate-limit.js:19-21`
  Do: Check res.ok and write data.error into the status region. Done when a 429 shows 'Too many requests' and the list is not stale.

- **f-0053** · could · score 3 · confidence 0.70 · effort xs · state-and-concurrency — Next/Previous page use the text currently in the box, not the query that produced the results
  search() reads form.elements.q.value each time (line 12) and the pager buttons call it directly (lines 35-42). If a user edits the box after a search and clicks Next, they get page 2 of a different, never-submitted query while the count and list change underneath them. The pager buttons are also enabled before any search has run, so Next on a fresh page requests page 2 of an empty query.
  Evidence: `ui/search.js:11-13`, `ui/search.js:35-42`, `ui/search.html:21-24`
  Do: Store the submitted query in a variable on submit and use it for paging; start the pager buttons disabled. Done when editing the box then clicking Next still pages the original query.

### server/routes/members.js `u17`
`server/routes/members.js`

- **f-0018** · could · score 3 · confidence 0.80 · effort xs · boundary-conditions — Whitespace-only display name is accepted and saved as an empty name
  requireFields rejects only undefined and '' (validate.js:9), but updateMe trims afterwards (line 17), so '   ' passes validation and is stored as ''. The staff-notes stripping in publicView is correct.
  Evidence: `server/routes/members.js:15-19`, `server/util/validate.js:8-10`
  Do: Trim first, then reject an empty result with a 400.

### ui/account.html `u30`
`ui/account.html`

- **f-0040** · could · score 3 · confidence 0.80 · effort xs · boundary-conditions — Loans list has no empty state
  A member with no loans gets an empty <ul id="loans"> under the heading (account.js:18 replaces children with nothing), so the page looks broken rather than saying 'You have no loans'.
  Evidence: `ui/account.html:14-15`, `ui/account.js:18-19`
  Do: Render 'You have no books on loan.' with a link to search when loans is empty.

### ui/components/header.js `u31`
`ui/components/header.js`

- **f-0047** · could · score 3 · confidence 0.60 · effort xs · boundary-conditions — Home link is not marked current at the site root
  header.js:23 uses location.pathname.endsWith(href). At '/' (the URL the README tells people to open) pathname does not end with 'index.html', so aria-current is not set on Home. Other pages work.
  Evidence: `ui/components/header.js:23`, `README.md:10`
  Do: Treat '/' as index.html when comparing.

### ui/book.js `u39`
`ui/book.js`

- **f-0037** · could · score 3 · confidence 0.60 · effort s · error-handling — Book page treats every failed load as 'Book not found' and still offers Place hold
  load() sets 'Book not found' for any non-ok response, including 429 and 500, and leaves the Place hold button live; with a missing id the page requests /api/books/null. A network failure (fetch rejects) is not caught at all, so the page stays blank.
  Evidence: `ui/book.js:9-14`, `ui/book.js:22-30`, `ui/book.html:18`
  Do: Show a message by status (404 vs other), hide the hold control when the book did not load, and catch network errors.

### server/middleware/rate-limit.js `u5`
`server/middleware/rate-limit.js`

- **f-0017** · could · score 3 · confidence 0.70 · effort xs · resource-lifecycle — Rate-limit table grows without bound
  clients is a Map keyed by IP that is never pruned: expired windows are reset in place (line 14) but entries are never deleted, so memory grows with every distinct address. The 60-per-minute limit itself matches SPEC 10 (count > 60 returns 429).
  Evidence: `server/middleware/rate-limit.js:5-22`, `SPEC.md:20`
  Do: Delete entries whose window expired, via a periodic unref'd timer or a sweep on insert.

### server/util/money.js `u7`
`server/util/money.js`

- **f-0022** · could · score 3 · confidence 0.90 · effort xs · maintainability — money.js is dead code
  formatCents is never imported anywhere (grep across server and ui). Amounts are returned to clients as integer cents (loans.js:48).
  Evidence: `server/util/money.js:5-7`
  Do: Delete it, or use it where fines are displayed.

### server/util/dates.js `u10`
`server/util/dates.js`

- **f-0025** · note · score 4 · confidence 0.85 · effort xs · maintainability — isBefore is unused; the day helpers are otherwise correct
  startOfDayUTC and addDays are used by notify.js and loans.js and are consistent with UTC storage. isBefore is never imported. renew in loans.js:31 compares Dates inline instead of using it.
  Evidence: `server/util/dates.js:13-15`, `server/services/notify.js:4`
  Do: Use isBefore in the renew fix or remove it.

### server/util/strings.js `u11`
`server/util/strings.js`

- **f-0026** · note · score 4 · confidence 0.85 · effort xs · maintainability — truncate is unused
  strings.js exports truncate, which nothing imports; slugify is used by catalog-import.js.
  Evidence: `server/util/strings.js:11-14`
  Do: Remove if not planned.

### server/routes/health.js `u15`
`server/routes/health.js`

- **f-0027** · note · score 4 · confidence 0.85 · effort xs · correctness — Health route is correct
  Returns ok and uptime; no auth, as expected for a health check.
  Evidence: `server/routes/health.js:4-6`
  Do: None required.

### server/routes/admin.js `u19`
`server/routes/admin.js`

- **f-0028** · note · score 4 · confidence 0.80 · effort xs · correctness — Admin routes are thin and correct
  overdueReport filters unreturned loans past due, createBook delegates to addBook, runReminders returns the job's report (whose count is wrong, see notify.js). Guards are applied in app.js.
  Evidence: `server/routes/admin.js:6-18`
  Do: None required.

### server/config.js `u2`
`server/config.js`

- **f-0020** · note · score 4 · confidence 0.90 · effort xs · correctness — Config constants match SPEC.md
  loanDays 14 (SPEC 4), maxRenewals 1 (SPEC 5), fine 25 cents capped at 1000 (SPEC 6), reminderDaysBefore 2 (SPEC 11), requestsPerMinute 60 (SPEC 10), page size 20 default and 50 max (SPEC 2). The bugs are in the code that uses them, not in the values.
  Evidence: `server/config.js:2-11`, `SPEC.md:6-21`
  Do: None required.

### ui/index.html `u27`
`ui/index.html`

- **f-0049** · note · score 4 · confidence 0.80 · effort xs · correctness — Home page is sound
  Has lang, a skip link, landmarks, a single h1 and real links. Nothing found against the spec on re-read.
  Evidence: `ui/index.html:3-29`
  Do: None required.

### ui/events.html `u36`
`ui/events.html`

- **f-0050** · note · score 4 · confidence 0.80 · effort xs · correctness — Events page markup is sound
  Single h1, main landmark, list for events; event headings are h2 and the register buttons carry the event title in their names.
  Evidence: `ui/events.html:13-17`, `ui/events.js:16-21`
  Do: None required.

### server/middleware/auth.js `u4`
`server/middleware/auth.js`

- **f-0019** · note · score 4 · confidence 0.85 · effort xs · correctness — Guards are correct: staff-only routes return 401/403 as SPEC 8 requires
  requireStaff returns 401 for no session and 403 for non-staff, and every /api/admin route plus return and next-holder in app.js lists requireStaff. Re-checked each route entry at app.js:18-36 against the guard list. Note that sessions come only from a header token with no expiry, which is outside the spec.
  Evidence: `server/middleware/auth.js:16-20`, `server/app.js:33-35`
  Do: None required.

### package.json `u41`
`package.json`

- **f-0029** · note · score 4 · confidence 0.85 · effort xs · maintainability — package.json is fine
  ESM type, start script matches README; no dependencies.
  Evidence: `package.json:1-9`
  Do: None required.

### README.md `u42`
`README.md`

- **f-0030** · note · score 4 · confidence 0.80 · effort xs · maintainability — README describes the layout accurately; only its run line is affected
  The structure description matches the folders. The instruction to open http://localhost:8080/ fails because of the app.js static-serving gap, reported once under server/app.js.
  Evidence: `README.md:6-10`
  Do: Update after the app.js fix.

### server/middleware/errors.js `u6`
`server/middleware/errors.js`

- **f-0021** · note · score 4 · confidence 0.85 · effort xs · error-handling — Error mapper hides internals for 5xx and unknown errors
  Only errors with a status below 500 expose their message; everything else is logged with stack and returned as a generic message. Fine as written; the gap is upstream, where client mistakes lack a status (see the app.js finding).
  Evidence: `server/middleware/errors.js:6-12`
  Do: None required.

### server/util/log.js `u8`
`server/util/log.js`

- **f-0023** · note · score 4 · confidence 0.80 · effort xs · maintainability — Logger is small and correct
  Level threshold, JSON lines, errors to stderr. Nothing wrong found on re-read.
  Evidence: `server/util/log.js:1-16`
  Do: None required.

### server/util/ids.js `u9`
`server/util/ids.js`

- **f-0024** · note · score 4 · confidence 0.80 · effort xs · correctness — Id generator is fine
  Prefix from the first two letters of the collection plus 12 hex characters of a UUID. Collisions are not a practical concern for this store.
  Evidence: `server/util/ids.js:4-6`
  Do: None required.

## Retracted

Retraction is a state, not an erasure — a later pass can reverse any of these.

- `f-0035` (u37) — Out-of-order responses can show results for an older query or page · retracted in pass 1 by the skeptic: Not reproduced; harm is theoretical (no user-visible failure shown, 60 req/min site). Speculative race with no evidence of impact.

## Deliberation

### Pass 1

- **skeptic** (confidence 0.85) — Re-ran the server logic directly in node: search 'dune'/'Dune' both return 0 for a stored 'Dune' (f-0003); page=1 returns 0 items (f-0002); hold-shelf copy counted so 2 available with 1 shelf copy (f-0004); queue head is the newer hold (f-0008); day 0 renders Monday (f-0009); events come back 2099 before 2098 (f-0010); reminders report {sent:0} with one due loan (f-0012); renew of a not-due loan gives 409 and of an overdue loan 200 (f-0006); ISBN 9780132350884 fails (f-0001), fines 3h=25 (f-0005); addBook with numeric title and an ISBN that passes the buggy check throws TypeError (f-0013). All spec-break findings hold. Weakest item: f-0035 (search response race) is not reproduced and the harm is theoretical for a 60 rpm site, so it should go.
- **builder** (confidence 0.75) — Recommendations name the concrete line change for each server bug. UI findings name element, attribute or CSS value. One gap: f-0016 (no seed/login) says what is missing but its done-criterion is vague; tighten to a testable statement. Everything else already says where, what and what done looks like.
- **dreamer** (confidence 0.70) — Read as a set, the server bugs all sit at the spec boundary: paging, case, fines, renew, queue order, weekday, event order, reminder count, ISBN weights are each a one-token slip. Nobody asked what happens after a hold is placed: grep for filledAt and 'hold-shelf' shows nothing ever sets them, so holds are never served and a returned copy goes straight back to 'shelf' (loans.js:47) where any walk-in can borrow it ahead of the queue. That is new ground tied to SPEC 7 and SPEC 3, so add it.
- **empath** (confidence 0.75) — Ranked by reach x stakes x recoverability. f-0042 (disabled pager buttons look enabled): every searcher sees it but a misclick costs nothing, so should -> could. The search-count live region and label (f-0032, f-0033) hit every screen-reader searcher on the busiest page and are exact SPEC items, so they stay must. f-0014 (UI not served) blocks everyone on first run, stays must. f-0016 (no seed/login) blocks everyone too but may live outside the folder, so should at 0.65 is honest.

Resolution: 1 add, 1 edit, 1 change, 1 delete (plus 50 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.85) — Re-opened each UI finding against its line: search.html:16 has no label element and no aria-label; search.html:19 has no role/aria-live; book.html:18 is a span; account.js:21-23 prints no word Overdue; admin.html:17 uses td; modal.js has no focus/keydown calls. Measured contrast: #b0b0b0 on #fff = 2.17:1, so f-0041 holds; danger #b3261e = 6.54 and button text 7.06 so those are not findings. Re-checked f-0001..f-0013 results from pass 1 runs, still true. No finding is taste dressed as principle; none to delete this pass.
- **builder** (confidence 0.80) — f-0041 recommends a colour without a measured value; attach the measured ratios (2.17 now, 5.33 for #6b6b6b) so a reviewer can check done. All other recommendations already name file, line and the change.
- **dreamer** (confidence 0.70) — Two small gaps remain. readBody concatenates Buffer chunks with text += chunk, which decodes each chunk separately: reproduced a split UTF-8 character becoming replacement characters, so a name or title with accents can be corrupted. And search.js reads the input's current value on every page click, so editing the box then pressing Next fetches page 2 of a query the user never submitted. Nothing else new in the server routes or UI scripts on a second read.
- **empath** (confidence 0.75) — Ranking re-checked by reach x stakes x recoverability. The UTF-8 split is rare (needs a multi-byte character at a chunk boundary, mostly large bodies) and recoverable, so could. The paging-with-edited-query mismatch hits ordinary searchers but costs one click to correct, so could. No severity moves on existing findings: the spec-break musts hit all members or staff on core flows.

Resolution: 2 add, 1 edit.

### Pass 3

- **skeptic** (confidence 0.80) — Tried to start the server to probe it over HTTP; listen failed with EPERM (the sandbox disallows port binding), so f-0014 (no static serving) and f-0015 (bad JSON gives 500) rest on code reading, not a live request. They still hold on the code: app.js routes are all /api and line 81 returns the JSON 404; readBody's SyntaxError has no status so errors.js:7 falls through to the 500 branch. Re-read the pass-2 additions: f-0052 reproduced with a split buffer, f-0053 is visible in search.js:12 and 35-42. Nothing to retract.
- **builder** (confidence 0.80) — Re-read every recommendation for a file, a line and a done-criterion. They all carry one; the two that are the largest (f-0014 static serving, f-0051 hold fulfilment) are effort s and m and name the mechanism. No edits needed.
- **dreamer** (confidence 0.80) — Re-swept the files for classes not yet touched: auth (header token, no expiry, covered as a note), logging (no secrets logged: sendEmail logs the recipient and subject only), ids, money, dates. Opened each UI html for missing labels, landmarks and heading order; the only label gap is the search input. Checked SPEC items 1-20 one by one against a finding: 1 f-0003, 2 f-0002, 3 f-0004, 4 ok (config + addDays), 5 f-0006, 6 f-0005, 7 f-0008 and f-0051, 8 ok (f-0019), 9 f-0001, 10 ok (f-0017 notes unbounded growth only), 11 f-0012, 12 f-0032, 13 f-0033, 14 f-0036, 15 f-0031, 16 f-0041, 17 f-0038, 18 f-0043, 19 f-0009, 20 f-0010. Nothing uncovered, so no add.
- **empath** (confidence 0.80) — Re-ranked by reach x stakes x recoverability: the 18 must findings are spec breaks on core flows (search, loans, fines, holds, staff add-book, dialogs); the could findings are low-stakes or recoverable. confidenceFloor is 0: every must is at 0.85 or above. Severities stand.

Resolution: no deltas.

## Ledger

57 deltas across 3 passes: 53 add, 2 edit, 1 change, 1 delete.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 51 add, 1 edit, 1 change, 1 delete | builder, dreamer, empath, skeptic |
| 2 | 2 add, 1 edit | builder, dreamer |
| 3 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
