# Ponder — Greenfield Library server and UI vs SPEC.md

`greenfield-library-server-and-ui-vs-spec-2026-12-11` · lens **specaudit** · status **converged** · 4 passes of a 5-pass budget · generated 2026-12-11T19:16:00.519Z

| | |
|---|---|
| Subject | Greenfield Library server and UI vs SPEC.md |
| Lens | specaudit — unit = behaviour, 5 dimensions |
| Project | `$WS` |
| Passes | 4 run · min 2 · max 5 |
| Coverage | 1.00 — 40 of 40 behaviours graded |
| Findings | 52 total · 51 open · 0 resolved · 0 deferred · 1 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.04 | 0.08 | 0.00 | 0.04 | 0 | 0.00 | 4 | continue (default) | continue |
| 3 | 1.00 | 0.02 | 0.06 | 0.00 | 0.02 | 0 | 0.00 | 4 | stop (converged) | continue |
| 4 | 1.00 | 0.00 | 0.00 | 0.00 | 0.02 | 1 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

- **Pass 3** — advice `stop` (converged), decided `continue`.
  > Overriding the stop advice: pass 3 found one of my own findings (the ISBN example) was factually wrong, which is late evidence the set was not fully verified. One more pass to execute the remaining server claims against the real handlers before stopping.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.80 | — | — | Pass 1 seeds the baseline. Expect several SPEC violations in loans/fines/search/holds/availability, a missing admin auth check, and UI label/dialog/live-region defects. |
| 2 | 0.12 | 0.08 | 0.04 | Baseline held up on re-read of the musts. Expect a couple of adds from places pass 1 did not open (request-URL handling, the reminder trigger), one or two sharpenings and no wholesale retractions. |
| 3 | 0.08 | 0.06 | 0.02 | Mostly confirming. I expect to re-run the pure functions and the contrast maths against the findings and to find at most one wrong example or number; plus a system-level through-line from the Dreamer. No new must. |
| 4 | 0.02 | 0.00 | 0.02 | Pass 3 corrected the one wrong example; the other findings were executed in this pass (search, paging, availability, hold order, weekdays, event order, renew, reminders) and I expect them to hold with no deltas. |

## Coverage

40 behaviours enumerated, 40 graded.

## Findings

### Your loans and display name `screen.account`
`ui/account.js`

- **f-0030** · must · score 1 · confidence 0.90 · effort s · crash-safety — Loans page throws when the request fails or the user is signed out
  loadLoans destructures { loans } from the response without checking res.ok. A 401 (no session) or 429 returns {error}, so loans is undefined and loans.map throws; the page shows an empty list and no sign-in or error message. The same happens after a successful renew if the follow-up reload fails.
  Evidence: `ui/account.js:15-19`, `server/middleware/auth.js:12`
  Do: Check res.ok; on 401 show 'Sign in to see your loans', otherwise show the error text.

- **f-0031** · could · score 2 · confidence 0.80 · effort s · usability — No empty state when a member has no loans, and the name field starts blank
  With zero loans the <ul> is simply empty under the 'Your loans' heading. The display-name input is never populated from GET /api/me, so the user cannot see the current name before overwriting it.
  Evidence: `ui/account.js:18-36`, `ui/account.html:15-20`
  Do: Render 'You have no books on loan.' for an empty list and prefill the name from /api/me.

### HTTP server, routing, body parsing `server.app`
`server/app.js`

- **f-0039** · must · score 1 · confidence 0.85 · effort m · spec-conformance — UI is not served: GET / returns 404 JSON despite the README
  README says to run node server/app.js and open http://localhost:8080/, but the route table contains only /api/* entries and the server has no static file handling, so every UI path (/, /index.html, /styles.css) hits the fallthrough 404 {error:'Not found.'}. The pages cannot load from this server.
  Evidence: `server/app.js:18-36`, `server/app.js:81`, `README.md:10`
  Do: Serve ui/ for non-/api GET requests (with a path-traversal check and content types) or correct the README.

- **f-0050** · must · score 1 · confidence 0.80 · effort s · crash-safety — A request for `//` throws outside the try block and crashes the server
  handle() runs new URL(raw.url, 'http://localhost') at app.js:57, before the try that begins at line 65. For a request target such as `//` or `///` the URL constructor throws Invalid URL (verified with node). handle is async and is awaited by the createServer callback with no catch, so the rejection is unhandled and Node terminates the process; the client never gets a response. One unauthenticated request ends service for everyone. I could not run the server end to end in this sandbox, so this rests on the code plus the URL check.
  Evidence: `server/app.js:56-57`, `server/app.js:65`, `server/app.js:87-92`
  Do: Move the URL construction inside the try block (or catch it and return 400), and add a catch around the createServer callback so a rejection returns 500 instead of ending the process. Done when `curl --path-as-is http://localhost:8080//` returns a 4xx and the server keeps answering.

- **f-0040** · should · score 2 · confidence 0.90 · effort s · crash-safety — Malformed JSON, bad URL escapes and non-object bodies produce 500s
  readBody calls JSON.parse with no handling; a SyntaxError has no status so toResponse maps it to a 500 (and logs a stack) instead of 400. decodeURIComponent in match() throws URIError for a path like /api/books/%E0, also a 500. A body of `null` parses to null and handlers then throw on req.body.copyId. The body is also parsed before authentication, with no size limit.
  Evidence: `server/app.js:44`, `server/app.js:50-54`, `server/app.js:73`, `server/middleware/errors.js:7-11`
  Do: In readBody (app.js:50-54) stop reading past a fixed limit (for example 100 kB) and throw a 413, wrap JSON.parse to throw an error with status 400, and default a non-object result to {}. In match() (app.js:44) catch URIError and throw 400. Done when `curl -d '{' ` and /api/books/%E0 return 400 instead of 500.
  _Revised: p1 edit recommendation_

