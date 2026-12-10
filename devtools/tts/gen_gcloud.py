"""Hindi (and Hinglish) narration of the DUET apps with Google Cloud Text-to-Speech, which replaces the old Piper Hindi voice
(priyamvada, CC BY-NC-SA 4.0 = non-commercial): the labs (Science, Physics, Chemistry, Biology, Maths: science/voice/hi),
Human Body 360 (body/audio/hi and hg) and Solar System 360 (space/audio/hi and hg). Run on the owner's computer only.

  node jobs.mjs                                  first: writes jobs.json (every line the labs can say)
  node quest_jobs.mjs                            and quest-jobs.json (Human Body 360 and Solar System 360)
  python3 gen_gcloud.py count [--app A] [--lang L] [--body-hg-copy]   characters a full run would bill (no API call, no charge)
  python3 gen_gcloud.py voices                   the hi-IN voices this key can use (no charge)
  python3 gen_gcloud.py pilot [N] [--app A] [--lang L] [--keys K1,K2]   N sample lines (default 24) to listen to, next to the
                                                 old Piper clips (--keys: just those lines; DUET_PILOT_DIR: where)
  python3 gen_gcloud.py run [--max-chars M] [--app A] [--lang L] [--body-hg-copy]   every line not re-voiced yet, over the old clip
--app: science, body or space (several with commas; default all three). --lang: hi or hg (default both; the labs have hi
only). A run can be split by app or language (for example the labs one month and body + space the next, to stay inside
each month's free characters).
--body-hg-copy: every Human Body 360 Hinglish clip becomes a copy of its Hindi clip (no characters), as the labs do. Choose
it after the pilot if the Roman-letter Hinglish sounds poor in the Hindi voice, and give it to every later count and run
(a run without it voices the Roman Hinglish again over the copies, and the other way round).

The API key is read from the file DUET_GCLOUD_KEY_FILE (default ~/.duet/gcloud-tts.key; it must not be readable by
others) and is sent only in the X-Goog-Api-Key header. It is never printed, logged or written anywhere else.
The voice is DUET_HI_VOICE (default hi-IN-Chirp3-HD-Kore; check it with "voices"). A run stops before its first call
if it would bill more than --max-chars (default 950,000: inside the 1 million free characters a month of Chirp 3 HD
voices). Re-voiced keys are kept in hi-gcloud-done.json (key -> voice), so a stopped run can simply be started again.
The clips keep the same names (a hash of the screen text) and the same format as before (mono, 22,050 Hz, 24 kbit/s
MP3, DUET_HI_BITRATE to change), so no app code and no voices.json / manifest.json changes.
Human Body 360 and Solar System 360 keep their clip names (<id>.mp3) and formats (body 24 kbit/s, space 40 kbit/s, mono
22,050 Hz). Human Body 360's Hindi goes through speak.py like the labs'; its Hinglish is the app's own Roman-letter
Hinglish, sent as it is (listen to it in the pilot); Solar System 360's Hindi and Hinglish texts were written in Devanagari
to be spoken (numbers as words) and are sent as they are.
A Human Body 360 Hinglish clip whose words are the Hindi clip's (same text, or a Devanagari Hinglish text, or the same
mp3 today) is a copy of the Hindi clip (no characters); a copy is made only after its Hindi clip has the new voice. Solar System 360's
ui-countdown is said word by word and each word is put on the launch pad's beat (as devtools/tts/space_narrate.py did)."""
import base64, concurrent.futures as cf, hashlib, json, os, re, shutil, stat, subprocess, sys, tempfile, threading, time, urllib.error, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(os.path.join(HERE, '..', '..'))
OUT = os.path.join(REPO, 'science', 'voice', 'hi')
DONE = os.path.join(HERE, 'hi-gcloud-done.json')
VOICE = os.environ.get('DUET_HI_VOICE', 'hi-IN-Chirp3-HD-Kore')
BITRATE = os.environ.get('DUET_HI_BITRATE', '24k')
RATE = float(os.environ.get('DUET_HI_RATE', '0.92'))  # a little slower than Google's normal pace, for class 1-8 (review 9 Dec)
LUFS, PEAK = -16.0, -1.5  # every clip is made this loud (integrated loudness, ITU-R BS.1770) with peaks under -1.5 dBFS
KEYFILE = os.path.expanduser(os.environ.get('DUET_GCLOUD_KEY_FILE', '~/.duet/gcloud-tts.key'))
PILOT = os.path.expanduser(os.environ.get('DUET_PILOT_DIR', '~/Downloads/DUET-Quest/voice-pilot'))
API = 'https://texttospeech.googleapis.com/v1'
FREE_CHARS, PRICE_PER_M = 1_000_000, 30.0  # Chirp 3 HD, cloud.google.com/text-to-speech/pricing (Dec 2026)

