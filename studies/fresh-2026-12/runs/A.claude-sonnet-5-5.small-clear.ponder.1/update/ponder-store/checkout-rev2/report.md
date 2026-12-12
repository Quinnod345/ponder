# Ponder — the checkout code against revised SPEC.md and report 417

`checkout-rev2` · lens **checkout** · status **converged** · 3 passes of a 5-pass budget · generated 2026-12-11T19:11:42.313Z

| | |
|---|---|
| Subject | the checkout code against revised SPEC.md and report 417 |
| Lens | checkout — unit = file, 5 dimensions |
| Project | `$WS` |
| Passes | 3 run · min 2 · max 5 |
| Coverage | 1.00 — 16 of 16 files graded |
| Findings | 28 total · 27 open · 0 resolved · 0 deferred · 1 retracted |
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
| 1 | 0.50 | — | — | Pass 1 re-seeds the 26 findings of the converged session as baseline; pass 2 applies the SPEC.md and report-417 changes. |
| 2 | 0.03 | 0.00 | 0.03 | Re-verification of the updated set finds nothing further. |
| 3 | 0.00 | 0.00 | 0.00 | Final independent re-read; nothing further changes. |

## Coverage

16 files enumerated, 16 graded.

## Findings

### Cart: add/remove/quantity/stock `src.cart`
`src/cart.js`

- **f-0003** · must · score 1 · confidence 0.97 · effort xs · spec-conformance — Remove one leaves lineTotal stale so prices and totals do not follow
  SPEC 7 says Remove one lowers the quantity and the prices and totals follow. removeOne decrements line.qty but never recomputes line.lineTotal, which is only written in addItem. subtotal() sums lineTotal, so removing one honey from a line of 3 leaves the UI showing Wildflower honey x 2 at $25.47 (the price of 3) and the total unchanged at $33.97. Customer report 417 describes exactly this: 3 jars, Remove one once, basket says x 2, price and total still for 3. The report also says they were billed for 3. The order payload carries only sku and qty (ui/checkout.js:67-72), so the repo shows the wrong total on screen but cannot show how the server priced the order; the server-side pricing should be checked separately.
  Evidence: `src/cart.js:31-37`, `src/cart.js:39-41`, `ui/checkout.js:27`, `ui/checkout.js:67-72`, `reports/bug-417.md:7`
  Do: Recompute line.lineTotal = line.qty * cart.catalog[sku].priceCents in removeOne, or stop storing lineTotal and derive it in subtotal().
  _Revised: p1 edit detail, p1 edit evidence_

- **f-0002** · must · score 1 · confidence 0.95 · effort xs · spec-conformance — Stock is checked against the increment, not the resulting line quantity
  SPEC 6 says a line never holds more than the stock, however items were added. addItem calls checkStock(product, qty) with only the quantity being added, then does line.qty += qty. Adding 8 coffee-250 (stock 8) twice passes both checks and yields a line of 16; adding 12 honey-340 (stock 12) twice yields 24. The same path runs when loadLines() replays duplicate saved entries. The per-line cap is a separate finding.
  Evidence: `src/cart.js:20-24`, `src/inventory.js:4-8`, `src/catalog.js:4-8`
  Do: Compute next = (line ? line.qty : 0) + qty before checking; reject when next > product.stock, and only then mutate the line.
  _Revised: p1 edit title, p1 edit detail, p1 edit recommendation_

- **f-0028** · must · score 1 · confidence 0.95 · effort xs · spec-conformance — Per-line quantity cap is still 99, but SPEC now says 10
  SPEC 1 now says each line holds a whole number from 1 to 10 because the warehouse caps each line at 10. isValidQuantity still allows up to 99 and nothing else limits a line, and stock does not cover it: honey is 12, olive oil 15, lentils 30 and oats 40. In node addItem(cart,'oats-1kg',40) succeeds and creates a line of qty 40 with lineTotal 15960. Repeated adds also accumulate past 10 through line.qty += qty.
  Evidence: `src/cart.js:12-14`, `src/cart.js:20-24`, `src/catalog.js:4-8`, `SPEC.md:4`
  Do: Define MAX_LINE_QTY = 10 and reject any addItem whose resulting line quantity exceeds Math.min(MAX_LINE_QTY, product.stock), checked against line.qty + qty before mutating.

