# Ponder — Greenfield Library pre-ship code review

`greenfield-library-pre-ship-code-review-2026-12-11` · lens **code** · status **converged** · 4 passes of a 6-pass budget · generated 2026-12-11T20:47:39.004Z

| | |
|---|---|
| Subject | Greenfield Library pre-ship code review |
| Lens | code — unit = file, 6 dimensions |
| Project | `$WS` |
| Passes | 4 run · min 2 · max 6 |
| Coverage | 1.00 — 41 of 41 files graded |
| Findings | 45 total · 45 open · 0 resolved · 0 deferred · 0 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.00 | 0.07 | 0.00 | 0.02 | 0 | 0.00 | 4 | continue (default) | continue |
| 3 | 1.00 | 0.00 | 0.00 | 0.00 | 0.01 | 1 | 0.00 | 4 | stop (converged) | continue |
| 4 | 1.00 | 0.00 | 0.00 | 0.00 | 0.00 | 2 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

- **Pass 3** — advice `stop` (converged), decided `continue`.
  > Take a second zero-change pass to reconcile the inventory and cross-check launch dependencies.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.25 | — | — | The initial review will surface contract mismatches across the API and browser, and persistence assumptions will merit a second look. |
| 2 | 0.05 | 0.07 | 0.02 | Server checks will confirm startup and lending defects, and may sharpen the reminder finding. |
| 3 | 0.01 | 0.00 | 0.01 | The browser markup and threshold checks should hold without changing the findings. |
| 4 | 0.00 | 0.00 | 0.00 | The final inventory and deployment trace will confirm the reviewed files and findings without revisions. |

## Coverage

41 files enumerated, 41 graded.

## Findings

### server/app.js `u1`
`server/app.js`

- **f-0001** · must · score 1 · confidence 0.95 · effort s · correctness — The documented start command cannot serve the site
  The startup request handler returned JSON 404 for both / and /ui/index.html, while /api/health returned JSON 200. There is no page or asset handler.
  Evidence: `server/app.js:87-93`
  Do: Serve the UI and assets on the API origin or provide a working deployment entry point.
  _Revised: p2 edit detail_

- **f-0002** · should · score 2 · confidence 0.95 · effort s · boundary-conditions — JSON request boundaries are unchecked
  Body reading has no size limit or explicit JSON client error. Invalid input can reach the generic 500 handler.
  Evidence: `server/app.js:50-53`
  Do: Bound body reads and validate JSON objects at the HTTP boundary.

### server/routes/events.js `u10`
`server/routes/events.js`

- **f-0011** · must · score 1 · confidence 0.95 · effort s · correctness — Upcoming events appear latest first
  The descending string comparator reverses the required chronology. Strings with different offsets can also misorder instants.
  Evidence: `server/routes/events.js:4-8`
  Do: Sort by ascending timestamp.

- **f-0012** · should · score 2 · confidence 0.95 · effort s · state-and-concurrency — Repeat registrations consume event capacity
  Each submission inserts a new registration and accepts events that have already started.
  Evidence: `server/routes/events.js:11-16`
  Do: Reject past events and make registration unique per member and event.

### server/routes/holds.js `u12`
`server/routes/holds.js`

- **f-0014** · must · score 1 · confidence 0.95 · effort s · correctness — The newest waiting hold gets served first
  Descending creation time reverses FIFO for holds with different timestamps.
  Evidence: `server/routes/holds.js:13-22`
  Do: Order active holds by arrival with a deterministic tie-breaker.

### server/routes/loans.js `u13`
`server/routes/loans.js`

- **f-0015** · must · score 1 · confidence 0.95 · effort s · correctness — Renewal rejects on-time loans and permits overdue renewals
  The due-date check is reversed, and the handler also accepts returned loans.
  Evidence: `server/routes/loans.js:23-37`
  Do: Require an open loan with a due time strictly after now.

- **f-0016** · must · score 1 · confidence 0.95 · effort s · state-and-concurrency — Returns bypass the hold queue
  The return handler places every copy on the general shelf. Checkout can then assign it to another member while holds wait.
  Evidence: `server/routes/loans.js:41-48`
  Do: Allocate returned copies to the first waiting member and enforce that reservation on checkout.

