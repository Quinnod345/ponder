# Ponder — Pantry checkout vs SPEC.md

`pantry-checkout-vs-spec-md-2026-12-11` · lens **checkout** · status **converged** · 5 passes of a 5-pass budget · generated 2026-12-11T18:55:16.389Z

| | |
|---|---|
| Subject | Pantry checkout vs SPEC.md |
| Lens | checkout — unit = file, 9 dimensions |
| Project | `$WS` |
| Passes | 5 run · min 2 · max 5 |
| Coverage | 1.00 — 12 of 12 files graded |
| Findings | 24 total · 24 open · 0 resolved · 0 deferred · 0 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.09 | 0.22 | 0.00 | 0.03 | 0 | 0.00 | 4 | continue (default) | continue |
| 3 | 1.00 | 0.04 | 0.29 | 0.00 | 0.21 | 0 | 0.00 | 4 | continue (default) | continue |
| 4 | 1.00 | 0.00 | 0.00 | 0.00 | 0.03 | 1 | 0.00 | 4 | continue (default) | continue |
| 5 | 1.00 | 0.00 | 0.00 | 0.00 | 0.02 | 2 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

None. Every decision followed the engine's advice.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.50 | — | — | Pass 1 seeds the file inventory. I expect the totals, cart and discount logic to carry several SPEC violations, and the checkout form to fail clause 8 on labels, focus and error text. |
| 2 | 0.25 | 0.22 | 0.03 | Pass 2 re-reads ui/ against the real markup and hunts for what pass 1 missed in ui/styles.css and checkout.js. Expect a few adds, one or two edits and a handful of re-rankings. |
| 3 | 0.08 | 0.29 | 0.21 | Pass 3 is a hard re-read of every unit against the code. I expect at most one edit or re-rank and no new ground; if I find another wrong sentence in my own prose I was too confident. |
| 4 | 0.03 | 0.00 | 0.03 | Pass 4 re-reads the ui/ findings once more against the markup and CSS. I expect no new ground and no re-ranking; if something moves I have been over-confident on ui/. |
| 5 | 0.02 | 0.00 | 0.02 | Pass 5 is a second quiet pass. I will check the SPEC clauses one by one against the finding set and expect every clause to be covered with nothing new. |

## Coverage

12 files enumerated, 12 graded.

## Findings

### ui/styles.css - page styling `file.ui.css`
`ui/styles.css`

- **f-0014** · must · score 1 · confidence 0.97 · effort xs · keyboard-focus — Global `*:focus { outline: none }` removes the keyboard focus indicator
  Lines 44-46 strip the outline from every element. The only replacement is `input:focus { border-color: var(--accent) }` on lines 48-50, which changes a 1px border from #767676 to #1a6b3c and is a weak cue against a white page. The Remove one buttons that checkout.js renders get no focus indicator at all, and neither would the Place order control once it becomes a real button. This fails SPEC.md clause 8 and leaves keyboard users unable to see where they are.
  Evidence: `ui/styles.css:44-46`, `ui/styles.css:48-50`, `ui/checkout.js:28-30`
  Do: Delete the `*:focus` rule and add `:focus-visible { outline: 3px solid var(--accent); outline-offset: 2px; }`; keep the input border change only as an addition.

### ui/checkout.html - page markup and form `file.ui.html`
`ui/checkout.html`

- **f-0013** · must · score 1 · confidence 0.98 · effort xs · keyboard-focus — Place order is a styled div: not focusable, no button role, cannot be used from the keyboard
  Line 38 is <div class="place-order">Place order</div>. A div is not in the tab order, has no role, and does not respond to Enter or Space. ui/checkout.js:80 attaches a click listener to it, so only a pointer can submit the order. The form also has no submit button, so pressing Enter inside a field does nothing. A keyboard-only or screen reader user can fill in every field and then has no way to place the order, which breaks SPEC.md clause 8.
  Evidence: `ui/checkout.html:38`, `ui/checkout.js:80`, `ui/styles.css:52-60`
  Do: Replace the div with <button type="submit" class="place-order">, listen for the form's submit event with preventDefault instead of a click on the div, and keep the .place-order styles.

