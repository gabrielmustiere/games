/* PIXEL TABLE — client : accueil, salon, lobby, synchro SSE, aiguillage vers le jeu en cours */
import {
  $, $$, me, store, upper, esc, avatar, sfx, toast, api, burstOn, confettiRain, shake,
  CROWN_URL, TROPHY_URL, SPEAKER_URL, SPEAKER_OFF_URL,
} from './core.js';
import './symbols.js';
import fx from './fx.js';
import { scene, thumbnail, cover } from './scene.js';
import { applyTheme, ensureTheme } from './theme.js';
import { voice } from './voice.js';
import { initRules, openRules, closeRules, rulesOpen } from './rules.js';
import tarot from './tarot.js';
import huit from './huit.js';
import yams from './yams.js';
import minimax from './minimax.js';
import surchauffe from './surchauffe.js';
import oracles from './oracles.js';
import menteurs from './menteurs.js';
import frequence from './frequence.js';
import abysses from './abysses.js';
import complot from './complot.js';
import mutinerie from './mutinerie.js';
import neon from './neon.js';
import palette from './palette.js';
import { isReady } from '../games/registry.js';

// Chaque interface : { render(root, ctx), onEvents(list, by, ctx), reset(), tile()? }
// tile() renvoie les pièces du jeu posées sur sa tuile (accueil et salon). Styles et thème : /css/<id>.css,
// décor : /js/scenes/<id>.js, règles en vidéo : games/demos/<id>.js (côté serveur).
const UIS = { tarot, huit, yams, minimax, surchauffe, oracles, menteurs, frequence, abysses, complot, mutinerie, neon, palette };
const tileArt = (id) => UIS[id]?.tile?.() || '';
// Valeur d'option affichée : libellé si le jeu en donne (ex. 0 -> NON)
const optLabel = (o, v) => (o.labels && o.labels[v] != null ? o.labels[v] : v);
const playersLabel = (g) => `${g.min === g.max ? g.min : `${g.min}-${g.max}`} JOUEURS`;

let catalog = [];
let roomId = null;
let es = null;
let state = null;
let renderedMatch = null; // n° de partie dont le DOM de jeu est en place
let celebrated = null;
let ambiance = null; // thème + décor en place
let bannerGame = null;
let bannerThumb = null;

const els = {
  code: $('#code'), copy: $('#copy'), mute: $('#mute'), conn: $('#conn'),
  table: $('#table'), stage: $('#stage'), banner: $('#banner'), players: $('#players'), count: $('#count'),
  rulesTitle: $('#rules-title'), rules: $('#rules'), stop: $('#stop'), how: $('#how'), rulesVideo: $('#rules-video'),
  voiceJoin: $('#voice-join'), voiceMute: $('#voice-mute'), voiceLeave: $('#voice-leave'), voiceStatus: $('#voice-status'),
};

// ---------------------------------------------------------------------------
// Ambiance : thème graphique + décor animé du jeu en cours
// ---------------------------------------------------------------------------
function setAmbiance(id) {
  if (ambiance === id) return;
  ambiance = id;
  if (rulesOpen()) return; // le lecteur de règles a pris la main : on appliquera à sa fermeture
  applyTheme(id);
  scene.set(id);
}

// Bandeau en haut de la table : le décor du jeu en miniature, animé, avec son titre
function setBanner(gameId, sub = '') {
  const g = catalog.find((x) => x.id === gameId);
  if (!g) { els.banner.hidden = true; return; }
  els.banner.hidden = false;
  $('.banner-name', els.banner).textContent = g.name;
  $('.banner-sub', els.banner).textContent = sub;
  if (bannerGame === gameId) return;
  bannerGame = gameId;
  bannerThumb?.destroy();
  const old = $('canvas', els.banner);
  const cv = document.createElement('canvas');
  cv.className = 'banner-cv';
  cv.setAttribute('aria-hidden', 'true');
  old.replaceWith(cv);
  // scène « virtuelle » plus haute que le bandeau : on n'en montre que la bande la plus parlante
  bannerThumb = thumbnail(cv, gameId, { fit: true, virtual: (w) => [w, Math.max(96, Math.round(w * 0.42))] });
  bannerThumb.play(true);
}

