# Vidéo « 173 cm » (30/12/2026)

Copie en français, pour Grandimi, d'une vidéo donnée par Samuel (calculatrice en ligne, réaction dans un carré).

- `node page.cjs <dossier>` : écran 1080×2242 sans cercle, puis avec le cercle rouge dans ses deux positions.
- `python monte.py <original.mp4> <dossier> <sortie.mp4>` : pose la réaction et le son de l'original à la même place,
  et reprend image par image les moments où le cercle apparaît. Il faut numpy et pillow.
- La vidéo d'origine n'est pas versionnée (vidéo d'un tiers).
- Chiffres vérifiés avec le calculateur de la branche : 15 ans, 164 cm, 50 kg, 159 et 178 cm → 173 cm.

**Format 1080×2242 (écran de téléphone), pas 1080×1920.** Mesuré sur une capture de Samuel : une vidéo à ce format
remplit la largeur de son iPhone dans TikTok sans rien rogner sur les côtés ; environ 3 % sont rognés en haut.
Une vidéo 1080×1920 perd environ 48 px de chaque côté.

Version « 169 cm » (même placement, autres chiffres, pour moins ressembler à l'original) :
`node page.cjs <dossier> "age=14&taille=158&poids=47&mere=154&pere=168&res=169"`. Résultat vérifié avec le calculateur.

Version « 167 cm » (streamer « Fallait faire ça avant ! », voir `monte-167.py`) : 18 ans, 167 cm aujourd'hui → 167 cm,
vérifié avec le calculateur. Un 2e cercle entoure la taille d'aujourd'hui sur « il n'y avait plus rien à jouer » (8,0 s).
Le début de la source (Dortmund) est coupé. Dernier argument de `monte-167.py` : gain du son en dB (9.5 → −14 LUFS).
