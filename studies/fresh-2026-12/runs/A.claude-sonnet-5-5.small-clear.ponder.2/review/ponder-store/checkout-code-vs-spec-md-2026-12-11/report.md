# Ponder — checkout code vs SPEC.md

`checkout-code-vs-spec-md-2026-12-11` · lens **code** · status **converged** · 3 passes of a 4-pass budget · generated 2026-12-11T20:30:28.753Z

| | |
|---|---|
| Subject | checkout code vs SPEC.md |
| Lens | code — unit = file, 6 dimensions |
| Project | `$WS` |
| Passes | 3 run · min 2 · max 4 |
| Coverage | 1.00 — 12 of 12 files graded |
| Findings | 22 total · 21 open · 0 resolved · 0 deferred · 1 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.00 | 0.05 | 0.00 | 0.03 | 0 | 0.00 | 4 | continue (default) | continue |
| 3 | 1.00 | 0.00 | 0.00 | 0.00 | 0.00 | 1 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

None. Every decision followed the engine's advice.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.30 | — | — | Pass 1 will catch the obvious spec breaks in cart, totals, discount and the form markup, but may miss the secondary crash and focus-management paths. |
| 2 | 0.08 | 0.05 | 0.03 | Second reading should hold nearly every finding; at most a detail correction on the 99-cap claim. |
| 3 | 0.00 | 0.00 | 0.00 | Third reading should be quiet: no new findings and no edits. |

## Coverage

12 files enumerated, 12 graded.

## Findings

### ui/checkout.js `u10`
`ui/checkout.js`

- **f-0016** · must · score 1 · confidence 0.97 · effort s · correctness — Validation failure shows only a red border: no text and no announcement (SPEC 8)
  showError adds class 'invalid' and nothing else. There is no message text, no aria-invalid, no aria-describedby, no live announcement and focus is not moved to the first bad field. A colour-only border change also fails for colour-blind users. The e-mail check is only includes('@'), so 'a@' passes.
  Evidence: `ui/checkout.js:47-49`, `ui/checkout.js:55-65`
  Do: On failure write a specific message next to each field, set aria-invalid and aria-describedby, announce via role=alert, focus the first invalid field, and tighten the e-mail check.

- **f-0017** · should · score 2 · confidence 0.85 · effort s · state-and-concurrency — Keyboard focus is lost after 'Remove one' because render() rebuilds the list
  The click handler calls render(), which replaceChildren() on the list, destroying the focused button. Focus drops to <body>, so keyboard users must tab from the top again after every removal.
  Evidence: `ui/checkout.js:23-39`, `ui/checkout.js:31-35`
  Do: After render, move focus to the next remove button (or to the list heading when the cart is empty).

- **f-0018** · should · score 2 · confidence 0.85 · effort s · resource-lifecycle — Order submission has no in-flight guard, never clears the cart and leaves stale status
  submitOrder never disables the control while sendOrder is pending, so repeated clicks send duplicate orders. On success it only sets a message: the cart, localStorage and form values remain, so the order can be placed again. status is not cleared at the start of the next attempt. An empty cart can also be submitted.
  Evidence: `ui/checkout.js:55-77`
  Do: Disable the button and set aria-busy during the request, reject an empty cart, and on success clear the cart, saved lines and form.

- **f-0019** · should · score 2 · confidence 0.80 · effort s · error-handling — Discount code input gives no feedback and the raw value is submitted
  The code field re-renders totals on each keystroke but never says whether the code was applied, unknown or ignored, and the summary shows no discount line (the label is 'Subtotal after discount'). The untrimmed value is sent to the server at line 70 although SPEC 3 says surrounding spaces are ignored.
  Evidence: `ui/checkout.js:40`, `ui/checkout.js:70`, `ui/checkout.js:79`
  Do: Normalise the code once (trim, upper-case), show 'SAVE10 applied' or 'Code not recognised' in a live region, and send the normalised value.

### ui/styles.css `u11`
`ui/styles.css`

