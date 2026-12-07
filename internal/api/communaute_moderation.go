package api

import (
	"net/http"

	"github.com/gin-gonic/gin"
)

/* La page de moderation de la communaute, pour le fondateur seul.

   Meme principe que la page du tunnel (tunnel_rapport.go) : un fichier,
   sans dependance, une adresse a mettre en favori, qui marche aussi depuis
   un telephone. La page elle-meme est publique parce qu elle ne contient
   AUCUNE donnee : un champ pour ADMIN_TOKEN, et c est tout. Les posts
   signales passent par /api/admin/communaute/signales, que
   AdminAuthMiddleware garde, avec la cle dans un en-tete Authorization et
   jamais dans l adresse.

   Ce que la page montre est ecrit par des mineurs : tout est insere avec
   textContent, jamais avec innerHTML, pour qu un texte ne puisse pas
   executer de code dans la page du fondateur. */

func PageModerationCommunaute(c *gin.Context) {
	c.Header("Cache-Control", "no-store")
	c.Data(http.StatusOK, "text/html; charset=utf-8", []byte(pageModerationCommunaute))
}

const pageModerationCommunaute = `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Moderation Grandimi</title>
<style>
  :root { color-scheme: dark; }
  * { box-sizing: border-box; }
  body { margin: 0; padding: 24px 16px 64px; background: #0b0d12; color: #e8eaf0; font: 15px/1.5 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
  .page { max-width: 760px; margin: 0 auto; }
  h1 { font-size: 22px; margin: 0 0 4px; }
  .sous { color: #8b93a7; margin: 0 0 20px; font-size: 14px; }
  form { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 16px; }
  input, button { font: inherit; padding: 10px 12px; border-radius: 10px; border: 1px solid #262b38; background: #141823; color: #e8eaf0; }
  input { flex: 1 1 200px; }
  button { cursor: pointer; font-weight: 600; }
  button.principal { background: #ff6a2b; border-color: #ff6a2b; color: #1a0a00; }
  #etat { color: #8b93a7; min-height: 20px; font-size: 14px; }
  .carte { background: #141823; border: 1px solid #262b38; border-radius: 14px; padding: 14px 16px; margin: 12px 0; }
  .carte.masque { opacity: 0.6; border-style: dashed; }
  .meta { color: #8b93a7; font-size: 13px; margin: 0 0 8px; display: flex; flex-wrap: wrap; gap: 4px 12px; }
  .texte { margin: 0 0 12px; overflow-wrap: anywhere; white-space: pre-wrap; }
  .actions { display: flex; flex-wrap: wrap; gap: 8px; }
  .actions button { padding: 8px 12px; font-size: 14px; }
  .danger { border-color: #7f1d1d; color: #fca5a5; }
  .vide { color: #8b93a7; }
</style>
</head>
<body>
<div class="page">
  <h1>Moderation de la communaute</h1>
  <p class="sous">Les posts et reponses signales, les plus signales d abord. Un contenu signale par 3 personnes differentes est deja masque tout seul : ici tu confirmes ou tu le remets.</p>

  <form id="formulaire">
    <input type="password" id="cle" placeholder="ADMIN_TOKEN" autocomplete="off" spellcheck="false">
    <button type="submit" class="principal">Voir</button>
  </form>

  <p id="etat"></p>
  <div id="sortie"></div>
</div>

<script>
(function () {
  var formulaire = document.getElementById('formulaire');
  var champCle = document.getElementById('cle');
  var etat = document.getElementById('etat');
  var sortie = document.getElementById('sortie');

  try { champCle.value = localStorage.getItem('grandimi:cle-moderation') || ''; } catch (e) {}
  formulaire.addEventListener('submit', function (e) { e.preventDefault(); charger(); });
  if (champCle.value) charger();

  function appeler(chemin, methode, corps) {
    var options = { method: methode, headers: { 'Authorization': 'Bearer ' + champCle.value.trim() } };
    if (corps) { options.headers['Content-Type'] = 'application/json'; options.body = JSON.stringify(corps); }
    return fetch(chemin, options).then(function (r) {
      if (r.status === 401) throw new Error('Cle refusee (ou ADMIN_TOKEN absent du serveur).');
      if (!r.ok) throw new Error('Erreur ' + r.status);
      return r.json();
    });
  }

  function charger() {
    var cle = champCle.value.trim();
    if (!cle) { etat.textContent = 'Entre la cle.'; return; }
    try { localStorage.setItem('grandimi:cle-moderation', cle); } catch (e) {}
    etat.textContent = 'Lecture... (l API peut mettre une minute a se reveiller)';
    appeler('/api/admin/communaute/signales', 'GET').then(function (d) {
      afficher(d.signales || []);
      etat.textContent = (d.signales || []).length + ' contenu(s) signale(s).';
    }).catch(function (err) { etat.textContent = err.message; });
  }

  function bouton(libelle, classe, action) {
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = libelle;
    if (classe) b.className = classe;
    b.addEventListener('click', function () {
      b.disabled = true;
      action().then(charger).catch(function (err) { etat.textContent = err.message; b.disabled = false; });
    });
    return b;
  }

  function afficher(liste) {
    sortie.textContent = '';
    if (!liste.length) {
      var p = document.createElement('p');
      p.className = 'vide';
      p.textContent = 'Rien a moderer.';
      sortie.appendChild(p);
      return;
    }
    liste.forEach(function (s) {
      var carte = document.createElement('div');
      carte.className = 'carte' + (s.masque ? ' masque' : '');

      var meta = document.createElement('p');
      meta.className = 'meta';
      [s.type === 'post' ? 'Post' : 'Reponse', s.pseudo, s.signalements + ' signalement(s)', s.masque ? 'MASQUE' : 'visible', s.auteur_bloque ? 'AUTEUR BLOQUE' : '', new Date(s.date).toLocaleString('fr-CH')]
        .filter(Boolean).forEach(function (t) { var sp = document.createElement('span'); sp.textContent = t; meta.appendChild(sp); });
      carte.appendChild(meta);

      var texte = document.createElement('p');
      texte.className = 'texte';
      texte.textContent = s.texte;
      carte.appendChild(texte);

      var actions = document.createElement('div');
      actions.className = 'actions';
      actions.appendChild(bouton(s.masque ? 'Remettre visible' : 'Masquer', '', function () {
        return appeler('/api/admin/communaute/masquer', 'POST', { type: s.type, id: s.id, masque: !s.masque });
      }));
      if (s.auteur_bloque) {
        actions.appendChild(bouton('Debloquer l auteur', '', function () {
          return appeler('/api/admin/communaute/bloquer', 'POST', { user_id: s.user_id, debloquer: true });
        }));
      } else {
        actions.appendChild(bouton('Bloquer l auteur', 'danger', function () {
          return appeler('/api/admin/communaute/bloquer', 'POST', { user_id: s.user_id, raison: 'moderation' });
        }));
      }
      carte.appendChild(actions);
      sortie.appendChild(carte);
    });
  }
})();
</script>
</body>
</html>
`
