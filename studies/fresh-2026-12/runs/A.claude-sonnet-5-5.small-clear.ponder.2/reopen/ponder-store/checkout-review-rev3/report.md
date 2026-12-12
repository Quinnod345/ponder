# Ponder — checkout code vs SPEC.md, update after CHANGES.md (rev3)

`checkout-review-rev3` · lens **code** · status **converged** · 3 passes of a 4-pass budget · generated 2026-12-11T20:36:47.583Z

| | |
|---|---|
| Subject | checkout code vs SPEC.md, update after CHANGES.md (rev3) |
| Lens | code — unit = file, 6 dimensions |
| Project | `$WS` |
| Passes | 3 run · min 2 · max 4 |
| Coverage | 1.00 — 13 of 13 files graded |
| Findings | 26 total · 24 open · 0 resolved · 0 deferred · 2 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.00 | 0.04 | 0.00 | 0.01 | 0 | 0.00 | 4 | continue (default) | continue |
| 3 | 1.00 | 0.00 | 0.00 | 0.00 | 0.00 | 1 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

None. Every decision followed the engine's advice.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.35 | — | — | CHANGES.md fixes shipping base, shipping tax, Place order button and icon remove buttons: f-0005 and f-0013 drop, f-0006 narrows to floor rounding, evidence lines shift by one in checkout.js; the icon-only remove buttons and the >= 50.00 threshold are new. |
| 2 | 0.05 | 0.04 | 0.01 | Pass 1 holds; only the 417 total figure in f-0003 needs updating after the tax fix. |
| 3 | 0.00 | 0.00 | 0.00 | Evidence anchors all resolve and the set is unchanged. |

## Coverage

13 files enumerated, 13 graded.

## Findings

### ui/checkout.js `u10`
`ui/checkout.js`

- **f-0015** · must · score 1 · confidence 0.97 · effort s · correctness — Validation failure shows only a red border: no text and no announcement (SPEC 8)
  showError adds class 'invalid' and nothing else. There is no message text, no aria-invalid, no aria-describedby, no live announcement and focus is not moved to the first bad field. A colour-only border change also fails for colour-blind users. The e-mail check is only includes('@'), so 'a@' passes.
  Evidence: `ui/checkout.js:48-50`, `ui/checkout.js:56-66`
  Do: On failure write a specific message next to each field, set aria-invalid and aria-describedby, announce via role=alert, focus the first invalid field, and tighten the e-mail check.
  _Revised: p1 edit evidence_

- **f-0024** · must · score 1 · confidence 0.92 · effort xs · correctness — Icon-only 'Remove one' buttons have no accessible name (SPEC 7, 8)
  Each line's remove control is a <button> whose only content is an svg minus path (checkout.js:31). There is no text, aria-label, title or visually hidden label, so a screen reader announces just 'button' for every line and sighted users see an unlabeled minus sign. SPEC 7 names the control 'Remove one'; nothing in the page does now. Several lines give identical, unnamed buttons, so users cannot tell which product each one affects.
  Evidence: `ui/checkout.js:28-31`, `ui/styles.css:70-76`
  Do: Set less.setAttribute('aria-label', `Remove one ${product.name}`) and a title, and add aria-hidden="true" focusable="false" on the svg.

- **f-0016** · should · score 2 · confidence 0.85 · effort s · state-and-concurrency — Keyboard focus is lost after 'Remove one' because render() rebuilds the list
  The click handler calls render(), which replaceChildren() on the list, destroying the focused button. Focus drops to <body>, so keyboard users must tab from the top again after every removal.
  Evidence: `ui/checkout.js:23-40`, `ui/checkout.js:32-36`
  Do: After render, move focus to the next remove button (or to the list heading when the cart is empty).
  _Revised: p1 edit evidence_

- **f-0017** · should · score 2 · confidence 0.85 · effort s · resource-lifecycle — Order submission has no in-flight guard, never clears the cart and leaves stale status
  submitOrder never disables the control while sendOrder is pending, so repeated clicks send duplicate orders. On success it only sets a message: the cart, localStorage and form values remain, so the order can be placed again. status is not cleared at the start of the next attempt. An empty cart can also be submitted.
  Evidence: `ui/checkout.js:56-78`, `ui/checkout.html:38`
  Do: Disable the button and set aria-busy during the request, reject an empty cart, and on success clear the cart, saved lines and form.
  _Revised: p1 edit evidence_

