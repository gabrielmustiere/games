/* PIXEL TABLE — interface des DÉS MENTEURS */
import { $, $$, esc, store } from './core.js';
import { die } from './cards.js';

let comp = null; // enchère en cours de composition { qty, face }
let compKey = null;
let turnKey = null;
let rollingUntil = 0;
let proba = store.get('menteurs.proba', '1') === '1';

// --- mêmes règles que le serveur (pour guider, le serveur reste l'arbitre) ---
function bidError(prev, qty, face, palifico, total) {
  if (qty < 1) return 'AU MOINS 1 DÉ';
  if (qty > total) return `IL N’Y A QUE ${total} DÉS EN JEU`;
  if (!prev) return face === 1 && !palifico ? 'ON N’OUVRE PAS SUR LES PACOS' : null;
  if (palifico) {
    if (face !== prev.face) return 'PALIFICO : LA VALEUR NE CHANGE PAS';
    return qty > prev.qty ? null : 'PALIFICO : MONTE LA QUANTITÉ';
  }
  if (prev.face !== 1 && face !== 1) {
    return qty > prev.qty || (qty === prev.qty && face > prev.face) ? null : 'PLUS DE DÉS, OU UNE VALEUR PLUS HAUTE';
  }
  if (prev.face !== 1) {
    const min = Math.ceil(prev.qty / 2);
    return qty >= min ? null : `AUX PACOS : AU MOINS ${min}`;
  }
  if (face === 1) return qty > prev.qty ? null : 'PLUS DE PACOS';
  const min = prev.qty * 2 + 1;
  return qty >= min ? null : `SORTIR DES PACOS : AU MOINS ${min}`;
}
// plus petite quantité légale pour cette valeur, ou null
function minQty(v, face) {
  for (let q = 1; q <= v.total; q++) if (!bidError(v.bid, q, face, v.palifico, v.total)) return q;
  return null;
}
function defaultBid(v) {
  const faces = [2, 3, 4, 5, 6, 1];
  let best = null;
  for (const f of faces) {
    const q = minQty(v, f);
    if (q == null) continue;
    // à quantité égale, la valeur la plus basse ; les pacos valent double
    const w = f === 1 ? q * 2 : q;
    if (!best || w < best.w) best = { qty: q, face: f, w };
  }
  return best ? { qty: best.qty, face: best.face } : { qty: 1, face: 2 };
}

const wild = (v, face) => face !== 1 && !v.palifico;
const matches = (v, dice, face) => dice.filter((d) => d === face || (wild(v, face) && d === 1)).length;

// Chance que « qty × face » soit vrai, d'après mes dés et les dés inconnus
function chance(v, qty, face) {
  const mine = v.hand || [];
  const have = matches(v, mine, face);
  const n = v.total - mine.length;
  const p = wild(v, face) ? 1 / 3 : 1 / 6;
  const need = qty - have;
  const expected = have + n * p;
  if (need <= 0) return { pct: 100, expected };
  if (need > n) return { pct: 0, expected };
  let pmf = (1 - p) ** n;
  let below = 0;
  for (let i = 0; i < need; i++) {
    below += pmf;
    pmf = (pmf * (n - i) / (i + 1)) * (p / (1 - p));
  }
  return { pct: Math.max(0, Math.min(100, Math.round((1 - below) * 100))), expected };
}

const faceName = (f) => (f === 1 ? 'PACO' : String(f));
const fmt = (x) => x.toFixed(1).replace('.', ',');

function cup(count, start) {
  const pips = Array.from({ length: start }, (_, i) => `<i class="${i < count ? 'on' : ''}"></i>`).join('');
  return `<div class="mt-cup" title="${count} dé(s) sous le gobelet"><b>${count}</b></div><div class="mt-pips">${pips}</div>`;
}

function diceRow(v, dice, face, { small = true, rolling = false } = {}) {
  return `<div class="mt-dice ${small ? 'mt-small' : ''}">${dice.map((d) => {
    const hit = face != null && (d === face || (wild(v, face) && d === 1));
    return `<span class="mt-d ${face == null ? '' : hit ? 'hit' : 'miss'}">${die(d, { rolling })}</span>`;
  }).join('')}</div>`;
}

