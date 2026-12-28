# « Comment grandir » : deux vidéos muettes, même animation (1080×1920, 30 i/s)

Version française d'une vidéo animée de l'utilisateur. Tout est redessiné ici : aucune image ni aucun son des vidéos d'exemple n'est repris ni versionné.

| Vidéo | Durée | Contenu | Place de Grandimi |
|---|---|---|---|
| 1 (défaut) | 76 s | la vidéo d'origine entière, 7 exercices | à 7 s (« Il fera combien ? », 160 → 180 cm), puis question « Et toi ? » vers 69 s |
| 2 (`VIDEO=2`) | 23 s | accroche, 4 exercices | entre les exercices 2 et 3 (« Ma taille en ce moment ! ») |

- `decors.js` : décors 3D (mur à toise, parc, mur nu, chambre). Unité : le centimètre.
- `perso.js` : personnage articulé (face, profil, radiographie), oiseau, chat.
- `colonne.js` : disques qui s'aplatissent / se regonflent. `ecran.js` : écran grandimi.com.
- `film.js` : les plans (début en temps à 128 BPM), caméras, poses, textes. `PLANS1` = vidéo 1, `PLANS2` = vidéo 2. `son.py` : musique de la première version, plus utilisée (vidéos muettes).

Zone visible mesurée sur un iPhone : TikTok coupe 48 px de chaque côté, cache le haut jusqu'à y = 220, la droite (x > 896) sous y = 820 et le bas sous y = 1634. Textes entre x = 115 et 965.

```bash
npm i --prefix /tmp/m three @fontsource/anton @fontsource/inter @fontsource/caveat
export NODE_PATH=/opt/node-tools/node_modules VIDEO=1                  # ou 2
node rendre.mjs /tmp/m/node_modules /tmp/apercu planche 1.2 65        # images isolées
for i in 0 1 2 3; do node rendre.mjs /tmp/m/node_modules /tmp/im tranche $i 4 & done; wait
ffmpeg -framerate 30 -i /tmp/im/%05d.jpg -an -c:v libx264 -crf 20 -pix_fmt yuv420p sortie.mp4
```
