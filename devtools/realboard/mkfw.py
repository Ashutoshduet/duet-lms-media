#!/usr/bin/env python3
"""Copy DUET's live firmware bundles from a DUET Jugnu (duetblox-platform) checkout into robotics/fw/ (Build 22).
usage: python3 devtools/realboard/mkfw.py <duetblox-platform>   (run from the duet-lms-media root)"""
import base64, gzip, hashlib, json, os, sys
src = os.path.join(sys.argv[1], 'public', 'firmware'); out = os.path.join('robotics', 'fw'); os.makedirs(out, exist_ok=True)
for lab, b in [('uno', 'arduino-uno'), ('nano', 'arduino-nano'), ('esp32', 'esp32')]:
    d = json.load(open(os.path.join(src, b + '.json')))
    o = {k: d[k] for k in ['kind', 'version', 'boardId', 'fqbn', 'format', 'source', 'physicalVerified', 'compilerVerified', 'builtAt', 'toolchain', 'sourceSha256']}
    o['origin'] = 'DUET Jugnu (duetblox-platform) public/firmware/%s.json, python-blocks-2 4725cb0, copied unchanged for Robotics Lab 360 (Build 22)%s' % (b, '; the merged image is stored gzip-compressed (gz) and checked against its original sha256 after unpacking' if b == 'esp32' else '')
    files = []
    for f in d['files']:
        raw = base64.b64decode(f['data']); assert hashlib.sha256(raw).hexdigest() == f['sha256'] and len(raw) == f['size']
        files.append({'name': f['name'], 'address': f['address'], 'size': f['size'], 'sha256': f['sha256'], 'gz': base64.b64encode(gzip.compress(raw, 9, mtime=0)).decode()} if b == 'esp32' else dict(f))
    o['files'] = files
    json.dump(o, open(os.path.join(out, lab + '.json'), 'w'), separators=(',', ':'))
    print(lab, os.path.getsize(os.path.join(out, lab + '.json')))