sys.path.insert(0, HERE)
from speak import speak  # noqa: E402


APPS = ('science', 'body', 'space')
ONSETS = [0.15 + i for i in range(11)] + [11.4]; TOTAL = 12.617  # Solar System 360's launch pad: a word on each beat


DEVA = '\u0900-\u097F'
MATHS_WORDS = ('प्लस', 'माइनस', 'गुणा', 'बटा', 'बराबर', 'वर्ग', 'घन', 'अनुपात')
# said badly by the voice (reviews 9 Dec): said with a pause; the screen text is unchanged. The voice drops the vowel in
# एटलस, बोलस, ब्रॉन्कस ("atls", "bowls", "bronks") and says हेलो (halo) as "hello": a hyphen keeps the syllables
SAY_FIX = [('जबकि आयो ', 'जबकि आयो, '), ('कैलिस्टो, बृहस्पति', 'कैलिस्टो। बृहस्पति'), ('एटलस', 'एट-लस'), ('ऐटलस', 'ऐट-लस'),
           ('बोलस', 'बो-लस'), ('ब्रॉन्कस', 'ब्रॉन-कस'), ('हेलो कक्षा', 'हे-लो कक्षा'), ('हेलो ऑर्बिट', 'हे-लो ऑर्बिट')]
# Human Body 360's Hinglish, written in Devanagari for the voice (Hindi words in Roman letters are said badly): id -> text
BODY_HG_DEVA = os.path.join(HERE, 'body_hg_deva.json')


def gloss(m):
    """a word explained in brackets, "अस्थि मज्जा (बोन मैरो) में", is said with a pause on both sides; brackets in maths,
    numbers, lists and single letters stay as they are"""
    x = m.group(1).strip()
    if not x or len(x) > 60 or any(c.isdigit() or c in '+,=/' for c in x) or any(w in x for w in MATHS_WORDS) or len(x.replace(' ', '')) < 3: return m.group(0)
    return f', {x},'


def say_fix(t):
    """the last touches to what is sent (every line but the countdown): "10-10" is "10 10" (not "10 minus 10"), a word
    explained in brackets gets pauses, a full stop after Hindi is "।", and the SAY_FIX words"""
    t = re.sub(r'(?<![\d.,])(\d+)-\1(?!\d)', r'\1 \1', t)
    t = re.sub(r'\s*\(([^()]*)\)', gloss, t)
    for a, b in SAY_FIX: t = t.replace(a, b)
    t = re.sub(r',\s*,', ',', t); t = re.sub(r',\s*([।.!?:;])', r'\1', t); t = re.sub(r'^\s*,\s*', '', t)
    t = re.sub(rf'([{DEVA}])\.(?=\s|$)', r'\1।', t)
    return re.sub(r'\s+', ' ', t).strip()


def hindi_jobs(apps=APPS, langs=('hi', 'hg'), body_hg_copy=False):
    """every line to voice: {app, key (the done-list key), say (what is sent), out (the clip), lang, ...}; a copy's say
    is what its Hindi clip says"""
    jobs = []
    if 'science' in apps and 'hi' in langs:
        p = os.path.join(HERE, 'jobs.json')
        if not os.path.exists(p): sys.exit('jobs.json is missing: run "node jobs.mjs" in this folder first')
        for j in json.load(open(p, encoding='utf-8')):
            if j['lang'] != 'hi': continue
            j.update(app='science', say=say_fix(speak(j['text'], 'hi', lab=True)), out=os.path.join(OUT, j['key'] + '.mp3'), bitrate=BITRATE); jobs.append(j)
    if set(apps) & {'body', 'space'}:
        p = os.path.join(HERE, 'quest-jobs.json')
        if not os.path.exists(p): sys.exit('quest-jobs.json is missing: run "node quest_jobs.mjs" in this folder first')
        deva = json.load(open(BODY_HG_DEVA, encoding='utf-8')) if os.path.exists(BODY_HG_DEVA) else {}
        for j in json.load(open(p, encoding='utf-8')):
            if j['app'] not in apps: continue
            if body_hg_copy and j['app'] == 'body' and j['lang'] == 'hg': j['copyOf'] = 'hi'
            j['key'] = f"{j['app']}/{j['lang']}/{j['id']}"; j['out'] = os.path.join(REPO, j['out'])
            # Human Body 360's Hindi goes through speak.py like the labs' (formulas, units, single letters as words);
            # Solar System 360's texts were written to be spoken (numbers as words) and its Hinglish in Body is Roman: as they are
            if j.get('words'): j['words_say'] = list(j['words']); j['say'] = ' '.join(j['words_say'])
            elif j['app'] == 'body' and j['lang'] == 'hg' and j['id'] in deva: j['say'] = say_fix(deva[j['id']])
            else: j['say'] = say_fix(speak(j['text'], 'hi') if j['app'] == 'body' and j['script'] == 'deva' else ' '.join(j['text'].split()))
            jobs.append(j)
        src = {(j['app'], j['id']): j for j in jobs if j['app'] != 'science' and j['lang'] == 'hi'}
        for j in jobs:
            if j.get('copyOf'): h = src[(j['app'], j['id'])]; j['say'] = h['say']; j['src_key'] = h['key']; j['src_mark'] = done_mark(h)
        jobs = [j for j in jobs if j['lang'] in langs]
    return jobs


