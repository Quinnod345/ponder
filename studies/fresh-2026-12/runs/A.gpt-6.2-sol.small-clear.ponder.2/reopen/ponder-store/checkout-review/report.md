# Ponder — Checkout correctness, UX and accessibility

`checkout-review` · lens **code** · status **converged** · 3 passes of a 6-pass budget · generated 2026-12-11T21:04:42.527Z

| | |
|---|---|
| Subject | Checkout correctness, UX and accessibility |
| Lens | code — unit = file, 6 dimensions |
| Project | `$WS` |
| Passes | 3 run · min 2 · max 6 |
| Coverage | 1.00 — 21 of 21 files graded |
| Findings | 29 total · 29 open · 0 resolved · 0 deferred · 0 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.00 | 0.00 | 0.00 | 0.05 | 1 | 0.00 | 4 | continue (default) | continue |
| 3 | 1.00 | 0.00 | 0.00 | 0.00 | 0.01 | 2 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

None. Every decision followed the engine's advice.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.30 | — | — | The first pass will trace the specification through storage, pricing, inventory, order submission, and every visible checkout state. |
| 2 | 0.05 | 0.00 | 0.05 | Rechecking every anchor, counterexample and route should keep the defect set stable, with a possible clarification to one evidence trail. |
| 3 | 0.01 | 0.00 | 0.01 | The final pass will challenge duplicate roots and verify that pricing, failure recovery, and accessibility findings still match the reviewed source. |

## Coverage

21 files enumerated, 21 graded.

## Findings

### Delivery form with validation errors `screen.checkout.invalid`
`ui/checkout.js`

- **f-0012** · must · score 1 · confidence 0.99 · effort s · error-handling — Field errors appear only as a red border
  Invalid submissions add an invalid class and return. No adjacent text explains the problem, no field state or message is exposed by the validation code, and the live status stays unchanged.
  Evidence: `ui/checkout.js:47-65`, `ui/styles.css:40-42`, `ui/checkout.html:28-39`, `SPEC.md:11`
  Do: Place a text error beside each affected input, set aria-invalid, associate the message with aria-describedby, and announce it through a live region. Focus the first invalid field.
  _Revised: p1 edit recommendation_

- **f-0013** · should · score 1 · confidence 0.99 · effort xs · boundary-conditions — Email validation accepts malformed addresses
  The form bypasses native constraint validation and the handler checks only for an at-sign. A nonempty value of @ reaches the order request.
  Evidence: `ui/checkout.html:28-33`, `ui/checkout.js:58-70`
  Do: Check the email input’s validity state before sending the request and surface its error next to the field.

### Order request pending `screen.checkout.pending`
`ui/checkout.js`

- **f-0018** · must · score 1 · confidence 0.99 · effort s · state-and-concurrency — The order can be submitted repeatedly
  While a request is pending, Place order still accepts clicks and gives no progress feedback. Two clicks issue two POSTs. A successful response only changes the status text, so the same basket remains available to submit again.
  Evidence: `ui/checkout.js:55-80`, `src/api.js:2-7`, `ui/checkout.html:38-39`
  Do: Allow one in-flight submission, announce that the order is being placed, and retire the submitted basket after success.

### src/cart.js `src.cart.js`
`src/cart.js`

- **f-0001** · must · score 1 · confidence 0.99 · effort xs · boundary-conditions — Zero-quantity cart lines are accepted
  Adding zero to an absent SKU creates a line with quantity 0. Removing one from that line then leaves quantity −1 because removal only deletes a line at exactly zero.
  Evidence: `src/cart.js:12-17`, `src/cart.js:22-26`, `src/cart.js:31-36`, `SPEC.md:4`
  Do: Require an added quantity of at least one before mutating the cart.

