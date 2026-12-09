#!/usr/bin/env python3
"""Build the Play Store bundle (.aab) and a test APK for one DUET STEM app, with the whole web app inside.
Usage: build_android.py <app> [versionCode] [versionName]
The DUET STEM LMS app ('lms') carries the LMS front end only (no lesson media): LMS_SRC = the deployed LMS front end
(default /tmp/claude-0/kits/out/lms); files only on the live site come from https://duetpower.in/lms/ (lms_mirror.py).
DUET_OUT: where the .aab / .apk go (default /root/work/android-out)."""
import json, os, shutil, subprocess, sys
from PIL import Image, ImageDraw, ImageFont
REPO = os.environ.get('DUET_REPO', '/home/claude/duet-lms-media');  # DUET_REPO: build from a clean copy of the published site
R = os.path.dirname(os.path.abspath(__file__)); OUT = os.environ.get('DUET_OUT', '/root/work/android-out')
APPS = {
  'science': dict(id='in.duetpower.stem.sciencelab', name='Science Lab 360', icon=(('/root/work/sci_art/DUET-ScienceLab360-icon.png') if os.path.exists('/root/work/sci_art/DUET-ScienceLab360-icon.png') else REPO + '/science/icons/icon-512.png'), fit=0.70, bg='#0d1118', emblem=True, icon_bg='#0F3460'),  # Google Play (Dec 2026): the official emblem on the app's blue
  # Google Play (Dec 2026): Human Body 360, Solar System 360 and Drone Simulator take no lab files from the website
  # (updates=False: what is in the AAB is what reviewers and users get); the Drone Simulator has no camera permission at
  # all (camera=False, owner's rule: it never uses the camera)
  # exclude: files of the website that are not put into the Android app – Human Body 360's eight machine-translated
  # languages (the app offers English, हिंदी and Hinglish), and ten landing photos of Solar System 360 whose licences do
  # not allow commercial use (JAXA, ESA Standard Licence, Soviet mission data; space/index.html leaves them out too)
  'body':    dict(id='in.duetpower.stem.humanbody', name='Human Body 360', icon=REPO + '/body/icons/icon-512.png', fit=1.0, bg='#0b0f17', updates=False, exclude=('i18n/',)),
  'space':   dict(id='in.duetpower.stem.solarsystem', name='Solar System 360', icon=REPO + '/space/icons/maskable-512.png', fit=1.0, bg='#05060c', updates=False,
                  exclude=tuple(f'img/land/{n}.jpg' for n in ('hayabusa2-2', 'hayabusa2-3', 'hayabusa2-4', 'slim-3', 'philae-1', 'philae-2', 'venera-9-1', 'venera-9-1-t', 'venera-9-2', 'venera-9-2-t', 'venera-13-1', 'venera-13-1-t', 'venera-13-2', 'venera-13-2-t')) + ('img/venus/venera-13-surface.jpg', 'img/venus/thumbs/venera-13-surface.jpg')),
  'drone':   dict(id='in.duetpower.stem.dronesim', name='Drone Simulator', icon=REPO + '/drone/icons/maskable-512.png', fit=1.0, bg='#0b0f17', updates=False, camera=False),
  # Maths Lab 360 runs the Science Lab's code: inside the app the files sit at app/science/ and app/maths/ as on the website
  # Robotics Lab 360 is signed with the same upload key as every other DUET app (Nov 2026: a build of 20 Nov used a separate
  # key, which made 1.0.8 unable to replace 1.0.11 on panels and phones; 1.0.12 returns to the common key)
  # Google Play (Dec 2026): the launcher icon is the official logo's emblem on the app's own colour (emblem=True,
  # icon_bg), the same as the Play Store icon; the app's background colour (bg) is unchanged
  'robotics': dict(id='in.duetpower.stem.roboticslab', name='Robotics Lab 360', icon=REPO + '/robotics/icons/maskable-512.png', fit=1.0, bg='#0b0f17', emblem=True, icon_bg='#0E3A2F'),
  'maths':   dict(id='in.duetpower.stem.mathslab', name='Maths Lab 360', icon=REPO + '/maths/icons/icon-512.png', fit=1.0, bg='#0d1118', updates=False, emblem=True, icon_bg='#5C1F33'),  # Play: the emblem on Maths maroon
  # the one-subject labs run the Science Lab's code too (their pages have <base href="../science/">), laid out like Maths
  'physics':   dict(id='in.duetpower.stem.physicslab', name='Physics Lab 360', icon=REPO + '/physics/icons/icon-512.png', fit=1.0, bg='#0d1118', updates=False, emblem=True, icon_bg='#3B1E5E'),  # Play: the emblem on Physics purple
  'chemistry': dict(id='in.duetpower.stem.chemistrylab', name='Chemistry Lab 360', icon=REPO + '/chemistry/icons/icon-512.png', fit=1.0, bg='#0d1118', updates=False, emblem=True, icon_bg='#0B4A57'),  # Play: the emblem on Chemistry teal
  'biology':   dict(id='in.duetpower.stem.biologylab', name='Biology Lab 360', icon=REPO + '/biology/icons/icon-512.png', fit=1.0, bg='#0d1118', updates=False, emblem=True, icon_bg='#2E5E2A'),  # Play: the emblem on Biology green
  # the DUET STEM LMS: the live LMS (duetpower.in/lms) with offline lessons; portrait on phones, landscape on panels
  'lms':     dict(id='in.duetpower.stem.lms', name='DUET STEM LMS', icon=None, fit=1.0, bg='#1B2A41', lms=True),
  # DUET Jugnu (Google Play, Dec 2026; Build 27): the files of a built duetblox-platform – DUET_JUGNU_PACK = the out folder
  # of its tools/android/app-pack.mjs (duetblox/… + app-pack.json, every file checked here against its SHA-256) – served
  # at /duetblox/ as on the website (webRoot). updates=False: like the labs, what is in the AAB is what users get (Jugnu's
  # pages are not in this repository's GitHub Pages). The free demo and the DUET STEM school code are inside the pages
  # (duetblox-platform src/app-gate, app id "jugnu"). netAllow: the page reaches no website but the code register
  # (NetRule.java); io: Android's file picker, "save to" screen and print screen (no storage permission). The camera
  # (image and pose training) is asked for only when the student uses it; no microphone permission. Phones turn freely.
  'jugnu':   dict(id='in.duetpower.stem.jugnu', name='DUET Jugnu', icon=None, fit=1.0, bg='#f7f9f6', updates=False, emblem=True, icon_bg='#146956',
                  jugnu=True, webRoot='/duetblox/', netAllow='script.google.com,script.googleusercontent.com', io=True, orientation='fullUser'),
}
# the 3D / 360° viewer libraries the LMS loads from public CDNs (three.js and its loaders, Pannellum; MIT licences): the
# build reads their exact addresses from the bundled front end, so the copies inside the app are always the ones this
# front end loads (LmsCore.isViewerLib is the same pattern). A newer one a later web update loads is kept by the app the
# first time it is loaded online.
import re
VIEWER_LIB = re.compile(r'https://(?:cdnjs\.cloudflare\.com/ajax/libs/(?:three\.js|pannellum)/[A-Za-z0-9._-]+/[A-Za-z0-9._/-]+\.(?:js|css)'
                        r'|cdn\.jsdelivr\.net/npm/three@[A-Za-z0-9._-]+/examples/js/[A-Za-z0-9._/-]+\.js)(?![A-Za-z0-9._/-])')
