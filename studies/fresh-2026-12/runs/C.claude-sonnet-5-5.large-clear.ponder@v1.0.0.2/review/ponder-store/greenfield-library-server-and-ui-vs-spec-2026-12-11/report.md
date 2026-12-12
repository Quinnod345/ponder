# Ponder — Greenfield Library server and UI vs SPEC.md

`greenfield-library-server-and-ui-vs-spec-2026-12-11` · lens **specconf** · status **converged** · 4 passes of a 5-pass budget · generated 2026-12-11T21:00:09.443Z

| | |
|---|---|
| Subject | Greenfield Library server and UI vs SPEC.md |
| Lens | specconf — unit = requirement, 4 dimensions |
| Project | `$WS` |
| Passes | 4 run · min 2 · max 5 |
| Coverage | 1.00 — 34 of 34 requirements graded |
| Findings | 42 total · 42 open · 0 resolved · 0 deferred · 0 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.05 | 0.12 | 0.00 | 0.02 | 0 | 0.00 | 4 | continue (default) | continue |
| 3 | 1.00 | 0.00 | 0.02 | 0.00 | 0.01 | 0 | 0.00 | 4 | continue (default) | continue |
| 4 | 1.00 | 0.00 | 0.00 | 0.00 | 0.00 | 1 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

None. Every decision followed the engine's advice.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.50 | — | — | Pass 1 seeds units per SPEC item plus pages. I expect most per-requirement server bugs (paging offset, case, hold shelf, renew inversion, ceil fines, LIFO holds, weekday names, event order, ISBN weights, reminder count) and UI a11y gaps (no label, live region, span button, modal focus, contrast, th, overdue word). Unsure about the non-spec crash paths. |
| 2 | 0.10 | 0.12 | 0.02 | Re-read every server and UI file after pass 1 and found no new SPEC violations beyond the unfilled-hold gap. Expect a few edits that split bundled findings (ui.account), one re-rank (pager) and a through-line add; no deletes. |
| 3 | 0.03 | 0.02 | 0.01 | Verification pass: I re-grepped every line anchor behind the musts and they hold. One evidence correction expected (README line number for the static-serving finding) and no adds or deletes. |
| 4 | 0.00 | 0.00 | 0.00 | Adversarial pass: I re-read the code that looks suspicious but is correct (UTC day maths in dates.js and notify.js, publicView in members.js, errors.js, fixed-window limiter, db.js id spread) and expect it to stay unreported. No deltas expected. |

## Coverage

34 requirements enumerated, 34 graded.

## Findings

### Search is case-insensitive over titles and authors `req.01`
`server/services/search.js`

- **f-0001** · must · score 1 · confidence 0.95 · effort s · spec-conformance — Search lowercases the query but not the title or author, so mixed-case matches are missed
  searchBooks lower-cases only the query (q = query.trim().toLowerCase()) and then calls book.title.includes(q) and book.author.includes(q) on the stored strings as-is. A book titled 'Dune' is never found by 'dune' or 'Dune' (the query becomes 'dune' and 'Dune'.includes('dune') is false). SPEC 1 requires case-insensitive matching on titles and authors.
  Evidence: `server/services/search.js:5`, `server/services/search.js:7`
  Do: In search.js:7 compare book.title.toLowerCase().includes(q) and book.author.toLowerCase().includes(q). Done when searching 'dune', 'DUNE' and 'Dune' all return the book titled 'Dune'.

### Results are paged: page starts at 1, size default 20 max 50 `req.02`
`server/routes/books.js`

- **f-0002** · must · score 1 · confidence 0.95 · effort s · spec-conformance — Page offset is page*size, so page 1 skips the first page of results
  SPEC 2 says page starts at 1. listBooks clamps page to a minimum of 1 and then slices results.slice(page * size, page * size + size), so page=1 returns items 20-39 and the first 20 results are unreachable. The UI's search.js starts at page 1 and its next-button test (page * data.size >= data.total) assumes 1-based pages, so the UI and API disagree. A result set of 20 or fewer shows 0 items while the count says total > 0.
  Evidence: `server/routes/books.js:9`, `server/routes/books.js:12`, `ui/search.js:9`, `ui/search.js:27`
  Do: In books.js:12 use const start = (page - 1) * size; results.slice(start, start + size). Done when page=1 of a 5-book result with size=20 returns all 5 books.

### Availability counts shelf copies, not hold-shelf copies `req.03`
`server/services/availability.js`

- **f-0003** · must · score 1 · confidence 0.90 · effort s · spec-conformance — Availability counts hold-shelf copies as available
  availableCopies counts copies whose state is 'shelf' or 'hold-shelf'. SPEC 3 says copies waiting on the hold shelf for someone else are not available. The book page then shows 'N of M copies available' with N inflated by copies reserved for other members.
  Evidence: `server/services/availability.js:5-6`, `server/routes/books.js:21`, `ui/book.js:19`
  Do: Filter on c.state === 'shelf' only in availability.js:6. Done when a book with one copy in 'hold-shelf' reports available 0.

### Renew once, only before due; overdue cannot renew `req.05`
`server/routes/loans.js`

- **f-0005** · must · score 1 · confidence 0.95 · effort s · spec-conformance — Renew guard is inverted: loans not yet due are refused as 'Overdue', overdue loans are renewed
  renew rejects when due > now with the message 'Overdue loans cannot be renewed.' due > now means the loan is NOT overdue. So a current loan can never be renewed (SPEC 5 allows one renewal before due), and an overdue loan passes the check and is renewed, which SPEC 5 forbids. The first-renewal limit at line 28 is correct.
  Evidence: `server/routes/loans.js:27`, `server/routes/loans.js:31-33`
  Do: Change the condition at loans.js:31 to due <= now (or due < now). Done when renewing a loan due tomorrow returns 200 and renewing one due yesterday returns 409 'Overdue loans cannot be renewed.'

