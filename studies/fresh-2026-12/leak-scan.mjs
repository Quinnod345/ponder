#!/usr/bin/env node
// Scans saved runs and judging output for personal details before anything is committed.
// Patterns come from the machine running it, so the list itself never lands in the repo.
//
//   node studies/fresh-2026-12/leak-scan.mjs [dir ...]     exits 1 and lists hits if any

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const redact = process.argv.includes('--redact-local-paths');
const targets = process.argv.slice(2).filter((arg) => !arg.startsWith('--'));
const dirs = targets.length ? targets : [path.join(HERE, 'runs'), path.join(HERE, 'judging'), path.join(HERE, 'results')];
const user = os.userInfo().username;
const words = new Set(fs.existsSync('/usr/share/dict/words') ? fs.readFileSync('/usr/share/dict/words', 'utf8').toLowerCase().split('\n') : []);
const homeNames = fs.readdirSync(os.homedir(), { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .filter((n) => !words.has(n.toLowerCase()) && !words.has(n.toLowerCase().replace(/e?s$/, ''))).filter((n) => !n.startsWith('.') && n.length > 4 && !['Library', 'Public', 'Movies', 'Music', 'Pictures', 'Applications', 'Desktop', 'Documents', 'Downloads', 'node_modules'].includes(n));
const patterns = [
  ['home path', new RegExp(os.homedir().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))],
  ['username', new RegExp(user, 'i')],
  ['email', /[A-Za-z0-9._%+-]+@(?!example\.)[A-Za-z0-9-]+\.[A-Za-z]{2,}(?![A-Za-z0-9.-]*\.(js|md|json|css|html))/],
  ['users path', /\/Users\/[A-Za-z]/],
  ['host temp path', /(?:\/private)?\/var\/folders\/[\w-]+\/[\w-]+/],
  ['credential-like value', /\b(?:sk-ant-|sk-proj-|ghp_|gho_|github_pat_)[A-Za-z0-9_-]{16,}\b|\beyJ[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{15,}\b/],
  ['app bundle list', /\b[A-Z][^\n"\\]{0,70}\.app\s*(?:\\n|\n|\|)\s*[A-Z][^\n"\\]{0,70}\.app/],
  ...(homeNames.length ? [
    ['home folder name', new RegExp(`(^|[\\s/"'])(${homeNames.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})([\\s/"']|$)`)]
  ] : [])
];

const hits = [];
let redacted = 0;
function scan(file) {
  let text = fs.readFileSync(file);
  if (file.endsWith('.gz')) text = zlib.gunzipSync(text);
  text = text.toString('utf8');
  if (redact) {
    const masked = text
      .replace(/\/Users\/[\w.-]+(?:\/[\w./-]+)*/g, '<local-path>')
      .replace(/psql -d [\w.-]+/g, 'psql -d <example-db>')
      .replace(/postgres(?:ql)?:\/\/[^\s"\\`]+/g, '<example-db-url>');
    if (masked !== text) {
      fs.writeFileSync(file, file.endsWith('.gz') ? zlib.gzipSync(masked) : masked);
      redacted++;
      text = masked;
    }
  }
  for (const [name, re] of patterns) {
    const m = text.match(re);
    if (m) hits.push({ file: path.relative(HERE, file), pattern: name, match: m[2] || m[0], sample: text.slice(Math.max(0, m.index - 40), m.index + 60).replace(/\s+/g, ' ') });
  }
}
function walk(d) {
  if (!fs.existsSync(d)) return;
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p);
    else scan(p);
  }
}
dirs.forEach(walk);
if (redact) console.log(`Masked local example paths in ${redacted} artifacts`);
for (const h of hits) console.log(`${h.file}: ${h.pattern}`);
console.log(`${hits.length} hits`);
if (process.argv.includes('--verbose')) console.log(JSON.stringify(hits, null, 1));
process.exit(hits.length ? 1 : 0);
