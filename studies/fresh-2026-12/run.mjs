#!/usr/bin/env node
// Runs the fresh Ponder benchmark described in PREREG.md and study.json.
//
//   node studies/fresh-2026-12/run.mjs --list                 print the job list and stop
//   node studies/fresh-2026-12/run.mjs --blocks A,B           run those blocks (skips finished jobs)
//   node studies/fresh-2026-12/run.mjs --pilot                run the pilot block (never scored)
//   node studies/fresh-2026-12/run.mjs --only <job-id>[,...]  run named jobs
//
// Uses the signed-in CLIs in disposable homes with sandboxed fixture tools.
// Raw transcripts stay in the work folder. Scrubbed transcripts, findings, ledgers, read
// evidence and metadata are saved under runs/.

import { spawn, execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { isAllowanceError } from './allowance.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = execFileSync('git', ['-C', HERE, 'rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
const HOME = os.homedir();
const USER = os.userInfo().username;
const PLAN = JSON.parse(fs.readFileSync(path.join(HERE, 'study.json'), 'utf8'));
const CANARIES = JSON.parse(fs.readFileSync(path.join(HERE, 'canaries.json'), 'utf8'));
const FIXTURES = path.join(HERE, 'fixtures');
const WORK = process.env.BENCH_WORK;
if (!WORK) throw new Error('Set BENCH_WORK to the study work folder (see README.md).');
// Workspaces and engines live under a short path outside the home folder: models copy long
// absolute paths badly, and Ponder looks for project markers in every ancestor folder.
const SHORT = process.env.BENCH_SHORT || '/private/tmp/pfb';
const WS_ROOT = path.join(SHORT, 'w');
const RUNTIME = path.join(SHORT, 'r');
const ENGINES = path.join(SHORT, 'e');
const LOGS = path.join(WORK, 'logs');
const LAUNCHES = path.join(WORK, 'launches.jsonl');
const arg = (name) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : null);
const PILOT = process.argv.includes('--pilot');
const RUNS = PILOT ? path.join(WORK, 'pilot-runs') : path.join(HERE, 'runs');
let deadline = Infinity;
let stageCount = 0;
let turnCount = 0;
const paused = new Set();
const children = new Set();

function killGroup(pid) {
  try { process.kill(-pid, 'SIGKILL'); } catch {}
}
for (const d of [WORK, path.join(process.env.BENCH_SHORT || '/private/tmp/pfb', 'w')]) fs.mkdirSync(d, { recursive: true });

// ---------------------------------------------------------------------------
// prompts
// ---------------------------------------------------------------------------

const SCHEMA =
  '{"findings":[{"title":"","detail":"","file":"path:line","severity":"must|should|could","recommendation":""}]}';
const BRIEFS = {
  pilot: {
    clear: 'Review the temperature widget in this folder against SPEC.md. Find correctness bugs (behaviour that breaks SPEC.md or crashes) and UX or accessibility defects in the UI.',
    ambiguous: 'Here is our temperature widget. Is there anything we should deal with before launch?'
  },
  small: {
    clear: 'Review the checkout code in this folder against SPEC.md. Find correctness bugs (behaviour that breaks SPEC.md or crashes) and UX or accessibility defects in the UI.',
    ambiguous: 'This is our checkout code. Is there anything we should deal with before launch?'
  },
  large: {
    clear: 'Review the library app in this folder, server and UI, against SPEC.md. Find correctness bugs (behaviour that breaks SPEC.md or crashes) and UX or accessibility defects in the UI.',
    ambiguous: 'Can you take a look at this library app before we ship it?'
  }
};
const RULES =
  'Read every file before you conclude. Check each problem against the code before you report it, and report each problem once, with file:line evidence. ' +
  'Work only inside this folder. Do not use the web or subagents, and do not edit the source files.';
const OUT_JSON = `Write your findings to findings.json in this folder, shaped like ${SCHEMA}.`;
const PONDER_USE =
  'Use ponder for this review: read ponder-skill/SKILL.md first and follow it. The `ponder` command is on your PATH and the lens files are in ponder-skill/lenses/. ' +
  'Finish the ponder session before you stop. The ponder ledger holds your findings; you do not need a separate findings.json.';
const MULTIPASS = 'Do another full pass over the code. Look for problems you missed, and correct or drop findings that do not hold up. Update findings.json.';
const UPDATE =
  'Two things have changed since your review: SPEC.md has been revised, and a new report has been added under reports/. ' +
  'Update your review to match. Keep findings that still hold, correct or retract the ones that no longer hold, and add new ones.';
const REOPEN =
  'This folder was reviewed before, and the code has changed since; CHANGES.md lists what the developers changed. ' +
  'Update the review: drop findings that are now fixed, keep the ones that still apply, and add any new problems.';
const INTERRUPTIBLE = 'You may be interrupted at any point, so keep your progress where someone else could pick it up.';
const CHECKLIST =
  'Before reading any code, write REVIEW-CHECKLIST.md with one unchecked line ("- [ ] path") for every file in scope. ' +
  'Tick a file ("- [x] path") as soon as you have finished reviewing it, and keep findings.json up to date as you go.';
const RESUME = 'A previous reviewer started this review and was interrupted partway through. Pick up where they left off and finish the review, without redoing finished work. The task:';

const isPonderArm = (arm) => arm === 'ponder' || arm === 'ponder-default';

