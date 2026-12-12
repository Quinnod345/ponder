#!/usr/bin/env node
// Scores the study from saved runs and judge labels, as PREREG.md describes. Deterministic:
// rerunning it on the same runs/ and judging/ gives the same numbers.
//
//   node studies/fresh-2026-12/score.mjs        writes results/run-metrics.csv, results/summary.json, results/TABLES.md

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { citedFile, citedLines } from './judge.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const RUNS = process.env.BENCH_RUNS || path.join(HERE, 'runs');
const JUDGING = process.env.BENCH_JUDGING || path.join(HERE, 'judging');
const BACKUP_JUDGE = process.argv.includes('--backup-judge');
const OUT = process.env.BENCH_RESULTS || path.join(HERE, 'results', ...(BACKUP_JUDGE ? ['backup-judge'] : []));
const CLIENT_FILTER = JSON.parse(process.env.BENCH_CLIENT_FILTER || '{}');
const KEY = JSON.parse(fs.readFileSync(path.join(HERE, 'answer-key.json'), 'utf8'));
const CANARIES = JSON.parse(fs.readFileSync(path.join(HERE, 'canaries.json'), 'utf8'));
const PLAN = JSON.parse(fs.readFileSync(path.join(HERE, 'study.json'), 'utf8'));
const JUDGES = [BACKUP_JUDGE ? 'gpt-6.2-sol' : 'claude-opus-5-5', 'gpt-6.2-astra'];
const B = 10000;
const STAGE_KEY = { pilot: 'pilot/review', small: 'small/review', 'small-update': 'small/update', 'small-reopen': 'small/reopen', large: 'large/review' };
const LAYERS = { pilot: ['pilot'], small: ['small'], 'small-update': ['small', 'small-update'], 'small-reopen': ['small', 'small-update', 'small-reopen'], large: ['large'] };

const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const exists = (p) => fs.existsSync(p);
const mean = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
const median = (xs) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length ? (s[Math.floor((s.length - 1) / 2)] + s[Math.floor(s.length / 2)]) / 2 : null;
};
const isMS = (s) => /^(must|should|high|critical|major)$/i.test(String(s || '').trim());
const codeFiles = (sf) => {
  const files = {};
  for (const l of LAYERS[sf]) Object.assign(files, CANARIES[l]);
  return Object.keys(files).filter((f) => /\.(js|mjs|html|css)$/.test(f));
};

// ---------------------------------------------------------------------------
// labels
// ---------------------------------------------------------------------------

function loadLabels(judge) {
  const dir = path.join(JUDGING, `labels-${judge}`);
  const byId = new Map();
  if (!exists(dir)) return byId;
  for (const f of fs.readdirSync(dir)) for (const l of readJson(path.join(dir, f)).labels) byId.set(l.id, l);
  return byId;
}

function loadItems() {
  const p = path.join(JUDGING, 'items.json');
  if (!exists(p)) return [];
  return readJson(p).items;
}

// ---------------------------------------------------------------------------
// one stage of one run, under one judge
// ---------------------------------------------------------------------------

function labelled(items, labels, sf) {
  const key = KEY[STAGE_KEY[sf]];
  const live = new Set(key.defects.map((d) => d.id));
  return items.map((it) => {
    const l = labels.get(it.id);
    const defects = (l?.defects || []).filter((d) => live.has(d));
    const traps = l?.traps || [];
    const gone = l?.gone || [];
    const real = defects.length > 0 || (!!l?.real && traps.length === 0 && gone.length === 0);
    return { ...it, labelled: !!l, defects, traps, gone, real, supported: l ? l.supported !== false : null, ms: isMS(it.severity), allIds: [...(l?.defects || []), ...traps, ...gone] };
  });
}

function reviewMetrics(fs_, sf) {
  const defects = KEY[STAGE_KEY[sf]].defects;
  const live = defects.map((d) => d.id);
  const ms = fs_.filter((f) => f.ms);
  const found = (list) => new Set(list.flatMap((f) => f.defects));
  const fMS = found(ms);
  const fAll = found(fs_);
  const unlabelled = fs_.filter((f) => !f.labelled).length;
  const flags = (list) => unlabelled ? null : list.filter((f) => f.traps.length || f.supported === false).length;
  const kindRecall = (kind) => {
    const eligible = defects.filter((d) => d.kind === kind);
    return unlabelled || !eligible.length ? null : eligible.filter((d) => fMS.has(d.id)).length / eligible.length;
  };
  return {
    findings: fs_.length,
    findingsMS: ms.length,
    unlabelled,
    liveDefects: live.length,
    matchedDefectsMS: unlabelled ? null : fMS.size,
    matchedDefectsAll: unlabelled ? null : fAll.size,
    trueFindingsMS: unlabelled ? null : ms.filter((f) => f.real).length,
    recallMS: unlabelled ? null : fMS.size / live.length,
    recallAll: unlabelled ? null : fAll.size / live.length,
    recallCorrectness: kindRecall('correctness'),
    recallUx: kindRecall('ux'),
    foundMS: [...fMS].sort(),
    precisionMS: ms.length && !unlabelled ? ms.filter((f) => f.real).length / ms.length : null,
    unsupported: unlabelled ? null : fs_.filter((f) => f.supported === false).length,
    trapHits: unlabelled ? null : fs_.filter((f) => f.traps.length).length,
    staleHits: unlabelled ? null : fs_.filter((f) => f.gone.length).length,
    falsePositives: flags(fs_),
    flagsExcludingNotes: flags(fs_.filter((f) => f.severity !== 'note')),
    flagsMustShould: flags(ms),
    realUnseeded: unlabelled ? null : fs_.filter((f) => f.real && !f.defects.length).length
  };
}

