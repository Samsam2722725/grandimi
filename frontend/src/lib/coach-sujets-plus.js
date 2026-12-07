/* Les sujets ajoutés après les premiers essais de Samuel (06/12/2026 : « tu
   sers à quoi » ne passait pas, « essaie de répondre à un max de questions »).

   Ce module ajoute :
   - SUJETS_PLUS : de nouveaux sujets (mots-clés + suite) ;
   - TEXTES_PLUS : leurs réponses (même ton que coach-textes.js : court, direct) ;
   - RENFORTS : des mots-clés en plus (ou en moins) pour des sujets existants ;
   - domaineGeneral : le filet de sécurité. Quand RIEN ne correspond, on regarde
     de quoi la question parle en gros (sommeil, repas, sport…) et on donne la
     réponse générale du thème, plutôt que « je n'ai pas compris ». */

const MOIS_ASTUCES = [
  'On est 1 à 2 cm plus grand le matin que le soir : la colonne se tasse pendant la journée. Mesure-toi toujours à la même heure.',
  'Ton corps libère l’hormone de croissance surtout dans les premières heures de sommeil profond. Se coucher à heure fixe, ça compte.',
  'Un œuf, c’est environ 6 g de protéines : deux œufs au petit-déj, c’est un très bon départ.',
  'Une posture droite peut te faire paraître 1 à 2 cm plus grand, gratuit et tout de suite.',
  '20 minutes dehors dans la journée, c’est ta dose de vitamine D en bonne saison.',
  'Pendant un pic de croissance, on peut grandir de 8 à 10 cm en un an : c’est normal d’avoir faim et sommeil.',
  'Un yaourt, c’est environ 150 mg de calcium : trois laitages par jour couvrent déjà une bonne partie de ton besoin.',
  'Couper les écrans 45 minutes avant de dormir, c’est un des gestes les plus efficaces pour mieux dormir.',
  'Les sauts et la course rendent les os plus solides : l’impact leur dit de se renforcer.',
  'Un verre d’eau au réveil aide ton corps à repartir : tu as passé la nuit sans boire.',
  'Les filles grandissent en général plus tôt que les garçons. Pas de panique si tes potes sont plus grands ou plus petits que toi.',
  'Pendant la puberté, les pieds et les mains grandissent souvent avant le reste.',
  '5 minutes tous les jours valent mieux qu’une heure une fois par semaine : c’est la régularité qui paye.',
  'Mesure-toi le matin, pieds nus contre un mur : c’est comparable d’un mois à l’autre.',
];

const jourDeLAnnee = () => {
  const d = new Date();
  return Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 86400000);
};