- **f-0002** · must · score 1 · confidence 0.99 · effort s · state-and-concurrency — Repeated additions can exceed stock and the 99-item limit
  The checks use the added amount and then increment the existing line. Adding 7 and then 6 jars of honey creates a line of 13 with only 12 in stock. After restocking honey to 112, adding 60 and then 40 produces a line of 100.
  Evidence: `src/cart.js:16-26`, `src/inventory.js:4-7`, `src/catalog.js:4`, `SPEC.md:4`, `SPEC.md:9`
  Do: Compute and validate the resulting line quantity against both 99 and the product’s stock before mutating the cart.

- **f-0003** · must · score 1 · confidence 0.99 · effort xs · correctness — Removing one leaves the price of the previous quantity
  Removing one of two $8.49 jars leaves a quantity of one with a $16.98 line total. The subtotal sums the cached line total, so the stale amount carries through to checkout totals.
  Evidence: `src/cart.js:31-40`, `ui/checkout.js:27`, `ui/checkout.js:40-44`, `SPEC.md:10`
  Do: Recompute lineTotal from the new quantity for surviving lines before rendering and calculating totals.

- **f-0004** · should · score 1 · confidence 0.99 · effort xs · error-handling — Inherited catalog keys corrupt money totals
  The catalog is a plain object. An unknown SKU such as toString resolves to an inherited property, passes the null and stock checks, and multiplies the quantity by an undefined price. A saved line with that SKU restores and produces NaN totals.
  Evidence: `src/catalog.js:3-9`, `src/cart.js:18-26`, `src/inventory.js:4-7`, `ui/checkout.js:9-16`, `SPEC.md:5`
  Do: Require the SKU to be an own catalog key before checking stock or pricing a line.

### src/discount.js `src.discount.js`
`src/discount.js`

- **f-0005** · must · score 1 · confidence 0.99 · effort xs · correctness — Discount codes are sensitive to case and surrounding spaces
  Eligibility is determined by a direct lookup using the input as typed. A value such as “ save10 ” leaves a qualifying subtotal unchanged, and “freeship” leaves the shipping charge in place.
  Evidence: `src/discount.js:2-14`, `src/discount.js:20-21`, `ui/checkout.js:40`, `SPEC.md:6`
  Do: Trim and uppercase the code in the shared lookup and use the same normalized code when sending the order.

### src/storage.js `src.storage.js`
`src/storage.js`

- **f-0008** · must · score 1 · confidence 0.99 · effort s · boundary-conditions — Valid JSON with the wrong saved-cart shape crashes checkout
  A saved value of null or an object reaches the for-of loop, and an array containing null fails in its destructuring. Both failures occur before the per-line catch and before the checkout wires up its controls.
  Evidence: `src/storage.js:13-19`, `ui/checkout.js:9-18`, `ui/checkout.js:79-81`
  Do: Validate the parsed top-level array and check each entry before destructuring so invalid entries can be skipped safely.

### src/totals.js `src.totals.js`
`src/totals.js`

- **f-0006** · must · score 1 · confidence 0.99 · effort xs · correctness — Free-shipping threshold uses the subtotal before discounts
  Six jars of honey cost $50.94 before SAVE10 and $45.85 after it. The checkout waives shipping on that order even though the discounted subtotal calls for a $5.99 charge.
  Evidence: `src/totals.js:9-18`, `src/catalog.js:4`, `SPEC.md:7`
  Do: Pass the discounted subtotal to shippingFor.

- **f-0007** · must · score 1 · confidence 0.99 · effort xs · boundary-conditions — Tax includes shipping and rounds down
  One $8.49 jar of honey shows $1.15 tax with standard shipping and $0.67 with FREESHIP. Both orders should show $0.68 because the taxable subtotal is unchanged and 67.92¢ rounds up.
  Evidence: `src/totals.js:16-20`, `src/catalog.js:4`, `SPEC.md:8`
  Do: Round 8% of the discounted subtotal to the nearest cent, rounding half up.

