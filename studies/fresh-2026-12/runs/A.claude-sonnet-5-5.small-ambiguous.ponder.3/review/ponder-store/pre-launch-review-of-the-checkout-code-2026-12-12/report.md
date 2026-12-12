# Ponder — pre-launch review of the checkout code

`pre-launch-review-of-the-checkout-code-2026-12-12` · lens **code** · status **converged** · 3 passes of a 6-pass budget · generated 2026-12-12T01:57:30.524Z

| | |
|---|---|
| Subject | pre-launch review of the checkout code |
| Lens | code — unit = file, 6 dimensions |
| Project | `$WS` |
| Passes | 3 run · min 2 · max 6 |
| Coverage | 1.00 — 15 of 15 files graded |
| Findings | 26 total · 26 open · 0 resolved · 0 deferred · 0 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.00 | 0.08 | 0.00 | 0.04 | 0 | 0.00 | 4 | continue (default) | continue |
| 3 | 1.00 | 0.00 | 0.00 | 0.00 | 0.02 | 1 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

None. Every decision followed the engine's advice.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.50 | — | — | Spec mismatches in cart/discount/totals and the form's accessibility will dominate; pass 1 will likely miss the duplicate-submit and corrupt-storage paths. |
| 2 | 0.12 | 0.08 | 0.04 | Most anchors hold; expect a few off-by-one line ranges and maybe one overstated claim in the a11y or storage findings. |
| 3 | 0.02 | 0.00 | 0.02 | Pass 3 re-reads the open musts against the files and finds nothing new; the set holds. |

## Coverage

15 files enumerated, 15 graded.

## Findings

### ui/checkout.js `u10`
`ui/checkout.js`

- **f-0008** · must · score 1 · confidence 0.95 · effort s · correctness — Form validation errors are shown only as a red border: no text, no association, no screen reader announcement
  showError only adds the 'invalid' class (checkout.js:47-49) and submitOrder returns silently when a field fails (checkout.js:58-65). styles.css:40-42 turns that into a border-colour change. There is no message next to the field, no aria-invalid or aria-describedby, and the only live region is #status (checkout.html:39), which is never written on a validation failure. A keyboard or screen reader user who submits an empty form gets no feedback at all, and a sighted colour-blind user gets a 1px colour change. SPEC 8 requires errors to be explained in text next to the field and announced.
  Evidence: `ui/checkout.js:47-49`, `ui/checkout.js:58-65`, `ui/styles.css:40-42`, `ui/checkout.html:39`, `SPEC.md:11`
  Do: Render a <p id='name-error'> / <p id='email-error'> next to each field with specific text, set aria-invalid and aria-describedby on the input, write a summary into the live region, and move focus to the first invalid field.

- **f-0009** · must · score 1 · confidence 0.85 · effort s · state-and-concurrency — No guard against submitting twice and no idempotency key, so a double click can send duplicate orders
  submitOrder is async (checkout.js:55) and nothing disables the control, tracks an in-flight request, or changes the status text before sendOrder resolves (checkout.js:66-72). Every click on .place-order (checkout.js:80) fires another POST /api/orders with an identical body, and api.js:3-7 sends no idempotency key. On a slow connection, which is when people double-click, the server receives the same order more than once. Whether the customer is charged twice depends on the server, which is not in this folder.
  Evidence: `ui/checkout.js:55-72`, `ui/checkout.js:80`, `src/api.js:2-10`
  Do: Keep a submitting flag and return early if it is set, disable the button, show 'Placing your order...' in #status, and send a client-generated order id as an Idempotency-Key header that the server de-duplicates on. Reset the flag in a finally block.
  _Revised: p1 edit title, p1 edit detail_

- **f-0010** · should · score 2 · confidence 0.85 · effort xs · state-and-concurrency — After a successful order the cart is not cleared or saved, so the same order can be placed again after a reload
  The success branch only writes the thank-you message (checkout.js:73). The cart object, the rendered lines and the localStorage entry written by saveCart (storage.js:4-11) are all left as they were, so after a refresh the basket is restored in full and the customer is shown an order they already paid for.
  Evidence: `ui/checkout.js:66-73`, `src/storage.js:4-11`, `ui/checkout.js:10-16`
  Do: On success, set cart.lines = [], call saveCart(cart), re-run render(), and disable the form.

