/* PIXEL TABLE — interface de PALETTE */
import { $, $$, esc, spriteUrl } from './core.js';

const NAMES = ['ROUGE', 'JAUNE', 'VERT', 'BLEU', 'VIOLET'];
const FLOOR = [-1, -1, -2, -2, -2, -3, -3];
const BRUSH = 'B';
const FX = [['#b13e53', '#ef7d57'], ['#ffcd75', '#fff3d4'], ['#38b764', '#a7f070'], ['#41a6f6', '#73eff7'], ['#7b3fa0', '#c48ee0']];
const INK = { k: 'rgba(26, 28, 44, .55)' };
// un motif par couleur : lisible même sans distinguer les teintes
const GLYPHS = [
  ['..k..', '.kkk.', 'kkkkk', 'kkkkk', '.kkk.'], // goutte
  ['..k..', 'kkkkk', '.kkk.', '.k.k.', 'k...k'], // étoile
  ['...kk', '.kkkk', 'kkkk.', 'kkk..', 'k....'], // feuille
  ['.k...', 'k.k.k', '...k.', '.k...', 'k.k.k'], // vagues
  ['..k..', '.k.k.', 'k...k', '.k.k.', '..k..'], // losange
].map((rows) => spriteUrl(rows, INK));
const BRUSH_URL = spriteUrl(['......y', '.....y.', '....o..', '...o...', '.rr....', 'rrr....', 'rr.....'],
  { y: '#ffcd75', o: '#ef7d57', r: '#b13e53' });

const colOf = (color, row) => (color + row) % 5;
const colorAt = (row, col) => (col - row + 5) % 5;

let sel = null; // { source: index | 'center', color }
let turnKey = null;
let seenRecap = null;

// ---------------------------------------------------------------------------
// Calculs côté client (aperçus) : mêmes règles que le serveur
// ---------------------------------------------------------------------------
function adjacency(wall, row, col) {
  const has = (r, c) => r >= 0 && r < 5 && c >= 0 && c < 5 && (wall[r][c] != null || (r === row && c === col));
  let h = 1;
  for (let c = col - 1; has(row, c); c--) h++;
  for (let c = col + 1; has(row, c); c++) h++;
  let v = 1;
  for (let r = row - 1; has(r, col); r--) v++;
  for (let r = row + 1; has(r, col); r++) v++;
  return { pts: h === 1 && v === 1 ? 1 : (h > 1 ? h : 0) + (v > 1 ? v : 0), h, v };
}

// Points que rapporterait chaque ligne complète en fin de manche (les lignes du haut sont peintes d'abord)
function roundPoints(lines, wall) {
  const w = wall.map((r) => [...r]);
  const out = [null, null, null, null, null];
  lines.forEach((l, row) => {
    if (l.n !== row + 1) return;
    const col = colOf(l.color, row);
    out[row] = adjacency(w, row, col).pts;
    w[row][col] = l.color;
  });
  return out;
}

function lineProblem(p, line, color) {
  const l = p.lines[line];
  if (p.wall[line][colOf(color, line)] != null) return `${NAMES[color]} DÉJÀ PEINT SUR CETTE LIGNE`;
  if (l.color != null && l.color !== color) return `LIGNE DÉJÀ EN ${NAMES[l.color]}`;
  if (l.n >= line + 1) return 'LIGNE PLEINE';
  return null;
}

const malus = (from, count) => FLOOR.slice(from, Math.min(FLOOR.length, from + count)).reduce((a, b) => a + b, 0);

// Ce qui se passerait si on posait la sélection sur cette ligne (-1 = sol)
function previewOf(v, p, line) {
  const n = countOf(v, sel.source, sel.color);
  const brush = sel.source === 'center' && v.brush === 'center' ? 1 : 0;
  let placed = 0;
  let pts = null;
  let missing = 0;
  if (line >= 0) {
    const l = p.lines[line];
    placed = Math.min(n, line + 1 - l.n);
    const lines = p.lines.map((x, i) => (i === line ? { color: sel.color, n: x.n + placed } : x));
    missing = line + 1 - lines[line].n;
    if (!missing) pts = roundPoints(lines, p.wall)[line];
  }
  const dropped = n - placed;
  return { n, placed, dropped, missing, pts, pen: malus(p.floor.length, brush + dropped) };
}

