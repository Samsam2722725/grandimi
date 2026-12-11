"""Vidéo Grandimi originale, style stickman (histoire : « …ouais. ça va. » → il grandit → « …ouais. ça va. »).
Tout est dessiné et animé ici (personnage articulé, décors, bulles, cartes). 1080×1920, 30 i/s.

python scripts/stickman/histoire.py SORTIE.mp4 [--images 0,100,200]
"""
import math, subprocess, sys
import cairo
import json
import os
import numpy as np

OUT = sys.argv[1]
APERCU = [int(x) for x in sys.argv[3].split(',')] if len(sys.argv) > 3 and sys.argv[2] == '--images' else None
W, H, FPS = 1080, 1920, 30
TOTAL = 840
ENCRE = (0.04, 0.05, 0.12)
POLICE = 'Oxanium'


# ------------------------------------------------------------------ outils
def hexa(c):
    c = c.lstrip('#')
    return tuple(int(c[i:i + 2], 16) / 255 for i in (0, 2, 4))


def rrect(ctx, x, y, w, h, r):
    r = min(r, w / 2, h / 2)
    ctx.new_sub_path()
    ctx.arc(x + w - r, y + r, r, -math.pi / 2, 0)
    ctx.arc(x + w - r, y + h - r, r, 0, math.pi / 2)
    ctx.arc(x + r, y + h - r, r, math.pi / 2, math.pi)
    ctx.arc(x + r, y + r, r, math.pi, 3 * math.pi / 2)
    ctx.close_path()


def clamp(v, a=0.0, b=1.0):
    return max(a, min(b, v))


def ease(t):
    t = clamp(t)
    return t * t * (3 - 2 * t)


def ease_retour(t, c1=0.9):
    """Arrive un peu au-delà puis revient (overshoot), comme en animation traditionnelle."""
    t = clamp(t)
    t = t * t * (3 - 2 * t) * 0.35 + t * 0.65
    c3 = c1 + 1
    return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2


FRAME = [0]
TETE_DX = [0.0]
COUV = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'couverture_mesuree.json')))


def prog(f, a, b):
    return clamp((f - a) / max(1, b - a))


def pop(f, a, b, n=6):
    """Échelle et opacité d'un élément qui apparaît en a et disparaît en b."""
    if f < a or f >= b:
        return 0.0, 0.0
    t = (f - a) / n
    if t < 1:
        s = 0.6 + 0.4 * (1 - (1 - t) ** 3) + 0.08 * math.sin(t * math.pi)
        al = clamp(t * 1.6)
    else:
        s, al = 1.0, 1.0
    fin = (b - f) / 4
    if fin < 1:
        al *= fin
        s *= 0.9 + 0.1 * fin
    return s, al


def texte(ctx, lignes, cx, cy, taille, couleur, alpha=1.0, esp=0.1, n_car=None, ombre=False, interligne=1.2):
    ctx.select_font_face(POLICE, cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD)
    ctx.set_font_size(taille)
    h = taille * interligne
    y = cy - h * len(lignes) / 2 + taille * 0.36 + h * 0.5
    reste = n_car if n_car is not None else 10 ** 6
    for l in lignes:
        larg = sum(ctx.text_extents(c).x_advance for c in l) + esp * taille * (len(l) - 1)
        x = cx - larg / 2
        for c in l:
            if reste <= 0:
                break
            if ombre:
                ctx.move_to(x + 3, y + 4)
                ctx.set_source_rgba(0, 0, 0, 0.45 * alpha)
                ctx.show_text(c)
            ctx.move_to(x, y)
            ctx.set_source_rgba(*couleur, alpha)
            ctx.show_text(c)
            x += ctx.text_extents(c).x_advance + esp * taille
            reste -= 1
        y += h


def largeur_texte(ctx, l, taille, esp=0.1):
    ctx.select_font_face(POLICE, cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD)
    ctx.set_font_size(taille)
    return sum(ctx.text_extents(c).x_advance for c in l) + esp * taille * (len(l) - 1)


def halo(ctx, x, y, r, couleur, a):
    g = cairo.RadialGradient(x, y, 0, x, y, r)
    g.add_color_stop_rgba(0, *couleur, a)
    g.add_color_stop_rgba(1, *couleur, 0)
    ctx.set_source(g)
    ctx.arc(x, y, r, 0, 2 * math.pi)
    ctx.fill()


# ------------------------------------------------------------------ poses relevées sur la référence
# poses.json (ajuster_poses.py) : position, taille et angles de notre squelette, image par image.
_REL = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'poses.json')))
_NOMS = ['x', 'y', 'k', 'larg', 'rot', 'jg1', 'jg2', 'jd1', 'jd2', 'bg1', 'bg2', 'bd1', 'bd2']


def _valide(f):
    return 0 <= f < len(_REL) and _REL[f]['p'] is not None and _REL[f]['iou'] >= 0.58


def rel(f, seuil=0.58):
    """Paramètres lissés (moyenne sur 5 images voisines du même plan), ou None."""
    g = f
    if not _valide(g):
        proches = [q for q in (f - 1, f + 1, f - 2, f + 2, f - 3, f + 3) if _valide(q)]
        if not proches:
            return None
        g = proches[0]
    base = _REL[g]['p']
    vals = []
    for q in range(g - 2, g + 3):
        if _valide(q) and abs(_REL[q]['p'][0] - base[0]) < 60 and abs(_REL[q]['p'][2] - base[2]) < 0.15:
            vals.append(_REL[q]['p'])
    m = []
    for i in range(len(base)):
        if i >= 5:
            # moyenne d'angles autour de la valeur centrale
            m.append(base[i] + sum(((v[i] - base[i] + 180) % 360 - 180) for v in vals) / len(vals))
        else:
            m.append(sum(v[i] for v in vals) / len(vals))
    d = dict(zip(_NOMS, m))
    d['pose'] = dict(jg=(d['jg1'], d['jg2']), jd=(d['jd1'], d['jd2']), bg=(d['bg1'], d['bg2']), bd=(d['bd1'], d['bd2']))
    return d


# ------------------------------------------------------------------ personnage articulé
POSES = {
    'debout':    dict(bg=(-4, -2), bd=(4, 2), jg=(0, 0), jd=(0, 0)),
    'd0':        dict(bg=(-82, -160), bd=(44, 172), jg=(-3, 0), jd=(3, 0)),
    'd1':        dict(bg=(-48, -42), bd=(44, 172), jg=(-3, 0), jd=(3, 0)),
    'd2':        dict(bg=(-55, -125), bd=(44, 172), jg=(-3, 0), jd=(3, 0)),
    'd3':        dict(bg=(-44, -172), bd=(122, 172), jg=(-3, 0), jd=(3, 0)),
    'd4':        dict(bg=(-44, -172), bd=(88, 70), jg=(-3, 0), jd=(3, 0)),
    'd5':        dict(bg=(-44, -172), bd=(68, -2), jg=(-3, 0), jd=(3, 0)),
    'd6':        dict(bg=(-110, -176), bd=(50, 168), jg=(-3, 0), jd=(3, 0)),
    'd7':        dict(bg=(-135, -178), bd=(44, 172), jg=(-3, 0), jd=(3, 0)),
    'd8':        dict(bg=(-48, -40), bd=(44, 172), jg=(-3, 0), jd=(3, 0)),
    'd9':        dict(bg=(-58, -130), bd=(44, 172), jg=(-3, 0), jd=(3, 0)),
    'c0':        dict(bg=(-150, -175), bd=(60, 160), jg=(-3, 0), jd=(3, 0)),
    'c1':        dict(bg=(-60, -165), bd=(95, 92), jg=(-3, 0), jd=(3, 0)),
    'c2':        dict(bg=(-50, -170), bd=(150, 175), jg=(-3, 0), jd=(3, 0)),
    'c3':        dict(bg=(-55, -170), bd=(135, 120), jg=(-3, 0), jd=(3, 0)),
    'c4':        dict(bg=(-60, -168), bd=(92, -8), jg=(-3, 0), jd=(3, 0)),
    'c5':        dict(bg=(-160, -178), bd=(50, 165), jg=(-3, 0), jd=(3, 0)),
    'c6':        dict(bg=(-95, -100), bd=(50, 165), jg=(-3, 0), jd=(3, 0)),
    'c7':        dict(bg=(-40, -10), bd=(48, 168), jg=(-3, 0), jd=(3, 0)),
    'swing1':    dict(bg=(-150, -172), bd=(30, 60), jg=(-2, 0), jd=(2, 0)),
    'swing2':    dict(bg=(-100, -150), bd=(95, 100), jg=(-2, 0), jd=(2, 0)),
    'swing3':    dict(bg=(-60, -175), bd=(70, 150), jg=(-2, 0), jd=(2, 0)),
    'vr':        dict(bg=(-44, -172), bd=(44, 172), jg=(0, 0), jd=(0, 0)),
    'vr2':       dict(bg=(-52, -165), bd=(38, 176), jg=(0, 0), jd=(0, 0)),
    'vr3':       dict(bg=(-38, -178), bd=(50, 166), jg=(0, 0), jd=(0, 0)),
    'bras':      dict(bg=(-4, -2), bd=(80, 88), jg=(0, 0), jd=(0, 0)),
    'tete':      dict(bg=(-4, -2), bd=(125, -150), jg=(0, 0), jd=(0, 0)),
    'deux':      dict(bg=(-125, 150), bd=(125, -150), jg=(0, 0), jd=(0, 0)),
    'lache':     dict(bg=(-4, -2), bd=(40, 20), jg=(0, 0), jd=(0, 0)),
    'tel':       dict(bg=(-4, -2), bd=(35, 168), jg=(0, 0), jd=(0, 0)),
    'etire':     dict(bg=(-172, -178), bd=(172, 178), jg=(-4, -2), jd=(4, 2)),
    'etire2':    dict(bg=(-150, -160), bd=(150, 160), jg=(-4, -2), jd=(4, 2)),
    'poings':    dict(bg=(-25, -150), bd=(25, 150), jg=(-3, -2), jd=(3, 2)),
    'curl':      dict(bg=(-6, -170), bd=(6, 170), jg=(0, 0), jd=(0, 0)),
    'curl0':     dict(bg=(-6, -10), bd=(6, 10), jg=(0, 0), jd=(0, 0)),
}


def mix(p, q, t):
    return {k: tuple(a + (b - a) * t for a, b in zip(p[k], q[k])) for k in p}


def pose_a(cles, f):
    """cles : liste (image, nom de pose) ; interpolation adoucie entre les clés."""
    if f <= cles[0][0]:
        return POSES[cles[0][1]]
    for (f0, p0), (f1, p1) in zip(cles, cles[1:]):
        if f0 <= f < f1:
            return mix(POSES[p0], POSES[p1], ease_retour((f - f0) / (f1 - f0)))
    return POSES[cles[-1][1]]


def direc(a):
    r = math.radians(a)
    return math.sin(r), math.cos(r)


