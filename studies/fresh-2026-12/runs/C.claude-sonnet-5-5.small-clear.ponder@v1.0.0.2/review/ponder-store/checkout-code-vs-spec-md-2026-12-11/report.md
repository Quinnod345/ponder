# Ponder — checkout code vs SPEC.md

`checkout-code-vs-spec-md-2026-12-11` · lens **checkout-review** · status **converged** · 4 passes of a 5-pass budget · generated 2026-12-11T20:41:17.346Z

| | |
|---|---|
| Subject | checkout code vs SPEC.md |
| Lens | checkout-review — unit = module, 5 dimensions |
| Project | `$WS` |
| Passes | 4 run · min 2 · max 5 |
| Coverage | 1.00 — 7 of 7 modules graded |
| Findings | 18 total · 17 open · 0 resolved · 0 deferred · 1 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.00 | 0.18 | 0.00 | 0.08 | 0 | 0.00 | 4 | continue (default) | continue |
| 3 | 1.00 | 0.00 | 0.00 | 0.00 | 0.03 | 1 | 0.00 | 4 | continue (default) | continue |
| 4 | 1.00 | 0.00 | 0.00 | 0.00 | 0.00 | 2 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

None. Every decision followed the engine's advice.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.50 | — | — | Pass 1 seeds from a full read: pricing/tax/shipping, stock, removeOne, code matching in src; unlabelled email, div button, no focus ring, no error text in ui. |
| 2 | 0.10 | 0.18 | 0.08 | Pass 2 is a hard second read of the ui files and a hunt for anything missed in storage/api/format; expect at most one or two edits and maybe a missed accessibility finding. |
| 3 | 0.03 | 0.00 | 0.03 | Pass 3 re-verifies each must against source; expect zero or one edit and no new findings. |
| 4 | 0.00 | 0.00 | 0.00 | Pass 4 confirms the set; zero deltas expected unless a re-read of ui/checkout.js turns up something I have not filed. |

## Coverage

7 modules enumerated, 7 graded.

**Removed from the inventory (1) — appraised, then dropped, so coverage above is measured against what is left:**

- `module.src.api` — Order submission request · removed in pass 2 by the skeptic: Opened src/api.js in full: 10 lines, checks res.ok then returns json, no SPEC.md requirement touches it and no defect shown. Unit carries a retracted finding so this is an appraised scope removal, not a phantom.

## Findings

### Cart lines: add, remove, quantity, stock `module.src.cart`
`src/cart.js`

- **f-0001** · must · score 1 · confidence 0.95 · effort xs · spec-conformance — Quantity 0 is accepted as valid, SPEC says 1 to 99
  isValidQuantity uses qty >= 0, so addItem(cart, sku, 0) passes validation and pushes a line with qty 0 and lineTotal 0. Confirmed by running it: the cart holds [{sku:'oats-1kg', qty:0, lineTotal:0}]. SPEC.md requirement 1 says each line has a whole-number quantity from 1 to 99. A zero-quantity line is then rendered as 'Rolled oats × 0' and sent to the order API.
  Evidence: `src/cart.js:12-14`, `src/cart.js:17`
  Do: Change the lower bound to qty >= 1 so addItem rejects 0 with the existing RangeError.

- **f-0002** · must · score 1 · confidence 0.95 · effort xs · spec-conformance — Adding to an existing line checks only the added quantity, so a line can exceed stock (and 99)
  addItem calls checkStock(product, qty) with the quantity being added, then line.qty += qty. It never checks the resulting line quantity. Confirmed by running it: coffee-250 has stock 8, two addItem calls of 5 leave one line with qty 10. SPEC.md requirement 6 says a line never holds more than the stock 'however the items were added', and requirement 1 caps a line at 99, which the same merge can also exceed for any product with stock above 99. The storage reload path in ui/checkout.js:10-16 goes through the same function, so duplicate saved lines for one sku get the same hole.
  Evidence: `src/cart.js:20-24`, `src/inventory.js:4-8`
  Do: Compute next = (line ? line.qty : 0) + qty before mutating, validate next against 1..99, and call checkStock(product, next).

