/* PIXEL TABLE — interface du Yams. Thème : casino de bord de mer, années folles.
   Velours rouge capitonné et dorures Art déco, piste de dés en feutrine au rebord de bois verni et coins de laiton,
   dés en ivoire, plateau doré pour les dés gardés, gobelet de cuir, carnet de marque en papier ligné.
   Cadres, textures, dés, icônes et jetons sont dessinés par le code (defineTheme). Styles : /css/yams.css. */
import { $, $$, esc, CROWN_URL } from './core.js';
import { defineTheme } from './theme.js';
import * as P from './pix.js';

const CATS = ['n1', 'n2', 'n3', 'n4', 'n5', 'n6', 'brelan', 'carre', 'full', 'petite', 'grande', 'yams', 'chance'];
const UPPER = CATS.slice(0, 6);
const LABELS = {
  n1: 'AS (1)', n2: 'DEUX', n3: 'TROIS', n4: 'QUATRE', n5: 'CINQ', n6: 'SIX',
  brelan: 'BRELAN', carre: 'CARRÉ', full: 'FULL', petite: 'P. SUITE', grande: 'G. SUITE', yams: 'YAMS', chance: 'CHANCE',
};
const HINTS = {
  n1: 'SOMME DES 1', n2: 'SOMME DES 2', n3: 'SOMME DES 3', n4: 'SOMME DES 4', n5: 'SOMME DES 5', n6: 'SOMME DES 6',
  brelan: '3 DÉS IDENTIQUES : SOMME DES 5 DÉS', carre: '4 DÉS IDENTIQUES : SOMME DES 5 DÉS', full: 'BRELAN + PAIRE : 25',
  petite: '4 DÉS QUI SE SUIVENT : 30', grande: '5 DÉS QUI SE SUIVENT : 40', yams: '5 DÉS IDENTIQUES : 50', chance: 'SOMME DES 5 DÉS',
};

// ---------------------------------------------------------------------------
// Thème : dés en ivoire, icônes des combinaisons, jetons, gobelet, cadres et textures
// ---------------------------------------------------------------------------
const K = '#1c0d22'; // encre des contours
const IV = { hi: '#fffdf2', a: '#f6ecd0', b: '#e6d6ac', c: '#b39a66', d: '#8f7a4c' }; // ivoire
const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };

// un point creusé dans l'ivoire : ombre en haut à gauche, reflet au fond, lèvre éclairée en bas à droite
function pip(g, x, y) {
  P.rect(g, x + 1, y, 2, 4, '#2a1a2e');
  P.rect(g, x, y + 1, 4, 2, '#2a1a2e');
  P.rect(g, x + 1, y, 2, 1, '#0e0612');
  P.px(g, x, y + 1, '#0e0612');
  P.px(g, x + 2, y + 2, '#7a5a86');
  P.rect(g, x + 1, y + 4, 2, 1, IV.hi);
  P.rect(g, x + 4, y + 1, 1, 2, IV.hi);
}

// Dé en ivoire vu de trois quarts : face du dessus (22×19) et tranche (3 px). L'as porte un gros point rouge.
function dieFace(v) {
  const [c, g] = P.mk(22, 23);
  P.rect(g, 2, 0, 18, 23, K);
  P.rect(g, 1, 1, 20, 21, K);
  P.rect(g, 0, 2, 22, 19, K);
  P.rect(g, 1, 19, 20, 2, IV.c); // la tranche
  P.rect(g, 2, 21, 18, 1, IV.d);
  P.rect(g, 14, 20, 7, 1, IV.d);
  P.rect(g, 2, 1, 18, 18, IV.a); // le dessus
  P.rect(g, 1, 2, 20, 16, IV.a);
  P.veil(g, 2, 2, 18, 16, IV.b, (x, y) => (x + y - 22) / 26);
  P.rect(g, 2, 1, 18, 1, IV.hi); // arêtes : lumière en haut à gauche, ombre en bas à droite
  P.rect(g, 1, 2, 1, 16, IV.hi);
  P.rect(g, 2, 18, 18, 1, IV.b);
  P.rect(g, 20, 2, 1, 16, IV.b);
  P.rect(g, 3, 3, 2, 1, '#ffffff');
  P.px(g, 3, 4, '#ffffff');
  if (v === 1) {
    P.rect(g, 9, 7, 4, 6, '#c0283a');
    P.rect(g, 8, 8, 6, 4, '#c0283a');
    P.rect(g, 9, 7, 4, 1, '#7a1024');
    P.rect(g, 8, 8, 1, 3, '#7a1024');
    P.px(g, 9, 8, '#7a1024');
    P.rect(g, 11, 10, 2, 2, '#ff8a9a');
    P.rect(g, 9, 13, 4, 1, IV.hi);
    P.rect(g, 14, 8, 1, 4, IV.hi);
  } else {
    for (const k of PIPS[v]) pip(g, [3, 9, 15][k % 3], [3, 8, 13][(k / 3) | 0]);
  }
  return c;
}