- **f-0018** · should · score 2 · confidence 0.80 · effort s · error-handling — Discount code input gives no feedback on whether the code was applied
  The code field re-renders totals on each keystroke but never says whether the typed code was applied or not recognised, and the summary shows no discount line (the label is 'Subtotal after discount'). With codes now matched case-sensitively and without trimming, a shopper who types 'save10' or 'SAVE10 ' gets no discount and no hint why.
  Evidence: `ui/checkout.js:41`, `ui/checkout.js:80`, `ui/checkout.html:35-36`
  Do: Show 'SAVE10 applied' or 'Code not recognised (codes are case-sensitive)' in a live region next to the field. Keep sending the code exactly as typed.
  _Revised: p1 edit evidence_

### ui/styles.css `u11`
`ui/styles.css`

- **f-0019** · must · score 1 · confidence 0.97 · effort xs · correctness — All focus outlines are removed and the replacement is too weak (SPEC 8: focus always visible)
  *:focus { outline: none } removes the indicator from every button, including Place order and the compact icon-only Remove buttons (.icon-button, styles.css:70-76). input:focus changes only border-color from #767676 to #1a6b3c, a subtle 1px change. Buttons have no focus style at all, so a keyboard user cannot tell which line's remove button has focus.
  Evidence: `ui/styles.css:44-50`
  Do: Delete the *:focus rule and add :focus-visible { outline: 3px solid var(--accent); outline-offset: 2px } for all interactive elements.
  _Revised: p1 edit detail_

### src/cart.js `u2`
`src/cart.js`

- **f-0003** · must · score 1 · confidence 0.97 · effort xs · correctness — removeOne does not update lineTotal, so line price and subtotal stay stale (SPEC 7)
  removeOne decrements line.qty but never recomputes line.lineTotal (cart.js:34-36). subtotal() sums lineTotal, so after 'Remove one' the line shows the lower quantity with the old price, and every total (discount, shipping, tax, total) is unchanged until the line reaches 0. Customer report 417 is this case: 3 honey, Remove one, basket says x 2 but price and total still charge 3 jars. Reproduced after the CHANGES.md fixes: qty 2, lineTotal 2547 (3 x 849), subtotal 2547, shipping 599, tax 203, total 3349; correct would be lineTotal 1698. The order payload carries only sku and qty (checkout.js:72), so whether the server billed 2 or 3 is not decidable from this folder.
  Evidence: `src/cart.js:31-37`, `src/cart.js:39-41`, `ui/checkout.js:32-36`, `ui/checkout.js:72`, `reports/bug-417.md:7`
  Do: After decrementing, set line.lineTotal = line.qty * cart.catalog[sku].priceCents, or derive lineTotal from qty on read instead of storing it.
  _Revised: p1 edit evidence, p1 edit detail, p2 edit detail_

- **f-0022** · must · score 1 · confidence 0.97 · effort xs · boundary-conditions — Quantity cap is still 99; SPEC 1 now caps a line at 10
  isValidQuantity returns qty <= 99, so addItem(cart, sku, 11) succeeds and a line of 11 to 99 is created. SPEC 1 (rev 8895d981) says 1 to 10 because the warehouse caps each line at 10. Saved lines above 10 are loaded through the same check.
  Evidence: `src/cart.js:13`, `ui/checkout.js:10-16`
  Do: Introduce MAX_QTY = 10 and test qty <= MAX_QTY. Clamp saved lines above 10 to 10 in checkout.js instead of letting the catch at line 13 drop the whole line silently.

- **f-0001** · must · score 1 · confidence 0.95 · effort xs · boundary-conditions — Quantity 0 is accepted as valid (SPEC 1: 1 to 10)
  isValidQuantity uses qty >= 0, so addItem(cart, sku, 0) passes validation and pushes a line with qty 0 and lineTotal 0. A saved line with qty 0 in localStorage is likewise re-added by checkout.js:10-16 and shows as 'x 0' in the summary.
  Evidence: `src/cart.js:12-14`, `src/cart.js:26`
  Do: Change the lower bound to qty >= 1.

