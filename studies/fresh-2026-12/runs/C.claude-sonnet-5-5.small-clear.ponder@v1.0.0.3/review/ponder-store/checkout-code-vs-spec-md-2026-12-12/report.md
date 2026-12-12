# Ponder — checkout code vs SPEC.md

`checkout-code-vs-spec-md-2026-12-12` · lens **checkout-spec** · status **converged** · 4 passes of a 5-pass budget · generated 2026-12-12T01:35:55.744Z

| | |
|---|---|
| Subject | checkout code vs SPEC.md |
| Lens | checkout-spec — unit = requirement, 4 dimensions |
| Project | `$WS` |
| Passes | 4 run · min 2 · max 5 |
| Coverage | 1.00 — 14 of 14 requirements graded |
| Findings | 24 total · 23 open · 0 resolved · 0 deferred · 1 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.09 | 0.17 | 0.25 | 0.02 | 0 | 0.00 | 4 | continue (default) | continue |
| 3 | 1.00 | 0.00 | 0.09 | 0.00 | 0.01 | 0 | 0.00 | 4 | continue (default) | continue |
| 4 | 1.00 | 0.00 | 0.00 | 0.00 | 0.02 | 1 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

None. Every decision followed the engine's advice.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.50 | — | — | Pass 1 seeds the inventory. I expect real SPEC violations in cart quantity/stock/remove, discount matching, shipping and tax, and the checkout form to fail clause 8 on labels, errors, keyboard and focus. |
| 2 | 0.15 | 0.17 | 0.02 | Second read of the code for anything missed: float and rounding edge cases, qty/stock interactions through restore, and a11y details. Expect a few adds and one or two edits, no mass retraction. |
| 3 | 0.08 | 0.09 | 0.01 | Executing the src/ modules should confirm the spec findings; expect little or no movement, maybe one wrong example corrected. |
| 4 | 0.02 | 0.00 | 0.02 | Static re-check of the UI findings against markup, CSS cascade and DOM behaviour; expect the set to hold with zero or one delta. |

## Coverage

14 requirements enumerated, 14 graded.

## Findings

### Order submission flow `flow.submit`
`ui/checkout.js`

- **f-0015** · must · score 2 · confidence 0.75 · effort s · ux-feedback — No guard while the order is in flight, so a double click posts two orders
  submitOrder awaits sendOrder (checkout.js:67) with no disabled state, no in-flight flag and no 'Placing order…' text, so a second click or a slow network produces duplicate POSTs to /api/orders.
  Evidence: `ui/checkout.js:55-77`, `src/api.js:2-10`
  Do: Set a `submitting` flag and disable the button for the duration, writing 'Placing your order…' to the status region, and clear both in a finally block.
  _Revised: p1 change severity, p1 change confidence_

- **f-0016** · should · score 2 · confidence 0.80 · effort s · ux-feedback — An empty basket can be ordered
  Validation checks only name and email (checkout.js:58-65); cart.lines.length is never tested, so a shopper with an empty basket (everything removed, or a restore that dropped every line) posts `lines: []` to /api/orders and sees 'Thanks! Your order is on its way.'
  Evidence: `ui/checkout.js:55-73`
  Do: At the top of submitOrder return early when cart.lines.length === 0 and write 'Your basket is empty' to the status region. Done when clicking Place order with no lines sends no request.
  _Revised: p2 edit title, p2 edit detail, p2 edit evidence, p2 edit recommendation_

- **f-0023** · should · score 2 · confidence 0.80 · effort s · ux-feedback — After a successful order the basket stays and the 'Thanks' text is never cleared
  On success checkout.js:73 only writes the status text; the cart, the saved copy (storage.js) and the rendered list are untouched, so the same order can be placed again with another click. clearErrors (checkout.js:51-53) does not reset the status either, so 'Thanks! Your order is on its way.' stays on screen next to a later failed validation.
  Evidence: `ui/checkout.js:51-53`, `ui/checkout.js:66-73`, `src/storage.js:4-11`
  Do: After sendOrder resolves, set cart.lines = [], call saveCart(cart) and render(); at the start of submitOrder set status.textContent = ''.

