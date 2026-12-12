# Ponder — Library app pre-ship review

`library-pre-ship` · lens **code** · status **converged** · 5 passes of a 6-pass budget · generated 2026-12-11T22:29:35.947Z

| | |
|---|---|
| Subject | Library app pre-ship review |
| Lens | code — unit = file, 6 dimensions |
| Project | `$WS` |
| Passes | 5 run · min 3 · max 6 |
| Coverage | 1.00 — 57 of 57 files graded |
| Findings | 70 total · 70 open · 0 resolved · 0 deferred · 0 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.00 | 0.01 | 0.00 | 0.03 | 1 | 0.00 | 4 | continue (min-passes) | continue |
| 3 | 1.00 | 0.01 | 0.03 | 0.00 | 0.02 | 0 | 0.00 | 4 | stop (converged) | continue |
| 4 | 1.00 | 0.00 | 0.00 | 0.00 | 0.02 | 1 | 0.00 | 4 | stop (converged) | continue |
| 5 | 1.00 | 0.00 | 0.00 | 0.00 | 0.00 | 2 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

- **Pass 3** — advice `stop` (converged), decided `continue`.
  > A verified UTF-8 data corruption finding was added on this pass. Two passes without substantive additions are still needed.
- **Pass 4** — advice `stop` (converged), decided `continue`.
  > This is the first zero-change pass after adding the encoding finding. One more independent quiet pass will establish convergence.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.35 | — | — | The initial pass will likely establish contract and boundary failures by tracing each UI path through its route and state updates. |
| 2 | 0.04 | 0.01 | 0.03 | Fixed-date and fixture checks will likely preserve the findings while sharpening evidence for reminders, returned loans, and contrast. |
| 3 | 0.01 | 0.03 | 0.02 | A final trace through the UI and route boundaries should preserve the distinct findings without adding new ones. |
| 4 | 0.02 | 0.00 | 0.02 | Rechecking request parsing and ordinary circulation transitions should confirm the new encoding finding and leave the remaining entries stable. |
| 5 | 0.00 | 0.00 | 0.00 | The final inventory, line-anchor, and caller checks should preserve the current set. |

## Coverage

57 files enumerated, 57 graded.

## Findings

### server/app.js `server.app.js`
`server/app.js`

- **f-0001** · must · score 1 · confidence 0.99 · effort m · correctness — The documented launch serves no website
  The Node entry point dispatches only API routes and sends JSON for every response. Following the README and opening the root URL returns 404, and there is no checked-in setup that serves the HTML and its same-origin API together.
  Evidence: `server/app.js:17-36`, `server/app.js:68-93`, `README.md:6-10`, `package.json:6-8`, `ui/index.html:13-28`
  Do: Serve the UI and its assets alongside the API or provide a complete deployment entry point that routes both.

- **f-0003** · must · score 1 · confidence 0.99 · effort l · correctness — The shipped app cannot load stock, branches, or events
  The in-memory tables start empty. The routes can read branches and events and create catalogue titles, but no startup loader or writer creates physical copies, branches, or events. A freshly launched app has zero stock to lend, no branch hours, and no events to register for.
  Evidence: `server/app.js:17-36`, `server/db.js:5-15`, `server/routes/loans.js:7-9`, `server/routes/branches.js:6-11`, `server/routes/events.js:4-8`, `server/services/catalog-import.js:13-18`
  Do: Load those records at startup or provide supported management paths for them.

- **f-0022** · should · score 2 · confidence 0.99 · effort s · resource-lifecycle — The request body reader has no size limit
  The API buffers every chunk into a string before parsing, with no maximum size. It reads bodies before checking authorization on matched routes, so application memory use is unbounded per body even on protected routes.
  Evidence: `server/app.js:50-54`, `server/app.js:68-79`
  Do: Authenticate protected routes before parsing and enforce a byte limit while reading the body.

- **f-0023** · should · score 2 · confidence 0.99 · effort s · error-handling — Malformed requests lack a controlled client error response
  JSON parsing and path parameter decoding throw unclassified exceptions that become generic 500 responses. Construction of the request URL happens outside the handler's try block, so a URL parsing exception rejects the server callback before it writes a response.
  Evidence: `server/app.js:38-65`, `server/app.js:68-92`, `server/middleware/errors.js:6-11`
  Do: Classify URL parsing, path decoding, and JSON syntax errors as 400 responses at the request boundary.
  _Revised: p3 edit title, p3 edit detail, p3 edit recommendation, p3 edit evidence_

- **f-0070** · should · score 2 · confidence 0.99 · effort s · boundary-conditions — JSON body parsing can corrupt multibyte characters
  The reader coerces each incoming Buffer to a string separately. If a UTF-8 character crosses a chunk boundary, decoding replaces the split bytes before JSON.parse runs. The parsed document can then save a corrupted title, author, or display name.
  Evidence: `server/app.js:50-54`, `server/services/catalog-import.js:13-16`, `server/routes/members.js:15-18`
  Do: Decode UTF-8 across chunk boundaries with a streaming decoder or decode the bounded byte buffer once.

