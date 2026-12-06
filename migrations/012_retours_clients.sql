-- ============================================================
--  CE QUE DISENT LES CLIENTS : POURQUOI ILS PARTENT, ET LEUR AVIS
--  A COLLER DANS SUPABASE -> SQL Editor -> Run
-- ============================================================
--
--  POURQUOI
--  Quand un abonne resilie, on ne sait pas pourquoi : trop cher, pas le
--  temps, pas de resultat ? Sans cette reponse, impossible de savoir
--  quoi corriger. Meme chose pour l avis donne depuis « Evalue-nous ».
--
--  Les reponses sont sauvegardees ICI, pas envoyees par e-mail : on peut
--  les compter, les trier, les relire.
--
--  CE QU ON ECRIT
--  Un type ('resiliation' ou 'avis'), un motif choisi dans une liste,
--  une note de 1 a 5 pour les avis, et un texte libre facultatif.
--  Jamais de taille, de poids ni de mesure.
--
--  RGPD : ON DELETE CASCADE. Si un client supprime son compte, ses
--  reponses partent avec lui.
--
--  Sans risque : IF NOT EXISTS, aucune donnee existante touchee.

CREATE TABLE IF NOT EXISTS retours_clients (
    id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     uuid        REFERENCES users(id) ON DELETE CASCADE,

    -- 'resiliation' : pourquoi il part. 'avis' : etoiles et idees.
    type        text        NOT NULL CHECK (type IN ('resiliation', 'avis')),

    -- 1 a 5, pour les avis seulement.
    note        int         CHECK (note BETWEEN 1 AND 5),

    -- Le motif choisi : trop_cher, pas_le_temps, pas_de_resultat,
    -- pas_aime, autre. Vide pour un avis.
    motif       text,

    -- Texte libre, facultatif (1000 signes au plus, verifie par le serveur).
    texte       text,

    -- L offre au moment du retour (sem, an, an_promo...), pour savoir
    -- QUELLE offre fait partir les gens.
    plan_key    text,

    created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS retours_clients_type_date
    ON retours_clients (type, created_at DESC);

-- Row Level Security ACTIVEE, sans aucune politique : ces reponses ne
-- doivent pas etre lisibles avec la cle anon. Le backend se connecte en
-- direct (DATABASE_URL), il contourne RLS.
ALTER TABLE retours_clients ENABLE ROW LEVEL SECURITY;

-- ---------- Verification ----------
SELECT 'table_retours_clients' AS objet, count(*)::text AS valeur
FROM   information_schema.tables
WHERE  table_name = 'retours_clients';
