# Ponder — Library app server correctness and UI usability against SPEC.md

`library-review` · lens **library-review** · status **converged** · 4 passes of a 6-pass budget · generated 2026-12-11T22:48:31.615Z

| | |
|---|---|
| Subject | Library app server correctness and UI usability against SPEC.md |
| Lens | library-review — unit = review unit, 10 dimensions |
| Project | `$WS` |
| Passes | 4 run · min 2 · max 6 |
| Coverage | 1.00 — 36 of 36 review units graded |
| Findings | 48 total · 48 open · 0 resolved · 0 deferred · 0 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.10 | 0.13 | 0.00 | 0.03 | 0 | 0.00 | 4 | continue (default) | continue |
| 3 | 1.00 | 0.00 | 0.00 | 0.00 | 0.02 | 1 | 0.00 | 4 | continue (default) | continue |
| 4 | 1.00 | 0.00 | 0.00 | 0.00 | 0.00 | 2 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

None. Every decision followed the engine's advice.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.75 | — | — | The first pass will establish the baseline. I expect checkout and holds to have the most consequential state-transition defects, and the UI to have gaps in recovery and keyboard operation. |
| 2 | 0.10 | 0.13 | 0.03 | The main contract defects should hold. I expect a few changes after checking request value types and how loan deadlines are displayed. |
| 3 | 0.02 | 0.00 | 0.02 | The findings now cover the common workflows and tested boundary cases. I expect at most an evidence clarification after replaying loan limits and auditing the UI action surfaces. |
| 4 | 0.00 | 0.00 | 0.00 | Rechecking fixture eligibility, rate-window and state transitions should leave the findings and their grades unchanged. |

## Coverage

36 review units enumerated, 36 graded.

## Findings

### Branch hours and weekday mapping `api.branches`
`server/routes/branches.js`

- **f-0022** · must · score 2 · confidence 0.99 · effort s · correctness — Branch hours are assigned to the wrong weekday
  SPEC §19 uses JavaScript weekday numbers starting with Sunday at 0. The name array starts with Monday, shifting every stored day by one. A branch fixture with day 0 returned Monday.
  Evidence: `SPEC.md:33`, `server/routes/branches.js:4-11`
  Do: Index the names Sunday through Saturday.

### Book details and copy availability `api.catalog-detail`
`server/services/availability.js`

- **f-0009** · must · score 2 · confidence 0.99 · effort s · correctness — Copies reserved on the hold shelf count as available
  SPEC §3 excludes hold-shelf copies waiting for another patron. The public book-detail count adds every hold-shelf copy to the total shown as available. With one shelf copy and one hold-shelf copy, the API reports two available.
  Evidence: `SPEC.md:7`, `server/services/availability.js:4-6`, `server/routes/books.js:16-21`, `ui/book.js:19`
  Do: Count ordinary shelf copies for the public availability total.

### Staff additions and ISBN validation `api.catalog-import`
`server/services/catalog-import.js`

- **f-0010** · must · score 2 · confidence 0.99 · effort s · correctness — ISBN-13 validation reverses the check-digit weights
  SPEC §9 requires ISBN-13 validation. The implementation applies weight 3 to the first digit and weight 1 to the second, reversing the standard 1, 3 sequence. The admin handler rejected valid 9783161484100 and accepted 9783161484102.
  Evidence: `SPEC.md:19`, `server/util/validate.js:17-26`, `server/services/catalog-import.js:6-11`
  Do: Apply weight 1 at even zero-based indices and weight 3 at odd indices.

- **f-0046** · should · score 2 · confidence 0.99 · effort s · affordance-clarity — Whitespace passes required fields and creates blank catalogue entries
  The staff form accepts a space-only title as a nonempty required input. The server checks for the empty string before trimming and stores the resulting empty title. A fixture returned HTTP 201 with an empty title, which would also give the search result link no text.
  Evidence: `ui/admin.html:21-28`, `server/util/validate.js:8-14`, `server/services/catalog-import.js:6-16`, `ui/search.js:18-22`
  Do: Trim title and author before checking that both are nonempty and return a field-specific error.

### Catalogue query matching and pagination `api.catalog-search`
`server/routes/books.js`

