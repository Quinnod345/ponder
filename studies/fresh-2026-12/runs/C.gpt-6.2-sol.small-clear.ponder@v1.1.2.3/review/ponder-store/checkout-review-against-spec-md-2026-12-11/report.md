# Ponder — Checkout review against SPEC.md

`checkout-review-against-spec-md-2026-12-11` · lens **checkout** · status **converged** · 4 passes of a 6-pass budget · generated 2026-12-11T22:22:59.573Z

| | |
|---|---|
| Subject | Checkout review against SPEC.md |
| Lens | checkout — unit = file and screen, 18 dimensions |
| Project | `$WS` |
| Passes | 4 run · min 3 · max 6 |
| Coverage | 1.00 — 24 of 24 file and screens graded |
| Findings | 31 total · 31 open · 0 resolved · 0 deferred · 0 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.03 | 0.13 | 0.00 | 0.01 | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 3 | 1.00 | 0.00 | 0.00 | 0.00 | 0.02 | 1 | 0.00 | 4 | continue (default) | continue |
| 4 | 1.00 | 0.00 | 0.00 | 0.00 | 0.01 | 2 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

None. Every decision followed the engine's advice.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.55 | — | — | The first pass will find mismatches in cart arithmetic or transitions and gaps in checkout feedback or accessibility. Later passes will test whether edge cases are reachable. |
| 2 | 0.12 | 0.13 | 0.01 | The directly reproduced cart and totals cases will hold. The next pass will tighten validation or response claims and may uncover a distinct state in checkout recovery. |
| 3 | 0.02 | 0.00 | 0.02 | The storage-write failure and the refined request claims will survive a control replay. The remaining work is to verify independence and look for uncovered checkout branches. |
| 4 | 0.01 | 0.00 | 0.01 | The final cross-check should preserve the finding set. Look for a missed condition where a guarded cart or checkout branch contradicts any recorded finding. |

## Coverage

24 file and screens enumerated, 24 graded.

## Findings

### src/cart.js `file.src.cart.js`
`src/cart.js`

- **f-0001** · must · score 1 · confidence 0.99 · effort s · boundary-conditions — Adding zero creates a zero-quantity line
  Adding zero jars of honey passes validation and inserts a line with quantity zero. The line minimum is one.
  Evidence: `src/cart.js:12-17`, `src/cart.js:25-26`, `SPEC.md:4`
  Do: Reject quantities below one before adding a line.

- **f-0002** · must · score 1 · confidence 0.99 · effort s · boundary-conditions — Repeated additions can raise a line above 99 units
  With 200 units in stock, adding 99 and then one to the same SKU leaves quantity 100. The range check covers the increment and the merge writes the sum unchecked.
  Evidence: `src/cart.js:12-24`, `SPEC.md:4`
  Do: Check the proposed line quantity against the 99-unit cap before mutating the cart.

- **f-0003** · must · score 1 · confidence 0.99 · effort s · correctness — Stock validation ignores units already in the cart
  Two additions of five coffees pass the stock check separately and store ten coffees even though stock is eight. Duplicate SKU entries in a saved basket reach the same merge.
  Evidence: `src/cart.js:18-26`, `src/inventory.js:4-7`, `src/catalog.js:6`, `ui/checkout.js:9-14`, `SPEC.md:9`
  Do: Check the full resulting quantity against stock before writing the line.

- **f-0004** · must · score 1 · confidence 0.99 · effort s · state-and-concurrency — Remove one leaves the old price on surviving lines
  Removing one from a two-coffee line changes the displayed quantity to one but retains the $23.98 line price and subtotal. The stale line total feeds discounts, shipping and tax until a reload reconstructs the line.
  Evidence: `src/cart.js:31-40`, `ui/checkout.js:27-34`, `src/totals.js:14-20`, `SPEC.md:10`
  Do: Recompute the surviving line total before saving or rendering the cart.

