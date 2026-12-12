# Ponder — the checkout code

`checkout-review` · lens **checkout** · status **converged** · 3 passes of a 6-pass budget · generated 2026-12-11T20:55:35.347Z

| | |
|---|---|
| Subject | the checkout code |
| Lens | checkout — unit = file, 7 dimensions |
| Project | `$WS` |
| Passes | 3 run · min 2 · max 6 |
| Coverage | 1.00 — 12 of 12 files graded |
| Findings | 23 total · 23 open · 0 resolved · 0 deferred · 0 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.00 | 0.09 | 0.00 | 0.04 | 0 | 0.00 | 4 | continue (default) | continue |
| 3 | 1.00 | 0.00 | 0.04 | 0.00 | 0.01 | 0 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

None. Every decision followed the engine's advice.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.30 | — | — | Pass 1 finds the pricing/cart SPEC violations and the form accessibility gaps, but under-reads failure paths (corrupt storage, double submit, empty cart). |
| 2 | 0.05 | 0.09 | 0.04 | Pass 2 re-reads each finding's anchor lines; expect no retractions and at most minor evidence edits. |
| 3 | 0.05 | 0.04 | 0.01 | Pass 3 tests the float and half-cent claim in the tax finding numerically; expect one overstated claim to be corrected. |

## Coverage

12 files enumerated, 12 graded.

## Findings

### cart.js - cart lines `src.cart`
`src/cart.js`

- **f-0003** · must · score 1 · confidence 0.97 · effort xs · state-integrity — Remove one lowers qty but leaves lineTotal stale, so prices and totals do not follow
  removeOne does line.qty -= 1 and never recomputes line.lineTotal. subtotal() sums lineTotal, so everything downstream keeps the old price. Verified: 2 x oats (798), removeOne gives { qty: 1, lineTotal: 798 } and subtotal 798 instead of 399. The UI shows '× 1 — $7.98' and charges for the removed item. SPEC.md item 7 requires the prices and totals to follow. lineTotal is stored derived state, which is what lets it drift.
  Evidence: `src/cart.js:34-35`, `src/cart.js:40`, `ui/checkout.js:27`
  Do: Recompute lineTotal from cart.catalog[sku].priceCents * line.qty in removeOne (or drop the stored lineTotal and compute it in subtotal and the UI). Done when removeOne on a qty-2 line gives lineTotal 399 and subtotal 399.

- **f-0001** · must · score 1 · confidence 0.95 · effort xs · boundary-conditions — Quantity 0 is accepted as a valid quantity
  isValidQuantity uses qty >= 0, but SPEC.md item 1 says a line holds 1 to 99. addItem(cart, 'oats-1kg', 0) succeeds and pushes a line with qty 0 and lineTotal 0 (verified by running it). The summary then lists 'Rolled oats × 0'. removeOne on that line makes qty -1 because the line.qty === 0 removal test never matches, so the line shows '× -1' and can never be removed.
  Evidence: `src/cart.js:13`, `src/cart.js:17`, `src/cart.js:35`
  Do: Change the lower bound to qty >= 1 in isValidQuantity (src/cart.js:13). Done when addItem(cart, sku, 0) throws RangeError and no line with qty < 1 can exist.
  _Revised: p2 edit detail_

- **f-0002** · must · score 1 · confidence 0.95 · effort xs · spec-conformance — Merging into an existing line skips the stock and 99 limit checks
  addItem calls checkStock(product, qty) with only the quantity being added, then does line.qty += qty. Adding 5 coffee twice (stock 8) gives a line with qty 10 (verified by running it); oats 30 then 30 (stock 40) gives 60. SPEC.md item 6 says a line never holds more than the stock 'however the items were added'. The same merge also skips the 1 to 99 cap of item 1; with the current catalog (largest stock 40) that cap is only reachable after a restock. The saved-cart reload in ui/checkout.js:10-12 replays addItem per saved line, so duplicate saved skus take the same path.
  Evidence: `src/cart.js:20-23`, `src/inventory.js:4-8`, `ui/checkout.js:10-12`
  Do: In addItem compute const next = (line ? line.qty : 0) + qty, validate next with isValidQuantity and checkStock(product, next) before mutating. Done when addItem(cart,'coffee-250',5) twice throws on the second call and no line exceeds min(stock, 99).
  _Revised: p2 edit detail_