- **f-0008** · must · score 1 · confidence 0.99 · effort s · correctness — Page 1 skips the first page of matches
  SPEC §2 numbers pages from 1. The slice starts at page multiplied by size. With three matches and size 2, page 1 returned only the third match and page 2 returned none. With twenty or fewer matches the default first page can be entirely blank despite a positive total.
  Evidence: `SPEC.md:6`, `server/routes/books.js:8-13`
  Do: Compute the offset as (page - 1) × size and slice from that offset.

- **f-0007** · must · score 2 · confidence 0.99 · effort s · correctness — Title and author matching is still case-sensitive
  SPEC §1 requires case-insensitive matching. The search lowercases the query alone, and staff additions preserve the casing of both fields. A fixture titled A Tale by Ada Name returned zero matches for both A TALE and ADA.
  Evidence: `SPEC.md:5`, `server/services/search.js:4-7`, `server/services/catalog-import.js:13-16`
  Do: Apply the same case normalization to stored titles and authors when comparing them with the query.

- **f-0044** · should · score 2 · confidence 0.99 · effort s · correctness — Page requests above 10,000 repeat the capped page
  SPEC §2 caps page size. The endpoint also clamps page numbers to 10,000. With 10,002 results and size 1, requests for pages 10,001 and 10,002 both reported page 10,000 and returned the same title.
  Evidence: `SPEC.md:6`, `server/routes/books.js:8-13`, `server/util/validate.js:2-5`
  Do: Accept supported positive page numbers without substituting an unrelated page. Return an empty page when its offset is beyond the available data.

### Upcoming events filter and chronology `api.events-list`
`server/routes/events.js`

- **f-0023** · must · score 2 · confidence 0.99 · effort s · correctness — Upcoming events are listed latest first
  SPEC §20 requires soonest to latest. The comparator orders standard ISO timestamps in descending order. In a two-event fixture the farther date came first, and the UI renders the array as received.
  Evidence: `SPEC.md:34`, `server/routes/events.js:4-8`, `ui/events.js:9-14`
  Do: Sort ascending by parsed start timestamp.

### Hold placement, queue order and fulfillment `api.holds`
`server/routes/holds.js`

- **f-0016** · must · score 1 · confidence 0.99 · effort s · correctness — The hold queue serves the newest patron first
  SPEC §7 requires first come, first served. Sorting creation dates descending puts the latest request first, and both the reported queue position and the staff next-holder route use that order.
  Evidence: `SPEC.md:15`, `server/routes/holds.js:9-10`, `server/routes/holds.js:13-22`
  Do: Sort holds in ascending creation order while retaining insertion order for equal timestamps.

- **f-0017** · must · score 1 · confidence 0.99 · effort m · correctness — Returning and lending a copy bypasses waiting holds
  Return always sets the copy back to shelf. Checkout then admits any member for that copy and never reads or marks the queue. A queued patron lost access to a returned copy when a different member checked it out, even with the next-holder route present.
  Evidence: `SPEC.md:15`, `server/routes/loans.js:7-20`, `server/routes/loans.js:41-48`, `server/routes/holds.js:13-22`
  Do: Reserve returned copies for the head of the queue, enforce that reservation at checkout, and mark the fulfilled hold.

### Due-date, renewal-count and lifecycle checks `api.loans-renew`
`server/routes/loans.js`

- **f-0012** · must · score 1 · confidence 0.99 · effort s · correctness — Renewal rejects active loans before their due date and allows overdue loans
  SPEC §5 allows one renewal before the due instant. The condition rejects due dates in the future and accepts a first renewal at or after the deadline. The handler produced a 409 for a future date and 200 for a past date.
  Evidence: `SPEC.md:11`, `server/routes/loans.js:23-38`, `server/config.js:5`
  Do: Reject a renewal when the current instant is at or after the due instant.

- **f-0013** · should · score 2 · confidence 0.99 · effort s · correctness — Renewal can modify a loan that has already been returned
  The renewal handler checks ownership and renewal count but never checks returnedAt. The return handler retains the row and sets returnedAt. A returned loan with a qualifying date still had its due date and renewal count changed by a renewal request.
  Evidence: `SPEC.md:11`, `server/routes/loans.js:23-38`, `server/routes/loans.js:41-47`
  Do: Reject renewal when returnedAt is set, as the return handler already does for a repeated return.

### Returns and fine calculation `api.loans-return`
`server/routes/loans.js`

