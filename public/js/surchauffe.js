/* PIXEL TABLE — interface de SURCHAUFFE (stop ou encore, réacteur de fusée) */
import { $, $$, esc, spriteUrl } from './core.js';
import { cardBack } from './cards.js';

const kind = (c) => (c[0] === 'E' ? 'energy' : c[0] === 'B' ? 'boost' : c === 'X2' ? 'mult' : 'action');
const valueOf = (c) => Number(c.slice(1));

const FLAME_URL = spriteUrl([
  '...r...',
  '..rr...',
  '..ror..',
  '.rooor.',
  '.royyor',
  'royyyor',
  '.ryyyr.',
  '..rrr..',
], { r: '#b13e53', o: '#ef7d57', y: '#ffcd75' });
const SNOW_URL = spriteUrl([
  '...c...',
  '.c.c.c.',
  '..ccc..',
  'ccc.ccc',
  '..ccc..',
  '.c.c.c.',
  '...c...',
], { c: '#41a6f6' });
const BOLT_URL = spriteUrl([
  '....yy.',
  '...yy..',
  '..yy...',
  '.yyyyy.',
  '...yy..',
  '..yy...',
  '.yy....',
], { y: '#ef7d57' });
const SHIELD_URL = spriteUrl([
  'bbbbbbb',
  'bwwbbbb',
  'bwbbbbb',
  'bbbbbbb',
  '.bbbbb.',
  '..bbb..',
  '...b...',
], { b: '#38b764', w: '#a7f070' });

const ACTION = {
  GEL: { label: 'GEL', url: SNOW_URL, title: 'GEL : LA CIBLE ENCAISSE ET SORT DE LA MANCHE' },
  TURBO: { label: 'TURBO', url: BOLT_URL, title: 'TURBO : LA CIBLE RETOURNE 3 CARTES' },
  SHIELD: { label: 'BOUCLIER', url: SHIELD_URL, title: 'BOUCLIER : ANNULE UNE SURCHAUFFE' },
};
const ACTION_NAME = { GEL: 'GEL', TURBO: 'TURBO', SHIELD: 'BOUCLIER' };

// Couleur d'une carte énergie : du froid (0) au brûlant (12)
const heat = (n) => (n <= 2 ? 'h0' : n <= 4 ? 'h1' : n <= 6 ? 'h2' : n <= 8 ? 'h3' : n <= 10 ? 'h4' : 'h5');

export function scard(c, { small = false, enter = false, bust = false } = {}) {
  const k = kind(c);
  const cls = ['card', 'sc', small && 'small', enter && 'enter', bust && 'bust'];
  if (k === 'energy') {
    const n = valueOf(c);
    return `<div class="${cls.concat('sc-e', heat(n)).filter(Boolean).join(' ')}" title="ÉNERGIE ${n}">
      <span class="sc-num">${n}</span><img class="sc-ico" src="${FLAME_URL}" alt=""></div>`;
  }
  if (k === 'boost') {
    return `<div class="${cls.concat('sc-b').filter(Boolean).join(' ')}" title="BOOST : +${valueOf(c)} POINTS">
      <span class="sc-num">+${valueOf(c)}</span>${small ? '' : '<span class="sc-tag">BOOST</span>'}</div>`;
  }
  if (k === 'mult') {
    return `<div class="${cls.concat('sc-x').filter(Boolean).join(' ')}" title="×2 : DOUBLE LA SOMME DES ÉNERGIES">
      <span class="sc-num">×2</span>${small ? '' : '<span class="sc-tag">ÉNERGIE</span>'}</div>`;
  }
  const a = ACTION[c];
  return `<div class="${cls.concat('sc-a', 'sc-' + c.toLowerCase()).filter(Boolean).join(' ')}" title="${a.title}">
    <img class="sc-ico" src="${a.url}" alt="">${small ? '' : `<span class="sc-tag">${a.label}</span>`}</div>`;
}

// ---------------------------------------------------------------------------
// État local
// ---------------------------------------------------------------------------
let seen = new Map(); // pid -> cartes déjà affichées (animation d'arrivée des nouvelles)
let seenRound = null;
let lastTurnKey = null;

