# Ponder — greenfield library server and UI against SPEC

`library-review` · lens **library-review** · status **converged** · 4 passes of a 4-pass budget · generated 2026-12-12T02:12:59.207Z

| | |
|---|---|
| Subject | greenfield library server and UI against SPEC |
| Lens | library-review — unit = file, 8 dimensions |
| Project | `$WS` |
| Passes | 4 run · min 2 · max 4 |
| Coverage | 1.00 — 40 of 40 files graded |
| Findings | 57 total · 57 open · 0 resolved · 0 deferred · 0 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.05 | 0.05 | 0.00 | 0.10 | 0 | 0.00 | 4 | continue (default) | continue |
| 3 | 1.00 | 0.00 | 0.00 | 0.00 | 0.02 | 1 | 0.00 | 4 | continue (default) | continue |
| 4 | 1.00 | 0.00 | 0.00 | 0.00 | 0.00 | 2 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

None. Every decision followed the engine's advice.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.80 | — | — | Pass 1 will find several SPEC violations in loans/fines/holds/search server code and missing a11y labels, focus and live-region handling in the UI dialogs and search. |
| 2 | 0.15 | 0.05 | 0.10 | Pass 2 re-checks the new hold-shelf and add-book findings and finds at most one or two new gaps (event registration has no duplicate or past-event guard); the must findings hold. |
| 3 | 0.02 | 0.00 | 0.02 | Pass 3 re-verifies the pass 1-2 findings against the code and finds nothing new; expect a quiet pass with no deltas. |
| 4 | 0.00 | 0.00 | 0.00 | Pass 4 re-checks the findings a last time and finds no change; a second quiet pass should confirm convergence. |

## Coverage

40 files enumerated, 40 graded.

## Findings

### Server entry and router `server.app`
`server/app.js`

- **f-0015** · must · score 2 · confidence 0.90 · effort s · correctness — README says the UI is served at localhost:8080, but the server serves only /api
  The router has no static file handler. Any path that is not an API route gets the JSON 404 'Not found.' (app.js:81), so GET / does not return the site. The README instruction does not work as written.
  Evidence: `server/app.js:81`, `README.md:10`
  Do: Serve ui/ as static files from the same server, or correct the README to say the UI needs a separate static server.
  _Revised: p1 change severity_

- **f-0014** · should · score 2 · confidence 0.90 · effort s · error-handling — Malformed JSON, bad percent-encoding and non-object bodies return 500 instead of 400
  readBody's JSON.parse throws a SyntaxError with no status, so toResponse logs 'unhandled error' and returns 500. decodeURIComponent in match throws URIError for a bad %-sequence in a path id. A body of JSON null reaches req.body.copyId in loans.js:8 and req.body.bookId in holds.js:5 and throws a TypeError. These are reading-based findings: local listen is blocked in this sandbox, so the HTTP path was not run end to end.
  Evidence: `server/app.js:53`, `server/app.js:44`, `server/routes/loans.js:8`, `server/routes/holds.js:5`, `server/middleware/errors.js:10-11`
  Do: Give parse and decode failures status 400, and reject bodies that are not objects before the handler reads them.

- **f-0016** · could · score 3 · confidence 0.70 · effort s · resource-lifecycle — Request bodies are buffered without a size limit
  readBody appends every chunk to a string before parsing. The per-IP limit caps the number of requests but not the size of each, so one large POST is held in memory in full.
  Evidence: `server/app.js:50-54`
  Do: Stop reading after a fixed byte cap and return 413.

### Book list and detail `server.routes.books`
`server/routes/books.js`

- **f-0001** · must · score 1 · confidence 0.95 · effort xs · correctness — Page 1 skips the first page of results (SPEC 2)
  page is 1-based, but the slice offset is page * size, so page 1 starts at item size+1. Reproduced: 3 matching books, page=1 size=2 returns only the third book.
  Evidence: `server/routes/books.js:12`
  Do: Use an offset of (page - 1) * size.

### Branch hours `server.routes.branches`
`server/routes/branches.js`

- **f-0006** · must · score 1 · confidence 0.97 · effort xs · correctness — Branch hours map day 0 to Monday instead of Sunday (SPEC 19)
  DAY_NAMES starts at Monday, but SPEC 19 stores JavaScript weekday numbers with Sunday = 0. Reproduced: stored day 0 displays as 'Monday' and stored day 6 displays as 'Sunday'.
  Evidence: `server/routes/branches.js:4`, `server/routes/branches.js:9`
  Do: Start DAY_NAMES at 'Sunday' so the array index matches Date.getDay().

### Events and registration `server.routes.events`
`server/routes/events.js`

- **f-0005** · must · score 1 · confidence 0.97 · effort xs · correctness — Upcoming events are listed latest first (SPEC 20)
  The sort compares b to a, so the latest start is first. Reproduced: events starting 2030-01-01 and 2030-06-01 come back as ['Later', 'Soon'].
  Evidence: `server/routes/events.js:7`
  Do: Sort ascending: a.startsAt.localeCompare(b.startsAt).