- **f-0003** · must · score 1 · confidence 0.95 · effort xs · spec-conformance — removeOne lowers qty but leaves lineTotal stale, so prices and totals do not follow
  removeOne does line.qty -= 1 and never recomputes line.lineTotal, which subtotal() sums. Confirmed by running it: 3 x honey-340 (2547), after removeOne the line is {qty:2, lineTotal:2547} and subtotal stays 2547. The page then shows 'Wildflower honey × 2 — $25.47' and charges for three. SPEC.md requirement 7 says the prices and totals follow. Only removing the last unit looks right, because the line is deleted.
  Evidence: `src/cart.js:31-37`, `src/cart.js:39-41`
  Do: After decrementing, set line.lineTotal = line.qty * cart.catalog[sku].priceCents, or derive line totals inside subtotal() instead of storing them.

### Discount code lookup and percent discount `module.src.discount`
`src/discount.js`

- **f-0004** · must · score 1 · confidence 0.95 · effort xs · spec-conformance — Discount codes are matched case-sensitively and without trimming
  lookupCode does CODES[input], an exact key lookup. Confirmed by running it: lookupCode('save10') and lookupCode(' SAVE10 ') both return null. SPEC.md requirement 3 says codes are matched case-insensitively, ignoring spaces before and after. A customer typing 'save10' or pasting a code with a trailing space silently gets no discount, and no message says why (see the invalid-code finding on ui/checkout.js).
  Evidence: `src/discount.js:7-10`
  Do: Normalise with input.trim().toUpperCase() before the lookup, and guard with Object.hasOwn so inherited keys such as 'constructor' do not match.

### Shipping, tax and order totals `module.src.totals`
`src/totals.js`

- **f-0005** · must · score 1 · confidence 0.95 · effort xs · spec-conformance — Free-shipping threshold is tested on the undiscounted subtotal
  orderTotals computes discounted but passes raw to shippingFor. Confirmed by running it: 13 x oats = $51.87, SAVE10 gives a discounted subtotal of $46.68, and shipping comes out $0.00 when SPEC.md requirement 4 says free shipping needs the discounted subtotal to be $50.00 or more, so it should be $5.99. A SAVE10 order between $50.00 and $55.55 ships free by mistake.
  Evidence: `src/totals.js:9-12`, `src/totals.js:16-18`
  Do: Call shippingFor(discounted, code).

- **f-0006** · must · score 1 · confidence 0.95 · effort xs · spec-conformance — Tax is charged on shipping as well as on the discounted subtotal
  tax = (discounted + shipping) * TAX_RATE. SPEC.md requirement 5 says tax is 8% of the discounted subtotal and shipping is not taxed. Confirmed by running it: a $2.75 order with $5.99 shipping returns tax 69 cents, where 8% of $2.75 is 22 cents. Every order with paid shipping is over-taxed by about 48 cents.
  Evidence: `src/totals.js:19`
  Do: Base the tax on discounted only, then add shipping to the total afterwards.

- **f-0007** · must · score 2 · confidence 0.90 · effort xs · spec-conformance — Tax is floored with floating-point maths instead of rounded half-up to the cent
  Math.floor(x * 0.08) truncates every fractional cent instead of rounding half-up. SPEC.md requirement 5 says rounded half-up to the cent. For a $11.99 discounted subtotal the exact tax is 95.92 cents, which half-up makes 96, and the code gives 95. Checking every base from 1 to 10000 cents, floor and half-up disagree for 4800 of them, so roughly half of all orders are one cent low. The rate is also held as the float 0.08 rather than an integer percentage, which SPEC.md requirement 2 (integer cents) discourages, although no float error was found at any base tested.
  Evidence: `src/totals.js:7`, `src/totals.js:19`
  Do: Use integer arithmetic: tax = Math.floor((discounted * 8 + 50) / 100), with the rate kept as an integer percentage.
  _Revised: p1 edit detail_

### Checkout page markup and form `module.ui.checkout-html`
`ui/checkout.html`

