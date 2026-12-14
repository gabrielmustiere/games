/* PIXEL TABLE — interface de FRÉQUENCE (radio pixel : trouve la bonne fréquence)
   Le DOM est construit une fois par partie, puis chaque zone n'est réécrite que si son contenu change :
   le champ d'indice garde sa saisie et son focus, et le glisser de l'aiguille n'est jamais interrompu. */
import { $, esc } from './core.js';

const W = 161; // cadran : canvas basse résolution agrandi sans lissage
const H = 86;
const ZONE_COLORS = { 4: '#b13e53', 3: '#ef7d57', 2: '#ffcd75' };
const DEFAULT_ZONES = [{ max: 3, pts: 4 }, { max: 8, pts: 3 }, { max: 13, pts: 2 }];
const SEND_EVERY = 170; // ms : ~6 envois par seconde au plus pendant le glisser
const REVEAL_MS = 900;

let cur = null; // dernier contexte reçu
let regions = null; // zones du DOM
let canvas = null;
const cache = new Map(); // zone -> html affiché
let draft = ''; // indice en cours de saisie
let localPos = null; // position de l'aiguille côté client (glisser en cours)
let dragging = false;
let localUntil = 0;
let lastSent = 0;
let sendTimer = null;
let pendingPos = null;
let anim = { round: null, start: 0 };
let raf = null;
let roleKey = null;

// ---------------------------------------------------------------------------
// Dessin du cadran
// ---------------------------------------------------------------------------
const hex = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
const RGB = {};
const rgb = (c) => (RGB[c] ||= hex(c));

function paint(g, w, h, { pos = 50, target = null, k = 1, zones = DEFAULT_ZONES, live = false, mini = false }) {
  const img = g.createImageData(w, h);
  const d = img.data;
  const cx = (w - 1) / 2;
  const cy = h - (mini ? 2 : 4);
  const R = Math.min(cx, cy) - 1;
  const put = (x, y, c) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const i = (y * w + x) * 4;
    const [r, gg, b] = rgb(c);
    d[i] = r; d[i + 1] = gg; d[i + 2] = b; d[i + 3] = 255;
  };
  const tickW = (r) => 50 / (Math.PI * Math.max(r, 1)); // un demi-pixel, en unités de fréquence

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = x - cx;
      const dy = cy - y;
      // socle de la radio sous le cadran
      if (dy < 0) {
        if (Math.abs(dx) <= R + 1) put(x, y, dy === -1 ? '#566c86' : '#333c57');
        continue;
      }
      const r = Math.hypot(dx, dy);
      if (r > R + 0.5) continue;
      if (r > R - 1.5) { put(x, y, live ? '#73eff7' : '#94b0c2'); continue; } // bord
      const theta = Math.atan2(dy, dx);
      const p = (1 - theta / Math.PI) * 100; // 0 à gauche, 100 à droite
      let col = Math.floor(p / 10) % 2 ? '#29366f' : '#262b44';
      // zones de score autour de la cible
      if (target != null && r > (mini ? 2 : 7)) {
        const dist = Math.abs(p - target);
        for (let z = zones.length - 1; z >= 0; z--) {
          if (dist <= (zones[z].max + 0.5) * k) col = ZONE_COLORS[zones[z].pts];
        }
        if (k >= 1 && dist < tickW(r) && !mini) col = '#f4f4f4';
      }
      // graduations : tous les 5, grandes tous les 25
      if (!mini) {
        const n5 = Math.round(p / 5) * 5;
        if (Math.abs(p - n5) < tickW(r)) {
          const major = n5 % 25 === 0;
          if (r > R - (major ? 11 : 6)) col = major ? '#f4f4f4' : '#94b0c2';
        }
      }
      // moyeu
      if (r < (mini ? 2 : 7)) col = r < (mini ? 1 : 3) ? '#94b0c2' : '#566c86';
      put(x, y, col);
    }
  }

  // aiguille
  const th = (1 - pos / 100) * Math.PI;
  const len = R - (mini ? 1 : 4);
  const nx = Math.cos(th);
  const ny = Math.sin(th);
  for (let t = mini ? 1 : 5; t <= len; t += 0.4) {
    const x = cx + nx * t;
    const y = cy - ny * t;
    const c = t > len - (mini ? 2 : 6) ? '#f4f4f4' : '#73eff7';
    put(Math.round(x), Math.round(y), c);
    if (!mini) put(Math.round(x + ny * 0.8), Math.round(y + nx * 0.8), c);
  }
  g.putImageData(img, 0, 0);
}

