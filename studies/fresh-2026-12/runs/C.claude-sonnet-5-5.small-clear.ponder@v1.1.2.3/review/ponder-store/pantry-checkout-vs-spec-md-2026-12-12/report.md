# Ponder — pantry checkout vs SPEC.md

`pantry-checkout-vs-spec-md-2026-12-12` · lens **checkout** · status **converged** · 3 passes of a 6-pass budget · generated 2026-12-12T01:34:59.841Z

| | |
|---|---|
| Subject | pantry checkout vs SPEC.md |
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
| 2 | 1.00 | 0.04 | 0.09 | 0.00 | 0.06 | 0 | 0.00 | 4 | continue (default) | continue |
| 3 | 1.00 | 0.00 | 0.00 | 0.00 | 0.03 | 1 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

None. Every decision followed the engine's advice.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.30 | — | — | Pass 1 will find the cart/totals/discount spec violations and the checkout form a11y gaps; it may under-weight load-time crashes from malformed storage and focus loss on re-render. |
| 2 | 0.15 | 0.09 | 0.06 | Pass 2 re-reads every file; expect one edit retracting an unsupported float-rounding claim, one new UX finding about silently dropped saved lines, and few re-grades. |
| 3 | 0.03 | 0.00 | 0.03 | Pass 3 re-verifies every cited line number against the files; expecting no new ground and no changes. |

## Coverage

12 files enumerated, 12 graded.

## Findings

### Cart lines, add/remove, subtotal `src.cart`
`src/cart.js`

- **f-0001** · must · score 1 · confidence 0.99 · effort xs · boundary-conditions — Quantity 0 is accepted as valid
  isValidQuantity uses `qty >= 0`, so addItem(cart, sku, 0) passes validation and checkStock and pushes a line with qty 0 and lineTotal 0 (verified by running it: {"sku":"oats-1kg","qty":0,"lineTotal":0}). SPEC item 1 requires a whole-number quantity from 1 to 99. The zero line renders as 'Rolled oats × 0 — $0.00' and is sent to the order API.
  Evidence: `src/cart.js:12-14`, `src/cart.js:17`, `src/cart.js:26`, `SPEC.md:4`
  Do: Change the lower bound in isValidQuantity to `qty >= 1`. Done when addItem(cart, sku, 0) throws RangeError and no line with qty 0 can exist.
  _Revised: p1 edit detail, p1 change confidence_

- **f-0002** · must · score 1 · confidence 0.99 · effort s · spec-conformance — Quantity and stock limits are checked on the increment, not on the resulting line quantity
  addItem validates `qty` (the amount being added) and calls checkStock(product, qty) before merging into an existing line, then does `line.qty += qty`. Verified: addItem(coffee-250, 8) twice (stock 8) succeeds and leaves qty 16. The same gap breaks the 99 cap: 99 then 1 gives 100. This breaks SPEC item 6 ('never holds more than the quantity in stock, however the items were added') and item 1 (1 to 99). checkout.js re-adds saved lines through the same path at load, so duplicate saved skus also exceed stock.
  Evidence: `src/cart.js:16-29`, `src/cart.js:20-23`, `ui/checkout.js:10-16`, `SPEC.md:9`
  Do: Compute `const next = (line?.qty ?? 0) + qty` first, then validate next with isValidQuantity and checkStock(product, next) before mutating. Done when adding 8 + 8 coffee, or 99 + 1 of any item, throws and leaves the cart unchanged.
  _Revised: p1 edit detail, p1 change confidence_