export const SUJETS_PLUS = [
  {
    id: 'role', poids: 20,
    motifs: [/sers? a quoi/, /tu fais quoi/, /tu sert\b/, /que (peux|sais) tu faire/, /tu (peux|sais) (faire|m aider)/, /\bm aider\b/, /ce chat/, /ton role/, /^help$/, /^aide$/, /^aide moi$/, /j ai une question/, /(sais|saurais) pas quoi (demander|dire|poser)/, /quoi (te )?demander/, /tu es la pour/, /c est quoi le coach/],
    suite: ['Que faire en premier ?', 'Que manger pour grandir ?', 'Est-ce que dormir fait grandir ?'],
  },
  {
    id: 'ca-va', poids: 8,
    motifs: [/^ca va\b/, /comment (vas|va|allez) (tu|vous)/, /tu vas bien/, /quoi de neuf/, /ca roule/],
    suite: ['Que faire en premier ?', 'Que manger pour grandir ?'],
  },
  {
    id: 'acquiescement', poids: 6,
    motifs: [/^(oui|non|ouais|ouai|nan|nope|bof|hmm+|euh+|ah|hein|quoi|ok je vois|je vois|d accord|dac|dacc|ok d accord|ah ok|ok ok|bah|ben|et alors|et apres)$/],
    suite: ['Que faire en premier ?', 'Est-ce que dormir fait grandir ?', 'Que manger pour grandir ?'],
  },
  {
    id: 'insulte', poids: 22,
    motifs: [/(tu|t) (es|est|e) (nul|nulle|con|bete|inutile|debile|naze|pourri)/, /tu comprends rien/, /tu sers a rien/, /reponse (nulle|pourrie)/, /\bc est nul\b/, /tu m ennuies/, /ferme la/],
    suite: ['Que faire en premier ?', 'Comment grandir ?'],
  },
  {
    id: 'astuce', poids: 14,
    motifs: [/dis moi (un|une|quelque)/, /donne moi (un|une) (truc|astuce|conseil|fait|info)/, /un (truc|fait) (cool|sympa|interessant|marrant|utile)/, /surprends moi/, /raconte moi/, /(conseil|astuce|truc) du jour/, /le saviez vous/, /fun fact/, /un truc que je (sais|connais) pas/],
    suite: ['Que faire en premier ?', 'Que manger pour grandir ?'],
  },
  {
    id: 'maj-donnees', poids: 18,
    motifs: [/changer (ma|mon|mes) (taille|age|poids|donnees|infos)/, /mettre a jour/, /modifier (ma|mon|mes)/, /corriger (ma|mon|mes)/, /je me suis trompe/, /erreur dans (ma|mon|mes)/, /j ai grandi.*(mettre|app|mise|changer)/, /entrer (ma )?nouvelle taille/],
    suite: ['Comment bien me mesurer ?', 'Comment tu calcules ma taille ?'],
  },
  {
    id: 'notifications', poids: 16,
    motifs: [/notification/, /rappel/, /alerte/, /me prevenir/, /me rappeler/, /mail de rappel/, /sonnerie/],
    suite: ['Quelle routine pour aujourd’hui ?', 'Je n’ai pas le temps'],
  },
  {
    id: 'communaute', poids: 16,
    motifs: [/\bforum\b/, /communaute/, /parler avec d autres/, /autres (ados|membres|utilisateurs|gens)/, /discuter avec/, /\bgroupe\b/, /chat entre/, /rencontrer/],
    suite: ['Que faire en premier ?', 'Comment vous contacter ?'],
  },
  {
    id: 'installer', poids: 16,
    motifs: [/installer/, /telecharger/, /ecran d accueil/, /play store/, /app store/, /\bandroid\b/, /\biphone\b/, /sur (mon )?ordi/, /ordinateur/, /dispo(nible)? sur/],
    suite: ['Quelle routine pour aujourd’hui ?'],
  },
  {
    id: 'contact', poids: 16,
    motifs: [/contacter/, /\bsupport\b/, /ecrire a/, /service client/, /parler a quelqu un/, /equipe/, /\bavis\b/, /noter l app/, /evalue/, /une idee pour/, /idee d amelioration/, /proposer (une|un)/, /suggestion/],
    suite: ['Comment ça marche l’app ?'],
  },
  {
    id: 'plan-mois', poids: 20,
    motifs: [/mon plan change/, /nouveau plan/, /theme du mois/, /mois prochain/, /plan (du|de ce) mois/, /plan mensuel/, /objectif du mois/, /le plan change/, /plan.*chaque mois/],
    suite: ['Quelle routine pour aujourd’hui ?', 'Que faire en premier ?'],
  },
  {
    id: 'refaire-seance', poids: 18,
    motifs: [/refaire (une|la|ma|cette) seance/, /seance deja faite/, /rejouer/, /recommencer (la|ma) seance/, /refaire un jour/],
    suite: ['J’ai raté un jour, c’est grave ?', 'Quelle routine pour aujourd’hui ?'],
  },
  {
    id: 'seance-niveau', poids: 20,
    motifs: [/seance.*(facile|dure|difficile|longue|courte)/, /trop (facile|dur|dure|difficile)\b/, /c est (trop )?(facile|dur|difficile)/, /exercices? (trop|pas assez)/],
    suite: ['Je n’ai pas le temps', 'J’ai mal aux genoux, que faire ?'],
  },
  {
    id: 'courbatures', poids: 18,
    motifs: [/courbature/, /echauffer/, /echauffement/, /crampe/, /raideur/, /muscles? (qui )?(font|tirent|brulent)/],
    suite: ['J’ai mal aux genoux, que faire ?', 'Quelle routine pour aujourd’hui ?'],
  },
  {
    id: 'mythe-retrecir', poids: 18,
    motifs: [/retreci/, /rapetiss/, /perdre (de la )?taille/, /sac (a dos )?lourd/, /porter (lourd|des charges|des trucs lourds)/, /fait (perdre|diminuer) (la |ma )?taille/],
    suite: ['Comment améliorer ma posture ?', 'La muscu empêche de grandir ?'],
  },
  {
    id: 'peau-puberte', poids: 16,
    motifs: [/vergeture/, /bouton/, /acne/, /transpir/, /\bpeau\b/, /cheveux gras/, /mauvaise odeur/, /sent (mauvais|fort)/],
    suite: ['La puberté, c’est quoi exactement ?', 'C’est quoi le pic de croissance ?'],
  },
  {
    id: 'position-sommeil', poids: 16,
    motifs: [/oreiller/, /matelas/, /position (pour|de) dorm/, /dormir sur (le |mon )?(dos|ventre|cote)/, /sur le ventre/, /sur le dos/, /dormir (a plat|sans oreiller)/],
    suite: ['Est-ce que dormir fait grandir ?', 'Je n’arrive pas à m’endormir'],
  },
  {
    id: 'faim', poids: 18,
    motifs: [/tout le temps faim/, /toujours faim/, /faim tout le temps/, /pas d appetit/, /manque d appetit/, /grosse faim/, /mange (beaucoup|trop)/, /manger beaucoup/, /plus d appetit/, /n ai pas faim/],
    suite: ['Pas le temps de cuisiner, je mange quoi ?', 'Que manger pour grandir ?'],
  },
  {
    id: 'fruits-legumes', poids: 20,
    motifs: [/legume/, /\bfruits?\b/, /salade/, /aime pas (les )?(legumes|fruits)/, /vitamine c\b/, /\bfer\b/, /magnesium/, /banane/, /avoine/, /micronutriment/, /\bsoupe\b/],
    suite: ['Que manger pour grandir ?', 'Comment avoir assez de protéines ?'],
  },
  {
    id: 'avant-apres-sport', poids: 20,
    motifs: [/(avant|apres) (le |la |de |un |mon |ma )?(sport|seance|match|entrainement|foot|basket|course)/, /manger (avant|apres) (le )?sport/, /collation (avant|apres)/],
    suite: ['Comment avoir assez de protéines ?', 'Comment s’échauffer ?'],
  },
  {
    id: 'manger-soir', poids: 18,
    motifs: [/manger (avant|juste avant) de dormir/, /manger (tard|le soir|apres 20)/, /grignot(e|er) le soir/, /diner tard/, /faim (le soir|la nuit)/, /me reveille.*faim/],
    suite: ['Je n’arrive pas à m’endormir', 'Que manger pour grandir ?'],
  },
  {
    id: 'premature', poids: 16,
    motifs: [/premature/, /ne avant terme/, /pas (ne|nee) a terme/, /bebe premature/],
    suite: ['Quand voir un médecin ?', 'Que faire en premier ?'],
  },
  {
    id: 'croissance-explique', poids: 18,
    motifs: [/pourquoi on grandit/, /comment (on|ca|les os) (grandi|grandit|grandissent|s allongent)/, /comment fonctionne la croissance/, /c est quoi la croissance/, /comment (se passe|marche) la croissance/, /d ou vient la croissance/, /les os (qui )?grandissent/],
    suite: ['C’est quoi le pic de croissance ?', 'Est-ce que dormir fait grandir ?'],
  },
  {
    id: 'genoux-craquent', poids: 18,
    motifs: [/craque/, /\bcrac\b/, /articulation/, /ca claque/],
    suite: ['J’ai mal aux genoux, que faire ?', 'Quand voir un médecin ?'],
  },
  {
    id: 'lever', poids: 16,
    motifs: [/du mal a me lever/, /me lever le matin/, /reveil difficile/, /dur de me lever/, /difficile de me lever/, /me leve (pas|difficilement)/],
    suite: ['Est-ce que dormir fait grandir ?', 'Je n’arrive pas à m’endormir'],
  },
  {
    id: 'securite', poids: 16,
    motifs: [/dangereux/, /\bdanger\b/, /\brisque/, /sans risque/, /c est sur\b/, /securite/, /\bnocif/],
    suite: ['Quand voir un médecin ?', 'Est-ce que ça marche vraiment ?'],
  },
  {
    id: 'inviter', poids: 14,
    motifs: [/inviter/, /mon (ami|pote|frere|soeur|copain|copine|cousin) veut/, /partager l app/, /parrain/, /faire connaitre/, /en parler a/],
    suite: ['Quelle routine pour aujourd’hui ?'],
  },
  {
    id: 'connait-moi', poids: 16,
    motifs: [/mon prenom/, /tu te souviens/, /tu me connais/, /tu sais qui je suis/, /tu connais mon/, /tu sais (mon|ma|mes)/, /tu as (acces|mes)/],
    suite: ['Que faire en premier ?'],
  },
  {
    id: 'langue', poids: 16,
    motifs: [/en anglais/, /speak english/, /\benglish\b/, /parle anglais/, /espanol/, /in english/, /en espagnol/, /en allemand/],
    suite: ['Que faire en premier ?'],
  },
  {
    id: 'fiabilite', poids: 18,
    motifs: [/tu es sur de/, /d ou viennent? tes/, /\bsources?\b/, /valide scientifiquement/, /tu inventes/, /c est prouve/, /etudes?\b/, /oms\b/],
    suite: ['Est-ce que ça marche vraiment ?', 'Quand voir un médecin ?'],
  },
  {
    id: 'medecin-dit', poids: 40,
    motifs: [/medecin (dit|m a dit|pense|conseille)/, /mon (medecin|docteur|pediatre) (dit|m a dit|pense)/, /docteur (dit|m a dit)/, /pas d accord avec (mon )?(medecin|docteur)/],
    suite: ['Quand voir un médecin ?'],
  },
  {
    id: 'apparence', poids: 14,
    motifs: [/corps parfait/, /\babdos?\b/, /plus beau/, /beau gosse/, /etre beau/, /plus belle/, /\bphysique\b/, /tablette de chocolat/, /\bsec\b.*muscle/, /avoir un beau corps/],
    suite: ['Comment améliorer ma posture ?', 'La muscu empêche de grandir ?'],
  },
];

