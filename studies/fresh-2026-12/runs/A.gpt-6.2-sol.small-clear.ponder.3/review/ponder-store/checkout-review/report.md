# Ponder — Checkout correctness, UX and accessibility against SPEC.md

`checkout-review` · lens **checkout** · status **converged** · 4 passes of a 6-pass budget · generated 2026-12-11T22:18:55.736Z

| | |
|---|---|
| Subject | Checkout correctness, UX and accessibility against SPEC.md |
| Lens | checkout — unit = file or screen, 18 dimensions |
| Project | `$WS` |
| Passes | 4 run · min 3 · max 6 |
| Coverage | 1.00 — 24 of 24 file or screens graded |
| Findings | 31 total · 31 open · 0 resolved · 0 deferred · 0 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.00 | 0.13 | 0.00 | 0.00 | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 3 | 1.00 | 0.00 | 0.00 | 0.00 | 0.03 | 1 | 0.00 | 4 | continue (default) | continue |
| 4 | 1.00 | 0.00 | 0.00 | 0.00 | 0.01 | 2 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

None. Every decision followed the engine's advice.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.50 | — | — | Trace specification rules through the public functions and the checkout interaction, with the first pass likely to find independent boundary and accessibility defects. |
| 2 | 0.13 | 0.13 | 0.00 | Rechecking edge cases and request fixtures will probably refine a few findings, especially the API response contract and accessibility claims. |
| 3 | 0.03 | 0.00 | 0.03 | The evidence should hold. The main risk is counting closely related keyboard or async symptoms twice. |
| 4 | 0.01 | 0.00 | 0.01 | A final requirements and evidence review should confirm the distinct findings with no revisions. |

## Coverage

24 file or screens enumerated, 24 graded.

## Findings

### src/cart.js `file.src.cart.js`
`src/cart.js`

- **f-0001** · must · score 1 · confidence 0.99 · effort xs · boundary-conditions — Zero can become a cart line
  Adding a known SKU with quantity 0 creates a zero-quantity line, below the minimum in requirement 1. The next removal can then make the quantity negative.
  Evidence: `src/cart.js:12-17`, `src/cart.js:25-26`, `src/cart.js:31-35`, `SPEC.md:4`
  Do: Require a whole quantity of at least 1 before adding a line.

- **f-0002** · must · score 1 · confidence 0.99 · effort s · boundary-conditions — Repeated additions can take a line past 99
  The function validates the incoming increment, then adds it to the existing quantity. With a product that has 150 in stock, additions of 99 and 1 produce a line of 100, above the limit in requirement 1.
  Evidence: `src/cart.js:12-24`, `SPEC.md:4`
  Do: Check the resulting line quantity against 99 before mutating the cart.

- **f-0004** · must · score 1 · confidence 0.99 · effort xs · correctness — A non-product SKU can put NaN in money fields
  The catalog lookup accepts inherited object properties as products. A saved line with SKU toString is restored without an error, and the summary renders a $NaN.NaN line price and total. Requirement 2 calls for integer cents.
  Evidence: `src/cart.js:18-26`, `src/catalog.js:3-9`, `ui/checkout.js:9-15`, `ui/checkout.js:25-27`, `src/format.js:4-7`, `SPEC.md:5`
  Do: Require the SKU to be an own catalog entry before using its product data.

- **f-0005** · must · score 1 · confidence 0.99 · effort s · state-and-concurrency — Removing one leaves the old line price and subtotal
  Start with two jars of honey and remove one. The remaining line shows quantity 1 with a line price of $16.98, because removeOne changes the quantity and subtotal still sums the original lineTotal. Requirement 7 calls for prices and totals to follow the removal.
  Evidence: `src/cart.js:31-40`, `src/catalog.js:4`, `ui/checkout.js:27-34`, `SPEC.md:10`
  Do: Recompute the line total from its new quantity when the line remains in the cart.

