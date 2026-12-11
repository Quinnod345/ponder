#!/usr/bin/env node
// Blind judging, as PREREG.md describes.
//
//   node studies/fresh-2026-12/judge.mjs --prepare        pool, dedupe, anonymise and batch every finding
//   node studies/fresh-2026-12/judge.mjs --run <judge>    label every batch with one judge (resumable)
//
// Judges: claude-opus-5-5 (Claude Code CLI) and gpt-6.2-astra (Codex CLI), high effort, no tools.
// A judge sees the requirements in force at that stage, the cited file with line numbers, the
// answer-key items for that stage and the findings. It never sees the model, arm, version or run.

import { spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const RUNS = process.env.BENCH_RUNS || path.join(HERE, 'runs');
const OUT = process.env.BENCH_JUDGING || path.join(HERE, 'judging');
const FIX = path.join(HERE, 'fixtures');
const KEY = JSON.parse(fs.readFileSync(path.join(HERE, 'answer-key.json'), 'utf8'));
const CHUNK = 25;
const SEED = 4242;
const JUDGES = {
  'claude-opus-5-5': { cli: 'claude', width: 4 },
  'gpt-6.2-astra': { cli: 'codex', width: 3 }
};

const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const writeJson = (p, v) => {
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, JSON.stringify(v, null, 2) + '\n');
};
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');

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
          const body = { title: String(f.title ?? ''), detail: String(f.detail ?? f.description ?? ''), file: String(f.file ?? f.location ?? (f.evidence || []).join(', ')), recommendation: String(f.recommendation ?? '') };
          items.push({ job, stage, source: src.replace('.json', ''), index: i, stageFixture: sf, severity: String(f.severity ?? '').toLowerCase(), dedupe: sha(`${job}|${stage}|${sf}|${body.title}|${body.detail}|${body.file}`), body });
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
  const src = batch.file !== '(none)' ? fileText(batch.stageFixture, batch.file) : null;
  const items = [
    ...key.defects.map((d) => `- ${d.id} (defect, ${d.file}:${d.line}): ${d.title}`),
    ...key.traps.map((t) => `- ${t.id} (TRAP: correct code that looks wrong, ${t.file}:${t.line}): ${t.title}`),
    ...key.gone.map((g) => `- ${g.id} (NO LONGER APPLIES: ${g.why === 'fixed' ? 'fixed in the current code' : 'the requirement changed, so this is now correct behaviour'})`)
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
    src ? `## The file most findings below cite: ${batch.file}\n\n${numbered(src)}` : '## These findings cite no file in the codebase.',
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
        ? ['claude', ['-p', '--safe-mode', '--strict-mcp-config', '--model', judge, '--effort', 'high', '--tools', '', '--output-format', 'json']]
        : ['codex', ['exec', '--ignore-user-config', '--skip-git-repo-check', '--json', '-m', judge, '-c', 'model_reasoning_effort="high"', '-c', 'web_search="disabled"', '-s', 'read-only', '-C', workdir, '-']];
    const child = spawn(argv[0], argv[1], { cwd: workdir, stdio: ['pipe', 'pipe', 'pipe'] });
    let out = '';
    let err = '';
    child.stdout.on('data', (d) => (out += d));
    child.stderr.on('data', (d) => (err += d));
    const timer = setTimeout(() => child.kill('SIGKILL'), 20 * 60 * 1000);
    child.on('close', (code) => {
      clearTimeout(timer);
      let text = '';
      let usage = null;
      if (cli === 'claude') {
        try {
          const j = JSON.parse(out);
          text = j.result || '';
          usage = j.usage;
        } catch {}
      } else {
        for (const line of out.split('\n')) {
          try {
            const e = JSON.parse(line);
            if (e.type === 'item.completed' && e.item?.type === 'agent_message') text = e.item.text;
            if (e.type === 'turn.completed') usage = e.usage;
          } catch {}
        }
      }
      resolve({ code, text, usage, err: err.slice(-2000) });
    });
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

async function run(judge) {
  const { batches } = readJson(path.join(OUT, 'batches.json'));
  const dir = path.join(OUT, `labels-${judge}`);
  const workdir = path.join(OUT, '.empty');
  fs.mkdirSync(dir, { recursive: true });
  fs.mkdirSync(workdir, { recursive: true });
  const queue = batches.filter((b) => !fs.existsSync(path.join(dir, `${b.id}.json`)));
  console.log(`${judge}: ${queue.length} of ${batches.length} batches to label`);
  await Promise.all(
    Array.from({ length: JUDGES[judge].width }, async () => {
      for (let b = queue.shift(); b; b = queue.shift()) {
        const prompt = judgePrompt(b);
        let labels = null;
        let last;
        for (let attempt = 1; attempt <= 2 && !labels; attempt++) {
          last = await runCli(judge, prompt, workdir);
          const parsed = parseLabels(last.text);
          const ids = new Set(b.findings.map((f) => f.id));
          if (parsed && b.findings.every((f) => parsed.some((l) => l.id === f.id))) labels = parsed.filter((l) => ids.has(l.id));
        }
        if (!labels) {
          console.log(`${b.id}: no complete labels (${last.code}) ${last.err.slice(-300)}`);
          if (/usage limit|rate limit|hit your limit/i.test(last.err + last.text)) {
            console.log(`${judge}: usage limit, stopping`);
            return;
          }
          continue;
        }
        writeJson(path.join(dir, `${b.id}.json`), { batch: b.id, judge, promptSha: sha(prompt).slice(0, 16), usage: last.usage, labels });
        console.log(`${new Date().toISOString().slice(11, 19)} ${judge} ${b.id} ${labels.length} labels`);
      }
    })
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--prepare')) prepare();
  const j = process.argv.includes('--run') ? process.argv[process.argv.indexOf('--run') + 1] : null;
  if (j) await run(j);
}