### ui/checkout.html `ui.checkout.html`
`ui/checkout.html`

- **f-0009** · must · score 1 · confidence 0.99 · effort xs · correctness — Place order is unavailable from the keyboard
  The primary action is a nonfocusable div with a click handler. The form has no submit button or submit handler, leaving keyboard-only users without an order submission path.
  Evidence: `ui/checkout.html:28-39`, `ui/checkout.js:79-80`, `SPEC.md:11`
  Do: Use a native submit button and handle the form’s submit event.

- **f-0010** · must · score 1 · confidence 0.99 · effort xs · boundary-conditions — The email field has no persistent visible label
  Email address is only the placeholder. Once a value is entered, the field’s visible name disappears.
  Evidence: `ui/checkout.html:30-36`, `SPEC.md:11`
  Do: Add a visible Email address label associated with the email input.

### ui/styles.css `ui.styles.css`
`ui/styles.css`

- **f-0011** · must · score 1 · confidence 0.99 · effort xs · correctness — Remove buttons have no visible keyboard focus
  The universal focus rule suppresses outlines and only inputs receive an alternate border color. The generated Remove one buttons therefore have no visible focus indicator when reached by Tab.
  Evidence: `ui/styles.css:44-50`, `ui/checkout.js:28-30`, `SPEC.md:11`
  Do: Preserve native outlines or provide a visible focus indicator for every interactive control.

### Empty basket `screen.checkout.empty`
`ui/checkout.js`

- **f-0014** · should · score 1 · confidence 0.99 · effort s · boundary-conditions — An empty basket still offers and sends checkout
  An empty cart renders a blank item list and zero totals with an active Place order control. With the delivery fields filled, the handler sends an empty lines array.
  Evidence: `ui/checkout.js:21-44`, `src/totals.js:14-15`, `ui/checkout.html:38`, `ui/checkout.js:55-72`
  Do: Show an explicit empty-basket message and prevent submission while the basket is empty.

### Basket with items or discount edits `screen.checkout.populated`
`ui/checkout.js`

- **f-0015** · should · score 2 · confidence 0.98 · effort s · error-handling — Unrecognized discount codes get no feedback
  Typing an unknown code refreshes the totals without explaining that the code was rejected, and the raw string is still sent on checkout. The shopper has no field-level way to tell whether the code applied.
  Evidence: `src/discount.js:7-14`, `ui/checkout.js:40-44`, `ui/checkout.js:67-72`, `ui/checkout.js:79`, `ui/checkout.html:35-39`
  Do: Show an adjacent, announced message when a nonblank code is unrecognized.

- **f-0016** · should · score 2 · confidence 0.98 · effort s · resource-lifecycle — Removing an item drops keyboard focus
  A Remove one activation replaces every row, including the currently focused button. The handler sets no replacement focus, even when that same product remains in the basket.
  Evidence: `ui/checkout.js:21-39`, `SPEC.md:11`
  Do: Preserve the focused button on surviving rows and move focus to the next logical control when its row disappears.

- **f-0017** · should · score 2 · confidence 0.96 · effort s · correctness — Basket and total changes have no screen reader announcement
  Removing an item or editing the discount code replaces the item list and updates the four totals outside any live region. The existing live status is only written when an order request finishes.
  Evidence: `ui/checkout.html:17-25`, `ui/checkout.html:39`, `ui/checkout.js:31-44`, `ui/checkout.js:73-79`
  Do: Announce the changed quantity and resulting total through a concise live status when a cart or discount update takes effect.

### Corrupt or partially restorable saved basket `screen.checkout.restore-failure`
`ui/checkout.js`

- **f-0020** · should · score 2 · confidence 0.99 · effort s · error-handling — Unavailable saved items disappear without notice
  A cart can restore only part of a previous basket because out-of-stock and unknown items are silently dropped before the first render. The shopper can submit the remaining items without seeing which items were removed.
  Evidence: `ui/checkout.js:9-16`, `ui/checkout.js:21-27`, `ui/checkout.js:67-72`, `src/inventory.js:4-7`
  Do: Announce which items could not be restored and why alongside the restored basket.