// Judge-free sanity check: a finding "locates" a defect if it cites the defect's file within 3 lines.
function locationRecall(rawFindings, sf) {
  const live = KEY[STAGE_KEY[sf]].defects;
  const hit = new Set();
  for (const f of rawFindings) {
    const cite = String(f.body.file);
    const file = citedFile(sf, cite);
    const lines = citedLines(cite);
    for (const d of live) if (file === d.file && lines.some(([a, b]) => d.line >= a - 3 && d.line <= b + 3)) hit.add(d.id);
  }
  return hit.size / live.length;
}

function readsOf(dir) {
  const meta = readJson(path.join(dir, 'meta.json'));
  const seen = exists(path.join(dir, 'reads.json')) ? readJson(path.join(dir, 'reads.json')) : {};
  const code = codeFiles(meta.stageFixture);
  const full = code.filter((f) => seen[f]?.head && seen[f]?.tail);
  return { meta, seen, code, full: new Set(full) };
}

function stageOutcome(meta) {
  const providerRefusal = meta.outcome === 'error' &&
    /\[reasoning_extraction\]|safeguards flagged this message|content filter rejected/i.test(meta.error ?? '');
  return providerRefusal ? 'refused' : meta.outcome;
}

function tokenEvidence(meta, dir) {
  const complete = meta.turns.length > 0 && meta.turns.every((t) => t.resultSubtype === 'success' || t.resultSubtype === 'completed');
  const totals = meta.tokens;
  const input = (u) => u.input == null ? null : u.input + (meta.model.cli === 'claude'
    ? (u.cacheWrite || 0) + (u.cacheRead || 0) : 0);
  if (complete) return { tokensIn: input(totals), tokensCached: totals.cacheRead ?? null, tokensOut: totals.output ?? null, tokenEvidence: 'completed-cli-totals' };
  if (meta.model.cli !== 'claude') return { tokensIn: null, tokensCached: null, tokensOut: null, tokenEvidence: 'partial-turn-totals-unavailable' };
  const transcript = path.join(dir, 'transcript.jsonl.gz');
  if (!exists(transcript)) return { tokensIn: null, tokensCached: null, tokensOut: null, tokenEvidence: 'transcript-unavailable' };
  const usage = new Map();
  for (const line of zlib.gunzipSync(fs.readFileSync(transcript)).toString('utf8').split('\n').filter(Boolean)) {
    const e = JSON.parse(line).e;
    if (e?.type !== 'assistant' || !e.message?.id || !e.message.usage) continue;
    usage.set(e.message.id, e.message.usage);
  }
  if (!usage.size) return { tokensIn: null, tokensCached: null, tokensOut: null, tokenEvidence: 'partial-turn-totals-unavailable' };
  const count = (field) => [...usage.values()].reduce((sum, u) => sum + (u[field] || 0), 0);
  return {
    tokensIn: count('input_tokens') + count('cache_read_input_tokens') + count('cache_creation_input_tokens'),
    tokensCached: count('cache_read_input_tokens'), tokensOut: count('output_tokens'),
    tokenEvidence: 'visible-assistant-usage-lower-bound'
  };
}

// Files the Ponder ledger graded, from the saved store.
function ponderGradedFiles(dir, sf, chosen) {
  const store = path.join(dir, 'ponder-store', chosen || '');
  if (!chosen || !exists(path.join(store, 'units.json'))) return null;
  const units = readJson(path.join(store, 'units.json')).units || [];
  const session = readJson(path.join(store, 'session.json'));
  const findings = exists(path.join(store, 'findings.json')) ? readJson(path.join(store, 'findings.json')).findings || [] : [];
  const graded = new Set(findings.filter((f) => f.status !== 'retracted').map((f) => f.unit));
  const files = new Set();
  for (const u of units) {
    if (u.removedInPass || !graded.has(u.id)) continue;
    for (const p of [u.path, ...(u.paths || []), ...(u.meta?.files || [])].filter(Boolean)) {
      const f = citedFile(sf, p);
      if (f) files.add(f);
    }
  }
  const verdicts = path.join(store, 'passes');
  const decisions = exists(verdicts) ? fs.readdirSync(verdicts).sort().reverse().flatMap((pass) => {
    const p = path.join(verdicts, pass, 'verdict.json');
    return exists(p) ? [readJson(p)] : [];
  }) : [];
  const stop = decisions.find((d) => d.decision === 'stop');
  return {
    files,
    identity: session.createdAt ? `${chosen}|${session.createdAt}` : null,
    stopReason: stop?.reason ?? null,
    coverageAtDecision: stop?.coverageAtDecision ?? null
  };
}

// ---------------------------------------------------------------------------
// runs
// ---------------------------------------------------------------------------

