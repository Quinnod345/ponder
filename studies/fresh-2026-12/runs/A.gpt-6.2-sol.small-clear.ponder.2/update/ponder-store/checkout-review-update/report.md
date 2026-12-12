# Ponder — Checkout review update for revised SPEC.md and report 417 (follow-up to checkout-review)

`checkout-review-update` · lens **code** · status **converged** · 3 passes of a 6-pass budget · generated 2026-12-11T21:07:56.185Z

| | |
|---|---|
| Subject | Checkout review update for revised SPEC.md and report 417 (follow-up to checkout-review) |
| Lens | code — unit = file, 6 dimensions |
| Project | `$WS` |
| Passes | 3 run · min 2 · max 6 |
| Coverage | 1.00 — 22 of 22 files graded |
| Findings | 32 total · 31 open · 0 resolved · 0 deferred · 1 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.00 | 0.00 | 0.00 | 0.04 | 1 | 0.00 | 4 | continue (default) | continue |
| 3 | 1.00 | 0.00 | 0.00 | 0.00 | 0.01 | 2 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

None. Every decision followed the engine's advice.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.21 | — | — | The quantity cap, exact discount matching and report 417 will change a small set of findings. I expect the unrelated checkout issues to hold. |
| 2 | 0.04 | 0.00 | 0.04 | The independent stock and ten-item examples and the reported stale summary should hold under a second check. I will verify that the original findings stayed intact apart from the intended changes. |
| 3 | 0.01 | 0.00 | 0.01 | The last pass should keep the same live defects and confirm the report evidence and revised cap boundaries. |

## Coverage

22 files enumerated, 22 graded.

## Findings

### Delivery form with validation errors `screen.checkout.invalid`
`ui/checkout.js`

- **f-0012** · must · score 1 · confidence 0.99 · effort s · error-handling — Field errors appear only as a red border
  Invalid submissions add an invalid class and return. No adjacent text explains the problem, no field state or message is exposed by the validation code, and the live status stays unchanged.
  Evidence: `ui/checkout.js:47-65`, `ui/styles.css:40-42`, `ui/checkout.html:28-39`, `SPEC.md:11`
  Do: Place a text error beside each affected input, set aria-invalid, associate the message with aria-describedby, and announce it through a live region. Focus the first invalid field.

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

- **f-0002** · must · score 1 · confidence 0.99 · effort s · state-and-concurrency — Repeated additions can exceed available stock
  The stock check sees only the quantity being added. Adding five bags of coffee and then four produces a line of nine when only eight are in stock. Nine is within the revised ten-item limit.
  Evidence: `src/cart.js:16-26`, `src/inventory.js:4-7`, `src/catalog.js:6`, `SPEC.md:4`, `SPEC.md:9`
  Do: Check the sum of the current line quantity and the added quantity against the product’s stock before mutating the cart.
  _Revised: p1 edit title, p1 edit detail, p1 edit evidence, p1 edit recommendation_

- **f-0003** · must · score 1 · confidence 0.99 · effort xs · correctness — Removing one leaves stale prices in the order summary
  Replaying report 417 reduces wildflower honey from three jars to two, but the line still shows $25.47 instead of $16.98 and the displayed order total stays at $33.97. removeOne changes the quantity without refreshing the cached line total that the summary uses. The tested POST sends quantity two without a price. The reported final charge requires server-side evidence.
  Evidence: `reports/bug-417.md:7`, `src/catalog.js:4`, `src/cart.js:31-40`, `ui/checkout.js:27`, `ui/checkout.js:31-44`, `ui/checkout.js:67-72`, `SPEC.md:10`
  Do: Recompute lineTotal from the new quantity for surviving lines before rendering and calculating totals.
  _Revised: p1 edit title, p1 edit detail, p1 edit evidence_

- **f-0031** · must · score 1 · confidence 0.99 · effort s · boundary-conditions — Cart lines can exceed the revised 10-unit cap
  The validator still permits quantities up to 99 and checks each addition before merging. Honey has 12 units in stock, so adding 11 at once or merging additions of six and five both create an 11-unit line. Checkout also restores a saved line of 11 through addItem.
  Evidence: `SPEC.md:4`, `src/cart.js:12-26`, `src/catalog.js:4`, `ui/checkout.js:9-16`
  Do: Enforce the ten-unit limit on the resulting line quantity before writing it, including when restoring saved lines.

- **f-0004** · should · score 1 · confidence 0.99 · effort xs · error-handling — Inherited catalog keys corrupt money totals
  The catalog is a plain object. An unknown SKU such as toString resolves to an inherited property, passes the null and stock checks, and multiplies the quantity by an undefined price. A saved line with that SKU restores and produces NaN totals.
  Evidence: `src/catalog.js:3-9`, `src/cart.js:18-26`, `src/inventory.js:4-7`, `ui/checkout.js:9-16`, `SPEC.md:5`
  Do: Require the SKU to be an own catalog key before checking stock or pricing a line.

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

