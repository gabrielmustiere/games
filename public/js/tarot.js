/* PIXEL TABLE — interface du tarot africain. Thème : savane au crépuscule, bois sculpté, natte tressée,
   cartes illustrées d'un masque (un par atout, dessiné par le code). */
import { $, $$, HEART_URL, HEART_OFF_URL } from './core.js';
import { cardBack } from './cards.js';
import { defineTheme } from './theme.js';
import * as P from './pix.js';

// ---------------------------------------------------------------------------
// Thème : cadres, textures, cartes
// ---------------------------------------------------------------------------
// familles de cartes : 1-6 terre, 7-12 eau, 13-18 feu, 19-21 or, Excuse
const tierOf = (n) => (n === 0 ? 'ex' : n >= 19 ? 'hi' : n >= 13 ? 'c' : n >= 7 ? 'b' : 'a');
const TIERS = {
  a: { paper: '#f4e4c1', grain: '#e6d2a6', band: '#c98a2b', zig: '#3a2230', base: '#8a5a3a', dark: '#5a3520', m1: '#ffcd75', m2: '#f4f4f4' },
  b: { paper: '#f4e4c1', grain: '#e6d2a6', band: '#257179', zig: '#f4e4c1', base: '#257179', dark: '#174a50', m1: '#ffcd75', m2: '#ef7d57' },
  c: { paper: '#f4e4c1', grain: '#e6d2a6', band: '#b13e53', zig: '#ffcd75', base: '#b13e53', dark: '#7a2540', m1: '#ffcd75', m2: '#f4f4f4' },
  hi: { paper: '#ffd98a', grain: '#f5c56a', band: '#3a2230', zig: '#ef7d57', base: '#3a2230', dark: '#1c0d22', m1: '#ffcd75', m2: '#ef7d57' },
  ex: { paper: '#bfeff2', grain: '#a2dfe6', band: '#29366f', zig: '#73eff7', base: '#3b5dc9', dark: '#29366f', m1: '#f4f4f4', m2: '#ffcd75' },
};
const INK = '#1c0d22';

// masque symétrique, différent pour chaque carte
function mask(n, T) {
  const r = P.rng(1000 + n * 97);
  const widths = [3, 5, 7, 9, 9, 9, 9, 7, 7, 5, 3];
  const [c, g] = P.mk(13, 16);
  const cx = 6;
  const top = 5;
  const inside = (x, y) => y >= 0 && y < 11 && Math.abs(x) <= (widths[y] - 1) / 2;
  for (let y = 0; y < 11; y++) for (let x = -4; x <= 4; x++) if (inside(x, y)) P.px(g, cx + x, top + y, T.base);
  for (let y = 0; y < 11; y++) P.px(g, cx + (widths[y] - 1) / 2, top + y, T.dark);
  // peintures : taches symétriques
  for (let y = 0; y < 11; y++) {
    for (let x = 0; x <= 4; x++) {
      if (!inside(x, y)) continue;
      const v = r();
      const col = v < 0.2 ? T.m1 : v < 0.34 ? T.m2 : null;
      if (col) { P.px(g, cx + x, top + y, col); P.px(g, cx - x, top + y, col); }
    }
  }
  P.rect(g, cx - 2, top + 1, 5, 1, T.m2);
  // yeux, nez, bouche
  P.rect(g, cx - 3, top + 4, 2, 1, INK);
  P.rect(g, cx + 2, top + 4, 2, 1, INK);
  P.rect(g, cx - 3, top + 3, 2, 1, T.base);
  P.rect(g, cx + 2, top + 3, 2, 1, T.base);
  P.rect(g, cx, top + 5, 1, 2, T.dark);
  P.rect(g, cx - 1, top + 8, 3, 1, INK);
  P.px(g, cx, top + 8, '#f4f4f4');
  // cornes dès 13, plumes dès 19
  if (n >= 13 || n === 0) {
    P.px(g, cx - 4, top - 1, T.m1); P.px(g, cx + 4, top - 1, T.m1);
    P.px(g, cx - 5, top - 2, T.m1); P.px(g, cx + 5, top - 2, T.m1);
  }
  if (n >= 19) {
    for (const dx of [-2, 0, 2]) P.rect(g, cx + dx, top - 3 - (dx === 0 ? 1 : 0), 1, 3 + (dx === 0 ? 1 : 0), dx === 0 ? T.m2 : T.m1);
  }
  if (n === 0) { P.px(g, cx, top - 2, '#ffcd75'); P.rect(g, cx - 1, top - 1, 3, 1, '#ffcd75'); }
  return P.outline(c, INK);
}

