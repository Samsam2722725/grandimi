# Mème du streamer

- `original.mp4` : 576×1024, 30 i/s, 319 images. `fond-vert.mp4` : 363 images (image virale n = fond vert n + 39).
- Règle de l'utilisateur : rien n'est dévoilé avant « Fallait faire ça avant ! ». Vraie barre d'adresse, pas de logo.

Les trois vidéos font 402 images. L'audio du fond vert commence à 1,3 s. Repères : 2,8 s « Fallait », 4,7 s « c'est avant », 7,8 s 2e « c'est avant », 9,46 s « la 75e ».

| Vidéo | Page | Avant 2,8 s | À 2,8 s | Ensuite |
|---|---|---|---|---|
| 1 cartilage | `e` | scan de l'os, « ? » | soudé, 0 cm | 14 ans, ouvert, environ 15 cm ; puis 21 ans, soudé |
| 2 dashboard | `d` | scan du corps | 183 cm | +11 cm, optimise +5 |
| 3 commentaire INVENTÉ | `f` | jauge en calcul | 0 cm à 22 ans | 15 ans : +5,2 puis +10,5 cm ; puis 22 ans |

Chiffres du moteur : vidéo 1, 14 ans 165 cm → 180,1 ; vidéo 3, 15 ans 168 cm → 173,2 / 178,5 (mauvaises habitudes). Parents 180 / 167. Les « 0 cm » ne sortent pas du moteur : croissance terminée.
**Vidéo 2 : chiffres choisis par l'utilisateur, hors du moteur** (17 ans, 172 cm : 172 à 179,3, et 180,3 au plus optimisé). À corriger avant publication.

Rendu : dossier de travail (chemins dans `meme_streamer_images.js`), `npm i three esbuild`, compiler `os2.js` et `corps.js` en `.b.js`,
`node meme_streamer_images.js d|e|f`, puis `python meme_streamer.py d|e|f`.

## Version actuelle (d2, e2, f2, g2)

Les pages `d`, `e`, `f` servent de base à `gen2.py`, qui produit les pages `d2`, `e2`, `f2`, `g2`.
- Zone visible mesurée sur une capture TikTok de l'utilisateur (vidéo 1080×1920) : rien d'important au-dessus de y = 220 (barre de recherche), à moins de 55 px des bords, ni à droite de x = 910 sous y = 940 (icônes).
- Tableau de bord : captures du vrai écran « Ma taille » de l'app (`meme_streamer_vrai_dashboard.js`, `?preview=plan`), jamais redessiné.
- 1 = `e2` (os, puis tableau de bord à 14 ans à 6,35 s), 2 = `d2` (17 ans, 183 cm, hors moteur), 2 bis = `g2` (15 ans, 168 → 177,5 cm, moteur), 3 = `f2` (commentaire inventé, tableau de bord à 15 ans à 5,9 s).
- **Coupe demandée par l'utilisateur** : la phrase « On a commencé à essayer de pousser » du fond vert (0 à 1,46 s) est retirée. La première parole est « Fallait faire ça avant ! », à 1,8 s. Vidéos de 372 images (12,4 s) ; les repères ci-dessus après 2,8 s arrivent 1 s plus tôt.
- Images du calcul accéléré : `node meme_streamer_images.js d2 x calc`, en plus du rendu normal.
