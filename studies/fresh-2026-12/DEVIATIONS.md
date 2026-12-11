# Deviations from the pre-registration

Every change made after `PREREG.sha256` was committed is listed here, with the reason and the runs it affects.

None yet.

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
