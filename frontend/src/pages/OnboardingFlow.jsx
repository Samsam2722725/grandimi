import { useEffect, useMemo, useRef, useState } from 'react'
import { BarChart3, Check, Dna, Hourglass, ListChecks, Lock, Mail, ShieldCheck, User, Users } from 'lucide-react'

import { FunnelShell, FunnelButton } from '@/components/ui/funnel-shell'
import { AnalyseEnCours } from '@/components/ui/analyse-en-cours'
import { EcranEngagement } from '../onboarding/engagement'
import { EcranCreerCompte } from '../onboarding/creer-compte'
import { AVIS } from '../lib/avis-clients'
import '../styles/funnel.css'

import apiClient from '../lib/api'
import { mockPredictHeight } from '../lib/mock-api'
import {
  tunnelAbandonne,
  tunnelDemarre,
  tunnelEtapeVue,
  estimationDemandee,
  estimationEchouee,
  estimationObtenue,
  emailSaisi,
} from '../lib/analytics'

import {
  etapesPour,
  CHAPITRES,
  chapitreDe,
  texteEtape,
  OPTIONS_REGLES,
  TYPE_ETAPE,
  OPTIONS_MOTIVATION,
  OPTIONS_SPORTS,
  OPTIONS_EXERCICE_FREQ,
  OPTIONS_PROCHES,
  OPTIONS_ORIGINE,
  EcranDouleursBenefices,
  EcranSymptomes,
  EcranCitationAnalyser,
  CartesSexe,
  CartesDuo,
  SYMBOLE_PROFIL,
  QuestionCalcul,
  QUESTIONS_CALCUL,
  EcranObjectifs,
  ChoixAvecPhrase,
  OPTIONS_BLOCAGE,
  OPTIONS_TEMPS,
  EcranPousseeCompte,
  EcranCreeHabitudes,
  OPTIONS_PILOSITE_AISSELLES,
  OPTIONS_PILOSITE_VISAGE,
  OPTIONS_EPAULES,
  OPTIONS_ODEUR,
  OPTIONS_ACNE,
  OPTIONS_MUSCLES,
  OPTIONS_VOIX,
  OPTIONS_CROISSANCE_LENTE,
  OPTIONS_VITESSE_CROISSANCE,
  ListeChoixUnique,
  ListeChoixMultiple,
  MoletteTailleCm,
  MoletteTailleAvecInconnu,
  MolettePoidsKg,
  MolettePointure,
  MoletteTailleReve,
  tailleReveParDefaut,
  pointureParDefaut,
  MoletteTaillePoids,
  MoletteParents,
  MoletteDateNaissance,
  MoletteSommeil,
  EcranPlanSurMesure,
  EcranInvestirEnToi,
  EcranPreuveScience,
  EcranPreuveAvis,
  nettoyerPrenom,
  EcranModelePrediction,
  EcranPrecision,
  EcranResultatsLongTerme,
  EcranPotentielGain,
  EcranOptimiserPotentiel,
  EcranGrandimiAide,
  EcranActionsDuJour,
  EcranPlanQuotidien,
  EcranLecons,
  EcranHeightTracker,
  EcranVeriteBrutale,
  EcranEtudesPubliees,
  EcranAvisUtilisateurs,
  EcranPlusQueGenes,
  EcranCitationGenetique,
  EcranDecouvrirPotentiel,
  EcranBonneNouvelle,
  EcranProfilCroissance,
  verdictAge,
  OPTIONS_COUCHER,
  OPTIONS_TELEPHONE,
  OPTIONS_ASSIS,
  OPTIONS_POSTURE,
  OPTIONS_PROTEINES,
  OPTIONS_LAITAGES,
  OPTIONS_POURQUOI,
} from '../onboarding/content.jsx'
import {
  ageDepuisNaissance,
  construirePayloadPrediction,
  fusionnerResultatPrediction,
  TAILLE_PERE_INCONNUE_CM,
  TAILLE_MERE_INCONNUE_CM,
} from '../onboarding/payload'

const STOCKAGE = 'grandimi:onboarding-v2'
// Change à chaque fois que l'ordre des écrans change (cf. index sauvegardé).
const ORDRE_VERSION = 'taller-2026-11-23'
// Ordre d'avant le retrait de « Qui es-tu ? » (23/11/2026) : tout écran après
// le 2e (numéro 1, le profil) recule d'un cran, pour que celui qui avait
// commencé reprenne au bon écran et pas un de plus loin.
const ORDRE_AVANT_SANS_PROFIL = 'taller-2026-10-31'

function anneeParDefaut() {
  return new Date().getFullYear() - 18
}

function reponsesInitiales() {
  const naissance = { jour: 1, mois: 1, annee: anneeParDefaut() }
  return {
    profil: 'ado',
    motivation: [],
    coucher: null,
    telephone: null,
    assis: null,
    posture: null,
    proteines: null,
    laitages: null,
    pourquoi: null,
    sexe: null,
    naissance,
    // Calculé dès l'état initial, et pas seulement à la première
    // interaction : tant que l'utilisateur ne touche aucune molette, cette
    // valeur par défaut doit déjà être un âge valide, sinon l'écran reste
    // bloqué sur un continuer désactivé sans qu'aucune action ne l'explique.
    age: ageDepuisNaissance(naissance.annee, naissance.mois, naissance.jour),
    taille: 170,
    poids: 55,
    pointure: null,
    sports: [],
    exerciceFreq: null,
    sommeil: 8,
    pere: null,
    mere: null,
    proches: [],
    pilositeAisselles: null,
    regles: null,
    pilositeVisage: null,
    vitesseCroissance: null,
    epaules: null,
    odeur: null,
    acne: null,
    muscles: null,
    origine: null,
    symptomes: [],
    objectifs: [],
    blocage: null,
    blocageAutre: '',
    // DEV : ?calcul=fait saute les 2 questions du calcul (captures du parcours).
    minutesJour: import.meta.env.DEV && parametreDev('calcul') ? '15' : null,
    joursSemaine: import.meta.env.DEV && parametreDev('calcul') ? '5' : null,
    temps: null,
    voix: null,
    croissanceLente: null,
    // Vide tant que la question n'est pas posée : pas de faux objectif.
    tailleIdeale: null,
  }
}

function unitesInitiales() {
  return { taille: 'cm', poids: 'kg', pere: 'cm', mere: 'cm', pointure: 'eu', tailleIdeale: 'cm' }
}