// ---------------------------------------------------------------------------
// Contexte donné aux jeux
// ---------------------------------------------------------------------------
const player = (pid) => state?.players.find((p) => p.id === pid);
const nameOf = (pid) => upper(player(pid)?.name || '???');

function ctx() {
  const m = state.match;
  return {
    state,
    match: m,
    view: m?.view,
    me: me.pid,
    seated: !!m && m.seats.includes(me.pid),
    // nom déjà échappé : les jeux l'insèrent dans du HTML (le serveur filtre aussi <>&"'`)
    name: (pid) => esc(nameOf(pid)),
    online: (pid) => !!player(pid)?.online,
    avatar,
    // vignette joueur : avatar + nom
    chip(pid, { you = true } = {}) {
      const p = player(pid);
      return `<img class="avatar" src="${avatar(pid)}" alt=""><span class="chip-name">${esc(nameOf(pid))}${you && pid === me.pid ? ' <em>(TOI)</em>' : ''}</span>${p && !p.online ? '<span class="off-tag" title="Hors ligne">ZZZ</span>' : ''}`;
    },
    async act(action) {
      sfx.unlock();
      try {
        await api(`/api/rooms/${roomId}/act`, { key: me.key, match: m.n, action });
        return true;
      } catch (e) {
        sfx.error();
        toast(upper(e.message));
        return false;
      }
    },
    sfx, toast, burstOn, confettiRain, shake,
    fx, // tous les effets : fx.burst, fx.rain, fx.ring, fx.flash, fx.floatText, fx.fly…
    scene, // le décor : scene.pulse('kind'), scene.param('nom', 0..1)
    demo: false, // true dans le lecteur de règles
  };
}

// ---------------------------------------------------------------------------
// Accueil
// ---------------------------------------------------------------------------
function show(view) {
  for (const v of $$('.view')) v.hidden = v.id !== view;
}

async function createRoom(game) {
  sfx.unlock();
  sfx.coin();
  try {
    const { id } = await api('/api/rooms', { game });
    history.pushState(null, '', '/s/' + id);
    route();
  } catch (e) {
    sfx.error();
    toast('IMPOSSIBLE DE CRÉER : ' + upper(e.message));
  }
}

// Tuile d'un jeu : couverture (son décor), pièces du jeu, nom
function tileHtml(g, { active = false, pitch = true, rules = true } = {}) {
  return `<div class="game-tile ${active ? 'active' : ''}" data-theme="${g.id}" data-tile="${g.id}">
    <button class="tile-main" data-game="${g.id}" type="button" ${active ? 'aria-pressed="true"' : ''}>
      <span class="tile-cover" data-cover="${g.id}"><span class="tile-art">${tileArt(g.id)}</span></span>
      <b class="tile-name">${g.name}</b>
      <span class="tile-players tiny">${playersLabel(g)}</span>
      ${pitch ? `<span class="tile-pitch tiny">${g.pitch}</span>` : ''}
    </button>
    ${rules ? `<button class="tile-rules" data-rules="${g.id}" type="button" title="Règles en vidéo : ${g.name}" aria-label="Règles de ${g.name}">?</button>` : ''}
  </div>`;
}

// Pose les couvertures (images fixes mises en cache) ; au survol, la scène s'anime
function dressTiles(root) {
  for (const el of $$('[data-cover]', root)) {
    const id = el.dataset.cover;
    cover(id).then((url) => { el.style.backgroundImage = `url(${url})`; });
  }
  if (!matchMedia('(hover: hover)').matches) return;
  for (const tile of $$('[data-tile]', root)) {
    let live = null;
    tile.addEventListener('pointerenter', () => {
      if (live) return;
      const box = $('[data-cover]', tile);
      const cv = document.createElement('canvas');
      cv.className = 'tile-live';
      cv.width = 80;
      cv.height = 48;
      box.prepend(cv);
      live = thumbnail(cv, tile.dataset.tile, { virtual: [176, 110] });
      live.play(true);
    });
    tile.addEventListener('pointerleave', () => {
      live?.destroy();
      live = null;
      $('.tile-live', tile)?.remove();
    });
  }
}

