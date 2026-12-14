/* PIXEL TABLE — interface de MUTINERIE (rôles cachés à bord d'un navire pirate) */
import { $, $$, esc, spriteUrl, CROWN_URL } from './core.js';

// ---------------------------------------------------------------------------
// Sprites
// ---------------------------------------------------------------------------
const FLAG_URL = spriteUrl([
  'kkkkkkkkkk',
  'kkkwwwwkkk',
  'kkwwwwwwkk',
  'kkwkwwkwkk',
  'kkwwwwwwkk',
  'kkkwkkwkkk',
  'kwkkkkkkwk',
  'kkwwkkwwkk',
  'kkkkwwkkkk',
  'kkwwkkwwkk',
  'kwkkkkkkwk',
  'kkkkkkkkkk',
], { k: '#1a1c2c', w: '#f4f4f4' });

const SHIP_URL = spriteUrl([
  '.......k........',
  '......rkrr......',
  '......rkrr......',
  '.......k........',
  '.....wwkww......',
  '....wwwkwww.....',
  '...wwwwkwwww....',
  '..wwwwwkwwwww...',
  '.......k........',
  'oooooooooooooooo',
  '.oyoooyoooyoooo.',
  '..oooooooooooo..',
  'bbbbbbbbbbbbbbbb',
  '.b.b.b.b.b.b.b.b',
], { k: '#566c86', r: '#b13e53', w: '#f4f4f4', o: '#ef7d57', y: '#ffcd75', b: '#41a6f6' });

const barrel = (lit) => spriteUrl([
  '...y...',
  '...o...',
  '.kkkkk.',
  'kwwwwwk',
  'kkkkkkk',
  'kwwwwwk',
  'kwwwwwk',
  'kkkkkkk',
  'kwwwwwk',
  '.kkkkk.',
], lit
  ? { y: '#ffcd75', o: '#ef7d57', k: '#1a1c2c', w: '#b13e53' }
  : { k: '#333c57', w: '#94b0c2' });
const BARREL_URL = barrel(false);
const BARREL_LIT_URL = barrel(true);

const SKULL_URL = spriteUrl([
  '.wwwww.',
  'wwwwwww',
  'wkwwwkw',
  'wkwwwkw',
  'wwwkwww',
  '.wwwww.',
  '.w.w.w.',
], { w: '#f4f4f4', k: '#1a1c2c' });

const OKFLAG_URL = spriteUrl([
  'sllll..',
  'slllll.',
  'sllll..',
  's......',
  's......',
  's......',
  's......',
], { s: '#94b0c2', l: '#a7f070' });

// ---------------------------------------------------------------------------
// État local (sélection du capitaine, rôle affiché ou masqué)
// ---------------------------------------------------------------------------
let picked = new Set();
let accuseTarget = null;
let roleAck = false; // la révélation du rôle a été lue
let roleShown = false; // rôle visible dans le bandeau
let logOpen = false;
let phaseKey = null;
let alertKey = null;

const ROLE = {
  loyal: { name: 'LOYAL', cls: 'loyal' },
  mutin: { name: 'MUTIN', cls: 'mutin' },
  vigie: { name: 'VIGIE', cls: 'vigie' },
};

const names = (c, list) => list.map((id) => esc(c.name(id))).join(', ');

