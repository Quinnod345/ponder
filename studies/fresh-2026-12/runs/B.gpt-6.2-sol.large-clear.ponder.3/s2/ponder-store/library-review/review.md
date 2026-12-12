# Greenfield Library review

Found **38 issues** after reviewing all 57 original files and all 20 requirements. The resumed ponder session reached 130 of 130 review units and converged after four passes.

Verification used source inspection, the saved offline server checks, and additional local request-handler and DOM simulations. Keyboard and screen-reader findings are based on code and HTML semantics. Visual layout and assistive technology were assessed from source.

## Startup and server

- **The documented startup never serves the website.** README directs readers to the server root. The HTTP server dispatches only API routes, sends JSON 404 for the root and UI assets, and has no static file handler. [README.md:10]($WS/README.md:10) · [server/app.js:18]($WS/server/app.js:18) · [server/app.js:81]($WS/server/app.js:81) · [server/app.js:87]($WS/server/app.js:87)

- **The app has no way to sign in.** Member and staff operations require an existing x-session token, but startup begins with empty in-memory collections and no route issues sessions. The header exposes Your loans with no sign-in entry. Once the website is served, ordinary users still cannot reach the signed-in flows. [server/db.js:5]($WS/server/db.js:5) · [server/app.js:18]($WS/server/app.js:18) · [server/middleware/auth.js:4]($WS/server/middleware/auth.js:4) · [ui/components/header.js:2]($WS/ui/components/header.js:2) · [ui/account.js:7]($WS/ui/account.js:7)

- **Search misses mixed-case titles and authors.** The query is lowercased but stored title and author strings are searched as entered. A catalogue entry titled Dune is missed even when the reader searches for Dune. [SPEC.md:5]($WS/SPEC.md:5) · [server/services/search.js:4]($WS/server/services/search.js:4) · [server/services/catalog-import.js:13]($WS/server/services/catalog-import.js:13)

- **Page one skips the first page of results.** The API starts page numbering at one but uses page multiplied by size as the zero-based slice offset. The first 20 matches are unreachable at the default size, and the final advertised page can be empty. [SPEC.md:6]($WS/SPEC.md:6) · [server/routes/books.js:8]($WS/server/routes/books.js:8)

- **Availability counts copies on the hold shelf.** The displayed available count includes hold-shelf copies. Readers can be shown stock they cannot borrow, and checkout correctly refuses that copy state. [SPEC.md:7]($WS/SPEC.md:7) · [server/services/availability.js:4]($WS/server/services/availability.js:4) · [server/routes/loans.js:7]($WS/server/routes/loans.js:7) · [ui/book.js:19]($WS/ui/book.js:19)

- **Renewal rejects current loans and accepts overdue loans.** The rejection condition is due greater than now. It rejects an unexpired loan and allows a first renewal at or after the due instant. [SPEC.md:11]($WS/SPEC.md:11) · [server/routes/loans.js:23]($WS/server/routes/loans.js:23)

- **Fines charge for partial late days.** Rounding up charges 25 cents after only two hours and 50 cents after 25 hours. The cap is applied correctly, but the calculation must use completed days. [SPEC.md:12]($WS/SPEC.md:12) · [server/services/fines.js:5]($WS/server/services/fines.js:5)

- **The hold queue puts the newest request first.** Waiting holds are sorted in descending creation order. The newest caller can jump to position one, and the staff endpoint returns that caller as next. [SPEC.md:15]($WS/SPEC.md:15) · [server/routes/holds.js:9]($WS/server/routes/holds.js:9) · [server/routes/holds.js:13]($WS/server/routes/holds.js:13)

- **Returning and checking out a copy bypasses waiting holds.** Return always moves the copy onto the public shelf. Checkout requires only shelf state and never consults the hold queue. A later requester can borrow the copy while an earlier hold remains unfilled. [SPEC.md:15]($WS/SPEC.md:15) · [server/routes/loans.js:7]($WS/server/routes/loans.js:7) · [server/routes/loans.js:41]($WS/server/routes/loans.js:41) · [server/routes/holds.js:13]($WS/server/routes/holds.js:13)