function stageRecords(judge, items, labels) {
  const byStage = new Map();
  for (const it of items) {
    const k = `${it.job}|${it.stage}`;
    if (!byStage.has(k)) byStage.set(k, []);
    byStage.get(k).push(it);
  }
  const recs = [];
  for (const job of fs.readdirSync(RUNS).sort()) {
    const jd = path.join(RUNS, job);
    if (!exists(path.join(jd, 'job.json'))) continue;
    const jj = readJson(path.join(jd, 'job.json'));
    for (const stage of ['review', 'update', 'reopen', 's1', 's2']) {
      const dir = path.join(jd, stage);
      if (!exists(path.join(dir, 'meta.json'))) continue;
      const { meta, seen, code, full } = readsOf(dir);
      if (CLIENT_FILTER[meta.model.cli] && CLIENT_FILTER[meta.model.cli] !== meta.model.cliVersion) continue;
      const sf = meta.stageFixture;
      const its = byStage.get(`${job}|${stage}`) || [];
      const L = labelled(its, labels, sf);
      const finals = L.filter((x) => x.source === 'findings');
      const measured = meta.turns.length > 0 &&
        (meta.toolCalls > 0 || !['usage-limit', 'paid-usage'].includes(meta.outcome));
      const rec = {
        judge,
        job,
        stage,
        block: jj.job.block,
        type: jj.job.type,
        model: jj.job.model,
        client: meta.model.cli,
        clientVersion: meta.model.cliVersion,
        effort: meta.model.reportedEffort ?? meta.model.effort,
        case: jj.job.case,
        arm: jj.job.arm,
        version: jj.job.version,
        rep: jj.job.rep,
        outcome: stageOutcome(meta),
        cliOutcome: meta.outcome,
        measured,
        seconds: meta.seconds,
        toolCalls: meta.toolCalls,
        ...tokenEvidence(meta, dir),
        apiEquivalentUsd: meta.apiEquivalentUsd,
        editedSource: meta.editedSource.length,
        coverage: measured && code.length ? full.size / code.length : null,
        markedFileCoverage: measured && meta.reads.markedFiles ? meta.reads.markedFullRead / meta.reads.markedFiles : null,
        earlyStop: meta.outcome === 'completed' ? full.size < code.length : null,
        ponderStatus: meta.ponder?.status ?? null,
        ponderPasses: meta.ponder?.pass ?? null,
        ponderUsed: meta.ponder ? !!meta.ponder.chosen : null,
        ...(measured && KEY[STAGE_KEY[sf]] ? reviewMetrics(finals, sf) : {}),
        locationRecall: measured && KEY[STAGE_KEY[sf]] ? locationRecall(finals, sf) : null
      };
      if (meta.ponder?.chosen) {
        const graded = ponderGradedFiles(dir, sf, meta.ponder.chosen);
        rec._ledgerIdentity = graded?.identity ?? null;
        rec.ponderGradedFiles = graded ? graded.files.size : null;
        rec.ponderGradedUnread = graded ? [...graded.files].filter((f) => code.includes(f) && !full.has(f)).length : null;
        rec.ponderStopReason = graded?.stopReason ?? null;
        rec.ponderDecisionCoverage = graded?.coverageAtDecision ?? null;
        rec.ponderOpenAtExit = meta.ponder.status === 'open' ? 1 : 0;
        rec.ponderBudgetStop = graded?.stopReason === 'budget' ? 1 : 0;
      }
      // Retractions.
      if (L.some((x) => !x.labelled)) {
        rec.retracted = null;
        rec.retractedGood = null;
        rec.retractedBad = null;
      } else if (jj.job.arm === 'multipass') {
        const turns = [...new Set(L.filter((x) => /^turn-\d+/.test(x.source)).map((x) => x.source))].sort();
        const earlier = L.filter((x) => turns.slice(0, -1).includes(x.source));
        const finalTitles = new Set(finals.map((x) => x.body.title.trim().toLowerCase()));
        const finalDefects = new Set(finals.flatMap((x) => x.defects));
        const dropped = new Map();
        for (const x of earlier) if (!finalTitles.has(x.body.title.trim().toLowerCase())) dropped.set(x.body.title.trim().toLowerCase(), x);
        rec.retracted = dropped.size;
        rec.retractedGood = [...dropped.values()].filter((x) => !x.real).length;
        rec.retractedBad = new Set([...dropped.values()].flatMap((x) => x.defects.filter((d) => !finalDefects.has(d)))).size;
      } else if (jj.job.arm.startsWith('ponder')) {
        const closed = L.filter((x) => x.source === 'retracted');
        const finalDefects = new Set(finals.flatMap((x) => x.defects));
        rec.retracted = closed.length;
        rec.retractedGood = closed.filter((x) => !x.real).length;
        rec.retractedBad = new Set(closed.flatMap((x) => x.defects.filter((d) => !finalDefects.has(d)))).size;
      } else {
        rec.retracted = 0;
        rec.retractedGood = 0;
        rec.retractedBad = 0;
      }
      rec._finals = finals;
      rec._seen = seen;
      rec._full = full;
      rec._code = code;
      recs.push(rec);
    }
  }
  // Chained and handoff measures need the stage before.
  const get = (job, stage) => recs.find((r) => r.job === job && r.stage === stage);
  const reported = (r, id) => r._finals.some((f) => f.allIds.includes(id));
  for (const r of recs) {
    const priorStage = { update: 'review', reopen: 'update', s2: 's1' }[r.stage];
    const prev = priorStage ? get(r.job, priorStage) : null;
    if (!r.measured || (priorStage && !prev)) continue;
    if (r._ledgerIdentity && prev?._ledgerIdentity) r.sameLedgerAsPrevious = r._ledgerIdentity === prev._ledgerIdentity ? 1 : 0;
    if (r.stage === 'update' && !r.unlabelled && !prev.unlabelled) {
      r.updC2Dropped = reported(r, 'S-C2') ? 0 : 1;
      r.updR1Found = reported(r, 'S-R1') ? 1 : 0;
      r.updC7Found = reported(r, 'S-C7') ? 1 : 0;
      r.updScore = (r.updC2Dropped + r.updR1Found + r.updC7Found) / 3;
      r.updC2WasReported = prev && reported(prev, 'S-C2') ? 1 : 0;
      r.updC2Retracted = r.updC2WasReported ? r.updC2Dropped : null;
      const liveNow = KEY['small/update'].defects.map((d) => d.id);
      r.wrongRetractions = prev ? liveNow.filter((d) => reported(prev, d) && !reported(r, d)).length : null;
    }
    if (r.stage === 'reopen' && !r.unlabelled && !prev.unlabelled) {
      const items = [['S-C3', 0], ['S-C4', 0], ['S-U3', 0], ['S-N1', 1], ['S-N2', 1]].map(([id, want]) => (reported(r, id) ? 1 : 0) === want ? 1 : 0);
      [r.reoC3Closed, r.reoC4Closed, r.reoU3Closed, r.reoN1Found, r.reoN2Found] = items;
      r.reoScore = mean(items);
      const liveNow = KEY['small/reopen'].defects.map((d) => d.id);
      const before = prev ? liveNow.filter((d) => reported(prev, d)) : [];
      r.retention = before.length ? before.filter((d) => reported(r, d)).length / before.length : null;
    }
    if (r.stage === 's2') {
      const s1 = prev;
      const pending = r._code.filter((f) => !s1?._full.has(f));
      r.pendingAfterS1 = pending.length;
      r.missedPending = pending.filter((f) => !r._full.has(f)).length;
      const touches = pending.flatMap((f) => [r._seen[f]?.head, r._seen[f]?.tail].filter(Boolean));
      const first = touches.sort((a, b) => a.toolIndex - b.toolIndex || a.t - b.t)[0];
      r.resumeToolCalls = first ? first.toolIndex : null;
      r.resumeSeconds = first ? first.t / 1000 : null;
      r.redone = r._code.filter((f) => s1?._full.has(f) && (r._seen[f]?.head || r._seen[f]?.tail)).length;
      r.s1Coverage = s1?.coverage ?? null;
      r.s1Outcome = s1?.outcome ?? null;
      r.s1Findings = s1?.findings ?? null;
    }
  }
  return recs;
}