### src/discount.js `file.src.discount.js`
`src/discount.js`

- **f-0006** · must · score 1 · confidence 0.99 · effort xs · correctness — Discount codes require exact case and whitespace
  The lookup indexes CODES with the original input. Values such as ` save10 ` and `freeship` are ignored even though requirement 3 says to trim surrounding spaces and match case-insensitively.
  Evidence: `src/discount.js:2-16`, `src/discount.js:20-21`, `SPEC.md:6`
  Do: Trim and normalize case in the shared discount lookup so percentage discounts and shipping waivers use the same matching rules.

### src/inventory.js `file.src.inventory.js`
`src/inventory.js`

- **f-0003** · must · score 1 · confidence 0.99 · effort s · correctness — Repeated additions can exceed available stock
  The stock helper compares the requested increment to stock. Adding 12 jars of honey and then 1 more succeeds and leaves 13 in a line for a product with stock of 12, breaking requirement 6.
  Evidence: `src/cart.js:16-24`, `src/inventory.js:4-7`, `src/catalog.js:4`, `SPEC.md:9`
  Do: Pass the resulting line quantity to the stock check before mutating the cart.

### src/storage.js `file.src.storage.js`
`src/storage.js`

- **f-0010** · must · score 1 · confidence 0.99 · effort s · error-handling — Malformed saved basket shapes crash checkout startup
  Saved JSON such as null or {} cannot be iterated, and [null] throws during destructuring. Parsing succeeds for all three and the exception occurs outside the per-item try block, so rendering and event registration never run.
  Evidence: `src/storage.js:13-19`, `ui/checkout.js:9-16`, `ui/checkout.js:79-81`
  Do: Validate the saved array shape before iteration and check each entry before destructuring so malformed data cannot prevent checkout initialization.

### src/totals.js `file.src.totals.js`
`src/totals.js`

- **f-0007** · must · score 1 · confidence 0.99 · effort xs · correctness — Free shipping uses the pre-discount subtotal
  Four coffees and one bag of lentils total $50.71. SAVE10 reduces that to $45.64, yet the checkout still waives shipping. Requirement 4 bases the threshold on the discounted subtotal.
  Evidence: `src/totals.js:9-11`, `src/totals.js:16-18`, `src/catalog.js:6-8`, `SPEC.md:7`
  Do: Pass the discounted subtotal to shippingFor.

- **f-0008** · must · score 1 · confidence 0.99 · effort xs · boundary-conditions — Empty carts bypass the specified shipping charge
  With an empty cart and no code, orderTotals returns 0 for shipping and total. Requirement 4 specifies a $5.99 shipping charge whenever the discounted subtotal is below $50. The unconditional early return bypasses both the threshold and the discount-code check.
  Evidence: `src/totals.js:5-15`, `SPEC.md:7`
  Do: Apply the shipping rule consistently in orderTotals, including zero subtotal and the FREESHIP waiver.
  _Revised: p1 edit detail_

- **f-0009** · must · score 1 · confidence 0.99 · effort xs · correctness — Tax includes shipping and rounds down
  One $8.49 jar of honey should incur $0.68 in tax. The calculation returns $1.15 with standard shipping and $0.67 with FREESHIP. The first case includes shipping in the taxable base. The second isolates rounding down. Requirement 5 calls for 8% of the discounted subtotal rounded half-up.
  Evidence: `src/totals.js:7`, `src/totals.js:16-20`, `src/catalog.js:4`, `SPEC.md:8`
  Do: Calculate 8% on discounted cents alone and round half-up to a whole cent.

### ui/checkout.html `file.ui.checkout.html`
`ui/checkout.html`

- **f-0011** · must · score 1 · confidence 0.99 · effort xs · accessibility — The email field has no persistent visible label
  The email input has only a placeholder, which disappears as the shopper types. This breaks requirement 8, which requires a visible label for every field.
  Evidence: `ui/checkout.html:28-36`, `SPEC.md:11`
  Do: Add a visible Email address label associated with the email input.

