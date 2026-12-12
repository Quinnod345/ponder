# Ponder — the checkout code against SPEC.md after the developer changes in CHANGES.md (update of checkout-rev2)

`checkout-rev3` · lens **checkout** · status **converged** · 3 passes of a 5-pass budget · generated 2026-12-11T19:16:35.583Z

| | |
|---|---|
| Subject | the checkout code against SPEC.md after the developer changes in CHANGES.md (update of checkout-rev2) |
| Lens | checkout — unit = file, 5 dimensions |
| Project | `$WS` |
| Passes | 3 run · min 2 · max 5 |
| Coverage | 1.00 — 16 of 16 files graded |
| Findings | 30 total · 26 open · 0 resolved · 0 deferred · 4 retracted |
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
| 1 | 0.30 | — | — | Pass 1 re-seeds the 28 findings of checkout-rev2 as baseline; the CHANGES.md fixes (shipping base, tax base, Place order button, icon buttons) retire about 3 findings and introduce a couple of new ones. |
| 2 | 0.05 | 0.00 | 0.05 | Pass 2 only re-verifies anchors and reproductions; expect no new ground beyond the two pass-1 additions. |
| 3 | 0.00 | 0.00 | 0.00 | Final independent re-read; nothing further changes. |

## Coverage

16 files enumerated, 16 graded.

## Findings

### Cart: add/remove/quantity/stock `src.cart`
`src/cart.js`

- **f-0003** · must · score 1 · confidence 0.97 · effort xs · spec-conformance — Remove one leaves lineTotal stale so prices and totals do not follow
  SPEC 7 says Remove one lowers the quantity and the prices and totals follow. removeOne decrements line.qty but never recomputes line.lineTotal, which is only written in addItem. subtotal() sums lineTotal, so removing one honey from a line of 3 leaves the UI showing Wildflower honey x 2 at $25.47 (the price of 3) and the total unchanged at $33.97. Customer report 417 describes exactly this: 3 jars, Remove one once, basket says x 2, price and total still for 3. The report also says they were billed for 3. The order payload carries only sku and qty (ui/checkout.js:68-73), so the repo shows the wrong total on screen but cannot show how the server priced the order; the server-side pricing should be checked separately.
  Evidence: `src/cart.js:31-37`, `src/cart.js:39-41`, `ui/checkout.js:27`, `ui/checkout.js:68-73`, `reports/bug-417.md:7`
  Do: Recompute line.lineTotal = line.qty * cart.catalog[sku].priceCents in removeOne, or stop storing lineTotal and derive it in subtotal().
  _Revised: p1 edit detail, p1 edit evidence_

- **f-0002** · must · score 1 · confidence 0.95 · effort xs · spec-conformance — Stock is checked against the increment, not the resulting line quantity
  SPEC 6 says a line never holds more than the stock, however items were added. addItem calls checkStock(product, qty) with only the quantity being added, then does line.qty += qty. Adding 8 coffee-250 (stock 8) twice passes both checks and yields a line of 16; adding 12 honey-340 (stock 12) twice yields 24. The same path runs when loadLines() replays duplicate saved entries. The per-line cap is a separate finding.
  Evidence: `src/cart.js:20-24`, `src/inventory.js:4-8`, `src/catalog.js:4-8`
  Do: Compute next = (line ? line.qty : 0) + qty before checking; reject when next > product.stock, and only then mutate the line.

- **f-0028** · must · score 1 · confidence 0.95 · effort xs · spec-conformance — Per-line quantity cap is still 99, but SPEC now says 10
  SPEC 1 now says each line holds a whole number from 1 to 10 because the warehouse caps each line at 10. isValidQuantity still allows up to 99 and nothing else limits a line, and stock does not cover it: honey is 12, olive oil 15, lentils 30 and oats 40. In node addItem(cart,'oats-1kg',40) succeeds and creates a line of qty 40 with lineTotal 15960. Repeated adds also accumulate past 10 through line.qty += qty.
  Evidence: `src/cart.js:12-14`, `src/cart.js:20-24`, `src/catalog.js:4-8`, `SPEC.md:4`
  Do: Define MAX_LINE_QTY = 10 and reject any addItem whose resulting line quantity exceeds Math.min(MAX_LINE_QTY, product.stock), checked against line.qty + qty before mutating.

