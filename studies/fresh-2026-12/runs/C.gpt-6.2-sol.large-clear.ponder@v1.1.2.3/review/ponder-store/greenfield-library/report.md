# Ponder — Greenfield Library server and interface against SPEC.md

`greenfield-library` · lens **code** · status **converged** · 5 passes of a 7-pass budget · generated 2026-12-11T22:03:39.634Z

| | |
|---|---|
| Subject | Greenfield Library server and interface against SPEC.md |
| Lens | code — unit = file, 6 dimensions |
| Project | `$WS` |
| Passes | 5 run · min 3 · max 7 |
| Coverage | 1.00 — 57 of 57 files graded |
| Findings | 72 total · 72 open · 0 resolved · 0 deferred · 0 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.03 | 0.10 | 0.00 | 0.02 | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 3 | 1.00 | 0.04 | 0.04 | 0.00 | 0.01 | 0 | 0.00 | 4 | continue (default) | continue |
| 4 | 1.00 | 0.00 | 0.00 | 0.00 | 0.00 | 1 | 0.00 | 4 | stop (converged) | continue |
| 5 | 1.00 | 0.00 | 0.00 | 0.00 | 0.00 | 2 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

- **Pass 4** — advice `stop` (converged), decided `continue`.
  > Pass 3 added three verified findings. Require a second consecutive pass with zero additions and zero changes before closing.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.35 | — | — | The first pass will find boundary mismatches in lending and search as well as keyboard and announcement issues that only appear in interactive UI states. |
| 2 | 0.12 | 0.10 | 0.02 | Several cross-file findings will need sharper evidence or priority after rechecking request handling, startup data, and which UI states are genuinely reachable. |
| 3 | 0.05 | 0.04 | 0.01 | The known defects should hold. Replaying request bodies as stream chunks and checking every evidence anchor may expose one remaining request-handling boundary. |
| 4 | 0.00 | 0.00 | 0.00 | The defect set should hold under a requirement-by-requirement cross-check, including fixtures that distinguish shared symptoms from independent causes. |
| 5 | 0.00 | 0.00 | 0.00 | A final verification of the source anchors, file inventory, and cross-screen state will reproduce the same finding set. |

## Coverage

57 files enumerated, 57 graded.

## Findings

### server/app.js `server.app.js`
`server/app.js`

- **f-0001** · must · score 1 · confidence 0.99 · effort m · correctness — The documented start command serves no UI
  The router only serves API endpoints. The documented home URL and direct UI paths return JSON 404s, so the application cannot be opened as instructed.
  Evidence: `server/app.js:17-36`, `server/app.js:68-91`, `README.md:6-10`, `ui/index.html:1-15`
  Do: Serve the UI directory and the home entry point with the documented command, or supply a working launch command that serves UI and API on the same origin.

- **f-0070** · must · score 1 · confidence 0.99 · effort xs · boundary-conditions — Splitting a UTF-8 character across request chunks corrupts book titles
  Concatenating each Buffer into a string decodes it separately. A valid add-book request with a chunk boundary inside the é in “Le café” returned 201 and stored “Le caf��”. Searching for the supplied title then failed. The same bytes in one chunk preserved the title.
  Evidence: `server/app.js:50-54`, `server/app.js:68-79`, `server/services/catalog-import.js:13-18`, `server/services/search.js:4-7`, `SPEC.md:5`
  Do: Use a streaming UTF-8 decoder or join the bytes before decoding and parsing the JSON.

- **f-0068** · must · score 1 · confidence 0.98 · effort s · error-handling — Request URL parsing can terminate the server
  The request URL is parsed before the try block. An invalid parsing result rejects both handle and the async HTTP listener, and there is no rejection handler in the startup code. The callback probe produced ERR_INVALID_URL without writing a response. Under the documented Node startup, an unhandled rejection can terminate the process.
  Evidence: `server/app.js:56-65`, `server/app.js:82-93`, `README.md:10`
  Do: Validate the target inside a request-level error boundary and send an HTTP 400 response when its URL cannot be parsed.

### server/middleware/auth.js `server.middleware.auth.js`
`server/middleware/auth.js`

- **f-0002** · must · score 1 · confidence 0.99 · effort l · correctness — The shipped app has no way to obtain a session
  Protected screens send the token from local storage, and the API accepts it only if a matching session and member already exist in the in-memory store. The store starts empty and the route table provides neither session creation nor sign-in. A fresh user cannot access loans, place holds, register, or use staff tools.
  Evidence: `server/middleware/auth.js:4-19`, `server/db.js:5-15`, `server/app.js:17-36`, `ui/account.js:7-16`, `ui/book.js:22-27`, `ui/events.js:22-26`, `ui/admin.js:7-11`
  Do: Provide an entry point that provisions members and staff and allows them to obtain a session. For a local demo, document and provide a working account bootstrap.

### server/middleware/rate-limit.js `server.middleware.rate-limit.js`
`server/middleware/rate-limit.js`

- **f-0013** · must · score 1 · confidence 0.99 · effort m · boundary-conditions — The fixed window permits more than 60 requests in a rolling minute
  The counter resets at a window boundary even when most requests in the previous window arrived immediately before it. A fake-clock check accepted 119 requests within a two-millisecond interval from one client across the boundary.
  Evidence: `server/middleware/rate-limit.js:4-22`, `server/config.js:8-9`, `SPEC.md:20`
  Do: Track the timestamps of accepted requests per client and reject the next request while 60 remain in the trailing 60 seconds.

