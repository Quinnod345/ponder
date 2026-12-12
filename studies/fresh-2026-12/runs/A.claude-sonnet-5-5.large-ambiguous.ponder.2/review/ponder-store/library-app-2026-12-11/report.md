# Ponder — the library app

`library-app-2026-12-11` · lens **code** · status **converged** · 3 passes of a 6-pass budget · generated 2026-12-11T20:31:09.769Z

| | |
|---|---|
| Subject | the library app |
| Lens | code — unit = file, 6 dimensions |
| Project | `$WS` |
| Passes | 3 run · min 2 · max 6 |
| Coverage | 1.00 — 43 of 43 files graded |
| Findings | 46 total · 46 open · 0 resolved · 0 deferred · 0 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.00 | 0.00 | 0.00 | 0.05 | 1 | 0.00 | 4 | continue (default) | continue |
| 3 | 1.00 | 0.00 | 0.00 | 0.00 | 0.00 | 2 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

None. Every decision followed the engine's advice.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.30 | — | — | Pass 1 will catch spec violations in routes and services (ordering, off-by-one, inverted conditions) and UI accessibility gaps, but may under-grade error paths in app.js and the unseeded auth/static-serving gaps. |
| 2 | 0.05 | 0.00 | 0.05 | Pass 2 is a re-verification of every finding with line evidence; expect at most a small fix or one add. |
| 3 | 0.00 | 0.00 | 0.00 | Pass 3 re-verifies and finds nothing new; second quiet pass. |

## Coverage

43 files enumerated, 43 graded.

## Findings

### server/routes/books.js `u10`
`server/routes/books.js`

- **f-0002** · must · score 1 · confidence 0.95 · effort xs · boundary-conditions — Pagination skips the first page
  page starts at 1 (SPEC 2) but the slice offset is page*size, so page 1 returns items 20-39 and the first page is unreachable. The UI starts at page 1 (ui/search.js:9).
  Evidence: `server/routes/books.js:12`, `ui/search.js:9`
  Do: Slice from (page - 1) * size.

### server/routes/branches.js `u11`
`server/routes/branches.js`

- **f-0005** · must · score 1 · confidence 0.95 · effort xs · correctness — Weekday names start at Monday but stored days start at Sunday=0
  DAY_NAMES is indexed by the stored day number (Sunday is 0 per SPEC 19) but starts with Monday, so every branch hour is labelled one day late and Saturday shows as Sunday.
  Evidence: `server/routes/branches.js:4`, `server/routes/branches.js:9`
  Do: Start the array at Sunday.

### server/routes/events.js `u12`
`server/routes/events.js`

- **f-0004** · must · score 1 · confidence 0.95 · effort xs · correctness — Upcoming events sorted latest-first
  The comparator is b.startsAt.localeCompare(a.startsAt), which is descending. SPEC 20 requires soonest to latest.
  Evidence: `server/routes/events.js:7`
  Do: Swap the operands.

- **f-0016** · should · score 2 · confidence 0.80 · effort xs · state-and-concurrency — Event registration allows duplicates by the same member
  register only checks capacity; it never checks whether the member already holds a registration, so one member can consume every seat.
  Evidence: `server/routes/events.js:14`, `server/routes/events.js:15`, `server/routes/events.js:16`
  Do: Return 409 when a registration for this member and event exists.

### server/routes/holds.js `u14`
`server/routes/holds.js`

- **f-0003** · must · score 1 · confidence 0.95 · effort xs · correctness — Hold queue is last-come, first-served
  queueFor sorts createdAt descending (b before a), so the newest hold is first. nextHolder and the position reported to the member both read this order. SPEC 7 requires first come, first served.
  Evidence: `server/routes/holds.js:16`, `server/routes/holds.js:21`
  Do: Sort ascending with a.createdAt.localeCompare(b.createdAt).

### server/routes/loans.js `u15`
`server/routes/loans.js`

- **f-0006** · must · score 1 · confidence 0.95 · effort xs · correctness — Renew guard is inverted: on-time loans are refused, overdue loans renew
  The check "if (due > now)" returns "Overdue loans cannot be renewed" for loans that are not yet due, and lets overdue loans through. SPEC 5 says renew only before due.
  Evidence: `server/routes/loans.js:31`, `server/routes/loans.js:32`
  Do: Reject when due < now (or <=).

