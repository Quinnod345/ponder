#!/usr/bin/env node
// Scores the committed runs and judge labels. No model calls and no dependencies, so
// it reproduces from a clean clone. It also re-verifies each committed Ponder ledger.
//
//   node studies/live-benchmark/score.mjs           markdown tables
//   node studies/live-benchmark/score.mjs --json    per-run numbers
//   node studies/live-benchmark/score.mjs --study studies/large-codebase

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { reconcile } from '../../lib/reconcile.js';

const SCRIPTS = path.dirname(fileURLToPath(import.meta.url));
const at = process.argv.indexOf('--study');
const STUDY = at > 0 ? path.resolve(process.argv[at + 1]) : SCRIPTS;
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const config = fs.existsSync(path.join(STUDY, 'study.json')) ? readJson(path.join(STUDY, 'study.json')) : {};
const ALL_MODELS = {
  'claude-fable-5-2': 'Claude Fable 5.2',
  'claude-opus-5-5': 'Claude Opus 5.5',
  'claude-sonnet-5-5': 'Claude Sonnet 5.5',
  'claude-haiku-5-5': 'Claude Haiku 5.5',
  'gpt-6.2-astra': 'GPT-6.2 Astra',
  'gpt-6.2-sol': 'GPT-6.2 Sol',
  'gemini-4-hydrogen': 'Gemini 4 Hydrogen'
};
const MODELS = Object.fromEntries(Object.entries(ALL_MODELS).filter(([id]) => !config.models || config.models.includes(id)));
const BAR = config.bar || { recall: 1, recallSlack: 0.25 };
const REPEATS = config.repeats || 3;
const ARMS = ['single', 'refine', 'ponder'];
const JUDGES = ['claude-opus-5-5', 'gpt-6.2-astra'];
const DEFECTS = readJson(path.resolve(STUDY, config.groundTruth || '../model-benchmark/ground-truth.json')).defects.map((d) => d.id);

const key = readJson(path.join(STUDY, 'judge-key.json'));
const labels = Object.fromEntries(
  JUDGES.map((j) => [j, new Map(readJson(path.join(STUDY, `labels-${j}.json`)).labels.map((l) => [l.id, l]))])
);

const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN);
const jaccard = (a, b) => {
  const union = new Set([...a, ...b]);
  return union.size ? [...a].filter((x) => b.has(x)).length / union.size : 1;
};

const runs = [];
const failures = [];
let ledgers = 0;
for (const model of Object.keys(MODELS)) {
  for (const arm of ARMS) {
    const armDir = path.join(STUDY, 'runs', model, arm);
    for (const k of fs.existsSync(armDir) ? fs.readdirSync(armDir).sort() : []) {
      const dir = path.join(STUDY, 'runs', model, arm, k);
      const meta = readJson(path.join(dir, 'meta.json'));
      if (!meta.ok) {
        failures.push(meta);
        continue;
      }
      // A study may leave finding text out of the repository; its ledgers are then not here.
      if (arm === 'ponder' && fs.existsSync(path.join(dir, 'ponder-session'))) {
        ledgers += 1;
        const check = reconcile(path.join(dir, 'ponder-session'));
        if (!check.ok) throw new Error(`ledger does not reconcile: ${dir}: ${check.problems}`);
      }
      const ids = Object.keys(key).filter((id) => key[id].model === model && key[id].arm === arm && key[id].repeat === Number(k));
      const actionable = ids.filter((id) => key[id].severity !== 'could');
      const byJudge = {};
      for (const j of JUDGES) {
        const got = actionable.map((id) => labels[j].get(id));
        const hit = new Set(got.flatMap((l) => l.defects || []).filter((d) => DEFECTS.includes(d)));
        byJudge[j] = {
          recall: hit.size,
          precision: got.filter((l) => l.real).length / got.length,
          real: got.filter((l) => l.real).length,
          bogus: got.filter((l) => !l.real).length,
          traps: got.filter((l) => l.trap).length,
          hit
        };
      }
      runs.push({ model, arm, k: Number(k), meta, actionable: actionable.length, byJudge });
    }
  }
}