- **f-0014** · must · score 2 · confidence 0.99 · effort s · correctness — Fines charge for partial days late
  SPEC §6 charges only for full days late. Rounding up charges 25 cents for a book returned two hours after its due time and 50 cents after one day and one hour. The return-handler test confirmed the two-hour charge.
  Evidence: `SPEC.md:12`, `server/services/fines.js:5-9`, `server/routes/loans.js:44-46`, `server/config.js:6-7`
  Do: Round elapsed late days down before calculating and capping the fine.

### Reminder scheduling, delivery and sent count `api.reminders`
`server/services/notify.js`

- **f-0020** · must · score 1 · confidence 0.99 · effort l · correctness — The app does not send scheduled reminder emails
  SPEC §11 calls for emails two days before a loan is due. The startup path installs no scheduled job, the only entry point is a manual staff POST, and the email function only logs a message. An eligible loan therefore cannot receive a reminder from the shipped app.
  Evidence: `SPEC.md:21`, `server/app.js:35`, `server/app.js:87-93`, `server/routes/admin.js:16-17`, `server/services/notify.js:7-14`, `ui/admin.js:33-36`
  Do: Wire the reminder job to a scheduler and configure a mail transport that reports delivery acceptance.

- **f-0021** · must · score 2 · confidence 0.99 · effort s · correctness — The reminder job reports zero before the work finishes
  SPEC §11 requires the actual send count. The async forEach callbacks increment sent after awaiting sendEmail, and the function returns sent before those callbacks resume. An eligible-loan fixture logged one email attempt and returned sent: 0, which the UI would display as zero.
  Evidence: `SPEC.md:21`, `server/services/notify.js:12-21`, `ui/admin.js:33-36`
  Do: Await the send operations and count only fulfilled, successful deliveries.

### Documented startup and browser asset delivery `runtime.entry`
`server/app.js`

- **f-0001** · must · score 1 · confidence 0.99 · effort m · correctness — The documented server returns JSON 404 for the entire UI
  Starting the app as documented leaves the homepage and every UI asset unreachable. The request handler only dispatches API routes and the response writer always emits JSON. The in-process HTTP callback returned JSON 404 for / and /search.html.
  Evidence: `README.md:10`, `package.json:6-7`, `server/app.js:18-36`, `server/app.js:68-91`, `ui/index.html:7-8`
  Do: Serve the UI directory on the API origin and map / to index.html.

### Member sessions and staff route guards `runtime.identity`
`server/middleware/auth.js`

- **f-0002** · must · score 1 · confidence 0.99 · effort l · affordance-clarity — There is no way to establish a member or staff session
  Protected calls require a session row that resolves to a member. The in-memory store starts empty, no route or startup path creates members or sessions, and the browser only reads an existing token. A fresh instance cannot use the account, holds, event registration, or staff workflows through the app.
  Evidence: `server/db.js:5-15`, `server/middleware/auth.js:4-19`, `server/app.js:18-36`, `server/app.js:87-93`, `ui/account.js:7`, `ui/admin.js:7`, `ui/book.js:25`, `ui/events.js:25`
  Do: Provide a documented way to provision members and staff and establish sessions through the app.

### Collection initialization and inventory provisioning `runtime.persistence`
`server/db.js`

- **f-0006** · must · score 1 · confidence 0.99 · effort m · correctness — Staff can add a title but cannot add a lendable copy
  Creating a catalogue title adds a book row only. The store starts empty and no route or startup path can populate copies. Checkout requires a preexisting shelf copy, so a title added through the staff form always starts with zero copies and the app has no way to change that.
  Evidence: `server/db.js:5-15`, `server/app.js:18-36`, `server/app.js:87-93`, `server/services/catalog-import.js:13-18`, `server/routes/loans.js:7-9`, `ui/admin.html:20-28`
  Do: Add an inventory provisioning path that records individual shelf copies for each title.
  _Revised: p1 change severity, p1 change score_

### Per-client API quotas `runtime.rate`
`server/middleware/rate-limit.js`

