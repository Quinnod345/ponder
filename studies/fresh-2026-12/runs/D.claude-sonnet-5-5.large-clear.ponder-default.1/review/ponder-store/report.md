# Ponder — Greenfield Library before ship

`greenfield-library-before-ship-2026-12-11-2` · lens **code** · status **converged** · 4 passes of a 6-pass budget · generated 2026-12-11T18:53:00.346Z

| | |
|---|---|
| Subject | Greenfield Library before ship |
| Lens | code — unit = file, 6 dimensions |
| Project | `$WS` |
| Passes | 4 run · min 2 · max 6 |
| Coverage | 1.00 — 40 of 40 files graded |
| Findings | 48 total · 47 open · 0 resolved · 0 deferred · 1 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.02 | 0.11 | 0.00 | 0.04 | 0 | 0.00 | 4 | continue (default) | continue |
| 3 | 1.00 | 0.00 | 0.00 | 0.00 | 0.02 | 1 | 0.00 | 4 | continue (default) | continue |
| 4 | 1.00 | 0.00 | 0.00 | 0.00 | 0.02 | 2 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

None. Every decision followed the engine's advice.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.40 | — | — | Pass 1 will find spec drift in paging, fines, renewals, holds order, events order, ISBN, branch days, reminders count, availability, plus UI a11y gaps. |
| 2 | 0.15 | 0.11 | 0.04 | Pass 2 will add a missing static-file finding and a few demotions; most pass-1 findings should hold. |
| 3 | 0.02 | 0.00 | 0.02 | Pass 3 re-reads the server middleware and every ui page against SPEC and expects no new ground. |
| 4 | 0.02 | 0.00 | 0.02 | Pass 4 checks cross-file seams (callers of util functions, dead code) and expects nothing new. |

## Coverage

40 files enumerated, 40 graded.

## Findings

### server/app.js `u1`
`server/app.js`

- **f-0048** · must · score 1 · confidence 0.90 · effort m · correctness — Server does not serve the UI, so README's URL returns 404
  README says to run node server/app.js and open http://localhost:8080/. The router only has /api routes and the fallthrough returns 404 JSON, so no ui/ page is reachable and the site cannot be used as documented.
  Evidence: `server/app.js:18-36`, `server/app.js:81`, `README.md:9`
  Do: Serve ui/ for non-API GET requests with path normalisation that rejects anything outside ui/, correct content types, and index.html for /.

- **f-0001** · should · score 2 · confidence 0.90 · effort s · error-handling — Malformed JSON or bad URL escape returns 500 instead of 400
  readBody calls JSON.parse with no status-bearing error, and match() calls decodeURIComponent which throws URIError. Neither carries err.status, so toResponse logs a bug and answers 500 for a client mistake. Request bodies are also read with no size cap.
  Evidence: `server/app.js:44`, `server/app.js:50-54`
  Do: Wrap parse/decode failures in errors with status 400 and cap the body size (413).

- **f-0047** · should · score 2 · confidence 0.90 · effort m · maintainability — No automated tests for any SPEC rule
  package.json has only a start script and the repo has no test files, so nothing guards paging, fines, renewal, holds order, ISBN, reminders or branch days. Each of the must findings above would be caught by a one-line test.
  Evidence: `package.json:5-7`
  Do: Add node:test cases per SPEC item covering the must findings, and run them in CI before release.

- **f-0002** · could · score 2 · confidence 0.40 · effort m · correctness — Server has no sign-in route, so sessions can never exist
  loadUser reads x-session and looks it up in the sessions table, but no route inserts into sessions and nothing seeds members, so every member and staff route returns 401 in a fresh process. The store is also empty at boot (no books, copies, branches or events).
  Evidence: `server/app.js:18-36`, `server/middleware/auth.js:4-9`
  Do: Confirm how sessions and seed data are provisioned for the release; add a login route or seed script, or document the deploy step.
  _Revised: p1 change severity, p1 change confidence_

### server/routes/events.js `u10`
`server/routes/events.js`

- **f-0012** · must · score 1 · confidence 0.95 · effort s · correctness — Events are sorted latest first
  The comparator is b.startsAt.localeCompare(a.startsAt), which is descending. SPEC 20 wants soonest first.
  Evidence: `server/routes/events.js:7`, `SPEC.md:34`
  Do: Swap to a.startsAt.localeCompare(b.startsAt), or compare Date values.
  _Revised: p1 edit evidence_