- **f-0003** · must · score 1 · confidence 0.99 · effort xs · state-consistency — removeOne does not update lineTotal, so prices and totals do not follow
  removeOne decrements line.qty but never recomputes line.lineTotal, which addItem set as qty * priceCents. subtotal() sums lineTotal and the UI renders line.lineTotal. Verified: 3 lentils (825), remove one gives qty 2 with lineTotal still 825 and subtotal 825, where 550 is expected. SPEC item 7 says the prices and totals follow.
  Evidence: `src/cart.js:31-37`, `src/cart.js:24`, `src/cart.js:39-41`, `ui/checkout.js:27`, `SPEC.md:10`
  Do: After `line.qty -= 1` set `line.lineTotal = line.qty * cart.catalog[sku].priceCents` (or drop the stored lineTotal and derive it in subtotal and render). Done when removing one of a 3-quantity line drops the line price and total by one unit price.
  _Revised: p1 edit detail, p1 change confidence_

### Discount code lookup and application `src.discount`
`src/discount.js`

- **f-0008** · must · score 1 · confidence 0.99 · effort xs · spec-conformance — Discount codes are case-sensitive and not trimmed
  lookupCode does `CODES[input]` on the raw string. Verified: lookupCode('save10') and lookupCode(' SAVE10 ') both return null, so no discount or free shipping is applied. SPEC item 3 requires case-insensitive matching ignoring spaces before and after. checkout.js passes the raw input value straight through, so a customer who types a lowercase code sees no effect.
  Evidence: `src/discount.js:7-10`, `ui/checkout.js:40`, `SPEC.md:6`
  Do: Normalise with `String(input).trim().toUpperCase()` before the lookup, and use Object.hasOwn so inherited keys cannot match. Done when ' save10 ' applies 10% off.
  _Revised: p1 edit detail, p1 change confidence_

### localStorage cart persistence `src.storage`
`src/storage.js`

- **f-0009** · must · score 1 · confidence 0.85 · effort xs · error-handling — Malformed saved cart crashes the page at load
  loadLines returns whatever JSON.parse yields. A stored value of `null`, `{}`, a number, or an array containing null passes through. checkout.js then runs `for (const { sku, qty } of loadLines())` at module top level: iterating null or an object throws TypeError, and destructuring a null entry throws, both outside the try/catch that only wraps addItem. The module aborts before render() runs, so the page shows no basket, totals or working form, and nothing rewrites the bad value.
  Evidence: `src/storage.js:13-20`, `src/storage.js:16`, `ui/checkout.js:10-16`
  Do: In loadLines return [] unless Array.isArray(parsed), and filter to entries that are objects with a string sku and integer qty. Done when localStorage values 'null', '{}' and '[null]' all load an empty cart and the page renders.

### Shipping, tax and order totals `src.totals`
`src/totals.js`

- **f-0005** · must · score 1 · confidence 0.99 · effort xs · spec-conformance — Free shipping threshold uses the pre-discount subtotal
  orderTotals calls shippingFor(raw, code) with the undiscounted subtotal. SPEC item 4 says shipping is free when the discounted subtotal is $50.00 or more. Verified: a 5199-cent cart with SAVE10 is discounted to 4679, which should pay 599 shipping, but orderTotals returns shipping 0.
  Evidence: `src/totals.js:17-18`, `src/totals.js:9-12`, `SPEC.md:7`
  Do: Pass `discounted` instead of `raw` to shippingFor. Done when a 5500-cent cart with SAVE10 returns shipping 599.
  _Revised: p1 edit detail, p1 change confidence_

- **f-0006** · must · score 1 · confidence 0.95 · effort xs · spec-conformance — Tax is charged on shipping
  The tax line is `(discounted + shipping) * TAX_RATE`. SPEC item 5 says tax is 8% of the discounted subtotal and shipping is not taxed. Every order that pays the 599-cent shipping is over-taxed by about 48 cents.
  Evidence: `src/totals.js:19`, `SPEC.md:8`
  Do: Compute tax from `discounted` only. Done when a 2000-cent cart (shipping 599) yields tax 160.

