-- ============================================================
--  LES PREMIERS POSTS DE LA COMMUNAUTE, SIGNES « Equipe Grandimi »
--  A COLLER DANS SUPABASE -> SQL Editor -> Run, UNE SEULE FOIS,
--  APRES 013_communaute.sql.
-- ============================================================
--
--  POURQUOI
--  Une communaute vide fait fuir. Ces posts lancent les sujets, et ils
--  sont signes « Equipe Grandimi » : ce ne sont PAS des faux ados. Aucun
--  abonne ne peut prendre ce pseudo (le serveur le change en « Anonyme »).
--
--  AVANT DE LANCER : remplace ADRESSE_DU_COMPTE_FONDATEUR par l e-mail de
--  ton propre compte Grandimi (les posts lui sont rattaches ; s il n existe
--  pas, rien n est insere).

WITH fondateur AS (
    SELECT id FROM users WHERE email = lower('ADRESSE_DU_COMPTE_FONDATEUR') LIMIT 1
)
INSERT INTO communaute_posts (user_id, titre, texte, pseudo, created_at)
SELECT fondateur.id, p.titre, p.texte, 'Équipe Grandimi', now() - p.decalage
FROM fondateur,
(VALUES
    ('Bienvenue dans la communauté 👋',
     'Ici, on pose ses questions sur la croissance, le sommeil, les repas et le sport, et on s’entraide. Lis les règles en haut de la page, et présente-toi : ton âge et ce que tu veux améliorer.',
     interval '3 hours'),
    ('Défi de la semaine : 8 h de sommeil 😴',
     'Cette semaine, objectif 8 h par nuit, 5 nuits sur 7. Écris ici ton heure de coucher et ce qui t’aide (téléphone hors de la chambre, lecture…).',
     interval '2 hours'),
    ('Ton petit-déj protéiné préféré ? 🍳',
     'Œufs, yaourt, fromage blanc, lait… Partage ce que tu manges le matin pour commencer la journée avec des protéines.',
     interval '1 hour')
) AS p(titre, texte, decalage);

-- ---------- Verification ----------
SELECT titre, pseudo, created_at FROM communaute_posts WHERE pseudo = 'Équipe Grandimi' ORDER BY created_at;
