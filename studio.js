/* CODE LAB: the portfolio studio.
   Four things the learner makes for a company of their own, in this order:
   a brand and company name, a website, a mini game, an explainer video.
   Each one teaches the same loop the course teaches: write a clear brief,
   hand it to an AI, check what comes back against a list, make it your own.
   Nothing here calls an AI. The learner copies the prompt into any assistant
   and brings the result back, so it works with no account and no key. */
'use strict';

let STUDIO = 'brand';
const STUDIOS = [
  { key: 'brand', title: 'Brand and company name', line: 'Name your company and give it a voice and two colours.' },
  { key: 'site', title: 'Website', line: 'A one-page site for your company. No code needed.' },
  { key: 'game', title: 'Mini game', line: 'A small game with your brand on it. Set it up, or have an AI make one.' },
  { key: 'video', title: 'Explainer video', line: 'A 60 second explainer: you write it, the app plays it and saves it as a video file.' },
];
const SCENES = [
  ['Hook', 'One line that makes someone stop. A question or a surprising fact.'],
  ['Problem', 'What is annoying or hard for your customer today?'],
  ['Solution', 'What your company does about it, in plain words.'],
  ['How it works', 'Two or three simple steps.'],
  ['Call to action', 'The one thing you want them to do next.'],
];

const studio = () => (S.studio || (S.studio = {}));
function brandOf() {
  return Object.assign({ what: '', who: '', feel: '', name: '', tagline: '', color: '#00a8a2', color2: '#0c0c0b' }, studio().brand);
}
const words = t => (t.trim().match(/\S+/g) || []).length;
const slug = t => (t || 'company').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'company';
/* black or white text, whichever reads better on a colour */
function inkOn(hex) {
  const n = parseInt(hex.slice(1), 16), c = [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); });
  return .2126 * c[0] + .7152 * c[1] + .0722 * c[2] > .4 ? '#0c0c0b' : '#ffffff';
}
const esc = t => String(t).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
let saveTimer = null;
function saveSoon() { clearTimeout(saveTimer); saveTimer = setTimeout(save, 400); }

/* ------------------------------------------------------------ prompts */
function promptFor(key, b) {
  const ctx = 'CONTEXT\nThe company: ' + (b.what || '(what it does)') + '\nWho it is for: ' + (b.who || '(who it is for)') + '\nHow it should feel: ' + (b.feel || '(three words)');
  const named = 'CONTEXT\nCompany: ' + b.name + '\nTagline: ' + b.tagline + '\nWhat it does: ' + b.what + '\nWho it is for: ' + b.who + '\nHow it should feel: ' + b.feel;
  if (key === 'brand') return 'ROLE\nYou are a brand strategist.\n\n' + ctx + '\n\nTASK\nSuggest 8 company names, each with a tagline of 8 words or fewer. Then suggest 2 brand colours as hex codes, with one line on why they fit.\n\nRULES\n- Names are 1 or 2 words, easy to say and easy to spell.\n- Do not use the name of a real, well-known company.\n\nFORMAT\nA numbered list: name, then tagline. Colours at the end.';
  if (key === 'site') return 'Write a complete one-page website in a single HTML file.\n\n' + named + '\n\nRULES\n- One file. CSS goes inside a <style> tag. No outside files, images or libraries.\n- Main colour ' + b.color + ', second colour ' + b.color2 + '.\n- Include: a headline, what we do, three benefits, and a contact button.\n- It must look right on a phone.\n- The page title contains the company name.\n- Do not invent facts, prices or contact details. Put [square brackets] where I need to fill something in.\n\nFORMAT\nOnly the HTML. No explanation.';
  if (key === 'game') return 'Write a small browser game in a single HTML file.\n\n' + named + '\n\nTASK\nMake a simple game themed around this company.\n\nRULES\n- One file. JavaScript goes inside a <script> tag. No outside files or libraries.\n- Played with clicks or taps, so it works on a phone.\n- It shows a score.\n- It has a button to start again.\n- It uses the colours ' + b.color + ' and ' + b.color2 + ' and shows the company name.\n\nFORMAT\nOnly the HTML. No explanation.';
  return 'Write the script for a 60 second explainer video.\n\n' + named + '\n\nRULES\n- Five scenes, in this order: Hook, Problem, Solution, How it works, Call to action.\n- About 150 words in total.\n- Short sentences that sound natural when spoken. No jargon.\n- Say the company name at least once.\n\nFORMAT\nFive labelled paragraphs, one per scene.';
}

