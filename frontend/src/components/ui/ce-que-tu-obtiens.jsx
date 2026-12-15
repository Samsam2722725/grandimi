import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { MessageCircle, Send, Settings, ThumbsUp } from 'lucide-react'

import { CourbeTaille } from '@/components/ui/courbe-taille'

/* « Avec toutes les offres : », copié du paywall de Taller : une seule
   carte à la fois, qui défile toute seule, avec un titre et un seul visuel
   repris de leurs images (la liste d'actions, le chemin de jours, les
   leçons, la courbe de taille). La carte « Prédis ta taille adulte » est
   ajoutée le 21/11/2026 : depuis, la taille prédite est dans toutes les
   offres (1 mois et 1 an). Leurs cartes « Communauté exclusive » et
   « Coach IA » n'étaient pas reprises le 22/10/2026 (Grandimi ne les avait
   pas) ; elles le sont depuis le 09/12/2026, le Coach et la Communauté
   étant publiés. */
const PAUSE_APRES_CONTACT_MS = 6000 // le défilement reprend 6 s après le dernier contact
const DUREE_CARTE_MS = 2500 // 15/12/2026 (Samuel) : 3200 → 2500, un visiteur sur quatre quitte le paywall avant 11 s

// « Optimise ta taille » : comme la carte « Optimise-la » de Taller, quatre
// vraies actions, la première faite et barrée, les lignes un peu penchées.
// Toutes viennent de l'app payée (routine de GrowthPlanPage, séances de
// parcours.jsx), avec des gestes qu'un ado connaît sans explication :
// « suspension à la barre » et « cobra » ne parlaient pas (30/10/2026). Leur
// « huile de poisson » devient « une poignée de noix » : aucun complément
// pour des mineurs (30/10/2026).
const ACTIONS = [
  ['1 verre de lait + miel', '🍯🥛'],
  ['Posture du cobra 30 s', '🐍'],
  ['Une poignée de noix', '🌰'],
  ['30 s de planche', '💪'],
]

// « Guide pour grandir » : les mêmes leçons que Taller, qui sont aussi
// celles du guide Grandimi (lecons-plan.jsx).
const LECONS = [
  ['Leçon 1', 'Mythes courants sur la croissance'],
  ['Leçon 2', 'L’impact de la nutrition sur la croissance'],
  ['Leçon 3', 'Le rôle du sommeil dans la croissance'],
]

// « Programme optimal » : même message que la carte de Taller (un
// téléphone, « Routine quotidienne », un plan par niveaux de 7 jours),
// avec l'écran « Ton plan » de l'app Grandimi : 16 niveaux × 7 jours,
// piments de difficulté, trophée en fin de niveau (parcours.jsx). Le
// Niveau 2 coupé en bas et « 112 jours » disent que ça ne dure pas une
// semaine (30/10/2026).
const CHEMIN_HAUT = ['🔥', 'Jour 2', 'Jour 3', 'Jour 4']
const CHEMIN_BAS = ['🏆', 'Jour 7', 'Jour 6', 'Jour 5']

/* 15/12/2026 (Samuel : « trop dézoomé, on ne peut pas lire ») : la carte fait
   320 px de haut ; plutôt que de réduire ces dessins (illisible), on les
   raccourcit à leur vraie taille. Pour revenir aux dessins complets (avec le
   2e rang de jours, le Niveau 2 et la 2e réponse du Coach) : passer à false. */
const PROGRAMME_COMPACT = true
const COACH_COMPACT = true