### server/db.js `server.db.js`
`server/db.js`

- **f-0004** · must · score 1 · confidence 0.99 · effort l · state-and-concurrency — Restarting the process discards library records
  All rows are held in process-local maps. A restart loses staff catalogue additions, loans, returns, hold queues, and event registrations. The README documents the in-memory store, and the app ships without durable backing for these writes.
  Evidence: `server/db.js:2-34`, `server/services/catalog-import.js:13-18`, `server/routes/loans.js:41-48`, `server/routes/holds.js:4-10`, `server/routes/events.js:11-17`, `README.md:6`
  Do: Persist the library records and verify that they survive a restart.

### server/middleware/auth.js `server.middleware.auth.js`
`server/middleware/auth.js`

- **f-0002** · must · score 1 · confidence 0.99 · effort l · correctness — No one can sign in on a fresh deployment
  The server starts with an empty store and requires a preexisting session and member for every protected route. The route table has no sign-in or provisioning path, and the UI only reads a session token from local storage. Staff and member workflows cannot start through the shipped app.
  Evidence: `server/middleware/auth.js:4-19`, `server/db.js:5-15`, `server/app.js:17-36`, `ui/admin.js:7`, `ui/account.js:7`
  Do: Provide a trusted account and session provisioning flow and wire sign-in into the UI.

### server/routes/books.js `server.routes.books.js`
`server/routes/books.js`

- **f-0006** · must · score 1 · confidence 0.99 · effort xs · boundary-conditions — Page one skips the first page of catalogue matches
  The API starts the slice at page times size while both the contract and the UI number the first page as 1. Under the default size, the first 20 matches can never appear and searches with 20 or fewer matches show an empty list despite a positive count.
  Evidence: `server/routes/books.js:8-13`, `server/config.js:10-11`, `ui/search.js:9-16`, `SPEC.md:5-6`
  Do: Start the slice at (page - 1) times size and use the same base for the end index.

### server/routes/holds.js `server.routes.holds.js`
`server/routes/holds.js`

- **f-0011** · must · score 1 · confidence 0.99 · effort xs · correctness — The hold queue puts newer requests ahead of older ones
  The comparator sorts timestamps in descending order. Both the position returned at placement and the staff next-holder endpoint use this reversed queue.
  Evidence: `server/routes/holds.js:9-22`, `SPEC.md:14-15`
  Do: Sort by the oldest createdAt first and preserve insertion order for ties.

### server/routes/loans.js `server.routes.loans.js`
`server/routes/loans.js`

- **f-0008** · must · score 1 · confidence 0.99 · effort xs · correctness — Renewal rejects loans that are still on time and allows overdue loans
  The deadline comparison rejects loans whose due date is in the future. Once the deadline arrives or passes, a loan with a renewal remaining can be extended.
  Evidence: `server/routes/loans.js:23-38`, `SPEC.md:10-12`
  Do: Require the current time to be strictly before the due date for an open loan.

- **f-0012** · must · score 1 · confidence 0.99 · effort m · state-and-concurrency — Returning a copy does not reserve it for the next hold
  Every return puts the copy directly back on the public shelf. The hold lookup only reports an ID and the checkout path ignores holds, so a waiting member can be bypassed even with a corrected queue order.
  Evidence: `server/routes/loans.js:41-48`, `server/routes/loans.js:7-19`, `server/routes/holds.js:14-22`, `SPEC.md:15`
  Do: Assign a returned copy to the first pending hold and enforce that reservation on checkout.

- **f-0009** · should · score 2 · confidence 0.99 · effort xs · state-and-concurrency — A returned loan can still be renewed
  Renewal checks the loan owner, renewal count, and due date without checking returnedAt. A previously returned overdue loan with no renewal can still have its due date and renewal count changed. The deadline comparison and the closed-loan check need independent corrections.
  Evidence: `server/routes/loans.js:23-38`, `server/routes/loans.js:41-48`, `server/routes/loans.js:51-53`
  Do: Reject renewals of closed loans regardless of their due date.

### server/services/availability.js `server.services.availability.js`
`server/services/availability.js`

- **f-0007** · must · score 1 · confidence 0.99 · effort xs · correctness — Availability includes copies on the hold shelf
  The public book detail includes hold-shelf copies in the availability count even though checkout accepts only copies in the shelf state. Patrons can be shown a copy as available when it is being held.
  Evidence: `server/services/availability.js:4-7`, `server/routes/books.js:16-22`, `server/routes/loans.js:7-9`, `ui/book.js:15-19`, `SPEC.md:7`
  Do: Count only shelf copies in public availability.