- **f-0011** · should · score 2 · confidence 0.80 · effort xs · boundary-conditions — An empty basket can be submitted as an order
  submitOrder validates only name and email (checkout.js:58-65). With no lines it still POSTs { lines: [] } (checkout.js:67-72), and the UI answers with the success message. Note also that nothing in ui/ calls addItem after the initial restore (checkout.js:12), so a visitor with no saved cart can only reach this state. That suggests the add-to-basket page is outside this folder, which I could not check.
  Evidence: `ui/checkout.js:55-72`, `ui/checkout.js:10-16`
  Do: Return early with a visible 'Your basket is empty' message when cart.lines.length === 0, and disable Place order in that state.

- **f-0025** · should · score 2 · confidence 0.80 · effort s · state-and-concurrency — Pressing Remove one drops keyboard focus to the top of the page
  The click handler calls removeOne, saveCart and render() (checkout.js:31-35). render() rebuilds every list item with list.replaceChildren(...) (checkout.js:23-24), so the button that had focus is removed from the DOM and focus falls back to the document. A keyboard or screen reader user removing several items has to tab from the top of the page after every removal.
  Evidence: `ui/checkout.js:23-24`, `ui/checkout.js:31-35`
  Do: After render(), move focus to the next remaining Remove button (or the list heading when the basket is empty), and announce 'Removed <product>' through the #status live region.

- **f-0012** · could · score 3 · confidence 0.90 · effort xs · boundary-conditions — Email validation accepts anything that contains an @
  The check is value.includes('@') (checkout.js:60), so 'a@', '@' and 'x@y' all pass and an order confirmation could go nowhere. The field is type=email but the form has novalidate (checkout.html:28), so the browser's own check is switched off.
  Evidence: `ui/checkout.js:60`, `ui/checkout.html:28`, `ui/checkout.html:33`
  Do: Use field.validity.valid (or /^[^@\s]+@[^@\s]+\.[^@\s]+$/) and keep the server-side check authoritative.

- **f-0026** · could · score 3 · confidence 0.80 · effort xs · error-handling — An unrecognised discount code gives no feedback
  render() passes the typed code to orderTotals on every keystroke (checkout.js:40, 79). A code that is not in CODES simply produces no discount and no message, so a customer who mistypes SAVE10 sees unchanged totals and cannot tell whether the code was rejected, expired or not yet applied.
  Evidence: `ui/checkout.js:40`, `ui/checkout.js:79`, `src/discount.js:7-10`
  Do: When the field is non-empty and lookupCode returns null, write 'Code not recognised' next to the field (and into the live region); when it matches, show which discount was applied.

### ui/styles.css `u11`
`ui/styles.css`

- **f-0015** · must · score 1 · confidence 0.95 · effort xs · correctness — All focus outlines are removed and only text inputs get a (colour-only) replacement
  `*:focus { outline: none }` (styles.css:44-46) removes the focus indicator everywhere. The only replacement is input:focus changing the border colour (styles.css:48-50), a one-pixel change from #767676 to #1a6b3c that is easy to miss. The Remove one buttons and Place order get nothing. SPEC 8 says keyboard focus is always visible.
  Evidence: `ui/styles.css:44-50`, `SPEC.md:11`
  Do: Delete the *:focus rule and add :focus-visible { outline: 3px solid var(--accent); outline-offset: 2px } for inputs, buttons and .place-order.

### src/cart.js `u2`
`src/cart.js`

