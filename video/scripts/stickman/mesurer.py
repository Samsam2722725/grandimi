"""Rotoscopie de l'original : pour chaque image, contours du bonhomme, de la couverture,
position des bulles et luminosité globale. Sert de guide au redessin (aucun pixel n'est réutilisé).

python mesurer.py ORIGINAL.mp4 SORTIE.json DEBUT FIN
"""
import json, subprocess, sys
import cv2
import numpy as np
from skimage.morphology import skeletonize
from scipy import ndimage as ndi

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
    # reconstruction propre : squelette épaissi (membres d'épaisseur constante) + tête ronde
    tete, casque = None, None
    propre = np.zeros_like(corps)
    if corps.any():
        plein = ndi.binary_fill_holes(corps > 0)
        trous = plein & ~(corps > 0)
        dist = cv2.distanceTransform(plein.astype(np.uint8), cv2.DIST_L2, 5)
        ys, xs = np.where(plein)
        haut = ys.min()
        zone = dist.copy()
        zone[haut + 110:] = 0
        cy, cx = np.unravel_index(np.argmax(zone), zone.shape)
        r = float(zone[cy, cx])
        sans_tete = plein.copy()
        if r > 16:
            tete = [int(cx), int(cy), r]
            cv2.circle(sans_tete.view(np.uint8), (int(cx), int(cy)), int(r + 6), 0, -1)
            t = trous.copy()
            t[:max(0, cy - int(r) - 10)] = False
            t[cy + int(r) + 10:] = False
            if t.sum() > 40:
                yy, xx = np.where(t)
                casque = [int(xx.min()), int(yy.min()), int(xx.max()), int(yy.max())]
        sq = skeletonize(sans_tete)
        larg = 13
        propre = cv2.dilate(sq.astype(np.uint8) * 255, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * larg + 1, 2 * larg + 1)))
        # petits objets (manettes, lampe) gardés tels quels
        nbp, labp, stp, _ = cv2.connectedComponentsWithStats(sans_tete.astype(np.uint8))
        for k in range(1, nbp):
            if stp[k][4] < 1500:
                propre[labp == k] = 255
        if tete:
            cv2.circle(propre, (tete[0], tete[1]), int(tete[2]), 255, -1)
        propre = (cv2.GaussianBlur(propre, (0, 0), 2.5) > 127).astype(np.uint8) * 255
    # visière / zones sombres dans la tête = trous du contour
    b, g, r = cv2.split(im.astype(int))
    couv = ((b - g > 45) & (r > 58) & (b > 110)).astype(np.uint8) * 255
    couv = cv2.morphologyEx(couv, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    nb2, lab2, st2, _ = cv2.connectedComponentsWithStats(couv)
    cmask = np.zeros_like(couv)
    for k in range(1, nb2):
        if st2[k][4] > 3000:
            cmask[lab2 == k] = 255
    if cmask.any():
        cmask = cv2.morphologyEx(cmask, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (31, 31)))
        ys2, xs2 = np.where(cmask > 0)
        cmask[740:782, xs2.min():] = 255
        cmask = (cv2.GaussianBlur(cmask, (0, 0), 5) > 127).astype(np.uint8) * 255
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
        'corps': contours(propre, 30, 1.0),
        'tete': tete,
        'casque': casque,
        'couverture': contours(cmask, 2000, 2.0),
        'bulles': bb,
        'queues': queues,
        'petits': contours(petits, 20),
        'lum': lum,
    }
json.dump(res, open(OUT, 'w'))
print(len(res))
