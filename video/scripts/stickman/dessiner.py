"""Redessine la vidéo stickman image par image (dessin vectoriel neuf, aucune image de l'original).
Les mouvements viennent de la rotoscopie (mesurer.py), le décor et les objets sont dessinés ici.

python dessiner.py MESURES.json SORTIE.mp4 POLICE.ttf DEBUT FIN [--images 0,50]
"""
import json, math, subprocess, sys
import cairo
import numpy as np

MES, OUT, FONT = sys.argv[1], sys.argv[2], sys.argv[3]
A, B = int(sys.argv[4]), int(sys.argv[5])
APERCU = [int(x) for x in sys.argv[7].split(',')] if len(sys.argv) > 7 and sys.argv[6] == '--images' else None
S = 1.5  # 720×1280 → 1080×1920
W, H = 1080, 1920
D = json.load(open(MES))
CFG = json.load(open(__file__.replace('dessiner.py', 'plans.json')))

ENCRE = (0.05, 0.06, 0.14)


def hexa(c):
    c = c.lstrip('#')
    return tuple(int(c[i:i + 2], 16) / 255 for i in (0, 2, 4))


def rrect(ctx, x, y, w, h, r):
    ctx.new_sub_path()
    ctx.arc(x + w - r, y + r, r, -math.pi / 2, 0)
    ctx.arc(x + w - r, y + h - r, r, 0, math.pi / 2)
    ctx.arc(x + r, y + h - r, r, math.pi / 2, math.pi)
    ctx.arc(x + r, y + r, r, math.pi, 3 * math.pi / 2)
    ctx.close_path()


def lisse(ctx, pts):
    """Contour fermé lissé (courbes passant par les milieux)."""
    n = len(pts)
    if n < 3:
        return
    mid = lambda a, b: ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
    m0 = mid(pts[-1], pts[0])
    ctx.move_to(*m0)
    for k in range(n):
        p, q = pts[k], pts[(k + 1) % n]
        m = mid(p, q)
        ctx.curve_to(*p, *p, *m) if False else ctx.curve_to(
            m0[0] + 2 / 3 * (p[0] - m0[0]), m0[1] + 2 / 3 * (p[1] - m0[1]),
            m[0] + 2 / 3 * (p[0] - m[0]), m[1] + 2 / 3 * (p[1] - m[1]), *m)
        m0 = m
    ctx.close_path()