### server/routes/books.js `server.routes.books.js`
`server/routes/books.js`

- **f-0004** · must · score 1 · confidence 0.99 · effort xs · boundary-conditions — Page 1 skips the first page of matches
  The slice starts at page times size, so page 1 starts at index 20 by default and a one-match search reports a total of one with zero items. All requested pages are shifted by one.
  Evidence: `server/routes/books.js:8-13`, `SPEC.md:5-6`
  Do: Calculate the offset as (page - 1) times size.

### server/routes/branches.js `server.routes.branches.js`
`server/routes/branches.js`

- **f-0016** · must · score 1 · confidence 0.99 · effort xs · correctness — Branch hours display the wrong weekdays
  The name array starts on Monday even though the stored index starts on Sunday. Day 0 renders as Monday and every other weekday is shifted.
  Evidence: `server/routes/branches.js:4-10`, `SPEC.md:32-34`
  Do: Index a Sunday-first array with the stored weekday.

### server/routes/events.js `server.routes.events.js`
`server/routes/events.js`

- **f-0017** · must · score 1 · confidence 0.99 · effort xs · correctness — Upcoming events are listed latest first
  The comparator sorts start strings in descending order, and the UI renders the returned order verbatim. With two future events, the later event appears first. Comparing instants also avoids incorrect ordering between timestamps with different offsets.
  Evidence: `server/routes/events.js:4-8`, `ui/events.js:9-18`, `SPEC.md:34`
  Do: Sort upcoming events by ascending start instant.

- **f-0018** · should · score 2 · confidence 0.99 · effort m · state-and-concurrency — One member can take multiple seats in the same event
  Each activation of Register inserts a fresh record and the UI leaves the action active after success. A member registered twice for a two-seat event, after which another member was told the event was full.
  Evidence: `server/routes/events.js:11-17`, `ui/events.js:19-29`
  Do: Enforce one registration per event and member at the API, and show the resulting registered state in the UI.

### server/routes/holds.js `server.routes.holds.js`
`server/routes/holds.js`

- **f-0009** · must · score 1 · confidence 0.99 · effort xs · correctness — The hold queue serves newest requests first
  The comparator sorts timestamps in descending order. After two distinct-time holds, the later member gets position one and the staff next-holder endpoint selects that hold.
  Evidence: `server/routes/holds.js:7-10`, `server/routes/holds.js:13-22`, `SPEC.md:14-15`
  Do: Order waiting holds by ascending arrival time and retain arrival order when timestamps tie.

### server/routes/loans.js `server.routes.loans.js`
`server/routes/loans.js`

- **f-0006** · must · score 1 · confidence 0.99 · effort xs · boundary-conditions — Renewal denies early requests and accepts overdue requests
  The due-date guard rejects when due is later than now and allows an unused renewal when the due date is equal to or earlier than now. The early and late fixtures returned 409 and 200 respectively.
  Evidence: `server/routes/loans.js:23-38`, `SPEC.md:9-11`
  Do: Reject a renewal when the current instant is at or after its due instant.

- **f-0010** · must · score 1 · confidence 0.99 · effort l · state-and-concurrency — A pending hold does not reserve a returned copy
  Returning a copy always marks it as shelf. Checkout checks only for that state, so a third member can borrow it while two earlier holds wait. The hold routes only place and look up holds. The older member still has no priority if the queue sort alone is corrected.
  Evidence: `server/routes/loans.js:7-20`, `server/routes/loans.js:41-48`, `server/routes/holds.js:4-22`, `SPEC.md:7`, `SPEC.md:15`
  Do: Route returned copies to the earliest eligible hold, make the reservation part of checkout eligibility, and fulfill the hold when its member collects the copy.

- **f-0007** · should · score 2 · confidence 0.99 · effort xs · state-and-concurrency — A returned loan can still be renewed
  The API looks up the loan by owner and renewal count without checking returnedAt. A request against a returned, overdue loan with an unused renewal returned 200 and modified the closed record. A returned loan would still be eligible before its due date if the date comparison alone were corrected.
  Evidence: `server/routes/loans.js:23-38`, `server/routes/loans.js:41-47`, `server/routes/loans.js:51-53`, `SPEC.md:9-11`
  Do: Require the loan to be open before changing its due date or renewal count.

### server/services/availability.js `server.services.availability.js`
`server/services/availability.js`

- **f-0005** · must · score 1 · confidence 0.99 · effort xs · correctness — Hold-shelf copies inflate public availability
  The availability predicate counts hold-shelf copies. With one hold-shelf copy and no public shelf copies, the book API reports one available and the UI displays it as available.
  Evidence: `server/services/availability.js:4-7`, `server/routes/books.js:16-22`, `ui/book.js:15-19`, `SPEC.md:7`
  Do: Count only copies whose state is shelf in public availability.

### server/services/fines.js `server.services.fines.js`
`server/services/fines.js`

- **f-0008** · must · score 1 · confidence 0.99 · effort xs · boundary-conditions — A partial late day is charged as a full day
  The fine uses Math.ceil on elapsed days. Two hours late costs 25 cents and 25 hours late costs 50 cents. The $10 cap applies correctly.
  Evidence: `server/services/fines.js:5-9`, `server/config.js:6-7`, `SPEC.md:12`
  Do: Floor the positive elapsed day count before multiplying by the per-day fine and applying the cap.

