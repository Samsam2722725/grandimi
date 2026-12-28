# « Comment grandir » : deux vidéos muettes, même animation (1080×1920, 30 i/s)

Version française d'une vidéo animée de l'utilisateur. Tout est redessiné ici : aucune image ni aucun son des vidéos d'exemple n'est repris ni versionné.

| Vidéo | Durée | Contenu | Place de Grandimi |
|---|---|---|---|
| 1 (défaut) | 69,6 s | la vidéo d'origine entière, 7 exercices | entre les exercices 4 et 5 (33,8 s) : l'écran, image fixe de 1,4 s |
| 2 (`VIDEO=2`) | 21,3 s | accroche, 4 exercices, pièce et cadrages de l'exemple | entre les exercices 2 et 3 (12,2 s) : la même image fixe |

La pub est toujours cette image fixe (« grandimi.com » en haut, chiffres de l'exemple, « MA TAILLE ACTUELLE ») : pas d'animation, pas de logo, aucune scène de pub inventée au début ou à la fin.

- `decors.js` : décors 3D (mur à toise, parc, mur nu, chambre). Unité : le centimètre.
- `perso.js` : personnage articulé (face, profil, radiographie), oiseau, chat.
- `colonne.js` : disques qui s'aplatissent / se regonflent. `exemple.js` : pièce, plans et textes de la vidéo 2, et l'écran grandimi.com (`pub()`) des deux vidéos.
- `film.js` : les plans (début en temps à 128 BPM), caméras, poses, textes. `PLANS1` = vidéo 1.

Zone visible mesurée sur un iPhone : TikTok coupe 48 px de chaque côté, cache le haut jusqu'à y = 220, la droite (x > 896) sous y = 820 et le bas sous y = 1634. Textes entre x = 115 et 965.

```bash
npm i --prefix /tmp/m three @fontsource/anton @fontsource/inter @fontsource/caveat @fontsource/manrope @fontsource-variable/tiktok-sans
export NODE_PATH=/opt/node-tools/node_modules VIDEO=1                  # ou 2
node rendre.mjs /tmp/m/node_modules /tmp/apercu planche 1.2 65        # images isolées
for i in 0 1 2 3; do node rendre.mjs /tmp/m/node_modules /tmp/im tranche $i 4 & done; wait
ffmpeg -framerate 30 -i /tmp/im/%05d.jpg -an -c:v libx264 -crf 20 -pix_fmt yuv420p sortie.mp4
```
