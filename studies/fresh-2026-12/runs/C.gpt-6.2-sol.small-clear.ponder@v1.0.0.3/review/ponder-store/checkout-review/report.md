# Ponder — Checkout correctness against SPEC.md and checkout UI accessibility and UX

`checkout-review` · lens **checkout** · status **converged** · 4 passes of a 6-pass budget · generated 2026-12-11T22:01:11.311Z

| | |
|---|---|
| Subject | Checkout correctness against SPEC.md and checkout UI accessibility and UX |
| Lens | checkout — unit = surface, 12 dimensions |
| Project | `$WS` |
| Passes | 4 run · min 2 · max 6 |
| Coverage | 1.00 — 15 of 15 surfaces graded |
| Findings | 22 total · 22 open · 0 resolved · 0 deferred · 0 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.09 | 0.18 | 0.00 | 0.03 | 0 | 0.00 | 4 | continue (default) | continue |
| 3 | 1.00 | 0.00 | 0.00 | 0.00 | 0.04 | 1 | 0.00 | 4 | continue (default) | continue |
| 4 | 1.00 | 0.00 | 0.00 | 0.00 | 0.01 | 2 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

None. Every decision followed the engine's advice.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.80 | — | — | I expect the first pass to establish findings by tracing numeric and persisted state through the checkout modules, then checking controls, feedback, and recovery in the UI. |
| 2 | 0.15 | 0.18 | 0.03 | I expect a small revision to the finding set after checking the states reached by duplicate requests, stale saved data, and the prices shown after removal. |
| 3 | 0.04 | 0.00 | 0.04 | I expect the findings to hold. I will check whether sale and stock edge cases, the response contract, and keyboard focus reveal any unreported or duplicated behavior. |
| 4 | 0.01 | 0.00 | 0.01 | I expect no revisions after a final comparison of the specification, source anchors and submission state transitions. |

## Coverage

15 surfaces enumerated, 15 graded.

## Findings

### Quantity and stock when adding items `cart.add`
`src/cart.js`

- **f-0001** · must · score 1 · confidence 1.00 · effort xs · spec-correctness — Zero quantities create invalid cart lines
  addItem accepts 0 and creates a line with quantity 0. Removing one from that line then leaves quantity −1 because removal only deletes a line when it reaches exactly zero.
  Evidence: `SPEC.md:4`, `src/cart.js:12-26`, `src/cart.js:31-36`
  Do: Reject add quantities below one before mutating the cart.

- **f-0002** · must · score 1 · confidence 1.00 · effort s · spec-correctness — Repeated adds bypass stock and the 99-unit line limit
  addItem validates the increment before it finds and updates the line. Adding one bag of coffee to a line already holding the eight in stock produces a quantity of nine. With enough stock, adding one to a line holding 99 produces a quantity of 100.
  Evidence: `SPEC.md:4`, `SPEC.md:9`, `src/cart.js:16-26`, `src/catalog.js:6`, `src/inventory.js:4-7`
  Do: Compute the resulting line quantity and check it against both stock and 99 before changing the line.

### Quantities and prices after removing an item `cart.remove`
`src/cart.js`

- **f-0003** · must · score 1 · confidence 1.00 · effort s · spec-correctness — Removing one leaves the old line price in checkout totals
  removeOne decrements qty but leaves lineTotal unchanged for surviving lines, and subtotal sums that cached price. Two jars of honey reduced to one still show a $16.98 line instead of $8.49. The subtotal and dependent totals use the stale amount.
  Evidence: `SPEC.md:10`, `src/cart.js:23-26`, `src/cart.js:31-40`, `ui/checkout.js:27`, `ui/checkout.js:40-44`
  Do: Recompute the surviving line total from the new quantity and unit price before rendering.
  _Revised: p2 edit title_

### Restoring the saved cart at checkout startup `cart.restore`
`src/storage.js`

- **f-0004** · must · score 1 · confidence 1.00 · effort s · runtime-reliability — Unexpected saved-cart JSON can stop checkout startup
  loadLines returns parsed JSON without validating its shape. A stored object or null fails iteration, and a null entry fails destructuring before the per-line try block. Startup ends before rendering totals or wiring the checkout controls.
  Evidence: `src/storage.js:13-19`, `ui/checkout.js:9-16`, `ui/checkout.js:79-81`
  Do: Check that the parsed value is an array and validate each row before destructuring it. Load valid rows even when another row is malformed.

