import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';

// A fixture-only `ls -la` still prints the owner's host username. Replace it
// in saved artifacts without changing any of the tool calls or proposal data.
const escaped = os.userInfo().username.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const username = new RegExp(escaped, 'gi');
let changed = 0;
function scrub(dir) {
  if (!fs.existsSync(dir)) return;
  for (const name of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, name.name);
    if (name.isDirectory()) {
      scrub(file);
      continue;
    }
    if (!name.isFile() || !/\.(?:json|jsonl|md|gz)$/.test(name.name)) continue;
    const raw = fs.readFileSync(file);
    const zipped = name.name.endsWith('.gz');
    const source = (zipped ? gunzipSync(raw) : raw).toString('utf8');
    const updated = source.replace(username, '<local-user>');
    if (source === updated) continue;
    fs.writeFileSync(file, zipped ? gzipSync(updated) : updated);
    changed++;
  }
}

for (const dir of process.argv.slice(2)) scrub(dir);
console.log(`${changed} artifact files scrubbed`);