if (process.argv.includes('--json')) {
  console.log(JSON.stringify(runs, (_, v) => (v instanceof Set ? [...v] : v), 2));
  process.exit(0);
}

const cell = (model, arm) => runs.filter((r) => r.model === model && r.arm === arm);
// A model's number is the mean over its runs; the arm's number is the mean over models.
const stat = (model, arm, f, judge) => mean(cell(model, arm).map((r) => mean((judge ? [judge] : JUDGES).map((j) => f(r.byJudge[j], r)))));
// Arms are only compared on models that finished at least one run in every arm, so a model
// missing from one side cannot tilt a mean. PREREG.md did not foresee this; see README.md.
const COMPARED = Object.keys(MODELS).filter((m) => ARMS.every((a) => cell(m, a).length));
const across = (arm, f, judge, models = COMPARED) => mean(models.map((m) => stat(m, arm, f, judge)));
const stability = (model, arm) =>
  mean(
    JUDGES.map((j) => {
      const sets = cell(model, arm).map((r) => r.byJudge[j].hit);
      return mean(sets.flatMap((a, i) => sets.slice(i + 1).map((b) => jaccard(a, b))));
    })
  );

const METRICS = {
  recall: (b) => b.recall,
  precision: (b) => b.precision,
  real: (b) => b.real,
  bogus: (b) => b.bogus,
  traps: (b) => b.traps
};
const table = (head, rows) => [head, head.map((_, i) => (i ? '---:' : '---')), ...rows].map((r) => `| ${r.join(' | ')} |`).join('\n');
const n = (v, d = 1) => (Number.isNaN(v) ? '-' : v.toFixed(d));

console.log(`## ${COMPARED.length} models with every arm (mean of both judges)\n`);
console.log(`Left out: ${Object.keys(MODELS).filter((m) => !COMPARED.includes(m)).map((m) => MODELS[m]).join(', ') || 'none'}.\n`);
console.log(
  table(
    ['Arm', `Planted found (of ${DEFECTS.length})`, 'Precision', 'Real findings', 'Bogus findings', 'Traps', 'Stability', 'Seconds', 'Output tokens'],
    ARMS.map((arm) => [
      arm,
      n(across(arm, METRICS.recall), 2),
      n(across(arm, METRICS.precision), 3),
      n(across(arm, METRICS.real)),
      n(across(arm, METRICS.bogus)),
      n(across(arm, METRICS.traps), 2),
      n(mean(COMPARED.map((m) => stability(m, arm)).filter((v) => !Number.isNaN(v))), 2),
      n(across(arm, (_, r) => r.meta.seconds), 0),
      n(across(arm, (_, r) => r.meta.tokens.output), 0)
    ])
  )
);

console.log('\n## Per model (single / refine / ponder)\n');
const triple = (m, f, d) => ARMS.map((a) => n(stat(m, a, f), d)).join(' / ');
console.log(
  table(
    ['Model', 'Runs', 'Planted found', 'Precision', 'Real findings', 'Bogus', 'Seconds', 'Output tokens (k)'],
    Object.entries(MODELS).map(([m, label]) => [
      label,
      ARMS.map((a) => cell(m, a).length).join(' / '),
      triple(m, METRICS.recall, 1),
      triple(m, METRICS.precision, 2),
      triple(m, METRICS.real, 0),
      triple(m, METRICS.bogus, 1),
      triple(m, (_, r) => r.meta.seconds, 0),
      triple(m, (_, r) => r.meta.tokens.output / 1000, 0)
    ])
  )
);

