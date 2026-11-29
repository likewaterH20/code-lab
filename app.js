/* CODE LAB: the app.
   Home = one level card. A session = reviews that are due + the next lesson
   segment and its drills. The app moves on by itself once a step is solved.
   Rules carried over from Reading Lab: adult tone, no points or badges,
   feedback names the task, a miss comes back on a schedule, the coach only
   steps in when the learner is struggling. */
'use strict';

/* ---------------------------------------------------------------- dom */
function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  add(el, kids);
  return el;
}
function add(el, kids) {
  for (const k of kids.flat(Infinity)) {
    if (k == null || k === false) continue;
    el.appendChild(typeof k === 'string' || typeof k === 'number' ? document.createTextNode(String(k)) : k);
  }
}
function mount(host, ...kids) { host.textContent = ''; add(host, kids); }
const $ = id => document.getElementById(id);
const MUTE = new URLSearchParams(location.search).has('mute');
/* ?demo=home|q|wrong|code shows a fixed screen for design review and never touches saved progress */
const DEMO = new URLSearchParams(location.search).get('demo');

/* -------------------------------------------------------------- state */
const KEY = 'cl1.state';
const blank = () => ({ v: 1, pos: {}, done: {}, cards: {}, stats: {}, portfolio: [], days: [], lastRev: {}, watched: {}, skipped: {} });
let S = blank();
try { const raw = localStorage.getItem(KEY); if (raw) S = Object.assign(blank(), JSON.parse(raw)); } catch (e) { /* start fresh */ }
function save() { if (DEMO) return; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage full or blocked */ } }
function log(ph, d) {
  try {
    const L = JSON.parse(localStorage.getItem('cl1.log') || '[]');
    L.push([Date.now(), ph, d]);
    localStorage.setItem('cl1.log', JSON.stringify(L.slice(-400)));
  } catch (e) { /* ignore */ }
}

const built = L => L.steps.length > 0;
const levelOf = n => LEVELS.find(L => L.n === n);
function currentLevel() { return LEVELS.find(L => built(L) && !S.done[L.n] && isOpen(L)) || null; }
const outcome = L => L.builds ? 'You build: ' + L.builds + '.' : 'You leave with: ' + L.gets + '.';
const teacher = v => v.by + (v.official ? ' (official)' : '');
/* a level opens when every built level before it is done, so unwritten levels never block the road */
function isOpen(L) { return LEVELS.every(x => x.n >= L.n || !built(x) || S.done[x.n]); }
const dayKey = (t = Date.now()) => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
function markDay() { const k = dayKey(); if (S.days[S.days.length - 1] !== k) S.days.push(k); }
/* days in a row, where one missed day does not break the count */
function dayCount() {
  if (!S.days.length) return 0;
  const toNum = k => Math.round(new Date(k + 'T12:00:00').getTime() / 864e5);
  const today = toNum(dayKey());
  let last = toNum(S.days[S.days.length - 1]);
  if (today - last > 2) return 0;
  let n = 1;
  for (let i = S.days.length - 2; i >= 0; i--) {
    const d = toNum(S.days[i]);
    if (last - d <= 2) { n++; last = d; } else break;
  }
  return n;
}
function dueConcepts(now = Date.now()) {
  return Object.keys(S.cards).filter(c => S.cards[c].due <= now).sort((a, b) => S.cards[a].due - S.cards[b].due);
}
const owned = () => Object.values(S.cards).filter(c => c.s >= 1).length;
function rate(c, g) {
  S.cards[c] = FSRS.rate(S.cards[c], g);
  const st = S.stats[c] || (S.stats[c] = { r: 0, m: 0 });
  if (g >= 3) st.r++; else st.m++;
  save();
}

/* ------------------------------------------------------- python runner */
const PY = (() => {
  let worker = null, ready = null, seq = 0, failed = null;
  const waiting = new Map();
  function boot() {
    failed = null;
    worker = new Worker('py-worker.js');
    ready = new Promise(res => {
      worker.onmessage = e => {
        if ('ready' in e.data) { if (!e.data.ready) failed = e.data.error || 'Python did not load.'; res(e.data.ready); return; }
        const w = waiting.get(e.data.id);
        if (w) { waiting.delete(e.data.id); clearTimeout(w.timer); w.res(e.data.res); }
      };
      worker.onerror = () => { failed = 'Python did not load. Check your internet connection.'; res(false); };
    });
    return ready;
  }
  async function run(job) {
    if (!worker) boot();
    const ok = await ready;
    if (!ok) { const msg = failed; worker = null; return { ok: false, out: '', fail: null, err: { type: 'Offline', msg, line: null } }; }
    return new Promise(res => {
      const id = ++seq;
      const timer = setTimeout(() => {
        waiting.delete(id);
        worker.terminate(); worker = null; boot();
        res({ ok: false, out: '', fail: null, err: { type: 'Timeout', msg: 'ran longer than 6 seconds', line: null } });
      }, 6000);
      waiting.set(id, { res, timer });
      worker.postMessage({ id, job });
    });
  }
  return { run, warm: () => { if (!worker) boot(); return ready; }, isReady: () => ready };
})();

