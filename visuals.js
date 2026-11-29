/* CODE LAB: teaching visuals.
   Each one makes a single idea from a lesson visible, and the learner drives it
   by tapping, so it is practice and not decoration. They draw with the page's
   own colour variables, so they follow whatever theme is on.
   VIZ.name(host, done): build into host, call done() once the learner has seen it through. */
'use strict';
const VIZ = {};

/* How a model writes: it picks a likely next word, one at a time, with some chance in it. */
VIZ.predict = (host, done) => {
  const START = ['The', 'cat', 'sat', 'on', 'the'];
  const STEPS = [
    [['mat', 58], ['sofa', 24], ['roof', 13], ['moon', 5]],
    [['and', 52], ['then', 27], ['but', 21]],
    [['purred', 41], ['slept', 33], ['waited', 20], ['sang', 6]],
  ];
  let words, i, busy = false, finished = false;
  const line = h('p', { class: 'vz-line' }), list = h('div', { class: 'vz-cands' }), note = h('p', { class: 'vz-note' });
  const btn = h('button', { class: 'btn', type: 'button', 'data-go': '1', onclick: () => pick() });
  function draw() {
    mount(line, words.map((w, k) => h('span', { class: k >= START.length ? 'new' : null, text: w + (k < words.length - 1 || i < STEPS.length ? ' ' : '') })), i < STEPS.length ? h('i', { class: 'cur' }) : '.');
    if (i < STEPS.length) {
      const rows = STEPS[i].map(([w, p]) => {
        const bar = h('i');
        requestAnimationFrame(() => requestAnimationFrame(() => { bar.style.width = p + '%'; }));
        return h('button', { class: 'vz-cand', type: 'button', 'data-w': w, 'aria-label': 'Pick ' + w + ', ' + p + ' percent', onclick: () => pick(w) }, h('span', { class: 'w', text: w }), h('span', { class: 'track' }, bar), h('span', { class: 'p', text: p + '%' }));
      });
      mount(list, rows);
      note.textContent = 'The model scores every word it knows. These are the top few. Tap a word to choose it yourself, or let the model choose by its odds.';
      btn.textContent = 'Let the model pick';
    } else {
      mount(list);
      note.textContent = 'It never looked anything up. It chose one likely word at a time. Run it again and the sentence can come out different.';
      btn.textContent = 'Run it again';
    }
  }
  /* mine = the word the learner tapped. With none, the model picks by its odds. */
  function pick(mine) {
    if (busy) return;
    if (i >= STEPS.length) { words = START.slice(); i = 0; draw(); return; }
    let r = Math.random() * 100, chosen = STEPS[i][0][0];
    if (mine) chosen = mine;
    else for (const [w, p] of STEPS[i]) { if (r < p) { chosen = w; break; } r -= p; }
    const row = [...list.children].find(el => el.getAttribute('data-w') === chosen);
    if (row) row.classList.add('on');
    [...list.children].forEach(el => { el.disabled = true; });
    busy = true;
    setTimeout(() => { busy = false; words.push(chosen); i++; draw(); if (i >= STEPS.length && !finished) { finished = true; done(); } }, 520);
  }
  words = START.slice(); i = 0; draw();
  mount(host, line, list, note, h('div', { class: 'row' }, btn));
};

/* The context window: the model only sees what still fits. */
VIZ.window = (host, done) => {
  const SCRIPT = [['You', 'My name is Ana.'], ['AI', 'Nice to meet you.'], ['You', 'I am planning a trip to Lisbon.'], ['AI', 'Great choice.'], ['You', 'What should I pack?'],
    ['AI', 'Light layers and good walking shoes.'], ['You', 'Any food I should try?'], ['AI', 'The custard tarts.'], ['You', 'What was my name again?'], ['AI', 'I do not see your name in our chat.']];
  const SIZE = 6;
  let n = 4, finished = false;
  const list = h('div', { class: 'vz-chat' }), count = h('p', { class: 'vz-note' });
  const btn = h('button', { class: 'btn', type: 'button', 'data-go': '1', onclick: () => {
    if (n >= SCRIPT.length) { n = 4; draw(); return; }
    n++; draw();
    if (n >= SCRIPT.length && !finished) { finished = true; done(); }
  } });
  function draw() {
    const first = Math.max(0, n - SIZE);
    mount(list, SCRIPT.slice(0, n).map(([who, text], k) => h('div', { class: 'vz-msg' + (k < first ? ' out' : '') + (who === 'AI' ? ' ai' : '') },
      h('span', { class: 'who', text: who }), h('span', { class: 'tx', text }), k < first ? h('span', { class: 'gone', text: 'out of view' }) : null)));
    const lost = first > 0;
    count.textContent = n >= SCRIPT.length ? 'Your name was in the first message. That message left the window, so the model cannot use it. It does not know anything is missing.'
      : 'Real windows hold far more than this. This one holds ' + SIZE + ' messages, so you can watch it happen. In view: ' + Math.min(n, SIZE) + ' of ' + n + '.' + (lost ? ' The oldest ones have dropped out.' : '');
    btn.textContent = n >= SCRIPT.length ? 'Start again' : 'Send the next message';
  }
  draw();
  mount(host, list, count, h('div', { class: 'row' }, btn));
};