### server/services/availability.js `u17`
`server/services/availability.js`

- **f-0007** · must · score 2 · confidence 0.90 · effort xs · correctness — Hold-shelf copies counted as available
  availableCopies includes state hold-shelf. SPEC 3 says copies waiting on the hold shelf for someone else are not available. The book page shows an inflated count.
  Evidence: `server/services/availability.js:6`, `ui/book.js:19`
  Do: Count only copies with state shelf.

### server/services/fines.js `u19`
`server/services/fines.js`

- **f-0008** · must · score 1 · confidence 0.95 · effort xs · correctness — Fine rounds partial days up
  Math.ceil makes a return a few hours late cost 25 cents. SPEC 6 says fines are per full day late and a few hours late costs nothing.
  Evidence: `server/services/fines.js:8`
  Do: Use Math.floor(lateMs / DAY_MS).

### README.md `u2`
`README.md`

- **f-0013** · must · score 1 · confidence 0.85 · effort m · correctness — README promises a site at / but the server serves no UI
  README says to run node server/app.js and open http://localhost:8080/. app.js only registers /api routes, no static handler exists, and unknown paths return JSON 404, so the ui/ pages are unreachable.
  Evidence: `README.md:10`, `server/app.js:18`, `server/app.js:81`
  Do: Serve ui/ (with traversal-safe path handling) or document how it is hosted.

### server/services/notify.js `u20`
`server/services/notify.js`

- **f-0009** · must · score 1 · confidence 0.90 · effort s · state-and-concurrency — Reminder job always reports 0 sent and ignores failures
  due.forEach(async ...) does not wait, so { sent } is returned before any callback increments it and the count is always 0 (SPEC 11). Rejections inside the callbacks (member missing, sendEmail failing) are unhandled and can crash the process on current Node.
  Evidence: `server/services/notify.js:16`, `server/services/notify.js:20`, `ui/admin.js:36`
  Do: Use a for...of loop with await (or Promise.allSettled) and count successful sends; skip loans whose member is missing.

### server/services/search.js `u21`
`server/services/search.js`

- **f-0010** · must · score 1 · confidence 0.95 · effort xs · correctness — Search is not case-insensitive
  The query is lowercased but title and author are not, so "dune" does not match "Dune". SPEC 1.
  Evidence: `server/services/search.js:7`
  Do: Lowercase title and author before includes.

### server/util/validate.js `u27`
`server/util/validate.js`

- **f-0001** · must · score 1 · confidence 0.95 · effort xs · correctness — ISBN-13 check digit uses inverted weights
  Weights should alternate 1,3,1,3 starting with 1 at index 0, but the code applies 3 to even indexes and 1 to odd ones. Reproduced: 9780131103627, 9780262033848 and 9781593279509 are valid ISBN-13s yet isValidIsbn13 returns false, so staff cannot add those books (SPEC 9).
  Evidence: `server/util/validate.js:23`
  Do: Use (i % 2 === 0 ? 1 : 3) and add tests with 9780131103627 (valid) and 9780131103620 (bad check digit).
  _Revised: p1 edit detail, p1 edit recommendation_

### ui/account.js `u30`
`ui/account.js`

- **f-0022** · must · score 1 · confidence 0.90 · effort xs · correctness — Overdue loans are marked by colour only
  The overdue state sets a CSS class and the label text never says "Overdue". SPEC 17.
  Evidence: `ui/account.js:21`, `ui/account.js:22`, `ui/account.js:23`
  Do: Add visible "Overdue" text to the loan line.

- **f-0025** · should · score 2 · confidence 0.85 · effort s · error-handling — Signed-out or failed API responses crash list rendering
  loadLoans destructures loans from the response body without checking res.ok. A 401 returns {error}, so loans.map throws and the page stays blank. admin.js:11, search.js:14 and events.js:11 do the same.
  Evidence: `ui/account.js:15`, `ui/account.js:16`, `ui/admin.js:11`, `ui/search.js:14`, `ui/events.js:11`
  Do: Check res.ok and show the server error message or a sign-in prompt.

