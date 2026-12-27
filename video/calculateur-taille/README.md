# Vidéos « calculateur de taille » (27/12/2026)

Écran fixe de `/calculer-sa-taille-adulte/` + petit carré qui bouge, 9,93 s, 1080×1920, 30 i/s.

- `fond-*.cjs` : capture de l'écran (servir `frontend/public` sur le port 8098).
- `petit-gars-7cm.html` : scènes 3D du petit gars de 7 cm (`npm i three`, servir ce dossier sur 8097,
  renommer en `index.html`), rendues par `rendre-3d.cjs <dossier> seq <début> <fin>`.
- Carré : 520×492 en (497, 604) pour « 1m79 » ; 455×455 en (578, 609) pour « 7 cm ».
- Coupes de « 7 cm » (s) : 1,75 / 3,56 / 5,06 / 6,5 / 7,62 / 9,06. Couper le son à 9,93 s (jingle TikTok ensuite).
