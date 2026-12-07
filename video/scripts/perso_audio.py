"""Traitement de la voix ElevenLabs pour le format personnage 2D.
Coupes propres (au point le plus calme), pauses resserrées (0,12 s / 0,18 s), passe-haut,
compresseur, -14 LUFS, pic sous -3,5 dB.
Usage : python scripts/perso_audio.py <entrée.mp3> <sortie.wav> [début-fin ...]   (temps en s dans l'original)"""
import sys, subprocess, numpy as np, soundfile as sf
SR = 24000
src, dst, cuts = sys.argv[1], sys.argv[2], [tuple(map(float, c.split("-"))) for c in sys.argv[3:]]
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", src, "-af", "highpass=f=80", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True).stdout
a = np.frombuffer(raw, np.float32).copy()
h = int(0.005 * SR)
env = np.array([np.sqrt(np.mean(a[i:i+h] ** 2)) for i in range(0, len(a) - h, h)])
def calme(t, w=0.08):
    i0, i1 = int((t - w) / 0.005), int((t + w) / 0.005)
    return (i0 + int(np.argmin(env[i0:i1]))) * 0.005
# 1. coupes
seg, last = [], 0.0
for t0, t1 in cuts:
    seg.append((last, calme(t0))); last = calme(t1)
seg.append((last, len(a) / SR))
f = int(0.008 * SR)
def morceau(t0, t1):
    m = a[int(t0 * SR):int(t1 * SR)].copy()
    if len(m) > 2 * f: m[:f] *= np.linspace(0, 1, f); m[-f:] *= np.linspace(1, 0, f)
    return m
a = np.concatenate([morceau(*s) for s in seg])
# 2. pauses : seuil à -38 dB sous le pic
env = np.array([np.sqrt(np.mean(a[i:i+h] ** 2)) for i in range(0, len(a) - h, h)])
seuil = env.max() * 10 ** (-38 / 20)
q = env < seuil
out, i = [], 0
while i < len(q):
    j = i
    while j < len(q) and q[j] == q[i]: j += 1
    s0, s1 = i * h, j * h
    d = (j - i) * 0.005
    if q[i] and i == 0: out.append(np.zeros(int(0.08 * SR), np.float32))
    elif q[i] and d > 0.12:
        cible = 0.18 if d > 0.3 else 0.12
        k = int(cible * SR / 2)
        out += [a[s0:s0 + k], a[s1 - k:s1]]
    else: out.append(a[s0:s1])
    i = j
out.append(a[len(q) * h:])
a = np.concatenate(out + [np.zeros(int(0.3 * SR), np.float32)])
sf.write(dst + ".tmp.wav", a, SR)
# 3. compresseur + normalisation (2 passes)
import json, re
m = subprocess.run(["ffmpeg", "-i", dst + ".tmp.wav", "-af", "acompressor=threshold=-20dB:ratio=3:attack=5:release=90,loudnorm=I=-14:TP=-3.5:LRA=7:print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr
j = json.loads(re.findall(r"\{[^{}]*\}", m)[-1])
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", dst + ".tmp.wav", "-af",
    f"acompressor=threshold=-20dB:ratio=3:attack=5:release=90,loudnorm=I=-14:TP=-3.5:LRA=7:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true",
    "-ar", str(SR), "-ac", "1", dst], check=True)
import os; os.remove(dst + ".tmp.wav")
# 4. recaler précisément à -14 LUFS (le compresseur fait souvent dériver) puis limiteur à -3,5 dB
m = subprocess.run(["ffmpeg", "-i", dst, "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True).stderr
I = float(re.findall(r"I:\s+(-?[\d.]+) LUFS", m)[-1])
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", dst, "-af", f"volume={-14 - I:.2f}dB,alimiter=limit=0.58:attack=3:release=50:level=false", "-ar", str(SR), dst + ".g.wav"], check=True)
os.replace(dst + ".g.wav", dst)
print(round(len(a) / SR, 2), "s")