export function TelephonePlan() {
  return (
    <div className="cqo-tel-zone">
      <span className="cqo-tel-etiquette">Routine quotidienne 📅</span>
      <div className="cqo-tel" aria-hidden="true">
        <div className="cqo-tel-tete">
          <strong>Ton plan</strong>
          <span className="cqo-tel-reglages"><Settings size={14} /></span>
        </div>
        <div className="cqo-tel-onglets">
          <span className="is-actif">Exercices</span>
          <span>Nutrition</span>
          <span>Routine</span>
        </div>
        {/* La jauge « Vers ta taille maximale » : où il en est aujourd'hui,
            le trophée au jour 112. Aucun centimètre, aucune toise. */}
        <div className="cqo-tel-bandeau">
          <span className="cqo-tel-jauge-titre">Vers ta taille maximale</span>
          <span className="cqo-tel-jauge"><span className="cqo-tel-jauge-point" /></span>
          <span className="cqo-tel-jauge-bornes">
            <span>Toi aujourd’hui</span>
            <span className="cqo-tel-jauge-fin">🏆 Jour 112</span>
          </span>
        </div>
        <div className="cqo-tel-niveau">
          <span>Niveau 1 🌶️</span>
          <span>1/7</span>
        </div>
        <span className="cqo-tel-barre"><span /></span>
        <div className={`cqo-tel-chemin${PROGRAMME_COMPACT ? " cqo-tel-chemin--court" : ""}`}>
          {CHEMIN_HAUT.map((c, i) => (
            <span key={c} className={`cqo-tel-jour${i === 0 ? ' is-fait' : ''}${i === 1 ? ' is-suivant' : ''}`}>{c}</span>
          ))}
          {!PROGRAMME_COMPACT && CHEMIN_BAS.map((c) => (
            <span key={c} className="cqo-tel-jour">{c}</span>
          ))}
        </div>
        {!PROGRAMME_COMPACT && (
          <div className="cqo-tel-niveau cqo-tel-niveau--suite">
            <span>Niveau 2 🌶️🌶️</span>
            <span>0/7</span>
          </div>
        )}
      </div>
    </div>
  )
}

/* Carte « Coach Grandimi 24h/24 » (09/12/2026), copiée de « Coach IA 24h/24 »
   de Taller : un téléphone coupé par le bas, une conversation, et la question
   qui flotte devant avec le bouton d'envoi. Les réponses sont celles du vrai
   Coach (coach-textes.js). On écrit « Coach Grandimi » et non « Coach IA » :
   c'est un coach automatique, pas une IA (le Coach le dit lui-même). Aucun cm. */
export function TelephoneCoach() {
  return (
    <div className="cqo-tel-zone cqo-tel-zone--coach">
      <div className="cqo-tel" aria-hidden="true">
        <div className="cqo-tel-tete">
          <strong>Coach Grandimi</strong>
          <span className="cqo-tel-reglages"><Settings size={14} /></span>
        </div>
        <div className="cqo-chat">
          {/* Samuel (09/12/2026) : les questions que TOUT LE MONDE se pose, avec une
              réponse utile, pas de chiffres ni de flou. Les réponses reprennent
              celles du vrai Coach (coach-textes.js : « quand » et « potentiel-calcul »). */}
          <p className="cqo-bulle cqo-bulle--moi">Je vais faire combien à la fin ?</p>
          <p className="cqo-bulle cqo-bulle--coach">
            Salut ! D’après ton profil, tu peux atteindre 1 m 82 avec ton plan 🔥
          </p>
          {!COACH_COMPACT && <p className="cqo-bulle cqo-bulle--moi">Et au pire, je fais combien ?</p>}
          {!COACH_COMPACT && (
          <p className="cqo-bulle cqo-bulle--coach">
            Même au plus bas, tu fais au moins 1 m 78. T’es pas cuit 😉
          </p>
          )}
        </div>
      </div>
      <div className="cqo-question" aria-hidden="true">
        <span>Comment gagner des cm ?</span>
        <span className="cqo-question-envoi"><Send size={18} /></span>
      </div>
    </div>
  )
}

/* Carte « Communauté exclusive » (09/12/2026), copiée de Taller : deux posts
   avec bouton « j'aime » et réponses. Samuel (09/12/2026) ne veut pas de
   « Équipe Grandimi » : on ne met donc aucun auteur. Volontairement pas de
   faux pseudos, fausse taille ni faux compteurs : ce seraient de faux ados
   (communauté pour mineurs). */