- **f-0020** · must · score 1 · confidence 0.97 · effort xs · correctness — All focus outlines are removed and the replacement is too weak (SPEC 8: focus always visible)
  *:focus { outline: none } removes the indicator from buttons and the place-order control. input:focus changes only border-color from #767676 to #1a6b3c, a subtle 1px change. The Remove buttons have no focus style at all.
  Evidence: `ui/styles.css:44-50`
  Do: Delete the *:focus rule and add :focus-visible { outline: 3px solid var(--accent); outline-offset: 2px } for all interactive elements.

### src/cart.js `u2`
`src/cart.js`

- **f-0003** · must · score 1 · confidence 0.97 · effort xs · correctness — removeOne does not update lineTotal, so line price and subtotal stay stale (SPEC 7)
  removeOne decrements line.qty but never recomputes line.lineTotal. subtotal() sums lineTotal, so after 'Remove one' the line label shows the lower quantity with the old price, and every total (discount, shipping, tax, total) is unchanged until the line reaches 0.
  Evidence: `src/cart.js:31-37`, `src/cart.js:39-41`, `ui/checkout.js:32-34`
  Do: After decrementing, set line.lineTotal = line.qty * cart.catalog[sku].priceCents, or derive lineTotal from qty on read instead of storing it.

- **f-0001** · must · score 1 · confidence 0.95 · effort xs · boundary-conditions — Quantity 0 is accepted as valid (SPEC 1: 1 to 99)
  isValidQuantity uses qty >= 0, so addItem(cart, sku, 0) passes validation and pushes a line with qty 0 and lineTotal 0. A saved line with qty 0 in localStorage is likewise re-added by checkout.js:10-16 and shows as 'x 0' in the summary.
  Evidence: `src/cart.js:12-14`, `src/cart.js:26`
  Do: Change the lower bound to qty >= 1.

- **f-0002** · must · score 1 · confidence 0.95 · effort s · correctness — Stock and 99 cap are checked only against the added qty, not the resulting line qty (SPEC 1, 6)
  checkStock(product, qty) at line 20 runs before the existing line is looked up, so it only sees the increment. Run: addItem(coffee,5) twice gives a line qty of 10 with stock 8, breaking SPEC 6 ('however the items were added'). The SPEC 1 cap of 99 has the same flaw (it is applied to the increment only) but is latent: the largest stock in catalog.js is 40.
  Evidence: `src/cart.js:20-24`, `src/inventory.js:4-8`
  Do: Find the existing line first, compute next = (line?.qty ?? 0) + qty, then validate next against 1..99 and checkStock(product, next) before mutating.
  _Revised: p2 edit detail_

### src/discount.js `u4`
`src/discount.js`

- **f-0004** · must · score 1 · confidence 0.95 · effort xs · correctness — Discount codes are not case-insensitive or trimmed (SPEC 3)
  lookupCode does CODES[input] with the raw string, so 'save10', ' SAVE10' and 'freeship ' return null and silently give no discount or free shipping. Bare property lookup on a plain object also means inputs such as 'constructor' return Object.prototype members; applyDiscount/waivesShipping then see a truthy rule with no matching kind and behave as no code, which is correct only by accident.
  Evidence: `src/discount.js:7-10`, `ui/checkout.js:40`
  Do: Normalise with input.trim().toUpperCase() and look up with Object.hasOwn(CODES, key).

### src/totals.js `u8`
`src/totals.js`

- **f-0005** · must · score 1 · confidence 0.95 · effort xs · correctness — Free shipping threshold uses the undiscounted subtotal (SPEC 4)
  orderTotals calls shippingFor(raw, code). SPEC says free when the discounted subtotal is $50.00 or more. A $52.00 cart with SAVE10 has a discounted subtotal of $46.80 and must pay $5.99 shipping, but gets free shipping here.
  Evidence: `src/totals.js:17-18`, `src/totals.js:9-12`
  Do: Call shippingFor(discounted, code).

