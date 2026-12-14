/* PIXEL TABLE — interface de MINIMAX */
import { $, $$, esc } from './core.js';

const COLS = 4;

// Mode local : 'take' (défausse prise, choisir la carte à remplacer),
// 'swap' (carte piochée à échanger) ou 'flip' (défausser la piochée et retourner une carte cachée)
let mode = null;
let lastTurnKey = null;
let lastDrawn = null;

const cls = (list) => list.filter(Boolean).join(' ');
const tier = (v) => (v < 0 ? 'neg' : v === 0 ? 'zero' : v <= 4 ? 'low' : v <= 8 ? 'mid' : 'high');

// Carte MINIMAX : valeur visible, dos, ou emplacement vide (colonne retirée)
function mmCard(cell, { tag = 'div', i = null, small = false, can = false, hint = '', pick = false, fresh = false, title = '' } = {}) {
  const attrs = i != null ? ` data-cell="${i}"` : '';
  const btn = tag === 'button' ? ` type="button" ${can ? '' : 'disabled'}` : '';
  if (cell == null) return `<div class="${cls(['card', 'mm', 'mm-gone', small && 'small'])}"${attrs}></div>`;
  const hintTag = hint ? `<span class="mm-hint">${hint}</span>` : '';
  if (!cell.up) {
    return `<${tag} class="${cls(['card', 'back', 'mm', small && 'small', can && 'playable', pick && 'pick', fresh && 'enter'])}"${attrs}${btn} title="${title || 'CARTE CACHÉE'}">${hintTag}</${tag}>`;
  }
  return `<${tag} class="${cls(['card', 'mm', 't-' + tier(cell.v), small && 'small', can && 'playable', pick && 'pick', fresh && 'enter'])}"${attrs}${btn} title="${title || 'VALEUR ' + cell.v}">
    <span class="mm-v">${cell.v}</span>${small ? '' : `<span class="mm-c">${cell.v}</span>`}${hintTag}</${tag}>`;
}

const grid = (p, opts) => `<div class="mm-grid ${opts.small ? 'small' : ''}">${p.cells.map((c, i) => opts.cell(c, i)).join('')}</div>`;

// La carte v posée en case i compléterait-elle une colonne identique ?
function completesColumn(p, i, v) {
  const col = i % COLS;
  return [col, col + COLS, col + 2 * COLS].every((k) => (k === i ? true : p.cells[k] && p.cells[k].up && p.cells[k].v === v));
}

function hintFor(p, i, v) {
  const c = p.cells[i];
  if (completesColumn(p, i, v)) return 'COLONNE !';
  if (!c.up) return '?';
  const d = v - c.v;
  return d > 0 ? `+${d}` : String(d);
}

function seat(p, v, c) {
  const turn = v.turn === p.id && v.phase === 'play';
  const off = !c.online(p.id);
  return `<div class="seat mm-seat ${turn ? 'turn' : ''}" data-pid="${p.id}">
    <div class="seat-head">${c.chip(p.id)}${v.closer === p.id ? '<span class="tag mm-tag-close" title="A tout retourné">FERMÉ</span>' : ''}</div>
    <div class="seat-stats">
      <span>VISIBLE <b>${p.visible}</b></span>
      <span>TOTAL <b>${p.total}</b></span>
      ${v.phase === 'reveal' ? `<span>DÉPART <b>${Math.min(p.revealed, v.reveal)}/${v.reveal}</b></span>` : ''}
    </div>
    ${grid(p, { small: true, cell: (cell, i) => mmCard(cell, { small: true, fresh: v.last && v.last.pid === p.id && v.last.cell === i }) })}
    ${off && v.phase !== 'score' && v.phase !== 'over' ? '<span class="tiny muted">ABSENT</span>' : ''}
  </div>`;
}

