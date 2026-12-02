/* CODE LAB, CYBERSECURITY AREA: teaching visuals (from Cyber Lab).
   Each one makes a single idea from a lesson visible, and the learner drives it
   by tapping, so it is practice and not decoration. They draw with the page's
   own colour variables. Every address is from the ranges set aside for
   examples (RFC 5737) and every name is example.com (RFC 2606), so no real
   computer is named.
   VIZ.name(host, done): build into host, call done() once the learner has seen it through. */
'use strict';
/* adds to the VIZ object from visuals.js */

/* What happens when you type a web address: DNS, then a connection, then encryption, then HTTP. */
VIZ.url = (host, done) => {
  const STEPS = [
    { on: [0, 1], dir: 'you → DNS', msg: 'Where is www.example.com?', note: 'Computers find each other by number, not by name. First your computer asks a DNS server to turn the name into an IP address.' },
    { on: [0, 1], dir: 'DNS → you', msg: 'www.example.com is at 192.0.2.10', note: 'DNS answers with the IP address. It is like looking up a name in a phone book to get the number.' },
    { on: [0, 2], dir: 'you → server', msg: 'SYN  ·  to port 443', note: 'Now your computer opens a TCP connection to that address. Port 443 is the door for secure websites (HTTPS). TCP starts with a three-part handshake.' },
    { on: [0, 2], dir: 'server → you', msg: 'SYN-ACK', note: 'The server says: I hear you, do you hear me?' },
    { on: [0, 2], dir: 'you → server', msg: 'ACK', note: 'Your computer says yes. The connection is open. TCP will now make sure every piece arrives, in order.' },
    { on: [0, 2], dir: 'both', msg: 'TLS: check the certificate, agree on a secret key', note: 'This is the S in HTTPS. Your browser checks the site’s certificate, then both sides agree on a key. From here on, anyone watching the wire sees scrambled bytes.' },
    { on: [0, 2], dir: 'you → server', msg: 'GET / HTTP/1.1\nHost: www.example.com\nCookie: session=7f3a…', note: 'Only now does the browser ask for the page itself, with an HTTP request: a method (GET), a path (/), and headers.' },
    { on: [0, 2], dir: 'server → you', msg: 'HTTP/1.1 200 OK\nContent-Type: text/html\n\n<html>…', note: 'The server answers with a status code (200 means OK) and the page. Your browser draws it. All of that happened in a fraction of a second.' },
  ];
  let i = -1, finished = false;
  const boxes = [['Your computer', '192.168.1.20'], ['DNS server', 'turns names into numbers'], ['Web server', '192.0.2.10']].map(([b, sub]) => h('div', { class: 'vz-box' }, h('b', { text: b }), h('span', { text: sub })));
  const wire = h('div', { class: 'vz-wire' }), note = h('p', { class: 'vz-note' });
  const btn = h('button', { class: 'btn', type: 'button', 'data-go': '1', onclick: () => next() });
  function draw() {
    boxes.forEach((b, k) => b.classList.toggle('on', i >= 0 && STEPS[i].on.includes(k)));
    mount(wire, STEPS.slice(0, i + 1).map((st, k) => h('div', { class: 'vz-msgline' + (k === i ? ' on' : '') }, h('span', { class: 'dir', text: (k + 1) + '  ' + st.dir }), h('pre', { text: st.msg }))));
    note.textContent = i < 0 ? 'You type www.example.com and press Enter. Step through what happens next.' : STEPS[i].note;
    btn.textContent = i < 0 ? 'Press Enter' : i >= STEPS.length - 1 ? 'Start again' : 'Next message';
  }
  function next() {
    if (i >= STEPS.length - 1) { i = -1; draw(); return; }
    i++; draw();
    if (i >= STEPS.length - 1 && !finished) { finished = true; done(); }
  }
  draw();
  mount(host, h('div', { class: 'vz-hops' }, boxes), wire, note, h('div', { class: 'row' }, btn));
};

