package api

import (
	"errors"
	"fmt"
	"net/http"

	"grandimi/internal/db"

	"github.com/gin-gonic/gin"
)

/* La communaute : un forum entre abonnes, pour des mineurs.

   Derriere session ET abonnement (groupe « paye »). Le `userID` vient du
   jeton de session, jamais du corps de la requete.

   Ce que le serveur garantit, quoi que fasse l appli :
   - le filtre de contenu (communaute_filtre.go) ;
   - la longueur des textes, le pseudo nettoye, la taille plausible ;
   - un plafond par jour (db.PostsParJour, db.ReponsesParJour) ;
   - un auteur bloque ne peut plus rien ecrire ;
   - on ne signale pas son propre contenu, on ne supprime que le sien ;
   - un contenu signale par db.SeuilMasquage personnes differentes disparait.

   Pas de messages prives, pas de photos, pas de 👎 : volontairement. */

// refuserVerdict repond a un contenu que le filtre n accepte pas. La detresse
// recoit un code a part : l appli montre l aide au lieu d un simple refus.
func refuserVerdict(c *gin.Context, v verdictCommunaute) {
	if v.Detresse {
		c.JSON(http.StatusUnprocessableEntity, gin.H{"error": "detresse", "detresse": true})
		return
	}
	c.JSON(http.StatusUnprocessableEntity, gin.H{"error": v.Raison, "detresse": false})
}

// verifierAuteur : refuse un auteur bloque. Rend false si la reponse est deja envoyee.
func verifierAuteur(c *gin.Context, userID string) bool {
	bloque, err := db.CommunauteBloque(userID)
	if err != nil {
		fmt.Printf("[communaute] CommunauteBloque(%s): %v\n", userID, err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "erreur serveur"})
		return false
	}
	if bloque {
		c.JSON(http.StatusForbidden, gin.H{"error": "Tu ne peux plus écrire dans la communauté."})
		return false
	}
	return true
}

func erreurCommunaute(c *gin.Context, ou string, err error) {
	if errors.Is(err, db.ErrIntrouvable) {
		c.JSON(http.StatusNotFound, gin.H{"error": "introuvable"})
		return
	}
	fmt.Printf("[communaute] %s: %v\n", ou, err)
	c.JSON(http.StatusInternalServerError, gin.H{"error": "erreur serveur"})
}

// idDeLURL rend l identifiant de l URL, ou repond 404 s il n a pas la forme d un uuid.
func idDeLURL(c *gin.Context) (string, bool) {
	id := c.Param("id")
	if !db.IdentifiantValide(id) {
		c.JSON(http.StatusNotFound, gin.H{"error": "introuvable"})
		return "", false
	}
	return id, true
}

// ListerPostsCommunaute : GET /api/v1/communaute/posts?tri=aimes|recents|miens
func ListerPostsCommunaute(c *gin.Context) {
	userID := c.GetString("userID")
	tri := c.DefaultQuery("tri", "aimes")
	if tri != "aimes" && tri != "recents" && tri != "miens" {
		tri = "aimes"
	}
	posts, err := db.ListerPostsCommunaute(userID, tri)
	if err != nil {
		erreurCommunaute(c, "ListerPosts", err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"posts": posts})
}

// LirePostCommunaute : GET /api/v1/communaute/posts/:id
func LirePostCommunaute(c *gin.Context) {
	id, ok := idDeLURL(c)
	if !ok {
		return
	}
	post, reponses, err := db.LirePostCommunaute(c.GetString("userID"), id)
	if err != nil {
		erreurCommunaute(c, "LirePost", err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"post": post, "reponses": reponses})
}

// CreerPostCommunaute : POST /api/v1/communaute/posts
func CreerPostCommunaute(c *gin.Context) {
	userID := c.GetString("userID")

	var entree postEntrant
	if err := c.ShouldBindJSON(&entree); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "corps invalide"})
		return
	}
	post, verdict := validerPostCommunaute(entree)
	if !verdict.OK {
		refuserVerdict(c, verdict)
		return
	}

	if !verifierAuteur(c, userID) {
		return
	}

	// Le plafond du jour est verifie DANS la transaction d ecriture (db).
	id, err := db.CreerPostCommunaute(userID, post.Titre, post.Texte, post.Pseudo, post.Taille)
	if errors.Is(err, db.ErrPlafondAtteint) {
		c.JSON(http.StatusTooManyRequests, gin.H{"error": "Tu as déjà posté plusieurs fois aujourd’hui. Reviens demain 😉"})
		return
	}
	if err != nil {
		erreurCommunaute(c, "CreerPost", err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"status": "ok", "id": id})
}

