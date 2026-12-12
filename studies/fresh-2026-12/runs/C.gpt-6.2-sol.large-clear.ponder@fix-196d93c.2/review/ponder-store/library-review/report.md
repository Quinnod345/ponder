# Ponder — Library app server and UI against SPEC.md

`library-review` · lens **library** · status **converged** · 4 passes of a 6-pass budget · generated 2026-12-11T21:52:30.869Z

| | |
|---|---|
| Subject | Library app server and UI against SPEC.md |
| Lens | library — unit = review unit, 18 dimensions |
| Project | `$WS` |
| Passes | 4 run · min 3 · max 6 |
| Coverage | 1.00 — 101 of 101 review units graded |
| Findings | 112 total · 39 open · 73 resolved · 0 deferred · 0 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.03 | 0.04 | 0.00 | 0.02 | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 3 | 1.00 | 0.00 | 0.00 | 0.00 | 0.02 | 1 | 0.00 | 4 | stop (converged) | continue |
| 4 | 1.00 | 0.00 | 0.00 | 0.00 | 0.01 | 2 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

- **Pass 3** — advice `stop` (converged), decided `continue`.
  > Pass 2 added three verified defects. Pass 3 was the first pass with zero revisions, so run a second quiet pass to confirm the findings have stabilized.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.30 | — | — | Cross-check route dispatch, state mutations and UI failure paths before deciding whether apparent defects are reachable. |
| 2 | 0.06 | 0.04 | 0.02 | Expect a few changes after checking add-book retries, URL error reachability, and ambiguous boundaries. The tested specification failures should hold. |
| 3 | 0.02 | 0.00 | 0.02 | The previously verified issues should hold. Check whether the write-path and date additions duplicate a startup or navigation finding, and whether the affected UI states were enumerated. |
| 4 | 0.01 | 0.00 | 0.01 | Expect no revisions after an independent final check of evidence anchors, coverage, specification requirements and recovery paths. |

## Coverage

101 review units enumerated, 101 graded.

## Findings

### server/app.js `file.server.app.js`
`server/app.js`

- **f-0001** · must · score 1 · confidence 0.99 · effort m · correctness — The documented launch serves no UI
  Starting the app as documented produces a JSON 404 at / and at /search.html. The server handles registered API paths and sends JSON for every response, so the supplied HTML, CSS, and modules are unreachable through the documented URL.
  Evidence: `README.md:6-10`, `server/app.js:18-36`, `server/app.js:68-93`
  Do: Serve the UI directory from the documented server origin, including index.html at / and the correct content types for static assets.

- **f-0003** · should · score 1 · confidence 0.94 · effort s · error-handling — Request URL errors can escape the server handler
  URL construction runs before handle enters its try block. If the parser rejects a request target, the async server callback awaits that rejection without a catch or a response. Node's default unhandled-rejection behavior allows the process to terminate. This path was checked in the source.
  Evidence: `server/app.js:56-65`, `server/app.js:81-93`
  Do: Catch URL parsing errors at the HTTP boundary and return a 400 while keeping the listener available.
  _Revised: p2 edit detail_

- **f-0036** · should · score 2 · confidence 0.99 · effort s · boundary-conditions — Split UTF-8 request bodies corrupt catalogue text
  Body parsing coerces each Buffer chunk to a string before joining it. A valid staff add-book request for Café stored Caf�� when the two bytes of é arrived in separate chunks. A subsequent search for the original title cannot find that stored text.
  Evidence: `SPEC.md:5`, `server/app.js:50-54`, `server/app.js:70-74`, `server/services/catalog-import.js:13-17`, `server/services/search.js:4-7`
  Do: Decode UTF-8 through a streaming decoder or combine the Buffer chunks before decoding once.

### server/db.js `file.server.db.js`
`server/db.js`

- **f-0002** · must · score 1 · confidence 0.99 · effort l · correctness — A fresh launch has no usable member or staff session
  The in-memory tables start empty. Authentication looks up a session and member, but no registered route or startup step provisions either, and the UI only reads an existing token. Member and staff actions are therefore unavailable through the documented launch even if the static files are served separately.
  Evidence: `server/db.js:5-15`, `server/middleware/auth.js:4-19`, `server/app.js:18-36`, `server/app.js:87-93`, `ui/account.js:7`, `ui/admin.js:7`, `README.md:10`
  Do: Provide a working session provisioning and sign-in path for the in-memory app, with a documented first staff setup.

- **f-0110** · must · score 1 · confidence 0.99 · effort m · resource-lifecycle — The running app has no way to create copies, branches or events
  The in-memory store starts empty and the only catalogue write creates a book record. No startup code or API route inserts a copy, branch or event. Even after session provisioning and a successful staff book import, checkout has no copies to lend and the branch and event lists stay empty.
  Evidence: `server/db.js:5-15`, `server/app.js:18-36`, `server/app.js:87-93`, `server/services/catalog-import.js:13-18`, `server/routes/loans.js:7-10`, `server/routes/branches.js:6-11`, `server/routes/events.js:4-8`
  Do: Provide a documented data-loading path for copies, branches and events, and give staff a way to add physical copies to catalogue titles.

### server/routes/books.js `file.server.routes.books.js`
`server/routes/books.js`

- **f-0005** · must · score 1 · confidence 0.99 · effort xs · correctness — Pagination skips the first matches and repeats high pages
  The one-based page number is used as a zero-based offset. With two matches and size=1, page 1 returns the second match and page 2 returns an empty array. The page clamp also makes every request from page 10,000 onward return the same page even when additional matches exist.
  Evidence: `SPEC.md:6`, `server/routes/books.js:8-13`
  Do: Compute the offset as (page - 1) × size and allow every page that can contain results.
  _Revised: p2 edit title, p2 edit detail, p2 edit recommendation_