- **f-0005** · should · score 1 · confidence 1.00 · effort xs · spec-correctness — Inherited catalog keys can turn totals into NaN
  Catalog lookup accepts an inherited key such as toString as a product. With quantity one, the missing stock and price on the inherited value let the line through and produce a NaN line total. Restoring that SKU displays $NaN.NaN in the totals.
  Evidence: `SPEC.md:5`, `src/cart.js:16-26`, `src/catalog.js:3-9`, `src/inventory.js:4-7`, `src/format.js:4-7`, `ui/checkout.js:9-15`, `ui/checkout.js:40-44`
  Do: Require an own catalog entry before treating a SKU as a product.

### Discount code matching and application `pricing.discount`
`src/discount.js`

- **f-0006** · must · score 1 · confidence 1.00 · effort xs · spec-correctness — Valid discount codes fail with different case or surrounding spaces
  lookupCode uses the raw input as an object key. For example, ' save10 ' leaves the subtotal unchanged and 'freeship' does not waive shipping.
  Evidence: `SPEC.md:6`, `src/discount.js:2-14`, `src/discount.js:20-21`, `ui/checkout.js:40`
  Do: Trim and case-normalize codes in the shared lookup before matching against the known codes.

### Shipping after discounts `pricing.shipping`
`src/totals.js`

- **f-0007** · must · score 1 · confidence 1.00 · effort xs · spec-correctness — Free-shipping eligibility uses the pre-discount subtotal
  orderTotals passes raw into shippingFor. Six jars of honey cost $50.94 before SAVE10 and $45.85 after it, yet shipping is free instead of $5.99.
  Evidence: `SPEC.md:7`, `src/totals.js:9-18`, `src/catalog.js:4`
  Do: Pass the discounted subtotal to shippingFor and retain the FREESHIP override.

### Tax calculation and rounding `pricing.tax`
`src/totals.js`

- **f-0008** · must · score 1 · confidence 1.00 · effort xs · spec-correctness — Tax includes shipping and rounds down
  The formula adds shipping to the tax base and floors the result. One $8.49 jar of honey produces $1.15 tax with standard shipping and $0.67 with FREESHIP. Both should be $0.68.
  Evidence: `SPEC.md:8`, `src/totals.js:17-20`, `src/catalog.js:4`
  Do: Calculate 8% of discounted merchandise cents alone and round half-up to the nearest cent.

### Populated checkout `screen.checkout`
`ui/checkout.html`

- **f-0011** · must · score 1 · confidence 1.00 · effort xs · accessibility — The email field lacks a persistent visible label
  Email is identified only by its placeholder, which disappears once the shopper types. Name and discount code each have visible labels.
  Evidence: `SPEC.md:11`, `ui/checkout.html:30-36`
  Do: Add a visible label associated with the email input.

- **f-0010** · must · score 1 · confidence 0.99 · effort s · accessibility — Keyboard users cannot activate Place order
  The primary action is a div without keyboard or button semantics. JavaScript binds only a click handler and the form has no submit handler, so the keyboard flow cannot place an order.
  Evidence: `SPEC.md:11`, `ui/checkout.html:28-39`, `ui/checkout.js:79-81`
  Do: Use a submit button and handle the form's submit event so Tab, Space and Enter work through normal form behavior.

- **f-0012** · must · score 1 · confidence 0.97 · effort xs · accessibility — The Remove one buttons have no visible keyboard focus
  The global focus rule removes the default outline. The only replacement styles inputs, leaving the native Remove one buttons without a focus indicator.
  Evidence: `SPEC.md:11`, `ui/styles.css:44-50`, `ui/checkout.js:28-31`
  Do: Keep the browser focus outline or provide a visible focus style on all interactive controls.

- **f-0021** · should · score 2 · confidence 1.00 · effort s · error-states — Saved items dropped during restoration disappear without explanation
  Checkout silently swallows addItem errors while restoring the cart. A saved line for nine bags of coffee is dropped when the catalog has eight in stock. The shopper can submit the remaining items without being told their basket changed.
  Evidence: `ui/checkout.js:9-16`, `src/catalog.js:6`, `src/inventory.js:4-7`, `ui/checkout.js:67-72`
  Do: Collect and display a short summary of saved items that could not be restored, including the quantity available when known.

### Checkout with invalid delivery fields `screen.checkout.invalid`
`ui/checkout.js`

- **f-0016** · must · score 1 · confidence 1.00 · effort s · accessibility — Field errors are indicated only by color
  On an invalid submission, showError only applies a CSS class that colors the border red. Checkout provides no field-specific message, invalid state association, or live announcement before it returns.
  Evidence: `SPEC.md:11`, `ui/checkout.js:47-65`, `ui/styles.css:40-42`, `ui/checkout.html:28-39`
  Do: Render text beside each invalid field, associate it with that field, announce validation feedback and focus the first field that needs correction.

