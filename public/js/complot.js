/* PIXEL TABLE — interface de COMPLOT (intrigues à la cour, bluff sur les personnages).
   Thème : la salle du conseil d'un château, la nuit. Boiseries sombres à filets d'or, murs de pierre,
   velours pourpre damassé sur la table, parchemins, cire à cacheter, pièces d'or frappées.
   Les cinq personnages ont chacun un portrait dessiné par le code (grande carte, petite carte, carte
   « brisée » une fois révélée), ainsi que le dos armorié des cartes. Les règles et le protocole ne changent pas. */
import { $, $$ } from './core.js';
import { defineTheme } from './theme.js';
import * as P from './pix.js';

// ---------------------------------------------------------------------------
// Personnages et actions (textes inchangés)
// ---------------------------------------------------------------------------
const ROLE = {
  tresorier: { name: 'TRÉSORIER', act: 'IMPÔT : +3 OR', counter: 'CONTRE LA COLLECTE' },
  empoisonneuse: { name: 'EMPOISONNEUSE', act: 'POISON : PAIE 3, LA CIBLE PERD 1 INFLUENCE', counter: 'NE CONTRE RIEN' },
  corsaire: { name: 'CORSAIRE', act: 'PILLAGE : PRENDS 2 OR À LA CIBLE', counter: 'CONTRE LE PILLAGE' },
  alchimiste: { name: 'ALCHIMISTE', act: 'TRANSMUTATION : PIOCHE 2, GARDE TES PRÉFÉRÉES', counter: 'CONTRE LE PILLAGE' },
  garde: { name: 'GARDE ROYAL', act: 'AUCUNE ACTION', counter: 'CONTRE LE POISON' },
};
const ROLES = Object.keys(ROLE);

const ACTS = [
  { id: 'revenu', name: 'REVENU', desc: '+1 OR. PERSONNE NE PEUT L’EMPÊCHER.', cost: 0 },
  { id: 'collecte', name: 'COLLECTE', desc: '+2 OR. UN TRÉSORIER PEUT LA CONTRER.', cost: 0 },
  { id: 'impot', name: 'IMPÔT', desc: '+3 OR.', claim: 'tresorier', cost: 0 },
  { id: 'pillage', name: 'PILLAGE', desc: 'PRENDS 2 OR À UN JOUEUR.', claim: 'corsaire', target: true, cost: 0 },
  { id: 'transmutation', name: 'TRANSMUTATION', desc: 'PIOCHE 2 CARTES, GARDE CELLES QUE TU VEUX.', claim: 'alchimiste', cost: 0 },
  { id: 'poison', name: 'POISON', desc: 'PAIE 3 : LA CIBLE PERD UNE INFLUENCE.', claim: 'empoisonneuse', target: true, cost: 3 },
  { id: 'revolte', name: 'RÉVOLTE', desc: 'PAIE 7 : LA CIBLE PERD UNE INFLUENCE. IMPARABLE.', target: true, cost: 7 },
];
const ACT = Object.fromEntries(ACTS.map((a) => [a.id, a]));
const BLOCK_ROLES = { collecte: ['tresorier'], pillage: ['corsaire', 'alchimiste'], poison: ['garde'] };
const cls = (list) => list.filter(Boolean).join(' ');

// ---------------------------------------------------------------------------
// Palette et portraits (30 × 32 pixels dessinés)
// ---------------------------------------------------------------------------
const INK = '#0a0710';
const GOLD = ['#7a4e14', '#c8902c', '#ffd27a', '#fff0b8'];
const PARCH = ['#f0e2bc', '#d8c496', '#b09a6a', '#7a6440'];
const WAX = ['#5a0e1a', '#9a1e30', '#c8384a', '#f07080'];
const FIRE = ['#b8281c', '#ff7428', '#ffd25a', '#fff4c0'];
const TONE = {
  tresorier: { bg: ['#2a6650', '#15402f', '#0a2219'], field: '#123a2b', accent: '#ffd27a' },
  empoisonneuse: { bg: ['#4a2264', '#26113a', '#12081c'], field: '#24102e', accent: '#5ad070' },
  corsaire: { bg: ['#24527a', '#132c46', '#09162a'], field: '#132a42', accent: '#e8484e' },
  alchimiste: { bg: ['#7a4818', '#45260c', '#1e1006'], field: '#3c220c', accent: '#5ae0e0' },
  garde: { bg: ['#3448a8', '#1a2664', '#0c1238'], field: '#1a2462', accent: '#dfe6f4' },
};
const SKIN = {
  tresorier: ['#efc6a0', '#c8946c', '#8a5a44'],
  empoisonneuse: ['#ecdcd8', '#bca2b4', '#7e6478'],
  corsaire: ['#d4945e', '#a0653c', '#6a3c24'],
  alchimiste: ['#f2cba4', '#c89a72', '#8a6040'],
  garde: ['#e6ae8a', '#b47c5c', '#7a4a38'],
};

// petit peintre : raccourcis sur un contexte
function painter(g) {
  return {
    R: (x, y, w, h, c) => P.rect(g, x, y, w, h, c),
    X: (x, y, c) => P.px(g, x, y, c),
    L: (x0, y0, x1, y1, c) => P.line(g, x0, y0, x1, y1, c),
    D: (x, y, r, c) => P.disc(g, x, y, r, c),
    E: (x, y, rx, ry, c) => P.ellipse(g, x, y, rx, ry, c),
  };
}

// visage de face, 11 × 11 (oreilles comprises) ; lumière de bougie à gauche, regard en coin vers la droite
function head(g, cx, y, sk, { eyes = '#2a1418', mouth = '#9a4a44' } = {}) {
  const { R, X } = painter(g);
  const [s, sd, sk2] = sk;
  R(cx - 3, y, 7, 1, s);
  R(cx - 4, y + 1, 9, 7, s);
  R(cx - 3, y + 8, 7, 1, s);
  R(cx - 2, y + 9, 5, 1, s);
  R(cx + 3, y + 1, 2, 7, sd);
  R(cx + 2, y + 8, 2, 1, sd);
  R(cx + 1, y + 9, 2, 1, sd);
  R(cx - 1, y + 10, 3, 1, sk2);
  X(cx - 4, y + 7, sd);
  R(cx - 5, y + 4, 1, 2, s);
  R(cx + 5, y + 4, 1, 2, sd);
  X(cx - 3, y + 4, '#f4ece0'); X(cx - 2, y + 4, eyes);
  X(cx + 1, y + 4, '#f4ece0'); X(cx + 2, y + 4, eyes);
  X(cx, y + 5, sd); X(cx, y + 6, sd); X(cx + 1, y + 6, sk2);
  X(cx - 3, y + 6, P.mix(s, '#e07060', 0.25));
  R(cx - 1, y + 8, 3, 1, mouth);
}

// buste en trapèze : épaules de y0 à 31
function bust(g, y0, col, shadeCol, lightCol, wTop = 7, wMax = 14) {
  for (let y = y0; y < 32; y++) {
    const hw = Math.min(wMax, Math.round(wTop + (y - y0) * 1.3));
    P.rect(g, 15 - hw, y, hw * 2 + 1, 1, col);
    P.rect(g, 15 + Math.round(hw * 0.45), y, hw - Math.round(hw * 0.45) + 1, 1, shadeCol);
    P.px(g, 15 - hw, y, lightCol);
  }
}

