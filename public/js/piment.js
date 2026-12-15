/* PIXEL TABLE — interface de PIMENT (jeu de plis à pénalités sur un marché de nuit).
   Thème : les étals d'un marché nocturne, papier kraft et cagettes, guirlandes d'ampoules.
   Les cartes sont dessinées par le code : 4 couleurs classiques sur papier crème, et 20 piments rouges.
   Le 7 tiré au dé devient le PIMENT DU DIABLE (40 points) : il brûle partout où il apparaît. */
import { $, $$ } from './core.js';
import { defineTheme } from './theme.js';
import * as P from './pix.js';

const SUIT_NAMES = { S: 'PIQUE', H: 'CŒUR', D: 'CARREAU', C: 'TRÈFLE', P: 'PIMENT' };
const INK = '#1e0e0c';
const suitOf = (c) => c[0];
const rankOf = (c) => Number(c.slice(1));
const cardName = (c) => (suitOf(c) === 'P' ? `PIMENT ${rankOf(c)}` : `${rankOf(c)} DE ${SUIT_NAMES[suitOf(c)]}`);
const cls = (list) => list.filter(Boolean).join(' ');
// sur téléphone, une grosse main passe en cartes compactes pour tenir sur deux rangées
const NARROW = matchMedia('(max-width: 560px)');

const TONE = {
  S: { main: '#2e2846', light: '#6a6290', dark: '#14101e', paper: '#f7ecd2' },
  H: { main: '#d23a56', light: '#ff8a9c', dark: '#7e1a34', paper: '#fbeede' },
  D: { main: '#2f6fd6', light: '#8fc0ff', dark: '#1a3c86', paper: '#eef0f6' },
  C: { main: '#1f8a5a', light: '#7ddba6', dark: '#0f5034', paper: '#eef4e2' },
  P: { main: '#e8361c', light: '#ff9a5a', dark: '#8a1408', paper: '#5c0d0e' },
};
const ICON_ROWS = {
  S: ['...a...', '..aca..', '.acaaa.', 'aaaaaaa', 'aaaaaab', '..bab..', '.bbbbb.'],
  H: ['.aa.aa.', 'acaaaaa', 'aaaaaaa', 'aaaaaab', '.aaaab.', '..aab..', '...b...'],
  D: ['...a...', '..aca..', '.acaaa.', 'aaaaaab', '.aaaab.', '..aab..', '...b...'],
  C: ['..aaa..', '..aca..', 'aaaaaaa', 'acaaaab', 'aaabaab', '...b...', '.bbbbb.'],
  P: ['.....gg', '....gg.', '...aaa.', '..acab.', '.acab..', 'aaab...', 'ab.....'],
};
const icon = (s) => {
  const T = TONE[s];
  return P.spr(ICON_ROWS[s], { a: T.main, b: T.dark, c: T.light, g: '#4ab04a' });
};

const CHILI = [
  '..........gg',
  '.........gg.',
  '........gGg.',
  '.......rrrr.',
  '......rRrrd.',
  '......rRrrd.',
  '.....rRrrrd.',
  '.....rRrrd..',
  '....rRrrrd..',
  '....rRrrd...',
  '...rRrrrd...',
  '..rRrrrd....',
  '..rRrrd.....',
  '.rRrrd......',
  'rRrdd.......',
  'rrd.........',
];
const chili = (hot = false) => P.spr(CHILI, {
  g: '#3a9a3a', G: '#8ae070', r: hot ? '#ff5a1a' : '#e8361c', R: hot ? '#ffe08a' : '#ff9a5a', d: '#8a1408',
});

// petite flamme de l'échelle de piquant (1 flamme par tranche de 5)
const FLAME = P.spr(['.a.', 'aba', 'abb', '.b.'], { a: '#ffcd4a', b: '#ff7a1a' });