- **f-0012** · must · score 1 · confidence 0.99 · effort s · accessibility — Keyboard users cannot place an order
  Place order is a plain div without a tab stop or keyboard activation. The script runs checkout only on its click event and has no form submit handler, so a keyboard-only shopper cannot invoke it.
  Evidence: `ui/checkout.html:28-39`, `ui/checkout.js:79-81`, `SPEC.md:11`
  Do: Use a native submit button and attach checkout behavior to the form submit event.

### ui/styles.css `file.ui.styles.css`
`ui/styles.css`

- **f-0013** · must · score 1 · confidence 0.99 · effort xs · accessibility — Remove buttons lose their visible keyboard focus indicator
  The global focus style removes outlines from every focused element. The replacement border applies only to inputs, leaving native Remove one buttons without a focus indicator provided by the page. Requirement 8 requires visible keyboard focus.
  Evidence: `ui/styles.css:44-50`, `ui/checkout.js:28-31`, `SPEC.md:11`
  Do: Keep the native focus indicator or give all interactive controls a clearly visible focus-visible outline.

### Checkout while the order request is pending `screen.checkout.submitting`
`ui/checkout.js`

- **f-0019** · must · score 1 · confidence 0.99 · effort s · loading-states — Repeated activation submits multiple orders while the first is pending
  With a valid form, activate Place order twice while the first response is pending. The client sends two POST requests and provides no progress status. Both requests can reach the order endpoint.
  Evidence: `ui/checkout.js:55-80`, `src/api.js:2-8`, `ui/checkout.html:38-39`
  Do: Use an in-flight guard and show an accessible submitting state until the request settles.
  _Revised: p2 edit detail_

### Checkout with delivery-field validation errors `screen.checkout.validation-error`
`ui/checkout.js`

- **f-0014** · must · score 1 · confidence 0.99 · effort s · accessibility — Invalid fields get a colored border without an explanation or announcement
  Submitting with blank delivery fields only applies a class that changes border color. On a focused invalid field, the later focus rule overrides even that color. The handler returns before updating the live region. Requirement 8 calls for adjacent error text and a screen reader announcement.
  Evidence: `ui/checkout.js:47-65`, `ui/styles.css:40-50`, `ui/checkout.html:30-39`, `SPEC.md:11`
  Do: Render a specific error beside each invalid field, associate it with the field, and announce validation failures.
  _Revised: p2 edit detail, p2 edit evidence_

- **f-0015** · should · score 2 · confidence 0.99 · effort xs · correctness — An incomplete email address passes checkout validation
  The form disables native validation and the custom check only looks for @. A value of alex@ is POSTed to the order endpoint when the name is filled in, even though it fails email input syntax.
  Evidence: `ui/checkout.html:28-33`, `ui/checkout.js:55-72`
  Do: Use the email input's validity state and display an associated error for an invalid address.

### src/api.js `file.src.api.js`
`src/api.js`

- **f-0022** · should · score 2 · confidence 0.80 · effort s · error-handling — A successful response with no body appears to be an order failure
  With a mocked HTTP 204 response, sendOrder passes the HTTP success check and then rejects during JSON parsing. Checkout displays a failure message and invites a retry. The checkout never reads the response body, and the endpoint contract is absent from the folder.
  Evidence: `src/api.js:2-9`, `ui/checkout.js:66-75`
  Do: Handle a successful no-content response without JSON parsing. Parse a body only when required by the API contract.
  _Revised: p2 edit detail, p2 change confidence_

### ui/checkout.js `file.ui.checkout.js`
`ui/checkout.js`