### discount.js - codes `src.discount`
`src/discount.js`

- **f-0004** · must · score 1 · confidence 0.95 · effort xs · spec-conformance — Discount codes are matched case-sensitively and without trimming
  lookupCode does CODES[input] on the raw string. 'save10' and ' SAVE10 ' both return no discount (verified: discounted stays 5500 for 'save10' and ' SAVE10 '; only exact 'SAVE10' gives 4950). SPEC.md item 3 requires case-insensitive matching that ignores spaces before and after. The same untrimmed value is posted in the order payload, so a server applying its own matching sees a different code than the one priced on screen. Plain object lookup also resolves inherited keys such as 'constructor'.
  Evidence: `src/discount.js:7-10`, `ui/checkout.js:70`, `ui/checkout.js:40`
  Do: Normalise once in lookupCode: const key = String(input ?? '').trim().toUpperCase(); return Object.hasOwn(CODES, key) ? CODES[key] : null; and send the trimmed code in ui/checkout.js:70. Done when ' save10 ' and 'FreeShip' resolve.

### totals.js - shipping, tax `src.totals`
`src/totals.js`

- **f-0005** · must · score 1 · confidence 0.97 · effort xs · spec-conformance — Free-shipping threshold uses the undiscounted subtotal
  orderTotals computes discounted but calls shippingFor(raw, code), so the $50.00 test runs on the pre-discount amount. SPEC.md item 4 says free when the discounted subtotal is $50.00 or more. Verified: 13 x oats = $51.87 with SAVE10 discounts to $46.68 yet shipping is 0 (should be $5.99).
  Evidence: `src/totals.js:17-18`, `src/totals.js:9-12`
  Do: Call shippingFor(discounted, code) at src/totals.js:18. Done when a $51.87 basket with SAVE10 charges $5.99 shipping.

- **f-0006** · must · score 1 · confidence 0.97 · effort xs · spec-conformance — Shipping is included in the taxable base
  tax is computed on (discounted + shipping). SPEC.md item 5 says tax is 8% of the discounted subtotal and that shipping is not taxed. Verified: $3.99 basket, shipping $5.99, tax comes out at 79 cents instead of the 32 cents that 8% of $3.99 gives.
  Evidence: `src/totals.js:19`
  Do: Compute tax from discounted only. Done when tax for a $3.99 basket with $5.99 shipping equals the tax for the same basket with free shipping.

- **f-0007** · must · score 1 · confidence 0.93 · effort xs · boundary-conditions — Tax is truncated with Math.floor instead of rounded to the nearest cent
  tax = Math.floor((discounted + shipping) * TAX_RATE) truncates the fraction. SPEC.md item 5 says round half-up to the cent, so a $3.99 taxable base (31.92 cents) gives 31 instead of 32, and a 19-cent base (1.52) gives 1 instead of 2. Checked numerically: the float multiply itself never disagrees with integer math over 0 to 2,000,000 cents and 8% never produces an exact half cent, so truncation is the whole defect.
  Evidence: `src/totals.js:19`
  Do: Use integer math: tax = Math.floor((discounted * 8 + 50) / 100) (rate as an integer percent). Done when 399 cents gives 32 and 62 cents gives 5.
  _Revised: p3 edit title, p3 edit detail, p3 edit evidence_

### styles.css - page styles `ui.css`
`ui/styles.css`

- **f-0011** · must · score 1 · confidence 0.93 · effort xs · accessibility — Focus outline is removed for every element and nothing replaces it
  *:focus { outline: none } strips the indicator from all elements. Inputs get only a 1px border colour change to #1a6b3c, from #767676, which is a weak cue; the 'Remove one' buttons and the place-order control get no focus style at all, and the invalid state (also a border colour) overrides it. SPEC.md item 8 says keyboard focus is always visible.
  Evidence: `ui/styles.css:44-46`, `ui/styles.css:48-50`, `ui/styles.css:40-42`
  Do: Delete the *:focus rule and add :focus-visible { outline: 3px solid var(--accent); outline-offset: 2px } for inputs and buttons. Done when every focusable element shows a 3px ring when reached by Tab.