- **f-0012** · must · score 1 · confidence 0.97 · effort xs · accessibility — Email field has no visible label, only a placeholder
  The name field (line 30) and discount code field (line 35) each have a <label for>. The email input on line 33 has none: its only text is placeholder="Email address". The placeholder vanishes as soon as the user types, so anyone checking what they entered has no label, and it fails SPEC.md clause 8 outright. Placeholder text is also not a reliable accessible name across screen readers. Each label is display:block (styles.css:27-32) and inputs are inline, so a label is what starts each field on its own row. The email input has no label, so it follows the name input directly and should sit on the same row at desktop widths. This layout point is read from the CSS and not from a rendered page.
  Evidence: `ui/checkout.html:30-31`, `ui/checkout.html:33`, `ui/checkout.html:35-36`
  Do: Add <label for="email">Email address</label> above the input on line 33, matching the other two fields, and drop the placeholder or turn it into an example such as <email>. Done looks like: three stacked fields, each with a visible label.
  _Revised: p2 edit detail, p2 edit recommendation_

### ui/checkout.js - page behaviour `file.ui.js`
`ui/checkout.js`

- **f-0015** · must · score 1 · confidence 0.97 · effort s · error-states — Validation errors are a red border only: no text, no aria-invalid, nothing announced
  showError (lines 47-49) only adds the class `invalid`, and styles.css:40-42 turns that into a border colour change. There is no error message element next to the field, no aria-invalid, no aria-describedby, and focus is not moved to the first bad field. A screen reader user hears nothing when Place order fails validation, and a colour-blind user sees one border shade change. The same function covers a blank name, a blank email and an email without '@', so the user is also never told which rule failed. This fails SPEC.md clause 8 on both text and announcement.
  Evidence: `ui/checkout.js:47-52`, `ui/checkout.js:58-65`, `ui/styles.css:40-42`, `ui/checkout.html:30-33`
  Do: For each failing field add a <p id="<field>-error"> next to it with a specific message ('Enter your full name', 'Enter an email address like <email>'), set aria-invalid="true" and aria-describedby on the input, and focus the first invalid field. Put the messages in a role="alert" region or rely on focus plus aria-describedby so they are announced.

- **f-0017** · should · score 2 · confidence 0.90 · effort s · empty-states — Empty basket has no empty state and can still be ordered
  When cart.lines is empty, render() leaves <ul id="lines"> blank and the totals read $0.00 (lines 23-44 and totals.js:15). Nothing tells the user the basket is empty or why, which is what happens after Remove one on the last item or when saved lines are all rejected at lines 10-16. submitOrder does not check cart.lines.length, so with valid name and email it posts an order with `lines: []`.
  Evidence: `ui/checkout.js:21-45`, `ui/checkout.js:55-76`, `ui/checkout.html:19`, `src/totals.js:15`
  Do: Render 'Your basket is empty' with a link back to the shop when cart.lines is empty, hide or disable Place order, and refuse to submit when there are no lines.
  _Revised: p2 change score_

- **f-0019** · should · score 2 · confidence 0.90 · effort s · keyboard-focus — Remove one rebuilds the list, dropping keyboard focus, and nothing announces the change
  The click handler calls render() (line 34), which uses list.replaceChildren (line 23) to build all new <li> and <button> elements. The button the keyboard user just activated is removed from the document, so focus falls back to <body> and they have to Tab from the top of the page again. The new quantity, price and totals are in plain elements with no live region, so a screen reader user hears nothing after pressing the button.
  Evidence: `ui/checkout.js:23-39`, `ui/checkout.js:31-35`, `ui/checkout.html:20-25`
  Do: After render, move focus to the same sku's Remove one button, or to the list heading if the line is gone, and put the totals in an aria-live="polite" region or write 'Removed one Wildflower honey, 2 left' into the existing role="status" paragraph.

