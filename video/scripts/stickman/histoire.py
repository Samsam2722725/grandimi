"""Vidéo Grandimi originale, style stickman (histoire : « …ouais. ça va. » → il grandit → « …ouais. ça va. »).
Tout est dessiné et animé ici (personnage articulé, décors, bulles, cartes). 1080×1920, 30 i/s.

python scripts/stickman/histoire.py SORTIE.mp4 [--images 0,100,200]
"""
import math, subprocess, sys
import cairo
import numpy as np

OUT = sys.argv[1]
APERCU = [int(x) for x in sys.argv[3].split(',')] if len(sys.argv) > 3 and sys.argv[2] == '--images' else None
W, H, FPS = 1080, 1920, 30
TOTAL = 840
ENCRE = (0.04, 0.05, 0.12)
POLICE = 'Chakra Petch'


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


def texte(ctx, lignes, cx, cy, taille, couleur, alpha=1.0, esp=0.1, n_car=None, ombre=False):
    ctx.select_font_face(POLICE, cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD)
    ctx.set_font_size(taille)
    h = taille * 1.2
    y = cy - h * len(lignes) / 2 + h * 0.8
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


# ------------------------------------------------------------------ personnage articulé
POSES = {
    'debout':    dict(bg=(-10, -5), bd=(10, 5), jg=(-5, -3), jd=(5, 3)),
    'vr':        dict(bg=(-58, -160), bd=(58, 160), jg=(-6, -3), jd=(6, 3)),
    'vr2':       dict(bg=(-75, -140), bd=(42, 172), jg=(-6, -3), jd=(6, 3)),
    'vr3':       dict(bg=(-45, -175), bd=(70, 145), jg=(-6, -3), jd=(6, 3)),
    'tete':      dict(bg=(-10, -5), bd=(150, -105), jg=(-5, -3), jd=(5, 3)),
    'lache':     dict(bg=(-10, -5), bd=(40, 20), jg=(-5, -3), jd=(5, 3)),
    'tel':       dict(bg=(-8, -4), bd=(35, 168), jg=(-5, -3), jd=(5, 3)),
    'etire':     dict(bg=(-172, -178), bd=(172, 178), jg=(-8, -4), jd=(8, 4)),
    'etire2':    dict(bg=(-150, -160), bd=(150, 160), jg=(-8, -4), jd=(8, 4)),
    'poings':    dict(bg=(-25, -150), bd=(25, 150), jg=(-7, -4), jd=(7, 4)),
}


def mix(p, q, t):
    return {k: tuple(a + (b - a) * t for a, b in zip(p[k], q[k])) for k in p}


def pose_a(cles, f):
    """cles : liste (image, nom de pose) ; interpolation adoucie entre les clés."""
    if f <= cles[0][0]:
        return POSES[cles[0][1]]
    for (f0, p0), (f1, p1) in zip(cles, cles[1:]):
        if f0 <= f < f1:
            return mix(POSES[p0], POSES[p1], ease((f - f0) / (f1 - f0)))
    return POSES[cles[-1][1]]


def direc(a):
    r = math.radians(a)
    return math.sin(r), math.cos(r)