/* ----------------------------------------------------------- starters */
function starterSite(b, f) {
  f = f || {};
  const ink = inkOn(b.color);
  const about = (f.about || '').trim() || 'Write two sentences here about what ' + b.name + ' does.';
  const who = (f.who || '').trim() || 'Write who it is for, and why they will like it.';
  const parts = (about.match(/[^.!?]+[.!?]*/g) || [about]).map(t => t.trim()).filter(Boolean);
  const p1 = parts.length > 1 ? parts.slice(0, Math.ceil(parts.length / 2)).join(' ') : about;
  const p2 = parts.length > 1 ? parts.slice(Math.ceil(parts.length / 2)).join(' ') : '';
  const cta = (f.cta || '').trim() || 'Contact us';
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(b.name)}</title>
<style>
  body { margin: 0; font-family: system-ui, sans-serif; color: #111; line-height: 1.5; }
  header { background: ${b.color}; color: ${ink}; padding: 64px 24px; }
  h1 { margin: 0 0 8px; font-size: 40px; }
  main { max-width: 640px; margin: 0 auto; padding: 32px 24px; }
  .button { display: inline-block; background: ${b.color2}; color: ${inkOn(b.color2)}; padding: 12px 20px; border-radius: 8px; text-decoration: none; }
</style>
</head>
<body>
<header>
  <h1>${esc(b.name)}</h1>
  <p>${esc(b.tagline)}</p>
</header>
<main>
  <h2>What we do</h2>
  <p>${esc(p1)}</p>${p2 ? '\n  <p>' + esc(p2) + '</p>' : ''}
  <h2>Who it is for</h2>
  <p>${esc(who)}</p>
  <a class="button" href="mailto:hello@example.com">${esc(cta)}</a>
</main>
</body>
</html>
`;
}
function starterGame(b, f) {
  f = f || {};
  const ink = inkOn(b.color2);
  const title = (f.title || '').trim() || b.name + ': tap the dot';
  const how = (f.how || '').trim() || 'Tap the dot.';
  const secs = Math.min(90, Math.max(5, parseInt(f.secs, 10) || 20));
  const size = Math.min(90, Math.max(20, parseInt(f.size, 10) || 44));
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<style>
  body { margin: 0; font-family: system-ui, sans-serif; background: ${b.color2}; color: ${ink}; text-align: center; }
  #field { position: relative; height: 260px; margin: 12px; border: 2px solid ${b.color}; border-radius: 12px; overflow: hidden; }
  #dot { position: absolute; width: ${size}px; height: ${size}px; border-radius: 50%; background: ${b.color}; border: 0; }
  button.again { font-size: 16px; padding: 8px 16px; }
</style>
</head>
<body>
<h1>${esc(title)}</h1>
<p>${esc(how)} By ${esc(b.name)}.</p>
<p>Score: <b id="score">0</b> · Time: <b id="time">${secs}</b></p>
<div id="field"><button id="dot" aria-label="dot"></button></div>
<button class="again" id="again">Start again</button>
<script>
  let score = 0, time = ${secs}, timer = null;
  const dot = document.getElementById('dot'), field = document.getElementById('field');
  function move() {
    dot.style.left = Math.random() * (field.clientWidth - ${size}) + 'px';
    dot.style.top = Math.random() * (field.clientHeight - ${size}) + 'px';
  }
  function start() {
    score = 0; time = ${secs};
    document.getElementById('score').textContent = score;
    document.getElementById('time').textContent = time;
    clearInterval(timer);
    timer = setInterval(function () {
      time = time - 1;
      document.getElementById('time').textContent = time;
      if (time <= 0) clearInterval(timer);
    }, 1000);
    move();
  }
  dot.addEventListener('click', function () {
    if (time <= 0) return;
    score = score + 1;
    document.getElementById('score').textContent = score;
    move();
  });
  document.getElementById('again').addEventListener('click', start);
  start();
</script>
</body>
</html>
`;
}