/* Ports: one computer, many numbered doors. Tap each to see what it is and whether it should be open. */
VIZ.ports = (host, done) => {
  const DOORS = [
    { p: 22, sv: 'SSH, remote login', open: true, note: 'Port 22 is SSH: typing commands on this computer from somewhere else. Open here, because the owner uses it. It is also the door attackers knock on most, which is exactly what the Failed password lines in auth.log were.' },
    { p: 80, sv: 'HTTP, web pages', open: true, note: 'Port 80 is plain HTTP. Anything sent through it can be read by anyone on the path. Most sites only use it to send you over to 443.' },
    { p: 443, sv: 'HTTPS, secure web', open: true, note: 'Port 443 is HTTPS: web pages inside TLS encryption. This is the door almost every website uses.' },
    { p: 3306, sv: 'MySQL, a database', open: false, note: 'Port 3306 is a database. It is closed to the outside on purpose: the website talks to it from inside. A database door left open to the whole internet is a classic way data gets stolen.' },
  ];
  const seen = new Set();
  let finished = false;
  const note = h('p', { class: 'vz-note', text: 'A server is one address with thousands of numbered doors, called ports. Each program listens behind its own door. Tap each door.' });
  const doors = DOORS.map((d, k) => h('button', { class: 'vz-door', type: 'button', 'data-go': '1', onclick: () => {
    seen.add(k);
    doors.forEach((b, j) => { b.classList.toggle('open', seen.has(j) && DOORS[j].open); b.classList.toggle('shut', seen.has(j) && !DOORS[j].open); b.querySelector('em').textContent = seen.has(j) ? (DOORS[j].open ? 'open' : 'closed') : 'tap to check'; });
    note.textContent = d.note + (seen.size === DOORS.length ? '  Rule of thumb: every open door is something to protect. Close the ones you do not need.' : '');
    if (seen.size === DOORS.length && !finished) { finished = true; done(); }
  } }, h('span', { class: 'pn', text: String(d.p) }), h('span', { class: 'sv', text: d.sv }), h('em', { text: 'tap to check' })));
  mount(host, h('p', { class: 'small muted', text: 'Server 192.0.2.10' }), h('div', { class: 'vz-doors' }, doors), note);
};

/* Permissions: tap the r, w and x bits for owner, group and everyone else. The number and the ls -l letters follow. */
VIZ.perms = (host, done) => {
  const GOALS = [
    { want: 0o600, say: 'Make it 600: only you can read and write it. This is right for a file with secrets in it.' },
    { want: 0o755, say: 'Now make it 755: you can do everything, everyone else can read and run it. This is right for a script others may run.' },
  ];
  let mode = 0o644, g = 0, finished = false;
  const big = h('p', { class: 'vz-big' }), note = h('p', { class: 'vz-note' }), groups = h('div', { class: 'vz-bits' });
  const str = m => '-' + [6, 3, 0].map(sh => { const b = (m >> sh) & 7; return (b & 4 ? 'r' : '-') + (b & 2 ? 'w' : '-') + (b & 1 ? 'x' : '-'); }).join('');
  function draw() {
    mount(big, h('span', { class: 'num', text: mode.toString(8).padStart(3, '0') }), '   ' + str(mode) + '  secrets.txt');
    mount(groups, [['owner (you)', 6], ['group', 3], ['everyone else', 0]].map(([who, sh]) => h('div', { class: 'vz-bitgroup' }, h('span', { class: 'who', text: who }),
      h('div', { class: 'vz-bitrow' }, [['r', 4, 'read'], ['w', 2, 'write'], ['x', 1, 'run']].map(([l, bit, word]) => {
        const on = ((mode >> sh) & bit) !== 0;
        return h('button', { class: 'vz-bit' + (on ? ' on' : ''), type: 'button', 'aria-pressed': on ? 'true' : 'false', 'aria-label': who + ' may ' + word, onclick: () => { mode ^= bit << sh; check(); draw(); } }, l);
      })))));
    note.textContent = g < GOALS.length ? GOALS[g].say + '  Each group adds up its numbers: read is 4, write is 2, run is 1.' : 'You can read any ls -l line now. chmod 600 file and chmod 755 file do exactly what you just did by hand.';
  }
  function check() {
    if (g < GOALS.length && mode === GOALS[g].want) { g++; if (g >= GOALS.length && !finished) { finished = true; setTimeout(done, 0); } }
  }
  draw();
  mount(host, big, groups, note);
};