function pimentFace(n) {
  const [c, g] = P.mk(31, 45);
  const r = P.rng(900 + n * 17);
  P.vgrad(g, 0, 0, 31, 45, [[0, '#741812'], [1, '#3a0808']]);
  for (let i = 0; i < 50; i++) P.px(g, r.int(2, 28), r.int(2, 42), r.chance(0.5) ? '#82200f' : '#4a0c08');
  P.disc(g, 15, 21, 10, '#7e2412');
  P.disc(g, 15, 21, 7, '#9a3416');
  P.box(g, 1, 1, 29, 43, '#ff9a5a');
  P.box(g, 2, 2, 27, 41, '#2a0606');
  g.drawImage(P.outline(chili(n > 15), INK), 9, 12);
  for (let k = 0; k < Math.ceil(n / 5); k++) g.drawImage(FLAME, 4 + k * 4, 38);
  g.drawImage(icon('P'), 21, 36);
  return c;
}

function face(id) {
  const s = suitOf(id);
  if (s === 'P') return pimentFace(rankOf(id));
  const T = TONE[s];
  const [c, g] = P.mk(31, 45);
  const r = P.rng(700 + rankOf(id) * 13 + s.charCodeAt(0));
  P.rect(g, 0, 0, 31, 45, T.paper);
  for (let i = 0; i < 60; i++) P.px(g, r.int(1, 29), r.int(1, 43), P.shade(T.paper, -0.05));
  P.box(g, 1, 1, 29, 43, T.main);
  P.box(g, 3, 3, 25, 39, P.shade(T.paper, -0.1));
  g.drawImage(P.outline(P.scaled(icon(s), 2), T.paper), 8, 16);
  g.drawImage(icon(s), 21, 5);
  g.drawImage(icon(s), 21, 34);
  return c;
}

function smallFace(id) {
  const s = suitOf(id);
  const T = TONE[s];
  const [c, g] = P.mk(16, 23);
  if (s === 'P') {
    P.vgrad(g, 0, 0, 16, 23, [[0, '#741812'], [1, '#3a0808']]);
    P.box(g, 1, 1, 14, 21, '#ff9a5a');
  } else {
    P.rect(g, 0, 0, 16, 23, T.paper);
    P.box(g, 1, 1, 14, 21, T.main);
  }
  g.drawImage(icon(s), 7, 13);
  return c;
}

// dos : toile rouge brique à losanges, médaillon au piment
function backFace(w, h) {
  const [c, g] = P.mk(w, h);
  P.rect(g, 0, 0, w, h, '#6a1c10');
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if ((x + y) % 6 === 0 || (x - y + 600) % 6 === 0) P.px(g, x, y, '#521208');
  P.box(g, 0, 0, w, h, '#ffcd4a');
  P.box(g, 1, 1, w - 2, h - 2, '#8a2a14');
  const cx = w >> 1;
  const cy = h >> 1;
  if (w >= 24) {
    P.disc(g, cx, cy, 9, '#3a0808');
    P.ring(g, cx, cy, 9, '#ffcd4a');
    g.drawImage(P.outline(chili(), INK), cx - 7, cy - 9);
  } else {
    P.disc(g, cx, cy, 4, '#3a0808');
    g.drawImage(icon('P'), cx - 3, cy - 3);
  }
  return c;
}