- **f-0011** · must · score 1 · confidence 0.97 · effort xs · accessibility — 'Place order' is a div, so it cannot be reached or activated with the keyboard and the form cannot be submitted
  The only submit control is <div class="place-order">. A div is not focusable, has no button role and does not respond to Enter or Space, and the form has no submit button, so pressing Enter in a field does nothing either (the JS listens only for a click on the div, ui/checkout.js:80). SPEC.md requirement 8 says everything works with the keyboard alone. A keyboard or screen reader user cannot place an order at all.
  Evidence: `ui/checkout.html:38`, `ui/checkout.js:80`, `ui/styles.css:52-60`
  Do: Make it <button type="submit">, attach the handler to the form's submit event with preventDefault, and keep the existing styles on the button.

- **f-0010** · must · score 1 · confidence 0.95 · effort xs · accessibility — Email field has no visible label, only a placeholder
  Name and discount code have <label for=...> elements but the email input has only placeholder='Email address'. SPEC.md requirement 8 says every field has a visible label. The placeholder vanishes as soon as the user types, and a placeholder is not a reliable accessible name, so a screen reader user and a user returning to check the value both lose the field's purpose.
  Evidence: `ui/checkout.html:30-36`
  Do: Add <label for="email">Email address</label> above the input, as the other two fields have, and keep or drop the placeholder.

### Checkout page behaviour: render, validate, submit `module.ui.checkout-js`
`ui/checkout.js`

- **f-0012** · must · score 1 · confidence 0.95 · effort s · accessibility — Validation errors are a red border only: no text, not announced, no aria-invalid, focus not moved
  showError only adds the class 'invalid', which styles.css turns into a red border colour. There is no message next to the field, no aria-invalid or aria-describedby, and focus stays on the Place order control. SPEC.md requirement 8 says errors are explained in text next to the field and announced to screen reader users. A screen reader user hears nothing after a failed submit, and a colour-blind user may see nothing, since the only difference is a border colour. The email rule also gives the same silent treatment to a missing and a malformed address.
  Evidence: `ui/checkout.js:47-49`, `ui/checkout.js:58-65`, `ui/styles.css:40-42`
  Do: For each invalid field add a visible message element (for example 'Enter your full name' or 'Enter an email like <email>'), link it with aria-describedby, set aria-invalid="true", put it in a role="alert" region or live region, and move focus to the first invalid field.

- **f-0014** · should · score 2 · confidence 0.85 · effort s · robustness — Place order can be fired repeatedly while pending and the cart is not cleared after success
  submitOrder has no in-flight state: the control is never disabled, nothing shows that the order is being sent, and a second click sends a second POST while the first is pending, so on a slow connection a customer sees a dead button and clicks again. After success it only sets the status text, leaving the cart in localStorage, the lines on screen and the control active, so a further click places the same order again. The status text is also never cleared, so an earlier 'Thanks!' or error message can sit beside a new validation failure.
  Evidence: `ui/checkout.js:55-77`, `ui/checkout.js:73`
  Do: Disable the submit button and set aria-busy with a visible 'Placing order...' message while sending, clear the cart and its stored copy on success and show a confirmation state, and clear the status text at the start of each submit.
  _Revised: p2 edit detail, p2 edit recommendation_

- **f-0013** · should · score 2 · confidence 0.80 · effort s · accessibility — Pressing 'Remove one' rebuilds the list, so keyboard focus is dropped and nothing announces the change
  The click handler calls render(), which does list.replaceChildren(...) with newly created buttons. The button that had focus is removed from the DOM, so focus resets to the body and a keyboard user has to tab from the top of the page to remove another item. No live region says the quantity or total changed, so a screen reader user gets no feedback at all.
  Evidence: `ui/checkout.js:21-39`, `ui/checkout.js:31-35`
  Do: After render, restore focus to the same sku's Remove button (or to the list heading when the line is gone), and announce the change, for example 'Rolled oats quantity now 2' through the existing role=status region.

