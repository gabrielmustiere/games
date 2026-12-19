/* PIXEL TABLE — aiguillage : la salle (/), un salon (/s/CODE), les règles (/regles/JEU).
   Un seul moteur vit d'un écran à l'autre ; la caméra fait la transition. */
import { installSkin } from '../ui/skin.js';
import { el, button, confirmDialog } from '../ui/components.js';
import { Engine, hasWebGL } from '../engine/engine.js';
import { loadGame, isReady } from '../games/registry.js';
import { Match } from './match.js';
import { openRules } from './rules.js';
import { Hall } from './hall.js';
import { TablePlace } from './table.js';
import { Lobby } from './lobby.js';
import { renderHome } from './home.js';
import { RoomLink } from './link.js';
import { askProfile } from './profile.js';
import { openSettings, applyMotion } from './settings.js';
import { openPeople } from './people.js';
import { voice } from './voice.js';
import { $, api, me, sfx, toast } from './core.js';

installSkin();
const ui = $('#ui'); const stage = $('#stage');
let engine; let hall; let games = [];
let leave = () => {}; // quitte l'écran en cours
let seq = 0; let state = null; // dernier état affiché
let visit = 0; // chaque changement d'écran annule les attentes du précédent

const fail = (e) => { sfx.error(); toast(e.message); };
const go = (path) => { history.pushState(null, '', path); route(); };

// --- la salle ---------------------------------------------------------------
function ensureHall() {
  hall ??= new Hall(engine, games, { pads: () => ({ top: $('.bandeau', ui)?.offsetHeight ?? 64, bottom: $('.rejoindre', ui)?.offsetHeight ?? 64 }) });
  return hall;
}
function showHome() {
  document.title = 'Pixel Table';
  ui.className = 'ecran-accueil';
  ensureHall();
  const off = renderHome(ui, {
    hall, games,
    onPlay: (id, i) => play(id, i),
    onRules: (id) => go(`/regles/${id}`),
    onJoin: (code) => { if (!/^[A-Z0-9]{6}$/.test(code)) { fail(new Error('Le code fait 6 caractères')); $('.code', ui)?.focus(); } else go(`/s/${code}`); },
    onProfile: async () => { ui.classList.add('cache'); const ok = await askProfile(engine, document.body); ui.classList.remove('cache'); if (ok) { off(); leave = () => {}; leave = showHome(); } $('.profil-btn', ui)?.focus(); },
    onSettings: () => openSettings(engine),
  });
  if (engine.place !== hall) engine.show(hall); else engine.relayout();
  hall.onArrange?.();
  return off;
}
/** Un clic sur une table : on ouvre le salon pendant que la caméra plonge */
async function play(id, i) {
  sfx.whoosh();
  const my = ++visit;
  const room = api('/api/rooms', { game: id }).catch((e) => e);
  const place = new TablePlace(engine, id);
  // cadrage d'arrivée : celui du salon, panneau compris
  place.insets = lobbyInsets();
  await hall.dive(i, place.view());
  const r = await room;
  if (my !== visit) { place.dispose(); return; }
  if (r instanceof Error) { place.dispose(); fail(r); await hall.dive(i, place.view(), { back: true }); hall.rest(); leave(); leave = showHome(); ui.classList.remove('part'); return; }
  leave(); leave = () => {};
  history.pushState(null, '', `/s/${r.id}`);
  engine.show(place); place.reveal(); hall.rest();
  enterRoom(r.id, { place, fresh: true });
}
const lobbyInsets = () => (innerWidth >= 900 ? { right: 420, bottom: 0, top: 48, left: 0 } : innerHeight < 520 ? { right: Math.round(innerWidth * 0.5), bottom: 0, top: 20, left: 0 } : { right: 0, bottom: Math.round(innerHeight * 0.5), top: 60, left: 0 });