- **f-0016** · should · score 2 · confidence 0.85 · effort s · loading-states — No in-flight state, and a successful order leaves the cart and button live so it can be sent twice
  submitOrder awaits sendOrder (lines 66-72) with no pending state: the control is not disabled and nothing says 'Placing order...', so a double click posts two orders. After success it only sets the status text (line 73). It does not clear the cart, remove the saved cart in localStorage, or disable the button, so a second click re-sends the same order and a reload restores the same basket. The status text is also never cleared, so after a failed attempt a later validation failure still shows 'We couldn't place your order' beside the errors.
  Evidence: `ui/checkout.js:55-77`, `ui/checkout.js:73-75`, `ui/checkout.js:80`
  Do: Disable the button and set the status to 'Placing your order...' while the request is pending; on success empty cart.lines, save the empty cart, re-render and keep the button disabled; reset the status text at the start of submitOrder.

- **f-0018** · should · score 2 · confidence 0.85 · effort s · copy-tone — Discount code gives no feedback: no discount line, no 'applied' or 'not recognised' message
  The code input re-renders totals on every keystroke (line 79) but the totals list only shows the already-discounted subtotal under the label 'Subtotal after discount' (checkout.html:21). The user cannot see what was taken off, cannot see that FREESHIP did anything beyond a lower shipping figure, and an unrecognised or mistyped code is silently ignored. Combined with the exact-match lookup in discount.js:9, a customer who types 'save10' sees no change and no explanation. The label also reads 'after discount' when no code is entered.
  Evidence: `ui/checkout.js:40-41`, `ui/checkout.js:79`, `ui/checkout.html:21`, `ui/checkout.html:35-36`, `src/discount.js:7-10`
  Do: Add a Subtotal row and a Discount row, and an aria-live message beside the code field: 'SAVE10 applied: 10% off' or 'We don't recognise that code'. Show nothing for an empty field.

- **f-0022** · could · score 2 · confidence 0.75 · effort s · error-states — Saved basket lines that fail validation are dropped silently
  On load, each saved line is replayed through addItem inside a try/catch whose handler is empty (lines 11-15). A line whose product is gone, whose quantity is now above stock, or whose quantity is invalid is simply left out, and render() shows a smaller basket with no explanation. A customer who saved 10 coffees when 8 are in stock returns to a basket with no coffee at all instead of 8 and a note. SPEC.md clause 6 is respected, but the customer is not told that anything changed.
  Evidence: `ui/checkout.js:10-16`, `src/inventory.js:4-8`
  Do: Collect the rejected lines and show them in the status region ('Coffee is no longer available in that quantity: only 8 left'); optionally clamp the quantity to stock and tell the user.

- **f-0020** · could · score 3 · confidence 0.80 · effort xs · error-states — Email validation accepts '@' and 'a@' as valid
  The check is `value.includes('@')`. Strings such as '@' or 'name@' pass, so the order is posted with an unusable address. SPEC.md does not define an email rule, so this is a quality gap and not a spec breach.
  Evidence: `ui/checkout.js:58-64`
  Do: Require at least one character on each side of the '@' and a dot in the domain part, e.g. /^[^\s@]+@[^\s@]+\.[^\s@]+$/.

### src/cart.js `u2`
`src/cart.js`

- **f-0003** · must · score 1 · confidence 0.97 · effort xs · spec-conformance — removeOne lowers qty but leaves lineTotal stale, so prices and totals do not follow
  SPEC.md clause 7: Remove one lowers the quantity by one and the prices and totals follow. removeOne does `line.qty -= 1` and never recomputes `line.lineTotal`. subtotal() sums lineTotal (cart.js:40), so after removing one of three honeys the row shows '× 2' with the price for three, and the subtotal, shipping, tax and total are all unchanged. Only removing the last unit changes anything, because the line is filtered out. lineTotal is stored derived data, which is why it can drift.
  Evidence: `src/cart.js:31-37`, `src/cart.js:39-41`, `ui/checkout.js:27`, `node run: add 3 honey, removeOne gives qty 2 with lineTotal 2547 (still the price of 3), subtotal 2547`
  Do: Recompute `line.lineTotal = line.qty * cart.catalog[sku].priceCents` in removeOne, or stop storing lineTotal and compute it inside subtotal().
  _Revised: p3 edit evidence_

