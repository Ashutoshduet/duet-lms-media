"""Hindi narration of the DUET labs (Science, Physics, Chemistry, Biology, Maths) with Google Cloud Text-to-Speech, which
replaces the old Piper Hindi voice (priyamvada, CC BY-NC-SA 4.0 = non-commercial). Run on the owner's computer only.

  node jobs.mjs                                  first: writes jobs.json (every line the labs can say)
  python3 gen_gcloud.py count                    characters a full run would bill (no API call, no charge)
  python3 gen_gcloud.py voices                   the hi-IN voices this key can use (no charge)
  python3 gen_gcloud.py pilot [N]                N sample lines (default 24) to listen to, next to the old Piper clips
  python3 gen_gcloud.py run [--max-chars M]      every Hindi line not re-voiced yet -> science/voice/hi/<key>.mp3

The API key is read from the file DUET_GCLOUD_KEY_FILE (default ~/.duet/gcloud-tts.key; it must not be readable by
others) and is sent only in the X-Goog-Api-Key header. It is never printed, logged or written anywhere else.
The voice is DUET_HI_VOICE (default hi-IN-Chirp3-HD-Kore; check it with "voices"). A run stops before its first call
if it would bill more than --max-chars (default 950,000: inside the 1 million free characters a month of Chirp 3 HD
voices). Re-voiced keys are kept in hi-gcloud-done.json (key -> voice), so a stopped run can simply be started again.
The clips keep the same names (a hash of the screen text) and the same format as before (mono, 22,050 Hz, 24 kbit/s
MP3, DUET_HI_BITRATE to change), so no app code and no voices.json / manifest.json changes."""
import base64, concurrent.futures as cf, json, os, stat, subprocess, sys, tempfile, threading, time, urllib.error, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(os.path.join(HERE, '..', '..'))
OUT = os.path.join(REPO, 'science', 'voice', 'hi')
DONE = os.path.join(HERE, 'hi-gcloud-done.json')
VOICE = os.environ.get('DUET_HI_VOICE', 'hi-IN-Chirp3-HD-Kore')
BITRATE = os.environ.get('DUET_HI_BITRATE', '24k')
KEYFILE = os.path.expanduser(os.environ.get('DUET_GCLOUD_KEY_FILE', '~/.duet/gcloud-tts.key'))
PILOT = os.path.expanduser(os.environ.get('DUET_PILOT_DIR', '~/Downloads/DUET-Quest/voice-pilot'))
API = 'https://texttospeech.googleapis.com/v1'
FREE_CHARS, PRICE_PER_M = 1_000_000, 30.0  # Chirp 3 HD, cloud.google.com/text-to-speech/pricing (Dec 2026)

sys.path.insert(0, HERE)
from speak import speak  # noqa: E402


def hindi_jobs():
    p = os.path.join(HERE, 'jobs.json')
    if not os.path.exists(p): sys.exit('jobs.json is missing: run "node jobs.mjs" in this folder first')
    jobs = [j for j in json.load(open(p, encoding='utf-8')) if j['lang'] == 'hi']
    for j in jobs: j['say'] = speak(j['text'], 'hi')
    return jobs


def load_done():
    return json.load(open(DONE, encoding='utf-8')) if os.path.exists(DONE) else {}


def save_done(d):
    tmp = DONE + '.tmp'; json.dump(d, open(tmp, 'w', encoding='utf-8'), sort_keys=True, indent=0); os.replace(tmp, DONE)


def api_key():
    if not os.path.exists(KEYFILE): sys.exit(f'no key file at {KEYFILE} (set DUET_GCLOUD_KEY_FILE)')
    if os.stat(KEYFILE).st_mode & (stat.S_IRWXG | stat.S_IRWXO): sys.exit(f'{KEYFILE} is readable by others: chmod 600 it first')
    k = open(KEYFILE, encoding='utf-8').read().strip()
    if not k or len(k.split()) != 1: sys.exit('the key file must hold just the API key')
    return k


def call(key, path, body=None, tries=6):
    data = json.dumps(body).encode() if body is not None else None
    for n in range(tries):
        req = urllib.request.Request(API + path, data=data, method='POST' if data else 'GET',
                                     headers={'X-Goog-Api-Key': key, 'Content-Type': 'application/json; charset=utf-8'})
        try:
            with urllib.request.urlopen(req, timeout=60) as r: return json.load(r)
        except urllib.error.HTTPError as e:
            msg = e.read().decode('utf-8', 'replace')[:300]
            if e.code in (429, 500, 502, 503, 504) and n < tries - 1: time.sleep(2 ** n); continue
            raise SystemExit(f'Google said {e.code}: {msg}')  # 400 / 403: bad request, key, billing or API not enabled
        except urllib.error.URLError as e:
            if n < tries - 1: time.sleep(2 ** n); continue
            raise SystemExit(f'network: {e.reason}')


