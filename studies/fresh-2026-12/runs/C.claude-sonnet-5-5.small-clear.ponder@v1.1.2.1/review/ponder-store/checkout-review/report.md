# Ponder — pantry checkout vs SPEC.md

`checkout-review` · lens **checkout** · status **converged** · 3 passes of a 6-pass budget · generated 2026-12-11T19:39:00.215Z

| | |
|---|---|
| Subject | pantry checkout vs SPEC.md |
| Lens | checkout — unit = file, 12 dimensions |
| Project | `$WS` |
| Passes | 3 run · min 2 · max 6 |
| Coverage | 1.00 — 12 of 12 files graded |
| Findings | 27 total · 27 open · 0 resolved · 0 deferred · 0 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.00 | 0.07 | 0.00 | 0.03 | 0 | 0.00 | 4 | continue (default) | continue |
| 3 | 1.00 | 0.00 | 0.07 | 0.00 | 0.02 | 0 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

None. Every decision followed the engine's advice.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.30 | — | — | Pass 1 will find the SPEC breaks in cart, totals and discount plus the form accessibility gaps, and will under-grade error and empty paths. |
| 2 | 0.10 | 0.07 | 0.03 | Pass 2 will confirm the SPEC breaks, retract nothing, and only tighten prose and one low-value severity. |
| 3 | 0.05 | 0.07 | 0.02 | Pass 3 re-computes every quoted number; I expect at most a prose fix to one done-check. |

## Coverage

12 files enumerated, 12 graded.

## Findings

### Cart lines, add and remove `file.src.cart`
`src/cart.js`

- **f-0003** · must · score 1 · confidence 0.98 · effort xs · correctness — Remove one lowers qty but leaves lineTotal stale, so prices do not follow
  removeOne does line.qty -= 1 and never recomputes line.lineTotal. subtotal() sums lineTotal, so every total is wrong after a removal. Verified: 3 oats at 399 give lineTotal 1197; after removeOne qty is 2 but lineTotal and subtotal are still 1197 where 798 is right, and the page shows 'Rolled oats × 2 — $11.97' where it should show $7.98. Breaks SPEC 7. lineTotal is derived state stored beside its inputs, which is what lets it drift.
  Evidence: `src/cart.js:31-37`, `src/cart.js:24`, `src/cart.js:39-41`, `SPEC.md:7`
  Do: After decrementing, set line.lineTotal = line.qty * cart.catalog[line.sku].priceCents, or drop the stored lineTotal and compute it in subtotal() and in the UI. Done when removing one of 3 oats shows $7.98.
  _Revised: p3 edit detail_

- **f-0001** · must · score 1 · confidence 0.97 · effort xs · correctness — Stock and 99 cap are checked against the added quantity, not the line total
  addItem calls checkStock(product, qty) with only the quantity being added, then does line.qty += qty. A second add to an existing line is never compared with stock or with the 99 limit. Run against the real code: honey (stock 12) added 10 then 10 gives qty 20; oats (stock 40) added 40 then 40 gives qty 80. With stock 99+ the line can pass 99 the same way. Breaks SPEC 6 (never more than stock, however the items were added) and SPEC 1 (1 to 99). The restore path in checkout.js:10-16 also goes through addItem, so it inherits the same hole.
  Evidence: `src/cart.js:20-24`, `src/inventory.js:4-8`, `SPEC.md:6`
  Do: In addItem compute const next = (line ? line.qty : 0) + qty, throw RangeError if next > 99, call checkStock(product, next), then assign line.qty = next. Done when adding 10 honey twice throws 'Only 12 of Wildflower honey left'.

- **f-0002** · should · score 2 · confidence 0.95 · effort xs · boundary-conditions — Quantity 0 is accepted and creates a zero-quantity line
  isValidQuantity uses qty >= 0, but SPEC 1 says 1 to 99. addItem(cart, 'lentils-500', 0) succeeds and pushes {qty:0, lineTotal:0}. In the page that renders as 'Red lentils × 0 — $0.00' with a Remove button, and the line is posted in the order. A saved cart with qty 0 is restored the same way.
  Evidence: `src/cart.js:12-14`, `src/cart.js:17`, `SPEC.md:1`
  Do: Change the lower bound to qty >= 1 in isValidQuantity. Done when addItem(cart, sku, 0) throws RangeError and no zero-quantity line can exist.