defineTheme('piment', (t) => {
  const { tex } = t.P;
  const css = [];
  for (const s of 'SHDC') {
    for (let n = 1; n <= 10; n++) {
      css.push(`.pm-card[data-card="${s}${n}"]{background-image:${t.img(face(s + n), 2)}}`);
      css.push(`.pm-card.small[data-card="${s}${n}"]{background-image:${t.img(smallFace(s + n), 2)}}`);
    }
  }
  for (let n = 1; n <= 20; n++) {
    css.push(`.pm-card[data-card="P${n}"]{background-image:${t.img(face('P' + n), 2)}}`);
    css.push(`.pm-card.small[data-card="P${n}"]{background-image:${t.img(smallFace('P' + n), 2)}}`);
  }
  const vars = {
    '--pm-chili': t.img(P.outline(chili(true), INK), 3),
    '--pm-back': t.img(backFace(16, 23), 2),
  };
  for (const s of 'SHDCP') vars[`--pm-ico-${s}`] = t.img(P.outline(icon(s), INK), 3);

  // carton kraft des étals, cagettes de bois, toile de jute de la table
  const kraft = tex.blotch(48, 48, { colors: ['#3a2418', '#33201a', '#42291c'], seed: 9, scale: 0.1, amount: 0.8 });
  const kg = kraft.getContext('2d');
  const rr = P.rng(4);
  for (let i = 0; i < 14; i++) P.rect(kg, rr.int(0, 40), rr.int(0, 47), rr.int(3, 8), 1, rr.chance(0.5) ? '#4a3020' : '#2c1a12');
  const crate = tex.planks(32, 32, { colors: ['#5a3420', '#4a2a1a', '#6a3e26'], plank: 8, seed: 4 });
  const jute = tex.weave(16, 16, { colors: ['#4a3220', '#3e2a1a', '#56391f'], size: 4 });
  const bulb = (g, x, y) => {
    P.rect(g, x + 1, y, 2, 1, '#2a1408');
    P.disc(g, x + 2, y + 3, 2, '#ffcd4a');
    P.px(g, x + 1, y + 2, '#fff6c8');
  };
  return {
    // cagette de bois clair, clous de laiton
    frame: t.frame([INK, ['#f0c890', '#8a5a2a'], ['#c8904a', '#6a3a1a'], ['#8a5a2a', '#4a2410'], INK], { round: 2, stud: '#ffe08a' }),
    frame2: t.frame([INK, ['#a8703a', '#5a3018'], INK], { round: 1 }),
    // bloc actif : guirlande allumée
    frame3: t.frame([INK, ['#fff3c0', '#ff7a3a'], ['#ffcd4a', '#c8321a']], { round: 1 }),
    // table du marché : bord de bois sombre, ampoules aux coins
    'felt-frame': t.frame([INK, ['#a8703a', '#4a2410'], ['#6a3a1a', '#2a1408'], INK, '#ffcd4a', '#3a2010'], {
      corner: (g, S, B) => {
        for (const [x, y] of [[0, 0], [S - B, 0], [0, S - B], [S - B, S - B]]) bulb(g, x + 1, y + 1);
      },
    }),
    tex: kraft,
    tex2: crate,
    felt: jute,
    'card-back': t.img(backFace(31, 45), 2),
    vars,
    css: css.join('\n'),
  };
});

// ---------------------------------------------------------------------------
// Pièces
// ---------------------------------------------------------------------------
function pmCard(id, { tag = 'div', playable = false, dim = false, enter = false, small = false, win = false, devil = false, recv = false, sel = false, first = false, delay = 0 } = {}) {
  const s = suitOf(id);
  return `<${tag} class="${cls(['card', 'pm-card', 'pm-card-' + s, playable && 'playable', dim && 'dim', enter && 'enter', small && 'small', win && 'win', devil && 'pm-devil', recv && 'pm-recv', sel && 'pm-sel', first && 'pm-card-first'])}"
    data-card="${id}" ${tag === 'button' ? 'type="button"' : ''} ${delay ? `style="animation-delay:${delay}ms"` : ''} title="${cardName(id)}${devil ? ' · PIMENT DU DIABLE : 40 POINTS' : ''}">
    <span class="pm-card-num">${rankOf(id)}</span>
    ${devil ? '<span class="pm-card-tag">×40</span>' : recv && !small ? '<span class="pm-card-tag pm-card-tag-recv">REÇUE</span>' : ''}
  </${tag}>`;
}

const pmBack = () => '<div class="card back small pm-back"></div>';
const ico = (s) => `<i class="pm-ico" style="--ico:var(--pm-ico-${s})" aria-hidden="true"></i>`;