function roleBox(v, c) {
  if (!c.seated) {
    return v.phase === 'over' ? '' : '<div class="mt-role spectator">TU REGARDES : LES RÔLES SERONT RÉVÉLÉS À LA FIN.</div>';
  }
  const role = v.myRole;
  const mutins = v.players.filter((p) => p.role === 'mutin' && p.id !== c.me).map((p) => p.id);
  let title;
  let goal;
  if (role === 'mutin') {
    title = `TU ES MUTIN.${mutins.length ? ` ${mutins.length > 1 ? 'TES COMPLICES' : 'TON COMPLICE'} : ${names(c, mutins)}` : ''}`;
    goal = 'FAIS RATER 3 EXPÉDITIONS SANS TE FAIRE REPÉRER. EN EXPÉDITION, TU PEUX JOUER SABOTAGE.'
      + (v.vigie ? ' UNE VIGIE LOYALE VOUS CONNAÎT : DÉMASQUEZ-LA À LA FIN.' : '');
  } else if (role === 'vigie') {
    title = `TU ES LA VIGIE. LES MUTINS SONT : ${names(c, mutins)}`;
    goal = 'TU ES LOYAL. GUIDE LES AUTRES SANS TE TRAHIR : SI LES MUTINS TE DÉMASQUENT À LA FIN, ILS GAGNENT.';
  } else {
    title = 'TU ES LOYAL.';
    goal = 'FAIS RÉUSSIR 3 EXPÉDITIONS. OBSERVE LES VOTES ET LES SABOTAGES POUR DÉMASQUER LES MUTINS.';
  }
  const cls = ROLE[role].cls;
  if (v.phase === 'over') return '';
  if (!roleAck) {
    return `<div class="mt-role reveal ${cls}">
      <div class="mt-role-title">${title}</div>
      <p>${goal}</p>
      <p class="muted tiny">ASSURE-TOI QUE PERSONNE NE REGARDE TON ÉCRAN.</p>
      <button class="btn btn-yellow" data-ack>C’EST NOTÉ : CACHER MON RÔLE</button>
    </div>`;
  }
  return `<div class="mt-role compact ${roleShown ? cls : 'hidden-role'}">
    ${roleShown ? `<span class="mt-role-title">${title}</span><span class="tiny muted">${goal}</span>` : '<span>TON RÔLE EST CACHÉ</span>'}
    <button class="btn btn-small ${roleShown ? 'btn-dark' : 'btn-yellow'}" data-toggle-role>${roleShown ? 'CACHER' : 'VOIR MON RÔLE'}</button>
  </div>`;
}

function map(v) {
  return `<div class="mt-map">${v.sizes.map((size, q) => {
    const r = v.results[q];
    const state = r ? (r.ok ? 'ok' : 'ko') : q === v.quest && v.phase !== 'over' ? 'now' : '';
    const icon = r
      ? `<img class="mt-isle-ico" src="${r.ok ? OKFLAG_URL : SKULL_URL}" alt="${r.ok ? 'RÉUSSIE' : 'RATÉE'}">`
      : '';
    return `<div class="mt-isle ${state}" data-quest="${q}" title="EXPÉDITION ${q + 1} : ${size} MARINS${v.double[q] > 1 ? ', 2 SABOTAGES POUR LA FAIRE RATER' : ''}">
      <span class="mt-isle-n">${q + 1}</span>
      ${icon || `<b>${size}</b><small>MARINS</small>`}
      ${r && !r.ok ? `<small class="mt-sabo">${r.sabotages} SABOT.</small>` : ''}
      ${!r && v.double[q] > 1 ? '<em class="mt-double" title="Il faut 2 sabotages">⚠ ×2</em>' : ''}
    </div>`;
  }).join('<span class="mt-path"></span>')}</div>`;
}

function powder(v) {
  const kegs = Array.from({ length: v.maxRefusals }, (_, i) =>
    `<img class="${i < v.refusals ? 'lit' : ''}" src="${i < v.refusals ? BARREL_LIT_URL : BARREL_URL}" alt="">`).join('');
  return `<div class="mt-powder ${v.refusals >= v.maxRefusals - 1 ? 'danger' : ''}" title="Refus d’affilée : à 5, les mutins gagnent">
    <span class="tiny">REFUS</span><div class="mt-kegs">${kegs}</div><span class="tiny">${v.refusals}/${v.maxRefusals}</span>
  </div>`;
}

