# Ponder — Checkout correctness against SPEC.md and UI accessibility and usability

`checkout-review` · lens **checkout** · status **converged** · 4 passes of a 6-pass budget · generated 2026-12-11T20:51:11.242Z

| | |
|---|---|
| Subject | Checkout correctness against SPEC.md and UI accessibility and usability |
| Lens | checkout — unit = checkout-unit, 6 dimensions |
| Project | `$WS` |
| Passes | 4 run · min 2 · max 6 |
| Coverage | 1.00 — 19 of 19 checkout-units graded |
| Findings | 31 total · 31 open · 0 resolved · 0 deferred · 0 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.03 | 0.03 | 0.00 | 0.09 | 0 | 0.00 | 4 | continue (default) | continue |
| 3 | 1.00 | 0.00 | 0.00 | 0.00 | 0.02 | 1 | 0.00 | 4 | stop (converged) | continue |
| 4 | 1.00 | 0.00 | 0.00 | 0.00 | 0.00 | 2 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

- **Pass 3** — advice `stop` (converged), decided `continue`.
  > Pass two added a confirmed defect. Pass three made no changes. A further pass can confirm that the final evidence and rankings hold across two unchanged passes.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.75 | — | — | I expect the baseline to find discrepancies where checkout validates user inputs, computes amounts and presents the result of an order attempt. |
| 2 | 0.12 | 0.03 | 0.09 | I expect a boundary check on saved data and submission to sharpen a few findings. I will retest tax and shipping independently and look for any shared causes that would double-count issues. |
| 3 | 0.02 | 0.00 | 0.02 | I expect the verified findings to hold. The remaining check is whether each persistence and submission finding describes a distinct outcome and whether the accessibility evidence supports the exact wording. |
| 4 | 0.00 | 0.00 | 0.00 | I expect no changes. I will reconcile the final defects with the literal requirements, confirm all source files have coverage and check the evidence anchors again. |

## Coverage

19 checkout-units enumerated, 19 graded.

## Findings

### Cart quantities, stock enforcement and removal `module.cart`
`src/cart.js`

- **f-0003** · must · score 1 · confidence 0.96 · effort s · contract — A cart line can start with quantity zero
  Adding zero units of honey passes validation and creates a line with quantity 0. Removing one from that line then leaves quantity -1. SPEC.md requires quantities from 1 to 99.
  Evidence: `SPEC.md:4`, `src/cart.js:12-17`, `src/cart.js:25-27`, `src/cart.js:31-35`
  Do: Reject zero at the cart quantity validation boundary.

- **f-0004** · must · score 1 · confidence 0.96 · effort s · contract — Repeated additions can take a line above 99 units
  The upper bound applies to each request. With stock available, adding 99 units and then 1 produces a line of 100.
  Evidence: `SPEC.md:4`, `src/cart.js:12-24`, `src/inventory.js:10-15`
  Do: Validate the merged line quantity against the maximum before mutating the cart.

- **f-0005** · must · score 1 · confidence 0.96 · effort s · contract — Repeated additions can oversell stock
  Adding 8 units of honey twice produces a 16-unit line even though stock is 12. The same path runs when loading duplicate saved lines. The stock check compares each incoming increment with stock.
  Evidence: `SPEC.md:9`, `src/catalog.js:4`, `src/cart.js:16-24`, `src/inventory.js:4-7`, `ui/checkout.js:9-15`
  Do: Check the proposed line quantity against stock before updating the cart.

- **f-0006** · must · score 1 · confidence 0.96 · effort s · contract — Removing one leaves the price for the old quantity
  Removing one of two jars of honey changes the quantity to one but leaves the row at $16.98 instead of $8.49. Both the row and the order totals read the cached lineTotal, which still includes the removed jar.
  Evidence: `SPEC.md:10`, `src/cart.js:31-40`, `ui/checkout.js:24-32`, `src/totals.js:14-20`
  Do: Recalculate the surviving line total from the new quantity and integer-cent product price.
  _Revised: p1 edit detail_

- **f-0007** · should · score 1 · confidence 0.96 · effort s · contract — Some unknown SKUs put NaN into cart totals
  The product lookup accepts inherited object properties as catalog entries. Adding the unknown SKU toString against the supplied catalog produces a NaN line total and invalid monetary output.
  Evidence: `SPEC.md:5`, `src/catalog.js:3-9`, `src/cart.js:18-26`, `src/inventory.js:4-7`, `src/format.js:4-7`
  Do: Require the SKU to be an own catalog entry before using its stock or price.

