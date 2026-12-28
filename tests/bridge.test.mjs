import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { TranscriptUsage, Kitchen, createBridge, install } from '../bridge.mjs';

function fixture(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "simmer test's "));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}
const record = (id, usage) => JSON.stringify({ type: 'assistant', message: { id, usage } }) + '\n';
const event = (kind, filename, extra = {}) => ({ session_id: 'session-a', hook_event_name: kind,
  transcript_path: filename, cwd: '/project/my kitchen', ...extra });

test('usage excludes earlier turns, deduplicates messages and waits for complete JSONL', t => {
  const filename = path.join(fixture(t), 'transcript.jsonl');
  fs.writeFileSync(filename, record('old', { input_tokens: 999 }));
  const reader = new TranscriptUsage(filename);
  assert.equal(reader.read(true).tokens, 0);
  const usage = { input_tokens: 10, output_tokens: 20, cache_read_input_tokens: 30, cache_creation_input_tokens: 40 };
  fs.appendFileSync(filename, record('new', usage) + record('new', usage));
  assert.equal(reader.read().tokens, 100);
  fs.appendFileSync(filename, record('new', { ...usage, output_tokens: 25 }));
  assert.equal(reader.read().tokens, 105);
  const partial = record('second', { input_tokens: 12 });
  fs.appendFileSync(filename, partial.slice(0, -2));
  assert.equal(reader.read().tokens, 105);
  fs.appendFileSync(filename, partial.slice(-2));
  assert.equal(reader.read().tokens, 117);
  assert.equal(reader.read().cachedTokens, 30);
  assert.equal(reader.read().responses, 2);
});

test('missing usage is unavailable rather than fabricated', () => {
  const usage = new TranscriptUsage('/nonexistent/simmer-test.jsonl').read();
  assert.equal(usage.available, false);
  assert.equal(usage.tokens, 0);
});

test('turn lifecycle handles permission waits, final transcript flush and new prompts', t => {
  const filename = path.join(fixture(t), 'transcript.jsonl');
  fs.writeFileSync(filename, '');
  const kitchen = new Kitchen({ settleMs: 0 });
  kitchen.accept(event('UserPromptSubmit', filename));
  const firstId = kitchen.snapshot().run.id;
  kitchen.accept(event('PermissionRequest', filename));
  assert.equal(kitchen.snapshot().run.status, 'paused');
  const tool = event('PostToolUse', filename, { tool_name: 'Read', tool_use_id: 'tool-1' });
  kitchen.accept(tool); kitchen.accept(tool);
  assert.equal(kitchen.snapshot().run.toolCount, 1);
  assert.equal(kitchen.snapshot().run.status, 'cooking');
  kitchen.accept(event('Stop', filename));
  fs.appendFileSync(filename, record('one', { input_tokens: 100, output_tokens: 50 }));
  assert.equal(kitchen.snapshot().run.status, 'done');
  assert.equal(kitchen.snapshot().run.tokens, 150);
  kitchen.accept(event('UserPromptSubmit', filename));
  assert.notEqual(kitchen.snapshot().run.id, firstId);
  assert.equal(kitchen.snapshot().run.tokens, 0);
});

test('overlapping sessions and subagents do not mix or steal the active turn', t => {
  const filename = path.join(fixture(t), 'transcript.jsonl');
  fs.writeFileSync(filename, '');
  const kitchen = new Kitchen({ settleMs: 0 });
  kitchen.accept(event('UserPromptSubmit', filename));
  kitchen.accept(event('UserPromptSubmit', filename, { session_id: 'session-b' }));
  kitchen.accept(event('Stop', filename));
  kitchen.accept(event('Stop', filename, { session_id: 'session-b', agent_id: 'child' }));
  assert.equal(kitchen.snapshot().run.sessionId, 'session-b');
  assert.equal(kitchen.snapshot().run.status, 'cooking');
  kitchen.accept(event('Interrupt', filename, { session_id: 'session-b' }));
  assert.equal(kitchen.snapshot().run.outcome, 'interrupted');
});

test('IDE project filters isolate concurrent projects, including child directories', t => {
  const filename = path.join(fixture(t), 'transcript.jsonl');
  fs.writeFileSync(filename, '');
  const kitchen = new Kitchen();
  kitchen.accept(event('UserPromptSubmit', filename, { cwd: '/workspace/first/src' }));
  kitchen.accept(event('UserPromptSubmit', filename, { cwd: '/workspace/second', session_id: 'session-b' }));
  assert.equal(kitchen.snapshot('/workspace/first').run.sessionId, 'session-a');
  assert.equal(kitchen.snapshot('/workspace/second').run.sessionId, 'session-b');
  assert.equal(kitchen.snapshot('/workspace/fir').run, null);
  assert.equal(kitchen.snapshot().run.sessionId, 'session-b');
  assert.equal(kitchen.snapshot('/workspace/first').run.projectPath, undefined);
});

