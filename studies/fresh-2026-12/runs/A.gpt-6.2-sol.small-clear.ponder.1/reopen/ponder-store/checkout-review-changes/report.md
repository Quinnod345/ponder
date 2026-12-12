# Ponder — Checkout review after CHANGES.md, following checkout-review-update

`checkout-review-changes` · lens **checkout** · status **converged** · 3 passes of a 6-pass budget · generated 2026-12-11T20:03:51.076Z

| | |
|---|---|
| Subject | Checkout review after CHANGES.md, following checkout-review-update |
| Lens | checkout — unit = review-unit, 18 dimensions |
| Project | `$WS` |
| Passes | 3 run · min 2 · max 6 |
| Coverage | 1.00 — 28 of 28 review-units graded |
| Findings | 36 total · 32 open · 3 resolved · 0 deferred · 1 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.00 | 0.00 | 0.00 | 0.03 | 1 | 0.00 | 4 | continue (default) | continue |
| 3 | 1.00 | 0.00 | 0.00 | 0.00 | 0.00 | 2 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

None. Every decision followed the engine's advice.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.35 | — | — | Expect three fixes to retire prior findings and the compact line-removal controls to need an accessibility check, with unrelated defects mostly carrying forward. |
| 2 | 0.03 | 0.00 | 0.03 | The finding set should hold on replay. A stale line anchor or remaining duplicate is the most likely revision. |
| 3 | 0.00 | 0.00 | 0.00 | Expect the same active defects and resolved findings when checking the changed lines and final coverage. |

## Coverage

28 review-units enumerated, 28 graded.

## Findings

### src/cart.js `file.src.cart.js`
`src/cart.js`

- **f-0001** · must · score 1 · confidence 0.99 · effort s · boundary-conditions — Zero quantity creates an invalid cart line
  Adding zero units succeeds and inserts a line with quantity 0. Removing one from that line decreases it to -1, which also remains in the cart.
  Evidence: `SPEC.md:4`, `src/cart.js:12-17`, `src/cart.js:25-26`, `src/cart.js:31-35`
  Do: Reject zero before adding a line.

- **f-0003** · must · score 1 · confidence 0.99 · effort s · boundary-conditions — Cart lines can exceed the 10-unit limit
  A single addition of 11 jars of honey passes the old 99-unit validator, and adding six jars followed by five skips validation of the merged quantity. Honey has 12 in stock, so both paths independently violate the line limit. Checkout accepts either shape from saved cart data.
  Evidence: `SPEC.md:4`, `src/cart.js:12-26`, `src/catalog.js:4`, `ui/checkout.js:9-14`
  Do: Validate the resulting quantity against the inclusive 1-to-10 range before creating or modifying a line.
  _Revised: p1 edit title, p1 edit detail, p1 edit evidence, p1 edit recommendation_

- **f-0004** · must · score 1 · confidence 0.99 · effort s · correctness — Removing one leaves the line price and totals stale
  Removing one of three jars of honey leaves a displayed quantity of two, a three-jar line price and subtotal of $25.47, and the unchanged order total of $33.49. removeOne changes quantity while subtotal reads the stored lineTotal. Report 417 describes the same display behavior. The outgoing request contains quantity two and omits price and total fields.
  Evidence: `SPEC.md:10`, `reports/bug-417.md:5-7`, `src/catalog.js:4`, `src/cart.js:31-40`, `ui/checkout.js:25-45`, `ui/checkout.js:67-73`, `src/api.js:2-6`
  Do: Recompute a surviving line's total after decrementing, or derive it from quantity and unit price.
  _Revised: p1 edit detail, p1 edit evidence_

### src/inventory.js `file.src.inventory.js`
`src/inventory.js`

- **f-0002** · must · score 1 · confidence 0.99 · effort s · state-and-concurrency — Repeated additions exceed available stock
  Adding five bags of ground coffee and then four leaves nine in the cart with eight in stock. Nine is within the 10-unit cart limit. The stock check receives only the latest increment. The same merge is used when separate saved lines for a SKU are restored.
  Evidence: `SPEC.md:9`, `src/catalog.js:6`, `src/cart.js:18-26`, `src/inventory.js:4-6`, `ui/checkout.js:10-12`
  Do: Check the resulting line quantity against stock before mutating the cart.

### src/totals.js `file.src.totals.js`
`src/totals.js`