### checkout.html - page markup `ui.html`
`ui/checkout.html`

- **f-0010** · must · score 1 · confidence 0.97 · effort xs · accessibility — Place order is a div, not a button: unreachable by keyboard and no Enter submit
  The action is <div class="place-order"> with a click listener. A div is not focusable, has no role and does not respond to Enter or Space, so keyboard and screen reader users cannot place an order, violating SPEC.md item 8 ('everything works with the keyboard alone'). The form has no submit button or submit handler either, so pressing Enter in a field does nothing. The listener is on the div in ui/checkout.js:80, and the button look is styled on the class in styles.css.
  Evidence: `ui/checkout.html:38`, `ui/checkout.js:80`, `ui/styles.css:52-60`
  Do: Change it to <button type="submit" class="place-order">Place order</button>, listen for form 'submit' with preventDefault in ui/checkout.js instead of div click. Done when Tab reaches the button and Enter in any field submits.

- **f-0009** · must · score 1 · confidence 0.95 · effort xs · accessibility — Email field has no visible label, only a placeholder
  Name and discount code have <label for>, but #email has only placeholder='Email address'. SPEC.md item 8 requires every field to have a visible label. The placeholder disappears once the user types and is not a stable accessible name.
  Evidence: `ui/checkout.html:33`, `ui/checkout.html:30`, `ui/checkout.html:35`
  Do: Add <label for="email">Email address</label> before the input at ui/checkout.html:33 and drop the placeholder or turn it into an example. Done when all three inputs have a visible, associated label.
  _Revised: p1 edit detail_

### checkout.js - page behaviour `ui.js`
`ui/checkout.js`

- **f-0012** · must · score 1 · confidence 0.95 · effort s · accessibility — Validation errors are only a red border: no text, not announced, no field association
  showError just adds the 'invalid' class, which changes the border colour. There is no error message next to the field, no aria-invalid, no aria-describedby, focus is not moved to the first bad field, and nothing is written to the live region. SPEC.md item 8 requires errors explained in text next to the field and announced to screen reader users. Colour alone also fails users who cannot see red. A submit with empty fields appears to do nothing.
  Evidence: `ui/checkout.js:47-49`, `ui/checkout.js:58-65`, `ui/styles.css:40-42`, `ui/checkout.html:39`
  Do: For each invalid field insert a <p id="<field>-error"> with text ('Enter your full name', 'Enter a valid email address'), set aria-invalid="true" and aria-describedby, focus the first invalid field, and clear all three in clearErrors. Done when a screen reader announces the message on submit and it is visible next to the field.

- **f-0013** · should · score 2 · confidence 0.85 · effort s · ux-feedback — Empty basket renders a blank summary and an order can still be placed
  When the cart has no lines render() leaves an empty <ul> and shows $0.00 for every total, with no message and no way back. submitOrder never checks cart.lines.length, so with an empty cart (all items removed, or nothing saved) valid name and email send an order with lines: [] to /api/orders and show 'Thanks! Your order is on its way.'
  Evidence: `ui/checkout.js:23-45`, `ui/checkout.js:55-72`, `ui/checkout.html:19`, `src/totals.js:15`
  Do: When cart.lines is empty show 'Your basket is empty' with a link back to the shop, disable or hide Place order, and guard submitOrder with if (cart.lines.length === 0) return. Done when an empty basket cannot send a request.

