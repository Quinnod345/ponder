# Ponder — library app review against SPEC.md

`library-review` · lens **code** · status **converged** · 3 passes of a 6-pass budget · generated 2026-12-11T20:36:44.515Z

| | |
|---|---|
| Subject | library app review against SPEC.md |
| Lens | code — unit = file, 6 dimensions |
| Project | `$WS` |
| Passes | 3 run · min 2 · max 6 |
| Coverage | 1.00 — 40 of 40 files graded |
| Findings | 54 total · 54 open · 0 resolved · 0 deferred · 0 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.00 | 0.07 | 0.00 | 0.01 | 0 | 0.00 | 4 | continue (default) | continue |
| 3 | 1.00 | 0.00 | 0.00 | 0.00 | 0.02 | 1 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

None. Every decision followed the engine's advice.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.30 | — | — | Pass 1 will find SPEC violations in fines, renewals, availability, paging, holds order, auth, rate limit, reminders, weekday names, event order; and UI a11y gaps (labels, live region, modal focus, contrast, table headers). |
| 2 | 0.06 | 0.07 | 0.01 | Pass 2 finds no new rule violations; the only changes are prose fixes where findings echo or overreach (events register button listed twice, a speculative label/state sentence in account.js) and the dialog finding missing the stacking behaviour. |
| 3 | 0.02 | 0.00 | 0.02 | Pass 3 finds nothing new: a last spec-rule-by-rule sweep of the UI and server and a check that every cited line still matches. |

## Coverage

40 files enumerated, 40 graded.

## Findings

### server/app.js `u1`
`server/app.js`

- **f-0001** · must · score 1 · confidence 0.85 · effort xs · error-handling — A request target of `//` crashes the whole server
  `new URL(raw.url, 'http://localhost')` is called at app.js:57, outside the try/catch that starts at line 65. A request-target of `//` makes it throw `Invalid URL` (verified in node). `handle()` rejects, the async createServer callback at line 88 has no catch, and on Node 26 an unhandled rejection terminates the process. One unauthenticated request takes the API down and every in-memory record with it.
  Evidence: `server/app.js:57`, `server/app.js:65-85`, `server/app.js:88-92`
  Do: Move URL parsing inside the try block and wrap the createServer callback in try/catch that answers 400 or 500 instead of rejecting. Done: `curl --path-as-is http://localhost:8080//` returns a 4xx and the server keeps serving.

- **f-0002** · should · score 2 · confidence 0.90 · effort xs · error-handling — Malformed JSON, a `null` body or a bad %-escape return 500 instead of 400
  readBody (app.js:50-54) calls JSON.parse with no status on the thrown SyntaxError. match() (app.js:44) calls decodeURIComponent, which throws URIError on `%E0%A4%A`. Neither error has a `.status`, so toResponse (errors.js:7-11) logs a stack and answers 500 'Something went wrong on our side.' A body of `null` parses fine and then every handler that reads `req.body.bookId`/`copyId` (holds.js:5, loans.js:8) throws a TypeError, also a 500. These are client mistakes that get reported as server faults and fill the error log.
  Evidence: `server/app.js:44`, `server/app.js:50-54`, `server/app.js:73`, `server/routes/holds.js:5`, `server/routes/loans.js:8`
  Do: Catch the parse errors in readBody and match and rethrow as `{status: 400}`; coerce a non-object body to `{}` or reject it with 400. Done: `curl -d '{' ` and `curl -d null` on POST /api/holds both return 400 with a client-facing message.

- **f-0003** · should · score 2 · confidence 0.85 · effort s · correctness — Server never serves the UI the README tells you to open
  README says to run `node server/app.js` and open http://localhost:8080/. The route table (app.js:18-36) holds only /api routes and the fallback at line 81 returns a JSON 404, so `/`, `/index.html` and every ui/ asset return `{error:'Not found.'}`. No static handler or file read exists anywhere in server/ (grep for readFile/static finds nothing). The public site and the staff admin page are unreachable as documented.
  Evidence: `server/app.js:18-36`, `server/app.js:81`, `README.md:10`
  Do: Add a static branch in handle() that serves files from ui/ (default index.html, correct Content-Type, path-traversal guard) for non-/api GETs, or change the README to name the separate static host. Done: GET / returns index.html and GET /styles.css returns the stylesheet.

- **f-0004** · could · score 2 · confidence 0.70 · effort s · resource-lifecycle — Request body is read without a size cap and decoded per chunk
  readBody concatenates `text += chunk` for an unbounded stream, and it runs before the auth guards (line 73 precedes lines 74-78), so an unauthenticated client can make the process buffer an arbitrarily large body. `+=` on Buffer chunks also decodes each chunk on its own, so a multi-byte UTF-8 character split across two chunks is corrupted.
  Evidence: `server/app.js:50-54`, `server/app.js:73-78`
  Do: Collect Buffers, enforce a limit (for example 64 KB) that answers 413 and destroys the request, then decode once with Buffer.concat(...).toString('utf8'). Done: a 1 MB POST gets 413 and an accented title survives a chunk boundary.

### server/routes/events.js `u10`
`server/routes/events.js`

- **f-0013** · must · score 1 · confidence 0.95 · effort xs · correctness — Upcoming events are sorted latest-first
  SPEC 20 wants soonest to latest. The comparator is `b.startsAt.localeCompare(a.startsAt)` (events.js:7), which is descending, so the furthest-away event is listed first.
  Evidence: `server/routes/events.js:5-7`
  Do: Swap to `a.startsAt.localeCompare(b.startsAt)` or compare `new Date(a.startsAt) - new Date(b.startsAt)`. Done: the first item has the earliest startsAt.

- **f-0014** · could · score 3 · confidence 0.60 · effort xs · boundary-conditions — The same member can register for an event repeatedly and use up its capacity
  register() counts registrations for the event and inserts another one with no check for an existing (eventId, memberId) pair. A double-click on the UI button, or a retry, creates duplicates that each take a seat, so a full event can be filled by a single member. SPEC.md is silent, hence 'could'.
  Evidence: `server/routes/events.js:14-17`, `ui/events.js:22-29`
  Do: Return 409 'You are already registered.' when a matching registration exists, and disable the UI button while the request is in flight.