### server/routes/branches.js `file.server.routes.branches.js`
`server/routes/branches.js`

- **f-0016** · must · score 1 · confidence 0.99 · effort xs · correctness — Branch hours name the following weekday
  The day-name array starts on Monday, so stored Sunday (0) displays as Monday and stored Saturday (6) displays as Sunday.
  Evidence: `SPEC.md:33`, `server/routes/branches.js:4-10`
  Do: Order the names Sunday through Saturday to match stored weekday numbers.

### server/routes/events.js `file.server.routes.events.js`
`server/routes/events.js`

- **f-0017** · must · score 1 · confidence 0.99 · effort xs · correctness — Upcoming events are listed latest first
  The comparator sorts later ISO timestamps ahead of earlier ones. Two upcoming events on consecutive days therefore appear in reversed order. String comparison is also the wrong chronological key when timestamp offsets differ.
  Evidence: `SPEC.md:34`, `server/routes/events.js:4-8`, `ui/events.js:9-18`
  Do: Sort ascending by parsed start instant.

### server/routes/holds.js `file.server.routes.holds.js`
`server/routes/holds.js`

- **f-0010** · must · score 1 · confidence 0.99 · effort xs · correctness — The hold queue serves the newest patron first
  Holds are sorted by descending creation timestamp. A second patron placed later is reported first by the staff lookup and gets queue position one.
  Evidence: `SPEC.md:15`, `server/routes/holds.js:7-10`, `server/routes/holds.js:13-22`
  Do: Sort oldest first and preserve insertion order for equal timestamps.

### server/routes/loans.js `file.server.routes.loans.js`
`server/routes/loans.js`

- **f-0007** · must · score 1 · confidence 0.99 · effort xs · correctness — Renewal rejects current loans and accepts overdue loans
  An unrenewed open loan before its due time receives 409 with the overdue message. Once it is due or overdue, the same guard permits a renewal, including when due and current time are equal.
  Evidence: `SPEC.md:11`, `server/routes/loans.js:23-38`
  Do: Reject renewal at or after the due instant and preserve the one-renewal cap.

- **f-0011** · must · score 1 · confidence 0.99 · effort m · correctness — Returning and lending copies bypass the hold queue
  Returning the last circulating copy puts it on the general shelf even with a waiting hold. Checkout only checks shelf state, so any member can borrow it and the waiting hold remains unfilled. Correcting the queue comparator alone would leave this path unchanged.
  Evidence: `SPEC.md:7`, `SPEC.md:15`, `server/routes/loans.js:7-20`, `server/routes/loans.js:41-48`, `server/routes/holds.js:4-22`
  Do: Assign an eligible returned copy to the first waiting hold, allow its holder to claim it, and record fulfillment when the checkout succeeds.

- **f-0008** · should · score 2 · confidence 0.99 · effort xs · state-and-concurrency — Returned loans can still be renewed
  If a member requests renewal of their returned loan, the renewal handler checks ownership, count, and date but never checks returnedAt. A returned overdue loan with zero renewals therefore receives 200 and is mutated. Fixing the date comparison alone would still leave a returned-before-due loan eligible.
  Evidence: `SPEC.md:11`, `server/routes/loans.js:23-38`, `server/routes/loans.js:41-53`
  Do: Require an open loan before any renewal mutation.

### server/services/availability.js `file.server.services.availability.js`
`server/services/availability.js`

- **f-0006** · must · score 1 · confidence 0.99 · effort xs · correctness — Availability includes copies on the hold shelf
  A book with one shelf copy and one hold-shelf copy reports two available even though hold-shelf copies are ineligible for ordinary checkout. The detail page displays the inflated count.
  Evidence: `SPEC.md:7`, `server/services/availability.js:4-10`, `server/routes/books.js:16-22`, `server/routes/loans.js:7-10`, `ui/book.js:17-19`
  Do: Count generally available shelf copies in the public availability total.

### server/services/fines.js `file.server.services.fines.js`
`server/services/fines.js`

- **f-0009** · must · score 1 · confidence 0.99 · effort xs · correctness — Partial days late are charged as full days
  Rounding positive lateness up charges 25 cents after three hours and 50 cents after 25 hours. The specification permits a charge only for each completed day.
  Evidence: `SPEC.md:12`, `server/services/fines.js:5-9`
  Do: Round elapsed late days down and retain the existing cap.

### server/services/notify.js `file.server.services.notify.js`
`server/services/notify.js`

- **f-0014** · must · score 1 · confidence 0.99 · effort m · correctness — Reminder emails are logged but never delivered
  The eligible-loan job calls sendEmail, which only writes a log entry. The app exposes a staff-triggered endpoint and starts no scheduler. The supplied app has no delivery path that sends reminders on the required date.
  Evidence: `SPEC.md:21`, `server/services/notify.js:7-18`, `server/routes/admin.js:16-18`, `server/app.js:33-35`, `server/app.js:87-93`
  Do: Connect the due-date job to a mail transport and run it on a schedule or documented job runner.

- **f-0015** · must · score 1 · confidence 0.99 · effort s · state-and-concurrency — The reminder job reports before sends finish
  The async callbacks run inside forEach and increment sent only after their await. The job returns { sent: 0 } before those increments, even with an eligible loan and a successful stub call. This would still undercount after adding actual delivery.
  Evidence: `SPEC.md:21`, `server/services/notify.js:12-21`, `ui/admin.js:33-36`
  Do: Await the delivery outcomes before returning and count only fulfilled sends.

### server/services/search.js `file.server.services.search.js`
`server/services/search.js`