### Code matching and discount calculations `module.discount`
`src/discount.js`

- **f-0009** · must · score 1 · confidence 0.96 · effort s · contract — Valid discount codes fail with mixed case or surrounding spaces
  The lookup uses the input directly as a key. Lowercase or padded SAVE10 fails to discount the subtotal, and lowercase or padded FREESHIP fails to waive shipping.
  Evidence: `SPEC.md:6`, `src/discount.js:2-9`, `src/discount.js:12-21`, `ui/checkout.js:40`
  Do: Trim and case-normalize codes in the shared lookup before checking recognized codes.

### Shipping, tax and totals `module.totals`
`src/totals.js`

- **f-0013** · must · score 1 · confidence 0.96 · effort s · contract — Free shipping uses the subtotal before discounts
  Six jars of honey cost $50.94 before SAVE10 and $45.85 after it. The code charges $0.00 shipping where SPEC.md requires $5.99 because orderTotals passes the original subtotal to shippingFor.
  Evidence: `SPEC.md:7`, `src/catalog.js:4`, `src/totals.js:9-19`
  Do: Apply the shipping threshold to the discounted subtotal, while keeping the explicit FREESHIP waiver.

- **f-0014** · must · score 1 · confidence 0.96 · effort s · contract — Paid shipping is included in taxable value
  The tax calculation adds the shipping fee to the discounted merchandise subtotal. One $2.75 bag of lentils incurs $0.69 in tax, including tax on the $5.99 shipping fee. SPEC.md requires $0.22 in tax on the lentils alone.
  Evidence: `SPEC.md:8`, `src/catalog.js:8`, `src/totals.js:5-7`, `src/totals.js:17-20`
  Do: Calculate tax from discounted merchandise cents alone.

- **f-0015** · must · score 1 · confidence 0.96 · effort s · contract — Tax rounds down instead of half-up
  With FREESHIP applied to an $8.49 jar of honey, the shipping charge is zero and the tax is 67.92 cents before rounding. The checkout reports $0.67 where SPEC.md requires $0.68.
  Evidence: `SPEC.md:8`, `src/catalog.js:4`, `src/totals.js:7`, `src/totals.js:17-20`
  Do: Use half-up rounding on the tax amount before adding it to the total.

### Populated checkout, form and cart controls `screen.checkout`
`ui/checkout.html`

- **f-0017** · must · score 1 · confidence 0.96 · effort s · accessibility — Email has no persistent visible label
  The email field uses a placeholder as its only visible identifier. It disappears when the shopper types, breaking the visible-label requirement.
  Evidence: `SPEC.md:11`, `ui/checkout.html:28-36`
  Do: Add a visible label associated with the email field.

- **f-0018** · must · score 1 · confidence 0.96 · effort s · accessibility — Place order cannot be activated with the keyboard
  Place order is a div with only a click listener. It is outside the tab order, and the three blocking inputs have no submit button to trigger implicit submission.
  Evidence: `SPEC.md:11`, `ui/checkout.html:28-39`, `ui/checkout.js:79-81`
  Do: Use a native submit button and handle the form submit event.

- **f-0019** · must · score 1 · confidence 0.96 · effort s · accessibility — Keyboard focus is invisible on Remove one buttons
  A universal CSS rule removes focus outlines. The replacement focus border applies only to inputs, leaving the cart item buttons with no supplied indicator.
  Evidence: `SPEC.md:11`, `ui/checkout.js:28-30`, `ui/styles.css:44-50`
  Do: Keep a visible focus indicator for every keyboard-operable control.

- **f-0020** · should · score 2 · confidence 0.96 · effort s · accessibility — Removing an item drops keyboard focus
  The remove handler rerenders by replacing every list child. The focused button is destroyed even when the same row remains, so a keyboard shopper must navigate back to the controls for the next removal.
  Evidence: `ui/checkout.js:21-39`
  Do: Keep the remaining row's button mounted or move focus to its replacement or the next logical control.

- **f-0021** · should · score 2 · confidence 0.96 · effort s · accessibility — Updated cart quantities and totals are silent to screen readers
  Removing an item or entering a discount rewrites the cart and price summary as ordinary text. The page's only live region is updated by order submission, so changes have no status announcement.
  Evidence: `ui/checkout.html:17-25`, `ui/checkout.html:38-39`, `ui/checkout.js:21-44`, `ui/checkout.js:73-80`
  Do: Announce a concise quantity or discount result and the revised total in a polite status region.