function lastBidOf(v, pid) {
  for (let i = v.history.length - 1; i >= 0; i--) if (v.history[i].pid === pid) return v.history[i];
  return null;
}

function seat(p, v, c) {
  const r = v.reveal;
  const face = r ? r.bid.face : null;
  const lb = v.phase === 'bid' ? lastBidOf(v, p.id) : null;
  const tags = [
    v.bid && v.bid.pid === p.id && v.phase === 'bid' ? '<span class="tag mt-tag">ENCHÈRE</span>' : '',
    v.palificoPid === p.id && v.palifico ? '<span class="tag mt-tag pal">PALIFICO</span>' : '',
    r && r.loser === p.id ? '<span class="tag mt-tag lose">-1 DÉ</span>' : '',
    r && r.gainer === p.id ? `<span class="tag mt-tag win">${r.full ? 'PILE !' : '+1 DÉ'}</span>` : '',
  ].join('');
  let inner;
  if (!p.alive && !(p.dice && p.dice.length)) inner = '<div class="seat-stats muted">ÉLIMINÉ</div>';
  else if (p.dice) inner = diceRow(v, p.dice, face);
  else inner = `<div class="mt-cupzone">${cup(p.count, v.start)}</div>`;
  return `<div class="seat mt-seat ${v.turn === p.id ? 'turn' : ''} ${p.alive ? '' : 'dead'}" data-pid="${p.id}">
    <div class="seat-head">${c.chip(p.id)}</div>
    <div class="seat-stats"><span>DÉS <b>${p.count}</b></span>${lb ? `<span>A DIT <b>${lb.qty}×${faceName(lb.face)}</b></span>` : ''}</div>
    ${tags ? `<div class="mt-tags">${tags}</div>` : ''}
    ${inner}
  </div>`;
}

function center(v, c) {
  const r = v.reveal;
  if (r) {
    const who = esc(c.name(r.caller));
    let verdict;
    if (r.gainer) verdict = r.full ? `${esc(c.name(r.gainer))} TOMBE PILE ! (DÉJÀ AU MAXIMUM)` : `${esc(c.name(r.gainer))} TOMBE PILE : +1 DÉ !`;
    else verdict = `${esc(c.name(r.loser))} PERD UN DÉ${r.eliminated ? ' ET EST ÉLIMINÉ' : ''}`;
    return `<div class="mt-reveal">
      <div class="mt-call">${r.kind === 'dudo' ? `${who} : DUDO !` : `${who} : PILE !`}</div>
      <div class="mt-bid small"><span class="mt-lbl">ENCHÈRE DE ${esc(c.name(r.bidder))}</span><span class="mt-qty">${r.bid.qty}</span><span class="mt-x">×</span>${die(r.bid.face)}</div>
      <div class="mt-count">IL Y EN A <b>${r.count}</b>${r.palifico ? ' (PALIFICO : SANS JOKER)' : r.bid.face !== 1 ? ' (PACOS COMPRIS)' : ''}</div>
      <div class="mt-verdict">${verdict}</div>
      ${r.palificoNext ? `<div class="mt-pal">${esc(c.name(r.palificoNext))} N’A PLUS QU’UN DÉ : MANCHE PALIFICO !</div>` : ''}
    </div>`;
  }
  if (!v.bid) {
    return `<div class="mt-reveal"><div class="mt-none">AUCUNE ENCHÈRE</div>
      <div class="muted tiny">${esc(c.name(v.turn))} OUVRE LA MANCHE${v.palifico ? ' (PALIFICO : PAS DE JOKER, VALEUR FIGÉE)' : ''}</div></div>`;
  }
  const ch = proba ? chance(v, v.bid.qty, v.bid.face) : null;
  return `<div class="mt-reveal">
    <div class="mt-bid"><span class="mt-qty">${v.bid.qty}</span><span class="mt-x">×</span>${die(v.bid.face)}</div>
    <div class="tiny">ENCHÈRE DE ${esc(c.name(v.bid.pid))}${v.bid.face === 1 ? ' (PACOS)' : wild(v, v.bid.face) ? ' · PACOS COMPRIS' : ''}</div>
    ${ch ? `<div class="mt-odds tiny">ATTENDU ≈ ${fmt(ch.expected)} · CHANCE QU’ELLE SOIT VRAIE : <b class="${ch.pct >= 50 ? 'ok' : 'ko'}">${ch.pct} %</b></div>` : ''}
  </div>`;
}

