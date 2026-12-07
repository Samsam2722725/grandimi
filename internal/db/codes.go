package db

import (
	"context"
	"crypto/sha256"
	"crypto/subtle"
	"database/sql"
	"encoding/hex"
	"errors"
	"time"
)

/* Codes envoyes par e-mail pour choisir son mot de passe sur un compte
   qui a paye (migrations/014_codes_connexion.sql).

   Le trou bouche (07/12/2026) : Signup posait un mot de passe sur TOUT
   compte qui n en avait pas. Le questionnaire cree un compte par adresse
   saisie, et un parent peut payer pour son enfant avant que l enfant ait
   choisi un mot de passe : il suffisait de connaitre l adresse pour
   prendre le compte, abonnement compris. */

const (
	DureeCode     = 15 * time.Minute
	EssaisMaxCode = 5
)

func empreinteCode(code string) string {
	s := sha256.Sum256([]byte(code))
	return hex.EncodeToString(s[:])
}

// CompteProtege : vrai si ce compte a paye (premium, abonnement ou paiement
// rattache). Un tel compte ne recoit un mot de passe qu avec une preuve.
func CompteProtege(userID string) (bool, error) {
	if DB == nil {
		return false, nil
	}
	var protege bool
	err := DB.QueryRowContext(context.Background(),
		`SELECT COALESCE((SELECT is_premium FROM users WHERE id = $1::uuid), false)
		     OR EXISTS (SELECT 1 FROM subscriptions WHERE user_id = $1::uuid)
		     OR EXISTS (SELECT 1 FROM paiements_whop WHERE user_id = $1::uuid)`, userID).Scan(&protege)
	return protege, err
}

// PaiementRecentDuCompte : vrai si ce paiement a ete rattache a ce compte
// dans les dernieres 24 h. C est la preuve de l acheteur qui revient de
// Whop sur le meme telephone : il a l identifiant de paiement dans l URL.
func PaiementRecentDuCompte(paymentID, userID string) (bool, error) {
	if DB == nil || paymentID == "" {
		return false, nil
	}
	var ok bool
	err := DB.QueryRowContext(context.Background(),
		`SELECT EXISTS (SELECT 1 FROM paiements_whop
		                 WHERE payment_id = $1 AND user_id = $2::uuid
		                   AND reclame_at >= now() - interval '24 hours')`, paymentID, userID).Scan(&ok)
	return ok, err
}

// EnregistrerCode remplace le code en cours de ce compte.
func EnregistrerCode(userID, code string) error {
	if DB == nil {
		return errors.New("base non configuree")
	}
	_, err := DB.ExecContext(context.Background(),
		`INSERT INTO codes_connexion (user_id, empreinte, expire_at, essais, created_at)
		 VALUES ($1::uuid, $2, $3, 0, now())
		 ON CONFLICT (user_id) DO UPDATE
		   SET empreinte = EXCLUDED.empreinte, expire_at = EXCLUDED.expire_at, essais = 0, created_at = now()`,
		userID, empreinteCode(code), time.Now().Add(DureeCode))
	return err
}

// VerifierCode compte un essai, puis dit si le code est bon. Un bon code
// est efface (usage unique). Au-dela de EssaisMaxCode, plus rien ne passe.
func VerifierCode(userID, code string) (bool, error) {
	if DB == nil || code == "" {
		return false, nil
	}
	ctx := context.Background()
	tx, err := DB.BeginTx(ctx, nil)
	if err != nil {
		return false, err
	}
	defer tx.Rollback()

	var empreinte string
	var expire time.Time
	var essais int
	err = tx.QueryRowContext(ctx,
		`UPDATE codes_connexion SET essais = essais + 1
		  WHERE user_id = $1::uuid
		  RETURNING empreinte, expire_at, essais`, userID).Scan(&empreinte, &expire, &essais)
	if errors.Is(err, sql.ErrNoRows) {
		return false, nil
	}
	if err != nil {
		return false, err
	}
	bon := essais <= EssaisMaxCode && time.Now().Before(expire) &&
		subtle.ConstantTimeCompare([]byte(empreinte), []byte(empreinteCode(code))) == 1
	if bon {
		if _, err := tx.ExecContext(ctx, `DELETE FROM codes_connexion WHERE user_id = $1::uuid`, userID); err != nil {
			return false, err
		}
	}
	return bon, tx.Commit()
}