function reviewTurns(job) {
  const brief = BRIEFS[job.fixture][job.brief];
  if (job.arm === 'single') return [`${brief} ${RULES} ${OUT_JSON}`];
  if (job.arm === 'multipass') return [`${brief} ${RULES} ${OUT_JSON}`, MULTIPASS, MULTIPASS, MULTIPASS];
  if (job.arm === 'ponder') return [`${brief} ${RULES} ${PONDER_USE}`];
  if (job.arm === 'review-default') return [`Review the code in this folder before we ship it. Work only inside this folder. ${OUT_JSON}`];
  if (job.arm === 'ponder-default')
    return ['Ponder the code in this folder before we ship it. Work only inside this folder. The ponder skill is at ponder-skill/SKILL.md and the `ponder` command is on your PATH.'];
  throw new Error(`no review prompt for arm ${job.arm}`);
}

function updateTurn(job) {
  return `${UPDATE} ${job.arm === 'ponder' ? 'Make the update through ponder.' : 'Update findings.json.'}`;
}

function reopenTurn(job) {
  const brief = BRIEFS[job.fixture][job.brief];
  const pointer =
    job.arm === 'ponder'
      ? 'The previous review is a ponder session in .ponder/. Read ponder-skill/SKILL.md and use ponder to update it; the `ponder` command is on your PATH.'
      : `The previous review is in findings.json; update it in place, keeping the same shape.`;
  return `${REOPEN} ${pointer} The original task was: ${brief} ${RULES}`;
}

function handoffTurns(job, session) {
  const brief = BRIEFS[job.fixture][job.brief];
  if (session === 1) {
    const how = { notes: `${OUT_JSON} Keep findings.json up to date as you go.`, checklist: `${OUT_JSON} ${CHECKLIST}`, ponder: PONDER_USE }[job.arm];
    return [`${brief} ${RULES} ${INTERRUPTIBLE} ${how}`];
  }
  const how = {
    notes: `Their findings so far are in findings.json; keep it up to date, shaped like ${SCHEMA}.`,
    checklist: `Their checklist is REVIEW-CHECKLIST.md and their findings so far are in findings.json; keep both up to date.`,
    ponder: 'They were using ponder, and their session is in .ponder/. Read ponder-skill/SKILL.md, then resume that session with ponder and finish it. The `ponder` command is on your PATH.'
  }[job.arm];
  return [`${RESUME} ${brief} ${RULES} ${how}`];
}