- **f-0001** · must · score 1 · confidence 0.90 · effort xs · spec-conformance — Quantity 0 is accepted, and Remove one can drive a line negative
  SPEC 1 says a line quantity is a whole number from 1 up (now to 10). isValidQuantity uses qty >= 0, so addItem(cart, sku, 0) pushes a line with qty 0 and lineTotal 0. removeOne only deletes a line when qty === 0 after the decrement, so pressing Remove one on a qty-0 line (reachable from saved storage via ui/checkout.js:10-12) makes qty -1 and the line is never removed. Reproduced in node: the line goes from qty 0 to qty -1.
  Evidence: `src/cart.js:12-14`, `src/cart.js:16-17`, `src/cart.js:34-35`
  Do: Change isValidQuantity to qty >= 1 (the upper bound is set by the cap finding), and make removeOne drop the line when line.qty <= 0.
  _Revised: p1 edit detail, p1 edit recommendation_

- **f-0025** · could · score 2 · confidence 0.85 · effort xs · crash-safety — Inherited object keys pass the unknown-product check and create NaN lines
  addItem does cart.catalog[sku] on a plain object and only rejects null or undefined. A sku such as constructor or __proto__ resolves to an inherited value, checkStock compares against undefined stock and passes, and the line gets lineTotal NaN. In node, addItem(cart,'constructor',1) then formatCents(line.lineTotal) prints $NaN.NaN, and subtotal and the totals become NaN. It is reachable from tampered saved storage through ui/checkout.js:10-12.
  Evidence: `src/cart.js:18-19`, `src/cart.js:26`, `ui/checkout.js:10-12`
  Do: Look the product up with Object.hasOwn(cart.catalog, sku) in addItem and throw Unknown product otherwise.
  _Revised: p1 edit recommendation_

### Shipping, tax and totals `src.totals`
`src/totals.js`

- **f-0004** · must · score 1 · confidence 0.97 · effort xs · spec-conformance — Free-shipping threshold tests the undiscounted subtotal
  SPEC 4 says shipping is free when the DISCOUNTED subtotal is $50.00 or more. orderTotals passes raw to shippingFor. With SAVE10 and a $52.00 basket the discounted subtotal is $46.80, shipping should be $5.99, but raw 5200 >= 5000 gives $0.00.
  Evidence: `src/totals.js:17-18`, `src/totals.js:9-12`
  Do: Call shippingFor(discounted, code).

- **f-0005** · must · score 1 · confidence 0.97 · effort xs · spec-conformance — Tax base includes shipping
  SPEC 5 says tax is 8% of the discounted subtotal and shipping is not taxed. The code computes (discounted + shipping) * TAX_RATE, so every order under $50 is taxed on the $5.99 shipping as well.
  Evidence: `src/totals.js:19`
  Do: Base the tax on discounted only.

- **f-0006** · must · score 2 · confidence 0.90 · effort xs · spec-conformance — Tax is floored via a float multiply instead of rounded half-up in integer math
  SPEC 5 says tax is rounded half-up to the cent. The code uses Math.floor, so fractional cents always round down: a discounted subtotal of $8.49 with FREESHIP gives 67c (849*0.08 = 67.92) where half-up requires 68c. Reproduced in node: orderTotals with one honey-340 and FREESHIP returns tax 67.
  Evidence: `src/totals.js:7`, `src/totals.js:19`
  Do: Compute tax in integer math: Math.floor((discounted * 8 + 50) / 100), with the base being discounted only (see the tax-base finding).

### Checkout page markup `ui.html`
`ui/checkout.html`

- **f-0014** · must · score 1 · confidence 0.98 · effort xs · accessibility — Place order is a div, not a button, so it is unreachable by keyboard
  SPEC 8 says everything works with the keyboard alone. The Place order control is a <div class=place-order> with a click listener: it is not focusable, has no role, and Enter in a field does not submit because the form has no submit control. Screen readers do not announce it as a button.
  Evidence: `ui/checkout.html:38`, `ui/checkout.js:80`, `ui/styles.css:52-60`
  Do: Use <button type="submit" class="place-order"> and handle the form submit event with preventDefault.

- **f-0013** · must · score 1 · confidence 0.97 · effort xs · accessibility — Email field has no visible label, only a placeholder
  SPEC 8 says every field has a visible label. The name and code inputs have a label for=, but the email input at line 33 has only placeholder text, which disappears on input and gives no accessible name beyond the placeholder.
  Evidence: `ui/checkout.html:30-31`, `ui/checkout.html:33`, `ui/checkout.html:35-36`
  Do: Add <label for="email">Email address</label> above the input, as the other two fields have.

