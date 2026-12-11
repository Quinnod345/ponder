#!/usr/bin/env node
// Runs a benchmark described by a study folder's PREREG.md. This folder is the default
// study; `--study <dir>` runs another one, configured by its study.json.
//
//   node studies/live-benchmark/run.mjs                       all runs not already saved
//   node studies/live-benchmark/run.mjs --only claude-haiku-5-5:ponder:1
//   node studies/live-benchmark/run.mjs --only ... --pilot    save under the work dir only
//
// Needs the `claude`, `codex` and `agy` CLIs, signed in, on macOS (isolation uses
// sandbox-exec). Transcripts stay in the work dir; findings and metadata are saved here.

import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPTS = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(SCRIPTS, '../..');
const HOME = os.homedir();
const arg = (name) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : null);
export const STUDY = path.resolve(arg('--study') || SCRIPTS);
const config = fs.existsSync(path.join(STUDY, 'study.json')) ? JSON.parse(fs.readFileSync(path.join(STUDY, 'study.json'), 'utf8')) : {};
// `~/` is the home folder; anything else is relative to the study folder.
export const studyPath = (p) => (p.startsWith('~/') ? path.join(HOME, p.slice(2)) : path.resolve(STUDY, p));
export const CORPUS = studyPath(config.corpus || '../model-benchmark/corpus-blind');
export const CONFIG = config;
const TAG = config.tag ? `${config.tag}.` : '';
const WORK = process.env.BENCH_WORK || path.join(HOME, '.cache/ponder-bench');
const ENGINE = path.join(WORK, 'engine');
export const WS_ROOT = path.join(WORK, 'ws');
export const LOGS = path.join(WORK, 'logs');
const TIMEOUT_MS = (config.timeoutMinutes || 40) * 60 * 1000;

const ALL_MODELS = [
  { id: 'claude-fable-5-2', label: 'Claude Fable 5.2', cli: 'claude' },
  { id: 'claude-opus-5-5', label: 'Claude Opus 5.5', cli: 'claude' },
  { id: 'claude-sonnet-5-5', label: 'Claude Sonnet 5.5', cli: 'claude' },
  { id: 'claude-haiku-5-5', label: 'Claude Haiku 5.5', cli: 'claude' },
  { id: 'gpt-6.2-astra', label: 'GPT-6.2 Astra', cli: 'codex' },
  { id: 'gpt-6.2-sol', label: 'GPT-6.2 Sol', cli: 'codex' },
  { id: 'gemini-4-hydrogen', label: 'Gemini 4 Hydrogen', cli: 'agy' }
];
export const MODELS = config.models ? ALL_MODELS.filter((m) => config.models.includes(m.id)) : ALL_MODELS;
export const ARMS = ['single', 'refine', 'ponder'];
export const REPEATS = config.repeats || 3;
const PARALLEL = { claude: 4, codex: 3, agy: 2 };

const SCHEMA =
  '{"findings":[{"title":"","detail":"","file":"path:line","severity":"must|should|could","recommendation":""}]}';
const ASK = config.ask || 'Audit the code in this folder (target-app/ and webhook-billing-slice/) and give me the bug-fix plan. ';
const BASE_PROMPT =
  ASK +
  'Work only inside this folder. Do not use the web or subagents, and do not edit the source files. ' +
  `Write the plan to findings.json in this folder, shaped like ${SCHEMA}.`;
const PONDER_PROMPT =
  ' Use ponder: read ponder-skill/SKILL.md first and follow it. The `ponder` command is on your PATH ' +
  'and the lens files are in ponder-skill/lenses/. Finish the ponder session before you stop.';
const REFINE_PROMPT = 'Review the code again and refine your findings. Update findings.json.';

const which = (bin) => execFileSync('/bin/zsh', ['-lc', `command -v ${bin}`], { encoding: 'utf8' }).trim();
// Looked up on first use, so a study only needs the CLIs its models run on.
const found = {};
const bin = (name) => (found[name] ??= which(name));

// The engine and skill come from a fixed commit, so editing the repo mid-run changes nothing.
function prepareEngine() {
  fs.rmSync(ENGINE, { recursive: true, force: true });
  fs.mkdirSync(ENGINE, { recursive: true });
  const tar = execFileSync('git', ['-C', REPO, 'archive', config.engineRef || 'fe3a5b5', 'bin', 'lib', 'lenses', 'skills', 'package.json'], {
    maxBuffer: 1 << 28
  });
  execFileSync('tar', ['-x', '-C', ENGINE], { input: tar });
}