// --- un salon ----------------------------------------------------------------
async function enterRoom(id, { place = null, fresh = false } = {}) {
  const my = ++visit;
  document.title = `Pixel Table · ${id}`;
  ui.className = 'ecran-salon'; ui.replaceChildren();
  const room = { id, place, lobby: null, game: null, state: null };
  let drawer = null; let dead = false;
  leave = () => { dead = true; room.link?.close(); room.lobby?.dispose(); room.game?.dispose(); drawer?.close(); voice.leave({ quiet: true }); bar.remove(); over?.remove(); if (room.place) { const p = room.place; setTimeout(() => p.dispose()); } };
  let over = null;
  const status = el('span', { class: 'connexion', role: 'status', 'data-etat': 'attente', text: 'Connexion…' });
  const bar = el('header', { class: 'barre' }, button('La salle', () => leaveRoom(), { kind: 'nuit', 'aria-label': 'Retour à la salle' }), status, el('div', { class: 'outils' }));
  ui.append(bar);

  if (!fresh) {
    const check = await fetch(`/api/rooms/${id}`).catch(() => null);
    if (my !== visit) return;
    if (check?.status === 404) { lost(); return; }
  }
  if (!me.name) { bar.hidden = true; await askProfile(engine, document.body); bar.hidden = false; if (my !== visit) return; if (room.place) engine.show(room.place); }

  async function leaveRoom() {
    const s = room.state; const playing = s?.match && !s.match.over && s.match.seats.includes(me.pid);
    if (playing && !(await confirmDialog({ title: 'Quitter la table ?', text: 'La partie continue. Tu peux revenir avec le même lien.', yes: 'Quitter', no: 'Rester' }))) return;
    const game = room.place && !engine.reduced ? hall?.index(room.place.gameId) ?? -1 : -1; const view = room.place?.view();
    ensureHall();
    history.pushState(null, '', '/');
    leave(); leave = () => {}; const now = ++visit;
    ui.replaceChildren(); sfx.whoosh();
    leave = showHome();
    if (game >= 0) { ui.classList.add('part'); await hall.dive(game, view, { back: true, ms: 620 }); if (now === visit) ui.classList.remove('part'); hall.rest(); engine.relayout(); }
  }
  const act = (path, body = {}) => api(`/api/rooms/${id}/${path}`, { key: me.key, ...body });
  const profile = async () => { ui.classList.add('cache'); const p = await askProfile(engine, document.body); ui.classList.remove('cache'); if (p) act('rename', p).catch(fail); };
  const people = () => { drawer = openPeople(() => room.state, { id, onSettings: () => openSettings(engine), onProfile: profile, canStop: (s) => s.match && !s.match.over && (s.match.seats.includes(me.pid) || !s.players.some((p) => p.seated && p.online)), onStop: async () => { if (await confirmDialog({ title: 'Abandonner la partie ?', text: 'Elle s’arrête pour tout le monde, retour au salon.', yes: 'Abandonner', no: 'Continuer', kind: 'rouge' })) act('stop', { match: room.state.match?.n }).catch(fail); } }); };
  const nameOf = (pid) => room.state?.players.find((p) => p.id === pid)?.name || 'Quelqu’un';
  voice.init({ nameOf, onChange: (what, pid) => { if (dead) return; if (what === 'speaking') { for (const n of document.querySelectorAll(`[data-pid="${pid}"]`)) n.classList.toggle('parle', voice.isSpeaking(pid)); return; } if (room.state) refresh(); } });
  const rules = (g) => window.open(`/regles/${g}`, '_blank', 'noopener');

  function refresh() { if (room.lobby) room.lobby.update(room.state); if (drawer?.open) drawer.paint(); }
  function tools(s) {
    $('.outils', bar).replaceChildren(...[s.match && button('Règles', () => rules(s.match.game), { kind: 'nuit' }), s.match ? button('Salon', people, { kind: 'nuit' }) : button('Réglages', () => openSettings(engine), { kind: 'nuit' })].filter(Boolean));
  }
  async function onState(s, events, first) {
    room.state = state = s; seq = s.seq;
    // « stop » est aussi un coup de certains jeux : c'est le salon qui arrête tout quand il ne reste plus de partie
    for (const e of events) { if (e.type === 'start' && e.by !== me.pid) { toast(`${nameOf(e.by)} lance la partie`); sfx.coin(); } if (e.type === 'stop' && !s.match) { toast(`${nameOf(e.by)} arrête la partie`); sfx.leave(); } }
    const g = s.match ? s.match.game : s.game;
    // jeu pas encore porté : l'ancienne page prend le relais le temps de la partie
    if (s.match && !isReady(g)) { dead = true; room.link.close(); location.replace(`/ancien.html?s=${id}`); return; }
    if (!room.place) { room.place = new TablePlace(engine, g); room.place.insets = lobbyInsets(); engine.show(room.place); room.place.reveal(); }
    if (room.mode !== !!s.match || first) { room.mode = !!s.match; tools(s); }
    if (s.match) {
      room.lobby?.dispose(); room.lobby = null;
      // une revanche est une nouvelle partie : on repart d'une table nette
      if (room.game && room.game.n !== s.match.n) { room.game.dispose(); room.game = null; }
      if (!room.game) {
        if (room.loading) return; // l'état le plus récent sera pris à l'arrivée du module
        room.loading = true;
        let module; try { module = await loadGame(g); } catch { room.loading = false; fail(new Error('Le jeu n’a pas pu se charger. Recharge la page.')); return; }
        room.loading = false;
        const now = room.state; if (dead || !now.match) { if (!dead) onState(now, [], false); return; }
        await room.place.setGame(g); if (dead) return;
        room.game = new Match(ui, { place: room.place, module, on: { act: (action) => act('act', { match: room.state.match.n, action }).then(() => true, (e) => { fail(e); return false; }), again: () => act('start', { match: room.state.match.n }).catch(fail), lobby: () => act('lobby').catch(fail) } });
        room.game.n = room.state.match.n; room.game.update(room.state, room.late || events, { first: first || !!room.state.match.over });
        room.late = null; if (drawer?.open) drawer.paint(); return;
      }
      room.game.update(s, events);
    }
    if (!s.match) {
      if (room.game) { room.game.dispose(); room.game = null; }
      if (!room.lobby) {
        room.lobby = new Lobby(ui, { id, games, place: room.place, on: {
          option: (k, v) => act('lobby', { options: { [k]: v } }).catch(fail), game: (x) => { sfx.card(); act('lobby', { game: x }).catch(fail); },
          start: () => act('start').catch(fail), rules, profile,
        } });
        room.lobby.update(s);
        if (first) room.lobby.panel.focus({ preventScroll: true });
        return;
      }
    }
    refresh();
  }
  room.link = new RoomLink(id, {
    state: (s, events, first) => { if (!dead) onState(s, events, first); },
    hello: (d) => voice.connected(id, d.cid), signal: (d) => voice.onSignal(d), voiceLeave: (d) => voice.onLeave(d),
    join: (d) => { toast(`${d.name} arrive`); sfx.join(); }, leave: (d) => { toast(`${d.name} est parti`); sfx.leave(); },
    conn: (c) => { status.dataset.etat = c; status.textContent = { ok: 'Connecté', attente: 'Reconnexion…', coupee: 'Hors ligne : tes actions attendront' }[c]; },
    lost: () => { leave(); leave = () => {}; lost(); },
  });
  room.link.open();
}

