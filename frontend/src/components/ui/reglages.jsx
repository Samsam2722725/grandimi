import { useEffect, useState } from 'react';
import { ChevronLeft, CreditCard, FileText, LineChart, LogOut, Mail, Ruler, Shield, SlidersHorizontal, Star, Trash2, X } from 'lucide-react';

/* Les réglages, copiés de ceux de Taller (le bouton ⚙︎ en haut à droite) :
   mettre à jour ses données, le support, la méthode de prédiction, puis
   confidentialité, conditions et déconnexion. On y ajoute
   l'abonnement, qui chez nous a sa page. */

// L'e-mail de suppression est déjà écrit ; il demande aussi la résiliation, pour que Whop cesse de facturer.
const MAIL_SUPPRESSION = `mailto:bonjour@grandimi.com?subject=${encodeURIComponent('Supprimer mon compte Grandimi')}&body=${encodeURIComponent(
  'Bonjour,\r\n\r\nJe veux supprimer mon compte Grandimi et toutes mes données. Résilie aussi mon abonnement s’il est encore actif.\r\n\r\nMon e-mail (celui de mon compte) : ',
)}`;

/* « Évalue-nous » : des étoiles et, si le client veut, une idée pour
   s'améliorer. Sauvegardé en base (table retours_clients), pas envoyé par
   e-mail : on peut le compter et le relire. */
function Avis({ onEnvoyer }) {
  const [note, setNote] = useState(0);
  const [texte, setTexte] = useState('');
  const [etat, setEtat] = useState('');

  const envoyer = async () => {
    setEtat('envoi');
    try {
      await onEnvoyer({ type: 'avis', note, texte: texte.trim() });
      setEtat('ok');
    } catch {
      setEtat('erreur');
    }
  };

  if (etat === 'ok') {
    return (
      <div className="reglages-methode">
        <p><strong>Merci !</strong> On lit tous les avis, et ils décident de ce qu’on améliore.</p>
      </div>
    );
  }

  return (
    <div className="reglages-methode">
      <p>Ton avis nous aide à améliorer Grandimi. Combien d’étoiles ?</p>
      <div className="avis-etoiles" role="radiogroup" aria-label="Ta note sur 5">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={note === n}
            aria-label={`${n} étoile${n > 1 ? 's' : ''}`}
            className={note >= n ? 'actif' : ''}
            onClick={() => setNote(n)}
          >
            <Star size={38} fill={note >= n ? 'currentColor' : 'none'} aria-hidden="true" />
          </button>
        ))}
      </div>
      <textarea
        className="avis-texte"
        rows={4}
        maxLength={1000}
        value={texte}
        onChange={(e) => setTexte(e.target.value)}
        placeholder="Une idée pour nous améliorer ? (facultatif)"
        aria-label="Une idée pour nous améliorer"
      />
      <button type="button" className="reglages-bouton-plein" disabled={!note || etat === 'envoi'} onClick={envoyer}>
        {etat === 'envoi' ? 'Envoi…' : 'Envoyer'}
      </button>
      {etat === 'erreur' && <p className="avis-erreur">Impossible d’envoyer pour l’instant. Réessaie dans un instant.</p>}
    </div>
  );
}

function Methode() {
  return (
    <div className="reglages-methode reglages-methode--texte">
      <p>Pour estimer ta taille adulte, on utilise :</p>
      <ul className="reglages-puces">
        {['Ta taille et ton poids', 'Ton âge', 'Ton sexe', 'La taille de tes parents', 'Ton sommeil', 'Ton sport', 'Ce que tu manges'].map((x) => <li key={x}>{x}</li>)}
      </ul>
      <p>
        La taille de tes parents et ta taille actuelle pour ton âge pèsent le plus. Le calcul part d’une méthode
        utilisée par les pédiatres, puis compare ta taille à celle des jeunes de ton âge sur les courbes de croissance
        de référence.
      </p>
      <p>
        Tes habitudes (sommeil, sport, alimentation) décident si tu atteins le haut ou le bas de ta fourchette.
        Aucune méthode ne peut prédire ta taille au centimètre près : c’est une estimation, et elle se recalcule
        à chaque nouvelle mesure.
      </p>
    </div>
  );
}

