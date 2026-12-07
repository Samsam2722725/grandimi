"""Coupe des passages dans voix.wav d'un personnage. Usage : ASR_DIR=... python scripts/perso_couper.py <src> <dst> "passage 1" "passage 2"..."""
import sys, os, re, unicodedata, numpy as np, soundfile as sf, sherpa_onnx
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
src, dst, cuts = sys.argv[1], sys.argv[2], sys.argv[3:]
a, SR = sf.read(ROOT / "public/perso" / src / "voix.wav", dtype="float32")
A = Path(os.environ["ASR_DIR"])
rec = sherpa_onnx.OfflineRecognizer.from_transducer(encoder=str(A/"encoder.int8.onnx"), decoder=str(A/"decoder.int8.onnx"),
    joiner=str(A/"joiner.int8.onnx"), tokens=str(A/"tokens.txt"), model_type="nemo_transducer")
win = int(0.01*SR); env = np.array([np.abs(a[i:i+win]).max() for i in range(0, len(a)-win, win)])
mots, start = [], 0
while start < len(a):
    hi = start + 6*SR
    c = len(a) if hi >= len(a) else (start//win + 200 + int(np.argmin(env[start//win+200:hi//win])))*win
    s = rec.create_stream(); s.accept_waveform(SR, a[start:c]); rec.decode_stream(s)
    cur, ws = "", 0
    for tok, ts in zip(s.result.tokens, s.result.timestamps):
        if tok.startswith(" ") and cur: mots.append((cur, start/SR+ws)); cur = ""
        if not cur: ws = ts
        cur += tok.strip() if not cur else tok
    if cur: mots.append((cur, start/SR+ws))
    start = c
print(" ".join(f"{w}@{t:.1f}" for w, t in mots))
N = lambda w: re.sub(r"\W", "", unicodedata.normalize("NFD", w.lower()).encode("ascii", "ignore").decode())
W = [N(w) for w, _ in mots]
spans = []
for c in cuts:
    cw = [N(x) for x in c.split() if N(x)]
    for i in range(len(W)):
        if W[i:i+len(cw)] == cw:
            t0 = mots[i][1] - 0.04
            t1 = mots[i+len(cw)][1] - 0.04 if i+len(cw) < len(mots) else len(a)/SR
            # couper juste avant le mot suivant : chercher le point le plus calme dans les 0,25 s avant
            j0, j1 = int(t0*100), int(t1*100)
            spans.append((t0, t1)); print("coupé", round(t0,2), round(t1,2), c); break
    else: print("INTROUVABLE :", c)
keep, last = [], 0
for t0, t1 in sorted(spans):
    keep.append(a[int(last*SR):int(t0*SR)]); last = t1
keep.append(a[int(last*SR):])
fade = int(0.01*SR)
for k in keep:
    if len(k) > 2*fade: k[:fade] *= np.linspace(0,1,fade); k[-fade:] *= np.linspace(1,0,fade)
out = np.concatenate(keep)
d = ROOT / "public/perso" / dst; d.mkdir(parents=True, exist_ok=True)
sf.write(d / "voix_coupee.wav", out, SR); print(round(len(out)/SR,2), "s")
