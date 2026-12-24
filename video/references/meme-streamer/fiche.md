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
- **Réaction dès la première image** (demande de l'utilisateur) : plus de calcul avant, la vidéo commence sur « Fallait faire ça avant ! » (fond vert à partir de 1,465 s). 319 images, 10,6 s. Les repères ci-dessus arrivent 2,8 s plus tôt.
- Tableau de bord centré, barre d'onglets visible, et la carte « Atteins ta taille max » remplacée par « Optimise +4 cm » seul (texte de l'utilisateur ; le moteur donne environ +1 cm à 14 et 15 ans).
- Détourage refait avec des réglages propres à chaque vidéo (`CLE`).
- Images : `node meme_streamer_images.js d2 fin`, puis `python meme_streamer.py d2`.

## Fin « zoom sur le nom du site » (24/12)

Remplace « Lis la description si tu veux atteindre ta taille maximal » de l'original : le site se montre dans la vidéo, jamais en description.
- `fin.js` se charge en dernier dans une page. La caméra plonge à 7,03 s (silence avant « Pas la 75e ») sur l'élément `#site`, déjà visible depuis la première image ; un trait orange l'entoure, « T'as moins de 21 ans ? » puis « Vérifie si c'est mort » sur « quand tu savais » (9,12 s). Réglages dans `window.CTA`. Les éléments de classe `est` s'effacent pendant la plongée.
- Pages : `h` (schéma de l'hypophyse redessiné, « © grandimi.com » à la place du crédit Britannica), `g2z` (15 ans, moteur), `e2z` (cartilage). Rendus : `rendu/meme-*-zoom-site.mp4`, 319 images, -14,6 LUFS.
- Rendu : dossier de travail `w/` avec les fichiers de `public/memes/streamer/`, `sfx/`, `vert.mp4` (= `fond-vert.mp4`), ses images dans `fr_g/%04d.png`, `meme_streamer_base.py`, `meme_cta.py` ; `npm i three esbuild`, compiler `os2.js` et `corps.js` en `.b.js`. À côté de `w/` : `node meme_cta_images.js h`, puis dans `w/` : `python meme_cta.py h`.

## Hypophyse, version 2 (24/12/2026)

- Départ : image 37 du fond vert (1,233 s), juste avant que le bras se lève. Son coupé pendant 0,045 s pour ne pas entendre la fin de « pousser ». Durée 10,87 s.
- Détourage : `scripts/meme_detour.py` (`propre(i)`, i compté à partir de 0). Il retire le fauteuil, la lampe et les reflets roses, refait le casque, arrondit les coupes de la webcam et suit l'épaule avec `epaule.json` (dossier gris derrière elle). Quelques images floues sont réglées à la main (72, 162, 171, 204, 210).
- Montage : `scripts/meme_h2.py`, page `public/memes/streamer/h2.html` (repères `t0`, `t2`, `t3` passés à `fin.js`).
- Les scripts se lancent dans un même dossier de travail avec `vert.mp4`, les images `fr_g/`, `sfx/`, `tts2.ttf` et `epaule.json`.
- Contrôle : regarder toutes les images distinctes (272) sur fond clair avant de rendre ; les erreurs se cachent sur les images où la main va vite.

## Hypophyse sans texte, image d'origine (24/12/2026)

- Demande de l'utilisateur : même image et même placement que la vidéo virale, aucun texte incrusté (posé dans TikTok).
- Fond : `fond_origine.png`, image propre fournie par l'utilisateur, calée sur `original.mp4` par `scripts/meme_caler_fond.py` (écart médian 0,3 px). Crédit Britannica laissé en place.
- Personne : échelle 1,0525, décalage x -190, y 966,3 en 1080×1920, mesurés sur l'original.
- **Dernière version (v7)** : page `h9` → `rendu/meme-hypophyse-v7.mp4`. La v5 avec deux changements demandés : « grandimi » deux fois plus petit, dans le coin en bas à droite, et passage vers le site deux fois plus rapide (0,72 s au lieu de 1,44 s).
- Version v6 : page `h7` (image d'origine) → `rendu/meme-hypophyse-v6.mp4` ; page `h8` (notre schéma redessiné, `fond_dessin.png`, aucun crédit nécessaire) → `rendu/meme-hypophyse-v6-schema-maison.mp4`. « grandimi » minuscule dans le coin en bas à droite, rien en haut à gauche, crédit Britannica en gris clair à sa place d'origine (page h7 seulement), transition vers le site en 0,85 s au lieu de 1,45 s.
- Version v5 : `node meme_cta_images.js h6`, puis `python meme_h3.py h6` → `rendu/meme-hypophyse-v5.mp4`. Comme la v4, avec « grandimi » seul, petit et discret dans l'image ; le « .com » ne s'écrit que dans la barre d'adresse du tableau de bord (8,5 à 8,7 s). Aucun texte de fin, à la demande de l'utilisateur.
- Version v4 : `node meme_cta_images.js h5`, puis `python meme_h3.py h5` → `rendu/meme-hypophyse-v4.mp4`. Même début ; « grandimi.com » est dans la police des légendes du schéma, la caméra plonge dessus à 7,26 s, puis à 8,1 s le nom se range dans la barre d'adresse du tableau de bord fourni par l'utilisateur (`tableau-de-bord-modele.jpg`, 555 × 480, refait en vectoriel dans `dash.js`). Textes de fin en TikTok Sans dans la bande noire du haut, le second sur pastille orange.
- Version v3 : `node meme_cta_images.js h4`, puis `python meme_h3.py h4` → `rendu/meme-hypophyse-v3.mp4`. « grandimi.com » est posé dans l'image dès le début, en bas à droite, à la place du crédit Britannica (déplacé en petit en haut à gauche, image à eux : ne pas le supprimer, pas de « © » devant grandimi.com), et la caméra plonge dessus à 7,26 s ; textes de fin inclus, accroche laissée à l'utilisateur.
- Refusée par l'utilisateur (« nul le zoom ») : le nom qui surgit pendant un zoom sur le cerveau. `node meme_cta_images.js h3`, puis `python meme_h3.py site` → `rendu/meme-hypophyse-zoom-final.mp4`. Zoom sur grandimi.com à 7,26 s (page `h3.html`), entouré en orange à partir de 8 s ; place libre pour les textes au-dessus et en dessous.
- `python meme_h3.py nu` donne la même vidéo sans le zoom final.
- Image n de l'original = image n + 2 ici. Le second texte de l'original arrive donc à 8,3 s.

## Réaction 2, « tu touches à ma sensibilité » (24/12/2026)

- Fond vert : `fond-vert-sensibilite.mp4` (720×1280, 392 images ; à copier en `vert2.mp4` dans le dossier de travail). Page `h10`, montage `scripts/meme_h10.py` → `rendu/meme-sensibilite-v1.mp4` (295 images, 9,83 s).
- Départ à l'image 97, sur le grand « Non » : avant, les cheveux sont coupés à plat par le bord du clip. Zoom à 5,5 s, site complet vers 6,2 s.
- La main sort du cadre du clip à droite : elle s'efface en douceur sur les 108 derniers pixels.
- Même fond et même accroche que le mème du streamer, accroche posée par l'utilisateur dans TikTok.
- **Dernière version (v2)** : page `h11`, `scripts/meme_h11.py` → `rendu/meme-sensibilite-v2.mp4`. À la demande de l'utilisateur : simple fondu de 0,5 s vers le site (5,5 à 6 s), site immobile, aucun bruitage.