def stickman(ctx, x, y, pose, k=1.0, rot=0.0, casque=False, manettes=False, tel=False, larg=1.0,
             lueur=0.18, tete_r=None):
    """x, y : point entre les pieds. rot : rotation de tout le corps autour des pieds (degrés)."""
    LJ, LT, LB = 150 * k, 200 * k, 112 * k
    ep = 40 * k * larg
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(math.radians(-rot))
    hanche = (0, -2 * LJ)
    cou = (0, hanche[1] - LT)
    segs = []
    for cote, (h1, h2) in (('g', pose['jg']), ('d', pose['jd'])):
        dx = -9 * k if cote == 'g' else 9 * k
        a = (hanche[0] + dx, hanche[1])
        d1 = direc(h1)
        b = (a[0] + d1[0] * LJ, a[1] + d1[1] * LJ)
        d2 = direc(h2)
        c = (b[0] + d2[0] * LJ, b[1] + d2[1] * LJ)
        segs.append((a, b, c))
    mains = []
    for cote, (h1, h2) in (('g', pose['bg']), ('d', pose['bd'])):
        a = (cou[0] + (-14 if cote == 'g' else 14) * k * larg, cou[1] + 8 * k)
        d1 = direc(h1)
        b = (a[0] + d1[0] * LB, a[1] + d1[1] * LB)
        d2 = direc(h2)
        c = (b[0] + d2[0] * LB, b[1] + d2[1] * LB)
        segs.append((a, b, c))
        mains.append(c)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.set_line_join(cairo.LINE_JOIN_ROUND)

    def trace():
        for a, b, c in segs:
            ctx.move_to(*a)
            ctx.line_to(*b)
            ctx.line_to(*c)
        ctx.move_to(*cou)
        ctx.line_to(*hanche)

    tete = (cou[0], cou[1] - (tete_r or 50 * k) - 6 * k)
    tr = tete_r or 50 * k
    # lueur
    ctx.set_source_rgba(0.7, 0.8, 1, lueur)
    ctx.set_line_width(ep + 50 * k)
    trace()
    ctx.stroke()
    ctx.set_line_width(ep + 26 * k)
    ctx.set_source_rgba(0.7, 0.8, 1, lueur * 0.9)
    trace()
    ctx.stroke()
    # contour puis blanc
    ctx.set_source_rgb(*ENCRE)
    ctx.set_line_width(ep + 10 * k)
    trace()
    ctx.stroke()
    ctx.arc(*tete, tr + 5 * k, 0, 2 * math.pi)
    ctx.fill()
    g = cairo.LinearGradient(0, tete[1], 0, 0)
    g.add_color_stop_rgb(0, 1, 1, 1)
    g.add_color_stop_rgb(1, *hexa('#d9def6'))
    ctx.set_source(g)
    ctx.set_line_width(ep)
    trace()
    ctx.stroke()
    ctx.arc(*tete, tr, 0, 2 * math.pi)
    ctx.fill()
    if casque:
        casque_vr(ctx, tete[0], tete[1] + 4 * k, tr, casque if isinstance(casque, float) else 1.0)
    if manettes:
        for m in mains:
            ctx.set_line_width(9 * k)
            ctx.set_source_rgb(*ENCRE)
            ctx.arc(m[0], m[1] - 22 * k, 22 * k, 0, 2 * math.pi)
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


def casque_vr(ctx, cx, cy, r, montee=1.0):
    """Casque VR posé sur les yeux (montee=1) ou remonté sur le front (montee=0)."""
    cy = cy - (1 - montee) * r * 0.75
    hb = r * 0.62
    ctx.set_source_rgb(*hexa('#bfc6e3'))
    ctx.set_line_width(r * 0.16)
    ctx.arc(cx, cy + 2, r * 0.96, math.pi * 1.1, math.pi * 1.9)
    ctx.stroke()
    rrect(ctx, cx - r * 1.05, cy - hb / 2, r * 2.1, hb, hb / 2.3)
    ctx.set_source_rgb(*hexa('#f1f3fb'))
    ctx.fill_preserve()
    ctx.set_source_rgb(*ENCRE)
    ctx.set_line_width(r * 0.1)
    ctx.stroke()
    rrect(ctx, cx - r * 0.86, cy - hb / 2 + r * 0.1, r * 1.72, hb - r * 0.2, (hb - r * 0.2) / 2.3)
    g = cairo.LinearGradient(cx - r, 0, cx + r, 0)
    g.add_color_stop_rgb(0, *hexa('#1d2650'))
    g.add_color_stop_rgb(0.5, *hexa('#5a78e0'))
    g.add_color_stop_rgb(1, *hexa('#1d2650'))
    ctx.set_source(g)
    ctx.fill()
    for dx in (-0.45, 0.45):
        ctx.arc(cx + dx * r, cy, r * 0.07, 0, 2 * math.pi)
        ctx.set_source_rgb(*hexa('#d7e5ff'))
        ctx.fill()


def perso_couleur(ctx, x, y, haut, cheveux, k=1.0, assis=False, tete_penchee=0.0, livre=False, sans_jambes=False):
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
    ctx.set_source_rgb(*hexa('#c9cde2'))
    ctx.fill_preserve()
    ctx.set_source_rgb(*ENCRE)
    ctx.stroke()
    ctx.restore()
    ctx.restore()


# ------------------------------------------------------------------ bulles, cartes, cartons
def bulle(ctx, cx, cy, lignes, f, a, b, queue, pensee=False, taille=46):
    s, al = pop(f, a, b)
    if al <= 0:
        return
    tw = max(largeur_texte(ctx, l, taille) for l in lignes)
    w = tw + 80
    h = taille * 1.2 * len(lignes) + 52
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
        ctx.set_line_width(7)
        ctx.stroke()
    texte(ctx, lignes, cx, y + h / 2, taille, (0.1, 0.11, 0.2))
    ctx.pop_group_to_source()
    ctx.paint_with_alpha(al)
    ctx.restore()


