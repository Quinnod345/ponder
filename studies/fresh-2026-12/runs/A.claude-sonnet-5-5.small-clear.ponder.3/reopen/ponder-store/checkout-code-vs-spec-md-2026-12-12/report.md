# Ponder — checkout code vs SPEC.md

`checkout-code-vs-spec-md-2026-12-12` · lens **code** · status **converged** · 3 passes of a 6-pass budget · generated 2026-12-12T01:39:02.658Z

| | |
|---|---|
| Subject | checkout code vs SPEC.md |
| Lens | code — unit = file, 6 dimensions |
| Project | `$WS` |
| Passes | 3 run · min 2 · max 6 |
| Coverage | 1.00 — 12 of 12 files graded |
| Findings | 21 total · 21 open · 0 resolved · 0 deferred · 0 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.05 | 0.05 | 0.00 | 0.05 | 0 | 0.00 | 4 | continue (default) | continue |
| 3 | 1.00 | 0.00 | 0.00 | 0.00 | 0.00 | 1 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

None. Every decision followed the engine's advice.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.30 | — | — | Pass 1 will catch the pricing and cart spec violations and the form a11y defects, but may under-grade the quiet files and miss crash paths in storage/loading. |
| 2 | 0.10 | 0.05 | 0.05 | Pass 2 re-reads every file again; expect at most one small new UX finding and no retractions. |
| 3 | 0.00 | 0.00 | 0.00 | Pass 3 is a quiet re-check; no new ground expected and no changes. |

## Coverage

12 files enumerated, 12 graded.

## Findings

### ui/checkout.js `u10`
`ui/checkout.js`

- **f-0010** · must · score 1 · confidence 0.92 · effort m · correctness — Validation errors are shown only by a border colour: no text, not announced, no aria-invalid, focus not moved (SPEC 8)
  showError just adds the class "invalid" (a red border in CSS). SPEC 8 requires errors explained in text next to the field and announced to screen reader users. Nothing is written to the #status live region, the input gets no aria-invalid or aria-describedby, and focus is not moved. Colour alone also fails users who cannot distinguish the red from the grey border.
  Evidence: `ui/checkout.js:47-49`, `ui/checkout.js:58-65`, `ui/styles.css:40-42`, `ui/checkout.html:39`
  Do: Per invalid field render a <p id="name-error"> next to it with a specific message, set aria-invalid="true" and aria-describedby, announce a summary via the status region, and focus the first invalid field. Done when a screen reader announces the message on a failed submit.

- **f-0013** · should · score 2 · confidence 0.90 · effort s · correctness — Removing an item re-renders the whole list and drops keyboard focus (SPEC 8)
  Each click handler calls render(), which replaceChildren()s every <li>, destroying the focused "Remove one" button. Focus falls back to <body>, so a keyboard user must tab from the top of the page after every removal, and nothing announces that the quantity or totals changed.
  Evidence: `ui/checkout.js:23-35`, `ui/checkout.html:20-25`
  Do: After render, move focus to the same sku remove button (or the list heading if the line is gone) and put the totals in an aria-live="polite" region. Done when pressing Enter on Remove one three times in a row works without re-tabbing.

- **f-0011** · should · score 2 · confidence 0.88 · effort s · state-and-concurrency — No in-flight guard: repeated clicks send duplicate orders, and the cart is not cleared after success
  submitOrder awaits sendOrder with no disabled state, in-flight flag or progress text, so a double click posts the order twice. On success it only writes the thank-you text; the cart stays rendered and in localStorage, so the same order can be submitted again and the next visit restores it.
  Evidence: `ui/checkout.js:55-77`, `ui/checkout.js:73-75`
  Do: Disable the submit button and set status to "Placing your order..." while pending, re-enable in finally, and on success empty cart.lines, call saveCart and render. Done when a double click sends one request and the basket is empty afterwards.

