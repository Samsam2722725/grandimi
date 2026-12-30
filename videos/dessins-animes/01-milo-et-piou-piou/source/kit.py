"""Écrit KIT.html (consignes à copier) et paroles.json (sous-titres du montage)."""
import json, html, pathlib
R = pathlib.Path(__file__).resolve().parent.parent
MILO = "Milo, an original toddler: round face, big glossy brown eyes, curly dark brown hair with one little curl on top, light tan skin, small freckles, orange dungarees over a white t-shirt with blue stripes, yellow rain boots"
PIOU = "Piou-Piou, a tiny fluffy yellow chick wearing a red scarf"
POM = "Pompon, a small round white lamb with a blue bell"
STYLE = "Ultra-cute 3D animated children's cartoon, smooth rounded shapes, bright saturated colours, soft warm sunlight, soft bloom, clean glossy render"
LIEU = "a sunny farm garden with a sandy path, giant sunflowers, a red wooden barn, round green hills and a blue sky with puffy clouds"
C = [
 ("Milo saute dans le jardin", ["Hop, hop, hop, dans le jardin,", "Milo saute avec ses copains !"],
  "Milo hops on the path, both feet off the ground, arms open, laughing. Pompon hops beside him. Full bodies visible.",
  "Milo hops toward the camera in rhythm, landing on each beat, and sings happily; Pompon hops beside him. They land together and Milo opens his arms. Camera slowly moves backward in front of them."),
 ("Piou-Piou est coincé", ["Mais Piou-Piou, petit poussin,", "a très peur de l'eau ce matin !"],
  "Low close shot: Piou-Piou stands alone on the far side of a big blue puddle that crosses the path, looking up with big worried eyes.",
  "Piou-Piou dips one foot in the puddle, shivers, steps back and looks up with big worried eyes. Small ripples on the water. Camera slowly pushes in. Nobody speaks on screen, the voice is a narrator."),
 ("Milo le rassure", ["Ne pleure pas, petit Piou-Piou,", "on est là, on pense à tout !"],
  "Side view: Milo crouches at the left edge of the blue puddle and stretches his open hand toward Piou-Piou on the right edge. Pompon stands behind Milo.",
  "Milo sings gently to Piou-Piou and stretches out his hand; Piou-Piou lifts its head and stops crying. Pompon nods. Camera stays still."),
 ("Ils posent la planche", ["Une planche, un grand courage,", "et voilà un beau passage !"],
  "Milo and Pompon lay a short wooden plank across the blue puddle, Milo holding one end, Pompon pushing with its head. Piou-Piou watches from the right side.",
  "Milo lowers a wooden plank across the puddle while Pompon pushes it with its head; the plank settles and makes a small bridge. Milo claps once and smiles. Camera stays still."),
 ("Piou-Piou traverse", ["Un pas, deux pas, tout doucement,", "Piou-Piou avance en chantant !"],
  "Close side view: Piou-Piou stands at the start of the small wooden plank bridge above the blue puddle, one foot forward, determined.",
  "Piou-Piou walks step by step across the plank, wobbles a little, finds its balance and walks on more confidently, beak opening as it sings. Camera follows it sideways."),
 ("L'arc-en-ciel", ["Bravo Piou-Piou, tu l'as fait,", "un arc-en-ciel apparaît !"],
  "Milo kneels with open hands and Piou-Piou has just arrived on his side of the puddle. Pompon jumps for joy. A big rainbow begins in the sky.",
  "Piou-Piou jumps into Milo's hands; Milo laughs and sings, Pompon jumps for joy, and a big rainbow grows across the sky with soft sparkles. Camera slowly rises."),
 ("Ils dansent ensemble", ["Hop, hop, hop, main dans la main,", "tous ensemble on va plus loin !"],
  "Milo and Pompon dance side by side on the path, Piou-Piou dancing on Pompon's back, a big rainbow behind them, butterflies around.",
  "The three friends dance and hop in rhythm under the rainbow; Milo sings, Piou-Piou flaps its wings on Pompon's back, butterflies fly around. Camera slowly circles in front of them."),
 ("Le câlin final", ["Quand on s'aide entre copains,", "on n'a plus peur de rien !"],
  "Medium close shot: Milo hugs Pompon and Piou-Piou, cheeks together, all three smiling at us, rainbow and sunflowers behind.",
  "Milo hugs Pompon and Piou-Piou and sings, then all three laugh and wave goodbye at the camera. Camera slowly pushes in and stops."),
]
SON = "No on-screen text, no subtitles, no logo."
def img(i):
    return (f"Vertical image 9:16. {STYLE}. Place: {LIEU}. Characters, always drawn exactly the same: {MILO}; {PIOU}; {POM}. "
            f"Scene: {C[i][2]} No text, no logo.")
