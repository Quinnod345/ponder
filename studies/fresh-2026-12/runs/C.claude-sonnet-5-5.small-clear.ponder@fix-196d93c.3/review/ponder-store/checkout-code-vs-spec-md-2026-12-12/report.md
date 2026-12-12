# Ponder — checkout code vs SPEC.md

`checkout-code-vs-spec-md-2026-12-12` · lens **checkout** · status **converged** · 3 passes of a 5-pass budget · generated 2026-12-12T01:38:09.298Z

| | |
|---|---|
| Subject | checkout code vs SPEC.md |
| Lens | checkout — unit = unit, 9 dimensions |
| Project | `$WS` |
| Passes | 3 run · min 2 · max 5 |
| Coverage | 1.00 — 18 of 18 units graded |
| Findings | 27 total · 27 open · 0 resolved · 0 deferred · 0 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.00 | 0.07 | 0.00 | 0.01 | 0 | 0.00 | 4 | continue (default) | continue |
| 3 | 1.00 | 0.00 | 0.00 | 0.00 | 0.03 | 1 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

None. Every decision followed the engine's advice.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.40 | — | — | Pass 1 will find the SPEC arithmetic bugs (shipping base, tax base and rounding, removeOne lineTotal, quantity and stock limits, code normalisation) and the form a11y gaps; it will probably under-grade storage/error-state paths. |
| 2 | 0.08 | 0.07 | 0.01 | Pass 2 re-reads every file against the findings; I expect the core money and a11y findings to hold and only a couple of prose-accuracy edits (restore-loop storage claim, catalogue total), with no new ground. |
| 3 | 0.03 | 0.00 | 0.03 | Pass 3 tests the recommended fixes on a scratch copy of src/ (not the source) to prove each one yields the SPEC value; expect all to hold, with at most one wording correction. |

## Coverage

18 units enumerated, 18 graded.

## Findings

### Submit with missing or invalid fields `screen.checkout.validation-error`
`ui/checkout.js`