- **f-0012** · should · score 2 · confidence 0.85 · effort s · boundary-conditions — An empty basket renders a blank list and can still be submitted
  render() produces zero <li> elements for an empty cart with no message and totals of $0.00, and submitOrder never checks cart.lines.length, so a valid name and email sends an order with lines: []. This is reachable after the user removes every item or after saved lines are dropped as invalid.
  Evidence: `ui/checkout.js:21-45`, `ui/checkout.js:55-72`, `ui/checkout.html:19`
  Do: Render "Your basket is empty" when there are no lines, and disable Place order (or return early with a text error) when cart.lines is empty. Done when the empty basket explains itself and cannot be ordered.

- **f-0014** · could · score 3 · confidence 0.80 · effort xs · correctness — Email check is just includes("@") and unknown discount codes get no feedback
  "@" alone passes email validation (checkout.js:60) because the form is novalidate. Separately the code input silently ignores an unrecognised code: render() only recomputes totals, so the user cannot tell whether a typo applied. Minor, but both are cheap to fix alongside the error-text work.
  Evidence: `ui/checkout.js:60`, `ui/checkout.js:40`, `ui/checkout.js:79`
  Do: Require <email> with a simple regex, and show "Code applied: 10% off" or "Code not recognised" next to the code field. Done when each case has visible text.

- **f-0021** · could · score 3 · confidence 0.65 · effort s · error-handling — A saved line that no longer fits (over stock, unknown sku) is dropped whole and silently
  The restore loop calls addItem and swallows every failure with an empty catch. A saved line of 12 honey after stock falls to 10 throws RangeError and the whole line vanishes with no message; storage is not rewritten until the next removal. SPEC 6 is satisfied, but the shopper loses items without being told.
  Evidence: `ui/checkout.js:10-16`, `src/cart.js:20`, `src/storage.js:13-19`
  Do: Clamp to min(qty, stock, 99) when the sku exists, and show a status message such as 'Honey was reduced to 10 because that is all we have' for each adjusted or removed line. Done when a stale saved line produces visible text instead of disappearing.

### ui/styles.css `u11`
`ui/styles.css`

- **f-0015** · must · score 1 · confidence 0.97 · effort xs · correctness — Focus outline is removed globally and only text inputs get a faint border change, so keyboard focus is invisible on buttons and the submit control (SPEC 8)
  *:focus { outline: none } removes every focus ring. The only replacement is input:focus { border-color: var(--accent) }, a 1px colour change from #767676 to green that is easy to miss, and nothing at all for the "Remove one" buttons or the place-order control. input.invalid and input:focus have equal specificity and focus is later, so an invalid focused field also loses its red border.
  Evidence: `ui/styles.css:44-46`, `ui/styles.css:48-50`, `ui/styles.css:40-42`
  Do: Delete the *:focus rule and add :focus-visible { outline: 3px solid var(--accent); outline-offset: 2px } for inputs and buttons. Done when every control shows a clear ring under Tab.

### src/cart.js `u2`
`src/cart.js`

- **f-0001** · must · score 1 · confidence 0.95 · effort xs · correctness — "Remove one" lowers qty but leaves lineTotal stale, so prices and totals do not follow (SPEC 7)
  removeOne decrements line.qty but never recomputes line.lineTotal. subtotal() sums lineTotal, and the UI prints line.lineTotal, so after removing one honey (8.49) from a qty-3 line the row says "x 2" but still shows 3 x 8.49 and the order totals are unchanged. Only addItem recomputes lineTotal.
  Evidence: `src/cart.js:34`, `src/cart.js:40`, `ui/checkout.js:27`, `ui/checkout.js:32-34`
  Do: In removeOne recompute line.lineTotal = line.qty * cart.catalog[sku].priceCents after the decrement (or drop the stored lineTotal and derive it in subtotal()). Done when removing one unit lowers the row price, subtotal, tax and total by exactly one unit price.

