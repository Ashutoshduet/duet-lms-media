#!/usr/bin/env python3
"""DUET STEM LMS app: the app's own copy of the LMS front end (what https://duetpower.in/lms/ serves to a browser),
and its file list for updates.

usage: lms_mirror.py <LMS build dir> <out dir> [--cache DIR] [--base https://duetpower.in/lms/]

The LMS build dir is the front end as deployed (index.html, assets/, js/, content/). Files the page needs that are only
on the live site (fonts, the diagram text files content/dg.<lang>.json, course and lesson cover pictures) are fetched
from the live site once and kept in the cache dir. Nothing private is copied: no api/, no database, no config.
Writes <out>/offline.json: {"v": version, "t": build time, "files": {path: [sha1 first 12 hex, size]}} – the same
format the other DUET apps use. Put that offline.json at public_html/lms/offline.json and every installed app picks up
the newer LMS front end by itself (only the changed files, on Wi-Fi).
"""
import hashlib, json, os, re, shutil, sys, time, urllib.parse, urllib.request

FRONT = re.compile(r'^(index\.html|assets/[^?#]+|js/[^?#]+|content/[^/?#]+\.json|media/covers/[^?#]+)$')
LANGS = ('en', 'hi', 'hng')


def sha12(b):
    return hashlib.sha1(b).hexdigest()[:12]


def fetch(base, rel, cache):
    """a file of the live front end (kept in the cache); None if the live site does not have it"""
    c = os.path.join(cache, rel)
    if os.path.exists(c):
        return open(c, 'rb').read()
    if os.path.exists(c + '.404'):
        return None
    url = base + urllib.parse.quote(rel)
    try:
        req = urllib.request.Request(url, headers={'User-Agent': 'DUET-STEM-LMS-app-build'})
        with urllib.request.urlopen(req, timeout=60) as r:
            b = r.read()
            if r.status != 200 or (rel.endswith('.json') and b[:1] not in (b'{', b'[')):
                raise ValueError('not a file')
    except Exception:
        os.makedirs(os.path.dirname(c), exist_ok=True); open(c + '.404', 'w').close()
        return None
    os.makedirs(os.path.dirname(c), exist_ok=True); open(c, 'wb').write(b)
    return b


def mirror(src, out, cache, base='https://duetpower.in/lms/'):
    src = os.path.abspath(src); shutil.rmtree(out, ignore_errors=True); os.makedirs(out)
    files = {}
    def put(rel, data):
        p = os.path.join(out, rel); os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'wb').write(data); files[rel] = data
    for root, _, names in os.walk(src):
        for n in names:
            rel = os.path.relpath(os.path.join(root, n), src).replace(os.sep, '/')
            if FRONT.match(rel):
                put(rel, open(os.path.join(root, n), 'rb').read())
    if 'index.html' not in files:
        sys.exit('no index.html in ' + src)
    want = set()
    # what the page itself asks for: <script src> / <link href>, CSS url(...), lazy chunks and scripts named in the JS
    for m in re.finditer(r'(?:src|href)="\./([^"?#]+)', files['index.html'].decode('utf8')):
        want.add(m.group(1))
    for rel, b in list(files.items()):
        if rel.endswith('.css'):
            d = os.path.dirname(rel)
            for m in re.finditer(r'url\(\s*["\']?(?!data:|https?:|#)([^"\')?#]+)', b.decode('utf8', 'replace')):
                want.add(os.path.normpath(os.path.join(d, m.group(1))).replace(os.sep, '/'))
        if rel.endswith('.js'):
            t = b.decode('utf8', 'replace')
            for m in re.finditer(r'"\./([A-Za-z0-9_.-]+\.js)"', t):
                if rel.startswith('assets/'):
                    want.add('assets/' + m.group(1))
            for m in re.finditer(r'["`](js/[A-Za-z0-9_.-]+\.js)', t):
                want.add(m.group(1))
            if 'content/dg.' in t:
                want.update('content/dg.%s.json' % l for l in LANGS)
            if '"media/covers/"' in t:
                # cover pictures: the ids in the bundle's cover maps, the plate ids and the course ids
                ids = set(re.findall(r'"((?:trk|kc)-[a-z0-9-]+|[A-Z]\d{3}-main)"', t))
                for l in LANGS:
                    cj = files.get('content/%s.json' % l)
                    if cj:
                        C = json.loads(cj)
                        ids.update(c['id'] for c in C.get('courses', []))
                        for it in (C.get('plates') or {}).get('items', {}).values():
                            ids.update(p.get('f', '') for p in it.get('pl', []))
                for i in ids:
                    if i:
                        want.add('media/covers/%s.%s' % (i, 'svg' if re.match(r'(trk|kc)-', i) else 'webp'))
    got, miss = 0, 0
    for rel in sorted(want):
        if rel in files or not FRONT.match(rel) or '..' in rel:
            continue
        b = fetch(base, rel, cache)
        if b is None:
            miss += 1; continue
        put(rel, b); got += 1
    man = {'v': '', 't': int(time.time()), 'files': {r: [sha12(b), len(b)] for r, b in sorted(files.items())}}
    man['v'] = sha12(json.dumps(man['files'], sort_keys=True).encode())
    open(os.path.join(out, 'offline.json'), 'w').write(json.dumps(man, separators=(',', ':')))
    print('lms mirror: %d files (%d from the live site, %d not there), %.1f MB, v %s' % (len(files), got, miss, sum(len(b) for b in files.values()) / 1e6, man['v']))
    return man


if __name__ == '__main__':
    a = sys.argv[1:]
    cache = a[a.index('--cache') + 1] if '--cache' in a else os.path.join(os.path.dirname(os.path.abspath(a[1])), 'lms-live-cache')
    base = a[a.index('--base') + 1] if '--base' in a else 'https://duetpower.in/lms/'
    mirror(a[0], a[1], cache, base)