// la place d'un dé sur la piste : un carré tracé à la craie
function chalk() {
  const [c, g] = P.mk(22, 23);
  const col = 'rgba(214,245,224,.5)';
  P.rect(g, 2, 2, 18, 18, 'rgba(0,0,0,.14)');
  for (let i = 4; i < 18; i += 4) {
    P.rect(g, i, 1, 2, 1, col);
    P.rect(g, i, 20, 2, 1, col);
    P.rect(g, 1, i, 1, 2, col);
    P.rect(g, 20, i, 1, 2, col);
  }
  return c;
}

// petits dés des icônes : 5×5 (face 3×3) et 9×9 (face 7×7)
function mini(g, x, y, v, body = IV.a, pc = '#2a1a2e') {
  P.rect(g, x, y, 5, 5, K);
  P.rect(g, x + 1, y + 1, 3, 3, body);
  for (const k of PIPS[v]) P.px(g, x + 1 + (k % 3), y + 1 + ((k / 3) | 0), pc);
}
function midi(g, x, y, v, cols = [IV.a, IV.hi, IV.c, '#2a1a2e']) {
  P.rect(g, x + 1, y, 7, 9, K);
  P.rect(g, x, y + 1, 9, 7, K);
  P.rect(g, x + 1, y + 1, 7, 7, cols[0]);
  P.rect(g, x + 1, y + 1, 7, 1, cols[1]);
  P.rect(g, x + 1, y + 1, 1, 7, cols[1]);
  P.rect(g, x + 1, y + 7, 7, 1, cols[2]);
  P.rect(g, x + 7, y + 1, 1, 7, cols[2]);
  for (const k of PIPS[v]) P.px(g, x + 2 + (k % 3) * 2, y + 2 + ((k / 3) | 0) * 2, cols[3]);
}

// Icône d'une ligne du carnet (21×11) : la combinaison, montrée avec de vrais petits dés
function icon(k) {
  const [c, g] = P.mk(21, 11);
  if (/^n\d$/.test(k)) midi(g, 6, 1, Number(k[1]));
  else if (k === 'brelan') for (let i = 0; i < 3; i++) mini(g, 3 + i * 5, 3, 5);
  else if (k === 'carre') for (let i = 0; i < 4; i++) mini(g, 5 + (i % 2) * 6, (i >> 1) * 6, 4);
  else if (k === 'full') {
    for (let i = 0; i < 3; i++) mini(g, 3 + i * 5, 0, 3);
    for (let i = 0; i < 2; i++) mini(g, 5 + i * 6, 6, 2, '#d2263c', '#fff3c4');
  } else if (k === 'petite') for (let i = 0; i < 4; i++) mini(g, 2 + i * 4, 6 - i, i + 1);
  else if (k === 'grande') for (let i = 0; i < 5; i++) mini(g, i * 4, 6 - i, i + 2);
  else if (k === 'yams') {
    midi(g, 6, 1, 5, ['#ffcd75', '#fff3c4', '#c98a2b', '#7a1024']);
    for (const [x, y] of [[2, 3], [18, 7]]) { P.rect(g, x - 1, y, 3, 1, '#c98a2b'); P.rect(g, x, y - 1, 1, 3, '#c98a2b'); P.px(g, x, y, '#ffcd75'); }
    P.px(g, 17, 2, '#c98a2b');
    P.px(g, 3, 8, '#c98a2b');
  } else if (k === 'sub') {
    mini(g, 2, 3, 1);
    P.rect(g, 9, 5, 3, 1, K);
    mini(g, 14, 3, 6);
  } else {
    const [s, sg] = P.mk(19, 9);
    if (k === 'chance') { // trèfle à quatre feuilles
      for (const [x, y] of [[7, 2], [11, 2], [7, 6], [11, 6]]) { P.disc(sg, x, y, 2, '#38b764'); P.px(sg, x - 1, y - 1, '#a7f070'); P.px(sg, x + 1, y + 1, '#1d6b4a'); }
      P.rect(sg, 9, 3, 1, 3, '#1d6b4a');
      P.rect(sg, 8, 4, 3, 1, '#1d6b4a');
      P.px(sg, 13, 7, '#1d6b4a');
      P.rect(sg, 14, 8, 2, 1, '#1d6b4a');
    } else if (k === 'bonus') { // pièce d'or
      P.disc(sg, 9, 4, 4, '#e0a030');
      P.disc(sg, 9, 4, 3, '#ffcd75');
      P.rect(sg, 7, 2, 2, 1, '#fff3c4');
      P.rect(sg, 8, 4, 3, 1, '#8a5a1e');
      P.rect(sg, 9, 3, 1, 3, '#8a5a1e');
    } else { // total : couronne
      sg.drawImage(P.spr(['y...y...y', 'yy.yyy.yy', 'yyyyyyyyy', 'yryyyyyby', 'ooooooooo'], { y: '#ffcd75', r: '#d2263c', b: '#41a6f6', o: '#c98a2b' }), 5, 2);
    }
    g.drawImage(P.outline(s, K), 0, 0);
  }
  return c;
}