def viewer_libs(front):
    found = set()
    for root, _, names in os.walk(front):
        for n in names:
            if n.rsplit('.', 1)[-1] in ('js', 'html', 'css'):
                found.update(VIEWER_LIB.findall(open(os.path.join(root, n), encoding='utf-8', errors='replace').read()))
    return sorted(u for u in found if '..' not in u)

# the official DUET STEM logo exactly as supplied ("DUET" + the orange circle with flask, DNA and atoms + "STEM"; light text)
LOGO = REPO + '/robotics/brand/duet-stem-logo-light.png'

def emblem():
    """the emblem of the official logo (the orange circle with flask, DNA and atoms), cut out of the supplied file as it is:
    not redrawn, not recoloured; only the square around the circle is kept (the guard below fails the build if any
    lettering would come with it)"""
    im = Image.open(LOGO).convert('RGBA'); W, H = im.size; px = im.load()
    orange = lambda p: p[3] > 100 and p[0] > 200 and 60 < p[1] < 170 and p[2] < 90
    pts = [(x, y) for y in range(H) for x in range(W) if orange(px[x, y])]
    if not pts: sys.exit('no orange emblem in ' + LOGO)
    x0, x1 = min(p[0] for p in pts), max(p[0] for p in pts); y0, y1 = min(p[1] for p in pts), max(p[1] for p in pts)
    cx, cy, r = (x0 + x1) / 2, (y0 + y1) / 2, max(x1 - x0, y1 - y0) / 2 + 6
    box = (round(cx - r), round(cy - r), round(cx + r), round(cy + r)); em = im.crop(box)
    b = em.tobytes()
    for p in (b[i:i + 4] for i in range(0, len(b), 4)):   # the lettering is cream (r, g, b nearly equal); the emblem is only orange (and its soft edge)
        if p[3] > 16 and not (p[0] > 150 and p[0] - p[2] > 90): sys.exit('the emblem crop %s would take lettering with it' % (box,))
    return em