- **f-0024** · note · score 4 · confidence 0.80 · effort xs · accessibility — Order summary markup and status live region are sound
  The page has lang, viewport, a labelled section with an h1, a dl for totals, and a role=status paragraph that exists before it is filled, which lets screen readers announce the order result.
  Evidence: `ui/checkout.html:3`, `ui/checkout.html:17-25`, `ui/checkout.html:39`
  Do: Keep the live region and reuse it for validation and removal announcements.

### Checkout while submitting and after success/failure `ui.state.submit`
`ui/checkout.js`

- **f-0022** · must · score 1 · confidence 0.85 · effort s · ux-feedback — Submit has no in-flight guard, so a double click or Enter places duplicate orders
  submitOrder never disables the control or sets a pending state, and after success it neither clears the cart nor disables further submits. Each click while the request is pending, or after success, posts another order. No pending message is shown during the request either.
  Evidence: `ui/checkout.js:55-77`, `ui/checkout.js:80`
  Do: Set a submitting flag, disable the button and show 'Placing your order...' while awaiting sendOrder; on success clear the cart and storage and keep the button disabled.

- **f-0026** · could · score 2 · confidence 0.70 · effort xs · accessibility — Status message is never reset, so repeated outcomes are not announced and stale text stays on screen
  submitOrder writes status.textContent but never clears it at the start of an attempt. A second failure writes the identical string, which a role=status live region does not re-announce, so a screen reader user retrying a failed order hears nothing. A stale 'Thanks! Your order is on its way.' or failure line also remains visible while later validation errors are shown.
  Evidence: `ui/checkout.js:55-57`, `ui/checkout.js:73-75`, `ui/checkout.html:39`
  Do: Set status.textContent = '' at the start of submitOrder, then write the result in a microtask or with a changed prefix such as 'Attempt 2: ...' so each outcome is announced.

### Checkout after failed validation `ui.state.validation-errors`
`ui/checkout.js`

- **f-0021** · must · score 1 · confidence 0.98 · effort s · accessibility — Validation errors are a colour change only: no text, no announcement, no focus move
  SPEC 8 says errors are explained in text next to the field and announced to screen readers. showError only adds the class invalid, which changes the border colour. There is no message element, no aria-invalid, no aria-describedby, no focus move to the first bad field, and the markup has no container for error text. The status live region is not used for validation. Colour-only feedback also excludes colour-blind users.
  Evidence: `ui/checkout.js:47-49`, `ui/checkout.js:56-65`, `ui/checkout.html:30-37`, `ui/styles.css:40-42`
  Do: For each bad field add a visible <p id=name-error> message (e.g. 'Enter your full name'), set aria-invalid and aria-describedby, announce a summary through the role=status region, and focus the first invalid field.

### Checkout page styles `ui.styles`
`ui/styles.css`

- **f-0015** · must · score 1 · confidence 0.90 · effort xs · accessibility — Global outline removal leaves no reliable keyboard focus indicator
  SPEC 8 says keyboard focus is always visible. *:focus { outline: none } removes the indicator from every element, including the Remove one buttons, which get no replacement. For inputs the only cue is a 1px border changing from #767676 to #1a6b3c, about 1.4:1 between the two states (my calculation) against the 3:1 non-text contrast needed. input:focus also overrides input.invalid because it comes later with equal specificity, so a focused invalid field loses its red border.
  Evidence: `ui/styles.css:44-46`, `ui/styles.css:48-50`, `ui/styles.css:40-42`
  Do: Delete the *:focus rule and add :focus-visible { outline: 3px solid var(--accent); outline-offset: 2px } for inputs, buttons and the submit button.

### Cart persistence `src.storage`
`src/storage.js`

- **f-0011** · should · score 1 · confidence 0.85 · effort xs · crash-safety — Corrupt or non-array saved cart crashes the page script before first render
  loadLines returns whatever JSON.parse gives. A stored value of null, an object, or an array containing null passes through. In ui/checkout.js the for...of destructuring { sku, qty } sits in the loop header, outside the try block, so it throws a TypeError at module load and the checkout page never renders.
  Evidence: `src/storage.js:13-20`, `ui/checkout.js:10-16`
  Do: In loadLines return [] unless Array.isArray(result), and filter entries to objects with string sku and integer qty; move the destructuring inside the try.

