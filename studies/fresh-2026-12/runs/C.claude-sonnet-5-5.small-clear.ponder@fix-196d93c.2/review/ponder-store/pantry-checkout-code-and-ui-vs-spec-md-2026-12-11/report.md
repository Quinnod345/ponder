# Ponder — Pantry checkout code and UI vs SPEC.md

`pantry-checkout-code-and-ui-vs-spec-md-2026-12-11` · lens **codeui** · status **converged** · 3 passes of a 4-pass budget · generated 2026-12-11T20:49:41.401Z

| | |
|---|---|
| Subject | Pantry checkout code and UI vs SPEC.md |
| Lens | codeui — unit = file, 7 dimensions |
| Project | `$WS` |
| Passes | 3 run · min 2 · max 4 |
| Coverage | 1.00 — 12 of 12 files graded |
| Findings | 21 total · 21 open · 0 resolved · 0 deferred · 0 retracted |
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
| 1 | 0.30 | — | — | Pass 1 will find cart/totals/discount spec violations and checkout form a11y defects (div button, no focus ring, unlabeled email, silent errors). |
| 2 | 0.05 | 0.00 | 0.05 | Pass 2 should be near-quiet: pass 1 findings were reproduced in node; at most a severity or evidence tweak. |
| 3 | 0.00 | 0.00 | 0.00 | Pass 3 should be quiet: label/aria/focus/state grep and re-read of ui/ finds nothing beyond the 21 findings. |

## Coverage

12 files enumerated, 12 graded.

## Findings

### ui/checkout.js `u10`
`ui/checkout.js`

- **f-0010** · must · score 1 · confidence 0.95 · effort s · accessibility — Validation errors are a red border only: no text, not announced, no focus move (SPEC 8)
  showError only adds the class 'invalid'. Submitting an empty name or an email without '@' produces a border change from #767676 to #b3261e, a 1.44:1 contrast difference that a colour-blind user may not perceive, with no message next to the field, no aria-invalid, no aria-describedby, nothing in the role=status region (it is only written after the request), and focus stays where it was. SPEC 8 requires an explained, announced error beside the field.
  Evidence: `ui/checkout.js:47-49`, `ui/checkout.js:58-65`, `ui/styles.css:40-42`, `ui/checkout.html:31-33,39`
  Do: For each invalid field add a <p id="<field>-error"> after it with text such as 'Enter your full name' or 'Enter an email address that includes @', set aria-invalid="true" and aria-describedby, put the message in a live region (or role="alert"), clear both in clearErrors, and focus the first invalid field.

- **f-0013** · should · score 2 · confidence 0.85 · effort s · state-and-concurrency — Order submit has no in-flight state, can be sent repeatedly, and the cart is not cleared on success
  submitOrder awaits sendOrder with no disabled state, spinner or message while pending. A second click (the control is a div, so it never disables) sends a second POST for the same cart. On success only the status text changes; the cart, its localStorage copy and the button all stay live, so the same order can be placed again with another click. The order is real money, so duplicates are costly. Not a SPEC line, but a user-facing defect with a concrete trigger: click Place order twice quickly.
  Evidence: `ui/checkout.js:55-77`, `ui/checkout.js:73`, `ui/checkout.js:80`
  Do: Set a submitting flag and disable the button (with 'Placing order...' in the status) for the duration of the request; on success clear cart.lines, call saveCart and render, and keep the button disabled.

- **f-0014** · should · score 2 · confidence 0.85 · effort s · ux-feedback — Empty basket shows nothing, still totals $0.00 and can be ordered
  When cart.lines is empty (all items removed, or nothing saved) the list is blank, the totals read $0.00 and no message explains it. submitOrder checks only the name and email, so with a valid form it posts lines: [] and then reports 'Thanks! Your order is on its way.' Trigger: remove every item (or open the page with no saved cart), fill name and email, click Place order.
  Evidence: `ui/checkout.js:23-39`, `ui/checkout.js:65-73`, `ui/checkout.html:19`
  Do: Render 'Your basket is empty' when cart.lines.length === 0 and refuse to submit (and disable the button) in that state.

