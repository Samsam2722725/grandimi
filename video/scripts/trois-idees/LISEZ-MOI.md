Trois façons de montrer le site dans le format du mème, à la demande de l'utilisateur (26/12/2026).

1. `leg.html` + `meme_leg.py nu` : légende « il te reste combien de cm ? grandimi.com » dans le schéma, à partir de 1,8 s.
2. `age.html` + `meme_age.py` : l'âge remonte de 21 à 15 ans, « il te reste » passe de 0 à 10 cm (moteur : 15 ans, 168 → 177,5 cm).
3. `rep.html` : réponse à un commentaire (exemple inventé), vrais écrans du questionnaire (`ob3.js`) puis tableau de bord à 16 ans (`r16.js`, moteur : 170 → 175,5 cm). Le vrai test a bien plus de questions.

Images : `node im.js page dossier largeur hauteur temps`. Rendus et réactions de tiers non versionnés (dépôt public).

Retours de l'utilisateur : 1 abandonnée ; 2 et 3 refaites.
- 2, version actuelle : `site.html` + `meme_site.py`. 21 → 17 ans (moteur : 172 → 179,3 cm), « Optimise ta taille », puis les vrais onglets grandir et routine (`on.js`, `on2.js`). Personne posée au-dessus de la barre d'onglets. L'écran « taille » est redessiné dans le style de l'app.
- 3, version actuelle : `rep2.html`, 6 s au lieu de 10,5 s.

Version suivante, demandée par l'utilisateur (« Optimise de 3 cm », un seul écran, même tableau de bord partout) :
- `site2.html` + `meme_rage.py` : le gars qui rage ;
- `site2.html?v` + `meme_virale.py nu` : la vidéo virale d'origine, le schéma glisse vers le tableau de bord à 4,85 s, dans un silence, la personne ne bouge pas ;
- `rep4.html` : réponse au commentaire, vrai écran « taille de rêve » (`rv.js`), puis analyse en 3D (`adn.html`, ADN qui devient un corps, illustration qui n'existe pas dans l'app), puis `site16.html`.
« 3 cm » est un texte choisi par l'utilisateur, pas un résultat du moteur (environ 1 cm à 17 ans).

## Version corrigée (détourage refait, sans lumière, vitesse ×1,1)
- `detourage_bas_du_corps.py` : retire le fauteuil rouge et prolonge le maillot jusqu'en bas, image par image.
- `meme_virale3.py` : vidéo virale, taille et position mesurées sur l'original.
- `meme_rage3.py` : réaction sur fond vert, avec `site4.html` en fond.
- `rep6.html`, `adn2.html`, `site18.html` : réponse au commentaire, tableau de bord centré, 5 secondes à l'écran.

## Deux réactions bout à bout (V4)
- `deux_gars.py` : deux fonds verts à la suite (vitesse 1,1), taille et place mesurées sur la vidéo d'origine, puis le site glisse derrière la rage.
- `dash5.html` : nouveau tableau de bord avec corps en 3D qui grandit (rendu par `imq.js`, 1080 × 1132, 194 images).

## Deux réactions, montage du 24 décembre (V5)
- `restaure_modele.py`, `restaure_images.py` : nettoyage des fonds verts compressés (poids realesr-general-x4v3, à télécharger).
- `h14.html` + `dash14.js` : plongée sur « grandimi », cercle noir, tableau de bord avec les deux courbes.
- `deux_gars2.py` : assemblage, vitesse 1,1, onglets devant la personne.

## Deux réactions calées sur la référence (V6)
- `mesure_calage.py` : retrouve image par image le moment, l'échelle et la place des deux clips dans la vidéo de référence.
- `restaure_ref.py`, `restaure_fondref.py`, `cle_ref.py` : début et main droite absents du fond vert, pris dans la référence.
- `h15.html` + `dash15.js`, `deux_gars3.py` : page et assemblage, 14,6 s, changement de réaction à 10,07 s.

## Deuxième vidéo de la série : choc (V7)
- `h16.html` + `dash16.js`, `choc.py` : mains sur la tête, zoom à 3 s, « Optimise de 3 cm », 10,1 s. Vise les moins de 21 ans.

- V8 (`h17.html`, `dash17.js`, `choc2.py`) : même montage, chiffres 171 / 180 / 185 cm et « Grandimi avant 21 ans : +5 cm ».

