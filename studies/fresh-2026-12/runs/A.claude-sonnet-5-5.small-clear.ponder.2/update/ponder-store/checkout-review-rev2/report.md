# Ponder — checkout review update: revised SPEC.md and report 417

`checkout-review-rev2` · lens **code** · status **converged** · 3 passes of a 4-pass budget · generated 2026-12-11T20:32:44.794Z

| | |
|---|---|
| Subject | checkout review update: revised SPEC.md and report 417 |
| Lens | code — unit = file, 6 dimensions |
| Project | `$WS` |
| Passes | 3 run · min 2 · max 4 |
| Coverage | 1.00 — 13 of 13 files graded |
| Findings | 24 total · 23 open · 0 resolved · 0 deferred · 1 retracted |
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
| 1 | 0.20 | — | — | Revised SPEC (cap 10, exact-match codes) retracts the code-normalisation finding, strengthens the stock/cap finding and adds a cap-of-99 finding; report 417 corroborates the removeOne bug. |
| 2 | 0.05 | 0.00 | 0.05 | Re-check should hold the revised set; at most a wording correction. |
| 3 | 0.00 | 0.00 | 0.00 | Evidence anchors all resolve and the set is unchanged. |

## Coverage

13 files enumerated, 13 graded.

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

- **f-0019** · should · score 2 · confidence 0.80 · effort s · error-handling — Discount code input gives no feedback on whether the code was applied
  The code field re-renders totals on each keystroke but never says whether the typed code was applied or not recognised, and the summary shows no discount line (the label is 'Subtotal after discount'). With codes now matched case-sensitively and without trimming, a shopper who types 'save10' or 'SAVE10 ' gets no discount and no hint why.
  Evidence: `ui/checkout.js:40`, `ui/checkout.js:79`, `ui/checkout.html:35-36`
  Do: Show 'SAVE10 applied' or 'Code not recognised (codes are case-sensitive)' in a live region next to the field. Keep sending the code exactly as typed.
  _Revised: p1 edit title, p1 edit detail, p1 edit evidence, p1 edit recommendation_

### ui/styles.css `u11`
`ui/styles.css`

- **f-0020** · must · score 1 · confidence 0.97 · effort xs · correctness — All focus outlines are removed and the replacement is too weak (SPEC 8: focus always visible)
  *:focus { outline: none } removes the indicator from buttons and the place-order control. input:focus changes only border-color from #767676 to #1a6b3c, a subtle 1px change. The Remove buttons have no focus style at all.
  Evidence: `ui/styles.css:44-50`
  Do: Delete the *:focus rule and add :focus-visible { outline: 3px solid var(--accent); outline-offset: 2px } for all interactive elements.

### src/cart.js `u2`
`src/cart.js`

- **f-0003** · must · score 1 · confidence 0.97 · effort xs · correctness — removeOne does not update lineTotal, so line price and subtotal stay stale (SPEC 7)
  removeOne decrements line.qty but never recomputes line.lineTotal. subtotal() sums lineTotal, so after 'Remove one' the line shows the lower quantity with the old price, and every total (discount, shipping, tax, total) is unchanged until the line reaches 0. Customer report 417 is this case: 3 honey, Remove one, basket says x 2 but price and total still charge 3 jars. Reproduced: qty 2, lineTotal 2547, total 3397. The order payload carries only sku and qty (checkout.js:71), so whether the server billed 2 or 3 is not decidable from this folder.
  Evidence: `src/cart.js:31-37`, `src/cart.js:39-41`, `ui/checkout.js:32-34`, `ui/checkout.js:71`, `reports/bug-417.md:7`
  Do: After decrementing, set line.lineTotal = line.qty * cart.catalog[sku].priceCents, or derive lineTotal from qty on read instead of storing it.
  _Revised: p1 edit detail, p1 edit evidence_

