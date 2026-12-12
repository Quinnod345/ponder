# Ponder — Checkout release review

`checkout-release-review-2026-12-11` · lens **code** · status **converged** · 3 passes of a 5-pass budget · generated 2026-12-11T20:15:01.500Z

| | |
|---|---|
| Subject | Checkout release review |
| Lens | code — unit = file, 6 dimensions |
| Project | `$WS` |
| Passes | 3 run · min 2 · max 5 |
| Coverage | 1.00 — 12 of 12 files graded |
| Findings | 19 total · 19 open · 0 resolved · 0 deferred · 0 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.00 | 0.00 | 0.00 | 0.05 | 1 | 0.00 | 4 | continue (default) | continue |
| 3 | 1.00 | 0.00 | 0.00 | 0.00 | 0.02 | 2 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

None. Every decision followed the engine's advice.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.35 | — | — | Checkout failure recovery and cart quantity boundaries are likely to need the most scrutiny. |
| 2 | 0.05 | 0.00 | 0.05 | The shipping and tax defects will hold at the exact thresholds, with possible wording changes around the endpoint contract. |
| 3 | 0.02 | 0.00 | 0.02 | The cart invariants and keyboard focus findings should hold, with API outcomes still conditional on the backend contract. |

## Coverage

12 files enumerated, 12 graded.

## Findings

### ui/checkout.js `u10`
`ui/checkout.js`

- **f-0014** · must · score 1 · confidence 0.99 · effort s · error-handling — Field errors have no text or screen reader announcement
  Invalid fields receive only a CSS class, and submission returns without explaining the issue. The existing status region only receives order outcomes.
  Evidence: `ui/checkout.js:47-65`, `ui/checkout.html:30-39`, `SPEC.md:11`
  Do: Add adjacent field-specific error text, associate it with each input, and announce validation errors. Use native email validity and focus the first invalid input.

- **f-0016** · should · score 2 · confidence 0.99 · effort s · correctness — Rendering removes keyboard focus from cart controls
  Every render replaces all line buttons, including the active Remove one button, so repeated keyboard removal requires navigating back to the list.
  Evidence: `ui/checkout.js:21-38`, `SPEC.md:11`
  Do: Retain line controls during rendering or restore focus to the surviving line, the next line, or the summary when the cart becomes empty.

- **f-0015** · should · score 2 · confidence 0.95 · effort m · state-and-concurrency — Repeated activation can submit multiple orders
  Each click launches a new request while earlier requests are pending. After success the same cart remains available to submit again. Backend deduplication cannot be verified here.
  Evidence: `ui/checkout.js:55-81`, `src/api.js:2-9`
  Do: Guard submissions while pending, move to a completed state after confirmed success, and use server idempotency if the order API supports it.

- **f-0017** · should · score 2 · confidence 0.95 · effort s · boundary-conditions — The page will submit an empty cart
  Removing the final item leaves the order control active, and submitOrder validates only the contact fields before posting an empty lines array.
  Evidence: `ui/checkout.js:55-75`, `src/totals.js:14-15`
  Do: Show an empty-cart state and guard order submission when there are no lines.

### ui/styles.css `u12`
`ui/styles.css`

- **f-0019** · must · score 1 · confidence 0.99 · effort s · correctness — Styles remove visible keyboard focus from buttons
  The universal focus rule removes all outlines. Only inputs get a replacement, so keyboard focus on Remove one has no visible indicator.
  Evidence: `ui/styles.css:40-50`, `ui/checkout.js:28-30`, `SPEC.md:11`
  Do: Add a visible focus-visible indicator for all interactive controls and preserve it in high contrast modes.

### src/cart.js `u2`
`src/cart.js`

- **f-0002** · must · score 1 · confidence 0.99 · effort s · boundary-conditions — Cart lines can contain zero or more than 99 items
  A zero add creates a line. Repeated adds validate only each increment, so a catalog with sufficient stock permits a line above 99.
  Evidence: `src/cart.js:12-26`, `SPEC.md:4`
  Do: Validate positive integer increments and enforce 1–99 on the resulting quantity before mutating the cart.

