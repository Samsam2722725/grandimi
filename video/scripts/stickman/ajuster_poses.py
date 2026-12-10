"""Relève, image par image, la pose du personnage blanc de la vidéo de référence.

On n'utilise aucun pixel de l'original dans la vidéo finale : on ajuste notre propre squelette
(mêmes proportions que histoire.py) pour qu'il recouvre au mieux la silhouette blanche, et on
enregistre seulement les paramètres (position, taille, angles des membres).

python scripts/stickman/ajuster_poses.py references/nouvelle/original.mp4 poses.json
"""
import json
import math
import subprocess
import sys

import cv2
import numpy as np

SRC, OUT = sys.argv[1], sys.argv[2]
W0, H0 = 720, 1280
S = 1 / 3          # échelle canevas (1080x1920) -> analyse (360x640)
w, h = 360, 640
NOMS = ['x', 'y', 'k', 'larg', 'rot', 'jg1', 'jg2', 'jd1', 'jd2', 'bg1', 'bg2', 'bd1', 'bd2']
PAS = [6, 6, 0.03, 0.06, 3, 6, 6, 6, 6, 8, 8, 8, 8]


def direc(a):
    r = math.radians(a)
    return math.sin(r), math.cos(r)


def squelette(p):
    """Mêmes formules que stickman() dans histoire.py, en coordonnées du canevas."""
    x, y, k, larg, rot = p[:5]
    jg1, jg2, jd1, jd2, bg1, bg2, bd1, bd2 = p[5:]
    LJ, LT, LB = 206 * k, 209 * k, 172 * k
    ep_t, ep_j, ep_b = 62 * k * larg, 38 * k * (0.6 + 0.4 * larg), 33 * k * (0.5 + 0.5 * larg)
    hanche = (0, -2 * LJ)
    cou = (0, hanche[1] - LT)
    segs = []
    for sg, (a1, a2) in ((-1, (jg1, jg2)), (1, (jd1, jd2))):
        a = (sg * (ep_j / 2 + k), hanche[1])
        d = direc(a1)
        b = (a[0] + d[0] * LJ, a[1] + d[1] * LJ)
        d = direc(a2)
        segs.append((a, b, (b[0] + d[0] * LJ, b[1] + d[1] * LJ), ep_j))
    for sg, (a1, a2) in ((-1, (bg1, bg2)), (1, (bd1, bd2))):
        a = (sg * (ep_t / 2 + ep_b / 2 - 2 * k), cou[1] - 16 * k)
        d = direc(a1)
        b = (a[0] + d[0] * LB, a[1] + d[1] * LB)
        d = direc(a2)
        segs.append((a, b, (b[0] + d[0] * LB, b[1] + d[1] * LB), ep_b))
    segs.append((cou, hanche, hanche, ep_t))
    tr = 52 * k
    tete = (0, cou[1] - tr - 62 * k)
    th = math.radians(-rot)
    c, s = math.cos(th), math.sin(th)
    tf = lambda q: (x + q[0] * c - q[1] * s, y + q[0] * s + q[1] * c)
    return [(tf(a), tf(b), tf(cc), e) for a, b, cc, e in segs], tf(tete), tr


def masque_modele(p):
    m = np.zeros((h, w), np.uint8)
    segs, tete, tr = squelette(p)
    for a, b, c, e in segs:
        pts = [(int(round(q[0] * S)), int(round(q[1] * S))) for q in (a, b, c)]
        t = max(1, int(round(e * S)))
        cv2.line(m, pts[0], pts[1], 1, t, cv2.LINE_8)
        cv2.line(m, pts[1], pts[2], 1, t, cv2.LINE_8)
    cv2.circle(m, (int(tete[0] * S), int(tete[1] * S)), int(tr * S), 1, -1)
    return m


def masque_blanc(img):
    hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
    return ((hsv[:, :, 2] > 185) & (hsv[:, :, 1] < 55)).astype(np.uint8)


def cout(p, cible, zone):
    m = masque_modele(p)
    inter = np.count_nonzero(m & cible)
    union = np.count_nonzero((m | cible) & zone) + np.count_nonzero(m & (1 - zone))
    pen = 0.0
    for i in (5, 7, 9, 11):
        pli = abs((p[i + 1] - p[i] + 180) % 360 - 180)
        if pli > 135:
            pen += 0.004 * (pli - 135)   # un coude ou un genou ne se replie pas à plat
    return 1 - inter / max(union, 1) + pen