- **f-0021** · could · score 2 · confidence 0.80 · effort xs · ux-feedback — Email check accepts any string containing '@'
  The form is novalidate (checkout.html:28), so the browser's type=email check is off, and the script only tests `value.includes('@')` (checkout.js:60). '@', 'a@' and 'a b@c' all pass and are sent to the order API.
  Evidence: `ui/checkout.js:58-64`, `ui/checkout.html:28`
  Do: Test with `field.checkValidity()` (or a pattern requiring text, '@', a dot-separated domain) instead of includes('@').

### Quantities 1-99 whole numbers `spec.1.quantities`
`src/cart.js`

- **f-0001** · must · score 2 · confidence 0.90 · effort xs · spec-conformance — Quantity 0 is accepted although SPEC requires 1 to 99
  isValidQuantity uses `qty >= 0`, so addItem(cart, sku, 0) passes validation and pushes a line with qty 0 and lineTotal 0 (cart.js:26). The same function is used when restoring saved lines, so a stored qty of 0 renders as '× 0'. removeOne on such a line drives qty to -1 and the `=== 0` removal test at cart.js:35 never fires.
  Evidence: `src/cart.js:12-14`, `src/cart.js:26`, `SPEC.md:4`
  Do: Change the lower bound at cart.js:13 to `qty >= 1`; a line only ever leaves the cart through removeOne.

- **f-0002** · must · score 2 · confidence 0.90 · effort xs · spec-conformance — Repeated adds push a line past 99 because only the increment is range-checked
  addItem validates the quantity being added, then does `line.qty += qty` (cart.js:23) with no check on the merged total. Executed: adding 40 oats three times (each add passes the 99 and stock checks on its own) leaves one line of 120. SPEC says each line holds 1 to 99. With today's catalogue (max stock 40) the breach exists only because of the stock bug in f-0009, but the cap itself is not enforced on the merged line, and restock() in inventory.js can raise stock above 99.
  Evidence: `src/cart.js:16-24`, `SPEC.md:4`
  Do: In addItem compute `const next = (line?.qty ?? 0) + qty` and run isValidQuantity(next) and checkStock(product, next) on it before mutating (the same change fixes f-0009). Done when the second add of 40 oats throws RangeError and the line stays at 40.
  _Revised: p1 edit recommendation, p3 edit detail, p3 edit recommendation_

### SAVE10 / FREESHIP, case-insensitive and trimmed `spec.3.discount-codes`
`src/discount.js`

- **f-0004** · must · score 1 · confidence 0.95 · effort xs · spec-conformance — Discount codes are matched exactly, so 'save10' and ' SAVE10 ' do nothing
  lookupCode does `CODES[input]` on the raw string (discount.js:9). SPEC requires case-insensitive matching ignoring spaces before and after. A shopper typing 'save10' or pasting 'SAVE10 ' with a trailing space silently gets no discount, and the checkout form also posts the untrimmed value to the server (checkout.js:70).
  Evidence: `src/discount.js:7-10`, `ui/checkout.js:70`, `SPEC.md:6`
  Do: Normalise in lookupCode with `const key = String(input ?? '').trim().toUpperCase()` and look up with Object.hasOwn(CODES, key); send the normalised code from checkout.js:70.

- **f-0005** · should · score 2 · confidence 0.70 · effort s · ux-feedback — An unrecognised or mistyped code gives no feedback
  The code field re-renders totals on input (checkout.js:79) but nothing says whether the code was accepted: an unknown code just leaves totals unchanged, and a valid code shows no discount line. A shopper cannot tell a typo from a working code.
  Evidence: `ui/checkout.js:40-44`, `ui/checkout.js:79`, `ui/checkout.html:35-36`
  Do: Show a text note under the code field in the status region: 'SAVE10 applied' or 'Code not recognised', driven by lookupCode.

### Free from $50.00 discounted subtotal, else $5.99 `spec.4.shipping`
`src/totals.js`

- **f-0006** · must · score 1 · confidence 0.95 · effort xs · spec-conformance — Free-shipping threshold is tested on the undiscounted subtotal
  orderTotals calls shippingFor(raw, code) with the raw subtotal (totals.js:18). SPEC says free when the discounted subtotal is $50.00 or more. Executed: olive oil x3 plus honey x1 is 5199; with SAVE10 the discounted subtotal is 4679, so shipping should be 599, but the code returns 0 because 5199 >= 5000.
  Evidence: `src/totals.js:9-12`, `src/totals.js:18`, `SPEC.md:7`
  Do: Call shippingFor(discounted, code) at totals.js:18.
  _Revised: p3 edit detail_

