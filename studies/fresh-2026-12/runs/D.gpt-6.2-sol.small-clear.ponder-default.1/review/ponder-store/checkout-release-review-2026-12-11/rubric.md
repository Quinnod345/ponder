# Code lens scores

| Unit | Correctness | Error handling | Boundary conditions | State and concurrency | Resource lifecycle | Maintainability | Basis |
| --- | --- | --- | --- | --- | --- | --- | --- |
| src/api.js | 3 | 2 | 2 | 3 | 3 | 4 | Explicit HTTP failure with conditional empty-response ambiguity. |
| src/cart.js | 1 | 3 | 1 | 1 | 4 | 3 | Quantity and stored price can diverge from cart invariants. |
| src/catalog.js | 4 | 4 | 4 | 3 | 4 | 4 | Consistent static data with shared mutable stock. |
| src/discount.js | 1 | 3 | 1 | 4 | 4 | 4 | Exact codes work, but normalization is missing. |
| src/format.js | 4 | 3 | 4 | 4 | 4 | 4 | Small pure helpers operate within their integer-cent contract. |
| src/inventory.js | 4 | 4 | 3 | 3 | 4 | 4 | Checks are direct and the cart supplies the amount. |
| src/storage.js | 2 | 2 | 1 | 3 | 4 | 4 | Storage failures degrade to memory, but decoded shapes are unchecked. |
| src/totals.js | 1 | 3 | 1 | 4 | 4 | 4 | Pure calculation uses the wrong shipping input and tax calculation. |
| ui/checkout.html | 1 | 2 | 3 | 3 | 4 | 4 | The order control and email labeling fail the accessibility requirements. |
| ui/checkout.js | 1 | 1 | 2 | 2 | 2 | 3 | Validation, persistence, rendering and asynchronous submission expose reachable failures. |
| ui/icons/basket.svg | 4 | 4 | 4 | 4 | 4 | 4 | A static decorative asset with a correctly silent embedding. |
| ui/styles.css | 1 | 2 | 2 | 3 | 4 | 4 | The global focus reset removes essential interaction feedback. |