/* --------------------------------------------------- reading an error */
function explain(err) {
  const m = err.msg || '', line = err.line ? 'Line ' + err.line + ': ' : '';
  const name = (m.match(/name '([^']+)'/) || [])[1];
  switch (err.type) {
    case 'NameError':
      return line + 'Python does not know "' + name + '". Check the spelling and the capital letters. If it is meant to be text, it needs quotes.';
    case 'SyntaxError':
      if (/unterminated string|EOL while scanning/.test(m)) return line + 'A piece of text is missing its closing quote.';
      if (/expected ':'/.test(m)) return line + 'This line needs a colon at the end.';
      if (/was never closed/.test(m)) return line + 'A bracket was opened and never closed.';
      if (/forgot a comma/.test(m)) return line + 'Python could not read this. Text needs quotes around it, and items need commas between them.';
      if (/cannot assign|Maybe you meant '=='/.test(m)) return line + 'One = stores a value. To compare two things, use ==.';
      return line + 'Python could not read this line. Look for a missing quote, bracket or colon.';
    case 'IndentationError': case 'TabError':
      if (/expected an indented block/.test(m)) return line + 'The line after a colon has to move in 4 spaces.';
      return line + 'The spacing at the start of this line is off. Lines inside if, for, while and def move in 4 spaces. Everything else starts at the edge.';
    case 'TypeError':
      if (/can only concatenate str|unsupported operand type\(s\) for [-+]: '(int|str|float)' and '(int|str|float)'/.test(m)) return line + 'You are mixing text and a number. Use int() or float() to make text a number, or str() to make a number text.';
      if (/missing \d+ required positional argument/.test(m)) return line + 'The function was called with too few inputs.';
      if (/takes \d+ positional arguments? but/.test(m)) return line + 'The function was called with too many inputs.';
      if (/not callable/.test(m)) return line + 'You put brackets after something that is not a function.';
      return line + 'Two kinds of values are being used together in a way Python does not allow.';
    case 'ValueError':
      if (/invalid literal for int/.test(m)) return line + 'int() got text that is not a whole number. For decimals use float().';
      if (/could not convert string to float/.test(m)) return line + 'float() got text that is not a number.';
      return line + 'The value has the right type but Python cannot use it here.';
    case 'IndexError': return line + 'That position does not exist in the list. Positions start at 0, so the last one is the length minus 1.';
    case 'KeyError': return line + 'That key is not in the dictionary.';
    case 'ZeroDivisionError': return line + 'You divided by zero.';
    case 'AttributeError': return line + 'That tool does not exist for this kind of value. Check the spelling after the dot.';
    case 'Timeout': return 'Your code ran for more than 6 seconds, so it was stopped. A while loop needs a line inside it that moves it toward the end.';
    case 'RuntimeError': if (/Too much output/.test(m)) return 'Your code printed without stopping. Check the loop.'; break;
    case 'Offline': return 'Python could not start. Check your internet connection and run it again.';
  }
  return line + 'Python stopped here.';
}

