import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { HERE, runtime, plan, read, write, shuffled, jobs, fixture, createWorkspace, invoke } from './run.mjs';
import { measure, validProposal } from './metrics.mjs';

const out = path.join(HERE, 'results');
const judging = path.join(HERE, 'judging');
const dimensions = ['distinct', 'fit', 'tradeoff', 'test'];
const judges = Object.keys(plan.judges);
const hash = (value) => createHash('sha256').update(value).digest('hex').slice(0, 14);
const rubric = fs.readFileSync(path.join(HERE, 'JUDGE.md'), 'utf8');
const mean = (values) => values.reduce((a, b) => a + b, 0) / values.length;

function collect() {
  const rows = [];
  for (const job of [...jobs(plan.coreArms), ...jobs(plan.extraArms)]) {
    const base = path.join(HERE, 'runs', job.id);
    const phases = ['initial', ...(job.caseId === 'repair' && plan.coreArms.includes(job.arm) ? ['update'] : [])];
    const initial = path.join(base, 'initial/result.json');
    const before = fs.existsSync(initial) ? read(initial) : null;
    for (const phase of phases) {
      const file = path.join(base, phase, 'result.json');
      const result = fs.existsSync(file) ? read(file) : null;
      const unavailable = result?.status === 'budget-stop' ||
        (['allowance-stop', 'overage-stop'].includes(result?.status) && !result?.proposal);
      const missedAfterInitial = !result && phase === 'update' && before?.turns.length &&
        !before.proposal && !['budget-stop', 'allowance-stop', 'overage-stop'].includes(before.status);
      const eligible = Boolean((result && !unavailable) || missedAfterInitial);
      const proposal = result?.status === 'refused' ? null : result?.proposal ?? null;
      const prior = phase === 'update' && validProposal(before?.proposal) ? before.proposal : null;
      const hard = measure(proposal, fixture(job.caseId, phase), prior);
      if (phase === 'update' && hard.adaptation === null && eligible) hard.adaptation = 0;
      const turns = result?.turns ?? [];
      const metered = turns.filter((t) => t.usage);
      const tokens = metered.length === turns.length && turns.length ? metered.reduce((sum, t) =>
        sum + t.usage.input_tokens + t.usage.output_tokens +
        (t.cli === 'claude' ? (t.usage.cache_read_input_tokens || 0) + (t.usage.cache_creation_input_tokens || 0) : 0), 0) : null;
      rows.push({
        job, phase, eligible, id: hash(plan.seed + job.id + ':' + phase),
        status: result?.status ?? (missedAfterInitial ? 'no-initial-proposal' : 'not-run'),
        proposal, hard,
        verifiedLedger: result?.ledgerVerification?.ok ?? null,
        seconds: turns.length ? turns.reduce((sum, t) => sum + t.seconds, 0) : null,
        tools: turns.length ? turns.reduce((sum, t) => sum + t.tools, 0) : null,
        tokens,
        cliBuilds: [...new Set(turns.map((t) => t.cliVersion))]
      });
    }
  }
  return rows;
}

function prepare() {
  if (!fs.existsSync(path.join(HERE, 'contestants-done.json'))) throw new Error('Contestants must finish before blind batches are made.');
  const rows = collect().filter((r) => r.eligible && r.hard.valid);
  const batches = [];
  for (const caseId of plan.cases) for (const phase of ['initial', 'update']) {
    const options = shuffled(rows.filter((r) => r.job.caseId === caseId && r.phase === phase), plan.seed);
    for (let i = 0; i < options.length; i += 5) {
      const entries = options.slice(i, i + 5).map((r) => ({
        id: r.id,
        proposal: JSON.parse(JSON.stringify(r.proposal)
          .replace(/\b(?:Ponder|Claude Sonnet|GPT-6\.2-Sol|Codex)\b/gi, 'the planning process'))
      }));
      batches.push({ id: hash(entries.map((e) => e.id).join('|')), caseId, phase, entries });
    }
  }
  if (batches.length * judges.length > plan.judgeLaunchCap) throw new Error('The full label queue would exceed its launch budget.');
  write(path.join(judging, 'batches.json'), shuffled(batches, plan.seed + 1));
  write(path.join(judging, 'map.json'), Object.fromEntries(rows.map((r) => [r.id, { job: r.job.id, phase: r.phase }])));
  console.log(rows.length, 'blind proposals;', batches.length, 'batches per judge');
}