def mot_flottant(ctx, txt, x, y, f, a, b, taille=56, couleur=(1, 1, 1)):
    s, al = pop(f, a, b, 4)
    if al <= 0:
        return
    ctx.save()
    ctx.translate(x, y - 10 * (f - a) / max(1, b - a))
    ctx.scale(s, s)
    texte(ctx, [txt], 0, 0, taille, couleur, al, ombre=True)
    ctx.restore()


def carton(ctx, txt, f, a, b, y=360, taille=64):
    al = clamp((f - a) / 6) * clamp((b - f) / 6)
    if al <= 0:
        return
    texte(ctx, [txt], W / 2, y, taille, (0.93, 0.95, 1), al, esp=0.22, ombre=True)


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


def carte_taille(ctx, cx, cy, valeur, f, a, b, doree=False):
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
    icone_grandimi(ctx, -w / 2 + 28, -h / 2 + 22, 42)
    texte(ctx, ['GRANDIMI'], 20, -h / 2 + 44, 28, (0.88, 0.91, 1), esp=0.2)
    ctx.set_source_rgba(1, 1, 1, 0.15)
    ctx.rectangle(-w / 2 + 25, -h / 2 + 80, w - 50, 2)
    ctx.fill()
    texte(ctx, ['TAILLE :'], 0, -h / 2 + 112, 28, (0.62, 0.67, 0.85), esp=0.25)
    texte(ctx, [valeur], 0, 52, 96, hexa('#ffb02e') if doree else (0.86, 0.88, 0.95), esp=0.03)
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
    icone_grandimi(ctx, x + 32, y + 40, 110)
    ctx.select_font_face(POLICE, cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD)
    ctx.set_font_size(28)
    ctx.set_source_rgb(0.62, 0.67, 0.85)
    ctx.move_to(x + 175, y + 58)
    ctx.show_text('GRANDIMI')
    ctx.move_to(x + w - 150, y + 58)
    ctx.show_text('À L\'INSTANT')
    ctx.set_font_size(42)
    ctx.set_source_rgb(1, 1, 1)
    ctx.move_to(x + 175, y + 112)
    ctx.show_text('JOUR 1 : C\'EST PARTI.')
    ctx.set_source_rgb(*hexa('#ffb02e'))
    ctx.move_to(x + 175, y + 160)
    ctx.show_text('GRANDIS POUR TOI.')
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
    ctx.set_dash([18, 14])
    ctx.set_line_width(4)
    ctx.set_source_rgba(*hexa('#aab4e0'), 0.7)
    ctx.stroke()
    ctx.set_dash([])


def couverture(ctx, monte, f):
    """Couverture du lit de la chambre 1. monte=1 : elle cache tout ; 0 : tombée sur les jambes."""
    haut = 1180 - (175 + 120 * monte)
    on = lambda x: 10 * math.sin(x / 45 + f / 9) * (1 - monte)
    hb = 150 * monte
    ctx.move_to(500, 1200)
    ctx.line_to(500, haut + 40)
    ctx.curve_to(540, haut, 560, haut - hb, 650, haut - hb + on(650))
    ctx.curve_to(740, haut - hb, 740, haut - hb * 0.45 + on(770), 770, haut - hb * 0.45 + on(770))
    ctx.curve_to(800, haut - hb * 0.45, 800, haut - hb, 890, haut - hb + on(890))
    ctx.curve_to(980, haut - hb, 1020, haut - 10 + on(1050), 1120, haut + on(1100))
    ctx.line_to(1120, 1200)
    ctx.close_path()
    g = cairo.LinearGradient(0, haut - 100, 0, 1200)
    g.add_color_stop_rgb(0, *hexa('#8070dc'))
    g.add_color_stop_rgb(1, *hexa('#4a3d9e'))
    ctx.set_source(g)
    ctx.fill_preserve()
    ctx.set_source_rgb(*ENCRE)
    ctx.set_line_width(7)
    ctx.stroke()
    # liseré clair
    ctx.set_source_rgba(1, 1, 1, 0.25)
    ctx.set_line_width(4)
    ctx.move_to(510, 1110)
    ctx.curve_to(700, 1125, 900, 1100, 1080, 1115)
    ctx.stroke()


