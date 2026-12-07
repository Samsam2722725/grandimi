package api

import (
	"regexp"
	"strings"
	"unicode"
	"unicode/utf8"
)

/* Le filet de la communaute : ce qu un mineur n a pas le droit de publier.

   C est la reference. Le meme filtre existe dans l appli
   (frontend/src/lib/communaute-filtre.js) pour guider l ado AVANT d envoyer,
   mais l appli ne protege de rien : n importe qui peut appeler le serveur
   sans passer par elle. Les deux listes doivent rester identiques.

   - pas de liens, d adresses de sites, de pseudos de reseaux, de numeros ;
   - pas de medicaments, complements, chirurgie (c est l affaire d un medecin) ;
   - pas de mots qui rabaissent ;
   - si quelqu un dit qu il va mal : on ne publie pas, le serveur renvoie
     detresse=true et l appli affiche l aide (147, 3114, 112). Le texte n est
     PAS garde : c est un message d un mineur en difficulte, pas une donnee. */

const (
	titreMin   = 3
	titreMax   = 80
	texteMin   = 10
	texteMax   = 300
	reponseMin = 2
	reponseMax = 200
	pseudoMax  = 20
)

var sansAccents = strings.NewReplacer(
	"à", "a", "â", "a", "ä", "a", "á", "a", "ã", "a",
	"é", "e", "è", "e", "ê", "e", "ë", "e",
	"î", "i", "ï", "i", "í", "i",
	"ô", "o", "ö", "o", "ó", "o", "õ", "o",
	"ù", "u", "û", "u", "ü", "u", "ú", "u",
	"ç", "c", "ñ", "n", "ÿ", "y", "œ", "oe", "æ", "ae",
	"’", " ", "'", " ",
)

var caracteresIgnores = regexp.MustCompile(`[^a-z0-9@ .:/+-]`)
var espaces = regexp.MustCompile(`\s+`)

// normaliserCommunaute : minuscules, sans accents ni ponctuation, comme l appli.
func normaliserCommunaute(t string) string {
	t = sansAccents.Replace(strings.ToLower(t))
	t = caracteresIgnores.ReplaceAllString(t, " ")
	return strings.TrimSpace(espaces.ReplaceAllString(t, " "))
}

var motifsDetresse = []*regexp.Regexp{
	regexp.MustCompile(`suicid`),
	regexp.MustCompile(`me tuer`),
	regexp.MustCompile(`veux mourir`),
	regexp.MustCompile(`envie de mourir`),
	regexp.MustCompile(`plus envie de vivre`),
	regexp.MustCompile(`envie d en finir`),
	regexp.MustCompile(`en finir avec`),
	regexp.MustCompile(`me faire du mal`),
	regexp.MustCompile(`me faire mal`),
	regexp.MustCompile(`automutil`),
	regexp.MustCompile(`scarifi`),
	regexp.MustCompile(`me couper les veines`),
	regexp.MustCompile(`personne ne m aime`),
	regexp.MustCompile(`je me deteste`),
	regexp.MustCompile(`je veux disparaitre`),
}

type regleCommunaute struct {
	motif  *regexp.Regexp
	raison string
}

var reglesCommunaute = []regleCommunaute{
	{regexp.MustCompile(`https?:|www\.|\.(com|fr|ch|net|org|io|gg|me)\b|\bbit\.ly`), "Pas de liens ni d’adresses de sites."},
	{regexp.MustCompile(`@\w|\b(snap|snapchat|insta|instagram|discord|whatsapp|telegram|tiktok|tik tok|kik|skype)\b`), "Pas de pseudos de réseaux ni de contacts : tout reste ici."},
	{regexp.MustCompile(`\d[\d .+-]{7,}\d`), "Pas de numéros de téléphone."},
	{regexp.MustCompile(`complement|supplement|pilule|gelule|hormone de croissance|\bhgh\b|steroide|anabolisant|creatine|\bwhey\b|melatonine|\bzinc\b|collagene|chirurgie|allongement|\boperation\b|piqure|injection|medicament`), "On ne parle pas ici de médicaments, compléments ou chirurgie : pour ça, demande à un médecin."},
	{regexp.MustCompile(`connard|connasse|salope|\bpute\b|encule|\bntm\b|\bfdp\b|\bpd\b|batard|\bnains?\b|\bnaines?\b|\bgnome\b|\btg\b|ferme ta gueule`), "Pas de mots qui rabaissent : ici on s’entraide."},
}

