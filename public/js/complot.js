/* PIXEL TABLE — interface de COMPLOT (intrigues à la cour, bluff sur les personnages) */
import { $, $$, esc, spriteUrl } from './core.js';
import { cardBack } from './cards.js';

// ---------------------------------------------------------------------------
// Personnages et actions
// ---------------------------------------------------------------------------
const ROLE = {
  tresorier: {
    name: 'TRÉSORIER', act: 'IMPÔT : +3 OR', counter: 'CONTRE LA COLLECTE',
    rows: ['...ooo...', '....o....', '..yyyyy..', '.yyydyyy.', 'yyyddddyy', 'yyyyddyyy', 'yyddddyyy', '.yyydyyy.', '..yyyyy..'],
    colors: { o: '#ef7d57', y: '#ffcd75', d: '#ef7d57' },
  },
  empoisonneuse: {
    name: 'EMPOISONNEUSE', act: 'POISON : PAIE 3, LA CIBLE PERD 1 INFLUENCE', counter: 'NE CONTRE RIEN',
    rows: ['...ooo...', '...sss...', '...sgs...', '..ggggg..', '.gwwwwwg.', '.gwkwkwg.', '.gwwwwwg.', '.ggwwwgg.', '..ggggg..'],
    colors: { o: '#ef7d57', s: '#94b0c2', g: '#38b764', w: '#f4f4f4', k: '#1a1c2c' },
  },
  corsaire: {
    name: 'CORSAIRE', act: 'PILLAGE : PRENDS 2 OR À LA CIBLE', counter: 'CONTRE LE PILLAGE',
    rows: ['...rrr...', '...r.r...', '...rrr...', '.rrrrrrr.', '....r....', '....r....', 'r...r...r', 'rr..r..rr', '.rrrrrrr.'],
    colors: { r: '#b13e53' },
  },
  alchimiste: {
    name: 'ALCHIMISTE', act: 'TRANSMUTATION : PIOCHE 2, GARDE TES PRÉFÉRÉES', counter: 'CONTRE LE PILLAGE',
    rows: ['c.......c', '...ppp...', '..pcccp..', '.pcwcccp.', 'ppwcccccp', '.pcccccp.', '..pcccp..', '...ppp...', 'c.......c'],
    colors: { c: '#73eff7', p: '#5d275d', w: '#f4f4f4' },
  },
  garde: {
    name: 'GARDE ROYAL', act: 'AUCUNE ACTION', counter: 'CONTRE LE POISON',
    rows: ['sssssssss', 'sbbbybbbs', 'sbbbybbbs', 'syyyyyyys', 'sbbbybbbs', '.sbbybbs.', '.sbbybbs.', '..sbybs..', '...sss...'],
    colors: { s: '#94b0c2', b: '#3b5dc9', y: '#ffcd75' },
  },
};
let ICONS = null; // sprites créés au premier rendu (le canvas a besoin du DOM)
const icon = (r) => {
  if (!ICONS) ICONS = Object.fromEntries(Object.entries(ROLE).map(([k, v]) => [k, spriteUrl(v.rows, v.colors)]));
  return ICONS[r];
};
let COIN = null;
const coin = () => (COIN ||= spriteUrl(['..yyy..', '.yoooy.', 'yoyyyoy', 'yoyyyoy', 'yoyyyoy', '.yoooy.', '..yyy..'], { y: '#ffcd75', o: '#ef7d57' }));

const ACTS = [
  { id: 'revenu', name: 'REVENU', desc: '+1 OR. PERSONNE NE PEUT L’EMPÊCHER.', cost: 0 },
  { id: 'collecte', name: 'COLLECTE', desc: '+2 OR. UN TRÉSORIER PEUT LA CONTRER.', cost: 0 },
  { id: 'impot', name: 'IMPÔT', desc: '+3 OR.', claim: 'tresorier', cost: 0 },
  { id: 'pillage', name: 'PILLAGE', desc: 'PRENDS 2 OR À UN JOUEUR.', claim: 'corsaire', target: true, cost: 0 },
  { id: 'transmutation', name: 'TRANSMUTATION', desc: 'PIOCHE 2 CARTES, GARDE CELLES QUE TU VEUX.', claim: 'alchimiste', cost: 0 },
  { id: 'poison', name: 'POISON', desc: 'PAIE 3 : LA CIBLE PERD UNE INFLUENCE.', claim: 'empoisonneuse', target: true, cost: 3 },
  { id: 'revolte', name: 'RÉVOLTE', desc: 'PAIE 7 : LA CIBLE PERD UNE INFLUENCE. IMPARABLE.', target: true, cost: 7 },
];
const ACT = Object.fromEntries(ACTS.map((a) => [a.id, a]));
const BLOCK_ROLES = { collecte: ['tresorier'], pillage: ['corsaire', 'alchimiste'], poison: ['garde'] };

