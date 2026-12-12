# Ponder — Checkout correctness and accessibility

`checkout-correctness-and-accessibility-2026-12-12` · lens **code** · status **converged** · 5 passes of a 7-pass budget · generated 2026-12-12T02:06:00.234Z

| | |
|---|---|
| Subject | Checkout correctness and accessibility |
| Lens | code — unit = file, 6 dimensions |
| Project | `$WS` |
| Passes | 5 run · min 2 · max 7 |
| Coverage | 1.00 — 14 of 14 files graded |
| Findings | 29 total · 29 open · 0 resolved · 0 deferred · 0 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.00 | 0.00 | 0.00 | 0.12 | 1 | 0.00 | 4 | continue (default) | continue |
| 3 | 1.00 | 0.03 | 0.07 | 0.00 | 0.03 | 0 | 0.00 | 4 | stop (converged) | continue |
| 4 | 1.00 | 0.00 | 0.00 | 0.00 | 0.03 | 1 | 0.00 | 4 | stop (converged) | continue |
| 5 | 1.00 | 0.00 | 0.00 | 0.00 | 0.01 | 2 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

- **Pass 3** — advice `stop` (converged), decided `continue`.
  > Field feedback and the visibility of required fields changed in this pass. Recheck those findings before closing.
- **Pass 4** — advice `stop` (converged), decided `continue`.
  > The prior pass added a visible-field issue. Complete two consecutive quiet passes under the skill's stopping rule.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.65 | — | — | Arithmetic boundaries, malformed persisted carts, and controls that fail during submission are likely places for defects. |
| 2 | 0.12 | 0.00 | 0.12 | Simulated form submissions should confirm pending, invalid and empty states. Catalogue key and shipping boundaries may warrant narrower wording. |
| 3 | 0.04 | 0.07 | 0.03 | The ledger should hold after checking evidence ranges, keyboard semantics and overlap between the quantity and pricing failures. |
| 4 | 0.03 | 0.00 | 0.03 | Native control semantics should support the revised field findings without changing the remaining results. |
| 5 | 0.01 | 0.00 | 0.01 | A final reconciliation of evidence and independent calculations should preserve this finding set. |

## Coverage

14 files enumerated, 14 graded.

## Findings

### src/totals.js `u10`
`src/totals.js`

- **f-0014** · must · score 1 · confidence 1.00 · effort s · correctness — Shipping eligibility uses the pre-discount subtotal
  Six honeys cost $50.94 and fall to $45.85 with SAVE10. Checkout still waives the $5.99 shipping charge.
  Evidence: `src/totals.js:16-19`, `src/catalog.js:4-4`, `SPEC.md:7-7`
  Do: Pass the discounted subtotal into shippingFor.

- **f-0015** · must · score 1 · confidence 1.00 · effort s · correctness — Shipping is included in the taxable amount
  One $3.99 oats with $5.99 shipping shows $0.79 tax. Tax on the merchandise alone is $0.32.
  Evidence: `src/totals.js:18-20`, `SPEC.md:8-8`
  Do: Compute tax from the discounted merchandise subtotal alone.

- **f-0016** · must · score 1 · confidence 1.00 · effort s · correctness — Tax is rounded down when the fraction should round up
  With FREESHIP, one $3.99 oats incurs 31.92 cents of tax. Checkout reports 31 cents instead of 32, even with shipping entirely removed.
  Evidence: `src/totals.js:7-7`, `src/totals.js:19-19`, `SPEC.md:8-8`
  Do: Round the tax half-up to the nearest cent.

### ui/checkout.html `u11`
`ui/checkout.html`

- **f-0017** · must · score 1 · confidence 1.00 · effort s · correctness — The email field loses its only visible prompt while typing
  The email input has a placeholder and no persistent visible label. After typing or autofill the shopper can no longer see what the field asks for.
  Evidence: `ui/checkout.html:30-36`, `SPEC.md:11-11`
  Do: Add a visible label associated with the email input.