/* Cookies and sessions: how a site remembers you are logged in, and why a stolen cookie is a stolen login. */
VIZ.cookie = (host, done) => {
  const STEPS = [
    { dir: 'you → site', msg: 'POST /login\nusername=maya&password=••••••', note: 'You log in once. Your browser sends your username and password to the site.' },
    { dir: 'site → you', msg: 'HTTP/1.1 302 Found\nSet-Cookie: session=7f3a91c2; Secure; HttpOnly', note: 'The password was right, so the site makes a session: a long random ID it remembers, linked to you. It hands that ID to your browser in a cookie.' },
    { dir: 'you → site', msg: 'GET /account\nCookie: session=7f3a91c2', note: 'From now on your browser sends the cookie with every request, by itself. HTTP forgets everything between requests, so this is how the site knows it is still you.' },
    { dir: 'site → you', msg: 'HTTP/1.1 200 OK\n<h1>Hi Maya</h1>', note: 'The site looks up session 7f3a91c2, finds Maya, and shows her account. No password needed this time.' },
    { dir: 'someone else → site', msg: 'GET /account\nCookie: session=7f3a91c2', bad: true, note: 'Now someone else gets a copy of that cookie. They never learned the password, and they do not need it: the site sees a valid session and treats them as Maya.' },
    { dir: 'site → them', msg: 'HTTP/1.1 200 OK\n<h1>Hi Maya</h1>', bad: true, note: 'That is session hijacking. It is why cookies are marked Secure (only sent over HTTPS) and HttpOnly (page scripts cannot read them), and why logging out, which ends the session, matters.' },
  ];
  let i = -1, finished = false;
  const wire = h('div', { class: 'vz-wire' }), note = h('p', { class: 'vz-note' });
  const btn = h('button', { class: 'btn', type: 'button', 'data-go': '1', onclick: () => {
    if (i >= STEPS.length - 1) { i = -1; draw(); return; }
    i++; draw();
    if (i >= STEPS.length - 1 && !finished) { finished = true; done(); }
  } });
  function draw() {
    mount(wire, STEPS.slice(0, i + 1).map((st, k) => h('div', { class: 'vz-msgline' + (st.bad ? ' bad' : k === i ? ' on' : '') }, h('span', { class: 'dir', text: st.dir }), h('pre', { text: st.msg }))));
    note.textContent = i < 0 ? 'Maya logs in to a site. Step through what travels back and forth.' : STEPS[i].note;
    btn.textContent = i < 0 ? 'Log in' : i >= STEPS.length - 1 ? 'Start again' : 'Next';
  }
  draw();
  mount(host, wire, note, h('div', { class: 'row' }, btn));
};

/* SQL injection: the same login check, built by gluing text together, then done the safe way. */
VIZ.sqli = (host, done) => {
  const TRIES = [
    { label: 'maya', user: 'maya', note: 'Normal input. The site glues what you typed into its question to the database. It finds Maya only if the password matches too.' },
    { label: "maya' --", user: "maya' --", note: "The quote ends the text early, and -- starts a comment in SQL, so the database ignores everything after it, including the password check. It logs in as Maya with no password. The site mixed what you typed (data) with its own instructions (code)." },
    { label: 'The fix', safe: true, note: 'The fix is a prepared statement: the question is written with placeholders (?), and the input is sent separately, always treated as data. Whatever someone types, it can never change the question. CS50 shows the same fix.' },
  ];
  const seen = new Set();
  let finished = false;
  const q = h('div', { class: 'vz-query', 'aria-live': 'polite' }), note = h('p', { class: 'vz-note', text: 'A login form asks the database one question. Tap each input to see the question it builds.' });
  function show(t) {
    if (t.safe) {
      mount(q, 'SELECT * FROM users\nWHERE username = ? AND password = ?\n\n', h('span', { class: 'small muted', text: 'input sent separately: ' }), h('span', { class: 'in', text: "\"maya' --\"" }), h('span', { class: 'small muted', text: ' (just a strange username, so no match)' }));
    } else if (t.user.includes("'")) {
      mount(q, "SELECT * FROM users\nWHERE username = '", h('span', { class: 'bad', text: "maya'" }), ' ', h('span', { class: 'bad', text: '--' }), h('span', { class: 'gone', text: "' AND password = '…'" }));
    } else {
      mount(q, "SELECT * FROM users\nWHERE username = '", h('span', { class: 'in', text: t.user }), "' AND password = '", h('span', { class: 'in', text: '••••••' }), "'");
    }
    note.textContent = t.note;
  }
  const tabs = TRIES.map((t, k) => h('button', { class: 'vz-tab', type: 'button', 'data-go': '1', onclick: () => {
    seen.add(k); tabs.forEach((b, j) => { b.classList.toggle('on', j === k); b.classList.toggle('seen', seen.has(j)); });
    show(t);
    if (seen.size === TRIES.length && !finished) { finished = true; done(); }
  } }, t.label));
  mount(q, h('span', { class: 'muted', text: 'Username:  ' }), h('span', { class: 'in', text: '(tap an input below)' }));
  mount(host, q, h('div', { class: 'vz-tabs' }, tabs), note);
};