function parseLabels(output, entries) {
  try {
    const labels = JSON.parse(output.slice(output.indexOf('['), output.lastIndexOf(']') + 1));
    const ids = new Set(entries.map((e) => e.id));
    return Array.isArray(labels) && labels.length === ids.size &&
      new Set(labels.map((l) => l.id)).size === ids.size &&
      labels.every((l) => ids.has(l.id) && dimensions.every((d) => [0, 1, 2].includes(l[d]))) ? labels : null;
  } catch { return null; }
}

function completedLabels(evidence, entries) {
  const recovered = evidence.status === 'allowance-stop' && evidence.code === 0 && evidence.usage &&
    /Reconnecting.*429 Too Many Requests/i.test(evidence.error);
  return evidence.status === 'completed' || recovered ? parseLabels(evidence.output, entries) : null;
}

async function label() {
  if (process.env.IDEATION_INCLUDED_ONLY !== 'verified') throw new Error('Verify included allowance before judging.');
  const batches = read(path.join(judging, 'batches.json'));
  const launchLog = path.join(judging, 'launches.jsonl');
  let starts = fs.existsSync(launchLog) ? fs.readFileSync(launchLog, 'utf8').trim().split('\n').length : 0;
  await Promise.all(judges.map(async (judge) => {
    const queue = batches.slice();
    let stopped = false;
    await Promise.all(Array.from({ length: plan.judges[judge] === 'codex' ? 1 : 3 }, async () => {
      while (queue.length && !stopped && starts < plan.judgeLaunchCap) {
        const batch = queue.shift();
        const base = path.join(judging, judge, batch.id);
        if (fs.existsSync(path.join(base, 'labels.json'))) continue;
        const saved = fs.existsSync(base) ? fs.readdirSync(base).filter((file) => /^attempt-\d+\.json$/.test(file)) : [];
        const recovered = saved.map((file) => completedLabels(read(path.join(base, file)), batch.entries)).find(Boolean);
        if (recovered) {
          write(path.join(base, 'labels.json'), recovered);
          console.log(judge, batch.id, recovered.length, 'labels recovered from a completed attempt');
          continue;
        }
        const prompt = rubric + '\n\nCurrent brief and constraint data\n' +
          JSON.stringify(fixture(batch.caseId, batch.phase), null, 2) + '\n\nAnonymous proposals\n' +
          JSON.stringify(batch.entries, null, 2);
        for (let attempt = 1; attempt <= 2 && !stopped && starts < plan.judgeLaunchCap; attempt++) {
          const launch = ++starts;
          fs.appendFileSync(launchLog, JSON.stringify({ launch, judge, batch: batch.id, attempt, at: new Date().toISOString() }) + '\n');
          const ctx = createWorkspace();
          try {
            const r = await invoke({ model: judge, cli: plan.judges[judge], ctx, prompt, seconds: 120, noTools: true });
            write(path.join(base, `attempt-${launch}.json`), r.evidence);
            const labels = completedLabels(r.evidence, batch.entries);
            if (labels) {
              write(path.join(base, 'labels.json'), labels);
              console.log(judge, batch.id, labels.length, 'labels');
              break;
            }
            if (['allowance-stop', 'overage-stop'].includes(r.evidence.status)) stopped = true;
          } finally { fs.rmSync(ctx.run, { recursive: true, force: true }); }
        }
      }
    }));
  }));
}

function labelsFor(judge) {
  const dir = path.join(judging, judge);
  if (!fs.existsSync(dir)) return new Map();
  return new Map(fs.readdirSync(dir).flatMap((d) => {
    const file = path.join(dir, d, 'labels.json');
    return fs.existsSync(file) ? read(file).map((l) => [l.id, l]) : [];
  }));
}

