# « Comment grandir » : 7 exercices (72 s, 1080×1920, 30 i/s)

Animation d'origine en français, sur le découpage d'une vidéo TikTok donnée en exemple par l'utilisateur. Personnage, décors, musique et bruitages sont faits ici ; aucune image ni aucun son de la vidéo d'exemple n'est repris (elle porte les filigranes de ses auteurs et n'est pas versionnée).

- `decors.js` : décors 3D (mur à toise, parc, mur nu, chambre). Unité : le centimètre.
- `perso.js` : personnage articulé (face, profil, radiographie), oiseau, chat.
- `colonne.js` : disques qui s'aplatissent / se regonflent. `ecran.js` : écran grandimi.com.
- `film.js` : les plans (début en temps à 128 BPM), caméras, poses, textes. `son.py` : musique et bruitages calés sur les mêmes temps.

Textes entre x = 115 et 965 et sous y = 220 (barre de recherche TikTok).

```bash
npm i --prefix /tmp/m three @fontsource/anton @fontsource/inter @fontsource/caveat
export NODE_PATH=/opt/node-tools/node_modules
node rendre.mjs /tmp/m/node_modules /tmp/apercu planche 1.2 65        # images isolées
for i in 0 1 2 3; do node rendre.mjs /tmp/m/node_modules /tmp/im tranche $i 4 & done; wait
python son.py /tmp/son.wav                                             # numpy, scipy, soundfile
ffmpeg -framerate 30 -i /tmp/im/%05d.jpg -i /tmp/son.wav -af "volume=-1.6dB,aresample=192000,alimiter=limit=0.6:attack=3:release=60:level=false,aresample=48000" -c:v libx264 -crf 21.5 -pix_fmt yuv420p -c:a aac -b:a 320k -shortest sortie.mp4
```