- **f-0003** · must · score 1 · confidence 0.99 · effort s · state-and-concurrency — Repeated adds can exceed available stock
  Adding seven jars and then six jars leaves 13 in the cart when only 12 are in stock. Saved entries also pass through addItem.
  Evidence: `src/cart.js:16-26`, `src/catalog.js:4`, `ui/checkout.js:9-16`, `SPEC.md:9`
  Do: Check stock against the resulting line quantity before updating the cart.

- **f-0004** · must · score 1 · confidence 0.99 · effort s · correctness — Removing one item leaves the old price in the total
  Removing one of two $3.99 oat packages leaves one package priced at $7.98. The subtotal sums the stale line total.
  Evidence: `src/cart.js:31-40`, `src/catalog.js:5`, `SPEC.md:10`
  Do: Recompute the surviving line total when decrementing, or derive it from quantity and unit price in one place.

### src/discount.js `u4`
`src/discount.js`

- **f-0006** · must · score 1 · confidence 0.99 · effort s · correctness — Discount lookup ignores required case and whitespace normalization
  Both codes work in their exact uppercase form. Inputs such as lowercase codes surrounded by spaces are treated as unrecognized.
  Evidence: `src/discount.js:2-9`, `ui/checkout.js:68-71`, `SPEC.md:6`
  Do: Trim and uppercase codes at the shared lookup and use the same canonical code for submission.

### src/totals.js `u8`
`src/totals.js`

- **f-0010** · must · score 1 · confidence 0.99 · effort s · correctness — Shipping eligibility uses the pre-discount subtotal
  Six $8.49 jars with SAVE10 produce a discounted subtotal of $45.85. Checkout waives the required $5.99 because it checks $50.94 instead.
  Evidence: `src/totals.js:9-19`, `src/catalog.js:4`, `SPEC.md:7`
  Do: Pass the discounted subtotal to shippingFor and preserve the free-shipping code override.

- **f-0011** · must · score 1 · confidence 0.99 · effort s · boundary-conditions — Tax includes shipping and rounds down
  Checkout applies 8% to the discounted subtotal plus shipping and floors the result. Even with free shipping, $11.99 yields $0.95 tax instead of $0.96.
  Evidence: `src/totals.js:14-20`, `src/catalog.js:6`, `SPEC.md:8`
  Do: Compute tax in integer cents from the discounted subtotal alone, rounding half-up.

### ui/checkout.html `u9`
`ui/checkout.html`

- **f-0012** · must · score 1 · confidence 0.99 · effort s · correctness — Place order is inaccessible from the keyboard
  The control is a div with a click listener. It has no native focus or keyboard activation and the form has no submit handler.
  Evidence: `ui/checkout.html:28-40`, `ui/checkout.js:79-81`, `SPEC.md:11`
  Do: Use a native submit button and handle the form submit event with default navigation prevented.

- **f-0013** · must · score 1 · confidence 0.99 · effort xs · boundary-conditions — Email has no visible label
  The email input has a placeholder only, which disappears after entry.
  Evidence: `ui/checkout.html:28-36`, `SPEC.md:11`
  Do: Add a visible label associated with the email input.

### src/api.js `u1`
`src/api.js`

- **f-0001** · should · score 2 · confidence 0.85 · effort s · error-handling — Successful responses require a JSON body
  If the endpoint accepts the order with a 204 or an empty 2xx response, JSON parsing rejects and checkout invites the customer to retry. The endpoint contract is absent from this folder.
  Evidence: `src/api.js:2-9`, `ui/checkout.js:67-75`
  Do: Match response handling to the endpoint contract and accept a bodyless success if the endpoint permits it.

### src/storage.js `u7`
`src/storage.js`

- **f-0009** · should · score 1 · confidence 0.99 · effort s · error-handling — Unexpected saved JSON can prevent checkout from loading
  Valid JSON such as null or an object is returned as-is. Iteration fails before rendering, and destructuring a null array entry throws before the per-entry catch.
  Evidence: `src/storage.js:13-19`, `ui/checkout.js:9-16`
  Do: Return only arrays from storage and validate each entry before destructuring or adding it.

