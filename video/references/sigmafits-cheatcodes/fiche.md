# « 3 cheat codes » (format @sigmafits)

- 1080x1920, 30 i/s ; un mot à la fois, majuscules, centré en y = 968, capitales de 77 px (-5 % par rapport à l’original, demandé), ombre douce.
- Police : Lexend 900 ajustée lettre par lettre aux largeurs mesurées (`moteur/larg.json`) ; lettres accentuées en petite police de secours, comme l'original.
- Coupes franches, aucune transition, aucun bruitage. Plan médian : 1,8 s dans l'original, 1,5 s ici.
- Toise : courbes de taille et de couleur relevées toutes les 0,25 s. Silhouettes : flottement vertical ±18-21 px, cycle 0,9 s. 1re silhouette verte : elle se vide ; les suivantes se remplissent.
- Site : vrais écrans de l’espace membre actuel (`?preview=plan` en local, `moteur/captures-site.js`), plein écran, fixes, barre grandimi.com ajoutée en bas, jamais de zoom. Ne plus utiliser les anciennes captures des épisodes.
- Voix : ElevenLabs « Lucas », pauses ramenées à 0,17 s, sans accélération.
- Passage retiré de la voix et du texte : « il m'a permis de prendre du coup 8cm en l'espace de 1 mois et c'est grâce à ça parce que » (faux témoignage commercial).
- `moteur/` : scripts lancés depuis un dossier temporaire (chemins relatifs `an/`, `oi/`, `fonts/`, `m/`).