- **f-0013** · should · score 2 · confidence 0.80 · effort s · state-and-concurrency — Event registration allows duplicates
  register counts existing rows but does not check whether this member is already registered, so one member can fill the capacity. Capacity check and insert are synchronous, so there is no race.
  Evidence: `server/routes/events.js:11-17`
  Do: Return 409 when a registration for this member and event exists.

### server/routes/holds.js `u12`
`server/routes/holds.js`

- **f-0015** · must · score 1 · confidence 0.99 · effort s · correctness — Hold queue is last-come first-served
  queueFor sorts createdAt descending, so the newest hold is first. SPEC 7 requires first come, first served. nextHolder tells staff to fill the wrong hold, and placeHold reports position from the same wrong order.
  Evidence: `server/routes/holds.js:16`, `server/routes/holds.js:10`, `SPEC.md:15`
  Do: Sort ascending by createdAt, with id as tie-break for equal timestamps.
  _Revised: p1 edit evidence, p2 change confidence_

### server/routes/loans.js `u13`
`server/routes/loans.js`

- **f-0016** · must · score 1 · confidence 0.99 · effort s · correctness — Renewal check is inverted
  The overdue branch fires when due > now, which means a loan that is not yet due is rejected as 'Overdue', and an overdue loan passes. SPEC 5 allows renewal only before due.
  Evidence: `server/routes/loans.js:31-33`, `SPEC.md:11`
  Do: Reject when due <= now. Also reject renewing a loan that has returnedAt set.
  _Revised: p2 change confidence_

- **f-0017** · could · score 3 · confidence 0.50 · effort s · boundary-conditions — Checkout and return skip some checks
  checkout does not verify the member has no hold queue ahead of them on a hold-shelf copy (it only accepts 'shelf'), and the response from giveBack spreads the stale loan with a Date object. giveBack works only for staff, but any loan id can be returned by any staff member, which is intended.
  Evidence: `server/routes/loans.js:8-9`, `server/routes/loans.js:48`
  Do: Return the updated row from update() and serialize dates consistently.

### server/services/availability.js `u15`
`server/services/availability.js`

- **f-0019** · must · score 1 · confidence 0.90 · effort s · correctness — Copies on the hold shelf are counted as available
  availableCopies includes state 'hold-shelf'. SPEC 3 says copies waiting on the hold shelf for someone else are not available. Book pages overstate availability.
  Evidence: `server/services/availability.js:6`, `SPEC.md:7`
  Do: Count only state === 'shelf'.

### server/services/fines.js `u17`
`server/services/fines.js`

- **f-0021** · must · score 1 · confidence 0.95 · effort s · correctness — Fines charge for partial days
  Math.ceil charges 25c for a book returned a few hours late. SPEC 6 says 25 cents for each full day late and nothing for a few hours.
  Evidence: `server/services/fines.js:8`, `SPEC.md:12-13`
  Do: Use Math.floor. The $10 cap is already correct.
  _Revised: p1 edit evidence_

### server/services/notify.js `u18`
`server/services/notify.js`

- **f-0022** · must · score 1 · confidence 0.99 · effort s · state-and-concurrency — Reminder job always reports zero sent and ignores failures
  due.forEach(async ...) discards the promises, so the function returns { sent: 0 } before any email runs and sent is incremented later. SPEC 11 requires the true count. A loan whose member is missing throws inside an unawaited promise (unhandled rejection that can crash the process), and a failing sendEmail is counted nowhere.
  Evidence: `server/services/notify.js:15-21`, `SPEC.md:21`
  Do: Loop with for...of and await, count only successful sends, catch per-loan errors and report failures.
  _Revised: p1 edit evidence, p2 change confidence_

### server/services/search.js `u19`
`server/services/search.js`

- **f-0023** · must · score 1 · confidence 0.99 · effort s · correctness — Search is case-sensitive on stored text
  The query is lowercased but title and author are not, so 'dune' never matches 'Dune'. SPEC 1 requires case-insensitive matching. Empty query returns no results.
  Evidence: `server/services/search.js:5-7`, `SPEC.md:5`
  Do: Lowercase book.title and book.author before includes.
  _Revised: p1 change confidence_

