/* PIXEL TABLE — interface de NÉON (lance et coche : on allume des tubes néon) */
import { $, $$, esc, spriteUrl } from './core.js';
import { die } from './cards.js';

const ROWS = ['rose', 'jaune', 'vert', 'bleu'];
const ASC = { rose: true, jaune: true, vert: false, bleu: false };
const LABEL = { rose: 'ROSE', jaune: 'JAUNE', vert: 'VERT', bleu: 'BLEU' };
const COLOR = { rose: '#ff4fa0', jaune: '#ffe14f', vert: '#4fff8a', bleu: '#4fc8ff' };
const LAST = 10;
const MIN_TO_CLOSE = 5;

const valueAt = (row, idx) => (ASC[row] ? idx + 2 : 12 - idx);
const indexOf = (row, value) => (ASC[row] ? value - 2 : 12 - value);
const tri = (n) => (n * (n + 1)) / 2;

const LOCK_ROWS = ['..kkk..', '.k...k.', '.k...k.', 'kkkkkkk', 'kkk.kkk', 'kkk.kkk', 'kkkkkkk'];
const LOCK_URL = Object.fromEntries(ROWS.map((r) => [r, spriteUrl(LOCK_ROWS, { k: COLOR[r] })]));
const LOCK_DARK_URL = spriteUrl(LOCK_ROWS, { k: '#1a1c2c' });

// État local : choix en cours (avant TERMINÉ)
let sel = { stage: 'white', white: null, color: null };
let selKey = null;
let rollingUntil = 0;
let lastTurnKey = null;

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
function pending(meP, v) {
  if (meP?.done && meP.choice) {
    return { white: meP.choice.white?.row ?? null, color: meP.choice.color ?? null };
  }
  return { white: sel.white, color: sel.color };
}

function pendingCells(pend, v) {
  const out = new Map(); // "row:idx" -> 'white' | 'color'
  if (pend.white && v.whiteSum != null) out.set(`${pend.white}:${indexOf(pend.white, v.whiteSum)}`, 'white');
  if (pend.color) out.set(`${pend.color.row}:${indexOf(pend.color.row, pend.color.value)}`, 'color');
  return out;
}

function rowCount(p, r) { return p.marks[r].length + (p.locks[r] ? 1 : 0); }

// Ma fiche (ou celle d'un joueur, en grand)
function sheet(v, p, { opts = null, pend = new Map(), mine = false } = {}) {
  let preview = 0;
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
      const cls = ['ncell', isLit && 'lit', pk && 'sel', isOpt && 'opt', past && 'past', i === LAST && 'end'].filter(Boolean).join(' ');
      if (isOpt || (pk && mine && opts)) {
        return `<button class="${cls}" type="button" data-row="${r}" data-i="${i}" title="${LABEL[r]} ${val}">${val}</button>`;
      }
      return `<span class="${cls}">${val}</span>`;
    }).join('');
    const lockLit = p.locks[r] || [...pend.keys()].some((k) => k === `${r}:${LAST}`);
    const closed = v.closed[r];
    return `<div class="nrow r-${r} ${closed ? 'closed' : ''}" data-row="${r}">
      <span class="nlabel">${LABEL[r]}<small>${ASC[r] ? '2 → 12' : '12 → 2'}</small></span>
      <div class="ncells">${cells}<span class="ncell nlock ${lockLit ? 'lit' : ''}" title="${closed ? 'TUBE FERMÉ' : 'CADENAS : +1 CASE QUAND TU FERMES LE TUBE'}"><img src="${lockLit ? LOCK_DARK_URL : LOCK_URL[r]}" alt=""></span></div>
      <span class="npts">${closed ? '<em>FERMÉ</em>' : ''}${n} CASE${n > 1 ? 'S' : ''}<b>${pts}${ptsAfter !== pts ? `<i>→${ptsAfter}</i>` : ''} PTS</b></span>
    </div>`;
  }).join('');
  const pens = Array.from({ length: 4 }, (_, i) => `<span class="npen ${i < p.penalties ? 'on' : ''}">${i < p.penalties ? 'X' : ''}</span>`).join('');
  const totalAfter = preview - 5 * p.penalties;
  return `<div class="neon-sheet ${mine ? 'mine' : ''}" ${mine ? 'data-me' : ''}>
    ${rows}
    <div class="nfoot">
      <span class="npens" title="Pénalités : -5 chacune, 4 = fin de partie">PÉNALITÉS ${pens}</span>
      <span class="ntotal">TOTAL <b>${p.total}${totalAfter !== p.total ? `<i>→${totalAfter}</i>` : ''}</b></span>
    </div>
  </div>`;
}

