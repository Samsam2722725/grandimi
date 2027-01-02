# Vidéos « calculateur de taille » (27/12/2026)

Écran fixe de `/calculer-sa-taille-adulte/` + petit carré qui bouge, 9,93 s, 1080×1920, 30 i/s.

- `fond-*.cjs` : capture de l'écran (servir `frontend/public` sur le port 8098).
- `petit-gars-7cm.html` : scènes 3D du petit gars de 7 cm (`npm i three`, servir ce dossier sur 8097,
  renommer en `index.html`), rendues par `rendre-3d.cjs <dossier> seq <début> <fin>`.
- Carré : 520×492 en (497, 604) pour « 1m79 » ; 455×455 en (578, 609) pour « 7 cm ».
- Coupes de « 7 cm » (s) : 1,75 / 3,56 / 5,06 / 6,5 / 7,62 / 9,06. Couper le son à 9,93 s (jingle TikTok ensuite).
- « 168 cm » (tout fait maison) : `rage-bureau.html` + `son-rage.py` + `fond-168cm.cjs`, montés par
  `monte-168cm.sh 526 568 <sortie>`.
- Marge : l'iPhone de Samuel coupe environ 48 px de chaque côté d'une vidéo 1080×1920 sur TikTok.
  Garder tout le texte entre x = 54 et x = 1026.
- **Zoom (retour du 28/12)** : la marge x = 54 est encore « trop zoomée ». Cadre à utiliser : contenu de
  x = 110 à 970 (réglage déjà dans `fond-168cm.cjs`), carré 412×390 en (528, 548).
- « 166 cm » (vraie réaction, demande du 30/12) : `fond-166cm.cjs` puis
  `streamer-carre.py fond-vert.mp4 fond.png sortie.mp4`. Fond vert : `video/references/meme-streamer/fond-vert.mp4`,
  branche `claude/zen-newton-via4n5`. Voix d'origine, volume +4 dB, rien d'ajouté. Il faut numpy, scipy, pillow.
- « 166 cm » v2 (30/12) : lien dans une barre de navigateur en haut, barre verte « Résultat », décor de chambre
  (`piece.html` + `piece.cjs`) flouté derrière la personne. Carré mesuré sur la virale : 55 % de la largeur du
  formulaire, soit 442×416 en (490, 621). La barre du lien commence à y = 224, sous la recherche TikTok.
- « 166 cm » v3 (30/12), cadrage calé sur la virale vue à l'écran : la partie visible sur l'iPhone (x = 48 à 1032)
  reprend la largeur entière de l'original. Carré 489×461 en (485, 651), soit 49,7 % de l'écran ; marge visible 26 px,
  comme l'original. Remplace les réglages v1 et v2 ci-dessus. Seul écart : environ 140 px plus bas, à cause du lien.
- « 166 cm » image seule (02/01/2027) : `fond-166cm-haut.cjs`, sans réaction (Samuel la pose lui-même). Le lien reste à
  y = 224 ; les vides sont réduits et le reste remonte de 9 à 100 px. La réaction 489×461 tient en (485, 596).