function riskClass(r) {
  if (r == null) return '';
  return r >= 40 ? 'hot' : r >= 20 ? 'warm' : 'cool';
}

function statusTag(p, v) {
  if (p.hyper) return '<span class="sc-state hyper">HYPERESPACE</span>';
  if (p.status === 'busted') return '<span class="sc-state busted">SURCHAUFFE</span>';
  if (p.status === 'stopped') return '<span class="sc-state stopped">À L’ABRI</span>';
  if (v.phase === 'play' || v.phase === 'target') return '<span class="sc-state active">EN VOL</span>';
  return '';
}

// fresh : cartes déjà affichées au rendu précédent (null = premier rendu, pas d'animation)
function reactor(p, { small, fresh }) {
  if (!p.cards.length) return `<span class="muted tiny">${p.status === 'active' ? 'RÉACTEUR VIDE' : ''}</span>`;
  const left = fresh ? [...fresh] : null;
  const isNew = (c) => {
    if (!left) return false;
    const k = left.indexOf(c);
    if (k < 0) return true;
    left.splice(k, 1);
    return false;
  };
  return p.cards.map((c) => scard(c, {
    small,
    enter: isNew(c),
    bust: p.status === 'busted' && kind(c) === 'energy' && p.cards.filter((x) => x === c).length > 1,
  })).join('');
}

function seat(p, v, c, fresh) {
  const afkTurn = (v.phase === 'play' && v.turn === p.id) || (v.phase === 'target' && v.chooser === p.id);
  return `<div class="seat sc-seat ${afkTurn ? 'turn' : ''} ${p.status === 'busted' ? 'sc-busted' : ''} ${p.status === 'stopped' ? 'sc-stopped' : ''}" data-pid="${p.id}">
    <div class="seat-head">${c.chip(p.id)}${v.first === p.id && v.phase !== 'over' ? '<span class="tag tag-dealer" title="Premier joueur de la manche">1ER</span>' : ''}</div>
    <div class="sc-line">${statusTag(p, v)}${p.shield ? `<img class="sc-mini" src="${SHIELD_URL}" alt="Bouclier" title="BOUCLIER">` : ''}</div>
    <div class="seat-stats">
      <span>VALEURS <b>${p.distinct}/7</b></span>
      <span>MANCHE <b>${p.potential}</b></span>
      <span>TOTAL <b>${p.total}</b></span>
    </div>
    ${p.risk != null ? `<div class="sc-risk ${riskClass(p.risk)}">RISQUE ${p.risk} %${p.shield ? ' · PROTÉGÉ' : ''}</div>` : ''}
    <div class="seat-cards sc-row">${reactor(p, { small: true, fresh })}</div>
  </div>`;
}

function statusLine(v, c) {
  const meP = v.players.find((p) => p.id === c.me);
  if (v.phase === 'score') return 'FIN DE LA MANCHE : LES RÉACTEURS REFROIDISSENT';
  if (v.phase === 'over') return 'PARTIE TERMINÉE';
  if (v.phase === 'target') {
    const what = ACTION_NAME[v.pending];
    if (v.chooser === c.me) {
      if (v.pending === 'GEL') return 'GEL ! CHOISIS QUI DOIT S’ARRÊTER (ELLE ENCAISSE SES POINTS)';
      if (v.pending === 'TURBO') return 'TURBO ! CHOISIS QUI RETOURNE 3 CARTES D’AFFILÉE';
      return 'TU AS DÉJÀ UN BOUCLIER : DONNE CELUI-CI À UN AUTRE JOUEUR';
    }
    return `${c.name(v.chooser)} CHOISIT LA CIBLE DE SON ${what}...`;
  }
  if (v.turn === c.me) {
    const e = meP.cards.some((x) => kind(x) === 'energy');
    if (!e) return 'À TOI : PIOCHE TA PREMIÈRE CARTE ÉNERGIE';
    return `À TOI : PIOCHE OU ARRÊTE-TOI (${meP.potential} PTS SI TU T’ARRÊTES)`;
  }
  return `${c.name(v.turn)} HÉSITE... PIOCHER OU S’ARRÊTER ?`;
}