test('installer preserves existing hooks/settings, backs up and is idempotent', t => {
  const dir = fixture(t), settingsPath = path.join(dir, '.claude', 'settings.local.json');
  fs.mkdirSync(path.dirname(settingsPath));
  const original = JSON.stringify({ permissions: { allow: ['Read'] }, statusLine: { command: 'keep-this' },
    hooks: { Stop: [{ hooks: [{ type: 'command', command: 'existing-script' }] }] } });
  fs.writeFileSync(settingsPath, original);
  install(dir); install(dir);
  const settings = JSON.parse(fs.readFileSync(settingsPath));
  assert.equal(settings.statusLine.command, 'keep-this');
  assert.deepEqual(settings.permissions.allow, ['Read']);
  assert.equal(settings.hooks.Stop.length, 2);
  const backups = fs.readdirSync(path.dirname(settingsPath)).filter(x => x.includes('backup'));
  assert.equal(backups.length, 1);
  assert.equal(fs.readFileSync(path.join(path.dirname(settingsPath), backups[0]), 'utf8'), original);
  fs.writeFileSync(settingsPath, '{bad json');
  assert.throws(() => install(dir));
  assert.equal(fs.readFileSync(settingsPath, 'utf8'), '{bad json');
});

test('HTTP bridge requires pairing, rejects website origins and transports hook events', async t => {
  const dir = fixture(t), filename = path.join(dir, 'transcript.jsonl');
  fs.writeFileSync(filename, '');
  const server = createBridge('test-key', new Kitchen({ settleMs: 0 }));
  server.listen(0, '127.0.0.1'); await once(server, 'listening');
  t.after(() => { server.closeAllConnections(); server.close(); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const headers = { Authorization: 'Bearer test-key', 'Content-Type': 'application/json' };
  assert.equal((await fetch(base + '/state')).status, 401);
  assert.equal((await fetch(base + '/state', { headers: { ...headers, Origin: 'https://example.com' } })).status, 403);
  const extension = await fetch(base + '/state', { headers: { ...headers, Origin: 'chrome-extension://' + 'a'.repeat(32) } });
  assert.equal(extension.status, 200);
  assert.deepEqual(await extension.json(), { run: null });
  assert.equal((await fetch(base + '/event', { method: 'POST', headers, body: 'null' })).status, 400);
  // Exercise the installed command, not just direct HTTP calls, including paths
  // containing spaces/apostrophes and the adapter's private configuration.
  const copy = path.join(dir, 'bridge.mjs');
  fs.copyFileSync(new URL('../bridge.mjs', import.meta.url), copy);
  fs.mkdirSync(path.join(dir, '.simmer'));
  fs.writeFileSync(path.join(dir, '.simmer', 'bridge.json'), JSON.stringify({ token: 'test-key', port: server.address().port }));
  const command = JSON.parse(fs.readFileSync(install(dir, copy))).hooks.UserPromptSubmit[0].hooks[0].command;
  const hook = spawn(command, { shell: true });
  hook.stdin.end(JSON.stringify(event('UserPromptSubmit', filename, { prompt: 'private prompt content' })));
  const [exitCode] = await once(hook, 'close');
  assert.equal(exitCode, 0);
  fs.appendFileSync(filename, record('response', { input_tokens: 2000, output_tokens: 800 }));
  await fetch(base + '/event', { method: 'POST', headers, body: JSON.stringify(event('Stop', filename)) });
  const state = await (await fetch(base + '/state', { headers })).json();
  assert.equal(state.run.tokens, 2800);
  assert.equal(state.run.status, 'done');
  assert.equal(state.run.reader, undefined);
  assert.equal(state.run.transcript_path, undefined);
  assert.equal(state.run.prompt, undefined);
});

test('embedded IDE UI serves only public assets and keeps usage authenticated', async t => {
  const server = createBridge('ide-secret');
  server.listen(0, '127.0.0.1'); await once(server, 'listening');
  t.after(() => { server.closeAllConnections(); server.close(); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const page = await fetch(base + '/ide?project=%2Fworkspace%2Fproject');
  assert.equal(page.status, 200);
  assert.match(page.headers.get('Content-Type'), /text\/html/);
  assert.match(page.headers.get('Content-Security-Policy'), /frame-ancestors 'none'/);
  assert.match(await page.text(), /id="agent-mode"/);
  assert.equal((await fetch(base + '/panel.js')).status, 200);
  assert.equal((await fetch(base + '/state', { headers: { Origin: base } })).status, 401);
  assert.equal((await fetch(base + '/state?project=%2Fworkspace', {
    headers: { Origin: base, Authorization: 'Bearer ide-secret' },
  })).status, 200);
  for (const filename of ['/.simmer/bridge.json', '/README.md', '/bridge.mjs', '/%2e%2e/.claude/settings.local.json']) {
    assert.equal((await fetch(base + filename)).status, 401);
  }
  const foreignHostStatus = await new Promise((resolve, reject) => {
    http.get(base + '/ide', { headers: { Host: 'untrusted.example' } }, response => {
      response.resume(); resolve(response.statusCode);
    }).on('error', reject);
  });
  assert.equal(foreignHostStatus, 403);
});

test('installed hook works with quoted paths and exits silently when bridge is offline', async t => {
  const dir = fixture(t), copy = path.join(dir, 'bridge.mjs');
  fs.copyFileSync(new URL('../bridge.mjs', import.meta.url), copy);
  const settingsPath = install(dir, copy);
  const command = JSON.parse(fs.readFileSync(settingsPath)).hooks.Stop[0].hooks[0].command;
  const child = spawn(command, { shell: true });
  let output = '';
  child.stdout.on('data', chunk => output += chunk);
  child.stderr.on('data', chunk => output += chunk);
  child.stdin.end(JSON.stringify(event('Stop', '/missing')));
  const [code] = await once(child, 'close');
  assert.equal(code, 0);
  assert.equal(output, '');
});