// pile de jetons : c = [couleur, dessus clair, ombre, inserts]
function chipStack(g, x, bottom, n, c) {
  const top = bottom - n * 3;
  P.rect(g, x, top - 2, 13, n * 3 + 2, K);
  for (let j = 0; j < n; j++) {
    const y = top + j * 3;
    P.rect(g, x + 1, y, 11, 1, c[0]);
    P.rect(g, x + 1, y + 1, 11, 1, c[2]);
    for (let k = 1 + (j % 2) * 2; k < 10; k += 4) P.rect(g, x + 1 + k, y, 2, 2, c[3]);
  }
  P.rect(g, x + 1, top - 1, 11, 1, c[0]);
  P.ellipse(g, x + 6, top - 2, 6, 2, K);
  P.ellipse(g, x + 6, top - 2, 5, 1, c[1]);
  P.rect(g, x + 5, top - 2, 3, 1, c[0]);
  P.px(g, x + 2, top - 2, c[3]);
  P.px(g, x + 10, top - 2, c[3]);
  P.px(g, x + 6, top - 3, c[3]);
  P.px(g, x + 6, top - 1, c[3]);
}
const CHIP = {
  red: ['#d2263c', '#ff8a96', '#8a1024', '#fff3c4'],
  green: ['#2a8a5e', '#7ad0a0', '#165238', '#fff3c4'],
  gold: ['#e0a030', '#ffe9a8', '#8a5a1e', '#b0203a'],
  black: ['#3a2a4a', '#6a5a80', '#1c0d22', '#ffcd75'],
};
function chips(list, w, h) {
  const [c, g] = P.mk(w, h);
  for (const [x, n, col] of list) chipStack(g, x, h, n, CHIP[col]);
  return c;
}

// gobelet de cuir, bord doré ; plein : deux dés dépassent
function cup(full) {
  const [c, g] = P.mk(21, 25);
  for (let y = 3; y <= 23; y++) {
    const hw = Math.round(9 - (y - 3) * 0.11);
    P.rect(g, 10 - hw, y, hw * 2 + 1, 1, '#8a1830');
    P.rect(g, 10 - hw, y, 2, 1, '#c0283a');
    if (y % 2) P.px(g, 12 - hw, y, '#c0283a');
    P.rect(g, 8 + hw, y, 3, 1, '#5a0c1c');
    if (y % 2) P.px(g, 7 + hw, y, '#5a0c1c');
  }
  for (const y of [8, 19]) {
    const hw = Math.round(9 - (y - 3) * 0.11);
    P.rect(g, 10 - hw, y, hw * 2 + 1, 1, '#e0a030');
    P.rect(g, 10 - hw, y, 3, 1, '#ffe9a8');
  }
  for (let x = 5; x < 16; x += 2) P.px(g, x, 21, '#fff3c4'); // surpiqûres
  P.rect(g, 3, 23, 15, 2, '#5a0c1c');
  P.rect(g, 3, 24, 15, 1, '#3a0610');
  P.ellipse(g, 10, 3, 9, 2, '#e0a030');
  P.ellipse(g, 10, 3, 8, 1, '#2a0610');
  P.rect(g, 4, 1, 5, 1, '#ffe9a8');
  if (full) {
    P.rect(g, 5, 0, 5, 4, IV.a);
    P.rect(g, 5, 0, 5, 1, IV.hi);
    P.rect(g, 9, 0, 1, 4, IV.c);
    P.px(g, 7, 2, '#2a1a2e');
    P.rect(g, 11, 1, 5, 3, IV.b);
    P.px(g, 12, 2, '#2a1a2e');
    P.px(g, 14, 2, '#2a1a2e');
    P.rect(g, 2, 4, 17, 1, '#e0a030');
    P.rect(g, 4, 5, 13, 1, '#c98a2b');
  }
  return P.outline(c, K);
}

const LAMP = ['..yyy..', '.ywwyy.', 'ywwyyyy', 'yyyyyyo', 'yyyyyoo', '.yyyoo.', '..ooo..', '..ggg..', '..ddd..', '..ggg..'];
const lamp = (on) => P.outline(P.spr(LAMP, on
  ? { y: '#ffcd75', w: '#fffdf2', o: '#ef9a4a', g: '#c8d0dc', d: '#7a8296' }
  : { y: '#5a3040', w: '#7a4a58', o: '#3a1c28', g: '#8a90a0', d: '#5a6070' }), K);