### server/util/validate.js `u25`
`server/util/validate.js`

- **f-0029** · must · score 1 · confidence 0.98 · effort s · correctness — ISBN-13 weights are inverted
  The loop weights even indices by 3 and odd by 1. ISBN-13 weights the first digit by 1, then 3, alternating. Over 20000 random 978 prefixes the function disagreed with the standard check on 15.6%: it rejects valid ISBNs such as 9781861972712 and accepts some invalid ones. Staff cannot add books reliably (SPEC 9).
  Evidence: `server/util/validate.js:22-25`, `SPEC.md:19`
  Do: Use i % 2 === 0 ? 1 : 3 and add a test with a known-valid ISBN.
  _Revised: p1 edit detail, p1 edit evidence, p1 change confidence_

- **f-0030** · could · score 3 · confidence 0.70 · effort s · boundary-conditions — requireFields accepts wrong types
  Only undefined and empty string count as missing, so null, numbers, or objects pass and break later .trim() calls.
  Evidence: `server/util/validate.js:9`
  Do: Treat null as missing and have callers check types.

### ui/account.js `u27`
`ui/account.js`

- **f-0032** · must · score 2 · confidence 0.90 · effort s · correctness — Overdue loans are marked by colour only
  The overdue state only changes the CSS class. The text never says 'Overdue', so colour is the sole signal (SPEC 17).
  Evidence: `ui/account.js:21-23`, `SPEC.md:29`
  Do: Add visible 'Overdue' text to overdue loan rows.
  _Revised: p1 edit evidence_

- **f-0033** · should · score 2 · confidence 0.80 · effort s · error-handling — Fetch failures are unhandled
  loadLoans parses JSON without checking res.ok; a 401 or 429 yields undefined loans and a TypeError, leaving the page blank. Renew handler also ignores network errors.
  Evidence: `ui/account.js:15-16`, `ui/account.js:28-31`
  Do: Check res.ok and show the error message.

### ui/book.html `u30`
`ui/book.html`

- **f-0036** · must · score 1 · confidence 0.95 · effort s · correctness — 'Place hold' is a span, not a button
  A span.button has no role, tab stop or key handling, so keyboard-only users cannot place a hold (SPEC 14).
  Evidence: `ui/book.html:18`, `SPEC.md:26`
  Do: Use <button type="button">.
  _Revised: p1 edit evidence_

### ui/modal.js `u37`
`ui/modal.js`

- **f-0043** · must · score 1 · confidence 0.95 · effort m · resource-lifecycle — Dialog does not manage focus or Escape
  openDialog appends the dialog but never moves focus into it, does not trap focus, does not close on Escape, and does not return focus to the trigger. SPEC 15 requires all four. Repeated calls also stack dialogs.
  Evidence: `ui/modal.js:4-23`, `SPEC.md:27`
  Do: Focus the Close button on open, trap Tab, close on Escape, restore previous focus, and replace any open dialog.
  _Revised: p1 edit evidence_

### ui/search.html `u38`
`ui/search.html`

- **f-0044** · must · score 1 · confidence 0.95 · effort s · correctness — Search input has no visible label and results are not announced
  The search field relies on a placeholder, with no label (SPEC 12). The #result-count paragraph is not a live region, so screen readers are not told when results change (SPEC 13).
  Evidence: `ui/search.html:16`, `ui/search.html:19`, `SPEC.md:24-25`
  Do: Add a label element and role=status (or aria-live=polite) to the count.
  _Revised: p1 edit evidence_

### ui/styles.css `u40`
`ui/styles.css`

- **f-0046** · must · score 1 · confidence 0.90 · effort s · correctness — Muted text and overdue colours miss contrast
  --muted #b0b0b0 on white is about 2.2:1, used for .loan text, well under the 4.5:1 AA requirement (SPEC 16). Non-overdue loans are the muted colour, so ordinary loan text is hard to read.
  Evidence: `ui/styles.css:7`, `ui/styles.css:63-66`, `SPEC.md:28`
  Do: Use a darker muted colour such as #595959 or better.
  _Revised: p1 edit evidence_

### server/routes/books.js `u8`
`server/routes/books.js`

