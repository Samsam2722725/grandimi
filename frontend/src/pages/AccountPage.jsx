import { useState, useEffect } from 'react';
import Spinner from '../components/Spinner';
import apiClient from '../lib/api';
import '../styles/account-page.css';
import { resiliationDemandee } from '../lib/analytics';

function formatDate(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}

function formatPrix(valeur) {
  return Number(valeur || 0).toFixed(2).replace('.', ',');
}

/* Le rythme de facturation selon l'offre. L'écran disait « /mois » pour
   tout ce qui n'était pas l'ancien annuel : l'offre 3 mois et l'offre
   À vie affichaient donc une facturation mensuelle qui n'existe pas. */
function rythme(planKey) {
  if (planKey === 'm3' || planKey === 'm3_normal') return ' tous les 3 mois';
  if (planKey === 'vie' || planKey === 'vie_normal') return ' une seule fois';
  if (planKey === 'annual' || planKey === 'an' || planKey === 'an_normal' || planKey === 'an_promo') return ' par an';
  if (planKey === 'sem' || planKey === 'sem_normal' || planKey === 'sem_promo') return ' par semaine';
  return ' par mois';
}
const estAVie = (planKey) => planKey === 'vie' || planKey === 'vie_normal';

/* Pourquoi tu pars ? Une liste fermée (une réponse libre ne se compte
   pas), facultative : « Annuler » ou ne rien choisir ne bloque jamais la
   résiliation. Le conseil ne promet aucun rabais et ne retient personne :
   il aide seulement. Les motifs sont ceux que le serveur accepte. */
const MOTIFS_DEPART = [
  { cle: 'trop_cher', libelle: 'C’est trop cher', conseil: 'On comprend. Avant de partir, écris-nous à bonjour@grandimi.com : on regarde ensemble.' },
  { cle: 'pas_le_temps', libelle: 'Je n’ai pas le temps', conseil: 'Tu peux raccourcir tes séances à 5 minutes dans Paramètres, puis Mes préférences.' },
  { cle: 'pas_de_resultat', libelle: 'Je ne vois pas de résultat', conseil: 'Un plan se juge sur plusieurs semaines, pas sur quelques jours.' },
  { cle: 'pas_aime', libelle: 'Ça ne me plaît pas', conseil: 'Dis-nous ce qui ne va pas ci-dessous : on lit tout.' },
  { cle: 'autre', libelle: 'Autre', conseil: '' },
];

/* "Mon compte -> Abonnement" : offre en cours, prochaine date/montant de
   paiement, bouton de résiliation. Le succès n'est affiché qu'après la
   réponse positive du backend (lui-même dépendant de la confirmation de
   Whop) — jamais de façon optimiste, pour ne jamais annoncer une
   résiliation qui n'aurait pas réellement eu lieu côté facturation. */
