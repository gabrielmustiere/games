/* PIXEL TABLE — interface d'ABYSSES (plis coopératifs sous la mer) */
import { $, $$, esc, spriteUrl } from './core.js';

const COLOR_NAMES = { R: 'CORAIL', G: 'ALGUE', B: 'LAGON', Y: 'SABLE', S: 'SONAR' };
const KIND = { high: 'MA PLUS HAUTE', low: 'MA PLUS BASSE', only: 'MA SEULE' };
const KIND_SHORT = { high: '▲ MAX', low: '▼ MIN', only: '● SEULE' };
const KIND_3RD = { high: 'SA PLUS HAUTE', low: 'SA PLUS BASSE', only: 'SA SEULE' };
const TOKEN = { 1: '1', 2: '2', 3: '3', O: 'Ω' };

// Icônes pixel de chaque couleur
const ICONS = {
  R: spriteUrl([
    'k..k..k',
    'k.kk.kk',
    'kk.k.k.',
    '.kkkkk.',
    '..kkk..',
    '...k...',
    '..kkk..',
  ], { k: '#b13e53' }),
  G: spriteUrl([
    '.k...k.',
    'k...k..',
    '.k...k.',
    '..k.k..',
    '.k...k.',
    'k...k..',
    '.k.k.k.',
  ], { k: '#38b764' }),
  B: spriteUrl([
    '.......',
    '..kk...',
    '.k..k.k',
    'k....k.',
    '.......',
    '.kk..kk',
    'k..kk..',
  ], { k: '#3b5dc9' }),
  Y: spriteUrl([
    '...k...',
    '..kkk..',
    '.kk.kk.',
    'kkkkkkk',
    'k.k.k.k',
    'kkkkkkk',
    '.kkkkk.',
  ], { k: '#c98a2b' }),
  S: spriteUrl([
    'k......',
    '.k.....',
    'k.k....',
    '.k.k...',
    'k.k.k..',
    '.k.k.kk',
    'k.k.kkk',
  ], { k: '#73eff7' }),
};
const SUB_URL = spriteUrl([
  '....yy......',
  '...yyyy.....',
  '.yyyyyyyyyy.',
  'yywyywyywyyo',
  'yyyyyyyyyyyy',
  '.oooooooooo.',
], { y: '#ffcd75', o: '#ef7d57', w: '#73eff7' });
const FISH_URL = spriteUrl([
  '.kkk..k',
  'kwkkkkk',
  'kkkkkkk',
  '.kkk..k',
], { k: '#ef7d57', w: '#1a1c2c' });

let commMode = false;
let lastTurnKey = null;
let seenPlays = new Set();

const colorOf = (c) => c[0];
const rankOf = (c) => Number(c.slice(1));
const cardName = (c) => `${COLOR_NAMES[colorOf(c)]} ${rankOf(c)}`;
const cls = (list) => list.filter(Boolean).join(' ');

function abCard(id, { tag = 'div', playable = false, dim = false, enter = false, small = false, win = false, label = '', mission = '' } = {}) {
  const col = colorOf(id);
  return `<${tag} class="${cls(['card', 'abc', 'abc-' + col, playable && 'playable', dim && 'dim', enter && 'enter', small && 'small', win && 'win'])}"
    data-card="${id}" ${tag === 'button' ? 'type="button"' : ''} title="${cardName(id)}${mission ? ' · MISSION DE ' + esc(mission) : ''}">
    <span class="abc-num">${rankOf(id)}</span>
    <img class="abc-ico" src="${ICONS[col]}" alt="">
    ${!small ? `<span class="abc-name">${COLOR_NAMES[col]}</span>` : ''}
    ${mission ? `<span class="abc-target" title="Mission">◎</span>` : ''}
    ${label ? `<span class="c-tag abc-tag">${label}</span>` : ''}
  </${tag}>`;
}

const abBack = () => '<div class="card small ab-back"></div>';

