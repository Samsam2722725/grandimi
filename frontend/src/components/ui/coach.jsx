import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUp, MessageSquare, X } from 'lucide-react';

import { QUESTIONS_DEPART, normaliser, repondre } from '../../lib/coach';
import { capture } from '../../lib/analytics';
import '../../styles/coach.css';

/* Le Coach Grandimi, copié du « Taller Coach » (capture 92) : un bouton rond
   qui brille en bas à droite de la Routine et de Grandir, une feuille qui
   monte du bas, des bulles (les siennes à droite, celles du coach à gauche,
   l'heure dessous), une rangée de questions toutes prêtes qui défile de côté,
   et en bas la ligne pour écrire.

   Chez Taller les réponses sont sous cadenas tant qu'on n'a pas payé. Chez
   nous l'ado a déjà payé : rien n'est verrouillé.

   Les réponses viennent de `repondre` (lib/coach.js). Plus tard, la vraie IA
   se branche par la propriété `demander` : même forme de réponse, et si elle
   échoue on retombe sur la banque de réponses. On n'envoie JAMAIS le texte
   des questions à la mesure d'usage, seulement le sujet trouvé (les
   questions d'un mineur ne sont pas un bien de consommation). */

const CLE_STOCKAGE = 'grandimi-coach-v1';
const MAX_MESSAGES = 40;
const MAX_CARACTERES = 300;

const heure = () => new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

const ACCUEIL = () => ({
  r: 'c',
  h: heure(),
  t: [
    'Salut ! Je suis ton Coach Grandimi 👋',
    'Pose-moi une question sur ta croissance, ton sommeil, tes repas ou ta posture. Je réponds avec ton profil en tête.',
  ],
  suite: [],
});

function lireMessages() {
  try {
    const brut = JSON.parse(window.localStorage.getItem(CLE_STOCKAGE));
    if (Array.isArray(brut) && brut.length) return brut.slice(-MAX_MESSAGES);
  } catch { /* stockage illisible : on repart d'une conversation vide */ }
  return [ACCUEIL()];
}

function ecrireMessages(messages) {
  try {
    window.localStorage.setItem(CLE_STOCKAGE, JSON.stringify(messages.slice(-MAX_MESSAGES)));
  } catch { /* stockage plein ou interdit : la conversation reste en mémoire */ }
}

const attendre = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/* Les pastilles : les suites de la dernière réponse d'abord, puis les
   questions pas encore posées. Une pastille posée disparaît : la rangée
   raconte ce qu'il reste à découvrir. */
function pastilles(messages) {
  const posees = new Set(messages.filter((m) => m.r === 'u').map((m) => normaliser(m.t)));
  const derniere = [...messages].reverse().find((m) => m.r === 'c');
  const vues = new Set();
  return [...(derniere?.suite || []), ...QUESTIONS_DEPART].filter((q) => {
    const n = normaliser(q);
    if (posees.has(n) || vues.has(n)) return false;
    vues.add(n);
    return true;
  }).slice(0, 14);
}

function Orbe({ petite = false }) {
  return (
    <span className={`coach-orbe ${petite ? 'coach-orbe--petite' : ''}`} aria-hidden="true">
      <MessageSquare size={petite ? 20 : 30} strokeWidth={2.6} />
    </span>
  );
}