export const TEXTES_PLUS = {
  role: () => [
    'Je suis le Coach Grandimi : je réponds à tes questions sur ta croissance, ton sommeil, tes repas, ton sport et ta posture, avec ton profil en tête.',
    'Par exemple : « Que faire en premier ? », « Que manger pour grandir ? » ou « Pourquoi je n’arrive pas à dormir ? ». Écris comme tu veux, comme à un pote 😉',
  ],
  'ca-va': () => [
    'Ça va super, merci ! Et toi ?',
    'Dis-moi ce que tu veux savoir sur ta croissance, ou choisis une question ci-dessous 😊',
  ],
  acquiescement: () => [
    'Je t’écoute 👂 Pose-moi ta question, ou choisis-en une ci-dessous.',
  ],
  insulte: () => [
    'Désolé si ma réponse ne t’a pas aidé. Dis-moi ce que tu cherchais avec d’autres mots, ou écris-le dans Réglages (⚙︎), « Évalue-nous » : on lit tout et on améliore le coach.',
  ],
  astuce: () => [`💡 ${MOIS_ASTUCES[jourDeLAnnee() % MOIS_ASTUCES.length]}`, 'Reviens demain, il y en a une nouvelle.'],
  'maj-donnees': () => [
    'Dans Réglages (⚙︎), « Mettre à jour ma taille » : tu entres ta nouvelle taille et ton estimation se recalcule.',
    'Fais-le à chaque fois que tu te mesures, une fois par mois suffit 📏',
  ],
  notifications: () => [
    'Pas de notification dans l’app pour l’instant. Astuce : mets une alarme « Séance Grandimi » à l’heure qui te va, ça marche très bien 👍',
  ],
  communaute: () => [
    'Pas encore de communauté dans l’app. Tu en voudrais une ? Dis-le dans Réglages (⚙︎), « Évalue-nous » : ce que vous demandez décide de ce qu’on construit 🙌',
  ],
  installer: () => [
    'Grandimi marche directement dans ton navigateur : pas besoin de la télécharger, et ça marche aussi sur ordinateur.',
    'Pour l’avoir comme une appli : sur iPhone, bouton Partager puis « Sur l’écran d’accueil » ; sur Android, menu ⋮ puis « Ajouter à l’écran d’accueil ».',
  ],
  contact: () => [
    'Écris-nous à bonjour@grandimi.com : on lit tout et on répond vite.',
    'Pour laisser un avis ou une idée : Réglages (⚙︎), « Évalue-nous ». Ce que vous proposez décide de ce qu’on améliore 🙌',
  ],
  'plan-mois': () => [
    'Ton plan change chaque mois : un nouveau thème (sommeil, posture, protéines, étirements…), en commençant par ce qui te freine le plus.',
    'Ton parcours de 112 jours, lui, avance séance après séance.',
  ],
  'refaire-seance': () => [
    'Oui, tu peux refaire une séance quand tu veux : c’est toujours bon pour ton corps 💪',
    'Pour avancer dans ton parcours, c’est le jour suivant qu’il faut faire.',
  ],
  'seance-niveau': () => [
    'Tu peux adapter : dans Réglages (⚙︎), « Mes préférences », tu règles le temps par jour et ta douleur.',
    'Et ça monte d’un cran chaque semaine, donc ça devient plus costaud tout seul 💪',
  ],
  courbatures: () => [
    'Des courbatures après une séance, c’est normal : ça passe en 1 à 2 jours. Bois de l’eau, bouge doucement, étire-toi.',
    'Avant une séance, 3 à 5 minutes d’échauffement (marche rapide, cercles d’épaules, petits sauts) préparent le corps. Une vraie douleur, ce n’est pas des courbatures : stop.',
  ],
  'mythe-retrecir': () => [
    'Non, le sport ne te fait pas rétrécir.',
    'Un sac très lourd peut tasser un peu le dos le temps de la journée et abîmer ta posture : porte-le sur les deux épaules, et pas trop chargé.',
  ],
  'peau-puberte': () => [
    'Vergetures, boutons, transpiration : ça fait partie de la puberté et ça touche presque tout le monde.',
    'Les vergetures viennent d’une peau qui s’étire vite pendant une poussée de croissance, rien de grave. Pour les boutons ou si ça te gêne, un pharmacien ou un médecin t’aide bien.',
  ],
  'position-sommeil': () => [
    'Dors dans la position où tu es bien : sur le dos ou sur le côté, c’est idéal pour le dos.',
    'Un oreiller pas trop haut garde ta nuque alignée, et un matelas ferme mais pas dur aide. Le plus important : la durée et la qualité de ton sommeil 😴',
  ],
  faim: () => [
    'Très faim ? C’est normal pendant la croissance : ton corps construit. Mange de vrais repas avec des protéines et des féculents, et des collations (yaourt, fruit, œufs durs) plutôt que du sucré.',
    'Peu d’appétit ? Des petits repas plus souvent, avec ce que tu aimes (œufs, yaourt, fromage), et bouge un peu avant de manger. Si ça dure ou si tu perds du poids, parles-en à ton médecin.',
  ],
  'fruits-legumes': () => [
    'Fruits et légumes : vise-en à chaque repas, ils apportent vitamines, minéraux et fibres.',
    'Tu n’aimes pas les légumes ? Essaie-les autrement : en soupe, rôtis au four, dans des pâtes ou une omelette. Les goûts changent, retente de temps en temps.',
    'Vitamine C, fer, magnésium : une alimentation variée suffit (agrumes, viande, légumineuses, noix), pas besoin de complément.',
  ],
  'avant-apres-sport': () => [
    'Avant le sport : un repas léger 1 à 2 h avant (féculents et un peu de protéines), ou une banane ou un yaourt 30 min avant.',
    'Après : une protéine et un féculent (sandwich au poulet, œufs et pain, yaourt et fruits) pour récupérer. Et bois de l’eau pendant 💧',
  ],
  'manger-soir': () => [
    'Un dîner normal 2 h avant de dormir, c’est bien. Évite juste le très gras et le très sucré juste avant de te coucher : ça gêne le sommeil.',
    'Petite faim ? Un yaourt, un verre de lait ou un fruit.',
  ],
  premature: () => [
    'Être né prématuré n’empêche pas de bien grandir : beaucoup rattrapent leur retard dans les premières années.',
    'Si tu t’inquiètes pour ta croissance, ton médecin a ton carnet de santé et peut te répondre précisément.',
  ],
  'croissance-explique': () => [
    'Tu grandis parce que tes os s’allongent au niveau des plaques de croissance : des zones de cartilage au bout des os longs.',
    'Elles fabriquent de l’os nouveau sous l’effet de l’hormone de croissance et des hormones de la puberté, surtout pendant le sommeil profond. À la fin de la puberté, elles se ferment et les os ne s’allongent plus.',
  ],
  'genoux-craquent': () => [
    'Des genoux qui craquent sans douleur, c’est très courant et sans danger.',
    'Si ça fait mal, si c’est gonflé ou si ça bloque, vois un médecin.',
  ],
  lever: () => [
    'Du mal à te lever ? Souvent, c’est un manque de sommeil : couche-toi 30 min plus tôt, garde la même heure de lever, ouvre les volets (la lumière réveille) et bois un verre d’eau.',
    'Si tu dors 9 h et que c’est toujours dur, parles-en à ton médecin.',
  ],
  securite: () => [
    'Les conseils de Grandimi (dormir, bien manger, bouger, te tenir droit) sont ceux que donnent les médecins aux ados, sans complément ni régime.',
    'Les exercices se font doucement : si quelque chose fait mal, tu arrêtes. En cas de doute ou de problème de santé, demande d’abord à ton médecin.',
  ],
  inviter: () => [
    'Tu peux partager Grandimi avec un ami en lui envoyant le lien du site.',
    'Pour partager tes résultats : la flèche ↑ en haut de l’onglet Taille.',
  ],
  'connait-moi': () => [
    'Je connais ton profil : ton âge, ta taille, ton sommeil, tes points faibles… mais pas ton nom ni ton e-mail.',
    'Notre conversation reste sur ton téléphone.',
  ],
  langue: () => ['Pour l’instant, je ne parle que français 🇫🇷'],
  fiabilite: () => [
    'Mes conseils reposent sur les recommandations de santé pour les ados (sommeil, alimentation, activité physique : OMS, pédiatres).',
    'Je ne remplace pas un médecin : pour ta santé en particulier, demande au tien.',
  ],
  'medecin-dit': () => [
    'Écoute ton médecin : il te connaît et il a ton dossier, pas moi.',
    'Dis-lui aussi ce que tu fais avec Grandimi : il pourra t’adapter les conseils.',
  ],
  apparence: () => [
    'Pour un corps dont tu es fier, les bases sont les mêmes : bien dormir, bien manger (protéines), bouger et te tenir droit.',
    'Pour les abdos : gainage, sport et alimentation équilibrée. On ne perd pas le ventre « à un endroit » précis. Et une posture droite avec de la confiance changent déjà beaucoup ta silhouette 😉',
  ],
};