function depthGauge(v) {
  const cells = [];
  for (let d = 1; d <= v.goal; d++) {
    const state = d < v.depth ? 'done' : d === v.depth ? 'now' : '';
    cells.push(`<span class="ab-cell ${state}" title="PROFONDEUR ${d}">${d === v.depth ? `<img class="ab-sub" src="${SUB_URL}" alt="">` : ''}</span>`);
  }
  return `<div class="ab-gauge" aria-label="Profondeur ${v.depth} sur ${v.goal}">
    <span class="tiny muted">SURFACE</span>
    <div class="ab-cells">${cells.join('')}</div>
    <span class="tiny muted">${v.goal * 100} M</span>
    <img class="ab-fish" src="${FISH_URL}" alt="">
    <i class="ab-bubble b1"></i><i class="ab-bubble b2"></i><i class="ab-bubble b3"></i>
  </div>`;
}

function missionState(m) {
  if (m.done) return '<span class="ab-ok">RÉUSSIE</span>';
  if (m.failed) return '<span class="ab-ko">RATÉE</span>';
  return '<span class="muted">EN ATTENTE</span>';
}

function missions(v, c) {
  const myDraft = v.phase === 'draft' && v.turn === c.me;
  const items = v.missions.map((m) => {
    const pick = myDraft && !m.owner;
    return `<div class="ab-mission ${m.done ? 'done' : ''} ${m.failed ? 'failed' : ''} ${m.owner === c.me ? 'mine' : ''}" data-mission="${m.card}">
      ${m.token ? `<span class="ab-token" title="${m.token === 'O' ? 'EN TOUT DERNIER' : 'ORDRE ' + m.token}">${TOKEN[m.token]}</span>` : ''}
      ${pick ? abCard(m.card, { tag: 'button', playable: true, small: true }) : abCard(m.card, { small: true })}
      <div class="ab-m-info">
        ${m.owner ? `<span class="ab-owner">${c.chip(m.owner)}</span>` : `<span class="muted">${pick ? 'CLIQUE POUR LA PRENDRE' : 'À PRENDRE'}</span>`}
        ${m.owner ? missionState(m) : ''}
      </div>
    </div>`;
  }).join('');
  const hasOrder = v.missions.some((m) => m.token);
  return `<div class="ab-missions">
    <div class="ab-m-head"><span class="round-label">MISSIONS</span>${hasOrder ? '<span class="tiny muted">1 → 2 → 3 DANS L’ORDRE · Ω EN DERNIER</span>' : ''}
      ${v.outCard ? `<span class="ab-out" title="Retirée du paquet pour cette plongée">CARTE HORS JEU : ${abCard(v.outCard, { small: true })}<b>${cardName(v.outCard)}</b></span>` : ''}</div>
    <div class="ab-m-list">${items}</div>
  </div>`;
}

function commBadge(p) {
  if (!p.comm) return '';
  return `<div class="ab-comm ${p.comm.played ? 'played' : ''}" title="Carte révélée">
    ${abCard(p.comm.card, { small: true })}<span class="tiny">${KIND_SHORT[p.comm.kind]}${p.comm.played ? '<br>JOUÉE' : ''}</span>
  </div>`;
}

function seat(p, v, c, { mine = false } = {}) {
  const offline = !c.online(p.id);
  const canAuto = c.seated && !mine && offline && v.turn === p.id && (v.phase === 'draft' || v.phase === 'play');
  const backs = Array.from({ length: Math.min(p.count, 8) }, abBack).join('');
  const owned = v.missions.filter((m) => m.owner === p.id).length;
  return `<div class="seat ${v.turn === p.id ? 'turn' : ''} ${mine ? 'mine' : ''}" data-pid="${p.id}">
    <div class="seat-head">${c.chip(p.id)}${v.captain === p.id ? '<span class="tag tag-dealer" title="Capitaine : avait le SONAR 4">CAPITAINE</span>' : ''}</div>
    <div class="seat-stats"><span>CARTES <b>${p.count}</b></span><span>PLIS <b>${p.won}</b></span><span>MISSIONS <b>${owned}</b></span>
      ${p.commUsed ? '' : `<img class="ab-radio" src="${ICONS.S}" alt="" title="Peut encore révéler une carte">`}</div>
    ${!mine && backs ? `<div class="seat-cards fan">${backs}${p.count > 8 ? `<span class="more">+${p.count - 8}</span>` : ''}</div>` : ''}
    ${commBadge(p)}
    ${canAuto ? `<button class="btn btn-small btn-red" data-auto="${p.id}">HORS LIGNE : JOUER POUR LUI</button>` : ''}
  </div>`;
}