- **f-0009** · must · score 1 · confidence 0.95 · effort s · boundary-conditions — Paging skips the first page
  Slice uses page*size, but SPEC 2 says page starts at 1. Page 1 returns items 20-39, so the first 20 results are never reachable and the last page can come back empty.
  Evidence: `server/routes/books.js:12`, `SPEC.md:6`
  Do: Use (page - 1) * size as the slice start.

### server/routes/branches.js `u9`
`server/routes/branches.js`

- **f-0011** · must · score 1 · confidence 0.99 · effort s · correctness — Weekday names are shifted by one
  DAY_NAMES starts at Monday, but stored hours use JavaScript numbers with Sunday = 0 (SPEC 19). Sunday hours display as Monday, and day 6 (Saturday) displays as Sunday.
  Evidence: `server/routes/branches.js:4`, `server/routes/branches.js:9`, `SPEC.md:33`
  Do: Start the array at 'Sunday'.
  _Revised: p1 edit evidence, p2 change confidence_

### server/services/catalog-import.js `u16`
`server/services/catalog-import.js`

- **f-0020** · should · score 2 · confidence 0.80 · effort s · error-handling — addBook returns 500 for non-string title or author
  addBook calls .trim() on title and author after requireFields, which accepts numbers, null and objects. A numeric title throws TypeError and returns 500. The slug is computed but never used or checked for uniqueness. ISBN validation itself is wrong, tracked under validate.js.
  Evidence: `server/services/catalog-import.js:14-17`
  Do: Validate string types and return 400; drop or use the slug.
  _Revised: p1 edit title, p1 edit detail, p1 edit evidence_

### ui/admin.html `u28`
`ui/admin.html`

- **f-0034** · should · score 2 · confidence 0.90 · effort s · correctness — Overdue table has no header cells
  Header row uses td inside the table body and sits outside thead. SPEC 18 requires header cells. The Member column displays a raw member id.
  Evidence: `ui/admin.html:17`, `SPEC.md:30`
  Do: Use thead with th scope=col.
  _Revised: p1 edit evidence_

### ui/admin.js `u29`
`ui/admin.js`

- **f-0035** · should · score 2 · confidence 0.80 · effort s · error-handling — Admin page ignores errors on load
  loadOverdue assumes success; a 401/403 leaves 'overdue' undefined and throws. Reminder dialog will display the wrong count until notify.js is fixed.
  Evidence: `ui/admin.js:10-11`
  Do: Check res.ok before reading the body.

### ui/search.js `u39`
`ui/search.js`

- **f-0045** · should · score 2 · confidence 0.70 · effort s · state-and-concurrency — Search script lacks error handling and has a stale-response race
  No res.ok check, so a 429 gives undefined items. Rapid clicks can interleave responses so an older page overwrites a newer one. With the server paging bug, the pager is also off by one.
  Evidence: `ui/search.js:13-15`, `ui/search.js:30-42`
  Do: Check res.ok and ignore stale responses with a request counter or AbortController.

### server/routes/members.js `u14`
`server/routes/members.js`

- **f-0018** · could · score 4 · confidence 0.60 · effort s · boundary-conditions — Staff notes are stripped from member view
  publicView removes staffNotes for both me and updateMe. updateMe validates displayName presence and trims, but accepts an arbitrarily long string.
  Evidence: `server/routes/members.js:6-18`
  Do: Cap displayName length.

### ui/book.js `u31`
`ui/book.js`

- **f-0037** · could · score 3 · confidence 0.60 · effort s · error-handling — Book page does not handle network failure or signed-out holds
  load() assumes fetch resolves; placeHold on a 401 shows 'Sign in first.' only inside a dialog. A missing id parameter requests /api/books/null.
  Evidence: `ui/book.js:7-10`, `ui/book.js:22-29`
  Do: Guard missing id and wrap fetch in try/catch.

### ui/components/footer.js `u32`
`ui/components/footer.js`

- **f-0038** · could · score 3 · confidence 0.80 · effort s · correctness — Footer text points to pages that do not exist
  Copy says opening hours are on each branch page, but there are no branch pages in ui/. Footer is only rendered on index.html.
  Evidence: `ui/components/footer.js:6`, `ui/index.html:22`
  Do: Fix the copy or add a branches page; render the footer on all pages.