def done_mark(j):
    """what the done list records for a line: the voice (labs: the key is already a hash of the text), or for Human Body 360
    and Solar System 360 the voice and a hash of what was said (for a copy: what its Hindi clip says), so a changed text
    is voiced again and an edited Hindi text is copied again"""
    if j['app'] == 'science': return VOICE
    return VOICE + (' copy-' if j.get('copyOf') else ' ') + hashlib.sha1(j['say'].encode('utf-8')).hexdigest()[:10]


def chars(j): return 0 if j.get('copyOf') else len(j['say'])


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


def fetch(key, text, wav, rate=RATE):
    """one request: the line as Google says it, saved as 24 kHz mono WAV (no other change)"""
    if len(text.encode()) > 4800: raise SystemExit(f'line too long for one request ({len(text.encode())} bytes): {text[:60]}')
    r = call(key, '/text:synthesize', {'input': {'text': text}, 'voice': {'languageCode': 'hi-IN', 'name': VOICE},
                                       'audioConfig': {'audioEncoding': 'LINEAR16', 'sampleRateHertz': 24000, 'speakingRate': rate}})
    open(wav, 'wb').write(base64.b64decode(r['audioContent']))


def loudness(src, filters=''):
    """integrated loudness (LUFS) and true peak (dBTP) of src after filters, measured by ffmpeg's loudnorm"""
    af = (filters + ',' if filters else '') + 'loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json'
    e = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', src, '-af', af, '-f', 'null', '-'], capture_output=True, text=True).stderr
    m = json.loads(e[e.rindex('{'):e.rindex('}') + 1])
    return float(m['input_i']), float(m['input_tp'])


def gain_to_target(i, tp):
    """the gain (dB) that brings a clip to LUFS; the limiter after it keeps the peaks under PEAK"""
    return 0.0 if i < -70 else max(-20.0, min(20.0, LUFS - i))


LIMIT = f'alimiter=limit={10 ** (PEAK / 20):.3f}:attack=5:release=60:level=0'


def encode(wav, out, bitrate, pre='', gain=None):
    """WAV -> the app's clip: pre filters, the same loudness for every clip (LUFS, peaks limited), mono 22,050 Hz MP3"""
    if gain is None: gain = gain_to_target(*loudness(wav, pre))
    af = (pre + ',' if pre else '') + f'volume={gain:.2f}dB,{LIMIT}'
    tmp = out + '.part.mp3'
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-af', af, '-ac', '1', '-ar', '22050', '-b:a', bitrate, tmp], check=True)
    os.replace(tmp, out)


def synth(key, text, out, bitrate=BITRATE):
    """one narration line; Google now and then sends back silence: asked again (3 tries), never saved silent"""
    pre = 'highpass=f=60,afade=t=in:d=0.03,apad=pad_dur=0.25'  # a quarter second more after the last word (labs review 10 Dec: the end must never sound cut)
    with tempfile.TemporaryDirectory() as d:
        w = os.path.join(d, 'g.wav')
        for n in range(3):
            fetch(key, text, w); i, tp = loudness(w, pre)
            if i > -60: break
        else: raise SystemExit(f'Google sent silence 3 times for: {text[:60]}')
        encode(w, out, bitrate, pre, gain_to_target(i, tp))


TRIM = ('silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.02,areverse,'
        'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.04,areverse')