function status(v, c, meP) {
  const myTurn = v.turn === c.me;
  switch (v.phase) {
    case 'reveal':
      if (meP && meP.revealed < v.reveal) return `À TOI : RETOURNE ${v.reveal - meP.revealed} CARTE${v.reveal - meP.revealed > 1 ? 'S' : ''} DE TA GRILLE`;
      return 'ON ATTEND QUE TOUT LE MONDE RETOURNE 2 CARTES…';
    case 'play': {
      if (!myTurn) {
        const what = v.drawn != null ? `A PIOCHÉ UN ${v.drawn} ET RÉFLÉCHIT…` : 'JOUE…';
        return `${c.name(v.turn)} ${what}`;
      }
      if (v.drawn != null) {
        if (mode === 'flip') return `À TOI : CHOISIS LA CARTE CACHÉE À RETOURNER (LE ${v.drawn} VA À LA DÉFAUSSE)`;
        return `À TOI : CHOISIS LA CARTE À REMPLACER PAR LE ${v.drawn}`;
      }
      if (mode === 'take') return `À TOI : CHOISIS LA CARTE À REMPLACER PAR LE ${v.discardTop}`;
      return 'À TOI : PIOCHE, OU PRENDS LA CARTE DE LA DÉFAUSSE';
    }
    case 'score': return 'FIN DE LA MANCHE';
    default: return '';
  }
}

function results(v, c) {
  const rows = [...v.results].sort((a, b) => a.total - b.total).map((r) => `
    <tr class="${r.doubled ? 'lost' : 'ok'}">
      <td class="r-name">${c.chip(r.pid, { you: false })}${r.closer ? ' <span class="tag mm-tag-close">FERMÉ</span>' : ''}</td>
      <td>${r.raw}</td>
      <td>${r.doubled ? '×2 !' : '-'}</td>
      <td>${r.score > 0 ? '+' : ''}${r.score}</td>
      <td><b>${r.total}</b></td>
    </tr>`).join('');
  return `<table class="results mm-results">
    <thead><tr><th></th><th>MANCHE</th><th>DOUBLÉ</th><th>POINTS</th><th>TOTAL</th></tr></thead>
    <tbody>${rows}</tbody></table>
    <p class="muted tiny center">LA PARTIE S’ARRÊTE À ${v.limit} POINTS. LE PLUS PETIT TOTAL GAGNE.</p>
    ${c.seated && v.phase === 'score' ? '<button class="btn btn-big btn-green" data-next>MANCHE SUIVANTE</button>' : ''}`;
}

