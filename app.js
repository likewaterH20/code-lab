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
/* cl2: levels were renumbered on 2026-11-28, so older saved progress would point at the wrong levels */
const KEY = 'cl2.state';
const blank = () => ({ v: 1, pos: {}, done: {}, cards: {}, stats: {}, portfolio: [], days: [], lastRev: {}, watched: {}, skipped: {}, studio: {}, certs: {}, laterLabs: [] });
/* AREAS (2026-12-02). His words: "how about we combine it with Coder App and you can pick what area you want to learn".
   ROOT is what is saved and synced. It is the AI area's progress, exactly as before (so nobody who already uses Code Lab
   loses anything), plus ROOT.area (the area they picked) and ROOT.cy (the Cybersecurity area's progress, same shape).
   S is always the progress of the area the learner is in now, so the rest of the app works unchanged. */
let ROOT = blank();
try { const raw = localStorage.getItem(KEY); if (raw) ROOT = Object.assign(blank(), JSON.parse(raw)); } catch (e) { /* start fresh */ }
ROOT.cy = Object.assign(blank(), ROOT.cy || {});
let S = ROOT;
function save() { if (DEMO) return; try { localStorage.setItem(KEY, JSON.stringify(ROOT)); } catch (e) { /* storage full or blocked */ } if (typeof SYNC !== 'undefined') SYNC.saved(); }
/* replace the current area's progress (reset, tests, demos) without touching the other area */
function setS(st) {
  if (AREA === 'ai') { const cy = ROOT.cy, area = ROOT.area; ROOT = st; ROOT.cy = cy; if (area) ROOT.area = area; S = ROOT; }
  else { ROOT.cy = st; S = st; }
}
/* sync.js replaces the whole saved object when another device has newer progress */
function adoptRoot(st) {
  ROOT = Object.assign(blank(), st); ROOT.cy = Object.assign(blank(), ROOT.cy || {});
  setArea(ROOT.area || 'ai');
}
const rootIsNew = () => { const f = x => !Object.keys(x.pos).length && !Object.keys(x.done).length && !x.days.length; return f(ROOT) && f(ROOT.cy); };
function log(ph, d) {
  try {
    const L = JSON.parse(localStorage.getItem('cl1.log') || '[]');
    L.push([Date.now(), ph, d]);
    localStorage.setItem('cl1.log', JSON.stringify(L.slice(-400)));
  } catch (e) { /* ignore */ }
}

/* ------------------------------------------------------------- areas */
/* Each area brings its own course (videos, levels, words, reviews, certificates) and a few lines of wording.
   The AI area is course.js as it was. The Cybersecurity area is course_cyber.js. */
const AREAS = {
  ai: { name: 'AI and code', blurb: 'Learn AI, then build with it. Prompting, checking AI\u2019s work, a little code, AI coding tools and agents.', from: 'Official lessons from Anthropic, Google Cloud, GitHub and Harvard.',
    content: { LEVELS, VIDEOS, CONCEPTS, GLOSSARY, REVIEWS, WORKED, CERTS, CERTS_CHECKED },
    heroTitle: 'Learn AI. Then build with it.',
    heroLead: 'No experience needed. Short video lessons, most of them official ones from Anthropic, Google Cloud and GitHub. After each one you practice right away. You also learn a little code, enough to understand what the AI is doing.',
    mapLead: 'From what AI is, to prompting it well, to reading its code, to building with AI coding tools. A level opens when you finish the one before it.',
    hands: 'Hands on. Have any AI assistant open in another tab.',
    portfolioTitle: 'Portfolio', portfolioKicker: 'Your work', portfolioLead: 'Proof of what you can do: a company you made, and the code you wrote in the course.',
    projectsLead: 'Code you wrote that works. The last level teaches the Git basics you need to put these on GitHub.', projectsEmpty: 'Your course projects land here. The first one is a business card, in your first code level.',
    certsTitle: 'Official badges and certificates', certsLead: 'Code Lab gets you ready. These come from the companies and schools themselves, so the name on them is one people already know.' },
  cyber: { name: 'Cybersecurity', blurb: 'Learn cybersecurity from zero, in the right order. Linux, networks, how websites work and get attacked, then real labs.', from: 'Official, free lessons from Harvard\u2019s CS50, PortSwigger, OWASP and Ubuntu, with a practice terminal built in.',
    content: CYBER,
    heroTitle: 'Learn cybersecurity from zero, in the right order.',
    heroLead: 'No experience needed. Linux, networks, how websites work and how they get attacked, then real labs. The lessons come from official, free sources like Harvard\u2019s CS50 and PortSwigger. You practice right after each one, in a safe terminal built into this page.',
    mapLead: 'The order a beginner should learn it in: the rules first, then Linux, networks and the web, then guided labs, your own lab, and small projects. A level opens when you finish the one before it.',
    hands: 'Hands on, on your own computer.',
    portfolioTitle: 'Next steps', portfolioKicker: 'After the course', portfolioLead: 'Official certificates worth aiming for, and the projects you built here.',
    projectsLead: 'Code you wrote that works, from the projects level. Put them on GitHub to show what you can do.', projectsEmpty: 'Your projects land here. The first one is a security report, in the projects level.',
    certsTitle: 'Official certificates to aim for', certsLead: 'This course gets you started. These come from the schools and organizations themselves, so the name on them is one employers already know.' },
};
let AREA = 'ai';
const AT = () => AREAS[AREA];
/* switch the whole app to an area: its course, its words, its progress */
function setArea(a) {
  AREA = AREAS[a] ? a : 'ai';
  const c = AREAS[AREA].content;
  LEVELS = c.LEVELS; VIDEOS = c.VIDEOS; CONCEPTS = c.CONCEPTS; GLOSSARY = c.GLOSSARY; REVIEWS = c.REVIEWS; WORKED = c.WORKED; CERTS = c.CERTS; CERTS_CHECKED = c.CERTS_CHECKED;
  S = AREA === 'ai' ? ROOT : ROOT.cy;
  if (typeof buildGloss === 'function') buildGloss();
}
/* the very first visit: nothing picked and no progress anywhere (a friend with AI progress from before areas is not new) */
const firstVisit = () => !ROOT.area && rootIsNew();
function pickArea(a) {
  ROOT.area = a; setArea(a); save(); log('area', a);
  if (a === 'ai' && !ROOT.intro && isNew()) go('intro');   /* the AI area opens with its intro video */
  else if (isNew()) startSession();                        /* nothing done here yet: straight into level 1 */
  else go('home');
}

const built = L => L.steps.length > 0;
const levelOf = n => LEVELS.find(L => L.n === n);
function currentLevel() { return LEVELS.find(L => !L.side && built(L) && !S.done[L.n] && isOpen(L)) || null; }
const MAIN = () => LEVELS.filter(L => !L.side);
const levelLabel = n => { const L = levelOf(n); return L && L.side ? L.short : 'Level ' + n; };
const outcome = L => L.builds ? 'You build: ' + L.builds + '.' : 'You leave with: ' + L.gets + '.';
const teacher = v => v.by + (v.official ? ' (official)' : '');
const lessonLine = L => L.docs ? 'From ' + L.docs + '.' : L.hands ? AT().hands : 'Lesson by ' + teacher(VIDEOS[L.video]) + (L.video2 && VIDEOS[L.video2].by !== VIDEOS[L.video].by ? ' and ' + teacher(VIDEOS[L.video2]) : '') + '.';
/* a level opens when every built level before it is done, so unwritten levels never block the road */
function isOpen(L) { return L.side || LEVELS.every(x => x.side || x.n >= L.n || !built(x) || S.done[x.n]); }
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
    worker = new Worker('py-worker.js?v=202612020157');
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
  return (s.review ? 'Review' : s.level ? levelLabel(s.level) : 'Review') + ' · ' + (SESS.i + 1) + ' of ' + SESS.q.length;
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
/* someone stopped to read (opened a word): keep the Next button, drop the countdown */
function holdAuto() {
  if (!autoTimer || !nextFn) return;
  clearTimeout(autoTimer); autoTimer = null;
  if (VIEW === 'session' && SESS && SESS.q[SESS.i]) bar(nextButton('Next', nextFn, 0));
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
  RUN++; clearTimeout(autoTimer); autoTimer = null; keyHandler = null; WATCH.stop(); if (window.studioStop) window.studioStop();
  const inSession = VIEW === 'session';
  const nav = $('nav');
  if (inSession) mount(nav, h('button', { type: 'button', onclick: () => go('home'), text: 'Exit' }));
  else if (VIEW === 'areas' && firstVisit()) mount(nav);
  else mount(nav, [['home', 'Learn'], ['map', 'Map'], ['portfolio', AT().portfolioTitle], ['sync', 'You']].map(([v, label]) =>
    h('button', { type: 'button', 'aria-current': VIEW === v || (v === 'home' && VIEW === 'end') || (v === 'portfolio' && VIEW === 'studio') ? 'page' : null, onclick: () => go(v), text: label })));
  $('prog').hidden = !inSession;
  if (inSession) $('prog').firstElementChild.style.width = Math.round(100 * SESS.i / SESS.q.length) + '%';
  idleBar();   /* before the screen draws, so a screen can put its own button in the bar */
  const app = $('app');
  GL_SEEN = new Set(); GL_COUNT = 0;   /* words are marked once per screen */
  if (VIEW !== 'sync') SYNCMSG = '';   /* a You-tab message lasts until you leave the tab */
  if (VIEW === 'home') home(app);
  else if (VIEW === 'map') map(app);
  else if (VIEW === 'portfolio') portfolio(app);
  else if (VIEW === 'studio') studioView(app);
  else if (VIEW === 'end') endScreen(app);
  else if (VIEW === 'intro') introView(app);
  else if (VIEW === 'sync') syncView(app);
  else if (VIEW === 'areas') areasView(app);
  else step(app);
  window.scrollTo(0, 0);
}
function go(v) { VIEW = v; if (v !== 'session' && v !== 'end') SESS = null; render(); }
$('mark').addEventListener('click', () => go('home'));

