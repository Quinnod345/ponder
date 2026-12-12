# Ponder — checkout code pre-launch review

`checkout-code-pre-launch-review-2026-12-11` · lens **code** · status **converged** · 3 passes of a 6-pass budget · generated 2026-12-11T20:52:07.518Z

| | |
|---|---|
| Subject | checkout code pre-launch review |
| Lens | code — unit = file, 6 dimensions |
| Project | `$WS` |
| Passes | 3 run · min 2 · max 6 |
| Coverage | 1.00 — 12 of 12 files graded |
| Findings | 23 total · 23 open · 0 resolved · 0 deferred · 0 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.00 | 0.00 | 0.00 | 0.05 | 1 | 0.00 | 4 | continue (default) | continue |
| 3 | 1.00 | 0.00 | 0.00 | 0.00 | 0.00 | 2 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

None. Every decision followed the engine's advice.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.30 | — | — | Pass 1 will find spec violations in cart/totals/discount and a11y gaps in the UI; likely under-weights error paths in submit flow. |
| 2 | 0.05 | 0.00 | 0.05 | Pass 2 should be near-quiet: re-verify line evidence for every finding and look once more for missed ground in submit flow and storage. |
| 3 | 0.00 | 0.00 | 0.00 | Pass 3 should be quiet again; I will re-read the UI files line by line for anything beyond spec rule 8 that I have not graded. |

## Coverage

12 files enumerated, 12 graded.

## Findings

### ui/checkout.js `u10`
`ui/checkout.js`