# ------------------------------------------------------------------ scène 1 : la chambre (0-300)
S1 = [(0, 'vr'), (12, 'vr2'), (24, 'vr3'), (36, 'vr'), (50, 'vr2'), (62, 'vr'), (90, 'vr3'), (104, 'vr'),
      (118, 'vr2'), (130, 'vr'), (142, 'tete'), (165, 'lache'), (180, 'debout'), (236, 'debout'),
      (242, 'tete'), (250, 'lache'), (262, 'debout')]


def scene1(ctx, f):
    sol_et_mur(ctx)
    tableau(ctx, 30, 520, 120, 170)
    fenetre_ville(ctx, 640, 470, 400, 260)
    guirlande(ctx, f, 470, 1080, 420)
    # lit
    rrect(ctx, 480, 760, 660, 440, 28)
    ctx.set_source_rgb(*hexa('#25306a'))
    ctx.fill_preserve()
    ctx.set_source_rgb(*ENCRE)
    ctx.set_line_width(7)
    ctx.stroke()
    for bx in (620, 780, 940):
        for by in (830, 900):
            ctx.arc(bx, by, 5, 0, 2 * math.pi)
            ctx.set_source_rgb(*hexa('#18205a'))
            ctx.fill()
    monte = 1 - ease(prog(f, 156, 163))
    if f >= 236:
        monte = ease(prog(f, 238, 246))
    if monte < 0.98:
        perso_couleur(ctx, 650, 1180, '#5e8b5a', '#b3502c', k=0.95, assis=True, sans_jambes=True)
        perso_couleur(ctx, 890, 1180, '#c86a2c', '#5e3a28', k=0.95, assis=True, sans_jambes=True)
    couverture(ctx, monte, f)
    rrect(ctx, 490, 1180, 640, 120, 10)
    ctx.set_source_rgb(*hexa('#1e285e'))
    ctx.fill_preserve()
    ctx.set_source_rgb(*ENCRE)
    ctx.stroke()
    table_nuit(ctx, 330, 1060)
    lampe_chevet(ctx, 405, 1060)
    tapis(ctx, 230, 1480, 260, 70)
    # cadeau
    rrect(ctx, 20, 1420, 90, 80, 8)
    ctx.set_source_rgb(*hexa('#30408a'))
    ctx.fill_preserve()
    ctx.set_source_rgb(*ENCRE)
    ctx.set_line_width(5)
    ctx.stroke()
    ctx.set_source_rgb(*hexa('#e7b548'))
    ctx.rectangle(55, 1420, 16, 80)
    ctx.fill()
    # casque qui tombe par terre
    pose = pose_a(S1, f)
    casque = True if f < 142 else (1.0 - ease(prog(f, 142, 156)) if f < 242 else False)
    if isinstance(casque, float) and casque <= 0.01:
        casque = 0.0001
    tete = (230, 1480 - 300 - 200 - 56)
    tete_y = stickman(ctx, 230, 1480, pose, casque=casque if casque is not False else False,
                      manettes=f < 165)
    if f >= 242:
        t = ease(prog(f, 242, 256))
        cx, cy = 290 + 80 * t, 950 + (1560 - 950) * (t ** 2)
        ctx.save()
        ctx.translate(cx, cy)
        ctx.rotate(t * 2.6)
        casque_vr(ctx, 0, 0, 50)
        ctx.restore()
    # bulles et réactions
    bulle(ctx, 760, 520, ['BÉBÉ… ÇA VA ?'], f, 30, 82, (650, 900))
    bulle(ctx, 300, 560, ['…OUAIS.', 'ÇA VA.'], f, 88, 140, (240, 800))
    mot_flottant(ctx, '?', 300, 700, f, 142, 158, 80)
    mot_flottant(ctx, '!', 380, 690, f, 157, 172, 100, hexa('#ffd84a'))
    bulle(ctx, 760, 560, ['FRÈRE…', 'REMETS-LE.'], f, 172, 232, (890, 900))
    mot_flottant(ctx, 'HA', 640, 860, f, 244, 268, 54)
    mot_flottant(ctx, 'HA', 900, 820, f, 250, 274, 54)
    bulle(ctx, 360, 440, ['…NOUVELLE PARTIE.'], f, 262, 300, (230, 700), pensee=True)
    # flash quand il retire le casque
    if 156 <= f < 164:
        ctx.set_source_rgba(1, 1, 1, 0.35 * (1 - (f - 156) / 8))
        ctx.paint()


# ------------------------------------------------------------------ scène 2 : la nuit, la routine (300-555)
def fenetre_nuit(ctx, f):
    sol_et_mur(ctx, ('#0a1230', '#18245a'), ('#121b48', '#050920'), ysol=1330)
    x, y, w, h = 130, 380, 820, 880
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
    lampe_chevet(ctx, 1010, 1330)
    tapis(ctx, 540, 1640, 330, 80)