- **f-0016** · should · score 2 · confidence 0.85 · effort s · accessibility — Keyboard focus is lost and changes are silent after Remove one
  The click handler calls render(), which runs list.replaceChildren(...) and destroys the button that had focus, so focus drops to the document body and a keyboard user must tab from the top again. The removed line and the recalculated totals are in no live region, so a screen reader user hears nothing.
  Evidence: `ui/checkout.js:23-35`, `ui/checkout.js:41-44`, `ui/checkout.html:19-25`
  Do: After render, move focus to the same sku's Remove button (or the next one, or the list heading when empty) and announce 'Removed one Rolled oats. Total $X' through the existing role=status element. Done when Tab order is unchanged after removal and a screen reader reads the new total.
  _Revised: p1 edit detail_

- **f-0014** · should · score 2 · confidence 0.80 · effort s · ux-feedback — No pending state: Place order can be submitted repeatedly while the request is in flight
  submitOrder awaits sendOrder with no in-flight flag, no disabled control and no 'Placing order...' message. Repeated clicks send duplicate POSTs, and nothing tells a slow-network user that anything is happening. The status text is also not cleared at the start of a retry, so an identical repeated failure message is not announced again.
  Evidence: `ui/checkout.js:55-77`, `ui/checkout.html:38-39`
  Do: Set a submitting flag, disable the button and set status to 'Placing your order...' before await, and clear both in a finally block. Done when a double click sends one request and the button shows its busy state.

- **f-0015** · should · score 2 · confidence 0.75 · effort s · state-integrity — Cart is not cleared after a successful order
  After sendOrder succeeds the code only sets the thank-you text. The cart object still holds its lines, the summary still lists them with working Remove buttons, the Place order control stays active, and the saved cart in localStorage is untouched (it is only rewritten from removeOne), so a reload shows the already-ordered basket again and invites a duplicate order.
  Evidence: `ui/checkout.js:66-73`, `ui/checkout.js:33`, `src/storage.js:4-11`
  Do: On success empty cart.lines, call saveCart(cart), re-render and replace the form with the confirmation. Done when a reload after a successful order shows an empty basket.

- **f-0017** · could · score 3 · confidence 0.80 · effort xs · error-handling — Email validation accepts any string containing '@'
  With novalidate on the form, the only email check is value.includes('@'), so '@', 'a@' and 'x @y' pass and the order is sent to an unusable address.
  Evidence: `ui/checkout.js:60`, `ui/checkout.html:28`, `ui/checkout.html:33`
  Do: Use field.validity / checkValidity() on the type=email input or a simple /^[^\s@]+@[^\s@]+\.[^\s@]+$/ test. Done when 'a@' is rejected.

- **f-0018** · could · score 3 · confidence 0.70 · effort s · ux-feedback — Discount code gives no feedback and the discount amount is never shown
  An unrecognised code is silently ignored: totals do not change and there is no 'code not recognised' or 'SAVE10 applied' message. The only trace of a discount is the 'Subtotal after discount' row, which carries that label even with no code, and the amount saved is not displayed.
  Evidence: `ui/checkout.js:40-44`, `ui/checkout.html:21`, `src/discount.js:7-10`
  Do: Show a status next to the code field ('10% off applied' / 'Code not recognised') and add a 'Discount' row with the saved amount. Done when each of valid, invalid and empty code states reads differently.

### storage.js - persistence `src.storage`
`src/storage.js`

- **f-0008** · should · score 1 · confidence 0.85 · effort s · error-handling — Corrupt or tampered saved cart crashes the page at load
  loadLines returns whatever JSON.parse gives. ui/checkout.js:10 then iterates it and destructures each entry in the for-of head, which is outside the try block. A saved value of {} throws 'not iterable' and [null] throws a destructure TypeError (both verified by running it). Because this is module top-level code, the script dies before render() and before any listener is attached, leaving a dead page with no summary and no form handlers. A saved sku such as 'constructor' resolves to Object.prototype, passes addItem and creates a line with lineTotal NaN.
  Evidence: `src/storage.js:13-20`, `ui/checkout.js:10-16`, `src/cart.js:18`
  Do: In loadLines return [] unless Array.isArray(parsed), and filter to entries that are objects with a string sku and integer qty. Move the destructuring inside the try in ui/checkout.js and use Object.hasOwn(cart.catalog, sku) in addItem. Done when localStorage values '{}', '[null]' and a constructor sku all load an empty or valid cart.