const POSTS_COMMUNAUTE = [
  ['Étirements pour grandir : arnaque ou pas ? 💀', 'On entend partout qu’on peut gagner des cm en s’étirant chaque jour. Qu’est-ce qui marche vraiment ?'],
  ['Se coucher à minuit, ça bloque la croissance ? 😴', 'Dis-nous à quelle heure tu te couches et ce qui te fait veiller. On compare ensemble.'],
]

export function ExemplesCommunaute() {
  return (
    <ul className="cqo-posts" aria-hidden="true">
      {POSTS_COMMUNAUTE.map(([titre, texte]) => (
        <li key={titre}>
          <div className="cqo-post">
            <strong>{titre}</strong>
            <span className="cqo-post-texte">{texte}</span>
          </div>
          <div className="cqo-post-actions">
            <span><ThumbsUp size={14} /></span>
            <span><MessageCircle size={14} /></span>
          </div>
        </li>
      ))}
    </ul>
  )
}

/* 15/12/2026 (Samuel : « les images ne sont toujours pas cadrées ») : la carte
   a une hauteur fixe (320 px, comme Taller) et certains visuels (le téléphone
   du programme, le Coach, les posts) étaient plus hauts et coupés en bas. Ici,
   on mesure le visuel et on le réduit juste assez pour qu'il tienne en entier
   dans la carte ; s'il tient déjà, il n'est pas touché. Le recalcul suit la
   taille de la carte (largeur de l'écran) et du visuel. */
function VisuelAjuste({ children }) {
  const boite = useRef(null)
  const contenu = useRef(null)

  useLayoutEffect(() => {
    const b = boite.current
    const c = contenu.current
    const carte = b?.parentElement
    if (!b || !c || !carte) return undefined

    const MARGE_BAS = 16
    const ajuster = () => {
      c.style.transform = 'none'
      b.style.height = ''
      const naturelle = c.offsetHeight
      const haut = b.getBoundingClientRect().top - carte.getBoundingClientRect().top
      const dispo = carte.clientHeight - haut - MARGE_BAS
      if (naturelle > 0 && dispo > 0 && naturelle > dispo) {
        const echelle = dispo / naturelle
        c.style.transform = `scale(${echelle})`
        b.style.height = `${Math.ceil(naturelle * echelle)}px`
      }
    }

    ajuster()
    const suivi = new ResizeObserver(ajuster)
    suivi.observe(carte)
    suivi.observe(c)
    document.fonts?.ready?.then(ajuster)
    return () => suivi.disconnect()
  }, [])

  return (
    <div ref={boite} className="cqo-visuel">
      <div ref={contenu} style={{ transformOrigin: 'top center' }}>{children}</div>
    </div>
  )
}