### Checkout after a validation error `screen.checkout.invalid`
`ui/checkout.js`

- **f-0026** · must · score 1 · confidence 0.96 · effort s · accessibility — Invalid fields get only a colored border
  Validation adds the invalid class and returns. The CSS changes border color, while checkout provides no field-adjacent error text, accessible error association or live announcement.
  Evidence: `SPEC.md:11`, `ui/checkout.html:28-39`, `ui/checkout.js:47-65`, `ui/styles.css:40-42`
  Do: Show a specific message next to each invalid field, associate it with the input and announce the validation result.

- **f-0027** · should · score 2 · confidence 0.96 · effort s · usability — Malformed email addresses pass validation
  The form disables native validation and the custom test only checks for an at sign. A value of @ reaches the order request.
  Evidence: `ui/checkout.html:28-33`, `ui/checkout.js:55-71`
  Do: Check the email input's native validity or apply an equivalent address check inside the submit handler.

### Checkout while the order request is pending `screen.checkout.pending`
`ui/checkout.js`

- **f-0028** · must · score 1 · confidence 0.96 · effort s · state — Repeated clicks send multiple orders while the first is pending
  The click handler awaits the request without setting a pending state or showing progress. Two clicks before either response arrives send two identical POSTs.
  Evidence: `ui/checkout.html:38-39`, `ui/checkout.js:55-76`, `ui/checkout.js:79-80`, `src/api.js:2-7`
  Do: Guard against repeat submission while the request is pending and show an announced progress message.

### Checkout when saved data prevents initial render `screen.checkout.startup-error`
`ui/checkout.js`

- **f-0024** · must · score 1 · confidence 0.96 · effort s · resilience — Malformed saved-cart shapes make checkout initialization throw
  Valid JSON such as null, {} or [null] is accepted as saved lines. An invalid iterable or row causes the loop header to throw before its inner catch, before checkout attaches event handlers or renders totals.
  Evidence: `src/storage.js:13-18`, `ui/checkout.js:9-16`, `ui/checkout.js:79-81`
  Do: Validate the parsed array and row shape before iterating or destructuring saved lines.

### Documented checkout entry point `checkout.readme`
`README.md`

- **f-0002** · should · score 1 · confidence 0.96 · effort m · resilience — The documented static-server setup cannot place orders
  The documented setup serves static files. Checkout sends POST /api/orders, and the supplied files contain no handler for that route. An otherwise valid submission in this setup reaches the generic order-failure message.
  Evidence: `README.md:6-8`, `src/api.js:2-9`, `ui/checkout.js:66-75`
  Do: Provide an order endpoint in the documented setup or document how checkout connects to its required backend.

### Order request and response handling `module.api`
`src/api.js`

- **f-0016** · should · score 1 · confidence 0.96 · effort s · resilience — HTTP 204 is shown as an order failure
  With an HTTP 204 response, res.ok is true but res.json() rejects on the empty body. The checkout ignores the response value and tells the shopper to retry, even though the server reported success.
  Evidence: `src/api.js:2-9`, `ui/checkout.js:66-75`
  Do: Treat the accepted response statuses as success and parse a body only when the response contract requires one.
  _Revised: p1 edit title, p1 edit detail_

### Checkout while applying a discount code `screen.checkout.discount`
`ui/checkout.js`

- **f-0025** · should · score 2 · confidence 0.96 · effort s · usability — Unrecognized discount codes give no feedback
  An unknown code leaves the total unchanged and is included verbatim in the order request. Checkout provides no inline message to distinguish a rejected code from one that applied.
  Evidence: `src/discount.js:7-14`, `ui/checkout.html:35-39`, `ui/checkout.js:40-44`, `ui/checkout.js:66-72`, `ui/checkout.js:79`
  Do: Show a field-level status for recognized and unrecognized discount codes.

### Empty basket `screen.checkout.empty`
`ui/checkout.js`

- **f-0022** · should · score 1 · confidence 0.96 · effort s · usability — The empty basket still offers order submission
  With no saved lines, checkout shows a blank item list and $0.00 totals alongside an active Place order control. The submit path accepts valid contact details and posts an empty lines array. The page offers no next step for filling the basket.
  Evidence: `ui/checkout.html:17-39`, `ui/checkout.js:21-44`, `ui/checkout.js:55-72`, `src/totals.js:14-16`
  Do: Show an explicit empty-basket state with a shopping path and prevent order submission until an item is present.