// velours capitonné : losanges rembourrés, un clou doré à chaque nœud
function velvet() {
  const S = 24;
  const [c, g] = P.mk(S, S);
  P.paint(g, 0, 0, S, S, (x, y) => {
    const u = (x + y) % S;
    const v = (x - y + S * 4) % S;
    if (u === 0 || v === 0) return '#520c1b'; // coutures
    const b = u < 12 ? (7 - u) / 7 : -(u - 17) / 7; // le coussin prend la lumière en haut à gauche
    if (b > P.bayer(x, y)) return b > 0.75 ? '#7d1a30' : '#731427';
    if (-b > P.bayer(x, y)) return '#5e0f20';
    return v === 1 || v === S - 1 ? '#621022' : '#6a1124';
  });
  for (const [x, y] of [[0, 0], [12, 12]]) {
    for (const [dx, dy, col] of [[-1, -1, '#9a3a48'], [0, -1, '#3a0612'], [-1, 0, '#3a0612'], [0, 0, '#2c040c']]) P.px(g, (x + dx + S) % S, (y + dy + S) % S, col);
  }
  return c;
}

// feutrine verte, semée de petits éventails
function feltTex() {
  const c = P.tex.felt(48, 48, { colors: ['#1f6e4c', '#1a6042', '#2a8058'], seed: 5, density: 0.14 });
  const g = c.getContext('2d');
  for (const [x, y] of [[12, 12], [36, 36]]) {
    P.rect(g, x - 2, y, 5, 1, '#2f8a60');
    P.rect(g, x - 1, y - 1, 3, 1, '#2f8a60');
    P.px(g, x, y - 2, '#2f8a60');
    P.rect(g, x - 1, y + 1, 3, 1, '#165238');
  }
  return c;
}

function pencil() {
  const [c, g] = P.mk(35, 5);
  P.rect(g, 0, 0, 4, 5, '#ff8aa0');
  P.rect(g, 4, 0, 3, 5, '#c8d0dc');
  P.rect(g, 5, 0, 1, 5, '#8a92a6');
  P.rect(g, 7, 0, 22, 5, '#ffcd75');
  P.rect(g, 7, 0, 22, 1, '#fff3c4');
  P.rect(g, 7, 3, 22, 1, '#e0a040');
  P.rect(g, 7, 4, 22, 1, '#c98a2b');
  P.rect(g, 29, 0, 2, 5, '#f2d9a8');
  P.rect(g, 31, 1, 2, 3, '#f2d9a8');
  P.rect(g, 33, 2, 2, 1, '#2a1a2e');
  return P.outline(c, K);
}

defineTheme('yams', (t) => {
  const vars = {};
  for (let v = 1; v <= 6; v++) vars[`--ym-f${v}`] = t.img(dieFace(v), 3);
  vars['--ym-f0'] = t.img(chalk(), 3);
  vars['--ym-cup'] = t.img(cup(true), 3);
  vars['--ym-cup2'] = t.img(cup(false), 3);
  vars['--ym-lamp'] = t.img(lamp(true), 2);
  vars['--ym-lamp-off'] = t.img(lamp(false), 2);
  vars['--ym-chips-a'] = t.img(chips([[0, 5, 'red'], [15, 3, 'green']], 28, 20), 3);
  vars['--ym-chips-b'] = t.img(chips([[0, 4, 'gold'], [15, 2, 'black']], 28, 17), 3);
  vars['--ym-pencil'] = t.img(pencil(), 3);
  vars['--ym-cross'] = t.img(P.spr(['rr.....rr', 'rrr...rrr', '.rrr.rrr.', '..rrrrr..', '...rrr...', '..rrrrr..', '.rrr.rrr.', 'rrr...rrr', 'rr.....rr'], { r: '#d2263c' }), 2);
  vars['--ym-rings'] = t.img(P.spr(['..hm....', '..hm....', '..hm....', '..hm....', '.kkkk...', '.kkkk...', '........'], { h: '#eef2f8', m: '#8a92a6', k: '#3a2230' }), 3);
  const css = [...CATS, 'sub', 'bonus', 'total'].map((k) => `.ym-ico[data-ico="${k}"]{background-image:${t.img(icon(k), 2)}}`);
  const gilt = (g, S, B, hi, mid, lo, stud) => {
    for (const [x, y] of [[0, 0], [S - B, 0], [0, S - B], [S - B, S - B]]) {
      P.rect(g, x, y, B, B, K);
      P.rect(g, x + 1, y + 1, B - 2, B - 2, mid);
      P.rect(g, x + 1, y + 1, B - 2, 1, hi);
      P.rect(g, x + 1, y + 1, 1, B - 2, hi);
      P.rect(g, x + 1, y + B - 2, B - 2, 1, lo);
      P.rect(g, x + B - 2, y + 1, 1, B - 2, lo);
      P.rect(g, x + (B >> 1) - (B % 2 ? 0 : 1), y + (B >> 1) - (B % 2 ? 0 : 1), B % 2 ? 1 : 2, B % 2 ? 1 : 2, stud);
    }
  };
  return {
    // dorure Art déco : double filet d'or sur fond grenat, cabochons de rubis aux angles
    frame: t.frame([K, ['#fff3c4', '#b07a22'], '#7a0f24', ['#ffcd75', '#8a5a1e'], K], { corner: (g, S, B) => gilt(g, S, B, '#fff3c4', '#ffcd75', '#8a5a1e', '#b0203a') }),
    frame2: t.frame([K, ['#e8b860', '#8a5a1e'], K], { round: 1 }),
    frame3: t.frame([K, ['#fff3d4', '#ef7d57'], ['#ffcd75', '#b13e53']], { round: 1 }),
    // rebord de la piste : bois verni, coins de laiton rivetés
    'felt-frame': t.frame([K, ['#d08040', '#5a2a12'], '#9a5226', '#7a3c18', ['#4a200c', '#b06a30'], K], { corner: (g, S, B) => gilt(g, S, B, '#fff3c4', '#e0b050', '#8a5a1e', '#6a4212') }),
    'ym-tray': t.frame([K, ['#fff3c4', '#b07a22'], ['#8a5a1e', '#ffcd75']]),
    'ym-book': t.frame([K, ['#a05a30', '#4a2212'], '#6e3a1c', K], { round: 1 }),
    tex: velvet(),
    tex2: P.tex.speckle(32, 32, '#470b18', ['#3c0814', '#52101f'], 0.1, 3),
    felt: feltTex(),
    'ym-paper': P.tex.speckle(32, 32, '#f4e8c8', ['#eadcb6', '#fbf4de'], 0.06, 5),
    vars,
    css: css.join('\n'),
  };
});

