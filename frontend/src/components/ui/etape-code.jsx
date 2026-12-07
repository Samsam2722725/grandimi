import { useEffect, useRef, useState } from 'react'

import apiClient from '../../lib/api'

/* Le code à 6 chiffres reçu par e-mail (07/12/2026).

   Il apparaît quand on choisit un mot de passe sur une adresse qui a DÉJÀ un
   abonnement : le serveur veut la preuve qu'on reçoit bien ses e-mails, sinon
   connaître l'adresse de quelqu'un suffisait pour prendre son compte.

   Le code part tout seul à l'ouverture. `onValider(code)` refait la création
   du compte avec le code ; s'il est faux, elle lève une erreur dont on affiche
   le message. Les classes viennent de la page qui l'affiche, pour garder son
   habillage. */
export function EtapeCode({ email, onValider, onAnnuler, champClass = '', boutonClass = '', texteClass = '' }) {
  const [code, setCode] = useState('')
  const [envoi, setEnvoi] = useState(false)
  const [erreur, setErreur] = useState('')
  const [info, setInfo] = useState('')
  const dejaEnvoye = useRef(false)

  async function envoyerCode() {
    setErreur('')
    setInfo('')
    try {
      await apiClient.demanderCode(email)
      setInfo(`On vient d’envoyer un code à ${email}. Regarde aussi tes spams.`)
    } catch (echec) {
      setErreur(echec.message || 'L’e-mail n’est pas parti. Réessaie dans un instant.')
    }
  }

  useEffect(() => {
    // Une seule fois, même si React rejoue l'effet en développement.
    if (dejaEnvoye.current) return
    dejaEnvoye.current = true
    envoyerCode()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function valider(evenement) {
    evenement.preventDefault()
    if (code.length !== 6 || envoi) return
    setEnvoi(true)
    setErreur('')
    try {
      await onValider(code)
    } catch (echec) {
      setErreur(echec.message || 'Code incorrect. Réessaie.')
      setEnvoi(false)
    }
  }

  return (
    <form onSubmit={valider} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <p className={texteClass}>
        Cette adresse a déjà un abonnement. Pour la protéger, entre le code à 6 chiffres reçu par e-mail.
      </p>
      {info && <p className={texteClass}>{info}</p>}
      <input
        className={champClass}
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={6}
        placeholder="Code à 6 chiffres"
        aria-label="Code reçu par e-mail"
        value={code}
        onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
      />
      {erreur && (
        <p className={texteClass} role="alert" style={{ color: '#ff8b7a' }}>
          {erreur}
        </p>
      )}
      <button type="submit" className={boutonClass} disabled={code.length !== 6 || envoi}>
        {envoi ? 'Vérification…' : 'Valider'}
      </button>
      <button type="button" className={texteClass} onClick={envoyerCode} style={{ background: 'none', border: 0, textDecoration: 'underline', cursor: 'pointer' }}>
        Renvoyer le code
      </button>
      {onAnnuler && (
        <button type="button" className={texteClass} onClick={onAnnuler} style={{ background: 'none', border: 0, textDecoration: 'underline', cursor: 'pointer' }}>
          Changer d’adresse
        </button>
      )}
    </form>
  )
}

export default EtapeCode