const percent = (v) => (Number.isNaN(v) ? '-' : `${(100 * v).toFixed(0)}%`);
if (runs.some((r) => r.meta.sourceShown !== undefined)) {
  console.log('\n## Source lines shown to the model (exploratory; single / refine / ponder)\n');
  console.log(
    table(
      ['Model', 'Share'],
      [
        ...Object.entries(MODELS).map(([m, label]) => [label, ARMS.map((a) => percent(stat(m, a, (_, r) => r.meta.sourceShown))).join(' / ')]),
        ['Mean of models with every arm', ARMS.map((a) => percent(across(a, (_, r) => r.meta.sourceShown))).join(' / ')]
      ]
    )
  );
}

console.log('\n## Pre-registered bar\n');
const verdictRows = [];
for (const other of ['single', 'refine']) {
  const passes = JUDGES.map((j) => {
    const dr = across('ponder', METRICS.recall, j) - across(other, METRICS.recall, j);
    const dp = across('ponder', METRICS.precision, j) - across(other, METRICS.precision, j);
    const pass = (dr >= BAR.recall && dp >= -0.05) || (dp >= 0.05 && dr >= -BAR.recallSlack);
    verdictRows.push([`ponder vs ${other}`, j, `${dr >= 0 ? '+' : ''}${dr.toFixed(2)}`, `${dp >= 0 ? '+' : ''}${dp.toFixed(3)}`, pass ? 'pass' : 'fail']);
    return pass;
  });
  verdictRows.push([`**ponder vs ${other}**`, '**both**', '', '', passes.every(Boolean) ? '**meaningful**' : '**not meaningful**']);
}
console.log(table(['Comparison', 'Judge', 'Planted found Δ', 'Precision Δ', 'Result'], verdictRows));

// Sensitivity: the same differences using only models with every repeat in every arm.
const complete = COMPARED.filter((m) => ARMS.every((a) => cell(m, a).length === REPEATS));
console.log(`\nOnly the ${complete.length} models with all ${ARMS.length * REPEATS} runs:`);
for (const other of ['single', 'refine']) {
  const d = (f) => across('ponder', f, undefined, complete) - across(other, f, undefined, complete);
  console.log(`- ponder vs ${other}: planted found ${d(METRICS.recall).toFixed(2)}, precision ${d(METRICS.precision).toFixed(3)}`);
}

const ids = Object.keys(key);
const [a, b] = JUDGES.map((j) => labels[j]);
const po = ids.filter((id) => !!a.get(id).real === !!b.get(id).real).length / ids.length;
const pa = ids.filter((id) => a.get(id).real).length / ids.length;
const pb = ids.filter((id) => b.get(id).real).length / ids.length;
const pe = pa * pb + (1 - pa) * (1 - pb);
const same = ids.filter((id) => [...(a.get(id).defects || [])].sort().join() === [...(b.get(id).defects || [])].sort().join()).length;
console.log(
  `\nJudges agree on real/not real for ${(po * 100).toFixed(1)}% of ${ids.length} findings ` +
    `(Cohen's kappa ${((po - pe) / (1 - pe)).toFixed(2)}), and on the exact planted-defect set for ${((same / ids.length) * 100).toFixed(1)}%.`
);
console.log(`Real rate: ${JUDGES[0]} ${(pa * 100).toFixed(1)}%, ${JUDGES[1]} ${(pb * 100).toFixed(1)}%.`);

const ponderRuns = runs.filter((r) => r.arm === 'ponder');
console.log(
  `\nPonder sessions: ${ponderRuns.length}, ${ledgers === ponderRuns.length ? 'all ledgers reconcile' : ledgers ? `${ledgers} ledgers present and reconciled` : 'ledgers not published'}, ` +
    `${ponderRuns.filter((r) => r.meta.ponder.status !== 'open').length} closed by the model.`
);
console.log(`Runs scored: ${runs.length}. Failed after a retry: ${failures.length}${failures.map((f) => `\n- ${f.model} ${f.arm} ${f.repeat}: ${f.error.slice(0, 160)}`).join('')}`);