/* -------------------------------------------------------------- intro */
/* his rule, 2026-11-29: "the intro video should be the first thing you go through when you start".
   A new learner lands here before anything else. Our own video (not YouTube), so it plays from this site. */
const isNew = () => !Object.keys(S.pos).length && !Object.keys(S.done).length && !S.days.length;
function introView(app) {
  const fresh = isNew();
  const v = h('video', { playsinline: true, preload: 'metadata', poster: 'media/intro_poster_v1.jpg', 'aria-label': 'Code Lab intro, one minute' },
    h('source', { src: 'media/intro_v1.mp4', type: 'video/mp4' }),
    h('track', { kind: 'captions', src: 'media/intro_v1.vtt', srclang: 'en', label: 'English' }));
  v.muted = MUTE;
  v.defaultPlaybackRate = SPEED; v.playbackRate = SPEED;
  const play = h('button', { class: 'introplay', type: 'button', 'aria-label': 'Play the intro', onclick: () => { v.play(); } },
    h('span', { class: 'tri', 'aria-hidden': 'true' }));
  v.addEventListener('play', () => { play.hidden = true; v.controls = true; });
  const leave = how => {
    ROOT.intro = true; save(); log('intro', how + ' ' + Math.round(v.currentTime || 0));
    v.pause();
    if (fresh) startSession(); else go('home');
  };
  const btn = h('button', { class: 'btn', type: 'button', onclick: () => leave('start'), text: fresh ? 'Start level 1' : 'Back to Learn' });
  const introSpeed = h('button', { class: 'quiet', type: 'button', text: speedLabel(), 'aria-label': 'Playback speed, tap to change', onclick: () => nextSpeed(introSpeed, v) });
  v.addEventListener('ended', () => { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); btn.focus({ preventScroll: true }); btn.scrollIntoView({ block: 'center', behavior: 'smooth' }); });
  nextFn = () => leave('enter');
  mount(app, h('div', { class: 'stack' },
    h('div', { class: 'ai' }, h('div', { class: 'kicker' }, h('b', { text: fresh ? 'Start here' : 'Code Lab' }), '  ·  the intro'),
      h('h1', { text: fresh ? 'One minute before you begin.' : 'The intro, again.' }),
      h('p', { class: 'lead', text: 'What you will learn, what you will make, and the official badges and certificates you can earn after.' })),
    h('div', { class: 'video introvideo' }, v, play),
    h('div', { class: 'row end' },
      h('div', { class: 'row' }, fresh ? h('button', { class: 'quiet', type: 'button', onclick: () => leave('skip'), text: 'Skip the intro' }) : null, introSpeed),
      btn),
    fresh ? h('button', { class: 'link', type: 'button', onclick: () => { v.pause(); go('sync'); }, text: 'Started on another device? Type your name.' }) : null));
}

/* ------------------------------------------------------------ devices */
/* his words, 2026-11-29: "we have to make it as easy as just choosing your name ... to sync your progress from mobile
   to desktop", then "if your signed in once you just have to find your name on the app site and click and it brings
   your to your progress", "always add me Rafael P", and "when you log into your account we need a % progress bar
   displayed so you know how much you have to go", then "i want the sign in to be super simple and nothing crazy".
   Then "i dont want the user to see nobodies elses name". The You tab: type your name and you are in. No list, no PIN.
   See sync.js. */
let SYNCMSG = '';
function ago(t) {
  const s = Math.round((Date.now() - t) / 1000);
  return s < 10 ? 'just now' : s < 60 ? s + ' seconds ago' : s < 3600 ? Math.round(s / 60) + (s < 120 ? ' minute ago' : ' minutes ago') : 'over an hour ago';
}
/* share of the whole course done, counted in steps */
function coursePct() {
  const ls = MAIN().filter(built);
  const total = ls.reduce((n, L) => n + L.steps.length, 0);
  const done = ls.reduce((n, L) => n + (S.done[L.n] ? L.steps.length : Math.min(S.pos[L.n] || 0, L.steps.length)), 0);
  return total ? Math.floor(100 * done / total) : 0;
}
/* ------------------------------------------------- earn as you go */
/* His idea (2026-12-02): going through the app, you are also taking the free official certificate courses.
   Each one (CERTS with nudge) is suggested when you finish the level that prepares you (milestone). It opens on the
   provider's own site, which issues the credential; you paste your link back with "I earned this one". */
const roadBadges = () => (typeof CERTS !== 'undefined' ? CERTS : []).filter(c => c.nudge).sort((a, b) => a.milestone - b.milestone);
const badgeEarned = c => !!(S.certs && S.certs[c.key]);
const readyBadges = () => roadBadges().filter(c => S.done[c.milestone] && !badgeEarned(c));
function openCert(c) {
  go('portfolio');
  setTimeout(() => { const el = document.getElementById('cert-' + c.key); if (el) el.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 60);
}
function badgeNudge(c, justFinished) {
  return h('section', { class: 'card stack-s badgenudge' },
    h('div', { class: 'row end' }, h('span', { class: 'tag on', text: 'Earn a real badge' }), h('span', { class: 'tag', text: c.by })),
    h('h3', { text: c.name }),
    h('p', { class: 'muted', text: (justFinished ? 'Level ' + c.milestone + ' got you ready for this. ' : 'You are ready for this. ') + c.gives + ' Time: ' + c.time.toLowerCase() + '.' }),
    h('div', { class: 'row' },
      h('a', { class: 'btn', style: 'text-decoration:none', href: c.url, target: '_blank', rel: 'noopener noreferrer', text: 'Open the free course' }),
      h('button', { class: 'btn ghost', type: 'button', text: 'I earned it', onclick: () => openCert(c) })),
    h('p', { class: 'small muted', text: 'It opens on ' + c.by + '’s own site, which gives you the credential. Then come back and save your link.' }));
}
function courseBar(big) {
  const pct = coursePct(), L = currentLevel();
  const line = pct >= 100 ? 'You finished the course.' : (L ? 'Level ' + L.n + ' of ' + MAIN().length + ', ' + L.title : '');
  return h('div', { class: 'coursebar' + (big ? ' big' : '') },
    h('div', { class: 'row end' }, h('span', { class: 'pct', text: pct + '%' }), h('span', { class: 'small muted', text: big ? 'of the course done' : line })),
    h('div', { class: 'meter', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(pct), 'aria-label': 'Course progress' }, h('i', { style: 'width:' + pct + '%' })),
    big && line ? h('p', { class: 'small muted', text: line + '.' }) : null,
    roadBadges().length ? h('p', { class: 'small muted', text: 'Real badges earned: ' + roadBadges().filter(badgeEarned).length + ' of ' + roadBadges().length }) : null);
}
function syncView(app) {
  const st = SYNC.status();
  SYNC.onChange = () => { if (VIEW === 'sync') render(); };
  const note = SYNCMSG;   /* stays until you leave the tab, so a sync refresh does not wipe it */
  if (st.on) { youSignedIn(app, st, note); return; }
  /* no list of names anywhere (his rule): you type yours. A name nobody has yet is confirmed once, so a typo
     does not quietly start a second, empty you. */
  const name = h('input', { class: 'field', type: 'text', autocomplete: 'nickname', autocorrect: 'off', autocapitalize: 'words', spellcheck: 'false', maxlength: '24', placeholder: 'First name and last initial, like Maya R', 'aria-label': 'Your name' });
  const msg = h('p', { class: 'small', role: 'status', text: st.lastErr || '' });
  const confirmBox = h('div', { class: 'stack-s' });
  const done = (r, isNew) => {
    SYNCMSG = isNew ? 'You are in. On your other devices, open the You tab and type the same name.' : r.merged ? 'Welcome back. Progress from this device was added to yours.' : 'Welcome back. Here is your progress.';
    render();
  };
  const go1 = h('button', { class: 'btn', type: 'button', text: 'Continue', onclick: async () => {
    go1.disabled = true; msg.textContent = 'Looking…'; mount(confirmBox);
    const r = await SYNC.open(name.value);
    go1.disabled = false;
    if (r.ok) return done(r, false);
    if (!r.notFound) { msg.textContent = r.msg; return; }
    msg.textContent = '';
    const start = h('button', { class: 'btn', type: 'button', text: 'Start as ' + r.name, onclick: async () => {
      start.disabled = true; msg.textContent = 'Saving…';
      const s2 = await SYNC.signup(r.name);
      start.disabled = false;
      if (s2.ok) done(s2, true); else msg.textContent = s2.msg;
    } });
    mount(confirmBox, h('p', { class: 'muted', text: 'No one is using “' + r.name + '” yet. New here? Start with this name. Already learning on another device? Check the spelling.' }),
      h('div', { class: 'row' }, start, h('button', { class: 'quiet', type: 'button', text: 'Fix the name', onclick: () => { mount(confirmBox); name.focus(); } })));
  } });
  name.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); go1.click(); } });
  name.addEventListener('input', () => { if (confirmBox.firstChild) mount(confirmBox); });
  setTimeout(() => name.focus({ preventScroll: true }), 0);
  mount(app, h('div', { class: 'stack' },
    h('div', { class: 'ai' }, h('div', { class: 'kicker' }, h('b', { text: 'Your progress' })),
      h('h1', { text: 'Pick up where you left off.' }),
      h('p', { class: 'lead', text: 'Type your name to open your progress on this phone or computer. Use the same name on every device.' })),
    note ? h('p', { class: 'small', role: 'status', style: 'color:var(--accent)', text: note }) : null,
    h('section', { class: 'card stack-s signin' }, name, h('div', { class: 'row', style: 'margin-top:8px' }, go1), msg, confirmBox),
    h('p', { class: 'small muted', text: 'No passwords and no email. Nobody sees a list of names.' })));
}
function youSignedIn(app, st, note) {
  const share = navigator.share ? h('button', { class: 'btn ghost', type: 'button', text: 'Send Code Lab to my phone', onclick: () => navigator.share({ title: 'Code Lab', url: location.origin + location.pathname }).catch(() => {}) }) : null;
  const state = st.lastErr || (st.dirty ? 'Saving…' : st.lastOk ? 'Synced ' + ago(st.lastOk) + '.' : 'Synced.');
  mount(app, h('div', { class: 'stack' },
    h('div', { class: 'ai' }, h('div', { class: 'kicker' }, h('b', { text: 'Your progress' })), h('h1', { text: st.name })),
    note ? h('p', { class: 'small', role: 'status', style: 'color:var(--accent)', text: note }) : null,
    h('section', { class: 'card stack-s' }, courseBar(true),
      h('div', { class: 'row', style: 'margin-top:12px' }, h('button', { class: 'btn', type: 'button', text: coursePct() >= 100 ? 'Go to Learn' : 'Keep going', onclick: () => go('home') }), share)),
    h('p', { class: 'small muted', role: 'status', text: state + '  On another device: open the You tab and type ' + st.name + '.' }),
    h('button', { class: 'quiet', type: 'button', text: 'Sign out on this device', onclick: () => { if (confirm('Sign out on this device? Your progress stays here and in your account.')) { SYNC.signOut(); render(); } } })));
}