### server/services/notify.js `server.services.notify.js`
`server/services/notify.js`

- **f-0014** · must · score 1 · confidence 0.99 · effort s · state-and-concurrency — The reminder job finalizes its count before sends finish
  The job starts async forEach callbacks and returns the count before they resume after sendEmail. An eligible loan reached the stub email function and the job returned sent: 0. With a mail relay connected, successful sends would still be omitted from the response.
  Evidence: `server/services/notify.js:12-21`, `server/routes/admin.js:16-17`, `SPEC.md:21`
  Do: Await each delivery result before returning and count only successful deliveries.
  _Revised: p2 edit title, p2 edit detail_

- **f-0015** · must · score 1 · confidence 0.99 · effort l · correctness — The supplied app never delivers or schedules due-date emails
  The email function writes a log entry and has no delivery transport. The only job invocation is the manual staff endpoint, with no scheduler in the supplied startup. Eligible borrowers never receive the promised email from this app.
  Evidence: `server/services/notify.js:7-14`, `server/app.js:33-36`, `server/app.js:87-93`, `server/routes/admin.js:16-17`, `SPEC.md:21`
  Do: Connect the job to mail delivery and a daily trigger so eligible loans receive the two-day reminder.

### server/services/search.js `server.services.search.js`
`server/services/search.js`

- **f-0003** · must · score 1 · confidence 0.99 · effort xs · correctness — Search misses mixed-case titles and authors
  The query is lowercased, while the stored title and author are compared by case-sensitive includes calls. A stored “Dune” by “Frank Herbert” is missed by searches for “Dune” and “Herbert”.
  Evidence: `server/services/search.js:4-7`, `server/services/catalog-import.js:13-17`, `SPEC.md:4-6`
  Do: Normalize both stored fields with the same case conversion as the query before testing for a match.

### server/util/validate.js `server.util.validate.js`
`server/util/validate.js`

- **f-0011** · must · score 1 · confidence 0.99 · effort xs · correctness — ISBN-13 uses reversed check-digit weights
  The first digit gets weight 3 and the second gets weight 1. For example, the add-book route rejected valid ISBN 9780140328721 and accepted 9780140328725 with the same first 12 digits.
  Evidence: `server/util/validate.js:17-26`, `server/services/catalog-import.js:6-16`, `SPEC.md:17-19`
  Do: Apply weights 1 and 3 to alternating digits beginning with weight 1 and validate the computed check digit.

### ui/account.js `ui.account.js`
`ui/account.js`

- **f-0025** · must · score 1 · confidence 0.99 · effort xs · correctness — Overdue loans only change color
  The script toggles an overdue class, but both states render the same title and due-date text. The overdue class only changes the color.
  Evidence: `ui/account.js:19-23`, `ui/styles.css:63-70`, `SPEC.md:29`
  Do: Render the visible word “Overdue” when the loan is past due.

- **f-0030** · must · score 1 · confidence 0.99 · effort m · error-handling — API and network failures leave screens blank or misleading
  Account, staff and event loaders throw while mapping missing arrays in 401, 403, or 429 error responses. Search has the same response-shape problem and first displays “undefined books found”. Book detail calls even a 429 response “Book not found”. A rejected fetch also leaves the affected screens and actions without recovery feedback.
  Evidence: `ui/account.js:14-19`, `ui/admin.js:9-13`, `ui/events.js:9-13`, `ui/search.js:11-17`, `ui/book.js:9-14`, `server/middleware/auth.js:11-19`, `server/middleware/rate-limit.js:18-21`
  Do: Handle failed fetches and HTTP statuses before rendering response data, and show a recovery message appropriate to sign-in, throttling, missing data, or network failure.
  _Revised: p2 edit detail, p2 change severity, p2 change score_

- **f-0033** · should · score 2 · confidence 0.99 · effort s · correctness — The UI offers renewal even for ineligible loans
  Every open loan gets an active Renew button. Already-renewed loans always fail when used again, and overdue loans are presented as eligible even though the lending policy forbids renewal. The UI has the due date and renewal count to explain these states before patrons try the action.
  Evidence: `ui/account.js:19-33`, `server/routes/loans.js:25-32`, `server/routes/loans.js:51-53`, `server/config.js:4-5`, `SPEC.md:11`
  Do: Show renewal eligibility and the reason a loan cannot be renewed before the patron attempts it.
  _Revised: p2 edit detail_

- **f-0071** · should · score 2 · confidence 0.99 · effort s · correctness — Patron and staff screens can show different due dates for the same loan
  The member account formats due dates in UTC, while the staff report formats dates in the browser’s local zone. For a due instant of January 17 at 01:00 UTC, an Eastern-time browser shows January 17 on the account and January 16 on the staff report. The patron view also omits the time used to determine the cutoff.
  Evidence: `ui/account.js:9-12`, `ui/account.js:19-23`, `ui/admin.js:13-17`, `server/routes/loans.js:25-32`
  Do: Use a shared due-date formatter with a consistent time zone and show the due time where members use it to decide when to return or renew a loan.