// ---------------------------------------------------------------------------
// État local
// ---------------------------------------------------------------------------
const ROLL_MS = 760; // durée de l'animation d'un dé qui roule (voir yams.css)
let keep = [false, false, false, false, false];
let turnKey = null;
let lastLeft = null; // lancers restants au rendu précédent
let roll = null; // { at, kept } : dernier lancer, pour faire rouler les dés
let stamp = null; // { key: 'pid:case', at } : case qu'on vient de remplir (coup de tampon)
let justKept = -1; // dé qu'on vient de poser sur le plateau ou de remettre en jeu
let prev = null; // vue précédente (lecteur de règles : on en déduit les événements)
let rootEl = null;
const q = (sel) => (rootEl && rootEl.isConnected ? $(sel, rootEl) : null);

function render(root, c) {
  const v = c.view;
  rootEl = root;
  if (c.demo) derive(v, c);
  prev = c.demo ? v : null;

  const current = v.players.find((p) => p.id === v.turn);
  const myTurn = v.turn === c.me && v.phase === 'play';
  const rolled = v.dice != null;
  const key = `${v.turn}:${current?.filled}`;
  if (key !== turnKey) {
    if (myTurn && turnKey !== null) c.sfx.turn();
    turnKey = key;
    // en cours de tour (page rechargée, règles en vidéo) : on retrouve les dés déjà gardés
    keep = myTurn && rolled ? v.kept.map(Boolean) : [false, false, false, false, false];
    justKept = -1;
  } else if (myTurn && rolled && lastLeft !== null && v.rollsLeft < lastLeft) {
    keep = v.kept.map(Boolean); // après un lancer : les dés gardés sont ceux que le serveur a retenus
  }
  lastLeft = v.rollsLeft;
  const canKeep = myTurn && rolled && v.rollsLeft > 0;
  const canRoll = myTurn && v.rollsLeft > 0 && !(rolled && keep.every(Boolean));
  const now = performance.now();
  const since = roll ? now - roll.at : Infinity;
  const rolling = rolled && since < ROLL_MS + 260;
  // la ville s'illumine au fil de la partie
  c.scene.param('progress', v.players.reduce((n, p) => n + p.filled, 0) / (13 * v.players.length));

  const dice = (v.dice || [0, 0, 0, 0, 0]).map((d, i) => {
    const kept = rolled && (myTurn ? keep[i] : v.kept[i]);
    const anim = rolling && !roll.kept[i];
    const tag = canKeep ? 'button' : 'div';
    const style = `--f:var(--ym-f${d});--i:${i}${anim ? `;animation-delay:${Math.round(i * 45 - since)}ms` : ''}`;
    return `<div class="ym-slot ${kept ? 'kept' : ''}">
      <${tag} class="ym-die ${d ? '' : 'blank'} ${anim ? 'rolling' : ''} ${justKept === i ? 'just' : ''}" data-i="${i}" data-v="${d}" style="${style}"
        ${tag === 'button' ? `type="button" aria-pressed="${kept}" title="${kept ? 'REMETTRE CE DÉ EN JEU' : 'GARDER CE DÉ'}"` : 'role="img"'}
        aria-label="${d ? 'dé ' + d : 'dé'}${kept ? ' (gardé)' : ''}"></${tag}>
    </div>`;
  }).join('');
  justKept = -1;

  let msg;
  if (v.phase !== 'play') msg = 'PARTIE TERMINÉE';
  else if (myTurn) msg = !rolled ? 'À TOI : LANCE LES DÉS !' : v.rollsLeft ? 'GARDE DES DÉS ET RELANCE, OU CHOISIS UNE CASE' : 'CHOISIS UNE CASE';
  else msg = `${c.name(v.turn)} JOUE (TOUR ${Math.min(13, (current?.filled ?? 0) + 1)}/13)`;

  const left = v.phase === 'play' ? v.rollsLeft : 0;
  const leftTxt = `${left} LANCER${left > 1 ? 'S' : ''} RESTANT${left > 1 ? 'S' : ''}`;
  const cols = v.players;
  const mine = (p) => (p.id === c.me ? 'me' : '');
  const cell = (p, k) => {
    const val = p.sheet[k];
    const id = `${p.id}:${k}`;
    if (val != null) {
      const fresh = stamp && stamp.key === id && now - stamp.at < 1500;
      return `<td class="filled ${val === 0 ? 'zero' : ''} ${fresh ? 'fresh' : ''} ${mine(p)}" data-cell="${id}"><b ${fresh ? `style="animation-delay:${Math.round(stamp.at - now)}ms"` : ''}>${val}</b></td>`;
    }
    if (p.id === v.turn && v.preview && k in v.preview) {
      const pv = v.preview[k];
      return myTurn
        ? `<td class="pick ${mine(p)}" data-cell="${id}"><button class="ym-pick ${pv ? '' : 'zero'}" type="button" data-cat="${k}" title="${HINTS[k]}" aria-label="${LABELS[k]} : INSCRIRE ${pv}">${pv}</button></td>`
        : `<td class="ghost ${mine(p)}" data-cell="${id}">${pv}</td>`;
    }
    return `<td class="${mine(p)}" data-cell="${id}"></td>`;
  };
  const label = (ico, text) => `<span class="ym-lab"><i class="ym-ico" data-ico="${ico}" aria-hidden="true"></i>${text}</span>`;
  const row = (k) => `<tr data-row="${k}"><th scope="row" title="${HINTS[k]}">${label(k, LABELS[k])}</th>${cols.map((p) => cell(p, k)).join('')}</tr>`;
  const sub = `<tr class="sum ym-sub"><th scope="row" title="TOTAL DES CASES AS À SIX">${label('sub', 'SOUS-TOTAL')}</th>${cols.map((p) => `<td class="${mine(p)}" data-sub="${p.id}">
      <span class="ym-gauge ${p.bonus ? 'full' : ''}"><i style="width:${Math.min(100, Math.round((p.upper / 63) * 100))}%"></i></span><b>${p.upper}</b><small>/63</small></td>`).join('')}</tr>`;
  const bonus = `<tr class="sum bonus"><th scope="row" title="35 POINTS SI LE SOUS-TOTAL ATTEINT 63">${label('bonus', 'BONUS')}</th>${cols.map((p) => `<td class="${p.bonus ? 'got' : ''} ${mine(p)}" data-bonus="${p.id}">${p.bonus ? '+35' : '-'}</td>`).join('')}</tr>`;
  const total = `<tr class="sum total"><th scope="row">${label('total', 'TOTAL')}</th>${cols.map((p) => {
    const win = v.winners && v.winners.includes(p.id);
    return `<td class="${win ? 'win' : ''} ${mine(p)}" data-total="${p.id}">${win ? `<img class="ym-crown" src="${CROWN_URL}" alt="vainqueur">` : ''}${p.total}</td>`;
  }).join('')}</tr>`;

  root.innerHTML = `<div class="ym">
    <div class="g-head">
      <span class="round-label">YAMS · ${v.phase === 'play' ? `TOUR ${Math.min(13, (current?.filled ?? 0) + 1)}/13` : 'PARTIE TERMINÉE'}</span>
      <span class="muted tiny">${myTurn && rolled ? leftTxt : ''}</span>
    </div>
    <div class="felt yams-felt">
      <div class="ym-piste">
        <div class="ym-tray" aria-hidden="true"></div>
        <div class="ym-dice">${dice}</div>
      </div>
      <div class="ym-side">
        <div class="ym-top">
          <div class="ym-lamps" role="img" aria-label="${leftTxt}" title="${leftTxt}"><span>LANCERS</span>${[0, 1, 2].map((k) => `<i class="${k < left ? 'on' : ''}"></i>`).join('')}</div>
          <i class="ym-cup ${rolled ? 'empty' : ''} ${canRoll && !rolled ? 'ready' : ''}" aria-hidden="true"></i>
        </div>
        ${myTurn
    ? `<button class="btn btn-big ym-roll" type="button" data-roll ${canRoll ? '' : 'disabled'}>${rolled ? `RELANCER (${v.rollsLeft})` : 'LANCER !'}</button>`
    : '<i class="ym-chips ym-chips-a" aria-hidden="true"></i>'}
        ${canKeep ? '<p class="ym-hint tiny">CLIQUE SUR UN DÉ POUR LE GARDER</p>' : ''}
      </div>
    </div>
    <div class="status ${myTurn ? 'my-turn' : ''}">${msg}</div>
    <div class="ym-book">
      <div class="ym-rings" aria-hidden="true"></div>
      <div class="ym-wrap">
        <table class="ym-sheet" style="--ym-cw:${cols.length <= 2 ? 112 : cols.length === 3 ? 96 : cols.length === 4 ? 80 : 60}px">
          <thead><tr><th class="ym-corner">CARNET<br>DE MARQUE</th>${cols.map((p) => `<th scope="col" class="ym-pl ${p.id === v.turn ? 'turn' : ''} ${mine(p)}" data-pid="${p.id}" title="${esc(c.name(p.id))}">
            <img class="avatar" src="${c.avatar(p.id)}" alt=""><span>${esc(c.name(p.id).slice(0, 6))}</span>${c.online(p.id) ? '' : '<em title="HORS LIGNE">ZZZ</em>'}</th>`).join('')}</tr></thead>
          <tbody>
            ${v.cats.slice(0, 6).map(row).join('')}
            ${sub}
            ${bonus}
            ${v.cats.slice(6).map(row).join('')}
            ${total}
          </tbody>
        </table>
      </div>
    </div>
  </div>`;

  // dans le lecteur de règles, un clic qui remonte jusqu'à la vidéo la mettrait en pause : on l'arrête ici
  const own = (e) => { if (c.demo) e.stopPropagation(); };
  for (const b of $$('button.ym-die', root)) {
    b.addEventListener('click', (e) => {
      own(e);
      const i = Number(b.dataset.i);
      keep[i] = !keep[i];
      justKept = i;
      c.sfx.tick();
      setTimeout(() => c.sfx.tick(), 70); // cliquetis
      render(root, c);
      if (keep[i]) {
        setTimeout(() => {
          const el = q(`.ym-die[data-i="${i}"]`);
          c.fx.ringOn(el, { color: '#ffcd75', r: 13, life: 16 });
          c.burstOn(el, { count: 8, speed: 1.3, colors: GOLDS, shape: 'spark', life: 26 });
        }, 230);
      }
    });
  }
  $('[data-roll]', root)?.addEventListener('click', (e) => { own(e); c.act({ type: 'roll', keep: rolled ? keep : [] }); });
  for (const b of $$('[data-cat]', root)) b.addEventListener('click', (e) => { own(e); c.act({ type: 'score', cat: b.dataset.cat }); });
}

