/* La communauté, côté serveur : mêmes méthodes que la fausse communauté de
   communaute-test.js, pour que l'écran ne sache pas laquelle il utilise.

   Le serveur refait toutes les vérifications (filtre, plafonds, blocage) : ce
   que l'appli contrôle avant d'envoyer n'est qu'un guide pour l'ado. Une
   erreur 422 porte soit `detresse: true` (afficher l'aide), soit une phrase
   à montrer telle quelle ; 429 = plafond du jour atteint. */

import apiClient from './api';

const base = '/api/v1/communaute';
const envoyer = (chemin, methode, corps) =>
  apiClient.request(chemin, { method: methode, ...(corps ? { body: JSON.stringify(corps) } : {}) });

export const sourceServeur = {
  lister: (tri) => apiClient.request(`${base}/posts?tri=${encodeURIComponent(tri)}`),
  lire: (id) => apiClient.request(`${base}/posts/${encodeURIComponent(id)}`),
  creer: (post) => envoyer(`${base}/posts`, 'POST', post),
  repondre: (id, reponse) => envoyer(`${base}/posts/${encodeURIComponent(id)}/reponses`, 'POST', reponse),
  aimer: (id) => envoyer(`${base}/posts/${encodeURIComponent(id)}/aimer`, 'POST'),
  signaler: (id) => envoyer(`${base}/posts/${encodeURIComponent(id)}/signaler`, 'POST'),
  supprimer: (id) => envoyer(`${base}/posts/${encodeURIComponent(id)}`, 'DELETE'),
};