const countOf = (v, source, color) => (source === 'center' ? v.center : v.pots[source] || []).filter((c) => c === color).length;

// ---------------------------------------------------------------------------
// Rendu
// ---------------------------------------------------------------------------
const cls = (list) => list.filter(Boolean).join(' ');

function pg(color, { tag = 'span', extra = '', attrs = '' } = {}) {
  if (color === BRUSH) return `<span class="pg pg-brush ${extra}" title="PINCEAU : −1, MAIS TU COMMENCES LA PROCHAINE MANCHE"><img src="${BRUSH_URL}" alt="PINCEAU"></span>`;
  return `<${tag} class="pg pg-${color} ${extra}" ${tag === 'button' ? 'type="button"' : ''} ${attrs} title="${NAMES[color]}"><img src="${GLYPHS[color]}" alt="${NAMES[color]}"></${tag}>`;
}

function potHtml(v, pot, i, canPick) {
  const picked = sel && sel.source === i;
  const body = pot.length
    ? pot.map((c) => pg(c, {
      tag: canPick ? 'button' : 'span',
      extra: cls([picked && c === sel.color && 'sel', picked && c !== sel.color && 'to-center']),
      attrs: `data-src="${i}" data-color="${c}"`,
    })).join('')
    : '';
  // pots en cercle autour du centre
  const a = ((i / v.pots.length) * 360 - 90) * (Math.PI / 180);
  const pos = `left:${(50 + 38 * Math.cos(a)).toFixed(2)}%;top:${(50 + 38 * Math.sin(a)).toFixed(2)}%`;
  return `<div class="pal-pot ${pot.length ? '' : 'empty'} ${picked ? 'picked' : ''}" style="${pos}" title="POT ${i + 1}">
    <span class="pal-pot-n">${i + 1}</span>${body}
  </div>`;
}

function centerHtml(v, canPick) {
  const groups = [0, 1, 2, 3, 4].map((c) => ({ c, n: v.center.filter((x) => x === c).length })).filter((g) => g.n);
  const picked = sel && sel.source === 'center';
  return `<div class="pal-center ${picked ? 'picked' : ''}">
    <span class="pal-center-label">CENTRE</span>
    <div class="pal-center-groups">
      ${groups.map((g) => `<span class="pal-group">${pg(g.c, {
        tag: canPick ? 'button' : 'span',
        extra: cls([picked && g.c === sel.color && 'sel']),
        attrs: `data-src="center" data-color="${g.c}"`,
      })}<b>×${g.n}</b></span>`).join('')}
      ${v.brush === 'center' ? pg(BRUSH, { extra: 'pal-center-brush' }) : ''}
    </div>
    ${!groups.length ? '<span class="muted tiny">VIDE</span>' : ''}
  </div>`;
}

