# Ponder — the library app against SPEC.md

`library-spec-review` · lens **code** · status **converged** · 4 passes of a 4-pass budget · generated 2026-12-11T19:05:42.535Z

| | |
|---|---|
| Subject | the library app against SPEC.md |
| Lens | code — unit = file, 6 dimensions |
| Project | `$WS` |
| Passes | 4 run · min 2 · max 4 |
| Coverage | 1.00 — 40 of 40 files graded |
| Findings | 53 total · 53 open · 0 resolved · 0 deferred · 0 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.04 | 0.17 | 0.00 | 0.07 | 0 | 0.00 | 4 | continue (default) | continue |
| 3 | 1.00 | 0.00 | 0.08 | 0.00 | 0.03 | 0 | 0.00 | 4 | continue (default) | continue |
| 4 | 1.00 | 0.00 | 0.00 | 0.00 | 0.00 | 1 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

None. Every decision followed the engine's advice.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.30 | — | — | Pass 1 will find the SPEC-breaking server bugs (paging, search case, renew, fines, holds, events, branches, ISBN, reminders) plus UI a11y gaps in modal/book/search/admin/account; pass 2 will trim duplicates. |
| 2 | 0.10 | 0.17 | 0.07 | Pass 2 re-verifies evidence and finds the set mostly holds; expect only a small number of edits and perhaps one missed UI or API defect. |
| 3 | 0.05 | 0.08 | 0.03 | Pass 3 executes the last unexecuted claims (type crash, unhandled rejection); expect only evidence edits and a confidence bump, no new ground. |
| 4 | 0.00 | 0.00 | 0.00 | Pass 4 is quiet: every claim is executed or labelled a hypothesis, anchors resolve, SPEC checklist is closed; expect zero deltas. |

## Coverage

40 files enumerated, 40 graded.

## Findings

### server/routes/books.js `server.routes.books`
`server/routes/books.js`

- **f-0001** · must · score 1 · confidence 0.95 · effort xs · boundary-conditions — Paging skips the first page (SPEC 2)
  GET /api/books?q=x&page=1&size=20 slices results at page*size (books.js:12), i.e. items 20-39. SPEC 2 says page starts at 1, so page 1 must return items 0-19. Expected: page 1 = first `size` items. Actual: the first `size` matches are never returned, and the last page of a result set comes back empty (25 matches, page 2 -> slice(40,60) = []). The UI's search.js starts at page 1 and its Next button uses page*size >= total, so users never see the best matches. Executed in pass 2 by calling listBooks with 25 matching books: page 1 (size 20) returned 5 items starting at "book 20", and page 2 returned 0 items.
  Evidence: `server/routes/books.js:9-13`, `SPEC.md:6`, `ui/search.js:9`
  Do: Slice with (page - 1) * size as the start: results.slice((page - 1) * size, (page - 1) * size + size). Done = page=1 returns the first `size` matches and page=ceil(total/size) returns the remainder.
  _Revised: p2 edit detail_

### server/routes/events.js `server.routes.events`
`server/routes/events.js`

- **f-0009** · must · score 1 · confidence 0.97 · effort xs · correctness — Upcoming events are sorted latest-first (SPEC 20)
  listEvents sorts with `b.startsAt.localeCompare(a.startsAt)` (events.js:7), which is descending. SPEC 20: soonest to latest. The UI (events.js:12-13) renders in API order, so next week's event is shown below next year's. Executed in pass 2: events starting in 3, 1 and 2 days were returned in the order 3d, 2d, 1d.
  Evidence: `server/routes/events.js:5-8`, `ui/events.js:12-13`, `SPEC.md:34`
  Do: Swap to a.startsAt.localeCompare(b.startsAt). Done = events at T+1d, T+3d, T+2d are returned in order T+1d, T+2d, T+3d.
  _Revised: p2 edit detail_

- **f-0010** · could · score 2 · confidence 0.60 · effort xs · state-and-concurrency — One member can register repeatedly and consume all capacity (not in SPEC)
  register() counts registrations for the event (events.js:14) and inserts another with no check for an existing (eventId, memberId) pair (events.js:16). A member clicking 'Register' N times takes N seats and can fill an event alone. SPEC doesn't forbid it, so this is an oversight hypothesis.
  Evidence: `server/routes/events.js:11-18`
  Do: Return 409 'You're already registered' when a registration for this member and event exists. Done = a second POST by the same member returns 409 and does not change the seat count.

### server/routes/holds.js `server.routes.holds`
`server/routes/holds.js`

- **f-0007** · must · score 1 · confidence 0.95 · effort xs · correctness — Hold queue is served last-in-first-out (SPEC 7)
  queueFor sorts by createdAt descending (`b.createdAt.localeCompare(a.createdAt)`, holds.js:16). nextHolder returns the first element of that queue (holds.js:21-22), so staff are told to serve the NEWEST hold first, and placeHold reports position = index+1 in the same reversed order (holds.js:10), so the first person to place a hold is told they are last. SPEC 7: first come, first served. Executed in pass 2: with member A placing a hold and then member C placing a hold on the same book, C was told position 1 and nextHolder returned C's hold, not A's.
  Evidence: `server/routes/holds.js:14-23`, `server/routes/holds.js:10`, `SPEC.md:15`
  Do: Sort ascending: a.createdAt.localeCompare(b.createdAt). Done = with holds placed A then B, nextHolder returns A's id and B's position is 2.
  _Revised: p2 edit detail_