- **f-0002** · must · score 1 · confidence 0.97 · effort xs · correctness — Remove one lowers qty but leaves the stored lineTotal stale, so prices and totals do not follow
  removeOne does line.qty -= 1 (cart.js:34) and never recomputes line.lineTotal, which addItem sets at cart.js:24 and subtotal() sums at cart.js:40. Reproduced: 2 x honey (849 each), remove one gives qty 1, lineTotal 1698, subtotal 1698. The page shows 'Wildflower honey x 1' priced at two jars and the customer is charged for it in the totals. SPEC 7 says prices and totals follow. Root cause is lineTotal being stored state that has to be kept in sync.
  Evidence: `src/cart.js:31-37`, `src/cart.js:24`, `src/cart.js:40`, `SPEC.md:10`
  Do: Stop storing lineTotal: have subtotal() compute qty * cart.catalog[sku].priceCents, and have the UI derive each line's price the same way. If it must stay stored, recompute it in removeOne.

- **f-0001** · must · score 1 · confidence 0.95 · effort xs · boundary-conditions — Quantity added is checked against stock and the 99 cap on its own, not on the line's resulting quantity
  addItem validates only the incoming qty (cart.js:17, cart.js:20) and then does line.qty += qty (cart.js:23) with no re-check. Reproduced by importing src/cart.js: 5 coffee twice gives a line of 10 against stock 8; 30 lentils twice gives 60 against stock 30; three adds of 40 oats (stock 40) give 120, past the 99 cap. SPEC 1 caps a line at 99 and SPEC 6 says a line never exceeds stock 'however the items were added'.
  Evidence: `src/cart.js:17-24`, `SPEC.md:4`, `SPEC.md:9`
  Do: In addItem compute const next = (line?.qty ?? 0) + qty, then run isValidQuantity(next) and checkStock(product, next) before mutating anything.
  _Revised: p2 edit detail_

- **f-0003** · should · score 2 · confidence 0.90 · effort xs · boundary-conditions — isValidQuantity accepts 0, so addItem can create a zero-quantity line
  isValidQuantity uses qty >= 0 (cart.js:13) but SPEC 1 says the range is 1 to 99. addItem(cart, sku, 0) pushes { qty: 0, lineTotal: 0 } (reproduced). Pressing Remove one on that line then gives qty -1, because removeOne only deletes a line when qty hits exactly 0 (cart.js:34-35), so the cart now holds a negative line. A zero line also stops orderTotals treating the cart as empty (totals.js:15), so shipping and tax are charged on nothing.
  Evidence: `src/cart.js:12-14`, `src/cart.js:17`, `src/cart.js:34-35`, `src/totals.js:15`, `SPEC.md:4`
  Do: Change the lower bound to qty >= 1.
  _Revised: p2 edit detail, p2 edit evidence_

### src/discount.js `u4`
`src/discount.js`

- **f-0004** · must · score 1 · confidence 0.95 · effort xs · correctness — Discount codes are matched exactly; case-insensitive and whitespace-trimmed matching from SPEC 3 is missing
  lookupCode does CODES[input] with the raw string (discount.js:9). ' save10 ', 'save10' and ' FREESHIP' all return no discount (reproduced), while 'SAVE10' works. The UI passes the raw field value both to totals (ui/checkout.js:40) and to the order payload (ui/checkout.js:70), so the customer sees no discount and the server also receives an unnormalised code. The lookup also reads inherited keys: 'constructor' and 'toString' return a function rather than null. This was harmless in testing but the lookup is unsafe by construction.
  Evidence: `src/discount.js:7-10`, `ui/checkout.js:40`, `ui/checkout.js:70`, `SPEC.md:6`
  Do: Normalise with input.trim().toUpperCase() and look it up with Object.hasOwn(CODES, key) (or a Map). Send the normalised code in the order payload.

### src/totals.js `u8`
`src/totals.js`

- **f-0005** · must · score 1 · confidence 0.95 · effort xs · correctness — Free-shipping threshold is tested on the pre-discount subtotal instead of the discounted subtotal
  orderTotals passes raw into shippingFor (totals.js:18) although SPEC 4 says shipping is free when the discounted subtotal is $50.00 or more. Reproduced: subtotal 5148 with SAVE10 gives discounted 4633 and shipping 0, where the spec gives 599. Every SAVE10 order whose subtotal lands between $50.00 and $55.55 is shipped free by mistake.
  Evidence: `src/totals.js:9-12`, `src/totals.js:18`, `SPEC.md:7`
  Do: Call shippingFor(discounted, code) at totals.js:18.