/* -------------------------------------------------------------- areas */
/* Pick what to learn. First visit: this comes before anything else (then the AI area still opens with its intro
   video, his rule from 2026-11-29). Later: "Switch area" on Learn. Each area keeps its own progress. */
function areaPct(a) {
  const c = AREAS[a].content, st = a === 'ai' ? ROOT : ROOT.cy;
  const ls = c.LEVELS.filter(L => !L.side && L.steps.length);
  const total = ls.reduce((n, L) => n + L.steps.length, 0);
  const done = ls.reduce((n, L) => n + (st.done[L.n] ? L.steps.length : Math.min(st.pos[L.n] || 0, L.steps.length)), 0);
  return total ? Math.floor(100 * done / total) : 0;
}
function areasView(app) {
  const first = firstVisit();
  mount(app, h('div', { class: 'stack' },
    h('div', { class: 'ai' }, h('div', { class: 'kicker' }, h('b', { text: 'Code Lab' })),
      h('h1', { text: first ? 'What do you want to learn?' : 'Switch area' }),
      h('p', { class: 'lead', text: first ? 'Pick one to start. You can switch any time, and each area keeps its own progress.' : 'Each area keeps its own progress, so nothing is lost when you switch.' })),
    h('div', { class: 'stack-s' }, Object.entries(AREAS).map(([key, A]) => {
      const pct = areaPct(key), here = !first && key === AREA;
      const levels = A.content.LEVELS.filter(L => !L.side).length;
      return h('section', { class: 'card stack-s area' + (here ? ' here' : '') },
        h('div', { class: 'row end' }, h('span', { class: 'tag' + (here ? ' on' : ''), text: here ? 'You are here' : levels + ' levels' }), pct ? h('span', { class: 'small muted', text: pct + '% done' }) : null),
        h('h2', { text: A.name }),
        h('p', { class: 'muted', text: A.blurb }),
        h('p', { class: 'small muted', text: A.from }),
        pct ? h('div', { class: 'meter', style: 'margin-top:12px' }, h('i', { style: 'width:' + pct + '%' })) : null,
        h('div', { class: 'row', style: 'margin-top:16px' }, h('button', { class: 'btn' + (here ? ' ghost' : ''), type: 'button', 'data-area': key, onclick: () => pickArea(key),
          text: here ? 'Keep going here' : first ? 'Start ' + A.name : pct ? 'Switch to ' + A.name : 'Start ' + A.name })));
    })),
    first ? h('button', { class: 'link', type: 'button', onclick: () => go('sync'), text: 'Started on another device? Type your name.' }) : null));
}

/* --------------------------------------------------------------- home */
function home(app) {
  const L = currentLevel();
  const due = Math.min(4, dueReviewable().length);
  const days = dayCount();
  const kids = [];
  if (!Object.keys(S.pos).length && !S.days.length) {
    kids.push(h('div', { class: 'ai' }, h('div', { class: 'kicker' }, h('b', { text: 'Code Lab' }), '  ·  ' + AT().name), h('h1', { text: AT().heroTitle }),
      h('p', { class: 'lead', text: AT().heroLead })));
  } else {
    kids.push(h('div', { class: 'ai' }, h('div', { class: 'kicker', style: 'margin:0' }, h('b', { text: days > 0 ? 'Day ' + days : 'Welcome back' }), '  ·  ' + AT().name + '  ·  ', owned() + ' skills practiced')));
    kids.push(courseBar(false));
  }
  if (L) {
    const at = S.pos[L.n] || 0, total = L.steps.length;
    kids.push(h('section', { class: 'card stack-s' },
      h('span', { class: 'bignum', 'aria-hidden': 'true', text: String(L.n).padStart(2, '0') }),
      h('div', { class: 'kicker' }, h('b', { text: 'Level ' + L.n }), ' of ' + MAIN().length),
      h('h2', { text: L.title }),
      h('p', { class: 'muted' }, gloss(L.goal)),
      h('p', { class: 'small muted', text: lessonLine(L) + '  ' + outcome(L) }),
      h('div', { class: 'meter', style: 'margin-top:20px' }, h('i', { style: 'width:' + Math.round(100 * at / total) + '%' })),
      h('div', { class: 'row end', style: 'margin-top:20px' },
        h('span', { class: 'small muted', text: (at ? 'Step ' + (at + 1) + ' of ' + total : total + ' steps') + (due ? '.  ' + due + (due === 1 ? ' review' : ' reviews') + ' first.' : '') }),
        h('button', { class: 'btn', type: 'button', onclick: () => startSession(), text: at ? 'Continue' : 'Begin' })),
      !at && L.steps[L.steps.length - 1].t === 'project' && !L.hands ? h('button', { class: 'link', type: 'button', onclick: () => startTestOut(L), text: 'Know this already? Take the level test.' }) : null));
  } else {
    const next = LEVELS.find(x => !built(x));
    kids.push(h('section', { class: 'card stack-s' },
      h('h2', { text: next ? 'You finished every level that is ready.' : 'You finished the course.' }),
      h('p', { class: 'muted', text: next ? 'Level ' + next.n + ', ' + next.title + ', is next and is being written.' : 'All ' + MAIN().length + ' levels are done. Reviews keep coming so the skills stay. Your projects are in the Portfolio tab.' }),
      next ? null : h('p', { class: 'small', text: 'What you learned fades unless you use it. A few minutes of review, twice a week, helps keep it.' }),
      next ? null : h('div', { class: 'row' }, h('button', { class: 'btn ghost', type: 'button', onclick: () => weeklyReminder(), text: 'Add review reminders to my calendar' }), h('button', { class: 'quiet', type: 'button', onclick: () => go('portfolio'), text: 'Official badges and certificates' })),
      due ? h('div', { class: 'row end', style: 'margin-top:20px' }, h('span', { class: 'small muted', text: due + ' due for review' }),
        h('button', { class: 'btn', type: 'button', onclick: () => startSession(), text: 'Review' })) : h('p', { class: 'small muted', text: 'Nothing is due for review today.' })));
  }
  /* a badge you are ready for and have not saved yet */
  { const c = readyBadges()[0]; if (c) kids.push(badgeNudge(c, false)); }
  if (S.laterLabs.length) {
    kids.push(h('div', { class: 'row end sideline' }, h('span', { class: 'small muted' }, S.laterLabs.length + (S.laterLabs.length === 1 ? ' hands-on task you skipped' : ' hands-on tasks you skipped')),
      h('button', { class: 'quiet', type: 'button', onclick: () => startLaterLabs(), text: 'Do them now' })));
  }
  for (const sc of LEVELS.filter(x => x.side && !S.done[x.n])) {
    kids.push(h('div', { class: 'row end sideline' }, h('span', { class: 'small muted' }, 'Short course  ·  ', h('span', { style: 'color:var(--text)', text: sc.title })),
      h('button', { class: 'quiet', type: 'button', onclick: () => startSession(sc), text: (S.pos[sc.n] || 0) ? 'Continue' : 'Start' })));
  }
  if (S.portfolio.length) {
    kids.push(h('button', { class: 'link', type: 'button', onclick: () => go('portfolio'), text: S.portfolio.length + (S.portfolio.length === 1 ? ' project' : ' projects') + ' in your portfolio' }));
  }
  const sy = typeof SYNC !== 'undefined' ? SYNC.status() : { on: false };
  kids.push(h('div', { class: 'row end sideline' },
    h('button', { class: 'quiet', type: 'button', onclick: () => go('sync'), text: sy.on ? 'Signed in as ' + sy.name : 'Save your progress for your phone and computer' }),
    AREA === 'ai' ? h('button', { class: 'quiet', type: 'button', onclick: () => go('intro'), text: ROOT.intro ? 'Watch the intro again' : 'Watch the one-minute intro' }) : null));
  kids.push(h('div', { class: 'row end sideline' }, h('span', { class: 'small muted' }, 'Area  ·  ', h('span', { style: 'color:var(--text)', text: AT().name })),
    h('button', { class: 'quiet', type: 'button', onclick: () => go('areas'), text: 'Switch area' })));
  mount(app, h('div', { class: 'stack' }, kids));
  PY.warm();
}

