# Deviations from the pre-registration

Every change made after `PREREG.sha256` was committed is listed here, with the reason and the runs it affects.

## After registration

- Before judging, the scoring runner was updated to keep both judges within the
  documented call cap, stop each lane on allowance errors, record every judge call,
  isolate the judge CLI homes, and validate complete label sets. Blind batches now
  share a label for identical findings at the same snapshot, and include all cited files
  and descriptions of defects that stopped applying. These changes apply to both
  judges and every scored arm.
- The report adds defects found by kind, retractions conditional on the defect
  having been reported, an index of all planned jobs, and readable tables. It
  uses visible assistant usage as a lower bound when a cut Claude turn has no
  completion totals and leaves an unavailable total blank. These reporting
  changes apply across arms.
- The first seven launches were affected by a collector error. The runner tried
  to write stage metadata after clearing the stage directory without recreating
  it. The missing directory creation was restored. Those seven launches count
  toward the budget, and the affected jobs start again in fresh sessions.
  The runner also terminates its own tool sessions if it exits unexpectedly.
- The leak scan now enumerates directories when building its home-folder name
  filter. A fixture's `package.json` triggered the old filter because a file of
  the same name exists in the host home directory.
- A tool transcript quoted an absolute example path from the pinned Ponder skill.
  The export scan masks those paths before judge input is prepared. It leaves
  fixture-relative citations intact, and masks a local database name in a quoted
  skill example.
- The host rebooted during the first round. Twenty-nine finalized jobs with 40
  stages and 55 CLI turns survived in the scratch worktree. Temporary workspaces
  and the launch log were lost. The recovered budget charges those known starts,
  the seven collector-failure starts, and up to seven active stages and 28 turns
  that could have been in flight. It starts at 54 stages and 90 turns and keeps
  the original start time. The scheduler skips the 29 saved jobs and resumes the
  rest from fresh sessions. Subsequent launch records live in durable storage.
- If the Claude judge cannot finish on the included allowance, an exploratory
  analysis can substitute GPT-6.2-Sol at high effort. It receives the same blind
  batches and counts against the same judge call cap. The primary report retains
  both registered judges and their original threshold requirements. This
  contingency was recorded before opening the blind batches.
- The transport later ended during round two. Ninety-five completed jobs and the
  durable launch log survived. Three active OpenAI jobs were restarted in fresh
  sessions. Their earlier starts remain in the budget ledger. The resumed
  runner is detached from the tool transport, with the same per-provider
  concurrency and stopping rules.
- Claude's round-three launches reached a five-hour allowance limit. The first
  classifier missed the wording “hit your 5-hour limit” and retried rejected
  starts. All 42 rejected starts count against the launch cap. The saved
  rejection evidence is operational, and no rejected stage enters review
  scoring. Claude resumes after the reported reset inside the original study
  window. OpenAI core runs continue before that reset. Three active OpenAI jobs
  were interrupted while replacing the runner. Their spent starts and partial
  artifacts are retained, and they are restarted in fresh sessions.
  Stages with no launch or a pre-work allowance rejection remain in the
  operational counts and have blank review and coverage metrics.
- A Claude stage received a provider safeguard refusal after it began its
  review. The outcome table recognizes explicit provider refusal codes while
  retaining the runner's recorded status and any partial output.
- Preparing all findings produced 348 initial batches per judge, which could
  not fit two complete label sets inside the 600-call cap. Forty-six completed
  batches were retained. Seven calls were interrupted, and their launches were
  charged. The remaining findings were regrouped by the same fixture snapshot
  and cited file, with up to 64 findings per call. The judge rubric, opaque IDs
  and thresholds stayed the same. Each regrouped input and its call are saved.
- Both CLIs updated during the study. The primary analysis keeps all recorded
  repeats and exposes the client build per stage. A sensitivity analysis uses
  Claude Code 2.1.341, which contains its two complete original repeats, and
  Codex 0.177.1, which contains more primary stages than its earlier build.
  Comparisons without enough same-build repeats remain inconclusive.
- After observing that many flagged Ponder entries were ledger notes, the
  report added two exploratory severity cuts. They exclude notes, then retain
  only must/should entries. The original rubric and threshold still apply
  to the full open ledger in the primary analysis. Both cuts are shown for
  every primary model and baseline.

## Before registration (pilot only, not deviations)

The pilot ran on its own tiny fixture (`fixtures/pilot*`), whose output is never scored. It found two harness bugs, fixed before registration:

1. Workspaces sat under a 150-character scratch path. A model retyped that path wrongly and wrote `findings.json` outside its workspace. Workspaces now use short random names under `/private/tmp/pfb/w/`.
2. The sandbox hid the folder holding the Ponder engine, so the `ponder` command could not run. The engine now sits in `/private/tmp/pfb/e/`, which the sandbox leaves readable; it holds only Ponder's own code.

The pilot also showed a model listing `/Applications`. The sandbox now blocks `/Applications` and `/Volumes`, and saved transcripts get a leak scan before commit.

Follow-up pilot checks found that native tool sandboxes could not always start inside the
outer sandbox. Both clients now start in disposable homes and use their native tool
sandbox, with search and network access disabled. The runner saves and scrubs ledger
files, enforces the study budget, and interleaves the core blocks. Two large-fixture
seeds were replaced with weekday and event-order defects to keep the review focused on
product behavior. All changes here precede scored work.