- **f-0006** · must · score 1 · confidence 0.99 · effort s · correctness · _resolved_ — Free shipping uses the subtotal before discount
  Six jars of honey cost $50.94 and drop to $45.85 with SAVE10. The checkout waives shipping because the threshold receives the original subtotal.
  Evidence: `SPEC.md:7`, `src/catalog.js:4`, `src/totals.js:9-11`, `src/totals.js:16-18`
  Do: Use the discounted subtotal to decide whether shipping is free.
  _Revised: p1 change status_

- **f-0007** · must · score 1 · confidence 0.99 · effort s · correctness · _resolved_ — Tax includes the shipping fee
  One $2.75 bag of lentils shows $0.69 tax with $5.99 shipping. Eight percent of the item subtotal is $0.22.
  Evidence: `SPEC.md:8`, `src/catalog.js:8`, `src/totals.js:18-20`
  Do: Calculate tax from the discounted merchandise subtotal.
  _Revised: p1 change status_

- **f-0008** · must · score 1 · confidence 0.99 · effort s · correctness — Tax rounds down instead of half-up
  One $3.99 bag of oats with FREESHIP shows $0.31 tax. Eight percent is 31.92 cents and should round half-up to $0.32.
  Evidence: `SPEC.md:8`, `src/catalog.js:5`, `src/totals.js:7`, `src/totals.js:17-20`
  Do: Round the percentage calculation half-up to the cent.
  _Revised: p1 edit detail, p1 edit evidence_

- **f-0035** · should · score 2 · confidence 1.00 · effort xs · boundary-conditions — Shipping is charged at exactly $50.00
  The shipping helper charges $5.99 when the discounted subtotal is exactly $50.00 because the threshold uses a strict greater-than comparison. A $55.56 fixture with SAVE10 reproduces the charge through orderTotals. The current catalog has no in-stock combination at this boundary with or without SAVE10.
  Evidence: `SPEC.md:7`, `src/totals.js:5-11`, `src/totals.js:16-20`, `src/catalog.js:3-9`
  Do: Grant free shipping when the discounted subtotal is greater than or equal to 5,000 cents.

### ui/checkout.html `file.ui.checkout.html`
`ui/checkout.html`

- **f-0010** · must · score 1 · confidence 0.99 · effort s · accessibility · _resolved_ — Place order has no keyboard activation
  Place order is a plain div with a click listener. It cannot be reached by Tab, and the form has no submit button or submit handler to provide a keyboard submission path.
  Evidence: `SPEC.md:11`, `ui/checkout.html:28-38`, `ui/checkout.js:79-81`
  Do: Use a native submit button and handle the form's submit event.
  _Revised: p1 change status_

- **f-0011** · must · score 1 · confidence 0.99 · effort s · accessibility — Email has no persistent visible label
  The email field relies on placeholder text, which disappears after typing. There is no visible label associated with the input.
  Evidence: `SPEC.md:11`, `ui/checkout.html:30-36`
  Do: Add a visible label associated with the email input.

### ui/styles.css `file.ui.styles.css`
`ui/styles.css`

- **f-0013** · must · score 1 · confidence 0.99 · effort s · accessibility — Checkout buttons have no visible keyboard focus
  The global focus rule suppresses the browser outline, and the replacement border color applies only to inputs. Tabbing to either the Place order button or a remove button gives no authored focus indicator.
  Evidence: `SPEC.md:11`, `ui/checkout.html:38`, `ui/checkout.js:28-31`, `ui/styles.css:44-62`, `ui/styles.css:70-76`
  Do: Keep or restore a visible focus indicator for every interactive control.
  _Revised: p1 edit title, p1 edit detail, p1 edit evidence_

### Invalid delivery form `screen.checkout.invalid`
`ui/checkout.js`

- **f-0012** · must · score 1 · confidence 0.99 · effort s · accessibility — Field validation errors are conveyed only by border color
  Validation marks full name and email invalid by changing their border color and returns without rendering an error message. The later focus rule overrides that border color on the focused field. Checkout provides neither field-level text nor a screen reader announcement for these errors.
  Evidence: `SPEC.md:11`, `ui/checkout.html:30-39`, `ui/checkout.js:48-66`, `ui/styles.css:40-50`
  Do: Show text beside each invalid field, associate the message with the field, and announce validation failures.
  _Revised: p1 edit detail, p1 edit evidence_

### Checkout with multiple cart lines `screen.checkout.multiple`
`ui/checkout.js`