const PORTRAIT = {
  tresorier(g) {
    const { R, X, L, D } = painter(g);
    // piles de pièces et registre sur la table du trésor
    for (let i = 0; i < 5; i++) { R(1, 29 - i * 2, 6, 2, i % 2 ? GOLD[1] : GOLD[2]); X(6, 29 - i * 2, GOLD[0]); }
    for (let i = 0; i < 3; i++) { R(24, 29 - i * 2, 5, 2, i % 2 ? GOLD[1] : GOLD[2]); X(28, 29 - i * 2, GOLD[0]); }
    // robe de velours bordeaux, col de fourrure, chaîne d'office
    bust(g, 21, '#7a1e30', '#561424', '#a03244');
    for (let x = 8; x <= 22; x++) { X(x, 20, (x % 2) ? '#8a6a48' : '#6a4a30'); X(x, 21, (x % 2) ? '#6a4a30' : '#a07a50'); }
    for (let x = -6; x <= 6; x++) X(15 + x, 22 + Math.round((x * x) / 6), (x % 2) ? GOLD[1] : GOLD[2]);
    D(15, 29, 2, GOLD[1]); X(14, 28, GOLD[3]); X(15, 29, '#c8323a'); X(16, 30, GOLD[0]);
    head(g, 15, 9, SKIN.tresorier);
    // cheveux gris sur les tempes, barbe blanche taillée en pointe
    R(10, 12, 1, 4, '#b8b4b0'); R(20, 12, 1, 4, '#8a8682');
    R(12, 16, 7, 2, '#d8d4cc'); R(13, 18, 5, 1, '#d8d4cc'); R(14, 19, 3, 1, '#b8b4ac'); X(15, 20, '#b8b4ac');
    R(14, 17, 3, 1, '#9a4a44'); R(13, 16, 2, 1, '#f0ece4'); R(16, 16, 2, 1, '#e0dcd4');
    // lunettes cerclées d'or
    R(11, 12, 3, 1, GOLD[1]); R(15, 12, 3, 1, GOLD[1]); R(11, 14, 3, 1, GOLD[0]); R(15, 14, 3, 1, GOLD[0]);
    X(14, 13, GOLD[1]); X(11, 13, GOLD[1]); X(18, 13, GOLD[0]); X(12, 13, '#ffffff');
    // toque de velours noir à bande d'or et rubis
    R(10, 5, 11, 4, '#1e1a24'); R(11, 4, 9, 1, '#1e1a24'); R(11, 5, 4, 1, '#3a3444'); R(9, 8, 13, 1, '#2a2430');
    R(9, 9, 13, 1, GOLD[1]); X(15, 9, '#c8323a'); X(10, 9, GOLD[2]);
    // main levée qui montre une pièce
    R(4, 20, 4, 3, SKIN.tresorier[0]); X(7, 22, SKIN.tresorier[1]); R(5, 23, 3, 2, '#7a1e30');
    D(5, 17, 2, GOLD[1]); X(4, 16, GOLD[3]); X(5, 17, GOLD[2]); X(6, 18, GOLD[0]);
    L(2, 14, 3, 15, GOLD[3]);
  },
  empoisonneuse(g) {
    const { R, X, E } = painter(g);
    // volutes vertes dans l'ombre
    for (const [x, y] of [[3, 6], [4, 4], [3, 2], [26, 9], [27, 7], [26, 5], [25, 3], [5, 27], [26, 28]]) X(x, y, '#2e7a3e');
    // grande cape à capuche violette
    bust(g, 20, '#3a1a4a', '#22102c', '#5e2e70', 8, 15);
    E(15, 15, 8, 10, '#3a1a4a');
    for (let y = 6; y < 25; y++) X(15 - Math.round(8 * Math.sqrt(Math.max(0, 1 - ((y - 15) / 10.5) ** 2))), y, '#6a3a80');
    E(15, 16, 6, 8, '#160a1e');
    head(g, 15, 10, SKIN.empoisonneuse, { eyes: '#2e9a4a', mouth: '#6a1a4a' });
    // cheveux de jais, grain de beauté
    R(11, 10, 9, 1, '#100810'); R(10, 11, 2, 6, '#100810'); R(19, 11, 2, 7, '#100810'); X(12, 11, '#2a1a30');
    X(12, 16, '#5a2a3a');
    R(14, 18, 3, 1, '#6a1a4a'); X(15, 18, '#8a2a5a');
    // agrafe d'argent
    X(15, 21, '#c8c8d8'); X(14, 21, '#6a6a80'); X(16, 21, '#6a6a80'); X(15, 22, '#8a8aa0');
    // la fiole levée, et ses vapeurs
    R(20, 24, 5, 2, SKIN.empoisonneuse[0]); X(24, 24, SKIN.empoisonneuse[1]);
    R(21, 19, 3, 5, '#5ad070'); X(21, 19, '#b4f08a'); X(21, 20, '#b4f08a'); R(23, 19, 1, 5, '#2e7a3e');
    R(20, 19, 1, 5, '#a8c8d8'); R(24, 19, 1, 5, '#6a8aa0'); R(21, 18, 3, 1, '#a8c8d8');
    X(22, 17, '#c8d8e0'); X(22, 16, '#8a5a30');
    for (const [x, y, c] of [[23, 14, '#5ad070'], [22, 12, '#2e7a3e'], [23, 10, '#5ad070'], [24, 8, '#2e7a3e'], [21, 13, '#b4f08a']]) X(x, y, c);
  },
  corsaire(g) {
    const { R, X, L } = painter(g);
    // mer de nuit et mât lointain
    for (let x = 0; x < 30; x++) { X(x, 27 + Math.round(Math.sin(x * 0.9)), '#2e5a82'); X(x, 30 + Math.round(Math.sin(x * 0.7 + 1)), '#1e4062'); }
    L(4, 8, 4, 26, '#0a1424'); R(2, 12, 2, 6, '#0a1424'); R(5, 10, 3, 8, '#0a1424'); X(4, 7, '#0a1424');
    // manteau rouge, chemise ouverte, baudrier
    bust(g, 21, '#8a1e2a', '#5e121c', '#b8343e');
    for (let i = 0; i < 6; i++) { X(15 - i, 21 + i, '#e8e0d0'); X(15 + i, 21 + i, '#c8c0b0'); }
    for (let i = 1; i < 5; i++) R(16 - i, 21 + i, i * 2 - 1, 1, SKIN.corsaire[1]);
    L(7, 22, 20, 31, '#5a3a22'); X(13, 26, GOLD[2]); X(14, 27, GOLD[1]);
    X(9, 26, GOLD[2]); X(9, 29, GOLD[2]); X(21, 26, GOLD[1]);
    // cheveux longs
    R(9, 11, 2, 10, '#3a2418'); R(20, 11, 2, 10, '#2a180e'); X(9, 21, '#3a2418'); X(21, 21, '#2a180e');
    head(g, 15, 10, SKIN.corsaire);
    // barbe de trois jours, moustache, balafre, anneau d'or, bandeau sur l'œil
    for (let x = 11; x <= 19; x++) for (let y = 16; y <= 19; y++) if ((x + y) % 2 === 0 && P.hash(x, y, 4) < 0.7 && !(y === 18 && x >= 14 && x <= 16)) X(x, y, '#6a4630');
    R(13, 17, 2, 1, '#3a2418'); R(16, 17, 2, 1, '#3a2418');
    X(17, 15, '#a04040'); X(18, 16, '#a04040');
    X(20, 16, GOLD[2]); X(20, 17, GOLD[1]);
    R(11, 13, 3, 2, '#100a0a'); L(11, 13, 9, 11, '#100a0a'); L(14, 13, 20, 11, '#100a0a');
    // chapeau à larges bords relevés, galon d'or, plume rouge
    R(10, 5, 11, 4, '#221a20'); R(11, 4, 9, 1, '#221a20'); R(12, 5, 4, 1, '#3a2e36');
    R(7, 9, 17, 1, '#1a1418'); R(7, 8, 3, 1, '#1a1418'); R(21, 8, 3, 1, '#1a1418'); X(6, 7, '#1a1418'); X(24, 7, '#1a1418');
    R(8, 9, 15, 1, GOLD[1]); X(10, 9, GOLD[2]);
    L(12, 5, 7, 2, '#c8323a'); L(13, 6, 8, 4, '#ff6a5a'); L(11, 4, 6, 3, '#8a1e2a'); X(6, 2, '#ff6a5a');
    // coutelas au côté
    L(24, 26, 28, 10, '#c8d0e0'); L(25, 26, 29, 11, '#6a7488'); X(28, 9, '#ffffff');
    R(22, 26, 5, 2, GOLD[1]); X(22, 26, GOLD[2]); R(23, 28, 2, 3, '#3a2418');
  },
  alchimiste(g) {
    const { R, X, L, D } = painter(g);
    // cercle de transmutation tracé derrière
    P.ring(g, 15, 12, 11, '#8a5a20');
    L(15, 2, 25, 18, '#6a4218'); L(25, 18, 5, 18, '#6a4218'); L(5, 18, 15, 2, '#6a4218');
    for (const [x, y] of [[4, 6], [26, 6], [15, 24], [2, 14], [28, 14]]) { X(x, y, GOLD[1]); }
    // robe sarcelle, tablier de cuir, liserés de cuivre
    bust(g, 21, '#1e5a58', '#123838', '#2e7a76');
    R(12, 23, 7, 9, '#6a4424'); R(12, 23, 1, 9, '#8a5a30'); R(18, 23, 1, 9, '#4a2e14'); X(15, 26, '#c87a3a');
    R(10, 21, 11, 1, '#c87a3a');
    // tignasse blanche ébouriffée
    D(15, 8, 5, '#e8e4dc'); D(9, 12, 3, '#e8e4dc'); D(21, 12, 3, '#c8c4bc'); D(11, 7, 2, '#f4f0ea'); D(20, 7, 2, '#c8c4bc');
    X(6, 10, '#e8e4dc'); X(24, 11, '#c8c4bc'); X(15, 2, '#f4f0ea'); X(13, 3, '#e8e4dc');
    head(g, 15, 10, SKIN.alchimiste);
    // sourcils broussailleux, long nez, sourire en coin
    R(11, 13, 3, 1, '#f4f0ea'); R(16, 13, 3, 1, '#d8d4cc'); X(10, 12, '#f4f0ea');
    X(15, 15, SKIN.alchimiste[1]); X(16, 17, SKIN.alchimiste[2]);
    R(14, 18, 3, 1, '#9a4a44'); X(17, 17, '#9a4a44');
    // lunettes de laiton relevées sur le front
    R(9, 10, 13, 1, '#4a2e14');
    for (const x of [12, 18]) { D(x, 10, 2, '#c89040'); X(x, 10, '#5ae0e0'); X(x - 1, 10, '#a8f8f8'); X(x + 1, 11, '#8a5a20'); }
    // ballon à fond rond qui bouillonne
    R(5, 19, 2, 4, '#c8e8f0'); X(5, 18, '#ffffff');
    D(6, 26, 3, '#5ae0e0'); P.ring(g, 6, 26, 3, '#c8e8f0'); X(5, 25, '#ffffff'); R(4, 27, 4, 1, '#2aa0a8');
    for (const [x, y] of [[6, 16], [7, 14], [5, 12], [8, 11]]) X(x, y, '#a8f8f8');
    R(3, 29, 6, 2, SKIN.alchimiste[0]);
  },
  garde(g) {
    const { R, X, L, E } = painter(g);
    // hallebarde dressée
    R(25, 3, 1, 29, '#6a4424'); X(25, 3, '#8a5a30');
    P.poly(g, [[26, 5], [29, 6], [29, 11], [26, 12]], '#c8d0e0'); R(28, 6, 1, 5, '#6a7488'); X(29, 6, '#ffffff');
    R(25, 0, 1, 3, '#e8ecf8'); X(24, 8, '#c8d0e0'); X(23, 9, '#c8d0e0');
    // spalières d'acier, gorgerin, tabard royal à la couronne
    R(4, 23, 8, 9, '#8a94aa'); R(19, 23, 8, 9, '#6a7488');
    R(4, 23, 8, 1, '#c8d0e0'); R(19, 23, 8, 1, '#a8b0c4'); R(4, 26, 8, 1, '#4a5268'); R(19, 26, 8, 1, '#4a5268');
    R(10, 22, 11, 10, '#2a3aa0'); R(10, 22, 1, 10, GOLD[1]); R(20, 22, 1, 10, GOLD[1]); R(16, 22, 4, 10, '#1e2a80');
    R(13, 27, 5, 2, GOLD[2]); X(13, 26, GOLD[2]); X(15, 25, GOLD[2]); X(17, 26, GOLD[2]); X(15, 28, '#c8323a'); R(13, 29, 5, 1, GOLD[0]);
    R(11, 21, 9, 2, '#a8b0c4'); R(11, 21, 9, 1, '#d8dce8');
    head(g, 15, 11, SKIN.garde);
    // moustache fournie, sourcils froncés
    R(12, 18, 3, 1, '#5a3a22'); R(16, 18, 3, 1, '#5a3a22'); X(12, 19, '#5a3a22'); X(18, 19, '#5a3a22'); X(15, 19, '#9a4a44');
    R(11, 14, 3, 1, '#4a2e1a'); R(16, 14, 3, 1, '#4a2e1a'); X(13, 14, '#4a2e1a'); X(16, 14, '#4a2e1a');
    // chapel de fer à visière relevée, cimier et plumet bleu
    E(15, 9, 6, 4, '#8a94aa'); R(11, 6, 3, 1, '#c8d0e0'); X(10, 7, '#c8d0e0'); X(10, 8, '#a8b0c4');
    R(17, 7, 3, 4, '#6a7488');
    R(7, 11, 17, 1, '#a8b0c4'); R(7, 12, 17, 1, '#4a5268');
    R(9, 13, 2, 5, '#8a94aa'); R(20, 13, 2, 5, '#6a7488'); X(9, 13, '#c8d0e0');
    R(15, 4, 1, 3, '#c8d0e0');
    L(15, 4, 21, 1, '#4a6ae0'); L(16, 5, 22, 3, '#2a3aa0'); X(16, 3, '#e8ecf8'); X(19, 2, '#8aa4ff');
  },
};