- **f-0055** · should · score 2 · confidence 0.90 · effort s · correctness — Registration lets one member take several seats and register for events that have already started
  register counts existing seats against capacity but never checks whether this member is already registered (events.js:14-16), and never checks startsAt against now. Reproduced: one member registering twice at capacity 3 gets 201 both times and takes two seats, and registering for an event that started in 2020 returns 201.
  Evidence: `server/routes/events.js:11-17`
  Do: Refuse with 409 when the member already has a registration for the event, and refuse with 409 when startsAt is not in the future.

### Holds `server.routes.holds`
`server/routes/holds.js`

- **f-0004** · must · score 1 · confidence 0.95 · effort xs · correctness — Holds are served last-in first-out, not first come first served (SPEC 7)
  queueFor sorts createdAt descending, so the newest hold is first. Reproduced: the holder who asked later gets position 1 and the earliest holder gets position 2. nextHolder (lines 21-22) returns the same newest hold.
  Evidence: `server/routes/holds.js:16`, `server/routes/holds.js:10`, `server/routes/holds.js:21-22`
  Do: Sort ascending by createdAt so the earliest hold is first. Position and nextHolder then follow.

### Loans, renewals, returns `server.routes.loans`
`server/routes/loans.js`

- **f-0002** · must · score 1 · confidence 0.97 · effort xs · correctness — Renewal rule is inverted: loans not yet due are refused and overdue loans are renewed (SPEC 5)
  The test is due > now, and it returns 409 'Overdue loans cannot be renewed.' Reproduced: a loan due in 5 days returns 409; a loan due 3 days ago renews with 200.
  Evidence: `server/routes/loans.js:31-33`
  Do: Refuse when due <= now (overdue) and allow when due > now.

- **f-0003** · should · score 2 · confidence 0.90 · effort xs · correctness — Returned loans can still be renewed
  renew checks membership, the renewal count and the due date, but never loan.returnedAt. Reproduced: a loan returned with a due date 3 days in the past renews with 200 and its dueAt moves forward by 14 days.
  Evidence: `server/routes/loans.js:24-25`, `server/routes/loans.js:34-38`
  Do: Return 409 when loan.returnedAt is set, before the renewal count and due checks.

- **f-0053** · should · score 2 · confidence 0.60 · effort m · correctness — Checkout ignores waiting holds, and no route moves returned copies to a hold shelf
  checkout accepts any copy in state 'shelf' (loans.js:8-9), and giveBack returns the copy to 'shelf' (loans.js:47). No code sets 'hold-shelf' or fills a hold, and nextHolder (holds.js:20-23) has no consumer. A walk-in can take the copy a waiting hold is for. SPEC 7 orders holds but does not say how they are filled, so this is a gap, not a proven violation.
  Evidence: `server/routes/loans.js:7-21`, `server/routes/loans.js:41-49`, `server/routes/holds.js:20-23`
  Do: Define the hold-shelf transition: on return, if a hold is waiting, move the copy to 'hold-shelf' reserved for that hold, and have checkout honour the reservation.

### Copy availability counts `server.services.availability`
`server/services/availability.js`

- **f-0008** · must · score 1 · confidence 0.85 · effort s · correctness — Copies on the hold shelf count as available (SPEC 3)
  availableCopies counts state 'hold-shelf' as available. SPEC 3 excludes copies waiting for someone else. Reproduced: one hold-shelf copy and one shelf copy give 2 available. Copies do not record which hold they are reserved for, so the fix needs that link, which the store lacks.
  Evidence: `server/services/availability.js:6`
  Do: Count only state 'shelf'. Recording the reserved hold on each hold-shelf copy would allow the reserved member to see it.

### Late fines `server.services.fines`
`server/services/fines.js`

- **f-0009** · must · score 1 · confidence 0.95 · effort xs · correctness — Part days are charged as full days (SPEC 6)
  Math.ceil rounds any late time up to a full day. SPEC 6 charges for each full day late and says a few hours late costs nothing. Reproduced: 2 hours late gives 25 cents, and 1 day 1 hour late gives 50 cents (should be 25).
  Evidence: `server/services/fines.js:8`
  Do: Use Math.floor(lateMs / DAY_MS).

### Due-date reminders `server.services.notify`
`server/services/notify.js`

- **f-0011** · must · score 1 · confidence 0.97 · effort s · correctness — Reminder job always reports sent: 0 (SPEC 11)
  forEach(async ...) does not wait for the callbacks, so 'return { sent }' runs before any sent += 1. Reproduced: the email is logged but the job returns {"sent":0}. A rejection inside a callback (for example, a missing member) also escapes as an unhandled promise rejection rather than being counted.
  Evidence: `server/services/notify.js:16-21`
  Do: Use for...of with await, count only sends that succeed, and handle or report failures per email.

- **f-0057** · could · score 3 · confidence 0.60 · effort xs · correctness — Reminder job writes member email addresses into the log
  sendEmail passes the recipient address to log.info on every reminder (notify.js:9), so anyone who can read the logs sees member addresses.
  Evidence: `server/services/notify.js:7-10`
  Do: Log the member id, or a masked address, instead of the full address.