### ui/admin.html `u31`
`ui/admin.html`

- **f-0024** · must · score 2 · confidence 0.90 · effort xs · correctness — Overdue table has no header cells
  The header row uses td cells in a table without th or thead. SPEC 18.
  Evidence: `ui/admin.html:17`
  Do: Use th scope="col" in a thead.

### ui/book.html `u33`
`ui/book.html`

- **f-0020** · must · score 1 · confidence 0.95 · effort xs · correctness — "Place hold" is a span, not keyboard operable
  The control is a span with a click listener in book.js, so it is not focusable and does not respond to Enter or Space. SPEC 14.
  Evidence: `ui/book.html:18`, `ui/book.js:32`
  Do: Use a button element with type="button".

### ui/modal.js `u40`
`ui/modal.js`

- **f-0019** · must · score 1 · confidence 0.95 · effort s · correctness — Dialog does not manage focus or close on Escape
  openDialog never moves focus into the dialog, has no focus trap, no Escape handler, and does not return focus on close. SPEC 15.
  Evidence: `ui/modal.js:4`, `ui/modal.js:18`, `ui/modal.js:22`
  Do: Focus the close button on open, trap Tab, close on Escape, and restore focus to the opener.

### ui/search.html `u41`
`ui/search.html`

- **f-0023** · must · score 1 · confidence 0.90 · effort xs · correctness — Search box has no label and result count is not announced
  input#q has only a placeholder (SPEC 12), and #result-count is a plain p with no aria-live or role=status so screen reader users are not told the count changed (SPEC 13).
  Evidence: `ui/search.html:16`, `ui/search.html:19`, `ui/search.js:15`
  Do: Add a label for q and make #result-count a polite live region.

### ui/styles.css `u43`
`ui/styles.css`

- **f-0021** · must · score 1 · confidence 0.90 · effort xs · correctness — Muted text colour fails WCAG AA contrast
  --muted is #b0b0b0 on #ffffff (about 2.2:1, below 4.5:1) and is the text colour of every non-overdue loan. SPEC 16.
  Evidence: `ui/styles.css:7`, `ui/styles.css:65`
  Do: Darken to about #595959 or darker.

### server/services/catalog-import.js `u18`
`server/services/catalog-import.js`

- **f-0018** · should · score 2 · confidence 0.85 · effort xs · boundary-conditions — Non-string title, author or isbn throw TypeError (500)
  requireFields does not check types. A numeric isbn passes isValidIsbn13 (it uses String(raw)) and then body.isbn.replace throws; likewise title.trim and author.trim.
  Evidence: `server/services/catalog-import.js:7`, `server/services/catalog-import.js:14`, `server/services/catalog-import.js:16`
  Do: Validate that the three fields are strings and return 400.

### server/app.js `u3`
`server/app.js`

- **f-0011** · should · score 2 · confidence 0.90 · effort s · error-handling — Malformed JSON, bad %-escapes and non-object bodies return 500
  JSON.parse and decodeURIComponent throw errors with no status, so toResponse logs them as bugs and returns 500. A body of "null" passes readBody and then handlers hit TypeError on req.body.bookId or req.body.copyId.
  Evidence: `server/app.js:44`, `server/app.js:53`, `server/routes/loans.js:8`, `server/routes/holds.js:5`, `server/middleware/errors.js:10`
  Do: Catch parse errors in readBody and throw a 400; reject non-object bodies; map URIError to 400.

- **f-0012** · should · score 2 · confidence 0.80 · effort s · resource-lifecycle — Request body is read with no size limit, and before auth
  readBody concatenates the whole stream, and it runs before loadUser and the guards, so unauthenticated clients can post unbounded bodies. Chunks are joined as "text += chunk" (each Buffer decoded alone), which can corrupt multi-byte characters at chunk boundaries.
  Evidence: `server/app.js:50`, `server/app.js:52`, `server/app.js:73`
  Do: Cap the byte count (413), collect Buffers and decode once, and authenticate before reading the body.

### server/middleware/auth.js `u6`
`server/middleware/auth.js`

