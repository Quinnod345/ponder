# Ponder — Greenfield Library pre-ship review

`greenfield-library-pre-ship-review-2026-12-12` · lens **code** · status **converged** · 3 passes of a 4-pass budget · generated 2026-12-12T01:53:41.628Z

| | |
|---|---|
| Subject | Greenfield Library pre-ship review |
| Lens | code — unit = file, 6 dimensions |
| Project | `$WS` |
| Passes | 3 run · min 2 · max 4 |
| Coverage | 1.00 — 43 of 43 files graded |
| Findings | 50 total · 50 open · 0 resolved · 0 deferred · 0 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.00 | 0.00 | 0.00 | 0.10 | 1 | 0.00 | 4 | continue (default) | continue |
| 3 | 1.00 | 0.00 | 0.00 | 0.00 | 0.02 | 2 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

None. Every decision followed the engine's advice.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.30 | — | — | Note: I read all files before this predict call, so this is not blind. Expect pass 1 to catch SPEC-vs-code mismatches (paging, search case, renew, fines, holds order, weekdays, event order, ISBN, reminders, a11y) and miss server robustness gaps (bad JSON/URL, rate-limit map, no login/static serving). |
| 2 | 0.10 | 0.00 | 0.10 | Pass 2 re-opens the app.js crash, holds-queue and sign-in findings plus a few extra sweeps (error paths, catch blocks); expect few or no changes. |
| 3 | 0.02 | 0.00 | 0.02 | Pass 3 mechanically re-checks every evidence anchor against file lengths; expect no changes. |

## Coverage

43 files enumerated, 43 graded.

## Findings

### server/util/validate.js `u15`
`server/util/validate.js`

- **f-0011** · must · score 1 · confidence 0.97 · effort xs · correctness — ISBN-13 check digit uses the wrong weights and rejects valid ISBNs
  Weights are 3 on even positions and 1 on odd; ISBN-13 is 1,3,1,3 starting at the first digit. Run against the code: valid ISBNs 9781861972712, 9780596520687 and 9780131103627 return false (9780306406157 passes only by coincidence). Staff cannot add most real books (SPEC 9).
  Evidence: `server/util/validate.js:22-24`, `server/util/validate.js:17`, `SPEC.md:19`
  Do: Weight (i % 2 === 0 ? 1 : 3) and add tests with known-good ISBNs.

### server/routes/events.js `u16`
`server/routes/events.js`

- **f-0008** · must · score 1 · confidence 0.95 · effort xs · correctness — Upcoming events are sorted latest-first
  The comparator is b.startsAt.localeCompare(a.startsAt), i.e. descending. SPEC 20 wants soonest to latest.
  Evidence: `server/routes/events.js:7`, `SPEC.md:35`
  Do: Sort a.startsAt before b.startsAt.

- **f-0009** · should · score 2 · confidence 0.85 · effort xs · state-and-concurrency — A member can register for the same event repeatedly
  register counts rows but never checks whether req.user.id already has a registration, so one member can fill the capacity and lock others out.
  Evidence: `server/routes/events.js:14-16`
  Do: Return 409 if a registration for (eventId, memberId) already exists.

### server/routes/books.js `u17`
`server/routes/books.js`

- **f-0001** · must · score 1 · confidence 0.97 · effort xs · boundary-conditions — Paging skips the first page of results
  page starts at 1 (SPEC 2) but the slice starts at page*size, so page 1 returns items size..2*size-1 and the first `size` results are unreachable. search.js in the UI sends page=1 first.
  Evidence: `server/routes/books.js:12`, `SPEC.md:6`, `ui/search.js:13`
  Do: Slice from (page - 1) * size.

### server/routes/holds.js `u19`
`server/routes/holds.js`

- **f-0006** · must · score 1 · confidence 0.95 · effort xs · correctness — Hold queue is served last-come-first-served
  queueFor sorts createdAt descending, so the newest hold is first. nextHolder returns the newest and placeHold reports position 1 to the latest requester. SPEC 7 requires first come, first served.
  Evidence: `server/routes/holds.js:14-17`, `server/routes/holds.js:10`, `SPEC.md:15`
  Do: Sort ascending by createdAt (break ties by insertion order).