### Book search `server.services.search`
`server/services/search.js`

- **f-0007** · must · score 1 · confidence 0.97 · effort xs · correctness — Title and author matching is case-sensitive (SPEC 1)
  Only the query is lowercased (line 5). The stored title and author are compared as typed. Reproduced: a search for 'dune' finds nothing for the book 'Dune', and 'frank' finds nothing for author 'Frank Herbert'.
  Evidence: `server/services/search.js:5`, `server/services/search.js:7`
  Do: Lowercase book.title and book.author before includes(), or store lowercased search keys.

### Validation helpers `server.util.validate`
`server/util/validate.js`

- **f-0010** · must · score 1 · confidence 0.97 · effort xs · correctness — ISBN-13 check uses reversed weights, so valid ISBNs are rejected and invalid ones accepted (SPEC 9)
  The comment on line 17 says weights alternate 1, 3, starting with 1, but line 23 gives index 0 weight 3. Reproduced against the standard check on 200,000 check digits: they disagree 31,996 times, and the code accepts 15,998 invalid ISBNs. 9780134685991 is valid by the standard and is rejected.
  Evidence: `server/util/validate.js:17`, `server/util/validate.js:23`
  Do: Weight even indices 1 and odd indices 3: sum += digit * (i % 2 === 0 ? 1 : 3).

### Your loans page script `ui.account-js`
`ui/account.js`

- **f-0031** · must · score 1 · confidence 0.95 · effort xs · accessibility — Overdue loans are marked by colour only (SPEC 17)
  The overdue state adds a class that only changes colour. The text is '<title>, due <date>' with no word 'Overdue'. A screen reader user, or anyone with a colour-vision deficiency, cannot tell an overdue loan.
  Evidence: `ui/account.js:21-23`, `ui/styles.css:68-70`
  Do: Add the word 'Overdue' to the text, for example 'Overdue: <title>, due <date>'.

- **f-0032** · should · score 2 · confidence 0.90 · effort xs · ux-states — Failed loans load leaves the list blank with no message
  The response is destructured without checking res.ok. A 401 for a signed-out user gives loans undefined, so loans.map throws and the list stays empty with no explanation.
  Evidence: `ui/account.js:15-18`
  Do: Check res.ok and show a message, for example 'Sign in to see your loans.'

- **f-0033** · should · score 2 · confidence 0.85 · effort s · accessibility — Focus is lost after a renewal
  After a renew, loadLoans replaces the whole list, which removes the focused button. Focus falls back to the body, so a keyboard user must tab from the top of the page again.
  Evidence: `ui/account.js:27-32`, `ui/account.js:18`
  Do: After loadLoans re-renders, focus the renew button for the same loan id, or the list heading if that loan has gone.
  _Revised: p1 edit recommendation_

- **f-0034** · could · score 3 · confidence 0.70 · effort s · ux-states — Renew button is offered for every loan, including ones that cannot be renewed
  The button is always rendered, with no disabled state, renewal count or due-date hint. A user who has already renewed, or whose loan is not yet due, gets an error dialog after the click.
  Evidence: `ui/account.js:24-26`
  Do: Show the renewal count and disable or hide renew when the server would refuse it.

### Staff page markup `ui.admin-html`
`ui/admin.html`

- **f-0035** · must · score 1 · confidence 0.95 · effort xs · accessibility — Overdue table has no header cells (SPEC 18)
  The header row is built from td elements, so the table has no th cells and screen readers do not announce column headers.
  Evidence: `ui/admin.html:16-19`
  Do: Put the header row in a thead and use th for Title, Member and Due.

### Book page markup `ui.book-html`
`ui/book.html`

- **f-0039** · must · score 1 · confidence 0.95 · effort xs · accessibility — Place hold is a span, so keyboard users cannot reach or activate it (SPEC 14)
  The control is <span class="button">, which is not focusable and has no role. It is styled as a button but only a mouse click runs it.
  Evidence: `ui/book.html:18`, `ui/book.js:32`
  Do: Use <button type="button" id="place-hold">Place hold</button>.

### Message dialog `ui.modal`
`ui/modal.js`

- **f-0047** · must · score 1 · confidence 0.95 · effort s · accessibility — Dialog does not move focus, trap focus, close on Escape, or restore focus (SPEC 15)
  openDialog appends a backdrop and dialog but never moves focus into the dialog, never handles keydown, and never returns focus to the trigger on close. Focus stays on the page behind the backdrop, and Escape does nothing. Each call also stacks another dialog on the page.
  Evidence: `ui/modal.js:4-23`
  Do: Focus the Close button on open, trap Tab inside the dialog, close on Escape, and restore focus to the trigger on close. Reuse one dialog.

### Search page markup `ui.search-html`
`ui/search.html`

- **f-0048** · must · score 1 · confidence 0.95 · effort xs · accessibility — Search input has no visible label, only a placeholder (SPEC 12)
  The input has a placeholder and no label element. Placeholder text disappears when typing and is not a label for screen readers.
  Evidence: `ui/search.html:16`
  Do: Add a visible <label for="q">Search books</label>.

### Search page script `ui.search-js`
`ui/search.js`

