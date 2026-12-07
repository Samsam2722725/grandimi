package db

import (
	"context"
	"database/sql"
	"errors"
	"regexp"
	"strings"
	"time"
)

/* La communaute : posts, reponses, j aime, signalements (migration 013).

   Tout ce qui arrive ici a deja ete verifie par le serveur (taille des
   textes, filtre de contenu, plafond par jour). Ici on ecrit et on lit,
   sans rien reinterpreter, SAUF une chose qui doit etre decidee a un seul
   endroit : le masquage automatique a SeuilMasquage signalements de
   personnes differentes.

   Les identifiants viennent d une URL : on verifie leur forme avant de les
   donner a Postgres, qui refuserait un uuid mal forme avec une erreur 500
   au lieu d un « introuvable ». */

const (
	// SeuilMasquage : nombre de personnes DIFFERENTES qui masquent un contenu.
	SeuilMasquage = 3
	// PostsParJour et ReponsesParJour : le plafond d un meme auteur sur 24 h.
	PostsParJour    = 5
	ReponsesParJour = 20
	// LimiteListe : posts rendus d un coup.
	LimiteListe = 50
)

var formeUUID = regexp.MustCompile(`^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$`)

// IdentifiantValide : vrai si la chaine a la forme d un uuid.
func IdentifiantValide(id string) bool { return formeUUID.MatchString(id) }

// ErrIntrouvable : le contenu n existe pas, est masque, ou n est pas a lui.
var ErrIntrouvable = errors.New("introuvable")

type PostCommunaute struct {
	ID         string    `json:"id"`
	Titre      string    `json:"titre"`
	Texte      string    `json:"texte"`
	Pseudo     string    `json:"pseudo"`
	Taille     int       `json:"taille"`
	Jours      int       `json:"jours"`
	Aimes      int       `json:"aimes"`
	NbReponses int       `json:"nb_reponses"`
	Date       time.Time `json:"date"`
	Moi        bool      `json:"moi"`
	Aime       bool      `json:"aime"`
}

type ReponseCommunaute struct {
	ID     string    `json:"id"`
	Texte  string    `json:"texte"`
	Pseudo string    `json:"pseudo"`
	Taille int       `json:"taille"`
	Jours  int       `json:"jours"`
	Date   time.Time `json:"date"`
	Moi    bool      `json:"moi"`
}

// Les jours passes dans l app : le jour de l inscription compte pour 1.
const sqlJoursApp = `GREATEST(1, (CURRENT_DATE - u.created_at::date) + 1)`

// CommunauteBloque : vrai si le fondateur a bloque cet auteur.
func CommunauteBloque(userID string) (bool, error) {
	if DB == nil {
		return false, nil
	}
	var existe bool
	err := DB.QueryRowContext(context.Background(),
		`SELECT EXISTS (SELECT 1 FROM communaute_bloques WHERE user_id = $1::uuid)`, userID).Scan(&existe)
	return existe, err
}

// ErrPlafondAtteint : l auteur a deja ecrit le maximum du jour.
var ErrPlafondAtteint = errors.New("plafond du jour atteint")

/* verrouillerAuteur : dans une transaction, un seul envoi a la fois par
   auteur, puis le compte de ses ecrits des dernieres 24 h. Sans ce verrou,
   30 requetes envoyees en meme temps lisaient toutes « 0 » et passaient
   toutes le plafond (07/12/2026). Le verrou se libere a la fin de la
   transaction. */
func verrouillerAuteur(ctx context.Context, tx *sql.Tx, userID, table string, max int) error {
	if _, err := tx.ExecContext(ctx, `SELECT pg_advisory_xact_lock(hashtext('communaute:' || $1::text))`, userID); err != nil {
		return err
	}
	var n int
	// `table` ne vient que des constantes des appelants, jamais de la requete.
	if err := tx.QueryRowContext(ctx,
		`SELECT count(*) FROM `+table+` WHERE user_id = $1::uuid AND created_at > now() - interval '24 hours'`,
		userID).Scan(&n); err != nil {
		return err
	}
	if n >= max {
		return ErrPlafondAtteint
	}
	return nil
}

// CreerPostCommunaute : ErrPlafondAtteint au-dela de PostsParJour en 24 h.
func CreerPostCommunaute(userID, titre, texte, pseudo string, taille int) (string, error) {
	if DB == nil {
		return "", nil
	}
	ctx := context.Background()
	tx, err := DB.BeginTx(ctx, nil)
	if err != nil {
		return "", err
	}
	defer tx.Rollback()
	if err := verrouillerAuteur(ctx, tx, userID, "communaute_posts", PostsParJour); err != nil {
		return "", err
	}
	var id string
	if err := tx.QueryRowContext(ctx,
		`INSERT INTO communaute_posts (user_id, titre, texte, pseudo, taille_cm)
		 VALUES ($1::uuid, $2::text, $3::text, $4::text, $5::int) RETURNING id`,
		userID, titre, texte, pseudo, taille).Scan(&id); err != nil {
		return "", err
	}
	return id, tx.Commit()
}

