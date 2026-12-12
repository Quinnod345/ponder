# Ponder — Greenfield Library server and UI vs SPEC.md

`greenfield-library-server-and-ui-vs-spec-2026-12-12` · lens **code** · status **converged** · 3 passes of a 5-pass budget · generated 2026-12-12T01:45:01.107Z

| | |
|---|---|
| Subject | Greenfield Library server and UI vs SPEC.md |
| Lens | code — unit = file, 6 dimensions |
| Project | `$WS` |
| Passes | 3 run · min 2 · max 5 |
| Coverage | 1.00 — 40 of 40 files graded |
| Findings | 53 total · 50 open · 0 resolved · 0 deferred · 3 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.02 | 0.04 | 0.00 | 0.01 | 0 | 0.00 | 4 | continue (default) | continue |
| 3 | 1.00 | 0.00 | 0.00 | 0.00 | 0.00 | 1 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

None. Every decision followed the engine's advice.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.30 | — | — | Pass 1 will find the obvious SPEC violations per file; likely under-checks UI a11y details and cross-file gaps (no login, no static serving). |
| 2 | 0.05 | 0.04 | 0.01 | Pass 2 should mostly confirm pass 1; expect one small new server robustness finding and one wording correction where I over-claimed. |
| 3 | 0.00 | 0.00 | 0.00 | Pass 3 re-verifies by execution and grep; expect no new findings and no changes. |

## Coverage

40 files enumerated, 40 graded.

## Findings

### server/routes/events.js `u10`
`server/routes/events.js`

- **f-0012** · must · score 1 · confidence 0.95 · effort xs · correctness — Upcoming events are sorted latest first
  SPEC 20 requires soonest to latest. listEvents sorts with b.startsAt.localeCompare(a.startsAt) (events.js:7), which is descending, so the furthest-away event comes first.
  Evidence: `server/routes/events.js:7`
  Do: Sort ascending: a.startsAt.localeCompare(b.startsAt) (ISO strings sort chronologically).

- **f-0013** · could · score 3 · confidence 0.60 · effort xs · boundary-conditions — One member can register for the same event repeatedly and use up capacity
  register counts every registration for the event (events.js:14) and inserts another without checking whether req.user.id already has one (events.js:16). A member can fill an event alone. SPEC does not cover this, so it is a boundary gap rather than a SPEC violation.
  Evidence: `server/routes/events.js:14-16`
  Do: Return 409 'You are already registered.' when a registration with the same eventId and memberId exists.

### server/routes/holds.js `u12`
`server/routes/holds.js`

- **f-0015** · must · score 1 · confidence 0.95 · effort xs · correctness — Hold queue is last-in-first-out
  SPEC 7 says holds are served first come, first served. queueFor sorts by b.createdAt.localeCompare(a.createdAt) (holds.js:16), newest first, so nextHolder returns the most recent requester (holds.js:21) and placeHold reports a position computed from the same order (holds.js:10): the first person to hold sees themselves drop as others join.
  Evidence: `server/routes/holds.js:14-18`, `server/routes/holds.js:10`, `server/routes/holds.js:21`
  Do: Sort ascending: a.createdAt.localeCompare(b.createdAt). Consider an id tie-break for equal timestamps.

- **f-0052** · should · score 2 · confidence 0.65 · effort m · state-and-concurrency — Hold queue never advances: nothing fills a hold or moves a returned copy to the hold shelf
  holds.js reads h.filledAt (holds.js:7,15) but no code ever sets it, and copy state 'hold-shelf' (availability.js:4,6) is never assigned: giveBack always sets the copy to 'shelf' (loans.js:47) and checkout only requires state 'shelf' without consulting the hold queue (loans.js:8-9). Consequences: a returned copy goes straight back on the open shelf so any member can take it ahead of the first holder (SPEC 7 not enforced); a hold stays open forever, so the duplicate check (holds.js:7) blocks that member from ever placing another hold on the same book. Confidence is moderate because SPEC 7 is one sentence and fulfilment could be intended to be manual.
  Evidence: `server/routes/holds.js:7`, `server/routes/holds.js:15`, `server/routes/loans.js:8-9`, `server/routes/loans.js:47`, `server/services/availability.js:6`
  Do: In giveBack, if queueFor(copy.bookId) is non-empty set the copy to 'hold-shelf' and stamp the first hold's filledAt when that holder checks out (or reserve it); make checkout refuse a 'hold-shelf' copy unless the caller is the first holder.

### server/routes/loans.js `u13`
`server/routes/loans.js`

- **f-0016** · must · score 1 · confidence 0.95 · effort xs · correctness — Renew rule is inverted: loans that are not yet due are rejected as 'Overdue'
  SPEC 5: renew once, only before it is due; overdue loans cannot be renewed. renew rejects when due > now (loans.js:31), i.e. exactly when the loan is still current, with the message 'Overdue loans cannot be renewed.' Overdue loans pass the check and are renewed. Net effect: valid renewals are impossible and invalid ones succeed.
  Evidence: `server/routes/loans.js:27`, `server/routes/loans.js:31-33`
  Do: Reject when due <= now (or due < now): `if (due <= now) return 409 'Overdue loans cannot be renewed.'`.