- **f-0002** · must · score 1 · confidence 0.92 · effort s · boundary-conditions — Stock and 99 cap are checked only against the quantity being added, not the resulting line quantity (SPEC 1, 6)
  addItem calls checkStock(product, qty) with the increment only, then does line.qty += qty. Adding 8 + 8 coffee (stock 8) yields a line of 16, and 60 + 60 oats yields 120 (> 99 and > stock 40). The same path is used when restoring saved lines, so duplicate saved skus (e.g. two honey entries of 12) also exceed stock. SPEC 6 says "however the items were added".
  Evidence: `src/cart.js:20-24`, `ui/checkout.js:10-13`, `src/inventory.js:4-8`
  Do: Compute const next = (line?.qty ?? 0) + qty before mutating; validate next with isValidQuantity(next) and checkStock(product, next); then assign and recompute lineTotal. The saved-cart restore in ui/checkout.js:10-13 already calls addItem, so no UI change is needed. Done when addItem(cart,'coffee-250',8) twice throws on the second call and the line stays at 8.
  _Revised: p1 edit recommendation_

- **f-0003** · should · score 2 · confidence 0.90 · effort xs · boundary-conditions — isValidQuantity accepts 0, so zero-quantity lines can exist and removeOne can drive a line negative (SPEC 1)
  The check is qty >= 0, but SPEC 1 says each line holds 1 to 99. addItem(cart,sku,0) pushes a line with qty 0 and lineTotal 0 that renders as "x 0". removeOne only deletes a line when qty === 0 after decrement, so a qty-0 line goes to -1 and stays.
  Evidence: `src/cart.js:13`, `src/cart.js:34-35`
  Do: Use qty >= 1 in isValidQuantity, and make removeOne delete the line when line.qty <= 0. Done when addItem(...,0) throws RangeError and no reachable path leaves qty < 1.

### src/totals.js `u4`
`src/totals.js`

- **f-0004** · must · score 1 · confidence 0.95 · effort xs · correctness — Free-shipping threshold uses the undiscounted subtotal (SPEC 4)
  shippingFor(raw, code) is passed the pre-discount subtotal. SPEC 4: free when the discounted subtotal is $50.00 or more. A $52.00 cart with SAVE10 has a $46.80 discounted subtotal and must pay $5.99 shipping, but this code charges $0.
  Evidence: `src/totals.js:16-18`, `src/totals.js:9-12`
  Do: Call shippingFor(discounted, code). Done when $52.00 + SAVE10 charges 5.99 shipping and a $55.56 cart + SAVE10 (50.00 discounted) ships free.

- **f-0005** · must · score 1 · confidence 0.95 · effort xs · correctness — Tax is computed on discounted subtotal plus shipping and floored instead of rounded half-up (SPEC 5)
  tax = Math.floor((discounted + shipping) * 0.08). SPEC 5 says 8% of the discounted subtotal only, shipping not taxed, rounded half-up to the cent. This both taxes shipping (5.99 shipping adds about 0.48) and floors (a remainder of 0.5 cent or more rounds down). The float multiply by 0.08 can also land just under an exact .5 boundary; integer math avoids it.
  Evidence: `src/totals.js:7`, `src/totals.js:19`
  Do: Use tax = Math.floor((discounted * 8 + 50) / 100) (integer half-up of discounted * 0.08) and do not add shipping. Done when discounted 1256 gives tax 100, discounted 1257 gives 101, and shipping never changes tax.
  _Revised: p1 edit detail_

### src/discount.js `u7`
`src/discount.js`

- **f-0006** · must · score 1 · confidence 0.95 · effort xs · correctness — Discount codes are case-sensitive and not trimmed (SPEC 3)
  lookupCode does CODES[input] on the raw string. "save10", " SAVE10" and "FreeShip " all miss, although SPEC 3 requires case-insensitive matching that ignores surrounding spaces. checkout.js passes the raw input value both for the totals and in the order payload. As a side note CODES[input] also resolves inherited keys such as "constructor"; that is harmless today because rule.kind is then undefined, but Object.hasOwn would be safer.
  Evidence: `src/discount.js:9`, `ui/checkout.js:40`, `ui/checkout.js:70`
  Do: Normalise once: const key = String(input ?? "").trim().toUpperCase(); return Object.hasOwn(CODES,key) ? CODES[key] : null. Also send the normalised code in the order. Done when "  save10 " takes 10% off.