// Qui doit encore agir
function waitingOn(v) {
  switch (v.phase) {
    case 'pick': return [v.captain];
    case 'vote': return v.players.filter((p) => !p.voted).map((p) => p.id);
    case 'mission': return v.crew.filter((id) => !v.players.find((p) => p.id === id).played);
    default: return [];
  }
}

function seat(p, v, c) {
  const crew = v.phase === 'pick' && v.captain === c.me ? picked.has(p.id) : v.crew.includes(p.id);
  const pickable = v.phase === 'pick' && v.captain === c.me;
  const accusable = v.phase === 'accuse' && v.canSabotage && p.role !== 'mutin';
  const waiting = waitingOn(v).includes(p.id);
  const role = p.role ? ROLE[p.role] : null;
  const last = v.lastVote && v.phase !== 'vote' && v.phase !== 'over' ? v.lastVote.votes[p.id] : null;

  let line = '';
  if (v.phase === 'vote') line = p.voted ? '<span class="mt-tag done">A VOTÉ</span>' : '<span class="mt-tag wait">RÉFLÉCHIT…</span>';
  else if (v.phase === 'mission' && v.crew.includes(p.id)) line = p.played ? '<span class="mt-tag done">CARTE JOUÉE</span>' : '<span class="mt-tag wait">EN EXPÉDITION…</span>';
  else if (last != null) line = `<span class="mt-tag ${last ? 'yes' : 'no'}" title="Son dernier vote">${last ? 'POUR' : 'CONTRE'}</span>`;

  const cls = ['seat', 'mt-seat', waiting && 'turn', crew && 'crew', (pickable || accusable) && 'pickable',
    accusable && accuseTarget === p.id && 'target', v.phase === 'over' && v.accused === p.id && 'accused'].filter(Boolean).join(' ');
  const tag = pickable || accusable ? 'button' : 'div';
  return `<${tag} class="${cls}" data-pid="${p.id}" ${tag === 'button' ? 'type="button"' : ''}>
    <div class="seat-head">${c.chip(p.id)}${v.captain === p.id && v.phase !== 'over' ? `<img class="mt-crown" src="${CROWN_URL}" alt="Capitaine" title="CAPITAINE">` : ''}</div>
    <div class="mt-seat-tags">
      ${role && (roleShown || v.phase === 'over') ? `<span class="mt-tag role-${role.cls}">${role.name}</span>` : ''}
      ${crew && v.phase !== 'over' ? '<span class="mt-tag crew">ÉQUIPAGE</span>' : ''}
      ${line}
      ${v.phase === 'over' && v.accused === p.id ? '<span class="mt-tag no">ACCUSÉ</span>' : ''}
    </div>
  </${tag}>`;
}

function status(v, c) {
  const size = v.sizes[v.quest];
  const cap = c.name(v.captain);
  switch (v.phase) {
    case 'pick':
      return v.captain === c.me
        ? `TU ES CAPITAINE : CHOISIS ${size} MARINS POUR L’EXPÉDITION ${v.quest + 1}`
        : `${esc(cap)} EST CAPITAINE ET CHOISIT ${size} MARINS…`;
    case 'vote': return c.seated ? 'VOTEZ : CET ÉQUIPAGE PART-IL EN EXPÉDITION ?' : 'LE NAVIRE VOTE…';
    case 'mission':
      return v.crew.includes(c.me) && !v.myCard ? 'TU ES EN EXPÉDITION : JOUE TA CARTE EN SECRET' : 'L’ÉQUIPAGE EST EN EXPÉDITION…';
    case 'accuse':
      return v.canSabotage ? '3 EXPÉDITIONS RÉUSSIES… MUTINS : DÉMASQUEZ LA VIGIE POUR VOLER LA VICTOIRE !' : '3 EXPÉDITIONS RÉUSSIES ! LES MUTINS CHERCHENT LA VIGIE…';
    default: return '';
  }
}