function die(suit, { rolling = false } = {}) {
  return `<div class="pm-die ${rolling ? 'rolling' : ''} ${suit ? '' : 'blank'}" role="img" aria-label="${suit ? 'Dé : ' + SUIT_NAMES[suit] : 'Dé pas encore lancé'}">
    ${suit ? ico(suit) : '<span>?</span>'}
  </div>`;
}

function devilBadge(v) {
  if (!v.devil) return '';
  return `<div class="pm-devil-badge" title="Le 7 désigné par le dé vaut 40 points pour cette manche">
    ${pmCard(v.devil, { small: true, devil: true })}
    <span><small>PIMENT DU DIABLE</small>7 DE ${SUIT_NAMES[v.suit]} · 40 PTS</span>
  </div>`;
}

function canAuto(p, v, c) {
  if (!c.seated || p.id === c.me || c.online(p.id)) return '';
  if (v.phase === 'pass' && !p.passed) return 'HORS LIGNE : DONNER POUR LUI';
  if (v.phase === 'roll' && v.dealer === p.id) return 'HORS LIGNE : LANCER POUR LUI';
  if (v.phase === 'play' && v.turn === p.id) return 'HORS LIGNE : JOUER POUR LUI';
  return '';
}

function seat(p, v, c, { mine = false } = {}) {
  const auto = canAuto(p, v, c);
  const backs = Array.from({ length: Math.min(p.count, 7) }, pmBack).join('');
  const passTag = v.phase === 'pass' ? `<span class="tag pm-pass-tag ${p.passed ? 'done' : ''}">${p.passed ? '✓ A DONNÉ' : 'CHOISIT...'}</span>` : '';
  return `<div class="seat pm-seat ${v.turn === p.id ? 'turn' : ''} ${mine ? 'mine' : ''} ${p.devil ? 'pm-has-devil' : ''}" data-pid="${p.id}">
    <div class="seat-head">${c.chip(p.id)}${v.dealer === p.id ? '<span class="tag tag-dealer">DONNEUR</span>' : ''}</div>
    <div class="seat-stats"><span>CARTES <b>${p.count}</b></span><span>MANCHE <b class="pm-pts">${p.points}</b></span><span>TOTAL <b>${p.score}</b></span>
      ${p.devil ? '<i class="pm-chili" title="A ramassé le Piment du diable"></i>' : ''}</div>
    ${passTag}
    ${!mine && backs ? `<div class="seat-cards fan">${backs}${p.count > 7 ? `<span class="more">+${p.count - 7}</span>` : ''}</div>` : ''}
    ${auto ? `<button class="btn btn-small btn-red" data-auto="${p.id}">${auto}</button>` : ''}
  </div>`;
}

function status(v, c, left) {
  const mine = v.turn === c.me;
  const meP = v.players.find((p) => p.id === c.me);
  if (v.phase === 'pass') {
    if (!meP) return `ÉCART : CHACUN DONNE ${v.passCount} CARTES À SON VOISIN DE GAUCHE`;
    if (!meP.passed) return `CHOISIS ${v.passCount} CARTES À DONNER À ${c.name(left)}`;
    const waiting = v.players.filter((p) => !p.passed).map((p) => c.name(p.id));
    return `EN ATTENTE DE ${waiting.join(', ')}`;
  }
  if (v.phase === 'roll') return mine ? 'À TOI DE LANCER LE DÉ !' : `${c.name(v.dealer)} VA LANCER LE DÉ...`;
  if (v.phase === 'play') {
    const lead = v.trickDone ? `${c.name(v.trickWinner)} RAMASSE LE PLI. ` : '';
    if (!mine) return lead + `${c.name(v.turn)} JOUE...`;
    if (!v.lead) return lead + 'À TOI D’ENTAMER : JOUE LA CARTE QUE TU VEUX';
    const has = (v.hand || []).some((x) => suitOf(x) === v.lead);
    return has ? `À TOI : FOURNIS DU ${SUIT_NAMES[v.lead]}` : `À TOI : PAS DE ${SUIT_NAMES[v.lead]}, DÉFAUSSE-TOI !`;
  }
  if (v.phase === 'score') return `FIN DE LA MANCHE ${v.manche}`;
  if (v.phase === 'over') return 'PARTIE TERMINÉE';
  return '';
}