function frieze(g, y, w, T) {
  P.rect(g, 2, y, w - 4, 5, T.band);
  for (let x = 2; x < w - 2; x++) {
    const k = (x - 2) % 6;
    const h = k < 3 ? k + 1 : 6 - k;
    P.rect(g, x, y + 4 - h + 1, 1, h - 1, T.zig);
  }
  P.rect(g, 2, y, w - 4, 1, INK);
  P.rect(g, 2, y + 5, w - 4, 1, INK);
}

function face(n) {
  const T = TIERS[tierOf(n)];
  const [c, g] = P.mk(31, 45);
  const r = P.rng(50 + n);
  P.rect(g, 0, 0, 31, 45, T.paper);
  for (let i = 0; i < 70; i++) P.px(g, r.int(1, 29), r.int(1, 43), T.grain);
  frieze(g, 2, 31, T);
  frieze(g, 37, 31, T);
  if (n >= 19) {
    // rayons derrière le masque des trois plus forts atouts
    for (let a = 0; a < 12; a++) {
      const ang = (a / 12) * Math.PI * 2;
      P.line(g, 15, 28, 15 + Math.cos(ang) * 12, 28 + Math.sin(ang) * 8, a % 2 ? '#ef7d57' : '#fff3d4');
    }
  }
  if (n === 0) for (const [x, y] of [[5, 12], [25, 14], [6, 31], [24, 30]]) { P.px(g, x, y, '#f4f4f4'); P.px(g, x - 1, y, '#73eff7'); P.px(g, x + 1, y, '#73eff7'); P.px(g, x, y - 1, '#73eff7'); P.px(g, x, y + 1, '#73eff7'); }
  g.drawImage(mask(n, T), 8, 19);
  return c;
}

function smallFace(n) {
  const T = TIERS[tierOf(n)];
  const [c, g] = P.mk(16, 23);
  P.rect(g, 0, 0, 16, 23, T.paper);
  for (const y of [1, 19]) {
    P.rect(g, 1, y, 14, 3, T.band);
    for (let x = 1; x < 15; x += 2) P.px(g, x, y + 1, T.zig);
  }
  return c;
}

defineTheme('tarot', (t) => {
  const { tex } = t.P;
  const css = [];
  for (let n = 0; n <= 21; n++) {
    css.push(`.tc[data-card="${n}"]{background-image:${t.img(face(n), 2)}}`);
    css.push(`.tc.small[data-card="${n}"]{background-image:${t.img(smallFace(n), 2)}}`);
  }
  // natte tressée du tapis
  const mat = tex.weave(24, 24, { colors: ['#8a4f32', '#74412b', '#4a2618'], size: 4 });
  const mg = mat.getContext('2d');
  for (let i = 0; i < 24; i += 8) { t.P.px(mg, i + 1, i + 1, '#b97a3c'); t.P.px(mg, (i + 13) % 24, i + 5, '#b97a3c'); }
  return {
    // bois sculpté, clous de laiton
    frame: t.frame(['#1c0d22', ['#e0a860', '#8a5228'], ['#b97a3c', '#6b3d1e'], ['#6b3d1e', '#b97a3c'], '#1c0d22'], { round: 2, stud: '#ffcd75' }),
    frame2: t.frame(['#1c0d22', ['#b97a3c', '#6b3d1e'], '#1c0d22'], { round: 1 }),
    frame3: t.frame(['#1c0d22', ['#fff3d4', '#ef7d57'], ['#ffcd75', '#b13e53']], { round: 1 }),
    // bordure du tapis : bandes de bogolan
    'felt-frame': t.frame(['#1c0d22', '#e0a860', '#3a2230', '#e0a860', '#1c0d22'], {
      corner: (g, S, B) => {
        for (const [x, y] of [[0, 0], [S - B, 0], [0, S - B], [S - B, S - B]]) {
          t.P.rect(g, x, y, B, B, '#1c0d22');
          t.P.rect(g, x + 1, y + 1, B - 2, B - 2, '#ef7d57');
          t.P.px(g, x + 2, y + 2, '#ffcd75');
        }
      },
    }),
    tex: tex.planks(48, 48, { colors: ['#33202b', '#2a1a24', '#3d2733', '#22141c'], plank: 12, seed: 4 }),
    tex2: tex.speckle(32, 32, '#2a1820', ['#241319', '#33202b'], 0.12, 2),
    felt: mat,
    'card-back': t.img(tex.diamonds(8, { colors: ['#b13e53', '#3a2230', '#ffcd75'] }), 2),
    css: css.join('\n'),
  };
});