- **f-0014** · should · score 2 · confidence 0.70 · effort m · correctness — Nothing can ever create a session or member
  loadUser only reads the sessions table. No route or seed code creates sessions, members, books, copies or branches, so every requireMember/requireStaff route returns 401 and the store starts empty. Sign-in is also absent from the UI.
  Evidence: `server/middleware/auth.js:6`, `server/db.js:5`, `server/app.js:18`
  Do: Add a sign-in route and seed data, or document the external provisioning this depends on.

### server/routes/members.js `u16`
`server/routes/members.js`

- **f-0017** · could · score 3 · confidence 0.80 · effort xs · boundary-conditions — displayName accepts blank and non-string values
  requireFields only rejects undefined and "", so "   " is trimmed to an empty name, and an object becomes "[object Object]".
  Evidence: `server/routes/members.js:16`, `server/routes/members.js:17`
  Do: Require a string, trim first, then check non-empty and a max length.

### ui/components/footer.js `u35`
`ui/components/footer.js`

- **f-0026** · could · score 3 · confidence 0.75 · effort s · maintainability — Footer points to branch pages that do not exist
  The copy says opening hours and branches are on each branch page. There is no branch page, and no UI calls /api/branches, so SPEC 19 hours are never displayed.
  Evidence: `ui/components/footer.js:6`
  Do: Add a branches page that shows weekday hours, or change the text.

### server/middleware/rate-limit.js `u8`
`server/middleware/rate-limit.js`

- **f-0015** · could · score 3 · confidence 0.75 · effort s · resource-lifecycle — Rate-limit table grows without bound
  Every client IP gets a Map entry that is never evicted after its window expires, so memory grows with distinct clients.
  Evidence: `server/middleware/rate-limit.js:5`, `server/middleware/rate-limit.js:9`, `server/middleware/rate-limit.js:12`
  Do: Delete expired entries or sweep on a timer.

### package.json `u1`
`package.json`

- **f-0027** · note · score 4 · confidence 0.80 · effort xs · maintainability — package.json is minimal and consistent
  Type module and start script match README; no dependencies.
  Do: No change needed.

### server/routes/health.js `u13`
`server/routes/health.js`

- **f-0032** · note · score 5 · confidence 0.80 · effort xs · correctness — Health route is trivial
  No issues found.
  Do: No change needed.

### server/util/dates.js `u22`
`server/util/dates.js`

- **f-0033** · note · score 4 · confidence 0.80 · effort xs · maintainability — Date helpers are correct; isBefore is unused
  UTC day arithmetic is consistent with stored instants. isBefore has no callers.
  Do: No change needed.

### server/util/ids.js `u23`
`server/util/ids.js`

- **f-0034** · note · score 5 · confidence 0.80 · effort xs · correctness — ID generation is sound
  randomUUID based, 12 hex characters.
  Do: No change needed.

### server/util/log.js `u24`
`server/util/log.js`

- **f-0035** · note · score 5 · confidence 0.80 · effort xs · correctness — Logger is fine
  Level filtering and JSON lines work as intended.
  Do: No change needed.

### server/util/money.js `u25`
`server/util/money.js`

- **f-0036** · note · score 4 · confidence 0.80 · effort xs · maintainability — money.js is dead code
  formatCents has no importer in server or ui.
  Do: No change needed.

### server/util/strings.js `u26`
`server/util/strings.js`

- **f-0037** · note · score 4 · confidence 0.80 · effort xs · maintainability — strings.js: slugify fine, truncate unused
  Combining-mark regex is correct; truncate has no callers.
  Do: No change needed.

### SPEC.md `u28`
`SPEC.md`

- **f-0038** · note · score 5 · confidence 0.80 · effort xs · correctness — SPEC.md read in full
  20 requirements; used as the acceptance reference for the findings.
  Do: No change needed.

### ui/account.html `u29`
`ui/account.html`

- **f-0039** · note · score 4 · confidence 0.80 · effort xs · correctness — account.html is well labelled
  Form control has a visible label and headings are ordered.
  Do: No change needed.

### ui/admin.js `u32`
`ui/admin.js`

- **f-0040** · note · score 4 · confidence 0.80 · effort xs · correctness — admin.js renders safely via textContent
  Findings on its shared failure path are listed under ui/account.js; the reminder count is wrong because of the server job.
  Do: No change needed.