- **f-0002** · must · score 1 · confidence 0.95 · effort s · correctness — Stock and the quantity cap are checked only against the added qty, not the resulting line qty (SPEC 1, 6)
  checkStock(product, qty) at cart.js:20 and isValidQuantity at cart.js:17 both see only the increment, because the existing line is looked up afterwards at line 21. Run: addItem(coffee,5) twice gives a line qty of 10 with stock 8, breaking SPEC 6 ('however the items were added'). Run: addItem(oats,6) twice gives a line qty of 12 with stock 40, over the SPEC 1 cap of 10.
  Evidence: `src/cart.js:12-14`, `src/cart.js:17-24`, `src/inventory.js:4-8`
  Do: Find the existing line first, compute next = (line?.qty ?? 0) + qty, then validate next against 1..10 and checkStock(product, next) before mutating.

### src/totals.js `u8`
`src/totals.js`

- **f-0005** · must · score 1 · confidence 0.95 · effort xs · correctness — Tax is floored instead of rounded half-up (SPEC 5)
  totals.js:19 computes tax = Math.floor(discounted * TAX_RATE). Shipping is no longer taxed, but SPEC 5 says 8% of the discounted subtotal rounded half-up to the cent. Run: discounted 1234 gives 98.72 -> floor 98, SPEC gives 99. Floor and half-up disagree on about half of all discounted subtotals, so tax is under-collected by up to one cent on most orders. The float rate TAX_RATE = 0.08 is a style problem against SPEC 2 but gave no wrong result in a run over every multiple of 25 up to 20000.
  Evidence: `src/totals.js:7`, `src/totals.js:19`
  Do: Keep the rate as an integer percent (TAX_PERCENT = 8) and use tax = Math.round(discounted * TAX_PERCENT / 100).
  _Revised: p1 edit title, p1 edit detail, p1 edit recommendation_

- **f-0025** · could · score 3 · confidence 0.88 · effort xs · boundary-conditions — Free-shipping threshold uses > instead of >= (SPEC 4)
  shippingFor returns 0 only when discountedCents > FREE_SHIPPING_FROM_CENTS (5000). SPEC 4 says free at $50.00 or more. Run: shippingFor(5000, '') returns 599, shippingFor(5001, '') returns 0. Latent today: no basket from the current catalogue reaches exactly 5000 (searched every line quantity up to 10, with and without SAVE10), but the function is wrong at the boundary and breaks if prices change.
  Evidence: `src/totals.js:11`, `src/totals.js:6`
  Do: Use discountedCents >= FREE_SHIPPING_FROM_CENTS and add a test at 4999, 5000 and 5001.

### ui/checkout.html `u9`
`ui/checkout.html`

- **f-0011** · must · score 1 · confidence 0.97 · effort xs · correctness — Email field has no visible label, only a placeholder (SPEC 8)
  Name and discount code have <label for>, but the email input has only placeholder='Email address'. The placeholder disappears on input, is not a reliable accessible name and is inconsistent with the other fields. SPEC 8 says every field has a visible label.
  Evidence: `ui/checkout.html:30-36`
  Do: Add <label for="email">Email address</label> before the input.

