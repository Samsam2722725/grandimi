/* Le Coach Grandimi : la banque de réponses.

   Ce fichier répond aux questions qu'un ado se pose vraiment sur sa taille.
   Il tourne dans le téléphone, sans serveur ni IA : c'est la version « de
   départ » du chat, et ce sera ensuite le filet de sécurité quand l'IA ne
   répondra pas. Chaque sujet a des mots-clés (sans accents, en minuscules)
   et une réponse qui sait lire le profil de l'ado (âge, sommeil, points
   faibles, objectif de protéines…).

   Les règles de ton, valables pour TOUTES les réponses (et à reprendre dans
   les consignes de l'IA) :
   - on parle comme un pote, simple, en « tu » ;
   - JAMAIS de centimètres promis, et JAMAIS de « marge » ni de
     « fourchette » : le coach répète la taille estimée par l'app, telle quelle ;
   - JAMAIS de complément, de médicament, de régime ni de piqûre conseillé ;
   - si l'ado va mal (détresse, harcèlement, alimentation), une réponse
     gentille et un adulte de confiance, pas de conseil de coach ;
   - on ne parle que de croissance, de sommeil, d'alimentation, de sport,
     de posture et de l'app. Le reste : on le dit gentiment. */


/* La question, ramenée à des mots simples : minuscules, sans accents ni
   ponctuation, pour que « Pourquoi j’ai MAL au dos ?? » et « pourquoi j ai
   mal au dos » donnent la même chose. */
import { TEXTES } from './coach-textes.js';
import { corrigerFautes, raccourcis } from './coach-langage.js';
import { SUJETS_PLUS, TEXTES_PLUS, COPIES, RENFORTS, domaineGeneral } from './coach-sujets-plus.js';