- **f-0022** · must · score 1 · confidence 0.95 · effort s · error-states — Validation errors are a red border only: no text, no aria-invalid, not announced, no focus move (SPEC 8)
  showError only adds the class `invalid` (checkout.js:47-49) and submitOrder returns silently (checkout.js:55-65). styles.css:40-42 turns the border red, nothing else. There is no message element in checkout.html, no aria-invalid or aria-describedby, the #status live region is not written to (checkout.js:19, 73-75), and focus stays on the button. SPEC 8 requires errors explained in text next to the field and announced to screen reader users. Colour is the only cue. In addition `input:focus` (styles.css:48-50) has the same specificity as `input.invalid` (styles.css:40-42) and comes later, so a focused invalid field turns green again.
  Evidence: `ui/checkout.js:47-65`, `ui/checkout.html:30-40`, `ui/styles.css:40-50`
  Do: For each invalid field set aria-invalid="true" and aria-describedby pointing to a <p id="name-error"> / <p id="email-error"> under the input with text such as 'Enter your full name' / 'Enter an email address like <email>'; put role="alert" on those messages (or a summary in #status), focus the first invalid field, and make `input.invalid:focus` keep the danger colour. Done when a screen reader announces each message on a failed submit.

### Cart: add/remove/subtotal (SPEC 1, 6, 7) `src.cart`
`src/cart.js`

- **f-0001** · must · score 1 · confidence 0.97 · effort xs · correctness — removeOne lowers qty but never recomputes lineTotal, so prices and totals do not follow (SPEC 7)
  removeOne does `line.qty -= 1` (cart.js:34) but lineTotal is only ever written in addItem (cart.js:24, 26). subtotal() sums lineTotal (cart.js:40) and ui/checkout.js:27 prints line.lineTotal. Repro (run in a scratch dir): addItem(cart,'honey-340',3) then removeOne -> lines = [{qty:2,lineTotal:2547}], subtotal 2547; expected 2 x 849 = 1698. Every Remove one click leaves the line price, subtotal, shipping threshold, tax and total at the old value until the line reaches 0 and disappears.
  Evidence: `src/cart.js:31-37`, `src/cart.js:40`, `ui/checkout.js:27`
  Do: In removeOne, after decrementing, set `line.lineTotal = line.qty * cart.catalog[sku].priceCents` (or drop the stored lineTotal and compute it in subtotal() and in the renderer from qty and price). Done when 3 honey minus one shows 2 x $8.49 = $16.98 and subtotal 1698.

- **f-0003** · must · score 1 · confidence 0.95 · effort xs · state-and-concurrency — Stock and the 99 cap are checked against the added amount, not the resulting line quantity (SPEC 6)
  addItem calls checkStock(product, qty) with only the increment (cart.js:20) and then does `line.qty += qty` (cart.js:23) with no check of the sum. Honey has stock 12: addItem 8 then addItem 8 gives a line with qty 16 and lineTotal 13584 (verified). SPEC 6 says a line never exceeds stock 'however the items were added'. The same applies to duplicate saved lines replayed through addItem at load (ui/checkout.js:10-16), and to the 1-99 cap (SPEC 1): the sum is never compared with 99 (today only masked because every catalogue stock is <= 40, and restock() in inventory.js:10-16 can raise it).
  Evidence: `src/cart.js:20-24`, `src/inventory.js:4-8`, `ui/checkout.js:10-16`
  Do: Compute `const next = (line?.qty ?? 0) + qty;` then validate next with isValidQuantity and checkStock(product, next) before mutating. Done when 8+8 honey throws 'Only 12 of Wildflower honey left' and leaves the line at 8.

- **f-0002** · should · score 1 · confidence 0.95 · effort xs · boundary-conditions — Quantity 0 is accepted although SPEC 1 says 1 to 99, and a 0-qty line can go negative
  isValidQuantity uses `qty >= 0` (cart.js:13). addItem(cart,'honey-340',0) passes validation, passes checkStock and pushes a line with qty 0 and lineTotal 0 (cart.js:26). removeOne on that line gives qty -1 and the removal test is `=== 0` (cart.js:35), so the line is never removed and keeps a negative quantity. The same path runs for any saved line with qty 0 (ui/checkout.js:10-12). Verified by running the module.
  Evidence: `src/cart.js:12-14`, `src/cart.js:26`, `src/cart.js:35`
  Do: Change the lower bound to `qty >= 1` and make removeOne use `line.qty <= 0` for removal. Done when addItem(cart, sku, 0) throws RangeError and no line can hold qty < 1.
  _Revised: p1 change severity_

- **f-0004** · could · score 3 · confidence 0.70 · effort xs · boundary-conditions — Unknown-product guard accepts inherited object keys such as 'constructor'
  `cart.catalog[sku]` is a plain object lookup (cart.js:18), so sku 'constructor', 'toString' or '__proto__' returns a non-null inherited value and passes `product == null`. addItem(cart,'constructor',1) pushed {sku:'constructor',qty:1,lineTotal:NaN} (verified; NaN serialises as null). Reachable only through tampered localStorage (the cart replays saved skus at ui/checkout.js:10-12), so impact is a NaN total for that user. Hypothesis about severity: low.
  Evidence: `src/cart.js:18-19`, `ui/checkout.js:10-12`
  Do: Use `Object.hasOwn(cart.catalog, sku)` in addItem (and in the renderer lookup). Done when addItem(cart,'constructor',1) throws Unknown product.

### Discount codes (SPEC 3) `src.discount`
`src/discount.js`

- **f-0008** · must · score 1 · confidence 0.97 · effort xs · correctness — Codes are matched case-sensitively and without trimming (SPEC 3)
  lookupCode does `CODES[input]` on the raw string (discount.js:9). SPEC 3: matched case-insensitively, ignoring spaces before and after. Verified: applyDiscount(1000,'save10') and applyDiscount(1000,' SAVE10 ') both return 1000 (no discount) and waivesShipping('freeship') and (' FREESHIP') return false. The UI passes the raw field value to totals (ui/checkout.js:40) and to the order payload (ui/checkout.js:70), so a customer typing 'save10' sees no discount.
  Evidence: `src/discount.js:7-10`, `ui/checkout.js:40`, `ui/checkout.js:70`
  Do: Normalise once with `String(input ?? '').trim().toUpperCase()` inside lookupCode (and use Object.hasOwn on CODES); send the same normalised value in the order. Done when 'save10', ' Save10 ' and 'SAVE10' price identically.

### Shipping, tax, totals (SPEC 4, 5) `src.totals`
`src/totals.js`

- **f-0005** · must · score 1 · confidence 0.97 · effort xs · correctness — Shipping threshold is tested against the undiscounted subtotal (SPEC 4)
  orderTotals computes `discounted` (totals.js:17) but passes `raw` to shippingFor (totals.js:18), which compares it with 5000 (totals.js:11). SPEC 4: free when the DISCOUNTED subtotal is >= $50.00. Repro: 2 olive oil + 2 coffee = 5298, SAVE10 -> discounted 4768 (< 5000). Code returns shipping 0 and total 5149; expected shipping 599 and total 5748. Any SAVE10 order whose raw subtotal is 5000-5555 is under-charged shipping.
  Evidence: `src/totals.js:9-12`, `src/totals.js:17-18`
  Do: Call `shippingFor(discounted, code)` in orderTotals. Done when the 5298 + SAVE10 case shows shipping $5.99.

- **f-0006** · must · score 1 · confidence 0.97 · effort xs · correctness — Tax base includes shipping (SPEC 5: shipping is not taxed)
  tax = floor((discounted + shipping) * TAX_RATE) (totals.js:19). SPEC 5: 8% of the discounted subtotal; shipping is not taxed. Repro: coffee x1, no code: discounted 1199, shipping 599, code tax 143, expected round(95.92) = 96, total 1941 vs expected 1894. Every order that pays shipping is over-taxed by about 8% of $5.99.
  Evidence: `src/totals.js:19`
  Do: Base the tax on `discounted` only: `tax = Math.round(discounted * 8 / 100)`. Done when coffee x1 without a code returns tax 96 and total 1894.

- **f-0007** · must · score 1 · confidence 0.93 · effort xs · boundary-conditions — Tax is floored with a float rate instead of rounded half-up to the cent (SPEC 5, SPEC 2)
  Math.floor(x * 0.08) (totals.js:19, TAX_RATE at totals.js:7) truncates the fraction. SPEC 5 says round half-up. Repro: coffee x1 with FREESHIP: discounted 1199, shipping 0, tax = floor(95.92) = 95, expected 96 (verified: code total 1294, expected 1295). Multiplying cents by the float 0.08 is also float arithmetic on money, which SPEC 2 forbids; floor makes any representation error (x.9999 for an exact integer) drop a cent.
  Evidence: `src/totals.js:7`, `src/totals.js:19`
  Do: Use integer math: `Math.round(discounted * 8 / 100)` (or `Math.floor((discounted * 8 + 50) / 100)`), with the rate stored as an integer percent. Done when 1199 gives 96.

### Checkout styles (focus, invalid) `ui.css`
`ui/styles.css`

- **f-0016** · must · score 1 · confidence 0.90 · effort xs · accessibility — Global outline removal leaves buttons with no focus indicator and inputs with only a 1px colour change (SPEC 8)
  `*:focus { outline: none; }` (styles.css:44-46) removes the focus ring from every element. The only replacement is `input:focus { border-color: var(--accent) }` (styles.css:48-50): a 1px hue change from #767676 to #1a6b3c, measured 1.44:1 between the unfocused and focused border (the focused border itself is 6.54:1 against white, so inputs show a weak, colour-only indicator rather than none). Certain failure: the Remove one buttons (checkout.js:28-31) get no indicator at all, and the Place order control gets none once it becomes focusable (see the div finding). SPEC 8: keyboard focus is always visible.
  Evidence: `ui/styles.css:44-50`, `ui/styles.css:33-38`, `ui/checkout.js:28-31`
  Do: Delete the `*:focus` rule (styles.css:44-46) and add `:focus-visible { outline: 3px solid var(--accent); outline-offset: 2px; }` so inputs, Remove one buttons and Place order all get a ring; keep `input.invalid:focus { border-color: var(--danger) }` so a focused invalid field is still red. Done when Tab shows a visible ring on every interactive element.
  _Revised: p1 edit title, p1 edit detail, p1 edit recommendation, p1 edit evidence, p1 change confidence_

### Checkout page markup (SPEC 8) `ui.html`
`ui/checkout.html`

- **f-0014** · must · score 1 · confidence 0.97 · effort xs · accessibility — Email field has no label, only a placeholder (SPEC 8)
  Name and discount code have <label for> (checkout.html:30, 35) but the email input at line 33 has only placeholder="Email address" and no label. SPEC 8: every field has a visible label. The placeholder disappears when typing, and is not a reliable accessible name.
  Evidence: `ui/checkout.html:33`, `ui/checkout.html:30-31`, `ui/checkout.html:35-36`
  Do: Add `<label for="email">Email address</label>` before the input (the existing label rule in styles.css:27-31 styles it). Done when all three inputs have a visible <label for>.

- **f-0015** · must · score 1 · confidence 0.97 · effort xs · affordance-clarity — Place order is a <div>: not focusable, not keyboard operable, and the form cannot be submitted with Enter (SPEC 8)
  The only submit control is `<div class="place-order">Place order</div>` (checkout.html:38). A div has no button role, is not in the tab order and does not react to Enter or Space; the click listener is bound only to it (checkout.js:80). The form has no submit button, so Enter inside a text field does not submit either. A keyboard or screen reader user cannot place an order at all.
  Evidence: `ui/checkout.html:38`, `ui/checkout.js:80`, `ui/styles.css:52-60`
  Do: Replace the div with `<button type="submit" class="place-order">Place order</button>`, listen for the form's `submit` event (preventDefault) instead of the click, and keep the class so styles.css:52-60 still applies. Done when Tab reaches it and Enter in a field submits.

### Checkout with an empty basket `screen.checkout.empty-cart`
`ui/checkout.js`

- **f-0021** · should · score 1 · confidence 0.80 · effort s · empty-states — Empty basket has no designed state and the order can still be submitted with zero lines
  With no saved lines the <ul id="lines"> renders nothing (checkout.js:23-39) and the totals read $0.00 / $0.00 / $0.00 / $0.00 (totals.js:15). There is no message or link, and submitOrder never checks cart.lines (checkout.js:55-72): with a valid name and email it posts {lines: []} and tells the user 'Thanks! Your order is on its way.' (checkout.js:73). The page also has no control that adds items (addItem is only called while restoring storage, checkout.js:10-12), so a first-time visitor always lands here (hypothesis: add-to-basket may live on another page that is not in this repo).
  Evidence: `ui/checkout.js:23-39`, `ui/checkout.js:55-73`, `ui/checkout.html:19`, `src/totals.js:15`
  Do: When cart.lines is empty render 'Your basket is empty' with a link back to the shop, disable or hide Place order, and make submitOrder return early with that message. Done when an empty basket cannot POST.

### Checkout with items in basket, remove-one flow `screen.checkout.populated`
`ui/checkout.js`

- **f-0020** · should · score 2 · confidence 0.85 · effort s · accessibility — Keyboard focus is lost after Remove one because the whole list is rebuilt
  The click handler calls removeOne, saveCart then render() (checkout.js:31-35), and render replaces every <li> via replaceChildren (checkout.js:23-39). The focused Remove one button is deleted, so focus falls back to <body>; a keyboard user pressing Enter to remove several items must Tab from the top of the page each time.
  Evidence: `ui/checkout.js:23-39`, `ui/checkout.js:31-35`
  Do: After render, move focus to the next Remove one button (or the previous one, or the list heading if none remain). Done when repeated Enter presses on the first Remove one button keep working without re-tabbing.

- **f-0019** · should · score 2 · confidence 0.75 · effort s · affordance-clarity — Discount code gives no feedback and totals change silently
  Typing in the code field only re-runs render() (checkout.js:79). An unrecognised code looks identical to no code, an accepted code shows no 'applied' text or discount amount (the summary shows only 'Subtotal after discount', checkout.html:21), and the totals <dl> has no live region (checkout.html:20-25), so screen reader users are told nothing when totals change.
  Evidence: `ui/checkout.js:40-44`, `ui/checkout.js:79`, `ui/checkout.html:20-25`, `ui/checkout.html:35-36`
  Do: Add `<p id="code-status" aria-live="polite">` under the code input (checkout.html:35-36), set from render() to 'SAVE10: 10% off applied' / 'FREESHIP: shipping waived' / 'Code not recognised', and add a Discount row to the totals <dl>. Done when valid, invalid and empty codes each produce distinct announced text.
  _Revised: p1 edit detail, p1 edit recommendation_

- **f-0026** · could · score 3 · confidence 0.60 · effort s · error-states — Saved lines that no longer fit are dropped silently at load
  The restore loop swallows every addItem error (checkout.js:11-15). A saved honey line of 13 (stock 12) or a product removed from the catalogue is skipped entirely instead of being clamped to stock, and nothing tells the customer their basket changed. Storage is rewritten only by the Remove one handler (checkout.js:33, the only saveCart call), so until then the stale line stays in localStorage and is skipped again on every load. The comment says the skip is intended, so the behaviour is deliberate; the missing notice is the defect.
  Evidence: `ui/checkout.js:10-16`
  Do: Collect skipped lines in the catch, clamp a line that only exceeds stock to the stock quantity, and show 'We removed N items that are no longer available' in #status. Done when a saved over-stock line produces a visible, announced message.
  _Revised: p2 edit detail_

### Order submitted: in flight and success `screen.checkout.submit-success`
`ui/checkout.js`

- **f-0023** · should · score 2 · confidence 0.85 · effort s · state-and-concurrency — No in-flight guard, and the cart is neither cleared nor locked after success, so orders can be sent twice
  submitOrder awaits sendOrder (checkout.js:67-72) with the button still active and no disabled/busy state, so a double click, or Enter once the control is a button, posts the order twice. After success only the status text changes (checkout.js:73); the cart lines stay on screen and in localStorage (saveCart is only called on removal, checkout.js:33), so a refresh or another click re-sends the same basket. No 'sending' announcement is made either.
  Evidence: `ui/checkout.js:55-77`, `ui/checkout.js:33`, `src/storage.js:4-11`
  Do: Set a `submitting` flag, disable the button and write 'Placing your order...' to #status while pending; on success clear cart.lines, call saveCart and re-render the empty state. Done when a double click produces one POST and a reload shows an empty basket.

### Whole-checkout conformance to SPEC.md (cross-file) `spec.checkout.conformance`
`SPEC.md`

- **f-0027** · should · score 2 · confidence 0.80 · effort m · maintainability — Through-line: each requirement is built to its shape and wrong at the operand it names, with no tests to catch it
  SPEC 1 -> lower bound 0 (cart.js:13); SPEC 3 -> exact-match codes (discount.js:9); SPEC 4 -> raw instead of discounted subtotal (totals.js:18); SPEC 5 -> shipping in the base and floor not half-up (totals.js:19); SPEC 6 -> increment checked, not the resulting quantity (cart.js:20-23); SPEC 7 -> stored lineTotal never refreshed (cart.js:34); SPEC 8 -> placeholder for label, div for button, border colour for error text and focus ring (checkout.html:33,38; styles.css:40-50). Seven of the eight requirements have a defect, each a one-line fix, and the repo has no test files (rg --files lists none under src or ui), so none of them was ever run against the spec's own examples. lineTotal is a stored derived value that two code paths must keep in sync; one forgot. The problem to fix is the missing spec-derived tests, not any one function.
  Evidence: `SPEC.md:4-11`, `src/totals.js:17-19`, `src/cart.js:12-37`, `src/discount.js:7-10`
  Do: Add a node:test file that encodes one example per SPEC requirement (the numbers in the findings are ready-made cases: 5298+SAVE10 -> shipping 599, coffee x1 -> tax 96, honey 8+8 -> throws, 'save10' -> 10% off, 3 honey minus one -> 1698) and run it before any of the individual fixes ship. Done when the suite fails on today's code and passes after the fixes.

### Checkout page controller `ui.js`
`ui/checkout.js`

- **f-0018** · should · score 2 · confidence 0.85 · effort xs · error-handling — Page script throws at load if saved cart JSON has the wrong shape, leaving a blank summary
  loadLines returns any valid JSON (storage.js:16). The loop `for (const { sku, qty } of loadLines())` (checkout.js:10) is outside the try that only wraps addItem (checkout.js:11-15). If localStorage 'pantry.cart.v1' holds an object (e.g. '{"a":1}') the for-of throws TypeError (not iterable), and if it holds [null] the destructuring throws TypeError, both verified. The module aborts before render() (checkout.js:81), so no summary, totals or event handlers are installed.
  Evidence: `ui/checkout.js:10-16`, `src/storage.js:13-19`
  Do: Validate in loadLines: return [] unless Array.isArray(parsed), and filter entries to objects with string sku and integer qty; or move the destructuring inside the try. Done when '{}' and '[null]' in storage load an empty basket.

- **f-0025** · could · score 2 · confidence 0.85 · effort xs · boundary-conditions — Email validation only requires the character '@'
  submitOrder accepts any value containing '@' for the email field (checkout.js:58-61), so '@', 'a@' or '@b' pass and are sent to the server (checkout.js:69); the server then rejects or the order is placed with an unusable address, and the user only sees the generic failure at checkout.js:75. Not exercised against a server here, so the downstream effect is a hypothesis; the client-side acceptance is certain from the code.
  Evidence: `ui/checkout.js:58-61`
  Do: Require a non-empty local part, one '@' and a dotted domain (for example /^[^\s@]+@[^\s@]+\.[^\s@]+$/), and report it through the same text error as the other fields. Done when '@' and 'a@b' are rejected with a message.

### Order POST client `src.api`
`src/api.js`

- **f-0013** · could · score 3 · confidence 0.40 · effort s · error-handling — sendOrder reports a failure if a successful response body is not JSON (hypothesis) and has no timeout
  `return res.json()` (api.js:9) rejects when the body is empty or not JSON, after the server may already have created the order; ui/checkout.js:74 then tells the user it failed and invites a retry. Not verified against a real server (no backend in this repo), so this is a hypothesis. There is also no AbortController timeout (api.js:3-7).
  Evidence: `src/api.js:2-10`, `ui/checkout.js:74-76`
  Do: Confirm the API contract. If a 201 can have an empty body, only treat !res.ok as failure and parse JSON defensively; add a timeout via AbortSignal.timeout.

### Order submission failed `screen.checkout.submit-failure`
`ui/checkout.js`

- **f-0024** · note · score 3 · confidence 0.80 · effort s · error-states — Failure keeps the entered data and announces through role=status; message is generic but acceptable
  The catch block writes "We couldn't place your order. Please try again." into <p role="status"> (checkout.js:74-76, checkout.html:39), which is announced politely, and nothing the user typed is cleared. The message does not distinguish a network error from a server rejection and the thrown message from api.js:8 is discarded, but the user can retry in place.
  Evidence: `ui/checkout.js:74-76`, `ui/checkout.html:39`, `src/api.js:8`
  Do: Optional: vary the text for offline vs 4xx/5xx using the thrown status.

### Product catalogue `src.catalog`
`src/catalog.js`

- **f-0009** · note · score 4 · confidence 0.90 · effort xs · correctness — Catalogue is integer cents with plausible stock; nothing wrong in this file
  All priceCents values are integers (catalog.js:4-8) and stock values are positive integers. Healthy; the stock-limit bug lives in cart.js, not here.
  Evidence: `src/catalog.js:3-9`
  Do: No change.

### Cents formatting helpers `src.format`
`src/format.js`

- **f-0010** · note · score 4 · confidence 0.85 · effort xs · correctness — formatCents handles sign, padding and whole dollars correctly
  Math.floor(abs/100) and padStart(2,'0') give $0.05 and $12.00 correctly and negative values keep the sign (format.js:4-8). There is no thousands separator, which is cosmetic only: the whole catalogue at full stock is $657.40, so no valid order reaches $1,000. pluralize (format.js:10-12) has no caller in the repo, which is dead but harmless.
  Evidence: `src/format.js:4-8`, `src/format.js:10-12`
  Do: No change required.
  _Revised: p2 edit detail_

### Stock checks (SPEC 6) `src.inventory`
`src/inventory.js`

- **f-0011** · note · score 4 · confidence 0.85 · effort xs · correctness — checkStock and restock are individually correct; the cart calls checkStock with the wrong quantity
  checkStock throws when qty > stock (inventory.js:4-8) and restock validates integer and non-negative (inventory.js:10-16). The defect of SPEC 6 is in how cart.js:20 calls it (increment instead of resulting quantity), tracked on src.cart. restock has no caller.
  Evidence: `src/inventory.js:4-16`
  Do: No change in this file; fix the call site.

### localStorage persistence `src.storage`
`src/storage.js`

- **f-0012** · note · score 4 · confidence 0.80 · effort xs · error-handling — Storage failures are swallowed by design; saveCart/loadLines are sound for unavailable or corrupt JSON text
  saveCart wraps setItem in try/catch (storage.js:5-10) and loadLines returns [] on a parse error (storage.js:13-19). Both are deliberate and the comment explains it. loadLines does not validate the SHAPE of valid JSON; that is the cause of the crash recorded on ui.js.
  Evidence: `src/storage.js:4-20`
  Do: Optionally make loadLines return [] unless the parsed value is an array of {sku,qty}; see the ui.js finding.

### Basket icon `ui.icon`
`ui/icons/basket.svg`

- **f-0017** · note · score 4 · confidence 0.85 · effort xs · accessibility — Decorative basket icon is hidden from assistive tech correctly
  It is rendered with alt="" next to the visible text 'Your basket' (checkout.html:12-13), so it adds no noise to a screen reader. The svg uses currentColor with a 24px viewBox displayed at 20px. Healthy.
  Evidence: `ui/checkout.html:12-13`, `ui/icons/basket.svg:2`
  Do: No change.

## Retracted

Nothing was retracted.

## Deliberation

### Pass 1

- **skeptic** (confidence 0.85) — I re-opened every evidence anchor and checked them mechanically: 57 path:line ranges, 0 out of range. I re-ran the cart/totals/discount repros in a scratch module and every number in the details reproduces (honey 8+8 -> qty 16; 3 honey minus one -> lineTotal 2547; 5298 + SAVE10 -> shipping 0; coffee tax 143 / 95; 'save10' -> no discount; '[null]' and '{}' -> TypeError). Two things to correct rather than delete: f-0016 says the 1.4:1 border change fails a 3:1 rule, but the focused border is 6.5:1 against white (measured), so the input claim is a weak-indicator claim, not a hard failure; the certain failure is buttons and Place order having no indicator, so the claim should be narrowed and the confidence lowered. f-0019 contains an echo of the discount finding (the 'save10 unreachable' sentence). f-0013 is a flagged hypothesis (0.4) and the only finding on src.api, so retracting it would un-grade the unit; I leave it as a labelled could. No finding is unsupported, so I emit no deletes. DONE for deletions; NOT DONE only for the two prose corrections.
- **builder** (confidence 0.80) — Each finding names a file, a line range and a concrete change; I checked that every recommendation can be applied in the cited file without a meeting. Two need edits: f-0016 should say exactly which controls get a ring and what replaces the global rule (a :focus-visible outline, plus making input.invalid:focus keep the danger colour), with the input-border claim narrowed to what the measurement supports; f-0019 should drop its echo and say where the message goes (a text line under #code wired to aria-live, and the discount amount as a totals row). The src.totals recommendations are already one-liners with a stated 'done' value. I did not touch score, severity or confidence; those go to the Empath. Effort estimates look honest (xs for every arithmetic fix, s for state and a11y work). DONE once the two edits land.
- **dreamer** (confidence 0.75) — Through-line: this checkout is not carelessly built, it is built to the shape of each rule and wrong at the exact operand the rule names. Shipping uses the raw subtotal where SPEC 4 says discounted; tax uses subtotal+shipping where SPEC 5 says discounted only, and floors where it says half-up; stock checks the increment where SPEC 6 says the resulting line; the lower quantity bound is 0 where SPEC 1 says 1; the code lookup is exact-match where SPEC 3 says case/space-insensitive; removeOne forgets to refresh the stored lineTotal (SPEC 7). Every money-path requirement has a one-line bug, and none was caught because the repo has no test file at all (rg --files shows none). The UI half repeats the pattern: each SPEC 8 clause has a lookalike (placeholder for label, div for button, border colour for error text, border colour for focus ring). Gaps pass 1 missed: the email check is includes('@') so '@' passes; and saved lines that no longer fit stock are dropped silently at load with no message. Reachability query: addItem is only called from the restore loop, so this page has no add control; the stock and quantity bugs are real against the module contract and SPEC but reach the UI only through storage or another caller (flagged as a hypothesis on the empty-cart finding). NOT DONE: add the two gaps, and a unit for whole-SPEC conformance so the through-line has a home (next pass, with the corrections).
- **empath** (confidence 0.75) — Ranking by reach x stakes x recoverability: shipping on the raw subtotal, tax on shipping, floored tax and the stale removeOne price touch every order or every Remove-one click and charge the customer wrong money, so they stay must. The unlabeled email, div button, missing focus rings and text-less errors lock keyboard and screen reader users out of placing an order at all, high stakes with no workaround, so they stay must. The case-sensitive code is must: a customer typing 'save10' is silently charged full price and cannot tell why. Quantity 0 is a real SPEC 1 violation but has low reach (the page has no add control; it takes a saved 0 or a direct caller) and low cost (a $0 line), so it drops from must to should. The load-time crash (f-0018) is low reach but unrecoverable for the user without clearing storage, so it stays should. Double submit and empty-cart submit stay should: a duplicate or meaningless order, and no server here to confirm idempotency. The two Dreamer gaps are could: low reach, small cost. f-0016 confidence drops to 0.9 because the input half is weaker than first claimed; the button half is certain.

Resolution: 3 add, 2 edit, 2 change, 1 unit-add (plus 24 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.85) — Opened the code behind the worst scores again and re-ran the scratch repros after pass 1's edits (source untouched, so identical output). Checked specific claims I had not tested: (a) the Enter-key claim in f-0015 holds under the HTML implicit-submission rule (three text fields, no submit button, so no implicit submission) and in any case no form submit handler exists; (b) f-0021's '$0.00' totals come from totals.js:15; (c) f-0018's 'no handlers installed' holds because the throw at checkout.js:10 precedes lines 79-81. Two inaccuracies found, both prose: f-0026 says the stored copy is never rewritten, but checkout.js:33 rewrites it from the in-memory lines after the next Remove one click, so the claim must say 'until the next Remove one'; f-0010 says 'under $1000' without a basis, and the whole catalogue at full stock is $65740 cents, so the claim should state that number. f-0004 (inherited keys) has theoretical reach but is verified and labelled could; keeping. f-0013 stays a labelled hypothesis. No deletes. DONE on deletions.
- **builder** (confidence 0.80) — Re-checked every recommendation for a concrete where/what/done. All carry a file, a change and a done-condition. Two accuracy edits to the prose that the Skeptic found: f-0026 (storage is rewritten only after the next Remove one) and f-0010 (state the catalogue total). I also confirmed the f-0016 and f-0019 edits from pass 1 landed as intended (the ledger shows both). Effort values remain honest. Edits only, no re-grading. DONE after the two edits.
- **dreamer** (confidence 0.80) — Re-read all 12 files with the question 'what state or requirement has no unit or finding'. Walked SPEC 1-8 against units: each requirement maps to a graded unit and to at least one finding (1: f-0002/f-0003, 2: f-0007, 3: f-0008, 4: f-0005, 5: f-0006/f-0007, 6: f-0003, 7: f-0001, 8: f-0014/15/16/22). Walked the five page states (populated, empty, validation error, success, failure) and the restore path; each has a finding. Greps for aria-live, aria-invalid, aria-describedby and saveCart in ui/ confirm the absence claims: no aria attributes except the section label and role=status, and saveCart is called only at checkout.js:33. Checked README's static-server instruction: serving ui/ alone breaks the ../src imports, but that is documentation ambiguity, not a SPEC or UX defect, so I add nothing. The discount-rounding choice (Math.round on the discount amount, discount.js:16) is not constrained by SPEC, so no finding. The through-line (f-0027) still describes the set: bug at the named operand, no spec-derived tests. No new unit, no new add. DONE.
- **empath** (confidence 0.80) — Re-ranked against who is on the page. A customer with a basket: wrong shipping, tax, line price and discount handling (f-0001, 5, 6, 7, 8) are the highest-reach items and are right at must. A keyboard or screen reader customer: f-0014, 15, 16, 22 block order placement entirely, must is correct. First-time visitor with an empty basket: f-0021 should stands, since the page tells them 'Thanks' for nothing if they submit. Corrupt-storage user: f-0018 should stands (blank page across reloads). I looked for any must that is really a should and any should that should rise: quantity 0 (f-0002) was already lowered in pass 1 and I agree; the double-submit (f-0023) has an unknown server side so should is the honest ceiling. Confidence floor is 0 (every open must is at least 0.9). No grade changes this pass. DONE.

Resolution: 2 edit.

### Pass 3

- **skeptic** (confidence 0.85) — Re-verified the pass-2 prose edits against the code (checkout.js:33 is the only saveCart call; the catalogue at full stock is 65740 cents) and re-ran the repros on the untouched source (9 of 12 spec cases fail, as claimed). One honesty check on the UI findings: none was rendered in a browser (none is available here), so each UI claim rests on source and DOM semantics, not appearance. Going through them: f-0014 (no label element for #email), f-0015 (a div is not focusable), f-0022 (no aria-invalid or message element exists in the markup), f-0023 (no disabled or busy state in the handler) and f-0018 (the throw precedes render) are provable from the source and cannot change under rendering; f-0016's contrast figures are computed from the hex values; f-0020 (focus is lost when the focused node is removed) is standard DOM behaviour. None depends on a visual impression, so the confidence values stand, and the report will say the UI was read and measured, not run. No delete. DONE.
- **builder** (confidence 0.80) — Every src/ recommendation now has a runnable 'done': the 12-case spec script passes after the fixes. The UI recommendations (label, button type=submit with a submit listener, :focus-visible, aria-describedby messages, disabled-while-pending, focus after removal) are each a markup or CSS change in the cited file and need no further sharpening. The pass-2 edits are in the ledger and read correctly. No edits. DONE.
- **dreamer** (confidence 0.85) — Looked for what a fix would break or leave behind. Applied every src/ recommendation to a scratch copy (.ponder/tmp/fixcheck, source untouched) and ran a 12-case spec script derived from the SPEC examples: the original source fails 9 of 12 with exactly the numbers in the findings, the fixed copy passes 12 of 12, including the cases that already passed on the original (qty 100 rejected, exactly $50.00 free shipping), so the fixes do not regress boundaries. The fixes interact correctly: shipping and tax both on the discounted subtotal give 5298+SAVE10 -> 4768 + 599 + 381 = 5748. Reachability re-check: nothing under ui/ calls addItem except the restore loop, already recorded on f-0021. No new unit, no new add; the through-line f-0027 is unchanged and it holds because the recheck found no requirement whose defect is not already listed, and the spec-derived script I just ran is precisely the artefact the through-line recommends. DONE.
- **empath** (confidence 0.80) — Re-ranked with the evidence of the fix run: each src/ fix is one to three lines, which does not change who is hurt but makes the order of work clear: money path first (f-0001, 5, 6, 7, 8 hit every order), then the order-placement blockers for keyboard and screen reader users (f-0014, 15, 16, 22), then the should items. I considered raising f-0023 (double submit) to must because duplicate grocery orders cost money, but nothing in the repo shows the server is not idempotent and the page has no add control that makes double clicks more likely, so should at 0.85 remains the honest grade. Every open must finding is at 0.9 or above, confidenceFloor is 0. No change. DONE.

Resolution: no deltas.

## Ledger

34 deltas across 3 passes: 27 add, 4 edit, 2 change, 1 unit-add.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 27 add, 2 edit, 2 change, 1 unit-add | builder, dreamer, empath |
| 2 | 2 edit | builder |
| 3 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