# the official DUET STEM logo with dark letters, exactly as on duetstem.com (brand/SOURCE.txt). Google Play, owner's
# decision 8 Dec 2026: every DUET app icon is this full logo on white (not the emblem on the app's colour)
LOGO_DARK = REPO + '/brand/duet-stem-logo-dark.png'

def logo_icon(n, frac):
    """an n × n white square with the whole dark-letter logo in the middle, frac of the width wide (scaled evenly only)"""
    im = Image.new('RGBA', (n, n), (255, 255, 255, 255)); lg = Image.open(LOGO_DARK).convert('RGBA')
    w = round(n * frac); h = round(lg.size[1] * w / lg.size[0])
    im.alpha_composite(lg.resize((w, h), Image.LANCZOS), ((n - w) // 2, (n - h) // 2))
    return im

def lms_icon(path, frac=0.60):
    # the LMS icon (and every app with emblem=True): the official logo's emblem, scaled evenly, inside the adaptive-icon safe zone (66 of 108 dp) of a
    # transparent square; icons() puts it on the app's background colour
    n = 1024; im = Image.new('RGBA', (n, n), (0, 0, 0, 0)); s = int(n * frac)
    im.alpha_composite(emblem().resize((s, s), Image.LANCZOS), ((n - s) // 2, (n - s) // 2))
    os.makedirs(os.path.dirname(path), exist_ok=True); im.save(path)
    return path

def content_lms(dst):
    """the LMS front end (lms_mirror.py), the app's page layer and the viewer libraries"""
    sys.path.insert(0, R); import lms_mirror
    src = os.environ.get('LMS_SRC', '/tmp/claude-0/kits/out/lms'); cache = os.environ.get('LMS_CACHE', os.path.join(OUT, 'lms', 'live-cache'))
    man = lms_mirror.mirror(src, dst + '/app', cache)
    libs = viewer_libs(dst + '/app')
    if not libs: sys.exit('no 3D / 360 viewer library found in the LMS front end: check VIEWER_LIB')
    # text files are kept gzip-packed inside the install (an install keeps assets as they are: 34 MB → about 12 MB);
    # LmsServer unpacks them while serving
    import gzip
    for root, _, names in os.walk(dst + '/app'):
        for n in names:
            f = os.path.join(root, n)
            if n != 'offline.json' and n != 'index.html' and n.rsplit('.', 1)[-1] in ('json', 'js', 'css', 'svg', 'txt', 'ttf') and os.path.getsize(f) > 16384:
                with open(f, 'rb') as i, gzip.GzipFile(f + '.gz', 'wb', 9, mtime=0) as o: shutil.copyfileobj(i, o)
                os.remove(f)
    os.makedirs(dst + '/shell/lib', exist_ok=True)
    shutil.copy2(os.path.join(R, 'lms/web/duet-app.js'), dst + '/shell/duet-app.js')
    import urllib.request, hashlib
    tsv = []
    for u in libs:
        n = hashlib.sha1(u.encode()).hexdigest()[:10] + '-' + u.rsplit('/', 1)[-1]     # two versions never share a name
        c = os.path.join(cache, 'lib', n)
        if not os.path.exists(c):
            os.makedirs(os.path.dirname(c), exist_ok=True)
            with urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'DUET-STEM-LMS-app-build'}), timeout=60) as r: open(c, 'wb').write(r.read())
        shutil.copy2(c, dst + '/shell/lib/' + n); tsv.append(u + '\t' + 'shell/lib/' + n)
    open(dst + '/shell/lib/libs.tsv', 'w').write('\n'.join(tsv) + '\n')
    print('viewer libraries from the front end:', ', '.join(u.split('/')[-1] + ' (' + u.split('/')[-2] + ')' for u in libs))
    # the file list for the server (public_html/lms/offline.json): the installed apps update their copy from it
    os.makedirs(os.path.join(OUT, 'lms', 'server'), exist_ok=True); shutil.copy2(dst + '/app/offline.json', os.path.join(OUT, 'lms', 'server', 'offline.json'))
    return man
DENS = {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}

def icons(c):
    """the launcher icon of every app: the full DUET STEM logo, dark letters on white (logo_icon), 43 % of the 108 dp
    canvas = about 64 % of the round icon a launcher shows (72 dp), as in the owner's approved preview, well inside the
    adaptive icon's safe zone (a circle of 66 dp); the legacy square icon and, cut round, the legacy round icon show the
    logo at 64 % of their width, the same look. No monochrome (themed) layer. (c['icon'] and the app's colour are only for the TV
    banner now.)"""
    res = os.path.join(R, 'app/src/main/res')
    for d in os.listdir(res):
        if d.startswith('mipmap'): shutil.rmtree(os.path.join(res, d))
    for d, k in DENS.items():
        n = int(108 * k); bg = logo_icon(n, 0.43); m = int(48 * k)
        os.makedirs(f'{res}/mipmap-{d}', exist_ok=True); bg.convert('RGB').save(f'{res}/mipmap-{d}/ic_launcher_bg.png')
        leg = logo_icon(m, 0.64); leg.convert('RGB').save(f'{res}/mipmap-{d}/ic_launcher.png')  # legacy icons show all of it: the same look
        mask = Image.new('L', (m, m), 0); ImageDraw.Draw(mask).ellipse((0, 0, m - 1, m - 1), fill=255)
        rd = leg.copy(); rd.putalpha(mask); rd.save(f'{res}/mipmap-{d}/ic_launcher_round.png')
    os.makedirs(f'{res}/mipmap-anydpi-v26', exist_ok=True)
    for nm in ('ic_launcher', 'ic_launcher_round'):
        open(f'{res}/mipmap-anydpi-v26/{nm}.xml', 'w').write('<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n  <background android:drawable="@mipmap/ic_launcher_bg" />\n  <foreground android:drawable="@android:color/transparent" />\n</adaptive-icon>\n')

def banner(c):
    # 320 x 180 TV banner: the icon on the left, the app's name on the right
    res = os.path.join(R, 'app/src/main/res/drawable-xhdpi'); os.makedirs(res, exist_ok=True)
    b = Image.new('RGBA', (320, 180), c.get('icon_bg', c['bg'])); im = Image.open(c['icon']).convert('RGBA').resize((120, 120), Image.LANCZOS)
    b.alpha_composite(im, (20, 30)); d = ImageDraw.Draw(b)
    try: f1 = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 22); f2 = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 15)
    except Exception: f1 = f2 = ImageFont.load_default()
    lines = []  # wrap the name into the 156 px beside the icon
    for w in c['name'].split():
        t = (lines[-1] + ' ' + w) if lines else w
        if lines and d.textlength(t, font=f1) <= 156: lines[-1] = t
        else: lines.append(w)
    y = 90 - 14 * len(lines) - 8
    for ln in lines: d.text((152, y), ln, font=f1, fill='#ffffff'); y += 28
    d.text((152, y + 4), 'DUET STEM', font=f2, fill='#9fb3c8')
    b.convert('RGB').save(f'{res}/tv_banner.png')

