-- ============================================================
--  LA COMMUNAUTE : POSTS, REPONSES, J'AIME, SIGNALEMENTS
--  A COLLER DANS SUPABASE -> SQL Editor -> Run
-- ============================================================
--
--  POURQUOI
--  Les ados se posent les memes questions (« je dors 6 h, ca change
--  quoi ? »). Un forum entre abonnes les retient, mais ce sont des
--  MINEURS : tout est pense pour limiter ce qui peut arriver.
--
--  CE QU ON ECRIT
--  Un titre, un texte, un pseudo choisi (ou « Anonyme »), et la taille
--  facultative. JAMAIS le nom, l e-mail, une photo, un lien : le serveur
--  les refuse avant d ecrire (voir internal/api/communaute_filtre.go).
--  Pas de messages prives, pas de 👎.
--
--  MODERATION
--  - Un post ou une reponse signale par 3 personnes differentes est
--    masque automatiquement, en attendant que le fondateur regarde.
--  - Le fondateur peut masquer, rendre visible, ou BLOQUER un auteur
--    (ses posts et reponses sont alors masques, et il ne peut plus ecrire).
--
--  RGPD : ON DELETE CASCADE. Si un client supprime son compte, ses posts,
--  reponses, j aime et signalements partent avec lui.
--
--  Sans risque : IF NOT EXISTS, aucune donnee existante touchee.

CREATE TABLE IF NOT EXISTS communaute_posts (
    id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     uuid        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    titre       text        NOT NULL CHECK (char_length(titre) BETWEEN 3 AND 80),
    texte       text        NOT NULL CHECK (char_length(texte) BETWEEN 10 AND 300),
    pseudo      text        NOT NULL DEFAULT 'Anonyme' CHECK (char_length(pseudo) BETWEEN 1 AND 20),
    -- Taille affichee a cote du pseudo, facultative (0 = non donnee).
    taille_cm   int         NOT NULL DEFAULT 0 CHECK (taille_cm = 0 OR taille_cm BETWEEN 100 AND 230),
    masque      boolean     NOT NULL DEFAULT false,
    created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS communaute_posts_visibles
    ON communaute_posts (created_at DESC) WHERE NOT masque;
CREATE INDEX IF NOT EXISTS communaute_posts_auteur
    ON communaute_posts (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS communaute_reponses (
    id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
    post_id     uuid        NOT NULL REFERENCES communaute_posts(id) ON DELETE CASCADE,
    user_id     uuid        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    texte       text        NOT NULL CHECK (char_length(texte) BETWEEN 2 AND 200),
    pseudo      text        NOT NULL DEFAULT 'Anonyme' CHECK (char_length(pseudo) BETWEEN 1 AND 20),
    taille_cm   int         NOT NULL DEFAULT 0 CHECK (taille_cm = 0 OR taille_cm BETWEEN 100 AND 230),
    masque      boolean     NOT NULL DEFAULT false,
    created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS communaute_reponses_post
    ON communaute_reponses (post_id, created_at);
CREATE INDEX IF NOT EXISTS communaute_reponses_auteur
    ON communaute_reponses (user_id, created_at DESC);

-- Un j aime par personne et par post (la cle primaire l impose).
CREATE TABLE IF NOT EXISTS communaute_aimes (
    post_id     uuid        NOT NULL REFERENCES communaute_posts(id) ON DELETE CASCADE,
    user_id     uuid        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at  timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (post_id, user_id)
);

-- Un signalement par personne et par contenu : trois personnes
-- DIFFERENTES sont necessaires pour masquer, une seule ne suffit pas a
-- faire taire quelqu un.
CREATE TABLE IF NOT EXISTS communaute_signalements (
    id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     uuid        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    post_id     uuid        REFERENCES communaute_posts(id) ON DELETE CASCADE,
    reponse_id  uuid        REFERENCES communaute_reponses(id) ON DELETE CASCADE,
    created_at  timestamptz NOT NULL DEFAULT now(),
    -- Un signalement vise UN contenu, post ou reponse.
    CHECK ((post_id IS NOT NULL) <> (reponse_id IS NOT NULL))
);

CREATE UNIQUE INDEX IF NOT EXISTS communaute_signalements_un_par_post
    ON communaute_signalements (user_id, post_id) WHERE post_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS communaute_signalements_une_par_reponse
    ON communaute_signalements (user_id, reponse_id) WHERE reponse_id IS NOT NULL;

-- Les auteurs bloques par le fondateur : ils ne peuvent plus rien ecrire.
CREATE TABLE IF NOT EXISTS communaute_bloques (
    user_id     uuid        PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    raison      text,
    created_at  timestamptz NOT NULL DEFAULT now()
);

-- Row Level Security ACTIVEE, sans aucune politique : rien n est lisible
-- avec la cle anon. Le backend se connecte en direct (DATABASE_URL), il
-- contourne RLS, et c est lui qui verifie qui a le droit de quoi.
ALTER TABLE communaute_posts         ENABLE ROW LEVEL SECURITY;
ALTER TABLE communaute_reponses      ENABLE ROW LEVEL SECURITY;
ALTER TABLE communaute_aimes         ENABLE ROW LEVEL SECURITY;
ALTER TABLE communaute_signalements  ENABLE ROW LEVEL SECURITY;
ALTER TABLE communaute_bloques       ENABLE ROW LEVEL SECURITY;

-- ---------- Verification ----------
SELECT table_name AS objet, 'ok' AS valeur
FROM   information_schema.tables
WHERE  table_name LIKE 'communaute_%'
ORDER  BY table_name;
