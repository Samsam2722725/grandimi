/* Une communauté FAUSSE, pour voir et tester les écrans sans serveur.

   Elle répond comme le vrai serveur (mêmes méthodes, mêmes formes de
   réponse, voir communaute-api.js), avec 4 posts D'EXEMPLE écrits à la main.
   Ce ne sont pas de vrais ados, et il ne faudra jamais les montrer comme
   tels. Rien n'est enregistré : tout disparaît au rechargement.

   Utilisée seulement en développement (voir GrowthPlanPage.jsx). */

const il_y_a = (heures) => new Date(Date.now() - heures * 3600 * 1000).toISOString();

function exemples() {
  return [
    {
      id: 'ex1', titre: 'Je dors 6 h, ça change quoi ?',
      texte: 'Je me couche vers minuit à cause du tel. Vous avez réussi à vous coucher plus tôt ? Des astuces ?',
      pseudo: 'Anonyme', taille: 163, jours: 12, aimes: 14, date: il_y_a(5),
      reponses: [
        { id: 'ex1r1', texte: 'Je pose mon tel dans le couloir. Les 3 premiers soirs c’est dur, après ça va.', pseudo: 'Léo', taille: 171, jours: 40, date: il_y_a(3) },
      ],
    },
    {
      id: 'ex2', titre: 'La suspension, vous la faites combien de temps ?',
      texte: 'J’ai une barre à la maison. Je tiens 20 secondes, c’est normal ou trop peu ?',
      pseudo: 'Sam', taille: 168, jours: 25, aimes: 9, date: il_y_a(26), reponses: [],
    },
    {
      id: 'ex3', titre: 'Mes potes sont tous plus grands',
      texte: 'J’ai 14 ans et je suis le plus petit de ma classe. Ça m’énerve un peu. Ça vous arrive aussi ?',
      pseudo: 'Anonyme', taille: 158, jours: 3, aimes: 31, date: il_y_a(50),
      reponses: [
        { id: 'ex3r1', texte: 'Moi pareil à 13 ans, j’ai pris 7 cm en un an. Chacun son rythme.', pseudo: 'Noa', taille: 170, jours: 90, date: il_y_a(48) },
        { id: 'ex3r2', texte: 'Le coach de l’app m’a dit que le pic de croissance arrive à des âges différents.', pseudo: 'Anonyme', taille: 160, jours: 8, date: il_y_a(40) },
      ],
    },
    {
      id: 'ex4', titre: 'Quoi manger le matin ?',
      texte: 'Je mange rien le matin. Vous prenez quoi pour avoir des protéines sans cuisiner ?',
      pseudo: 'Ilyes', taille: 166, jours: 18, aimes: 6, date: il_y_a(70), reponses: [],
    },
  ];
}

export function creerSourceLocale(moi = { jours: 1 }) {
  let posts = exemples();
  const aimes = new Set();
  let n = 0;
  const nouvelId = (p) => `${p}-${Date.now()}-${n++}`;
  const attendre = (v) => new Promise((ok) => setTimeout(() => ok(v), 120));
  const vue = (p) => ({
    id: p.id, titre: p.titre, texte: p.texte, pseudo: p.pseudo, taille: p.taille, jours: p.jours,
    aimes: p.aimes, nb_reponses: p.reponses.length, date: p.date, moi: Boolean(p.moi), aime: aimes.has(p.id),
  });

  return {
    async lister(tri) {
      let liste = posts.filter((p) => !p.masque);
      if (tri === 'miens') liste = liste.filter((p) => p.moi);
      liste = [...liste].sort(tri === 'aimes' ? (a, b) => b.aimes - a.aimes : (a, b) => new Date(b.date) - new Date(a.date));
      return attendre({ posts: liste.map(vue) });
    },
    async lire(id) {
      const p = posts.find((x) => x.id === id && !x.masque);
      if (!p) throw Object.assign(new Error('introuvable'), { status: 404 });
      return attendre({ post: vue(p), reponses: p.reponses.map((r) => ({ ...r, moi: Boolean(r.moi) })) });
    },
    async creer({ titre, texte, pseudo, taille }) {
      const id = nouvelId('moi');
      posts = [{ id, moi: true, titre, texte, pseudo, taille, jours: moi.jours, aimes: 0, date: new Date().toISOString(), reponses: [] }, ...posts];
      return attendre({ status: 'ok', id });
    },
    async repondre(id, { texte, pseudo, taille }) {
      const p = posts.find((x) => x.id === id);
      if (!p) throw Object.assign(new Error('introuvable'), { status: 404 });
      p.reponses.push({ id: nouvelId('r'), moi: true, texte, pseudo, taille, jours: moi.jours, date: new Date().toISOString() });
      return attendre({ status: 'ok' });
    },
    async aimer(id) {
      const p = posts.find((x) => x.id === id);
      if (!p) throw Object.assign(new Error('introuvable'), { status: 404 });
      if (aimes.has(id)) { aimes.delete(id); p.aimes -= 1; } else { aimes.add(id); p.aimes += 1; }
      return attendre({ aime: aimes.has(id), aimes: p.aimes });
    },
    async signaler(id) {
      const p = posts.find((x) => x.id === id);
      if (p) p.masque = true;
      return attendre({ status: 'ok' });
    },
    async supprimer(id) {
      posts = posts.filter((p) => p.id !== id);
      return attendre({ status: 'ok' });
    },
  };
}