/* -------------------------------------------------------------- checks */
function checksFor(key, b) {
  const st = studio();
  if (key === 'brand') return [
    ['You said what the company does', b.what.trim().length >= 8],
    ['You said who it is for', b.who.trim().length >= 4],
    ['Three words for the feel', words(b.feel) >= 3],
    ['A company name, 2 to 24 characters', b.name.trim().length >= 2 && b.name.trim().length <= 24],
    ['A tagline of 8 words or fewer', words(b.tagline) >= 2 && words(b.tagline) <= 8],
    ['Two different colours', b.color.toLowerCase() !== b.color2.toLowerCase()],
  ];
  if (key === 'site' || key === 'game') {
    const html = (st[key] || {}).html || '';
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const low = html.toLowerCase(), name = b.name.trim().toLowerCase();
    const changed = html.replace(/\s+/g, '') !== (key === 'site' ? starterSite(b, {}) : starterGame(b, {})).replace(/\s+/g, '');
    if (key === 'site') return [
      ['The page title has your company name', !!name && (doc.title || '').toLowerCase().includes(name)],
      ['A main headline (an h1)', !!(doc.querySelector('h1') && doc.querySelector('h1').textContent.trim())],
      ['At least two paragraphs of real text', [...doc.querySelectorAll('p')].filter(p => words(p.textContent) >= 4).length >= 2],
      ['A link or a button', !!doc.querySelector('a[href], button')],
      ['Your main colour ' + b.color + ' is used', low.includes(b.color.toLowerCase())],
      ['The placeholder text has been replaced', changed && !/write (two sentences|who it is for)/i.test(html)],
    ];
    return [
      ['It has game code', [...doc.querySelectorAll('script')].some(s => s.textContent.trim().length > 20)],
      ['It keeps a score', /score/i.test(html)],
      ['It reacts to a click, tap or key', /addEventListener\s*\(\s*['"](click|pointerdown|touchstart|keydown|keyup|mousedown)|on(click|pointerdown|touchstart|keydown)\s*=/.test(html)],
      ['There is a way to start again', [...doc.querySelectorAll('button, a')].some(el => /again|restart|start|play|reset/i.test(el.textContent))],
      ['It shows your company name', !!name && (doc.body ? doc.body.textContent : '').toLowerCase().includes(name)],
      ['You made it yours: your own settings, or a version an AI made', changed],
    ];
  }
  const v = Object.assign({ scenes: ['', '', '', '', ''] }, st.video);
  const total = v.scenes.reduce((n, t) => n + words(t), 0);
  return [
    ['All five scenes have at least 8 words', v.scenes.every(t => words(t) >= 8)],
    ['Between 110 and 180 words in total (you have ' + total + ')', total >= 110 && total <= 180],
    ['The company name is said at least once', !!b.name.trim() && v.scenes.join(' ').toLowerCase().includes(b.name.trim().toLowerCase())],
  ];
}
const isDone = key => { const b = brandOf(); return (key === 'brand' || isDone('brand')) && checksFor(key, b).every(c => c[1]); };

/* ------------------------------------------------------------ ui bits */
function field(label, value, oninput, opts = {}) {
  const el = h(opts.area ? 'textarea' : 'input', { class: 'inp', type: opts.type || (opts.area ? null : 'text'), placeholder: opts.hint || null, rows: opts.area ? String(opts.rows || 3) : null, maxlength: opts.max ? String(opts.max) : null, spellcheck: opts.code ? 'false' : null });
  el.value = value || '';
  el.addEventListener('input', () => oninput(el.value));
  return h('label', { class: 'f' }, h('span', { class: 'tag', text: label }), el, opts.note ? h('span', { class: 'small muted', text: opts.note }) : null);
}
function checklist(host, key) {
  const list = checksFor(key, brandOf());
  const left = list.filter(c => !c[1]).length;
  mount(host, h('div', { class: 'tag' + (left ? '' : ' on'), text: left ? left + ' to go' : 'All checks pass. It is in your portfolio.' }),
    h('ul', { class: 'checks' }, list.map(([t, ok]) => h('li', { class: ok ? 'ok' : null }, h('i', { text: ok ? '✓' : '' }), h('span', { text: t })))));
  return !left;
}
function promptBox(key, getBrand) {
  const pre = h('pre', { class: 'code wrap' });
  const copy = h('button', { class: 'btn ghost', type: 'button', text: 'Copy prompt', onclick: () => {
    navigator.clipboard.writeText(pre.textContent).then(() => { copy.textContent = 'Copied'; setTimeout(() => { copy.textContent = 'Copy prompt'; }, 1500); }, () => { copy.textContent = 'Select it and copy by hand'; });
  } });
  const draw = () => { pre.textContent = promptFor(key, getBrand()); };
  draw();
  return { el: h('div', { class: 'stack-s' }, pre, h('div', { class: 'row' }, copy, h('span', { class: 'small muted', text: 'Paste it into any AI assistant.' }))), draw };
}
function download(name, text, type) {
  const a = h('a', { download: name, href: URL.createObjectURL(new Blob([text], { type })) });
  document.body.appendChild(a); a.click(); a.remove();
}
function part(n, title, how, ...kids) {
  return h('section', { class: 'part stack-s' }, h('div', {}, h('div', { class: 'kicker' }, h('b', { text: 'Step ' + n })), h('h3', { text: title }), how ? h('p', { class: 'how', text: how }) : null), kids);
}
function brandCard(b) {
  const card = h('div', { class: 'brandcard' }, h('div', { class: 'bn', text: b.name || 'Your company' }), h('div', { class: 'bt', text: b.tagline || 'Your tagline goes here' }),
    h('div', { class: 'sw' }, h('i', { style: 'background:' + b.color2 }), h('span', { text: b.color + '  ' + b.color2 })));
  card.style.background = b.color; card.style.color = inkOn(b.color);
  return card;
}

/* ------------------------------------------------- cards on Portfolio */
function studioCards() {
  const b = brandOf(), haveBrand = isDone('brand');
  return h('section', { class: 'stack-s' },
    h('div', {}, h('h2', { text: 'Your company' }), h('p', { class: 'lead', text: 'Four things you make and keep. Start with the brand. The other three are built on it.' })),
    STUDIOS.map((s, i) => {
      const done = isDone(s.key), started = !!studio()[s.key], locked = s.key !== 'brand' && !haveBrand;
      return h('section', { class: 'card stack-s' + (locked ? ' locked' : '') },
        h('div', { class: 'row end' }, h('span', { class: 'tag', text: (i + 1) + ' of 4' }), h('span', { class: 'tag' + (done ? ' on' : ''), text: done ? 'Done' : locked ? 'Do the brand first' : started ? 'In progress' : 'Not started' })),
        h('h3', { text: s.title }), h('p', { class: 'small', text: s.line }),
        s.key === 'brand' && done ? brandCard(b) : null,
        locked ? null : h('div', {}, h('button', { class: 'btn' + (done ? ' ghost' : ''), type: 'button', onclick: () => openStudio(s.key), text: done ? 'Open' : started ? 'Continue' : 'Start' })));
    }));
}
function openStudio(key) { STUDIO = key; VIEW = 'studio'; render(); }
function studioView(app) {
  const s = STUDIOS.find(x => x.key === STUDIO);
  const back = h('button', { class: 'link', type: 'button', onclick: () => go('portfolio'), text: 'Back to portfolio' });
  const body = h('div', { class: 'stack' });
  mount(app, h('div', { class: 'stack' }, back,
    h('div', { class: 'ai' }, h('div', { class: 'kicker' }, h('b', { text: 'Your company' }), '  ·  ' + (STUDIOS.indexOf(s) + 1) + ' of 4'), h('h1', { text: s.title })), body));
  ({ brand: brandStudio, site: webStudio, game: webStudio, video: videoStudio })[STUDIO](body);
}

/* -------------------------------------------------------------- brand */
function brandStudio(body) {
  const b = brandOf();
  const checks = h('div', { class: 'stack-s' }), cardHost = h('div');
  const pb = promptBox('brand', () => b);
  const update = () => { studio().brand = b; saveSoon(); pb.draw(); mount(cardHost, brandCard(b)); checklist(checks, 'brand'); };
  mount(body,
    part(1, 'Write the brief', 'An AI can only work with what you give it. Three short answers.',
      field('What does the company do?', b.what, v => { b.what = v; update(); }, { hint: 'We fix cracked phone screens in under an hour', max: 140 }),
      field('Who is it for?', b.who, v => { b.who = v; update(); }, { hint: 'Students and busy parents in my city', max: 100 }),
      field('How should it feel? Three words.', b.feel, v => { b.feel = v; update(); }, { hint: 'fast, friendly, honest', max: 60 })),
    part(2, 'Hand it to an AI', 'The app turned your brief into a full prompt. Look at its parts: role, context, task, rules, format. It is a handy shape for many requests.', pb.el),
    part(3, 'Choose, and make it yours', 'Pick the name you like, or write your own. Before you commit, search the name online to check no real company already uses it.',
      field('Company name', b.name, v => { b.name = v; update(); }, { max: 24 }),
      field('Tagline', b.tagline, v => { b.tagline = v; update(); }, { max: 80 }),
      h('div', { class: 'row' }, field('Main colour', b.color, v => { b.color = v; update(); }, { type: 'color' }), field('Second colour', b.color2, v => { b.color2 = v; update(); }, { type: 'color' })),
      cardHost),
    h('section', { class: 'part' }, checks));
  mount(cardHost, brandCard(b)); checklist(checks, 'brand');
}

/* ------------------------------------------------- website and game */
/* No code needed: the learner fills in a few plain fields, or has an AI make
   a new one and pastes it in. The code is there to look at, behind a link. */
function webStudio(body) {
  const key = STUDIO, b = brandOf(), isGame = key === 'game';
  const gen = f => (isGame ? starterGame(b, f) : starterSite(b, f));
  const st = studio();
  if (!st[key]) st[key] = { f: {}, custom: false, html: gen({}) };
  const d = st[key]; if (!d.f) d.f = {};
  const checks = h('div', { class: 'stack-s' });
  const frame = h('iframe', { class: 'preview', sandbox: 'allow-scripts', title: 'Preview' });
  const codeBox = h('textarea', { class: 'inp code-in', spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', wrap: 'off', rows: '14', 'aria-label': 'The code' });
  const pasteBox = h('textarea', { class: 'inp code-in', spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', wrap: 'off', rows: '5', placeholder: 'Paste what the AI wrote here', 'aria-label': 'Paste the AI result' });
  const source = h('p', { class: 'small muted' });
  const backBtn = h('button', { class: 'link', type: 'button', text: 'Go back to the built-in version', onclick: () => { d.custom = false; pasteBox.value = ''; rebuild(); } });
  let t = null;
  const show = () => {
    frame.srcdoc = d.html; codeBox.value = d.html;
    source.textContent = d.custom ? 'Showing the version an AI made for you.' : 'Showing the built-in version, made from your answers.';
    backBtn.hidden = !d.custom;
    checklist(checks, key);
  };
  const later = () => { saveSoon(); clearTimeout(t); t = setTimeout(show, 350); };
  const rebuild = () => { if (!d.custom) d.html = gen(d.f); later(); };
  pasteBox.addEventListener('input', () => {
    const v = pasteBox.value.replace(/^\s*```[a-z]*\s*\n?/i, '').replace(/\n?```\s*$/, '');
    if (v.indexOf('<') >= 0 && v.trim().length > 40) { d.custom = true; d.html = v; later(); }
  });
  codeBox.addEventListener('input', () => { d.custom = true; d.html = codeBox.value; saveSoon(); clearTimeout(t); t = setTimeout(() => { frame.srcdoc = d.html; checklist(checks, key); backBtn.hidden = false; }, 350); });
  const set = k => v => { d.f[k] = v; rebuild(); };
  const fields = isGame ? [
    field('Name of the game', d.f.title, set('title'), { hint: b.name + ': tap the dot', max: 40 }),
    field('What the player should do, in one line', d.f.how, set('how'), { hint: 'Tap the dot as many times as you can', max: 80 }),
    h('div', { class: 'row' },
      field('Seconds per round', d.f.secs || '20', set('secs'), { type: 'number' }),
      field('Dot size (20 to 90)', d.f.size || '44', set('size'), { type: 'number' })),
  ] : [
    field('What your company does, in two sentences', d.f.about, set('about'), { area: true, rows: 3, hint: b.name + ' fixes cracked phone screens while you wait. Most repairs take under an hour.' }),
    field('Who it is for, and why they will like it', d.f.who, set('who'), { area: true, rows: 2, hint: 'Made for students and busy parents who cannot be without a phone.' }),
    field('The words on the button', d.f.cta, set('cta'), { hint: 'Book a repair', max: 30 }),
  ];
  const pb = promptBox(key, () => b);
  mount(body,
    part(1, isGame ? 'Set up your game' : 'Say it in your own words', isGame ? 'No code needed. Change the answers and the game below changes with them.' : 'No code needed. Your answers go straight onto the page below.', fields),
    h('section', { class: 'part stack-s' }, h('span', { class: 'tag', text: isGame ? 'Play it' : 'Live preview' }), frame, source, backBtn),
    part(2, 'Or have an AI make a new one', 'This is the AI way to build: you describe it, the AI writes it, you check it. Copy the prompt, send it, and paste the result in the box. If something on the checklist fails, tell the AI exactly which line failed.', pb.el, pasteBox),
    h('section', { class: 'part stack-s' },
      h('div', { class: 'row' }, h('button', { class: 'btn ghost', type: 'button', text: 'Download it', onclick: () => download(slug(b.name) + (isGame ? '_game' : '_site') + '.html', d.html, 'text/html') })),
      h('details', { class: 'peek' }, h('summary', { text: 'See the code' }), h('p', { class: 'small muted', text: 'You do not have to read this. It is here so you can see what the AI or the app wrote, and change it if you are curious.' }), codeBox)),
    h('section', { class: 'part' }, checks));
  show();
}

/* -------------------------------------------------------------- video */
let playing = null;
window.studioStop = () => { if (playing) { playing.stop(); playing = null; } };
function videoStudio(body) {
  const b = brandOf(), st = studio();
  if (!st.video) st.video = { scenes: ['', '', '', '', ''], link: '' };
  const v = st.video;
  const checks = h('div', { class: 'stack-s' });
  const stage = h('div', { class: 'stage' });
  const counts = SCENES.map(() => h('span', { class: 'small muted' }));
  const voiceOn = h('input', { type: 'checkbox' }); voiceOn.checked = !MUTE && 'speechSynthesis' in window;
  const playBtn = h('button', { class: 'btn', type: 'button', text: 'Play', onclick: () => play() });
  const idle = () => {
    stage.style.background = b.color; stage.style.color = inkOn(b.color);
    mount(stage, h('div', { class: 'lab', text: b.name }), h('div', { class: 'txt', text: b.tagline }));
    playBtn.textContent = 'Play';
  };
  const update = () => { saveSoon(); v.scenes.forEach((t, i) => { counts[i].textContent = words(t) + ' words'; }); checklist(checks, 'video'); };
  function play() {
    if (playing) { window.studioStop(); idle(); return; }
    const scenes = v.scenes.map((t, i) => [SCENES[i][0], t.trim()]).filter(x => x[1]);
    if (!scenes.length) return;
    let i = 0, timer = null, stopped = false;
    const speak = voiceOn.checked && 'speechSynthesis' in window;
    const bar = h('i');
    const next = () => {
      if (stopped) return;
      if (i >= scenes.length) { playing = null; idle(); return; }
      const [label, text] = scenes[i], odd = i % 2 === 1;
      const bg = odd ? b.color2 : b.color, secs = Math.max(3, words(text) / 2.6);
      stage.style.background = bg; stage.style.color = inkOn(bg);
      mount(stage, h('div', { class: 'lab', text: label }), h('div', { class: 'txt' + (text.length > 150 ? ' long' : ''), text }), h('div', { class: 'vbar' }, bar));
      bar.style.transition = 'none'; bar.style.width = (100 * i / scenes.length) + '%';
      requestAnimationFrame(() => { bar.style.transition = 'width ' + secs + 's linear'; bar.style.width = (100 * (i + 1) / scenes.length) + '%'; });
      i++;
      let moved = false;
      const go = () => { if (!moved) { moved = true; clearTimeout(timer); next(); } };
      if (speak) {
        const u = new SpeechSynthesisUtterance(text); u.rate = 1; u.onend = go; u.onerror = go;
        speechSynthesis.speak(u);
        timer = setTimeout(go, secs * 1000 + 6000);
      } else timer = setTimeout(go, secs * 1000);
    };
    playing = { stop: () => { stopped = true; clearTimeout(timer); if ('speechSynthesis' in window) speechSynthesis.cancel(); } };
    playBtn.textContent = 'Stop';
    next();
  }
  const saveNote = h('span', { class: 'small muted', text: 'It records in real time, with no sound, so it takes as long as the video is.' });
  const saveBtn = h('button', { class: 'btn ghost', type: 'button', text: 'Save as a video file', onclick: async () => {
    if (saveBtn.disabled) return;
    saveBtn.disabled = true;
    const blob = await exportVideo(b, v, t => { saveNote.textContent = t; });
    saveBtn.disabled = false;
    if (blob) { const a = h('a', { download: slug(b.name) + '_explainer.' + (blob.type.indexOf('mp4') >= 0 ? 'mp4' : 'webm'), href: URL.createObjectURL(blob) }); document.body.appendChild(a); a.click(); a.remove(); }
  } });
  const pb = promptBox('video', () => b);
  mount(body,
    part(1, 'Draft it with an AI, or write it yourself', 'A 60 second explainer is about 150 words in five scenes. Copy the prompt, then paste each scene into its box and rewrite it in your own voice.', pb.el),
    part(2, 'Your five scenes', 'Read each one out loud. If you run out of breath, the sentence is too long.',
      SCENES.map(([label, hint], i) => h('div', { class: 'stack-s' }, field((i + 1) + '. ' + label, v.scenes[i], val => { v.scenes[i] = val; update(); }, { area: true, rows: 3, hint }), counts[i]))),
    part(3, 'Play it, then save it', 'The app plays your script in your brand colours. Watch it the way a stranger would. Then save it as a real video file.', stage,
      h('div', { class: 'row' }, playBtn, h('label', { class: 'row small muted', style: 'gap:8px' }, voiceOn, 'Read it aloud'), h('span', { style: 'flex:1' }),
        h('button', { class: 'btn ghost', type: 'button', text: 'Download script', onclick: () => download(slug(b.name) + '_explainer_script.txt', v.scenes.map((t, i) => SCENES[i][0].toUpperCase() + '\n' + t.trim()).join('\n\n') + '\n', 'text/plain') })),
      h('div', { class: 'row' }, saveBtn, saveNote)),
    part(4, 'Made a real video from it?', 'If you record it or make it with an AI video tool, paste the link here so it sits in your portfolio.',
      field('Link to your finished video (optional)', v.link, val => { v.link = val.trim(); saveSoon(); }, { hint: 'https://', type: 'url' })),
    h('section', { class: 'part' }, checks));
  idle(); update();
}

/* ---------------------------------------------- official certificates */
/* Courses from other providers that give their own credential. The learner
   opens the provider's site, and can keep the link to what they earned. */
function safeLink(text) {
  try { const u = new URL(String(text).trim()); return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : null; } catch (e) { return null; }
}
function certCards() {
  const mine = S.certs || (S.certs = {});
  const when = new Date(CERTS_CHECKED + 'T12:00:00').toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
  return h('section', { class: 'stack-s' },
    h('div', {}, h('h2', { text: AT().certsTitle }),
      h('p', { class: 'lead', text: AT().certsLead })),
    /* the ones on the road come first, in the order you reach them */
    CERTS.slice().sort((a, b) => (a.nudge ? a.milestone : 99) - (b.nudge ? b.milestone : 99)).map(c => {
      const need = c.after.filter(n => !S.done[n]);
      const earned = mine[c.key];
      const box = h('div', { class: 'stack-s' });
      function drawBox(open) {
        if (earned && !open) {
          const href = safeLink(earned.link);
          mount(box, h('p', { class: 'small' }, h('b', { text: 'You earned this. ' }), href ? h('a', { class: 'link', href, target: '_blank', rel: 'noopener noreferrer', text: 'Your credential' }) : null),
            h('button', { class: 'link', type: 'button', text: 'Change the link', onclick: () => drawBox(true) }));
          return;
        }
        if (!open) { mount(box, h('button', { class: 'link', type: 'button', text: 'I earned this one', onclick: () => drawBox(true) })); return; }
        const msg = h('span', { class: 'small muted' });
        const inp = h('input', { class: 'inp', type: 'url', placeholder: 'https://  the link to your badge or certificate', 'aria-label': 'Link to your credential' });
        inp.value = earned ? earned.link : '';
        const keep = () => {
          const href = safeLink(inp.value);
          if (!href) { msg.textContent = 'Paste the full web address, starting with https://'; return; }
          mine[c.key] = { link: href, at: Date.now() }; save(); render();
        };
        inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); keep(); } });
        mount(box, h('div', { class: 'row' }, inp, h('button', { class: 'btn ghost', type: 'button', text: 'Save', onclick: keep })), msg,
          earned ? h('button', { class: 'link', type: 'button', text: 'Remove it', onclick: () => { delete mine[c.key]; save(); render(); } }) : null);
        inp.focus();
      }
      drawBox(false);
      return h('section', { class: 'card stack-s', id: 'cert-' + c.key },
        h('div', { class: 'row end' }, h('span', { class: 'tag', text: c.by }), h('span', { class: 'tag' + (earned ? ' on' : ''), text: earned ? 'Earned' : c.kind })),
        h('h3', { text: c.name }),
        h('dl', { class: 'facts' },
          h('dt', { text: 'What you get' }), h('dd', { text: c.gives }),
          h('dt', { text: 'Cost' }), h('dd', { text: c.cost }),
          h('dt', { text: 'Time' }), h('dd', { text: c.time }),
          h('dt', { text: 'Level' }), h('dd', { text: c.level })),
        h('p', { class: 'small', text: c.fit }),
        c.checked ? h('p', { class: 'small muted', text: 'Checked on ' + c.by + '’s own page on ' + new Date(c.checked + 'T12:00:00').toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }) + '.' }) : null,
        h('p', { class: 'small muted', text: need.length ? 'Best after level ' + need[need.length - 1] + ' here.' : 'You have finished the levels here that lead into this.' }),
        h('div', { class: 'row' }, h('a', { class: 'btn' + (need.length ? ' ghost' : ''), style: 'text-decoration:none', href: c.url, target: '_blank', rel: 'noopener noreferrer', text: 'Open the official page' })),
        box);
    }),
    h('p', { class: 'small muted', text: 'Checked on each provider\'s own page on ' + when + '. Prices and terms change, so confirm on their page before you pay for anything.' }),
    h('p', { class: 'small muted', text: 'These are issued by the providers, not by Code Lab. Finishing Code Lab gives you skills and a portfolio. It is not an accredited credential.' }));
}

/* ------------------------------------------------- explainer as a file */
/* Draws the scenes on a canvas and records it, so the learner leaves with a real video file.
   No sound: a browser cannot record its own read-aloud voice. speed > 1 is only for tests. */
function exportVideo(b, v, say, speed) {
  return new Promise(resolve => {
    const scenes = v.scenes.map((t, i) => [SCENES[i][0], t.trim()]).filter(x => x[1]);
    if (!scenes.length) { say('Write your scenes first.'); return resolve(null); }
    if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) { say('This browser cannot record video. Try Chrome or Safari on a computer.'); return resolve(null); }
    const mime = ['video/mp4;codecs=avc1.42E01E', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find(m => MediaRecorder.isTypeSupported(m));
    if (!mime) { say('This browser cannot record video. Try Chrome or Safari on a computer.'); return resolve(null); }
    const cv = document.createElement('canvas'); cv.width = 1280; cv.height = 720;
    const g = cv.getContext('2d');
    const serif = '"Instrument Serif", Georgia, serif', sans = '"Geist", system-ui, sans-serif';
    const parts = scenes.map(([label, text]) => ({ label, text, secs: Math.max(3, words(text) / 2.6) / (speed || 1) }));
    parts.push({ label: '', text: b.name, sub: b.tagline, secs: 2.5 / (speed || 1), end: true });
    const total = parts.reduce((n, p) => n + p.secs, 0);
    function wrap(text, size, maxW) {
      g.font = '400 ' + size + 'px ' + serif;
      const lines = []; let line = '';
      for (const w of text.split(/\s+/)) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; }
      if (line) lines.push(line);
      return lines;
    }
    function frame(k, tIn, elapsed) {
      const p = parts[k], bg = k % 2 === 1 ? b.color2 : b.color, ink = inkOn(bg);
      g.fillStyle = bg; g.fillRect(0, 0, 1280, 720);
      g.globalAlpha = Math.min(1, tIn / (0.45 / (speed || 1)));
      g.fillStyle = ink; g.textBaseline = 'top';
      if (p.end) {
        g.font = '400 120px ' + serif; g.textAlign = 'center'; g.fillText(p.text, 640, 250, 1100);
        g.font = '400 34px ' + sans; g.globalAlpha *= .85; g.fillText(p.sub || '', 640, 400, 1100);
      } else {
        g.textAlign = 'left';
        g.font = '500 24px ' + sans; g.globalAlpha *= .7; g.fillText(p.label.toUpperCase(), 110, 96);
        g.globalAlpha = Math.min(1, tIn / (0.45 / (speed || 1)));
        let size = 76, lines = wrap(p.text, size, 1060);
        while (lines.length * size * 1.18 > 440 && size > 30) { size -= 4; lines = wrap(p.text, size, 1060); }
        g.font = '400 ' + size + 'px ' + serif;
        const y0 = 170 + Math.max(0, (440 - lines.length * size * 1.18) / 2);
        lines.forEach((ln, i) => g.fillText(ln, 110, y0 + i * size * 1.18));
      }
      g.globalAlpha = .28; g.fillRect(0, 708, 1280, 12);
      g.globalAlpha = .9; g.fillRect(0, 708, 1280 * Math.min(1, elapsed / total), 12);
      g.globalAlpha = 1;
    }
    const rec = new MediaRecorder(cv.captureStream(30), { mimeType: mime, videoBitsPerSecond: 4e6 });
    const chunks = [];
    rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
    rec.onstop = () => { const blob = new Blob(chunks, { type: mime.split(';')[0] }); say('Done. Your video was saved.'); resolve(blob); };
    frame(0, 0, 0);
    rec.start(250);
    const t0 = performance.now();
    const timer = setInterval(() => {
      const el = (performance.now() - t0) / 1000;
      if (el >= total) { clearInterval(timer); frame(parts.length - 1, 99, total); setTimeout(() => rec.stop(), 200); return; }
      let k = 0, acc = 0;
      while (k < parts.length - 1 && el >= acc + parts[k].secs) { acc += parts[k].secs; k++; }
      frame(k, el - acc, el);
      say('Recording: ' + Math.round(el) + ' of ' + Math.round(total) + ' seconds. Keep this tab open.');
    }, 1000 / 30);
  });
}