export function CeQueTuObtiens({ prediction = {} } = {}) {
  // La puce « Calculée pour toi » partait avec la carte « Optimise ta taille » (retirée le 21/11/2026).
  void prediction

  const cartes = [
    // « Optimise ta taille » retirée le 21/11/2026 (Samuel) ; VisuelActions la garde en code.
    { titre: 'Programme optimal', visuel: <TelephonePlan /> },
    // Juste après le programme, avec un cadenas à la place de la taille (21/11/2026).
    { titre: 'Prédis ta taille', visuel: <CourbeTaille cadenas grand /> },
    // 09/12/2026 : le Coach et la Communauté existent dans l'app payée, on les montre comme Taller.
    { titre: 'Coach Grandimi 24h/24', visuel: <TelephoneCoach /> },
    { titre: 'Communauté exclusive', visuel: <ExemplesCommunaute /> },
    {
      titre: 'Guide pour grandir',
      visuel: (
        <ul className="cqo-lecons">
          {LECONS.map(([titre, sujet], i) => (
            <li key={titre} className={i === 0 ? 'is-ouverte' : ''}>
              <span className="cqo-pastille" aria-hidden="true">{i === 0 ? '📖' : '🔒'}</span>
              <span className="cqo-lecon">
                <strong>{titre}</strong>
                <span>{sujet}</span>
              </span>
            </li>
          ))}
        </ul>
      ),
    },
  ]

  const liste = useRef(null)
  const [actif, setActif] = useState(0)
  const dernierContact = useRef(0)

  // Défile tout seul, comme chez Taller, sauf si l'appareil demande moins
  // d'animations. 15/12/2026 : un contact (même pour faire défiler la page)
  // ne coupe plus le défilement pour toujours, il le met en pause 6 secondes.
  useEffect(() => {
    const reduit = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (reduit) return undefined
    const id = setInterval(() => {
      if (Date.now() - dernierContact.current < PAUSE_APRES_CONTACT_MS || !liste.current) return
      const suivant = (Math.round(liste.current.scrollLeft / liste.current.clientWidth) + 1) % cartes.length
      liste.current.scrollTo({ left: suivant * liste.current.clientWidth, behavior: 'smooth' })
    }, DUREE_CARTE_MS)
    return () => clearInterval(id)
  }, [cartes.length])

  return (
    <section className="cqo" aria-label="Ce que tu obtiendras">
      <p className="cqo-intro">Voici ce que tu obtiendras :</p>
      <ul
        ref={liste}
        className="cqo-liste"
        onScroll={(e) => setActif(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        onPointerDown={() => { dernierContact.current = Date.now() }}
      >
        {cartes.map(({ titre, visuel }) => (
          <li key={titre} className="cqo-carte">
            <h3>{titre}</h3>
            <VisuelAjuste>{visuel}</VisuelAjuste>
          </li>
        ))}
      </ul>
      <div className="cqo-points" aria-hidden="true">
        {cartes.map(({ titre }, i) => (
          <span key={titre} className={i === actif ? 'is-actif' : ''} />
        ))}
      </div>
      {/* Vrai : l'estimation utilise les courbes OMS et Khamis-Roche
          (onboarding/content.jsx). Ces noms ne parlent à personne : on dit
          seulement que c'est basé sur la science, sans logo (22/10/2026). */}
      <p className="cqo-science">🔬 Basé sur la science de la croissance</p>
    </section>
  )
}

/* La liste d'actions de la carte « Optimise ta taille », réutilisée dans le
   questionnaire (« Voilà comment on t'amène à ta taille maximale »). */
export function VisuelActions() {
  return (
    <ul className="cqo-actions">
      {ACTIONS.map(([action, icone], i) => (
        <li key={action} className={i === 0 ? 'is-faite' : ''}>
          <span className="cqo-case" aria-hidden="true">{i === 0 ? '✓' : ''}</span>
          <span className="cqo-action"><strong>{action} {icone}</strong></span>
        </li>
      ))}
    </ul>
  )
}

/* La phrase qui résume ce qu'on obtient, sous le titre du paywall, comme chez
   Taller (« Accès illimité à Taller : routine quotidienne… ») : grise, centrée,
   sans fond ni carte. 22/11/2026, demande de Samuel : dire que le plan est
   personnalisé et que la taille adulte prédite est incluse (dans le 1 mois et
   le 1 an). La ligne « Ce que tu obtiendras : » reste juste au-dessus des cartes. */
export function PhraseAcces() {
  /* 24/11/2026 (Samuel) : même construction que Taller (« Accès illimité à
     Taller : routine quotidienne, communauté privée… »), tout en gris, avec
     seulement ce que Grandimi donne vraiment, la taille adulte prédite en tête. */
  return (
    <p className="cqo-acces">
      Accès illimité à Grandimi : prédiction de ta taille adulte, routine quotidienne, coach, communauté privée, nutrition et exercices personnalisés pour optimiser ta croissance.
    </p>
  )
}
