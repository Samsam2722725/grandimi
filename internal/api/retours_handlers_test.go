package api

import (
	"strings"
	"testing"
)

/* Ce que ces tests protegent : qu un retour de client ne puisse jamais
   ecrire autre chose qu un motif de la liste, une note de 1 a 5 ou un
   texte borne. Le client n est pas fiable, la base ne doit pas le savoir. */

func TestUneResiliationAvecUnMotifDeLaListePasse(t *testing.T) {
	retour, probleme := validerRetour(retourEntrant{Type: "resiliation", Motif: "trop_cher", Texte: "  cher pour moi  "})
	if probleme != "" {
		t.Fatalf("un motif valide a ete refuse : %s", probleme)
	}
	if retour.Texte != "cher pour moi" {
		t.Errorf("le texte n a pas ete nettoye : %q", retour.Texte)
	}
}

func TestUnMotifInconnuEstRefuse(t *testing.T) {
	if _, probleme := validerRetour(retourEntrant{Type: "resiliation", Motif: "n_importe_quoi"}); probleme == "" {
		t.Error("un motif hors liste a ete accepte")
	}
}

func TestUneResiliationSansMotifPasse(t *testing.T) {
	// « Passer » le questionnaire ne doit jamais bloquer personne.
	if _, probleme := validerRetour(retourEntrant{Type: "resiliation"}); probleme != "" {
		t.Errorf("une resiliation sans motif a ete refusee : %s", probleme)
	}
}

func TestUnAvisExigeUneNoteDeUnACinq(t *testing.T) {
	for _, note := range []int{0, -1, 6, 99} {
		if _, probleme := validerRetour(retourEntrant{Type: "avis", Note: note}); probleme == "" {
			t.Errorf("la note %d a ete acceptee", note)
		}
	}
	for note := 1; note <= 5; note++ {
		if _, probleme := validerRetour(retourEntrant{Type: "avis", Note: note}); probleme != "" {
			t.Errorf("la note %d a ete refusee : %s", note, probleme)
		}
	}
}

func TestUnTexteTropLongEstRefuse(t *testing.T) {
	long := strings.Repeat("a", tailleMaxTexteRetour+1)
	if _, probleme := validerRetour(retourEntrant{Type: "avis", Note: 5, Texte: long}); probleme == "" {
		t.Error("un texte de plus de 1000 signes a ete accepte")
	}
}

func TestUnTypeInconnuEstRefuse(t *testing.T) {
	if _, probleme := validerRetour(retourEntrant{Type: "autre_chose"}); probleme == "" {
		t.Error("un type inconnu a ete accepte")
	}
}