let tileUrl = null;
function tile() {
  if (!tileUrl) {
    const t = document.createElement('canvas');
    t.width = 41; t.height = 23;
    paint(t.getContext('2d'), 41, 23, { pos: 58, target: 63, mini: true });
    tileUrl = t.toDataURL();
  }
  return `<img class="fq-tile" src="${tileUrl}" alt="">`;
}

// ---------------------------------------------------------------------------
// Rôles
// ---------------------------------------------------------------------------
const anyOnline = (c, list) => list.some((pid) => c.online(pid));
const canDial = (v, c) => v.phase === 'guess' && c.seated && v.guessers.includes(c.me);
const canLock = (v, c) => v.phase === 'guess' && c.seated && (v.guessers.includes(c.me) || !anyOnline(c, v.guessers));
const canBet = (v, c) => v.phase === 'bet' && c.seated && v.bettors.includes(c.me);
const teamOf = (v, pid) => v.players.find((p) => p.id === pid)?.team ?? null;
const teamName = (v, t) => v.teams?.[t]?.name || '';

function shownPos(v) {
  if (localPos != null && (dragging || Date.now() < localUntil) && v.phase === 'guess') return localPos;
  return v.dial;
}

function draw() {
  if (!canvas || !cur) return;
  const v = cur.view;
  let k = 1;
  if ((v.phase === 'reveal' || v.phase === 'over') && anim.round === v.round) {
    k = Math.min(1, (performance.now() - anim.start) / REVEAL_MS);
  }
  paint(canvas.getContext('2d'), W, H, { pos: shownPos(v), target: v.target, k, zones: v.zones, live: canDial(v, cur) });
}