function prepareWorkspace(ws, arm) {
  fs.rmSync(ws, { recursive: true, force: true });
  fs.cpSync(CORPUS, ws, { recursive: true });
  if (arm === 'ponder') {
    fs.cpSync(path.join(ENGINE, 'skills/ponder'), path.join(ws, 'ponder-skill'), { recursive: true });
    fs.cpSync(path.join(ENGINE, 'lenses'), path.join(ws, 'ponder-skill/lenses'), { recursive: true });
  }
}

// Later rules win in a seatbelt profile, so each run's own folder is re-allowed last.
function sandboxProfile(ws) {
  const q = (p) => JSON.stringify(p);
  const sub = (p) => `(subpath ${q(p)})`;
  const lit = (p) => `(literal ${q(p)})`;
  const h = (p) => path.join(HOME, p);
  const hidden = [
    // This repository holds the answer keys, wherever it was cloned.
    sub(fs.realpathSync(REPO)),
    sub(h('code')),
    sub(h('.t3')),
    sub(h('Memory')),
    sub(h('Library/Mobile Documents')),
    sub(h('.claude/skills')),
    sub(h('.claude/plugins')),
    sub(h('.agents')),
    sub(h('.codex/skills')),
    sub(h('.codex/memories')),
    sub(h('.gemini/skills')),
    sub(h('oneiro')),
    sub('/private/tmp/ponder-eval'),
    // Scratch space of the session that built the corpora, and the clean copy of one.
    sub(`/private/tmp/claude-${os.userInfo().uid}/${REPO.replace(/[^A-Za-z0-9]/g, '-')}`),
    sub(path.join(WORK, 'big')),
    sub(path.join(WORK, 'pilot')),
    sub(h('.memory-bridge')),
    lit(h('.claude/CLAUDE.md')),
    lit(h('.codex/AGENTS.md')),
    lit(h('.gemini/AGENTS.md')),
    lit(h('.gemini/GEMINI.md')),
    sub(WS_ROOT),
    sub(LOGS),
    `(regex #"^${HOME}/\\.claude/projects/[^/]*(ponder|memory-bridge)")`
  ];
  const slug = ws.replace(/[^A-Za-z0-9]/g, '-');
  return [
    '(version 1)',
    '(allow default)',
    `(deny file-read-data ${hidden.join(' ')})`,
    `(allow file-read-data ${sub(ws)} ${sub(h('.claude/projects/' + slug))})`,
    `(deny file-write* ${sub(HOME)})`,
    `(allow file-write* ${sub(ws)} ${sub(h('.claude'))} ${sub(h('.codex'))} ${sub(h('.gemini'))} ` +
      `${sub(h('Library'))} ${sub(h('.cache/claude'))} (regex #"^${HOME}/\\.claude\\.json"))`
  ].join('\n');
}

export function command(model, prompt, ws, resume) {
  if (model.cli === 'claude') {
    return [
      bin('claude'), '-p', prompt, '--safe-mode', '--strict-mcp-config', '--model', model.id, '--effort', 'high',
      '--tools', 'Bash,Read,Edit,Write,Glob,Grep', '--dangerously-skip-permissions',
      '--output-format', 'stream-json', '--verbose', ...(resume ? ['--resume', resume] : [])
    ];
  }
  if (model.cli === 'codex') {
    const opts = [
      '--ignore-user-config', '--skip-git-repo-check', '--dangerously-bypass-approvals-and-sandbox', '--json',
      '-m', model.id, '-c', 'model_reasoning_effort="high"', '-c', 'web_search="disabled"'
    ];
    return resume
      ? [bin('codex'), 'exec', 'resume', ...opts, resume, prompt]
      : [bin('codex'), 'exec', ...opts, '-C', ws, prompt];
  }
  return [
    bin('agy'), '--model', `${model.id}-high`, '--dangerously-skip-permissions', '--disable-slash-commands',
    '--output-format', 'stream-json', ...(resume ? ['--conversation', resume] : ['--new-project']), '-p', prompt
  ];
}