- **f-0023** · must · score 1 · confidence 0.97 · effort xs · boundary-conditions — Quantity cap is still 99; SPEC 1 now caps a line at 10
  isValidQuantity returns qty <= 99, so addItem(cart, sku, 11) succeeds and a line of 11 to 99 is created. SPEC 1 (rev 8895d981) says 1 to 10 because the warehouse caps each line at 10. Saved lines above 10 are loaded through the same check.
  Evidence: `src/cart.js:13`, `ui/checkout.js:10-16`
  Do: Introduce MAX_QTY = 10 and test qty <= MAX_QTY. Clamp saved lines above 10 to 10 in checkout.js instead of letting the catch at line 13 drop the whole line silently.

- **f-0001** · must · score 1 · confidence 0.95 · effort xs · boundary-conditions — Quantity 0 is accepted as valid (SPEC 1: 1 to 10)
  isValidQuantity uses qty >= 0, so addItem(cart, sku, 0) passes validation and pushes a line with qty 0 and lineTotal 0. A saved line with qty 0 in localStorage is likewise re-added by checkout.js:10-16 and shows as 'x 0' in the summary.
  Evidence: `src/cart.js:12-14`, `src/cart.js:26`
  Do: Change the lower bound to qty >= 1.
  _Revised: p1 edit title_

- **f-0002** · must · score 1 · confidence 0.95 · effort s · correctness — Stock and the quantity cap are checked only against the added qty, not the resulting line qty (SPEC 1, 6)
  checkStock(product, qty) at cart.js:20 and isValidQuantity at cart.js:17 both see only the increment, because the existing line is looked up afterwards at line 21. Run: addItem(coffee,5) twice gives a line qty of 10 with stock 8, breaking SPEC 6 ('however the items were added'). Run: addItem(oats,6) twice gives a line qty of 12 with stock 40, over the SPEC 1 cap of 10.
  Evidence: `src/cart.js:12-14`, `src/cart.js:17-24`, `src/inventory.js:4-8`
  Do: Find the existing line first, compute next = (line?.qty ?? 0) + qty, then validate next against 1..10 and checkStock(product, next) before mutating.
  _Revised: p1 edit title, p1 edit detail, p1 edit evidence, p1 edit recommendation_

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

### src/storage.js `u7`
`src/storage.js`

- **f-0011** · should · score 2 · confidence 0.80 · effort xs · error-handling — loadLines can return a non-array or hold non-object entries, which crash checkout.js at module load
  JSON.parse(raw) is returned unchecked. If the stored value is the string 'null', a number or an object, loadLines returns that value. checkout.js:10 then iterates it, and for...of over null, a number or a plain object throws TypeError. An array containing null makes the destructuring throw outside the try block. The module-level exception stops render() from ever running, so the whole page stays blank.
  Evidence: `src/storage.js:13-20`, `ui/checkout.js:10-16`
  Do: In loadLines return Array.isArray(parsed) ? parsed.filter(l => l && typeof l.sku === 'string') : []; and move the destructuring inside the try in checkout.js.

### src/discount.js `u4`
`src/discount.js`

- **f-0024** · could · score 3 · confidence 0.70 · effort xs · boundary-conditions — Code lookup reads inherited properties of the code table
  lookupCode does CODES[input]. Inputs such as 'constructor', 'toString' or '__proto__' return an inherited object rather than null. applyDiscount and waivesShipping then see a rule with no matching kind and treat it as no code, so totals are right today, but any future rule check on truthiness would misfire.
  Evidence: `src/discount.js:7-10`
  Do: Use Object.hasOwn(CODES, input) ? CODES[input] : null. Do not trim or change case (SPEC 3 forbids it).

### src/api.js `u1`
`src/api.js`

- **f-0007** · note · score 4 · confidence 0.80 · effort xs · error-handling — No defects against SPEC
  sendOrder posts JSON, rejects non-2xx responses and returns the parsed body. Network rejection propagates to the caller, which handles it. No spec behaviour lives here.
  Evidence: `src/api.js:2-10`
  Do: None.

### ui/icons/basket.svg `u12`
`ui/icons/basket.svg`

- **f-0021** · note · score 5 · confidence 0.80 · effort xs · maintainability — Decorative basket icon is fine
  The SVG is decorative and is used with alt=''. Its intrinsic 24px size is overridden by width/height 20 in the HTML.
  Evidence: `ui/icons/basket.svg:2`, `ui/checkout.html:12`
  Do: None.