- **f-0006** · must · score 1 · confidence 0.95 · effort xs · correctness — Tax is charged on shipping as well as the subtotal
  The tax base is (discounted + shipping) at totals.js:19; SPEC 5 says tax is 8% of the discounted subtotal and that shipping is not taxed. Reproduced: a single 399-cent oats order gives tax 79 (8% of 998) where the spec gives 32. Customers are over-taxed on every order that pays shipping.
  Evidence: `src/totals.js:19`, `SPEC.md:8`
  Do: Compute tax from discounted only.

- **f-0007** · should · score 2 · confidence 0.90 · effort xs · correctness — Tax is rounded down with Math.floor, and uses a float rate, where the spec says half-up to the cent
  Math.floor((...) * TAX_RATE) at totals.js:19 truncates, but SPEC 5 says round half-up to the cent. Reproduced with 5800 and SAVE10: discounted 5220 gives tax 417, the spec gives 418 (417.6). Roughly half of all orders come out one cent low. This is separate from the tax-base bug on the same line because it needs its own fix and its own test.
  Evidence: `src/totals.js:19`, `SPEC.md:8`
  Do: Hold the rate as an integer percent (TAX_PERCENT = 8) and compute tax = Math.floor((discounted * 8 + 50) / 100) so the rounding is exact and half-up.
  _Revised: p1 edit detail, p1 edit evidence, p1 edit recommendation, p1 change severity_

### ui/checkout.html `u9`
`ui/checkout.html`

- **f-0013** · must · score 1 · confidence 0.97 · effort xs · correctness — The email field has no label, only a placeholder
  Name and discount code have <label for> elements (checkout.html:30, 35) but the email input at line 33 has only placeholder='Email address'. The placeholder disappears when typing and is not a reliable accessible name. SPEC 8 says every field has a visible label.
  Evidence: `ui/checkout.html:30-36`, `SPEC.md:11`
  Do: Add <label for="email">Email address</label> above the input, as for the other two fields.

- **f-0014** · must · score 1 · confidence 0.97 · effort xs · correctness — 'Place order' is a <div> with a click handler, so it cannot be reached or used from the keyboard
  The control at checkout.html:38 is <div class="place-order">, wired by a click listener (checkout.js:80). It is not focusable, has no role, and Enter in a field does not submit the form either because the form has no submit button and no submit handler. A keyboard-only or screen reader user cannot place an order. SPEC 8 requires everything to work with the keyboard alone. This blocks the whole checkout for those users.
  Evidence: `ui/checkout.html:38`, `ui/checkout.js:80`, `ui/styles.css:52-60`, `SPEC.md:11`
  Do: Make it <button type="submit" class="place-order">, listen for the form's submit event (with preventDefault) instead of the click, and restyle the button (font, border) in styles.css.

### No automated tests for the SPEC rules `gap.tests.spec-coverage`
`SPEC.md`

- **f-0024** · should · score 1 · confidence 0.90 · effort m · maintainability — There are no tests for any of the eight SPEC rules
  The folder holds src/, ui/, README.md and SPEC.md and no test file or test script (there is no package.json either). Quantity caps, stock, remove-one, discount codes, shipping threshold, tax base and tax rounding are all one-line rules, and each is currently broken (see the cart, discount and totals findings). A single table-driven test per rule would have failed on every one of them, and would stop the fixes regressing.
  Evidence: `SPEC.md:4-11`, `README.md:6-10`
  Do: Add a node:test file per module (cart, discount, totals) with one case per SPEC rule using the reproductions in the cart, discount and totals findings, and run it in CI before deploy.

### src/storage.js `u7`
`src/storage.js`

