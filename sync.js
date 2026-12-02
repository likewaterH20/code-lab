/* CODE LAB: progress that follows the learner between devices (2026-11-29/30).
   His words: "we need to be able to work from our phones and work from a desktop or laptop", then "if your signed in
   once you just have to find your name on the app site and click and it brings your to your progress", and finally
   "i want the sign in to be super simple and nothing crazy its only a learning app i want my friends to experience".
   Then "i dont want the user to see nobodies elses name": no list anywhere. Type your name on each device; a new name
   is confirmed once ("Start as ...?"). No PIN, no email. The device then stays signed in,
   pulls when it opens or comes back to the front, and pushes a moment after each save. If two devices both changed
   things, the progress is merged, never thrown away. Service: sync-worker/. */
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
    /* areas (2026-12-02): the Cybersecurity area's progress is merged the same way, and the area in use is kept */
    if (a.cy || b.cy) m.cy = merge(Object.assign(blank(), a.cy || {}), Object.assign(blank(), b.cy || {}));
    m.area = a.area || b.area;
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
  /* the saved object is ROOT (every area), not S (only the area on screen) */
  const adopt = state => { adoptRoot(state); try { localStorage.setItem(KEY, JSON.stringify(ROOT)); } catch (e) { /* ignore */ } };
  const OFFLINE = 'Offline. Your progress is safe on this device and will sync when you are back online.';
  /* the sign-in was removed on the server (signed out everywhere): stop quietly, keep the progress here */
  const lost = () => { meta = null; keep(); lastErr = 'This device was signed out. Type your name in the You tab to keep syncing.'; };

  async function push(keepalive) {
    if (!meta || busy) return;
    busy = true;
    try {
      for (let tries = 0; tries < 3; tries++) {
        const sent = edits;
        const { status, j } = await call('PUT', '/me', { rev: meta.rev, state: ROOT }, keepalive);
        if (status === 200) { meta.rev = j.rev; if (edits === sent) meta.dirty = false; keep(); lastOk = Date.now(); lastErr = ''; break; }
        if (status === 409 && j) { adopt(merge(ROOT, j.state)); meta.rev = j.rev; keep(); continue; }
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
        if (j.rev > meta.rev) { adopt(meta.dirty ? merge(ROOT, j.state) : j.state); meta.rev = j.rev; keep(); changed = true; }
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
  const fresh = () => rootIsNew();
  const NET = 'Could not reach Code Lab. Check your connection and try again.';
  /* add a name: this device's progress becomes that name's progress */
  async function signup(rawName) {
    const name = showName(rawName);
    if (!NAME_OK.test(name)) return { ok: false, msg: nameHelp };
    let res;
    try { res = await call('POST', '/signup', { name, state: ROOT }); } catch (e) { return { ok: false, msg: NET }; }
    if (res.status === 409) return { ok: false, taken: true, msg: 'Someone already uses that name. Try adding a last initial.' };
    if (res.status !== 200) return { ok: false, msg: res.status === 429 ? 'Too many tries. Wait a minute and try again.' : 'Something went wrong. Try again.' };
    meta = { name: res.j.name, token: res.j.token, rev: res.j.rev, dirty: false }; keep(); lastOk = Date.now(); lastErr = '';
    tell();
    return { ok: true };
  }
  /* type your name: bring its progress here, combined with anything already on this device */
  async function open(rawName) {
    if (!NAME_OK.test(showName(rawName))) return { ok: false, msg: nameHelp };
    let res;
    try { res = await call('POST', '/open', { name: showName(rawName) }); } catch (e) { return { ok: false, msg: NET }; }
    if (res.status === 404) return { ok: false, notFound: true, name: showName(rawName) };
    if (res.status !== 200) return { ok: false, msg: res.status === 429 ? 'Too many tries. Wait a minute and try again.' : 'Something went wrong. Try again.' };
    const j = res.j, mine = fresh();
    adopt(mine ? j.state : merge(ROOT, j.state));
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
  return { boot, saved, signup, open, signOut, status, merge, showName, set onChange(f) { onChange = f; } };
})();