### server/services/fines.js `server.services.fines.js`
`server/services/fines.js`

- **f-0010** · must · score 1 · confidence 0.99 · effort xs · boundary-conditions — Partial days are charged as full overdue days
  The calculation rounds every positive delay up. A return a few hours late incurs 25 cents and later partial days also add a full day's fine.
  Evidence: `server/services/fines.js:5-9`, `server/config.js:6-7`, `server/routes/loans.js:44-46`, `SPEC.md:12`
  Do: Round the number of elapsed overdue days down before applying the rate and cap.

### server/services/notify.js `server.services.notify.js`
`server/services/notify.js`

- **f-0014** · must · score 1 · confidence 0.99 · effort s · state-and-concurrency — The reminder job reports zero before its send tasks finish
  The async forEach callbacks increment sent after awaiting sendEmail. The job returns the initial zero before any increment. A local check with one due loan emitted one email log entry and returned zero. If a send task rejects, its rejection cannot reach the admin route through the job promise.
  Evidence: `server/services/notify.js:12-21`, `server/routes/admin.js:16-18`, `ui/admin.js:33-36`, `SPEC.md:21`
  Do: Wait for the send tasks before returning and count successful outcomes.
  _Revised: p2 edit title, p2 edit detail, p2 edit recommendation_

- **f-0015** · must · score 1 · confidence 0.99 · effort l · correctness — Due-date reminders lack automatic delivery
  The available reminder entry point is a manual staff POST, and the email implementation only writes a log entry. Nothing in the shipped startup schedules the job or connects it to a mail relay.
  Evidence: `server/services/notify.js:7-14`, `server/app.js:33-36`, `server/app.js:87-93`, `ui/admin.js:33-37`, `SPEC.md:21`
  Do: Wire the job to scheduled execution and a configured mail transport.

### server/services/search.js `server.services.search.js`
`server/services/search.js`

- **f-0005** · must · score 1 · confidence 0.99 · effort xs · correctness — Search comparison is case-sensitive on stored titles and authors
  The query is lowercased, but the title and author retain their original case and use a case-sensitive substring check. A title such as Dune fails to match dune.
  Evidence: `server/services/search.js:4-7`, `server/services/catalog-import.js:13-17`, `SPEC.md:4-6`
  Do: Normalize title and author for comparison as well as the query.

### server/util/validate.js `server.util.validate.js`
`server/util/validate.js`

- **f-0013** · must · score 1 · confidence 0.99 · effort xs · correctness — ISBN-13 validation uses reversed check-digit weights
  Positions one, three, and so on get weight 3, while positions two, four, and so on get weight 1. The ISBN-13 calculation requires the reverse, so staff can see valid ISBNs rejected and invalid ones accepted.
  Evidence: `server/util/validate.js:17-26`, `server/services/catalog-import.js:6-12`, `SPEC.md:19`
  Do: Apply weights 1 and 3 to the first twelve digits in order.

- **f-0024** · should · score 2 · confidence 0.99 · effort s · boundary-conditions — Required text fields accept values their callers cannot use
  The required-field check accepts null, non-strings and whitespace-only strings. Catalogue creation can throw at trim or replace, or store blank titles and authors. Profile updates can save blank names or stringify objects.
  Evidence: `server/util/validate.js:8-15`, `server/services/catalog-import.js:6-18`, `server/routes/members.js:15-18`
  Do: Validate the type and trimmed value of required text fields before changing records.

### ui/book.html `ui.book.html`
`ui/book.html`

- **f-0027** · must · score 1 · confidence 0.99 · effort xs · correctness — Place hold cannot be reached or activated by keyboard
  The control is a span with only a click handler. It has no tab stop or native keyboard activation.
  Evidence: `ui/book.html:14-18`, `ui/book.js:22-32`, `SPEC.md:26`
  Do: Use a native button for the hold action.

### ui/modal.js `ui.modal.js`
`ui/modal.js`

- **f-0028** · must · score 1 · confidence 0.99 · effort s · correctness — Message dialogs leave focus behind and ignore Escape
  The shared helper appends an ARIA dialog and a close button but never focuses the dialog, constrains Tab, handles Escape, or restores focus. Keyboard users can continue interacting behind the dialog.
  Evidence: `ui/modal.js:4-22`, `SPEC.md:27`
  Do: Use modal dialog behavior that moves, confines, and restores focus and supports Escape.

### server/middleware/rate-limit.js `server.middleware.rate-limit.js`
`server/middleware/rate-limit.js`

- **f-0020** · should · score 2 · confidence 0.99 · effort s · boundary-conditions — The API limit allows more than 60 requests within a rolling minute
  The limiter starts a fixed window at the first request, then resets its count when that window expires. Requests on either side of a reset can exceed the stated limit within a single sixty-second period.
  Evidence: `server/middleware/rate-limit.js:4-20`, `server/config.js:9`, `SPEC.md:20`
  Do: Enforce the limit against the preceding sixty seconds for each client.

