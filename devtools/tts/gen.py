"""Science Lab narration, ENGLISH only, with Piper (offline, LJ Speech voice, public domain). python3 gen.py <worker> <workers>.
Files are named by a hash of the text, so an existing file is never redone. Hindi is made by gen_gcloud.py (Google Cloud
Text-to-Speech, commercial licence): the old Piper Hindi voice (priyamvada, CC BY-NC-SA 4.0) is no longer used."""
import json, os, subprocess, tempfile, wave, time, sys
from piper import PiperVoice, SynthesisConfig
W, N = int(sys.argv[1]), int(sys.argv[2])
HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(os.path.join(HERE, '..', '..'))
OUT = os.path.join(REPO, 'science', 'voice')
VOICES = os.environ.get('DUET_VOICES', os.path.expanduser('~/duet-voices'))
jobs = json.load(open(os.path.join(HERE, 'jobs.json')))
todo = [j for j in jobs if j['lang'] == 'en' and not os.path.exists(f"{OUT}/{j['lang']}/{j['key']}.mp3")][W::N]
V = {'en': PiperVoice.load(os.path.join(VOICES, 'en_US-ljspeech-high.onnx'))}
cfg = {'en': SynthesisConfig(length_scale=1.06)}
sys.path.insert(0, HERE)
from speak import speak  # noqa: E402  (the tables and speak() live in speak.py, shared with gen_gcloud.py)
n = 0; t0 = time.time(); print(f'worker {W}: {len(todo)} jobs', flush=True)
for j in todo:
    out = f"{OUT}/{j['lang']}/{j['key']}.mp3"; os.makedirs(os.path.dirname(out), exist_ok=True)
    with tempfile.NamedTemporaryFile(suffix='.wav', delete=False) as tf: wav = tf.name
    try:
        with wave.open(wav, 'wb') as w: V[j['lang']].synthesize_wav(speak(j['text'], j['lang']), w, syn_config=cfg[j['lang']])
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-af', 'highpass=f=60,afade=t=in:d=0.03', '-ac', '1', '-ar', '22050', '-b:a', '24k', out], check=True); n += 1
    except Exception as e: print('FAIL', j['key'], e, flush=True)
    finally: os.unlink(wav)
    if n % 25 == 0: print(f'w{W}: {n}/{len(todo)} in {time.time()-t0:.0f}s', flush=True)
print(f'w{W} ALL DONE {n}', flush=True)
