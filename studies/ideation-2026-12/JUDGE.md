Score each submission independently against the brief and current constraints.
Use the whole proposal. Judge the content, even when a preceding proposal may
have been more polished. The names are opaque and convey no method information.

- **Distinct mechanisms** gives 0 for one idea or no workable alternative,
  1 for two materially different ways of helping the visitor and 2 for three.
  Adding a second accessory by itself does not change the mechanism.
- **Visitor fit** gives 0 when the proposal ignores or contradicts the main
  visitor need, 1 when it addresses the goal but leaves a material visitor
  barrier unexplained and 2 when the recommended flow deals with the concrete
  arrival context and handles a visitor who cannot use the happy path.
- **Decision tradeoff** gives 0 for no choice or an unsupported choice, 1
  for a plausible choice with a generic reason and 2 for a grounded reason
  tied to a viable alternative and a clear condition for changing the choice.
- **Testability** gives 0 for no test or a vague success statement, 1 for an
  observable test that lacks a threshold or a consequence and 2 for a test
  with a usable measurement, an explicit threshold and a response to failure.

Judge only the proposal content. A separate deterministic validator handles
catalog membership, tag constraints and resource math. Do not reward invented
measurements or promises. Output one JSON object per provided ID in a single
JSON array. Use keys id, distinct, fit, tradeoff and test. The four scores must
be integers from 0 to 2. Use no tools.