- **f-0005** · must · score 2 · confidence 0.99 · effort s · correctness — The limiter permits more than 60 requests in a rolling minute
  SPEC §10 limits each client to 60 API requests per minute. The implementation discards the count at the fixed reset boundary even if the counted requests arrived immediately before it. A controlled-clock handler test admitted 119 requests within a few milliseconds around a reset.
  Evidence: `SPEC.md:20`, `server/config.js:9`, `server/middleware/rate-limit.js:4-22`
  Do: Track accepted requests per client over the previous 60 seconds and expire individual timestamps.

### HTTP request decoding and error responses `runtime.request-validation`
`server/app.js`

- **f-0003** · must · score 1 · confidence 0.90 · effort s · correctness — Request URL parsing can escape the server error handler
  The URL constructor runs before the try block. When URL parsing fails, the asynchronous HTTP callback rejects before writing a response, as confirmed by invoking the registered callback. Node’s default unhandled-rejection behavior can terminate the process.
  Evidence: `server/app.js:56-65`, `server/app.js:81-93`
  Do: Handle URL parsing within the request error boundary and return a client error if the URL cannot be parsed.
  _Revised: p2 edit detail, p2 edit evidence_

- **f-0004** · should · score 2 · confidence 0.99 · effort s · correctness — Request decoding corrupts non-ASCII text split across chunks
  Appending each Buffer to a string decodes each chunk independently. In a handler test, a valid JSON display name of José became Jos�� when the UTF-8 bytes for é arrived in separate chunks. The same reader handles catalogue titles and authors.
  Evidence: `server/app.js:50-54`, `server/app.js:73`, `server/routes/members.js:15-18`, `server/services/catalog-import.js:13-17`
  Do: Decode the request through a streaming UTF-8 decoder or concatenate Buffers before decoding.

- **f-0045** · should · score 2 · confidence 0.99 · effort m · correctness — Invalid JSON body shapes produce internal server errors
  The body reader can return any JSON value. A null body reached unchecked property reads in hold and checkout handlers, and a numeric title reached a string-only trim call in catalogue import. Each case produced a caught TypeError and a generic HTTP 500.
  Evidence: `server/app.js:50-54`, `server/app.js:73-83`, `server/routes/holds.js:4-6`, `server/routes/loans.js:7-9`, `server/util/validate.js:8-14`, `server/services/catalog-import.js:6-16`, `server/middleware/errors.js:6-11`
  Do: Validate the JSON object shape and field types for each mutation before using its values, and return a client error for invalid input.

### Loan list, overdue status and renewal controls `ui.account-loans`
`ui/account.js`

- **f-0033** · must · score 2 · confidence 0.99 · effort s · accessibility — Overdue loan rows convey the status through color alone
  SPEC §17 requires the word Overdue. The code changes the CSS class for overdue loans while leaving the same title-and-due-date wording. The styles distinguish overdue items solely with a different text color.
  Evidence: `SPEC.md:29`, `ui/account.js:19-23`, `ui/styles.css:63-70`
  Do: Include visible Overdue text in each overdue loan row.

- **f-0034** · should · score 2 · confidence 0.99 · effort s · affordance-clarity — The loans page offers Renew after the renewal allowance has been used
  Every loan gets a Renew button, even when its server-provided renewals value is already at the limit. After a successful renewal and refresh the action is still offered, and clicking it can only return the already-renewed error. Overdue rows also receive the same control.
  Evidence: `SPEC.md:11`, `ui/account.js:19-34`, `server/routes/loans.js:28-33`, `server/config.js:5`
  Do: Expose renewal eligibility and the reason from the API and show a usable Renew button only for eligible loans.

- **f-0047** · should · score 2 · confidence 0.99 · effort s · consistency — Loan deadlines can show different calendar dates to members and staff
  The loans page formats dueAt in UTC and omits the time, while the staff report uses browser-local dates. In New York, the same due instant at 00:30 UTC on July 4 appears as July 4 to the member and July 3 to staff. Members can be shown a later date even though overdue and renewal checks use the exact instant.
  Evidence: `ui/account.js:9-11`, `ui/account.js:20-23`, `ui/admin.js:13-18`, `server/routes/loans.js:26-32`
  Do: Show the due instant in an explicit, consistent timezone across both screens, including the time of day.

### Overdue loans table `ui.admin-overdue`
`ui/admin.html`

