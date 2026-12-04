/* PIXEL TABLE — interface du tarot africain */
import { $, $$, HEART_URL, HEART_OFF_URL } from './core.js';
import { tarotCard, cardBack } from './cards.js';

let pendingExcuse = false; // l'Excuse a été cliquée : on attend 0 ou 22
let lastTurnKey = null;
let seenTrick = new Set();

function hearts(lives, max) {
  if (max > 8) return `<img src="${HEART_URL}" alt=""> <b>${Math.max(0, lives)}</b>`;
  let h = '';
  for (let i = 0; i < max; i++) h += `<img src="${i < lives ? HEART_URL : HEART_OFF_URL}" alt="">`;
  return h;
}

function seat(p, v, c, { mine = false } = {}) {
  const cards = mine ? '' : p.front != null
    ? `<div class="front" title="Sa carte, sur son front">${tarotCard(p.front, { small: true })}</div>`
    : Array.from({ length: p.handCount }, () => cardBack({ small: true })).join('');
  return `<div class="seat ${v.turn === p.id ? 'turn' : ''} ${p.alive ? '' : 'dead'} ${mine ? 'mine' : ''}" data-pid="${p.id}">
    <div class="seat-head">${c.chip(p.id)}${v.dealer === p.id && v.phase !== 'over' ? '<span class="tag tag-dealer" title="Donneur">D</span>' : ''}</div>
    <div class="lives" title="${Math.max(0, p.lives)} vie(s)">${hearts(p.lives, v.lives)}</div>
    ${p.alive ? `<div class="seat-stats">
      <span>ANNONCE <b>${p.bid ?? '-'}</b></span>
      <span>PLIS <b class="${p.bid != null && p.won > p.bid ? 'over-bid' : ''}">${p.won}</b></span>
    </div>` : '<div class="seat-stats muted">ÉLIMINÉ</div>'}
    ${cards ? `<div class="seat-cards">${cards}</div>` : ''}
  </div>`;
}

function status(v, c) {
  const who = c.name(v.turn);
  const mine = v.turn === c.me;
  switch (v.phase) {
    case 'bid': return mine ? 'À TOI D’ANNONCER TES PLIS' : `${who} ANNONCE...`;
    case 'excuse': return mine ? 'TU AVAIS L’EXCUSE ! COMBIEN VAUT-ELLE ?' : `${who} AVAIT L’EXCUSE ET CHOISIT SA VALEUR...`;
    case 'play': {
      const lead = v.trickDone ? `${c.name(v.trickWinner)} PREND LE PLI. ` : '';
      return lead + (mine ? 'À TOI DE JOUER' : `${who} JOUE...`);
    }
    case 'score': return 'FIN DE LA MANCHE';
    default: return '';
  }
}