- **f-0007** · must · score 1 · confidence 0.90 · effort xs · boundary-conditions — Tax rounds down instead of half-up
  Tax is Math.floor(x * TAX_RATE). SPEC item 5 requires half-up rounding to the cent. Verified: a discounted subtotal of 1007 cents is 80.56 cents of tax, which should be 81, but floor gives 80.
  Evidence: `src/totals.js:7`, `src/totals.js:19`, `SPEC.md:8`
  Do: Round half-up, for example `Math.floor((discounted * 8 + 50) / 100)` with the rate held as an integer percent. Done when 1007 gives 81 and 1006 gives 80.
  _Revised: p2 edit title, p2 edit detail, p2 edit recommendation_

### Checkout page markup `ui.checkout-html`
`ui/checkout.html`

- **f-0013** · must · score 1 · confidence 0.97 · effort xs · accessibility — Place order is a div: not focusable, no role, cannot be keyboard-activated
  The primary action is `<div class="place-order">`. It is not in the tab order, has no button role, and ignores Enter and Space. The form has no submit button and checkout.js attaches only a click listener to the div, so pressing Enter in a field does nothing either. Keyboard and screen reader users cannot place an order at all. SPEC item 8 says everything works with the keyboard alone.
  Evidence: `ui/checkout.html:38`, `ui/checkout.js:80`, `ui/styles.css:52-60`, `SPEC.md:11`
  Do: Replace the div with `<button type="submit" class="place-order">Place order</button>`, handle the form's submit event (preventDefault) instead of a click on the div, and drop the click listener. Done when Tab reaches the button and Enter in any field submits.

- **f-0014** · must · score 1 · confidence 0.97 · effort xs · accessibility — Email field has no label, only a placeholder
  The Full name and Discount code inputs have `<label for>`, but the email input at line 33 has none. Its only name is the placeholder, which disappears once the user types and is not a reliable accessible name. SPEC item 8 says every field has a visible label.
  Evidence: `ui/checkout.html:30-31`, `ui/checkout.html:33`, `ui/checkout.html:35-36`, `SPEC.md:11`
  Do: Add `<label for="email">Email address</label>` before the input and keep or drop the placeholder. Done when all three inputs show a visible label.

### Checkout page behaviour: render, validate, submit `ui.checkout-js`
`ui/checkout.js`

- **f-0015** · must · score 1 · confidence 0.95 · effort s · accessibility — Validation errors are a red border only: no text, not announced, focus not moved
  showError only adds the class `invalid`, which css turns into a red border. No message is rendered next to the field, no aria-invalid or aria-describedby is set, nothing is announced, and focus stays on the Place order control. Screen reader users get no sign that submit failed, and sighted users get colour as the only cue. SPEC item 8 requires errors explained in text next to the field and announced.
  Evidence: `ui/checkout.js:47-53`, `ui/checkout.js:56-65`, `ui/styles.css:40-42`, `SPEC.md:11`
  Do: For each invalid field render a `<p id="<field>-error">` beside it with specific text ('Enter your full name', 'Enter an email address with @'), set aria-invalid="true" and aria-describedby, put role="alert" on the messages or write a summary to #status, and focus the first invalid field. Done when a keyboard-only user hears the problem and lands on the field.

- **f-0016** · should · score 2 · confidence 0.85 · effort s · accessibility — Re-render after Remove one destroys the focused button and announces nothing
  The click handler calls render(), which does list.replaceChildren on every line. The button that had focus is removed, so keyboard focus drops to the document body and the user has to tab from the top to remove another one. The updated line and totals are plain text outside any live region, so screen reader users are not told the quantity or total changed.
  Evidence: `ui/checkout.js:23-39`, `ui/checkout.js:31-35`, `ui/checkout.html:19-25`
  Do: After render, restore focus to the same sku's remove button (or the next line's, or the list heading when the cart is now empty), and write a short message such as 'Removed one Rolled oats. Total $12.34.' into the role=status element.

