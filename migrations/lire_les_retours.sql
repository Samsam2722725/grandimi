-- ============================================================
--  LIRE CE QUE DISENT LES CLIENTS (rien n'est modifie)
--  A COLLER DANS SUPABASE -> SQL Editor -> Run
-- ============================================================

-- 1. Pourquoi ils partent : le classement des motifs.
SELECT motif, count(*) AS nombre
FROM   retours_clients
WHERE  type = 'resiliation'
GROUP  BY motif
ORDER  BY nombre DESC;

-- 2. Quelle offre fait partir les gens.
SELECT plan_key, motif, count(*) AS nombre
FROM   retours_clients
WHERE  type = 'resiliation'
GROUP  BY plan_key, motif
ORDER  BY nombre DESC;

-- 3. Les avis (etoiles + idees), les plus recents d abord.
SELECT r.created_at, r.note, r.texte, u.email
FROM   retours_clients r
LEFT   JOIN users u ON u.id = r.user_id
WHERE  r.type = 'avis'
ORDER  BY r.created_at DESC
LIMIT  50;

-- 4. Les mots laisses par ceux qui partent (motif « autre » et textes libres).
SELECT r.created_at, r.motif, r.plan_key, r.texte, u.email
FROM   retours_clients r
LEFT   JOIN users u ON u.id = r.user_id
WHERE  r.type = 'resiliation' AND r.texte IS NOT NULL AND r.texte <> ''
ORDER  BY r.created_at DESC
LIMIT  50;