function controls(v, c) {
  const size = v.sizes[v.quest];
  if (v.phase === 'pick' && v.captain === c.me) {
    return `<div class="bid-pad">
      <span>CLIQUE SUR LES SIÈGES : <b class="mt-count ${picked.size === size ? 'full' : ''}">${picked.size}/${size}</b></span>
      <span class="muted tiny">TU PEUX T’INCLURE. TOUT LE MONDE VOTERA ENSUITE.</span>
      <div><button class="btn btn-green" data-propose ${picked.size === size ? '' : 'disabled'}>PROPOSER CET ÉQUIPAGE</button>
      ${picked.size ? '<button class="btn btn-dark" data-clear>EFFACER</button>' : ''}</div>
    </div>`;
  }
  if (v.phase === 'vote') {
    const crew = `<div class="mt-crew-line">ÉQUIPAGE PROPOSÉ PAR ${esc(c.name(v.captain))} : <b>${names(c, v.crew)}</b></div>`;
    if (!c.seated) return crew;
    const left = v.players.filter((p) => !p.voted).length;
    return `${crew}<div class="bid-pad">
      <div><button class="btn btn-green ${v.myVote === true ? 'mt-chosen' : ''}" data-vote="1">POUR</button>
      <button class="btn btn-red ${v.myVote === false ? 'mt-chosen' : ''}" data-vote="0">CONTRE</button></div>
      <span class="muted tiny">${v.myVote == null
        ? `REFUS D’AFFILÉE : ${v.refusals}/${v.maxRefusals}.${v.refusals === v.maxRefusals - 1 ? ' UN REFUS DE PLUS ET LES MUTINS GAGNENT !' : ''}`
        : `TU AS VOTÉ ${v.myVote ? 'POUR' : 'CONTRE'}. TU PEUX CHANGER D’AVIS : ENCORE ${left} VOTE${left > 1 ? 'S' : ''} ATTENDU${left > 1 ? 'S' : ''}.`}</span>
    </div>`;
  }
  if (v.phase === 'mission') {
    const crew = `<div class="mt-crew-line">EN EXPÉDITION : <b>${names(c, v.crew)}</b>${v.double[v.quest] > 1 ? ' · <span class="mt-warn">IL FAUT 2 SABOTAGES POUR LA FAIRE RATER</span>' : ''}</div>`;
    if (!v.crew.includes(c.me)) return crew;
    if (v.myCard) return `${crew}<p class="center tiny muted">TU AS JOUÉ ${roleShown || v.myCard === 'ok' ? (v.myCard === 'ok' ? 'RÉUSSITE' : 'SABOTAGE') : 'TA CARTE'}. ON ATTEND LES AUTRES…</p>`;
    return `${crew}<div class="bid-pad">
      <div class="mt-cards">
        <button class="mt-mcard ok" data-card="ok"><img src="${OKFLAG_URL}" alt=""><span>RÉUSSITE</span></button>
        <button class="mt-mcard sabo" data-card="sabo"><img src="${SKULL_URL}" alt=""><span>SABOTAGE</span></button>
      </div>
      <span class="muted tiny">${roleShown && !v.canSabotage ? 'TU ES LOYAL : TU DOIS JOUER RÉUSSITE.' : 'PERSONNE NE SAURA QUI A JOUÉ QUOI. SEULS LES MUTINS PEUVENT SABOTER.'}</span>
    </div>`;
  }
  if (v.phase === 'accuse' && v.canSabotage) {
    return `<div class="bid-pad">
      <span>CLIQUE SUR LE SIÈGE DE CELUI QUE VOUS PENSEZ ÊTRE LA VIGIE. CONCERTEZ-VOUS, UN SEUL ESSAI !</span>
      <button class="btn btn-red" data-accuse ${accuseTarget ? '' : 'disabled'}>${accuseTarget ? `ACCUSER ${esc(c.name(accuseTarget))}` : 'CHOISIS UN SIÈGE'}</button>
    </div>`;
  }
  if (v.phase === 'accuse' && v.myRole === 'vigie') return '<p class="center tiny muted">NE TE TRAHIS PAS…</p>';
  return '';
}