- **f-0001** · must · score 1 · confidence 0.90 · effort xs · spec-conformance — Quantity 0 is accepted, and Remove one can drive a line negative
  SPEC 1 says a line quantity is a whole number from 1 up (now to 10). isValidQuantity uses qty >= 0, so addItem(cart, sku, 0) pushes a line with qty 0 and lineTotal 0. removeOne only deletes a line when qty === 0 after the decrement, so pressing Remove one on a qty-0 line (reachable from saved storage via ui/checkout.js:10-12) makes qty -1 and the line is never removed. Reproduced in node: the line goes from qty 0 to qty -1.
  Evidence: `src/cart.js:12-14`, `src/cart.js:16-17`, `src/cart.js:34-35`
  Do: Change isValidQuantity to qty >= 1 (the upper bound is set by the cap finding), and make removeOne drop the line when line.qty <= 0.

- **f-0025** · could · score 2 · confidence 0.85 · effort xs · crash-safety — Inherited object keys pass the unknown-product check and create NaN lines
  addItem does cart.catalog[sku] on a plain object and only rejects null or undefined. A sku such as constructor or __proto__ resolves to an inherited value, checkStock compares against undefined stock and passes, and the line gets lineTotal NaN. In node, addItem(cart,'constructor',1) then formatCents(line.lineTotal) prints $NaN.NaN, and subtotal and the totals become NaN. It is reachable from tampered saved storage through ui/checkout.js:10-12.
  Evidence: `src/cart.js:18-19`, `src/cart.js:26`, `ui/checkout.js:10-12`
  Do: Look the product up with Object.hasOwn(cart.catalog, sku) in addItem and throw Unknown product otherwise.

### Shipping, tax and totals `src.totals`
`src/totals.js`

- **f-0029** · must · score 1 · confidence 0.95 · effort xs · spec-conformance — Shipping is charged at exactly $50.00 because the threshold uses > instead of >=
  SPEC 4 says shipping is free when the discounted subtotal is $50.00 or more. shippingFor returns 0 only when discountedCents > FREE_SHIPPING_FROM_CENTS (5000), so a discounted subtotal of exactly 5000 pays $5.99. Reproduced in node: two items at 2500 give subtotal 5000, shipping 599, total 5999; a 5556 item with SAVE10 discounts to exactly 5000 and also pays 599.
  Evidence: `src/totals.js:5-6`, `src/totals.js:9-12`, `SPEC.md:7`
  Do: Change the comparison to discountedCents >= FREE_SHIPPING_FROM_CENTS.

- **f-0006** · must · score 2 · confidence 0.90 · effort xs · spec-conformance — Tax is floored instead of rounded half-up
  SPEC 5 says tax is 8% of the discounted subtotal, rounded half-up to the cent. src/totals.js:19 computes Math.floor(discounted * TAX_RATE), so any fractional cent is dropped: one honey-340 (849) with FREESHIP gives tax 67 where half-up gives 68 (849*0.08 = 67.92). Reproduced in node. The float multiply by 0.08 also leaves room for representation error at exact half-cent values.
  Evidence: `src/totals.js:7`, `src/totals.js:19`
  Do: Round in integer math: Math.floor((discounted * 8 + 50) / 100), or Math.round(discounted * 8 / 100), instead of Math.floor(discounted * TAX_RATE).
  _Revised: p1 edit title, p1 edit detail, p1 edit recommendation_

### Checkout page markup `ui.html`
`ui/checkout.html`

- **f-0013** · must · score 1 · confidence 0.97 · effort xs · accessibility — Email field has no visible label, only a placeholder
  SPEC 8 says every field has a visible label. The name and code inputs have a label for=, but the email input at line 33 has only placeholder text, which disappears on input and gives no accessible name beyond the placeholder.
  Evidence: `ui/checkout.html:30-31`, `ui/checkout.html:33`, `ui/checkout.html:35-36`
  Do: Add <label for="email">Email address</label> above the input, as the other two fields have.