- **f-0017** · should · score 2 · confidence 1.00 · effort xs · spec-correctness — Malformed email addresses pass validation
  The form disables native submit validation and the click handler only looks for an at-sign. A value such as a@ reaches the order API despite the email input's type.
  Evidence: `ui/checkout.html:28-33`, `ui/checkout.js:55-71`
  Do: Use the email field's validity state and route a type mismatch through the field error UI.

### Checkout during an order request `screen.checkout.pending`
`ui/checkout.js`

- **f-0018** · must · score 1 · confidence 1.00 · effort s · loading-states — Repeated activation can send the order more than once
  Place order stays active while the request is pending and shows no sending feedback. Two clicks send two POSTs. After success the same cart and action remain available and can submit the same order again.
  Evidence: `ui/checkout.html:38-39`, `ui/checkout.js:55-80`, `src/api.js:2-7`
  Do: Guard submission while it is pending, announce the pending state, and replace the action with a completed state after success.

### Order service in the documented local setup `order.endpoint`
`src/api.js`

- **f-0009** · should · score 1 · confidence 0.98 · effort s · runtime-reliability — The documented static setup cannot place orders
  The README directs users to a static server, but the checkout posts to /api/orders and the repository supplies no handler. Python’s standard static handler returns HTTP 501 for that POST, which takes the UI to its retry prompt on every attempt in that setup.
  Evidence: `README.md:6-8`, `src/api.js:2-9`, `ui/checkout.js:66-75`
  Do: Document the required order backend and local route configuration so the checkout can be run end to end.
  _Revised: p1 edit detail_

### Checkout while entering a discount code `screen.checkout.discount`
`ui/checkout.js`

- **f-0015** · should · score 2 · confidence 0.99 · effort s · affordance-clarity — The UI gives no feedback when a discount code is rejected
  Typing into the code field only rerenders the basket and totals. An unrecognized code is silently ignored for pricing, and the UI never explicitly confirms which valid code applied either.
  Evidence: `ui/checkout.html:35-39`, `ui/checkout.js:40-44`, `ui/checkout.js:79-81`, `src/discount.js:7-14`
  Do: Show a brief result next to the field after applying a code and make the result available to screen readers.

### Checkout with an empty basket `screen.checkout.empty`
`ui/checkout.js`

- **f-0014** · should · score 1 · confidence 1.00 · effort s · empty-states — An empty basket still offers and attempts checkout
  With no lines the UI shows an empty list and zero-dollar totals, gives no explanation or way to add items on this page, and lets a shopper with valid details post an order with lines: [].
  Evidence: `ui/checkout.html:17-25`, `ui/checkout.html:38-39`, `ui/checkout.js:21-44`, `ui/checkout.js:55-72`, `src/totals.js:14-16`
  Do: Explain that the basket is empty, provide a way back to shopping if available, and block submission until there are items.

### Checkout after a failed order request `screen.checkout.failure`
`ui/checkout.js`

- **f-0022** · should · score 2 · confidence 1.00 · effort xs · error-states — An accepted order can be shown as a failure when the response body is empty
  After a successful HTTP response, sendOrder unconditionally parses JSON. A 204 No Content response throws during parsing and displays a message asking the shopper to retry, even though the server reported success.
  Evidence: `src/api.js:8-9`, `ui/checkout.js:66-76`
  Do: Treat a successful status with no response body as success and parse a body only when the checkout needs it.

- **f-0020** · note · score 3 · confidence 0.95 · effort xs · error-states — Failed requests preserve the shopper’s input for retry
  The catch branch updates the status text and leaves form values and cart lines intact. This applies to rejected requests and unsuccessful HTTP responses.
  Evidence: `src/api.js:3-9`, `ui/checkout.js:66-76`, `ui/checkout.html:39`
  Do: Preserve the entered details when adding differentiated failure handling.

### Checkout after removing one unit `screen.checkout.remove`
`ui/checkout.js`

- **f-0013** · should · score 2 · confidence 0.98 · effort s · accessibility — Removing an item destroys the focused button
  The click handler calls render, which replaces every list child. Keyboard activation discards the focused button even when its line still exists, so the shopper loses their place.
  Evidence: `ui/checkout.js:21-39`
  Do: Update the existing row when it remains and move focus to a nearby checkout control when the final unit in a row is removed.

### Checkout after an accepted order response `screen.checkout.success`
`ui/checkout.js`

- **f-0019** · note · score 3 · confidence 0.94 · effort xs · copy-tone — Successful JSON responses update the status region
  A successful HTTP response with parseable JSON writes a confirmation into the existing status region.
  Evidence: `ui/checkout.html:38-39`, `ui/checkout.js:66-73`
  Do: Keep the status region when updating the success flow.
  _Revised: p2 edit title, p2 edit detail_

## Retracted

Nothing was retracted.

## Deliberation

