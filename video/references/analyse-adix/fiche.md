# Vidéo « analyse » (@adixovic, app Umax)

Original : 576×1024, 30 i/s, 14,8 s utiles (puis l'écran de fin TikTok). Aucune parole, tout passe par le texte. 155 200 likes selon la recherche du 23/12/2026.

| Temps | Original | Grandimi (textes validés par l'utilisateur) |
|---|---|---|
| 0 | Are you attractive? / lets find out… | Tu vas faire quelle taille ? / on va voir… |
| 2,17 s | 1. Take a selfie | 1. Mets ton âge et ta taille |
| 3,73 s | 2. Side profile | 2. La taille de tes parents |
| 5,57 s | 3. Open Umax + logo | 3. Va sur grandimi.com + barre d'adresse |
| 7,0 s | Scanning… / You are… (barre verte) | Analyse… / Tu vas faire… (corps entier) |
| 9,37 s | même scan, autre angle | même scan, corps tourné |
| 10,57 s | Results | Résultats : vrai écran « Ma taille » |
| 12,8 s | facial features | Ta croissance : vraie liste des points à corriger |

- Personnage : Microsoft Rocketbox, `Male_Adult_10` (licence MIT). Fichier `Export/Male_Adult_10_facial.fbx` et textures `m024_*.tga` converties en PNG 2048, dans `av/10/` (`f.fbx`), non enregistrés ici car trop lourds.
- Profil : 15 ans, 168 cm, 177,5 cm prédits (moteur). « Optimise +4 cm » est le texte de l'utilisateur, le moteur donne environ +1 cm.
- Le scan est un effet : le site calcule avec des chiffres.
- Rendu : `esbuild perso.js --bundle --outfile=perso.b.js`, `node analyse_adix_images.js f_ad`, `bash analyse_adix_son.sh`.