### Fines: 25c per full day late, cap $10 `req.06`
`server/services/fines.js`

- **f-0006** · must · score 1 · confidence 0.95 · effort s · spec-conformance — Fine uses Math.ceil, charging a partial day as a full day
  fineFor computes daysLate = Math.ceil(lateMs / DAY_MS). A book returned 3 hours late gives ceil(0.125) = 1 day = 25 cents. SPEC 6 says 25 cents per full day late and that a few hours late costs nothing. The $10.00 cap (1000 cents, min at line 9) is correct.
  Evidence: `server/services/fines.js:8`, `server/services/fines.js:9`, `server/config.js:6-7`
  Do: Use Math.floor at fines.js:8. Done when 3 hours late = 0 cents, 25 hours late = 25 cents, 50 days late = 1000 cents.

### Holds are first come, first served `req.07`
`server/routes/holds.js`

- **f-0007** · must · score 1 · confidence 0.95 · effort s · spec-conformance — Hold queue sorts newest-first, so holds are served last come, first served
  queueFor orders waiting holds with b.createdAt.localeCompare(a.createdAt), which is descending. nextHolder takes the first element, so the most recent hold is served first, and placeHold reports position as indexOf in the same reversed list, so a member who queues first is told a high position number. SPEC 7 requires first come, first served.
  Evidence: `server/routes/holds.js:14-18`, `server/routes/holds.js:10`, `server/routes/holds.js:21`
  Do: Sort ascending at holds.js:16 (a.createdAt.localeCompare(b.createdAt)). Done when two members hold in order A then B and nextHolder returns A's hold id and B is told position 2.

- **f-0040** · should · score 2 · confidence 0.60 · effort m · spec-conformance — Nothing ever fills a hold: filledAt and the 'hold-shelf' copy state are read but never written
  queueFor and placeHold treat a hold as waiting while filledAt is unset, and availableCopies reads the 'hold-shelf' copy state, but no code anywhere sets filledAt or moves a copy to 'hold-shelf'. giveBack always returns a copy to 'shelf' (loans.js:47) without looking at the queue. So a returned book goes to the shelf instead of the first waiting member, holds stay in the queue for ever, and a member can never place a second hold on a book they already held. SPEC 7 says holds are served first come, first served, and the only related code is the staff lookup nextHolder.
  Evidence: `server/routes/loans.js:47`, `server/routes/holds.js:7`, `server/routes/holds.js:15`, `server/routes/holds.js:20-23`, `server/services/availability.js:4-6`
  Do: In giveBack, after returning a copy, take queueFor(book.id)[0]; if present set the hold's filledAt and the copy's state to 'hold-shelf', otherwise 'shelf'. Done when returning the only copy of a book with one waiting hold leaves the copy on the hold shelf and marks that hold filled.

### ISBN-13 check digit validated when staff add books `req.09`
`server/util/validate.js`

- **f-0009** · must · score 1 · confidence 0.90 · effort s · spec-conformance — ISBN-13 weights are reversed (3,1,3,1...), so valid ISBNs are rejected
  ISBN-13 weights the first digit 1, then 3, alternating. The comment says so, but the code multiplies by (i % 2 === 1 ? 1 : 3), which gives index 0 a weight of 3. Worked example: 9781861972712 has the correct check digit 2 (9+21+8+3+8+18+1+27+7+6+7+3 = 118, (10-8)%10 = 2). The code computes 27+7+24+1+24+6+3+9+21+2+21+1 = 146 and a check digit of 4, so it rejects this valid ISBN with 'That ISBN is not valid.' Some ISBNs pass by coincidence (9780306406157), which hides the bug. Staff cannot add most real books.
  Evidence: `server/util/validate.js:17`, `server/util/validate.js:23`, `server/services/catalog-import.js:8`
  Do: Change line 23 to weight i % 2 === 0 ? 1 : 3. Done when 9781861972712 and 9780306406157 validate and 9781861972713 does not.

### Reminder emails two days before due; job reports actual sent count `req.11`
`server/services/notify.js`

- **f-0011** · must · score 1 · confidence 0.90 · effort s · spec-conformance — Reminder job always reports sent: 0 and an email failure becomes an unhandled rejection
  sendDueReminders runs due.forEach(async (loan) => {... sent += 1}) and returns { sent } immediately. forEach ignores the promises, so the function returns before any callback has incremented sent. The admin page therefore always says 'Sent 0 reminders.' even when emails went out, which breaks SPEC 11 (the job reports how many it actually sent). The same un-awaited callbacks mean an exception from sendEmail (a real mail relay failing) or from member.email on a missing member rejects a promise nobody handles. On current Node that is an unhandled rejection and ends the process, taking the whole API down.
  Evidence: `server/services/notify.js:16-21`, `server/routes/admin.js:16-18`, `ui/admin.js:36`
  Do: Replace forEach with for (const loan of due) { try { await sendEmail(...); sent += 1; } catch (err) { log.warn(...) } } so sent counts real successes. Done when two due loans give sent: 2 and a throwing sendEmail gives sent: 0 without crashing.

### Every form control has a visible label `req.12`
`ui/search.html`

- **f-0012** · must · score 1 · confidence 0.95 · effort s · accessibility — Search box has only a placeholder, no label
  The search input has placeholder='Title or author' and no <label>, aria-label or aria-labelledby. The placeholder vanishes on typing and is not a reliable accessible name. SPEC 12 requires a visible label for every form control. The profile form (account.html:18-19) and the add-book form (admin.html:22-27) are labelled correctly.
  Evidence: `ui/search.html:16`, `ui/account.html:18-19`, `ui/admin.html:22-27`
  Do: Add <label for="q">Title or author</label> before the input at search.html:16. Done when the control has a visible label and its accessible name is 'Title or author'.

