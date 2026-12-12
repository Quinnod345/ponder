# Ponder — library app server and UI vs SPEC.md

`library-app-server-and-ui-vs-spec-md-2026-12-11` · lens **code** · status **converged** · 4 passes of a 4-pass budget · generated 2026-12-11T20:42:55.917Z

| | |
|---|---|
| Subject | library app server and UI vs SPEC.md |
| Lens | code — unit = file, 6 dimensions |
| Project | `$WS` |
| Passes | 4 run · min 2 · max 4 |
| Coverage | 1.00 — 40 of 40 files graded |
| Findings | 51 total · 51 open · 0 resolved · 0 deferred · 0 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.04 | 0.22 | 0.00 | 0.02 | 0 | 0.00 | 4 | continue (default) | continue |
| 3 | 1.00 | 0.00 | 0.00 | 0.00 | 0.03 | 1 | 0.00 | 4 | continue (default) | continue |
| 4 | 1.00 | 0.00 | 0.00 | 0.00 | 0.02 | 2 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

None. Every decision followed the engine's advice.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.30 | — | — | Pass 1 will find the spec-breaking bugs in server logic (paging, search, fines, renew, holds, events, branches, reminders, ISBN) and UI a11y gaps; the shared dialog and form labels are the likely misses. |
| 2 | 0.20 | 0.22 | 0.02 | Pass 2 will confirm the UI and server findings by execution, correct a few details and add a handful of boundary findings; no new spec-level bug classes expected. |
| 3 | 0.03 | 0.00 | 0.03 | Pass 3 should be quiet: all claims were executed or re-read in pass 2; the only risk is a missed SPEC item, so I will re-walk SPEC 1-20 against the code. |
| 4 | 0.02 | 0.00 | 0.02 | Pass 4 should be quiet again; an end-to-end HTTP run should confirm the / 404 and 500-on-bad-JSON findings. |

## Coverage

40 files enumerated, 40 graded.

## Findings

### server/app.js `u1`
`server/app.js`

- **f-0044** · must · score 1 · confidence 0.90 · effort m · correctness — Server serves no static files, so the documented 'open http://localhost:8080/' returns 404 JSON
  README.md:10 says to run `node server/app.js` and open http://localhost:8080/. app.js registers only /api/* routes (lines 18-36), and any other GET falls through to `{ status: 404, body: { error: 'Not found.' } }` (line 81); there is no static handler anywhere in server/ (grep for static/readFile/createReadStream finds nothing). The UI also calls relative /api/... URLs, so it has to be same-origin and cannot be opened from file://. Following the README produces {"error":"Not found."}.
  Evidence: `README.md:10`, `server/app.js:18-36`, `server/app.js:81`
  Do: Add a GET handler in app.js that serves files under ui/ (default index.html, content types for html/js/css, path-traversal guard), or change the README if the UI is meant to be served elsewhere.
  _Revised: p2 change confidence_

- **f-0012** · should · score 2 · confidence 0.95 · effort s · error-handling — Malformed JSON body or bad %-escape in URL returns 500 instead of 400
  readBody does JSON.parse(text) with no handling and match() calls decodeURIComponent on raw segments; both throw SyntaxError/URIError, which have no `status`, so toResponse logs 'unhandled error' and answers 500 'Something went wrong on our side.' A body of the JSON literal null parses successfully to null, and handlers such as checkout then read req.body.copyId and throw a TypeError (executed: checkout({body:null}) -> TypeError), also a 500. Body parsing runs before loadUser and the guards, so an unauthenticated client sending bad JSON to a staff route gets 500 rather than 401. Triggers: curl -X POST /api/holds -d '{' ; -d 'null' ; GET /api/books/%E0%A4.
  Evidence: `server/app.js:44`, `server/app.js:50-54`, `server/app.js:73`, `server/middleware/errors.js:6-12`
  Do: Wrap JSON.parse and decodeURIComponent so failure throws an error with status 400 ('Request body is not valid JSON.'); normalise a null/non-object body to {} or reject it with 400; consider running guards before readBody.
  _Revised: p2 edit detail, p2 edit recommendation, p2 change confidence_