function afkButton(v, c) {
  if (!c.seated || v.phase === 'over') return '';
  let away;
  if (v.phase === 'accuse') away = v.players.filter((p) => !c.online(p.id)).map((p) => p.id);
  else away = waitingOn(v).filter((id) => !c.online(id));
  if (!away.length) return '';
  const what = v.phase === 'pick' ? 'PASSER AU CAPITAINE SUIVANT'
    : v.phase === 'vote' ? 'VOTER POUR À SA PLACE'
      : v.phase === 'mission' ? 'JOUER RÉUSSITE À SA PLACE'
        : 'TERMINER SI LES MUTINS SONT PARTIS';
  return `<div class="actions-row"><button class="btn btn-small btn-dark" data-afk>ABSENT (${names(c, away)}) : ${what}</button></div>`;
}

function lastMission(v) {
  const r = v.results[v.results.length - 1];
  if (!r || v.phase === 'over') return '';
  const q = v.results.length;
  return `<div class="mt-last">
    <span class="tiny muted">EXPÉDITION ${q} :</span>
    <div class="mt-revealed">${r.cards.map((k) => `<span class="mt-mcard small ${k}"><img src="${k === 'ok' ? OKFLAG_URL : SKULL_URL}" alt="${k === 'ok' ? 'RÉUSSITE' : 'SABOTAGE'}"></span>`).join('')}</div>
    <b class="${r.ok ? 'mt-ok' : 'mt-ko'}">${r.ok ? 'RÉUSSIE' : 'RATÉE'} · ${r.sabotages} SABOTAGE${r.sabotages > 1 ? 'S' : ''}</b>
  </div>`;
}

function journal(v, c) {
  if (!v.history.length) return '';
  let done = 0;
  const rows = v.history.map((h) => {
    const res = h.approved ? v.results[done++] : null;
    const yes = Object.keys(h.votes).filter((id) => h.votes[id]);
    const no = Object.keys(h.votes).filter((id) => !h.votes[id]);
    return `<li class="${h.approved ? 'ok' : 'ko'}">
      <b>EXP. ${h.quest + 1}</b> · CAPITAINE ${esc(c.name(h.captain))} · ÉQUIPAGE : ${names(c, h.crew)}<br>
      <span class="mt-ok">POUR : ${names(c, yes) || '-'}</span> · <span class="mt-ko">CONTRE : ${names(c, no) || '-'}</span>
      → ${h.approved ? (res ? `PARTI : ${res.ok ? 'RÉUSSIE' : 'RATÉE'} (${res.sabotages} SABOTAGE${res.sabotages > 1 ? 'S' : ''})` : 'EN EXPÉDITION') : 'REFUSÉ'}
    </li>`;
  }).reverse().join('');
  return `<details class="mt-log" ${logOpen ? 'open' : ''}><summary>JOURNAL DE BORD (${v.history.length} VOTE${v.history.length > 1 ? 'S' : ''})</summary><ol>${rows}</ol></details>`;
}

const REASONS = {
  refus: '5 REFUS D’AFFILÉE : LA POUDRE A EXPLOSÉ, LES MUTINS PRENNENT LE NAVIRE !',
  sabotages: '3 EXPÉDITIONS SABOTÉES : LES MUTINS PRENNENT LE NAVIRE !',
  vigie: 'LES MUTINS ONT DÉMASQUÉ LA VIGIE ET VOLENT LA VICTOIRE !',
};

