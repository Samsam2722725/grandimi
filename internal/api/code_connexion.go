package api

import (
	"crypto/rand"
	"fmt"
	"math/big"
	"net/http"
	"strings"

	"grandimi/internal/db"
	"grandimi/internal/email"

	"github.com/gin-gonic/gin"
)

/* Choisir son mot de passe sur un compte qui a deja paye (07/12/2026).

   Signup et cette route vont ensemble : sur un compte sans mot de passe
   mais qui a paye, Signup demande une preuve. Deux preuves possibles :
   - payment_id : le paiement que Whop vient de rattacher a ce compte
     (l acheteur revient de Whop, SetPasswordPage le renvoie) ;
   - code : 6 chiffres envoyes par e-mail par DemanderCodeConnexion
     (l enfant dont un parent a paye, l ancien client qui n a jamais
     choisi de mot de passe).

   Un compte qui n a jamais paye n a rien a proteger : il ne demande rien,
   le questionnaire continue comme avant. */

// codeRequis : la reponse que l appli reconnait pour afficher le champ code.
func codeRequis(c *gin.Context, message string) {
	c.JSON(http.StatusForbidden, gin.H{"error": message, "code_requis": true})
}

// preuveDeCompte rend true si on peut poser un mot de passe sur ce compte.
// Sinon la reponse est deja envoyee.
func preuveDeCompte(c *gin.Context, userID, paymentID, code string) bool {
	protege, err := db.CompteProtege(userID)
	if err != nil {
		fmt.Printf("[signup] CompteProtege(%s): %v\n", userID, err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to create user"})
		return false
	}
	if !protege {
		return true
	}
	if paymentID != "" {
		ok, err := db.PaiementRecentDuCompte(paymentID, userID)
		if err != nil {
			fmt.Printf("[signup] PaiementRecentDuCompte: %v\n", err)
		} else if ok {
			return true
		}
	}
	code = strings.TrimSpace(code)
	if code == "" {
		codeRequis(c, "Cette adresse a déjà un abonnement. Pour la protéger, on t’envoie un code par e-mail.")
		return false
	}
	ok, err := db.VerifierCode(userID, code)
	if err != nil {
		fmt.Printf("[signup] VerifierCode: %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to create user"})
		return false
	}
	if !ok {
		codeRequis(c, "Code incorrect ou expiré. Demande un nouveau code.")
		return false
	}
	return true
}

func codeAleatoire() (string, error) {
	n, err := rand.Int(rand.Reader, big.NewInt(1000000))
	if err != nil {
		return "", err
	}
	return fmt.Sprintf("%06d", n.Int64()), nil
}

type demandeCode struct {
	Email string `json:"email" binding:"required,email"`
}

/* DemanderCodeConnexion : POST /api/v1/auth/code

   Repond toujours « ok » quand l adresse est valide, que le compte existe
   ou non : sinon la route dirait a n importe qui quelles adresses ont un
   abonnement. Le code ne part que vers un compte qui a paye et n a pas de
   mot de passe. Limite par le RateLimit du groupe auth (10 / 15 min / IP). */
func DemanderCodeConnexion(c *gin.Context) {
	var req demandeCode
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Adresse e-mail invalide."})
		return
	}
	if !email.Configure() {
		c.JSON(http.StatusServiceUnavailable, gin.H{"error": "L’envoi du code est indisponible. Écris-nous à bonjour@grandimi.com."})
		return
	}
	ok := gin.H{"status": "ok"}

	user, err := db.GetUserByEmail(req.Email)
	if err != nil {
		fmt.Printf("[code] GetUserByEmail: %v\n", err)
		c.JSON(http.StatusOK, ok)
		return
	}
	if user == nil {
		c.JSON(http.StatusOK, ok)
		return
	}
	hash, err := db.GetUserPassword(user.ID)
	if err != nil || hash != "" {
		c.JSON(http.StatusOK, ok)
		return
	}
	if protege, err := db.CompteProtege(user.ID); err != nil || !protege {
		c.JSON(http.StatusOK, ok)
		return
	}

	code, err := codeAleatoire()
	if err != nil {
		fmt.Printf("[code] tirage: %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Réessaie dans un instant."})
		return
	}
	if err := db.EnregistrerCode(user.ID, code); err != nil {
		fmt.Printf("[code] EnregistrerCode: %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Réessaie dans un instant."})
		return
	}
	message := email.Message{
		A:     user.Email,
		Sujet: "Ton code Grandimi : " + code,
		Texte: "Salut !\n\nTon code pour choisir ton mot de passe Grandimi : " + code +
			"\n\nIl marche 15 minutes. Si ce n’est pas toi qui l’as demandé, ignore cet e-mail : ton compte reste protégé.\n\nL’équipe Grandimi",
		HTML: "<p>Salut !</p><p>Ton code pour choisir ton mot de passe Grandimi :</p>" +
			"<p style=\"font-size:28px;font-weight:700;letter-spacing:6px\">" + code + "</p>" +
			"<p>Il marche 15 minutes. Si ce n’est pas toi qui l’as demandé, ignore cet e-mail : ton compte reste protégé.</p><p>L’équipe Grandimi</p>",
	}
	if err := email.Envoyer(message); err != nil {
		fmt.Printf("[code] Envoyer: %v\n", err)
		c.JSON(http.StatusServiceUnavailable, gin.H{"error": "L’e-mail n’est pas parti. Réessaie, ou écris-nous à bonjour@grandimi.com."})
		return
	}
	c.JSON(http.StatusOK, ok)
}
