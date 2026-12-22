# « 3 cheat codes » (format @sigmafits)

- 1080x1920, 30 i/s ; un mot à la fois, majuscules, centré en y = 968, capitales de 77 px (-5 % par rapport à l’original, demandé), ombre douce.
- Police : Lexend 900 ajustée lettre par lettre aux largeurs mesurées (`moteur/larg.json`) ; lettres accentuées en petite police de secours, comme l'original.
- Coupes franches, aucune transition, aucun bruitage. Plan médian : 1,8 s dans l'original, 1,5 s ici.
- Toise : courbes de taille et de couleur relevées toutes les 0,25 s. Silhouettes : flottement vertical ±18-21 px, cycle 0,9 s. 1re silhouette verte : elle se vide ; les suivantes se remplissent.
- Site : vrais écrans de l’espace membre actuel (`?preview=plan` en local, `moteur/captures-site.js`), plein écran, fixes, barre grandimi.com ajoutée en bas, jamais de zoom. Ne plus utiliser les anciennes captures des épisodes.
- Voix : ElevenLabs « Lucas », pauses ramenées à 0,17 s, sans accélération.
- Passage retiré de la voix et du texte : « il m'a permis de prendre du coup 8cm en l'espace de 1 mois et c'est grâce à ça parce que » (faux témoignage commercial).
- `moteur/` : scripts lancés depuis un dossier temporaire (chemins relatifs `an/`, `oi/`, `fonts/`, `m/`).
- Variété (vérifiée sur l'original) : la toise n'y passe qu'une fois, puis chaque moment a sa propre image (sang, buste anatomique, cerveau aux rayons X, squelette). Ne jamais réutiliser deux fois la même animation.
- Scènes 3D : `moteur/3d/` (three.js 0.180 + `models/anatomy-male.glb` du paquet npm `open-anatomy-3d` 0.1.0, à poser à côté de `scene.html`). `node serve.js`, puis les lignes de `jobs.txt` (4 en parallèle), puis `render.py`. Entrejambe du modèle lissé sous le short : garder cette correction.
- Plus aucune photo : les 23 plans hors silhouettes, toise et site sont en 3D (`moteur/3d/scene.html` et `scenes2.js`, correspondance dans `plans3d.py`). Dépendances en plus : `three-bvh-csg` 0.0.17 et `three-mesh-bvh` 0.9.
- Hook recalé sur l'original : grille de 66 px, couleurs +9 %, halo flou du chiffre, haut de toise relevé.