- **f-0018** · should · score 2 · confidence 0.85 · effort s · affordance-and-feedback — Empty basket is neither explained nor blocked from submit
  With no lines, render() produces an empty list and a totals block of $0.00, with no message or way back to the shop. submitOrder does not check cart.lines, so a valid name and email posts an order with `lines: []`.
  Evidence: `ui/checkout.js:21-45`, `ui/checkout.js:55-72`, `ui/checkout.html:19`
  Do: Render 'Your basket is empty' with a link back to the shop when cart.lines is empty, and make submitOrder return early with that message. Done when an empty basket cannot reach sendOrder.

- **f-0017** · should · score 2 · confidence 0.80 · effort s · affordance-and-feedback — Order can be submitted twice and the page gives no progress or reset
  submitOrder has no in-flight guard: nothing disables the control or shows 'Placing order', so a slow response invites a second click and a duplicate POST. After success the thanks message appears but the cart, saved lines and form stay as they were, so the order can be placed again. After failure the same sentence is written to #status, which may not be re-announced.
  Evidence: `ui/checkout.js:55-77`, `ui/checkout.js:66-76`, `ui/checkout.html:38-39`
  Do: Disable the button and set 'Placing your order...' in #status before awaiting sendOrder, re-enable in finally, and on success empty the cart, call saveCart, and re-render. Done when a double click sends one request and a placed order cannot be resubmitted.