function failText(r, c) {
  switch (r.reason) {
    case 'wrong': return `${cardName(r.card)} REMPORTÉE PAR ${c.name(r.by)} AU LIEU DE ${c.name(r.owner)}.`;
    case 'order': return `MISSION ${r.token} (${cardName(r.card)}) ACCOMPLIE AVANT LA MISSION ${r.missingToken} (${cardName(r.missing)}).`;
    case 'last': return `MISSION Ω (${cardName(r.card)}) ACCOMPLIE AVANT ${cardName(r.missing)}.`;
    case 'unplayed': return `${cardName(r.card)} N’A JAMAIS ÉTÉ JOUÉE.`;
    default: return '';
  }
}

function status(v, c, meHand) {
  const mine = v.turn === c.me;
  if (v.phase === 'draft') {
    return mine ? 'À TOI : CHOISIS UNE MISSION EN HAUT' : `${c.name(v.turn)} CHOISIT UNE MISSION...`;
  }
  if (v.phase === 'play') {
    const lead = v.trickDone ? `${c.name(v.trickWinner)} REMPORTE LE PLI. ` : '';
    if (!mine) return lead + `${c.name(v.turn)} JOUE...`;
    if (!v.lead) return lead + 'À TOI D’ENTAMER : JOUE LA CARTE QUE TU VEUX';
    const has = meHand && meHand.some((x) => colorOf(x) === v.lead);
    return has ? `À TOI : FOURNIS DU ${COLOR_NAMES[v.lead]}` : `À TOI : PAS DE ${COLOR_NAMES[v.lead]}, JOUE CE QUE TU VEUX (SONAR = ATOUT)`;
  }
  if (v.phase === 'end') return v.result?.ok ? 'PLONGÉE RÉUSSIE !' : 'PLONGÉE RATÉE...';
  if (v.phase === 'over') return `PROFONDEUR ${v.goal * 100} M ATTEINTE !`;
  return '';
}