function finale(v, c) {
  const reason = v.reason === 'expeditions'
    ? v.accused ? `LES MUTINS ONT ACCUSÉ ${esc(c.name(v.accused))} : RATÉ ! LES LOYAUX GARDENT LE NAVIRE.` : '3 EXPÉDITIONS RÉUSSIES : LES LOYAUX GARDENT LE NAVIRE !'
    : REASONS[v.reason];
  return `<div class="mt-final ${v.side}">
    <div class="mt-final-title">${v.side === 'mutins' ? 'VICTOIRE DES MUTINS' : 'VICTOIRE DES LOYAUX'}</div>
    <p>${reason}</p>
    <table class="results"><thead><tr><th></th><th>RÔLE</th><th>CAMP</th></tr></thead><tbody>
      ${v.players.map((p) => `<tr class="${v.winners.includes(p.id) ? 'ok' : 'lost'}"><td class="r-name">${c.chip(p.id, { you: false })}</td>
        <td><span class="mt-tag role-${ROLE[p.role].cls}">${ROLE[p.role].name}</span></td><td>${v.winners.includes(p.id) ? 'GAGNE' : 'PERD'}</td></tr>`).join('')}
    </tbody></table>
  </div>`;
}

function render(root, c) {
  const v = c.view;
  const key = `${v.phase}:${v.quest}:${v.captain}`;
  if (key !== phaseKey) { picked = new Set(); accuseTarget = null; phaseKey = key; }
  // petit signal quand c'est à moi d'agir
  const mine = c.seated && ((v.phase === 'pick' && v.captain === c.me) || (v.phase === 'vote' && v.myVote == null)
    || (v.phase === 'mission' && v.crew.includes(c.me) && !v.myCard) || (v.phase === 'accuse' && v.canSabotage));
  if (mine && alertKey !== key) c.sfx.turn();
  alertKey = mine ? key : null;

  root.innerHTML = `
    <div class="g-head">
      <span class="round-label">${v.phase === 'over' ? 'FIN DE LA TRAVERSÉE' : `EXPÉDITION ${v.quest + 1}/5`}</span>
      <span class="tiny"><span class="mt-ok">${v.score.ok} RÉUSSIE${v.score.ok > 1 ? 'S' : ''}</span> · <span class="mt-ko">${v.score.ko} RATÉE${v.score.ko > 1 ? 'S' : ''}</span> · ${v.n} MARINS</span>
    </div>
    ${roleBox(v, c)}
    <div class="felt mt-felt">
      ${map(v)}
      ${powder(v)}
    </div>
    ${v.phase === 'over' ? finale(v, c) : `<div class="status ${mine ? 'my-turn' : ''}">${status(v, c)}</div>`}
    ${controls(v, c)}
    ${afkButton(v, c)}
    <div class="seats mt-seats">${v.players.map((p) => seat(p, v, c)).join('')}</div>
    ${lastMission(v)}
    ${journal(v, c)}
  `;

  $('[data-ack]', root)?.addEventListener('click', () => { roleAck = true; roleShown = false; c.sfx.click(); render(root, c); });
  $('[data-toggle-role]', root)?.addEventListener('click', () => { roleShown = !roleShown; c.sfx.click(); render(root, c); });
  $('.mt-log', root)?.addEventListener('toggle', (e) => { logOpen = e.target.open; });

  for (const b of $$('button.mt-seat', root)) {
    b.addEventListener('click', () => {
      const pid = b.dataset.pid;
      if (v.phase === 'pick') {
        if (picked.has(pid)) picked.delete(pid);
        else if (picked.size < v.sizes[v.quest]) picked.add(pid);
        else { c.sfx.error(); c.toast(`ÉQUIPAGE COMPLET : ${v.sizes[v.quest]} MARINS`); return; }
      } else accuseTarget = accuseTarget === pid ? null : pid;
      c.sfx.click();
      render(root, c);
    });
  }
  $('[data-propose]', root)?.addEventListener('click', () => c.act({ type: 'propose', crew: [...picked] }));
  $('[data-clear]', root)?.addEventListener('click', () => { picked = new Set(); render(root, c); });
  for (const b of $$('[data-vote]', root)) b.addEventListener('click', () => c.act({ type: 'vote', yes: b.dataset.vote === '1' }));
  for (const b of $$('[data-card]', root)) b.addEventListener('click', () => c.act({ type: 'play', card: b.dataset.card }));
  $('[data-accuse]', root)?.addEventListener('click', () => { if (accuseTarget) c.act({ type: 'accuse', target: accuseTarget }); });
  $('[data-afk]', root)?.addEventListener('click', () => c.act({ type: 'afk' }));
}