- **f-0013** · note · score 4 · confidence 0.90 · effort xs · correctness — Admin and staff routes are all guarded; rate limiter runs first on every request
  Checked every routes[] entry: all /api/admin/*, /api/loans/:id/return and /api/holds/next/:bookId carry requireStaff, member routes carry requireMember, and rateLimit(req) runs before routing so SPEC 8 and SPEC 10 hold at the routing layer.
  Evidence: `server/app.js:18-36`, `server/app.js:66-67`
  Do: None.

### server/routes/events.js `u10`
`server/routes/events.js`

- **f-0008** · must · score 1 · confidence 0.95 · effort xs · correctness — Upcoming events are ordered latest first
  SPEC 20: upcoming events ordered soonest to latest. listEvents sorts with b.startsAt.localeCompare(a.startsAt), so the furthest-away event is listed first and ui/events.js renders in that order.
  Evidence: `server/routes/events.js:4-9`, `ui/events.js:12-13`
  Do: Sort ascending: a.startsAt.localeCompare(b.startsAt) at events.js:7.

- **f-0045** · could · score 3 · confidence 0.65 · effort xs · state-and-concurrency — A member can register for the same event repeatedly and use up its capacity
  register() counts registrations for the event and inserts a new one without checking whether req.user.id is already registered. Clicking 'Register for ...' repeatedly (events.js:22) creates duplicate registrations until capacity is reached, which fills the event for other members. SPEC is silent on duplicate registration, so this is a robustness gap rather than a spec violation. Read from events.js:11-18, not executed.
  Evidence: `server/routes/events.js:11-18`, `ui/events.js:22-29`
  Do: Return 409 'You are already registered.' when a registration for this event and member already exists.

### server/routes/holds.js `u12`
`server/routes/holds.js`

- **f-0007** · must · score 1 · confidence 0.95 · effort xs · correctness — Hold queue is last-come-first-served
  SPEC 7: holds are served first come, first served. queueFor sorts createdAt with b.localeCompare(a), i.e. newest first. nextHolder returns the most recent hold, and the position returned from placeHold is computed from the same order, so the first person to place a hold is told they are last.
  Evidence: `server/routes/holds.js:13-18`, `server/routes/holds.js:20-23`, `server/routes/holds.js:10`
  Do: Sort ascending: a.createdAt.localeCompare(b.createdAt) at holds.js:16. Holds created in the same millisecond tie, so break ties on insertion order.

### server/routes/loans.js `u13`
`server/routes/loans.js`

- **f-0004** · must · score 1 · confidence 0.95 · effort xs · correctness — Renewal logic is inverted: on-time loans are refused as 'Overdue', overdue loans can be renewed
  SPEC 5: renew once, only before it is due; overdue loans cannot be renewed. renew() returns 409 'Overdue loans cannot be renewed.' when due > now, i.e. when the loan is NOT overdue, and extends the loan when it is overdue. Executed: a loan due in 5 days -> 409; a loan due yesterday -> 200. A member can never renew a loan in good standing, and can renew a late one.
  Evidence: `server/routes/loans.js:26-33`
  Do: Change the condition at loans.js:31 to `due <= now`. Done when a loan due in 5 days renews (200, renewals 1, second attempt 409 'already renewed') and a loan due yesterday returns 409 'Overdue loans cannot be renewed.'
  _Revised: p1 edit detail, p1 edit recommendation_

- **f-0005** · should · score 2 · confidence 0.95 · effort xs · state-and-concurrency — A returned loan can still be renewed
  renew() looks the loan up by id and owner only and never checks loan.returnedAt. Executed: a loan with returnedAt set and dueAt yesterday returns 200 from renew(), which moves dueAt and increments renewals on a closed loan. myLoans hides returned loans (loans.js:52) but the id is still valid for its owner. Fixing the inverted overdue check (f-0004) removes the overdue case but a returned loan that is not yet due would still be renewable.
  Evidence: `server/routes/loans.js:23-25`, `server/routes/loans.js:41-43`, `server/routes/loans.js:52`
  Do: In renew(), treat loan.returnedAt like a missing loan: return 404 'No open loan with that id.' (loans.js:25).
  _Revised: p1 edit detail, p1 edit recommendation, p2 edit detail, p2 change confidence_

### server/services/availability.js `u15`
`server/services/availability.js`

- **f-0003** · must · score 1 · confidence 0.95 · effort xs · correctness — Copies on the hold shelf are counted as available
  SPEC 3: copies waiting on the hold shelf for someone else are not available. availableCopies counts state 'shelf' OR 'hold-shelf', so a book whose only copy is on the hold shelf shows '1 of 1 copies available' (rendered by ui/book.js:19) and invites a checkout that checkout() then refuses with 409.
  Evidence: `server/services/availability.js:5-7`, `server/routes/loans.js:8-9`
  Do: Count only c.state === 'shelf' in availableCopies (availability.js:6).

### server/services/fines.js `u17`
`server/services/fines.js`

- **f-0006** · must · score 1 · confidence 0.95 · effort xs · correctness — Fine rounds partial days up: a few hours late is charged a full day
  SPEC 6: 25 cents per FULL day late; returning a few hours late costs nothing. fineFor uses Math.ceil, so 3 hours late gives ceil(0.125)=1 day = 25 cents, and 25h late gives 2 days instead of 1. Cap handling (min with fineCapCents) is correct.
  Evidence: `server/services/fines.js:5-10`
  Do: Use Math.floor(lateMs / DAY_MS) at fines.js:8.

### server/services/notify.js `u18`
`server/services/notify.js`

- **f-0010** · must · score 1 · confidence 0.90 · effort s · correctness — Reminder job always reports sent: 0, and a missing member crashes the process
  SPEC 11: the reminder job reports how many emails it actually sent. due.forEach(async ...) does not await the callbacks, so `return { sent }` runs before any `sent += 1`; POST /api/admin/reminders always answers {sent:0} (ui/admin.js:36 shows 'Sent 0 reminders.'). Also, an exception inside an async forEach callback (e.g. get('members', ...) returns null so member.email throws, or sendEmail rejects) becomes an unhandled promise rejection, which terminates Node by default; the toResponse handler cannot see it.
  Evidence: `server/services/notify.js:12-22`, `server/routes/admin.js:16-18`, `ui/admin.js:33-37`
  Do: Replace forEach with `for (const loan of due) { ... await sendEmail(...); sent += 1; }` inside try/catch per loan (log and continue, count only successes), then return { sent }.

- **f-0046** · could · score 3 · confidence 0.55 · effort s · state-and-concurrency — Running the reminder job twice emails the same members twice
  sendDueReminders selects every open loan due two days from now and never records that a reminder was sent (no reminderSentAt flag on the loan). Staff can press 'Send due-date reminders' (admin.html:30) more than once, and the same loans are emailed each time. SPEC 11 says reminders go out two days before due, which reads as once. This is a hypothesis about intent (SPEC does not state idempotency).
  Evidence: `server/services/notify.js:12-22`, `ui/admin.html:30`
  Do: Set loan.reminderSentAt after a successful send and exclude loans that have it in the filter.

### server/services/search.js `u19`
`server/services/search.js`

- **f-0002** · must · score 1 · confidence 0.95 · effort xs · correctness — Search is case-sensitive on titles and authors
  SPEC 1: search matches titles and authors case-insensitively. The query is lowercased (line 5) but book.title and book.author are compared as stored, so q='dune' never matches 'Dune' (addBook stores title/author with original case, catalog-import.js:14-15).
  Evidence: `server/services/search.js:5-7`, `server/services/catalog-import.js:14-15`
  Do: Compare book.title.toLowerCase().includes(q) \|\| book.author.toLowerCase().includes(q) at search.js:7.

### server/util/validate.js `u25`
`server/util/validate.js`

- **f-0011** · must · score 1 · confidence 0.95 · effort xs · correctness — ISBN-13 check digit uses the weights the wrong way round
  SPEC 9: ISBNs are checked with the ISBN-13 check digit. ISBN-13 weights are 1 for even 0-based positions and 3 for odd; validate.js:23 uses i % 2 === 1 ? 1 : 3, i.e. 3,1,3,1. Some numbers pass by coincidence (9780306406157 is accepted), but the validator disagrees with a reference implementation on 3161 of 20000 random 13-digit strings: 5020224911581 and 9049712688336 are valid ISBN-13s that are rejected, and 6126253725418 has a wrong check digit but is accepted. So staff adding some real books get 'That ISBN is not valid.' and some mistyped ISBNs get stored.
  Evidence: `server/util/validate.js:17-27`, `server/services/catalog-import.js:8-12`
  Do: Use i % 2 === 0 ? 1 : 3 at validate.js:23; add 5020224911581 as a must-accept and 6126253725418 as a must-reject case.

### server/routes/books.js `u8`
`server/routes/books.js`

- **f-0001** · must · score 1 · confidence 0.95 · effort xs · boundary-conditions — Paging skips the first page of results (offset uses page, not page-1)
  SPEC 2: page starts at 1 and each page holds `size` items. listBooks slices at page*size, so page 1 skips the first `size` matches. Repro (25 books titled 'dune 0'..'dune 24', q=dune, default size): page 1 returns 5 items starting at 'dune 20', page 2 returns 0, while total says 25. With 20 or fewer matches page 1 is empty even though total > 0, so search appears to find nothing.
  Evidence: `server/routes/books.js:9-13`
  Do: Change books.js:12 to results.slice((page - 1) * size, page * size). Done when page=1 of 25 matches returns 20 items and page=2 returns 5.
  _Revised: p1 edit detail, p1 edit recommendation_

### server/routes/branches.js `u9`
`server/routes/branches.js`

- **f-0009** · must · score 1 · confidence 0.95 · effort xs · correctness — Branch hours show the wrong weekday: names table starts on Monday
  SPEC 19: stored hours use JS weekday numbers (Sunday = 0). DAY_NAMES = ['Monday', ... 'Sunday'] so day 0 renders 'Monday', 1 'Tuesday' ... 6 'Sunday'; every day is shifted by one and day 6 (Saturday) shows as 'Sunday'.
  Evidence: `server/routes/branches.js:4`, `server/routes/branches.js:9`
  Do: Make DAY_NAMES start with 'Sunday': ['Sunday','Monday',...,'Saturday'].

### ui/account.js `ui.account-js`
`ui/account.js`

- **f-0034** · must · score 1 · confidence 0.95 · effort xs · correctness — Overdue loans are shown by colour only, never with the word 'Overdue' (SPEC 17)
  loadLoans() computes `overdue` and only sets className to 'loan loan--overdue' (line 22); the text is always `${loan.title}, due ${dueLabel(loan)}` (line 23). The only difference is the colour from styles.css:68-70, so colour-blind users and screen reader users cannot tell an overdue loan from a current one. SPEC 17 requires 'Overdue' in words.
  Evidence: `ui/account.js:21-23`, `ui/styles.css:68-70`
  Do: At account.js:23 use `li.textContent = overdue ? `${loan.title}, overdue since ${dueLabel(loan)}` : `${loan.title}, due ${dueLabel(loan)}`;` Done when an overdue loan reads 'Overdue' in plain text with CSS disabled.

- **f-0035** · should · score 2 · confidence 0.85 · effort s · error-handling — Loans list crashes on 401 and has no empty state
  loadLoans() destructures `{ loans }` from the response without checking res.ok. With no or an expired session (localStorage 'session' absent -> header x-session: ''), the server answers 401 {error:'Sign in first.'}, loans is undefined and loans.map throws a TypeError, so the page shows an empty list and the user is told nothing about signing in. When the member has no loans, replaceChildren() renders an empty <ul> under the 'Your loans' heading with no 'You have no loans' text. The Renew handler also has no catch for network failures. Not run in a browser; derived from account.js:14-36.
  Evidence: `ui/account.js:14-18`, `ui/account.js:27-31`, `ui/account.html:15`
  Do: Check `res.ok` before reading loans; show body.error for 401, show 'You have no loans right now.' when the array is empty, and wrap fetch calls in try/catch.

### ui/admin.html `ui.admin-html`
`ui/admin.html`

- **f-0036** · must · score 1 · confidence 0.95 · effort xs · correctness — Overdue loans table has no header cells (SPEC 18)
  admin.html:17 builds the header row as `<tr><td>Title</td><td>Member</td><td>Due</td></tr>` directly inside <table>, using <td> instead of <th>, with no <thead> and no scope attributes. Screen readers therefore do not associate the data cells in #overdue-rows with Title, Member or Due, and the header row is indistinguishable from data. admin.js:14-19 also builds only <td> cells. SPEC 18 requires header cells.
  Evidence: `ui/admin.html:16-19`, `ui/admin.js:13-19`
  Do: Replace line 17 with `<thead><tr><th scope="col">Title</th><th scope="col">Member</th><th scope="col">Due</th></tr></thead>` (optionally add a <caption>). Done when the header row is announced as column headers.

### ui/book.html `ui.book-html`
`ui/book.html`

- **f-0032** · must · score 1 · confidence 0.95 · effort xs · correctness — 'Place hold' is a <span>, unreachable and unusable by keyboard (SPEC 14)
  book.html:18 renders the only action on the page as `<span class="button" id="place-hold">Place hold</span>` and book.js:32 attaches a click listener to it. A span has no tab stop, no button role and no Enter/Space activation, so keyboard-only and screen reader users cannot place a hold. It also has no accessible role, so assistive tech reads it as plain text. SPEC 14 requires every action to work with the keyboard alone. All other actions in the UI are real <button> elements.
  Evidence: `ui/book.html:18`, `ui/book.js:32`, `ui/styles.css:51-61`
  Do: Replace the span with `<button type="button" id="place-hold">Place hold</button>` at book.html:18; the existing `button` rule in styles.css:51-61 already styles it. Done when Tab reaches it and Enter/Space opens the hold dialog.

### ui/modal.js `ui.modal-js`
`ui/modal.js`

- **f-0039** · must · score 1 · confidence 0.95 · effort s · correctness — Dialog does not move focus in, trap it, close on Escape, or restore focus (SPEC 15)
  openDialog() appends a backdrop/dialog and wires only the Close button's click (lines 15-18). It never focuses the dialog or Close button, so keyboard focus stays on the page behind it; there is no Tab trap, so focus can leave the modal while aria-modal="true" claims the rest is inert; there is no keydown handler, so Escape does nothing; and on close focus is not returned to the opener (the removed button's focus is lost to <body>). The aria-label is a generic 'Message'. Every action result in the app (hold, renew, register, save, add book, reminders) goes through this dialog, so keyboard and screen reader users are not told the outcome.
  Evidence: `ui/modal.js:4-23`
  Do: In openDialog(): remember document.activeElement, call close.focus() after append, add a keydown listener on the backdrop that closes on Escape and wraps Tab between focusable elements, and on close remove the listener and refocus the opener. Done when opening the dialog with the keyboard lands on Close, Tab stays inside, Escape closes it and focus returns to the triggering button.

### ui/search.html `ui.search-html`
`ui/search.html`

- **f-0028** · must · score 1 · confidence 0.95 · effort xs · correctness — Search box has no label, only a placeholder (SPEC 12)
  The only text field on the main search page is `<input id="q" name="q" type="search" placeholder="Title or author">` with no <label>, no aria-label and no aria-labelledby. A placeholder disappears once the user types and is not a visible label, so SPEC 12 (every form control has a visible label) fails, and screen readers may announce the control with no name. The other forms (account.html:18-19, admin.html:22-27) are labelled correctly.
  Evidence: `ui/search.html:15-18`
  Do: Add `<label for="q">Title or author</label>` before the input at search.html:16 (keep the placeholder only as a hint). Done when the label is visible and clicking it focuses the field.

- **f-0029** · must · score 1 · confidence 0.95 · effort xs · correctness — Result count is not in a live region, so screen readers are never told when results change (SPEC 13)
  search.js:15 writes the count into `<p id="result-count"></p>`, which has no role="status" and no aria-live. Updating the text of an ordinary paragraph is not announced, so a screen reader user who submits a search or pages through results hears nothing. SPEC 13 requires the new count to be announced. No other element on the page is a live region.
  Evidence: `ui/search.html:19`, `ui/search.js:15`
  Do: Change search.html:19 to `<p id="result-count" role="status" aria-live="polite"></p>`. Done when a screen reader reads '25 books found' after each search and page change.

### ui/styles.css `ui.styles-css`
`ui/styles.css`

- **f-0040** · must · score 1 · confidence 0.95 · effort xs · correctness — Muted text colour #b0b0b0 on white is 2.17:1, failing AA (SPEC 16)
  --muted is #b0b0b0 (line 7) and .loan sets color: var(--muted) on a white page (lines 63-66). Computed WCAG contrast of #b0b0b0 on #ffffff is 2.17:1, below the required 4.5:1 for body text, so every non-overdue loan on the account page is hard to read for low-vision users. The danger colour #b3261e on white is 6.54:1 and passes.
  Evidence: `ui/styles.css:7`, `ui/styles.css:63-66`
  Do: Change --muted at styles.css:7 to #595959 (7.0:1) or darker, or use var(--ink) for .loan. Done when a contrast checker reports at least 4.5:1.

- **f-0041** · could · score 3 · confidence 0.80 · effort xs · maintainability — Disabled buttons look identical to enabled ones
  search.js:26-27 sets disabled on the pager buttons, but styles.css:51-61 has no :disabled rule, so a disabled Previous/Next has the same background, text colour and pointer cursor as an enabled one. Users see a live-looking button that does nothing.
  Evidence: `ui/styles.css:51-61`, `ui/search.js:26-27`
  Do: Add `button:disabled { opacity: 0.5; cursor: not-allowed; }` (and keep text at 4.5:1 or use a grey background with dark text).

### server/routes/members.js `u14`
`server/routes/members.js`

- **f-0050** · should · score 2 · confidence 0.90 · effort xs · boundary-conditions — Whitespace-only display name is accepted and saved as an empty string
  requireFields rejects only undefined and '', so displayName '   ' passes; updateMe then stores String(...).trim(), which is ''. Executed: updateMe({displayName:'   '}) returns displayName "" with status 200, so a member can blank the name shown to staff, and the UI answers 'Saved.' (account.js:43). There is also no maximum length.
  Evidence: `server/routes/members.js:15-18`, `server/util/validate.js:8-15`, `ui/account.js:39-44`
  Do: Trim before validating in updateMe and return 400 'Display name cannot be blank.' when the trimmed value is empty; cap the length (for example 80 characters).

- **f-0022** · note · score 4 · confidence 0.80 · effort xs · correctness — Member profile routes strip staff notes and validate displayName
  publicView removes staffNotes from both GET and PATCH responses; requireFields rejects a missing or empty displayName. Behaves as intended.
  Evidence: `server/routes/members.js:6-19`
  Do: None.

### server/services/catalog-import.js `u16`
`server/services/catalog-import.js`

- **f-0014** · should · score 2 · confidence 0.95 · effort xs · boundary-conditions — Non-string title/author/isbn passes validation then crashes with a 500
  requireFields only rejects undefined or ''. Executed: addBook({title:123,...}) throws TypeError at body.title.trim() and addBook({isbn:9780306406157,...}) (a JSON number) passes isValidIsbn13 because it does String(raw), then throws TypeError at body.isbn.replace(). Neither error has a status, so toResponse answers 500 'Something went wrong on our side.' instead of a 400 naming the field.
  Evidence: `server/services/catalog-import.js:7`, `server/services/catalog-import.js:13-18`
  Do: In addBook, reject non-string title/author/isbn with a 400 before trimming, or coerce with String(). Done when {title:123} and {isbn:9780306406157} return 400 with a field-specific message.
  _Revised: p2 edit detail, p2 edit recommendation, p2 change confidence_

### ui/admin.js `ui.admin-js`
`ui/admin.js`

- **f-0037** · should · score 2 · confidence 0.85 · effort s · error-handling — Non-staff or signed-out visitors get a silent blank table, and members are shown as raw ids
  loadOverdue() reads `{ overdue }` without checking res.ok. For a non-staff member the server returns 403 'Staff only.' (auth.js:19) and for a signed-out visitor 401; overdue is undefined, overdue.map throws a TypeError, and the page shows only an empty table and the form with no explanation. When it works, the Member column prints loan.memberId (an internal id such as 'me_1a2b3c4d5e6f') rather than a name or email, which staff cannot act on. Failed add-book or reminder calls do report body.error through the dialog.
  Evidence: `ui/admin.js:9-12`, `ui/admin.js:15`, `server/middleware/auth.js:16-20`
  Do: Check res.ok and render the server's error text above the table; have the overdue endpoint return the member's displayName or email and show that in the Member column.

### ui/book.js `ui.book-js`
`ui/book.js`

- **f-0033** · should · score 2 · confidence 0.80 · effort s · error-handling — On 'Book not found' the Place hold button stays, and network or non-JSON errors are unhandled
  When GET /api/books/:id fails, load() only sets the title to 'Book not found' (lines 11-14); the author and availability stay empty and the Place hold control remains visible and clickable, posting bookId from the URL (or the string 'null' when ?id is absent) to /api/holds and showing 'No such book.' in a dialog. placeHold() calls res.json() with no catch, so a network failure is an unhandled rejection and the user gets no dialog. The availability text is also written into a plain <p> with no announcement.
  Evidence: `ui/book.js:9-14`, `ui/book.js:22-30`, `ui/book.html:17-18`
  Do: In load(), on !res.ok hide or disable #place-hold and show a message with a link back to search.html; wrap placeHold() fetch in try/catch and call openDialog('Could not place the hold. Check your connection and try again.').

### ui/events.js `ui.events-js`
`ui/events.js`

- **f-0038** · should · score 2 · confidence 0.80 · effort s · error-handling — Events page has no empty or error state
  load() destructures `{ events }` with no res.ok check and renders nothing when the list is empty, so a week with no events or a failed request both leave a heading and a blank page. A 429 or 500 body has no `events`, so events.map throws a TypeError. The Register button's request has no catch for network failure. Event ordering is wrong at the server (f-0008: latest first), which this page renders in the order received.
  Evidence: `ui/events.js:9-13`, `ui/events.js:22-29`
  Do: Show 'No upcoming events.' for an empty array and the server error text for !res.ok; wrap the fetches in try/catch.
  _Revised: p2 edit detail_

### ui/components/footer.js `ui.footer-js`
`ui/components/footer.js`

- **f-0043** · should · score 2 · confidence 0.70 · effort m · correctness — Footer promises branch pages that do not exist; no UI page shows branch hours (SPEC 19)
  footer.js:6 says 'Opening hours and branches are on each branch page.' There is no branch page in ui/, no link to one, and no script fetches /api/branches, so opening hours are never displayed and the SPEC 19 requirement to display the matching weekday name has no UI to run in. The footer is also only rendered by index.html (index.html:27); the other pages have no #site-footer.
  Evidence: `ui/components/footer.js:6`, `ui/index.html:22-28`, `server/routes/branches.js:6-12`
  Do: Either add a branches page that fetches /api/branches and renders each day name with its hours (and link it from the header), or remove the footer sentence until it exists.
  _Revised: p2 change confidence_

### ui/search.js `ui.search-js`
`ui/search.js`

- **f-0030** · should · score 2 · confidence 0.85 · effort s · error-handling — Failed search request crashes and shows 'undefined books found'
  search() never checks res.ok. When the server answers 429 (SPEC 10 rate limit) or 500, the body is {error: ...}, so data.total is undefined and the count reads 'undefined books found' (line 15), then data.items.map throws a TypeError (line 17) leaving the previous results on screen. A network failure rejects fetch with no catch. The user sees stale results and a wrong count with no explanation or retry. Not executed in a browser; derived from search.js:13-17 and the error bodies in rate-limit.js:20 and errors.js:11.
  Evidence: `ui/search.js:13-17`, `server/middleware/rate-limit.js:19-21`
  Do: After the fetch check `if (!res.ok)`, set the count to data.error (in the live region) and return; wrap the fetch in try/catch for network errors. Done when a 429 shows 'Too many requests. Try again in a minute.' and the old results are cleared.

- **f-0031** · could · score 3 · confidence 0.70 · effort xs · boundary-conditions — Pager buttons are live before any search and an empty search says '0 books found'
  Previous and Next start enabled (search.html:22-23) because disabled is only set inside search(). Clicking Previous before searching sets page to 0 and fetches with page=0 (server clamps to 1), and clicking Next before searching fetches q='' page 2. An empty query returns [] (search.js:6 on the server), so the user sees '0 books found' for a blank search, with no prompt to type a title or author. The clamp hides the page=0 request, so the visible impact is the misleading count and the live Next/Previous buttons.
  Evidence: `ui/search.html:22-23`, `ui/search.js:26-27`, `ui/search.js:35-41`, `server/services/search.js:6`
  Do: Add `disabled` to both pager buttons in search.html and show 'Enter a title or author to search.' when q is blank instead of calling the API.

### server/middleware/auth.js `u4`
`server/middleware/auth.js`

- **f-0051** · could · score 3 · confidence 0.50 · effort m · correctness — Nothing in the repo ever creates a session, so member and staff routes cannot be signed into
  loadUser looks a token up in the 'sessions' table, but no code inserts into 'sessions' (grep for 'sessions' finds only auth.js:6) and no UI code calls localStorage.setItem for 'session' (account.js, admin.js, book.js and events.js only read it). Without a session created outside this repo, every member and admin route returns 401. Hypothesis: sign-in and seeding may be provided elsewhere; SPEC does not require a login route, so this is recorded as a gap, not a spec breach.
  Evidence: `server/middleware/auth.js:4-9`, `ui/account.js:7`, `ui/events.js:25`
  Do: If sign-in is in scope, add a login route that inserts a session and a sign-in form that stores the token; otherwise document in README how sessions are provisioned.

- **f-0016** · note · score 4 · confidence 0.90 · effort xs · correctness — Auth guards are correct: 401 without session, 403 for non-staff
  requireStaff checks req.user.role === 'staff' after the sign-in check; loadUser resolves x-session to a member. No bypass found. The session store has no creation path in this codebase, which is out of the SPEC.
  Evidence: `server/middleware/auth.js:4-20`
  Do: None.

### server/middleware/rate-limit.js `u6`
`server/middleware/rate-limit.js`

- **f-0015** · could · score 3 · confidence 0.60 · effort s · resource-lifecycle — Rate limiter matches SPEC 10 (60/min per client); client map is never pruned
  The 61st request inside a 60s window returns 429, the window resets after 60s. Entries in `clients` are never deleted, so a long-running server accumulates one entry per distinct remote address; this is a slow memory growth hypothesis, not a spec breach.
  Evidence: `server/middleware/rate-limit.js:4-23`
  Do: Periodically delete entries whose window start is older than WINDOW_MS (e.g. a setInterval(...).unref()).

### ui/components/header.js `ui.header-js`
`ui/components/header.js`

- **f-0042** · could · score 3 · confidence 0.80 · effort xs · boundary-conditions — Nav never marks Home current, and staff/admin page is unlinked
  renderHeader sets aria-current when location.pathname.endsWith(href) (line 23). At the site root the pathname is '/' so it never ends with 'index.html' and Home is never marked current. LINKS (lines 2-7) has no entry for admin.html, so the staff page is reachable only by typing the URL, and no entry for branches.
  Evidence: `ui/components/header.js:2-7`, `ui/components/header.js:23`
  Do: Treat '/' as index.html when comparing, and add a Staff link to admin.html (shown only for staff or at least present in the nav).

### server/routes/health.js `u11`
`server/routes/health.js`

- **f-0021** · note · score 4 · confidence 0.90 · effort xs · correctness — Health route is trivial and correct
  Returns ok and uptime; no inputs.
  Evidence: `server/routes/health.js:4-6`
  Do: None.

### server/config.js `u2`
`server/config.js`

- **f-0019** · note · score 5 · confidence 0.90 · effort xs · correctness — Config constants match the spec
  loanDays 14, maxRenewals 1, finePerDayCents 25, fineCapCents 1000, reminderDaysBefore 2, requestsPerMinute 60, pageSizeDefault 20, pageSizeMax 50 all agree with SPEC 2, 4, 5, 6, 10, 11.
  Evidence: `server/config.js:2-12`
  Do: None.

### server/util/dates.js `u20`
`server/util/dates.js`

- **f-0023** · note · score 4 · confidence 0.80 · effort xs · correctness — Date helpers are correct UTC day arithmetic
  startOfDayUTC and addDays use UTC consistently with how due dates are stored; used by notify.js for the two-day reminder window.
  Evidence: `server/util/dates.js:4-15`, `server/services/notify.js:13-14`
  Do: None.

### server/util/ids.js `u21`
`server/util/ids.js`

- **f-0024** · note · score 4 · confidence 0.85 · effort xs · correctness — Id generator is fine
  Prefix plus 12 hex chars from randomUUID; collisions are negligible for the in-memory store.
  Evidence: `server/util/ids.js:4-6`
  Do: None.

### server/util/log.js `u22`
`server/util/log.js`

- **f-0025** · note · score 4 · confidence 0.85 · effort xs · correctness — Logger is fine
  Level threshold and JSON line output work; errors go to stderr.
  Evidence: `server/util/log.js:5-9`
  Do: None.

### server/util/money.js `u23`
`server/util/money.js`

- **f-0026** · note · score 4 · confidence 0.80 · effort xs · maintainability — Money formatter is correct and unused by the server
  formatCents formats integer cents as USD; no caller in server/ or ui/. Not a defect, and removal is not warranted by this review.
  Evidence: `server/util/money.js:5-7`
  Do: None.

### server/util/strings.js `u24`
`server/util/strings.js`

- **f-0027** · note · score 4 · confidence 0.80 · effort xs · maintainability — String helpers work; truncate is unused
  slugify (used by addBook) and truncate behave correctly. truncate has no callers; this is not a spec issue.
  Evidence: `server/util/strings.js:2-14`
  Do: None.

### server/db.js `u3`
`server/db.js`

- **f-0020** · note · score 4 · confidence 0.80 · effort xs · correctness — In-memory store is consistent
  insert/get/update/all/where behave as documented; id prefixes (first two letters of each collection) do not collide for the collections in use. No spec issues.
  Evidence: `server/db.js:12-35`
  Do: None.

### server/middleware/errors.js `u5`
`server/middleware/errors.js`

- **f-0017** · note · score 4 · confidence 0.85 · effort xs · error-handling — Error mapping keeps internals out of responses
  Errors with status < 500 are returned with their message; everything else is logged with stack and answered with a generic 500. Works as designed (the 400 coverage gap is recorded against app.js).
  Evidence: `server/middleware/errors.js:6-12`
  Do: None.

### server/routes/admin.js `u7`
`server/routes/admin.js`

- **f-0018** · note · score 4 · confidence 0.85 · effort xs · correctness — Admin handlers delegate correctly; overdue report is fine
  createBook, overdueReport (!returnedAt && dueAt < now) and runReminders are thin and correct for the spec; the defects live in the services they call (catalog-import.js, notify.js).
  Evidence: `server/routes/admin.js:6-18`
  Do: None.

### ui/account.html `ui.account-html`
`ui/account.html`

- **f-0048** · note · score 4 · confidence 0.85 · effort xs · correctness — Account page: profile field is labelled and the heading structure is sound
  The display-name field has a visible <label for="display-name"> and autocomplete=nickname; the loans list sits under the h1 and the form under an h2. SPEC 12 holds on this page. Gaps (no empty state, no 401 handling) live in account.js.
  Evidence: `ui/account.html:14-21`
  Do: None.

### ui/events.html `ui.events-html`
`ui/events.html`

- **f-0049** · note · score 4 · confidence 0.80 · effort xs · correctness — Events page markup is minimal and valid
  One h1 and an empty <ul id="events"> filled by events.js; no controls or tables in the static markup. Skip link and main landmark present.
  Evidence: `ui/events.html:11-17`
  Do: None.

### ui/index.html `ui.index-html`
`ui/index.html`

- **f-0047** · note · score 4 · confidence 0.80 · effort xs · correctness — Home page: skip link, landmarks, lang and heading structure are in place
  index.html has lang=en, a skip link to #main, one <main>, an h1, and real <a> links to search, account and events. No form controls or tables. Nothing here breaks SPEC 12-18. The only gap, 'three branches' with no branches link, is covered against footer.js.
  Evidence: `ui/index.html:11-21`
  Do: None.

## Retracted

Nothing was retracted.

## Deliberation

### Pass 1

- **skeptic** (confidence 0.85) — Re-ran every server claim against the modules instead of trusting my reading. Confirmed by execution: paging (25 lowercase books, page 1 returns 5 items starting at 'dune 20', page 2 empty), case-sensitive search ('Dune' not found by 'dune'), hold-shelf copy counted as available, renew inverted (due in 5 days -> 409, due yesterday -> 200), hold queue newest-first (second hold gets position 1), events sorted latest first, branch day 0 renders 'Monday', reminders return {sent:0} for a loan due in two days, 3-hours-late fine is 25. One claim I got wrong: the ISBN finding said a valid ISBN was rejected; 9780306406157 is accepted. A reference implementation disagrees on 3161 of 20000 random strings, so the bug is real but I corrected the evidence (5020224911581 rejected, 6126253725418 accepted). Nothing to delete; the 'could' rate-limit memory finding is explicitly a hypothesis. DONE for server; NOT DONE overall because the inventory has no UI files.
- **builder** (confidence 0.80) — Every must names file, line and the one-line change. The paging, search, fines, availability, hold and event fixes are single-expression edits (xs). Reminders needs a for-of loop with per-loan try/catch (s). I am adding measured repro numbers to the paging and renew findings so the reviewer can re-run them, and the missing UI inventory is covered by unit-adds below. NOT DONE until the UI units have findings with concrete line-level changes.
- **dreamer** (confidence 0.80) — Through-line so far: the server's defects are all one-token inversions (sort direction, < vs >, ceil vs floor, 0 vs 1 offsets, weights) in code that otherwise reads cleanly, so it looks reviewed but was never run against the SPEC examples; there is no test directory at all. Two gaps no per-file view shows: (1) server/app.js has no static file handling, so README's 'node server/app.js and open http://localhost:8080/' returns 404 JSON and the UI cannot be reached from the documented command, and (2) nothing in the codebase ever creates a session or seeds data. Also the whole ui/ directory was not enumerated in the first survey: html pages, page scripts, modal.js, header/footer and styles.css all need units, since SPEC 12-18 are UI-only requirements.
- **empath** (confidence 0.75) — Ranking by reach x stakes x recoverability: search paging and case-sensitivity hit every visitor on the first screen they use; renew inversion and fines hit every borrower and cost money; hold order is a fairness defect; the reminders count only misleads staff but the unhandled rejection can kill the process and every user with it. Admin-only ISBN and 500-on-bad-JSON are lower reach but still must/should. UI defects (keyboard-inaccessible Place hold, dialog without focus handling, unlabeled search box, silent result count, grey-on-white loans) block screen reader and keyboard users entirely and are must. NOT DONE.

Resolution: 22 add, 3 edit, 15 unit-add (plus 27 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.85) — Mechanically checked all 91 evidence anchors (path exists, line range inside file): 0 bad. Executed the claims I had only read in pass 1: renewing a returned overdue loan returns 200; a JSON body of null makes checkout throw TypeError (-> 500); displayName '   ' is saved as ''; title 123 and numeric isbn both throw TypeError with no status (-> 500). Re-read the 'healthy' server files (config, db, auth, errors, health, members, dates, ids, log, money, strings) and found no spec breach beyond the whitespace display name. I looked for duplicates: f-0044 (no static serving) and the UI findings are distinct root causes; the pager finding f-0031 is low impact but real (Previous before search requests page=0). No deletions: every must finding reproduces. One wording flaw: the events-js finding cites a nonexistent 'f-events sort finding'; Builder fixes it. DONE on the evidence floor.
- **builder** (confidence 0.80) — Updated four findings with executed results instead of 'not executed' hedges (renew-returned, 400-on-bad-JSON now includes the null body case, non-string book fields now lists numeric isbn, events-js now cites f-0008). Each recommendation still names the file, line and a done-criterion. The renew fix and the returned-loan fix touch the same function; both recommendations are compatible. DONE for server; UI recommendations are all concrete one-line markup or handler changes.
- **dreamer** (confidence 0.75) — Through-line: the product is a set of one-token inversions (page*size, ceil, b-a, due > now, forEach(async), weights 3/1) plus UI that was written with the happy path only; each SPEC line in sections 1-7, 19-20 has exactly one bug and each of 12-18 has exactly one failing page, which suggests the code was authored against the spec's wording and never exercised. New ground this pass: nothing in server or ui ever creates a session (no setItem, no insert into sessions), so every member and staff screen can only show its 401 path unless sessions are seeded outside this repo (hypothesis, 0.5); and display names can be saved as blank. No new class of SPEC violation found after re-reading every file.
- **empath** (confidence 0.80) — Re-ranked from files I have now run. Reach x stakes x recoverability: search/paging and static serving block every first-time user (kept must; raised static-serving confidence to 0.9 after grep showed no handler); renew inversion and fines cost borrowers money; the dialog and Place hold span exclude keyboard users from the core flow (must). Raising confidence to 0.95 on the three items now executed (renew returned loan, 500 on bad JSON, non-string book fields). Lowering footer/branch-page confidence to 0.7: SPEC 19 is met by the API once DAY_NAMES is fixed and the UI gap is a missing feature, not a regression. NOT DONE only on the new whitespace-name and session findings, which the Dreamer adds below.

Resolution: 2 add, 4 edit, 5 change.

### Pass 3

- **skeptic** (confidence 0.85) — Re-walked SPEC 1-20 against the code and the open findings and checked what each maps to: 1 -> f-0002; 2 -> f-0001; 3 -> f-0003; 4 healthy (config.loanDays 14, addDays in checkout); 5 -> f-0004/f-0005; 6 -> f-0006 (cap and zero-late are correct); 7 -> f-0007; 8 healthy (all admin, return and hold-next routes carry requireStaff, app.js:24-35); 9 -> f-0011; 10 healthy (61st request gets 429); 11 -> f-0010; 12 -> f-0028; 13 -> f-0029; 14 -> f-0032; 15 -> f-0039; 16 -> f-0040 (computed accent 7.06, ink 15.80, danger 6.54 pass, only --muted 2.17 fails, and only .loan uses it); 17 -> f-0034; 18 -> f-0036; 19 -> f-0009; 20 -> f-0008. Every must reproduces or is a literal markup/CSS fact and no finding is duplicated or unsupported. I looked for something to delete and found nothing wrong. DONE.
- **builder** (confidence 0.80) — Re-read every recommendation as if I had to do it tomorrow: each names a file, line and a done-criterion, and the five that were vague in pass 1 were already rewritten in passes 1-2. The renew fix (loans.js:31) and the returned-loan guard (loans.js:25) touch one function but do not conflict. Nothing left to edit. DONE.
- **dreamer** (confidence 0.80) — Looked for a SPEC item with no finding, a unit with a missing state, and a cross-file pattern not yet named. SPEC is fully mapped (see Skeptic). The cross-file pattern is the through-line already recorded: one-token inversions on the server and happy-path-only UI; every page script that parses a response without checking res.ok (search, account, admin, events, book) shares one root cause, which is already filed per page because each needs its own fix. The two gaps outside SPEC (no static serving, no session creation) are filed. I have no new ground to add; adding more would be noise. DONE.
- **empath** (confidence 0.80) — Reach x stakes x recoverability still holds: ten server musts and the UI musts affect the first screen every visitor sees (search), anyone who borrows (renew, fines), anyone waiting for a hold, and every keyboard or screen reader user. The shoulds are staff-only or recoverable. No finding needs a new score or severity; confidenceFloor is 0 because every must is at 0.85 or higher. DONE.

Resolution: no deltas.

### Pass 4

- **skeptic** (confidence 0.85) — Tried to run the real server end to end to confirm the / 404 and the 500 on bad input. The sandbox forbids binding a local port (listen EPERM 0.0.0.0), so no HTTP run was possible and I did not work around it. What I checked instead: decodeURIComponent('%E0%A4') throws URIError and JSON.parse('{') throws SyntaxError, both with status undefined, which errors.js:7-11 maps to a 500; app.js:81 is the only fallthrough for an unmatched GET and grep finds no static handler in server/. Those two findings (f-0012, f-0044) therefore rest on direct execution of the throwing calls plus a read of app.js, not on a live request; their confidence (0.95 and 0.9) is a judgement about code paths I read twice. Re-read the markup facts (search.html:16, book.html:18, admin.html:17, search.html:19) once more: all literal. No finding is wrong or duplicated. DONE.
- **builder** (confidence 0.80) — Re-checked that each recommendation still matches the file after pass 2's edits and that no two recommendations ask for conflicting changes (books.js:12, loans.js:25/31, holds.js:16, events.js:7, branches.js:4, fines.js:8, availability.js:6, search.js:7, validate.js:23 are all separate lines). Nothing to edit. DONE.
- **dreamer** (confidence 0.80) — Looked once more for ground nobody covered: files with no importer (money.js formatCents and strings.js truncate have no callers, recorded as notes, not defects), SPEC items without a finding (none), UI states per page (empty/error states covered for search, account, admin, events, book). Nothing new. The through-line stands: one-token inversions on the server and happy-path-only handling in the UI, plus two environment gaps (no static serving, no session creation). DONE.
- **empath** (confidence 0.80) — Ranking unchanged: the reach x stakes x recoverability ordering from pass 2 still holds and no finding needs a new score, severity or confidence. The two findings that rest on code reading rather than a live request are the highest-reach ones (static serving, 500 on bad JSON) and their confidence is already 0.9 and 0.95; the weakest open items are the 0.5 session-creation hypothesis and the 0.55 duplicate-reminder hypothesis, both capped at 'could' and labelled as hypotheses. DONE.

Resolution: no deltas.

## Ledger

78 deltas across 4 passes: 51 add, 7 edit, 5 change, 15 unit-add.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 49 add, 3 edit, 15 unit-add | builder, dreamer |
| 2 | 2 add, 4 edit, 5 change | builder, dreamer, empath |
| 3 | no deltas | — |
| 4 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