/* Anatomy of a prompt: four parts, each doing one job. */
VIZ.anatomy = (host, done) => {
  const PARTS = [
    ['Context', 'I am 18 and applying for my first job, as a barista at a local cafe. I helped run a school fundraiser.', 'Who you are and what this is for. Without it, the AI has to guess.'],
    ['Task', 'Write a cover letter for this job.', 'The one thing you want done. One task per prompt works best.'],
    ['Rules', 'Keep it friendly and under 150 words. Do not invent experience I do not have.', 'The limits it has to stay inside.'],
    ['Format', 'Give me the letter only, ready to paste.', 'What the answer should look like when it comes back.'],
  ];
  const seen = new Set(); let on = -1, finished = false;
  const tabs = h('div', { class: 'vz-tabs' }), body = h('div', { class: 'vz-prompt' }), note = h('p', { class: 'vz-note' });
  function draw() {
    mount(tabs, PARTS.map(([name], k) => h('button', { class: 'vz-tab' + (k === on ? ' on' : '') + (seen.has(k) ? ' seen' : ''), type: 'button', 'data-go': '1', onclick: () => { on = k; seen.add(k); draw(); if (seen.size === PARTS.length && !finished) { finished = true; done(); } } }, name)));
    mount(body, PARTS.map(([name, text], k) => h('p', { class: on < 0 ? null : k === on ? 'on' : 'dim' }, h('span', { class: 'lab', text: name }), text)));
    note.textContent = on < 0 ? 'Tap each part to see what it does.' : PARTS[on][2];
  }
  draw();
  mount(host, tabs, body, note);
};

/* The agent loop: think, use a tool, read the result, repeat. */
VIZ.loop = (host, done) => {
  const NODES = ['Think', 'Use a tool', 'Read the result'];
  const SCRIPT = [[0, 'I need today\'s weather for Newark.'], [1, 'search("Newark weather today")'], [2, '41°F, rain until 6 pm.'],
    [0, 'Cold and wet. Will they be outside?'], [1, 'ask("Will you be outside much?")'], [2, '"Yes, I walk to work."'],
    [0, 'That is enough to answer.']];
  let n = 0, finished = false;
  const ring = h('div', { class: 'vz-ring' }), logEl = h('div', { class: 'vz-log' }), note = h('p', { class: 'vz-note' });
  const btn = h('button', { class: 'btn', type: 'button', 'data-go': '1', onclick: () => {
    if (n > SCRIPT.length) { n = 0; draw(); return; }
    n++; draw();
    if (n > SCRIPT.length && !finished) { finished = true; done(); }
  } });
  function draw() {
    const cur = n >= 1 && n <= SCRIPT.length ? SCRIPT[n - 1][0] : -1;
    mount(ring, NODES.map((name, k) => [h('div', { class: 'vz-node' + (k === cur ? ' on' : '') }, h('i'), h('span', { text: name })), k < NODES.length - 1 ? h('em') : null]));
    mount(logEl, h('p', { class: 'ask' }, h('span', { class: 'lab', text: 'Asked' }), 'What should I wear in Newark today?'),
      SCRIPT.slice(0, Math.min(n, SCRIPT.length)).map(([k, text]) => h('p', { class: k === 1 ? 'tool' : null }, h('span', { class: 'lab', text: NODES[k] }), text)),
      n > SCRIPT.length ? h('p', { class: 'ans' }, h('span', { class: 'lab', text: 'Answer' }), 'A warm coat, waterproof shoes and an umbrella.') : null);
    note.textContent = n > SCRIPT.length ? 'Two trips round the loop, then an answer. Nobody told it which tool to use or when. It decided.'
      : n === 0 ? 'A chat answer is one step. An agent keeps going until the job is done.' : 'Step ' + n + ' of ' + (SCRIPT.length + 1) + '.';
    btn.textContent = n > SCRIPT.length ? 'Run it again' : n === SCRIPT.length ? 'Give the answer' : 'Next step';
  }
  draw();
  mount(host, ring, logEl, note, h('div', { class: 'row' }, btn));
};