// ---------------------------------------------------------------------------
// État local (composition d'une action, sélection de l'échange)
// ---------------------------------------------------------------------------
let picked = null; // action choisie qui attend une cible
let keepSel = []; // indices gardés pendant la transmutation
let lastNeedKey = null;
let exchangeKey = null;

function reset() { picked = null; keepSel = []; lastNeedKey = null; exchangeKey = null; }

// ---------------------------------------------------------------------------
// Rendu des cartes
// ---------------------------------------------------------------------------
function roleCard(role, { big = false, small = false, revealed = false, tag = 'div', data = '', sel = false, pick = false, title = '' } = {}) {
  const r = ROLE[role];
  const cls = ['card', 'cp-card', 'role-' + role, big && 'cp-big', small && 'small', revealed && 'cp-lost', pick && 'cp-pick', sel && 'sel'].filter(Boolean).join(' ');
  return `<${tag} class="${cls}" ${tag === 'button' ? 'type="button"' : ''} ${data} title="${title || `${r.name} · ${r.act} · ${r.counter}`}">
    <img src="${icon(role)}" alt="">
    ${small ? '' : `<span class="cp-name">${r.name}</span>`}
    ${big ? `<span class="cp-power">${r.act}</span><span class="cp-power cp-counter">${r.counter}</span>` : ''}
    ${revealed && !small ? '<span class="cp-lost-tag">PERDUE</span>' : ''}
  </${tag}>`;
}

const gold = (n) => `<span class="cp-gold" title="${n} pièce(s) d’or"><img src="${coin()}" alt=""><b>${n}</b></span>`;

// ---------------------------------------------------------------------------
// Textes
// ---------------------------------------------------------------------------
function actionText(pd, c) {
  const a = ACT[pd.action];
  let t = `${esc(c.name(pd.actor))} : ${a.name}`;
  if (pd.target) t += ` SUR ${esc(c.name(pd.target))}`;
  if (pd.claim) t += ` <span class="cp-claim">(${ROLE[pd.claim].name})</span>`;
  return t;
}

function stageText(v, c) {
  const pd = v.pending;
  if (v.phase === 'lose') {
    return v.loser === c.me ? 'TU PERDS UNE INFLUENCE : CHOISIS LA CARTE À RÉVÉLER' : `${esc(c.name(v.loser))} PERD UNE INFLUENCE ET CHOISIT LA CARTE À RÉVÉLER…`;
  }
  if (!pd) return '';
  switch (v.phase) {
    case 'challenge':
      return `${esc(c.name(pd.actor))} DIT AVOIR UN ${ROLE[pd.claim].name}. QUELQU’UN CONTESTE ?`;
    case 'block': {
      const roles = BLOCK_ROLES[pd.action].map((r) => ROLE[r].name).join(' OU ');
      return pd.action === 'collecte'
        ? `QUELQU’UN SE DIT ${roles} POUR CONTRER LA COLLECTE ?`
        : `${esc(c.name(pd.target))} PEUT CONTRER AVEC ${roles}`;
    }
    case 'challengeBlock':
      return `${esc(c.name(pd.block.pid))} CONTRE AVEC ${ROLE[pd.block.role].name}. QUELQU’UN CONTESTE ?`;
    case 'exchange':
      return pd.actor === c.me ? 'TRANSMUTATION : CHOISIS LES CARTES À GARDER' : `${esc(c.name(pd.actor))} CHOISIT SES CARTES (TRANSMUTATION)…`;
    default:
      return '';
  }
}