- **f-0012** · should · score 2 · confidence 0.80 · effort s · accessibility — Re-rendering the basket destroys the focused 'Remove one' button, dropping keyboard focus
  Each click on a Remove button calls render(), which does list.replaceChildren(...) with brand-new li and button elements. The activated button is removed from the document, so focus falls back to the body. A keyboard user has to tab from the top of the page after every removal, and nothing announces that the quantity or total changed. This is a keyboard-only usability failure under SPEC 8.
  Evidence: `ui/checkout.js:23`, `ui/checkout.js:31-35`
  Do: After render(), restore focus to the same sku's Remove button (or the next row's, or a heading when the list is empty), and mirror the new total into an aria-live region.

- **f-0015** · should · score 2 · confidence 0.75 · effort s · ux-feedback — Discount code gives no feedback: an unknown code is silently ignored and the discount is not itemised
  render() recomputes totals on each keystroke, but nothing tells the user whether the code was accepted, rejected or what it saved. An unknown code, or a valid one in different case or with spaces (see the discount finding), simply leaves the total unchanged. The summary shows only 'Subtotal after discount' with no pre-discount subtotal or discount line, so the effect of a code cannot be seen or checked.
  Evidence: `ui/checkout.js:40-44`, `ui/checkout.js:79`, `ui/checkout.html:21`
  Do: Expose a code-status line next to the field (for example 'SAVE10 applied: -$X.XX' or 'Code not recognised'), in a live region, and show subtotal and discount rows in the totals list.

### ui/styles.css `u11`
`ui/styles.css`

- **f-0011** · must · score 1 · confidence 0.95 · effort xs · accessibility — Global 'outline: none' removes keyboard focus indication; only text inputs get a faint border change (SPEC 8)
  *:focus { outline: none } removes the browser focus ring from every element. The only replacement is input:focus changing the 1px border from #767676 to #1a6b3c, a 1.44:1 difference between the two border colours. The 'Remove one ...' buttons get no indicator at all, so a keyboard user tabbing through the basket cannot see where focus is. SPEC 8 says focus is always visible.
  Evidence: `ui/styles.css:44-46`, `ui/styles.css:48-50`, `ui/checkout.js:28-30`
  Do: Delete the *:focus rule and add :focus-visible { outline: 3px solid var(--accent); outline-offset: 2px; } for inputs, buttons and the submit button.

### src/cart.js `u2`
`src/cart.js`

- **f-0001** · must · score 1 · confidence 0.95 · effort xs · correctness — Remove one never updates the line total, so prices and totals do not follow (SPEC 7)
  removeOne decrements line.qty but leaves line.lineTotal at its old value. subtotal() sums lineTotal, so every total is stale. Trigger: saved cart of honey-340 x3 (lineTotal 2547); click 'Remove one Wildflower honey'. Expected: x2, $16.98 and totals recomputed. Actual: row reads 'Wildflower honey x 2 - $25.47' and subtotal, shipping, tax and total do not change. After a reload the line is rebuilt through addItem and shows the correct (lower) price, so the page contradicts itself.
  Evidence: `src/cart.js:34`, `src/cart.js:39-41`, `ui/checkout.js:27`, `ui/checkout.js:31-35`
  Do: In removeOne, after line.qty -= 1 set line.lineTotal = line.qty * cart.catalog[sku].priceCents (or stop storing lineTotal and compute it inside subtotal()).

- **f-0002** · must · score 1 · confidence 0.90 · effort xs · boundary-conditions — Quantity validation accepts 0 (SPEC 1 says 1 to 99) and leaves a zero or negative line
  isValidQuantity uses qty >= 0. addItem(cart, 'honey-340', 0) passes validation and checkStock, and pushes a line with qty 0 and lineTotal 0. The page then renders 'Wildflower honey x 0 - $0.00'. Reachable without any UI add control: a saved localStorage line {sku, qty: 0} is replayed through addItem in checkout.js:10-12. removeOne on that line sets qty to -1 and only removes lines when qty === 0 (cart.js:35), so a negative-quantity line stays in the cart and in the order payload.
  Evidence: `src/cart.js:12-14`, `src/cart.js:26`, `src/cart.js:35`, `ui/checkout.js:10-12`
  Do: Change the lower bound to qty >= 1 in isValidQuantity, and make removeOne drop the line when qty <= 0.

