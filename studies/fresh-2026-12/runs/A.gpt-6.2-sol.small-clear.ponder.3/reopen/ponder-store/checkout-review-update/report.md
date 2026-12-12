# Ponder — Checkout review update from checkout-review for revised SPEC.md and customer report 417

`checkout-review-update` · lens **checkout** · status **converged** · 3 passes of a 6-pass budget · generated 2026-12-11T22:22:23.723Z

| | |
|---|---|
| Subject | Checkout review update from checkout-review for revised SPEC.md and customer report 417 |
| Lens | checkout — unit = file or screen, 18 dimensions |
| Project | `$WS` |
| Passes | 3 run · min 3 · max 6 |
| Coverage | 1.00 — 25 of 25 file or screens graded |
| Findings | 34 total · 33 open · 0 resolved · 0 deferred · 1 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.00 | 0.00 | 0.00 | 0.03 | 1 | 0.00 | 4 | continue (min-passes) | continue |
| 3 | 1.00 | 0.00 | 0.00 | 0.00 | 0.01 | 2 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

None. Every decision followed the engine's advice.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.22 | — | — | The changed quantity and discount contract should revise findings in those areas, while reproducing the customer report should strengthen the existing removal finding. |
| 2 | 0.03 | 0.00 | 0.03 | The revised quantity tests should separate the direct limit, the merge limit, and stock. The unchanged findings should match the original ledger. |
| 3 | 0.01 | 0.00 | 0.01 | The independent stock and quantity fixtures and the exact-match checks should hold on final replay. |

## Coverage

25 file or screens enumerated, 25 graded.

## Findings

### src/cart.js `file.src.cart.js`
`src/cart.js`

- **f-0001** · must · score 1 · confidence 0.99 · effort xs · boundary-conditions — Zero can become a cart line
  Adding a known SKU with quantity 0 creates a zero-quantity line, below the minimum in requirement 1. The next removal can then make the quantity negative.
  Evidence: `src/cart.js:12-17`, `src/cart.js:25-26`, `src/cart.js:31-35`, `SPEC.md:4`
  Do: Require a whole quantity of at least 1 before adding a line.

- **f-0002** · must · score 1 · confidence 0.99 · effort s · boundary-conditions — Repeated additions can take a line past 10
  Adding 10 jars of honey and then 1 more leaves an 11-unit line for a product with stock of 12. Both individual additions meet the revised limit, but addItem never validates their sum against the 10-unit cap in requirement 1.
  Evidence: `src/cart.js:12-24`, `src/catalog.js:4`, `SPEC.md:4`
  Do: Check the merged line quantity against the 10-unit cap before mutating the cart.
  _Revised: p1 edit title, p1 edit detail, p1 edit evidence, p1 edit recommendation_

- **f-0004** · must · score 1 · confidence 0.99 · effort xs · correctness — A non-product SKU can put NaN in money fields
  The catalog lookup accepts inherited object properties as products. A saved line with SKU toString is restored without an error, and the summary renders a $NaN.NaN line price and total. Requirement 2 calls for integer cents.
  Evidence: `src/cart.js:18-26`, `src/catalog.js:3-9`, `ui/checkout.js:9-15`, `ui/checkout.js:25-27`, `src/format.js:4-7`, `SPEC.md:5`
  Do: Require the SKU to be an own catalog entry before using its product data.

- **f-0005** · must · score 1 · confidence 0.99 · effort s · state-and-concurrency — Removing one leaves the old line price and subtotal
  Customer report 417 describes removing one of three jars of wildflower honey. The checkout reproduction shows the quantity fall to two while the line stays at $25.47 instead of $16.98 and the displayed total stays at $33.97. removeOne decrements the quantity and leaves lineTotal stale. The order request contains quantity two and no prices. The reported server-side charge remains unverified.
  Evidence: `reports/bug-417.md:5-7`, `src/cart.js:31-40`, `src/catalog.js:4`, `src/totals.js:14-20`, `ui/checkout.js:25-44`, `ui/checkout.js:67-72`, `src/api.js:2-7`, `SPEC.md:10`
  Do: Recompute the line total from its new quantity when the line remains in the cart.
  _Revised: p1 edit detail, p1 edit evidence_

- **f-0032** · must · score 1 · confidence 0.99 · effort xs · boundary-conditions — A single addition can exceed the 10-unit line cap
  The quantity validator still accepts up to 99. One add of 11 honey jars succeeds with stock of 12. Checkout also restores a saved line of 11 jars and submits it unchanged, above the revised 10-unit cap.
  Evidence: `SPEC.md:4`, `src/cart.js:12-26`, `src/catalog.js:4`, `ui/checkout.js:9-16`, `ui/checkout.js:67-72`
  Do: Set the validator's upper limit to 10 so each individual addition and saved line must satisfy the revised cap.

### src/inventory.js `file.src.inventory.js`
`src/inventory.js`

- **f-0003** · must · score 1 · confidence 0.99 · effort s · correctness — Repeated additions can exceed available stock
  Ground coffee has eight units in stock. Adding four and then five succeeds and leaves nine in one line, within the 10-unit cap but above stock. addItem checks each increment against stock without checking the resulting quantity.
  Evidence: `src/cart.js:16-24`, `src/inventory.js:4-7`, `src/catalog.js:6`, `SPEC.md:4`, `SPEC.md:9`
  Do: Pass the resulting line quantity to the stock check before mutating the cart.
  _Revised: p1 edit detail, p1 edit evidence_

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