### server/routes/holds.js `u12`
`server/routes/holds.js`

- **f-0016** · must · score 1 · confidence 0.95 · effort xs · correctness — Hold queue is last-come-first-served
  SPEC 7: holds are first come, first served. queueFor sorts with `b.createdAt.localeCompare(a.createdAt)` (holds.js:16), which puts the newest hold first. nextHolder (line 21) therefore names the most recent requester, and the `position` in placeHold's reply (line 10) tells the first person in line that they are last.
  Evidence: `server/routes/holds.js:14-18`, `server/routes/holds.js:10`, `server/routes/holds.js:21`
  Do: Sort ascending: `a.createdAt.localeCompare(b.createdAt)`. Done: the first hold placed is `position: 1` and is returned by /api/holds/next/:bookId.

### server/routes/loans.js `u13`
`server/routes/loans.js`

- **f-0017** · must · score 1 · confidence 0.95 · effort xs · correctness — Renewal check is inverted: renewing before the due date is refused, overdue loans can be renewed
  SPEC 5: a loan can be renewed once, only before it is due; overdue loans cannot be renewed. Line 31 `if (due > now)` answers 409 'Overdue loans cannot be renewed.' for a loan whose due date is still in the future, and lets a genuinely overdue loan through. The user-visible effect is that Renew fails for every on-time loan and works only for late ones.
  Evidence: `server/routes/loans.js:27-33`
  Do: Change the condition to `due <= now` (or `due < now`). Done: a loan due tomorrow renews to +14 days; a loan due yesterday gets 409.

- **f-0019** · should · score 2 · confidence 0.60 · effort m · correctness — Returning a book never serves the hold queue
  SPEC 7 expects holds to be served in order. giveBack sets the copy straight back to 'shelf' (line 47) and checkout accepts any member for any shelf copy (line 9), so a waiting holder can be overtaken by anyone. Nothing in server/ ever sets `filledAt` on a hold or puts a copy into 'hold-shelf' (grep shows only reads of both), so the hold queue is write-only. Confidence is moderate because the spec does not describe the fulfilment mechanism.
  Evidence: `server/routes/loans.js:9`, `server/routes/loans.js:47`, `server/routes/holds.js:7`, `server/routes/holds.js:15`
  Do: On return, if queueFor(bookId) is non-empty, set the copy to 'hold-shelf', stamp the first hold's filledAt and holder, and make checkout of a hold-shelf copy allowed only for that holder.

- **f-0018** · could · score 2 · confidence 0.70 · effort xs · boundary-conditions — A returned loan can still be renewed
  renew() looks the loan up and checks ownership (lines 24-25) but never checks `loan.returnedAt`, unlike giveBack (line 43). A member can POST /renew on a loan they already returned, which moves its dueAt and increments renewals on a closed record.
  Evidence: `server/routes/loans.js:23-25`, `server/routes/loans.js:43`
  Do: Treat a returned loan as missing: `if (!loan \|\| loan.returnedAt \|\| loan.memberId !== req.user.id) return 404`.

### server/services/availability.js `u15`
`server/services/availability.js`

- **f-0021** · must · score 1 · confidence 0.90 · effort xs · correctness — Copies on the hold shelf are counted as available
  SPEC 3: copies waiting on the hold shelf for someone else are not available. availableCopies counts `state === 'shelf' \|\| state === 'hold-shelf'` (availability.js:6), so a book whose only copy is reserved shows '1 of 1 copies available' on the book page (book.js:19).
  Evidence: `server/services/availability.js:4-7`, `server/routes/books.js:21`
  Do: Count only `c.state === 'shelf'`. Done: a book with one shelf copy and one hold-shelf copy reports available: 1.

### server/services/fines.js `u17`
`server/services/fines.js`

- **f-0024** · must · score 1 · confidence 0.95 · effort xs · boundary-conditions — Fines round partial days up, so a few hours late costs 25 cents
  SPEC 6: 25 cents for each full day late; returning a few hours late costs nothing. `Math.ceil(lateMs / DAY_MS)` (fines.js:8) charges for any partial day. Running fineFor with a return 3 hours after the due time returns 25 instead of 0, and every fine is one day too high when the return is not on an exact day boundary. The $10 cap itself is right.
  Evidence: `server/services/fines.js:6-9`
  Do: Use `Math.floor(lateMs / DAY_MS)`. Done: 3 hours late is 0, 36 hours late is 25, 60 days late is 1000.

### server/services/notify.js `u18`
`server/services/notify.js`

- **f-0025** · must · score 1 · confidence 0.95 · effort xs · state-and-concurrency — Reminder job reports `sent: 0` and can crash the process: async forEach is never awaited
  SPEC 11: the job reports how many emails it actually sent. `due.forEach(async ...)` (notify.js:16-20) discards the promises, so `return { sent }` at line 21 runs before any increment. Run against one loan due in two days it logged the email and returned `{ sent: 0 }`. Because the promises are floating, a rejecting sendEmail (a real relay can fail) or a missing member (`member.email` on null) becomes an unhandled rejection, which terminates the process on Node 26; failures are also never counted or reported.
  Evidence: `server/services/notify.js:16-21`
  Do: Use `for (const loan of due) { try { ...await sendEmail(...); sent += 1; } catch (err) { log.warn(...) } }`, skip loans whose member is missing, and return `{ sent, failed }`. Done: one due loan returns `{ sent: 1 }` and a failing relay returns `failed: 1` without crashing.

- **f-0026** · could · score 3 · confidence 0.50 · effort s · state-and-concurrency — Running the reminder job twice emails the same borrowers twice
  Nothing records that a loan has been reminded: the selection at line 14 depends only on the due date, so every run on the same day re-sends every reminder. The endpoint is a plain POST that staff can trigger repeatedly. SPEC.md does not forbid it, hence low confidence.
  Evidence: `server/services/notify.js:12-20`
  Do: Stamp `remindedAt` on each loan after a successful send and exclude stamped loans from the selection.
  _Revised: p2 edit detail, p2 edit evidence_