/* a calendar file with a short weekly review, for after the course. No account and no notifications needed. */
function weeklyReminder() {
  const d = new Date(); d.setDate(d.getDate() + ((8 - d.getDay()) % 7 || 7)); d.setHours(9, 0, 0, 0);
  const p2 = n => String(n).padStart(2, '0');
  const stamp = d.getFullYear() + p2(d.getMonth() + 1) + p2(d.getDate()) + 'T090000';
  const url = location.origin + location.pathname;
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Code Lab//Review//EN', 'BEGIN:VEVENT', 'UID:codelab-review-' + Date.now() + '@codelab',
    'DTSTAMP:' + stamp, 'DTSTART:' + stamp, 'DURATION:PT10M', 'RRULE:FREQ=WEEKLY;BYDAY=MO,TH;COUNT=52', 'SUMMARY:Code Lab review',
    'DESCRIPTION:A few minutes of review helps you keep what you learned. Open ' + url, 'URL:' + url, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const a = h('a', { download: 'code_lab_review_reminders.ics', href: URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })) });
  document.body.appendChild(a); a.click(); a.remove();
}

/* ------------------------------------------------------------ session */
/* the quick questions that can bring a skill back: the extra review cards, plus questions the learner has already met */
function reviewPool(c) {
  const pool = REVIEWS.filter(r => r.c === c);
  for (const L of LEVELS) if (S.done[L.n] || (S.pos[L.n] || 0) > 0) {
    L.steps.forEach((s, i) => { if ((s.t === 'predict' || s.t === 'pick') && s.c === c && i < (S.pos[L.n] || 0)) pool.push(s); });
  }
  return pool;
}
const dueReviewable = () => dueConcepts().filter(c => reviewPool(c).length);
function reviewItem(c) {
  const pool = reviewPool(c);
  if (!pool.length) return null;
  let k = Math.floor(Math.random() * pool.length);
  const sig = x => x.code || x.q;
  if (pool.length > 1 && sig(pool[k]) === S.lastRev[c]) k = (k + 1) % pool.length;
  S.lastRev[c] = sig(pool[k]);
  return Object.assign({ t: 'predict' }, pool[k], { review: true });
}
function startSession(side) {
  const q = [];
  for (const c of dueReviewable().slice(0, 4)) { const r = reviewItem(c); if (r) q.push(r); }
  const L = side && side.side ? side : currentLevel();
  if (L) {
    let i = S.pos[L.n] || 0, drills = 0, labs = 0;
    while (i < L.steps.length) {
      const s = L.steps[i];
      if ((s.t === 'watch' || s.t === 'read') && drills >= 4) break;
      if ((s.t === 'lab' || s.ai) && labs >= 3) break;
      if (s.t === 'lab' || s.ai) labs++;
      q.push(Object.assign({}, s, { level: L.n, idx: i }));
      if (s.t !== 'watch' && s.t !== 'read') drills++;
      i++;
    }
  }
  if (!q.length) { go('home'); return; }
  SESS = { q, i: 0, first: 0, done: 0, miss: {}, before: owned(), opened: null, level: L ? L.n : null };
  log('session', q.length);
  VIEW = 'session'; render();
}
/* the hands-on tasks the learner skipped, as one session */
function startLaterLabs() {
  const q = S.laterLabs.map(([n, i]) => { const L = levelOf(n); return L && L.steps[i] ? Object.assign({}, L.steps[i], { level: n, idx: i, again: true }) : null; }).filter(Boolean).slice(0, 3);
  if (!q.length) { S.laterLabs = []; save(); go('home'); return; }
  SESS = { q, i: 0, first: 0, done: 0, miss: {}, before: owned(), opened: null, level: null };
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
      if (S.pos[L.n] >= L.steps.length && !S.done[L.n]) { S.done[L.n] = true; SESS.opened = L.side ? null : (currentLevel() || {}).n || L.n + 1; SESS.finishedSide = L.side ? L.title : null; }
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
  else if (s.t === 'lab') labStep(app, s);
  else if (s.t === 'see') seeStep(app, s);
  else if (s.t === 'read') readStep(app, s);
  else if (s.t === 'term') termStep(app, s);
  else codeStep(app, s);
}

/* -------------------------------------------------------------- watch */
/* playback speed for every lesson, remembered on this device. His words (2026-11-30): "i tend to like the videos to
   be sped up", so the default is 1.25x. Pause questions are timed to the video's own clock, so they still land right. */
const SPEEDS = [1, 1.25, 1.5, 1.75, 2];
let SPEED = (() => { try { const v = Number(localStorage.getItem('cl2.speed')); return SPEEDS.includes(v) ? v : 1.25; } catch (e) { return 1.25; } })();
const speedLabel = () => 'Speed ' + SPEED + '×';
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
    document.body.classList.remove('noscroll');
    if (document.fullscreenElement && document.exitFullscreen) { try { const p = document.exitFullscreen(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* not in full screen */ } }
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
      playerVars: { start, end, rel: 0, playsinline: 1, modestbranding: 1, fs: 0 },
      events: {
        onReady: e => { if (MUTE) e.target.mute(); try { e.target.setPlaybackRate(SPEED); } catch (x) { /* not supported */ } },
        /* YouTube can drop the rate when playback (re)starts, so set it again on play */
        onStateChange: e => { if (e.data === 0) onTime(end); if (e.data === 1) { try { if (e.target.getPlaybackRate() !== SPEED) e.target.setPlaybackRate(SPEED); } catch (x) { /* not ready */ } } },
      },
    });
    poll = setInterval(() => {
      if (player && player.getCurrentTime) { try { onTime(player.getCurrentTime()); } catch (e) { /* not ready */ } }
    }, 500);
  }
  const setSpeed = r => { try { player && player.setPlaybackRate && player.setPlaybackRate(r); } catch (e) { /* not ready */ } };
  /* what the player is really doing, for tests */
  const state = () => { try { return player && player.getPlaybackRate ? { rate: player.getPlaybackRate(), t: player.getCurrentTime(), st: player.getPlayerState() } : null; } catch (e) { return null; } };
  return { play, stop, onTime, pause, resume, setSpeed, state };
})();
function nextSpeed(btn, media) {
  SPEED = SPEEDS[(SPEEDS.indexOf(SPEED) + 1) % SPEEDS.length];
  try { localStorage.setItem('cl2.speed', String(SPEED)); } catch (e) { /* ignore */ }
  if (media) media.playbackRate = SPEED; else WATCH.setSpeed(SPEED);
  btn.textContent = speedLabel();
}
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
  lab: 'Do this in any AI assistant, in another tab: for example ChatGPT, Claude or Gemini. Then bring the result back here.',
  see: 'Tap through it. This is the idea from the lesson, made visible.',
  term: 'Type the command and press Enter. This terminal is pretend, so nothing you type can break your computer.',
  machine: 'Do this on your own computer. Then bring the result back here.',
  ai: 'Have an AI write this. Paste its code in the box and press Run. The checks are real.',
};
function head(kind, sub, title, how, ...more) {
  return h('div', { class: 'ai' }, h('div', { class: 'kicker' }, h('b', { text: kind }), sub ? '  ·  ' + sub : null),
    h('h2', { text: title }), more, how ? h('p', { class: 'how', text: how }) : null);
}

/* ------------------------------------------------------------ words */
/* His words (2026-11-30): "make the vocabulary digestible", "easy reading but effective in learning it".
   The real word stays, with a dotted line under it; one tap opens its plain meaning right there. Only the first time a
   word shows on a screen, at most 3 per screen, and once a learner has opened a word it is not marked again
   (it stays in the Words list on the Map). Never in a question: that would give the answer away. Only in explanations,
   instructions and reading text. GLOSSARY lives in course.js. */