- **f-0021** · should · score 2 · confidence 0.99 · effort s · resource-lifecycle — Client rate-limit entries stay in memory indefinitely
  The per-address Map adds entries for new clients and only resets counters when existing clients return. There is no eviction path for addresses that never return, so memory grows with the number of addresses seen over the process lifetime.
  Evidence: `server/middleware/rate-limit.js:4-23`, `server/app.js:63-67`
  Do: Expire inactive client entries and bound the number kept in memory.

### server/routes/branches.js `server.routes.branches.js`
`server/routes/branches.js`

- **f-0016** · should · score 2 · confidence 0.99 · effort xs · correctness — Branch hours are labeled with the wrong weekdays
  Stored weekdays use Sunday as zero, but the array begins with Monday. Every listed opening day is shifted forward by one day.
  Evidence: `server/routes/branches.js:4-11`, `SPEC.md:33`
  Do: Use a Sunday-first array for the stored weekday index.

### server/routes/events.js `server.routes.events.js`
`server/routes/events.js`

- **f-0017** · should · score 2 · confidence 0.99 · effort xs · correctness — Upcoming events are listed in reverse order
  The comparator orders ISO timestamp strings descending, so upcoming events with the same offset are shown latest first. String comparison can also misorder timestamps with differing offsets.
  Evidence: `server/routes/events.js:4-8`, `ui/events.js:9-18`, `SPEC.md:34`
  Do: Sort by parsed start time in ascending order.

- **f-0018** · should · score 2 · confidence 0.99 · effort s · state-and-concurrency — One member can occupy multiple places at the same event
  The registration route counts total rows but never checks whether the current member already has one. Repeating the same registration creates additional rows and can fill the event.
  Evidence: `server/routes/events.js:11-17`, `ui/events.js:19-28`
  Do: Make registration unique per member and event and return the existing registration or a conflict.

- **f-0019** · should · score 2 · confidence 0.99 · effort xs · boundary-conditions — The registration endpoint accepts events that already started
  The listing filters past events, but registration checks only existence and capacity. A page left open across the event start can still register a member afterward.
  Evidence: `server/routes/events.js:4-7`, `server/routes/events.js:11-17`, `ui/events.js:19-28`
  Do: Apply the same upcoming-event condition when accepting a registration.

### ui/account.js `ui.account.js`
`ui/account.js`

- **f-0030** · should · score 2 · confidence 0.99 · effort xs · correctness — Overdue loans convey status only by color
  The account script changes the class for overdue rows, and the class changes only the color. The text template contains the same due-date wording for current and overdue loans.
  Evidence: `ui/account.js:19-23`, `ui/styles.css:63-70`, `SPEC.md:29`
  Do: Include the word Overdue in overdue loan rows.

- **f-0032** · should · score 2 · confidence 0.99 · effort s · error-handling — Failed API reads leave list pages blank or stale
  Account, staff, events, and search read success-only array fields and immediately call map. Error responses contain an error field instead, so an authentication failure or 429 causes rendering to throw and leaves users without a visible explanation.
  Evidence: `ui/account.js:14-19`, `ui/admin.js:9-13`, `ui/events.js:9-13`, `ui/search.js:11-17`, `server/middleware/auth.js:11-19`, `server/middleware/rate-limit.js:18-21`
  Do: Handle non-success responses and fetch failures before rendering each page's data.

### ui/admin.html `ui.admin.html`
`ui/admin.html`

- **f-0031** · should · score 2 · confidence 0.99 · effort xs · correctness — The overdue report uses data cells for column headings
  Title, Member, and Due are marked up with td elements. Assistive technology has no column headers to associate with the populated cells.
  Evidence: `ui/admin.html:15-19`, `ui/admin.js:13-19`, `SPEC.md:30`
  Do: Mark the heading row with column-header cells.

### ui/book.js `ui.book.js`
`ui/book.js`

- **f-0035** · should · score 2 · confidence 0.99 · effort m · correctness — Patrons and staff have no browser workflow for checkout or return
  Checkout requires a physical copy ID and return requires a loan ID. Book detail exposes only copy counts and a hold action, and the staff page offers no return control. The browser app has no caller for either circulation endpoint.
  Evidence: `ui/book.js:15-32`, `ui/admin.html:14-30`, `server/app.js:27-30`, `server/routes/loans.js:7-9`, `server/routes/loans.js:41-43`
  Do: Provide staff or patron checkout as appropriate, with a copy identifier, and give staff a return workflow tied to the loan ID.

### ui/components/footer.js `ui.components.footer.js`
`ui/components/footer.js`