### ui/events.js `u35`
`ui/events.js`

- **f-0041** · could · score 3 · confidence 0.60 · effort s · error-handling — Events script ignores load errors
  Destructures events from the response without checking res.ok. Registration errors are shown through the dialog.
  Evidence: `ui/events.js:10-11`
  Do: Check res.ok.

### server/middleware/rate-limit.js `u6`
`server/middleware/rate-limit.js`

- **f-0007** · could · score 3 · confidence 0.70 · effort s · resource-lifecycle — Rate limiter map grows without bound
  One entry is kept per IP and never evicted, so a long-running server leaks memory. The limit itself (60/min, fixed window) matches SPEC 10. A fixed window permits a burst of 120 across a boundary, and behind a proxy req.ip is the proxy address.
  Evidence: `server/middleware/rate-limit.js:5-18`
  Do: Evict expired entries on a timer (unref'd) or when the map passes a size threshold.

### server/routes/health.js `u11`
`server/routes/health.js`

- **f-0014** · note · score 5 · confidence 0.90 · effort s · maintainability — Health route is trivial and correct
  Returns uptime. No dependencies to check.
  Evidence: `server/routes/health.js:4-6`
  Do: None.

### server/config.js `u2`
`server/config.js`

- **f-0003** · note · score 5 · confidence 0.90 · effort s · correctness — Config values match SPEC
  loanDays 14, maxRenewals 1, 25c/day, $10 cap, reminder 2 days, 60 req/min, page size 20/50 all agree with SPEC items 2, 4, 5, 6, 10, 11.
  Evidence: `server/config.js:2-12`
  Do: None.

### server/util/dates.js `u20`
`server/util/dates.js`

- **f-0024** · note · score 4 · confidence 0.70 · effort s · maintainability — Date helpers are sound; isBefore is unused
  UTC arithmetic is consistent with how due dates are stored. isBefore has no callers.
  Evidence: `server/util/dates.js:13-15`
  Do: Remove isBefore or use it in renew.

### server/util/ids.js `u21`
`server/util/ids.js`

- **f-0025** · note · score 5 · confidence 0.90 · effort s · correctness — Id generation is fine
  48 bits of UUID randomness per id is enough for this store.
  Evidence: `server/util/ids.js:4-6`
  Do: None.

### server/util/log.js `u22`
`server/util/log.js`

- **f-0026** · note · score 4 · confidence 0.70 · effort s · maintainability — Logger is fine
  Writes JSON lines with level threshold; fields spread after message so a field named level or message would overwrite them.
  Evidence: `server/util/log.js:7`
  Do: Spread fields first.

### server/util/money.js `u23`
`server/util/money.js`

- **f-0027** · note · score 4 · confidence 0.70 · effort s · maintainability — formatCents is correct but unused
  Integer cents formatted for display only. No caller in the repo.
  Evidence: `server/util/money.js:5-7`
  Do: Use it where fines are shown, or remove.

### server/util/strings.js `u24`
`server/util/strings.js`

- **f-0028** · note · score 4 · confidence 0.70 · effort s · maintainability — Slugify is fine; truncate is unused
  Normalises accents and punctuation. truncate has no callers.
  Evidence: `server/util/strings.js:11-14`
  Do: Remove if unused.

### ui/account.html `u26`
`ui/account.html`

- **f-0031** · note · score 4 · confidence 0.70 · effort s · correctness — Profile form is labelled
  The input has a for/id label. The loans list has no empty state text.
  Evidence: `ui/account.html:18-19`
  Do: Add an empty-state message.

### server/db.js `u3`
`server/db.js`

- **f-0004** · note · score 4 · confidence 0.80 · effort s · maintainability — In-memory store is simple and consistent
  Single-threaded synchronous Map operations, so handlers are atomic between awaits. Data is lost on restart, which is declared in the file header. insert spreads record after id, so a caller-supplied id would override the generated one; current callers do not pass one.
  Evidence: `server/db.js:12-16`
  Do: Put id after the spread so it cannot be overridden.

### ui/components/header.js `u33`
`ui/components/header.js`

- **f-0039** · note · score 4 · confidence 0.80 · effort s · maintainability — Header navigation is fine
  Uses nav with aria-label and aria-current. innerHTML only receives a static string. No link to branches or staff page.
  Evidence: `ui/components/header.js:15-16`
  Do: None.

### ui/events.html `u34`
`ui/events.html`

- **f-0040** · note · score 4 · confidence 0.70 · effort s · correctness — Events page markup is fine
  Heading and list landmarks present.
  Evidence: `ui/events.html:14-15`
  Do: None.

### ui/index.html `u36`
`ui/index.html`

- **f-0042** · note · score 4 · confidence 0.70 · effort s · maintainability — Index page is fine
  Landmarks, skip link and footer present. Inline module is acceptable.
  Evidence: `ui/index.html:11-28`
  Do: None.

### server/middleware/auth.js `u4`
`server/middleware/auth.js`

- **f-0005** · note · score 4 · confidence 0.80 · effort s · correctness — Auth guards correctly separate 401 and 403
  requireStaff checks login then role. Session lookup by token is a Map get. Sessions never expire, but nothing creates them here.
  Evidence: `server/middleware/auth.js:11-20`
  Do: Add session expiry when a login route is added.

### server/middleware/errors.js `u5`
`server/middleware/errors.js`

- **f-0006** · note · score 4 · confidence 0.80 · effort s · error-handling — Error mapper hides internals as intended
  Errors with status below 500 pass their message, anything else logs and returns a generic 500. Relies on callers setting err.status, which app.js parse failures do not.
  Evidence: `server/middleware/errors.js:6-12`
  Do: None; see the app.js finding for the missing statuses.

### server/routes/admin.js `u7`
`server/routes/admin.js`

- **f-0008** · note · score 3 · confidence 0.80 · effort s · correctness — Admin routes depend on a guard and surface the reminder bug
  createBook/overdueReport/runReminders are all guarded by requireStaff in app.js. runReminders returns whatever sendDueReminders reports, which is always zero (see notify.js). overdueReport returns raw loan rows including memberId.
  Evidence: `server/routes/admin.js:6-18`, `server/app.js:33-35`
  Do: Fix notify.js; no change here.

## Retracted

Retraction is a state, not an erasure — a later pass can reverse any of these.

- `f-0010` (u8) — getBook inherits wrong availability and the clamp hides bad paging input · retracted in pass 1 by the skeptic: Duplicate of f-0019; the cause is in availability.js and books.js only passes it through.

## Deliberation

### Pass 1

- **skeptic** (confidence 0.85) — Ran the suspect claims: fineFor(3h late)=25 (ceil confirmed), searchBooks('dune') on stored 'Dune' returns 0 (case bug confirmed), and a fuzz of 20000 ISBNs shows isValidIsbn13 disagrees with the standard check on 15.6% (rejects 9781861972712). But my own example 9780306406157 passes by coincidence, so f-0029's detail is wrong and gets edited. f-0002 (no login route) is not in SPEC; downgrade to could. f-0010 duplicates f-0019; retract. Several SPEC line anchors were wrong and are corrected.
- **builder** (confidence 0.80) — Every must has a one-line fix: slice (page-1)*size, DAY_NAMES start Sunday, events/holds comparator direction, renew condition due<=now, floor on fines, count only 'shelf', await in a for-of loop in notify, lowercase in search, ISBN weights, button element, label plus role=status, modal focus/Escape, darker muted colour. f-0020 title was muddled and is rewritten. Recommendations name concrete changes.
- **dreamer** (confidence 0.60) — Not covered by pass 1: the repo has no tests at all, which is why every spec drift shipped. Added a should-level finding on missing tests. Also noted: nothing in ui/ links to admin.html, and the admin overdue table shows a raw memberId; both are minor and left inside existing findings.
- **empath** (confidence 0.75) — Patrons hit paging first (page 1 skips 20 results, search misses capitalised titles) and cannot place a hold by keyboard; staff cannot add valid ISBNs reliably. Renewal inversion and wrong fines cost real money and trust, so both stay must. Overdue-colour-only stays must because SPEC 17 is explicit. Raised confidence on the two findings I verified by running code (search, ISBN).

Resolution: 1 add, 13 edit, 3 change, 1 delete (plus 46 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.90) — Re-ran renew (not-yet-due loan gets 409 'Overdue', overdue loan gets 200), queueFor (later hold comes first), listBranches (day 0 renders Monday) and sendDueReminders (logs one email, returns sent 0). All four musts hold, none retracted. Re-read f-0002 (no login) and kept it at could since SPEC is silent. No must finding is guessing: confidence floor stays above 0.5.
- **builder** (confidence 0.85) — Recommendations stay unchanged because each already names the exact line change. The missing piece is delivery: app.js never serves ui/, so even a fully fixed API gives a 404 at the URL the README tells people to open. Fix is a small static handler restricted to ui/ with path normalisation to avoid traversal.
- **dreamer** (confidence 0.85) — New ground: README says 'Run node server/app.js and open http://localhost:8080/', but app.js has no static file serving, so GET / returns 404 {error:'Not found.'} and the UI pages cannot load. Added as a must on app.js. Nothing else new after re-reading every route and every ui page against SPEC items 1-20.
- **empath** (confidence 0.80) — A first-time visitor or staff member following the README sees a JSON 404, which is the worst possible first impression and blocks every other fix from being seen, so it ranks must. The rest of the ordering stands: money (fines, renewals) and access (keyboard hold, modal, labels) outrank copy and cleanup.

Resolution: 1 add, 4 change.

### Pass 3

- **skeptic** (confidence 0.85) — Re-opened the pass-2 additions and every must: static serving (grep of app.js for readFile/static/ui found nothing, README.md:9 does promise the URL), paging (books.js:12 slice uses page*size), fines (fines.js:8 ceil), availability (availability.js:6 includes hold-shelf), ISBN (fuzz in pass 1), search (run in pass 1). All hold. Nothing to retract; the one retraction (f-0010) stays retracted and nothing in the code revives it.
- **builder** (confidence 0.80) — Re-read each recommendation against the file it names; every one points at a specific line and a concrete change, and none depends on an unreported change elsewhere except notify.js (needs member null check, already in its detail). No prose edits needed.
- **dreamer** (confidence 0.75) — Looked again for ground not covered: auth.js sessions, rate-limit.js eviction, members.js, health.js, db.js id override, log.js field order, every ui page including header/footer, and styles.css focus styles (focus-visible outline is present, skip link works). Every file has at least one finding and nothing new turns up that I would defend as a separate finding.
- **empath** (confidence 0.80) — Re-ranked by user harm: the router/static gap and the keyboard-only hold, modal, label and contrast issues block people entirely; fines, renewals, queue order, paging and search silently give wrong answers. Severities and ordering still make sense, and no should/could finding looks like it deserves promotion to must.

Resolution: no deltas.

### Pass 4

- **skeptic** (confidence 0.85) — Grepped callers of isBefore, formatCents and truncate across server/ and ui/: zero callers each, matching f-0024, f-0027 and f-0028, which are already note-level. Checked that every route in the app.js table maps to an exported handler and that every guard named exists in auth.js. The route/guard mismatches I looked for (a staff route with only requireMember, a member route with no guard) are absent: loans return, holds next and all admin routes use requireStaff. No finding retracted.
- **builder** (confidence 0.80) — Re-checked that fixes do not conflict: the static handler (f-0048) and the body-parse 400s (f-0001) both live in app.js and touch different functions; the ISBN fix and addBook type checks are in different files; the renew fix and the isBefore helper can share code. No recommendation needs rewording.
- **dreamer** (confidence 0.80) — Looked for seams between files: ui fetch paths all match routes in app.js (/api/books, /api/books/:id, /api/events, /api/events/:id/register, /api/me, /api/loans, /api/loans/:id/renew, /api/holds, /api/admin/*). Response shapes match what ui reads (items/total/size, loans, overdue, sent, position). No ui call targets a missing route and no route field is read under a different name. Nothing new.
- **empath** (confidence 0.80) — Severity ordering unchanged. The note-level dead-code findings and the could-level rate-limit and copy issues do not block shipping; the must list does, and is complete as far as every unit and every SPEC item can show.

Resolution: no deltas.

## Ledger

69 deltas across 4 passes: 48 add, 13 edit, 7 change, 1 delete.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 47 add, 13 edit, 3 change, 1 delete | builder, dreamer, empath, skeptic |
| 2 | 1 add, 4 change | dreamer, empath |
| 3 | no deltas | — |
| 4 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