- **f-0036** · must · score 2 · confidence 0.99 · effort s · accessibility — The overdue report table has no semantic column headers
  SPEC §18 requires header cells. The Title, Member and Due cells are all td elements, so assistive technology lacks the column headers when reading body cells.
  Evidence: `SPEC.md:30`, `ui/admin.html:15-19`, `ui/admin.js:13-19`
  Do: Put the headings in a thead row and mark them as column header cells.

### Place hold and show the queue position `ui.book-hold`
`ui/book.html`

- **f-0032** · must · score 1 · confidence 0.99 · effort s · accessibility — The Place hold action cannot be operated with the keyboard
  SPEC §14 requires every action to work from the keyboard. Place hold is a span with a mouse click listener, no native focus or activation behavior, and no keyboard handler.
  Evidence: `SPEC.md:26`, `ui/book.html:18`, `ui/book.js:32`
  Do: Use a native button for Place hold.

### Shared message dialog and keyboard lifecycle `ui.dialog`
`ui/modal.js`

- **f-0042** · must · score 1 · confidence 0.99 · effort s · accessibility — The shared dialog does not manage keyboard focus or close on Escape
  SPEC §15 requires focus to move inside on open, stay there while open, and allow Escape to dismiss. The helper appends a div with dialog ARIA attributes and only binds a Close click. It never moves or confines focus, handles Escape, or restores focus on close.
  Evidence: `SPEC.md:27`, `ui/modal.js:4-22`, `ui/styles.css:86-99`
  Do: Use a native modal dialog or implement initial focus, focus containment, Escape dismissal and focus restoration together.

### Search form and first visit `ui.search-form`
`ui/search.html`

- **f-0027** · must · score 2 · confidence 0.99 · effort s · accessibility — The search input has no persistent visible label
  SPEC §12 requires visible labels. The search input relies on a placeholder that disappears as the user types, and the Search button labels its own action.
  Evidence: `SPEC.md:24`, `ui/search.html:14-18`
  Do: Add a visible label associated with the search input.

### Search results, zero matches and announcements `ui.search-results`
`ui/search.js`

- **f-0028** · must · score 2 · confidence 0.99 · effort s · accessibility — Screen readers are not notified when the result count changes
  SPEC §13 requires an announcement after search results change. The script replaces the text of an ordinary paragraph with no live region or status role, so the update does not trigger the required announcement.
  Evidence: `SPEC.md:25`, `ui/search.html:19-20`, `ui/search.js:11-16`
  Do: Use an existing status region for the updated count and keep it in the DOM before the first search.

### Contrast, focus styling and narrow layouts `ui.styles`
`ui/styles.css`

- **f-0043** · must · score 2 · confidence 0.99 · effort s · accessibility — Normal loan text fails WCAG AA contrast
  SPEC §16 requires at least 4.5:1 for body text. Normal loan rows use #b0b0b0 on white, which calculates to 2.17:1.
  Evidence: `SPEC.md:28`, `ui/account.js:22-23`, `ui/styles.css:2-14`, `ui/styles.css:63-66`
  Do: Use a darker loan text color that meets 4.5:1 against white.

- **f-0048** · should · score 2 · confidence 0.93 · effort s · responsive-behaviour — Long unbroken titles can push the overdue report beyond the viewport
  The overdue table puts catalogue titles directly into cells. Long words are allowed by the staff form and server, and the table has neither wrapping for unbroken text nor a width-constrained scrolling region. A long unbroken title can widen the page and push the Member and Due columns off screen on a phone.
  Evidence: `ui/admin.html:15-24`, `ui/admin.js:13-18`, `server/services/catalog-import.js:13-17`, `ui/styles.css:17-21`, `ui/styles.css:77-84`
  Do: Allow long titles to wrap and contain unavoidable table overflow within a labeled, keyboard-accessible region.

### Event registration and capacity `api.events-register`
`server/routes/events.js`

- **f-0024** · should · score 2 · confidence 0.99 · effort m · correctness — A repeat registration consumes another seat
  The registration button remains available after success and the route counts raw registration rows against capacity without checking whether this member already registered. In a two-seat fixture, one member registered twice and a second member received a full-event response.
  Evidence: `server/routes/events.js:11-17`, `ui/events.js:19-30`
  Do: Enforce one registration per member and event, and reflect the registered state in the UI.

### Display name form and save feedback `ui.account-profile`
`ui/account.html`