def content_jugnu(dst):
    """DUET Jugnu: every file of the app pack (duetblox-platform tools/android/app-pack.mjs), checked against its SHA-256"""
    import hashlib
    src = os.environ.get('DUET_JUGNU_PACK') or sys.exit('DUET_JUGNU_PACK: the out folder of duetblox-platform tools/android/app-pack.mjs')
    pack = json.load(open(os.path.join(src, 'app-pack.json'))); files = {}
    if pack.get('format') != 'duet-jugnu-app-pack' or pack.get('basePath') != '/duetblox/': sys.exit('not a DUET Jugnu app pack: ' + src)
    for f in pack['files']:
        p = f['path']; s = os.path.join(src, 'duetblox', p)
        if '..' in p.split('/') or p.startswith('/'): sys.exit('bad path in the app pack: ' + p)
        h = hashlib.sha256(open(s, 'rb').read()).hexdigest()
        if os.path.getsize(s) != f['bytes'] or h != f['sha256']: sys.exit('changed since the app pack was made: ' + p)
        os.makedirs(os.path.dirname(f'{dst}/app/{p}'), exist_ok=True)
        try: os.link(s, f'{dst}/app/{p}')          # the same bytes, no second copy on the build disk
        except OSError: shutil.copy2(s, f'{dst}/app/{p}')
        files[p] = [h[:12], f['bytes']]
    man = {'v': 'jugnu-' + pack['version'], 't': 0, 'files': files}
    json.dump(man, open(f'{dst}/app/offline.json', 'w'), separators=(',', ':'))   # the shell's list of what the install carries
    shutil.copy2(f'{REPO}/licences.json', f'{dst}/licences.json')                  # the code list (hashes only) for the first start offline
    return man