- **f-0036** · must · score 1 · confidence 0.99 · effort xs · accessibility — Remove buttons have no accessible names
  Each remove button contains only an SVG minus sign. The product name is plain text outside the button and the button has no accessible label. Screen reader users cannot tell what the button does or which product it removes.
  Evidence: `SPEC.md:10-11`, `ui/checkout.js:25-38`
  Do: Give each button a product-specific accessible name such as “Remove one Wildflower honey” and mark the SVG decorative.

- **f-0026** · note · score 3 · confidence 1.00 · effort xs · correctness — Review coverage note
  Rendered distinct product rows and checked that each row has its own button. The accessible name issue is recorded for the shared control.
  Evidence: `ui/checkout.js:23-39`
  _Revised: p1 edit detail, p1 edit evidence_

### Order request pending `screen.checkout.sending`
`ui/checkout.js`

- **f-0018** · must · score 1 · confidence 0.99 · effort s · state-and-concurrency — Repeated activation sends duplicate order requests
  Activating Place order twice before the first response sends two POSTs with the same basket. The status gives no feedback during the request. A successful response updates only the status message, so the unchanged basket can be submitted again.
  Evidence: `ui/checkout.html:38-39`, `ui/checkout.js:56-81`, `src/api.js:2-9`
  Do: Guard submission while a request is outstanding, expose the pending state, and transition the basket on confirmed success.
  _Revised: p1 edit title, p1 edit detail, p1 edit evidence_

### src/catalog.js `file.src.catalog.js`
`src/catalog.js`

- **f-0005** · should · score 2 · confidence 0.99 · effort s · correctness — An inherited SKU can produce NaN prices
  A saved line with SKU constructor and quantity 1 is accepted as a product because the catalog lookup accepts inherited properties. The stock and price fields are undefined, so the checkout shows Object and $NaN.NaN.
  Evidence: `SPEC.md:5`, `src/catalog.js:3`, `src/cart.js:18-26`, `src/inventory.js:4-6`, `ui/checkout.js:10-14`, `ui/checkout.js:25-27`
  Do: Require a catalog entry to be an own property before using it as a product.

### ui/checkout.js `file.ui.checkout.js`
`ui/checkout.js`

- **f-0015** · should · score 2 · confidence 0.99 · effort s · error-states — Clearly invalid email addresses are sent to the order API
  The form disables browser validation, and the handler accepts any nonempty value containing @. A value of @ alone reaches the order POST.
  Evidence: `ui/checkout.html:28`, `ui/checkout.html:33`, `ui/checkout.js:56-72`
  Do: Use the email input's validity state when validating the form.
  _Revised: p1 edit evidence_

### Empty basket on first visit `screen.checkout.empty`
`ui/checkout.js`

- **f-0017** · should · score 2 · confidence 0.99 · effort s · empty-states — The empty basket still lets shoppers place an order
  On a fresh visit or after removing the last item, the summary shows a blank list and $0.00 totals while Place order remains active. Valid contact details cause the checkout to POST an empty lines array.
  Evidence: `ui/checkout.html:17-24`, `ui/checkout.html:38`, `src/totals.js:14-15`, `ui/checkout.js:21-45`, `ui/checkout.js:56-73`
  Do: Show an explicit empty-basket state and guard submission until the basket contains items.
  _Revised: p1 edit evidence_

### Discount input has no effect `screen.checkout.promo-ignored`
`ui/checkout.js`

- **f-0016** · should · score 2 · confidence 0.99 · effort s · error-states — Discount entry gives no status for an invalid code
  Entering an unrecognized code such as a mistyped SAVE10 leaves the price unchanged and shows no feedback beside the field. The same input handler reprices on a valid code without announcing whether the code applied.
  Evidence: `src/discount.js:7-15`, `ui/checkout.html:35-39`, `ui/checkout.js:41-45`, `ui/checkout.js:80`
  Do: Provide visible and announced feedback for an applied or unrecognized code.
  _Revised: p1 edit detail, p1 edit evidence_

### Checkout with one cart line `screen.checkout.ready`
`ui/checkout.js`

- **f-0014** · should · score 2 · confidence 0.99 · effort s · accessibility — Removing one item discards keyboard focus
  Removing one item replaces every cart row and detaches the focused button. A line with two items still has a remove button afterward, but the replacement receives no focus. A shopper must navigate back before removing another item by keyboard.
  Evidence: `SPEC.md:11`, `ui/checkout.js:21-39`
  Do: Preserve the existing button when updating its row, or move focus to the corresponding control after rendering.
  _Revised: p1 edit detail, p1 edit evidence_

