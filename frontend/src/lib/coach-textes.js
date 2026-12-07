/* Les réponses du Coach Grandimi, une par sujet (les mots-clés qui les
   déclenchent sont dans coach.js). Chaque réponse est une fonction du profil
   de l'ado : elle rend une liste de courts paragraphes.

   Le ton (décision de Samuel, 06/12/2026) : un pote qui sait, sûr de lui,
   court. Deux ou trois phrases, pas de leçon, pas de précaution inutile.
   Les limites ne bougent pas :
   - jamais de centimètres promis ;
   - on ne parle JAMAIS de « marge » ni de « fourchette » : l'app donne une
     taille estimée, le coach la répète telle quelle ;
   - jamais de complément, médicament, régime ni piqûre conseillé ;
   - si l'ado va mal : une réponse gentille, un adulte de confiance, le 147
     (Suisse) ou le 3114 (France). */

const nb = (n) => String(Math.round(Number(n) * 10) / 10).replace('.', ',');
const cm = (n) => Math.round(Number(n));
const a = (p, mot) => Array.isArray(p.faibles) && p.faibles.includes(mot);

// Les points faibles du questionnaire, avec le geste qui les corrige.
const CONSEIL_FAIBLE = {
  'ton sommeil': 'dormir plus : 8 h minimum, 9 h c’est le mieux',
  'ton heure de coucher': 'avancer ton coucher, 15 à 30 minutes à la fois',
  'ta posture': 'redresser ta posture (gainage, dos aligné)',
  'tes protéines': 'une source de protéines à chaque repas',
  'ton sport': 'bouger plus, 1 h par jour en tout',
  'ton téléphone au lit': 'couper les écrans 45 minutes avant de dormir',
  'ton calcium': 'trois produits laitiers (ou équivalents) par jour',
};

