package api

import "testing"

// Chaque offre qui se renouvelle doit repousser la fin d'accès de sa
// vraie période ; une offre qui ne se renouvelle pas (à vie) ou inconnue
// ne doit rien repousser.
func TestDureeRenouvellement(t *testing.T) {
	cas := map[string]string{
		"sem":        "7 days",
		"sem_normal": "7 days",
		"m1":         "1 month",
		"m3":         "3 months",
		"an":         "1 year",
		"monthly":    "1 month",
		"annual":     "1 year",
		"vie":        "",
		"inconnue":   "",
		"":           "",
	}
	for planType, attendu := range cas {
		if got := dureeRenouvellement(planType); got != attendu {
			t.Errorf("dureeRenouvellement(%q) = %q, attendu %q", planType, got, attendu)
		}
	}
}