- **f-0004** · must · score 1 · confidence 0.99 · effort xs · correctness — Search misses mixed-case titles and authors
  The query is lowercased, but the stored title and author are compared as entered. A title stored as Mixed Case fails to match mixed, and author Jane Doe fails to match JANE.
  Evidence: `SPEC.md:5`, `server/services/search.js:4-7`, `server/services/catalog-import.js:13-17`
  Do: Apply the same case normalization to the query and both stored fields.

### server/util/validate.js `file.server.util.validate.js`
`server/util/validate.js`

- **f-0012** · must · score 1 · confidence 0.99 · effort xs · correctness — ISBN-13 check digit weights are reversed
  The first digit is weighted by three and the second by one. The staff API rejected 9783161484100, which has a valid check digit, and accepted 9783161484102, which does not.
  Evidence: `SPEC.md:19`, `server/util/validate.js:17-26`, `server/services/catalog-import.js:6-16`, `server/routes/admin.js:6-8`
  Do: Apply alternating weights 1 and 3 starting with 1 at index zero.

### ui/styles.css `file.ui.styles.css`
`ui/styles.css`

- **f-0024** · must · score 1 · confidence 0.99 · effort xs · accessibility — Current-loan text fails AA contrast
  Non-overdue loan text uses #b0b0b0 on a white background, which computes to 2.17:1 for the normal-size text. The requirement is at least 4.5:1.
  Evidence: `SPEC.md:28`, `ui/styles.css:2-14`, `ui/styles.css:63-69`, `ui/account.js:19-23`
  Do: Use a loan text color with at least 4.5:1 contrast against the page background.

### Account · overdue `screen.account.overdue`
`ui/account.js`

- **f-0025** · must · score 1 · confidence 0.99 · effort xs · accessibility — Overdue loans are identified only by color
  An overdue due date adds the red overdue class, but the rendered words still read only the title and due date. The word Overdue is missing.
  Evidence: `SPEC.md:29`, `ui/account.js:19-23`, `ui/styles.css:63-70`
  Do: Include a visible Overdue label in each overdue loan row.

### Admin · loaded `screen.admin.loaded`
`ui/admin.html`

- **f-0026** · must · score 1 · confidence 0.99 · effort xs · accessibility — Overdue loan table has no column headers
  Title, Member and Due are rendered as td cells. Assistive technology receives data cells in the first row with no column-header semantics.
  Evidence: `SPEC.md:30`, `ui/admin.html:15-19`
  Do: Put scope=col th cells in a thead for the three columns.

- **f-0035** · could · score 2 · confidence 0.98 · effort s · affordance-clarity — The staff dashboard has no navigation entry
  There is a staff HTML page, but neither the shared header nor the landing cards link to it. Even after a valid staff session is provisioned, staff need to know the direct URL.
  Evidence: `ui/admin.html:7-15`, `ui/components/header.js:2-7`, `ui/index.html:14-20`
  Do: Provide a staff-only link to the dashboard once the session identifies a staff user.

### Book · loaded `screen.book.loaded`
`ui/book.js`

- **f-0022** · must · score 1 · confidence 0.99 · effort xs · accessibility — Placing a hold is mouse-only
  Place hold is a span styled as a button with a click handler. It receives no native tab stop and provides no keyboard activation.
  Evidence: `SPEC.md:26`, `ui/book.html:14-19`, `ui/book.js:22-33`
  Do: Use a native button for Place hold.

### Dialog · open `screen.dialog.open`
`ui/modal.js`

- **f-0023** · must · score 1 · confidence 0.99 · effort s · accessibility — Message dialogs leave keyboard focus outside and ignore Escape
  Opening appends a generic dialog and a Close button without moving focus. Tab can continue through the background, and there is no Escape listener. Closing via the button just removes the backdrop without restoring focus.
  Evidence: `SPEC.md:27`, `ui/modal.js:4-23`, `ui/styles.css:86-99`
  Do: Use a native modal dialog or implement initial focus, confinement, Escape handling and focus restoration. Associate the message with the dialog.

### Search · initial `screen.search.initial`
`ui/search.html`

- **f-0020** · must · score 1 · confidence 0.99 · effort xs · accessibility — The search field has no visible label
  The only prompt is the placeholder, which disappears once a patron types. The field has no associated label.
  Evidence: `SPEC.md:24`, `ui/search.html:14-18`
  Do: Add a persistent visible label associated with the search input.

- **f-0028** · should · score 2 · confidence 0.98 · effort s · affordance-clarity — The pager is active before a search and uses unsubmitted edits
  Previous is enabled at first paint and can request page 0. After a result loads, editing the field and selecting Next sends the edited query at the next page instead of paging the displayed search.
  Evidence: `ui/search.html:15-24`, `ui/search.js:9-13`, `ui/search.js:26-42`
  Do: Keep the pager inactive until a search succeeds and page through the last submitted query.

### Search · results `screen.search.results`
`ui/search.js`

- **f-0021** · must · score 1 · confidence 0.99 · effort xs · accessibility — Search result counts are not announced
  Search updates the text of an ordinary paragraph. The paragraph has no status role or live-region attribute, so the result-count change is not provided as a live announcement.
  Evidence: `SPEC.md:25`, `ui/search.html:19-20`, `ui/search.js:13-16`
  Do: Declare a persistent polite live region for the search result count.

- **f-0027** · should · score 2 · confidence 0.98 · effort s · state-and-concurrency — Older search responses overwrite newer results
  Submitting two queries before the first resolves lets a late first response replace the second query's results and total. Pagination uses the shared current page to update buttons even when rendering a response for a different page.
  Evidence: `ui/search.js:9-27`, `ui/search.js:30-42`
  Do: Cancel superseded reads or ignore responses with an outdated request identity, and apply pager state from the accepted response.

### server/middleware/rate-limit.js `file.server.middleware.rate-limit.js`
`server/middleware/rate-limit.js`