// portrait complet (fond compris)
const portraitCache = new Map();
function portrait(role) {
  if (portraitCache.has(role)) return portraitCache.get(role);
  const [c, g] = P.mk(30, 32);
  P.vgrad(g, 0, 0, 30, 32, TONE[role].bg);
  PORTRAIT[role](g);
  portraitCache.set(role, c);
  return c;
}
// la tête seule (petites cartes, boutons, aide-mémoire) : 14 × 17
function bust14(role) {
  const [c, g] = P.mk(14, 17);
  g.drawImage(portrait(role), -8, -3);
  return c;
}

// emblème du pouvoir (bandeau du bas des grandes cartes)
function emblem(g, role, cx, cy) {
  const { R, X, L } = painter(g);
  if (role === 'tresorier') {
    for (let i = 0; i < 3; i++) { R(cx - 3, cy + 2 - i * 2, 7, 2, i % 2 ? GOLD[1] : GOLD[2]); X(cx + 3, cy + 2 - i * 2, GOLD[0]); }
    R(cx - 2, cy - 4, 5, 1, GOLD[3]);
  }
  if (role === 'empoisonneuse') {
    R(cx - 2, cy - 3, 5, 4, '#e8e4dc'); R(cx - 1, cy + 1, 3, 1, '#c8c4bc');
    X(cx - 1, cy - 1, INK); X(cx + 1, cy - 1, INK); X(cx, cy + 1, INK);
    L(cx - 4, cy + 4, cx - 2, cy + 2, '#c8c4bc'); L(cx + 4, cy + 4, cx + 2, cy + 2, '#c8c4bc');
    X(cx - 3, cy - 4, '#5ad070'); X(cx + 3, cy - 4, '#5ad070');
  }
  if (role === 'corsaire') {
    L(cx - 4, cy + 4, cx + 3, cy - 3, '#dfe6f4'); L(cx + 4, cy + 4, cx - 3, cy - 3, '#a8b0c4');
    R(cx - 4, cy + 2, 3, 1, GOLD[2]); R(cx + 2, cy + 2, 3, 1, GOLD[1]);
  }
  if (role === 'alchimiste') {
    P.ring(g, cx, cy, 4, GOLD[2]);
    L(cx, cy - 3, cx + 3, cy + 2, '#5ae0e0'); L(cx + 3, cy + 2, cx - 3, cy + 2, '#5ae0e0'); L(cx - 3, cy + 2, cx, cy - 3, '#5ae0e0');
  }
  if (role === 'garde') {
    P.poly(g, [[cx - 4, cy - 4], [cx + 4, cy - 4], [cx + 4, cy], [cx, cy + 4], [cx - 4, cy]], GOLD[1]);
    P.poly(g, [[cx - 3, cy - 3], [cx + 3, cy - 3], [cx + 3, cy], [cx, cy + 3], [cx - 3, cy]], '#2a3aa0');
    R(cx - 2, cy - 1, 5, 2, GOLD[2]); X(cx - 2, cy - 2, GOLD[2]); X(cx, cy - 2, GOLD[2]); X(cx + 2, cy - 2, GOLD[2]);
  }
}

// cadre de parchemin commun aux cartes
function parchment(w, h, seed) {
  const [c, g] = P.mk(w, h);
  const r = P.rng(seed);
  P.rect(g, 0, 0, w, h, PARCH[0]);
  for (let i = 0; i < (w * h) / 9; i++) P.px(g, r.int(0, w - 1), r.int(0, h - 1), r() < 0.6 ? PARCH[1] : '#f8ecd0');
  P.rect(g, 0, 0, w, 1, '#fff6dc'); P.rect(g, 0, 0, 1, h, '#fff6dc');
  P.rect(g, 0, h - 1, w, 1, PARCH[2]); P.rect(g, w - 1, 0, 1, h, PARCH[2]);
  return [c, g];
}

// grande carte : 38 × 54
function faceBig(role) {
  const [c, g] = parchment(38, 54, 3 + ROLES.indexOf(role));
  const t = TONE[role];
  P.rect(g, 2, 2, 34, 50, PARCH[3]);
  P.rect(g, 3, 3, 32, 48, t.field);
  // fenêtre du portrait en arc brisé, filet d'or
  const pc = portrait(role);
  g.drawImage(pc, 4, 4);
  const archH = 7;
  for (let y = 0; y < archH; y++) {
    const k = (archH - y) / archH;
    const inset = Math.round(15 * (1 - Math.sqrt(1 - k * k)) * 0.95 + (y === 0 ? 1 : 0));
    P.rect(g, 4, 4 + y, inset, 1, t.field);
    P.rect(g, 34 - inset, 4 + y, inset, 1, t.field);
    P.px(g, 4 + inset, 4 + y, GOLD[2]);
    P.px(g, 33 - inset, 4 + y, GOLD[1]);
  }
  P.px(g, 19, 3, GOLD[2]); P.px(g, 18, 3, GOLD[2]);
  P.rect(g, 4, 11, 1, 25, GOLD[2]); P.rect(g, 33, 11, 1, 25, GOLD[1]);
  P.rect(g, 4, 36, 30, 1, GOLD[1]);
  P.rect(g, 4, 37, 30, 1, INK);
  // bandeau du pouvoir : emblème entre deux rinceaux
  P.rect(g, 4, 38, 30, 12, P.shade(t.field, -0.25));
  P.rect(g, 4, 38, 30, 1, P.shade(t.field, 0.15));
  emblem(g, role, 19, 44);
  for (const s of [-1, 1]) {
    const x0 = 19 + s * 7;
    P.line(g, x0, 44, x0 + s * 6, 44, GOLD[1]);
    P.px(g, x0 + s * 3, 43, GOLD[2]); P.px(g, x0 + s * 6, 43, GOLD[2]); P.px(g, x0 + s * 7, 44, t.accent);
  }
  P.rect(g, 4, 49, 30, 1, GOLD[0]);
  // fleurons d'or aux coins
  for (const [x, y] of [[1, 1], [36, 1], [1, 52], [36, 52]]) { P.px(g, x, y, GOLD[1]); }
  return c;
}

// petite carte : 16 × 23 (la tête, et le liseré du personnage)
function faceSmall(role) {
  const [c, g] = parchment(16, 23, 30 + ROLES.indexOf(role));
  const t = TONE[role];
  P.rect(g, 1, 1, 14, 21, t.field);
  g.drawImage(bust14(role), 1, 1);
  P.rect(g, 1, 18, 14, 1, GOLD[1]);
  P.rect(g, 1, 19, 14, 3, P.shade(t.field, -0.2));
  P.rect(g, 6, 20, 4, 1, t.accent);
  P.px(g, 5, 20, GOLD[2]); P.px(g, 10, 20, GOLD[2]);
  return c;
}