### Discount code lookup and rules `file.src.discount`
`src/discount.js`

- **f-0004** · must · score 1 · confidence 0.97 · effort xs · correctness — Discount codes are matched exactly; case and surrounding spaces break them
  lookupCode returns CODES[input] with no trim and no case folding. Verified on a 5500 cent cart: 'SAVE10' gives discounted 4950, but 'save10' and ' SAVE10 ' give 5500; 'freeship' does not waive shipping. SPEC 3 says codes match case-insensitively, ignoring spaces before and after. The UI passes form.elements.code.value straight through and posts it untrimmed in the order (checkout.js:70). The plain-object lookup also resolves inherited keys: lookupCode('constructor') returns Object, which is truthy.
  Evidence: `src/discount.js:7-10`, `ui/checkout.js:40`, `ui/checkout.js:70`, `SPEC.md:3`
  Do: Normalise once: const key = String(input ?? '').trim().toUpperCase(); return Object.hasOwn(CODES, key) ? CODES[key] : null. Send the normalised code in the order payload. Done when ' save10 ' and 'FreeShip' both apply.

### Shipping, tax and order totals `file.src.totals`
`src/totals.js`

- **f-0005** · must · score 1 · confidence 0.97 · effort xs · correctness — Free-shipping threshold uses the undiscounted subtotal
  orderTotals calls shippingFor(raw, code) with the pre-discount subtotal. SPEC 4 says shipping is free when the discounted subtotal is $50.00 or more. Verified: a 5500 cent cart with SAVE10 has discounted 4950 but shipping 0; it should be 599. Any cart between 5000 and 5555 cents with SAVE10 is affected, so the customer is undercharged.
  Evidence: `src/totals.js:18`, `src/totals.js:9-12`, `SPEC.md:4`
  Do: Call shippingFor(discounted, code). Done when 5555 with SAVE10 returns 599, 5556 with SAVE10 returns 0, and 5000 with no code returns 0.
  _Revised: p3 edit recommendation_

- **f-0006** · must · score 1 · confidence 0.97 · effort xs · correctness — Tax is charged on shipping as well as on the discounted subtotal
  tax = floor((discounted + shipping) * 0.08). SPEC 5 says 8% of the discounted subtotal and that shipping is not taxed. Verified: a 1073 cent cart with 599 shipping gets tax 133 (8% of 1672); the spec value is 86 (8% of 1073). Every order under the free-shipping threshold is over-taxed by about 48 cents.
  Evidence: `src/totals.js:19`, `SPEC.md:5`
  Do: Compute tax from discounted only. Done when the 1073 cent cart returns tax 86.

- **f-0007** · must · score 2 · confidence 0.90 · effort xs · correctness — Tax is rounded down with Math.floor and computed with a float rate
  SPEC 5 says rounded half-up to the cent. Math.floor truncates, so any fractional cent of 0.5 or more is lost: 1073 cents at 8% is 85.84 and floor gives 85 where half-up gives 86. TAX_RATE = 0.08 is a binary float, and SPEC 2 says never to add dollar floats; integer arithmetic removes the risk. This is separate from the tax-base bug on the same line.
  Evidence: `src/totals.js:7`, `src/totals.js:19`, `SPEC.md:2`, `SPEC.md:5`
  Do: Use integer maths: tax = Math.floor((discounted * 8 + 50) / 100), or Math.round(discounted * 8 / 100). Done when 1073 gives 86 and 1250 gives 100.

### Checkout page markup `file.ui.checkout-html`
`ui/checkout.html`