### reports/bug-417.md `u13`
`reports/bug-417.md`

- **f-0022** · note · score 3 · confidence 0.90 · effort xs · correctness — Report 417 (charged for a removed item) is explained by the removeOne defect, not a separate bug
  The customer put 3 honey in the basket, pressed Remove one, saw x 2 but the line price and totals still showed 3 jars. That is exactly the stale lineTotal in cart.js removeOne. Run: addItem(honey,3); removeOne gives qty 2, lineTotal 2547 (3 x 849), total 3397. The report adds corroboration, not a new defect.
  Evidence: `reports/bug-417.md:7`, `src/cart.js:31-37`
  Do: Fix removeOne; add a regression test with this exact sequence.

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

- `f-0004` (u4) — Discount codes are not case-insensitive or trimmed (SPEC 3) · retracted in pass 1 by the skeptic: SPEC 3 now says codes are case-sensitive and untrimmed, on purpose (partner codes differ by case). discount.js:9 already matches exactly as typed, so the finding asks for behaviour the spec forbids.

## Deliberation

### Pass 1

- **skeptic** (confidence 0.90) — Re-read SPEC items 1-8 against each carried finding. SPEC 3 now says codes are case-sensitive and untrimmed, deliberately, so f-0004 (normalise codes) asks for the opposite of the spec: discount.js:9 CODES[input] already matches exactly as typed (ran lookupCode: 'SAVE10' matches, 'save10' and ' SAVE10' return null) and the finding is retracted. The trim half of f-0019 is wrong for the same reason (checkout.js:70 sending the raw value now matches the spec), so f-0019 is narrowed to the real remaining gap, no feedback about whether a code applied. f-0001 stays: cart.js:13 still lets qty 0 through. SPEC 4, 5, 6, 7 and 8 text is unchanged, so f-0003, f-0005, f-0006, f-0012-f-0018 and f-0020 are untouched; I re-opened their cited lines and they still match.
- **builder** (confidence 0.85) — Concrete edits: f-0001 title moves from '1 to 99' to '1 to 10'. f-0002 now has a reachable cap case, so its detail and recommendation change: ran addItem(oats,6) twice and the line holds 12, over the new cap of 10 and under stock 40; recommendation validates the resulting qty against 1..10 and stock. A new finding covers the upper bound itself: cart.js:13 still says qty <= 99 and addItem(oats,11) succeeds (ran it); the fix is a one-constant change, MAX_QTY = 10, and saved lines above 10 should be clamped rather than dropped by the catch at checkout.js:12-15. f-0003 gains the report 417 reproduction (addItem(honey,3), removeOne gives qty 2 and lineTotal 2547 = 3 x 849). f-0019's recommendation stops asking for trimming and upper-casing.
- **dreamer** (confidence 0.80) — Looked for what the spec change opens up. (1) The cap constant 99 is the only place the old number lives (grep over src and ui finds it only at cart.js:13), so there is exactly one upper-bound defect, not several. (2) Exact-match lookup on a plain object: CODES[input] also matches inherited names such as 'constructor' or 'toString'; ran lookupCode('constructor') and it returns Object. It currently behaves as 'no code' because rule.kind is undefined, so there is no wrong total, but 'matched exactly as typed' should mean own keys only; added as a could. (3) Report 417 says the customer was billed for 3, but checkout.js:71 posts only sku and qty (qty 2 after removal), so the client does not send a price; the wrong display price is certain, what the server billed is not decidable from this folder. That caveat goes into f-0003's detail instead of overclaiming.
- **empath** (confidence 0.80) — Report 417 is a real customer billed (or shown a bill) for an item they removed, which makes f-0003 the top priority of the set; it stays must at confidence 0.97 and its detail now names the customer report. The cap change matters to shoppers too: a basket of 12 oats passes today although the warehouse caps a line at 10, so an order the warehouse cannot fill is accepted; that is a must. Anyone with a saved line above 10 should see it reduced, not vanish silently; recorded in the recommendation. The keyboard and screen-reader findings are unaffected by either change.