def duration(f):
    """seconds of audio in f (0 if none)"""
    try: return float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], capture_output=True, text=True).stdout.strip())
    except ValueError: return 0.0


def countdown(key, j, bitrate):
    """the countdown, one word per request, each word on its beat. Google puts 0.3-0.9 s of silence before a word, so
    every word is cut to its speech first (else the beat cuts the word off; a word that comes back silent is asked for
    again); a word longer than its beat is said a little
    faster (never cut); the loudness is measured on the words alone, before the silences between them"""
    with tempfile.TemporaryDirectory() as d:
        ws = []
        for i, w in enumerate(j['words_say'][:len(ONSETS)]):
            g = os.path.join(d, f'{i:02d}.wav'); t = os.path.join(d, f'{i:02d}t.wav')
            for n in range(6):  # Google now and then sends back silence for one short word: ask again (every other time with "!")
                fetch(key, w if n % 2 == 0 else w.rstrip('!।') + '!', g, 1.0)
                subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', g, '-af', TRIM, t], check=True)
                if duration(t) >= 0.12: break
            else: raise SystemExit(f'Google sent silence 6 times for the countdown word {w}')
            room = (ONSETS[i + 1] - ONSETS[i] - 0.10) if i + 1 < len(ONSETS) else TOTAL - ONSETS[i] - 0.10
            L = duration(t)
            if L > room:
                f = os.path.join(d, f'{i:02d}f.wav')
                subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', t, '-af', f'atempo={min(2.0, L / room):.3f}', f], check=True); t = f
            ws.append(t)
        cat = os.path.join(d, 'words.wav')  # the words one after another: their loudness, without the silences
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', *sum((['-i', t] for t in ws), []), '-filter_complex',
                        ''.join(f'[{i}:a]' for i in range(len(ws))) + f'concat=n={len(ws)}:v=0:a=1[o]', '-map', '[o]', cat], check=True)
        gain = gain_to_target(*loudness(cat, 'highpass=f=60'))
        ins, fl = [], []
        for i, t in enumerate(ws):
            ins += ['-i', t]; room = (ONSETS[i + 1] - ONSETS[i] - 0.04) if i + 1 < len(ONSETS) else TOTAL - ONSETS[i]
            fl.append(f'[{i}:a]atrim=end={room:.3f},adelay={int(ONSETS[i] * 1000)}:all=1[w{i}]')
        n = len(fl); fl.append(''.join(f'[w{i}]' for i in range(n)) + f'amix=inputs={n}:normalize=0:duration=longest,apad=whole_dur={TOTAL},atrim=end={TOTAL}[o]')
        mix = os.path.join(d, 'mix.wav')
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', *ins, '-filter_complex', ';'.join(fl), '-map', '[o]', mix], check=True)
        encode(mix, j['out'], bitrate, 'highpass=f=60', gain)


def voice_one(key, j):
    """makes one clip: a copy of the Hindi clip, the countdown, or one request"""
    if j.get('copyOf'):
        src = os.path.join(os.path.dirname(os.path.dirname(j['out'])), j['copyOf'], os.path.basename(j['out']))
        shutil.copyfile(src, j['out'] + '.part'); os.replace(j['out'] + '.part', j['out'])
    elif j.get('words'): countdown(key, j, j.get('bitrate', BITRATE))
    else: synth(key, j['say'], j['out'], j.get('bitrate', BITRATE))


def apps_arg(a):
    v = a[a.index('--app') + 1].split(',') if '--app' in a else list(APPS)
    if not v or any(x not in APPS for x in v): sys.exit(f'--app takes {", ".join(APPS)} (several with commas)')
    return v


def langs_arg(a):
    v = a[a.index('--lang') + 1].split(',') if '--lang' in a else ['hi', 'hg']
    if not v or any(x not in ('hi', 'hg') for x in v): sys.exit('--lang takes hi or hg (or hi,hg)')
    return v


def sel(a):
    """the job filters of the command line"""
    return dict(apps=apps_arg(a), langs=langs_arg(a), body_hg_copy='--body-hg-copy' in a)