- **f-0017** · should · score 2 · confidence 0.80 · effort xs · state-and-concurrency — Returned loans can still be renewed
  renew only checks ownership and renewal count (loans.js:24-30); it never checks loan.returnedAt, which giveBack sets (loans.js:46). Once the inverted due check is fixed, a member could renew a loan they already returned that has a future due date, extending a closed loan and corrupting its dueAt.
  Evidence: `server/routes/loans.js:24-30`, `server/routes/loans.js:46`
  Do: Return 404/409 when loan.returnedAt is set, as giveBack and myLoans already treat returned loans as closed.

### server/services/availability.js `u15`
`server/services/availability.js`

- **f-0019** · must · score 1 · confidence 0.95 · effort xs · correctness — Copies waiting on the hold shelf are counted as available
  SPEC 3: copies waiting on the hold shelf for someone else are not available. availableCopies counts state 'shelf' OR 'hold-shelf' (availability.js:6), so the book page shows a held copy as available while checkout refuses anything but 'shelf' (loans.js:9).
  Evidence: `server/services/availability.js:6`, `server/routes/loans.js:9`
  Do: Count only c.state === 'shelf'.

### server/services/fines.js `u17`
`server/services/fines.js`

- **f-0021** · must · score 1 · confidence 0.95 · effort xs · correctness — Fine rounds partial days up: a few hours late is charged 25 cents
  SPEC 6: 25 cents per full day late; a few hours late costs nothing. fineFor uses Math.ceil(lateMs / DAY_MS) (fines.js:8), so 1 minute late gives 1 day = 25c, and 25 hours gives 2 days = 50c instead of 25c. The cap and <=0 guard are right.
  Evidence: `server/services/fines.js:7-9`
  Do: Use Math.floor(lateMs / DAY_MS) so only completed days count.

### server/services/notify.js `u18`
`server/services/notify.js`

- **f-0022** · must · score 1 · confidence 0.90 · effort s · correctness — Reminder job always reports sent: 0 and swallows send failures
  SPEC 11: the job reports how many emails it actually sent. sendDueReminders iterates with due.forEach(async ...) (notify.js:16-20); forEach does not await the callbacks, so `return { sent }` (notify.js:21) runs before any increment and reports 0 (the log still shows the emails going out). The async callbacks are also unobserved: a sendEmail rejection or a missing member (member.email on null, notify.js:18) becomes an unhandled promise rejection, which terminates the Node process by default.
  Evidence: `server/services/notify.js:16-21`
  Do: Use a for...of loop with await (or Promise.allSettled) and increment sent only after sendEmail resolves; catch and log per-loan failures; skip loans whose member is missing.

### server/services/search.js `u19`
`server/services/search.js`

- **f-0023** · must · score 1 · confidence 0.95 · effort xs · correctness — Search is case-sensitive on titles and authors
  SPEC 1: case-insensitive match on titles and authors. searchBooks lowercases the query (search.js:5) but compares with book.title.includes(q) and book.author.includes(q) (search.js:7) without lowercasing the fields, so 'Dune' never matches because q becomes 'dune' and the title is 'Dune'. Only all-lowercase titles can match.
  Evidence: `server/services/search.js:5-7`
  Do: Compare book.title.toLowerCase().includes(q) \|\| book.author.toLowerCase().includes(q).

### server/util/validate.js `u25`
`server/util/validate.js`

- **f-0029** · must · score 1 · confidence 0.95 · effort xs · correctness — ISBN-13 check digit uses the weights the wrong way round
  SPEC 9. ISBN-13 weights the first 12 digits 1,3,1,3... starting with 1 on the first digit. The code gives index 0 weight 3 and index 1 weight 1 (i % 2 === 1 ? 1 : 3, validate.js:23), the reverse. Valid ISBNs such as 9780131103627 (correct weights give check digit 7, the code computes 9) are rejected, and some invalid numbers are accepted; staff cannot add real books.
  Evidence: `server/util/validate.js:22-26`
  Do: Use i % 2 === 0 ? 1 : 3.

### ui/account.js `u27`
`ui/account.js`

- **f-0031** · must · score 1 · confidence 0.95 · effort xs · correctness — Overdue loans are not labelled 'Overdue' in words
  SPEC 17. loadLoans only adds the CSS class loan--overdue (account.js:21-22) and the text is the same 'Title, due <date>' for every loan (account.js:23). The only difference is colour (styles.css:68-70), so users who cannot distinguish red from the default, and screen reader users, get no indication.
  Evidence: `ui/account.js:21-23`, `ui/styles.css:68-70`
  Do: Add visible text, e.g. `${title}, overdue since ${date}` or an 'Overdue' badge, in addition to colour.

- **f-0033** · could · score 3 · confidence 0.80 · effort xs · boundary-conditions — No empty state when the member has no loans
  With zero loans, replaceChildren() is called with no nodes (account.js:18-19), leaving an empty list under 'Your loans' with no explanation.
  Evidence: `ui/account.js:18-19`
  Do: Render 'You have no books on loan.' with a link to search when loans is empty.