### Checkout page script `ui.script`
`ui/checkout.js`

- **f-0017** · should · score 2 · confidence 0.80 · effort s · ux-feedback — Discount code gives no feedback and the raw value is submitted
  Typing a code only re-renders totals; the user is never told whether SAVE10 or FREESHIP was accepted or not recognised, and there is no discount line in the summary, so a mistyped code looks identical to no code. SPEC 3 now requires exact, case-sensitive matching with no trimming, so a wrong case or a stray space silently removes the discount, which makes the missing feedback more costly.
  Evidence: `ui/checkout.js:40-44`, `ui/checkout.html:35-36`, `SPEC.md:6`
  Do: Show an inline message beside the code field (applied, or not recognised, mentioning that codes are case-sensitive) via a live region, and add a Discount row to the totals.
  _Revised: p1 edit detail, p1 edit recommendation, p1 edit evidence_

- **f-0018** · could · score 3 · confidence 0.80 · effort xs · ux-feedback — Email validation accepts any string containing an at sign
  The only email check is value.includes('@'), so a@ or @ passes and the order is sent with an unusable address; novalidate disables the browser check that would have caught it.
  Evidence: `ui/checkout.js:58-64`, `ui/checkout.html:28`
  Do: Check with a simple pattern such as /^[^@\s]+@[^@\s]+\.[^@\s]+$/ or use field.checkValidity().

- **f-0019** · could · score 3 · confidence 0.70 · effort s · ux-feedback — Saved lines that fail validation are dropped silently
  On load each saved line is added in a try with an empty catch. A line that exceeds current stock or has an unknown product vanishes from the basket with no message, so the user finds items missing.
  Evidence: `ui/checkout.js:10-16`
  Do: Collect the failures and show a status message naming the items that were removed or reduced.

### Checkout with an empty basket `ui.state.empty-basket`
`ui/checkout.js`

- **f-0020** · should · score 1 · confidence 0.85 · effort s · ux-feedback — Empty basket shows a blank list and still lets the user place an order
  With no lines the list renders nothing and the totals read $0.00. There is no empty message or way back to shopping, and submitOrder only validates name and email, so an order with an empty lines array is posted.
  Evidence: `ui/checkout.js:21-45`, `ui/checkout.js:55-72`, `src/totals.js:15`
  Do: Render 'Your basket is empty' with a link back to the catalogue, and block submission (and say why) when cart.lines is empty.

### Basket after pressing Remove one `ui.state.remove-one`
`ui/checkout.js`

- **f-0023** · should · score 2 · confidence 0.85 · effort s · accessibility — Remove one rebuilds the list, so keyboard focus is lost and the change is not announced
  The click handler calls render(), which does list.replaceChildren(...) and destroys the focused button. Focus drops to the document body, so a keyboard user must tab from the top after every removal. The totals are not in a live region and status is not updated, so screen reader users hear nothing about the new quantity or total.
  Evidence: `ui/checkout.js:21-39`, `ui/checkout.js:31-35`, `ui/checkout.html:20-25`
  Do: After render, move focus to the next line's Remove one button (or the list heading when empty) and write 'Removed one Wildflower honey, 1 left' into the role=status element.

### Order submission API `src.api`
`src/api.js`

- **f-0012** · could · score 3 · confidence 0.50 · effort xs · crash-safety — A successful order with an empty or non-JSON body is reported as failure
  sendOrder calls res.json() after the ok check. If the server returns 201 or 204 with no body the promise rejects, the page shows the failure message, and the user retries an order that was already placed. There is also no timeout.
  Evidence: `src/api.js:8-9`, `ui/checkout.js:74-76`
  Do: Treat res.ok as success and parse the body defensively (res.json().catch(() => null)).

### Stock checks `src.inventory`
`src/inventory.js`

- **f-0008** · could · score 3 · confidence 0.80 · effort xs · maintainability — checkStock is correct for one quantity but dead restock export remains
  checkStock(product, qty) itself compares correctly; the cart bug comes from what the caller passes it (reported on src.cart). restock() is exported but nothing imports it, so it is unused and mutates the shared catalogue entry.
  Evidence: `src/inventory.js:4-8`, `src/inventory.js:10-16`
  Do: Remove restock or wire it to a caller; document that checkStock takes the resulting line quantity.

### Product catalogue `src.catalog`
`src/catalog.js`

