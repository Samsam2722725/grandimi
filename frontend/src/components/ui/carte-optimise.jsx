/* La carte « Atteins ta taille max », sous les deux tailles de l'onglet Taille.

   Décidée avec Samuel (29/11/2026), à partir de la barre « Optimize » de
   Taller : une phrase qu'on comprend (« Tu fais 62 % de ce qu'il faut »),
   une barre qui se remplit, et un vrai bouton « Corriger » (la flèche grise
   de Taller n'était pas vue). Dépliée, elle liste SES points faibles, écrits
   comme son problème, chacun avec un bouton vers ce qui le corrige.

   Aucun centimètre promis : le pourcentage est le décompte de ses réponses
   (voir scoreHabitudes dans lib/offres.js). */

// Pour chaque point faible : le problème dit simplement, et où le corriger.
const POINTS = {
  'ton sommeil': { titre: 'Tu ne dors pas assez pour atteindre ta taille max', aller: 'routine', bouton: 'Voir ma routine' },
  'ton heure de coucher': { titre: 'Tu te couches trop tard pour atteindre ta taille max', aller: 'routine', bouton: 'Voir ma routine' },
  'ta posture': { titre: 'Ta posture te fait paraître plus petit', aller: 'exercices', bouton: 'Commencer la séance' },
  'tes protéines': { titre: 'Tes repas manquent de protéines pour atteindre ta taille max', aller: 'nutrition', bouton: 'Voir mes repas' },
  'ton sport': { titre: 'Tu ne bouges pas assez pour atteindre ta taille max', aller: 'exercices', bouton: 'Commencer la séance' },
  'ton téléphone au lit': { titre: 'Ton téléphone au lit t’empêche de bien dormir', aller: 'routine', bouton: 'Voir ma routine' },
  'ton calcium': { titre: 'Tes repas manquent de calcium pour atteindre ta taille max', aller: 'nutrition', bouton: 'Voir mes repas' },
};

export function CarteOptimise({ faibles, score, ouvert, onBasculer, onAller, heuresSommeil, detailParPoint }) {
  const nb = faibles.length;
  return (
    <section className={`optimise ${ouvert ? 'ouvert' : ''}`} aria-label="Atteins ta taille max">
      <div className="optimise-tete">
        <div className="optimise-textes">
          <h2 className="optimise-titre">Atteins ta taille max</h2>
          <p className="optimise-sous">
            {nb === 0 ? 'Tu fais tout ce qu’il faut' : <>Tu fais <strong>{score} %</strong> de ce qu’il faut</>}
          </p>
        </div>
        {nb > 0 && (
          <button type="button" className="optimise-bouton" onClick={onBasculer} aria-expanded={ouvert}>
            {ouvert ? 'Fermer' : 'Corriger ›'}
          </button>
        )}
      </div>
      <span className="optimise-barre" aria-hidden="true"><span style={{ width: `${score}%` }} /></span>

      {ouvert && nb > 0 && (
        <ul className="optimise-liste">
          {faibles.map((f) => {
            const p = POINTS[f];
            if (!p) return null;
            const detail = f === 'ton sommeil' && Number.isFinite(heuresSommeil) && heuresSommeil > 0
              ? `Tu dors ${String(heuresSommeil).replace('.', ',')} h, il t’en faut 9 h.`
              : detailParPoint[f];
            return (
              <li key={f} className="optimise-point">
                <p className="optimise-point-titre">{p.titre}</p>
                {detail && <p className="optimise-point-detail">{detail}</p>}
                <button type="button" className="optimise-point-bouton" onClick={() => onAller(p.aller)}>
                  {p.bouton} →
                </button>
              </li>
            );
          })}
          <li className="optimise-note">Estimation, pas une promesse.</li>
        </ul>
      )}
    </section>
  );
}
