/* PIXEL TABLE — interface du 8 américain */
import { $, $$ } from './core.js';
import { playingCard, cardBack, SUIT_URL, SUIT_NAMES, rankOf } from './cards.js';

let pendingEight = null; // un 8 cliqué : on attend la couleur
let lastTurnKey = null;
let lastTop = null;

function seat(p, v, c) {
  const fan = Array.from({ length: Math.min(p.count, 12) }, () => cardBack({ small: true })).join('');
  const canDenounce = c.seated && p.id !== c.me && p.count === 1 && !p.announced && v.phase === 'play';
  return `<div class="seat ${v.turn === p.id ? 'turn' : ''}" data-pid="${p.id}">
    <div class="seat-head">${c.chip(p.id)}</div>
    <div class="seat-stats"><span>CARTES <b>${p.count}</b></span><span>POINTS <b>${p.score}</b></span></div>
    ${p.id === c.me ? '' : `<div class="seat-cards fan">${fan}${p.count > 12 ? `<span class="more">+${p.count - 12}</span>` : ''}</div>`}
    ${p.announced && p.count === 1 ? '<div class="shout">CARTE !</div>' : ''}
    ${canDenounce ? `<button class="btn btn-small btn-red denounce" data-denounce="${p.id}">IL N’A PAS DIT CARTE !</button>` : ''}
  </div>`;
}

function status(v, c) {
  if (v.phase === 'score') return `${c.name(v.winnerOfManche)} A VIDÉ SA MAIN !`;
  if (v.phase !== 'play') return '';
  const mine = v.turn === c.me;
  if (mine && v.drawn) return v.playable.includes(v.drawn) ? 'LA CARTE PIOCHÉE PASSE : POSE-LA OU PASSE' : 'LA CARTE PIOCHÉE NE PASSE PAS : PASSE';
  if (mine && v.penalty) return `POSE UN 2 OU PIOCHE ${v.penalty} !`;
  if (mine) return 'À TOI DE JOUER';
  return `${c.name(v.turn)} JOUE...${v.penalty ? ` (+${v.penalty} EN ATTENTE)` : ''}`;
}