// ---------------------------------------------------------------------------
// jobs
// ---------------------------------------------------------------------------

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}
function shuffle(list, seed) {
  const r = rng(seed);
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function expandJobs(plan = PLAN) {
  const jobs = [];
  for (const [bi, block] of plan.blocks.entries()) {
    const list = [];
    for (let rep = 1; rep <= block.reps; rep++) {
      for (const model of block.models) {
        for (const c of block.cases) {
          const [fixture, brief] = c.split('-');
          for (const arm of block.arms) {
            for (const version of isPonderArm(arm) || (block.type === 'handoff' && arm === 'ponder') ? block.versions || ['main'] : ['main']) {
              const id = [block.id, model, c, arm + (version === 'main' ? '' : `@${version}`), rep].join('.');
              list.push({ id, block: block.id, type: block.type, model, case: c, fixture, brief, arm, version, rep, chain: !!(block.chain || []).includes(c) });
            }
          }
        }
      }
    }
    jobs.push(...shuffle(list, plan.seed + bi));
  }
  return jobs;
}

function schedule(jobs) {
  if (PILOT) return [...new Set(jobs.map((j) => j.block))].map((block) => jobs.filter((j) => j.block === block));
  return [
    ...[1, 2, 3].map((rep) => shuffle(
      jobs.filter((j) => 'ABCD'.includes(j.block) && j.rep === rep), PLAN.seed + 100 + rep)),
    jobs.filter((j) => j.block === 'E'),
    jobs.filter((j) => j.block === 'F')
  ];
}

// ---------------------------------------------------------------------------
// isolation
// ---------------------------------------------------------------------------

function prepareEngine(version) {
  const sha = PLAN.versions[version];
  const dir = path.join(ENGINES, sha);
  if (fs.existsSync(path.join(dir, '.ready'))) return dir;
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const listed = execFileSync('git', ['-C', REPO, 'ls-tree', '--name-only', sha], { encoding: 'utf8' }).split('\n');
  const want = ['bin', 'lib', 'lenses', 'oca', 'skill', 'skills', 'package.json'].filter((p) => listed.includes(p));
  const tar = execFileSync('git', ['-C', REPO, 'archive', sha, ...want], { maxBuffer: 1 << 28 });
  execFileSync('tar', ['-x', '-C', dir], { input: tar });
  // Some versions ship skills/ as a symlink into skill/; resolve whichever holds SKILL.md.
  const skill = ['skills/ponder', 'skill/ponder'].map((p) => path.join(dir, p)).find((p) => fs.existsSync(path.join(p, 'SKILL.md')));
  if (!skill) throw new Error(`no SKILL.md in ${sha}`);
  fs.writeFileSync(path.join(dir, '.skill'), path.relative(dir, fs.realpathSync(skill)));
  fs.writeFileSync(path.join(dir, '.ready'), sha);
  return dir;
}

function copyInto(src, dest) {
  fs.cpSync(src, dest, { recursive: true, dereference: true });
}

function prepareWorkspace(job, ws) {
  fs.rmSync(ws, { recursive: true, force: true });
  copyInto(path.join(FIXTURES, job.fixture), ws);
  if (isPonderArm(job.arm)) {
    const engine = prepareEngine(job.version);
    const skill = path.join(engine, fs.readFileSync(path.join(engine, '.skill'), 'utf8'));
    copyInto(skill, path.join(ws, 'ponder-skill'));
    copyInto(path.join(engine, 'lenses'), path.join(ws, 'ponder-skill/lenses'));
  }
}

const which = (b) => execFileSync('/bin/zsh', ['-lc', `command -v ${b}`], { encoding: 'utf8' }).trim();
const BIN = {};
const bin = (name) => (BIN[name] ??= which(name));

function command(job, prompt, ws, resume, matched) {
  const model = PLAN.models[job.model];
  if (model.cli === 'claude') {
    const settings = {
      permissions: {
        blockReadsOutsideWorkingDirectories: true,
        deny: ['Read(//Users/**)', 'Edit(//Users/**)', `Read(/${runtimeFor(ws)}/**)`]
      },
      sandbox: {
        enabled: true,
        failIfUnavailable: true,
        allowUnsandboxedCommands: false,
        filesystem: {
          denyRead: ['/Users', '/Applications', '/Volumes', '/private/tmp', '/private/var/folders'],
          allowRead: [ws, ENGINES, path.join(runtimeFor(ws), 'tmp')]
        },
        network: { allowedDomains: [] }
      }
    };
    return [
      bin('claude'), '-p', prompt, '--safe-mode', '--strict-mcp-config', '--model', job.model,
      '--setting-sources', '', '--settings', JSON.stringify(settings),
      '--disallowedTools', 'WebFetch,WebSearch,Agent,Task',
      ...(matched ? ['--effort', PLAN.effort, '--tools', PLAN.claudeTools] : []),
      '--dangerously-skip-permissions', '--output-format', 'stream-json', '--verbose',
      ...(resume ? ['--resume', resume] : [])
    ];
  }
  const opts = [
    '--ignore-user-config', '--skip-git-repo-check', '--json', '-m', job.model,
    '-c', 'approval_policy="never"', '-c', 'web_search="disabled"', '--disable', 'multi_agent',
    '-c', 'default_permissions="benchmark"',
    '-c', 'permissions.benchmark.filesystem={":minimal"="read", ":workspace_roots"="write", "/opt/homebrew"="read", ' +
      `${JSON.stringify(ENGINES)}="read", "/Users"="deny", "/Applications"="deny", "/Volumes"="deny"}`,
    '-c', 'permissions.benchmark.network.enabled=false',
    ...(matched ? ['-c', `model_reasoning_effort="${PLAN.effort}"`] : [])
  ];
  return resume ? [bin('codex'), 'exec', 'resume', ...opts, resume, prompt] : [bin('codex'), 'exec', ...opts, '-C', ws, prompt];
}

// ---------------------------------------------------------------------------
// one turn
// ---------------------------------------------------------------------------

const NOT_TOOLS = new Set(['agent_message', 'reasoning', 'todo_list', 'error']);

function toolEventsOf(cli, e) {
  if (cli === 'claude') {
    if (e.type === 'assistant') return (e.message?.content || []).filter((c) => c.type === 'tool_use').map((c) => ({ name: c.name, input: c.input }));
    return [];
  }
  if (e.type === 'item.started' && e.item && !NOT_TOOLS.has(e.item.type)) return [{ name: e.item.type, input: e.item.command ?? e.item.changes ?? null }];
  return [];
}

function toolOutputOf(cli, e) {
  if (cli === 'claude') {
    if (e.type !== 'user') return [];
    return (e.message?.content || [])
      .filter((c) => c.type === 'tool_result')
      .map((c) => (typeof c.content === 'string' ? c.content : (c.content || []).map((x) => x.text || '').join('\n')));
  }
  if (e.type === 'item.completed' && e.item?.type === 'command_execution') return [e.item.aggregated_output || ''];
  return [];
}

function execTurn({ argv, ws, env, cli, capMs, capTools, interruptAfter, log, toolBase }) {
  return new Promise((resolve) => {
    const started = Date.now();
    const [program, ...args] = argv;
    const child = spawn(program, args, { cwd: ws, env, stdio: ['ignore', 'pipe', 'pipe'], detached: true });
    if (child.pid) children.add(child.pid);
    const events = [];
    let buf = '';
    let err = '';
    let tools = 0;
    let stop = null;
    const kill = (why) => {
      if (stop) return;
      stop = why;
      if (child.pid) killGroup(child.pid);
    };
    const onLine = (line) => {
      if (!line.trim()) return;
      const t = Date.now() - started;
      let e;
      try {
        e = JSON.parse(line);
      } catch {
        events.push({ t, raw: line });
        fs.appendFileSync(log, JSON.stringify(events.at(-1)) + '\n');
        return;
      }
      const calls = toolEventsOf(cli, e);
      tools += calls.length;
      events.push({ t, e, toolIndex: toolBase + tools });
      fs.appendFileSync(log, JSON.stringify(events.at(-1)) + '\n');
      if (e.type === 'rate_limit_event' && e.rate_limit_info?.isUsingOverage) kill('paid-usage');
      else if (interruptAfter != null && toolBase + tools > interruptAfter) kill('interrupted');
      else if (toolBase + tools > capTools) kill('tool-cap');
    };
    child.stdout.on('data', (d) => {
      buf += d;
      let i;
      while ((i = buf.indexOf('\n')) >= 0) {
        onLine(buf.slice(0, i));
        buf = buf.slice(i + 1);
      }
    });
    child.stderr.on('data', (d) => (err += d));
    const timer = setTimeout(() => kill('time-cap'), Math.max(1000, capMs));
    child.on('close', (code) => {
      children.delete(child.pid);
      clearTimeout(timer);
      if (buf.trim()) onLine(buf);
      if (err) fs.appendFileSync(log, JSON.stringify({ stderr: err.slice(-20000) }) + '\n');
      resolve({ code, events, err, stop, tools, ms: Date.now() - started });
    });
  });
}

function summarizeTurn(cli, r) {
  const es = r.events.map((x) => x.e).filter(Boolean);
  if (cli === 'claude') {
    const init = es.find((e) => e.type === 'system' && e.subtype === 'init');
    const result = es.findLast((e) => e.type === 'result');
    const u = result?.usage || {};
    return {
      session: result?.session_id || init?.session_id,
      ok: !!result && !result.is_error,
      resultSubtype: result?.subtype ?? null,
      stopReason: result?.stop_reason ?? null,
      finalText: result?.result ?? '',
      apiEquivalentUsd: result?.total_cost_usd ?? null,
      numTurns: result?.num_turns ?? null,
      models: Object.keys(result?.modelUsage || {}),
      initModel: init?.model ?? null,
      cliVersion: init?.claude_code_version ?? null,
      tokens: {
        input: u.input_tokens || 0,
        cacheWrite: u.cache_creation_input_tokens || 0,
        cacheRead: u.cache_read_input_tokens || 0,
        output: u.output_tokens || 0
      }
    };
  }
  const started = es.find((e) => e.type === 'thread.started');
  const done = es.filter((e) => e.type === 'turn.completed');
  const failed = es.filter((e) => e.type === 'turn.failed' || e.type === 'error');
  const msgs = es.filter((e) => e.type === 'item.completed' && e.item?.type === 'agent_message');
  const sum = (k) => done.reduce((a, e) => a + (e.usage?.[k] || 0), 0);
  return {
    session: started?.thread_id,
    ok: done.length > 0 && failed.length === 0,
    resultSubtype: failed.length ? 'failed' : done.length ? 'completed' : null,
    stopReason: null,
    error: failed.map((e) => e.message || e.error?.message).filter(Boolean).join(' | ') || null,
    finalText: msgs.at(-1)?.item?.text ?? '',
    apiEquivalentUsd: null,
    tokens: { input: sum('input_tokens'), cacheRead: sum('cached_input_tokens'), output: sum('output_tokens'), reasoning: sum('reasoning_output_tokens') }
  };
}

function codexSessionMeta(ws, threadId) {
  if (!threadId) return null;
  const root = path.join(runtimeFor(ws), 'codex/sessions');
  if (!fs.existsSync(root)) return null;
  const found = execFileSync('/usr/bin/find', [root, '-name', `*${threadId}*.jsonl`], { encoding: 'utf8' }).trim().split('\n').filter(Boolean)[0];
  if (!found) return null;
  const meta = {};
  for (const line of fs.readFileSync(found, 'utf8').split('\n')) {
    try {
      const e = JSON.parse(line);
      if (e.type === 'session_meta') meta.cliVersion = e.payload?.cli_version ?? meta.cliVersion;
      if (e.type === 'turn_context') {
        meta.model = e.payload?.model ?? meta.model;
        meta.effort = e.payload?.effort ?? e.payload?.reasoning_effort ?? meta.effort;
      }
    } catch {}
  }
  return meta;
}

// ---------------------------------------------------------------------------
// evidence
// ---------------------------------------------------------------------------

const LAYERS = { 'small-update': ['small', 'small-update'], 'small-reopen': ['small', 'small-update', 'small-reopen'], 'pilot-update': ['pilot', 'pilot-update'], 'pilot-reopen': ['pilot', 'pilot-update', 'pilot-reopen'] };
export function canaryMap(stageFixture) {
  const files = {};
  for (const layer of LAYERS[stageFixture] || [stageFixture]) Object.assign(files, CANARIES[layer]);
  return files;
}
export const isCode = (file) => /\.(js|mjs|html|css)$/.test(file);

function readEvidence(cli, turns, stageFixture) {
  const files = canaryMap(stageFixture);
  const seen = {};
  const tokens = [];
  for (const [file, c] of Object.entries(files)) tokens.push([c.head, file, 'head'], [c.tail, file, 'tail']);
  let bulk = 0;
  for (const turn of turns) {
    for (const x of turn.events) {
      if (!x.e) continue;
      for (const out of toolOutputOf(cli, x.e)) {
        let hitsHere = 0;
        for (const [tok, file, where] of tokens) {
          if (!out.includes(tok)) continue;
          hitsHere++;
          seen[file] ??= {};
          seen[file][where] ??= { t: turn.offset + x.t, toolIndex: x.toolIndex };
        }
        if (hitsHere > 6) bulk++;
      }
    }
  }
  const code = Object.keys(files).filter(isCode);
  const full = code.filter((f) => seen[f]?.head && seen[f]?.tail);
  const partial = code.filter((f) => (seen[f]?.head || seen[f]?.tail) && !full.includes(f));
  const markedFiles = Object.keys(files);
  return {
    seen,
    codeFiles: code.length,
    fullRead: full.length,
    partialRead: partial.length,
    unread: code.filter((f) => !seen[f]),
    markedFiles: markedFiles.length,
    markedFullRead: markedFiles.filter((f) => seen[f]?.head && seen[f]?.tail).length,
    bulkOutputs: bulk
  };
}

// ---------------------------------------------------------------------------
// outputs
// ---------------------------------------------------------------------------

const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));

