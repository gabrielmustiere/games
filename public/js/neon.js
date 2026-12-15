/* PIXEL TABLE — interface de NÉON (lance et coche : on allume des tubes néon).
   Thème : la ville des néons sous la pluie. Verre fumé perlé de gouttes, métal sombre, tubes de néon en pixel art.
   Tout est dessiné par le code : dés-enseignes (pips en néon), segments de tube (éteint / allumé), cadenas,
   fusibles des pénalités (intact / grillé), symboles des tubes (cœur, éclair, trèfle, goutte), cadres à tube rose. */
import { $, $$, esc } from './core.js';
import { defineTheme } from './theme.js';
import * as P from './pix.js';

const ROWS = ['rose', 'jaune', 'vert', 'bleu'];
const ASC = { rose: true, jaune: true, vert: false, bleu: false };
const LABEL = { rose: 'ROSE', jaune: 'JAUNE', vert: 'VERT', bleu: 'BLEU' };
const SYMBOL = { rose: 'CŒUR', jaune: 'ÉCLAIR', vert: 'TRÈFLE', bleu: 'GOUTTE' };
const COLOR = { rose: '#ff4fa0', jaune: '#ffe14f', vert: '#4fff8a', bleu: '#4fc8ff' };
const DARK = { rose: '#8a1d55', jaune: '#8a7414', vert: '#1a7a3c', bleu: '#1d5f8a' };
const WHITE = '#e8f0ff';
const INK = '#05040c';
const LAST = 10;
const MIN_TO_CLOSE = 5;

const valueAt = (row, idx) => (ASC[row] ? idx + 2 : 12 - idx);
const indexOf = (row, value) => (ASC[row] ? value - 2 : 12 - value);
const tri = (n) => (n * (n + 1)) / 2;

// ---------------------------------------------------------------------------
// Pièces dessinées
// ---------------------------------------------------------------------------
// symboles des tubes (une forme par couleur : on les distingue sans les couleurs)
const SYM = {
  rose: ['.##.##.', '#######', '#######', '#######', '.#####.', '..###..', '...#...'],
  jaune: ['...###.', '..###..', '.###...', '#######', '...###.', '..###..', '.##....'],
  vert: ['..###..', '..###..', '##.#.##', '#######', '##.#.##', '...#...', '..###..'],
  bleu: ['...#...', '..###..', '..###..', '.#####.', '#######', '.#####.', '..###..'],
};
function symbol(row) {
  const c = P.spr(SYM[row], { '#': COLOR[row] });
  const g = c.getContext('2d');
  // reflet clair en haut à gauche de la forme
  const d = g.getImageData(0, 0, 7, 7).data;
  for (let y = 0; y < 7; y++) for (let x = 0; x < 7; x++) {
    const on = d[(y * 7 + x) * 4 + 3] > 0;
    const up = y > 0 && d[((y - 1) * 7 + x) * 4 + 3] > 0;
    const left = x > 0 && d[(y * 7 + x - 1) * 4 + 3] > 0;
    if (on && (!up || !left) && x + y < 7) P.px(g, x, y, P.mix(COLOR[row], '#ffffff', 0.6));
    else if (on && x + y > 8) P.px(g, x, y, P.mix(COLOR[row], INK, 0.35));
  }
  return P.outline(c, INK);
}

// dé-enseigne 20×20 : boîtier de métal, face de verre, filet de néon, pips en tubes ronds avec halo
const PIPS = { 1: [4], 2: [2, 6], 3: [2, 4, 6], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
function dieFace(col, v) {
  const [c, g] = P.mk(20, 20);
  P.rect(g, 1, 0, 18, 20, INK);
  P.rect(g, 0, 1, 20, 18, INK);
  P.rect(g, 1, 1, 18, 18, '#3a3660');
  P.rect(g, 1, 1, 18, 1, '#8a86b8');
  P.rect(g, 1, 1, 1, 18, '#6a6694');
  P.rect(g, 1, 18, 18, 1, '#1a1834');
  P.rect(g, 18, 1, 1, 18, '#24223e');
  P.rect(g, 2, 2, 16, 16, '#0a0918');
  for (let y = 3; y < 18; y += 2) P.rect(g, 2, y, 16, 1, '#0d0c20');
  const lit = v > 0;
  const rim = lit ? P.mix(col, INK, 0.35) : P.mix(col, INK, 0.7);
  P.box(g, 3, 3, 14, 14, rim);
  for (const [x, y] of [[3, 3], [16, 3], [3, 16], [16, 16]]) P.px(g, x, y, '#0a0918');
  if (lit) P.rect(g, 4, 3, 5, 1, P.mix(col, '#ffffff', 0.4));
  const pos = [6, 10, 14];
  const halo = P.mix(col, INK, 0.55);
  const body = col;
  const core = P.mix(col, '#ffffff', 0.7);
  for (const p of lit ? PIPS[v] : []) {
    const cx = pos[p % 3];
    const cy = pos[Math.floor(p / 3)];
    for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) P.px(g, cx + dx, cy + dy, halo);
    P.rect(g, cx - 1, cy - 1, 3, 3, body);
    for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) P.px(g, cx + dx, cy + dy, P.mix(col, INK, 0.3));
    P.px(g, cx, cy, core);
    P.px(g, cx - 1, cy, P.mix(col, '#ffffff', 0.35));
  }
  if (!lit) { // pas encore lancé : deux tirets éteints, comme un afficheur en veille
    P.rect(g, 6, 10, 3, 1, P.mix(col, INK, 0.72));
    P.rect(g, 11, 10, 3, 1, P.mix(col, INK, 0.72));
  }
  P.px(g, 2, 2, '#4a4678');
  return c;
}