### ui/admin.html `u28`
`ui/admin.html`

- **f-0034** · must · score 1 · confidence 0.95 · effort xs · correctness — Overdue table has no header cells
  SPEC 18. The header row is `<tr><td>Title</td><td>Member</td><td>Due</td></tr>` using td (admin.html:17), sitting directly in the table rather than a thead. Assistive tech cannot associate data cells with column headings.
  Evidence: `ui/admin.html:16-19`
  Do: Use <thead><tr><th scope="col">Title</th>...</tr></thead> and optionally a <caption>.

### ui/book.html `u30`
`ui/book.html`

- **f-0038** · must · score 1 · confidence 0.95 · effort xs · correctness — 'Place hold' is a <span>, not a control
  SPEC 14. book.html:18 renders `<span class="button" id="place-hold">`; book.js:32 attaches a click handler. A span is not focusable, has no role and no key handling, so keyboard and screen reader users cannot place a hold.
  Evidence: `ui/book.html:18`, `ui/book.js:32`
  Do: Change it to <button type="button" id="place-hold">Place hold</button>.

### ui/modal.js `u37`
`ui/modal.js`

- **f-0046** · must · score 1 · confidence 0.95 · effort s · correctness — Dialog does not manage focus and cannot be closed with Escape
  SPEC 15: dialogs move focus inside on open, keep it there, and close on Escape. openDialog appends the backdrop and returns (modal.js:22-23) with no focus() call, no keydown handler, no focus trap and no restore of the opener's focus. The only way out is the Close button (modal.js:18), so keyboard users keep focus on the page behind a modal (aria-modal=true) and Escape does nothing. Messages are not announced either, since focus never moves into the role=dialog and it is not role=alertdialog.
  Evidence: `ui/modal.js:4-23`
  Do: Save document.activeElement, focus the Close button on open, trap Tab within the dialog, close on Escape and restore focus to the opener on close.

### ui/search.html `u38`
`ui/search.html`

- **f-0047** · must · score 1 · confidence 0.95 · effort xs · correctness — Search input has only a placeholder, no visible label
  SPEC 12. `<input id="q" ... placeholder="Title or author">` (search.html:16) has no <label>; placeholder text disappears on typing and is not a label.
  Evidence: `ui/search.html:15-18`
  Do: Add <label for="q">Title or author</label> before the input.

### ui/search.js `u39`
`ui/search.js`

- **f-0048** · must · score 1 · confidence 0.95 · effort xs · correctness — Result count is not announced to screen readers
  SPEC 13. The count is written into <p id="result-count"> (search.js:15) which has no aria-live/role=status (search.html:19). Screen reader users get no feedback when results change.
  Evidence: `ui/search.js:15`, `ui/search.html:19`
  Do: Make it <p id="result-count" role="status" aria-live="polite"> (the region must exist before the text changes).

- **f-0049** · should · score 2 · confidence 0.90 · effort s · error-handling — UI pages never check res.ok and throw TypeError on any error response (search, loans, staff, events)
  Four scripts destructure the success shape without checking res.ok: search.js:13-17 (data.items.map), account.js:15-19 (loans.map), admin.js:10-13 (overdue.map) and events.js:10-13 (events.map). On 401/403/429/500 the body is {error}, so the property is undefined and .map throws an unhandled TypeError; the page is left blank or stale and nothing tells the user why. A signed-out visitor to Your loans and a non-staff user on the staff page both see an empty page. No script handles a rejected fetch either (network failure).
  Evidence: `ui/search.js:13-17`, `ui/account.js:15-19`, `ui/admin.js:10-13`, `ui/events.js:10-13`
  Do: Add one shared helper (e.g. ui/api.js fetchJson) that throws on !res.ok with data.error and a network-failure message, and have each page render the error in its list area (with 'Sign in to see your loans' for 401 and 'Staff only.' for 403).
  _Revised: p1 edit title, p1 edit detail, p1 edit evidence, p1 edit recommendation_

- **f-0050** · could · score 2 · confidence 0.75 · effort xs · boundary-conditions — Pager buttons are live before any search, and Previous can push page to 0
  prev/next are not disabled in the markup (search.html:22-23), and the click handlers change page unconditionally (search.js:35-42). Clicking Previous on load sets page to 0 (the server clamps to 1 but the UI keeps 0 and then 'next' goes to 1 again), and Next on load pages an empty query. The disabled state is only set inside search() (search.js:26-27).
  Evidence: `ui/search.js:35-42`, `ui/search.html:22-23`, `ui/search.js:26-27`
  Do: Add the disabled attribute to both buttons in the markup and guard `if (page > 1)` in the prev handler.

### ui/styles.css `u40`
`ui/styles.css`

- **f-0051** · must · score 1 · confidence 0.90 · effort xs · correctness — Muted text colour #b0b0b0 on white fails WCAG AA contrast
  SPEC 16 requires at least 4.5:1 for body text. --muted is #b0b0b0 (styles.css:7) on --paper #ffffff, a ratio of about 2.2:1. .loan uses it as the text colour (styles.css:63-66), so every non-overdue loan line on the account page is below AA.
  Evidence: `ui/styles.css:7`, `ui/styles.css:63-66`
  Do: Use a darker grey such as #595959 (7:1) or the --ink colour for .loan.