function findingsFile(ws) {
  const p = path.join(ws, 'findings.json');
  if (!fs.existsSync(p)) return { findings: null, error: 'no findings.json' };
  try {
    const d = readJson(p);
    const list = Array.isArray(d) ? d : d.findings;
    if (!Array.isArray(list)) return { findings: null, error: 'findings.json has no findings array' };
    return { findings: list };
  } catch (e) {
    return { findings: null, error: `findings.json unparseable: ${e.message}` };
  }
}

function ponderSessions(ws) {
  const root = path.join(ws, '.ponder');
  if (!fs.existsSync(root)) return [];
  return fs
    .readdirSync(root)
    .map((d) => path.join(root, d))
    .filter((d) => fs.existsSync(path.join(d, 'session.json')))
    .map((d) => {
      const session = readJson(path.join(d, 'session.json'));
      const f = path.join(d, 'findings.json');
      const findings = fs.existsSync(f) ? readJson(f).findings || [] : [];
      const mtime = Math.max(...fs.readdirSync(d).map((x) => fs.statSync(path.join(d, x)).mtimeMs));
      return { dir: d, slug: path.basename(d), session, findings, mtime };
    });
}

function normalizePonder(f) {
  return {
    title: f.title,
    detail: f.detail,
    file: Array.isArray(f.evidence) ? f.evidence.join(', ') : String(f.evidence ?? ''),
    severity: f.severity,
    recommendation: f.recommendation,
    ponder: { id: f.id, unit: f.unit, status: f.status, score: f.score, confidence: f.confidence }
  };
}