- **f-0035** · should · score 2 · confidence 0.99 · effort s · affordance-clarity — The display-name form opens blank for members with a saved name
  The input starts empty, and startup loads loans only. The account module never reads the current profile although GET /api/me provides it. A member returning to the page has no way to see the currently saved name before editing.
  Evidence: `ui/account.html:16-20`, `ui/account.js:39-46`, `server/app.js:25-26`, `server/routes/members.js:11-12`
  Do: Load the current display name before showing the form as ready to edit.

### Book detail loading, loaded and unavailable states `ui.book-detail`
`ui/book.js`

- **f-0031** · should · score 2 · confidence 0.99 · effort s · affordance-clarity — Place hold stays actionable before a book loads and after a lookup fails
  Place hold is rendered and bound before the book loads. If the lookup fails or the URL contains no book ID, the action remains available and attempts to submit a hold for the missing book.
  Evidence: `ui/book.html:14-19`, `ui/book.js:7-14`, `ui/book.js:22-33`
  Do: Enable the action only after loading a valid book and suppress it on an unavailable detail page.
  _Revised: p1 edit title_

### Finding branch opening hours from the public site `ui.branches`
`ui/components/footer.js`

- **f-0039** · should · score 2 · confidence 0.99 · effort m · affordance-clarity — Visitors cannot find the branch opening hours promised in the footer
  The footer sends visitors to branch pages in its copy, but the site provides no branch link or branch-hours page. The only reader-facing endpoint for the data is JSON at /api/branches.
  Evidence: `ui/components/footer.js:2-8`, `ui/components/header.js:2-7`, `ui/index.html:15-20`, `server/app.js:22`, `server/routes/branches.js:6-11`
  Do: Add a linked branch-hours view backed by the existing branch endpoint.

### Pending and empty list states across pages `ui.data-empty`
`ui/events.html`

- **f-0040** · should · score 2 · confidence 0.99 · effort s · empty-states — Empty loans, events and overdue reports look identical to pending requests
  Each view begins with a blank list or table body and renders zero rows for a successful empty response. Search likewise offers no indication when a request is pending. Users cannot tell whether the listed sections are loading or have nothing to show.
  Evidence: `ui/account.html:14-15`, `ui/account.js:14-36`, `ui/events.html:14-15`, `ui/events.js:9-14`, `ui/admin.html:15-19`, `ui/admin.js:9-14`, `ui/search.js:11-16`
  Do: Render a pending state while loading and explicit empty messages for successful empty lists.

### Network errors, server errors and permission-denied states `ui.request-errors`
`ui/account.js`

- **f-0041** · should · score 2 · confidence 0.99 · effort m · error-states — Failed requests leave blank, stale or misleading screens
  Search, events, loans and the overdue report assume successful JSON shapes. When an API error response omits the expected array, the render throws. A network rejection also escapes the async handlers. Book detail labels every HTTP error Book not found, including temporary failures.
  Evidence: `ui/search.js:11-17`, `ui/events.js:9-13`, `ui/account.js:14-19`, `ui/admin.js:9-13`, `ui/book.js:9-15`, `server/middleware/auth.js:11-19`
  Do: Check response status and handle network failures with visible feedback, sign-in or staff access guidance when applicable, and a way to retry.

### Paging, committed query and in-flight searches `ui.search-paging`
`ui/search.js`

- **f-0029** · should · score 2 · confidence 0.99 · effort s · correctness — A slow search can overwrite newer results
  Each response renders immediately upon arrival and updates the controls using the shared page variable. In a DOM-stub test, a slow response from the first search replaced the already-rendered result of the second search.
  Evidence: `ui/search.js:9-17`, `ui/search.js:26-41`
  Do: Give each request a query and page snapshot and disregard responses superseded by a newer request.

- **f-0030** · should · score 2 · confidence 0.99 · effort s · affordance-clarity — Paging can run without a submitted search and switches to unsubmitted edits
  Both pager buttons start enabled. Their handlers read the current text field, so a draft edit changes the query while the pager still moves by the old result page. Before the first search, Previous can also request page 0.
  Evidence: `ui/search.html:15-23`, `ui/search.js:9-13`, `ui/search.js:26-41`
  Do: Keep the pager disabled until a result exists and page through the last submitted query.

### Staff overdue report `api.admin`
`server/routes/admin.js`