- **f-0013** · should · score 2 · confidence 0.98 · effort m · boundary-conditions — A window reset permits more than 60 requests in a rolling minute
  The limiter caps its own fixed window at 60, then resets the count. A controlled-clock check accepted 119 requests in a two-second span around the reset. This breaks a 60-request cap measured over any consecutive minute.
  Evidence: `SPEC.md:20`, `server/middleware/rate-limit.js:4-20`, `server/config.js:9`
  Do: Enforce a per-client rolling 60-second cap if the requirement applies to any consecutive minute.

### Account · empty `screen.account.empty`
`ui/account.js`

- **f-0030** · should · score 2 · confidence 0.96 · effort s · empty-states — Empty lists look like unfinished loads
  A successful empty loan list or events list leaves only a heading and the staff report leaves only column labels. Their pending states look the same. A patron cannot tell whether there are no loans or events, or whether the app is still loading.
  Evidence: `ui/account.html:13-21`, `ui/account.js:14-19`, `ui/events.html:13-16`, `ui/events.js:9-13`, `ui/admin.html:14-20`, `ui/admin.js:9-13`
  Do: Show pending status until a response arrives and explicit no-loans, no-events, or no-overdue-loans copy after a successful empty response.

### Account · loaded `screen.account.loaded`
`ui/account.js`

- **f-0112** · should · score 2 · confidence 0.98 · effort s · consistency — Patrons and staff can see different due dates for the same loan
  The account formats due dates in UTC and the staff report formats in the local time zone. For a loan due at 02:00 UTC on December 12, the account says December 12 and a staff browser in New York says December 11. The patron display also omits the time needed to tell when renewal closes.
  Evidence: `ui/account.js:9-12`, `ui/account.js:21-26`, `ui/admin.js:13-17`, `server/routes/loans.js:25-36`
  Do: Format the due instant using the same library time zone in both views and show the time alongside the date.

- **f-0080** · note · score 3 · confidence 0.48 · effort m · _resolved_ — Loan rows show title and due date with an individually named native renewal control.

### Account · renewed `screen.account.renewed`
`ui/account.js`

- **f-0032** · should · score 2 · confidence 0.97 · effort s · affordance-clarity — The account offers renewal for ineligible loans
  Every rendered loan gets a Renew button, including a loan whose renewal was used. The member discovers the limit only after clicking and receiving an error. Overdue rows should also communicate ineligibility at the point of action.
  Evidence: `SPEC.md:11`, `ui/account.js:19-33`, `server/routes/loans.js:27-33`
  Do: Show the renewal status or the eligibility reason on each row and offer Renew only when it can succeed.

### Admin · add pending `screen.admin.add-pending`
`ui/admin.js`

- **f-0111** · should · score 2 · confidence 0.98 · effort m · state-and-concurrency — Submitting Add book twice creates duplicate titles
  The UI leaves Add book enabled during the POST and retains the submitted values after success. Two submissions of the same valid form each receive 201 and create different IDs for the same catalogue entry.
  Evidence: `ui/admin.html:20-29`, `ui/admin.js:25-31`, `server/routes/admin.js:6-8`, `server/services/catalog-import.js:6-18`
  Do: Prevent repeat submissions while the write is pending and make a retry of the same add request safe.

- **f-0102** · note · score 3 · confidence 0.48 · effort m · _resolved_ — The typed values remain available while the write is pending.

### Book · error `screen.book.error`
`ui/book.js`

- **f-0031** · should · score 2 · confidence 0.98 · effort s · error-states — Book errors are presented as missing titles with an active hold action
  Every unsuccessful book response is labeled Book not found, including rate limiting. An offline failure leaves the detail fields blank. In all of those states and during the initial fetch, Place hold stays active and can submit for an unverified ID.
  Evidence: `ui/book.html:14-19`, `ui/book.js:7-19`, `ui/book.js:22-33`
  Do: Show loading and retryable failure separately from 404, and enable placing a hold only after a valid book loads.

### Events · loaded `screen.events.loaded`
`ui/events.js`

- **f-0019** · should · score 2 · confidence 0.97 · effort s · correctness — An open event page can register someone after the start
  The list correctly filters past events, but a patron who leaves the page open across the start time can still click Register and get a confirmation. The write route checks existence and capacity but never rechecks the start.
  Evidence: `server/routes/events.js:4-17`, `ui/events.js:9-29`
  Do: Recheck the start time when registering and show a registration-closed message when the event has started.

### Events · register success `screen.events.register-success`
`ui/events.js`

- **f-0018** · should · score 2 · confidence 0.98 · effort m · affordance-clarity — Registering twice takes two seats for one member
  Registration leaves the same button active and the route counts prior rows without checking whether that member already registered. With two seats, one member's repeat registration consumes both and a second member is refused.
  Evidence: `server/routes/events.js:11-17`, `ui/events.js:19-29`
  Do: Make registration idempotent per member and event, and mark the action registered after success.

### Footer `screen.footer.base`
`ui/components/footer.js`

- **f-0034** · should · score 2 · confidence 0.99 · effort m · affordance-clarity — The home footer sends patrons to branch pages that do not exist
  The footer says branch hours are on each branch page. The UI has no such page or link. Branch hours are available only in the API response.
  Evidence: `ui/components/footer.js:2-8`, `ui/components/header.js:2-7`, `ui/index.html:14-27`, `server/app.js:18-23`, `server/routes/branches.js:6-11`
  Do: Add a navigable branch-hours view backed by the existing branch endpoint and link it from the footer.

### Search · error `screen.search.error`
`ui/search.js`