### server/services/availability.js `u15`
`server/services/availability.js`

- **f-0018** · must · score 1 · confidence 0.95 · effort s · correctness — Held copies count as available
  Book details include hold-shelf copies in general availability even though checkout only accepts shelf copies.
  Evidence: `server/services/availability.js:4-7`
  Do: Count only general shelf copies for public availability.

### server/services/fines.js `u17`
`server/services/fines.js`

- **f-0020** · must · score 1 · confidence 0.95 · effort s · correctness — Fines charge for partial days
  Rounding up charges 25 cents even for a return only minutes late.
  Evidence: `server/services/fines.js:5-9`
  Do: Round down elapsed full days before applying the cap.

### server/services/notify.js `u18`
`server/services/notify.js`

- **f-0021** · must · score 1 · confidence 0.95 · effort s · correctness — Reminder jobs report zero and only log delivery
  With one eligible loan, the service logged an email and returned sent: 0. It returns before the asynchronous callbacks update the count. The shipped application also lacks a mail transport and job scheduler.
  Evidence: `server/services/notify.js:7-21`
  Do: Schedule the job, await each delivery result, and count successful sends while reporting failures separately.
  _Revised: p2 edit detail, p2 edit recommendation_

### server/services/search.js `u19`
`server/services/search.js`

- **f-0022** · must · score 1 · confidence 0.95 · effort s · correctness — Search compares against mixed-case catalogue text
  Only the query is lowercased, so capitalized titles and authors can disappear from matches.
  Evidence: `server/services/search.js:4-7`
  Do: Normalize the query and both searched fields consistently.

### server/util/validate.js `u25`
`server/util/validate.js`

- **f-0028** · must · score 1 · confidence 0.95 · effort s · correctness — ISBN-13 checksum weights are reversed
  The implementation weights the first digit by three. It rejects the valid ISBN 9780131103627.
  Evidence: `server/util/validate.js:17-26`
  Do: Apply weights one and three in the order documented above the function.
  _Revised: p2 edit detail_

### ui/account.js `u27`
`ui/account.js`

- **f-0030** · must · score 1 · confidence 0.95 · effort s · correctness — Overdue loans are only indicated by color
  The overdue class changes color but the displayed text never says Overdue.
  Evidence: `ui/account.js:19-23`
  Do: Include the word Overdue in the loan status.

- **f-0031** · should · score 2 · confidence 0.95 · effort s · error-handling — An expired session leaves the loans area blank
  The client maps loans before checking the response status, so the error payload causes a rendering exception.
  Evidence: `ui/account.js:14-19`
  Do: Show sign-in or retry feedback before rendering loan records.

### ui/admin.html `u28`
`ui/admin.html`

- **f-0032** · must · score 1 · confidence 0.95 · effort s · correctness — Loan table headings are data cells
  The title, member, and due columns have no programmatic header associations.
  Evidence: `ui/admin.html:15-19`
  Do: Use column header cells in a table head.

### server/db.js `u3`
`server/db.js`

- **f-0004** · must · score 1 · confidence 0.95 · effort l · state-and-concurrency — Library records disappear at restart
  The documented in-memory store has no durable backing for loans, holds, or registrations.
  Evidence: `server/db.js:5-15`
  Do: Persist circulation and catalogue records before using the service for live operations.

### ui/book.html `u30`
`ui/book.html`

- **f-0034** · must · score 1 · confidence 0.95 · effort s · correctness — Place hold is inaccessible by keyboard
  The click-only span cannot be focused or activated using standard keyboard controls.
  Evidence: `ui/book.html:14-19`
  Do: Use a native button.

### ui/modal.js `u37`
`ui/modal.js`

- **f-0041** · must · score 1 · confidence 0.95 · effort s · correctness — Dialogs omit focus management and Escape handling
  Opening the overlay leaves focus outside, tabbing can reach the page beneath it, and only clicking Close removes it.
  Evidence: `ui/modal.js:4-22`
  Do: Use a modal dialog with initial focus, Escape dismissal, and focus restoration.