- **f-0006** · must · score 1 · confidence 0.95 · effort xs · correctness — Tax includes shipping and floors instead of rounding half-up, using a float rate (SPEC 2, 5)
  tax = Math.floor((discounted + shipping) * 0.08). SPEC 5: 8% of the discounted subtotal only, rounded half-up; shipping is not taxed. Run: a 2973c cart with SAVE10 has discounted 2676 and shipping 599, giving tax 262; SPEC gives round(2676*0.08) = 214. Math.floor also truncates (98.72 -> 98 instead of 99), and the float rate can land just under a cent boundary.
  Evidence: `src/totals.js:7`, `src/totals.js:19`
  Do: Use integer maths on the discounted subtotal: tax = Math.round(discounted * 8 / 100), with the rate kept as an integer percent.
  _Revised: p1 edit detail_

### ui/checkout.html `u9`
`ui/checkout.html`

- **f-0013** · must · score 1 · confidence 0.98 · effort xs · correctness — 'Place order' is a non-interactive div: not focusable, no role, no keyboard activation (SPEC 8)
  <div class="place-order"> has no tabindex, role or key handler, so keyboard and screen reader users cannot place an order. The form also has no submit button, so Enter in a field does nothing.
  Evidence: `ui/checkout.html:38`, `ui/checkout.js:80`
  Do: Use <button type="submit">Place order</button> and handle the form's submit event with preventDefault.

- **f-0012** · must · score 1 · confidence 0.97 · effort xs · correctness — Email field has no visible label, only a placeholder (SPEC 8)
  Name and discount code have <label for>, but the email input has only placeholder='Email address'. The placeholder disappears on input, is not a reliable accessible name and is inconsistent with the other fields. SPEC 8 says every field has a visible label.
  Evidence: `ui/checkout.html:30-36`
  Do: Add <label for="email">Email address</label> before the input.

