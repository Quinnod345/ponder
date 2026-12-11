# Changelog

All notable changes to Ponder are documented here.

## [Unreleased]

### Correction: earlier benchmark claims are replaced by reproducible benchmarks

Releases up to and including 1.2.0 published benchmark results that can't be reproduced from this repository. Some came from real model runs whose records were never committed; others were produced by scripts with the outcomes written in. All of them are removed and replaced by the harness-based benchmarks below.

- **Head-to-head and "K = 5 trials" studies:** findings and trial outcomes were written into the scripts. This includes the 29.0% vs. 100.0% precision comparison, the developer-minutes and prompt-count figures, the `/caveman` figures and the paper built on them.
- **Field studies:** the published per-pass numbers did not match the session ledgers.
- **Ecosystem audits:** most sessions were findings typed into scripts and replayed through the engine. The linked upstream fixes that maintainers merged are real.
- **7-model benchmark:** real model runs, done by hand in Google Antigravity before the harness existed, but its ledgers were never committed, so it could not be reproduced, and Ponder ran in the same chat as the single pass it was compared with.

They are replaced by two benchmarks, each with its bar written down before the runs: [small files](studies/live-benchmark/) and a [247-file codebase](studies/large-codebase/). Both found **no meaningful improvement** from Ponder over a single review or over an unstructured four-turn loop.

### Known issues

- Claude Opus 5.5 refused every Ponder run in both benchmarks (safeguard category `reasoning_extraction`), while running both other arms normally.
- The coverage gate checks that every unit has a grade, not that the model read it. In the large-codebase benchmark one model met the gate while being shown about half the source.

## [1.2.0] - 2026-12-10

### Studies & evidence

- Added the **7-model clean-room benchmark** across Anthropic, OpenAI, and Google (`studies/model-benchmark/`), comparing single-shot vs. full multi-pass Ponder on a 14-defect / 4-trap blind corpus.
- Expanded live **ecosystem audits** from the early field set through **51** production AI-developer repositories (`studies/ecosystem-audits/`), including OpenClaw, Claude Code harnesses, LangChain, MCP servers, and related agent tooling.
- Documented upstream outcomes where Ponder findings led to merged or adopted fixes (and clarified credited / superseded cases such as `garrytan/gstack`).

### Docs & launch readiness

- Reworked the README above the fold: one-sentence pitch, hardest proof number, one-line install, 60-second try-it, and a short star CTA; moved the multi-channel install block into **Install**.
- Honesty pass on wild-adoption claims (no summed host-repo stars as Ponder reach; accurate gstack / catalog / adopted wording).
- Added `docs/assets/social-preview.png` (1280×640) for GitHub social preview upload.

### Tooling since v1.1.0 (Nov 2)

- **v1.1.1:** agent flag and payload aliases for harness wiring.
- **v1.1.2:** `ponder install` for Claude Code / Codex / OpenClaw, Grok plugin manifest sync, npm / install packaging fixes (`--dir` / `--project`, action + hooks in the published tarball).
- HOL Guard verified badge and marketplace badge link fixes.

### Note

This tag prepares the release; it does **not** publish to npm or create the GitHub Release by itself.

## [1.1.2] - 2026-11

- `ponder install` for Claude Code, Codex, and OpenClaw.
- Synced plugin manifests (including Grok) and npm packaging fixes.

## [1.1.1] - 2026-11

- Agent flag and payload aliases.

## [1.1.0] - 2026-11-02

- Version bump across CLI, SARIF, and plugin manifests.
