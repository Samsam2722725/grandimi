package api

import (
	"strings"
	"testing"
)

/* Ce que ces tests protegent : un mineur ne doit jamais pouvoir publier un
   contact, un lien, un medicament, une insulte, et un message de detresse
   ne doit jamais finir publie. Le serveur ne croit pas l appli. */

func postDe(titre, texte string) postEntrant { return postEntrant{Titre: titre, Texte: texte} }

func TestUnPostNormalPasse(t *testing.T) {
	cas := []postEntrant{
		postDe("Je dors 6 h, ça change quoi ?", "Je me couche vers minuit à cause du tel, des astuces ?"),
		postDe("Manger", "quoi manger le matin avec des protéines ?"),
		postDe("Pétit", "je suis un peu petit pour mon âge, normal ?"),
		postDe("Suspension", "je tiens 20 secondes à la barre, mon pote tient 40"),
	}
	for _, c := range cas {
		if _, v := validerPostCommunaute(c); !v.OK {
			t.Errorf("%q refuse a tort : %+v", c.Titre, v)
		}
	}
}

func TestLesContactsEtLesLiensSontRefuses(t *testing.T) {
	cas := []string{
		"mon snap c est leo123 ajoutez moi svp",
		"je suis sur instagram",
		"mon discord : leo",
		"appelle moi 0791234567 voila mon num",
		"mon numero 079 123 45 67",
		"va sur www.grandir.com c est bien",
		"https://exemple.org/truc",
		"ecris moi a leo@mail.fr",
	}
	for _, texte := range cas {
		v := verifierTexteCommunaute(texte)
		if v.OK || v.Detresse || v.Raison == "" {
			t.Errorf("%q aurait du etre refuse avec une raison : %+v", texte, v)
		}
	}
}

func TestLesMedicamentsEtLaChirurgieSontRefuses(t *testing.T) {
	cas := []string{
		"vous prenez de la créatine pour grandir ?",
		"je pense à l'allongement des jambes",
		"de l'hormone de croissance ça marche ?",
		"quel complément pour grandir",
		"la mélatonine aide à dormir",
	}
	for _, texte := range cas {
		if v := verifierTexteCommunaute(texte); v.OK {
			t.Errorf("%q aurait du etre refuse", texte)
		}
	}
}

func TestLesMotsQuiRabaissentSontRefuses(t *testing.T) {
	for _, texte := range []string{"on m'appelle le nain en classe", "t'es qu'un connard", "ferme ta gueule"} {
		if v := verifierTexteCommunaute(texte); v.OK {
			t.Errorf("%q aurait du etre refuse", texte)
		}
	}
}

func TestUnMessageDeDetresseNEstJamaisPublie(t *testing.T) {
	cas := []string{
		"je veux mourir j'en peux plus",
		"je me déteste à cause de ma taille",
		"je pense au suicide",
		"je veux me faire du mal",
		"JE VEUX DISPARAÎTRE",
	}
	for _, texte := range cas {
		v := verifierTexteCommunaute(texte)
		if v.OK || !v.Detresse {
			t.Errorf("%q devait donner detresse=true : %+v", texte, v)
		}
	}
}

func TestLaDetresseLEmporteSurLesAutresRefus(t *testing.T) {
	// Un message qui contient aussi un mot interdit doit d abord recevoir de l aide.
	if v := verifierTexteCommunaute("je veux mourir, appelle moi au 0791234567"); !v.Detresse {
		t.Errorf("la detresse devait passer en premier : %+v", v)
	}
}

func TestLesLimitesDeTailleSontTenues(t *testing.T) {
	if _, v := validerPostCommunaute(postDe("ab", "un texte assez long")); v.OK {
		t.Error("un titre de 2 signes a ete accepte")
	}
	if _, v := validerPostCommunaute(postDe("Un titre", "court")); v.OK {
		t.Error("un texte de 5 signes a ete accepte")
	}
	if _, v := validerPostCommunaute(postDe(strings.Repeat("a", titreMax+1), "un texte assez long")); v.OK {
		t.Error("un titre trop long a ete accepte")
	}
	if _, v := validerPostCommunaute(postDe("Un titre", strings.Repeat("a", texteMax+1))); v.OK {
		t.Error("un texte trop long a ete accepte")
	}
	if _, v := validerPostCommunaute(postDe("Un titre", strings.Repeat("é", texteMax))); !v.OK {
		t.Errorf("300 lettres accentuees devaient passer (on compte les lettres, pas les octets) : %+v", v)
	}
}

func TestLesReponsesSontBornees(t *testing.T) {
	if _, v := validerReponseCommunaute(reponseEntrante{Texte: "a"}); v.OK {
		t.Error("une reponse d une lettre a ete acceptee")
	}
	if _, v := validerReponseCommunaute(reponseEntrante{Texte: strings.Repeat("a", reponseMax+1)}); v.OK {
		t.Error("une reponse trop longue a ete acceptee")
	}
	if r, v := validerReponseCommunaute(reponseEntrante{Texte: "  Oui c'est sûrement le pic !  "}); !v.OK || r.Texte != "Oui c'est sûrement le pic !" {
		t.Errorf("reponse normale mal traitee : %q %+v", r.Texte, v)
	}
}

func TestLePseudoEstNettoye(t *testing.T) {
	cas := map[string]string{
		"Léo_12":                    "Léo_12",
		"":                          "Anonyme",
		"   ":                       "Anonyme",
		"connard":                   "Anonyme",
		"snap leo":                  "Anonyme",
		"<script>alert(1)</script>": "scriptalert1script",
		strings.Repeat("x", 40):     strings.Repeat("x", pseudoMax),
		"leo@mail.fr":               "leomailfr",
		"Équipe Grandimi":           "Anonyme",
		"admin":                     "Anonyme",
		"Coach":                     "Anonyme",
	}
	for entree, attendu := range cas {
		if got := nettoyerPseudo(entree); got != attendu {
			t.Errorf("nettoyerPseudo(%q) = %q, attendu %q", entree, got, attendu)
		}
	}
}

func TestLaTailleAfficheeEstPlausible(t *testing.T) {
	for _, cm := range []int{-5, 0, 50, 99, 231, 9999} {
		if tailleAffichable(cm) != 0 {
			t.Errorf("la taille %d aurait du etre ignoree", cm)
		}
	}
	for _, cm := range []int{100, 165, 230} {
		if tailleAffichable(cm) != cm {
			t.Errorf("la taille %d aurait du etre gardee", cm)
		}
	}
}
