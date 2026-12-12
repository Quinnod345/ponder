# Ponder — Checkout correctness, UX, and accessibility against SPEC.md

`checkout-review` · lens **checkout** · status **converged** · 3 passes of a 6-pass budget · generated 2026-12-11T19:49:44.320Z

| | |
|---|---|
| Subject | Checkout correctness, UX, and accessibility against SPEC.md |
| Lens | checkout — unit = review-unit, 18 dimensions |
| Project | `$WS` |
| Passes | 3 run · min 2 · max 6 |
| Coverage | 1.00 — 26 of 26 review-units graded |
| Findings | 31 total · 31 open · 0 resolved · 0 deferred · 0 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.00 | 0.03 | 0.00 | 0.03 | 0 | 0.00 | 4 | continue (default) | continue |
| 3 | 1.00 | 0.00 | 0.00 | 0.00 | 0.01 | 1 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

None. Every decision followed the engine's advice.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.45 | — | — | The first read will likely find discrepancies where UI inputs meet the cart, pricing, persistence, and payment modules. |
| 2 | 0.06 | 0.03 | 0.03 | The concrete cases will likely hold. The second pass may refine how promo feedback or pending submission is described. |
| 3 | 0.01 | 0.00 | 0.01 | The final check of anchors and user-visible outcomes will likely leave the findings unchanged. |

## Coverage

26 review-units enumerated, 26 graded.

## Findings

### src/cart.js `file.src.cart.js`
`src/cart.js`

- **f-0001** · must · score 1 · confidence 0.99 · effort s · boundary-conditions — Zero quantity creates an invalid cart line
  Adding zero units succeeds and inserts a line with quantity 0. Removing one from that line decreases it to -1, which also remains in the cart.
  Evidence: `SPEC.md:4`, `src/cart.js:12-17`, `src/cart.js:25-26`, `src/cart.js:31-35`
  Do: Reject zero before adding a line.

- **f-0003** · must · score 1 · confidence 0.99 · effort s · boundary-conditions — Repeated additions exceed the 99-unit limit
  After restocking a product to at least 100 units through the inventory module, adding 99 and then one leaves a line with quantity 100. Each increment passes its own quantity check.
  Evidence: `SPEC.md:4`, `src/cart.js:12-24`, `src/inventory.js:10-15`
  Do: Check the proposed line quantity against the 99-unit maximum before adding it.

- **f-0004** · must · score 1 · confidence 0.99 · effort s · correctness — Removing one leaves the line price and totals stale
  Two bags of oats cost $7.98. After Remove one, the remaining line still costs $7.98 because removeOne changes only the quantity and subtotal sums cached line totals.
  Evidence: `SPEC.md:10`, `src/catalog.js:5`, `src/cart.js:31-40`, `ui/checkout.js:27`, `ui/checkout.js:31-44`
  Do: Recompute a surviving line's total after decrementing, or derive it from quantity and unit price.

### src/discount.js `file.src.discount.js`
`src/discount.js`

- **f-0006** · must · score 1 · confidence 0.99 · effort s · correctness — Discount codes require exact casing and spacing
  The direct lookup rejects `save10` and ` SAVE10 `, as well as lower-case `freeship`, even though the specification accepts these forms.
  Evidence: `SPEC.md:6`, `src/discount.js:2-9`, `ui/checkout.js:40`, `ui/checkout.js:70`
  Do: Trim and normalize codes before lookup and use the same normalized code when submitting.

### src/inventory.js `file.src.inventory.js`
`src/inventory.js`

- **f-0002** · must · score 1 · confidence 0.99 · effort s · state-and-concurrency — Repeated additions exceed available stock
  Adding seven jars of honey and then six leaves 13 in the basket with 12 in stock. The check receives the increment before the existing quantity is added. Restoring separate saved lines for the same SKU follows the same path.
  Evidence: `SPEC.md:9`, `src/catalog.js:4`, `src/cart.js:18-26`, `src/inventory.js:4-6`, `ui/checkout.js:10-12`
  Do: Check the resulting line quantity against stock before mutating the cart.

### src/totals.js `file.src.totals.js`
`src/totals.js`

- **f-0007** · must · score 1 · confidence 0.99 · effort s · correctness — Free shipping uses the subtotal before discount
  Six jars of honey cost $50.94 and drop to $45.85 with SAVE10. The checkout waives shipping because the threshold receives the original subtotal.
  Evidence: `SPEC.md:7`, `src/catalog.js:4`, `src/totals.js:9-11`, `src/totals.js:16-18`
  Do: Use the discounted subtotal to decide whether shipping is free.