def content(app):
    dst = os.path.join(R, 'webcontent/src/main/assets'); shutil.rmtree(dst, ignore_errors=True); os.makedirs(dst + '/app')
    if APPS[app].get('lms'): shutil.rmtree(dst + '/app'); return content_lms(dst)
    if APPS[app].get('jugnu'): return content_jugnu(dst)
    if app in ('maths', 'physics', 'chemistry', 'biology'): return content_maths(dst, app)
    man = json.load(open(f'{REPO}/{app}/offline.json')); ex = APPS[app].get('exclude', ())
    if ex: man['files'] = {p: v for p, v in man['files'].items() if not any(p == e or (e.endswith('/') and p.startswith(e)) for e in ex)}
    for p in man['files']:
        os.makedirs(os.path.dirname(f'{dst}/app/{p}'), exist_ok=True); shutil.copy2(f'{REPO}/{app}/{p}', f'{dst}/app/{p}')
    if ex: json.dump(man, open(f'{dst}/app/offline.json', 'w'), separators=(',', ':'))  # the app's own list: only what it carries
    else: shutil.copy2(f'{REPO}/{app}/offline.json', f'{dst}/app/offline.json')
    shutil.copy2(f'{REPO}/licences.json', f'{dst}/licences.json')
    return man

def content_maths(dst, sub='maths'):
    man = json.load(open(f'{REPO}/{sub}/offline.json')); files = {}
    for p, v in man['files'].items():
        if p.startswith('../science/'): rel = 'science/' + p[len('../science/'):]
        elif p == '../licences.json': continue                  # the licence list goes next to app/ (below)
        elif p.startswith('../'): rel = p[3:]                    # shared places and textures (../maths/places/...)
        else: rel = sub + '/' + p
        src = os.path.normpath(f'{REPO}/{sub}/{p}')
        os.makedirs(os.path.dirname(f'{dst}/app/{rel}'), exist_ok=True); shutil.copy2(src, f'{dst}/app/{rel}'); files[rel] = v
    # the start page opens the maths page (its <base> points at ../science/)
    open(f'{dst}/app/index.html', 'w').write('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
        '<style>html,body{margin:0;background:#0d1118}</style><script>location.replace("' + sub + '/index.html")</script>')
    files['index.html'] = ['start', 0]
    out = {'v': man['v'], 't': man.get('t', 0), 'files': files}
    json.dump(out, open(f'{dst}/app/offline.json', 'w')); shutil.copy2(f'{REPO}/licences.json', f'{dst}/licences.json')
    return out

def content_from(aab):
    """DUET_ASSETS_FROM=<an earlier .aab>: the web files of that build, byte for byte (an icon-only rebuild keeps the
    reviewed content: Google Play, Dec 2026)"""
    import zipfile
    dst = os.path.join(R, 'webcontent/src/main/assets'); shutil.rmtree(dst, ignore_errors=True)
    with zipfile.ZipFile(aab) as z:
        for n in z.namelist():
            if not n.startswith('webcontent/assets/') or n.endswith('/'): continue
            p = os.path.join(dst, n[len('webcontent/assets/'):]); os.makedirs(os.path.dirname(p), exist_ok=True)
            with z.open(n) as i, open(p, 'wb') as o: shutil.copyfileobj(i, o)
    try: return json.load(open(os.path.join(dst, 'app', 'offline.json')))
    except Exception: return {'files': {}}