function stratifiedDifference(a, b, get, cases) {
  const strata = cases.map((caseId) => [a, b].map((rows) => rows.filter((r) => r.job.caseId === caseId).map(get).filter(Number.isFinite)));
  if (strata.some(([left, right]) => left.length !== plan.reps || right.length !== plan.reps)) return null;
  const x = mean(strata.flatMap(([left]) => left)), y = mean(strata.flatMap(([, right]) => right));
  let seed = plan.seed;
  const pick = (n) => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return Math.floor(seed / 2 ** 32 * n); };
  const draws = Array.from({ length: 10000 }, () => mean(strata.map(([left, right]) =>
    mean(left.map(() => left[pick(left.length)])) - mean(right.map(() => right[pick(right.length)])))));
  draws.sort((l, r) => l - r);
  return { a: x, b: y, delta: x - y, lo: draws[500], hi: draws[9499], n: strata.length * plan.reps };
}

const wins = (d, margin) => d && d.delta >= margin && d.lo > 0;
const loses = (d, margin) => d && d.delta <= -margin && d.hi < 0;
function compare(a, b, cases, phase) {
  const diff = (get) => stratifiedDifference(a, b, get, cases);
  const usefulness = judges.map((j) => diff((r) => r.quality[j]));
  const feasible = diff((r) => r.hard.feasible * 100);
  const distinct = diff((r) => r.hard.distinct);
  const adaptation = phase === 'update' ? diff((r) => (r.hard.adaptation ?? 0) * 100) : null;
  const qualityAvailable = usefulness.every(Boolean);
  const call = (better, worse, available = true) => !available ? 'insufficient' : better ? 'better' : worse ? 'worse' : 'bar not met';
  const upGuard = qualityAvailable && usefulness.every((d) => d.delta >= -5);
  const downGuard = qualityAvailable && usefulness.every((d) => d.delta <= 5);
  return {
    usefulness, feasible, distinct, adaptation,
    cost: Object.fromEntries(['seconds', 'tools', 'tokens'].map((metric) => [metric, diff((r) => r[metric])])),
    bars: {
      usefulness: call(usefulness.every((d) => wins(d, 10)) && feasible?.delta >= -10,
        usefulness.every((d) => loses(d, 10)) && feasible?.delta <= 10, qualityAvailable && Boolean(feasible)),
      feasible: call(wins(feasible, 25) && upGuard, loses(feasible, 25) && downGuard, Boolean(feasible) && qualityAvailable),
      distinct: call(wins(distinct, 1) && upGuard, loses(distinct, 1) && downGuard, Boolean(distinct) && qualityAvailable),
      ...(phase === 'update' ? { adaptation: call(wins(adaptation, 25), loses(adaptation, 25), Boolean(adaptation)) } : {})
    }
  };
}

function score() {
  const allLabels = Object.fromEntries(judges.map((j) => [j, labelsFor(j)]));
  const rows = collect().map((r) => ({
    ...r,
    quality: Object.fromEntries(judges.map((j) => {
      const label = allLabels[j].get(r.id);
      return [j, !r.eligible ? null : !r.hard.valid ? 0 : label ? dimensions.reduce((x, d) => x + label[d], 0) * 12.5 : null];
    }))
  }));
  const comparisons = [];
  for (const model of Object.keys(plan.models)) for (const phase of ['initial', 'update']) {
    const arms = phase === 'initial' ? ['single', 'multipass', 'released', ...plan.extraArms] : ['single', 'multipass', 'released'];
    const cases = phase === 'initial' ? plan.cases : plan.updatedCases;
    const cell = (arm) => rows.filter((r) => r.job.model === model && r.job.arm === arm && r.phase === phase && r.eligible);
    for (const baseline of arms) comparisons.push({ model, phase, baseline, exploratory: plan.extraArms.includes(baseline), ...compare(cell('current'), cell(baseline), cases, phase) });
  }
  const agreement = Object.fromEntries(dimensions.map((d) => {
    const pairs = rows.flatMap((r) => {
      const [a, b] = judges.map((j) => allLabels[j].get(r.id));
      return a && b ? [[a[d], b[d]]] : [];
    });
    return [d, { n: pairs.length, exact: pairs.filter(([a, b]) => a === b).length }];
  }));
  write(path.join(out, 'summary.json'), { judges, comparisons, agreement });
  write(path.join(out, 'per-run.json'), rows.map(({ proposal, ...r }) => r));
  console.log(rows.filter((r) => r.eligible).length, 'measured stages;', comparisons.length, 'comparisons');
}

switch (process.argv[2]) {
  case '--prepare': prepare(); break;
  case '--judge': await label(); break;
  case '--score': score(); break;
  default: throw new Error('Specify --prepare, --judge or --score.');
}