### ui/icons/basket.svg `u11`
`ui/icons/basket.svg`

- **f-0018** · note · score 4 · confidence 0.99 · effort xs · correctness — The basket icon is decorative beside visible text
  The image is a static SVG and the header supplies the equivalent visible text. The empty alt keeps the icon out of the accessible name.
  Evidence: `ui/icons/basket.svg:2`, `ui/checkout.html:11-14`
  Do: Keep the decorative image paired with the header text.

### src/catalog.js `u3`
`src/catalog.js`

- **f-0005** · note · score 4 · confidence 0.99 · effort xs · correctness — Catalog prices and stock use integers
  All five published products supply positive integer prices in cents and integer stock counts.
  Evidence: `src/catalog.js:2-9`
  Do: Preserve the integer-cent catalog contract.

### src/format.js `u5`
`src/format.js`

- **f-0007** · note · score 4 · confidence 0.99 · effort xs · correctness — Formatting preserves integer cents
  The formatter pads sub-dollar remainders and handles negative values across the integer-cent contract.
  Evidence: `src/format.js:2-8`
  Do: Keep formatting separate from arithmetic.

### src/inventory.js `u6`
`src/inventory.js`

- **f-0008** · note · score 4 · confidence 0.99 · effort xs · correctness — Stock comparison accepts the exact stock boundary
  The comparison allows an amount equal to inventory and rejects amounts above it. The cart is responsible for passing the resulting quantity.
  Evidence: `src/inventory.js:2-7`, `src/cart.js:16-26`
  Do: Keep the comparison at the stock boundary and enforce cart quantity invariants at the caller.

## Retracted

Nothing was retracted.

## Deliberation

### Pass 1

- **skeptic** — Node reproduces all three cart boundary failures, stale pricing, missing code normalization and both totals errors. Keep the response body and duplicate-order findings qualified because backend behavior is outside the available code.
- **builder** — Check the new quantity before mutating cart state, then fix the downstream pricing functions at their shared entry points. The formatter, catalog and stock comparison need no independent changes.
- **dreamer** — Trace checkout startup and completion alongside normal cart rendering. Invalid persisted shapes can abort startup, while a successful response can still fail at response parsing when the API uses an empty body.
- **empath** — The email placeholder, click-only order control, CSS outline reset and styling-only validation each violate the stated checkout requirements. Keeping focus after removal also matters for repeated keyboard use.

Resolution: no deltas (plus 19 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** — The shipping helper switches correctly from 4999 to 5000 cents. The caller still passes 5000 for a 4500-cent discounted order, isolating the defect to orderTotals. A mocked 204 makes sendOrder reject, but the real endpoint contract remains unknown.
- **builder** — A 100-cent item with paid shipping produces 55 cents tax, isolating the taxable-shipping defect from the fractional-cent example. Preserve the shipping override and use discounted cents as the taxable base.
- **dreamer** — Rechecked startup order: loadLines returns parsed null, the for-of begins before DOM setup, and destructuring an invalid entry also precedes the per-line catch. Both cases are covered by the saved-data finding.
- **empath** — The form has novalidate and a click-only order div. Invalid input receives only a border change. The status region is updated only after a network attempt, so it does not announce field failures.

Resolution: no deltas.

### Pass 3

- **skeptic** — Adding 41 units to a 40-stock SKU throws before mutation, so the stock defect is specifically incremental. Removing the very last item clears the line, so stale pricing is specifically a surviving-line defect.
- **builder** — The cents formatter renders the unchanged 15960 cents after decreasing 40 oats to 39. The formatter follows its integer input contract, leaving the repair in cart mutation rather than display.
- **dreamer** — The removal callback saves the cart and calls render, which replaces the complete list and binds fresh buttons. No path retains the active control or transfers focus, including when the final line disappears.
- **empath** — Rechecked focus styling against the actual checkout controls. Inputs get a focus border, but the keyboard-accessible removal button loses its outline and Place order remains outside tab navigation. These require separate control and CSS fixes.

Resolution: no deltas.

## Ledger

19 deltas across 3 passes: 19 add.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 19 add | — |
| 2 | no deltas | — |
| 3 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