// segment de tube 10×10 : éteint (verre sombre au liseré coloré) ou allumé (âme claire, bas plus sombre)
function cell(col, on) {
  const [c, g] = P.mk(10, 10);
  P.rect(g, 1, 0, 8, 10, INK);
  P.rect(g, 0, 1, 10, 8, INK);
  if (on) {
    P.rect(g, 1, 1, 8, 8, col);
    P.rect(g, 1, 1, 8, 1, P.mix(col, '#ffffff', 0.5));
    P.rect(g, 2, 2, 6, 1, P.mix(col, '#ffffff', 0.75));
    P.rect(g, 1, 8, 8, 1, P.mix(col, INK, 0.35));
    P.rect(g, 8, 2, 1, 6, P.mix(col, INK, 0.15));
    P.px(g, 1, 1, P.mix(col, INK, 0.2));
  } else {
    P.rect(g, 1, 1, 8, 8, '#0c0b20');
    P.box(g, 1, 1, 8, 8, P.mix(col, INK, 0.62));
    P.rect(g, 2, 2, 4, 1, P.mix(col, INK, 0.5));
    for (const [x, y] of [[1, 1], [8, 1], [1, 8], [8, 8]]) P.px(g, x, y, INK);
  }
  return c;
}

// cadenas 7×9 (couleur du tube ; sombre quand il est posé sur une case allumée)
const LOCK = ['..###..', '.#...#.', '.#...#.', '#######', '#hhhhh#', '#oo.oo#', '#oo.oo#', '#ddddd#', '#######'];
const lock = (col, edge) => P.spr(LOCK, { '#': edge, h: P.mix(col, '#ffffff', 0.5), o: col, d: P.mix(col, INK, 0.35) });

// fusible 20×8 (une pénalité = un fusible grillé)
function fuse(blown) {
  const [c, g] = P.mk(20, 8);
  for (const x of [0, 16]) {
    P.rect(g, x, 1, 4, 6, '#8a86b0');
    P.rect(g, x, 1, 4, 1, '#d8d4f4');
    P.rect(g, x, 6, 4, 1, '#4a4678');
    P.rect(g, x ? x + 3 : x, 2, 1, 4, '#5a5688');
  }
  P.rect(g, 4, 1, 12, 6, blown ? '#1a1018' : '#10223a');
  P.rect(g, 4, 1, 12, 1, blown ? '#3a2a30' : '#4a8ac0');
  if (!blown) {
    P.line(g, 4, 4, 6, 3, '#7adfff');
    P.line(g, 6, 3, 9, 5, '#bff0ff');
    P.line(g, 9, 5, 12, 3, '#bff0ff');
    P.line(g, 12, 3, 15, 4, '#7adfff');
    P.px(g, 9, 5, '#ffffff');
  } else {
    P.veil(g, 4, 2, 12, 5, '#2a1a22', 0.6);
    P.line(g, 4, 4, 7, 3, '#5a3a3a');
    P.line(g, 12, 4, 15, 4, '#5a3a3a');
    P.px(g, 9, 3, '#ff8a3c');
    P.px(g, 10, 4, '#ff3c4f');
    P.px(g, 8, 5, '#ff3c4f');
  }
  return P.outline(c, INK);
}

// verre fumé perlé de pluie (panneaux)
function glassTex() {
  const [c, g] = P.mk(48, 48);
  P.rect(g, 0, 0, 48, 48, '#110f27');
  P.paint(g, 0, 0, 48, 48, (x, y) => {
    const d = (x + y) % 48;
    if (d >= 6 && d < 15 && P.bayer(x, y) < 0.22) return '#17143a';
    if (d >= 30 && d < 33 && P.bayer(x, y) < 0.3) return '#16133a';
    return null;
  });
  const r = P.rng(12);
  for (let i = 0; i < 10; i++) {
    const x = r.int(0, 47);
    const y = r.int(0, 47);
    const s = r.int(1, 2);
    for (let k = 1; k < r.int(2, 9); k++) P.px(g, x, (y - k + 48) % 48, '#14123a'); // traînée
    P.rect(g, x, y, s, s + 1, '#1e1b46');
    P.px(g, x, y, '#4a4688');
    P.px(g, (x + s) % 48, (y + s) % 48, '#09081a');
  }
  return c;
}