### server/routes/books.js `u8`
`server/routes/books.js`

- **f-0010** · must · score 1 · confidence 0.95 · effort xs · correctness — Pagination skips the first page: offset uses page*size with 1-based pages
  SPEC 2 says page starts at 1. listBooks clamps page to >=1 (books.js:9) but slices results.slice(page * size, ...) (books.js:12). Page 1 therefore returns items size..2*size-1, the first `size` results are never returned, and a search with <= size results returns an empty page 1 while total says otherwise.
  Evidence: `server/routes/books.js:9`, `server/routes/books.js:12`
  Do: Use (page - 1) * size as the start offset: results.slice((page - 1) * size, page * size).

### server/routes/branches.js `u9`
`server/routes/branches.js`

- **f-0011** · must · score 1 · confidence 0.95 · effort xs · correctness — Branch hours show the wrong weekday: day names start on Monday
  SPEC 19 says stored hours use JavaScript weekday numbers (Sunday is 0). DAY_NAMES starts with 'Monday' (branches.js:4) and is indexed directly with h.day (branches.js:9), so 0 -> Monday, 1 -> Tuesday ... 6 -> Sunday. Every displayed day is off by one.
  Evidence: `server/routes/branches.js:4`, `server/routes/branches.js:9`
  Do: Reorder to ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'].

### server/app.js `u1`
`server/app.js`

- **f-0001** · should · score 1 · confidence 0.90 · effort s · correctness — Server never serves ui/, so the documented URL returns a JSON 404
  README.md:10 says to run `node server/app.js` and open http://localhost:8080/. The route table (app.js:18-36) only has /api/* routes and the fallthrough at app.js:81 returns {error:'Not found.'} for everything else, including GET / and /index.html. No static file handler exists anywhere under server/ (grep for readFile/createReadStream/static finds nothing). The UI pages use relative links and root-relative /api/ fetches, so they need to be served from the same origin.
  Evidence: `server/app.js:18-36`, `server/app.js:81`, `README.md:10`
  Do: Add a GET handler before the 404 that maps / to ui/index.html and serves files under ui/ with the right Content-Type (reject path traversal), or document a separate static host.
  _Revised: p1 change severity_

- **f-0002** · should · score 2 · confidence 0.90 · effort xs · error-handling — Malformed JSON body is reported as a 500 server bug instead of a 400
  readBody calls JSON.parse(text) on client input (app.js:53). A SyntaxError has no .status, so toResponse (errors.js:7-11) logs it as 'unhandled error' with a stack and answers 500 'Something went wrong on our side.' Any client sending bad JSON to any POST/PATCH route triggers this, and the body is parsed before the auth guards run (app.js:73-76), so unauthenticated callers can do it too.
  Evidence: `server/app.js:50-54`, `server/app.js:73`, `server/middleware/errors.js:7-11`
  Do: Wrap JSON.parse in try/catch in readBody and throw an error with status 400 and message 'Request body must be valid JSON.'.

- **f-0003** · could · score 3 · confidence 0.85 · effort xs · boundary-conditions — Malformed percent-encoding in a path param gives 500
  match() calls decodeURIComponent on every :param segment (app.js:44). A request such as GET /api/books/%E0%A4%A throws URIError, which has no status and is turned into a 500 by toResponse. It is a client error and should be 400/404.
  Evidence: `server/app.js:44`, `server/middleware/errors.js:7-11`
  Do: Catch URIError in match() and treat the route as not matching (404) or throw a 400.

- **f-0053** · could · score 3 · confidence 0.70 · effort xs · resource-lifecycle — Request bodies are buffered without a size limit and decoded chunk by chunk
  readBody does `for await (const chunk of req) text += chunk` (app.js:52): there is no maximum size, so any client (the body is read before auth, app.js:73-76) can make the server hold an arbitrarily large string, and the 60 requests/minute limit counts requests, not bytes. Appending Buffers to a string decodes each chunk separately, so a multi-byte UTF-8 character that straddles a chunk boundary becomes U+FFFD in names and titles.
  Evidence: `server/app.js:50-54`, `server/app.js:73`, `server/middleware/rate-limit.js:19`
  Do: Collect chunks in an array, abort with 413 once the total exceeds about 1 MB, and decode once with Buffer.concat(chunks).toString('utf8').

### server/services/catalog-import.js `u16`
`server/services/catalog-import.js`

- **f-0020** · should · score 2 · confidence 0.85 · effort xs · boundary-conditions — addBook throws TypeError (500) on null or non-string fields
  requireFields treats null and numbers as present (validate.js:9). addBook then calls body.title.trim(), body.author.trim() (catalog-import.js:14-15) and body.isbn.replace(...) (catalog-import.js:16). {"title":null,...} or a numeric isbn (isValidIsbn13 does String(raw), so it can pass validation) raises TypeError, which has no status and surfaces as a 500 with a logged stack.
  Evidence: `server/services/catalog-import.js:7-16`, `server/util/validate.js:9`
  Do: Check typeof === 'string' for title, author, isbn (400 otherwise) before trimming; normalise isbn with String().

