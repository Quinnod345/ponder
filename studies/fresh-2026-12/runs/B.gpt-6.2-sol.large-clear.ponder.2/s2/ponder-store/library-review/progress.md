# Review handoff

Scope is all 43 app files in the ledger, including SPEC.md, README.md and package.json. The bundled Ponder skill is review tooling. No source edits, web or subagents. Start with `ponder status --session library-review` and `ponder verify --session library-review`. Pass 1 prediction and inventory are committed. Every inventoried file has been opened with line numbers. Pass 1 appraisal input is staged incrementally in .ponder/tmp, then piped through `ponder grade --stdin`.

UI walk by code: home navigation and shared header/footer; search pre-submit, populated, empty, paging and failure; book loading, found, missing, failure and hold feedback; account loan loading, populated/overdue, empty, denied, profile save and renew; events loading, upcoming/empty, failure and register feedback; staff overdue loading, populated/empty, denied, add and reminder feedback; shared dialog and Tab, Shift+Tab, Escape, close. Standalone HTML entry points, no framework router, Storybook, alternate route middleware or branch page. The guarded endpoints return HTTP status and JSON, while the rendered pages expect arrays in multiple places.

Pass 1 checks in progress: controlled in-memory fixtures for server behavior, static DOM and contrast checks for the UI. The README's normal entry point is being checked for static serving and initial session usability.