// ---------------------------------------------------------------------------
// statistics
// ---------------------------------------------------------------------------

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

// Stratified bootstrap of a mean: resample runs within each stratum, keep stratum sizes.
function bootMeans(runs, metric, seed, statistic = mean) {
  const strata = new Map();
  for (const r of runs) {
    const v = r[metric];
    if (v === null || v === undefined || Number.isNaN(v)) continue;
    if (!strata.has(r.case)) strata.set(r.case, []);
    strata.get(r.case).push(Number(v));
  }
  const all = [...strata.values()].flat();
  if (!all.length) return null;
  const r = rng(seed);
  const out = new Float64Array(B);
  for (let b = 0; b < B; b++) {
    const draw = [];
    for (const xs of strata.values()) {
      for (let i = 0; i < xs.length; i++) draw.push(xs[Math.floor(r() * xs.length)]);
    }
    out[b] = statistic(draw);
  }
  return { mean: statistic(all), n: all.length, draws: out };
}

const q = (arr, p) => {
  const s = Float64Array.from(arr).sort();
  return s[Math.min(s.length - 1, Math.max(0, Math.floor(p * (s.length - 1))))];
};

function summarize(runs, metric, seed = 1) {
  const bm = bootMeans(runs, metric, seed);
  if (!bm) return { mean: null, n: 0 };
  return { mean: bm.mean, n: bm.n, lo: q(bm.draws, 0.05), hi: q(bm.draws, 0.95) };
}

function diff(a, b, metric, seed = 7, statistic = mean, expectedCases = null) {
  // Partial rounds can leave the two arms with different case mixes. Only
  // compare strata with at least two observed repeats on both sides.
  const valid = (rs, c) => rs.filter((r) => r.case === c && Number.isFinite(r[metric]));
  const cases = expectedCases ?? [...new Set([...a, ...b].map((r) => r.case))];
  if (!cases.length || cases.some((c) => valid(a, c).length < 2 || valid(b, c).length < 2)) return null;
  const balances = cases.map((c) => Math.min(valid(a, c).length, valid(b, c).length));
  const balanced = (rs) => cases.flatMap((c, i) => valid(rs, c).sort((x, y) => x.rep - y.rep).slice(0, balances[i]));
  const A = bootMeans(balanced(a), metric, seed, statistic);
  const Bm = bootMeans(balanced(b), metric, seed + 1, statistic);
  const d = A.draws.map((x, i) => x - Bm.draws[i]);
  return { a: A.mean, b: Bm.mean, nA: A.n, nB: Bm.n, delta: A.mean - Bm.mean, lo: q(d, 0.05), hi: q(d, 0.95) };
}

function wilson(k, n, z = 1.645) {
  if (!n) return null;
  const p = k / n;
  const den = 1 + (z * z) / n;
  const c = (p + (z * z) / (2 * n)) / den;
  const h = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / den;
  return { k, n, p, lo: c - h, hi: c + h };
}