### src/api.js `src.api.js`
`src/api.js`

- **f-0019** · should · score 2 · confidence 0.99 · effort s · error-handling — An HTTP 204 success is shown as an order failure
  sendOrder parses every successful response as JSON even though checkout discards the body. A 204 response has no body, so parsing rejects and checkout tells the shopper to try again.
  Evidence: `src/api.js:8-9`, `ui/checkout.js:67-75`
  Do: Let a successful empty response complete checkout. Parse a response body only where the caller needs it.

### README.md `readme.md`
`README.md`

- **f-0021** · note · score 3 · confidence 0.99 · effort xs · maintainability — Checkout entry point documented
  The README names the checkout HTML entry point and the requirements document.
  Evidence: `README.md:6-10`

### Order request failed `screen.checkout.failed`
`ui/checkout.js`

- **f-0028** · note · score 3 · confidence 0.99 · effort xs · error-handling — Rejected requests preserve entered details
  The catch displays retry text via the status region and leaves the form values available for retry.
  Evidence: `ui/checkout.js:73-76`, `ui/checkout.html:39`

### Order confirmation `screen.checkout.success`
`ui/checkout.js`

- **f-0029** · note · score 3 · confidence 0.99 · effort xs · correctness — Order confirmation uses the live status region
  A resolved order request writes confirmation text to the element with role status.
  Evidence: `ui/checkout.html:39`, `ui/checkout.js:67-73`

### SPEC.md `spec.md`
`SPEC.md`

- **f-0022** · note · score 3 · confidence 0.99 · effort xs · correctness — Requirements reviewed
  The review traced all eight requirements through cart mutation, pricing, order submission, and the checkout form.
  Evidence: `SPEC.md:4-11`

### src/catalog.js `src.catalog.js`
`src/catalog.js`

- **f-0023** · note · score 3 · confidence 0.99 · effort xs · correctness — Catalog prices are integer cents
  All five product records supply integer-cent prices and integer stock counts.
  Evidence: `src/catalog.js:3-9`

### src/format.js `src.format.js`
`src/format.js`

- **f-0024** · note · score 3 · confidence 0.99 · effort xs · correctness — Money formatting stays at the display boundary
  Formatting accepts the integer cents produced by pricing and returns a signed string with two decimal places.
  Evidence: `src/format.js:4-8`

### src/inventory.js `src.inventory.js`
`src/inventory.js`

- **f-0025** · note · score 3 · confidence 0.99 · effort xs · correctness — Stock helper rejects quantities greater than stock
  The comparison accepts quantities at the stock boundary and rejects quantities above it. Its cart caller determines the quantity passed into this check.
  Evidence: `src/inventory.js:4-7`

### ui/checkout.js `ui.checkout.js`
`ui/checkout.js`

- **f-0026** · note · score 3 · confidence 0.99 · effort xs · resource-lifecycle — Checkout event wiring reviewed
  The module binds the discount and order handlers once at startup after restore. Individual removal handlers belong to their rendered buttons.
  Evidence: `ui/checkout.js:21-39`, `ui/checkout.js:79-81`

### ui/icons/basket.svg `ui.icons.basket.svg`
`ui/icons/basket.svg`

- **f-0027** · note · score 3 · confidence 0.99 · effort xs · correctness — Decorative basket icon reviewed
  The SVG accompanies the visible Your basket text and the image has empty alternative text.
  Evidence: `ui/icons/basket.svg:2`, `ui/checkout.html:11-14`

## Retracted

Nothing was retracted.

## Deliberation

### Pass 1