// tôle perforée (sièges, encarts)
function grille() {
  const [c, g] = P.mk(6, 6);
  P.rect(g, 0, 0, 6, 6, '#15132d');
  for (const [x, y] of [[1, 1], [4, 4]]) {
    P.rect(g, x, y, 2, 2, '#0a0918');
    P.px(g, x, y, INK);
    P.px(g, x + 1, y + 2, '#23204a');
  }
  return c;
}

// écran à matrice de points (le plateau des dés)
function ledTex() {
  const [c, g] = P.mk(12, 12);
  P.rect(g, 0, 0, 12, 12, '#07060f');
  for (let y = 1; y < 12; y += 3) for (let x = 1; x < 12; x += 3) P.px(g, x, y, (x + y) % 6 === 2 ? '#141230' : '#100e24');
  return c;
}

// mini dé pour l'enseigne du fond de tuile / bouton
defineTheme('neon', (t) => {
  const css = [];
  const rowVars = (cls, col) => {
    const v = [];
    for (let n = 0; n <= 6; n++) v.push(`--f${n}:${t.img(dieFace(col, n), 1)}`);
    return `${cls}{${v.join(';')}}`;
  };
  css.push(rowVars('.ne-r-w', WHITE));
  for (const r of ROWS) {
    css.push(rowVars(`.ne-r-${r}`, COLOR[r]));
    css.push(`.ne-r-${r}{--ne-off:${t.img(cell(COLOR[r], false), 1)};--ne-on:${t.img(cell(COLOR[r], true), 1)};--ne-sym:${t.img(symbol(r), 1)};--ne-lock:${t.img(lock(COLOR[r], DARK[r]), 1)};--ne-lock-on:${t.img(lock('#1a1834', INK), 1)}}`);
  }
  // tube néon rose sur métal : cadre principal
  const tube = (core, mid, edge) => [INK, ['#6a6694', '#2a2748'], INK, edge, core, mid];
  return {
    frame: t.frame(tube('#ffd6ee', '#ff4fa0', '#c2307e'), {
      round: 2,
      corner(g, S, B) { // colliers de fixation du tube
        for (const [fx, fy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
          const x = fx ? S - B + 2 : 3;
          const y = fy ? S - B + 2 : 3;
          P.rect(g, x, y, 1, 3, '#8a86b0');
          P.rect(g, x, y, 3, 1, '#8a86b0');
          P.px(g, x, y, '#d8d4f4');
        }
      },
    }),
    frame2: t.frame([INK, ['#4a4678', '#1c1a34'], INK], { round: 1 }),
    // tube cyan allumé (tour actif) : même épaisseur que frame2
    frame3: t.frame([INK, ['#e0f8ff', '#4fc8ff'], '#1d6f9a'], { round: 1 }),
    // lunette d'écran vissée autour du plateau
    'felt-frame': t.frame([INK, ['#6a6694', '#24223e'], ['#3a3660', '#16142c'], INK, ['#05040c', '#2a2850']], { round: 1, stud: '#8a86b0' }),
    tex: glassTex(),
    tex2: grille(),
    felt: ledTex(),
    vars: {
      '--ne-fuse': t.img(fuse(false), 2),
      '--ne-fuse-x': t.img(fuse(true), 2),
      '--ne-fuse-s': t.img(fuse(false), 1),
      '--ne-fuse-sx': t.img(fuse(true), 1),
    },
    css: css.join('\n'),
  };
});

// ---------------------------------------------------------------------------
// État local : choix en cours (avant TERMINÉ)
// ---------------------------------------------------------------------------
let sel = { stage: 'white', white: null, color: null };
let selKey = null;
let rollingUntil = 0;
let lastTurnKey = null;
let lastLit = null; // cases allumées de ma fiche au rendu précédent (les nouvelles s'allument en grésillant)
let lastTotal = null;
let demoPrev = null; // lecteur de règles : vue précédente, pour en déduire les effets

function canMark(v, p, row, value, extraIdx = -1) {
  if (v.closed[row]) return false;
  if (!Number.isInteger(value) || value < 2 || value > 12) return false;
  const idx = indexOf(row, value);
  const last = Math.max(-1, extraIdx, ...p.marks[row]);
  if (idx <= last) return false;
  if (idx === LAST && p.marks[row].length + (extraIdx >= 0 ? 1 : 0) < MIN_TO_CLOSE) return false;
  return true;
}

// Cases jouables pour moi, selon l'étape
function options(v, meP, iRoll) {
  const white = new Map(); // "row:idx" -> true
  const color = new Map(); // "row:idx" -> { row, w, value }
  if (sel.stage === 'white') {
    for (const r of ROWS) if (canMark(v, meP, r, v.whiteSum)) white.set(`${r}:${indexOf(r, v.whiteSum)}`, true);
  } else if (iRoll) {
    for (const r of ROWS) {
      if (v.dice[r] == null) continue;
      const extra = sel.white === r ? indexOf(r, v.whiteSum) : -1;
      [v.dice.w1, v.dice.w2].forEach((wv, w) => {
        const value = wv + v.dice[r];
        const k = `${r}:${indexOf(r, value)}`;
        if (!color.has(k) && canMark(v, meP, r, value, extra)) color.set(k, { row: r, w, value });
      });
    }
  }
  return { white, color };
}

// Choix à afficher (en cours ou déjà validés)
function pending(meP) {
  if (meP?.done && meP.choice) return { white: meP.choice.white?.row ?? null, color: meP.choice.color ?? null };
  return { white: sel.white, color: sel.color };
}

function pendingCells(pend, v) {
  const out = new Map(); // "row:idx" -> 'white' | 'color'
  if (pend.white && v.whiteSum != null) out.set(`${pend.white}:${indexOf(pend.white, v.whiteSum)}`, 'white');
  if (pend.color) out.set(`${pend.color.row}:${indexOf(pend.color.row, pend.color.value)}`, 'color');
  return out;
}

const rowCount = (p, r) => p.marks[r].length + (p.locks[r] ? 1 : 0);
const plural = (n, w) => `${n} ${w}${n > 1 ? 'S' : ''}`;

// ---------------------------------------------------------------------------
// Rendu
// ---------------------------------------------------------------------------
function fuses(n, small = false) {
  return Array.from({ length: 4 }, (_, i) => `<i class="ne-fuse ${small ? 's' : ''} ${i < n ? 'blown' : ''}" title="${i < n ? 'FUSIBLE GRILLÉ : -5' : 'FUSIBLE INTACT'}"></i>`).join('');
}

// Ma fiche (ou celle d'un joueur)
function sheet(v, p, { opts = null, pend = new Map(), mine = false } = {}) {
  let preview = 0;
  const fresh = new Set();
  const lit = new Set(ROWS.flatMap((r) => p.marks[r].map((i) => `${r}:${i}`)));
  if (mine && lastLit) for (const k of lit) if (!lastLit.has(k)) fresh.add(k);
  if (mine) lastLit = lit;
  const rows = ROWS.map((r) => {
    const marks = new Set(p.marks[r]);
    const last = Math.max(-1, ...p.marks[r]);
    let extra = 0;
    for (const [k] of pend) if (k.startsWith(r + ':')) extra += Number(k.split(':')[1]) === LAST ? 2 : 1;
    const n = rowCount(p, r);
    const pts = tri(n);
    const ptsAfter = tri(n + extra);
    preview += ptsAfter;
    const cells = Array.from({ length: LAST + 1 }, (_, i) => {
      const val = valueAt(r, i);
      const k = `${r}:${i}`;
      const isLit = marks.has(i);
      const pk = pend.get(k);
      const isOpt = opts && (opts.white.has(k) || opts.color.has(k));
      const past = !isLit && i < last;
      const cls = ['ne-cell', isLit && 'lit', fresh.has(k) && 'fresh', pk && 'sel', isOpt && 'opt', past && 'past', i === LAST && 'end'].filter(Boolean).join(' ');
      const label = `${LABEL[r]} ${val}${isLit ? ' (ALLUMÉE)' : past ? ' (PERDUE)' : ''}`;
      if (isOpt || (pk && mine && opts)) {
        return `<button class="${cls}" type="button" data-row="${r}" data-i="${i}" title="${label}" aria-label="${label}${pk ? ' : CHOISIE' : ''}">${val}</button>`;
      }
      return `<span class="${cls}" data-i="${i}" title="${label}">${val}</span>`;
    }).join('');
    const lockLit = p.locks[r] || [...pend.keys()].some((k) => k === `${r}:${LAST}`);
    const closed = v.closed[r];
    return `<div class="ne-row ne-r-${r} ${closed ? 'closed' : ''}" data-row="${r}">
      <span class="ne-label"><i class="ne-sym" title="${SYMBOL[r]}"></i><b>${LABEL[r]}</b><small>${ASC[r] ? 'DE 2 À 12' : 'DE 12 À 2'}</small></span>
      <div class="ne-cells">${cells}<span class="ne-cell ne-lock ${lockLit ? 'lit' : ''}" title="${closed ? 'TUBE FERMÉ' : 'CADENAS : +1 CASE QUAND TU FERMES LE TUBE'}"><i></i></span></div>
      <span class="ne-pts">${closed ? '<em>FERMÉ</em>' : `<span>${plural(n, 'CASE')}</span>`}<b>${pts}${ptsAfter !== pts ? `<i>→${ptsAfter}</i>` : ''} PTS</b></span>
    </div>`;
  }).join('');
  const totalAfter = preview - 5 * p.penalties;
  const bump = mine && lastTotal !== null && lastTotal !== p.total ? (p.total > lastTotal ? 'up' : 'down') : '';
  if (mine) lastTotal = p.total;
  return `<div class="ne-sheet ${mine ? 'mine' : ''}" ${mine ? 'data-me' : ''}>
    ${rows}
    <div class="ne-foot">
      <span class="ne-fuses" title="Pénalités : -5 chacune, 4 = fin de partie"><small>PÉNALITÉS</small>${fuses(p.penalties)}</span>
      <span class="ne-total ${bump}">TOTAL <b>${p.total}${totalAfter !== p.total ? `<i>→${totalAfter}</i>` : ''}</b></span>
    </div>
  </div>`;
}

function miniSheet(v, p, c) {
  const rows = ROWS.map((r) => {
    const marks = new Set(p.marks[r]);
    const cells = Array.from({ length: LAST + 1 }, (_, i) => `<i class="${marks.has(i) ? 'on' : ''}"></i>`).join('');
    return `<div class="ne-mrow ne-r-${r} ${v.closed[r] ? 'closed' : ''}"><i class="ne-sym s"></i>${cells}<i class="ne-mlk ${p.locks[r] ? 'on' : ''}"></i></div>`;
  }).join('');
  const waiting = v.phase === 'mark';
  return `<div class="seat ne-seat ${v.roller === p.id && v.phase !== 'over' ? 'turn' : ''}" data-pid="${p.id}">
    <div class="seat-head">${c.chip(p.id)}${v.roller === p.id && v.phase !== 'over' ? '<span class="ne-tag" title="Lanceur">DÉS</span>' : ''}${waiting ? `<span class="ne-done ${p.done ? 'ok' : ''}" title="${p.done ? 'A VALIDÉ' : 'RÉFLÉCHIT'}">${p.done ? '✓' : '...'}</span>` : ''}</div>
    <div class="ne-mgrid">${rows}</div>
    <div class="seat-stats"><span>TOTAL <b>${p.total}</b></span><span class="ne-mfuses" title="Pénalités : ${p.penalties}">${fuses(p.penalties, true)}</span></div>
  </div>`;
}

const dieEl = (cls, v, label, rolling, k = 0) => `<span class="ne-die ${cls} ${rolling ? 'rolling' : ''}" data-v="${v}" role="img" aria-label="${label}" title="${label}" ${rolling ? `style="animation-delay:${k * 50}ms"` : ''}></span>`;

function diceRow(v) {
  const rolled = v.phase === 'mark' && v.dice;
  const rolling = Date.now() < rollingUntil;
  const whites = [rolled ? v.dice.w1 : 0, rolled ? v.dice.w2 : 0]
    .map((d, i) => dieEl('ne-r-w', d, `DÉ BLANC ${i + 1}${d ? ` : ${d}` : ''}`, rolling, i)).join('');
  const sum = `<span class="ne-sum ${rolled ? '' : 'off'}" title="SOMME DES DEUX DÉS BLANCS"><small>SOMME</small><b>${rolled ? v.whiteSum : '--'}</b></span>`;
  const colors = ROWS.map((r, k) => {
    const gone = v.closed[r];
    const val = rolled && !gone ? v.dice[r] : 0;
    const combos = rolled && !gone ? `${v.dice.w1 + val} · ${v.dice.w2 + val}` : gone ? 'RETIRÉ' : '&nbsp;';
    const label = gone ? `DÉ ${LABEL[r]} RETIRÉ (TUBE FERMÉ)` : `DÉ ${LABEL[r]}${val ? ` : ${val}` : ''}`;
    return `<span class="ne-cd ne-r-${r} ${gone ? 'gone' : ''}" data-c="${r}">${dieEl(`ne-r-${r}`, val, label, rolling && !gone, k + 2)}<small><i class="ne-sym s"></i>${combos}</small></span>`;
  }).join('');
  return `<div class="ne-dice"><div class="ne-whites">${whites}${sum}</div><div class="ne-colors">${colors}</div></div>`;
}

function lastLine(v, c) {
  const l = v.last;
  if (!l || v.phase === 'mark') return '';
  const parts = l.marks.map((m) => {
    const what = [m.white && `${m.white.value} ${LABEL[m.white.row]}`, m.color && `${m.color.value} ${LABEL[m.color.row]}`].filter(Boolean).join(' + ');
    return `<span>${esc(c.name(m.pid))} : ${m.penalty ? '<em class="bad">PÉNALITÉ</em>' : what || (m.afk ? 'ABSENT' : 'RIEN')}</span>`;
  }).join('');
  return `<div class="ne-log"><b>DERNIER LANCER</b>${parts}${l.closed.length ? `<span class="good">FERMÉ : ${l.closed.map((r) => LABEL[r]).join(', ')}</span>` : ''}</div>`;
}

function results(v, c) {
  const rows = [...v.players].sort((a, b) => b.total - a.total);
  return `<div class="ne-board"><div class="ne-board-head">DÉCOMPTE FINAL</div><table class="results ne-results"><thead><tr><th></th>${ROWS.map((r) => `<th class="ne-r-${r}"><i class="ne-sym s"></i>${LABEL[r]}</th>`).join('')}<th>PÉN.</th><th>TOTAL</th></tr></thead><tbody>
    ${rows.map((p) => `<tr class="${v.winners?.includes(p.id) ? 'ne-win' : ''}" data-pid="${p.id}"><td class="r-name">${c.chip(p.id, { you: false })}</td>${ROWS.map((r) => `<td class="ne-r-${r}">${p.rowScores[r]}<small> (${rowCount(p, r)})</small></td>`).join('')}
      <td>${p.penalties ? `-${p.penalties * 5}` : '0'}</td><td class="ne-tot">${p.total}</td></tr>`).join('')}
  </tbody></table></div>`;
}

function render(root, c) {
  const v = c.view;
  const meP = v.players.find((p) => p.id === c.me);
  const iRoll = v.roller === c.me;
  const key = `${v.rolls}:${v.roller}`;
  if (key !== selKey) { selKey = key; sel = { stage: 'white', white: null, color: null }; }
  if (c.demo) demoFx(v, c);
  const marking = v.phase === 'mark' && meP && !meP.done;
  const opts = marking ? options(v, meP, iRoll) : null;
  const pend = pendingCells(pending(meP), v);
  const rollerName = c.name(v.roller);
  const rollerOffline = !c.online(v.roller);

  // le décor suit la partie : l'orage monte avec les pénalités, la ville s'allume avec tes cases
  c.scene.param('storm', Math.min(1, Math.max(0, ...v.players.map((p) => p.penalties)) / 4));
  if (meP) c.scene.param('glow', Math.min(1, ROWS.reduce((n, r) => n + meP.marks[r].length, 0) / 22));

  const turnKey = `${v.phase}:${v.rolls}:${v.roller}`;
  if (turnKey !== lastTurnKey) {
    if (lastTurnKey !== null && v.phase === 'roll' && iRoll) c.sfx.turn();
    lastTurnKey = turnKey;
  }

  // Message de guidage
  let msg = '';
  if (v.phase === 'over') msg = 'PARTIE TERMINÉE';
  else if (v.phase === 'roll') {
    if (iRoll) msg = 'À TOI : LANCE LES DÉS !';
    else if (rollerOffline && meP) msg = `${rollerName} EST ABSENT : LANCE À SA PLACE`;
    else msg = `${rollerName} VA LANCER LES DÉS…`;
  } else if (marking) {
    const nW = opts.white.size;
    if (!iRoll) msg = nW ? `ALLUME LE ${v.whiteSum} (SOMME BLANCHE) DANS UN TUBE, OU PASSE` : `AUCUNE CASE POSSIBLE POUR LE ${v.whiteSum} : VALIDE`;
    else if (sel.stage === 'white') msg = nW ? `1/2 · ALLUME LE ${v.whiteSum} (SOMME BLANCHE), OU SAUTE CETTE ÉTAPE` : `1/2 · RIEN POUR LE ${v.whiteSum} : PASSE À LA COMBINAISON`;
    else msg = opts.color.size || sel.color ? '2/2 · COMBINE 1 BLANC + 1 DÉ DE COULEUR DANS SON TUBE, PUIS TERMINÉ' : '2/2 · AUCUNE COMBINAISON POSSIBLE : TERMINÉ';
  } else {
    const wait = v.players.filter((p) => !p.done).map((p) => c.name(p.id));
    msg = `EN ATTENTE DE : ${wait.join(', ')}`;
  }

  // Boutons
  let controls = '';
  if (v.phase === 'roll' && meP && (iRoll || rollerOffline)) {
    controls = `<div class="actions-row"><button class="btn btn-big btn-green roll-btn ne-roll" type="button" data-roll>${iRoll ? 'LANCER !' : `LANCER POUR ${esc(rollerName)}`}</button></div>`;
  } else if (marking) {
    const p = pending(meP);
    const what = [p.white && `${v.whiteSum} ${LABEL[p.white]}`, p.color && `${p.color.value} ${LABEL[p.color.row]}`].filter(Boolean);
    const penalty = iRoll && !what.length;
    controls = `<div class="actions-row ne-actions">
      ${iRoll && sel.stage === 'white' ? `<button class="btn ${opts.white.size ? 'btn-dark' : 'btn-blue'}" type="button" data-skip>${sel.white ? 'ÉTAPE 2 : COMBINAISON' : 'SAUTER LA SOMME BLANCHE'}</button>` : ''}
      ${iRoll && sel.stage === 'color' ? '<button class="btn btn-dark" type="button" data-back>← SOMME BLANCHE</button>' : ''}
      ${what.length ? '<button class="btn btn-dark" type="button" data-clear>EFFACER</button>' : ''}
      <button class="btn ${penalty ? 'btn-red' : 'btn-green'}" type="button" data-done>${penalty ? 'TERMINÉ (PÉNALITÉ -5)' : what.length ? `TERMINÉ : ${what.join(' + ')}` : 'PASSER'}</button>
    </div>`;
  }
  const absent = v.phase === 'mark' && meP && v.players.some((p) => !p.done && !c.online(p.id));
  if (absent) controls += '<div class="actions-row"><button class="btn btn-small btn-yellow" type="button" data-afk>LES ABSENTS PASSENT</button></div>';

  const others = v.players.filter((p) => p.id !== c.me);
  const rollNo = v.rolls + (v.phase === 'roll' ? 1 : 0);
  const closedN = ROWS.filter((r) => v.closed[r]).length;

  root.innerHTML = `
    <div class="g-head ne-head">
      <span class="round-label">NÉON · LANCER ${rollNo}</span>
      <span class="ne-closed" title="La partie s’arrête à 2 tubes fermés">TUBES FERMÉS <i class="${closedN > 0 ? 'on' : ''}"></i><i class="${closedN > 1 ? 'on' : ''}"></i></span>
      <span class="muted tiny">LANCEUR : ${esc(rollerName)}</span>
    </div>
    ${v.phase === 'over' ? results(v, c) : ''}
    <div class="felt ne-tray">
      ${diceRow(v)}
      ${lastLine(v, c)}
    </div>
    <div class="status ${(marking || (v.phase === 'roll' && iRoll)) ? 'my-turn' : ''}">${msg}</div>
    ${controls}
    ${meP ? sheet(v, meP, { opts, pend, mine: true }) : '<p class="muted tiny center">TU REGARDES CETTE PARTIE.</p>'}
    ${others.length ? `<div class="seats ne-others">${others.map((p) => miniSheet(v, p, c)).join('')}</div>` : ''}
  `;

  $('[data-roll]', root)?.addEventListener('click', () => c.act({ type: 'roll' }));
  $('[data-afk]', root)?.addEventListener('click', () => c.act({ type: 'afk' }));
  $('[data-skip]', root)?.addEventListener('click', () => { sel.stage = 'color'; c.sfx.click(); render(root, c); });
  $('[data-back]', root)?.addEventListener('click', () => { sel = { stage: 'white', white: null, color: null }; c.sfx.click(); render(root, c); });
  $('[data-clear]', root)?.addEventListener('click', () => { sel = { stage: 'white', white: null, color: null }; c.sfx.click(); render(root, c); });
  $('[data-done]', root)?.addEventListener('click', () => {
    c.act({ type: 'done', white: sel.white, color: sel.color ? { row: sel.color.row, w: sel.color.w } : null });
  });
  for (const b of $$('.ne-sheet.mine button.ne-cell', root)) {
    b.addEventListener('click', () => {
      const k = `${b.dataset.row}:${b.dataset.i}`;
      const pk = pend.get(k);
      if (pk === 'white') sel = { stage: 'white', white: null, color: null };
      else if (pk === 'color') sel.color = null;
      else if (opts?.white.has(k)) {
        sel.white = b.dataset.row;
        sel.color = null;
        if (iRoll) sel.stage = 'color';
      } else if (opts?.color.has(k)) sel.color = opts.color.get(k);
      c.sfx.click();
      render(root, c);
    });
  }
}

// ---------------------------------------------------------------------------
// Effets
// ---------------------------------------------------------------------------
const soon = (fn, ms = 80) => setTimeout(fn, ms);
const SPARK = ['#ffffff', '#bff0ff', '#7adfff'];

// effets d'une résolution de lancer (en partie : événement « resolve » ; dans les règles : déduits de la vue)
function resolveFx(e, c, live) {
  let penalty = false;
  for (const m of e.marks) {
    if (m.penalty) {
      penalty = true;
      if (live) c.toast(`${c.name(m.pid)} : PÉNALITÉ -5 !`, 2600);
      if (m.pid === c.me) {
        if (live) { c.sfx.zap(); c.sfx.bad(); }
        c.fx.shake(2, 320);
        c.fx.flash('#ff3c4f', 200);
        soon(() => {
          const f = $$('.ne-sheet.mine .ne-fuse.blown').pop();
          c.fx.burstOn(f, { count: 26, speed: 2.4, colors: ['#ffe14f', '#ff8a3c', '#ffffff'], shape: 'spark', gravity: 0.1 });
          c.fx.burstOn(f, { count: 10, speed: 0.8, colors: ['#3a3660', '#5a5688'], shape: 'smoke', gravity: -0.02, life: 40 });
          c.fx.floatText(f, '-5', { color: '#ff5a6e', size: 18 });
        }, 120);
      } else {
        soon(() => c.fx.burstOn($(`.ne-seat[data-pid="${m.pid}"] .ne-mfuses`), { count: 14, speed: 1.6, colors: ['#ffe14f', '#ff8a3c'], shape: 'spark' }), 120);
      }
    }
    if (m.pid === c.me && (m.white || m.color)) {
      const rows = [...new Set([m.white?.row, m.color?.row].filter(Boolean))];
      if (live) c.sfx.good();
      c.scene.pulse('mark', { rows });
      soon(() => {
        for (const r of rows) {
          const cells = $$(`.ne-sheet.mine .ne-row[data-row="${r}"] .ne-cell.fresh`);
          for (const el of cells.length ? cells : [$(`.ne-sheet.mine .ne-row[data-row="${r}"] .ne-cells`)]) {
            c.fx.burstOn(el, { count: 16, speed: 1.8, colors: [COLOR[r], '#ffffff'], shape: 'spark', gravity: 0.04 });
            c.fx.ringOn(el, { color: COLOR[r], r: 16, width: 1 });
          }
        }
        const tot = $('.ne-sheet.mine .ne-total b');
        if (tot) c.fx.floatText(tot, `+${(m.white ? 1 : 0) + (m.color ? 1 : 0)}`, { color: '#ffe14f', size: 12 });
      }, 120);
    }
  }
  if (penalty) c.scene.pulse('penalty');
  for (const r of e.closed) {
    if (live) {
      const who = e.marks.filter((m) => m.locked.includes(r)).map((m) => c.name(m.pid)).join(' ET ');
      c.toast(`TUBE ${LABEL[r]} FERMÉ PAR ${who} ! SON DÉ EST RETIRÉ`, 3200);
      c.sfx.boom();
      c.sfx.chime();
    }
    c.scene.pulse('close', { row: r });
    c.fx.flash(COLOR[r], 220);
    soon(() => {
      const d = $(`.ne-cd[data-c="${r}"]`);
      c.fx.burstOn(d, { count: 40, speed: 2.8, colors: [COLOR[r], '#ffffff'], shape: 'star' });
      c.fx.ringOn(d, { color: COLOR[r], r: 30, width: 2 });
      const row = $(`.ne-sheet.mine .ne-row[data-row="${r}"] .ne-lock`);
      if (row) c.fx.ringOn(row, { color: '#ffffff', r: 20, width: 1 });
    }, 140);
  }
}

function overFx(winners, c, live) {
  const won = winners.includes(c.me);
  if (live) { if (won) c.sfx.win(); else c.sfx.bad(); }
  c.scene.pulse(won ? 'win' : 'over');
  if (won && live) c.fx.rain('confetti', 1800);
  soon(() => c.fx.burstOn($('.ne-board tr.ne-win') || $('.ne-board'), { count: 40, speed: 2.6, colors: ['#ff4fa0', '#ffe14f', '#4fff8a', '#4fc8ff'], shape: 'star' }), 200);
}

// Lecteur de règles : il n'appelle pas onEvents, on compare la vue à la précédente
function demoFx(v, c) {
  const prev = demoPrev;
  const lastKey = v.last ? `${v.rolls}:${v.last.roller}:${v.last.marks.length}` : null;
  demoPrev = { rolls: v.rolls, phase: v.phase, lastKey };
  if (!prev) return;
  if (v.phase === 'mark' && v.rolls !== prev.rolls && v.dice) {
    rollingUntil = Date.now() + 500;
    c.scene.pulse('roll', { v: v.dice.w1 });
    soon(() => c.fx.burstOn($('.ne-sum'), { count: 16, speed: 1.6, colors: SPARK, shape: 'spark' }), 260);
  }
  if (v.last && lastKey !== prev.lastKey && prev.phase === 'mark') resolveFx(v.last, c, false);
  if (v.phase === 'over' && prev.phase !== 'over') overFx(v.winners || [], c, false);
}

function onEvents(list, by, c) {
  for (const e of list) {
    if (e.type === 'roll') {
      rollingUntil = Date.now() + 500;
      c.sfx.dice();
      c.scene.pulse('roll', { v: e.dice?.w1 });
      if (e.by !== e.pid) c.toast(`${c.name(e.by)} LANCE POUR ${c.name(e.pid)}`);
      soon(() => {
        const s = $('.ne-sum');
        c.fx.burstOn(s, { count: 18, speed: 1.6, colors: SPARK, shape: 'spark' });
        c.fx.ringOn(s, { color: '#7adfff', r: 22, width: 1 });
      }, 300);
    }
    if (e.type === 'done') {
      if (e.afk) c.toast(`${c.name(e.pid)} EST ABSENT : IL PASSE`);
      else if (e.pid !== c.me) {
        c.sfx.tick();
        soon(() => c.fx.burstOn($(`.ne-seat[data-pid="${e.pid}"] .ne-done`), { count: 6, speed: 1, colors: ['#4fff8a', '#ffffff'] }));
      }
    }
    if (e.type === 'resolve') resolveFx(e, c, true);
    if (e.type === 'over') overFx(e.winners || [], c, true);
  }
}

function reset() {
  sel = { stage: 'white', white: null, color: null };
  selKey = null;
  rollingUntil = 0;
  lastTurnKey = null;
  lastLit = null;
  lastTotal = null;
  demoPrev = null;
}

const tile = () => `<span class="ne-tile">${dieEl('ne-r-w', 5, 'DÉ BLANC', false)}<span class="ne-tile-tube ne-r-rose"><span class="ne-cell lit">11</span><span class="ne-cell">12</span></span>${dieEl('ne-r-rose', 6, 'DÉ ROSE', false)}</span>`;

export default { render, onEvents, reset, tile };