function scoreBox(v, c) {
  if (!v.results) return '';
  const best = Math.min(...v.results.map((r) => r.score));
  const rows = v.results.map((r) => `<tr class="${r.score === best ? 'pm-best' : ''}">
    <td class="r-name">${c.chip(r.pid, { you: false })}</td>
    <td>${r.points}${r.devil ? ' <i class="pm-chili" title="Piment du diable"></i>' : ''}</td>
    <td>${r.score}</td></tr>`).join('');
  const goal = v.mode === 'manches' ? `MANCHE ${v.manche}/${v.rounds}` : `FIN À ${v.limit} POINTS`;
  return `<div class="pm-score">
    <div class="pm-score-title">${v.phase === 'over' ? 'SCORES FINAUX' : `FIN DE LA MANCHE ${v.manche}`}</div>
    <p class="tiny muted">${goal} · LE PLUS PETIT TOTAL GAGNE</p>
    <table class="results"><thead><tr><th></th><th>MANCHE</th><th>TOTAL</th></tr></thead><tbody>${rows}</tbody></table>
    ${v.phase === 'score' && c.seated ? '<button class="btn btn-big btn-green" data-next>MANCHE SUIVANTE</button>' : ''}
  </div>`;
}

// ---------------------------------------------------------------------------
// État local
// ---------------------------------------------------------------------------
let selected = new Set();
let selKey = null;
let lastTurnKey = null;
let seenPlays = new Set();
let dealtManche = null;
let rollingUntil = 0;
let lastRender = null;
NARROW.addEventListener('change', () => { if (lastRender) render(...lastRender); });