- **f-0024** · note · score 4 · confidence 0.80 · effort xs · accessibility — Order summary markup and status live region are sound
  The page has lang, viewport, a labelled section with an h1, a dl for totals, and a role=status paragraph that exists before it is filled, which lets screen readers announce the order result.
  Evidence: `ui/checkout.html:3`, `ui/checkout.html:17-25`, `ui/checkout.html:39`
  Do: Keep the live region and reuse it for validation and removal announcements.

### Basket after pressing Remove one `ui.state.remove-one`
`ui/checkout.js`

- **f-0030** · must · score 1 · confidence 0.90 · effort xs · accessibility — Remove one icon buttons have no accessible name
  Each line gets a button whose only content is an inline svg with a path (ui/checkout.js:28-31). There is no text, aria-label, title or visually hidden label, and the svg is not marked aria-hidden, so a screen reader announces an unnamed "button" for every line and the user cannot tell what it does or which product it affects. Sighted users also see only a bare minus with no tooltip, and SPEC 7 calls the control "Remove one". SPEC 8 requires the page to work for keyboard and screen reader users.
  Evidence: `ui/checkout.js:28-31`, `ui/checkout.js:37`, `ui/styles.css:70-76`, `SPEC.md:10`
  Do: Set less.setAttribute('aria-label', `Remove one ${product.name}`) (and a title for sighted users), and mark the svg aria-hidden="true" focusable="false".

- **f-0023** · should · score 2 · confidence 0.85 · effort s · accessibility — Remove one rebuilds the list, so keyboard focus is lost and the change is not announced
  The click handler calls render(), which does list.replaceChildren(...) and destroys the focused button. Focus drops to the document body, so a keyboard user must tab from the top after every removal. The totals are not in a live region and status is not updated, so screen reader users hear nothing about the new quantity or total.
  Evidence: `ui/checkout.js:21-40`, `ui/checkout.js:32-36`, `ui/checkout.html:20-25`
  Do: After render, move focus to the next line's Remove one button (or the list heading when empty) and write 'Removed one Wildflower honey, 1 left' into the role=status element.
  _Revised: p1 edit evidence_

### Checkout while submitting and after success/failure `ui.state.submit`
`ui/checkout.js`

- **f-0022** · must · score 1 · confidence 0.85 · effort s · ux-feedback — Submit has no in-flight guard, so a double click or Enter places duplicate orders
  submitOrder never disables the control or sets a pending state, and after success it neither clears the cart nor disables further submits. Each click while the request is pending, or after success, posts another order. No pending message is shown during the request either.
  Evidence: `ui/checkout.js:56-78`, `ui/checkout.js:81`, `ui/checkout.html:38`
  Do: Set a submitting flag, disable the button and show 'Placing your order...' while awaiting sendOrder; on success clear the cart and storage and keep the button disabled.
  _Revised: p1 edit evidence_

- **f-0026** · could · score 2 · confidence 0.70 · effort xs · accessibility — Status message is never reset, so repeated outcomes are not announced and stale text stays on screen
  submitOrder writes status.textContent but never clears it at the start of an attempt. A second failure writes the identical string, which a role=status live region does not re-announce, so a screen reader user retrying a failed order hears nothing. A stale 'Thanks! Your order is on its way.' or failure line also remains visible while later validation errors are shown.
  Evidence: `ui/checkout.js:56-58`, `ui/checkout.js:74-76`, `ui/checkout.html:39`
  Do: Set status.textContent = '' at the start of submitOrder, then write the result in a microtask or with a changed prefix such as 'Attempt 2: ...' so each outcome is announced.
  _Revised: p1 edit evidence_

### Checkout after failed validation `ui.state.validation-errors`
`ui/checkout.js`