- **f-0001** · must · score 1 · confidence 0.95 · effort xs · spec-conformance — Quantity validation accepts 0, so a zero-quantity line can be created
  SPEC.md clause 1 says quantity is a whole number from 1 to 99. isValidQuantity uses `qty >= 0`, so addItem(cart, sku, 0) passes validation, passes checkStock, and pushes a line with qty 0 and lineTotal 0. That line shows in the summary as '× 0'. If the user then presses Remove one, removeOne drops qty to -1 and the `=== 0` test never fires, so the line stays with a negative quantity. The same path is open through saved carts: a stored {sku, qty: 0} is replayed by ui/checkout.js:12 and is accepted.
  Evidence: `src/cart.js:12-14`, `src/cart.js:17`, `src/cart.js:26`, `src/cart.js:34-35`, `node run: addItem(cart,'honey-340',0) gives [{sku:'honey-340',qty:0,lineTotal:0}]; removeOne then gives qty -1`
  Do: Change the lower bound in isValidQuantity to `qty >= 1`. In removeOne use `if (line.qty <= 0)` when dropping a line.
  _Revised: p3 edit evidence_

- **f-0002** · must · score 1 · confidence 0.95 · effort xs · spec-conformance — Stock limit is checked against the added quantity only, not the quantity already in the line
  SPEC.md clause 6: a cart line never holds more than the quantity in stock, however the items were added. addItem calls checkStock(product, qty) with only the incoming qty, then does `line.qty += qty` on an existing line. Honey has stock 12: addItem(cart,'honey-340',8) twice passes both checks and leaves a line of 16. The merged quantity can also pass 99, which breaks clause 1. Replaying a saved cart with the same sku twice goes through the same path (ui/checkout.js:10-12), so a stored cart can restore an over-stock line.
  Evidence: `src/cart.js:20-23`, `src/inventory.js:4-8`, `ui/checkout.js:10-12`, `node run: honey-340 stock 12, addItem 8 then addItem 8 gives a line with qty 16`
  Do: Compute `const next = (line?.qty ?? 0) + qty` and call isValidQuantity(next) and checkStock(product, next) before mutating the cart.
  _Revised: p3 edit evidence_

- **f-0024** · could · score 2 · confidence 0.85 · effort xs · crash-safety — Prototype property names pass the unknown-product check and create a NaN line
  addItem looks the product up with cart.catalog[sku] and rejects it only when the result is null or undefined. A sku such as 'constructor' or 'toString' finds a function on Object.prototype, so the product exists, product.priceCents is undefined, checkStock compares qty > undefined which is false, and the line is created with a lineTotal that is NaN. In node, addItem(cart,'constructor',1) gives subtotal null, discounted null, tax null and total null in orderTotals, and formatCents(NaN) prints '$NaN.NaN'. The only way in is a saved cart in localStorage under pantry.cart.v1, since the page has no add control, so this is an edge case behind the same trust gap as the loadLines finding.
  Evidence: `src/cart.js:18-19`, `src/cart.js:26`, `src/storage.js:13-20`, `node run: addItem(createCart(CATALOG),'constructor',1) gives lineTotal null and totals all null`
  Do: Look the product up with Object.hasOwn(cart.catalog, sku) in addItem, and build CATALOG with Object.freeze or a Map.

### src/discount.js `u4`
`src/discount.js`

- **f-0006** · must · score 1 · confidence 0.95 · effort xs · spec-conformance — Discount codes are matched exactly: case and surrounding spaces are not ignored
  SPEC.md clause 3: codes are matched case-insensitively, ignoring spaces before and after. lookupCode does `CODES[input]` on the raw string, and ui/checkout.js:40 passes form.elements.code.value untouched. 'save10', 'Save10' and ' SAVE10 ' all return null, so the customer gets no discount and no message (see the checkout.js findings). The raw value is also what gets posted at checkout.js:70.
  Evidence: `src/discount.js:7-10`, `ui/checkout.js:40`, `ui/checkout.js:70`, `node run: basket of 4272 cents gives discounted 3845 for 'SAVE10' and 4272 for 'save10' and for ' SAVE10 '`
  Do: Normalise in lookupCode: `const key = String(input ?? '').trim().toUpperCase(); return Object.hasOwn(CODES, key) ? CODES[key] : null;`. Send the same normalised code from checkout.js.
  _Revised: p3 edit evidence_