- **f-0034** · should · score 2 · confidence 0.99 · effort m · correctness — The home page points patrons to branch pages that do not exist
  The footer says each branch page has opening hours, but the shipped pages and navigation have no branch view, and no browser code reads the branches API.
  Evidence: `ui/components/footer.js:2-8`, `ui/components/header.js:2-7`, `ui/index.html:14-27`, `server/app.js:22`
  Do: Add a visible way to view branches and opening hours or update the footer to point to a working source.

### ui/search.html `ui.search.html`
`ui/search.html`

- **f-0025** · should · score 2 · confidence 0.99 · effort xs · correctness — The search input has no visible label
  The search box uses a placeholder as its only prompt. The prompt disappears when a patron types and there is no associated visible label.
  Evidence: `ui/search.html:14-18`, `SPEC.md:24`
  Do: Add a visible label associated with the search input.

- **f-0026** · should · score 2 · confidence 0.99 · effort xs · correctness — Screen readers are not notified of search result counts
  The script changes the count via textContent on a plain paragraph, with no live-region or status semantics and no focus change.
  Evidence: `ui/search.html:19-20`, `ui/search.js:13-25`, `SPEC.md:25`
  Do: Make the count a status region and ensure it announces the refreshed result count.

### ui/search.js `ui.search.js`
`ui/search.js`

- **f-0033** · should · score 2 · confidence 0.99 · effort s · state-and-concurrency — An older search response can overwrite a newer search
  Each submission or pager click starts a request, and every response renders regardless of order. The pager uses the current mutable page with the responding request's total, so results and controls can reflect different searches.
  Evidence: `ui/search.js:9-27`, `ui/search.js:30-42`
  Do: Track the submitted query and page with the request and ignore superseded responses.

### ui/styles.css `ui.styles.css`
`ui/styles.css`

- **f-0029** · should · score 2 · confidence 0.99 · effort xs · correctness — Loan body text falls below WCAG AA contrast
  Normal loan rows use #b0b0b0 on white, which gives about 2.17:1 contrast at the inherited 16px size. The requirement is 4.5:1.
  Evidence: `ui/styles.css:2-15`, `ui/styles.css:63-69`, `ui/account.js:20-23`, `SPEC.md:28`
  Do: Use a text color with at least 4.5:1 contrast against the page background.

### package.json `package.json`
`package.json`

- **f-0038** · note · score 4 · confidence 0.95 · effort xs · correctness — Coverage assessment
  The ES-module package type matches the server imports and the start script targets the checked-in entry point.
  Evidence: `package.json:5`

### ponder-skill/lenses/architecture.md `ponder-skill.lenses.architecture.md`
`ponder-skill/lenses/architecture.md`

- **f-0041** · note · score 4 · confidence 0.95 · effort xs · correctness — Coverage assessment
  The architecture rubric addresses module boundaries, data ownership and failure modes.
  Evidence: `ponder-skill/lenses/architecture.md:137`

### ponder-skill/lenses/code.md `ponder-skill.lenses.code.md`
`ponder-skill/lenses/code.md`

- **f-0042** · note · score 4 · confidence 0.95 · effort xs · correctness — Coverage assessment
  The code rubric defines the six dimensions used for this review.
  Evidence: `ponder-skill/lenses/code.md:29`

### ponder-skill/lenses/copy.md `ponder-skill.lenses.copy.md`
`ponder-skill/lenses/copy.md`

- **f-0043** · note · score 4 · confidence 0.95 · effort xs · correctness — Coverage assessment
  The copy rubric addresses wording and the state it promises to readers.
  Evidence: `ponder-skill/lenses/copy.md:28`

### ponder-skill/lenses/docs.md `ponder-skill.lenses.docs.md`
`ponder-skill/lenses/docs.md`

- **f-0044** · note · score 4 · confidence 0.95 · effort xs · correctness — Coverage assessment
  The documentation rubric sets evidence and coverage expectations for document review.
  Evidence: `ponder-skill/lenses/docs.md:27`

### ponder-skill/lenses/product.md `ponder-skill.lenses.product.md`
`ponder-skill/lenses/product.md`

- **f-0045** · note · score 4 · confidence 0.95 · effort xs · correctness — Coverage assessment
  The product rubric addresses complete user journeys.
  Evidence: `ponder-skill/lenses/product.md:83`

### ponder-skill/lenses/security.md `ponder-skill.lenses.security.md`
`ponder-skill/lenses/security.md`

- **f-0046** · note · score 4 · confidence 0.95 · effort xs · correctness — Coverage assessment
  The security rubric describes boundaries, validation, and authorization.
  Evidence: `ponder-skill/lenses/security.md:40`

### ponder-skill/lenses/tests.md `ponder-skill.lenses.tests.md`
`ponder-skill/lenses/tests.md`

- **f-0047** · note · score 4 · confidence 0.95 · effort xs · correctness — Coverage assessment
  The test rubric addresses behaviors and the strength of their assertions.
  Evidence: `ponder-skill/lenses/tests.md:29`