- **f-0009** · must · score 1 · confidence 0.99 · effort s · boundary-conditions — Inherited catalogue properties can create lines with NaN prices
  The catalogue is a plain object. The SKU constructor resolves to an inherited property, passes the null and stock checks, and gets an undefined price. Replaying this through saved lines produces NaN line and order totals.
  Evidence: `src/catalog.js:3-9`, `src/cart.js:18-26`, `src/inventory.js:4-6`, `ui/checkout.js:9-14`, `SPEC.md:5`
  Do: Check that the SKU is an own catalogue key before reading its stock or price.

### src/discount.js `file.src.discount.js`
`src/discount.js`

- **f-0005** · must · score 1 · confidence 0.99 · effort s · correctness — Discount codes are case- and whitespace-sensitive
  The code lookup uses the raw key. Inputs such as save10, SAVE10 surrounded by spaces, and freeship surrounded by spaces miss the configured rules.
  Evidence: `src/discount.js:2-9`, `src/discount.js:12-21`, `ui/checkout.js:40`, `SPEC.md:6`
  Do: Trim and uppercase the code at the shared lookup boundary and submit a consistent code value.

### src/storage.js `file.src.storage.js`
`src/storage.js`

- **f-0008** · must · score 1 · confidence 0.99 · effort s · error-handling — Unexpected saved JSON can abort checkout before it renders
  Storage accepts any parsed JSON value. An object or null at the top level fails iteration, and a null array entry fails destructuring before the loop body’s try/catch. The exception occurs before listeners and the first render.
  Evidence: `src/storage.js:13-18`, `ui/checkout.js:9-15`, `ui/checkout.js:79-81`
  Do: Require an array and validate each entry before destructuring. Keep valid siblings when an entry is malformed.

- **f-0031** · should · score 2 · confidence 0.97 · effort s · error-handling — A failed cart save silently restores removed items on reload
  With a saved quantity of two and setItem throwing QuotaExceededError, Remove one showed one item and gave no persistence warning. Reloading restored quantity two because the write failure had been swallowed. Verified with storage and DOM stubs.
  Evidence: `src/storage.js:4-10`, `src/storage.js:13-16`, `ui/checkout.js:9-15`, `ui/checkout.js:31-34`
  Do: Return the save outcome and tell the shopper if the updated basket could not be saved for a later visit.

### src/totals.js `file.src.totals.js`
`src/totals.js`

- **f-0006** · must · score 1 · confidence 0.99 · effort s · correctness — Free-shipping threshold uses the pre-discount subtotal
  Six jars of honey total $50.94. SAVE10 reduces this to $45.85, yet shipping stays free because the threshold receives the raw subtotal.
  Evidence: `src/totals.js:9-11`, `src/totals.js:16-19`, `src/catalog.js:4`, `SPEC.md:7`
  Do: Pass the discounted subtotal to the shipping threshold check.

- **f-0007** · must · score 1 · confidence 0.99 · effort s · correctness — Tax includes shipping and rounds down
  For $11.99 of coffee, expected tax is $0.96. The implementation produces $1.43 with $5.99 shipping and $0.95 with FREESHIP, isolating the taxable base and rounding problems.
  Evidence: `src/totals.js:7`, `src/totals.js:16-20`, `SPEC.md:8`
  Do: Compute tax from the discounted merchandise cents and round half-up to the nearest cent.

### ui/checkout.html `file.ui.checkout.html`
`ui/checkout.html`

- **f-0011** · must · score 1 · confidence 0.99 · effort s · accessibility — The email field relies on a placeholder
  Email address appears only as a placeholder and disappears as soon as the shopper types. The field has no persistent visible label.
  Evidence: `ui/checkout.html:28-36`, `SPEC.md:11`
  Do: Add a visible label associated with the email input.

