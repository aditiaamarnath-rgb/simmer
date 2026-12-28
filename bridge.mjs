#!/usr/bin/env node
// Local Claude Code adapter. Node 20+, no dependencies, no model/API calls.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { randomBytes, randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const FILE = fileURLToPath(import.meta.url);
const ROOT = path.dirname(FILE);
const CONFIG = path.join(ROOT, '.simmer', 'bridge.json');
const PORT = 43127;
const EVENTS = ['UserPromptSubmit', 'PreToolUse', 'PostToolUse', 'PostToolUseFailure',
  'PermissionRequest', 'Notification', 'Stop', 'StopFailure', 'Interrupt', 'SessionEnd'];
const FIELDS = ['input_tokens', 'output_tokens', 'cache_read_input_tokens', 'cache_creation_input_tokens'];
const count = n => Number.isSafeInteger(n) && n >= 0 ? n : 0;

// The transcript format is an adapter detail, not a stable public API. Only
// assistant message IDs and usage counts are retained; message text is discarded.
export class TranscriptUsage {
  constructor(filename) {
    this.filename = filename;
    this.offset = 0;
    this.pending = Buffer.alloc(0);
    this.messages = new Map();
    this.baseline = new Set();
    this.available = false;
  }
  read(prime = false) {
    try {
      const fd = fs.openSync(this.filename, 'r');
      try {
        const size = fs.fstatSync(fd).size;
        if (size < this.offset) { this.offset = 0; this.pending = Buffer.alloc(0); }
        while (this.offset < size) {
          const chunk = Buffer.alloc(Math.min(65536, size - this.offset));
          const n = fs.readSync(fd, chunk, 0, chunk.length, this.offset);
          if (!n) break;
          this.offset += n;
          this.pending = Buffer.concat([this.pending, chunk.subarray(0, n)]);
          let end;
          while ((end = this.pending.indexOf(10)) !== -1) {
            const line = this.pending.subarray(0, end).toString('utf8');
            this.pending = this.pending.subarray(end + 1);
            try {
              const row = JSON.parse(line), msg = row.message;
              if (row.type !== 'assistant' || !msg?.id || !msg.usage) continue;
              const previous = this.messages.get(msg.id) || {};
              const usage = Object.fromEntries(FIELDS.map(k => [k, Math.max(count(previous[k]), count(msg.usage[k]))]));
              this.messages.set(msg.id, usage);
              if (prime) this.baseline.add(msg.id);
            } catch { /* Incomplete/malformed records are not usage. */ }
          }
        }
      } finally { fs.closeSync(fd); }
      this.available = true;
    } catch { this.available = false; }
    const usage = Object.fromEntries(FIELDS.map(k => [k, 0]));
    let responses = 0;
    for (const [id, values] of this.messages) {
      if (this.baseline.has(id)) continue;
      responses++;
      for (const k of FIELDS) usage[k] += values[k];
    }
    return { ...usage, tokens: FIELDS.reduce((n, k) => n + usage[k], 0),
      cachedTokens: usage.cache_read_input_tokens, responses, available: this.available };
  }
}