### Pass 1

- **skeptic** (confidence 0.98) — The tests isolate shipping eligibility with SAVE10 and isolate rounding with FREESHIP. The format helper and oversized-line examples separate pricing recovered from valid input from NaN produced by an inherited product key. The basket icon is decorative and has adjacent text, so an empty alt attribute is appropriate.
- **builder** (confidence 0.98) — The fixes are local to each owning boundary. The static-only setup finding should identify an observed server response and the UI branch it hits, so readers can distinguish it from the configured request states exercised with a stub.
- **dreamer** (confidence 0.98) — Cart restoration brings saved data through the same add path as direct callers, so the quantity and stock invariants belong in that shared path. The order request is another boundary with no state guard, which leaves the same checkout action available before the first response and after success.
- **empath** (confidence 0.98) — The pricing errors affect the amount shoppers are quoted, and the duplicate requests can create multiple orders in a configured environment. Keyboard submission, focus visibility and announced errors are checkout prerequisites. The inherited SKU case has clear consequences but requires invalid cart data.

Resolution: 1 edit (plus 20 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.99) — The saved-stock replay had a valid honey line and an over-stock coffee line. It reached an initialized checkout and omitted only the coffee, which establishes a different outcome from the malformed-data startup crash. A real empty Response with status 204 exercised JSON parsing after res.ok passed, independently of any request overlap.
- **builder** (confidence 1.00) — The cart-removal defect proves what the browser quotes. The request sends quantities and an external server determines any charge, so the title should name the incorrect display. The success-state note should describe the JSON response path that the client actually handles.
- **dreamer** (confidence 0.99) — Out-of-stock restores and successful empty responses both conceal material information. A restore can omit a saved item and send the remaining basket without explaining the omission. An empty successful HTTP response can cause the UI to invite a retry after the server has accepted the order.
- **empath** (confidence 0.98) — The highest-cost order states are repeat requests and misleading failure after acceptance. The latter requires a successful response without parseable JSON, so it warrants a narrower finding. Skipped items leave a usable checkout, but the shopper can submit an incomplete basket without an explanation.

Resolution: 2 add, 2 edit.

### Pass 3

- **skeptic** (confidence 0.99) — The $49.99, $50.00 and discounted $50.00 cases isolate the shipping threshold. Comparing normal shipping with FREESHIP isolates both tax defects, and the focus rule and replacement of the focused node are separate behaviors. All cited anchors resolve in the checkout files. DONE.
- **builder** (confidence 0.99) — The remaining work can be traced to the owning functions. Cart constraints need checking before mutation, the total uses separate shipping and tax rules, and field feedback belongs in the HTML and validation path. The report describes the amounts shown rather than inferring what a server charges. DONE.
- **dreamer** (confidence 0.99) — The checkout presents whatever state survived a boundary, even when the customer needs to know what changed there. Restoration can silently remove an item, calculation can keep an outdated amount, and response parsing can translate acceptance into a retry prompt. Each case has a different code path and a distinct user-visible consequence. DONE.
- **empath** (confidence 0.99) — An invisible focus indicator and a removed focused node each independently impede a keyboard user. Duplicate submission remains a high-priority issue because the browser sends a second request before the first response, while the empty-response defect depends on the server returning an empty success body. DONE.

Resolution: no deltas.

### Pass 4

- **skeptic** (confidence 0.99) — The line anchors and titles were checked mechanically, and the 201, 204 and 403 cases separate successful parsing, false failure after success and an ordinary HTTP error. The tax examples isolate the shipping base and the rounding operation. The keyboard conclusions follow from the element type, event wiring, CSS cascade and DOM replacement. DONE.
- **builder** (confidence 0.99) — The evidence names the input or request that reaches each defect and the code that controls it. The removal and static setup findings describe the quoted prices and documented environment, which keeps both fixes testable without assuming a backend implementation. DONE.
- **dreamer** (confidence 0.99) — The API path is the clearest example of where the interface diverges from what happened. It sends orders without a pending guard and derives failure from JSON decoding after the HTTP status has indicated acceptance. The cart has its own state transitions with observable mismatches, so the report keeps them tied to the exact action or restore input that triggers them. DONE.
- **empath** (confidence 0.98) — An inability to submit by keyboard belongs alongside wrong totals and repeated order requests because each affects completion or the shopper's decision to place an order. The discount feedback and saved-cart notices have clear, narrower user costs. The grades reflect how much evidence is needed to reach each condition. DONE.

Resolution: no deltas.

## Ledger

25 deltas across 4 passes: 22 add, 3 edit.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 20 add, 1 edit | builder |
| 2 | 2 add, 2 edit | builder, dreamer |
| 3 | no deltas | — |
| 4 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