function onEvents(list, by, c) {
  for (const e of list) {
    switch (e.type) {
      case 'propose':
        c.sfx.card();
        if (e.pid !== c.me) c.toast(`${c.name(e.pid)} PROPOSE : ${e.crew.map(c.name).join(', ')}`, 3000);
        break;
      case 'voted':
        if (e.pid !== c.me) c.sfx.click();
        break;
      case 'voteResult':
        if (e.approved) {
          c.sfx.good();
          c.toast(`ÉQUIPAGE ACCEPTÉ (${e.yes} POUR) : EN ROUTE !`, 2600);
        } else {
          c.sfx.bad();
          c.toast(`ÉQUIPAGE REFUSÉ (${e.yes} POUR). REFUS : ${e.refusals}/5`, 2600);
          setTimeout(() => c.burstOn($$('.mt-kegs img.lit').pop(), { count: 18, speed: 1.8, colors: ['#ffcd75', '#ef7d57', '#b13e53'] }), 60);
          if (e.refusals === 4) { c.sfx.alert(); c.toast('ATTENTION : ENCORE UN REFUS ET LA POUDRE EXPLOSE !', 3500); }
        }
        break;
      case 'played':
        c.sfx.card();
        break;
      case 'mission': {
        const node = () => $(`.mt-isle[data-quest="${e.quest}"]`);
        if (e.ok) {
          c.sfx.good();
          c.toast(`EXPÉDITION ${e.quest + 1} RÉUSSIE ! (${e.sabotages} SABOTAGE${e.sabotages > 1 ? 'S' : ''})`, 3000);
          setTimeout(() => c.burstOn(node(), { count: 40, speed: 2.4, colors: ['#a7f070', '#38b764', '#ffcd75'] }), 60);
        } else {
          c.sfx.bad();
          c.shake(3, 350);
          c.toast(`EXPÉDITION ${e.quest + 1} SABOTÉE ! ${e.sabotages} SABOTAGE${e.sabotages > 1 ? 'S' : ''}`, 3000);
          setTimeout(() => c.burstOn(node(), { count: 40, speed: 2.4, colors: ['#b13e53', '#ef7d57', '#1a1c2c'] }), 60);
        }
        break;
      }
      case 'hunt':
        c.sfx.alert();
        c.toast('3 RÉUSSITES ! MAIS LES MUTINS PEUVENT ENCORE DÉMASQUER LA VIGIE…', 3500);
        break;
      case 'accuse':
        c.toast(`${c.name(e.pid)} ACCUSE ${c.name(e.target)} : ${e.found ? 'C’ÉTAIT LA VIGIE !' : 'RATÉ !'}`, 4000);
        break;
      case 'skipCaptain':
        c.toast(`${c.name(e.pid)} EST ABSENT : ${c.name(e.captain)} DEVIENT CAPITAINE`, 3000);
        break;
      case 'afk':
        c.toast(`ABSENTS : ${e.pids.map(c.name).join(', ')}${e.what === 'vote' ? ' (VOTE POUR)' : e.what === 'mission' ? ' (RÉUSSITE)' : ''}`, 3000);
        break;
      case 'over':
        if (e.side === 'mutins') c.shake(3, 400);
        break;
      default:
    }
  }
}

function reset() {
  picked = new Set();
  accuseTarget = null;
  roleAck = false;
  roleShown = false;
  logOpen = false;
  phaseKey = null;
  alertKey = null;
}

const tile = () => `<img class="mt-tile-flag" src="${FLAG_URL}" alt=""><img class="mt-tile-ship" src="${SHIP_URL}" alt="">`;

export default { render, onEvents, reset, tile };