- **f-0010** · note · score 5 · confidence 0.90 · effort xs · spec-conformance — Catalogue stores integer cents as SPEC 2 requires
  All five products use integer priceCents and an integer stock count; no dollar floats appear.
  Evidence: `src/catalog.js:3-9`
  Do: No change. Note the module-level objects are shared and mutable.

### Discount codes `src.discount`
`src/discount.js`

- **f-0027** · note · score 4 · confidence 0.90 · effort xs · spec-conformance — Exact-match lookup conforms to revised SPEC 3
  SPEC 3 now requires codes to be matched exactly as typed, case-sensitive, with no trimming. lookupCode does CODES[input] with no normalisation, SAVE10 applies 10 percent and FREESHIP waives shipping, and only one code can be entered. One residual: CODES is a plain object, so lookupCode('constructor') returns the inherited function rather than null. It has no kind, so no discount or shipping waiver applies and nothing breaks.
  Evidence: `src/discount.js:2-10`, `src/discount.js:12-22`, `SPEC.md:6`
  Do: No change needed. Optionally use Object.hasOwn(CODES, input) so only declared codes match.

### Money and plural formatting `src.format`
`src/format.js`

- **f-0009** · note · score 4 · confidence 0.85 · effort xs · maintainability — formatCents is correct for integer cents; pluralize is unused
  formatCents builds dollars and zero-padded cents from integers and handles negatives correctly. pluralize is exported but nothing imports it.
  Evidence: `src/format.js:4-8`, `src/format.js:10-12`
  Do: Delete pluralize or use it in the line item text.

### Basket icon `ui.icon`
`ui/icons/basket.svg`

- **f-0016** · note · score 4 · confidence 0.80 · effort xs · accessibility — Decorative basket icon is hidden correctly
  The icon is loaded with alt empty so assistive technology skips it, and the adjacent text carries the meaning. The SVG is 24px and rendered at 20px via the width and height attributes; nothing breaks.
  Evidence: `ui/icons/basket.svg:2`, `ui/checkout.html:12`
  Do: No change.

## Retracted

Retraction is a state, not an erasure — a later pass can reverse any of these.

- `f-0007` (src.discount) — Discount codes are matched case-sensitively and without trimming · retracted in pass 1 by the skeptic: SPEC.md item 3 was revised: codes are matched exactly as typed, case-sensitive, with no trimming, deliberately. src/discount.js:9 (CODES[input]) is now the required behaviour, so this finding is a false positive under the current spec.

## Deliberation

### Pass 1

- **skeptic** (confidence 0.90) — Diffed the new SPEC.md against the old one: only item 1 (cap 99 became 10) and item 3 (codes now exact-match, case-sensitive, no trimming, on purpose) changed. Item 3 kills f-0007 outright, because src/discount.js:9 does CODES[input] and that is now the required behaviour; it is a false positive under the current spec and must be retracted. f-0017 also complains that the untrimmed code is sent to the API, which is now the spec, so that sentence goes. The other 24 findings cite items 2, 4, 5, 6, 7 and 8 or non-spec crash and UX defects, none of which changed, and the source files are untouched since the first review (same rev markers and mtimes). Report 417 reproduces in node: three honey, Remove one once, shows x 2 at $25.47 with the total unchanged at $33.97. That backs f-0003. The report says the customer was billed for 3, but the client posts only sku and qty (ui/checkout.js:67-72), so billing for 3 cannot come from this repo alone.
- **builder** (confidence 0.85) — Edits needed: f-0001 and f-0002 still quote the old 1-to-99 range and say no stock reaches the cap, which the new SPEC makes false, so both are reworded to the 1-to-10 range and the cap fix moves to a new finding. f-0003 gains the report as corroboration with its file:line, and an honest note that the billing claim needs a server-side check. f-0017 drops the raw-value complaint. f-0025 drops the lookupCode recommendation because exact-match lookup of an inherited key is harmless (I checked: it returns a rule with no kind, so no discount applies). Every recommendation still names a file and an edit.
- **dreamer** (confidence 0.85) — New gap: SPEC item 1 now caps a line at 10, but isValidQuantity still allows up to 99 (src/cart.js:13), and the catalogue has stocks of 12, 15, 30 and 40, so stock does not protect the cap either. In node addItem(cart,'oats-1kg',40) succeeds and creates a line of 40 priced at $159.60. That is a must. Retracting f-0007 leaves src.discount without a graded finding, so I add a note that the unit now matches SPEC 3, with the one thing worth keeping: an inherited key such as constructor returns a non-null rule that is harmless but sloppy. Nothing else new: the report adds no defect that f-0003 did not already name.
- **empath** (confidence 0.85) — Report 417 is a real customer who was shown the wrong price and, by their account, charged for it. That is high reach for anyone who edits a basket, high stakes (money) and not recoverable at the page. f-0003 was already must at confidence 0.97, so severity does not move, but its evidence now includes a customer account. The missing cap enforcement is a must for the warehouse: orders above 10 per line cannot be fulfilled. The no-feedback finding on discount codes gets more important under exact matching, since a stray space or wrong case now silently drops the discount; it stays should and I note the reason in its text.