function renderHome() {
  const box = $('#home-games');
  box.innerHTML = catalog.map((g) => tileHtml(g)).join('');
  dressTiles(box);
  for (const b of $$('[data-game]', box)) b.addEventListener('click', () => createRoom(b.dataset.game));
  for (const b of $$('[data-rules]', box)) b.addEventListener('click', () => { sfx.click(); openRules(b.dataset.rules); });
}

$('#lost-create').addEventListener('click', () => createRoom());
$('#join-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const code = $('#join-code').value.trim().toUpperCase();
  if (!/^[A-Z0-9]{6}$/.test(code)) { sfx.error(); toast('LE CODE FAIT 6 CARACTÈRES'); return; }
  history.pushState(null, '', '/s/' + code);
  route();
});
$('#join-code').addEventListener('input', (e) => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); });

// ---------------------------------------------------------------------------
// Barre du haut
// ---------------------------------------------------------------------------
function renderMute() { els.mute.textContent = sfx.muted ? 'SON:OFF' : 'SON:ON'; }
renderMute();
els.mute.addEventListener('click', () => { sfx.toggle(); renderMute(); sfx.click(); });

els.copy.addEventListener('click', async () => {
  const url = location.origin + '/s/' + roomId;
  let ok = false;
  try { await navigator.clipboard.writeText(url); ok = true; } catch {
    const t = document.createElement('textarea');
    t.value = url; document.body.append(t); t.select();
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    t.remove();
  }
  sfx.coin();
  toast(ok ? 'LIEN COPIÉ ! ENVOIE-LE À TES POTES' : url, ok ? 2200 : 6000);
  burstOn(els.copy, { count: 16, speed: 1.6, colors: ['#ffcd75', '#ef7d57', '#f4f4f4'], shape: 'star' });
});

els.stop.addEventListener('click', async () => {
  if (!state?.match) return;
  if (!confirm('Abandonner la partie en cours pour tout le monde ?')) return;
  try { await api(`/api/rooms/${roomId}/stop`, { key: me.key, match: state.match.n }); } catch (e) { toast(upper(e.message)); }
});

// Règles en vidéo du jeu affiché (bandeau de la table et colonne de droite)
const currentGame = () => (state?.match ? state.match.game : state?.game);
for (const b of [els.how, els.rulesVideo]) {
  b.addEventListener('click', () => { const id = currentGame(); if (id) { sfx.click(); openRules(id); } });
}

// ---------------------------------------------------------------------------
// Chat audio
// ---------------------------------------------------------------------------
voice.init({
  nameOf,
  onChange(what, pid) {
    if (what === 'speaking') {
      const li = els.players.querySelector(`[data-pid="${pid}"]`);
      li?.classList.toggle('speaking', voice.isSpeaking(pid));
      return;
    }
    renderVoice();
  },
});
els.voiceJoin.addEventListener('click', () => { sfx.unlock(); voice.join(); });
els.voiceLeave.addEventListener('click', () => voice.leave());
els.voiceMute.addEventListener('click', () => voice.toggleMute());
// M : couper / rétablir le micro (hors saisie de texte)
addEventListener('keydown', (e) => {
  if (e.key.toLowerCase() !== 'm' || e.ctrlKey || e.metaKey || e.altKey || !voice.active) return;
  if (e.target.closest?.('input, textarea, [contenteditable]')) return;
  voice.toggleMute();
});