/* -------------------------------------------------------- highlighter */
const TOKEN = /(#[^\n]*)|([fFrRbB]?"(?:\\.|[^"\\\n])*"?|[fFrRbB]?'(?:\\.|[^'\\\n])*'?)|\b(\d+\.?\d*)\b|\b(def|return|if|elif|else|for|while|in|and|or|not|True|False|None|import|from|as|break|continue|pass|class|try|except|finally|with|is)\b|\b(print|input|len|int|float|str|bool|range|round|sum|list|type|min|max|abs|sorted)\b(?=\s*\()/g;
function paint(code) {
  const out = [];
  let last = 0;
  for (const m of code.matchAll(TOKEN)) {
    if (m.index > last) out.push(code.slice(last, m.index));
    const cls = m[1] ? 'c' : m[2] ? 's' : m[3] ? 'n' : m[4] ? 'k' : 'f';
    out.push(h('span', { class: cls, text: m[0] }));
    last = m.index + m[0].length;
  }
  if (last < code.length) out.push(code.slice(last));
  return out;
}
const codeBlock = code => h('pre', { class: 'code' }, paint(code));

/* ------------------------------------------------------------- editor */
function Editor(initial, onRun) {
  const LH = 24, PAD = 32;
  const gut = h('div', { class: 'gut', 'aria-hidden': 'true' });
  const pre = h('pre', { 'aria-hidden': 'true' });
  const ta = h('textarea', { spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', autocorrect: 'off', wrap: 'off', 'aria-label': 'Your code' });
  let bad = 0;
  function sync() {
    const v = ta.value;
    const lines = v.split('\n').length;
    mount(pre, paint(v), '\n ');
    mount(gut, Array.from({ length: lines }, (_, i) => h('div', { class: i + 1 === bad ? 'bad' : null, text: String(i + 1) })));
    ta.style.height = Math.max(6, lines + 1) * LH + PAD + 'px';
    pre.scrollLeft = ta.scrollLeft;
  }
  function put(text, from, to, caret) {
    ta.setRangeText(text, from, to, 'end');
    if (caret != null) ta.selectionStart = ta.selectionEnd = caret;
    bad = 0; sync();
  }
  ta.addEventListener('input', () => {
    /* phones swap in curly quotes, which Python cannot read */
    if (/[‘’“”]/.test(ta.value)) {
      const at = ta.selectionStart;
      ta.value = ta.value.replace(/[‘’]/g, "'").replace(/[“”]/g, '"');
      ta.selectionStart = ta.selectionEnd = at;
    }
    bad = 0; sync();
  });
  ta.addEventListener('scroll', () => { pre.scrollLeft = ta.scrollLeft; });
  ta.addEventListener('keydown', e => {
    const a = ta.selectionStart, b = ta.selectionEnd, v = ta.value;
    const ls = v.lastIndexOf('\n', a - 1) + 1;
    const before = v.slice(ls, a);
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') { e.preventDefault(); onRun(); return; }
    if (e.key === 'Tab' && !e.shiftKey) { e.preventDefault(); put('    ', a, b); return; }
    if (e.key === 'Tab' && e.shiftKey) {
      e.preventDefault();
      const n = Math.min(4, (v.slice(ls).match(/^ */) || [''])[0].length);
      if (n) put('', ls, ls + n, Math.max(ls, a - n));
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      let ind = (before.match(/^ */) || [''])[0];
      if (/:\s*$/.test(before)) ind += '    ';
      put('\n' + ind, a, b);
      return;
    }
    if (e.key === 'Backspace' && a === b && before.length >= 4 && /^ +$/.test(before) && before.length % 4 === 0) {
      e.preventDefault(); put('', a - 4, a);
    }
  });
  ta.value = initial || '';
  sync();
  const el = h('div', { class: 'ed' }, gut, h('div', { class: 'edwrap' }, pre, ta));
  return { el, get: () => ta.value, set: v => { ta.value = v; bad = 0; sync(); }, mark: n => { bad = n || 0; sync(); },
           focus: () => { ta.focus(); ta.selectionStart = ta.selectionEnd = ta.value.length; } };
}

/* ------------------------------------------------------- auto advance */
let RUN = 0, autoTimer = null, keyHandler = null;
function whereAmI() {
  const s = SESS.q[SESS.i];
  return (s.review ? 'Review' : s.level ? 'Level ' + s.level : 'Review') + ' · ' + (SESS.i + 1) + ' of ' + SESS.q.length;
}
/* one tick per step in this session: done, now, to come */
function segs() {
  return h('div', { class: 'segs', 'aria-hidden': 'true' }, SESS.q.map((_, i) => h('i', { class: i < SESS.i ? 'done' : i === SESS.i ? 'now' : null })));
}
function bar(...right) {
  mount($('auto'), h('div', { class: 'auto' }, h('div', { class: 'auto-in' }, segs(), right)));
}
function idleBar() {
  if (VIEW !== 'session' || !SESS || !SESS.q[SESS.i]) { mount($('auto')); nextFn = null; return; }
  nextFn = null;
  bar(h('span', { class: 'where', text: whereAmI() }));
}
let nextFn = null;
function clearAuto() { clearTimeout(autoTimer); autoTimer = null; idleBar(); }
function nextButton(label, go, ms) {
  const fill = h('span', { class: 'fill' });
  const b = h('button', { class: 'btn', type: 'button', onclick: go }, label, h('kbd', { text: 'Enter' }), ms ? fill : null);
  if (ms) {
    fill.style.transition = 'width ' + ms + 'ms linear';
    requestAnimationFrame(() => requestAnimationFrame(() => { fill.style.width = '100%'; }));
  }
  return b;
}
function autoNext(fn, ms = 1600, label = 'Next') {
  clearTimeout(autoTimer);
  const go = () => { clearAuto(); fn(); };
  if (VIEW === 'session' && SESS && SESS.q[SESS.i]) bar(nextButton(label, go, ms));
  else mount($('auto'), h('div', { class: 'auto' }, h('div', { class: 'auto-in' }, h('span', { style: 'flex:1' }), nextButton(label, go, ms))));
  nextFn = go;
  autoTimer = setTimeout(go, ms);
}
function waitNext(fn, label = 'Next') {
  clearTimeout(autoTimer); autoTimer = null;
  const go = () => { clearAuto(); fn(); };
  bar(nextButton(label, go, 0));
  nextFn = go;
}
document.addEventListener('keydown', e => {
  if (/^(TEXTAREA|INPUT)$/.test(e.target.tagName)) return;
  /* Enter always means: go on */
  if (e.key === 'Enter' && nextFn && e.target.tagName !== 'BUTTON') { e.preventDefault(); nextFn(); return; }
  if (keyHandler) keyHandler(e);
});

/* -------------------------------------------------------------- shell */
let VIEW = 'home', SESS = null;
function render() {
  RUN++; clearTimeout(autoTimer); autoTimer = null; keyHandler = null; WATCH.stop();
  const inSession = VIEW === 'session';
  const nav = $('nav');
  if (inSession) mount(nav, h('button', { type: 'button', onclick: () => go('home'), text: 'Exit' }));
  else mount(nav, [['home', 'Learn'], ['map', 'Map'], ['portfolio', 'Portfolio']].map(([v, label]) =>
    h('button', { type: 'button', 'aria-current': VIEW === v || (v === 'home' && VIEW === 'end') ? 'page' : null, onclick: () => go(v), text: label })));
  $('prog').hidden = !inSession;
  if (inSession) $('prog').firstElementChild.style.width = Math.round(100 * SESS.i / SESS.q.length) + '%';
  const app = $('app');
  if (VIEW === 'home') home(app);
  else if (VIEW === 'map') map(app);
  else if (VIEW === 'portfolio') portfolio(app);
  else if (VIEW === 'end') endScreen(app);
  else step(app);
  idleBar();
  window.scrollTo(0, 0);
}
function go(v) { VIEW = v; if (v !== 'session' && v !== 'end') SESS = null; render(); }
$('mark').addEventListener('click', () => go('home'));

/* --------------------------------------------------------------- home */
function home(app) {
  const L = currentLevel();
  const due = Math.min(4, dueConcepts().length);
  const days = dayCount();
  const kids = [];
  if (!Object.keys(S.pos).length && !S.days.length) {
    kids.push(h('div', { class: 'ai' }, h('div', { class: 'kicker' }, h('b', { text: 'Code Lab' })), h('h1', { text: 'Learn AI. Then build with it.' }),
      h('p', { class: 'lead', text: 'No experience needed. Short official lessons from Anthropic, Google, Harvard and GitHub. After each one you practice right away. You also learn a little code, enough to understand what the AI is doing.' })));
  } else {
    kids.push(h('div', { class: 'ai' }, h('div', { class: 'kicker', style: 'margin:0' }, h('b', { text: days > 0 ? 'Day ' + days : 'Welcome back' }), '  ·  ', owned() + ' skills you can use')));
  }
  if (L) {
    const at = S.pos[L.n] || 0, total = L.steps.length, v = VIDEOS[L.video];
    kids.push(h('section', { class: 'card stack-s' },
      h('div', { class: 'kicker' }, h('b', { text: 'Level ' + L.n }), ' of ' + LEVELS.length),
      h('h2', { text: L.title }),
      h('p', { class: 'muted', text: L.goal }),
      h('p', { class: 'small muted', text: 'Lesson by ' + teacher(v) + '.  ' + outcome(L) }),
      h('div', { class: 'meter', style: 'margin-top:20px' }, h('i', { style: 'width:' + Math.round(100 * at / total) + '%' })),
      h('div', { class: 'row end', style: 'margin-top:20px' },
        h('span', { class: 'small muted', text: (at ? 'Step ' + (at + 1) + ' of ' + total : total + ' steps') + (due ? '.  ' + due + (due === 1 ? ' review' : ' reviews') + ' first.' : '') }),
        h('button', { class: 'btn', type: 'button', onclick: () => startSession(), text: at ? 'Continue' : 'Begin' })),
      !at && L.steps[L.steps.length - 1].t === 'project' ? h('button', { class: 'link', type: 'button', onclick: () => startTestOut(L), text: 'Know this already? Take the level test.' }) : null));
  } else {
    const next = LEVELS.find(x => !built(x));
    kids.push(h('section', { class: 'card stack-s' },
      h('h2', { text: next ? 'You finished every level that is ready.' : 'You finished the course.' }),
      h('p', { class: 'muted', text: next ? 'Level ' + next.n + ', ' + next.title + ', is next and is being written.' : 'All 14 levels are done. Reviews keep coming so the skills stay. Your projects are in the Portfolio tab.' }),
      due ? h('div', { class: 'row end', style: 'margin-top:20px' }, h('span', { class: 'small muted', text: due + ' due for review' }),
        h('button', { class: 'btn', type: 'button', onclick: () => startSession(), text: 'Review' })) : h('p', { class: 'small muted', text: 'Nothing is due for review today.' })));
  }
  if (S.portfolio.length) {
    kids.push(h('button', { class: 'link', type: 'button', onclick: () => go('portfolio'), text: S.portfolio.length + (S.portfolio.length === 1 ? ' project' : ' projects') + ' in your portfolio' }));
  }
  mount(app, h('div', { class: 'stack' }, kids));
  PY.warm();
}

/* ------------------------------------------------------------ session */
function reviewItem(c) {
  const pool = REVIEWS.filter(r => r.c === c);
  for (const L of LEVELS) if (S.done[L.n] || (S.pos[L.n] || 0) > 0) {
    L.steps.forEach((s, i) => { if ((s.t === 'predict' || s.t === 'pick') && s.c === c && i < (S.pos[L.n] || 0)) pool.push(s); });
  }
  if (!pool.length) return null;
  let k = Math.floor(Math.random() * pool.length);
  const sig = x => x.code || x.q;
  if (pool.length > 1 && sig(pool[k]) === S.lastRev[c]) k = (k + 1) % pool.length;
  S.lastRev[c] = sig(pool[k]);
  return Object.assign({ t: 'predict' }, pool[k], { review: true });
}
function startSession() {
  const q = [];
  for (const c of dueConcepts().slice(0, 4)) { const r = reviewItem(c); if (r) q.push(r); }
  const L = currentLevel();
  if (L) {
    let i = S.pos[L.n] || 0, drills = 0;
    while (i < L.steps.length) {
      const s = L.steps[i];
      if (s.t === 'watch' && drills >= 4) break;
      q.push(Object.assign({}, s, { level: L.n, idx: i }));
      if (s.t !== 'watch') drills++;
      i++;
    }
  }
  if (!q.length) { go('home'); return; }
  SESS = { q, i: 0, first: 0, done: 0, miss: {}, before: owned(), opened: null, level: L ? L.n : null };
  log('session', q.length);
  VIEW = 'session'; render();
}
function startTestOut(L) {
  const s = L.steps[L.steps.length - 1];
  SESS = { q: [Object.assign({}, s, { level: L.n, idx: L.steps.length - 1, testout: true })], i: 0, first: 0, done: 0, miss: {}, before: owned(), opened: null, level: L.n };
  VIEW = 'session'; render();
}
/* called when the current step is finished */
function advance() {
  const s = SESS.q[SESS.i];
  if (s.level && !s.review && !s.again) {
    const L = levelOf(s.level);
    if (s.testout) {
      if (s.passedClean) {
        S.pos[L.n] = L.steps.length; S.done[L.n] = true; SESS.opened = (currentLevel() || {}).n || L.n + 1;
        for (const st of L.steps) if (st.c && !S.cards[st.c]) S.cards[st.c] = FSRS.seed();
      }
    } else {
      S.pos[L.n] = Math.max(S.pos[L.n] || 0, s.idx + 1);
      if (S.pos[L.n] >= L.steps.length && !S.done[L.n]) { S.done[L.n] = true; SESS.opened = (currentLevel() || {}).n || L.n + 1; }
    }
    markDay(); save();
  }
  SESS.i++;
  if (SESS.i >= SESS.q.length) { VIEW = 'end'; }
  render();
}
function step(app) {
  const s = SESS.q[SESS.i];
  if (s.t === 'watch') watchStep(app, s);
  else if (s.t === 'predict' || s.t === 'blank' || s.t === 'pick') predictStep(app, s);
  else if (s.t === 'order') orderStep(app, s);
  else codeStep(app, s);
}

/* -------------------------------------------------------------- watch */
const WATCH = (() => {
  let player = null, poll = null, api = null, tick = null;
  function load() {
    if (api) return api;
    api = new Promise((res, rej) => {
      if (window.YT && window.YT.Player) return res();
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => { if (prev) prev(); res(); };
      const sc = document.createElement('script');
      sc.src = 'https://www.youtube.com/iframe_api';
      sc.onerror = () => { api = null; rej(new Error('offline')); };
      document.head.appendChild(sc);
    });
    return api;
  }
  function stop() {
    clearInterval(poll); poll = null; tick = null;
    if (player) { try { player.destroy(); } catch (e) { /* already gone */ } player = null; }
  }
  /* tests call WATCH.onTime(seconds) because the preview pane cannot play YouTube */
  function onTime(t) { if (tick) tick(t); }
  const pause = () => { try { player && player.pauseVideo && player.pauseVideo(); } catch (e) { /* not ready */ } };
  const resume = () => { try { player && player.playVideo && player.playVideo(); } catch (e) { /* not ready */ } };
  async function play(host, vid, start, end, onTick) {
    tick = onTick;
    await load();
    if (tick !== onTick) return;
    const slot = h('div');
    mount(host, slot);
    player = new YT.Player(slot, {
      host: 'https://www.youtube-nocookie.com', videoId: vid,
      playerVars: { start, end, rel: 0, playsinline: 1, modestbranding: 1 },
      events: {
        onReady: e => { if (MUTE) e.target.mute(); },
        onStateChange: e => { if (e.data === 0) onTime(end); },
      },
    });
    poll = setInterval(() => {
      if (player && player.getCurrentTime) { try { onTime(player.getCurrentTime()); } catch (e) { /* not ready */ } }
    }, 500);
  }
  return { play, stop, onTime, pause, resume };
})();
window.WATCH = WATCH;

/* one tap question: used by predict, fill the gap, and the pauses inside a video */
function ask(choices, answer, done, keep) {
  let answered = false;
  /* shuffle where the choices sit, so the right one is never "usually the middle" */
  const order = choices.map((_, i) => i);
  if (!keep) for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  const btns = order.map((ci, k) => h('button', { class: 'choice', type: 'button', 'data-right': ci === answer ? '1' : null, onclick: () => pick(k) },
    h('span', { class: 'key', text: String(k + 1) }), h('pre', { text: choices[ci] })));
  function pick(k) {
    if (answered || k < 0 || k >= btns.length) return;
    answered = true;
    btns.forEach(b => { b.disabled = true; });
    btns[order.indexOf(answer)].classList.add('right');
    if (order[k] !== answer) btns[k].classList.add('wrong');
    done(order[k] === answer, order[k]);
  }
  return { el: h('div', { class: 'choices' }, btns), pick };
}
const numberKeys = a => e => { const n = Number(e.key); if (n >= 1 && !e.metaKey && !e.ctrlKey && !e.altKey) a.pick(n - 1); };

const HOWTO = {
  watch: 'Watch. The video stops now and then to ask you one quick question. You can type along in the box under it.',
  predict: 'Read the code. Tap what it prints.',
  blank: 'Tap the piece that fills the gap.',
  pick: 'Tap the best answer.',
  order: 'Tap the lines in the order they should run.',
  write: 'Type your code in the box, then press Run.',
  fix: 'Press Run to see what goes wrong. Then fix the code and run it again.',
  project: 'Build it one step at a time. Run it as often as you like.',
};
function head(kind, sub, title, how, ...more) {
  return h('div', { class: 'ai' }, h('div', { class: 'kicker' }, h('b', { text: kind }), sub ? '  ·  ' + sub : null),
    h('h2', { text: title }), more, how ? h('p', { class: 'how', text: how }) : null);
}

/* a box to type along with the teacher. input() asks for real, by running again with each answer */
function codeAlong() {
  const my = RUN;
  const outPre = h('pre', { text: '' });
  const extra = h('div');
  let busy = false;
  const ed = Editor('', () => run([]));
  const btn = h('button', { class: 'btn ghost', type: 'button', onclick: () => run([]), text: 'Run' });
  async function run(inputs) {
    if (busy || my !== RUN || !ed.get().trim()) return;
    busy = true; btn.disabled = true; mount(extra);
    const res = await PY.run({ code: ed.get(), trials: [{ inputs }], live: true });
    if (my !== RUN) return;
    busy = false; btn.disabled = false;
    outPre.textContent = res.out || '';
    ed.mark(0);
    if (res.err && res.err.type === 'NeedInput') {
      const field = h('input', { class: 'field', type: 'text', 'aria-label': 'Your answer', autocomplete: 'off', autocapitalize: 'off' });
      const send = () => run(inputs.concat(field.value));
      field.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); send(); } });
      mount(extra, h('div', { class: 'row', style: 'margin-top:12px' }, field, h('button', { class: 'btn ghost', type: 'button', onclick: send, text: 'Enter' })),
        h('p', { class: 'small muted', style: 'margin-top:8px', text: 'Your program is waiting for you to type an answer.' }));
      field.focus();
    } else if (res.err) {
      ed.mark(res.err.line);
      mount(extra, h('div', { class: 'verdict', style: 'margin-top:12px' }, h('p', { text: explain(res.err) }),
        res.err.type !== 'Timeout' && res.err.type !== 'Offline' ? h('p', { class: 'raw', text: res.err.type + ': ' + res.err.msg }) : null));
    } else if (!res.out) outPre.textContent = '(nothing printed)';
  }
  return h('section', { class: 'stack-s' },
    h('div', {}, h('span', { class: 'tag on', text: 'Code along' }), h('p', { class: 'small muted', text: 'Type what the teacher types, then press Run. Change it and see what happens.' })),
    ed.el, h('div', { class: 'row' }, btn), h('div', { class: 'out' }, h('span', { class: 'tag', text: 'Output' }), outPre, extra));
}

