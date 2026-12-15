import { useRef, useState, useEffect } from 'react'
import { Check, CreditCard, ShieldCheck, Wallet, X } from 'lucide-react'

import Spinner from '../components/Spinner'
import apiClient from '../lib/api'
import { OFFRES, OFFRE_PAR_DEFAUT, finReduction, euros } from '../lib/offres'
import { AVIS } from '../lib/avis-clients'
import { CeQueTuObtiens, PhraseAcces } from '@/components/ui/ce-que-tu-obtiens'
import { OffreSortie } from '@/components/ui/offre-sortie'
import { RefusPaiement } from '@/components/ui/refus-paiement'
import '../styles/funnel.css'
/* Feuille dédiée, et non paywall.css : cette dernière habille encore
   ParentPage (page claire, destinée à un adulte arrivé par lien partagé) et
   partage des noms de classe avec elle. La remplacer cassait cet écran. */
import '../styles/paywall-night.css'
import {
  checkoutEchoue,
  checkoutOuvert,
  lienParentCopie,
  lienParentOuvert,
  paywallVue,
  planChoisi as mesurerPlanChoisi,
  capture,
} from '../lib/analytics'

/* Deux offres, mêmes fonctionnalités : seul le rythme de facturation
   change. Les montants sont ceux affichés par défaut ; getPlans() les
   confirme au chargement, mais QUEL QUE SOIT ce qu'affiche cet écran, le
   montant réellement prélevé est décidé par le plan Whop choisi côté
   serveur (POST /api/v1/checkout avec plan: "monthly"|"annual") — jamais
   par une valeur envoyée depuis ce composant.

   Un paiement unique (sans abonnement) a été proposé dans une revue
   séparée du tunnel comme second produit Whop — cf. l'ancien
   docs/BRIEF-BACKEND.md, point 1. Non repris ici : il change le montant
   annuel voulu (29,99 € devient alors un prix à vie, pas un prix par an)
   et n'a pas de second produit Whop configuré. À traiter comme une
   décision produit séparée, pas un détail d'implémentation. */
const PLANS_PAR_DEFAUT = {
  monthly: { key: 'monthly', label: 'Mensuel', price_eur: 9.99, interval: 'month' },
  annual: { key: 'annual', label: 'Annuel', price_eur: 29.99, interval: 'year' },
}


/* Au-delà de ce délai, on nomme l'attente au lieu de la laisser tourner.
   Même valeur que ParentPage : les deux écrans mènent au même Whop. */
const DELAI_AVANT_MESSAGE_MS = 4000



/* Ce que le questionnaire a mis de côté pour cet écran.

   Deux champs seulement, et ils viennent tous les deux d'une question
   que le visiteur a répondue lui-même :

     `taille_reve` — le seul chiffre de tout le tunnel qu'il a CHOISI.
       L'écart entre ce nombre et l'estimation qu'il vient de lire est
       exactement ce que cette page a à travailler. Un titre générique
       (« Débloquer ton plan complet ») ne dit rien à personne ; le même
       titre avec ses centimètres à lui nomme la raison pour laquelle il
       est encore sur cette page.

     `profil` — qui remplit le formulaire. Un parent n'a pas besoin qu'on
       lui propose de « faire payer par un parent », et cette proposition
       faite à un adulte muni d'une carte bancaire n'est pas neutre :
       elle suggère qu'il y a un obstacle là où il n'y en a pas.

   Lecture défensive de bout en bout : cette page s'affiche aussi pour
   quelqu'un arrivé d'une session antérieure, dont le stockage local ne
   contient pas encore ces champs. */

function lireLaPrediction() {
  try {
    const brut = JSON.parse(localStorage.getItem('predictionData') || '{}')
    return brut && typeof brut === 'object' ? brut : {}
  } catch {
    return {}
  }
}

/* Refus de carte : le message que Whop transmet (celui de la banque, en
   anglais) est classé pour dire au client QUOI FAIRE, en français.
   Relevé dans Whop du 06 au 13/10/2026 : validation bancaire expirée
   (3D Secure), cartes bloquées pour l'étranger ou le paiement en ligne
   (surtout Côte d'Ivoire), solde insuffisant, carte expirée. */
function classerRefus(texte) {
  const t = String(texte || '').toLowerCase()
  if (/3d secure|three_d_secure|authenticat|verif/.test(t)) return 'validation'
  if (/insufficient|fonds|funds/.test(t)) return 'solde'
  if (/expired|expir/.test(t)) return 'expiree'
  if (/incorrect|billing details/.test(t)) return 'saisie'
  if (/restrict|not allow|not_permitted|invalid|issuer/.test(t)) return 'bloquee'
  if (/declined/.test(t)) return 'refusee'
  return 'autre'
}

const MESSAGES_REFUS = {
  validation: ['Ta banque attendait ta validation', 'Réessaie : quand ta banque te le demande, valide dans son appli, puis reviens sur cette page sans la fermer.'],
  bloquee: ['Ta banque a bloqué ce paiement', 'Elle bloque souvent les paiements en ligne ou à l’étranger. Active-les dans l’appli de ta banque, puis réessaie. Ou utilise une autre carte, Apple Pay ou Google Pay.'],
  saisie: ['Une information de la carte ne correspond pas', 'Vérifie le numéro, la date d’expiration et le code à 3 chiffres, puis réessaie.'],
  solde: ['Solde insuffisant sur cette carte', 'Essaie une autre carte, Apple Pay ou Google Pay.'],
  expiree: ['Cette carte est expirée', 'Essaie une autre carte, Apple Pay ou Google Pay.'],
  refusee: ['Ta banque a refusé ce paiement', 'Vérifie que ta carte a assez d’argent et accepte les paiements en ligne (dans l’appli de ta banque), puis réessaie. Ou utilise une autre carte, ou Apple Pay juste en dessous.'],
  autre: ['Paiement refusé par ta banque', 'Essaie une autre carte, ou Apple Pay / Google Pay juste en dessous.'],
}

/* Les cartes pour ados bloquent par défaut le paiement en ligne et vers
   l'étranger (Whop encaisse hors de France) : ce sont les refus où le
   réglage de l'appli de la carte est la vraie solution. */
const REFUS_CARTE_ADO = ['bloquee', 'refusee', 'autre']