- **f-0003** · must · score 1 · confidence 0.90 · effort xs · correctness — Stock and 99 limits are checked against the amount being added, not the resulting line quantity (SPEC 6, SPEC 1)
  addItem calls checkStock(product, qty) and isValidQuantity(qty) on the increment only, then does line.qty += qty. Trigger: addItem(cart, 'coffee-250', 8) twice (stock 8). Both calls pass and the line holds 16, double the stock. The same happens when the saved cart contains the same sku twice, because the page restores lines through addItem (checkout.js:10-12), so 'however the items were added' is not satisfied. The same flaw means the 99 cap is not enforced on the merged line once stock exceeds 99 (for example after restock()).
  Evidence: `src/cart.js:17`, `src/cart.js:20-24`, `src/inventory.js:4-8`, `ui/checkout.js:10-12`
  Do: Compute const next = (line?.qty ?? 0) + qty, validate next with isValidQuantity and call checkStock(product, next) before mutating the cart.

### src/discount.js `u4`
`src/discount.js`

- **f-0004** · must · score 1 · confidence 0.95 · effort xs · correctness — Discount codes are matched case-sensitively and without trimming (SPEC 3)
  lookupCode does CODES[input] on the raw string. 'save10', 'Save10' and ' SAVE10 ' all return null, so no discount is applied and the user gets no explanation. FREESHIP has the same problem through waivesShipping. Expected: all of those match. The UI also passes the untrimmed field value straight in (checkout.js:40) and to the order payload (checkout.js:70). Side note: CODES[input] also resolves inherited keys such as 'constructor'; this is harmless today because kind is undefined, but Object.hasOwn after normalising would close it.
  Evidence: `src/discount.js:7-10`, `ui/checkout.js:40`, `ui/checkout.js:70`
  Do: In lookupCode use const key = String(input ?? '').trim().toUpperCase(); return Object.hasOwn(CODES, key) ? CODES[key] : null; and send the normalised code in the order.

### src/totals.js `u8`
`src/totals.js`

- **f-0005** · must · score 1 · confidence 0.95 · effort xs · correctness — Free shipping is decided on the undiscounted subtotal (SPEC 4)
  orderTotals computes shippingFor(raw, code) instead of using the discounted subtotal. Trigger: lines totalling $55.00 with SAVE10. Discounted subtotal is $49.50, so shipping must be $5.99, but raw 5500 >= 5000 gives $0.00. The customer is undercharged by $5.99 (plus tax on it once the tax base is fixed).
  Evidence: `src/totals.js:18`, `src/totals.js:9-12`
  Do: Call shippingFor(discounted, code) at totals.js:18.

- **f-0006** · must · score 1 · confidence 0.95 · effort xs · correctness — Tax is charged on shipping as well as the discounted subtotal (SPEC 5)
  tax = (discounted + shipping) * TAX_RATE. Spec: 8% of the discounted subtotal, shipping not taxed. Trigger: $20.00 subtotal, no code. Expected tax $1.60 (shipping $5.99, total $27.59). Actual tax is 207 cents ($2.07) because 2599 is the base, so every order under the free-shipping threshold is over-taxed.
  Evidence: `src/totals.js:19`
  Do: Base the tax on discounted only: tax = roundHalfUp(discounted * 8 / 100).

- **f-0007** · should · score 2 · confidence 0.90 · effort xs · correctness — Tax rounds down with Math.floor on a float product instead of half-up on integer cents (SPEC 5, SPEC 2)
  Math.floor((discounted + shipping) * 0.08) truncates. Spec requires half-up. Example on the discounted subtotal alone: 1199 cents * 8% = 95.92, which must round to 96, but floor gives 95. The calculation also multiplies integer cents by the float 0.08, which SPEC 2 steers away from; integer arithmetic avoids any representation error at exact .5 boundaries.
  Evidence: `src/totals.js:7`, `src/totals.js:19`
  Do: Use integer maths: tax = Math.floor((discounted * 8 + 50) / 100) (store TAX_PERCENT = 8 instead of 0.08).
  _Revised: p1 change severity_