function status(v, c) {
  const meP = v.players.find((p) => p.id === c.me);
  if (v.phase === 'over') return 'PARTIE TERMINÉE';
  if (v.phase === 'reveal') return 'RÉVÉLATION ! TOUS LES GOBELETS SONT LEVÉS';
  if (meP && !meP.alive) return `TU ES ÉLIMINÉ · ${esc(c.name(v.turn))} JOUE...`;
  if (v.turn === c.me) {
    if (!v.bid) return v.palifico ? 'À TOI D’OUVRIR (PALIFICO) : CHOISIS BIEN TA VALEUR, ELLE NE CHANGERA PLUS' : 'À TOI D’OUVRIR : ANNONCE UNE ENCHÈRE';
    return 'À TOI : SURENCHÉRIS OU CRIE DUDO !';
  }
  return `${esc(c.name(v.turn))} RÉFLÉCHIT...`;
}

function composer(v) {
  const key = `${v.round}:${v.history.length}`;
  if (key !== compKey || !comp) { compKey = key; comp = defaultBid(v); }
  const err = bidError(v.bid, comp.qty, comp.face, v.palifico, v.total);
  const faces = [1, 2, 3, 4, 5, 6].map((f) => {
    const q = minQty(v, f);
    return `<span class="mt-face ${q == null ? 'off' : ''}" title="${q == null ? 'IMPOSSIBLE' : `DÈS ${q}`}">${die(f, { tag: 'button', i: f, kept: f === comp.face, disabled: q == null })}</span>`;
  }).join('');
  const ch = proba ? chance(v, comp.qty, comp.face) : null;
  return `<div class="mt-composer">
    <div class="mt-row">
      <button class="btn btn-small btn-dark" data-q="-1" ${comp.qty <= 1 ? 'disabled' : ''} aria-label="moins">-</button>
      <b class="mt-cq">${comp.qty}</b>
      <button class="btn btn-small btn-dark" data-q="1" ${comp.qty >= v.total ? 'disabled' : ''} aria-label="plus">+</button>
      <span class="mt-x">×</span>
      <span class="mt-faces">${faces}</span>
    </div>
    <p class="tiny ${err ? 'mt-err' : 'mt-okmsg'}">${err || `ENCHÈRE VALIDE : ${comp.qty} × ${faceName(comp.face)}${comp.face === 1 ? ' (PACOS)' : ''}`}</p>
    ${ch ? `<p class="tiny muted">ATTENDU ≈ ${fmt(ch.expected)} · CHANCE : <b class="${ch.pct >= 50 ? 'ok' : 'ko'}">${ch.pct} %</b></p>` : ''}
    <div class="actions-row">
      <button class="btn btn-green" data-bid ${err ? 'disabled' : ''}>ENCHÉRIR ${comp.qty} × ${faceName(comp.face)}</button>
      ${v.bid ? '<button class="btn btn-red mt-dudo" data-dudo>DUDO ! (MENTEUR)</button>' : ''}
    </div>
  </div>`;
}