export function Reglages({ onFermer, onMesure, onAbonnement, onDeconnexion, onEnvoyerRetour, preferences }) {
  const [page, setPage] = useState(null);

  useEffect(() => {
    const touche = (e) => { if (e.key === 'Escape') onFermer(); };
    window.addEventListener('keydown', touche);
    return () => window.removeEventListener('keydown', touche);
  }, [onFermer]);

  const LIGNES = [
    ...(onEnvoyerRetour ? [{ Icone: Star, libelle: 'Évalue-nous', action: () => setPage('avis') }] : []),
    { Icone: Ruler, libelle: 'Mettre à jour ma taille', action: onMesure },
    { Icone: SlidersHorizontal, libelle: 'Mes préférences', action: () => setPage('preferences') },
    { Icone: Mail, libelle: 'Contacter le support', lien: 'mailto:bonjour@grandimi.com?subject=Mon%20plan%20Grandimi' },
    { Icone: LineChart, libelle: 'Méthode de prédiction de taille', action: () => setPage('methode') },
    { Icone: CreditCard, libelle: 'Mon abonnement', action: onAbonnement },
  ];

  return (
    <div className="reglages" role="dialog" aria-modal="true" aria-label="Paramètres">
      <div className="reglages-haut">
        {page ? (
          <button type="button" className="reglages-bouton-rond" onClick={() => setPage(null)} aria-label="Retour">
            <ChevronLeft size={22} aria-hidden="true" />
          </button>
        ) : <span />}
        <h2 className="reglages-titre">{page === 'methode' ? 'Notre méthode' : page === 'preferences' ? 'Mes préférences' : page === 'suppression' ? 'Supprimer mon compte' : page === 'avis' ? 'Évalue-nous' : 'Paramètres'}</h2>
        <button type="button" className="reglages-bouton-rond" onClick={onFermer} aria-label="Fermer">
          <X size={22} aria-hidden="true" />
        </button>
      </div>

      {page === 'avis' ? <Avis onEnvoyer={onEnvoyerRetour} /> : page === 'methode' ? <Methode /> : page === 'preferences' ? <div className="reglages-preferences">{preferences}</div> : page === 'suppression' ? (
        <div className="reglages-methode">
          <p>
            Avant de supprimer ton compte, <strong>résilie ton abonnement</strong> : sinon il continue d’être facturé,
            même sans compte, et tu ne pourras plus te connecter pour l’arrêter.
          </p>
          <p>La suppression efface ton compte et toutes tes données. On te répond par e-mail pour confirmer.</p>
          {onAbonnement && (
            <button type="button" className="reglages-bouton-plein" onClick={onAbonnement}>Résilier mon abonnement</button>
          )}
          <a className="reglages-lien-danger" href={MAIL_SUPPRESSION}>Continuer la suppression</a>
        </div>
      ) : (
        <>
          <ul className="reglages-liste">
            {LIGNES.map(({ Icone, libelle, action, lien }) => (
              <li key={libelle}>
                {lien ? (
                  <a className="reglages-ligne" href={lien}><Icone size={22} aria-hidden="true" />{libelle}</a>
                ) : (
                  <button type="button" className="reglages-ligne" onClick={action}><Icone size={22} aria-hidden="true" />{libelle}</button>
                )}
              </li>
            ))}
            {/* Comme Taller : « Supprimer mon compte » en rouge. Une fenêtre prévient d'abord de résilier l'abonnement. */}
            <li>
              <button type="button" className="reglages-ligne reglages-ligne--danger" onClick={() => setPage('suppression')}>
                <Trash2 size={22} aria-hidden="true" />Supprimer mon compte
              </button>
            </li>
            {onDeconnexion && (
              <li>
                <button type="button" className="reglages-ligne reglages-ligne--sortie" onClick={onDeconnexion}>
                  <LogOut size={22} aria-hidden="true" />Se déconnecter
                </button>
              </li>
            )}
          </ul>
          <p className="reglages-pied">
            <a href="/privacy.html"><Shield size={14} aria-hidden="true" /> Confidentialité</a>
            <a href="/cgv.html"><FileText size={14} aria-hidden="true" /> Conditions</a>
          </p>
        </>
      )}
    </div>
  );
}