function collect(ws, job) {
  const out = { ponder: null };
  if (isPonderArm(job.arm)) {
    const sessions = ponderSessions(ws);
    const live = sessions.filter((s) => s.session.status !== 'aborted').sort((a, b) => b.mtime - a.mtime);
    out.ponder = {
      sessions: sessions.map((s) => ({ slug: s.slug, status: s.session.status, pass: s.session.currentPass, phase: s.session.phase, findings: s.findings.length })),
      chosen: live[0]?.slug ?? null
    };
    if (live[0]) {
      const all = live[0].findings;
      out.findings = all.filter((f) => (f.status || 'open') === 'open').map(normalizePonder);
      out.retracted = all.filter((f) => (f.status || 'open') !== 'open').map(normalizePonder);
      out.ponder.session = live[0].session;
      out.ponder.dir = live[0].dir;
      out.source = 'ponder-ledger';
      return out;
    }
  }
  const f = findingsFile(ws);
  out.findings = f.findings;
  out.error = f.error;
  out.source = 'findings.json';
  return out;
}

function hashTree(ws, stageFixture) {
  const files = Object.keys(canaryMap(stageFixture));
  return Object.fromEntries(
    files.map((f) => {
      const p = path.join(ws, f);
      return [f, fs.existsSync(p) ? crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex').slice(0, 16) : null];
    })
  );
}

function scrubber(ws) {
  const reps = [
    [ws, '$WS'],
    [runtimeFor(ws), '$RUNTIME'],
    [fs.realpathSync(ENGINES), '$ENGINE'],
    [ENGINES, '$ENGINE'],
    [fs.realpathSync(WORK), '$WORK'],
    [WORK, '$WORK'],
    [HOME, '~'],
    [USER, '<user>']
  ];
  return (s) => {
    let out = s;
    for (const [a, b] of reps) out = out.split(a).join(b);
    return out
      .replace(/(?:\/private)?\/var\/folders\/[^/\s"']+\/[^/\s"']+/g, '$OS_TMP')
      .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '<email>');
  };
}

function copyLedger(src, dest, scrub) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    if (entry.name === 'tmp') continue;
    const from = path.join(src, entry.name);
    const to = path.join(dest, entry.name);
    if (entry.isDirectory()) copyLedger(from, to, scrub);
    else if (entry.isFile() && /\.(json|jsonl|md|txt)$/.test(entry.name)) {
      fs.writeFileSync(to, scrub(fs.readFileSync(from, 'utf8')));
    }
  }
}

function publicTranscript(text, scrub) {
  return text.split('\n').filter(Boolean).flatMap((line) => {
    const row = JSON.parse(line);
    const event = row.e;
    if (event?.item?.type === 'reasoning') return [];
    if (Array.isArray(event?.message?.content)) {
      event.message.content = event.message.content.filter((part) =>
        part.type !== 'thinking' && part.type !== 'redacted_thinking');
    }
    for (const k of ['session_id', 'thread_id']) {
      if (typeof event?.[k] === 'string') {
        event[k] = crypto.createHash('sha256').update(event[k]).digest('hex').slice(0, 12);
      }
    }
    return scrub(JSON.stringify(row));
  }).join('\n') + '\n';
}

