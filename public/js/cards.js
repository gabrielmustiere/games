/* PIXEL TABLE — pièces partagées par plusieurs jeux (chaînes HTML) : dos de carte et dé.
   Chaque jeu dessine ses propres cartes dans son module. L'habillage vient du thème :
   --card-back / --card-back-edge pour les dos, --die / --die-2 / --die-hi / --pip pour les dés (voir style.css). */

const cls = (list) => list.filter(Boolean).join(' ');

export function cardBack({ small = false, label = '', enter = false } = {}) {
  return `<div class="${cls(['card', 'back', small && 'small', enter && 'enter'])}">${label ? `<span>${label}</span>` : ''}</div>`;
}

// Dé à 6 faces : grille 3x3 de points
const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
export function die(v, { kept = false, rolling = false, tag = 'div', i = 0, disabled = false } = {}) {
  const cells = Array.from({ length: 9 }, (_, k) => `<i class="${v && PIPS[v].includes(k) ? 'on' : ''}"></i>`).join('');
  return `<${tag} class="${cls(['d6', kept && 'kept', rolling && 'rolling', !v && 'blank'])}" data-i="${i}" data-v="${v || 0}" ${tag === 'button' ? `type="button" ${disabled ? 'disabled' : ''}` : ''}
    aria-label="${v ? 'dé ' + v : 'dé'}${kept ? ' (gardé)' : ''}">${cells}</${tag}>`;
}