let GL = [], GL_ANY = /$^/g;
function buildGloss() {
  GL = GLOSSARY.map(([pat, word, mean]) => ({ word, mean, re: new RegExp('^(?:' + pat + ')$', /^[A-Z]/.test(pat) ? '' : 'i') }));
  GL_ANY = new RegExp('\\b(' + GLOSSARY.map(g => g[0]).join('|') + ')\\b', 'gi');
}
buildGloss();
let GL_SEEN = new Set(), GL_COUNT = 0;
const knownWords = () => { try { return JSON.parse(localStorage.getItem('cl2.words') || '{}'); } catch (e) { return {}; } };
function learnWord(w) { try { const k = knownWords(); k[w] = Date.now(); localStorage.setItem('cl2.words', JSON.stringify(k)); } catch (e) { /* ignore */ } }
/* the Words list on the Map: every word the course uses, with its plain meaning. Words you opened are marked. */
function wordsList() {
  const known = knownWords();
  return h('details', { class: 'words' },
    h('summary', {}, h('span', { text: 'Words' }), h('span', { class: 'small muted', text: GL.length + ' words, ' + GL.filter(g => known[g.word]).length + ' opened' })),
    h('dl', {}, GL.slice().sort((a, b) => a.word.localeCompare(b.word)).map(g => [h('dt', { text: g.word + (known[g.word] ? '' : '') }), h('dd', { text: g.mean })])));
}
function gloss(text) {
  if (typeof text !== 'string' || !text) return text;
  const known = knownWords(), out = [];
  let last = 0, m;
  GL_ANY.lastIndex = 0;
  while ((m = GL_ANY.exec(text))) {
    const g = GL.find(x => x.re.test(m[0]));
    if (!g || GL_SEEN.has(g.word) || known[g.word] || GL_COUNT >= 3) continue;
    if (text[m.index + m[0].length] === ':') continue;   /* the sentence defines it itself, as in "Delegation: ..." */
    GL_SEEN.add(g.word); GL_COUNT++;
    out.push(text.slice(last, m.index));
    const def = h('span', { class: 'termdef', hidden: true, role: 'note' }, h('b', { text: g.word + ': ' }), g.mean);
    const btn = h('button', { class: 'term', type: 'button', 'aria-expanded': 'false', title: 'What does this mean?', onclick: e => {
      e.stopPropagation();
      const open = def.hidden;
      /* open it below the whole sentence, so the sentence is never split in two */
      if (open) { const host = btn.closest('p, h3, li, dd') || btn.parentElement; if (def.previousElementSibling !== host) host.after(def); }
      def.hidden = !open; btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) { learnWord(g.word); holdAuto(); }
    } }, m[0]);
    out.push(btn);
    last = m.index + m[0].length;
  }
  out.push(text.slice(last));
  return out;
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
  const qbox = h('div', { class: 'qbox' });
  /* Full screen is ours, not YouTube's: the whole stage goes full screen, so a pause question still shows over the video.
     Phones that cannot put an element full screen get the same layout filling the page. */
  const fsBtn = h('button', { class: 'quiet', type: 'button', text: 'Full screen', onclick: () => toggleFs() });
  const speedBtn = h('button', { class: 'quiet', type: 'button', text: speedLabel(), 'aria-label': 'Playback speed, tap to change', onclick: () => nextSpeed(speedBtn) });
  const exitBtn = h('button', { class: 'fs-exit', type: 'button', text: 'Exit full screen', onclick: () => toggleFs(false) });
  const theater = h('div', { class: 'theater' }, host, qbox, exitBtn);
  const isFs = () => document.fullscreenElement === theater || theater.classList.contains('fs');
  const syncFs = () => { fsBtn.textContent = isFs() ? 'Exit full screen' : 'Full screen'; };
  function toggleFs(want) {
    const on = want == null ? !isFs() : want;
    const fill = () => { theater.classList.add('fs'); document.body.classList.add('noscroll'); syncFs(); };
    if (on) {
      const req = theater.requestFullscreen || theater.webkitRequestFullscreen;
      if (!req) fill();
      else { try { const p = req.call(theater); if (p && p.catch) p.catch(fill); } catch (e) { fill(); } }
    } else {
      if (document.fullscreenElement && document.exitFullscreen) { const p = document.exitFullscreen(); if (p && p.catch) p.catch(() => {}); }
      theater.classList.remove('fs'); document.body.classList.remove('noscroll');
    }
    syncFs();
  }
  theater.addEventListener('fullscreenchange', syncFs);
  watchStep.api = { fs: toggleFs, isFs };
  const status = h('p', { class: 'small muted', text: mins + ' min' + (stops.length ? '  ·  ' + stops.length + (stops.length === 1 ? ' question' : ' questions') : '') });
  const finish = watched => {
    if (my !== RUN) return;
    if (isFs()) toggleFs(false);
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
      let went = false;
      const cont = () => { if (my !== RUN || went) return; went = true; clearAuto(); asking = false; mount(qbox); if (t < s.end - 1) WATCH.resume(); tick(t); };
      /* the button sits in the card as well as in the bottom bar, because the bar is not visible in full screen */
      mount(result, h('div', { class: 'verdict' + (right ? ' ok' : ''), style: 'margin-top:16px' }, h('p', {}, h('b', { text: right ? 'Correct. ' : 'Not this one. ' }), gloss(st.why))),
        h('div', { class: 'row', style: 'margin-top:16px' }, h('button', { class: 'btn', type: 'button', onclick: cont, text: 'Keep watching' })));
      if (right) autoNext(cont, 2000, 'Keep watching'); else waitNext(cont, 'Keep watching');
    });
    a.el.classList.add('plain');
    keyHandler = numberKeys(a);
    mount(qbox, h('section', { class: 'card stack-s' }, h('span', { class: 'tag on', text: 'Quick check' }), h('h3', { text: st.q }), a.el, result));
    qbox.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
  mount(app, h('div', { class: 'stack' },
    head('Lesson', teacher(v) + (v.year ? ', ' + v.year : ''), s.title, s.nocode ? 'Watch. The video stops now and then to ask you one quick question.' : HOWTO.watch),
    theater,
    s.note ? h('p', { class: 'muted' }, gloss(s.note)) : null,
    h('div', { class: 'row end' }, status,
      h('div', { class: 'row quiets' }, speedBtn, fsBtn, h('button', { class: 'quiet', type: 'button', onclick: () => finish(false), text: 'Skip' }))),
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
      h('p', {}, h('b', { text: right ? 'Correct. ' : 'Not this one. ' }), gloss(s.why)),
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
  const line = (i, fn) => h('button', { class: 'line' + (s.plain ? ' plain' : ''), type: 'button', disabled: passed || busy, onclick: fn }, h('pre', {}, s.plain ? s.lines[i] : paint(s.lines[i])));
  function draw() {
    mount(ansEl, placed.length ? placed.map((i, k) => line(i, () => { placed.splice(k, 1); pool.push(i); mount(verdict); draw(); }))
      : h('p', { class: 'small muted slot', text: s.plain ? 'The order builds here. Tap a step below.' : 'Your code builds here. Tap a line below.' }));
    mount(poolEl, pool.map((i, k) => line(i, () => { pool.splice(k, 1); placed.push(i); draw(); if (!pool.length) check(); })));
  }
  async function check() {
    if (busy || passed) return;
    busy = true; draw();
    /* lines that are not Python (git commands) are checked against the one right order */
    const res = s.trials ? await PY.run({ code: placed.map(i => s.lines[i]).join('\n'), trials: s.trials })
      : { ok: placed.every((v, i) => v === i), fail: { msg: s.plain ? 'Not the right order yet. Ask what has to happen before each step.' : 'Not the right order yet. Ask what has to exist before each step can work.' } };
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
    head('Order', CONCEPTS[s.c] || s.c, s.title, s.plain ? 'Tap the steps in the order they happen.' : HOWTO.order, h('p', { class: 'prompt' }, gloss(s.prompt))),
    h('div', { class: 'ed-like' }, ansEl),
    h('div', {}, h('span', { class: 'tag', text: s.plain ? 'Steps to place' : 'Lines to use' }), poolEl),
    verdict, showBtn));
  PY.warm();
}

/* --------------------------------------------------------------- read */
/* A short written lesson, used where the official source is documentation and there is no video. */
function readStep(app, s) {
  const src = s.source;
  mount(app, h('div', { class: 'stack' },
    head('Read', src ? src.label.split(',')[0] : null, s.title, null),
    h('div', { class: 'reading' }, s.body.map(p => h('p', {}, gloss(p)))),
    src ? h('p', { class: 'small muted' }, 'Source: ', h('a', { class: 'link', href: src.url, target: '_blank', rel: 'noopener noreferrer', text: src.label })) : null));
  waitNext(advance, 'Continue');
}

/* ---------------------------------------------------------------- see */
/* A teaching visual the learner drives by tapping. Done once they have taken it to the end. */
function seeStep(app, s) {
  const my = RUN;
  const host = h('div', { class: 'viz' }), out = h('div');
  mount(app, h('div', { class: 'stack' },
    head('See it', CONCEPTS[s.c] || s.c, s.title, HOWTO.see, s.intro ? h('p', { class: 'prompt' }, gloss(s.intro)) : null),
    host, out));
  VIZ[s.viz](host, () => {
    if (my !== RUN) return;
    rate(s.c, 3); SESS.done++; SESS.first++;
    log('see', s.viz);
    if (s.point) mount(out, h('div', { class: 'verdict ok' }, h('p', {}, h('b', { text: 'The point. ' }), gloss(s.point))));
    waitNext(advance);
  });
}

/* --------------------------------------------------------------- term */
/* A practice Linux terminal (term.js). The learner types real commands into a
   pretend machine, so nothing can break. A step lists goals, shown as a checklist:
     { label, ran: 'regex on the command' , out: 'regex on what it printed' }  met once, and stays met
     { label, err: 'regex on the error it printed' }  met once, and stays met (ran / out / err can be combined, with cwd too)
     { label, cwd: '/path' } / { label, mode: ['path', 'regex on -rwxr-xr-x'] } / { label, exists: 'path' } / { label, file: ['path', 'regex'] }  must be true now
     after: k  the goal can only be met once goal k is met (for "go in, then come back out") 
   After two commands that move nothing forward, a hint shows. After four, "Show me". */