### src/totals.js `u8`
`src/totals.js`

- **f-0004** · must · score 1 · confidence 0.95 · effort xs · spec-conformance — Free shipping tests the undiscounted subtotal, not the discounted one
  SPEC.md clause 4: shipping is free when the discounted subtotal is $50.00 or more. orderTotals computes `discounted` on line 17 but passes `raw` to shippingFor on line 18. A $54.00 basket with SAVE10 has a discounted subtotal of $48.60 and should pay $5.99 shipping; the code charges nothing. The shipping row and the total are both too low for every basket between $50.00 and $55.55 raw when SAVE10 is applied.
  Evidence: `src/totals.js:9-12`, `src/totals.js:17-18`, `node run: 3 olive oil + 1 honey with SAVE10 gives subtotal 5199, discounted 4679, shipping 0 (spec says 599)`
  Do: Call `shippingFor(discounted, code)` on line 18.
  _Revised: p3 edit evidence_

- **f-0005** · must · score 1 · confidence 0.95 · effort xs · spec-conformance — Tax is taxed on shipping and floored instead of rounded half-up
  SPEC.md clause 5: tax is 8% of the discounted subtotal, rounded half-up to the cent, and shipping is not taxed. Line 19 computes `(discounted + shipping) * TAX_RATE`, so shipping is taxed: $5.99 of shipping adds 47 cents of tax that should not be there. It then uses Math.floor, so any fraction of a cent above one half rounds the wrong way: a discounted subtotal of 849 cents gives 67.92 cents of tax, which floors to 67 where half-up gives 68. Both errors move the tax row and the total on nearly every order.
  Evidence: `src/totals.js:7`, `src/totals.js:19`, `node run: 1 honey (849 cents), no code gives shipping 599, tax 115; spec gives tax 68 (8% of 849 = 67.92, half-up)`
  Do: Use integer maths on the discounted subtotal only: `const tax = Math.floor((discounted * 8 + 50) / 100)`, then total = discounted + shipping + tax. Verify with discounted 849 (expect 68) and a $5.99 shipping charge (expect no change to tax).
  _Revised: p2 edit detail, p2 edit recommendation, p3 edit evidence_

- **f-0023** · should · score 2 · confidence 0.70 · effort m · spec-conformance — Through-line
  This checkout is not carelessly written; it is written to the happy path and then trusted. In the money path every defect is a place where a value from before a transformation is used after it: the raw subtotal is used for shipping after the discount was computed, a cached lineTotal is used after the quantity changed, the raw code string is used after it should have been normalised, and shipping is added into the tax base before tax is computed. In the form the same shape appears as hand-made substitutes at exactly the points where SPEC.md clause 8 needs the real thing: a div for the button, a border colour for an error, an outline reset for focus, a placeholder for a label. The fix is two decisions and not a list of twelve patches: derive money from one function of (lines, code) that is computed once and never cached, and use native controls and a visible error contract for the form.
  Evidence: `src/totals.js:14-21`, `src/cart.js:31-41`, `src/discount.js:7-10`, `ui/checkout.html:33`, `ui/checkout.html:38`, `ui/styles.css:44-46`
  Do: Make subtotal() derive from qty * price rather than stored lineTotal, compute tax and shipping from the discounted subtotal in one place in totals.js, and rebuild the form from native label, input and button elements with an error message element per field.

### src/storage.js `u7`
`src/storage.js`