- **f-0009** · must · score 1 · confidence 0.97 · effort xs · accessibility — Place order is a div, so it cannot be reached or used from the keyboard
  The only way to submit is <div class="place-order"> with a click listener added in checkout.js:80. It has no tabindex, no role and no key handler, so Tab skips it and Enter or Space do nothing. The form has no submit button and three fields, so Enter inside a field does not submit either. SPEC 8 says everything works with the keyboard alone. Screen readers announce plain text, not a button.
  Evidence: `ui/checkout.html:38`, `ui/checkout.js:80`, `ui/styles.css:52-60`, `SPEC.md:8`
  Do: Replace the div with <button type="submit">Place order</button>, listen for the form's submit event with preventDefault, and drop the click listener. Done when Tab reaches the button and Enter in any field places the order.

- **f-0010** · must · score 1 · confidence 0.97 · effort xs · accessibility — Email field has no label; only a placeholder
  Name and Discount code have <label for>, but the email input has only placeholder="Email address". SPEC 8 requires every field to have a visible label. The placeholder disappears on typing, so the user cannot check what the field is, and it is not a reliable accessible name.
  Evidence: `ui/checkout.html:33`, `ui/checkout.html:30`, `ui/checkout.html:35`, `SPEC.md:8`
  Do: Add <label for="email">Email address</label> before the input, and keep or drop the placeholder. Done when all three inputs have a visible label with a matching for.

- **f-0027** · could · score 2 · confidence 0.50 · effort xs · error-states — No fallback when checkout.js fails to run: totals are blank and the form looks usable
  All content comes from the module script. The summary list and every dd are empty in the markup, there is no noscript text and no visible message if the script throws (see the malformed-storage crash) or cannot load. The user sees an empty summary and a form with a dead Place order control and no explanation.
  Evidence: `ui/checkout.html:19-25`, `ui/checkout.html:42`, `ui/checkout.js:10-16`
  Do: Add <noscript> text saying the basket needs JavaScript, and wrap the boot code in try/catch that writes 'We couldn't load your basket. Reload to try again.' into the status region.

### Checkout page behaviour `file.ui.checkout-js`
`ui/checkout.js`

- **f-0011** · must · score 1 · confidence 0.97 · effort s · error-states — Validation errors are a red border only: no text, no association, not announced
  showError only adds the class 'invalid', which styles.css turns into a different border colour. There is no message next to the field, no aria-invalid, no aria-describedby, no move of focus, and the role=status paragraph is not used for validation. A blank form submit shows two slightly red borders and nothing else; colour-blind users and screen reader users get no signal at all. The class is removed only at the start of the next submit (checkout.js:51-56), so a field the user has already fixed stays red. SPEC 8 requires errors explained in text next to the field and announced.
  Evidence: `ui/checkout.js:47-49`, `ui/checkout.js:58-65`, `ui/styles.css:40-42`, `ui/checkout.html:39`, `SPEC.md:8`
  Do: For each failing field add a <p id="<field>-error"> with a specific message ('Enter your full name', 'Enter an email like <email>'), set aria-invalid="true" and aria-describedby, put the messages in a role=alert region or move focus to the first invalid field, and clear that field's error on its input event as well as in clearErrors. Done when a screen reader reads the error on submit and the message disappears once the field is corrected.
  _Revised: p2 edit detail, p2 edit recommendation_

- **f-0013** · should · score 1 · confidence 0.90 · effort xs · boundary-conditions — Place order is allowed with an empty basket
  submitOrder validates only name and email. With no lines, which is also what the page shows after the last item is removed or when nothing is saved, it still posts an order with lines: [] and shows 'Thanks! Your order is on its way.' The totals read $0.00 for everything and no message says the basket is empty.
  Evidence: `ui/checkout.js:55-65`, `ui/checkout.js:67-73`, `src/totals.js:15`
  Do: Return early from submitOrder when cart.lines.length === 0 and show 'Your basket is empty' in the status region. Done when no request is sent for an empty basket.

- **f-0014** · should · score 1 · confidence 0.85 · effort xs · empty-states — Empty basket shows a blank list and zero totals with no explanation
  render() replaces the list children with nothing when cart.lines is empty. There is no 'Your basket is empty' text, no hint about why, and the form below stays fully active. A user who removes the last item sees the section go blank with focus lost.
  Evidence: `ui/checkout.js:21-39`, `ui/checkout.html:19`, `ui/checkout.html:20-25`
  Do: When there are no lines render a <li> or <p> 'Your basket is empty' and disable Place order. Done when the empty basket explains itself.

