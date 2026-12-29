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
  await until(`!!document.querySelector('#scene')`);
  await evaluate(`document.querySelector('#agent-mode').value = 'claude'; document.querySelector('#agent-mode').dispatchEvent(new Event('change')); document.querySelector('#pair-key').value = 'test'; document.querySelector('#connect-agent').click();`);
  const run = { id: 'first', project: '<img src=x onerror="window.injected=true">', status: 'cooking',
    outcome: null, tickets: ['<img src=x onerror="window.injected=true">'], toolCount: 1,
    tokens: 50000, cachedTokens: 10000, available: true };
  const setRun = async value => {
    if (ideTest) ideRun = value;
    else await evaluate(`localStorage.setItem('test.run', ${JSON.stringify(JSON.stringify(value))})`);
  };
  const saved = key => evaluate(`JSON.parse(localStorage.getItem(testPrefix + '${key}') || 'null')`);
  const meals = n => until(`JSON.parse(localStorage.getItem(testPrefix + 'meals') || '[]').length === ${n}`);
  await setRun({ ...run, tokens: 5000, cachedTokens: 1000 });
  await until(`document.querySelector('#tokens').textContent === '5,000'`);
  const frame = `document.querySelector('#live').innerHTML`;
  const before = await evaluate(frame), dish = (await saved('liveRun')).dishId;
  await delay(400);
  assert.notEqual(await evaluate(frame), before, 'the kitchen is animated');
  await setRun(run);
  await until(`document.querySelector('#tokens').textContent === '50,000'`);
  // Every dish must draw every one of its cooking steps, on the first pass and when repeating.
  assert.deepEqual(await evaluate(`Simmer.dishes.flatMap(d => { const n = Simmer.recipes[d.id].acts.length;
    return [...Array(n * 20)].flatMap((_, i) => { const s = Simmer.frame(d, (i + .5) * Simmer.ACT / 10, i * 137, false); return /NaN|undefined|Infinity/.test(s) ? [d.id + '@' + i / 10] : []; }); })`), []);
  assert.equal((await saved('liveRun')).dishId, dish, 'one dish per prompt');
  await setRun({ ...run, status: 'paused' });
  await until(`document.querySelector('#title').textContent === 'Your agent needs you'`);
  await setRun({ ...run, status: 'done', outcome: 'complete' });
  await meals(1);
  assert.equal(await evaluate(`!!window.injected`), false);
  const [meal] = await saved('meals');
  assert.deepEqual([meal.dishId, meal.tokens, meal.cached], [dish, 50000, 10000]);
  await evaluate(`document.querySelector('[data-meal]').click()`);
  assert.equal(await evaluate(`document.querySelector('.note').textContent.includes('50,000 tokens')`), true);
  assert.equal(await evaluate(`!!window.injected`), false);
  await call('Page.reload');
  await until(`document.querySelector('#title')?.textContent.endsWith('is ready')`);
  await delay(1200);
  assert.equal((await saved('meals')).length, 1, 'a finished turn is not served twice');
  // A new prompt brings a different dish.
  await setRun({ ...run, id: 'second', tokens: 2500, cachedTokens: 500, status: 'done', outcome: 'complete' });
  await meals(2);
  assert.notEqual((await saved('meals'))[0].dishId, dish);
  // Interrupted runs with no usage must not invent a token or a dish.
  await setRun({ ...run, id: 'third', tokens: 0, cachedTokens: 0, status: 'done', outcome: 'interrupted' });
  await until(`document.querySelector('#title').textContent === 'Nothing made it to the plate'`);
  assert.equal((await saved('meals')).length, 2);
  // Demo mode still works after switching back.
  await evaluate(`document.querySelector('#agent-mode').value = 'demo'; document.querySelector('#agent-mode').dispatchEvent(new Event('change')); document.querySelector('#demo').click();`);
  await delay(500);
  await evaluate(`document.querySelector('#demo').click()`);
  assert.equal((await saved('meals')).length, 3);
  assert.equal(await evaluate(`window.testError || null`), null);
  const screenshot = await call('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(os.tmpdir(), 'simmer-panel-smoke.png'), Buffer.from(screenshot.data, 'base64'));
  console.log('PASS: cooking animation for every dish, token counts, one dish per prompt, escaping, reload deduplication, interrupts and demo mode.');
  if (ideTest) console.log('IDE mode: real HTTP assets, pairing, CSP, project filtering and project-scoped storage passed.');
  console.log('Screenshot: ' + path.join(os.tmpdir(), 'simmer-panel-smoke.png'));
} finally {
  socket?.close();
  chrome.kill('SIGTERM');
  await once(chrome, 'close').catch(() => {});
  fs.rmSync(profile, { recursive: true, force: true });
  if (bridge) { bridge.closeAllConnections(); bridge.close(); }
}
