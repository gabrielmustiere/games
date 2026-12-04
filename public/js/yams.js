/* PIXEL TABLE — interface du Yams */
import { $, $$, esc } from './core.js';
import { die } from './cards.js';

const LABELS = {
  n1: 'AS (1)', n2: 'DEUX', n3: 'TROIS', n4: 'QUATRE', n5: 'CINQ', n6: 'SIX',
  brelan: 'BRELAN', carre: 'CARRÉ', full: 'FULL', petite: 'P. SUITE', grande: 'G. SUITE', yams: 'YAMS', chance: 'CHANCE',
};
const HINTS = {
  n1: 'Somme des 1', n2: 'Somme des 2', n3: 'Somme des 3', n4: 'Somme des 4', n5: 'Somme des 5', n6: 'Somme des 6',
  brelan: '3 dés identiques : somme des 5 dés', carre: '4 dés identiques : somme des 5 dés', full: 'Brelan + paire : 25',
  petite: '4 dés qui se suivent : 30', grande: '5 dés qui se suivent : 40', yams: '5 dés identiques : 50', chance: 'Somme des 5 dés',
};

let keep = [false, false, false, false, false];
let turnKey = null;
let rollingUntil = 0;

function render(root, c) {
  const v = c.view;
  const current = v.players.find((p) => p.id === v.turn);
  const myTurn = v.turn === c.me && v.phase === 'play';
  const key = `${v.turn}:${current?.filled}`;
  if (key !== turnKey) {
    if (myTurn && turnKey !== null) c.sfx.turn();
    turnKey = key;
    keep = [false, false, false, false, false];
  }
  const rolled = v.dice != null;
  const canKeep = myTurn && rolled && v.rollsLeft > 0;
  const rolling = Date.now() < rollingUntil;
  const canRoll = myTurn && v.rollsLeft > 0 && !(rolled && keep.every(Boolean));

  const dice = (v.dice || [0, 0, 0, 0, 0]).map((d, i) => die(d, {
    tag: canKeep ? 'button' : 'div',
    i,
    kept: myTurn ? keep[i] && rolled : v.kept[i] && rolled,
    rolling: rolling && !v.kept[i],
  })).join('');

  let msg;
  if (v.phase !== 'play') msg = 'PARTIE TERMINÉE';
  else if (myTurn) msg = !rolled ? 'À TOI : LANCE LES DÉS !' : v.rollsLeft ? 'GARDE DES DÉS ET RELANCE, OU CHOISIS UNE CASE' : 'CHOISIS UNE CASE';
  else msg = `${c.name(v.turn)} JOUE (TOUR ${Math.min(13, (current?.filled ?? 0) + 1)}/13)`;

  const cols = v.players;
  const cell = (p, k) => {
    const val = p.sheet[k];
    if (val != null) return `<td class="filled ${val === 0 ? 'zero' : ''}">${val}</td>`;
    if (p.id === v.turn && v.preview && k in v.preview) {
      const pv = v.preview[k];
      return myTurn
        ? `<td><button class="cell-pick ${pv ? '' : 'zero'}" data-cat="${k}" title="${HINTS[k]}">${pv}</button></td>`
        : `<td class="ghost">${pv}</td>`;
    }
    return '<td></td>';
  };
  const row = (k) => `<tr><th title="${HINTS[k]}">${LABELS[k]}</th>${cols.map((p) => cell(p, k)).join('')}</tr>`;
  const sumRow = (label, f, cls = '') => `<tr class="sum ${cls}"><th>${label}</th>${cols.map((p) => `<td>${f(p)}</td>`).join('')}</tr>`;

  root.innerHTML = `
    <div class="g-head">
      <span class="round-label">YAMS</span>
      <span class="muted tiny">${myTurn && rolled ? `${v.rollsLeft} LANCER${v.rollsLeft > 1 ? 'S' : ''} RESTANT${v.rollsLeft > 1 ? 'S' : ''}` : ''}</span>
    </div>
    <div class="felt yams-felt">
      <div class="dice-row">${dice}</div>
      ${myTurn ? `<button class="btn btn-big btn-green roll-btn" data-roll ${canRoll ? '' : 'disabled'}>${rolled ? `RELANCER (${v.rollsLeft})` : 'LANCER !'}</button>` : ''}
      ${canKeep ? '<p class="muted tiny">CLIQUE SUR UN DÉ POUR LE GARDER</p>' : ''}
    </div>
    <div class="status ${myTurn ? 'my-turn' : ''}">${msg}</div>
    <div class="sheet-wrap">
      <table class="sheet">
        <thead><tr><th></th>${cols.map((p) => `<th class="${p.id === v.turn ? 'turn' : ''} ${p.id === c.me ? 'me' : ''}" title="${esc(c.name(p.id))}">
          <img class="avatar" src="${c.avatar(p.id)}" alt=""><span>${esc(c.name(p.id).slice(0, 6))}</span></th>`).join('')}</tr></thead>
        <tbody>
          ${v.cats.slice(0, 6).map(row).join('')}
          ${sumRow('SOUS-TOTAL', (p) => `${p.upper}<small>/63</small>`)}
          ${sumRow('BONUS', (p) => (p.bonus ? '+35' : '-'), 'bonus')}
          ${v.cats.slice(6).map(row).join('')}
          ${sumRow('TOTAL', (p) => p.total, 'total')}
        </tbody>
      </table>
    </div>
  `;

  for (const b of $$('.dice-row button.d6', root)) {
    b.addEventListener('click', () => {
      const i = Number(b.dataset.i);
      keep[i] = !keep[i];
      c.sfx.click();
      render(root, c);
    });
  }
  $('[data-roll]', root)?.addEventListener('click', () => c.act({ type: 'roll', keep: rolled ? keep : [] }));
  for (const b of $$('[data-cat]', root)) b.addEventListener('click', () => c.act({ type: 'score', cat: b.dataset.cat }));
}

function onEvents(list, by, c) {
  for (const e of list) {
    if (e.type === 'roll') {
      rollingUntil = Date.now() + 450;
      c.sfx.dice();
      const counts = {};
      for (const d of e.dice) counts[d] = (counts[d] || 0) + 1;
      if (Object.values(counts).includes(5)) {
        setTimeout(() => c.burstOn($('.dice-row'), { count: 60, speed: 3 }), 80);
        c.toast(`${c.name(e.pid)} : 5 DÉS IDENTIQUES !`);
      }
    }
    if (e.type === 'score') {
      if (e.yams) { c.sfx.win(); c.confettiRain(1500); c.shake(2, 300); } else if (e.pts === 0) c.sfx.bad(); else c.sfx.good();
      if (e.pid !== c.me) c.toast(`${c.name(e.pid)} : ${e.pts} EN ${LABELS[e.cat]}`);
    }
  }
}

function reset() { keep = [false, false, false, false, false]; turnKey = null; rollingUntil = 0; }

export default { render, onEvents, reset };