- **The rate limit allows more than 60 requests in a minute across a reset.** The per-IP counter resets on a fixed boundary. The saved check accepted 119 requests within milliseconds on opposite sides of a reset. That exceeds the stated 60-request maximum over a minute. [SPEC.md:20]($WS/SPEC.md:20) · [server/middleware/rate-limit.js:4]($WS/server/middleware/rate-limit.js:4)

- **Due-date reminders are never delivered by this app.** The two-day date filter is present, but sendEmail only logs a record. The job is wired to the manual staff action with no scheduled invocation in the application. [SPEC.md:21]($WS/SPEC.md:21) · [server/services/notify.js:7]($WS/server/services/notify.js:7) · [server/routes/admin.js:16]($WS/server/routes/admin.js:16) · [server/app.js:35]($WS/server/app.js:35) · [server/app.js:87]($WS/server/app.js:87) · [ui/admin.html:30]($WS/ui/admin.html:30)

- **The reminder job returns its count before send attempts finish.** The asynchronous forEach callbacks increment sent after an await, but the function immediately returns the initial value. The saved check observed one stub send invocation and a returned count of zero. A real mail transport would have the same counting race. [SPEC.md:21]($WS/SPEC.md:21) · [server/services/notify.js:12]($WS/server/services/notify.js:12) · [ui/admin.js:33]($WS/ui/admin.js:33)

- **Branch hours show the wrong day of the week.** The day-name lookup starts with Monday but the stored weekday numbering starts with Sunday. A stored Sunday is displayed as Monday, and Saturday is displayed as Sunday. [SPEC.md:33]($WS/SPEC.md:33) · [server/routes/branches.js:4]($WS/server/routes/branches.js:4)

- **Upcoming events list the latest event first.** Upcoming events are sorted in descending timestamp-string order and displayed in that order. Timestamp strings with offsets can also differ from chronological ordering. [SPEC.md:34]($WS/SPEC.md:34) · [server/routes/events.js:4]($WS/server/routes/events.js:4) · [ui/events.js:9]($WS/ui/events.js:9)

- **Returned loans can still be renewed.** The renewal handler checks ownership and renewal count but ignores returnedAt. It can change a closed loan, as the saved check confirmed for an overdue returned loan. Correcting the date comparison still leaves the closed-loan check missing. [server/routes/loans.js:23]($WS/server/routes/loans.js:23) · [server/routes/loans.js:41]($WS/server/routes/loans.js:41) · [server/routes/loans.js:51]($WS/server/routes/loans.js:51)

- **Catalogue validation accepts values that throw during book creation.** The ISBN checker stringifies its input, so a numeric ISBN with a valid check digit passes, then the importer calls a string method on the original number and returns HTTP 500. The title and author are also trimmed without a string-type check. [server/util/validate.js:8]($WS/server/util/validate.js:8) · [server/util/validate.js:18]($WS/server/util/validate.js:18) · [server/services/catalog-import.js:6]($WS/server/services/catalog-import.js:6) · [server/middleware/errors.js:6]($WS/server/middleware/errors.js:6)

- **Request-target parsing can throw outside the server error handler.** URL construction is outside handle’s try block. If URL parsing rejects a request target, the promise can escape the async HTTP callback, which has no rejection handler. This creates an unhandled rejection on the request entry path. [server/app.js:56]($WS/server/app.js:56) · [server/app.js:81]($WS/server/app.js:81)

- **Request parsing can corrupt non-ASCII catalogue or profile text.** readBody converts each incoming Buffer to a string before joining the chunks. A valid add-book request returned 201 but stored replacement characters when the UTF-8 bytes of an accented letter were split between chunks. [server/app.js:50]($WS/server/app.js:50) · [server/app.js:72]($WS/server/app.js:72) · [server/services/catalog-import.js:13]($WS/server/services/catalog-import.js:13) · [server/routes/members.js:15]($WS/server/routes/members.js:15)