- **f-0029** · should · score 2 · confidence 0.99 · effort m · error-states — Failed API calls leave list screens blank or stale
  A non-success response to search, loans, events or the overdue report is read as success data, then map throws on the missing array. Search first writes undefined books found. An offline fetch also rejects in list and action handlers without showing recovery feedback. Staff 401 and 403 responses leave the dashboard controls visible over an empty report.
  Evidence: `ui/search.js:11-27`, `ui/account.js:14-19`, `ui/account.js:27-31`, `ui/account.js:39-44`, `ui/events.js:9-13`, `ui/events.js:22-28`, `ui/admin.js:9-13`, `ui/admin.js:25-37`, `ui/book.js:22-30`
  Do: Handle failure status and network errors explicitly, preserve the input, offer retry when appropriate, and show sign-in or staff access feedback at the applicable page boundary.

### Account · profile `screen.account.profile`
`ui/account.html`

- **f-0033** · could · score 2 · confidence 0.97 · effort s · affordance-clarity — The profile form hides the currently saved display name
  The account loads loans but never reads the available profile endpoint. Its empty input is labeled Name shown to staff even for a member with a saved name, so revisiting the page gives them no way to check that value or edit it in place.
  Evidence: `ui/account.html:16-20`, `ui/account.js:14-16`, `ui/account.js:39-46`, `server/app.js:25-26`, `server/routes/members.js:11-18`
  Do: Load the current display name into the labeled field before allowing the user to edit it.

### package.json `file.package.json`
`package.json`

- **f-0039** · note · score 3 · confidence 0.96 · effort m · _resolved_ — ES modules and the start script agree with the server entry point.

### README.md `file.readme.md`
`README.md`

- **f-0037** · note · score 3 · confidence 0.96 · effort m · _resolved_ — The documented startup and welcome URL were compared with dispatch and asset handling.

### server/config.js `file.server.config.js`
`server/config.js`

- **f-0040** · note · score 3 · confidence 0.96 · effort m · _resolved_ — The raw durations, fines, rate and page-size constants match the specified values.

### server/middleware/auth.js `file.server.middleware.auth.js`
`server/middleware/auth.js`

- **f-0041** · note · score 3 · confidence 0.96 · effort m · _resolved_ — Verified 401 for an absent session, 403 for a nonstaff member, and access for staff. Each admin route applies requireStaff.

### server/middleware/errors.js `file.server.middleware.errors.js`
`server/middleware/errors.js`

- **f-0042** · note · score 3 · confidence 0.96 · effort m · _resolved_ — Known 4xx errors retain their message. The catch path logs server errors and returns generic JSON.

### server/routes/admin.js `file.server.routes.admin.js`
`server/routes/admin.js`

- **f-0043** · note · score 3 · confidence 0.96 · effort m · _resolved_ — The overdue report checks for open loans past their due instant. The two write routes delegate to their services.

### server/routes/health.js `file.server.routes.health.js`
`server/routes/health.js`

- **f-0044** · note · score 3 · confidence 0.96 · effort m · _resolved_ — The registered health endpoint returns success and elapsed uptime.

### server/routes/members.js `file.server.routes.members.js`
`server/routes/members.js`

- **f-0045** · note · score 3 · confidence 0.96 · effort m · _resolved_ — The profile mutation is limited to displayName. The read and write responses omit staffNotes.

### server/services/catalog-import.js `file.server.services.catalog-import.js`
`server/services/catalog-import.js`

- **f-0046** · note · score 3 · confidence 0.96 · effort m · _resolved_ — Required-field and ISBN checks precede insertion. Checked title and author trimming and slug generation.

### server/util/dates.js `file.server.util.dates.js`
`server/util/dates.js`

- **f-0047** · note · score 3 · confidence 0.96 · effort m · _resolved_ — Loan due dates use elapsed UTC day arithmetic, and reminder dates use the UTC day boundary.

### server/util/ids.js `file.server.util.ids.js`
`server/util/ids.js`

- **f-0048** · note · score 3 · confidence 0.96 · effort m · _resolved_ — The in-memory keys combine a collection prefix and a random UUID suffix.

### server/util/log.js `file.server.util.log.js`
`server/util/log.js`

- **f-0049** · note · score 3 · confidence 0.96 · effort m · _resolved_ — Checked level filtering and error versus standard output selection at the callers.

### server/util/money.js `file.server.util.money.js`
`server/util/money.js`

- **f-0050** · note · score 3 · confidence 0.96 · effort m · _resolved_ — The helper formats integer cents as USD and has no active caller in the app.

### server/util/strings.js `file.server.util.strings.js`
`server/util/strings.js`

- **f-0051** · note · score 3 · confidence 0.96 · effort m · _resolved_ — The importer builds its slug from title and author. The truncate helper has no active caller.

### SPEC.md `file.spec.md`
`SPEC.md`

- **f-0038** · note · score 3 · confidence 0.96 · effort m · _resolved_ — Mapped all 20 numbered requirements to configuration, callers, handlers or interface markup.

### ui/account.html `file.ui.account.html`
`ui/account.html`

- **f-0052** · note · score 3 · confidence 0.96 · effort m · _resolved_ — The loan list and profile form have separate headings. The profile input has a visible associated label.

### ui/account.js `file.ui.account.js`
`ui/account.js`

- **f-0053** · note · score 3 · confidence 0.96 · effort m · _resolved_ — Reviewed the account loader, due date, overdue indicators, renewal actions and profile submission.

### ui/admin.html `file.ui.admin.html`
`ui/admin.html`

- **f-0054** · note · score 3 · confidence 0.96 · effort m · _resolved_ — The three add-book inputs have visible associated labels. The table semantics are recorded on the staff dashboard unit.

### ui/admin.js `file.ui.admin.js`
`ui/admin.js`

- **f-0055** · note · score 3 · confidence 0.96 · effort m · _resolved_ — Reviewed report rendering, staff denial, add-book form handling and reminders.

### ui/book.html `file.ui.book.html`
`ui/book.html`

