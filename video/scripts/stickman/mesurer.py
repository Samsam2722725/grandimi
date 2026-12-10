"""Rotoscopie de l'original : pour chaque image, contours du bonhomme, de la couverture,
position des bulles et luminosité globale. Sert de guide au redessin (aucun pixel n'est réutilisé).

python mesurer.py ORIGINAL.mp4 SORTIE.json DEBUT FIN
"""
import json, subprocess, sys
import cv2
import numpy as np

SRC, OUT, A, B = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
XMAX = int(sys.argv[5]) if len(sys.argv) > 5 else 720
W, H = 720, 1280
# filigrane et icône Instagram de l'original : jamais repris
CACHES = [tuple(map(int, c.split(","))) for c in (sys.argv[6].split(";") if len(sys.argv) > 6 else [])]


def images():
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', SRC, '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-'],
                         stdout=subprocess.PIPE)
    i = 0
    while True:
        b = p.stdout.read(W * H * 3)
        if len(b) < W * H * 3:
            return
        yield i, np.frombuffer(b, np.uint8).reshape(H, W, 3)
        i += 1


def contours(mask, mini=200, eps=1.2):
    cs, hier = cv2.findContours(mask, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
    res = []
    if hier is None:
        return res
    for k, c in enumerate(cs):
        if cv2.contourArea(c) < mini:
            continue
        c = cv2.approxPolyDP(c, eps, True)
        res.append({'trou': bool(hier[0][k][3] >= 0), 'pts': c.reshape(-1, 2).tolist()})
    return res


def bulles(gris):
    _, clair = cv2.threshold(gris[:760], 205, 255, cv2.THRESH_BINARY)
    clair = cv2.morphologyEx(clair, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
    nb, lab, st, _ = cv2.connectedComponentsWithStats(clair)
    out = []
    for k in range(1, nb):
        x, y, w, h, a = st[k]
        if w >= 90 and 25 <= h <= 170 and w / h >= 1.5 and a / (w * h) > 0.55 and y + h < 560:
            out.append([int(x), int(y), int(w), int(h)])
    return out


res = {}
lum0 = None
for i, im in images():
    if i < A:
        continue
    if i >= B:
        break
    gris = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY)
    hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV)
    bb = bulles(gris)
    # bonhomme : pixels clairs peu saturés, hors bulles
    blanc = ((gris > 170) & (hsv[..., 1] < 70)).astype(np.uint8) * 255
    for x, y, w, h in bb:
        blanc[max(0, y - 30):y + h + 30, max(0, x - 6):x + w + 6] = 0
    for x0, y0, x1, y1 in CACHES:
        blanc[y0:y1, x0:x1] = 0
    nb, lab, st, cen = cv2.connectedComponentsWithStats(blanc)
    corps = np.zeros_like(blanc)
    princ = None
    for k in range(1, nb):
        x, y, w, h, a = st[k]
        if h > 250 and a > 4000:
            if princ is None or a > st[princ][4]:
                princ = k
    if princ is not None:
        x, y, w, h, a = st[princ]
        corps[lab == princ] = 255
        # manettes, casque : petits morceaux clairs près du corps
        for k in range(1, nb):
            if k == princ:
                continue
            x2, y2, w2, h2, a2 = st[k]
            if a2 > 40 and x2 > x - 170 and x2 + w2 < min(XMAX, x + w + 170) and y2 > y - 200 and y2 + h2 < y + h + 20:
                corps[lab == k] = 255
    # visière / zones sombres dans la tête = trous du contour
    b, g, r = cv2.split(im.astype(int))
    couv = ((b - g > 45) & (r > 58) & (b > 110)).astype(np.uint8) * 255
    couv = cv2.morphologyEx(couv, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    nb2, lab2, st2, _ = cv2.connectedComponentsWithStats(couv)
    cmask = np.zeros_like(couv)
    for k in range(1, nb2):
        if st2[k][4] > 3000:
            cmask[lab2 == k] = 255
    petits = np.zeros_like(blanc)
    for k in range(1, nb):
        x2, y2, w2, h2, a2 = st[k]
        if 25 < a2 < 600 and not corps[lab == k].any():
            petits[lab == k] = 255
    queues = []
    for x, y, w, h in bb:
        bande = gris[y + h:y + h + 28, x:x + w] > 200
        cols = np.where(bande.any(0))[0]
        queues.append(int(x + cols.mean()) if len(cols) else int(x + w / 2))
    lum = float(gris.mean())
    res[i] = {
        'corps': contours(corps, 30),
        'couverture': contours(cmask, 2000, 2.0),
        'bulles': bb,
        'queues': queues,
        'petits': contours(petits, 20),
        'lum': lum,
    }
json.dump(res, open(OUT, 'w'))
print(len(res))