function renderVoice() {
  const { active, muted, busy } = voice;
  els.voiceJoin.hidden = active;
  els.voiceJoin.disabled = busy;
  els.voiceJoin.textContent = busy ? 'CONNEXION…' : 'REJOINDRE LE VOCAL';
  els.voiceMute.hidden = els.voiceLeave.hidden = !active;
  els.voiceMute.textContent = muted ? 'MICRO:OFF' : 'MICRO:ON';
  els.voiceMute.setAttribute('aria-pressed', String(muted));
  els.voiceMute.classList.toggle('btn-red', muted);
  els.voiceMute.classList.toggle('btn-dark', !muted);
  const others = state ? state.players.filter((p) => p.voice && p.id !== me.pid).length : 0;
  if (active) {
    const waiting = voice.peerCount() - voice.connectedCount();
    els.voiceStatus.textContent = others === 0
      ? 'TU ES SEUL DANS LE VOCAL'
      : `${others} AUTRE${others > 1 ? 'S' : ''} DANS LE VOCAL${waiting > 0 ? ' · CONNEXION…' : ''} · [M] MICRO`;
  } else {
    els.voiceStatus.textContent = others ? `${others} JOUEUR${others > 1 ? 'S' : ''} DANS LE VOCAL` : 'DISCUTEZ EN JOUANT';
  }
}

// ---------------------------------------------------------------------------
// Pseudo
// ---------------------------------------------------------------------------
const dialog = $('#name-dialog');
const nameInput = $('#name-input');
function askName() {
  return new Promise((resolve) => {
    nameInput.value = me.name;
    dialog.showModal();
    nameInput.focus();
    const onSubmit = (e) => {
      e.preventDefault();
      const v = nameInput.value.trim().slice(0, 16);
      if (!v) { sfx.error(); return; }
      dialog.close();
      $('#name-form').removeEventListener('submit', onSubmit);
      sfx.click();
      resolve(v);
    };
    $('#name-form').addEventListener('submit', onSubmit);
  });
}
dialog.addEventListener('cancel', (e) => { if (!me.name) e.preventDefault(); });

async function rename() {
  const v = await askName();
  me.name = v;
  store.set('name', v);
  try { await api(`/api/rooms/${roomId}/rename`, { key: me.key, name: v }); } catch { /* ignore */ }
}

// ---------------------------------------------------------------------------
// Connexion
// ---------------------------------------------------------------------------
async function openRoom(id) {
  roomId = id;
  els.code.textContent = id;
  document.title = `PIXEL TABLE #${id}`;
  const check = await fetch('/api/rooms/' + id).catch(() => null);
  if (!check || check.status === 404) { setAmbiance('home'); show('lost'); return; }
  show('room');
  if (!me.name) {
    me.name = await askName();
    store.set('name', me.name);
  }
  connect();
}

function connect() {
  if (es) es.close();
  // La clé secrète passe par un cookie (limité à /api, même site) : jamais dans l'URL ni les logs
  const secure = location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `pt_key=${me.key}; Path=/api/; SameSite=Strict${secure}`;
  const q = new URLSearchParams({ name: me.name });
  es = new EventSource(`/api/rooms/${roomId}/stream?${q}`);
  es.addEventListener('open', () => els.conn.classList.remove('off'));
  es.addEventListener('error', async () => {
    els.conn.classList.add('off');
    const r = await fetch('/api/rooms/' + roomId).catch(() => null);
    if (r && r.status === 404) { es.close(); setAmbiance('home'); show('lost'); }
  });
  const room = roomId;
  es.addEventListener('hello', (e) => {
    const d = JSON.parse(e.data);
    me.pid = d.pid;
    voice.connected(room, d.cid);
  });
  es.addEventListener('signal', (e) => voice.onSignal(JSON.parse(e.data)));
  es.addEventListener('voice-leave', (e) => voice.onLeave(JSON.parse(e.data)));
  es.addEventListener('state', (e) => onState(JSON.parse(e.data)));
  es.addEventListener('events', (e) => onEvents(JSON.parse(e.data)));
  es.addEventListener('join', (e) => {
    const d = JSON.parse(e.data);
    if (d.pid !== me.pid && state) { toast(`${upper(d.name)} ARRIVE`); sfx.join(); }
  });
  es.addEventListener('leave', (e) => {
    const d = JSON.parse(e.data);
    if (d.pid !== me.pid) { toast(`${upper(d.name)} EST PARTI`); sfx.leave(); }
  });
}