/* Display filters, the way Wireshark uses them: a capture is noisy, a filter shows only what you ask for. */
VIZ.filter = (host, done) => {
  const ROWS = [
    ['1', '192.168.1.20', '192.168.1.1', 'DNS', 'Standard query A www.example.com'],
    ['2', '192.168.1.1', '192.168.1.20', 'DNS', 'Standard query response A 192.0.2.10'],
    ['3', '192.168.1.20', '192.0.2.10', 'TCP', '51544 → 443 [SYN]'],
    ['4', '192.0.2.10', '192.168.1.20', 'TCP', '443 → 51544 [SYN, ACK]'],
    ['5', '192.168.1.20', '192.0.2.10', 'TCP', '51544 → 443 [ACK]'],
    ['6', '192.168.1.20', '192.0.2.10', 'TLSv1.3', 'Client Hello'],
    ['7', '192.168.1.20', '198.51.100.5', 'HTTP', 'GET /status HTTP/1.1'],
    ['8', '198.51.100.5', '192.168.1.20', 'HTTP', 'HTTP/1.1 200 OK'],
    ['9', '192.168.1.20', '192.168.1.255', 'UDP', '57621 → 57621 Len=44'],
  ];
  const FILTERS = [
    { f: 'dns', test: r => r[3] === 'DNS', note: 'dns shows only name lookups: your computer asked where www.example.com is, and got 192.0.2.10.' },
    { f: 'tcp.port == 443', test: r => /\b443\b/.test(r[4]), note: 'tcp.port == 443 shows the conversation with a secure website: the three-part handshake, then TLS starting. After the Client Hello, the contents are encrypted.' },
    { f: 'http', test: r => r[3] === 'HTTP', note: 'http shows plain, unencrypted web traffic. You can read every word of it, and so can anyone else on the network. That is why HTTPS matters.' },
  ];
  const seen = new Set();
  let finished = false;
  const rows = ROWS.map(r => h('tr', {}, r.map(c => h('td', { text: c }))));
  const bar = h('div', { class: 'vz-query', text: 'Filter: (none)  ·  showing all ' + ROWS.length + ' packets' });
  const note = h('p', { class: 'vz-note', text: 'This is a short capture from your own computer, laid out the way Wireshark shows it. Real captures have thousands of lines. Tap a filter.' });
  const tabs = FILTERS.map((F, k) => h('button', { class: 'vz-tab', type: 'button', 'data-go': '1', onclick: () => {
    seen.add(k); tabs.forEach((b, j) => { b.classList.toggle('on', j === k); b.classList.toggle('seen', seen.has(j)); });
    let n = 0; rows.forEach((tr, j) => { const hit = F.test(ROWS[j]); tr.classList.toggle('hide', !hit); if (hit) n++; });
    bar.textContent = 'Filter: ' + F.f + '  ·  showing ' + n + ' of ' + ROWS.length;
    note.textContent = F.note;
    if (seen.size === FILTERS.length && !finished) { finished = true; done(); }
  } }, h('span', { style: 'font-family:var(--mono)', text: F.f })));
  mount(host, bar, h('div', { class: 'vz-tabs' }, tabs),
    h('div', { class: 'vz-table-wrap' }, h('table', { class: 'vz-table' }, h('thead', {}, h('tr', {}, ['No.', 'Source', 'Destination', 'Protocol', 'Info'].map(t => h('th', { text: t })))), h('tbody', {}, rows))), note);
};

/* Hashing: a site should store a fingerprint of your password, never the password. One letter changes everything. */
VIZ.hash = (host, done) => {
  const TRY = ['sunshine', 'Sunshine', 'sunshine1'];
  const seen = new Set();
  let finished = false;
  const out = h('div', { class: 'stack-s' }), note = h('p', { class: 'vz-note', text: 'A hash turns any text into a fixed-length fingerprint. The same input always gives the same fingerprint, and you cannot run it backwards. Tap each password.' });
  async function sha(t) {
    if (!(window.crypto && crypto.subtle)) return '(this browser cannot compute SHA-256 here)';
    const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t));
    return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  }
  const tabs = TRY.map((t, k) => h('button', { class: 'vz-tab', type: 'button', 'data-go': '1', onclick: async () => {
    seen.add(k); tabs.forEach((b, j) => { b.classList.toggle('on', j === k); b.classList.toggle('seen', seen.has(j)); });
    const hx = await sha(t);
    mount(out, h('p', { class: 'vz-big', style: 'font-size:20px', text: t }), h('p', { class: 'vz-hash' }, 'SHA-256  ', h('b', { text: hx.slice(0, 16) }), hx.slice(16)));
    note.textContent = k === 0 ? 'That is the fingerprint of sunshine. A site keeps this, not your password. When you log in, it hashes what you typed and compares fingerprints.'
      : k === 1 ? 'One capital letter, and the whole fingerprint is different. Nothing about the old one helps you guess the new one.'
      : 'Same again. Real sites also use a slow hash made for passwords and add a random salt to each one, so a list of stolen fingerprints is much harder to crack.';
    if (seen.size === TRY.length && !finished) { finished = true; done(); }
  } }, t));
  mount(host, h('div', { class: 'vz-tabs' }, tabs), out, note);
};