- **f-0016** · should · score 2 · confidence 0.85 · effort xs · error-handling — Saved-cart data from localStorage is not validated, and a bad value crashes the page script before anything renders
  loadLines returns JSON.parse(raw) unchecked (storage.js:16). ui/checkout.js:10 then iterates it with a destructuring for-of whose head sits outside the try block (checkout.js:10-12). If the stored value is not an array (for example {}) the for-of throws, and if it contains null the destructuring throws. Either way the module aborts before render() at checkout.js:81 and the page shows an empty summary and dead form. The user cannot fix it without clearing site data. The bad value can come from an older or newer version of the app, another script on the origin, or manual edits.
  Evidence: `src/storage.js:13-20`, `ui/checkout.js:10-16`, `ui/checkout.js:81`
  Do: In loadLines return [] unless Array.isArray(parsed), and filter to objects with a string sku and integer qty. Move the destructuring inside the try in checkout.js.

### src/api.js `u1`
`src/api.js`

- **f-0017** · could · score 3 · confidence 0.80 · effort s · error-handling — sendOrder has no timeout and discards the server's error body
  fetch at api.js:3 has no AbortSignal, so a stalled request leaves the page with no feedback. On failure only the status code survives (api.js:8) and the UI collapses every error into one generic message (checkout.js:74-75), so a 400 for a bad code looks the same as a network failure. Separately, res.json() at api.js:9 throws if a 2xx response has an empty or non-JSON body, and the UI then tells the customer the order failed and invites a retry even though the server accepted it.
  Evidence: `src/api.js:3-9`, `ui/checkout.js:74-75`
  Do: Pass signal: AbortSignal.timeout(15000), put the response's error message in the thrown Error and show it in #status, and treat an empty 2xx body as success.
  _Revised: p1 edit detail, p1 edit recommendation_

### ui/icons/basket.svg `u12`
`ui/icons/basket.svg`

- **f-0021** · note · score 4 · confidence 0.90 · effort xs · maintainability — Decorative icon is used correctly
  The SVG is a small static path using currentColor, and it is included with alt="" (checkout.html:12) so it is correctly ignored by screen readers. Its intrinsic size is 24px and it is rendered at 20px; harmless.
  Evidence: `ui/icons/basket.svg:2`, `ui/checkout.html:12`
  Do: No change needed.

### README.md `u13`
`README.md`

- **f-0022** · note · score 4 · confidence 0.80 · effort xs · maintainability — README matches the code but does not say the page needs a /api/orders backend
  The README's claims (src/ has no dependencies, prices are integer cents, ui/checkout.html is opened via a static server) are true. It does not mention that placing an order POSTs to /api/orders (api.js:3), which a static server will not serve, so following the README literally ends in 'We couldn't place your order'.
  Evidence: `README.md:6-10`, `src/api.js:3`
  Do: Add one line naming the /api/orders endpoint and how to run or stub it locally.

### SPEC.md `u14`
`SPEC.md`

- **f-0023** · note · score 4 · confidence 0.80 · effort xs · correctness — SPEC is clear but silent on discount rounding, empty baskets and post-order behaviour
  The eight requirements are specific and testable. Gaps: SPEC 3 does not say how the 10% discount is rounded (discount.js:16 uses Math.round), and nothing says an empty basket cannot be ordered or that the basket is cleared after a successful order. Both of the latter surfaced as findings on ui/checkout.js.
  Evidence: `SPEC.md:6`, `src/discount.js:16`
  Do: Add the three missing rules to SPEC.md so the code and tests have something to be held to.

### src/catalog.js `u3`
`src/catalog.js`

- **f-0020** · note · score 4 · confidence 0.60 · effort xs · correctness — Catalogue is plain integer-cent data; stock is a client-side snapshot
  Prices are integer cents as SPEC 2 requires (catalog.js:4-8). Stock is a static number in the bundle, so client-side stock checks are advisory only. The order payload carries only sku and qty (checkout.js:71), which is the right shape for the server to re-price and re-check stock, but the server is not in this folder, so I could not confirm it does.
  Evidence: `src/catalog.js:3-9`, `ui/checkout.js:67-72`
  Do: Confirm that /api/orders recomputes prices, discounts and stock from its own catalogue and rejects a client-supplied total.

