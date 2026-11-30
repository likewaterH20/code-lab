/* CODE LAB: progress that follows the learner between devices (2026-11-29).
   His words: "we need to be able to work from our phones and work from a desktop or laptop",
   then "we have to make it as easy as just choosing your name ... to sync your progress from mobile to desktop".
   He chose name + 4-digit PIN. No email. The service (sync-worker/) keeps each name's progress; a device that signs
   in keeps a token. A device pulls when it opens or comes back to the front, and pushes a moment after each save.
   If two devices both changed things, the progress is merged, never thrown away. */
'use strict';

const SYNC = (() => {
  const API = 'https://codelab-sync.likewater.workers.dev';
  const META = 'cl2.sync';
  let meta = null, timer = null, busy = false, lastOk = 0, lastErr = '', edits = 0, onChange = null;
  const off = () => DEMO || new URLSearchParams(location.search).has('sim');
  const load = () => { try { meta = JSON.parse(localStorage.getItem(META) || 'null'); } catch (e) { meta = null; } if (meta && !meta.token) meta = null; };
  const keep = () => { try { if (meta) localStorage.setItem(META, JSON.stringify(meta)); else localStorage.removeItem(META); } catch (e) { /* storage blocked */ } };
  const tell = () => { if (onChange) onChange(); };
  /* names are shown as typed (capitals and spaces kept), unique ignoring case */
  const showName = n => String(n || '').normalize('NFKC').trim().replace(/\s+/g, ' ');
  const NAME_OK = /^(?=.*\p{Script=Latin})[\p{Script=Latin}0-9 ._'-]{2,24}$/u;
  const nameHelp = 'A name is 2 to 24 letters, numbers or spaces, for example Maya R.';

  /* -------------------------------------------------------------- merging */
  /* two devices changed progress since they last agreed: keep the best of both */
  function merge(a, b) {
    const m = Object.assign(blank(), b, a);
    const keys = (x, y) => [...new Set([...Object.keys(x || {}), ...Object.keys(y || {})])];
    m.pos = {}; for (const k of keys(a.pos, b.pos)) m.pos[k] = Math.max((a.pos || {})[k] || 0, (b.pos || {})[k] || 0);
    m.done = Object.assign({}, b.done, a.done);
    m.cards = {};
    for (const k of keys(a.cards, b.cards)) {
      const x = (a.cards || {})[k], y = (b.cards || {})[k];
      m.cards[k] = !x ? y : !y ? x : ((x.reps || 0) !== (y.reps || 0) ? ((x.reps || 0) > (y.reps || 0) ? x : y) : ((x.last || 0) >= (y.last || 0) ? x : y));
    }
    m.stats = {};
    for (const k of keys(a.stats, b.stats)) { const x = (a.stats || {})[k] || {}, y = (b.stats || {})[k] || {}; m.stats[k] = { r: Math.max(x.r || 0, y.r || 0), m: Math.max(x.m || 0, y.m || 0) }; }
    const seen = new Set(); m.portfolio = [...(b.portfolio || []), ...(a.portfolio || [])].filter(p => { const k = p.at + ':' + p.title; if (seen.has(k)) return false; seen.add(k); return true; }).sort((x, y) => x.at - y.at);
    m.days = [...new Set([...(b.days || []), ...(a.days || [])])].sort();
    m.watched = Object.assign({}, b.watched, a.watched);
    m.skipped = Object.assign({}, b.skipped, a.skipped); for (const k of Object.keys(m.watched)) delete m.skipped[k];
    m.lastRev = Object.assign({}, b.lastRev, a.lastRev);
    m.studio = Object.assign({}, b.studio, a.studio);
    m.certs = Object.assign({}, b.certs, a.certs);
    const lab = new Set(); m.laterLabs = [...(b.laterLabs || []), ...(a.laterLabs || [])].filter(x => { const k = x.join(':'); if (lab.has(k) || m.done[x[0]]) return false; lab.add(k); return true; });
    m.intro = !!(a.intro || b.intro);
    return m;
  }

  /* --------------------------------------------------------------- network */
  async function call(method, path, body, keepalive) {
    const headers = {};
    if (body) headers['Content-Type'] = 'application/json';
    if (meta && meta.token && (path === '/me' || path === '/logout')) headers.Authorization = 'Bearer ' + meta.token;
    const r = await fetch(API + path, { method, keepalive: !!keepalive, headers, body: body ? JSON.stringify(body) : undefined, cache: 'no-store' });
    let j = null; try { j = await r.json(); } catch (e) { /* empty */ }
    return { status: r.status, j };
  }
  const adopt = state => { S = Object.assign(blank(), state); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ignore */ } };
  const OFFLINE = 'Offline. Your progress is safe on this device and will sync when you are back online.';
  /* the sign-in was removed on the server (signed out everywhere): stop quietly, keep the progress here */
  const lost = () => { meta = null; keep(); lastErr = 'You were signed out. Sign in again to keep syncing.'; };

  async function push(keepalive) {
    if (!meta || busy) return;
    busy = true;
    try {
      for (let tries = 0; tries < 3; tries++) {
        const sent = edits;
        const { status, j } = await call('PUT', '/me', { rev: meta.rev, state: S }, keepalive);
        if (status === 200) { meta.rev = j.rev; if (edits === sent) meta.dirty = false; keep(); lastOk = Date.now(); lastErr = ''; break; }
        if (status === 409 && j) { adopt(merge(S, j.state)); meta.rev = j.rev; keep(); continue; }
        if (status === 401) { lost(); break; }
        lastErr = status === 413 ? 'Your progress is too large to sync.' : 'Could not reach the sync service.'; break;
      }
    } catch (e) { lastErr = OFFLINE; }
    busy = false; tell();
  }
  async function pull() {
    if (!meta || busy) return false;
    busy = true; let changed = false;
    try {
      const { status, j } = await call('GET', '/me');
      if (status === 200) {
        if (j.rev > meta.rev) { adopt(meta.dirty ? merge(S, j.state) : j.state); meta.rev = j.rev; keep(); changed = true; }
        lastOk = Date.now(); lastErr = '';
      } else if (status === 401) lost();
    } catch (e) { lastErr = OFFLINE; }
    busy = false;
    if (meta && meta.dirty) await push();
    tell();
    return changed;
  }

  /* ------------------------------------------------------------ public api */
  /* app.js calls this after every save */
  function saved() {
    if (!meta || off()) return;
    edits++; meta.dirty = true; keep();
    clearTimeout(timer); timer = setTimeout(() => push(), 2000);
  }
  const fresh = () => !Object.keys(S.pos).length && !Object.keys(S.done).length && !S.days.length;
  /* a reserved name's one-time claim link: #claim=<secret>&name=<name>. Read once at start, taken out of the address bar
     straight away, and kept only for this tab. */
  const CLAIM = 'cl2.claim';
  function readClaimLink() {
    if (location.hash.indexOf('#claim=') !== 0) return null;
    const q = new URLSearchParams(location.hash.slice(1));
    history.replaceState(null, '', location.pathname + location.search);
    const secret = (q.get('claim') || '').replace(/[^0-9a-f]/g, '');
    if (!secret) return null;
    try { sessionStorage.setItem(CLAIM, secret); } catch (e) { /* ignore */ }
    return q.get('name') || '';
  }
  const claimSecret = () => { try { return sessionStorage.getItem(CLAIM) || ''; } catch (e) { return ''; } };
  /* the list of names to tap */
  async function names() {
    try { const { status, j } = await call('GET', '/names'); return status === 200 ? { ok: true, names: j.names } : { ok: false }; }
    catch (e) { return { ok: false }; }
  }
  function check(name, pin) {
    if (!NAME_OK.test(name)) return nameHelp;
    if (!/^\d{4}$/.test(pin)) return 'Your PIN is 4 numbers.';
    return '';
  }
  /* new name: this device's progress becomes the name's progress */
  async function signup(rawName, pin, claiming) {
    const name = showName(rawName); pin = String(pin || '').trim();
    const bad = check(name, pin); if (bad) return { ok: false, msg: bad };
    let res;
    const body = { name, pin, state: S };
    if (claiming) body.claim = claimSecret();
    try { res = await call('POST', claiming ? '/claim' : '/signup', body); } catch (e) { return { ok: false, msg: 'Could not reach the sync service. Check your connection and try again.' }; }
    if (res.status === 403) return { ok: false, msg: 'This name is reserved. Open the private link its owner was given to set it up.' };
    if (res.status === 409) return { ok: false, taken: true, msg: claiming ? 'That name already has a PIN. Tap it again and sign in.' : 'That name is taken. If it is yours, find it in the list and tap it. If not, pick another name.' };
    if (res.status === 400 && res.j && res.j.error === 'common pin') return { ok: false, msg: 'That PIN is too easy to guess. Pick 4 numbers that are not a pattern, like 1234 or 0000.' };
    if (res.status !== 200) return { ok: false, msg: res.status === 429 ? 'Too many tries. Wait a minute and try again.' : 'Something went wrong. Try again.' };
    meta = { name: res.j.name, token: res.j.token, rev: res.j.rev, dirty: false }; keep(); lastOk = Date.now(); lastErr = '';
    if (claiming) { try { sessionStorage.removeItem(CLAIM); } catch (e) { /* ignore */ } }
    tell();
    return { ok: true };
  }
  /* existing name: bring its progress here, combined with anything already on this device */
  async function login(rawName, pin) {
    const name = showName(rawName); pin = String(pin || '').trim();
    const bad = check(name, pin); if (bad) return { ok: false, msg: bad };
    let res;
    try { res = await call('POST', '/login', { name, pin }); } catch (e) { return { ok: false, msg: 'Could not reach the sync service. Check your connection and try again.' }; }
    const j = res.j || {};
    if (res.status === 404) return { ok: false, msg: 'No one has that name yet.' };
    if (res.status === 409) return { ok: false, unclaimed: true, msg: 'This name has no PIN yet. Set one to make it yours.' };
    if (res.status === 401) return { ok: false, msg: 'That PIN is not right. ' + (j.left === 1 ? '1 try left before a short lock.' : j.left + ' tries left before a short lock.') };
    if (res.status === 423) { const m = Math.max(1, Math.ceil((j.until - Date.now()) / 60000)); return { ok: false, msg: 'Too many wrong PINs. This name is locked for ' + (m >= 120 ? Math.round(m / 60) + ' hours' : m + (m === 1 ? ' minute' : ' minutes')) + '.' }; }
    if (res.status !== 200) return { ok: false, msg: res.status === 429 ? 'Too many tries. Wait a minute and try again.' : 'Something went wrong. Try again.' };
    const mine = fresh();
    adopt(mine ? j.state : merge(S, j.state));
    meta = { name: j.name, token: j.token, rev: j.rev, dirty: !mine }; keep(); lastOk = Date.now(); lastErr = '';
    if (meta.dirty) await push();
    tell();
    return { ok: true, merged: !mine };
  }
  function signOut() {
    if (meta) call('POST', '/logout').catch(() => {});
    meta = null; keep(); clearTimeout(timer); tell();
  }
  const status = () => ({ on: !!meta, name: meta && meta.name, dirty: !!(meta && meta.dirty), lastOk, lastErr });

  /* at start: pull, then keep pulling whenever the tab comes back to the front */
  async function boot(rerender) {
    if (off()) return;
    load();
    if (meta && await pull()) rerender('pulled');
    document.addEventListener('visibilitychange', async () => {
      if (!meta) return;
      if (document.visibilityState === 'hidden') { if (meta.dirty) push(true); return; }
      if (await pull()) rerender('pulled');
    });
    window.addEventListener('online', () => { if (meta) pull().then(c => { if (c) rerender('pulled'); }); });
  }
  const claim = (name, pin) => signup(name, pin, true);
  return { boot, saved, names, signup, claim, login, signOut, status, merge, readClaimLink, hasClaim: () => !!claimSecret(), set onChange(f) { onChange = f; } };
})();
