"""Dry test of gen_gcloud.py run (no Google call, no key, nothing outside a temporary folder): a Hindi clip whose call
fails must never let its old Piper clip be copied into Hinglish, and a run of copies only must not read the key file.
  python3 test_run_copies.py"""
import contextlib, io, json, os, sys, tempfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gen_gcloud as g

def setup(d, ids):
    for L in ('hi', 'hg'):
        os.makedirs(os.path.join(d, 'body', 'audio', L), exist_ok=True)
        for i in ids: open(os.path.join(d, 'body', 'audio', L, i + '.mp3'), 'w').write(f'OLD-PIPER-{L}-{i}')
    jobs = []
    for i in ids: jobs.append(dict(app='body', lang='hi', id=i, key=f'body/hi/{i}', say=f'हिन्दी {i}', text=f'हिन्दी {i}', out=os.path.join(d, 'body', 'audio', 'hi', i + '.mp3')))
    for h in list(jobs): jobs.append(dict(app='body', lang='hg', id=h['id'], key=f"body/hg/{h['id']}", say=h['say'], text=h['text'], copyOf='hi', src_key=h['key'], src_mark=g.done_mark(h), out=h['out'].replace('/hi/', '/hg/')))
    return jobs

def run(d, jobs, langs, fail=()):
    g.DONE = os.path.join(d, 'done.json'); calls = {'key': 0, 'synth': []}
    def api_key(): calls['key'] += 1; return 'fake-key'
    def synth(key, text, out, bitrate=g.BITRATE):
        calls['synth'].append(os.path.basename(out))
        if any(out.endswith(f'/{f}.mp3') for f in fail): raise SystemExit('Google said 500: fake failure')
        open(out, 'w').write('NEW-' + text)
    g.api_key, g.synth = api_key, synth
    g.hindi_jobs = lambda apps, langs_, cp: [j for j in json.loads(json.dumps(jobs)) if j['lang'] in langs_]
    out = io.StringIO(); code = 0
    with contextlib.redirect_stdout(out):
        try: g.cmd_run(10 ** 9, ('body',), langs)
        except SystemExit as e: code = e.code
    return out.getvalue(), code, calls

ok = True
def check(name, cond):
    global ok; ok &= bool(cond); print(('PASS ' if cond else 'FAIL ') + name)

with tempfile.TemporaryDirectory() as d:
    jobs = setup(d, ['a', 'b', 'c']); rd = lambda L, i: open(os.path.join(d, 'body', 'audio', L, i + '.mp3')).read()
    # 1. one hi,hg run where the Hindi call for "b" fails
    log, code, calls = run(d, jobs, ('hi', 'hg'), fail=('b',))
    print(log.strip().replace('\n', '\n   '))
    done = json.load(open(os.path.join(d, 'done.json')))
    check('the run stops with an error after the failed call', code not in (0, None))
    check('hi/b keeps its old clip and is not marked done', rd('hi', 'b') == 'OLD-PIPER-hi-b' and 'body/hi/b' not in done)
    check('hg/b is NOT a copy of the old Piper hi/b (left as it was, not marked done)', rd('hg', 'b') == 'OLD-PIPER-hg-b' and 'body/hg/b' not in done)
    check('every Hindi clip whose call worked was copied into hg after it',
          all(rd('hg', i) == rd('hi', i) and rd('hi', i).startswith('NEW-') and done.get(f'body/hg/{i}', '').startswith(g.VOICE + ' copy-') for i in ('a', 'c') if f'body/hi/{i}' in done))
    import re; w = re.search(r'(\d+) Hinglish copies waiting', log)
    check('the summary counts as waiting every copy whose Hindi clip has no new voice (b included)', w and int(w.group(1)) == sum(1 for i in 'abc' if f'body/hi/{i}' not in done) >= 1)
    # 2. the next run voices b, then copies it
    log2, code2, calls2 = run(d, jobs, ('hi', 'hg'))
    check('the next run makes only what was left and then copies b', rd('hi', 'b') == 'NEW-हिन्दी b' and rd('hg', 'b') == rd('hi', 'b') and code2 in (0, None))
    # 3. a run of copies only does not read the key file
    os.remove(os.path.join(d, 'done.json')); done = {j['key']: g.done_mark(j) for j in jobs if j['lang'] == 'hi'}; g.DONE = os.path.join(d, 'done.json'); g.save_done(done)
    for i in ('a', 'b', 'c'): open(os.path.join(d, 'body', 'audio', 'hg', i + '.mp3'), 'w').write(f'OLD-PIPER-hg-{i}')
    log3, code3, calls3 = run(d, jobs, ('hg',))
    check('a copies-only run never reads the key and makes no call', calls3['key'] == 0 and not calls3['synth'] and all(rd('hg', i) == rd('hi', i) for i in ('a', 'b', 'c')))
print('ALL PASS' if ok else 'SOME FAILED'); sys.exit(0 if ok else 1)