// ListerPostsCommunaute : les posts visibles. tri = « aimes », « recents »
// ou « miens » (seulement les siens, du plus recent au plus ancien).
func ListerPostsCommunaute(userID, tri string) ([]PostCommunaute, error) {
	if DB == nil {
		return []PostCommunaute{}, nil
	}

	filtre := `NOT p.masque`
	ordre := `aimes DESC, p.created_at DESC`
	switch tri {
	case "recents":
		ordre = `p.created_at DESC`
	case "miens":
		filtre = `p.user_id = $1::uuid`
		ordre = `p.created_at DESC`
	}

	rows, err := DB.QueryContext(context.Background(),
		`SELECT p.id, p.titre, p.texte, p.pseudo, p.taille_cm, `+sqlJoursApp+`,
		        (SELECT count(*) FROM communaute_aimes a WHERE a.post_id = p.id) AS aimes,
		        (SELECT count(*) FROM communaute_reponses r WHERE r.post_id = p.id AND NOT r.masque),
		        p.created_at,
		        (p.user_id = $1::uuid),
		        EXISTS (SELECT 1 FROM communaute_aimes a WHERE a.post_id = p.id AND a.user_id = $1::uuid)
		 FROM communaute_posts p
		 JOIN users u ON u.id = p.user_id
		 WHERE `+filtre+`
		 ORDER BY `+ordre+`
		 LIMIT $2`, userID, LimiteListe)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	posts := []PostCommunaute{}
	for rows.Next() {
		var p PostCommunaute
		if err := rows.Scan(&p.ID, &p.Titre, &p.Texte, &p.Pseudo, &p.Taille, &p.Jours,
			&p.Aimes, &p.NbReponses, &p.Date, &p.Moi, &p.Aime); err != nil {
			return nil, err
		}
		posts = append(posts, p)
	}
	return posts, rows.Err()
}

// LirePostCommunaute : un post visible et ses reponses visibles.
func LirePostCommunaute(userID, postID string) (*PostCommunaute, []ReponseCommunaute, error) {
	if DB == nil {
		return nil, nil, ErrIntrouvable
	}

	var p PostCommunaute
	err := DB.QueryRowContext(context.Background(),
		`SELECT p.id, p.titre, p.texte, p.pseudo, p.taille_cm, `+sqlJoursApp+`,
		        (SELECT count(*) FROM communaute_aimes a WHERE a.post_id = p.id),
		        (SELECT count(*) FROM communaute_reponses r WHERE r.post_id = p.id AND NOT r.masque),
		        p.created_at,
		        (p.user_id = $2::uuid),
		        EXISTS (SELECT 1 FROM communaute_aimes a WHERE a.post_id = p.id AND a.user_id = $2::uuid)
		 FROM communaute_posts p
		 JOIN users u ON u.id = p.user_id
		 WHERE p.id = $1::uuid AND NOT p.masque`, postID, userID).
		Scan(&p.ID, &p.Titre, &p.Texte, &p.Pseudo, &p.Taille, &p.Jours,
			&p.Aimes, &p.NbReponses, &p.Date, &p.Moi, &p.Aime)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, nil, ErrIntrouvable
	}
	if err != nil {
		return nil, nil, err
	}

	rows, err := DB.QueryContext(context.Background(),
		`SELECT r.id, r.texte, r.pseudo, r.taille_cm, `+sqlJoursApp+`, r.created_at, (r.user_id = $2::uuid)
		 FROM communaute_reponses r
		 JOIN users u ON u.id = r.user_id
		 WHERE r.post_id = $1::uuid AND NOT r.masque
		 ORDER BY r.created_at`, postID, userID)
	if err != nil {
		return nil, nil, err
	}
	defer rows.Close()

	reponses := []ReponseCommunaute{}
	for rows.Next() {
		var r ReponseCommunaute
		if err := rows.Scan(&r.ID, &r.Texte, &r.Pseudo, &r.Taille, &r.Jours, &r.Date, &r.Moi); err != nil {
			return nil, nil, err
		}
		reponses = append(reponses, r)
	}
	return &p, reponses, rows.Err()
}