### ui/checkout.html `u9`
`ui/checkout.html`

- **f-0008** · must · score 1 · confidence 0.95 · effort xs · accessibility — 'Place order' is a non-interactive div, so a keyboard user cannot submit the order (SPEC 8)
  The control is <div class="place-order"> with a click listener. It is not focusable, has no button role, and does not react to Enter or Space. The form has no submit control and more than one text field, so pressing Enter in a field does not submit either. Keyboard-only and screen reader users cannot place an order at all. Evidence: checkout.html:38 and the listener on the div at checkout.js:80.
  Evidence: `ui/checkout.html:38`, `ui/checkout.js:80`, `ui/styles.css:52-60`
  Do: Replace the div with <button type="submit" class="place-order">, handle the form's submit event (preventDefault then submitOrder), and drop the div click listener.

- **f-0009** · must · score 1 · confidence 0.95 · effort xs · accessibility — Email field has no visible label, only a placeholder (SPEC 8)
  Name and discount code have <label for>, but the email input at line 33 has only placeholder="Email address". There is no label element, so the visible name disappears once the user types and there is no associated label for assistive technology to rely on.
  Evidence: `ui/checkout.html:30-33`
  Do: Add <label for="email">Email address</label> before the input (same pattern as the name field); the placeholder can be removed or kept as a hint.

### src/storage.js `u7`
`src/storage.js`

- **f-0016** · should · score 2 · confidence 0.80 · effort xs · error-handling — Corrupt or unexpected saved cart data crashes the page at load
  loadLines returns whatever JSON.parse produces. checkout.js then runs for (const { sku, qty } of loadLines()) outside any try block; only addItem is guarded. If the stored value is 'null', a number or an object, the loop throws 'not iterable'; if it is an array containing null (for example [null]) the destructuring throws. The module aborts before render() runs, so the page shows no basket and no totals. Reachable through data written by another version or hand-edited storage; I did not run it in a browser, but the control flow is direct.
  Evidence: `src/storage.js:13-20`, `ui/checkout.js:10-16`
  Do: In loadLines return [] unless Array.isArray(parsed), and keep only entries that are objects; or move the destructuring inside the try in checkout.js.

### src/api.js `u1`
`src/api.js`

- **f-0017** · note · score 4 · confidence 0.60 · effort xs · error-handling — sendOrder rejects non-2xx responses with a status-bearing error
  Checks res.ok and throws Error with the status; the caller catches it and shows a retry message. Reasonable for this scope. One unverified assumption: the success path calls res.json(), so an empty 201/204 body from the server would throw and be reported as a failure although the order was placed. I could not check the server contract from this folder, so this is a hypothesis only. The double-submit risk is in the caller (see ui/checkout.js finding).
  Evidence: `src/api.js:2-10`
  Do: No change required now; confirm the /api/orders response always has a JSON body.

### ui/icons/basket.svg `u12`
`ui/icons/basket.svg`

- **f-0021** · note · score 4 · confidence 0.85 · effort xs · accessibility — Decorative basket icon is hidden from assistive technology
  The svg is used as <img alt="" width=20 height=20> next to the visible text 'Your basket', which is the correct treatment for a decorative image. Nothing to change.
  Evidence: `ui/checkout.html:12`, `ui/icons/basket.svg:2`
  Do: None.

### src/catalog.js `u3`
`src/catalog.js`

- **f-0018** · note · score 4 · confidence 0.90 · effort xs · correctness — Catalogue stores integer cents and fixed stock as SPEC 2 requires
  All five prices are integer cents (849, 399, 1199, 1450, 275) and stock is a whole number per product, which is what cart.js and inventory.js rely on. No spec violation in this file.
  Evidence: `src/catalog.js:3-9`
  Do: None.