function logLine(e, c) {
  const n = (pid) => `<b>${esc(c.name(pid))}</b>`;
  switch (e.type) {
    case 'declare': {
      const a = ACT[e.action];
      return `${n(e.pid)} : ${a.name}${e.target ? ` → ${n(e.target)}` : ''}${e.claim ? ` <span class="cp-claim">(${ROLE[e.claim].name})</span>` : ''}`;
    }
    case 'challenge':
      return `${n(e.pid)} CONTESTE ${n(e.target)} : ${e.truth ? `<span class="ok">${ROLE[e.role].name} MONTRÉ !</span>` : '<span class="ko">BLUFF DÉMASQUÉ !</span>'}`;
    case 'block': return `${n(e.pid)} CONTRE AVEC ${ROLE[e.role].name}`;
    case 'blocked': return `${ACT[e.action].name} DE ${n(e.actor)} CONTRÉ`;
    case 'lose': return `${n(e.pid)} RÉVÈLE <span class="ko">${ROLE[e.role].name}</span>`;
    case 'eliminated': return `${n(e.pid)} QUITTE LA COUR !`;
    case 'gain': return `${n(e.pid)} <span class="ok">+${e.amount} OR</span>`;
    case 'steal': return `${n(e.pid)} PILLE <span class="ok">${e.amount} OR</span> À ${n(e.target)}`;
    case 'hit': return `${e.action === 'poison' ? 'POISON' : 'RÉVOLTE'} CONTRE ${n(e.target)}`;
    case 'exchange': return `${n(e.pid)} A TRANSMUTÉ SES CARTES`;
    case 'afk': return `ABSENT${e.pids.length > 1 ? 'S' : ''} : ${e.pids.map(n).join(', ')} (CHOIX AUTOMATIQUE)`;
    case 'over': return `<span class="ok">VICTOIRE DE ${e.winners.map(n).join(', ')} !</span>`;
    default: return '';
  }
}

// Qui doit agir en ce moment (pour le bouton des absents)
function awaited(v) {
  if (v.phase === 'action') return [v.turn];
  if (v.phase === 'lose') return [v.loser];
  if (v.phase === 'exchange') return [v.pending.actor];
  if (v.pending) return v.pending.waiting;
  return [];
}

// ---------------------------------------------------------------------------
// Sièges
// ---------------------------------------------------------------------------
function badge(p, v) {
  const pd = v.pending;
  if (!p.alive) return '<span class="cp-badge dead">ÉLIMINÉ</span>';
  if (v.phase === 'lose' && v.loser === p.id) return '<span class="cp-badge hot">RÉVÈLE UNE CARTE…</span>';
  if (!pd) return v.turn === p.id && v.phase === 'action' ? '<span class="cp-badge hot">CHOISIT…</span>' : '';
  if (pd.actor === p.id) return `<span class="cp-badge act">${ACT[pd.action].name}</span>`;
  if (pd.block?.pid === p.id) return `<span class="cp-badge act">CONTRE</span>`;
  if (pd.waiting.includes(p.id)) return '<span class="cp-badge hot">RÉFLÉCHIT…</span>';
  if (pd.passed.includes(p.id)) return '<span class="cp-badge ok">PASSE</span>';
  return '';
}

function seat(p, v, c) {
  const cards = p.cards.map((card) => (card.role
    ? roleCard(card.role, { small: true, revealed: card.revealed })
    : cardBack({ small: true }))).join('');
  const isTarget = v.pending?.target === p.id;
  return `<div class="seat cp-seat ${v.turn === p.id ? 'turn' : ''} ${p.alive ? '' : 'dead'} ${isTarget ? 'cp-targeted' : ''}" data-pid="${p.id}">
    <div class="seat-head">${c.chip(p.id)}</div>
    <div class="cp-row">${gold(p.gold)}<span class="muted tiny">${p.influence} INFLUENCE${p.influence > 1 ? 'S' : ''}</span></div>
    <div class="seat-cards">${cards}</div>
    ${badge(p, v)}
  </div>`;
}