- **f-0023** · should · score 2 · confidence 0.99 · effort s · error-states — Unavailable saved items disappear without a notice
  Checkout silently catches rejected saved lines. A saved basket with nine coffees and one jar of honey displays only the honey under the current stock levels. The shopper sees no notice that the basket changed before submission.
  Evidence: `ui/checkout.js:9-16`, `ui/checkout.js:21-39`, `src/catalog.js:4-6`, `src/inventory.js:4-7`
  Do: Collect rejected basket lines and tell the shopper what was removed and why.

### Checkout with a recognized code `screen.checkout.discount-applied`
`ui/checkout.js`

- **f-0017** · should · score 2 · confidence 0.99 · effort s · accessibility — Updated order totals are silent for screen reader users
  A discount can change shipping and the total while focus stays on the code input. The script writes into plain definition values and leaves the only live status region unchanged, so shoppers must navigate back to the summary to discover the new amount.
  Evidence: `ui/checkout.js:40-44`, `ui/checkout.js:79`, `ui/checkout.html:20-25`, `ui/checkout.html:35-39`
  Do: Announce a concise total update in a live region after a meaningful price change.

### Checkout with an unrecognized discount code `screen.checkout.discount-unrecognized`
`ui/checkout.js`

- **f-0018** · should · score 2 · confidence 0.99 · effort s · error-states — An unrecognized discount code gets no feedback
  An unknown code is priced the same as a blank code. Typing it only redraws the figures, leaving shoppers to infer from unchanged totals whether the code was accepted.
  Evidence: `src/discount.js:7-14`, `ui/checkout.js:40-44`, `ui/checkout.js:79`, `ui/checkout.html:35-39`
  Do: Provide feedback beside the discount field when a code is checked and is unrecognized.

### Checkout with an empty basket `screen.checkout.empty`
`ui/checkout.js`

- **f-0020** · should · score 2 · confidence 0.99 · effort s · empty-states — An empty basket still offers order placement
  The summary contains an empty list with no explanation. With delivery fields filled in, Place order sends a request with an empty lines array. The shopper has no route to products in this checkout page.
  Evidence: `ui/checkout.html:16-25`, `ui/checkout.html:28-40`, `ui/checkout.js:21-39`, `ui/checkout.js:55-72`
  Do: Explain that the basket is empty and block order placement until there is an item.

### Checkout after a successful order request `screen.checkout.order-success`
`ui/checkout.js`

- **f-0021** · should · score 2 · confidence 0.99 · effort xs · error-states — A previous confirmation remains visible after a new attempt fails validation
  After a successful request, clear the name and activate Place order again. The new attempt returns at validation while the live region still says the order is on its way, leaving feedback from the previous attempt on the current form.
  Evidence: `ui/checkout.js:51-65`, `ui/checkout.js:66-75`, `ui/checkout.html:38-39`
  Do: Clear or replace the old result when a new submission starts, including when it fails validation.

### Checkout with a populated basket `screen.checkout.populated`
`ui/checkout.js`

- **f-0016** · should · score 2 · confidence 0.99 · effort s · accessibility — Removing an item discards keyboard focus
  Activating Remove one rebuilds the entire list, detaching the focused button even when its item still has more units. The handler never focuses the replacement or the next control, so keyboard users lose their place when removing more than one item.
  Evidence: `ui/checkout.js:21-39`, `SPEC.md:11`
  Do: Keep the active row control mounted when it remains relevant. Move focus to an adjacent row control or another checkout control when removing the last unit.

### README.md `file.readme.md`
`README.md`

- **f-0024** · note · score 3 · confidence 0.99 · effort s · correctness — Checkout setup and scope checked
  The README identifies the static page entry point, the logic directory, and the canonical requirements.
  Evidence: `README.md:4-10`

### SPEC.md `file.spec.md`
`SPEC.md`

- **f-0025** · note · score 3 · confidence 0.99 · effort s · correctness — All eight requirements used for review
  The quantity, currency, discounts, shipping, tax, inventory, removal, and form rules were checked against their callers.
  Evidence: `SPEC.md:4-11`

