# Changelog

All notable changes to Ponder are documented here.

## [Unreleased]

### Benchmark provenance

An agent ran the original head-to-head benchmark in Antigravity. The maintainer verified the published figures against the original Antigravity session. The repository scoring script calculates the results from fixed inputs; it does not rerun the models. The later small-file and 247-file evaluations were separate runs and have been removed from the current documentation and source tree. See the [original benchmark results](studies/README.md).

### Coverage gate

The gate checks whether each unit has a recorded grade. It does not independently verify that the model read the underlying source.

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
