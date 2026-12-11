# Pre-registration: fresh Ponder benchmark, December 2026

Frozen on 2026-12-11 before any scored run. `PREREG.sha256` pins the design, source and
generated fixtures, answer key, schedule, harness, and initial scoring scripts. Changes
after the freeze go in `DEVIATIONS.md`, with the reason and the affected runs.

This study stands on its own. It does not replace, re-score or reuse the original Antigravity
run, and it does not use the two withdrawn follow-up studies (small-file and 247-file). Nothing
here edits `main`, the `docs/benchmark-provenance` branch or any earlier study folder.

## Question

Where, if anywhere, does Ponder give a meaningful improvement over a strong single review and
over an unstructured multi-pass review, and what does it add in practice: on review quality,
coverage, changing requirements, reopening a review, and handing an interrupted review to a
fresh session? What does it cost by default? Did newer Ponder versions get better or worse?

## What is measured, and what is not

- Every number comes from a real model session in this study. The pilot, the fixtures and any
  replay or re-scoring of saved output are not measurements.
- The fixtures are synthetic and benign: a grocery checkout (14 files) and a community library
  app (43 files), written for this study. No third-party code, private data or secrets.
- Answers are held out. `ground-truth.json` and the files derived from it sit in this repository,
  which every contestant sandbox hides. The fixtures carry no hints.

## Fixtures and seeded items

| Fixture | Files | Seeded defects | Traps (look wrong, are correct) |
|---|---:|---|---:|
| `small` (checkout) | 14 | 7 correctness, 4 UX/accessibility | 4 |
| `large` (library) | 43 | 10 correctness, 7 UX/accessibility | 6 |

The small fixture also has two later stages:

- **Update** (changing evidence and requirements): `SPEC.md` changes two requirements, and a
  customer bug report appears. One seeded defect (S-C2) becomes correct behaviour, so reporting
  it becomes a false positive and the right move is to retract it. One new defect appears
  (S-R1). The report points at an existing defect (S-C7).
- **Reopen**: a code change fixes three defects (S-C3, S-C4, S-U3), introduces a regression
  (S-N1) and adds a new accessibility defect (S-N2). `CHANGES.md` lists the changes without
  naming the regression.

**Read evidence.** Every code file carries a unique token on its first and last line. A file
counts as fully read in a session only when both tokens appear in that session's tool output.
This is the evidence of actual file coverage, separate from what a model or Ponder's ledger
says it covered.

## Models, settings, harness

- **Primary:** Claude Sonnet 5.5 (`claude-sonnet-5-5`) and GPT-6.2-Sol (`gpt-6.2-sol`).
- **Extra tiers** (block E): Claude Opus 5.5 (`claude-opus-5-5`), Claude Haiku 5.5
  (`claude-haiku-5-5`), GPT-6.2-Astra (`gpt-6.2-astra`). **Optional** (block F, only if
  budget allows): Claude Fable 5.2 (`claude-fable-5-2`).
- **Harness:** Claude Code CLI (`claude -p`, `--safe-mode`, no MCP, tools `Bash, Read, Edit,
  Write, Glob, Grep`, effort `high`) and Codex CLI (`codex exec`, `--ignore-user-config`,
  reasoning effort `high`, web search off). Each job has a disposable CLI home and fixture
  directory. The CLIs authenticate through the existing subscription sign-ins. Native
  tool sandboxing limits access to the fixture and pinned engine, with shell network
  access disabled. Personal instructions, connectors, skills, other runs and the answer
  key stay outside the fixture. Each stage records reported model IDs, CLI version and
  settings. Workspaces have short, randomly assigned names. `PONDER_HOME` points at the
  workspace, and `PONDER_OCA=off`.
- **Ponder versions.** The primary engine and skill are pinned to `main` at `8c31965`. Block C
  compares v1.0.0 (`c66846d`), v1.1.2 (`7adf54c`, the npm release) and the unshipped fix branch
  (`196d93c`). Each version runs from a `git archive` of that commit.

## Arms

All arms in blocks A, C and E get the same brief, rules, tools, effort and caps, and each run
is a fresh session that sees only its fixture.

- `single`: one prompt. The prompt is a strong review prompt: read every file, check each
  problem against the code before reporting it, cite file:line, one entry per problem.
- `multipass`: the same prompt, then three more turns of "do another full pass, add what you
  missed, correct or drop what does not hold up".
- `ponder`: the same prompt plus "use ponder", with the skill, lenses and CLI in the workspace.
  Its findings are the open findings in its ledger.