- **f-0049** · must · score 1 · confidence 0.90 · effort xs · accessibility — Result count is not announced to screen reader users (SPEC 13)
  The count is written into a plain paragraph with no aria-live region, so screen reader users do not hear the new count.
  Evidence: `ui/search.js:15`, `ui/search.html:19`
  Do: Add aria-live="polite" to #result-count.

- **f-0050** · should · score 2 · confidence 0.90 · effort xs · error-handling — A failed search shows 'undefined books found' and keeps the old results
  The response is not checked. On a 429 or 500, data.total is undefined, so the count reads 'undefined books found', and data.items.map throws, so the list is not updated. A rate-limited user sees a broken message.
  Evidence: `ui/search.js:13-17`
  Do: Check res.ok and show the server's error message in #result-count.

- **f-0051** · could · score 3 · confidence 0.70 · effort s · state-and-concurrency — Overlapping searches can show stale results
  Each search sends a request without cancelling the earlier one, and whichever response arrives last wins. A slow earlier response can overwrite the newer query's results.
  Evidence: `ui/search.js:11-28`, `ui/search.js:30-42`
  Do: Ignore responses that are not from the latest request, or abort the previous one.

### Stylesheet `ui.styles-css`
`ui/styles.css`

- **f-0052** · must · score 1 · confidence 0.95 · effort xs · accessibility — Muted loan text fails WCAG AA contrast (SPEC 16)
  --muted is #b0b0b0 on a #ffffff background, a contrast ratio of about 2.2:1. The .loan rule uses it for loan text, which is body text and needs 4.5:1.
  Evidence: `ui/styles.css:7`, `ui/styles.css:63-66`
  Do: Use a grey with at least 4.5:1 on white, such as #6b6b6b (about 5.3:1).

### Session loading and role guards `server.middleware.auth`
`server/middleware/auth.js`

- **f-0017** · should · score 2 · confidence 0.80 · effort m · correctness — Nothing creates members, sessions, copies, branches or events, so member and staff routes cannot be reached on a fresh start
  A grep finds insert() called only for books, loans, holds and registrations. Nothing writes sessions, members, copies, branches or events, there is no seed data and no sign-in route. The UI reads localStorage 'session' (book.js:25) but nothing sets it. So requireMember and requireStaff always return 401, and the loan, hold and staff paths cannot be exercised, which leaves SPEC 8 untestable.
  Evidence: `server/middleware/auth.js:6-7`, `server/db.js:12`, `ui/book.js:25`, `server/routes/branches.js:6`, `server/routes/events.js:5`
  Do: Add seed data for development and a sign-in route (or a documented dev seed), and state in the README how to obtain a session.

- **f-0056** · could · score 3 · confidence 0.50 · effort s · correctness — Session tokens carry only 48 random bits
  A session id comes from newId, which keeps 12 hex characters of a random UUID (ids.js:5), so there are about 2^48 possible tokens. loadUser uses the x-session header value directly as the record id (auth.js:5-7). The per-IP limit slows online guessing, but across many addresses the space is small for a bearer credential.
  Evidence: `server/util/ids.js:5`, `server/middleware/auth.js:5-7`
  Do: Generate session tokens from 128 bits of randomness, separate from the record id, for example crypto.randomBytes(16) encoded as hex.

### Per-IP request limiter `server.middleware.rate-limit`
`server/middleware/rate-limit.js`

- **f-0012** · should · score 2 · confidence 0.80 · effort s · correctness — Fixed-window limiter lets 120 requests through within about a second (SPEC 10)
  The window restarts at the first request after 60 seconds, so 60 requests at t=59.0s followed by 60 at t=60.001s are all allowed. Reproduced: 120 allowed within about 1 second, which breaks 'at most 60 per minute' for any rolling minute.
  Evidence: `server/middleware/rate-limit.js:14-19`
  Do: Use a sliding window or token bucket keyed by IP.

- **f-0018** · could · score 3 · confidence 0.70 · effort s · resource-lifecycle — Per-IP entries are never removed
  clients gains one entry for every distinct IP and nothing deletes expired entries, so memory grows for the life of the process.
  Evidence: `server/middleware/rate-limit.js:5`, `server/middleware/rate-limit.js:9-12`
  Do: Prune entries whose window has expired, on a timer or every N calls.

### Add a book `server.services.catalog-import`
`server/services/catalog-import.js`

- **f-0013** · should · score 2 · confidence 0.95 · effort xs · error-handling — Non-string title, author or ISBN crashes add-book with a 500
  requireFields only checks presence. A numeric ISBN passes isValidIsbn13 (it calls String()), then body.isbn.replace throws. A numeric title throws at body.title.trim. Reproduced: TypeError 'body.isbn.replace is not a function' and 'body.title.trim is not a function'. Both reach the generic 500 in errors.js.
  Evidence: `server/services/catalog-import.js:14-16`, `server/util/validate.js:9`, `server/middleware/errors.js:10-11`
  Do: Require typeof string for title, author and isbn, and return 400 otherwise.

### Staff page script `ui.admin-js`
`ui/admin.js`