- **f-0018** · must · score 1 · confidence 1.00 · effort s · correctness — Keyboard users cannot activate Place order
  Place order is a div with only a click listener. It is outside the tab sequence and the form has no submit button or submit handler.
  Evidence: `ui/checkout.html:28-39`, `ui/checkout.js:79-81`, `SPEC.md:11-11`
  Do: Use a native submit button and handle the form submit event.

- **f-0029** · could · score 2 · confidence 1.00 · effort xs · correctness — The form does not identify which fields are required visually
  Name and email are required and discount code is optional, but the visible field prompts do not communicate that distinction before the shopper submits.
  Evidence: `ui/checkout.html:28-36`, `ui/styles.css:27-42`
  Do: Identify required fields visibly or label the discount code as optional with a form-wide required-field instruction.

### ui/checkout.js `u12`
`ui/checkout.js`

- **f-0019** · must · score 1 · confidence 1.00 · effort s · correctness — Field errors are only a border color and are never announced
  Invalid submission adds a CSS class and returns. There is no adjacent explanation, programmatic invalid state, or screen-reader notification. The status region is updated only after a network request.
  Evidence: `ui/checkout.js:47-65`, `ui/checkout.js:73-75`, `ui/styles.css:40-42`, `ui/checkout.html:28-39`, `SPEC.md:11-11`
  Do: Provide associated inline error text, set aria-invalid, and announce the validation result.

- **f-0023** · must · score 1 · confidence 1.00 · effort s · state-and-concurrency — The same basket can be submitted repeatedly
  A second click before the first response sends another POST. After success the action remains enabled and both the cart and saved lines still represent the submitted basket.
  Evidence: `ui/checkout.js:55-75`, `ui/checkout.js:79-80`, `src/api.js:2-7`
  Do: Guard pending submissions and transition the basket out of its orderable state once accepted.

- **f-0021** · should · score 2 · confidence 1.00 · effort s · correctness — Removing an item discards keyboard focus
  The click handler rebuilds the whole list, detaching the focused button even when the same item still has units. Repeated keyboard removal requires navigating back to the list.
  Evidence: `ui/checkout.js:21-34`, `ui/checkout.js:36-39`
  Do: Preserve the active button or move focus to a surviving row action, with a fallback when the basket becomes empty.

- **f-0022** · should · score 2 · confidence 1.00 · effort s · correctness — Malformed email addresses can be submitted
  The form disables native validation, and the custom check accepts any nonblank value containing @, including two @ signs or a missing domain.
  Evidence: `ui/checkout.html:28-33`, `ui/checkout.js:58-72`
  Do: Use the email input validity state and surface its error next to the field.

- **f-0024** · should · score 2 · confidence 1.00 · effort s · correctness — An empty basket appears orderable for $0.00
  On a fresh visit or after the last removal, the summary has no item rows or empty-state message, shipping is forced to zero, and valid contact fields allow a POST with an empty lines array.
  Evidence: `ui/checkout.html:17-25`, `ui/checkout.js:23-25`, `ui/checkout.js:55-72`, `src/totals.js:14-15`, `SPEC.md:7-7`
  Do: Show an explicit empty state and prevent submission until the basket has an item.

- **f-0025** · should · score 2 · confidence 1.00 · effort s · error-handling — The discount field gives no feedback on whether a code applied
  An unknown code leaves totals unchanged and is forwarded in the order. A valid code updates ordinary summary text above the form, with no announcement of the discount or new total.
  Evidence: `ui/checkout.html:17-25`, `ui/checkout.html:35-39`, `ui/checkout.js:40-44`, `ui/checkout.js:67-72`, `ui/checkout.js:79-80`, `src/discount.js:7-14`
  Do: Provide visible and announced feedback after code entry, including the result and any change in the total.
  _Revised: p3 edit title, p3 edit detail, p3 edit recommendation, p3 edit evidence_