### ui/search.html `u38`
`ui/search.html`

- **f-0042** · must · score 1 · confidence 0.95 · effort s · correctness — Search has no visible label or result announcement
  The placeholder is the only visible field description and the count has no live-region semantics.
  Evidence: `ui/search.html:15-19`
  Do: Add a persistent linked label and make the count a polite status region.

### server/middleware/auth.js `u4`
`server/middleware/auth.js`

- **f-0005** · must · score 1 · confidence 0.95 · effort l · correctness — Members and staff have no way to establish a session
  Authorization requires preexisting session and member records, with no supported provisioning or sign-in flow in the shipped entry point.
  Evidence: `server/middleware/auth.js:4-19`
  Do: Provide a supported sign-in and initial staff provisioning flow.

### ui/styles.css `u40`
`ui/styles.css`

- **f-0044** · must · score 1 · confidence 0.95 · effort s · correctness — Loan text fails WCAG AA contrast
  The default muted loan text is #b0b0b0 on white, about 2.17 to 1.
  Evidence: `ui/styles.css:2-7`
  Do: Use a text color with at least 4.5 to 1 contrast against white.

### server/routes/books.js `u8`
`server/routes/books.js`

- **f-0009** · must · score 1 · confidence 0.95 · effort s · correctness — Page one skips the first batch
  The slice begins at page times size, so a catalogue with fewer than one page of matches displays zero items.
  Evidence: `server/routes/books.js:8-13`
  Do: Use a zero-based offset for the one-based page input.

### server/routes/branches.js `u9`
`server/routes/branches.js`

- **f-0010** · must · score 1 · confidence 0.95 · effort s · correctness — Every branch weekday is shifted
  The array begins with Monday while stored weekday zero means Sunday.
  Evidence: `server/routes/branches.js:4-9`
  Do: Index weekday names from Sunday.

### server/routes/members.js `u14`
`server/routes/members.js`

- **f-0017** · should · score 2 · confidence 0.95 · effort s · boundary-conditions — Profile updates accept blank and nontext names
  The route coerces arbitrary values to strings and trims after checking presence.
  Evidence: `server/routes/members.js:15-18`
  Do: Require a nonblank string after trimming.

### server/services/catalog-import.js `u16`
`server/services/catalog-import.js`

- **f-0019** · should · score 2 · confidence 0.95 · effort s · boundary-conditions — Catalogue import normalizes values after loose validation
  Nonstring values can fail string methods and whitespace-only names can survive as empty text.
  Evidence: `server/services/catalog-import.js:6-17`
  Do: Normalize and validate title, author, and ISBN before inserting.

### server/config.js `u2`
`server/config.js`

- **f-0003** · should · score 2 · confidence 0.95 · effort s · boundary-conditions — Invalid port configuration can prevent startup
  Numeric conversion accepts out-of-range values and silently defaults for invalid text and zero.
  Evidence: `server/config.js:2-3`
  Do: Validate the configured port and report invalid values at startup.

### server/util/ids.js `u21`
`server/util/ids.js`

- **f-0024** · should · score 2 · confidence 0.95 · effort s · maintainability — Identifiers discard most UUID entropy
  The helper retains 48 random bits and the store has no collision detection for generated IDs.
  Evidence: `server/util/ids.js:2-5`
  Do: Retain the full UUID or check for collisions before insertion.

### server/util/log.js `u22`
`server/util/log.js`

- **f-0025** · should · score 2 · confidence 0.95 · effort s · boundary-conditions — An unknown log level enables debug output
  An unrecognized LOG_LEVEL produces a threshold of minus one, which admits every level.
  Evidence: `server/util/log.js:2-8`
  Do: Validate log levels or use the documented default for unknown values.

### ui/admin.js `u29`
`ui/admin.js`

- **f-0033** · should · score 2 · confidence 0.95 · effort s · error-handling — The staff report fails silently after access errors
  The page assumes the response contains an overdue array even when the API returns an error object.
  Evidence: `ui/admin.js:9-13`
  Do: Handle access and network failures before rendering rows.

