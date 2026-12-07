/* Le premier filet de la communauté : ce qu'un ado n'a pas le droit de
   publier. Les ados sont mineurs, donc :
   - pas de liens, d'adresses, de numéros, de pseudos de réseaux ;
   - pas de médicaments, compléments, chirurgie (c'est l'affaire d'un médecin) ;
   - pas de mots qui rabaissent ;
   - si quelqu'un dit qu'il va mal, on ne publie pas : on lui répond avec de
     l'aide (147 en Suisse, 3114 en France, 112 en urgence).

   Ce filtre tourne dans l'appli pour guider l'ado. Le serveur devra refaire
   les mêmes vérifications : l'appli ne protège de rien toute seule. */

const normaliser = (t) =>
  String(t || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[’']/g, ' ')
    .replace(/[^a-z0-9@ .:/+-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const DETRESSE = [/suicid/, /me tuer/, /veux mourir/, /envie de mourir/, /plus envie de vivre/, /envie d en finir/, /en finir avec/, /me faire du mal/, /me faire mal/, /automutil/, /scarifi/, /me couper les veines/, /personne ne m aime/, /je me deteste/, /je veux disparaitre/];

const REGLES = [
  [/https?:|www\.|\.(com|fr|ch|net|org|io|gg|me)\b|\bbit\.ly/, 'Pas de liens ni d’adresses de sites.'],
  [/@\w|\b(snap|snapchat|insta|instagram|discord|whatsapp|telegram|tiktok|tik tok|kik|skype)\b/, 'Pas de pseudos de réseaux ni de contacts : tout reste ici.'],
  [/\d[\d .+-]{7,}\d/, 'Pas de numéros de téléphone.'],
  [/complement|supplement|pilule|gelule|hormone de croissance|\bhgh\b|steroide|anabolisant|creatine|\bwhey\b|melatonine|\bzinc\b|collagene|chirurgie|allongement|\boperation\b|piqure|injection|medicament/, 'On ne parle pas ici de médicaments, compléments ou chirurgie : pour ça, demande à un médecin.'],
  [/connard|connasse|salope|\bpute\b|encule|\bntm\b|\bfdp\b|\bpd\b|batard|\bnain(e)?s?\b|\bgnome\b|\btg\b|ferme ta gueule/, 'Pas de mots qui rabaissent : ici on s’entraide.'],
];

export const AIDE_DETRESSE = [
  'Ce que tu écris me touche, et tu n’as pas à porter ça tout seul.',
  'Parle-en dès aujourd’hui à un adulte de confiance : un parent, un prof, l’infirmière de l’école.',
  'En Suisse, le 147 (Pro Juventute) est gratuit et répond jour et nuit. En France, le 3114. En urgence, le 112.',
];

/** Verdict sur un texte avant publication : { ok, detresse, raison }. */
export function verifierTexte(texte) {
  const t = normaliser(texte);
  if (DETRESSE.some((m) => m.test(t))) return { ok: false, detresse: true, raison: '' };
  for (const [motif, raison] of REGLES) if (motif.test(t)) return { ok: false, detresse: false, raison };
  return { ok: true, detresse: false, raison: '' };
}

/** Vérifie un post entier (titre + texte) : taille et contenu. */
export function verifierPost({ titre, texte }) {
  const ti = String(titre || '').trim();
  const te = String(texte || '').trim();
  if (ti.length < 3) return { ok: false, detresse: false, raison: 'Ajoute un titre (3 caractères au moins).' };
  if (te.length < 10) return { ok: false, detresse: false, raison: 'Explique un peu plus (10 caractères au moins).' };
  return verifierTexte(`${ti} ${te}`);
}

export const LIMITES = { titre: 80, texte: 300, reponse: 200, pseudo: 20 };

/** Un pseudo propre : lettres, chiffres, tiret, 20 caractères ; sinon « Anonyme ». */
export function nettoyerPseudo(p) {
  const s = String(p || '').replace(/[^\p{L}\p{N}_ -]/gu, '').trim().slice(0, LIMITES.pseudo);
  // Personne ne se fait passer pour l'équipe (même liste que le serveur).
  if (!s || !verifierTexte(s).ok || /grandimi|equipe|admin|modo|moderat|officiel|support|staff|coach/.test(normaliser(s))) return 'Anonyme';
  return s;
}
