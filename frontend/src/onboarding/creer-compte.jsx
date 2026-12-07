import { useEffect, useState } from 'react'
import { ArrowLeft, Eye, EyeOff } from 'lucide-react'

import Spinner from '../components/Spinner'
import { EtapeCode } from '../components/ui/etape-code'
import apiClient from '../lib/api'

/* « Génère ton potentiel » : l'écran de création du compte, copié sur
   Talltry (25/11/2026, Samuel : « exactement comme eux, sauf le nom »).
   Mêmes mots, même ordre : un titre dont le 2e mot est en italique serif, une
   phrase grise, l'e-mail, le mot de passe avec son œil, le bouton « Générer »
   (éteint tant que les deux champs ne sont pas bons), la phrase de
   consentement en petit, puis « Déjà un compte ? Se connecter ».

   Différences voulues : « Grandimi » à la place de leur nom, « conditions de
   vente » à la place de « CGU » (nous n'avons pas de CGU), orange à la place
   du violet, une flèche de retour, et le mot de passe expliqué (8 caractères
   minimum) dans son champ.

   Le compte est créé tout de suite, avec son mot de passe : le calcul et le
   paiement se font ensuite sur ce compte (plus d'écran « choisis ton mot de
   passe » après le paiement). Un compte qui existe déjà n'est jamais
   réécrit : le serveur répond 409 et on propose « Se connecter ». */
const EMAIL_VALIDE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const LONGUEUR_MIN = 8