# ---------------------------------------------------------------- décor chambre 1
def decor_chambre(ctx, f):
    g = cairo.LinearGradient(0, 0, 0, 780)
    g.add_color_stop_rgb(0, *hexa('#0a1130'))
    g.add_color_stop_rgb(1, *hexa('#1d2a5c'))
    ctx.set_source(g)
    ctx.rectangle(0, 0, 720, 790)
    ctx.fill()
    # plinthe et sol
    g = cairo.LinearGradient(0, 780, 0, 1280)
    g.add_color_stop_rgb(0, *hexa('#141d47'))
    g.add_color_stop_rgb(1, *hexa('#070c24'))
    ctx.set_source(g)
    ctx.rectangle(0, 780, 720, 500)
    ctx.fill()
    ctx.set_source_rgb(*hexa('#26336e'))
    ctx.rectangle(0, 770, 720, 12)
    ctx.fill()
    ctx.set_line_width(2)
    ctx.set_source_rgba(*hexa('#2a3672'), 0.55)
    for k in range(-3, 9):
        ctx.move_to(360 + k * 70, 790)
        ctx.line_to(360 + k * 210, 1280)
        ctx.stroke()
    # moulure murale
    ctx.set_source_rgba(*hexa('#2b3878'), 0.8)
    ctx.rectangle(0, 610, 720, 6)
    ctx.fill()
    # tableau (lune et collines)
    rrect(ctx, -10, 318, 72, 124, 6)
    ctx.set_source_rgb(*hexa('#2a3a80'))
    ctx.fill_preserve()
    ctx.set_source_rgb(*ENCRE)
    ctx.set_line_width(4)
    ctx.stroke()
    ctx.set_source_rgb(*hexa('#5b74c9'))
    ctx.move_to(-6, 430)
    ctx.line_to(18, 385)
    ctx.line_to(34, 410)
    ctx.line_to(44, 395)
    ctx.line_to(58, 430)
    ctx.close_path()
    ctx.fill()
    ctx.set_source_rgb(*hexa('#c9d4ff'))
    ctx.arc(30, 352, 9, 0, 2 * math.pi)
    ctx.fill()
    # fenêtre avec la ville
    rrect(ctx, 448, 318, 290, 210, 8)
    ctx.set_source_rgb(*hexa('#111a40'))
    ctx.fill_preserve()
    ctx.set_source_rgb(*hexa('#2c3a7a'))
    ctx.set_line_width(10)
    ctx.stroke()
    rng = np.random.default_rng(3)
    for bx, bw, bh in [(460, 40, 120), (505, 55, 90), (565, 35, 140), (605, 60, 100), (670, 50, 130)]:
        ctx.set_source_rgb(*hexa('#1b2655'))
        ctx.rectangle(bx, 520 - bh, bw, bh)
        ctx.fill()
        for _ in range(4):
            wx, wy = bx + 6 + rng.integers(0, max(1, bw - 14)), 520 - bh + 10 + rng.integers(0, bh - 20)
            ctx.set_source_rgba(*hexa('#f3c86a'), 0.75)
            ctx.rectangle(wx, wy, 5, 7)
            ctx.fill()
    ctx.set_source_rgb(*hexa('#2c3a7a'))
    ctx.rectangle(588, 318, 8, 210)
    ctx.fill()
    # guirlande lumineuse
    ctx.set_source_rgba(*hexa('#9aa6d8'), 0.5)
    ctx.set_line_width(1.5)
    ctx.move_to(340, 300)
    for k in range(9):
        x0 = 340 + k * 45
        ctx.curve_to(x0 + 15, 315, x0 + 30, 315, x0 + 45, 300)
    ctx.stroke()
    t = f / 30
    for k in range(18):
        x = 345 + k * 22.5
        y = 300 + 9 * abs(math.sin((x - 340) / 45 * math.pi))
        a = 0.6 + 0.4 * math.sin(t * 3 + k * 1.7)
        rg = cairo.RadialGradient(x, y, 0, x, y, 9)
        rg.add_color_stop_rgba(0, 1, 1, 1, a)
        rg.add_color_stop_rgba(1, 1, 1, 1, 0)
        ctx.set_source(rg)
        ctx.arc(x, y, 9, 0, 2 * math.pi)
        ctx.fill()
    # lit : tête de lit et sommier
    rrect(ctx, 322, 530, 420, 260, 18)
    ctx.set_source_rgb(*hexa('#25306a'))
    ctx.fill_preserve()
    ctx.set_source_rgb(*ENCRE)
    ctx.set_line_width(4)
    ctx.stroke()
    for bx in (420, 520, 620):
        for by in (575, 625):
            ctx.set_source_rgb(*hexa('#1a2356'))
            ctx.arc(bx, by, 3, 0, 2 * math.pi)
            ctx.fill()
    rrect(ctx, 330, 770, 400, 112, 6)
    ctx.set_source_rgb(*hexa('#1e285e'))
    ctx.fill_preserve()
    ctx.set_source_rgb(*ENCRE)
    ctx.stroke()
    ctx.set_source_rgb(*hexa('#141b45'))
    ctx.rectangle(342, 880, 22, 28)
    ctx.fill()
    # table de nuit
    rrect(ctx, 244, 714, 72, 104, 6)
    ctx.set_source_rgb(*hexa('#2b3876'))
    ctx.fill_preserve()
    ctx.set_source_rgb(*ENCRE)
    ctx.set_line_width(4)
    ctx.stroke()
    rrect(ctx, 254, 752, 52, 34, 4)
    ctx.stroke()
    ctx.arc(280, 769, 3, 0, 2 * math.pi)
    ctx.fill()
    # tapis en pointillés
    ctx.save()
    ctx.translate(185, 968)
    ctx.scale(200, 52)
    ctx.arc(0, 0, 1, 0, 2 * math.pi)
    ctx.restore()
    ctx.set_source_rgba(*hexa('#18225a'), 0.7)
    ctx.fill_preserve()
    ctx.set_dash([12, 9])
    ctx.set_line_width(2.5)
    ctx.set_source_rgba(*hexa('#aab4e0'), 0.75)
    ctx.stroke()
    ctx.set_dash([])
    # cadeau
    rrect(ctx, -12, 930, 50, 52, 4)
    ctx.set_source_rgb(*hexa('#2f3e86'))
    ctx.fill_preserve()
    ctx.set_source_rgb(*ENCRE)
    ctx.set_line_width(3)
    ctx.stroke()
    ctx.set_source_rgb(*hexa('#e6b347'))
    ctx.rectangle(8, 930, 8, 52)
    ctx.fill()
    for sx in (-1, 1):
        ctx.save()
        ctx.translate(30, 938)
        ctx.scale(sx, 1)
        ctx.move_to(0, 0)
        ctx.curve_to(14, -16, 22, 4, 0, 0)
        ctx.restore()
        ctx.set_line_width(3)
        ctx.stroke()