- **f-0036** · should · score 2 · confidence 0.90 · effort xs · ux-states — Failed overdue load leaves the table empty with no message
  The response is destructured without checking res.ok. A 401 or 403 gives overdue undefined, so the map throws and the table stays empty.
  Evidence: `ui/admin.js:10-12`
  Do: Check res.ok and show the server's error message.

- **f-0037** · should · score 2 · confidence 0.85 · effort s · state-and-concurrency — Send-reminders button can be clicked again while the request is pending, sending duplicate emails
  The button is not disabled during the request, and the server keeps no record of reminders already sent, so a double click sends two sets of reminders.
  Evidence: `ui/admin.js:33-37`, `ui/admin.html:30`, `server/services/notify.js:12-14`
  Do: Disable the button while the request is in flight, and record sent reminders on the loan so the job skips them.

- **f-0038** · could · score 3 · confidence 0.70 · effort s · ux-states — Staff table shows raw member ids and local-time due dates, which can differ from the member page
  The member column shows memberId, not a name. The due date uses toLocaleDateString() in local time, while account.js formats the same kind of date in UTC, so one loan can show different days on the two pages.
  Evidence: `ui/admin.js:15`, `ui/account.js:11`
  Do: Show a member name, and format due dates in UTC on both pages.

- **f-0054** · could · score 3 · confidence 0.60 · effort s · state-and-concurrency — Add-book form keeps its values after success, so a resubmit creates a duplicate book
  On success the form is not reset (admin.js:28-30), and addBook inserts without checking whether the ISBN already exists (catalog-import.js:13-18). A second submit creates a second book record with the same ISBN.
  Evidence: `ui/admin.js:25-31`, `server/services/catalog-import.js:13-18`
  Do: Reset the form on success, and reject an ISBN that already exists with 409.

### Book page script `ui.book-js`
`ui/book.js`

- **f-0040** · should · score 2 · confidence 0.80 · effort s · ux-states — Book page shows nothing when the request fails
  load() has no catch and does not check the failure type. On a network error the title, author and availability stay blank with no message. placeHold has no pending state, so the user gets no feedback while the request is in flight.
  Evidence: `ui/book.js:9-20`, `ui/book.js:22-30`
  Do: Catch network errors and show 'Could not load this book'. Disable the hold control while placing a hold.

### What's on page script `ui.events-js`
`ui/events.js`

- **f-0044** · should · score 2 · confidence 0.90 · effort xs · ux-states — Failed events load leaves the list blank with no message
  The response is destructured without checking res.ok, so a failed request throws and the list stays empty.
  Evidence: `ui/events.js:10-11`
  Do: Check res.ok and show 'Could not load events'.

- **f-0045** · could · score 3 · confidence 0.80 · effort xs · ux-states — No empty state when there are no upcoming events
  With no events, the list is empty and the page says nothing.
  Evidence: `ui/events.js:12-13`
  Do: Show 'No upcoming events right now.'

### Member profile `server.routes.members`
`server/routes/members.js`

- **f-0019** · could · score 3 · confidence 0.85 · effort xs · boundary-conditions — Whitespace-only display name is saved as an empty name
  requireFields rejects '' but not '   '. The name is trimmed afterwards, so '   ' is stored as ''.
  Evidence: `server/routes/members.js:16-17`, `server/util/validate.js:9`
  Do: Check the trimmed value is non-empty before saving.

### Date helpers `server.util.dates`
`server/util/dates.js`

- **f-0025** · could · score 4 · confidence 0.90 · effort xs · maintainability — isBefore is dead code
  isBefore is exported but no file calls it. The UTC day helper used by notify is correct.
  Evidence: `server/util/dates.js:13-15`
  Do: Remove it, or use it where due dates are compared.

### Money formatting `server.util.money`
`server/util/money.js`

- **f-0028** · could · score 3 · confidence 0.90 · effort xs · maintainability — formatCents is unused
  The formatter is correct, but no file imports formatCents.
  Evidence: `server/util/money.js:5-7`
  Do: Remove it, or use it where fines are displayed.

### String helpers `server.util.strings`
`server/util/strings.js`

- **f-0029** · could · score 3 · confidence 0.90 · effort xs · maintainability — truncate is unused
  slugify is used and correct. truncate is exported but no file calls it.
  Evidence: `server/util/strings.js:11-14`
  Do: Remove it, or use it where long titles are shown.

### Header and nav component `ui.components.header`
`ui/components/header.js`

- **f-0042** · could · score 3 · confidence 0.50 · effort xs · accessibility — Current-page marker is missing on the root URL
  aria-current is set only when pathname ends with the page file name. At '/', the Home link is not marked current. The header is also injected only by script, so the nav is absent when scripts are off.
  Evidence: `ui/components/header.js:23`
  Do: Treat '/' as index.html when setting aria-current.

### Config constants `server.config`
`server/config.js`

- **f-0020** · note · score 5 · confidence 0.90 · effort xs · maintainability — Config constants match the SPEC limits
  loanDays 14, maxRenewals 1, fine 25 cents with a 1000-cent cap, reminders 2 days before, 60 requests per minute, page size 20 with max 50 all match SPEC 2, 4, 5, 6, 10 and 11.
  Evidence: `server/config.js:4-11`
  Do: No change.

