# Mème du streamer (vidéo à 430 000 vues selon l'utilisateur)

- `original.mp4` : 576×1024, 30 i/s, 319 images. Bande visible y 225-797. Texte 1 images 1-248, texte 2 images 249-319.
- `fond-vert.mp4` : 363 images. Image virale n = image fond vert n + 39. Échelle 0,5625, position (-102, 516).
- L'original commence sur « Fallait faire ça avant ! » ; le fond vert a 1,3 s de plus (« On a commencé à essayer de pousser »).

| Variante | Seul changement | Fond |
|---|---|---|
| A | le décor | vraie page `/questions-croissance/`, « Peut-on encore grandir à 18 ans ? » |
| B | décor et accroche | `/demo/reponse/` : chargement, résultat à l'image 45 (« Fallait ») |
| D | le dernier texte | original |

Chiffre de B : moteur du dépôt, garçon 18 ans, 170 cm, 57,8 kg arrondi à 58, père 178, mère 166 → 170,4 cm.
La barre d'adresse est dessinée. Le haut de la page est assombri sous le texte.

Rendu : dossier de travail avec `viral.mp4`, `vert.mp4`, leurs images dans `fr_v/` et `fr_g/` (`%04d.png`), et le contenu de
`public/memes/streamer/`, puis `PYTHONPATH=video/scripts python meme_streamer.py A|B|D`.