- **f-0007** · should · score 2 · confidence 0.85 · effort xs · crash-safety — loadLines returns whatever JSON is stored, and a malformed value crashes the whole page script
  loadLines only guards JSON.parse. A stored value of {} or 5 is returned as is, and ui/checkout.js:10 then runs `for (const { sku, qty } of loadLines())` outside any try block, which throws 'not iterable' at module top level. A stored array holding null does the same through the destructuring. When that happens the module stops before render() runs, so the page shows no summary, no totals and no working button. Nothing writes bad data in normal use, so this needs old, hand-edited or foreign data under the same key, which is why it is should rather than must.
  Evidence: `src/storage.js:13-20`, `ui/checkout.js:10-16`
  Do: In loadLines return [] unless Array.isArray(parsed), and filter to entries that are objects with a string sku and an integer qty.

### ui/icons/basket.svg - header icon `file.ui.icon`
`ui/icons/basket.svg`

- **f-0021** · note · score 3 · confidence 0.90 · effort xs · accessibility — Basket icon is decorative and is correctly hidden from screen readers
  checkout.html:12 uses alt="" on the icon, with the visible text 'Your basket' beside it, so it adds no noise to the reading order. The SVG uses currentColor so it follows the text colour. Nothing here breaks SPEC.md.
  Evidence: `ui/checkout.html:12`, `ui/icons/basket.svg:2`
  Do: No change.

### src/api.js `u1`
`src/api.js`

- **f-0008** · note · score 3 · confidence 0.50 · effort xs · error-states — Order request is well formed; one caveat on the success path
  sendOrder posts JSON, checks res.ok and throws a status-bearing Error, which ui/checkout.js turns into a message. That is competent and nothing in SPEC.md is broken here. The one thing to watch is `res.json()` on line 9: a success response with an empty body would throw and the UI would report a failed order that the server accepted. That depends on a server this folder does not contain, so it is a caveat and not a defect.
  Evidence: `src/api.js:2-10`
  Do: No change needed unless the endpoint can return an empty 2xx body; if it can, resolve with null instead of calling res.json().

### src/catalog.js `u3`
`src/catalog.js`

- **f-0009** · note · score 3 · confidence 0.90 · effort xs · spec-conformance — Catalogue stores integer cents as SPEC.md and README require
  Every priceCents is an integer and stock is a whole number, which matches SPEC.md clause 2 and the README. Nothing here breaks the spec. The bugs in the pricing path sit in cart.js, discount.js and totals.js, which read these values.
  Evidence: `src/catalog.js:3-9`
  Do: No change.

### src/format.js `u5`
`src/format.js`

- **f-0010** · note · score 3 · confidence 0.90 · effort xs · spec-conformance — formatCents is correct for integer cents; pluralize is unused
  formatCents splits integer cents into dollars and a zero-padded two digit cents part and handles negatives. It matches the README's rule that only this file turns cents into display strings. pluralize is not imported anywhere in src/ or ui/.
  Evidence: `src/format.js:4-8`, `src/format.js:10-12`
  Do: No change needed; delete pluralize if nothing is going to use it.

### src/inventory.js `u6`
`src/inventory.js`

- **f-0011** · note · score 3 · confidence 0.85 · effort xs · spec-conformance — checkStock is sound but is only as good as the quantity its caller passes
  checkStock rejects any quantity above stock and its message names the product and the remaining stock, which is useful. It does not look at what is already in the cart, so the clause 6 violation lives in the call at cart.js:20 and is filed against cart.js. restock is not used anywhere.
  Evidence: `src/inventory.js:4-8`
  Do: No change here; fix the call site in cart.js.

## Retracted

Nothing was retracted.

## Deliberation

### Pass 1