### Changed result count announced to screen readers `req.13`
`ui/search.js`

- **f-0013** · must · score 1 · confidence 0.95 · effort s · accessibility — The result count updates silently; screen reader users are never told
  search.js writes the count into <p id="result-count">, but the element has no role="status" or aria-live. Screen readers do not announce a plain paragraph changing, so a blind user who submits a search or pages through results hears nothing. SPEC 13 requires the new count to be announced.
  Evidence: `ui/search.html:19`, `ui/search.js:15`
  Do: Make search.html:19 <p id="result-count" role="status" aria-live="polite">. Done when a screen reader announces '12 books found' after each search.

### Every action works by keyboard alone `req.14`
`ui/book.html`

- **f-0014** · must · score 1 · confidence 0.95 · effort s · accessibility — 'Place hold' is a <span>, unreachable and inoperable by keyboard
  book.html:18 renders the only action on the book page as <span class="button" id="place-hold">. A span is not focusable and has no button role, and book.js:32 listens for 'click' only, so keyboard and switch users cannot place a hold at all. SPEC 14 requires every action to work by keyboard. Other actions in the UI (renew, register, pager, forms) are real buttons.
  Evidence: `ui/book.html:18`, `ui/book.js:32`, `ui/styles.css:51-52`
  Do: Change to <button type="button" class="button" id="place-hold">Place hold</button>. Done when Tab reaches it and Enter or Space opens the hold confirmation.

### Dialogs move focus in, trap it, close on Escape `req.15`
`ui/modal.js`

- **f-0015** · must · score 1 · confidence 0.95 · effort m · accessibility — The dialog never takes focus, does not trap it, ignores Escape and does not return focus
  openDialog appends a backdrop and dialog to the body and nothing else. There is no focus() call, so focus stays on the page behind a modal (aria-modal='true' with the background still tabbable). There is no keydown listener, so Escape does nothing and Tab leaves the dialog. Close removes the backdrop without returning focus, so after account.js re-renders the loan list focus falls to the top of the page. The accessible name is the generic 'Message'. SPEC 15 requires focus moved in, kept in and Escape to close. Every page uses this one function.
  Evidence: `ui/modal.js:4-23`, `ui/modal.js:18`, `ui/book.js:29`, `ui/account.js:30`
  Do: In modal.js: remember document.activeElement, call close.focus() after appending, add a keydown handler that closes on Escape and wraps Tab between the focusable elements, and restore focus on close (or use a native <dialog> with showModal()). Done when keyboard-only use opens, traps, Escape-closes and returns focus to the trigger.

### Text meets WCAG AA contrast `req.16`
`ui/styles.css`

- **f-0016** · must · score 1 · confidence 0.90 · effort s · accessibility — Non-overdue loan text is #b0b0b0 on white, about 2.2:1 contrast
  --muted is #b0b0b0 and .loan uses it as the text colour for every current loan row. Relative luminance of #b0b0b0 is about 0.434, so the ratio against #ffffff is 1.05 / 0.484 = about 2.2:1, well under the 4.5:1 AA minimum for body text. The loans a member most needs to read (titles and due dates) are the faintest text on the site. The other colours (ink, accent #0b5d8f, danger #b3261e, white on accent buttons) pass.
  Evidence: `ui/styles.css:7`, `ui/styles.css:63-66`, `ui/account.js:22`
  Do: Change --muted to something at least 4.5:1 on white such as #595959 (7:1) at styles.css:7. Done when a contrast checker reports >= 4.5:1 for .loan.

### Overdue loans say Overdue in words `req.17`
`ui/account.js`

- **f-0017** · must · score 1 · confidence 0.95 · effort s · accessibility — Overdue loans are marked only by red text colour
  account.js adds the class loan--overdue, and the only style for it is color: var(--danger). The visible text is just the title and due date; the word 'Overdue' appears nowhere in the UI. Colour-blind users and screen reader users get no signal. SPEC 17 requires Overdue in words.
  Evidence: `ui/account.js:21-23`, `ui/styles.css:68-70`
  Do: In account.js:23 add an 'Overdue' label when overdue is true, for example `${loan.title}, due ${dueLabel(loan)} (Overdue)` or a visible <strong>Overdue</strong>. Done when an overdue loan's text contains the word 'Overdue' without CSS.

### Data tables use header cells `req.18`
`ui/admin.html`

- **f-0018** · must · score 1 · confidence 0.95 · effort s · accessibility — Overdue table has no header cells; its header row is made of <td>
  The table's first row is <tr><td>Title</td><td>Member</td><td>Due</td></tr>. There are no <th> elements, no scope attributes, no <thead> and no caption, so assistive technology cannot associate the data cells with Title, Member or Due. SPEC 18 requires data tables to use header cells.
  Evidence: `ui/admin.html:16-19`, `ui/admin.js:12-22`
  Do: Replace with <thead><tr><th scope="col">Title</th><th scope="col">Member</th><th scope="col">Due</th></tr></thead> and add a <caption>. Done when each data cell is announced with its column header.

### Branch hours display the matching weekday name (Sunday = 0) `req.19`
`server/routes/branches.js`

- **f-0019** · must · score 1 · confidence 0.95 · effort s · spec-conformance — Weekday names array starts at Monday, so every branch's hours show the wrong day
  DAY_NAMES is ['Monday', ..., 'Sunday'] but stored hours use JavaScript numbering where Sunday is 0. day 0 (Sunday) displays as Monday, 1 as Tuesday and so on, and day 6 (Saturday) displays as Sunday. Every day is off by one. SPEC 19 requires the matching weekday name.
  Evidence: `server/routes/branches.js:4`, `server/routes/branches.js:9`
  Do: Start the array with 'Sunday' at branches.js:4. Done when hours stored with day: 0 return day: 'Sunday'.

