/* Comprendre un ado qui écrit vite, sur son téléphone : « sa marche », « je
   dor mal », « calsium », « jmange pas le matin ».

   Deux étapes, avant de chercher le sujet :
   1. des raccourcis de téléphone remplacés par la vraie formule ;
   2. les mots mal écrits ramenés au mot le plus proche de la liste des mots
      que le coach connaît (une lettre de travers ou deux lettres échangées).

   Prudent exprès : un mot n'est corrigé que s'il n'est pas déjà connu, s'il
   ressemble FORT à un mot de la liste, et s'il commence par la même lettre.
   Mieux vaut ne pas corriger que changer le sens d'une phrase. */

// Les raccourcis de téléphone (mots entiers, après passage en minuscules sans accents).
const MOTS = {
  koi: 'quoi', quoi: 'quoi', pk: 'pourquoi', pq: 'pourquoi', pourkoi: 'pourquoi', pourquoi: 'pourquoi',
  cmt: 'comment', coment: 'comment', comen: 'comment', comant: 'comment',
  ske: 'est ce que', tro: 'trop', tt: 'tout', bcp: 'beaucoup', bcq: 'beaucoup', vrmt: 'vraiment', vrm: 'vraiment',
  jsp: 'je sais pas', pr: 'pour', pck: 'parce que', pcq: 'parce que', cc: 'coucou', slt: 'salut', bjr: 'bonjour',
  ct: 'c etait', ptn: '', mdr: '', ptdr: '', lol: '', stp: '', svp: '', stv: '',
  veu: 'veux', ya: 'il y a', yen: 'il y en', jme: 'je me', jte: 'je te',
};

// « jmange » → « je mange », « jsuis » → « je suis », « jai » → « j ai ».
const JE = /\bj(suis|mange|veux|peux|vais|dors|dor|fais|fait|fume|aime|arrive|bois|crois|sais|pense|voudrais|devrais|ferais|grandis|mesure|fais)\b/g;

export function raccourcis(q) {
  let s = q;
  // « sa » veut dire « ça » quand il est suivi d'un verbe courant.
  s = s.replace(/\bsa (marche|fonctionne|fait|sert|va|aide|change|donne|peut|veut|dure|prend|compte|existe|est|vaut|suffit)\b/g, 'ca $1');
  s = s.replace(/\b(ces|ses|c est) (quoi|koi)\b/g, 'c est quoi');
  s = s.replace(/\bsa (marche|fonctionne)\b/g, 'ca $1');
  s = s.replace(JE, (_, v) => `je ${v}`);
  s = s.replace(/\bjai\b/g, 'j ai');
  s = s.split(' ').map((m) => (Object.prototype.hasOwnProperty.call(MOTS, m) ? MOTS[m] : m)).join(' ');
  return s.replace(/\s+/g, ' ').trim();
}

// Les mots que le coach connaît (formes entières, sans accents).
const VOCAB = [
  'grandir', 'grandis', 'grandit', 'croissance', 'taille', 'petit', 'petite', 'grand', 'grande', 'centimetres', 'puberte', 'adolescent',
  'dormir', 'dors', 'dort', 'dormi', 'sommeil', 'coucher', 'fatigue', 'reveil', 'sieste', 'insomnie', 'endormir', 'nuit',
  'manger', 'mange', 'manges', 'repas', 'dejeuner', 'diner', 'gouter', 'collation', 'cuisiner', 'nourriture', 'alimentation', 'aliments',
  'proteine', 'proteines', 'calcium', 'laitage', 'laitages', 'yaourt', 'fromage', 'vitamine', 'vitamines', 'lactose', 'viande', 'poisson', 'oeuf', 'oeufs',
  'vegetarien', 'vegan', 'halal', 'sucre', 'boire', 'hydratation', 'poids', 'maigre', 'maigrir', 'grossir', 'regime',
  'muscu', 'musculation', 'sport', 'basket', 'football', 'natation', 'courir', 'etirement', 'etirements', 'souplesse', 'suspension', 'saut', 'sauts', 'sauter', 'exercice', 'exercices', 'seance', 'bouger', 'entrainement',
  'posture', 'dos', 'epaules', 'voute', 'redresser', 'droit', 'mur',
  'ecran', 'ecrans', 'telephone', 'portable', 'tiktok', 'jeux', 'musique',
  'medecin', 'docteur', 'pediatre', 'hormone', 'complement', 'complements', 'supplement', 'pilule', 'pilules', 'creatine', 'whey',
  'douleur', 'douleurs', 'genou', 'genoux', 'blessure', 'malade', 'fievre', 'stress', 'angoisse', 'triste', 'seul',
  'parents', 'genetique', 'famille', 'pere', 'mere', 'frere', 'soeur', 'plaque', 'plaques',
  'potentiel', 'estimation', 'prediction', 'predire', 'optimiser', 'resultat', 'resultats', 'marche', 'efficace', 'vraiment', 'promesse',
  'abonnement', 'rembourse', 'remboursement', 'compte', 'application', 'serie', 'routine', 'parcours', 'niveau', 'motivation', 'flemme',
  'cafe', 'cafeine', 'energie', 'boisson', 'cigarette', 'alcool', 'cannabis', 'masturbation', 'mesurer', 'mesure', 'toise',
  'combien', 'comment', 'pourquoi', 'quand', 'jamais', 'toujours', 'aujourd', 'demain', 'matin', 'soir', 'weekend',
];
const CONNUS = new Set(VOCAB);

// Distance entre deux mots : une lettre ajoutée, retirée, changée, ou deux lettres échangées = 1.
function distance(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cout = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cout);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}

function corrigerMot(mot) {
  if (mot.length < 4 || CONNUS.has(mot) || /\d/.test(mot)) return mot;
  const seuil = mot.length >= 8 ? 2 : 1;
  let meilleur = null;
  let dmin = seuil + 1;
  for (const v of VOCAB) {
    if (v[0] !== mot[0] || Math.abs(v.length - mot.length) > seuil) continue;
    const d = distance(mot, v);
    if (d < dmin) { dmin = d; meilleur = v; }
  }
  return meilleur && dmin <= seuil ? meilleur : mot;
}

// Les mots de 3 lettres posent un autre problème : « dor » (dors), « tro »… on les traite à part.
const COURTS = { dor: 'dors', sa: 'sa' };

export function corrigerFautes(q) {
  return q.split(' ').map((m) => COURTS[m] || corrigerMot(m)).join(' ');
}

/* Tout le passage : la question, comprise. Le résultat sert à CHERCHER le
   sujet ; ce que l'ado a écrit n'est jamais modifié à l'écran. */
export function comprendre(normalisee) {
  return corrigerFautes(raccourcis(normalisee));
}