def synth(key, text, out):
    if len(text.encode()) > 4800: raise SystemExit(f'line too long for one request ({len(text.encode())} bytes): {text[:60]}')
    r = call(key, '/text:synthesize', {'input': {'text': text}, 'voice': {'languageCode': 'hi-IN', 'name': VOICE},
                                       'audioConfig': {'audioEncoding': 'MP3', 'sampleRateHertz': 24000}})
    with tempfile.NamedTemporaryFile(suffix='.mp3', delete=False) as tf: tf.write(base64.b64decode(r['audioContent'])); src = tf.name
    try:
        tmp = out + '.part.mp3'
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', src, '-af', 'highpass=f=60,afade=t=in:d=0.03', '-ac', '1',
                        '-ar', '22050', '-b:a', BITRATE, tmp], check=True)
        os.replace(tmp, out)
    finally: os.unlink(src)


def cmd_count():
    jobs = hindi_jobs(); done = load_done()
    todo = [j for j in jobs if done.get(j['key']) != VOICE]
    c = sum(len(j['say']) for j in todo); allc = sum(len(j['say']) for j in jobs)
    print(f'{len(jobs)} Hindi lines, {allc:,} characters in all; still to do with {VOICE}: {len(todo)} lines, {c:,} characters')
    print(f'estimated cost: US${max(0, c - FREE_CHARS) * PRICE_PER_M / 1e6:.2f} if nothing else used the free {FREE_CHARS:,} this month')


def cmd_voices():
    v = call(api_key(), '/voices?languageCode=hi-IN').get('voices', [])
    for x in sorted(v, key=lambda x: x['name']): print(x['name'], x.get('ssmlGender', ''), x.get('naturalSampleRateHertz', ''))
    print(len(v), 'voices;', 'default', VOICE, 'is', 'AVAILABLE' if any(x['name'] == VOICE for x in v) else 'NOT available')


def cmd_pilot(n):
    key = api_key(); jobs = sorted(hindi_jobs(), key=lambda j: j['key'])
    hard = [j for j in jobs if any(c in j['text'] for c in '₂π²⁺⁻°×÷=Ω') or any(ch.isdigit() for ch in j['text'])]
    pick = hard[::max(1, len(hard) // max(1, n // 2))][:n // 2]; seen = {j['key'] for j in pick}
    rest = [j for j in jobs if j['key'] not in seen]
    pick += rest[::max(1, len(rest) // max(1, n - len(pick)))][:n - len(pick)]
    d = os.path.join(PILOT, VOICE); os.makedirs(d, exist_ok=True); lines = []
    for i, j in enumerate(pick, 1):
        synth(key, j['say'], os.path.join(d, f'{i:02d}-new-{j["key"]}.mp3'))
        old = os.path.join(OUT, j['key'] + '.mp3')
        if os.path.exists(old): subprocess.run(['cp', old, os.path.join(d, f'{i:02d}-old-{j["key"]}.mp3')], check=True)
        lines.append(f'{i:02d}  {j["key"]}\n    screen: {j["text"]}\n    said:   {j["say"]}\n')
    open(os.path.join(d, 'pilot.txt'), 'w', encoding='utf-8').write(f'voice {VOICE}, {len(pick)} lines, '
        f'{sum(len(j["say"]) for j in pick)} characters\n\n' + '\n'.join(lines))
    print(f'pilot: {len(pick)} lines in {d} (NN-new = Google, NN-old = the Piper clip it replaces, pilot.txt = the texts)')


def cmd_run(max_chars):
    jobs = hindi_jobs(); done = load_done()
    todo = [j for j in jobs if done.get(j['key']) != VOICE]
    c = sum(len(j['say']) for j in todo)
    print(f'{len(todo)} lines, {c:,} characters with {VOICE}', flush=True)
    if c > max_chars: sys.exit(f'stopped before any call: {c:,} characters is over --max-chars {max_chars:,}')
    key = api_key(); os.makedirs(OUT, exist_ok=True); lock = threading.Lock(); n = [0]; t0 = time.time()

    def one(j):
        synth(key, j['say'], os.path.join(OUT, j['key'] + '.mp3'))
        with lock:
            done[j['key']] = VOICE; n[0] += 1
            if n[0] % 50 == 0: save_done(done); print(f'{n[0]}/{len(todo)} in {time.time() - t0:.0f}s', flush=True)

    ex = cf.ThreadPoolExecutor(4)
    try:
        for f in cf.as_completed([ex.submit(one, j) for j in todo]): f.result()
    except BaseException:
        ex.shutdown(wait=True, cancel_futures=True); raise
    finally: ex.shutdown(wait=True); save_done(done)
    print(f'ALL DONE {n[0]} lines in {time.time() - t0:.0f}s; now run: python3 manifest.py', flush=True)


if __name__ == '__main__':
    a = sys.argv[1:] or ['count']
    if a[0] == 'count': cmd_count()
    elif a[0] == 'voices': cmd_voices()
    elif a[0] == 'pilot': cmd_pilot(int(a[1]) if len(a) > 1 else 24)
    elif a[0] == 'run': cmd_run(int(a[a.index('--max-chars') + 1]) if '--max-chars' in a else 950_000)
    else: sys.exit(__doc__)