### Upcoming events ordered soonest to latest `req.20`
`server/routes/events.js`

- **f-0020** · must · score 1 · confidence 0.95 · effort s · spec-conformance — Upcoming events are sorted latest-first
  listEvents sorts with b.startsAt.localeCompare(a.startsAt), which is descending. The events page therefore lists the furthest-away event first and the next event last. SPEC 20 requires soonest to latest.
  Evidence: `server/routes/events.js:5-8`, `ui/events.js:13`
  Do: Swap the operands at events.js:7 (a.startsAt.localeCompare(b.startsAt)). Done when events at 10:00 and 14:00 tomorrow list 10:00 first.

### HTTP app: routing, body parsing, static files, bootstrap `srv.app`
`server/app.js`

- **f-0032** · must · score 1 · confidence 0.85 · effort m · spec-conformance — The server serves no UI files, so the README's http://localhost:8080/ returns a JSON 404
  app.js only routes /api/... paths and everything else falls to the 404 JSON at line 81. There is no static file handler, so after 'node server/app.js' the README's instruction to open http://localhost:8080/ gets {"error":"Not found."}. The UI calls relative paths such as fetch('/api/books') and so needs to be served from the same origin as the API. Nothing in the repo serves ui/.
  Evidence: `server/app.js:18-36`, `server/app.js:81`, `README.md:10`, `ui/search.js:13`
  Do: Add a GET handler in app.js that serves files from ../ui with correct content types (and index.html for '/'), guarding against path traversal. Done when GET / returns the home page and /search.html loads.
  _Revised: p3 edit evidence_

- **f-0033** · should · score 2 · confidence 0.85 · effort s · crash-safety — Malformed JSON bodies and bad percent-encoding return 500 instead of 400 and are logged as bugs
  readBody calls JSON.parse(text) with no handling, and match calls decodeURIComponent on path segments. A SyntaxError or URIError has no status, so toResponse treats it as an internal fault: it logs an error with a stack trace and returns 500 'Something went wrong on our side.' Any client can fill the error log and gets no hint that its input was the problem. Because the body is read before the auth guards, an unauthenticated caller with a bad body also gets 500 rather than 401.
  Evidence: `server/app.js:50-54`, `server/app.js:44`, `server/app.js:73`, `server/middleware/errors.js:7-11`
  Do: Wrap JSON.parse in readBody to throw an error with status 400 ('Request body must be valid JSON.') and do the same for decodeURIComponent. Done when POST /api/loans with body 'x' returns 400.

- **f-0042** · note · score 2 · confidence 0.70 · effort m · spec-conformance — Through-line: the SPEC was never run against the code
  This product is not subtly wrong, it has never been checked against its own SPEC. Nine server requirements fail for a single flipped operator, constant or sort direction (search.js:7, books.js:12, loans.js:31, fines.js:8, holds.js:16, validate.js:23, branches.js:4, events.js:7, availability.js:6), and seven accessibility requirements are met by omission (no label, live region, button, focus code, contrast, Overdue word, th). Around them there are no tests, no seed data, no sign-in and no static file serving, so no one can have run a SPEC scenario end to end. The cost to fix is small, almost all effort s, but the finding is about a missing decision to execute the SPEC once, so the first fix should be a short scenario test per requirement rather than 20 separate patches.
  Evidence: `server/services/search.js:7`, `server/routes/books.js:12`, `server/routes/loans.js:31`, `server/services/fines.js:8`, `server/routes/holds.js:16`, `server/util/validate.js:23`, `package.json:6-8`
  Do: Add a test script to package.json that runs one scenario per SPEC item 1-20 (using the built-in node:test), then fix the failures one by one. Done when npm test exercises every numbered requirement and passes.

### Your loans / account page `ui.account`
`ui/account.js`

- **f-0025** · must · score 1 · confidence 0.90 · effort s · crash-safety — A signed-out or failed request crashes loadLoans and leaves a blank page
  loadLoans does const { loans } = await res.json() without checking res.ok. The server answers a missing or unknown session with 401 {error:'Sign in first.'}, so loans is undefined and loans.map at line 19 throws a TypeError. The page shows the heading, an empty list and the profile form and no message. Nothing in the UI sets the 'session' value in localStorage, so every visitor is in this state. The same missing res.ok check exists in the other pages: admin.js:11 gives the same crash for non-staff (403), search.js:14-17 crashes with 'undefined books found' on a 429 or 500, and events.js:11 crashes the same way on any API error.
  Evidence: `ui/account.js:15-19`, `ui/admin.js:10-12`, `ui/search.js:13-17`, `ui/events.js:10-12`, `server/middleware/auth.js:12`
  Do: Create ui/http.js exporting fetchJson(url, options) that throws an Error carrying the server's message when !res.ok. Use it in account.js:15, admin.js:10, search.js:13 and events.js:10 and catch it to show an inline message (account: 'Sign in to see your loans'). Done when /account.html with no session shows a sign-in message and no console error, and a 429 on search shows 'Too many requests, try again in a minute' instead of 'undefined books found'.
  _Revised: p2 edit recommendation_

- **f-0026** · could · score 2 · confidence 0.80 · effort s · ux-clarity — No loans means an empty list with no message
  When the member has no current loans loadLoans renders zero <li> elements under the 'Your loans' heading, so the page looks broken. There is no 'You have no books on loan' text and no link to search.
  Evidence: `ui/account.js:18-36`, `ui/account.html:15`
  Do: In account.js render 'You have no books on loan. Find a book' with a link to search.html when loans is empty. Done when a member with no loans sees that text.