- **f-0015** · should · score 2 · confidence 0.85 · effort s · accessibility — Re-rendering the list destroys the focused Remove button and drops keyboard focus
  Clicking Remove one calls render(), which does list.replaceChildren with new elements. The button that had focus is removed from the DOM, so focus falls back to the body and a keyboard user must Tab from the top of the page for every removal. Nothing announces the changed quantity or totals either, because the totals are not in a live region; only the submit message is.
  Evidence: `ui/checkout.js:23`, `ui/checkout.js:31-35`, `ui/checkout.html:20-25`
  Do: After render, restore focus to the same line's Remove button, or to the list when the line is gone, and put the totals in an aria-live="polite" container. Done when removing items by keyboard keeps focus and announces the new total.

- **f-0016** · should · score 2 · confidence 0.85 · effort s · loading-states — No in-flight state: Place order can be submitted repeatedly while the request is pending
  submitOrder awaits sendOrder with nothing disabled and no message. A user or a double click can send several identical orders. There is no 'Placing order...' feedback and no timeout, so a slow request looks like a dead button.
  Evidence: `ui/checkout.js:55-76`, `src/api.js:2-10`
  Do: Set a submitting flag, disable the button and set the status to 'Placing your order...' before the call, and re-enable in finally. Done when a second click during the request sends nothing.

- **f-0017** · should · score 2 · confidence 0.80 · effort s · state-and-concurrency — After a successful order the basket is neither cleared nor locked
  On success the code only sets the thank-you text. The cart stays in memory and in localStorage, the lines and totals stay on screen and the form stays live. A reload shows the same basket, and pressing Place order again sends the order again.
  Evidence: `ui/checkout.js:66-73`, `src/storage.js:4-11`
  Do: On success empty cart.lines, call saveCart, render and disable the form. Done when a reload after success shows an empty basket.

- **f-0018** · should · score 2 · confidence 0.75 · effort s · copy-tone — Discount code gives no feedback; an unrecognised or misspelt code looks the same as a valid one
  The only reaction to typing a code is a changed 'Subtotal after discount'. There is no 'SAVE10 applied: -$x', no 'Code not recognised', and the totals list has no discount line, so the user cannot tell whether the code worked. Combined with the exact-match bug in lookupCode, a lowercase code silently does nothing.
  Evidence: `ui/checkout.js:40-41`, `ui/checkout.js:79`, `ui/checkout.html:21`, `ui/checkout.html:35-36`
  Do: Show an applied or not-recognised message beside the code field (in a live region) and add a Discount row to the totals. Done when each code state has its own text.

- **f-0020** · could · score 3 · confidence 0.70 · effort xs · boundary-conditions — Email check accepts any text containing '@'
  The form uses novalidate and the script checks only value.includes('@'), so '@' and 'a@b' pass the check, no error is shown, and the order is sent with that address. SPEC 8 does not define email rules, so this is polish, not a spec break.
  Evidence: `ui/checkout.js:58-64`, `ui/checkout.html:28`, `ui/checkout.html:33`
  Do: Use field.validity or a pattern such as /^[^\s@]+@[^\s@]+\.[^\s@]+$/ and give the specific message from the error-text fix.
  _Revised: p1 edit detail_

- **f-0019** · could · score 3 · confidence 0.60 · effort s · error-handling — Saved lines that fail validation are dropped silently
  The restore loop swallows every addItem error. If stock fell or a product was removed, the basket quietly loses those lines with no message, so a returning customer pays for less than they expected. Related to but separate from the crash on malformed storage.
  Evidence: `ui/checkout.js:10-16`
  Do: Collect the skipped lines and show 'Some items in your saved basket are no longer available: ...' in the status region.

### Checkout page styles `file.ui.styles-css`
`ui/styles.css`