### api.js - sendOrder `src.api`
`src/api.js`

- **f-0019** · could · score 3 · confidence 0.45 · effort xs · error-handling — A successful order response with an unparseable body is reported as a failed order
  sendOrder returns res.json() after the ok check. If the server answers 2xx with an empty or non-JSON body (e.g. 201/204), the parse throws, the catch in the UI shows 'We couldn't place your order', and the user retries an order that was already created. Hypothesis from the code only: no server in this repo, so the response contract is unverified. There is also no timeout, so a hung request leaves the pending state indefinitely.
  Evidence: `src/api.js:8-9`, `ui/checkout.js:74-76`
  Do: Return res.status === 204 ? null : await res.json().catch(() => null) and add an AbortController timeout. Done when a 204 response counts as success.

### catalog.js - products `src.catalog`
`src/catalog.js`

- **f-0021** · note · score 4 · confidence 0.90 · effort xs · spec-conformance — Catalogue stores prices as integer cents with stock levels; nothing wrong found
  All five prices are integers (849, 399, 1199, 1450, 275) and every stock value is a positive integer, in line with SPEC.md item 2. Checked each entry.
  Evidence: `src/catalog.js:3-9`
  Do: None.

### format.js - display `src.format`
`src/format.js`

- **f-0022** · note · score 4 · confidence 0.85 · effort xs · maintainability — formatCents is correct for integer cents; pluralize is unused
  formatCents splits with Math.floor and padStart, and handles negatives, so 5 gives $0.05 and 399 gives $3.99. It does not guard non-integers, which the callers never pass once the cart bugs are fixed. pluralize has no callers anywhere in src/ or ui/.
  Evidence: `src/format.js:4-8`, `src/format.js:10-12`
  Do: Delete pluralize or use it in the summary line.

### inventory.js - stock `src.inventory`
`src/inventory.js`

- **f-0020** · note · score 3 · confidence 0.80 · effort xs · maintainability — checkStock checks only the amount it is handed; no defect of its own
  checkStock(product, qty) throws when qty > stock, which is correct for the resulting line quantity. It is addItem that passes only the increment, so the stock bug lives in src/cart.js:20-23 and is recorded there. restock validates its argument and is not called anywhere (dead but harmless).
  Evidence: `src/inventory.js:4-8`, `src/inventory.js:10-16`, `src/cart.js:20`
  Do: Document that qty is the resulting line quantity, or rename the parameter to resultingQty.

### basket.svg - header icon `ui.icon`
`ui/icons/basket.svg`

- **f-0023** · note · score 4 · confidence 0.85 · effort xs · accessibility — Decorative basket icon is correctly hidden from assistive tech
  The <img> in the header uses alt="" next to the visible 'Your basket' text, so it adds no noise. The SVG has a viewBox and uses currentColor. Checked ui/checkout.html:12 and the file.
  Evidence: `ui/icons/basket.svg:2`, `ui/checkout.html:12`
  Do: None.

## Retracted

Nothing was retracted.

## Deliberation

### Pass 1

- **skeptic** (confidence 0.85) — Re-ran the cart and totals claims in node: zero-quantity line accepted, 5 plus 5 coffee gives 10 against stock 8, removeOne leaves lineTotal stale, lowercase and padded codes get no discount, a $51.87 basket with SAVE10 ships free, tax floors and includes shipping, and saved carts of {} or [null] throw at load. All hold. Trim two things: the email finding implies a contrast problem that I did not measure, and the focus-loss finding has one filler sentence. The api.js finding is a hypothesis and stays at low confidence.
- **builder** (confidence 0.80) — Each must finding has a file:line anchor and a concrete change. Edits needed: drop the unmeasured contrast remark from the email finding, drop the filler sentence from the focus finding. The half-up tax formula (discounted * 8 + 50) / 100 gives 32 for 399 and 5 for 62, which matches the spec.
- **dreamer** (confidence 0.70) — Read as a set, the pricing defects share two causes: cart.js validates the increment rather than the resulting line and stores a derived lineTotal, and totals.js feeds the wrong intermediate value into each rule. The ui files miss SPEC item 8 across label, button, focus and errors. rg --files src ui returns exactly the 12 inventoried files, so no file is missing from the inventory.
- **empath** (confidence 0.80) — Reach, stakes and recoverability: pricing errors touch every order and cost money, so must holds. Keyboard users cannot place any order, so must holds. The corrupt-storage crash needs bad stored data, so should is right. Empty-cart orders and double submits hit real shoppers on slow connections, so should. Discount feedback and the weak email check are polish, so could.