export function EcranCreerCompte({ onCree, onRetour, onSeConnecter }) {
  const [email, setEmail] = useState(() => {
    try {
      return localStorage.getItem('userEmail') || ''
    } catch {
      return ''
    }
  })
  // Le prénom est facultatif : il sert aux écrans « Samuel, ton plan… » et aux e-mails.
  const [prenom, setPrenom] = useState(() => {
    try {
      return localStorage.getItem('userPrenom') || ''
    } catch {
      return ''
    }
  })
  const [motDePasse, setMotDePasse] = useState('')
  const [voir, setVoir] = useState(false)
  const [envoi, setEnvoi] = useState(false)
  const [erreur, setErreur] = useState('')
  const [dejaUnCompte, setDejaUnCompte] = useState(false)
  // L'adresse a déjà un abonnement : le serveur veut le code reçu par e-mail.
  const [codeRequis, setCodeRequis] = useState(false)

  // L'italique serif est chargé ici et pas dans index.html : seule cette
  // page l'utilise, l'accueil n'a pas à le télécharger.
  useEffect(() => {
    if (document.getElementById('police-instrument-serif')) return
    const lien = document.createElement('link')
    lien.id = 'police-instrument-serif'
    lien.rel = 'stylesheet'
    lien.href = 'https://fonts.bunny.net/css?family=instrument-serif:400i&display=swap'
    document.head.appendChild(lien)
  }, [])

  const adresse = email.trim()
  const pret = EMAIL_VALIDE.test(adresse) && motDePasse.length >= LONGUEUR_MIN

  function terminer(reponse) {
    localStorage.setItem('user', JSON.stringify(reponse.user))
    localStorage.setItem('token', reponse.token)
    localStorage.setItem('userEmail', adresse)
    onCree(adresse, prenom)
  }

  async function envoyer(evenement) {
    evenement.preventDefault()
    if (!pret || envoi) return
    setEnvoi(true)
    setErreur('')
    setDejaUnCompte(false)
    try {
      terminer(await apiClient.signup({ email: adresse, password: motDePasse }))
    } catch (echec) {
      if (echec.status === 409) {
        /* Compte qui a déjà un mot de passe (07/12/2026) : on essaie de le
           connecter avec celui qu'il vient de taper, et le calcul continue
           sur son compte. Avant, « Se connecter » l'emmenait hors du
           questionnaire et ses réponses ne servaient plus. */
        try {
          terminer(await apiClient.login({ email: adresse, password: motDePasse }))
          return
        } catch {
          setDejaUnCompte(true)
          setErreur('Un compte existe déjà avec cette adresse, avec un autre mot de passe.')
        }
      } else if (echec.status === 403 && echec.details?.code_requis) {
        setCodeRequis(true)
      } else {
        setErreur(echec.message || 'La création du compte a échoué. Réessaie dans un instant.')
      }
      setEnvoi(false)
    }
  }

  if (codeRequis) {
    return (
      <div className="night cc">
        <button type="button" className="cc-retour" onClick={() => setCodeRequis(false)} aria-label="Retour">
          <ArrowLeft size={20} aria-hidden="true" />
        </button>
        <h1 className="cc-titre">
          Vérifie <em>ton e-mail</em>
        </h1>
        <EtapeCode
          email={adresse}
          champClass="cc-champ"
          boutonClass="funnel-cta cc-bouton"
          texteClass="cc-sous"
          onAnnuler={() => setCodeRequis(false)}
          onValider={async (code) => terminer(await apiClient.signup({ email: adresse, password: motDePasse, code }))}
        />
      </div>
    )
  }

  return (
    <div className="night cc">
      <button type="button" className="cc-retour" onClick={onRetour} aria-label="Retour">
        <ArrowLeft size={20} aria-hidden="true" />
      </button>

      <h1 className="cc-titre">
        Génère <em>ton potentiel</em>
      </h1>
      <p className="cc-sous">Crée ton compte : on calcule ton potentiel et on te génère ta routine.</p>

      <form className="cc-form" onSubmit={envoyer} noValidate>
        <input
          className="cc-champ"
          type="text"
          name="prenom"
          autoComplete="given-name"
          autoCapitalize="words"
          enterKeyHint="next"
          placeholder="Prénom (facultatif)"
          aria-label="Prénom"
          value={prenom}
          onChange={(e) => setPrenom(e.target.value)}
        />

        <input
          className="cc-champ"
          type="email"
          name="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="next"
          placeholder="nom@exemple.com"
          aria-label="E-mail"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <div className="cc-champ-mdp">
          <input
            className="cc-champ"
            type={voir ? 'text' : 'password'}
            name="password"
            autoComplete="new-password"
            enterKeyHint="go"
            placeholder="Mot de passe"
            aria-label="Mot de passe"
            value={motDePasse}
            onChange={(e) => setMotDePasse(e.target.value)}
          />
          <button
            type="button"
            className="cc-oeil"
            onClick={() => setVoir((v) => !v)}
            aria-label={voir ? 'Cacher le mot de passe' : 'Afficher le mot de passe'}
          >
            {voir ? <EyeOff size={22} aria-hidden="true" /> : <Eye size={22} aria-hidden="true" />}
          </button>
        </div>

        <p className="cc-aide">8 caractères minimum</p>

        {erreur && (
          <p className="cc-erreur" role="alert">
            {erreur}
            {dejaUnCompte && onSeConnecter && (
              <>
                {' '}
                <button type="button" className="cc-lien" onClick={onSeConnecter}>
                  Se connecter
                </button>
              </>
            )}
          </p>
        )}

        <button type="submit" className="funnel-cta cc-bouton" disabled={!pret || envoi}>
          {envoi ? (
            <>
              <Spinner />
              Création…
            </>
          ) : (
            'Générer'
          )}
        </button>
      </form>

      <p className="cc-consent">
        En créant ton compte, tu acceptes les <a href="/cgv.html" target="_blank" rel="noopener">conditions de vente</a> et la{' '}
        <a href="/privacy.html" target="_blank" rel="noopener">politique de confidentialité</a>, et que Grandimi enregistre tes
        réponses (taille, poids, sommeil…) pour calculer et suivre ta prédiction.
      </p>

      {onSeConnecter && (
        <p className="cc-connexion">
          Déjà un compte ?{' '}
          <button type="button" className="cc-lien cc-lien--fort" onClick={onSeConnecter}>
            Se connecter
          </button>
        </p>
      )}
    </div>
  )
}

export default EcranCreerCompte
