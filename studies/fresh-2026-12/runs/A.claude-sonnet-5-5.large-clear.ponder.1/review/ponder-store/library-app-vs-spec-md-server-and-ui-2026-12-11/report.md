# Ponder — library app vs SPEC.md (server and UI)

`library-app-vs-spec-md-server-and-ui-2026-12-11` · lens **code** · status **converged** · 3 passes of a 5-pass budget · generated 2026-12-11T19:06:41.256Z

| | |
|---|---|
| Subject | library app vs SPEC.md (server and UI) |
| Lens | code — unit = file, 6 dimensions |
| Project | `$WS` |
| Passes | 3 run · min 2 · max 5 |
| Coverage | 1.00 — 40 of 40 files graded |
| Findings | 44 total · 44 open · 0 resolved · 0 deferred · 0 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.00 | 0.05 | 0.00 | 0.00 | 0 | 0.00 | 4 | continue (default) | continue |
| 3 | 1.00 | 0.00 | 0.00 | 0.00 | 0.00 | 1 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

None. Every decision followed the engine's advice.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.30 | — | — | Pass 1 finds the SPEC breaches in search/loans/holds/fines/events/branches/notify/ISBN and the missing a11y items in the UI; likely under-checks error paths and unauthenticated UI crashes. |
| 2 | 0.05 | 0.05 | 0.00 | Pass 2 only re-ranks the sessions/seed finding and sharpens its recommendation; the other findings hold on re-reading. |
| 3 | 0.00 | 0.00 | 0.00 | Pass 3 re-reads the UI against SPEC 12-18 and the server against SPEC 1-11 and 19-20 and finds nothing new. |

## Coverage

40 files enumerated, 40 graded.

## Findings

### server/app.js `u1`
`server/app.js`

- **f-0011** · must · score 1 · confidence 0.90 · effort s · correctness — Server serves no static files, so the documented UI URL returns 404
  README.md says to run node server/app.js and open http://localhost:8080/. The route table contains only /api/* entries and there is no file-serving code; every other path falls to the 404 JSON at line 81. The UI pages (which fetch relative /api URLs) cannot be opened from this server at all.
  Evidence: `server/app.js:18-36`, `server/app.js:81`, `README.md:8-10`
  Do: Add a GET fallback that serves files from ui/ (with path-traversal guard and content types), or document a separate static host.

- **f-0012** · should · score 2 · confidence 0.90 · effort xs · error-handling — Malformed JSON bodies and bad percent-encoding return 500 instead of 400
  readBody calls JSON.parse with no status on the error, and match calls decodeURIComponent which throws URIError. Neither error has .status, so toResponse reports them as 500 'Something went wrong on our side.' and logs them as bugs. The body is also parsed before guards run, so unauthenticated clients can trigger it on guarded routes.
  Evidence: `server/app.js:44`, `server/app.js:50-54`, `server/app.js:73`, `server/middleware/errors.js:7-11`
  Do: Wrap JSON.parse and decodeURIComponent and throw an error with status 400.

### server/routes/events.js `u10`
`server/routes/events.js`

- **f-0007** · must · score 1 · confidence 0.97 · effort xs · correctness — Upcoming events are sorted latest first
  SPEC 20: upcoming events are ordered soonest to latest. listEvents sorts with b.startsAt.localeCompare(a.startsAt), i.e. descending, and the UI renders the array in the order received.
  Evidence: `server/routes/events.js:5-7`, `ui/events.js:12-13`
  Do: Sort a.startsAt.localeCompare(b.startsAt) ascending.

### server/routes/holds.js `u12`
`server/routes/holds.js`

- **f-0006** · must · score 1 · confidence 0.95 · effort xs · correctness — Hold queue is last-come first-served
  SPEC 7: holds are first come, first served. queueFor sorts createdAt descending (b before a), so the newest hold is first. nextHolder returns that newest hold and placeHold reports position as its index in the same list, so the first member to ask is told they are last.
  Evidence: `server/routes/holds.js:14-17`, `server/routes/holds.js:10`, `server/routes/holds.js:21`
  Do: Sort ascending: a.createdAt.localeCompare(b.createdAt).

### server/routes/loans.js `u13`
`server/routes/loans.js`