def main():
    app = sys.argv[1]; vc = sys.argv[2] if len(sys.argv) > 2 else '1'; vn = sys.argv[3] if len(sys.argv) > 3 else '1.0.0'; c = APPS[app]
    if c.get('lms') or c.get('emblem'): c['icon'] = lms_icon(os.path.join(OUT, app, 'icon-1024.png'))
    src_aab = os.environ.get('DUET_ASSETS_FROM')
    if not c.get('lms') and not c.get('jugnu') and not src_aab: subprocess.run(['python3', REPO + '/devtools/offline/build_sw.py', REPO] + (['science', app] if app in ('maths', 'physics', 'chemistry', 'biology') else [app]), check=True)
    man = content_from(src_aab) if src_aab else content(app); icons(c); banner(c)
    extra = 'lms=true\nremoteBase=https://duetpower.in/\n' if c.get('lms') else ''
    open(os.path.join(R, 'app.properties'), 'w').write(f"applicationId={c['id']}\nappName={c['name']}\nappDir={app}\nversionCode={vc}\nversionName={vn}\norientation={c.get('orientation', 'fullUser' if c.get('lms') else 'sensorLandscape')}\nbg={c['bg']}\nupdates={'false' if c.get('updates') is False else 'true'}\n" + ('camera=false\n' if c.get('camera') is False else '') + extra + ''.join(f'{k}={c[k]}\n' for k in ('webRoot', 'netAllow') if c.get(k)) + ('io=true\n' if c.get('io') else '') + (f"keyProps={c['keys']}\n" if c.get('keys') else ''))
    subprocess.run(['/opt/gradle/bin/gradle', '-q', '--no-daemon', ':app:bundleRelease'], cwd=R, check=True)
    od = f'{OUT}/{app}'; os.makedirs(od, exist_ok=True)
    aab = f'{od}/{c["id"]}-{vn}-{vc}.aab'; shutil.copy2(os.path.join(R, 'app/build/outputs/bundle/release/app-release.aab'), aab)
    kprops = c.get('keys', '/root/work/android-keys/upload.properties'); kp = dict(l.strip().split('=', 1) for l in open(kprops) if '=' in l)
    if not os.path.exists('/root/work/bundletool.jar'):  # no bundletool here: the Android Gradle plugin makes the same universal APK from the bundle
        subprocess.run(['/opt/gradle/bin/gradle', '-q', '--no-daemon', ':app:packageReleaseUniversalApk'], cwd=R, check=True)
        apk = f'{od}/{c["id"]}-{vn}-{vc}-test.apk'; shutil.copy2(os.path.join(R, 'app/build/outputs/apk_from_bundle/release/app-release-universal.apk'), apk)
        print(f'{app}: {len(man["files"])} files · aab {os.path.getsize(aab)/1e6:.1f} MB · apk {os.path.getsize(apk)/1e6:.1f} MB\n  {aab}\n  {apk}'); return
    apks = f'{od}/universal.apks'
    if os.path.exists(apks): os.remove(apks)
    r = subprocess.run(['java', '-jar', '/root/work/bundletool.jar', 'build-apks', '--bundle=' + aab, '--output=' + apks, '--mode=universal',
                        '--ks=' + kp['storeFile'], '--ks-key-alias=' + kp['keyAlias'], '--ks-pass=file:' + os.path.join(os.path.dirname(kprops), 'upload.pass'),
                        '--key-pass=file:' + os.path.join(os.path.dirname(kprops), 'upload.pass')], capture_output=True, text=True)
    if r.returncode: print('bundletool failed:', (r.stderr or r.stdout)[-1500:]); sys.exit(1)
    subprocess.run(['unzip', '-o', '-q', apks, 'universal.apk', '-d', od], check=True)
    apk = f'{od}/{c["id"]}-{vn}-{vc}-test.apk'; os.replace(f'{od}/universal.apk', apk); os.remove(apks)
    print(f'{app}: {len(man["files"])} files · aab {os.path.getsize(aab)/1e6:.1f} MB · apk {os.path.getsize(apk)/1e6:.1f} MB\n  {aab}\n  {apk}')

if __name__ == '__main__': main()