// CreerReponseCommunaute : refuse (ErrIntrouvable) si le post n existe plus
// ou est masque ; ErrPlafondAtteint au-dela de ReponsesParJour en 24 h.
func CreerReponseCommunaute(userID, postID, texte, pseudo string, taille int) (string, error) {
	if DB == nil {
		return "", nil
	}
	ctx := context.Background()
	tx, err := DB.BeginTx(ctx, nil)
	if err != nil {
		return "", err
	}
	defer tx.Rollback()
	if err := verrouillerAuteur(ctx, tx, userID, "communaute_reponses", ReponsesParJour); err != nil {
		return "", err
	}
	var id string
	err = tx.QueryRowContext(ctx,
		`INSERT INTO communaute_reponses (post_id, user_id, texte, pseudo, taille_cm)
		 SELECT p.id, $2::uuid, $3::text, $4::text, $5::int FROM communaute_posts p
		 WHERE p.id = $1::uuid AND NOT p.masque
		 RETURNING id`, postID, userID, texte, pseudo, taille).Scan(&id)
	if errors.Is(err, sql.ErrNoRows) {
		return "", ErrIntrouvable
	}
	if err != nil {
		return "", err
	}
	return id, tx.Commit()
}

// BasculerAimeCommunaute : ajoute ou retire le j aime, rend l etat et le total.
func BasculerAimeCommunaute(userID, postID string) (bool, int, error) {
	if DB == nil {
		return false, 0, ErrIntrouvable
	}
	ctx := context.Background()
	tx, err := DB.BeginTx(ctx, nil)
	if err != nil {
		return false, 0, err
	}
	defer tx.Rollback()

	var visible bool
	if err := tx.QueryRowContext(ctx,
		`SELECT EXISTS (SELECT 1 FROM communaute_posts WHERE id = $1::uuid AND NOT masque)`, postID).Scan(&visible); err != nil {
		return false, 0, err
	}
	if !visible {
		return false, 0, ErrIntrouvable
	}

	res, err := tx.ExecContext(ctx,
		`DELETE FROM communaute_aimes WHERE post_id = $1::uuid AND user_id = $2::uuid`, postID, userID)
	if err != nil {
		return false, 0, err
	}
	retire, _ := res.RowsAffected()
	aime := retire == 0
	if aime {
		if _, err := tx.ExecContext(ctx,
			`INSERT INTO communaute_aimes (post_id, user_id) VALUES ($1::uuid, $2::uuid) ON CONFLICT DO NOTHING`, postID, userID); err != nil {
			return false, 0, err
		}
	}

	var total int
	if err := tx.QueryRowContext(ctx,
		`SELECT count(*) FROM communaute_aimes WHERE post_id = $1::uuid`, postID).Scan(&total); err != nil {
		return false, 0, err
	}
	return aime, total, tx.Commit()
}

// SignalerCommunaute enregistre le signalement (un seul par personne et par
// contenu) puis masque le contenu quand SeuilMasquage personnes differentes
// l ont signale. On ne peut pas signaler son propre contenu.
func SignalerCommunaute(userID, cible, id string) error {
	if DB == nil {
		return ErrIntrouvable
	}
	ctx := context.Background()
	tx, err := DB.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()

	var colonne, table, visible string
	switch cible {
	case "post":
		colonne, table = "post_id", "communaute_posts"
		visible = `SELECT user_id FROM communaute_posts WHERE id = $1::uuid AND NOT masque`
	case "reponse":
		colonne, table = "reponse_id", "communaute_reponses"
		// Une reponse n est visible que si son post l est aussi.
		visible = `SELECT r.user_id FROM communaute_reponses r
		             JOIN communaute_posts p ON p.id = r.post_id
		            WHERE r.id = $1::uuid AND NOT r.masque AND NOT p.masque`
	default:
		return ErrIntrouvable
	}

	// Le contenu doit exister, etre visible, et ne pas etre celui du signaleur.
	var auteur string
	err = tx.QueryRowContext(ctx, visible, id).Scan(&auteur)
	if errors.Is(err, sql.ErrNoRows) {
		return ErrIntrouvable
	}
	if err != nil {
		return err
	}
	if strings.EqualFold(auteur, userID) {
		return ErrIntrouvable
	}

	if _, err := tx.ExecContext(ctx,
		`INSERT INTO communaute_signalements (user_id, `+colonne+`) VALUES ($1::uuid, $2::uuid) ON CONFLICT DO NOTHING`,
		userID, id); err != nil {
		return err
	}

	var n int
	if err := tx.QueryRowContext(ctx,
		`SELECT count(DISTINCT user_id) FROM communaute_signalements WHERE `+colonne+` = $1::uuid`, id).Scan(&n); err != nil {
		return err
	}
	if n >= SeuilMasquage {
		if _, err := tx.ExecContext(ctx, `UPDATE `+table+` SET masque = true WHERE id = $1::uuid`, id); err != nil {
			return err
		}
	}
	return tx.Commit()
}