- **f-0012** · must · score 1 · confidence 0.95 · effort xs · accessibility — Keyboard focus is removed globally and not replaced for buttons or the submit control
  *:focus { outline: none } removes every focus ring. Only inputs get a substitute, a 1px border change from #767676 to #1a6b3c, which is a weak colour-only cue. The Remove one buttons and the Place order control have no focus indicator at all. SPEC 8 says keyboard focus is always visible. This is the same global rule that makes the other keyboard defects hard to notice.
  Evidence: `ui/styles.css:44-46`, `ui/styles.css:48-50`, `SPEC.md:8`
  Do: Delete the *:focus rule and add :focus-visible { outline: 3px solid var(--accent); outline-offset: 2px } for inputs, buttons and links. Done when every control shows a ring when reached with Tab.

- **f-0022** · note · score 3 · confidence 0.60 · effort xs · information-hierarchy — Totals have no visual hierarchy: Total looks like every other row and values are left-aligned
  The dl grid uses two auto columns with no weight, size or alignment difference, so Total is styled the same as Shipping and Tax and amounts do not line up on the decimal point. The one number a buyer checks is the least prominent.
  Evidence: `ui/styles.css:62-66`, `ui/checkout.html:20-25`
  Do: Right-align dd with font-variant-numeric: tabular-nums and make the Total row bold and larger.
  _Revised: p2 change severity_

### Saved cart in localStorage `file.src.storage`
`src/storage.js`

- **f-0008** · should · score 2 · confidence 0.85 · effort xs · error-handling — A malformed saved cart crashes the page before anything renders
  loadLines returns JSON.parse(raw) with no shape check, and checkout.js:10 iterates it outside any try. Run against the restore loop: stored 'null', '{"a":1}' and '5' throw 'lines is not iterable'; '[null]' throws on destructuring. The module throws at load, so render() never runs and the page shows no basket or totals; the bad value stays in localStorage, so it fails on every reload. Entries with a prototype key such as 'constructor' pass addItem and create a line with lineTotal NaN.
  Evidence: `src/storage.js:13-19`, `ui/checkout.js:10-16`
  Do: In loadLines return [] unless Array.isArray(parsed), and filter to objects with a string sku and an integer qty. Move the destructuring inside the existing try in checkout.js. Done when each of those payloads loads an empty basket.

### Order submission call `file.src.api`
`src/api.js`

- **f-0021** · could · score 2 · confidence 0.50 · effort xs · error-handling — A successful order can be reported as failed, and a hung request is never reported
  sendOrder returns res.json() after the ok check, so a 201 or 204 with an empty or non-JSON body throws and the UI says 'We couldn't place your order. Please try again.' even though the server accepted it, inviting a duplicate order. There is no AbortController or timeout, so a stalled connection leaves the user with no outcome. The server contract is not in the repo, so the first point depends on how /api/orders responds.
  Evidence: `src/api.js:3-9`, `ui/checkout.js:74-76`
  Do: Return res.ok without requiring a body (or parse JSON in a try that defaults to null), and pass an AbortSignal.timeout(15000) to fetch.
  _Revised: p1 change severity_

### Product catalogue `file.src.catalog`
`src/catalog.js`

- **f-0023** · note · score 4 · confidence 0.90 · effort xs · correctness — Catalogue is plain integer-cent data and matches SPEC 2
  All five prices are integer cents and stock is a whole number per product. Nothing here breaks the spec. Checked: no float prices, no duplicate skus.
  Evidence: `src/catalog.js:3-9`, `SPEC.md:2`
  Do: No change needed.

### Cents and plural display helpers `file.src.format`
`src/format.js`

- **f-0025** · note · score 4 · confidence 0.90 · effort xs · maintainability — formatCents is correct for integer cents; pluralize is unused
  formatCents handles negatives and pads cents correctly, and it is used for every price on the page. pluralize has no call sites in src/ or ui/.
  Evidence: `src/format.js:4-8`, `src/format.js:10-12`, `ui/checkout.js:27`, `ui/checkout.js:41-44`
  Do: Remove pluralize or use it for item counts.

### Stock check and restock `file.src.inventory`
`src/inventory.js`