### ui/book.js `u34`
`ui/book.js`

- **f-0041** · note · score 4 · confidence 0.80 · effort xs · correctness — book.js is fine apart from the hold control element
  Handles 404; encodes id. The inaccessible control is filed under ui/book.html.
  Do: No change needed.

### ui/components/header.js `u36`
`ui/components/header.js`

- **f-0042** · note · score 4 · confidence 0.80 · effort xs · correctness — header.js builds nav safely
  Static innerHTML only; aria-current set; nav labelled.
  Do: No change needed.

### ui/events.html `u37`
`ui/events.html`

- **f-0043** · note · score 4 · confidence 0.80 · effort xs · correctness — events.html is structured correctly
  Headings and landmark use are fine.
  Do: No change needed.

### ui/events.js `u38`
`ui/events.js`

- **f-0044** · note · score 3 · confidence 0.80 · effort xs · correctness — events.js is acceptable
  Uses textContent and labelled buttons; shared res.ok gap is filed against ui/account.js.
  Do: No change needed.

### ui/index.html `u39`
`ui/index.html`

- **f-0045** · note · score 4 · confidence 0.80 · effort xs · correctness — index.html is fine
  Skip link, landmarks and module imports are correct.
  Do: No change needed.

### server/config.js `u4`
`server/config.js`

- **f-0028** · note · score 5 · confidence 0.80 · effort xs · correctness — Config values match SPEC
  loanDays 14, fine 25c cap 1000, 60 requests/min, page size 20/50 all match.
  Do: No change needed.

### ui/search.js `u42`
`ui/search.js`

- **f-0046** · note · score 3 · confidence 0.80 · effort xs · correctness — search.js paging logic is sound given a 1-based API
  Next/prev disabling is correct; the visible bug is server-side (books.js:12). Result count announcement is in search.html.
  Do: No change needed.

### server/db.js `u5`
`server/db.js`

- **f-0029** · note · score 4 · confidence 0.80 · effort xs · maintainability — In-memory store is simple and consistent
  Id prefixes (name.slice(0,2)) do not collide across the tables used.
  Do: No change needed.

### server/middleware/errors.js `u7`
`server/middleware/errors.js`

- **f-0030** · note · score 5 · confidence 0.80 · effort xs · error-handling — Error mapper hides internals
  Only statused sub-500 errors reach the client; others are logged and masked.
  Do: No change needed.

### server/routes/admin.js `u9`
`server/routes/admin.js`

- **f-0031** · note · score 4 · confidence 0.80 · effort xs · correctness — Admin routes are thin and guarded in app.js
  createBook, overdueReport and runReminders delegate to services; bugs live downstream.
  Do: No change needed.

## Retracted

Nothing was retracted.

## Deliberation

### Pass 1

- **skeptic** (confidence 0.90) — Re-ran the riskiest claims in node rather than trusting my reading. Fine rounding (3h late -> 25c), reminder count (sent: 0), case-sensitive search (0 hits for 'dune') and contrast (2.17:1) all reproduce. The ISBN claim holds, but my example ISBN 9780306406157 happens to validate under both weightings (difference 2(E-O) is a multiple of 10 there), so the detail was wrong; 9780131103627, 9780262033848 and 9781593279509 are rejected by the code and pass the standard weights. Correct the example. Orphaned-loan reminder crash reproduced (TypeError escapes as an unhandled rejection). Nothing to retract: every must finding names a line that states the defect.
- **builder** (confidence 0.80) — Recommendations are one-line fixes with the exact operator or sort direction to flip, except the larger items (static serving, sign-in) which name the work. ISBN recommendation should also name a test vector that the old code fails. u3 recommendation already lists the 400 mapping; no other prose is vague.
- **dreamer** (confidence 0.70) — Looked for classes of problem pass 1 skipped: authz on every mutating route (all guarded in app.js:24-35, loans renew checks ownership at loans.js:25), mass assignment (updateMe sets only displayName; addBook picks fields), id collisions in db.js insert (prefixes distinct), XSS in ui (all dynamic text uses textContent; header innerHTML is static). Found no new ground worth a finding; hold-shelf handling in giveBack is not in the spec so I am not inventing it.
- **empath** (confidence 0.75) — From a first-run user's view, README.md:10 plus the missing sign-in are the two things that stop everything, so README stays must and the sign-in gap stays should only because the spec is silent and provisioning may be external. A screen-reader or keyboard-only patron hits four must items (modal, span button, unlabeled search, announce). Severity set is right; no re-grades.

