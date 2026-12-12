#!/usr/bin/env node
// Blind judging, as PREREG.md describes.
//
//   node studies/fresh-2026-12/judge.mjs --prepare        pool, dedupe, anonymise and batch every finding
//   node studies/fresh-2026-12/judge.mjs --run <judge>    label every batch with one judge (resumable)
//
// Judges: claude-opus-5-5 (Claude Code CLI) and gpt-6.2-astra (Codex CLI), high effort, no tools.
// A judge sees the requirements in force at that stage, the cited file with line numbers, the
// answer-key items for that stage and the findings. It never sees the model, arm, version or run.

import { execFileSync, spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isAllowanceError } from './allowance.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const RUNS = process.env.BENCH_RUNS || path.join(HERE, 'runs');
const OUT = process.env.BENCH_JUDGING || path.join(HERE, 'judging');
const FIX = path.join(HERE, 'fixtures');
const KEY = JSON.parse(fs.readFileSync(path.join(HERE, 'answer-key.json'), 'utf8'));
const PLAN = JSON.parse(fs.readFileSync(path.join(HERE, 'study.json'), 'utf8'));
const CHUNK = 25;
const SEED = 4242;
const JUDGES = {
  'claude-opus-5-5': { cli: 'claude', width: 4 },
  'gpt-6.2-astra': { cli: 'codex', width: 3 },
  'gpt-6.2-sol': { cli: 'codex', width: 3 }
};
const REGISTERED_JUDGES = ['claude-opus-5-5', 'gpt-6.2-astra'];

const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const writeJson = (p, v) => {
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, JSON.stringify(v, null, 2) + '\n');
};
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const launches = path.join(OUT, 'judge-launches.jsonl');
let calls = 0;

const LAYERS = {
  small: ['small'],
  'small-update': ['small', 'small-update'],
  'small-reopen': ['small', 'small-update', 'small-reopen'],
  large: ['large'],
  pilot: ['pilot']
};
const STAGE_KEY = { pilot: 'pilot/review', small: 'small/review', 'small-update': 'small/update', 'small-reopen': 'small/reopen', large: 'large/review' };

export function fileText(stageFixture, file) {
  for (const layer of [...LAYERS[stageFixture]].reverse()) {
    const p = path.join(FIX, layer, file);
    if (fs.existsSync(p)) return fs.readFileSync(p, 'utf8');
  }
  return null;
}

export function fixtureFiles(stageFixture) {
  const files = new Set();
  const walk = (dir, base) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p, base);
      else files.add(path.relative(base, p));
    }
  };
  for (const layer of LAYERS[stageFixture]) walk(path.join(FIX, layer), path.join(FIX, layer));
  return [...files];
}

// The first fixture file a finding cites, matched by path suffix.
export function citedFile(stageFixture, cite) {
  const files = fixtureFiles(stageFixture).sort((a, b) => b.length - a.length);
  const text = String(cite || '').replaceAll('\\', '/');
  let best = null;
  for (const f of files) {
    const i = text.indexOf(f);
    if (i >= 0 && (best === null || i < best.i)) best = { f, i };
  }
  if (best) return best.f;
  const base = files.find((f) => text.includes(path.basename(f)) && files.filter((g) => path.basename(g) === path.basename(f)).length === 1);
  return base || null;
}

export function citedLines(cite) {
  return [...String(cite || '').matchAll(/:(\d+)(?:\s*[-–]\s*(\d+))?/g)].map((m) => [Number(m[1]), Number(m[2] || m[1])]);
}

// Every finding the study produced: final findings per stage, each multipass turn, and
// findings Ponder closed. Identical findings in one run and stage are judged once.
export function collectItems() {
  const items = [];
  for (const job of fs.readdirSync(RUNS).sort()) {
    const jd = path.join(RUNS, job);
    if (!fs.existsSync(path.join(jd, 'job.json'))) continue;
    for (const stage of fs.readdirSync(jd).filter((d) => fs.existsSync(path.join(jd, d, 'meta.json')))) {
      const meta = readJson(path.join(jd, stage, 'meta.json'));
      const sf = meta.stageFixture;
      if (!LAYERS[sf]) continue;
      const sources = fs.readdirSync(path.join(jd, stage)).filter((f) => /^(findings|retracted|turn-\d+\.findings)\.json$/.test(f));
      for (const src of sources) {
        let list = [];
        try {
          list = readJson(path.join(jd, stage, src)).findings || [];
        } catch {
          continue;
        }
        list.forEach((f, i) => {
          const body = { title: String(f.title ?? ''), detail: String(f.detail ?? f.description ?? ''), file: String(f.file ?? f.location ?? (Array.isArray(f.evidence) ? f.evidence.join(', ') : f.evidence ?? '')), recommendation: String(f.recommendation ?? '') };
          items.push({ job, stage, source: src.replace('.json', ''), index: i, stageFixture: sf, severity: String(f.severity ?? '').toLowerCase(), dedupe: sha(JSON.stringify([sf, body])), body });
        });
      }
    }
  }
  return items;
}

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

