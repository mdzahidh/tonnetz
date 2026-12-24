"""Makes src/assets/sound/*.mp3 and sounds.json, the Composer's guitars (DO-8, F132), from three FreePats sets (CC0):
SpanishClassicalGuitar 2019-06-18, EGuitarFSBS-clean and EGuitarFSBS-jazz bridge small 2026-08-07, http://freepats.zenvoid.org.
Usage: python3 scripts/make_sounds.py <folder holding nylon/, clean/ and jazz/, each a set unpacked>. Needs ffmpeg and numpy.
A note every three or four frets, each brought in tune (they were up to 17 cents out), to one loudness, and to five seconds at
most; one after another in one file, each in a slot that begins with a moment of silence."""
import glob, json, os, re, subprocess, sys
import numpy as np
SR, LEAD, TAIL, MOST = 44100, 0.06, 0.12, 5.0
KEYS = {'nylon': [40, 43, 47, 50, 53, 57, 60, 64, 67, 71, 74, 77, 81, 84], 'clean': None, 'jazz': None}

def load(f): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, dtype=np.float32).astype(float)
def onset(x): return int(np.argmax(np.abs(x) > 0.05 * np.abs(x).max()))
def cents(x, key):
    """how far out of tune, by its first five harmonics, each weighed by its strength"""
    e, s, n = 440 * 2 ** ((key - 69) / 12), x[onset(x) + 4000:][:66150], 1 << 20
    m, f, tot, acc = np.abs(np.fft.rfft(s * np.hanning(len(s)), n)), np.arange(n // 2 + 1) * SR / n, 0, 0
    for h in range(1, 6):
        i = int(np.argmax(m * ((f > e * h * 2 ** (-.8 / 12)) & (f < e * h * 2 ** (.8 / 12))))); acc += m[i] * 1200 * np.log2(f[i] / (e * h)); tot += m[i]
    return acc / tot
def regions(folder):
    p = glob.glob(f'{folder}/*/*.sfz')[0]
    for r in open(p).read().split('<region>')[1:]:
        k = re.search(r'pitch_keycenter=(\d+)', r) or re.search(r'\bkey=(\d+)', r)
        yield int(k.group(1)), os.path.join(os.path.dirname(p), re.search(r'sample=(.+)', r).group(1).strip())
def note(f, key):
    x = load(f); by = 2 ** (-cents(x, key) / 1200)
    x = np.interp(np.arange(0, len(x) - 1, by), np.arange(len(x)), x)
    x = x[max(0, onset(x) - int(.002 * SR)):][:int(MOST * SR)]; x[:44] *= np.linspace(0, 1, 44)
    # (to where it has died away, and faded out there)
    env = np.sqrt(np.convolve(x * x, np.ones(2205) / 2205, 'same')); live = np.nonzero(env > env.max() * 0.004)[0]; x = x[:live[-1] + 1]
    n = min(len(x) // 3, int(.5 * SR)); x[-n:] *= np.cos(np.linspace(0, np.pi / 2, n)) ** 2
    x *= 0.15 / np.sqrt(np.mean(x[:int(.5 * SR)] ** 2))
    return x / max(1, np.abs(x).max() / .95)
src, out, index = sys.argv[1], 'src/assets/sound', {}
for name, keys in KEYS.items():
    parts, at, notes = [], 0, []
    for k, f in regions(f'{src}/{name}'):
        if k < 40 or keys and k not in keys: continue
        x = np.concatenate([np.zeros(int(LEAD * SR)), note(f, k), np.zeros(int(TAIL * SR))]); notes.append([k, round(at / SR, 3), round(len(x) / SR, 3)]); parts.append(x); at += len(x)
        print(name, k, f'{len(x) / SR:.1f}s, {cents(x, k):+.1f} cents, peak {np.abs(x).max():.2f}')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', '80k', '-map_metadata', '-1', f'{out}/{name}.mp3'], input=np.concatenate(parts).astype(np.float32).tobytes(), check=True)
    index[name] = notes; print(name, os.path.getsize(f'{out}/{name}.mp3') // 1024, 'KB')
json.dump(index, open(f'{out}/sounds.json', 'w'))