function termStep(app, s) {
  const my = RUN;
  const M = TERM.machine(s.preset);
  if (s.cwd) M.cwd = TERM.norm(s.cwd, TERM.HOME);
  for (const c of s.setup || []) M.run(c);
  M.history.length = 0;
  const screen = h('div', { class: 'tm-screen', role: 'log', 'aria-live': 'polite' });
  const ps = h('span', { class: 'tm-ps', text: M.prompt() });
  const inp = h('input', { class: 'tm-in', type: 'text', autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'send', 'aria-label': 'Type a command, then press Enter' });
  const box = h('div', { class: 'tm', onclick: () => { if (!window.getSelection().toString()) inp.focus({ preventScroll: true }); } }, screen, h('label', { class: 'tm-line' }, ps, inp));
  const goals = s.goals.map(g => Object.assign({ met: false }, g));
  const checksHost = h('div'), hintHost = h('div', { class: 'stack-s' }), out = h('div');
  let idle = 0, showed = false, finished = false, hi = null;
  const live = g => g.cwd != null || g.mode || g.exists || g.gone || g.file;
  const sticky = g => g.ran || g.out || g.err;
  function holds(g, cmd, res) {
    if (g.ran && !(cmd != null && new RegExp(g.ran).test(cmd))) return false;
    if (g.out && !(res && res.out && new RegExp(g.out, 'm').test(res.out))) return false;
    if (g.err && !(res && res.err && new RegExp(g.err, 'm').test(res.err))) return false;
    if (g.file) { const n = M.get(TERM.norm(g.file[0], TERM.HOME)); if (!n || n.t !== 'f' || !new RegExp(g.file[1], 'm').test(n.text)) return false; }
    if (g.cwd != null && M.cwd !== g.cwd) return false;
    if (g.mode && !new RegExp(g.mode[1]).test(M.mode(g.mode[0]) || '')) return false;
    if (g.exists && !M.get(TERM.norm(g.exists, TERM.HOME))) return false;
    if (g.gone && M.get(TERM.norm(g.gone, TERM.HOME))) return false;
    return true;
  }
  function drawChecks() {
    mount(checksHost, h('ul', { class: 'checks' }, goals.map(g => h('li', { class: g.met ? 'ok' : null }, h('i', { text: g.met ? '✓' : '' }), h('span', { text: g.label })))));
  }
  function print(cls, text) { if (text) screen.appendChild(h('pre', { class: cls }, String(text).split('\n').map(l => h('span', { text: l || ' ' })))); }
  function enter(cmd) {
    if (my !== RUN) return;
    print('tm-cmd', M.prompt() + ' ' + cmd);
    const res = M.run(cmd);
    if (res.clear) mount(screen);
    print('tm-out', res.out); print('tm-err', res.err);
    ps.textContent = M.prompt();
    screen.scrollTop = screen.scrollHeight;
    let moved = false;
    for (const g of goals) {
      if (g.after != null && !goals[g.after].met) continue;
      const now = !sticky(g) ? holds(g) : (g.met || holds(g, cmd, res));
      if (now && !g.met) moved = true;
      g.met = now;
    }
    drawChecks();
    log('term', [s.title, cmd, !!res.err]);
    if (finished) return;
    if (goals.every(g => g.met)) return finish();
    if (!cmd.trim()) return;
    idle = moved ? 0 : idle + 1;
    if (idle >= 2 && s.hint && !hintHost.querySelector('.hint')) hintHost.prepend(h('p', { class: 'hint small' }, h('b', { text: 'Hint. ' }), gloss(s.hint)));
    if (idle >= 4 && s.answer && !hintHost.querySelector('.show')) {
      hintHost.appendChild(h('button', { class: 'link show', type: 'button', text: 'Show me the command', onclick: e => {
        showed = true; e.target.remove();
        hintHost.appendChild(h('div', { class: 'stack-s' }, h('pre', { class: 'code wrap', text: [].concat(s.answer).join('\n') }),
          h('p', { class: 'small muted', text: 'Type it yourself and press Enter. Typing it is how your hands learn it.' })));
        inp.focus({ preventScroll: true });
      } }));
    }
  }
  function finish() {
    finished = true;
    const clean = !showed;
    rate(s.c, clean ? 3 : 1);
    SESS.done++; if (clean) SESS.first++; else SESS.miss[s.c] = (SESS.miss[s.c] || 0) + 1;
    mount(out, h('div', { class: 'verdict ok' }, h('p', {}, h('b', { text: 'Done. ' }), gloss(s.why || '')),
      h('p', { class: 'small muted', style: 'margin-top:8px', text: 'The terminal still works. Try more commands, or press Enter on an empty line to go on.' })));
    waitNext(advance);
  }
  /* Tab finishes a file or folder name, like a real terminal */
  function complete() {
    const v = inp.value, m = /(\S*)$/.exec(v), word = m[1];
    const slash = word.lastIndexOf('/');
    const dirPart = slash >= 0 ? word.slice(0, slash + 1) : '', base = slash >= 0 ? word.slice(slash + 1) : word;
    const d = M.get(TERM.norm(dirPart || '.', M.cwd));
    if (!d || d.t !== 'd') return;
    const hits = Object.keys(d.kids).filter(k => k.startsWith(base) && (base.startsWith('.') || !k.startsWith('.')));
    if (hits.length === 1) inp.value = v.slice(0, v.length - word.length) + dirPart + hits[0] + (d.kids[hits[0]].t === 'd' ? '/' : ' ');
    else if (hits.length > 1) { print('tm-out', hits.join('  ')); screen.scrollTop = screen.scrollHeight; }
  }
  inp.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const cmd = inp.value; inp.value = ''; hi = null;
      if (!cmd.trim() && finished && nextFn) { nextFn(); return; }
      enter(cmd);
    } else if (e.key === 'Tab') { e.preventDefault(); complete(); }
    else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      if (!M.history.length) return;
      hi = hi == null ? M.history.length : hi;
      hi = Math.max(0, Math.min(M.history.length, hi + (e.key === 'ArrowUp' ? -1 : 1)));
      inp.value = M.history[hi] || '';
    } else if (e.key === 'l' && e.ctrlKey) { e.preventDefault(); mount(screen); }
  });
  if (s.motd) print('tm-out', s.motd);
  for (const g of goals) g.met = false;
  drawChecks();
  mount(app, h('div', { class: 'stack' },
    head('Terminal', CONCEPTS[s.c] || s.c, s.title, HOWTO.term, h('p', { class: 'prompt' }, gloss(s.task))),
    box, checksHost, hintHost, out));
  termStep.api = { type: c => { inp.value = ''; enter(c); }, M };
  setTimeout(() => { if (my === RUN && matchMedia('(pointer: fine)').matches) inp.focus({ preventScroll: true }); }, 0);
}

/* ---------------------------------------------------------------- lab */
/* Hands on: the learner does something in a real AI assistant and brings the
   result back. The app does not call an AI. The checks are simple and honest:
   they confirm something was pasted and has the right shape, nothing more. */