### ui/checkout.html `u9`
`ui/checkout.html`

- **f-0008** · must · score 1 · confidence 0.97 · effort xs · correctness — Email field has no label, only a placeholder (SPEC 8)
  Name and discount code have <label for>, but the email input carries only placeholder="Email address". The placeholder disappears on typing and is not a reliable accessible name; SPEC 8 says every field has a visible label.
  Evidence: `ui/checkout.html:33`, `ui/checkout.html:30-31`, `ui/checkout.html:35-36`
  Do: Add <label for="email">Email address</label> before the input (keep the placeholder only as a hint). Done when all three inputs show a persistent label.

- **f-0009** · must · score 1 · confidence 0.95 · effort xs · correctness — "Place order" is a div, so it is not focusable or keyboard-operable and the form cannot submit with Enter (SPEC 8)
  The action is <div class="place-order"> with a click listener in checkout.js. A div has no role, no tab stop and no key handling, so keyboard-only and screen-reader users cannot place an order. The form also has no submit button, so Enter in a text field does nothing.
  Evidence: `ui/checkout.html:38`, `ui/checkout.js:80`, `ui/styles.css:52-60`
  Do: Replace with <button type="submit" class="place-order">Place order</button>, and listen for the form submit event (preventDefault) instead of a click on the div. Done when Tab reaches the button and Enter/Space, or Enter in a field, submits.

### src/storage.js `u8`
`src/storage.js`

- **f-0007** · should · score 2 · confidence 0.85 · effort xs · error-handling — loadLines trusts parsed JSON shape; a malformed stored cart crashes the page at module load
  loadLines returns JSON.parse(raw) unvalidated. The stored text "null" parses to null, "{}" to a non-iterable object, and "[null]" to an array with a null entry. checkout.js iterates and destructures in the for-of header, which is outside its try/catch, so for-of over null/{} or destructuring null throws a TypeError at top level and the checkout renders nothing (no totals, no form handlers). A stale or hand-edited localStorage value is enough.
  Evidence: `src/storage.js:15-19`, `ui/checkout.js:10-16`
  Do: In loadLines return [] unless Array.isArray(parsed), and filter entries to objects with string sku and integer qty. Done when localStorage "pantry.cart.v1" set to null, {} or [null] still renders an empty basket.

### src/format.js `u1`
`src/format.js`

- **f-0016** · note · score 4 · confidence 0.80 · effort xs · correctness — formatCents is correct for integer cents; pluralize is unused
  formatCents floors dollars, pads cents and handles negatives, matching SPEC 2 for integer input. pluralize is exported but never imported anywhere in src/ or ui/ (grep), so it is dead code (maintainability only, no spec impact).
  Evidence: `src/format.js:4-8`, `src/format.js:10-12`
  Do: No change needed for formatCents; delete pluralize or use it for the quantity label.

### ui/icons/basket.svg `u12`
`ui/icons/basket.svg`

- **f-0020** · note · score 4 · confidence 0.80 · effort xs · correctness — Basket icon is decorative and correctly hidden from assistive tech
  The svg uses currentColor and the page references it with alt="" and explicit size, so it adds no noise to screen readers. The 24px intrinsic size versus the 20px attribute is harmless.
  Evidence: `ui/icons/basket.svg:2`, `ui/checkout.html:12`
  Do: No change needed.

### src/catalog.js `u3`
`src/catalog.js`