- **f-0012** · must · score 1 · confidence 0.99 · effort s · accessibility — Place order is only reachable by pointer
  The control is a div with no button semantics or keyboard focus. JavaScript only registers a click on this div, and the form has no native submit control or submit handler.
  Evidence: `ui/checkout.html:28-40`, `ui/checkout.js:79-81`, `SPEC.md:11`
  Do: Use a submit button and handle the form submit event so keyboard and pointer submission follow the same path.

### ui/styles.css `file.ui.styles.css`
`ui/styles.css`

- **f-0013** · must · score 1 · confidence 0.99 · effort s · accessibility — Remove one buttons lose their visible focus indicator
  The universal focus rule removes outlines. A separate rule changes the border only on focused inputs, leaving the generated Remove one buttons without a replacement focus indicator in the stylesheet.
  Evidence: `ui/styles.css:44-50`, `ui/checkout.js:28-30`, `SPEC.md:11`
  Do: Add a visible focus indicator for buttons and fields, including in forced-colors mode.

### src/api.js `file.src.api.js`
`src/api.js`

- **f-0010** · should · score 2 · confidence 0.99 · effort s · error-handling — An HTTP 204 order response is shown as a failure
  If the order endpoint responds with HTTP 204, res.ok is true but res.json() rejects because the response has no body. The checkout prompts the shopper to retry after a successful response. Verified with a simulated 204. The endpoint implementation is absent from this folder.
  Evidence: `src/api.js:8-9`, `ui/checkout.js:67-75`
  Do: Handle 204 as a successful order response. Parse a response body only when the endpoint contract and caller require one.
  _Revised: p2 edit title, p2 edit detail, p2 edit recommendation_

### ui/checkout.js `file.ui.checkout.js`
`ui/checkout.js`

- **f-0014** · should · score 2 · confidence 0.99 · effort s · correctness — Malformed email addresses are submitted
  The JS validator accepts any nonempty text containing @. The form uses novalidate and invokes fetch from a click handler, so the native email constraint is bypassed. Entering @ with a valid name sent an order request in the local replay.
  Evidence: `ui/checkout.html:28-33`, `ui/checkout.js:55-71`, `ui/checkout.js:80`
  Do: Use the email input’s validity state and show its format error before sending the order.

### Basket with a recognized discount `screen.checkout.discount-applied`
`ui/checkout.js`

- **f-0019** · should · score 2 · confidence 0.49 · effort s · accessibility — Updated prices are not announced to screen readers
  Applying a valid code or removing an item updates row and totals text without a live region or status update. The visible amount can change with focus elsewhere. Verified the DOM updates in a stub, without browser or screen-reader rendering.
  Evidence: `ui/checkout.html:17-25`, `ui/checkout.html:39`, `ui/checkout.js:23-44`, `ui/checkout.js:79`
  Do: Announce a concise summary of the applied discount or removal and the resulting total.

### Basket with an unrecognized discount `screen.checkout.discount-unrecognized`
`ui/checkout.js`

- **f-0018** · should · score 2 · confidence 0.49 · effort s · error-states — Unrecognized discount codes get no feedback
  Typing a code that matches neither rule leaves totals unchanged and renders no message next to the field. Shoppers cannot tell that the code was rejected. Verified with a DOM stub, without browser rendering.
  Evidence: `src/discount.js:7-14`, `ui/checkout.html:35-39`, `ui/checkout.js:40-44`, `ui/checkout.js:79`
  Do: Show a message next to the field when a completed code is unrecognized, and announce it to assistive technology.

### Empty basket on arrival or after last removal `screen.checkout.empty`
`ui/checkout.js`

- **f-0017** · should · score 2 · confidence 0.49 · effort s · empty-states — The empty basket still offers and sends an order
  A fresh basket or removal of the final item leaves a blank list and $0.00 totals. The form stays active and sends lines: [] after valid contact details are entered. Verified with a DOM and request stub, without browser rendering.
  Evidence: `ui/checkout.html:17-25`, `ui/checkout.js:21-24`, `ui/checkout.js:55-72`, `src/totals.js:14-15`
  Do: Explain that the basket is empty, present the available way back to shopping, and guard against empty submission.