- **f-0008** · must · score 1 · confidence 0.99 · effort s · correctness — Tax includes the shipping fee
  One $2.75 bag of lentils shows $0.69 tax with $5.99 shipping. Eight percent of the item subtotal is $0.22.
  Evidence: `SPEC.md:8`, `src/catalog.js:8`, `src/totals.js:18-20`
  Do: Calculate tax from the discounted merchandise subtotal.

- **f-0009** · must · score 1 · confidence 0.99 · effort s · correctness — Tax rounds down instead of half-up
  One $3.99 bag of oats with FREESHIP shows $0.31 tax. Eight percent is 31.92 cents and should round to $0.32.
  Evidence: `SPEC.md:8`, `src/catalog.js:5`, `src/totals.js:19`
  Do: Round the percentage calculation half-up to the cent.

### ui/checkout.html `file.ui.checkout.html`
`ui/checkout.html`

- **f-0011** · must · score 1 · confidence 0.99 · effort s · accessibility — Place order has no keyboard activation
  Place order is a plain div with a click listener. It cannot be reached by Tab, and the form has no submit button or submit handler to provide a keyboard submission path.
  Evidence: `SPEC.md:11`, `ui/checkout.html:28-38`, `ui/checkout.js:79-81`
  Do: Use a native submit button and handle the form's submit event.

- **f-0012** · must · score 1 · confidence 0.99 · effort s · accessibility — Email has no persistent visible label
  The email field relies on placeholder text, which disappears after typing. There is no visible label associated with the input.
  Evidence: `SPEC.md:11`, `ui/checkout.html:30-36`
  Do: Add a visible label associated with the email input.

### ui/styles.css `file.ui.styles.css`
`ui/styles.css`

- **f-0014** · must · score 1 · confidence 0.99 · effort s · accessibility — Remove one buttons have no visible keyboard focus
  The global focus rule suppresses the browser outline, and the replacement border color applies only to inputs. A shopper tabbing through Remove one buttons cannot see which one is focused.
  Evidence: `SPEC.md:11`, `ui/styles.css:44-50`, `ui/checkout.js:28-30`
  Do: Keep or restore a visible focus indicator for every interactive control.

### Invalid delivery form `screen.checkout.invalid`
`ui/checkout.js`

- **f-0013** · must · score 1 · confidence 0.99 · effort s · accessibility — Field validation errors are conveyed only by border color
  A failed validation adds the invalid class, which changes the border color. The code adds no field-level text, error association, or screen reader announcement.
  Evidence: `SPEC.md:11`, `ui/checkout.js:47-65`, `ui/styles.css:40-42`, `ui/checkout.html:39`
  Do: Show text beside each invalid field, associate the message with the field, and announce validation failures.

### Order request pending `screen.checkout.sending`
`ui/checkout.js`

- **f-0019** · must · score 1 · confidence 0.99 · effort s · state-and-concurrency — Repeated clicks send multiple order requests
  Two clicks before the first response send two POSTs with the same basket. No pending flag guards the click handler, and the status text stays as it was until a response arrives. After a successful response the same basket and action remain available.
  Evidence: `ui/checkout.js:65-80`, `src/api.js:2-9`
  Do: Guard submission while a request is outstanding, expose the pending state, and transition the basket on confirmed success.
  _Revised: p2 edit detail, p2 edit recommendation_

### src/catalog.js `file.src.catalog.js`
`src/catalog.js`

- **f-0005** · should · score 2 · confidence 0.99 · effort s · correctness — An inherited SKU can produce NaN prices
  A saved line with SKU constructor and quantity 1 is accepted as a product because the catalog lookup accepts inherited properties. The stock and price fields are undefined, so the checkout shows Object and $NaN.NaN.
  Evidence: `SPEC.md:5`, `src/catalog.js:3`, `src/cart.js:18-26`, `src/inventory.js:4-6`, `ui/checkout.js:10-14`, `ui/checkout.js:25-27`
  Do: Require a catalog entry to be an own property before using it as a product.

### ui/checkout.js `file.ui.checkout.js`
`ui/checkout.js`

- **f-0016** · should · score 2 · confidence 0.99 · effort s · error-states — Clearly invalid email addresses are sent to the order API
  The form disables browser validation, and the handler accepts any nonempty value containing @. A value of @ alone reaches the order POST.
  Evidence: `ui/checkout.html:28`, `ui/checkout.html:33`, `ui/checkout.js:58-71`
  Do: Use the email input's validity state when validating the form.

### Empty basket on first visit `screen.checkout.empty`
`ui/checkout.js`