function onEvents({ by, list }) {
  if (!state) return;
  for (const ev of list) {
    if (ev.type === 'start') {
      toast(`${nameOf(by)} LANCE ${catalog.find((g) => g.id === ev.game)?.name || 'LA PARTIE'} !`);
      sfx.coin();
      fx.flash('#f4f4f4', 260);
    }
    if (ev.type === 'stop') { toast(`${nameOf(by)} ARRÊTE LA PARTIE`); sfx.leave(); }
  }
  const ui = state.match && UIS[state.match.game];
  if (ui?.onEvents) ui.onEvents(list.filter((e) => e.type !== 'start' && e.type !== 'stop'), by, ctx());
}

function onState(s) {
  // cette page ne sert qu'aux parties des jeux pas encore portés : salon et jeux portés sont dans la nouvelle interface
  if (!s.match || isReady(s.match.game)) { es?.close(); location.replace(`/s/${roomId}`); return; }
  const first = !state;
  state = s;
  if (first && s.match?.over) celebrated = s.match.n;
  render();
}

// ---------------------------------------------------------------------------
// Rendu
// ---------------------------------------------------------------------------
let stageKind = null; // 'lobby' | 'match'
function render() {
  if (!state) return;
  setAmbiance(state.match ? state.match.game : state.game);
  renderSide();
  if (!state.match) { renderedMatch = null; renderLobby(); return; }

  const m = state.match;
  const ui = UIS[m.game];
  if (renderedMatch !== m.n || stageKind !== 'match') {
    renderedMatch = m.n;
    stageKind = 'match';
    els.stage.innerHTML = '<div id="over" class="over" hidden></div><div id="game" class="game"></div>';
    els.stage.className = 'stage-match';
    ui.reset?.();
  }
  setBanner(m.game, m.seats.includes(me.pid) ? '' : 'SPECTATEUR');
  ui.render($('#game'), ctx());
  renderOver();
}

function renderOver() {
  const m = state.match;
  const box = $('#over');
  if (!m.over) { box.hidden = true; return; }
  const winners = m.view.winners || [];
  const iWin = winners.includes(me.pid);
  box.hidden = false;
  box.innerHTML = `
    <div class="over-title">${iWin ? 'VICTOIRE !' : 'FIN DE PARTIE'}</div>
    <div class="over-winners">${winners.map((w) => `<span class="winner"><img class="crown-s" src="${CROWN_URL}" alt="">${ctx().chip(w)}</span>`).join('')}</div>
    <div class="over-actions">
      <button class="btn btn-green" id="again">REVANCHE</button>
      <button class="btn btn-blue" id="lobby">CHANGER DE JEU</button>
    </div>`;
  $('#again').addEventListener('click', async () => {
    sfx.click();
    try { await api(`/api/rooms/${roomId}/start`, { key: me.key, match: m.n }); } catch (e) { sfx.error(); toast(upper(e.message)); }
  });
  $('#lobby').addEventListener('click', async () => {
    sfx.click();
    try { await api(`/api/rooms/${roomId}/lobby`, { key: me.key }); } catch (e) { toast(upper(e.message)); }
  });
  if (celebrated !== m.n) {
    celebrated = m.n;
    box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    if (iWin) { sfx.win(); confettiRain(2600); shake(2, 300); fx.flash('#ffcd75', 300); scene.pulse('win'); } else { sfx.good(); scene.pulse('over'); }
  }
}