function board(v, p, c, { mine = false, interactive = false } = {}) {
  const pts = roundPoints(p.lines, p.wall);
  const placedNow = (v.phase !== 'play' && v.recap?.find((r) => r.pid === p.id)?.placed) || [];
  const isNew = (r, col) => placedNow.some((x) => x.row === r && x.col === col);
  const rows = p.lines.map((l, row) => {
    let hint = '';
    let target = '';
    let blocked = '';
    if (interactive && sel) {
      const pb = lineProblem(p, row, sel.color);
      if (pb) {
        blocked = pb;
        hint = '<span class="pal-hint no">✕</span>';
      } else {
        const pr = previewOf(v, p, row);
        target = 'target';
        hint = `<span class="pal-hint ok">${pr.missing ? `MANQUE ${pr.missing}` : `+${pr.pts} PTS`}${pr.pen ? `<em>${pr.pen} SOL</em>` : ''}</span>`;
      }
    } else if (pts[row] != null) {
      hint = `<span class="pal-hint done" title="POINTS EN FIN DE MANCHE">+${pts[row]}</span>`;
    }
    const cells = Array.from({ length: row + 1 }, (_, k) => {
      const filled = k >= row + 1 - l.n; // on remplit de droite à gauche
      return filled ? pg(l.color, { extra: 'cell' }) : '<span class="pg pg-slot cell"></span>';
    }).join('');
    const tag = target ? 'button' : 'div';
    return `<${tag} class="pal-line ${target} ${blocked ? 'blocked' : ''} ${pts[row] != null ? 'full' : ''}" ${target ? `type="button" data-line="${row}"` : ''}
      title="${blocked || `LIGNE ${row + 1} : ${row + 1} CASE${row ? 'S' : ''}`}">${hint}<span class="pal-cells">${cells}</span></${tag}>`;
  }).join('');

  const wall = p.wall.map((r, row) => r.map((color, col) => (color != null
    ? pg(color, { extra: cls(['cell', isNew(row, col) && 'new']) })
    : `<span class="pg pg-ghost pg-${colorAt(row, col)} cell"><img src="${GLYPHS[colorAt(row, col)]}" alt=""></span>`)).join('')).join('');

  let floorBtn = '';
  let floorPrev = null;
  if (interactive && sel) {
    floorPrev = previewOf(v, p, -1);
    floorBtn = `<button class="btn btn-small btn-red pal-floor-btn" type="button" data-line="-1">TOUT AU SOL (${floorPrev.pen || 0})</button>`;
  }
  const noLine = interactive && sel && p.lines.every((_, row) => lineProblem(p, row, sel.color));
  const floor = FLOOR.map((m, i) => {
    const it = p.floor[i];
    return `<span class="pal-slot">${it != null ? pg(it, { extra: 'cell' }) : '<span class="pg pg-slot cell"></span>'}<i>${m}</i></span>`;
  }).join('');
  const floorPen = malus(0, p.floor.length);

  return `<div class="pal-board ${mine ? 'mine' : 'mini'}">
    <div class="pal-lines">${rows}</div>
    <div class="pal-arrow" aria-hidden="true">▶</div>
    <div class="pal-wall" title="FRESQUE">${wall}</div>
    <div class="pal-floor-row">
      <span class="pal-floor-label">SOL</span>
      <div class="pal-floor">${floor}</div>
      <span class="pal-floor-pen ${floorPen ? 'neg' : ''}">${floorPen || 0}</span>
      ${floorBtn}
    </div>
    ${noLine ? '<p class="pal-warn tiny">AUCUNE LIGNE POSSIBLE : TOUT VA AU SOL</p>' : ''}
  </div>`;
}

function seat(v, p, c) {
  return `<div class="seat pal-seat ${v.turn === p.id ? 'turn' : ''}" data-pid="${p.id}">
    <div class="seat-head">${c.chip(p.id)}${v.brush === p.id ? `<span class="tag-dealer" title="A LE PINCEAU">${pg(BRUSH)}</span>` : ''}</div>
    <div class="seat-stats"><span>SCORE <b>${p.score}</b></span><span>LIGNES <b>${p.rows}/5</b></span>${v.first === p.id && v.phase === 'play' ? '<span>A COMMENCÉ</span>' : ''}</div>
    ${board(v, p, c)}
  </div>`;
}

function status(v, c) {
  const myTurn = v.turn === c.me;
  if (v.phase === 'score') return `FIN DE LA MANCHE ${v.round} : DÉCOMPTE`;
  if (v.phase === 'over') return 'DÉCOMPTE FINAL';
  if (!myTurn) return `${esc(c.name(v.turn))} CHOISIT SES PIGMENTS...`;
  if (!sel) return 'À TOI : CLIQUE SUR UN PIGMENT D’UN POT OU DU CENTRE';
  const n = countOf(v, sel.source, sel.color);
  const from = sel.source === 'center' ? 'AU CENTRE' : `DANS LE POT ${sel.source + 1}`;
  const brush = sel.source === 'center' && v.brush === 'center' ? ' + LE PINCEAU (−1)' : '';
  const rest = sel.source !== 'center' ? v.pots[sel.source].length - n : 0;
  return `${n} ${NAMES[sel.color]} ${from}${brush}${rest ? ` (${rest} AU CENTRE)` : ''} : CHOISIS UNE LIGNE QUI S’ALLUME, OU LE SOL`;
}

