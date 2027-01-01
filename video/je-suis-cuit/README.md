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