function render(root, c) {
  const v = c.view;
  const meP = v.players.find((p) => p.id === c.me);
  // les autres, dans l'ordre de la table en partant de moi
  const i = v.players.findIndex((p) => p.id === c.me);
  const others = i < 0 ? v.players : [...v.players.slice(i + 1), ...v.players.slice(0, i)];
  const myTurn = v.turn === c.me;
  if (!(myTurn && v.phase === 'play')) pendingExcuse = false;

  const trickIds = v.trick.map((t) => t.pid + ':' + t.card);
  const trick = v.trick.map((t) => `
    <div class="trick-slot">
      ${tarotCard(t.card, { value: t.card === 0 ? t.value : null, enter: !seenTrick.has(t.pid + ':' + t.card), win: v.trickDone && t.pid === v.trickWinner })}
      <span class="slot-name">${c.name(t.pid)}</span>
    </div>`).join('');
  seenTrick = new Set(trickIds);

  let controls = '';
  if (v.phase === 'bid' && myTurn) {
    controls = `<div class="bid-pad"><span class="muted">COMBIEN DE PLIS ?</span><div>
      ${Array.from({ length: v.cards + 1 }, (_, n) => `<button class="btn ${n === v.forbidden ? '' : 'btn-yellow'}" data-bid="${n}" ${n === v.forbidden ? 'disabled title="Interdit : le total des annonces tomberait juste"' : ''}>${n}</button>`).join('')}
    </div>${v.forbidden != null ? `<p class="muted tiny">TU ANNONCES EN DERNIER : ${v.forbidden} EST INTERDIT</p>` : ''}</div>`;
  } else if (v.phase === 'excuse' && myTurn) {
    controls = `<div class="bid-pad"><span class="muted">L’EXCUSE VAUT...</span><div>
      <button class="btn btn-blue" data-exc="0">0</button><button class="btn btn-red" data-exc="22">22</button></div></div>`;
  } else if (pendingExcuse) {
    controls = `<div class="bid-pad"><span class="muted">TU JOUES L’EXCUSE. ELLE VAUT...</span><div>
      <button class="btn btn-blue" data-play-exc="0">0 (LA PLUS FAIBLE)</button><button class="btn btn-red" data-play-exc="22">22 (LA PLUS FORTE)</button>
      <button class="btn btn-dark" data-cancel>ANNULER</button></div></div>`;
  } else if (v.phase === 'score' || (v.phase === 'over' && v.results)) {
    controls = `<table class="results"><thead><tr><th></th><th>ANNONCE</th><th>PLIS</th><th>PERTE</th><th>VIES</th></tr></thead><tbody>
      ${v.results.map((r) => `<tr class="${r.loss ? 'lost' : 'ok'}"><td class="r-name">${c.chip(r.pid, { you: false })}</td><td>${r.bid}</td><td>${r.won}</td>
        <td>${r.loss ? '-' + r.loss : 'OK'}</td><td>${Math.max(0, r.lives)}${r.lives <= 0 ? ' OUT' : ''}</td></tr>`).join('')}
      </tbody></table>
      ${c.seated && v.phase === 'score' ? '<button class="btn btn-big btn-green" data-next>MANCHE SUIVANTE</button>' : ''}`;
  }

  let hand = '';
  if (meP && meP.alive && v.phase !== 'over') {
    if (v.blind && v.phase !== 'score') {
      hand = `<div class="hand blind">${cardBack({ label: '?' })}<p class="muted tiny">TA CARTE EST SUR TON FRONT :<br>TU VOIS CELLES DES AUTRES, PAS LA TIENNE.</p></div>`;
    } else if (v.hand) {
      const canPlay = myTurn && v.phase === 'play' && !pendingExcuse;
      hand = `<div class="hand">${v.hand.map((n) => tarotCard(n, { tag: 'button', playable: canPlay })).join('')}</div>`;
    }
  }

  root.innerHTML = `
    <div class="g-head">
      <span class="round-label">MANCHE ${v.round} · ${v.cards} CARTE${v.cards > 1 ? 'S' : ''}${v.blind ? ' · À L’AVEUGLE' : ''}</span>
      <span class="muted tiny">${bidSummary(v)}</span>
    </div>
    <div class="seats">${others.map((p) => seat(p, v, c)).join('')}</div>
    <div class="felt">
      <div class="trick">${trick || '<span class="muted tiny">LE PLI EST VIDE</span>'}</div>
    </div>
    <div class="status ${myTurn ? 'my-turn' : ''}">${status(v, c)}</div>
    ${controls}
    ${meP ? `<div class="my-zone">${seat(meP, v, c, { mine: true })}${hand}</div>` : '<p class="muted tiny center">TU REGARDES CETTE PARTIE.</p>'}
  `;

  for (const b of $$('[data-bid]', root)) b.addEventListener('click', () => c.act({ type: 'bid', bid: Number(b.dataset.bid) }));
  for (const b of $$('[data-exc]', root)) b.addEventListener('click', () => c.act({ type: 'excuse', as: Number(b.dataset.exc) }));
  for (const b of $$('[data-play-exc]', root)) {
    b.addEventListener('click', () => { pendingExcuse = false; c.act({ type: 'play', card: 0, as: Number(b.dataset.playExc) }); });
  }
  $('[data-cancel]', root)?.addEventListener('click', () => { pendingExcuse = false; render(root, c); });
  $('[data-next]', root)?.addEventListener('click', () => c.act({ type: 'next' }));
  for (const b of $$('.hand button.card.playable', root)) {
    b.addEventListener('click', () => {
      const n = Number(b.dataset.card);
      if (n === 0) { pendingExcuse = true; c.sfx.click(); render(root, c); return; }
      c.act({ type: 'play', card: n });
    });
  }

  const key = `${v.round}:${v.phase}:${v.turn}:${v.trick.length}`;
  if (myTurn && key !== lastTurnKey && (v.phase === 'bid' || v.phase === 'play' || v.phase === 'excuse')) c.sfx.turn();
  lastTurnKey = key;
}

function bidSummary(v) {
  if (v.phase === 'over') return '';
  const total = v.players.reduce((t, p) => t + (p.bid ?? 0), 0);
  return `ANNONCES ${total} / ${v.cards} PLI${v.cards > 1 ? 'S' : ''}`;
}

function onEvents(list, by, c) {
  for (const e of list) {
    if (e.type === 'bid') { c.sfx.click(); if (e.pid !== c.me) c.toast(`${c.name(e.pid)} ANNONCE ${e.bid}`); }
    if (e.type === 'excuse') c.toast(`L’EXCUSE DE ${c.name(e.pid)} VAUT ${e.as}`);
    if (e.type === 'play') c.sfx.card();
    if (e.type === 'trick') {
      c.sfx.trick();
      setTimeout(() => c.burstOn($('.trick .card.win'), { count: 24, speed: 2, colors: ['#ffcd75', '#a7f070', '#f4f4f4'] }), 60);
    }
    if (e.type === 'roundEnd') {
      const mine = e.results.find((r) => r.pid === c.me);
      if (mine) {
        if (mine.loss) { c.sfx.bad(); c.shake(2, 280); } else c.sfx.good();
      }
      const dead = e.results.filter((r) => r.lives <= 0);
      if (dead.length) c.toast(`${dead.map((r) => c.name(r.pid)).join(', ')} ${dead.length > 1 ? 'SONT ÉLIMINÉS' : 'EST ÉLIMINÉ'} !`, 3000);
    }
    if (e.type === 'round') c.toast(`MANCHE ${e.round} · ${e.cards} CARTE${e.cards > 1 ? 'S' : ''}${e.cards === 1 ? ' SUR LE FRONT !' : ''}`);
  }
}

function reset() { pendingExcuse = false; lastTurnKey = null; seenTrick = new Set(); }

export default { render, onEvents, reset };