def lampe_sol(ctx):
    rg = cairo.RadialGradient(420, 850, 0, 420, 850, 90)
    rg.add_color_stop_rgba(0, 1, 0.97, 0.85, 0.35)
    rg.add_color_stop_rgba(1, 1, 0.97, 0.85, 0)
    ctx.set_source(rg)
    ctx.arc(420, 850, 90, 0, 2 * math.pi)
    ctx.fill()
    ctx.set_line_width(4)
    ctx.set_source_rgb(*hexa('#c9cde0'))
    ctx.move_to(362, 845)
    ctx.line_to(410, 848)
    ctx.stroke()
    ctx.arc(362, 845, 7, 0, 2 * math.pi)
    ctx.fill()
    ctx.move_to(408, 828)
    ctx.line_to(440, 820)
    ctx.line_to(445, 875)
    ctx.line_to(408, 866)
    ctx.close_path()
    ctx.set_source_rgb(*hexa('#f4f2ea'))
    ctx.fill_preserve()
    ctx.set_source_rgb(*ENCRE)
    ctx.set_line_width(3)
    ctx.stroke()


def couple(ctx):
    for cx, cheveux, corps in [(432, '#b8532f', '#5f8a5a'), (596, '#6a3f2c', '#c8692c')]:
        for dx in (-26, 0, 26):
            rrect(ctx, cx + dx - 13, 570, 26, 110, 12)
            ctx.set_source_rgb(*hexa(corps))
            ctx.fill_preserve()
            ctx.set_source_rgb(*ENCRE)
            ctx.set_line_width(3)
            ctx.stroke()
        ctx.arc(cx, 540, 32, math.pi, 2 * math.pi)
        ctx.set_source_rgb(*hexa(cheveux))
        ctx.fill()
        ctx.arc(cx, 545, 27, 0, 2 * math.pi)
        ctx.set_source_rgb(*hexa('#c3c8de'))
        ctx.fill_preserve()
        ctx.set_source_rgb(*ENCRE)
        ctx.stroke()


def chemins(ctx, formes):
    for c in formes:
        lisse(ctx, c['pts'])


def couverture(ctx, d):
    pleins = [c for c in d['couverture'] if not c['trou']]
    if not pleins:
        return
    chemins(ctx, pleins)
    g = cairo.LinearGradient(0, 520, 0, 880)
    g.add_color_stop_rgb(0, *hexa('#7a6ad4'))
    g.add_color_stop_rgb(1, *hexa('#4d40a0'))
    ctx.set_source(g)
    ctx.fill_preserve()
    ctx.set_source_rgb(*ENCRE)
    ctx.set_line_width(4)
    ctx.stroke()