function render(root, c) {
  const v = c.view;
  const meP = v.players.find((p) => p.id === c.me);
  const i = v.players.findIndex((p) => p.id === c.me);
  const others = i < 0 ? v.players : [...v.players.slice(i + 1), ...v.players.slice(0, i)];
  const myTurn = v.turn === c.me && v.phase === 'play';
  const commOpts = new Map((v.commOptions || []).map((o) => [o.card, o.kind]));
  if (!commOpts.size) commMode = false;
  const playable = new Set(v.playable || []);
  const missionOf = new Map(v.missions.filter((m) => m.owner && !m.done).map((m) => [m.card, m.owner]));

  // le pli
  const trick = v.trick.length
    ? `<div class="trick">${v.trick.map((t) => {
      // clé unique par pli : l'animation d'arrivée ne joue qu'une fois
      const k = `${v.dives}:${v.trickDone ? v.tricks - 1 : v.tricks}:${t.pid}:${t.card}`;
      const fresh = !seenPlays.has(k);
      seenPlays.add(k);
      return `<div class="trick-slot">
        ${abCard(t.card, { enter: fresh, win: v.trickDone && t.pid === v.trickWinner, mission: missionOf.get(t.card) ? c.name(missionOf.get(t.card)) : '' })}
        <span class="slot-name">${esc(c.name(t.pid))}</span>
      </div>`;
    }).join('')}</div>`
    : `<p class="ab-felt-msg">${v.phase === 'draft' ? 'RÉPARTITION DES MISSIONS' : v.phase === 'play' ? `${esc(c.name(v.turn))} ENTAME LE PREMIER PLI` : ''}</p>`;

  // fin de plongée
  let endBox = '';
  if (v.phase === 'end' && v.result) {
    const ok = v.result.ok;
    endBox = `<div class="ab-end ${ok ? 'ok' : 'ko'}">
      <div class="ab-end-title">${ok ? `PLONGÉE ${v.depth} RÉUSSIE !` : `PLONGÉE ${v.depth} RATÉE`}</div>
      <p class="tiny">${ok ? `TOUTES LES MISSIONS SONT REMPLIES. CAP SUR ${(v.depth + 1) * 100} M.` : esc(failText(v.result, c)) + ' ON RETENTE LA MÊME PROFONDEUR.'}</p>
      <table class="results"><thead><tr><th></th><th>PLIS</th></tr></thead><tbody>
        ${v.players.map((p) => `<tr><td class="r-name">${c.chip(p.id, { you: false })}</td><td>${p.won}</td></tr>`).join('')}
      </tbody></table>
      ${c.seated ? `<button class="btn btn-big ${ok ? 'btn-green' : 'btn-yellow'}" data-next>${ok ? 'PLONGÉE SUIVANTE' : 'RÉESSAYER'}</button>` : ''}
    </div>`;
  }

  // ma main
  let hand = '';
  let commBar = '';
  if (meP && v.hand) {
    hand = `<div class="hand ab-hand">${v.hand.map((h) => {
      const owner = missionOf.get(h);
      if (commMode) {
        const kind = commOpts.get(h);
        return abCard(h, { tag: 'button', playable: !!kind, dim: !kind, label: kind ? KIND_SHORT[kind] : '', mission: owner ? c.name(owner) : '' });
      }
      return abCard(h, {
        tag: 'button',
        playable: myTurn && playable.has(h),
        dim: myTurn && !playable.has(h),
        mission: owner ? c.name(owner) : '',
      });
    }).join('')}</div>`;
    if (commMode) {
      commBar = `<div class="actions-row"><span class="tiny ab-hint">CHOISIS LA CARTE À RÉVÉLER (LES AUTRES NE SONT NI TA PLUS HAUTE, NI TA PLUS BASSE, NI TA SEULE)</span>
        <button class="btn btn-small btn-dark" data-comm-cancel>ANNULER</button></div>`;
    } else if (commOpts.size) {
      commBar = `<div class="actions-row"><button class="btn btn-small btn-blue" data-comm>COMMUNIQUER UNE CARTE</button>
        <span class="tiny muted">1 FOIS PAR PLONGÉE, ENTRE DEUX PLIS</span></div>`;
    } else if (!meP.commUsed && (v.phase === 'play' || v.phase === 'draft')) {
      commBar = '<div class="actions-row"><span class="tiny muted">TU POURRAS COMMUNIQUER À LA FIN DU PLI</span></div>';
    }
  }

  root.innerHTML = `
    <div class="g-head">
      <span class="round-label">PROFONDEUR ${v.depth} · ${v.depth * 100} M</span>
      <span class="muted tiny">TENTATIVE ${v.attempt} · ${v.dives} PLONGÉE${v.dives > 1 ? 'S' : ''} · OBJECTIF ${v.goal}</span>
    </div>
    ${depthGauge(v)}
    ${missions(v, c)}
    <div class="seats">${others.map((p) => seat(p, v, c)).join('')}</div>
    <div class="felt ab-felt">${trick}</div>
    <div class="status ${v.turn === c.me && (v.phase === 'play' || v.phase === 'draft') ? 'my-turn' : ''}">${esc(status(v, c, v.hand))}</div>
    ${endBox}
    ${meP ? `<div class="my-zone">${seat(meP, v, c, { mine: true })}${commBar}${hand}
      <p class="tiny muted center">◎ = CARTE MISSION · SONAR = ATOUT · PAS D’INFO SUR TES CARTES À VOIX HAUTE !</p></div>`
    : '<p class="muted tiny center">TU REGARDES CETTE PLONGÉE.</p>'}
  `;

  for (const b of $$('.ab-mission button.card', root)) {
    b.addEventListener('click', () => c.act({ type: 'draft', card: b.dataset.card }));
  }
  for (const b of $$('.ab-hand button.card.playable', root)) {
    b.addEventListener('click', () => {
      const id = b.dataset.card;
      if (commMode) {
        commMode = false;
        c.act({ type: 'comm', card: id, kind: commOpts.get(id) });
      } else {
        c.act({ type: 'play', card: id });
      }
    });
  }
  $('[data-comm]', root)?.addEventListener('click', () => { commMode = true; c.sfx.click(); render(root, c); });
  $('[data-comm-cancel]', root)?.addEventListener('click', () => { commMode = false; render(root, c); });
  $('[data-next]', root)?.addEventListener('click', () => c.act({ type: 'next' }));
  for (const b of $$('[data-auto]', root)) b.addEventListener('click', () => c.act({ type: 'auto', target: b.dataset.auto }));

  const key = `${v.dives}:${v.phase}:${v.turn}:${v.trick.length}:${v.tricks}`;
  if (v.turn === c.me && (v.phase === 'play' || v.phase === 'draft') && key !== lastTurnKey) c.sfx.turn();
  lastTurnKey = key;
}