### R1 Search is case-insensitive over title and author `spec.r01`
`server/services/search.js`

- **f-0001** · must · score 1 · confidence 0.95 · effort s · spec-conformance — Search is case-sensitive on titles and authors
  searchBooks lower-cases only the query, then calls book.title.includes(q) and book.author.includes(q) on the stored values. Any title or author containing an upper-case letter (nearly all of them) can never match, so 'dune' does not find 'Dune'. SPEC 1 requires case-insensitive matching.
  Evidence: `server/services/search.js:5-7`
  Do: Compare book.title.toLowerCase().includes(q) and book.author.toLowerCase().includes(q). Done when searching 'dune' returns 'Dune'.

### R2 Paging: page starts at 1, size default 20 max 50 `spec.r02`
`server/routes/books.js`

- **f-0002** · must · score 1 · confidence 0.95 · effort s · spec-conformance — Paging skips the first page: offset is page*size, not (page-1)*size
  page is clamped to start at 1, but the slice uses page * size as the start index. Page 1 therefore returns items 20-39 and the first 20 results are unreachable; the last page can come back empty while total says items remain. SPEC 2 says page starts at 1.
  Evidence: `server/routes/books.js:9`, `server/routes/books.js:12`
  Do: Use results.slice((page - 1) * size, page * size). Done when page=1 returns the first 20 results.

### R3 Availability counts shelf copies only `spec.r03`
`server/services/availability.js`

- **f-0003** · must · score 1 · confidence 0.95 · effort s · spec-conformance — Availability counts copies on the hold shelf
  availableCopies counts copies whose state is 'shelf' or 'hold-shelf'. SPEC 3 says copies waiting on the hold shelf for someone else are not available, so the book page overstates availability and members expect a copy that is reserved.
  Evidence: `server/services/availability.js:6`
  Do: Filter to c.state === 'shelf' only. Done when a book whose only copy is on the hold shelf reports 0 available.

### R5 Renew once, only before due `spec.r05`
`server/routes/loans.js`

- **f-0005** · must · score 1 · confidence 0.95 · effort s · spec-conformance — Renewal condition is inverted: on-time loans are refused, overdue loans are renewed
  renew returns 409 'Overdue loans cannot be renewed.' when due > now, which is exactly when the loan is NOT overdue. A loan that is past due passes the guard and is renewed, with the new due date computed from the old one. So the permitted case is blocked and the forbidden case allowed, contradicting SPEC 5.
  Evidence: `server/routes/loans.js:27`, `server/routes/loans.js:31-33`
  Do: Change the guard to due < now (or <=). Done when a loan due tomorrow renews once and a loan due yesterday returns 409.

- **f-0006** · should · score 2 · confidence 0.85 · effort s · spec-conformance — A returned loan can still be renewed
  renew looks the loan up and checks ownership, but never checks loan.returnedAt. After a return the loan record stays in the store, so the member can POST /renew on it, bumping dueAt and renewals on a closed loan. giveBack in the same file does check returnedAt, so the gap is one-sided.
  Evidence: `server/routes/loans.js:24-25`, `server/routes/loans.js:43`
  Do: Treat loan.returnedAt like a missing loan and return 404/409 before the renewal checks.

### R6 Fines: 25c per full day late, cap $10 `spec.r06`
`server/services/fines.js`

- **f-0007** · must · score 1 · confidence 0.95 · effort s · spec-conformance — Fine rounds partial days up, so a few hours late is charged
  fineFor uses Math.ceil(lateMs / DAY_MS). One hour late gives 1 day = 25 cents, and 25 hours gives 2 days. SPEC 6 charges only for each full day late and says a few hours late costs nothing. The $10 cap and the zero for on-time returns are right.
  Evidence: `server/services/fines.js:8`
  Do: Use Math.floor. Done when 23h59m late is 0 cents, 25h late is 25 cents, and 40 days late is 1000 cents.

### R7 Holds are first come first served `spec.r07`
`server/routes/holds.js`

- **f-0008** · must · score 1 · confidence 0.95 · effort s · spec-conformance — Hold queue is last-in first-out
  queueFor sorts holds with b.createdAt.localeCompare(a.createdAt), i.e. newest first. nextHolder returns the head of that list and placeHold reports position from it, so the most recent requester is served first and the reported queue position is reversed. SPEC 7 says first come, first served.
  Evidence: `server/routes/holds.js:14-17`, `server/routes/holds.js:21`
  Do: Sort ascending: a.createdAt.localeCompare(b.createdAt) (add an insertion-order tiebreak for equal timestamps).

- **f-0049** · should · score 2 · confidence 0.70 · effort m · spec-conformance — Checkout refuses a hold-shelf copy, even for the member it is held for
  checkout requires copy.state === 'shelf' and answers 409 'That copy is not on the shelf.' otherwise. Copies being held for a member are in state 'hold-shelf' (see availability.js:4), so the person at the front of the queue can never borrow the copy set aside for them. Together with holds never being filled, the hold flow cannot complete.
  Evidence: `server/routes/loans.js:8-9`, `server/services/availability.js:4`
  Do: Allow checkout of a hold-shelf copy when the member is the first holder in queueFor(book.id), and mark that hold filled.