// ---------------------------------------------------------------------------
// Effets
// ---------------------------------------------------------------------------
const GOLDS = ['#ffcd75', '#fff3c4', '#e0a030'];
const INKS = ['#27306e', '#4a5ab0', '#1c0d22'];
const REDS = ['#d2263c', '#8a1024', '#ffb0a0'];
const FELTS = ['#3a9a6c', '#9ad8b0', '#1a6042'];

// Dans le lecteur de règles, personne n'envoie d'événements : on les déduit de deux vues successives
function derive(v, c) {
  const p = prev;
  if (!p || p === v) return;
  const list = [];
  const id = (ls) => (ls ? `${ls.pid}:${ls.cat}` : '');
  if (v.lastScore && id(v.lastScore) !== id(p.lastScore)) {
    const ls = v.lastScore;
    list.push({ type: 'score', pid: ls.pid, cat: ls.cat, pts: ls.pts, yams: ls.cat === 'yams' && ls.pts > 0 });
    if (v.phase === 'over') list.push({ type: 'over', winners: v.winners || [] });
  }
  if (v.dice && (!p.dice || v.turn !== p.turn || v.rollsLeft < p.rollsLeft)) {
    list.push({ type: 'roll', pid: v.turn, dice: v.dice, kept: v.kept, left: v.rollsLeft });
  }
  if (list.length) play(list, c, p);
}