### ui/book.js `u31`
`ui/book.js`

- **f-0039** · should · score 2 · confidence 0.80 · effort s · error-handling — Book page mislabels failures and cannot recover from them
  Any non-OK response, including 429/500, shows 'Book not found' (book.js:11-13), and a network failure leaves fetch rejecting with no handler (book.js:10). Place hold on 401 just shows the server's 'Sign in first.' in a dialog (book.js:29) with no way forward, and a rejected fetch in placeHold (book.js:23) is also unhandled.
  Evidence: `ui/book.js:10-13`, `ui/book.js:22-30`
  Do: Only say 'not found' for 404; show a retryable error otherwise; add a sign-in link to the 401 message; wrap both fetches in try/catch.
  _Revised: p2 edit detail, p2 edit recommendation_

### ui/components/footer.js `u32`
`ui/components/footer.js`

- **f-0040** · should · score 2 · confidence 0.80 · effort m · correctness — Footer points to branch pages that do not exist
  The footer says 'Opening hours and branches are on each branch page' (footer.js:6), but ui/ has no branch page and no script calls /api/branches, so branch hours (SPEC 19) are never displayed anywhere. The footer is also only mounted by index.html (index.html:22-28); other pages have no footer container.
  Evidence: `ui/components/footer.js:6`, `ui/index.html:22-28`
  Do: Add a branches page that lists /api/branches with weekday names and link it from the nav and footer, or remove the sentence.

### server/middleware/auth.js `u4`
`server/middleware/auth.js`

- **f-0006** · should · score 2 · confidence 0.60 · effort m · correctness — Nothing can create a session, so no member or staff request can authenticate
  loadUser reads x-session and looks it up in the 'sessions' table (auth.js:5-7), but no route inserts into 'sessions', there is no login/seed code, and the UI only ever reads localStorage 'session' (book.js:25, account.js:7, admin.js:7, events.js:25) and never writes it (grep for setItem finds nothing). Every guarded route therefore returns 401. If sessions are provisioned by an external system that is not documented in README.md or SPEC.md. This is a gap rather than a SPEC violation, so confidence is moderate.
  Evidence: `server/middleware/auth.js:4-9`, `ui/book.js:25`, `ui/account.js:7`, `ui/admin.js:7`, `ui/events.js:25`
  Do: Add a sign-in route that issues a session id into the sessions table plus a sign-in page that stores it, or document how sessions are provisioned and add seed data.

### server/routes/members.js `u14`
`server/routes/members.js`

- **f-0018** · could · score 2 · confidence 0.80 · effort xs · boundary-conditions — Whitespace-only display name is accepted and saved as an empty string
  requireFields only rejects undefined and '' (validate.js:9), so '   ' passes (members.js:16) and is then trimmed to '' and stored (members.js:17). The member ends up with a blank name and the UI reports 'Saved.'
  Evidence: `server/routes/members.js:16-17`, `server/util/validate.js:9`
  Do: Trim first, then reject empty (400 'Display name cannot be blank.').

### ui/admin.js `u29`
`ui/admin.js`

- **f-0037** · could · score 3 · confidence 0.70 · effort s · maintainability — Overdue table shows the opaque member id
  The Member column prints loan.memberId (admin.js:15), an internal id like me_1a2b3c, because /api/admin/overdue returns raw loan records (admin.js:13 on the server). Staff cannot tell who to contact.
  Evidence: `ui/admin.js:15`, `server/routes/admin.js:10-14`
  Do: Have the endpoint join the member's displayName/email and render that.

- **f-0036** · could · score 3 · confidence 0.60 · effort xs · correctness — Due dates use the browser's time zone here but UTC on the loans page
  admin.js:15 formats with toLocaleDateString() (local zone) while account.js:11 forces timeZone: 'UTC'. For a due instant late in the UTC day, staff and the member can see different calendar dates for the same loan.
  Evidence: `ui/admin.js:15`, `ui/account.js:11`
  Do: Use one shared date formatter for due dates in both pages.

### ui/components/header.js `u33`
`ui/components/header.js`

- **f-0041** · could · score 3 · confidence 0.70 · effort xs · correctness — Home link gets no aria-current at '/', and the staff page is not in the nav
  aria-current is set with location.pathname.endsWith(href) (header.js:23); at '/' (what the server should serve) 'index.html' does not match so Home is never marked. LINKS (header.js:2-7) omits admin.html, so staff must know the URL.
  Evidence: `ui/components/header.js:2-7`, `ui/components/header.js:23`
  Do: Normalise '/' to 'index.html' before comparing; show a Staff link for staff users.

### ui/events.js `u35`
`ui/events.js`

- **f-0044** · could · score 3 · confidence 0.80 · effort xs · boundary-conditions — No empty state when there are no upcoming events
  Zero events renders an empty list under 'What's on' (events.js:12-33).
  Evidence: `ui/events.js:12-13`
  Do: Render 'No upcoming events. Check back soon.' when the list is empty.

### server/middleware/rate-limit.js `u6`
`server/middleware/rate-limit.js`