- V9 (`h18.html`, `dash18.js`, `choc3.py`) : 7,5 s, zoom à 2,2 s, « Optimise de 5 cm », sans titre sur le graphique.

- V10 (`h19.html`, `choc4.py`, avec `dash18.js`) : 8 s de réaction, transition, 6 s de tableau de bord, 14,7 s.

## Troisième vidéo de la série : il pleure (V11)
- `h20.html` + `sil.js` (silhouette tirée par `sil.py`), `pleure.py` : zoom sur le lien au moment du cri, fin en schéma sans tableau de bord, 13,3 s.

- V14 (`h23.html`, `pleure4.py`) : le nom du site atterrit dans la phrase de la bulle, mots simples, sans barre ni orange.

- V15 (`h24.html`, `pleure5.py`) : 15,3 s, texte qui arrive plus lentement et reste 5 s complet.

## Quatrième vidéo : le streamer refait en personnage 3D (V16)
- `cap-visage.py` (mediapipe 0.10.21, Python 3.12) relève tête, bouche, yeux, sourcils ; `prep-pose.py` en fait `pose.js` ; `perso-3d.html` (npm i three, port 8097) rejoue les gestes ; `rendre-perso.cjs` sort les images ; `perso.py` monte sur `h25.html`. 14,3 s, contenu de x = 110 à 970 environ.

## Cinquième vidéo : le vrai streamer et le tableau de bord de la vidéo à 8 K (V17)
- `streamer-nettete.py` (agrandit et nettoie chaque image), `h26.html` + `dash.js` (page), `streamer.py` (montage). Zoom à 6 s, tableau de bord de 6,5 à 12,9 s, contenu réduit à 90 %.

## Sixième vidéo : fin façon « PSL » (V18)
- `h30.html` (zoom sur la silhouette du schéma, qui devient la photo ronde, puis deux cartes Taille / Potentiel), `rendu_psl.js` (images en 1440×2560), `psl.py` (efface les restes de fond vert de la vidéo de Samuel et ajoute la fin à 17,8 s).
- Version 2 (V19) : `h31.html` + `psl2.py`. Le zoom va sur le visage de la personne qui réagit (départ à 16,7 s), cartes « Actuelle » / « Final », bouton « Optimise ta taille de 5 cm » qui fait monter le potentiel de 175 à 180, onglets du site ; volume de la vidéo laissé tel quel.

## Septième vidéo : la vidéo à 8 K refaite en ×1,1 avec un nouveau fond (V20)
- La vidéo à 8 552 vues est la v7 (page `h9`, branche `claude/zealous-feynman-xraddo`), pas la v8.
- `h32.html` = `h9` avec le nouveau fond ; `streamer2-nettete.py` (images ×2) ; `streamer2.py` (montage : contour calculé en ×2, trous rebouchés, chaise rouge retirée). Plongée à 6,6 s, tableau de bord à 6,98 s, fin à 9,87 s.
- Étape 2 (V21) : `h33.html` + `streamer3.py`. Copyright en haut, « grandimi » en bas, image qui s’assombrit pendant la plongée, tableau de bord sans courbe (deux silhouettes 171 / 176 cm), contenu de x = 110 à 970, onglets Prédiction, Optimisation, Chat, Compte.
- Étape 3 (V22) : `h34.html` + `streamer4.py`. Tableau de bord blanc à texte noir, plus grand (x = 70 à 1010) : taille actuelle 171, potentiel 180, « Optimise ta taille » avec Exercices, Sommeil, Repas.
- Étape 4 (V23) : `h35.html` + `streamer5.py`. Tableau de bord blanc simple et fixe : taille actuelle 171, potentiel 175, « Optimise de +4 cm », onglets.
- Étape 5 (V24) : `h36.html` + `streamer6.py`. Même tableau de bord, textes plus petits (« Optimise de +4 cm » en 60 px au lieu de 100).
- V25 : `choc5.py` sur les images de `h36.html`. Réaction mains sur la tête (images 86 à 170 du fond vert, en aller-retour), même schéma, transition et tableau de bord que V24, 9,9 s.
- V26 : `h37.html` + `choc6.py`. Même vidéo que V25, tableau de bord en cercle à 7 parts façon GoTall, en orange sur blanc : taille actuelle 171, potentiel 175 (+4 cm), bouton « Optimise ta taille », onglets.
- V27 : `h38.html` + `choc7.py`. Sans zoom : la vidéo continue et la fenêtre de l’app se pose dessus à 6,5 s (630×864 en 225, 224). Tableau de bord noir recopié sur GoTall, en orange. `logo512.png` = `frontend/public/icon-512.png`.
- V28 : `h39.html` + `choc8.py`. Même fenêtre que V27, avec une barre d’adresse de navigateur à la place du nom et du logo, sans la taille actuelle, cercle plus grand (700×818 en 190, 240).
- V29 : `h40.html` + `choc9.py`. La page du site remplit le cadre du schéma (y = 338 à 1495) et monte derrière la personne en 0,42 s à 6,5 s ; plus rien ne dépasse sur les bandes noires.
- V30 : `h41.html` + `choc10.py`. Fenêtre blanche posée dans le cadre du schéma (612×716 en 234, 373), même disposition que GoTall, bouton « Optimiser ma taille ».
- V31 : `h42.html` + `pleure6.py`. Autre version de V15 pour un autre compte : schéma en couleur, ni zoom ni page blanche, bulle posée sur le schéma à 7 s, 1m71 → 1m75, 13 s.
- V32 : `h43.html` + `pleure7.py`. Comme V31, avec une seule graisse (600) et une seule taille (64 px) pour les phrases, apparitions en fondu, bulle sans rebond.

