package api

import (
	"fmt"
	"net/http"
	"strings"
	"unicode/utf8"

	"grandimi/internal/db"

	"github.com/gin-gonic/gin"
)

/* Ce que disent les clients : pourquoi ils partent, et leur avis.

   Derriere session ET abonnement, comme le reste de l ecran « Mon
   plan » : seuls ceux qui ont paye peuvent repondre. Le `userID` vient
   du jeton de session, jamais du corps de la requete.

   Les motifs sont une liste FERMEE : une reponse libre ne se compte pas.
   Le texte libre reste possible, mais facultatif et borne, parce qu un
   champ sans limite finit en poubelle (ou en attaque). */

var motifsResiliation = map[string]bool{
	"trop_cher":       true,
	"pas_le_temps":    true,
	"pas_de_resultat": true,
	"pas_aime":        true,
	"autre":           true,
}

const tailleMaxTexteRetour = 1000

type retourEntrant struct {
	Type    string `json:"type"`
	Note    int    `json:"note"`
	Motif   string `json:"motif"`
	Texte   string `json:"texte"`
	PlanKey string `json:"plan_key"`
}

// validerRetour rend le retour nettoye, ou la phrase a renvoyer au client.
func validerRetour(e retourEntrant) (retourEntrant, string) {
	e.Texte = strings.TrimSpace(e.Texte)
	if utf8.RuneCountInString(e.Texte) > tailleMaxTexteRetour {
		return e, "texte trop long"
	}
	// L offre n est qu une etiquette : on la borne, on ne la croit pas.
	if len(e.PlanKey) > 30 {
		e.PlanKey = ""
	}

	switch e.Type {
	case "resiliation":
		if e.Motif != "" && !motifsResiliation[e.Motif] {
			return e, "motif inconnu"
		}
		e.Note = 0
	case "avis":
		if e.Note < 1 || e.Note > 5 {
			return e, "note de 1 a 5 attendue"
		}
		e.Motif = ""
	default:
		return e, "type inconnu"
	}
	return e, ""
}

// EnregistrerRetour : appelee depuis le questionnaire de resiliation et
// depuis « Evalue-nous ». Rate-limitee a la route.
func EnregistrerRetour(c *gin.Context) {
	userID := c.GetString("userID")

	var entree retourEntrant
	if err := c.ShouldBindJSON(&entree); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "corps invalide"})
		return
	}

	retour, probleme := validerRetour(entree)
	if probleme != "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": probleme})
		return
	}

	if err := db.EnregistrerRetour(userID, retour.Type, retour.Note, retour.Motif, retour.Texte, retour.PlanKey); err != nil {
		fmt.Printf("[retours] EnregistrerRetour(%s): %v\n", userID, err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to save feedback"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"status": "ok"})
}
