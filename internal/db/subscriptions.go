package db

import (
	"context"
	"database/sql"
	"time"
)

// SubscriptionDetails est l'abonnement tel qu'exposé à "Mon compte".
type SubscriptionDetails struct {
	ID                 string `json:"id"`
	UserID             string `json:"user_id"`
	WhopSubscriptionID string `json:"whop_subscription_id"`
	Status             string `json:"status"`
	PlanType           string `json:"plan_type"`
	CurrentPeriodEnd   string `json:"current_period_end"`
	CancelAtPeriodEnd  bool   `json:"cancel_at_period_end"`
	CanceledAt         string `json:"canceled_at"`
	ManageURL          string `json:"manage_url"`
	CreatedAt          string `json:"created_at"`
}

// GetLatestSubscription renvoie l'abonnement le plus récent d'un
// utilisateur. "Le plus récent" plutôt qu'un id fixe : un même compte
// peut accumuler plusieurs lignes (résiliation puis réabonnement), et
// c'est toujours la dernière qui doit faire foi pour "Mon compte".
func GetLatestSubscription(userID string) (*SubscriptionDetails, error) {
	var s SubscriptionDetails
	err := DB.QueryRowContext(context.Background(),
		/* to_char plutôt que ::text : le cast Postgres rend
		   « 2027-09-11 14:20:50.85+00 », avec une ESPACE au lieu du T. Ce
		   n'est pas de l'ISO 8601, et new Date() renvoie Invalid Date
		   dessus sur Safari/iOS — la date du prochain paiement serait
		   restée vide sur iPhone, soit une bonne partie des utilisateurs. */
		`SELECT id, user_id, whop_subscription_id, status, plan_type,
		        COALESCE(to_char(current_period_end AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'), ''),
		        cancel_at_period_end,
		        COALESCE(to_char(canceled_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'), ''),
		        COALESCE(manage_url, ''),
		        COALESCE(created_at::text, '')
		 FROM   subscriptions
		 WHERE  user_id = $1
		 ORDER BY created_at DESC
		 LIMIT 1`,
		userID,
	).Scan(&s.ID, &s.UserID, &s.WhopSubscriptionID, &s.Status, &s.PlanType,
		&s.CurrentPeriodEnd, &s.CancelAtPeriodEnd, &s.CanceledAt, &s.ManageURL, &s.CreatedAt)
	if err == sql.ErrNoRows {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	return &s, nil
}

// DebutPremierAbonnement renvoie la date de début de l'abonnement ACTIF
// d'un compte (le plus ancien s'il y en a plusieurs), au format RFC 3339
// (« 2026-09-28T10:51:07Z »), ou "" s'il n'en a aucun. Un abonné qui
// revient après une résiliation repart au mois 1. Le plan mensuel compte ses mois à partir de là : partir de la
// création du compte (le jour du questionnaire) décalait le mois pour qui
// paie plusieurs jours après son estimation.
func DebutPremierAbonnement(userID string) (string, error) {
	var debut string
	err := DB.QueryRowContext(context.Background(),
		`SELECT COALESCE(to_char(MIN(created_at) AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'), '')
		 FROM   subscriptions
		 WHERE  user_id = $1 AND status = 'active'`,
		userID,
	).Scan(&debut)
	if err != nil {
		return "", err
	}
	return debut, nil
}

// UpdateSubscriptionFromWebhook applique au plan, à la date de
// renouvellement et au lien de gestion Whop la ligne créée par
// CreateSubscription pour ce même membership.activated.
func UpdateSubscriptionFromWebhook(whopSubscriptionID, planType string, currentPeriodEnd time.Time, manageURL string) error {
	_, err := DB.ExecContext(context.Background(),
		`UPDATE subscriptions
		 SET    plan_type = $1, current_period_end = $2, manage_url = $3
		 WHERE  whop_subscription_id = $4`,
		planType, currentPeriodEnd, manageURL, whopSubscriptionID)
	return err
}

/* AbonnementARenouveler retrouve l'abonnement actif d'un payeur Whop dont
   la periode payee est terminee : celui qu'un paiement qui vient d'arriver
   renouvelle.

   Le webhook payment.succeeded ne porte ni l'id d'abonnement ni la date de
   fin : on passe par le compte Whop du payeur (whop_customer_id).

   La condition « fin deja passee, a un jour pres » distingue un
   renouvellement du TOUT PREMIER paiement : celui-ci arrive avec (ou juste
   avant) membership.activated, qui fixe lui-meme la date de fin a
   maintenant + une periode. Sans cette borne, le premier paiement
   compterait deux fois. Un jour suffit : la plus courte offre dure sept
   jours.

   Renvoie "" si rien ne correspond — ce n'est pas une erreur. */
func AbonnementARenouveler(whopCustomerID string) (id string, planType string, err error) {
	if whopCustomerID == "" {
		return "", "", nil
	}
	err = DB.QueryRowContext(context.Background(),
		`SELECT s.id::text, s.plan_type
		   FROM subscriptions s
		   JOIN users u ON u.id::text = s.user_id::text
		  WHERE u.whop_customer_id = $1
		    AND s.status = 'active'
		    AND COALESCE(s.current_period_end, now()) <= now() + interval '1 day'
		  ORDER BY s.created_at DESC
		  LIMIT 1`,
		whopCustomerID).Scan(&id, &planType)
	if err == sql.ErrNoRows {
		return "", "", nil
	}
	return id, planType, err
}

/* ProlongerAbonnement repousse la fin de l'acces d'une periode payee.

   LE BUG QU'ELLE CORRIGE. Un renouvellement n'envoie que payment.succeeded :
   la date de fin gardee en base restait celle du premier paiement. Observe
   le 13/12/2026 : un client a la semaine, paye le 06/12 et le 13/12, puis
   resilie le 13/12 a 12h18. Whop coupe l'abonnement tout de suite, et la
   protection « acces paye en cours » (AccesPayeEnCours) regardait une date
   de fin restee au 06/12 : elle ne protegeait plus rien. Il perdait la
   semaine qu'il venait de payer.

   On part de la plus grande des deux dates (fin actuelle, maintenant) pour
   ne jamais raccourcir un acces, et la condition sur la fin empeche un
   webhook rejoue de prolonger deux fois : apres la premiere prolongation,
   la fin est dans le futur et la ligne ne correspond plus. */
func ProlongerAbonnement(id, duree string) error {
	_, err := DB.ExecContext(context.Background(),
		`UPDATE subscriptions
		    SET current_period_end = GREATEST(COALESCE(current_period_end, now()), now()) + $2::interval
		  WHERE id::text = $1
		    AND COALESCE(current_period_end, now()) <= now() + interval '1 day'`,
		id, duree)
	return err
}

// SetCancelAtPeriodEnd synchronise l'état de résiliation — que la
// demande vienne de notre bouton (après confirmation de l'API Whop) ou
// directement du portail Whop (webhook
// membership.cancel_at_period_end_changed) : dans les deux cas, c'est
// le même champ qui doit changer, pour que "Mon compte" reste exact
// quel que soit le chemin emprunté par le client.
func SetCancelAtPeriodEnd(whopSubscriptionID string, cancel bool, canceledAt *time.Time) error {
	_, err := DB.ExecContext(context.Background(),
		`UPDATE subscriptions
		 SET    cancel_at_period_end = $1, canceled_at = $2
		 WHERE  whop_subscription_id = $3`,
		cancel, canceledAt, whopSubscriptionID)
	return err
}

/* AccesPayeEnCours : le compte a resilie, mais la periode deja payee
   n est pas finie.

   Constate le 25/10/2026 : notre bouton demande a Whop une resiliation
   « at_period_end », Whop repond 200 mais coupe l abonnement tout de
   suite et envoie membership.deactivated dans la seconde. Le client
   perdait alors l acces au mois qu il venait de payer, alors que l ecran
   lui promet « ton acces reste actif jusqu au … ».

   Seules les resiliations comptent (cancel_at_period_end = true) : un
   echec de paiement ou un remboursement coupe toujours l acces. */
func AccesPayeEnCours(userID string) (bool, error) {
	var encore bool
	err := DB.QueryRowContext(context.Background(),
		`SELECT EXISTS (
		          SELECT 1 FROM subscriptions
		           WHERE user_id = $1
		             AND cancel_at_period_end = true
		             AND current_period_end > now()
		        )`, userID).Scan(&encore)
	return encore, err
}

/* RevoquerSiPlusAucunAbonnement traite une desactivation Whop.

   LE BUG QU ELLE CORRIGE. Le webhook membership.deactivated retirait le
   premium sans regarder QUEL abonnement venait d etre desactive. Un
   client qui resilie puis se reabonne recoit les deux evenements a
   quelques secondes d intervalle, et rien ne garantit leur ordre : si la
   desactivation de l ancien abonnement arrive apres l activation du
   nouveau, elle annule l acces que le client vient de payer.

   Observe en production le 12/09/2026 : resiliation a 13:37:34, nouvel
   achat a 13:38:57, deux webhooks a 13:39:47 et 13:39:48, puis
   /api/v1/growth-plan qui repond 402 a quelqu un qui venait de payer.

   La ligne desactivee est donc d abord marquee, PUIS le premium n est
   retire que s il ne reste aucun abonnement actif. L ordre compte : en
   marquant avant de compter, un evenement en retard ne peut plus
   emporter un abonnement plus recent.

   Renvoie true si l acces a effectivement ete retire. */
func RevoquerSiPlusAucunAbonnement(userID, whopSubscriptionID string) (bool, error) {
	if _, err := DB.ExecContext(context.Background(),
		`UPDATE subscriptions
		    SET status = 'canceled'
		  WHERE whop_subscription_id = $1`,
		whopSubscriptionID); err != nil {
		return false, err
	}

	/* Le NOT EXISTS est evalue par la base, dans la meme requete que la
	   mise a jour : deux webhooks traites en parallele ne peuvent pas
	   lire un etat intermediaire et se contredire. */
	var revoque bool
	err := DB.QueryRowContext(context.Background(),
		`UPDATE users
		    SET is_premium = false
		  WHERE id = $1
		    AND NOT EXISTS (
		          SELECT 1 FROM subscriptions
		           WHERE user_id = $1 AND status = 'active'
		        )
		  RETURNING true`, userID).Scan(&revoque)

	if err == sql.ErrNoRows {
		// Aucune ligne mise a jour : il reste un abonnement actif, donc
		// l acces est conserve. Ce n est pas une erreur, c est le cas
		// que cette fonction existe pour proteger.
		return false, nil
	}
	if err != nil {
		return false, err
	}
	return revoque, nil
}

/* AbonnementsMensuelsActifs : les abonnements 1 mois encore actifs d un
   compte, sauf celui qu on vient d activer. Sert a la montee en gamme :
   quand un client 1 mois prend l offre 3 mois ou A vie, son 1 mois est
   arrete pour qu il ne paie pas les deux. */
func AbonnementsMensuelsActifs(userID, saufWhopID string) ([]string, error) {
	lignes, err := DB.QueryContext(context.Background(),
		`SELECT whop_subscription_id
		   FROM subscriptions
		  WHERE user_id = $1
		    AND status = 'active'
		    AND plan_type IN ('m1', 'm1_normal', 'sem', 'sem_normal', 'sem_promo')
		    AND whop_subscription_id <> $2
		    AND whop_subscription_id <> ''`,
		userID, saufWhopID)
	if err != nil {
		return nil, err
	}
	defer lignes.Close()

	ids := []string{}
	for lignes.Next() {
		var id string
		if err := lignes.Scan(&id); err != nil {
			return nil, err
		}
		ids = append(ids, id)
	}
	return ids, lignes.Err()
}

/* AbonnementRecent : pour vérifier d'un coup d'œil ce qui s'est passé
   (montée en gamme, résiliations), sans tableau de bord. Pas d'e-mail
   complet : seulement le début, pour reconnaître ses propres tests. */
type AbonnementRecent struct {
	Date     string `json:"date"`
	Compte   string `json:"compte"`
	Email    string `json:"email"`
	Offre    string `json:"offre"`
	Statut   string `json:"statut"`
	Resiliee bool   `json:"resiliee"`
}

func LireAbonnementsRecents(jours int) ([]AbonnementRecent, error) {
	lignes, err := DB.QueryContext(context.Background(),
		`SELECT to_char(s.created_at AT TIME ZONE 'Europe/Paris', 'YYYY-MM-DD HH24:MI'),
		        left(s.user_id::text, 8),
		        COALESCE(left(u.email, 3), ''),
		        COALESCE(s.plan_type, ''),
		        COALESCE(s.status, ''),
		        COALESCE(s.cancel_at_period_end, false)
		   FROM subscriptions s
		   LEFT JOIN users u ON u.id::text = s.user_id::text
		  WHERE s.created_at >= now() - make_interval(days => $1)
		  ORDER BY s.created_at DESC`, jours)
	if err != nil {
		return nil, err
	}
	defer lignes.Close()

	resultat := []AbonnementRecent{}
	for lignes.Next() {
		var a AbonnementRecent
		if err := lignes.Scan(&a.Date, &a.Compte, &a.Email, &a.Offre, &a.Statut, &a.Resiliee); err != nil {
			return nil, err
		}
		resultat = append(resultat, a)
	}
	return resultat, lignes.Err()
}
