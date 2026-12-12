# Ponder — the checkout code against SPEC.md

`checkout-review` · lens **code** · status **converged** · 4 passes of a 4-pass budget · generated 2026-12-11T19:37:41.347Z

| | |
|---|---|
| Subject | the checkout code against SPEC.md |
| Lens | code — unit = file, 6 dimensions |
| Project | `$WS` |
| Passes | 4 run · min 2 · max 4 |
| Coverage | 1.00 — 12 of 12 files graded |
| Findings | 24 total · 24 open · 0 resolved · 0 deferred · 0 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.00 | 0.17 | 0.00 | 0.03 | 0 | 0.00 | 4 | continue (default) | continue |
| 3 | 1.00 | 0.00 | 0.00 | 0.00 | 0.02 | 1 | 0.00 | 4 | continue (default) | continue |
| 4 | 1.00 | 0.00 | 0.00 | 0.00 | 0.00 | 2 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

None. Every decision followed the engine's advice.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.30 | — | — | Pass 1 will catch the arithmetic/spec bugs in cart, totals and discount but under-weight the keyboard and screen-reader defects in the checkout UI. |
| 2 | 0.20 | 0.17 | 0.03 | Pass 2 will mostly confirm; expect a few Builder prose edits and Empath confidence raises after reproducing the loader crash, and no new units. |
| 3 | 0.02 | 0.00 | 0.02 | Pass 3 re-checks anchors and each SPEC item once more and should be quiet, no adds and no edits. |
| 4 | 0.00 | 0.00 | 0.00 | Pass 4 checks orderTotals against a SPEC-derived reference over 60000 cases and should only reproduce the filed shipping, tax-base and tax-rounding defects. |

## Coverage

12 files enumerated, 12 graded.

## Findings

### Cart lines: add, remove one, subtotal `src.cart`
`src/cart.js`

- **f-0001** · must · score 1 · confidence 0.97 · effort xs · correctness — removeOne lowers qty but leaves lineTotal stale, so prices and totals do not follow (SPEC 7)
  removeOne decrements line.qty but never recomputes line.lineTotal. subtotal() sums lineTotal, and the UI prints formatCents(line.lineTotal). Reproduced: addItem honey-340 x2, removeOne -> line {qty:1, lineTotal:1698}, subtotal 1698 (expected 849). The customer clicks 'Remove one' and sees the quantity drop while the price, subtotal, shipping, tax and total do not change.
  Evidence: `src/cart.js:31-37`, `src/cart.js:39-41`, `ui/checkout.js:27`
  Do: In removeOne, recompute line.lineTotal = line.qty * cart.catalog[sku].priceCents after the decrement (or derive lineTotal from qty inside subtotal() and the UI instead of caching it). Done: addItem x2 then removeOne gives lineTotal 849 and subtotal 849.

- **f-0002** · must · score 1 · confidence 0.97 · effort xs · state-and-concurrency — addItem checks stock and the 99 cap against the increment, not the resulting line quantity (SPEC 1, 6)
  addItem calls checkStock(product, qty) with only the quantity being added, then does line.qty += qty. A second add is never compared with what the line already holds. Reproduced: coffee-250 (stock 8) add 5 then add 5 -> line qty 10; oats-1kg (stock 40) add 40 twice -> qty 80; lentils-500 (stock 30) add 30 twice -> qty 60. SPEC 6 says a line never holds more than stock 'however the items were added', and SPEC 1 caps a line at 99; neither bound is enforced on the combined quantity. isValidQuantity only validates the argument, never the sum.
  Evidence: `src/cart.js:16-29`, `src/cart.js:20`, `src/cart.js:23`, `src/inventory.js:4-8`
  Do: Compute const next = (line ? line.qty : 0) + qty; reject if next > 99 and call checkStock(product, next) before mutating. Done: adding 5 then 5 of coffee-250 throws 'Only 8 of Ground coffee left' and the line stays at 5.

- **f-0003** · must · score 2 · confidence 0.93 · effort xs · boundary-conditions — isValidQuantity accepts 0, so a zero-quantity line can be created and then goes negative (SPEC 1)
  isValidQuantity uses qty >= 0 but SPEC 1 requires 1 to 99. addItem(cart,'honey-340',0) pushes {qty:0, lineTotal:0}. The UI reaches this path because checkout.js feeds saved storage lines straight into addItem. removeOne then drops that line to qty -1 and, since it only removes the line when qty === 0, it stays in the cart as a negative line. Reproduced both steps.
  Evidence: `src/cart.js:12-14`, `src/cart.js:26`, `src/cart.js:34-35`, `ui/checkout.js:10-12`
  Do: Change the lower bound to qty >= 1 and make removeOne delete the line when qty <= 0. Done: addItem(...,0) throws RangeError and no line with qty < 1 can exist.