function renderLobby() {
  const g = catalog.find((x) => x.id === state.game);
  if (!g) return;
  const opts = state.options[g.id] || {};
  const online = state.players.filter((p) => p.online).length;
  const enough = online >= g.min;
  const extra = online > g.max ? online - g.max : 0;
  stageKind = 'lobby';
  setBanner(g.id, playersLabel(g));
  els.stage.className = 'stage-lobby';
  els.stage.innerHTML = `
    <div class="lobby">
      <p class="lobby-pitch">${g.pitch}</p>
      ${g.options.length ? `<div class="opts">${g.options.map((o) => `
        <div class="opt">
          <span class="muted">${o.label}</span>
          <button class="btn btn-small btn-dark" data-opt="${o.key}" data-d="-1" aria-label="moins">-</button>
          <b>${optLabel(o, opts[o.key])}</b>
          <button class="btn btn-small btn-dark" data-opt="${o.key}" data-d="1" aria-label="plus">+</button>
        </div>`).join('')}</div>` : ''}
      <p class="lobby-count ${enough ? '' : 'warn'}">
        ${online} JOUEUR${online > 1 ? 'S' : ''} CONNECTÉ${online > 1 ? 'S' : ''}
        ${!enough ? ` · IL EN FAUT ${g.min}` : ''}${extra ? ` · ${extra} REGARDERA${extra > 1 ? 'NT' : ''}` : ''}
      </p>
      <div class="lobby-go">
        <button id="start" class="btn btn-big btn-green" ${enough ? '' : 'disabled'}>LANCER LA PARTIE</button>
        <button id="lobby-how" class="btn btn-yellow" type="button">COMMENT JOUER ? ▶</button>
      </div>
      <p class="muted tiny">PARTAGE LE LIEN : TES POTES ARRIVENT DIRECTEMENT ICI.</p>
      <h2 class="lobby-title">CHOISISSEZ UN JEU</h2>
      <div class="tiles lobby-tiles">
        ${catalog.map((x) => tileHtml(x, { active: x.id === g.id, pitch: false, rules: false })).join('')}
      </div>
    </div>`;

  dressTiles(els.stage);
  for (const b of $$('.lobby [data-game]')) {
    b.addEventListener('click', () => lobby({ game: b.dataset.game }));
  }
  for (const b of $$('.lobby [data-opt]')) {
    b.addEventListener('click', () => {
      const o = g.options.find((x) => x.key === b.dataset.opt);
      const v = opts[o.key] + Number(b.dataset.d) * (o.step || 1);
      if (v < o.min || v > o.max) return;
      lobby({ options: { [o.key]: v } });
    });
  }
  $('#start').addEventListener('click', async () => {
    sfx.unlock();
    try { await api(`/api/rooms/${roomId}/start`, { key: me.key }); } catch (e) { sfx.error(); toast(upper(e.message)); }
  });
  $('#lobby-how').addEventListener('click', () => { sfx.click(); openRules(g.id); });
}

async function lobby(change) {
  sfx.unlock();
  sfx.click();
  try { await api(`/api/rooms/${roomId}/lobby`, { key: me.key, ...change }); } catch (e) { sfx.error(); toast(upper(e.message)); }
}

function renderSide() {
  const m = state.match;
  const gameId = m ? m.game : state.game;
  const g = catalog.find((x) => x.id === gameId);
  els.rulesTitle.textContent = g ? `RÈGLES · ${g.name}` : 'RÈGLES';
  els.rules.innerHTML = g ? g.rules.map((r) => `<li>${r}</li>`).join('') : '';
  // ABANDONNER : les joueurs assis, ou n'importe qui si plus aucun joueur assis n'est là
  const seatedHere = m && state.players.some((p) => p.seated && p.online);
  els.stop.hidden = !m || m.over || (!m.seats.includes(me.pid) && seatedHere);

  els.count.textContent = `(${state.players.filter((p) => p.online).length})`;
  els.players.innerHTML = state.players.map((p) => {
    const wins = state.wins[p.id] || 0;
    const role = m ? (p.seated ? '' : '<span class="tag">SPECTATEUR</span>') : '';
    const mic = p.voice
      ? `<img class="mic" src="${p.voice === 'muted' ? SPEAKER_OFF_URL : SPEAKER_URL}" alt="${p.voice === 'muted' ? 'Micro coupé' : 'Dans le vocal'}" title="${p.voice === 'muted' ? 'MICRO COUPÉ' : 'DANS LE VOCAL'}">`
      : '';
    const talking = p.voice === 'on' && voice.isSpeaking(p.id) ? 'speaking' : '';
    return `<li class="player ${p.id === me.pid ? 'me' : ''} ${p.online ? '' : 'offline'} ${talking}" data-pid="${p.id}">
      <img class="avatar" src="${avatar(p.id)}" alt="">
      ${p.id === me.pid
        ? `<button class="p-name" type="button" title="Changer de pseudo">${esc(upper(p.name))} <em>(TOI)</em></button>`
        : `<span class="p-name">${esc(upper(p.name))}</span>`}
      <span class="p-side">${mic}${role}${wins ? `<span class="wins" title="Parties gagnées"><img src="${TROPHY_URL}" alt="">${wins}</span>` : ''}</span>
    </li>`;
  }).join('');
  $('.player.me .p-name', els.players)?.addEventListener('click', rename);
  renderVoice();
}