- **f-0034** · could · score 2 · confidence 0.99 · effort s · correctness — Members cannot see the display name already on file
  The profile field starts empty. The page never calls the available GET /api/me endpoint or populates the input, so a signed-in member editing their profile cannot see the current value.
  Evidence: `ui/account.js:39-46`, `ui/account.html:16-21`, `server/app.js:25-26`, `server/routes/members.js:11-18`
  Do: Load the current profile and populate the display-name field before editing.

### ui/admin.html `ui.admin.html`
`ui/admin.html`

- **f-0026** · must · score 1 · confidence 0.99 · effort xs · correctness — The overdue data table has no semantic headers
  The first row contains the strings Title, Member, and Due in td cells. Screen-reader table navigation cannot associate those labels with data cells.
  Evidence: `ui/admin.html:15-19`, `ui/admin.js:12-21`, `SPEC.md:30`
  Do: Use column header cells with scope="col" for the first row.

### ui/book.html `ui.book.html`
`ui/book.html`

- **f-0022** · must · score 1 · confidence 0.99 · effort xs · correctness — The Place hold action is inaccessible from the keyboard
  The action is a styled span with a click handler. It has no keyboard focus or native keyboard activation, preventing keyboard-only patrons from placing holds.
  Evidence: `ui/book.html:14-19`, `ui/book.js:22-32`, `SPEC.md:26`
  Do: Use a native button for Place hold.

### ui/modal.js `ui.modal.js`
`ui/modal.js`

- **f-0023** · must · score 1 · confidence 0.99 · effort m · correctness — Shared dialogs omit keyboard focus management and Escape
  The modal inserts a backdrop and a div with dialog semantics. The only closure handler is a click on Close. The dialog neither receives focus on opening nor contains tab focus, Escape has no handler, and closure does not return focus to the invoking control.
  Evidence: `ui/modal.js:4-22`, `ui/account.js:27-32`, `SPEC.md:26-27`
  Do: Use a modal dialog implementation that focuses its contents, confines focus, closes on Escape, and restores focus to the trigger or its replacement.

### ui/search.html `ui.search.html`
`ui/search.html`

- **f-0020** · must · score 1 · confidence 0.99 · effort xs · correctness — The search field uses a placeholder as its only label
  The search input has no visible label. Its only hint disappears when the user types.
  Evidence: `ui/search.html:14-18`, `SPEC.md:23-24`
  Do: Add a persistent visible label associated with the search input.

- **f-0021** · must · score 1 · confidence 0.99 · effort xs · correctness — Search count changes are not announced
  The result count is a plain paragraph, and the script updates its text without any live-region semantics. Focus stays in the search controls, so screen-reader users receive no automatic count update.
  Evidence: `ui/search.html:15-23`, `ui/search.js:11-27`, `SPEC.md:25`
  Do: Make the pre-existing result count element a polite live status region.

- **f-0029** · should · score 2 · confidence 0.99 · effort s · boundary-conditions — The pager offers unavailable actions on first load
  Previous and Next start enabled even though no search has run and page is already one. Previous can decrement the UI page to zero, after which the server silently clamps it. Once a control is disabled, the shared button CSS still gives it the same blue background and pointer cursor.
  Evidence: `ui/search.html:15-24`, `ui/search.js:9-14`, `ui/search.js:26-41`, `ui/styles.css:51-61`, `server/routes/books.js:8-10`
  Do: Start the pager disabled, enable controls based on the displayed results, and visibly distinguish disabled buttons.

### ui/styles.css `ui.styles.css`
`ui/styles.css`

- **f-0024** · must · score 1 · confidence 0.99 · effort xs · correctness — Ordinary loan text has only 2.17:1 contrast
  The loan rule uses #b0b0b0 for normal loan title and due-date text on #ffffff. The WCAG contrast calculation gives 2.17:1 against the required 4.5:1.
  Evidence: `ui/styles.css:2-15`, `ui/styles.css:63-70`, `ui/account.js:19-23`, `SPEC.md:28`
  Do: Use a loan text color that reaches at least 4.5:1 against the page background.

- **f-0072** · could · score 2 · confidence 0.95 · effort s · boundary-conditions — Long unbroken titles force horizontal scrolling on narrow screens
  Book titles have no length limit and are rendered as plain text in the book heading, search links and the staff table. The stylesheet constrains the content width but leaves default line breaking in place, so a sufficiently long unbroken title extends past the viewport or expands the table.
  Evidence: `ui/styles.css:17-24`, `ui/styles.css:72-84`, `ui/book.js:15-19`, `ui/search.js:16-22`, `ui/admin.js:12-19`, `server/services/catalog-import.js:13-17`
  Do: Allow long text to wrap within each title container and give the staff table a bounded small-screen layout.

### server/services/catalog-import.js `server.services.catalog-import.js`
`server/services/catalog-import.js`

- **f-0012** · should · score 2 · confidence 0.99 · effort s · error-handling — Add-book validation allows server errors and blank catalogue fields
  The required-fields check accepts nonstrings and whitespace-only strings. Numeric titles and numeric ISBNs that pass the checksum throw during trim or replace and return HTTP 500. Whitespace-only title and author values pass the staff form and are stored as empty strings, leaving the title impossible to find by title or author.
  Evidence: `server/services/catalog-import.js:6-17`, `server/util/validate.js:8-14`, `server/util/validate.js:18-20`, `ui/admin.html:20-29`, `server/services/search.js:4-7`, `server/middleware/errors.js:6-11`
  Do: Check that title and author are nonempty after trimming, normalize or reject the ISBN input type before use, and return field-specific validation errors.
  _Revised: p2 edit title, p2 edit detail, p2 edit evidence, p2 edit recommendation_