function controls(v, c) {
  const meP = v.players.find((p) => p.id === c.me);
  if (!meP) return '';
  if (v.phase === 'target' && v.chooser === c.me) {
    const btn = v.pending === 'GEL' ? 'btn-blue' : v.pending === 'TURBO' ? 'btn-red' : 'btn-green';
    return `<div class="bid-pad sc-targets">
      <span class="muted">${ACTION_NAME[v.pending]} : CIBLE</span>
      <div>${v.targets.map((t) => {
        const p = v.players.find((x) => x.id === t);
        return `<button class="btn ${btn} sc-target" data-target="${t}">
          <img class="avatar" src="${c.avatar(t)}" alt="">${esc(t === c.me ? 'MOI' : c.name(t))}
          <small>${p.distinct}/7 · ${p.potential} PTS</small></button>`;
      }).join('')}</div></div>`;
  }
  if (v.phase === 'play' && v.turn === c.me) {
    const hasEnergy = meP.cards.some((x) => kind(x) === 'energy');
    return `<div class="actions-row sc-actions">
      <button class="btn btn-big btn-red sc-draw" data-draw>PIOCHER</button>
      <button class="btn btn-big btn-green" data-stop ${hasEnergy ? '' : 'disabled'} title="${hasEnergy ? 'ENCAISSER ' + meP.potential + ' PTS' : 'IL FAUT AU MOINS UNE ÉNERGIE'}">STOP${hasEnergy ? ` (${meP.potential})` : ''}</button>
    </div>`;
  }
  return '';
}

function afkButton(v, c) {
  if (!c.seated) return '';
  const who = v.phase === 'play' ? v.turn : v.phase === 'target' ? v.chooser : null;
  if (!who || who === c.me || c.online(who)) return '';
  const label = v.phase === 'play' ? `${c.name(who)} EST ABSENT : LE FAIRE S’ARRÊTER` : `${c.name(who)} EST ABSENT : CHOISIR À SA PLACE`;
  return `<div class="actions-row"><button class="btn btn-small btn-dark" data-afk>${esc(label)}</button></div>`;
}

function results(v, c) {
  if (!v.results) return '';
  const tag = { hyper: '<span class="sc-state hyper">HYPERESPACE</span>', busted: '<span class="sc-state busted">SURCHAUFFE</span>', banked: '<span class="sc-state stopped">ENCAISSÉ</span>' };
  const rows = [...v.results].sort((a, b) => b.total - a.total);
  return `<table class="results sc-results"><thead><tr><th></th><th>RÉACTEUR</th><th>BILAN</th><th>MANCHE</th><th>TOTAL</th></tr></thead><tbody>
    ${rows.map((r) => `<tr class="${r.status === 'busted' ? 'lost' : 'ok'}">
      <td class="r-name">${c.chip(r.pid, { you: false })}</td>
      <td><div class="mini-hand">${r.cards.map((x) => scard(x, { small: true })).join('') || '-'}</div></td>
      <td>${tag[r.status]}</td>
      <td>+${r.points}</td>
      <td>${r.total}</td></tr>`).join('')}
  </tbody></table>
  <p class="muted tiny center">PREMIER À ${v.goal} POINTS EN FIN DE MANCHE. LE PLUS GROS TOTAL GAGNE.</p>
  ${c.seated && v.phase === 'score' ? '<button class="btn btn-big btn-green" data-next>MANCHE SUIVANTE</button>' : ''}`;
}

