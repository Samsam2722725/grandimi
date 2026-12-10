"""Recopie la vidéo stickman en français : garde l'animation originale image par image,
efface chaque texte anglais (inpainting) et pose le texte français au même endroit,
avec la même opacité (fondus) et la même révélation (texte tapé).

python scripts/stickman_fr.py ORIGINAL.mp4 SORTIE.mp4 POLICE.ttf [--images 0,60,120]
"""
import json, subprocess, sys
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

SRC, OUT, FONT = sys.argv[1], sys.argv[2], sys.argv[3]
APERCU = [int(x) for x in sys.argv[5].split(',')] if len(sys.argv) > 5 and sys.argv[4] == '--images' else None
W, H = 720, 1280
CFG = json.load(open(__file__.replace('.py', '.json')))

def police(t):
    return ImageFont.truetype(FONT, max(6, int(t)))

def largeur(txt, f, esp):
    return sum(f.getlength(c) for c in txt) + esp * f.size * max(0, len(txt) - 1)

def ecrire(img, lignes, cx, cy, taille, couleurs, alpha=1.0, esp=0.12, align='c', x0=None,
           revele=1.0, interligne=1.25, contour=None):
    """Dessine des lignes centrées sur (cx, cy) (ou alignées à gauche sur x0)."""
    if alpha <= 0.02:
        return img
    f = police(taille)
    calque = Image.new('RGBA', img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(calque)
    total = sum(len(l) for l in lignes)
    a_montrer = int(round(revele * total))
    h = taille * interligne
    y = cy - h * len(lignes) / 2 + (h - taille) / 2
    for i, l in enumerate(lignes):
        coul = couleurs[i % len(couleurs)]
        visible = l[:max(0, a_montrer)]
        a_montrer -= len(l)
        x = (cx - largeur(l, f, esp) / 2) if align == 'c' else x0
        for c in visible:
            if contour:
                d.text((x, y), c, font=f, fill=tuple(coul) + (int(255 * alpha),),
                       stroke_width=contour[0], stroke_fill=tuple(contour[1]) + (int(255 * alpha),))
            else:
                d.text((x, y), c, font=f, fill=tuple(coul) + (int(255 * alpha),))
            x += f.getlength(c) + esp * f.size
        y += h
    return Image.alpha_composite(img.convert('RGBA'), calque).convert('RGB')

def masque_texte(img, box, seuil):
    x0, y0, x1, y1 = box
    zone = img[y0:y1, x0:x1]
    fond = cv2.medianBlur(zone, 31)
    m = (cv2.absdiff(zone, fond).max(axis=2) > seuil).astype(np.uint8)
    return m

def lire_video():
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', SRC, '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-'],
                         stdout=subprocess.PIPE)
    while True:
        b = p.stdout.read(W * H * 3)
        if len(b) < W * H * 3:
            break
        yield np.frombuffer(b, np.uint8).reshape(H, W, 3).copy()

images = list(lire_video())
n = len(images)
grises = [cv2.cvtColor(im, cv2.COLOR_BGR2GRAY) for im in images]

# 1re passe : pour chaque zone, nombre de pixels de texte par image (→ opacité, révélation)
zones = CFG['zones']
mesures = {}
decal = {}
seuils = {}
for z in zones:
    a, b = z['images']
    x0, y0, x1, y1 = z['box']
    # image de référence : la plus contrastée
    ref_i = max(range(a, min(b, n)), key=lambda i: masque_texte(images[i], z['box'], z.get('seuil', 45)).sum())
    lum_ref = grises[ref_i][y0:y1, x0:x1].astype(float).std() + 1
    tpl = grises[ref_i][y0:y1, x0:x1]
    for i in range(a, min(b, n)):
        dy = 0
        if z.get('suivre'):
            fen = grises[i][max(0, y0 - 40):y1 + 40, x0:x1]
            r = cv2.matchTemplate(fen.astype(np.float32), tpl.astype(np.float32), cv2.TM_CCOEFF_NORMED)
            dy = int(np.argmax(r[:, 0])) - (y0 - max(0, y0 - 40))
            dy = int(np.clip(dy, -8, 8)) if r.max() > 0.5 else 0
        decal[(z['id'], i)] = dy
        lum = grises[i][y0 + dy:y1 + dy, x0:x1].astype(float).std() + 1
        seuils[(z['id'], i)] = max(6, z.get('seuil', 45) * min(1.0, lum / lum_ref))
