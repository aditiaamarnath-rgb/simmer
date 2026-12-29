/* simmer — one surprise dish per prompt, cooked while your agent works */
(() => {
  const B = window.Simmer;
  const $ = s => document.querySelector(s);
  const TOOLS = ['Read package.json', 'Grep "TODO"', 'Edit src/App.tsx', 'npm test ✓', 'Edit 3 files', 'Write utils/date.ts', 'npm run build ✓', 'Edit styles.css', 'Run lint ✓'];

  const ide = location.protocol === 'http:' && location.hostname === '127.0.0.1' && location.pathname === '/ide';
  const ideProject = ide ? new URLSearchParams(location.search).get('project') : null;
  const storagePrefix = ideProject ? `simmer.ide.${encodeURIComponent(ideProject)}.` : 'simmer.';
  const stateURL = ide
    ? `${location.origin}/state${ideProject ? '?project=' + encodeURIComponent(ideProject) : ''}`
    : 'http://127.0.0.1:43127/state';

  const store = {
    get(k, d) { try { const v = localStorage.getItem(storagePrefix + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(storagePrefix + k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } },
  };

  const FRESH = { phase: 'idle', runId: null, dishId: null, tok: 0, cached: 0, ticket: '', toolCount: 0, task: '', outcome: null, cookMs: 0 };
  const S = { ...FRESH };
  let sound = store.get('sound', true);
  let meals = store.get('meals', []);
  let bag = store.get('bag', []);
  let mode = store.get('mode', ide ? 'claude' : 'demo');
  let pairingKey = store.get('pairingKey', '');
  let completedRuns = store.get('completedRuns', []);
  let polling = false, demo = null, link = 'off', openMeal = null, setupOpen = mode === 'claude' && !pairingKey;

  const dishById = id => B.dishes.find(d => d.id === id);
  const fmtNum = n => Math.round(n).toLocaleString();
  const fmtShort = n => n >= 999500 ? (n / 1e6).toFixed(1) + 'M' : n >= 1000 ? (n / 1000).toFixed(n >= 9950 ? 0 : 1) + 'k' : String(Math.round(n));
  const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // Shuffled deck: every dish turns up once before any repeats.
  function nextDish() {
    bag = bag.filter(dishById);
    if (!bag.length) {
      bag = B.dishes.map(d => d.id);
      for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
      if (bag.at(-1) === meals[0]?.dishId) bag.reverse();
    }
    const id = bag.pop(); store.set('bag', bag);
    return id;
  }

  /* ---------- sound ---------- */
  let ac = null;
  function audio() {
    if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } }
    if (ac.state === 'suspended') ac.resume().catch(() => {});
    return ac;
  }
  function tone(parts, dur, gain, delay = 0) {
    if (!sound) return; const a = audio(); if (!a) return;
    const t = a.currentTime + delay, g = a.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g.connect(a.destination);
    parts.forEach(([f, amp]) => { const o = a.createOscillator(), og = a.createGain(); o.type = 'sine'; o.frequency.value = f; og.gain.value = amp; o.connect(og); og.connect(g); o.start(t); o.stop(t + dur + 0.05); });
  }
  const ding = () => { tone([[1568, 1], [3920, 0.32], [2349, 0.22], [5230, 0.07]], 1.9, 0.32); };

  /* ---------- drawing ---------- */
  let shown = 0, raf = 0;
  function countTo(n) {
    cancelAnimationFrame(raf);
    const from = shown, t0 = performance.now(), el = $('#tokens');
    if (n <= from || matchMedia('(prefers-reduced-motion: reduce)').matches) { shown = n; el.textContent = fmtNum(n); return; }
    const step = now => {
      const k = Math.min(1, (now - t0) / 600);
      shown = from + (n - from) * k; el.textContent = fmtNum(shown);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }

  // Rebuild the scene only when it changes; animate() draws the moving parts.
  let sceneKey = null;
  function render() {
    const d = dishById(S.dishId), empty = S.phase === 'done' && !S.tok;
    const mood = { idle: 'idle', cooking: 'cook', paused: 'ask', done: 'done' }[S.phase];
    const kitchen = mood === 'ask' ? 'cook' : mood;
    const key = [S.runId, S.dishId, kitchen, empty].join();
    if (key !== sceneKey) {
      sceneKey = key;
      $('#stage').innerHTML = B.scene(empty ? null : d, kitchen);
      $('#stage').style.setProperty('--wall', d?.wall || '#fff1c9');
      draw(performance.now());
    }
    $('#view').className = mood;

    $('#title').textContent = S.phase === 'idle' ? "What's cooking?"
      : S.phase === 'paused' ? 'Your agent needs you'
      : S.phase === 'cooking' ? d.name
      : empty ? 'Nothing made it to the plate' : `${d.name} is ready`;
    $('#count').hidden = S.phase === 'idle' || empty;
    countTo(S.tok);
    $('#detail').textContent = detail(empty);
    const btn = $('#demo');
    btn.hidden = mode !== 'demo' || S.phase === 'paused';
    btn.textContent = S.phase === 'cooking' ? 'Serve it now' : S.phase === 'done' ? 'Cook another' : 'Cook a demo dish';
    renderShelf();
  }

  /* The cooking itself: about 30 frames a second, only while the panel is visible */
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let last = 0;
  function draw(now) {
    const live = $('#live'); if (!live) return;
    const d = dishById(S.dishId);
    // Reduced motion: one still picture per cooking step
    const ms = still.matches ? (Math.floor(S.cookMs / B.ACT) + 0.55) * B.ACT : S.cookMs;
    live.innerHTML = B.frame(d, ms, still.matches ? 1000 : now, S.phase === 'paused');
  }
  function animate(now) {
    requestAnimationFrame(animate);
    if (now - last < 30) return;
    const dt = Math.min(200, now - last); last = now;
    if (S.phase === 'cooking') S.cookMs += dt;
    if (S.phase !== 'cooking' && S.phase !== 'paused') return;
    if (still.matches && Math.floor(S.cookMs / B.ACT) === Math.floor((S.cookMs - dt) / B.ACT)) return;
    draw(now);
  }

  function detail(empty) {
    if (S.phase === 'idle') return mode === 'demo' ? "Every prompt cooks one surprise dish. It's ready when your agent is."
      : link === 'on' ? 'Send a prompt in Claude Code and a surprise dish starts cooking.' : 'Connect to Claude Code to start cooking.';
    if (S.phase === 'paused') return 'Dinner is on hold until you answer.';
    if (S.phase === 'cooking') return S.toolCount ? `Step ${S.toolCount}: ${S.ticket}` : 'Your agent is getting started.';
    if (empty) return 'The agent stopped before using any tokens.';
    const cached = S.cached >= 1 ? `${fmtShort(S.cached)} of it was reheated from cache.` : dishById(S.dishId).note;
    return `${S.outcome === 'complete' ? '' : 'The agent stopped early. '}${cached}`;
  }

  function renderShelf() {
    const el = $('#shelf');
    el.hidden = !meals.length;
    if (el.hidden) return;
    const key = JSON.stringify([meals[0].at, meals.length, openMeal]);
    if (el.dataset.key === key) return;
    el.dataset.key = key;
    const m = meals.find(x => x.at === openMeal);
    el.innerHTML = `<h2>Recently served</h2><div class="row">${meals.slice(0, 12).map(x => {
      const d = dishById(x.dishId); if (!d) return '';
      return `<button data-meal="${x.at}" aria-pressed="${x.at === openMeal}" aria-label="${d.name}, ${fmtNum(x.tokens)} tokens"><span class="pic">${B.dishSVG(d)}</span><span class="tok">${fmtShort(x.tokens)}</span></button>`;
    }).join('')}</div>${m ? `<p class="note"><b>${dishById(m.dishId).name}</b> ${fmtNum(m.tokens)} tokens, ${escapeHTML(m.task)}, ${new Date(m.at).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</p>` : ''}`;
  }

  function renderSetup() {
    $('#setup').hidden = !setupOpen;
    $('#setup-toggle').setAttribute('aria-expanded', setupOpen);
    $('#agent-mode').value = mode;
    $('#claude-connection').hidden = mode !== 'claude';
    $('#sound').checked = sound;
    $('#dot').className = mode === 'demo' ? 'demo' : link;
    $('#pill-text').textContent = mode === 'demo' ? 'Demo' : link === 'on' ? 'Claude Code' : 'Not connected';
  }

  /* ---------- a meal, start to finish ---------- */
  function begin(runId, task) {
    clearInterval(demo); demo = null;
    Object.assign(S, FRESH, { runId, task, phase: 'cooking', dishId: nextDish() });
    shown = 0;
  }

  function finish() {
    if (S.phase === 'done') return;
    clearInterval(demo); demo = null;
    S.phase = 'done';
    if (S.tok) {
      meals.unshift({ dishId: S.dishId, tokens: S.tok, cached: S.cached, task: S.task, at: Math.max(Date.now(), (meals[0]?.at || 0) + 1) });
      meals = meals.slice(0, 30); store.set('meals', meals);
      ding();
    }
    render();
  }

  /* ---------- Claude Code ---------- */
  function saveLive() {
    if (S.runId && mode === 'claude') store.set('liveRun', S);
  }
  function restoreLive() {
    const saved = store.get('liveRun', null);
    if (saved && dishById(saved.dishId)) Object.assign(S, saved);
  }

  function receiveRun(run) {
    if (mode !== 'claude' || !run) return;
    if (run.id !== S.runId) {
      if (completedRuns.includes(run.id)) return;
      begin(run.id, `cooked in ${run.project}`);
    }
    if (S.phase === 'done') return;
    S.phase = run.status === 'paused' ? 'paused' : 'cooking';
    S.outcome = run.outcome;
    S.ticket = run.tickets.at(-1) || ''; S.toolCount = run.toolCount;
    S.tok = Math.max(S.tok, run.tokens);
    S.cached = Math.min(S.tok, Math.max(S.cached, run.cachedTokens));
    if (run.status === 'done') {
      completedRuns = [...completedRuns, S.runId].slice(-100); store.set('completedRuns', completedRuns);
      finish();
    } else render();
    saveLive();
  }

  async function pollAgent() {
    if (mode !== 'claude' || !pairingKey || polling) return;
    polling = true;
    const key = pairingKey, was = link;
    let message;
    try {
      const response = await fetch(stateURL, {
        headers: { Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(2500), cache: 'no-store',
      });
      if (!response.ok) throw new Error(response.status === 401 ? 'Pairing key rejected. Copy the key printed by the bridge.' : 'Bridge error. Check its terminal.');
      const { run } = await response.json();
      if (mode !== 'claude' || key !== pairingKey) return;
      link = 'on';
      message = run ? `Connected to ${run.project}.${run.available ? '' : ' Waiting for usage records.'}` : 'Connected. Send a new prompt in Claude Code.';
      if (was !== 'on') { setupOpen = false; render(); }
      receiveRun(run);
    } catch (error) {
      if (mode !== 'claude' || key !== pairingKey) return;
      link = 'off';
      message = /^(Pairing|Bridge error)/.test(error.message) ? error.message : 'Bridge offline. Run node bridge.mjs serve and this will reconnect.';
      if (was !== 'off') render();
    } finally {
      polling = false;
      if (message && $('#connection-status').textContent !== message) $('#connection-status').textContent = message;
      if (was !== link) renderSetup();
    }
  }

  /* ---------- demo ---------- */
  function startDemo() {
    audio();
    begin('demo-' + Date.now(), 'demo');
    const target = 10 ** (3.7 + Math.random() * 2.2); // about 5k to 800k tokens
    const recipe = B.recipes[S.dishId], steps = Math.round(recipe.acts.length * B.ACT / 100), askAt = Math.round(steps * 0.6);
    let n = 0, hold = 0;
    demo = setInterval(() => {
      if (hold) { if (--hold) return; S.phase = 'cooking'; }
      n++;
      S.tok = Math.round(target * (n / steps) ** 2); S.cached = Math.round(S.tok * 0.6);
      if (n % 20 === 8) { S.ticket = TOOLS[Math.floor(Math.random() * TOOLS.length)]; S.toolCount++; }
      if (n === askAt) { S.phase = 'paused'; hold = 25; }
      if (n >= steps) { S.outcome = 'complete'; return finish(); }
      render();
    }, 100);
    render();
  }

  /* ---------- events ---------- */
  $('#demo').addEventListener('click', () => {
    if (S.phase === 'cooking') { S.tok = Math.max(1, S.tok); S.outcome = 'complete'; finish(); } else startDemo();
  });
  $('#setup-toggle').addEventListener('click', () => { setupOpen = !setupOpen; renderSetup(); });
  $('#sound').addEventListener('change', ev => { sound = ev.target.checked; store.set('sound', sound); ding(); });
  $('#agent-mode').addEventListener('change', ev => {
    saveLive(); clearInterval(demo); demo = null;
    mode = ev.target.value; store.set('mode', mode);
    link = 'off'; shown = 0;
    Object.assign(S, FRESH, { lastSize: 0 });
    if (mode === 'claude') restoreLive();
    render(); renderSetup(); pollAgent();
  });
  $('#connect-agent').addEventListener('click', () => {
    pairingKey = $('#pair-key').value.trim(); store.set('pairingKey', pairingKey);
    link = 'off'; audio();
    $('#connection-status').textContent = pairingKey ? 'Connecting…' : 'Run node bridge.mjs serve, then paste the pairing key it prints.';
    renderSetup(); pollAgent();
  });
  $('#shelf').addEventListener('click', ev => {
    const b = ev.target.closest('[data-meal]'); if (!b) return;
    const at = Number(b.dataset.meal);
    openMeal = openMeal === at ? null : at; renderShelf();
    $(`[data-meal="${at}"]`)?.focus();
  });

  // hand-drawn "boiling line": swap wobble seeds while cooking
  let flip = false;
  setInterval(() => {
    if (S.phase !== 'cooking' && S.phase !== 'paused') return;
    flip = !flip;
    $('.wobg')?.setAttribute('filter', `url(#${flip ? 'wobB' : 'wobA'})`);
  }, 180);

  $('#logo').insertAdjacentHTML('afterbegin', B.logo());
  $('#pair-key').value = pairingKey;
  if (mode === 'claude') restoreLive();
  render(); renderSetup();
  requestAnimationFrame(animate);
  pollAgent();
  setInterval(pollAgent, 1000);
})();
