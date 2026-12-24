# Vidéo « pieds » (modèle : TallUp, la bosse du poignet)

Original : https://www.tiktok.com/@tallup_app/video/7624689078994308366 (31 s). Relevé le 24/12/2026 : 6,4 M de vues, 22 500 commentaires, 70 600 partages. Vidéo non enregistrée ici.

Structure reprise : test sur son propre corps → « envoie à ton pote » → explication → signe de croissance → demande de commentaire → « tu peux encore grandir » → produit dans les dernières secondes.

- L'histoire du poignet est fausse (presque tout le monde a cette bosse) : remplacée par la pointure, les pieds grandissant avant le reste.
- Personnage, squelette, baskets et cabinet : créés ici en code (`public/pieds/bonhomme.js`, `scene.js`), aucun modèle externe.
- Voix : Kokoro `ff_siwis` (`scripts/pieds_voix.py`). « dos » s'écrit « dôs », sinon il est lu comme l'anglais « DOS ».
- Écran : vraie capture `../analyse-adix/n_ma.png`.
- Rendu : `esbuild scene.js --bundle --outfile=scene.b.js`, `node pieds_images.js f_pf` (804 images, environ 20 min), `bash pieds_son.sh`.