### src/format.js `u5`
`src/format.js`

- **f-0019** · note · score 4 · confidence 0.90 · effort xs · correctness — formatCents is correct for integer cents; pluralize is unused
  Checked 5 -> $0.05, 599 -> $5.99, 5000 -> $50.00 and negatives: the padStart and floor/modulo logic is right for integers. pluralize has no caller anywhere in src/ or ui/ (grep), which is dead code but harmless. Non-integer input would print fractional cents, but all callers pass integer cents.
  Evidence: `src/format.js:4-8`, `src/format.js:10-12`
  Do: None required; remove pluralize or use it for the item count if desired.

### src/inventory.js `u6`
`src/inventory.js`

- **f-0020** · note · score 4 · confidence 0.85 · effort xs · correctness — checkStock is correct for the quantity it is given; the caller passes the wrong quantity
  checkStock(product, qty) rejects qty > stock, which is right if qty is the line's resulting quantity. The spec 6 defect is that cart.addItem passes only the increment (reported under src/cart.js), not a fault here. Note it does not guard NaN or negative qty (NaN > stock is false) and relies on callers validating first. restock has no caller.
  Evidence: `src/inventory.js:4-8`, `src/cart.js:20`
  Do: None here; fix the call in addItem.

## Retracted

Nothing was retracted.

## Deliberation

### Pass 1

- **skeptic** (confidence 0.85) — Re-opened every evidence anchor (script: 0 of 21 ranges out of bounds) and re-ran cart.js and totals.js in node: remove-one leaves lineTotal 2547 at qty 2; coffee stock 8 added twice gives qty 16; qty 0 creates a 0-qty line and removeOne drives it to -1; ' save10 ' yields no discount. All four reproduce, so none is deleted. Checked the arithmetic in the shipping and tax examples by hand (5500 -> 4950; 2000+599+160 = 2759; 1199*8% = 95.92). The note-level findings on catalog, format, inventory, api and the icon are healthy grades, not invented defects. The storage finding is reasoned from control flow, not run in a browser, and says so. DONE, nothing to delete.
- **builder** (confidence 0.75) — Each must finding names file:line, a trigger and a concrete change (totals.js:18 call shippingFor(discounted, code); lookupCode normalised with trim/toUpperCase/Object.hasOwn; replace the div with a submit button; add error text plus aria-describedby; replace *:focus with :focus-visible). Recommendations are specific enough to apply without another meeting and the effort estimates (xs for one-liners, s for the error and in-flight UI work) are honest. No prose edits needed. DONE.
- **dreamer** (confidence 0.70) — Read as a set: the pricing code has independent spec deviations on single lines in cart.js and totals.js, and the UI violates each of the four SPEC 8 sentences (label, error text, keyboard, focus). That reads as a checkout built for the happy path and never driven with a keyboard or with a discounted subtotal near $50, not as unrelated slips. Looked for missed ground: there is no add-to-cart UI, so 'however items were added' only means saved lines; saved lines silently skipped at checkout.js:13-15 is deliberate and commented. Found nothing I would defend as a separate finding. No adds.
- **empath** (confidence 0.80) — Ranked by reach x stakes x recoverability. Every shopper sees the totals, so wrong shipping (undercharge of $5.99 near the threshold) and wrong tax (207c vs 160c on a $20 basket) are high reach and money-bearing. The div button blocks every keyboard and screen-reader user from ordering, total exclusion, so it stays must. The tax-rounding finding (floor vs half-up) differs by at most one cent per order, low stakes and recoverable, so I lower it from must to should although it does breach SPEC 5; the shipping-in-tax-base finding carries the large error. Remaining shoulds (focus loss after removal, double submit, empty basket, code feedback, corrupt storage) are real but recoverable.