def cmd_count(apps=APPS, langs=('hi', 'hg'), body_hg_copy=False):
    jobs = hindi_jobs(apps, langs, body_hg_copy); done = load_done()
    todo = [j for j in jobs if done.get(j['key']) != done_mark(j)]
    print(f'voice {VOICE}' + (' · Human Body 360 Hinglish: copies of the Hindi clips (--body-hg-copy)' if body_hg_copy and 'body' in apps else ''))
    for a in apps:
        for L in ('hi', 'hg'):
            js = [j for j in jobs if j['app'] == a and j['lang'] == L]
            if not js: continue
            cp = sum(1 for j in js if j.get('copyOf')); td = [j for j in todo if j['app'] == a and j['lang'] == L]
            print(f'  {a:8s} {L}: {len(js):5d} clips ({cp} copies of the Hindi clip), {sum(chars(j) for j in js):9,} characters; still to do: {len(td)} clips, {sum(chars(j) for j in td):,} characters')
    c = sum(chars(j) for j in todo); allc = sum(chars(j) for j in jobs)
    print(f'{len(jobs)} clips, {allc:,} characters in all; still to do with {VOICE}: {len(todo)} clips, {c:,} characters')
    print(f'estimated cost: US${max(0, c - FREE_CHARS) * PRICE_PER_M / 1e6:.2f} if nothing else used the free {FREE_CHARS:,} this month')
    if 'body' in apps and 'hg' in langs:  # both ways for Human Body 360's Hinglish, to choose after the pilot
        for way, cp in (('Roman Hinglish voiced', False), ('--body-hg-copy (all copies)', True)):
            js = hindi_jobs(apps, langs, cp); bh = [j for j in js if j['app'] == 'body' and j['lang'] == 'hg']
            print(f'  if {way}: body hg {sum(chars(j) for j in bh):,} characters ({sum(1 for j in bh if j.get("copyOf"))} copies); all asked for: {sum(chars(j) for j in js):,} characters')


def cmd_voices():
    v = call(api_key(), '/voices?languageCode=hi-IN').get('voices', [])
    for x in sorted(v, key=lambda x: x['name']): print(x['name'], x.get('ssmlGender', ''), x.get('naturalSampleRateHertz', ''))
    print(len(v), 'voices;', 'default', VOICE, 'is', 'AVAILABLE' if any(x['name'] == VOICE for x in v) else 'NOT available')