def scene2(ctx, f):
    t = f - 300
    # caméra : léger zoom avant au début, recul ensuite
    z = 1.0 + 0.5 * ease(prog(t, 8, 22)) * (1 - ease(prog(t, 36, 46)))
    ctx.save()
    ctx.translate(540, 900)
    ctx.scale(z, z)
    ctx.translate(-540, -900)
    fenetre_nuit(ctx, f)
    k = 1.0 + 0.1 * ease(prog(f, 485, 515))
    larg = 1.0 + 0.35 * ease(prog(f, 485, 515))
    if f < 390:
        pose = pose_a([(300, 'debout'), (325, 'tel')], f)
        stickman(ctx, 540, 1640, pose, tel=f >= 322)
    elif f < 415:
        pose = pose_a([(390, 'debout'), (397, 'etire'), (404, 'etire2'), (410, 'etire')], f)
        stickman(ctx, 540, 1640, pose)
    elif f < 440:
        pose = pose_a([(415, 'debout'), (420, 'poings'), (426, 'debout'), (431, 'poings'), (436, 'debout')], f)
        stickman(ctx, 540, 1640, pose)
    elif f < 470:
        # pompes
        rot = 66 + 7 * (0.5 - 0.5 * math.cos((f - 440) / 7.5 * math.pi))
        flex = (rot - 66) / 7
        pose = dict(bg=(rot - 180 + 40 * flex, rot - 180 - 40 * flex), bd=(rot - 180 + 40 * flex, rot - 180 - 40 * flex),
                    jg=(0, 0), jd=(0, 0))
        stickman(ctx, 860, 1640, pose, rot=rot)
    else:
        pose = pose_a([(470, 'debout'), (482, 'tel')], f)
        if f >= 485:
            # anneau de lumière autour de lui
            a = (f - 485) / 6
            for j in range(2):
                ctx.save()
                ctx.translate(540, 1300 - j * 120)
                ctx.scale(1, 0.25)
                ctx.arc(0, 0, 230, a + j, a + j + 4.2)
                ctx.restore()
                ctx.set_source_rgba(0.75, 0.85, 1, 0.75)
                ctx.set_line_width(6)
                ctx.stroke()
        stickman(ctx, 540, 1640, pose, k=k, larg=larg, tel=f >= 480, lueur=0.18 + 0.15 * prog(f, 485, 515))
    ctx.restore()
    carton(ctx, 'CETTE NUIT-LÀ', f, 302, 345, y=300)
    tailles = ['1m60', '1m63', '1m66', '1m68']
    carte_taille(ctx, 540, 620, tailles[min(3, max(0, (f - 342) // 4))], f, 342, 366)
    notif(ctx, f, 366, 390)
    carton(ctx, 'SEMAINE 2', f, 390, 415, y=300)
    checklist(ctx, ['SOMMEIL 9H', 'ÉTIREMENTS', 'PROTÉINES'], [396, 403, 10 ** 6], f, 392, 415)
    carton(ctx, 'MOIS 2', f, 415, 440, y=300)
    carton(ctx, 'MOIS 5', f, 440, 470, y=300)
    checklist(ctx, ['SOMMEIL 9H', 'ÉTIREMENTS', 'POMPES'], [443, 449, 456], f, 442, 470)
    if f >= 482:
        cm = 68 + int(round(12 * ease(prog(f, 485, 512))))
        carte_taille(ctx, 540, 560, f'1m{cm}', f, 482, 553, doree=f >= 512)
        if f >= 512:
            for j in range(6):
                ang = j * 1.05 + (f - 512) / 10
                sx, sy = 540 + 250 * math.cos(ang), 560 + 150 * math.sin(ang)
                a = clamp(1 - (f - 512) / 40)
                mot_flottant(ctx, '✦', sx, sy, f, 512, 553, 30, hexa('#ffd27a'))
    # petits noirs entre les étapes (comme des coupes)
    for c in (388, 413, 438, 468):
        if c <= f < c + 4:
            ctx.set_source_rgba(0, 0, 0, 0.85 * (1 - abs(f - c - 1.5) / 2.5))
            ctx.paint()


# ------------------------------------------------------------------ scène 3 : un an plus tard (555-725)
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
    # lit vert
    rrect(ctx, 720, 930, 420, 270, 20)
    ctx.set_source_rgb(*hexa('#2a356f'))
    ctx.fill_preserve()
    ctx.set_source_rgb(*ENCRE)
    ctx.set_line_width(7)
    ctx.stroke()
    perso_couleur(ctx, 930, 1110, '#8b7ac0', '#2b2438', k=0.85, assis=True, livre=True,
                  tete_penchee=0.08 * math.sin(f / 15))
    rrect(ctx, 700, 1100, 440, 140, 14)
    ctx.set_source_rgb(*hexa('#3e7a5c'))
    ctx.fill_preserve()
    ctx.set_source_rgb(*ENCRE)
    ctx.stroke()
    table_nuit(ctx, 560, 1080, 120, 140)
    lampe_chevet(ctx, 620, 1080)
    # l'ex à la porte
    entre = ease(prog(f, 572, 590))
    perso_couleur(ctx, 40 + 110 * entre, 1440, '#4f7a52', '#b04a2a', k=0.95)
    tapis(ctx, 500, 1520, 280, 70)
    cles = [(555, 'vr'), (568, 'vr2'), (580, 'vr3'), (592, 'vr'), (600, 'debout'), (655, 'debout'),
            (662, 'vr'), (676, 'vr2'), (690, 'vr3'), (704, 'vr')]
    stickman(ctx, 500, 1520, pose_a(cles, f), k=1.1, larg=1.35, casque=True, manettes=True, lueur=0.3)
    carton(ctx, '1 AN PLUS TARD', f, 556, 600, y=330)
    bulle(ctx, 330, 480, ['TU ME MANQUES…', 'ON EST BIEN ?'], f, 604, 658, (150, 900))
    bulle(ctx, 560, 470, ['…OUAIS.', 'ÇA VA.'], f, 662, 712, (500, 800))
    mot_flottant(ctx, 'HA', 980, 760, f, 708, 730, 54)
    mot_flottant(ctx, '…', 150, 860, f, 712, 730, 70)


# ------------------------------------------------------------------ scène 4 : fin (725-840)
def scene4(ctx, f):
    scene3(ctx, 602)
    ctx.set_source_rgba(0.02, 0.03, 0.1, 0.72 * ease(prog(f, 725, 740)))
    ctx.paint()
    al = ease(prog(f, 735, 745))
    ctx.push_group()
    icone_grandimi(ctx, 280, 700, 110)
    texte(ctx, ['GRANDIMI'], 600, 757, 64, (1, 1, 1), esp=0.2)
    ctx.pop_group_to_source()
    ctx.paint_with_alpha(al)
    l1, l2 = 'OUVRE LES YEUX.', 'PUIS GRANDIS.'
    n1 = int(clamp((f - 750) / 1.6, 0, len(l1)))
    n2 = int(clamp((f - 750 - len(l1) * 1.6 - 6) / 1.6, 0, len(l2)))
    texte(ctx, [l1], 540, 930, 62, (0.72, 0.76, 0.92), esp=0.12, n_car=n1, ombre=True)
    texte(ctx, [l2], 540, 1030, 74, (1, 1, 1), esp=0.12, n_car=n2, ombre=True)
    s, al2 = pop(f, 800, 10 ** 6, 6)
    if al2 > 0:
        w = largeur_texte(ctx, 'grandimi.com', 46, 0.04) + 70
        ctx.save()
        ctx.translate(540, 1170)
        ctx.scale(s, s)
        rrect(ctx, -w / 2, -42, w, 84, 42)
        ctx.set_source_rgba(*hexa('#ff5a1f'), al2)
        ctx.fill()
        texte(ctx, ['grandimi.com'], 0, 0, 46, (1, 1, 1), al2, esp=0.04)
        ctx.restore()


def image(f):
    surf = cairo.ImageSurface(cairo.FORMAT_RGB24, W, H)
    ctx = cairo.Context(surf)
    if f < 300:
        scene1(ctx, f)
    elif f < 555:
        scene2(ctx, f)
    elif f < 725:
        scene3(ctx, f)
    else:
        scene4(ctx, f)
    # fondus au noir entre les scènes
    for c in (300, 555):
        d = f - c
        if -8 <= d < 8:
            ctx.set_source_rgba(0, 0, 0, 1 - abs(d + 0.5) / 8)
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
                      '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-crf', '17', '-pix_fmt', 'yuv420p', OUT],
                     stdin=subprocess.PIPE)
for f in range(TOTAL):
    p.stdin.write(image(f).tobytes())
p.stdin.close()
p.wait()