/* Navigateur intégré de TikTok, Instagram, Snapchat ou Facebook : beaucoup
   de visiteurs arrivent par là, et ces navigateurs perdent parfois la page
   quand on part valider dans l'appli de sa banque. */
const NAVIGATEUR_INTEGRE = (() => {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : ''
  if (/TikTok|musical_ly|Bytedance/i.test(ua)) return 'TikTok'
  if (/Instagram/i.test(ua)) return 'Instagram'
  if (/Snapchat/i.test(ua)) return 'Snapchat'
  if (/FBAN|FBAV/i.test(ua)) return 'Facebook'
  return null
})()

/* Paiement en cours : noté quand la fenêtre de paiement s'ouvre, effacé
   quand on la ferme ou que le paiement aboutit. Si le téléphone recharge
   la page pendant que le client valide dans l'appli de sa banque (cause
   des « validations expirées » relevées en Belgique et en Suisse), on
   le retrouve au retour et on lui dit quoi faire. On ne rouvre PAS le
   paiement tout seul : si la banque avait validé, il paierait deux fois. */
const AFFICHER_FAQ_PAYWALL = false // 15/12/2026 : « Les questions qu'on nous pose » masquées (Samuel)
const CLE_PAIEMENT_EN_COURS = 'grandimi:paiement-en-cours'
const DUREE_PAIEMENT_EN_COURS_MS = 20 * 60 * 1000

function noterPaiementEnCours(plan) {
  try {
    localStorage.setItem(CLE_PAIEMENT_EN_COURS, JSON.stringify({ plan, t: Date.now() }))
  } catch {
    /* stockage refusé */
  }
}

function oublierPaiementEnCours() {
  try {
    localStorage.removeItem(CLE_PAIEMENT_EN_COURS)
  } catch {
    /* stockage refusé */
  }
}

function lirePaiementEnCours() {
  try {
    const brut = JSON.parse(localStorage.getItem(CLE_PAIEMENT_EN_COURS) || 'null')
    if (brut && Date.now() - brut.t < DUREE_PAIEMENT_EN_COURS_MS) return brut
    if (brut) localStorage.removeItem(CLE_PAIEMENT_EN_COURS)
  } catch {
    /* illisible */
  }
  return null
}

/* Offre de sortie : proposée une seule fois par téléphone. */
const CLE_PROMO_SORTIE = 'grandimi:promo-sortie-vue'
function promoDejaVue() {
  try {
    return localStorage.getItem(CLE_PROMO_SORTIE) === '1'
  } catch {
    return false
  }
}
function marquerPromoVue() {
  try {
    localStorage.setItem(CLE_PROMO_SORTIE, '1')
  } catch {
    /* stockage refusé */
  }
}