## Interface and user workflows

- **The catalogue search field has no visible label.** The field relies on a placeholder that disappears on entry. It has no visible associated label. [SPEC.md:24]($WS/SPEC.md:24) · [ui/search.html:15]($WS/ui/search.html:15)

- **Search result totals are updated silently.** The script replaces text in an ordinary paragraph with no live-region semantics. Screen readers are given no status announcement when results change. [SPEC.md:25]($WS/SPEC.md:25) · [ui/search.html:19]($WS/ui/search.html:19) · [ui/search.js:11]($WS/ui/search.js:11)

- **The Place hold action is unavailable from the keyboard.** The control is a styled span with a click handler. It has no native focus or keyboard activation. [SPEC.md:26]($WS/SPEC.md:26) · [ui/book.html:18]($WS/ui/book.html:18) · [ui/book.js:32]($WS/ui/book.js:32)

- **Message dialogs leave keyboard focus on the page and ignore Escape.** The shared dialog is appended with ARIA semantics, but opening never moves focus, background controls remain in the tab order, and Escape has no handler. The message paragraph also has no association with the generic dialog name. [SPEC.md:27]($WS/SPEC.md:27) · [ui/modal.js:4]($WS/ui/modal.js:4)

- **Current loan text has 2.17:1 contrast.** Non-overdue loan text uses #b0b0b0 against white, below the required 4.5:1 for body text. [SPEC.md:28]($WS/SPEC.md:28) · [ui/styles.css:4]($WS/ui/styles.css:4) · [ui/styles.css:10]($WS/ui/styles.css:10) · [ui/styles.css:63]($WS/ui/styles.css:63)

- **Overdue loans are identified by color alone.** Overdue state adds a red class, but the rendered words are still only the title and due date. [SPEC.md:29]($WS/SPEC.md:29) · [ui/account.js:19]($WS/ui/account.js:19) · [ui/styles.css:68]($WS/ui/styles.css:68)

- **The overdue report has no semantic column headers.** Title, Member, and Due are ordinary td cells, so assistive technology cannot associate these labels with the corresponding data cells. [SPEC.md:30]($WS/SPEC.md:30) · [ui/admin.html:15]($WS/ui/admin.html:15) · [ui/admin.js:12]($WS/ui/admin.js:12)

- **Visitors have no branch-hours page.** The home footer tells visitors to check individual branch pages. The server exposes branch hours as JSON, but the UI has no branch page or navigation destination to display them. [ui/index.html:15]($WS/ui/index.html:15) · [ui/index.html:22]($WS/ui/index.html:22) · [ui/components/footer.js:5]($WS/ui/components/footer.js:5) · [ui/components/header.js:2]($WS/ui/components/header.js:2) · [server/app.js:22]($WS/server/app.js:22)

- **Search paging can run before a search and past a page boundary.** Previous and Next begin enabled and are updated only after a successful response. Previous initially requests page zero, and repeated clicks while a page is loading can overshoot a known boundary. [ui/search.html:21]($WS/ui/search.html:21) · [ui/search.js:9]($WS/ui/search.js:9) · [ui/search.js:26]($WS/ui/search.js:26)

- **An older search response can replace a newer result list.** Each response renders when it arrives, with no cancellation or latest-request check. The list and count can show an older query while the buttons reflect the current global page. [ui/search.js:9]($WS/ui/search.js:9) · [ui/search.js:26]($WS/ui/search.js:26)

- **Paging can switch to an unsubmitted search query.** Next and Previous read the current text field on each request. Editing the field and choosing Next fetches page two of the draft term even though the displayed results are still for the submitted term. [ui/search.js:11]($WS/ui/search.js:11) · [ui/search.js:30]($WS/ui/search.js:30)

- **Data-loading failures leave broken or misleading screens.** Search, loans, events, and staff reports assume successful list-shaped JSON and throw when the API returns an error object. The book view labels every HTTP error Book not found, including temporary failures. Fetch rejections on these reads have no recovery UI. [ui/search.js:11]($WS/ui/search.js:11) · [ui/account.js:14]($WS/ui/account.js:14) · [ui/events.js:9]($WS/ui/events.js:9) · [ui/admin.js:9]($WS/ui/admin.js:9) · [ui/book.js:9]($WS/ui/book.js:9)