// CreerReponseCommunaute : POST /api/v1/communaute/posts/:id/reponses
func CreerReponseCommunaute(c *gin.Context) {
	id, ok := idDeLURL(c)
	if !ok {
		return
	}
	userID := c.GetString("userID")

	var entree reponseEntrante
	if err := c.ShouldBindJSON(&entree); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "corps invalide"})
		return
	}
	reponse, verdict := validerReponseCommunaute(entree)
	if !verdict.OK {
		refuserVerdict(c, verdict)
		return
	}

	if !verifierAuteur(c, userID) {
		return
	}

	rid, err := db.CreerReponseCommunaute(userID, id, reponse.Texte, reponse.Pseudo, reponse.Taille)
	if errors.Is(err, db.ErrPlafondAtteint) {
		c.JSON(http.StatusTooManyRequests, gin.H{"error": "Tu as déjà beaucoup répondu aujourd’hui. Reviens demain 😉"})
		return
	}
	if err != nil {
		erreurCommunaute(c, "CreerReponse", err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"status": "ok", "id": rid})
}

// AimerPostCommunaute : POST /api/v1/communaute/posts/:id/aimer (bascule)
func AimerPostCommunaute(c *gin.Context) {
	id, ok := idDeLURL(c)
	if !ok {
		return
	}
	userID := c.GetString("userID")
	if !verifierAuteur(c, userID) {
		return
	}
	aime, total, err := db.BasculerAimeCommunaute(userID, id)
	if err != nil {
		erreurCommunaute(c, "BasculerAime", err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"aime": aime, "aimes": total})
}

func signaler(cible string) gin.HandlerFunc {
	return func(c *gin.Context) {
		id, ok := idDeLURL(c)
		if !ok {
			return
		}
		userID := c.GetString("userID")
		// Un auteur bloque ne signale plus : sinon il pourrait faire masquer
		// les posts des autres en s y mettant a plusieurs.
		if !verifierAuteur(c, userID) {
			return
		}
		if err := db.SignalerCommunaute(userID, cible, id); err != nil {
			erreurCommunaute(c, "Signaler", err)
			return
		}
		c.JSON(http.StatusOK, gin.H{"status": "ok"})
	}
}

// SignalerPostCommunaute : POST /api/v1/communaute/posts/:id/signaler
var SignalerPostCommunaute = signaler("post")

// SignalerReponseCommunaute : POST /api/v1/communaute/reponses/:id/signaler
var SignalerReponseCommunaute = signaler("reponse")

// SupprimerPostCommunaute : DELETE /api/v1/communaute/posts/:id (le sien seulement)
func SupprimerPostCommunaute(c *gin.Context) {
	id, ok := idDeLURL(c)
	if !ok {
		return
	}
	if err := db.SupprimerPostCommunaute(c.GetString("userID"), id); err != nil {
		erreurCommunaute(c, "SupprimerPost", err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"status": "ok"})
}

// ---------- Moderation : protegee par ADMIN_TOKEN (groupe admin) ----------

// AdminSignalesCommunaute : GET /api/admin/communaute/signales
func AdminSignalesCommunaute(c *gin.Context) {
	liste, err := db.ListerSignalesCommunaute()
	if err != nil {
		erreurCommunaute(c, "ListerSignales", err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"signales": liste})
}

type masquageEntrant struct {
	Type   string `json:"type"`
	ID     string `json:"id"`
	Masque bool   `json:"masque"`
}

// AdminMasquerCommunaute : POST /api/admin/communaute/masquer
func AdminMasquerCommunaute(c *gin.Context) {
	var e masquageEntrant
	if err := c.ShouldBindJSON(&e); err != nil || !db.IdentifiantValide(e.ID) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "corps invalide"})
		return
	}
	if err := db.MasquerCommunaute(e.Type, e.ID, e.Masque); err != nil {
		erreurCommunaute(c, "Masquer", err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"status": "ok"})
}

type blocageEntrant struct {
	UserID    string `json:"user_id"`
	Raison    string `json:"raison"`
	Debloquer bool   `json:"debloquer"`
}

// AdminBloquerCommunaute : POST /api/admin/communaute/bloquer
func AdminBloquerCommunaute(c *gin.Context) {
	var e blocageEntrant
	if err := c.ShouldBindJSON(&e); err != nil || !db.IdentifiantValide(e.UserID) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "corps invalide"})
		return
	}
	var err error
	if e.Debloquer {
		err = db.DebloquerAuteurCommunaute(e.UserID)
	} else {
		err = db.BloquerAuteurCommunaute(e.UserID, e.Raison)
	}
	if err != nil {
		erreurCommunaute(c, "Bloquer", err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"status": "ok"})
}