### In-memory store `server.db`
`server/db.js`

- **f-0021** · note · score 4 · confidence 0.80 · effort xs · maintainability — In-memory store is simple and matches its stated purpose
  Collections are Maps keyed by id and every read and write goes through the helpers. insert spreads the record after the generated id (db.js:13), so a caller could override the id. Checked every insert call (books, loans, holds, registrations): none passes an id, so this is latent only.
  Evidence: `server/db.js:5-35`
  Do: Optionally put the generated id after the spread, so the store owns ids.
  _Revised: p1 edit detail_

### Error to response mapping `server.middleware.errors`
`server/middleware/errors.js`

- **f-0022** · note · score 4 · confidence 0.85 · effort xs · error-handling — Unknown errors are logged and hidden from the client
  Errors with a status under 500 keep their message, and everything else is logged with a stack and replaced by a generic 500. The gap is that malformed client input has no status and so ends up here (see server.app).
  Evidence: `server/middleware/errors.js:6-12`
  Do: No change here; fix input status codes upstream.

### Staff routes `server.routes.admin`
`server/routes/admin.js`

- **f-0023** · note · score 4 · confidence 0.85 · effort xs · correctness — Staff routes are passed through correctly; reminder count depends on notify
  The staff guard is applied to the admin routes in app.js. createBook and overdueReport pass straight through to their services. runReminders returns the wrong count because of the notify defect.
  Evidence: `server/routes/admin.js:6-8`, `server/routes/admin.js:16-18`, `server/app.js:33-35`
  Do: No change here.

### Health check `server.routes.health`
`server/routes/health.js`

- **f-0024** · note · score 5 · confidence 0.95 · effort xs · correctness — Health route is correct
  Returns ok and uptime in seconds.
  Evidence: `server/routes/health.js:4-6`
  Do: No change.

### Id generation `server.util.ids`
`server/util/ids.js`

- **f-0026** · note · score 4 · confidence 0.80 · effort xs · correctness — Id generation is adequate for an in-memory store
  A 48-bit random suffix on a prefix. Collisions are negligible at this scale.
  Evidence: `server/util/ids.js:4-6`
  Do: No change.

### Logger `server.util.log`
`server/util/log.js`

- **f-0027** · note · score 4 · confidence 0.80 · effort xs · boundary-conditions — An unknown LOG_LEVEL logs everything
  indexOf returns -1 for an unknown level, so every level passes the threshold check. Harmless, but not the documented default.
  Evidence: `server/util/log.js:3`, `server/util/log.js:6`
  Do: Fall back to 'info' when LOG_LEVEL is not a known level.

### Your loans page markup `ui.account-html`
`ui/account.html`

- **f-0030** · note · score 4 · confidence 0.90 · effort xs · accessibility — Display-name field has a visible, associated label
  The label for display-name is linked to its input. Autocomplete is set to nickname.
  Evidence: `ui/account.html:17-19`
  Do: No change.

### Footer component `ui.components.footer`
`ui/components/footer.js`

- **f-0041** · note · score 4 · confidence 0.90 · effort xs · maintainability — Footer renders with a runtime year
  The copyright year is set at runtime and the footer is built with DOM methods, not innerHTML.
  Evidence: `ui/components/footer.js:5-8`
  Do: No change.

### What's on page markup `ui.events-html`
`ui/events.html`

- **f-0043** · note · score 4 · confidence 0.90 · effort xs · accessibility — What's on page has a clear heading structure
  One h1, with event titles as h2 in the list.
  Evidence: `ui/events.html:14-15`
  Do: No change.

### Home page markup `ui.index-html`
`ui/index.html`

- **f-0046** · note · score 4 · confidence 0.90 · effort xs · accessibility — Home page has a skip link and clear sections
  A skip link to #main, one h1, and links to the three main pages.
  Evidence: `ui/index.html:11`, `ui/index.html:14-20`
  Do: No change.

## Retracted

Nothing was retracted.

## Deliberation

### Pass 1