function render(root, c) {
  const v = c.view;
  const meP = v.players.find((p) => p.id === c.me);
  const i = v.players.findIndex((p) => p.id === c.me);
  const others = i < 0 ? v.players : [...v.players.slice(i + 1), ...v.players.slice(0, i)];
  const myTurn = v.phase === 'play' && v.turn === c.me;

  // mode cohérent avec l'état serveur
  if (!myTurn) mode = null;
  else if (v.drawn != null && mode !== 'flip') mode = 'swap';
  else if (v.drawn == null && mode !== 'take') mode = null;
  if (mode === 'flip' && meP && meP.hidden === 0) mode = 'swap';
  const drawnFresh = v.drawn != null && v.drawn !== lastDrawn;
  lastDrawn = v.drawn;

  // ma grille : quelles cases sont cliquables, et avec quel aperçu
  const placing = mode === 'take' ? v.discardTop : mode === 'swap' ? v.drawn : null;
  const myCell = (cell, k) => {
    const fresh = v.last && v.last.pid === c.me && v.last.cell === k;
    if (!cell) return mmCard(null, { i: k });
    if (v.phase === 'reveal') {
      const can = meP.revealed < v.reveal && !cell.up;
      return mmCard(cell, { tag: 'button', i: k, can, pick: can, fresh, title: can ? 'RETOURNER CETTE CARTE' : '' });
    }
    if (myTurn && placing != null) {
      return mmCard(cell, { tag: 'button', i: k, can: true, pick: true, fresh, hint: hintFor(meP, k, placing), title: `REMPLACER PAR LE ${placing}` });
    }
    if (myTurn && mode === 'flip') {
      const can = !cell.up;
      return mmCard(cell, { tag: 'button', i: k, can, pick: can, fresh, title: can ? 'RETOURNER CETTE CARTE' : '' });
    }
    return mmCard(cell, { i: k, fresh });
  };

  const canDraw = myTurn && v.drawn == null && mode !== 'take';
  const canTake = myTurn && v.drawn == null && v.discardTop != null;
  const lastRound = v.closer && v.phase === 'play';
  const absent = v.players.filter((p) => !c.online(p.id) && (
    (v.phase === 'reveal' && p.revealed < v.reveal) || (v.phase === 'play' && v.turn === p.id)));

  let controls = '';
  if (v.phase === 'score' || v.phase === 'over') {
    controls = results(v, c);
  } else if (myTurn && v.drawn != null) {
    controls = `<div class="actions-row">
      <button class="btn ${mode === 'swap' ? 'btn-green' : 'btn-dark'}" data-mode="swap" aria-pressed="${mode === 'swap'}">ÉCHANGER AVEC UNE CARTE</button>
      <button class="btn ${mode === 'flip' ? 'btn-green' : 'btn-dark'}" data-mode="flip" aria-pressed="${mode === 'flip'}" ${meP.hidden ? '' : 'disabled'}>DÉFAUSSER ET RETOURNER</button>
    </div>`;
  } else if (myTurn && mode === 'take') {
    controls = '<div class="actions-row"><button class="btn btn-dark" data-cancel>ANNULER</button></div>';
  }
  if (c.seated && absent.length) {
    controls += `<div class="actions-row"><button class="btn btn-small btn-yellow" data-afk>JOUER POUR ${absent.length > 1 ? 'LES ABSENTS' : esc(c.name(absent[0].id)) + ' (ABSENT)'}</button></div>`;
  }

  root.innerHTML = `
    <div class="g-head">
      <span class="round-label">MANCHE ${v.round}</span>
      <span class="muted tiny">LE PLUS BAS GAGNE · FIN À ${v.limit} PTS</span>
    </div>
    <div class="seats">${others.map((p) => seat(p, v, c)).join('')}</div>
    <div class="felt mm-felt">
      <div class="mm-pile">
        <button class="pile ${canDraw ? 'can' : ''}" data-draw ${canDraw ? '' : 'disabled'} title="Pioche">
          ${v.deckCount ? `<div class="card back"><span>${v.deckCount}</span></div>` : '<div class="card empty"></div>'}
        </button>
        <span class="slot-name">PIOCHE</span>
      </div>
      ${v.drawn != null ? `<div class="mm-pile mm-drawn">
        ${mmCard({ v: v.drawn, up: true }, { fresh: drawnFresh })}
        <span class="slot-name">PIOCHÉE PAR ${esc(c.name(v.turn))}</span>
      </div>` : ''}
      <div class="mm-pile">
        ${v.discardTop != null
          ? mmCard({ v: v.discardTop, up: true }, { tag: 'button', can: canTake, pick: mode === 'take', title: canTake ? 'PRENDRE CETTE CARTE' : 'DÉFAUSSE' })
          : '<div class="card empty"></div>'}
        <span class="slot-name">DÉFAUSSE</span>
      </div>
      ${lastRound ? `<div class="mm-last">DERNIER TOUR !<small>${esc(c.name(v.closer))} A TOUT RETOURNÉ</small></div>` : ''}
    </div>
    <div class="status ${myTurn || (v.phase === 'reveal' && meP && meP.revealed < v.reveal) ? 'my-turn' : ''}">${status(v, c, meP)}</div>
    ${controls}
    ${meP ? `<div class="my-zone">
      <div class="seat mine ${myTurn ? 'turn' : ''}" data-pid="${meP.id}">
        <div class="seat-head">${c.chip(meP.id)}${v.closer === meP.id ? '<span class="tag mm-tag-close">FERMÉ</span>' : ''}</div>
        <div class="seat-stats"><span>VISIBLE <b>${meP.visible}</b></span><span>CACHÉES <b>${meP.hidden}</b></span><span>TOTAL <b>${meP.total}</b></span></div>
      </div>
      <div class="mm-mine" data-pid="${meP.id}">${grid(meP, { cell: myCell })}</div>
    </div>` : '<p class="muted tiny center">TU REGARDES CETTE PARTIE.</p>'}
  `;

  $('[data-draw]', root)?.addEventListener('click', () => { if (canDraw) c.act({ type: 'draw' }); });
  const discardBtn = $('.mm-pile button.mm', root);
  discardBtn?.addEventListener('click', () => {
    if (!canTake) return;
    mode = mode === 'take' ? null : 'take';
    c.sfx.click();
    render(root, c);
  });
  for (const b of $$('[data-mode]', root)) {
    b.addEventListener('click', () => { mode = b.dataset.mode; c.sfx.click(); render(root, c); });
  }
  $('[data-cancel]', root)?.addEventListener('click', () => { mode = null; render(root, c); });
  for (const b of $$('.mm-mine button[data-cell]:not(:disabled)', root)) {
    b.addEventListener('click', () => {
      const cell = Number(b.dataset.cell);
      if (v.phase === 'reveal') c.act({ type: 'reveal', cell });
      else if (mode === 'take') { mode = null; c.act({ type: 'swap', cell, from: 'discard' }); }
      else if (mode === 'swap') c.act({ type: 'swap', cell });
      else if (mode === 'flip') c.act({ type: 'flip', cell });
    });
  }
  $('[data-next]', root)?.addEventListener('click', () => c.act({ type: 'next' }));
  $('[data-afk]', root)?.addEventListener('click', () => c.act({ type: 'afk' }));

  const key = `${v.round}:${v.turn}:${v.phase}`;
  if (myTurn && key !== lastTurnKey) c.sfx.turn();
  lastTurnKey = key;
}