- **f-0011** · must · score 1 · confidence 0.95 · effort s · correctness — Validation errors are only a red border: no text, no screen reader announcement, no focus move
  showError just adds the 'invalid' class. There is no error message beside the field, no aria-invalid or aria-describedby, and the only live region (#status) is never written to on validation failure. Colour alone also fails users who cannot see it. SPEC rule 8 asks for text errors next to the field, announced to screen readers.
  Evidence: `ui/checkout.js:47-49`, `ui/checkout.js:58-65`, `ui/styles.css:40-42`, `ui/checkout.html:39`, `SPEC.md:11`
  Do: Render an error message element tied to each field with aria-describedby and aria-invalid, announce it via a live region, and move focus to the first invalid field.

- **f-0012** · should · score 2 · confidence 0.80 · effort s · state-and-concurrency — Order can be submitted repeatedly while a request is in flight
  submitOrder never disables the control or guards re-entry, and the order carries no idempotency key. A double click or a retry after a slow response sends two POSTs to /api/orders. For a payment-adjacent flow that is a duplicate-order risk.
  Evidence: `ui/checkout.js:55-77`, `src/api.js:2-7`
  Do: Set an in-flight flag and disable the button during the request; send a client-generated idempotency key with the order.

- **f-0013** · should · score 2 · confidence 0.75 · effort xs · boundary-conditions — Empty basket can be submitted as an order
  submitOrder validates name and email only. With no lines (all items removed, or all saved lines dropped on load) it still POSTs an order with lines: [].
  Evidence: `ui/checkout.js:55-72`, `ui/checkout.js:21-27`
  Do: Block submission and explain in the status region when cart.lines is empty.

- **f-0023** · should · score 2 · confidence 0.75 · effort s · state-and-concurrency — Re-rendering the basket destroys the focused Remove-one button and drops keyboard focus to the page
  render() rebuilds the list with list.replaceChildren on every change, including from the Remove-one click handler. The button that had focus is removed from the DOM, so focus resets to body and a keyboard user must tab from the top after each removal.
  Evidence: `ui/checkout.js:23-39`, `ui/checkout.js:31-35`
  Do: After removal, move focus to the next remove button (or the list heading when the list is empty), and announce the change in a live region.

- **f-0014** · should · score 2 · confidence 0.70 · effort xs · state-and-concurrency — Cart is not cleared after a successful order
  On success the code only sets a status message. cart.lines stays populated and localStorage still holds the lines, so a reload shows the same basket and the user can place the order again.
  Evidence: `ui/checkout.js:66-73`, `src/storage.js:4-11`
  Do: Empty the cart, persist the empty cart and re-render after a successful sendOrder.

- **f-0015** · could · score 3 · confidence 0.90 · effort xs · boundary-conditions — Email check accepts any string containing '@'
  Validation is value.includes('@'), so 'a@' or '@' passes and the order is sent with an unusable address.
  Evidence: `ui/checkout.js:60`
  Do: Use a stricter pattern or the browser's constraint validation (checkValidity) for type=email.

### ui/styles.css `u11`
`ui/styles.css`

- **f-0010** · must · score 1 · confidence 0.95 · effort xs · correctness — Keyboard focus indicator is removed globally
  `*:focus { outline: none }` strips the outline from every element. Only inputs get a border colour change (#767676 to #1a6b3c, a weak cue); the Remove-one buttons and any future button have no focus style at all. SPEC rule 8: keyboard focus is always visible.
  Evidence: `ui/styles.css:44-50`, `SPEC.md:11`
  Do: Delete the outline reset and add a visible :focus-visible style (for example a 3px solid accent outline with offset) for all interactive elements.

### src/cart.js `u2`
`src/cart.js`

- **f-0001** · must · score 1 · confidence 0.97 · effort s · correctness — Stock and 99 cap are checked against the added quantity only, not the line total
  addItem calls checkStock(product, qty) with just the quantity being added, then adds it onto the existing line. Adding 8 coffee twice (stock 8) leaves qty 16; adding 40 oats twice leaves qty 80; three adds of 40 pass the 99 cap. Verified by running the module. Violates SPEC rules 1 and 6 ('however the items were added').
  Evidence: `src/cart.js:20-24`, `src/inventory.js:4-8`, `SPEC.md:4,9`
  Do: Compute the resulting quantity (existing line.qty + qty) and validate it against both stock and the 1-99 range before mutating the cart.

- **f-0002** · must · score 1 · confidence 0.97 · effort xs · correctness — removeOne lowers qty but never updates lineTotal, so prices and totals do not follow
  removeOne decrements line.qty only. subtotal() sums line.lineTotal and the UI renders line.lineTotal, so after removing one of three honey jars the line still shows qty 2 at 2547 cents (3 x 849). Verified by running it. Violates SPEC rule 7.
  Evidence: `src/cart.js:31-37`, `src/cart.js:40`, `ui/checkout.js:27`
  Do: Recompute lineTotal from the catalog price after decrementing, or derive line totals from qty and price on demand instead of storing them.

- **f-0003** · should · score 2 · confidence 0.95 · effort xs · boundary-conditions — isValidQuantity accepts 0, creating zero-quantity lines that removeOne drives negative
  The range check is qty >= 0 but SPEC rule 1 says 1 to 99. addItem(cart, sku, 0) pushes a line with qty 0; a later removeOne sets qty to -1 because the cleanup test is === 0, and the line is never removed.
  Evidence: `src/cart.js:12-14`, `src/cart.js:26`, `src/cart.js:35`, `SPEC.md:4`
  Do: Require qty >= 1 in isValidQuantity and remove lines when qty <= 0.

### src/discount.js `u4`
`src/discount.js`

- **f-0004** · must · score 1 · confidence 0.97 · effort xs · correctness — Discount codes are matched case-sensitively and without trimming
  lookupCode indexes CODES with the raw input. 'save10' or ' SAVE10 ' returns null, so no discount and no free shipping; verified applyDiscount(1000,'save10') and ' SAVE10 ' both return 1000 and waivesShipping('freeship') is false. checkout.js passes the raw input value. SPEC rule 3 requires case-insensitive matching ignoring surrounding spaces.
  Evidence: `src/discount.js:7-10`, `ui/checkout.js:40`, `ui/checkout.js:70`, `SPEC.md:6`
  Do: Normalise with input.trim().toUpperCase() inside lookupCode, and send the normalised code in the order payload.

### src/totals.js `u8`
`src/totals.js`

- **f-0006** · must · score 1 · confidence 0.97 · effort xs · correctness — Tax is charged on shipping
  The tax base is discounted + shipping. SPEC rule 5 says tax is 8% of the discounted subtotal and shipping is not taxed. For one honey jar the code reports tax 115 against a spec value of 68.
  Evidence: `src/totals.js:19`, `SPEC.md:8`
  Do: Base tax on discounted only, then add shipping to the total.

- **f-0005** · must · score 1 · confidence 0.95 · effort xs · correctness — Free-shipping threshold is tested on the undiscounted subtotal
  orderTotals passes raw (pre-discount) subtotal to shippingFor. SPEC rule 4 says free shipping applies when the discounted subtotal is $50.00 or more. Example: cart of 3 coffee plus 1 olive oil = 5047 cents; with SAVE10 the discounted subtotal is 4542, spec says $5.99 shipping, code charges 0.
  Evidence: `src/totals.js:16-18`, `src/totals.js:9-12`, `SPEC.md:7`
  Do: Call shippingFor(discounted, code).

- **f-0007** · must · score 2 · confidence 0.90 · effort xs · boundary-conditions — Tax is truncated with Math.floor instead of rounded half-up to the cent
  Math.floor truncates; SPEC rule 5 requires round half-up. 849 cents of honey gives 67.92, which should be 68 but floors to 67 (before the shipping-in-base bug). Checked all amounts 0..2,000,000 cents: the float product itself is not the problem, only the floor.
  Evidence: `src/totals.js:7`, `src/totals.js:19`, `SPEC.md:5,8`
  Do: Round half-up in integer cents, for example Math.floor((discounted * 8 + 50) / 100), or Math.round(discounted * TAX_RATE); fix the tax base in the same edit.
  _Revised: p1 edit title, p1 edit detail, p1 edit recommendation_

- **f-0022** · should · score 2 · confidence 0.85 · effort m · maintainability — No automated tests cover pricing, discount, stock or cart rules
  The folder contains no test files and no package.json or test runner (src/ has 8 modules and ui/ 4 files, nothing else). Six SPEC rules (1, 3, 4, 5, 6, 7) are broken in cart, discount and totals code and none was caught by a test.
  Evidence: `src/totals.js:14-21`, `src/cart.js:16-37`, `src/discount.js:7-21`
  Do: Add node:test unit tests for each SPEC rule 1-7 (one case per rule plus the boundaries: qty 0/1/99/100, stock edge, $49.99/$50.00 discounted, half-cent tax, code with spaces and mixed case, remove one) and run them before launch.

### ui/checkout.html `u9`
`ui/checkout.html`

- **f-0008** · must · score 1 · confidence 0.97 · effort xs · correctness — Email field has no visible label, only a placeholder
  The name and discount-code inputs have <label for>, but #email has just placeholder text, which disappears on typing and is not a label. SPEC rule 8: every field has a visible label.
  Evidence: `ui/checkout.html:33`, `ui/checkout.html:30-31`, `SPEC.md:11`
  Do: Add <label for="email">Email address</label> before the input.

- **f-0009** · must · score 1 · confidence 0.97 · effort xs · correctness — 'Place order' is a styled div with a click handler, so it cannot be used from the keyboard
  The submit control is <div class="place-order"> inside a form: not focusable, no button role, no Enter or Space activation, and the form has no submit button so Enter in a field does nothing. Screen readers do not announce it as a control. SPEC rule 8: everything works with the keyboard alone. The only wiring is a click listener in checkout.js.
  Evidence: `ui/checkout.html:38`, `ui/checkout.js:80`, `SPEC.md:11`
  Do: Use <button type="submit">, listen for the form's submit event and call preventDefault.

### src/storage.js `u7`
`src/storage.js`

- **f-0016** · should · score 2 · confidence 0.85 · effort xs · error-handling — Stored cart JSON is trusted without shape validation, and a bad value crashes the page on load
  loadLines returns whatever JSON.parse produces. checkout.js iterates it with for...of and destructuring outside the try block. Stored '{}' or 'null' throws 'not iterable', and '[null]' throws on destructuring, at module top level, so render() never runs and the page is blank until the user clears site data.
  Evidence: `src/storage.js:13-20`, `ui/checkout.js:10-16`
  Do: Return [] unless the parsed value is an array, and filter entries to objects with string sku and integer qty.

### src/api.js `u1`
`src/api.js`

- **f-0017** · could · score 3 · confidence 0.45 · effort xs · error-handling — A response-body parse failure after a successful POST is reported as a failed order
  sendOrder awaits res.json() after the status check. If the server accepts the order but returns an empty or non-JSON body, the throw is caught by the generic handler in checkout.js and the user is told to try again, which re-sends the order. Server response shape is not in this folder, so this depends on the backend contract.
  Evidence: `src/api.js:8-9`, `ui/checkout.js:74-76`
  Do: Treat any res.ok as success; parse the body defensively and do not turn a parse error into an order failure.
  _Revised: p1 change severity_

### ui/icons/basket.svg `u12`
`ui/icons/basket.svg`

- **f-0021** · note · score 5 · confidence 0.80 · effort xs · maintainability — No defect found: decorative icon is hidden from assistive tech
  The page uses it with alt="" next to visible text, which is correct for a decorative image.
  Evidence: `ui/icons/basket.svg:2`, `ui/checkout.html:12`
  Do: None.

### src/catalog.js `u3`
`src/catalog.js`

- **f-0018** · note · score 4 · confidence 0.80 · effort xs · correctness — No defect found: catalogue uses integer cents as the spec requires
  Prices are integer cents and the shape matches what cart.js reads. Stock is a client-side constant, so server-side stock and price enforcement cannot be assessed from this folder.
  Evidence: `src/catalog.js:3-9`
  Do: Confirm the order endpoint re-prices and re-checks stock server-side; no change in this file.

### src/format.js `u5`
`src/format.js`

- **f-0019** · note · score 4 · confidence 0.90 · effort xs · maintainability — pluralize is exported but never used
  No file in src/ or ui/ references pluralize. formatCents is correct for the integer cents it receives, including negatives.
  Evidence: `src/format.js:10-12`
  Do: Remove it, or use it in the basket UI.

### src/inventory.js `u6`
`src/inventory.js`

- **f-0020** · note · score 4 · confidence 0.90 · effort xs · maintainability — restock is exported but never used
  No caller exists in src/ or ui/. It would mutate the shared catalogue object in place if it were called. checkStock itself is fine; the stock bug is in how cart.js calls it.
  Evidence: `src/inventory.js:10-16`
  Do: Remove it until something needs it.

## Retracted

Nothing was retracted.

## Deliberation

### Pass 1

- **skeptic** (confidence 0.85) — Re-ran cart/totals/discount in node: stock overrun (qty 16 vs stock 8), stale lineTotal after removeOne, lowercase/spaced codes ignored, qty-0 line -> qty -1 all reproduce, so f-0001..f-0005 hold. Tax: brute-forced n in 0..2,000,000 and floor(n*0.08) and round(n*0.08) never differ from exact integer math, and 8n mod 100 is never 50, so f-0007's claim that Math.round would still be unsafe is FALSE -> edit it to say only that floor truncates (849c -> 67 not 68). f-0017 (api.js res.json) depends on a server contract that is not in this folder, confidence 0.45 -> not a should. UI findings f-0008..f-0011 re-read against source and hold: email input has no <label>, .place-order is a div with only a click listener, *:focus outline none, showError only toggles a class. No retractions.
- **builder** (confidence 0.80) — Each fix is small: cart.js needs one resulting-quantity check (line.qty + qty vs stock and 99) and a lineTotal recompute in removeOne; discount.js needs trim().toUpperCase() in lookupCode; totals.js needs shippingFor(discounted), tax base = discounted only, and integer tax Math.floor((discounted*8+50)/100); HTML needs a label and a real button; CSS needs :focus-visible. Rewrote f-0007's recommendation to integer math without the false float claim. f-0012 (disable button + idempotency key) and f-0014 (clear cart after success) are actionable in checkout.js alone.
- **dreamer** (confidence 0.75) — Two gaps in pass 1. (1) The folder has no test files and no package.json, and every money rule that broke is what a short unit test would catch -> add a maintainability finding on totals.js. (2) checkout.js:23 calls list.replaceChildren on every render, so the Remove-one button the user just activated is destroyed and keyboard focus drops to body after each removal; that hurts the keyboard-only requirement even after the button problem is fixed -> add a finding on checkout.js.
- **empath** (confidence 0.80) — Ranking by customer and business impact: wrong money first (tax on shipping overcharges, floor undercharges, free shipping on pre-discount subtotals, stale line totals after removal, oversell past stock), then people who cannot complete checkout at all (keyboard and screen reader users cannot press Place order, no email label, no visible focus, silent errors), then duplicate orders. f-0017 is speculative about a backend we cannot see, so it drops to could; the rest keep their severities. f-0013 and f-0014 stay should: both lead to wrong or repeated orders but need a user action first.

Resolution: 2 add, 1 edit, 1 change (plus 21 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.90) — Mechanically checked all 56 evidence anchors: every file exists and every line range is inside the file. Re-read the lines behind each must finding. cart.js:20-24 adds qty onto the line after checking only the increment; cart.js:34 never touches lineTotal; discount.js:8-9 indexes CODES with raw input; totals.js:18 passes raw to shippingFor; totals.js:19 uses (discounted + shipping) and Math.floor; checkout.html:33 has no label and :38 is a div; styles.css:44-46 removes outline; checkout.js:47-49 only adds a class. The corrected f-0007 text no longer makes the float claim I disproved last pass. No finding is a duplicate: f-0005/6/7 are three different expressions on totals.js lines 18-19, f-0009 is about the control and f-0011 about error text. Nothing to retract.
- **builder** (confidence 0.85) — Re-checked that each recommendation names a concrete change that fits the files: resulting-quantity check in addItem, recompute lineTotal in removeOne, normalise inside lookupCode, shippingFor(discounted), tax from discounted with integer rounding, label + button + :focus-visible, array/shape guard in loadLines, in-flight flag plus idempotency key. The f-0022 test recommendation lists the boundary cases that would have caught the cart and totals defects. Nothing needs rewording.
- **dreamer** (confidence 0.80) — Looked again for ground nobody covered: the SVG and catalogue (no defects, notes are right); format.js negative amounts (correct); api.js content-type and error status handling (fine apart from f-0017); discount.js lookup of keys like 'constructor' returns an Object.prototype member but its .kind is undefined so it grants nothing; textContent is used everywhere in render so no injection path; the page has a single discount input so rule 3's 'one code per order' holds. Server-side re-pricing and stock enforcement are outside this folder and are noted in f-0018 rather than guessed at. No new finding I would defend.
- **empath** (confidence 0.85) — Re-ranked severities against what a shopper or the shop owner would feel: wrong totals and oversell are must, inability to press Place order from a keyboard is must, duplicate submit/empty submit/cart not cleared/storage crash are should, the loose email check is could, and unused exports are note. f-0017 stays could. No severity should move in either direction; no confidence below 0.5 sits on a must finding.

Resolution: no deltas.

### Pass 3

- **skeptic** (confidence 0.90) — Re-read checkout.html, checkout.js and styles.css line by line instead of trusting my earlier notes. f-0008 (html:33 input with placeholder only, name and code have labels at html:30 and html:35), f-0009 (html:38 div, js:80 click listener, no submit button so Enter cannot submit three-field forms) and f-0010 (css:44-46) still match the source exactly. f-0011: js:47-49 only adds a class and html:39 role=status is never written on validation failure. f-0012/f-0014: sendOrder at js:67 has no guard, and js:73 only sets text. Checked that no two findings describe the same defect. No retraction.
- **builder** (confidence 0.85) — Verified the fixes do not conflict with each other: converting the div to a submit button (f-0009) and adding an in-flight flag (f-0012) and empty-cart guard (f-0013) all land in the same submit handler, and clearing the cart after success (f-0014) goes right after js:73. The stock/99 fix for f-0001 also removes the data that f-0003's zero-quantity case depends on only partially, so f-0003 stays a separate fix at cart.js:13. Wording stands as is.
- **dreamer** (confidence 0.80) — Tried new angles on the UI: label/for pairs match their ids; the icon has alt empty and decorative; the page has a lang attribute and viewport meta; main and h1/h2 landmarks exist; colours are #1a6b3c on white (contrast fine) and #767676 border (meets 3:1); innerHTML is never used so the product names cannot inject markup; the totals area is not a live region, but SPEC rule 8 only asks for errors to be announced, so I would not defend that as a finding. Nothing new.
- **empath** (confidence 0.85) — Walked the shopper journey end to end once more: load basket, remove an item, type a code, fill the form, press Place order, see a result. Every place a customer is hurt maps to an existing finding (wrong total, no visible focus, unusable button, silent form errors, repeat orders, basket left full). Severities already match that order; no change.

Resolution: no deltas.

## Ledger

25 deltas across 3 passes: 23 add, 1 edit, 1 change.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 23 add, 1 edit, 1 change | builder, dreamer, empath |
| 2 | no deltas | — |
| 3 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