- **f-0014** · must · score 1 · confidence 0.90 · effort s · correctness — Field errors have no text slot and the form has no aria wiring (SPEC 8)
  The markup has no element for error messages next to name or email, no aria-describedby, and no aria-invalid. The only live region (#status) is used for the order result. novalidate also suppresses the browser's native messages, so nothing explains a failure.
  Evidence: `ui/checkout.html:28-40`
  Do: Add an error <p id="name-error"> / <p id="email-error"> per field and link them with aria-describedby; set aria-invalid on failure.

- **f-0015** · should · score 2 · confidence 0.70 · effort s · maintainability — Order summary is not announced when totals or lines change; empty basket has no state
  #lines and the totals dl are not in a live region, so a screen reader user gets no feedback after 'Remove one'. When the cart is empty the list renders blank and the order can still be placed.
  Evidence: `ui/checkout.html:19-25`, `ui/checkout.js:21-45`
  Do: Wrap the totals in a region with aria-live='polite', render a visible 'Your basket is empty' message when cart.lines is empty, and disable the submit button in that state.
  _Revised: p1 edit recommendation_

### src/storage.js `u7`
`src/storage.js`

- **f-0011** · should · score 2 · confidence 0.80 · effort xs · error-handling — loadLines can return a non-array or hold non-object entries, which crash checkout.js at module load
  JSON.parse(raw) is returned unchecked. If the stored value is the string 'null', a number or an object, loadLines returns that value. checkout.js:10 then iterates it, and for...of over null, a number or a plain object throws TypeError. An array containing null makes the destructuring throw outside the try block. The module-level exception stops render() from ever running, so the whole page stays blank.
  Evidence: `src/storage.js:13-20`, `ui/checkout.js:10-16`
  Do: In loadLines return Array.isArray(parsed) ? parsed.filter(l => l && typeof l.sku === 'string') : []; and move the destructuring inside the try in checkout.js.

### src/api.js `u1`
`src/api.js`

- **f-0007** · note · score 4 · confidence 0.80 · effort xs · error-handling — No defects against SPEC
  sendOrder posts JSON, rejects non-2xx responses and returns the parsed body. Network rejection propagates to the caller, which handles it. No spec behaviour lives here.
  Evidence: `src/api.js:2-10`
  Do: None.

### ui/icons/basket.svg `u12`
`ui/icons/basket.svg`

- **f-0022** · note · score 5 · confidence 0.80 · effort xs · maintainability — Decorative basket icon is fine
  The SVG is decorative and is used with alt=''. Its intrinsic 24px size is overridden by width/height 20 in the HTML.
  Evidence: `ui/icons/basket.svg:2`, `ui/checkout.html:12`
  Do: None.

### src/catalog.js `u3`
`src/catalog.js`

- **f-0008** · note · score 5 · confidence 0.90 · effort xs · correctness — Catalogue prices are integer cents and match SPEC 2
  All priceCents are integers. Stock values feed checkStock. No defects.
  Evidence: `src/catalog.js:3-9`
  Do: None.

### src/format.js `u5`
`src/format.js`

- **f-0009** · note · score 4 · confidence 0.85 · effort xs · correctness — formatCents is correct for integer cents
  Floor and modulo on the absolute value with 2-digit padding render integer cents correctly, including negatives. pluralize is unused but harmless.
  Evidence: `src/format.js:4-12`
  Do: None.

### src/inventory.js `u6`
`src/inventory.js`

- **f-0010** · note · score 4 · confidence 0.85 · effort xs · boundary-conditions — checkStock logic is correct but only valid if callers pass the resulting quantity
  checkStock(product, qty) correctly rejects qty > stock. The defect is in the caller (cart.js:20), which passes only the increment. restock validates its argument.
  Evidence: `src/inventory.js:4-8`, `src/cart.js:20`
  Do: Fix at the call site; document that qty is the resulting line quantity.

## Retracted

Retraction is a state, not an erasure — a later pass can reverse any of these.

- `f-0021` (u11) — Invalid state is indicated by border colour alone · retracted in pass 1 by the skeptic: Same root cause as f-0016 (colour-only error indication with no text); the CSS fix is part of f-0016's recommendation.

## Deliberation

### Pass 1

- **skeptic** (confidence 0.90) — Re-read each must against the lines cited. Ran the code: coffee added 5+5 gives qty 10 with stock 8 (cart.js:20-24); addItem(oats,0) pushes {qty:0,lineTotal:0} (cart.js:13,26); removeOne leaves lineTotal 11990 and subtotal 11990 after qty drops 10 to 9 (cart.js:31-37); lookupCode('save10') and (' SAVE10') are null; a 2973c cart with SAVE10 gives discounted 2676 and tax 262, where SPEC 5 gives round(2676*.08)=214. All hold. f-0021 (colour-only invalid style in styles.css) is the same root cause as f-0016 and adds no separate fix, so it is a duplicate and is retracted. f-0007..f-0010 and f-0022 are notes on files that were read and found sound; they stay only so every file has a graded finding.
- **builder** (confidence 0.85) — Every recommendation names a concrete change: qty >= 1; compute next = line.qty + qty before checkStock and the 99 cap; recompute lineTotal in removeOne; normalise the code with trim().toUpperCase() and Object.hasOwn; shippingFor(discounted); tax = Math.round(discounted*8/100); label for email; button type=submit; per-field error paragraphs with aria-describedby and aria-invalid; remove *:focus outline:none and add :focus-visible. f-0015 was vague about the live-region design so its recommendation is tightened. f-0006 gains the runtime numbers as detail. Effort estimates are xs-s throughout and look right.
- **dreamer** (confidence 0.70) — Looked for ground pass 1 did not open: the error path of sendOrder (api.js:8 throws, checkout.js:74 catches and shows a polite status, so failure is announced); storage save (storage.js:4-11 swallows errors, fine); stale prices if the catalogue changes (not reachable in this page); an add-to-cart UI (none exists, checkout.js only loads saved lines; that is a product gap, not a spec break, so not recorded). Found nothing new that I would defend as a finding. The corrupt-localStorage crash (f-0011) is the one secondary crash path and is already recorded.
- **empath** (confidence 0.80) — Ranked by who is blocked. A keyboard or screen-reader user cannot place an order at all (f-0013, the div button), cannot tell what the email field is (f-0012), and cannot see where focus is (f-0020); those stay must. A shopper using SAVE10 in lower case gets no discount and no message (f-0004, f-0019), and sees prices that do not move after Remove one (f-0003): money-affecting, must. f-0017 (focus lost after removal) and f-0018 (double submit, cart not cleared) hurt but have workarounds, so they stay should.

Resolution: 2 edit, 1 delete (plus 22 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.90) — Re-ran node against src/: coffee 5+5 yields qty 10 vs stock 8 (cart.js:20-24 holds); JSON.parse of 'null', '5', '{}' and '[null]' each throw TypeError in the for...of at checkout.js:10 (f-0011 holds, and '[null]' throws outside the try block). One overstated claim: f-0002 says the 99 cap can be exceeded by accumulation, but the largest stock in catalog.js:4-8 is 40, so with the current catalogue the stock check, not the cap, is what fails; the 99 cap is a latent bug only if stock above 99 is added. The finding stays must on the stock half, and its detail is corrected. The other findings were opened at their cited lines and still match the code; none is retracted.
- **builder** (confidence 0.85) — Recommendation for f-0002 already computes the resulting quantity and validates it against both 1..99 and stock, which covers the latent cap case without extra work. Re-checked that the recommended fixes do not conflict: normalising the code in discount.js (f-0004) lets checkout.js send the same normalised value (f-0019); shippingFor(discounted) (f-0005) and the tax change (f-0006) touch different lines of totals.js:17-19 and compose. No recommendation needs rewording.
- **dreamer** (confidence 0.75) — Second look for unopened ground: storage.js saveCart is called only from the remove handler (checkout.js:33), never after loading, which is harmless; api.js has no timeout, which is a hardening point and not a spec break; the page has no way to add items, which was weighed in pass 1 and left out as a product gap. SPEC items 1-8 were each mapped to a file again: 1 and 6 cart.js, 2 catalog/format, 3 discount.js, 4 and 5 totals.js, 7 cart.js, 8 html/css/js. No spec item is without an owning finding. No new finding I would defend.
- **empath** (confidence 0.80) — Re-walked the page as three users. Keyboard-only: cannot reach Place order (f-0013), cannot see focus (f-0020). Screen reader: email field unnamed (f-0012), errors silent (f-0014, f-0016), removal and total changes silent (f-0015). Shopper with a lower-case code: no discount and no message (f-0004, f-0019). Severities still match who is blocked; no change.

Resolution: 1 edit.

### Pass 3

- **skeptic** (confidence 0.90) — Re-opened the cited lines: cart.js:13 (qty >= 0), cart.js:20 (checkStock on the increment), cart.js:35 and 31-37 (no lineTotal update), discount.js:9 (CODES[input], no normalisation), totals.js:18 (shippingFor(raw, code)) and totals.js:19 (Math.floor over discounted + shipping), checkout.html:33 (email without label) and :38 (div.place-order), styles.css:44-46 (*:focus outline none), checkout.js:47-49 (showError only adds a class) and :80 (click listener on a div). Each matches its finding text and evidence range. f-0002's corrected detail is accurate against catalog.js stock values. Nothing to retract.
- **builder** (confidence 0.85) — Checked that every open must/should has a recommendation that names the file and the change, and that no two recommendations ask for contradictory edits to the same line (totals.js:18 and :19 are separate edits; checkout.js changes for f-0016, f-0017, f-0018 and f-0019 touch different functions). Nothing to edit.
- **dreamer** (confidence 0.75) — Swept each file once more for a behaviour not tied to a finding: format.js pluralize is unused (dead code, no harm); inventory.js restock is unused by the page and validates its input; api.js has no timeout or retry, which is hardening beyond SPEC. Nothing I would defend as new ground, so no add.
- **empath** (confidence 0.80) — The same three people (keyboard-only, screen reader, shopper with a lower-case code) are each blocked by an existing must, and the should-level items match their workaround cost. Nothing to re-rank.

Resolution: no deltas.

## Ledger

26 deltas across 3 passes: 22 add, 3 edit, 1 delete.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 22 add, 2 edit, 1 delete | builder, skeptic |
| 2 | 1 edit | skeptic |
| 3 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
