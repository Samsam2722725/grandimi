package db

import (
	"context"
)

/* EnregistrerRetour sauvegarde ce qu un client dit : pourquoi il part
   (type « resiliation ») ou son avis (type « avis »).

   Les valeurs sont deja verifiees par le serveur (liste fermee de motifs,
   note de 1 a 5, texte de 1000 signes au plus) : ici on ecrit, sans
   rien reinterpreter. note, motif et texte vides deviennent NULL, pour
   qu un « pas de reponse » ne se confonde pas avec une reponse vide. */
func EnregistrerRetour(userID, typeRetour string, note int, motif, texte, planKey string) error {
	if DB == nil {
		return nil
	}

	var noteSQL interface{}
	if note >= 1 && note <= 5 {
		noteSQL = note
	}

	_, err := DB.ExecContext(context.Background(),
		`INSERT INTO retours_clients (user_id, type, note, motif, texte, plan_key)
		 VALUES ($1, $2, $3, NULLIF($4::text, ''), NULLIF($5::text, ''), NULLIF($6::text, ''))`,
		userID, typeRetour, noteSQL, motif, texte, planKey)
	return err
}