def cmd_pilot(n, apps=APPS, langs=('hi', 'hg'), body_hg_copy=False, keys=None):
    """n sample lines, spread over the apps asked for (the labs: half of them lines with formulas or numbers; Human Body
    360 and Solar System 360: Hindi and Hinglish, and the countdown), each next to the old clip it replaces; or, with
    --keys k1,k2,…, just those lines in that order (to hear the same lines again after a change)"""
    key = api_key(); jobs = sorted([j for j in hindi_jobs(apps, langs, body_hg_copy) if not j.get('copyOf')], key=lambda j: j['key'])
    if keys:
        by = {j['key']: j for j in jobs}; miss = [k for k in keys if k not in by]
        if miss: sys.exit(f'no such lines: {", ".join(miss)}')
        jobs = [by[k] for k in keys]; n = len(jobs)
    groups = [[j for j in jobs if j['app'] == 'science']] + [[j for j in jobs if j['app'] == a and j['lang'] == L] for a in ('body', 'space') for L in ('hi', 'hg')]
    groups = [g for g in groups if g]; per = max(1, n // len(groups)); pick = list(jobs) if keys else []
    for g in ([] if keys else groups):
        if g[0]['app'] == 'science':
            hard = [j for j in g if any(c in j['text'] for c in '₂π²⁺⁻°×÷=Ω') or any(ch.isdigit() for ch in j['text'])]
            sel = hard[::max(1, len(hard) // max(1, per // 2))][:per // 2]; seen = {j['key'] for j in sel}; rest = [j for j in g if j['key'] not in seen]
            sel += rest[::max(1, len(rest) // max(1, per - len(sel)))][:per - len(sel)]
        else:
            sel = [j for j in g if j.get('words')][:1]; rest = [j for j in g if not j.get('words')]; sel += rest[::max(1, len(rest) // max(1, per - len(sel)))][:per - len(sel)]
        pick += sel
    d = os.path.join(PILOT, VOICE); os.makedirs(d, exist_ok=True); lines = []
    for i, j in enumerate(pick, 1):
        name = j['key'].replace('/', '-'); new = os.path.join(d, f'{i:02d}-new-{name}.mp3')
        if j.get('words'): voice_one(key, dict(j, out=new))
        else: synth(key, j['say'], new, j.get('bitrate', BITRATE))
        if os.path.exists(j['out']): shutil.copyfile(j['out'], os.path.join(d, f'{i:02d}-old-{name}.mp3'))
        lines.append(f'{i:02d}  {j["key"]}\n    screen: {j["text"]}\n    said:   {j["say"]}\n'); print(f'{i:02d} {j["key"]}', flush=True)
    open(os.path.join(d, 'pilot.txt'), 'w', encoding='utf-8').write(f'voice {VOICE}, {len(pick)} lines, '
        f'{sum(len(j["say"]) for j in pick)} characters\n\n' + '\n'.join(lines))
    print(f'pilot: {len(pick)} lines in {d} (NN-new = Google, NN-old = the clip it replaces, pilot.txt = the texts)')


def cmd_run(max_chars, apps=APPS, langs=('hi', 'hg'), body_hg_copy=False):
    jobs = hindi_jobs(apps, langs, body_hg_copy); done = load_done()
    todo = [j for j in jobs if done.get(j['key']) != done_mark(j)]
    # a copy is made only from a Hindi clip that has the new voice (done, or voiced in this run); never from an old Piper clip
    keys = {j['key'] for j in todo}; wait = [j for j in todo if j.get('copyOf') and done.get(j['src_key']) != j['src_mark'] and j['src_key'] not in keys]
    if wait: print(f'{len(wait)} Hinglish copies wait for their Hindi clips (run --lang hi for them first)', flush=True); todo = [j for j in todo if j not in wait]
    c = sum(chars(j) for j in todo)
    print(f'{len(todo)} clips, {c:,} characters with {VOICE} ({", ".join(apps)})', flush=True)
    if c > max_chars: sys.exit(f'stopped before any call: {c:,} characters is over --max-chars {max_chars:,} (split the run with --app)')
    first, copies = [j for j in todo if not j.get('copyOf')], [j for j in todo if j.get('copyOf')]
    key = api_key() if first else None  # a run of copies only makes no call and does not read the key
    lock = threading.Lock(); n = [0]; t0 = time.time(); failed = []; stop = threading.Event()
    for j in todo: os.makedirs(os.path.dirname(j['out']), exist_ok=True)

    def one(j):
        if stop.is_set() and not j.get('copyOf'): return  # after a failed call the rest of the voicing is left for the next run
        try: voice_one(key, j)
        except Exception as e: failed.append((j['key'], str(e)[:200])); stop.set(); return  # (a copy: its file could not be copied)
        except SystemExit as e: failed.append((j['key'], str(e)[:200])); stop.set(); return  # call() gives up with SystemExit
        with lock:
            done[j['key']] = done_mark(j); n[0] += 1
            if n[0] % 50 == 0: save_done(done); print(f'{n[0]}/{len(todo)} in {time.time() - t0:.0f}s', flush=True)

    # every new voice first, the copies last; a copy is made only if its Hindi clip has the new voice NOW (checked right
    # before the copy), so a Hindi clip whose call failed can never let its old Piper clip be copied into Hinglish
    waiting = 0; ex = cf.ThreadPoolExecutor(4)
    try:
        for f in cf.as_completed([ex.submit(one, j) for j in first]): f.result()
        ex.shutdown(wait=True)
        for j in copies:
            if done.get(j['src_key']) != j['src_mark']: waiting += 1; continue
            one(j)
    except BaseException:
        ex.shutdown(wait=True, cancel_futures=True); raise
    finally: ex.shutdown(wait=True); save_done(done)
    left = len(first) - sum(1 for j in first if done.get(j['key']) == done_mark(j))
    print(f'{n[0]} clips made in {time.time() - t0:.0f}s; {len(failed)} failed, {left} voices not made, {waiting} Hinglish copies waiting for their Hindi clips', flush=True)
    if failed:
        for k, e in failed[:5]: print(f'  failed: {k}: {e}', flush=True)
        sys.exit('stopped after a failed call: start the same run again to finish (what is done is kept)')
    print('ALL DONE' + ('; now run: python3 manifest.py' if 'science' in apps else ''), flush=True)


if __name__ == '__main__':
    a = sys.argv[1:] or ['count']
    if a[0] == 'count': cmd_count(**sel(a))
    elif a[0] == 'voices': cmd_voices()
    elif a[0] == 'pilot': cmd_pilot(int(a[1]) if len(a) > 1 and a[1].isdigit() else 24, keys=a[a.index('--keys') + 1].split(',') if '--keys' in a else None, **sel(a))
    elif a[0] == 'run': cmd_run(int(a[a.index('--max-chars') + 1]) if '--max-chars' in a else 950_000, **sel(a))
    else: sys.exit(__doc__)
