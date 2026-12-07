import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Flag, MessageCircle, Plus, Settings, ThumbsUp, Trash2, X } from 'lucide-react';

import { AIDE_DETRESSE, LIMITES, nettoyerPseudo, verifierPost, verifierTexte } from '../../lib/communaute-filtre';
import { capture } from '../../lib/analytics';
import '../../styles/communaute.css';

/* L'onglet Communauté, copié de la capture 81 de Taller : une liste de posts
   (titre, texte, pseudo · taille · jours dans l'app), 👍 dessous, tri « Plus
   aimés », « Nouveau post », « Mes posts » et un gros bouton +.

   Pour des mineurs : pas de messages privés, pas de photos, pas de liens, pas
   de 👎, un bouton Signaler, et un filtre avant de publier (voir
   communaute-filtre.js). Le serveur refait toutes les vérifications : le
   filtre d'ici ne sert qu'à guider l'ado.

   `source` fournit les données : le serveur (communaute-api.js) ou la fausse
   communauté du développement (communaute-test.js). Même forme des deux côtés. */

const MESSAGE_ERREUR = 'Ça n’a pas marché. Vérifie ta connexion et réessaie.';

function depuis(dateISO) {
  const min = Math.max(1, Math.round((Date.now() - new Date(dateISO).getTime()) / 60000));
  if (min < 60) return `il y a ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `il y a ${h} h`;
  return `il y a ${Math.round(h / 24)} j`;
}

/* Ce que l'ado doit lire quand le serveur refuse : de l'aide, ou une phrase. */
function lireRefus(err) {
  if (err?.details?.detresse) return { detresse: true, message: '' };
  if (err?.status === 422 || err?.status === 429 || err?.status === 403) return { detresse: false, message: err.message };
  return { detresse: false, message: MESSAGE_ERREUR };
}

function Signature({ pseudo, taille, jours }) {
  return (
    <p className="com-signature">
      <span>{pseudo}</span>
      {taille ? <span>{taille} cm</span> : null}
      {jours != null ? <span>{jours} {jours > 1 ? 'jours' : 'jour'}</span> : null}
    </p>
  );
}

export function Communaute({ source, profil = {}, onReglages }) {
  const [posts, setPosts] = useState([]);
  const [charge, setCharge] = useState(false);
  const [erreur, setErreur] = useState('');
  const [tri, setTri] = useState('aimes'); // aimes | recents | miens
  const [ouvert, setOuvert] = useState(null); // id du post ouvert
  const [nouveau, setNouveau] = useState(false);
  // Le pseudo reste sur le téléphone : vide = « Anonyme ».
  const [pseudo, setPseudoBrut] = useState(() => {
    try { return localStorage.getItem('grandimi:pseudo-communaute') || ''; } catch (e) { return ''; }
  });
  const setPseudo = (p) => {
    setPseudoBrut(p);
    try { localStorage.setItem('grandimi:pseudo-communaute', p); } catch (e) { /* navigation privée */ }
  };

  // La taille n'est montrée que si l'ado le choisit (c'est une mesure d'un mineur).
  const [montrerTaille, setMontrerTailleBrut] = useState(() => {
    try { return localStorage.getItem('grandimi:taille-communaute') === '1'; } catch (e) { return false; }
  });
  const setMontrerTaille = (v) => {
    setMontrerTailleBrut(v);
    try { localStorage.setItem('grandimi:taille-communaute', v ? '1' : '0'); } catch (e) { /* navigation privée */ }
  };
  const tailleProfil = Math.round(Number(profil.taille) || 0);
  const moi = { pseudo: nettoyerPseudo(pseudo), taille: montrerTaille ? tailleProfil : 0, jours: profil.jour ?? 1, tailleProfil, montrerTaille, setMontrerTaille };

  const recharger = useCallback(async (triVoulu) => {
    try {
      const { posts: liste } = await source.lister(triVoulu);
      setPosts(liste || []);
      setErreur('');
    } catch (e) {
      setErreur(MESSAGE_ERREUR);
    } finally {
      setCharge(true);
    }
  }, [source]);

  useEffect(() => { recharger(tri); }, [tri, recharger]);

  const aimer = async (id) => {
    try {
      const { aime, aimes } = await source.aimer(id);
      setPosts((l) => l.map((p) => (p.id === id ? { ...p, aime, aimes } : p)));
      if (aime) capture('communaute_like', { etape: 'post' });
    } catch (e) { /* le j'aime n'a pas été pris : l'écran garde l'ancien état */ }
  };

  const signaler = async (id) => {
    try { await source.signaler(id); } catch (e) { /* déjà signalé ou introuvable : même résultat pour l'ado */ }
    setOuvert(null);
    setPosts((l) => l.filter((p) => p.id !== id));
    capture('communaute_signalement', { etape: 'post' });
  };

  const supprimer = async (id) => {
    try { await source.supprimer(id); } catch (e) { /* idem */ }
    setOuvert(null);
    recharger(tri);
  };

  const publier = async ({ titre, texte }) => {
    await source.creer({ titre: titre.trim(), texte: texte.trim(), pseudo: moi.pseudo, taille: moi.taille });
    capture('communaute_post', { etape: 'nouveau' });
    setNouveau(false);
    if (tri === 'recents') recharger('recents'); else setTri('recents');
  };

  return (
    <section className="tab-content com-page">
      <div className="app-ligne-titre">
        <h1 className="app-titre">Communauté</h1>
        <span className="app-haut-boutons">
          <button type="button" className="app-compte" onClick={onReglages} aria-label="Réglages">
            <Settings size={20} aria-hidden="true" />
          </button>
        </span>
      </div>

      <p className="com-regle">Entre ados, on s’entraide. Ça ne remplace pas un médecin.</p>
      <details className="com-regles">
        <summary>Les règles</summary>
        <ul>
          <li>Respect : pas de moqueries sur la taille, le corps ou quoi que ce soit.</li>
          <li>Aucun contact : pas de nom, de numéro, d’adresse, de lien ni de pseudo de réseau.</li>
          <li>Pas de médicaments, compléments ou chirurgie : ça, c’est avec un médecin.</li>
          <li>Un post gênant ? Signale-le (⚑). Signalé par 3 personnes, il disparaît en attendant qu’on le regarde.</li>
          <li>Ça ne va pas ? Parle à un adulte de confiance. Suisse : 147. France : 3114. Urgence : 112.</li>
        </ul>
      </details>

      <div className="com-tris" role="tablist" aria-label="Trier les posts">
        {[['aimes', 'Plus aimés'], ['recents', 'Récents'], ['miens', 'Mes posts']].map(([cle, libelle]) => (
          <button key={cle} type="button" role="tab" aria-selected={tri === cle} className={`com-tri ${tri === cle ? 'actif' : ''}`} onClick={() => setTri(cle)}>
            {libelle}
          </button>
        ))}
      </div>

      {erreur && <p className="com-erreur" role="alert">{erreur}</p>}
      {!erreur && charge && posts.length === 0 && (
        <p className="com-vide">
          {tri === 'miens' ? 'Tu n’as encore rien posté. Pose ta première question avec le bouton +.' : 'Rien ici pour l’instant. Sois le premier à poser une question avec le bouton +.'}
        </p>
      )}
      {!charge && !erreur && <p className="com-vide">Chargement…</p>}

      <div className="com-liste">
        {posts.map((p) => (
          <article key={p.id} className="com-post">
            <button type="button" className="com-post-corps" onClick={() => setOuvert(p.id)}>
              <h2 className="com-post-titre">{p.titre}</h2>
              <p className="com-post-texte">{p.texte}</p>
              <Signature pseudo={p.pseudo} taille={p.taille} jours={p.jours} />
            </button>
            <div className="com-actions">
              <button type="button" className={`com-action ${p.aime ? 'actif' : ''}`} onClick={() => aimer(p.id)} aria-pressed={p.aime} aria-label="J’aime">
                <ThumbsUp size={18} aria-hidden="true" /> {p.aimes}
              </button>
              <button type="button" className="com-action" onClick={() => setOuvert(p.id)} aria-label="Voir les réponses">
                <MessageCircle size={18} aria-hidden="true" /> {p.nb_reponses}
              </button>
              <span className="com-date">{depuis(p.date)}</span>
            </div>
          </article>
        ))}
      </div>

      <button type="button" className="com-plus" onClick={() => setNouveau(true)} aria-label="Nouveau post">
        <Plus size={30} aria-hidden="true" />
      </button>

      {nouveau && <NouveauPost moi={moi} pseudo={pseudo} onPseudo={setPseudo} onFermer={() => setNouveau(false)} onPublier={publier} />}

      {ouvert && (
        <DetailPost
          source={source}
          id={ouvert}
          moi={moi}
          onFermer={() => { setOuvert(null); recharger(tri); }}
          onAimer={aimer}
          onSignaler={signaler}
          onSupprimer={supprimer}
        />
      )}
    </section>
  );
}

/* Un message d'aide à la place du post, quand l'ado dit qu'il va mal. */
function AideDetresse({ onFermer }) {
  return (
    <div className="com-aide" role="alert">
      {AIDE_DETRESSE.map((l) => <p key={l}>{l}</p>)}
      <button type="button" className="com-bouton" onClick={onFermer}>Fermer</button>
    </div>
  );
}

function NouveauPost({ moi, pseudo, onPseudo, onFermer, onPublier }) {
  const [titre, setTitre] = useState('');
  const [texte, setTexte] = useState('');
  const [erreur, setErreur] = useState('');
  const [detresse, setDetresse] = useState(false);
  const [envoi, setEnvoi] = useState(false);

  const envoyer = async (e) => {
    e.preventDefault();
    if (envoi) return;
    const v = verifierPost({ titre, texte });
    if (v.detresse) { setDetresse(true); capture('communaute_detresse', { etape: 'post' }); return; }
    if (!v.ok) { setErreur(v.raison); return; }
    setEnvoi(true);
    try {
      await onPublier({ titre, texte });
    } catch (err) {
      const refus = lireRefus(err);
      if (refus.detresse) setDetresse(true); else setErreur(refus.message);
      setEnvoi(false);
    }
  };

  return (
    <div className="com-voile" role="dialog" aria-modal="true" aria-label="Nouveau post">
      <div className="com-feuille">
        <header className="com-entete">
          <h2>Nouveau post</h2>
          <button type="button" className="com-fermer" onClick={onFermer} aria-label="Fermer"><X size={22} aria-hidden="true" /></button>
        </header>
        {detresse ? <AideDetresse onFermer={onFermer} /> : (
          <form className="com-formulaire" onSubmit={envoyer}>
            <label className="com-champ">
              <span>Titre</span>
              <input value={titre} maxLength={LIMITES.titre} onChange={(e) => { setTitre(e.target.value); setErreur(''); }} placeholder="Ta question en quelques mots" />
            </label>
            <label className="com-champ">
              <span>Ton message</span>
              <textarea value={texte} maxLength={LIMITES.texte} rows={5} onChange={(e) => { setTexte(e.target.value); setErreur(''); }} placeholder="Explique, sans nom ni contact" />
              <small>{texte.length} / {LIMITES.texte}</small>
            </label>
            <label className="com-champ">
              <span>Pseudo</span>
              <input value={pseudo} maxLength={LIMITES.pseudo} onChange={(e) => onPseudo(e.target.value)} placeholder="Anonyme" />
              <small>Les autres verront : {moi.pseudo}{moi.taille ? ` · ${moi.taille} cm` : ''} · {moi.jours} {moi.jours > 1 ? 'jours' : 'jour'}. Jamais ton nom ni ton e-mail.</small>
            </label>
            {moi.tailleProfil > 0 && (
              <label className="com-case">
                <input type="checkbox" checked={moi.montrerTaille} onChange={(e) => moi.setMontrerTaille(e.target.checked)} />
                <span>Montrer ma taille ({moi.tailleProfil} cm)</span>
              </label>
            )}
            {erreur && <p className="com-erreur" role="alert">{erreur}</p>}
            <button type="submit" className="com-bouton" disabled={envoi}>{envoi ? 'Envoi…' : 'Publier'}</button>
          </form>
        )}
      </div>
    </div>
  );
}

function DetailPost({ source, id, moi, onFermer, onAimer, onSignaler, onSupprimer }) {
  const [donnees, setDonnees] = useState(null); // { post, reponses }
  const [introuvable, setIntrouvable] = useState(false);
  const [texte, setTexte] = useState('');
  const [erreur, setErreur] = useState('');
  const [detresse, setDetresse] = useState(false);
  const [confirmer, setConfirmer] = useState(false);
  const [envoi, setEnvoi] = useState(false);

  const charger = useCallback(async () => {
    try {
      setDonnees(await source.lire(id));
    } catch (e) {
      setIntrouvable(true);
    }
  }, [source, id]);

  useEffect(() => { charger(); }, [charger]);

  const envoyer = async (e) => {
    e.preventDefault();
    const t = texte.trim();
    if (t.length < 2 || envoi) return;
    const v = verifierTexte(t);
    if (v.detresse) { setDetresse(true); return; }
    if (!v.ok) { setErreur(v.raison); return; }
    setEnvoi(true);
    try {
      await source.repondre(id, { texte: t, pseudo: moi.pseudo, taille: moi.taille });
      capture('communaute_reponse', { etape: 'reponse' });
      setTexte('');
      await charger();
    } catch (err) {
      const refus = lireRefus(err);
      if (refus.detresse) setDetresse(true); else setErreur(refus.message);
    } finally {
      setEnvoi(false);
    }
  };

  const post = donnees?.post;
  const reponses = donnees?.reponses || [];

  const aimerIci = async () => { await onAimer(id); await charger(); };

  return (
    <div className="com-voile" role="dialog" aria-modal="true" aria-label={post?.titre || 'Post'}>
      <div className="com-feuille">
        <header className="com-entete">
          <button type="button" className="com-fermer" onClick={onFermer} aria-label="Retour"><ArrowLeft size={22} aria-hidden="true" /></button>
          <h2 className="com-entete-titre">Post</h2>
          {post && (post.moi ? (
            <button type="button" className="com-fermer" onClick={() => onSupprimer(id)} aria-label="Supprimer mon post"><Trash2 size={20} aria-hidden="true" /></button>
          ) : (
            <button type="button" className="com-fermer" onClick={() => setConfirmer(true)} aria-label="Signaler ce post"><Flag size={20} aria-hidden="true" /></button>
          ))}
        </header>

        <div className="com-detail">
          {introuvable && <p className="com-vide">Ce post n’existe plus.</p>}
          {!post && !introuvable && <p className="com-vide">Chargement…</p>}
          {post && (
            <>
              <article className="com-post com-post--detail">
                <h2 className="com-post-titre">{post.titre}</h2>
                <p className="com-post-texte">{post.texte}</p>
                <Signature pseudo={post.pseudo} taille={post.taille} jours={post.jours} />
                <div className="com-actions">
                  <button type="button" className={`com-action ${post.aime ? 'actif' : ''}`} onClick={aimerIci} aria-pressed={post.aime}>
                    <ThumbsUp size={18} aria-hidden="true" /> {post.aimes}
                  </button>
                  <span className="com-date">{depuis(post.date)}</span>
                </div>
              </article>

              {confirmer && (
                <div className="com-confirmer" role="alertdialog">
                  <p>Signaler ce post ? On le regarde et il disparaît de ta liste.</p>
                  <div>
                    <button type="button" className="com-bouton" onClick={() => onSignaler(id)}>Signaler</button>
                    <button type="button" className="com-bouton com-bouton--calme" onClick={() => setConfirmer(false)}>Annuler</button>
                  </div>
                </div>
              )}

              <h3 className="com-sous-titre">{reponses.length ? `${reponses.length} ${reponses.length > 1 ? 'réponses' : 'réponse'}` : 'Pas encore de réponse'}</h3>
              {reponses.map((r) => (
                <div key={r.id} className="com-reponse">
                  <p className="com-post-texte">{r.texte}</p>
                  <Signature pseudo={r.pseudo} taille={r.taille} jours={r.jours} />
                </div>
              ))}
            </>
          )}
        </div>

        {post && (detresse ? <AideDetresse onFermer={() => setDetresse(false)} /> : (
          <form className="com-repondre" onSubmit={envoyer}>
            {erreur && <p className="com-erreur" role="alert">{erreur}</p>}
            <div className="com-repondre-ligne">
              <input value={texte} maxLength={LIMITES.reponse} onChange={(e) => { setTexte(e.target.value); setErreur(''); }} placeholder="Écris une réponse…" aria-label="Ta réponse" />
              <button type="submit" className="com-envoyer" disabled={texte.trim().length < 2 || envoi}>Envoyer</button>
            </div>
          </form>
        ))}
      </div>
    </div>
  );
}