// ---------------------------------------------------------------------------
// Cartes
// ---------------------------------------------------------------------------
const cls = (list) => list.filter(Boolean).join(' ');

// Carte de tarot africain : 0 = Excuse, 1..21 = atouts
export function tarotCard(n, { playable = false, enter = false, value = null, tag = 'div', small = false, win = false, delay = 0 } = {}) {
  const exc = n === 0;
  return `<${tag} class="${cls(['card', 'tc', 't-' + tierOf(n), exc && 'excuse', playable && 'playable', enter && 'enter', small && 'small', win && 'win'])}"
    data-card="${n}" ${tag === 'button' ? 'type="button"' : ''} ${delay ? `style="animation-delay:${delay}ms"` : ''} title="${exc ? 'EXCUSE (0 OU 22)' : 'ATOUT ' + n}">
    <span class="t-num">${exc ? 'EX' : n}</span>
    ${exc && value != null ? `<span class="c-tag">= ${value}</span>` : ''}
  </${tag}>`;
}

// ---------------------------------------------------------------------------
// État local
// ---------------------------------------------------------------------------
let pendingExcuse = false; // l'Excuse a été cliquée : on attend 0 ou 22
let lastTurnKey = null;
let seenTrick = new Set();
let dealtRound = null; // manche dont la main a déjà été distribuée à l'écran
let livesSeen = new Map(); // pid -> vies au rendu précédent (pour animer les cœurs perdus)

function hearts(p, max) {
  const lives = Math.max(0, p.lives);
  if (max > 8) return `<img src="${HEART_URL}" alt=""> <b>${lives}</b>`;
  const before = livesSeen.get(p.id) ?? lives;
  let h = '';
  for (let i = 0; i < max; i++) {
    const lost = i >= lives && i < before;
    h += `<img class="${lost ? 'gone' : ''}" src="${i < lives || lost ? HEART_URL : HEART_OFF_URL}" alt="">`;
  }
  return h;
}