function animate() {
  cancelAnimationFrame(raf);
  const step = () => {
    draw();
    if (performance.now() - anim.start < REVEAL_MS) raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
}

// ---------------------------------------------------------------------------
// Envoi de l'aiguille (limité en fréquence)
// ---------------------------------------------------------------------------
function flushDial() {
  clearTimeout(sendTimer);
  sendTimer = null;
  if (pendingPos == null || !cur) return Promise.resolve(true);
  const p = pendingPos;
  pendingPos = null;
  lastSent = Date.now();
  localUntil = Date.now() + 1000;
  return cur.act({ type: 'dial', pos: p });
}

function setLocal(pos) {
  const p = Math.max(0, Math.min(100, Math.round(pos)));
  if (p === localPos && (dragging || Date.now() < localUntil)) return;
  localPos = p;
  localUntil = Date.now() + 1000;
  pendingPos = p;
  draw();
  updateReadout();
  const wait = SEND_EVERY - (Date.now() - lastSent);
  if (wait <= 0) flushDial();
  else if (!sendTimer) sendTimer = setTimeout(flushDial, wait);
}

function posFromPointer(e) {
  const r = canvas.getBoundingClientRect();
  const x = ((e.clientX - r.left) / r.width) * W;
  const y = ((e.clientY - r.top) / r.height) * H;
  const dx = x - (W - 1) / 2;
  const dy = Math.max(0, H - 4 - y);
  const theta = dy === 0 ? (dx >= 0 ? 0 : Math.PI) : Math.atan2(dy, dx);
  return (1 - theta / Math.PI) * 100;
}

// ---------------------------------------------------------------------------
// Construction du DOM (une fois par partie) et délégation des événements
// ---------------------------------------------------------------------------
function build(root) {
  cache.clear();
  root.innerHTML = `
    <div class="fq">
      <div class="g-head" data-r="head"></div>
      <div class="fq-scores" data-r="scores"></div>
      <div class="felt fq-felt">
        <div class="fq-radio">
          <div class="fq-ends"><span class="fq-end fq-left" data-r="left"></span><span class="fq-end fq-right" data-r="right"></span></div>
          <canvas class="fq-dial" width="${W}" height="${H}" role="slider" aria-label="Bouton de réglage" aria-valuemin="0" aria-valuemax="100"></canvas>
          <div class="fq-display" data-r="clue"></div>
          <div class="fq-readout tiny" data-r="readout"></div>
        </div>
      </div>
      <div class="status" data-r="status"></div>
      <div class="fq-controls" data-r="controls"></div>
      <div data-r="result"></div>
      <div data-r="history"></div>
    </div>`;
  regions = Object.fromEntries([...root.querySelectorAll('[data-r]')].map((el) => [el.dataset.r, el]));
  canvas = $('.fq-dial', root);

  canvas.addEventListener('pointerdown', (e) => {
    if (!cur || !canDial(cur.view, cur)) return;
    e.preventDefault();
    dragging = true;
    canvas.setPointerCapture(e.pointerId);
    canvas.focus({ preventScroll: true });
    setLocal(posFromPointer(e));
  });
  canvas.addEventListener('pointermove', (e) => { if (dragging) setLocal(posFromPointer(e)); });
  const release = () => {
    if (!dragging) return;
    dragging = false;
    localUntil = Date.now() + 1000;
    flushDial();
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('keydown', (e) => {
    if (!cur) return;
    const v = cur.view;
    if (e.key === 'Enter' && canLock(v, cur)) { e.preventDefault(); lock(); return; }
    if (!canDial(v, cur)) return;
    const step = e.shiftKey ? 5 : 1;
    const delta = { ArrowLeft: -step, ArrowDown: -step, ArrowRight: step, ArrowUp: step, Home: -100, End: 100 }[e.key];
    if (delta == null) return;
    e.preventDefault();
    setLocal(shownPos(v) + delta);
  });

  root.addEventListener('input', (e) => { if (e.target.matches('[data-clue]')) draft = e.target.value; });
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.matches('[data-clue]')) { e.preventDefault(); sendClue(); }
  });
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (!b || b.disabled || !cur) return;
    const c = cur;
    switch (b.dataset.act) {
      case 'clue': sendClue(); break;
      case 'reroll': c.act({ type: 'reroll' }); break;
      case 'nudge': if (canDial(c.view, c)) setLocal(shownPos(c.view) + Number(b.dataset.d)); break;
      case 'lock': lock(); break;
      case 'bet': c.act({ type: 'bet', side: b.dataset.side }); break;
      case 'skip': c.act({ type: 'skip' }); break;
      case 'next': c.act({ type: 'next' }); break;
      default:
    }
  });
}

async function sendClue() {
  if (!cur) return;
  const input = regions?.controls.querySelector('[data-clue]');
  const clue = (input ? input.value : draft).trim();
  if (!clue) { cur.sfx.error(); cur.toast('ÉCRIS UN INDICE'); input?.focus(); return; }
  if (await cur.act({ type: 'clue', clue })) draft = '';
}

async function lock() {
  if (!cur) return;
  const c = cur;
  await flushDial();
  c.act({ type: 'lock' });
}

// Réécrit une zone seulement si son contenu change, en gardant saisie et focus du champ d'indice
function set(name, html) {
  if (cache.get(name) === html) return false;
  cache.set(name, html);
  const el = regions[name];
  const a = document.activeElement;
  const focus = a && el.contains(a) && a.matches('[data-clue]') ? [a.selectionStart, a.selectionEnd] : null;
  el.innerHTML = html;
  const input = el.querySelector('[data-clue]');
  if (input) {
    input.value = draft;
    if (focus) { input.focus(); input.setSelectionRange(...focus); }
  }
  return true;
}

// ---------------------------------------------------------------------------
// Contenu des zones
// ---------------------------------------------------------------------------
function headHtml(v) {
  return `<span class="round-label">MANCHE ${v.round}${v.rounds ? `/${v.rounds}` : ''}</span>
    <span class="muted tiny">${v.mode === 'coop' ? `COOP · OBJECTIF ${v.need} PTS` : `ÉQUIPES · PREMIÈRE À ${v.goal} PTS`}</span>`;
}