- **f-0018** · should · score 2 · confidence 0.99 · effort s · empty-states — The empty basket still lets shoppers place an order
  On a fresh visit or after removing the last item, the summary shows a blank list and $0.00 totals while Place order remains active. Valid contact details cause the checkout to POST an empty lines array.
  Evidence: `ui/checkout.html:19`, `ui/checkout.html:38`, `src/totals.js:14-15`, `ui/checkout.js:23-24`, `ui/checkout.js:55-72`
  Do: Show an explicit empty-basket state and guard submission until the basket contains items.

### Discount input has no effect `screen.checkout.promo-ignored`
`ui/checkout.js`

- **f-0017** · should · score 2 · confidence 0.99 · effort s · error-states — Discount entry gives no status for an invalid code
  An unrecognized code leaves all amounts unchanged and shows no message by the field. The input handler only reprices the basket, so it also never announces whether a code applied.
  Evidence: `src/discount.js:7-15`, `ui/checkout.html:35-39`, `ui/checkout.js:40-44`, `ui/checkout.js:79`
  Do: Provide visible and announced feedback for an applied or unrecognized code.

### Checkout with one cart line `screen.checkout.ready`
`ui/checkout.js`

- **f-0015** · should · score 2 · confidence 0.99 · effort s · accessibility — Removing one item discards keyboard focus
  Activating Remove one replaces every cart row, including the focused button. Even when the same line remains, its replacement receives no focus, interrupting repeated keyboard removal.
  Evidence: `SPEC.md:11`, `ui/checkout.js:21-34`
  Do: Preserve the existing button when updating its row, or move focus to the corresponding control after rendering.

### Checkout initialization fails during cart restore `screen.checkout.restore-error`
`ui/checkout.js`

- **f-0010** · should · score 2 · confidence 0.99 · effort s · error-handling — Malformed saved cart data stops checkout initialization
  Saved JSON such as null, an object, or an array containing null parses successfully but throws during iteration or destructuring. Both happen before the try block and before the page attaches handlers or renders totals.
  Evidence: `src/storage.js:13-18`, `ui/checkout.js:9-16`, `ui/checkout.js:79-81`
  Do: Validate the parsed array and check each record before destructuring it.

### README.md `file.readme.md`
`README.md`

- **f-0020** · note · score 3 · confidence 1.00 · effort xs · correctness — Review coverage note
  Reviewed the documented entry point and integer-cent convention.
  Evidence: `README.md:6-10`

### SPEC.md `file.spec.md`
`SPEC.md`

- **f-0021** · note · score 3 · confidence 1.00 · effort xs · correctness — Review coverage note
  Mapped all eight checkout requirements to the code and UI paths that enforce them.
  Evidence: `SPEC.md:4-11`

### src/api.js `file.src.api.js`
`src/api.js`

- **f-0022** · note · score 3 · confidence 1.00 · effort xs · correctness — Review coverage note
  Reviewed the POST payload and checked the success and HTTP failure paths with a local fetch stub.
  Evidence: `src/api.js:2-9`

### src/format.js `file.src.format.js`
`src/format.js`

- **f-0023** · note · score 3 · confidence 1.00 · effort xs · correctness — Review coverage note
  Reviewed display formatting for integer cents and the pluralization helper.
  Evidence: `src/format.js:4-11`

### src/storage.js `file.src.storage.js`
`src/storage.js`

- **f-0024** · note · score 3 · confidence 1.00 · effort xs · correctness — Review coverage note
  Checked storage access and parse failure handling. Startup evidence is recorded at the cart restoration path.
  Evidence: `src/storage.js:4-19`

### ui/icons/basket.svg `file.ui.icons.basket.svg`
`ui/icons/basket.svg`

- **f-0025** · note · score 3 · confidence 1.00 · effort xs · correctness — Review coverage note
  Checked the asset and its decorative use next to the basket heading.
  Evidence: `ui/icons/basket.svg:2`

### Empty basket after removing the last item `screen.checkout.last-removed`
`ui/checkout.js`

- **f-0028** · note · score 3 · confidence 1.00 · effort xs · correctness — Review coverage note
  Checked the transition from one cart line to an empty summary and persisted empty array.
  Evidence: `ui/checkout.js:31-44`

### Checkout with multiple cart lines `screen.checkout.multiple`
`ui/checkout.js`

- **f-0027** · note · score 3 · confidence 1.00 · effort xs · correctness — Review coverage note
  Checked row generation and named controls when there is more than one cart line.
  Evidence: `ui/checkout.js:23-38`

### Recognized discount applied `screen.checkout.promo-applied`
`ui/checkout.js`

- **f-0029** · note · score 3 · confidence 1.00 · effort xs · correctness — Review coverage note
  Checked that changing the code calls repricing and updates the displayed amounts.
  Evidence: `ui/checkout.js:40-44`

### Order request failed or denied `screen.checkout.request-error`
`ui/checkout.js`