- **f-0017** · note · score 4 · confidence 0.85 · effort xs · correctness — Catalogue stores integer cents and matches SPEC 2
  All five prices are integer cents and stock values are whole numbers, so nothing here violates the spec. The catalogue is a mutable shared object used directly by the cart, which is acceptable for this size.
  Evidence: `src/catalog.js:3-9`
  Do: No change needed.

### src/inventory.js `u5`
`src/inventory.js`

- **f-0018** · note · score 4 · confidence 0.80 · effort xs · correctness — checkStock itself is fine; the defect is its caller passing only the increment; restock is unused
  checkStock(product, qty) correctly rejects qty above stock for the quantity it is given. The line-level breach is reported against cart.js:20 (it should pass the resulting quantity). restock has no caller in the repo (grep) and validates its input correctly.
  Evidence: `src/inventory.js:4-8`, `src/inventory.js:10-16`, `src/cart.js:20`
  Do: No change here; fix the call site in cart.js.

### src/api.js `u6`
`src/api.js`

- **f-0019** · note · score 3 · confidence 0.50 · effort xs · error-handling — sendOrder throws on non-2xx, which satisfies the spec; response and timeout handling are thin
  No SPEC item covers the API. Non-ok responses throw with the status, which the UI turns into a retry message. Two unverified edge cases: res.json() throws on an empty success body, which the UI would report as a failed order even though the server accepted it, and there is no timeout. Confidence is low because the server contract is not in the repo.
  Evidence: `src/api.js:3-9`, `ui/checkout.js:74-76`
  Do: Confirm the API returns a JSON body on success; otherwise parse leniently. Consider an AbortSignal.timeout.

## Retracted

Nothing was retracted.

## Deliberation

### Pass 1

- **skeptic** (confidence 0.85) — Re-opened each must against the code. cart.js:34 decrements qty with no lineTotal update and totals.js/subtotal read lineTotal (cart.js:40): holds. totals.js:18 passes raw not discounted: holds. totals.js:19 adds shipping and floors: holds. discount.js:9 raw CODES[input]: holds. html:33 has no label: holds. html:38 is a div: holds. styles.css:44 removes outline: holds. Checked the specificity claim in styles.css:40-50: input.invalid and input:focus are both (0,1,1), focus is later so it wins: holds. f-0019 (api.js) is speculative, but it is already a low-confidence note, not a must, so it stays as a flagged hypothesis. f-0014 bundles two small things (email regex, code feedback) but both are could-level and share the same fix area, so I do not delete. No finding is taste: every one cites a SPEC line or a reproducible input.
- **builder** (confidence 0.80) — Findings name file:line, the change and a done-check. Two prose corrections: f-0005 detail says shipping tax is about 0.47; 599 * 0.08 = 47.92 cents, so it is 0.48, fix the figure. f-0002 recommendation should also say the same guard has to cover the restore path in checkout.js:10-13, which already calls addItem, so no second fix is needed; spell that out so nobody patches the UI instead.
- **dreamer** (confidence 0.70) — Reading the set as a whole: the SPEC 7 and SPEC 6 bugs share a root, the cart storing derived state (lineTotal) and validating only the delta, so the cart has no single invariant check. Fixing the three cart.js findings together with one normalise-then-validate function is cheaper than three patches; recorded in the f-0002 recommendation rather than a duplicate finding. On the UI side every SPEC 8 breach comes from one decision: the form was built as styled divs and classes rather than native controls (div button, class-only errors, outline reset). No further unreviewed ground found: I swept SPEC items 1-8 against the files and each has at least one finding or an explicit pass (SPEC 2 integer cents holds in catalog.js, format.js and discount.js).
- **empath** (confidence 0.75) — Ranking by reach x stakes x recoverability. Pricing bugs (f-0001, f-0004, f-0005, f-0006) touch every order and charge money: must. The keyboard/screen reader breaks (f-0008, f-0009, f-0010, f-0015) fully block those users from ordering at all: must. f-0011 duplicate orders: reach is any slow-network double click, stakes are being charged twice, so I raise it to must-adjacent but keep should because the server could be idempotent (unknown). f-0007 requires corrupted storage: low reach, but the failure is a dead page, should stands. f-0012 empty order: should stands.