function PaywallPage({ onBackHome, retourEchec = null }) {
  // Repli sur l'adresse du compte connecté : un ancien abonné qui se
  // reconnecte sur un nouveau téléphone n'a pas d'adresse de questionnaire
  // en mémoire, et voyait un bouton grisé sans explication.
  const [email] = useState(() => {
    const duQuestionnaire = localStorage.getItem('userEmail')
    if (duQuestionnaire) return duQuestionnaire
    try {
      return JSON.parse(localStorage.getItem('user') || '{}').email || ''
    } catch {
      return ''
    }
  })
  const prediction = useState(lireLaPrediction)[0]
  const [loading, setLoading] = useState(false)
  /* Passe à vrai quand la redirection dépasse DELAI_AVANT_MESSAGE_MS, pour
     nommer l'attente sous le bouton au lieu de la laisser tourner. */
  const [attenteLongue, setAttenteLongue] = useState(false)
  const [erreur, setErreur] = useState(null)
  const [lienParentVisible, setLienParentVisible] = useState(false)
  const [lienCopie, setLienCopie] = useState(false)
  const blocParentRef = useRef(null)
  /* L'annuel est présélectionné, comme sur tous les tunnels qui vendent
     sur ce marché. Ce n'est pas un piège : les deux offres sont affichées
     côte à côte, l'autre se prend en un geste, et le bouton du pied écrit
     le montant exact qui sera prélevé. Le défaut penche simplement du
     côté de l'offre qui coûte le moins cher au mois — et du seul format
     qu'un parent accepte volontiers, un paiement par an plutôt qu'un
     prélèvement mensuel sur le compte de son enfant. */
  const [paiementRepris] = useState(lirePaiementEnCours)
  /* Un paiement repris peut porter une ancienne offre (3 mois, À vie)
     qui n'est plus proposée : on retombe alors sur l'année. */
  const [planChoisi, setPlanChoisi] = useState(() =>
    OFFRES.some((o) => o.duree === paiementRepris?.plan) ? paiementRepris.plan : OFFRE_PAR_DEFAUT,
  )
  // Au retour d'un paiement échoué (Whop `status=failed|canceled`), on sait qu'il n'est
  // pas passé : le message de reprise « regarde ton reçu » ne s'applique pas.
  const [repriseVisible, setRepriseVisible] = useState(Boolean(paiementRepris) && !retourEchec)
  const [echecVisible, setEchecVisible] = useState(Boolean(retourEchec))
  useEffect(() => {
    if (paiementRepris && !retourEchec) capture('paiement_repris_apres_rechargement', { etape: paiementRepris.plan })
  }, [paiementRepris, retourEchec])
  useEffect(() => {
    if (!retourEchec) return
    oublierPaiementEnCours()
    capture('retour_paiement_echoue', { etape: planChoisi, statut: retourEchec })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const [, setPlans] = useState(PLANS_PAR_DEFAUT)

  /* Plus de réduction ni de minuteur à l'arrivée (23/11/2026, Samuel :
     « comme Taller »). `fin` ne sert plus qu'au lien parent (en pause). La
     réduction n'existe qu'à la fermeture : voir OffreSortie. */
  const [fin] = useState(finReduction)
  const [promoAcceptee, setPromoAcceptee] = useState(false)
  const [promoVisible, setPromoVisible] = useState(null) // null | 'paiement' | 'paywall'
  const [ouvrirApresPromo, setOuvrirApresPromo] = useState(false)
  /* L'offre de sortie ne concerne que l'année (20 €, comme Taller) : la semaine
     reste à son prix, même après « Réclamer ». */
  const cleWhop = promoAcceptee && planChoisi === 'an' ? 'an_promo' : planChoisi

  /* Les montants par défaut sont déjà corrects ; cet appel ne fait que
     les confirmer. S'il échoue (réseau, backend pas encore redéployé),
     l'écran reste utilisable avec les valeurs par défaut plutôt que de
     bloquer l'affichage du prix sur une page de paiement. */
  useEffect(() => {
    let annule = false
    apiClient
      .getPlans()
      .then((res) => {
        if (annule || !Array.isArray(res.plans)) return
        const parClef = {}
        for (const p of res.plans) parClef[p.key] = p
        setPlans((precedent) => ({ ...precedent, ...parClef }))
      })
      .catch(() => {})
    return () => {
      annule = true
    }
  }, [])

  /* Déclaré ICI, au-dessus du préchargement, et non plus après : il figure
     dans le tableau de dépendances de l'effet ci-dessous, et ce tableau est
     évalué PENDANT le rendu. Plus bas, la constante était encore en zone
     morte temporelle — le composant levait une ReferenceError et l'écran de
     paiement restait blanc. */
  const emailValide = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)

  /* ---------- Préparer la sortie pendant qu'il lit ----------

     Mesuré : notre appel de checkout prend 450 ms, et l'ouverture de la page
     Whop 400 à 700 ms de plus, auxquels s'ajoutent DNS et TLS vers un domaine
     que le navigateur n'a jamais contacté. Tout cela se payait au clic.

     Rien n'oblige à attendre le clic. L'URL de paiement est une adresse
     déterministe (identifiant de plan + e-mail), pas une session à usage
     unique : la demander à l'affichage ne réserve rien et ne coûte rien.
     Pendant que l'utilisateur lit le prix, on obtient donc l'URL ET on ouvre
     la connexion vers whop.com.

     Résultat : au clic il ne reste que la redirection elle-même. On ne peut
     pas accélérer la page de Whop — 925 ko reconstruits côté navigateur —
     mais on peut faire en sorte qu'elle commence à se charger une seconde
     plus tôt. */
  const [urlPrechargee, setUrlPrechargee] = useState(null)

  useEffect(() => {
    const lien = document.createElement('link')
    lien.rel = 'preconnect'
    lien.href = 'https://whop.com'
    lien.crossOrigin = ''
    document.head.appendChild(lien)
    return () => lien.remove()
  }, [])

  /* Relancé quand l'offre change : les deux formules n'ont pas la même URL,
     et servir celle de l'offre non retenue ferait payer le mauvais montant.
     `annule` empêche une réponse lente d'écraser un choix plus récent. */
  useEffect(() => {
    if (!emailValide) return undefined
    let annule = false
    setUrlPrechargee(null)

    const utilisateur = (() => {
      try {
        return JSON.parse(localStorage.getItem('user') || '{}')
      } catch {
        return {}
      }
    })()

    apiClient
      .createCheckout({ email, userId: utilisateur.id, plan: cleWhop })
      .then((res) => {
        if (!annule && res.checkout_url) setUrlPrechargee(res.checkout_url)
      })
      .catch(() => {
        /* Sans conséquence : le clic refera l'appel, simplement sans l'avance. */
      })

    return () => {
      annule = true
    }
  }, [cleWhop, email, emailValide])

  /* Une fois l'URL connue, on demande au navigateur de télécharger la page
     Whop en tâche de fond : au clic, elle est déjà là au lieu d'arriver. */
  useEffect(() => {
    if (!urlPrechargee) return undefined
    const lien = document.createElement('link')
    lien.rel = 'prefetch'
    lien.as = 'document'
    lien.href = urlPrechargee
    document.head.appendChild(lien)
    return () => lien.remove()
  }, [urlPrechargee])

  /* Dénominateur du seul taux que le brief demande de suivre :
     « paywall affichée → checkout Whop ouvert ». Sans cet
     événement, le numérateur seul ne veut rien dire. */
  useEffect(() => {
    paywallVue(planChoisi)
    // Une fois par affichage : le changement d'offre est un autre
    // événement, il ne doit pas regonfler celui-ci.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const offre = OFFRES.find((o) => o.duree === planChoisi) || OFFRES[1]
  const prixOffre = (o) => (promoAcceptee && o.duree === 'an' ? o.promo : o.reduit)


  /* Lien à transmettre au parent. Il porte l'id du compte enfant pour que le
     webhook Whop crédite ce compte-là et non celui du payeur. L'id est écrit
     au moment de la prédiction (cf. App.jsx). */
  const idEnfant = (() => {
    try {
      return JSON.parse(localStorage.getItem('user') || '{}').id || ''
    } catch {
      return ''
    }
  })()
  const lienParent = idEnfant
    ? `${window.location.origin}/?parent=${encodeURIComponent(idEnfant)}&offre=${planChoisi}&fin=${fin}`
    : ''

  const copierLien = async () => {
    try {
      await navigator.clipboard.writeText(lienParent)
      lienParentCopie()
      setLienCopie(true)
      setTimeout(() => setLienCopie(false), 2500)
    } catch {
      // Presse-papiers refusé (permission, http) : le champ reste
      // sélectionnable à la main, on n'affiche pas d'erreur bloquante.
      setLienCopie(false)
    }
  }

  /**
   * Redirige vers la page de paiement hébergée par Whop.
   *
   * Le frontend ne voit JAMAIS de données bancaires : c'est Whop qui les
   * collecte sur son propre domaine. Une version précédente affichait des
   * champs « numéro de carte » et « CVC » en clair — une violation PCI-DSS —
   * et validait le paiement avec un setTimeout de 2 s, ce qui offrait le
   * premium à quiconque cliquait.
   *
   * L'accès n'est PAS accordé ici : il l'est par le webhook Whop côté serveur,
   * après paiement réel.
   */
  /* ---------- Paiement Whop DANS la page ----------
     Rediriger vers whop.com coûtait plusieurs secondes au clic (leur page
     pèse ~925 ko et se reconstruit dans le navigateur). Le paiement intégré
     de Whop (loader.js) se prépare en arrière-plan, caché, dès que le
     paywall s'affiche ; au clic, on ne fait que le montrer. Quand il
     aboutit, Whop nous donne l'identifiant du paiement (pay_…) et on
     reprend exactement le retour habituel (?payment_id=…&status=success). */
  const [feuilleOuverte, setFeuilleOuverte] = useState(false)
  // Minuterie du repli vers whop.com : annulée si l'on ferme le paiement,
  // change d'offre ou quitte la page (sinon on envoyait sur Whop quelqu'un
  // qui venait d'annuler).
  const repliRef = useRef(null)
  const feuilleOuverteRef = useRef(false)
  feuilleOuverteRef.current = feuilleOuverte
  /* Carte refusée par la banque : Whop affiche le message de la banque, en
     anglais, puis plus rien. On ajoute au-dessus une sortie en français. */
  const [carteRefusee, setCarteRefusee] = useState(false)
  /* Le refus s'affiche dans une fenêtre au milieu de l'écran, avec une croix
     (23/11/2026, Samuel : « un truc qui apparaît et qui dit pourquoi »). */
  const [refusVisible, setRefusVisible] = useState(false)
  const carteRefuseeRef = useRef(false)
  carteRefuseeRef.current = carteRefusee
  /* Fermer le paiement sans payer : mesuré, pour savoir combien partent
     avant même d'essayer une carte et combien après un refus. */
  // Moment d'ouverture, pour mesurer le temps passé avant de fermer.
  const ouvertLeRef = useRef(0)
  /* Offre de sortie (Taller, 23/11/2026) : une seule fois, à la première
     fermeture du paiement ou du paywall, tant qu'on n'a pas déjà pris l'offre. */
  const proposerPromo = (origine) => {
    if (promoAcceptee || promoDejaVue()) return false
    marquerPromoVue()
    capture('promo_sortie_vue', { etape: planChoisi, origine })
    setPromoVisible(origine)
    return true
  }
  const quitter = () => {
    if (!proposerPromo('paywall')) onBackHome()
  }
  const fermerPromo = () => {
    capture('promo_sortie_fermee', { etape: planChoisi, origine: promoVisible })
    const origine = promoVisible
    setPromoVisible(null)
    if (origine === 'paywall') onBackHome()
  }
  const reclamerPromo = () => {
    capture('promo_sortie_reclamee', { etape: planChoisi, origine: promoVisible })
    setPlanChoisi('an') // l'offre de sortie est l'année
    /* On oublie le lien préchargé de l'ancien plan : sinon le paiement
       s'ouvrirait un instant sur le prix plein avant de basculer. */
    setUrlPrechargee(null)
    setPromoAcceptee(true)
    setPromoVisible(null)
    setOuvrirApresPromo(true)
  }
  const fermerPaiement = () => {
    oublierPaiementEnCours()
    capture('paiement_ferme_sans_payer', {
      etape: carteRefuseeRef.current ? 'apres_refus' : 'sans_essai',
      secondes: ouvertLeRef.current ? Math.round((Date.now() - ouvertLeRef.current) / 1000) : null,
      formulaire_affiche: formulairePretRef.current,
    })
    setFeuilleOuverte(false)
    proposerPromo('paiement')
  }
  useEffect(() => () => clearTimeout(repliRef.current), [])
  useEffect(() => {
    if (!feuilleOuverte) clearTimeout(repliRef.current)
  }, [feuilleOuverte])
  useEffect(() => {
    clearTimeout(repliRef.current)
  }, [planChoisi])
  const planWhop = urlPrechargee ? (urlPrechargee.match(/checkout\/(plan_[A-Za-z0-9]+)/) || [])[1] : null

  /* Whop a coupé l'ancien paiement intégré (loader.js) le 21/10/2026 : il
     affichait « This checkout is no longer available » sur toutes les
     offres. On utilise Whop Elements, son remplaçant (e-mails Whop des
     07, 13, 15 et 21/10). */
  const [whopPret, setWhopPret] = useState(() => typeof window !== 'undefined' && !!window.WhopElements)
  useEffect(() => {
    if (window.WhopElements) { setWhopPret(true); return undefined }
    let script = document.getElementById('whop-elements')
    if (!script) {
      script = document.createElement('script')
      script.id = 'whop-elements'
      script.src = 'https://cdn.whop.com/elements/amber/elements.js'
      script.setAttribute('data-whop-elements', '')
      script.async = true
      document.head.appendChild(script)
    }
    const pret = () => setWhopPret(!!window.WhopElements)
    script.addEventListener('load', pret)
    return () => script.removeEventListener('load', pret)
  }, [])

  /* Le formulaire Whop met parfois plusieurs secondes à apparaître
     (téléphone, réseau, offre qui vient de changer). Le panneau restait
     vide : rien à toucher, rien à faire défiler, et 83 fermetures sur 118
     arrivaient en moins de 4 s (29/10/2026). En attendant, on montre la
     forme du formulaire et un décompte ; on note quand il est vraiment là.

     Prêt = Whop dit lui-même qu'il a fini de charger (isLoading). Mesurer
     la hauteur de son iframe ne suffit pas : Whop la fixe AVANT d'avoir
     rempli le formulaire, si bien que sur iPhone l'attente s'effaçait sur
     un cadre encore vide (30/10/2026). Sans ce signal (version de Whop
     qui changerait), on retombe sur la hauteur. Et quoi qu'il arrive,
     l'attente s'efface au bout de 12 s. */
  const [formulairePret, setFormulairePret] = useState(false)
  const formulairePretRef = useRef(false)
  formulairePretRef.current = formulairePret
  /* Sur iPhone, le formulaire Whop s'affiche puis reste quelques secondes
     sans répondre (il démarre) : on ne peut ni défiler ni toucher, et on
     croit que c'est cassé (30/10/2026). L'attente reste donc affichée au
     moins DEMARRAGE_WHOP_MS après son montage. Monté depuis longtemps
     (offre gardée, page lue), il est prêt : pas d'attente du tout. */
  const DEMARRAGE_WHOP_MS = 5000
  const monteLeRef = useRef(0)

  // Le formulaire de paiement, monté dans le panneau dès que l'offre est connue.
  const blocWhopRef = useRef(null)
  useEffect(() => {
    if (!whopPret || !planWhop || !blocWhopRef.current) return undefined
    setFormulairePret(false)
    monteLeRef.current = Date.now()
    let paiement
    let minuteur
    let finAttente
    let fait = false
    const pret = () => {
      if (fait) return
      fait = true
      clearInterval(minuteur)
      // Chargé, mais il peint et démarre encore : au moins 0,4 s, et au
      // moins DEMARRAGE_WHOP_MS depuis son montage.
      const reste = Math.max(400, DEMARRAGE_WHOP_MS - (Date.now() - monteLeRef.current))
      finAttente = setTimeout(() => setFormulairePret(true), reste)
      if (feuilleOuverteRef.current && ouvertLeRef.current) {
        capture('whop_formulaire_affiche', { etape: planChoisi, attente_ms: Date.now() - ouvertLeRef.current })
      }
    }
    try {
      /* Thème sombre : en clair, le résumé Whop (« Abonnez-vous à Grandimi »,
         prix) s'affichait en gris foncé sur le fond noir du panneau, illisible.
         Pas de `compact` : sur téléphone, il coupe le côté droit du formulaire. */
      paiement = window.WhopElements({ locale: 'fr', appearance: { theme: { appearance: 'dark' } } }).checkout.create({
        plan: planWhop,
        returnUrl: `${window.location.origin}/`,
        onComplete: (resultat) => window.grandimiPaiementTermine?.(resultat),
      })
      paiement
        .create('checkout', { buyerEmail: emailValide ? email : '' })
        .mount(blocWhopRef.current)
      if (typeof paiement.isLoading === 'function') {
        const verifier = () => { if (!paiement.isLoading()) pret() }
        if (typeof paiement.subscribeLoading === 'function') paiement.subscribeLoading(verifier)
        minuteur = setInterval(verifier, 200)
      } else {
        const bloc = blocWhopRef.current
        minuteur = setInterval(() => {
          const grande = [...bloc.querySelectorAll('iframe')].some((f) => f.getBoundingClientRect().height > 150)
          if (grande || bloc.getBoundingClientRect().height >= 460) pret()
        }, 200)
      }
    } catch (e) {
      capture('whop_erreur_paiement', { etape: String(e?.message || 'montage').slice(0, 80) })
    }
    return () => {
      fait = true
      clearInterval(minuteur)
      clearTimeout(finAttente)
      try { paiement?.destroy() } catch { /* déjà détruit */ }
    }
  }, [whopPret, planWhop, email, emailValide])

  useEffect(() => {
    if (!feuilleOuverte || formulairePret) return undefined
    const limite = setTimeout(() => {
      capture('whop_attente_depassee', { etape: planChoisi })
      setFormulairePret(true)
    }, 12000)
    return () => clearTimeout(limite)
  }, [feuilleOuverte, formulairePret])

  useEffect(() => {
    /* Le script Whop appelle cette fonction avec TROIS valeurs, dans cet
       ordre : l'identifiant de l'offre, l'identifiant du paiement (pay_…),
       puis un objet de détails. L'ancienne version lisait `receipt_id` sur
       la première (un simple texte « plan_… ») : l'identifiant du paiement
       était toujours perdu, et le paiement n'était rattaché au compte que
       par l'e-mail tapé chez Whop. On accepte aussi un objet seul, au cas
       où Whop change sa façon d'appeler. */
    window.grandimiPaiementTermine = (premier, idPaiement, details) => {
      oublierPaiementEnCours()
      const id =
        // Whop Elements : { result: 'payment', paymentId: 'pay_…' }
        (premier && typeof premier === 'object' && premier.paymentId) ||
        (details && details.receipt_id) ||
        (typeof idPaiement === 'string' && idPaiement) ||
        (premier && typeof premier === 'object' && premier.receipt_id) ||
        ''
      capture('whop_paiement_termine', { etape: id ? 'avec_id' : 'sans_id' })
      window.location.href = id
        ? `/?payment_id=${encodeURIComponent(id)}&status=success`
        : '/?status=success'
    }

    /* Ce qui se passe DANS le formulaire Whop était invisible : on ne
       savait pas si des cartes étaient refusées. Chaque erreur de paiement
       et chaque étape du formulaire (une seule fois chacune) est mesurée. */
    const etapesVues = new Set()
    window.grandimiPaiementErreur = (...args) => {
      const code = args.map((a) => (a && typeof a === 'object' ? a.code || a.message || '' : a)).filter(Boolean).join(' ')
      capture('whop_erreur_paiement', { etape: String(code || 'inconnue').slice(0, 80) })
      setCarteRefusee(classerRefus(code))
      setRefusVisible(true)
    }
    window.grandimiPaiementEtat = (...args) => {
      const etat = args.map((a) => (a && typeof a === 'object' ? a.state || a.step || '' : a)).filter(Boolean).join(' ')
      const cle = String(etat || 'inconnu').slice(0, 60)
      if (etapesVues.has(cle)) return
      etapesVues.add(cle)
      capture('whop_etat', { etape: cle })
    }
    return () => {
      delete window.grandimiPaiementTermine
      delete window.grandimiPaiementErreur
      delete window.grandimiPaiementEtat
    }
  }, [])

  const ouvrirFeuille = (urlDeCetteOffre) => {
    setErreur(null)
    checkoutOuvert(planChoisi)
    noterPaiementEnCours(planChoisi)
    setRepriseVisible(false)
    ouvertLeRef.current = Date.now()
    setFeuilleOuverte(true)
    /* Bloqueur de pub, navigateur intégré, réseau lent : si le formulaire
       Whop n'est toujours pas là après 4 s, on part sur la page de
       paiement whop.com déjà préparée, au lieu de laisser un panneau vide. */
    clearTimeout(repliRef.current)
    repliRef.current = setTimeout(() => {
      if (!feuilleOuverteRef.current) return
      const bloc = document.querySelector('.pw2-feuille-whop')
      const monte = bloc && (bloc.querySelector('iframe') || bloc.hasAttribute('data-whop-checkout-mounted'))
      if (!monte && urlDeCetteOffre) {
        capture('whop_repli_redirection', { etape: planChoisi })
        window.location.href = urlDeCetteOffre
      }
    }, 4000)
  }

  useEffect(() => {
    const auRetour = (e) => {
      if (!e.persisted) return
      setLoading(false)
      setAttenteLongue(false)
    }
    window.addEventListener('pageshow', auRetour)
    return () => window.removeEventListener('pageshow', auRetour)
  }, [])

  /* Après « Réclamer l'offre limitée » : le plan promo est en place au rendu
     suivant, on ouvre alors le paiement sur CE plan. */
  useEffect(() => {
    if (!ouvrirApresPromo) return
    setOuvrirApresPromo(false)
    lancerPaiement()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ouvrirApresPromo])

  const lancerPaiement = async () => {
    if (planWhop) {
      ouvrirFeuille(urlPrechargee)
      return
    }

    setErreur(null)
    setLoading(true)

    /* Passé quatre secondes, on NOMME l'attente au lieu de la laisser
       tourner. ParentPage le fait déjà ; cet écran-ci ne le faisait pas.

       Mesuré : notre appel prend 450 ms à instance chaude. Ce n'est donc
       pas lui le sujet. Ce sont les deux étapes qui suivent, et qu'on ne
       contrôle ni l'une ni l'autre — le réveil éventuel de l'instance
       Render sur l'offre gratuite, puis la page de paiement de Whop, qui
       fait 925 ko et n'a aucun prix dans son HTML : tout y est reconstruit
       côté navigateur, d'où les rectangles gris.

       Un bouton qui tourne en silence pendant ce temps-là se lit comme un
       bouton cassé. Une phrase qui dit où l'on va se lit comme une
       redirection. */
    const minuterie = setTimeout(() => setAttenteLongue(true), DELAI_AVANT_MESSAGE_MS)
    const finir = () => {
      clearTimeout(minuterie)
      setAttenteLongue(false)
    }

    try {
      const utilisateur = JSON.parse(localStorage.getItem('user') || '{}')

      /* L'URL a presque toujours été obtenue pendant la lecture de l'écran.
         Quand c'est le cas, il ne reste rien entre le doigt et Whop. Sinon —
         premier rendu très rapide, réseau capricieux, e-mail arrivé tard — on
         la demande ici, exactement comme avant. */
      const checkoutURL =
        urlPrechargee ||
        (
          await apiClient.createCheckout({
            email,
            userId: utilisateur.id,
            plan: cleWhop,
          })
        ).checkout_url

      if (!checkoutURL) {
        throw new Error("Le serveur n'a pas renvoyé d'URL de paiement.")
      }

      localStorage.setItem('user', JSON.stringify({ ...utilisateur, email }))

      /* Constaté le 25/10/2026 : changer d'offre efface le lien le temps
         d'en obtenir un nouveau. Toucher « Continuer » à ce moment-là
         quittait le site pour whop.com, et le bouton restait bloqué sur
         « Redirection… ». Le formulaire intégré marche avec ce lien : on
         l'ouvre sur place, comme d'habitude. */
      if (/checkout\/plan_[A-Za-z0-9]+/.test(checkoutURL)) {
        finir()
        setLoading(false)
        setUrlPrechargee(checkoutURL)
        ouvrirFeuille(checkoutURL)
        return
      }

      /* Émis AVANT window.location.href : la redirection décharge la
         page, et PostHog n'aurait plus le temps d'envoyer quoi que ce
         soit après. */
      checkoutOuvert(planChoisi)
      window.location.href = checkoutURL
    } catch (err) {
      finir()
      checkoutEchoue(planChoisi, err.message)
      setErreur(
        err.message || "Impossible d'ouvrir la page de paiement. Réessaie dans un instant.",
      )
      setLoading(false)
    }
  }



  /* Un parent est le payeur : lui proposer de faire payer un parent n'a
     pas de sens. Le lien reste offert à tous les autres, y compris quand
     le profil n'a pas été renseigné (session antérieure au tunnel actuel)
     — c'est le défaut le moins coûteux des deux. */
  // Paiement par un parent : en pause (bonus, pas la priorité — 12/10/2026).
  // Repasser à `prediction.profil !== 'parent'` pour le réafficher.
  const proposerLeParent = false

  const blocOffres = (
    <section className="pw3-offres" role="radiogroup" aria-label="Choisir ton plan">
      {OFFRES.map((o) => {
        const choisie = planChoisi === o.duree
        return (
          <button
            key={o.duree}
            type="button"
            role="radio"
            aria-checked={choisie}
            className={`pw3-offre ${choisie ? 'is-choisie' : ''}`}
            onClick={() => {
              setPlanChoisi(o.duree)
              mesurerPlanChoisi(o.duree)
            }}
          >
            {/* Comme Taller (23/11/2026) : le nom et le prix, rien d'autre. */}
            {o.populaire && <span className="pw3-offre-bandeau">Meilleure offre</span>}
            <span className="pw3-offre-nom">{o.nom}</span>
            <span className="pw3-offre-coche" aria-hidden="true">{choisie && <Check size={14} strokeWidth={3} />}</span>
            <span className="pw3-offre-total">
              {euros(prixOffre(o))} <small>{o.facture}</small>
            </span>
          </button>
        )
      })}
    </section>
  )

  /* Comme Taller (24/11/2026, Samuel : « oui comme Taller ») : un seul bouton
     « Continuer », fixé en bas de l'écran, qui sert aux deux blocs d'offres. */
  const blocAction = (
    <div className="pw3-action">
        <button
          type="button"
          className="funnel-cta"
          onClick={lancerPaiement}
          disabled={!emailValide || loading}
        >
          {loading ? (
            <>
              <Spinner />
              Redirection…
            </>
          ) : (
            'Continuer'
          )}
        </button>

        <p className="pw2-facture">
          {`Facturé ${euros(prixOffre(offre))} ${offre.facture}, renouvelé automatiquement`}
          {' · '}
          <a href="/cgv.html">Conditions</a> · Résiliable à tout moment
        </p>


        {/* `role="status"` et non un paragraphe muet : le message apparaît
            plusieurs secondes après le clic, donc un lecteur d'écran doit
            l'annoncer sans que l'utilisateur ait à aller le chercher. */}
        {attenteLongue && (
          <p className="paywall-attente" role="status">
            On ouvre la page de paiement sécurisée de Whop. Ça peut prendre
            quelques secondes — ne ferme pas.
          </p>
        )}

        {/* Deuxième action de plein droit, pas un lien replié au milieu de la
            page. L'utilisateur type a 14 ans et pas de carte bancaire : lui
            faire chercher ce chemin, c'est le perdre. Contour et non aplat —
            la hiérarchie reste lisible. */}
        {lienParent && proposerLeParent && (
          <button
            type="button"
            className="paywall-parent-cta"
            onClick={() => {
              lienParentOuvert()
              setLienParentVisible(true)
              blocParentRef.current?.scrollIntoView({
                behavior: 'smooth',
                block: 'center',
              })
            }}
          >
            Je n’ai pas de carte — faire payer par un parent
          </button>
        )}
    </div>
  )

  return (
    <div className="night paywall">
      {/* Mise en page calquée sur le paywall GoTall, à la demande du
          client : logo, « Choisis ton offre », cinq étoiles, un avis, les
          deux offres l’une sous l’autre, un bouton. Rien d’autre. Pas de
          compte à rebours ni de « X personnes aujourd’hui » : ce seraient
          des chiffres inventés. */}
      <header className="pw2-top">
        <button type="button" className="pw2-fermer" onClick={quitter} aria-label="Fermer">
          <X size={24} aria-hidden="true" />
        </button>
        <h1 className="pw3-titre-haut">Grandimi premium</h1>
      </header>

      <main className="paywall-scroll pw2 pw3">
        {echecVisible && (
          <div className="pw3-reprise pw3-echec" role="alert">
            <p className="pw3-reprise-titre">{retourEchec === 'canceled' ? 'Paiement annulé' : 'Ton paiement n’a pas abouti'}</p>
            <p>
              {retourEchec === 'canceled'
                ? 'Tu as annulé le paiement. Rien n’a été prélevé.'
                : 'Rien n’a été prélevé. Souvent, la banque n’a pas reçu ta validation à temps, ou elle a refusé le paiement. Réessaie : si ta banque te le demande, valide dans son appli sans quitter cette page. Sinon, essaie une autre carte ou Apple Pay.'}
            </p>
            <button
              type="button"
              className="funnel-cta pw3-reprise-cta"
              onClick={() => {
                capture('paiement_reessaye_apres_echec', { etape: planChoisi, statut: retourEchec })
                setEchecVisible(false)
                lancerPaiement()
              }}
            >
              Réessayer le paiement
            </button>
            <button type="button" className="pw3-reprise-fermer" onClick={() => setEchecVisible(false)}>
              Fermer
            </button>
          </div>
        )}

        {repriseVisible && (
          <div className="pw3-reprise" role="status">
            <p className="pw3-reprise-titre">Tu étais en train de payer</p>
            <p>
              Si ta banque a validé, ton accès s’ouvre en 1 minute : <strong>regarde l’e-mail de reçu de Whop avant de repayer</strong>.
              Sinon, rien n’a été prélevé : réessaie ci-dessous.
            </p>
            <button
              type="button"
              className="funnel-cta pw3-reprise-cta"
              onClick={() => {
                capture('paiement_reessaye_apres_rechargement', { etape: planChoisi })
                lancerPaiement()
              }}
            >
              Réessayer le paiement
            </button>
            <button
              type="button"
              className="pw3-reprise-fermer"
              onClick={() => {
                oublierPaiementEnCours()
                setRepriseVisible(false)
              }}
            >
              J’ai reçu le reçu, c’est bon
            </button>
          </div>
        )}

        <PhraseAcces />

        {blocOffres}

        <CeQueTuObtiens prediction={prediction} />

        <div className="paywall-paiement">
          <p className="paywall-paiement-titre">
            <ShieldCheck size={17} aria-hidden="true" />
            Paiement sécurisé, encaissé par Whop
          </p>
          <ul className="paywall-paiement-moyens">
            <li><span className="paywall-paiement-whop" aria-hidden="true">W\</span>Whop</li>
            <li><CreditCard size={16} aria-hidden="true" />Carte bancaire</li>
            <li><Wallet size={16} aria-hidden="true" />Apple Pay</li>
          </ul>
        </div>

        {erreur && (
          <p className="funnel-error" role="alert">
            {erreur}
          </p>
        )}

        {/* « Ton plan contient » est remplacé par les cartes « Ce que tu
            obtiendras » en haut de page (30/10/2026). */}

        {/* Ordre voulu par Samuel (24/11/2026) : valeur, prix, avis, questions, puis les prix. */}
        {/* Avis clients, disposition de TrendSaaS. UNIQUEMENT de vrais avis,
            reçus de vrais clients (jamais inventés : pratique commerciale
            trompeuse). Prénom et âge seulement, pas de photo de mineur :
            l'initiale tient lieu d'avatar. Avis de Lucas transmis par
            Samuel le 30/10/2026 comme venant d'un vrai client. */}
        {AVIS.length > 0 && (
          <section className="pw3-avis" aria-label="Avis de clients">
            <h2>Ce qu’ils en disent</h2>
            {/* Preuve sociale vraie : 11 729 personnes avec une analyse le
                19/11/2026 (dont 9 763 de moins de 18 ans) — « jeunes » et non
                « ados », car environ 2 000 ont 18 ans ou plus. */}
            <p className="pw3-preuve"><span aria-hidden="true">👥</span> Plus de 11 000 jeunes ont déjà fait leur analyse</p>
            {AVIS.map(({ prenom, age, cm, texte }) => (
              <figure key={prenom + texte.slice(0, 12)} className="pw3-avis-carte">
                <span className="pw3-avis-initiale" aria-hidden="true">{prenom[0]}</span>
                <div>
                  <blockquote>« {texte} »</blockquote>
                  <figcaption>
                    <span>{prenom}{age ? `, ${age} ans` : ''}</span>
                    {cm && <span className="pw3-avis-cm">{cm}</span>}
                    <span className="pw3-avis-etoiles" aria-label="5 étoiles sur 5">★★★★★</span>
                  </figcaption>
                </div>
              </figure>
            ))}
          </section>
        )}

        {/* FAQ dans le style TrendSaaS : les objections, avec ses mots à lui.
            15/12/2026 (Samuel : « enlève cela du paywall ») : masquée. Le code
            reste ; pour la remettre, passer AFFICHER_FAQ_PAYWALL à true. */}
        {AFFICHER_FAQ_PAYWALL && (
        <section className="pw3-faq">
          <h2>Les questions qu’on nous pose</h2>
          {[
            ['J’ai 17 ans, ça peut encore marcher ?', 'Oui. Chez les garçons, la croissance continue souvent jusqu’à 18-21 ans. Et ta posture, elle, se travaille à tout âge.'],
            ['En quoi c’est différent des conseils trouvés sur TikTok ?', 'TikTok, c’est pour tout le monde. Ton plan est fait pour toi, et basé sur la science.'],
            ['Je peux arrêter quand je veux ?', 'Oui. Tu résilies en un clic depuis ton compte, sans justification.'],
          ].map(([q, r]) => (
            <details key={q} className="pw3-faq-item">
              <summary>{q}</summary>
              <p>{r}</p>
            </details>
          ))}
        </section>
        )}

        {/* Comme TrendSaaS : les offres reviennent en bas de page. */}
        <h2 className="pw3-choisis">Reprends là où tu en étais</h2>
        {blocOffres}

        {lienParent && proposerLeParent && (
          <section className="paywall-parent" ref={blocParentRef}>
            {lienParentVisible && (
              <div className="paywall-parent-body">
                <h2 className="paywall-section-title">Faire payer par un parent</h2>
                <p>
                  Envoie ce lien à ton parent. Il pourra régler depuis son e-mail, et ton
                  accès s’ouvrira ici, sur ce compte.
                </p>
                <input
                  type="text"
                  readOnly
                  value={lienParent}
                  onFocus={(evenement) => evenement.target.select()}
                  aria-label="Lien à envoyer à un parent"
                />
                <button type="button" className="funnel-link" onClick={copierLien}>
                  {lienCopie ? '✓ Lien copié' : 'Copier le lien'}
                </button>
              </div>
            )}
          </section>
        )}
      </main>

      <div className="pw3-pied">{blocAction}</div>

      {planWhop && (
        <div
          className={`pw2-feuille ${feuilleOuverte ? 'is-ouverte' : ''}`}
          aria-hidden={!feuilleOuverte}
          /* Plus de fermeture en touchant le fond : sur téléphone, le haut
             de la page reste visible au-dessus du paiement, et un toucher
             là (défiler, viser la croix de la page) le refermait sans le
             vouloir. Près de la moitié des fermetures arrivaient en moins
             de 3 s (25/10/2026). On ferme avec la croix du panneau. */
        >
          <div className="pw2-feuille-panneau" role="dialog" aria-label="Paiement">
            <div className="pw2-feuille-tete">
              <span>{offre.nom} · {euros(prixOffre(offre))}</span>
              <button type="button" onClick={fermerPaiement} aria-label="Fermer le paiement">
                <X size={20} aria-hidden="true" />
              </button>
            </div>
            <p className="pw2-feuille-sous-titre">
              {offre.jours ? 'Sans engagement · résiliable à tout moment' : 'Paiement unique · accès à vie'}
            </p>
            {!carteRefusee && NAVIGATEUR_INTEGRE && (
              <p className="pw2-avertissement">
                Tu es dans {NAVIGATEUR_INTEGRE} : si la page se recharge, ouvre grandimi.com dans Safari ou Chrome.
              </p>
            )}
            <div className="pw2-feuille-carte">
              {!formulairePret && (
                /* La silhouette du formulaire Whop, sans texte (comme TrendSaaS,
                   30/10/2026) : on voit que le paiement arrive, on attend. */
                <div className="pw2-attente" role="status" aria-label="Chargement du paiement">
                  <div className="pw2-sq">
                    <div className="pw2-sq-tete">
                      <span className="pw2-sq-b pw2-sq-logo" />
                      <span className="pw2-sq-b pw2-sq-nom" />
                      <span className="pw2-sq-b pw2-sq-lien" />
                    </div>
                    <span className="pw2-sq-b pw2-sq-prix" />
                    <span className="pw2-sq-b pw2-sq-sous-prix" />
                    <div className="pw2-sq-bas">
                      <span className="pw2-sq-b pw2-sq-etiquette" />
                      <span className="pw2-sq-b pw2-sq-champ" />
                      <div className="pw2-sq-carte">
                        <div className="pw2-sq-ligne">
                          <span className="pw2-sq-b pw2-sq-rond" />
                          <span className="pw2-sq-b pw2-sq-petit" />
                          <span className="pw2-sq-b pw2-sq-moyen" />
                        </div>
                        <span className="pw2-sq-b pw2-sq-etiquette pw2-sq-large" />
                        <div className="pw2-sq-cadre">
                          <div className="pw2-sq-cadre-haut"><span className="pw2-sq-b pw2-sq-large" /></div>
                          <div className="pw2-sq-cadre-bas">
                            <div><span className="pw2-sq-b pw2-sq-petit" /></div>
                            <div><span className="pw2-sq-b pw2-sq-mini" /></div>
                          </div>
                        </div>
                        <span className="pw2-sq-b pw2-sq-etiquette pw2-sq-large" />
                        <span className="pw2-sq-b pw2-sq-champ" />
                      </div>
                    </div>
                  </div>
                </div>
              )}
              <div key={planWhop} ref={blocWhopRef} className="pw2-feuille-whop" />
            </div>
            <p className="pw2-feuille-securite">🔒 Paiement sécurisé, encaissé par Whop</p>
            {urlPrechargee && (
              <p className="pw2-feuille-secours">
                Le paiement ne s’affiche pas ?
                <a
                  href={urlPrechargee}
                  onClick={() => capture('whop_lien_secours', { etape: planChoisi })}
                >
                  Payer sur la page sécurisée Whop ↗
                </a>
              </p>
            )}
          </div>
        </div>
      )}

      {promoVisible && <OffreSortie onReclamer={reclamerPromo} onFermer={fermerPromo} />}
      {carteRefusee && refusVisible && (
        <RefusPaiement
          titre={(MESSAGES_REFUS[carteRefusee] || MESSAGES_REFUS.autre)[0]}
          texte={(MESSAGES_REFUS[carteRefusee] || MESSAGES_REFUS.autre)[1]}
          carteAdo={REFUS_CARTE_ADO.includes(carteRefusee)}
          onFermer={() => setRefusVisible(false)}
        />
      )}
    </div>
  )
}

export default PaywallPage