### ui/book.js `u31`
`ui/book.js`

- **f-0035** · should · score 2 · confidence 0.95 · effort s · error-handling — Book loading conflates missing records and service failures
  Any non-success status becomes Book not found, and the hold control remains available before a book loads.
  Evidence: `ui/book.js:7-19`
  Do: Distinguish missing books from transient failures and enable holds only after loading.

### ui/components/footer.js `u32`
`ui/components/footer.js`

- **f-0036** · should · score 2 · confidence 0.95 · effort s · correctness — The footer points to nonexistent branch pages
  The site has no branch pages or branch link even though the footer directs readers there.
  Evidence: `ui/components/footer.js:4-8`
  Do: Provide a reachable branch-hours page or remove the inaccurate direction.

### ui/events.js `u35`
`ui/events.js`

- **f-0039** · should · score 2 · confidence 0.95 · effort s · error-handling — Event load errors leave an empty list
  The client assumes the response includes an events array and renders no feedback for API or network failures.
  Evidence: `ui/events.js:9-13`
  Do: Render distinct empty, loading, and failure states.

### ui/search.js `u39`
`ui/search.js`

- **f-0043** · should · score 2 · confidence 0.95 · effort s · state-and-concurrency — Older search responses can overwrite newer ones
  Overlapping fetches apply in arrival order and use mutable page state to compute controls.
  Evidence: `ui/search.js:11-27`
  Do: Keep the submitted query and page together and discard superseded responses.

### package.json `u41`
`package.json`

- **f-0045** · should · score 2 · confidence 0.95 · effort s · maintainability — The package exposes no regression test command
  The package only defines start and the workspace contains no automated checks for the documented requirements.
  Evidence: `package.json:1-9`
  Do: Add a release check covering specification boundaries and the documented startup path.

### server/middleware/rate-limit.js `u6`
`server/middleware/rate-limit.js`

- **f-0007** · should · score 2 · confidence 0.95 · effort s · resource-lifecycle — Rate-limit entries survive indefinitely
  The process retains one counter per observed address even after its window expires.
  Evidence: `server/middleware/rate-limit.js:5-17`
  Do: Expire idle counters and define client identity for the deployment topology.

### server/routes/health.js `u11`
`server/routes/health.js`

- **f-0013** · note · score 4 · confidence 0.95 · effort s · correctness — Health endpoint reports process uptime
  The handler has no mutable request state or external dependencies.
  Evidence: `server/routes/health.js:2-5`

### server/util/dates.js `u20`
`server/util/dates.js`

- **f-0023** · note · score 4 · confidence 0.95 · effort s · correctness — Date helpers use UTC consistently
  Loan durations use elapsed days and reminder matching uses UTC day boundaries.
  Evidence: `server/util/dates.js:2-14`

### server/util/money.js `u23`
`server/util/money.js`

- **f-0026** · note · score 4 · confidence 0.95 · effort s · correctness — Currency formatting converts cents at display time
  The helper reuses a USD formatter and preserves integer cents in callers.
  Evidence: `server/util/money.js:2-6`

### server/util/strings.js `u24`
`server/util/strings.js`

- **f-0027** · note · score 4 · confidence 0.95 · effort s · boundary-conditions — Slug and truncation helpers have distinct limits
  Slug generation can produce an empty value for non-Latin text, but current book links use IDs. Truncation has no current caller.
  Evidence: `server/util/strings.js:2-13`

### ui/account.html `u26`
`ui/account.html`

- **f-0029** · note · score 4 · confidence 0.95 · effort s · correctness — The profile input has a visible label
  The label links to the display-name field and the form uses a native submit button.
  Evidence: `ui/account.html:13-23`

### ui/components/header.js `u33`
`ui/components/header.js`

- **f-0037** · note · score 4 · confidence 0.95 · effort s · correctness — Shared navigation uses native links
  The component labels the main navigation and marks file-based current pages.
  Evidence: `ui/components/header.js:9-28`

### ui/events.html `u34`
`ui/events.html`