- **f-0024** · note · score 4 · confidence 0.85 · effort xs · correctness — checkStock and restock are sound on their own; the stock bug is in the caller
  checkStock(product, qty) correctly rejects qty > stock; it fails to protect SPEC 6 only because cart.js passes the added quantity instead of the resulting line quantity. restock validates its amount. restock has no callers in the repo, so it is unused code rather than a defect.
  Evidence: `src/inventory.js:4-8`, `src/inventory.js:10-16`, `src/cart.js:20`
  Do: No change here; fix the call in addItem.

### Basket icon `file.ui.icons-basket-svg`
`ui/icons/basket.svg`

- **f-0026** · note · score 4 · confidence 0.90 · effort xs · accessibility — Basket icon is decorative and correctly hidden from assistive tech
  The page loads it with alt="" beside the visible text 'Your basket', which is the right treatment. Checked: no title, no script, valid viewBox.
  Evidence: `ui/icons/basket.svg:2`, `ui/checkout.html:12`
  Do: No change needed.

## Retracted

Nothing was retracted.

## Deliberation

### Pass 1

- **skeptic** (confidence 0.85) — Re-ran every pricing claim against the real modules rather than trusting my reading: removeOne leaves lineTotal 1197 at qty 2; SAVE10 on 5500 gives shipping 0; 1073 cents gets tax 133 not 86; 'save10' and ' SAVE10 ' fall through; qty 0 is accepted; honey 20 > stock 12 and oats 80 > 40. The restore loop really throws on null, object, number and [null]. So the six SPEC breaks and the crash hold. Weak spots: the email-includes('@') finding says the server then rejects the order, which I cannot see in this repo, so that sentence is unsupported and must be cut. The api.js finding rests on an unseen server contract (empty 201 body), so its severity should not be should at confidence 0.5. Tax base and tax rounding sit on one line but quote different SPEC 5 clauses and have different fixes and different test values, so I keep both rather than merging. Empty-basket submit and empty-basket blank state are different harms (a posted order vs an unexplained screen), kept apart. No finding is an echo; no delete needed.
- **builder** (confidence 0.80) — Each finding names file, line, the change and a done-check, except two. The email finding's detail asserts server behaviour that nothing in the repo shows; rewrite it to what the code does (accepts '@' and 'a@b') and what the user sees (no error, order sent). The totals recommendation for tax rounding should give the integer form and a worked value (1073 -> 86) so it is checkable; it already does. Effort estimates are mostly xs, which is honest for one-line fixes, but the validation-error fix (text, aria-invalid, aria-describedby, live region) and the focus restore are s. No xl findings to split.
- **dreamer** (confidence 0.65) — Read as a set, the SPEC breaks cluster in two places: derived values stored or recomputed from the wrong input (lineTotal, shipping threshold, tax base all use a stale or different number than the one SPEC names) and the form, where SPEC 8 is broken on four of its five clauses (label, text errors, announcement, keyboard, focus). One thing no single-file read shows: if checkout.js throws at load, which the storage crash does, the page is an inert form with blank totals and no message, and the same is true if the module cannot load. There is no fallback state for a failed boot. That is a new, low-severity finding on the markup.
- **empath** (confidence 0.80) — Ranking by reach x stakes x recoverability. Tax over-charge hits every order under $50 (most grocery baskets) by up to ~48 cents, so it outranks the shipping-threshold bug, which needs SAVE10 and a basket between 50.00 and 55.55. Keep both must. The keyboard-only div button blocks every keyboard and screen reader customer from paying at all: reach is all of them, stakes high, no recovery, so it stays score 1 must. The storage crash has tiny reach but total stakes and no self-recovery; should is right. The api.js finding rests on an unseen contract: lower to could and keep confidence 0.5 rather than call it should. Email '@' check is polish next to the spec breaks and should stay could.