- **skeptic** (confidence 0.80) — Re-opened the evidence for the eleven src findings. cart.js:13 does say qty >= 0, cart.js:20-23 checks only the incoming qty, cart.js:34-36 never touches lineTotal, totals.js:18 passes raw, totals.js:19 floors a base that includes shipping, and discount.js:9 indexes CODES with the raw string. All hold. The api.js note carries a caveat about a server this folder does not hold, so it stays a 0.5-confidence note and is not promoted. Nothing to retract in pass 1.
- **builder** (confidence 0.70) — Every src recommendation names a line and a concrete replacement expression, so no edits are owed yet. The ui findings added this pass do the same. Pass 2 should re-read the ui recommendations against the real markup, in particular whether the error-message wording is specific enough to ship.
- **dreamer** (confidence 0.75) — The scan seeded only src/, so ui/ was missing from the inventory. SPEC.md clause 8 is entirely about ui, so a sweep with coverage 1.0 over src alone would have missed every accessibility defect. Added the four ui files and graded them. The pattern across the page is that the author used the right controls where the browser gave them for free (labels on two fields, button elements for Remove one) and fell back to hand-made substitutes exactly where clause 8 bites: a div for the main action, a colour change for an error, and an outline reset for focus.
- **empath** (confidence 0.70) — Ranked by reach, stakes and recoverability. Totals, shipping and the stale line total reach every order and the customer pays the wrong amount, so they stay must. The div button and the missing focus ring lock out keyboard and screen reader users entirely at the last step, which is must. The saved-cart crash needs corrupted storage, so should is right. The empty-basket order and the missing in-flight state cost real money or a duplicate delivery, so should is right.

Resolution: 10 add, 4 unit-add (plus 11 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.85) — Re-ran the numbers behind the tax finding instead of trusting my own pass-1 prose. In node, c*0.08 floors identically to integer maths for every c below 100000, so the float-rounding sentence in f-0005 is unsupported, and an exact half-cent tie cannot happen at 8% (8c = 50 mod 100 has no integer solution), so the 12.5-cent example was impossible. The finding itself survives, because shipping is taxed (599 gives 47 cents) and fractions above one half floor down (849 gives 67.92 and floors to 67). I did not retract any finding: I re-opened the evidence lines of every must and each still shows the bug. Also confirmed with grep that pluralize and restock have no callers.
- **builder** (confidence 0.75) — f-0005 needs its detail rewritten because two sentences in it were wrong. f-0012 should say what the missing label does to layout: inputs are inline and labels are block, so the email box lands on the same row as the name box. Every other recommendation already names a line and a replacement expression.
- **dreamer** (confidence 0.75) — Read the set as a whole. In src/ every must is a value used after the thing that should have changed it: raw subtotal after the discount, lineTotal after the quantity change, raw code before normalising, shipping inside the tax base. In ui/ every must is a hand-made substitute where a native control exists: div for button, border colour for an error, outline reset for focus, placeholder for label. Filed that as the through-line. Also found a state no pass graded: saved basket lines that fail validation vanish without a word.
- **empath** (confidence 0.70) — Re-ranked by reach times stakes times recoverability. The empty-basket finding was scored 1, which in this scale means blocked or misled. The user sees a blank list and $0.00, which is a hole and not a block, and an empty order wastes a request but loses no money, so 2. Everything that moves the customer's price or locks out a keyboard user stays must.

Resolution: 2 add, 2 edit, 1 change.

### Pass 3

- **skeptic** (confidence 0.85) — Ran the src claims instead of re-reading them: qty 0 creates a line and removeOne takes it to -1, 8+8 honey gives 16 against stock 12, removeOne leaves lineTotal at 2547, 3 olive oil plus 1 honey with SAVE10 ships free at discounted 4679, and 'save10' or ' SAVE10 ' gives no discount. All reproduce, so every src must survives. The ui claims cannot be run here (no DOM, no browser), so they stay at code-reading confidence; I re-read checkout.html:33 and :38, checkout.js:47-49 and :31-35 and styles.css:44-50 and all four hold as written. Nothing to retract.
- **builder** (confidence 0.75) — Pass 1 evidence for the first six musts was line ranges only. Added the measured node output as an evidence entry on each so a reviewer can check the bug without rereading the code. Recommendations already name the replacement expressions.
- **dreamer** (confidence 0.75) — Tried hostile saved-cart values while reproducing, and 'constructor' as a sku passes the unknown-product test because the lookup walks the prototype chain, giving a NaN line and '$NaN.NaN'. It sits behind the same trust gap as the loadLines finding: the page trusts whatever is in localStorage. The through-line from pass 2 still holds, so I am not restating it; the new finding is one more place a value is trusted after it should have been checked.
- **empath** (confidence 0.70) — Re-checked the ranking against reach, stakes and recoverability. The prototype-key finding needs tampered storage, so it is a could, not a should. Nothing else moves: pricing and keyboard lockout stay must, the empty basket and double submit stay should.