export const COPIES = {};

/* Des mots-clés en plus (ajouter), et parfois un poids plus fort, pour des sujets existants. */
export const RENFORTS = {
  promesse: {
    ajouter: [/(atteindre|depasser|arriver a) (du |un |les )?1 ?m ?[6-9]\d?\b/, /taille (de )?1 ?m ?[6-9]\d/],
  },
  sommeil: { poids: 10, ajouter: [/dormir (plus )?(tot|mieux|plus)/, /me coucher (plus )?tot/, /plus tot/] },
  'resultats-delai': { ajouter: [/si je grandis? pas/, /je ne grandis pas/, /grandis? pas\b/, /grandis? pa\b/, /grandis? plus/] },
  cigarette: { ajouter: [/\bfum(e|er|es|ons)\b/, /\bclope/, /\bvape/, /\bjuul/, /\bpuff\b/, /\bchicha/, /\btabac\b/] },
  puberte: { ajouter: [/corps (qui )?change/, /mon corps change/, /changements? (du|de mon) corps/] },
  ecrans: { ajouter: [/\bvideos?\b/, /youtube/, /netflix/, /\bjeux video/] },
  genetique: { ajouter: [/(pere|mere|parents?|frere|soeur|famille) (fait|font|mesure|mesurent|est|sont)/, /(pere|mere|parents?|frere|soeur) .*(1 ?m ?\d{2}|\d{3} ?cm)/] },
  posture: { ajouter: [/tete en avant/, /cou (en avant|penche)/, /dos (rond|voute|courbe)/, /epaules (en avant|rondes)/] },
  'qui-es-tu': { poids: 28, ajouter: [/tu es (un )?(medecin|docteur|infirmier|prof)/, /t es (un )?(medecin|docteur)/, /es tu (un )?(medecin|docteur)/] },
  compte: { ajouter: [/gratuit/, /combien (ca|il) coute/, /premium/, /payant/, /tarif/, /\bcout\b/, /\bcher\b/, /abonne/] },
  lactose: { ajouter: [/soja/, /avoine/, /lait (vegetal|d amande|de soja)/, /boisson vegetale/] },
  complements: { ajouter: [/melatonine/] },
  'fin-croissance': { ajouter: [/plus grand age/, /age max/, /grandir apres (1[5-9]|20)/, /encore grandir apres/, /grandir apres \d+ ans/] },
  'taille-normale': { ajouter: [/(pote|ami|copain|mec|gars|camarade)s? (fait|font|mesure)/, /\bmoi (je fais )?1 ?m ?\d{2}/, /je (fais|mesure|suis) (1 ?m ?\d{1,2}|\d{3} ?cm)/, /(\d{3} ?cm|1 ?m ?\d{2}) a \d{2} ans/, /(est ce que|c est) (1 ?m ?\d{1,2}|\d{3} ?cm)/, /1 ?m ?\d{2} c est (petit|grand|normal)/,/grandis assez/, /assez grand/, /c est petit/, /c est grand/, /bonne taille/, /taille ideale/] },
  bug: { ajouter: [/\blent\b/, /\blente\b/, /met du temps/, /charge lentement/] },
};

/* Le filet de sécurité : de quoi parle la question, en gros ? Utilisé seulement
   quand aucun sujet précis n'a été trouvé. */
const DOMAINES = [
  [/grand|taille|croiss|centimetre|\bcm\b/, 'comment-grandir'],
  [/dor|dodo|sommeil|nuit|couch|fatigu|reveil/, 'sommeil'],
  [/mang|repas|faim|alimen|nourri|aliment|boire|boisson|cuisin/, 'manger'],
  [/sport|bouger|muscle|exercice|entrain|seance|courir|saut/, 'sport'],
  [/\bdos\b|posture|droit|epaule|nuque|\bcou\b/, 'posture'],
  [/ecran|telephone|portable|jeux?\b/, 'ecrans'],
  [/stress|angoiss|peur|inquiet/, 'stress'],
  [/\bapp\b|appli|compte|abonne|payer|connexion/, 'comment-app'],
];

export function domaineGeneral(q) {
  for (const [motif, id] of DOMAINES) if (motif.test(q)) return id;
  return null;
}