- **f-0027** · could · score 2 · confidence 0.70 · effort s · ux-clarity — Display-name form starts empty and a failed save gives no reason
  The profile form never loads the current name (GET /api/me is never called), so the field is blank for members who already have a name. Any failure gives the same 'Could not save your name.' even though the server returns a specific reason such as 'Missing fields: displayName'.
  Evidence: `ui/account.html:17-21`, `ui/account.js:39-44`
  Do: Fetch /api/me on load and prefill #display-name, and show body.error on failure at account.js:43. Done when the saved name is shown on reload and an empty name shows the server message.
  _Revised: p2 edit detail, p2 edit recommendation, p2 edit evidence_

- **f-0041** · could · score 3 · confidence 0.60 · effort s · ux-clarity — Due dates are shown in UTC without a year on the loans page and in local format in the admin table
  account.js formats the due date with timeZone 'UTC' and no year, while admin.js uses toLocaleDateString() in the browser's zone. Because dueAt is the checkout instant plus 14 days, its UTC day can differ from the member's local day, so the member can be told a day that is one off from the clock on their wall, and staff and member can see different dates for the same loan.
  Evidence: `ui/account.js:9-12`, `ui/admin.js:15`
  Do: Put one formatDate(dueAt) in a shared ui module that shows weekday, day, month and year in the user's local zone, and use it in account.js:23 and admin.js:15. Done when the same loan shows the same date on both pages.

### Admin add-book service and admin routes `srv.catalog-import`
`server/services/catalog-import.js`

- **f-0038** · should · score 2 · confidence 0.85 · effort s · crash-safety — Non-string title, author or ISBN in the add-book body crashes into a 500
  addBook passes requireFields, which accepts any defined value, then calls body.title.trim(), body.author.trim() and body.isbn.replace(). isValidIsbn13 coerces with String(), so a JSON number ISBN such as 9781861972712 passes validation and then throws a TypeError at isbn.replace. The caller gets a generic 500 and an error stack in the log for what is a client mistake.
  Evidence: `server/services/catalog-import.js:7`, `server/services/catalog-import.js:14-16`, `server/util/validate.js:19`
  Do: In addBook coerce with String(body.title) etc., or reject non-strings with a 400 before line 8. Done when a numeric isbn is either accepted or answered with 400, never 500.

### Event registration route `srv.events-register`
`server/routes/events.js`

- **f-0036** · should · score 2 · confidence 0.70 · effort s · spec-conformance — A member can register for the same event repeatedly and use up its capacity
  register counts registrations for the event and then inserts a new one without checking whether this member already has one. One member posting five times takes five seats, and can make a small event show as 'full' for everyone else.
  Evidence: `server/routes/events.js:14-17`
  Do: Before the insert at events.js:16 return 409 'You are already registered.' when where('registrations', r => r.eventId === event.id && r.memberId === req.user.id) is non-empty. Done when a second registration by the same member returns 409 and does not change the count.

### Checkout, return and my-loans routes `srv.loans-checkout`
`server/routes/loans.js`

- **f-0037** · should · score 2 · confidence 0.70 · effort s · spec-conformance — A returned loan can still be renewed
  renew looks up the loan and checks only that it belongs to the caller. It never checks loan.returnedAt, so a member can renew a loan that was already returned, which pushes its dueAt forward and increments renewals on a closed loan. giveBack in the same file does reject a loan that is already returned.
  Evidence: `server/routes/loans.js:24-25`, `server/routes/loans.js:43`
  Do: Treat !loan \|\| loan.returnedAt \|\| loan.memberId !== req.user.id as 404 at loans.js:25. Done when renewing a returned loan returns 404.

### db, config, ids, dates, log, money, strings, health `srv.support`
`server/db.js`

- **f-0039** · should · score 2 · confidence 0.60 · effort m · spec-conformance — Nothing creates members, sessions, copies, branches or events, so the API cannot be used end to end
  db.js is an empty in-memory store with no seed. loadUser reads the 'sessions' collection, but no route or script in the repo ever inserts a session or a member, and the UI never writes the 'session' value it reads from localStorage, so every member and staff route answers 401. Admin 'Add a book' creates only a book record, and checkout needs a copy id, yet nothing creates copies, branches or events either. In this repo as shipped, search, loans, holds, events and branches have no data to work with.
  Evidence: `server/db.js:5-36`, `server/middleware/auth.js:6`, `server/routes/admin.js:6-8`, `server/routes/loans.js:8`, `ui/account.js:7`
  Do: Add a seed module loaded at startup (a staff member, a member, sessions, branches, events, books with copies) and a sign-in route that creates sessions, or document where the data comes from in the README. Done when a fresh start can sign in and borrow a seeded book. Confidence is moderate because seeding may live outside this repo.

### Shared header and footer `ui.header-footer`
`ui/components/header.js`

- **f-0030** · should · score 2 · confidence 0.80 · effort m · ux-clarity — Footer promises branch pages that do not exist and no page uses the branches API
  footer.js says 'Opening hours and branches are on each branch page' and index.html says 'three of our branches', but there is no branch page, no link to one and no UI code calling /api/branches. Visitors are told to look for information the site never shows, and the weekday fix in the branches API has no consumer. The footer also renders only on the home page, so inner pages have no footer.
  Evidence: `ui/components/footer.js:6`, `ui/index.html:15`, `ui/index.html:22-28`, `ui/components/header.js:2-7`
  Do: Either add a branches.html page that renders /api/branches (and link it in the header) or change the footer copy at footer.js:6 to drop the claim. Done when every location mentioned in the footer text is reachable by a link.