Resolution: 1 add, 6 edit.

### Pass 4

- **skeptic** (confidence 0.85) — Re-opened every ui evidence line. checkout.html:33 is an input with only a placeholder and no label; :38 is a div; checkout.js:47-49 only adds a class; styles.css:44-46 removes the outline on every element and :48-50 changes only the input border; checkout.js:23 and :34 rebuild the list on every removal; :66-76 has no pending state and no cart clearing; :10-16 swallows rejected lines; :60 tests for '@' only. All hold as written. The layout claim in the email finding is hedged as read from CSS, not rendered, and I left it that way. grep confirmed pluralize and restock have no callers, and I checked that the other files carry no defect I have not filed: api.js, catalog.js, format.js and inventory.js stay note-level.
- **builder** (confidence 0.80) — Re-read each ui recommendation for a file, a line and a checkable end state. Each one names the element or rule to change and what the result looks like (a labelled field, a button element with a submit handler, a :focus-visible rule, an error element per field). No edit is owed.
- **dreamer** (confidence 0.75) — Tried to find an unexamined state or file. The inventory covers all 12 files. The page states reachable from the code are populated basket, empty basket, restored-with-drops, validation failure, pending, success and failure, and each is either a finding or deliberately a note. There is no sixth state I could name. The pass-2 through-line still describes the set, so I am leaving it unchanged on purpose: values trusted after the thing that should change them in src, hand-made substitutes where a native control exists in ui.
- **empath** (confidence 0.75) — Re-ranked from the point of view of a keyboard-only customer arriving with a full basket, and of a customer who typed save10. The first cannot place the order at all, the second pays full price with no message. Both stay must. The in-flight and empty-basket findings stay should, the saved-line and prototype-key findings stay could. Nothing moves.

Resolution: no deltas.

### Pass 5

- **skeptic** (confidence 0.85) — Walked SPEC.md clause by clause against the set. Clause 1 is filed (zero accepted, merged quantity unchecked against 99). Clause 2 is clean: catalog.js holds integer cents, cart and totals add integers, and the only float is TAX_RATE, which I showed floors the same as integer maths below 100000 cents. Clause 3 is filed for case and spaces; one code per order holds because there is a single input. Clauses 4, 5, 6 and 7 are each filed with a node reproduction. Clause 8 is filed four times: label, error text, keyboard, focus. No finding is duplicated, and none rests on an adjective.
- **builder** (confidence 0.80) — Nothing to sharpen. Every must carries a line anchor, a measured value or a node reproduction, and a recommendation that names the replacement. The ui recommendations carry an end state a reviewer can check.
- **dreamer** (confidence 0.75) — No clause of SPEC.md and no file is without a finding, and every reachable page state has been graded or knowingly left as a note. I looked for a new angle on the money path and the form and each candidate I could name already sits inside an existing finding. The through-line is unchanged, and unchanged because it is still true of the final set.
- **empath** (confidence 0.75) — Final ranking holds. Must: the five pricing and cart defects that change what the customer pays, the discount-code match, and the four clause-8 defects that lock a keyboard or screen reader customer out. Should: saved-cart crash, double submit, empty basket, missing discount feedback, focus loss on removal. Could: email format, dropped saved lines, prototype keys. Nothing moves.

Resolution: no deltas.

## Ledger

37 deltas across 5 passes: 24 add, 8 edit, 1 change, 4 unit-add.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 21 add, 4 unit-add | dreamer |
| 2 | 2 add, 2 edit, 1 change | builder, dreamer, empath |
| 3 | 1 add, 6 edit | builder, dreamer |
| 4 | no deltas | — |
| 5 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