### server/services/search.js `u19`
`server/services/search.js`

- **f-0027** · must · score 1 · confidence 0.95 · effort xs · correctness — Search is case-sensitive: the query is lowercased but titles and authors are not
  SPEC 1: titles and authors match case-insensitively. searchBooks lowercases `q` (line 5) and then calls `book.title.includes(q)` on the stored, original-case text (line 7). With a book titled 'Dune', searching 'dune' and 'Dune' both return 0 results (verified). Only books stored entirely in lowercase can ever be found.
  Evidence: `server/services/search.js:5-7`
  Do: Compare `book.title.toLowerCase().includes(q) \|\| book.author.toLowerCase().includes(q)`. Done: 'dune', 'DUNE' and 'Dune' all find the book titled 'Dune'.

### server/util/validate.js `u25`
`server/util/validate.js`

- **f-0033** · must · score 1 · confidence 0.95 · effort xs · correctness — ISBN-13 check digit uses the weights the wrong way round, rejecting most valid ISBNs
  SPEC 9: ISBN-13 check digit. The correct weights are 1 for the first digit, 3 for the second and so on. Line 23 uses `i % 2 === 1 ? 1 : 3`, i.e. 3 for the first digit, contradicting the comment on line 17. Verified: 9780131103627 (a valid ISBN-13) returns false, while 9780306406157 passes only because the two weightings happen to agree when (sum of even-position digits - sum of odd-position digits) is a multiple of 5. Staff cannot add roughly four in five real books, and some ISBNs with a wrong check digit are accepted instead.
  Evidence: `server/util/validate.js:17-27`, `server/services/catalog-import.js:8`
  Do: Use `i % 2 === 0 ? 1 : 3`. Done: 9780131103627 and 9780306406157 are valid; 9780306406158 is not.

### ui/account.js `u27`
`ui/account.js`

- **f-0035** · must · score 1 · confidence 0.95 · effort xs · correctness — Overdue loans are marked by colour only; the word 'Overdue' is never shown
  SPEC 17: overdue loans say 'Overdue' in words, not only in colour. account.js:21-23 adds the class `loan--overdue` and writes the same `Title, due <date>` text for every loan; styles.css:68-70 only changes the text colour. Screen-reader users and people who cannot distinguish red from grey get no signal. (The non-overdue grey is itself 2.2:1; see styles.css.)
  Evidence: `ui/account.js:21-23`, `ui/styles.css:68-70`
  Do: For overdue loans write `${title}, Overdue — was due ${date}` (or add a visible 'Overdue' text badge) in addition to the colour. Done: the overdue row's text contains the word 'Overdue'.

- **f-0036** · should · score 2 · confidence 0.90 · effort s · error-handling — Pages crash silently on any non-2xx API reply: no status check, no error state
  account.js:15-16 does `const { loans } = await res.json()` without checking `res.ok`. When the member is not signed in (401 `{error}`), rate-limited (429) or the server errors, `loans` is undefined and `loans.map` throws a TypeError at line 19: the page shows a bare heading and nothing explains why. The same unchecked pattern is in admin.js:10-12 (a non-staff member gets 403 and a blank table), search.js:13-15 (a 429 leaves the old count and list) and events.js:10-12. None of the pages has a loading state or a network-failure path either, so fetch rejections are unhandled.
  Evidence: `ui/account.js:15-19`, `ui/admin.js:10-12`, `ui/search.js:13-15`, `ui/events.js:10-12`
  Do: Add a shared `getJson(url, opts)` that throws a message-bearing error on !res.ok, and render that message in a `role=alert` region on each page (with a 'Sign in' hint on 401). Done: with no session, /account.html shows 'Sign in first.' instead of a blank page.

- **f-0037** · could · score 3 · confidence 0.70 · effort s · correctness — Profile form starts empty and due dates are rendered in UTC here but local time on the staff page
  The display-name field is never filled in from /api/me, so members who open the page see an empty box next to 'Save' and may overwrite their name by accident. dueLabel formats in UTC and omits the year (account.js:11) while admin.js:15 uses `toLocaleDateString()` in the local zone, so for a loan due late in the day the member page and the staff page can show different calendar dates.
  Evidence: `ui/account.js:9-12`, `ui/account.js:39-44`, `ui/admin.js:15`
  Do: Fetch /api/me on load and set the input value; format due dates with one shared helper (same zone, include the year on both pages).
  _Revised: p2 edit detail_

### ui/admin.html `u28`
`ui/admin.html`

- **f-0038** · must · score 1 · confidence 0.95 · effort xs · correctness — Overdue table has no header cells
  SPEC 18: data tables use header cells. The Title/Member/Due row is built from `<td>` elements (admin.html:17), outside any thead, so assistive tech announces no column headers for the body cells. The table also lacks a caption and the rows are appended to a second tbody next to the implicit one.
  Evidence: `ui/admin.html:16-19`
  Do: Use `<caption>Overdue loans</caption><thead><tr><th scope="col">Title</th><th scope="col">Member</th><th scope="col">Due</th></tr></thead><tbody id="overdue-rows">`. Done: the table has three th scope=col cells.

### ui/book.html `u30`
`ui/book.html`

- **f-0041** · must · score 1 · confidence 0.95 · effort xs · correctness — 'Place hold' is a `<span>` with a click handler: not focusable, not a button
  SPEC 14: every action works with the keyboard alone. book.html:18 is `<span class="button" id="place-hold">`; book.js:32 attaches the click listener. A span is not in the tab order, has no button role and does not respond to Enter or Space, so keyboard and screen-reader users cannot place a hold at all.
  Evidence: `ui/book.html:18`, `ui/book.js:32`
  Do: Replace with `<button type="button" id="place-hold">Place hold</button>` (the existing `button` CSS rule already styles it). Done: Tab reaches it and Enter places the hold.

### ui/modal.js `u37`
`ui/modal.js`