def bonhomme(ctx, d):
    pleins = [c for c in d['corps'] if not c['trou']]
    trous = [c for c in d['corps'] if c['trou']]
    if not pleins:
        return
    # halo
    ctx.save()
    chemins(ctx, pleins)
    ctx.set_source_rgba(0.75, 0.82, 1, 0.18)
    ctx.set_line_width(22)
    ctx.stroke()
    ctx.restore()
    chemins(ctx, pleins)
    g = cairo.LinearGradient(0, 380, 0, 980)
    g.add_color_stop_rgb(0, 1, 1, 1)
    g.add_color_stop_rgb(1, *hexa('#dfe4fb'))
    ctx.set_source(g)
    ctx.fill_preserve()
    ctx.set_source_rgb(*ENCRE)
    ctx.set_line_width(4.5)
    ctx.stroke()
    t, cq = d.get('tete'), d.get('casque')
    if t and cq:
        cx, cy, r = t
        y0, y1 = cq[1], cq[3]
        ym = (y0 + y1) / 2
        hb = max(16, (y1 - y0) + 8)
        # sangle
        ctx.set_source_rgb(*hexa('#c7cde6'))
        ctx.set_line_width(5)
        ctx.arc(cx, cy, r - 2, math.pi * 1.15, math.pi * 1.85)
        ctx.stroke()
        rrect(ctx, cx - r - 4, ym - hb / 2, 2 * r + 8, hb, hb / 2.2)
        ctx.set_source_rgb(*hexa('#eef1fb'))
        ctx.fill_preserve()
        ctx.set_source_rgb(*ENCRE)
        ctx.set_line_width(3.5)
        ctx.stroke()
        rrect(ctx, cx - r + 3, ym - hb / 2 + 4, 2 * r - 6, hb - 8, (hb - 8) / 2.2)
        g = cairo.LinearGradient(cx - r, 0, cx + r, 0)
        g.add_color_stop_rgb(0, *hexa('#25305e'))
        g.add_color_stop_rgb(0.5, *hexa('#4f6ac8'))
        g.add_color_stop_rgb(1, *hexa('#25305e'))
        ctx.set_source(g)
        ctx.fill()
        for dx in (-r * 0.45, r * 0.45):
            ctx.arc(cx + dx, ym, 3, 0, 2 * math.pi)
            ctx.set_source_rgb(*hexa('#cfe0ff'))
            ctx.fill()


def petits(ctx, d):
    chemins(ctx, d.get('petits', []))
    ctx.set_source_rgb(1, 1, 1)
    ctx.fill()


def texte(ctx, lignes, cx, cy, taille, couleur, alpha=1.0, esp=0.12):
    ctx.select_font_face('Chakra Petch', cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD)
    ctx.set_font_size(taille)
    h = taille * 1.22
    y = cy - h * len(lignes) / 2 + h * 0.78
    for l in lignes:
        larg = sum(ctx.text_extents(c).x_advance for c in l) + esp * taille * (len(l) - 1)
        x = cx - larg / 2
        for c in l:
            ctx.move_to(x, y)
            ctx.set_source_rgba(*couleur, alpha)
            ctx.show_text(c)
            x += ctx.text_extents(c).x_advance + esp * taille
        y += h


def taille_qui_rentre(ctx, lignes, w, h, k):
    ctx.select_font_face('Chakra Petch', cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD)
    ctx.set_font_size(100)
    larg = max(sum(ctx.text_extents(c).x_advance for c in l) + 12 * (len(l) - 1) for l in lignes)
    return min(h * k, (w - 34) / larg * 100)


def bulle(ctx, x, y, w, h, qx, lignes, k, pensee=False):
    if pensee:
        rb = h / 2.6
        n = max(5, int((w - 2 * rb) / (rb * 1.3)) + 1)
        bosses = []
        for j in range(n):
            px = x + rb + (w - 2 * rb) * j / (n - 1)
            bosses += [(px, y + rb * 0.9), (px, y + h - rb * 0.9)]
        bosses += [(x + rb * 0.8, y + h / 2), (x + w - rb * 0.8, y + h / 2)]
        for px, py in bosses:
            ctx.new_sub_path()
            ctx.arc(px, py, rb, 0, 2 * math.pi)
        ctx.set_source_rgb(*ENCRE)
        ctx.set_line_width(7)
        ctx.stroke_preserve()
        ctx.set_source_rgb(*hexa('#f4f5fb'))
        ctx.fill()
        rrect(ctx, x + rb * 0.5, y + rb * 0.5, w - rb, h - rb, 6)
        ctx.fill()
        for rr, dx, dy in [(9, -10, 24), (5.5, -24, 44)]:
            ctx.new_path()
            ctx.arc(qx + dx, y + h + dy, rr, 0, 2 * math.pi)
            ctx.set_source_rgb(*hexa('#f4f5fb'))
            ctx.fill_preserve()
            ctx.set_source_rgb(*ENCRE)
            ctx.set_line_width(3)
            ctx.stroke()
    else:
        rrect(ctx, x, y, w, h, min(26, h / 2.4))
        ctx.move_to(qx - 10, y + h - 1)
        ctx.line_to(qx, y + h + 17)
        ctx.line_to(qx + 10, y + h - 1)
        ctx.close_path()
        g = cairo.LinearGradient(0, y, 0, y + h)
        g.add_color_stop_rgb(0, 1, 1, 1)
        g.add_color_stop_rgb(1, *hexa('#e4e7f3'))
        ctx.set_source(g)
        ctx.fill_preserve()
        ctx.set_source_rgb(*ENCRE)
        ctx.set_line_width(4)
        ctx.stroke()
    t = taille_qui_rentre(ctx, lignes, w, h, k)
    texte(ctx, lignes, x + w / 2, y + h / 2 + 1, t, (0.11, 0.12, 0.2))