def optimiser(p, cible, zone, tours=4):
    p = list(p)
    best = cout(p, cible, zone)
    for echelle in (1.0, 0.5, 0.25):
        for _ in range(tours):
            mieux = False
            for i in range(len(p)):
                if NOMS[i] == 'larg' and FIGE_LARG:
                    continue
                for sg in (1, -1):
                    q = list(p)
                    q[i] += sg * PAS[i] * echelle
                    if NOMS[i] == 'k':
                        q[i] = min(max(q[i], 0.5), 2.2)
                    if NOMS[i] == 'larg':
                        q[i] = min(max(q[i], 0.8), 1.8)
                    c = cout(q, cible, zone)
                    if c < best:
                        best, p, mieux = c, q, True
            if not mieux:
                break
    return p, best


def grille_membres(p, cible, zone):
    """Recherche large de chaque membre (deux angles) pour sortir des minimums locaux."""
    p = list(p)
    best = cout(p, cible, zone)
    for i in (9, 11, 5, 7):
        for a1 in range(-180, 180, 20):
            for a2 in range(-180, 180, 20):
                q = list(p)
                q[i], q[i + 1] = a1, a2
                c = cout(q, cible, zone)
                if c < best:
                    best, p = c, q
    return p, best


DEPARTS = {
    'debout': [-4, -2, 4, 2, 0, 0, 0, 0],
    'vr': [0, 0, 0, 0, -44, -172, 44, 172],
    'haut': [0, 0, 0, 0, -170, -178, 170, 178],
}


def depart_global(cible):
    """Après une coupe : on repart du plus grand objet blanc, haut et étroit."""
    n, lab, st, _ = cv2.connectedComponentsWithStats(cible)
    best = None
    for i in range(1, n):
        x0, y0, ww, hh, a = st[i]
        if a < 300 or hh < 60:
            continue
        sc = a * min(hh / max(ww, 1), 4)
        if best is None or sc > best[0]:
            best = (sc, x0, y0, ww, hh)
    if best is None:
        return []
    _, x0, y0, ww, hh = best
    out = []
    k = hh / S / 800
    for nom, ang in DEPARTS.items():
        out.append([(x0 + ww / 2) / S, (y0 + hh) / S, k, 1.0, 0] + ang)
    # couché (pompes)
    if ww > hh * 1.5:
        for rot, xx in ((-75, x0), (75, x0 + ww)):
            out.append([xx / S, (y0 + hh) / S, ww / S / 1000, 1.0, rot] + [0, 0, 0, 0, 75, 0, 75, 0])
    return out


p = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', SRC, '-vf', f'scale={w}:{h}', '-f', 'rawvideo',
                      '-pix_fmt', 'bgr24', '-'], stdout=subprocess.PIPE)
res = []
prec = None
f = 0
FIGE_LARG = True
while True:
    buf = p.stdout.read(w * h * 3)
    if len(buf) < w * h * 3:
        break
    img = np.frombuffer(buf, np.uint8).reshape(h, w, 3)
    cible = masque_blanc(img)
    FIGE_LARG = not (552 <= f < 726 or 480 <= f < 552)
    # on ne garde que le blanc près du personnage (les bulles sont blanches aussi)
    if prec is not None:
        zone = cv2.dilate(masque_modele(prec), np.ones((61, 61), np.uint8))
    else:
        zone = np.ones_like(cible)
    cand = []
    if prec is not None:
        cand.append(optimiser(prec, cible & zone, zone))
    if not cand or cand[0][1] > 0.45:
        z1 = np.ones_like(cible)
        dd = depart_global(cible)
        if dd:
            x0, y1 = dd[0][0] * S, dd[0][1] * S
            hh = dd[0][2] * 800 * S
            z1 = np.zeros_like(cible)
            z1[max(0, int(y1 - hh - 15)):int(y1 + 8), max(0, int(x0 - 130)):int(x0 + 130)] = 1
            zone = z1
        for d in dd:
            cand.append(optimiser(d, cible & z1, z1, tours=6))
    if cand:
        q, c = min(cand, key=lambda t: t[1])
        if c > 0.2:
            zz = zone
            q2, c2 = grille_membres(q, cible & zz, zz)
            q2, c2 = optimiser(q2, cible & zz, zz)
            if c2 < c:
                q, c = q2, c2
        res.append(dict(f=f, iou=round(1 - c, 3), p=[round(v, 2) for v in q]))
        prec = q if c < 0.6 else None
    else:
        res.append(dict(f=f, iou=0, p=None))
        prec = None
    if f % 30 == 0:
        print(f, res[-1]['iou'], flush=True)
    f += 1
json.dump(res, open(OUT, 'w'))