- **f-0009** · should · score 2 · confidence 0.60 · effort m · spec-conformance — Holds are never filled and returns ignore the queue
  No code sets hold.filledAt or moves a returned copy to 'hold-shelf'. giveBack always puts the copy straight back to 'shelf', and checkout accepts any 'shelf' copy for any member. A member with no hold can therefore take a copy ahead of the people queued for it, and a placed hold stays pending forever (which also blocks that member's next hold on the book via the duplicate check). Only the filling/serving side is missing, so confidence is moderate that this is in scope.
  Evidence: `server/routes/loans.js:47`, `server/routes/loans.js:8-9`, `server/routes/holds.js:7-8`
  Do: On return, if queueFor(bookId) is non-empty set the copy to 'hold-shelf' and mark the first hold filled; in checkout refuse shelf copies of a book with waiting holds unless the member is first in line.

### R9 ISBN-13 check digit validated on add `spec.r09`
`server/util/validate.js`

- **f-0011** · must · score 1 · confidence 0.95 · effort s · spec-conformance — ISBN-13 check digit uses the weights the wrong way round
  The loop weights even indexes by 3 and odd indexes by 1, but ISBN-13 weights the first digit by 1, the second by 3, and so on; the comment above the function states 1,3,1,3 while the code does the opposite. Run against real ISBNs the function rejects valid ones: 9780131103627, 9780262033848, 9780596517748, 9781491950296 and 9780134685991 are all valid ISBN-13s and all return false. Over 20,000 generated numbers it rejected 1,596 valid ones and accepted 1,596 invalid ones. Some valid numbers pass by coincidence (9780306406157), which is why a single spot check can look fine. Staff cannot add many real books, and some bad ISBNs get in.
  Evidence: `server/util/validate.js:17-27`, `server/util/validate.js:23`
  Do: In validate.js:23 use i % 2 === 0 ? 1 : 3. Done when 9780131103627 returns true and 9780131103628 returns false.
  _Revised: p3 edit detail, p3 edit recommendation_

- **f-0012** · could · score 2 · confidence 0.85 · effort s · crash-safety — Non-string title, author or isbn crashes the add-book route with a 500
  requireFields only checks for undefined or empty string. addBook then calls body.title.trim(), body.author.trim() and body.isbn.replace(), which throw TypeError for numbers, arrays or objects (JSON allows them). The error has no status, so the client gets a 500 instead of a 400 validation message.
  Evidence: `server/util/validate.js:8-10`, `server/services/catalog-import.js:14-16`
  Do: Reject non-string values in requireFields (400) or coerce with String() before trimming.
  _Revised: p1 change severity_

### R11 Reminders two days before due; reports emails sent `spec.r11`
`server/services/notify.js`

- **f-0015** · must · score 1 · confidence 0.95 · effort s · spec-conformance — Reminder job always reports 0 sent and can crash the process on a failure
  sendDueReminders uses due.forEach(async ...). forEach does not await the callbacks, so `return { sent }` runs before any increment: the response is always { sent: 0 } and the admin UI shows 'Sent 0 reminders' even when emails go out. Because the promises are not awaited either, a throw inside one (for example get('members') returning null so member.email fails, or a mail failure) is an unhandled rejection that terminates Node. SPEC 11 requires the job to report how many emails it actually sent.
  Evidence: `server/services/notify.js:16-21`, `ui/admin.js:36`
  Do: Use for (const loan of due) { try { await sendEmail(...); sent += 1 } catch (e) { log.warn(...) } } and return sent after the loop.

- **f-0051** · should · score 2 · confidence 0.65 · effort m · spec-conformance — Reminders only go out when staff press a button, and pressing it twice emails everyone twice
  sendDueReminders is called only from POST /api/admin/reminders (admin.js:16-18); there is no timer or schedule anywhere in server/. The loans it selects are not marked as reminded, so a second run on the same day sends every member another copy. SPEC 11 says reminders go out two days before a loan is due.
  Evidence: `server/routes/admin.js:16-18`, `server/services/notify.js:12-15`, `server/app.js:35`
  Do: Run the job on a daily schedule and store reminderSentAt on each loan, skipping loans that already have it.

### R12 Every form control has a visible label `spec.r12`
`ui/search.html`

- **f-0016** · must · score 1 · confidence 0.95 · effort s · accessibility — Search box has no label, only a placeholder
  The q input is identified only by placeholder='Title or author', which disappears on typing and is not a visible label. The form has role=search but no <label>. The account and admin forms are labelled correctly, so this is the one violation of SPEC 12.
  Evidence: `ui/search.html:16`
  Do: Add <label for="q">Title or author</label> before the input.

### R13 Result count announced to screen readers `spec.r13`
`ui/search.html`

- **f-0017** · must · score 1 · confidence 0.95 · effort s · accessibility — Result count is not announced to screen readers
  The count is written into a plain <p id="result-count"> with textContent. It has no role=status or aria-live, so a screen reader user submitting a search hears nothing about the number of results. SPEC 13 requires the new count to be announced.
  Evidence: `ui/search.html:19`, `ui/search.js:15`
  Do: Make the element role="status" (or aria-live="polite") in the initial HTML so changes are announced.

### R14 Every action works by keyboard `spec.r14`
`ui/book.html`

- **f-0018** · must · score 1 · confidence 0.95 · effort s · accessibility — Place hold is a <span>, unreachable by keyboard
  book.html renders the Place hold action as <span class="button"> with a click listener. A span is not focusable and has no button role, so keyboard and screen reader users cannot place a hold at all. Other actions (Renew, Register, Add book) use real buttons.
  Evidence: `ui/book.html:18`, `ui/book.js:32`
  Do: Use <button type="button" id="place-hold">Place hold</button>; the .button style already covers buttons.

### R15 Dialogs move/keep focus and close on Escape `spec.r15`
`ui/modal.js`

- **f-0019** · must · score 1 · confidence 0.95 · effort m · accessibility — Dialog neither moves focus, traps it, nor closes on Escape
  openDialog appends the backdrop and returns. It never focuses the dialog or Close button, has no keydown handler (so Escape does nothing), has no focus trap, does not make the page behind inert, and does not return focus to the trigger when closed. Keyboard users stay on the button underneath and can tab out of the 'modal'. Violates all four clauses of SPEC 15.
  Evidence: `ui/modal.js:4-23`
  Do: Save document.activeElement, focus the Close button on open, trap Tab inside the dialog, close on Escape, and restore focus on close. Or use a native <dialog> with showModal().

### R16 Text meets WCAG AA contrast `spec.r16`
`ui/styles.css`

- **f-0020** · must · score 1 · confidence 0.90 · effort s · accessibility — Loan text uses #b0b0b0 on white, about 2.2:1
  --muted is #b0b0b0 and .loan sets color: var(--muted), which is the colour of every non-overdue loan row on white. That is roughly 2.2:1, far below 4.5:1 AA for body text. The overdue colour #b3261e and the accent are fine.
  Evidence: `ui/styles.css:7`, `ui/styles.css:63-66`
  Do: Use a grey of at least 4.5:1 on #fff, e.g. #595959 or darker. Done when a contrast checker reports >= 4.5:1.

### R17 Overdue loans say Overdue in words `spec.r17`
`ui/account.js`

- **f-0021** · must · score 1 · confidence 0.95 · effort s · accessibility — Overdue is shown by colour only
  An overdue loan only gets the class loan--overdue (red text); the visible text is the same 'Title, due Date' string as any other loan and nothing says 'Overdue'. Colour-blind and screen reader users cannot tell. SPEC 17 requires the word.
  Evidence: `ui/account.js:21-23`, `ui/styles.css:68-70`
  Do: Prefix or append 'Overdue' to the loan text when overdue, e.g. `Overdue: ${title}, was due ${date}`.

### R18 Data tables use header cells `spec.r18`
`ui/admin.html`

- **f-0022** · must · score 1 · confidence 0.95 · effort s · accessibility — Overdue table has no header cells
  The staff table's first row is <tr><td>Title</td><td>Member</td><td>Due</td></tr>, i.e. data cells styled as headers, with no <th>, thead or scope. Assistive tech cannot associate cells with column names. SPEC 18 requires header cells.
  Evidence: `ui/admin.html:16-19`
  Do: Use <thead><tr><th scope="col">Title</th>...</tr></thead> and keep rows in the tbody.

### R19 Branch hours show matching weekday name (Sunday=0) `spec.r19`
`server/routes/branches.js`

- **f-0023** · must · score 1 · confidence 0.95 · effort s · spec-conformance — Weekday names start at Monday, so every branch day is off by one
  DAY_NAMES is ['Monday', ..., 'Sunday'] and is indexed with the stored day number. SPEC 19 stores Sunday as 0, so 0 shows 'Monday', 1 'Tuesday' and so on; 6 (Saturday) shows 'Sunday'. Hours are published under the wrong weekday.
  Evidence: `server/routes/branches.js:4`, `server/routes/branches.js:9`
  Do: Start the array at 'Sunday'. Done when day 0 returns 'Sunday'.

### R20 Upcoming events soonest first `spec.r20`
`server/routes/events.js`

- **f-0024** · must · score 1 · confidence 0.95 · effort s · spec-conformance — Upcoming events are sorted latest first
  The comparator is b.startsAt.localeCompare(a.startsAt), which gives descending order, so the furthest-away event is at the top of What's on. SPEC 20 requires soonest to latest.
  Evidence: `server/routes/events.js:7`
  Do: Sort with a.startsAt.localeCompare(b.startsAt) (or compare Date values).

### Staff admin page `screen.admin`
`ui/admin.js`

- **f-0032** · should · score 2 · confidence 0.90 · effort s · crash-safety — Overdue list throws for non-staff or failed requests
  loadOverdue reads { overdue } without checking res.ok. A signed-out user gets 401 and a member 403, so overdue is undefined and overdue.map throws, leaving an empty table and no 'Staff only' message. The same is true of any 429.
  Evidence: `ui/admin.js:10-13`, `server/middleware/auth.js:17-19`
  Do: Check res.ok and show the server's error text instead of rendering rows.

- **f-0033** · should · score 2 · confidence 0.75 · effort m · usability — Overdue table shows the raw member id and a different date format from the loans page
  The Member column prints loan.memberId (an internal id like me_...), which staff cannot act on. Dates use toLocaleDateString() in the browser time zone whereas the member page formats in UTC with no year, so the same due date can read differently on the two screens. There is also no empty-state row.
  Evidence: `ui/admin.js:15`, `ui/account.js:11`
  Do: Have /api/admin/overdue include the member's display name and use one shared date formatter; add a 'No overdue loans' row.

### Book detail and place hold `screen.book`
`ui/book.js`

- **f-0029** · should · score 2 · confidence 0.80 · effort s · usability — Not-found book still offers Place hold and placing a hold can fail silently
  When /api/books/:id is not ok, load() sets the heading to 'Book not found' and returns, but the Place hold control stays rendered and active and posts the missing id. placeHold also calls res.json() without a guard and reads body.position, so a non-JSON reply throws. The h1 is empty until the first response arrives.
  Evidence: `ui/book.js:11-14`, `ui/book.js:22-29`, `ui/book.html:15-18`
  Do: Hide or disable the hold control when the book fails to load and wrap placeHold in try/catch with a user-readable message.

### What's on events page `screen.events`
`ui/events.js`

- **f-0034** · should · score 2 · confidence 0.85 · effort s · usability — Events page has no empty or error state
  events.js load() destructures { events } from the response with no res.ok check, so a failed request (429, 500, network) throws and leaves a bare heading. When there are no upcoming events the page shows only 'What's on' with nothing under it.
  Evidence: `ui/events.js:10-13`
  Do: In ui/events.js:10-13 check res.ok and show the error text, and render 'No upcoming events' for an empty list. Done when a failed request and an empty list each show a message.
  _Revised: p2 edit detail, p2 edit recommendation, p2 edit evidence_

### Search page `screen.search`
`ui/search.js`

- **f-0027** · should · score 2 · confidence 0.90 · effort s · crash-safety — Failed or rate-limited search throws and leaves stale results
  search() never checks res.ok. A 429 or 500 body is {error}, so data.items is undefined and data.items.map throws a TypeError in a promise nobody handles. The user sees the old results and old count with no message, and a network failure behaves the same.
  Evidence: `ui/search.js:13-17`
  Do: Check res.ok and catch errors, then show the server's message in the status region.

- **f-0026** · could · score 2 · confidence 0.85 · effort s · usability — Previous page is enabled before any search, driving page to 0 or below
  The pager buttons carry no disabled attribute in the HTML and are only updated after a search. Clicking Previous at first load runs page -= 1 so page becomes 0, then calls search(). The server clamps to 1 but the client state stays 0 or negative, so Next then requests page 1 again, and Next before a first search fires a request with an empty query.
  Evidence: `ui/search.html:22-23`, `ui/search.js:9`, `ui/search.js:35-42`
  Do: Render both buttons disabled initially (or hide the pager until results exist) and clamp page >= 1 in the handlers.
  _Revised: p2 change severity_

- **f-0028** · could · score 2 · confidence 0.80 · effort s · usability — Empty and zero-result states say only '0 books found'
  A blank query returns an empty list from the API (searchBooks returns [] for blank input), so submitting an empty box reports '0 books found' as if the catalogue were empty. A real no-match gives the same line, with no hint to check spelling or try the author.
  Evidence: `ui/search.js:15`, `server/services/search.js:6`
  Do: Prompt 'Enter a title or author' for a blank query and add a spelling/other-terms hint for zero results.

### Session/auth loading `server.auth`
`server/middleware/auth.js`

- **f-0047** · should · score 2 · confidence 0.60 · effort l · usability — Nothing creates a session, so signed-in routes cannot be reached
  loadUser looks up the x-session header in a 'sessions' table, but no route or code inserts into it, there is no seed data, and the UI never writes localStorage 'session'. Every member and staff route returns 401 and the UI only ever shows 'Sign in first.' with no way to sign in. SPEC does not specify login, so this may be intentionally stubbed; confidence is moderate.
  Evidence: `server/middleware/auth.js:5-7`, `server/app.js:18-36`, `ui/book.js:25`
  Do: Add a sign-in endpoint and page that stores a session token, or document the intended seeding and test accounts.

### Event registration `server.registrations`
`server/routes/events.js`

- **f-0048** · should · score 2 · confidence 0.90 · effort s · spec-conformance — A member can register for the same event repeatedly and use up its capacity
  register counts all registrations for the event and rejects at capacity, but never checks whether this member is already registered. Repeated POSTs by one person fill the event and each returns 201.
  Evidence: `server/routes/events.js:14-16`
  Do: Return 409 'You are already registered' if a registration exists for this event and member.

### Shared site footer `shared.footer`
`ui/components/footer.js`

- **f-0037** · should · score 2 · confidence 0.85 · effort m · usability — Footer refers to branch pages that do not exist
  The footer says opening hours and branches are on each branch page, but the UI has no branch page and nothing calls /api/branches, so the SPEC 19 weekday display is never shown to a visitor. The copy sends users to a dead end. The footer is also rendered only on the home page.
  Evidence: `ui/components/footer.js:6`, `ui/index.html:22`, `ui/index.html:27`
  Do: Add a branches page that renders /api/branches hours, or remove the sentence until it exists.

### Shared site header and nav `shared.header`
`ui/components/header.js`

- **f-0036** · should · score 2 · confidence 0.75 · effort s · usability — Staff page is not linked from the navigation
  LINKS in header.js lists Home, Search, Your loans and What's on only, so ui/admin.html (overdue list, add-book form, reminder button) is reachable only by typing the URL and staff have no route to it. Separately, aria-current is set with location.pathname.endsWith(href), which is false for Home at '/' because the path does not end in index.html.
  Evidence: `ui/components/header.js:2-7`, `ui/components/header.js:23`
  Do: In header.js:2-7 add ['admin.html', 'Staff'] to LINKS; in header.js:23 treat pathname '/' as index.html. Done when Staff appears in the nav and Home is marked current at '/'.
  _Revised: p1 edit detail, p1 edit recommendation_

### The product as a whole `system.overall`
`SPEC.md`

- **f-0052** · should · score 2 · confidence 0.80 · effort l · spec-conformance — Through-line: the requirements were written into the code but never run against it
  Ten of the thirteen server-side SPEC items and all seven interface items are broken, and most server defects are one-token slips in tidy code: due > now for due < now, Math.ceil for Math.floor, page * size for (page - 1) * size, two sort comparators the wrong way round, a weekday list that starts a day late, forEach(async) for a loop, swapped ISBN weights (with a comment above the code describing the correct weights). Around them is plumbing nobody would miss without running the app: nothing serves the UI, nothing creates a session, no data is seeded. The interface has the same shape: the markup for a dialog, a result count and a Place hold action exists, but not the behaviour (no focus handling, no live region, a span for a button). This product is not carelessly written; it is unexecuted. The thing to fix is the absence of a test per SPEC line and one end-to-end run, not another read-through, and a suite like that would have failed on all of the musts before this review started. The pass-3 check that the example ISBN in this very review was wrong is the same lesson applied to the reviewer.
  Evidence: `server/services/search.js:7`, `server/routes/loans.js:31`, `server/services/fines.js:8`, `server/routes/books.js:12`, `server/util/validate.js:23`, `ui/modal.js:4-23`, `server/app.js:18-36`
  Do: Add one automated test per SPEC number (server through the route handlers, UI through a browser or jsdom with an axe run) and run the app end to end once with a seeded member and staff account.

### Member profile routes `server.members`
`server/routes/members.js`

- **f-0046** · could · score 3 · confidence 0.85 · effort s · spec-conformance — Display name can be saved as blank
  requireFields rejects only undefined or '', so '   ' passes, is trimmed to '' and stored. staffNotes are correctly stripped from responses.
  Evidence: `server/routes/members.js:16-17`, `server/util/validate.js:9`
  Do: Trim before validating and reject an empty result with a 400.

### Shared message dialog `shared.modal`
`ui/modal.js`

- **f-0035** · could · score 2 · confidence 0.60 · effort s · usability — Dialogs stack and have a generic name
  Each openDialog call appends another backdrop, so a double-click on Renew or Register opens two stacked dialogs, and closing one reveals the other. The dialog is always named aria-label='Message', so a screen reader hears no context for what the message is about.
  Evidence: `ui/modal.js:5-22`, `ui/modal.js:11`
  Do: Remove any existing dialog before opening a new one and label the dialog with a heading such as 'Renew' or 'Hold'.
  _Revised: p1 change confidence_

### Shared stylesheet `shared.styles`
`ui/styles.css`

- **f-0038** · could · score 2 · confidence 0.80 · effort s · usability — Disabled buttons look identical to enabled ones
  button has a solid accent background with no :disabled rule, so the pager's Previous/Next look clickable when disabled, and nothing signals why. Keyboard focus-visible is handled, but disabled affordance is not.
  Evidence: `ui/styles.css:51-61`, `ui/search.js:26-27`
  Do: Add button:disabled { opacity: .6; cursor: not-allowed } with contrast that still meets AA, or hide the control.

### Home page `screen.index`
`ui/index.html`

- **f-0025** · note · score 4 · confidence 0.85 · effort s · usability — Home page has language, skip link, landmarks and real links
  Checked ui/index.html: lang is set, skip link targets #main, a single h1, links are real anchors, header and footer are rendered by shared components. Nothing wrong found.
  Evidence: `ui/index.html:3`, `ui/index.html:11-21`
  Do: No change needed.

### Config constants `server.config`
`server/config.js`

- **f-0043** · note · score 4 · confidence 0.90 · effort s · spec-conformance — Config values match SPEC numbers
  loanDays 14, maxRenewals 1, 25 cent fine, 1000 cent cap, reminder 2 days, 60 requests/min, page size 20/50 all agree with SPEC 2, 4, 5, 6, 10 and 11. The bugs are in the code that uses them.
  Evidence: `server/config.js:4-11`
  Do: No change needed.

### In-memory store `server.db`
`server/db.js`

- **f-0042** · note · score 3 · confidence 0.80 · effort s · crash-safety — In-memory store is small and consistent
  Maps keyed by id, insert generates prefixed ids. Checked ids: table-name prefixes (bo, lo, ho, co, me, ev, re, br, se) do not collide. State is lost on restart, which the README states.
  Evidence: `server/db.js:12-16`, `README.md:6`
  Do: No change needed.

### Error-to-response mapping `server.errors`
`server/middleware/errors.js`

- **f-0041** · note · score 4 · confidence 0.85 · effort s · security — Error mapper hides internals from clients
  toResponse returns status and message only for errors with status < 500 and a generic message plus a logged stack for everything else. Checked: no stack leaks into the response body. The gap is upstream, in what is thrown without a status (see server.app).
  Evidence: `server/middleware/errors.js:6-12`
  Do: No change needed here.

### Health route `server.health`
`server/routes/health.js`

- **f-0045** · note · score 4 · confidence 0.85 · effort s · crash-safety — Health route is simple and correct
  Returns ok and uptime seconds with no data access; it is counted by the rate limiter like other routes.
  Evidence: `server/routes/health.js:4-6`
  Do: No change needed.

### Util modules: dates, ids, log, money, strings `server.util`
`server/util/dates.js`

- **f-0044** · note · score 4 · confidence 0.80 · effort s · spec-conformance — Date, id, log, money and string helpers read correctly
  dates.js uses UTC day arithmetic consistently, ids.js uses randomUUID, log.js filters by LOG_LEVEL, money.js formats integer cents, strings.js slugifies. No defect found. validate.js is covered under R9.
  Evidence: `server/util/dates.js:5-15`, `server/util/ids.js:4-6`, `server/util/money.js:5-7`
  Do: No change needed.

### R4 Loan lasts 14 days `spec.r04`
`server/routes/loans.js`

- **f-0004** · note · score 4 · confidence 0.90 · effort s · spec-conformance — 14-day loan period is implemented correctly
  checkout sets dueAt = now + config.loanDays and config.loanDays is 14. Checked checkout and config only; state transitions are covered under R5/R6/R7.
  Evidence: `server/routes/loans.js:16`, `server/config.js:4`
  Do: No change needed.

### R8 Only staff can use admin routes `spec.r08`
`server/middleware/auth.js`

- **f-0010** · note · score 4 · confidence 0.90 · effort s · spec-conformance — Admin routes are all behind requireStaff
  Both /api/admin/* routes and the staff-only return and next-holder routes use requireStaff, which returns 401 without a user and 403 unless role === 'staff'. It fails closed. Checked the route table and auth.js.
  Evidence: `server/app.js:30`, `server/app.js:32-35`, `server/middleware/auth.js:16-20`
  Do: No change needed.

### R10 Rate limit 60 requests per minute per client `spec.r10`
`server/middleware/rate-limit.js`

- **f-0013** · note · score 4 · confidence 0.85 · effort s · spec-conformance — 60-per-minute limit is enforced per client address
  rateLimit counts requests per req.ip in a fixed 60 s window and returns 429 from the 61st request, before routing. It matches SPEC 10 as written. Note a fixed window allows a burst across a window boundary, which SPEC does not forbid.
  Evidence: `server/middleware/rate-limit.js:7-22`, `server/app.js:66-67`
  Do: No change needed for the spec.

## Retracted

Retraction is a state, not an erasure — a later pass can reverse any of these.

- `f-0014` (spec.r10) — Rate-limit table is never pruned · retracted in pass 1 by the skeptic: Unpruned rate-limit Map needs very many distinct client addresses to matter on an in-memory demo server; user harm is theoretical and nobody is named.

## Deliberation

### Pass 1

- **skeptic** (confidence 0.85) — Re-opened the evidence behind every must. The twelve SPEC-behaviour musts (search.js:7, books.js:12, availability.js:6, loans.js:31, fines.js:8, holds.js:16, validate.js:23, notify.js:16, branches.js:4, events.js:7) each cite a single line that visibly does the wrong thing, so they stand. The UI musts (search.html:16, search.html:19, book.html:18, modal.js, styles.css:63-66, account.js:21-23, admin.html:17) are each a literal absence of the required markup. The only claim resting on a threat rather than a defect is the rate-limit table never being pruned: it needs millions of distinct addresses against an in-memory demo store, so the harm is theoretical and I retract it. The R10 note stays.
- **builder** (confidence 0.70) — Two findings are not yet actionable. The header finding mixes two problems in one sentence (missing staff link, Home not marked current at '/') and the recommendation does not say where each fix goes. The body-parsing finding lists the failure modes but cites no line for the size cap it recommends. Both get rewritten so a reader can open the file and make the change.
- **dreamer** (confidence 0.70) — Reading across the hold flow: placeHold, queueFor and giveBack never set filledAt or hold-shelf, and checkout only accepts copies in state 'shelf'. If a copy ever does reach 'hold-shelf', the member it is being held for is the one person the checkout route refuses, because it answers 'That copy is not on the shelf.' So the hold shelf is a dead end from both directions, which is a separate defect from the queue order bug. Also noting for later passes: every page's fetch assumes success (search, account, admin and events all destructure the body without res.ok), which looks like a missing shared fetch helper rather than four independent mistakes.
- **empath** (confidence 0.70) — Ranking by reach, stakes and recoverability. The unserved UI (app.js:81) and missing sign-in (auth.js:5-7) hit every visitor, so they stay at the top; the sign-in finding is a guess about scope so its confidence stays at 0.6 rather than a firm claim. Non-string title/ISBN on add-book is reachable only by staff typing into a browser form that can only send strings, so the 500 is far less likely than the other should items and drops to could. The double-click dialog stacking needs a click inside the fetch round trip; it is real but low reach, so its confidence drops.

Resolution: 1 add, 2 edit, 2 change, 1 delete (plus 48 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.80) — Re-checked the evidence behind each should and could as well as the musts. The renew-a-returned-loan finding holds: giveBack only sets returnedAt on the stored row (loans.js:46), the row stays in the Map, and renew never looks at that field (loans.js:24-25). The sign-in finding already says it may be an intentional stub and carries 0.6 confidence, so it is not overclaimed. The blank-query copy finding rests on a measurable fact (search.js:6 returns [] so the UI prints '0 books found'). I looked for duplicates among the server findings and found none that share a root cause: the hold-shelf checkout refusal (loans.js:9) and the queue order (holds.js:16) are different lines with different fixes. Nothing to retract.
- **builder** (confidence 0.75) — The events-page finding (f-0034) still says members can click Register repeatedly, which is the symptom of the server-side duplicate-registration bug already filed as f-0048. Left as is the two findings double count one problem, so f-0034 is narrowed to the missing empty and error states and the server finding owns the duplicate. No other finding lacks a file, line and fix.
- **dreamer** (confidence 0.80) — Two places the first pass never opened. First, handle() calls new URL(raw.url, ...) at app.js:57 outside the try block. A request line such as `GET //` makes URL throw Invalid URL (checked with node: '//' and '///' throw), the async createServer callback rejects, and the unhandled rejection takes the whole process down, with the client's socket left hanging. That is one unauthenticated request that stops the library for everyone. Second, the reminder job: SPEC 11 says reminders go out two days before due, but nothing schedules sendDueReminders, it only runs when a staff member presses the button, and it has no sent marker, so pressing it twice on the same day emails every member twice. Also still the cross-page pattern from pass 1: the UI has no shared fetch wrapper, and four pages crash on a non-ok response.
- **empath** (confidence 0.75) — Re-ranked by reach, stakes and recoverability. A one-line request that kills the server has the highest stakes of anything found, since it takes down every member's loans and holds, and it needs no account, so it is a must. The pager issue on the search page needs the user to click Previous before searching at all; recoverable with one more click, so it drops from should to could. Signed-out visitors reach the loans page from both the home page and the header, so the account-page crash stays a must.

Resolution: 2 add, 1 edit, 1 change.

### Pass 3

- **skeptic** (confidence 0.90) — Ran the pure functions rather than trusting my reading. Fine rounding is confirmed: fineFor returns 25 cents for 1 hour late and 50 for 25 hours. Contrast is confirmed by computing WCAG luminance: #b0b0b0 on white is 2.17:1, so the 2.2 figure holds; the danger colour is 6.54 and the accent 7.06, so those are fine. The ISBN finding did NOT survive intact. Its worked example, 9780306406157, is accepted by the current code (the 3,1 and 1,3 weightings happen to agree for that number because the even-index and odd-index digit sums differ by a multiple of 5), so the sentence saying it is rejected is false and the 'done when' test would already pass. The defect itself is real: over 20,000 generated numbers the code rejected 1,596 valid ISBN-13s and accepted 1,596 invalid ones, and 9780131103627, 9780262033848, 9780596517748, 9781491950296 and 9780134685991 are all valid but rejected. The finding is kept and corrected, not retracted. Everything else I re-opened holds.
- **builder** (confidence 0.85) — The ISBN finding needs its detail and recommendation rewritten with an example that actually fails (9780131103627) and the measured counts, and its 'done when' check must be a number that fails today and passes after the fix. Every other recommendation names a file, a line and a check.
- **dreamer** (confidence 0.80) — Reading the whole set at once: ten of the thirteen server-side SPEC items and all seven interface items are broken, and almost every server defect is a single token slip in otherwise tidy code: `due > now` for `due < now`, `Math.ceil` for `Math.floor`, `page * size` for `(page - 1) * size`, a sort comparator the wrong way round in two places, a weekday list starting a day late, `forEach(async)` for a loop, the weights swapped in the ISBN check. The ISBN function even carries a comment stating the correct weights above code that does the opposite. Alongside that sits missing plumbing nobody would notice without running it: nothing serves the UI, nothing creates a session, no seed data exists. Taken together the set describes a codebase where the requirements were written into names, comments and config but nothing was ever run against them. The fix is a small test per SPEC line, not another review. On the UI side the pattern is the same: the markup exists but the behaviour does not (a dialog without focus handling, a result count without a live region, a 'button' that is a span). Recording this as a through-line on a system-level unit.
- **empath** (confidence 0.75) — Re-checked the ranking against reach, stakes and recoverability. Top of the list stays: the server cannot be reached with the UI (no static serving), no one can sign in, and the one-request crash. Below those are the wrong-answer bugs members meet daily (search misses, page 1 skipping 20 results, hold queue backwards, renew refused when it should be allowed). Nothing needs moving. The through-line should not be ranked above the must findings, so it is filed as a should.

Resolution: 1 add, 1 edit, 1 unit-add.

### Pass 4

- **skeptic** (confidence 0.90) — Imported the actual modules, seeded the in-memory store and called the handlers. Results: searchBooks('dune') and searchBooks('Dune') both return 0 against a book titled 'Dune 0' (R1 holds, and is worse than described: even an exact-case query fails because the query is lowercased and the title is not); listBooks page 1 of 45 matches starts at 'dune 20', page 2 holds 5 items and page 3 is empty (R2); availableCopies is 1 for one hold-shelf and one loaned copy (R3, should be 0); two holds placed in order both report position 1 and the queue head is not the first requester (R7); day 0 renders as 'Monday' (R19); events list 'later' before 'soon' (R20); renewing a loan due in 3 days returns 409 and one overdue by 3 days returns 200 (R5); sendDueReminders returns { sent: 0 } with a loan due in two days (R11). Fine rounding (25 cents for 1 hour) and the ISBN counts were confirmed in pass 3. Every server must reproduces. UI musts are literal markup absences that I re-read and the contrast ratio was computed (2.17). Nothing to retract.
- **builder** (confidence 0.80) — Re-read every recommendation for file, line and a check that fails today. R2's check (page 1 returns the first 20 results) now has a concrete failing case from the run above; the ISBN recommendation uses 9780131103627, which fails today. No edit needed.
- **dreamer** (confidence 0.75) — Looked again for units or flows nobody opened: every file in server/ and ui/ maps to a unit, the through-line is on system.overall, and the two things I could not execute (a live HTTP run, the '//' crash end to end, because the sandbox would not let the server serve a request) are named in the findings with their lower confidence. Nothing new to add.
- **empath** (confidence 0.80) — Ranking re-read. Reach and stakes order is unchanged: unserved UI, no sign-in and the one-request crash first, then the wrong-answer bugs that members hit daily, then accessibility musts that exclude keyboard and screen reader users, then polish. Nothing outranks something it should not.

Resolution: no deltas.

## Ledger

61 deltas across 4 passes: 52 add, 4 edit, 3 change, 1 delete, 1 unit-add.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 49 add, 2 edit, 2 change, 1 delete | builder, dreamer, empath, skeptic |
| 2 | 2 add, 1 edit, 1 change | builder, dreamer, empath |
| 3 | 1 add, 1 edit, 1 unit-add | builder, dreamer |
| 4 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