- **f-0004** · could · score 3 · confidence 0.70 · effort xs · boundary-conditions — SKU lookup is not an own-property check, so 'constructor' or '__proto__' yields a NaN line
  cart.catalog[sku] resolves inherited keys. addItem(cart,'constructor',1) passes the null check, checkStock compares against undefined stock and does not throw, and the line is stored with a NaN lineTotal (it serialises as null in the check run). The only reachable source in the UI is a hand-edited or corrupted pantry.cart.v1 value, so this is a robustness gap, not a user-facing bug today.
  Evidence: `src/cart.js:18-19`, `src/storage.js:13-20`
  Do: Use Object.hasOwn(cart.catalog, sku) in addItem (and treat a missing price as unknown product). Done: addItem(cart,'constructor',1) throws 'Unknown product'.

### Discount code lookup and application `src.discount`
`src/discount.js`

- **f-0009** · must · score 1 · confidence 0.97 · effort xs · correctness — Codes are matched exactly; case and surrounding spaces are not ignored (SPEC 3)
  lookupCode does CODES[input] with the raw string. Reproduced: lookupCode('save10') and lookupCode(' SAVE10 ') both return null, so the discount and the FREESHIP waiver silently do nothing. SPEC 3 requires case-insensitive matching ignoring spaces before and after. The UI passes form.elements.code.value untouched into orderTotals, so a customer typing 'save10' sees no discount and no message.
  Evidence: `src/discount.js:7-10`, `ui/checkout.js:40`, `ui/checkout.js:70`
  Do: Normalise inside lookupCode: const key = input?.trim().toUpperCase(); return Object.hasOwn(CODES, key) ? CODES[key] : null. Done: ' save10 ' and 'FreeShip' resolve to their rules.

### Shipping, tax and order totals `src.totals`
`src/totals.js`

- **f-0006** · must · score 1 · confidence 0.97 · effort xs · correctness — Free-shipping threshold is tested against the undiscounted subtotal (SPEC 4)
  orderTotals passes raw to shippingFor, but SPEC 4 says shipping is free when the discounted subtotal is $50.00 or more. Reproduced: honey x1 + olive oil x3 = 5199 cents, SAVE10 -> discounted 4679, yet shipping is 0 (should be 599). Any SAVE10 order whose raw subtotal is 5000 to 5555 cents wrongly ships free.
  Evidence: `src/totals.js:18`, `src/totals.js:9-12`
  Do: Call shippingFor(discounted, code). Done: the 5199-cent SAVE10 case returns shipping 599; a 5000-cent undiscounted cart still ships free.

- **f-0007** · must · score 1 · confidence 0.97 · effort xs · correctness — Tax base includes shipping (SPEC 5 says shipping is not taxed)
  tax = (discounted + shipping) * 0.08. SPEC 5 taxes the discounted subtotal only. Reproduced: oats x1 (399 cents, no code) gives shipping 599 and tax 79; correct tax on 399 is 32. Every order that pays shipping is over-taxed by 8% of 5.99, about 48 cents.
  Evidence: `src/totals.js:19`
  Do: Compute tax from discounted alone and keep total = discounted + shipping + tax. Done: the 399-cent cart reports tax 32 and total 1030.

- **f-0008** · must · score 2 · confidence 0.90 · effort xs · correctness — Tax is floored, not rounded half-up to the cent (SPEC 5)
  Math.floor drops the fraction instead of rounding half-up. For a 399-cent discounted subtotal with FREESHIP, 8% is 31.92 cents, which rounds to 32; Math.floor yields 31. Floating-point error is not the cause: Math.floor(d*0.08) equals Math.floor(d*8/100) for every d from 0 to 200000 cents, so the defect is the choice of Math.floor itself. Reported separately from the tax base because it is a different line of logic and fails on its own inputs.
  Evidence: `src/totals.js:19`, `src/totals.js:7`
  Do: Use Math.round(discounted * 8 / 100) (integer arithmetic before the single rounding step). Done: discounted 399 gives tax 32, discounted 1250 gives tax 100.