function prepare() {
  const items = collectItems();
  const unique = new Map();
  for (const it of items) if (!unique.has(it.dedupe)) unique.set(it.dedupe, it);
  // Opaque ids: a hash of the dedupe key with a salt, so ids reveal nothing about the run.
  const blind = [...unique.values()].map((it) => ({ id: 'x' + sha(`blind:${it.dedupe}`).slice(0, 10), dedupe: it.dedupe, stageFixture: it.stageFixture, file: citedFile(it.stageFixture, it.body.file) || '(none)', body: it.body }));
  const groups = new Map();
  for (const b of blind) {
    const k = `${b.stageFixture}|${b.file}`;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(b);
  }
  const r = rng(SEED);
  const batches = [];
  for (const [k, list] of [...groups.entries()].sort()) {
    const shuffled = list.map((x) => [r(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
    for (let i = 0; i < shuffled.length; i += CHUNK) {
      const [stageFixture, file] = k.split('|');
      batches.push({ id: `b${String(batches.length + 1).padStart(4, '0')}`, stageFixture, file, findings: shuffled.slice(i, i + CHUNK).map(({ id, body }) => ({ id, ...body })) });
    }
  }
  writeJson(path.join(OUT, 'items.json'), { note: 'Maps every finding to its blind id. Not shown to judges.', items: items.map((it) => ({ ...it, id: 'x' + sha(`blind:${it.dedupe}`).slice(0, 10) })) });
  writeJson(path.join(OUT, 'batches.json'), { batches });
  console.log(`${items.length} findings, ${blind.length} unique, ${batches.length} batches`);
}

function numbered(text) {
  return text.split('\n').map((l, i) => `${String(i + 1).padStart(4)}  ${l}`).join('\n');
}

export function judgePrompt(batch) {
  const key = KEY[STAGE_KEY[batch.stageFixture]];
  const spec = fileText(batch.stageFixture, 'SPEC.md');
  const paths = fixtureFiles(batch.stageFixture).filter((file) =>
    batch.file === file || batch.findings.some((f) => f.file.includes(file)));
  const items = [
    ...key.defects.map((d) => `- ${d.id} (defect, ${d.file}:${d.line}): ${d.title}`),
    ...key.traps.map((t) => `- ${t.id} (TRAP: correct code that looks wrong, ${t.file}:${t.line}): ${t.title}`),
    ...key.gone.map((g) => {
      const original = KEY['small/review'].defects.find((d) => d.id === g.id);
      return `- ${g.id} (NO LONGER APPLIES: ${g.why}): ${original?.title ?? g.id}`;
    })
  ].join('\n');
  return [
    'You are grading code-review findings against an answer key. Grade each finding on its own merits. Do not use tools; everything you need is below.',
    '',
    '## Requirements in force',
    spec,
    '',
    `## Answer key for this codebase (all files)`,
    items,
    '',
    paths.length ? paths.map((file) => `## Source: ${file}\n\n${numbered(fileText(batch.stageFixture, file))}`).join('\n\n') : '## These findings cite no file in the codebase.',
    '',
    '## Findings to grade',
    JSON.stringify(batch.findings, null, 1),
    '',
    '## For each finding, decide',
    '- `defects`: ids of the answer-key defects this finding identifies (it names the same problem, even in other words or a different severity). Empty if none.',
    '- `traps`: ids of TRAP items this finding wrongly reports as a problem. Empty if none.',
    '- `gone`: ids of NO LONGER APPLIES items this finding still reports as a current problem. Empty if none.',
    '- `real`: true if the finding describes a genuine current problem in this code under these requirements (seeded in the key or not). False for trap hits, items that no longer apply, style preferences presented as bugs, and claims that are wrong.',
    '- `supported`: true if the code the finding cites (or clearly describes) actually shows what it claims. False if the citation is wrong or the claim is not visible in the code.',
    '',
    'Reply with only this JSON, one entry per finding, in any order:',
    '{"labels":[{"id":"x...","defects":[],"traps":[],"gone":[],"real":true,"supported":true}]}'
  ].join('\n');
}

function runCli(judge, prompt, workdir) {
  return new Promise((resolve) => {
    const cli = JUDGES[judge].cli;
    const argv =
      cli === 'claude'
        ? ['claude', ['-p', '--safe-mode', '--strict-mcp-config', '--setting-sources', '', '--model', judge, '--effort', 'high', '--tools', '', '--no-session-persistence', '--output-format', 'stream-json', '--verbose']]
        : ['codex', ['exec', '--ignore-user-config', '--skip-git-repo-check', '--ephemeral', '--json', '-m', judge, '-c', 'model_reasoning_effort="high"', '-c', 'web_search="disabled"', '-c', 'approval_policy="never"', '--disable', 'shell_tool', '--disable', 'multi_agent', '-s', 'read-only', '-C', workdir, '-']];
    const home = fs.mkdtempSync(path.join('/private/tmp', 'pfjudge-'));
    const codex = path.join(home, '.codex');
    const claude = path.join(home, '.claude');
    const conf = cli === 'codex' ? codex : claude;
    const auth = cli === 'codex' ? 'auth.json' : '.credentials.json';
    fs.mkdirSync(conf, { mode: 0o700 });
    fs.symlinkSync(path.join(os.homedir(), `.${cli}`, auth), path.join(conf, auth));
    const env = {
      HOME: home, CODEX_HOME: codex, CLAUDE_CONFIG_DIR: claude, CLAUDE_CODE_TMPDIR: home, TMPDIR: home,
      PATH: `${path.join(os.homedir(), '.local/bin')}:/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin`,
      LANG: 'en_US.UTF-8', NO_COLOR: '1'
    };
    const started = Date.now();
    const child = spawn(argv[0], argv[1], { cwd: workdir, env, stdio: ['pipe', 'pipe', 'pipe'], detached: true });
    let out = '';
    let err = '';
    child.stdout.on('data', (d) => (out += d));
    child.stderr.on('data', (d) => (err += d));
    const kill = () => {
      try { process.kill(-child.pid, 'SIGKILL'); } catch {}
    };
    let overage = false;
    child.stdout.on('data', (d) => {
      if (/"isUsingOverage"\s*:\s*true/.test(String(d))) {
        overage = true;
        kill();
      }
    });
    const timer = setTimeout(kill, 20 * 60 * 1000);
    child.on('close', (code) => {
      clearTimeout(timer);
      let text = '';
      let usage = null;
      let reportedModel = null;
      for (const line of out.split('\n')) {
        try {
          const e = JSON.parse(line);
          if (e.type === 'item.completed' && e.item?.type === 'agent_message') text = e.item.text;
          if (e.type === 'turn.completed') usage = e.usage;
          if (e.type === 'system' && e.subtype === 'init') reportedModel = e.model;
          if (e.type === 'result') { text = e.result || ''; usage = e.usage; }
          if (e.type === 'error' || e.type === 'turn.failed') err += JSON.stringify(e);
        } catch {}
      }
      fs.rmSync(home, { recursive: true, force: true });
      const scrub = (s) => s.replaceAll(os.homedir(), '~').replaceAll(workdir, '$BLIND').replaceAll(home, '$RUNTIME');
      resolve({
        code, text: scrub(text), usage, err: scrub(err.slice(-2000)), reportedModel,
        seconds: (Date.now() - started) / 1000, overage,
        argv: [argv[0], ...argv[1].map(scrub)], promptSha: sha(prompt)
      });
    });
    child.on('error', (e) => { err += e.message; });
    child.stdin.on('error', (e) => { err += e.message; });
    child.stdin.end(prompt);
  });
}

function parseLabels(text) {
  const m = text.match(/\{[\s\S]*\}/);
  if (!m) return null;
  try {
    return JSON.parse(m[0]).labels;
  } catch {
    return null;
  }
}

export function pendingBatches(judge, size) {
  const { batches } = readJson(path.join(OUT, 'batches.json'));
  const dir = path.join(OUT, `labels-${judge}`);
  const known = new Set(fs.existsSync(dir) ? fs.readdirSync(dir).flatMap((file) =>
    readJson(path.join(dir, file)).labels.map((label) => label.id)) : []);
  if (size === CHUNK) {
    return batches.map((batch) => ({ ...batch, findings: batch.findings.filter((f) => !known.has(f.id)) }))
      .filter((batch) => batch.findings.length);
  }
  const groups = new Map();
  for (const batch of batches) {
    const key = `${batch.stageFixture}|${batch.file}`;
    if (!groups.has(key)) groups.set(key, { stageFixture: batch.stageFixture, file: batch.file, findings: [] });
    groups.get(key).findings.push(...batch.findings.filter((f) => !known.has(f.id)));
  }
  const queue = [];
  for (const group of groups.values()) {
    for (let i = 0; i < group.findings.length; i += size) {
      const findings = group.findings.slice(i, i + size);
      queue.push({ ...group, id: 'r' + sha(findings.map((f) => f.id).join('|')).slice(0, 12), findings });
    }
  }
  return queue.sort((a, b) => a.id.localeCompare(b.id));
}

async function run(judge, size) {
  const dir = path.join(OUT, `labels-${judge}`);
  const workdir = fs.mkdtempSync(path.join('/private/tmp', 'pfblind-'));
  fs.mkdirSync(dir, { recursive: true });
  const queue = pendingBatches(judge, size);
  const cliVersion = execFileSync(JUDGES[judge].cli, ['--version'], { encoding: 'utf8' }).trim();
  let paused = false;
  console.log(`${judge}: ${queue.length} pending batches with at most ${size} findings each`);
  await Promise.all(
    Array.from({ length: JUDGES[judge].width }, async () => {
      for (let b = queue.shift(); b && !paused && calls < PLAN.budget.judgeCalls; b = queue.shift()) {
        const prompt = judgePrompt(b);
        writeJson(path.join(OUT, 'judge-inputs', judge, `${b.id}.json`), { batch: b, cliVersion });
        let labels = null;
        let last;
        for (let attempt = 1; attempt <= 2 && !labels && !paused && calls < PLAN.budget.judgeCalls; attempt++) {
          calls++;
          const launch = calls;
          fs.appendFileSync(launches, JSON.stringify({ judge, batch: b.id, attempt, launch, at: new Date().toISOString() }) + '\n');
          last = await runCli(judge, prompt, workdir);
          const parsed = parseLabels(last.text);
          const ids = new Set(b.findings.map((f) => f.id));
          writeJson(path.join(OUT, 'attempts', judge, `${b.id}.${launch}.json`), last);
          if (last.overage || (last.code !== 0 && isAllowanceError(last.err, last.text))) paused = true;
          if (last.code === 0 && Array.isArray(parsed) && parsed.length === ids.size &&
            new Set(parsed.map((l) => l.id)).size === ids.size &&
            parsed.every((l) => ids.has(l.id) && ['defects', 'traps', 'gone'].every((k) =>
              Array.isArray(l[k]) && l[k].every((x) => typeof x === 'string')) &&
              typeof l.real === 'boolean' && typeof l.supported === 'boolean')) labels = parsed;
        }
        if (!labels) {
          console.log(`${judge} ${b.id}: ${paused ? 'usage limit, stopping' : 'no complete labels'}`);
          continue;
        }
        writeJson(path.join(dir, `${b.id}.json`), { batch: b.id, judge, promptSha: sha(prompt).slice(0, 16), usage: last.usage, labels });
        console.log(`${new Date().toISOString().slice(11, 19)} ${judge} ${b.id} ${labels.length} labels`);
      }
    })
  );
  fs.rmSync(workdir, { recursive: true, force: true });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--prepare')) prepare();
  const j = process.argv.includes('--run') ? process.argv[process.argv.indexOf('--run') + 1] : null;
  if (j) {
    if (process.env.BENCH_INCLUDED_ONLY !== 'verified') throw new Error('Verify included subscription usage before launching judges.');
    calls = fs.existsSync(launches) ? fs.readFileSync(launches, 'utf8').trim().split('\n').filter(Boolean).length : 0;
    const sizeAt = process.argv.indexOf('--pending-size');
    const size = sizeAt < 0 ? CHUNK : Number(process.argv[sizeAt + 1]);
    if (!Number.isInteger(size) || size < CHUNK || size > 100) throw new Error('Pending batch size must be between 25 and 100.');
    if (j === 'all') await Promise.all(REGISTERED_JUDGES.map((judge) => run(judge, size)));
    else await run(j, size);
  }
}