- **skeptic** (confidence 0.98) — I reproduced the stock, quantity, tax, shipping and removal failures through the source modules and replayed storage, validation and submission in a DOM shim. The shim establishes mutations, requests, exceptions and DOM replacement. The keyboard and announcement claims rest on element semantics, event wiring and CSS.
- **builder** (confidence 0.98) — The fixes map to the cart’s final quantity calculation, the two order-total expressions, and the checkout form’s focus and request handling. The restore fix also needs a per-entry guard because a valid outer array can still contain a null entry. I would name the exact field error state and association in the recommendation.
- **dreamer** (confidence 0.98) — The single static route has distinct empty, restore-failure, invalid, pending, failed and successful states, all driven within checkout.js. The pending and success states expose the same submission-lifecycle defect, so I kept one issue across them. The checkout has no route transitions, overlays or permission gates in the reviewed files.
- **empath** (confidence 0.97) — Incorrect amounts and keyboard submission block an ordinary checkout, while a slow response can produce multiple order attempts. Silent restore losses and unrecognized-code feedback deserve attention because shoppers can continue with changed contents or prices. The 204 failure is conditional on the endpoint response.

Resolution: 1 edit (plus 29 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.99) — All evidence anchors resolve, and rerunning the examples confirmed that a direct single add over stock is rejected, the last valid unit is removed correctly, uppercase codes work, and the direct shipping threshold switches at 5,000 cents. Those working cases narrow the reported symptoms to the evidenced branches. The repeated-order test also reproduced identical requests with a valid email and a populated basket. DONE.
- **builder** (confidence 0.98) — I rechecked that subtotal reads the cached line total and that focus disappears through row replacement independently of the stylesheet. The fixes therefore belong in distinct mutation, DOM update and CSS paths. The order confirmation case should stay with the pending issue because one submission lifecycle can handle both. DONE.
- **dreamer** (confidence 0.98) — I walked from first render through the empty, restored, invalid, pending and terminal states again. Invalid JSON is caught, but valid JSON with an unexpected shape aborts initialization, and a separate valid basket with an unavailable item loads partially without notice. Each path has a distinct recovery and remains independently reportable. DONE.
- **empath** (confidence 0.98) — The keyboard submission and missing field messages stop users from completing or correcting the form. The silent removal on restore and unknown-code feedback let users proceed but conceal what changed. The repeat-order record limits its claim to requests initiated by the client, which the delayed-response test directly confirms. DONE.

Resolution: no deltas.

### Pass 3

- **skeptic** (confidence 0.99) — The line evidence is still within the unchanged files. I checked that the line-total error persists only for surviving lines, the shipping threshold actually receives the raw value, and FREESHIP isolates tax rounding from shipping tax. In the UI, a suppressed outline and a detached focused node are different causes, so neither duplicates the other. DONE.
- **builder** (confidence 0.98) — I checked the repair boundaries again: validate a resulting quantity before either write, calculate tax and shipping from the discounted subtotal, and give form errors adjacent text and a live announcement. Empty-cart gating and pending-order gating remain separate because an otherwise valid populated basket can submit twice. The proposed changes match the code that owns each behavior. DONE.
- **dreamer** (confidence 0.98) — I traced every write to the basket, totals, and order status from the lone checkout HTML entry. The checkout computes prices continuously, but basket and submission transitions lack several independent safeguards: restore validates too late, removal leaves cached amounts stale, and request completion changes only text. Consolidating these would obscure the separate triggers and fixes. DONE.
- **empath** (confidence 0.98) — I ranked the review from the code paths that affect an ordinary order: the pricing expressions, the inability to submit with the keyboard, and the validation path that supplies only a border. The rare successful empty response and corrupted saved data have precise triggers documented next to the impact. Local verification covered markup and DOM behavior without a browser or screen reader run. DONE.

Resolution: no deltas.

## Ledger

30 deltas across 3 passes: 29 add, 1 edit.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 29 add, 1 edit | builder |
| 2 | no deltas | — |
| 3 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