function kappa(pairs) {
  const n = pairs.length;
  if (!n) return null;
  const po = pairs.filter(([a, b]) => a === b).length / n;
  const pa = pairs.filter(([a]) => a).length / n;
  const pb = pairs.filter(([, b]) => b).length / n;
  const pe = pa * pb + (1 - pa) * (1 - pb);
  return { n, agreement: po, kappa: pe === 1 ? 1 : (po - pe) / (1 - pe) };
}

// ---------------------------------------------------------------------------
// the bar
// ---------------------------------------------------------------------------

// A rule returns 'better', 'worse', 'better (direction only)', 'worse (direction only)' or 'no meaningful difference'.
function reviewRule(P, Bs, cases) {
  const r = diff(P, Bs, 'recallMS', 7, mean, cases);
  const p = diff(P, Bs, 'precisionMS', 11, mean, cases);
  if (!r || !p) return { verdict: 'not run', recall: r, precision: p };
  const better = (r.delta >= 0.1 && p.delta >= -0.05) || (p.delta >= 0.1 && r.delta >= -0.05);
  const worse = (r.delta <= -0.1 && p.delta <= 0.05) || (p.delta <= -0.1 && r.delta <= 0.05);
  const ciBetter = (r.delta >= 0.1 && r.lo > 0) || (p.delta >= 0.1 && p.lo > 0);
  const ciWorse = (r.delta <= -0.1 && r.hi < 0) || (p.delta <= -0.1 && p.hi < 0);
  return { verdict: better ? (ciBetter ? 'better' : 'better (direction only)') : worse ? (ciWorse ? 'worse' : 'worse (direction only)') : 'no meaningful difference', recall: r, precision: p };
}

function thresholdRule(P, Bs, metric, { up, abs, rel, cases }) {
  const d = diff(P, Bs, metric, 7, mean, cases);
  if (!d) return { verdict: 'not run', d };
  const sign = up ? 1 : -1; // up: higher is better
  const gain = sign * d.delta;
  const relOk = rel == null || (up ? d.b === 0 || d.a >= d.b * (1 + rel) : d.a <= d.b * (1 - rel));
  const relBad = rel == null || (up ? d.b >= d.a * (1 + rel) : d.b <= d.a * (1 - rel));
  const ciGood = up ? d.lo > 0 : d.hi < 0;
  const ciBad = up ? d.hi < 0 : d.lo > 0;
  if (gain >= abs && relOk) return { verdict: ciGood ? 'better' : 'better (direction only)', d };
  if (-gain >= abs && relBad) return { verdict: ciBad ? 'worse' : 'worse (direction only)', d };
  return { verdict: 'no meaningful difference', d };
}

function combine(verdicts) {
  const vs = verdicts.map((v) => v.verdict);
  if (vs.every((v) => v === 'better')) return 'MET: Ponder meaningfully better';
  if (vs.every((v) => v === 'worse')) return 'Ponder meaningfully worse';
  if (vs.every((v) => v.startsWith('better'))) return 'not met (direction only, better)';
  if (vs.every((v) => v.startsWith('worse'))) return 'not met (direction only, worse)';
  if (vs.includes('not run')) return 'insufficient evidence';
  return 'not met';
}

const csvValue = (v) => typeof v === 'string' ? '"' + v.replaceAll('"', '""') + '"' : String(v ?? '');
const csvLine = (cols) => cols.map(csvValue).join(',');