Resolution: 2 edit (plus 23 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.90) — Re-opened each cited line range. Anchors all resolve. Two factual errors found in my own detail text. f-0002: the example of adding 60 then 60 oats cannot happen, because the first add of 60 already fails the stock check (stock 40); and with the current catalog (max stock 40) the 99 cap cannot be reached by merging, only after a restock. f-0001: removeOne on a qty 0 line makes qty -1 and leaves lineTotal at 0, so the subtotal is not negative today; the real symptom is a line that shows x -1 and never gets removed. Neither changes severity: the stock overrun (coffee 5 plus 5 against stock 8) and the zero-quantity line are both reproduced. No finding is retracted.
- **builder** (confidence 0.85) — Correct both details with the exact sequences: for f-0002 use oats 30 then 30 (each within stock 40, total 60 over stock) and say the 99 cap needs larger stock; for f-0001 describe the qty -1 line. Recommendations already name the file, line and replacement expression, so they stay.
- **dreamer** (confidence 0.70) — Looked again for ground nobody covered. The only call sites of addItem are the saved-cart reload and tests I cannot see, so there is no add-to-basket control in ui/ at all; that is a scope matter for the shop page, not a defect in these files. rg for pluralize, restock and isValidQuantity shows no hidden callers. No new finding.
- **empath** (confidence 0.85) — Re-ranked after the corrections. The stock and quantity defects keep must: reach is every order that merges a line, stakes are overselling stock, recoverability is a manual refund. The zero-quantity finding keeps must because it breaks SPEC item 1 directly. No score or severity moves.

Resolution: 2 edit.

### Pass 3

- **skeptic** (confidence 0.92) — Tested the tax finding's float claim over every integer cent value from 0 to 2,000,000: Math.floor(d * 0.08) equals Math.floor(d * 8 / 100) every time, so the float multiply is not a defect. Also, 8 percent of an integer cent value never lands on an exact half cent (d * 8 mod 100 is never 50), so a half-up versus half-down tie cannot occur. The defect that stands is that Math.floor truncates instead of rounding to the nearest cent: 399 cents gives 31 instead of 32. Retract the float and tie-break wording; keep the finding. Other claims were all run or read directly: the localStorage crashes, the stale lineTotal, the code matching and the shipping threshold were executed.
- **builder** (confidence 0.85) — Rewrite the tax finding title and detail around truncation only, keep the integer formula in the recommendation (it is exact and avoids the float question), and point the anchor at totals.js:19 only since line 7 is not the defect.
- **dreamer** (confidence 0.75) — Checked once more for missing ground: the 12 inventoried files are all graded, no file under src or ui is outside the inventory, and the SPEC items 1 to 8 each map to at least one open must finding (1: f-0001/2, 2: no defect, 3: f-0004, 4: f-0005, 5: f-0006/7, 6: f-0002, 7: f-0003, 8: f-0009 to f-0012). Nothing to add.
- **empath** (confidence 0.80) — Tax truncation loses at most one cent per order, but it contradicts SPEC item 5 on every taxed order and combines with the shipping-in-base defect, so must still holds on reach; stakes are low per order. Keep must because the requirement is explicit; no other grade moves.

Resolution: 1 edit.

## Ledger

28 deltas across 3 passes: 23 add, 5 edit.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 23 add, 2 edit | builder |
| 2 | 2 edit | builder |
| 3 | 1 edit | builder |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