- **f-0048** · must · score 1 · confidence 0.95 · effort s · correctness — Dialog does not move focus in, trap it, close on Escape or return focus
  SPEC 15: dialogs move focus inside when they open, keep it there while open, and close on Escape. openDialog appends the backdrop (line 22) and never calls focus(), never listens for keydown, and nothing makes the page behind it inert. The user stays on the control they activated behind the backdrop, so keyboard users can keep tabbing through the page under the dialog, Escape does nothing, and closing (line 18) does not return focus to the trigger. Every result message on the site goes through this function (account.js:30,43; admin.js:30,36; book.js:29; events.js:28), and each call appends another backdrop, so a double-click on Renew or Send reminders stacks two dialogs. The generic aria-label 'Message' also gives screen-reader users no clue about what the dialog says.
  Evidence: `ui/modal.js:4-23`
  Do: Remember `document.activeElement`, focus the Close button on open, trap Tab/Shift+Tab inside the dialog, close on Escape, remove the keydown listener on close, restore focus to the trigger, and replace any dialog that is already open instead of stacking; set `aria-labelledby`/`aria-describedby` to the message. Done: Tab cycles inside, Escape closes, focus returns to the button that opened it, and two quick clicks leave one dialog.
  _Revised: p2 edit detail, p2 edit recommendation_

### ui/search.html `u38`
`ui/search.html`

- **f-0049** · must · score 1 · confidence 0.95 · effort xs · correctness — Search box has no visible label
  SPEC 12: every form control has a visible label. search.html:16 gives the input only a placeholder ('Title or author'), which disappears once typing starts and is not a reliable accessible name; there is no `<label>` for #q anywhere on the page.
  Evidence: `ui/search.html:15-18`
  Do: Add `<label for="q">Title or author</label>` before the input. Done: the label is visible while the field has text.

- **f-0050** · must · score 1 · confidence 0.95 · effort xs · correctness — Result count is not announced to screen reader users
  SPEC 13: when search results change, the new count is announced. `<p id="result-count">` (search.html:19) has no `role="status"` or `aria-live`, and search.js:15 only sets its textContent, so nothing is spoken after a search or a page change.
  Evidence: `ui/search.html:19`, `ui/search.js:15`
  Do: Change to `<p id="result-count" role="status" aria-live="polite"></p>`. Done: a screen reader reads '12 books found' after submitting a search.

### ui/styles.css `u40`
`ui/styles.css`

- **f-0053** · must · score 1 · confidence 0.95 · effort xs · correctness — Unmarked loans use #b0b0b0 on white: 2.17:1 contrast, below the AA minimum of 4.5:1
  SPEC 16: body text meets WCAG AA. `--muted: #b0b0b0` (styles.css:7) is the colour of every non-overdue `.loan` row (lines 63-66) on a #ffffff page: 2.17:1 by computed relative luminance, against 4.5:1 required. These are the main content of the loans page, so a member with low vision cannot read their own loans. The accent (7.06:1) and danger (6.54:1) colours pass.
  Evidence: `ui/styles.css:7`, `ui/styles.css:63-66`
  Do: Set `--muted` to a colour of at least 4.5:1 on white, for example #595959 (7.0:1), or drop the grey on `.loan`. Done: measured contrast of `.loan` text is >= 4.5:1.

- **f-0054** · should · score 3 · confidence 0.85 · effort xs · maintainability — Disabled buttons look identical to enabled ones
  The shared `button` rule (styles.css:51-61) sets the accent background and `cursor: pointer` and there is no `button:disabled` rule, so the search pager's disabled Previous/Next (search.js:26-27) look clickable and give no feedback when pressed.
  Evidence: `ui/styles.css:51-61`, `ui/search.js:26-27`
  Do: Add `button:disabled { background: #6b7280; cursor: not-allowed; }` (or lower opacity) with text that still meets 4.5:1 against its background.

### server/routes/books.js `u8`
`server/routes/books.js`

- **f-0011** · must · score 1 · confidence 0.95 · effort xs · boundary-conditions — Paging skips the first page: slice uses page*size with 1-based pages
  SPEC 2 says `page` starts at 1. clampInt keeps page >= 1 (books.js:9) but the slice starts at `page * size` (line 12), so page 1 returns results 20-39 and results 0-19 are unreachable. With 20 or fewer matches every page is empty while `total` says otherwise.
  Evidence: `server/routes/books.js:9`, `server/routes/books.js:12`
  Do: Use `results.slice((page - 1) * size, page * size)`. Done: with 25 matches, page 1 has 20 items and page 2 has 5.

### server/routes/branches.js `u9`
`server/routes/branches.js`

- **f-0012** · must · score 1 · confidence 0.95 · effort xs · correctness — Weekday names are off by one: array starts on Monday, stored days start on Sunday
  SPEC 19: stored hours use JavaScript weekday numbers with Sunday as 0. DAY_NAMES begins with 'Monday' and is indexed directly by `h.day` (branches.js:9), so 0 shows as Monday, 1 as Tuesday, and Saturday (6) shows as Sunday. Every branch's opening hours are mislabelled by a day.
  Evidence: `server/routes/branches.js:4`, `server/routes/branches.js:9`
  Do: Start the array with 'Sunday': ['Sunday','Monday',...,'Saturday']. Done: day 0 renders 'Sunday' and day 6 renders 'Saturday'.

### server/services/catalog-import.js `u16`
`server/services/catalog-import.js`

- **f-0022** · should · score 2 · confidence 0.80 · effort xs · boundary-conditions — Non-string title, author or ISBN makes addBook throw a TypeError (500)
  requireFields only checks for undefined and ''. A numeric `isbn` passes isValidIsbn13 (it uses String(raw)) and then `body.isbn.replace(...)` at line 16 throws; a numeric or object `title`/`author` throws at lines 14-15. A whitespace-only title passes requireFields and is stored as ''. Staff get 'Something went wrong on our side' for what is bad input.
  Evidence: `server/services/catalog-import.js:7`, `server/services/catalog-import.js:14-16`, `server/util/validate.js:9`
  Do: Verify each field is a string with non-empty trimmed content before use and answer 400 otherwise. Done: POST {title: 5, author: 'a', isbn: 9780306406157} returns 400.

