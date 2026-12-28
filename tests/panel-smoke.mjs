// Real-browser smoke test using Chrome DevTools Protocol; no npm dependencies.
// CHROME can point to a Chromium executable on other operating systems.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { setTimeout as delay } from 'node:timers/promises';
import assert from 'node:assert/strict';
import { createBridge } from '../bridge.mjs';

const ideTest = process.argv.includes('--ide');
const project = '/workspace/ide test';
const prefix = ideTest ? `simmer.ide.${encodeURIComponent(project)}.` : 'simmer.';
let bridge, ideRun = null, ideURL;
if (ideTest) {
  bridge = createBridge('test', { snapshot(selectedProject) {
    assert.equal(selectedProject, project);
    return { run: ideRun };
  } });
  bridge.listen(0, '127.0.0.1'); await once(bridge, 'listening');
  ideURL = `http://127.0.0.1:${bridge.address().port}/ide?project=${encodeURIComponent(project)}`;
}

const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'simmer-chrome-'));
const chrome = spawn(process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ['--headless', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
    '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });
let socket;
try {
  const portFile = path.join(profile, 'DevToolsActivePort');
  for (let i = 0; !fs.existsSync(portFile) && i < 100; i++) await delay(100);
  assert.ok(fs.existsSync(portFile), 'Chrome did not start');
  const [port, endpoint] = fs.readFileSync(portFile, 'utf8').trim().split('\n');
  socket = new WebSocket(`ws://127.0.0.1:${port}${endpoint}`);
  await once(socket, 'open');
  let next = 0;
  const pending = new Map();
  socket.addEventListener('message', ev => {
    const data = JSON.parse(ev.data), request = pending.get(data.id);
    if (!request) return;
    pending.delete(data.id);
    if (data.error) request.reject(new Error(data.error.message)); else request.resolve(data.result);
  });
  const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
    const id = ++next; pending.set(id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params, sessionId }));
  });
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const call = (method, params) => send(method, params, sessionId);
  const evaluate = async expression => {
    const result = await call('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.text + ': ' + result.exceptionDetails.exception?.description);
    return result.result.value;
  };
  const until = async expression => {
    for (let i = 0; i < 80; i++) { if (await evaluate(expression)) return; await delay(100); }
    throw new Error('Timed out: ' + expression);
  };
  await call('Page.enable');
  await call('Page.addScriptToEvaluateOnNewDocument', { source: `
    window.testPrefix = ${JSON.stringify(prefix)};
    ${ideTest ? '' : "window.fetch = async () => ({ ok: true, json: async () => ({run: JSON.parse(localStorage.getItem('test.run') || 'null')}) });"}
    window.addEventListener('error', event => { window.testError = event.message; });
  ` });
  await call('Emulation.setDeviceMetricsOverride', { width: 390, height: 900, deviceScaleFactor: 1, mobile: false });
  await call('Page.navigate', { url: ideURL || new URL('../panel.html', import.meta.url).href });
  await until(`!!document.querySelector('.shop')`);
  await evaluate(`document.querySelector('.shop').click(); document.querySelector('#agent-mode').value = 'claude'; document.querySelector('#agent-mode').dispatchEvent(new Event('change')); document.querySelector('#pair-key').value = 'test'; document.querySelector('#connect-agent').click();`);
  const run = { id: 'first', project: '<img src=x onerror="window.injected=true">', status: 'cooking',
    outcome: null, tickets: ['<img src=x onerror="window.injected=true">'], toolCount: 1,
    tokens: 50000, cachedTokens: 10000, available: true };
  const setRun = async value => {
    if (ideTest) ideRun = value;
    else await evaluate(`localStorage.setItem('test.run', ${JSON.stringify(JSON.stringify(value))})`);
  };
  await setRun(run);
  await until(`JSON.parse(localStorage.getItem(testPrefix + 'liveRun') || '{}').tok === 50000`);
  assert.equal(await evaluate(`JSON.parse(localStorage.getItem(testPrefix + 'liveRun')).served.length`), 4);
  assert.equal(await evaluate(`!!window.injected`), false);
  await setRun({ ...run, status: 'done', outcome: 'complete' });
  await until(`JSON.parse(localStorage.getItem(testPrefix + 'bills') || '[]').length === 1`);
  const state = await evaluate(`JSON.parse(localStorage.getItem(testPrefix + 'liveRun'))`);
  assert.equal(state.served.length, 5);
  assert.equal(state.served.reduce((n, course) => n + course.tokens, 0), 50000);
  assert.equal(state.served.reduce((n, course) => n + course.cached, 0), 10000);
  await until(`document.querySelector('#overlay').textContent.includes('50,000 tokens')`);
  assert.equal(await evaluate(`document.querySelector('#overlay').textContent.includes('Dollar cost unavailable')`), true);
  await call('Page.reload');
  await until(`!!document.querySelector('#st-line')`);
  await delay(1200);
  assert.equal(await evaluate(`JSON.parse(localStorage.getItem(testPrefix + 'bills')).length`), 1);
  assert.equal(await evaluate(`Object.values(JSON.parse(localStorage.getItem(testPrefix + 'book'))).reduce((n, dish) => n + dish.count, 0)`), 5);
  await evaluate(`document.querySelector('[data-action="bill"]').click(); document.querySelector('[data-action="cards"]').click(); document.querySelector('[data-action="again"]').click();`);
  await delay(1200);
  assert.equal(await evaluate(`JSON.parse(localStorage.getItem(testPrefix + 'bills')).length`), 1, 'order again must not replay a completed live turn');
  // Exact boundary: 2,500 tokens earns one course, not an empty second course.
  await setRun({ ...run, id: 'second', tokens: 2500, cachedTokens: 500, status: 'done', outcome: 'complete' });
  await until(`JSON.parse(localStorage.getItem(testPrefix + 'bills')).length === 2`);
  assert.equal(await evaluate(`JSON.parse(localStorage.getItem(testPrefix + 'liveRun')).served.length`), 1);
  // Interrupted runs with no usage must not invent a token or a recipe.
  await setRun({ ...run, id: 'third', tokens: 0, cachedTokens: 0, status: 'done', outcome: 'interrupted' });
  await until(`JSON.parse(localStorage.getItem(testPrefix + 'bills')).length === 3`);
  assert.equal(await evaluate(`JSON.parse(localStorage.getItem(testPrefix + 'liveRun')).served.length`), 0);
  // The original demo still works after switching back.
  await evaluate(`document.querySelector('#agent-mode').value = 'demo'; document.querySelector('#agent-mode').dispatchEvent(new Event('change')); document.querySelector('[data-preset="quick"]').click();`);
  await until(`!!document.querySelector('[data-action="finish"]')`);
  await delay(200);
  await evaluate(`document.querySelector('[data-action="finish"]').click()`);
  assert.equal(await evaluate(`JSON.parse(localStorage.getItem(testPrefix + 'bills')).length`), 4);
  assert.equal(await evaluate(`window.testError || null`), null);
  await evaluate(`document.querySelector('#agent-mode').value = 'claude'; document.querySelector('#agent-mode').dispatchEvent(new Event('change'));`);
  const screenshot = await call('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(os.tmpdir(), 'simmer-panel-smoke.png'), Buffer.from(screenshot.data, 'base64'));
  console.log('PASS: live progress, token accounting, escaping, reload deduplication, exact boundaries, interrupts and demo mode.');
  if (ideTest) console.log('IDE mode: real HTTP assets, pairing, CSP, project filtering and project-scoped storage passed.');
  console.log('Screenshot: ' + path.join(os.tmpdir(), 'simmer-panel-smoke.png'));
} finally {
  socket?.close();
  chrome.kill('SIGTERM');
  await once(chrome, 'close').catch(() => {});
  fs.rmSync(profile, { recursive: true, force: true });
  if (bridge) { bridge.closeAllConnections(); bridge.close(); }
}
