#!/usr/bin/env node
// Builds the contestant fixtures from fixtures-src/.
//
// Every text file gets a short "rev" comment on its first line (after <!doctype> in HTML)
// and another on its last line. Each comment carries a token unique to that file and
// position. When both tokens of a file show up in a run's tool output, the model saw the
// whole file. That is the read evidence the study compares with Ponder's logged grades.
//
// It also resolves every answer-key item to a line number in the built file, and fails if an
// anchor is missing or appears more than once.
//
//   node studies/fresh-2026-12/build.mjs        writes fixtures/, canaries.json, answer-key.json

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(HERE, 'fixtures-src');
const OUT = path.join(HERE, 'fixtures');
const SALT = 'fresh-2026-12/canary/v1';
const STAGES = ['pilot', 'pilot-update', 'pilot-reopen', 'small', 'small-update', 'small-reopen', 'large'];

const token = (stage, file, where) =>
  crypto.createHash('sha256').update(`${SALT}:${stage}:${file}:${where}`).digest('hex').slice(0, 8);

function walk(dir, base = dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p, base) : [path.relative(base, p)];
  });
}

function comment(file, text) {
  if (/\.(js|mjs)$/.test(file)) return `// rev ${text}`;
  if (/\.css$/.test(file)) return `/* rev ${text} */`;
  if (/\.(html|md|svg)$/.test(file)) return `<!-- rev ${text} -->`;
  return null;
}

function addCanaries(stage, file, text) {
  const head = token(stage, file, 'head');
  const tail = token(stage, file, 'tail');
  const h = comment(file, head);
  if (!h) return { text, canary: null };
  const lines = text.replace(/\n$/, '').split('\n');
  const at = /^<!doctype/i.test(lines[0]) ? 1 : 0;
  lines.splice(at, 0, h);
  lines.push(comment(file, tail));
  return { text: lines.join('\n') + '\n', canary: { head, tail } };
}

const canaries = {};
fs.rmSync(OUT, { recursive: true, force: true });
for (const stage of STAGES) {
  canaries[stage] = {};
  for (const file of walk(path.join(SRC, stage)).sort()) {
    const raw = fs.readFileSync(path.join(SRC, stage, file), 'utf8');
    const { text, canary } = addCanaries(stage, file, raw);
    const dest = path.join(OUT, stage, file);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, text);
    if (canary) canaries[stage][file] = canary;
  }
}

// The file a stage sees: overlays sit on top of the small fixture.
const layers = { small: ['small'], 'small-update': ['small', 'small-update'], 'small-reopen': ['small', 'small-update', 'small-reopen'] };
function fileAt(stage, file) {
  for (const layer of [...(layers[stage] || [stage])].reverse()) {
    const p = path.join(OUT, layer, file);
    if (fs.existsSync(p)) return fs.readFileSync(p, 'utf8');
  }
  return null;
}

const gt = JSON.parse(fs.readFileSync(path.join(HERE, 'ground-truth.json'), 'utf8'));
const key = {};
const order = { review: 0, update: 1, reopen: 2 };
for (const [fixture, { defects, traps }] of Object.entries(gt.fixtures)) {
  const stages = fixture === 'small' ? ['review', 'update', 'reopen'] : ['review'];
  for (const stage of stages) {
    const built = { review: fixture, update: 'small-update', reopen: 'small-reopen' }[stage];
    const live = (item) =>
      (!item.valid_from_stage || order[stage] >= order[item.valid_from_stage]) &&
      (!item.invalid_from_stage || order[stage] < order[item.invalid_from_stage]) &&
      (!item.fixed_in_stage || order[stage] < order[item.fixed_in_stage]);
    const locate = (item) => {
      const anchor = stage === 'reopen' && item.reopen_anchor ? item.reopen_anchor : item.anchor;
      const text = fileAt(built, item.file);
      if (!text) throw new Error(`${fixture}/${stage}: ${item.id} file missing: ${item.file}`);
      const hits = text.split('\n').flatMap((l, i) => (l.includes(anchor) ? [i + 1] : []));
      if (hits.length !== 1) throw new Error(`${fixture}/${stage}: ${item.id} anchor found ${hits.length} times: ${anchor}`);
      return { ...item, line: hits[0] };
    };
    key[`${fixture}/${stage}`] = {
      defects: defects.filter(live).map(locate),
      traps: traps.filter(live).map(locate),
      // Items that were real earlier and are not any more: fixed by a code change, or
      // made correct by a requirement change. Used for stale-finding and retraction scoring.
      gone: defects.filter((d) => !live(d) && (!d.valid_from_stage || order[stage] >= order[d.valid_from_stage])).map((d) => ({
        id: d.id,
        why: d.fixed_in_stage && order[stage] >= order[d.fixed_in_stage] ? 'fixed' : 'requirement-changed'
      }))
    };
  }
}

fs.writeFileSync(path.join(HERE, 'canaries.json'), JSON.stringify(canaries, null, 2) + '\n');
fs.writeFileSync(path.join(HERE, 'answer-key.json'), JSON.stringify(key, null, 2) + '\n');
for (const [k, v] of Object.entries(key)) {
  console.log(`${k}: ${v.defects.length} defects, ${v.traps.length} traps, gone: ${v.gone.map((g) => `${g.id}(${g.why})`).join(' ') || '-'}`);
}