Resolution: 1 change (plus 21 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.90) — Re-ran the code rather than rereading prose: olive-oil x2 + honey x3 with SAVE10 gives raw 5447, discounted 4902, shipping 0, but SPEC 4 needs $5.99 because 4902 < 5000 (f-0005 holds). Coffee x1 with FREESHIP gives tax 95 where half-up of 1199*8% is 96 (f-0007 holds). Grepped ui/ for aria-*, :focus-visible and any error text element: none exist, so f-0008..f-0011 hold exactly as written. No duplicates: f-0006 (tax base) and f-0007 (rounding) fix different expressions of one line and give different numbers. DONE, nothing to delete.
- **builder** (confidence 0.80) — Re-read each recommendation against the line it cites. totals.js:18 and :19, cart.js:13, :17-24, :34 and discount.js:9 are all single-expression changes the recommendation names exactly; checkout.html:33 and :38 and styles.css:44-46 likewise. Effort labels (xs for those, s for error messaging and the in-flight state) match the amount of code touched. Nothing is vague enough to need an edit. DONE.
- **dreamer** (confidence 0.75) — Looked again for ground that none of the 21 findings touches: dimensions never used so far are boundary-conditions for the UI (an order with a very long name is only trimmed, no length limit, but nothing in SPEC bounds it so I will not claim it), and maintainability (the stored lineTotal duplicates a value derivable from qty and price, which is the root of f-0001 and already named in its recommendation). The through-line holds: spec rules were implemented one clause at a time but never exercised as combinations (discount + shipping, shipping + tax, remove + total) and the form was never operated by keyboard. No new finding I would defend. DONE.
- **empath** (confidence 0.85) — Re-checked ranking. Reach x stakes x recoverability still puts f-0008 (cannot place an order by keyboard), f-0005/f-0006 (wrong amounts charged) and f-0001 (displayed totals ignore removals) on top; f-0007 stays should after last pass's downgrade (one cent). f-0017 stays a note at 0.6 confidence because the server contract is not in this folder, and it is not a must so it does not count against confidenceFloor. Confidence on every must is 0.9 or above and reproduced in node or by grep. DONE.

Resolution: no deltas.

### Pass 3

- **skeptic** (confidence 0.90) — Mechanical check on checkout.html: 3 inputs, 2 label elements, no button element, no aria-* other than aria-labelledby on the summary section, and one role=status. That matches f-0008, f-0009 and f-0010 exactly (div control, unlabeled email, no error text). The novalidate attribute plus no custom message confirms the browser will not supply the missing error text either. Re-read f-0013 (double submit): the click listener is on a div that is never disabled, so a second click does start a second sendOrder; claim stands. No finding is unsupported or duplicated. DONE.
- **builder** (confidence 0.80) — Checked the recommended fixes for side effects: switching the div to a submit button needs the handler moved to the form's submit event (stated in f-0008), which also fixes Enter-to-submit; removing *:focus (f-0011) restores the default ring so nothing else in styles.css depends on it; normalising codes in lookupCode (f-0004) also fixes waivesShipping because both call it. The fixes do not conflict with each other, and none removes an existing capability. No edits needed. DONE.
- **dreamer** (confidence 0.75) — Last look for gaps. Email validation only checks for '@' (checkout.js:60), weaker than type=email but SPEC 8 only asks that errors be explained, so it is not a requirement breach and I do not add it. No server-side recomputation is visible, but the server is outside this folder. I found no state, spec clause or file that the findings omit: SPEC 1-7 each map to cart.js, discount.js or totals.js findings and SPEC 8 to four UI findings. The through-line is unchanged from pass 2: clauses implemented one at a time, never as combinations, and the page never driven by keyboard. DONE.
- **empath** (confidence 0.85) — Ranking unchanged after re-reading. Someone using only a keyboard or screen reader cannot order (f-0008), cannot identify the email field (f-0009), cannot see focus (f-0011) or errors (f-0010): complete exclusion, so those stay must. Money errors f-0001, f-0003, f-0004, f-0005, f-0006 stay must for reach and stakes; f-0007 (one cent) stays should. Shoulds f-0012 to f-0016 are real friction but recoverable. All must findings are 0.9 or more confidence, so nothing here is a guess. DONE.

Resolution: no deltas.

## Ledger

22 deltas across 3 passes: 21 add, 1 change.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 21 add, 1 change | empath |
| 2 | no deltas | — |
| 3 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