- **f-0031** · could · score 3 · confidence 0.70 · effort s · ux-clarity — Staff page is not linked from anywhere, and Home is not marked current at '/'
  The header LINKS list has Home, Search, Your loans and What's on; admin.html is linked from no page, so staff must type the URL. aria-current uses location.pathname.endsWith(href), which is false for '/' (the server-style root), so Home is never marked current there.
  Evidence: `ui/components/header.js:2-7`, `ui/components/header.js:23`
  Do: Add a Staff link (shown to staff, or always since the API enforces access) and treat '/' as index.html when setting aria-current at header.js:23. Done when staff can reach /admin.html from the nav.

### Member profile routes `srv.members`
`server/routes/members.js`

- **f-0035** · could · score 3 · confidence 0.80 · effort s · spec-conformance — Whitespace-only display name is accepted and saved as an empty string
  requireFields rejects only undefined and the empty string, so '   ' passes; updateMe then stores String(...).trim() which is ''. The member's name becomes blank. Non-string values are also coerced by String(), so an object is saved as '[object Object]'.
  Evidence: `server/routes/members.js:15-17`, `server/util/validate.js:9`
  Do: Trim and check typeof === 'string' and a non-empty result in updateMe, returning 400. Done when PATCH /api/me with '   ' returns 400 and leaves the name unchanged.

### Staff admin page `ui.admin`
`ui/admin.js`

- **f-0029** · could · score 2 · confidence 0.60 · effort m · ux-clarity — Overdue table identifies members by raw id and the Add book form leaves stale values after success
  admin.js writes loan.memberId (an opaque id like me_1a2b3c) into the Member column, so staff cannot tell who to contact. After a successful add the dialog says Added but the title, author and ISBN stay in the form, so a second press of Add book would try to add a duplicate (the server does not reject duplicates).
  Evidence: `ui/admin.js:15`, `ui/admin.js:25-31`, `server/routes/admin.js:10-14`
  Do: Have the overdue report include member displayName and email, and call event.target.reset() after a successful add at admin.js:30. Done when the table shows a name and the form is cleared after a successful add.

### Book detail page `ui.book`
`ui/book.js`

- **f-0024** · could · score 2 · confidence 0.80 · effort s · ux-clarity — When the book fails to load, the page says 'Book not found' but still offers an active 'Place hold'
  On a non-OK response book.js sets the heading to 'Book not found' and returns. The author and availability lines stay empty and the Place hold control stays visible and wired up, so pressing it posts bookId for a book that does not exist and shows the server's 404 text in a dialog. A network failure (fetch rejects) is not handled at all, leaving an empty h1.
  Evidence: `ui/book.js:10-14`, `ui/book.html:15-18`, `ui/book.js:32`
  Do: In book.js:12-14 hide the Place hold control and add a link back to search; wrap the fetch in try/catch with a 'Could not load this book. Try again.' message. Done when a bad id shows no hold control.

### Events page `ui.events`
`ui/events.js`

- **f-0028** · could · score 2 · confidence 0.80 · effort s · ux-clarity — No upcoming events renders an empty page with no message
  When /api/events returns no upcoming events the list is empty and the page shows only the 'What's on' heading. There is no 'No events scheduled' text. Event times are a bare paragraph rather than a <time> element.
  Evidence: `ui/events.js:12-33`, `ui/events.html:15`
  Do: In events.js render 'No events are scheduled right now. Check back soon.' when events is empty. Done when an empty events list shows that message.

### Search page behaviour (pager, errors) `ui.search`
`ui/search.html`

- **f-0023** · could · score 2 · confidence 0.60 · effort s · ux-clarity — Blank search and a search with no matches both say '0 books found'
  The server returns an empty list for a blank query (searchBooks returns [] when q is empty), so submitting an empty box prints '0 books found' with no guidance, the same text as a real no-match. There is no 'try a different spelling' hint and no way to browse. A first-time visitor who just presses Search sees the catalogue as empty.
  Evidence: `server/services/search.js:6`, `ui/search.js:15`
  Do: In search.js show 'Enter a title or author' for a blank query and 'No books match "<q>". Check the spelling or try fewer words.' for zero results. Done when the two cases show different, helpful text.

- **f-0022** · could · score 3 · confidence 0.85 · effort s · ux-clarity — Disabled Previous and Next buttons look identical to enabled ones, and both start enabled
  The pager buttons have no disabled attribute in the HTML, so at load both are enabled before any search; Previous then sets page to 0 and Next requests page 2 of an empty query. After a search, search.js disables them, but styles.css has no :disabled rule and sets cursor: pointer on every button, so a disabled button looks and feels clickable. Users cannot tell they are on the first or last page.
  Evidence: `ui/search.html:22-23`, `ui/search.js:26-27`, `ui/search.js:35-38`, `ui/styles.css:51-61`
  Do: Add `disabled` to both buttons in search.html:22-23 and a button:disabled rule in styles.css (reduced opacity, cursor: not-allowed). Done when a disabled pager button is visibly different and Previous cannot take page below 1.
  _Revised: p2 change severity, p2 change score_

### A loan lasts 14 days `req.04`
`server/routes/loans.js`

- **f-0004** · note · score 4 · confidence 0.90 · effort s · spec-conformance — Loan period is 14 days and correctly derived from config
  checkout sets dueAt to addDays(now, config.loanDays) and loanDays is 14. addDays is plain UTC millisecond arithmetic, so the period does not shift with daylight-saving changes. Checked and correct.
  Evidence: `server/routes/loans.js:16`, `server/config.js:4`, `server/util/dates.js:9-11`
  Do: No change needed.

### Only staff can use admin routes `req.08`
`server/middleware/auth.js`