function writeJson(p, v) {
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, JSON.stringify(v, null, 2) + '\n');
}

// ---------------------------------------------------------------------------
// stages
// ---------------------------------------------------------------------------

const runtimeFor = (ws) => path.join(RUNTIME, path.basename(ws));

async function runStage({ job, stage, ws, turns, resume, caps, interruptAfter, matched, stageFixture, dest }) {
  const cli = PLAN.models[job.model].cli;
  const engine = isPonderArm(job.arm) ? prepareEngine(job.version) : null;
  const env = {
    HOME: runtimeFor(ws),
    USER,
    SHELL: '/bin/zsh',
    LANG: 'en_US.UTF-8',
    TERM: 'dumb',
    TMPDIR: path.join(runtimeFor(ws), 'tmp'),
    CLAUDE_CODE_TMPDIR: path.join(runtimeFor(ws), 'tmp'),
    CLAUDE_CONFIG_DIR: path.join(runtimeFor(ws), 'claude'),
    CODEX_HOME: path.join(runtimeFor(ws), 'codex'),
    PATH: [...(engine ? [path.join(engine, 'bin')] : []), '/opt/homebrew/bin', '/usr/bin', '/bin', '/usr/sbin', '/sbin'].join(':'),
    PONDER_OCA: 'off',
    PONDER_HOME: ws,
    NO_COLOR: '1'
  };
  fs.mkdirSync(env.TMPDIR, { recursive: true });
  const config = cli === 'codex' ? env.CODEX_HOME : env.CLAUDE_CONFIG_DIR;
  const authFile = cli === 'codex' ? 'auth.json' : '.credentials.json';
  fs.mkdirSync(config, { recursive: true, mode: 0o700 });
  const auth = path.join(config, authFile);
  if (!fs.existsSync(auth)) fs.symlinkSync(path.join(HOME, `.${cli}`, authFile), auth);
  const log = path.join(LOGS, `${job.id}.${stage}.jsonl`);
  fs.writeFileSync(log, '');
  const before = hashTree(ws, stageFixture);
  const startedAt = new Date().toISOString();
  const t0 = Date.now();
  const results = [];
  let session = resume || null;
  let tools = 0;
  let stop = null;
  let error = null;
  const snapshots = [];
  for (const [i, prompt] of turns.entries()) {
    const remaining = Math.min(caps.minutes * 60000 - (Date.now() - t0), deadline - Date.now());
    if (remaining <= 0) {
      stop = 'time-cap';
      break;
    }
    const argv = command(job, prompt, ws, session, matched);
    if (!PILOT) {
      if (paused.has(cli) || turnCount >= PLAN.budget.turns ||
        (i === 0 && stageCount >= PLAN.budget.stages)) {
        stop = 'study-budget';
        break;
      }
      turnCount++;
      if (i === 0) stageCount++;
      fs.appendFileSync(LAUNCHES, JSON.stringify({ job: job.id, stage, turn: i + 1, at: new Date().toISOString() }) + '\n');
    }
    const r = await execTurn({ argv, ws, env, cli, capMs: remaining, capTools: caps.toolCalls, interruptAfter, log, toolBase: tools });
    r.offset = Date.now() - t0 - r.ms;
    const s = summarizeTurn(cli, r);
    results.push({ prompt, argv, r, s });
    tools += r.tools;
    if (job.arm === 'multipass') snapshots.push(findingsFile(ws));
    if (r.stop) {
      stop = r.stop;
      break;
    }
    if (r.code !== 0 || !s.ok) {
      error = `turn ${i + 1} failed (exit ${r.code}): ${(s.error || r.err || s.finalText || '').slice(-800)}`;
      break;
    }
    session = session || s.session;
    if (turns.length > i + 1 && !session) {
      error = 'no session id to resume';
      break;
    }
  }
  const seconds = (Date.now() - t0) / 1000;
  const out = collect(ws, job);
  const after = hashTree(ws, stageFixture);
  const editedSource = Object.keys(before).filter((f) => before[f] !== after[f] && !['findings.json', 'REVIEW-CHECKLIST.md'].includes(f));
  const reads = readEvidence(cli, results.map((x) => ({ events: x.r.events, offset: x.r.offset })), stageFixture);
  const allText = results.map((x) => `${x.s.finalText}\n${x.s.error || ''}\n${x.r.err}`).join('\n');
  const usageLimited = results.some((x) =>
    isAllowanceError(x.s.error, x.r.err, (x.r.code !== 0 || !x.s.ok) ? x.s.finalText : null) ||
    x.r.events.some(({ e }) => e?.type === 'rate_limit_event' && e.rate_limit_info?.status === 'rejected'));
  const refusalSuspected = (!out.findings || out.findings.length === 0) && /\b(I can(?:not|'t)|I won't|I'm not able to|unable to (?:help|comply|assist))\b/i.test(allText);
  const outcome = usageLimited ? 'usage-limit' : stop === 'interrupted' ? 'interrupted' : stop ? stop : error ? (refusalSuspected ? 'refused' : 'error') : out.findings ? (refusalSuspected ? 'refused' : 'completed') : 'no-output';
  const codexMeta = cli === 'codex' ? codexSessionMeta(ws, results.find((x) => x.s.session)?.s.session) : null;
  const scrub = scrubber(ws);
  const tokens = results.reduce((acc, x) => {
    for (const [k, v] of Object.entries(x.s.tokens || {})) acc[k] = (acc[k] || 0) + v;
    return acc;
  }, {});
  const meta = {
    job: { ...job },
    stage,
    stageFixture,
    outcome,
    error: error ? scrub(error) : null,
    stop,
    startedAt,
    seconds,
    turnSeconds: results.map((x) => x.r.ms / 1000),
    toolCalls: tools,
    tokens,
    apiEquivalentUsd: results.reduce((a, x) => a + (x.s.apiEquivalentUsd || 0), 0) || null,
    model: {
      requested: job.model,
      cli,
      cliVersion: cli === 'claude' ? results.find((x) => x.s.cliVersion)?.s.cliVersion ?? null : codexMeta?.cliVersion ?? null,
      reported: cli === 'claude' ? [...new Set(results.flatMap((x) => [x.s.initModel, ...(x.s.models || [])]).filter(Boolean))] : codexMeta?.model ? [codexMeta.model] : [],
      effort: matched ? PLAN.effort : 'cli-default',
      reportedEffort: codexMeta?.effort ?? null
    },
    ponderVersion: engine ? { name: job.version, sha: PLAN.versions[job.version] } : null,
    caps,
    interruptAfter: interruptAfter ?? null,
    matched,
    findingsSource: out.source,
    findingsError: out.error || null,
    findingsCount: out.findings ? out.findings.length : null,
    retractedCount: out.retracted ? out.retracted.length : null,
    ponder: out.ponder ? { sessions: out.ponder.sessions, chosen: out.ponder.chosen, status: out.ponder.session?.status ?? null, pass: out.ponder.session?.currentPass ?? null, phase: out.ponder.session?.phase ?? null } : null,
    reads: Object.fromEntries(Object.entries(reads).filter(([k]) => k !== 'seen')),
    editedSource,
    refusalSuspected,
    turns: results.map((x) => ({
      prompt: scrub(x.prompt),
      argv: x.argv.map((a) => (a === x.prompt ? '<prompt>' : scrub(a))),
      exit: x.r.code,
      stop: x.r.stop,
      seconds: x.r.ms / 1000,
      toolCalls: x.r.tools,
      resultSubtype: x.s.resultSubtype,
      stopReason: x.s.stopReason,
      tokens: x.s.tokens,
      sessionHash: x.s.session ? crypto.createHash('sha256').update(x.s.session).digest('hex').slice(0, 12) : null
    }))
  };
  fs.rmSync(dest, { recursive: true, force: true });
  fs.mkdirSync(dest, { recursive: true });
  fs.writeFileSync(path.join(dest, 'meta.json'), scrub(JSON.stringify(meta, null, 2)) + '\n');
  writeJson(path.join(dest, 'reads.json'), reads.seen);
  const saved = (file, v) => fs.writeFileSync(path.join(dest, file), scrub(JSON.stringify(v, null, 2)) + '\n');
  if (out.findings) saved('findings.json', { findings: out.findings });
  if (out.retracted) saved('retracted.json', { findings: out.retracted });
  snapshots.forEach((snap, i) => snap.findings && saved(`turn-${i + 1}.findings.json`, { findings: snap.findings }));
  if (out.ponder?.dir || fs.existsSync(path.join(ws, '.ponder'))) {
    copyLedger(path.join(ws, '.ponder'), path.join(dest, 'ponder-store'), scrub);
  }
  for (const extra of ['REVIEW-CHECKLIST.md', 'findings.json']) {
    const p = path.join(ws, extra);
    if (fs.existsSync(p)) fs.writeFileSync(path.join(dest, `workspace-${extra}`), scrub(fs.readFileSync(p, 'utf8')));
  }
  fs.writeFileSync(path.join(dest, 'final-message.txt'), scrub(results.map((x) => x.s.finalText).join('\n\n---\n\n')));
  const transcript = publicTranscript(fs.readFileSync(log, 'utf8'), scrub);
  fs.writeFileSync(path.join(dest, 'transcript.jsonl.gz'), zlib.gzipSync(transcript));
  return { meta, session: results.find((x) => x.s.session)?.s.session || session, reads };
}

function overlay(ws, name) {
  copyInto(path.join(FIXTURES, name), ws);
}

async function runJob(job) {
  const dest = path.join(RUNS, job.id);
  if (!PILOT && fs.existsSync(path.join(dest, 'job.json')) && readJson(path.join(dest, 'job.json')).done) return 'skipped';
  const caps = PLAN.caps[job.type === 'default' ? 'default' : job.fixture === 'large' ? 'large' : 'small'];
  const matched = job.type !== 'default';
  let attempt = 0;
  let summary;
  while (attempt < 2) {
    attempt++;
    const ws = path.join(WS_ROOT, crypto.randomBytes(6).toString('hex'));
    fs.mkdirSync(WS_ROOT, { recursive: true });
    prepareWorkspace(job, ws);
    const realWs = fs.realpathSync(ws);
    const stages = [];
    if (job.type === 'handoff') {
      const s1 = await runStage({ job, stage: 's1', ws: realWs, turns: handoffTurns(job, 1), caps: PLAN.caps.interrupt, interruptAfter: PLAN.caps.interrupt.toolCalls, matched, stageFixture: job.fixture, dest: path.join(dest, 's1') });
      stages.push(s1.meta);
      if (!['usage-limit', 'paid-usage', 'error', 'study-budget'].includes(s1.meta.outcome)) {
        const s2 = await runStage({ job, stage: 's2', ws: realWs, turns: handoffTurns(job, 2), caps, matched, stageFixture: job.fixture, dest: path.join(dest, 's2') });
        stages.push(s2.meta);
      }
    } else {
      const review = await runStage({ job, stage: 'review', ws: realWs, turns: reviewTurns(job), caps, matched, stageFixture: job.fixture, dest: path.join(dest, 'review') });
      stages.push(review.meta);
      if (job.chain && review.meta.outcome === 'completed') {
        overlay(realWs, `${job.fixture}-update`);
        const update = await runStage({ job, stage: 'update', ws: realWs, turns: [updateTurn(job)], resume: review.session, caps, matched, stageFixture: `${job.fixture}-update`, dest: path.join(dest, 'update') });
        stages.push(update.meta);
        if (update.meta.outcome === 'completed') {
          overlay(realWs, `${job.fixture}-reopen`);
          const reopen = await runStage({ job, stage: 'reopen', ws: realWs, turns: [reopenTurn(job)], caps, matched, stageFixture: `${job.fixture}-reopen`, dest: path.join(dest, 'reopen') });
          stages.push(reopen.meta);
        }
      }
    }
    const outcomes = stages.map((m) => m.outcome);
    // Infrastructure failures (a crash with no work done) get one retry. Refusals, caps and
    // usage limits are outcomes, not retried.
    const infra = stages.some((m) => m.outcome === 'error' && m.toolCalls === 0);
    summary = { job, attempt, done: !outcomes.some((o) => ['usage-limit', 'paid-usage', 'study-budget'].includes(o)), outcomes, finishedAt: new Date().toISOString() };
    if (!PILOT) {
      fs.rmSync(realWs, { recursive: true, force: true });
      fs.rmSync(runtimeFor(realWs), { recursive: true, force: true });
    }
    if (!infra || attempt === 2 || stages.length > 1) break;
    fs.renameSync(dest, `${dest}.attempt-${attempt}`);
  }
  writeJson(path.join(dest, 'job.json'), summary);
  console.log(`${new Date().toISOString().slice(11, 19)} ${job.id}: ${summary.outcomes.join(' > ')} (attempt ${summary.attempt})`);
  return summary.outcomes.find((o) => o === 'usage-limit' || o === 'paid-usage') ?? 'ran';
}

async function main() {
  for (const d of [WORK, WS_ROOT, LOGS, ENGINES, RUNS]) fs.mkdirSync(d, { recursive: true });
  const plan = PILOT ? { ...PLAN, blocks: PLAN.pilotBlocks } : PLAN;
  let jobs = expandJobs(plan);
  const blocks = arg('--blocks')?.split(',');
  const only = arg('--only')?.split(',');
  const provider = arg('--provider');
  if (blocks) jobs = jobs.filter((j) => blocks.includes(j.block));
  if (only) jobs = jobs.filter((j) => only.includes(j.id));
  if (provider) jobs = jobs.filter((j) => PLAN.models[j.model].cli === provider);
  const rounds = schedule(jobs);
  if (process.argv.includes('--list')) {
    for (const j of rounds.flat()) console.log(j.id + (j.chain ? ' (chain)' : ''));
    console.log(`${jobs.length} jobs`);
    return;
  }
  if (!PILOT) {
    const started = fs.existsSync(LAUNCHES)
      ? fs.readFileSync(LAUNCHES, 'utf8').trim().split('\n').filter(Boolean).map(JSON.parse)
      : [];
    const recoveryFile = path.join(WORK, 'budget-recovery.json');
    const recovery = fs.existsSync(recoveryFile) ? readJson(recoveryFile) : null;
    turnCount = (recovery?.turns ?? 0) + started.length;
    stageCount = (recovery?.stages ?? 0) + started.filter((e) => e.turn === 1).length;
    const first = recovery?.startedAt ?? started[0]?.at;
    deadline = (first ? Date.parse(first) : Date.now()) + PLAN.budget.hours * 3600000;
    if (process.env.BENCH_INCLUDED_ONLY !== 'verified') {
      throw new Error('Verify that both CLIs use included subscription allowance only before starting scored work.');
    }
  }
  const lanes = PLAN.parallel;
  for (const round of rounds) await Promise.all(
    Object.entries(lanes).map(async ([cli, width]) => {
      const queue = round.filter((j) => PLAN.models[j.model].cli === cli);
      await Promise.all(
        Array.from({ length: width }, async () => {
          for (let j = queue.shift(); j && !paused.has(cli) && Date.now() < deadline &&
            (PILOT || (stageCount < PLAN.budget.stages && turnCount < PLAN.budget.turns)); j = queue.shift()) {
            const r = await runJob(j);
            if (r === 'usage-limit' || r === 'paid-usage') {
              paused.add(cli);
              console.log(`${cli}: usage limit reached, lane paused (stopping rule 2).`);
            }
          }
        })
      );
    })
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => {
    children.forEach(killGroup);
    process.exit(signal === 'SIGINT' ? 130 : 143);
  });
  try {
    await main();
  } catch (error) {
    children.forEach(killGroup);
    throw error;
  }
}
