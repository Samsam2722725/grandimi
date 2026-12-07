import { useState } from 'react';
import Spinner from '../components/Spinner';
import apiClient from '../lib/api';
import { enregistrerPredictionServeur } from '../lib/prediction-serveur';
import { EtapeCode } from '../components/ui/etape-code';
import '../styles/auth-page.css';

// Les réponses du questionnaire gardées sur le serveur. Un échec (réseau,
// table pas encore créée) ne bloque pas la connexion : on reconstruit.
const lireReponsesServeur = () =>
  apiClient
    .getQuestionnaire()
    .then((res) => res?.donnees ?? null)
    .catch(() => null);

function AuthPage({ onAuthComplete }) {
  const [mode, setMode] = useState('login'); // login, signup, forgot
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  // L'adresse a déjà un abonnement : le serveur veut le code reçu par e-mail.
  const [codeRequis, setCodeRequis] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      if (mode === 'login') {
        if (!email || !password) throw new Error('Email et mot de passe requis');

        // Login réel
        const response = await apiClient.login({ email, password });
        localStorage.setItem('user', JSON.stringify(response.user));
        localStorage.setItem('token', response.token);

        // Recharger la prédiction complète (âge, sexe, poids…) : sans elle,
        // le plan d'un abonné qui se reconnecte répondait « âge obligatoire ».
        const [predictions, reponses] = await Promise.all([
          apiClient.getMyPredictions(),
          lireReponsesServeur(),
        ]);
        enregistrerPredictionServeur(predictions, email, reponses);
      } else if (mode === 'signup') {
        if (!email || !password) throw new Error('Email et mot de passe requis');

        // Signup réel
        await finirInscription(await apiClient.signup({ email, password }));
        return;
      }

      setLoading(false);
      onAuthComplete();
    } catch (err) {
      if (mode === 'signup' && err.status === 403 && err.details?.code_requis) {
        // Adresse qui a déjà un abonnement (souvent : un parent a payé) : code par e-mail (07/12/2026).
        setCodeRequis(true);
      } else {
        setError(err.message || 'Erreur lors de l\'authentification');
      }
      setLoading(false);
    }
  };

  async function finirInscription(response) {
    localStorage.setItem('user', JSON.stringify(response.user));
    localStorage.setItem('token', response.token);

    // Enfant dont le parent a payé depuis un autre téléphone : sans ce
    // rechargement, il atterrissait sur l'accueil au lieu de son plan.
    try {
      const [predictions, reponses] = await Promise.all([
        apiClient.getMyPredictions(),
        lireReponsesServeur(),
      ]);
      enregistrerPredictionServeur(predictions, email, reponses);
    } catch {
      // Pas de prédiction lisible : l'accueil proposera le questionnaire.
    }
    setLoading(false);
    onAuthComplete();
  }

  if (codeRequis) {
    return (
      <div className="auth-page auth-night">
        <div className="auth-container">
          <h1>Vérifie ton e-mail</h1>
          <EtapeCode
            email={email}
            boutonClass="btn-primary"
            texteClass="subtitle"
            onAnnuler={() => setCodeRequis(false)}
            onValider={async (code) => finirInscription(await apiClient.signup({ email, password, code }))}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="auth-page auth-night">
      <div className="auth-container">
        <div className="auth-logo">
          <svg width="40" height="40" viewBox="0 0 32 32" fill="none">
            <circle cx="16" cy="16" r="14" stroke="currentColor" strokeWidth="2" />
            <path d="M16 8V24M8 16H24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <span>Grandimi</span>
        </div>

        <div className="auth-card">
          {mode === 'login' && (
            <>
              <h1>Se connecter</h1>
              <p className="subtitle">Accède à tes résultats et ton plan</p>

              <form onSubmit={handleSubmit} className="auth-form">
                {error && (
                  <div className="alert alert-error">
                    <span className="alert-icon">✕</span>
                    <div>{error}</div>
                  </div>
                )}

                <div className="form-group">
                  <label htmlFor="email">Email</label>
                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="toi@example.com"
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="password">Mot de passe</label>
                  <input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                  />
                </div>

                <button type="submit" className="btn-primary btn-full" disabled={loading}>
                  {loading ? <><Spinner />Connexion...</> : 'Se connecter'}
                </button>
              </form>

              <div className="auth-footer">
                <p>Première connexion, ou un parent a payé pour toi ? <button className="btn-tertiary" onClick={() => setMode('signup')}>Choisir mon mot de passe</button></p>
                <button className="btn-tertiary" onClick={() => setMode('forgot')}>Mot de passe oublié ?</button>
              </div>
            </>
          )}

          {mode === 'signup' && (
            <>
              <h1>Créer un compte</h1>
              <p className="subtitle">Utilise la même adresse qu’à ton estimation : ton résultat et ton abonnement y sont déjà attachés.</p>

              <form onSubmit={handleSubmit} className="auth-form">
                {error && (
                  <div className="alert alert-error">
                    <span className="alert-icon">✕</span>
                    <div>{error}</div>
                  </div>
                )}

                <div className="form-group">
                  <label htmlFor="email-signup">Email</label>
                  <input
                    id="email-signup"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="toi@example.com"
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="password-signup">Mot de passe</label>
                  <input
                    id="password-signup"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min 8 caractères"
                    required
                  />
                </div>

                <button type="submit" className="btn-primary btn-full" disabled={loading}>
                  {loading ? <><Spinner />Création du compte...</> : 'Créer mon compte'}
                </button>
              </form>

              <div className="auth-footer">
                <p>Déjà un compte ? <button className="btn-tertiary" onClick={() => setMode('login')}>Se connecter</button></p>
              </div>
            </>
          )}

          {mode === 'forgot' && (
            <>
              <h1>Mot de passe oublié</h1>
              {/* Il n'existe pas encore d'envoi automatique de lien : l'ancien
                  formulaire affichait « Lien envoyé ! » sans rien envoyer. */}
              <p className="subtitle">
                Écris-nous depuis l’adresse de ton compte, on rétablit ton accès rapidement.
              </p>
              <a
                className="btn-primary btn-full"
                href="mailto:bonjour@grandimi.com?subject=Mot%20de%20passe%20oubli%C3%A9%20Grandimi"
                style={{ display: 'block', textAlign: 'center', textDecoration: 'none' }}
              >
                Écrire à bonjour@grandimi.com
              </a>

              <div className="auth-footer">
                <button className="btn-tertiary" onClick={() => setMode('login')}>← Retour à la connexion</button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default AuthPage;