- **f-0026** · should · score 2 · confidence 1.00 · effort s · error-handling — Unavailable saved items disappear without an explanation
  When a saved SKU is gone or its requested quantity exceeds stock, checkout catches the error and silently drops the entire line. The shopper sees a different basket on return without being told what changed.
  Evidence: `ui/checkout.js:9-16`, `src/cart.js:17-20`, `src/inventory.js:4-7`
  Do: Tell the shopper which saved lines could not be restored and why.

- **f-0028** · should · score 2 · confidence 1.00 · effort s · state-and-concurrency — A later attempt can display the previous order result
  After a successful submission, clearing a required field and trying again leaves the old success message visible beside the invalid form. A retry after a network failure likewise leaves the previous failure visible throughout the pending request.
  Evidence: `ui/checkout.js:51-66`, `ui/checkout.js:73-75`
  Do: Clear obsolete outcomes when the order changes and announce the current attempt's validation or pending state.

### ui/styles.css `u14`
`ui/styles.css`

- **f-0020** · must · score 1 · confidence 1.00 · effort s · correctness — Keyboard focus is invisible on Remove one
  The global focus rule suppresses the outline on every control. Only inputs receive a replacement indicator, so the basket buttons lose their visible keyboard focus.
  Evidence: `ui/styles.css:44-50`, `ui/checkout.js:28-31`, `SPEC.md:11-11`
  Do: Restore the native focus ring or supply a visible focus-visible style on every interactive control.

### src/cart.js `u4`
`src/cart.js`

- **f-0004** · must · score 1 · confidence 1.00 · effort s · boundary-conditions — Zero is accepted as a line quantity
  Adding zero creates a cart line. Removing one then leaves a quantity of −1 because removal only drops a line that reaches exactly zero.
  Evidence: `src/cart.js:12-17`, `src/cart.js:26-26`, `src/cart.js:34-35`, `SPEC.md:4-4`
  Do: Reject an addition below one before creating or changing a line.

- **f-0005** · must · score 1 · confidence 1.00 · effort s · correctness — Repeated additions can exceed available stock
  Eight coffees followed by one more produce a nine-unit line against stock of eight. The stock check only sees the increment.
  Evidence: `src/cart.js:20-24`, `src/inventory.js:4-7`, `src/catalog.js:6-6`, `SPEC.md:9-9`
  Do: Check the proposed line quantity against stock before committing it.

- **f-0006** · must · score 1 · confidence 1.00 · effort s · boundary-conditions — Repeated additions can exceed 99 even with sufficient stock
  With oats restocked to 120, adding 99 and then one produces a line of 100. The maximum applies only to each increment.
  Evidence: `src/cart.js:12-23`, `src/inventory.js:10-15`, `SPEC.md:4-4`
  Do: Validate the resulting line quantity against the 99-unit limit before changing it.

- **f-0007** · must · score 1 · confidence 1.00 · effort s · correctness — Removing one unit leaves the old price on a surviving line
  Removing one of two $3.99 oats leaves one oat with a $7.98 line total. Both the displayed line and the subtotal use that stale value.
  Evidence: `src/cart.js:31-40`, `ui/checkout.js:27-34`, `SPEC.md:10-10`
  Do: Recompute the surviving line total from its updated quantity and unit price.

- **f-0008** · should · score 2 · confidence 1.00 · effort s · boundary-conditions — An inherited catalogue key can turn the order total into NaN
  A saved line with SKU constructor and quantity one passes the product and stock checks. Its missing price produces NaN, which propagates to the order summary.
  Evidence: `src/cart.js:18-26`, `src/catalog.js:3-9`, `src/inventory.js:4-7`, `ui/checkout.js:10-14`, `src/format.js:4-7`
  Do: Require a string SKU naming an own catalogue entry before accepting a line.

### src/discount.js `u6`
`src/discount.js`