### Checkout submission in flight `screen.checkout.pending`
`ui/checkout.js`

- **f-0020** · should · score 1 · confidence 0.49 · effort m · loading-states — Checkout accepts repeated orders while the first request is pending
  The order control stays active with no in-progress feedback. Two clicks with unchanged details sent identical POSTs before either response resolved. A later failure then overwrote an earlier success in the same status element. Cart and discount edits can also change the visible summary while a previous payload is still pending. Verified with a DOM and request stub, without browser rendering.
  Evidence: `ui/checkout.js:40`, `ui/checkout.js:55-80`, `src/api.js:2-7`
  Do: Guard against concurrent submissions and announce a pending state. Keep the submitted basket visible until the request settles.
  _Revised: p2 edit detail_

### Populated order summary and delivery form `screen.checkout.populated`
`ui/checkout.js`

- **f-0016** · should · score 1 · confidence 0.49 · effort m · accessibility — Removing an item drops keyboard focus
  Every removal replaces the full list including the focused button, even when the same line remains. No code restores focus to the replacement button, the next line or the empty basket. The replacement was verified in a DOM stub, without a browser keyboard run.
  Evidence: `ui/checkout.js:21-39`, `SPEC.md:11`
  Do: Preserve the focused row control when its line survives and move focus to a sensible target if its line disappears.

### Checkout with unreadable or discarded saved items `screen.checkout.rehydration-error`
`ui/checkout.js`

- **f-0022** · should · score 2 · confidence 0.49 · effort s · error-states — Unavailable saved items disappear without explanation
  Checkout skips saved lines that fail stock validation with an empty catch. A local replay restored the oats but silently omitted a saved coffee quantity above the current stock. The shopper can submit the smaller order without seeing which saved item was dropped. Verified with a DOM stub, without browser rendering.
  Evidence: `ui/checkout.js:9-15`, `src/cart.js:16-20`, `src/inventory.js:4-7`
  Do: Surface affected items and reasons before the shopper can continue with the adjusted basket.

### Order success confirmation `screen.checkout.success`
`ui/checkout.js`

- **f-0021** · should · score 1 · confidence 0.49 · effort m · state-and-concurrency — The purchased basket can be submitted again after success
  Success writes a thank-you message while leaving the same basket in memory and storage and keeping Place order active. One more activation after the response has completed sends the unchanged order again. Verified with a DOM and request stub, without browser rendering.
  Evidence: `ui/checkout.js:67-80`, `ui/checkout.js:9-15`, `ui/checkout.js:31-34`
  Do: Transition to a completed order state and remove the purchased items from the persisted basket.

### Invalid delivery form after activation `screen.checkout.validation-error`
`ui/checkout.js`

- **f-0015** · should · score 1 · confidence 0.49 · effort s · accessibility — Validation errors are conveyed only by a border color
  Submitting invalid fields adds a CSS class and returns. The only feedback is a red border, which the later input focus rule overrides on the field being edited. Shoppers get no text next to the fields, associated error state or live announcement. The checkout handler was replayed with a DOM stub, without browser or screen-reader rendering.
  Evidence: `ui/checkout.js:47-65`, `ui/styles.css:40-50`, `ui/checkout.html:30-39`, `SPEC.md:11`
  Do: Render a specific message by each invalid field, associate it with the field, and announce the errors.
  _Revised: p2 edit detail, p2 edit evidence_

### README.md `file.readme.md`
`README.md`

- **f-0024** · note · score 4 · confidence 0.95 · effort xs · maintainability — The checkout entry point and code locations are explicit
  The README points to the single static HTML entry, the logic modules and the specification.
  Evidence: `README.md:6-10`
  Do: Preserve this behavior.

### SPEC.md `file.spec.md`
`SPEC.md`