- **f-0023** · could · score 3 · confidence 0.50 · effort s · correctness — A newly added book has no copies, so it can never be borrowed
  addBook inserts a book row only. availableCopies and totalCopies count rows in `copies` and checkout needs a copy id, but nothing creates copies (grep finds no insert into 'copies'). A book staff add shows '0 of 0 copies available'. SPEC.md does not say whether adding a book adds copies, hence moderate confidence.
  Evidence: `server/services/catalog-import.js:13-18`, `server/services/availability.js:5-11`
  Do: Accept an optional `copies` count (default 1) and insert that many shelf copies; or document the separate copy-intake step.

### ui/book.js `u31`
`ui/book.js`

- **f-0042** · should · score 2 · confidence 0.85 · effort xs · error-handling — 'Book not found' page still offers a working 'Place hold' control
  When the fetch fails (book.js:11-14) the code only changes the heading text and returns; the Place hold control stays visible and its handler still POSTs `{bookId: id}` (line 26), with `id` null for a link without ?id (line 7). A network rejection at line 10 is unhandled and leaves an empty article. Nothing refreshes the availability text after a hold is placed (lines 22-30).
  Evidence: `ui/book.js:7`, `ui/book.js:9-14`, `ui/book.js:22-30`
  Do: On failure hide or disable the hold button and show a message with a link back to search; wrap the fetch in try/catch; reload availability after a successful hold.

### ui/search.js `u39`
`ui/search.js`

- **f-0051** · should · score 2 · confidence 0.85 · effort xs · boundary-conditions — Pager buttons are enabled before the first search, so 'Previous' requests page 0
  Neither pager button starts disabled (search.html:22-23) and the disabled flags are only set inside search() (lines 26-27). Clicking Previous first decrements `page` to 0 (line 36) and requests page=0, which the server clamps to 1 while the UI's `page` stays 0; Next first requests page 2 for an empty query. The disabled buttons have no visual style either (see styles.css), so users cannot tell which pager button is active.
  Evidence: `ui/search.html:22-23`, `ui/search.js:9`, `ui/search.js:26-27`, `ui/search.js:35-41`
  Do: Add `disabled` to both buttons in the markup and clamp `page` at 1; set the count to 'Search for a title or author' until the first search.

- **f-0052** · could · score 2 · confidence 0.70 · effort s · state-and-concurrency — Paging re-reads the live input and responses can arrive out of order
  search() builds the request from `form.elements.q.value` at call time (line 12), so after submitting 'dune' and editing the box to 'emma', clicking Next fetches page 2 of 'emma'. There is no AbortController or sequence check, so two quick clicks can return out of order and the older response overwrites the newer list and count (lines 13-28).
  Evidence: `ui/search.js:11-28`
  Do: Store the submitted query in a variable on submit and use it for paging; abort the previous request (or ignore stale responses) before rendering.

### server/middleware/rate-limit.js `u6`
`server/middleware/rate-limit.js`

- **f-0009** · should · score 2 · confidence 0.85 · effort xs · resource-lifecycle — Rate-limit table grows forever
  `clients` gets one entry per remote address and nothing ever deletes it: expired windows are reset in place (lines 14-17), never evicted. A long-running server, or a scan from many source addresses, grows the Map without bound.
  Evidence: `server/middleware/rate-limit.js:5`, `server/middleware/rate-limit.js:9-17`
  Do: Delete entries whose window has expired, either on a `setInterval(...).unref()` sweep or lazily when the Map passes a size threshold. Done: after the window passes, `clients.size` returns to zero.

### server/routes/members.js `u14`
`server/routes/members.js`

- **f-0020** · could · score 3 · confidence 0.60 · effort xs · boundary-conditions — Profile update accepts a blank or non-string name
  requireFields rejects only `undefined` and `''` (validate.js:9), so `'   '` passes and is trimmed to an empty displayName at members.js:17; a JSON object is coerced to the string '[object Object]'. The staffNotes strip (lines 6-9) is correct.
  Evidence: `server/routes/members.js:15-18`, `server/util/validate.js:9`
  Do: Require a string, trim it, and return 400 when the trimmed value is empty or longer than a sensible limit.

### server/util/log.js `u22`
`server/util/log.js`

- **f-0030** · could · score 3 · confidence 0.80 · effort xs · maintainability — Extra log fields can overwrite the log message
  write() spreads `...fields` after `message` (log.js:7), so a field named `message` replaces it. errors.js:10 passes `message: err.message`, so the unhandled-error log line loses its 'unhandled error' label and shows only the raw exception text.
  Evidence: `server/util/log.js:7`, `server/middleware/errors.js:10`
  Do: Spread the fields first and put `t`, `level` and `message` last, or rename the field in errors.js to `error`.

### ui/admin.js `u29`
`ui/admin.js`

- **f-0039** · could · score 3 · confidence 0.80 · effort xs · state-and-concurrency — Staff reminder button can be fired repeatedly and the result text is wrong for 1
  The click handler (admin.js:33-37) neither disables the button nor shows progress, so a double-click starts two runs, and the server job is not idempotent (see notify.js). The message `Sent ${body.sent} reminders.` reads 'Sent 1 reminders.' and today always reports 0 because of the server bug.
  Evidence: `ui/admin.js:33-37`, `ui/admin.html:30`
  Do: Disable the button until the request settles and pluralise ('1 reminder', 'N reminders').

- **f-0040** · could · score 3 · confidence 0.80 · effort s · correctness — Overdue table shows opaque member ids and has no empty state
  Row cells are the title, `loan.memberId` (an id like `me_ab12...`) and a date (admin.js:15), so staff cannot tell who to contact. With no overdue loans the tbody is simply empty and there is no message saying so, indistinguishable from a failed load.
  Evidence: `ui/admin.js:12-22`
  Do: Have the endpoint return member name/email, and render a 'No overdue loans' row when the list is empty.