// ---------------------------------------------------------------------------
// Panneaux de décision
// ---------------------------------------------------------------------------
function actionPanel(v, meP, c) {
  const targets = v.players.filter((p) => p.alive && p.id !== c.me);
  const hidden = meP.cards.filter((x) => !x.revealed).map((x) => x.role);
  const forced = meP.gold >= v.forcedAt;

  if (picked) {
    const a = ACT[picked];
    const ok = targets.filter((t) => picked !== 'pillage' || t.gold > 0);
    return `<div class="cp-panel">
      <p class="cp-ask">${a.name} : CHOISIS TA CIBLE</p>
      <div class="cp-targets">${ok.map((t) => `<button class="btn btn-red cp-target" data-target="${t.id}" type="button">
        <img class="avatar" src="${c.avatar(t.id)}" alt="">${esc(c.name(t.id))} ${gold(t.gold)}</button>`).join('')}</div>
      <button class="btn btn-small btn-dark" data-cancel type="button">ANNULER</button>
    </div>`;
  }

  const buttons = ACTS.map((a) => {
    let why = '';
    if (forced && a.id !== 'revolte') why = '10 PIÈCES : RÉVOLTE OBLIGATOIRE';
    else if (meP.gold < a.cost) why = `IL FAUT ${a.cost} OR`;
    else if (a.id === 'pillage' && !targets.some((t) => t.gold > 0)) why = 'PERSONNE N’A D’OR';
    const claim = a.claim
      ? `<span class="cp-tag ${hidden.includes(a.claim) ? 'true' : 'bluff'}">${ROLE[a.claim].name} · ${hidden.includes(a.claim) ? 'TU L’AS' : 'BLUFF'}</span>`
      : '<span class="cp-tag">SANS PERSONNAGE</span>';
    return `<button class="btn ${why ? '' : a.id === 'revolte' ? 'btn-red' : a.claim ? 'btn-blue' : 'btn-green'} cp-act" data-act="${a.id}" type="button" ${why ? 'disabled' : ''}>
      <b>${a.name}${a.cost ? ` <span class="cp-cost">-${a.cost} OR</span>` : ''}</b>
      ${claim}
      <small>${why || a.desc}</small>
    </button>`;
  }).join('');
  return `<div class="cp-panel">
    <p class="cp-ask">${forced ? '10 PIÈCES OU PLUS : TU DOIS LANCER UNE RÉVOLTE' : 'À TOI ! CHOISIS UNE ACTION'}</p>
    <div class="cp-actions">${buttons}</div>
  </div>`;
}

function reactionButtons(v, meP, c) {
  const pd = v.pending;
  if (!pd || !meP?.alive || !pd.waiting.includes(c.me)) return '';
  const hidden = meP.cards.filter((x) => !x.revealed).map((x) => x.role);
  if (v.phase === 'challenge' || v.phase === 'challengeBlock') {
    const who = v.phase === 'challenge' ? pd.actor : pd.block.pid;
    const role = v.phase === 'challenge' ? pd.claim : pd.block.role;
    return `<div class="cp-react">
      <button class="btn btn-red" data-challenge type="button">CONTESTER<small>${esc(c.name(who))} N’A PAS DE ${ROLE[role].name}</small></button>
      <button class="btn btn-dark" data-pass type="button">LAISSER PASSER</button>
    </div>`;
  }
  if (v.phase === 'block') {
    return `<div class="cp-react">
      ${BLOCK_ROLES[pd.action].map((r) => `<button class="btn btn-yellow" data-block="${r}" type="button">CONTRER : ${ROLE[r].name}
        <small class="${hidden.includes(r) ? 'true' : 'bluff'}">${hidden.includes(r) ? 'TU L’AS' : 'BLUFF'}</small></button>`).join('')}
      <button class="btn btn-dark" data-pass type="button">LAISSER PASSER</button>
    </div>`;
  }
  return '';
}

function waitingList(v, c) {
  const pd = v.pending;
  if (!pd || !['challenge', 'block', 'challengeBlock'].includes(v.phase)) return '';
  const all = [...pd.passed.filter((id) => v.players.find((p) => p.id === id)?.alive), ...pd.waiting];
  return `<div class="cp-waiting">
    <span class="muted tiny">RÉPONSES ${all.length - pd.waiting.length}/${all.length}</span>
    ${all.map((id) => `<span class="cp-w ${pd.waiting.includes(id) ? 'wait' : 'ok'}">${pd.waiting.includes(id) ? '…' : '✓'} ${esc(c.name(id))}${c.online(id) ? '' : ' (ZZZ)'}</span>`).join('')}
  </div>`;
}