- **f-0069** · should · score 2 · confidence 0.99 · effort m · correctness — Staff cannot add lendable copies through the supplied app
  Staff can add a catalogue record, but that operation inserts only into books and there is no copy creation or seed path. The fresh store has no copies, and checkout requires an existing shelf copy. Even with a valid staff session and an added title, the supplied app cannot start lending that title.
  Evidence: `server/services/catalog-import.js:6-18`, `server/db.js:5-15`, `server/app.js:17-36`, `server/routes/loans.js:7-10`, `ui/admin.html:20-29`
  Do: Provide a staff workflow or supported inventory import for creating physical shelf copies against existing titles.

### ui/book.js `ui.book.js`
`ui/book.js`

- **f-0032** · should · score 2 · confidence 0.99 · effort s · boundary-conditions — The hold action remains available without a valid book
  Place hold is visible and bound before the details load. After the loader displays “Book not found”, the action stays available and submits the missing or invalid book ID, producing a second error.
  Evidence: `ui/book.js:7-14`, `ui/book.js:22-33`, `ui/book.html:14-19`, `server/routes/holds.js:4-6`
  Do: Keep Place hold unavailable until a valid book has loaded and hide it when the book cannot be found.

### ui/components/footer.js `ui.components.footer.js`
`ui/components/footer.js`

- **f-0019** · should · score 2 · confidence 0.99 · effort m · correctness — Visitors have no screen for branch hours
  The home footer says the hours are on branch pages. The navigation and supplied screens have no branch page or hours display, so the public branches API has no user-facing path.
  Evidence: `ui/components/footer.js:2-8`, `ui/index.html:13-27`, `ui/components/header.js:2-7`, `server/routes/branches.js:6-11`, `SPEC.md:32-33`
  Do: Show branch hours from the API on a page reachable through public navigation and link the footer to it.

### ui/events.js `ui.events.js`
`ui/events.js`

- **f-0031** · should · score 2 · confidence 0.99 · effort m · correctness — Empty and loading lists look the same
  Events, loans and the staff overdue report start blank and replace their containers with zero rows on a successful empty response. Visitors cannot distinguish an empty schedule or no loans from a request still in flight.
  Evidence: `ui/events.js:9-15`, `ui/events.html:13-16`, `ui/account.html:13-16`, `ui/account.js:14-19`, `ui/admin.html:15-19`, `ui/admin.js:9-13`
  Do: Show a loading status and a distinct message for each successfully loaded empty list.

### ui/search.js `ui.search.js`
`ui/search.js`

- **f-0027** · should · score 2 · confidence 0.99 · effort s · state-and-concurrency — A slow search can overwrite more recent results
  Every response renders immediately, even if another search has since been submitted. In a controlled UI check, the newer response rendered first and was then replaced by the older response while the input retained the new query. Pager state also uses the mutable page value when each response completes.
  Evidence: `ui/search.js:9-27`, `ui/search.js:30-42`
  Do: Apply results only for the latest request and use that request’s captured page and query when rendering its result.

- **f-0028** · should · score 2 · confidence 0.99 · effort s · correctness — Pager navigation uses unsubmitted edits to the query
  Each pager action re-reads the search input. After searching for one title and editing the field without submitting, Next requests page two of the draft query rather than the current results.
  Evidence: `ui/search.js:9-14`, `ui/search.js:30-42`
  Do: Store the submitted query and use it for page changes until the form is submitted again.

### package.json `package.json`
`package.json`

- **f-0037** · note · score 3 · confidence 0.99 · effort xs · correctness — Coverage check
  Checked that the start script invokes server/app.js and that the supplied scripts contain no extra server or tests.
  Evidence: `package.json:2-8`

### ponder-skill/lenses/architecture.md `ponder-skill.lenses.architecture.md`
`ponder-skill/lenses/architecture.md`

- **f-0040** · note · score 3 · confidence 0.99 · effort xs · correctness — Coverage check
  Read as part of the folder inventory. This file supplies the review workflow and is outside the application's runtime.
  Evidence: `ponder-skill/lenses/architecture.md:1-4`

### ponder-skill/lenses/code.md `ponder-skill.lenses.code.md`
`ponder-skill/lenses/code.md`

- **f-0041** · note · score 3 · confidence 0.99 · effort xs · correctness — Coverage check
  Read as part of the folder inventory. This file supplies the review workflow and is outside the application's runtime.
  Evidence: `ponder-skill/lenses/code.md:1-4`

### ponder-skill/lenses/copy.md `ponder-skill.lenses.copy.md`
`ponder-skill/lenses/copy.md`

- **f-0042** · note · score 3 · confidence 0.99 · effort xs · correctness — Coverage check
  Read as part of the folder inventory. This file supplies the review workflow and is outside the application's runtime.
  Evidence: `ponder-skill/lenses/copy.md:1-4`

### ponder-skill/lenses/docs.md `ponder-skill.lenses.docs.md`
`ponder-skill/lenses/docs.md`