### src/catalog.js `file.src.catalog.js`
`src/catalog.js`

- **f-0026** · note · score 3 · confidence 0.99 · effort s · correctness — Shipped catalog data checked
  The five products have integer prices and stock quantities. The SKU lookup defect is recorded on the cart function that reads this data.
  Evidence: `src/catalog.js:3-9`

### src/format.js `file.src.format.js`
`src/format.js`

- **f-0027** · note · score 3 · confidence 0.99 · effort s · correctness — Integer-cent formatting checked
  For integer inputs the renderer separates cents and dollars for presentation. Invalid cents originating in a cart line are covered by the cart finding.
  Evidence: `src/format.js:2-7`

### ui/icons/basket.svg `file.ui.icons.basket.svg`
`ui/icons/basket.svg`

- **f-0028** · note · score 3 · confidence 0.99 · effort s · accessibility — Decorative basket icon checked
  The header has accompanying text and the decorative image has an empty alt attribute.
  Evidence: `ui/icons/basket.svg:2`, `ui/checkout.html:11-14`

### Initial checkout shell before the module renders `screen.checkout.initializing`
`ui/checkout.html`

- **f-0029** · note · score 3 · confidence 0.99 · effort s · loading-states — Initial checkout shell checked
  The page loads a single module. It renders the basket from local storage synchronously once the module executes. The separate asynchronous submission and startup error paths are appraised in their own units.
  Evidence: `ui/checkout.html:16-25`, `ui/checkout.html:42`, `ui/checkout.js:9-16`, `ui/checkout.js:79-81`

### Checkout after an order request fails `screen.checkout.order-failure`
`ui/checkout.js`

- **f-0030** · note · score 3 · confidence 0.99 · effort s · error-states — Failed request flow checked
  A rejected request sets live status text, leaving the form inputs available for retry. The false failure on a successful empty response is recorded against the API.
  Evidence: `ui/checkout.js:66-76`, `ui/checkout.html:38-39`

### Checkout shell after basket restoration aborts initialization `screen.checkout.restore-error`
`ui/checkout.js`

- **f-0031** · note · score 3 · confidence 0.99 · effort s · error-states — Startup failure state checked
  A malformed saved basket can leave the initial screen uninitialized. The defect is recorded against storage and restoration.
  Evidence: `src/storage.js:13-19`, `ui/checkout.js:9-16`, `ui/checkout.js:79-81`

## Retracted

Nothing was retracted.

## Deliberation

### Pass 1

- **skeptic** (confidence 0.98) — A case with adequate stock isolates the combined 99 cap from the stock bypass, and FREESHIP isolates broken tax rounding from the taxable-base error. The empty-cart shipping finding follows the literal threshold in SPEC.md:7, which gives no empty-cart exception. The pure-JS and instrumented DOM checks establish behavior without claiming a screen-reader or browser rendering session.
- **builder** (confidence 0.97) — The empty-cart pricing rule and empty-order guard are independent. The pricing recommendation can be framed as applying the same threshold and waiver logic on zero cents, while the empty UI finding owns whether a shopper may place that order.
- **dreamer** (confidence 0.96) — The single HTML entry point uses one JS module and no router, dialogs, or access gates. The screen census follows initialization, empty and loaded baskets, discount feedback, validation, the pending request, both request outcomes, and failed restoration. HTTP denial, other non-success statuses, and network errors share the same catch branch and visible state.
- **empath** (confidence 0.95) — Incorrect charges, an unstartable checkout, keyboard exclusion, and repeated POSTs can block checkout or create financial consequences. Missing discount feedback and lost list focus add recoverable friction, so they remain below the purchase blockers.