- **f-0004** · must · score 1 · confidence 0.97 · effort xs · correctness — Renewal condition is inverted: only overdue loans can be renewed
  SPEC 5: a loan can be renewed once, only before it is due, and overdue loans cannot be renewed. renew rejects when due > now (not yet due) with the message 'Overdue loans cannot be renewed.', so every on-time loan is refused and every overdue loan is renewed (and its due date is extended from the old due date).
  Evidence: `server/routes/loans.js:31-33`
  Do: Reject when due <= now (overdue); allow when due > now.

### server/services/availability.js `u15`
`server/services/availability.js`

- **f-0003** · must · score 1 · confidence 0.95 · effort xs · correctness — Copies on the hold shelf are counted as available
  SPEC 3: copies waiting on the hold shelf for someone else are not available. availableCopies counts state 'hold-shelf' together with 'shelf', so the book page shows copies as available that a borrower cannot take (checkout also rejects anything not 'shelf').
  Evidence: `server/services/availability.js:4-6`, `server/routes/loans.js:9`
  Do: Count only c.state === 'shelf'.

### server/services/fines.js `u17`
`server/services/fines.js`

- **f-0005** · must · score 1 · confidence 0.97 · effort xs · boundary-conditions — Fine rounds partial days up, so a book a few hours late is fined
  SPEC 6: 25 cents per full day late, and a few hours late costs nothing. fineFor uses Math.ceil on lateMs / DAY_MS, so 1 ms to 24 h late costs 25 cents and every later partial day is charged as a full day.
  Evidence: `server/services/fines.js:6-9`
  Do: Use Math.floor(lateMs / DAY_MS); keep the $10.00 cap.

### server/services/notify.js `u18`
`server/services/notify.js`

- **f-0009** · must · score 1 · confidence 0.95 · effort xs · state-and-concurrency — Reminder job reports sent=0 and can fail silently: forEach(async) is not awaited
  SPEC 11: the reminder job reports how many emails it actually sent. sendDueReminders iterates with due.forEach(async ...) and returns { sent } immediately, before any callback has incremented the counter, so the response is always sent: 0 on the first await. A rejection inside a callback (for example a loan whose member is missing, member.email on null) is an unhandled promise rejection that can terminate the process on modern Node, and is never counted.
  Evidence: `server/services/notify.js:15-21`
  Do: Use a for...of loop with await, count only after sendEmail resolves, and catch/skip per-loan failures.

### server/services/search.js `u19`
`server/services/search.js`

- **f-0002** · must · score 1 · confidence 0.97 · effort xs · correctness — Search is case-sensitive on the book side: only the query is lowercased
  SPEC 1 requires case-insensitive matching of titles and authors. searchBooks lowercases the query but compares it with book.title.includes(q) and book.author.includes(q) using the stored casing, so 'dune' never matches 'Dune' and any query containing a capital never matches anything.
  Evidence: `server/services/search.js:5`, `server/services/search.js:7`
  Do: Compare book.title.toLowerCase().includes(q) \|\| book.author.toLowerCase().includes(q).

### server/util/validate.js `u25`
`server/util/validate.js`

- **f-0010** · must · score 1 · confidence 0.93 · effort xs · correctness — ISBN-13 check uses the weights the wrong way round
  SPEC 9: ISBNs are checked with the ISBN-13 check digit. The weights must be 1,3,1,3... starting at the first digit. The loop gives index 0 weight 3 (i % 2 === 1 ? 1 : 3), the reverse of the comment on line 17. Worked by hand (not executed): 9780140449136 has correct-weight sum 104, so check digit 6 and it is valid; the code's weights give sum 96, so it computes 4 and rejects this valid ISBN. The two weightings differ by 2*(evenSum - oddSum), so they only agree when that is a multiple of 10 (for example 9780306406157 happens to pass); in general valid ISBNs are rejected and some invalid ones accepted.
  Evidence: `server/util/validate.js:17-26`
  Do: Use weight i % 2 === 0 ? 1 : 3.

### ui/account.js `u27`
`ui/account.js`

- **f-0033** · must · score 1 · confidence 0.97 · effort xs · correctness — Overdue loans are marked by colour only
  SPEC 17: overdue loans say 'Overdue' in words. account.js sets class loan--overdue (red text) and the visible text is just 'title, due date'; no 'Overdue' word and no aria text is added. Colour-blind and screen reader users cannot tell.
  Evidence: `ui/account.js:21-23`, `ui/styles.css:68-70`
  Do: Append visible text such as ' - Overdue' when overdue.

