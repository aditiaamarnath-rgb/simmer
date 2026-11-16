/* bloom — kitchen logic (mock agent mode) */
(() => {
  const B = window.Bloom;
  const $ = (s, r = document) => r.querySelector(s);
  const view = $('#view'), overlay = $('#overlay');

  const COURSES = ['Starter', 'Small plate', 'Main', 'Dessert', 'Drink'];
  const STARTS = [0, 2500, 8000, 20000, 36000];
  const ENDS = [2500, 8000, 20000, 36000, Infinity];
  const DRINK_SPAN = 20000;
  // mock pricing — swap for your model's real per-token rates
  const PRICE_FRESH = 6 / 1e6, PRICE_CACHED = 0.6 / 1e6;
  const PRESETS = {
    quick: { label: 'Quick fix', hint: '~2k tokens · starter', min: 1600, max: 2400, secs: 6, task: 'patched a typo in the navbar' },
    small: { label: 'Small feature', hint: '~12k · 3 courses', min: 10000, max: 15000, secs: 11, task: 'added a dark-mode toggle' },
    big: { label: 'Big feature', hint: '~28k · 4 courses', min: 24000, max: 32000, secs: 15, task: 'built the settings page' },
    huge: { label: 'Huge refactor', hint: '~55k · full menu', min: 46000, max: 62000, secs: 21, task: 'refactored the whole auth flow' },
  };
  const TOOLS = ['Read package.json', 'Grep "TODO"', 'Edit src/App.tsx', 'Read README.md', 'Run npm test ✓', 'Edit 3 files', 'Write utils/date.ts', 'Bash: npm run build ✓', 'Read auth/session.ts', 'Edit styles.css', 'Glob **/*.test.ts', 'Run lint ✓'];
  const QUIPS = ['pairs well with a git commit', 'best served with tests', 'leftovers reheat well (cached!)', 'chef recommends a code review', 'no bugs were harmed', 'serve warm, ship fast', 'add a pinch of comments', 'goes great with a green build'];

  const store = {
    get(k, d) { try { const v = localStorage.getItem('bloom.' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('bloom.' + k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } },
  };

  const S = {
    tab: 'kitchen', rid: store.get('rid', null), phase: 'idle', preset: null,
    tok: 0, cached: 0, target: 0, course: 0, cStart: 0, cCachedStart: 0,
    served: [], tickets: [], toolCount: 0, pauses: 0, ticks: 0, timer: null,
    sound: store.get('sound', true), filter: 'all', resetArmed: false, newIds: [],
  };
  let book = store.get('book', {});
  let bills = store.get('bills', []);

  const R = () => B.restaurants.find(r => r.id === S.rid);
  const allDishes = () => B.restaurants.flatMap(r => r.dishes.map(d => ({ d, r })));
  const dishById = id => allDishes().find(x => x.d.id === id);
  const fmtTok = n => n >= 1000 ? (n / 1000).toFixed(n >= 10000 ? 0 : 1) + 'k' : Math.round(n) + '';
  const fmtNum = n => Math.round(n).toLocaleString();
  const fmt$ = v => '$' + (v < 0.1 ? v.toFixed(3) : v.toFixed(2));
  const cost = (t, c) => (t - c) * PRICE_FRESH + c * PRICE_CACHED;
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const stars = n => '★'.repeat(n) + '☆'.repeat(5 - n);

  /* ---------- sound ---------- */
  let ac = null;
  function audio() {
    if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } }
    if (ac.state === 'suspended') ac.resume().catch(() => {});
    return ac;
  }
  function tone(parts, dur, gain, delay = 0) {
    if (!S.sound) return; const a = audio(); if (!a) return;
    const t = a.currentTime + delay, g = a.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g.connect(a.destination);
    parts.forEach(([f, amp]) => { const o = a.createOscillator(), og = a.createGain(); o.type = 'sine'; o.frequency.value = f; og.gain.value = amp; o.connect(og); og.connect(g); o.start(t); o.stop(t + dur + 0.05); });
  }
  const ding = () => { tone([[1568, 1], [3920, 0.32], [2349, 0.22], [5230, 0.07]], 1.9, 0.32); };
  const clink = () => tone([[2093, 1], [4186, 0.25]], 0.35, 0.1);

  /* ---------- views ---------- */
  function render() {
    const pn = $('#app'); if (pn) pn.scrollTop = 0; window.scrollTo(0, 0);
    document.querySelectorAll('.tab').forEach(t => t.classList.toggle('on', t.dataset.tab === S.tab));
    const snd = $('#snd'); snd.textContent = S.sound ? 'ding: on' : 'ding: off'; snd.classList.toggle('on', S.sound);
    if (S.tab === 'cookbook') return renderBook();
    if (!R()) return renderPicker();
    renderTable();
  }

  function renderPicker() {
    view.innerHTML = `<section>
      <h2>where are we eating?</h2>
      <p class="sub">pick a spot. courses come out while your agent works: a quick ask gets a starter, a big one gets the whole menu. the bill is your credit usage.</p>
      <div class="shops">${B.restaurants.map(r => `<button class="shop" data-action="pick" data-id="${r.id}" style="--tint:${r.tint}">${B.storefront(r)}<b>${r.name}</b><span>${r.cuisine}</span></button>`).join('')}</div>
    </section>`;
  }

  function stageMode() { return S.phase === 'idle' ? 'idle' : (S.phase === 'done' ? 'done' : 'cook'); }
  function currentDish() { const r = R(); return S.phase === 'idle' ? r.dishes[0] : r.dishes[Math.min(S.course, 4)]; }

  function renderTable() {
    const r = R();
    const busy = S.phase === 'cooking' || S.phase === 'paused';
    view.innerHTML = `<section class="${S.phase === 'paused' ? 'boil' : ''}">
      <div class="sign" style="--aw:${r.awning}"><div class="awning"></div><div class="sign-row"><b>${r.name}</b>${busy ? '<span class="lbl">cooking…</span>' : '<button class="link" data-action="leave">← change spot</button>'}</div></div>
      <div class="stage-wrap"><div id="stage">${B.stage(S.phase === 'idle' ? null : currentDish(), stageMode())}</div><div class="tickets" id="tickets"></div></div>
      <div class="status">${B.dial()}<div><div id="st-line"></div><div id="st-sub"></div></div></div>
      <div class="menu"><h4>~ tonight's menu ~</h4><ol>${r.dishes.map((d, i) => {
        let cls = 'next', ic = '';
        if (S.phase !== 'idle') {
          if (i < S.served.length) { cls = 'done'; ic = '✓'; }
          else if (i === S.course && busy) { cls = 'now'; }
          else if (S.phase === 'done') { cls = 'skip'; ic = '–'; }
        }
        return `<li class="${cls}"><span class="cn">${COURSES[i]}</span><span class="dn">${d.name}</span><span class="ic">${ic}</span></li>`;
      }).join('')}</ol></div>
      <div class="tabrow"><span>running tab</span><span class="sp"></span><b id="tab-tok">0 tokens</b><b id="tab-cost">$0.000</b></div>
      <div class="lbl" style="margin-top:10px">on the table</div>
      <div class="served" id="served">${S.served.length ? S.served.map(e => B.dishSVG(dishById(e.dishId).d)).join('') : '<span class="empty">nothing yet. the table is set.</span>'}</div>
      ${mockPanel()}
    </section>`;
    renderTickets();
    updateLive();
  }

  function mockPanel() {
    let inner = '';
    if (S.phase === 'idle') inner = `<div class="presets">${Object.entries(PRESETS).map(([k, p]) => `<button class="btn ${{ quick: 'green', small: 'blue', big: 'yellow', huge: 'pink' }[k]}" data-action="start" data-preset="${k}">${p.label}<small>${p.hint}</small></button>`).join('')}</div>`;
    else if (S.phase === 'cooking') inner = `<div class="row2"><button class="btn pink" data-action="pause">agent needs you</button><button class="btn" data-action="finish">finish early</button></div>`;
    else if (S.phase === 'paused') inner = `<div class="row2"><button class="btn green" data-action="resume">I'm back, keep cooking</button></div>`;
    else inner = `<div class="row2"><button class="btn yellow" data-action="bill">see the bill</button><button class="btn" data-action="again">order again</button></div>`;
    return `<div class="mock"><div class="lbl"><span>mock agent (demo controls)</span><span>${S.phase === 'idle' ? 'pick a request size' : S.preset ? PRESETS[S.preset].label.toLowerCase() : ''}</span></div>${inner}</div>`;
  }

  function courseP() {
    const i = S.course;
    if (i >= 4) return Math.min(1, Math.max(0, (S.tok - STARTS[4]) / DRINK_SPAN));
    return Math.min(1, Math.max(0, (S.tok - STARTS[i]) / (ENDS[i] - STARTS[i])));
  }

  function updateLive() {
    if (S.tab !== 'kitchen' || !R()) return;
    const stg = $('#stage .stg');
    const d = currentDish();
    const p = S.phase === 'done' ? 1 : S.phase === 'idle' ? 0 : courseP();
    if (stg) { stg.style.setProperty('--dn', B.mix(d.raw, d.done, p)); stg.style.setProperty('--p', p.toFixed(3)); }
    const needle = $('#needle'); if (needle) needle.setAttribute('transform', `rotate(${(p * 360).toFixed(1)} 22 24)`);
    const line = $('#st-line'), sub = $('#st-sub');
    if (line) {
      if (S.phase === 'idle') { line.textContent = 'the kitchen is warm.'; sub.textContent = "waiting for your agent's order…"; }
      else if (S.phase === 'cooking') { line.textContent = `${COURSES[S.course].toLowerCase()}: ${d.name.toLowerCase()}`; sub.textContent = `${Math.round(p * 100)}% done · ${S.toolCount} order${S.toolCount === 1 ? '' : 's'} in`; }
      else if (S.phase === 'paused') { line.textContent = 'your agent has a question!'; sub.textContent = "the pot's about to boil over. hop back in."; }
      else { line.textContent = 'everything is served ♡'; sub.textContent = `${S.served.length} course${S.served.length === 1 ? '' : 's'} · tap "see the bill"`; }
    }
    const tt = $('#tab-tok'), tc = $('#tab-cost');
    if (tt) { tt.textContent = fmtNum(S.tok) + ' tokens'; tc.textContent = fmt$(cost(S.tok, Math.min(S.cached, S.tok))); }
  }

  function renderTickets() {
    const el = $('#tickets'); if (!el) return;
    el.innerHTML = S.tickets.slice(-3).map(t => `<div class="ticket">${t}</div>`).join('');
  }

  /* ---------- the run ---------- */
  function start(preset) {
    audio();
    const p = PRESETS[preset];
    Object.assign(S, { phase: 'cooking', preset, tok: 0, cached: 0, target: p.min + Math.random() * (p.max - p.min), course: 0, cStart: 0, cCachedStart: 0, served: [], tickets: [], toolCount: 0, pauses: 0, ticks: 0, newIds: [] });
    clearInterval(S.timer); S.timer = setInterval(tick, 100);
    renderTable();
  }

  function tick() {
    if (S.phase !== 'cooking') return;
    const p = PRESETS[S.preset];
    const inc = (S.target / (p.secs * 10)) * (0.55 + Math.random() * 0.9);
    S.tok = Math.min(S.target, S.tok + inc);
    S.cached += inc * (0.12 + Math.random() * 0.25);
    S.ticks++;
    if (S.ticks % 11 === 3) { S.tickets.push(pick(TOOLS)); S.toolCount++; renderTickets(); }
    let changed = false;
    while (S.course < 4 && S.tok >= ENDS[S.course] && S.tok < S.target) { serve(); S.course++; clink(); changed = true; }
    if (S.tok >= S.target) return finish();
    if (changed) renderTable(); else updateLive();
  }

  function serve() {
    const r = R(), d = r.dishes[S.course];
    const tokens = Math.max(1, S.tok - S.cStart);
    const cached = Math.min(tokens, S.cached - S.cCachedStart);
    const st = Math.max(1, Math.min(5, 3 + (cached / tokens > 0.22 ? 1 : 0) + (S.pauses === 0 ? 1 : 0) - (S.preset === 'huge' && Math.random() < 0.3 ? 1 : 0)));
    const e = { dishId: d.id, rid: r.id, course: S.course, tokens, cached, cost: cost(tokens, cached), stars: st, task: PRESETS[S.preset].task, quip: pick(QUIPS), at: Date.now() };
    S.served.push(e);
    const b = book[d.id] || { count: 0, best: null, max: 0, min: Infinity, spent: 0 };
    if (!b.count) S.newIds.push(d.id);
    b.count++; b.last = e; b.spent += e.cost; b.max = Math.max(b.max, e.cost); b.min = Math.min(b.min, e.cost);
    if (!b.best || e.stars > b.best.stars) b.best = e;
    book[d.id] = b; store.set('book', book);
    S.cStart = S.tok; S.cCachedStart = S.cached;
  }

  function finish() {
    clearInterval(S.timer); S.timer = null;
    serve();
    S.phase = 'done';
    const r = R();
    bills.unshift({ rid: r.id, at: Date.now(), courses: S.served.length, tokens: S.tok, cached: S.cached, total: S.served.reduce((s, e) => s + e.cost, 0), task: PRESETS[S.preset].task });
    bills = bills.slice(0, 20); store.set('bills', bills);
    ding();
    renderTable();
    setTimeout(() => { if (S.phase === 'done' && S.tab === 'kitchen') showBill(); }, 900);
  }

  /* ---------- overlays ---------- */
  function openOverlay(html) { overlay.innerHTML = `<div class="ov-inner">${html}</div>`; overlay.hidden = false; overlay.scrollTop = 0; }
  function closeOverlay() { overlay.hidden = true; overlay.innerHTML = ''; }

  function showBill() {
    const r = R();
    const fresh = S.served.reduce((s, e) => s + e.tokens * PRICE_FRESH, 0);
    const total = S.served.reduce((s, e) => s + e.cost, 0);
    const cachedTok = S.served.reduce((s, e) => s + e.cached, 0);
    const when = new Date().toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
    openOverlay(`<div class="printer"></div><div class="receipt-clip"><div class="receipt">
      <div class="r-head"><b>${r.name}</b>table ${1 + Math.floor(Math.random() * 12)} · server: your agent<br>${when}</div>
      <div class="r-dash"></div>
      ${S.served.map(e => { const d = dishById(e.dishId).d; return `<div class="r-line"><span>${d.name}</span><span class="d"></span><span>${fmt$(e.tokens * PRICE_FRESH)}</span></div><div class="r-sub">${COURSES[e.course].toLowerCase()} · ${fmtNum(e.tokens)} tok</div>`; }).join('')}
      <div class="r-dash"></div>
      <div class="r-line"><span>subtotal</span><span class="d"></span><span>${fmt$(fresh)}</span></div>
      <div class="r-line"><span>reheated leftovers</span><span class="d"></span><span>-${fmt$(fresh - total)}</span></div>
      <div class="r-sub">${fmtNum(cachedTok)} cached tokens, discounted</div>
      <div class="r-dash"></div>
      <div class="r-line r-total"><span>TOTAL</span><span class="d"></span><span>${fmt$(total)}</span></div>
      <div class="r-line"><span>credits used</span><span class="d"></span><span>${fmtNum(S.tok)} tok</span></div>
      <div class="r-thanks">thank you, come again ♡</div>
      <div class="stamp">PAID</div>
    </div></div>
    <div class="ov-btns"><button class="btn yellow" data-action="cards">collect ${S.served.length} recipe card${S.served.length === 1 ? '' : 's'}</button><button class="btn" data-action="close">later</button></div>`);
  }

  function cardHTML(d, r, e, opts = {}) {
    return `<div class="card c-${d.course}">${opts.isNew ? '<span class="new">new!</span>' : ''}${opts.count > 1 ? `<span class="cnt">×${opts.count}</span>` : ''}<div class="card-in">
      <div class="card-top"><span>${COURSES[d.course].toLowerCase()}</span><span class="st">${stars(e.stars)}</span></div>
      <div class="card-pic">${B.dishSVG(d)}</div>
      <div class="card-name">${d.name.toLowerCase()}</div>
      <div class="card-note"><b>chef's note:</b> ${d.note}<i>cooked while your agent ${e.task}.</i></div>
      <div class="card-price"><span>${fmtTok(e.tokens)} tok</span><span>${fmt$(e.cost)}</span></div>
      <div class="card-foot">~ ${e.quip} ~</div>
    </div></div>`;
  }

  function showCards() {
    const r = R();
    openOverlay(`<div class="newh">fresh from the kitchen!</div><div class="fan">${S.served.map((e, i) => cardHTML(dishById(e.dishId).d, r, e, { isNew: S.newIds.includes(e.dishId) })).join('')}</div>
      <div class="ov-btns" style="animation-delay:.3s"><button class="btn yellow" data-action="tobook">open the cookbook</button><button class="btn" data-action="again">order again</button><button class="btn" data-action="newspot">new spot</button></div>`);
    overlay.querySelectorAll('.fan .card').forEach((c, i) => { c.style.animationDelay = (i * 0.12) + 's'; });
  }

  function showCard(id) {
    const x = dishById(id); const b = book[id]; if (!x || !b) return;
    openOverlay(`<div class="big">${cardHTML(x.d, x.r, b.best || b.last, {})}</div>
      <div class="stats"><div><span>from</span><b>${x.r.name}</b></div><div><span>times ordered</span><b>×${b.count}</b></div><div><span>priciest</span><b>${fmt$(b.max)}</b></div><div><span>cheapest</span><b>${fmt$(b.min)}</b></div><div><span>spent in total</span><b>${fmt$(b.spent)}</b></div></div>
      <div class="ov-btns" style="animation-delay:0s"><button class="btn" data-action="close">back to the cookbook</button></div>`);
  }

  /* ---------- cookbook ---------- */
  function renderBook() {
    const total = allDishes().length, have = Object.keys(book).length;
    const spent = bills.reduce((s, b) => s + b.total, 0);
    const list = B.restaurants.filter(r => S.filter === 'all' || S.filter === r.id);
    view.innerHTML = `<section>
      <h2>the cookbook</h2>
      <p class="sub">${have}/${total} recipes collected · ${bills.length} meal${bills.length === 1 ? '' : 's'} · ${fmt$(spent)} spent</p>
      <div class="chips"><button class="chip ${S.filter === 'all' ? 'on' : ''}" data-action="filter" data-id="all">all</button>${B.restaurants.map(r => `<button class="chip ${S.filter === r.id ? 'on' : ''}" data-action="filter" data-id="${r.id}">${r.name}</button>`).join('')}</div>
      ${list.map(r => `<h3>${r.name}</h3><div class="grid">${r.dishes.map(d => {
        const b = book[d.id];
        return b ? `<button data-action="card" data-id="${d.id}" aria-label="${d.name}">${cardHTML(d, r, b.best || b.last, { count: b.count })}</button>`
          : `<div class="ghost">${B.dishSVG(d)}<b>???</b>${COURSES[d.course].toLowerCase()}</div>`;
      }).join('')}</div>`).join('')}
      <h3>past bills</h3>
      ${bills.length ? `<div class="bills">${bills.slice(0, 8).map(b => { const r = B.restaurants.find(x => x.id === b.rid); return `<div class="bill"><span style="color:var(--ink);font-size:14px">${r ? r.name : ''} · ${b.courses} course${b.courses === 1 ? '' : 's'}</span><b>${fmt$(b.total)}</b><span>${new Date(b.at).toLocaleDateString([], { month: 'short', day: 'numeric' })} · ${b.task}</span><span>${fmtTok(b.tokens)} tok</span></div>`; }).join('')}</div>` : '<p class="empty-note">no bills yet. go eat something!</p>'}
      <div class="foot"><button class="link" data-action="reset">${S.resetArmed ? 'tap again to clear everything' : 'reset cookbook'}</button></div>
    </section>`;
  }

  /* ---------- events ---------- */
  document.addEventListener('click', ev => {
    const b = ev.target.closest('[data-action]'); if (!b) return;
    const a = b.dataset.action;
    if (a !== 'reset') S.resetArmed = false;
    switch (a) {
      case 'tab': S.tab = b.dataset.tab; closeOverlay(); render(); break;
      case 'sound': S.sound = !S.sound; store.set('sound', S.sound); if (S.sound) { audio(); clink(); } render(); break;
      case 'pick': S.rid = b.dataset.id; store.set('rid', S.rid); S.phase = 'idle'; S.served = []; S.tok = 0; S.cached = 0; S.tickets = []; render(); break;
      case 'leave': S.rid = null; S.phase = 'idle'; render(); break;
      case 'start': start(b.dataset.preset); break;
      case 'pause': S.phase = 'paused'; S.pauses++; renderTable(); break;
      case 'resume': S.phase = 'cooking'; renderTable(); break;
      case 'finish': S.target = Math.max(S.tok, 1); finish(); break;
      case 'bill': showBill(); break;
      case 'cards': showCards(); break;
      case 'close': closeOverlay(); if (S.tab === 'cookbook') renderBook(); break;
      case 'tobook': closeOverlay(); S.tab = 'cookbook'; S.filter = S.rid || 'all'; render(); break;
      case 'again': closeOverlay(); S.phase = 'idle'; S.served = []; S.tok = 0; S.cached = 0; S.tickets = []; S.tab = 'kitchen'; render(); break;
      case 'newspot': closeOverlay(); S.rid = null; S.phase = 'idle'; S.served = []; S.tab = 'kitchen'; render(); break;
      case 'filter': S.filter = b.dataset.id; renderBook(); break;
      case 'card': showCard(b.dataset.id); break;
      case 'reset':
        if (!S.resetArmed) { S.resetArmed = true; renderBook(); }
        else { book = {}; bills = []; store.set('book', book); store.set('bills', bills); S.resetArmed = false; renderBook(); }
        break;
    }
  });
  overlay.addEventListener('click', ev => { if (ev.target === overlay) closeOverlay(); });

  // hand-drawn "boiling line": swap wobble seeds on the stage
  let flip = false;
  setInterval(() => {
    if (S.phase !== 'cooking' && S.phase !== 'paused') return;
    flip = !flip;
    document.querySelectorAll('.wobg').forEach(g => g.setAttribute('filter', `url(#${flip ? 'wobB' : 'wobA'})`));
  }, S.phase === 'paused' ? 90 : 180);

  $('#logo').insertAdjacentHTML('afterbegin', B.logo());
  render();
})();