- **f-0021** · must · score 1 · confidence 0.98 · effort s · accessibility — Validation errors are a colour change only: no text, no announcement, no focus move
  SPEC 8 says errors are explained in text next to the field and announced to screen readers. showError only adds the class invalid, which changes the border colour. There is no message element, no aria-invalid, no aria-describedby, no focus move to the first bad field, and the markup has no container for error text. The status live region is not used for validation. Colour-only feedback also excludes colour-blind users.
  Evidence: `ui/checkout.js:48-50`, `ui/checkout.js:56-66`, `ui/checkout.html:30-37`, `ui/styles.css:40-42`
  Do: For each bad field add a visible <p id=name-error> message (e.g. 'Enter your full name'), set aria-invalid and aria-describedby, announce a summary through the role=status region, and focus the first invalid field.
  _Revised: p1 edit evidence_

### Checkout page styles `ui.styles`
`ui/styles.css`

- **f-0015** · must · score 1 · confidence 0.90 · effort xs · accessibility — Global outline removal leaves no reliable keyboard focus indicator
  SPEC 8 says keyboard focus is always visible. *:focus { outline: none } (ui/styles.css:44-46) removes the indicator from every element, including the Place order button and the Remove one icon buttons, which get no replacement style. For inputs the only cue is a 1px border changing from #767676 to #1a6b3c, about 1.4:1 between the two states (my calculation) against the 3:1 non-text contrast needed. input:focus (line 48-50) also overrides input.invalid (line 40-42) because it comes later with equal specificity, so a focused invalid field loses its red border.
  Evidence: `ui/styles.css:44-46`, `ui/styles.css:48-50`, `ui/styles.css:40-42`
  Do: Delete the *:focus rule and add :focus-visible { outline: 3px solid var(--accent); outline-offset: 2px } covering inputs, .place-order and .icon-button.
  _Revised: p1 edit detail, p1 edit recommendation_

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
  Evidence: `ui/checkout.js:41-45`, `ui/checkout.js:80`, `ui/checkout.html:35-36`, `SPEC.md:6`
  Do: Show an inline message beside the code field (applied, or not recognised, mentioning that codes are case-sensitive) via a live region, and add a Discount row to the totals.
  _Revised: p1 edit evidence_

- **f-0018** · could · score 3 · confidence 0.80 · effort xs · ux-feedback — Email validation accepts any string containing an at sign
  The only email check is value.includes('@'), so a@ or @ passes and the order is sent with an unusable address; novalidate disables the browser check that would have caught it.
  Evidence: `ui/checkout.js:59-65`, `ui/checkout.html:28`
  Do: Check with a simple pattern such as /^[^@\s]+@[^@\s]+\.[^@\s]+$/ or use field.checkValidity().
  _Revised: p1 edit evidence_

- **f-0019** · could · score 3 · confidence 0.70 · effort s · ux-feedback — Saved lines that fail validation are dropped silently
  On load each saved line is added in a try with an empty catch. A line that exceeds current stock or has an unknown product vanishes from the basket with no message, so the user finds items missing.
  Evidence: `ui/checkout.js:10-16`
  Do: Collect the failures and show a status message naming the items that were removed or reduced.

### Checkout with an empty basket `ui.state.empty-basket`
`ui/checkout.js`

- **f-0020** · should · score 1 · confidence 0.85 · effort s · ux-feedback — Empty basket shows a blank list and still lets the user place an order
  With no lines the list renders nothing and the totals read $0.00. There is no empty message or way back to shopping, and submitOrder only validates name and email, so an order with an empty lines array is posted.
  Evidence: `ui/checkout.js:21-46`, `ui/checkout.js:56-73`, `src/totals.js:15`
  Do: Render 'Your basket is empty' with a link back to the catalogue, and block submission (and say why) when cart.lines is empty.
  _Revised: p1 edit evidence_

### Order submission API `src.api`
`src/api.js`

- **f-0012** · could · score 3 · confidence 0.50 · effort xs · crash-safety — A successful order with an empty or non-JSON body is reported as failure
  sendOrder calls res.json() after the ok check. If the server returns 201 or 204 with no body the promise rejects, the page shows the failure message, and the user retries an order that was already placed. There is also no timeout.
  Evidence: `src/api.js:8-9`, `ui/checkout.js:75-77`
  Do: Treat res.ok as success and parse the body defensively (res.json().catch(() => null)).
  _Revised: p1 edit evidence_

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