- **f-0008** · could · score 2 · confidence 0.50 · effort m · state-and-concurrency — Holds are never filled and no copy ever moves to 'hold-shelf' (gap, not an explicit SPEC line)
  grep shows `filledAt` is only read (holds.js:7, 15) and 'hold-shelf' is only read (availability.js:6); nothing in server/ writes either. A returned book goes straight back to 'shelf' (loans.js:47), so a hold never reserves a copy, the queue never shrinks, and nextHolder keeps returning the same hold. SPEC 3 and 7 presuppose that copies wait on the hold shelf and holds are served in order. Labelled as a gap/hypothesis: the intended fulfilment flow may be unwritten rather than broken.
  Evidence: `server/routes/holds.js:7`, `server/routes/holds.js:15`, `server/routes/loans.js:47`, `server/services/availability.js:6`
  Do: On giveBack, if queueFor(loan's bookId) is non-empty, set the copy to 'hold-shelf' and stamp the first hold's filledAt; confirm the intended flow with the owner first.

### server/routes/loans.js `server.routes.loans`
`server/routes/loans.js`

- **f-0004** · must · score 1 · confidence 0.97 · effort xs · correctness — Renew rule is inverted: on-time loans are refused, overdue loans are renewable (SPEC 5)
  renew() returns 409 'Overdue loans cannot be renewed.' when `due > now` (loans.js:31-33), which is true for a loan that is NOT yet due. So a member renewing a loan a week before the due date is told it is overdue and refused, and a loan that really is past due passes the guard and gets another 14 days. SPEC 5: renew once, only before it is due; overdue cannot be renewed. Expected: refuse when due <= now. Actual: refuse when due > now. This also means the ui/account.js 'Renew' button can only ever succeed on overdue loans. Executed in pass 2 by calling renew: a loan due in 7 days returned 409 "Overdue loans cannot be renewed."; a loan 3 days overdue returned 200 and was renewed.
  Evidence: `server/routes/loans.js:26-33`, `SPEC.md:11`
  Do: Change the guard to `if (due <= now)` (keep the message). Done = renewing a loan due tomorrow returns 200 with dueAt +14 days; renewing a loan due yesterday returns 409; a second renewal returns 409.
  _Revised: p2 edit detail_

- **f-0005** · could · score 2 · confidence 0.60 · effort xs · state-and-concurrency — A returned loan can still be renewed (not in SPEC; likely oversight)
  renew() looks up the loan by id and member only (loans.js:24-25); it never checks loan.returnedAt, unlike giveBack (loans.js:43) and myLoans (loans.js:52). Once the renew guard is fixed, a member could renew a loan they already returned before its due date, moving dueAt and bumping renewals on a closed loan. SPEC is silent on returned loans, so this is a hypothesis about intent: the other handlers treat a returned loan as closed.
  Evidence: `server/routes/loans.js:24-25`, `server/routes/loans.js:43`, `server/routes/loans.js:52`
  Do: Return 404 'No open loan' when loan.returnedAt is set, matching giveBack. Done = renewing a returned loan returns 404 and does not change dueAt.

### server/services/availability.js `server.services.availability`
`server/services/availability.js`

- **f-0003** · must · score 1 · confidence 0.90 · effort xs · correctness — Hold-shelf copies are counted as available (SPEC 3)
  availableCopies counts copies whose state is 'shelf' OR 'hold-shelf' (availability.js:6). SPEC 3 says copies waiting on the hold shelf for someone else are not available. A book whose only copy is reserved for another member is shown as '1 of 1 copies available' on book.html (book.js:19), inviting a checkout the member can't make. (checkout in loans.js:9 rejects non-'shelf' copies, so the UI and API disagree.) Executed in pass 2: with one copy in state shelf and one in hold-shelf, availableCopies returned 2 of 2.
  Evidence: `server/services/availability.js:4-7`, `server/routes/loans.js:9`, `SPEC.md:7`
  Do: Count only c.state === 'shelf' in availableCopies. (Holds are not linked to specific copies, so a per-member exception for the person a copy is reserved for can't be computed; add that only after copies record who they are held for.) Done = a book with one 'hold-shelf' copy and one 'shelf' copy reports available 1, copies 2.
  _Revised: p1 edit recommendation, p2 edit detail_

### server/services/fines.js `server.services.fines`
`server/services/fines.js`

- **f-0006** · must · score 1 · confidence 0.98 · effort xs · boundary-conditions — Fine rounds partial days up, so a few hours late costs 25c (SPEC 6)
  daysLate = Math.ceil(lateMs / DAY_MS) (fines.js:8). SPEC 6: 25 cents per FULL day late; a few hours late costs nothing. Reproduced: a loan returned 3 hours after dueAt gave fineFor = 25 (expected 0), and 1 day 3 hours late gave 50 (expected 25). The cap logic (fines.js:9) and the lateMs <= 0 guard are correct.
  Evidence: `server/services/fines.js:5-10`, `SPEC.md:12`
  Do: Use Math.floor(lateMs / DAY_MS). Done = 3h late -> 0, exactly 1 day -> 25, 1d3h -> 25, 100 days -> 1000.

### server/services/notify.js `server.services.notify`
`server/services/notify.js`

- **f-0015** · must · score 1 · confidence 0.98 · effort xs · correctness — Reminder job always reports sent: 0 (SPEC 11)
  sendDueReminders iterates with due.forEach(async ...) (notify.js:16-20) and returns { sent } on line 21 immediately; forEach does not await the async callbacks, and `sent += 1` runs only after the first await, i.e. after the return value has been read. Reproduced: with one loan due in two days, the email was logged and the function returned { sent: 0 }. SPEC 11: the job reports how many emails it actually sent. The staff UI therefore shows 'Sent 0 reminders.' every time (admin.js:36).
  Evidence: `server/services/notify.js:12-22`, `ui/admin.js:36`, `SPEC.md:21`
  Do: Use for (const loan of due) { await sendEmail(...); sent += 1; } (or Promise.allSettled and count fulfilled). Done = one due loan returns { sent: 1 }.

- **f-0016** · should · score 2 · confidence 0.85 · effort s · error-handling — A failed email send becomes an unhandled rejection that can crash the server
  The async forEach callback (notify.js:16-20) is never awaited or caught, so any rejection from sendEmail (the production mail relay, notify.js:8) or a TypeError from member.email when the member is missing (notify.js:17-18) is an unhandled promise rejection. On Node 15+ that terminates the process, so one bad send during POST /api/admin/reminders takes the whole API down. Today sendEmail only logs, so this is a latent risk (hypothesis about production relay behaviour), but the missing guard is verifiable in the code. Also, a failed send would still be counted as sent if only the counter bug is fixed. Executed in pass 3: with one due loan whose member row is missing, sendDueReminders returned {sent:0} and then the process died with an uncaught TypeError ("Cannot read properties of null (reading 'email')") and exit code 1. A missing member isn't reachable through the API today (no delete route), so the realistic trigger remains a rejecting mail relay; the un-caught-rejection mechanism itself is confirmed.
  Evidence: `server/services/notify.js:7-10`, `server/services/notify.js:16-20`
  Do: Loop with await inside try/catch, log failures with log.warn, count only successes, and skip loans whose member is missing. Done = a throwing sendEmail leaves the process alive and the response reports the successes only.
  _Revised: p3 edit detail, p3 change confidence_

- **f-0052** · should · score 2 · confidence 0.70 · effort m · state-and-concurrency — Nothing schedules the reminder job; a missed day means no reminder, a repeated click re-sends (SPEC 11)
  SPEC 11 says reminders go out two days before a loan is due. sendDueReminders only runs when a signed-in staff member calls POST /api/admin/reminders (app.js:35, admin.js:16-18) or clicks the button (admin.js:33-37); grep finds no timer, cron or scheduler anywhere. It selects loans whose due day equals exactly today+2 (notify.js:13-14), so if nobody runs it on a given day those members never get a reminder. Loans carry no reminded flag (notify.js:14 filters only on returnedAt and due day), so running it twice the same day emails the same members twice; the staff UI always says "Sent 0 reminders" (see the counter finding), which invites that second click. Partly hypothesis: an external cron holding a staff session may be the intended trigger, but no such session can be created (see auth finding).
  Evidence: `server/services/notify.js:12-22`, `server/routes/admin.js:16-18`, `server/app.js:35`, `ui/admin.js:33-37`
  Do: Run the job from a daily timer (or document the cron), stamp loan.remindedAt after a successful send and skip stamped loans, and consider matching "due within 2 days and not yet reminded" so one missed run does not lose a reminder. Done = running the job twice in a day sends one email per due loan and the second run reports sent 0.

### server/services/search.js `server.services.search`
`server/services/search.js`

- **f-0002** · must · score 1 · confidence 0.98 · effort xs · correctness — Search is case-sensitive; mixed-case queries never match (SPEC 1)
  The query is lower-cased (search.js:5) but book.title and book.author are compared as stored (search.js:7). Reproduced by importing the module: with a book {title:'Dune', author:'Frank Herbert'}, searchBooks('dune') returned 0 and searchBooks('Dune') returned 0, because the lower-cased needle 'dune' is looked up inside 'Dune'. Any title or author containing a capital letter is unfindable, which is nearly every real record. SPEC 1 requires case-insensitive matching of titles and authors.
  Evidence: `server/services/search.js:5-7`, `SPEC.md:5`
  Do: Compare book.title.toLowerCase().includes(q) \|\| book.author.toLowerCase().includes(q). Done = searchBooks('DUNE'), 'dune' and 'Dune' all return the book.

### server/util/validate.js `server.util.validate`
`server/util/validate.js`

- **f-0012** · must · score 1 · confidence 0.98 · effort xs · correctness — ISBN-13 check uses the weights the wrong way round (SPEC 9)
  Weights should be 1,3,1,3... starting at the first digit; the code applies 3 at even indexes and 1 at odd ones (`i % 2 === 1 ? 1 : 3`, validate.js:23), contradicting its own comment on line 17. Reproduced: valid ISBN 9780131103627 -> isValidIsbn13 false; 9780131103629 (wrong check digit) -> true. (9780306406157 passes only by coincidence, because its odd/even digit sums differ by a multiple of 5.) Staff are blocked from adding most real books and bad ISBNs get in.
  Evidence: `server/util/validate.js:17-27`, `SPEC.md:19`
  Do: Use `i % 2 === 0 ? 1 : 3`. Done = 9780131103627 and 9780306406157 are valid; 9780131103629 and 9780306406158 are invalid.

### ui/account.js `ui.account`
`ui/account.js`

- **f-0039** · must · score 1 · confidence 0.95 · effort xs · correctness — Overdue loans are marked only by colour, never in words (SPEC 17)
  An overdue loan gets class loan--overdue (account.js:21-22) but its text is the same sentence as any loan, '<title>, due <date>' (account.js:23). The only difference is the red text colour (styles.css:68-70), so the word 'Overdue' never appears for screen-reader or colour-blind users. SPEC 17: overdue loans say 'Overdue' in words, not only in colour.
  Evidence: `ui/account.js:21-23`, `ui/styles.css:68-70`, `SPEC.md:29`
  Do: Build the row text as `${loan.title}, due ${dueLabel(loan)}` plus ' - Overdue' when overdue (or a visible badge element with that text) in account.js:23. Done = an overdue row reads 'Overdue' to a screen reader and in a greyscale screenshot.
  _Revised: p1 edit title, p1 edit detail, p1 edit recommendation, p1 edit evidence_

- **f-0040** · should · score 2 · confidence 0.85 · effort s · error-handling — Signed-out or failed load leaves a blank list; an empty list has no message; Renew is offered when it can't work
  loadLoans does not check res.ok (account.js:15-16). Signed out, GET /api/loans returns 401 {error}, so `const { loans }` is undefined and loans.map throws (account.js:19), leaving an empty section with no explanation. A member with no loans also sees nothing under 'Your loans' (account.js:18-36). Every row gets a Renew button even when the loan is overdue or already renewed (account.js:24-33), so users learn the rule from an error dialog. The profile form isn't prefilled with the current name and its failure message is generic (account.js:41-43).
  Evidence: `ui/account.js:14-37`, `ui/account.js:39-44`, `ui/account.html:15`
  Do: Handle 401 with 'Sign in to see your loans', show 'You have no loans' for [], hide or disable Renew with the reason when renewals >= 1 or the loan is overdue, and prefill the name from GET /api/me. Done = each of signed-out, empty, and failed shows its own message.

### ui/book.html `ui.book-html`
`ui/book.html`

- **f-0033** · must · score 1 · confidence 0.97 · effort xs · correctness — 'Place hold' is a <span>, unreachable by keyboard (SPEC 14)
  The only hold action is `<span class="button" id="place-hold">` (book.html:18) with a click listener (book.js:32). A span is not focusable and has no button role, so keyboard and screen-reader users cannot place a hold. It also is shown even when the book failed to load (see book.js finding).
  Evidence: `ui/book.html:18`, `ui/book.js:32`, `SPEC.md:26`
  Do: Make it <button type="button" id="place-hold">Place hold</button>; the .button class already styles buttons (styles.css:51-61). Done = Tab focuses it and Enter/Space opens the hold dialog.

### ui/modal.js `ui.modal`
`ui/modal.js`

- **f-0032** · must · score 1 · confidence 0.95 · effort s · correctness — Dialog doesn't move focus, trap it, close on Escape, or return focus (SPEC 15)
  openDialog appends the backdrop and returns (modal.js:4-23): there is no focus() call, no keydown handler, and no focus restoration (grep for focus(/keydown/Escape in ui/ finds nothing). So after a keyboard user presses Renew or Place hold, focus stays on the page button behind the backdrop, Tab walks through background controls despite aria-modal, Escape does nothing, and the Close button can only be reached by tabbing through the page. The dialog is also only named 'Message' (modal.js:11). Every page uses this dialog for results and errors.
  Evidence: `ui/modal.js:4-23`, `SPEC.md:27`
  Do: On open: remember document.activeElement, focus the Close button, trap Tab/Shift+Tab inside the dialog, close on Escape, and restore focus on close; make the message the dialog's accessible description. Done = keyboard-only: Enter on Renew opens the dialog with focus on Close, Tab cycles inside, Escape closes and focus returns to Renew.

### ui/search.html `ui.search-html`
`ui/search.html`

- **f-0035** · must · score 1 · confidence 0.95 · effort xs · correctness — Search box has no visible label, only a placeholder (SPEC 12)
  `<input id="q" name="q" type="search" placeholder="Title or author">` (search.html:16) has no <label>, aria-label or aria-labelledby. The placeholder vanishes on typing and is not a label; the only name is the form's role=search landmark. SPEC 12: every form control has a visible label. (Contrast: the other pages' forms do have labels, e.g. account.html:18.)
  Evidence: `ui/search.html:15-18`, `ui/account.html:18`, `SPEC.md:24`
  Do: Add <label for="q">Title or author</label> before the input. Done = the label is visible at all times and clicking it focuses the input.

- **f-0036** · must · score 1 · confidence 0.93 · effort xs · correctness — Result count is not in a live region, so screen readers aren't told (SPEC 13)
  `<p id="result-count">` (search.html:19) has no role=status/aria-live, and search.js:15 only sets its textContent. grep for aria-live/role=status in ui/ finds none. A screen-reader user who submits a search hears nothing about how many books were found or that the list changed.
  Evidence: `ui/search.html:19`, `ui/search.js:15`, `SPEC.md:25`
  Do: Use <p id="result-count" role="status" aria-live="polite"></p>. Done = with a screen reader, submitting a search announces '12 books found' without moving focus.

### ui/styles.css `ui.styles-css`
`ui/styles.css`

- **f-0049** · must · score 1 · confidence 0.95 · effort xs · correctness — --muted #b0b0b0 on white is 2.17:1, failing WCAG AA for loan text (SPEC 16)
  --muted (styles.css:7) is the colour of every non-overdue loan row (.loan, styles.css:63-66). Computed contrast against #ffffff is 2.17:1, below the 4.5:1 required for body text by SPEC 16. For comparison the other pairs pass: ink 15.8:1, danger 6.54:1, white on accent 7.06:1.
  Evidence: `ui/styles.css:7`, `ui/styles.css:63-66`, `SPEC.md:28`
  Do: Set --muted to #595959 (about 7:1 on white) or use var(--ink) for .loan. Done = every text colour pair in styles.css measures at least 4.5:1.
  _Revised: p1 edit title, p1 edit detail, p1 edit recommendation, p1 edit evidence_

- **f-0051** · could · score 3 · confidence 0.85 · effort xs · correctness — Disabled pager buttons look identical to enabled ones
  button (styles.css:51-61) has no :disabled rule, but search.js:26-27 disables Previous/Next at the ends of the result set. A disabled button keeps the full-strength accent background and pointer cursor, so users click it and nothing happens, and it gives no cue why. (The browser still exposes the disabled state to assistive tech.)
  Evidence: `ui/styles.css:51-61`, `ui/search.js:26-27`
  Do: Add button:disabled { background: #6b7280; color: #fff; cursor: not-allowed; } (white on #6b7280 is 4.8:1). Done = disabled Previous on page 1 is visibly different from enabled Next.

### server/app.js `server.app`
`server/app.js`

- **f-0017** · should · score 2 · confidence 0.85 · effort xs · error-handling — Malformed JSON or bad percent-encoding returns 500 instead of 400
  readBody calls JSON.parse(text) with no guard (app.js:53) and match() calls decodeURIComponent on path segments (app.js:44). Sending POST /api/loans with body `{bad`, or GET /api/books/%E0%A4%A, throws a SyntaxError/URIError with no .status, which toResponse logs as 'unhandled error' and returns as a 500 (errors.js:10-11). Because the body is read before guards run (app.js:73-76), an unauthenticated client gets a 500 rather than 401 or 400. This was found by reading; I could not bind a port in the sandbox to run it live.
  Evidence: `server/app.js:44`, `server/app.js:50-54`, `server/app.js:73`, `server/middleware/errors.js:7-12`
  Do: Catch the parse/decode failure and throw an error with status 400 ('Request body must be valid JSON.'). Done = `{bad` returns 400 and nothing is logged as unhandled.

- **f-0018** · should · score 2 · confidence 0.80 · effort s · correctness — The server does not serve ui/, so the README's `open http://localhost:8080/` returns 404
  The only handlers are the /api routes (app.js:18-36); every other path falls through to `404 {error:'Not found.'}` (app.js:81), and no code reads or serves files from ui/. README.md:10 says to run `node server/app.js` and open http://localhost:8080/. The UI pages also use root-relative /api/... URLs, so they need to be served from the same origin. Found by reading (sandbox blocked binding a port).
  Evidence: `server/app.js:18-36`, `server/app.js:81`, `README.md:10`, `ui/search.js:13`
  Do: Add a static handler for GET paths outside /api that serves files from ui/ (with correct Content-Type and path-traversal protection), mapping '/' to index.html; or correct the README. Done = GET / returns index.html.

- **f-0050** · could · score 2 · confidence 0.80 · effort m · maintainability — No automated tests exist; ten one-token SPEC violations shipped unnoticed
  package.json defines only a start script (package.json:5-7) and the repo contains no test files. Ten of SPEC's rules are broken by single-token mistakes (paging offset, un-lowercased haystack, inverted renew guard, Math.ceil, descending sorts x2, Monday-first weekday list, swapped ISBN weights, forEach(async) counter, hold-shelf counted available). Each is a one-line unit test. Demonstrated cost: this review found them only by reading.
  Evidence: `package.json:5-7`, `server/routes/books.js:12`, `server/services/fines.js:8`, `server/util/validate.js:23`
  Do: Add node:test files for the pure helpers first (fineFor, isValidIsbn13, searchBooks, queueFor ordering, renew guard, branch day names, sendDueReminders count) and a `test` script. Done = `npm test` runs and each of the ten SPEC rules has at least one failing-before, passing-after case.

- **f-0053** · could · score 3 · confidence 0.65 · effort xs · boundary-conditions — Request body is read without a size limit before authentication, and chunks are joined as strings
  readBody does `text += chunk` over the request stream with no maximum length (app.js:50-54), and it is called before the auth guards run (app.js:73-76), so any anonymous client can make the process buffer an arbitrarily large body. `text += chunk` also decodes each Buffer separately, so a multi-byte UTF-8 character (for example the "í" in an author name) that straddles a chunk boundary is replaced by U+FFFD; that needs a body larger than one TCP chunk, so it is unlikely with the small JSON used here (hypothesis, not reproduced).
  Evidence: `server/app.js:50-54`, `server/app.js:73-76`
  Do: Collect Buffers, stop and answer 413 once a limit (for example 100 KB) is exceeded, and decode once with Buffer.concat(chunks).toString("utf8"). Done = a 1 MB POST returns 413 without being buffered and a body with multi-byte text round-trips.

### server/middleware/auth.js `server.middleware.auth`
`server/middleware/auth.js`

- **f-0021** · should · score 3 · confidence 0.60 · effort m · correctness — Staff gate is correct, but nothing can create a session, so every signed-in feature is unreachable
  requireStaff returns 401 for anonymous and 403 for non-staff (auth.js:16-20) and every /api/admin route and the staff-only loan return and next-holder routes use it (app.js:30, 32-35), so SPEC 8 holds. But loadUser only reads sessions (auth.js:4-9): there is no login route (app.js:18-36), no code inserts into 'sessions' or 'members', and db.js has no seed data. In the UI every page sends localStorage 'session' but nothing in ui/ ever calls setItem. A fresh server therefore has no members, copies, events or branches and no way to sign in. Hypothesis: this is an intentional stub and data is injected for tests; if so it should be documented.
  Evidence: `server/middleware/auth.js:4-20`, `server/app.js:18-36`, `server/db.js:5-35`, `ui/account.js:7`, `ui/book.js:25`
  Do: Add a POST /api/session (login) and a dev seed script, or document how to inject members/sessions. Done = a documented path exists to obtain a member and a staff session token.

### server/routes/branches.js `server.routes.branches`
`server/routes/branches.js`

- **f-0011** · should · score 1 · confidence 0.97 · effort xs · correctness — Weekday names are shifted by one: Sunday (0) displays as Monday (SPEC 19)
  DAY_NAMES starts at 'Monday' (branches.js:4) but is indexed with the stored JS weekday number (branches.js:9). SPEC 19: stored hours use JS weekday numbers (Sunday = 0). So day 0 -> 'Monday', 1 -> 'Tuesday', ... 6 -> 'Sunday': every branch's hours are labelled with the wrong day. Executed in pass 2: stored hours for day 0 came back labelled "Monday" and day 6 labelled "Sunday".
  Evidence: `server/routes/branches.js:4`, `server/routes/branches.js:9`, `SPEC.md:33`
  Do: Make DAY_NAMES = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday']. Done = {day:0} renders 'Sunday' and {day:6} renders 'Saturday'.
  _Revised: p1 change severity, p2 edit detail_

### server/services/catalog-import.js `server.services.catalog-import`
`server/services/catalog-import.js`

- **f-0013** · should · score 2 · confidence 0.95 · effort xs · error-handling — Non-string fields pass validation then crash with a 500
  requireFields only rejects undefined and '' (validate.js:9). addBook then calls body.title.trim(), body.author.trim() and body.isbn.replace(...) (catalog-import.js:14-16). POST /api/admin/books with {"title":1,...} or an isbn sent as a JSON number (isValidIsbn13 coerces with String(), validate.js:19, so it passes) throws a TypeError. That has no .status, so toResponse logs an 'unhandled error' and returns a 500 (errors.js:10-11) for what is a client input error. Executed in pass 3: createBook({title:1,...}) threw "body.title.trim is not a function" and createBook({isbn: 9780131103629 as a number}) threw "body.isbn.replace is not a function", both TypeErrors with status undefined. (The ISBN used is one the swapped-weights bug currently accepts.)
  Evidence: `server/services/catalog-import.js:7-17`, `server/util/validate.js:9`, `server/middleware/errors.js:7-11`
  Do: Coerce with String(body.x) or reject non-strings with a 400 before trimming. Done = {title:1} or numeric isbn returns 400 with a message, not 500.
  _Revised: p3 edit detail, p3 change confidence_

- **f-0014** · could · score 2 · confidence 0.80 · effort xs · boundary-conditions — Whitespace-only title or author is accepted and stored as an empty string
  requireFields treats '   ' as present (validate.js:9), and addBook trims afterwards (catalog-import.js:14-15), so a book with title '' is created and slugify yields an empty or garbled slug (catalog-import.js:17). Such a book can't be found by search or recognised in lists.
  Evidence: `server/services/catalog-import.js:7`, `server/services/catalog-import.js:14-17`, `server/util/validate.js:8-15`
  Do: Trim before requireFields (or make requireFields trim strings). Done = {title:'  '} returns 400 'Missing fields: title'.

### ui/admin.js `ui.admin`
`ui/admin.js`

- **f-0043** · should · score 2 · confidence 0.85 · effort s · error-handling — Non-staff or failed load throws and shows nothing; empty table; raw member id; reminder count reads wrongly
  loadOverdue does not check res.ok (admin.js:10-11): for a signed-out or non-staff user the API returns 401/403 {error}, so `overdue` is undefined and overdue.map throws (admin.js:13), leaving a blank table with no 'Staff only' message. When there are no overdue loans the table is only its header. The Member column prints loan.memberId, an opaque id like me_1a2b3c (admin.js:15), not a name. The Due column uses the viewer's local time zone (admin.js:15) while account.js:11 uses UTC, so the same due date can differ by a day. 'Sent ${body.sent} reminders.' is wrong for 1 (admin.js:36) and is always 0 until the server counter is fixed. Add-book doesn't clear the form after success (admin.js:25-31).
  Evidence: `ui/admin.js:9-23`, `ui/admin.js:33-37`, `ui/account.js:11`, `server/routes/admin.js:10-14`
  Do: Check res.ok and show the API error ('Staff only.'); add a 'No overdue loans' row; return the member's display name from the overdue endpoint; format with timeZone:'UTC' like account.js; pluralise the count. Done = a non-staff visit shows 'Staff only.' and the table shows names and no stray errors.

### ui/admin.html `ui.admin-html`
`ui/admin.html`

- **f-0042** · should · score 1 · confidence 0.95 · effort xs · correctness — Overdue table has no header cells (SPEC 18)
  The header row is `<tr><td>Title</td><td>Member</td><td>Due</td></tr>` (admin.html:17): td cells, not th, and not in a <thead>, and the table has no caption. Screen readers announce no column headers for the rows admin.js injects into tbody. SPEC 18: data tables use header cells.
  Evidence: `ui/admin.html:16-19`, `SPEC.md:30`
  Do: Use <caption>Overdue loans</caption><thead><tr><th scope="col">Title</th><th scope="col">Member</th><th scope="col">Due</th></tr></thead>. Done = a screen reader announces the column name when moving between cells.
  _Revised: p1 change severity_

### ui/book.js `ui.book`
`ui/book.js`

- **f-0034** · should · score 2 · confidence 0.85 · effort s · error-handling — Every load failure reads 'Book not found'; network errors are unhandled; hold button stays visible
  load() treats any !res.ok as 'Book not found' (book.js:11-14), including a 429 or 500, which tells the user the book doesn't exist when the server was merely busy. A fetch rejection (offline) is not caught (book.js:10, 33), so the page stays blank with an unhandled rejection. placeHold() has the same gap: a rejected fetch throws with no message to the user (book.js:23-28). The Place hold control remains available on a missing book.
  Evidence: `ui/book.js:9-20`, `ui/book.js:22-30`, `ui/book.html:14-19`
  Do: Branch on status (404 -> 'Book not found', else 'Couldn't load this book. Try again' with a retry button), wrap fetches in try/catch, and hide or disable Place hold unless the book loaded. Done = a 500 and an offline load each show a distinct retryable message.
  _Revised: p1 edit detail_

### ui/components/footer.js `ui.components.footer`
`ui/components/footer.js`

- **f-0048** · should · score 2 · confidence 0.80 · effort m · correctness — Footer points to branch pages that don't exist; branch hours are never displayed (SPEC 19)
  The footer says 'Opening hours and branches are on each branch page.' (footer.js:6), but ui/ has no branch page and no code calls /api/branches (grep finds the route only in server/app.js:22). So the weekday-name rule in SPEC 19 is never visible to users, and the sentence sends them looking for something absent. The footer is only rendered on index.html (index.html:25-27), not on the other pages.
  Evidence: `ui/components/footer.js:6`, `server/app.js:22`, `ui/index.html:25-27`, `SPEC.md:33`
  Do: Add a branches page that renders /api/branches (day name, opens, closes) in a table with header cells, link it from the nav, or remove the sentence. Done = a page shows each branch's hours with the right weekday names.

### ui/events.js `ui.events`
`ui/events.js`

- **f-0044** · should · score 2 · confidence 0.85 · effort s · error-handling — No empty or error state; a failed load throws
  load() doesn't check res.ok (events.js:10-11), and an empty `events` array renders nothing, leaving the page as just the 'What's on' heading. On a 429/500 the JSON is {error}, `events` is undefined and events.map throws (events.js:12-13). Register failures are shown via the dialog (events.js:27-28), which is fine, but a signed-out user only sees 'Sign in first.' with no way to sign in.
  Evidence: `ui/events.js:9-34`, `ui/events.html:15`
  Do: Check res.ok, show 'No upcoming events. Check back soon.' for [] and a retryable error otherwise. Done = each of empty, error and success renders distinct content.

### ui/search.js `ui.search`
`ui/search.js`

- **f-0037** · should · score 2 · confidence 0.90 · effort s · error-handling — A failed or rate-limited search shows 'undefined books found' and then throws
  search() never checks res.ok (search.js:13-14). On a 429 or 500 the JSON is {error:...}, so data.total is undefined and the count reads 'undefined books found' (search.js:15), then data.items.map throws a TypeError (search.js:17) leaving the old results in place. A network failure is an unhandled rejection with no message. The 60/min limit (SPEC 10) makes the 429 path reachable by anyone paging quickly.
  Evidence: `ui/search.js:11-28`, `server/middleware/rate-limit.js:19-21`
  Do: Check res.ok and catch fetch errors; show the server's error text in the status region and leave the previous results with a retry action. Done = a 429 shows 'Too many requests. Try again in a minute.' and no TypeError is thrown.
  _Revised: p1 change severity, p1 change score_

- **f-0038** · should · score 2 · confidence 0.75 · effort s · state-and-concurrency — Pager and query state are loose: Previous is enabled before any search, Next/Prev re-read the live input, stale responses can win
  The pager buttons have no initial disabled state (search.html:22-23) so Previous is clickable before a search, and clicking it sets page to 0 (search.js:35-38) and requests page=0. Next/Previous call search() which reads the CURRENT input value (search.js:12), so editing the box then clicking Next pages a different query. Responses are applied in arrival order, so a slow earlier request can overwrite a newer one (search.js:13-25; hypothesis, not reproduced). A blank search returns an empty list because the server returns [] for an empty query (server/services/search.js:6), shown only as '0 books found'.
  Evidence: `ui/search.html:22-23`, `ui/search.js:9-12`, `ui/search.js:35-42`, `server/services/search.js:6`
  Do: Store the submitted query in a variable and reuse it for paging, initialise both buttons disabled, ignore out-of-date responses (request counter or AbortController), and show a helpful message for a blank or empty result ('No books match "x". Check the spelling or try an author'). Done = Previous is disabled until page 2 and paging never changes the query.

### server/middleware/rate-limit.js `server.middleware.rate-limit`
`server/middleware/rate-limit.js`

- **f-0019** · could · score 3 · confidence 0.70 · effort s · resource-lifecycle — Limit works per SPEC 10, but per-client state is never evicted
  The 61st request in a window gets 429 (rate-limit.js:18-21) and the window resets after 60 s (rate-limit.js:14-17), which meets SPEC 10 for a single IP. However `clients` gains an entry per IP (rate-limit.js:9-13) and nothing deletes expired entries, so memory grows with every distinct address ever seen. Separately, keying on req.ip (socket address, app.js:63) means clients behind one NAT/proxy share a quota; whether that matches 'each client' is a hypothesis. Also a hypothesis about strictness: because the counter resets at a fixed boundary (rate-limit.js:14-17), a client can send 60 requests at the end of one window and 60 more at the start of the next, i.e. 120 within about a second, which a strict reading of 'at most 60 per minute' would not allow.
  Evidence: `server/middleware/rate-limit.js:5-22`, `server/app.js:63`
  Do: Delete entries whose window has expired (periodic unref'd sweep, or on access when over a size threshold). Done = after the window passes with no traffic, clients.size returns to 0.
  _Revised: p2 edit detail_

### server/routes/members.js `server.routes.members`
`server/routes/members.js`

- **f-0023** · could · score 3 · confidence 0.80 · effort xs · boundary-conditions — Staff notes are correctly hidden; a blank display name can be saved
  publicView strips staffNotes from both GET and PATCH /api/me (members.js:6-9, 12, 18). However requireFields accepts '   ' (validate.js:9) and the handler trims afterwards (members.js:17), so a member can save an empty display name; there is also no length cap.
  Evidence: `server/routes/members.js:6-19`, `server/util/validate.js:9`
  Do: Trim first and return 400 when the result is empty or over a sensible limit (e.g. 80 chars). Done = {displayName:'  '} returns 400.

### server/util/log.js `server.util.log`
`server/util/log.js`

- **f-0029** · could · score 3 · confidence 0.90 · effort xs · correctness — Logger's `message` field is overwritten when callers pass a `message` field
  write() builds {t, level, message, ...fields} (log.js:7), so a fields key named message replaces the log message. errors.js:10 calls log.error('unhandled error', { path, message: err.message, stack }): the emitted line has message = err.message and the 'unhandled error' label is lost, making these lines harder to filter. Same for any caller passing t or level.
  Evidence: `server/util/log.js:5-9`, `server/middleware/errors.js:10`
  Do: Spread fields first: { ...fields, t, level, message } or rename the caller's field to `error`. Done = the unhandled-error line contains message:'unhandled error' and the error text under its own key.

### ui/components/header.js `ui.components.header`
`ui/components/header.js`

- **f-0047** · could · score 3 · confidence 0.80 · effort xs · boundary-conditions — Current-page marker misses the home page at '/'
  aria-current is set with location.pathname.endsWith(href) (header.js:23). Served at '/', pathname is '/' and doesn't end with 'index.html', so Home is never marked current at the site root, the URL the README tells people to open. The brand link and nav landmark are otherwise labelled correctly (header.js:11-16), and there is no link to the staff page or any sign-in/out control.
  Evidence: `ui/components/header.js:18-24`, `README.md:10`
  Do: Normalise the path: treat '/' as 'index.html' before comparing. Done = Home carries aria-current="page" at '/' and at '/index.html'.

### server/config.js `server.config`
`server/config.js`

- **f-0026** · note · score 4 · confidence 0.90 · effort xs · correctness — Configured limits match SPEC
  loanDays 14 (SPEC 4), maxRenewals 1 (SPEC 5), finePerDayCents 25 and fineCapCents 1000 (SPEC 6), reminderDaysBefore 2 (SPEC 11), requestsPerMinute 60 (SPEC 10), pageSizeDefault 20 and pageSizeMax 50 (SPEC 2) are all correct. The bugs are in the code that applies them, not in these values.
  Evidence: `server/config.js:2-12`, `SPEC.md:6`, `SPEC.md:10-12`
  Do: No change needed.

### server/db.js `server.db`
`server/db.js`

- **f-0022** · note · score 4 · confidence 0.80 · effort xs · maintainability — In-memory store works; rows are shared live objects
  table/insert/get/update/all/where (db.js:7-35) behave as expected, and the id prefixes (first two letters of the table name) don't collide across the tables in use. get() and all() return the stored row objects themselves, so handlers must copy before shaping a response (members.js:6-9 does; loans.js:48 relies on update() mutating the same object). No defect found, just an invariant to keep in mind.
  Evidence: `server/db.js:12-35`
  Do: No change needed.

### server/middleware/errors.js `server.middleware.errors`
`server/middleware/errors.js`

- **f-0020** · note · score 4 · confidence 0.85 · effort xs · correctness — Error mapping is sound: client errors keep their message, internals are hidden
  Errors with a status below 500 return their message (errors.js:7-9); everything else is logged with stack and answered with a generic 500 (errors.js:10-11), so internals don't leak. Its weakness is upstream: errors without a status (bad JSON, TypeErrors from bad input) land here as 500s (see app.js findings). The log call's `message` field is also overwritten (see util/log finding).
  Evidence: `server/middleware/errors.js:6-12`
  Do: No change needed here.

### server/routes/admin.js `server.routes.admin`
`server/routes/admin.js`

- **f-0024** · note · score 4 · confidence 0.85 · effort xs · correctness — Admin handlers are thin and correctly guarded
  All three admin routes sit behind requireStaff in the route table (app.js:33-35), satisfying SPEC 8. overdueReport filters unreturned loans due before now (admin.js:10-14). The defects that affect these routes live in the services they call: ISBN weights (validate.js:23), payload type handling (catalog-import.js:14-16) and the reminder count (notify.js:16-21).
  Evidence: `server/routes/admin.js:6-18`, `server/app.js:33-35`
  Do: No change needed in this file.

### server/routes/health.js `server.routes.health`
`server/routes/health.js`

- **f-0025** · note · score 4 · confidence 0.85 · effort xs · correctness — Health endpoint is correct and minimal
  Returns ok and uptime with no data exposure (health.js:4-6). It is unauthenticated, which is appropriate, and counts against the rate limit like any other route.
  Evidence: `server/routes/health.js:2-6`
  Do: No change needed.

### server/util/dates.js `server.util.dates`
`server/util/dates.js`

- **f-0027** · note · score 4 · confidence 0.85 · effort xs · maintainability — UTC day helpers are consistent
  startOfDayUTC and addDays use UTC and fixed 24h days (dates.js:5-11), matching the stored ISO instants; the loan length (14 d) and reminder-day arithmetic are unaffected by DST. isBefore (dates.js:13-15) is exported but unused anywhere in server/ or ui/ (checked with grep): harmless dead code.
  Evidence: `server/util/dates.js:2-15`
  Do: No change needed.

### server/util/ids.js `server.util.ids`
`server/util/ids.js`

- **f-0028** · note · score 4 · confidence 0.40 · effort xs · correctness — Ids carry only 48 bits of randomness, and session tokens are ids
  newId keeps 12 hex characters of a UUID (ids.js:5) = 48 bits. sessions are looked up directly by that id (auth.js:6), so a session token would be a 48-bit bearer secret. Guessing is throttled by the 60 req/min limit, so this is low risk and a hypothesis (no code creates sessions today, see auth finding). Record ids elsewhere are not secrets.
  Evidence: `server/util/ids.js:4-6`, `server/middleware/auth.js:5-6`
  Do: When session creation is added, use the full randomUUID() or 128 bits of random bytes for the token. Done = session tokens are at least 128 bits.
  _Revised: p1 change severity, p1 change score_

### server/util/money.js `server.util.money`
`server/util/money.js`

- **f-0030** · note · score 4 · confidence 0.85 · effort xs · maintainability — formatCents is correct but unused
  Integer cents are formatted as USD (money.js:5-7). grep finds no importer in server/ or ui/, so fine amounts returned by giveBack (loans.js:48) are raw cents with no display path. Not a defect; no behaviour is broken.
  Evidence: `server/util/money.js:2-7`
  Do: Keep; use it when fines are displayed.

### server/util/strings.js `server.util.strings`
`server/util/strings.js`

- **f-0031** · note · score 4 · confidence 0.85 · effort xs · maintainability — slugify is used and correct; truncate is unused
  slugify (strings.js:2-9) is used by catalog-import.js:17 and strips diacritics. truncate (strings.js:11-14) has no callers (checked with grep). No behaviour defect.
  Evidence: `server/util/strings.js:2-14`, `server/services/catalog-import.js:17`
  Do: No change needed.

### ui/account.html `ui.account-html`
`ui/account.html`

- **f-0041** · note · score 4 · confidence 0.85 · effort xs · correctness — Markup is accessible: heading structure and a labelled field
  The display-name input has a visible, associated label (account.html:18-19), headings go h1 -> h2, loans are a list (account.html:14-16). Nothing here conflicts with SPEC 12. The loans list isn't a live region, so after Renew the refreshed list isn't announced; the dialog carries the message instead.
  Evidence: `ui/account.html:14-21`
  Do: No change needed in the markup.

### ui/events.html `ui.events-html`
`ui/events.html`

- **f-0045** · note · score 4 · confidence 0.85 · effort xs · correctness — Events page markup is sound
  A single h1, the list container, and skip link; the per-event h2 and 'Register for <title>' buttons are created in events.js with unique accessible names (events.js:15-21). No label or table requirements apply here.
  Evidence: `ui/events.html:11-18`, `ui/events.js:15-21`
  Do: No change needed.

### ui/index.html `ui.index-html`
`ui/index.html`

- **f-0046** · note · score 4 · confidence 0.80 · effort xs · correctness — Home page is simple and accessible
  Skip link, one h1, three real links (index.html:11-20), and header/footer rendered by modules. It doesn't link to the staff page, which is acceptable. The intro promises 'any of our three branches' (index.html:15) but no page lists branches (see footer finding).
  Evidence: `ui/index.html:11-20`
  Do: No change needed in this file.

## Retracted

Nothing was retracted.

## Deliberation

### Pass 1

- **skeptic** (confidence 0.85) — Opened each evidence line and re-ran the pure functions: search 'dune'/'Dune' -> 0 hits, fine 3h late -> 25, reminders -> {sent:0}, ISBN 9780131103627 -> false and 9780131103629 -> true, and contrast 2.17:1 computed. All 'must' findings are reproduced or are direct reads of the cited line, so none is deleted. Two problems found: f-0039 and f-0049 both claim the #b0b0b0 contrast failure (one problem reported twice), and f-0034 contains a filler sentence ('no reference to holds') that asserts nothing. I resolve the duplication by having the Builder narrow f-0039 to SPEC 17 only rather than deleting it, because deleting would be fine only if the unit kept another finding and the SPEC 17 defect is real. Weak spots I am leaving open on purpose, labelled as hypotheses: f-0005, f-0008, f-0010 (not in SPEC), f-0028 (48-bit ids, no code mints sessions, so harm is theoretical -> Empath to downgrade). I could not start the server (sandbox refuses port binding), so f-0017 and f-0018 rest on reading app.js and errors.js, which I state in their details. DONE for deletions: none.
- **builder** (confidence 0.80) — Every finding names the file, line and change, and most have an 'done =' check. Edits: f-0003 gets the caveat that holds are not tied to copies so 'for someone else' cannot be resolved per member and the simple fix is count 'shelf' only; f-0034 loses its filler sentence; f-0039 is narrowed to the SPEC 17 'Overdue' text with the contrast sentence and colour fix removed (owned by f-0049); f-0049 is narrowed to contrast and the disabled-button point is split out as its own finding (an add by the Dreamer, so the split is visible to the thrash detector). Effort estimates: left as written, most are xs because each is a one-token change; f-0018 (static file serving) is s and f-0021 (login) is m, which is honest. Nothing in this pass removes behaviour; every recommendation preserves the existing contract and names how to verify it.
- **dreamer** (confidence 0.80) — Ran first, before the set was defended. Re-read all 40 files looking for SPEC rules with no finding (grep for aria-live, focus(), keydown, :disabled, setItem, filledAt, readFile) and for patterns across units. Through-line: the server's SPEC failures are not design problems but one-token slips (page*size vs (page-1)*size, `due > now`, Math.ceil vs floor, a descending sort twice, a Monday-first array, swapped ISBN weights, forEach(async) returning before it counts, an un-lowercased haystack). Ten of the twenty SPEC rules fail this way, and the repo has no tests at all (package.json:5-7 has only a start script), so nothing would have caught any of them. On the UI side the pattern is that SPEC 12-18 are each met in one place and missed in another (labels on account/admin but not search; th nowhere; Escape/focus nowhere). Gaps found: disabled pager buttons have no visual style (distinct from the contrast problem), and the no-tests fact deserves its own finding. Checked and found no further SPEC gaps in SPEC 4, 8, 10 (config and guards match).
- **empath** (confidence 0.80) — Ranked by reach x stakes x recoverability from the files, not the prose. Search paging/case, the dialog, renew, fines, holds and the events sort hit every member on the most-used screens and cost money, lost loans or a blocked task, so they stay must. Downgrades: f-0011 (branch weekday names): no page in ui/ calls /api/branches, so today only an API client sees the wrong day (reach ~0, still a SPEC break) -> should. f-0042 (th cells): the page is staff-only, a handful of users, and the table still reads in order -> should. f-0037 (search crash on 429/500): only fires on failure and retry recovers -> should, score 2. f-0028 (id entropy): speculative with no session minting -> note. Kept f-0015 as must because 'Sent 0 reminders' invites staff to click again, and there is no de-dupe, so members get duplicate emails: the cost is larger than the reach suggests. f-0021 (no way to sign in) kept at should/0.6 as an intent hypothesis. All remaining open musts have confidence >= 0.9.

Resolution: 2 add, 4 edit, 4 change (plus 49 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.90) — Re-ran the check on the whole corpus: all 128 path:line anchors resolve and none exceeds its file length. Then executed the handlers directly with seeded data instead of trusting my pass-1 reading: listBooks page 1 returned 5 items starting at 'book 20' and page 2 returned none; renew refused a loan due in 7 days and renewed one 3 days overdue; the later hold got position 1 and nextHolder returned it; events came back 3d,2d,1d; branch day 0 printed Monday; availableCopies counted the hold-shelf copy; createBook rejected valid ISBN 9780131103627. Every executed must is confirmed, so nothing is deleted, and I add the observed output to those findings via Builder edits. The remaining hypotheses (f-0005 returned-loan renew, f-0008 holds never filled, f-0010 duplicate registrations, f-0021 no login, f-0028 ids) stay labelled as hypotheses with confidence 0.4-0.6 and are not must, so they do not trip the confidence floor. I still could not bind a port, so f-0017 and f-0018 are reads of app.js and errors.js, said so in their details. DONE: no finding is wrong or duplicated; f-0039 and f-0049 no longer overlap after pass 1's split.
- **builder** (confidence 0.80) — Edits are prose only. Added the observed output from the direct handler run to six findings (f-0001, f-0003, f-0004, f-0007, f-0009, f-0011) so a reader can see the failing case without re-deriving it, and added the fixed-window burst hypothesis to the rate-limit finding with a clear label. Each recommendation already names the file, the token to change and a 'done =' check; I re-read the six 'xs' ones and agree their effort is right (single-expression changes). The two new adds carry a concrete change: a daily timer plus a remindedAt stamp for reminders, and a 413 limit with Buffer.concat for request bodies. Effort for the reminder finding is m, since it adds a scheduler and a stored flag.
- **dreamer** (confidence 0.75) — Went looking for what no per-file reading can see: how things are triggered and bounded. grep for setInterval/setTimeout/cron/schedule/remindedAt over server/ and ui/ returns nothing, so the reminder job in SPEC 11 only runs if a staff member clicks a button on exactly the right day, with no sent flag, and no session can even be created to run it unattended: that is a new finding (notify.js) and it also explains why the 'Sent 0' counter bug is more harmful than it looks. The second gap is the request-parsing boundary (app.js:50-54): no body limit before auth. Through-line unchanged from pass 1 and now backed by execution: the server's ten SPEC failures are one-token slips with no tests behind them, while the UI's a11y failures are SPEC 12-18 each met on one page and missed on another. Nothing to add for the other lens dimensions: resource-lifecycle has only the rate-limit map, and state-and-concurrency is single-threaded synchronous store code except the async forEach. NOT DONE was the answer to the question 'did we look at how it is triggered'; DONE after these two adds.
- **empath** (confidence 0.85) — Re-ranked from the executed output. Reach: paging, search case and the dialog sit on every search or action and still lead; the renew inversion means a member can only ever renew once it is overdue, which is exactly the loan that costs them fines, so must is right. The ISBN weights are worth a second look: the wrong weights agree with the right ones for roughly one ISBN in five (the digit sums must differ by a multiple of 5), so about four in five valid ISBNs are rejected and staff cannot add most real books; staff-only but near-total block, stays must. The reminder counter stays must (staff re-click, members get duplicate emails; the new notify finding at should captures the root). Branch hours stay should because nothing in ui/ displays them. No grade changes this pass: the pass-1 re-ranks held after execution, and I would be inventing churn to move any of them. Open musts all have confidence >= 0.9.

Resolution: 2 add, 7 edit.

### Pass 3

- **skeptic** (confidence 0.90) — Executed the last two unverified claims instead of reasoning about them. createBook with {title:1} and with a numeric ISBN both throw TypeError with status undefined (so toResponse maps them to 500), and sendDueReminders with a loan whose member is missing kills the Node process with exit code 1 via an unhandled rejection. Both findings (f-0013, f-0016) are therefore confirmed, not weakened. I considered deleting f-0005, f-0008, f-0010, f-0021 and f-0028 as speculative: they stay because each states in its detail that it is a hypothesis or gap, none is a must, and each names the checkable fact behind it (no returnedAt check in renew, filledAt never written, no duplicate-registration check, no code that creates sessions, 12 hex characters). Nothing is wrong, duplicated or unsupported. DONE: no deletes.
- **builder** (confidence 0.80) — Added the observed output to f-0013 and f-0016 so a reader can see the failing input and the exact error. Every other recommendation was re-read against its evidence lines: each names the file, the token or block to change and a 'done =' check, and none removes behaviour (the fixes are one-expression changes, plus additive guards, labels, header cells and a timer). No effort estimate is wrong: xs for the one-line fixes, s for the dialog and error handling work, m for login/seed, reminders scheduling and tests. DONE after the two edits.
- **dreamer** (confidence 0.80) — Walked the SPEC as a 20-row checklist against the ledger rather than against the files: rules 1,2,3,5,6,7,9,11,12,13,14,15,16,17,18,19,20 each have a finding; rules 4, 8 and 10 are met (config.js, the requireStaff guards in app.js:30-35, rate-limit.js) and have 'note'/'could' findings saying so. Greps over ui/ for <input>, <label>, <th>, tabindex, onclick, <span> and aria- confirm the pass-1 list is exhaustive: the search input is the only unlabelled control, there is no <th> anywhere, and the span in book.html:18 is the only non-button click target. No new unit, dimension or failure mode turned up, so no add. The through-line stands: one-token slips in the server and per-page misses of SPEC 12-18 in the UI, with no tests. DONE.
- **empath** (confidence 0.85) — Re-checked ranking against the executed evidence and found two confidence changes, nothing to re-rank. f-0016 goes 0.7 -> 0.85 because the process really exits with code 1, but stays should since the trigger is a failing mail relay (a missing member row is not reachable via the API). f-0013 goes 0.85 -> 0.95 because the TypeError is reproduced. All open musts keep confidence >= 0.9 so confidenceFloor stays 0. Reach and stakes for the top group are unchanged: search paging/case and the dialog affect every visitor, renew/fines/holds affect members' money and loans, ISBN weights block staff from adding about four in five real books. DONE for ranking.

Resolution: 2 edit, 2 change.

### Pass 4

- **skeptic** (confidence 0.90) — All 134 evidence anchors still resolve inside their files, ledger verify reconciles (40 units, 53 findings), and I re-read the cited lines for the claims most likely to be wrong: ui/account.js:21-23 (overdue is only a class), ui/styles.css:63-70 (the colour is the only difference), app.js:50-54 (no size limit), header.js:23 (endsWith on pathname), footer.js:6 (branch page sentence) and search.js:35-38 (page can reach 0). Each says what the finding says. The hypotheses (f-0005, f-0008, f-0010, f-0021, f-0028, the fixed-window burst note in f-0019 and the multi-byte note in f-0053) are labelled as such and none is a must. Nothing is false, duplicated or unsupported. DONE, no deletes.
- **builder** (confidence 0.85) — Re-read every recommendation as someone who has to make the change on Monday: each names a file and line, the replacement token or element, and a check that proves it is done. None removes a working capability. The larger items (sign-in route/seed data, reminder scheduler, tests, static file serving) are labelled m or s and flagged as needing an owner decision where intent is unclear. DONE, no edits.
- **dreamer** (confidence 0.85) — Re-did the one mechanical sweep that could still surface new ground: for each of the 20 SPEC rules, is there a live finding or an explicit 'met' note in the ledger? Yes for all 20 (met: 4, 8, 10 via config.js, the requireStaff guards and rate-limit.js; broken: the other 17). Re-ran the ui/ greps (labels, th, tabindex, onclick, span, aria-, aria-live, keydown, focus(), :disabled, setItem) and the server/ greps (setInterval/cron, filledAt, readFile): results match what the findings say, and no source file under server/, ui/, README.md, SPEC.md or package.json has a modified time after the inventory was seeded. No unit, dimension or failure mode is missing. DONE, nothing to add.
- **empath** (confidence 0.85) — Ranking holds from the files: members hit paging, search case, availability, renew, fines, hold order, the dialog and the keyboard/label/live-region/overdue-word failures on every normal visit, so those are the must group; staff-only and API-only items (th cells, branch weekday names, ISBN weights stays must because it blocks about four in five real ISBNs, search failure path) were already re-ranked in pass 1. Every open must has confidence >= 0.9, so there is no unreproduced must. DONE, no re-grades.

Resolution: no deltas.

## Ledger

72 deltas across 4 passes: 53 add, 13 edit, 6 change.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 51 add, 4 edit, 4 change | builder, dreamer, empath |
| 2 | 2 add, 7 edit | builder, dreamer |
| 3 | 2 edit, 2 change | builder, empath |
| 4 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