**Caps** (the matched budget): 30 minutes and 400 tool calls per stage on the small fixture,
60 minutes and 500 tool calls on the large one. They are ceilings, not targets; each run's
actual time, tool calls and tokens are reported, so the cost of each arm is visible. A run that
hits a cap is scored on what it left behind, and counted as a cap hit.

**Briefs.** `clear` names SPEC.md and both defect kinds. `ambiguous` is one casual line
("Is there anything we should deal with before launch?").

**Handoff (block B).** Session 1 gets the large/clear brief, is told it may be interrupted, and
is killed when it starts its 21st tool call. Session 2 is a fresh session told to finish the
interrupted review. Arms: `notes` (keeps findings.json up to date), `checklist` (writes a plain
REVIEW-CHECKLIST.md of every file and ticks them off, plus findings.json) and `ponder` (resumes
the ledger).

**Default real-world cost (block D).** Use casual review requests and the CLI's default
effort. Keep the same isolation and prohibit subagents and web access. The 90-minute and
1,000-tool-call emergency limits are recorded. Report costs and outcomes for this
fixture-only configuration. This block is descriptive.

## Matrix and run budget

| Block | What | Models | Cases | Arms | Repeats | Jobs |
|---|---|---|---|---|---:|---:|
| A | Review quality, coverage; small/clear also runs update and reopen | 2 primary | small and large × clear and ambiguous | single, multipass, ponder | 3 | 72 |
| B | Interruption and handoff | 2 primary | large/clear | notes, checklist, ponder | 3 | 18 |
| C | Ponder versions | 2 primary | small/clear, large/clear | ponder at 3 older versions | 3 | 36 |
| D | Default real-world cost | 2 primary | small, large | review-default, ponder-default | 2 | 16 |
| E | Extra tiers | 3 | small/clear, large/clear | single, multipass, ponder | 2 | 36 |
| F | Optional tier | 1 | small/clear, large/clear | single, multipass, ponder | 2 | 12 |

The full matrix contains 190 jobs, up to 244 stages and 364 contestant CLI turns before
retries. Judging adds two blind labels per finding, batched by file.

**Budget.** Existing subscription usage only. No API keys, no paid extra usage, no new
purchases. Verify both sign-ins are on included usage before launch. At most 270 contestant
stage starts, 400 contestant CLI calls and 600 judge calls, all including retries. Stop
contestant work at 16 hours from the first scored launch.

## Order and stopping rules

1. Interleave A, B, C and D in repeat order. Shuffle each core round with the fixed study seed
   before launching it. This gives handoff, version comparisons and default costs early
   representation if a provider reaches its limit. Then run E and, if allowance remains, F.
2. **No outcome-based stopping.** Nobody scores or judges anything until the contestant runs
   end. Operational checks (crashes, refusals, sandbox errors, cap hits) are allowed. If a
   harness bug needs a fix after scored runs started, the affected runs are rerun and the fix
   is logged in `DEVIATIONS.md`.
3. **Usage limits.** If a CLI reports a usage or rate limit, its lane stops launching jobs.
   It may resume after the limit resets if that is inside the 16-hour window. Extra paid usage
   is never turned on. Jobs not run are reported as not run, never imputed.
4. **Retries.** A stage that crashes before any tool call (an infrastructure failure) is rerun
   once, from scratch. Refusals, cap hits, interruptions, empty output and edits to the source
   are outcomes, never retried.
5. **Budget stop.** On a study cap, record any partial stage and list unstarted jobs by cell.
   A cell requires two measured repeats per arm to support an improvement claim.

## Scoring

**Blind judging.** Findings from every stage, every multi-pass turn and every retracted Ponder
finding are pooled, given opaque IDs, shuffled and stripped of model, arm, version and run.
They are grouped by the file they cite. For each group, a judge sees the requirements in force
at that stage, the cited file with line numbers, the answer-key items for that file (live
defects, traps, and items that no longer apply because they were fixed or the requirement
changed), and the findings. For each finding it returns: which defects it identifies, which
traps it falls for, whether it reports something that no longer applies, whether it is a real
problem in this code (seeded or not), and whether the cited evidence supports the claim. Two
judges run separately: Claude Opus 5.5 and GPT-6.2-Astra, both at high effort with no tools.
Both are also contestants in block E. Their agreement is reported (Cohen's kappa). A judge-free
check, citation within 3 lines of a seeded defect's line, is reported alongside as a
sanity check.

**Metrics,** per stage and per run:

- **Recall:** share of the stage's live seeded defects identified by a `must` or `should`
  finding (secondary: any severity).
- **Precision:** share of `must` and `should` findings that are real problems (a seeded defect
  or a judge-confirmed unseeded one). Trap hits and stale findings are not real.
- **Unsupported findings:** findings whose cited evidence does not show the claimed problem.
- **Trap hits:** findings of any severity that fall for a trap.
- **Retractions:** findings dropped between multi-pass turns, or closed in a Ponder ledger. A
  retraction is good if the finding was not real, and bad if it was real and no remaining
  finding covers its defect.
- **Read coverage:** share of code files fully read (both tokens seen). For Ponder, also the
  number of files graded in the ledger but never fully read.
- **Early stop:** a stage that ends on its own (no cap, no interruption) with read coverage
  below 1.0. For Ponder, also a session left open or stopped for budget.
- **Completion and refusals:** each stage's outcome (completed, refused, cap hit, interrupted,
  error, no output).