// verdictCommunaute : ok = on peut publier ; detresse = afficher l aide ;
// raison = la phrase a montrer a l ado quand c est refuse.
type verdictCommunaute struct {
	OK       bool
	Detresse bool
	Raison   string
}

func verifierTexteCommunaute(texte string) verdictCommunaute {
	t := normaliserCommunaute(texte)
	for _, m := range motifsDetresse {
		if m.MatchString(t) {
			return verdictCommunaute{Detresse: true}
		}
	}
	for _, r := range reglesCommunaute {
		if r.motif.MatchString(t) {
			return verdictCommunaute{Raison: r.raison}
		}
	}
	return verdictCommunaute{OK: true}
}

// nettoyerPseudo : lettres, chiffres, tiret, soulignement et espace, 20 signes
// au plus ; sinon (vide, ou refuse par le filtre) « Anonyme ».
func nettoyerPseudo(p string) string {
	var b strings.Builder
	for _, r := range p {
		if unicode.IsLetter(r) || unicode.IsDigit(r) || r == '_' || r == '-' || r == ' ' {
			b.WriteRune(r)
		}
	}
	s := strings.TrimSpace(b.String())
	if utf8.RuneCountInString(s) > pseudoMax {
		s = string([]rune(s)[:pseudoMax])
		s = strings.TrimSpace(s)
	}
	if s == "" || !verifierTexteCommunaute(s).OK || pseudoReserve.MatchString(normaliserCommunaute(s)) {
		return "Anonyme"
	}
	return s
}

// pseudoReserve : personne ne peut se faire passer pour l equipe. Les posts
// officiels « Equipe Grandimi » sont ecrits en base directement
// (migrations/communaute_posts_officiels.sql), jamais par cette route.
var pseudoReserve = regexp.MustCompile(`grandimi|equipe|admin|modo|moderat|officiel|support|staff|coach`)

// tailleAffichable : une taille plausible, ou 0 (« non donnee »).
func tailleAffichable(cm int) int {
	if cm < 100 || cm > 230 {
		return 0
	}
	return cm
}

type postEntrant struct {
	Titre  string `json:"titre"`
	Texte  string `json:"texte"`
	Pseudo string `json:"pseudo"`
	Taille int    `json:"taille"`
}

// validerPostCommunaute rend le post nettoye, ou le verdict a renvoyer.
func validerPostCommunaute(e postEntrant) (postEntrant, verdictCommunaute) {
	e.Titre = strings.TrimSpace(e.Titre)
	e.Texte = strings.TrimSpace(e.Texte)
	if n := utf8.RuneCountInString(e.Titre); n < titreMin {
		return e, verdictCommunaute{Raison: "Ajoute un titre (3 caractères au moins)."}
	} else if n > titreMax {
		return e, verdictCommunaute{Raison: "Titre trop long."}
	}
	if n := utf8.RuneCountInString(e.Texte); n < texteMin {
		return e, verdictCommunaute{Raison: "Explique un peu plus (10 caractères au moins)."}
	} else if n > texteMax {
		return e, verdictCommunaute{Raison: "Message trop long."}
	}
	e.Pseudo = nettoyerPseudo(e.Pseudo)
	e.Taille = tailleAffichable(e.Taille)
	return e, verifierTexteCommunaute(e.Titre + " " + e.Texte)
}

type reponseEntrante struct {
	Texte  string `json:"texte"`
	Pseudo string `json:"pseudo"`
	Taille int    `json:"taille"`
}

func validerReponseCommunaute(e reponseEntrante) (reponseEntrante, verdictCommunaute) {
	e.Texte = strings.TrimSpace(e.Texte)
	if n := utf8.RuneCountInString(e.Texte); n < reponseMin {
		return e, verdictCommunaute{Raison: "Ta réponse est vide."}
	} else if n > reponseMax {
		return e, verdictCommunaute{Raison: "Réponse trop longue."}
	}
	e.Pseudo = nettoyerPseudo(e.Pseudo)
	e.Taille = tailleAffichable(e.Taille)
	return e, verifierTexteCommunaute(e.Texte)
}