function recapHtml(v, c) {
  if (!v.recap) return '';
  const final = v.phase === 'over';
  const rows = [...v.recap].sort((a, b) => b.after - a.after).map((r) => `<tr>
    <td class="r-name">${c.chip(r.pid, { you: false })}</td>
    <td><div class="pal-placed">${r.placed.length ? r.placed.map((x) => `<span class="pal-pl" title="LIGNE ${x.row + 1} : ${x.h} EN LIGNE, ${x.v} EN COLONNE">${pg(x.color)}<small>L${x.row + 1}</small><b>+${x.pts}</b></span>`).join('') : '<span class="muted">-</span>'}</div></td>
    <td class="${r.floorPen ? 'neg' : ''}">${r.floorPen || 0}</td>
    ${final ? `<td class="pal-bonus">${r.bonus ? bonusText(r.bonus) : '-'}</td>` : ''}
    <td>${r.before} → <b>${r.after}</b></td>
  </tr>`).join('');
  return `<div class="pal-recap">
    <table class="results"><thead><tr><th></th><th>PEINT (POINTS)</th><th>SOL</th>${final ? '<th>BONUS</th>' : ''}<th>SCORE</th></tr></thead><tbody>${rows}</tbody></table>
    <p class="muted tiny center">${final
      ? 'BONUS : LIGNE COMPLÈTE +2, COLONNE +7, COULEUR ×5 +10. ÉGALITÉ : LE PLUS DE LIGNES COMPLÈTES.'
      : 'LES LIGNES INCOMPLÈTES RESTENT POUR LA MANCHE SUIVANTE. LE PINCEAU COMMENCE.'}</p>
    ${!final && c.seated ? '<button class="btn btn-big btn-green" data-next type="button">MANCHE SUIVANTE</button>' : ''}
  </div>`;
}

function bonusText(b) {
  const parts = [];
  if (b.rows) parts.push(`${b.rows} LIGNE${b.rows > 1 ? 'S' : ''} +${b.rowPts}`);
  if (b.cols) parts.push(`${b.cols} COL. +${b.colPts}`);
  if (b.colors) parts.push(`${b.colors} COUL. +${b.colorPts}`);
  return parts.length ? parts.join('<br>') : '0';
}

function render(root, c) {
  const v = c.view;
  const meP = v.players.find((p) => p.id === c.me);
  const myTurn = v.phase === 'play' && v.turn === c.me && !!meP;
  if (!myTurn || (sel && countOf(v, sel.source, sel.color) === 0)) sel = null;

  const key = `${v.round}:${v.turn}`;
  if (key !== turnKey) {
    if (myTurn && turnKey !== null) c.sfx.turn();
    turnKey = key;
  }

  const i = v.players.findIndex((p) => p.id === c.me);
  const others = i < 0 ? v.players : [...v.players.slice(i + 1), ...v.players.slice(0, i)];
  const current = v.players.find((p) => p.id === v.turn);
  const absent = v.phase === 'play' && current && current.id !== c.me && !c.online(current.id) && c.seated;

  root.innerHTML = `
    <div class="g-head">
      <span class="round-label">MANCHE ${v.round}</span>
      <span class="muted tiny">SAC ${v.bagCount} · RÉSERVE ${v.boxCount}</span>
    </div>
    <div class="seats pal-seats">${others.map((p) => seat(v, p, c)).join('')}</div>
    <div class="felt pal-felt">
      <div class="pal-ring" style="--n:${v.pots.length}">
        ${v.pots.map((pot, k) => potHtml(v, pot, k, myTurn)).join('')}
        ${centerHtml(v, myTurn)}
      </div>
    </div>
    <div class="status ${myTurn ? 'my-turn' : ''}">${status(v, c)}</div>
    ${myTurn && sel ? '<div class="actions-row"><button class="btn btn-small btn-dark" data-cancel type="button">ANNULER LA SÉLECTION</button></div>' : ''}
    ${absent ? `<div class="actions-row"><button class="btn btn-small btn-yellow" data-auto type="button">${esc(c.name(current.id))} EST ABSENT : JOUER À SA PLACE</button></div>` : ''}
    ${v.phase !== 'play' ? recapHtml(v, c) : ''}
    ${meP ? `<div class="my-zone">
      <div class="seat mine pal-seat ${v.turn === c.me ? 'turn' : ''}">
        <div class="seat-head">${c.chip(c.me)}${v.brush === c.me ? `<span class="tag-dealer">${pg(BRUSH)}</span>` : ''}</div>
        <div class="seat-stats"><span>SCORE <b>${meP.score}</b></span><span>LIGNES <b>${meP.rows}/5</b></span></div>
      </div>
      ${board(v, meP, c, { mine: true, interactive: myTurn })}
    </div>` : '<p class="muted tiny center">TU REGARDES CETTE PARTIE.</p>'}
  `;

  for (const b of $$('[data-src]', root)) {
    if (b.tagName !== 'BUTTON') continue;
    b.addEventListener('click', () => {
      const source = b.dataset.src === 'center' ? 'center' : Number(b.dataset.src);
      const color = Number(b.dataset.color);
      sel = sel && sel.source === source && sel.color === color ? null : { source, color };
      c.sfx.click();
      render(root, c);
    });
  }
  for (const b of $$('[data-line]', root)) {
    b.addEventListener('click', async () => {
      if (!sel) return;
      const a = { type: 'take', source: sel.source, color: sel.color, line: Number(b.dataset.line) };
      sel = null;
      await c.act(a);
    });
  }
  $('[data-cancel]', root)?.addEventListener('click', () => { sel = null; c.sfx.click(); render(root, c); });
  $('[data-auto]', root)?.addEventListener('click', () => c.act({ type: 'auto' }));
  $('[data-next]', root)?.addEventListener('click', () => c.act({ type: 'next' }));
}