export const TEXTES = {
  // ----- Quand ça ne va pas : on ne fait pas le coach -----
  detresse: () => [
    'Merci de me le dire, c’est pas facile. Ce que tu ressens compte plus que n’importe quelle taille.',
    'Je suis un coach automatique, je ne peux pas t’aider comme une vraie personne : parles-en aujourd’hui à un adulte de confiance (parent, prof, infirmière).',
    'Tu peux aussi appeler tout de suite, gratuit et confidentiel : le 147 en Suisse (jour et nuit) ou le 3114 en France. Danger immédiat : le 112.',
    'Tu n’es pas seul 💛',
  ],
  'alimentation-inquietante': () => [
    'Merci d’en parler. Pour grandir, ton corps a besoin de manger : se priver peut freiner ta croissance et abîmer ta santé.',
    'Si tu y penses souvent ou si tu te prives, parles-en à un adulte de confiance ou à ton médecin. Pas de honte, et ça se soigne bien.',
    'Tu peux aussi appeler le 147 (Suisse) ou le 3114 (France), c’est gratuit.',
  ],
  tristesse: () => [
    'Merci de me le dire. Quand le moral est bas, c’est normal de ne pas avoir envie de grand-chose, et c’est pas ta faute.',
    'Parle à quelqu’un de confiance, sors un peu dehors, garde un sommeil régulier. Et aujourd’hui, fais juste le minimum de ton plan.',
    'Si ça dure ou si c’est lourd : un adulte, ou le 147 (Suisse) / 3114 (France), gratuit.',
  ],

  // ----- Santé : on renvoie vers un médecin -----
  douleur: () => [
    'Si ça fait mal, stop et repos. Aucune séance ne vaut une douleur.',
    'Des douleurs aux jambes ou aux genoux pendant la croissance, c’est courant. Mais si ça dure plus de 2 semaines, si c’est gonflé, si tu boites ou si c’est d’un seul côté : va voir un médecin.',
  ],
  medecin: () => [
    'Un traitement pour grandir (comme l’hormone de croissance), c’est uniquement sur ordonnance d’un spécialiste, pour une vraie maladie. Je ne peux pas t’en conseiller.',
    'Va voir un médecin si tu grandis à peine depuis un an, si tu n’as aucun signe de puberté vers 14 ans (13 pour une fille), ou si tu es bien plus petit que tous les autres depuis longtemps.',
  ],
  chirurgie: () => [
    'L’allongement des os par opération, c’est une chirurgie lourde et risquée, réservée à des cas médicaux. Je ne la conseille pas.',
    'Nous, on travaille avec ce que ton corps sait faire : sommeil, alimentation, posture, mouvement 💪',
  ],
  complements: () => [
    'Pas de pilule ni de poudre : aucun complément n’a prouvé qu’il fait grandir un ado, et beaucoup de produits « miracle » sont des arnaques.',
    'Le plus efficace est gratuit : bien dormir, des protéines et du calcium, du soleil, bouger. C’est tout ton plan.',
    'Si un médecin trouve un manque (vitamine D l’hiver, par exemple), c’est lui qui te dit quoi prendre.',
  ],
  poids: () => [
    'Pendant que tu grandis, pas de régime : ton corps a besoin d’énergie pour construire os et muscles.',
    'Fais simple : de vrais repas, des protéines, des légumes, pas de repas sauté, et bouge. Si tu te poses la question de ton poids, ton médecin peut te rassurer.',
  ],
  cigarette: () => [
    'Tabac, vape, alcool, cannabis : aucun n’aide ta croissance, et tous bousillent ton sommeil, ton souffle et ton sport.',
    'Pas de morale, c’est ton choix. Mais si tu veux arrêter et que tu n’y arrives pas, parles-en à un adulte ou à ton médecin, sans jugement.',
  ],

  // ----- Les grandes questions sur la taille -----
  /* « Combien je peux optimiser ? » : on reprend les deux chiffres que l'app
     montre déjà (taille estimée, potentiel optimisé) et le « tu fais X % de ce
     qu'il faut » de la carte « Atteins ta taille max ». Aucun chiffre nouveau. */
  promesse: (p) => {
    const lignes = [];
    const ecart = p.predite && p.potentiel ? p.potentiel - p.predite : 0;
    if (ecart >= 1) {
      lignes.push(`Ta taille max, c’est environ ${cm(p.potentiel)} cm.`);
      lignes.push(p.score != null && p.score < 100
        ? `Aujourd’hui, tu fais ${p.score} % de ce qu’il faut pour l’atteindre. Chaque habitude que tu corriges te rapproche de 100 % 🔥`
        : 'Tu fais déjà tout ce qu’il faut : garde ça chaque jour 🔥');
    } else {
      if (p.predite) lignes.push(`L’app estime ta taille adulte à environ ${cm(p.predite)} cm.`);
      lignes.push('Tes gènes donnent la base, et le reste, c’est ce que tu fais : dormir, manger, te tenir droit, bouger. C’est exactement ce qu’on travaille ici.');
    }
    lignes.push('Et ça se voit vite : une posture droite te fait paraître plus grand, tu as plus d’énergie, tu dors mieux 💪');
    lignes.push('Ta taille souhaitée et tes chances de l’atteindre sont sur l’onglet Taille 🎯');
    return lignes;
  },
  /* D'où vient le « potentiel » : internal/estimator/v2_enhanced.go. Le serveur
     refait le même calcul en mettant les trois habitudes du plan à la cible
     (9 h de sommeil, alimentation excellente, 1 h de sport). L'effet des
     habitudes est borné : +1 % au mieux, -2 % au pire. Donc l'écart entre la
     taille estimée et le potentiel est de 0 à environ 3 % de la taille
     (0 à 5 cm), et le plus souvent 1 à 3 cm. Décision de Samuel (06/12) : le coach
     ne met JAMAIS cet écart en avant (« +2 cm » ne motive pas) ; il parle de
     la progression vers la taille max (« tu fais X % de ce qu'il faut ») et de
     ce que l'ado voit déjà (posture, énergie, sommeil). Il ne dit rien de faux
     et ne promet aucun centimètre. */
  'potentiel-calcul': () => [
    'Ton potentiel, c’est la taille que donne le même calcul si tes trois habitudes clés passent à la cible : dormir 9 h, bien manger, bouger 1 h par jour. Rien d’autre ne change.',
    'Plus tes habitudes sont proches de la cible, plus tu es proche de ta taille max. C’est le « tu fais X % de ce qu’il faut » de l’onglet Taille.',
    'Ces trois habitudes, c’est ton sommeil, tes repas et ta Routine : tout ton plan 💪',
  ],
  'comment-grandir': (p) => {
    const f = Array.isArray(p.faibles) ? p.faibles : [];
    return [
      'Tes gènes comptent, mais 4 choses font la différence, tous les jours :',
      '😴 Dormir 8 h minimum, 9 h c’est le mieux\n🍗 Des protéines et du calcium à chaque repas\n🏃 Bouger 1 h par jour (sauts, étirements, sport)\n🧍 Une posture bien droite',
      f.length ? `Ton levier n°1 : ${CONSEIL_FAIBLE[f[0]] || f[0]}.` : 'Tu as déjà de bonnes bases : le secret, c’est de les tenir.',
      'Pas de raccourci : c’est la régularité qui paye, et c’est exactement ton plan 💪',
    ];
  },
  'ca-marche': () => [
    'Oui, c’est ce que font les ados qui grandissent au mieux : bien dormir, bien manger, bouger, se tenir droit.',
    'Tes gènes comptent aussi, mais ce plan t’aide à aller au bout de ce que ton corps peut faire.',
    'Tu sens souvent l’effet avant de le mesurer : plus d’énergie, un meilleur sommeil, un dos plus droit.',
  ],
  'resultats-delai': () => [
    'À ton âge, on grandit d’environ un demi-centimètre par mois : trop petit pour le voir à l’œil, donc au début tu ne verras rien, c’est normal.',
    'Ce qui se remarque d’abord : plus d’énergie, meilleur sommeil, dos plus droit, souvent en 2-3 semaines.',
    'Pour suivre : mesure-toi le matin, une fois toutes les 4 semaines. Si tu n’as pas du tout grandi en un an, va voir ton médecin.',
  ],
  genetique: (p) => [
    'Les gènes (donc la taille de tes parents) jouent un gros rôle : c’est pour ça que l’estimation de l’app part de ta famille.',
    'Mais ils ne décident pas de tout : sommeil, alimentation, posture et sport comptent aussi. C’est ça qu’on travaille 💪',
    p.predite ? `Ton estimation : environ ${cm(p.predite)} cm, sur l’onglet Taille.` : '',
  ],
  'fin-croissance': (p) => {
    let quand;
    if (p.sexe === 'F') quand = 'Chez les filles, la croissance ralentit beaucoup environ 2 ans après les premières règles, et se termine souvent vers 15-16 ans.';
    else if (p.sexe === 'M') quand = 'Chez les garçons, on grandit souvent jusqu’à 17-18 ans, parfois 20. Le gros de la poussée est vers 13-14 ans.';
    else quand = 'Les filles finissent en général vers 15-16 ans, les garçons vers 17-18 ans, parfois 20.';
    let perso = '';
    if (p.age) perso = p.age <= 15 ? `À ${p.age} ans, il te reste du temps : c’est le moment de prendre les bonnes habitudes 🔥` : `À ${p.age} ans, ça dépend de ton rythme.`;
    return [
      quand,
      'Tu grandis tant que tes plaques de croissance (du cartilage au bout des os) sont ouvertes. Seul un médecin peut le vérifier, avec une radio.',
      perso,
    ];
  },
  'apres-croissance': () => [
    'Quand les plaques de croissance sont fermées, les os ne s’allongent plus. Mais tu peux encore gagner en posture : un dos droit, c’est parfois 1 à 2 cm de plus, visibles.',
    'Méfie-toi de toute méthode qui promet de te faire grandir à l’âge adulte.',
  ],
  puberte: (p) => [
    'La puberté commence à des âges très différents : entre 8 et 13 ans chez les filles, entre 9 et 14 ans chez les garçons. Tout ça est normal.',
    p.sexe === 'F'
      ? 'Chez les filles, la poussée de croissance vient avant les premières règles, et il reste ensuite peu de croissance.'
      : 'Chez les garçons, la poussée de croissance arrive plutôt au milieu de la puberté, vers 13-14 ans.',
    'Ceux qui commencent plus tard grandissent souvent plus longtemps. Si rien n’a commencé vers 14 ans (garçon) ou 13 ans (fille), ou si tu t’inquiètes, parles-en à ton médecin.',
  ],
  pic: () => [
    'Le pic de croissance, c’est la période où tu grandis le plus vite : jusqu’à 8-10 cm par an. Vers 13-14 ans pour les garçons, 11-12 ans pour les filles.',
    'Tu as faim, tu es fatigué, parfois mal aux jambes : normal. C’est le moment où dormir et manger comptent le plus 😴',
  ],
  'taille-normale': (p) => [
    p.taille && p.age ? `Tu fais ${cm(p.taille)} cm à ${p.age} ans. L’onglet Taille te montre où tu te situes par rapport aux ados de ton âge.` : 'L’onglet Taille te montre où tu te situes par rapport aux ados de ton âge.',
    'À 14 ans, deux ados en pleine forme peuvent avoir 15 cm d’écart. Certains grandissent tôt, d’autres tard.',
    'Ce qui compte, c’est ta propre courbe : grandir régulièrement chaque année.',
  ],
  complexe: () => [
    'Merci de me le dire. Se moquer de la taille de quelqu’un, c’est nul, et ça ne dit rien de ta valeur.',
    'Si ça arrive souvent, parles-en à un adulte de confiance : tu n’as pas à l’encaisser seul. Si c’est trop lourd, le 147 (Suisse) ou le 3114 (France).',
    'Et pour ce que tu peux changer : une posture droite te fait déjà paraître plus grand, et ça donne de l’assurance 💪',
  ],
  plaire: () => [
    'La taille compte beaucoup moins que tu ne crois. Ce qui plaît, c’est la confiance : se tenir droit, sourire, être à l’aise, drôle, sympa.',
    'Des couples de toutes les tailles, il y en a partout. Et le sommeil, le sport et la posture que tu travailles ici te donnent justement de l’énergie et de l’assurance 😉',
  ],
  prediction: () => [
    'L’estimation de ta taille adulte part de ton âge, ta taille, ton sexe et la taille de tes parents.',
    'Tu vois le détail dans Réglages (⚙︎), « Méthode de prédiction ». Si tu mets à jour ta taille, elle se recalcule.',
  ],
  mesurer: () => [
    'Le matin au réveil, pieds nus, dos et talons contre un mur, menton droit, quelqu’un pose une règle à plat sur ta tête.',
    'On est 1 à 2 cm plus grand le matin que le soir (la colonne se tasse), donc toujours à la même heure. Et une fois toutes les 4 semaines suffit 📏',
  ],

  // ----- Sommeil -----
  sommeil: (p) => [
    `À ton âge : 8 h minimum, ${p.age && p.age > 16 ? '8 à 9 h' : '9 h'} c’est le mieux. C’est pendant le sommeil profond que ton corps libère le plus d’hormone de croissance 😴`,
    // Les heures écrites dans la question passent avant celles du profil :
    // « jdor 6h c grave ? » ne doit pas recevoir « Tu dors environ 8 h » (07/12/2026).
    p.heuresDites
      ? (p.heuresDites < 8
        ? `${nb(p.heuresDites)} h, c’est trop peu pour grandir : c’est ton levier n°1.`
        : `${nb(p.heuresDites)} h, c’est une bonne base !`)
      : p.sommeil ? (p.sommeil < 8 ? `Tu dors environ ${nb(p.sommeil)} h : c’est ton levier n°1.` : `Tu dors environ ${nb(p.sommeil)} h : bonne base !`) : '',
    p.coucher ? `Ton plan : coucher vers ${p.coucher}${p.reveil ? `, lever vers ${p.reveil}` : ''}.` : '',
    'Avance ton coucher de 15 à 30 min à la fois.',
  ],
  'sommeil-hormone': () => [
    'Oui, le sommeil compte énormément : ton corps libère l’hormone de croissance surtout pendant le sommeil profond, au début de la nuit. C’est aussi là que muscles et os se réparent.',
    'C’est pour ça que dormir 8 h minimum (9 h si possible) est le geste n°1 de ton plan 😴',
  ],
  insomnie: () => [
    'Ce qui marche : même heure de coucher et de lever, chambre fraîche (18-20 °C) et dans le noir, plus de caféine après 14 h, téléphone hors du lit.',
    'Si ta tête tourne : note ce qui te préoccupe sur papier, puis respire (inspire 4 s, souffle 6 s, pendant 2 minutes).',
    'Pas sommeil après 20 min ? Lis un peu sous une lumière douce, puis recouche-toi. Si ça dure 3 semaines, parles-en à ton médecin.',
  ],
  ecrans: () => [
    'Les écrans avant de dormir retardent l’endormissement et abîment le sommeil profond, celui où tu grandis. Le mieux : coupe-les 45 min avant de dormir.',
    'Trop dur ? Commence par 15 min. Laisse le téléphone charger hors du lit. Dans la journée, tu peux jouer tranquille 🎮',
  ],
  'grasse-matinee': () => [
    'Le week-end, dors un peu plus, mais garde ton lever à 1 h près de la semaine. Dormir jusqu’à midi décale ton horloge, et dimanche soir tu n’as plus sommeil.',
    'Le top : la même heure de coucher toute la semaine.',
  ],
  sieste: () => [
    'La sieste, oui, courte : 20-30 min, avant 16 h. Plus longue ou plus tard, elle te fait coucher plus tard le soir.',
  ],
  cafe: () => [
    'Le café n’empêche pas de grandir. Mais la caféine reste des heures dans le corps et gâche ton sommeil, donc pas après 14 h.',
    'Boissons énergisantes : déconseillées aux ados. Sodas : plutôt un plaisir qu’une habitude.',
  ],

  // ----- Alimentation -----
  manger: (p) => [
    'Aucun aliment ne fait grandir tout seul, mais ceux-là construisent os et muscles : protéines (œufs, viande, poisson, légumineuses, laitages), calcium, vitamine D, et assez de féculents pour l’énergie.',
    p.proteines ? `Ton objectif : environ ${cm(p.proteines)} g de protéines par jour.` : '',
    'L’onglet Nutrition te donne tes repas du jour avec les recettes. Coche « Je l’ai mangé » 🍽️',
  ],
  proteines: (p) => [
    p.proteines ? `Ton objectif : environ ${cm(p.proteines)} g par jour, soit 20 à 30 g à chaque repas.` : 'Vise des protéines à chaque repas, 20 à 30 g.',
    'Exemples : 2 œufs (12 g), un yaourt grec (10 g), une boîte de thon (25 g), un filet de poulet (25-30 g), 150 g de lentilles cuites (13 g).',
    a(p, 'tes protéines') ? 'C’est ton point à améliorer : mets-en à chaque repas, petit-déj compris.' : 'Pense aussi au petit-déj, c’est là qu’on en manque le plus.',
  ],
  calcium: (p) => [
    `Il t’en faut environ ${p.calcium ? cm(p.calcium) : 1300} mg par jour : le plus simple, 3 produits laitiers.`,
    'Repères : un verre de lait ≈ 240 mg, un yaourt ≈ 150 mg, 30 g d’emmental ≈ 300 mg.',
    a(p, 'ton calcium') ? 'C’est ton point à améliorer : un laitage au petit-déj et un au goûter, et c’est réglé 🥛' : 'Tu ne bois pas de lait ? Demande-moi « sans lait ».',
  ],
  lactose: () => [
    'Du calcium sans lait, c’est possible : laits sans lactose, yaourts et fromages à pâte dure (très peu de lactose), boissons soja ou avoine enrichies en calcium, sardines, amandes, tofu au calcium.',
    'Si une vraie allergie ou intolérance te fait mal, fais-le confirmer par un médecin.',
  ],
  'vitamine-d': () => [
    'La vitamine D aide ton corps à absorber le calcium. Ta peau la fabrique au soleil : 20 min dehors dans la journée, idéalement entre 11 h et 15 h (c’est la ligne « dehors » de ta Routine) ☀️',
    'En hiver, ça ne suffit pas toujours : demande à ton médecin, ne prends rien de ton côté.',
  ],
  'petit-dej': () => [
    'Après 8-10 h sans manger, ton corps a besoin de protéines et de calcium pour construire.',
    'Pas faim le matin ? Commence petit : un yaourt, un fruit, un verre de lait, 2 œufs durs préparés la veille. La faim revient en quelques jours.',
  ],
  'sauter-repas': () => [
    'Sauter des repas prive ton corps de ce qu’il lui faut pour grandir. Garde 3 repas, plus une collation si tu as faim.',
    'À la cantine : prends la protéine et le laitage, même si le reste ne te tente pas. Pas faim ? Au moins un yaourt ou un fruit.',
  ],
  'sans-cuisiner': () => [
    'Pas besoin de cuisiner pour bien manger. Des idées avec des protéines :',
    '• 2 œufs durs + un fruit + du pain\n• yaourt grec ou fromage blanc + fruits + quelques noix\n• sandwich poulet, thon ou jambon + un yaourt\n• pâtes + une boîte de thon + du fromage râpé\n• houmous + pain pita + crudités',
    'Et dans l’onglet Nutrition, tes repas du jour ont des recettes simples 🍳',
  ],
  malbouffe: () => [
    'Rien n’est interdit : un burger, une pizza ou un gâteau de temps en temps, ça ne change rien. Ce qui compte, c’est ce que tu manges la plupart du temps.',
    'Le truc : la plupart de tes repas avec une protéine, un laitage et des fruits ou légumes. Le reste, c’est du plaisir 🍔',
  ],
  eau: () => [
    'Bois quand tu as soif, vise environ 1,5 L par jour (plus avec le sport ou la chaleur). Une gourde avec toi toute la journée, c’est le plus simple 💧',
  ],
  'regime-special': () => [
    'Aucun souci, tu peux très bien grandir comme ça. Il faut juste y penser un peu plus :',
    '• Végétarien : œufs, laitages, légumineuses (lentilles, pois chiches), tofu, noix.\n• Halal ou sans porc : mêmes sources de protéines (poulet, bœuf, poisson halal, œufs, laitages).\n• Vegan : parles-en à ton médecin, certains éléments comme la B12 ne se trouvent pas dans les plantes.',
    'Choisis ce que tu manges dans Réglages (⚙︎) : l’onglet Nutrition adapte tes repas.',
  ],

  // ----- Sport, posture -----
  muscu: () => [
    'Non, la muscu n’empêche pas de grandir. Bien faite, elle est même bonne pour les os et le dos 💪',
    'Les règles : apprends la technique avant d’ajouter du poids, échauffe-toi, et garde des jours de repos. Idéalement avec un coach.',
    'Pompes, squats et gainage au poids du corps, c’est parfait à ton âge.',
  ],
  sport: (p) => [
    'Aucun sport ne te fait grandir tout seul, mais bouger rend les os plus solides et aide ta croissance : 1 h par jour, c’est ce que conseille l’OMS.',
    'Les meilleurs : ceux où on court, saute ou se suspend (basket, volley, foot, natation, escalade). Choisis celui que tu aimes 🏀',
    a(p, 'ton sport') ? 'Bouger plus est ton point à améliorer : ta séance du jour, plus 20 min de marche ou de vélo.' : '',
    'Garde un jour de repos par semaine.',
  ],
  suspension: () => [
    'La suspension à la barre étire les épaules, décompresse la colonne et aide ta posture. C’est bon pour le dos, quelques secondes à la fois.',
    'Commence par 10-20 secondes, plusieurs fois. Si ça tire dans les épaules ou le dos, arrête.',
  ],
  etirements: () => [
    'Les étirements gardent ton corps souple, soulagent le dos et aident ta posture. Doucement, sans rebond, en respirant : 20-30 s par position.',
    'Fais-les quand tu es chaud (après la séance ou une douche chaude). Une tension, oui. Une douleur, non.',
  ],
  sauts: () => [
    'Les sauts rendent les os plus denses et plus solides : ils font partie d’un corps qui grandit bien.',
    'Sur une surface pas trop dure, avec de bonnes chaussures, et pas si tu as mal aux genoux ou aux chevilles. Commence petit : 3 séries de 20 secondes.',
  ],
  posture: (p) => [
    'Une bonne posture peut te faire paraître 1 à 2 cm plus grand : tête alignée, épaules en arrière, dos droit. Et ça soulage le dos.',
    'Les gestes : te lever toutes les heures, écran à hauteur des yeux, sac sur les deux épaules, et les exercices de posture et de gainage de ton plan.',
    a(p, 'ta posture') ? 'C’est ton point à améliorer : le test du mur (accueil Taille) te dit où tu en es.' : 'Teste-la avec le test du mur (accueil Taille).',
    'Mal au dos ou scoliose connue ? Vois un médecin avant les exercices.',
  ],
  'test-mur': () => [
    'Dos au mur : talons, fesses, épaules et arrière de la tête collés. Si tu ne peux pas coller la tête sans lever le menton, ou si ton bas du dos fait un gros creux, ta posture a besoin de travail.',
    'Refais-le chaque jour depuis l’accueil Taille : tu verras les progrès en quelques semaines.',
  ],

  // ----- Mythes et questions qu'on n'ose pas poser -----
  'mythe-masturbation': () => [
    'Non : ça n’a aucun effet sur ta taille. C’est un mythe sans aucune preuve.',
    'Si tu as des questions sur ton corps, ton médecin ou l’infirmière de l’école sont là pour ça, sans te juger.',
  ],
  'mythe-divers': () => [
    'Les astuces secrètes, talonnettes, appareils ou gels pour grandir en un mois, ça n’existe pas : si une pub le promet, c’est faux.',
    'Ce qui marche est simple : dormir, manger protéines et calcium, bouger, te tenir droit. Tous les jours, c’est ton plan 💪',
  ],
  stress: () => [
    'Le stress gâche le sommeil et l’appétit. Un réflexe qui aide vite : inspire 4 s par le nez, souffle 6 s par la bouche, pendant 2 minutes.',
    'Bouger (même une marche), dormir à heures régulières et parler de ce qui te pèse aident aussi. Si ça te submerge, parles-en à un adulte ou à ton médecin.',
  ],
  malade: () => [
    'Malade ? Tu te reposes : pas de séance, pas de culpabilité. Dors et bois beaucoup.',
    'Ton parcours t’attend, ta progression ne disparaît pas. Reprends doucement avec une séance courte. Fièvre plusieurs jours ou grosse fatigue : médecin.',
  ],
  'moment-seance': () => [
    'Le meilleur moment, c’est celui que tu tiendras tous les jours : le matin réveille, le soir détend le dos et aide à dormir.',
    'Évite juste une séance intense dans l’heure avant le coucher ou juste après un gros repas. Les étirements doux le soir, parfait 👌',
  ],
  'fille-garcon': () => [
    'Oui, Grandimi est pour les filles et les garçons : les bonnes habitudes sont les mêmes (sommeil, alimentation, bouger, posture).',
    'La différence : les filles grandissent plus tôt (pic vers 11-12 ans, fin vers 15-16 ans), les garçons plus tard (pic vers 13-14 ans, fin vers 17-18 ans). Ton estimation en tient compte.',
  ],
  pointure: () => [
    'Pendant la puberté, pieds et mains grandissent souvent en premier. Si ta pointure vient de beaucoup augmenter, une poussée de croissance commence peut-être.',
    'La pointure seule ne suffit pas à prédire ta taille adulte.',
  ],
  concurrent: () => [
    'Je ne connais pas bien les autres applis. Ici on travaille sommeil, alimentation, mouvement et posture, sans compléments.',
    'Méfie-toi des applis qui te vendent des pilules ou des poudres.',
  ],
  'hors-sujet': () => [
    'Là je ne peux pas t’aider : je suis le coach de ta croissance. Je réponds sur ta taille, ton sommeil, tes repas, ton sport, ta posture et l’app.',
    'Pose-moi une question dans ces sujets, ou choisis-en une ci-dessous 👇',
  ],

  // ----- Moi, mon plan, l'app -----
  'mon-profil': (p) => {
    const f = Array.isArray(p.faibles) ? p.faibles : [];
    if (f.length === 0) {
      return [
        'Bonne nouvelle : d’après tes réponses, tu as déjà de bonnes bases. Ton job : les tenir chaque jour. Ta séance, ta Routine, et ta série 🔥',
      ];
    }
    const liste = f.slice(0, 3).map((x, i) => `${i + 1}. ${x[0].toUpperCase()}${x.slice(1)} : ${CONSEIL_FAIBLE[x] || 'à améliorer'}`).join('\n');
    return [
      'Ce qui te freine le plus, dans l’ordre :',
      liste,
      `Commence par ${f[0]}, c’est le plus rentable. Un gros changement par semaine suffit.`,
    ];
  },
  aujourdhui: (p) => [
    `${p.jour ? `Jour ${p.jour} de ton parcours. ` : ''}Aujourd’hui :`,
    '1. Ta séance (onglet Grandir)\n2. Ta Routine : dehors 20 min, bouger 1 h, écrans coupés avant de dormir, dormir 8 h ou plus\n3. Tes repas dans Nutrition',
    'Fais ce que tu peux et coche : la régularité fait tout 🔥',
  ],
  serie: () => [
    'Pas grave. Un jour raté ne fait rien perdre : ton parcours, ton niveau et tes jours faits restent. Tu reprends aujourd’hui.',
    'Ta série compte les jours où tu coches au moins une chose. Crevé ? Fais le minimum : 5 min, ça compte 🔥',
  ],
  'pas-le-temps': () => [
    'Ton plan, c’est 5 à 10 min de séance et quelques habitudes dans la journée. Tu peux régler le temps par jour dans Réglages (⚙︎), « Mes préférences ».',
    'Journée chargée ? Une séance courte et les écrans coupés avant de dormir, c’est déjà beaucoup.',
  ],
  motivation: () => [
    'Ça arrive à tout le monde, l’envie baisse au bout de quelques jours. Fais juste la plus petite version : 2 minutes de séance, c’est mieux que rien, et souvent tu en fais plus une fois lancé.',
    'Ta croissance se joue sur des mois : les petits gestes répétés font la différence 💪',
  ],
  'comment-app': () => [
    'Grandimi, c’est 3 choses par jour :',
    '• Grandir : ta séance du jour, sur un parcours de 112 jours (16 niveaux de 7 jours).\n• Routine : les gestes de la journée (dehors, bouger, écrans, sommeil, repas).\n• Taille : ta taille estimée et ta courbe.',
    'Tu coches, ta série monte. Pose-moi une question quand tu veux.',
  ],
  compte: () => [
    'Pour ton abonnement et ton compte, va dans l’onglet Compte (en bas à droite). La déconnexion est dans Réglages (⚙︎).',
    'Un souci de paiement, un remboursement, un problème de connexion ? Écris-nous à bonjour@grandimi.com, on répond vite.',
  ],
  bug: () => [
    'Désolé pour le souci ! Ferme l’app et rouvre-la (ou recharge la page), en vérifiant ta connexion.',
    'Si ça continue, écris-nous à bonjour@grandimi.com en disant ce que tu faisais et sur quel téléphone : on corrige vite.',
  ],
  donnees: () => [
    'Tu peux modifier ou supprimer tes données dans Réglages (⚙︎) : « Mettre à jour ma taille » et « Supprimer mon compte ».',
    'Une question sur tes données ? Écris-nous à bonjour@grandimi.com.',
  ],
  'qui-es-tu': () => [
    'Je suis le Coach Grandimi, un coach automatique : pas une vraie personne, pas un médecin.',
    'Je réponds à tes questions sur la croissance, le sommeil, l’alimentation, le sport et la posture, avec ton profil en tête. Pour le médical, je te renvoie vers un vrai médecin.',
  ],
  salut: (p) => [
    `Salut${p.serie > 1 ? ` ! ${p.serie} jours de suite, bravo 🔥` : ' !'}`,
    'Je suis le Coach Grandimi. Pose-moi une question sur ta croissance, ton sommeil, tes repas ou ta posture, ou choisis-en une ci-dessous.',
  ],
  merci: () => [
    'Avec plaisir ! Reviens quand tu veux.',
    'Et pense à ta séance du jour 💪',
  ],
  'au-revoir': () => ['À plus ! Dors bien 😴'],
};