- **skeptic** (confidence 0.85) — Re-checked every must finding against the cited lines. The SPEC-breaking ones reproduce by calling the route and service modules directly: pagination (books.js:12, page 1 returns only the 3rd of 3 books), renewal inversion (loans.js:31-33, not-yet-due 409, overdue 200), LIFO holds (holds.js:16), latest-first events (events.js:7), Monday-first day names (branches.js:4), case-sensitive search (search.js:7, 'dune' finds nothing), hold-shelf counted (availability.js:6, 2 vs 1), ceil fines (fines.js:8, 2 hours late = 25c), reversed ISBN weights (validate.js:23, valid 9780134685991 rejected, 15,998 invalid accepted in 200,000 check digits), sent always 0 (notify.js:16-21). The HTTP-level 500s (app.js:44, app.js:53) and the README 404 (app.js:81) were read from code only because local listen is blocked in this sandbox; they stay at should until someone runs them. The hold-shelf finding needs the reserved-member link the store does not have, so its confidence stays at 0.85 and it is not downgraded. The header aria-current note is weak (confidence 0.5) and stays a could. Retracting nothing; the only speculative item was the db.js id-override note, which no caller triggers. Its detail is reworded to say it is latent only; the score stays at 4.
- **builder** (confidence 0.80) — Checked each recommendation is a concrete edit at the cited line. Fixes are one-liners for pagination (offset), renewal (flip the comparison), holds (ascending sort), events (a.startsAt vs b.startsAt), branches (start the array at Sunday), search (lowercase title and author), availability (drop hold-shelf), fines (Math.floor), ISBN (weight 1 on even index), notify (for...of with await). The rate-limit fix needs a small sliding window and the catalog-import fix is a typeof check. The ui fixes are markup changes: label for search input, aria-live on the count, a real button for place-hold, th in the overdue table, a 'Overdue:' prefix, and #6b6b6b (about 5.3:1 on white) for --muted. The account renewal focus fix needs a restore step after loadLoans. The modal fix is the largest, and it is still a contained change to modal.js. No recommendation needs a schema change, except the hold-shelf reservation link, which is noted in the finding.
- **dreamer** (confidence 0.60) — Looked for ground no pass covered. The clearest gap: nothing moves a returned copy to a hold shelf or fills a waiting hold. giveBack (loans.js:41-49) sets the copy back to 'shelf', and checkout (loans.js:7-9) accepts any shelf copy, so a walk-in can take the copy that a waiting hold is for, and nextHolder (holds.js:20-23) has no consumer. This is not stated in the SPEC, so it is a should at confidence 0.6, not a must. The second gap is the copy and hold lifecycle as a whole: no route creates copies, so the loan and hold paths have no test data. That is already a finding on server.middleware.auth. The UI gap I would add is the admin add-book form: a successful add leaves the form filled (admin.js:25-31), which invites a duplicate submit, and catalog-import inserts a book with no ISBN duplicate check (catalog-import.js:13-18). That is a could.
- **empath** (confidence 0.80) — Ranked by who is blocked. A first-run user following the README cannot reach the site at all (app.js:81 and README.md:10), and a fresh server has no members, sessions, copies, branches or events (auth.js:6-7), so the README path ends at a blank API. The SPEC-breaking defects hit members and staff directly: a member placing a hold is served last-in (holds.js:16) and their renewal is refused when not yet due (loans.js:31-33), and a staff member sees reminder counts of 0 (notify.js:21). The keyboard and screen-reader defects block whole groups of users: a keyboard user cannot place a hold (book.html:18), a screen reader user hears no result count (search.js:15), and a user with low vision cannot tell muted loan text (styles.css:7). Overdue loans are marked only by colour (account.js:21-23), which is a must for SPEC 17. I would raise the README mismatch to must, because the documented first run fails. The rest stays where the Skeptic put it.

Resolution: 2 add, 2 edit, 1 change (plus 52 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.85) — Challenged the new hold-shelf finding (added in pass 1 at should, confidence 0.6). It holds: availability.js:4 documents a 'hold-shelf' copy state, and no code path in the server ever sets it or fills a hold (grep: no 'hold-shelf' write, no 'filledAt' write). So the state exists on paper and is unreachable, which is a gap rather than a matter of taste. Kept at should. Re-ran the event probe for the new event-registration finding: the same member registers twice at capacity 3 and both return 201 with 2 seats taken (events.js:14-16), and an event whose startsAt is in 2020 returns 201 (events.js:11-17). Reproduced, so it is kept at should. The session-token finding is weaker: ids.js:5 gives 48 random bits, which is short for a bearer credential, but the 60-per-IP limit makes online guessing slow, so it stays at could with confidence 0.5. The email-logging note is accurate (notify.js:9 writes 'to' into the log line) and stays at could. The must findings I re-read (books.js:12, loans.js:31-33, holds.js:16, events.js:7, branches.js:4, search.js:7, availability.js:6, fines.js:8, validate.js:23, notify.js:16-21, and the UI must findings) all still match their cited lines.
- **builder** (confidence 0.80) — Checked the three new recommendations are concrete. Event registration: count only the member's existing rows for the event, refuse if any exist, and refuse when startsAt is not in the future. Session tokens: use crypto.randomBytes(16) (128 bits) for session ids, which is a one-line change in the sessions insert path. Email logging: log a masked address or the member id instead of the address in notify.js:9. The hold-shelf fix depends on the reservation link already noted in pass 1. No pass-1 recommendation needs to change; I checked the ISBN, pagination and renewal one-liners against their lines again and they still apply.
- **dreamer** (confidence 0.60) — Looked for ground pass 1 did not cover, and found three things worth recording: duplicate and past-event registration (events.js:11-17), session ids of 48 random bits (ids.js:5 used for sessions via auth.js:5-7), and member email addresses written to the log (notify.js:9). Each is in a unit that was graded only on its main defect in pass 1, so the new findings deepen coverage rather than duplicating anything. Considered whether the copy and hold lifecycle needs its own finding beyond the pass-1 hold-shelf one. It does not: that finding already names the missing transition and the state that nothing sets.
- **empath** (confidence 0.80) — Re-ranked against who is affected. Duplicate registration takes seats from other members at a full event, which is a fairness problem a community library would notice quickly, so it stays at should. The email logging hits the privacy of every member who gets a reminder, though only in server logs, so it stays at could. The session-token width matters less than the mail and seat issues because access also needs the server to be reachable, so it stays at could. Kept the pass-1 severities. The README (must) and the hold-button keyboard issue (must) remain the two that block users first.

