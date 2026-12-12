import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const result = path.join(here, 'results');
const read = (file) => JSON.parse(fs.readFileSync(path.join(result, file), 'utf8'));
const rows = read('per-run.json');
const { judges, comparisons } = read('summary.json');
const fixed = (x) => Number.isInteger(x) ? String(x) : x.toFixed(1);
const average = (values) => {
  const number = values.filter(Number.isFinite);
  return number.length ? `${fixed(number.reduce((a, b) => a + b, 0) / number.length)} (${number.length})` : '—';
};
const count = (rows, get) => `${rows.filter(get).length}/${rows.length}`;
const title = (arm) => ({ single: 'Strong single', multipass: 'Multipass', released: 'v1.1.2', current: 'Current', candidate: 'Candidate' })[arm] ?? arm;
const table = (labels) => [`| ${labels.join(' | ')} |`, `| ${labels.map(() => '---').join(' | ')} |`];
const line = (cells) => `| ${cells.join(' | ')} |`;
const interval = (d) => d ? `${fixed(d.delta)} [${fixed(d.lo)}, ${fixed(d.hi)}]` : '—';

const lines = ['# Ideation results by run and comparison', '',
  'Each cell lists both planned repeats. A dash means a score or measurement is unavailable. Means include the number of contributing runs in parentheses. Invalid proposals count as zero on quality checks. Quota and study-budget exclusions do not enter the means. Blind usefulness scores are out of 100.', ''];

for (const model of [...new Set(rows.map((row) => row.job.model))]) {
  lines.push(`## ${model}`, '');
  for (const [caseId, phase] of [['repair', 'initial'], ['gallery', 'initial'], ['repair', 'update']]) {
    lines.push(`### ${caseId} · ${phase}`, '', ...table(['Arm', 'Run outcomes', 'Valid proposals', 'Feasible picks', 'Feasible options', 'Adapted', ...judges, 'Seconds', 'Tools', 'Tokens', 'Verified ledger']));
    const group = rows.filter((r) => r.job.model === model && r.job.caseId === caseId && r.phase === phase);
    for (const arm of ['single', 'multipass', 'released', 'current', 'v1.0.0', 'candidate']) {
      const planned = group.filter((r) => r.job.arm === arm).sort((a, b) => a.job.rep - b.job.rep);
      if (!planned.length) continue;
      const measured = planned.filter((r) => r.eligible);
      const ledger = measured.filter((r) => r.verifiedLedger !== null);
      const outcomes = planned.map((r) => {
        const label = `${r.job.rep} ${r.status}`;
        return r.seconds === null ? label : `[${label}](../runs/${r.job.id}/${r.phase}/result.json)`;
      });
      lines.push(line([title(arm), outcomes.join(', '), count(measured, (r) => r.hard.valid), count(measured, (r) => r.hard.feasible),
        average(measured.map((r) => r.hard.distinct)), phase === 'update' ? count(measured, (r) => r.hard.adaptation) : '—',
        ...judges.map((j) => average(measured.map((r) => r.quality[j]))),
        ...['seconds', 'tools', 'tokens'].map((metric) => average(measured.map((r) => r[metric]))),
        ledger.length ? count(ledger, (r) => r.verifiedLedger) : '—']));
    }
    lines.push('');
  }
}

lines.push('## Current pin minus each comparator', '',
  'Brackets show the preregistered 90% stratified bootstrap interval. Feasibility and adaptation are percentage points. Options are mean feasible component sets. An improvement must cross its practical threshold and any applicable quality guard. Exploratory version rows use the original briefs only.', '',
  ...table(['Model and phase', 'Comparator', ...judges, 'Feasible pick', 'Feasible options', 'Adaptation', 'Threshold calls']));
for (const c of comparisons) {
  const calls = Object.entries(c.bars).map(([metric, verdict]) => `${metric} ${verdict}`).join(', ');
  lines.push(line([`${c.model} · ${c.phase}`, title(c.baseline) + (c.exploratory ? ' (exploratory)' : ''),
    ...c.usefulness.map(interval), ...[c.feasible, c.distinct, c.adaptation].map(interval), calls]));
}

lines.push('', '## Descriptive cost differences', '',
  'Differences are current minus comparator, with 90% intervals over the same case strata. Cost comparisons use complete metered cells. Token accounting is comparable within each provider. These differences have no quality threshold.', '',
  ...table(['Model and phase', 'Comparator', 'Seconds', 'Tools', 'Reported tokens']));
for (const c of comparisons) {
  lines.push(line([`${c.model} · ${c.phase}`, title(c.baseline) + (c.exploratory ? ' (exploratory)' : ''),
    ...['seconds', 'tools', 'tokens'].map((metric) => interval(c.cost[metric]))]));
}

fs.writeFileSync(path.join(result, 'TABLES.md'), lines.join('\n') + '\n');