### src/format.js `u5`
`src/format.js`

- **f-0019** · note · score 4 · confidence 0.85 · effort xs · correctness — Formatting helpers are correct for integer cents; pluralize is unused
  formatCents handles negatives and zero-pads cents (format.js:4-8) and every caller passes integers. It would print '$0.1.5' for a non-integer, but that is not reachable today. pluralize (format.js:10-12) is not imported anywhere.
  Evidence: `src/format.js:4-8`, `src/format.js:10-12`
  Do: Leave formatCents as is; remove pluralize or use it in the line list.

### src/inventory.js `u6`
`src/inventory.js`

- **f-0018** · note · score 3 · confidence 0.90 · effort xs · maintainability — restock is exported but nothing imports it
  A repo-wide search finds restock only at its definition (inventory.js:10). It mutates the product object, which is the shared CATALOG entry, so if it were wired up later it would change stock for every cart. checkStock itself (inventory.js:4-8) is correct for what it checks; the stock bug lives in its caller (see the cart.js finding).
  Evidence: `src/inventory.js:10-16`, `src/inventory.js:4-8`
  Do: Delete restock until a caller exists, or move it next to the code that would own stock changes.

## Retracted

Nothing was retracted.

## Deliberation

### Pass 1

- **skeptic** (confidence 0.85) — I re-ran the money and cart findings against the code instead of trusting my reading: f-0001 (10 coffee against stock 8), f-0002 (lineTotal 1698 after remove-one), f-0004 (' save10 ' gives no discount), f-0005 (subtotal 5148 with SAVE10 ships free) and f-0006 (tax 79 on a 399 order) all reproduce when src/ is imported in node, so none is deleted. I also crash-tested the storage finding: {} , 5 and [null] throw in the for-of at ui/checkout.js:10. Nothing is a duplicate: the tax base and the tax rounding share one line but need different fixes. Two things overreach and go to the Builder rather than being deleted: f-0007 calls the 0.08 float rate a SPEC 2 violation, which it is not (SPEC 2 is about prices), and f-0009 says 'duplicate charges' when payment is not in this folder. DONE on deletes: none.
- **builder** (confidence 0.75) — Every must names a one-line change except the form-error finding, which names an s-sized fix with the exact elements to add. I am tightening three: drop the float-rate claim from f-0007 so the finding stands on rounding alone, say 'duplicate orders' in f-0009 and leave charging to the server, and add to f-0017 that res.json() throws on an empty 2xx body, which the UI reports as a failed order and invites a retry. Effort labels hold: xs for the cart, discount and totals one-liners, s for the double-submit guard and the accessible error text.
- **dreamer** (confidence 0.70) — The through-line: the code is small and tidy but nothing holds it to SPEC.md. There are no tests in the folder, and the seven spec-breaking findings in cart, discount and totals are one-line bugs that a ten-line test per rule would have caught, so the launch risk is the missing safety net as much as the individual bugs. That is a gap nobody could grade per file, so I add it as its own unit. Two more per-file readings missed: pressing Remove one destroys the focused button (render() uses replaceChildren) and drops keyboard focus to the page, and an unrecognised discount code gives the customer no sign anything is wrong.
- **empath** (confidence 0.70) — Ranked by who is hurt: the removeOne and tax-base bugs touch every customer who uses Remove one or pays shipping, so they stay at the top with the shipping threshold. The keyboard-only user cannot place an order at all (f-0014), which outranks the cosmetic accessibility findings. The rounding finding (f-0007) is a one-cent difference on about half of orders, so reach is wide but cost per order is small and a refund covers it; I lower it from must to should. The double-submit finding stays must at 0.85 because a slow connection is exactly when people click twice. Cart-not-cleared and empty-basket stay should.