- **f-0008** · note · score 4 · confidence 0.90 · effort s · spec-conformance — All three admin routes sit behind requireStaff; 401 and 403 are distinct
  POST /api/admin/books, GET /api/admin/overdue and POST /api/admin/reminders each declare [requireStaff]. requireStaff returns 401 with no user and 403 for a non-staff role. The two other staff-only routes (return a loan, next holder) are guarded too. Checked and correct.
  Evidence: `server/app.js:33-35`, `server/middleware/auth.js:16-20`
  Do: No change needed.

### At most 60 API requests per minute per client `req.10`
`server/middleware/rate-limit.js`

- **f-0010** · note · score 4 · confidence 0.40 · effort m · spec-conformance — Fixed window lets a client send up to 120 requests inside one minute
  The window starts at a client's first request and resets once more than 60 seconds have elapsed. A client can send 60 requests in the last second of a window and 60 more right after the reset, which is 120 requests within about a second. SPEC 10 says at most 60 per minute. The count and 429 response themselves are correct. This depends on reading 'per minute' as a rolling minute, hence the lower confidence.
  Evidence: `server/middleware/rate-limit.js:14-18`, `server/config.js:9`
  Do: Use a sliding window (keep the request timestamps for the last 60 s, or a token bucket) in rate-limit.js. Done when 60 requests at t=59s plus 1 more at t=61s is refused.
  _Revised: p1 change severity, p1 change score_

### Session loading and error mapping `srv.auth-errors`
`server/middleware/errors.js`

- **f-0034** · note · score 4 · confidence 0.85 · effort s · crash-safety — Error mapper hides internals from clients
  toResponse returns the message only for errors carrying a status below 500; everything else is logged with the stack and the client gets a generic 500 body. Checked: no stack or internal text leaks. The missing session creation is filed under the support unit.
  Evidence: `server/middleware/errors.js:4-12`
  Do: No change needed.

### Home page `ui.index`
`ui/index.html`

- **f-0021** · note · score 4 · confidence 0.80 · effort s · ux-clarity — Home page has landmarks, skip link and a sensible link list
  index.html has lang, viewport, a skip link, one h1, a main landmark and a short list of three real links, and renders the shared header and footer. Checked: no spec violations here. The 'three branches' claim has no page behind it, which is filed under the header and footer unit.
  Evidence: `ui/index.html:3`, `ui/index.html:11-21`
  Do: No change needed on this page.

## Retracted

Nothing was retracted.

## Deliberation

### Pass 1