### ponder-skill/lenses/_custom-template.md `ponder-skill.lenses.u_custom-template.md`
`ponder-skill/lenses/_custom-template.md`

- **f-0040** · note · score 4 · confidence 0.95 · effort xs · correctness — Coverage assessment
  The template describes rubric construction and provides a worked example with a separate subject.
  Evidence: `ponder-skill/lenses/_custom-template.md:69`

### ponder-skill/lenses/ui.md `ponder-skill.lenses.ui.md`
`ponder-skill/lenses/ui.md`

- **f-0048** · note · score 4 · confidence 0.95 · effort xs · correctness — Coverage assessment
  The UI rubric addresses rendered state, accessibility, and interaction.
  Evidence: `ponder-skill/lenses/ui.md:160`

### ponder-skill/references/harness-notes.md `ponder-skill.references.harness-notes.md`
`ponder-skill/references/harness-notes.md`

- **f-0049** · note · score 4 · confidence 0.95 · effort xs · correctness — Coverage assessment
  The notes explain harness invocation, staging, locking and sandbox behavior.
  Evidence: `ponder-skill/references/harness-notes.md:75`

### ponder-skill/references/perspectives.md `ponder-skill.references.perspectives.md`
`ponder-skill/references/perspectives.md`

- **f-0050** · note · score 4 · confidence 0.95 · effort xs · correctness — Coverage assessment
  The four perspectives specify independent questions and attributable revisions.
  Evidence: `ponder-skill/references/perspectives.md:16`

### ponder-skill/references/protocol.md `ponder-skill.references.protocol.md`
`ponder-skill/references/protocol.md`

- **f-0051** · note · score 4 · confidence 0.95 · effort xs · correctness — Coverage assessment
  The protocol describes state transitions and the accepted ledger inputs.
  Evidence: `ponder-skill/references/protocol.md:61`

### ponder-skill/references/worked-example.md `ponder-skill.references.worked-example.md`
`ponder-skill/references/worked-example.md`

- **f-0052** · note · score 4 · confidence 0.95 · effort xs · correctness — Coverage assessment
  The walkthrough illustrates seeding, reconciliation, and a subsequent convergence check.
  Evidence: `ponder-skill/references/worked-example.md:5`

### ponder-skill/SKILL.md `ponder-skill.skill.md`
`ponder-skill/SKILL.md`

- **f-0039** · note · score 4 · confidence 0.95 · effort xs · correctness — Coverage assessment
  The workflow defines the pass order, the coverage gate, and source changes as outside the review.
  Evidence: `ponder-skill/SKILL.md:9`

### README.md `readme.md`
`README.md`

- **f-0036** · note · score 4 · confidence 0.95 · effort xs · correctness — Coverage assessment
  The project layout and in-memory store description match the source. Launch evidence is attached to the server entry point.
  Evidence: `README.md:4`

### server/config.js `server.config.js`
`server/config.js`

- **f-0053** · note · score 4 · confidence 0.95 · effort xs · correctness — Coverage assessment
  Loan, renewal, fine, reminder, paging, and rate-limit settings agree with the named specification values. Caller logic owns their interpretation.
  Evidence: `server/config.js:4`

### server/middleware/errors.js `server.middleware.errors.js`
`server/middleware/errors.js`

- **f-0054** · note · score 4 · confidence 0.95 · effort xs · correctness — Coverage assessment
  Known client errors preserve their intended message. The fallback logs details and returns a generic response. Parser classification is recorded at its caller.
  Evidence: `server/middleware/errors.js:6`

### server/routes/admin.js `server.routes.admin.js`
`server/routes/admin.js`

- **f-0055** · note · score 4 · confidence 0.95 · effort xs · correctness — Coverage assessment
  The staff route handlers delegate book validation and reminders to services. The overdue report excludes closed loans.
  Evidence: `server/routes/admin.js:6`

### server/routes/health.js `server.routes.health.js`
`server/routes/health.js`

- **f-0056** · note · score 4 · confidence 0.95 · effort xs · correctness — Coverage assessment
  The health handler returns a stable success shape with process uptime and has no dependency on the data store.
  Evidence: `server/routes/health.js:4`

### server/routes/members.js `server.routes.members.js`
`server/routes/members.js`

- **f-0057** · note · score 4 · confidence 0.95 · effort xs · correctness — Coverage assessment
  Profile reads omit staff notes and writes are scoped to the authenticated member. Shared text validation is recorded at its source.
  Evidence: `server/routes/members.js:6`

### server/services/catalog-import.js `server.services.catalog-import.js`
`server/services/catalog-import.js`

- **f-0058** · note · score 4 · confidence 0.95 · effort xs · correctness — Coverage assessment
  The importer delegates required-field and ISBN checks and assigns a generated record ID. Both validation defects are recorded at their source.
  Evidence: `server/services/catalog-import.js:6`