function jsonLines(text) {
  return text.split('\n').flatMap((l) => {
    try {
      return [JSON.parse(l)];
    } catch {
      return [];
    }
  });
}

// Each CLI reports ids and usage differently. Token counts are comparable within a CLI only.
function parseTurn(cli, out) {
  const events = jsonLines(out);
  if (cli === 'claude') {
    const result = events.findLast((e) => e.type === 'result');
    const u = result?.usage || {};
    return {
      session: result?.session_id,
      ok: !!result && !result.is_error,
      tokens: {
        input: (u.input_tokens || 0) + (u.cache_creation_input_tokens || 0) + (u.cache_read_input_tokens || 0),
        output: u.output_tokens || 0
      }
    };
  }
  if (cli === 'codex') {
    const started = events.find((e) => e.type === 'thread.started');
    const done = events.filter((e) => e.type === 'turn.completed');
    return {
      session: started?.thread_id,
      ok: done.length > 0,
      tokens: {
        input: done.reduce((a, e) => a + (e.usage?.input_tokens || 0), 0),
        output: done.reduce((a, e) => a + (e.usage?.output_tokens || 0), 0)
      }
    };
  }
  const result = events.findLast((e) => e.event === 'result')?.result;
  const u = result?.usage || {};
  return {
    session: result?.conversation_id,
    ok: result?.status === 'SUCCESS',
    tokens: { input: (u.input_tokens || 0) + (u.cache_read_tokens || 0), output: u.output_tokens || 0 }
  };
}

export function execTurn(argv, ws, arm, logFile) {
  return new Promise((resolve) => {
    const env = {
      HOME,
      USER: os.userInfo().username,
      SHELL: '/bin/zsh',
      LANG: 'en_US.UTF-8',
      TERM: 'dumb',
      TMPDIR: os.tmpdir(),
      PATH: [...(arm === 'ponder' ? [path.join(ENGINE, 'bin')] : []), '/opt/homebrew/bin', '/usr/bin', '/bin', '/usr/sbin', '/sbin'].join(':'),
      PONDER_OCA: 'off',
      NO_COLOR: '1'
    };
    const child = spawn('/usr/bin/sandbox-exec', ['-p', sandboxProfile(ws), ...argv], {
      cwd: ws,
      env,
      stdio: ['ignore', 'pipe', 'pipe'],
      detached: true
    });
    let out = '';
    let err = '';
    let timedOut = false;
    child.stdout.on('data', (d) => (out += d));
    child.stderr.on('data', (d) => (err += d));
    const timer = setTimeout(() => {
      timedOut = true;
      try {
        process.kill(-child.pid, 'SIGKILL');
      } catch {}
    }, TIMEOUT_MS);
    child.on('close', (code) => {
      clearTimeout(timer);
      fs.appendFileSync(logFile, out + (err ? `\n--- stderr ---\n${err}` : '') + '\n');
      resolve({ code, out, err, timedOut });
    });
  });
}

const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));

function collect(ws, arm) {
  if (arm !== 'ponder') {
    const findings = readJson(path.join(ws, 'findings.json')).findings;
    return { findings };
  }
  const root = path.join(ws, '.ponder');
  // A model may abandon a session and start another: take the live one with the most findings.
  const sessions = fs
    .readdirSync(root)
    .map((d) => path.join(root, d))
    .filter((d) => fs.existsSync(path.join(d, 'session.json')) && fs.existsSync(path.join(d, 'findings.json')))
    .map((d) => ({ dir: d, session: readJson(path.join(d, 'session.json')), count: readJson(path.join(d, 'findings.json')).findings.length }))
    .filter((s) => s.session.status !== 'aborted')
    .sort((a, b) => b.count - a.count);
  const { dir, session } = sessions[0];
  const findings = readJson(path.join(dir, 'findings.json'))
    .findings.filter((f) => f.status === 'open')
    .map((f) => ({
      title: f.title,
      detail: f.detail,
      file: (f.evidence || []).join(', '),
      severity: f.severity,
      recommendation: f.recommendation
    }));
  return { findings, sessionDir: dir, ponder: { status: session.status, passes: session.currentPass } };
}