function render(root, c) {
  const v = c.view;
  const meP = v.players.find((p) => p.id === c.me);
  const i = v.players.findIndex((p) => p.id === c.me);
  const others = i < 0 ? v.players : [...v.players.slice(i + 1), ...v.players.slice(0, i)];
  const myTurn = v.phase === 'bid' && v.turn === c.me;
  const tk = `${v.round}:${v.history.length}:${v.turn}`;
  if (myTurn && tk !== turnKey) c.sfx.turn();
  turnKey = tk;
  if (!myTurn) comp = null;
  const rolling = Date.now() < rollingUntil;

  let controls = '';
  if (v.phase === 'bid') {
    const parts = [];
    if (myTurn) parts.push(composer(v));
    if (v.canPile) parts.push(`<div class="actions-row"><button class="btn btn-yellow" data-pile title="Tu paries que l’enchère est exacte">PILE ! (C’EST EXACT)</button></div>
      <p class="tiny muted center">PILE : TU PEUX LE CRIER MÊME HORS DE TON TOUR. JUSTE = +1 DÉ, FAUX = -1 DÉ.</p>`);
    if (meP && meP.alive && v.turn !== c.me && !c.online(v.turn)) {
      parts.push(`<div class="actions-row"><button class="btn btn-dark" data-auto>FAIRE JOUER ${esc(c.name(v.turn))} (ABSENT)</button></div>`);
    }
    controls = parts.join('');
  } else if (v.phase === 'reveal' && meP) {
    controls = '<button class="btn btn-big btn-green" data-next>MANCHE SUIVANTE</button>';
  }

  const history = v.phase === 'bid' && v.history.length
    ? `<div class="mt-history"><span class="muted tiny">ENCHÈRES :</span>${v.history.map((h) => `<span class="mt-h"><img class="avatar" src="${c.avatar(h.pid)}" alt="" title="${esc(c.name(h.pid))}">${h.qty}×<span class="mt-mini">${die(h.face)}</span></span>`).join('<span class="mt-arrow">›</span>')}</div>`
    : '';

  // mes dés : la main pendant les enchères, la révélation ensuite
  let mine = '';
  if (meP) {
    const hl = v.reveal ? v.reveal.bid.face : myTurn && comp ? comp.face : v.bid ? v.bid.face : null;
    const dice = v.hand || (meP.dice || null);
    mine = `<div class="my-zone">
      <div class="seat mine mt-seat ${v.turn === c.me ? 'turn' : ''} ${meP.alive ? '' : 'dead'}">
        <div class="seat-head">${c.chip(c.me)}</div>
        <div class="seat-stats"><span>DÉS <b>${meP.count}</b>/${v.start}</span>${v.reveal && v.reveal.loser === c.me ? '<span class="tag mt-tag lose">-1 DÉ</span>' : ''}${v.reveal && v.reveal.gainer === c.me ? '<span class="tag mt-tag win">PILE !</span>' : ''}</div>
      </div>
      ${dice && dice.length
        ? `<div class="mt-mycup"><div class="mt-cup open" aria-hidden="true"></div>${diceRow(v, dice, hl, { small: false, rolling })}
           <p class="muted tiny center">${v.hand ? 'TES DÉS (TOI SEUL LES VOIS)' : 'TES DÉS RÉVÉLÉS'}${hl != null ? ` · EN VERT : CE QUI COMPTE POUR LES ${faceName(hl)}${wild(v, hl) ? ' (PACOS COMPRIS)' : ''}` : ''}</p></div>`
        : `<p class="muted center">${meP.alive ? '' : 'PLUS DE DÉS : TU ES ÉLIMINÉ.'}</p>`}
    </div>`;
  } else {
    mine = '<p class="muted tiny center">TU REGARDES CETTE PARTIE : LES DÉS SE DÉVOILENT À CHAQUE DUDO.</p>';
  }

  root.innerHTML = `
    <div class="g-head">
      <span class="round-label">MANCHE ${v.round}${v.palifico ? ' · <span class="mt-palhead">PALIFICO</span>' : ''}</span>
      <span class="muted tiny">${v.total} DÉS EN JEU · ${v.palifico ? 'PACOS PAS JOKERS' : 'PACOS = JOKERS'}</span>
      <button class="btn btn-small ${proba ? 'btn-blue' : 'btn-dark'}" data-proba title="Aide au calcul des chances">PROBA:${proba ? 'ON' : 'OFF'}</button>
    </div>
    <div class="seats">${others.map((p) => seat(p, v, c)).join('')}</div>
    <div class="felt mt-felt">${center(v, c)}</div>
    <div class="status ${myTurn ? 'my-turn' : ''}">${status(v, c)}</div>
    ${controls}
    ${history}
    ${mine}
  `;

  $('[data-proba]', root).addEventListener('click', () => {
    proba = !proba;
    store.set('menteurs.proba', proba ? '1' : '0');
    c.sfx.click();
    render(root, c);
  });
  for (const b of $$('[data-q]', root)) {
    b.addEventListener('click', () => {
      comp.qty = Math.max(1, Math.min(v.total, comp.qty + Number(b.dataset.q)));
      c.sfx.click();
      render(root, c);
    });
  }
  for (const b of $$('.mt-faces button.d6', root)) {
    b.addEventListener('click', () => {
      const f = Number(b.dataset.i);
      comp.face = f;
      // si la quantité ne passe plus pour cette valeur, on prend la plus petite légale
      if (bidError(v.bid, comp.qty, f, v.palifico, v.total)) comp.qty = minQty(v, f) ?? comp.qty;
      c.sfx.click();
      render(root, c);
    });
  }
  $('[data-bid]', root)?.addEventListener('click', () => c.act({ type: 'bid', qty: comp.qty, face: comp.face }));
  $('[data-dudo]', root)?.addEventListener('click', () => c.act({ type: 'dudo' }));
  $('[data-pile]', root)?.addEventListener('click', () => c.act({ type: 'pile' }));
  $('[data-auto]', root)?.addEventListener('click', () => c.act({ type: 'auto' }));
  $('[data-next]', root)?.addEventListener('click', () => c.act({ type: 'next' }));
}