function miniSheet(v, p, c) {
  const rows = ROWS.map((r) => {
    const marks = new Set(p.marks[r]);
    const cells = Array.from({ length: LAST + 1 }, (_, i) => `<i class="${marks.has(i) ? 'on' : ''}"></i>`).join('');
    return `<div class="mrow r-${r} ${v.closed[r] ? 'closed' : ''}">${cells}<i class="lk ${p.locks[r] ? 'on' : ''}"></i></div>`;
  }).join('');
  const waiting = v.phase === 'mark';
  return `<div class="seat nmini ${v.roller === p.id && v.phase !== 'over' ? 'turn' : ''}" data-pid="${p.id}">
    <div class="seat-head">${c.chip(p.id)}${waiting ? `<span class="ndone ${p.done ? 'ok' : ''}" title="${p.done ? 'A VALIDÉ' : 'RÉFLÉCHIT'}">${p.done ? '✓' : '...'}</span>` : ''}</div>
    <div class="mgrid">${rows}</div>
    <div class="seat-stats"><span>TOTAL <b>${p.total}</b></span><span>PÉN. <b class="${p.penalties ? 'over-bid' : ''}">${p.penalties}</b></span></div>
  </div>`;
}

function diceRow(v) {
  const rolled = v.phase === 'mark' && v.dice;
  const rolling = Date.now() < rollingUntil;
  const whites = [rolled ? v.dice.w1 : 0, rolled ? v.dice.w2 : 0].map((d, i) => `<span class="nd nd-white">${die(d, { i, rolling })}</span>`).join('');
  const colors = ROWS.map((r) => {
    const gone = v.closed[r];
    const val = rolled && !gone ? v.dice[r] : 0;
    const combos = rolled && !gone ? `<small>${v.dice.w1 + val} · ${v.dice.w2 + val}</small>` : `<small>${gone ? 'RETIRÉ' : '&nbsp;'}</small>`;
    return `<span class="nd nd-${r} ${gone ? 'gone' : ''}" title="${gone ? `DÉ ${LABEL[r]} RETIRÉ (TUBE FERMÉ)` : `DÉ ${LABEL[r]}`}">${die(val, { rolling: rolling && !gone })}${combos}</span>`;
  }).join('');
  return `<div class="neon-dice"><div class="nwhites">${whites}${rolled ? `<b class="nsum">= ${v.whiteSum}</b>` : ''}</div><div class="ncolors">${colors}</div></div>`;
}

function lastLine(v, c) {
  const l = v.last;
  if (!l || v.phase === 'mark') return '';
  const parts = l.marks.map((m) => {
    const what = [m.white && `${m.white.value} ${LABEL[m.white.row]}`, m.color && `${m.color.value} ${LABEL[m.color.row]}`].filter(Boolean).join(' + ');
    return `<span>${esc(c.name(m.pid))} : ${m.penalty ? '<em class="bad">PÉNALITÉ</em>' : what || (m.afk ? 'ABSENT' : 'RIEN')}</span>`;
  }).join('');
  return `<div class="neon-log"><b>DERNIER LANCER</b>${parts}${l.closed.length ? `<span class="good">FERMÉ : ${l.closed.map((r) => LABEL[r]).join(', ')}</span>` : ''}</div>`;
}

function results(v, c) {
  const rows = [...v.players].sort((a, b) => b.total - a.total);
  return `<table class="results neon-results"><thead><tr><th></th>${ROWS.map((r) => `<th class="t-${r}">${LABEL[r]}</th>`).join('')}<th>PÉN.</th><th>TOTAL</th></tr></thead><tbody>
    ${rows.map((p) => `<tr><td class="r-name">${c.chip(p.id, { you: false })}</td>${ROWS.map((r) => `<td class="t-${r}">${p.rowScores[r]}<small> (${rowCount(p, r)})</small></td>`).join('')}
      <td>${p.penalties ? `-${p.penalties * 5}` : '0'}</td><td class="ntot">${p.total}</td></tr>`).join('')}
  </tbody></table>`;
}