function watchStep(app, s) {
  const my = RUN, v = VIDEOS[s.vid];
  const mins = Math.max(1, Math.round((s.end - s.start) / 60));
  const key = s.vid + ':' + s.start;
  const stops = (s.stops || []).map(x => Object.assign({ done: false }, x));
  let asking = false, finished = false;
  const host = h('div', { class: 'video' });
  const qbox = h('div');
  const status = h('p', { class: 'small muted', text: mins + ' min' + (stops.length ? ', ' + stops.length + (stops.length === 1 ? ' quick question' : ' quick questions') : '') + '.  Practice starts when it ends.' });
  const finish = watched => {
    if (my !== RUN) return;
    if (watched) { S.watched[key] = true; delete S.skipped[key]; } else if (!S.watched[key]) S.skipped[key] = true;
    save(); log('watch', [key, watched]);
    if (s.again) { SESS.q.splice(SESS.i, 1); render(); } else advance();
  };
  function tick(t) {
    if (my !== RUN || finished || asking) return;
    const st = stops.find(x => !x.done && t >= x.at);
    if (st) { asking = true; WATCH.pause(); question(st, t); return; }
    if (t >= s.end - 1) {
      finished = true;
      status.textContent = 'Lesson done.';
      autoNext(() => finish(true), 1600, 'Practice');
    }
  }
  function question(st, t) {
    const result = h('div');
    const a = ask(st.choices, st.answer, right => {
      st.done = true; keyHandler = null;
      log('stop', [key, st.at, right]);
      mount(result, h('div', { class: 'verdict' + (right ? ' ok' : ''), style: 'margin-top:16px' }, h('p', {}, h('b', { text: right ? 'Correct. ' : 'Not this one. ' }), st.why)));
      const cont = () => { if (my !== RUN) return; asking = false; mount(qbox); if (t < s.end - 1) WATCH.resume(); tick(t); };
      if (right) autoNext(cont, 2000, 'Keep watching'); else waitNext(cont, 'Keep watching');
    });
    a.el.classList.add('plain');
    keyHandler = numberKeys(a);
    mount(qbox, h('section', { class: 'card stack-s' }, h('span', { class: 'tag on', text: 'Quick check' }), h('h3', { text: st.q }), a.el, result));
    qbox.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
  mount(app, h('div', { class: 'stack' },
    head('Lesson', teacher(v) + (v.year ? ', ' + v.year : ''), s.title, s.nocode ? 'Watch. The video stops now and then to ask you one quick question.' : HOWTO.watch),
    host, qbox,
    s.note ? h('p', { class: 'muted', text: s.note }) : null,
    h('div', { class: 'row end' }, status,
      h('button', { class: 'btn ghost', type: 'button', onclick: () => finish(false), text: S.watched[key] ? 'Go to practice' : 'Skip to practice' })),
    s.nocode ? null : codeAlong()));
  WATCH.play(host, v.id, s.start, s.end, tick).catch(() => {
    if (my !== RUN) return;
    mount(host);
    status.textContent = 'The video could not load. Check your connection, or go straight to practice.';
  });
}

/* ------------------------------------------- predict / fill the gap / pick */
function gapCode(code, fill) {
  const [a, b] = code.split('____');
  return h('pre', { class: 'code' }, paint(a), h('span', { class: 'gap' + (fill ? ' filled' : ''), text: fill || '      ' }), paint(b || ''));
}
function predictStep(app, s) {
  const my = RUN;
  const why = h('div');
  const codeHost = h('div');
  if (s.code) mount(codeHost, s.t === 'blank' ? gapCode(s.code) : codeBlock(s.code));
  const a = ask(s.choices, s.answer, right => {
    if (my !== RUN) return;
    keyHandler = null;
    if (s.t === 'blank') mount(codeHost, gapCode(s.code, s.choices[s.answer]));
    rate(s.c, right ? 3 : 1);
    SESS.done++; if (right) SESS.first++; else SESS.miss[s.c] = (SESS.miss[s.c] || 0) + 1;
    log(s.t, [s.c, right]);
    mount(why, h('div', { class: 'verdict' + (right ? ' ok' : '') },
      h('p', {}, h('b', { text: right ? 'Correct. ' : 'Not this one. ' }), s.why),
      right ? null : h('p', { class: 'small muted', style: 'margin-top:8px', text: 'This comes back in your next session.' })));
    if (right) autoNext(advance, 1800); else waitNext(advance);
  }, s.keep || s.t === 'predict' || s.t === 'blank' ? !!s.keep : false);
  if (s.t === 'pick') a.el.classList.add('plain');
  keyHandler = numberKeys(a);
  const title = s.t === 'blank' ? 'What goes in the gap?' : s.t === 'pick' ? s.q : 'What does this print?';
  mount(app, h('div', { class: 'stack' },
    head(s.review ? 'Review' : s.t === 'blank' ? 'Fill the gap' : s.t === 'pick' ? 'Think' : 'Read the code', CONCEPTS[s.c] || s.c, title, HOWTO[s.t]),
    s.code ? codeHost : null, a.el, why));
}

/* -------------------------------------------------------------- order */
function orderStep(app, s) {
  const my = RUN, n = s.lines.length;
  let pool = s.lines.map((_, i) => i), placed = [], tries = 0, busy = false, passed = false, showed = false;
  do { pool.sort(() => Math.random() - 0.5); } while (n > 1 && pool.every((v, i) => v === i));
  const ansEl = h('div', { class: 'lines' }), poolEl = h('div', { class: 'lines' }), verdict = h('div');
  const showBtn = h('button', { class: 'link', type: 'button', hidden: true, text: 'Show me the order', onclick: () => { showed = true; placed = s.lines.map((_, i) => i); pool = []; draw(); check(); } });
  const line = (i, fn) => h('button', { class: 'line', type: 'button', disabled: passed || busy, onclick: fn }, h('pre', {}, paint(s.lines[i])));
  function draw() {
    mount(ansEl, placed.length ? placed.map((i, k) => line(i, () => { placed.splice(k, 1); pool.push(i); mount(verdict); draw(); }))
      : h('p', { class: 'small muted slot', text: 'Your code builds here. Tap a line below.' }));
    mount(poolEl, pool.map((i, k) => line(i, () => { pool.splice(k, 1); placed.push(i); draw(); if (!pool.length) check(); })));
  }
  async function check() {
    if (busy || passed) return;
    busy = true; draw();
    /* lines that are not Python (git commands) are checked against the one right order */
    const res = s.trials ? await PY.run({ code: placed.map(i => s.lines[i]).join('\n'), trials: s.trials })
      : { ok: placed.every((v, i) => v === i), fail: { msg: 'Not the right order yet. Ask what has to exist before each step can work.' } };
    if (my !== RUN) return;
    busy = false;
    if (res.ok) {
      passed = true;
      const clean = tries === 0 && !showed;
      rate(s.c, showed ? 1 : clean ? 3 : 2);
      SESS.done++; if (clean) SESS.first++;
      log('order', [s.title, tries]);
      showBtn.hidden = true; draw();
      mount(verdict, h('div', { class: 'verdict ok' }, h('p', {}, h('b', { text: 'Correct. ' }), clean ? 'First try.' : showed ? 'Read each line and say what it does. This one comes back soon.' : 'Solved on try ' + (tries + 1) + '.')));
      if (showed) waitNext(advance); else autoNext(advance, 1800);
      return;
    }
    tries++; SESS.miss[s.c] = (SESS.miss[s.c] || 0) + 1;
    const msg = res.fail && res.fail.msg ? res.fail.msg : res.err ? explain(res.err) : 'It runs, but it prints ' + (res.fail.got ? '"' + res.fail.got.replace(/\n/g, ', ') + '"' : 'nothing') + '. It should print "' + res.fail.want.replace(/\n/g, ', ') + '".';
    mount(verdict, h('div', { class: 'verdict' }, h('p', { text: msg }), h('p', { class: 'small muted', style: 'margin-top:8px', text: 'Tap a line in your code to take it back out.' })));
    if (tries >= 2) showBtn.hidden = false;
    draw();
  }
  draw();
  mount(app, h('div', { class: 'stack' },
    head('Order', CONCEPTS[s.c] || s.c, s.title, HOWTO.order, h('p', { class: 'prompt', text: s.prompt })),
    h('div', { class: 'ed-like' }, ansEl),
    h('div', {}, h('span', { class: 'tag', text: 'Lines to use' }), poolEl),
    verdict, showBtn));
  PY.warm();
}

/* --------------------------------------------------------- write / fix */
function describeCase(f) {
  const bits = [];
  for (const [k, v] of Object.entries(f.given || {})) bits.push(k + ' = ' + JSON.stringify(v).replace(/"/g, "'").replace(/,/g, ', '));
  if (f.inputs && f.inputs.length) bits.push('the person types ' + f.inputs.join(', then '));
  return bits.length ? 'When ' + bits.join(' and ') + ':' : '';
}
function codeStep(app, s) {
  const my = RUN;
  const kind = s.testout ? 'Level test' : s.t === 'fix' ? 'Fix' : s.t === 'project' ? 'Project' : 'Write';
  let tries = 0, hints = 0, shown = false, coached = false, busy = false, passed = false;
  const outPre = h('pre', { text: '' });
  const verdict = h('div');
  const help = h('div', { class: 'stack-s' });
  const ed = Editor(s.starter || '', () => run());
  const runBtn = h('button', { class: 'btn', type: 'button', onclick: () => run(), text: 'Run' });
  const hintBtn = s.testout ? null : h('button', { class: 'btn ghost', type: 'button', onclick: () => hint(), text: 'Hint' });
  const resetBtn = h('button', { class: 'link', type: 'button', onclick: () => { ed.set(s.starter || ''); ed.focus(); }, text: 'Start over' });

  function hint() {
    if (passed) return;
    if (hints < s.hints.length) hints++;
    else shown = true;
    drawHelp();
  }
  function drawHelp() {
    const kids = [];
    if (hints) kids.push(h('div', { class: 'hint' }, h('span', { class: 'tag', text: hints === 1 ? 'Hint' : 'Hints' }),
      h('ol', {}, s.hints.slice(0, hints).map(t => h('li', { text: t })))));
    if (coached && WORKED[s.c]) {
      const w = WORKED[s.c];
      const lessonIdx = (() => { const L = levelOf(s.level); for (let i = s.idx - 1; i >= 0; i--) if (L.steps[i].t === 'watch') return i; return -1; })();
      const lesson = lessonIdx >= 0 ? levelOf(s.level).steps[lessonIdx] : null;
      const skipped = lesson && S.skipped[lesson.vid + ':' + lesson.start];
      kids.push(h('div', { class: 'hint stack-s' }, h('span', { class: 'tag on', text: 'A solved example like this one' }),
        codeBlock(w.code), h('ol', {}, w.notes.map(t => h('li', { text: t }))),
        skipped ? h('div', { class: 'row' }, h('span', { class: 'small muted', text: 'You skipped the lesson for this.' }),
          h('button', { class: 'link', type: 'button', onclick: () => { SESS.q.splice(SESS.i, 0, Object.assign({}, lesson, { again: true })); render(); }, text: 'Watch it now' })) : null));
    }
    if (shown) kids.push(h('div', { class: 'hint stack-s' }, h('span', { class: 'tag', text: 'One way to solve it' }), codeBlock(s.solution),
      h('p', { class: 'small muted', text: 'Type it in yourself and run it. Typing it is how it sticks. This skill comes back for review soon.' })));
    mount(help, kids);
    if (hintBtn) {
      hintBtn.textContent = hints < s.hints.length ? (hints ? 'Another hint' : 'Hint') : 'Show a solution';
      hintBtn.hidden = shown;
    }
  }
  async function run() {
    if (passed) { if (nextFn) nextFn(); return; }
    if (busy || my !== RUN) return;
    const code = ed.get();
    if (!code.trim()) { mount(verdict, h('div', { class: 'verdict' }, h('p', { text: 'Write your code in the box first.' }))); return; }
    busy = true; runBtn.disabled = true; runBtn.textContent = 'Running';
    const slow = setTimeout(() => { if (busy) outPre.textContent = 'Starting Python. The first run takes a few seconds.'; }, 400);
    const res = await PY.run({ code, trials: s.trials || null, check: s.check || null });
    clearTimeout(slow);
    if (my !== RUN) return;
    busy = false; runBtn.disabled = false; runBtn.textContent = 'Run';
    outPre.textContent = res.out || (res.ok || res.fail ? '(nothing printed)' : '');
    const untouched = (s.t === 'fix' || s.runFirst) && code.trim() === (s.starter || '').trim();
    ed.mark(res.err ? res.err.line : 0);
    if (res.ok) return pass(code);
    if (!untouched) { tries++; SESS.miss[s.c] = (SESS.miss[s.c] || 0) + 1; }
    log('run', [s.title, res.err ? res.err.type : 'fail', tries]);
    const kids = [];
    if (res.err) {
      const c = res.err.case ? describeCase(res.err.case) : '';
      kids.push(h('p', {}, untouched ? h('b', { text: 'There is the bug. ' }) : null, (c ? c + ' ' : '') + explain(res.err)));
      if (res.err.type !== 'Timeout' && res.err.type !== 'Offline') kids.push(h('p', { class: 'raw', text: res.err.type + ': ' + res.err.msg }));
    } else if (res.fail.msg) {
      kids.push(h('p', { text: res.fail.msg }));
    } else {
      const c = describeCase(res.fail);
      kids.push(h('p', { text: untouched ? 'It runs, but the result is wrong. ' + c : (c || 'It runs, but the output is not right yet.') }));
      kids.push(h('div', { class: 'two', style: 'margin-top:12px' },
        h('div', {}, h('span', { class: 'tag', text: 'It should print' }), h('pre', { class: 'code', text: res.fail.want })),
        h('div', {}, h('span', { class: 'tag', text: 'Yours printed' }), h('pre', { class: 'code', text: res.fail.got || '(nothing)' }))));
    }
    mount(verdict, h('div', { class: 'verdict' }, kids));
    if (s.testout && !untouched) {
      mount(help, h('div', { class: 'hint stack-s' }, h('p', { text: 'Not yet. The lessons in this level cover exactly this.' }),
        h('button', { class: 'btn', type: 'button', onclick: () => go('home'), text: 'Back to the lessons' })));
      return;
    }
    /* the coach steps in only once the learner is stuck */
    if (tries >= 2 && !coached && WORKED[s.c]) { coached = true; drawHelp(); }
  }
  function pass(code) {
    passed = true;
    const clean = tries === 0 && hints === 0 && !shown;
    const g = shown ? 1 : clean ? 3 : 2;
    rate(s.c, g);
    SESS.done++; if (clean) SESS.first++;
    s.passedClean = clean;
    let line = clean ? 'First try.' : shown ? 'It runs. You used the solution, so this one comes back soon.' : 'Solved on try ' + (tries + 1) + (hints ? ', with ' + hints + (hints === 1 ? ' hint.' : ' hints.') : '.');
    if (s.t === 'project' && !s.testout || (s.testout && clean)) {
      S.portfolio = S.portfolio.filter(p => !(p.level === s.level));
      S.portfolio.push({ level: s.level, title: s.title, code, at: Date.now() });
      save();
      line += ' Saved to your portfolio.';
    }
    log('pass', [s.title, g]);
    runBtn.disabled = true; if (hintBtn) hintBtn.hidden = true; resetBtn.hidden = true;
    mount(verdict, h('div', { class: 'verdict ok' }, h('p', {}, h('b', { text: 'Correct. ' }), line)));
    if (s.testout && !clean) waitNext(() => go('home'), 'Back to the lessons');
    else autoNext(advance, s.t === 'project' ? 2600 : 1800);
  }
  mount(app, h('div', { class: 'stack' },
    head(kind, CONCEPTS[s.c] || s.c, s.title, s.testout ? null : s.runFirst ? HOWTO.fix : HOWTO[s.t], h('p', { class: 'prompt', text: s.prompt })),
    ed.el,
    h('div', { class: 'row' }, resetBtn, h('span', { style: 'flex:1' }), hintBtn, runBtn),
    h('div', { class: 'out' }, h('span', { class: 'tag', text: 'Output' }), outPre),
    verdict, help));
  PY.warm();
  if (window.matchMedia('(min-width: 700px)').matches) ed.focus();
  codeStep.api = { ed, run };   /* for the test bot */
}

/* ---------------------------------------------------------------- end */
function endScreen(app) {
  const now = owned();
  const worst = Object.entries(SESS.miss).sort((a, b) => b[1] - a[1])[0];
  const nextDue = Math.min(...Object.values(S.cards).map(c => c.due));
  const inDays = Math.max(0, Math.round((nextDue - Date.now()) / 864e5));
  const opened = SESS.opened && levelOf(SESS.opened);
  const L = currentLevel();
  const rows = [
    ['Steps finished', String(SESS.done)],
    ['Right on the first try', SESS.first + ' of ' + SESS.done],
    ['Skills you can use', now + (now !== SESS.before ? '  (was ' + SESS.before + ')' : '')],
  ];
  if (worst) rows.push(['Needs work', CONCEPTS[worst[0]] || worst[0]]);
  if (isFinite(nextDue)) rows.push(['Next review', inDays <= 0 ? 'later today' : inDays === 1 ? 'tomorrow' : 'in ' + inDays + ' days']);
  const more = L && (S.pos[L.n] || 0) < L.steps.length;
  mount(app, h('div', { class: 'stack' },
    h('div', { class: 'ai' }, h('div', { class: 'kicker' }, h('b', { text: 'Day ' + Math.max(1, dayCount()) })), h('h1', { text: 'Session complete' }),
      opened ? h('p', { class: 'lead', text: built(opened) ? 'Level ' + opened.n + ' is open: ' + opened.title + '.' : 'Level ' + (opened.n - 1) + ' is done. Level ' + opened.n + ', ' + opened.title + ', is being written.' }) : null),
    h('section', { class: 'card' }, rows.map(([a, b]) => h('div', { class: 'stat' }, h('span', { class: 'muted', text: a }), h('b', { text: b })))),
    worst ? h('p', { class: 'muted', text: 'You missed ' + (CONCEPTS[worst[0]] || worst[0]) + ' ' + worst[1] + (worst[1] === 1 ? ' time' : ' times') + ' today. The app will bring it back until it is easy.' }) : null,
    h('div', { class: 'row replies' },
      h('button', { class: 'btn ghost', type: 'button', onclick: () => go('home'), text: 'Done for today' }),
      more ? h('button', { class: 'btn', type: 'button', onclick: () => startSession(), text: 'Keep going' }) : null)));
}

/* ---------------------------------------------------------------- map */
function map(app) {
  const cur = currentLevel();
  let armed = false;
  const reset = h('button', { class: 'link', type: 'button', text: 'Reset my progress', onclick: () => {
    if (!armed) { armed = true; reset.textContent = 'Tap again to erase everything'; return; }
    S = blank(); save(); go('home');
  } });
  mount(app, h('div', { class: 'stack' },
    h('div', { class: 'ai' }, h('div', { class: 'kicker' }, h('b', { text: 'Map' })), h('h1', { text: 'The road' }), h('p', { class: 'lead', text: 'From what AI is, to prompting it well, to reading its code, to building with AI coding tools. A level opens when you finish the one before it.' })),
    h('div', { class: 'stack-s' }, LEVELS.map(L => {
      const v = VIDEOS[L.video], v2 = L.video2 && VIDEOS[L.video2];
      const done = !!S.done[L.n], isCur = cur && cur.n === L.n, open = isOpen(L) && built(L);
      const state = done ? 'Done' : isCur ? 'You are here' : !built(L) ? 'Being written' : 'Locked';
      return h('section', { class: 'card stack-s' + (done || isCur ? '' : ' locked') },
        h('div', { class: 'row end' }, h('span', { class: 'tag', text: 'Level ' + L.n }), h('span', { class: 'tag' + (done || isCur ? ' on' : ''), text: state })),
        h('h3', { text: L.title }),
        h('p', { class: 'small', text: L.goal }),
        h('p', { class: 'small muted', text: 'Lesson: ' + teacher(v) + (v2 ? ' and ' + teacher(v2) : '') + '.  ' + outcome(L) }),
        isCur ? h('div', {}, h('button', { class: 'btn', type: 'button', onclick: () => startSession(), text: (S.pos[L.n] || 0) ? 'Continue' : 'Begin' })) : null,
        done && open ? null : null);
    })),
    reset));
}

/* ---------------------------------------------------------- portfolio */
function portfolio(app) {
  const items = S.portfolio.slice().sort((a, b) => a.level - b.level);
  const file = p => p.title.toLowerCase().replace(/[^a-z0-9]+/g, '_') + '.py';
  mount(app, h('div', { class: 'stack' },
    h('div', { class: 'ai' }, h('div', { class: 'kicker' }, h('b', { text: 'Your work' })), h('h1', { text: 'Portfolio' }), h('p', { class: 'lead', text: 'Code you wrote that works. The last level puts these on GitHub, where employers look.' })),
    items.length ? items.map(p => {
      const copy = h('button', { class: 'btn ghost', type: 'button', text: 'Copy', onclick: () => { navigator.clipboard.writeText(p.code).then(() => { copy.textContent = 'Copied'; }, () => { copy.textContent = 'Could not copy'; }); } });
      return h('section', { class: 'card stack-s' },
        h('div', { class: 'row end' }, h('span', { class: 'tag', text: 'Level ' + p.level }), h('span', { class: 'tag', text: new Date(p.at).toLocaleDateString() })),
        h('h3', { text: p.title }), codeBlock(p.code),
        h('div', { class: 'row' },
          h('a', { class: 'btn ghost', style: 'text-decoration:none', download: file(p), href: URL.createObjectURL(new Blob([p.code + '\n'], { type: 'text/x-python' })), text: 'Download ' + file(p) }), copy));
    }) : h('section', { class: 'card locked' }, h('p', { class: 'muted', text: 'Your projects land here. The first one is a business card, in your first code level.' }))));
}

window.CL = { get S() { return S; }, get SESS() { return SESS; }, go, startSession, PY, codeStep, save, levelOf };
if (DEMO) {
  S = Object.assign(blank(), { pos: DEMO === 'code' ? { 6: 8 } : { 3: 7 }, done: DEMO === 'code' ? { 1: true, 2: true, 3: true, 4: true, 5: true } : { 1: true, 2: true }, days: [dayKey()] });
  S.cards = { genai: FSRS.rate(null, 3), limits: FSRS.rate(null, 3), fourd: FSRS.rate(null, 3) };
}
render();
if (DEMO && DEMO !== 'home') {
  startSession();
  if (DEMO === 'wrong') document.querySelector('.choice:not([data-right])').click();
  if (DEMO === 'code' && codeStep.api) codeStep.api.ed.set('full_name = "John Smith"\nage = 20\n');
}