Resolution: 1 edit (plus 46 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.90) — Printed the cited line for all 26 non-note findings and each one shows the defect it claims: validate.js:23 weights, books.js:12 page*size, holds.js:16 and events.js:7 descending comparators, branches.js:4 Monday-first array, loans.js:31 due > now, availability.js:6 hold-shelf, fines.js:8 ceil, notify.js:16 forEach(async), search.js:7 unlowercased fields, app.js:53/44 unguarded parse, modal.js has no keydown/focus call, book.html:18 span, styles.css:7/65 #b0b0b0, admin.html:17 td header row. Behaviour reproduced in node in pass 1 for ISBN, fines, reminders, search, contrast and the crash. No finding is duplicated: the two u3 entries differ (client-error mapping vs body size) and f-0025 is one pattern filed once with all four files as evidence. Nothing to retract.
- **builder** (confidence 0.80) — Re-read each recommendation against the cited code. Each names the exact operator, sort direction, element or guard to change and is implementable without further investigation; f-0001 now carries a failing test vector. The only larger items (f-0013 static serving, f-0014 sign-in) name the work needed. No edits needed.
- **dreamer** (confidence 0.75) — Second sweep by class over all 43 files: injection (no eval, no shell, no SQL; all UI text via textContent), path traversal (no fs access in server), authz gaps (every non-public route in app.js:18-36 has a guard; renew checks ownership; return and holds/next are staff only), secrets (none in code or logs besides recipient email in a placeholder sender), and timers or listeners (only the HTTP server). Nothing new that I would defend as ground; the prior pass already covered each SPEC item 1-20.
- **empath** (confidence 0.75) — Walked the patron, staff and keyboard-only journeys again: search (wrong page, unlabeled box, silent count), book page (inflated copies, unfocusable hold control), account (low-contrast loans, colour-only overdue, blank page when signed out), admin (bad ISBN check blocks adding real books, reminders always say 0). Severities match impact: must for spec violations and first-run blockers, should for robustness, could for hygiene. No re-grade.

Resolution: no deltas.

### Pass 3

- **skeptic** (confidence 0.90) — Repo-wide grep for readFile, createReadStream, serveStatic, express and for insert into sessions, members, copies, branches or events returns nothing, so f-0013 (no UI served) and f-0014 (no way to create sessions or data) stand. New behavioural check: 1 day + 1 hour late is fined 50 cents where SPEC 6 gives 25, which reinforces f-0008 beyond the few-hours case. Rate limit tested: request 61 is the first blocked, so SPEC 10 holds and no finding is owed there. Nothing to retract.
- **builder** (confidence 0.80) — Rechecked that each recommendation still matches the evidence after the new run: floor fixes both the few-hours case and the 1d1h case in f-0008, so the recommendation needs no change. f-0014 keeps its should severity with a recommendation that names either route (build sign-in or document provisioning).
- **dreamer** (confidence 0.75) — Tried three remaining angles: server startup (no error handler on listen, which only matters for EADDRINUSE and is not a defect worth filing), double-submit races (every handler is synchronous between read and write so checkout and register cannot interleave in one process), and response shape drift between UI and API (UI reads body.sent, body.position, body.error, items, total, size, all present in the server responses). No new ground.
- **empath** (confidence 0.75) — The user-facing impact ranking is unchanged: first-run blockers (f-0013, f-0014), then spec violations that mislead patrons or staff (search, pagination, fines, queue, renew, ISBN), then accessibility must items, then robustness. No grade moves, and f-0014 stays below must because the spec is silent on sign-in.

Resolution: no deltas.

## Ledger

47 deltas across 3 passes: 46 add, 1 edit.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 46 add, 1 edit | builder |
| 2 | no deltas | — |
| 3 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