- **f-0019** · should · score 2 · confidence 0.75 · effort s · affordance-and-feedback — Discount code gives no feedback and the discount amount is never shown
  Typing a code only re-runs render(). The page never says whether the code was accepted, rejected, or what it saved; the totals show 'Subtotal after discount' with no discount row. Combined with the case-sensitivity bug, a customer who types 'save10' sees no change and no explanation.
  Evidence: `ui/checkout.js:40-44`, `ui/checkout.js:79`, `ui/checkout.html:20-25`, `ui/checkout.html:35-36`
  Do: Show a polite status next to the code field ('SAVE10 applied: 10% off' or 'We don't recognise that code') and add a Discount row to the totals.

- **f-0023** · could · score 2 · confidence 0.65 · effort s · affordance-and-feedback — Saved lines that fail to re-add are dropped without telling the customer
  At load, each saved line goes through addItem inside a try/catch whose handler is a comment. A line whose quantity now exceeds stock, or whose product is gone, disappears with no message, and since saveCart runs only on removal the stored cart is not corrected either. A returning customer finds items missing and has no explanation.
  Evidence: `ui/checkout.js:10-16`
  Do: Collect the lines that failed and show a status such as 'Rolled oats is no longer available' or clamp to available stock and say so, then saveCart so the stored cart matches. Done when no saved line vanishes silently.

- **f-0022** · could · score 3 · confidence 0.70 · effort xs · boundary-conditions — Email check accepts any string containing '@'
  Validation is `value.includes('@')`, so '@', 'a@' and '@b' pass and the order is sent with an unusable address. Not a SPEC clause, but the confirmation has nowhere to go.
  Evidence: `ui/checkout.js:58-64`
  Do: Require text before and after a single '@' and a dot in the domain, and report it through the field-level error text from the validation finding.

### Checkout page styles `ui.styles`
`ui/styles.css`

- **f-0020** · must · score 1 · confidence 0.95 · effort xs · accessibility — Global focus outline removal leaves buttons with no visible focus and inputs with a weak cue
  `*:focus { outline: none; }` removes the focus ring from every element. Only inputs get a replacement, a 1px border change from #767676 to #1a6b3c, which is about 1.4:1 between the two states (computed from relative luminance), well under the 3:1 expected for a focus indicator. The 'Remove one' buttons get no replacement at all, and the Place order control gets none. SPEC item 8 says keyboard focus is always visible.
  Evidence: `ui/styles.css:44-46`, `ui/styles.css:48-50`, `ui/styles.css:33-38`, `ui/checkout.js:28-30`, `SPEC.md:11`
  Do: Delete the `*:focus` rule and add `:focus-visible { outline: 3px solid var(--accent); outline-offset: 2px; }`. Done when Tab shows a clear ring on every input and button.

### Order submission API call `src.api`
`src/api.js`

- **f-0012** · note · score 3 · confidence 0.40 · effort xs · error-handling — sendOrder posts the order and rejects on non-2xx
  Behaviour matches its use. Two things worth knowing, neither confirmed bugs: res.json() runs on every ok response, so a success with an empty body would be reported as failure by the caller; and there is no timeout. The raw, untrimmed discount code is sent as typed.
  Evidence: `src/api.js:2-10`, `ui/checkout.js:70`
  Do: If the server can answer 201/204 with no body, tolerate an empty body. Consider an AbortController timeout.

### Product catalogue `src.catalog`
`src/catalog.js`

- **f-0011** · note · score 4 · confidence 0.90 · effort xs · spec-conformance — Catalogue stores integer cents and a stock figure per product
  All five products use integer priceCents and a positive integer stock, matching SPEC items 2 and 6. Checked that no price is a float.
  Evidence: `src/catalog.js:3-9`
  Do: No change.

### Cents formatting helpers `src.format`
`src/format.js`

- **f-0010** · note · score 4 · confidence 0.90 · effort xs · maintainability — formatCents is correct for integer cents; pluralize is unused
  formatCents uses integer division and padding, so it never touches floats and handles negatives. pluralize is exported but not imported anywhere in src/ or ui/.
  Evidence: `src/format.js:4-8`, `src/format.js:10-12`, `ui/checkout.js:4`
  Do: Delete pluralize or use it for the line quantity text.

### Stock check and restock `src.inventory`
`src/inventory.js`

- **f-0004** · note · score 4 · confidence 0.90 · effort xs · spec-conformance — checkStock is correct in isolation; the stock violation comes from its caller
  checkStock(product, qty) throws when qty > product.stock and restock validates its amount. Both behave as written. The SPEC item 6 breach is that cart.js passes only the increment (see the cart finding). Nothing to change here; noted so the inventory unit is not double-counted.
  Evidence: `src/inventory.js:4-8`, `src/inventory.js:10-16`, `src/cart.js:20`
  Do: No change. Keep the contract 'qty is the resulting line quantity' and document it in a one-line comment.

### Basket icon `ui.basket-icon`
`ui/icons/basket.svg`

- **f-0021** · note · score 4 · confidence 0.90 · effort xs · accessibility — Decorative icon is hidden from assistive tech correctly
  The header uses the icon as `<img alt="">` next to the text 'Your basket', so the empty alt is right. Nothing to fix. The svg declares 24px and the img displays it at 20px, which is harmless.
  Evidence: `ui/checkout.html:12`, `ui/icons/basket.svg:2`
  Do: No change.

## Retracted

Nothing was retracted.

## Deliberation

### Pass 1

- **skeptic** (confidence 0.85) — Re-ran cart/totals/discount in node: coffee 8+8 gives qty 16 against stock 8; addItem(...,0) makes a qty-0 line; removeOne leaves lineTotal 825 after 3->2 lentils; 5199 cents with SAVE10 gives discounted 4679 and shipping 0; 'save10' and ' SAVE10 ' return null. So f-0001/2/3/5/8 are reproduced, not inferred. Weakest items: the api note (confidence 0.4, hypothesis about empty bodies, kept as a note with no must) and the discount-feedback finding (UX judgement, no SPEC clause), which stays should at most. No duplicates found: tax-on-shipping and tax-rounding are different defects on the same line with different fixes.
- **builder** (confidence 0.80) — Every must names file:line and a one-line fix, but the four numeric findings should carry the concrete reproduction so a reviewer can check 'done'. Add the node-verified numbers to the cart, totals and discount findings. The a11y findings already name the replacement markup (button type=submit, label for=email, :focus-visible).
- **dreamer** (confidence 0.70) — Reading the set as a whole: the logic bugs share a cause, validation and derived values are computed at the wrong moment (increment instead of result, raw instead of discounted, stored lineTotal instead of derived). And the UI never reports state to the user: errors, discount acceptance, order progress, removal. One gap not yet filed: email validation accepts any string containing '@', such as '@' alone (checkout.js:60).
- **empath** (confidence 0.80) — Reach x stakes x recoverability: the div Place order, missing email label and invisible focus block every keyboard or screen reader user from completing an order, so they stay must with high confidence. Money errors (tax, shipping) hit every order under or near the threshold, so must. The load-time crash needs corrupted storage, so lower reach but total loss of the page, kept must at 0.85. The verified numeric findings should move to confidence 0.99.

Resolution: 1 add, 5 edit, 5 change (plus 21 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.85) — Re-checked each must against code. cart.js:13, cart.js:20-23, cart.js:34, totals.js:18-19, discount.js:9, checkout.html:33/38, styles.css:44-46, checkout.js:47-49 all say what the findings claim. One claim did not hold: f-0007 says float multiplication by 0.08 can misround; brute-forcing 0..199999 cents shows floor(d*0.08) equals the integer result every time, so that clause is unsupported and the finding should stand only on floor-vs-half-up (1007 gives 80, expected 81). No finding deleted: the inventory/catalog/format/api/icon notes are the only findings on their units and coverage would drop if retracted.
- **builder** (confidence 0.80) — f-0007 needs its detail and recommendation rewritten without the float claim, keeping the 1007 example and the integer formula. f-0009 evidence should include the exact lines (storage.js:16 and checkout.js:10) which it does. Other recommendations already name file, change and a done-check.
- **dreamer** (confidence 0.65) — Reading the load path as a set: checkout.js:10-16 silently drops any saved line that fails addItem, including a line whose quantity merely exceeds today's stock. A returning customer finds items missing with no explanation, and because the cart is saved only on removal the loss is invisible. This was not filed in pass 1. Everything else in the set maps to a SPEC item or to SPEC 8.
- **empath** (confidence 0.80) — Re-ranked the new finding by reach x stakes x recoverability: returning customers with a saved cart, low stakes per item, recoverable by re-adding, so could. Existing severities hold: the focus-loss finding stays should because removal still works by keyboard after refocusing, double-submit stays should because the SPEC does not cover it though duplicate orders cost money.

Resolution: 1 add, 1 edit.

### Pass 3

- **skeptic** (confidence 0.90) — Grepped every cited construct: cart.js:13 (qty >= 0), :20 and :23 (increment-only stock check, += merge), :34 (qty -= 1 with no lineTotal update), totals.js:18-19 (raw passed to shippingFor, discounted + shipping floored), discount.js:9 (CODES[input]), storage.js:16 (unvalidated JSON.parse), checkout.js:10/23/60, styles.css:45. Each line says what its finding claims and none of the 23 findings relies on an unverified clause after the f-0007 correction. Nothing to retract.
- **builder** (confidence 0.85) — Re-read each recommendation for where, what and a done-check. The money and quantity findings give an expected number, the a11y findings give replacement markup or CSS. No finding needs a rewrite.
- **dreamer** (confidence 0.80) — Re-read the set against SPEC items 1-8: each item has at least one finding (1,6: f-0001/2; 2: none needed, cents verified in catalog/format; 3: f-0008; 4: f-0005; 5: f-0006/7; 7: f-0003; 8: f-0013/14/15/20). No unmapped SPEC clause and no new ground found in the files on the second and third reading.
- **empath** (confidence 0.85) — Severity ranking re-checked against reach x stakes x recoverability: SPEC violations and the keyboard-blocking controls are must, the feedback gaps (double submit, empty basket, discount feedback, focus loss) are should, saved-line drop and email format are could. The five node-reproduced must findings are at 0.99 and every other must is at 0.85 or above. No re-grade.

Resolution: no deltas.

## Ledger

34 deltas across 3 passes: 23 add, 6 edit, 5 change.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 22 add, 5 edit, 5 change | builder, dreamer, empath |
| 2 | 1 add, 1 edit | builder, dreamer |
| 3 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
