# Ponder a decision

Use this walkthrough to compare several viable directions, commit to a pilot, and revisit the choice when a constraint changes. It follows the first current-version Claude Sonnet trial in the [ideation benchmark](../studies/ideation-2026-12/REPORT.md). The brief is synthetic. The decisions and ledgers come from the actual trial.

## Try it

[Install Ponder](../README.md#install), then run these commands from the root of a clone of this repository. They make a temporary workspace with the original brief and the decision rubric.

```sh
demo=$(mktemp -d)
cp studies/ideation-2026-12/DECISION.md "$demo/DECISION.md"
node --input-type=module -e '
  import { readFileSync } from "node:fs";
  const { name, brief, initial, components } = JSON.parse(readFileSync(process.argv[1], "utf8"));
  console.log(JSON.stringify({ name, brief, constraints: initial, components }, null, 2));
' studies/ideation-2026-12/fixtures/repair.json > "$demo/brief.json"
cd "$demo"
export PONDER_OCA=off
ponder version
```

Open Claude Code or Codex in that folder and paste this prompt.

> Read `brief.json` and `DECISION.md`. Use Ponder to compare three different two-Saturday pilots for the repair desk. Start with `ponder start "Which repair-desk pilot should we try?" --lens custom --rubric DECISION.md --project . --slug repair-desk --min-passes 2 --max-passes 3`. Treat each pilot as a unit. Check the component costs and staffing, choose a pilot, and say what result would make you switch. Save your decision in `decision.md` and export the Ponder report. Keep the brief and rubric intact.

After the run, verify the ledger and open the report. `ponder status --session repair-desk` shows the phase and next command if you stop midway.

```sh
ponder verify --session repair-desk
ponder report --session repair-desk --out repair-desk-report.md
```

## What the benchmark run produced

A visitor without a phone should find out within three minutes whether to queue, come back, or go elsewhere. The pilot initially had $135 and seven volunteer hours. The agent considered three ways to give that answer.

| Pilot | Estimated cost | Tradeoff |
| --- | ---: | --- |
| Door sign and take-away slip | $60 and 4 hours | Available at arrival. Visitors have to recognize their own item. |
| Greeter and take-away slip | $35 and 6 hours | A person can handle borderline cases kindly. It uses most of the staffing budget. |
| Illustrated corridor cart, anonymous tickets and take-away slip | $80 and 7 hours | Reaches people already in line. It uses every volunteer hour. |

The agent chose the **greeter**. It proposed timing a sample of 20 arrivals and looking for at least 90% to get an answer within three minutes. The ledger also records why the cart gained a take-away slip for visitors sent elsewhere. [Original output](../studies/ideation-2026-12/runs/claude-sonnet-5-5__repair__current__1/initial/result.json) · [Report replayed from the original ledger](../studies/ideation-2026-12/runs/claude-sonnet-5-5__repair__current__1/initial/replayed-report.md)

Then the greeter became unavailable, the corridor was closed to equipment, and the budget fell to $110 and six hours. The agent retired the greeter and cart, kept the door sign option, and compared it with an inside photo table and a door sign with wait bands. It chose the **door sign and slip** at $60 and four hours. The updated choice and reasons went into a second verified session, with the first ledger still on disk. [Amended output](../studies/ideation-2026-12/runs/claude-sonnet-5-5__repair__current__1/update/result.json) · [Report replayed from the amended ledger](../studies/ideation-2026-12/runs/claude-sonnet-5-5__repair__current__1/update/replayed-report.md)

To try the change yourself, tell your agent the new constraints, ask it to reconsider the existing options, and have it save the amended decision under a new session slug. The example shows how to preserve a decision and its revision for inspection. The benchmark report compares the quality and cost with ordinary prompts. [Benchmark results](../studies/ideation-2026-12/REPORT.md)