function seat(p, v, c, { mine = false } = {}) {
  const cards = mine ? '' : p.front != null
    ? `<div class="front" title="Sa carte, sur son front">${tarotCard(p.front, { small: true })}</div>`
    : Array.from({ length: p.handCount }, () => cardBack({ small: true })).join('');
  return `<div class="seat ${v.turn === p.id ? 'turn' : ''} ${p.alive ? '' : 'dead'} ${mine ? 'mine' : ''}" data-pid="${p.id}">
    <div class="seat-head">${c.chip(p.id)}${v.dealer === p.id && v.phase !== 'over' ? '<span class="tag tag-dealer" title="Donneur">D</span>' : ''}</div>
    <div class="lives" title="${Math.max(0, p.lives)} vie(s)">${hearts(p, v.lives)}</div>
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
  // la nuit tombe sur la savane au fil des manches
  c.scene.param('night', Math.min(1, (v.round - 1) / 9));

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
      // nouvelle manche : les cartes arrivent une à une
      const fresh = dealtRound !== null && dealtRound !== v.round;
      hand = `<div class="hand">${v.hand.map((n, k) => tarotCard(n, { tag: 'button', playable: canPlay, enter: fresh, delay: fresh ? k * 70 : 0 })).join('')}</div>`;
    }
  }
  dealtRound = v.round;

  root.innerHTML = `
    <div class="g-head">
      <span class="round-label">MANCHE ${v.round} · ${v.cards} CARTE${v.cards > 1 ? 'S' : ''}${v.blind ? ' · À L’AVEUGLE' : ''}</span>
      <span class="muted tiny">${bidSummary(v)}</span>
    </div>
    <div class="seats">${others.map((p) => seat(p, v, c)).join('')}</div>
    <div class="felt tarot-felt">
      <div class="trick">${trick || '<span class="felt-empty tiny">LE PLI EST VIDE</span>'}</div>
    </div>
    <div class="status ${myTurn ? 'my-turn' : ''}">${status(v, c)}</div>
    ${controls}
    ${meP ? `<div class="my-zone">${seat(meP, v, c, { mine: true })}${hand}</div>` : '<p class="muted tiny center">TU REGARDES CETTE PARTIE.</p>'}
  `;
  livesSeen = new Map(v.players.map((p) => [p.id, Math.max(0, p.lives)]));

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

const GOLD = ['#ffcd75', '#ef7d57', '#fff3d4'];

function onEvents(list, by, c) {
  for (const e of list) {
    if (e.type === 'bid') {
      c.sfx.click();
      if (e.pid !== c.me) c.toast(`${c.name(e.pid)} ANNONCE ${e.bid}`);
      setTimeout(() => c.fx.floatText($(`.seat[data-pid="${e.pid}"] .seat-stats`), String(e.bid), { color: '#ffcd75', size: 18 }), 60);
    }
    if (e.type === 'excuse') { c.sfx.chime(); c.toast(`L’EXCUSE DE ${c.name(e.pid)} VAUT ${e.as}`); }
    if (e.type === 'play') {
      c.sfx.card();
      if (e.card === 0) setTimeout(() => c.burstOn($('.trick .card.excuse'), { count: 20, speed: 2, colors: ['#73eff7', '#f4f4f4', '#3b5dc9'], shape: 'star' }), 80);
    }
    if (e.type === 'trick') {
      c.sfx.trick();
      c.scene.pulse('trick'); // des oiseaux s'envolent de la savane
      setTimeout(() => {
        const card = $('.trick .card.win');
        c.burstOn(card, { count: 26, speed: 2.2, colors: GOLD, shape: 'star' });
        c.fx.ringOn(card, { color: '#ffcd75', r: 20 });
      }, 60);
    }
    if (e.type === 'roundEnd') {
      const mine = e.results.find((r) => r.pid === c.me);
      if (mine) {
        if (mine.loss) {
          c.sfx.bad();
          c.shake(2, 280);
          c.scene.pulse('loss');
          c.fx.flash('#b13e53', 300);
          setTimeout(() => c.fx.floatText($('.my-zone .lives'), `-${mine.loss}`, { color: '#ff8a6b', size: 20 }), 80);
        } else {
          c.sfx.good();
          setTimeout(() => c.burstOn($('.my-zone .lives'), { count: 18, speed: 1.6, colors: ['#e0475c', '#ffb4a0', '#f4f4f4'], shape: 'star' }), 80);
        }
      }
      const dead = e.results.filter((r) => r.lives <= 0);
      if (dead.length) {
        c.toast(`${dead.map((r) => c.name(r.pid)).join(', ')} ${dead.length > 1 ? 'SONT ÉLIMINÉS' : 'EST ÉLIMINÉ'} !`, 3000);
        setTimeout(() => { for (const r of dead) c.burstOn($(`.seat[data-pid="${r.pid}"]`), { count: 30, speed: 2, colors: ['#566c86', '#333c57', '#b13e53'], shape: 'smoke', gravity: -0.02 }); }, 80);
      }
    }
    if (e.type === 'round') {
      c.sfx.draw(Math.min(e.cards, 5));
      c.toast(`MANCHE ${e.round} · ${e.cards} CARTE${e.cards > 1 ? 'S' : ''}${e.cards === 1 ? ' SUR LE FRONT !' : ''}`);
    }
  }
}

function reset() {
  pendingExcuse = false;
  lastTurnKey = null;
  seenTrick = new Set();
  dealtRound = null;
  livesSeen = new Map();
}

const tile = () => tarotCard(21, { small: true }) + tarotCard(0, { small: true });

export default { render, onEvents, reset, tile };