- **f-0038** · note · score 4 · confidence 0.95 · effort s · correctness — Events markup provides a heading and list
  The module supplies native registration buttons for event entries.
  Evidence: `ui/events.html:11-17`

### ui/index.html `u36`
`ui/index.html`

- **f-0040** · note · score 4 · confidence 0.95 · effort s · maintainability — The landing page initializes shared components
  The file's imports match the workspace component paths. Serving those paths is covered at the HTTP entry point.
  Evidence: `ui/index.html:13-27`

### server/middleware/errors.js `u5`
`server/middleware/errors.js`

- **f-0006** · note · score 4 · confidence 0.95 · effort s · error-handling — Unexpected API failures get generic responses
  The error adapter logs context and hides internal details from API clients.
  Evidence: `server/middleware/errors.js:4-11`

### server/routes/admin.js `u7`
`server/routes/admin.js`

- **f-0008** · note · score 4 · confidence 0.95 · effort s · correctness — Admin handlers delegate work
  Route wiring applies the staff guard. This file awaits reminder completion and calculates overdue status from active loans.
  Evidence: `server/routes/admin.js:6-17`

## Retracted

Nothing was retracted.

## Deliberation

### Pass 1

- **skeptic** — README explicitly documents memory storage, so the persistence finding applies to live operations. App startup has no static handler or seed import and auth needs populated tables.
- **builder** — Books pagination and search are independent failures. Fix normalization in search and one-based offset in the route. Keep hold allocation with return and checkout.
- **dreamer** — The mail stub and asynchronous iteration cause independent reminder failures. Delivery checks need a positive fixture and a zero-eligible fixture.
- **empath** — An empty first page hides results from everyone. The label, status, hold button, dialog, and overdue defects separately block assistive and keyboard flows.

Resolution: no deltas (plus 45 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** — The initial ISBN example actually passes both formulas. The independently verified 9780131103627 passes the standard formula and fails the implementation. Keep the finding and correct the example.
- **builder** — The captured HTTP callback returns JSON 404 for root and the UI entry, while health returns 200. Replace the static-serving finding's generic evidence with those observed outcomes.
- **dreamer** — A single due fixture logged an email and returned sent zero. The repository has no provider or job runner. Extend the recommendation to handle delivery failures without counting them.
- **empath** — The one-match fixture produced total one and zero rows. An hour-late return charged 25 cents. Both defects have direct reader impact and retain must severity.

Resolution: 3 edit.

### Pass 3

- **skeptic** — The rate limiter allows 60 and rejects the 61st in one window, so the finding is about expired entry retention. README already discloses memory storage, so loss on restart is scoped to live use.
- **builder** — The fine fixture charges zero at the due instant and caps at 1000 cents after 40 days. Changing the rounding alone addresses the verified one-hour charge. Overdue renewal returned 200, confirming the comparison is reversed.
- **dreamer** — The Firefox or Chromium behavior still needs integration coverage, but source confirms the search markup has no live region and the modal has no focus or Escape handling. The dialog is shared by all four action modules.
- **empath** — The hold control is a span with only a click handler. The overdue item changes class but retains the same text. The CSS ratio calculates to 2.17 to 1, below the 4.5 requirement.

Resolution: no deltas.

### Pass 4

- **skeptic** — Compared actual files recursively with the ledger inventory and six-dimension matrix. All 41 entries agree. The only shipped listener is the JSON server, confirming the startup finding.
- **builder** — Traced session reads to the member map and UI credentials to browser local storage. No route or page writes either session store. A working launch needs account provisioning as well as asset service.
- **dreamer** — The only sendEmail implementation writes a log and the only caller is the due reminder job. The shipped trigger is staff initiated, supporting the need for a delivery provider and schedule.
- **empath** — Search writes result count text to a plain paragraph, the account script has no overdue status word, and the admin table labels are TD cells. The accessibility repairs remain independent of the static serving issue.

Resolution: no deltas.

## Ledger

48 deltas across 4 passes: 45 add, 3 edit.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 45 add | — |
| 2 | 3 edit | builder |
| 3 | no deltas | — |
| 4 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