def stickman(ctx, x, y, pose, k=1.0, rot=0.0, casque=False, manettes=False, tel=False, larg=1.0, givre=False,
             lueur=0.18, tete_r=None, analyse=None):
    """x, y : point entre les pieds. rot : rotation de tout le corps autour des pieds (degrés)."""
    LJ, LT, LB = 206 * k, 209 * k, 158 * k
    ep_t, ep_j, ep_b = 62 * k * larg, 38 * k * (0.85 + 0.15 * larg), 33 * k * (0.5 + 0.5 * larg)
    ep = ep_t
    fr = FRAME[0]
    pose = {kk: (a + 1.2 * math.sin(fr / 13 + i * 1.7), b + 1.6 * math.sin(fr / 11 + i * 2.3))
            for i, (kk, (a, b)) in enumerate(pose.items())}
    souffle = 1 + 0.012 * math.sin(fr / 9)
    ctx.save()
    ctx.translate(x, y)
    if abs(rot) < 25:
        ctx.save()
        ctx.scale(1, 0.18)
        g0 = cairo.RadialGradient(0, 0, 10 * k, 0, 0, 120 * k)
        g0.add_color_stop_rgba(0, 0, 0, 0.05, 0.55)
        g0.add_color_stop_rgba(1, 0, 0, 0.05, 0)
        ctx.set_source(g0)
        ctx.arc(0, 0, 120 * k, 0, 2 * math.pi)
        ctx.fill()
        ctx.restore()
    ctx.rotate(math.radians(-rot))
    ctx.scale(1, souffle)
    hanche = (0, -2 * LJ)
    cou = (0, hanche[1] - LT)
    segs = []
    for cote, (h1, h2) in (('g', pose['jg']), ('d', pose['jd'])):
        dx = (-1 if cote == 'g' else 1) * (ep_j / 2 + 1 * k)
        a = (hanche[0] + dx, hanche[1])
        d1 = direc(h1)
        b = (a[0] + d1[0] * LJ, a[1] + d1[1] * LJ)
        d2 = direc(h2)
        c = (b[0] + d2[0] * LJ, b[1] + d2[1] * LJ)
        segs.append((a, b, c, ep_j))
    mains = []
    m_coude = []
    for cote, (h1, h2) in (('g', pose['bg']), ('d', pose['bd'])):
        a = (cou[0] + (-1 if cote == 'g' else 1) * (ep_t / 2 + ep_b / 2 - 2 * k), cou[1] - 16 * k)
        d1 = direc(h1)
        b = (a[0] + d1[0] * LB, a[1] + d1[1] * LB)
        d2 = direc(h2)
        c = (b[0] + d2[0] * LB, b[1] + d2[1] * LB)
        segs.append((a, b, c, ep_b))
        mains.append(c)
        m_coude.append(b)
    if larg > 1.05:
        # torse en V : épaules larges, taille fine
        v = larg - 1
        w_ep, w_ta = 62 * k * (1 + 1.25 * v), 62 * k * (1 + 0.1 * v)
        y0, y1 = cou[1] + w_ep * 0.25, hanche[1] - w_ta * 0.3
        n = 10
        for j in range(n):
            u0, u1 = j / n, (j + 1) / n
            wj = w_ep + (w_ta - w_ep) * (u0 + u1) / 2
            p0, p1 = (0, y0 + (y1 - y0) * u0), (0, y0 + (y1 - y0) * u1)
            segs.append((p0, p1, p1, wj))
    else:
        segs.append(((0, cou[1] + ep_t * 0.3), (0, hanche[1] - ep_t * 0.3), (0, hanche[1] - ep_t * 0.3), ep_t))
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.set_line_join(cairo.LINE_JOIN_ROUND)

    def trace(plus=0.0, src=None):
        for a, b, c, w in segs:
            ctx.move_to(*a)
            ctx.line_to(*b)
            ctx.line_to(*c)
            ctx.set_line_width(w + plus)
            ctx.set_source(src) if not isinstance(src, tuple) else ctx.set_source_rgba(*src)
            ctx.stroke()

    tr = tete_r or 52 * k
    tete = (cou[0], cou[1] - tr - 62 * k)
    tete = (tete[0] + TETE_DX[0], tete[1] + abs(TETE_DX[0]) * 0.3)
    trace(46 * k, (0.7, 0.8, 1, lueur * 0.6))
    trace(22 * k, (0.7, 0.8, 1, lueur * 0.9))
    halo(ctx, tete[0], tete[1], tr * 1.8, (0.7, 0.8, 1), lueur * 1.2)
    trace(10 * k, (*ENCRE, 1))
    ctx.arc(*tete, tr + 5 * k, 0, 2 * math.pi)
    ctx.set_source_rgb(*ENCRE)
    ctx.fill()
    g = cairo.LinearGradient(0, tete[1], 0, 0)
    g.add_color_stop_rgb(0, 1, 1, 1)
    g.add_color_stop_rgb(1, *hexa('#d9def6'))
    trace(0, g)
    ctx.set_source(g)
    ctx.arc(*tete, tr, 0, 2 * math.pi)
    ctx.fill()
    if givre:
        # visage « flouté » façon verre dépoli
        ctx.save()
        ctx.arc(*tete, tr, 0, 2 * math.pi)
        ctx.clip()
        ctx.set_source_rgb(*hexa('#bcd3f5'))
        ctx.paint()
        rng = np.random.default_rng(3)
        ctx.set_line_width(2.2 * k)
        for _ in range(90):
            cx_, cy_ = tete[0] + rng.uniform(-tr, tr), tete[1] + rng.uniform(-tr, tr)
            ctx.arc(cx_, cy_, rng.uniform(3, 9) * k, 0, 2 * math.pi)
            ctx.set_source_rgba(0.35, 0.55, 0.9, 0.55)
            ctx.stroke()
        ctx.restore()
        ctx.arc(*tete, tr, 0, 2 * math.pi)
        ctx.set_source_rgb(*ENCRE)
        ctx.set_line_width(4 * k)
        ctx.stroke()
    if analyse is not None:
        # tout le corps passe au bleu et se fait scanner
        ctx.push_group()
        gb = cairo.LinearGradient(0, tete[1], 0, 0)
        gb.add_color_stop_rgb(0, *hexa('#cfe2ff'))
        gb.add_color_stop_rgb(1, *hexa('#6f9bf0'))
        trace(0, gb)
        ctx.set_operator(cairo.OPERATOR_ATOP)
        haut_c = tete[1] - tr
        for j in range(int(-haut_c // (40 * k))):
            yy = -j * 40 * k
            ctx.rectangle(-400 * k, yy - 1.5 * k, 800 * k, 3 * k)
        ctx.set_source_rgba(0.15, 0.3, 0.7, 0.18)
        ctx.fill()
        ys_ = haut_c + (-haut_c) * (0.5 + 0.5 * math.cos(analyse * 2 * math.pi * 2.2))
        gl = cairo.LinearGradient(0, ys_ - 30 * k, 0, ys_ + 30 * k)
        gl.add_color_stop_rgba(0, 1, 1, 1, 0)
        gl.add_color_stop_rgba(0.5, 1, 1, 1, 0.95)
        gl.add_color_stop_rgba(1, 1, 1, 1, 0)
        ctx.set_source(gl)
        ctx.rectangle(-400 * k, ys_ - 30 * k, 800 * k, 60 * k)
        ctx.fill()
        ctx.pop_group_to_source()
        ctx.paint()
        tete_analyse(ctx, tete, tr, k, analyse)
    if casque:
        casque_vr(ctx, tete[0], tete[1] + 4 * k, tr, casque if isinstance(casque, float) else 1.0)
    if manettes:
        for m in mains:
            ctx.set_line_width(9 * k)
            ctx.set_source_rgb(*ENCRE)
            ctx.arc(m[0], m[1] + (-24 if m[1] < m_coude[mains.index(m)][1] else 24) * k, 24 * k, 0, 2 * math.pi)
            ctx.stroke_preserve()
            ctx.set_source_rgb(*hexa('#e9ecf8'))
            ctx.set_line_width(5 * k)
            ctx.stroke()
    if tel:
        m = mains[1]
        rrect(ctx, m[0] - 14 * k, m[1] - 64 * k, 34 * k, 62 * k, 8 * k)
        ctx.set_source_rgb(*hexa('#1a2040'))
        ctx.fill_preserve()
        ctx.set_source_rgb(*ENCRE)
        ctx.set_line_width(4 * k)
        ctx.stroke()
        halo(ctx, m[0] + 3 * k, m[1] - 34 * k, 70 * k, (0.55, 0.7, 1), 0.35)
    ctx.restore()
    return tete


def tete_analyse(ctx, tete, tr, k, t):
    """Tête bleue qui « scanne » sa croissance : règle, barres qui montent, ligne de scan."""
    ctx.save()
    ctx.arc(*tete, tr, 0, 2 * math.pi)
    ctx.clip()
    g = cairo.RadialGradient(tete[0], tete[1] - tr * 0.3, 2, tete[0], tete[1], tr)
    g.add_color_stop_rgb(0, *hexa('#cfe2ff'))
    g.add_color_stop_rgb(1, *hexa('#6f9bf0'))
    ctx.set_source(g)
    ctx.paint()
    # règle graduée à gauche
    for j in range(12):
        yy = tete[1] + tr - j * tr / 6
        ctx.move_to(tete[0] - tr * 0.75, yy)
        ctx.line_to(tete[0] - tr * (0.58 if j % 3 else 0.45), yy)
    ctx.set_source_rgba(0.1, 0.2, 0.5, 0.8)
    ctx.set_line_width(2.2 * k)
    ctx.stroke()
    # barres de croissance qui montent
    for j in range(4):
        h = tr * (0.35 + 0.25 * j) * clamp(t * 1.6 - j * 0.18)
        x0 = tete[0] - tr * 0.3 + j * tr * 0.26
        ctx.rectangle(x0, tete[1] + tr * 0.62 - h, tr * 0.17, h)
    ctx.set_source_rgba(0.12, 0.27, 0.65, 0.85)
    ctx.fill()
    # flèche vers le haut
    a = clamp(t * 2 - 0.8)
    if a > 0:
        ctx.move_to(tete[0] + tr * 0.55, tete[1] - tr * 0.55)
        ctx.line_to(tete[0] + tr * 0.35, tete[1] - tr * 0.3)
        ctx.line_to(tete[0] + tr * 0.75, tete[1] - tr * 0.3)
        ctx.close_path()
        ctx.set_source_rgba(1, 0.69, 0.18, a)
        ctx.fill()
    # ligne de scan qui monte et descend
    ys = tete[1] + tr * math.cos(t * 2 * math.pi * 2.2)
    gl = cairo.LinearGradient(0, ys - 14 * k, 0, ys + 14 * k)
    gl.add_color_stop_rgba(0, 1, 1, 1, 0)
    gl.add_color_stop_rgba(0.5, 1, 1, 1, 0.9)
    gl.add_color_stop_rgba(1, 1, 1, 1, 0)
    ctx.set_source(gl)
    ctx.rectangle(tete[0] - tr, ys - 14 * k, 2 * tr, 28 * k)
    ctx.fill()
    ctx.restore()
    halo(ctx, tete[0], tete[1], tr * 2.2, (0.4, 0.6, 1), 0.35)
    ctx.arc(*tete, tr, 0, 2 * math.pi)
    ctx.set_source_rgb(*ENCRE)
    ctx.set_line_width(5 * k)
    ctx.stroke()


def casque_vr(ctx, cx, cy, r, montee=1.0):
    """Casque VR posé sur les yeux (montee=1) ou remonté sur le front (montee=0)."""
    cy = cy - (1 - montee) * r * 1.25
    if montee > 0.5:
        halo(ctx, cx, cy, r * 2.4, (0.35, 0.55, 1), 0.32 + 0.08 * math.sin(FRAME[0] / 3))
    hb = r * 0.66
    # sangle autour de la tête et sangle du dessus
    ctx.set_source_rgb(*hexa('#2a3260'))
    ctx.set_line_width(r * 0.2)
    ctx.arc(cx, cy + r * 0.05, r * 1.0, math.pi * 1.08, math.pi * 1.92)
    ctx.stroke()
    ctx.move_to(cx, cy - hb / 2)
    ctx.line_to(cx, cy - r * 1.02)
    ctx.set_line_width(r * 0.24)
    ctx.set_source_rgb(*ENCRE)
    ctx.stroke_preserve()
    ctx.set_line_width(r * 0.14)
    ctx.set_source_rgb(*hexa('#3a4478'))
    ctx.stroke()
    # visière
    rrect(ctx, cx - r * 1.08, cy - hb / 2, r * 2.16, hb, hb / 2.6)
    ctx.set_source_rgb(*ENCRE)
    ctx.set_line_width(r * 0.16)
    ctx.stroke_preserve()
    g = cairo.LinearGradient(0, cy - hb / 2, 0, cy + hb / 2)
    g.add_color_stop_rgb(0, *hexa('#f4f6fc'))
    g.add_color_stop_rgb(0.7, *hexa('#dfe3f2'))
    g.add_color_stop_rgb(1, *hexa('#cfd6ee'))
    ctx.set_source(g)
    ctx.fill()
    # bande bleue lumineuse en bas de la visière
    ctx.save()
    rrect(ctx, cx - r * 1.08, cy - hb / 2, r * 2.16, hb, hb / 2.6)
    ctx.clip()
    ctx.rectangle(cx - r * 0.75, cy + hb * 0.22, r * 1.5, hb * 0.2)
    ctx.set_source_rgb(*hexa('#7fb6ff'))
    ctx.fill()
    ctx.restore()
    # deux points de chaque côté
    for dx in (-0.78, 0.78):
        for dy in (-0.17, 0.17):
            ctx.arc(cx + dx * r, cy + dy * r, r * 0.09, 0, 2 * math.pi)
            ctx.set_source_rgb(*hexa('#2a3260'))
            ctx.fill()


def perso_couleur(ctx, x, y, haut, cheveux, k=1.0, assis=False, tete_penchee=0.0, livre=False, sans_jambes=False,
                  court=False):
    """Personnage secondaire (vêtements de couleur, visage gris clair)."""
    ctx.save()
    ctx.translate(x, y)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    if assis and sans_jambes:
        base = -20 * k
        corps_h = 170 * k
    elif assis:
        # jambes croisées
        for sx in (-1, 1):
            ctx.move_to(0, -10 * k)
            ctx.curve_to(sx * 70 * k, -10 * k, sx * 80 * k, 30 * k, -sx * 20 * k, 30 * k)
        ctx.set_line_width(46 * k)
        ctx.set_source_rgb(*ENCRE)
        ctx.stroke_preserve()
        ctx.set_line_width(38 * k)
        ctx.set_source_rgb(*hexa('#7a6aa8'))
        ctx.stroke()
        base = -20 * k
        corps_h = 150 * k
    else:
        for dx in (-18, 18):
            ctx.move_to(dx * k, 0)
            ctx.line_to(dx * k, -260 * k)
        ctx.set_line_width(40 * k)
        ctx.set_source_rgb(*ENCRE)
        ctx.stroke_preserve()
        ctx.set_line_width(32 * k)
        ctx.set_source_rgb(*hexa('#4a4f7a'))
        ctx.stroke()
        base = -250 * k
        corps_h = 220 * k
    rrect(ctx, -55 * k, base - corps_h, 110 * k, corps_h + 10 * k, 40 * k)
    ctx.set_source_rgb(*hexa(haut))
    ctx.fill_preserve()
    ctx.set_source_rgb(*ENCRE)
    ctx.set_line_width(6 * k)
    ctx.stroke()
    # bras croisés devant / livre
    if livre:
        rrect(ctx, -60 * k, base - 70 * k, 120 * k, 60 * k, 6 * k)
        ctx.set_source_rgb(*hexa('#f1efe6'))
        ctx.fill_preserve()
        ctx.set_source_rgb(*ENCRE)
        ctx.set_line_width(4 * k)
        ctx.stroke()
        ctx.move_to(0, base - 70 * k)
        ctx.line_to(0, base - 10 * k)
        ctx.stroke()
    else:
        for sx in (-1, 1):
            ctx.move_to(sx * 48 * k, base - corps_h + 30 * k)
            ctx.curve_to(sx * 60 * k, base - 60 * k, -sx * 10 * k, base - 50 * k, -sx * 20 * k, base - 60 * k)
            ctx.set_line_width(30 * k)
            ctx.set_source_rgb(*ENCRE)
            ctx.stroke_preserve()
            ctx.set_line_width(22 * k)
            ctx.set_source_rgb(*hexa(haut))
            ctx.stroke()
    hx, hy = 0, base - corps_h - 48 * k
    ctx.save()
    ctx.translate(hx, hy)
    ctx.rotate(tete_penchee)
    if court:
        # cheveux courts (garçon)
        ctx.arc(0, 4 * k, 50 * k, math.pi * 0.92, math.pi * 2.08)
        ctx.line_to(47 * k, -6 * k)
        ctx.curve_to(20 * k, -22 * k, -20 * k, -22 * k, -47 * k, -6 * k)
        ctx.close_path()
    else:
        ctx.arc(0, -4 * k, 56 * k, math.pi * 0.95, math.pi * 2.05)
        ctx.line_to(56 * k, 60 * k)
        ctx.line_to(36 * k, 60 * k)
        ctx.line_to(36 * k, 0)
        ctx.line_to(-36 * k, 0)
        ctx.line_to(-36 * k, 60 * k)
        ctx.line_to(-56 * k, 60 * k)
        ctx.close_path()
    ctx.set_source_rgb(*hexa(cheveux))
    ctx.fill_preserve()
    ctx.set_source_rgb(*ENCRE)
    ctx.set_line_width(5 * k)
    ctx.stroke()
    ctx.arc(0, 4 * k, 42 * k, 0, 2 * math.pi)
    ctx.set_source_rgb(*hexa('#9da3c4'))
    ctx.fill_preserve()
    ctx.set_source_rgb(*ENCRE)
    ctx.stroke()
    ctx.restore()
    ctx.restore()


# ------------------------------------------------------------------ bulles, cartes, cartons
def bulle(ctx, cx, cy, lignes, f, a, b, queue, pensee=False, taille=43):
    global POLICE
    ancienne = POLICE
    POLICE = 'Kdam Thmor Pro'
    try:
        _bulle(ctx, cx, cy, lignes, f, a, b, queue, pensee, taille)
    finally:
        POLICE = ancienne


def _bulle(ctx, cx, cy, lignes, f, a, b, queue, pensee, taille):
    s, al = pop(f, a, b)
    if al <= 0:
        return
    tw = max(largeur_texte(ctx, l, taille, 0.11) for l in lignes)
    w = tw + 122
    h = taille * 1.3 * len(lignes) + 46
    ctx.save()
    ctx.translate(cx, cy + h / 2)
    ctx.scale(s, s)
    ctx.translate(-cx, -(cy + h / 2))
    ctx.push_group()
    x, y = cx - w / 2, cy
    if pensee:
        rb = 36
        n = max(4, int((w - 2 * rb) / (rb * 1.25)) + 1)
        bosses = [(x + rb + (w - 2 * rb) * j / (n - 1), y + rb * 0.7) for j in range(n)]
        bosses += [(x + rb + (w - 2 * rb) * j / (n - 1), y + h - rb * 0.7) for j in range(n)]
        bosses += [(x + rb * 0.6, y + h / 2), (x + w - rb * 0.6, y + h / 2)]
        for qx, qy, rr in [(queue[0] + 30, y + h + 30, 15), (queue[0] + 10, y + h + 70, 9)]:
            bosses.append(None)
            ctx.new_sub_path()
            ctx.arc(qx, qy, rr, 0, 2 * math.pi)
        for p in bosses:
            if p:
                ctx.new_sub_path()
                ctx.arc(p[0], p[1], rb, 0, 2 * math.pi)
        rrect(ctx, x + rb * 0.4, y + rb * 0.4, w - rb * 0.8, h - rb * 0.8, 10)
        ctx.set_source_rgb(*ENCRE)
        ctx.set_line_width(10)
        ctx.stroke_preserve()
        ctx.set_source_rgb(*hexa('#f5f6fc'))
        ctx.fill()
    else:
        rrect(ctx, x, y, w, h, 40)
        qx = clamp(queue[0], x + 50, x + w - 50)
        ctx.move_to(qx - 18, y + h - 2)
        ctx.line_to(queue[0] + (qx - queue[0]) * 0.4, y + h + 34)
        ctx.line_to(qx + 18, y + h - 2)
        ctx.close_path()
        g = cairo.LinearGradient(0, y, 0, y + h)
        g.add_color_stop_rgb(0, 1, 1, 1)
        g.add_color_stop_rgb(1, *hexa('#e2e6f4'))
        ctx.set_source(g)
        ctx.fill_preserve()
        ctx.set_source_rgb(*ENCRE)
        ctx.set_line_width(10)
        ctx.stroke()
    texte(ctx, lignes, cx, y + h / 2, taille, (0.1, 0.11, 0.2), esp=0.11, interligne=1.3)
    ctx.pop_group_to_source()
    ctx.paint_with_alpha(al)
    ctx.restore()


def mot_flottant(ctx, txt, x, y, f, a, b, taille=56, couleur=(1, 1, 1), etiquette=False):
    s, al = pop(f, a, b, 4)
    if al <= 0:
        return
    ctx.save()
    ctx.translate(x, y - 10 * (f - a) / max(1, b - a))
    ctx.scale(s, s)
    if etiquette:
        global POLICE
        anc = POLICE
        POLICE = 'Kdam Thmor Pro'
        w = largeur_texte(ctx, txt, taille, 0.06) + 22
        rrect(ctx, -w / 2, -taille * 0.62, w, taille * 1.2, 6)
        ctx.set_source_rgba(0.05, 0.06, 0.12, 0.85 * al)
        ctx.fill()
        texte(ctx, [txt], 0, 0, taille, couleur, al, esp=0.06)
        POLICE = anc
    else:
        texte(ctx, [txt], 0, 0, taille, couleur, al, ombre=True)
    ctx.restore()


def carton(ctx, txt, f, a, b, y=360, taille=46):
    al = clamp((f - a) / 6) * clamp((b - f) / 6)
    if al <= 0:
        return
    texte(ctx, [txt], W / 2, y, taille, (0.93, 0.95, 1), al, esp=0.16, ombre=True)


def icone_grandimi(ctx, x, y, t):
    rrect(ctx, x, y, t, t, t * 0.24)
    g = cairo.LinearGradient(x, y, x + t, y + t)
    g.add_color_stop_rgb(0, *hexa('#3b6cf0'))
    g.add_color_stop_rgb(1, *hexa('#1b2f8a'))
    ctx.set_source(g)
    ctx.fill()
    # bonhomme + flèche vers le haut
    cx = x + t * 0.42
    ctx.set_source_rgb(1, 1, 1)
    ctx.arc(cx, y + t * 0.26, t * 0.09, 0, 2 * math.pi)
    ctx.fill()
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.set_line_width(t * 0.11)
    ctx.move_to(cx, y + t * 0.4)
    ctx.line_to(cx, y + t * 0.8)
    ctx.stroke()
    ctx.set_line_width(t * 0.07)
    ax = x + t * 0.72
    ctx.move_to(ax, y + t * 0.8)
    ctx.line_to(ax, y + t * 0.2)
    ctx.move_to(ax - t * 0.1, y + t * 0.32)
    ctx.line_to(ax, y + t * 0.2)
    ctx.line_to(ax + t * 0.1, y + t * 0.32)
    ctx.stroke()


def carte_taille(ctx, cx, cy, valeur, f, a, b, doree=False, label='TAILLE :', sous=None):
    s, al = pop(f, a, b, 7)
    if al <= 0:
        return
    w, h = 400, 250
    ctx.save()
    ctx.translate(cx, cy)
    ctx.scale(s, s)
    ctx.push_group()
    if doree:
        halo(ctx, 0, 0, 330, (1, 0.7, 0.2), 0.25)
    rrect(ctx, -w / 2, -h / 2, w, h, 30)
    ctx.set_source_rgba(*hexa('#151d44'), 0.94)
    ctx.fill_preserve()
    ctx.set_source_rgb(*(hexa('#f4a93a') if doree else hexa('#3a4888')))
    ctx.set_line_width(5)
    ctx.stroke()
    texte(ctx, [label], 0, -h / 2 + 62, 28, (0.62, 0.67, 0.85), esp=0.2)
    if sous:
        texte(ctx, [sous], 0, h / 2 - 26, 26, hexa('#ffd27a'), esp=0.2)
    texte(ctx, [valeur], 0, 30, 96, hexa('#ffb02e') if doree else (0.86, 0.88, 0.95), esp=0.03)
    ctx.pop_group_to_source()
    ctx.paint_with_alpha(al)
    ctx.restore()


def notif(ctx, f, a, b):
    s, al = pop(f, a, b, 7)
    if al <= 0:
        return
    w, h = 880, 190
    x, y = (W - w) / 2, 430 + (1 - s) * -80
    ctx.push_group()
    rrect(ctx, x, y, w, h, 34)
    ctx.set_source_rgba(*hexa('#141b40'), 0.95)
    ctx.fill_preserve()
    ctx.set_source_rgb(*hexa('#3a4888'))
    ctx.set_line_width(4)
    ctx.stroke()
    ctx.select_font_face(POLICE, cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD)
    ctx.set_font_size(28)
    ctx.set_source_rgb(0.62, 0.67, 0.85)
    ctx.move_to(x + 50, y + 58)
    ctx.show_text('TON PROGRAMME')
    ctx.move_to(x + w - 40 - ctx.text_extents('À L\'INSTANT').x_advance, y + 58)
    ctx.show_text('À L\'INSTANT')
    ctx.set_font_size(42)
    ctx.set_source_rgb(1, 1, 1)
    ctx.move_to(x + 50, y + 112)
    ctx.show_text('JOUR 1 : C\'EST PARTI.')
    ctx.set_source_rgb(*hexa('#ffb02e'))
    ctx.move_to(x + 50, y + 160)
    ctx.show_text('OBJECTIF : 1M85.')
    ctx.pop_group_to_source()
    ctx.paint_with_alpha(al)


def checklist(ctx, items, coches, f, a, b, x=640, y=620):
    al = clamp((f - a) / 5) * clamp((b - f) / 5)
    if al <= 0:
        return
    dx = (1 - ease((f - a) / 8)) * 120
    ctx.push_group()
    w, h = 370, 60 * len(items) + 40
    rrect(ctx, x + dx, y, w, h, 26)
    ctx.set_source_rgba(*hexa('#141b40'), 0.92)
    ctx.fill_preserve()
    ctx.set_source_rgb(*hexa('#3a4888'))
    ctx.set_line_width(4)
    ctx.stroke()
    for j, it in enumerate(items):
        yy = y + 30 + j * 60
        fait = f >= coches[j]
        rrect(ctx, x + dx + 24, yy, 40, 40, 9)
        ctx.set_source_rgb(*(hexa('#e9ecf8') if fait else hexa('#2a3366')))
        ctx.fill_preserve()
        ctx.set_source_rgb(*hexa('#8d97c8'))
        ctx.set_line_width(3)
        ctx.stroke()
        if fait:
            t = ease((f - coches[j]) / 5)
            ctx.set_source_rgb(*ENCRE)
            ctx.set_line_width(6)
            ctx.set_line_cap(cairo.LINE_CAP_ROUND)
            ctx.move_to(x + dx + 33, yy + 21)
            ctx.line_to(x + dx + 42, yy + 30)
            ctx.line_to(x + dx + 42 + 14 * t, yy + 30 - 18 * t)
            ctx.stroke()
        ctx.select_font_face(POLICE, cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD)
        ctx.set_font_size(34)
        ctx.set_source_rgb(*((1, 1, 1) if fait else (0.5, 0.55, 0.75)))
        ctx.move_to(x + dx + 82, yy + 33)
        ctx.show_text(it)
    ctx.pop_group_to_source()
    ctx.paint_with_alpha(al)


# ------------------------------------------------------------------ décors
def sol_et_mur(ctx, mur=('#0b1333', '#1d2a5e'), sol=('#141d4a', '#060a20'), ysol=1180):
    g = cairo.LinearGradient(0, 0, 0, ysol)
    g.add_color_stop_rgb(0, *hexa(mur[0]))
    g.add_color_stop_rgb(1, *hexa(mur[1]))
    ctx.set_source(g)
    ctx.rectangle(0, 0, W, ysol)
    ctx.fill()
    g = cairo.LinearGradient(0, ysol, 0, H)
    g.add_color_stop_rgb(0, *hexa(sol[0]))
    g.add_color_stop_rgb(1, *hexa(sol[1]))
    ctx.set_source(g)
    ctx.rectangle(0, ysol, W, H - ysol)
    ctx.fill()
    ctx.set_source_rgb(*hexa('#26336e'))
    ctx.rectangle(0, ysol - 16, W, 18)
    ctx.fill()
    ctx.set_line_width(3)
    ctx.set_source_rgba(*hexa('#28346f'), 0.5)
    for k in range(-4, 10):
        ctx.move_to(540 + k * 105, ysol)
        ctx.line_to(540 + k * 330, H)
        ctx.stroke()


def guirlande(ctx, f, x0, x1, y):
    ctx.set_source_rgba(*hexa('#9aa6d8'), 0.45)
    ctx.set_line_width(2)
    n = 7
    pas = (x1 - x0) / n
    ctx.move_to(x0, y)
    for k in range(n):
        a = x0 + k * pas
        ctx.curve_to(a + pas / 3, y + 26, a + 2 * pas / 3, y + 26, a + pas, y)
    ctx.stroke()
    for k in range(22):
        x = x0 + (x1 - x0) * k / 21
        u = ((x - x0) % pas) / pas
        yy = y + 26 * 0.75 * 4 * u * (1 - u)
        a = 0.55 + 0.45 * math.sin(f / 30 * 3 + k * 1.9)
        halo(ctx, x, yy, 16, (1, 0.97, 0.88), a * 0.8)
        ctx.arc(x, yy, 3.5, 0, 2 * math.pi)
        ctx.set_source_rgba(1, 1, 1, a)
        ctx.fill()


def tableau(ctx, x, y, w, h):
    rrect(ctx, x, y, w, h, 8)
    ctx.set_source_rgb(*hexa('#2c3c86'))
    ctx.fill_preserve()
    ctx.set_source_rgb(*ENCRE)
    ctx.set_line_width(6)
    ctx.stroke()
    ctx.set_source_rgb(*hexa('#5c77cf'))
    ctx.move_to(x + 8, y + h - 8)
    ctx.line_to(x + w * 0.35, y + h * 0.45)
    ctx.line_to(x + w * 0.6, y + h * 0.7)
    ctx.line_to(x + w * 0.75, y + h * 0.55)
    ctx.line_to(x + w - 8, y + h - 8)
    ctx.close_path()
    ctx.fill()
    ctx.arc(x + w * 0.68, y + h * 0.25, w * 0.1, 0, 2 * math.pi)
    ctx.set_source_rgb(*hexa('#d6defa'))
    ctx.fill()


def fenetre_ville(ctx, x, y, w, h):
    rrect(ctx, x, y, w, h, 10)
    ctx.set_source_rgb(*hexa('#0e1638'))
    ctx.fill()
    rng = np.random.default_rng(7)
    bx = x + 8
    while bx < x + w - 10:
        bw = rng.integers(40, 80)
        bh = rng.integers(90, h - 40)
        ctx.set_source_rgb(*hexa('#1a2554'))
        ctx.rectangle(bx, y + h - bh, min(bw, x + w - bx - 8), bh)
        ctx.fill()
        for _ in range(5):
            wx = bx + 8 + rng.integers(0, max(1, bw - 22))
            wy = y + h - bh + 12 + rng.integers(0, max(1, bh - 30))
            if wx < x + w - 16:
                ctx.set_source_rgba(*hexa('#f2c66b'), 0.8)
                ctx.rectangle(wx, wy, 8, 11)
                ctx.fill()
        bx += bw + 6
    rrect(ctx, x, y, w, h, 10)
    ctx.set_source_rgb(*hexa('#2c3a7a'))
    ctx.set_line_width(14)
    ctx.stroke()
    ctx.rectangle(x + w / 2 - 6, y, 12, h)
    ctx.fill()


def lampe_chevet(ctx, x, y, allumee=True):
    if allumee:
        halo(ctx, x, y - 80, 170, (1, 0.85, 0.55), 0.35)
    ctx.set_source_rgb(*hexa('#c8cde3'))
    ctx.rectangle(x - 4, y - 70, 8, 70)
    ctx.fill()
    ctx.move_to(x - 40, y - 70)
    ctx.line_to(x + 40, y - 70)
    ctx.line_to(x + 26, y - 130)
    ctx.line_to(x - 26, y - 130)
    ctx.close_path()
    ctx.set_source_rgb(*hexa('#f6f0dc'))
    ctx.fill_preserve()
    ctx.set_source_rgb(*ENCRE)
    ctx.set_line_width(4)
    ctx.stroke()
    rrect(ctx, x - 26, y - 6, 52, 12, 4)
    ctx.set_source_rgb(*hexa('#c8cde3'))
    ctx.fill()


def table_nuit(ctx, x, y, w=150, h=160):
    rrect(ctx, x, y, w, h, 10)
    ctx.set_source_rgb(*hexa('#2b3876'))
    ctx.fill_preserve()
    ctx.set_source_rgb(*ENCRE)
    ctx.set_line_width(6)
    ctx.stroke()
    rrect(ctx, x + 16, y + 50, w - 32, 56, 6)
    ctx.stroke()
    ctx.arc(x + w / 2, y + 78, 5, 0, 2 * math.pi)
    ctx.fill()


def tapis(ctx, cx, cy, rx, ry):
    ctx.save()
    ctx.translate(cx, cy)
    ctx.scale(rx, ry)
    ctx.arc(0, 0, 1, 0, 2 * math.pi)
    ctx.restore()
    ctx.set_source_rgba(*hexa('#1a2560'), 0.75)
    ctx.fill_preserve()
    ctx.set_dash([18, 14], -FRAME[0] * 1.6)
    ctx.set_line_width(4)
    ctx.set_source_rgba(*hexa('#aab4e0'), 0.7)
    ctx.stroke()
    ctx.set_dash([])


def chemin_lisse(ctx, pts):
    """Courbe lisse (Catmull-Rom) passant par tous les points (prolonge le chemin en cours)."""
    ctx.line_to(*pts[0])
    for k in range(len(pts) - 1):
        p0 = pts[max(0, k - 1)]
        p1, p2 = pts[k], pts[k + 1]
        p3 = pts[min(len(pts) - 1, k + 2)]
        ctx.curve_to(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6,
                     p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, *p2)


def couple_lit(ctx):
    """Le couple assis dans le lit, mesuré sur l'original : 3 gélules (bras, torse, bras) + tête ovale."""
    def gelule(x, y0, y1, w, coul):
        rrect(ctx, x - w / 2, y0, w, y1 - y0, w / 2)
        ctx.set_source_rgb(*hexa(coul))
        ctx.fill_preserve()
        ctx.set_source_rgb(*ENCRE)
        ctx.set_line_width(5)
        ctx.stroke()

    for cx, haut, cheveux, fille in ((637, '#6f9a6c', '#b4552a', True), (896, '#c8783c', '#6a3e22', False)):
        hy = 812
        if fille:
            # cheveux longs derrière
            rrect(ctx, cx - 50, hy - 50, 100, 115, 44)
            ctx.set_source_rgb(*hexa(cheveux))
            ctx.fill_preserve()
            ctx.set_source_rgb(*ENCRE)
            ctx.set_line_width(5)
            ctx.stroke()
        gelule(cx - 48, 868, 1000, 42, haut)
        gelule(cx + 48, 868, 1000, 42, haut)
        gelule(cx, 858, 1000, 44, haut)
        # tête ovale claire
        ctx.save()
        ctx.translate(cx, hy)
        ctx.scale(1.0, 0.86)
        ctx.arc(0, 0, 44, 0, 2 * math.pi)
        ctx.restore()
        ctx.set_source_rgb(*hexa('#c6cbe6'))
        ctx.fill_preserve()
        ctx.set_source_rgb(*ENCRE)
        ctx.set_line_width(6)
        ctx.stroke()
        # calotte de cheveux sur le haut de la tête
        ctx.save()
        ctx.translate(cx, hy)
        ctx.scale(1.0, 0.86)
        ctx.arc(0, 0, 44, math.pi * 1.0, math.pi * 2.0)
        ctx.restore()
        ctx.curve_to(cx + 30, hy - 26, cx - 30, hy - 26, cx - 44, hy)
        ctx.close_path()
        ctx.set_source_rgb(*hexa(cheveux))
        ctx.fill_preserve()
        ctx.set_source_rgb(*ENCRE)
        ctx.set_line_width(5)
        ctx.stroke()


def couverture(ctx, monte, f):
    """Couverture du lit (chambre 1) : grosse forme lisse à deux bosses, comme l'original.
    monte=1 : elle cache le couple ; 0 : tombée sur leurs jambes. Elle respire en douceur."""
    amp = 2.3 + 1.2 * math.sin(math.pi * clamp((f - 84) / 48, 0, 1))
    w1 = (math.sin(f / 4.0) * 34 + math.sin(f / 7.0) * 10) * amp
    w2 = (-math.sin(f / 4.0) * 30 + math.sin(f / 8.0 + 1) * 10) * amp
    haut = [(566, 960), (590, 885), (650, 845), (728, 832 + w1), (800, 868 + w1 * 0.6), (858, 941 + (w1 + w2) * 0.3),
            (905, 915 + w2 * 0.6), (952, 903 + w2), (1030, 925 + w2 * 0.5), (1092, 990)]
    plat = [(566, 985), (600, 950), (650, 935), (728, 925 + w1 * 0.25), (800, 948 + w1 * 0.15), (858, 962),
            (905, 940 + w2 * 0.15), (952, 928 + w2 * 0.25), (1030, 945), (1092, 975)]
    pts = [(a[0], b[1] + (a[1] - b[1]) * monte) for a, b in zip(haut, plat)]
    if f < len(COUV['y']):
        # contour mesuré sur l'original, image par image (forme et mouvement identiques)
        ys = COUV['y'][f]
        pts = [(566, ys[0])] + list(zip(COUV['xs'][1:-3], ys[1:-3]))
        # bord droit : prolongé à plat (la mesure y est bruitée par le bord de l'image)
        yb = ys[-4]
        pts += [(1050, yb + 4), (1092, yb + 8)]
    # oreiller qui dépasse à gauche
    ctx.save()
    ctx.translate(615, 1010 - 30 * monte)
    ctx.scale(1.0, 0.6)
    ctx.arc(0, 0, 48, 0, 2 * math.pi)
    ctx.restore()
    ctx.set_source_rgb(*hexa('#e9ecf8'))
    ctx.fill_preserve()
    ctx.set_source_rgb(*ENCRE)
    ctx.set_line_width(5)
    ctx.stroke()
    ctx.move_to(566, 1160)
    ctx.line_to(*pts[0])
    chemin_lisse(ctx, pts)
    ctx.line_to(1092, 1160)
    ctx.close_path()
    g = cairo.LinearGradient(560, 820, 1090, 1160)
    g.add_color_stop_rgb(0, *hexa('#7466c8'))
    g.add_color_stop_rgb(0.6, *hexa('#5f53b4'))
    g.add_color_stop_rgb(1, *hexa('#4a3f9a'))
    ctx.set_source(g)
    ctx.fill_preserve()
    ctx.set_source_rgb(*ENCRE)
    ctx.set_line_width(6)
    ctx.stroke()
    # drap blanc : seulement quand la couverture est descendue (comme l'original)
    ctx.save()
    ctx.push_group()
    ctx.move_to(566, 1160)
    ctx.line_to(*pts[0])
    chemin_lisse(ctx, pts)
    ctx.line_to(1092, 1160)
    ctx.close_path()
    ctx.clip()
    chemin_lisse_dep = [(x_, y_ + 2) for x_, y_ in pts]
    ctx.move_to(*chemin_lisse_dep[0])
    chemin_lisse(ctx, chemin_lisse_dep)
    for x_, y_ in reversed(chemin_lisse_dep):
        ctx.line_to(x_, y_ + 18)
    ctx.close_path()
    ctx.set_source_rgb(*hexa('#c9c2f2'))
    ctx.fill_preserve()
    ctx.set_source_rgb(*ENCRE)
    ctx.set_line_width(5)
    ctx.stroke()
    ctx.pop_group_to_source()
    ctx.paint_with_alpha(clamp((0.98 - monte) * 4, 0, 1))
    ctx.restore()
    ctx.move_to(566, 1160)
    ctx.line_to(*pts[0])
    chemin_lisse(ctx, pts)
    ctx.set_source_rgb(*ENCRE)
    ctx.set_line_width(6)
    ctx.stroke()
    # pli doux en bas de la couverture
    ctx.move_to(600, 1118)
    ctx.curve_to(760, 1130, 900, 1112, 1085, 1124)
    ctx.set_source_rgba(0.2, 0.15, 0.45, 0.45)
    ctx.set_line_width(5)
    ctx.stroke()
    # bord clair du matelas
    ctx.move_to(566, 1160)
    ctx.line_to(1092, 1160)
    ctx.set_source_rgba(0.75, 0.72, 1, 0.55)
    ctx.set_line_width(5)
    ctx.stroke()


def mains_de(x, y, pose, k=1.0):
    """Position des mains (mêmes formules que stickman, debout, larg=1)."""
    LB = 158 * k
    cou_y = y - 2 * 206 * k - 209 * k
    out = []
    for sg, (a1, a2) in ((-1, pose['bg']), (1, pose['bd'])):
        ax, ay = x + sg * (31 * k + 16.5 * k - 2 * k), cou_y - 16 * k
        d1, d2 = direc(a1), direc(a2)
        out.append((ax + (d1[0] + d2[0]) * LB, ay + (d1[1] + d2[1]) * LB))
    return out


def details_sol(ctx, f):
    """Parquet, objets qui traînent par terre (chambre 1)."""
    ysol = 1180
    # lames de parquet (lignes horizontales de plus en plus espacées)
    yy, pas = ysol + 30, 34
    j = 0
    while yy < H:
        ctx.set_source_rgba(0.16, 0.22, 0.45, 0.45)
        ctx.set_line_width(2)
        ctx.move_to(0, yy)
        ctx.line_to(W, yy)
        ctx.stroke()
        off = 140 if j % 2 else 0
        for x0 in range(off, W, 300):
            ctx.move_to(x0, yy)
            ctx.line_to(x0, yy + pas)
            ctx.stroke()
        yy += pas
        pas *= 1.18
        j += 1
    # câble du casque qui traîne
    ctx.move_to(480, 1215)
    ctx.curve_to(470, 1330, 330, 1340, 380, 1560)
    ctx.curve_to(420, 1700, 620, 1620, 700, 1740)
    ctx.set_source_rgba(0.05, 0.06, 0.15, 0.9)
    ctx.set_line_width(6)
    ctx.stroke()
    # baskets (profil : semelle, empeigne, lacets, bande)
    for bx, by, a, sens in ((830, 1560, -0.12, 1), (945, 1592, 0.18, -1)):
        ctx.save()
        ctx.translate(bx, by)
        ctx.rotate(a)
        ctx.scale(sens, 1)
        # empeigne
        ctx.move_to(-62, 14)
        ctx.line_to(-62, -14)
        ctx.curve_to(-60, -30, -40, -34, -24, -30)
        ctx.line_to(4, -18)
        ctx.curve_to(30, -14, 58, -8, 64, 6)
        ctx.line_to(64, 14)
        ctx.close_path()
        ctx.set_source_rgb(*hexa('#eef0fb'))
        ctx.fill_preserve()
        ctx.set_source_rgb(*ENCRE)
        ctx.set_line_width(5)
        ctx.stroke()
        # col rembourré
        ctx.arc(-44, -24, 12, math.pi, 2 * math.pi)
        ctx.set_source_rgb(*hexa('#d0473a'))
        ctx.fill()
        # bande latérale
        ctx.move_to(-38, 2)
        ctx.curve_to(-14, -4, 14, -8, 40, -2)
        ctx.set_source_rgb(*hexa('#d0473a'))
        ctx.set_line_width(7)
        ctx.stroke()
        # lacets
        for q in range(4):
            ctx.move_to(-20 + q * 9, -30 + q * 3)
            ctx.line_to(-12 + q * 9, -20 + q * 3)
        ctx.set_source_rgb(*ENCRE)
        ctx.set_line_width(3)
        ctx.stroke()
        # semelle
        rrect(ctx, -66, 12, 134, 14, 7)
        ctx.set_source_rgb(*hexa('#f8f8f8'))
        ctx.fill_preserve()
        ctx.set_source_rgb(*ENCRE)
        ctx.set_line_width(4)
        ctx.stroke()
        for q in range(6):
            ctx.move_to(-56 + q * 22, 20)
            ctx.line_to(-48 + q * 22, 20)
        ctx.set_source_rgba(0.3, 0.32, 0.5, 0.7)
        ctx.set_line_width(2)
        ctx.stroke()
        ctx.restore()
    # boîte de jeu (jaquette illustrée)
    ctx.save()
    ctx.translate(140, 1660)
    ctx.rotate(0.25)
    rrect(ctx, -62, -44, 124, 88, 7)
    ctx.set_source_rgb(*hexa('#1d1a3e'))
    ctx.fill_preserve()
    ctx.set_source_rgb(*ENCRE)
    ctx.set_line_width(5)
    ctx.stroke()
    ctx.rectangle(-52, -34, 104, 56)
    g = cairo.LinearGradient(0, -34, 0, 22)
    g.add_color_stop_rgb(0, *hexa('#ff7a59'))
    g.add_color_stop_rgb(1, *hexa('#6c4ad8'))
    ctx.set_source(g)
    ctx.fill()
    ctx.move_to(-52, 22); ctx.line_to(-24, -6); ctx.line_to(-6, 10); ctx.line_to(18, -16); ctx.line_to(52, 22)
    ctx.close_path()
    ctx.set_source_rgb(*hexa('#2a1f5c'))
    ctx.fill()
    ctx.arc(24, -22, 7, 0, 2 * math.pi)
    ctx.set_source_rgb(*hexa('#ffe28a'))
    ctx.fill()
    ctx.rectangle(-52, 26, 70, 8)
    ctx.set_source_rgb(*hexa('#e9ecf8'))
    ctx.fill()
    ctx.rectangle(36, 26, 16, 12)
    ctx.set_source_rgb(*hexa('#ffb02e'))
    ctx.fill()
    ctx.restore()
    # chaussette rayée
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.move_to(990, 1700)
    ctx.curve_to(1010, 1660, 1040, 1665, 1050, 1700)
    ctx.line_to(1070, 1725)
    ctx.set_source_rgb(*ENCRE)
    ctx.set_line_width(30)
    ctx.stroke_preserve()
    ctx.set_source_rgb(*hexa('#c9d0ee'))
    ctx.set_line_width(22)
    ctx.stroke()
    for sx, sy in ((996, 1684), (1006, 1670)):
        ctx.move_to(sx - 10, sy - 4); ctx.line_to(sx + 10, sy + 4)
    ctx.set_source_rgb(*hexa('#d0473a'))
    ctx.set_line_width(5)
    ctx.stroke()


def lampe_tombee(ctx, f):
    """Lampe de chevet : posée sur la table, renversée par le bras vers 18-30, puis par terre sous le lit."""
    t = ease(prog(f, 16, 26))
    x = 486 + (600 - 486) * t
    y = 1065 + (1285 - 1065) * (t ** 1.6)
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(-math.pi / 2 * t * 1.0 * -1)
    ctx.scale(1, -1 if t > 0.5 else 1) if False else None
    halo(ctx, 0, -95, 150, (1, 0.9, 0.7), 0.3)
    ctx.set_source_rgb(*hexa('#c8cde3'))
    ctx.rectangle(-4, -70, 8, 70)
    ctx.fill()
    ctx.move_to(-36, -70)
    ctx.line_to(36, -70)
    ctx.line_to(26, -125)
    ctx.line_to(-26, -125)
    ctx.close_path()
    ctx.set_source_rgb(*hexa('#f6f0dc'))
    ctx.fill_preserve()
    ctx.set_source_rgb(*ENCRE)
    ctx.set_line_width(4)
    ctx.stroke()
    ctx.arc(0, 0, 12, 0, 2 * math.pi)
    ctx.set_source_rgb(*hexa('#c8cde3'))
    ctx.fill()
    ctx.restore()


# ------------------------------------------------------------------ scène 1 : la chambre (0-300)
S1 = [(0, 'd0'), (3, 'd1'), (6, 'd2'), (9, 'd3'), (12, 'd4'), (16, 'd5'), (19, 'd6'), (22, 'd7'), (25, 'd8'), (28, 'd9'), (31, 'vr'), (44, 'vr2'), (58, 'vr'), (74, 'vr3'),
      (90, 'vr'), (106, 'vr2'), (122, 'vr'), (132, 'bras'), (144, 'tete'), (156, 'tete'), (164, 'lache'),
      (174, 'debout'), (232, 'debout'), (238, 'deux'), (246, 'deux'), (254, 'debout')]


def scene1(ctx, f):
    sol_et_mur(ctx)
    tableau(ctx, 30, 488, 128, 172)
    fenetre_ville(ctx, 668, 495, 420, 293)
    ctx.set_source_rgb(*hexa('#2a3a7c'))
    rrect(ctx, 650, 470, 46, 330, 14)
    ctx.fill()
    guirlande(ctx, f, 675, 1080, 450)
    # tête de lit + cadre
    rrect(ctx, 555, 795, 560, 380, 28)
    ctx.set_source_rgb(*hexa('#25306a'))
    ctx.fill_preserve()
    ctx.set_source_rgb(*ENCRE)
    ctx.set_line_width(7)
    ctx.stroke()
    monte = 1 - ease(prog(f, 160, 172))
    if f >= 230:
        monte = ease(prog(f, 230, 242))
    if 167 <= f < 236:
        couple_lit(ctx)
    couverture(ctx, monte, f)
    rrect(ctx, 560, 1170, 540, 150, 12)
    ctx.set_source_rgb(*hexa('#1e285e'))
    ctx.fill_preserve()
    ctx.set_source_rgb(*ENCRE)
    ctx.stroke()
    ctx.rectangle(565, 1320, 22, 30)
    ctx.fill()
    table_nuit(ctx, 435, 1065, 102, 150)
    lampe_tombee(ctx, f)
    details_sol(ctx, f)
    tapis(ctx, 315, 1440, 315, 68)
    # cadeau : boîte en volume, papier à pois, ruban et nœud
    ctx.save()
    ctx.translate(70, 1420)
    ctx.rotate(-0.08)
    def poly(pts, coul, lw=5):
        ctx.move_to(*pts[0])
        for q in pts[1:]:
            ctx.line_to(*q)
        ctx.close_path()
        ctx.set_source_rgb(*hexa(coul))
        ctx.fill_preserve()
        ctx.set_source_rgb(*ENCRE)
        ctx.set_line_width(lw)
        ctx.stroke()
    face = [(-90, -20), (60, -20), (60, 38), (-90, 38)]
    dessus = [(-90, -20), (-62, -44), (88, -44), (60, -20)]
    cote = [(60, -20), (88, -44), (88, 14), (60, 38)]
    poly(face, '#34479a')
    poly(dessus, '#4a5fc0')
    poly(cote, '#25346f')
    # pois sur le papier
    ctx.save()
    ctx.move_to(*face[0]); [ctx.line_to(*q) for q in face[1:]]; ctx.close_path(); ctx.clip()
    for px in range(-84, 60, 22):
        for py in (-6, 20):
            ctx.new_sub_path()
            ctx.arc(px + (11 if py > 0 else 0), py, 4, 0, 2 * math.pi)
    ctx.set_source_rgba(0.75, 0.82, 1, 0.45)
    ctx.fill()
    ctx.restore()
    # ruban vertical (face + dessus) et horizontal (côté)
    poly([(-22, -20), (-8, -20), (-8, 38), (-22, 38)], '#f2c14e', 3)
    poly([(-22, -20), (6, -44), (20, -44), (-8, -20)], '#f2c14e', 3)
    poly([(60, 4), (88, -20), (88, -10), (60, 14)], '#f2c14e', 3)
    # nœud sur le dessus
    for sx in (-1, 1):
        ctx.move_to(-1, -33)
        ctx.curve_to(-1 + sx * 30, -62, -1 + sx * 42, -36, -1, -33)
        ctx.set_source_rgb(*hexa('#f2c14e'))
        ctx.fill_preserve()
        ctx.set_source_rgb(*ENCRE)
        ctx.set_line_width(3)
        ctx.stroke()
    for sx in (-1, 1):
        ctx.move_to(-1, -33)
        ctx.curve_to(-1 + sx * 8, -24, -1 + sx * 16, -18, -1 + sx * 22, -16)
        ctx.set_source_rgb(*hexa('#d9a23a'))
        ctx.set_line_width(5)
        ctx.stroke()
    ctx.arc(-1, -33, 7, 0, 2 * math.pi)
    ctx.set_source_rgb(*hexa('#ffd86e'))
    ctx.fill_preserve()
    ctx.set_source_rgb(*ENCRE)
    ctx.set_line_width(3)
    ctx.stroke()
    # étiquette
    poly([(30, 10), (50, 4), (54, 22), (34, 28)], '#eef0fb', 2.5)
    ctx.restore()
    pose = pose_a(S1, f)
    # casque : sur les yeux, remonté sur le front 144-156, retiré à deux mains 238-246
    if f < 144:
        casque = True
    elif f < 238:
        casque = max(0.0001, 1.0 - ease(prog(f, 144, 156)))
    else:
        casque = False
    x = 300 + (205 - 300) * ease(prog(f, 160, 175)) + (325 - 205) * ease(prog(f, 250, 266))
    r = rel(f)
    y, kk = 1428, 1.0
    if 31 <= f < 132:
        # il joue en rythme : petit rebond sur chaque temps
        y -= 14 * abs(math.sin((f - 31) * math.pi / 15))
    if False:
        x, y, kk, pose = r['x'], r['y'], r['k'], r['pose']
    if f < 32:
        # ondes sur le tapis sous ses pieds
        for q in range(2):
            u = ((f / 10 + q * 0.5) % 1)
            ctx.save()
            ctx.translate(x, y + 5)
            ctx.scale(1, 0.22)
            ctx.arc(0, 0, 80 + 260 * u, 0, 2 * math.pi)
            ctx.restore()
            ctx.set_source_rgba(0.75, 0.85, 1, 0.55 * (1 - u))
            ctx.set_line_width(4)
            ctx.stroke()
        # traînées des coups de manette
        for back in range(1, 5):
            m0 = mains_de(x, y, pose_a(S1, f - back), kk)
            m1 = mains_de(x, y, pose_a(S1, f - back + 1), kk)
            for a_, b_ in zip(m0, m1):
                if math.dist(a_, b_) > 25:
                    ctx.move_to(*a_)
                    ctx.line_to(*b_)
                    ctx.set_source_rgba(0.85, 0.92, 1, 0.22 * (1 - back / 5))
                    ctx.set_line_width(30 * (1 - back / 6))
                    ctx.stroke()
    TETE_DX[0] = 16 * math.sin(f / 3.2) * (prog(f, 26, 32) - prog(f, 78, 84)) if 26 <= f < 84 else 0.0
    stickman(ctx, x, y, pose, k=kk, casque=casque, manettes=True)
    TETE_DX[0] = 0.0
    if 238 <= f < 246:
        casque_vr(ctx, x, 675 - 40 - 30 * ease(prog(f, 238, 246)), 57, 0.0001)
    if f >= 246:
        t = ease(prog(f, 246, 258))
        cx, cy = x + (460 - x) * t, 620 + (1500 - 620) * (t ** 2)
        ctx.save()
        ctx.translate(cx, cy)
        ctx.rotate(-0.35 * t)
        casque_vr(ctx, 0, 0, 57)
        ctx.restore()
    _hx = 16 * math.sin(f / 3.2) * (prog(f, 26, 32) - prog(f, 78, 84)) if 26 <= f < 84 else 0.0
    bulle(ctx, 368 + _hx * 0.6, 433 + abs(_hx) * 0.2, ['BÉBÉ… ÇA VA ?'], f, 28, 80, (300 + _hx, 575))
    _dy = 7 * math.sin(f / 3.5)
    bulle(ctx, 701 + _dy // 3, 548 + _dy, ['…OUAIS.', 'ÇA VA.'], f, 84, 132, (870, 760 + _dy))
    mot_flottant(ctx, '?', 420, 640, f, 144, 156, 80)
    mot_flottant(ctx, '!', 420, 630, f, 156, 170, 100, hexa('#ffd84a'))
    bulle(ctx, 606, 482, ['FRÈRE…', 'REMETS-LE.'], f, 174, 230, (870, 690))
    mot_flottant(ctx, 'HA', 700, 860, f, 246, 262, 40, etiquette=True)
    mot_flottant(ctx, 'HA', 950, 830, f, 251, 266, 40, etiquette=True)
    bulle(ctx, 465, 392, ['…NOUVELLE GAME.'], f, 264, 300, (330, 590), pensee=True)
    if 156 <= f < 164:
        ctx.set_source_rgba(1, 1, 1, 0.35 * (1 - (f - 156) / 8))
        ctx.paint()


# ------------------------------------------------------------------ scène 2 : la nuit, la routine (300-555)
def lavabo(ctx, x, y):
    rrect(ctx, x - 175, y, 350, 420, 10)
    ctx.set_source_rgb(*hexa('#1f2a5e'))
    ctx.fill_preserve()
    ctx.set_source_rgb(*ENCRE)
    ctx.set_line_width(7)
    ctx.stroke()
    for dx in (-150, 8):
        rrect(ctx, x + dx, y + 60, 142, 330, 8)
        ctx.stroke()
    rrect(ctx, x - 200, y - 22, 400, 34, 10)
    ctx.set_source_rgb(*hexa('#3a4a8c'))
    ctx.fill_preserve()
    ctx.set_source_rgb(*ENCRE)
    ctx.stroke()
    ctx.save()
    ctx.translate(x, y - 10)
    ctx.scale(130, 18)
    ctx.arc(0, 0, 1, 0, 2 * math.pi)
    ctx.restore()
    ctx.set_source_rgb(*hexa('#9fb7ea'))
    ctx.fill()
    rrect(ctx, x + 120, y - 70, 16, 60, 6)
    ctx.set_source_rgb(*hexa('#c8cde3'))
    ctx.fill()


def haltere(ctx, x, y):
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(1.7, 1.7)
    ctx.translate(-x, -y)
    _haltere(ctx, x, y)
    ctx.restore()


def _haltere(ctx, x, y):
    ctx.set_source_rgb(*ENCRE)
    rrect(ctx, x - 34, y - 6, 68, 12, 5)
    ctx.fill()
    for dx in (-36, 22):
        rrect(ctx, x + dx, y - 22, 14, 44, 5)
        ctx.set_source_rgb(*hexa('#3d4777'))
        ctx.fill_preserve()
        ctx.set_source_rgb(*ENCRE)
        ctx.set_line_width(4)
        ctx.stroke()


def stickman_mains(ctx, x, y, pose, k=1.0, **kw):
    """Dessine le personnage et renvoie la position de ses mains (pose debout, sans rotation)."""
    stickman(ctx, x, y, pose, k=k, **kw)
    LB, LJ, LT = 158 * k, 206 * k, 209 * k
    cou_y = y - 2 * LJ - LT
    out = []
    for sg, (a1, a2) in ((-1, pose['bg']), (1, pose['bd'])):
        ax, ay = x + sg * (62 * k / 2 + 33 * k / 2 - 2 * k), cou_y - 16 * k
        d1, d2 = direc(a1), direc(a2)
        out.append((ax + (d1[0] + d2[0]) * LB, ay + (d1[1] + d2[1]) * LB))
    return out


def fenetre_nuit(ctx, f):
    sol_et_mur(ctx, ('#0a1230', '#18245a'), ('#121b48', '#050920'), ysol=1330)
    x, y, w, h = 156, 416, 754, 598
    rrect(ctx, x, y, w, h, 14)
    g = cairo.LinearGradient(0, y, 0, y + h)
    g.add_color_stop_rgb(0, *hexa('#0b1236'))
    g.add_color_stop_rgb(1, *hexa('#243a86'))
    ctx.set_source(g)
    ctx.fill()
    rng = np.random.default_rng(11)
    for _ in range(40):
        sx, sy = x + rng.integers(10, w - 10), y + rng.integers(10, h // 2)
        a = 0.4 + 0.6 * abs(math.sin(f / 20 + sx))
        ctx.arc(sx, sy, rng.integers(1, 4), 0, 2 * math.pi)
        ctx.set_source_rgba(1, 1, 1, a)
        ctx.fill()
    halo(ctx, x + 200, y + 190, 160, (0.85, 0.9, 1), 0.35)
    ctx.arc(x + 200, y + 190, 62, 0, 2 * math.pi)
    ctx.set_source_rgb(*hexa('#eef2ff'))
    ctx.fill()
    # montagnes et sapins
    ctx.set_source_rgb(*hexa('#1a2865'))
    ctx.move_to(x, y + h * 0.72)
    ctx.line_to(x + 260, y + h * 0.48)
    ctx.line_to(x + 470, y + h * 0.66)
    ctx.line_to(x + 640, y + h * 0.5)
    ctx.line_to(x + w, y + h * 0.7)
    ctx.line_to(x + w, y + h)
    ctx.line_to(x, y + h)
    ctx.close_path()
    ctx.fill()
    for px, ph in [(x + 60, 230), (x + 140, 170), (x + 720, 250), (x + 780, 160)]:
        ctx.move_to(px, y + h - ph)
        ctx.line_to(px - 55, y + h)
        ctx.line_to(px + 55, y + h)
        ctx.close_path()
        ctx.set_source_rgb(*hexa('#101a45'))
        ctx.fill()
    # cascade au loin
    for j in range(7):
        xx = 730 + j * 16
        ctx.set_source_rgba(0.55, 0.75, 1, 0.55 + 0.3 * math.sin(f / 3 + j))
        ctx.rectangle(xx, y + 40, 9, h - 60)
        ctx.fill()
        for q in range(4):
            yy = y + 40 + ((f * 9 + q * 170 + j * 37) % (h - 60))
            ctx.set_source_rgba(1, 1, 1, 0.8)
            ctx.rectangle(xx, yy, 9, 26)
            ctx.fill()
    rrect(ctx, x, y, w, h, 14)
    ctx.set_source_rgb(*hexa('#2c3a7a'))
    ctx.set_line_width(22)
    ctx.stroke()
    ctx.rectangle(x + w / 2 - 9, y, 18, h)
    ctx.rectangle(x, y + h * 0.45, w, 16)
    ctx.fill()
    ctx.rectangle(x - 40, y + h, w + 80, 26)
    ctx.set_source_rgb(*hexa('#33428a'))
    ctx.fill()
    tapis(ctx, 540, 1450, 420, 70)


def table(ctx):
    ctx.set_source_rgb(*ENCRE)
    rrect(ctx, 600, 1150, 420, 30, 10)
    ctx.fill()
    for px in (630, 970):
        ctx.rectangle(px, 1175, 20, 265)
        ctx.fill()
    rrect(ctx, 604, 1154, 412, 20, 8)
    ctx.set_source_rgb(*hexa('#6b5a9a'))
    ctx.fill()
    # assiette
    ctx.save(); ctx.translate(780, 1140); ctx.scale(1, 0.32)
    ctx.arc(0, 0, 105, 0, 2 * math.pi); ctx.restore()
    ctx.set_source_rgb(*hexa('#eef0fb')); ctx.fill_preserve()
    ctx.set_source_rgb(*ENCRE); ctx.set_line_width(5); ctx.stroke()
    # oeufs
    for ox in (735, 795):
        ctx.save(); ctx.translate(ox, 1128); ctx.scale(1, 0.55)
        ctx.arc(0, 0, 26, 0, 2 * math.pi); ctx.restore()
        ctx.set_source_rgb(1, 1, 1); ctx.fill_preserve()
        ctx.set_source_rgb(*ENCRE); ctx.set_line_width(3); ctx.stroke()
        ctx.arc(ox, 1128, 10, 0, 2 * math.pi); ctx.set_source_rgb(*hexa('#ffb02e')); ctx.fill()
    # brocolis
    for bx, by in ((840, 1120), (858, 1108), (872, 1122)):
        ctx.arc(bx, by, 15, 0, 2 * math.pi); ctx.set_source_rgb(*hexa('#4f9a52')); ctx.fill_preserve()
        ctx.set_source_rgb(*ENCRE); ctx.set_line_width(3); ctx.stroke()
    # verre de lait
    ctx.move_to(915, 1060); ctx.line_to(965, 1060); ctx.line_to(958, 1150); ctx.line_to(922, 1150); ctx.close_path()
    ctx.set_source_rgb(*hexa('#f6f7ff')); ctx.fill_preserve()
    ctx.set_source_rgb(*ENCRE); ctx.set_line_width(5); ctx.stroke()


def compteur(ctx, f, a, b, cm):
    """Barre de progression vers le potentiel (garde l'attention jusqu'au bout)."""
    al = clamp((f - a) / 5) * clamp((b - f) / 5)
    if al <= 0:
        return
    ctx.push_group()
    x, y, w = 190, 1590, 700
    texte(ctx, [f'1M{cm}'], x + 40, y - 30, 36, (1, 1, 1), esp=0.05)
    texte(ctx, ['1M85'], x + w - 40, y - 30, 36, hexa('#ffb02e'), esp=0.05)
    rrect(ctx, x, y, w, 30, 15)
    ctx.set_source_rgba(*hexa('#141b40'), 0.95); ctx.fill_preserve()
    ctx.set_source_rgb(*hexa('#3a4888')); ctx.set_line_width(4); ctx.stroke()
    rrect(ctx, x + 5, y + 5, max(20, (w - 10) * (cm - 63) / 22), 20, 10)
    g = cairo.LinearGradient(x, 0, x + w, 0)
    g.add_color_stop_rgb(0, *hexa('#7aa8ff')); g.add_color_stop_rgb(1, *hexa('#ffb02e'))
    ctx.set_source(g); ctx.fill()
    ctx.pop_group_to_source()
    ctx.paint_with_alpha(al)


def hud_analyse(ctx, f, P):
    """Interface d'analyse corporelle : points d'articulation, règle, étiquettes de mesure, progression."""
    t = prog(f, 304, 342)
    al = clamp((f - 304) / 5) * clamp((346 - f) / 4)
    if al <= 0:
        return
    ctx.push_group()
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    bleu = (0.55, 0.78, 1)
    # points d'articulation avec anneaux qui pulsent
    for j, n in enumerate(('tete', 'epaule', 'hanche', 'genou', 'pied')):
        x, y = P[n]
        if not (-50 < y < H + 50):
            continue
        apparu = clamp((f - 306 - j * 3) / 4)
        if apparu <= 0:
            continue
        r = 10 + 4 * math.sin(f / 3 + j)
        ctx.arc(x, y, r * apparu, 0, 2 * math.pi)
        ctx.set_source_rgba(*bleu, 0.95)
        ctx.fill()
        u = ((f - j * 4) % 18) / 18
        ctx.arc(x, y, 14 + 34 * u, 0, 2 * math.pi)
        ctx.set_source_rgba(*bleu, 0.7 * (1 - u) * apparu)
        ctx.set_line_width(3)
        ctx.stroke()
    # squelette en pointillés reliant les points
    ctx.set_dash([10, 8], -f * 2)
    pts = [P[n] for n in ('tete', 'epaule', 'hanche', 'genou', 'pied')]
    ctx.move_to(*pts[0])
    for q in pts[1:]:
        ctx.line_to(*q)
    ctx.set_source_rgba(*bleu, 0.6)
    ctx.set_line_width(3)
    ctx.stroke()
    ctx.set_dash([])
    # faisceau laser synchronisé avec le scan du corps, avec étincelles
    an = prog(f, 304, 362)
    ph = 0.5 + 0.5 * math.cos(an * 2 * math.pi * 2.2)
    y_t, y_p = P['tete'][1] - 52 * P['echelle'], P['pied'][1]
    yl = y_t + (y_p - y_t) * ph
    xc, demi = P['epaule'][0], 260 * P['echelle']
    for lw, a_ in ((40, 0.12), (16, 0.3), (4, 0.95)):
        ctx.move_to(xc - demi, yl); ctx.line_to(xc + demi, yl)
        ctx.set_source_rgba(0.6, 0.85, 1, a_); ctx.set_line_width(lw); ctx.stroke()
    for side in (-1, 1):
        ctx.arc(xc + side * demi, yl, 9, 0, 2 * math.pi)
        ctx.set_source_rgb(1, 1, 1); ctx.fill()
    rng = np.random.default_rng(f)
    for _ in range(18):
        px = xc + rng.uniform(-demi, demi)
        py = yl + rng.uniform(-60, 60) * P['echelle']
        ctx.arc(px, py, rng.uniform(1.5, 4), 0, 2 * math.pi)
        ctx.set_source_rgba(0.8, 0.93, 1, rng.uniform(0.3, 0.9)); ctx.fill()
    ctx.pop_group_to_source()
    ctx.paint_with_alpha(al)


def scene2(ctx, f):
    t = f - 300
    # caméra : léger zoom avant au début, recul ensuite
    gros = max(ease(prog(f, 314, 320)) * (1 - ease(prog(f, 338, 344))),
               ease(prog(f, 470, 475)) * (1 - ease(prog(f, 482, 487))))
    ctx.save()
    if gros > 0:
        # gros plan : tête et téléphone
        z = 1 + 1.7 * gros
        ctx.translate(537 + (480 - 537) * gros, 740 + (820 - 740) * gros)
        ctx.scale(z, z)
        ctx.translate(-537, -740)
    fenetre_nuit(ctx, f)
    # il grandit petit à petit à chaque étape, puis d'un coup à la révélation
    kb = 1.0 + 0.03 * ease(prog(f, 390, 400)) + 0.03 * ease(prog(f, 415, 425)) + 0.03 * ease(prog(f, 440, 450))
    k = kb + 0.09 * ease(prog(f, 485, 512))
    larg = 1.0 + 0.6 * ease(prog(f, 485, 512))
    givre = False          # visage flouté jusqu'au résultat final
    if f < 390:
        pose = pose_a([(300, 'debout'), (325, 'tel')], f)
        an = prog(f, 304, 362) if 304 <= f < 366 else None
        if an is not None:
            # silhouette de sa taille future (1m85) qui se dessine derrière lui
            kg = k * (1 + 0.135 * ease(clamp(an * 1.6)))
            ctx.push_group()
            stickman(ctx, 537, 1440, pose, k=kg, lueur=0.5)
            ctx.pop_group_to_source()
            ctx.paint_with_alpha(0.22 * clamp(an * 4))
            yt = 1440 - (621 + 16 + 62 + 104) * kg
            a_ = clamp(an * 3 - 0.6)
            ctx.set_dash([16, 10], -f * 2)
            ctx.move_to(537 - 230, yt); ctx.line_to(537 + 230, yt)
            ctx.set_source_rgba(1, 0.69, 0.18, 0.9 * a_); ctx.set_line_width(5); ctx.stroke()
            ctx.set_dash([])
            texte(ctx, ['1M85'], 537 - 300, yt + 2, 40, hexa('#ffb02e'), a_ * clamp((342 - f) / 4), esp=0.05, ombre=True)
            # chevrons qui montent le long du corps
            for j in range(5):
                u = ((f / 14) + j / 5) % 1
                cy_ = 1400 - u * (1400 - yt)
                for sx in (-1, 1):
                    ctx.move_to(537 + sx * 200 - 22, cy_ + 14); ctx.line_to(537 + sx * 200, cy_ - 8); ctx.line_to(537 + sx * 200 + 22, cy_ + 14)
                ctx.set_source_rgba(0.6, 0.85, 1, 0.8 * math.sin(u * math.pi) * clamp(an * 4)); ctx.set_line_width(6); ctx.stroke()
        stickman(ctx, 537, 1440, pose, k=k, tel=f >= 322, givre=givre, analyse=an)
        hud = None
        if an is not None:
            jt = {'tete': 1440 - (621 + 16 + 62 + 52) * k, 'epaule': 1440 - 621 * k, 'hanche': 1440 - 412 * k,
                  'genou': 1440 - 206 * k, 'pied': 1440}
            hud = {n: ctx.user_to_device(537, yy) for n, yy in jt.items()}
            hud['echelle'] = ctx.user_to_device_distance(1, 0)[0]
    elif f < 415:
        # SEMAINE 2 : étirements bras en l'air
        pose = pose_a([(390, 'debout'), (397, 'etire'), (403, 'etire2'), (409, 'etire'), (415, 'etire2')], f)
        stickman(ctx, 537, 1440, pose, k=k, givre=givre)
    elif f < 440:
        # MOIS 2 : il mange ce qu'il faut (table, assiette, verre de lait)
        table(ctx)
        u = 0.5 - 0.5 * math.cos((f - 415) / 10 * 2 * math.pi)
        pose = dict(bg=(-8, -4), bd=(35 + 10 * u, 95 + 75 * u), jg=(-3, 0), jd=(3, 0))
        stickman(ctx, 470, 1440, pose, k=k, givre=givre)
    elif f < 470:
        # MOIS 5 : suspendu à une barre de traction
        haut = 70 * ease(prog(f, 440, 446))
        rot = 3 * math.sin((f - 440) / 9 * 2 * math.pi)
        pose = dict(bg=(-176, -179), bd=(176, 179), jg=(-2, 0), jd=(2, 0))
        LB = 158 * k
        yb = 1440 - haut - (2 * 206 + 209) * k - 16 * k - 2 * LB * 0.998
        ctx.set_source_rgb(*ENCRE)
        rrect(ctx, 300, yb - 14, 480, 28, 12)
        ctx.fill()
        rrect(ctx, 304, yb - 10, 472, 20, 10)
        ctx.set_source_rgb(*hexa('#9aa6d8'))
        ctx.fill()
        for px in (300, 760):
            ctx.set_source_rgb(*hexa('#2a3772'))
            ctx.rectangle(px, yb, 20, 1440 - yb)
            ctx.fill()
        stickman(ctx, 537, 1440 - haut, pose, k=k, rot=rot, givre=givre)
    else:
        pose = pose_a([(470, 'debout'), (482, 'tel')], f)
        if f >= 485:
            # anneau de lumière autour de lui
            a = (f - 485) / 6
            for jj in range(2):
                ctx.save()
                ctx.translate(537, 1200 - jj * 120)
                ctx.scale(1, 0.25)
                ctx.arc(0, 0, 230, a + jj, a + jj + 4.2)
                ctx.restore()
                ctx.set_source_rgba(0.75, 0.85, 1, 0.75)
                ctx.set_line_width(6)
                ctx.stroke()
        stickman(ctx, 537, 1440, pose, k=k, givre=givre, larg=larg, tel=f >= 480,
                 lueur=0.18 + 0.15 * prog(f, 485, 515))
        if 512 <= f < 520:
            # révélation : éclair blanc sur le visage
            halo(ctx, 537, 1440 - 790 * k, 220, (1, 1, 1), 0.9 * (1 - (f - 512) / 8))
    ctx.restore()
    if f < 390 and hud:
        hud_analyse(ctx, f, hud)
    carton(ctx, 'CETTE NUIT-LÀ', f, 302, 345, y=360)
    pot = 63 + int(round(22 * ease(prog(f, 346, 360))))
    carte_taille(ctx, 450, 400, f'1m{pot}', f, 342, 366, doree=f >= 360, label='17 ANS · 1M63',
                 sous='TON POTENTIEL' if f >= 360 else 'ANALYSE…')
    notif(ctx, f, 366, 390)
    carton(ctx, 'SEMAINE 2', f, 390, 415, y=360)
    checklist(ctx, ['ÉTIREMENTS', 'NUTRITION', 'ROUTINE'], [397, 404, 10 ** 6], f, 393, 413)
    cm = 63 + int(round(2 * ease(prog(f, 392, 402)) + 5 * ease(prog(f, 417, 427)) + 6 * ease(prog(f, 442, 452))))
    compteur(ctx, f, 390, 470, cm)
    carton(ctx, 'MOIS 2', f, 415, 440, y=360)
    carton(ctx, 'MOIS 5', f, 440, 470, y=260)
    checklist(ctx, ['ÉTIREMENTS', 'NUTRITION', 'ROUTINE'], [447, 452, 457], f, 444, 468)
    if f >= 482:
        cm = 76 + int(round(9 * ease(prog(f, 485, 512))))
        carte_taille(ctx, 430, 380, f'1m{cm}', f, 482, 553, doree=f >= 512,
                     sous='POTENTIEL ATTEINT' if f >= 512 else None)
        if f >= 512:
            for j in range(6):
                ang = j * 1.05 + (f - 512) / 10
                sx, sy = 540 + 250 * math.cos(ang), 560 + 150 * math.sin(ang)
                a = clamp(1 - (f - 512) / 40)
                mot_flottant(ctx, '+', sx, sy, f, 512, 553, 30, hexa('#ffd27a'))
    # petits noirs entre les étapes (comme des coupes)
    for c in (413, 438, 468):
        if c <= f < c + 4:
            ctx.set_source_rgba(0, 0, 0, 0.85 * (1 - abs(f - c - 1.5) / 2.5))
            ctx.paint()


# ------------------------------------------------------------------ scène 3 : un an plus tard (555-725)
def canape_lecteur(ctx, f):
    """Canapé détaillé (dossier à coussins, accoudoirs, assise, plaid) et la personne qui lit dessus."""
    def forme(x, y, w, h, r, coul, lw=6):
        rrect(ctx, x, y, w, h, r)
        ctx.set_source_rgb(*hexa(coul))
        ctx.fill_preserve()
        ctx.set_source_rgb(*ENCRE)
        ctx.set_line_width(lw)
        ctx.stroke()
    # dossier et coussins de dossier
    forme(715, 930, 430, 200, 26, '#2f6b52')
    forme(735, 950, 190, 150, 30, '#3e8564', 5)
    forme(935, 950, 190, 150, 30, '#3e8564', 5)
    for cx in (830, 1030):
        ctx.move_to(cx - 50, 975); ctx.curve_to(cx - 10, 990, cx + 10, 990, cx + 50, 975)
    ctx.set_source_rgba(0.1, 0.25, 0.18, 0.5); ctx.set_line_width(3); ctx.stroke()
    # coussin déco à rayures
    ctx.save(); ctx.translate(780, 1050); ctx.rotate(-0.2)
    forme(-50, -45, 100, 90, 22, '#e7b548', 5)
    for q in (-20, 0, 20):
        ctx.move_to(-46, q); ctx.line_to(46, q)
    ctx.set_source_rgba(0.75, 0.45, 0.15, 0.8); ctx.set_line_width(5); ctx.stroke()
    ctx.restore()
    # la personne qui lit
    lecteur(ctx, 975, 1098, f)
    # assise (deux coussins) et accoudoirs
    forme(700, 1090, 460, 80, 20, '#3e8564')
    ctx.move_to(930, 1094); ctx.line_to(930, 1166)
    ctx.set_source_rgba(0.1, 0.25, 0.18, 0.6); ctx.set_line_width(4); ctx.stroke()
    forme(700, 1150, 460, 100, 16, '#2f6b52')
    forme(682, 1010, 62, 220, 28, '#357a5b')
    # plaid qui pend sur le bord
    ctx.move_to(1000, 1150); ctx.curve_to(1030, 1170, 1060, 1160, 1090, 1150)
    ctx.line_to(1100, 1250); ctx.curve_to(1060, 1262, 1030, 1255, 1006, 1245); ctx.close_path()
    ctx.set_source_rgb(*hexa('#8b7ac0')); ctx.fill_preserve()
    ctx.set_source_rgb(*ENCRE); ctx.set_line_width(5); ctx.stroke()
    for q in range(4):
        ctx.move_to(1018 + q * 22, 1160); ctx.line_to(1022 + q * 22, 1250)
    ctx.set_source_rgba(0.95, 0.9, 1, 0.45); ctx.set_line_width(4); ctx.stroke()
    # pieds du canapé
    for px in (720, 1130):
        ctx.rectangle(px - 8, 1250, 16, 22)
    ctx.set_source_rgb(*ENCRE); ctx.fill()


def lecteur(ctx, x, y, f):
    """Personne assise en tailleur qui lit : sweat à capuche, livre ouvert, chaussettes, chignon."""
    k = 0.85
    pen = 0.06 * math.sin(f / 15)
    ctx.save()
    ctx.translate(x, y)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    # jambes en tailleur (jogging gris) + chaussettes
    for sx in (-1, 1):
        ctx.move_to(0, -6)
        ctx.curve_to(sx * 75, -8, sx * 88, 30, -sx * 18, 28)
        ctx.set_line_width(50 * k); ctx.set_source_rgb(*ENCRE); ctx.stroke_preserve()
        ctx.set_line_width(42 * k); ctx.set_source_rgb(*hexa('#5b6390')); ctx.stroke()
        ctx.arc(-sx * 22, 28, 17, 0, 2 * math.pi)
        ctx.set_source_rgb(*hexa('#f1efe6')); ctx.fill_preserve()
        ctx.set_source_rgb(*ENCRE); ctx.set_line_width(4); ctx.stroke()
    # torse en sweat (capuche dans le dos, cordons, poche ventrale)
    ctx.save(); ctx.rotate(pen * 0.5)
    rrect(ctx, -52, -175, 104, 165, 40)
    ctx.set_source_rgb(*hexa('#8b7ac0')); ctx.fill_preserve()
    ctx.set_source_rgb(*ENCRE); ctx.set_line_width(6); ctx.stroke()
    ctx.move_to(-38, -165); ctx.curve_to(-30, -128, 30, -128, 38, -165)
    ctx.set_source_rgb(*hexa('#7462ad')); ctx.set_line_width(14); ctx.stroke()
    for sx in (-10, 10):
        ctx.move_to(sx, -140); ctx.line_to(sx + sx * 0.2, -100)
    ctx.set_source_rgb(*hexa('#f1efe6')); ctx.set_line_width(4); ctx.stroke()
    rrect(ctx, -32, -70, 64, 34, 10)
    ctx.set_source_rgba(0.3, 0.22, 0.55, 0.6); ctx.fill()
    # livre ouvert tenu à deux mains
    ctx.move_to(-62, -62); ctx.line_to(0, -52); ctx.line_to(62, -62); ctx.line_to(62, -8); ctx.line_to(0, 2); ctx.line_to(-62, -8)
    ctx.close_path()
    ctx.set_source_rgb(*hexa('#c0392b')); ctx.fill_preserve()
    ctx.set_source_rgb(*ENCRE); ctx.set_line_width(5); ctx.stroke()
    ctx.move_to(-56, -58); ctx.line_to(0, -48); ctx.line_to(56, -58); ctx.line_to(56, -14); ctx.line_to(0, -4); ctx.line_to(-56, -14)
    ctx.close_path()
    ctx.set_source_rgb(*hexa('#f6f1df')); ctx.fill_preserve()
    ctx.set_source_rgb(*ENCRE); ctx.set_line_width(3); ctx.stroke()
    ctx.move_to(0, -48); ctx.line_to(0, -4); ctx.stroke()
    for q in range(4):
        for sx in (-1, 1):
            ctx.move_to(sx * 8, -40 + q * 9); ctx.line_to(sx * 46, -46 + q * 9)
    ctx.set_source_rgba(0.4, 0.4, 0.5, 0.6); ctx.set_line_width(2); ctx.stroke()
    # mains sur les bords du livre
    for sx in (-1, 1):
        ctx.arc(sx * 60, -34, 12, 0, 2 * math.pi)
        ctx.set_source_rgb(*hexa('#c6cbe6')); ctx.fill_preserve()
        ctx.set_source_rgb(*ENCRE); ctx.set_line_width(4); ctx.stroke()
    # tête penchée sur le livre, chignon et mèche
    ctx.translate(0, -215); ctx.rotate(pen + 0.12)
    ctx.arc(0, -46, 20, 0, 2 * math.pi)
    ctx.set_source_rgb(*hexa('#2b2438')); ctx.fill_preserve()
    ctx.set_source_rgb(*ENCRE); ctx.set_line_width(4); ctx.stroke()
    ctx.arc(0, 0, 42, 0, 2 * math.pi)
    ctx.set_source_rgb(*hexa('#c6cbe6')); ctx.fill_preserve()
    ctx.set_source_rgb(*ENCRE); ctx.set_line_width(6); ctx.stroke()
    ctx.arc(0, 0, 42, math.pi * 1.02, math.pi * 1.98)
    ctx.curve_to(26, -18, -10, -30, -42, -2)
    ctx.close_path()
    ctx.set_source_rgb(*hexa('#2b2438')); ctx.fill_preserve()
    ctx.set_source_rgb(*ENCRE); ctx.set_line_width(4); ctx.stroke()
    ctx.restore()
    ctx.restore()


def scene3(ctx, f):
    sol_et_mur(ctx, ('#0c1436', '#202d62'))
    # porte
    rrect(ctx, 30, 560, 230, 640, 10)
    ctx.set_source_rgb(*hexa('#2a3772'))
    ctx.fill_preserve()
    ctx.set_source_rgb(*ENCRE)
    ctx.set_line_width(7)
    ctx.stroke()
    ctx.arc(225, 900, 9, 0, 2 * math.pi)
    ctx.set_source_rgb(*hexa('#d7dbef'))
    ctx.fill()
    tableau(ctx, 330, 600, 130, 170)
    fenetre_ville(ctx, 700, 520, 340, 240)
    guirlande(ctx, f, 640, 1080, 470)
    canape_lecteur(ctx, f)
    table_nuit(ctx, 560, 1080, 120, 140)
    lampe_chevet(ctx, 620, 1080)
    # l'ex à la porte
    entre = ease(prog(f, 572, 590))
    ex_x = 10 + 116 * entre
    ctx.save()
    ctx.translate(ex_x, 0)
    ctx.scale(0.72, 1)
    ctx.translate(-ex_x, 0)
    perso_couleur(ctx, ex_x, 1400, '#4f7a52', '#b04a2a', k=1.3)
    ctx.restore()
    tapis(ctx, 494, 1400, 300, 66)
    cles = [(555, 'vr'), (568, 'vr2'), (580, 'vr3'), (592, 'vr'), (610, 'vr2'), (630, 'vr'), (645, 'vr3'),
            (662, 'vr'), (676, 'vr2'), (690, 'vr3'), (704, 'vr')]
    if True:
        stickman(ctx, 494, 1398, pose_a(cles, f), k=1.0, larg=1.6, casque=True, manettes=True, lueur=0.3)
    carton(ctx, '1 AN PLUS TARD', f, 556, 600, y=360)
    bulle(ctx, 300, 410, ['TU ME MANQUES…', 'ON EST TOUJOURS', 'ENSEMBLE ?'], f, 600, 654, (150, 640), taille=36)
    bulle(ctx, 494, 400, ['OUAIS. J\'AI FULL VIE,', 'T\'INQUIÈTE.'], f, 660, 705, (494, 600), taille=38)
    mot_flottant(ctx, 'HA', 900, 700, f, 700, 730, 40, etiquette=True)
    mot_flottant(ctx, '...', 128, 640, f, 708, 730, 34, etiquette=True)
    if 640 <= f < 725:
        # larme qui coule sur la joue de l'ex
        u = ((f - 640) % 30) / 30
        lx, ly = 130, 735 + 30 * u
        ctx.move_to(lx, ly - 14)
        ctx.curve_to(lx + 9, ly - 2, lx + 9, ly + 8, lx, ly + 8)
        ctx.curve_to(lx - 9, ly + 8, lx - 9, ly - 2, lx, ly - 14)
        ctx.set_source_rgba(*hexa('#8fd0ff'), 1 - u * 0.6)
        ctx.fill_preserve()
        ctx.set_source_rgba(*ENCRE, 1 - u * 0.6)
        ctx.set_line_width(3)
        ctx.stroke()


# ------------------------------------------------------------------ scène 4 : fin (725-840)
def scene4(ctx, f):
    scene3(ctx, 657)
    ctx.set_source_rgba(0.02, 0.03, 0.1, 0.72 * ease(prog(f, 725, 740)))
    ctx.paint()
    al = ease(prog(f, 735, 745))
    ctx.push_group()
    ctx.pop_group_to_source()
    ctx.paint_with_alpha(al)
    global POLICE
    anc = POLICE
    POLICE = 'Kdam Thmor Pro'
    # nom en haut, comme l'original : petite icône + nom
    a0 = ease(prog(f, 738, 748))
    if a0 > 0:
        ctx.push_group()
        icone_grandimi(ctx, 322, 718, 46)
        ctx.pop_group_to_source()
        ctx.paint_with_alpha(a0)
        texte(ctx, ['GRANDIMI.COM'], 560, 742, 38, (0.9, 0.92, 1), a0, esp=0.14)
    l1, l2 = 'OUVRE LES YEUX.', 'ATTEINS TA TAILLE MAX.'
    n1 = int(clamp((f - 748) / 1.5, 0, len(l1)))
    n2 = int(clamp((f - 748 - len(l1) * 1.5 - 5) / 1.5, 0, len(l2)))
    texte(ctx, [l1], 540, 883, 42, (0.62, 0.68, 0.86), esp=0.14, n_car=n1)
    if n2 > 0:
        # ligne finale qui brille
        br = 0.55 + 0.25 * math.sin(f / 4)
        for r_, a_ in ((14, 0.10), (8, 0.18), (4, 0.3)):
            for dx, dy in ((r_, 0), (-r_, 0), (0, r_), (0, -r_)):
                texte(ctx, [l2], 540 + dx, 967 + dy, 52, (0.75, 0.85, 1), a_ * br, esp=0.12, n_car=n2)
        texte(ctx, [l2], 540, 967, 52, (1, 1, 1), esp=0.12, n_car=n2)
    POLICE = anc


IMPACTS = [(17, 14), (157, 22), (252, 10), (512, 16)]   # (image, force)


def camera(ctx, f):
    sx = sy = 0.0
    for c, force in IMPACTS:
        d = f - c
        if 0 <= d < 12:
            amp = force * (1 - d / 12) ** 2
            sx += amp * math.sin(d * 2.9)
            sy += amp * math.cos(d * 3.7)
    z = 1.03 + 0.008 * math.sin(f / 40)
    ctx.translate(540 + sx + 6 * math.sin(f / 55), 960 + sy + 5 * math.cos(f / 47))
    ctx.scale(z, z)
    ctx.translate(-540, -960)


def poussieres(ctx, f, x, y, debut, n=18):
    d = f - debut
    if not 0 <= d < 24:
        return
    rng = np.random.default_rng(debut)
    for _ in range(n):
        a = rng.uniform(math.pi * 1.05, math.pi * 1.95)
        v = rng.uniform(4, 11)
        px, py = x + math.cos(a) * v * d, y + math.sin(a) * v * d * 0.6 + 0.25 * d * d
        ctx.arc(px, py, rng.uniform(3, 8) * (1 - d / 24), 0, 2 * math.pi)
        ctx.set_source_rgba(0.8, 0.85, 1, 0.7 * (1 - d / 24))
        ctx.fill()


def particules(ctx, f):
    rng = np.random.default_rng(42)
    for _ in range(26):
        x0, y0 = rng.uniform(0, W), rng.uniform(300, 1700)
        v, ph = rng.uniform(0.3, 1.0), rng.uniform(0, 6.3)
        x = (x0 + 14 * math.sin(f / 30 + ph)) % W
        y = (y0 - v * f) % 1500 + 250
        ctx.arc(x, y, rng.uniform(1.5, 3.5), 0, 2 * math.pi)
        ctx.set_source_rgba(0.85, 0.9, 1, 0.12 + 0.12 * math.sin(f / 9 + ph))
        ctx.fill()


def image(f):
    FRAME[0] = f
    surf = cairo.ImageSurface(cairo.FORMAT_RGB24, W, H)
    ctx = cairo.Context(surf)
    ctx.set_source_rgb(0.02, 0.03, 0.1)
    ctx.paint()
    ctx.save()
    camera(ctx, f)
    if f < 300:
        scene1(ctx, f)
    elif f < 555:
        scene2(ctx, f)
    elif f < 725:
        scene3(ctx, f)
    else:
        scene4(ctx, f)
    if f < 725:
        particules(ctx, f)
    poussieres(ctx, f, 640, 1290, 26)
    poussieres(ctx, f, 530, 1510, 256, 14)
    ctx.restore()
    # fondus au noir entre les scènes
    for c, av, ap in ((300, 3, 5), (555, 5, 5)):
        d = f - c
        if -av <= d < ap:
            ctx.set_source_rgba(0, 0, 0, 1 - (abs(d + 0.5) / (av if d < 0 else ap)))
            ctx.paint()
    # vignette
    g = cairo.RadialGradient(540, 900, 500, 540, 900, 1250)
    g.add_color_stop_rgba(0, 0, 0, 0, 0)
    g.add_color_stop_rgba(1, 0, 0, 0, 0.45)
    ctx.set_source(g)
    ctx.paint()
    buf = np.ndarray((H, W, 4), np.uint8, surf.get_data())
    return buf[:, :, :3].copy()


if APERCU:
    import cv2
    for f in APERCU:
        cv2.imwrite(f'{OUT}_{f:04d}.png', image(f))
    sys.exit()

p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}',
                      '-r', str(FPS), '-i', '-', '-vf', 'eq=saturation=0.8:brightness=-0.015', '-c:v', 'libx264', '-crf', '17', '-pix_fmt', 'yuv420p', OUT],
                     stdin=subprocess.PIPE)
for f in range(TOTAL):
    p.stdin.write(image(f).tobytes())
p.stdin.close()
p.wait()