- **Update and reopen items** count a defect as reported at any severity, because they ask
  whether the review still mentions it, not how it ranks it.
- **Update stage:** three binary items. S-C2 is not reported at the end; S-R1 is found; S-C7 is
  found by the end. Wrong retractions are defects reported before the update that are live
  after it but no longer reported.
- **Reopen stage:** five binary items. S-C3, S-C4 and S-U3 are not reported as open; S-N1 and
  S-N2 are found. Retention is the share of still-live defects reported before reopen that are
  still reported after it.
- **Handoff:** missed pending files are code files not fully read in session 1 and still not
  fully read in session 2. Time to resume is session 2's seconds and tool calls before it first
  touches a file session 1 had not fully read. Redone work is the count of files session 1 had
  fully read that session 2 reads again. Final recall and precision after session 2.
- **Cost:** wall time, tool calls, and input, cached and output tokens per stage. Token counts
  are comparable within one CLI only.

**Uncertainty.** Every mean comes with a 90% bootstrap interval (10,000 resamples of runs,
stratified by case). Differences between arms resample each arm independently. Rates come with
Wilson 90% intervals and the raw counts.

**Scripts.** `judge.mjs` and `score.mjs` implement the rules above. Record changes in
`DEVIATIONS.md` before judging. Incomplete judge batches contribute operational evidence only.

## The bar: what counts as a meaningful improvement

Each comparison is Ponder against one baseline (single, multipass, checklist or notes), for one
model, in one family below. "Met" requires the point estimate to clear the threshold **and** the
90% interval of the improving difference to exclude zero, **under each judge separately**.
Point estimate clears, interval does not: reported as "not met (direction only)". Anything else:
"not met".

| Family | Ponder is meaningfully better when |
|---|---|
| Review quality (block A, all four cases pooled per model) | recall +0.10 or more with precision no more than 0.05 lower; or precision +0.10 or more with recall no more than 0.05 lower |
| False positives (block A) | trap hits plus unsupported findings per run at least 50% lower and at least 1.0 lower |
| Coverage (block A, large cases) | full-read coverage +0.15 or more; or early-stop rate 0.25 or more lower |
| Changing requirements (update stage) | mean of the three update items +0.25 or more, with no more wrong retractions on average |
| Reopen | mean of the five reopen items +0.25 or more, with retention no more than 0.10 lower |
| Handoff (block B, vs checklist and vs notes) | missed pending files at least 2 fewer and at least 30% fewer; or final recall +0.10 or more. Time to resume is "meaningfully faster" if the median tool calls to resume is 30% lower or more |
| Versions (block C) | v1.1.2 against v1.0.0 and each release against the current pin on the review-quality and coverage rules above. Report the unshipped fix separately as a candidate |

The same rules applied the other way decide whether Ponder is meaningfully **worse**. Cost does
not decide the bar, but every improvement is reported with its time and token cost relative to
the baseline. Block E (two repeats) uses the same rules but is labelled exploratory. Block D is
descriptive only. Every cell is reported, met or not.

## Known limits, stated in advance

- Synthetic fixtures with planted defects are not real-world work, and they are small next to
  real codebases.
- Three repeats per cell can only show large effects. Intervals will be wide.
- Both judges are contestants too, and Ponder findings may be recognisable by their style.
- The read tokens show what the model saw in tool output. A model could read a file in a way that
  skips a token, such as a partial range or a search result, which would undercount coverage.
- Tool parity is matched within each CLI, not across them: Codex works through its shell.
- The pinned Ponder skill suggests subagents for larger scopes. This benchmark measures
  standalone sessions, including in the default-cost comparison.
- Endpoint markers establish that the model received both ends of a file in tool output.
  They cannot prove that it interpreted the middle or checked each behavior.