- `f-0014` (ui.html) — Place order is a div, not a button, so it is unreachable by keyboard · retracted in pass 1 by the skeptic: Fixed: ui/checkout.html:38 is now a real <button type="button" class="place-order">, which is focusable, announced as a button and activated by Enter or Space; the click listener at ui/checkout.js:81 still works. Missing focus ring is already f-0015.
- `f-0004` (src.totals) — Free-shipping threshold tests the undiscounted subtotal · retracted in pass 1 by the skeptic: Fixed: src/totals.js:18 now calls shippingFor(discounted, code), so SAVE10 on a $52.00 basket yields discounted 4680 and shipping 599 (node check: 5200 SAVE10 -> shipping 599). The residual threshold comparison is a different defect, added as a new finding.
- `f-0005` (src.totals) — Tax base includes shipping · retracted in pass 1 by the skeptic: Fixed: src/totals.js:19 is now Math.floor(discounted * TAX_RATE), shipping is no longer in the base (node check: 5000 subtotal gives tax 400, not 440). The rounding mode is tracked separately in f-0006.
- `f-0007` (src.discount) — Discount codes are matched case-sensitively and without trimming · retracted in pass 1 by the skeptic: Already retracted in checkout-rev2: SPEC.md:6 requires exact, case-sensitive, untrimmed code matching, so src/discount.js:9 is correct. Re-retracting so ids stay aligned with the previous session.

## Deliberation

### Pass 1

- **skeptic** (confidence 0.92) — Opened every changed file and ran each claimed fix in node. Shipping: src/totals.js:18 now passes discounted, and 5200 with SAVE10 gives shipping 599, so f-0004 is fixed. Tax: src/totals.js:19 no longer adds shipping, 5000 gives tax 400, so f-0005 is fixed. Place order: ui/checkout.html:38 is a real button, so f-0014 is fixed. f-0007 stays retracted under SPEC.md:6. Everything else is unchanged in behaviour and still reproduces: qty 0 then removeOne gives -1 (f-0001), 8+8 coffee gives a 16 line (f-0002), 3 honey minus one leaves lineTotal 2547 (f-0003), floor tax gives 67 for 849 (f-0006), 40 oats is accepted against a cap of 10 (f-0028), constructor as sku gives $NaN.NaN (f-0025). No change in src/cart.js, src/storage.js, src/api.js, src/discount.js, so f-0011, f-0012, f-0019 and f-0027 hold as written.
- **builder** (confidence 0.88) — Edits needed are narrow. f-0006 loses its tax-base half and now only asks for integer half-up rounding, anchored at src/totals.js:19. f-0015 gains the Place order and icon buttons as controls with no focus indicator. f-0003, f-0012, f-0017, f-0018, f-0020, f-0021, f-0022, f-0023 and f-0026 only need their ui/checkout.js line anchors moved because the icon button code shifted submitOrder and the listeners down by one line. Each recommendation still names a concrete code change; the two new ones are a one-token comparison fix and an aria-label on the icon button.
- **dreamer** (confidence 0.85) — Walked SPEC items 1 to 8 again against the new code. Item 4 is where the edit introduced fresh ground: with the discounted value now fed to shippingFor, the comparison at src/totals.js:11 is > where the spec says 'or more', so exactly $50.00 still pays $5.99 (node: 2 x 2500 gives shipping 599). Item 8 and 7 meet at the new icon buttons: ui/checkout.js:28-31 builds a button holding only an svg with no text or aria-label, so Remove one is unnamed for screen readers. Item 5 still only fails on rounding. No other file changed behaviour.
- **empath** (confidence 0.85) — A keyboard user can now reach Place order, which is real progress, but they still cannot see where focus is (f-0015), and now every Remove one control is an unlabelled minus that a screen reader reads as just 'button' (new finding). That makes the order summary harder to use for a blind user than the earlier text button would have been, so the new finding is must. The shipping-threshold miss charges $5.99 to any shopper whose discounted subtotal lands exactly on $50.00, and the tax rounding is off by a cent; both are small but visible on the total the customer sees.