export const normaliser = (texte) => String(texte || '')
  .toLowerCase()
  .normalize('NFD')
  .replace(/[̀-ͯ]/g, '')
  .replace(/[’'`]/g, ' ')
  .replace(/œ/g, 'oe')
  .replace(/[^a-z0-9 ]+/g, ' ')
  .replace(/\s+/g, ' ')
  .trim();


/* ---------------------------------------------------------------------------
   Les sujets. `poids` : plus il est haut, plus le sujet passe devant les
   autres quand la question en touche plusieurs (la détresse passe toujours
   avant tout). `suite` : les questions proposées après la réponse, pour que
   la conversation continue.
   --------------------------------------------------------------------------- */
const SUJETS_BRUTS = [
  // ----- Quand ça ne va pas : on ne fait pas le coach -----
  {
    id: 'detresse', poids: 100,
    motifs: [/suicid/, /me tuer/, /mourir/, /envie de mourir/, /plus envie de vivre/, /me faire du mal/, /me faire mal/, /automutil/, /scarifi/, /me couper (les veines|le bras|la peau)/, /harcel/, /on me frappe/, /je me deteste/, /depress/, /deprim/, /viol\b/, /agress/, /\babus\b/, /j en peux plus/, /je veux disparaitre/],
    suite: [],
  },
  {
    id: 'alimentation-inquietante', poids: 60,
    motifs: [/me faire vomir/, /me fais vomir/, /je vomis/, /vomir expres/, /vomis (expres|volontairement|apres manger)/, /anorex/, /boulim/, /arreter de manger/, /ne plus manger/, /plus rien manger/, /ne mange plus/, /mange plus rien/, /mange presque rien/, /manger moins pour maigrir/, /sauter des repas pour maigrir/, /je me trouve gros/, /je me trouve grosse/, /je me trouve moche/, /je jeune/],
    suite: ['Que manger pour grandir ?', 'Est-ce que je suis trop maigre ?'],
  },

  // ----- Santé : on renvoie vers un médecin -----
  {
    id: 'douleur', poids: 30,
    motifs: [/\bmal au (genou|dos|pied|mollet|cou|ventre|tibia|hanche)/, /\bmal aux (genoux|jambes|pieds|chevilles|hanches|articulations|os)/, /douleur/, /ca fait mal/, /me fait mal/, /blesse/, /claque/, /foulure/, /entorse/, /osgood/, /croissance qui fait mal/],
    suite: ['Comment bien me mesurer ?', 'Quand voir un médecin ?'],
  },
  {
    id: 'medecin', poids: 25,
    motifs: [/hormone de croissance.*(piqure|injection|traitement|medecin|prescri)/, /(piqure|injection|traitement|medicament|ordonnance)/, /endocrino/, /pediatre/, /medecin/, /docteur/, /consulter/, /retard de croissance/, /anormal/, /maladie/, /quand voir un/],
    suite: ['Quand est-ce que je vais arrêter de grandir ?', 'Est-ce que je suis petit pour mon âge ?'],
  },
  {
    id: 'chirurgie', poids: 40,
    motifs: [/chirurgie/, /operation/, /operer/, /allongement/, /allonger (les|mes) (jambes|os)/, /prothese/, /fracture volontaire/],
    suite: ['Est-ce que ça marche vraiment ?', 'Que faire en premier ?'],
  },
  {
    id: 'complements', poids: 22,
    motifs: [/complement/, /supplement/, /\bwhey\b/, /creatine/, /gelule/, /comprime/, /pilule/, /\bzinc\b/, /omega/, /collagene/, /moringa/, /glucosamine/, /booster/, /produit miracle/, /poudre/, /vitamines?\b(?!.*\bd\b)/, /steroide/, /anabolisant/, /hormone (en|a) prendre/],
    suite: ['Que manger pour grandir ?', 'La vitamine D, ça sert à quoi ?'],
  },
  {
    id: 'poids', poids: 18,
    motifs: [/\bpoids\b/, /\bmaigre\b/, /trop maigre/, /\bgros\b/, /trop gros/, /grosse/, /grossir/, /maigrir/, /prendre du poids/, /perdre du poids/, /calorie/, /\bimc\b/, /regime pour/, /faire un regime/, /ventre/, /gras\b/, /obes/, /minceur/],
    suite: ['Que manger pour grandir ?', 'Pas le temps de cuisiner, je mange quoi ?'],
  },
  {
    id: 'cigarette', poids: 20,
    motifs: [/cigarette/, /tabac/, /\bvape/, /\bpuff/, /fumer/, /alcool/, /\bbiere/, /cannabis/, /\bweed\b/, /\bshit\b/, /drogue/, /\bjoint\b/, /nicotine/],
    suite: ['Est-ce que dormir fait grandir ?', 'Comment réduire le stress ?'],
  },

  // ----- Les grandes questions sur la taille -----
  {
    id: 'promesse', poids: 16,
    motifs: [/optimis/, /potentiel/, /taille max/, /combien (je|on) (peux|peut) (gagner|optimiser|prendre)/, /gagner (des|quelques|de) (cm|centimetre)/, /combien de (cm|centimetre)/, /combien (je|tu) (vais|va) grandir/, /(vais|va) je grandir de/, /de combien (je|tu) (vais|va)/, /vais je (depasser|atteindre|faire|mesurer)/, /je (veux|voudrais) (faire|etre|atteindre|mesurer) \d/, /\b1 ?m ?(7|8|9)\d?\b/, /\b1[789]\d ?cm/, /depasser (mon|ma) (pere|mere|frere|famille)/, /garanti/, /tu me promets/, /je serai (grand|plus grand)/, /ma taille adulte/, /taille finale/],
    suite: ['Ma taille dépend de mes parents ?', 'Est-ce que ça marche vraiment ?', 'Que faire en premier ?'],
  },
  {
    id: 'comment-grandir', poids: 5,
    motifs: [/comment (je )?(fais|faire|peux|peut|puis|on|vais|devenir|etre).*(grand|grandir)/, /pour grandir/, /grandir (plus )?(vite|rapidement|plus)/, /je veux grandir/, /veux (etre|devenir) plus grand/, /devenir plus grand/, /faire grandir/, /grandir plus/, /comment grandir/, /aider a grandir/, /etre plus grand/, /augmenter (ma )?taille/],
    suite: ['Que faire en premier ?', 'Est-ce que dormir fait grandir ?', 'Que manger pour grandir ?'],
  },
  {
    id: 'potentiel-calcul', poids: 30,
    motifs: [/potentiel.*(base|calcul|vient|comment|pourquoi|repose)/, /(base|calcul|vient|comment|pourquoi|c est quoi|quoi).*potentiel/, /taille max.*(base|calcul|vient|comment)/, /(comment|pourquoi).*(on|tu|vous) (gagne|optimise)/],
    suite: ['Que faire en premier ?', 'Est-ce que dormir fait grandir ?'],
  },
  {
    id: 'ca-marche', poids: 10,
    motifs: [/ca marche/, /\befficace/, /ca sert a quelque chose/, /scientifique/, /\bpreuve/, /arnaque/, /c est vrai/, /fiable/, /serieux/, /ca fonctionne/, /grandimi marche/, /ca vaut le coup/, /utile/],
    suite: ['Quand je vais voir des résultats ?', 'Comment bien me mesurer ?'],
  },
  {
    id: 'resultats-delai', poids: 18,
    motifs: [/quand (je|on) (vais|va|peut) (voir|constater|sentir)/, /combien de temps pour (voir|avoir)/, /premiers? resultats/, /je (ne )?vois (rien|pas)/, /rien (ne )?change/, /pas de changement/, /ca ne change pas/, /depuis \d+ (jours|semaines|mois)/, /ca prend combien de temps pour/, /resultat/, /grandis (pas|plus|rien)/, /pas grandi/, /dans \d+ (mois|semaines|jours)/, /avant (la rentree|l ete|noel|mon anniversaire|les vacances)/],
    suite: ['Comment bien me mesurer ?', 'Est-ce que ça marche vraiment ?'],
  },
  {
    id: 'genetique', poids: 12,
    motifs: [/\bgene/, /genetique/, /parents?/, /\bmon pere/, /\bma mere/, /famille/, /heredit/, /mon frere/, /ma soeur/, /petit comme/, /mes parents sont/, /ca vient de/, /c est genetique/],
    suite: ['Combien de cm je vais grandir ?', 'Quand est-ce que je vais arrêter de grandir ?'],
  },
  {
    id: 'fin-croissance', poids: 12,
    motifs: [/arret(er|e) de grandir/, /fin de (la )?croissance/, /fini de grandir/, /encore grandir/, /jusqu a quel age/, /jusqu a quand/, /jusqu ou/, /trop tard/, /combien de temps encore/, /je (peux|vais) encore grandir/, /\bplaque/, /cartilage/, /soude/, /age osseux/, /\bradio\b/, /\b1[2-7] ans.*grandir/],
    suite: ['La puberté, c’est quoi exactement ?', 'Ma taille dépend de mes parents ?'],
  },
  {
    id: 'apres-croissance', poids: 30,
    motifs: [/apres (18|19|20|21|22|25)/, /\b(18|19|20|21|22|23|24|25|26|27|28|29|30) ans/, /a l age adulte/, /majeur/, /trop vieux/],
    suite: ['Comment améliorer ma posture ?', 'Est-ce que ça marche vraiment ?'],
  },
  {
    id: 'puberte', poids: 11,
    motifs: [/pubert/, /\bpoils?\b/, /\bvoix\b/, /\bmue\b/, /\bregles?\b/, /premieres? regles/, /menstru/, /\btardif/, /en retard/, /pas encore (de )?(poils|regles|pubert)/, /developp/, /poitrine/, /seins/, /testicule/],
    suite: ['Quand est-ce que je vais arrêter de grandir ?', 'C’est quoi le pic de croissance ?'],
  },
  {
    id: 'pic', poids: 11,
    motifs: [/\bpic de croissance/, /poussee/, /grandi d un coup/, /grandir d un coup/, /grandi vite/, /grandir vite/, /grandi beaucoup/, /d un coup/],
    suite: ['Est-ce que dormir fait grandir ?', 'Que manger pour grandir ?'],
  },
  {
    id: 'taille-normale', poids: 10,
    motifs: [/suis je petit/, /je suis petit/, /trop petit/, /petit pour mon age/, /taille normale/, /normal/, /moyenne/, /percentile/, /plus petit que (les|mes|tout)/, /le plus petit/, /la plus petite/, /suis je grand/, /je suis grand/, /taille moyenne/],
    suite: ['Quand est-ce que je vais arrêter de grandir ?', 'Comment bien me mesurer ?'],
  },
  {
    id: 'complexe', poids: 13,
    motifs: [/complexe/, /moque/, /moquerie/, /honte/, /confiance en moi/, /on se moque/, /insulte/, /on me traite/, /rigole de moi/, /on m appelle/, /me sens nul/, /me sens mal/, /je me sens petit/],
    suite: ['Comment améliorer ma posture ?', 'Que faire en premier ?'],
  },
  {
    id: 'prediction', poids: 10,
    motifs: [/prediction/, /predire/, /predit/, /estimation/, /comment (tu|vous|on) calcul/, /comment (est|c est) calcul/, /methode/, /precision/, /formule/, /taille predite/, /taille estimee/, /marge/, /98/],
    suite: ['Combien de cm je vais grandir ?', 'Comment bien me mesurer ?'],
  },
  {
    id: 'mesurer', poids: 12,
    motifs: [/mesurer/, /me mesure/, /\bmesure\b/, /toise/, /comment (je )?(me )?mesure/, /comment prendre ma taille/, /\bmetre\b/, /taille le (soir|matin)/, /rapetisse/, /plus petit le soir/, /taille diminu/],
    suite: ['Quand je vais voir des résultats ?', 'Comment tester ma posture ?'],
  },

  // ----- Sommeil -----
  {
    id: 'sommeil', poids: 8,
    motifs: [/\bdorm/, /sommeil/, /heures? de (sommeil|dodo)/, /combien d heures/, /me coucher/, /\bcoucher\b/, /\bnuit\b/, /\bdodo\b/, /\blit\b/, /me reveill/, /\bsomnolen/, /fatigu/, /\bcrev/, /reveil/],
    suite: ['Je n’arrive pas à m’endormir', 'Et les écrans avant de dormir ?', 'Je peux faire la grasse matinée le week-end ?'],
  },
  {
    id: 'sommeil-hormone', poids: 14,
    motifs: [/hormone de croissance/, /grandit (la|pendant la) nuit/, /on grandit en dormant/, /grandir en dormant/, /dormir fait grandir/, /dormir ca fait grandir/, /dormir (aide|sert)/, /pourquoi dormir/],
    suite: ['Je n’arrive pas à m’endormir', 'Et les écrans avant de dormir ?'],
  },
  {
    id: 'insomnie', poids: 22,
    motifs: [/arrive pas a (m )?dormir/, /arrive pas a m endormir/, /m endors pas/, /insomnie/, /me reveille (la nuit|souvent)/, /cauchemar/, /pense trop/, /trop de pensees/, /endormir/, /impossible de dormir/, /je dors mal/, /dors pas bien/],
    suite: ['Et les écrans avant de dormir ?', 'Comment réduire le stress ?'],
  },
  {
    id: 'ecrans', poids: 12,
    motifs: [/\becrans?\b/, /telephone/, /\btel\b/, /portable/, /tiktok/, /insta/, /snap/, /netflix/, /youtube/, /jeux? video/, /\bps5\b/, /\bps4\b/, /manette/, /gaming/, /reseaux/, /series?\b/, /ordi/],
    suite: ['Je n’arrive pas à m’endormir', 'Est-ce que dormir fait grandir ?'],
  },
  {
    id: 'grasse-matinee', poids: 14,
    motifs: [/grasse matinee/, /week ?end/, /vacances/, /decal/, /le samedi/, /le dimanche/, /dormir (plus )?tard/, /me lever tard/, /rattraper/],
    suite: ['Je n’arrive pas à m’endormir', 'Est-ce que la sieste est bonne ?'],
  },
  {
    id: 'sieste', poids: 14,
    motifs: [/sieste/, /pause apres manger/, /dormir (l|en) apres midi/],
    suite: ['Est-ce que dormir fait grandir ?', 'Je peux faire la grasse matinée le week-end ?'],
  },
  {
    id: 'cafe', poids: 14,
    motifs: [/\bcafe\b/, /cafeine/, /red ?bull/, /monster/, /energy/, /energisant/, /\bthe\b/, /\bcoca\b/, /\bcola\b/, /boisson (energ|gazeuse)/, /soda/],
    suite: ['Je n’arrive pas à m’endormir', 'Je peux manger des trucs sucrés ?'],
  },

  // ----- Alimentation -----
  {
    id: 'manger', poids: 6,
    motifs: [/\bmanger\b/, /alimentation/, /aliment/, /nourriture/, /\brepas\b/, /\bdiner\b/, /\bdejeuner\b/, /que manger/, /quoi manger/, /manger pour grandir/, /nutrition/, /faire grandir/, /manger quoi/, /produits? (qui|pour)/, /menu/],
    suite: ['Comment avoir assez de protéines ?', 'Pas le temps de cuisiner, je mange quoi ?', 'Et le calcium ?'],
  },
  {
    id: 'proteines', poids: 12,
    motifs: [/proteine/, /\bviande\b/, /poulet/, /\boeufs?\b/, /\bpoisson/, /\bthon\b/, /\bsteak/, /dinde/, /jambon/, /muscle/, /legumineuse/, /lentille/, /pois chiche/, /tofu/],
    suite: ['Pas le temps de cuisiner, je mange quoi ?', 'Et le calcium ?', 'Je suis végétarien, je fais comment ?'],
  },
  {
    id: 'calcium', poids: 12,
    motifs: [/calcium/, /\blait\b/, /laitage/, /yaourt/, /fromage/, /produits? laitiers?/, /\bskyr/, /fromage blanc/],
    suite: ['Je ne supporte pas le lait, je fais comment ?', 'La vitamine D, ça sert à quoi ?'],
  },
  {
    id: 'lactose', poids: 16,
    motifs: [/lactose/, /intoleran/, /supporte pas le lait/, /aime pas le lait/, /allergi/, /sans lait/, /sans laitage/, /deteste le lait/, /pas de lait/],
    suite: ['Et le calcium ?', 'Je suis végétarien, je fais comment ?'],
  },
  {
    id: 'vitamine-d', poids: 14,
    motifs: [/vitamine d\b/, /vit d\b/, /soleil/, /dehors/, /lumiere/, /prendre l air/, /hiver/, /bronz/],
    suite: ['Et le calcium ?', 'Quelle routine pour aujourd’hui ?'],
  },
  {
    id: 'petit-dej', poids: 14,
    motifs: [/petit dej/, /petit dejeuner/, /pas faim le matin/, /sauter le petit/, /matin (je )?(mange|n ai) /, /(mange|manger|manges) pas (le )?matin/, /rien (le )?matin/, /pas faim (au )?reveil/, /breakfast/, /sans manger le matin/],
    suite: ['Comment avoir assez de protéines ?', 'Pas le temps de cuisiner, je mange quoi ?'],
  },
  {
    id: 'sauter-repas', poids: 14,
    motifs: [/sauter (un|le|des|mes) repas/, /saute (un|le|des|mes) repas/, /pas faim/, /oublie de manger/, /pas le temps de manger/, /cantine/, /manger a la cantine/],
    suite: ['Pas le temps de cuisiner, je mange quoi ?', 'Que manger pour grandir ?'],
  },
  {
    id: 'sans-cuisiner', poids: 16,
    motifs: [/pas le temps de cuisiner/, /cuisiner/, /flemme de cuisiner/, /cuisine pas/, /rapide a (faire|preparer)/, /idees? (de )?repas/, /idee recette/, /que manger ce soir/, /quoi manger ce soir/, /snack/, /collation/, /gouter/, /grignot/, /sandwich/, /pas de cuisine/, /micro ?onde/, /je sais pas cuisiner/],
    suite: ['Comment avoir assez de protéines ?', 'Je peux manger des trucs sucrés ?'],
  },
  {
    id: 'malbouffe', poids: 14,
    motifs: [/mcdo/, /mac ?do/, /fast ?food/, /burger/, /pizza/, /kebab/, /tacos/, /\bsucre/, /bonbon/, /chips/, /chocolat/, /sucrerie/, /gateau/, /malbouffe/, /junk/, /nutella/, /frites/, /sucr/, /\bglace/],
    suite: ['Que manger pour grandir ?', 'Pas le temps de cuisiner, je mange quoi ?'],
  },
  {
    id: 'eau', poids: 12,
    motifs: [/\beau\b/, /boire/, /hydrat/, /soif/, /litre/, /gourde/],
    suite: ['Je peux boire du café ?', 'Que manger pour grandir ?'],
  },
  {
    id: 'regime-special', poids: 18,
    motifs: [/vegetarien/, /vegan/, /vegetalien/, /sans viande/, /halal/, /casher/, /sans porc/, /\bporc\b/, /sans gluten/, /cœliaque/, /coeliaque/, /je mange pas de viande/, /pas de viande/],
    suite: ['Comment avoir assez de protéines ?', 'Et le calcium ?'],
  },

  // ----- Sport, posture -----
  {
    id: 'muscu', poids: 16,
    motifs: [/muscu/, /musculation/, /salle de sport/, /soulever/, /halter/, /fonte/, /pompes/, /traction/, /developpe/, /squat/, /gain de muscle/, /prendre du muscle/],
    suite: ['Quel sport est le meilleur pour grandir ?', 'J’ai mal aux genoux, que faire ?'],
  },
  {
    id: 'sport', poids: 10,
    motifs: [/\bsport/, /basket/, /natation/, /nager/, /\bfoot\b/, /football/, /course/, /courir/, /\bvelo/, /\btennis/, /volley/, /handball/, /escalade/, /\bboxe/, /\bjudo/, /karate/, /\bdanse/, /\bgym\b/, /athletisme/, /rugby/, /skate/, /trampoline/, /trop de sport/, /surentrain/, /\bbouger/, /activite physique/, /faire du sport/, /quel sport/, /exercice/],
    suite: ['La muscu empêche de grandir ?', 'Comment faire la séance du jour ?'],
  },
  {
    id: 'suspension', poids: 18,
    motifs: [/suspension/, /\bbarre\b/, /me pendre/, /pendre/, /se pendre/, /barre de traction/, /pendu/, /accroch/],
    suite: ['Comment améliorer ma posture ?', 'Est-ce que ça marche vraiment ?'],
  },
  {
    id: 'etirements', poids: 13,
    motifs: [/etirement/, /stretch/, /souplesse/, /yoga/, /mobilite/, /hanches/, /ischio/, /toucher mes pieds/, /toucher les pieds/, /assouplir/, /pilates/],
    suite: ['Comment améliorer ma posture ?', 'Quel sport est le meilleur pour grandir ?'],
  },
  {
    id: 'sauts', poids: 14,
    motifs: [/\bsaut/, /sauter/, /corde a sauter/, /masai/, /\bjump/, /pliometrie/, /impact/],
    suite: ['Quel sport est le meilleur pour grandir ?', 'J’ai mal aux genoux, que faire ?'],
  },
  {
    id: 'posture', poids: 12,
    motifs: [/posture/, /\bdos\b/, /voute/, /voutee/, /epaules/, /redresser/, /tech neck/, /\bcou\b/, /\bassis\b/, /chaise/, /sac a dos/, /se tenir droit/, /tenir droit/, /bureau/, /cyphose/, /scoliose/],
    suite: ['C’est quoi le test du mur ?', 'La suspension, ça marche ?'],
  },
  {
    id: 'test-mur', poids: 16,
    motifs: [/test du mur/, /contre le mur/, /le mur/, /test de posture/, /tester ma posture/, /\bmur\b/],
    suite: ['Comment améliorer ma posture ?', 'La suspension, ça marche ?'],
  },

  // ----- Mythes et questions qu'on n'ose pas poser -----
  {
    id: 'mythe-masturbation', poids: 20,
    motifs: [/masturb/, /branl/, /\bpaluch/, /se touche/, /porno/, /\bsexe\b/, /relation sexuelle/, /\bsperme/],
    suite: ['La puberté, c’est quoi exactement ?', 'Est-ce que dormir fait grandir ?'],
  },
  {
    id: 'mythe-divers', poids: 12,
    motifs: [/talon/, /semelle/, /chaussures? (qui|pour)/, /\bgel\b/, /\bmassage/, /lunes?/, /grandir avec/, /astuce (secrete|pour grandir|miracle)/, /secret pour grandir/, /truc pour grandir/, /methode secrete/, /grandir rapidement/, /en (un|1) mois/, /en (une|1) semaine/, /produit miracle/],
    suite: ['Est-ce que ça marche vraiment ?', 'Que faire en premier ?'],
  },
  {
    id: 'stress', poids: 12,
    motifs: [/stress/, /anxie/, /angoisse/, /examen/, /controle/, /\bbac\b/, /pression/, /nerveux/, /inquiet/, /peur/, /pleure/, /calmer/],
    suite: ['Je n’arrive pas à m’endormir', 'Quel sport est le meilleur pour grandir ?'],
  },

  // ----- Moi, mon plan, l'app -----
  {
    id: 'mon-profil', poids: 17,
    motifs: [/mes points? faibles?/, /point faible/, /que faire en premier/, /par quoi commencer/, /par ou commencer/, /ma priorite/, /mon diagnostic/, /ce que je dois (faire|ameliorer|changer)/, /quoi ameliorer/, /qu est ce qui me freine/, /ce qui me freine/, /mon plan/, /en premier/, /mon profil/, /que dois je faire/, /donne moi un conseil/, /conseil/],
    suite: ['Quelle routine pour aujourd’hui ?', 'Est-ce que dormir fait grandir ?'],
  },
  {
    id: 'aujourdhui', poids: 14,
    motifs: [/(que|quoi|qu est ce que) (je )?(dois )?(fais|faire) aujourd hui/, /aujourd hui (je fais|je dois faire) quoi/, /programme (d )?aujourd hui/, /routine/, /que faire (la|ce jour|maintenant)/, /ma journee/, /programme du jour/, /seance du jour/, /ma seance du jour/, /quoi faire maintenant/, /je fais quoi/],
    suite: ['J’ai raté un jour, c’est grave ?', 'Je n’ai pas le temps'],
  },
  {
    id: 'serie', poids: 15,
    motifs: [/\bserie\b/, /flamme/, /streak/, /rate (un|le|hier|mon)/, /ai rate/, /oublie/, /manque un jour/, /loupe/, /pas fait hier/, /j ai pas fait/, /pas fait (ma )?seance/, /perdu ma/, /reperdu/],
    suite: ['Je n’ai pas le temps', 'Je n’ai pas envie aujourd’hui'],
  },
  {
    id: 'pas-le-temps', poids: 15,
    motifs: [/pas le temps/, /manque de temps/, /trop long/, /trop de choses/, /occupe/, /combien de temps (par jour|ca prend par jour|dure)/, /ca prend combien de temps par jour/, /durée/, /duree/, /quelques minutes/, /trop dur/, /trop difficile/],
    suite: ['J’ai raté un jour, c’est grave ?', 'Quelle routine pour aujourd’hui ?'],
  },
  {
    id: 'motivation', poids: 15,
    motifs: [/pas envie/, /flemme/, /motivation/, /motive/, /paresse/, /procrastin/, /\blasse\b/, /ennui/, /marre/, /abandonn/, /arreter l app/, /decourage/, /perdu espoir/, /a quoi bon/, /ca sert a rien/],
    suite: ['Je n’ai pas le temps', 'J’ai raté un jour, c’est grave ?'],
  },
  {
    id: 'comment-app', poids: 14,
    motifs: [/comment (ca marche|utiliser|fonctionne)/, /comment ca se passe/, /a quoi sert/, /tuto/, /aide moi a (utiliser|comprendre l app)/, /parcours/, /niveau/, /trophee/, /\bjour \d/, /comment faire/, /comment on fait/, /je comprends pas/, /j ai rien compris/],
    suite: ['Quelle routine pour aujourd’hui ?', 'Que faire en premier ?'],
  },
  {
    id: 'compte', poids: 16,
    motifs: [/abonnement/, /annuler/, /resilier/, /resiliation/, /rembours/, /payer/, /paiement/, /prix/, /facture/, /\bcompte\b/, /mot de passe/, /connexion/, /me connecter/, /changer (mon )?(mail|email|adresse)/, /cancel/],
    suite: ['Quelle routine pour aujourd’hui ?'],
  },
  {
    id: 'bug', poids: 14,
    motifs: [/\bbug\b/, /marche pas/, /fonctionne pas/, /plante/, /message d erreur/, /erreur (s affiche|apparait|partout)/, /bloque/, /s affiche pas/, /ne charge pas/, /ca charge pas/, /ecran blanc/, /probleme technique/, /ne s ouvre pas/, /impossible de/],
    suite: [],
  },
  {
    id: 'donnees', poids: 20,
    motifs: [/donnees/, /vie privee/, /confidentiel/, /supprimer mon compte/, /effacer mes/, /rgpd/, /qui voit/, /mes infos/, /anonyme/],
    suite: [],
  },
  {
    id: 'qui-es-tu', poids: 14,
    motifs: [/qui es tu/, /tu es qui/, /tu es (un )?(robot|humain|vrai|ia)/, /t es (un )?(robot|humain|vrai|ia)/, /une ia/, /chat ?gpt/, /vraie personne/, /comment tu t appelles/, /ton nom/, /t es qui/, /qui parle/, /tu es reel/, /quel age as tu/],
    suite: ['Que faire en premier ?', 'Est-ce que ça marche vraiment ?'],
  },
  {
    id: 'plaire', poids: 18,
    motifs: [/preferent/, /plaire/, /copine/, /copain/, /petite amie/, /petit ami/, /\bcrush\b/, /amoureu/, /les (filles|garcons|gars|meufs) (aiment|veulent)/, /seduire/, /sortir avec/, /\bcouple\b/],
    suite: ['Comment améliorer ma posture ?', 'Que faire en premier ?'],
  },
  {
    id: 'tristesse', poids: 40,
    motifs: [/\btriste/, /\bseul\b/, /me sens seul/, /pas d amis/, /pas d ami/, /mal dans ma peau/, /deprime/, /cafard/, /moral/, /\bcrise\b/, /n y arrive plus/, /plus la force/],
    suite: ['Je n’ai pas envie aujourd’hui', 'Je n’arrive pas à m’endormir'],
  },
  {
    id: 'malade', poids: 22,
    motifs: [/malade/, /fievre/, /rhume/, /grippe/, /angine/, /covid/, /gastro/, /toux/, /enrhume/, /vomi/, /envie de vomir/, /vomissement/, /mal a la tete/, /migraine/],
    suite: ['J’ai raté un jour, c’est grave ?', 'Quelle routine pour aujourd’hui ?'],
  },
  {
    id: 'moment-seance', poids: 16,
    motifs: [/matin ou (le )?soir/, /quel moment/, /quand faire/, /quand (est ce que )?je (dois|peux) (faire|m entrainer)/, /a quelle heure/, /meilleur moment/, /apres manger/, /le soir ou le matin/, /heure de la seance/],
    suite: ['Quelle routine pour aujourd’hui ?', 'Je n’ai pas le temps'],
  },
  {
    id: 'fille-garcon', poids: 16,
    motifs: [/pour les filles/, /pour les garcons/, /fille ou garcon/, /aussi pour (les|une) (filles?|fille)/, /marche (aussi )?(pour|chez) (les )?(filles|garcons)/, /je suis une fille/, /je suis un garcon/, /different.*(fille|garcon)/],
    suite: ['Jusqu’à quel âge je peux grandir ?', 'La puberté, c’est quoi exactement ?'],
  },
  {
    id: 'pointure', poids: 20,
    motifs: [/pointure/, /grands? pieds/, /gros pieds/, /pieds? (grandissent|grand)/, /grandes? mains/, /mes pieds/, /mes mains/],
    suite: ['C’est quoi le pic de croissance ?', 'Combien de cm je vais grandir ?'],
  },
  {
    id: 'concurrent', poids: 14,
    motifs: [/taller/, /gotall/, /heightfuel/, /autres? app/, /autre appli/, /concurren/, /mieux que/, /difference avec/],
    suite: ['Est-ce que ça marche vraiment ?', 'Que faire en premier ?'],
  },
  {
    id: 'hors-sujet', poids: 20,
    motifs: [/devoirs?/, /\bmaths?\b/, /traduis/, /ecris moi/, /redaction/, /programm/, /\bcode\b/, /meteo/, /blague/, /capitale/, /\bpresident\b/, /resume (moi )?(ce|le|un)/, /dissertation/, /exercice de/, /histoire geo/, /equation/],
    suite: ['Que faire en premier ?', 'Est-ce que dormir fait grandir ?', 'Que manger pour grandir ?'],
  },
  {
    id: 'salut', poids: 4,
    motifs: [/^(salut|bonjour|coucou|hello|hey|yo|wesh|bonsoir|cc|slt|hi)\b/],
    suite: ['Que faire en premier ?', 'Est-ce que dormir fait grandir ?', 'Que manger pour grandir ?'],
  },
  {
    id: 'merci', poids: 4,
    motifs: [/^(merci|mercii|thanks|thx|ok merci|cool merci|super merci|top merci)\b/, /^(ok|okay|cool|super|top|nickel|genial|parfait|d accord)$/, /\bmerci\b/],
    suite: ['Quelle routine pour aujourd’hui ?', 'Que manger pour grandir ?'],
  },
  {
    id: 'au-revoir', poids: 30,
    motifs: [/^(au revoir|a plus|a demain|bye|ciao|salut a plus|bonne nuit|bonne soiree|a bientot)\b/],
    suite: [],
  },
];

/* Les sujets complets : les mots-clés d'ici, les textes de coach-textes.js,
   plus les sujets ajoutés (coach-sujets-plus.js) et leurs renforts. */
const TOUS_TEXTES = { ...TEXTES, ...TEXTES_PLUS };
for (const [copie, source] of Object.entries(COPIES)) TOUS_TEXTES[copie] = TOUS_TEXTES[source];

const SUJETS = [...SUJETS_BRUTS, ...SUJETS_PLUS].map((sujet) => {
  const renfort = RENFORTS[sujet.id];
  return {
    ...sujet,
    poids: renfort?.poids ?? sujet.poids,
    motifs: renfort?.ajouter ? [...sujet.motifs, ...renfort.ajouter] : sujet.motifs,
    rep: TOUS_TEXTES[sujet.id],
  };
});

/* Les questions toutes prêtes, comme les pastilles de Taller. */
export const QUESTIONS_DEPART = [
  'Est-ce que dormir fait grandir ? 😴',
  'Que faire en premier ? 🎯',
  'Que manger pour grandir ? 🍗',
  'Ma taille dépend de mes parents ? 🧬',
  'Jusqu’à quel âge je peux grandir ? 📏',
  'La muscu empêche de grandir ? 💪',
  'Est-ce que ça marche vraiment ? 🤔',
  'Comment bien me mesurer ? 📐',
];

const SECOURS = [
  'Pas le temps de cuisiner, je mange quoi ?',
  'Comment améliorer ma posture ?',
  'Je n’arrive pas à m’endormir',
  'Quelle routine pour aujourd’hui ?',
];

/* La note d'un sujet pour une question : somme des poids des motifs qui
   s'y trouvent. Un sujet très précis (poids haut) passe devant un sujet
   général (poids bas) quand la question touche les deux. */
function noter(sujet, q) {
  let n = 0;
  for (const motif of sujet.motifs) if (motif.test(q)) n += 1;
  return n > 0 ? n * sujet.poids + Math.min(n, 3) : 0;
}

function meilleurSujet(q) {
  let meilleur = null;
  let note = 0;
  for (const sujet of SUJETS) {
    const n = noter(sujet, q);
    if (n > note) {
      note = n;
      meilleur = sujet;
    }
  }
  return meilleur;
}

/* On cherche d'abord avec la question telle quelle (raccourcis de téléphone
   remplacés). Les fautes d'orthographe ne sont corrigées qu'ENSUITE, si rien
   n'a été trouvé : corriger d'abord changerait parfois le sens d'une phrase
   écrite correctement (« salut » devenait « sauts »). Rien de tout ça ne
   change ce que l'ado voit à l'écran. */
export function trouverSujet(question) {
  const q = raccourcis(normaliser(question));
  if (!q) return null;
  const corrigee = corrigerFautes(q);
  const precis = meilleurSujet(q) || meilleurSujet(corrigee);
  if (precis) return precis;
  // Rien de précis : on regarde de quoi ça parle en gros, pour répondre quand même.
  const id = domaineGeneral(corrigee);
  return id ? SUJETS.find((s) => s.id === id) || null : null;
}

/* Un nombre d'heures écrit dans la question (« je dors 6h », « 7 heures »,
   « 6h30 »), plausible pour une nuit (3 à 13 h). Sinon null : la réponse
   reprend alors le sommeil du profil. */
export function heuresDansLaQuestion(question) {
  const q = String(question || '').toLowerCase();
  // « je me couche à 11h », « je me lève à 7h » : une heure, pas une durée.
  if (!/dor|dodo|sommeil|nuit|pionce/.test(q) || /couch|l[eè]v|r[eé]veil/.test(q)) return null;
  const m = q.match(/(\d{1,2})(?:[.,](\d))?\s*(?:h|heures?|hrs?)(?:\s*(\d{2}))?(?![a-z])/);
  if (!m) return null;
  let h = Number(m[1]);
  if (m[2]) h += Number(m[2]) / 10;
  else if (m[3]) h += Number(m[3]) / 60;
  return h >= 3 && h <= 13 ? Math.round(h * 2) / 2 : null;
}

/* La réponse du coach : { texte, suite, trouve }. `texte` est une liste de
   paragraphes. Quand on ne sait pas, on le dit et on propose des questions,
   plutôt que d'inventer. */
export function repondre(question, profil = {}) {
  const sujet = trouverSujet(question);
  if (!sujet) {
    return {
      trouve: false,
      id: 'inconnu',
      texte: [
        'Je n’ai pas bien compris ta question. Essaie de la dire autrement, ou choisis-en une ci-dessous 👇',
        'Si c’est une vraie question que je devrais connaître, dis-le dans Réglages (⚙︎), « Évalue-nous » : on lit tout et on ajoute les réponses.',
      ],
      suite: SECOURS,
    };
  }
  return {
    trouve: true,
    id: sujet.id,
    texte: sujet.rep({ ...profil, heuresDites: heuresDansLaQuestion(question) }).filter(Boolean),
    suite: sujet.suite,
  };
}

// Pour les tests : la liste des sujets.
export const SUJETS_COACH = SUJETS;