- **f-0034** · should · score 2 · confidence 0.90 · effort s · error-handling — Unauthenticated or failed responses crash the page script
  loadLoans does const { loans } = await res.json() without checking res.ok. A 401 ('Sign in first.') or 429 returns { error }, so loans is undefined and loans.map throws an unhandled rejection; the user sees an empty page with no message. The same pattern is in admin.js (overdue) for 401/403 and in search.js (data.items on a 429) .
  Evidence: `ui/account.js:15-19`, `ui/admin.js:10-13`, `ui/search.js:13-17`
  Do: Check res.ok and show a message in the page (for example 'Sign in to see your loans') instead of mapping the error body.

### ui/admin.html `u28`
`ui/admin.html`

- **f-0035** · must · score 1 · confidence 0.97 · effort xs · correctness — Overdue table has no header cells
  SPEC 18: data tables use header cells. The header row is <tr><td>Title</td><td>Member</td><td>Due</td></tr> directly under <table>, using td rather than th, with no thead, scope or caption.
  Evidence: `ui/admin.html:16-19`
  Do: Use <thead><tr><th scope="col">Title</th><th scope="col">Member</th><th scope="col">Due</th></tr></thead>.

### ui/book.html `u30`
`ui/book.html`

- **f-0029** · must · score 1 · confidence 0.97 · effort xs · correctness — Place hold is a span, not a button: no keyboard access
  SPEC 14: every action works with the keyboard alone. #place-hold is <span class="button">, which is not focusable, has no role and does not activate on Enter or Space; book.js only listens for click. Keyboard and screen reader users cannot place a hold.
  Evidence: `ui/book.html:18`, `ui/book.js:32`
  Do: Use <button type="button" id="place-hold">Place hold</button>.

### ui/modal.js `u37`
`ui/modal.js`

- **f-0030** · must · score 1 · confidence 0.97 · effort s · correctness — Dialog does not move focus, trap it, close on Escape or restore focus
  SPEC 15: dialogs move focus inside on open, keep it there, close on Escape. openDialog appends the dialog and never calls focus(), has no keydown handler (no Escape), no focus trap or inert background, and removes the backdrop on Close without returning focus. Focus stays on the control behind the backdrop, so a keyboard user can keep tabbing the page under the modal. It also has the generic name 'Message' and stacks a second dialog if opened twice.
  Evidence: `ui/modal.js:4-23`
  Do: Use <dialog>.showModal() (traps focus, handles Escape) or add focus-in, Tab trap, Escape handler and focus return to the opener.

### ui/search.html `u38`
`ui/search.html`

- **f-0027** · must · score 1 · confidence 0.95 · effort xs · correctness — Search box has no visible label
  SPEC 12: every form control has a visible label. The search input has only a placeholder ('Title or author'); there is no <label>, aria-label or aria-labelledby. The placeholder disappears on typing and is not a visible persistent label.
  Evidence: `ui/search.html:15-18`
  Do: Add <label for="q">Title or author</label> before the input.

- **f-0028** · must · score 1 · confidence 0.95 · effort xs · error-handling — Result count is not announced to screen readers
  SPEC 13: when results change, the new count is announced. The count is written into a plain <p id="result-count"> by search.js with no role="status" or aria-live, so assistive technology says nothing when it changes.
  Evidence: `ui/search.html:19`, `ui/search.js:15`
  Do: Make it <p id="result-count" role="status"> (or aria-live="polite").

### server/middleware/auth.js `u4`
`server/middleware/auth.js`

- **f-0013** · must · score 2 · confidence 0.80 · effort m · correctness — No code path creates a session, and nothing seeds data, so members and staff cannot sign in
  loadUser looks up x-session in the 'sessions' collection, but no route inserts a session and there is no login endpoint; the UI reads localStorage 'session' but nothing ever sets it. The store is in-memory and never seeded with books, copies, members or staff. Every member and staff route is therefore unreachable (always 401), so SPEC 8 and the loan/hold flows cannot be exercised.
  Evidence: `server/middleware/auth.js:4-9`, `server/app.js:18-36`, `ui/book.js:25`
  Do: In server/app.js add a sign-in route that inserts a 'sessions' row keyed by token and returns it; in ui/ store it with localStorage.setItem('session', token); seed books, copies, members and one staff member in server/db.js or a seed module.
  _Revised: p2 change severity, p2 edit recommendation_