- **f-0010** · must · score 1 · confidence 1.00 · effort s · correctness — Discount codes reject valid case and spacing variants
  Both discount paths use the unmodified input as a key. Typing “ save10 ” or “ freeship ” loses the benefit promised by the specification.
  Evidence: `src/discount.js:7-14`, `src/discount.js:20-21`, `SPEC.md:6-6`
  Do: Trim and uppercase the code once for both rule lookups.

### src/storage.js `u9`
`src/storage.js`

- **f-0013** · must · score 1 · confidence 1.00 · effort s · error-handling — Malformed saved cart data can stop checkout from initializing
  Valid JSON such as null, {} or [null] escapes the storage fallback. The checkout iterator or its destructuring throws before the per-line catch, so rendering and event setup never run.
  Evidence: `src/storage.js:13-19`, `ui/checkout.js:9-16`, `ui/checkout.js:79-81`
  Do: Validate the array and its entries before destructuring, preserving any usable entries.

### src/api.js `u3`
`src/api.js`

- **f-0003** · should · score 2 · confidence 1.00 · effort s · error-handling — A successful order with an empty response is shown as failed
  An HTTP 204 passes the success check, then res.json() throws. Checkout tells the shopper to retry an order the server already accepted.
  Evidence: `src/api.js:8-9`, `ui/checkout.js:67-75`
  Do: Handle bodyless success explicitly. The checkout caller only needs to know that the request succeeded.

### README.md `u1`
`README.md`

- **f-0001** · note · score 4 · confidence 1.00 · effort xs · correctness — README identifies the checkout entry point
  The README identifies the static page, the pricing modules, and the authoritative requirements.
  Evidence: `README.md:4-10`
  Do: Retain the documented behavior.

### ui/icons/basket.svg `u13`
`ui/icons/basket.svg`

- **f-0027** · note · score 4 · confidence 1.00 · effort xs · correctness — The basket icon is correctly decorative
  The adjacent header text identifies the basket, and the SVG image has an empty alternative so the text is announced once.
  Evidence: `ui/icons/basket.svg:2-2`, `ui/checkout.html:11-14`
  Do: Retain the documented behavior.

### SPEC.md `u2`
`SPEC.md`

- **f-0002** · note · score 4 · confidence 1.00 · effort xs · correctness — Eight requirements define the review scope
  The specification supplies explicit quantity, stock, pricing and form criteria.
  Evidence: `SPEC.md:4-11`
  Do: Retain the documented behavior.

### src/catalog.js `u5`
`src/catalog.js`

- **f-0009** · note · score 4 · confidence 1.00 · effort xs · correctness — Catalogue prices and stock use integer units
  All five products define integer cent prices and whole stock quantities.
  Evidence: `src/catalog.js:3-9`
  Do: Retain the documented behavior.

### src/format.js `u7`
`src/format.js`

- **f-0011** · note · score 4 · confidence 1.00 · effort xs · correctness — Integer cent amounts display with two decimal places
  The formatter separates whole dollars and pads the remaining cents, including for negative inputs.
  Evidence: `src/format.js:4-8`
  Do: Retain the documented behavior.

### src/inventory.js `u8`
`src/inventory.js`

- **f-0012** · note · score 4 · confidence 1.00 · effort xs · correctness — The stock helper rejects requested quantities above its supplied stock
  The repeated-addition defect is recorded at the caller that selects the quantity to check. The helper correctly compares the quantity it receives.
  Evidence: `src/inventory.js:4-7`
  Do: Retain the documented behavior.

## Retracted

Nothing was retracted.

## Deliberation

### Pass 1

- **skeptic** (confidence 0.99) — The $3.99 oats with free shipping isolates the rounding error. Charging shipping on that same basket separately demonstrates the incorrect tax base.
- **builder** (confidence 0.99) — The cart caller chooses the stock-check argument. Restocking to 120 isolates the 99-unit rule from physical stock availability.
- **dreamer** (confidence 0.99) — The status text survives a later validation failure because clearErrors only removes CSS classes. An earlier success can therefore be displayed for a newly rejected attempt.
- **empath** (confidence 0.99) — The focus outline and focused-node lifetime are independent. Restoring the outline alone would still leave a keyboard shopper without the active removal control after a redraw.