function labStep(app, s) {
  const my = RUN;
  const vals = {}; (s.fields || []).forEach(f => { vals[f.key] = ''; });
  const boxes = s.pastes || [{ label: 'Paste the AI\'s reply here' }];
  const pasted = boxes.map(() => '');
  const wc = t => (t.trim().match(/\S+/g) || []).length;
  const promptPre = h('pre', { class: 'code wrap' });
  const checksHost = h('div', { class: 'stack-s' }), reflectHost = h('div', { class: 'stack-s' }), out = h('div');
  let shown = false, finished = false;
  const built = () => s.prompts ? '' : !s.fields ? s.prompt : s.prompt.replace(/\{(\w+)\}/g, (_, k) => vals[k].trim() || '(' + s.fields.find(f => f.key === k).label.toLowerCase() + ')');
  const copyLabel = s.copyLabel || (s.pastes && !s.pastes.length ? 'Copy brief' : 'Copy prompt');
  const copy = h('button', { class: 'btn ghost', type: 'button', text: copyLabel, onclick: () => {
    navigator.clipboard.writeText(built()).then(() => { copy.textContent = 'Copied'; setTimeout(() => { copy.textContent = copyLabel; }, 1500); }, () => { copy.textContent = 'Select it and copy by hand'; });
  } });
  function results() {
    const list = [];
    if (s.fields) list.push([s.pastes && !s.pastes.length ? 'You wrote all three parts' : 'You filled in every answer', s.fields.every(f => wc(vals[f.key]) >= (f.min || 2))]);
    for (const c of s.checks || []) {
      const t = pasted[c.paste || 0], n = wc(t);
      let ok = n > 0;
      if (c.min) ok = ok && n >= c.min;
      if (c.max) ok = ok && n <= c.max;
      if (c.lines) ok = ok && t.split('\n').filter(l => l.trim()).length >= c.lines;
      if (c.has) ok = ok && new RegExp(c.has, 'i').test(t);
      list.push([c.label, ok]);
    }
    return list;
  }
  function finish(right, why) {
    if (finished) return; finished = true;
    S.laterLabs = S.laterLabs.filter(x => !(x[0] === s.level && x[1] === s.idx));
    rate(s.c, right ? 3 : 2);
    SESS.done++; if (right) SESS.first++; else SESS.miss[s.c] = (SESS.miss[s.c] || 0) + 1;
    log('lab', [s.title, right]);
    mount(out, h('div', { class: 'verdict' + (right ? ' ok' : '') }, h('p', {}, why)));
    if (right) autoNext(advance, 3200); else waitNext(advance);
  }
  function reflect() {
    const r = s.reflect;
    if (!r) { finish(true, 'Done.'); return; }
    const btns = r.choices.map((c, i) => h('button', { class: 'choice', type: 'button', onclick: () => {
      btns.forEach(b => { b.disabled = true; });
      const honest = r.answer < 0, right = honest || i === r.answer;
      btns[honest ? i : r.answer].classList.add('right');
      if (!right) btns[i].classList.add('wrong');
      keyHandler = null;
      finish(right, [h('b', { text: honest ? 'Noted. ' : right ? 'Correct. ' : 'Not this one. ' }), gloss(r.why)]);
    } }, h('span', { class: 'key', text: String(i + 1) }), h('pre', { text: c })));
    keyHandler = e => { const n = Number(e.key); if (n >= 1 && n <= btns.length && !e.metaKey && !e.ctrlKey && !btns[0].disabled) btns[n - 1].click(); };
    mount(reflectHost, h('h3', { text: r.q }), h('div', { class: 'choices plain' }, btns));
  }
  function update() {
    promptPre.textContent = built();
    const list = results(), left = list.filter(c => !c[1]).length;
    mount(checksHost, h('ul', { class: 'checks' }, list.map(([t, ok]) => h('li', { class: ok ? 'ok' : null }, h('i', { text: ok ? '✓' : '' }), h('span', { text: t })))));
    if (!left && !shown) { shown = true; reflect(); }
  }
  const skip = h('button', { class: 'link', type: 'button', text: s.skip || 'I cannot use an AI right now. Skip this one.', onclick: () => {
    if (finished) return; finished = true;
    SESS.done++; SESS.miss[s.c] = (SESS.miss[s.c] || 0) + 1; log('lab-skip', s.title);
    if (s.level != null && !S.laterLabs.some(x => x[0] === s.level && x[1] === s.idx)) S.laterLabs.push([s.level, s.idx]);
    save(); advance();
  } });
  mount(app, h('div', { class: 'stack' },
    head('Hands on', CONCEPTS[s.c] || s.c, s.title, s.how || (s.pastes && !s.pastes.length ? null : HOWTO.lab), h('p', { class: 'prompt' }, gloss(s.task))),
    s.links ? h('div', { class: 'row' }, s.links.map(([label, url]) => h('a', { class: 'btn ghost', style: 'text-decoration:none', href: url, target: '_blank', rel: 'noopener noreferrer', text: label }))) : null,
    s.fields ? h('div', { class: 'stack-s' }, s.fields.map(f => field(f.label, '', v => { vals[f.key] = v; update(); }, { hint: f.hint, area: f.area, rows: 3 }))) : null,
    s.prompts ? s.prompts.map(([label, text]) => { const b = h('button', { class: 'btn ghost', type: 'button', text: copyLabel, onclick: () => { navigator.clipboard.writeText(text).then(() => { b.textContent = 'Copied'; setTimeout(() => { b.textContent = copyLabel; }, 1500); }, () => { b.textContent = 'Select it and copy by hand'; }); } }); return h('div', { class: 'stack-s' }, h('span', { class: 'tag', text: label }), h('pre', { class: 'code wrap', text }), h('div', { class: 'row' }, b)); })
      : s.prompt == null && !s.fields ? null
      : h('div', { class: 'stack-s' }, h('span', { class: 'tag', text: s.promptLabel || (s.pastes && !s.pastes.length ? 'Your brief' : 'The prompt to send') }), promptPre, h('div', { class: 'row' }, copy)),
    boxes.map((b, i) => field(b.label, '', v => { pasted[i] = v; update(); }, { area: true, rows: 4 })),
    checksHost, reflectHost, out, s.pastes && !s.pastes.length ? null : skip));
  update();
  labStep.api = { fill: (fieldVals, pastes) => {   /* for the test bot */
    const inputs = [...app.querySelectorAll('.inp')];
    const all = (s.fields || []).map(f => fieldVals[f.key]).concat(pastes);
    inputs.forEach((el, i) => { el.value = all[i] || ''; el.dispatchEvent(new Event('input')); });
  } };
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
  const kind = s.testout ? 'Level test' : s.ai ? 'Build with AI' : s.t === 'fix' ? 'Fix' : s.t === 'project' ? 'Project' : 'Write';
  const aiBox = !s.aiPrompt ? null : (() => {
    const copy = h('button', { class: 'btn ghost', type: 'button', text: 'Copy prompt', onclick: () => { navigator.clipboard.writeText(s.aiPrompt).then(() => { copy.textContent = 'Copied'; }, () => { copy.textContent = 'Select it and copy by hand'; }); } });
    return h('div', { class: 'stack-s' }, h('span', { class: 'tag', text: 'The prompt to send' }), h('pre', { class: 'code wrap', text: s.aiPrompt }), h('div', { class: 'row' }, copy));
  })();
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
    const code = s.ai ? ed.get().replace(/^\s*```[a-z]*\s*\n?/i, '').replace(/\n?```\s*$/, '') : ed.get();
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
    head(kind, CONCEPTS[s.c] || s.c, s.title, s.testout ? null : s.ai ? HOWTO.ai : s.runFirst ? HOWTO.fix : HOWTO[s.t], h('p', { class: 'prompt' }, gloss(s.prompt))),
    aiBox,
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
  const here = levelOf(SESS.level);
  const L = here && here.side ? here : currentLevel();
  const rows = [
    ['Steps finished', String(SESS.done)],
    ['Right on the first try', SESS.first + ' of ' + SESS.done],
    ['Skills practiced', now + (now !== SESS.before ? '  (was ' + SESS.before + ')' : '')],
  ];
  if (worst) rows.push(['Needs work', CONCEPTS[worst[0]] || worst[0]]);
  if (isFinite(nextDue)) rows.push(['Next review', inDays <= 0 ? 'later today' : inDays === 1 ? 'tomorrow' : 'in ' + inDays + ' days']);
  const more = L && (S.pos[L.n] || 0) < L.steps.length;
  mount(app, h('div', { class: 'stack' },
    h('div', { class: 'ai' }, h('div', { class: 'kicker' }, h('b', { text: 'Day ' + Math.max(1, dayCount()) })), h('h1', { text: 'Session complete' }),
      SESS.finishedSide ? h('p', { class: 'lead', text: 'Short course finished: ' + SESS.finishedSide + '.' }) : null,
      opened ? h('p', { class: 'lead', text: built(opened) ? 'Level ' + opened.n + ' is open: ' + opened.title + '.' : 'Level ' + (opened.n - 1) + ' is done. Level ' + opened.n + ', ' + opened.title + ', is being written.' }) : null),
    h('section', { class: 'card' }, rows.map(([a, b]) => h('div', { class: 'stat' }, h('span', { class: 'muted', text: a }), h('b', { text: b })))),
    (() => { const c = readyBadges().find(x => x.milestone === SESS.level); return c ? badgeNudge(c, true) : null; })(),
    worst ? h('p', { class: 'muted', text: 'You missed ' + (CONCEPTS[worst[0]] || worst[0]) + ' ' + worst[1] + (worst[1] === 1 ? ' time' : ' times') + ' today. The app will bring it back until it is easy.' }) : null,
    h('div', { class: 'row replies' },
      h('button', { class: 'btn ghost', type: 'button', onclick: () => go('home'), text: 'Done for today' }),
      more ? h('button', { class: 'btn', type: 'button', onclick: () => startSession(L), text: 'Keep going' }) : null)));
}

/* ---------------------------------------------------------------- map */
function map(app) {
  const cur = currentLevel();
  let armed = false;
  const reset = h('button', { class: 'link', type: 'button', text: 'Reset my progress', onclick: () => {
    if (!armed) { armed = true; reset.textContent = 'Tap again to erase everything'; return; }
    setS(blank()); save(); go('home');
  } });
  mount(app, h('div', { class: 'stack' },
    h('div', { class: 'ai' }, h('div', { class: 'kicker' }, h('b', { text: 'Map' })), h('h1', { text: 'The road' }), h('p', { class: 'lead', text: AT().mapLead })),
    h('div', { class: 'stack-s' }, MAIN().map(L => {
      const done = !!S.done[L.n], isCur = cur && cur.n === L.n, open = isOpen(L) && built(L);
      const state = done ? 'Done' : isCur ? 'You are here' : !built(L) ? 'Being written' : 'Locked';
      return h('section', { class: 'card stack-s' + (done || isCur ? '' : ' locked') },
        h('div', { class: 'row end' }, h('span', { class: 'tag', text: 'Level ' + L.n }), h('span', { class: 'tag' + (done || isCur ? ' on' : ''), text: state })),
        h('h3', { text: L.title }),
        h('p', { class: 'small', text: L.goal }),
        h('p', { class: 'small muted', text: lessonLine(L) + '  ' + outcome(L) }),
        isCur ? h('div', {}, h('button', { class: 'btn', type: 'button', onclick: () => startSession(), text: (S.pos[L.n] || 0) ? 'Continue' : 'Begin' })) : null,
        done && open ? null : null);
    })),
    wordsList(),
    LEVELS.some(L => L.side) ? h('div', {}, h('h2', { text: 'Short courses' }), h('p', { class: 'lead', text: 'Optional, and open at any time. Each one covers a single tool.' })) : null,
    h('div', { class: 'stack-s' }, LEVELS.filter(L => L.side).map(L => {
      const done = !!S.done[L.n], at = S.pos[L.n] || 0;
      return h('section', { class: 'card stack-s' },
        h('div', { class: 'row end' }, h('span', { class: 'tag', text: 'Short course' }), h('span', { class: 'tag' + (done ? ' on' : ''), text: done ? 'Done' : at ? 'In progress' : L.steps.length + ' steps' })),
        h('h3', { text: L.title }), h('p', { class: 'small', text: L.goal }),
        h('p', { class: 'small muted', text: lessonLine(L) + '  ' + outcome(L) }),
        done ? null : h('div', {}, h('button', { class: 'btn' + (at ? '' : ' ghost'), type: 'button', onclick: () => startSession(L), text: at ? 'Continue' : 'Start' })));
    })),
    h('p', { class: 'small muted', text: 'Reset only clears your ' + AT().name + ' progress.' }),
    reset));
}

