import { useState } from 'react';

/* Le dessin d'un exercice ou d'une zone, dans son rond ou son carré.

   Les dessins (comme chez Taller) viennent de Samuel : un fichier par
   exercice dans public/exercices/<id>.jpg, et un par zone dans
   public/zones/<id>.jpg. Tant que le fichier n'existe pas, l'emoji reste
   affiché : rien ne casse, les dessins arrivent un par un.

   L'emoji est toujours dessous ; l'image ne le remplace qu'une fois
   VRAIMENT chargée (onLoad). Pas de rond vide pendant le chargement, pas
   d'icône d'image cassée si le fichier n'existe pas. */

const manquants = new Set();
const chargees = new Set();

export function ImageExo({ dossier = 'exercices', id, emoji, className = '', style }) {
  // Les identifiants d'étape portent leur rang (« dos-mur-0 ») : le fichier, lui, s'appelle « dos-mur ».
  const base = id && dossier === 'exercices' ? String(id).replace(/-\d+$/, '') : id;
  const src = base ? `/${dossier}/${base}.jpg` : null;
  const [prete, setPrete] = useState(() => (src ? chargees.has(src) : false));
  const aEssayer = src && !manquants.has(src);
  return (
    <span className={`image-exo ${className}`} style={style} aria-hidden="true">
      {!prete && <span className="image-exo-emoji">{emoji}</span>}
      {aEssayer && (
        <img
          src={src}
          alt=""
          draggable="false"
          className={prete ? 'image-exo-img' : 'image-exo-img image-exo-img--attente'}
          onLoad={() => {
            chargees.add(src);
            setPrete(true);
          }}
          onError={() => manquants.add(src)}
        />
      )}
    </span>
  );
}

export const identifiantZone = (nom) =>
  String(nom || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