function render(root, c) {
  const v = c.view;
  const meP = v.players.find((p) => p.id === c.me);
  const i = v.players.findIndex((p) => p.id === c.me);
  const others = i < 0 ? v.players : [...v.players.slice(i + 1), ...v.players.slice(0, i)];
  const myTurn = v.turn === c.me && v.phase === 'play';
  if (!myTurn) pendingEight = null;
  const playable = new Set(v.playable);
  const topChanged = v.top !== lastTop;
  lastTop = v.top;

  let controls = '';
  if (pendingEight) {
    controls = `<div class="bid-pad"><span class="muted">NOUVELLE COULEUR ?</span><div>
      ${['S', 'H', 'D', 'C'].map((s) => `<button class="btn btn-dark suit-pick" data-suit="${s}" title="${SUIT_NAMES[s]}"><img src="${SUIT_URL[s]}" alt="${SUIT_NAMES[s]}"></button>`).join('')}
      <button class="btn btn-dark" data-cancel>ANNULER</button></div></div>`;
  } else if (v.phase === 'score' || v.phase === 'over') {
    controls = `<table class="results"><thead><tr><th></th><th>RESTE</th><th>MANCHE</th><th>TOTAL</th></tr></thead><tbody>
      ${[...v.results].sort((a, b) => a.score - b.score).map((r) => `<tr class="${r.points ? 'lost' : 'ok'}"><td class="r-name">${c.chip(r.pid, { you: false })}</td>
        <td><div class="mini-hand">${r.hand.map((h) => playingCard(h, { small: true })).join('') || 'OK'}</div></td><td>+${r.points}</td><td>${r.score}</td></tr>`).join('')}
      </tbody></table>
      <p class="muted tiny center">LA PARTIE S’ARRÊTE À ${v.limit} POINTS. LE PLUS PETIT SCORE GAGNE.</p>
      ${c.seated && v.phase === 'score' ? '<button class="btn btn-big btn-green" data-next>MANCHE SUIVANTE</button>' : ''}`;
  } else if (meP && v.phase === 'play') {
    const canAnnounce = !meP.announced && (meP.count === 1 || (meP.count === 2 && myTurn));
    controls = `<div class="actions-row">
      ${myTurn && !v.drawn ? `<button class="btn ${v.penalty ? 'btn-red' : 'btn-blue'}" data-draw>${v.penalty ? `PIOCHER ${v.penalty}` : 'PIOCHER'}</button>` : ''}
      ${myTurn && v.drawn ? '<button class="btn btn-dark" data-pass>PASSER</button>' : ''}
      ${canAnnounce ? '<button class="btn btn-yellow shout-btn" data-announce>CARTE !</button>' : ''}
    </div>`;
  }

  const suitChanged = rankOf(v.top) === '8';
  root.innerHTML = `
    <div class="g-head">
      <span class="round-label">MANCHE ${v.manche}</span>
      <span class="muted tiny">FIN À ${v.limit} PTS</span>
    </div>
    <div class="seats">${others.map((p) => seat(p, v, c)).join('')}</div>
    <div class="felt huit-felt">
      <button class="pile ${myTurn && !v.drawn ? 'can' : ''}" data-draw ${myTurn && !v.drawn ? '' : 'disabled'} title="Pioche">
        ${v.deckCount ? cardBack({ label: String(v.deckCount) }) : '<div class="card empty"></div>'}
      </button>
      <div class="discard">${playingCard(v.top, { enter: topChanged })}</div>
      <div class="table-info">
        <div class="suit-now ${suitChanged ? 'forced' : ''}" title="Couleur demandée"><img src="${SUIT_URL[v.suit]}" alt=""><span>${SUIT_NAMES[v.suit]}</span></div>
        ${v.penalty ? `<div class="penalty">+${v.penalty}</div>` : ''}
        <div class="dir ${v.dir === 1 ? '' : 'rev'}" title="Sens du jeu">SENS<br>${v.dir === 1 ? '&gt;&gt;' : '&lt;&lt;'}</div>
      </div>
    </div>
    <div class="status ${myTurn ? 'my-turn' : ''}">${status(v, c)}</div>
    ${controls}
    ${meP ? `<div class="my-zone">${seat(meP, v, c)}
      <div class="hand">${(v.hand || []).map((h) => playingCard(h, { tag: 'button', playable: playable.has(h) && !pendingEight, dim: myTurn && !playable.has(h), enter: h === v.drawn })).join('')}</div>
    </div>` : '<p class="muted tiny center">TU REGARDES CETTE PARTIE.</p>'}
  `;

  for (const b of $$('.hand button.card.playable', root)) {
    b.addEventListener('click', () => {
      const id = b.dataset.card;
      if (rankOf(id) === '8') { pendingEight = id; c.sfx.click(); render(root, c); return; }
      c.act({ type: 'play', card: id });
    });
  }
  for (const b of $$('[data-suit]', root)) {
    b.addEventListener('click', () => { const id = pendingEight; pendingEight = null; c.act({ type: 'play', card: id, suit: b.dataset.suit }); });
  }
  $('[data-cancel]', root)?.addEventListener('click', () => { pendingEight = null; render(root, c); });
  for (const b of $$('[data-draw]', root)) b.addEventListener('click', () => c.act({ type: 'draw' }));
  $('[data-pass]', root)?.addEventListener('click', () => c.act({ type: 'pass' }));
  $('[data-announce]', root)?.addEventListener('click', () => c.act({ type: 'announce' }));
  for (const b of $$('[data-denounce]', root)) b.addEventListener('click', () => c.act({ type: 'denounce', target: b.dataset.denounce }));
  $('[data-next]', root)?.addEventListener('click', () => c.act({ type: 'next' }));

  const key = `${v.manche}:${v.turn}:${v.top}:${v.hasDrawn}`;
  if (myTurn && key !== lastTurnKey) c.sfx.turn();
  lastTurnKey = key;
}

function onEvents(list, by, c) {
  for (const e of list) {
    if (e.type === 'play') {
      c.sfx.card();
      const r = rankOf(e.card);
      if (r === '8') c.toast(`${c.name(e.pid)} JOUE UN 8 : ${SUIT_NAMES[e.suit]} !`);
      if (r === '2') setTimeout(() => c.burstOn($('.penalty'), { count: 16, speed: 1.8, colors: ['#b13e53', '#ef7d57'] }), 60);
    }
    if (e.type === 'skip') c.toast(`${c.name(e.pid)} PASSE SON TOUR`);
    if (e.type === 'reverse') c.toast('CHANGEMENT DE SENS !');
    if (e.type === 'draw') {
      c.sfx.draw(e.count);
      if (e.penalty) c.toast(`${c.name(e.pid)} PIOCHE ${e.count}`);
    }
    if (e.type === 'announce') {
      c.sfx.alert();
      c.toast(`${c.name(e.pid)} : CARTE !`);
      setTimeout(() => c.burstOn($(`.seat[data-pid="${e.pid}"] .shout`), { count: 18, speed: 1.6, colors: ['#ffcd75', '#f4f4f4'] }), 60);
    }
    if (e.type === 'denounce') {
      c.toast(`${c.name(e.pid)} DÉNONCE ${c.name(e.target)} : +2 !`, 3000);
      if (e.target === c.me) { c.sfx.bad(); c.shake(3, 350); } else c.sfx.draw(2);
    }
    if (e.type === 'mancheEnd') {
      if (e.pid === c.me) { c.sfx.good(); c.confettiRain(1200); } else c.sfx.bad();
    }
    if (e.type === 'manche') c.toast(`MANCHE ${e.manche} !`);
  }
}

function reset() { pendingEight = null; lastTurnKey = null; lastTop = null; }

export default { render, onEvents, reset };