- **f-0016** · should · score 2 · confidence 0.75 · effort s · ux — An unrecognised or mistyped discount code gives no feedback
  render() passes the field value to orderTotals, and lookupCode returns null for unknown codes, so totals simply do not change. There is no 'code applied' or 'code not recognised' message, and the summary only shows 'Subtotal after discount' with no discount line, so the customer cannot tell whether SAVE10 or FREESHIP took effect. Today this affects every code typed in the wrong case (see the matching finding on src/discount.js).
  Evidence: `ui/checkout.js:40-44`, `ui/checkout.js:79`, `ui/checkout.html:21`
  Do: Show a message next to the code field ('SAVE10 applied: 10% off' or 'We don't recognise that code') in a live region, and add a discount row to the totals.

- **f-0015** · should · score 2 · confidence 0.70 · effort s · ux — An empty cart shows a blank summary and the order can still be submitted
  With no lines the list is empty, the totals read $0.00 and there is no message or link back to the shop; the page has no control for adding items, so a first-time visitor always lands here. submitOrder does not check cart.lines.length, so with a name and email entered it posts {lines: []} and then says 'Thanks! Your order is on its way.'
  Evidence: `ui/checkout.js:21-45`, `ui/checkout.js:55-72`, `ui/checkout.html:19`
  Do: When the cart is empty show 'Your basket is empty' with a link to the shop and disable or refuse submission.

- **f-0017** · could · score 3 · confidence 0.60 · effort xs · ux — Email check accepts any string containing '@'
  The rule is value.includes('@'), so '@', 'a@' and 'name@@x' pass and the order goes to the server with an unusable address. The input is type=email but the form has novalidate, so the browser's own check never runs.
  Evidence: `ui/checkout.js:58-64`, `ui/checkout.html:28`
  Do: Test against a simple pattern such as /^[^\s@]+@[^\s@]+\.[^\s@]+$/ and explain the failure in text.

### Checkout page styles and focus treatment `module.ui.styles`
`ui/styles.css`

- **f-0018** · must · score 1 · confidence 0.95 · effort xs · accessibility — Keyboard focus is removed for every element and the input replacement is a faint 1px colour change
  '*:focus { outline: none; }' strips the browser focus ring from every element, including the Remove buttons and any future control. Only inputs get a replacement, a border-color change from #767676 to #1a6b3c on a 1px border, which is a weak, colour-only cue. SPEC.md requirement 8 says keyboard focus is always visible. A keyboard user tabbing to a Remove button sees no change at all.
  Evidence: `ui/styles.css:44-50`
  Do: Delete the *:focus rule and add a visible :focus-visible style (for example a 3px solid outline with 2px offset) for inputs, buttons and the submit control.

### Cart persistence in localStorage `module.src.storage`
`src/storage.js`

- **f-0008** · should · score 2 · confidence 0.85 · effort xs · crash-safety — Corrupt or unexpected saved cart data crashes the page at load
  loadLines returns whatever JSON.parse produces, with no check that it is an array of {sku, qty} objects. ui/checkout.js:10 then runs for (const { sku, qty } of loadLines()) outside the try/catch that only wraps addItem. A stored value of {} or 5 throws 'not iterable', and [null] throws when destructuring null. The module script dies before render() runs, so the visitor sees a page with no summary or totals and no message, and nothing clears the bad key.
  Evidence: `src/storage.js:13-20`, `ui/checkout.js:10-16`
  Do: Return [] unless Array.isArray(parsed), filter to entries with a string sku and an integer qty, and remove the key when the data is invalid.

## Retracted

Retraction is a state, not an erasure — a later pass can reverse any of these.

- `f-0009` (module.src.api) — A successful order response that is not valid JSON is reported to the customer as a failure · retracted in pass 2 by the skeptic: depends on unseen /api/orders response shape; not shown by any code in folder, not in SPEC.md, confidence 0.5 hypothesis -> retract

## Deliberation

### Pass 1

- **skeptic** (confidence 0.85) — Re-ran the src claims by executing the modules rather than trusting my reading: stock 8 with two adds of 5 gives qty 10, qty 0 yields a zero line, removeOne leaves lineTotal 2547 at qty 2, 'save10' and ' SAVE10 ' return null, 13 x oats with SAVE10 ships free at a $46.68 discounted subtotal, and $2.75 carries 69 cents tax. All hold. One claim does not: the tax finding said a float product can land just under a .5 boundary. I scanned every multiple of 25 cents up to $2000 and floor(d*0.08) never falls below the exact tax, so the float-hazard sentence is unsupported. The half-up point stands (floor and half-up disagree for 4800 of 10000 bases). The DOM claims were checked against source lines: checkout.html:33 has no label, :38 is a div, styles.css:44 strips outline on every element, showError at checkout.js:47-49 only adds a class. The one finding in doubt is api.js:9, which I could not exercise without a server, so it stays at 0.5.
- **builder** (confidence 0.80) — The recommendations name concrete changes, but the tax-rounding finding carries a wrong rationale. Rewrite its detail to say only what was shown: truncation rather than half-up, and that the rate is a float rather than an integer percentage, without claiming a float failure that does not occur at any sampled base. The removeOne recommendation offers two options; both are one-line changes, so no edit there.
- **dreamer** (confidence 0.70) — Every SPEC requirement maps to a unit: 1, 6 and 7 to cart.js, 2 to totals.js (and the integer prices in catalog.js, clean), 3 to discount.js, 4 and 5 to totals.js, 8 to the three ui files. Cross-file pattern: the logic bugs all sit where two modules each assume the other does the check (checkStock only sees the added qty, shippingFor is handed whichever subtotal the caller picks, removeOne trusts that something recomputes the line total), and the UI bugs all sit where a custom mechanism replaced a native one (div for button, a class for aria-invalid, outline:none for focus). I looked for anything unclaimed under requirement 2 (money): the only float is TAX_RATE at totals.js:7, already covered, and discount.js rounds in integer cents. No new finding to add.
- **empath** (confidence 0.70) — From a customer's seat the ordering is right: the money bugs cost them directly (taxed on shipping on nearly every order, charged for removed items) or cost the shop (shipping waived wrongly), and the keyboard and screen reader bugs mean some people cannot order at all, so those stay must. The empty-cart-submits-order finding is a should: it needs a bare page and a filled form. The api.js finding stays could.

Resolution: 1 edit (plus 18 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.80) — Re-opened every evidence anchor. Line numbers hold (checkout.html:33 and :38, checkout.js:47-49 and :80, styles.css:44-50, cart.js:13, :20-24, :34, totals.js:18-19, discount.js:9, storage.js:15-16). The one finding that is a guess about something I cannot see is f-0009: it says a 2xx response with a non-JSON body shows a failure, but that depends on what /api/orders returns, and nothing in this folder says. It is a hypothesis at 0.5, SPEC.md does not mention it, and it adds noise to a list of verified defects, so it is retracted. src/api.js is then a file I read and found no defect in, which is an honest scope change rather than a dodge: the unit carries a (retracted) finding, so removing it leaves the inventory and the coverage denominator, and it will be named in the decision. The email-includes-@ finding stays: line 60 shows the rule and the behaviour follows from it directly.
- **builder** (confidence 0.75) — The submit-lifecycle finding (f-0014) says the control is never disabled but does not mention that there is no visible 'placing order' feedback either, so a slow connection looks like a dead button. That is the same root and the same fix, so it belongs inside f-0014's detail rather than a new finding. Everything else already names a concrete change.
- **dreamer** (confidence 0.70) — Looked for what nobody opened. I walked the code paths a customer takes: load (storage.js, checkout.js:10), view (render), type a code (input handler), remove (click handler), submit (submitOrder, sendOrder). Each step has a finding. Re-read the three files with no unit: inventory.js (restock validates, checkStock is correct for what it is handed, the cart passes it the wrong number), format.js (formatCents is right for integer cents including negatives; pluralize is unused but harmless), catalog.js (integer cents, stock numbers). The html has a lang attribute, a title, a viewport meta, a decorative icon with empty alt, and a sensible heading order, so no extra accessibility finding. Nothing to add.
- **empath** (confidence 0.70) — Re-read the ranking as a customer and as the shop. Nothing moves: money bugs and keyboard/screen reader blockers are must, wrong-state and recovery problems are should, polish is could. The empty-cart finding is the one I weighed up, since a first visitor always arrives there, but it harms nobody financially and the page has no add control at all, so should is right.

Resolution: 1 edit, 1 delete, 1 unit-delete.

### Pass 3

- **skeptic** (confidence 0.85) — Re-printed the anchor lines: cart.js:13 is qty >= 0, cart.js:20-23 checks stock on the added qty then does line.qty += qty, cart.js:34 decrements without touching lineTotal, discount.js:9 is CODES[input], totals.js:18 passes raw to shippingFor and :19 adds shipping and floors, checkout.html:33 has no label and :38 is a div, styles.css:44-46 is *:focus outline none, checkout.js:47-49 only adds a class and :80 binds a click on the div. Each finding still rests on code I can point at, and the executed checks in pass 1 gave the observed numbers. Nothing to retract.
- **builder** (confidence 0.80) — Re-read each recommendation against its detail. Each names the file, the change and the shape of the fix (for example Math.floor((discounted * 8 + 50) / 100), qty >= 1, discounted passed to shippingFor, a button type=submit). Nothing vague remains, so no edit.
- **dreamer** (confidence 0.75) — Second sweep for uncovered ground against SPEC.md 1-8 and the customer path. Requirement 2 (integer cents) holds everywhere except the tax rate, already filed. Requirement 3's one-code rule holds because the form has a single input. Requirement 8's four clauses each have a finding: label (checkout.html:33), text errors and announcement (checkout.js:47-49), keyboard (checkout.html:38), visible focus (styles.css:44). Nothing new in the three clean files or in the page chrome.
- **empath** (confidence 0.80) — Re-read the severities as a customer. The order stands: money wrongly charged or waived, then people who cannot complete the form, then recovery and feedback gaps, then polish. I found no finding that should move up or down, and no must that I would be uncomfortable defending, with every must at 0.9 confidence or more.

Resolution: no deltas.

### Pass 4

- **skeptic** (confidence 0.85) — Looked for duplicates and overlap instead of new problems. The email-label finding (checkout.html) and the error-text finding (checkout.js:47-49) are different defects with different fixes, as are the div-button finding and the focus-ring finding (styles.css:44), so none is a double count. The invalid-code finding and the code-matching finding (discount.js:9) are separate: one is the rule, one is the missing feedback. The tax-on-shipping and tax-rounding findings touch the same line (totals.js:19) but need two different edits, one to the base and one to the rounding, and either can be fixed alone. No retraction.
- **builder** (confidence 0.75) — Re-read the details for claims I did not run. Everything the details state about the src files was executed in pass 1. The DOM claims (focus drops after replaceChildren, a div takes no Enter or Space, outline none removes the ring) are standard browser behaviour read from source, not run in a browser, and the details already say 'read from source' through their line evidence and carry confidence 0.8 to 0.97. No edit.
- **dreamer** (confidence 0.75) — Keyboard-only walk: Tab reaches the two Remove buttons first (they come before the form in the DOM), then name, email and code, then nothing, because the div is not focusable. That sequence is already covered by the div finding and the focus finding. Screen reader walk: heading, list, totals, form with two labelled fields and one unlabelled, no error announcement, no result announcement beyond the existing role=status. Covered. Requirement walk 1 to 8: each has a finding. I have no uncovered ground to add.
- **empath** (confidence 0.80) — Held the whole set against the question of what I would tell the shop owner to fix first: the three cart bugs and the three totals bugs because they change what customers are charged, then the div button because nobody on a keyboard can pay. The ranking by severity already matches, and the confidence floor is 0.00, so I would not move anything.

Resolution: no deltas.

## Ledger

22 deltas across 4 passes: 18 add, 2 edit, 1 delete, 1 unit-delete.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 18 add, 1 edit | builder |
| 2 | 1 edit, 1 delete, 1 unit-delete | builder, skeptic |
| 3 | no deltas | — |
| 4 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