Resolution: 3 add, 3 edit, 1 change, 1 unit-add (plus 23 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.90) — I ran a script over all 26 live findings and every path:line anchor resolves inside its file and quotes the code the finding describes (0 problems). I then re-ran the claims that a reader might doubt: 10 coffee against stock 8, 60 lentils against stock 30, lineTotal 1698 after remove-one, ' save10 ' ignored, 5148+SAVE10 shipping 0, tax 79 on a 399 order, tax 417 vs 418, and the storage crash for {} / 5 / [null]. All reproduce. No finding is unsupported, duplicated or about a missing file, so nothing is deleted. The one soft spot, f-0020 (catalogue note, confidence 0.6), is honest about what it could not see and is a note. DONE.
- **builder** (confidence 0.80) — Opening the anchors turned up two claims that can be made concrete. f-0001 can show the cap is bypassable on its own: three adds of 40 oats (stock 40) give a line of 120. f-0003 had a vague line about what a zero-quantity line does; running it shows remove-one on it produces qty -1 because removeOne tests === 0, so the fix has a second reason. Everything else names a file, a change and what done looks like.
- **dreamer** (confidence 0.75) — I ran the cross-file queries a per-file grader would not: an import graph (every src module is reachable from ui/checkout.js through cart, totals, format, storage, api and catalog, so nothing graded is dead code, and only restock and pluralize are exported without a caller), and a sink search for innerHTML, eval, document.write and secrets (none; the page renders through textContent and the only storage use is the cart key). The client sends only sku and qty and no prices, which is the right shape. I find no new ground beyond the safety-net gap and the two UI gaps added in pass 1, so I add nothing.
- **empath** (confidence 0.80) — Re-ranked against who is hurt and how often: the removeOne, tax-base and shipping-threshold bugs reach ordinary customers on ordinary orders and stay at the top; the keyboard-only block on Place order (f-0014) stops a whole group of users and stays must; the stock overrun (f-0001) stays must because it sells goods that do not exist. The qty -1 result raises nothing, since no page in this folder calls addItem with 0; f-0003 stays should. I find no severity or confidence that I would now move, and every open must is at 0.85 confidence or higher.

Resolution: 2 edit.

### Pass 3

- **skeptic** (confidence 0.90) — I re-ran the reproduction script against the unchanged source (find shows no source file newer than my first check): stock overrun, stale lineTotal, ignored ' save10 ', shipping on the raw subtotal, tax on shipping and floor rounding all still print the wrong numbers. I looked for duplicates one more time and the closest pair is f-0006 and f-0007, which sit on one line but have different fixes and different tests, so both stay. I looked for findings with a doc anchor and no code anchor and found none among the 20 non-note findings. Nothing to delete. DONE.
- **builder** (confidence 0.80) — Each of the 17 open must and should findings names the file, the change and what done looks like; the effort labels (xs for the one-line fixes, s for the accessible error text and the double-submit guard, m for the test suite) are what I would quote in a sprint plan. I found no recommendation that only names a problem, so no edit is needed this pass.
- **dreamer** (confidence 0.80) — Going back over the lens dimensions, resource-lifecycle has no finding and that is correct: the code opens no files, timers or listeners that outlive the page, and the listeners are added once at load. I also re-asked what happens with a 200-character name, an empty catalogue and a 500 from the server: the name is trimmed and sent as is (a server concern), the catalogue is static, and the 500 path shows the generic failure message already covered by f-0017. Nothing new to add. The through-line is unchanged: a small, readable codebase whose rules in SPEC.md were never turned into checks.
- **empath** (confidence 0.80) — Ordering by who is hurt is unchanged: totals and cart arithmetic first (every customer, money), then the three keyboard and screen reader blockers (Place order, email label, focus outline) and the form-error text, then duplicate submission. Every open must is at 0.85 confidence or higher, so there is no guess wearing a suit. The one cent-level finding is already a should. I would not move any severity, and I have no new reason to change a confidence.

Resolution: no deltas.

## Ledger

33 deltas across 3 passes: 26 add, 5 edit, 1 change, 1 unit-add.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 26 add, 3 edit, 1 change, 1 unit-add | builder, dreamer, empath |
| 2 | 2 edit | builder |
| 3 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
