-- ============================================================
--  CODES PAR E-MAIL POUR CHOISIR SON MOT DE PASSE SUR UN COMPTE PAYE
--  A COLLER DANS SUPABASE -> SQL Editor -> Run
-- ============================================================
--
--  POURQUOI
--  Un compte cree par le questionnaire n a pas de mot de passe. Avant le
--  07/12/2026, n importe qui tapant son adresse pouvait lui en choisir un,
--  et recuperait l abonnement avec. Desormais, sur un compte qui a paye,
--  il faut prouver qu on recoit les e-mails de l adresse : un code a
--  6 chiffres, valable 15 minutes, 5 essais au plus.
--
--  On garde seulement l EMPREINTE du code (sha256), jamais le code.
--  RGPD : ON DELETE CASCADE. Sans risque : IF NOT EXISTS.

CREATE TABLE IF NOT EXISTS codes_connexion (
    user_id     uuid        PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    empreinte   text        NOT NULL,
    expire_at   timestamptz NOT NULL,
    essais      int         NOT NULL DEFAULT 0,
    created_at  timestamptz NOT NULL DEFAULT now()
);

-- Row Level Security ACTIVEE, sans politique : illisible avec la cle anon.
ALTER TABLE codes_connexion ENABLE ROW LEVEL SECURITY;

-- ---------- Verification ----------
SELECT 'table_codes_connexion' AS objet, count(*)::text AS valeur
FROM   information_schema.tables
WHERE  table_name = 'codes_connexion';