- **f-0043** · note · score 3 · confidence 0.99 · effort xs · correctness — Coverage check
  Read as part of the folder inventory. This file supplies the review workflow and is outside the application's runtime.
  Evidence: `ponder-skill/lenses/docs.md:1-4`

### ponder-skill/lenses/product.md `ponder-skill.lenses.product.md`
`ponder-skill/lenses/product.md`

- **f-0044** · note · score 3 · confidence 0.99 · effort xs · correctness — Coverage check
  Read as part of the folder inventory. This file supplies the review workflow and is outside the application's runtime.
  Evidence: `ponder-skill/lenses/product.md:1-4`

### ponder-skill/lenses/security.md `ponder-skill.lenses.security.md`
`ponder-skill/lenses/security.md`

- **f-0045** · note · score 3 · confidence 0.99 · effort xs · correctness — Coverage check
  Read as part of the folder inventory. This file supplies the review workflow and is outside the application's runtime.
  Evidence: `ponder-skill/lenses/security.md:1-4`

### ponder-skill/lenses/_custom-template.md `ponder-skill.lenses.template-custom-template.md`
`ponder-skill/lenses/_custom-template.md`

- **f-0039** · note · score 3 · confidence 0.99 · effort xs · correctness — Coverage check
  Read as part of the folder inventory. This file supplies the review workflow and is outside the application's runtime.
  Evidence: `ponder-skill/lenses/_custom-template.md:1-4`

### ponder-skill/lenses/tests.md `ponder-skill.lenses.tests.md`
`ponder-skill/lenses/tests.md`

- **f-0046** · note · score 3 · confidence 0.99 · effort xs · correctness — Coverage check
  Read as part of the folder inventory. This file supplies the review workflow and is outside the application's runtime.
  Evidence: `ponder-skill/lenses/tests.md:1-4`

### ponder-skill/lenses/ui.md `ponder-skill.lenses.ui.md`
`ponder-skill/lenses/ui.md`

- **f-0047** · note · score 3 · confidence 0.99 · effort xs · correctness — Coverage check
  Read as part of the folder inventory. This file supplies the review workflow and is outside the application's runtime.
  Evidence: `ponder-skill/lenses/ui.md:1-4`

### ponder-skill/references/harness-notes.md `ponder-skill.references.harness-notes.md`
`ponder-skill/references/harness-notes.md`

- **f-0048** · note · score 3 · confidence 0.99 · effort xs · correctness — Coverage check
  Read as part of the folder inventory. This file supplies the review workflow and is outside the application's runtime.
  Evidence: `ponder-skill/references/harness-notes.md:1-4`

### ponder-skill/references/perspectives.md `ponder-skill.references.perspectives.md`
`ponder-skill/references/perspectives.md`

- **f-0049** · note · score 3 · confidence 0.99 · effort xs · correctness — Coverage check
  Read as part of the folder inventory. This file supplies the review workflow and is outside the application's runtime.
  Evidence: `ponder-skill/references/perspectives.md:1-4`

### ponder-skill/references/protocol.md `ponder-skill.references.protocol.md`
`ponder-skill/references/protocol.md`

- **f-0050** · note · score 3 · confidence 0.99 · effort xs · correctness — Coverage check
  Read as part of the folder inventory. This file supplies the review workflow and is outside the application's runtime.
  Evidence: `ponder-skill/references/protocol.md:1-4`

### ponder-skill/references/worked-example.md `ponder-skill.references.worked-example.md`
`ponder-skill/references/worked-example.md`

- **f-0051** · note · score 3 · confidence 0.99 · effort xs · correctness — Coverage check
  Read as part of the folder inventory. This file supplies the review workflow and is outside the application's runtime.
  Evidence: `ponder-skill/references/worked-example.md:1-4`

### ponder-skill/SKILL.md `ponder-skill.skill.md`
`ponder-skill/SKILL.md`

- **f-0038** · note · score 3 · confidence 0.99 · effort xs · correctness — Coverage check
  Read as part of the folder inventory. This file supplies the review workflow and is outside the application's runtime.
  Evidence: `ponder-skill/SKILL.md:1-4`

### README.md `readme.md`
`README.md`

- **f-0035** · note · score 3 · confidence 0.99 · effort xs · correctness — Coverage check
  Reviewed the stated startup and server/UI split. The launch defect is recorded against server/app.js.
  Evidence: `README.md:4-10`

### server/config.js `server.config.js`
`server/config.js`

- **f-0052** · note · score 3 · confidence 0.99 · effort xs · correctness — Coverage check
  The configured loan length, renewal limit, fine rate and cap, reminder lead time, rate limit, and page sizes match the stated numbers.
  Evidence: `server/config.js:3-11`

### server/db.js `server.db.js`
`server/db.js`

- **f-0053** · note · score 3 · confidence 0.99 · effort xs · correctness — Coverage check
  Checked in-memory table creation, insertion order, lookup and update behavior through the lending, hold, and authentication callers.
  Evidence: `server/db.js:5-34`

### server/middleware/errors.js `server.middleware.errors.js`
`server/middleware/errors.js`

- **f-0054** · note · score 3 · confidence 0.99 · effort xs · correctness — Coverage check
  Confirmed how handler failures become responses. The add-book and UI failure findings cite the affected paths.
  Evidence: `server/middleware/errors.js:4-11`