function render(root, c) {
  const v = c.view;
  const meP = v.players.find((p) => p.id === c.me);
  const iRoll = v.roller === c.me;
  const key = `${v.rolls}:${v.roller}`;
  if (key !== selKey) { selKey = key; sel = { stage: 'white', white: null, color: null }; }
  const marking = v.phase === 'mark' && meP && !meP.done;
  const opts = marking ? options(v, meP, iRoll) : null;
  const pend = pendingCells(pending(meP, v), v);
  const rollerName = c.name(v.roller);
  const rollerOffline = !c.online(v.roller);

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
    controls = `<button class="btn btn-big btn-green roll-btn" data-roll>${iRoll ? 'LANCER !' : `LANCER POUR ${esc(rollerName)}`}</button>`;
  } else if (marking) {
    const p = pending(meP, v);
    const what = [p.white && `${v.whiteSum} ${LABEL[p.white]}`, p.color && `${p.color.value} ${LABEL[p.color.row]}`].filter(Boolean);
    const penalty = iRoll && !what.length;
    controls = `<div class="actions-row">
      ${iRoll && sel.stage === 'white' ? `<button class="btn ${opts.white.size ? 'btn-dark' : 'btn-blue'}" data-skip>${sel.white ? 'ÉTAPE 2 : COMBINAISON' : 'SAUTER LA SOMME BLANCHE'}</button>` : ''}
      ${iRoll && sel.stage === 'color' ? '<button class="btn btn-dark" data-back>← SOMME BLANCHE</button>' : ''}
      ${what.length ? '<button class="btn btn-dark" data-clear>EFFACER</button>' : ''}
      <button class="btn ${penalty ? 'btn-red' : 'btn-green'}" data-done>${penalty ? 'TERMINÉ (PÉNALITÉ -5)' : what.length ? `TERMINÉ : ${what.join(' + ')}` : 'PASSER'}</button>
    </div>`;
  }
  const absent = v.phase === 'mark' && meP && v.players.some((p) => !p.done && !c.online(p.id));
  if (absent) controls += '<div class="actions-row"><button class="btn btn-small btn-yellow" data-afk>LES ABSENTS PASSENT</button></div>';

  const others = v.players.filter((p) => p.id !== c.me);
  const rollNo = v.rolls + (v.phase === 'roll' ? 1 : 0);
  const closedN = ROWS.filter((r) => v.closed[r]).length;

  root.innerHTML = `
    <div class="g-head">
      <span class="round-label">NÉON · LANCER ${rollNo}</span>
      <span class="muted tiny">LANCEUR : ${esc(rollerName)} · TUBES FERMÉS ${closedN}/2</span>
    </div>
    ${v.phase === 'over' ? results(v, c) : ''}
    <div class="felt neon-felt">
      ${diceRow(v)}
      ${lastLine(v, c)}
    </div>
    <div class="status ${(marking || (v.phase === 'roll' && iRoll)) ? 'my-turn' : ''}">${msg}</div>
    ${controls}
    ${meP ? sheet(v, meP, { opts, pend, mine: true }) : '<p class="muted tiny center">TU REGARDES CETTE PARTIE.</p>'}
    ${others.length ? `<div class="seats neon-others">${others.map((p) => miniSheet(v, p, c)).join('')}</div>` : ''}
  `;

  $('[data-roll]', root)?.addEventListener('click', () => c.act({ type: 'roll' }));
  $('[data-afk]', root)?.addEventListener('click', () => c.act({ type: 'afk' }));
  $('[data-skip]', root)?.addEventListener('click', () => { sel.stage = 'color'; c.sfx.click(); render(root, c); });
  $('[data-back]', root)?.addEventListener('click', () => { sel = { stage: 'white', white: null, color: null }; c.sfx.click(); render(root, c); });
  $('[data-clear]', root)?.addEventListener('click', () => { sel = { stage: 'white', white: null, color: null }; c.sfx.click(); render(root, c); });
  $('[data-done]', root)?.addEventListener('click', () => {
    c.act({ type: 'done', white: sel.white, color: sel.color ? { row: sel.color.row, w: sel.color.w } : null });
  });
  for (const b of $$('.neon-sheet.mine button.ncell', root)) {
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

function onEvents(list, by, c) {
  for (const e of list) {
    if (e.type === 'roll') {
      rollingUntil = Date.now() + 450;
      c.sfx.dice();
      if (e.by !== e.pid) c.toast(`${c.name(e.by)} LANCE POUR ${c.name(e.pid)}`);
      setTimeout(() => c.burstOn($('.neon-dice .nsum'), { count: 14, speed: 1.4, colors: ['#f4f4f4', '#73eff7'] }), 80);
    }
    if (e.type === 'done' && e.afk) c.toast(`${c.name(e.pid)} EST ABSENT : IL PASSE`);
    if (e.type === 'resolve') {
      for (const m of e.marks) {
        if (m.penalty) {
          c.toast(`${c.name(m.pid)} : PÉNALITÉ -5 !`, 2600);
          if (m.pid === c.me) { c.sfx.bad(); c.shake(2, 300); }
        }
        if (m.pid === c.me && (m.white || m.color)) {
          c.sfx.good();
          const rows = new Set([m.white?.row, m.color?.row].filter(Boolean));
          setTimeout(() => {
            for (const r of rows) c.burstOn($(`.neon-sheet.mine .nrow.r-${r} .ncells`), { count: 22, speed: 1.8, colors: [COLOR[r], '#f4f4f4'] });
          }, 80);
        }
      }
      for (const r of e.closed) {
        const who = e.marks.filter((m) => m.locked.includes(r)).map((m) => c.name(m.pid)).join(' ET ');
        c.toast(`TUBE ${LABEL[r]} FERMÉ PAR ${who} ! SON DÉ EST RETIRÉ`, 3200);
        c.sfx.alert();
        setTimeout(() => c.burstOn($(`.neon-dice .nd-${r}`), { count: 40, speed: 2.6, colors: [COLOR[r], '#f4f4f4'] }), 80);
      }
    }
  }
}

function reset() {
  sel = { stage: 'white', white: null, color: null };
  selKey = null;
  rollingUntil = 0;
  lastTurnKey = null;
}

const tile = () => `<span class="nd nd-white">${die(5)}</span><span class="nd nd-rose">${die(6)}</span>`;

export default { render, onEvents, reset, tile };
