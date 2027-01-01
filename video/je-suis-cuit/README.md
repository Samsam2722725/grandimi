# Vidéo « Je suis cuit » (01/01/2027)

Copie pour Grandimi, en français, d'une vidéo donnée par Samuel (écran de résultat fixe + chanson, 10 s).
Tout est redessiné (silhouettes, emojis animés, icônes). La vidéo d'origine n'est pas versionnée ; seul son son est repris.

- `node rendu.cjs <dossier> "mere=156&toi=175&pere=169&fut=179.4&ph=88.5&pa=94.2"` : 60 images (boucle de 2 s).
- `./monte.sh <original.mp4> <dossier> <sortie.mp4>` : 1080×2242, 10 s.

Chiffres : garçon de 14 ans, 175 cm, 60 kg, parents 156 et 169 → 179,39 cm avec `calculateur.js`.
`ph` / `pa` : part des hommes (moyenne 171, écart 7) et de tous les adultes (femmes 159, écart 6,3), mêmes hypothèses que l'original.
« Chances de faire » : loi normale autour du résultat, écart 3,26 cm (celui de l'original).

## Version « Je suis mort », dashboard Grandimi en blanc (02/01/2027)

Demandée par Samuel : même taille que l'original (1080×1920, la version 1080×2242 donnait l'impression d'un écran agrandi),
mêmes places, mais avec le style du vrai dashboard en blanc. C'est `page-blanc.html`, la page par défaut de `rendu.cjs`
(`PAGE=page.html` pour la version bleue). `carte=clair` donne la case prédite claire au lieu d'orange pleine.

## Version 2 : la toise (02/01/2027)

`page-toise.html`, page par défaut. Samuel a fait retirer les deux graphiques de silhouettes, leurs titres et les
« grandimi.com » répétés, et mettre les onglets en bas. À la place des graphiques : une toise à la vraie échelle
(4 unités = 1 cm) avec la ligne 1m80 à 0,6 cm au-dessus de sa tête. Le nom n'apparaît qu'une fois, dans la barre du navigateur.
`ch` : chances de faire 1m80 (43 % = loi normale, moyenne 179,4, écart 3,26). Croissance terminée = 175 / 179,4.

Version 3 : Samuel a préféré l'en-tête d'avant (logo, icônes, menu) à la barre du lien avec sa bande grise vide.
Il est remis tel quel, et la case de la toise monte jusqu'à lui (5,6 unités = 1 cm).

## Version avec réaction (×1,1, sans « Je suis mort »)

1. `node rendu.cjs <fonds> "gars=0&texte=0"` : 60 fonds sans le gars ni le texte, case agrandie.
2. `<fonds>/etiquette.png` : l'étiquette 1m80 seule (transparente, 1080×1920), posée devant la réaction.
3. `python reaction.py <fond vert.mp4> <fonds> <images> 1.1` : détourage, le haut du cadre tombe sur la ligne 1m80.
4. `./monte-reaction.sh <original.mp4> <fond vert.mp4> <images> <sortie.mp4>` : cris devant, chanson à −8 dB jusqu'à 9,98 s.

Cadrage vérifié contre l'original : même grande case (x 97→981, y 903→1183). Rien ne sort de x 96→981, alors que
TikTok sur iPhone montre 48→1032. Les clips de départ ne sont pas dans le dépôt.

## Version simple : la réaction seule, sans toise ni cadre

Samuel a fait retirer la toise, la ligne 1m80 et la case autour de la réaction.
`node rendu.cjs <fonds> "gars=0&texte=0&toise=0"` puis `LIBRE=1 python reaction.py <fond vert.mp4> <fonds> <images> 1.1`
(pas besoin d'étiquette) : la réaction garde exactement la taille et la place de la version avec toise, seul le décor part.
Samuel a refusé deux versions où elle était agrandie (× 1,24) puis déplacée derrière la case orange.
Ajouter `&emoji=0` pour enlever l'emoji qui crie (demandé ensuite) : le fond ne bouge plus, une seule image suffit, à copier 60 fois.

Dernière version (v6) : fond `"gars=0&texte=0&toise=0&emoji=0&egal=1&fi=80&ph=58&qui=des jeunes hommes français&tp=16.6"`,
puis `MONTE=77 LIBRE=1 python reaction.py …`. `egal=1` : plus de blanc sous l'en-tête, 44 unités entre tous les blocs.
58 % : hommes de 18 à 29 ans en France, moyenne 177,8 cm (enquête ENNS 2006-2007, Santé publique France), écart-type
supposé 7,5 (57 à 59 % selon l'écart-type). 88,5 % était le chiffre pour les hommes du monde entier.

v7 : `egal=2` au lieu de `egal=1`. Samuel a trouvé 44 unités beaucoup trop écarté : 22 partout, et les cases sont un peu
plus hautes (150→180, 62→76, 146→172) pour ne pas laisser de blanc en bas. La réaction ne bouge pas (`MONTE=77`).