function roleTag(v, pid) {
  if (pid === v.emitter) return '<span class="fq-tag fq-tag-em">ÉMET</span>';
  if (v.phase === 'guess' && v.guessers.includes(pid)) return '<span class="fq-tag">RÈGLE</span>';
  if (v.phase === 'bet' && v.bettors.includes(pid)) return '<span class="fq-tag fq-tag-bet">PARIE</span>';
  return '';
}

function scoresHtml(v, c) {
  if (v.mode === 'coop') {
    return `<div class="fq-coop">
      <div class="fq-total"><span class="muted tiny">SCORE COMMUN</span><b>${v.score}</b><span class="muted tiny">/ ${v.maxScore}</span></div>
      <div class="fq-rating"><span class="muted tiny">RÉCEPTION</span><b>${v.finalRating || v.rating}</b></div>
      <div class="fq-members">${v.players.map((p) => `<span class="fq-member ${p.id === v.emitter ? 'em' : ''}">${c.chip(p.id)}${roleTag(v, p.id)}</span>`).join('')}</div>
    </div>`;
  }
  return `<div class="fq-teams">${v.teams.map((t, i) => `
    <div class="fq-team team-${i} ${i === v.activeTeam && v.phase !== 'over' ? 'active' : ''} ${t.members.includes(c.me) ? 'mine' : ''}">
      <div class="fq-team-head"><span>${t.name}</span><b>${t.score}<small>/${v.goal}</small></b></div>
      <div class="fq-meter"><i style="width:${Math.min(100, (t.score / v.goal) * 100)}%"></i></div>
      <div class="fq-members">${t.members.map((pid) => `<span class="fq-member ${pid === v.emitter ? 'em' : ''}">${c.chip(pid)}${roleTag(v, pid)}</span>`).join('')}</div>
    </div>`).join('')}</div>`;
}

function clueHtml(v, c) {
  if (v.clue) return `<span class="fq-quote">«&nbsp;${esc(v.clue)}&nbsp;»</span><span class="tiny muted">INDICE DE ${esc(c.name(v.emitter))}</span>`;
  if (v.phase === 'clue') return `<span class="fq-wait blink">...</span><span class="tiny muted">${v.emitter === c.me ? 'TON INDICE S’AFFICHERA ICI' : `${esc(c.name(v.emitter))} CHERCHE UN INDICE`}</span>`;
  return '';
}

function readoutHtml(v, c) {
  const pos = shownPos(v);
  const parts = [];
  if (v.phase === 'guess' || v.phase === 'bet') {
    parts.push(`AIGUILLE <b>${pos}</b>`);
    if (v.dialBy && v.phase === 'guess') parts.push(`<img class="avatar" src="${c.avatar(v.dialBy)}" alt=""> ${esc(c.name(v.dialBy))} TOURNE`);
  }
  if (v.target != null && (v.phase === 'clue' || v.phase === 'guess' || v.phase === 'bet')) {
    parts.push(`<span class="fq-secret">CIBLE <b>${v.target}</b> (TOI SEUL LA VOIS)</span>`);
  }
  if (v.result && (v.phase === 'reveal' || v.phase === 'over')) {
    parts.push(`CIBLE <b>${v.result.target}</b>`, `AIGUILLE <b>${v.result.dial}</b>`, `ÉCART <b>${v.result.gap}</b>`);
  }
  if (v.target != null) {
    parts.push(`<span class="fq-legend">${v.zones.map((z) => `<i style="background:${ZONE_COLORS[z.pts]}"></i>${z.pts}`).join(' ')}</span>`);
  }
  return parts.join(' <span class="muted">·</span> ');
}

function updateReadout() {
  if (cur && regions) set('readout', readoutHtml(cur.view, cur));
}

const PTS_TEXT = {
  4: 'EN PLEIN SUR LA FRÉQUENCE !',
  3: 'TRÈS BONNE RÉCEPTION !',
  2: 'ÇA GRÉSILLE, MAIS ÇA PASSE.',
  0: 'FRITURE SUR LA LIGNE...',
};