## Meme « je me moque de mon pote » (V33)
- `meme_rire.py` + `meme_rire.html` (à nommer `texte.html`) : 4,7 s, cadre 1080×1200 en y = 330, texte blanc puis rouge en TikTok Sans (`@fontsource/tiktok-sans`).
- V35 : `h44.html` + `streamer7.py`. Streamer (réaction et son de V24), fin avec la fenêtre blanche de V30 : 172 cm, « Tu aurais pu faire +5 cm ».
- V36 : `h45.html` + `streamer8.py`. Comme V35, mais la fenêtre monte derrière lui sans transparence (0,6 s), le cercle se remplit, le chiffre monte de 160 à 172, puis « +5 cm » arrive à 7,65 s.
- V37 : `h46.html` + `dash3.js` + `streamer9.py`. La vidéo postée (8 650 vues) à l’identique : même fond, même son, même tableau de bord noir. Changé : transition en un seul mouvement, cases animées une par une, courbe moins haute et onglets à droite de lui (rien de caché), sans halo.
- V38 : `h47.html` + `streamer10.py`. V37 avec le schéma en couleur (fond6.png) ; rien d’autre ne change.
- V39 : `h48.html` + `dash4.js` + `streamer11.py`. V38 avec le tableau de bord d’origine en entier (mêmes proportions, au-dessus de sa tête), fixe, sans animation. Son : chaîne audio de `meme_virale3.py` (ligne 45) sans `atempo` et sans le pop de 9,35 s.
- V40 : `h49.html` + `dash4.js` + `streamer12.py`. V39 avec le tableau de bord à la taille de la vidéo postée (Samuel ne veut pas qu’il soit réduit).
- V41 : `h50.html` + `dash4.js` + `streamer13.py`. V40 avec le tableau de bord à la place exacte de la vidéo postée (86 px plus bas que V40).
- V42 : `h51.html` + `dash5.js` + `streamer14.py`. V41 avec le tableau de bord étiré vers le bas pour remplir le même cadre que le schéma (1080×1157, de y = 338 à 1495).
- V43 : `sans_reaction.sh`. V42 sans le streamer ni sa voix, pour que Samuel ajoute lui-même la réaction ; restent les deux bruitages de la transition.

## Commentaire avec photo, puis fiches de note (V44)
- `moi-aussi/` : copie plan par plan d’une pub TikTok de l’app PSL (carré 1080×1080, 10,27 s). `photo.py` prépare la photo (`python photo.py fichier.jpg` pour en mettre une autre), `hnp.html` contient tous les plans, `rendu.sh` fabrique la vidéo. Photo et vidéo de référence non versionnées.
- V45 : même vidéo recopiée en détail (18 changements d’image identiques, flash blanc, place et hauteur des fiches, lueurs, pseudo gothique, en-tête avec deux icônes de navigateur). `avatar.jpg` (petit rond de la réponse) non versionné.
- V46 : « Actuelle » et « Final » remplacés par les mots de l’original, « Low-Tier Normie » et « Chad ». Rendu en 7 s (une image par plan fixe).
- V47 : commentaire « Moi après », réponse « fais moi aussi stp » ; fiches 3 à 6 = Croissance finie, Taille de rêve (mots et formules du site), Génétique, Habitudes.
