"""Voix provisoire (Kokoro) + temps des mots (parakeet) + ouverture de bouche par image.
Usage : KOKORO_DIR=... ASR_DIR=... python scripts/perso_voix.py <id>"""
import json, os, sys, re
from pathlib import Path
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
import sherpa_onnx

ROOT = Path(__file__).resolve().parent.parent
D = ROOT / "public/perso" / sys.argv[1]
cfg = json.loads((D / "script.json").read_text())
K = Path(os.environ["KOKORO_DIR"]); A = Path(os.environ["ASR_DIR"])
kok = Kokoro(str(K / "kokoro-v1.0.onnx"), str(K / "voices-v1.0.bin"))
rec = sherpa_onnx.OfflineRecognizer.from_transducer(
    encoder=str(A / "encoder.int8.onnx"), decoder=str(A / "decoder.int8.onnx"),
    joiner=str(A / "joiner.int8.onnx"), tokens=str(A / "tokens.txt"), model_type="nemo_transducer")
FPS, SR = 30, 24000
GAP = 0.18
parts, lignes, t = [np.zeros(int(0.25 * SR))], [], 0.25
for L in cfg["lignes"]:
    a, sr = kok.create(L["dit"], voice="ff_siwis", speed=1.12, lang="fr-fr")
    # retirer silences de début/fin
    idx = np.where(np.abs(a) > 0.01)[0]; a = a[max(idx[0]-240,0):idx[-1]+240]
    s = rec.create_stream(); s.accept_waveform(sr, a); rec.decode_stream(s)
    r = s.result
    # regrouper tokens en mots
    words, cur, ws = [], "", 0
    for tok, ts in zip(r.tokens, r.timestamps):
        if tok.startswith(" ") and cur:
            words.append((cur, ws)); cur = ""
        if not cur: ws = ts
        cur += tok.strip() if not cur else tok
    if cur: words.append((cur, ws))
    affiches = re.sub(r"\s+([:;!?])", r"\1", L["texte"]).split()
    # répartir les mots affichés sur les temps reconnus (proportionnel si nombres différents)
    n, m = len(affiches), len(words)
    times = [t + words[min(int(i * m / n), m - 1)][1] for i in range(n)]
    lignes.append({**L, "debut": t, "fin": t + len(a) / sr,
                   "mots": [{"m": w, "t": round(x, 3)} for w, x in zip(affiches, times)]})
    parts += [a, np.zeros(int(GAP * sr))]; t += len(a) / sr + GAP
parts.append(np.zeros(int(1.2 * SR)))
audio = np.concatenate(parts).astype(np.float32)
sf.write(D / "voix.wav", audio, SR)
# ouverture de bouche : RMS par image, normalisé
hop = SR // FPS
rms = np.array([np.sqrt(np.mean(audio[i*hop:(i+1)*hop] ** 2)) for i in range(len(audio) // hop)])
bouche = np.clip(rms / np.percentile(rms[rms > 0.005], 90), 0, 1)
(D / "timeline.json").write_text(json.dumps({"fps": FPS, "frames": len(rms),
    "bouche": [round(float(x), 2) for x in bouche], "lignes": lignes}, ensure_ascii=False))
print(round(len(audio) / SR, 2), "s")
for L in lignes: print(round(L["debut"],2), L["texte"][:40], [w["m"] for w in L["mots"]][:3])
