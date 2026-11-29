/* CODE LAB: runs the learner's Python in a worker, so a loop that never ends
   can be stopped by the page (it terminates this worker and starts a new one). */
importScripts('https://cdn.jsdelivr.net/pyodide/v0.29.5/full/pyodide.js');

const HARNESS = `
import io, json, traceback, contextlib

_CAP = 20000

class _Out(io.StringIO):
    def write(self, s):
        if self.tell() > _CAP:
            raise RuntimeError("Too much output. Is a loop printing forever?")
        return super().write(s)

class _NeedInput(Exception):
    pass

def _exec_user(code, given, inputs, live=False):
    ns = {'__name__': '__main__'}
    ns.update(given or {})
    prints = _Out()      # what print() wrote: this is what gets checked
    screen = _Out()      # prints plus the questions and typed answers: this is what gets shown
    feed = list(inputs or [])
    class Tee:
        def write(self, s):
            prints.write(s); screen.write(s); return len(s)
        def flush(self): pass
    def fake_input(prompt=''):
        if live and not feed:
            screen.write(str(prompt))
            raise _NeedInput(str(prompt))
        v = str(feed.pop(0)) if feed else ''
        screen.write(str(prompt) + v + '\\n')
        return v
    ns['input'] = fake_input
    err = None
    try:
        compiled = compile(code, '<your code>', 'exec')
        with contextlib.redirect_stdout(Tee()):
            exec(compiled, ns)
    except _NeedInput as e:
        err = {'type': 'NeedInput', 'msg': str(e), 'line': None}
    except SyntaxError as e:
        err = {'type': type(e).__name__, 'msg': e.msg or '', 'line': e.lineno}
    except BaseException as e:
        err = _err(e)
    return ns, prints.getvalue(), screen.getvalue(), err

def _err(e):
    line = None
    for fr in traceback.extract_tb(e.__traceback__):
        if fr.filename == '<your code>':
            line = fr.lineno
    return {'type': type(e).__name__, 'msg': str(e), 'line': line}

def _norm(s):
    lines = [l.rstrip() for l in s.replace('\\r', '').split('\\n')]
    while lines and not lines[-1]:
        lines.pop()
    while lines and not lines[0]:
        lines.pop(0)
    return '\\n'.join(lines)

def _run(job_json):
    job = json.loads(job_json)
    code = job.get('code', '')
    trials = job.get('trials') or [{}]
    res = {'ok': True, 'out': '', 'err': None, 'fail': None}
    first_ns = None
    for i, t in enumerate(trials):
        ns, prints, screen, err = _exec_user(code, t.get('given'), t.get('inputs'), job.get('live'))
        if i == 0:
            res['out'] = screen
            first_ns = ns
            first_prints = prints
        if err:
            res['ok'] = False
            res['err'] = err
            if i > 0:
                res['err']['case'] = {'given': t.get('given'), 'inputs': t.get('inputs')}
            return json.dumps(res)
        if 'out' in t and _norm(prints) != _norm(t['out']):
            res['ok'] = False
            res['fail'] = {'want': _norm(t['out']), 'got': _norm(prints),
                           'given': t.get('given'), 'inputs': t.get('inputs'), 'case': i}
            if i > 0:
                res['out'] = screen
            return json.dumps(res)
    check = job.get('check')
    if check:
        first_ns['out'] = first_prints
        try:
            with contextlib.redirect_stdout(io.StringIO()):
                exec(compile(check, '<check>', 'exec'), first_ns)
        except AssertionError as e:
            res['ok'] = False
            res['fail'] = {'msg': str(e) or 'Not quite yet.'}
        except BaseException as e:
            res['ok'] = False
            res['err'] = _err(e)
    return json.dumps(res)
`;

let py = null;
const ready = (async () => {
  py = await loadPyodide();
  py.runPython(HARNESS);
  postMessage({ ready: true });
})().catch(e => postMessage({ ready: false, error: String(e) }));

onmessage = async e => {
  await ready;
  const { id, job } = e.data;
  try {
    py.globals.set('_job_json', JSON.stringify(job));
    const out = py.runPython('_run(_job_json)');
    postMessage({ id, res: JSON.parse(out) });
  } catch (err) {
    postMessage({ id, res: { ok: false, out: '', err: { type: 'Error', msg: String(err), line: null }, fail: null } });
  }
};