def plan_de(f):
    for p in CFG['bulles']:
        if p['images'][0] <= f < p['images'][1]:
            return p
    return None


ref_bulles = {}
for k, p in enumerate(CFG['bulles']):
    best = None
    for f in range(*p['images']):
        for b in D.get(str(f), {}).get('bulles', []):
            if best is None or b[2] * b[3] > best[2] * best[3]:
                best = b
    ref_bulles[k] = best


def image(f):
    surf = cairo.ImageSurface(cairo.FORMAT_RGB24, W, H)
    ctx = cairo.Context(surf)
    ctx.scale(S, S)
    d = dict(D[str(f)])
    g = f
    while D[str(g)]['lum'] > 50 and g > A:
        g -= 1
    d['couverture'] = D[str(g)]['couverture']
    # pas de reste du filigrane de l'original (texte et icône en bas à gauche)
    def garde(c):
        xs = [p[0] for p in c['pts']]; ys = [p[1] for p in c['pts']]
        if min(ys) >= 755 and max(ys) <= 805 and max(xs) <= 250:
            return False
        if max(xs) <= 110 and min(ys) >= 690 and max(ys) <= 750:
            return False
        return True
    d['corps'] = [c for c in d['corps'] if garde(c)]
    d['petits'] = [c for c in d.get('petits', []) if garde(c)]
    decor_chambre(ctx, f)
    if f >= 20:
        lampe_sol(ctx)
    tombee = min((min(p[1] for p in c['pts']) for c in d['couverture'] if not c['trou']), default=0) > 600
    if tombee:
        couple(ctx)
    couverture(ctx, d)
    bonhomme(ctx, d)
    petits(ctx, d)
    p = plan_de(f)
    if p:
        k = CFG['bulles'].index(p)
        bb = d['bulles']
        alpha = 1.0
        if bb:
            x, y, w, h = bb[0]
        elif ref_bulles[k]:
            x, y, w, h = ref_bulles[k]
            dist = min((abs(g - f) for g in range(*p['images']) if D.get(str(g), {}).get('bulles')), default=99)
            alpha = max(0.0, 1 - dist / 6)
        else:
            x = None
        if x is not None and alpha > 0:
            ctx.push_group()
            bulle(ctx, x, y, w, h, p.get('queue', x + w / 2), p['texte'], p.get('k', 0.3), p.get('pensee'))
            ctx.pop_group_to_source()
            ctx.paint_with_alpha(alpha)
    # flash et fondu au noir (mesurés sur l'original)
    lum = d['lum']
    if lum > 50:
        ctx.set_source_rgba(1, 1, 1, min(0.3, (lum - 42) / 180))
        ctx.paint()
    if lum < 38:
        ctx.set_source_rgba(0, 0, 0, min(1, 1 - lum / 44))
        ctx.paint()
    buf = np.ndarray((H, W, 4), np.uint8, surf.get_data())
    return buf[:, :, :3].copy()  # BGRx → BGR


if APERCU:
    import cv2
    for f in APERCU:
        cv2.imwrite(f'{OUT}_{f:04d}.png', image(f))
    sys.exit()

p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}',
                      '-r', '30', '-i', '-', '-c:v', 'libx264', '-crf', '17', '-pix_fmt', 'yuv420p', OUT],
                     stdin=subprocess.PIPE)
for f in range(A, B):
    p.stdin.write(image(f).tobytes())
p.stdin.close()
p.wait()