function render(root, c) {
  lastRender = [root, c];
  const v = c.view;
  const meP = v.players.find((p) => p.id === c.me);
  const i = v.players.findIndex((p) => p.id === c.me);
  const others = i < 0 ? v.players : [...v.players.slice(i + 1), ...v.players.slice(0, i)];
  const left = i < 0 ? null : v.players[(i + 1) % v.players.length].id;
  const myTurn = v.turn === c.me && v.phase === 'play';
  const playable = new Set(v.playable || []);
  const received = new Set(v.received || []);
  const choosing = v.phase === 'pass' && meP && !meP.passed;

  const key = `${v.manche}:${v.phase}`;
  if (key !== selKey) { selected = new Set(); selKey = key; }
  for (const id of selected) if (!(v.hand || []).includes(id)) selected.delete(id);

  let center;
  if (v.phase === 'pass') {
    center = `<p class="pm-felt-msg">ÉCART : ${v.passCount} CARTES À DONNER À SON VOISIN DE GAUCHE</p>${die(null)}`;
  } else if (v.phase === 'roll') {
    center = `<div class="pm-roll">${die(null, { rolling: Date.now() < rollingUntil })}
      ${v.dealer === c.me ? '<button class="btn btn-big btn-red" data-roll>LANCER LE DÉ</button>' : `<p class="pm-felt-msg">${c.name(v.dealer)} VA LANCER LE DÉ</p>`}</div>`;
  } else if (v.trick.length) {
    center = `<div class="trick">${v.trick.map((t) => {
      const k = `${v.manche}:${v.trickDone ? v.tricks - 1 : v.tricks}:${t.pid}:${t.card}`;
      const fresh = !seenPlays.has(k);
      seenPlays.add(k);
      return `<div class="trick-slot" data-pid="${t.pid}">
        ${pmCard(t.card, { enter: fresh, win: v.trickDone && t.pid === v.trickWinner, devil: t.card === v.devil })}
        <span class="slot-name">${c.name(t.pid)}</span>
      </div>`;
    }).join('')}</div>`;
  } else {
    center = `<p class="pm-felt-msg">${v.phase === 'play' ? `${c.name(v.turn)} ENTAME LE PREMIER PLI` : 'FIN DE LA MANCHE'}</p>`;
  }
  const dieCorner = v.suit && v.phase === 'play' ? `<div class="pm-die-corner">${die(v.suit, { rolling: Date.now() < rollingUntil })}</div>` : '';

  let hand = '';
  let bar = '';
  if (meP && v.hand) {
    const fresh = dealtManche !== null && dealtManche !== v.manche;
    const compact = NARROW.matches && v.hand.length > 10;
    hand = `<div class="hand pm-hand ${compact ? 'pm-compact' : ''}">${v.hand.map((h, k) => {
      const first = k > 0 && suitOf(v.hand[k - 1]) !== suitOf(h);
      const o = { tag: 'button', first, small: compact, enter: fresh, delay: fresh ? k * 40 : 0, devil: h === v.devil, recv: received.has(h) };
      if (choosing) return pmCard(h, { ...o, playable: true, sel: selected.has(h) });
      return pmCard(h, { ...o, playable: myTurn && playable.has(h), dim: myTurn && !playable.has(h) });
    }).join('')}</div>`;
    if (choosing) {
      const n = selected.size;
      bar = `<div class="actions-row pm-pass-bar">
        <span class="tiny">${n}/${v.passCount} → ${c.name(left)}</span>
        <button class="btn btn-green" data-give ${n === v.passCount ? '' : 'disabled'}>DONNER</button>
      </div>`;
    } else if (v.phase === 'pass' && v.given) {
      bar = `<div class="actions-row pm-given"><span class="tiny muted">DONNÉES À ${c.name(left)} :</span>${v.given.map((g) => pmCard(g, { small: true })).join('')}</div>`;
    }
  }
  if (v.hand) dealtManche = v.manche;

  const goal = v.mode === 'manches' ? `MANCHE ${v.manche}/${v.rounds}` : `MANCHE ${v.manche} · FIN À ${v.limit} PTS`;
  root.innerHTML = `
    <div class="g-head pm-head">
      <span class="round-label">${goal}</span>
      ${devilBadge(v)}
    </div>
    <div class="seats">${others.map((p) => seat(p, v, c)).join('')}</div>
    <div class="felt pm-felt">${dieCorner}${center}</div>
    <div class="status ${(v.turn === c.me && (v.phase === 'play' || v.phase === 'roll')) || choosing ? 'my-turn' : ''}">${status(v, c, left)}</div>
    ${v.phase === 'score' || v.phase === 'over' ? scoreBox(v, c) : ''}
    ${meP ? `<div class="my-zone">${seat(meP, v, c, { mine: true })}${bar}${hand}
      <p class="tiny muted center pm-legend">PIMENT = SA VALEUR · PIMENT DU DIABLE = 40 · LE RESTE = 0</p></div>`
    : '<p class="muted tiny center">TU REGARDES CETTE PARTIE.</p>'}
  `;

  for (const b of $$('.pm-hand button.card.playable', root)) {
    b.addEventListener('click', () => {
      const id = b.dataset.card;
      if (choosing) {
        if (selected.has(id)) selected.delete(id);
        else if (selected.size < v.passCount) selected.add(id);
        else { c.sfx.error(); return; }
        c.sfx.flip();
        render(root, c);
      } else {
        c.act({ type: 'play', card: id });
      }
    });
  }
  $('[data-give]', root)?.addEventListener('click', () => c.act({ type: 'pass', cards: [...selected] }));
  $('[data-roll]', root)?.addEventListener('click', () => c.act({ type: 'roll' }));
  $('[data-next]', root)?.addEventListener('click', () => c.act({ type: 'next' }));
  for (const b of $$('[data-auto]', root)) b.addEventListener('click', () => c.act({ type: 'auto', target: b.dataset.auto }));

  const turnKey = `${v.manche}:${v.phase}:${v.turn}:${v.trick.length}:${v.tricks}:${choosing}`;
  if (turnKey !== lastTurnKey && ((v.turn === c.me && (v.phase === 'play' || v.phase === 'roll')) || choosing)) c.sfx.turn();
  lastTurnKey = turnKey;
}