export class Kitchen {
  constructor({ settleMs = 2000 } = {}) {
    this.settleMs = settleMs;
    this.sessions = new Map();
    this.active = null;
  }
  accept(event) {
    const sid = event.session_id, kind = event.hook_event_name;
    if (typeof sid !== 'string' || !sid || !EVENTS.includes(kind)) return;
    // Internal/subagent events must not finish or replace the main turn.
    if (event.agent_id) return;
    let run = this.sessions.get(sid);
    if (kind === 'UserPromptSubmit') {
      const reader = new TranscriptUsage(event.transcript_path);
      reader.read(true); // Exclude all earlier turns, including resumed sessions.
      run = { id: randomUUID(), sessionId: sid, project: path.basename(event.cwd || 'project'),
        projectPath: path.resolve(event.cwd || '.'),
        status: 'cooking', outcome: null, tickets: [], toolCount: 0, startedAt: Date.now(),
        reader, toolIds: new Set(), finishAt: null };
      this.sessions.delete(sid);
      this.sessions.set(sid, run);
      this.active = sid;
      if (this.sessions.size > 20) this.sessions.delete(this.sessions.keys().next().value);
      return;
    }
    if (!run || run.status === 'done') return;
    if (kind === 'PreToolUse' || kind === 'PostToolUse' || kind === 'PostToolUseFailure') {
      run.status = event.tool_name === 'AskUserQuestion' && kind === 'PreToolUse' ? 'paused' : 'cooking';
      run.finishAt = null;
      if (kind !== 'PreToolUse' && !run.toolIds.has(event.tool_use_id)) {
        if (event.tool_use_id) run.toolIds.add(event.tool_use_id);
        run.toolCount++;
        run.tickets.push(String(event.tool_name || 'Tool').slice(0, 80) + (kind === 'PostToolUse' ? ' ✓' : ' failed'));
        run.tickets = run.tickets.slice(-3);
      }
    } else if (kind === 'PermissionRequest' || (kind === 'Notification' &&
      ['permission_prompt', 'elicitation_dialog'].includes(event.notification_type))) {
      run.status = 'paused';
    } else if (['Stop', 'StopFailure', 'Interrupt', 'SessionEnd'].includes(kind)) {
      if (kind === 'SessionEnd' && run.finishAt !== null) return;
      run.status = 'finishing';
      run.outcome = kind === 'Stop' ? 'complete' : kind === 'StopFailure' ? 'error' : 'interrupted';
      // Stop can arrive before Claude flushes its final transcript record.
      run.finishAt ??= Date.now() + this.settleMs;
    }
  }
  snapshot(project) {
    const projectPath = project ? path.resolve(project) : null;
    const run = projectPath
      ? [...this.sessions.values()].reverse().find(r => r.projectPath === projectPath || r.projectPath.startsWith(projectPath + path.sep))
      : this.sessions.get(this.active);
    if (!run) return { run: null };
    const usage = run.finalUsage || run.reader.read();
    if (run.finishAt !== null && Date.now() >= run.finishAt) {
      run.status = 'done'; run.finalUsage = usage;
    }
    const { reader, toolIds, finishAt, finalUsage, projectPath: privatePath, ...publicRun } = run;
    return { run: { ...publicRun, ...usage } };
  }
}