- **Place hold is active before a book loads and on missing books.** Place hold starts visible and gets a listener before the read completes. A failed lookup changes only the title and still allows a hold request for the missing book. [ui/book.html:14]($WS/ui/book.html:14) · [ui/book.js:7]($WS/ui/book.js:7) · [ui/book.js:22]($WS/ui/book.js:22)

- **Empty loans, events, and overdue reports appear unfinished.** A successful empty response leaves a blank list or header-only table. The same regions start blank during loading, so readers cannot tell whether the request has finished or there is nothing to show. [ui/account.html:14]($WS/ui/account.html:14) · [ui/account.js:14]($WS/ui/account.js:14) · [ui/events.html:14]($WS/ui/events.html:14) · [ui/events.js:9]($WS/ui/events.js:9) · [ui/admin.html:15]($WS/ui/admin.html:15) · [ui/admin.js:9]($WS/ui/admin.js:9)

- **Failed action requests can end without any user feedback.** The hold, renew, profile, registration, add-book, and reminder handlers await fetch without catching a rejection. When connectivity fails, the handlers never reach the message dialog. [ui/book.js:22]($WS/ui/book.js:22) · [ui/account.js:27]($WS/ui/account.js:27) · [ui/account.js:39]($WS/ui/account.js:39) · [ui/events.js:22]($WS/ui/events.js:22) · [ui/admin.js:25]($WS/ui/admin.js:25)

- **Slow submissions can be sent repeatedly without feedback.** The add-book and reminder controls remain actionable throughout their requests. A second click can add the same book twice or start an additional reminder run. Hold, renewal, and profile controls similarly provide no in-flight feedback. [ui/admin.js:25]($WS/ui/admin.js:25) · [server/services/catalog-import.js:13]($WS/server/services/catalog-import.js:13) · [ui/book.js:22]($WS/ui/book.js:22) · [ui/account.js:27]($WS/ui/account.js:27) · [ui/account.js:39]($WS/ui/account.js:39)

- **One reader can take multiple seats at an event.** The event page leaves Register active once a reader succeeds, while the API counts rows and inserts another row without checking whether that member is already registered. The saved check filled a two-seat event with one reader and denied the next reader. [server/routes/events.js:11]($WS/server/routes/events.js:11) · [ui/events.js:19]($WS/ui/events.js:19)

- **Your loans offers Renew for ineligible loans.** Every open loan gets a Renew button, even when the payload already identifies an overdue date or a used renewal. Readers are asked to try an action the specification disallows. [SPEC.md:11]($WS/SPEC.md:11) · [ui/account.js:19]($WS/ui/account.js:19) · [server/routes/loans.js:28]($WS/server/routes/loans.js:28) · [server/routes/loans.js:51]($WS/server/routes/loans.js:51)

- **The display-name editor hides the current name.** The display-name input starts empty and the account script fetches only the loans list. It never displays the existing value from the profile read endpoint, even after a user saves and reopens the page. [ui/account.html:16]($WS/ui/account.html:16) · [ui/account.js:14]($WS/ui/account.js:14) · [ui/account.js:39]($WS/ui/account.js:39) · [server/app.js:25]($WS/server/app.js:25) · [server/routes/members.js:11]($WS/server/routes/members.js:11)

- **Long catalogue titles can force the overdue table off screen.** The title form allows unbroken titles of arbitrary length. The overdue table displays those strings directly in cells without a wrapping rule or an overflow container, so the table can exceed the viewport on narrow screens. [ui/admin.html:15]($WS/ui/admin.html:15) · [ui/admin.js:12]($WS/ui/admin.js:12) · [ui/styles.css:17]($WS/ui/styles.css:17) · [ui/styles.css:77]($WS/ui/styles.css:77)