### ui/styles.css `u40`
`ui/styles.css`

- **f-0031** · must · score 1 · confidence 0.95 · effort xs · correctness — Loan text colour #b0b0b0 on white is about 2.2:1, below AA
  SPEC 16: body text meets 4.5:1. --muted is #b0b0b0 on --paper #ffffff, a contrast ratio of about 2.17:1, and .loan applies it to the loan text on the account page, which is essential content.
  Evidence: `ui/styles.css:7`, `ui/styles.css:63-66`
  Do: Use a muted colour of at least 4.5:1 on white (for example #595959) or drop the colour for loans.

- **f-0032** · could · score 2 · confidence 0.85 · effort xs · maintainability — Disabled buttons look identical to enabled ones
  The shared button rule gives every button the accent background and pointer cursor with no :disabled style. The search pager disables Previous/Next but nothing visibly changes, so users cannot tell they are inert.
  Evidence: `ui/styles.css:51-61`, `ui/search.js:26-27`
  Do: Add button:disabled { background: #6b6b6b; cursor: not-allowed; } at 4.5:1 or better.

### server/routes/books.js `u8`
`server/routes/books.js`

- **f-0001** · must · score 1 · confidence 0.97 · effort xs · correctness — Paging skips the first page: offset uses page*size instead of (page-1)*size
  SPEC 2 says page starts at 1. listBooks slices results from page * size, so page=1 (the default and what the UI sends) returns items 20-39 and the first page of results is never reachable. A search with 20 or fewer hits returns an empty list on page 1 while total says otherwise.
  Evidence: `server/routes/books.js:9`, `server/routes/books.js:12`
  Do: Use results.slice((page - 1) * size, page * size).

### server/routes/branches.js `u9`
`server/routes/branches.js`

- **f-0008** · must · score 1 · confidence 0.97 · effort xs · correctness — Weekday names are offset: array starts on Monday, stored days start on Sunday=0
  SPEC 19: stored hours use JavaScript weekday numbers, Sunday = 0, and must display the matching name. DAY_NAMES begins with 'Monday', so day 0 (Sunday) displays as Monday, 1 as Tuesday, ... and 6 (Saturday) as Sunday.
  Evidence: `server/routes/branches.js:4`, `server/routes/branches.js:9`
  Do: Start DAY_NAMES at 'Sunday'.

### server/services/catalog-import.js `u16`
`server/services/catalog-import.js`

- **f-0015** · should · score 2 · confidence 0.85 · effort xs · boundary-conditions — Non-string title, author or isbn crash addBook with a 500
  requireFields only checks presence. addBook then calls body.title.trim(), body.author.trim() and body.isbn.replace(...). A JSON number or object for any of these throws TypeError (no status), which is returned as a 500 instead of a 400. isValidIsbn13 itself coerces with String(), so a numeric ISBN passes validation and then crashes.
  Evidence: `server/services/catalog-import.js:7-17`, `server/util/validate.js:19`
  Do: Reject non-string fields with a 400 before trimming.

### server/routes/members.js `u14`
`server/routes/members.js`

- **f-0016** · could · score 3 · confidence 0.85 · effort xs · boundary-conditions — Whitespace-only display name is accepted and stored as empty
  requireFields rejects only undefined and ''. updateMe then trims, so '   ' passes validation and sets displayName to an empty string.
  Evidence: `server/routes/members.js:16-17`, `server/util/validate.js:9`
  Do: Trim before validating and reject an empty result with 400.

### ui/admin.js `u29`
`ui/admin.js`

- **f-0036** · could · score 3 · confidence 0.60 · effort s · maintainability — Overdue report shows raw member ids and a locale-dependent date
  Staff see loan.memberId (e.g. me_1a2b...) rather than a name, and the date is rendered with toLocaleDateString() in the browser zone while account.js renders due dates in UTC, so the same due date can differ between pages. After adding a book or sending reminders nothing refreshes.
  Evidence: `ui/admin.js:15`, `ui/account.js:11`
  Do: Return member display name from the report and format dates the same way on both pages.

### ui/book.js `u31`
`ui/book.js`

- **f-0037** · could · score 2 · confidence 0.80 · effort xs · error-handling — Every book load failure says 'Book not found' and leaves Place hold usable
  book.js treats any non-OK response (404, 429, 500) as 'Book not found', leaves author and availability empty, and does not hide or disable the Place hold control, which will then POST bookId for a missing book. A missing id query param fetches /api/books/null.
  Evidence: `ui/book.js:7-14`, `ui/book.html:18`
  Do: Distinguish 404 from other failures, show a retry message, and disable the hold action when no book loaded.

### ui/components/footer.js `u32`
`ui/components/footer.js`

- **f-0040** · could · score 2 · confidence 0.80 · effort m · correctness — Footer points to branch pages that do not exist
  The footer says opening hours and branches are on each branch page, but the UI has no branch page and no screen anywhere calls /api/branches, so the weekday names required by SPEC 19 are never displayed to a user.
  Evidence: `ui/components/footer.js:6`, `ui/index.html:15-20`
  Do: Add a branches page that lists hours from /api/branches, or remove the sentence.

### ui/components/header.js `u33`
`ui/components/header.js`

- **f-0041** · could · score 3 · confidence 0.70 · effort xs · maintainability — Staff page is not linked from navigation and aria-current misses the home route
  admin.html has no link in the header or index, so it is reachable only by typing the URL. Separately aria-current is set with location.pathname.endsWith(href), so when the site is served at '/' the Home link is not marked current.
  Evidence: `ui/components/header.js:2-7`, `ui/components/header.js:23`
  Do: Add a Staff link (shown to staff) and treat '/' as index.html.

### ui/events.js `u35`
`ui/events.js`

- **f-0038** · could · score 2 · confidence 0.80 · effort xs · boundary-conditions — Events page has no empty or error state
  With zero upcoming events the list is empty with no message, and a failed fetch throws on destructuring { events } from an error body, so the page is blank.
  Evidence: `ui/events.js:10-13`, `ui/events.html:15`
  Do: Show 'No upcoming events' and a load-failure message.

### ui/search.js `u39`
`ui/search.js`

- **f-0039** · could · score 2 · confidence 0.80 · effort xs · boundary-conditions — Pager buttons are live before the first search and can walk page below 1
  Previous and Next are enabled in the markup and only disabled after a search. Clicking Previous on first load sets page to 0 and requests page 0; Next first sets page 2 for an empty query. A disabled button that had focus also drops keyboard focus to the body after each search, and responses from overlapping requests can land out of order.
  Evidence: `ui/search.html:22-23`, `ui/search.js:35-42`, `ui/search.js:26-27`
  Do: Render both buttons disabled initially, guard page >= 1, and keep focus on the results heading after paging.

### server/middleware/rate-limit.js `u6`
`server/middleware/rate-limit.js`

- **f-0014** · could · score 3 · confidence 0.60 · effort s · boundary-conditions — Rate limit is a fixed window and never evicts clients
  SPEC 10: at most 60 requests per minute per client. The fixed window resets after 60 s, so a client can send 60 requests at the end of one window and 60 at the start of the next (120 within a few seconds). The clients Map keyed by IP is never pruned, so memory grows with every distinct address.
  Evidence: `server/middleware/rate-limit.js:5-22`
  Do: Use a sliding window or token bucket and delete idle entries.

### server/routes/health.js `u11`
`server/routes/health.js`

- **f-0021** · note · score 5 · confidence 0.90 · effort xs · correctness — Health route is trivially correct
  Returns ok and uptime seconds; no inputs.
  Evidence: `server/routes/health.js:4-6`
  Do: No change.

### server/config.js `u2`
`server/config.js`

- **f-0018** · note · score 4 · confidence 0.90 · effort xs · correctness — Config constants match SPEC
  loanDays 14 (SPEC 4), maxRenewals 1 (5), finePerDayCents 25 and fineCapCents 1000 (6), reminderDaysBefore 2 (11), requestsPerMinute 60 (10), page size 20 default and 50 max (2) all agree with SPEC.md.
  Evidence: `server/config.js:3-11`
  Do: No change.

### server/util/dates.js `u20`
`server/util/dates.js`

- **f-0022** · note · score 4 · confidence 0.85 · effort xs · correctness — Date helpers are consistent about UTC
  startOfDayUTC and addDays work on instants and UTC fields, which is what the reminder job needs. No defect.
  Evidence: `server/util/dates.js:5-15`
  Do: No change.

### server/util/ids.js `u21`
`server/util/ids.js`

- **f-0023** · note · score 4 · confidence 0.85 · effort xs · correctness — Id generator fine
  Prefix plus 12 hex chars from randomUUID; collisions are not a practical concern for this store.
  Evidence: `server/util/ids.js:4-6`
  Do: No change.

### server/util/log.js `u22`
`server/util/log.js`

- **f-0024** · note · score 4 · confidence 0.85 · effort xs · maintainability — Logger fine
  Level threshold, JSON lines, errors to stderr. No defect.
  Evidence: `server/util/log.js:5-9`
  Do: No change.

### server/util/money.js `u23`
`server/util/money.js`

- **f-0025** · note · score 4 · confidence 0.85 · effort xs · correctness — Money formatter fine
  Integer cents divided by 100 only for display, as the comment states. Not currently used by any route.
  Evidence: `server/util/money.js:5-7`
  Do: No change.

### server/util/strings.js `u24`
`server/util/strings.js`

- **f-0026** · note · score 4 · confidence 0.80 · effort xs · boundary-conditions — String helpers fine
  slugify strips combining marks and non-alphanumerics; truncate handles max <= 1. No defect.
  Evidence: `server/util/strings.js:2-14`
  Do: No change.

### ui/account.html `u26`
`ui/account.html`

- **f-0042** · note · score 4 · confidence 0.80 · effort xs · correctness — Profile form is labelled and works
  The display name input has a visible <label for>, a heading, and a submit button, so it satisfies SPEC 12. The page does not prefill the current name.
  Evidence: `ui/account.html:16-21`
  Do: Optionally prefill from /api/me.

### server/db.js `u3`
`server/db.js`

- **f-0019** · note · score 4 · confidence 0.80 · effort xs · maintainability — In-memory store is simple and consistent
  table/insert/get/update/all/where are small and correct for their use. Id prefixes from the first two letters of each collection do not collide. No defect found.
  Evidence: `server/db.js:7-35`
  Do: No change.

### ui/events.html `u34`
`ui/events.html`

- **f-0043** · note · score 4 · confidence 0.80 · effort xs · correctness — Events markup is sound
  h1, a list populated by script with an h2 per event; no defect beyond the missing empty state in events.js.
  Evidence: `ui/events.html:13-16`
  Do: No change.

### ui/index.html `u36`
`ui/index.html`

- **f-0044** · note · score 4 · confidence 0.80 · effort xs · correctness — Home page is simple and navigable
  Skip link, landmark main, one h1, three real links. Nothing breaks SPEC.
  Evidence: `ui/index.html:11-21`
  Do: No change.

### server/middleware/errors.js `u5`
`server/middleware/errors.js`

- **f-0020** · note · score 4 · confidence 0.85 · effort xs · error-handling — Error mapper hides internals from clients as intended
  Errors with status below 500 pass their message through; everything else is logged with stack and returned as a generic 500. Works as documented. The only issue is upstream: errors that should be 4xx lack a status (see app.js finding).
  Evidence: `server/middleware/errors.js:6-12`
  Do: No change here.

### server/routes/admin.js `u7`
`server/routes/admin.js`

- **f-0017** · note · score 4 · confidence 0.90 · effort xs · correctness — Admin routes are all staff-guarded
  Checked against SPEC 8: createBook, overdueReport and runReminders are registered with requireStaff in the route table, which returns 401 when unauthenticated and 403 for non-staff. The handlers rely on that guard.
  Evidence: `server/app.js:33-35`, `server/middleware/auth.js:16-20`
  Do: No change. Keep the guard in the table for any future admin route.

## Retracted

Nothing was retracted.

## Deliberation

### Pass 1

- **skeptic** (confidence 0.85) — Re-opened each must against the source. books.js:12 slices from page*size. search.js:7 lowercases only the query. availability.js:6 counts hold-shelf. loans.js:31 rejects when due > now (the not-yet-due case). fines.js:8 uses ceil. holds.js:16 and events.js:7 sort descending. branches.js:4 starts at Monday. notify.js:16 is forEach(async) so sent is returned before any increment. All hold. Weak spots: the rate-limit burst claim is inference (kept as could, 0.6); the admin.js date and member-id finding is minor (could, 0.6). No finding retracted.
- **builder** (confidence 0.75) — Every must names file:line and a one-line fix. The ISBN detail was corrected before grading to a hand-checked example (9780140449136: correct sum 104 gives check 6, code sum 96 gives 4). The contrast finding quotes the measured ratio (2.17:1). No further edits needed.
- **dreamer** (confidence 0.70) — Read as a set: the server defects are small inverted or off-by-one operators (two sort directions, ceil, > vs <, array start, slice offset, ISBN weights), which suggests no test covers any SPEC rule. The UI defects map one-to-one onto SPEC items 12-18. Systemic gap: the app cannot be exercised end to end, because the server serves no UI and nothing creates sessions or seed data.
- **empath** (confidence 0.75) — Ranking by reach x stakes x recoverability: search paging and case sensitivity hit every visitor, so they stay must. Renewal, fines and hold order touch member money and queue position. The ISBN check blocks staff from adding many valid books. Keyboard-only users cannot place holds and cannot escape dialogs. The sessions and static-serving gaps block everyone, so they should be ranked above should.

Resolution: no deltas (plus 44 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.85) — Re-read the SPEC clause for every must against its cited lines and each still holds: search.js:7, books.js:12, availability.js:6, loans.js:31, fines.js:8, holds.js:16, events.js:7, branches.js:4, notify.js:16, validate.js:23, ui/search.html:16, ui/search.html:19, ui/book.html:18, ui/modal.js:4-23, ui/styles.css:7 and :65, ui/account.js:21-23, ui/admin.html:17. The static-serving claim was re-checked by grep: no readFile, createReadStream or static handler exists in server/. The sessions claim was re-checked the same way: the only reference to 'sessions' is the lookup at auth.js:6. Nothing retracted.
- **builder** (confidence 0.80) — Each finding already names file, line and the concrete change. Only f-0013 was vague about where to put the sign-in route and seed data, so it gets a sharper recommendation.
- **dreamer** (confidence 0.70) — Looked again for ground pass 1 missed: every SPEC item 1-20 maps to at least one finding or to a verified-correct file (config.js values, requireStaff on all admin routes, member publicView). Item 19's display half is covered by the footer finding. No new unit or finding to add.
- **empath** (confidence 0.80) — The missing sessions and seed data block every member and staff action, so f-0013 moves from should to must on reach and stakes. Remaining rankings stand: the paging, search and hold-order bugs hit every visitor or member; the UI accessibility clauses exclude keyboard, screen reader and low-vision users.

Resolution: 1 edit, 1 change.

### Pass 3

- **skeptic** (confidence 0.90) — Searched ui/ for input, select, textarea, label, aria-live, role=status, th, focus(, Escape, keydown, table, dialog, :disabled. Result: the only unlabelled control is #q in search.html:16 (account and admin inputs all have label for=); no aria-live or role=status anywhere; the only table (admin.html:16) has no th; no focus(), Escape or keydown handling anywhere (modal.js); no :disabled rule in styles.css. Every UI finding stands exactly as written and none overclaims.
- **builder** (confidence 0.80) — Re-checked that each recommendation is an actionable one-line change at the cited location (for example label for=q, role=status on #result-count, th scope=col, button element for #place-hold, dialog showModal). Nothing to edit.
- **dreamer** (confidence 0.80) — Diffed SPEC items 1-20 against findings once more: 1 (f search.js), 2 (books.js), 3 (availability.js), 5 (loans.js), 6 (fines.js), 7 (holds.js), 9 (validate.js), 11 (notify.js), 12-18 (search.html, book.html, modal.js, styles.css, account.js, admin.html), 19 (branches.js), 20 (events.js). Items 4, 8 and 10 were checked and match (config.js, requireStaff on admin routes, 60 per minute limit with the burst caveat). No gap and no new ground.
- **empath** (confidence 0.80) — Ranking re-read by reach x stakes x recoverability; no change. Must findings all have confidence >= 0.8, so the confidence floor holds.

Resolution: no deltas.

## Ledger

46 deltas across 3 passes: 44 add, 1 edit, 1 change.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 44 add | — |
| 2 | 1 edit, 1 change | builder, empath |
| 3 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