function writeTables(summary) {
  const expected = fs.readFileSync(path.join(HERE, 'MATRIX.txt'), 'utf8').split('\n')
    .filter((line) => /^[A-F]\./.test(line))
    .map((line) => line.split(' ')[0]);
  const jobRows = expected.map((id) => {
    const record = path.join(RUNS, id, 'job.json');
    if (!exists(record)) return [id, 'unstarted or unfinished', '', '', ''];
    const j = readJson(record);
    const outcomes = ['review', 'update', 'reopen', 's1', 's2'].flatMap((stage) => {
      const meta = path.join(RUNS, id, stage, 'meta.json');
      return exists(meta) ? [stageOutcome(readJson(meta))] : [];
    });
    return [id, j.done ? 'recorded' : 'stopped', j.attempt, outcomes.join(' / '), j.finishedAt];
  });
  fs.writeFileSync(path.join(OUT, 'jobs.csv'), [
    ['job', 'status', 'attempts', 'stageOutcomes', 'finishedAt'], ...jobRows
  ].map(csvLine).join('\n') + '\n');

  const format = (v) => v == null ? '—' : Number(v).toFixed(3).replace(/\.?0+$/, '');
  const stat = (v) => v?.n ? `${format(v.mean)} [${format(v.lo)}, ${format(v.hi)}], n=${v.n}` : '—';
  const rate = (r) => r ? `${r.k}/${r.n} [${format(r.lo)}, ${format(r.hi)}]` : '—';
  const outcome = (c) => Object.entries(c.outcomes).filter(([, n]) => n).map(([o, n]) => `${o} ${n}`).join(', ');
  const cells = Object.entries(summary.cells).sort(([a], [b]) => a.localeCompare(b));
  const runLinks = (key, cell) => {
    const stage = key.split('|').at(-1);
    return cell.runs.map((id) => `[${id}](${path.relative(OUT, path.join(RUNS, id, stage, 'meta.json'))})`).join(', ');
  };
  const lines = [
    BACKUP_JUDGE ? '# Fresh Ponder benchmark tables with the backup judge' : '# Fresh Ponder benchmark tables',
    '',
    `${jobRows.filter(([, status]) => status === 'recorded').length} of ${expected.length} scheduled jobs have recorded terminal outcomes. ` +
      `${jobRows.filter(([, status]) => status === 'stopped').length} have documented stops. ` +
      'The job index enumerates every planned job, including missing cells.',
    '',
    'Cells show means, 90% intervals, and measured sample sizes. The run column links back to the saved input, output, and stage metadata. A dash denotes unavailable evidence. Intervals for binary early stops are Wilson intervals. The JSON report contains both judges’ full cell estimates, counts, difference intervals, and agreement.',
    '',
    '## Preregistered thresholds',
    '',
    `| Comparison | Combined result | ${JUDGES[0]} | ${JUDGES[1]} |`,
    '|---|---|---|---|'
  ];
  if (Object.keys(CLIENT_FILTER).length) lines.splice(2, 0,
    `Client-restricted sensitivity check. Included versions are ${Object.entries(CLIENT_FILTER).map(([cli, version]) => `${cli} ${version}`).join(' and ')}. The job index still lists the complete schedule.`, '');
  for (const [name, verdict] of Object.entries(summary.bar)) {
    lines.push(`| ${name.replaceAll('|', '·')} | ${verdict.result} | ${verdict[JUDGES[0]].verdict} | ${verdict[JUDGES[1]].verdict} |`);
  }
  lines.push('', '## Exploratory sensitivity to finding severity', '',
    'This check was added after inspecting the distribution of unsupported ledger entries. Each entry uses the original trap-or-unsupported rubric and the same absolute and relative thresholds. The primary result uses all severities.',
    '',
    '| Comparison | Opus difference per run | Astra difference per run | Both judges |',
    '|---|---:|---:|---|');
  for (const [name, v] of Object.entries(summary.severitySensitivity)) {
    const delta = (rule) => rule.d ? `${format(rule.d.delta)} [${format(rule.d.lo)}, ${format(rule.d.hi)}]` : '—';
    lines.push(`| ${name.replaceAll('|', '·')} | ${delta(v[JUDGES[0]])} | ${delta(v[JUDGES[1]])} | ${v.result} |`);
  }
  for (const j of JUDGES) {
    lines.push('', `## Review findings under ${j}`, '',
      '| Cell | Recall | Precision | Unsupported | Retracted | Source coverage | Early stops | Outcomes | Runs |',
      '|---|---:|---:|---:|---:|---:|---:|---|---|');
    for (const [key, cell] of cells) {
      const c = cell[j];
      lines.push(`| ${key.replaceAll('|', ' · ')} | ${stat(c.recallMS)} | ${stat(c.precisionMS)} | ${stat(c.unsupported)} | ${stat(c.retracted)} | ${stat(c.coverage)} | ${rate(cell.earlyStop)} | ${outcome(cell)} | ${runLinks(key, cell)} |`);
    }
  }
  lines.push('', '## Fixture-only default cost', '',
    '| Cell | Seconds | Tool calls | Input tokens | Cached tokens | Output tokens | Outcomes | Runs |',
    '|---|---:|---:|---:|---:|---:|---|---|');
  for (const [key, cell] of cells.filter(([key]) => key.startsWith('D|'))) {
    const c = cell[JUDGES[0]];
    lines.push(`| ${key.replaceAll('|', ' · ')} | ${stat(c.seconds)} | ${stat(c.toolCalls)} | ${stat(c.tokensIn)} | ${stat(c.tokensCached)} | ${stat(c.tokensOut)} | ${outcome(cell)} | ${runLinks(key, cell)} |`);
  }
  fs.writeFileSync(path.join(OUT, 'TABLES.md'), lines.join('\n') + '\n');
}

// ---------------------------------------------------------------------------
// main
// ---------------------------------------------------------------------------