function render(root, c) {
  const v = c.view;
  if (seenRound !== v.round) {
    // nouvelle manche : réacteurs vides, toute carte qui arrive est nouvelle
    seen = new Map(seenRound === null ? v.players.map((p) => [p.id, [...p.cards]]) : v.players.map((p) => [p.id, []]));
    seenRound = v.round;
  }
  const fresh = (p) => seen.get(p.id) || null;
  const meP = v.players.find((p) => p.id === c.me);
  const i = v.players.findIndex((p) => p.id === c.me);
  const others = i < 0 ? v.players : [...v.players.slice(i + 1), ...v.players.slice(0, i)];
  const myTurn = (v.phase === 'play' && v.turn === c.me) || (v.phase === 'target' && v.chooser === c.me);
  const inRound = v.phase === 'play' || v.phase === 'target';

  const lead = Math.max(...v.players.map((p) => p.total));
  root.innerHTML = `
    <div class="g-head">
      <span class="round-label">MANCHE ${v.round}</span>
      <span class="muted tiny">OBJECTIF ${v.goal} PTS · EN TÊTE ${lead}</span>
    </div>
    <div class="seats">${others.map((p) => seat(p, v, c, fresh(p))).join('')}</div>
    ${inRound ? `<div class="felt sc-felt">
      <div class="sc-pile">${v.deckCount ? cardBack({ label: String(v.deckCount) }) : '<div class="card empty"></div>'}<span class="slot-name">PIOCHE</span></div>
      <div class="sc-info">
        ${v.phase === 'target' ? `<div class="sc-pending">${scard(v.pending)}<span class="slot-name">${esc(c.name(v.chooser))}</span></div>` : ''}
        <div class="sc-legend tiny">
          <span>7 VALEURS = HYPERESPACE +15</span>
          <span>UN DOUBLON = SURCHAUFFE</span>
          ${v.queued > 1 ? `<span>${v.queued - 1} ACTION(S) EN ATTENTE</span>` : ''}
        </div>
      </div>
    </div>` : ''}
    <div class="status ${myTurn ? 'my-turn' : ''}">${statusLine(v, c)}</div>
    ${inRound ? controls(v, c) + afkButton(v, c) : results(v, c)}
    ${meP ? `<div class="my-zone">
      <div class="seat mine sc-seat sc-me ${myTurn ? 'turn' : ''} ${meP.status === 'busted' ? 'sc-busted' : ''}" data-pid="${meP.id}">
        <div class="seat-head">${c.chip(meP.id)}</div>
        <div class="sc-line">${inRound ? statusTag(meP, v) : ''}${meP.shield ? `<span class="sc-guard"><img class="sc-mini" src="${SHIELD_URL}" alt="">BOUCLIER ACTIF</span>` : ''}</div>
        <div class="seat-stats">
          <span>VALEURS <b class="${meP.distinct >= 5 ? 'sc-close' : ''}">${meP.distinct}/7</b></span>
          <span>MANCHE <b>${meP.potential}</b></span>
          <span>TOTAL <b>${meP.total}</b></span>
        </div>
        ${meP.risk != null && inRound ? `<div class="sc-risk big ${riskClass(meP.risk)}" title="PART DE LA PIOCHE QUI TE FERAIT SURCHAUFFER">RISQUE : ${meP.risk} %${meP.shield ? ' · BOUCLIER' : ''}</div>` : ''}
      </div>
      ${inRound ? `<div class="hand sc-hand">${reactor(meP, { small: false, fresh: fresh(meP) })}</div>` : ''}
    </div>` : '<p class="muted tiny center">TU REGARDES CETTE PARTIE.</p>'}
  `;

  for (const p of v.players) seen.set(p.id, [...p.cards]);

  $('[data-draw]', root)?.addEventListener('click', () => c.act({ type: 'draw' }));
  $('[data-stop]', root)?.addEventListener('click', () => c.act({ type: 'stop' }));
  $('[data-next]', root)?.addEventListener('click', () => c.act({ type: 'next' }));
  $('[data-afk]', root)?.addEventListener('click', () => c.act({ type: 'afk' }));
  for (const b of $$('[data-target]', root)) b.addEventListener('click', () => c.act({ type: 'target', target: b.dataset.target }));

  const key = `${v.round}:${v.phase}:${v.turn}:${v.chooser}:${v.players.reduce((t, p) => t + p.cards.length, 0)}`;
  if (myTurn && key !== lastTurnKey) c.sfx.turn();
  lastTurnKey = key;
}