export function Coach({ profil = {}, visible = true, demander }) {
  const [ouvert, setOuvert] = useState(false);
  const [messages, setMessages] = useState(lireMessages);
  const [saisie, setSaisie] = useState('');
  const [enAttente, setEnAttente] = useState(false);
  const voileRef = useRef(null);
  const filRef = useRef(null);
  const champRef = useRef(null);
  const montee = useRef(true);

  // `montee = true` à l'entrée aussi : React rejoue montage puis démontage en développement.
  useEffect(() => {
    montee.current = true;
    return () => { montee.current = false; };
  }, []);
  useEffect(() => { ecrireMessages(messages); }, [messages]);

  // Toujours sur le dernier message.
  useEffect(() => {
    if (!ouvert) return;
    const fil = filRef.current;
    if (fil) fil.scrollTo({ top: fil.scrollHeight, behavior: 'smooth' });
  }, [messages, enAttente, ouvert]);

  const fermer = useCallback(() => setOuvert(false), []);

  // Ouvert : la page derrière ne défile plus, Échap ferme, Tab reste dans la feuille.
  useEffect(() => {
    if (!ouvert) return undefined;
    const avant = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const auClavier = (e) => {
      if (e.key === 'Escape') { fermer(); return; }
      if (e.key !== 'Tab') return;
      const cibles = voileRef.current?.querySelectorAll('button, input, [tabindex]:not([tabindex="-1"])');
      if (!cibles || !cibles.length) return;
      const premier = cibles[0];
      const dernier = cibles[cibles.length - 1];
      if (e.shiftKey && document.activeElement === premier) { e.preventDefault(); dernier.focus(); }
      else if (!e.shiftKey && document.activeElement === dernier) { e.preventDefault(); premier.focus(); }
    };
    document.addEventListener('keydown', auClavier);

    /* Le clavier de l'iPhone rétrécit la zone visible sans bouger la page :
       on cale la feuille sur la zone réellement visible, sinon la ligne
       pour écrire passe SOUS le clavier. */
    const vv = window.visualViewport;
    const caler = () => {
      const voile = voileRef.current;
      if (!voile || !vv) return;
      voile.style.height = `${vv.height}px`;
      voile.style.top = `${vv.offsetTop}px`;
      voile.style.setProperty('--coach-haut', vv.height < 600 ? '10px' : '84px');
    };
    caler();
    vv?.addEventListener('resize', caler);
    vv?.addEventListener('scroll', caler);

    return () => {
      document.body.style.overflow = avant;
      document.removeEventListener('keydown', auClavier);
      vv?.removeEventListener('resize', caler);
      vv?.removeEventListener('scroll', caler);
    };
  }, [ouvert, fermer]);

  const ouvrir = () => {
    capture('coach_ouvert', { etape: 'bouton' });
    setOuvert(true);
  };

  const envoyer = async (texte) => {
    const question = String(texte || '').trim().slice(0, MAX_CARACTERES);
    if (!question || enAttente) return;
    setSaisie('');
    setEnAttente(true);
    setMessages((m) => [...m, { r: 'u', t: question, h: heure() }]);

    let reponse;
    try {
      const debut = Date.now();
      reponse = await Promise.resolve(demander ? demander(question, profil) : repondre(question, profil));
      // Le coach « écrit » un instant : une réponse instantanée paraît fausse.
      const pause = 550 + Math.min(900, (reponse.texte || []).join(' ').length * 3);
      await attendre(Math.max(0, pause - (Date.now() - debut)));
    } catch {
      reponse = null;
    }
    if (!montee.current) return;

    // La vraie IA a échoué : la banque de réponses prend le relais.
    if (!reponse || !Array.isArray(reponse.texte) || !reponse.texte.length) reponse = repondre(question, profil);

    capture('coach_question', { etape: reponse.id || 'ia' });
    setMessages((m) => [...m, { r: 'c', t: reponse.texte, h: heure(), suite: reponse.suite || [] }]);
    setEnAttente(false);
  };

  const soumettre = (e) => {
    e.preventDefault();
    envoyer(saisie);
    champRef.current?.focus();
  };

  return (
    <>
      {visible && !ouvert && (
        <button type="button" className="coach-bouton" onClick={ouvrir} aria-label="Ouvrir le Coach Grandimi">
          <Orbe />
        </button>
      )}

      {ouvert && (
        <div className="coach-voile" ref={voileRef} onClick={fermer} role="presentation">
          <div className="coach-feuille" role="dialog" aria-modal="true" aria-labelledby="coach-titre" onClick={(e) => e.stopPropagation()}>
            <header className="coach-entete">
              <Orbe petite />
              <h2 id="coach-titre" className="coach-titre">Coach Grandimi</h2>
              <button type="button" className="coach-fermer" onClick={fermer} aria-label="Fermer le coach">
                <X size={22} aria-hidden="true" />
              </button>
            </header>

            <div className="coach-fil" ref={filRef} role="log" aria-live="polite" aria-label="Conversation avec le coach">
              {messages.map((m, i) => (
                <div key={`${i}-${m.h}`} className={`coach-ligne coach-ligne--${m.r}`}>
                  <div className={`coach-bulle coach-bulle--${m.r}`}>
                    {(Array.isArray(m.t) ? m.t : [m.t]).map((para, k) => (
                      <span key={k} className="coach-para">{para}</span>
                    ))}
                  </div>
                  <span className="coach-heure">{m.h}</span>
                </div>
              ))}
              {enAttente && (
                <div className="coach-ligne coach-ligne--c">
                  <div className="coach-bulle coach-bulle--c coach-bulle--ecrit" aria-label="Le coach écrit">
                    <span className="coach-point" /><span className="coach-point" /><span className="coach-point" />
                  </div>
                </div>
              )}
            </div>

            <div className="coach-pastilles" aria-label="Questions toutes prêtes">
              {pastilles(messages).map((q) => (
                <button key={q} type="button" className="coach-pastille" onClick={() => envoyer(q)} disabled={enAttente}>
                  {q}
                </button>
              ))}
            </div>

            <form className="coach-saisie" onSubmit={soumettre}>
              <input
                ref={champRef}
                className="coach-champ"
                type="text"
                value={saisie}
                onChange={(e) => setSaisie(e.target.value)}
                maxLength={MAX_CARACTERES}
                placeholder="Pose ta question…"
                aria-label="Ta question"
                enterKeyHint="send"
                autoComplete="off"
              />
              <button type="submit" className="coach-envoyer" disabled={!saisie.trim() || enAttente} aria-label="Envoyer">
                <ArrowUp size={22} strokeWidth={2.6} aria-hidden="true" />
              </button>
            </form>
            <span className="coach-mention">Ne remplace pas un médecin.</span>
          </div>
        </div>
      )}
    </>
  );
}

export default Coach;