/* Where it is safe to let an AI build without reading the code: the parts nothing else depends on. */
VIZ.tree = (host, done) => {
  const NODES = [
    [0, 'Accounts and login', false, 'Everything else relies on knowing who you are. Someone has to understand this code.'],
    [1, 'Profile photo picker', true, 'Nothing depends on it. If the code inside is messy, the mess stays here.'],
    [0, 'Payments', false, 'Money moves through here, and other features call it. Not a place to stop reading the code.'],
    [1, 'Thank-you screen', true, 'An end point. It shows a message and nothing builds on top of it.'],
    [0, 'The database layer', false, 'Every feature reads and writes through this. A mistake here spreads everywhere.'],
    [1, 'Export to PDF', true, 'A feature at the edge. Easy to test from the outside, and easy to replace.'],
    [1, 'Dark mode switch', true, 'It changes how things look. Nothing else is built on it.'],
  ];
  const found = new Set(); let last = -1, finished = false;
  const tree = h('div', { class: 'vz-tree' }), note = h('p', { class: 'vz-note' });
  const total = NODES.filter(n => n[2]).length;
  function draw() {
    mount(tree, h('div', { class: 'vz-root', text: 'Your app' }), NODES.map(([depth, name, leaf], k) =>
      h('button', { class: 'vz-leaf d' + depth + (found.has(k) ? ' ok' : '') + (k === last && !leaf ? ' no' : ''), type: 'button', 'data-go': leaf ? '1' : null, onclick: () => {
        last = k; if (leaf) found.add(k); draw();
        if (found.size === total && !finished) { finished = true; done(); }
      } }, h('i'), h('span', { text: name }), found.has(k) ? h('em', { text: 'safe' }) : k === last && !leaf ? h('em', { text: 'core' }) : null)));
    note.textContent = last < 0 ? 'Tap every part where it would be fine to let an AI build it without you reading the code. Found 0 of ' + total + '.'
      : NODES[last][3] + ' Found ' + found.size + ' of ' + total + '.';
  }
  draw();
  mount(host, tree, note);
};

/* Git: a change moves from your folder, to the staging area, into history. */
VIZ.git = (host, done) => {
  const STEPS = [
    ['Edit hello.md', 0, null], ['git add .', 1, null], ['git commit -m "first commit"', 2, 'first commit'],
    ['Edit hello.md again', 0, null], ['git add .', 1, null], ['git commit -m "fix a typo"', 2, 'fix a typo'],
  ];
  const AREAS = [['Your folder', 'Where you make changes'], ['Staging area', 'Changes you have chosen to save'], ['History', 'Every saved version, with its message']];
  let n = 0, finished = false;
  const board = h('div', { class: 'vz-git' }), note = h('p', { class: 'vz-note' });
  const btn = h('button', { class: 'btn', type: 'button', 'data-go': '1', onclick: () => {
    if (n >= STEPS.length) { n = 0; draw(); return; }
    n++; draw();
    if (n >= STEPS.length && !finished) { finished = true; done(); }
  } });
  function draw() {
    const where = n ? STEPS[n - 1][1] : -1;
    const commits = STEPS.slice(0, n).filter(s => s[2]).map(s => s[2]);
    mount(board, AREAS.map(([name, sub], k) => h('div', { class: 'vz-area' + (k === where ? ' on' : '') },
      h('div', {}, h('span', { class: 'lab', text: name }), h('span', { class: 'sub', text: sub })),
      h('div', { class: 'chips' },
        k < 2 && k === where ? h('span', { class: 'chip', text: 'hello.md' }) : null,
        k === 2 ? commits.map(m => h('span', { class: 'chip done', text: m })) : null))));
    note.textContent = n === 0 ? 'A change takes three steps to become part of your project\'s history.'
      : n >= STEPS.length ? 'Two commits, two messages. You can go back to either version at any time.'
      : where === 0 ? 'You changed the file. Git has noticed, and nothing is saved yet.'
      : where === 1 ? 'Staged: you have told Git this change is going into the next save.'
      : 'Committed: it is in the history now, with a message that says what changed.';
    btn.textContent = n >= STEPS.length ? 'Start again' : STEPS[n][0];
    btn.classList.toggle('mono', n < STEPS.length && STEPS[n][0].indexOf('git') === 0);
  }
  draw();
  mount(host, board, note, h('div', { class: 'row' }, btn));
};