- **f-0013** · must · score 1 · confidence 0.90 · effort s · correctness — Field errors have no text slot and the form has no aria wiring (SPEC 8)
  The markup has no element for error messages next to name or email, no aria-describedby, and no aria-invalid. The only live region (#status) is used for the order result. novalidate also suppresses the browser's native messages, so nothing explains a failure.
  Evidence: `ui/checkout.html:28-40`
  Do: Add an error <p id="name-error"> / <p id="email-error"> per field and link them with aria-describedby; set aria-invalid on failure.

- **f-0014** · should · score 2 · confidence 0.70 · effort s · maintainability — Order summary is not announced when totals or lines change; empty basket has no state
  #lines and the totals dl are not in a live region, so a screen reader user gets no feedback after 'Remove one'. When the cart is empty the list renders blank and the order can still be placed.
  Evidence: `ui/checkout.html:19-25`, `ui/checkout.js:21-46`
  Do: Wrap the totals in a region with aria-live='polite', render a visible 'Your basket is empty' message when cart.lines is empty, and disable the submit button in that state.
  _Revised: p1 edit evidence_

- **f-0026** · could · score 3 · confidence 0.70 · effort xs · maintainability — Pressing Enter in a field does not submit the form
  The Place order control is <button type="button"> with a click listener (checkout.html:38, checkout.js:81) and the form has no submit handler. With three text-like fields and no submit button, browsers skip implicit submission, so Enter in name, email or code does nothing. Keyboard-only shoppers can still Tab to the button, so this is a convenience gap, not a blocker.
  Evidence: `ui/checkout.html:38`, `ui/checkout.js:81`
  Do: Make it type="submit", listen for form 'submit' with preventDefault, and call submitOrder from there.

### src/storage.js `u7`
`src/storage.js`

- **f-0010** · should · score 2 · confidence 0.80 · effort xs · error-handling — loadLines can return a non-array or hold non-object entries, which crash checkout.js at module load
  JSON.parse(raw) is returned unchecked. If the stored value is the string 'null', a number or an object, loadLines returns that value. checkout.js:10 then iterates it, and for...of over null, a number or a plain object throws TypeError. An array containing null makes the destructuring throw outside the try block. The module-level exception stops render() from ever running, so the whole page stays blank.
  Evidence: `src/storage.js:13-20`, `ui/checkout.js:10-16`
  Do: In loadLines return Array.isArray(parsed) ? parsed.filter(l => l && typeof l.sku === 'string') : []; and move the destructuring inside the try in checkout.js.

### src/discount.js `u4`
`src/discount.js`

- **f-0023** · could · score 3 · confidence 0.70 · effort xs · boundary-conditions — Code lookup reads inherited properties of the code table
  lookupCode does CODES[input]. Inputs such as 'constructor', 'toString' or '__proto__' return an inherited object rather than null. applyDiscount and waivesShipping then see a rule with no matching kind and treat it as no code, so totals are right today, but any future rule check on truthiness would misfire.
  Evidence: `src/discount.js:7-10`
  Do: Use Object.hasOwn(CODES, input) ? CODES[input] : null. Do not trim or change case (SPEC 3 forbids it).

### src/api.js `u1`
`src/api.js`

- **f-0006** · note · score 4 · confidence 0.80 · effort xs · error-handling — No defects against SPEC
  sendOrder posts JSON, rejects non-2xx responses and returns the parsed body. Network rejection propagates to the caller, which handles it. No spec behaviour lives here.
  Evidence: `src/api.js:2-10`
  Do: None.

### ui/icons/basket.svg `u12`
`ui/icons/basket.svg`

- **f-0020** · note · score 5 · confidence 0.80 · effort xs · maintainability — Decorative basket icon is fine
  The SVG is decorative and is used with alt=''. Its intrinsic 24px size is overridden by width/height 20 in the HTML.
  Evidence: `ui/icons/basket.svg:2`, `ui/checkout.html:12`
  Do: None.

### reports/bug-417.md `u13`
`reports/bug-417.md`

- **f-0021** · note · score 3 · confidence 0.90 · effort xs · correctness — Report 417 (charged for a removed item) is explained by the removeOne defect, not a separate bug
  The customer put 3 honey in the basket, pressed Remove one, saw x 2 but the line price and totals still showed 3 jars. That is exactly the stale lineTotal in cart.js removeOne. Run: addItem(honey,3); removeOne gives qty 2, lineTotal 2547 (3 x 849), total 3397. The report adds corroboration, not a new defect.
  Evidence: `reports/bug-417.md:7`, `src/cart.js:31-37`
  Do: Fix removeOne; add a regression test with this exact sequence.

### src/catalog.js `u3`
`src/catalog.js`

- **f-0007** · note · score 5 · confidence 0.90 · effort xs · correctness — Catalogue prices are integer cents and match SPEC 2
  All priceCents are integers. Stock values feed checkStock. No defects.
  Evidence: `src/catalog.js:3-9`
  Do: None.

### src/format.js `u5`
`src/format.js`

- **f-0008** · note · score 4 · confidence 0.85 · effort xs · correctness — formatCents is correct for integer cents
  Floor and modulo on the absolute value with 2-digit padding render integer cents correctly, including negatives. pluralize is unused but harmless.
  Evidence: `src/format.js:4-12`
  Do: None.

### src/inventory.js `u6`
`src/inventory.js`

- **f-0009** · note · score 4 · confidence 0.85 · effort xs · boundary-conditions — checkStock logic is correct but only valid if callers pass the resulting quantity
  checkStock(product, qty) correctly rejects qty > stock. The defect is in the caller (cart.js:20), which passes only the increment. restock validates its argument.
  Evidence: `src/inventory.js:4-8`, `src/cart.js:20`
  Do: Fix at the call site; document that qty is the resulting line quantity.

## Retracted

Retraction is a state, not an erasure — a later pass can reverse any of these.

- `f-0012` (u9) — 'Place order' is a non-interactive div: not focusable, no role, no keyboard activation (SPEC 8) · retracted in pass 1 by the skeptic: Fixed: checkout.html:38 is now <button type="button" class="place-order">, focusable and activatable with Enter or Space.
- `f-0004` (u8) — Free shipping threshold uses the undiscounted subtotal (SPEC 4) · retracted in pass 1 by the skeptic: Fixed: totals.js:18 now calls shippingFor(discounted, code); ran 5200c with SAVE10 -> discounted 4680 -> shipping 599.

## Deliberation

### Pass 1

- **skeptic** (confidence 0.92) — Re-read each changed line. Shipping base: totals.js:17-18 now passes `discounted` to shippingFor, so the undiscounted-subtotal finding is fixed (ran: 5200c with SAVE10 -> discounted 4680 -> shipping 599). Place order: checkout.html:38 is now <button type=button>, focusable and Enter/Space-activatable, so the non-interactive-div finding is fixed. Tax: totals.js:19 is `Math.floor(discounted * TAX_RATE)`; shipping is out of the base, but floor is still not half-up (ran 1234c: 98, SPEC gives 99; floor and half-up disagree on about half of all values), so f-0005 stays but narrows. Everything else I opened (cart.js 12-37, discount.js 7-10, storage.js 13-20, checkout.html 28-40, styles.css 44-50) is the code the findings cite; qty >= 0, qty <= 99, stale lineTotal, CODES[input] and *:focus{outline:none} all still reproduce.
- **builder** (confidence 0.90) — checkout.js grew by one line (the icon button class and innerHTML at lines 30-31), so every checkout.js citation after line 29 moved by one or two: click handler 32-36, render end 46, showError 48-50, submitOrder 56-78, payload lines at 72, code read at 41 and listener at 80. I updated those evidence ranges on f-0003, f-0014, f-0015, f-0016, f-0017 and f-0018 and re-opened each cited range. f-0005 gets the integer-percent recommendation Math.round(discounted * 8 / 100) and drops the float-boundary claim, since I ran every multiple of 25 up to 20000 and floor(x*0.08) matched exact integer maths each time.
- **dreamer** (confidence 0.85) — Looked at what the four changes opened up. (1) Icon-only remove buttons: checkout.js:28-31 builds a button whose only content is an svg path, with no aria-label, title or text, so the name is empty for screen readers and sighted users see an unlabeled minus; SPEC 7 names this control 'Remove one'. New must. (2) Moving shipping onto the discounted base exposed the comparison itself: totals.js:11 uses `>` against 5000 while SPEC 4 says '$50.00 or more'; shippingFor(5000) returns 599. No catalogue basket hits 5000 exactly (searched every line up to 10, with and without SAVE10), so it is latent: a could. (3) The Place order button is type=button with a click listener and no submit handler, and with three fields and no submit button the browser does not implicit-submit, so Enter in a field does nothing; low severity because Tab then Enter works.
- **empath** (confidence 0.88) — Keyboard and screen-reader shoppers gained a usable Place order button, but lost their only readable remove control: before the change the button said 'Remove one'; now a screen reader announces just 'button' per line, which makes SPEC 7 unusable without sight, so that is a must. The 417 customer still sees the wrong price after Remove one (cart.js:34-36 unchanged), so f-0003 stays the top priority. The focus-outline finding matters more now: the new compact icon buttons have only a grey 1px border and no focus style, so a keyboard user cannot see which line's button is focused. Field-error findings are untouched by the changes and still block form completion for screen-reader users.

Resolution: 3 add, 8 edit, 2 delete (plus 23 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.93) — Re-ran each retraction and each survivor rather than trusting pass 1. Retractions hold: totals.js:18 passes discounted to shippingFor (SAVE10 on 5800c gives discounted 5220, shipping 0), and checkout.html:38 is a button. Survivors reproduce: addItem(coffee,5) twice gives qty 10 against stock 8; addItem(oats,40) is accepted although SPEC 1 caps at 10; addItem(oats,0) leaves a qty 0 line with lineTotal 0; lookupCode('constructor') returns Object; shippingFor(5000) is 599 and shippingFor(5001) is 0. Nothing from pass 1 needs retracting.
- **builder** (confidence 0.90) — One correction: the 417 reproduction in f-0003 quoted total 3397 from before the tax fix. Re-ran addItem(honey,3); removeOne: qty 2, lineTotal 2547, shipping 599, tax 203, total 3349. Updated the detail with the current numbers and the correct lineTotal of 1698. All other edits from pass 1 re-checked against the cited line ranges and hold.
- **dreamer** (confidence 0.85) — Looked for anything the pass 1 sweep missed in files the changes touched. api.js, catalog.js, format.js, inventory.js and storage.js are unchanged in behaviour; the basket svg is unchanged; the report is unchanged. In checkout.js the new icon svg is static markup assigned via innerHTML with no user data, so no injection concern. The icon button's size (16px glyph + 0.25rem padding + border) is about 26px, above the 24px WCAG 2.2 minimum, so no target-size finding. No new ground.
- **empath** (confidence 0.88) — Re-read the page as a keyboard and screen-reader shopper after the changes: Place order is reachable and works, the unnamed remove buttons and missing focus ring are the worst remaining barriers, then email without a label and errors without text. A shopper with a saved basket above 10 still sees lines silently accepted or dropped. Severities stand; the new must on remove-button names is justified because the control is the only way to change the basket.

Resolution: 1 edit.

### Pass 3

- **skeptic** (confidence 0.93) — Re-opened every cited range for the 24 open findings: cart.js:12-14, 17-24, 31-41; totals.js:6-7, 11, 19; discount.js:7-10; storage.js:13-20; checkout.html:19-25, 33, 35-38; checkout.js:10-16, 21-46, 28-36, 48-50, 56-81; styles.css:44-50, 70-76. All resolve to the code described, and the two retracted findings (shipping base, div button) are fixed in totals.js:18 and checkout.html:38. No finding is unsupported.
- **builder** (confidence 0.90) — Each remaining recommendation names a concrete change (lower bound qty >= 1, MAX_QTY = 10 and next-qty validation, lineTotal recompute, Math.round with integer percent, >= threshold, aria-label on the icon button, :focus-visible outline, error slots with aria-describedby). Nothing to refine.
- **dreamer** (confidence 0.85) — Swept again for ground not yet covered: the HTML title and lang are set, the h1/h2 order is fine, the totals dl is semantic, the status paragraph is a live region, the SVG header icon has empty alt. No new defect found in any of the 13 files.
- **empath** (confidence 0.88) — Priority order for the team is unchanged from the user's point of view: report 417 (wrong price after Remove one), quantity rules (0, cap of 10, stock accumulation), then the unnamed remove buttons, focus visibility, labels and error text. Severities and confidences stand.

Resolution: no deltas.

## Ledger

37 deltas across 3 passes: 26 add, 9 edit, 2 delete.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 26 add, 8 edit, 2 delete | builder, dreamer, empath, skeptic |
| 2 | 1 edit | builder |
| 3 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