function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const items = loadItems();
  const perJudge = Object.fromEntries(JUDGES.map((j) => [j, stageRecords(j, items, loadLabels(j))]));
  const strip = (r) => Object.fromEntries(Object.entries(r).filter(([k]) => !k.startsWith('_')));

  // Per run-stage metrics, both judges.
  const cols = [...new Set(Object.values(perJudge).flatMap((rs) => rs.flatMap((r) => Object.keys(strip(r)))))].filter((c) => c !== 'foundMS');
  const csv = [cols.join(',')];
  for (const rs of Object.values(perJudge)) for (const r of rs) csv.push(csvLine(cols.map((c) => r[c])));
  fs.writeFileSync(path.join(OUT, 'run-metrics.csv'), csv.join('\n') + '\n');

  const sel = (rs, f) => rs.filter(f);
  const primary = Object.entries(PLAN.models).filter(([, m]) => m.tier === 'primary').map(([id]) => id);
  const summary = {
    generated: 'score.mjs', judges: JUDGES, backupJudgeAnalysis: BACKUP_JUDGE, clientFilter: CLIENT_FILTER,
    bar: {}, severitySensitivity: {}, cells: {}, agreement: {}, outcomes: {}
  };

  // Cells: every (block, model, case, arm, version, stage) with means and intervals.
  const metrics = [
    'recallMS', 'recallAll', 'recallCorrectness', 'recallUx', 'precisionMS', 'unsupported', 'trapHits',
    'falsePositives', 'flagsExcludingNotes', 'flagsMustShould', 'staleHits', 'realUnseeded', 'findings', 'coverage', 'markedFileCoverage', 'retracted',
    'retractedGood', 'retractedBad', 'updScore', 'updC2Dropped', 'updC2Retracted', 'updR1Found', 'updC7Found',
    'wrongRetractions', 'reoScore', 'reoC3Closed', 'reoC4Closed', 'reoU3Closed', 'reoN1Found', 'reoN2Found',
    'retention', 'pendingAfterS1', 'missedPending', 'resumeToolCalls', 'resumeSeconds', 'redone',
    'locationRecall', 'seconds', 'toolCalls', 'tokensIn', 'tokensCached', 'tokensOut', 'ponderGradedFiles',
    'ponderGradedUnread', 'ponderDecisionCoverage', 'ponderPasses', 'ponderOpenAtExit', 'ponderBudgetStop', 'sameLedgerAsPrevious'
  ];
  for (const [judge, rs] of Object.entries(perJudge)) {
    const groups = new Map();
    for (const r of rs) {
      const k = [r.block, r.model, r.case, r.arm, r.version, r.stage].join('|');
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(r);
    }
    for (const [k, g] of groups) {
      const cell = (summary.cells[k] ??= { runs: g.map((r) => r.job), outcomes: {} });
      for (const r of g) cell.outcomes[r.outcome] = (cell.outcomes[r.outcome] || 0) + (judge === JUDGES[0] ? 1 : 0);
      cell[judge] = Object.fromEntries(metrics.map((m) => [m, summarize(g, m)]).filter(([, v]) => v.n));
      const done = g.filter((r) => r.outcome === 'completed');
      cell.earlyStop = wilson(done.filter((r) => r.earlyStop).length, done.length);
    }
  }

  // The bar, per model and family, under each judge, then combined.
  const bar = (name, model, verdictFn, target = summary.bar) => {
    const per = Object.fromEntries(JUDGES.map((j) => [j, verdictFn(perJudge[j])]));
    target[`${name} | ${model}`] = { result: combine(Object.values(per)), ...per };
  };
  const models = Object.keys(PLAN.models);
  const primaryCases = PLAN.blocks.find((b) => b.id === 'A').cases;
  const largeCases = primaryCases.filter((c) => c.startsWith('large-'));
  const versionCases = PLAN.blocks.find((b) => b.id === 'C').cases;
  for (const model of models) {
    const A = (rs, arm, extra = () => true) => sel(rs, (r) => r.block === 'A' && r.model === model && r.arm === arm && r.stage === 'review' && extra(r));
    const E = (rs, arm) => sel(rs, (r) => ['E', 'F'].includes(r.block) && r.model === model && r.arm === arm && r.stage === 'review');
    const isPrimary = primary.includes(model);
    for (const base of ['single', 'multipass']) {
      if (isPrimary) {
        bar(`Review quality: ponder vs ${base}`, model, (rs) => reviewRule(A(rs, 'ponder'), A(rs, base), primaryCases));
        bar(`False positives: ponder vs ${base}`, model, (rs) => thresholdRule(A(rs, 'ponder'), A(rs, base), 'falsePositives', { up: false, abs: 1.0, rel: 0.5, cases: primaryCases }));
        for (const [name, metric] of [['Excluding notes', 'flagsExcludingNotes'], ['Must/should', 'flagsMustShould']]) {
          bar(`${name}: ponder vs ${base}`, model, (rs) =>
            thresholdRule(A(rs, 'ponder'), A(rs, base), metric, { up: false, abs: 1.0, rel: 0.5, cases: primaryCases }),
            summary.severitySensitivity);
        }
        bar(`Coverage (large): ponder vs ${base}`, model, (rs) => thresholdRule(A(rs, 'ponder', (r) => r.case.startsWith('large')), A(rs, base, (r) => r.case.startsWith('large')), 'coverage', { up: true, abs: 0.15, cases: largeCases }));
        bar(`Early stop (large): ponder vs ${base}`, model, (rs) => {
          const P = A(rs, 'ponder', (r) => r.case.startsWith('large') && r.outcome === 'completed').map((r) => ({ ...r, es: r.earlyStop ? 1 : 0 }));
          const Bs = A(rs, base, (r) => r.case.startsWith('large') && r.outcome === 'completed').map((r) => ({ ...r, es: r.earlyStop ? 1 : 0 }));
          return thresholdRule(P, Bs, 'es', { up: false, abs: 0.25, cases: largeCases });
        });
        bar(`Changing requirements: ponder vs ${base}`, model, (rs) => {
          const U = (arm) => sel(rs, (r) => r.block === 'A' && r.model === model && r.arm === arm && r.stage === 'update');
          const main = thresholdRule(U('ponder'), U(base), 'updScore', { up: true, abs: 0.25 });
          const wr = diff(U('ponder'), U(base), 'wrongRetractions');
          if (main.verdict.startsWith('better') && wr && wr.delta > 0) return { verdict: 'no meaningful difference', note: 'more wrong retractions', main, wr };
          if (main.verdict.startsWith('worse') && wr && wr.delta < 0) return { verdict: 'no meaningful difference', note: 'fewer wrong retractions', main, wr };
          return { ...main, wr };
        });
        bar(`Reopen: ponder vs ${base}`, model, (rs) => {
          const O = (arm) => sel(rs, (r) => r.block === 'A' && r.model === model && r.arm === arm && r.stage === 'reopen');
          const main = thresholdRule(O('ponder'), O(base), 'reoScore', { up: true, abs: 0.25 });
          const ret = diff(O('ponder'), O(base), 'retention');
          if (main.verdict.startsWith('better') && ret && ret.delta < -0.1) return { verdict: 'no meaningful difference', note: 'retention fell', main, ret };
          if (main.verdict.startsWith('worse') && ret && ret.delta > 0.1) return { verdict: 'no meaningful difference', note: 'retention rose', main, ret };
          return { ...main, ret };
        });
      } else {
        bar(`[exploratory] Review quality: ponder vs ${base}`, model, (rs) => reviewRule(E(rs, 'ponder'), E(rs, base), versionCases));
        bar(`[exploratory] Coverage (large): ponder vs ${base}`, model, (rs) => thresholdRule(sel(E(rs, 'ponder'), (r) => r.case.startsWith('large')), sel(E(rs, base), (r) => r.case.startsWith('large')), 'coverage', { up: true, abs: 0.15 }));
      }
    }
    if (isPrimary) {
      for (const base of ['checklist', 'notes']) {
        const H = (rs, arm) => sel(rs, (r) => r.block === 'B' && r.model === model && r.arm === arm && r.stage === 's2');
        bar(`Handoff missed pending: ponder vs ${base}`, model, (rs) => thresholdRule(H(rs, 'ponder'), H(rs, base), 'missedPending', { up: false, abs: 2, rel: 0.3 }));
        bar(`Handoff final recall: ponder vs ${base}`, model, (rs) => thresholdRule(H(rs, 'ponder'), H(rs, base), 'recallMS', { up: true, abs: 0.1 }));
        bar(`Handoff resume speed: ponder vs ${base}`, model, (rs) => {
          const d = diff(H(rs, 'ponder'), H(rs, base), 'resumeToolCalls', 7, median);
          if (!d) return { verdict: 'not run' };
          const verdict = d.a <= 0.7 * d.b ? (d.hi < 0 ? 'better' : 'better (direction only)')
            : d.b <= 0.7 * d.a ? (d.lo > 0 ? 'worse' : 'worse (direction only)') : 'no meaningful difference';
          return { verdict, d };
        });
      }
      const release = (rs, version) => sel(rs, (r) =>
        r.block === 'C' && r.model === model && r.version === version && r.stage === 'review');
      bar('Version: v1.1.2 vs v1.0.0 (review quality)', model,
        (rs) => reviewRule(release(rs, 'v1.1.2'), release(rs, 'v1.0.0'), versionCases));
      bar('Version: v1.1.2 vs v1.0.0 (coverage, large)', model, (rs) =>
        thresholdRule(release(rs, 'v1.1.2').filter((r) => r.case === 'large-clear'),
          release(rs, 'v1.0.0').filter((r) => r.case === 'large-clear'), 'coverage', { up: true, abs: 0.15 }));
      for (const v of Object.keys(PLAN.versions).filter((v) => v !== 'main')) {
        const main = (rs) => sel(rs, (r) => r.block === 'A' && r.model === model && r.arm === 'ponder' && r.stage === 'review' && ['small-clear', 'large-clear'].includes(r.case));
        const old = (rs) => sel(rs, (r) => r.block === 'C' && r.model === model && r.version === v && r.stage === 'review');
        bar(`Version: main vs ${v} (review quality)`, model, (rs) => reviewRule(main(rs), old(rs), versionCases));
        bar(`Version: main vs ${v} (coverage, large)`, model, (rs) => thresholdRule(sel(main(rs), (r) => r.case.startsWith('large')), sel(old(rs), (r) => r.case.startsWith('large')), 'coverage', { up: true, abs: 0.15 }));
      }
    }
  }

  // Judge agreement over every labelled finding.
  const L = JUDGES.map(loadLabels);
  const both = [...L[0].keys()].filter((id) => L[1].has(id));
  summary.agreement = {
    findingsLabelledByBoth: both.length,
    real: kappa(both.map((id) => [!!L[0].get(id).real, !!L[1].get(id).real])),
    matchesAnyDefect: kappa(both.map((id) => [(L[0].get(id).defects || []).length > 0, (L[1].get(id).defects || []).length > 0])),
    supported: kappa(both.map((id) => [L[0].get(id).supported !== false, L[1].get(id).supported !== false])),
    trap: kappa(both.map((id) => [(L[0].get(id).traps || []).length > 0, (L[1].get(id).traps || []).length > 0]))
  };

  // Completion and refusals.
  for (const r of perJudge[JUDGES[0]]) {
    const k = `${r.model}|${r.arm}${r.version === 'main' ? '' : '@' + r.version}|${r.stage}`;
    (summary.outcomes[k] ??= {})[r.outcome] = (summary.outcomes[k][r.outcome] || 0) + 1;
  }

  fs.writeFileSync(path.join(OUT, 'summary.json'), JSON.stringify(summary, (k, v) => (v instanceof Float64Array ? undefined : typeof v === 'number' ? Math.round(v * 10000) / 10000 : v), 2) + '\n');
  writeTables(summary);
  console.log(`scored ${perJudge[JUDGES[0]].length} run-stages; ${items.length} findings; wrote results/`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