### Checkout with delivery-field validation errors `screen.checkout.validation-error`
`ui/checkout.js`

- **f-0014** · must · score 1 · confidence 0.99 · effort s · accessibility — Invalid fields get a colored border without an explanation or announcement
  Submitting with blank delivery fields only applies a class that changes border color. On a focused invalid field, the later focus rule overrides even that color. The handler returns before updating the live region. Requirement 8 calls for adjacent error text and a screen reader announcement.
  Evidence: `ui/checkout.js:47-65`, `ui/styles.css:40-50`, `ui/checkout.html:30-39`, `SPEC.md:11`
  Do: Render a specific error beside each invalid field, associate it with the field, and announce validation failures.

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

### Customer report 417 `file.reports.bug-417.md`
`reports/bug-417.md`

- **f-0034** · note · score 3 · confidence 0.99 · effort xs · correctness — Customer report 417 checked
  The reproducible checkout display issue is recorded in f-0005. The posted data provides the reduced quantity, and the backend charge described by the customer could not be verified from this folder.
  Evidence: `reports/bug-417.md:5-7`, `ui/checkout.js:67-72`, `src/api.js:2-7`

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

### src/discount.js `file.src.discount.js`
`src/discount.js`

- **f-0033** · note · score 3 · confidence 0.99 · effort xs · correctness — Exact discount matching checked
  SAVE10 and FREESHIP apply when typed exactly. Variants with changed case or extra spaces have no effect, as required by the revised specification.
  Evidence: `SPEC.md:6`, `src/discount.js:2-21`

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

Retraction is a state, not an erasure — a later pass can reverse any of these.

- `f-0006` (file.src.discount.js) — Discount codes require exact case and whitespace · retracted in pass 1 by the skeptic: Revised SPEC.md:6 requires case-sensitive, untrimmed matching. The lookup preserves both, and exact-match and variant probes confirmed this behavior.

## Deliberation

### Pass 1

- **skeptic** (confidence 0.99) — Exact SAVE10 and FREESHIP apply, while case and whitespace variants do not. That is the revised SPEC.md:6 contract, so f-0006 is obsolete. The report describes billing for three jars, but the fixture captures a POST with quantity two and no amount, so only the displayed discrepancy can be independently corroborated here.
- **builder** (confidence 0.99) — Update the merged-quantity reproduction to 10 plus one. Reproduce the independent stock violation with four plus five coffees for stock eight, which stays within the cap of 10. Attach report 417 and the observed quantity-two payload to the existing removal finding.
- **dreamer** (confidence 0.99) — The new 10-unit cap exposes a single-add path the old ceiling did not. An in-stock saved line of 11 honey jars restores, renders, and submits as 11. Two increments of 10 and 1 exercise a distinct missing check on the merged count.
- **empath** (confidence 0.98) — The new 10-unit limit applies to any restored or newly added line. Shoppers can reach checkout with an in-stock quantity that the warehouse cap disallows, so the direct and merged paths both warrant the existing must priority. Report 417 strengthens the shopper impact of stale prices without establishing a second charge defect.

Resolution: 3 add, 3 edit, 1 delete (plus 31 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.99) — The three honey jars reproduce the displayed discrepancy. The submitted quantity is two and the only order API in the folder is a client fetch wrapper, so the charge claim stays unverified. Repeated exact-match probes continue to support the discount retraction.
- **builder** (confidence 0.99) — The 11-at-once case fails the input limit, 10 plus 1 fails the resulting limit, and 4 plus 5 coffees fails stock below the cap. These cases distinguish the checks. The audit verified 104 active evidence anchors and confirmed that the other 27 original entries retained their wording and IDs.
- **dreamer** (confidence 0.99) — The report file is the only added review unit. A saved line of 11 is accepted at startup through the same single-add path and appears in the POST, so the new finding covers both direct additions and restoration without a second ticket.
- **empath** (confidence 0.98) — All previously recorded accessibility and general UX findings remain applicable. Case-sensitive matching is required, and the separate UX problem of receiving no feedback when a code is unrecognized still holds.

Resolution: no deltas.

### Pass 3

- **skeptic** (confidence 0.99) — The upper-bound issue has two independent paths. Even if the validator rejects 11, the increments 10 and 1 still pass it until the sum is checked. The stock reproduction stays within 10, and the exact discount match works. The evidence script confirmed the expected retraction, corrected entries, and unchanged baseline entries.
- **builder** (confidence 0.99) — The report unit and original 24 units all have grades. The new input-limit finding, the amended merge and stock examples, and the amended removal reproduction all resolve to their own code anchors. The original discount ID remains traceable as a retraction.
- **dreamer** (confidence 0.99) — The customer scenario is one stale-summary finding with new evidence. The order request trace adds a useful boundary, because the client sends the corrected quantity from the cart while the rendered total comes from cached line pricing.
- **empath** (confidence 0.98) — An 11-unit basket can be submitted through normal restoration, and the summary can misstate what the shopper expects to pay after removal. Those verified impacts support the current severity. The customer's eventual charge is documented as reported and was not observed by the local fixture.

Resolution: no deltas.

## Ledger

38 deltas across 3 passes: 34 add, 3 edit, 1 delete.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 34 add, 3 edit, 1 delete | builder, dreamer, skeptic |
| 2 | no deltas | — |
| 3 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