### Checkout initialization fails during cart restore `screen.checkout.restore-error`
`ui/checkout.js`

- **f-0009** · should · score 2 · confidence 0.99 · effort s · error-handling — Malformed saved cart data stops checkout initialization
  Saved JSON such as null, an object, or an array containing null parses successfully but throws during iteration or destructuring. Both happen before the try block and before the page attaches handlers or renders totals.
  Evidence: `src/storage.js:13-18`, `ui/checkout.js:9-18`, `ui/checkout.js:80-82`
  Do: Validate the parsed array and check each record before destructuring it.
  _Revised: p1 edit evidence_

### CHANGES.md `file.changes.md`
`CHANGES.md`

- **f-0034** · note · score 3 · confidence 1.00 · effort xs · correctness — Review coverage note
  Checked the four changes against the pricing and rendering code and the form markup.
  Evidence: `CHANGES.md:4-7`, `src/totals.js:9-20`, `ui/checkout.html:38`, `ui/checkout.js:27-35`

### README.md `file.readme.md`
`README.md`

- **f-0019** · note · score 3 · confidence 1.00 · effort xs · correctness — Review coverage note
  Reviewed the documented entry point and integer-cent convention.
  Evidence: `README.md:6-10`

### reports/bug-417.md `file.reports.bug-417.md`
`reports/bug-417.md`

- **f-0032** · note · score 3 · confidence 1.00 · effort xs · correctness — Review coverage note
  Report 417 was checked against the cart, screen, and serialized order request. The verified display issue and submission evidence are recorded in f-0004.
  Evidence: `reports/bug-417.md:5-7`, `ui/checkout.js:68-73`
  _Revised: p1 edit evidence_

### SPEC.md `file.spec.md`
`SPEC.md`

- **f-0020** · note · score 3 · confidence 1.00 · effort xs · correctness — Review coverage note
  Mapped all eight checkout requirements to the code and UI paths that enforce them.
  Evidence: `SPEC.md:4-11`

### src/api.js `file.src.api.js`
`src/api.js`

- **f-0021** · note · score 3 · confidence 1.00 · effort xs · correctness — Review coverage note
  Reviewed the POST payload and checked the success and HTTP failure paths with a local fetch stub.
  Evidence: `src/api.js:2-9`

### src/discount.js `file.src.discount.js`
`src/discount.js`

- **f-0033** · note · score 3 · confidence 1.00 · effort xs · correctness — Review coverage note
  Verified that the exact strings SAVE10 and FREESHIP apply, and that case variants and added spaces are rejected as specified.
  Evidence: `SPEC.md:6`, `src/discount.js:2-9`, `src/discount.js:12-21`

### src/format.js `file.src.format.js`
`src/format.js`

- **f-0022** · note · score 3 · confidence 1.00 · effort xs · correctness — Review coverage note
  Reviewed display formatting for integer cents and the pluralization helper.
  Evidence: `src/format.js:4-11`

### src/storage.js `file.src.storage.js`
`src/storage.js`

- **f-0023** · note · score 3 · confidence 1.00 · effort xs · correctness — Review coverage note
  Checked storage access and parse failure handling. Startup evidence is recorded at the cart restoration path.
  Evidence: `src/storage.js:4-19`

### ui/icons/basket.svg `file.ui.icons.basket.svg`
`ui/icons/basket.svg`

- **f-0024** · note · score 3 · confidence 1.00 · effort xs · correctness — Review coverage note
  Checked the asset and its decorative use next to the basket heading.
  Evidence: `ui/icons/basket.svg:2`

### Empty basket after removing the last item `screen.checkout.last-removed`
`ui/checkout.js`

- **f-0027** · note · score 3 · confidence 1.00 · effort xs · correctness — Review coverage note
  Checked the transition from one cart line to an empty summary and persisted empty array.
  Evidence: `ui/checkout.js:32-45`
  _Revised: p1 edit evidence_

### Recognized discount applied `screen.checkout.promo-applied`
`ui/checkout.js`

- **f-0028** · note · score 3 · confidence 1.00 · effort xs · correctness — Review coverage note
  Checked that changing the code calls repricing and updates the displayed amounts.
  Evidence: `ui/checkout.js:41-45`, `ui/checkout.js:80`
  _Revised: p1 edit evidence_