// SupprimerPostCommunaute : seulement un post a soi.
func SupprimerPostCommunaute(userID, postID string) error {
	if DB == nil {
		return ErrIntrouvable
	}
	res, err := DB.ExecContext(context.Background(),
		`DELETE FROM communaute_posts WHERE id = $1::uuid AND user_id = $2::uuid`, postID, userID)
	if err != nil {
		return err
	}
	if n, _ := res.RowsAffected(); n == 0 {
		return ErrIntrouvable
	}
	return nil
}

// ---------- Moderation (fondateur) ----------

type SignaleCommunaute struct {
	Type         string    `json:"type"` // « post » ou « reponse »
	ID           string    `json:"id"`
	UserID       string    `json:"user_id"`
	Pseudo       string    `json:"pseudo"`
	Texte        string    `json:"texte"`
	Masque       bool      `json:"masque"`
	Signalements int       `json:"signalements"`
	Date         time.Time `json:"date"`
	AuteurBloque bool      `json:"auteur_bloque"`
}

// ListerSignalesCommunaute : tout ce qui a ete signale au moins une fois,
// les plus signales d abord.
func ListerSignalesCommunaute() ([]SignaleCommunaute, error) {
	if DB == nil {
		return []SignaleCommunaute{}, nil
	}
	rows, err := DB.QueryContext(context.Background(),
		`SELECT 'post', p.id, p.user_id, p.pseudo, p.titre || ' — ' || p.texte, p.masque,
		        (SELECT count(DISTINCT s.user_id) FROM communaute_signalements s WHERE s.post_id = p.id) AS n,
		        p.created_at,
		        EXISTS (SELECT 1 FROM communaute_bloques b WHERE b.user_id = p.user_id)
		 FROM communaute_posts p
		 WHERE EXISTS (SELECT 1 FROM communaute_signalements s WHERE s.post_id = p.id)
		 UNION ALL
		 SELECT 'reponse', r.id, r.user_id, r.pseudo, r.texte, r.masque,
		        (SELECT count(DISTINCT s.user_id) FROM communaute_signalements s WHERE s.reponse_id = r.id) AS n,
		        r.created_at,
		        EXISTS (SELECT 1 FROM communaute_bloques b WHERE b.user_id = r.user_id)
		 FROM communaute_reponses r
		 WHERE EXISTS (SELECT 1 FROM communaute_signalements s WHERE s.reponse_id = r.id)
		 ORDER BY 7 DESC, 8 DESC
		 LIMIT 200`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	liste := []SignaleCommunaute{}
	for rows.Next() {
		var s SignaleCommunaute
		if err := rows.Scan(&s.Type, &s.ID, &s.UserID, &s.Pseudo, &s.Texte, &s.Masque, &s.Signalements, &s.Date, &s.AuteurBloque); err != nil {
			return nil, err
		}
		liste = append(liste, s)
	}
	return liste, rows.Err()
}

// MasquerCommunaute : masque (ou rend visible) un post ou une reponse.
func MasquerCommunaute(cible, id string, masque bool) error {
	if DB == nil {
		return ErrIntrouvable
	}
	table := ""
	switch cible {
	case "post":
		table = "communaute_posts"
	case "reponse":
		table = "communaute_reponses"
	default:
		return ErrIntrouvable
	}
	res, err := DB.ExecContext(context.Background(),
		`UPDATE `+table+` SET masque = $2 WHERE id = $1::uuid`, id, masque)
	if err != nil {
		return err
	}
	if n, _ := res.RowsAffected(); n == 0 {
		return ErrIntrouvable
	}
	return nil
}

// BloquerAuteurCommunaute : il ne peut plus rien ecrire, et tout ce qu il a
// ecrit est masque.
func BloquerAuteurCommunaute(userID, raison string) error {
	if DB == nil {
		return ErrIntrouvable
	}
	ctx := context.Background()
	tx, err := DB.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()

	if _, err := tx.ExecContext(ctx,
		`INSERT INTO communaute_bloques (user_id, raison) VALUES ($1::uuid, NULLIF($2::text, ''))
		 ON CONFLICT (user_id) DO UPDATE SET raison = EXCLUDED.raison`, userID, raison); err != nil {
		return err
	}
	if _, err := tx.ExecContext(ctx, `UPDATE communaute_posts SET masque = true WHERE user_id = $1::uuid`, userID); err != nil {
		return err
	}
	if _, err := tx.ExecContext(ctx, `UPDATE communaute_reponses SET masque = true WHERE user_id = $1::uuid`, userID); err != nil {
		return err
	}
	return tx.Commit()
}

// DebloquerAuteurCommunaute : il peut de nouveau ecrire (ses anciens
// contenus restent masques : le fondateur les remet un par un s il le veut).
func DebloquerAuteurCommunaute(userID string) error {
	if DB == nil {
		return ErrIntrouvable
	}
	_, err := DB.ExecContext(context.Background(),
		`DELETE FROM communaute_bloques WHERE user_id = $1::uuid`, userID)
	return err
}