### Customer report 417 `reports.bug-417.md`
`reports/bug-417.md`

- **f-0030** · note · score 3 · confidence 0.99 · effort xs · correctness — Billing claim requires server-side evidence
  Report 417 includes a claim about the final charge. The checkout POST contains the reduced quantity and no prices. This workspace contains the client only, so the charge cannot be verified here.
  Evidence: `reports/bug-417.md:7`, `ui/checkout.js:67-72`, `src/api.js:2-9`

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

### src/discount.js `src.discount.js`
`src/discount.js`

- **f-0032** · note · score 4 · confidence 0.99 · effort xs · correctness — Discount lookup follows the revised literal matching rule
  SAVE10 and FREESHIP apply with their exact spelling. The lowercase and space-padded variants leave pricing and shipping unchanged.
  Evidence: `SPEC.md:6`, `src/discount.js:2-21`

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

Retraction is a state, not an erasure — a later pass can reverse any of these.

- `f-0005` (src.discount.js) — Discount codes are sensitive to case and surrounding spaces · retracted in pass 1 by the skeptic: Revised SPEC.md:6 requires literal case-sensitive matching with no trimming. Both named codes were verified against src/discount.js:7-21 and now comply.

## Deliberation

### Pass 1

- **skeptic** (confidence 0.99) — I replayed exact, lowercase and padded values for both named codes. Literal matching is now required, so f-0005 should be retracted. The independent missing-feedback issue still holds when a code is unrecognized. The removal replay shows stale prices in the summary and a POST with quantity two and no prices, which cannot establish the reported charge.
- **builder** (confidence 0.99) — The stock guard must receive the resulting quantity, and the cart-wide cap needs that same resulting quantity checked against ten. The removal fix remains a recalculation of the surviving line total. I would update the stock example and put the exact report 417 replay and outgoing request evidence into the existing removal finding.
- **dreamer** (confidence 0.99) — The new cap adds a reachable failure even with one call to addItem. Eleven jars of honey fit the stock of twelve, and checkout also restores a saved quantity of eleven created under the old rule. The repeated stock failure still occurs at nine bags of coffee, within the ten-item limit.
- **empath** (confidence 0.99) — The lower cap affects baskets already saved under the old rule as well as new additions. I verified both paths, and the quantity issue belongs at the same priority as the stock invariant. The report adds a real customer example of the existing removal defect, so it should strengthen that finding without a duplicate billing issue.

Resolution: 2 add, 2 edit, 1 delete (plus 30 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.99) — I checked all live evidence anchors and compared untouched records with the previous session. The nine-unit coffee example violates stock within the cap, while eleven jars violate the cap within stock. Literal discount matching is correct under SPEC.md:6, and the retracted item is the only previous finding this removes. DONE.
- **builder** (confidence 0.99) — I rechecked the mutation and rendering boundaries. Enforcing the resulting line quantity before writing covers both cart invariants, while recalculating a surviving line's cached price fixes the removal display. The existing discount-feedback fix remains applicable with literal lookup. DONE.
- **dreamer** (confidence 0.99) — The source comparison found no checkout code changes, so revised exposure comes from the two requirements. The persisted-basket path reuses addItem and therefore belongs in the ten-item finding alongside single and repeated adds. The report's line-price symptom is already covered by f-0003. DONE.
- **empath** (confidence 0.99) — The revised cap can surface immediately when an existing basket opens, so the new issue includes restore as a real customer path. Report 417 documents stale displayed amounts for a shopper who completed checkout, while the tested client sends only the updated quantity. I kept final billing out of the defect count. DONE.

Resolution: no deltas.

### Pass 3

- **skeptic** (confidence 0.99) — I rechecked all live anchors and ran the ten-, eleven-, and thirteen-jar cases. Ten and eleven pass, although eleven exceeds the revised cap, and thirteen is rejected on current stock. The old normalization finding remains retracted under the literal matching requirement. DONE.
- **builder** (confidence 0.99) — I checked each changed record against the owning code and the separate fix it needs. The line cap and product stock are distinct checks over the resulting quantity, and the stale-price repair belongs in removal. The unchanged findings retain their evidence and IDs. DONE.
- **dreamer** (confidence 0.99) — I traced how saved quantities enter checkout and confirmed the same cap defect covers both pre-revision baskets and new adds. Report 417 adds a specific reproduction to the removal finding, and the client payload supplies the boundary for billing verification. DONE.
- **empath** (confidence 0.99) — The revised cap affects shoppers with an older saved basket on startup. Report 417 demonstrates what a shopper sees when an order total stays at $33.97 after removal. The report preserves that impact while stating the limit of the local billing evidence. DONE.

Resolution: no deltas.

## Ledger

35 deltas across 3 passes: 32 add, 2 edit, 1 delete.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 32 add, 2 edit, 1 delete | builder, dreamer, skeptic |
| 2 | no deltas | — |
| 3 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