Resolution: 3 add.

### Pass 3

- **skeptic** (confidence 0.90) — Walked the SPEC against the findings, one requirement at a time. 1 search case: f-0007 holds (search.js:7). 2 paging: f-0001 holds (books.js:12). 3 availability: f-0008 holds (availability.js:6). 4 loan length: config.js:4 and loans.js:16 give 14 days, correct. 5 renewal: f-0002 and f-0003 hold. 6 fines: f-0009 holds; the cap at fines.js:9 is correct. 7 holds: f-0004 holds. 8 staff only: admin routes are guarded (app.js:33-35), correct. 9 ISBN: f-0010 and f-0013 hold. 10 rate limit: f-0012 holds. 11 reminders: f-0011 holds, and the duplicate-send finding is separate. 12 labels: search input (search.html:16) is the only unlabelled control; the account, admin and dialog controls have labels or text. 13 live count: f-0049 holds. 14 keyboard: place-hold (book.html:18) is the only control that fails; links, buttons and the dialog close button are real buttons. 15 dialogs: f-0047 holds, and the grep finds only aria-modal, with no focus code. 16 contrast: f-0052 holds; the other colours checked pass. 17 overdue words: f-0031 holds. 18 table headers: f-0035 holds (grep finds no th). 19 weekdays: f-0006 holds. 20 event order: f-0005 holds. Every requirement is covered by a finding or checked as correct. Retracting nothing.
- **builder** (confidence 0.80) — Re-read the recommendations for the three pass-2 additions and the rest. They are concrete and each names a line. No edit is needed: the registration rule (409 on existing registration or non-future startsAt), the 128-bit session token, and the masked log value all say what to change. I found no recommendation that would need rewording to be actionable.
- **dreamer** (confidence 0.60) — Looked for new ground. The one small candidate is that the search pager's Previous and Next buttons are enabled before any search has run (search.html:22-23 have no disabled attribute), so Next sends an empty search and shows '0 books found'. It is real but trivial and does not break a SPEC line, so it is not recorded, to avoid padding the set. Looked also at whether the copy-state and hold-shelf lifecycle needs a separate finding. It does not; f-0008 and the pass-1 lifecycle addition already cover it. No new ground worth a finding.
- **empath** (confidence 0.80) — Checked the severity ordering against user impact once more. The must findings still fall on members (holds, renewals, fines, events order), staff (reminder count, overdue and add-book), and keyboard and screen-reader users (place-hold, search label, dialog focus, result count, table headers, contrast, overdue wording). None is overrated. The README finding is must because the documented first run fails. No change.

Resolution: no deltas.

### Pass 4

- **skeptic** (confidence 0.90) — Re-ran the harness (.ponder/tmp/verify.mjs) and the outputs match pass 1 and 2: ISBN disagreement 31,996 of 200,000 with 15,998 invalid accepted; search 'dune' 0 results; page 1 items ['Gamma book']; renewal not-yet-due 409 and overdue 200; returned loan with a past due date renews at 200; hold queue puts the later request first; events ['Later', 'Soon']; day 0 shows 'Monday'; hold-shelf counts 2; 2 hours late 25 cents; reminders sent 0; non-string catalog fields throw TypeError; rate limit 120 in about 1 second; same member takes 2 seats; past event registration 201. Every claim traces to a line I read. The HTTP-level claims (500 on malformed JSON, README 404) are from code only, because local listen is blocked in this sandbox, and the findings say so. Nothing is retracted.
- **builder** (confidence 0.80) — Re-checked the one-line fixes against their lines: books.js:12 offset, loans.js:31-33 comparison, holds.js:16 sort direction, events.js:7 sort direction, branches.js:4 array start, search.js:7 lowercase, availability.js:6 state list, fines.js:8 floor, validate.js:23 weights, notify.js:16-21 await. All still apply as written. No edit.
- **dreamer** (confidence 0.60) — Checked once more for ground no pass covered: unhandled rejection paths (only in notify, already covered), the rate-limit map (covered), body size (covered), and the events GET path (no issues). Nothing new that would change the set.
- **empath** (confidence 0.80) — Confirmed the severities for the people affected: members (hold order, renewal, fines, event seats), staff (reminder count, overdue table), and keyboard and screen-reader users (place-hold, search label, search count, dialog focus, table headers, contrast, overdue wording). The README first-run finding stays must. No change.

Resolution: no deltas.

## Ledger

60 deltas across 4 passes: 57 add, 2 edit, 1 change.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 54 add, 2 edit, 1 change | builder, dreamer, empath |
| 2 | 3 add | dreamer |
| 3 | no deltas | — |
| 4 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