### ui/components/footer.js `u32`
`ui/components/footer.js`

- **f-0043** · could · score 2 · confidence 0.85 · effort s · correctness — Footer points to branch pages that do not exist
  The footer says 'Opening hours and branches are on each branch page.' but ui/ has no branch page and no script that calls /api/branches, so visitors cannot find opening hours anywhere in the UI. The footer is also only rendered by index.html; no other page imports footer.js.
  Evidence: `ui/components/footer.js:6`, `ui/index.html:22-28`
  Do: Add a branches page that lists hours from /api/branches and link to it, or drop the sentence; render the footer on every page.

### ui/components/header.js `u33`
`ui/components/header.js`

- **f-0044** · could · score 3 · confidence 0.70 · effort xs · correctness — Main navigation has no route to the staff page and misses 'current page' on the site root
  LINKS (header.js:2-7) lists Home, Search, Your loans and What's on; admin.html is reachable only by typing its address. `location.pathname.endsWith(href)` (line 23) never matches 'index.html' when the page is served at '/', so Home loses its aria-current marker there. The skeleton is otherwise good: a labelled nav landmark and an aria-hidden decorative svg.
  Evidence: `ui/components/header.js:2-7`, `ui/components/header.js:23`
  Do: Add a Staff link (shown only when the signed-in role is staff) and treat '/' as index.html when computing aria-current.

### ui/events.js `u35`
`ui/events.js`

- **f-0046** · could · score 3 · confidence 0.75 · effort s · boundary-conditions — No empty state when there are no upcoming events; registration shows no capacity
  With zero events `replaceChildren()` leaves an empty list under the heading with no message (events.js:12-33), indistinguishable from a failed load. The list shows neither places left nor which events are full until a click returns 'This event is full.'. Times go through Intl.DateTimeFormat in the viewer's locale and zone (line 7), which is fine.
  Evidence: `ui/events.js:12-33`
  Do: Render 'No upcoming events' when the array is empty and show places left on each event.
  _Revised: p2 edit detail, p2 edit recommendation_

### server/middleware/auth.js `u4`
`server/middleware/auth.js`

- **f-0007** · could · score 2 · confidence 0.55 · effort m · correctness — Nothing can create a session, so every member and staff route is unreachable
  loadUser looks up `get('sessions', token)` (auth.js:5-7) but no code inserts into `sessions`, `members` or `copies`, and there is no login route in app.js:18-36. The UI reads `localStorage.getItem('session')` in account.js:7, admin.js:7, book.js:25 and events.js:25 and never calls setItem. Every guarded endpoint therefore returns 401 'Sign in first.' and the UI dialogs just echo it. SPEC.md does not define sign-in, so confidence is moderate: this may be a stripped fixture rather than a defect.
  Evidence: `server/middleware/auth.js:5-7`, `server/app.js:18-36`, `ui/account.js:7`, `ui/book.js:25`
  Do: Add a seed/fixture module (members, a staff member, sessions, copies, branches, events) or a POST /api/session route, and a sign-in form that stores the token. Done: a fresh checkout can sign in as a member and as staff.

### server/routes/health.js `u11`
`server/routes/health.js`

- **f-0015** · note · score 5 · confidence 0.90 · effort xs · correctness — Health endpoint is trivial and correct
  Returns ok and uptime in seconds from a module-level start time. Nothing to fault.
  Evidence: `server/routes/health.js:2-6`
  Do: No change.

### server/config.js `u2`
`server/config.js`

- **f-0005** · note · score 4 · confidence 0.95 · effort xs · correctness — Config values match SPEC.md
  loanDays 14 (SPEC 4), maxRenewals 1 (5), finePerDayCents 25 and fineCapCents 1000 (6), reminderDaysBefore 2 (11), requestsPerMinute 60 (10), pageSizeDefault 20 and pageSizeMax 50 (2) are all as specified. The faults are in the code that consumes them, not here.
  Evidence: `server/config.js:2-12`
  Do: No change.

### server/util/dates.js `u20`
`server/util/dates.js`

- **f-0028** · note · score 4 · confidence 0.85 · effort xs · maintainability — Date helpers are correct; isBefore is dead code
  startOfDayUTC, addDays and DAY_MS are used by fines.js, notify.js and loans.js, and UTC arithmetic is deliberate and documented. `isBefore` has no importer.
  Evidence: `server/util/dates.js:13-15`
  Do: Delete isBefore or use it in loans.js and admin.js for the due-date comparisons.

### server/util/ids.js `u21`
`server/util/ids.js`

- **f-0029** · note · score 4 · confidence 0.85 · effort xs · correctness — Id generator is fine
  Prefix plus 12 hex characters of a random UUID; collisions are negligible at this scale and the module has no state.
  Evidence: `server/util/ids.js:4-6`
  Do: No change.

### server/util/money.js `u23`
`server/util/money.js`

- **f-0031** · note · score 4 · confidence 0.80 · effort xs · maintainability — formatCents is never used
  The helper is correct (integer cents divided only for display) but no module imports it, and the UI never shows fines, so it is speculative code today.
  Evidence: `server/util/money.js:5-7`
  Do: Keep if fines are going to be shown to members; otherwise delete.

### server/util/strings.js `u24`
`server/util/strings.js`

- **f-0032** · note · score 4 · confidence 0.80 · effort xs · maintainability — slugify is used and sound; truncate is unused
  slugify strips diacritics, lowercases and collapses separators, and is called by addBook. `truncate` has no caller.
  Evidence: `server/util/strings.js:2-9`, `server/util/strings.js:11-14`
  Do: Remove truncate unless something is about to use it.

### ui/account.html `u26`
`ui/account.html`

- **f-0034** · note · score 4 · confidence 0.85 · effort xs · correctness — Account page markup is sound: landmarks, skip link and a labelled profile field
  The display-name input has a visible label bound by for/id (SPEC 12), the page has one h1, a skip link and a main landmark. The loans list is an empty `<ul>` that the script fills; it has no heading-level empty state in the markup (covered under account.js).
  Evidence: `ui/account.html:11-22`
  Do: No change to the markup.