// ---------------------------------------------------------------------------
// Effets
// ---------------------------------------------------------------------------
const FIRE = ['#ffe08a', '#ff9a3a', '#e8361c', '#8a1408'];

function onEvents(list, by, c) {
  const later = (fn, ms = 80) => setTimeout(fn, ms);
  for (const e of list) {
    switch (e.type) {
      case 'auto':
        c.toast(`${c.name(e.by)} JOUE POUR ${c.name(e.pid)} (HORS LIGNE)`);
        break;
      case 'pass':
        c.sfx.flip();
        break;
      case 'exchange': {
        c.sfx.whoosh();
        const v = c.view;
        const i = v.players.findIndex((p) => p.id === c.me);
        if (i >= 0) c.toast(`ÉCHANGE : TU REÇOIS ${v.passCount} CARTES DE ${c.name(v.players[(i + v.players.length - 1) % v.players.length].id)}`);
        later(() => { for (const el of $$('.pm-hand .pm-recv')) c.fx.ringOn(el, { color: '#ffe08a', r: 22 }); }, 160);
        break;
      }
      case 'roll':
        c.sfx.dice();
        rollingUntil = Date.now() + 700;
        c.scene.pulse('roll');
        later(() => {
          c.sfx.alert();
          c.toast(`PIMENT DU DIABLE : LE 7 DE ${SUIT_NAMES[e.suit]} !`, 3200);
          c.fx.burstOn($('.pm-die-corner .pm-die'), { count: 18, speed: 1.6, colors: FIRE, shape: 'spark' });
        }, 720);
        break;
      case 'play':
        c.sfx.card();
        if (e.card === c.view.devil) {
          later(() => c.fx.burstOn($(`.pm-felt .card[data-card="${e.card}"]`), { count: 16, speed: 1.4, colors: FIRE, gravity: -0.04 }), 60);
        }
        break;
      case 'trick':
        later(() => {
          c.sfx.trick();
          const seatEl = $(`.seat[data-pid="${e.pid}"]`);
          if (e.points) c.fx.floatText(seatEl, `+${e.points}`, { color: '#ff9a3a', size: 14 });
          if (e.devil) {
            c.sfx.boom();
            c.fx.flash('#e8361c', 380);
            c.shake(3, 380);
            c.scene.pulse('devil');
            c.toast(`${c.name(e.pid)} RAMASSE LE PIMENT DU DIABLE : +40 !`, 3200);
            c.fx.burstOn(seatEl, { count: 26, speed: 2, colors: FIRE, gravity: -0.05 });
          }
        }, 140);
        break;
      case 'mancheEnd':
        later(() => c.sfx.good(), 300);
        break;
      case 'manche':
        c.sfx.whoosh();
        c.toast(`MANCHE ${e.manche} : ${c.name(e.dealer)} DONNE`);
        break;
      case 'over':
        c.fx.rain('embers', 2400, { density: 2 });
        break;
      default:
    }
  }
}

function reset() {
  selected = new Set();
  selKey = null;
  lastTurnKey = null;
  seenPlays = new Set();
  dealtManche = null;
  rollingUntil = 0;
  lastRender = null;
}

const tile = () => pmCard('P20', { small: true }) + pmCard('D7', { small: true, devil: true }) + pmCard('S10', { small: true });

export default { render, onEvents, reset, tile };