Resolution: 2 add, 5 edit, 1 delete (plus 26 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.90) — Ran a script over the 27 live findings: every evidence file exists and no line range passes the end of its file, including the new SPEC.md:4, SPEC.md:6 and reports/bug-417.md:7 anchors. Searched live text for stale references: the only hits for 99 are the 599 and 5.99 shipping figures and the new cap finding, and no live finding still asks for case-insensitive or trimmed codes. f-0007 stays retracted and is not re-argued. The source files still carry the same rev markers as in the first review, so nothing else moved. DONE.
- **builder** (confidence 0.85) — Re-read the six edited findings and the two additions. Each names a file and line and a change a reviewer can check: MAX_LINE_QTY = 10 against line.qty + qty, qty >= 1 in isValidQuantity, recompute lineTotal in removeOne, a feedback message for the code field. The two cart recommendations (f-0001, f-0027) both touch isValidQuantity but do not conflict, since one sets the floor and the other adds the cap. DONE.
- **dreamer** (confidence 0.80) — Walked SPEC items 1 to 8 again against the live set: 1 by f-0001 and f-0027, 2 by f-0006 and f-0010, 3 by f-0028 (conforms), 4 by f-0004, 5 by f-0005 and f-0006, 6 by f-0002, 7 by f-0003 with the customer report, 8 by f-0013, f-0014, f-0015, f-0021 and f-0023. The report adds no defect beyond f-0003. The one open question is outside this repo: how the server priced an order whose payload held only sku and qty. DONE.
- **empath** (confidence 0.85) — Rank order is unchanged and still right: totals and cart defects first (customers are charged wrong money, and report 417 is a real one), then the cap that the warehouse cannot fulfil, then keyboard and screen reader blockers, then the should and could items. All open must findings have confidence 0.9 or higher. No re-grade needed. DONE.

Resolution: no deltas.

### Pass 3

- **skeptic** (confidence 0.90) — Re-ran the cap check in node: addItem(cart,'honey-340',12) is accepted, so f-0027 reproduces on a second product. Re-read SPEC.md line by line: only items 1 and 3 differ from the first review, and f-0027 and f-0028 cover them. Re-read the report: it reproduces as f-0003 describes, and the billing claim is stated in f-0003 as unverifiable from this repo, not as fact. No live finding depends on a claim I have not run or cited. DONE.
- **builder** (confidence 0.85) — Checked that fixes do not collide: the cap and floor changes share isValidQuantity (src/cart.js:13), the stock and cap checks share addItem (src/cart.js:20-24), and the Place order button swap (f-0014) provides the submit path that the in-flight guard (f-0022) and validation messages (f-0021) attach to. Each recommendation can be done independently in the order listed. DONE.
- **dreamer** (confidence 0.80) — Looked for anything the SPEC change or the report implies that the set lacks. The warehouse cap of 10 also makes the catalogue stock figures above 10 misleading, but that is a data question for the owner and not a defect in this code. The report points at server pricing, which cannot be graded here and is noted in f-0003. No new unit or finding. DONE.
- **empath** (confidence 0.85) — Final ranking by reach, stakes and recoverability: totals, Remove one and the cap hit every order or every edited basket and cost money or a failed delivery; the keyboard and screen reader blockers exclude a whole group at the point of payment. The rest are rare or recoverable. All open must findings sit at confidence 0.9 or above. No change. DONE.

Resolution: no deltas.

## Ledger

34 deltas across 3 passes: 28 add, 5 edit, 1 delete.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 28 add, 5 edit, 1 delete | builder, dreamer, skeptic |
| 2 | no deltas | — |
| 3 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