- **f-0008** · could · score 3 · confidence 0.70 · effort xs · resource-lifecycle — Rate limiter map grows without bound
  clients is a module-level Map keyed by IP and entries are only reset when the same IP returns (rate-limit.js:9-17); nothing ever deletes stale entries, so memory grows with every distinct address ever seen. The 60 requests/minute limit itself (SPEC 10) is enforced: count above 60 within the window returns 429 (rate-limit.js:19).
  Evidence: `server/middleware/rate-limit.js:5`, `server/middleware/rate-limit.js:9-17`
  Do: Sweep entries older than WINDOW_MS on a timer (unref'd) or when the map exceeds a size threshold.

### server/routes/health.js `u11`
`server/routes/health.js`

- **f-0014** · note · score 4 · confidence 0.90 · effort xs · correctness — Health endpoint is fine
  Returns ok and uptime; no inputs, no state.
  Evidence: `server/routes/health.js:4-6`
  Do: None.

### server/config.js `u2`
`server/config.js`

- **f-0004** · note · score 4 · confidence 0.90 · effort xs · correctness — Config values match SPEC
  loanDays 14, maxRenewals 1, fine 25c/day, cap 1000c ($10.00), reminders 2 days before, 60 requests/min, page size 20 default and 50 max all agree with SPEC items 2, 4, 5, 6, 10, 11. The defects are in the code that consumes them, not here.
  Evidence: `server/config.js:2-12`
  Do: None.

### server/util/dates.js `u20`
`server/util/dates.js`

- **f-0024** · note · score 4 · confidence 0.80 · effort xs · correctness — Date helpers are correct
  UTC-only day arithmetic is documented and consistent with how dueAt is stored (ISO instants). addDays by fixed 24h is fine in UTC.
  Evidence: `server/util/dates.js:2-15`
  Do: None.

### server/util/ids.js `u21`
`server/util/ids.js`

- **f-0025** · note · score 4 · confidence 0.80 · effort xs · correctness — Id generator is fine
  Prefix plus 12 hex chars from randomUUID; collision risk is negligible for an in-memory store.
  Evidence: `server/util/ids.js:4-6`
  Do: None.

### server/util/log.js `u22`
`server/util/log.js`

- **f-0026** · note · score 4 · confidence 0.80 · effort xs · correctness — Logger is fine
  Structured JSON lines, level threshold, errors to stderr. An unknown LOG_LEVEL gives indexOf -1 so everything is logged, which is a safe failure.
  Evidence: `server/util/log.js:2-16`
  Do: None.

### server/util/money.js `u23`
`server/util/money.js`

- **f-0027** · note · score 3 · confidence 0.70 · effort xs · maintainability — formatCents is unused
  Nothing in server/ or ui/ imports formatCents (grep). Fines are returned as raw cents and the UI never shows them, so money formatting is dead code today.
  Evidence: `server/util/money.js:5-7`
  Do: Remove it, or use it where a fine is shown to the member.
  _Revised: p1 change severity_

### server/util/strings.js `u24`
`server/util/strings.js`

- **f-0028** · note · score 3 · confidence 0.70 · effort xs · maintainability — truncate is unused
  slugify is used by catalog-import.js:17, but truncate (strings.js:11-14) has no caller anywhere in server/ or ui/.
  Evidence: `server/util/strings.js:11-14`
  Do: Delete truncate or add the caller that needs it.
  _Revised: p1 change severity_

### ui/account.html `u26`
`ui/account.html`

- **f-0030** · note · score 4 · confidence 0.80 · effort xs · correctness — Account page markup is sound
  The profile input has a visible <label for> (account.html:18-19), headings are ordered, and the loans list is a ul. Problems on this page are in account.js and styles.css.
  Evidence: `ui/account.html:14-21`
  Do: None.

### server/db.js `u3`
`server/db.js`

- **f-0005** · note · score 4 · confidence 0.80 · effort xs · maintainability — In-memory store is small and consistent
  table/insert/get/update/all/where are thin and have no hidden state beyond the Map. Id prefix name.slice(0,2) cannot collide because rows are keyed per table. Nothing seeds the store, which matters elsewhere (see auth.js finding) but is not a defect of db.js itself.
  Evidence: `server/db.js:5-35`
  Do: None.

### ui/events.html `u34`
`ui/events.html`

- **f-0042** · note · score 4 · confidence 0.80 · effort xs · correctness — Events page markup is sound
  h1 plus a list, script is a module. Content is rendered by events.js.
  Evidence: `ui/events.html:13-17`
  Do: None.

### ui/index.html `u36`
`ui/index.html`

- **f-0045** · note · score 4 · confidence 0.80 · effort xs · correctness — Home page is simple and accessible
  Skip link, lang attribute, one h1, nav and footer are present; links are real anchors.
  Evidence: `ui/index.html:11-28`
  Do: None.

### server/middleware/errors.js `u5`
`server/middleware/errors.js`

- **f-0007** · note · score 4 · confidence 0.85 · effort xs · error-handling — Error mapping hides internals correctly
  Errors with status below 500 return their own message, and everything else logs details and returns a generic 500 (errors.js:7-11). That is the right shape; the problems are callers that fail to set a status (app.js:53, app.js:44, catalog-import.js:14-16).
  Evidence: `server/middleware/errors.js:6-12`
  Do: None.

### server/routes/admin.js `u7`
`server/routes/admin.js`

- **f-0009** · note · score 4 · confidence 0.85 · effort xs · correctness — Admin handlers are correct and guarded
  All three admin routes are registered with requireStaff in app.js:33-35, satisfying SPEC 8, and the handlers delegate. The reminder count problem lives in notify.js, and ISBN validation in validate.js.
  Evidence: `server/routes/admin.js:6-18`, `server/app.js:33-35`
  Do: None.

## Retracted

Retraction is a state, not an erasure — a later pass can reverse any of these.

- `f-0032` (u27) — Loans page throws on any non-OK response · retracted in pass 1 by the skeptic: Duplicate: same missing res.ok check as f-0049, now carried by f-0049's evidence (account.js:15-19).
- `f-0035` (u29) — Staff page throws for signed-out or non-staff users · retracted in pass 1 by the skeptic: Duplicate: same missing res.ok check as f-0049, now carried by f-0049's evidence (admin.js:10-13).
- `f-0043` (u35) — Events page has no handling for failed loads · retracted in pass 1 by the skeptic: Duplicate: same missing res.ok check as f-0049, now carried by f-0049's evidence (events.js:10-13).

## Deliberation

### Pass 1

- **skeptic** (confidence 0.85) — Re-ran the four bugs I could execute (ISBN 9780131103627 -> false, fine for 1h late -> 25, search 'Dune' -> 0 hits, reminders -> {sent:0}); all hold, so f-0029/f-0021/f-0023/f-0022 stay. Read the remaining SPEC violations against the code again: books.js:12 page*size, loans.js:31 due>now, holds.js:16 descending sort, events.js:7 descending sort, branches.js:4 Monday-first names, availability.js:6 hold-shelf counted - each is a one-token reading error, none depends on data I did not see. Contrast #b0b0b0/#fff computes to ~2.17:1, so f-0051 holds. Weak spots: f-0001 (static serving) breaks README.md:10 not SPEC.md, so it is not a must; f-0027/f-0028 (unused helpers) are neither SPEC nor crash; f-0032, f-0035, f-0043, f-0049 are the same 'no res.ok check' defect in four files and f-0033/f-0044 the same missing empty state in two - restatements, so collapse into one each and say which absorbed which.
- **builder** (confidence 0.80) — Every kept finding names file:line and a one-line fix (e.g. (page-1)*size, i%2===0?1:3, Math.floor, for-of with await). The merged res.ok finding needs all four call sites in evidence and a single recommendation (a shared fetchJson helper that throws on !res.ok and renders data.error), otherwise the merge loses the actionable detail the four echoes carried. f-0033 must list both account.js:18 and events.js:12 and say the copy for each. ISBN example in f-0029 was corrected after I found 9780306406157 passes under both weightings.
- **dreamer** (confidence 0.75) — Read the set across files rather than per file: the hold lifecycle is missing entirely. grep shows h.filledAt is read in holds.js:7,15 but never written anywhere, and copy state 'hold-shelf' is read in availability.js:6 but never assigned - giveBack (loans.js:47) always sets 'shelf' and checkout (loans.js:8-9) never consults the queue. So even after fixing the sort order for SPEC 7 nothing serves the queue: a member who once placed a hold can never place another on that book, and another borrower can take the returned copy ahead of the queue. That is new ground, added as a finding on holds.js. Second pattern: 4 of 5 UI scripts assume the happy-path JSON shape (the res.ok finding) - that is one missing fetch helper, not four bugs.
- **empath** (confidence 0.80) — Ranking by reach x stakes x recoverability. Search (page skip, case-sensitivity) hit every visitor on the main task and the user cannot recover - stays must. Dialog focus (f-0046) reaches every action on every page for keyboard and screen reader users - must. Renew inversion blocks a member from keeping a book they need - must. ISBN affects only staff but blocks the only way to add stock - must. Static serving (f-0001) is reach 100% for anyone following README, but the SPEC is silent and a developer sees it in seconds and fixes it in minutes (recoverable) - lower to should. f-0006 (no way to obtain a session) is also outside SPEC and may be provisioned externally; keep should at 0.6. Unused helpers cost nobody anything - note, not could.

Resolution: 1 add, 1 edit, 3 change, 3 delete (plus 51 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.85) — Re-opened every must finding's cited lines and each still holds: books.js:12 slice(page*size), loans.js:31 due>now, holds.js:16 b-vs-a sort, events.js:7 b-vs-a sort, branches.js:4 DAY_NAMES[0]='Monday', availability.js:6 includes 'hold-shelf', fines.js:8 Math.ceil, search.js:7 un-lowercased fields, validate.js:23 weights swapped, notify.js:16 forEach(async), modal.js has no focus()/keydown, search.html:16 no label, search.html:19 no aria-live, book.html:18 span, admin.html:17 td header, account.js:21-23 colour only, styles.css:7 #b0b0b0. One over-claim found: f-0039 says the availability line is not refreshed after a hold, but placing a hold does not change shelf counts (loans/holds never touch copy state), so that sentence is wrong and must go. f-0006 and f-0001 are outside SPEC.md and stay should. No other deletes: f-0013 (duplicate registration) and f-0008 (rate-limit map) are could and labelled as not SPEC.
- **builder** (confidence 0.80) — Edit f-0039 so its detail and recommendation only claim what the code shows: non-OK is mislabelled 'Book not found' (book.js:11-13), fetch rejection unhandled (book.js:10), and 401 on hold gives a dead-end dialog (book.js:29). Note that pass 1's deliberation text said f-0033 and f-0044 would be merged; that was dropped on purpose because events.js (u35) would then have no live finding - f-0033 stays about account.js:18 and f-0044 about events.js:12, and both stay actionable as written. New finding needs the concrete fix: collect chunks as Buffers and Buffer.concat once, cap at e.g. 1 MB, reject with a 413.
- **dreamer** (confidence 0.75) — Walked SPEC items 1-20 as a checklist against the findings: 1 f-0023, 2 f-0010, 3 f-0019, 4 ok (loanDays 14), 5 f-0016, 6 f-0021, 7 f-0015 plus f-0052, 8 ok (all admin routes use requireStaff), 9 f-0029, 10 ok (rate-limit.js:19), 11 f-0022, 12 f-0047, 13 f-0048, 14 f-0038 plus f-0046, 15 f-0046, 16 f-0051, 17 f-0031, 18 f-0034, 19 f-0011 plus f-0040 (UI never shows it), 20 f-0012. Every SPEC item is either covered or confirmed satisfied. Looking for what the set cannot see: readBody (app.js:50-54) concatenates Buffer chunks into a string and has no size limit, so a large body is buffered whole and a multi-byte character split across chunks is corrupted; that is a separate robustness gap not yet in the set, added as a could on app.js.
- **empath** (confidence 0.80) — Re-ranked against reach x stakes x recoverability: the new body-size finding is a could (reach: only a hostile or buggy client, stakes: process memory, recoverability: restart) and the corrected f-0039 stays should (every visitor of a book page hitting a 429/500 is told the book does not exist). No severity needs to move: the 17 must findings are all SPEC items reached by ordinary use (search, renew, loans page, dialogs) or blocking staff work (ISBN, table headers, reminder count). Confidence floor: all open musts are at >=0.9 confidence.

Resolution: 1 add, 1 edit.

### Pass 3

- **skeptic** (confidence 0.90) — Executed the server modules directly (verify-pass3.mjs): page 1 of 3 results at size 2 returns only ['t2'] (f-0010 holds); renew of a loan due in 5 days -> 409, of one overdue 5 days -> 200 (f-0016 holds); the first-placed hold comes out LAST in queueFor (f-0015); events come back ['late','soon'] (f-0012); branch day 0 comes back 'Monday' (f-0011); a lone hold-shelf copy gives available 1 (f-0019). Earlier in the session ISBN 9780131103627 -> false (f-0029), 1h late fine -> 25 (f-0021), 'Dune' search -> 0 (f-0023), reminders -> {sent:0} (f-0022). Grep over ui/ finds no aria-live/role=status (f-0048), no .focus()/keydown/Escape (f-0046), no <th (f-0034), no label for q (f-0047), res.ok only on action handlers and never on the four GET loaders (f-0049), renderFooter imported only by index.html (f-0040). Nothing to retract; no finding rests on an unopened file.
- **builder** (confidence 0.85) — Re-read each recommendation for a concrete where/what/done: every one names the file and the change (e.g. (page-1)*size, due <= now, ascending sort, Math.floor, lowercase both sides, Buffer.concat with a cap, <button> instead of <span>, <th scope=col>, aria-live region, focus + Escape + restore in openDialog). The merged f-0049 lists four call sites and one helper. No edit needed this pass.
- **dreamer** (confidence 0.80) — Re-walked SPEC 1-20 against the ledger a second time and found no uncovered requirement; considered and rejected as new findings: duplicate reminder emails on repeated runs (SPEC silent on idempotency), rate-limit keyed by socket address behind a proxy (no proxy in the stack), 'Sent 1 reminders' plural (cosmetic, depends on the f-0022 fix), numeric keypad for ISBN (hyphens are accepted server-side but cannot be typed on a numeric keypad; speculative). None clears the bar of a defect I would defend, so no add this pass.
- **empath** (confidence 0.85) — Re-checked the ranking: 17 open must findings are SPEC breaks on main paths (search, renew, fines, holds, availability, events, branches, ISBN, reminders, dialogs, labels, live region, button, table headers, Overdue wording, contrast); should/could items are robustness and README gaps. All open musts have confidence 0.9 or higher, now with execution evidence for the server ones. No severity or score change is warranted.

Resolution: no deltas.

## Ledger

61 deltas across 3 passes: 53 add, 2 edit, 3 change, 3 delete.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 52 add, 1 edit, 3 change, 3 delete | builder, dreamer, empath, skeptic |
| 2 | 1 add, 1 edit | dreamer, skeptic |
| 3 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
