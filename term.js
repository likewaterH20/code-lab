/* CYBER LAB: a practice Linux terminal.
   A pretend computer that lives in the page. Nothing typed here touches the
   learner's real machine, so it is safe to make mistakes. It knows the
   commands the course teaches (the same ones Ubuntu's official command line
   tutorial starts with), with the same output shape a real Ubuntu terminal
   gives, so what is learned here works there.
   TERM.machine(preset) -> { run(line) -> text, cwd, user, fs, history }
   Every address in the logs comes from the ranges set aside for examples
   (RFC 5737: 192.0.2.x, 198.51.100.x, 203.0.113.x), so no real computer is named. */
'use strict';
const TERM = (() => {
  const HOME = '/home/learner';

  /* ------------------------------------------------------------ files */
  /* a tree written as plain objects: a string is a file, an object is a folder.
     { _f: text, mode, owner, run } is a file with its own settings. */
  function build(tree, owner) {
    const dir = { t: 'd', mode: 0o755, owner, kids: {} };
    for (const [name, v] of Object.entries(tree)) {
      if (name === '_mode') { dir.mode = v; continue; }
      if (name === '_owner') { dir.owner = v; continue; }
      if (typeof v === 'string') dir.kids[name] = { t: 'f', mode: 0o644, owner, text: v };
      else if (v && v._f != null) dir.kids[name] = { t: 'f', mode: v.mode != null ? v.mode : 0o644, owner: v.owner || owner, text: v._f, run: v.run };
      else dir.kids[name] = build(v, v._owner || owner);
    }
    return dir;
  }
  const AUTH_LOG = [
    'Dec  1 08:02:11 lab sshd[811]: Accepted password for learner from 192.168.1.20 port 51122 ssh2',
    'Dec  1 09:15:40 lab sshd[902]: Failed password for root from 203.0.113.7 port 40112 ssh2',
    'Dec  1 09:15:43 lab sshd[902]: Failed password for root from 203.0.113.7 port 40114 ssh2',
    'Dec  1 09:15:47 lab sshd[902]: Failed password for root from 203.0.113.7 port 40116 ssh2',
    'Dec  1 09:16:02 lab sshd[905]: Failed password for admin from 198.51.100.23 port 33410 ssh2',
    'Dec  1 09:16:09 lab sshd[905]: Failed password for root from 203.0.113.7 port 40120 ssh2',
    'Dec  1 11:30:55 lab sshd[1012]: Accepted password for learner from 192.168.1.20 port 51180 ssh2',
    'Dec  1 13:44:21 lab sshd[1100]: Failed password for test from 198.51.100.23 port 33502 ssh2',
    'Dec  1 13:44:30 lab sudo: learner : TTY=pts/0 ; PWD=/home/learner ; USER=root ; COMMAND=/usr/bin/apt update',
  ].join('\n') + '\n';
  const WEB_LOG = [
    '192.168.1.20 - - [01/Dec/2026:10:01:02] "GET / HTTP/1.1" 200 5120',
    '192.168.1.20 - - [01/Dec/2026:10:01:03] "GET /style.css HTTP/1.1" 200 880',
    '203.0.113.7 - - [01/Dec/2026:10:05:44] "GET /admin HTTP/1.1" 404 0',
    '203.0.113.7 - - [01/Dec/2026:10:05:45] "GET /wp-login.php HTTP/1.1" 404 0',
    '203.0.113.7 - - [01/Dec/2026:10:05:46] "GET /.env HTTP/1.1" 404 0',
    '198.51.100.23 - - [01/Dec/2026:10:09:12] "POST /login HTTP/1.1" 401 32',
    '198.51.100.23 - - [01/Dec/2026:10:09:15] "POST /login HTTP/1.1" 401 32',
    '192.168.1.20 - - [01/Dec/2026:10:12:30] "POST /login HTTP/1.1" 200 64',
  ].join('\n') + '\n';
  const PRESETS = {
    lab: () => build({
      home: { learner: {
        'notes.txt': 'Linux keeps everything in files.\nFolders are called directories.\nThe top of everything is /, called root.\n',
        'todo.txt': 'learn ls and cd\nread a log with grep\nmake a script run with chmod\n',
        '.hidden_note': 'Files that start with a dot are hidden. ls -a shows them.\n',
        projects: {
          'scan.sh': { _f: '#!/bin/bash\n# checks my own lab machine only\necho "Checking my lab..."\necho "Done. 3 services found."\n', run: 'Checking my lab...\nDone. 3 services found.' },
          'readme.md': '# My projects\nscan.sh checks my own lab machine.\n',
        },
        logs: { 'auth.log': AUTH_LOG, 'web.log': WEB_LOG },
        documents: { 'report.txt': 'Weekly report\nNo problems found.\n', 'passwords.txt': { _f: 'Never keep passwords in a plain text file.\nUse a password manager.\n', mode: 0o600 } },
      } },
      etc: { _owner: 'root',
        'hostname': 'lab\n',
        'passwd': 'root:x:0:0:root:/root:/bin/bash\nlearner:x:1000:1000:Learner:/home/learner:/bin/bash\n',
        'shadow': { _f: 'root:$y$j9T$...:20000:0:99999:7:::\nlearner:$y$j9T$...:20000:0:99999:7:::\n', mode: 0o640, owner: 'root' },
      },
      var: { _owner: 'root', log: { _owner: 'root', 'syslog': 'Dec  1 08:00:01 lab systemd[1]: Started Daily apt download activities.\n' } },
      tmp: { _mode: 0o777 },
    }, 'root'),
  };
  /* the folders under /home/learner belong to learner, everything else to root */
  function ownHome(fs) {
    const walk = n => { n.owner = 'learner'; if (n.t === 'd') Object.values(n.kids).forEach(walk); };
    walk(fs.kids.home.kids.learner);
    fs.kids.home.kids.learner.mode = 0o750;
    return fs;
  }

  /* ------------------------------------------------------------ paths */
  function norm(path, cwd) {
    if (path === '~' || path.startsWith('~/')) path = HOME + path.slice(1);
    const parts = (path.startsWith('/') ? [] : cwd.split('/').filter(Boolean));
    for (const p of path.split('/')) {
      if (!p || p === '.') continue;
      if (p === '..') parts.pop(); else parts.push(p);
    }
    return '/' + parts.join('/');
  }
  const pretty = (p) => p === HOME ? '~' : p.startsWith(HOME + '/') ? '~' + p.slice(HOME.length) : p;
  const modeStr = n => (n.t === 'd' ? 'd' : '-') + [6, 3, 0].map(sh => { const b = (n.mode >> sh) & 7; return (b & 4 ? 'r' : '-') + (b & 2 ? 'w' : '-') + (b & 1 ? 'x' : '-'); }).join('');

  function machine(preset) {
    const fs = ownHome(PRESETS[preset || 'lab']());
    const M = { cwd: HOME, user: 'learner', history: [], fs, sudoNoted: false };
    const get = p => { let n = fs; for (const part of p.split('/').filter(Boolean)) { if (!n || n.t !== 'd') return null; n = n.kids[part]; } return n || null; };
    const parentOf = p => { const i = p.lastIndexOf('/'); return [i <= 0 ? '/' : p.slice(0, i), p.slice(i + 1)]; };
    /* what this user may do with a node: r, w or x */
    const can = (n, what, user) => {
      if (user === 'root') return what !== 'x' || n.t === 'd' || (n.mode & 0o111) !== 0;
      const bit = { r: 4, w: 2, x: 1 }[what];
      const sh = n.owner === user ? 6 : 0;
      return ((n.mode >> sh) & bit) !== 0;
    };
    M.get = get;

    /* split a line into words, keeping "quoted text" together */
    function words(line) {
      const out = []; let cur = '', q = null, any = false;
      for (const ch of line) {
        if (q) { if (ch === q) q = null; else cur += ch; continue; }
        if (ch === '"' || ch === "'") { q = ch; any = true; continue; }
        if (/\s/.test(ch)) { if (cur || any) out.push(cur); cur = ''; any = false; continue; }
        cur += ch;
      }
      if (cur || any) out.push(cur);
      return out;
    }
    /* split on | outside quotes */
    function pipes(line) {
      const out = []; let cur = '', q = null;
      for (const ch of line) {
        if (q) { if (ch === q) q = null; cur += ch; continue; }
        if (ch === '"' || ch === "'") { q = ch; cur += ch; continue; }
        if (ch === '|') { out.push(cur); cur = ''; continue; }
        cur += ch;
      }
      out.push(cur);
      return out.map(s => s.trim());
    }
    const flagsOf = (args, known) => {
      const flags = new Set(), rest = [];
      for (const a of args) {
        if (/^-[a-zA-Z]+$/.test(a)) for (const c of a.slice(1)) flags.add(c);
        else rest.push(a);
      }
      const bad = [...flags].find(f => !known.includes(f));
      return { flags, rest, bad };
    };
    const readFile = (path, user, cmd) => {
      const p = norm(path, M.cwd), n = get(p);
      if (!n) return { err: cmd + ': ' + path + ': No such file or directory' };
      if (n.t === 'd') return { err: cmd + ': ' + path + ': Is a directory' };
      if (!can(n, 'r', user)) return { err: cmd + ': ' + path + ': Permission denied' };
      return { text: n.text };
    };
    const lines = t => t.replace(/\n$/, '').split('\n');

    const C = {};
    C.help = () => ({ out: 'Commands this practice terminal knows:\n  pwd  ls  cd  cat  head  tail  grep  find  wc  chmod  sudo\n  whoami  id  echo  mkdir  touch  rm  cp  mv  history  clear  man\nRun a script with ./name.sh  ·  Type man and a command name for a short explanation.' });
    C.man = (a) => {
      const MAN = {
        pwd: 'pwd: print working directory. Shows the folder you are in.', ls: 'ls: list what is in a folder. -l shows details like permissions, -a shows hidden files.',
        cd: 'cd: change directory. cd folder goes in, cd .. goes up one, cd ~ goes home.', cat: 'cat: print a whole file.',
        head: 'head: print the first lines of a file. head -n 3 file prints 3.', tail: 'tail: print the last lines of a file. tail -n 3 file prints 3.',
        grep: 'grep: print only the lines that contain a word. -i ignores upper and lower case, -c counts the lines, -v shows the lines that do NOT match, -n numbers them, -r searches a whole folder.',
        find: 'find: search for files by name. find . -name "*.log" finds every file ending in .log, starting here.', wc: 'wc: count. wc -l counts lines.',
        chmod: 'chmod: change who may read, write or run a file. chmod +x file makes it runnable. chmod 600 file lets only the owner read and write it.',
        sudo: 'sudo: run one command as the administrator (root). Use it only when you need to.', whoami: 'whoami: print which user you are.', id: 'id: print your user and your groups.',
        echo: 'echo: print text. echo hi > file writes it into a file.', mkdir: 'mkdir: make a new folder.', touch: 'touch: make a new empty file.',
        rm: 'rm: delete a file. There is no bin to get it back from. rm -r deletes a folder.', cp: 'cp: copy a file.', mv: 'mv: move or rename a file.',
        history: 'history: list the commands you typed.', clear: 'clear: clean the screen.',
      };
      return a[0] && MAN[a[0]] ? { out: MAN[a[0]] } : { err: 'man: try man and a command name, like: man ls' };
    };
    C.pwd = () => ({ out: M.cwd });
    C.whoami = (a, user) => ({ out: user });
    C.id = (a, user) => ({ out: user === 'root' ? 'uid=0(root) gid=0(root) groups=0(root)' : 'uid=1000(learner) gid=1000(learner) groups=1000(learner),27(sudo)' });
    C.hostname = () => ({ out: 'lab' });
    C.clear = () => ({ clear: true });
    C.history = () => ({ out: M.history.map((c, i) => String(i + 1).padStart(5) + '  ' + c).join('\n') });
    C.cd = (a) => {
      const target = norm(a[0] || '~', M.cwd), n = get(target);
      if (!n) return { err: 'cd: ' + a[0] + ': No such file or directory' };
      if (n.t !== 'd') return { err: 'cd: ' + a[0] + ': Not a directory' };
      if (!can(n, 'x', M.user)) return { err: 'cd: ' + a[0] + ': Permission denied' };
      M.cwd = target; return { out: '' };
    };
    C.ls = (a, user) => {
      const { flags, rest, bad } = flagsOf(a, ['l', 'a', 'h']);
      if (bad) return { err: 'ls: invalid option -- \'' + bad + '\'' };
      const targets = rest.length ? rest : ['.'];
      const blocks = [];
      for (const t of targets) {
        const p = norm(t, M.cwd), n = get(p);
        if (!n) { blocks.push({ err: 'ls: cannot access \'' + t + '\': No such file or directory' }); continue; }
        if (n.t === 'd' && !can(n, 'r', user)) { blocks.push({ err: 'ls: cannot open directory \'' + t + '\': Permission denied' }); continue; }
        let items = n.t === 'd' ? Object.entries(n.kids) : [[t, n]];
        if (n.t === 'd' && !flags.has('a')) items = items.filter(([k]) => !k.startsWith('.'));
        items.sort((x, y) => x[0].replace(/^\./, '').localeCompare(y[0].replace(/^\./, '')));
        if (n.t === 'd' && flags.has('a')) items = [['.', n], ['..', n]].concat(items);
        const show = flags.has('l')
          ? (n.t === 'd' ? 'total ' + (items.length * 4) + '\n' : '') + items.map(([k, x]) => modeStr(x) + ' 1 ' + x.owner.padEnd(7) + ' ' + x.owner.padEnd(7) + ' ' + String(x.t === 'd' ? 4096 : x.text.length).padStart(5) + ' Dec  1 09:00 ' + k).join('\n')
          : items.map(([k]) => k).join('  ');
        blocks.push({ out: (targets.length > 1 ? t + ':\n' : '') + show });
      }
      const err = blocks.filter(b => b.err).map(b => b.err).join('\n');
      return { out: blocks.filter(b => b.out != null).map(b => b.out).join('\n\n'), err: err || undefined };
    };
    C.cat = (a, user, stdin) => {
      if (!a.length) return { out: (stdin || '').replace(/\n$/, '') };
      const outs = [], errs = [];
      for (const f of a) { const r = readFile(f, user, 'cat'); if (r.err) errs.push(r.err); else outs.push(r.text.replace(/\n$/, '')); }
      return { out: outs.join('\n'), err: errs.join('\n') || undefined };
    };
    const headTail = which => (a, user, stdin) => {
      let n = 10, rest = [];
      for (let i = 0; i < a.length; i++) {
        if (a[i] === '-n') { n = Number(a[++i]); continue; }
        if (/^-\d+$/.test(a[i])) { n = Number(a[i].slice(1)); continue; }
        if (/^-n\d+$/.test(a[i])) { n = Number(a[i].slice(2)); continue; }
        rest.push(a[i]);
      }
      if (!Number.isFinite(n) || n < 0) return { err: which + ': invalid number of lines' };
      let text = stdin || '';
      if (rest.length) { const r = readFile(rest[0], user, which); if (r.err) return { err: r.err }; text = r.text; }
      const L = lines(text);
      return { out: (which === 'head' ? L.slice(0, n) : L.slice(Math.max(0, L.length - n))).join('\n') };
    };
    C.head = headTail('head'); C.tail = headTail('tail');
    C.grep = (a, user, stdin) => {
      const { flags, rest, bad } = flagsOf(a, ['i', 'n', 'c', 'v', 'r']);
      if (bad) return { err: 'grep: invalid option -- \'' + bad + '\'' };
      if (!rest.length) return { err: 'Usage: grep [-i] [-c] [-v] [-n] WORD [FILE]' };
      const pat = rest[0];
      let re;
      try { re = new RegExp(pat, flags.has('i') ? 'i' : ''); } catch (e) { re = new RegExp(pat.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), flags.has('i') ? 'i' : ''); }
      let sources = [];
      if (rest.length > 1) {
        for (const f of rest.slice(1)) {
          const p = norm(f, M.cwd), n = get(p);
          if (n && n.t === 'd') {
            if (!flags.has('r')) { sources.push({ err: 'grep: ' + f + ': Is a directory' }); continue; }
            const walk = (node, path) => { for (const [k, x] of Object.entries(node.kids)) { const pp = path + '/' + k; if (x.t === 'd') walk(x, pp); else if (can(x, 'r', user)) sources.push({ name: pp.replace(/^\.\//, ''), text: x.text }); else sources.push({ err: 'grep: ' + pp + ': Permission denied' }); } };
            walk(n, f.replace(/\/$/, ''));
          } else { const r = readFile(f, user, 'grep'); sources.push(r.err ? { err: r.err } : { name: f, text: r.text }); }
        }
      } else sources = [{ name: null, text: stdin || '' }];
      const many = sources.filter(s => !s.err).length > 1 || flags.has('r');
      const outs = [], errs = [];
      for (const s of sources) {
        if (s.err) { errs.push(s.err); continue; }
        const hit = lines(s.text).map((l, i) => [l, i + 1]).filter(([l]) => l !== '' && re.test(l) !== flags.has('v'));
        if (flags.has('c')) { outs.push((many ? s.name + ':' : '') + hit.length); continue; }
        for (const [l, i] of hit) outs.push((many ? s.name + ':' : '') + (flags.has('n') ? i + ':' : '') + l);
      }
      return { out: outs.join('\n'), err: errs.join('\n') || undefined };
    };
    C.wc = (a, user, stdin) => {
      const { flags, rest } = flagsOf(a, ['l', 'w', 'c']);
      let text = stdin || '', name = '';
      if (rest.length) { const r = readFile(rest[0], user, 'wc'); if (r.err) return { err: r.err }; text = r.text; name = ' ' + rest[0]; }
      const nl = (text.match(/\n/g) || []).length, nw = (text.match(/\S+/g) || []).length;
      if (flags.has('l')) return { out: nl + name };
      if (flags.has('w')) return { out: nw + name };
      return { out: nl + ' ' + nw + ' ' + text.length + name };
    };
    C.find = (a, user) => {
      let start = '.', name = null, type = null;
      const rest = a.slice();
      if (rest.length && !rest[0].startsWith('-')) start = rest.shift();
      for (let i = 0; i < rest.length; i++) {
        if (rest[i] === '-name' || rest[i] === '-iname') { name = rest[++i]; if (name == null) return { err: 'find: missing argument to `-name\'' }; if (rest[i - 1] === '-iname') name = { i: name }; }
        else if (rest[i] === '-type') type = rest[++i];
        else return { err: 'find: unknown predicate `' + rest[i] + '\'' };
      }
      const root = get(norm(start, M.cwd));
      if (!root) return { err: 'find: \'' + start + '\': No such file or directory' };
      const ci = name && typeof name === 'object';
      const glob = name == null ? null : new RegExp('^' + (ci ? name.i : name).replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$', ci ? 'i' : '');
      const outs = [], errs = [];
      const walk = (n, path, base) => {
        const okType = !type || (type === 'f' && n.t === 'f') || (type === 'd' && n.t === 'd');
        if (okType && (!glob || glob.test(base))) outs.push(path);
        if (n.t === 'd') {
          if (!can(n, 'r', user) || !can(n, 'x', user)) { if (path !== start) errs.push('find: \'' + path + '\': Permission denied'); return; }
          for (const k of Object.keys(n.kids).sort()) walk(n.kids[k], (path === '/' ? '' : path) + '/' + k, k);
        }
      };
      walk(root, start, start.split('/').filter(Boolean).pop() || start);
      return { out: outs.join('\n'), err: errs.join('\n') || undefined };
    };
    C.chmod = (a, user) => {
      if (a.length < 2) return { err: 'chmod: missing operand. Try: chmod +x file' };
      const [how, ...files] = a;
      const errs = [];
      for (const f of files) {
        const n = get(norm(f, M.cwd));
        if (!n) { errs.push('chmod: cannot access \'' + f + '\': No such file or directory'); continue; }
        if (user !== 'root' && n.owner !== user) { errs.push('chmod: changing permissions of \'' + f + '\': Operation not permitted'); continue; }
        if (/^[0-7]{3}$/.test(how)) { n.mode = parseInt(how, 8); continue; }
        const m = /^([ugoa]*)([+-=])([rwx]+)$/.exec(how);
        if (!m) { errs.push('chmod: invalid mode: \'' + how + '\''); continue; }
        const who = m[1] || 'a', bits = [...m[3]].reduce((b, c) => b | { r: 4, w: 2, x: 1 }[c], 0);
        let mask = 0;
        for (const w of who) mask |= { u: bits << 6, g: bits << 3, o: bits, a: (bits << 6) | (bits << 3) | bits }[w];
        if (m[2] === '+') n.mode |= mask; else if (m[2] === '-') n.mode &= ~mask; else n.mode = (n.mode & ~((who.includes('u') || who.includes('a') ? 0o700 : 0) | (who.includes('g') || who.includes('a') ? 0o70 : 0) | (who.includes('o') || who.includes('a') ? 0o7 : 0))) | mask;
      }
      return { out: '', err: errs.join('\n') || undefined };
    };
    const writeAt = (path, text, append, user, cmd) => {
      const p = norm(path, M.cwd), [dp, base] = parentOf(p), d = get(dp);
      if (!d || d.t !== 'd') return cmd + ': ' + path + ': No such file or directory';
      const n = d.kids[base];
      if (n && n.t === 'd') return cmd + ': ' + path + ': Is a directory';
      if (n ? !can(n, 'w', user) : !can(d, 'w', user)) return cmd + ': ' + path + ': Permission denied';
      if (n) n.text = append ? n.text + text : text;
      else d.kids[base] = { t: 'f', mode: 0o664, owner: user, text };
      return null;
    };
    C.echo = (a) => ({ out: a.join(' ') });
    C.touch = (a, user) => {
      const errs = [];
      for (const f of a) { const n = get(norm(f, M.cwd)); if (!n) { const e = writeAt(f, '', true, user, 'touch'); if (e) errs.push(e.replace(/^touch: (.*): /, (_, f) => "touch: cannot touch '" + f + "': ")); } }
      return { out: '', err: errs.join('\n') || undefined };
    };
    C.mkdir = (a, user) => {
      const errs = [];
      for (const f of a.filter(x => x !== '-p')) {
        const p = norm(f, M.cwd), [dp, base] = parentOf(p), d = get(dp);
        if (!d) { errs.push('mkdir: cannot create directory \'' + f + '\': No such file or directory'); continue; }
        if (d.kids[base]) { if (!a.includes('-p')) errs.push('mkdir: cannot create directory \'' + f + '\': File exists'); continue; }
        if (!can(d, 'w', user)) { errs.push('mkdir: cannot create directory \'' + f + '\': Permission denied'); continue; }
        d.kids[base] = { t: 'd', mode: 0o775, owner: user, kids: {} };
      }
      return { out: '', err: errs.join('\n') || undefined };
    };
    C.rm = (a, user) => {
      const { flags, rest } = flagsOf(a, ['r', 'f']);
      const errs = [];
      for (const f of rest) {
        const p = norm(f, M.cwd), [dp, base] = parentOf(p), d = get(dp), n = d && d.kids[base];
        if (!n) { if (!flags.has('f')) errs.push('rm: cannot remove \'' + f + '\': No such file or directory'); continue; }
        if (n.t === 'd' && !flags.has('r')) { errs.push('rm: cannot remove \'' + f + '\': Is a directory'); continue; }
        if (!can(d, 'w', user)) { errs.push('rm: cannot remove \'' + f + '\': Permission denied'); continue; }
        delete d.kids[base];
      }
      return { out: '', err: errs.join('\n') || undefined };
    };
    const copyMove = move => (a, user) => {
      if (a.length !== 2) return { err: (move ? 'mv' : 'cp') + ': needs a file and a place. Try: ' + (move ? 'mv old.txt new.txt' : 'cp notes.txt backup.txt') };
      const sp = norm(a[0], M.cwd), src = get(sp);
      if (!src) return { err: (move ? 'mv' : 'cp') + ': cannot stat \'' + a[0] + '\': No such file or directory' };
      if (src.t === 'd' && !move) return { err: 'cp: -r not specified; omitting directory \'' + a[0] + '\'' };
      let dest = norm(a[1], M.cwd); const dn = get(dest);
      if (dn && dn.t === 'd') dest = dest + '/' + sp.split('/').pop();
      const [dp, base] = parentOf(dest), d = get(dp);
      if (!d || d.t !== 'd') return { err: (move ? 'mv' : 'cp') + ': cannot create \'' + a[1] + '\': No such file or directory' };
      if (!can(d, 'w', user) || (src.t === 'f' && !can(src, 'r', user))) return { err: (move ? 'mv' : 'cp') + ': Permission denied' };
      d.kids[base] = move ? src : JSON.parse(JSON.stringify(Object.assign({}, src, { owner: user })));
      if (move) { const [sdp, sb] = parentOf(sp); delete get(sdp).kids[sb]; }
      return { out: '' };
    };
    C.cp = copyMove(false); C.mv = copyMove(true);
    C.apt = (a, user) => {
      if (user !== 'root') return { err: 'E: Could not open lock file /var/lib/apt/lists/lock - open (13: Permission denied)\nE: Unable to lock directory /var/lib/apt/lists/\nE: Are you root?' };
      if (a[0] === 'update') return { out: 'Hit:1 http://archive.ubuntu.com/ubuntu noble InRelease\nReading package lists... Done\n(Practice terminal: nothing was really downloaded.)' };
      return { err: 'apt: in this practice terminal, only apt update works.' };
    };
    const runScript = (path, user, viaBash) => {
      const n = get(norm(path, M.cwd));
      if (!n) return { err: 'bash: ' + path + ': No such file or directory' };
      if (n.t === 'd') return { err: 'bash: ' + path + ': Is a directory' };
      if (!viaBash && !can(n, 'x', user)) return { err: 'bash: ' + path + ': Permission denied' };
      if (!can(n, 'r', user)) return { err: 'bash: ' + path + ': Permission denied' };
      return { out: n.run != null ? n.run : '' };
    };
    C.bash = (a, user) => a[0] ? runScript(a[0], user, true) : { err: 'bash: this practice terminal runs scripts, like: bash scan.sh' };
    C.sh = C.bash;

    function one(cmdline, user, stdin) {
      const w = words(cmdline);
      if (!w.length) return { out: '' };
      const [cmd, ...args] = w;
      if (cmd === 'sudo') {
        if (!args.length) return { err: 'usage: sudo command' };
        let note = '';
        if (!M.sudoNoted) { M.sudoNoted = true; note = '[sudo] password for learner: (the practice terminal skips this. A real one asks for your password.)\n'; }
        const r = one(args.join(' ').replace(/^(\S+)/, '$1'), 'root', stdin);
        return Object.assign({}, r, { out: note + (r.out || '') });
      }
      if (cmd.startsWith('./') || cmd.startsWith('/') && get(norm(cmd, M.cwd)) && get(norm(cmd, M.cwd)).t === 'f') return runScript(cmd, user, false);
      if (!C[cmd]) {
        const near = Object.keys(C).find(k => k.length > 1 && (k === cmd.toLowerCase() || (Math.abs(k.length - cmd.length) <= 1 && [...k].filter((c, i) => cmd[i] === c).length >= k.length - 1)));
        return { err: cmd + ': command not found' + (near && near !== cmd ? '. Did you mean ' + near + '?' : '. Type help to see what this practice terminal knows.') };
      }
      return C[cmd](args, user, stdin);
    }
    /* run one typed line. Returns { out, err, clear } with pipes and > / >> handled */
    M.run = (line) => {
      line = String(line || '').trim();
      if (!line) return { out: '' };
      M.history.push(line);
      let redirect = null;
      const rm = /\s(>>?)\s*(\S+)\s*$/.exec(line);
      if (rm && !/["'][^"']*>/.test(line.slice(rm.index))) { redirect = { append: rm[1] === '>>', file: rm[2] }; line = line.slice(0, rm.index); }
      let stdin = null, res = { out: '' }, errs = [];
      for (const part of pipes(line)) {
        res = one(part, M.user, stdin);
        if (res.err) errs.push(res.err);
        stdin = res.out != null && res.out !== '' ? res.out + '\n' : '';
      }
      if (redirect) {
        const e = writeAt(redirect.file, stdin || '', redirect.append, line.trim().startsWith('sudo ') ? 'root' : M.user, 'bash');
        if (e) errs.push(e);
        res = Object.assign({}, res, { out: '' });
      }
      return { out: res.out, err: errs.join('\n') || undefined, clear: res.clear };
    };
    M.prompt = () => 'learner@lab:' + pretty(M.cwd) + '$';
    M.mode = path => { const n = get(norm(path, M.cwd)); return n ? modeStr(n) : null; };
    return M;
  }
  return { machine, norm, HOME };
})();