function onEvents(list, by, c) {
  for (const e of list) {
    switch (e.type) {
      case 'auto':
        c.toast(`${c.name(e.by)} FAIT JOUER ${c.name(e.pid)} (HORS LIGNE)`);
        break;
      case 'draft':
        c.sfx.click();
        if (e.pid !== c.me) c.toast(`${c.name(e.pid)} PREND LA MISSION ${cardName(e.card)}`);
        break;
      case 'dive-start':
        c.sfx.turn();
        c.toast(`MISSIONS RÉPARTIES : ${c.name(e.captain)} ENTAME`);
        break;
      case 'comm':
        c.sfx.alert();
        c.toast(`${c.name(e.pid)} : ${cardName(e.card)} EST ${KIND_3RD[e.kind]}`, 3200);
        setTimeout(() => c.burstOn($(`.seat[data-pid="${e.pid}"] .ab-comm`), { count: 18, speed: 1.6, colors: ['#73eff7', '#41a6f6', '#f4f4f4'] }), 80);
        break;
      case 'play':
        c.sfx.card();
        break;
      case 'trick':
        setTimeout(() => c.sfx.trick(), 120);
        break;
      case 'mission':
        c.sfx.good();
        c.toast(`MISSION ${cardName(e.card)} RÉUSSIE PAR ${c.name(e.pid)} !`);
        setTimeout(() => c.burstOn($(`.ab-mission[data-mission="${e.card}"]`), { count: 30, speed: 2, colors: ['#a7f070', '#38b764', '#ffcd75'] }), 80);
        break;
      case 'fail':
        c.sfx.bad();
        c.shake(3, 350);
        c.toast(`PLONGÉE RATÉE : ${failText(e, c)}`, 4000);
        break;
      case 'success':
        c.sfx.win();
        c.confettiRain(1400, ['#73eff7', '#41a6f6', '#a7f070', '#f4f4f4']);
        break;
      case 'dive':
        commMode = false;
        c.toast(`PLONGÉE VERS ${e.depth * 100} M · TENTATIVE ${e.attempt}`);
        if (e.outCard) c.toast(`CARTE HORS JEU : ${cardName(e.outCard)}`, 3500);
        c.sfx.coin();
        break;
      default:
    }
  }
}

function reset() { commMode = false; lastTurnKey = null; seenPlays = new Set(); }

const tile = () => abCard('S4', { small: true }) + abCard('R7', { small: true });

export default { render, onEvents, reset, tile };
