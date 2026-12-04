/* PIXEL TABLE — rendu des cartes et des dés (chaînes HTML) */
import { spriteUrl } from './core.js';

// Jeu « 4 couleurs » : plus lisible en petit
export const SUIT_COLORS = { S: '#1a1c2c', H: '#b13e53', D: '#3b5dc9', C: '#257179' };
export const SUIT_NAMES = { S: 'PIQUE', H: 'CŒUR', D: 'CARREAU', C: 'TRÈFLE' };
const SUIT_ROWS = {
  S: ['...k...', '..kkk..', '.kkkkk.', 'kkkkkkk', 'kkkkkkk', '.kk.kk.', '...k...', '..kkk..'],
  H: ['.kk.kk.', 'kkkkkkk', 'kkkkkkk', 'kkkkkkk', '.kkkkk.', '..kkk..', '...k...', '.......'],
  D: ['...k...', '..kkk..', '.kkkkk.', 'kkkkkkk', '.kkkkk.', '..kkk..', '...k...', '.......'],
  C: ['..kkk..', '..kkk..', 'kk.k.kk', 'kkkkkkk', 'kk.k.kk', '...k...', '..kkk..', '.......'],
};
export const SUIT_URL = Object.fromEntries(Object.entries(SUIT_ROWS).map(([s, rows]) => [s, spriteUrl(rows, { k: SUIT_COLORS[s] })]));

const RANK_LABEL = { J: 'V', Q: 'D', K: 'R' };
export const rankOf = (c) => c.slice(0, -2);
export const suitOf = (c) => c.slice(-2, -1);
export const rankLabel = (r) => RANK_LABEL[r] || r;

const cls = (list) => list.filter(Boolean).join(' ');

// Carte à jouer classique : id "10H0"
export function playingCard(id, { playable = false, dim = false, enter = false, small = false, tag = 'div', title = '' } = {}) {
  const r = rankOf(id);
  const s = suitOf(id);
  const special = { 8: 'JOKER', 2: '+2', J: 'PASSE', A: 'SENS' }[r];
  return `<${tag} class="${cls(['card', 'pc', 'suit-' + s, playable && 'playable', dim && 'dim', enter && 'enter', small && 'small', special && 'special'])}"
    data-card="${id}" ${tag === 'button' ? 'type="button"' : ''} title="${title || rankLabel(r) + ' DE ' + SUIT_NAMES[s]}">
    <span class="c-rank">${rankLabel(r)}</span>
    <img class="c-suit" src="${SUIT_URL[s]}" alt="">
    ${special && !small ? `<span class="c-tag">${special}</span>` : ''}
  </${tag}>`;
}

const STAR_URL = spriteUrl(['...y...', '..yyy..', 'yyyyyyy', '.yyyyy.', '.yy.yy.', 'y.....y'], { y: '#ffcd75' });
const JESTER_URL = spriteUrl([
  'r.....b',
  'rr...bb',
  '.rrybb.',
  '..sss..',
  '..s.s..',
  '..sss..',
  '...s...',
], { r: '#b13e53', b: '#3b5dc9', y: '#ffcd75', s: '#f4f4f4' });

// Carte de tarot africain : 0 = Excuse, 1..21 = atouts
export function tarotCard(n, { playable = false, enter = false, value = null, tag = 'div', small = false, win = false } = {}) {
  const exc = n === 0;
  return `<${tag} class="${cls(['card', 'tc', exc && 'excuse', playable && 'playable', enter && 'enter', small && 'small', win && 'win', n >= 19 && 'high'])}"
    data-card="${n}" ${tag === 'button' ? 'type="button"' : ''} title="${exc ? 'EXCUSE (0 OU 22)' : 'ATOUT ' + n}">
    <span class="t-num">${exc ? 'EX' : n}</span>
    <img class="t-ico" src="${exc ? JESTER_URL : STAR_URL}" alt="">
    ${exc && value != null ? `<span class="c-tag">= ${value}</span>` : ''}
  </${tag}>`;
}

export function cardBack({ small = false, label = '', enter = false } = {}) {
  return `<div class="${cls(['card', 'back', small && 'small', enter && 'enter'])}">${label ? `<span>${label}</span>` : ''}</div>`;
}

// Dé à 6 faces : grille 3x3 de points
const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
export function die(v, { kept = false, rolling = false, tag = 'div', i = 0, disabled = false } = {}) {
  const cells = Array.from({ length: 9 }, (_, k) => `<i class="${v && PIPS[v].includes(k) ? 'on' : ''}"></i>`).join('');
  return `<${tag} class="${cls(['d6', kept && 'kept', rolling && 'rolling', !v && 'blank'])}" data-i="${i}" ${tag === 'button' ? `type="button" ${disabled ? 'disabled' : ''}` : ''}
    aria-label="${v ? 'dé ' + v : 'dé'}${kept ? ' (gardé)' : ''}">${cells}</${tag}>`;
}
