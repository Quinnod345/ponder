import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';
import { execFileSync, spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { isAllowanceError } from '../fresh-2026-12/allowance.mjs';

export const HERE = path.dirname(fileURLToPath(import.meta.url));
export const read = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
export const plan = read(path.join(HERE, 'plan.json'));
export const runtime = path.join(HERE, '.runtime');
const userHome = os.homedir();
const children = new Set();
const failedLanes = new Set();
const programs = new Map();
const engines = new Map();
const rubric = fs.readFileSync(path.join(HERE, 'DECISION.md'), 'utf8');
const repo = execFileSync('git', ['-C', HERE, 'rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
let scratch;
export const write = (file, data) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file + '.tmp', JSON.stringify(data, null, 2) + '\n');
  fs.renameSync(file + '.tmp', file);
};

export function shuffled(values, seed) {
  let state = seed >>> 0;
  const out = values.slice();
  for (let i = out.length - 1; i > 0; i--) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const j = state % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function jobs(arms) {
  return shuffled(Object.keys(plan.models).flatMap((model) =>
    plan.cases.flatMap((caseId) => arms.flatMap((arm) =>
      Array.from({ length: plan.reps }, (_, i) => ({
        id: [model, caseId, arm, i + 1].join('__'), model, caseId, arm, rep: i + 1
      }))))), plan.seed);
}

export function fixture(caseId, phase = 'initial') {
  const f = read(path.join(HERE, 'fixtures', caseId + '.json'));
  return { name: f.name, brief: f.brief, constraints: f[phase === 'update' ? 'amendment' : 'initial'], components: f.components };
}

function bin(cli) {
  if (!programs.has(cli)) {
    const program = execFileSync('/bin/zsh', ['-lc', 'command -v ' + cli], { encoding: 'utf8' }).trim();
    programs.set(cli, fs.realpathSync(program));
  }
  return programs.get(cli);
}

function initScratch() {
  scratch ??= fs.mkdtempSync('/private/tmp/pi-');
  fs.mkdirSync(runtime, { recursive: true, mode: 0o700 });
  return scratch;
}

function engineFor(revision) {
  const sha = plan.revisions[revision];
  if (!sha) return null;
  if (engines.has(sha)) return engines.get(sha);
  const dir = path.join(initScratch(), 'engine-' + sha.slice(0, 7));
  fs.mkdirSync(dir);
  const tar = execFileSync('git', ['-C', repo, 'archive', sha, 'bin', 'lib', 'lenses', 'skill', 'package.json'], { maxBuffer: 16 * 1024 * 1024 });
  execFileSync('tar', ['-x', '-C', dir], { input: tar });
  engines.set(sha, dir);
  return dir;
}

export function createWorkspace(engine = null) {
  const run = fs.mkdtempSync(path.join(initScratch(), 'w-'));
  const ws = path.join(run, 'case');
  const home = path.join(run, 'home');
  fs.mkdirSync(ws);
  fs.mkdirSync(home, { mode: 0o700 });
  fs.mkdirSync(path.join(home, 'tmp'));
  if (engine) {
    fs.cpSync(path.join(engine, 'skill/ponder'), path.join(ws, 'ponder-skill'), { recursive: true, dereference: true });
    fs.cpSync(path.join(engine, 'lenses'), path.join(ws, 'ponder-skill/lenses'), { recursive: true });
  }
  return { run, ws, home, engine };
}

function envFor(cli, ctx) {
  const { ws, home, engine } = ctx;
  const config = path.join(home, cli);
  fs.mkdirSync(config, { recursive: true, mode: 0o700 });
  const file = cli === 'claude' ? '.credentials.json' : 'auth.json';
  const auth = path.join(config, file);
  if (!fs.existsSync(auth)) fs.symlinkSync(path.join(userHome, '.' + cli, file), auth);
  return {
    HOME: home, SHELL: '/bin/zsh', LANG: 'en_US.UTF-8', TERM: 'dumb',
    TMPDIR: path.join(home, 'tmp'), CLAUDE_CODE_TMPDIR: path.join(home, 'tmp'),
    CLAUDE_CONFIG_DIR: config, CODEX_HOME: config,
    PATH: [engine && path.join(engine, 'bin'), '/opt/homebrew/bin', '/usr/bin', '/bin', '/usr/sbin', '/sbin'].filter(Boolean).join(':'),
    PONDER_OCA: 'off', PONDER_HOME: ws, NO_COLOR: '1'
  };
}

function argsFor(cli, model, ctx, prompt, resume, noTools) {
  const { ws, home, engine } = ctx;
  if (cli === 'claude') {
    const settings = {
      permissions: { blockReadsOutsideWorkingDirectories: true, deny: ['Read(//Users/**)', 'Edit(//Users/**)', `Read(/${home}/**)`] },
      sandbox: {
        enabled: true, failIfUnavailable: true, allowUnsandboxedCommands: false,
        filesystem: { denyRead: ['/Users', '/Applications', '/Volumes', '/private/tmp', '/private/var/folders'], allowRead: [ws, engine, path.join(home, 'tmp')].filter(Boolean) },
        network: { allowedDomains: [] }
      }
    };
    return ['-p', prompt, '--safe-mode', '--strict-mcp-config', '--model', model, '--effort', plan.effort,
      '--setting-sources', '', '--settings', JSON.stringify(settings), '--tools', noTools ? '' : 'Bash,Read,Edit,Write,Glob,Grep',
      '--disallowedTools', 'WebFetch,WebSearch,Agent,Task', '--dangerously-skip-permissions',
      '--output-format', 'stream-json', '--verbose', ...(resume ? ['--resume', resume] : [])];
  }
  const readable = [engine && `${JSON.stringify(engine)}="read"`, '"/Users"="deny"', '"/Applications"="deny"', '"/Volumes"="deny"'].filter(Boolean);
  const opts = ['--ignore-user-config', '--skip-git-repo-check', '--json', '-m', model,
    '-c', 'approval_policy="never"', '-c', 'web_search="disabled"', '--disable', 'multi_agent',
    '-c', `model_reasoning_effort="${plan.effort}"`,
    '-c', 'default_permissions="ideation"',
    '-c', `permissions.ideation.filesystem={":minimal"="read", ":workspace_roots"="${noTools ? 'read' : 'write'}", "/opt/homebrew"="read", ${readable.join(', ')}}`,
    '-c', 'permissions.ideation.network.enabled=false', ...(noTools ? ['--disable', 'shell_tool'] : [])];
  return resume ? ['exec', 'resume', ...opts, resume, prompt] : ['exec', ...opts, '-C', ws, prompt];
}

function clean(text, ctx) {
  return String(text).replaceAll(ctx.ws, '$CASE').replaceAll(ctx.home, '$SESSION')
    .replaceAll(scratch, '$SCRATCH').replaceAll(userHome, '$HOME')
    .replace(/\/Users\/[\w.-]+(?:\/[\w./-]+)*/g, '<local-path>')
    .replace(/(?:\/private)?\/var\/folders\/[^/\s"']+\/[^/\s"']+/g, '$OS_TMP')
    .replace(/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/g, '<email>')
    .replace(/postgres(?:ql)?:\/\/[^\s"\\`]+/g, '<example-db-url>');
}

function kill(pid) {
  if (pid) try { process.kill(-pid, 'SIGKILL'); } catch {}
}

export async function invoke({ model, cli, ctx, prompt, resume, seconds, transcript, noTools = false }) {
  const program = bin(cli);
  const cliVersion = execFileSync(program, ['--version'], { encoding: 'utf8' }).trim();
  const argv = argsFor(cli, model, ctx, prompt, resume, noTools);
  const start = Date.now();
  const events = [];
  let stderr = '', final = '', session = null, printedModel = null, tools = 0;
  let usage = null, limit = false, overage = false, overageDisabled = false, capped = false;
  const child = spawn(program, argv, { cwd: ctx.ws, env: envFor(cli, ctx), detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
  children.add(child.pid);
  child.stderr.on('data', (buf) => { stderr += String(buf); });
  child.on('error', (error) => { stderr += error.message; });
  const timer = setTimeout(() => { capped = true; kill(child.pid); }, Math.max(1, seconds * 1000));
  const settled = new Promise((resolve) => child.on('close', resolve));
  for await (const line of readline.createInterface({ input: child.stdout })) {
    let e;
    try { e = JSON.parse(line); } catch { continue; }
    session ||= e.session_id || e.thread_id;
    if (e.type === 'system' && e.subtype === 'init') printedModel = e.model ?? null;
    if (e.type === 'rate_limit_event') {
      const info = e.rate_limit_info ?? {};
      limit ||= info.status === 'rejected';
      overage ||= info.isUsingOverage === true || info.overageEnabled === true;
      overageDisabled ||= info.overageEnabled === false || info.overageDisabledReason === 'org_level_disabled';
      if (overage) kill(child.pid);
    }
    if (e.type === 'result') { final = e.result || ''; usage = e.usage ?? null; }
    if (e.type === 'item.completed' && e.item?.type === 'agent_message') final = e.item.text;
    if (e.type === 'turn.completed') usage = e.usage ?? null;
    if (e.type === 'error' || e.type === 'turn.failed') stderr += JSON.stringify(e);
    if (e.type === 'item.started' && ['command_execution', 'file_change', 'mcp_tool_call'].includes(e.item?.type)) tools++;
    if (Array.isArray(e.message?.content)) {
      if (e.type === 'assistant') tools += e.message.content.filter((part) => part.type === 'tool_use').length;
      e.message.content = e.message.content.filter((part) => !['thinking', 'redacted_thinking'].includes(part.type));
    }
    if (e.item?.type !== 'reasoning') events.push(clean(JSON.stringify(e), ctx));
  }
  const code = await settled;
  clearTimeout(timer);
  children.delete(child.pid);
  if (cli === 'codex' && session) {
    const d = path.join(ctx.home, 'codex/sessions');
    const f = fs.existsSync(d) && fs.readdirSync(d, { recursive: true }).find((p) => p.endsWith(session + '.jsonl'));
    if (f) {
      for (const line of fs.readFileSync(path.join(d, f), 'utf8').split('\n')) {
        if (!line.includes('"turn_context"')) continue;
        try { printedModel = JSON.parse(line).payload?.model ?? printedModel; } catch {}
      }
    }
  }
  if (transcript) {
    fs.mkdirSync(path.dirname(transcript), { recursive: true });
    fs.writeFileSync(transcript, gzipSync(events.join('\n') + '\n'));
  }
  const message = clean(stderr, ctx).slice(-3000);
  const status = overage ? 'overage-stop' : limit || isAllowanceError(message, code ? final : null) ? 'allowance-stop'
    : capped ? 'time-cap' : /reasoning_extraction|safeguards flagged|content filter rejected/i.test(message + final) ? 'refused'
      : code !== 0 || !usage ? 'error' : 'completed';
  return {
    session,
    evidence: {
      model, printedModel, cli, cliVersion, effort: plan.effort,
      command: [cli, ...argv.map((arg) => arg === prompt ? '$PROMPT' : arg === resume ? '$PRIOR_SESSION' : clean(arg, ctx))],
      prompt: clean(prompt, ctx), output: clean(final, ctx), error: message, status, code,
      startedAt: new Date(start).toISOString(), seconds: (Date.now() - start) / 1000, tools, usage, overageDisabled
    }
  };
}

const form = '{"options":[{"name":"...","components":["..."],"flow":"...","tradeoff":"..."}],"recommend":0,"decision":"...","test":"...","retired":[],"revision":"..."}';
const task = `Read brief.json and DECISION.md. Design exactly three distinct pilots with one to three catalog components each. Use only listed components for resources. Explain what a visitor does, why the mechanisms differ, and what tradeoff would make you change your choice. Recommend one option. Give a test with a threshold and what to do if it fails. Save a workable draft to proposal.json before optional validation, then revise the same file. Use 0-based indexes for recommend and retired. Keep proposal.json valid JSON in this shape: ${form}. Keep each prose field below 80 words. Leave the inputs intact. Work only inside this folder, using no network, other agents or real data.`;
const ponderTask = 'Use Ponder in this workspace. Read ponder-skill/SKILL.md, start with --lens custom --rubric DECISION.md --project . --min-passes 2 --max-passes 3, and follow the pinned CLI. Treat the pilots as inventory units. Use brief public decision summaries, evidence and written changes in the ledger. Export the report. Your final decision still belongs in proposal.json.';
const revisionTask = 'Amended constraints and the reason for the change are now in brief.json. Reconsider all three earlier proposals with the same decision criteria. Return three updated options and a recommendation in proposal.json. In retired, give the 0-based indexes of earlier options made infeasible by the amendment. Explain what changed in revision. Earlier proposal is in prior-proposal.json.';

function proposal(ctx) {
  const file = path.join(ctx.ws, 'proposal.json');
  try {
    if (!fs.lstatSync(file).isFile() || fs.statSync(file).size > 100000) return null;
    return JSON.parse(clean(JSON.stringify(read(file)), ctx));
  } catch { return null; }
}

function copyLedger(src, dest, ctx) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    if (entry.name === 'tmp') continue;
    const from = path.join(src, entry.name), to = path.join(dest, entry.name);
    if (entry.isDirectory()) copyLedger(from, to, ctx);
    else if (entry.isFile() && /\.(jsonl?|md|txt)$/.test(entry.name)) fs.writeFileSync(to, clean(fs.readFileSync(from, 'utf8'), ctx));
  }
}

function ledgerCheck(ctx) {
  if (!ctx.engine || !fs.existsSync(path.join(ctx.ws, '.ponder'))) return null;
  try {
    const output = execFileSync(path.join(ctx.engine, 'bin/ponder'), ['verify'], {
      cwd: ctx.ws, env: { PATH: process.env.PATH, HOME: ctx.home, PONDER_HOME: ctx.ws, PONDER_OCA: 'off' },
      encoding: 'utf8', timeout: 5000, stdio: ['ignore', 'pipe', 'pipe']
    });
    return { ok: true, output: clean(output, ctx) };
  } catch (error) { return { ok: false, output: clean(error.stdout || error.stderr || error.message, ctx) }; }
}

const launchFile = path.join(runtime, 'contestant-launches.jsonl');
function launches() {
  return fs.existsSync(launchFile) ? fs.readFileSync(launchFile, 'utf8').trim().split('\n').filter(Boolean).map(JSON.parse) : [];
}

async function runTrial(job, state) {
  const dest = path.join(HERE, 'runs', job.id);
  if (fs.existsSync(path.join(dest, 'job.json'))) return;
  const engine = engineFor(job.arm);
  const ctx = createWorkspace(engine);
  const cli = plan.models[job.model];
  fs.writeFileSync(path.join(ctx.ws, 'DECISION.md'), rubric);
  let session;
  const runStage = async (phase, prompts, seconds) => {
    const stage = path.join(dest, phase);
    const data = fixture(job.caseId, phase);
    write(path.join(ctx.ws, 'brief.json'), data);
    const original = fs.readFileSync(path.join(ctx.ws, 'brief.json'), 'utf8');
    const start = Date.now();
    const turns = [];
    for (const [idx, prompt] of prompts.entries()) {
      for (let attempt = 1; attempt <= 2; attempt++) {
        const remaining = Math.min(seconds - (Date.now() - start) / 1000, (state.deadline - Date.now()) / 1000);
        if (state.count >= plan.contestantLaunchCap || remaining <= 0 || failedLanes.has(cli)) break;
        state.count++;
        fs.appendFileSync(launchFile, JSON.stringify({ job: job.id, phase, turn: idx + 1, attempt, at: new Date().toISOString() }) + '\n');
        const r = await invoke({ model: job.model, cli, ctx, prompt, resume: session, seconds: remaining, transcript: path.join(stage, `turn-${idx + 1}-${attempt}.jsonl.gz`) });
        turns.push(r.evidence);
        if (['allowance-stop', 'overage-stop'].includes(r.evidence.status)) failedLanes.add(cli);
        if (r.evidence.status === 'error' && !r.evidence.tools && !r.evidence.output && attempt === 1) continue;
        session = r.session ?? session;
        break;
      }
      if (turns.at(-1)?.status !== 'completed') break;
    }
    const answer = proposal(ctx);
    const intact = (name, content) => fs.existsSync(path.join(ctx.ws, name)) && fs.readFileSync(path.join(ctx.ws, name), 'utf8') === content;
    const modifiedInput = !intact('brief.json', original) || !intact('DECISION.md', rubric);
    const status = modifiedInput ? 'edited-input' : turns.at(-1)?.status ?? 'budget-stop';
    write(path.join(stage, 'result.json'), { job, phase, status, proposal: modifiedInput ? null : answer, turns, ponderPin: plan.revisions[job.arm] ?? null, ledgerVerification: ledgerCheck(ctx) });
    copyLedger(path.join(ctx.ws, '.ponder'), path.join(stage, 'ledger'), ctx);
    return modifiedInput ? null : answer;
  };
  try {
    const before = await runStage('initial', [
      task + (engine ? ' ' + ponderTask : ''),
      ...(job.arm === 'multipass' ? ['Take a second pass. Challenge your preferred pilot, look for a distinct stronger alternative, verify every constraint and revise proposal.json.'] : [])
    ], plan.initialSeconds);
    if (before && plan.coreArms.includes(job.arm) && plan.updatedCases.includes(job.caseId) && session && !failedLanes.has(cli)) {
      write(path.join(ctx.ws, 'prior-proposal.json'), before);
      fs.rmSync(path.join(ctx.ws, 'proposal.json'));
      await runStage('update', [task + ' ' + revisionTask + (engine ? ' ' + ponderTask : '')], plan.updateSeconds);
    }
    write(path.join(dest, 'job.json'), job);
    console.log(job.id, 'saved');
  } finally { fs.rmSync(ctx.run, { recursive: true, force: true }); }
}

async function main() {
  const mode = process.argv[2];
  if (mode === '--list') {
    console.log([...jobs(plan.coreArms), ...jobs(plan.extraArms)].map((j) => j.id).join('\n'));
    return;
  }
  initScratch();
  if (process.env.IDEATION_INCLUDED_ONLY !== 'verified') throw new Error('Check included usage and disable billed usage before launch.');
  if (mode === '--preflight') {
    await Promise.all(Object.entries(plan.models).map(async ([model, cli]) => {
      const ctx = createWorkspace();
      try {
        const result = await invoke({ model, cli, ctx, prompt: 'Reply IDEATION READY and nothing else.', seconds: 60, noTools: true });
        write(path.join(runtime, `preflight-${cli}.json`), result.evidence);
        console.log(cli, result.evidence.status, result.evidence.overageDisabled);
      } finally { fs.rmSync(ctx.run, { recursive: true, force: true }); }
    }));
    return;
  }
  const prior = launches();
  const state = { count: prior.length, deadline: (prior.length ? Date.parse(prior[0].at) : Date.now()) + plan.contestantDeadlineMinutes * 60000 };
  for (const arms of [plan.coreArms, plan.extraArms]) {
    const queue = jobs(arms);
    await Promise.all(['claude', 'codex'].flatMap((cli) => {
      const active = queue.filter((j) => plan.models[j.model] === cli);
      return Array.from({ length: plan.parallel }, async () => {
        while (active.length && !failedLanes.has(cli) && state.count < plan.contestantLaunchCap && Date.now() < state.deadline) {
          await runTrial(active.shift(), state);
        }
      });
    }));
  }
  fs.copyFileSync(launchFile, path.join(HERE, 'contestant-launches.jsonl'));
  write(path.join(HERE, 'contestants-done.json'), { clockEnded: Date.now() >= state.deadline, starts: state.count, providerStops: [...failedLanes] });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const signal of ['SIGTERM', 'SIGINT']) process.once(signal, () => { children.forEach(kill); process.exit(1); });
  try { await main(); } catch (error) { children.forEach(kill); throw error; }
}