for z in zones:
    a, b = z['images']
    cpt, xmax = {}, {}
    for i in range(a, min(b, n)):
        x0, y0, x1, y1 = z['box']
        dy = decal[(z['id'], i)]
        m = masque_texte(images[i], (x0, y0 + dy, x1, y1 + dy), z.get('seuil', 45))
        cpt[i] = int(m.sum())
        cols = np.where(m.sum(0) > 0)[0]
        xmax[i] = (cols.max() + 1) / m.shape[1] if len(cols) else 0
    ref = max(cpt.values()) if cpt else 1
    z.setdefault('xfin', max(xmax.values()) if xmax else 1)
    mesures[z['id']] = (cpt, xmax, ref)

def bulles(gris):
    """Bulles blanches (parole et pensée) : composantes claires larges et peu hautes."""
    haut = gris[:760]
    _, clair = cv2.threshold(haut, 205, 255, cv2.THRESH_BINARY)
    clair = cv2.morphologyEx(clair, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
    nb, lab, st, _ = cv2.connectedComponentsWithStats(clair)
    res = []
    for k in range(1, nb):
        x, y, w, h, aire = st[k]
        if w >= 90 and 25 <= h <= 170 and w / h >= 1.5 and aire / (w * h) > 0.55 and y + h < 560:
            res.append((x, y, w, h))
    return res

def texte_bulle(i):
    for b in CFG['bulles']:
        if b['images'][0] <= i < b['images'][1]:
            return b
    return None

ref_bulle = {}
for k, bdef in enumerate(CFG['bulles']):
    meilleure = None
    for i in range(bdef['images'][0], min(bdef['images'][1], n)):
        for bx in bulles(grises[i]):
            if meilleure is None or bx[2] * bx[3] > meilleure[2] * meilleure[3]:
                meilleure = bx
    ref_bulle[k] = meilleure

sortie = []
for i, im in enumerate(images):
    if APERCU is not None and i not in APERCU:
        continue
    gris = grises[i]
    poses = []
    poses_b = []
    zb = []
    bb = bulles(gris) if texte_bulle(i) else []
    # zones fixes
    for z in zones:
        a, b = z['images']
        if not (a <= i < b):
            continue
        cpt, xmax, ref = mesures[z['id']]
        m = np.zeros(gris.shape, np.uint8)
        x0, y0, x1, y1 = z['box']
        dy = decal[(z['id'], i)]
        y0, y1 = y0 + dy, y1 + dy
        m[y0:y1, x0:x1] = masque_texte(images[i], (x0, y0, x1, y1), seuils[(z['id'], i)])
        couleurs = z.get('couleurs')
        if couleurs is None and m.sum() > 10:
            px = im[m.astype(bool)]
            c = np.percentile(px, 90, axis=0)[::-1]
            couleurs = [tuple(int(v) for v in c)]
        m = cv2.dilate(m, np.ones((5, 5), np.uint8))
        if z['id'][:2] in ('wm', 'ig'):
            for (x, y, w, h) in bb:
                m[max(0, y - 8):y + h + 8, max(0, x - 8):x + w + 8] = 0
        im = cv2.inpaint(im, m, 5, cv2.INPAINT_TELEA)
        if 'lignes' not in z:
            continue
        if z['id'].startswith('wm') and any(x < x1 and x + w > x0 and y < y1 and y + h > y0 for (x, y, w, h) in bb):
            continue
        alpha = min(1.0, cpt[i] / max(1, ref * z.get('plein', 0.85)))
        if cpt[i] < ref * z.get('plancher', 0.15):
            alpha = 0.0
        if z.get('opaque'):
            alpha = 1.0 if cpt[i] > ref * 0.15 else 0.0
        revele = min(1.0, xmax[i] / z.get('xfin', 0.97)) if z.get('tape') else 1.0
        if z.get('tape'):
            alpha = 1.0 if cpt[i] > 20 else 0.0
            alpha *= min(1.0, cpt[i] / max(1, ref * 0.5)) if xmax[i] >= z.get('xfin', 0.97) else 1.0
        lignes = z['lignes']
        if 'valeurs' in z:  # compteur
            v = z['valeurs']
            t = (i - a) / max(1, (b - a))
            k = min(len(v) - 1, int(t * len(v)))
            lignes = [v[k]] if isinstance(v[k], str) else v[k]
            if 'cles' in z:
                lignes = [z['cles'][str(max(int(c) for c in z['cles'] if int(c) <= i))]]
        poses.append(dict(lignes=lignes, cx=z.get('cx', (x0 + x1) / 2), cy=z.get('cy', (y0 + y1) / 2) + dy,
                          taille=z['taille'], couleurs=couleurs or [(235, 238, 250)], alpha=alpha,
                          esp=z.get('esp', 0.12), align=z.get('align', 'c'), x0=z.get('x0'), revele=revele,
                          interligne=z.get('interligne', 1.25)))
    # bulles
    tb = texte_bulle(i)
    if tb:
        k = CFG['bulles'].index(tb)
        trouvees = bulles(gris)
        alpha_b = 1.0
        pale = False
        if ref_bulle.get(k):
            x, y, w, h = ref_bulle[k]
            p90 = np.percentile(gris[y:y + h, x:x + w], 90)
            pale = 45 < p90 < 228
        if (not trouvees or pale) and ref_bulle.get(k):
            if p90 > 45:
                alpha_b = float(np.clip((p90 - 40) / 190, 0, 1))
                trouvees = [ref_bulle[k]]
                zone = images[i][y:y + h, x:x + w]
                fond = cv2.medianBlur(zone, 21)
                mm = np.zeros(gris.shape, np.uint8)
                mm[y:y + h, x:x + w] = (cv2.absdiff(zone, fond).max(axis=2) > 10)
                mm[y:y + h, x:x + w][:4] = 0
                im = cv2.inpaint(im, cv2.dilate(mm, np.ones((3, 3), np.uint8)), 4, cv2.INPAINT_TELEA)
        for (x, y, w, h) in trouvees:
            if alpha_b < 1.0:
                taille = min(h * tb.get('k', 0.30), (w - 2 * max(4, h // 10) - 10) / max(
                    largeur(l, police(100), 0.12) for l in tb['texte']) * 100)
                poses_b.append(dict(lignes=tb['texte'], cx=x + w / 2, cy=y + h / 2, taille=taille,
                                    couleurs=[(28, 30, 48)], alpha=alpha_b))
                continue
            zb.append((x, y, w, h))
            m = np.zeros(gris.shape, np.uint8)
            marge = max(4, h // 10)
            mx = 4
            zone = gris[y + marge:y + h - marge, x + mx:x + w - mx]
            m[y + marge:y + h - marge, x + mx:x + w - mx] = (zone < 170).astype(np.uint8)
            m = cv2.dilate(m, np.ones((5, 5), np.uint8))
            im = cv2.inpaint(im, m, 4, cv2.INPAINT_TELEA)
            nl = len(tb['texte'])
            taille = min(h * tb.get('k', 0.30), (w - 2 * marge - 10) / max(
                largeur(l, police(100), 0.12) for l in tb['texte']) * 100)
            poses_b.append(dict(lignes=tb['texte'], cx=x + w / 2, cy=y + h / 2 + h * tb.get('dy', 0),
                              taille=taille, couleurs=[(28, 30, 48)]))
    pil = Image.fromarray(cv2.cvtColor(im, cv2.COLOR_BGR2RGB))
    for p in poses:
        pil = ecrire(pil, **p)
    for p in poses_b:
        pil = ecrire(pil, **p)
    sortie.append((i, cv2.cvtColor(np.array(pil), cv2.COLOR_RGB2BGR)))

if APERCU is not None:
    for i, im in sortie:
        cv2.imwrite(f"{OUT}_{i:04d}.png", im)
    sys.exit()

p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}',
                      '-r', '30', '-i', '-', '-i', SRC, '-map', '0:v', '-map', '1:a',
                      '-vf', 'scale=1080:1920:flags=lanczos', '-c:v', 'libx264', '-crf', '16',
                      '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', OUT], stdin=subprocess.PIPE)
for _, im in sortie:
    p.stdin.write(im.tobytes())
p.stdin.close()
p.wait()
