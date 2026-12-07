"""Voix fournie (ElevenLabs) : resserre les blancs, transcrit, aligne sur script.json, bouche par image.
Usage : ASR_DIR=... python scripts/perso_voix_fichier.py <id> <audio>"""
import json, os, sys, re, subprocess, difflib, unicodedata
from pathlib import Path
import numpy as np, soundfile as sf, sherpa_onnx

ROOT = Path(__file__).resolve().parent.parent
D = ROOT / "public/perso" / sys.argv[1]
cfg = json.loads((D / "script.json").read_text())
A = Path(os.environ["ASR_DIR"]); FPS, SR = 30, 24000
DEJA = os.environ.get("DEJA_TRAITE") == "1"  # voix déjà traitée par perso_audio.py
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", sys.argv[2]] + ([] if DEJA else ["-af", "loudnorm=I=-14:TP=-1.5:LRA=11"]) + ["-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True).stdout
a = np.frombuffer(raw, np.float32).copy()
# resserrer les blancs à 0,14 s
win = int(0.01 * SR); env = np.array([np.abs(a[i:i+win]).max() for i in range(0, len(a)-win, win)])
q = env < (0 if DEJA else 0.02); out, i = [], 0; keep = int(0.14 / 0.01)
while i < len(q):
    j = i
    while j < len(q) and q[j] == q[i]: j += 1
    seg = a[i*win:j*win]
    if q[i] and (j - i) > keep: seg = seg[:keep//2*win].tolist() + seg[-keep//2*win:].tolist() if i > 0 else seg[-int(0.25*SR):]
    out.append(np.asarray(seg, np.float32)); i = j
a = np.concatenate(out + [a[len(q)*win:], np.zeros(int(1.2*SR), np.float32)])
sf.write(D / "voix.wav", a, SR)
rec = sherpa_onnx.OfflineRecognizer.from_transducer(encoder=str(A/"encoder.int8.onnx"), decoder=str(A/"decoder.int8.onnx"),
    joiner=str(A/"joiner.int8.onnx"), tokens=str(A/"tokens.txt"), model_type="nemo_transducer")
mots = []  # (mot, temps)
# morceaux coupés dans les blancs (2-6 s) : le modèle dérive vers l'anglais sur des blocs longs
e2 = np.array([np.abs(a[i:i+win]).max() for i in range(0, len(a)-win, win)])
cuts, start = [], 0
while start < len(a):
    lo, hi = start + 2*SR, start + 6*SR
    if hi >= len(a): cuts.append((start, len(a))); break
    w0, w1 = lo//win, hi//win
    c = (w0 + int(np.argmin(e2[w0:w1]))) * win
    cuts.append((start, c)); start = c
for k, k2 in cuts:
    s = rec.create_stream(); s.accept_waveform(SR, a[k:k2]); rec.decode_stream(s)
    cur, ws = "", 0
    for tok, ts in zip(s.result.tokens, s.result.timestamps):
        if tok.startswith(" ") and cur: mots.append((cur, k/SR + ws)); cur = ""
        if not cur: ws = ts
        cur += tok.strip() if not cur else tok
    if cur: mots.append((cur, k/SR + ws))
print(" ".join(w for w, _ in mots))
norm = lambda w: re.sub(r"\W", "", unicodedata.normalize("NFD", w.lower()).encode("ascii", "ignore").decode())
aff = []
for li, L in enumerate(cfg["lignes"]):
    for w in re.sub(r"\s+([:;!?])", r"\1", L["dit"]).split(): aff.append((li, w))
sm = difflib.SequenceMatcher(None, [norm(w) for _, w in aff], [norm(w) for w, _ in mots], autojunk=False)
t = [None] * len(aff)
for b in sm.get_matching_blocks():
    for x in range(b.size): t[b.a + x] = mots[b.b + x][1]
# interpolation des trous
idx = [i for i, x in enumerate(t) if x is not None]
for i in range(len(t)):
    if t[i] is None:
        p = max([j for j in idx if j < i], default=None); n = min([j for j in idx if j > i], default=None)
        t[i] = t[p] + (t[n] - t[p]) * (i - p) / (n - p) if p is not None and n is not None else (t[p] + 0.3 if p is not None else 0)
print("mots alignés", len(idx), "/", len(aff))
lignes = []
for li, L in enumerate(cfg["lignes"]):
    ts = [t[i] for i, (l, _) in enumerate(aff) if l == li]
    affiches = re.sub(r"\s+([:;!?])", r"\1", L["texte"]).split()
    times = [ts[min(int(i * len(ts) / len(affiches)), len(ts) - 1)] for i in range(len(affiches))]
    lignes.append({**L, "debut": round(ts[0], 3), "mots": [{"m": w, "t": round(x, 3)} for w, x in zip(affiches, times)]})
for i, L in enumerate(lignes):
    L["fin"] = lignes[i+1]["debut"] - 0.05 if i + 1 < len(lignes) else len(a)/SR - 1.2
hop = SR // FPS
rms = np.array([np.sqrt(np.mean(a[i*hop:(i+1)*hop] ** 2)) for i in range(len(a) // hop)])
bouche = np.clip(rms / np.percentile(rms[rms > 0.005], 90), 0, 1)
(D / "timeline.json").write_text(json.dumps({"fps": FPS, "frames": len(rms), "bouche": [round(float(x), 2) for x in bouche], "lignes": lignes}, ensure_ascii=False))
print(round(len(a)/SR, 2), "s"); [print(L["debut"], L["texte"][:50]) for L in lignes]