// carte perdue : ternie (on reconnaît encore le personnage, il est public), fendue, scellée de cire brisée
function ruined(src, big) {
  const w = src.width;
  const h = src.height;
  const [c, g] = P.mk(w, h);
  g.drawImage(src, 0, 0);
  const img = g.getImageData(0, 0, w, h);
  const d = img.data;
  const cold = P.rgb('#4a4660');
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue;
    const lum = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11;
    for (let k = 0; k < 3; k++) d[i + k] = Math.round((d[i + k] * 0.3 + lum * 0.7) * 0.72 + cold[k] * 0.12);
  }
  g.putImageData(img, 0, 0);
  // la fêlure
  const r = P.rng(w * 7 + h);
  let x = Math.round(w * 0.72);
  let y = 0;
  const pts = [[x, y]];
  while (y < h) {
    y += r.int(2, big ? 5 : 3);
    x += r.int(-2, 1);
    pts.push([x, Math.min(h, y)]);
  }
  for (let i = 0; i + 1 < pts.length; i++) {
    P.line(g, pts[i][0] + 1, pts[i][1], pts[i + 1][0] + 1, pts[i + 1][1], '#d8d4e4');
    P.line(g, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], INK);
  }
  if (big) {
    const m = pts[Math.floor(pts.length * 0.35)];
    P.line(g, m[0], m[1], m[0] - 7, m[1] + 6, INK);
    P.line(g, m[0] + 1, m[1] + 2, m[0] + 6, m[1] + 9, INK);
    // sceau de cire brisé, au coin du portrait
    const sx = 29;
    const sy = 31;
    P.disc(g, sx, sy, 5, WAX[0]);
    P.disc(g, sx, sy, 4, WAX[1]);
    P.px(g, sx - 2, sy - 2, WAX[3]); P.px(g, sx - 1, sy - 3, WAX[2]); P.px(g, sx - 3, sy - 1, WAX[2]);
    P.line(g, sx - 1, sy - 5, sx + 1, sy + 5, INK);
    P.line(g, sx, sy - 5, sx + 2, sy + 5, WAX[0]);
  } else {
    P.rect(g, 0, 19, w, 1, WAX[1]);
    P.rect(g, 0, 20, w, 2, WAX[0]);
  }
  return c;
}

// dos armorié : velours pourpre treillissé d'or, écu à la clé et au poignard sous la couronne
function backFace(w, h) {
  const [c, g] = P.mk(w, h);
  const big = w > 20;
  P.rect(g, 0, 0, w, h, GOLD[1]);
  P.rect(g, 1, 1, w - 2, h - 2, '#3a1438');
  P.paint(g, 1, 1, w - 2, h - 2, (x, y) => {
    const a = (x + y) % 6;
    const b = (x - y + 60) % 6;
    if (a === 0 || b === 0) return '#5a2450';
    if (a === 3 && b === 3) return '#8a5a2a';
    return (x + y) % 2 && y > h * 0.6 && P.bayer(x, y) < 0.3 ? '#2e0f2c' : null;
  });
  if (big) { P.box(g, 2, 2, w - 4, h - 4, GOLD[0]); P.box(g, 3, 3, w - 6, h - 6, GOLD[2]); }
  const cx = w >> 1;
  const cy = (h >> 1) + (big ? 2 : 1);
  const sw = big ? 8 : 4;
  const sh = big ? 10 : 5;
  const shield = (k, col) => P.poly(g, [[cx - sw - k, cy - sh - k], [cx + sw + k, cy - sh - k], [cx + sw + k, cy + 1], [cx, cy + sh + k], [cx - sw - k, cy + 1]], col);
  shield(2, INK);
  shield(1, GOLD[2]);
  shield(0, WAX[1]);
  P.rect(g, cx, cy - sh, sw + 1, sh + 2, WAX[0]);
  if (big) {
    // clé d'or et poignard d'argent en sautoir
    P.line(g, cx - 5, cy + 4, cx + 4, cy - 6, GOLD[2]);
    P.ring(g, cx + 4, cy - 7, 1, GOLD[2]);
    P.px(g, cx - 5, cy + 2, GOLD[2]); P.px(g, cx - 4, cy + 3, GOLD[2]);
    P.line(g, cx + 5, cy + 4, cx - 4, cy - 6, '#dfe6f4');
    P.line(g, cx + 3, cy + 1, cx + 5, cy - 1, GOLD[1]);
    // couronne au-dessus de l'écu
    const ky = cy - sh - 6;
    P.rect(g, cx - 5, ky + 2, 11, 3, GOLD[2]);
    P.rect(g, cx - 5, ky + 4, 11, 1, GOLD[0]);
    for (const dx of [-5, -2, 0, 2, 5]) P.px(g, cx + dx, ky + 1 - (dx === 0 ? 1 : 0), GOLD[2]);
    P.px(g, cx - 2, ky + 3, WAX[2]); P.px(g, cx + 2, ky + 3, '#4a6ae0'); P.px(g, cx, ky + 3, '#5ad070');
    for (const [x, y] of [[5, 5], [w - 6, 5], [5, h - 6], [w - 6, h - 6]]) { P.px(g, x, y, GOLD[2]); P.px(g, x + 1, y, GOLD[0]); P.px(g, x, y + 1, GOLD[0]); }
  } else {
    P.px(g, cx, cy - 1, GOLD[2]); P.px(g, cx - 1, cy, GOLD[2]); P.px(g, cx + 1, cy - 2, GOLD[2]);
    P.rect(g, cx - 2, cy - sh - 4, 5, 2, GOLD[2]);
  }
  return c;
}

// pièce d'or frappée : 9 × 9
function coinImg() {
  const [c, g] = P.mk(9, 9);
  P.disc(g, 4, 4, 4, GOLD[0]);
  P.disc(g, 4, 4, 3, GOLD[1]);
  P.rect(g, 2, 2, 3, 1, GOLD[2]); P.rect(g, 2, 3, 1, 2, GOLD[2]); P.px(g, 3, 3, GOLD[3]);
  P.rect(g, 3, 4, 3, 2, GOLD[0]); P.px(g, 3, 3, GOLD[3]); P.px(g, 4, 3, GOLD[0]); P.px(g, 5, 3, GOLD[0]);
  P.px(g, 6, 6, GOLD[0]);
  return P.outline(c, '#3a2408');
}

// icônes d'actions sans personnage : 14 × 14
function actIcon(id) {
  const [c, g] = P.mk(14, 14);
  const coin = coinImg();
  if (id === 'revenu') g.drawImage(coin, 2, 2);
  if (id === 'collecte') { g.drawImage(coin, 0, 4); g.drawImage(coin, 4, 0); }
  if (id === 'revolte') {
    // fourche et torche en sautoir
    P.line(g, 1, 13, 11, 3, '#8a5a30'); P.line(g, 10, 2, 13, 5, '#c8d0e0'); P.line(g, 9, 1, 9, 3, '#c8d0e0'); P.line(g, 12, 4, 12, 6, '#c8d0e0');
    P.line(g, 12, 13, 4, 5, '#5a3a20'); P.rect(g, 2, 3, 3, 3, '#3a2a1a');
    P.rect(g, 1, 0, 5, 4, '#ff7428'); P.rect(g, 2, 0, 3, 2, '#ffd25a'); P.px(g, 3, 0, '#fff4c0');
  }
  return P.outline(c, INK);
}

// sceau de cire « ? » posé sur un personnage annoncé : 15 × 15
function sealImg(mark = '?') {
  const [c, g] = P.mk(15, 15);
  P.paint(g, 0, 0, 15, 15, (x, y) => {
    const a = Math.atan2(y - 7, x - 7);
    const rr = 6.2 + Math.sin(a * 7) * 0.7;
    const d = Math.hypot(x - 7, y - 7);
    if (d > rr) return null;
    if (d > rr - 1.2) return WAX[0];
    if (x + y < 10 && d > 3) return WAX[2];
    return d < 4.6 && d > 3.6 ? WAX[0] : WAX[1];
  });
  if (mark === '?') {
    P.rect(g, 6, 4, 3, 1, WAX[3]); P.px(g, 9, 5, WAX[3]); P.px(g, 8, 6, WAX[3]); P.px(g, 7, 7, WAX[3]); P.px(g, 7, 9, WAX[3]);
    P.px(g, 5, 5, WAX[3]);
  }
  return P.outline(c, INK);
}

// applique murale (bras de fer et flamme), trois images : 3 × (9 × 18)
function sconce() {
  const [c, g] = P.mk(27, 18);
  for (let f = 0; f < 3; f++) {
    const ox = f * 9;
    P.rect(g, ox + 3, 11, 3, 2, '#3a2e2a'); P.rect(g, ox + 2, 10, 5, 1, '#5a4a40'); P.rect(g, ox + 4, 13, 1, 4, '#2a201c'); P.rect(g, ox + 2, 16, 5, 2, '#3a2e2a');
    const hgt = [7, 9, 8][f];
    const lean = [0, -1, 1][f];
    P.rect(g, ox + 3, 10 - hgt + 2, 3, hgt - 2, FIRE[0]);
    P.rect(g, ox + 3 + (lean > 0 ? 1 : 0), 10 - hgt + 1, 2, hgt - 2, FIRE[1]);
    P.px(g, ox + 4 + lean, 10 - hgt, FIRE[1]);
    P.rect(g, ox + 4, 10 - Math.round(hgt * 0.6), 1, Math.round(hgt * 0.6) - 1, FIRE[2]);
    P.px(g, ox + 4, 8, FIRE[3]);
  }
  return c;
}

// velours pourpre damassé (le tapis)
function velvet() {
  const [c, g] = P.mk(24, 24);
  P.paint(g, 0, 0, 24, 24, (x, y) => {
    const u = (x + y) % 24;
    const v = (x - y + 48) % 24;
    if (u === 0 || v === 0) return '#3c0f2e';
    if (u === 12 && v % 4 === 0) return '#5a1a44';
    const d = Math.abs(((x + 12) % 24) - 12) + Math.abs(((y + 12) % 24) - 12);
    if (d === 3 || (d < 3 && (x + y) % 2)) return '#5c1c46';
    return P.bayer(x, y) < 0.18 ? '#42122f' : '#4c1638';
  });
  return c;
}