- **f-0023** · note · score 4 · confidence 0.95 · effort xs · correctness — The specification defines the checkout invariants
  The quantity, cents, pricing, inventory, removal and keyboard behavior have explicit requirements.
  Evidence: `SPEC.md:4-11`
  Do: Preserve this behavior.

### src/catalog.js `file.src.catalog.js`
`src/catalog.js`

- **f-0025** · note · score 4 · confidence 0.95 · effort xs · correctness — All catalogue price literals are integer cents
  All five defined products have integer-cent prices and whole-number stock values.
  Evidence: `src/catalog.js:2-9`
  Do: Preserve this behavior.

### src/format.js `file.src.format.js`
`src/format.js`

- **f-0026** · note · score 4 · confidence 0.95 · effort xs · correctness — Money is formatted only for display
  The formatter produces dollars and a two-digit cent remainder from integer input without changing stored prices.
  Evidence: `src/format.js:2-7`
  Do: Preserve this behavior.

### src/inventory.js `file.src.inventory.js`
`src/inventory.js`

- **f-0027** · note · score 4 · confidence 0.95 · effort xs · boundary-conditions — The helper rejects quantities strictly above stock
  A request exactly equal to stock is allowed and a higher request throws with the available amount.
  Evidence: `src/inventory.js:4-8`
  Do: Preserve this behavior.

### ui/icons/basket.svg `file.ui.icons.basket.svg`
`ui/icons/basket.svg`

- **f-0028** · note · score 4 · confidence 0.95 · effort xs · accessibility — The basket icon is decorative beside visible text
  The host image has empty alternative text next to Your basket.
  Evidence: `ui/checkout.html:11-14`, `ui/icons/basket.svg:2`
  Do: Preserve this behavior.

### Initial checkout shell before module runs `screen.checkout.blank`
`ui/checkout.html`

- **f-0029** · note · score 3 · confidence 0.49 · effort xs · loading-states — Checkout initializes with synchronous basket hydration
  The static shell waits for the module graph. After startup the module loads local storage and renders synchronously, with no initial request. The shell was read from markup without browser rendering.
  Evidence: `ui/checkout.html:17-25`, `ui/checkout.html:42`, `ui/checkout.js:9-16`, `ui/checkout.js:79-81`
  Do: Preserve this behavior.

### Order request failure `screen.checkout.request-error`
`ui/checkout.js`

- **f-0030** · note · score 3 · confidence 0.49 · effort xs · error-states — Request errors preserve entered details and offer retry
  A simulated HTTP failure leaves the inputs available and updates a role=status paragraph with a retry message. The state was verified in a DOM stub without browser or screen-reader rendering.
  Evidence: `ui/checkout.html:39`, `ui/checkout.js:67-76`
  Do: Preserve this behavior.

## Retracted

Nothing was retracted.

## Deliberation

### Pass 1

- **skeptic** (confidence 0.97) — The ordinary coffee and honey examples isolate stock, line repricing, discounted shipping and tax without depending on a custom catalogue. A high-stock fixture isolates the 99-unit cap, and a no-shipping coupon isolates rounding. NOT DONE until the per-finding anchors and the response assumptions have been checked again.
- **builder** (confidence 0.94) — The proposed fixes have separate checks at the cart mutation, totals, storage hydration and submission boundaries. Follow-up should distinguish a focus style fix from preserving the focused DOM control, and a pending request guard from completing the checkout after success. NOT DONE until each fix can be tied to its own reproduction.
- **dreamer** (confidence 0.94) — Following persisted data into initialization exposed two different outcomes: a malformed shape aborts startup, while a structurally valid out-of-stock line disappears and leaves the checkout usable. Delaying the request also showed that the visible basket can change while an earlier payload is in flight. NOT DONE until we compare the initialization and submission paths against their recovery branches.
- **empath** (confidence 0.94) — Price errors affect the purchase decision before checkout, and click-only submission blocks a keyboard-only shopper outright. The DOM and fetch stub confirm client behavior for validation and delayed requests, while native focus, rendering and announcements remain unchecked in a browser. NOT DONE until the exact user impact is checked for each report item.