function statusHtml(v, c) {
  const em = esc(c.name(v.emitter));
  const myTeam = teamOf(v, c.me);
  const active = v.mode === 'teams' ? teamName(v, v.activeTeam) : '';
  const opp = v.mode === 'teams' ? teamName(v, 1 - v.activeTeam) : '';
  switch (v.phase) {
    case 'clue':
      if (v.emitter === c.me) return 'À TOI D’ÉMETTRE ! ÉCRIS UN INDICE QUI TOMBE SUR LA CIBLE BLANCHE.';
      return v.mode === 'teams' ? `${em} (${active}) CHERCHE UN INDICE...` : `${em} CHERCHE UN INDICE...`;
    case 'guess':
      if (canDial(v, c)) return 'TOURNEZ LE BOUTON ENSEMBLE, PUIS VERROUILLEZ !';
      if (v.emitter === c.me) return 'ILS RÈGLENT... PAS UN MOT SUR LE RÉGLAGE !';
      if (v.mode === 'teams' && myTeam != null && myTeam !== v.activeTeam) return `${active} RÈGLE. PRÉPAREZ VOTRE PARI : GAUCHE OU DROITE ?`;
      return 'RÉGLAGE EN COURS...';
    case 'bet':
      if (canBet(v, c)) return `${opp} : LA CIBLE EST-ELLE À GAUCHE OU À DROITE DE L’AIGUILLE ?`;
      return `${opp} PARIE : GAUCHE OU DROITE ?`;
    case 'reveal':
    case 'over': {
      const r = v.result;
      if (!r) return '';
      const who = v.mode === 'teams' ? `${active} ` : '';
      let txt = `${PTS_TEXT[r.pts]} ${who}+${r.pts} PT${r.pts > 1 ? 'S' : ''}`;
      if (v.phase === 'over') {
        txt = v.mode === 'coop'
          ? `FIN DES ÉMISSIONS : ${v.finalRating} (${v.score}/${v.maxScore})`
          : `${teamName(v, teamOf(v, v.winners[0]))} REMPORTE LA PARTIE !`;
      }
      return txt;
    }
    default: return '';
  }
}

function controlsHtml(v, c) {
  if (!c.seated) return v.phase === 'over' ? '' : '<p class="muted tiny center">TU REGARDES CETTE PARTIE.</p>';
  const em = esc(c.name(v.emitter));
  switch (v.phase) {
    case 'clue':
      if (v.emitter === c.me) {
        return `<div class="fq-clue-form">
            <input class="input" data-clue maxlength="30" placeholder="TON INDICE" autocomplete="off" spellcheck="false" aria-label="Ton indice">
            <button class="btn btn-green" data-act="clue" type="button">ÉMETTRE</button>
          </div>
          ${v.canReroll ? '<button class="btn btn-small btn-dark" data-act="reroll" type="button">AUTRE SPECTRE (1 FOIS)</button>' : ''}
          <p class="muted tiny center">UN MOT OU UNE COURTE IDÉE (30 CARACTÈRES), JAMAIS DE NOMBRE.<br>EX. « GLACÉ ↔ BRÛLANT », CIBLE AUX 3/4 : « UN BAIN CHAUD ».</p>`;
      }
      if (!c.online(v.emitter)) return `<button class="btn btn-small btn-red" data-act="skip" type="button">${em} EST ABSENT : PASSER LA MAIN</button>`;
      return '';
    case 'guess': {
      if (canDial(v, c)) {
        return `<div class="fq-nudge">
            <button class="btn btn-small btn-dark" data-act="nudge" data-d="-5" type="button" aria-label="moins 5">&lt;&lt;</button>
            <button class="btn btn-small btn-dark" data-act="nudge" data-d="-1" type="button" aria-label="moins 1">&lt;</button>
            <button class="btn btn-big btn-green" data-act="lock" type="button">VERROUILLER</button>
            <button class="btn btn-small btn-dark" data-act="nudge" data-d="1" type="button" aria-label="plus 1">&gt;</button>
            <button class="btn btn-small btn-dark" data-act="nudge" data-d="5" type="button" aria-label="plus 5">&gt;&gt;</button>
          </div>
          <p class="muted tiny center">GLISSE L’AIGUILLE (SOURIS OU DOIGT), OU FLÈCHES ← → (MAJ = ×5). ENTRÉE VERROUILLE.</p>`;
      }
      if (canLock(v, c)) return '<button class="btn btn-red" data-act="lock" type="button">LES RÉGLEURS SONT ABSENTS : VERROUILLER</button>';
      return '';
    }
    case 'bet':
      if (canBet(v, c)) {
        return `<div class="fq-bet">
          <button class="btn btn-big btn-blue" data-act="bet" data-side="left" type="button">◄ À GAUCHE</button>
          <button class="btn btn-big btn-blue" data-act="bet" data-side="right" type="button">À DROITE ►</button>
        </div><p class="muted tiny center">+1 POINT POUR VOTRE ÉQUIPE SI VOUS AVEZ RAISON.</p>`;
      }
      if (!anyOnline(c, v.bettors)) return '<button class="btn btn-small btn-red" data-act="skip" type="button">ÉQUIPE ADVERSE ABSENTE : PASSER LE PARI</button>';
      return '';
    case 'reveal':
      return '<button class="btn btn-big btn-green" data-act="next" type="button">MANCHE SUIVANTE</button>';
    default: return '';
  }
}