async function body(stream, limit = 1024 * 1024) {
  const chunks = []; let size = 0;
  for await (const chunk of stream) {
    size += Buffer.byteLength(chunk);
    if (size > limit) throw new Error('Request too large');
    chunks.push(Buffer.from(chunk));
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

export function createBridge(token, kitchen = new Kitchen()) {
  const assets = new Map([
    ['/ide', ['panel.html', 'text/html; charset=utf-8']],
    ['/panel.css', ['panel.css', 'text/css; charset=utf-8']],
    ['/panel.js', ['panel.js', 'text/javascript; charset=utf-8']],
    ['/art.js', ['art.js', 'text/javascript; charset=utf-8']],
  ]);
  const server = http.createServer(async (req, res) => {
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    const reply = (status, value) => { res.writeHead(status); res.end(JSON.stringify(value)); };
    const host = `127.0.0.1:${server.address().port}`;
    if (req.headers.host !== host) return reply(403, { error: 'Host not allowed' });
    const origin = req.headers.origin;
    if (origin && origin !== `http://${host}` && !/^chrome-extension:\/\/[a-p]{32}$/.test(origin)) return reply(403, { error: 'Origin not allowed' });
    if (origin) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
    }
    if (req.method === 'OPTIONS' && origin) {
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST');
      res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
      res.writeHead(204); return res.end();
    }
    try {
      const url = new URL(req.url, `http://${host}`);
      // The IDE can load the UI before pairing. Only these four public assets
      // are served; configuration, transcripts and API data stay protected.
      if (req.method === 'GET' && assets.has(url.pathname)) {
        const [filename, type] = assets.get(url.pathname);
        const contents = fs.readFileSync(path.join(ROOT, filename));
        res.setHeader('Content-Type', type);
        res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
        res.writeHead(200); return res.end(contents);
      }
      if (req.headers.authorization !== `Bearer ${token}`) return reply(401, { error: 'Pairing key required' });
      if (req.method === 'GET' && url.pathname === '/state') return reply(200, kitchen.snapshot(url.searchParams.get('project')));
      if (req.method === 'POST' && req.url === '/event') {
        const event = await body(req);
        if (!event || typeof event !== 'object' || Array.isArray(event)) throw new Error('Invalid event');
        kitchen.accept(event);
        return reply(200, { ok: true });
      }
      reply(404, { error: 'Not found' });
    } catch { reply(400, { error: 'Invalid event' }); }
  });
  return server;
}

function config() {
  try { return JSON.parse(fs.readFileSync(CONFIG, 'utf8')); }
  catch (error) {
    if (error.code !== 'ENOENT') throw error;
    fs.mkdirSync(path.dirname(CONFIG), { recursive: true, mode: 0o700 });
    const value = { port: PORT, token: randomBytes(24).toString('hex') };
    fs.writeFileSync(CONFIG, JSON.stringify(value, null, 2) + '\n', { mode: 0o600, flag: 'wx' });
    return value;
  }
}

const quote = s => "'" + s.replaceAll("'", "'\\''") + "'";
export function install(project, filename = FILE, node = process.execPath) {
  const settingsPath = path.join(path.resolve(project), '.claude', 'settings.local.json');
  let settings = {}, original = null;
  try { original = fs.readFileSync(settingsPath, 'utf8'); settings = JSON.parse(original); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
  const command = `${quote(node)} ${quote(filename)} hook`;
  settings.hooks ??= {};
  for (const event of EVENTS) {
    const entries = settings.hooks[event] ??= [];
    if (!entries.some(entry => entry.hooks?.some(h => h.command === command))) {
      entries.push({ hooks: [{ type: 'command', command, timeout: 3 }] });
    }
  }
  fs.mkdirSync(path.dirname(settingsPath), { recursive: true });
  const next = JSON.stringify(settings, null, 2) + '\n';
  if (original !== next) {
    if (original !== null) fs.writeFileSync(`${settingsPath}.simmer-backup-${Date.now()}`, original, { mode: 0o600 });
    fs.writeFileSync(settingsPath, next, { mode: 0o600 });
  }
  return settingsPath;
}

async function main() {
  const command = process.argv[2];
  if (command === 'hook') {
    // Observational only: never return a hook decision or block Claude when offline.
    try {
      const cfg = JSON.parse(fs.readFileSync(CONFIG, 'utf8'));
      const input = await body(process.stdin, 16 * 1024 * 1024);
      const event = Object.fromEntries(['session_id', 'hook_event_name', 'cwd', 'transcript_path',
        'tool_name', 'tool_use_id', 'notification_type', 'agent_id'].map(k => [k, input[k]]));
      await fetch(`http://127.0.0.1:${cfg.port}/event`, { method: 'POST',
        headers: { Authorization: `Bearer ${cfg.token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(event), signal: AbortSignal.timeout(700) });
    } catch { /* The extension must never prevent the agent from working. */ }
    return;
  }
  if (command === 'install') {
    config();
    console.log(`Installed project hooks: ${install(process.argv[3] || process.cwd())}`);
    console.log('Restart Claude Code in that project, then run: node bridge.mjs serve');
    return;
  }
  if (command === 'serve') {
    const cfg = config(), server = createBridge(cfg.token);
    server.on('error', error => { console.error(`Bridge could not start: ${error.message}`); process.exitCode = 1; });
    server.listen(cfg.port, '127.0.0.1', () => {
      console.log(`Simmer is listening on http://127.0.0.1:${cfg.port}`);
      console.log(`Pairing key: ${cfg.token}`);
      console.log('Paste this key in Simmer (IntelliJ tool window or Chrome extension) and connect. Keep this terminal open.');
    });
    return;
  }
  console.log('Usage: node bridge.mjs install [project-folder]\n       node bridge.mjs serve');
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(FILE)) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
