import { useState } from 'react';

import { heuresRepas, numeroDuJour, repasDuJour } from '@/lib/menus';

import { ImageExo } from './image-exo';

/* « Tes repas ! », copié de l'onglet Nutrition de Taller : les repas du
   jour avec protéines, glucides et lipides, une note sur 10, et la recette
   qui apparaît quand on touche la carte. Pas de photo : un emoji dans une
   assiette.

   Ce qui est à lui (lib/menus.js) : les portions suivent son objectif de
   protéines, les heures suivent son réveil et son coucher, son régime
   écarte ce qu'il ne mange pas, et une collation s'ajoute si ses
   protéines ou son calcium sont faibles. */

// La hauteur de chaque petite jauge : sur 40 g, comme les barres de Taller.
const MACROS = [
  { cle: 'p', nom: 'Protéines', couleur: '#f0705a' },
  { cle: 'g', nom: 'Glucides', couleur: '#f5c542' },
  { cle: 'l', nom: 'Lipides', couleur: '#ff8a52' },
];

/* Les repas d'aujourd'hui pour CE profil. L'onglet Nutrition et la ligne
   « Mes repas » de la Routine lisent la même liste : ils ne peuvent donc pas
   se contredire. */
export function repasDuPlan({ plan, prediction, regime = 'tout' }) {
  const h = prediction?.habitudes || {};
  const collation = h.proteines === 'rarement' || h.proteines === 'un-repas' || h.laitages === 'aucun' || h.laitages === '1-2';
  const objectifP = Number(plan?.nutrition?.protein_g) || 80;
  const objectifCa = Number(plan?.nutrition?.calcium_mg) || 1300;
  return repasDuJour({
    jour: numeroDuJour(),
    regime,
    objectifP,
    objectifCa,
    collation,
    heures: heuresRepas(plan?.sleep?.waketime, plan?.sleep?.bedtime),
  }).repas;
}

/* La clé « mangé » d'un repas. Elle suit le MOMENT (petit-déj, déjeuner…) et
   non le plat : si le régime change en cours de journée, le plat change mais
   la case cochée reste cochée. Le jour est déjà porté par la date de la case. */
const MOMENTS = { 'Petit-déjeuner': 'petit-dej', 'Déjeuner': 'dejeuner', 'Collation': 'collation', 'Dîner': 'diner' };
export const cleRepas = (repas) => `repas-${MOMENTS[repas.moment] || repas.id}`;

// Le régime se choisit au premier lancement et dans ⚙︎ (Mes préférences).
export function RepasDuJour({ plan, prediction, regime = 'tout', completedKeys, basculerMange }) {
  const [ouverts, setOuverts] = useState(() => new Set());
  const basculer = (id) => setOuverts((o) => {
    const suivant = new Set(o);
    if (suivant.has(id)) suivant.delete(id);
    else suivant.add(id);
    return suivant;
  });

  const repas = repasDuPlan({ plan, prediction, regime });

  return (
    <div className="repas">
      <p className="repas-intro">
        Suis les repas d’aujourd’hui pour atteindre ton potentiel de taille. Nous mettons à jour quotidiennement <span aria-hidden="true">⏰</span>
      </p>

      {repas.map((r) => {
        const ouvert = ouverts.has(r.id);
        const mange = Boolean(completedKeys?.has(cleRepas(r)));
        return (
          <div key={r.id} className={`repas-bloc ${mange ? 'mange' : ''}`}>
          <button type="button" className={`repas-carte ${ouvert ? 'ouvert' : ''}`} onClick={() => basculer(r.id)} aria-expanded={ouvert}>
            {/* La photo du plat (public/repas/<id>.jpg), comme Taller ; tant qu'elle manque, l'emoji dans l'assiette. */}
            <span className="repas-assiette" aria-hidden="true">
              <ImageExo
                dossier="repas"
                id={r.id}
                className="repas-photo"
                emoji={(
                  <>
                    <span className="repas-emoji">{r.emoji}</span>
                    <span className="repas-garniture">{r.garniture}</span>
                  </>
                )}
              />
            </span>
            {ouvert ? (
              <span className="repas-recette">
                <span className="repas-nom">{r.nom}</span>
                {r.recette.map((ligne) => (
                  <span key={ligne} className="repas-ingredient"><span aria-hidden="true">👉</span> {ligne}</span>
                ))}
              </span>
            ) : (
              <span className="repas-infos">
                <span className="repas-nom">{r.nom}</span>
                <span className="repas-macros">
                  {MACROS.map((m) => (
                    <span key={m.cle} className="repas-macro">
                      <span className="repas-jauge" aria-hidden="true"><span style={{ height: `${Math.min(100, (r[m.cle] / 40) * 100)}%`, background: m.couleur }} /></span>
                      <span className="repas-macro-textes">
                        <span className="repas-macro-valeur">{r[m.cle]} g</span>
                        <span className="repas-macro-nom">{m.nom}</span>
                      </span>
                    </span>
                  ))}
                </span>
                <span className="repas-bas">
                  <span className="repas-score"><span aria-hidden="true">🚀</span> Score : {r.score}/10</span>
                  <span className="repas-heure">{r.heure}</span>
                </span>
              </span>
            )}
          </button>
          {basculerMange && (
            <button
              type="button"
              className="repas-mange"
              onClick={() => basculerMange(cleRepas(r))}
              aria-pressed={mange}
              aria-label={`${r.moment} : ${mange ? 'mangé, annuler' : 'marquer comme mangé'}`}
            >
              {mange ? '✓ Mangé' : 'Je l’ai mangé'}
            </button>
          )}
          </div>
        );
      })}

      {regime === 'halal' && <p className="repas-astuce">Prends une viande halal pour les repas avec de la viande.</p>}
      <p className="repas-astuce"><span aria-hidden="true">💡</span> Touche chaque carte pour voir la recette</p>
    </div>
  );
}