// ---------------------------------------------------------------------------
// Événements : sons, toasts, particules
// ---------------------------------------------------------------------------
function onEvents(list, by, c) {
  for (const e of list) {
    if (e.type === 'auto') c.toast(`${c.name(e.pid)} EST ABSENT : COUP AUTOMATIQUE`);
    if (e.type === 'take') {
      c.sfx.draw(Math.min(e.taken, 4));
      const where = e.source === 'center' ? 'AU CENTRE' : `DANS LE POT ${Number(e.source) + 1}`;
      const dest = e.line >= 0 ? `LIGNE ${e.line + 1}` : 'AU SOL';
      if (e.pid !== c.me) c.toast(`${c.name(e.pid)} : ${e.taken} ${NAMES[e.color]} ${where} → ${dest}`);
      if (e.brush) c.toast(`${c.name(e.pid)} PREND LE PINCEAU`);
      if (e.penalty) {
        if (e.pid === c.me) { c.sfx.bad(); c.shake(1, 200); }
        setTimeout(() => c.burstOn($(e.pid === c.me ? '.pal-board.mine .pal-floor' : `.seat[data-pid="${e.pid}"] .pal-floor`), { count: 14, speed: 1.4, colors: ['#b13e53', '#ef7d57'] }), 60);
      } else if (e.line >= 0 && e.placed === e.line + 1) {
        setTimeout(() => c.burstOn($(e.pid === c.me ? '.pal-board.mine .pal-lines' : `.seat[data-pid="${e.pid}"] .pal-lines`), { count: 18, speed: 1.6, colors: FX[e.color] }), 60);
      }
    }
    if (e.type === 'roundEnd' || e.type === 'over') {
      const mine = e.recap?.find((r) => r.pid === c.me);
      if (e.type === 'roundEnd') {
        c.sfx.trick();
        c.toast(`FIN DE LA MANCHE ${e.round} : DÉCOMPTE`);
      }
      if (mine && seenRecap !== e) {
        seenRecap = e;
        const gain = mine.after - mine.before;
        if (gain > 0) setTimeout(() => c.burstOn($('.pal-board.mine .pal-wall'), { count: 30 + gain * 2, speed: 2.2 }), 80);
        if (e.type === 'roundEnd') c.toast(`TOI : ${gain >= 0 ? '+' : ''}${gain} POINTS`);
      }
    }
    if (e.type === 'round') {
      c.sfx.turn();
      c.toast(`MANCHE ${e.round} : ${e.first === c.me ? 'TU COMMENCES' : `${c.name(e.first)} COMMENCE`} (PINCEAU)`);
    }
  }
}

function reset() { sel = null; turnKey = null; seenRecap = null; }

function tile() {
  return `<span class="pal-tile">${[0, 1, 2, 3, 4, 2].map((k) => pg(k)).join('')}</span>`;
}

export default { render, onEvents, reset, tile };