function chargerEtat() {
  try {
    const brut = localStorage.getItem(STOCKAGE)
    if (!brut) return null
    const donnees = JSON.parse(brut)
    // Reprise aussi sur l'écran e-mail : l'état de l'envoi n'est pas
    // sauvegardé, donc on y revient simplement devant le champ e-mail vide.
    // L'ancienne version renvoyait à l'écran 1 : un rechargement à cet
    // endroit (vérifier son adresse dans Gmail…) effaçait les 33 réponses.
    return donnees
  } catch {
    return null
  }
}

function basculerDansListe(liste, valeur, exclusif) {
  const ensemble = liste || []
  if (exclusif && valeur === exclusif) {
    return ensemble.includes(exclusif) ? [] : [exclusif]
  }
  const sansExclusif = ensemble.filter((v) => v !== exclusif)
  return sansExclusif.includes(valeur)
    ? sansExclusif.filter((v) => v !== valeur)
    : [...sansExclusif, valeur]
}

const EMAIL_VALIDE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/* Les mots de Taller (31/10/2026), sauf « Scan des données ADN » : on ne
   lit aucun ADN, on part de la taille des parents. */
/* Étapes du calcul, refaites le 23/11/2026 (Samuel : « on dirait pas que ça
   va vraiment le faire grandir, ni que c'est personnalisé, ni qu'il y a une
   prédiction »). Des mots simples qui disent ce qu'il y gagne ; chaque étape
   terminée montre une ligne tirée de SES réponses (voir detailsCalcul). */
const ETAPES_ANALYSE = [
  { label: 'On regarde ta taille et ta famille', seuil: 25, Icone: BarChart3 },
  { label: 'On trace ta courbe de croissance', seuil: 50, Icone: Hourglass },
  { label: 'On calcule ta taille adulte', seuil: 75, Icone: Dna },
  { label: 'On construit ton plan pour grandir plus', seuil: 100, Icone: ListChecks },
]

/* Une ligne par étape, uniquement avec ce qu'il a répondu : rien d'inventé.
   La 3e est la prédiction, floutée avec un cadenas : on ne montre jamais de
   centimètres avant le paywall. */
function detailsCalcul(r) {
  const age = Math.floor(Number(r.age))
  const taille = Math.round(Number(r.taille))
  const poids = Math.round(Number(r.poids))
  const pere = Math.round(Number(r.pere))
  const mere = Math.round(Number(r.mere))
  const sommeil = Number(r.sommeil)
  const moi = [age > 0 ? age + ' ans' : null, taille > 0 ? taille + ' cm' : null, poids > 0 ? poids + ' kg' : null].filter(Boolean).join(' · ')
  const parents = pere > 0 && mere > 0 ? 'Parents : ' + pere + ' et ' + mere + ' cm' : null
  return [
    [moi, parents].filter(Boolean).join(' · ') || 'Ton âge, ta taille, ta famille',
    'Une courbe rien que pour toi',
    'cadenas',
    sommeil > 0 ? 'Ton sommeil (' + String(sommeil).replace('.', ',') + ' h), ton sport, tes repas' : 'Ton sommeil, ton sport, tes repas',
  ]
}

const DUREE_MONTEE_MS = 11000
const PLAFOND_ATTENTE = 96
const DUREE_FINALE_MS = 550
// Animation complète « on assemble ton plan », jouée avant l'e-mail.
// 16 s (21/11/2026, Samuel) : le temps de lire les étapes et les avis.
const DUREE_INTRO_MS = 16000

/* L'anneau monte tout seul dès que l'écran s'affiche — pas besoin d'avoir
   soumis l'e-mail pour ça — et plafonne à 96 % tant que le serveur n'a pas
   répondu. `pretALivrer` (resultatApi non nul) relance une seconde montée,
   courte, de la valeur courante jusqu'à 100 % : l'anneau termine toujours
   sa course au lieu d'être coupé net par le changement d'écran. */
/* `arret` (21/11/2026) : l'anneau s'arrête à ce pourcentage tant que la
   question du calcul n'a pas de réponse, puis repart. */
function useProgressionAnimee(actif, pretALivrer, arret = null) {
  const [pourcentage, setPourcentage] = useState(0)
  const [complet, setComplet] = useState(false)
  const pourcentageRef = useRef(0)
  const dernierAffiche = useRef(-1)

  useEffect(() => {
    if (!actif) return undefined

    const reduit =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const cible = Math.min(pretALivrer ? 100 : PLAFOND_ATTENTE, arret ?? 100)

    if (reduit) {
      pourcentageRef.current = cible
      setPourcentage(cible)
      if (pretALivrer) setComplet(true)
      return undefined
    }

    const depart0 = pourcentageRef.current
    // Durée au prorata de ce qui reste : l'anneau garde la même vitesse
    // quand il repart après une question.
    const duree = pretALivrer ? Math.max(DUREE_FINALE_MS, DUREE_INTRO_MS * Math.max(0, cible - depart0) / 100) : DUREE_MONTEE_MS
    const depart = pourcentageRef.current
    let debut
    let frame

    const etape = (t) => {
      if (debut === undefined) debut = t
      const p = Math.min(1, (t - debut) / duree)
      const progression = 1 - (1 - p) ** 2
      const valeur = depart + (cible - depart) * progression
      pourcentageRef.current = valeur
      // Un rendu par point de pourcentage, pas à chaque image : tout le
      // questionnaire se redessinait 60 fois par seconde (21/11/2026).
      // L'anneau reste fluide grâce à sa transition CSS.
      if (Math.floor(valeur) !== Math.floor(dernierAffiche.current) || p >= 1) {
        dernierAffiche.current = valeur
        setPourcentage(valeur)
      }
      if (p < 1) {
        frame = requestAnimationFrame(etape)
      } else if (pretALivrer && cible >= 100) {
        setComplet(true)
      }
    }
    frame = requestAnimationFrame(etape)
    return () => cancelAnimationFrame(frame)
  }, [actif, pretALivrer, arret])

  return [pourcentage, complet]
}

/* « Création de ton plan… », façon Taller (31/10/2026) : un disque orange
   lumineux avec une silhouette qui grandit au fil de la progression, une
   barre « progression » avec le pourcentage, puis les étapes avec leur
   icône, cochées une à une. `children` (le formulaire e-mail, puis le
   bouton d'erreur/retry) s'affiche par-dessus. */
/* Façon TrendSaaS 15 (21/11/2026, demande de Samuel) : « CALCUL EN COURS »,
   un titre court, la preuve sociale du paywall, un grand anneau avec le
   pourcentage, les étapes qui se cochent, et les vrais avis qui défilent.
   L'ancienne version (disque et silhouette) est dans l'historique git. */