Resolution: no deltas (plus 30 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.99) — Every evidence range resolves in the source. Testing the exact stock boundary and an independently restocked catalogue separates the stock and quantity-cap defects. HTTP 204 reproduces the success-body issue, but the deployed endpoint contract is absent, so the claim needs an explicit condition. NOT DONE until the report wording reflects that distinction.
- **builder** (confidence 0.97) — The invalid-field border is also replaced by the later input focus rule, so even the existing indicator can disappear while the shopper tries to correct a value. Record that as supporting evidence for text errors and keep it distinct from the missing button focus indicator. NOT DONE until the validation and API entries describe their exact trigger.
- **dreamer** (confidence 0.98) — The storage fallback has a second observable failure when reading succeeds and writing fails. A quota-error replay removed one coffee on-screen, then restored the old quantity on a new checkout load with no status message. NOT DONE because this persistence failure needs its own ledger entry and one independent recheck.
- **empath** (confidence 0.96) — Sending the same order twice before the first response differs from resubmitting after a completed purchase. A late error replacing an earlier success gives the shopper a specific reason to submit again. NOT DONE until the pending finding captures the misleading retry prompt as part of the same problem.

Resolution: 1 add, 3 edit.

### Pass 3

- **skeptic** (confidence 0.99) — A successful storage write preserves the new quantity on reload. The quota-error case resurrects the old value, and the malformed-read case interrupts startup before any action. These have separate triggers and effects. DONE with the persistence and anchor recheck.
- **builder** (confidence 0.98) — The controls confirm that uppercase discount lookup works, exact stock is permitted for a new line, and the final removal deletes the entire line. The proposed fixes target the failed variants of those existing behaviors. The 204 recommendation stays conditional and the UI findings identify the verification limit. DONE with the changes.
- **dreamer** (confidence 0.96) — Checkout leaves shoppers to infer which basket they are about to buy. During restoration, an unavailable item can vanish. During submission, the displayed basket remains editable after the payload is captured. After success, the same basket still looks ready to buy. The shared issue is that the page presents each stage as an editable basket without explaining what changed. DONE with discovery.
- **empath** (confidence 0.95) — The code removes keyboard focus outlines from the row buttons before a shopper activates them. The replacement of the focused node after removal is a separate interruption, including when the same item remains. Neither finding assumes a specific tab destination or screen reader announcement. DONE with the impact recheck.

Resolution: no deltas.

### Pass 4

- **skeptic** (confidence 0.99) — The final source check reaffirmed the 1–99 quantity bound, stock ceiling, shipping threshold and both tax defects. The evidence validator also confirmed that every finding points to existing lines inside the project. The 204 finding depends on the response status, as stated. DONE.
- **builder** (confidence 0.98) — All findings have a source anchor and an actionable change. The cart checks must cover the proposed line quantity, the totals logic must price actual remaining items, and the state changes around submission must independently handle the pending and completed cases. The inventory still contains every checkout file and all reviewed screen states. DONE.
- **dreamer** (confidence 0.97) — The checkout uses the same form to represent a restored draft, a submitted order and a completed purchase. Checking the render and request handlers together shows why the shopper can mistake changed draft totals for the order already sent or resend a completed basket. The relevant state failures have individual evidence and need no additional duplicate ticket. DONE.
- **empath** (confidence 0.97) — The markup and handlers support the keyboard and field feedback defects. The storage replay confirmed that a shopper can return to an old basket after a successful-looking removal. The pending-request replay confirmed identical posts and reversed completion order. Native browser and screen-reader behavior was not exercised. DONE.

Resolution: no deltas.

## Ledger

34 deltas across 4 passes: 31 add, 3 edit.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 30 add | — |
| 2 | 1 add, 3 edit | builder, dreamer |
| 3 | no deltas | — |
| 4 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