const seatEl = (pid) => $(`.sc-seat[data-pid="${pid}"]`);
const later = (fn) => setTimeout(fn, 60);

function onEvents(list, by, c) {
  for (const e of list) {
    switch (e.type) {
      case 'draw':
        c.sfx.card();
        break;
      case 'bust':
        c.toast(`${c.name(e.pid)} SURCHAUFFE ! (DOUBLE ${valueOf(e.card)})`, 2600);
        c.sfx.bad();
        if (e.pid === c.me) c.shake(4, 450); else c.shake(1, 200);
        later(() => c.burstOn(seatEl(e.pid), { count: 70, speed: 3.2, colors: ['#b13e53', '#ef7d57', '#ffcd75', '#333c57'] }));
        break;
      case 'shield':
        c.toast(`LE BOUCLIER DE ${c.name(e.pid)} ABSORBE LE ${valueOf(e.card)} !`, 2600);
        c.sfx.alert();
        later(() => c.burstOn(seatEl(e.pid), { count: 30, speed: 2, colors: ['#38b764', '#a7f070', '#f4f4f4'] }));
        break;
      case 'hyper':
        c.toast(`${c.name(e.pid)} PASSE EN HYPERESPACE ! +15`, 3000);
        c.sfx.win();
        c.confettiRain(2000);
        later(() => c.burstOn(seatEl(e.pid), { count: 80, speed: 3.5, colors: ['#73eff7', '#41a6f6', '#f4f4f4', '#ffcd75'] }));
        break;
      case 'stop':
        if (e.pid !== c.me) c.toast(`${c.name(e.pid)} ${e.afk ? 'EST MIS À L’ABRI' : e.empty ? 'N’A PLUS DE CARTE' : 'S’ARRÊTE'} : ${e.score} PTS`);
        c.sfx.click();
        break;
      case 'gel':
        c.toast(`${c.name(e.pid)} GÈLE ${e.target === e.pid ? 'SON PROPRE RÉACTEUR' : e.target === c.me ? 'TON RÉACTEUR' : c.name(e.target)} : ${e.score} PTS`, 2600);
        c.sfx.trick();
        later(() => c.burstOn(seatEl(e.target), { count: 30, speed: 1.8, colors: ['#41a6f6', '#73eff7', '#f4f4f4'] }));
        break;
      case 'turbo':
        c.toast(`${c.name(e.pid)} LANCE UN TURBO SUR ${e.target === c.me ? 'TOI' : c.name(e.target)} : 3 CARTES !`, 2600);
        c.sfx.alert();
        if (e.target === c.me) c.shake(1, 250);
        break;
      case 'gainShield':
        c.toast(`${c.name(e.pid)} S’ÉQUIPE D’UN BOUCLIER`);
        c.sfx.good();
        break;
      case 'giveShield':
        c.toast(`${c.name(e.pid)} DONNE UN BOUCLIER À ${e.target === c.me ? 'TOI' : c.name(e.target)}`);
        c.sfx.good();
        break;
      case 'discardShield':
        c.toast('BOUCLIER EN TROP : PERSONNE NE PEUT LE PRENDRE');
        break;
      case 'afk':
        c.toast(`${c.name(e.pid)} EST ABSENT : CHOIX AUTOMATIQUE`);
        break;
      case 'roundEnd': {
        const mine = e.results.find((r) => r.pid === c.me);
        if (mine && mine.status !== 'busted' && mine.points > 0) c.sfx.good(); else if (mine) c.sfx.bad();
        break;
      }
      case 'round':
        c.toast(`MANCHE ${e.round} ! ${e.first === c.me ? 'TU COMMENCES' : c.name(e.first) + ' COMMENCE'}`);
        c.sfx.coin();
        break;
      default:
    }
  }
}

function reset() { seen = new Map(); seenRound = null; lastTurnKey = null; }

const tile = () => scard('E12', { small: true }) + scard('TURBO', { small: true });

export default { render, onEvents, reset, tile };