/* ---------------------------------------------------------- portfolio */
function portfolio(app) {
  const items = S.portfolio.slice().sort((a, b) => a.level - b.level);
  const file = p => p.title.toLowerCase().replace(/[^a-z0-9]+/g, '_') + '.py';
  mount(app, h('div', { class: 'stack' },
    h('div', { class: 'ai' }, h('div', { class: 'kicker' }, h('b', { text: AT().portfolioKicker })), h('h1', { text: AT().portfolioTitle }), h('p', { class: 'lead', text: AT().portfolioLead })),
    AREA === 'ai' ? studioCards() : null,
    certCards(),
    h('div', {}, h('h2', { text: AREA === 'ai' ? 'Course projects' : 'Your projects' }), h('p', { class: 'lead', text: AT().projectsLead })),
    items.length ? items.map(p => {
      const copy = h('button', { class: 'btn ghost', type: 'button', text: 'Copy', onclick: () => { navigator.clipboard.writeText(p.code).then(() => { copy.textContent = 'Copied'; }, () => { copy.textContent = 'Could not copy'; }); } });
      return h('section', { class: 'card stack-s' },
        h('div', { class: 'row end' }, h('span', { class: 'tag', text: 'Level ' + p.level }), h('span', { class: 'tag', text: new Date(p.at).toLocaleDateString() })),
        h('h3', { text: p.title }), codeBlock(p.code),
        h('div', { class: 'row' },
          h('a', { class: 'btn ghost', style: 'text-decoration:none', download: file(p), href: URL.createObjectURL(new Blob([p.code + '\n'], { type: 'text/x-python' })), text: 'Download ' + file(p) }), copy));
    }) : h('section', { class: 'card locked' }, h('p', { class: 'muted', text: AT().projectsEmpty }))));
}

window.CL = { get S() { return S; }, get ROOT() { return ROOT; }, get AREA() { return AREA; }, setArea, pickArea, get SESS() { return SESS; }, go, startSession, get LEVELS() { return LEVELS; },
  fresh: () => { ROOT = blank(); ROOT.cy = blank(); setArea('ai'); SESS = null; }, due: () => dueReviewable(), PY, codeStep, save, levelOf };
setArea(ROOT.area || 'ai');
/* design review: &area=cyber shows a demo screen from the Cybersecurity area (never saved) */
if (DEMO && new URLSearchParams(location.search).get('area')) setArea(new URLSearchParams(location.search).get('area'));
if (DEMO && AREA === 'cyber') {
  const upTo = n => { const d = {}; for (let k = 1; k < n; k++) d[k] = true; return d; };
  setS(Object.assign(blank(), { pos: DEMO === 'code' ? { 9: 2 } : DEMO === 'lab' ? { 8: 2 } : {}, done: upTo(DEMO === 'code' ? 9 : DEMO === 'lab' ? 8 : DEMO === 'term' ? 2 : 4), days: [dayKey()] }));
} else if (DEMO) {
  setS(Object.assign(blank(), { pos: DEMO === 'code' ? { 8: 2 } : DEMO === 'lab' ? { 4: 1 } : { 3: 7 }, done: DEMO === 'code' ? { 1: true, 2: true, 3: true, 4: true, 5: true, 6: true, 7: true } : DEMO === 'lab' ? { 1: true, 2: true, 3: true } : { 1: true, 2: true }, days: [dayKey()] }));
  S.cards = { genai: FSRS.rate(null, 3), limits: FSRS.rate(null, 3), fourd: FSRS.rate(null, 3) };
  if (DEMO.indexOf('watch') === 0) { S.pos = {}; S.done = {}; S.cards = {}; }
  if (DEMO === 'intro') { setS(blank()); VIEW = 'intro'; }
  if (DEMO === 'areas') { ROOT.area = undefined; VIEW = 'areas'; }
}
/* first visit: pick an area first. The AI area then opens with its intro video (his rule, 2026-11-29). */
if (!DEMO && !new URLSearchParams(location.search).has('sim')) {
  if (!ROOT.area && rootIsNew()) VIEW = 'areas';
  else if (AREA === 'ai' && !ROOT.intro && isNew()) VIEW = 'intro';
}
if (DEMO === 'sync') VIEW = 'sync';
render();
if (typeof SYNC !== 'undefined') SYNC.boot((kind, r) => {
  if (kind === 'pulled' && VIEW !== 'session' && VIEW !== 'end' && VIEW !== 'studio') { if ((VIEW === 'intro' || (VIEW === 'areas' && ROOT.area)) && !isNew()) go('home'); else render(); }
});
if (DEMO && DEMO.indexOf('studio-') === 0) {
  const b = { what: 'We fix cracked phone screens in under an hour', who: 'Students and busy parents', feel: 'fast, friendly, honest', name: 'Glassback', tagline: 'Your screen, fixed in an hour', color: '#0a6cff', color2: '#101820' };
  S.studio = { brand: b, video: { link: '', scenes: [
    'Ever dropped your phone and watched the screen shatter right before a big day at school or at work?',
    'A cracked screen usually means days without your phone, a long wait at a busy store, and a price nobody tells you up front.',
    'Glassback fixes cracked screens in under one hour, with one clear price that you see before we start any work at all.',
    'Book a time online. Bring your phone in. Have a coffee nearby. Pick it up fixed, tested and cleaned, with a ninety day promise.',
    'Go to our site today, book your one hour repair, and get your phone back before lunch. Glassback has your back.'] } };
  if (DEMO === 'studio-list') go('portfolio'); else openStudio(DEMO.slice(7));
} else if (DEMO === 'side') {
  /* a short course, opened at step &at=N, for design review */
  /* now the level "An agent on the job", on the main road */
  const L = LEVELS.find(v => v.docs);
  for (const x of MAIN()) if (x.n < L.n) S.done[x.n] = true;
  S.pos[L.n] = Number(new URLSearchParams(location.search).get('at')) || 0;
  startSession();
} else if (DEMO === 'term') {
  const found = LEVELS.map(L => L.steps.map((s, i) => [L, s, i])).flat().find(x => x[1].t === 'term');
  if (found) { SESS = { q: [Object.assign({}, found[1], { level: found[0].n, idx: found[2] })], i: 0, first: 0, done: 0, miss: {}, before: 0, opened: null, level: found[0].n }; VIEW = 'session'; render(); }
} else if (DEMO === 'map') {
  go('map');
} else if (DEMO === 'certs') {
  for (let n = 1; n <= 7; n++) S.done[n] = true;
  go('portfolio');
  const sec = [...document.querySelectorAll('h2')].find(x => x.textContent === 'Official badges and certificates');
  if (sec) { const top = sec.getBoundingClientRect().top + window.scrollY - 90; document.documentElement.style.scrollBehavior = 'auto'; window.scrollTo(0, top); }
} else if (DEMO && DEMO.indexOf('see-') === 0) {
  /* a teaching visual on its own, for design review */
  const found = LEVELS.map(L => L.steps.map((s, i) => [L, s, i])).flat().find(x => x[1].t === 'see' && x[1].viz === DEMO.slice(4));
  if (found) { SESS = { q: [Object.assign({}, found[1], { level: found[0].n, idx: found[2] })], i: 0, first: 0, done: 0, miss: {}, before: 0, opened: null, level: found[0].n }; VIEW = 'session'; render(); }
  /* &taps=N plays the visual forward N taps, so a still picture shows it mid-way */
  let taps = Number(new URLSearchParams(location.search).get('taps')) || 0, k = 0;
  const timer = setInterval(() => {
    if (k >= taps) { clearInterval(timer); return; }
    const go = document.querySelectorAll('.viz [data-go]');
    if (go.length) go[Math.min(k, go.length - 1)].click();
    k++;
  }, 750);
} else if (DEMO && DEMO !== 'home' && DEMO !== 'intro' && DEMO !== 'sync' && DEMO !== 'areas') {
  startSession();
  if (DEMO === 'wrong') document.querySelector('.choice:not([data-right])').click();
  if (DEMO === 'watchfs') { watchStep.api.fs(true); setTimeout(() => { document.querySelector('.theater').classList.add('fs'); WATCH.onTime(63); }, 1500); }
  if (DEMO === 'watchq') setTimeout(() => WATCH.onTime(63), 1500);
  if (DEMO === 'code' && codeStep.api) codeStep.api.ed.set('full_name = "John Smith"\nage = 20\n');
}