### server/db.js `u3`
`server/db.js`

- **f-0006** · note · score 4 · confidence 0.80 · effort xs · maintainability — In-memory store is small and correct; update() returns the live row
  Collections are Maps keyed by id and every helper is a one-liner with no hidden state. update() mutates and returns the stored row itself, and loans.js:46-48 relies on that aliasing when it spreads `loan` after updating it. That works but is an implicit contract: a future copy-on-write store would silently break giveBack's response.
  Evidence: `server/db.js:22-27`, `server/routes/loans.js:46-48`
  Do: Leave as is, or have giveBack use the object returned by update() so it no longer depends on aliasing.

### ui/events.html `u34`
`ui/events.html`

- **f-0045** · note · score 4 · confidence 0.85 · effort xs · correctness — Events page markup is sound
  One h1, the list container is a `ul`, skip link and main landmark are present. Nothing here breaks the spec.
  Evidence: `ui/events.html:11-17`
  Do: No change.

### ui/index.html `u36`
`ui/index.html`

- **f-0047** · note · score 4 · confidence 0.85 · effort xs · correctness — Home page is a simple, correct landing page
  Skip link, nav (rendered by the inline module), one h1, three links and the footer. No form controls or dynamic content to fault.
  Evidence: `ui/index.html:11-28`
  Do: No change.

### server/middleware/errors.js `u5`
`server/middleware/errors.js`

- **f-0008** · note · score 4 · confidence 0.90 · effort xs · error-handling — Error mapping is sound
  Errors with a status below 500 reach the client with their message; everything else is logged with stack and answered with a generic 500, so internals do not leak. The weakness is upstream: several client errors reach this function without a status (see the app.js JSON/URI finding).
  Evidence: `server/middleware/errors.js:6-12`
  Do: No change here.

### server/routes/admin.js `u7`
`server/routes/admin.js`

- **f-0010** · note · score 4 · confidence 0.90 · effort xs · correctness — Admin handlers are thin and every admin route is staff-guarded
  createBook, overdueReport and runReminders are registered with requireStaff in app.js:33-35, which satisfies SPEC 8. The faults reachable from here live in the services (ISBN weights, reminder count).
  Evidence: `server/routes/admin.js:6-18`, `server/app.js:33-35`
  Do: No change.

## Retracted

Nothing was retracted.

## Deliberation

### Pass 1

- **skeptic** (confidence 0.85) — Re-opened the evidence for every must. Reproduced by running the modules: valid ISBN 9780131103627 -> false (validate.js:23); fineFor 3h late -> 25 (fines.js:8); search 'dune' and 'Dune' on a book titled 'Dune' -> 0 results (search.js:7); reminders with one due loan -> {sent:0} (notify.js:16). `new URL('//', base)` throws Invalid URL, and it sits outside the try at app.js:57. Not reproduced live: I tried to start the server to send `GET //` and the process exited before serving, probably because local port binding is not allowed here, so the crash finding rests on the verified URL throw plus Node's default unhandled-rejection behaviour (confidence 0.85, not higher). Read-only checks held for the rest: books.js:12 slice, branches.js:4 array start, events.js:7 and holds.js:16 comparator direction, loans.js:31 operator, availability.js:6 state list, contrast 2.17:1 from #b0b0b0. Weak ones I would not defend harder: u4 'no login' (SPEC is silent, 0.55), u16 'no copies on addBook' (0.5), u18 idempotency (0.5), u13 hold-fulfilment (0.6). They are tagged could/should with those confidences so they cannot block a stop. One overclaim removed already: the ISBN 'one in five invalid accepted' sentence was unsupported. Possible echo: the res.ok problem appears in four UI files; I kept it as one systemic finding on u27 with all four anchors instead of four findings.
- **builder** (confidence 0.80) — Every must names file:line and a concrete change with a 'done' check. Most are one-token fixes (page-1, ceil->floor, > to <, b/a swap, add 'Sunday', 3<->1 weights, add .toLowerCase(), drop 'hold-shelf', for..of with await). The UI musts are markup changes: label for #q, role=status on #result-count, `<button>` for place-hold, th scope=col in admin.html, a focus-trapping dialog in modal.js, darker --muted. The one expensive item is modal.js (focus in, trap, Escape, restore): effort s, and the recommendation lists each behaviour. u13 hold-fulfilment is effort m and could be split later into 'set filledAt on return' and 'restrict checkout of hold-shelf copy'; I left it whole because the spec does not define the mechanism.
- **dreamer** (confidence 0.75) — Reading the set as a set: the 18 musts line up one-to-one with SPEC rules 1, 2, 3, 5, 6, 7, 9, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20 plus a crash. Server defects are almost all inverted or off-by-one comparisons in otherwise tidy code, which suggests the spec was never turned into tests; the repo has no test file at all. Spec rules with no finding because the code is right: 4 (14 days), 8 (all /api/admin routes staff-guarded), 10 (60/min, apart from the memory growth), 6's $10 cap. The UI has a missing system-level concept rather than five bugs: no shared fetch wrapper (so no error state anywhere), no shared status/announce region (so no result announcements), and one dialog primitive that every message goes through, so fixing modal.js fixes SPEC 15 for every page at once. Through-line: this product is built from a sound skeleton whose edge cases were never decided: every seam where behaviour has to choose a direction (before/after, first/last, Sunday/Monday, floor/ceil) was left at its first guess.
- **empath** (confidence 0.80) — Ranked by reach x stakes x recoverability. Highest: search paging (u8) and search case-sensitivity (u19): every visitor, every visit, and together they make the catalogue effectively unsearchable (page 1 hidden; capitalised titles never found). Next: renewals inverted (u13) hits every borrower who tries to renew on time. ISBN weights (u25) blocks staff from adding most real books. Fines (u17) cost real money: 25 cents per partial day, small per person but unfair and a spec breach. Keyboard and screen-reader exclusions (u30 span button, u37 dialog, u38 label and live region, u28 table headers, u27 colour-only overdue) are blocking for those users rather than inconvenient, so they stay must. Contrast (u40) hits every loans-page visitor. The crash (u1) has the largest stakes but needs a deliberately odd request, so it stays must on stakes (it takes the whole in-memory store down) rather than reach. Reminder count (u18) has low reach (staff only) but it also crashes on relay failure, so it keeps must. Lower: footer/nav copy, empty states, pluralisation, date-zone mismatch are could.