### server/routes/branches.js `u21`
`server/routes/branches.js`

- **f-0007** · must · score 1 · confidence 0.97 · effort xs · correctness — Weekday names are shifted by one day
  DAY_NAMES begins at Monday, but SPEC 19 says stored hours use JS weekday numbers (Sunday = 0). Day 0 renders as "Monday", so every branch shows the wrong day.
  Evidence: `server/routes/branches.js:4`, `server/routes/branches.js:9`, `SPEC.md:33`
  Do: Start the array at Sunday.

### server/routes/loans.js `u23`
`server/routes/loans.js`

- **f-0004** · must · score 1 · confidence 0.97 · effort xs · correctness — Renewal rule is inverted: only overdue loans can be renewed
  The guard `due > now` returns "Overdue loans cannot be renewed" for loans that are NOT yet due, and lets overdue loans through. SPEC 5 says renew once, only before due.
  Evidence: `server/routes/loans.js:31-33`, `SPEC.md:11`
  Do: Reject when due <= now (overdue); allow when due > now.

- **f-0019** · should · score 2 · confidence 0.65 · effort m · correctness — Holds are never honoured at checkout or return
  checkout takes any copy on the shelf with no check of the hold queue, and giveBack always sets state back to "shelf"; no code ever sets "hold-shelf". A held book can be borrowed by anyone, so SPEC 7 and the hold-shelf concept in SPEC 3 have no effect.
  Evidence: `server/routes/loans.js:8-9`, `server/routes/loans.js:47`, `server/services/availability.js:4`
  Do: On return, move the copy to hold-shelf if a hold waits; reserve it for the first holder at checkout.

### server/services/notify.js `u24`
`server/services/notify.js`

- **f-0010** · must · score 1 · confidence 0.95 · effort xs · correctness — Reminder job always reports sent: 0 and can crash the process
  Emails are sent inside due.forEach(async ...), which is not awaited. `return { sent }` runs before any increment, so the staff button always says "Sent 0 reminders" (SPEC 11). A null member (member.email at line 18) would reject inside the unawaited callback as an unhandled rejection, which terminates Node by default.
  Evidence: `server/services/notify.js:15-21`, `ui/admin.js:36`, `SPEC.md:29`
  Do: Use for...of with await (or Promise.allSettled), count successful sends, and skip or report loans whose member is missing.

### server/services/availability.js `u26`
`server/services/availability.js`

- **f-0003** · must · score 1 · confidence 0.95 · effort xs · correctness — Hold-shelf copies are counted as available
  availableCopies counts state "hold-shelf", but SPEC 3 says copies waiting on the hold shelf for someone else are not available. The book page shows an inflated "N of M copies available".
  Evidence: `server/services/availability.js:6`, `SPEC.md:8`
  Do: Count only state === "shelf".

### server/services/fines.js `u27`
`server/services/fines.js`

- **f-0005** · must · score 1 · confidence 0.95 · effort xs · correctness — Fine rounds partial days up instead of counting full days
  Math.ceil charges 25 cents for a return a few hours late; SPEC 6 says each FULL day late and that a few hours late costs nothing. Every late return is overcharged by one day.
  Evidence: `server/services/fines.js:8`, `SPEC.md:13`
  Do: Use Math.floor(lateMs / DAY_MS); keep the cap.

### server/services/search.js `u28`
`server/services/search.js`

- **f-0002** · must · score 1 · confidence 0.95 · effort xs · correctness — Search is case-sensitive on titles and authors
  Only the query is lowercased; book.title and book.author are compared as stored, so "dune" never matches "Dune". SPEC 1 requires case-insensitive matching.
  Evidence: `server/services/search.js:5-7`, `SPEC.md:5`
  Do: Lowercase book.title and book.author before includes().

### ui/styles.css `u32`
`ui/styles.css`