### Checkout page markup `ui.checkout-html`
`ui/checkout.html`

- **f-0014** · must · score 1 · confidence 0.97 · effort xs · correctness — Email field has no visible label, only a placeholder (SPEC 8)
  name and code have a <label for>, but #email has only placeholder="Email address" and no label element or aria-label. SPEC 8: every field has a visible label. The placeholder disappears on typing, leaving the field unlabeled, and it is not a reliable accessible name.
  Evidence: `ui/checkout.html:30-31`, `ui/checkout.html:33`, `ui/checkout.html:35-36`
  Do: Add <label for="email">Email address</label> before the input, matching the other two fields. Done: all three inputs have a visible label that stays after typing.

- **f-0015** · must · score 1 · confidence 0.97 · effort xs · correctness — 'Place order' is a <div>: not focusable, no role, no keyboard activation (SPEC 8)
  The submit control is <div class="place-order"> with a click listener in checkout.js. A div is not in the tab order, has no button role and does not respond to Enter or Space, and the form has no submit button, so pressing Enter in a text field does not submit either (the form has several text inputs and no submit button, so implicit submission is off). A keyboard-only or screen-reader user cannot place an order at all. SPEC 8 requires everything to work with the keyboard alone.
  Evidence: `ui/checkout.html:38`, `ui/checkout.js:80`, `ui/styles.css:52-60`
  Do: Replace the div with <button type="submit" class="place-order">, handle the form's submit event (preventDefault then submitOrder) instead of a click on the div. Done: Tab reaches the button and Enter/Space or Enter in a field submits.

### Checkout page behaviour: render, validate, submit `ui.checkout-js`
`ui/checkout.js`

- **f-0016** · must · score 1 · confidence 0.97 · effort s · error-handling — Validation errors are shown only as a red border: no text, no association, no announcement, no focus move (SPEC 8)
  showError only adds the class 'invalid', which styles.css turns into a border-color change. There is no error text next to the field, no aria-invalid, no aria-describedby, no live announcement and focus stays on the Place order control. Screen-reader users get no signal that name or email failed, and sighted users distinguish the state by colour alone (1px border). SPEC 8 requires errors explained in text next to the field and announced to screen reader users. The email rule is also only value.includes('@').
  Evidence: `ui/checkout.js:47-53`, `ui/checkout.js:58-65`, `ui/styles.css:40-42`, `ui/checkout.html:28-36`
  Do: Per field add <p id="name-error"> / <p id="email-error"> next to the input; on failure set its text ('Enter your full name', 'Enter an email address like <email>'), set aria-invalid="true" and aria-describedby on the input, and focus the first invalid field (or put the summary in a role=alert region). Clear all of it in clearErrors. Done: submitting empty shows text beside both fields and a screen reader reads the message.

- **f-0017** · should · score 2 · confidence 0.85 · effort xs · state-and-concurrency — No guard against double submission and no in-progress feedback
  submitOrder has no in-flight flag and nothing is disabled or announced while sendOrder runs. A double click, or clicking again on a slow network, sends the same order twice. The status region is empty until the request settles.
  Evidence: `ui/checkout.js:55-77`, `ui/checkout.js:80`
  Do: Set a submitting flag (and disabled on the button) for the duration of sendOrder, set status to 'Placing your order...', and re-enable in finally. Done: a second click while pending sends no request.

- **f-0018** · should · score 2 · confidence 0.85 · effort s · state-and-concurrency — After a successful order the cart, form and Place order control are left live
  On success only the status text changes. cart.lines is not emptied, saveCart is not called so pantry.cart.v1 keeps the lines (they reappear on reload), the summary still lists the items and the order can be submitted again with one more click.
  Evidence: `ui/checkout.js:66-73`
  Do: On success clear cart.lines, call saveCart(cart), render(), and disable or hide the submit control. Done: after success reload shows an empty basket and no second order can be sent.

- **f-0019** · should · score 2 · confidence 0.85 · effort s · boundary-conditions — Empty basket has no empty state and the order can still be placed
  With zero lines (every item removed, or nothing saved) render() shows a blank <ul> and $0.00 totals with no message, and submitOrder never checks cart.lines, so it posts an order with lines: []. This page has no empty-basket message and no link or control back to shopping, so after the last Remove one the customer sees a blank summary above a live Place order control.
  Evidence: `ui/checkout.js:21-45`, `ui/checkout.js:55-72`
  Do: When cart.lines is empty show 'Your basket is empty' with a link back to the shop and disable Place order (or return early in submitOrder with a status message). Done: with no lines the summary shows that message and no request to /api/orders can be sent.
  _Revised: p2 edit detail, p2 edit recommendation_