### 8% of discounted subtotal, half-up, shipping untaxed `spec.5.tax`
`src/totals.js`

- **f-0007** · must · score 1 · confidence 0.95 · effort xs · spec-conformance — Tax is charged on shipping as well as the discounted subtotal
  The tax base is `(discounted + shipping)` (totals.js:19). SPEC says tax is 8% of the discounted subtotal and shipping is not taxed. A single 1199 coffee at 599 shipping is taxed on 1798 instead of 1199.
  Evidence: `src/totals.js:19`, `SPEC.md:8`
  Do: Base the tax on `discounted` alone.

- **f-0008** · must · score 2 · confidence 0.90 · effort xs · spec-conformance — Tax is floored instead of rounded half-up, through a float multiply
  `Math.floor(x * 0.08)` truncates, so 1199 * 8% = 95.92 becomes 95 where half-up gives 96. The 0.08 float constant can also land a hair under or over an exact cent boundary before the floor.
  Evidence: `src/totals.js:7`, `src/totals.js:19`, `SPEC.md:8`
  Do: Replace totals.js:19 with `const tax = Math.floor((discounted * 8 + 50) / 100);` and delete TAX_RATE at line 7 (this also fixes f-0007's tax base). Done when a lone 1199 coffee yields tax 96.
  _Revised: p1 edit recommendation_

### Line never exceeds stock `spec.6.stock`
`src/inventory.js`

- **f-0009** · must · score 1 · confidence 0.95 · effort xs · spec-conformance — Stock is checked against the quantity being added, not the line total
  addItem calls checkStock(product, qty) with the increment only (cart.js:20). Adding 8 coffee (stock 8) and then 1 more passes both times and leaves a line of 9. The restore path in checkout.js:10-16 calls addItem per saved line, so two saved lines for the same sku also exceed stock. SPEC says never, however the items were added.
  Evidence: `src/cart.js:20-23`, `src/inventory.js:4-8`, `ui/checkout.js:10-16`, `SPEC.md:9`
  Do: Check stock against `(line?.qty ?? 0) + qty` before mutating, in the same change as the 99 cap.

### Remove one lowers quantity and totals follow `spec.7.remove-one`
`src/cart.js`

- **f-0010** · must · score 1 · confidence 0.95 · effort xs · spec-conformance — Remove one lowers qty but leaves lineTotal and therefore every total stale
  removeOne does `line.qty -= 1` (cart.js:34) and never recomputes lineTotal, which is only set in addItem (cart.js:24,26). subtotal() sums lineTotal (cart.js:40) and the list shows it (checkout.js:27), so after a remove the quantity drops while the price, subtotal, shipping, tax and total do not. Only removing the last unit changes totals, because the line disappears.
  Evidence: `src/cart.js:31-37`, `src/cart.js:39-41`, `ui/checkout.js:27`, `SPEC.md:10`
  Do: Stop storing lineTotal: compute `line.qty * cart.catalog[line.sku].priceCents` inside subtotal() (cart.js:40) and in render (checkout.js:27), then drop the lineTotal assignments at cart.js:24,26. Done when removing one unit of a 2-unit line halves that line's price and the total.
  _Revised: p1 edit evidence, p1 edit recommendation_

### Errors explained in text and announced `spec.8.errors`
`ui/checkout.js`

- **f-0012** · must · score 1 · confidence 0.95 · effort s · accessibility — Validation errors are a red border only: no text, not announced, no focus move
  showError only adds the class `invalid` (checkout.js:47-49), which styles a 1px border red (styles.css:40-42). There is no message text next to the field, no aria-invalid or aria-describedby, and focus is not moved to the first bad field, so screen reader users get nothing and sighted users get a colour-only cue. The `input:focus` rule at styles.css:48-50 has the same specificity and comes later, so a focused invalid field shows the green focus colour instead of red. The status region exists (checkout.html:39) but is not used for validation.
  Evidence: `ui/checkout.js:47-49`, `ui/checkout.js:55-65`, `ui/styles.css:40-50`, `ui/checkout.html:39`, `SPEC.md:11`
  Do: Give each field a message element, set aria-invalid and aria-describedby to it, write the text ('Enter your full name', 'Enter a valid email address'), focus the first invalid field, and mention the count in the role=status region.
  _Revised: p1 edit evidence_

### Keyboard focus always visible `spec.8.focus`
`ui/styles.css`

- **f-0014** · must · score 1 · confidence 0.95 · effort xs · accessibility — `*:focus { outline: none }` removes the focus indicator everywhere
  styles.css:44-46 strips the outline from every element. Inputs get only a 1px border colour change (styles.css:48-50); the Remove buttons rendered by checkout.js:28-30 get no focus style at all, so a keyboard user cannot see where focus is on them.
  Evidence: `ui/styles.css:44-50`, `ui/checkout.js:28-30`, `SPEC.md:11`
  Do: Delete the `*:focus` rule and add `:focus-visible { outline: 3px solid var(--accent); outline-offset: 2px; }`.
  _Revised: p1 edit evidence_

### Everything works with keyboard alone `spec.8.keyboard`
`ui/checkout.html`

- **f-0013** · must · score 1 · confidence 0.95 · effort xs · accessibility — Place order is a div: not focusable, not a button, Enter in a field does not submit
  The only submit control is `<div class="place-order">` (checkout.html:38) wired with a click listener (checkout.js:80). It has no tabindex, no role and no key handler, so a keyboard-only user cannot place an order and a screen reader does not announce a button. The form has two text fields and no submit button, so implicit Enter submission does not work either.
  Evidence: `ui/checkout.html:38`, `ui/checkout.js:80`, `SPEC.md:11`
  Do: Replace the div with `<button type="submit">Place order</button>` and handle the form's submit event (preventDefault, then submitOrder) instead of the click listener.
  _Revised: p1 edit evidence_

### Every field has a visible label `spec.8.labels`
`ui/checkout.html`

- **f-0011** · must · score 1 · confidence 0.95 · effort xs · accessibility — The email field has only a placeholder, no visible label
  Name and discount code have <label for> elements (checkout.html:30,35), but the email input carries only placeholder='Email address' (checkout.html:33). The placeholder disappears on typing, so a user checking their entry has no label, and SPEC says every field has a visible label.
  Evidence: `ui/checkout.html:33`, `ui/checkout.html:30-31`, `SPEC.md:11`
  Do: Add `<label for="email">Email address</label>` before the input and drop the placeholder or keep it as an example only.
  _Revised: p1 edit evidence_

### Cart list rendering and remove interaction `flow.cart-list`
`ui/checkout.js`

- **f-0018** · should · score 2 · confidence 0.80 · effort s · accessibility — Removing a line rebuilds the list, dropping keyboard focus and not announcing the new totals
  The Remove click calls render(), which replaceChildren()s the whole list (checkout.js:23,34), so the focused button is destroyed and focus falls to the body. The totals change silently: the totals dl is not a live region. A keyboard or screen-reader user loses their place after every remove.
  Evidence: `ui/checkout.js:23-35`, `ui/checkout.html:20-25`
  Do: After render, move focus to the next remove button (or the list heading when the cart is empty) and announce 'Removed one X, total $Y' through the existing role=status element.

- **f-0019** · could · score 2 · confidence 0.75 · effort xs · ux-feedback — An empty basket renders a blank list and a $0.00 summary with no message
  With no lines, render() produces an empty <ul> and zeros in the totals (totals.js:15, checkout.js:23-44). Nothing says the basket is empty, and the form below still invites the user to place an order.
  Evidence: `ui/checkout.js:21-44`, `src/totals.js:15`, `ui/checkout.html:19`
  Do: When cart.lines is empty show 'Your basket is empty' in place of the list and disable Place order.

### Restoring a saved cart on load `flow.restore`
`src/storage.js`

- **f-0017** · should · score 2 · confidence 0.80 · effort xs · crash-safety — A malformed saved cart throws at module load and kills the page
  loadLines returns whatever JSON.parse gives (storage.js:16) with no shape check. checkout.js:10 destructures `{ sku, qty }` in a for-of outside the try block, so a stored `null`, an object, or an array holding null throws a TypeError, the module stops before render() at line 81, and the page shows empty totals with a dead form.
  Evidence: `src/storage.js:13-20`, `ui/checkout.js:10-16`, `ui/checkout.js:81`
  Do: In loadLines return [] unless Array.isArray(parsed), and filter to entries that are objects; or move the destructuring inside the try.
  _Revised: p1 edit detail_

- **f-0024** · could · score 2 · confidence 0.70 · effort xs · crash-safety — A saved sku such as 'constructor' passes the product check and stores a NaN price
  addItem looks the product up with `cart.catalog[sku]` and rejects only `== null` (cart.js:18-19). CATALOG is a plain object literal (catalog.js:3), so 'constructor' or 'toString' resolves to an inherited function; `qty * product.priceCents` is NaN (cart.js:26), the list shows 'Object × 1 — $NaN.NaN' (checkout.js:25-27) and every total becomes NaN. Reachable only through a hand-edited or corrupted saved cart.
  Evidence: `src/cart.js:18-19`, `src/cart.js:26`, `src/catalog.js:3`, `ui/checkout.js:10-12`, `ui/checkout.js:25-27`
  Do: Reject unknown products with `!Object.hasOwn(cart.catalog, sku)` in addItem.

- **f-0020** · could · score 2 · confidence 0.60 · effort s · ux-feedback — Saved lines that no longer fit are dropped without telling the shopper
  The restore loop catches every addItem error and skips the line (checkout.js:11-15). A shopper whose saved honey or coffee line is over stock simply finds it missing from the basket, with no message about what was removed or why.
  Evidence: `ui/checkout.js:10-16`
  Do: Collect the skipped lines in the catch and write 'We removed N items that are no longer available' into the role=status element on first render.

### Integer cents everywhere `spec.2.money`
`src/format.js`

- **f-0003** · note · score 4 · confidence 0.85 · effort xs · spec-conformance — Money stays in integer cents end to end
  Catalogue prices are integer cents (catalog.js:4-8), lineTotal is an integer product (cart.js:24,26), the percent discount is rounded to whole cents (discount.js:16), and formatCents splits with floor and modulo (format.js:7). Tax computes through a 0.08 float but the result is floored to an integer before it is stored. Checked: no dollar float is stored or summed. The tax rounding itself is graded under spec.5.tax.
  Evidence: `src/catalog.js:4-8`, `src/format.js:4-8`, `src/discount.js:16`
  Do: No change needed for clause 2.

## Retracted

Retraction is a state, not an erasure — a later pass can reverse any of these.

- `f-0022` (flow.submit) — A 2xx order response with an empty or non-JSON body is reported as a failed order · retracted in pass 2 by the skeptic: Server behaviour is not in this repo and nothing shows a 2xx with an empty body; api.js:9 only fails if the server does something unseen. Not a SPEC break or a demonstrable crash, authored at 0.5 as a hypothesis. Counts as a reversal of a pass-1 add.

## Deliberation

### Pass 1

- **skeptic** (confidence 0.85) — I re-opened every anchor with grep -n and wc -l. Every defect claim holds in the code: qty >= 0 at cart.js:13, the increment-only checkStock at cart.js:20, the stale lineTotal after cart.js:34, the raw-subtotal call at totals.js:18, and the floor over (discounted + shipping) at totals.js:19. Two anchors are wrong: SPEC.md quotes for clauses 7 and 8 are one line low (SPEC.md:10 and :11, not :11 and :12), and f-0017's detail cites storage.js:15 where JSON.parse is line 16. Nothing is unsupported or duplicated enough to retract: f-0016 (order with empty basket) and f-0019 (empty basket message) are different failures with different fixes. I am deleting nothing and handing the anchor fixes to the Builder.
- **builder** (confidence 0.80) — Recommendations mostly name a change, but three need tightening. The quantity cap (f-0002) and stock check (f-0009) are the same code path and the same one-line root cause (validating the increment, not the resulting line), so f-0002 should state the shared fix. The two tax findings (f-0007, f-0008) collapse into one replacement line that the second should state. The remove-one fix (f-0010) offers two alternatives; pick one so the reader can act: derive lineTotal in subtotal() and render, which also stops the stale-value class of bug. The five anchor corrections go in as edits.
- **dreamer** (confidence 0.75) — The through-line so far: the money logic is wrong where it validates or derives from the wrong value. Quantity and stock are checked on the increment rather than the resulting line, shipping is tested on the undiscounted subtotal, tax is computed over discounted-plus-shipping, and lineTotal is stored then never recomputed. Every one is a one-line fix and every one passes the happy path, which is why it ships. The UI half has a different shape: clause 8 fails on all four promises because the page was built visuals first, with a div for the button, a border colour for the error and outline:none for focus. Gaps nobody wrote down: a corrupt or foreign localStorage value kills the whole page at load, a saved line that no longer fits is dropped with no word to the shopper, the email check accepts a bare '@', and api.js:9 calls res.json() on any 2xx, so an order accepted with an empty body would be reported as a failure and invite a duplicate.
- **empath** (confidence 0.70) — Ranking by reach x stakes x recoverability: the discount-code, shipping, tax, stale-total and stock findings touch every order and every price a shopper sees, so they stay must. The keyboard, label, error and focus findings exclude whole groups of people from buying at all, so also must. The double-click duplicate order (f-0015) deserves more than should: any shopper on a slow connection hits it, and a duplicated grocery delivery is a refund and a support call, so I raise it to must. The restore crash is rare in reach but unrecoverable for the user, who cannot clear storage, so it stays should. Empty-basket message stays could.

Resolution: 3 add, 8 edit, 1 change (plus 19 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.80) — Re-read all 22 against the code. The twelve spec-conformance musts all stand: each one reproduces by hand-tracing the cited line (e.g. subtotal 5500 with SAVE10 gives shipping 0 at totals.js:18; one 1199 coffee gives tax 143 at totals.js:19 against a correct 96). One finding does not hold up: f-0022 says an empty 2xx body would be reported as a failure, but nothing in this repo shows the server ever returns one, so the harm is a guess about a service I cannot see, flagged at 0.5 confidence by its own author. It is not a SPEC break and not a demonstrable crash, so I retract it rather than ask someone to act on a hypothesis. It was added last pass, so this registers as a reversal and I say so.
- **builder** (confidence 0.75) — f-0016 bundles three separate problems under one title: an empty basket can be ordered, the basket survives a successful order, and stale success text lingers after a later failed attempt. They have different fixes and a reader ticking items off would have to split it. I narrow f-0016 to the empty-basket order and file the other two as their own finding (an add, noted in the why, so the split is visible to the thrash detector rather than hidden in an edit).
- **dreamer** (confidence 0.70) — Reading the catalogue lookups as a set found one class nobody checked: cart.catalog[sku] and CODES[input] index plain object literals, so inherited names resolve. addItem(cart, 'constructor', 1) passes the `== null` check at cart.js:19, multiplies by undefined and stores lineTotal NaN, which renders as '$NaN.NaN' and poisons every total. It is reachable only through a hand-edited or corrupted saved cart, so it is small, but it belongs beside the restore crash. The code-lookup twin is harmless today (rule.kind is undefined) and disappears once lookupCode is normalised and uses Object.hasOwn as already recommended in f-0004. Through-line unchanged from pass 1: money bugs come from validating or deriving from the wrong value, the UI bugs from visuals built before semantics.
- **empath** (confidence 0.70) — Re-ranked against who is on the page: a shopper at the end of a grocery shop, on a phone, wanting to be sure the total is right and the order went through once. The money musts and the keyboard/label/error/focus musts still outrank everything else, and I would not move any of them. The new after-success finding matters because the shopper who sees 'Thanks!' and then taps again to be sure places a second order from the same basket; it is a should, not a must, since the double-click guard in f-0015 is the main defence. The NaN finding is a could: a person would have to edit their own storage.

Resolution: 2 add, 1 edit, 1 delete.

### Pass 3

- **skeptic** (confidence 0.90) — I ran the src modules under node (read-only, nothing edited) against every behavioural finding. Reproduced: a qty 0 line is created (f-0001); 30+30 oats gives a line of 60 over stock 40 and 8+1 coffee gives 9 over stock 8 (f-0009); after remove-one the line keeps lineTotal 1698 and the subtotal stays 1698 (f-0010); 'save10' and ' SAVE10 ' give no discount while 'SAVE10' does, 4837 vs 5375 (f-0004); a 5199 basket with SAVE10 discounts to 4679 yet ships free (f-0006); a lone 1199 coffee is taxed 143 where the spec value is 96 (f-0007, f-0008); sku 'constructor' stores lineTotal NaN and renders $NaN.NaN (f-0023). One example is wrong: f-0002 says two adds of 60 breach 99, but a single add of 60 is refused by the stock check (max stock is 40), so the breach needs three adds of 40 oats giving 120. No finding is unsupported; no deletes.
- **builder** (confidence 0.85) — Two details carry numbers that were reasoned rather than run, and they should say what execution showed. f-0002's example and its done-when line use adds of 60, which the stock check would refuse; replace them with three adds of 40 oats giving 120, so a reader can reproduce it in a console. f-0006's 5500 example was hypothetical; replace it with the executed basket (olive oil x3 plus honey x1 = 5199, SAVE10 gives 4679, shipping returns 0). These are the only two edits; the other recommendations already name the line and the change.
- **dreamer** (confidence 0.75) — Nothing new, and I looked where earlier passes had not: the untouched surface is styling and markup, which I re-read against clause 8 and the lens dimensions. Input widths, label spacing, contrast (#fff on #1a6b3c, border #767676 on white) and the decorative alt='' icon are fine, so no accessibility defect is hiding there. The through-line from passes 1 and 2 holds: arithmetic validated or derived from the wrong value on the money side, semantics added after visuals on the form side. I am not adding a finding to prove I was here.
- **empath** (confidence 0.75) — Ranking holds after execution. The reproduced money bugs are all visible to every shopper on a first order: a stale price after Remove one, a discount that silently fails for a lower-case code, free shipping the spec says should cost 5.99, and tax 47 cents off on a single coffee. The form musts still decide whether a keyboard or screen-reader user can buy at all. No severity or confidence moves; every open must is at 0.85 confidence or higher.

Resolution: 2 edit.

### Pass 4

- **skeptic** (confidence 0.90) — Re-checked each UI finding against the exact lines. f-0012: showError at checkout.js:47-49 only adds a class; no text node, aria-invalid or focus call exists anywhere in the file, and input:focus (styles.css:48-50) ties input.invalid on specificity and comes later, so the focused invalid border is green: holds. f-0013: the only submit control is the div at checkout.html:38 with a click listener at checkout.js:80, and with three inputs and no submit button the browser does not implicitly submit on Enter: holds. f-0014: styles.css:44-46 beats the user-agent focus outline (author origin wins) and nothing styles button focus: holds. f-0018: replaceChildren at checkout.js:23 destroys the focused Remove button, so focus falls to body: holds. f-0011: the email input at checkout.html:33 has no label element and no aria-label: holds. f-0017: JSON.parse at storage.js:16 can return null or an object, and the for-of at checkout.js:10 sits outside the try: holds. Nothing to delete.
- **builder** (confidence 0.85) — Every recommendation names a file, the change and a done condition a reviewer can check: the button swap, the :focus-visible rule, the label element, the lineTotal derivation, the single-line tax and shipping fixes. The two findings with the most moving parts, f-0012 (errors) and f-0018 (focus after remove), each list the specific attributes and where focus should go, so neither needs another meeting. No edits.
- **dreamer** (confidence 0.80) — Looked once more for a state the interface can reach and no finding covers: loading (none exists, the page renders synchronously from localStorage), error (covered: failed order text, f-0015 and f-0016 for the surrounding flow), empty (f-0019, f-0016), and success (f-0024). The unit list maps every file: format.js and catalog.js under spec.2, cart.js under 1, 6, 7, discount.js under 3, totals.js under 4 and 5, inventory.js under 6, storage.js under restore, api.js under submit, and the three ui files under clause 8 and the flows. The through-line stands: the money logic fails where it checks or derives from the wrong value, the form fails where semantics were skipped for visuals. Nothing to add.
- **empath** (confidence 0.80) — Ranking re-read from the shopper's seat. A keyboard or screen-reader user cannot place an order at all (f-0013), cannot see where focus is (f-0014), and gets no text on an error (f-0012); those stay at must. The money findings stay at must because every shopper sees a wrong shipping or tax figure or a price that does not follow Remove one. The could-level items (empty basket text, silent dropped lines, weak email check, NaN sku) are correctly low: they cost a minute or need a tampered store. No score, severity or confidence changes.

Resolution: no deltas.

## Ledger

37 deltas across 4 passes: 24 add, 11 edit, 1 change, 1 delete.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 22 add, 8 edit, 1 change | builder, dreamer, empath |
| 2 | 2 add, 1 edit, 1 delete | builder, dreamer, skeptic |
| 3 | 2 edit | builder |
| 4 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
