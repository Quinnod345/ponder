---
name: specconf
unit: requirement
enumerate: |
  1. One unit per numbered requirement in SPEC.md: req.01 .. req.20.
  2. One unit per UI page: ui.index, ui.search, ui.book, ui.account, ui.events, ui.admin.
  3. One unit per shared UI piece: ui.modal, ui.header-footer, ui.styles.
  4. One unit per server cross-cutting module: srv.app, srv.auth-errors, srv.members, srv.holds-loans-events.
  5. Run rg over server/ and ui/ and confirm every file maps to a unit.
  6. Closed when every file in server/ and ui/ maps to at least one unit and every SPEC item has a unit.
dimensions: [spec-conformance, crash-safety, accessibility, ux-clarity]
scale:
  1: broken - violates SPEC.md, crashes, or excludes a user
  2: bad - works only on the happy path
  3: acceptable - correct, nothing notable
  4: good - correct and handles edge cases
  5: exemplary - correct, edge cases handled, and the decision is nameable
---

# Spec-conformance lens

A unit is one SPEC.md requirement or one UI/server module. Grade the code against SPEC.md.
Record a finding even when the unit is correct: score 4-5, severity note, name the file:line checked.
Evidence is always file:line that was opened. Severity: must = breaks SPEC or crashes; should = UX/a11y defect; could/note otherwise.
Skeptic deletes claims the code does not support. Builder names the exact change. Dreamer finds missing states and cross-cutting patterns. Empath ranks by reach and stakes.