Resolution: 1 add (plus 27 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.99) — The shipping helper itself charges 599 at 4999 and zero at 5000. All tested legitimate single-SKU carts produce integer cents. The tax and threshold findings identify the responsible expressions in orderTotals.
- **builder** (confidence 0.99) — The UI handler check got two POSTs before either response, retained saved oats after success, and accepted an empty lines array. The failure on an empty HTTP 204 body also reproduces independently in sendOrder.
- **dreamer** (confidence 0.99) — A saved out-of-stock coffee line was skipped while the valid oats line rendered, with an empty status. A null entry instead aborts initialization at destructuring, so those are distinct recovery failures.
- **empath** (confidence 0.99) — The prior success message remained after submitting a blank required name. The remove control was replaced even for a surviving row. Both user-facing consequences have separate evidence from the CSS outline rule.

Resolution: no deltas.

### Pass 3

- **skeptic** (confidence 0.99) — The price formatter and percentage discount preserve cent units on valid data. Comparing separately tested stock and quantity limits, and separately tested tax base and rounding, confirms that each pair covers independent failures.
- **builder** (confidence 0.99) — All 76 evidence ranges resolve in the supplied files. Form inputs have a focus border, while the native removal buttons have their outline removed and no replacement rule.
- **dreamer** (confidence 0.99) — The order summary precedes the code field. On a valid code change only ordinary text in that earlier summary is updated, leaving a screen-reader user without feedback at the field. This also belongs in the existing finding about silent discount feedback.
- **empath** (confidence 0.99) — The native required attributes communicate requirements to accessibility APIs, but the three visible field prompts give sighted shoppers no advance indication which entries are mandatory. This is distinct from missing labels and from errors after submission.

Resolution: 1 add, 1 edit.

### Pass 4

- **skeptic** (confidence 0.99) — Only the result paragraph has role=status. The summary has headings and named text, but changing its text while the code input retains focus has no implemented announcement. The ledger describes this mechanism.
- **builder** (confidence 0.99) — The name and code labels use ordinary label elements. The email element separately needs a persistent label. Adding a visible indication for required fields would solve a different task.
- **dreamer** (confidence 0.99) — There is no second discount feedback handler. The input triggers render and submitting forwards the unmodified code. A single finding captures missing feedback for recognized and unknown codes.
- **empath** (confidence 0.99) — Requiredness is conveyed by native attributes. The finding explicitly limits the missing cue to sighted users and ranks it below the keyboard submission and validation barriers.

Resolution: no deltas.

### Pass 5

- **skeptic** (confidence 0.99) — One $2.75 lentils has exactly 22 cents of merchandise tax, yet checkout shows 69 cents with standard shipping. Free shipping on $3.99 oats isolates the separate rounding bug. No additional pricing defect emerged.
- **builder** (confidence 0.99) — All 80 evidence ranges resolve in the workspace. The ledger reconciles the 14 product files, 23 defects and six coverage notes.
- **dreamer** (confidence 0.99) — Six jars of honey with SAVE10 total $49.51 in the code and $55.51 under the written rules. The two existing rules on discounted shipping eligibility and nearest-cent tax account for that whole gap.
- **empath** (confidence 0.99) — The evidence distinguishes missing field instructions, error announcements, keyboard submission and removal focus. The HTTP finding describes a 204 response specifically and the duplicate-submission finding claims multiple client requests.

Resolution: no deltas.

## Ledger

30 deltas across 5 passes: 29 add, 1 edit.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 28 add | dreamer |
| 2 | no deltas | — |
| 3 | 1 add, 1 edit | builder, dreamer |
| 4 | no deltas | — |
| 5 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