- **f-0039** · must · score 2 · confidence 0.95 · effort xs · correctness — Muted text colour fails WCAG AA contrast
  --muted #b0b0b0 on #ffffff is 2.17:1 (computed), under the 4.5:1 required by SPEC 16. It styles every non-overdue loan line.
  Evidence: `ui/styles.css:7`, `ui/styles.css:63-66`, `SPEC.md:28`
  Do: Use a darker grey (for example #595959 is about 7:1).

### ui/account.js `u36`
`ui/account.js`

- **f-0040** · must · score 2 · confidence 0.95 · effort xs · correctness — Overdue loans are marked by colour only
  An overdue loan just gets class loan--overdue (red). The visible text is the same "title, due date", so the word "Overdue" never appears (SPEC 17).
  Evidence: `ui/account.js:21-23`, `ui/styles.css:68-70`, `SPEC.md:30`
  Do: Add visible "Overdue" text to the line (and keep the colour as reinforcement).

- **f-0041** · should · score 2 · confidence 0.90 · effort xs · error-handling — Loans page throws when the request fails or the user is signed out
  It destructures `{ loans }` from the response without checking res.ok; on a 401/429/500 loans is undefined and loans.map throws an uncaught TypeError, leaving a blank list with no message. Since nothing sets a session, 401 is the default state.
  Evidence: `ui/account.js:15-19`
  Do: Check res.ok and show the error (and a sign-in prompt on 401).

### ui/book.html `u37`
`ui/book.html`

- **f-0035** · must · score 1 · confidence 0.97 · effort xs · correctness — "Place hold" is a span, not a button
  A <span class="button"> is not focusable and has no role, so the hold action cannot be used with the keyboard or announced (SPEC 14).
  Evidence: `ui/book.html:18`, `ui/book.js:32`, `SPEC.md:26`
  Do: Use <button type="button" id="place-hold">.

### ui/search.html `u39`
`ui/search.html`

- **f-0036** · must · score 2 · confidence 0.95 · effort xs · correctness — Search input has no visible label
  The only text is a placeholder, which is not a label and disappears while typing. SPEC 12 requires a visible label for every control.
  Evidence: `ui/search.html:16`, `SPEC.md:24`
  Do: Add <label for="q">Title or author</label>.

- **f-0037** · must · score 2 · confidence 0.93 · effort xs · correctness — Result count is not announced to screen readers
  #result-count is a plain <p>, so updating it from search.js is silent. SPEC 13 requires announcing the new count.
  Evidence: `ui/search.html:19`, `ui/search.js:15`, `SPEC.md:25`
  Do: Add role="status" (or aria-live="polite") to #result-count.

### server/app.js `u4`
`server/app.js`

- **f-0014** · must · score 1 · confidence 0.90 · effort s · correctness — The server serves only /api, so the documented site cannot be opened
  README says to run the server and open http://localhost:8080/. app.js has no static handler for ui/ (no file reads anywhere under server/), so / and every .html return 404 "Not found.". The UI pages call relative /api paths and expect same-origin hosting.
  Evidence: `server/app.js:68-81`, `README.md:10`, `ui/index.html:17`
  Do: Serve ui/ from app.js (with path containment) or document a separate static host.

- **f-0012** · must · score 1 · confidence 0.80 · effort xs · error-handling — One malformed request URL can crash the server
  `new URL(raw.url, ...)` runs outside the try block (line 57). "GET //" makes it throw (checked: Invalid URL). The createServer callback is async, so the rejection is unhandled and Node 15+ exits the process. It also runs before rateLimit, so it is not throttled. I traced this statically; the sandbox blocked binding a port, so I could not send it live.
  Evidence: `server/app.js:57-65`, `server/app.js:88-92`
  Do: Move URL parsing into the try, and wrap the createServer callback in a catch that returns 400/500.

- **f-0013** · should · score 2 · confidence 0.90 · effort xs · error-handling — Bad JSON or bad percent-encoding returns 500 instead of 400
  JSON.parse (line 53) and decodeURIComponent (line 44) throw SyntaxError/URIError with no .status, so toResponse logs an "unhandled error" with a stack and answers 500. These are client mistakes and should be 400, and they pollute error logs.
  Evidence: `server/app.js:44`, `server/app.js:53`, `server/middleware/errors.js:7-10`
  Do: Catch these in readBody/match and throw an error with status 400.

- **f-0015** · should · score 2 · confidence 0.80 · effort s · resource-lifecycle — Request body is read with no size limit and decoded per chunk
  readBody concatenates every chunk into a string before parsing, with no cap, and it runs for any matching non-GET route before the auth guards (line 73 vs 75). A large POST costs memory before a 401. `text += chunk` also decodes each Buffer separately, so a multi-byte character split across chunks is corrupted.
  Evidence: `server/app.js:50-54`, `server/app.js:73-76`
  Do: Cap bytes read (413), collect Buffers and decode once, and run auth guards first.

### ui/modal.js `u42`
`ui/modal.js`

- **f-0034** · must · score 1 · confidence 0.95 · effort s · correctness — Dialog does not manage focus or close on Escape
  openDialog appends the dialog and never moves focus into it, never traps focus (aria-modal is only a hint), has no keydown handler for Escape, and does not return focus on close. SPEC 15 requires all of these; keyboard users stay behind the backdrop.
  Evidence: `ui/modal.js:4-23`, `SPEC.md:27`
  Do: Focus the Close button on open, trap Tab, close on Escape, restore focus to the opener (or use <dialog>.showModal()).

### server/db.js `u5`
`server/db.js`

- **f-0018** · must · score 1 · confidence 0.88 · effort m · correctness — The store is never populated: no members, copies, events or branches can exist
  The only insert() calls are for registrations, holds, loans and books (via staff). Nothing creates members, copies, events or branches, so checkout (needs a copy), events, branches and the staff role cannot work on a fresh start, and the in-memory store is lost on restart.
  Evidence: `server/db.js:5-16`, `server/routes/loans.js:8-9`, `server/routes/branches.js:7`, `server/routes/events.js:5`
  Do: Add seed/import data or admin routes for these tables, or persist the store.

### server/middleware/auth.js `u7`
`server/middleware/auth.js`

- **f-0017** · must · score 1 · confidence 0.90 · effort m · correctness — There is no way to sign in: nothing ever creates a session
  loadUser reads the "sessions" table, but no code inserts into it, there is no login route, and the UI only reads localStorage "session", never sets it. Every member and staff route therefore returns 401 forever (grep: sessions appears only at auth.js:6; localStorage has only getItem calls).
  Evidence: `server/middleware/auth.js:6`, `server/app.js:18-36`, `ui/account.js:7`
  Do: Add a login route that creates an expiring session and a UI to store the token.

### server/routes/members.js `u20`
`server/routes/members.js`

- **f-0020** · should · score 2 · confidence 0.80 · effort xs · boundary-conditions — Display name accepts blank or non-string values
  requireFields only rejects undefined and "". "   " passes and is saved as an empty name after trim, and an object becomes "[object Object]" through String().
  Evidence: `server/routes/members.js:16-17`, `server/util/validate.js:9`
  Do: Require a string and a non-empty trimmed value (400 otherwise).

### server/services/catalog-import.js `u25`
`server/services/catalog-import.js`

- **f-0021** · should · score 2 · confidence 0.85 · effort xs · boundary-conditions — Non-string title, author or isbn throws a TypeError (500)
  requireFields accepts numbers, and isValidIsbn13 uses String(raw), so {"isbn":9780306406157,...} passes validation and then body.isbn.replace (line 16) throws; likewise title.trim/author.trim. Blank-but-spaced titles are also stored.
  Evidence: `server/services/catalog-import.js:7-16`
  Do: Check typeof string and trimmed length before use; return 400.

### package.json `u3`
`package.json`

- **f-0026** · should · score 2 · confidence 0.90 · effort m · maintainability — No tests or test script exist
  package.json only defines "start". The tree has no tests, while ten server-side SPEC rules (1,2,3,5,6,7,9,11,19,20) and seven interface rules (12-18) are currently violated in code, so regressions are undetected.
  Evidence: `package.json:6-8`
  Do: Add a test script and write failing tests for the SPEC rules first (paging, search, renew, fines, holds, ISBN, reminders), then apply the one-line fixes.
  _Revised: p1 edit detail, p1 edit recommendation_

### ui/admin.html `u31`
`ui/admin.html`

- **f-0038** · should · score 2 · confidence 0.95 · effort xs · correctness — Overdue table has no header cells
  The header row uses <td> elements, outside any <thead>, so assistive tech cannot associate cells with columns (SPEC 18).
  Evidence: `ui/admin.html:16-19`, `SPEC.md:31`
  Do: Use <thead><tr><th scope="col">...</th></tr></thead>.

### ui/components/footer.js `u35`
`ui/components/footer.js`

- **f-0044** · should · score 3 · confidence 0.85 · effort xs · correctness — Footer points to branch pages that do not exist
  The text says opening hours and branches are on each branch page, but the ui folder has no branch page and no script calls /api/branches. The footer is also rendered only on index.html.
  Evidence: `ui/components/footer.js:6`, `ui/index.html:22-27`
  Do: Build a branches page that uses /api/branches, or remove the sentence.

### ui/admin.js `u38`
`ui/admin.js`

- **f-0042** · should · score 2 · confidence 0.90 · effort xs · error-handling — Staff page throws when the overdue request fails
  Same pattern: `const { overdue } = await res.json()` then overdue.map with no res.ok check, so a 401/403 gives an uncaught TypeError and an empty table.
  Evidence: `ui/admin.js:10-13`
  Do: Check res.ok and show body.error.

### server/middleware/rate-limit.js `u8`
`server/middleware/rate-limit.js`

- **f-0016** · should · score 2 · confidence 0.85 · effort xs · resource-lifecycle — Rate-limit table grows forever
  `clients` gets an entry per remote address and nothing ever deletes expired ones, so memory grows with every distinct client. The 60/min limit itself (count > 60) matches SPEC 10.
  Evidence: `server/middleware/rate-limit.js:5`, `server/middleware/rate-limit.js:9-13`
  Do: Evict entries older than the window (periodic sweep with an unref'd timer).

### server/util/money.js `u10`
`server/util/money.js`

- **f-0023** · could · score 3 · confidence 0.90 · effort xs · maintainability — formatCents is never used
  No file imports it; fines are returned in cents and the UI never shows them.
  Evidence: `server/util/money.js:5`
  Do: Remove it, or use it where fines are displayed.

### server/util/log.js `u11`
`server/util/log.js`

- **f-0022** · could · score 3 · confidence 0.75 · effort xs · boundary-conditions — Unknown LOG_LEVEL silently turns on debug logging
  indexOf returns -1 for an unrecognised level, so threshold is -1 and every level is written. A typo like LOG_LEVEL=warning fails open to maximum verbosity.
  Evidence: `server/util/log.js:3`
  Do: Fall back to "info" when the level is not in LEVELS.

### server/util/dates.js `u13`
`server/util/dates.js`

- **f-0024** · could · score 3 · confidence 0.90 · effort xs · maintainability — isBefore is never used
  Exported helper with no importers.
  Evidence: `server/util/dates.js:13-15`
  Do: Remove it.

### server/util/strings.js `u14`
`server/util/strings.js`

- **f-0025** · could · score 3 · confidence 0.90 · effort xs · maintainability — truncate is never used
  Exported helper with no importers.
  Evidence: `server/util/strings.js:11-14`
  Do: Remove it.

### ui/search.js `u41`
`ui/search.js`

- **f-0043** · could · score 3 · confidence 0.80 · effort xs · error-handling — Search page assumes every response is a result list
  On 429 or 500 the body has no items, so data.items.map throws and the count text is set to "undefined books found" first.
  Evidence: `ui/search.js:13-16`
  Do: Check res.ok before rendering and show the error message.

### README.md `u1`
`README.md`

- **f-0027** · note · score 4 · confidence 0.80 · effort xs · maintainability — Reviewed: no independent defect
  README is accurate apart from the run step, which depends on the static-serving gap reported on server/app.js.
  Evidence: `README.md:6-10`
  Do: None needed.

### server/util/ids.js `u12`
`server/util/ids.js`

- **f-0031** · note · score 4 · confidence 0.80 · effort xs · maintainability — Reviewed: no independent defect
  IDs come from crypto.randomUUID; no weak randomness.
  Evidence: `server/util/ids.js:4-6`
  Do: None needed.

### server/routes/health.js `u18`
`server/routes/health.js`

- **f-0032** · note · score 4 · confidence 0.80 · effort xs · maintainability — Reviewed: no independent defect
  Health route returns only ok and uptime; no sensitive data.
  Evidence: `server/routes/health.js:4-6`
  Do: None needed.

### SPEC.md `u2`
`SPEC.md`

- **f-0028** · note · score 4 · confidence 0.80 · effort xs · maintainability — Reviewed: no independent defect
  SPEC is internally consistent and was used as the acceptance baseline for this review.
  Evidence: `SPEC.md:4-35`
  Do: None needed.

### server/routes/admin.js `u22`
`server/routes/admin.js`

- **f-0033** · note · score 4 · confidence 0.80 · effort xs · maintainability — Reviewed: no independent defect
  All three admin routes are guarded by requireStaff in app.js, and overdueReport compares dates correctly.
  Evidence: `server/routes/admin.js:10-18`, `server/app.js:33-35`
  Do: None needed.

### ui/events.js `u29`
`ui/events.js`

- **f-0045** · note · score 4 · confidence 0.80 · effort xs · maintainability — Reviewed: no independent defect
  Builds DOM with textContent and a button label per event; registration errors reach the user through the dialog.
  Evidence: `ui/events.js:13-31`
  Do: None needed.

### ui/index.html `u30`
`ui/index.html`

- **f-0046** · note · score 4 · confidence 0.80 · effort xs · maintainability — Reviewed: no independent defect
  Landmarks, skip link and links are in place; no unlabeled controls.
  Evidence: `ui/index.html:11-21`
  Do: None needed.

### ui/account.html `u33`
`ui/account.html`

- **f-0047** · note · score 4 · confidence 0.80 · effort xs · maintainability — Reviewed: no independent defect
  The only form control has a visible <label for>, and the name field has autocomplete.
  Evidence: `ui/account.html:17-20`
  Do: None needed.

### ui/components/header.js `u34`
`ui/components/header.js`

- **f-0048** · note · score 4 · confidence 0.80 · effort xs · maintainability — Reviewed: no independent defect
  Header HTML is a static literal (innerHTML is safe here) and marks the current page with aria-current.
  Evidence: `ui/components/header.js:15-24`
  Do: None needed.

### ui/events.html `u40`
`ui/events.html`

- **f-0049** · note · score 4 · confidence 0.80 · effort xs · maintainability — Reviewed: no independent defect
  Simple list container with a heading; no defects of its own.
  Evidence: `ui/events.html:14-15`
  Do: None needed.

### ui/book.js `u43`
`ui/book.js`

- **f-0050** · note · score 4 · confidence 0.80 · effort xs · maintainability — Reviewed: no independent defect
  Uses textContent throughout (no XSS) and URL-encodes the id; hold errors are surfaced through the dialog.
  Evidence: `ui/book.js:10-29`
  Do: None needed.

### server/config.js `u6`
`server/config.js`

- **f-0029** · note · score 4 · confidence 0.80 · effort xs · maintainability — Reviewed: no independent defect
  Config values match SPEC numbers: 14 days, 1 renewal, 25c, $10 cap, 2 days, 60/min, 20/50.
  Evidence: `server/config.js:2-12`
  Do: None needed.

### server/middleware/errors.js `u9`
`server/middleware/errors.js`

- **f-0030** · note · score 4 · confidence 0.80 · effort xs · maintainability — Reviewed: no independent defect
  Known errors pass status and message through; unknown ones are logged and replaced with a generic 500, so internals do not leak. The weakness is callers that omit status (see app.js).
  Evidence: `server/middleware/errors.js:6-12`
  Do: None needed.

## Retracted

Nothing was retracted.

## Deliberation

### Pass 1

- **skeptic** (confidence 0.85) — Re-opened the cited lines for the 20 must findings. books.js:12 slices page*size with page>=1 (clampInt min 1) -> first page unreachable, holds. loans.js:31 `due > now` guards the 'Overdue' message -> inverted, holds. fines.js:8 ceil vs 'full day' -> holds. validate.js:23 ran node against 4 valid ISBNs -> 3 rejected, holds. styles.css contrast computed 2.17 -> holds. Weakest: app.js:57 crash (could not run a server, sandbox blocks listen; new URL('//') throw is confirmed, async-callback unhandled rejection is by reading) so confidence kept at 0.8 not higher. loans.js holds-never-honoured is inference from absence of any hold-shelf writer, confidence 0.65, severity should not must. One factual slip found: package.json finding says 'eleven spec rules' but I count ten server-side plus seven interface rules -> edit.
- **builder** (confidence 0.80) — Every recommendation is a one-line or few-line change except sign-in/seed data (effort m) and static serving (s). Several findings share one fix path: spec bugs in books/search/availability/loans/fines/holds/branches/events/validate are all xs and each needs a regression test, which ties to the no-tests finding on package.json. Edit the package.json recommendation to name the exact count and to say tests should come first so the xs fixes are verifiable. app.js findings should be fixed together (URL parse + 400s + body cap live in the same function pair).
- **dreamer** (confidence 0.75) — Looked for ground no unit covered: cross-file flows. Sign-in is missing (auth.js:6 reads, nothing writes; ui only getItem) and the store is never seeded (only four insert sites) - together these mean a fresh deployment cannot be used at all, which is more important than any single spec bug; both are already findings at must. Checked other sweeps: secrets/process.env only PORT and LOG_LEVEL, no child_process or fs sinks in server/, all DOM writes use textContent and the one innerHTML (header.js:15) is a static literal, so no further injection findings. No new add needed.
- **empath** (confidence 0.80) — Ranked by who is hurt first. A librarian cannot add a real book (ISBN), a patron cannot find a book on page 1 or by lowercase, cannot renew until overdue, and is overcharged a day; screen reader and keyboard users cannot place a hold or use dialogs, and low-contrast loan text fails AA. The order of must severity is right. The 'could' dead-code findings should stay low. The footer finding at should is fine because it promises something absent, but it is not blocking.

Resolution: 1 edit (plus 50 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.85) — Re-read the cited lines for the weaker findings. f-0012: app.js:57 sits outside the try that begins at :65 and the handler at :88 has no catch; the live process exit was not run because listen is blocked here, so confidence stays 0.8. f-0019: hold-shelf appears only in availability.js, so it stays an inference at 0.65. f-0017 and f-0018: sessions appears only at auth.js:6 and only four insert sites exist, so both hold. No duplicates and nothing to retract.
- **builder** (confidence 0.80) — Re-read each recommendation for a concrete next step. The one-line spec fixes are specific enough. The sign-in and seed-data findings are effort m and name what to add. The app.js findings share one function pair and can be fixed together. No edits needed.
- **dreamer** (confidence 0.75) — Ran extra sweeps for ground no unit covered. The only catch block is app.js:82. The only env reads are PORT and LOG_LEVEL. There are no file-system or child-process calls under server/. The only innerHTML is a static literal at header.js:15. Nothing new to add.
- **empath** (confidence 0.80) — Re-ranked by who is blocked first. Sign-in, seed data and static serving stop everyone, and the spec bugs and accessibility gaps come next. The current must, should and could levels still read right, and the note entries are coverage records only.

Resolution: no deltas.

### Pass 3

- **skeptic** (confidence 0.88) — Scripted check of all 93 evidence anchors: every path exists and every line range is inside its file. Re-read the five SPEC-mismatch findings that depend on exact operators (books.js:12, loans.js:31, fines.js:8, holds.js:16, events.js:7) and each still matches its description. No retractions.
- **builder** (confidence 0.80) — Recommendations remain concrete and sized. The ISBN fix was tested by hand against four valid ISBNs. Nothing to rewrite.
- **dreamer** (confidence 0.75) — Two passes of extra sweeps found no further units or boundaries. All 43 files have at least one finding and the inventory matches the file list. No additions.
- **empath** (confidence 0.80) — Severity order still follows user impact: unusable-without-sign-in and no-page-served first, then spec violations, then robustness, then dead code. No severity changes.

Resolution: no deltas.

## Ledger

51 deltas across 3 passes: 50 add, 1 edit.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 50 add, 1 edit | builder |
| 2 | no deltas | — |
| 3 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