### Checkout after some saved items are skipped `screen.checkout.restore`
`ui/checkout.js`

- **f-0023** · should · score 2 · confidence 0.96 · effort s · usability — Restoration silently drops unavailable saved items
  Startup catches addItem failures and proceeds without telling the shopper which products were omitted. With one eligible item and one saved above stock, the cart appears normal with only the eligible item.
  Evidence: `ui/checkout.js:9-19`, `src/cart.js:16-20`, `src/inventory.js:4-7`
  Do: Notify the shopper which saved items could not be restored and why.

### Checkout after a successful order request `screen.checkout.success`
`ui/checkout.js`

- **f-0030** · should · score 1 · confidence 0.96 · effort s · state — Successful orders leave the same cart ready to resubmit
  After a successful response, checkout changes only the status message. The items remain in the visible and saved basket and the order control still posts the same basket on a later click.
  Evidence: `ui/checkout.js:5`, `ui/checkout.js:9-16`, `ui/checkout.js:31-35`, `ui/checkout.js:66-80`
  Do: Transition to a completed state and reconcile the submitted items in the visible and saved basket.

### Saved-cart reading and writing `module.storage`
`src/storage.js`

- **f-0031** · could · score 2 · confidence 0.98 · effort s · state — A failed cart save can restore items the shopper removed
  Remove one changes the in-memory cart, then saveCart swallows a failed write. The UI gives no indication that the change was unsaved. If reads still succeed, reloading brings back the earlier quantity.
  Evidence: `src/storage.js:4-19`, `ui/checkout.js:9-15`, `ui/checkout.js:31-35`
  Do: Return a write result from saveCart and tell the shopper when their current changes could not be saved.

- **f-0012** · note · score 3 · confidence 0.99 · effort s · resilience — Storage access failure handling reviewed
  Read errors and syntactically invalid JSON fall back to an empty basket. Write errors leave the cart usable in memory.
  Evidence: `src/storage.js:4-18`

### Checkout requirements `checkout.spec`
`SPEC.md`

- **f-0001** · note · score 3 · confidence 0.99 · effort s · contract — Requirements reviewed
  Quantities, money, discounts, shipping, tax, stock, cart removal and form accessibility were traced into the checkout implementation.
  Evidence: `SPEC.md:4-11`

### Product prices and stock data `module.catalog`
`src/catalog.js`

- **f-0008** · note · score 3 · confidence 0.99 · effort s · contract — Catalog values reviewed
  Each supplied product has an integer-cent price and whole-number starting stock.
  Evidence: `src/catalog.js:3-9`

### Money display and plural formatting `module.format`
`src/format.js`

- **f-0010** · note · score 3 · confidence 0.99 · effort s · contract — Formatting reviewed
  The display helper splits integer cents into whole dollars and a two-digit remainder. Pluralization chooses singular only for one.
  Evidence: `src/format.js:4-11`

### Stock check and restock operations `module.inventory`
`src/inventory.js`

- **f-0011** · note · score 3 · confidence 0.99 · effort s · contract — Stock primitives reviewed
  The stock helper rejects a requested quantity above stock when given the whole proposed quantity. Restocking rejects negative and fractional amounts.
  Evidence: `src/inventory.js:4-15`

### Checkout after an order request fails `screen.checkout.failure`
`ui/checkout.js`

- **f-0029** · note · score 3 · confidence 0.99 · effort s · usability — A rejected request displays a retry message
  The failure handler updates the status region and preserves the entered details and basket for a retry.
  Evidence: `ui/checkout.html:39`, `ui/checkout.js:66-76`

## Retracted

Nothing was retracted.

## Deliberation

### Pass 1

- **skeptic** (confidence 0.97) — The two tax defects are independent: waiving shipping still reproduces the rounding error, while removing shipping from the tax base would leave that error intact. The cumulative stock and 99-unit findings involve separate constraints and can be demonstrated independently with the supplied stock and a restocked product. The API finding is specifically about an empty successful response, whose behaviour was exercised with a mock.
- **builder** (confidence 0.96) — The cart restoration crash and silent omission need different handling. A malformed saved-data container needs validation before startup enters the loop. Well-formed rows rejected by stock validation need a visible explanation. The removal finding benefits from spelling out that both the row and order summary use the same stale price.
- **dreamer** (confidence 0.97) — The pricing path carries several representations of the same checkout state. Cart removal edits quantity without editing the cached line price, shipping reads the amount before the discount, and tax then mixes the discounted amount with shipping. The order page has a similar gap between the visible state and the request lifecycle: the same controls are available before, during and after the request.
- **empath** (confidence 0.95) — Incorrect amounts and the keyboard blocks affect the central checkout task. A failed saved-cart startup also blocks the whole surface for affected shoppers. A partially restored cart is usable, but a shopper can place an order without realising a saved item disappeared, so the missing explanation is worth recording.

