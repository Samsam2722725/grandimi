# Mème du streamer

- `original.mp4` : 576×1024, 30 i/s, 319 images. Texte 1 images 1-248, texte 2 images 249-319.
- `fond-vert.mp4` : 363 images. Image virale n = image fond vert n + 39. Échelle 0,5625, position (-102, 516).

| Version | Idée | Calage sur l'audio |
|---|---|---|
| A2 | os en 3D : cartilage ouvert à 14 ans, soudé à 21 | « avant » : retour de 21 à 14 ans ; « la 75e » : 21 ans, soudé |
| B2 | dashboard animé, inspiré de l'écran « Ma taille » | « essayer de pousser » : la courbe monte ; « Fallait » : 172,8 cm ; « première mi-temps » : 16 ans ; « c'est avant » : optimise +5,3 cm ; « la 75e » : 21 ans |
| C | commentaire INVENTÉ (à remplacer avant publication), saisie puis résultat | une ligne remplie par réplique |

Chiffres du moteur du dépôt. B2 : garçon 16 ans, 172 cm, père 180, mère 167, 6 h de sommeil, 10 min de sport, alimentation « poor » → 172,8 / 178,1.
C : garçon 15 ans, 168 cm, père 180, mère 167, réglages par défaut → 177,5 / 178,5. Marge ± 7 cm.

Rendu : dossier de travail (chemins en tête de `meme_streamer_images.js`), `npm i three esbuild`, `esbuild os.js --bundle --outfile=os.b.js`,
`node meme_streamer_images.js a|b|c`, puis `python meme_streamer.py a|b|c`. A2 et C : +6 dB à la fin.

## B3 (`d`) : calcul puis dashboard, 402 images

L'audio du fond vert commence à 1,3 s. 0-2,8 s : corps scanné en nuage de points ; 2,8 s (« Fallait ») : 183 cm ; 7,8 s : +5 cm ; 9,65 s : 21 ans.
**Chiffres d'exemple choisis par l'utilisateur, hors du moteur** : 17 ans, 172 → 183 cm, +5. Pour 17 ans et 172 cm, les 48 profils
essayés donnent 172 à 179,3 cm, et 175,2 à 180,3 cm optimisé. À corriger avant toute publication. Mention « Exemple de profil » à l'écran.
Compiler aussi `corps.js` en `corps.b.js`.