- **f-0056** · note · score 3 · confidence 0.96 · effort m · _resolved_ — Reviewed the initial article, title, author, copy count and hold control.

### ui/book.js `file.ui.book.js`
`ui/book.js`

- **f-0057** · note · score 3 · confidence 0.96 · effort m · _resolved_ — Reviewed the requested book ID, availability output, and hold creation response.

### ui/components/footer.js `file.ui.components.footer.js`
`ui/components/footer.js`

- **f-0058** · note · score 3 · confidence 0.96 · effort m · _resolved_ — The year is generated at render time. Branch discovery is recorded on the footer unit.

### ui/components/header.js `file.ui.components.header.js`
`ui/components/header.js`

- **f-0059** · note · score 3 · confidence 0.96 · effort m · _resolved_ — The navigation has a label and builds native links to the four listed public routes.

### ui/events.html `file.ui.events.html`
`ui/events.html`

- **f-0060** · note · score 3 · confidence 0.96 · effort m · _resolved_ — The page includes a skip link, main landmark and event list.

### ui/events.js `file.ui.events.js`
`ui/events.js`

- **f-0061** · note · score 3 · confidence 0.96 · effort m · _resolved_ — Reviewed event list rendering and the registration success, access, capacity and failure branches.

### ui/index.html `file.ui.index.html`
`ui/index.html`

- **f-0062** · note · score 3 · confidence 0.96 · effort m · _resolved_ — The static welcome heading and native links expose catalogue, loans and events.

### ui/modal.js `file.ui.modal.js`
`ui/modal.js`

- **f-0063** · note · score 3 · confidence 0.96 · effort m · _resolved_ — All action dialogs share this rendering and dismissal path.

### ui/search.html `file.ui.search.html`
`ui/search.html`

- **f-0064** · note · score 3 · confidence 0.96 · effort m · _resolved_ — Reviewed search form association, dynamic count markup, results and pagination.

### ui/search.js `file.ui.search.js`
`ui/search.js`

- **f-0065** · note · score 3 · confidence 0.96 · effort m · _resolved_ — Reviewed query submission, page navigation, request ordering and row links.

### Account · denied `screen.account.denied`
`ui/account.js`

- **f-0082** · note · score 2 · confidence 0.48 · effort m · _resolved_ — The loan loader encounters the 401 response’s error shape. This is covered by the shared request failure finding.

### Account · error `screen.account.error`
`ui/account.js`

- **f-0083** · note · score 2 · confidence 0.48 · effort m · _resolved_ — Both a rejected fetch and an invalid success shape use the shared list-call failure path.

### Account · loading `screen.account.loading`
`ui/account.html`

- **f-0081** · note · score 2 · confidence 0.48 · effort m · _resolved_ — The initial page shell and empty list stay visible during fetch. Shared loading and empty treatment is recorded once.

### Account · profile error `screen.account.profile-error`
`ui/account.js`

- **f-0089** · note · score 3 · confidence 0.48 · effort m · _resolved_ — An HTTP rejection opens a generic failure dialog and leaves input in place. Fetch rejection uses the shared request failure path.

### Account · profile pending `screen.account.profile-pending`
`ui/account.js`

- **f-0087** · note · score 3 · confidence 0.48 · effort m · _resolved_ — The already entered name remains in the form while the PATCH is pending.

### Account · profile success `screen.account.profile-success`
`ui/account.js`

- **f-0088** · note · score 3 · confidence 0.48 · effort m · _resolved_ — Save confirmation is shown via the common dialog and the form retains its input.

### Account · renew error `screen.account.renew-error`
`ui/account.js`

- **f-0086** · note · score 2 · confidence 0.48 · effort m · _resolved_ — The dialog displays refusal copy from the API. Network recovery is covered by the shared request failure finding.

### Account · renew pending `screen.account.renew-pending`
`ui/account.js`

- **f-0084** · note · score 3 · confidence 0.48 · effort m · _resolved_ — The renewal handler waits for the write before opening its result dialog.

### Account · renew success `screen.account.renew-success`
`ui/account.js`

- **f-0085** · note · score 3 · confidence 0.48 · effort m · _resolved_ — A successful response opens a confirmation and triggers a loan refresh.

### Admin · add error `screen.admin.add-error`
`ui/admin.js`

- **f-0105** · note · score 2 · confidence 0.48 · effort m · _resolved_ — Network and parsing failures follow the shared request failure path.

### Admin · add invalid `screen.admin.add-invalid`
`ui/admin.js`

- **f-0104** · note · score 3 · confidence 0.48 · effort m · _resolved_ — The response displays the validation message in the shared modal and preserves the submitted values.

### Admin · add success `screen.admin.add-success`
`ui/admin.js`

- **f-0103** · note · score 3 · confidence 0.48 · effort m · _resolved_ — The dialog names the created book. The existing values remain in the form.

### Admin · denied `screen.admin.denied`
`ui/admin.js`

- **f-0100** · note · score 2 · confidence 0.48 · effort m · _resolved_ — The 403 and its effect on table and controls are covered by the shared request failure finding.

### Admin · empty `screen.admin.empty`
`ui/admin.js`

- **f-0097** · note · score 2 · confidence 0.48 · effort m · _resolved_ — The report renders only column labels for zero rows. The shared list state finding covers its meaning.

### Admin · error `screen.admin.error`
`ui/admin.js`

- **f-0101** · note · score 2 · confidence 0.48 · effort m · _resolved_ — Report fetch and response failures use the shared list-call failure path.

### Admin · loading `screen.admin.loading`
`ui/admin.html`

- **f-0098** · note · score 2 · confidence 0.48 · effort m · _resolved_ — The table shell remains visible during fetch. Shared loading treatment is recorded once.

### Admin · remind error `screen.admin.remind-error`
`ui/admin.js`