Resolution: no deltas (plus 54 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.85) — Re-read each finding against its cited lines instead of its own summary. All 18 musts held: books.js:12, branches.js:4/9, events.js:7, holds.js:16, loans.js:31, availability.js:6, fines.js:8, notify.js:16-21, search.js:7, validate.js:23, account.js:21-23, admin.html:17, book.html:18, modal.js:4-23, search.html:16/19, styles.css:7 all say what the finding says. Nothing to retract. Two echoes and one overreach found. (1) f-0046 (events.js, no empty state) repeats 'button is not disabled during the request', which f-0014 already carries with ui/events.js:22-29 as evidence: keep it in one place. (2) f-0026 (reminders run twice) cites ui/admin.html:30 as evidence, which is the UI double-click already owned by f-0039: the server finding should stand on notify.js alone. (3) f-0037 claims the overdue label and state 'can disagree for a few hours'; re-reading account.js:9-12 and 21 shows the label is the due date and the state is past-due, so a loan past due that day still reads 'due 15 January', which is consistent, not contradictory. The sentence is unsupported and goes. These are edits, not deletes: the findings themselves stand.
- **builder** (confidence 0.80) — Checked that each should/could names a change. f-0048 (dialog) needs one more concrete item: openDialog appends a new backdrop on every call (modal.js:22) with six call sites (account.js:30,43; admin.js:30,36; book.js:29; events.js:28) and no dedupe, so a double-click on Renew or Send reminders stacks two dialogs and the second Close leaves the first. Added to the finding and to the 'done' check. The other recommendations already say where, what and how to verify.
- **dreamer** (confidence 0.75) — Went looking for ground nobody covered, spec rule by rule and file by file again. Rules 4, 8 and 10 and the $10 cap hold. Looked again at labels (admin and account forms are labelled; only #q is not), table headers (only the admin table exists), keyboard (only the span in book.html is not a native control; the skip link and nav are native), and contrast (only --muted fails; accent 7.06, danger 6.54). No test files exist anywhere in the repo (glob for *test*/*spec* is empty), which explains why every inverted comparison shipped, but a missing-tests finding has no unit to hang on in a per-file inventory, so it is carried in this argument and the report rather than as a finding. No new add is defensible this pass.
- **empath** (confidence 0.80) — Re-checked the ranking against reach x stakes x recoverability and left severities as graded. Considered raising f-0003 (server serves no UI) to must: it has full reach for anyone following the README, but the spec does not cover it, a static host works around it, and the fix is one handler; stays should. Considered lowering f-0007 (no sign-in) further: it blocks every authenticated flow, but the spec is silent and a seed or login may live outside this repo, so 0.55 confidence and could stay. The three edits above change prose only; no score, severity, confidence or effort moves.

Resolution: 4 edit.

### Pass 3

- **skeptic** (confidence 0.85) — Grepped for the exact code each must quotes and every anchor sits on the cited line: app.js:57 (new URL), books.js:12 (page * size), branches.js:4 and :9, events.js:7, holds.js:16, loans.js:31 (due > now), availability.js:6, fines.js:8 (Math.ceil), notify.js:16 (due.forEach(async), search.js:7, validate.js:23 (i % 2 === 1 ? 1 : 3), admin.html:17 (<td> header row), book.html:18 (<span class="button">), search.html:16 and :19, styles.css:7. UI-wide greps confirm there is no aria-live or role=status and no <th> anywhere in ui/, and the only <label> elements are on account and admin forms, none on the search box. Pass 2's three prose edits held on re-read. No finding is wrong, duplicated or overreaching; nothing to delete. The one thing I could not verify live is the `GET //` crash because the server would not start in this sandbox, which is why f-0001 is 0.85 and not higher.
- **builder** (confidence 0.80) — Re-read every must and should recommendation for where, what and a checkable 'done'. All name a file and either the replacement expression or the markup, and end in an observable condition (for example page 1 of 25 matches returns 20 items, day 0 renders Sunday, 9780131103627 validates, Tab cycles inside the dialog). The effort tags are plausible: xs for the one-liners, s for modal.js and the static handler, m for the hold-fulfilment mechanism. Nothing needs another edit.
- **dreamer** (confidence 0.80) — Last sweep of SPEC rules against the finding set: 1 (f-0027), 2 (f-0011), 3 (f-0021), 4 holds, 5 (f-0017), 6 (f-0024, cap correct), 7 (f-0016, plus f-0019 for fulfilment), 8 holds (all /api/admin routes carry requireStaff), 9 (f-0033), 10 holds (f-0009 is memory growth, not the limit), 11 (f-0025), 12 (f-0049), 13 (f-0050), 14 (f-0041), 15 (f-0048), 16 (f-0053), 17 (f-0035), 18 (f-0038), 19 (f-0012), 20 (f-0013). Every rule is either covered by a finding or checked as correct; no rule is untouched and no file is without a finding. Nothing new to add: the remaining unexplored ground (no tests, no sign-in/seed data) is already recorded as the Dreamer's pass-1 reading and f-0007.
- **empath** (confidence 0.80) — Re-ranked once more by reach x stakes x recoverability and the order is unchanged: search paging and case (every visitor), inverted renewals (every borrower), ISBN weights (every staff add), fines (money), then keyboard and screen-reader blockers, then the crash on a malformed request target (largest stakes, narrow trigger). No severity or confidence moves; all open musts are at confidence 0.85 or higher, so the confidence floor is 0.

Resolution: no deltas.

## Ledger

58 deltas across 3 passes: 54 add, 4 edit.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 54 add | — |
| 2 | 4 edit | builder, skeptic |
| 3 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