const HELP = `<div class="panel cp-help">
  <h2>AIDE-MÉMOIRE</h2>
  <table>
    <tr><th></th><th>ACTION</th><th>CONTRE</th></tr>
    ${Object.keys(ROLE).map((r) => `<tr><td class="cp-help-role"><span class="cp-help-ico role-${r}"></span>${ROLE[r].name}</td><td>${ROLE[r].act}</td><td>${ROLE[r].counter}</td></tr>`).join('')}
    <tr><td class="cp-help-role">TOUS</td><td>REVENU +1 · COLLECTE +2 · RÉVOLTE (7 OR)</td><td>-</td></tr>
  </table>
  <p class="muted tiny">TOUT LE MONDE PEUT BLUFFER. CONTESTER ÉCHOUÉ = TU PERDS UNE INFLUENCE.</p>
</div>`;

// ---------------------------------------------------------------------------
// Rendu principal
// ---------------------------------------------------------------------------
function render(root, c) {
  const v = c.view;
  const meP = v.players.find((p) => p.id === c.me);
  const i = v.players.findIndex((p) => p.id === c.me);
  const others = i < 0 ? v.players : [...v.players.slice(i + 1), ...v.players.slice(0, i)];
  const pd = v.pending;
  const myTurn = v.phase === 'action' && v.turn === c.me;
  if (!myTurn) picked = null;

  // échange : nouvelle sélection à chaque transmutation
  const exKey = v.phase === 'exchange' && v.options ? JSON.stringify(v.options) : null;
  if (exKey !== exchangeKey) { exchangeKey = exKey; keepSel = []; }

  // signal sonore quand on attend ma décision
  const need = (myTurn || (pd?.waiting.includes(c.me)) || (v.phase === 'lose' && v.loser === c.me) || (v.phase === 'exchange' && pd?.actor === c.me))
    ? `${v.phase}:${v.turn}:${pd?.stage}:${pd?.passed.length}` : null;
  if (need && need !== lastNeedKey && lastNeedKey !== null) c.sfx.turn();
  lastNeedKey = need || '';

  // bandeau central
  let main;
  if (v.phase === 'over') main = 'FIN DU COMPLOT';
  else if (v.phase === 'action') main = myTurn ? 'À TOI DE JOUER !' : `${esc(c.name(v.turn))} CHOISIT UNE ACTION…`;
  else if (pd) main = actionText(pd, c);
  else main = '';
  const sub = v.phase === 'action'
    ? (myTurn ? 'CHOISIS UNE ACTION CI-DESSOUS. TU PEUX BLUFFER SUR TES PERSONNAGES.' : 'ATTENDS SON ANNONCE : TU POURRAS PEUT-ÊTRE LA CONTESTER.')
    : stageText(v, c);
  const absents = c.seated && v.phase !== 'over' ? awaited(v).filter((id) => id && !c.online(id)) : [];

  // zone de décision personnelle
  let controls = '';
  if (meP && meP.alive && myTurn) controls = actionPanel(v, meP, c);
  else if (v.phase === 'exchange' && v.options) {
    controls = `<div class="cp-panel">
      <p class="cp-ask">GARDE ${pd.keep} CARTE${pd.keep > 1 ? 'S' : ''} (${keepSel.length}/${pd.keep}). LES AUTRES RETOURNENT DANS LA PIOCHE.</p>
      <div class="hand">${v.options.map((r, k) => roleCard(r, { big: true, tag: 'button', pick: true, sel: keepSel.includes(k), data: `data-keep="${k}"` })).join('')}</div>
      <button class="btn btn-big btn-green" data-exchange type="button" ${keepSel.length === pd.keep ? '' : 'disabled'}>GARDER CES CARTES</button>
    </div>`;
  }

  const loseMine = v.phase === 'lose' && v.loser === c.me;
  const myCards = meP ? meP.cards.map((card, k) => (loseMine && !card.revealed
    ? roleCard(card.role, { big: true, tag: 'button', pick: true, data: `data-lose="${k}"`, title: 'RÉVÉLER CETTE CARTE' })
    : roleCard(card.role, { big: true, revealed: card.revealed }))).join('') : '';

  root.innerHTML = `
    <div class="g-head">
      <span class="round-label">COMPLOT</span>
      <span class="muted tiny">PIOCHE : ${v.deckCount} · EN JEU : ${v.players.filter((p) => p.alive).length}/${v.players.length}</span>
    </div>
    <div class="seats">${others.map((p) => seat(p, v, c)).join('')}</div>
    <div class="felt cp-felt">
      <div class="cp-main">${main}</div>
      ${sub ? `<div class="cp-sub">${sub}</div>` : ''}
      ${waitingList(v, c)}
      ${reactionButtons(v, meP, c)}
      ${absents.length ? `<button class="btn btn-small btn-dark" data-afk type="button">ABSENT${absents.length > 1 ? 'S' : ''} (${absents.map((id) => esc(c.name(id))).join(', ')}) : JOUER POUR ${absents.length > 1 ? 'EUX' : 'LUI'}</button>` : ''}
    </div>
    ${loseMine ? '<div class="status my-turn">CLIQUE SUR LA CARTE À RÉVÉLER (ELLE SERA PERDUE)</div>' : ''}
    ${controls}
    ${meP ? `<div class="my-zone">
      <div class="seat cp-seat mine ${v.turn === c.me ? 'turn' : ''} ${meP.alive ? '' : 'dead'}" data-pid="${c.me}">
        <div class="seat-head">${c.chip(c.me)}</div>
        ${gold(meP.gold)}
        <span class="muted tiny">${meP.alive ? `${meP.influence} INFLUENCE${meP.influence > 1 ? 'S' : ''}` : 'ÉLIMINÉ'}</span>
      </div>
      <div class="hand cp-hand">${myCards}</div>
      <p class="muted tiny center">TES PERSONNAGES : TOI SEUL LES VOIS.</p>
    </div>` : '<p class="muted tiny center">TU REGARDES CETTE PARTIE.</p>'}
    <div class="cp-bottom">
      <div class="panel cp-log">
        <h2>JOURNAL</h2>
        <ol>${v.log.slice(-10).reverse().map((e) => `<li>${logLine(e, c)}</li>`).join('') || '<li class="muted">LA PARTIE COMMENCE.</li>'}</ol>
      </div>
      ${HELP}
    </div>
  `;

  for (const b of $$('.cp-help-ico', root)) {
    const r = [...b.classList].find((x) => x.startsWith('role-')).slice(5);
    b.innerHTML = `<img src="${icon(r)}" alt="">`;
  }
  for (const b of $$('[data-act]', root)) {
    b.addEventListener('click', () => {
      const a = ACT[b.dataset.act];
      c.sfx.click();
      if (a.target) {
        const ts = v.players.filter((p) => p.alive && p.id !== c.me && (a.id !== 'pillage' || p.gold > 0));
        if (ts.length === 1) { c.act({ type: 'action', action: a.id, target: ts[0].id }); return; }
        picked = a.id;
        render(root, c);
        return;
      }
      c.act({ type: 'action', action: a.id });
    });
  }
  for (const b of $$('[data-target]', root)) {
    b.addEventListener('click', () => { const a = picked; picked = null; c.act({ type: 'action', action: a, target: b.dataset.target }); });
  }
  $('[data-cancel]', root)?.addEventListener('click', () => { picked = null; c.sfx.click(); render(root, c); });
  $('[data-challenge]', root)?.addEventListener('click', () => c.act({ type: 'challenge' }));
  $('[data-pass]', root)?.addEventListener('click', () => c.act({ type: 'pass' }));
  for (const b of $$('[data-block]', root)) b.addEventListener('click', () => c.act({ type: 'block', role: b.dataset.block }));
  for (const b of $$('[data-lose]', root)) b.addEventListener('click', () => c.act({ type: 'lose', index: Number(b.dataset.lose) }));
  for (const b of $$('[data-keep]', root)) {
    b.addEventListener('click', () => {
      const k = Number(b.dataset.keep);
      if (keepSel.includes(k)) keepSel = keepSel.filter((x) => x !== k);
      else if (keepSel.length < pd.keep) keepSel = [...keepSel, k];
      else keepSel = [...keepSel.slice(1), k];
      c.sfx.click();
      render(root, c);
    });
  }
  $('[data-exchange]', root)?.addEventListener('click', () => c.act({ type: 'exchange', keep: keepSel }));
  $('[data-afk]', root)?.addEventListener('click', () => c.act({ type: 'afk' }));
}