// pierre du mur et boiseries
function stone() {
  return P.tex.stone(32, 32, { colors: ['#211c33', '#1b1729', '#26213a', '#16121f'], bw: 16, bh: 8, seed: 4, jitter: 0.1 });
}
function panelling() {
  const c = P.tex.planks(32, 32, { colors: ['#2c1a1e', '#21121a', '#382428', '#140a0e'], plank: 8, seed: 6, vertical: true, nails: false });
  const g = c.getContext('2d');
  // moulures de lambris
  for (const x of [3, 19]) { P.rect(g, x, 4, 10, 1, '#4a3034'); P.rect(g, x, 4, 1, 24, '#4a3034'); P.rect(g, x, 27, 10, 1, '#140a0e'); P.rect(g, x + 9, 4, 1, 24, '#140a0e'); }
  return c;
}
function parchTex() {
  return P.tex.blotch(48, 48, { colors: ['#e9d9b0', '#d4bf8e', '#f4e8c8'], seed: 12, scale: 0.12, amount: 0.7 });
}

// cadres : boiserie sculptée à filet d'or, fleurons dorés aux coins
function fleuron(g, S, B) {
  for (const [fx, fy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
    const x = fx ? S - B + 1 : 1;
    const y = fy ? S - B + 1 : 1;
    const m = B - 3;
    P.rect(g, x + 1, y + 1, m, m, '#3a2414');
    P.px(g, x + (m >> 1) + 1, y + 1, GOLD[2]);
    P.px(g, x + 1, y + (m >> 1) + 1, GOLD[2]);
    P.px(g, x + m, y + (m >> 1) + 1, GOLD[1]);
    P.px(g, x + (m >> 1) + 1, y + m, GOLD[1]);
    P.px(g, x + (m >> 1) + 1, y + (m >> 1) + 1, GOLD[3]);
  }
}

defineTheme('complot', (t) => {
  const css = [];
  for (const r of ROLES) {
    const big = faceBig(r);
    const small = faceSmall(r);
    css.push(`.cp-card[data-role="${r}"]{background-image:${t.img(big, 3)}}`);
    css.push(`.cp-card.small[data-role="${r}"]{background-image:${t.img(small, 2)}}`);
    css.push(`.cp-card.cp-lost[data-role="${r}"]{background-image:${t.img(ruined(big, true), 3)}}`);
    css.push(`.cp-card.small.cp-lost[data-role="${r}"]{background-image:${t.img(ruined(small, false), 2)}}`);
    css.push(`.cp-ico[data-role="${r}"]{background-image:${t.img(bust14(r), 2)}}`);
    css.push(`.cp-ico[data-role="${r}"]{--cp-tone:${TONE[r].accent}}`);
  }
  for (const a of ['revenu', 'collecte', 'revolte']) css.push(`.cp-ico[data-act="${a}"]{background-image:${t.img(actIcon(a), 2)}}`);
  css.push(`[data-theme="complot"] .card.back{background-image:${t.img(backFace(38, 54), 3)}}`);
  css.push(`[data-theme="complot"] .card.back.small{background-image:${t.img(backFace(16, 23), 2)}}`);
  return {
    // boiserie sculptée, filet d'or, fleurons
    frame: t.frame([INK, ['#8a6238', '#3a2414'], ['#5e3e22', '#2a180c'], GOLD[1], ['#4a2e18', '#1e1008'], INK], { round: 2, corner: fleuron }),
    frame2: t.frame([INK, ['#c8902c', '#5e3e22'], INK], { round: 1 }),
    // tour actif : or ardent et cire rouge (même épaisseur que frame2)
    frame3: t.frame([INK, ['#fff0b8', '#ffd27a'], ['#e8484e', '#8a1c30']], { round: 1 }),
    // la table du conseil : pierre taillée, liseré d'or
    'felt-frame': t.frame([INK, ['#6a6482', '#2a2640'], ['#4a4562', '#1e1a30'], ['#3a3552', '#16131f'], GOLD[1], INK], { round: 1 }),
    tex: stone(),
    tex2: panelling(),
    felt: velvet(),
    vars: {
      '--cp-coin': t.img(coinImg(), 2),
      '--cp-seal': t.img(sealImg('?'), 3),
      '--cp-sconce': t.img(sconce(), 3),
      '--cp-parch': t.img(parchTex(), 3),
    },
    css: css.join('\n'),
  };
});

// ---------------------------------------------------------------------------
// Pièces de jeu (HTML)
// ---------------------------------------------------------------------------
const roleTitle = (r) => `${ROLE[r].name} · ${ROLE[r].act} · ${ROLE[r].counter}`;

function roleCard(role, { size = '', revealed = false, tag = 'div', data = '', sel = false, pick = false, title = '', anim = '' } = {}) {
  const r = ROLE[role];
  const t = title || (revealed ? `${r.name} (RÉVÉLÉ : INFLUENCE PERDUE)` : roleTitle(role));
  return `<${tag} class="${cls(['card', 'cp-card', size, revealed && 'cp-lost', pick && 'cp-pick', sel && 'sel', anim])}" data-role="${role}" ${tag === 'button' ? 'type="button"' : 'role="img"'} ${data} title="${t}" aria-label="${t}"></${tag}>`;
}
const backCard = ({ small = true, label = '', anim = '' } = {}) => `<div class="${cls(['card', 'back', 'cp-back', small && 'small', anim])}" role="img" aria-label="PERSONNAGE CACHÉ" title="PERSONNAGE CACHÉ">${label ? `<span>${label}</span>` : ''}</div>`;
// grande carte avec sa légende (main, échange)
function figure(role, opts = {}, caption = true) {
  const r = ROLE[role];
  return `<div class="cp-fig ${opts.revealed ? 'lost' : ''}">${roleCard(role, { size: 'cp-big', ...opts })}
    ${caption ? `<div class="cp-cap"><b>${r.name}</b>${opts.revealed ? '<i class="cp-gone">RÉVÉLÉ · PERDU</i>' : `<span>${r.act}</span><span class="cp-ctr">${r.counter}</span>`}</div>` : ''}</div>`;
}
const ico = (attr) => `<i class="cp-ico" ${attr} aria-hidden="true"></i>`;

function purse(n, moved = '') {
  const k = Math.min(n, 10);
  return `<span class="cp-gold" title="${n} PIÈCE${n > 1 ? 'S' : ''} D’OR"><span class="cp-coins">${'<i></i>'.repeat(k)}</span><b class="${moved}">${n}</b></span>`;
}

// ---------------------------------------------------------------------------
// État local (composition d'une action, sélection de l'échange, mémoire pour les animations)
// ---------------------------------------------------------------------------
let picked = null; // action choisie qui attend une cible
let keepSel = []; // indices gardés pendant la transmutation
let lastNeedKey = null;
let exchangeKey = null;
let prevCards = new Map(); // pid -> [role|null, revealed] du rendu précédent
let prevGold = new Map();
let prevLog = null; // journal du rendu précédent (règles en vidéo : on en déduit les effets)

function reset() {
  picked = null; keepSel = []; lastNeedKey = null; exchangeKey = null;
  prevCards = new Map(); prevGold = new Map(); prevLog = null;
}

// ---------------------------------------------------------------------------
// Textes
// ---------------------------------------------------------------------------
function stageText(v, c) {
  const pd = v.pending;
  if (v.phase === 'lose') {
    return v.loser === c.me ? 'TU PERDS UNE INFLUENCE : CHOISIS LA CARTE À RÉVÉLER' : `${c.name(v.loser)} PERD UNE INFLUENCE ET CHOISIT LA CARTE À RÉVÉLER…`;
  }
  if (!pd) return '';
  switch (v.phase) {
    case 'challenge':
      return `${c.name(pd.actor)} DIT AVOIR UN ${ROLE[pd.claim].name}. QUELQU’UN CONTESTE ?`;
    case 'block': {
      const roles = BLOCK_ROLES[pd.action].map((r) => ROLE[r].name).join(' OU ');
      return pd.action === 'collecte'
        ? `QUELQU’UN SE DIT ${roles} POUR CONTRER LA COLLECTE ?`
        : `${c.name(pd.target)} PEUT CONTRER AVEC ${roles}`;
    }
    case 'challengeBlock':
      return `${c.name(pd.block.pid)} CONTRE AVEC ${ROLE[pd.block.role].name}. QUELQU’UN CONTESTE ?`;
    case 'exchange':
      return pd.actor === c.me ? 'TRANSMUTATION : CHOISIS LES CARTES À GARDER' : `${c.name(pd.actor)} CHOISIT SES CARTES (TRANSMUTATION)…`;
    default:
      return '';
  }
}

function logLine(e, c) {
  const n = (pid) => `<b>${c.name(pid)}</b>`;
  switch (e.type) {
    case 'declare': {
      const a = ACT[e.action];
      return `${n(e.pid)} : ${a.name}${e.target ? ` → ${n(e.target)}` : ''}${e.claim ? ` <span class="cp-claim">(${ROLE[e.claim].name})</span>` : ''}`;
    }
    case 'challenge':
      return `${n(e.pid)} CONTESTE ${n(e.target)} : ${e.truth ? `<span class="ok">${ROLE[e.role].name} MONTRÉ !</span>` : '<span class="ko">BLUFF DÉMASQUÉ !</span>'}`;
    case 'block': return `${n(e.pid)} CONTRE AVEC ${ROLE[e.role].name}`;
    case 'blocked': return `${ACT[e.action].name} DE ${n(e.actor)} CONTRÉ`;
    case 'lose': return `${n(e.pid)} RÉVÈLE <span class="ko">${ROLE[e.role].name}</span>`;
    case 'eliminated': return `${n(e.pid)} QUITTE LA COUR !`;
    case 'gain': return `${n(e.pid)} <span class="ok">+${e.amount} OR</span>`;
    case 'steal': return `${n(e.pid)} PILLE <span class="ok">${e.amount} OR</span> À ${n(e.target)}`;
    case 'hit': return `${e.action === 'poison' ? 'POISON' : 'RÉVOLTE'} CONTRE ${n(e.target)}`;
    case 'exchange': return `${n(e.pid)} A TRANSMUTÉ SES CARTES`;
    case 'afk': return `ABSENT${e.pids.length > 1 ? 'S' : ''} : ${e.pids.map(n).join(', ')} (CHOIX AUTOMATIQUE)`;
    case 'over': return `<span class="ok">VICTOIRE DE ${e.winners.map(n).join(', ')} !</span>`;
    default: return '';
  }
}
const LOG_ICON = { declare: 'cp-l-scroll', challenge: 'cp-l-bolt', block: 'cp-l-shield', blocked: 'cp-l-shield', lose: 'cp-l-crack', eliminated: 'cp-l-skull', gain: 'cp-l-coin', steal: 'cp-l-coin', hit: 'cp-l-dagger', exchange: 'cp-l-flask', over: 'cp-l-crown' };

// Qui doit agir en ce moment (pour le bouton des absents)
function awaited(v) {
  if (v.phase === 'action') return [v.turn];
  if (v.phase === 'lose') return [v.loser];
  if (v.phase === 'exchange') return [v.pending.actor];
  if (v.pending) return v.pending.waiting;
  return [];
}

// ---------------------------------------------------------------------------
// Sièges
// ---------------------------------------------------------------------------
function badge(p, v) {
  const pd = v.pending;
  if (!p.alive) return '<span class="cp-badge dead">ÉLIMINÉ</span>';
  if (v.phase === 'over') return v.winners?.includes(p.id) ? '<span class="cp-badge win">RÈGNE SUR LA COUR</span>' : '';
  if (v.phase === 'lose' && v.loser === p.id) return '<span class="cp-badge hot">RÉVÈLE UNE CARTE…</span>';
  if (!pd) return v.turn === p.id && v.phase === 'action' ? '<span class="cp-badge hot">CHOISIT…</span>' : '';
  if (pd.actor === p.id) return `<span class="cp-badge act">${ACT[pd.action].name}</span>`;
  if (pd.block?.pid === p.id) return '<span class="cp-badge act">CONTRE</span>';
  if (pd.waiting.includes(p.id)) return '<span class="cp-badge hot">RÉFLÉCHIT…</span>';
  if (pd.passed.includes(p.id)) return '<span class="cp-badge ok">PASSE</span>';
  return '';
}

// animation d'une carte : nouvelle (pioche, échange) ou fraîchement révélée
function cardAnim(pid, k, card) {
  const before = prevCards.get(pid)?.[k];
  if (!before) return '';
  if (card.revealed && !before[1]) return 'cp-break';
  if (!card.revealed && card.role && before[0] && before[0] !== card.role) return 'cp-swap';
  return '';
}

function goldMove(p) {
  const before = prevGold.get(p.id);
  return before == null || before === p.gold ? '' : p.gold > before ? 'cp-up' : 'cp-down';
}

function seat(p, v, c) {
  const cards = p.cards.map((card, k) => {
    const anim = cardAnim(p.id, k, card);
    return card.role ? roleCard(card.role, { size: 'small', revealed: card.revealed, anim }) : backCard({ anim });
  }).join('');
  const isTarget = v.pending?.target === p.id && !['exchange'].includes(v.phase);
  return `<div class="seat cp-seat ${v.turn === p.id ? 'turn' : ''} ${p.alive ? '' : 'dead'} ${isTarget ? 'cp-targeted' : ''} ${v.winners?.includes(p.id) ? 'cp-king' : ''}" data-pid="${p.id}">
    <div class="seat-head">${c.chip(p.id)}</div>
    <div class="cp-row">${purse(p.gold, goldMove(p))}<span class="cp-inf" title="${p.influence} INFLUENCE${p.influence > 1 ? 'S' : ''} CACHÉE${p.influence > 1 ? 'S' : ''}">${'<i></i>'.repeat(p.influence)}${'<i class="off"></i>'.repeat(Math.max(0, p.cards.length - p.influence))}</span></div>
    <div class="seat-cards cp-cards">${cards}</div>
    ${badge(p, v)}
  </div>`;
}

// ---------------------------------------------------------------------------
// Le décret (centre de la table) : qui fait quoi, à qui, en se réclamant de qui
// ---------------------------------------------------------------------------
function person(pid, c, cl = '') {
  return `<div class="cp-who ${cl}"><img class="avatar" src="${c.avatar(pid)}" alt=""><span>${c.name(pid)}</span></div>`;
}
function decree(v, c) {
  const pd = v.pending;
  if (!pd) return '';
  const a = ACT[pd.action];
  const claim = pd.claim ? `<div class="cp-claimed" title="${c.name(pd.actor)} DIT ÊTRE ${ROLE[pd.claim].name}">${roleCard(pd.claim, { size: 'cp-mid' })}<i class="cp-seal"></i><small>SE DIT ${ROLE[pd.claim].name}</small></div>` : '';
  const block = pd.block ? `<div class="cp-claimed cp-counter-claim" title="${c.name(pd.block.pid)} DIT ÊTRE ${ROLE[pd.block.role].name}">${roleCard(pd.block.role, { size: 'cp-mid' })}<i class="cp-seal"></i><small>${c.name(pd.block.pid)} CONTRE</small></div>` : '';
  return `<div class="cp-decree" data-action="${pd.action}">
    <div class="cp-line">${person(pd.actor, c, 'actor')}
      <div class="cp-deed">${ico(a.claim ? `data-role="${a.claim}"` : `data-act="${a.id}"`)}<b>${a.name}</b>${a.cost ? `<em>-${a.cost} OR</em>` : ''}</div>
      ${pd.target ? `<i class="cp-arrow" aria-hidden="true"></i>${person(pd.target, c, 'target')}` : ''}
    </div>
    ${claim || block ? `<div class="cp-claims">${claim}${block}</div>` : ''}
  </div>`;
}

// ---------------------------------------------------------------------------
// Panneaux de décision
// ---------------------------------------------------------------------------
function actionPanel(v, meP, c) {
  const targets = v.players.filter((p) => p.alive && p.id !== c.me);
  const hidden = meP.cards.filter((x) => !x.revealed).map((x) => x.role);
  const forced = meP.gold >= v.forcedAt;

  if (picked) {
    const a = ACT[picked];
    const ok = targets.filter((t) => picked !== 'pillage' || t.gold > 0);
    return `<div class="cp-panel">
      <p class="cp-ask">${a.name} : CHOISIS TA CIBLE</p>
      <div class="cp-targets">${ok.map((t) => `<button class="btn btn-red cp-target" data-target="${t.id}" type="button">
        <img class="avatar" src="${c.avatar(t.id)}" alt="">${c.name(t.id)} ${purse(t.gold)}</button>`).join('')}</div>
      <button class="btn btn-small btn-dark" data-cancel type="button">ANNULER</button>
    </div>`;
  }

  const buttons = ACTS.map((a) => {
    let why = '';
    if (forced && a.id !== 'revolte') why = '10 PIÈCES : RÉVOLTE OBLIGATOIRE';
    else if (meP.gold < a.cost) why = `IL FAUT ${a.cost} OR`;
    else if (a.id === 'pillage' && !targets.some((t) => t.gold > 0)) why = 'PERSONNE N’A D’OR';
    const have = a.claim && hidden.includes(a.claim);
    const claim = a.claim
      ? `<span class="cp-tag ${have ? 'true' : 'bluff'}">${ROLE[a.claim].name} · ${have ? 'TU L’AS' : 'BLUFF'}</span>`
      : '<span class="cp-tag">SANS PERSONNAGE</span>';
    return `<button class="btn ${why ? '' : a.id === 'revolte' ? 'btn-red' : a.claim ? 'btn-blue' : 'btn-green'} cp-act" data-act="${a.id}" type="button" ${why ? 'disabled' : ''}>
      ${ico(a.claim ? `data-role="${a.claim}"` : `data-act="${a.id}"`)}
      <span class="cp-act-t"><b>${a.name}${a.cost ? ` <span class="cp-cost">-${a.cost} OR</span>` : ''}</b>
      ${claim}
      <small>${why || a.desc}</small></span>
    </button>`;
  }).join('');
  return `<div class="cp-panel">
    <p class="cp-ask">${forced ? '10 PIÈCES OU PLUS : TU DOIS LANCER UNE RÉVOLTE' : 'À TOI ! CHOISIS UNE ACTION'}</p>
    <div class="cp-actions">${buttons}</div>
  </div>`;
}

function reactionButtons(v, meP, c) {
  const pd = v.pending;
  if (!pd || !meP?.alive || !pd.waiting.includes(c.me)) return '';
  const hidden = meP.cards.filter((x) => !x.revealed).map((x) => x.role);
  if (v.phase === 'challenge' || v.phase === 'challengeBlock') {
    const who = v.phase === 'challenge' ? pd.actor : pd.block.pid;
    const role = v.phase === 'challenge' ? pd.claim : pd.block.role;
    return `<div class="cp-react">
      <button class="btn btn-red cp-accuse" data-challenge type="button">CONTESTER<small>${c.name(who)} N’A PAS DE ${ROLE[role].name}</small></button>
      <button class="btn btn-dark" data-pass type="button">LAISSER PASSER</button>
    </div>`;
  }
  if (v.phase === 'block') {
    return `<div class="cp-react">
      ${BLOCK_ROLES[pd.action].map((r) => `<button class="btn btn-yellow cp-blockbtn" data-block="${r}" type="button">${ico(`data-role="${r}"`)}<span>CONTRER : ${ROLE[r].name}
        <small class="${hidden.includes(r) ? 'true' : 'bluff'}">${hidden.includes(r) ? 'TU L’AS' : 'BLUFF'}</small></span></button>`).join('')}
      <button class="btn btn-dark" data-pass type="button">LAISSER PASSER</button>
    </div>`;
  }
  return '';
}

function waitingList(v, c) {
  const pd = v.pending;
  if (!pd || !['challenge', 'block', 'challengeBlock'].includes(v.phase)) return '';
  const all = [...pd.passed.filter((id) => v.players.find((p) => p.id === id)?.alive), ...pd.waiting];
  return `<div class="cp-waiting">
    <span class="cp-wlabel">RÉPONSES ${all.length - pd.waiting.length}/${all.length}</span>
    ${all.map((id) => `<span class="cp-w ${pd.waiting.includes(id) ? 'wait' : 'ok'}">${pd.waiting.includes(id) ? '…' : '✓'} ${c.name(id)}${c.online(id) ? '' : ' (ZZZ)'}</span>`).join('')}
  </div>`;
}

const HELP = () => `<div class="panel cp-help">
  <h2>AIDE-MÉMOIRE</h2>
  <table>
    <tr><th></th><th>ACTION</th><th>CONTRE</th></tr>
    ${ROLES.map((r) => `<tr><td class="cp-help-role">${ico(`data-role="${r}"`)}${ROLE[r].name}</td><td>${ROLE[r].act}</td><td>${ROLE[r].counter}</td></tr>`).join('')}
    <tr><td class="cp-help-role">${ico('data-act="collecte"')}TOUS</td><td>REVENU +1 · COLLECTE +2 · RÉVOLTE (7 OR)</td><td>-</td></tr>
  </table>
  <p class="muted tiny">TOUT LE MONDE PEUT BLUFFER. CONTESTER ÉCHOUÉ = TU PERDS UNE INFLUENCE.</p>
</div>`;

// ---------------------------------------------------------------------------
// Rendu principal
// ---------------------------------------------------------------------------
function render(root, c) {
  const v = c.view;
  const meP = v.players.find((p) => p.id === c.me);
  const i = v.players.findIndex((p) => p.id === c.me);
  const others = i < 0 ? v.players : [...v.players.slice(i + 1), ...v.players.slice(0, i)];
  const pd = v.pending;
  const myTurn = v.phase === 'action' && v.turn === c.me;
  if (!myTurn) picked = null;
  if (c.demo) derive(v, c);

  // la nuit se fait orageuse à mesure que les influences tombent
  const total = v.players.reduce((s, p) => s + p.cards.length, 0);
  const lost = v.players.reduce((s, p) => s + p.cards.filter((x) => x.revealed).length, 0);
  c.scene.param('storm', total > 2 ? P.clamp(lost / (total - 2)) : 0);

  // échange : nouvelle sélection à chaque transmutation
  const exKey = v.phase === 'exchange' && v.options ? JSON.stringify(v.options) : null;
  if (exKey !== exchangeKey) { exchangeKey = exKey; keepSel = []; }

  // signal sonore quand on attend ma décision
  const need = (myTurn || (pd?.waiting.includes(c.me)) || (v.phase === 'lose' && v.loser === c.me) || (v.phase === 'exchange' && pd?.actor === c.me))
    ? `${v.phase}:${v.turn}:${pd?.stage}:${pd?.passed.length}` : null;
  if (need && need !== lastNeedKey && lastNeedKey !== null && !c.demo) c.sfx.turn();
  lastNeedKey = need || '';

  // bandeau central
  let main;
  if (v.phase === 'over') main = v.winners?.length ? `${v.winners.map((w) => c.name(w)).join(', ')} RÈGNE SUR LA COUR !` : 'FIN DU COMPLOT';
  else if (v.phase === 'action') main = myTurn ? 'À TOI DE JOUER !' : `${c.name(v.turn)} CHOISIT UNE ACTION…`;
  else main = '';
  const sub = v.phase === 'action'
    ? (myTurn ? 'CHOISIS UNE ACTION CI-DESSOUS. TU PEUX BLUFFER SUR TES PERSONNAGES.' : 'ATTENDS SON ANNONCE : TU POURRAS PEUT-ÊTRE LA CONTESTER.')
    : v.phase === 'over' ? 'TOUTES LES CARTES SONT RETOURNÉES.' : stageText(v, c);
  const absents = c.seated && v.phase !== 'over' ? awaited(v).filter((id) => id && !c.online(id)) : [];

  // zone de décision personnelle
  let controls = '';
  if (meP && meP.alive && myTurn) controls = actionPanel(v, meP, c);
  else if (v.phase === 'exchange' && v.options) {
    controls = `<div class="cp-panel cp-exchange">
      <p class="cp-ask">GARDE ${pd.keep} CARTE${pd.keep > 1 ? 'S' : ''} (${keepSel.length}/${pd.keep}). LES AUTRES RETOURNENT DANS LA PIOCHE.</p>
      <div class="hand cp-hand">${v.options.map((r, k) => figure(r, { tag: 'button', pick: true, sel: keepSel.includes(k), data: `data-keep="${k}"`, title: `GARDER : ${ROLE[r].name}` })).join('')}</div>
      <button class="btn btn-big btn-green" data-exchange type="button" ${keepSel.length === pd.keep ? '' : 'disabled'}>GARDER CES CARTES</button>
    </div>`;
  }

  const loseMine = v.phase === 'lose' && v.loser === c.me;
  const myCards = meP ? meP.cards.map((card, k) => {
    const anim = cardAnim(c.me, k, card);
    return loseMine && !card.revealed
      ? figure(card.role, { tag: 'button', pick: true, data: `data-lose="${k}"`, title: `RÉVÉLER : ${ROLE[card.role].name}`, anim })
      : figure(card.role, { revealed: card.revealed, anim });
  }).join('') : '';

  const deck = `<div class="cp-deck" title="PIOCHE : ${v.deckCount} CARTE${v.deckCount > 1 ? 'S' : ''}">
    ${v.deckCount ? backCard({ small: false, label: String(v.deckCount) }) : '<div class="card empty"></div>'}<small>PIOCHE</small></div>`;
  const center = v.phase === 'action' || v.phase === 'over'
    ? `<div class="cp-throne ${v.phase === 'over' ? 'win' : ''}">${(v.phase === 'over' ? v.winners || [] : [v.turn]).map((pid) => `<img class="avatar" src="${c.avatar(pid)}" alt="">`).join('')}</div>`
    : decree(v, c);

  root.innerHTML = `
    <div class="g-head cp-head">
      <span class="round-label">LA COUR DU COMPLOT</span>
      <span class="cp-count">PIOCHE ${v.deckCount} · EN JEU ${v.players.filter((p) => p.alive).length}/${v.players.length}</span>
    </div>
    <div class="seats cp-seats">${others.map((p) => seat(p, v, c)).join('')}</div>
    <div class="felt cp-felt cp-ph-${v.phase}">
      ${deck}
      <div class="cp-stage">
        ${center}
        ${main ? `<div class="cp-main">${main}</div>` : ''}
        ${sub ? `<div class="cp-sub">${sub}</div>` : ''}
        ${waitingList(v, c)}
        ${reactionButtons(v, meP, c)}
        ${absents.length ? `<button class="btn btn-small btn-dark" data-afk type="button">ABSENT${absents.length > 1 ? 'S' : ''} (${absents.map((id) => c.name(id)).join(', ')}) : JOUER POUR ${absents.length > 1 ? 'EUX' : 'LUI'}</button>` : ''}
      </div>
    </div>
    ${loseMine ? '<div class="status my-turn">CLIQUE SUR LA CARTE À RÉVÉLER (ELLE SERA PERDUE)</div>' : ''}
    ${controls}
    ${meP ? `<div class="my-zone cp-zone">
      <div class="seat cp-seat mine ${v.turn === c.me ? 'turn' : ''} ${meP.alive ? '' : 'dead'}" data-pid="${c.me}">
        <div class="seat-head">${c.chip(c.me)}</div>
        ${purse(meP.gold, goldMove(meP))}
        <span class="cp-inf-t">${meP.alive ? `${meP.influence} INFLUENCE${meP.influence > 1 ? 'S' : ''}` : 'ÉLIMINÉ'}</span>
      </div>
      <div class="hand cp-hand cp-mine">${myCards}</div>
      <p class="cp-secret">TES PERSONNAGES : TOI SEUL LES VOIS.</p>
    </div>` : '<p class="muted tiny center">TU REGARDES CETTE PARTIE.</p>'}
    <div class="cp-bottom">
      <div class="panel cp-log">
        <h2>CHRONIQUE DE LA COUR</h2>
        <ol>${v.log.slice(-10).reverse().map((e) => `<li class="${LOG_ICON[e.type] || ''}">${logLine(e, c)}</li>`).join('') || '<li class="muted">LA PARTIE COMMENCE.</li>'}</ol>
      </div>
      ${HELP()}
    </div>
  `;
  prevCards = new Map(v.players.map((p) => [p.id, p.cards.map((x) => [x.role, x.revealed])]));
  prevGold = new Map(v.players.map((p) => [p.id, p.gold]));

  for (const b of $$('[data-act]:not(.cp-ico)', root)) {
    b.addEventListener('click', () => {
      const a = ACT[b.dataset.act];
      c.sfx.click();
      if (a.target) {
        const ts = v.players.filter((p) => p.alive && p.id !== c.me && (a.id !== 'pillage' || p.gold > 0));
        if (ts.length === 1) { c.act({ type: 'action', action: a.id, target: ts[0].id }); return; }
        picked = a.id;
        render(root, c);
        return;
      }
      c.act({ type: 'action', action: a.id });
    });
  }
  for (const b of $$('[data-target]', root)) {
    b.addEventListener('click', () => { const a = picked; picked = null; c.act({ type: 'action', action: a, target: b.dataset.target }); });
  }
  $('[data-cancel]', root)?.addEventListener('click', () => { picked = null; c.sfx.click(); render(root, c); });
  $('[data-challenge]', root)?.addEventListener('click', () => c.act({ type: 'challenge' }));
  $('[data-pass]', root)?.addEventListener('click', () => c.act({ type: 'pass' }));
  for (const b of $$('[data-block]', root)) b.addEventListener('click', () => c.act({ type: 'block', role: b.dataset.block }));
  for (const b of $$('[data-lose]', root)) b.addEventListener('click', () => c.act({ type: 'lose', index: Number(b.dataset.lose) }));
  for (const b of $$('[data-keep]', root)) {
    b.addEventListener('click', () => {
      const k = Number(b.dataset.keep);
      if (keepSel.includes(k)) keepSel = keepSel.filter((x) => x !== k);
      else if (keepSel.length < pd.keep) keepSel = [...keepSel, k];
      else keepSel = [...keepSel.slice(1), k];
      c.sfx.click();
      render(root, c);
    });
  }
  $('[data-exchange]', root)?.addEventListener('click', () => c.act({ type: 'exchange', keep: keepSel }));
  $('[data-afk]', root)?.addEventListener('click', () => c.act({ type: 'afk' }));
}

// ---------------------------------------------------------------------------
// Effets
// ---------------------------------------------------------------------------
const seatEl = (pid) => $(`.cp-seat[data-pid="${pid}"]`);
const purseEl = (pid) => $(`.cp-seat[data-pid="${pid}"] .cp-gold`);
const cardsEl = (pid, c) => (pid === c.me ? $('.cp-mine') : $(`.cp-seat[data-pid="${pid}"] .cp-cards`)) || seatEl(pid);
const GOLDS = ['#ffd27a', '#c8902c', '#fff0b8'];

// Règles en vidéo : le lecteur n'appelle pas onEvents ; on retrouve les événements dans le journal
function derive(v, c) {
  const before = prevLog;
  prevLog = v.log.map((e) => JSON.stringify(e));
  if (!before) return;
  const now = prevLog;
  let add = null;
  for (let a = 0; a <= now.length; a++) {
    const keep = now.slice(0, now.length - a);
    const tail = before.slice(before.length - keep.length);
    if (keep.length <= before.length && keep.every((x, k) => x === tail[k])) { add = now.slice(now.length - a); break; }
  }
  if (add && add.length && add.length <= 5) play(add.map((s) => JSON.parse(s)), c);
}

function play(list, c) {
  const demo = c.demo;
  const lag = demo ? 650 : 70; // le temps que le nouvel écran (et, dans les règles, la caméra) soit en place
  const soon = (fn, ms = 0) => setTimeout(fn, lag + ms);
  const still = demo && /[?&]pause=1/.test(location.search);
  const fx = still ? null : c.fx;
  const burst = (el, o) => (demo ? c.burstOn(el, o) : c.fx.burstOn(el, o));
  const say = (t, ms) => { if (!demo) c.toast(t, ms); };
  for (const e of list) {
    switch (e.type) {
      case 'declare': {
        c.sfx.card();
        say(`${c.name(e.pid)} : ${ACT[e.action].name}${e.claim ? ` (${ROLE[e.claim].name})` : ''}${e.target ? ` SUR ${e.target === c.me ? 'TOI' : c.name(e.target)}` : ''}`, 2600);
        if (e.claim) c.scene.pulse('claim');
        if (e.target === c.me && (e.action === 'poison' || e.action === 'revolte' || e.action === 'pillage')) c.sfx.alert();
        soon(() => {
          const d = $('.cp-decree');
          if (d) fx?.ringOn(d, { color: '#ffd27a', r: 30, width: 2 });
          if (e.target) fx?.ringOn(seatEl(e.target) || $('.cp-zone .cp-seat'), { color: '#e8484e', r: 34, width: 2 });
        });
        break;
      }
      case 'challenge': {
        c.sfx.zap();
        setTimeout(() => c.sfx.thud(), 160);
        c.scene.pulse('lightning', { truth: e.truth });
        say(`${c.name(e.pid)} CONTESTE ${c.name(e.target)} : ${e.truth ? `${ROLE[e.role].name} MONTRÉ !` : 'BLUFF DÉMASQUÉ !'}`, 3200);
        if (fx) fx.flash('#d8d8ff', 220);
        soon(() => {
          const loser = e.truth ? e.pid : e.target;
          burst(seatEl(loser) || cardsEl(loser, c), { count: 34, speed: 2.6, colors: ['#d8d8ff', '#8a8ae0', '#ffffff'], shape: 'spark' });
          fx?.floatText(seatEl(e.target) || cardsEl(e.target, c), e.truth ? 'VÉRIDIQUE !' : 'BLUFF !', { color: e.truth ? '#9ad08a' : '#e8484e', size: 16 });
        });
        if (!demo && (e.pid === c.me || e.target === c.me)) c.fx.shake(2, 250);
        break;
      }
      case 'block':
        c.sfx.alert();
        say(`${c.name(e.pid)} CONTRE AVEC ${ROLE[e.role].name} !`, 2600);
        soon(() => {
          const s = seatEl(e.pid) || cardsEl(e.pid, c);
          fx?.ringOn(s, { color: '#dfe6f4', r: 30, width: 2 });
          fx?.floatText(s, 'CONTRE !', { color: '#dfe6f4', size: 14 });
        });
        break;
      case 'blocked':
        c.sfx.thud();
        say(`${ACT[e.action].name} CONTRÉ PAR ${c.name(e.pid)}`);
        soon(() => burst(seatEl(e.actor) || cardsEl(e.actor, c), { count: 16, speed: 1.4, colors: ['#6a6482', '#a8a2bc', '#3a3552'], shape: 'smoke', gravity: -0.02 }), 120);
        break;
      case 'lose':
        if (e.pid === c.me) { c.sfx.bad(); if (!demo) c.fx.shake(2, 300); } else c.sfx.flip();
        c.scene.pulse('bell');
        say(`${c.name(e.pid)} RÉVÈLE : ${ROLE[e.role].name}`);
        soon(() => {
          const el = $(`.cp-seat[data-pid="${e.pid}"] .cp-break`) || $('.cp-mine .cp-break') || cardsEl(e.pid, c);
          burst(el, { count: 26, speed: 2, colors: ['#8a8498', '#433e52', '#c8384a', '#f0e2bc'], shape: 'px' });
        }, 200);
        break;
      case 'eliminated':
        say(`${c.name(e.pid)} QUITTE LA COUR !`, 3000);
        c.scene.pulse('fall');
        if (e.pid === c.me) { c.sfx.bad(); if (!demo) c.fx.shake(4, 450); } else c.sfx.boom();
        soon(() => {
          const s = seatEl(e.pid) || cardsEl(e.pid, c);
          burst(s, { count: 40, speed: 2.4, colors: ['#3a3552', '#6a6482', '#9a1e30'], shape: 'smoke', gravity: -0.02 });
          fx?.floatText(s, 'ÉLIMINÉ', { color: '#e8484e', size: 16 });
        }, 300);
        break;
      case 'gain':
        if (e.pid === c.me || demo) c.sfx.coin();
        if (e.amount >= 3) c.scene.pulse('gold');
        soon(() => {
          const pz = purseEl(e.pid);
          burst(pz, { count: 6 + e.amount * 5, speed: 1.6, colors: GOLDS, shape: 'coin' });
          fx?.floatText(pz, `+${e.amount}`, { color: '#ffd27a', size: 14 });
        });
        break;
      case 'steal':
        c.sfx.coin();
        say(`${c.name(e.pid)} PILLE ${e.amount} OR À ${e.target === c.me ? 'TOI' : c.name(e.target)}`);
        soon(() => {
          const from = purseEl(e.target);
          const to = purseEl(e.pid);
          for (let k = 0; k < e.amount; k++) setTimeout(() => fx?.fly(from, to, { html: '<i class="cp-flycoin"></i>', ms: 420, scale: 1.2 }), k * 140);
          burst(from, { count: 12, speed: 1.8, colors: GOLDS, shape: 'coin' });
        });
        break;
      case 'hit':
        if (e.action === 'revolte') {
          c.sfx.boom();
          c.scene.pulse('revolt');
          if (!demo) c.fx.shake(3, 400);
          soon(() => burst(seatEl(e.target) || cardsEl(e.target, c), { count: 34, speed: 2.6, colors: ['#ff7428', '#ffd25a', '#b8281c'], shape: 'spark' }));
        } else {
          c.sfx.splash();
          c.scene.pulse('poison');
          soon(() => burst(seatEl(e.target) || cardsEl(e.target, c), { count: 26, speed: 1.6, colors: ['#5ad070', '#b4f08a', '#2e7a3e'], shape: 'bubble', gravity: -0.03 }));
        }
        break;
      case 'exchange':
        c.sfx.sparkle();
        say(`${c.name(e.pid)} A TRANSMUTÉ SES CARTES`);
        soon(() => burst($('.cp-deck'), { count: 26, speed: 2, colors: ['#5ae0e0', '#a8f8f8', '#ffd27a'], shape: 'star' }));
        break;
      case 'afk':
        say(`ABSENT : ${e.pids.map((p) => c.name(p)).join(', ')} (CHOIX AUTOMATIQUE)`);
        break;
      case 'over':
        c.scene.pulse('win');
        soon(() => {
          for (const w of e.winners) burst(seatEl(w) || $('.cp-zone .cp-seat'), { count: 40, speed: 2.6, colors: GOLDS, shape: 'coin' });
          if (!demo) c.fx.rain('coins', 1500);
        }, 200);
        break;
      default:
        break;
    }
  }
}

function onEvents(list, by, c) { play(list, c); }

// Tuile de l'accueil / du salon : deux personnages et un dos armorié
function tile() {
  return roleCard('empoisonneuse', { size: 'small' }) + backCard() + roleCard('garde', { size: 'small' });
}

export default { render, onEvents, reset, tile };