// ---------------------------------------------------------------------------
// Routage minimal : / (accueil), /s/CODE (salon), /regles/JEU (règles en vidéo), /scene/JEU (décor seul)
// ---------------------------------------------------------------------------
function route() {
  const query = new URLSearchParams(location.search);
  const m = (query.get('s') || '').match(/^([A-Za-z0-9]{6})$/);
  const rules = (query.get('regles') || '').match(/^([a-z]+)$/);
  if (!m && !rules && !location.pathname.startsWith('/scene/') && hasWebGL) { location.replace('/'); return; }
  const vitrine = location.pathname.match(/^\/scene\/([a-z]+)\/?$/);
  if (es && (!m || m[1].toUpperCase() !== roomId)) { es.close(); es = null; voice.leave({ quiet: true }); }
  state = null; renderedMatch = null; celebrated = null; stageKind = null;
  document.body.classList.toggle('vitrine', !!vitrine);
  if (!rules) closeRules({ silent: true });
  if (m) { openRoom(m[1].toUpperCase()); return; }
  document.title = 'PIXEL TABLE';
  $('#vitrine-hud').hidden = !vitrine;
  if (vitrine) {
    // décor seul, plein écran : pour le plaisir des yeux
    const id = catalog.some((g) => g.id === vitrine[1]) || vitrine[1] === 'home' ? vitrine[1] : 'home';
    setAmbiance(id);
    show(null);
    $('#vitrine-name').textContent = catalog.find((g) => g.id === id)?.name || 'PIXEL TABLE';
    return;
  }
  setAmbiance('home');
  show('home');
  if (rules) {
    const q = new URLSearchParams(location.search);
    const id = catalog.some((g) => g.id === rules[1]) ? rules[1] : catalog[0]?.id;
    if (id) {
      openRules(id, {
        chapter: Number(q.get('ch')) || 0,
        shot: q.has('shot') ? Number(q.get('shot')) : null,
        paused: q.get('pause') === '1',
        onClose: () => { if (window.opener || history.length <= 1) window.close(); location.href = '/'; },
      });
    }
  }
}
addEventListener('popstate', route);
const hasWebGL = !!document.createElement('canvas').getContext('webgl2');
for (const a of $$('[data-home]')) a.addEventListener('click', (e) => { e.preventDefault(); history.pushState(null, '', '/'); route(); });
// en vitrine : flèches pour passer d'un décor à l'autre
addEventListener('keydown', (e) => {
  if (!document.body.classList.contains('vitrine') || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return;
  const ids = ['home', ...catalog.map((g) => g.id)];
  const i = ids.indexOf(ambiance);
  const next = ids[(i + (e.key === 'ArrowRight' ? 1 : ids.length - 1)) % ids.length];
  history.replaceState(null, '', '/scene/' + next);
  route();
});

(async () => {
  applyTheme('home');
  catalog = await fetch('/api/games').then((r) => r.json()).catch(() => []);
  initRules({
    catalog,
    uis: UIS,
    // à la fermeture des règles, la page retrouve son thème et son décor
    restore: () => { applyTheme(ambiance || 'home'); scene.set(ambiance || 'home'); if (state) render(); },
  });
  renderHome();
  route();
  // les thèmes des autres jeux (cadres, cartes illustrées) se préparent en tâche de fond : les tuiles s'habillent
  const idle = window.requestIdleCallback || ((f) => setTimeout(f, 60));
  const todo = catalog.map((g) => g.id);
  const nextTheme = () => { const id = todo.shift(); if (!id) return; ensureTheme(id); idle(nextTheme); };
  idle(nextTheme);
})();