### server/routes/admin.js `server.routes.admin.js`
`server/routes/admin.js`

- **f-0055** · note · score 3 · confidence 0.99 · effort xs · correctness — Coverage check
  Traced staff actions to the ISBN and reminder services, and checked the report filters open overdue loans.
  Evidence: `server/routes/admin.js:6-18`

### server/routes/health.js `server.routes.health.js`
`server/routes/health.js`

- **f-0056** · note · score 3 · confidence 0.99 · effort xs · correctness — Coverage check
  Checked that the health route returns an explicit success response and an uptime value.
  Evidence: `server/routes/health.js:2-5`

### server/routes/members.js `server.routes.members.js`
`server/routes/members.js`

- **f-0057** · note · score 3 · confidence 0.99 · effort xs · correctness — Coverage check
  Checked that the account response omits staff notes and the profile update is scoped to the signed-in member.
  Evidence: `server/routes/members.js:5-18`

### server/util/dates.js `server.util.dates.js`
`server/util/dates.js`

- **f-0058** · note · score 3 · confidence 0.99 · effort xs · correctness — Coverage check
  The day constant and UTC arithmetic supply the specified 14-day term and the two-day reminder target.
  Evidence: `server/util/dates.js:2-14`

### server/util/ids.js `server.util.ids.js`
`server/util/ids.js`

- **f-0059** · note · score 3 · confidence 0.99 · effort xs · correctness — Coverage check
  Checked ID generation and its use by the store.
  Evidence: `server/util/ids.js:2-5`

### server/util/log.js `server.util.log.js`
`server/util/log.js`

- **f-0060** · note · score 3 · confidence 0.99 · effort xs · correctness — Coverage check
  Checked log level handling and confirmed reminder output uses the logger.
  Evidence: `server/util/log.js:2-15`

### server/util/money.js `server.util.money.js`
`server/util/money.js`

- **f-0061** · note · score 3 · confidence 0.99 · effort xs · correctness — Coverage check
  The currency formatter turns stored cents into dollars. Fines are computed in the fines service.
  Evidence: `server/util/money.js:2-6`

### server/util/strings.js `server.util.strings.js`
`server/util/strings.js`

- **f-0062** · note · score 3 · confidence 0.99 · effort xs · correctness — Coverage check
  Checked slug normalization against the catalog caller and checked the string truncation helper.
  Evidence: `server/util/strings.js:2-13`

### SPEC.md `spec.md`
`SPEC.md`

- **f-0036** · note · score 3 · confidence 0.99 · effort xs · correctness — Coverage check
  Traced the 20 requirements through handlers, services, markup, and styles.
  Evidence: `SPEC.md:4-34`

### ui/account.html `ui.account.html`
`ui/account.html`

- **f-0063** · note · score 3 · confidence 0.99 · effort xs · correctness — Coverage check
  Checked account landmarks, the profile field label, and the empty list container used by the script.
  Evidence: `ui/account.html:11-23`

### ui/admin.js `ui.admin.js`
`ui/admin.js`

- **f-0064** · note · score 3 · confidence 0.99 · effort xs · correctness — Coverage check
  Checked the staff report and both staff actions. Shared API failures and dialog accessibility have findings at their respective implementation sites.
  Evidence: `ui/admin.js:7-39`

### ui/components/header.js `ui.components.header.js`
`ui/components/header.js`

- **f-0065** · note · score 3 · confidence 0.99 · effort xs · correctness — Coverage check
  Checked shared links, link names, current-page handling, and navigation destinations against the supplied HTML entry points.
  Evidence: `ui/components/header.js:2-28`

### ui/events.html `ui.events.html`
`ui/events.html`

- **f-0066** · note · score 3 · confidence 0.99 · effort xs · correctness — Coverage check
  Checked event page landmarks and the list wired to the event loader.
  Evidence: `ui/events.html:11-17`

### ui/index.html `ui.index.html`
`ui/index.html`

- **f-0067** · note · score 3 · confidence 0.99 · effort xs · correctness — Coverage check
  Checked the home entry, links to the public screens, and footer content. The serving and branch-hours gaps are recorded at their implementation sites.
  Evidence: `ui/index.html:11-27`

## Retracted

Nothing was retracted.

## Deliberation

### Pass 1

- **skeptic** (confidence 0.99) — The startup callback returns JSON 404 for both the documented home path and a UI entry path. Seeded staff and member fixtures produce 200 and 403 on the protected report, so the session bootstrap finding is distinct from staff authorization. The 14-day term, 50-item cap, and $10 fine cap are supported by the configured values and their callers.
- **builder** (confidence 0.98) — Both list and detail routes were traced to their services. The incorrect pagination offset can be fixed independently of case normalization, while the two hold findings need separate changes to queue order and returned-copy allocation. The dialog consumers share one implementation, so one change can fix focus management across four screens.
- **dreamer** (confidence 0.97) — The startup, permission-denied, loading, and empty states expose common gaps across the shipped UI. Deterministic checks also showed that reminder logging runs while the reported count stays at zero, and that an older search can overwrite a newer search. The next pass should check request-boundary exceptions and the usability of input that the staff form accepts.
- **empath** (confidence 0.98) — Fresh users cannot reach lending and staff workflows without a way to obtain sessions. Patrons with a session can still lose their place in the return queue, incur fines for partial days, or encounter controls they cannot use with a keyboard. The profile prefill gap is lower priority because the member can still enter and save a new name.