// before : la vue d'avant l'événement (pour savoir si le bonus vient d'être atteint)
function play(list, c, before) {
  const lag = c.demo ? 640 : 90; // le temps que le nouvel écran soit en place (et la caméra, dans les règles)
  const t0 = performance.now() + (c.demo ? 520 : 0);
  for (const e of list) {
    if (e.type === 'roll') {
      const kept = e.kept || [];
      roll = { at: t0, kept };
      c.sfx.dice();
      c.scene.pulse('roll', { face: e.dice[0] });
      // chaque dé soulève un peu de feutrine en touchant la piste
      for (let i = 0; i < 5; i++) {
        if (kept[i]) continue;
        setTimeout(() => c.burstOn(q(`.ym-die[data-i="${i}"]`), { count: 5, speed: 0.9, colors: FELTS, shape: 'smoke', life: 24, gravity: -0.012, lift: 0.2 }), lag + 250 + i * 45);
      }
      if (e.dice.every((d) => d === e.dice[0])) {
        if (!c.demo) c.toast(`${c.name(e.pid)} : 5 DÉS IDENTIQUES !`);
        setTimeout(() => {
          c.sfx.sparkle();
          c.burstOn(q('.ym-dice'), { count: 50, speed: 2.8, colors: GOLDS, shape: 'star' });
          c.fx.ringOn(q('.ym-dice'), { color: '#ffcd75', r: 40, life: 28 });
        }, lag + ROLL_MS);
      }
    }
    if (e.type === 'score') {
      stamp = { key: `${e.pid}:${e.cat}`, at: t0 };
      const who = c.name(e.pid);
      const sel = `[data-cell="${e.pid}:${e.cat}"]`;
      const old = before?.players?.find((p) => p.id === e.pid);
      const gotBonus = !!old && UPPER.includes(e.cat) && old.upper < 63 && old.upper + e.pts >= 63;
      if (e.yams) {
        c.sfx.win();
        c.fx.flash('#fff3c4', 420);
        c.fx.rain('confetti', 1800);
        c.shake(3, 420);
        c.scene.pulse('yams'); // feu d'artifice au-dessus du casino
        if (!c.demo) c.toast(`YAMS ! ${who} MARQUE 50 POINTS`, 3200);
        setTimeout(() => {
          const el = q(sel);
          c.burstOn(q('.ym-dice'), { count: 60, speed: 3.2, colors: GOLDS, shape: 'star' });
          c.fx.ringOn(el, { color: '#ffcd75', r: 30, life: 28 });
          c.fx.floatText(el, 'YAMS ! +50', { color: '#ffcd75', size: 22, rise: 70, ms: 1500 });
        }, lag);
      } else if (e.pts === 0) {
        c.sfx.bad();
        c.shake(1, 220);
        c.scene.pulse('zero'); // les ampoules de la façade sautent
        setTimeout(() => {
          const el = q(sel);
          c.burstOn(el, { count: 14, speed: 1.6, colors: REDS, shape: 'px' });
          c.fx.floatText(el, 'BARRÉ !', { color: '#ff9a9a', size: 12 });
        }, lag);
      } else {
        const big = e.pts >= 25;
        c.sfx.thud(); // le coup de tampon
        if (big) { c.sfx.chime(); c.scene.pulse('big'); } else c.sfx.good();
        setTimeout(() => {
          const el = q(sel);
          c.burstOn(el, { count: big ? 26 : 12, speed: big ? 2.2 : 1.4, colors: big ? GOLDS : INKS, shape: big ? 'star' : 'px' });
          if (big) c.fx.ringOn(el, { color: '#ffcd75', r: 22 });
          c.fx.floatText(el, `+${e.pts}`, { color: big ? '#ffcd75' : '#fff0d8', size: big ? 18 : 13 });
        }, lag);
      }
      if (gotBonus) {
        setTimeout(() => {
          const el = q(`[data-bonus="${e.pid}"]`);
          c.sfx.coin();
          c.fx.rain('coins', 1800);
          c.scene.pulse('bonus');
          c.fx.ringOn(el, { color: '#ffcd75', r: 26, life: 26 });
          c.fx.floatText(el, 'BONUS +35', { color: '#ffcd75', size: 16, rise: 60, ms: 1400 });
          if (!c.demo) c.toast(`63 POINTS EN HAUT : BONUS DE 35 POUR ${who} !`, 3000);
        }, lag + 520);
      }
      if (e.pid !== c.me && !c.demo && !e.yams) c.toast(`${who} : ${e.pts} EN ${LABELS[e.cat]}`);
    }
    if (e.type === 'over') {
      // les totaux des vainqueurs étincellent ; dans les règles, le décor tire aussi son bouquet final
      if (c.demo) c.scene.pulse('win');
      setTimeout(() => {
        for (const w of e.winners || []) {
          const el = q(`[data-total="${w}"]`);
          c.burstOn(el, { count: 34, speed: 2.6, colors: GOLDS, shape: 'coin' });
          c.fx.ringOn(el, { color: '#ffcd75', r: 30, life: 30 });
        }
      }, lag + 300);
    }
  }
}

function onEvents(list, by, c) {
  play(list, c, c.view);
}

function reset() {
  keep = [false, false, false, false, false];
  turnKey = null;
  lastLeft = null;
  roll = null;
  stamp = null;
  justKept = -1;
  prev = null;
}

const tile = () => `<span class="ym-tile"><i class="ym-die" style="--f:var(--ym-f5)"></i><i class="ym-die" style="--f:var(--ym-f6)"></i><i class="ym-chips ym-chips-b"></i></span>`;

export default { render, onEvents, reset, tile };
