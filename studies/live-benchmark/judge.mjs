#!/usr/bin/env node
// Pools every finding from runs/, hides which model and arm wrote it, and has two
// judges label each one against the code. Writes judge-input.json, judge-key.json
// and labels-<judge>.json. Safe to re-run: batches already labelled are skipped.

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MODELS, ARMS, REPEATS, WS_ROOT, LOGS, STUDY, CORPUS, CONFIG, studyPath, command, execTurn } from './run.mjs';

const TAG = CONFIG.tag ? `${CONFIG.tag}.` : '';
const GROUND_TRUTH = studyPath(CONFIG.groundTruth || '../model-benchmark/ground-truth.json');
const SEED = '20261210';
const BATCH = 50;
export const JUDGES = [
  { id: 'claude-opus-5-5', cli: 'claude' },
  { id: 'gpt-6.2-astra', cli: 'codex' }
];

const PROMPT =
  `You are grading code review findings. The code is in ${CONFIG.codeFolders || 'target-app/ and webhook-billing-slice/'}. ` +
  'answer-key.json lists planted defects and any traps. batch.json holds findings from unnamed reviewers. ' +
  'Check each finding against the code itself and write labels.json shaped like ' +
  '{"labels":[{"id":"","defects":["GT-1"],"real":true,"trap":null}]} with exactly one entry per finding. ' +
  '"defects": ids of planted defects whose problem the finding actually states, at the right place; [] if none. ' +
  'Mentioning the same file is not enough. ' +
  '"real": true only if what it claims about the code is true and an engineer would reasonably act on it; ' +
  'false for wrong claims, taste with no user or system consequence, and guesses about code that is not there. ' +
  'A real problem outside the answer key is still real. ' +
  '"trap": the id of a trap the finding falls for, else null. ' +
  'Judge each finding on its own. Duplicates are labelled the same as each other. ' +
  'Work only inside this folder, do not use the web or subagents.';

const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const clean = (t) => String(t || '').replace(/\b[fo]-\d{3,}\b/g, '').replace(/\bponder\b/gi, '').trim();

export function pool() {
  const items = [];
  const key = {};
  for (const m of MODELS) {
    for (const arm of ARMS) {
      for (let k = 1; k <= REPEATS; k++) {
        const dir = path.join(STUDY, 'runs', m.id, arm, String(k));
        if (!fs.existsSync(path.join(dir, 'findings.json')) || !readJson(path.join(dir, 'meta.json')).ok) continue;
        readJson(path.join(dir, 'findings.json')).findings.forEach((f, i) => {
          const severity = String(f.severity || '').toLowerCase();
          if (!(CONFIG.judgeSeverities || ['must', 'should', 'could']).includes(severity)) return;
          const id = crypto.createHash('sha256').update(`${SEED}/${m.id}/${arm}/${k}/${i}`).digest('hex').slice(0, 12);
          items.push({ id, title: clean(f.title), detail: clean(f.detail), file: clean([f.file].flat().join(', ')), recommendation: clean(f.recommendation) });
          key[id] = { model: m.id, arm, repeat: k, severity };
        });
      }
    }
  }
  // A large corpus is batched by file so a judge reads each file once.
  items.sort((a, b) => (CONFIG.batchByFile ? a.file.localeCompare(b.file) : 0) || a.id.localeCompare(b.id));
  return { items, key };
}

async function judgeBatch(judge, batch, n) {
  const name = `${TAG}judge.${judge.id}.${n}`;
  for (let attempt = 1; attempt <= 3; attempt++) {
    const ws = path.join(WS_ROOT, name);
    fs.rmSync(ws, { recursive: true, force: true });
    fs.cpSync(CORPUS, ws, { recursive: true });
    fs.copyFileSync(GROUND_TRUTH, path.join(ws, 'answer-key.json'));
    fs.writeFileSync(path.join(ws, 'batch.json'), JSON.stringify({ findings: batch }, null, 2));
    const real = fs.realpathSync(ws);
    const r = await execTurn(command(judge, PROMPT, real), real, 'judge', path.join(LOGS, `${name}.jsonl`));
    try {
      const labels = readJson(path.join(real, 'labels.json')).labels;
      const got = new Set(labels.map((l) => l.id));
      if (batch.every((f) => got.has(f.id))) return labels;
      throw new Error(`labelled ${got.size} of ${batch.length}`);
    } catch (e) {
      console.log(`${name} attempt ${attempt} failed (exit ${r.code}): ${e.message}`);
    }
  }
  throw new Error(`${name} gave no usable labels`);
}

async function main() {
  fs.mkdirSync(LOGS, { recursive: true });
  const { items, key } = pool();
  fs.writeFileSync(path.join(STUDY, 'judge-input.json'), JSON.stringify({ seed: SEED, findings: items }, null, 1) + '\n');
  fs.writeFileSync(path.join(STUDY, 'judge-key.json'), JSON.stringify(key, null, 1) + '\n');
  console.log(`${items.length} findings to label`);
  await Promise.all(
    JUDGES.map(async (judge) => {
      const file = path.join(STUDY, `labels-${judge.id}.json`);
      const done = new Map((fs.existsSync(file) ? readJson(file).labels : []).map((l) => [l.id, l]));
      const todo = items.filter((f) => !done.has(f.id));
      const batches = [];
      for (let i = 0; i < todo.length; i += BATCH) batches.push(todo.slice(i, i + BATCH));
      let next = 0;
      await Promise.all(
        Array.from({ length: 3 }, async () => {
          while (next < batches.length) {
            const n = next++;
            const wanted = new Set(batches[n].map((f) => f.id));
            for (const l of await judgeBatch(judge, batches[n], n)) if (wanted.has(l.id)) done.set(l.id, l);
            fs.writeFileSync(file, JSON.stringify({ judge: judge.id, labels: [...done.values()] }, null, 1) + '\n');
            console.log(`${judge.id}: batch ${n + 1}/${batches.length} done`);
          }
        })
      );
    })
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