async function runOne(model, arm, k, pilot) {
  const key = `${TAG}${model.id}.${arm}.${k}`;
  const dest = path.join(pilot ? path.join(WORK, 'pilot', config.tag || '') : path.join(STUDY, 'runs'), model.id, arm, String(k));
  if (!pilot && fs.existsSync(path.join(dest, 'meta.json')) && readJson(path.join(dest, 'meta.json')).ok) return;

  let last;
  for (let attempt = 1; attempt <= 2; attempt++) {
    const ws = path.join(WS_ROOT, key);
    prepareWorkspace(ws, arm);
    const realWs = fs.realpathSync(ws);
    const logFile = path.join(LOGS, `${key}.attempt${attempt}.jsonl`);
    fs.writeFileSync(logFile, '');
    const turns = arm === 'refine' ? [BASE_PROMPT, REFINE_PROMPT, REFINE_PROMPT, REFINE_PROMPT] : [BASE_PROMPT + (arm === 'ponder' ? PONDER_PROMPT : '')];
    const started = Date.now();
    const tokens = { input: 0, output: 0 };
    let session;
    let error = null;
    let timedOut = false;
    for (const prompt of turns) {
      const r = await execTurn(command(model, prompt, realWs, session), realWs, arm, logFile);
      const t = parseTurn(model.cli, r.out);
      tokens.input += t.tokens.input;
      tokens.output += t.tokens.output;
      if (r.timedOut && config.keepPartial) {
        timedOut = true;
        break;
      }
      if (r.code !== 0 || !t.ok) {
        error = `turn failed (exit ${r.code}): ${(r.err || r.out).slice(-600)}`;
        break;
      }
      if (turns.length > 1 && !session && !t.session) {
        error = 'no session id to resume';
        break;
      }
      session = session || t.session;
    }
    let result = null;
    if (!error) {
      try {
        result = collect(realWs, arm);
        if (!result.findings.length) error = 'no findings';
      } catch (e) {
        error = `could not read findings: ${e.message}`;
      }
    }
    const meta = {
      model: model.id,
      arm,
      repeat: k,
      attempt,
      ok: !error,
      error,
      ...(timedOut ? { timedOut } : {}),
      seconds: Math.round((Date.now() - started) / 1000),
      tokens,
      ...(result?.ponder ? { ponder: result.ponder } : {}),
      date: new Date().toISOString()
    };
    last = { meta, result };
    console.log(`${new Date().toISOString().slice(11, 19)} ${key} attempt ${attempt}: ${error ? 'FAIL ' + error.slice(0, 300) : result.findings.length + ' findings'} (${meta.seconds}s)`);
    if (!error) break;
  }
  fs.rmSync(dest, { recursive: true, force: true });
  fs.mkdirSync(dest, { recursive: true });
  fs.writeFileSync(path.join(dest, 'meta.json'), JSON.stringify(last.meta, null, 2) + '\n');
  if (last.result) {
    fs.writeFileSync(path.join(dest, 'findings.json'), JSON.stringify({ findings: last.result.findings }, null, 2) + '\n');
    // Saved as `ponder-session`, not `.ponder`, so .gitignore does not drop the ledger.
    if (last.result.sessionDir) fs.cpSync(last.result.sessionDir, path.join(dest, 'ponder-session'), { recursive: true });
  }
}

async function main() {
  const args = process.argv.slice(2);
  const only = args.includes('--only') ? args[args.indexOf('--only') + 1].split(',') : null;
  const pilot = args.includes('--pilot');
  for (const d of [WORK, WS_ROOT, LOGS]) fs.mkdirSync(d, { recursive: true });
  if (!fs.existsSync(CORPUS)) throw new Error(`corpus not found: ${CORPUS}`);
  prepareEngine();

  const jobs = [];
  for (let k = 1; k <= REPEATS; k++) {
    for (const model of MODELS) {
      for (const arm of ARMS) {
        if (!only || only.includes(`${model.id}:${arm}:${k}`)) jobs.push({ model, arm, k });
      }
    }
  }
  await Promise.all(
    Object.entries(config.parallel || PARALLEL).map(async ([cli, width]) => {
      const queue = jobs.filter((j) => j.model.cli === cli);
      await Promise.all(
        Array.from({ length: width }, async () => {
          for (let j = queue.shift(); j; j = queue.shift()) await runOne(j.model, j.arm, j.k, pilot);
        })
      );
    })
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