function onEvents(list, by, c) {
  for (const e of list) {
    if (e.type === 'bid') {
      c.sfx.card();
      if (e.pid !== c.me) c.toast(`${c.name(e.pid)} : ${e.qty} × ${faceName(e.face)}${e.auto ? ' (ABSENT)' : ''}`);
      setTimeout(() => c.burstOn($('.mt-felt .mt-bid'), { count: 10, speed: 1.4, colors: ['#ffcd75', '#f4f4f4'] }), 40);
    }
    if (e.type === 'dudo') {
      c.sfx.alert();
      c.toast(`${c.name(e.pid)} : DUDO ! MENTEUR !${e.auto ? ' (ABSENT)' : ''}`, 2600);
      c.shake(2, 250);
    }
    if (e.type === 'pile') {
      c.sfx.alert();
      c.toast(`${c.name(e.pid)} : PILE ! C’EST EXACT ?`, 2600);
    }
    if (e.type === 'reveal') {
      c.sfx.dice();
      setTimeout(() => {
        const box = $('.mt-verdict');
        if (e.gainer) {
          c.toast(`IL Y EN A ${e.count} : ${c.name(e.gainer)} TOMBE PILE !`, 3000);
          if (e.gainer === c.me) { c.sfx.good(); c.confettiRain(900); } else c.sfx.trick();
          c.burstOn(box, { count: 40, speed: 2.4 });
        } else {
          c.toast(`IL Y EN A ${e.count} : ${c.name(e.loser)} PERD UN DÉ`, 3000);
          if (e.loser === c.me) { c.sfx.bad(); c.shake(3, 350); } else c.sfx.trick();
          c.burstOn(box, { count: 24, speed: 1.8, colors: ['#b13e53', '#ef7d57', '#ffcd75'] });
        }
        if (e.eliminated) c.toast(`${c.name(e.eliminated)} EST ÉLIMINÉ !`, 3000);
        if (e.palificoNext) c.toast(`${c.name(e.palificoNext)} : PALIFICO !`, 3000);
      }, 350);
    }
    if (e.type === 'round') {
      rollingUntil = Date.now() + 450;
      c.sfx.dice();
      if (e.palifico) c.toast('MANCHE PALIFICO : PAS DE JOKER, LA VALEUR NE CHANGE PLUS', 3200);
    }
  }
}

function reset() { comp = null; compKey = null; turnKey = null; rollingUntil = 0; }

const tile = () => `<span class="mt-tile"><span class="mt-cup"></span>${die(1)}</span>`;

export default { render, onEvents, reset, tile };