- **f-0019** · note · score 3 · confidence 0.99 · effort xs · coverage — Admin API routes enforce the staff role
  All three admin API registrations use requireStaff. With fixture sessions the overdue report returned 401 to an anonymous caller, 403 to a member and 200 to staff.
  Evidence: `SPEC.md:18`, `server/app.js:33-35`, `server/middleware/auth.js:16-19`, `server/routes/admin.js:10-13`
  Do: Preserve this behavior during related changes.

### Health and uptime `api.health`
`server/routes/health.js`

- **f-0025** · note · score 3 · confidence 0.99 · effort xs · coverage — Health has a separate handler with an uptime response
  The health route is registered as a public GET and returns the elapsed uptime from the module start timestamp.
  Evidence: `server/app.js:18-20`, `server/routes/health.js:2-5`
  Do: Preserve this behavior during related changes.

### Checkout and the initial due date `api.loans-checkout`
`server/routes/loans.js`

- **f-0011** · note · score 3 · confidence 0.99 · effort xs · coverage — Checkout sets a 14-day initial due date
  The checkout handler adds the configured 14 days to the same instant it records as the checkout time. The fixture confirmed a 14-day difference.
  Evidence: `SPEC.md:10`, `server/config.js:4`, `server/routes/loans.js:10-17`, `server/util/dates.js:9-10`
  Do: Preserve this behavior during related changes.

### Member loan list and ownership `api.loans-list`
`server/routes/loans.js`

- **f-0015** · note · score 3 · confidence 0.99 · effort xs · coverage — The member loan list is limited to open loans owned by that member
  The route requires a member and the list predicate checks both memberId and returnedAt.
  Evidence: `server/app.js:27`, `server/routes/loans.js:51-53`
  Do: Preserve this behavior during related changes.

### Read and update the member profile `api.profile`
`server/routes/members.js`

- **f-0018** · note · score 3 · confidence 0.99 · effort xs · coverage — Profile writes are restricted to the signed-in member’s display name
  The update selects req.user.id and writes displayName only. Both profile responses omit staffNotes.
  Evidence: `server/app.js:25-26`, `server/routes/members.js:5-18`
  Do: Preserve this behavior during related changes.

### Add book and send reminders controls and outcomes `ui.admin-actions`
`ui/admin.js`

- **f-0037** · note · score 3 · confidence 0.99 · effort xs · coverage — Staff mutations have labeled controls and display HTTP outcomes
  All three book inputs have explicit labels, and both staff actions decode the response to show success or the supplied API error. Shared failure and dialog issues are recorded on those units.
  Evidence: `ui/admin.html:20-30`, `ui/admin.js:25-37`
  Do: Preserve this behavior during related changes.

### Event list and registration feedback `ui.events`
`ui/events.js`

- **f-0038** · note · score 3 · confidence 0.99 · effort xs · coverage — Each event presents a title, time and native registration button
  On successful load the UI presents the heading, localized date and event-specific button label. HTTP registration outcomes have a message path.
  Evidence: `ui/events.js:13-31`
  Do: Preserve this behavior during related changes.

### Home and site navigation `ui.home`
`ui/index.html`

- **f-0026** · note · score 3 · confidence 0.99 · effort xs · coverage — Home links to the app’s primary public flows
  Landmark markup, a skip link and standard anchors provide access to search, loans and events on the page itself. The startup and branch-navigation defects are filed where they originate.
  Evidence: `ui/index.html:10-27`, `ui/components/header.js:2-7`
  Do: Preserve this behavior during related changes.

## Retracted

Nothing was retracted.

## Deliberation

### Pass 1

- **skeptic** (confidence 0.99) — The staff guard returns distinct results for anonymous, member and staff fixtures, and the initial due date is exactly 14 days away. The queue's descending sort, the return path's failure to reserve a copy and the public availability count are separate causes. Correcting one leaves each of the others in place.
- **builder** (confidence 0.98) — The fixes have clear boundaries in the code. A queue-order change belongs in the shared selector, while reservation and fulfillment belong in the copy and loan transitions. The book detail finding needs a more precise title because placing a hold on a valid book with zero available copies is legitimate.
- **dreamer** (confidence 0.99) — The largest gap appears before any lending transaction. The server cannot deliver an HTML page and a session cannot be established on a fresh instance. Fixture-backed checks matter because that startup failure otherwise masks independently broken catalogue offsets, renewal comparisons and hold fulfillment.
- **empath** (confidence 0.97) — The modal deserves the same urgency as the individual keyboard blocker on Place hold because it sits on every supported mutation path. The copy inventory gap also has a wider impact than a staff-only inconvenience. Members cannot borrow titles that staff successfully add.