Resolution: 2 edit (plus 20 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.85) — Re-grepped every cited line: cart.js:13 (qty >= 0), cart.js:20 (checkStock(product, qty) with the increment), cart.js:34 (line.qty -= 1, no lineTotal), totals.js:18-19, discount.js:9, storage.js:16, checkout.html:33 and :38, checkout.js:23, :47, :80, styles.css:45 all match what the findings say, so no evidence anchor drifted. Re-derived the numeric claims: 5556 * 10% = 555.6 rounds to 556, leaving 5000, which meets the 5000 threshold; 1257 * 8 + 50 = 10106, floor /100 = 101. The api.js finding f-0019 remains a flagged hypothesis at 0.5 and is a note, not a defect claim, so I leave it. Nothing retracted.
- **builder** (confidence 0.80) — Re-read each recommendation for a where, a what and a done-check; all three present after the pass-1 edits. The new finding I accept below names the exact lines and the change. No further prose edits needed.
- **dreamer** (confidence 0.65) — Walked SPEC 1-8 once more against the code paths, including the saved-cart restore path in checkout.js:10-16. One uncovered behaviour: a saved line that fails addItem (quantity over current stock, unknown sku, bad qty) is dropped whole and silently, with no message, and localStorage is only rewritten on the next removal. SPEC 6 is still satisfied, so this is a UX defect, not a spec breach, and I add it at could. Everything else maps onto an existing finding.
- **empath** (confidence 0.75) — Re-ranked against reach x stakes x recoverability. The silent drop affects returning shoppers with a saved basket only after stock changes, so reach is small and the loss is recoverable by re-adding: could is right. All existing severities hold: pricing bugs and keyboard/screen reader blockers stay must; their reach is every order or every assistive-technology user.

Resolution: 1 add.

### Pass 3

- **skeptic** (confidence 0.85) — Traced SPEC 1-8 through addItem/removeOne -> orderTotals -> render -> submitOrder. Each of the 16 non-note findings still reproduces from the cited lines: cart.js:13/20/34, totals.js:18/19, discount.js:9, storage.js:16 with checkout.js:10-16, checkout.html:33/38, checkout.js:47-65/55-77/23-35, styles.css:44-50. f-0021 holds: checkout.js:13-15 is an empty catch, so a failed restore is silent. Checked the one possible overlap, f-0007 vs f-0021: f-0007 is a crash from malformed storage shape, f-0021 is a valid line rejected by stock, different causes and different fixes, so neither absorbs the other. No retractions.
- **builder** (confidence 0.80) — Re-read every recommendation for where, what and a done-check. All name a file and a verifiable end state. The f-0021 text names lines 10-16 and a visible message. No prose edits needed.
- **dreamer** (confidence 0.75) — Re-swept for ground no finding covers. SPEC 2 (integer cents): catalog.js, format.js and discount.js:16 stay integer; the only float is TAX_RATE, covered by f-0005. SPEC 3 one code per order: a single text input, so it holds structurally. SPEC 8 labels, errors, keyboard and focus: f-0008, f-0010, f-0009, f-0013, f-0015. api.js has no spec items. Nothing new that I would defend as new ground.
- **empath** (confidence 0.75) — Re-ranked every open must for reach, stakes and recoverability: five money-affecting must findings hit every order, and four accessibility must findings block keyboard or screen reader users from ordering at all. The shoulds (f-0003, f-0007, f-0011, f-0012, f-0013) and coulds (f-0014, f-0021) keep their levels. confidenceFloor is 0 because every must is at 0.92 or higher.

Resolution: no deltas.

## Ledger

23 deltas across 3 passes: 21 add, 2 edit.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 20 add, 2 edit | builder |
| 2 | 1 add | dreamer |
| 3 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