- **f-0031** · note · score 3 · confidence 1.00 · effort xs · correctness — Review coverage note
  Exercised a failed response and confirmed the retry message goes to the status region.
  Evidence: `ui/checkout.js:74-75`

### Initial page before script runs `screen.checkout.startup`
`ui/checkout.html`

- **f-0026** · note · score 3 · confidence 1.00 · effort xs · correctness — Review coverage note
  Reviewed static markup, the module entry point, and the synchronous initialization path.
  Evidence: `ui/checkout.html:16-42`

### Order success `screen.checkout.success`
`ui/checkout.js`

- **f-0030** · note · score 3 · confidence 1.00 · effort xs · correctness — Review coverage note
  Exercised the response path that writes confirmation to the status region.
  Evidence: `ui/checkout.js:67-73`

## Retracted

Nothing was retracted.

## Deliberation

### Pass 1

- **skeptic** (confidence 0.99) — Checked empty carts, malformed saved JSON, and ordinary unknown SKUs against the actual branches. Parse failures fall back to an empty array, while successfully parsed null, object, and null-element values crash before the catch. Unknown ordinary SKUs throw inside the catch; inherited SKUs go through a different path and produce NaN. A missing service in the static folder alone cannot establish that a deployed order endpoint fails.
- **builder** (confidence 0.99) — Isolated the two tax errors with separate inputs: lentils with shipping show tax on the fee, and FREESHIP on oats removes the shipping input and still exposes truncation. Confirmed that the displayed price uses lineTotal and the totals use subtotal, so one stale line cache explains both outputs after removal.
- **dreamer** (confidence 0.98) — Traced the single HTML entry point through restore, render, promo editing, validation, and request completion. There are no additional routed, gated, or overlay surfaces. Deferred startup and the request's pending and failure states are represented, including the UI that remains unchanged during a pending request.
- **empath** (confidence 0.99) — Rechecked email, validation, the checkout action and cart focus separately. The placeholder, class-only error update, non-focusable div, outline reset, and replacement of a focused button each have different effects during a keyboard or screen-reader checkout. The request stub confirmed a repeated click can issue a second POST even before any success message arrives.

Resolution: no deltas (plus 31 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.99) — Re-ran the exact failing fixtures. The 99-unit limit failed with deliberately sufficient stock, while the honey case failed stock with a quantity well within 99. The free-shipping issue used an accepted uppercase code, and both tax errors reproduce independently. No speculative issue for an undocumented server response format was added.
- **builder** (confidence 0.99) — Rechecked that every evidence anchor points to the deciding branch. The pending case is best anchored at sendOrder and the click wiring, and its recommendation should identify the request guard and visible status transition. The other findings already name the mutation, calculation, markup, or feedback to change.
- **dreamer** (confidence 0.99) — Walked the seeded states forward: a fresh empty cart and the last-item removal produce the same empty screen; use one finding for both. Duplicate post behavior and a silent pending state share the same missing request state. An unrecognized promo still merits its own feedback finding because a typo remains silent after the normalization bug is fixed.
- **empath** (confidence 0.99) — The actual click handler posts an empty array when the fields are valid, and two pending clicks produced two outgoing requests without requiring any server behavior. Refined the pending finding to describe duplicate requests and continued submission availability, avoiding a claim about what the server charges or accepts.

Resolution: 1 edit.

### Pass 3

- **skeptic** (confidence 0.99) — Compared all application file paths to the inventory and verified every evidence anchor against its original file. Rechecked that the stock, quantity cap, shipping threshold, and tax fixtures exclude each other's failure modes. The inherited-property example and malformed-JSON-shape examples exercise separate restore paths.
- **builder** (confidence 0.99) — Read the finalized evidence for each data flow from saved JSON and cart mutation into the visual row, computed totals, and request body. Each issue now locates the check, arithmetic expression, DOM replacement, or missing semantic control responsible. Additional edits would restate verified findings.
- **dreamer** (confidence 0.99) — Read the route and render paths across startup, the list and totals, and request results. The common UI gap is that key state changes exist in JavaScript without corresponding feedback or focus handling. The ledger already identifies the specific gaps once each, and the remaining markup and branches reveal no additional checkout surface.
- **empath** (confidence 0.99) — Rechecked placing an order with Tab and Enter from the markup, seeing and hearing field errors from the update code, and repeating Remove one after a row rebuild. Losing focus on a removed node is distinct from having no outline on a focused button. Pending duplicates and the empty cart payload were reproduced using the same submit handler without assuming backend acceptance.

Resolution: no deltas.

## Ledger

32 deltas across 3 passes: 31 add, 1 edit.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 31 add | — |
| 2 | 1 edit | builder |
| 3 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