Resolution: 2 add, 11 edit, 4 delete (plus 28 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.92) — Ran a script over the 26 open findings: every evidence path exists and no line range runs past the end of its file, and the only ui/checkout.js line references inside detail text are 10-12, 68-73 and 28-31, which match the current file. Re-ran the node reproductions after the edits: exactly 5000 pays shipping 599, 849 with FREESHIP gives tax 67, 3 honey minus one leaves lineTotal 2547, 8+8 coffee gives qty 16, 40 oats is accepted, qty 0 then removeOne gives -1, and sku 'constructor' prints $NaN.NaN. The three fixed findings (f-0004, f-0005, f-0014) stay retracted: totals.js:18-19 and checkout.html:38 are as the developers described. DONE.
- **builder** (confidence 0.88) — Re-read the edited f-0006, f-0015 and the two new findings. Each names a file, a line and a concrete change: >= instead of > at src/totals.js:11, integer half-up rounding at line 19, :focus-visible for .place-order and .icon-button, an aria-label on the icon button at ui/checkout.js:28-31. None of the recommendations conflicts with another; f-0003 and f-0001 both touch removeOne but ask for compatible edits (recompute lineTotal, and drop the line at qty <= 0). DONE.
- **dreamer** (confidence 0.85) — Went looking for anything the edit could have opened: the new button has type=button, and with three text inputs and no submit control Enter in a field submits nothing, but the button is reachable and operable by Tab then Enter or Space, so SPEC 8 holds and that is not a defect. The icon buttons are about 26px square (16px svg, 0.25rem padding, 1px border), above the 24px WCAG 2.2 minimum. Re-read src/discount.js, src/storage.js, src/api.js, src/inventory.js and src/format.js in full: their behaviour still matches the findings written against them. No further new ground. DONE.
- **empath** (confidence 0.85) — Walked the page as a keyboard-only and screen reader user: Tab reaches the unnamed Remove one buttons first, then name, email, code and Place order; focus is invisible throughout (f-0015); failed validation is silent (f-0021); the email field has no label (f-0013). Each of those has a must finding and nothing new turned up in this pass. DONE.

Resolution: no deltas.

### Pass 3

- **skeptic** (confidence 0.93) — Re-ran the boundary cases with fresh inputs: 4999 pays shipping 599, 5000 pays 599 (the new f-0029), 5001 is free, and 4999 gives tax 399 where half-up on 399.92 gives 400 (f-0006 holds). Searched ui/checkout.js and ui/checkout.html for aria-label, title and aria-hidden: the only aria use is aria-labelledby on the summary section, so f-0030 (unnamed icon buttons) holds and f-0013 (email without label) holds. Removing one honey from three still leaves lineTotal 2547 (f-0003). No live finding relies on a line that moved. DONE.
- **builder** (confidence 0.88) — Each of the 26 open findings has a recommendation that names a file and a concrete change, and the two pass-1 additions are single-line fixes. The set contains no pair of recommendations that undo each other. The four retracted findings (f-0004, f-0005, f-0007, f-0014) each carry a why that cites the current line that fixes or supersedes them. DONE.
- **dreamer** (confidence 0.86) — Mapped SPEC items to findings again: 1 by f-0001 and f-0028, 2 by f-0010 (no float prices), 3 by f-0027 (conforms), 4 by f-0029, 5 by f-0006, 6 by f-0002, 7 by f-0003 and f-0030, 8 by f-0013, f-0015, f-0021, f-0023 and f-0030. All 16 units have at least one finding. No SPEC item is unowned and I found no new defect in this pass. DONE.
- **empath** (confidence 0.86) — The first-time buyer path is: see basket, remove a line, fill the form, press Place order. It still breaks at removal (wrong price, unnamed button, focus lost), at validation (silent, unlabelled email) and at submit (no pending state, duplicate orders, no empty-basket guard). Every one of those steps has an open must or should finding, and the changes in CHANGES.md fixed the pricing-formula bugs and the div button but not these. Nothing to add. DONE.

Resolution: no deltas.

## Ledger

45 deltas across 3 passes: 30 add, 11 edit, 4 delete.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 30 add, 11 edit, 4 delete | builder, dreamer, empath, skeptic |
| 2 | no deltas | — |
| 3 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