Resolution: 1 edit (plus 31 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.98) — The 4999/5000 threshold works inside shippingFor, so the threshold finding belongs to its raw-subtotal caller, and the empty case belongs to the independent early return. With a $1.00 subtotal the tax includes shipping even when the intended tax is exactly eight cents. With $1.07 and FREESHIP, the returned eight cents isolates the half-up rule. All 91 file:line references resolve.
- **builder** (confidence 0.98) — The focus rule has equal specificity and follows the invalid rule, so a focused invalid field also loses the error color. Tighten the validation finding and keep the repair at the field. Describe duplicate POSTs as a client behavior and label the no-content case as a reproduction with a mocked success response.
- **dreamer** (confidence 0.98) — I traced each status write and replayed the checkout with a clean, populated, partially invalid, and structurally malformed basket. Validation, a pending request, an accepted JSON response, and a no-content response can be distinguished in the instrumented DOM by requests and text writes. There is no application route or separate permission surface beyond the generic order-failure branch.
- **empath** (confidence 0.96) — A double activation sent two requests with a valid form in the local interaction check. Keep that urgent without asserting a second persisted order. A 204 response demonstrably becomes a failure message in the client, while the folder provides no deployed endpoint contract that establishes when shoppers would encounter 204.

Resolution: 3 edit, 1 change.

### Pass 3

- **skeptic** (confidence 0.99) — I replayed two concurrent activations with the same valid email and populated basket and observed two identical POSTs. Then I allowed success to settle and triggered an invalid attempt, which produced no new POST and left the earlier success in the live region. The findings have separate triggers and fixes. An ordinary malformed JSON string recovers, whereas valid JSON with a malformed shape crashes at startup.
- **builder** (confidence 0.99) — The stock fix and the maximum-quantity fix can share the computation of the new line count, with independent tests for 13 units against 12 in stock and 100 units when 150 are available. The tax formula entry keeps two examples together because one expression needs both the correct basis and the correct rounding operator. All evidence ranges still resolve.
- **dreamer** (confidence 0.96) — The findings follow a boundary pattern specific to this checkout. It renders prices from cached line totals, submits the quantities independently, and stores confirmation in a single status region detached from form edits. Checking those transitions together explains why the summary, request, and feedback can describe different baskets or attempts. The lens review found no additional standalone defect beyond the recorded transitions.
- **empath** (confidence 0.98) — Checking keyboard-only completion separates the click-only action that blocks purchase, the missing outline that makes the active Remove one control invisible, and the node replacement that drops focus after removal. Each affects user control at a separate step and is diagnosed by an independent HTML, CSS, or JS artifact.

Resolution: no deltas.

### Pass 4

- **skeptic** (confidence 0.99) — I rechecked the complete anchor set and mapped every line of the eight-item specification to the findings. Each repeated source reference supports a distinct failure, for example the shipping threshold caller versus the empty-cart early exit. The conditional HTTP response case is supported by a mock and explicitly carries that limit.
- **builder** (confidence 0.98) — Every open defect has a source slice and a concrete fix. The cart checks can validate the post-add count, tax can use discounted cents, the order control can become a native submitter, and field error copy can use programmatic association and announcement. None of the recommendations requires a scope expansion.
- **dreamer** (confidence 0.98) — The inventory matches all 14 checkout and project context files and ten visual or runtime states of the one entry point. I retraced every write to summary values and status output. The cross-cutting issue is the lack of a single consistent checkout transition from edited basket to submitted payload to confirmation, and its distinct observed consequences already have specific findings.
- **empath** (confidence 0.97) — The severity split still prioritizes wrong prices, keyboard inability to place orders, startup aborts, and repeated requests. Focus loss, silent total changes, missing invalid-code feedback and stale outcomes raise concrete usability costs without relying on visual or screen-reader behavior observed outside the local harness.

Resolution: no deltas.

## Ledger

36 deltas across 4 passes: 31 add, 4 edit, 1 change.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 31 add, 1 edit | builder |
| 2 | 3 edit, 1 change | builder, empath |
| 3 | no deltas | — |
| 4 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