const gridOf = (pid) => $(`.mm-seat[data-pid="${pid}"] .mm-grid`) || $(`.mm-mine[data-pid="${pid}"] .mm-grid`);

function onEvents(list, by, c) {
  for (const e of list) {
    const mine = e.pid === c.me;
    switch (e.type) {
      case 'reveal': c.sfx.card(); break;
      case 'first':
        c.sfx.turn();
        c.toast(`${mine ? 'TU COMMENCES' : c.name(e.pid) + ' COMMENCE'} (PLUS GROS TOTAL : ${e.sum})`, 2800);
        break;
      case 'draw': c.sfx.draw(1); break;
      case 'swap':
        c.sfx.card();
        if (!mine && e.from === 'discard') c.toast(`${c.name(e.pid)} PREND LE ${e.v} DE LA DÉFAUSSE`);
        if (e.auto) c.toast(`${c.name(e.pid)} (ABSENT) A JOUÉ AUTOMATIQUEMENT`);
        break;
      case 'flip': c.sfx.card(); if (e.auto) c.toast(`${c.name(e.pid)} (ABSENT) A JOUÉ AUTOMATIQUEMENT`); break;
      case 'column':
        c.sfx.good();
        c.toast(`${mine ? 'TU ÉLIMINES' : c.name(e.pid) + ' ÉLIMINE'} UNE COLONNE DE ${e.v} !`, 2600);
        setTimeout(() => c.burstOn(gridOf(e.pid), { count: 40, speed: 2.4, colors: ['#73eff7', '#a7f070', '#ffcd75'] }), 60);
        break;
      case 'close':
        c.sfx.alert();
        c.shake(2, 250);
        c.toast(`${mine ? 'TU AS' : c.name(e.pid) + ' A'} TOUT RETOURNÉ : DERNIER TOUR !`, 3200);
        break;
      case 'roundEnd': {
        const me = e.results.find((r) => r.pid === c.me);
        const best = Math.min(...e.results.map((r) => r.score));
        const doubled = e.results.find((r) => r.doubled);
        if (doubled) c.toast(`${doubled.pid === c.me ? 'TES POINTS SONT DOUBLÉS' : c.name(doubled.pid) + ' : POINTS DOUBLÉS'} !`, 3200);
        if (!list.some((x) => x.type === 'over')) {
          if (me && me.score === best) { c.sfx.good(); c.confettiRain(1000); } else if (me) c.sfx.bad();
        }
        break;
      }
      case 'round': c.toast(`MANCHE ${e.round} : RETOURNEZ 2 CARTES !`); c.sfx.coin(); break;
      default: break;
    }
  }
}

function reset() { mode = null; lastTurnKey = null; lastDrawn = null; }

const tile = () => [-2, 0, 12].map((v) => mmCard({ v, up: true }, { small: true })).join('');

export default { render, onEvents, reset, tile };