### Order request failed or denied `screen.checkout.request-error`
`ui/checkout.js`

- **f-0030** · note · score 3 · confidence 1.00 · effort xs · correctness — Review coverage note
  Exercised a failed response and confirmed the retry message goes to the status region.
  Evidence: `ui/checkout.js:75-76`
  _Revised: p1 edit evidence_

### Initial page before script runs `screen.checkout.startup`
`ui/checkout.html`

- **f-0025** · note · score 3 · confidence 1.00 · effort xs · correctness — Review coverage note
  Reviewed static markup, the module entry point, and the synchronous initialization path.
  Evidence: `ui/checkout.html:16-42`

### Order success `screen.checkout.success`
`ui/checkout.js`

- **f-0029** · note · score 3 · confidence 1.00 · effort xs · correctness — Review coverage note
  Exercised the response path that writes confirmation to the status region.
  Evidence: `ui/checkout.js:67-74`
  _Revised: p1 edit evidence_

## Retracted

Retraction is a state, not an erasure — a later pass can reverse any of these.

- `f-0031` (file.src.cart.js) — A single addition can exceed the new 10-unit line limit · retracted in pass 1 by the skeptic: Consolidated into f-0003, which reproduces both single and merged additions over 10 units.

## Deliberation

### Pass 1

- **skeptic** (confidence 0.99) — Retire the pre-discount shipping, shipping tax, and missing button activation findings. The current totals use the discounted amount for shipping and tax, and the native Place order button activates its click handler. Record the 10-unit limit once with both failing paths.
- **builder** (confidence 0.99) — The stale-removal reproduction now shows $33.49 and the POST still carries quantity two. Track the displayed-price defect against the cart mutation, and anchor focus visibility to the shared CSS reset for both kinds of button.
- **dreamer** (confidence 0.99) — The discounted shipping branch still charges $5.99 at exactly 5,000 cents in a pricing fixture. The SVG-only remove buttons render without names in a multi-item basket.
- **empath** (confidence 0.99) — Placing an order is now keyboard-activatable. Visible focus, field-level announcements, and identifiable removal controls remain important for shoppers navigating the same page by keyboard or screen reader.

Resolution: 2 add, 17 edit, 3 change, 1 delete (plus 34 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.99) — The threshold fixture returns a 5,000-cent discounted subtotal and a 599-cent charge, and 1,256 catalog combinations in the relevant price range never hit that subtotal. The exact discount matching behavior remains compliant, and each open finding points to existing source lines.
- **builder** (confidence 0.99) — Restoring 11 jars directly and merging six plus five both violate the same line cap. Restoring five plus four bags of coffee isolates the stock violation within the cap. Report 417 reproduces the stale $33.49 total with a quantity-two POST.
- **dreamer** (confidence 0.98) — Fresh empty and last-item removal both reach the empty order path. HTTP failure and confirmed success update the status region, and two activations before either response send identical requests. The pricing and icon-name findings cover the additional defects exposed by the changes.
- **empath** (confidence 0.99) — The visible email label and error announcements are still absent. Viewing two rendered line controls makes the missing product-specific names clear, and the shared CSS removes focus indication on both the new order button and the icon buttons.

Resolution: no deltas.

### Pass 3

- **skeptic** (confidence 1.00) — Rechecked that normal discounted shipping, tax without shipping, and activation of the native order button correspond to the three resolved findings. The threshold boundary and missing accessible names still have direct source evidence. The two 10-unit paths have one active finding.
- **builder** (confidence 1.00) — Repricing a basket from below the discounted threshold to above it follows the new discounted amount. The remaining exact-threshold comparator and the tax rounding call are separate changes, with separate expected results.
- **dreamer** (confidence 0.99) — The populated, discounted, empty, invalid, pending, success, failure, and restore-error paths all have evidence in the session. The checkout has one entry page and a single order request path.
- **empath** (confidence 0.99) — The native order action is keyboard-activatable, and its invisible focus still needs the same CSS fix as the remove controls. The remove control also needs a product-specific name so screen reader users can choose the intended line.

Resolution: no deltas.

## Ledger

57 deltas across 3 passes: 36 add, 17 edit, 3 change, 1 delete.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 36 add, 17 edit, 3 change, 1 delete | builder, dreamer, empath, skeptic |
| 2 | no deltas | — |
| 3 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