// --- salon introuvable ---------------------------------------------------------
function lost() {
  const my = ++visit; ensureHall(); if (engine.place !== hall) engine.show(hall);
  ui.className = 'ecran-perdu';
  const box = el('section', { class: 'panneau perdu', role: 'alert', tabindex: '-1' }, el('h1', { text: 'Table introuvable' }), el('p', { text: 'Ce salon n’existe pas, ou il a été rangé après une longue absence.' }), el('div', { class: 'actions' }, button('Retour à la salle', () => go('/'), { kind: 'laiton' })));
  ui.replaceChildren(box); box.focus();
  leave = () => box.remove(); void my;
}

// --- une table seule, pour le plaisir des yeux (/scene/JEU, flèches pour changer) ---
function showcase(id) {
  ui.className = 'ecran-scene'; ui.replaceChildren(el('header', { class: 'barre' }, button('La salle', () => go('/'), { kind: 'nuit' }), el('h1', { class: 'plaque', text: games.find((g) => g.id === id).name })));
  const place = new TablePlace(engine, id); place.insets.top = 40;
  engine.show(place); place.reveal();
  const key = (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) go(`/scene/${games[(games.findIndex((g) => g.id === id) + d + games.length) % games.length].id}`); };
  addEventListener('keydown', key);
  return () => { removeEventListener('keydown', key); place.dispose(); };
}

// --- aiguillage ------------------------------------------------------------------
/** Renvoie une promesse quand l'écran a besoin de charger quelque chose */
function route() {
  const { pathname } = location;
  const room = pathname.match(/^\/s\/([A-Za-z0-9]{6})\/?$/); const rules = pathname.match(/^\/regles(?:\/([a-z]+))?\/?$/);
  if (rules) {
    const g = games.find((x) => x.id === rules[1]) || games[0];
    if (!isReady(g.id)) { location.replace(`/ancien.html?regles=${g.id}`); return; }
    const my = ++visit; leave(); leave = () => {}; ui.className = 'ecran-regles'; document.title = `${g.name} : les règles · Pixel Table`;
    // ouvertes dans un nouvel onglet depuis un salon : fermer l'onglet ramène à la partie
    return openRules(engine, ui, g, { onClose: () => { if (history.length <= 1) window.close(); go('/'); } }).then((h) => { if (my !== visit) h.close(); else leave = () => h.close(); });
  }
  const scene = pathname.match(/^\/scene\/([a-z]+)\/?$/);
  visit++; leave(); leave = () => {};
  if (scene && games.some((g) => g.id === scene[1])) { leave = showcase(scene[1]); return; }
  if (room) enterRoom(room[1].toUpperCase()); else leave = showHome();
}
addEventListener('popstate', route);
addEventListener('keydown', (e) => {
  if (e.key.toLowerCase() !== 'm' || e.ctrlKey || e.metaKey || e.altKey || !voice.active || e.target.closest?.('input, textarea')) return;
  voice.toggleMute();
});

(async () => {
  if (!hasWebGL()) { location.replace(`/ancien.html${location.pathname.startsWith('/s/') ? `?s=${location.pathname.slice(3, 9)}` : ''}`); return; }
  engine = new Engine(stage, { onQuality: (t) => { if (t === 'lite') toast('Image allégée pour rester fluide'); }, onLost: () => toast('L’affichage se relance…', 4000) });
  applyMotion(engine);
  window.__engineStats = () => engine.stats();
  window.pixeltable = { engine, get hall() { return hall; }, get seq() { return seq; }, get state() { return state; } }; // pour les contrôles automatiques
  const r = await fetch('/api/games').then((x) => x.json()).catch(() => null);
  if (!r) { ui.replaceChildren(el('section', { class: 'panneau perdu', role: 'alert' }, el('h1', { text: 'La salle est fermée' }), el('p', { text: 'Le serveur ne répond pas. Vérifie ta connexion, puis réessaie.' }), button('Réessayer', () => location.reload(), { kind: 'laiton' }))); return; }
  games = r;
  await document.fonts.ready;
  await route();
  window.ready = true;
})();