Resolution: 2 edit (plus 30 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.99) — The narrow scenarios isolate each price defect. A direct threshold check passes at 4,999 and 5,000 cents, while the discounted order passes the wrong input to that helper. A free-shipping order still floors the tax, and the lentil order isolates charging tax on shipping because its correct merchandise tax is an exact 22 cents. No duplicate price finding remains.
- **builder** (confidence 0.97) — The order findings need clear timing boundaries. An in-flight guard covers two submissions before either reply, handling an empty 204 covers a false failure after a reply, and a completed state covers a successful order that still leaves the same basket available. A storage failure needs its own signal from saveCart so the caller can explain that the current basket may not survive reload.
- **dreamer** (confidence 0.98) — The restoration path can bring back a quantity the shopper already reduced. The removal updates memory first, then saveCart catches a failed write without telling the caller. With reads still available, reload restores the older saved quantity. This is a persistence failure, separate from both the immediately stale row price and the startup crash on malformed content.
- **empath** (confidence 0.97) — A failed write only matters to a shopper if they leave or reload the page before the cart is saved again. Keeping the in-memory cart editable is helpful, so this ranks below the restoration crash, the incorrect checkout amounts and the keyboard blocks. The backend finding is scoped to the supplied static-server setup because deployments can provide the endpoint separately.

Resolution: 1 add.

### Pass 3

- **skeptic** (confidence 0.99) — The visible error, focus visibility and focus continuity findings each have separate evidence. The stylesheet removes the focus indicator even before any removal, the remove handler replaces the focused node even if focus styling were repaired, and the validation code only marks a CSS class without adding text. The markup confirms email is the only unlabeled field and the order status paragraph is the only live region. DONE.
- **builder** (confidence 0.98) — The file anchors cover the actual decision points: the stock check before the merge, the missing repricing after removal, the raw subtotal passed to shipping, and the tax base and rounding on the next line. Those fixes can be reviewed independently with the verified examples. No wording or evidence change is needed. DONE.
- **dreamer** (confidence 0.98) — The order screen uses the same form and basket for an empty cart, an in-flight order and a completed order. The resulting defects are distinct because each transition lacks a different boundary: an orderable cart check, an in-flight submission guard and a completed state. The static setup and the empty response affect different stages of the API path. DONE.
- **empath** (confidence 0.97) — A shopper whose saved JSON has the wrong shape cannot initialize checkout. A shopper with a rejected saved line can continue but needs to know what disappeared. A shopper whose write fails sees the current change and only encounters stale quantities after reload. Those differences in reach and recovery support the current rankings. DONE.

Resolution: no deltas.

### Pass 4

- **skeptic** (confidence 0.99) — All originally present checkout files map to graded units and the final evidence anchors resolve to existing lines. I checked zero and over-limit quantities independently, and separated cents arithmetic from an invalid catalog lookup. No report claim depends on seeing a live backend or on assuming how a backend validates a submitted cart. DONE.
- **builder** (confidence 0.98) — Each issue names the implementation point that would change and cites the code that makes the outcome testable. The order failures cover deployment, response handling, concurrency and completion separately. The source-based accessibility findings cite the actual element, style or render update, so the distinction between local probes and browser testing is clear. DONE.
- **dreamer** (confidence 0.98) — Comparing the specification with the full cart lifecycle still shows one pattern: input checks often apply only to the immediate action, while the user relies on the resulting basket or order state. The merged line, saved basket and submitted basket all expose the difference. The review already records the separate effects at their source, and the catalog, formatting helper and icon do not expose another failure. DONE.
- **empath** (confidence 0.98) — The final priorities protect the paths with the highest cost to shoppers: placing an order with a keyboard, seeing correct amounts, avoiding duplicate requests and keeping the checkout usable after restoration. Silent storage failure remains a lower-priority issue because the shopper can continue with the current cart until a reload. DONE.

Resolution: no deltas.

## Ledger

33 deltas across 4 passes: 31 add, 2 edit.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 30 add, 2 edit | builder |
| 2 | 1 add | dreamer |
| 3 | no deltas | — |
| 4 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