function ProgressionAnalyse({ titre, sousTitre, pourcentage, steps, details = [], children }) {
  const indexCourant = steps.findIndex((s) => pourcentage < s.seuil)
  const p = Math.min(100, Math.max(0, pourcentage))
  const [avis, setAvis] = useState(0)
  useEffect(() => {
    if (!AVIS.length) return undefined
    const t = setInterval(() => setAvis((i) => (i + 1) % AVIS.length), 9000)
    return () => clearInterval(t)
  }, [])
  const R = 78
  const C = 2 * Math.PI * R
  const unAvis = AVIS[avis]

  return (
    <div className="interstitial calc">
      <p className="calc-surtitre">Calcul en cours</p>
      <h1 className="calc-titre">{titre}</h1>
      {sousTitre && <p className="calc-sous-titre">{sousTitre}</p>}
      <p className="calc-preuve"><span aria-hidden="true" />Plus de 11 000 jeunes ont déjà fait leur analyse</p>

      <div className="calc-anneau" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(p)} aria-label="Progression">
        <svg viewBox="0 0 180 180" aria-hidden="true">
          <defs>
            <linearGradient id="calc-degrade" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#ffb36b" />
              <stop offset="100%" stopColor="#ff5a1f" />
            </linearGradient>
          </defs>
          <circle cx="90" cy="90" r={R} className="calc-piste" />
          <circle cx="90" cy="90" r={R} className="calc-arc" stroke="url(#calc-degrade)" style={{ strokeDasharray: C, strokeDashoffset: C * (1 - p / 100) }} />
        </svg>
        <span className="calc-chiffre">{Math.round(p)}<small>%</small></span>
      </div>

      <ul className="calc-etapes">
        {steps.map(({ label, seuil }, idx) => {
          const fait = p >= seuil
          const enCours = idx === indexCourant
          const detail = details[idx]
          return (
            <li key={label} className={`calc-etape${fait ? ' is-fait' : ''}${enCours ? ' is-en-cours' : ''}`}>
              <span className="calc-etape-rond" aria-hidden="true">{fait ? <Check size={14} strokeWidth={3} /> : null}</span>
              <span className="calc-etape-texte">
                <span>{label}</span>
                {fait && detail === 'cadenas' && (
                  <span className="calc-etape-detail calc-etape-cache"><Lock size={13} aria-hidden="true" /> Ta taille adulte : <b aria-label="cachée">··· cm</b></span>
                )}
                {fait && detail && detail !== 'cadenas' && <span className="calc-etape-detail">{detail}</span>}
              </span>
            </li>
          )
        })}
      </ul>

      {unAvis && (
        <figure className="calc-avis" key={avis}>
          <figcaption><strong>{unAvis.prenom}{unAvis.age ? `, ${unAvis.age} ans` : ''}</strong> <span aria-label="5 étoiles">★★★★★</span></figcaption>
          <blockquote>« {unAvis.texte} »</blockquote>
        </figure>
      )}

      {children}
    </div>
  )
}

/* `?step=resultats-long-terme` saute direct à cet écran de l'onboarding,
   sans repasser par les questions précédentes. DEV UNIQUEMENT (comme le
   `?preview=` de App.jsx) : sert à vérifier un écran précis en un lien,
   pas à exposer un mode démo en production. */
function parametreDev(nom) {
  return new URLSearchParams(window.location.search).get(nom)
}

function indexEtapePreview(reponses) {
  if (!import.meta.env.DEV) return null
  const etape = new URLSearchParams(window.location.search).get('step')
  if (!etape) return null
  const i = etapesPour(reponses).indexOf(etape)
  return i >= 0 ? i : null
}

// Écrans où un toucher sur la réponse fait avancer seul (ListeChoixUnique).
const ETAPES_CHOIX_UNIQUE = new Set([
  'profil', 'sexe', 'exercice-freq', 'pilosite-aisselles', 'pilosite-visage',
  'vitesse-croissance', 'epaules', 'odeur', 'acne', 'muscles', 'voix', 'regles',
  'croissance-lente', 'coucher', 'telephone', 'assis', 'posture', 'proteines',
  'laitages', 'pourquoi',
])