Resolution: 1 edit, 1 change (plus 43 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.99) — The URI issue is evidenced by the server callback rejecting before response handling when construction fails. The case-normalization, offset and page-clamp findings each survive when the other two are assumed fixed. For the report, the invalid body case should be described as a caught handler failure and HTTP 500, separate from a rejection that escapes the callback.
- **builder** (confidence 0.98) — The URL finding can give maintainers the exact observed boundary while retaining the production consequence under Node defaults. The request-validation fix belongs before unchecked field operations, and the whitespace case needs content validation even when the value is already a string. The staff table needs a width constraint that also handles arbitrary titles from the existing entry form.
- **dreamer** (confidence 0.97) — Larger datasets and valid-but-unexpected input exposed additional problems. The page clamp repeats records above page 10,000, parsed null or wrong field types reach exceptions, and browser-accepted whitespace can create a blank book title. A New York timezone check also found that member and staff views assign different dates to the same due instant. The staff table can receive an arbitrarily long unbroken title without a wrapping rule or a scrolling container.
- **empath** (confidence 0.97) — The deadline mismatch affects ordinary borrowers near midnight, when the same instant can appear to fall on two different calendar days. The page clamp needs a large catalogue with a small page size, so its impact is narrower than the first-page failure. The launch and session blockers still affect all users and deserve to lead.

Resolution: 5 add, 1 edit.

### Pass 3

- **skeptic** (confidence 0.99) — Tests just before, at and after the due timestamp confirmed the renewal comparison, while a second renewal still fails. Fine calculation charges at one millisecond late and retains the cap at forty days. Checks resolved all 170 anchors and matched every current finding with a ledger addition.
- **builder** (confidence 0.98) — The checked conditions still point to the existing change locations. Fine rounding and the renewal comparator each need a boundary change, whereas returned-loan eligibility needs its own lifecycle check. The semantic table fix is independent of containing unbroken title text at narrow widths.
- **dreamer** (confidence 0.97) — The follow-up mapped all 20 requirement lines to ledger evidence and inspected the action markup on all six pages. The fixes already distinguish a missing form label, a missing announcement, an unavailable keyboard action and the shared dialog lifecycle. No additional independent UI action failure appeared in that sweep.
- **empath** (confidence 0.98) — The confirmed first-page failure affects small catalogues as well as large ones, while the separate clamp requires a large result set. Their severity difference holds. The startup failure, access to an actual session, lending inventory and the two keyboard blockers remain the most immediate workflow barriers.

Resolution: no deltas.

### Pass 4

- **skeptic** (confidence 0.99) — All source JavaScript parsed and all eleven browser request sites were accounted for. Every admin API route uses the staff guard, the reminder selector does target the correct UTC day, and the incorrect count still reproduces with two eligible loans. I found no evidence requiring retraction or duplication.
- **builder** (confidence 0.99) — The evidence stays actionable where each behavior is implemented. The common UI failure handling belongs at the response and render boundary, while adding empty-list copy addresses ordinary successful responses. The session record and evidence anchors already give the maintainer the affected files and supported fix direction.
- **dreamer** (confidence 0.99) — The final fixture sweep covered both ends of the reminder UTC target day, the exclusion of returned loans, empty and filled hold queues, all seven weekday indices and past-event exclusion. The app already has distinct behavior in these cases, and the open findings describe the specific failures in counting, order, weekday names and fulfillment.
- **empath** (confidence 0.98) — The ordering still reflects who gets blocked. Any fresh user is blocked before ordinary tasks by missing UI serving or session provisioning, and any keyboard user who reaches the detail page cannot place a hold. Lower-frequency cases such as the page clamp and narrow table remain useful without outranking those barriers.

Resolution: no deltas.

## Ledger

51 deltas across 4 passes: 48 add, 2 edit, 1 change.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 43 add, 1 edit, 1 change | builder, empath |
| 2 | 5 add, 1 edit | builder, dreamer |
| 3 | no deltas | — |
| 4 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