- **f-0020** · should · score 2 · confidence 0.80 · effort s · state-and-concurrency — Removing an item destroys the focused button, so keyboard focus is lost and nothing announces the change (SPEC 8)
  The Remove one handler calls render(), which does list.replaceChildren(...) and rebuilds every button, including the one that was just activated. Focus falls back to the document body, so a keyboard user must tab from the top again after every click. Quantity, line price and totals change silently: the totals <dl> has no live region.
  Evidence: `ui/checkout.js:23-39`, `ui/checkout.js:31-35`, `ui/checkout.html:19-25`
  Do: After render(), move focus to the next 'Remove one' button (or the list heading if none remain) and put aria-live="polite" on the totals or announce 'Removed one X, N left' via the status region. Done: Tab-and-Enter can remove several items without re-tabbing.

- **f-0021** · should · score 2 · confidence 0.70 · effort s · error-handling — Discount code gives no accepted or rejected feedback
  render reads the code, orderTotals silently ignores anything unknown and the UI shows only 'Subtotal after discount'. There is no discount line, no 'Code applied' and no 'Code not recognised'. A typo (or the case/space issue in src/discount.js) is indistinguishable from a working code that gave no saving.
  Evidence: `ui/checkout.js:40-41`, `ui/checkout.js:79`, `ui/checkout.html:21`
  Do: Expose whether a code matched from the discount module, and show a status next to the code field ('SAVE10 applied: 10% off' or 'We don't recognise that code') in a polite live region. Done: a wrong code shows text next to the field.

- **f-0024** · could · score 2 · confidence 0.90 · effort s · error-handling — Saved cart lines that fail validation are dropped silently at load, with no notice to the customer
  On load each saved line goes through addItem inside try/catch with an empty catch. A line whose saved qty is above current stock (e.g. coffee-250 saved at 10 with stock 8), above 99, or for a product no longer in the catalogue throws and the whole line is discarded rather than clamped or reported. The customer sees a smaller basket and a lower total with no explanation. By reading the code; the catch is at checkout.js:13-15 and the throw sites are cart.js:17-20.
  Evidence: `ui/checkout.js:10-16`, `src/cart.js:16-20`, `src/inventory.js:4-8`
  Do: Collect the lines that fail, clamp qty to min(stock, 99) where the product still exists, and show a status message such as 'Wildflower honey was reduced to 12 because that is all we have in stock.' Done: a saved qty above stock loads clamped with a visible message.
  _Revised: p2 change confidence_

### Checkout page styles and focus treatment `ui.styles`
`ui/styles.css`

- **f-0022** · must · score 1 · confidence 0.95 · effort xs · correctness — Global outline:none removes keyboard focus indicators (SPEC 8)
  *:focus { outline: none } removes the focus ring from every element. The only replacement is input:focus changing a 1px border from #767676 to #1a6b3c, a subtle colour-only change, and the Remove one buttons and any future button get no focus indication at all. SPEC 8 requires keyboard focus to be always visible.
  Evidence: `ui/styles.css:44-46`, `ui/styles.css:48-50`, `ui/checkout.js:28-30`
  Do: Delete the *:focus rule and add :focus-visible { outline: 3px solid var(--accent); outline-offset: 2px } for inputs and buttons. Done: Tab through the page shows a visible ring on every control.

### localStorage cart persistence `src.storage`
`src/storage.js`

- **f-0012** · should · score 2 · confidence 0.90 · effort xs · error-handling — loadLines returns unvalidated JSON; a non-array or null entry crashes checkout.js at load
  loadLines returns JSON.parse(raw) as-is. checkout.js iterates it with for (const {sku, qty} of loadLines()) outside any try block (the try wraps only addItem). Reproduced by running that loop against stored values: '5' and '{}' throw TypeError (not iterable) and '[null]' throws TypeError (cannot destructure property 'sku'). The module throws at top level before render() or any listener is attached, so the page shows an empty summary and a dead form. The browser itself was not driven; the trigger needs corrupted or older-format storage.
  Evidence: `src/storage.js:13-20`, `ui/checkout.js:10-16`
  Do: In loadLines return [] unless Array.isArray(parsed), and filter to entries that are objects with a string sku and integer qty. Done: setting the key to '5' or '[null]' loads an empty cart and the page works.
  _Revised: p2 edit detail, p2 change confidence_

### Order submission client `src.api`
`src/api.js`

- **f-0013** · could · score 3 · confidence 0.45 · effort s · error-handling — A successful order can be reported as failed when the response body is not JSON, inviting a duplicate order
  sendOrder awaits res.json() after the res.ok check. If the server accepts the order with an empty (204) or non-JSON body, res.json() rejects, checkout.js catches it and tells the customer "We couldn't place your order" although it was placed. They retry and place it twice. Hypothesis: depends on the real /api/orders response, which is not in this repo. There is also no timeout and no idempotency key.
  Evidence: `src/api.js:8-9`, `ui/checkout.js:66-76`
  Do: Confirm the API contract. If the body can be empty, return res.ok ? await res.json().catch(() => ({})) : throw; consider an idempotency key in the order payload.

### Product catalogue data `src.catalog`
`src/catalog.js`

- **f-0011** · note · score 4 · confidence 0.90 · effort xs · correctness — Catalogue prices are integer cents with explicit stock
  All five products carry integer priceCents and integer stock, matching SPEC 2. Nothing to fix. Note that the object is mutable and shared with the cart by reference, so restock mutations are visible to carts, which is intended.
  Evidence: `src/catalog.js:3-9`
  Do: No change needed.

### Cents formatting helpers `src.format`
`src/format.js`

- **f-0010** · note · score 4 · confidence 0.90 · effort xs · correctness — formatCents is correct for integer cents; pluralize is currently unused
  formatCents splits integer cents with Math.floor and a zero-padded remainder, and handles negatives through abs and a sign prefix, so 5 -> $0.05 and 1050 -> $10.50. Nothing in ui/ or src/ imports pluralize. That is a dead export, not a defect, and is left alone.
  Evidence: `src/format.js:4-8`, `src/format.js:10-12`
  Do: No change needed.

### Stock check and restock `src.inventory`
`src/inventory.js`

- **f-0005** · note · score 4 · confidence 0.90 · effort xs · correctness — Stock helpers are correct; the defect is the caller passing an increment
  checkStock throws RangeError when the quantity it is handed exceeds product.stock, and restock validates a non-negative integer before mutating. Both behave correctly for what they are given. The SPEC 6 violation comes from cart.js passing only the added quantity (reported once under src.cart), so nothing is filed against this file beyond noting that its contract needs the resulting total.
  Evidence: `src/inventory.js:4-8`, `src/inventory.js:10-16`
  Do: No change here. Fix at src/cart.js:20 and document that checkStock expects the line's resulting quantity.

### Basket icon asset `ui.basket-icon`
`ui/icons/basket.svg`

- **f-0023** · note · score 4 · confidence 0.90 · effort xs · maintainability — Decorative icon is hidden from assistive tech and scales cleanly
  The icon is rendered through <img alt=""> next to the visible 'Your basket' text, which is the correct treatment for a decorative image. It is a single stroked path on a 24px viewBox and the img sets its own 20px size. No defect found.
  Evidence: `ui/icons/basket.svg:2`, `ui/checkout.html:12-13`
  Do: No change needed.

## Retracted

Nothing was retracted.

## Deliberation

### Pass 1

- **skeptic** (confidence 0.85) — Opened every one of the 56 evidence anchors (script: all resolve, none past end of file) and re-ran the arithmetic claims through node: stale lineTotal after removeOne, 5+5 coffee giving qty 10 on stock 8, SAVE10 5199 shipping 0, tax 79 on a 399 cart, lowercase and padded codes returning null, qty-0 line then -1 all reproduce. I checked the one claim that could be wrong, that floating point causes the tax error: it does not (floor(d*0.08) equals floor(d*8/100) over 0-200000), and the finding already says so. Two findings are hypotheses by construction (api.js non-JSON body at 0.45, storage crash read from code only at 0.75) and are labelled as such, so I am not deleting them. No duplicates: tax base and tax rounding fail on different inputs. DONE on deleting; nothing is unsupported.
- **builder** (confidence 0.75) — Read each recommendation as someone about to open the file. Every must names the line, the replacement expression and a checkable done-state (for example addItem 5 then 5 of coffee throws 'Only 8 of Ground coffee left'). The validation-error finding is the largest at effort s, and it already lists the concrete elements (error paragraph ids, aria-invalid, aria-describedby, focus the first invalid field), so it needs no split. No edit is needed this pass; effort xs/s labels look honest. Not touching score or severity here. DONE.
- **dreamer** (confidence 0.70) — Through-line: the money logic is nearly right everywhere and wrong in exactly one detail per SPEC rule (shipping tested on the raw subtotal, tax base includes shipping, tax floored, code match exact, stock and 99 checked on the increment, lineTotal cached and not updated), and the UI has the shape of an accessible form with each semantic part swapped for a lookalike (div for button, placeholder for label, border colour for an error message, outline:none for focus). Both halves look finished in a skim, which is why every one of these passes a happy-path click-through. Gap nobody had graded: saved cart lines that fail validation are silently dropped at load (checkout.js:10-16), so a customer whose saved coffee qty exceeds stock loses the whole line with no notice. Added that. resource-lifecycle has nothing to find: the page creates no timers or long-lived listeners.
- **empath** (confidence 0.75) — Ranked by reach x stakes x recoverability from the files. Totals, shipping, tax and discount bugs hit every order and charge the customer real money, so they stay must. Email-without-label, div-as-button and outline:none exclude keyboard and screen-reader users from placing any order at all, which is must by SPEC 8 regardless of how few such users there are. Double submit and post-success state are should: they cost money only on slow networks or repeat clicks. The qty-0 finding stays must because it breaks SPEC 1 directly though its reach is small. The api.js finding stays could because it depends on a server I cannot see. The ranking holds and I have no change. DONE.

Resolution: 1 add (plus 23 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.85) — Re-opened the code behind every must, not the finding text. Re-derived by hand: shipping range 5000-5555 raw cents for SAVE10 (5555 minus round(555.5)=556 gives 4999, 5556 gives 5000), tax 32 and total 1030 on the 399 cart, 48 cents extra tax from the shipping base. All hold. Ran the checkout.js loader loop against stored '5', '{}' and '[null]': all three throw (not iterable, cannot destructure), so f-0012 is no longer only a code reading. Found no unsupported finding, no duplicate pair (f-0007 and f-0008 fail on different inputs; f-0003 and f-0024 are different consequences of the same storage path), and nothing citing a line that does not say what it claims. The two hypotheses f-0013 (0.45) and f-0004 (0.7) stay flagged as such. DONE: zero deletes.
- **builder** (confidence 0.75) — Two findings can be made more actionable. f-0019 says the customer is stuck on a blank page, which goes past what this page proves (the shop page is not in this repo); it should say what the page lacks, a link or control back to shopping, and name the empty-state copy. f-0012 should carry the reproduction I just ran so a reader does not have to re-derive it. Both are prose-only edits. The other 22 recommendations still name a file, a line, a replacement and a done-state. NOT DONE only for those two edits.
- **dreamer** (confidence 0.80) — Ran the reachability and adoption queries over the whole subject: all 12 units are reachable from ui/checkout.html (html pulls checkout.js, styles.css and basket.svg; checkout.js imports cart, totals, format, storage, api and catalog; cart pulls inventory, totals pulls discount), so no unit is graded on interface nothing can open. Unused exports are pluralize and restock, which are dead for this page but not defects. Walked SPEC items 1-8 against units: each has at least one finding or an explicit healthy grade (1 f-0002/f-0003, 2 f-0011, 3 f-0009, 4 f-0006, 5 f-0007/f-0008, 6 f-0002, 7 f-0001, 8 f-0014/15/16/20/22). Through-line unchanged and still right: each rule is implemented almost right, and the form uses lookalike elements for each accessible part. Nothing missing, so I am not adding. DONE.
- **empath** (confidence 0.80) — Re-ranked from the opened files. f-0012 and f-0024 moved from code reading to a reproduced run (loader crash on '5', '{}', '[null]'; coffee saved at 10 with stock 8 loads as an empty basket), so their confidence rises; their severity stays should and could because they need corrupted or stale storage, which few people have. Money and keyboard-exclusion musts keep their rank: reach is every order, stakes are being charged the wrong amount or being unable to order at all, and recoverability is poor once an order is placed. Double submit stays should. No severity changes.

Resolution: 2 edit, 2 change.

### Pass 3

- **skeptic** (confidence 0.85) — Re-ran the anchor script over the live set (59 anchors, none missing, none past end of file) and ponder verify reconciles 24 findings and 12 units with the ledger. Re-read cart.js, totals.js, discount.js and checkout.js against their findings line by line; every claimed line says what the finding says. Re-checked the one finding I trust least, f-0013 (api.js res.json after res.ok): it stays at 0.45 as a flagged hypothesis because the server is not in this repo, and it is a could, so it cannot hold up convergence. One CSS interaction I looked at (input:focus overriding input.invalid red while focused, same specificity, later rule wins) is a detail of f-0016 and f-0022, not a new problem. DONE: no deletes.
- **builder** (confidence 0.80) — Read the 24 recommendations again as someone starting Monday. Each names a file and line, a replacement or element, and a checkable done-state. f-0019 and f-0012 now carry the pass-2 prose edits. Effort labels are xs or s throughout and the largest, f-0016 (validation text, aria-invalid, aria-describedby, focus), is one coherent change to one function plus markup, so splitting it would only add findings. DONE: no edits.
- **dreamer** (confidence 0.80) — Re-walked SPEC items 1 to 8 against the final set and looked for unmapped behaviour: the discount rounding in applyDiscount (Math.round of the 10 percent) is not specified by SPEC 3, so I am not claiming a defect; SPEC 2 is satisfied (all prices, line totals and tax are integers, and no dollar float is stored); the import graph shows every unit reachable from checkout.html and the only dead exports are pluralize and restock. The through-line holds: each rule is implemented almost right and each accessible part is replaced by a lookalike, and that is a pattern of testing only the happy click-through, not of any one bad file. No new ground. DONE: no adds.
- **empath** (confidence 0.80) — Checked the ranking once more for who is on the page: a keyboard-only customer cannot place an order at all (f-0015), cannot tell what a field is for (f-0014), cannot see where focus is (f-0022) and gets no error text (f-0016), so those four are must and correctly above the should items. Every customer is charged wrong shipping, tax or discount (f-0006 to f-0009) or sees unchanged prices after Remove one (f-0001), so those stay must. Open must findings all have confidence 0.93 or higher, so confidenceFloor is 0. No re-rank. DONE: no changes.

Resolution: no deltas.

### Pass 4

- **skeptic** (confidence 0.90) — Built a reference for SPEC 3 to 5 from the text only (trim and uppercase the code, 10 percent off, free shipping on discounted subtotal of 5000 or more or FREESHIP, tax half-up on the discounted subtotal in integer arithmetic) and compared it with orderTotals over 60000 cases (raw 1 to 20000, three codes). Discount amount: 0 mismatches. Shipping: exactly 556 mismatches, which is the 5000 to 5555 raw range under SAVE10, matching f-0006 and nothing else. Tax: mismatches fall on shipping-paying orders (f-0007) and on fractional cents (f-0008). Nothing unexplained by the three filed totals findings, so no finding is wrong and none is redundant. DONE: no deletes.
- **builder** (confidence 0.80) — The reference run gives each totals fix a concrete acceptance test: after the three changes orderTotals must equal the reference across all 60000 cases, which is a stronger done-state than the single examples in f-0006, f-0007 and f-0008. The existing recommendations already carry correct single-case examples and the replacement expressions, and the examples are still accurate, so I am leaving them rather than churning prose. DONE: no edits.
- **dreamer** (confidence 0.85) — The query across the whole totals domain found no ground outside the filed defects, which closes the gap I was watching for: another arithmetic rule silently wrong that single-example checks would miss. The discount amount matches exactly, so applyDiscount's rounding needs no finding. Through-line unchanged. No new unit, no new finding. DONE: no adds.
- **empath** (confidence 0.85) — Ranking unchanged. The 556 raw-subtotal values that wrongly ship free under SAVE10, plus every order that pays shipping being over-taxed, mean the wrong amount is charged on a large share of orders (every order under $50 discounted), which supports keeping f-0006 to f-0009 at must. Keyboard-exclusion musts f-0014, f-0015, f-0016 and f-0022 stay above should items. All open must findings sit at 0.93 confidence or higher. DONE: no changes.

Resolution: no deltas.

## Ledger

28 deltas across 4 passes: 24 add, 2 edit, 2 change.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 24 add | dreamer |
| 2 | 2 edit, 2 change | builder, empath |
| 3 | no deltas | — |
| 4 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