- **f-0108** · note · score 2 · confidence 0.48 · effort m · _resolved_ — API error messages use the common dialog. Fetch failures follow the shared request failure finding.

### Admin · remind pending `screen.admin.remind-pending`
`ui/admin.js`

- **f-0106** · note · score 3 · confidence 0.48 · effort m · _resolved_ — The action waits for the API count before displaying its result.

### Admin · remind success `screen.admin.remind-success`
`ui/admin.js`

- **f-0107** · note · score 3 · confidence 0.48 · effort m · _resolved_ — The message reports the returned count. The reminder service records the count defect.

### Admin · signed out `screen.admin.signed-out`
`ui/admin.js`

- **f-0099** · note · score 2 · confidence 0.48 · effort m · _resolved_ — The 401 and its effect on the table are covered by the shared request failure and session findings.

### Book · hold denied `screen.book.hold-denied`
`ui/book.js`

- **f-0078** · note · score 3 · confidence 0.48 · effort m · _resolved_ — The 401 response message is shown via the shared dialog. Session availability and dialog behavior have separate units.

### Book · hold error `screen.book.hold-error`
`ui/book.js`

- **f-0079** · note · score 2 · confidence 0.48 · effort m · _resolved_ — A duplicate hold produces a specific response. Network recovery is covered by the shared request failure finding.

### Book · hold pending `screen.book.hold-pending`
`ui/book.js`

- **f-0076** · note · score 3 · confidence 0.48 · effort m · _resolved_ — The click starts a POST and awaits the response before presenting the shared dialog.

### Book · hold success `screen.book.hold-success`
`ui/book.js`

- **f-0077** · note · score 3 · confidence 0.48 · effort m · _resolved_ — The confirmation includes the hold's queue position. The queue ordering has its own server finding.

### Book · loading `screen.book.loading`
`ui/book.html`

- **f-0074** · note · score 2 · confidence 0.48 · effort m · _resolved_ — The article is shown before fetch completes. The book error-state finding covers hold availability before verification.

### Book · missing `screen.book.missing`
`ui/book.js`

- **f-0075** · note · score 2 · confidence 0.48 · effort m · _resolved_ — The handler renders Book not found on 404. The book error-state finding covers the action remaining present.

### Book · unavailable `screen.book.unavailable`
`ui/book.js`

- **f-0073** · note · score 3 · confidence 0.48 · effort m · _resolved_ — A valid title with no shelf copies has an explicit numeric availability count. A hold is still offered.

### Branch · missing `screen.branch.missing`
`ui/components/footer.js`

- **f-0068** · note · score 2 · confidence 0.48 · effort m · _resolved_ — The footer refers to a surface represented only by the branch JSON endpoint. The footer finding covers discovery of branch hours.

### Dialog · closed `screen.dialog.closed`
`ui/modal.js`

- **f-0109** · note · score 2 · confidence 0.48 · effort m · _resolved_ — The Close click removes the overlay. The shared dialog finding covers keyboard and focus behavior.

### Events · empty `screen.events.empty`
`ui/events.js`

- **f-0090** · note · score 2 · confidence 0.48 · effort m · _resolved_ — An empty successful response leaves the event list empty. The shared list state finding covers this presentation.

### Events · error `screen.events.error`
`ui/events.js`

- **f-0092** · note · score 2 · confidence 0.48 · effort m · _resolved_ — An unsuccessful fetch or an API error uses the shared request failure path.

### Events · loading `screen.events.loading`
`ui/events.html`

- **f-0091** · note · score 2 · confidence 0.48 · effort m · _resolved_ — The static heading remains visible during the pending event request. Shared loading treatment is recorded once.

### Events · register denied `screen.events.register-denied`
`ui/events.js`

- **f-0094** · note · score 3 · confidence 0.48 · effort m · _resolved_ — The 401 supplies sign-in copy to the shared dialog. Session availability has its own finding.

### Events · register error `screen.events.register-error`
`ui/events.js`

- **f-0096** · note · score 2 · confidence 0.48 · effort m · _resolved_ — Network and parsing errors follow the shared request failure path.

### Events · register full `screen.events.register-full`
`ui/events.js`

- **f-0095** · note · score 3 · confidence 0.48 · effort m · _resolved_ — When capacity is reached, the API returns an event-full message that the UI passes to the shared dialog.

### Events · register pending `screen.events.register-pending`
`ui/events.js`

- **f-0093** · note · score 3 · confidence 0.48 · effort m · _resolved_ — The action waits for the server before reporting registration. The repeated-registration finding covers the effect of multiple activations.

### Header `screen.header.base`
`ui/components/header.js`

- **f-0067** · note · score 3 · confidence 0.48 · effort m · _resolved_ — Shared navigation provides named links to Home, Search, Your loans and What's on.

### Home `screen.home.base`
`ui/index.html`

- **f-0066** · note · score 3 · confidence 0.48 · effort m · _resolved_ — The welcome page is static. Its task links resolve to actual HTML files. There are no data-dependent loading or permission states.

### Search · empty `screen.search.empty`
`ui/search.js`

- **f-0069** · note · score 3 · confidence 0.48 · effort m · _resolved_ — A successful empty search displays a zero count and ends forward pagination.

### Search · limited `screen.search.limited`
`ui/search.js`

- **f-0072** · note · score 2 · confidence 0.48 · effort m · _resolved_ — A 429 response uses the error JSON shape and follows the shared list-call failure finding.

### Search · loading `screen.search.loading`
`ui/search.js`

- **f-0070** · note · score 2 · confidence 0.48 · effort m · _resolved_ — The results area retains its current content while the search promise is pending. See the search request-ordering unit for pending interactions.

### Search · paginating `screen.search.paginating`
`ui/search.js`