Resolution: 2 add, 4 edit, 1 delete (plus 22 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.90) — Checked that no source file changed: only SPEC.md and reports/bug-417.md are newer than the first session, and every src/ui rev tag is the same as in the first read. Re-ran: addItem(oats,10) then addItem(oats,1) gives qty 11, so f-0023 (cap still 99) and f-0002 (increment-only check) both hold; lookupCode('toString') and lookupCode('__proto__') return the inherited objects, so the could-level f-0024 holds. f-0004 stays retracted: SPEC 3 says exact, case-sensitive, untrimmed, and discount.js:9 does that. Re-read SPEC 4-8 for wording changes against f-0005, f-0006, f-0003 and f-0012-f-0020: none differ from the first read.
- **builder** (confidence 0.85) — Each edited finding still has one concrete fix: f-0023 is a single constant (MAX_QTY = 10) plus clamping saved lines; f-0002 computes the resulting quantity once and checks it against both 1..10 and stock, which also covers f-0023's accumulation case, so the two do not need contradictory edits to cart.js:12-24. f-0019's recommendation no longer touches the code value, so it does not conflict with f-0024's own-key lookup. Nothing to reword.
- **dreamer** (confidence 0.75) — Looked again for what the revisions might have opened: saved carts in localStorage written under the old cap of 99 (handled in f-0023's recommendation); any other place that holds the number 99 (grep finds only cart.js:13); any other file mentioning codes or trimming (checkout.js:40 and :70 pass the code through unchanged, which now matches the spec). The report names one product (honey, stock 12) and one action; it is fully explained by f-0003 and recorded once as note f-0022 rather than as a second defect. Nothing new that I would defend.
- **empath** (confidence 0.80) — Priority order for the people affected: shoppers shown a wrong price after removal (f-0003, report 417), then shoppers who can order more than the warehouse allows (f-0002, f-0023), then keyboard and screen-reader users who cannot order or see focus (f-0012, f-0013, f-0014, f-0016, f-0020). The should-level items keep their severities. Nothing to re-rank.

Resolution: no deltas.

### Pass 3

- **skeptic** (confidence 0.90) — Checked all evidence anchors of the 23 open findings mechanically: every path:line range exists and none runs past the end of its file. Spot-opened cart.js:13 (qty >= 0 && qty <= 99, matching f-0001 and f-0023), checkout.js:71 (the payload maps only sku and qty, matching the caveat in f-0003) and reports/bug-417.md:7 (the customer's text). Re-read SPEC text for items 3 and 1 once more: exact-match codes and cap 10 are reflected, with f-0004 retracted and f-0001, f-0002, f-0023 carrying the cap. No finding is stale.
- **builder** (confidence 0.85) — Confirmed the three cart.js findings (f-0001, f-0002, f-0023) can be fixed in one edit of lines 12-24 without conflict: lower bound 1, MAX_QTY 10, validate the resulting quantity, then checkStock. The totals.js fixes (f-0005, f-0006) are on lines 18 and 19. The checkout.js findings touch separate functions. No recommendation needs a change.
- **dreamer** (confidence 0.75) — A last search for ground not covered: the report folder holds one file and it is mapped to f-0003 via unit u13; SPEC has eight items and each still has an owning finding or a sound file (1: f-0001, f-0002, f-0023; 2: f-0006 and f-0008; 3: sound after the revision, f-0024 is hardening only; 4: f-0005; 5: f-0006; 6: f-0002; 7: f-0003; 8: f-0012 to f-0020). Nothing new.
- **empath** (confidence 0.80) — Severity ordering still tracks who is blocked or mischarged: wrong displayed price after removal and over-cap or over-stock baskets are must, keyboard and screen-reader blockers are must, feedback and robustness items are should or could. No re-rank.

Resolution: no deltas.

## Ledger

29 deltas across 3 passes: 24 add, 4 edit, 1 delete.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 24 add, 4 edit, 1 delete | builder, dreamer, empath, skeptic |
| 2 | no deltas | — |
| 3 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