Resolution: 1 add, 1 edit, 1 change (plus 26 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.85) — Re-opened the code behind every must: cart.js:20-24 and 34, totals.js:18-19, discount.js:9, checkout.html:33 and 38, checkout.js:47-49, styles.css:44-46. All line numbers and behaviours hold; the numbers were produced by running the modules, not by reading. Walked SPEC 1-8 clause by clause against the set: 1 -> f-0001/f-0002, 2 -> f-0007, 3 -> f-0004, 4 -> f-0005, 5 -> f-0006/f-0007, 6 -> f-0001, 7 -> f-0003, 8 -> f-0009 to f-0012. No clause is unowned and no two findings describe the same defect. One thing fails the lens test: the Total-row hierarchy finding (f-0022) is a taste claim with no named user harm and does not belong at could next to real defects. That is a re-grade, not a delete, so I hand it to Empath. Nothing to retract.
- **builder** (confidence 0.80) — Checked each recommendation names where, what and a done-check. One gap: the validation-error finding (f-0011) never says when the invalid state clears. clearErrors runs only at the start of submitOrder (checkout.js:56), so a field stays red after the user fixes it until they press submit again; the fix has to clear on input. Add that to detail and recommendation. Everything else is specific enough to implement without another meeting.
- **dreamer** (confidence 0.70) — Looked for ground the file-by-file pass cannot see, and re-read the unit list for absent units. The SPEC-to-file map above has no hole, so there is no gap.spec unit to add. Two cross-file patterns are already captured: derived values computed from the wrong input (f-0003, f-0005, f-0006) and a form whose SPEC 8 clauses fail together (f-0009 to f-0012). Candidate new findings (touch-target size of the Remove buttons, repeat announcement of an identical status message) rest on behaviour I cannot confirm from the code, so they would be hypotheses below 0.5 and are not worth adding. No add this pass.
- **empath** (confidence 0.80) — Re-ranked by reach x stakes x recoverability. Total-row styling: reach is every order, but stakes are nil and nothing is lost if the row is plain; drop it from could to note. Everything else keeps its rank: the tax findings reach nearly every order, the keyboard-only submit blocks every keyboard and screen reader customer from paying, the storage crash is rare but unrecoverable without clearing site data. The api.js finding stays at could after last pass's re-rank.

Resolution: 1 edit, 1 change.

### Pass 3

- **skeptic** (confidence 0.90) — Recomputed every quoted figure in a scratch script. Held: tax on 1073 is 86, on 1250 is 100, two oats cost 798, SAVE10 shipping on 5000, 5500 and 5555 is 599, affected range is 5000 to 5555. Two of my own lines failed. The f-0005 done-check says 5555 with SAVE10 returns 0, but it discounts to 4999 so it returns 599; the boundary is 5556. The f-0003 text compares total 1939 with a 1397 that ignores tax. Both are edits and nothing is retracted.
- **builder** (confidence 0.85) — Rewrite the f-0005 done-check as: 5555 with SAVE10 gives 599, 5556 with SAVE10 gives 0, 5000 with no code gives 0. Rewrite the f-0003 detail to quote only verified numbers: qty 2, lineTotal and subtotal 1197 where 798 is right, and page text $11.97 where $7.98 is right.
- **dreamer** (confidence 0.70) — Re-mapped SPEC 1 to 8 onto the findings: 1 is f-0001 and f-0002, 2 is f-0007, 3 is f-0004, 4 is f-0005, 5 is f-0006 and f-0007, 6 is f-0001, 7 is f-0003, 8 is f-0009 to f-0012. Every file has a finding and no clause is unowned. The through-line: the arithmetic and the form were written for the happy path and never run against SPEC, so each defect is a one-line fix. No new finding; the touch-target and repeat-announcement ideas stay below 0.5 and are left out.
- **empath** (confidence 0.80) — Ranking is unchanged on recheck. Tax and keyboard submit still reach every order or every keyboard customer; the storage crash is rare but unrecoverable; api.js stays could. The only change that matters to a reader is the corrected done-check, because an implementer who tested 5555 would think a correct fix was still broken.

Resolution: 2 edit.

## Ledger

33 deltas across 3 passes: 27 add, 4 edit, 2 change.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 27 add, 1 edit, 1 change | builder, dreamer, empath |
| 2 | 1 edit, 1 change | builder, empath |
| 3 | 2 edit | builder |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