function AccountPage({ onBackHome, retourVersPlan = false, onLogout }) {
  const [loading, setLoading] = useState(true);
  // Relancer la lecture de l'abonnement (bouton « Vérifier à nouveau »).
  const [essai, setEssai] = useState(0);
  const emailCompte = (() => {
    try {
      return JSON.parse(localStorage.getItem('user') || '{}').email || '';
    } catch {
      return '';
    }
  })();
  const [erreur, setErreur] = useState(null);
  const [abonnement, setAbonnement] = useState(null);

  const [confirmationOuverte, setConfirmationOuverte] = useState(false);
  const [resiliationEnCours, setResiliationEnCours] = useState(false);
  const [resiliationErreur, setResiliationErreur] = useState(null);
  const [resiliationReussie, setResiliationReussie] = useState(null);
  // Le questionnaire « Pourquoi tu pars ? » (facultatif).
  const [motif, setMotif] = useState('');
  const [texteDepart, setTexteDepart] = useState('');

  useEffect(() => {
    let annule = false;
    setErreur(null);
    apiClient
      .getSubscription()
      .then((res) => {
        if (!annule) setAbonnement(res);
      })
      .catch((err) => {
        if (!annule) setErreur(err.message || "Impossible de charger l'abonnement.");
      })
      .finally(() => {
        if (!annule) setLoading(false);
      });
    return () => {
      annule = true;
    };
  }, [essai]);

  const confirmerResiliation = async () => {
    /* Émis à la demande, pas au succès : l'échec est précisément ce
       qu'on veut voir (la résiliation renvoie une erreur tant que
       WHOP_API_KEY n'est pas posée, et un abonné bloqué là fait une
       réclamation, pas un renouvellement). */
    resiliationDemandee();
    setResiliationEnCours(true);
    setResiliationErreur(null);
    /* La réponse est sauvegardée à part, sans attendre et sans jamais
       bloquer : si l'envoi échoue, le client part quand même. */
    if (motif || texteDepart.trim()) {
      apiClient
        .envoyerRetour({ type: 'resiliation', motif, texte: texteDepart.trim(), plan_key: abonnement?.plan_key || '' })
        .catch(() => {});
    }
    try {
      const res = await apiClient.cancelSubscription();
      setResiliationReussie({
        accessUntil: res.access_until || abonnement?.next_payment_date,
      });
      setAbonnement((precedent) => precedent && { ...precedent, cancel_at_period_end: true });
      setConfirmationOuverte(false);
    } catch (err) {
      // Message explicite plutôt que générique, et surtout jamais un cul-de-sac :
      // quand le backend joint une adresse de résiliation en libre-service
      // (résiliation automatique pas encore branchée), elle est affichée en
      // lien cliquable pour que le client puisse partir par lui-même.
      setResiliationErreur({
        texte: err.message || 'La résiliation a échoué. Réessaie dans un instant.',
        lien: err.details?.self_serve_url || null,
      });
    } finally {
      setResiliationEnCours(false);
    }
  };

  if (loading) {
    return (
      <div className="night account-page">
        <Spinner size="page" label="Chargement de ton abonnement..." />
      </div>
    );
  }

  return (
    <div className="night account-page">
      <header className="account-header">
        <button className="btn-tertiary account-retour" onClick={onBackHome}>
          {retourVersPlan ? '← Mon plan' : '← Accueil'}
        </button>
        <h1>Mon compte</h1>
      </header>

      {emailCompte && <p className="account-email">Connecté avec {emailCompte}</p>}

      <section className="account-section">
        <h2>Abonnement</h2>

        {erreur && (
          <div className="alert alert-error" role="alert">
            <span className="alert-icon">!</span>
            <p>{erreur}</p>
          </div>
        )}

        {/* On arrive aussi ici quand l'accès n'a pas été confirmé 30 s
            après un paiement : ne pas laisser croire que l'argent est perdu. */}
        {!erreur && abonnement && !abonnement.has_subscription && (
          <div className="account-empty">
            <p>On ne trouve pas encore d'abonnement sur ce compte.</p>
            <p>
              Tu viens de payer ? L'activation peut prendre une minute. Vérifie à nouveau ; si rien ne change,
              écris-nous à bonjour@grandimi.com avec l'adresse utilisée pour payer, on règle ça.
            </p>
            <button type="button" className="btn-secondary" onClick={() => { setLoading(true); setEssai((n) => n + 1); }}>
              Vérifier à nouveau
            </button>
          </div>
        )}

        {!erreur && abonnement && abonnement.has_subscription && (
          <div className="account-card">
            <div className="account-row">
              <span className="account-label">Offre actuelle</span>
              <span className="account-value">
                {abonnement.plan_label} — {formatPrix(abonnement.price_eur)} €
                {rythme(abonnement.plan_key)}
              </span>
            </div>

            {estAVie(abonnement.plan_key) ? (
              <div className="account-row">
                <span className="account-label">Accès</span>
                <span className="account-value account-a-vie">À vie ✓ · aucun autre paiement</span>
              </div>
            ) : (
            <>
            <div className="account-row">
              <span className="account-label">
                {abonnement.cancel_at_period_end ? "Accès jusqu'au" : 'Prochain paiement'}
              </span>
              <span className="account-value">
                {abonnement.cancel_at_period_end
                  ? formatDate(abonnement.next_payment_date)
                  : `${formatPrix(abonnement.price_eur)} € le ${formatDate(
                      abonnement.next_payment_date,
                    )}`}
              </span>
            </div>

            {abonnement.cancel_at_period_end ? (
              <div className="alert alert-info">
                <div>
                  Résiliation prise en compte. Ton accès reste actif jusqu'au{' '}
                  <strong>{formatDate(abonnement.next_payment_date)}</strong>, aucun
                  renouvellement ne sera prélevé ensuite.
                </div>
              </div>
            ) : (
              <button
                type="button"
                className="btn-secondary account-cancel-btn"
                onClick={() => setConfirmationOuverte(true)}
              >
                Résilier mon abonnement
              </button>
            )}
            </>
            )}

            {/* Sortie de secours permanente. Elle ouvre la page Whop de CET
                abonnement — pas la liste des commandes — et fonctionne que la
                résiliation automatique soit branchée ou non. */}
            {abonnement.manage_url && (
              <p className="account-manage-link">
                <a
                  href={abonnement.manage_url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {estAVie(abonnement.plan_key) ? 'Voir mon achat chez Whop' : 'Gérer ou résilier directement chez Whop'}
                </a>
              </p>
            )}

            {resiliationErreur && (
              <div className="alert alert-error" role="alert">
                <span className="alert-icon">!</span>
                <div>
                  <p>{resiliationErreur.texte}</p>
                  {resiliationErreur.lien && (
                    <p>
                      <a
                        href={resiliationErreur.lien}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Résilier depuis mon compte Whop
                      </a>
                    </p>
                  )}
                </div>
              </div>
            )}

            {resiliationReussie && (
              <div className="alert alert-success" role="status">
                <div>
                  Résiliation confirmée. Ton accès reste actif jusqu'au{' '}
                  <strong>{formatDate(resiliationReussie.accessUntil)}</strong>.
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {onLogout && (
        <section className="account-section">
          <button type="button" className="btn-tertiary account-deconnexion" onClick={onLogout}>
            Se déconnecter
          </button>
        </section>
      )}

      <section className="account-section account-contact">
        <h2>Nous contacter</h2>
        <p>
          Une question sur ton plan, ton paiement ou ton abonnement ? Écris-nous, on répond
          par e-mail :{' '}
          <a href="mailto:bonjour@grandimi.com?subject=Mon%20compte%20Grandimi">bonjour@grandimi.com</a>
        </p>
      </section>

      {confirmationOuverte && (
        <div className="account-modal-overlay" role="dialog" aria-modal="true">
          <div className="account-modal">
            <h2>Confirmer la résiliation ?</h2>
            <p>
              Offre <strong>{abonnement.plan_label}</strong> —{' '}
              {formatPrix(abonnement.price_eur)} €
              {rythme(abonnement.plan_key)}.
            </p>
            <p>
              Le renouvellement s'arrêtera, mais ton accès reste actif jusqu'au{' '}
              <strong>{formatDate(abonnement.next_payment_date)}</strong>.
            </p>

            <fieldset className="retour-depart">
              <legend>Pourquoi tu pars ? <span>(facultatif)</span></legend>
              <div className="retour-depart-choix">
                {MOTIFS_DEPART.map((m) => (
                  <button
                    key={m.cle}
                    type="button"
                    className={`retour-depart-bouton ${motif === m.cle ? 'actif' : ''}`}
                    aria-pressed={motif === m.cle}
                    onClick={() => setMotif(motif === m.cle ? '' : m.cle)}
                  >
                    {m.libelle}
                  </button>
                ))}
              </div>
              {MOTIFS_DEPART.find((m) => m.cle === motif)?.conseil && (
                <p className="retour-depart-conseil">{MOTIFS_DEPART.find((m) => m.cle === motif).conseil}</p>
              )}
              {motif && (
                <textarea
                  className="retour-depart-texte"
                  rows={3}
                  maxLength={1000}
                  value={texteDepart}
                  onChange={(e) => setTexteDepart(e.target.value)}
                  placeholder={motif === 'autre' ? 'Explique-nous' : 'Un mot pour nous ? (facultatif)'}
                  aria-label="Un mot pour nous"
                />
              )}
            </fieldset>

            <div className="account-modal-actions">
              <button
                type="button"
                className="btn-tertiary"
                onClick={() => setConfirmationOuverte(false)}
                disabled={resiliationEnCours}
              >
                Annuler
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={confirmerResiliation}
                disabled={resiliationEnCours}
              >
                {resiliationEnCours ? (
                  <>
                    <Spinner />
                    Résiliation...
                  </>
                ) : (
                  'Confirmer la résiliation'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AccountPage;