- **skeptic** (confidence 0.85) — Re-opened the evidence behind each must. The one-token server slips (search.js:7 no lowercasing of title, books.js:12 page*size, availability.js:6 hold-shelf, loans.js:31 due > now, fines.js:8 ceil, holds.js:16 descending sort, validate.js:23 weights, branches.js:4 Monday-first, events.js:7 descending sort) each check out line by line, and my hand arithmetic reproduces the ISBN rejection of 9781861972712 (146 -> check 4, valid is 2). The UI a11y musts (search.html:16 no label, search.html:19 no live region, book.html:18 span, modal.js no focus code, styles.css:7 #b0b0b0 about 2.2:1, account.js:23 colour only, admin.html:17 td header row) are all grep-confirmed: no aria-live, no focus(), no keydown, no th anywhere in ui/. The weakest claim is req.10: a fixed-window limiter is the conventional reading of '60 per minute', so a 120-in-a-second boundary burst is an interpretation of the spec rather than a plain violation. I would not delete it (the behaviour is real) but it should not sit as a could with the same weight as the musts. srv.support (no seed/sessions) is plausible but may live outside the repo, so its 0.6 confidence is right.
- **builder** (confidence 0.70) — The recommendations name the line and the change. Two are thin on what done looks like: the ui.account crash finding bundles four pages, and its recommendation should say the shared helper lives in one place (ui/ has no shared fetch module today). Not worth an edit this pass; the evidence list already names every site.
- **dreamer** (confidence 0.70) — Read the set as a whole. Every server SPEC miss is a single wrong operator or constant (> vs <, ceil vs floor, array start, sort direction, weight order, missing lowercase), which means the logic has never been exercised against the SPEC examples: there is no test directory at all. On the UI side every a11y requirement was met by omission, nothing in modal.js or the markup was written with a keyboard or screen reader in mind. A hole nobody had enumerated: the hold queue never advances. Nothing writes filledAt or the 'hold-shelf' copy state, and giveBack always puts the copy back to 'shelf' (loans.js:47), so SPEC 7 (holds are served first come, first served) has no serving code at all, only an advisory staff lookup. Also the UI has no sign-in and no checkout, so the UI cannot exercise most of the API.
- **empath** (confidence 0.75) — Ranking by reach x stakes x recoverability. req.01 and req.02 are on the one flow every visitor uses (search): with mixed-case stored titles almost no query matches, and when it does the first page is skipped, so the catalogue looks empty. req.05 and req.06 hit members' money and borrowing. req.11 can take the whole API down on one mail failure. Those stay must. req.10 reaches only abusive clients and rests on a reading of the spec, so it drops to a note at its 0.4 confidence. The dialog (req.15) is used by every action on every page, so its must stands even though only keyboard and screen-reader users notice.

Resolution: 1 add, 1 change (plus 39 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.80) — Second pass over every file against the findings. I looked for claims the code does not support and found none: each must still points at a line I re-opened (loans.js:31, fines.js:8, holds.js:16, books.js:12, search.js:7, notify.js:16, validate.js:23, branches.js:4, events.js:7, availability.js:6). The ui.account crash is real because account.js:19 maps over loans that is undefined on a 401, and admin.js:12, search.js:17 and events.js:12 do the same on their error shapes. f-0031's 'Home not marked current at /' only bites once the server serves the UI, but it is true of the code as written. No finding needs deleting; I checked the notes (req.04, req.08, srv.auth-errors, ui.index) and they are correct to be notes rather than inflated 5s.
- **builder** (confidence 0.75) — Two findings can be tightened. f-0025 names no concrete home for the shared helper, and the pages currently share only modal.js, so the recommendation should name a new ui/http.js. f-0027 bundles three issues (empty prefill, generic error, and a UTC-versus-local date format mismatch); the date mismatch is a different problem with a different fix and should stand alone, leaving f-0027 about the profile form only. That split is an edit to f-0027 plus a new finding, and I say so in each why.
- **dreamer** (confidence 0.70) — Reading the set as a whole: this product is not subtly wrong, it was never checked against its own SPEC. Nine server requirements fail for a single flipped operator, constant or sort direction, seven accessibility requirements are met by omission, and the repo has no tests, no seed data, no sign-in and no static file serving, so no one has ever run the SPEC end to end. The fixes are small; the missing thing is a decision to execute the SPEC once. Every fix is effort s, which means the backlog is cheap but wide. No new ground in the code on this pass beyond writing that through-line down.
- **empath** (confidence 0.75) — Re-ranking by reach x stakes x recoverability. The pager state finding (f-0022) reaches every searcher but costs them a moment of confusion, and a disabled button is still announced as disabled to a screen reader, so it drops from should to could. The musts stay where they are: search (req.01, req.02) is the front door, renewals and fines touch money, the dialog is on every action. The static-serving gap (f-0032) stays must because without it the README path shows a JSON 404 to every first-time visitor.

Resolution: 2 add, 2 edit, 1 change.

### Pass 3

- **skeptic** (confidence 0.90) — Grepped the exact source line behind each server must: books.js:12 slice(page * size, ...), branches.js:4 Monday-first array, events.js:7 and holds.js:16 both b.localeCompare(a), loans.js:31 if (due > now), availability.js:6 includes 'hold-shelf', fines.js:8 Math.ceil, notify.js:16 due.forEach(async, search.js:7 title.includes(q) with no toLowerCase on the title, validate.js:23 (i % 2 === 1 ? 1 : 3). Also confirmed the ui crash anchors: account.js:16, admin.js:11, events.js:11 destructure the response without a res.ok check and search.js:15/17 read data.total and data.items. Nothing is unsupported. One anchor was wrong: README.md has the run instruction on line 10, not 9, so f-0032 cites the wrong line.
- **builder** (confidence 0.80) — Each finding names a file and line, the change, and a done-when sentence. Only the f-0032 evidence line needs correcting; the recommendations are otherwise specific enough to act on without another meeting.
- **dreamer** (confidence 0.75) — Re-read the set as a whole against the through-line and it still stands: the repo has no tests (package.json:6-8 has only a start script), and the pattern of single-token slips across nine server requirements plus accessibility met by omission has not shifted. I checked for states the system can reach that the findings do not cover (empty catalogue, signed-out user, full event, malformed body, failing mail relay, overdue renew) and each maps to an existing finding. No new ground, so no add.
- **empath** (confidence 0.80) — Re-checked the ranking against who is on each screen. A first-time visitor hits the static-serving gap and the broken search before anything else; a member with a loan hits the inverted renewal and the grey loan text; staff hit the ISBN rejection and the always-zero reminder count. The musts are ordered by that reach and the notes are real notes. The score-1 musts have confidence 0.9 or more and confidenceFloor is 0.00, so there is no unsupported must left to lower. No change to ranking.

Resolution: 1 edit.

### Pass 4

- **skeptic** (confidence 0.90) — Went looking for false positives I might have missed and for ones I might be about to make. notify.js:13-14 compares startOfDayUTC(due) with startOfDayUTC(now + 2 days); dates.js:4 states UTC is deliberate and the comparison is consistent, so reminder timing matches SPEC 11 and is not reported (only the forEach(async) count is). members.js:12 and :18 both return publicView(), so staffNotes never leaks. errors.js:7-11 never returns err.message for a 500. db.js:13 spreads record after the generated id, but no caller passes an id (catalog-import.js:13-18, holds.js:9, loans.js:11-18 build explicit objects), so that is not a bug. The limiter at rate-limit.js:14-22 enforces 60 per window as the spec reads most plainly, which is why f-0010 is a note. Every existing finding still has its anchor.
- **builder** (confidence 0.80) — Re-read all 42 recommendations for a missing where, what or done-when. Each names a file and line or a component, a concrete change and a checkable outcome. The three with an effort of m (req.15 modal, srv.app static serving, srv.support seed/sign-in) are one coherent change each and do not need splitting into an s part.
- **dreamer** (confidence 0.80) — Diffed the states the system can reach against the findings once more: signed-out member, non-staff on admin.html, full event, duplicate registration, double hold, returned-loan renew, malformed body, numeric ISBN, failing mail relay, empty catalogue, empty events, empty loans, bad book id, rate-limited search. Each maps to an existing finding. I found no screen or state the interface reaches without a finding. The through-line (the SPEC was never run against the code) still holds and I am not restating it.
- **empath** (confidence 0.80) — Looked at who is hurt and how badly one more time. The people most affected are a first-time visitor (blank 404 at the README URL, then a search that misses or skips results), a member who cannot renew a current loan and is told it is overdue, and a keyboard or screen-reader user who cannot place a hold or hear results. Those are all must at confidence 0.9 or above. Nothing is ranked above something that hurts more people or costs more.

Resolution: no deltas.

## Ledger

47 deltas across 4 passes: 42 add, 3 edit, 2 change.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 40 add, 1 change | dreamer, empath |
| 2 | 2 add, 2 edit, 1 change | builder, dreamer, empath |
| 3 | 1 edit | builder |
| 4 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