// ---------------------------------------------------------------------------
// Effets
// ---------------------------------------------------------------------------
const seatEl = (pid) => $(`.cp-seat[data-pid="${pid}"]`);

function onEvents(list, by, c) {
  for (const e of list) {
    switch (e.type) {
      case 'declare': {
        c.sfx.card();
        if (e.pid !== c.me) c.toast(`${c.name(e.pid)} : ${ACT[e.action].name}${e.claim ? ` (${ROLE[e.claim].name})` : ''}${e.target ? ` SUR ${e.target === c.me ? 'TOI' : c.name(e.target)}` : ''}`, 2600);
        if (e.target === c.me && (e.action === 'poison' || e.action === 'revolte' || e.action === 'pillage')) c.sfx.alert();
        break;
      }
      case 'challenge':
        c.sfx.alert();
        c.toast(`${c.name(e.pid)} CONTESTE ${c.name(e.target)} : ${e.truth ? `${ROLE[e.role].name} MONTRÉ !` : 'BLUFF DÉMASQUÉ !'}`, 3200);
        setTimeout(() => c.burstOn(seatEl(e.truth ? e.target : e.pid), { count: 24, speed: 2, colors: e.truth ? ['#a7f070', '#38b764', '#f4f4f4'] : ['#b13e53', '#ef7d57'] }), 60);
        if (e.pid === c.me || e.target === c.me) c.shake(2, 250);
        break;
      case 'block':
        c.sfx.alert();
        c.toast(`${c.name(e.pid)} CONTRE AVEC ${ROLE[e.role].name} !`, 2600);
        break;
      case 'blocked':
        c.sfx.bad();
        c.toast(`${ACT[e.action].name} CONTRÉ PAR ${c.name(e.pid)}`);
        break;
      case 'lose':
        if (e.pid === c.me) { c.sfx.bad(); c.shake(2, 300); } else c.sfx.card();
        c.toast(`${c.name(e.pid)} RÉVÈLE : ${ROLE[e.role].name}`);
        break;
      case 'eliminated':
        c.toast(`${c.name(e.pid)} QUITTE LA COUR !`, 3000);
        if (e.pid === c.me) { c.sfx.bad(); c.shake(4, 450); }
        setTimeout(() => c.burstOn(seatEl(e.pid), { count: 40, speed: 2.4, colors: ['#566c86', '#94b0c2', '#b13e53'] }), 60);
        break;
      case 'gain':
        if (e.pid === c.me) c.sfx.coin();
        setTimeout(() => c.burstOn($(`.cp-seat[data-pid="${e.pid}"] .cp-gold`), { count: 6 + e.amount * 4, speed: 1.5, colors: ['#ffcd75', '#ef7d57'] }), 60);
        break;
      case 'steal':
        c.sfx.coin();
        c.toast(`${c.name(e.pid)} PILLE ${e.amount} OR À ${e.target === c.me ? 'TOI' : c.name(e.target)}`);
        setTimeout(() => c.burstOn($(`.cp-seat[data-pid="${e.target}"] .cp-gold`), { count: 14, speed: 1.8, colors: ['#ffcd75', '#ef7d57'] }), 60);
        break;
      case 'exchange':
        c.sfx.draw(2);
        if (e.pid !== c.me) c.toast(`${c.name(e.pid)} A TRANSMUTÉ SES CARTES`);
        break;
      case 'afk':
        c.toast(`ABSENT : ${e.pids.map((p) => c.name(p)).join(', ')} (CHOIX AUTOMATIQUE)`);
        break;
      default:
        break;
    }
  }
}

// Tuile de l'accueil / du salon
function tile() {
  return roleCard('empoisonneuse', { small: true }) + roleCard('garde', { small: true }) + cardBack({ small: true });
}

export default { render, onEvents, reset, tile };
