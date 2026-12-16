# Changelog

All notable changes to Ponder are documented here.

## [Unreleased]

### Ponder installs anywhere, with nothing but Node

- **The skill folder is the whole product.** The engine (`lib/`), lens packs (`lenses/`) and optional OCA bridge (`oca/`) moved into `skills/ponder/`, next to `SKILL.md`. Every install route now gets a working engine: the Claude Code plugin, `npx skills add`, ClawHub, Tessl, a claude.ai upload, or a plain copy. Before, the registry installs carried only the instructions and asked you to install the CLI separately. `bin/ponder` at the repository root still works and now runs `skills/ponder/lib/cli.js`.
- **One copy of the skill.** The duplicate `skill/` folder is gone. Every manifest points at `skills/`. If you installed with `install.sh` before this change, re-run it once so your links point at `skills/ponder`.
- **OCA is opt-in.** `PONDER_OCA` now defaults to `off`: Ponder no longer probes a local Postgres for an `oneiro` database, prints nothing about OCA, and never runs `psql` unless you set `PONDER_OCA=auto` or `on`. `doctor` hides the bridge and `psql` rows while it is off. If you use OCA, add `export PONDER_OCA=auto` to your shell profile to keep today's behaviour.
- **One-step Claude install.** The README leads with `/plugin install ponder --marketplace Quinnod345/ponder`. The plugin's `bin/` puts `ponder` on Claude's PATH. A release workflow attaches `ponder-skill.zip` for claude.ai and Claude Desktop uploads.
- **`install.sh` needs only Node.** It checks for Node 20+ before downloading anything, clones shallowly without the `studies/` benchmark data (about 6 MB instead of 136 MB), falls back to a tarball when git is missing, and keeps its checkout in `~/.local/share/ponder` (an existing `~/code/ponder` is still used). It links the skill into `~/.claude/skills` and `~/.agents/skills` only. Codex reads `~/.agents/skills`, so the old extra link in `~/.codex/skills` made Codex list Ponder twice; re-running removes it if it is a symlink.
- **The skill says how to run without PATH.** `SKILL.md` tells the agent to use `node "${CLAUDE_SKILL_DIR}/lib/cli.js"` when `ponder` is not on PATH, and how to shorten it without tripping zsh. `harness-notes.md` no longer assumes a `~/code/ponder` checkout.
- **`units --scan` skips a project-level install of Ponder.** A copy of the skill in `.claude/skills/ponder` (or `.agents/`, `.codex/`) is tooling, not the subject. The skip is printed, and naming the folder in `--scan` still includes it.
- **Node 20 is the floor everywhere.** `package.json`, the README and `doctor` agreed on different versions; they now all say 20, which is what CI tests.
- **New conformance tests** (`install:`) run a full pass from a bare copy of the skill folder with `PONDER_OCA` unset and no `psql` calls, check that every manifest names the one skill folder and the same version, check the front matter against claude.ai's limits, and pin the scan skip.

### Correction: earlier benchmark claims were not measurements

Releases up to and including 1.2.0 presented results that no model run produced. They are removed.

- **Head-to-head and "K = 5 trials" studies:** findings and trial outcomes were written into the scripts. This includes the 29.0% vs. 100.0% precision comparison, the developer-minutes and prompt-count figures, the `/caveman` figures and the paper built on them.
- **Field studies:** the published per-pass numbers did not match the session ledgers.
- **Ecosystem audits:** most sessions were findings typed into scripts and replayed through the engine. The linked upstream fixes that maintainers merged are real.
- **7-model benchmark:** real model runs, but its ledgers were never committed, so it could not be reproduced, and Ponder ran in the same chat as the single pass it was compared with.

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
