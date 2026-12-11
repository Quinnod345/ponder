#!/usr/bin/env node
// Exploratory, not part of the pre-registered bar. For each run, the share of the corpus's
// source lines (30+ characters) that appeared in any tool output the CLI logged. It is an
// upper bound on what the model read: a CLI may log more than the model was shown.
// Needs the corpus (corpus.sh) and the logs of a run on this machine; writes the number
// into each saved meta.json, which is what score.mjs prints.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const STUDY = path.dirname(fileURLToPath(import.meta.url));
const config = JSON.parse(fs.readFileSync(path.join(STUDY, 'study.json'), 'utf8'));
const WORK = path.join(os.homedir(), '.cache', 'ponder-bench');
const CORPUS = path.join(WORK, 'big', 'planted');
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const source = walk(path.join(CORPUS, 'server'))
  .concat(path.join(CORPUS, 'src', 'util.ts'))
  .filter((f) => /\.(js|ts)$/.test(f))
  .flatMap((f) => fs.readFileSync(f, 'utf8').split('\n').map((l) => l.trim()).filter((l) => l.length >= 30));

for (const model of config.models) {
  for (const arm of ['single', 'refine', 'ponder']) {
    for (let k = 1; k <= config.repeats; k++) {
      const file = path.join(STUDY, 'runs', model, arm, String(k), 'meta.json');
      if (!fs.existsSync(file)) continue;
      const meta = JSON.parse(fs.readFileSync(file, 'utf8'));
      if (!meta.ok) continue;
      const log = path.join(WORK, 'logs', `${config.tag}.${model}.${arm}.${k}.attempt${meta.attempt}.jsonl`);
      let out = '';
      for (const line of fs.readFileSync(log, 'utf8').split('\n')) {
        let j;
        try {
          j = JSON.parse(line);
        } catch {
          continue;
        }
        if (j.type === 'user') {
          for (const c of [].concat(j.message?.content || [])) {
            if (c.type === 'tool_result') out += '\n' + (typeof c.content === 'string' ? c.content : (c.content || []).map((x) => x.text || '').join('\n'));
          }
        }
        if (j.type === 'item.completed' && j.item?.type === 'command_execution') out += '\n' + (j.item.aggregated_output || '');
      }
      meta.sourceShown = Number((source.filter((l) => out.includes(l)).length / source.length).toFixed(3));
      fs.writeFileSync(file, JSON.stringify(meta, null, 2) + '\n');
    }
  }
}