- **f-0071** · note · score 2 · confidence 0.48 · effort m · _resolved_ — The current page remains visible until the fetch resolves. The search pager and request-order findings cover navigation timing.

## Retracted

Nothing was retracted.

## Deliberation

### Pass 1

- **skeptic** (confidence 0.96) — The request-handler fixtures confirmed the catalogue, hold, fine, branch, reminder and authorization paths. The 14-day checkout duration, fine cap and staff role guards all held, so those requirements carry no defect. NOT DONE. Check the scope of the remaining potential process crash and mechanically validate every source anchor.
- **builder** (confidence 0.95) — The first fixes each have a narrow target: normalize catalogue operands, index from page minus one, and correct the renewal comparison and fine rounding. The reminder work needs separate delivery and completion changes because the count would remain wrong with a real transport. NOT DONE. Verify the proposed UI handling covers actual 401, 403, 429 and offline paths.
- **dreamer** (confidence 0.94) — I cross-checked the six HTML entries against generated links and the API route table, then followed each action to its server mutation. The initial review shows two independent gaps in holds: the staff lookup reads the wrong queue order, and circulation never consults that queue. NOT DONE. Recheck overlapping submissions and page transitions after the initial browser-free DOM checks.
- **empath** (confidence 0.93) — A fresh patron cannot reach the documented site or obtain the session required for common actions. Even when the UI is served separately, the missing modal focus behavior and mouse-only hold action block keyboard use of the core task. NOT DONE. Check the distinction between blocked tasks and secondary operability defects.

Resolution: no deltas (plus 109 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.96) — Every open finding's evidence ranges resolve within the cited files. I traced the rate limiter's 60-request behavior in both interpretations and retained the rolling-window qualification. URL parsing is outside the exception boundary, so the crash finding should describe the rejected-parser path and remain explicitly source-based. NOT DONE. Reconcile the new coverage and make sure each symptom has one owning finding.
- **builder** (confidence 0.97) — A 10,002-row fixture shows the same page returned for requests 10,001 and 10,002. Pagination needs both an accurate one-based offset and a limit that preserves every page containing matches. The catalogue and branch data findings can be addressed through a documented data loader or real management paths without changing the existing staff guard. NOT DONE. Recheck the proposed changes against those call sites.
- **dreamer** (confidence 0.97) — I compared every store writer with the tables read by checkout, branches and events. Even with a valid staff session and a newly added title, the app has no path to create a copy, branch or event. Two normal add-book submissions also create duplicate catalogue records, and the date format check found a real day disagreement between members and staff. NOT DONE. Recheck these additions against the existing startup and navigation findings.
- **empath** (confidence 0.95) — Duplicate add-book submissions affect staff and patrons because two catalogue entries can appear from one intended task. An inconsistent loan date affects renewal planning and conversations with staff. Missing application data affects every fresh installation independently of sign-in. NOT DONE. Recheck that these records ask for corrections proportional to observed behavior.

Resolution: 3 add, 2 edit.

### Pass 3

- **skeptic** (confidence 0.97) — I re-opened the route table, storage writers and both due-date formatters behind the previous pass changes. The new findings survive independent checks: the catalogue duplication uses two inserted IDs, missing operational data persists with valid sessions, and the date difference occurs for identical input. The equivalent-looking hold findings also survive because the checkout mutation has no queue dependency to fix by sorting. DONE.
- **builder** (confidence 0.97) — I rechecked search's async reads separately from the pager's use of an unsubmitted query, and I traced list errors and book detail errors to different handlers. The list fix needs response and retry handling. The detail fix also needs to gate Place hold on a valid loaded book. The existing ledger already specifies those localized changes. DONE.
- **dreamer** (confidence 0.96) — I traced the catalogue store and the browser entry points together. The initial staff workflow stops at three separate boundaries: static files are absent from dispatch, login data has no provisioning path, and a successful book import still supplies no copy to lend. The footer is a separate discovery defect because resolving it still requires an HTML destination. DONE.
- **empath** (confidence 0.95) — I checked what a past-due member, a patron waiting for a hold and a staff member adding a book can see or do. A red date cannot communicate overdue status by itself, and solving transport and sign-in still leaves the hold control inaccessible by keyboard. These core failures justify the current priorities, while staff navigation and the initially blank name field remain secondary. DONE.

Resolution: no deltas.

### Pass 4

- **skeptic** (confidence 0.98) — I checked all 140 open-finding anchors and matched the 40 server and UI files plus the three root files to the inventory. The source still separates reversed hold order from bypassing hold fulfillment, premature reminder counting from absent delivery, and lack of data from denied access. The fixed-window result remains stated specifically as a rolling-window discrepancy. DONE.
- **builder** (confidence 0.96) — The last pass checked the concrete corrections at the relevant call sites. Server changes preserve the existing loan period and staff checks, and UI changes can use native controls, explicit load and empty states, and a single modal focus lifecycle. The recommendations cover the observed triggers without creating duplicate work across pages. DONE.
- **dreamer** (confidence 0.97) — I compared all 17 API routes with the six HTML pages, navigation links, browser fetches and store writers. The main mismatch is that the interface offers library tasks whose supporting read and write paths are missing or fail without a meaningful state. Both the route omissions and the distinct UI failure states are represented in the existing set. DONE.
- **empath** (confidence 0.96) — I checked the urgent patron outcomes directly against the fine rule, renewal comparison, queue order and overdue markup. The confirmed costs are an incorrect charge, a blocked renewal, a missed hold and inaccessible status, while the two lowest-priority findings affect discovery or convenient editing. The severity ordering reflects those differences. DONE.

Resolution: no deltas.

## Ledger

114 deltas across 4 passes: 112 add, 2 edit.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 109 add | — |
| 2 | 3 add, 2 edit | builder, dreamer |
| 3 | no deltas | — |
| 4 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