function OnboardingFlow({ onPredictionComplete, onCancel, onSeConnecter, sexeDepart = null }) {
  // Sexe choisi sur l'accueil : on repart d'un questionnaire neuf, profil
  // « ado » et sexe remplis, directement à la question suivante.
  const etatSauvegarde = useMemo(() => (sexeDepart ? null : chargerEtat()), [sexeDepart])

  const [reponses, setReponses] = useState(() =>
    etatSauvegarde?.reponses ??
    (sexeDepart ? { ...reponsesInitiales(), profil: 'ado', sexe: sexeDepart } : reponsesInitiales()),
  )
  const [index, setIndex] = useState(
    () =>
      indexEtapePreview(reponses) ??
      /* Un questionnaire commencé avant le nouvel ordre (31/10/2026) n'a pas
         `ordre` : son numéro d'écran pointerait ailleurs. Il reprend au
         début, ses réponses déjà remplies. */
      (etatSauvegarde?.ordre === ORDRE_VERSION
        ? etatSauvegarde.index
        : etatSauvegarde?.ordre === ORDRE_AVANT_SANS_PROFIL
          ? Math.max(0, etatSauvegarde.index > 1 ? etatSauvegarde.index - 1 : etatSauvegarde.index)
          : null) ??
      (sexeDepart ? etapesPour(reponses).indexOf('sexe') + 1 : 0),
  )
  const [unites, setUnites] = useState(etatSauvegarde?.unites ?? unitesInitiales())

  // Écran final : état séparé du reste, jamais persisté (cf. chargerEtat).
  // L'anneau de progression tourne dès l'affichage de l'écran, avec le
  // formulaire e-mail par-dessus ; `emailEnvoye` bascule une fois soumis,
  // ce qui déclenche le vrai appel API pendant que l'anneau continue.
  const [emailEnvoye, setEmailEnvoye] = useState(false)
  // « Tes résultats sont là ! » entre l'animation de calcul et l'e-mail (21/11/2026).
  const [email, setEmail] = useState('')
  // Demandé avec l'e-mail, facultatif : il personnalise les deux écrans
  // d'avant le prix (« Samuel, on t'a fait un plan sur mesure »).
  const [prenom, setPrenom] = useState(() => (import.meta.env.DEV ? parametreDev('prenom') ?? '' : ''))
  // Après l'e-mail et la réponse du serveur : 'plan' (plan sur mesure),
  // puis 'investir' (investis en toi), puis le paywall. En local,
  // ?step=plan-sur-mesure ou ?step=investir-en-toi ouvre directement l'écran.
  const [phaseFin, setPhaseFin] = useState(() => {
    if (!import.meta.env.DEV) return null
    return { 'plan-sur-mesure': 'plan', 'investir-en-toi': 'investir', engagement: 'engagement' }[parametreDev('step')] ?? null
  })
  const [resultatApi, setResultatApi] = useState(null)
  const [erreurApi, setErreurApi] = useState(null)
  // Incrémenté à chaque « Réessayer » : `emailEnvoye` ne change pas de
  // valeur entre deux tentatives, donc lui seul ne suffit pas à rejouer
  // l'effet qui appelle l'API.
  const [tentative, setTentative] = useState(0)
  const [attenteLongue, setAttenteLongue] = useState(false)
  const dejaLivre = useRef(false)

  // Liste des écrans propre à ce profil (fille / garçon, âge) : l'index
  // porte sur CETTE liste, pas sur ORDRE_ETAPES.
  const etapes = useMemo(() => etapesPour(reponses), [reponses])
  const etape = etapes[Math.min(index, etapes.length - 1)]
  const texte = texteEtape(etape, reponses.profil, reponses.sexe)

  const chapitreActif = chapitreDe(etape)
  const dansChapitre = etapes.filter((e) => chapitreDe(e) === chapitreActif && e !== 'resultats-la')
  const chapitres = {
    noms: CHAPITRES,
    actif: chapitreActif,
    avancement: (dansChapitre.indexOf(etape) + 1) / dansChapitre.length,
  }

  /* L'animation « on assemble ton plan » se joue EN ENTIER d'abord ;
     l'e-mail n'est demandé qu'ensuite, sur « Ton plan est prêt ».
     Avant, le formulaire la recouvrait dès la première seconde. */
  // Arrêt à 25 % puis à 60 % tant que les deux questions du calcul n'ont pas de réponse.
  const arretCalcul = reponses.minutesJour == null ? 25 : reponses.joursSemaine == null ? 60 : null
  const [pourcentageAnalyse, animationTerminee] = useProgressionAnimee(
    etape === 'resultats-la',
    true,
    arretCalcul,
  )

  useEffect(() => {
    localStorage.setItem(STOCKAGE, JSON.stringify({ ordre: ORDRE_VERSION, index, reponses, unites }))
  }, [index, reponses, unites])

  useEffect(() => {
    tunnelEtapeVue(etape, index + 1, etapes.length)
  }, [etape, index])

  useEffect(() => {
    if (index === 0) tunnelDemarre('onboarding_v2')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function definir(champ, valeur) {
    setReponses((precedent) => ({ ...precedent, [champ]: valeur }))
  }

  function basculer(champ, valeur, exclusif) {
    setReponses((precedent) => ({
      ...precedent,
      [champ]: basculerDansListe(precedent[champ], valeur, exclusif),
    }))
  }

  /* Choix unique : un toucher suffit. La réponse s'affiche sélectionnée
     un court instant (le temps de voir la case s'allumer), puis l'écran
     suivant arrive, sans passer par « Continuer ». */
  const minuterieAvance = useRef(null)
  useEffect(() => () => clearTimeout(minuterieAvance.current), [])

  function choisirEtAvancer(champ, valeur) {
    definir(champ, valeur)
    clearTimeout(minuterieAvance.current)
    minuterieAvance.current = setTimeout(avancer, 280)
  }

  function avancer() {
    // Annule l'avance automatique en attente : sans ça, toucher une réponse
    // puis « Continuer » avançait deux fois et sautait la question suivante
    // (sexe, date de naissance — âge par défaut de 18 ans, prédiction fausse).
    clearTimeout(minuterieAvance.current)
    /* La molette affiche une taille par défaut : la garder et toucher
       « Continuer », c'est la choisir. Seul « Je ne sais pas » laisse la
       taille du parent inconnue. */
    // Mise à jour fonctionnelle : avancer() peut être appelé par une
    // minuterie créée avant le dernier rendu, donc sur un état périmé.
    setReponses((p) => {
      if (etape === 'pere' && p.pere == null && !p.pereInconnu) return { ...p, pere: TAILLE_PERE_INCONNUE_CM }
      if (etape === 'mere' && p.mere == null && !p.mereInconnu) return { ...p, mere: TAILLE_MERE_INCONNUE_CM }
      if (etape === 'taille-ideale' && p.tailleIdeale == null) return { ...p, tailleIdeale: tailleReveParDefaut(p.taille) }
      if (etape === 'pointure' && p.pointure == null) return { ...p, pointure: pointureParDefaut(p.sexe) }
      if (etape === 'parents') {
        return {
          ...p,
          pere: p.pere == null && !p.pereInconnu ? TAILLE_PERE_INCONNUE_CM : p.pere,
          mere: p.mere == null && !p.mereInconnu ? TAILLE_MERE_INCONNUE_CM : p.mere,
        }
      }
      return p
    })
    setIndex((precedent) => Math.min(etapes.length - 1, precedent + 1))
  }

  /* « Continuer » : le téléphone peint d'abord le bouton enfoncé, puis
     construit l'écran suivant. Construit dans le même geste, l'écran
     suivant retardait la réaction au toucher (INP Google de 338 ms sur
     mobile, mesuré le 01/11/2026). Un second toucher pendant l'attente est
     ignoré, pour ne pas sauter une question. */
  const avanceEnAttente = useRef(null)
  useEffect(() => () => cancelAnimationFrame(avanceEnAttente.current), [])

  function continuer(evenement) {
    if (avanceEnAttente.current) return
    // Le bouton change tout de suite d'aspect : c'est ce changement que le
    // téléphone peint en réponse au toucher, avant le gros travail.
    const bouton = evenement?.currentTarget
    bouton?.classList.add('is-appuye')
    avanceEnAttente.current = requestAnimationFrame(() => {
      setTimeout(() => {
        avanceEnAttente.current = null
        bouton?.classList.remove('is-appuye')
        avancer()
      }, 0)
    })
  }

  function reculer() {
    clearTimeout(minuterieAvance.current)
    // L'e-mail est envoyé : on ne revient pas dans le questionnaire.
    if (phaseFin === 'investir') {
      setPhaseFin('engagement')
      return
    }
    if (phaseFin) return
    // Le compte est créé et le calcul lancé : on ne revient plus au formulaire.
    if (emailEnvoye) return
    if (index === 0) {
      tunnelAbandonne(etape, index + 1)
      onCancel()
      return
    }
    setIndex((precedent) => Math.max(0, precedent - 1))
  }

  useEffect(() => {
    const surRetour = () => reculer()
    window.addEventListener('grandimi:retour', surRetour)
    return () => window.removeEventListener('grandimi:retour', surRetour)
  })

  function definirNaissance(prochaine) {
    setReponses((precedent) => ({
      ...precedent,
      naissance: prochaine,
      age: ageDepuisNaissance(prochaine.annee, prochaine.mois, prochaine.jour),
    }))
  }

  // ---------- Écran final : appel serveur ----------

  function lancerAnalyse() {
    emailSaisi()
    setErreurApi(null)
    setEmailEnvoye(true)
  }

  useEffect(() => {
    if (!emailEnvoye) return undefined
    let annule = false
    setResultatApi(null)
    setErreurApi(null)
    estimationDemandee()

    const payload = construirePayloadPrediction(reponses, email)
    // Réel par défaut : `=== 'true'` faisait tourner le simulateur en
    // production, où la variable n'est pas définie. Seul .env.development
    // l'éteint.
    const utiliserApiReelle = import.meta.env.VITE_USE_REAL_API !== 'false'
    /* Le serveur gratuit dort parfois et met jusqu'à une minute à
       répondre ; un réseau mobile peut aussi laisser une requête pendue.
       Sans limite, l'anneau restait bloqué à 96 % pour toujours. On
       retente une fois tout seul, puis on affiche « Réessayer ». */
    const unAppel = () => {
      const requete = utiliserApiReelle ? apiClient.predictHeightV2(payload) : mockPredictHeight(payload)
      const delai = new Promise((_, rejeter) =>
        setTimeout(() => rejeter(new Error('delai')), 12000),
      )
      return Promise.race([requete, delai])
    }
    const minuterieLente = setTimeout(() => {
      if (!annule) setAttenteLongue(true)
    }, 6000)
    setAttenteLongue(false)

    // Un seul essai à l'écran, 12 s maximum : si ça échoue, on passe
    // aux résultats et App.jsx relance le calcul en arrière-plan.
    const appel = unAppel()

    appel
      .finally(() => clearTimeout(minuterieLente))
      .then((reponseApi) => {
        if (annule) return
        estimationObtenue({ age: reponses.age, sexe: reponses.sexe, confiance: reponseApi.confidence_level })
        setResultatApi(reponseApi)
      })
      .catch((err) => {
        if (annule) return
        estimationEchouee(err && err.message)
        /* Personne ne doit rester bloqué ici. Serveur en panne, limite
           atteinte ou réponse refusée : on passe quand même aux résultats
           (dont les chiffres sont sous cadenas) et au paywall. App.jsx
           relance le calcul en arrière-plan jusqu'à ce qu'il réussisse,
           bien avant que le plan payant en ait besoin. */
        setResultatApi({ prediction_en_attente: true })
      })

    return () => {
      annule = true
    }
    // `reponses` et `email` sont figés une fois cette phase atteinte : les
    // écrans qui les renseignent sont derrière nous. Seuls `emailEnvoye`
    // et `tentative` doivent rejouer l'appel.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [emailEnvoye, tentative])

  function terminerAnalyse() {
    if (dejaLivre.current || !resultatApi) return
    dejaLivre.current = true
    const donnees = fusionnerResultatPrediction(reponses, email, resultatApi)
    const prenomPropre = nettoyerPrenom(prenom)
    if (prenomPropre) donnees.prenom = prenomPropre
    localStorage.removeItem(STOCKAGE)
    onPredictionComplete(donnees)
  }

  // L'anneau termine sa propre montée (0 → 100 %) une fois l'API répondue
  // avant qu'on quitte l'écran : `animationTerminee` porte ce délai, pas
  // `resultatApi` directement, pour ne jamais couper l'animation en plein
  // mouvement. Ensuite, les deux écrans façon Quittr avant le prix.
  /* Le compte est créé AVANT le calcul (25/11/2026) : la réponse du serveur peut
     arriver pendant que l'anneau tourne encore ou que les deux questions
     attendent. On n'enchaîne donc qu'une fois l'anneau fini et les deux
     questions répondues. */
  const questionsCalculFaites = QUESTIONS_CALCUL.every((q) => reponses[q.champ] != null)
  useEffect(() => {
    // Après l'e-mail : « C'est réaliste » → « Ton plan sur mesure est prêt » → promesse (21/11/2026).
    if (emailEnvoye && resultatApi && animationTerminee && questionsCalculFaites && !phaseFin) setPhaseFin('engagement')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [emailEnvoye, resultatApi, animationTerminee, questionsCalculFaites])

  useEffect(() => {
    if (phaseFin === 'plan') tunnelEtapeVue('plan-sur-mesure', etapes.length + 1, etapes.length + 2)
    if (phaseFin === 'investir') tunnelEtapeVue('investir-en-toi', etapes.length + 2, etapes.length + 2)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phaseFin])

  // ---------- Validation par écran ----------

  const peutContinuer = (() => {
    switch (etape) {
      case 'profil':
        return reponses.profil != null
      case 'origine':
        return reponses.origine != null
      case 'objectifs':
        return (reponses.objectifs || []).length >= 1
      case 'blocage':
        return reponses.blocage != null
      case 'temps':
        return reponses.temps != null
      case 'motivation':
        return reponses.motivation.length >= 1
      case 'sexe':
        return reponses.sexe != null
      case 'age':
        return reponses.age != null && reponses.age >= 8 && reponses.age <= 22
      case 'taille':
        return reponses.taille > 0
      case 'poids':
        return reponses.poids > 0
      case 'taille-poids':
        return reponses.taille > 0 && reponses.poids > 0
      case 'exercice-freq':
        return reponses.exerciceFreq != null
      case 'sommeil':
        return reponses.sommeil >= 4
      case 'pilosite-aisselles':
        return true
      case 'pilosite-visage':
        return true
      case 'epaules':
        return true
      case 'odeur':
        return true
      case 'acne':
        return true
      case 'muscles':
        return true
      case 'voix':
        return true
      case 'croissance-lente':
        return true
      case 'regles':
        return true
      case 'taille-ideale':
        return true
      case 'coucher':
      case 'telephone':
      case 'assis':
      case 'posture':
      case 'proteines':
      case 'laitages':
      case 'pourquoi':
        return reponses[etape] != null
      default:
        return true
    }
  })()

  // ---------- Rendu du contenu de l'écran courant ----------

  function contenu() {
    switch (etape) {
      // GoTall 01 : un grand pictogramme, deux cartes Ado / Parent (21/11/2026).
      case 'profil':
        return (
          <CartesDuo
            label={texte.titre}
            symbole={SYMBOLE_PROFIL}
            valeur={reponses.profil}
            onChoisir={(v) => choisirEtAvancer('profil', v)}
            options={[
              { valeur: 'ado', label: 'Ado', icon: <User size={34} strokeWidth={2.2} /> },
              { valeur: 'parent', label: 'Parent', icon: <Users size={34} strokeWidth={2.2} /> },
            ]}
          />
        )
      // GoTall 08 : des pilules simples (les cartes en couleur restent dans EcranObjectifs).
      case 'motivation':
        return (
          <ListeChoixMultiple
            label={texte.titre}
            valeurs={reponses.motivation}
            onBasculer={(v) => basculer('motivation', v)}
            options={OPTIONS_MOTIVATION.map(({ valeur, label }) => ({ valeur, label }))}
          />
        )
      // Talltry 02 (25/11/2026) : deux grandes cartes, un buste qui dépasse.
      // L'ancienne version GoTall (symbole + deux petites cartes) reste dans content.jsx (CartesDuo).
      case 'sexe':
        return (
          <CartesSexe
            label={texte.titre}
            valeur={reponses.sexe}
            onChoisir={(v) => choisirEtAvancer('sexe', v)}
          />
        )
      case 'age':
        return (
          <>
            <MoletteDateNaissance
              jour={reponses.naissance.jour}
              mois={reponses.naissance.mois}
              annee={reponses.naissance.annee}
              onChange={definirNaissance}
            />
          </>
        )
      case 'taille':
        return (
          <MoletteTailleCm
            valeurCm={reponses.taille}
            onChange={(v) => definir('taille', v)}
            unite={unites.taille}
            onChangeUnite={(u) => setUnites((p) => ({ ...p, taille: u }))}
            min={120}
            max={209}
          />
        )
      case 'poids':
        return (
          <MolettePoidsKg
            valeurKg={reponses.poids}
            onChange={(v) => definir('poids', v)}
            unite={unites.poids}
            onChangeUnite={(u) => setUnites((p) => ({ ...p, poids: u }))}
          />
        )
      case 'taille-poids':
        return (
          <MoletteTaillePoids
            tailleCm={reponses.taille}
            poidsKg={reponses.poids}
            onTaille={(v) => definir('taille', v)}
            onPoids={(v) => definir('poids', v)}
          />
        )
      case 'parents':
        return (
          <MoletteParents
            pere={reponses.pere}
            mere={reponses.mere}
            pereInconnu={reponses.pere == null && Boolean(reponses.pereInconnu)}
            mereInconnu={reponses.mere == null && Boolean(reponses.mereInconnu)}
            onPere={(v) => { definir('pereInconnu', false); definir('pere', v) }}
            onMere={(v) => { definir('mereInconnu', false); definir('mere', v) }}
            onPereInconnu={() => { definir('pereInconnu', true); definir('pere', null) }}
            onMereInconnu={() => { definir('mereInconnu', true); definir('mere', null) }}
          />
        )
      case 'pointure':
        return (
          <MolettePointure
            valeurEu={reponses.pointure}
            onChange={(v) => definir('pointure', v)}
            sexe={reponses.sexe}
          />
        )
      case 'sports':
        return (
          <ListeChoixMultiple
            label={texte.titre}
            valeurs={reponses.sports}
            onBasculer={(v) => basculer('sports', v)}
            options={OPTIONS_SPORTS}
          />
        )
      case 'exercice-freq':
        return (
          <ListeChoixUnique
            label={texte.titre}
            valeur={reponses.exerciceFreq}
            onChoisir={(v) => choisirEtAvancer('exerciceFreq', v)}
            options={OPTIONS_EXERCICE_FREQ}
          />
        )
      case 'sommeil':
        return (
          <>
            <MoletteSommeil valeur={reponses.sommeil} onChange={(v) => definir('sommeil', v)} />
          </>
        )

      case 'pere':
        return (
          <MoletteTailleAvecInconnu
            valeurCm={reponses.pere}
            onChange={(v) => { definir('pereInconnu', false); definir('pere', v) }}
            onInconnu={() => { definir('pereInconnu', true); choisirEtAvancer('pere', null) }}
            unite={unites.pere}
            onChangeUnite={(u) => setUnites((p) => ({ ...p, pere: u }))}
            min={141}
            max={219}
            inconnuDefaut={TAILLE_PERE_INCONNUE_CM}
          />
        )
      case 'mere':
        return (
          <MoletteTailleAvecInconnu
            valeurCm={reponses.mere}
            onChange={(v) => { definir('mereInconnu', false); definir('mere', v) }}
            onInconnu={() => { definir('mereInconnu', true); choisirEtAvancer('mere', null) }}
            unite={unites.mere}
            onChangeUnite={(u) => setUnites((p) => ({ ...p, mere: u }))}
            min={141}
            max={209}
            inconnuDefaut={TAILLE_MERE_INCONNUE_CM}
          />
        )
      case 'blocage':
        return <ChoixAvecPhrase label={texte.titre} options={OPTIONS_BLOCAGE} valeur={reponses.blocage} onChoisir={(v) => definir('blocage', v)} texteLibre={reponses.blocageAutre || ''} onTexteLibre={(t) => definir('blocageAutre', t)} />
      case 'temps':
        return <ChoixAvecPhrase label={texte.titre} options={OPTIONS_TEMPS} valeur={reponses.temps} onChoisir={(v) => definir('temps', v)} />
      case 'objectifs':
        return <EcranObjectifs valeurs={reponses.objectifs} onBasculer={(v) => basculer('objectifs', v)} />
      case 'symptomes':
        return (
          <EcranSymptomes sexe={reponses.sexe} valeurs={reponses.symptomes} onBasculer={(v) => basculer('symptomes', v)} />
        )
      case 'origine':
        return (
          <ListeChoixUnique
            label={texte.titre}
            valeur={reponses.origine}
            onChoisir={(v) => choisirEtAvancer('origine', v)}
            options={OPTIONS_ORIGINE}
            avecRonds
          />
        )
      case 'proches':
        return (
          <ListeChoixMultiple
            label={texte.titre}
            valeurs={reponses.proches}
            onBasculer={(v) => basculer('proches', v, 'non')}
            options={OPTIONS_PROCHES}
            exclusif="non"
          />
        )
      case 'pilosite-aisselles':
        return (
          <ListeChoixUnique
            label={texte.titre}
            valeur={reponses.pilositeAisselles}
            onChoisir={(v) => choisirEtAvancer('pilositeAisselles', v)}
            options={OPTIONS_PILOSITE_AISSELLES}
          />
        )
      case 'pilosite-visage':
        return (
          <ListeChoixUnique
            label={texte.titre}
            valeur={reponses.pilositeVisage}
            onChoisir={(v) => choisirEtAvancer('pilositeVisage', v)}
            options={OPTIONS_PILOSITE_VISAGE}
          />
        )
      case 'vitesse-croissance':
        return (
          <ListeChoixUnique
            label={texte.titre}
            valeur={reponses.vitesseCroissance}
            onChoisir={(v) => choisirEtAvancer('vitesseCroissance', v)}
            options={OPTIONS_VITESSE_CROISSANCE}
          />
        )
      case 'epaules':
        return (
          <ListeChoixUnique
            label={texte.titre}
            valeur={reponses.epaules}
            onChoisir={(v) => choisirEtAvancer('epaules', v)}
            options={OPTIONS_EPAULES}
          />
        )
      case 'odeur':
        return (
          <ListeChoixUnique
            label={texte.titre}
            valeur={reponses.odeur}
            onChoisir={(v) => choisirEtAvancer('odeur', v)}
            options={OPTIONS_ODEUR}
          />
        )
      case 'acne':
        return (
          <ListeChoixUnique
            label={texte.titre}
            valeur={reponses.acne}
            onChoisir={(v) => choisirEtAvancer('acne', v)}
            options={OPTIONS_ACNE}
          />
        )
      case 'muscles':
        return (
          <ListeChoixUnique
            label={texte.titre}
            valeur={reponses.muscles}
            onChoisir={(v) => choisirEtAvancer('muscles', v)}
            options={OPTIONS_MUSCLES}
          />
        )
      case 'voix':
        return (
          <ListeChoixUnique
            label={texte.titre}
            valeur={reponses.voix}
            onChoisir={(v) => choisirEtAvancer('voix', v)}
            options={OPTIONS_VOIX}
          />
        )
      case 'regles':
        return (
          <ListeChoixUnique
            label={texte.titre}
            valeur={reponses.regles}
            onChoisir={(v) => choisirEtAvancer('regles', v)}
            options={OPTIONS_REGLES}
          />
        )
      case 'croissance-lente':
        return (
          <ListeChoixUnique
            label={texte.titre}
            valeur={reponses.croissanceLente}
            onChoisir={(v) => choisirEtAvancer('croissanceLente', v)}
            options={OPTIONS_CROISSANCE_LENTE}
          />
        )
      case 'coucher':
        return (
          <ListeChoixUnique
            label={texte.titre}
            valeur={reponses.coucher}
            onChoisir={(v) => choisirEtAvancer('coucher', v)}
            options={OPTIONS_COUCHER}
          />
        )
      case 'telephone':
        return (
          <ListeChoixUnique
            label={texte.titre}
            valeur={reponses.telephone}
            onChoisir={(v) => choisirEtAvancer('telephone', v)}
            options={OPTIONS_TELEPHONE}
          />
        )
      case 'assis':
        return (
          <ListeChoixUnique
            label={texte.titre}
            valeur={reponses.assis}
            onChoisir={(v) => choisirEtAvancer('assis', v)}
            options={OPTIONS_ASSIS}
          />
        )
      case 'posture':
        return (
          <ListeChoixUnique
            label={texte.titre}
            valeur={reponses.posture}
            onChoisir={(v) => choisirEtAvancer('posture', v)}
            options={OPTIONS_POSTURE}
          />
        )
      case 'proteines':
        return (
          <ListeChoixUnique
            label={texte.titre}
            valeur={reponses.proteines}
            onChoisir={(v) => choisirEtAvancer('proteines', v)}
            options={OPTIONS_PROTEINES}
          />
        )
      case 'laitages':
        return (
          <ListeChoixUnique
            label={texte.titre}
            valeur={reponses.laitages}
            onChoisir={(v) => choisirEtAvancer('laitages', v)}
            options={OPTIONS_LAITAGES}
          />
        )
      case 'pourquoi':
        return (
          <ListeChoixUnique
            label={texte.titre}
            valeur={reponses.pourquoi}
            onChoisir={(v) => choisirEtAvancer('pourquoi', v)}
            options={OPTIONS_POURQUOI}
          />
        )
      case 'bonne-nouvelle':
        return <EcranBonneNouvelle age={reponses.age} />
      case 'profil-croissance':
        return <EcranProfilCroissance reponses={reponses} />
      case 'modele-prediction':
        return <EcranModelePrediction />
      case 'precision':
        return <EcranPrecision />
      case 'preuve-science':
        return <EcranPreuveScience />
      case 'preuve-avis':
        return <EcranPreuveAvis />
      case 'resultats-long-terme':
        return <EcranResultatsLongTerme />
      case 'potentiel-gain':
        return <EcranPotentielGain />
      case 'poussee':
        return <EcranPousseeCompte />
      case 'cree-habitudes':
        return <EcranCreeHabitudes />
      case 'optimiser-potentiel':
        return <EcranOptimiserPotentiel />
      case 'grandimi-aide':
        return <EcranGrandimiAide />
      case 'exercices-quotidiens':
        return <EcranActionsDuJour />
      case 'programme-optimal':
        return <EcranPlanQuotidien />
      case 'guide-grandir':
        return <EcranLecons />
      case 'height-tracker':
        return <EcranHeightTracker />
      case 'verite-brutale':
        return <EcranVeriteBrutale sexe={reponses.sexe} />
      case 'plus-que-genes':
        return <EcranPlusQueGenes />
      case 'etudes-publiees':
        return <EcranEtudesPubliees />
      case 'avis-utilisateurs':
        return <EcranAvisUtilisateurs />
      case 'taille-ideale':
        return (
          <MoletteTailleReve
            valeurCm={reponses.tailleIdeale ?? tailleReveParDefaut(reponses.taille)}
            onChange={(v) => definir('tailleIdeale', v)}
          />
        )
      default:
        return null
    }
  }

  // ---------- Rendu global ----------

  if (etape === 'citation-genetique') {
    return <EcranCitationAnalyser key={etape} onContinue={avancer} />
  }

  /* Création du compte, comme Talltry : e-mail + mot de passe, puis le calcul
     démarre tout de suite sur ce compte. */
  if (etape === 'creer-compte') {
    return (
      <EcranCreerCompte
        key={etape}
        onRetour={reculer}
        onSeConnecter={onSeConnecter}
        onCree={(adresse, prenomSaisi) => {
          setEmail(adresse)
          const prenomPropre = nettoyerPrenom(prenomSaisi)
          if (prenomPropre) {
            setPrenom(prenomPropre)
            localStorage.setItem('userPrenom', prenomPropre)
          }
          lancerAnalyse()
          avancer()
        }}
      />
    )
  }

  if (etape === 'douleurs') {
    return <EcranDouleursBenefices key={etape} onContinue={avancer} onRetour={reculer} />
  }

  if (etape === 'decouvrir-potentiel') {
    return <EcranDecouvrirPotentiel onContinue={avancer} />
  }

  if (phaseFin === 'plan') {
    // « Investis en toi » est fusionné dans le résultat caché (21/11/2026) : après le plan sur mesure, on y va directement.
    return <EcranPlanSurMesure prenom={nettoyerPrenom(prenom)} onContinue={() => setPhaseFin('engagement')} />
  }

  // « C'est tout à fait réaliste », « comment on t'amène », la promesse (TrendSaaS), 21/11/2026.
  if (phaseFin === 'engagement') {
    return <EcranEngagement prenom={nettoyerPrenom(prenom)} onContinue={terminerAnalyse} />
  }

  if (phaseFin === 'investir') {
    return <EcranInvestirEnToi prenom={nettoyerPrenom(prenom)} onContinue={terminerAnalyse} />
  }

  if (etape === 'resultats-la') {
    // L'anneau tourne dès l'affichage de l'écran (cf. useProgressionAnimee
    // plus haut) ; le formulaire e-mail s'affiche par-dessus, en overlay,
    // pas comme un écran séparé. Une fois soumis, l'overlay disparaît et
    // l'anneau continue seul jusqu'à ce que le vrai appel API réponde —
    // pas pour « envoyer le résultat par mail » : c'est ce qui permet de
    // retrouver le compte ensuite (même adresse que le checkout Whop, cf.
    // PaywallPage.jsx qui relit `localStorage.userEmail`).
    const emailPlausible = EMAIL_VALIDE.test(email.trim())
    // Deux questions pendant que le calcul tourne (TrendSaaS) : la 1re vers
    // 25 %, la 2e vers 60 % ; la suite attend qu'il ait répondu aux deux.
    const questionEnCours = QUESTIONS_CALCUL.find((q, i) => reponses[q.champ] == null && pourcentageAnalyse >= (i === 0 ? 25 : 60) && (i === 0 || reponses[QUESTIONS_CALCUL[0].champ] != null))
    const questionsFaites = QUESTIONS_CALCUL.every((q) => reponses[q.champ] != null)
    // « Ton plan personnalisé est prêt » est passé après l'e-mail, entre
    // « C'est réaliste » et la promesse (engagement.jsx, 21/11/2026).
    return (
      <ProgressionAnalyse
        titre="Ton plan pour grandir se crée."
        sousTitre={questionsFaites ? null : 'Encore deux questions pendant que ça tourne.'}
        pourcentage={pourcentageAnalyse}
        steps={ETAPES_ANALYSE}
        details={detailsCalcul(reponses)}
      >
        {questionEnCours ? (
          <QuestionCalcul question={questionEnCours} onChoisir={(champ, v) => definir(champ, v)} />
        ) : !animationTerminee || !questionsFaites ? null : !emailEnvoye ? (
          <div className="resultats-overlay">
            {/* Un vrai formulaire : la touche « OK » du clavier du téléphone
                valide, sans aller chercher le bouton sous le clavier. */}
            <form
              className="resultats-overlay-carte"
              onSubmit={(e) => {
                e.preventDefault()
                if (!emailPlausible) return
                localStorage.setItem('userEmail', email.trim())
                const prenomPropre = nettoyerPrenom(prenom)
                if (prenomPropre) localStorage.setItem('userPrenom', prenomPropre)
                lancerAnalyse()
              }}
            >
              {/* Comme TrendSaaS 24 (21/11/2026) : une enveloppe dans un carré arrondi. */}
              <span className="email-icone" aria-hidden="true"><Mail size={30} strokeWidth={1.8} /></span>
              <h2 className="resultats-overlay-titre">Entre ton email pour débloquer tes résultats.</h2>

              <label className="pret-champ">
              <User size={18} aria-hidden="true" />
              <input
                type="text"
                autoComplete="given-name"
                autoCapitalize="words"
                enterKeyHint="next"
                maxLength={30}
                className="resultats-gate-input"
                placeholder="Ton prénom"
                value={prenom}
                onChange={(e) => setPrenom(e.target.value)}
                aria-label="Ton prénom"
              />
              </label>
              <label className="pret-champ">
              <Mail size={18} aria-hidden="true" />
              <input
                type="email"
                inputMode="email"
                autoComplete="email"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="go"
                className="resultats-gate-input"
                placeholder="ton@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-label="Ton e-mail"
              />
              </label>
              <p className="funnel-help">C'est ce qui te permet de retrouver ton compte et ton plan.</p>
              {/* Les réponses sur la puberté sont des données de santé de
                  mineurs : on informe au moment où l'adresse est donnée. */}
              <p className="funnel-help funnel-help--discret">
                En continuant, tu acceptes notre{' '}
                <a href="/privacy.html" target="_blank" rel="noopener">politique de confidentialité</a>.
                Tes réponses servent uniquement à construire ton plan.
              </p>

              <FunnelButton type="submit" disabled={!emailPlausible}>
                Continuer
              </FunnelButton>
            </form>
          </div>
        ) : (
          <div className="interstitial-action is-ready analyse-action">
            {erreurApi ? (
              <>
                <p className="funnel-help">{erreurApi}</p>
                <FunnelButton onClick={() => setTentative((t) => t + 1)}>Réessayer</FunnelButton>
              </>
            ) : (
              <>
                {attenteLongue && (
                  <p className="funnel-help">On réveille le serveur, encore quelques secondes…</p>
                )}
                <button type="button" className="funnel-cta" disabled>
                  En cours...
                </button>
              </>
            )}
          </div>
        )}
      </ProgressionAnalyse>
    )
  }

  const estAffichage = TYPE_ETAPE[etape] === 'affichage'
  /* Choix unique : toucher une réponse fait déjà avancer (choisirEtAvancer).
     Un bouton « Continuer » en plus laissait croire qu'il fallait encore
     valider. Pour revenir sur un choix, on touche à nouveau la réponse. */
  const estChoixUnique = ETAPES_CHOIX_UNIQUE.has(etape)

  return (
    <FunnelShell
      onBack={reculer}
      progress={index / etapes.length}
      chapitres={chapitres}
      title={texte.titre}
      subtitle={texte.sousTitre}
      footer={
        estChoixUnique ? null : (
          <FunnelButton disabled={!estAffichage && !peutContinuer} onClick={continuer}>
            Continuer
          </FunnelButton>
        )
      }
    >
      {contenu()}
    </FunnelShell>
  )
}

export default OnboardingFlow