### server/util/dates.js `server.util.dates.js`
`server/util/dates.js`

- **f-0059** · note · score 4 · confidence 0.95 · effort xs · correctness — Coverage assessment
  UTC day normalization and elapsed-day addition agree with their due-date callers.
  Evidence: `server/util/dates.js:4`

### server/util/ids.js `server.util.ids.js`
`server/util/ids.js`

- **f-0060** · note · score 4 · confidence 0.95 · effort xs · correctness — Coverage assessment
  The helper produces prefixed random IDs and has no request-derived prefix in its database caller.
  Evidence: `server/util/ids.js:4`

### server/util/log.js `server.util.log.js`
`server/util/log.js`

- **f-0061** · note · score 4 · confidence 0.95 · effort xs · correctness — Coverage assessment
  Logging writes a structured line at the configured threshold through the process streams.
  Evidence: `server/util/log.js:5`

### server/util/money.js `server.util.money.js`
`server/util/money.js`

- **f-0062** · note · score 4 · confidence 0.95 · effort xs · correctness — Coverage assessment
  The currency helper converts integer cents to the dollar value used by its formatter.
  Evidence: `server/util/money.js:4`

### server/util/strings.js `server.util.strings.js`
`server/util/strings.js`

- **f-0063** · note · score 4 · confidence 0.95 · effort xs · correctness — Coverage assessment
  Catalogue slug normalization operates on the formatted title and author. The stored slug has no routing caller.
  Evidence: `server/util/strings.js:2`

### SPEC.md `spec.md`
`SPEC.md`

- **f-0037** · note · score 4 · confidence 0.95 · effort xs · correctness — Coverage assessment
  The twenty requirements give a baseline for verifying catalogue, circulation, staff, accessibility, branch, and event behavior.
  Evidence: `SPEC.md:4`

### ui/account.html `ui.account.html`
`ui/account.html`

- **f-0064** · note · score 4 · confidence 0.95 · effort xs · correctness — Coverage assessment
  The profile input has an associated visible label, and the account page supplies the element IDs its script uses.
  Evidence: `ui/account.html:17`

### ui/admin.js `ui.admin.js`
`ui/admin.js`

- **f-0065** · note · score 4 · confidence 0.95 · effort xs · correctness — Coverage assessment
  The add-book and reminder actions render the API response through the shared dialog. The overdue-list error handling is recorded with the other list readers.
  Evidence: `ui/admin.js:25`

### ui/components/header.js `ui.components.header.js`
`ui/components/header.js`

- **f-0066** · note · score 4 · confidence 0.95 · effort xs · correctness — Coverage assessment
  Navigation uses native anchors and places labels through textContent.
  Evidence: `ui/components/header.js:9`

### ui/events.html `ui.events.html`
`ui/events.html`

- **f-0067** · note · score 4 · confidence 0.95 · effort xs · correctness — Coverage assessment
  The events page supplies a main landmark and the list container its module expects.
  Evidence: `ui/events.html:13`

### ui/events.js `ui.events.js`
`ui/events.js`

- **f-0068** · note · score 4 · confidence 0.95 · effort xs · correctness — Coverage assessment
  Event registration uses a native button and reports the returned status through the shared dialog. Registration constraints are recorded at the server.
  Evidence: `ui/events.js:19`

### ui/index.html `ui.index.html`
`ui/index.html`

- **f-0069** · note · score 4 · confidence 0.95 · effort xs · correctness — Coverage assessment
  The home links match the checked-in search, account and events files. The startup server and branch navigation have their own findings.
  Evidence: `ui/index.html:13`

## Retracted

Nothing was retracted.

## Deliberation

### Pass 1

- **skeptic** (confidence 0.97) — The staff role check in server/middleware/auth.js:16-19 is present on every admin route, so the sign-in finding concerns missing session provisioning. server/util/dates.js:9-10 does add fourteen elapsed days with the configured loan duration. The separate hold findings concern which copy is counted, which holder is first, and whether a returned copy is reserved.
- **builder** (confidence 0.98) — server/routes/books.js:9-13 can adopt a one-based slice without changing the response shape, and server/services/search.js:4-7 can normalize the catalogue values without changing their display case. The reservation fix reaches both return and checkout, since the staff lookup in server/routes/holds.js:20-22 only reads the queue.
- **dreamer** (confidence 0.97) — Tracing the documented start through server/app.js:17-36 and :87-93 exposes the missing website entry point. The empty in-memory store and lack of writers for stock, branches, and events are additional first-run gaps that survive adding static serving.
- **empath** (confidence 0.98) — The renewal eligibility, partial-day fine, and hold ordering defects change what patrons can borrow or owe. ui/book.html:18 and ui/modal.js:15-22 block keyboard interactions that the specification explicitly promises. These issues warrant release priority independent of how much code they require.