function resultHtml(v, c) {
  if (!(v.phase === 'reveal' || v.phase === 'over') || !v.result) return '';
  const r = v.result;
  let bet = '';
  if (v.mode === 'teams' && r.pts < 4) {
    bet = r.bet
      ? `<div class="fq-betres ${r.betOk ? 'ok' : 'ko'}">PARI DE ${esc(c.name(r.betBy))} (${teamName(v, 1 - v.activeTeam)}) : ${r.bet === 'left' ? 'À GAUCHE' : 'À DROITE'} — ${r.betOk ? 'GAGNÉ, +1' : 'PERDU'}</div>`
      : '<div class="fq-betres">PAS DE PARI</div>';
  }
  return `<div class="fq-result pts-${r.pts}"><b>+${r.pts}</b><span>${PTS_TEXT[r.pts]}</span>${bet}</div>`;
}

function historyHtml(v, c) {
  if (!v.history.length) return '';
  const teams = v.mode === 'teams';
  return `<div class="fq-history">
    <table class="results">
      <thead><tr><th>#</th>${teams ? '<th>ÉQUIPE</th>' : ''}<th>SPECTRE</th><th>INDICE</th><th>CIBLE</th><th>AIGUILLE</th><th>PTS</th>${teams ? '<th>PARI</th>' : ''}</tr></thead>
      <tbody>${[...v.history].reverse().map((h) => `<tr>
        <td>${h.round}</td>
        ${teams ? `<td class="fq-h-team team-${h.team}">${teamName(v, h.team)}</td>` : ''}
        <td class="fq-h-spec">${esc(h.left)} ↔ ${esc(h.right)}</td>
        <td class="fq-h-clue">«&nbsp;${esc(h.clue)}&nbsp;»<br><span class="muted">${esc(c.name(h.emitter))}</span></td>
        <td>${h.target}</td><td>${h.dial}</td>
        <td class="fq-h-pts pts-${h.pts}">${h.pts}</td>
        ${teams ? `<td>${h.pts === 4 ? '-' : h.bet == null ? '—' : h.betOk ? '+1' : '0'}</td>` : ''}
      </tr>`).join('')}</tbody>
    </table></div>`;
}