def dre(i): return f"{STYLE}. {C[i][3]} Keep the characters, clothes and place exactly as in the image. {SON}"
def flow(i): return (f"{STYLE}, vertical 9:16, 10 seconds, starting from the image. First 5 seconds: {C[i][3]} Then cut to the next shot, 5 seconds: {C[i+1][3]} "
            f"Characters stay identical: {MILO}; {PIOU}; {POM}. {SON}")
json.dump([c[1] for c in C], open(R/"source/paroles.json", "w"), ensure_ascii=False, indent=1)
n = 0
def bloc(t, x):
    global n; n += 1
    return f'<div class=b><div class=h><b>{html.escape(t)}</b><button onclick="cp(this,\'t{n}\')">Copier</button></div><pre id=t{n}>{html.escape(x)}</pre></div>'
P = ["""<!doctype html><html lang=fr><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Milo et Piou-Piou</title><style>
:root{color-scheme:light dark}body{font:16px/1.5 system-ui,sans-serif;max-width:760px;margin:0 auto;padding:20px 16px 60px}h1{font-size:26px;line-height:1.2}h2{font-size:20px;margin-top:38px}
.b{border:1px solid #8886;border-radius:10px;margin:12px 0;overflow:hidden}.h{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:8px 12px;background:#8882}
button{font:inherit;font-weight:600;min-height:44px;padding:6px 16px;border:0;border-radius:8px;background:#e8590c;color:#fff;cursor:pointer;flex:none}pre{white-space:pre-wrap;overflow-wrap:anywhere;margin:0;padding:12px;font:14px/1.5 ui-monospace,monospace}</style>
<h1>Milo et Piou-Piou : le Short de 40 secondes</h1><p>Un poussin a peur de traverser une flaque, ses amis lui construisent un pont. 8 plans de 5 secondes.</p>
<h2>1. Les images, dans ChatGPT</h2><p>Reste dans la même conversation du début à la fin. Envoie l'image 1. Si Milo te plaît, envoie les suivantes une par une.</p>"""]
for i, c in enumerate(C):
    P.append(bloc(f"Image {i+1} : {c[0]}", ("" if i == 0 else "Same characters, same clothes and same place as the previous images. ") + img(i)))
P.append("<h2>2. Les clips, dans Dreamina</h2><p>Modèle « Dreamina Video 1.0 », format 9:16, 5 secondes. Pour chaque clip, mets l'image et la voix du même numéro. 8 clips à 10 crédits, soit 80 crédits.</p>")
for i, c in enumerate(C): P.append(bloc(f"Clip {i+1} : image {i+1} + voix-{i+1}.mp3", dre(i)))
P.append("<h2>2 bis. La même chose dans Google Flow</h2><p>À lancer par un adulte, sur son propre compte. Modèle Omni Flash, 9:16, une seule vidéo à la fois (x1). 4 clips de 10 secondes à 15 crédits, donc 2 jours avec 50 crédits par jour. Le son de Flow sera remplacé par la chanson.</p>")
for i in (0, 2, 4, 6): P.append(bloc(f"Clip Flow {i//2+1} : image {i+1}", flow(i)))
P.append("<h2>3. Pour la publication YouTube</h2>")
P.append(bloc("Titre", "Le petit poussin qui avait peur de l'eau 🐥 Comptine"))
P.append(bloc("Description", "Piou-Piou n'ose pas traverser la flaque. Milo et Pompon ont une idée ! Une comptine originale sur l'entraide.\nPersonnages, histoire et paroles originaux. Images et voix créées avec l'IA.\n#comptine #dessinanime #shorts"))
P.append("""<p>Coche « Oui, conçue pour les enfants » et « Contenu modifié ou synthétique ».</p><script>function cp(b,i){var e=document.getElementById(i),r=document.createRange(),ok=0;r.selectNodeContents(e);var s=getSelection();s.removeAllRanges();s.addRange(r);try{ok=document.execCommand('copy')}catch(x){}b.textContent=ok?'Copié':'Sélectionné';setTimeout(function(){b.textContent='Copier'},1500)}</script></html>""")
open(R/"KIT.html", "w").write("\n".join(P))