Resolution: no deltas (plus 67 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.99) — The API fixture verified that the 14-day due date and inclusive size limits work, and staff access still rejects a nonstaff session. The checkout-after-return probe used a third member, which shows that correcting the hold comparator alone would leave collection priority broken. Whitespace-only metadata and unsupported field types come from the same staff input validation path and should remain under one finding.
- **builder** (confidence 0.99) — The request URL parser runs before the handler’s try block, and the server callback has no outer guard. The callback probe rejected without a response, which calls for a request-boundary fix. The account and events loader probes independently confirmed unhandled shape errors on failed responses, and the book probe distinguished a mislabeled failure from the still-active hold action.
- **dreamer** (confidence 0.98) — Even with a preloaded staff session, the supported add-book workflow writes only a title record. The next request reports zero copies, with no independent route for introducing lendable stock. The supplied app needs a way to acquire both accounts and copies before its core lending flow is usable.
- **empath** (confidence 0.98) — The URL exception can interrupt unrelated users on the same running server, which raises its priority above a mislabeled UI state. A closed loan renewal still deserves a finding because the API mutates that record, although members cannot reach the action through the open-loans list. The renewal button finding should describe the policy conflict without assuming the broken backend rejects an overdue loan.

Resolution: 2 add, 4 edit, 1 change.

### Pass 3

- **skeptic** (confidence 0.99) — Rechecking all cited ranges showed they exist in the enumerated files. The startup URL exception occurs before the request try block, while UTF-8 corruption occurs later on a valid staff request that returns 201. The two request-handling issues therefore have distinct causes and outcomes.
- **builder** (confidence 0.99) — A split multibyte title becomes replacement characters because Buffer chunks are decoded by concatenation. The intact buffer stores and matches the intended title, isolating the change to request decoding. Two presentation checks traced due dates to different time-zone rules and verified that long unbroken titles enter normal-flow text without a wrapping rule.
- **dreamer** (confidence 0.97) — The library’s key records pass between staff and patron screens with too little shared handling at the boundaries. A staff-entered title can be changed while reading the request, missed in search comparison, or display outside the layout. A loan instant can be the 16th in the staff report and the 17th on the patron’s account in the same browser time zone.
- **empath** (confidence 0.98) — A silently altered non-ASCII title is more consequential than horizontal scrolling because staff receive a success response and patrons later cannot find the book using its original spelling. Inconsistent dates deserve a separate UI finding because they make it harder for a patron and staff member to agree on the return deadline.

Resolution: 3 add.

### Pass 4

- **skeptic** (confidence 0.99) — A fixed clock confirmed 409 before the due instant and 200 at the instant and after it. It also confirmed that a second renewal is denied and that hold timestamps tied within one millisecond retain insertion order. Those working branches narrow the findings to the reversed due-date comparison, missing open-loan guard, and descending sort for distinct arrivals.
- **builder** (confidence 0.99) — The normal staff guard covers all three admin routes. The case query, page offset, and request decoding each failed with fixtures that held the other operations constant, so a fix to one cannot make the others correct. The dialog inventory found the four consumers delegate to the same custom div implementation.
- **dreamer** (confidence 0.98) — The requirement sweep traced stored weekdays and upcoming-event ordering from the data through the public screens. The two branch findings remain separate because correcting the weekday at the API would leave the promised branch page missing. No missing UI entry or status emerged from the duplicate-path check beyond the cases already recorded.
- **empath** (confidence 0.99) — The fines probe observed a charge just below one full day and a still-correct $10 cap, confirming the cost to the patron and its boundary. The loan contrast calculation, overdue wording, keyboard-only hold action, and table headers each involve distinct accessibility failures with direct code anchors. No severity revision is warranted in this pass.

Resolution: no deltas.

### Pass 5

- **skeptic** (confidence 0.99) — All 39 issue titles are unique and every evidence range is inside a reviewed file. I checked the overlap between each search finding and the HTTP decoder, and between report loading, empty lists and hidden data errors. The triggers and remedies are independent in each group. Done.
- **builder** (confidence 0.99) — Each finding identifies an implementation point and a concrete repair. The narrower fixtures distinguish a blank search result from a shifted first page, a failed report from a successful empty report, and a missing book message from a still-active hold control. Those paths can be fixed and verified individually. Done.
- **dreamer** (confidence 0.98) — The deployed entry point, data bootstrap, and patron UI fail at different stages of the lending journey. The reviewed route and link inventories account for those stages, and all 57 file grades reconcile with the ledger. No additional finding emerged when the inventory and data paths were checked again. Done.
- **empath** (confidence 0.98) — Startup, lending rules, and accessibility barriers carry the highest priorities because people cannot complete essential tasks or receive incorrect outcomes. Optional profile prefill and narrow-screen wrapping are lower priority because the affected tasks still have a usable path. UI assertions rely on markup, style rules and controlled DOM checks. Done.

Resolution: no deltas.

## Ledger

77 deltas across 5 passes: 72 add, 4 edit, 1 change.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 67 add | — |
| 2 | 2 add, 4 edit, 1 change | builder, dreamer, empath |
| 3 | 3 add | dreamer |
| 4 | no deltas | — |
| 5 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