// ---------------------------------------------------------------------------
// Rendu
// ---------------------------------------------------------------------------
function render(root, c) {
  cur = c;
  const v = c.view;
  if (!root.querySelector('.fq')) build(root);

  // nouveau rôle à jouer : petit son et focus sur le champ d'indice
  const key = `${v.round}:${v.phase}:${v.emitter}`;
  const myAction = c.seated && ((v.phase === 'clue' && v.emitter === c.me) || canDial(v, c) || canBet(v, c));
  if (key !== roleKey) {
    if (roleKey !== null && myAction) c.sfx.turn();
    if (v.phase !== 'guess') { localPos = null; dragging = false; pendingPos = null; clearTimeout(sendTimer); sendTimer = null; }
    roleKey = key;
  }

  set('head', headHtml(v));
  set('scores', scoresHtml(v, c));
  set('left', `<span class="fq-arrow">◄</span> ${esc(v.spectrum[0])}`);
  set('right', `${esc(v.spectrum[1])} <span class="fq-arrow">►</span>`);
  set('clue', clueHtml(v, c));
  set('readout', readoutHtml(v, c));
  regions.status.classList.toggle('my-turn', myAction);
  set('status', statusHtml(v, c));
  const fresh = set('controls', controlsHtml(v, c));
  set('result', resultHtml(v, c));
  set('history', historyHtml(v, c));

  if (fresh && v.phase === 'clue' && v.emitter === c.me) {
    const input = regions.controls.querySelector('[data-clue]');
    if (input && !document.activeElement?.matches('input, textarea')) input.focus({ preventScroll: true });
  }

  canvas.classList.toggle('can', canDial(v, c));
  canvas.tabIndex = canDial(v, c) ? 0 : -1;
  canvas.setAttribute('aria-valuenow', String(shownPos(v)));
  canvas.setAttribute('aria-valuetext', `${shownPos(v)} : ENTRE ${v.spectrum[0]} ET ${v.spectrum[1]}`);

  const revealed = v.phase === 'reveal' || v.phase === 'over';
  if (revealed && anim.round !== v.round) {
    anim = { round: v.round, start: performance.now() };
    animate();
  } else draw();
}

function onEvents(list, by, c) {
  const v = c.view;
  for (const e of list) {
    switch (e.type) {
      case 'clue':
        c.sfx.alert();
        if (e.pid !== c.me) c.toast(`INDICE : « ${e.clue} »`, 3000);
        break;
      case 'reroll':
        c.sfx.click();
        if (e.pid !== c.me) c.toast(`${c.name(e.pid)} CHANGE DE SPECTRE`);
        break;
      case 'lock':
        c.sfx.click();
        c.toast(`${c.name(e.pid)} VERROUILLE SUR ${e.dial}`);
        break;
      case 'bet':
        c.sfx.click();
        c.toast(`${c.name(e.pid)} PARIE ${e.side === 'left' ? 'À GAUCHE' : 'À DROITE'}`);
        break;
      case 'reveal': {
        const dial = $('.fq-dial');
        setTimeout(() => {
          if (e.pts === 4) {
            c.sfx.win();
            c.burstOn(dial, { count: 70, speed: 3.2, colors: ['#b13e53', '#ef7d57', '#ffcd75', '#73eff7', '#f4f4f4'] });
            c.shake(2, 250);
          } else if (e.pts > 0) {
            c.sfx.good();
            c.burstOn(dial, { count: e.pts * 10, speed: 2, colors: [ZONE_COLORS[e.pts], '#f4f4f4'] });
          } else {
            c.sfx.bad();
            c.shake(2, 300);
          }
          if (e.bet) c.toast(`PARI ${e.bet === 'left' ? 'À GAUCHE' : 'À DROITE'} : ${e.betOk ? 'GAGNÉ, +1' : 'PERDU'}`, 2600);
        }, REVEAL_MS - 200);
        break;
      }
      case 'skip':
        c.sfx.alert();
        c.toast(e.bet ? 'PARI PASSÉ (ÉQUIPE ABSENTE)' : `${c.name(e.from)} EST ABSENT : ${c.name(e.to)} ÉMET`, 3000);
        break;
      case 'round': {
        const team = v?.mode === 'teams' && v.teams ? ` (${v.teams[e.team]?.name || ''})` : '';
        c.toast(`MANCHE ${e.round} : ${c.name(e.emitter)} ÉMET${team}`);
        break;
      }
      default:
    }
  }
}

function reset() {
  cur = null; regions = null; canvas = null;
  cache.clear();
  draft = ''; localPos = null; dragging = false; localUntil = 0; lastSent = 0;
  clearTimeout(sendTimer); sendTimer = null; pendingPos = null;
  cancelAnimationFrame(raf); raf = null;
  anim = { round: null, start: 0 };
  roleKey = null;
}

export default { render, onEvents, reset, tile };