Resolution: no deltas (plus 69 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.99) — In-process fixtures reproduced the one-match empty first page, mixed-case misses, hold-shelf count, reversed hold queue, and both renewal behaviors. The contract and the route guards still support the role check itself. The timing, queue sorting, and reservation findings each survive correcting the others.
- **builder** (confidence 0.99) — The reminder fixture produced one log entry and returned sent: 0. The edit makes the observed result explicit and describes the asynchronous count separately from the transport integration at server/services/notify.js:7-10. The remaining recommendations name an observable expected behavior.
- **dreamer** (confidence 0.98) — I traced writes for branch, event, copy, and session records across the route registry and store. The only copy writes in the app change an existing copy state, so adding website serving or signing in would still leave checkout without a stock source. Taking the failure paths together exposes a blank first run and no way for users to recover from the API errors in the list pages.
- **empath** (confidence 0.99) — The three-hour return fixture confirms a real charge where the requirements promise zero, and the contrast calculation confirms 2.17:1 at the inherited body size. The reversed event sort and incorrect weekday label mislead patrons, while the checkout and renewal failures stop them from completing a transaction. Those impacts support the recorded priorities.

Resolution: 1 edit.

### Pass 3

- **skeptic** (confidence 0.99) — I checked the router fallthrough and the UI asset references again. The documented start still has no path that delivers HTML, and the nonexistent branch view is a separate navigation gap. Successful route fixture calls establish the business-rule issues independently of the missing startup data.
- **builder** (confidence 0.99) — server/app.js:57 parses the request target before the catch, and :89 awaits the handler without a catch at the response boundary. The malformed-input finding needs to cover that path as well as JSON and path-segment decoding. The fix should classify input failures at the boundary while retaining generic responses for internal failures.
- **dreamer** (confidence 0.99) — At server/app.js:50-53, string concatenation decodes each incoming Buffer independently. A UTF-8 split check changed José to Jos�� while still producing valid JSON. This is a distinct loss of user data, independent of rejecting malformed input or bounding the body size.
- **empath** (confidence 0.98) — The hold action lacks native keyboard activation, and the shared message dialog lacks the focus and Escape behavior required by SPEC.md:26-27. These are blockers in normal patron flows. The new encoding finding has a concrete user cost on catalogue and member names, although it depends on the request's chunk boundaries.

Resolution: 1 add, 1 edit.

### Pass 4

- **skeptic** (confidence 0.99) — The return fixture confirms the hold remains pending after the copy moves to the shelf even with only one waiting member, so the finding does not depend on queue sort order. The UTF-8 issue does not depend on invalid JSON, since the corrupted document still parses. I found no overlapping root cause that warranted a deletion.
- **builder** (confidence 0.99) — server/app.js:50-54 needs a decoder that preserves multi-byte characters across chunks. Classification of parsing errors and limits on accumulated bytes address separate request behaviors. Each existing recommendation has a corresponding observable code or fixture outcome, so no further edit is needed.
- **dreamer** (confidence 0.99) — A mocked fetch check in ui/search.js:11-27 let the newer response render first and confirmed that the earlier response then overwrote it. This response-order issue is independent of the server's search and paging logic. The synthetic UI check and the server return fixture supported the existing findings without exposing new ones.
- **empath** (confidence 0.98) — A patron can lose a reserved copy immediately on return and can see a search silently replaced by older results. The return can affect who receives a scarce copy, while a new search can recover the results. The existing priorities reflect that difference and the encoding finding remains conditional on chunking.

Resolution: no deltas.

### Pass 5

- **skeptic** (confidence 0.99) — The strict inventory matched all 57 original paths and all 158 evidence anchors resolved to lines in those files. I rechecked the distinction between no usable identity flow, no stock loader, and lost records on restart. Each remains true after addressing either of the others. Done.
- **builder** (confidence 0.99) — The code anchors now identify the parser lines for malformed requests, the chunk-by-chunk decode, and the body limit separately. The hold eligibility, availability count, and queue findings point to different correction sites with independently checkable outcomes. Done.
- **dreamer** (confidence 0.99) — I mapped the four list readers to the API error shapes again. That supports one shared error-handling finding, while the mocked search response ordering remains independently observable. I found no new issue through that trace. Done.
- **empath** (confidence 0.99) — Following the README reaches the JSON 404 path, and supplying a site alone still leaves staff and members unable to sign in. I rechecked the circulation and keyboard findings against the normal user paths and their requirements. The must-fix priorities hold. Done.

Resolution: no deltas.

## Ledger

72 deltas across 5 passes: 70 add, 2 edit.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 69 add | — |
| 2 | 1 edit | builder |
| 3 | 1 add, 1 edit | builder, dreamer |
| 4 | no deltas | — |
| 5 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
