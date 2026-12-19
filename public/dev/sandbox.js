/* BAC À SABLE du moteur et du design system. Paramètres d'adresse, pour les captures et les mesures :
   ?ui=0 (scène seule), ?q=lite|full, ?calme=1 (mouvement réduit), ?etat=des|fin|suspense|vide, ?feutre=bordeaux */
import { installSkin } from '../ui/skin.js';
import { applyScale } from '../engine/scale.js';
import { hasWebGL } from '../engine/engine.js';
import { readQuality } from '../engine/quality.js';
import { defaultLook, decodeLook, COMBINATIONS } from '../engine/look.js';
import { portrait } from '../engine/props/avatar.js';
import { Vector3 } from '../vendor/three.js';
import { el, button, choice, playerChip, Hand, message, confirmDialog, pin } from '../ui/components.js';
import { createDemo, faceOf } from './scene.js';

installSkin();
applyScale();
const q = new URLSearchParams(location.search);
const $ = (s) => document.querySelector(s);
const drawer = $('#tiroir'); const open = $('#ouvrir'); const stage = $('#stage');
const say = (t) => { $('#annonce').textContent = t; };

const PLAYERS = [
  { name: 'Toi', look: decodeLook('1-4-1-3-1') }, { name: 'Léa', look: decodeLook('0-2-3-1-0') },
  { name: 'Maximilien', look: decodeLook('2-1-4-4-2') }, { name: 'Zoé', look: decodeLook('0-7-7-2-3') },
];
// --- état imité du serveur : la scène et l'interface ne font que le lire ---
const state = { turn: 0, hand: [], others: {}, trick: [], dice: [4, 4, 2, 6, 1], scores: [12, 9, 21, 5], round: 0 };

function start() {
  const wide = () => innerWidth >= 900;
  const isOpen = () => !drawer.hidden;
  const demo = createDemo(stage, {
    looks: PLAYERS.map((p) => p.look), quality: q.get('q') || undefined,
    free: () => (wide() && isOpen() ? drawer.offsetWidth + 10 : 0),
    onQuality: (t) => message(t === 'lite' ? 'Mode lite activé : images trop lentes' : 'Mode complet'),
    onLost: () => message('Affichage 3D interrompu, reprise en cours…', 6000),
  });
  const { engine } = demo;
  window.demo = demo;
  window.__engineStats = () => engine.stats();

  const hand = new Hand({ onPlay: play });
  $('#main').append(hand.root);

  function cards() {
    const out = [];
    for (const [s, list] of Object.entries(state.others)) list.forEach((c, k) => out.push({ ...c, seat: Number(s), k, n: list.length }));
    state.trick.forEach((c, k) => out.push({ ...c, trick: true, k }));
    return out;
  }
  function sync(opts) {
    hand.sync(state.hand.map((v) => ({ id: v, pix: faceOf(v), label: `Carte ${v}`, playable: state.turn === 0 })));
    demo.setTurn(state.turn);
    paintPlayers();
    return demo.sync(cards(), opts);
  }
  function deal({ instant = false } = {}) {
    state.round++;
    const r = state.round;
    const deck = Array.from({ length: 21 }, (_, i) => ((i * 8 + r * 5) % 21) + 1);
    demo.hideDice();
    state.turn = 0; state.trick = []; state.hand = deck.splice(0, 5).sort((a, b) => a - b);
    for (const s of [1, 2, 3]) state.others[s] = deck.splice(0, 3).map((value, k) => ({ id: `${r}:${s}:${k}`, value, up: false, delay: instant ? 0 : (k * 3 + s) * 90 }));
    say('Distribution : 5 cartes en main.');
    return sync({ instant });
  }
  async function play(v) {
    if (state.turn !== 0) return;
    state.hand = state.hand.filter((x) => x !== v);
    state.trick.push({ id: `moi:${state.round}:${v}`, seat: 0, value: v, up: true });
    state.turn = 1;
    say(`Tu joues ${v}.`);
    await sync();
    for (const s of [1, 2, 3]) {
      const c = state.others[s].shift();
      if (c) state.trick.push({ ...c, seat: s, up: true, delay: 0 }); // révélée : elle se retourne en vol
      state.turn = (s + 1) % 4;
      await sync();
    }
    const best = [...state.trick].sort((a, b) => b.value - a.value)[0];
    if (best) { state.scores[best.seat]++; demo.seats[best.seat].stack.set(demo.seats[best.seat].stack.count + 1, engine.anim); message(`${PLAYERS[best.seat].name} ${best.seat ? 'prend' : 'prends'} le pli`); }
    await engine.anim.wait(700);
    state.trick = [];
    state.hand.length ? await sync() : await deal();
  }
  async function roll() {
    state.trick = []; state.others = {}; await sync({ instant: true });
    await demo.roll(state.dice, { seed: `${state.round}:${state.dice.join()}`, seat: state.turn });
    say(`Dés : ${state.dice.join(', ')}.`);
  }
  async function suspense() {
    await demo.lamp.dimTo(0.4, 500);
    await engine.anim.wait(700);
    for (const s of [1, 2, 3]) state.others[s] = (state.others[s] || []).map((c) => ({ ...c, up: true, delay: s * 60 }));
    demo.lamp.dimTo(1.35, 120).then(() => demo.lamp.dimTo(1, 500));
    await sync();
  }
  function celebrate() { demo.confetti.burst(new Vector3(0, 2.4, 0), { seed: state.round }); message('Léa gagne la partie !', 3200); }

  // --- interface ---
  const players = el('div', { class: 'tiroir-joueurs', style: 'display:grid;gap:var(--u)' });
  const paintPlayers = () => players.replaceChildren(...PLAYERS.map((p, i) => playerChip({ ...p, score: state.scores[i], active: state.turn === i, online: i !== 3, state: state.turn === i ? 'À son tour' : 'En attente' })));
  const dieSelect = (i) => el('select', { class: 'champ', 'aria-label': `Valeur du dé ${i + 1}`, onchange: (e) => { state.dice[i] = Number(e.target.value); } }, [1, 2, 3, 4, 5, 6].map((v) => el('option', { value: String(v), selected: state.dice[i] === v }, String(v))));
  const coin = el('button', { class: 'jeton', type: 'button', 'aria-label': 'Copier le lien', title: 'Copier le lien', onclick: () => { coin.classList.add('fait'); message('Lien copié'); setTimeout(() => coin.classList.remove('fait'), 1600); } });
  const opts = engine.pipeline.opts;
  const toggle = (label, get, set) => { const b = button(label, () => { set(!get()); b.setAttribute('aria-pressed', String(get())); engine.invalidate(); }, { kind: 'nuit', 'aria-pressed': String(get()) }); return b; };
  const section = (title, ...c) => el('section', {}, el('h2', { text: title }), ...c);
  const stats = el('p', { class: 'etat-moteur' });

  const setCalm = (v) => { engine.setReduced(v); document.body.classList.toggle('calme', v); };
  drawer.append(
    el('div', { class: 'rangee', style: 'justify-content:space-between' }, el('h2', { text: 'Réglages' }), button('Fermer', () => setOpen(false), { kind: 'nuit' })), stats,
    el('div', { class: 'tiroir-corps', tabindex: '0', 'aria-label': 'Réglages' },
      section('Scène',
        el('div', { class: 'rangee' }, button('Distribuer', () => deal(), { kind: 'laiton' }), button('Tour suivant', () => { state.turn = (state.turn + 1) % 4; sync(); })),
        el('div', { class: 'rangee' }, button('Suspense', suspense, { kind: 'rouge' }), button('Fin de partie', celebrate)),
        el('p', { class: 'discret', text: 'Valeurs imposées, comme le ferait le serveur :' }),
        el('div', { class: 'des' }, [0, 1, 2, 3, 4].map(dieSelect)), button('Lancer les dés', roll, { kind: 'laiton' }),
        choice('Feutrine', [['vert', 'Vert'], ['bordeaux', 'Bordeaux'], ['nuit', 'Nuit']], q.get('feutre') || 'vert', demo.setFelt)),
      section('Rendu',
        choice('Qualité', [['auto', 'Auto'], ['full', 'Complet'], ['lite', 'Lite']], q.get('q') || readQuality(), (v) => engine.quality.set(v)),
        toggle('Mouvement réduit', () => engine.reduced, setCalm),
        el('div', { class: 'choix' },
          toggle('Contours', () => opts.outline, (v) => { opts.outline = v; }), toggle('Bloom', () => opts.bloom > 0, (v) => { opts.bloom = v ? 0.6 : 0; }),
          toggle('Tilt-shift', () => opts.tilt > 0, (v) => { opts.tilt = v ? 1.1 : 0; }), toggle('Palette', () => opts.quantize, (v) => { opts.quantize = v; }))),
      section('Joueurs', players, el('div', { class: 'rangee' }, Array.from({ length: 12 }, (_, i) => el('img', { src: portrait(defaultLook(`p${i}`)).toURL(), alt: '', width: 40, height: 40, style: 'image-rendering:pixelated' }))), el('p', { class: 'discret', text: `${COMBINATIONS.toLocaleString('fr-FR')} avatars possibles, par combinaison.` })),
      section('Boutons', el('div', { class: 'rangee' }, button('Laiton', () => {}, { kind: 'laiton' }), button('Bois', () => {}), button('Nuit', () => {}, { kind: 'nuit' }), button('Rouge', () => {}, { kind: 'rouge' }), button('Inactif', () => {}, { disabled: true })),
        button('Lancer la partie', () => {}, { kind: 'laiton', big: true }),
        el('div', { class: 'rangee' }, coin, el('span', { text: 'Copier le lien d’invitation' }))),
      section('Saisie et supports',
        el('label', { class: 'etiquette' }, 'Pseudo', el('input', { class: 'champ', placeholder: 'Ton pseudo', maxlength: '16', autocomplete: 'off' })),
        el('div', { class: 'ardoise', text: 'Éléphant, 3' }),
        el('div', { class: 'papier' }, el('h3', { text: 'But du jeu' }), el('p', { text: 'Annonce tes plis, puis fais exactement ce nombre. Chaque pli d’écart coûte une vie.' })),
        el('div', { class: 'rangee' }, el('span', { class: 'plaque', text: 'Tarot africain' }), el('span', { class: 'connexion', text: 'Connecté' }), el('span', { class: 'connexion', 'data-etat': 'attente', text: 'Reconnexion…' }), el('span', { class: 'connexion', 'data-etat': 'coupee', text: 'Hors ligne' })),
        button('Ouvrir un dialogue', async () => { if (await confirmDialog({ title: 'Abandonner la partie ?', text: 'Tout le monde revient au salon.', yes: 'Abandonner', no: 'Rester', kind: 'rouge' })) message('Partie abandonnée'); }))));
  const tag = el('div', { class: 'bulle' }, el('span', { class: 'plaque', text: PLAYERS[2].name }));
  stage.append(tag);
  pin(demo.place, tag, demo.seats[2].pos.clone().setY(4.75));

  function setOpen(v, { focus = true } = {}) {
    drawer.hidden = !v; open.hidden = v; open.setAttribute('aria-expanded', String(v));
    document.body.classList.toggle('plein', !v);
    engine.resize();
    if (focus) (v ? drawer.querySelector('button') : open).focus();
  }
  open.addEventListener('click', () => setOpen(true));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && isOpen() && !document.querySelector('dialog[open]')) setOpen(false); });
  setInterval(() => { const s = engine.stats(); stats.textContent = `${s.qualité === 'lite' ? 'Lite' : 'Complet'} · ${s.fps ?? '–'} i/s · ${s.cpuMs} ms · ${s.appels} appels · ${s.texels}`; }, 500);

  const bare = q.get('ui') === '0';
  setOpen(!bare && wide() && q.get('tiroir') !== '0' || q.get('tiroir') === '1', { focus: false });
  if (bare) { open.hidden = true; document.querySelector('.entete').hidden = true; $('#main').hidden = true; }
  if (q.get('calme') === '1') setCalm(true);
  if (q.get('feutre')) demo.setFelt(q.get('feutre'));
  const scenes = {
    vide: () => {}, des: async () => { await sync({ instant: true }); demo.roll(state.dice, { seat: 0 }); engine.anim.flush(); state.turn = 2; demo.setTurn(2); },
    fin: async () => { await deal({ instant: true }); demo.confetti.burst(new Vector3(0, 2.4, 0), { seed: 3 }); await engine.anim.wait(750); },
    suspense: async () => { await deal({ instant: true }); await demo.lamp.dimTo(0.4, 0); },
    vol: async () => { deal(); await engine.anim.wait(620); }, lancer: async () => { await sync({ instant: true }); demo.roll(state.dice, { seat: 0 }); await engine.anim.wait(430); },
    table: async () => { await deal({ instant: true }); state.trick = [{ id: 'a', seat: 1, value: 21, up: true }, { id: 'b', seat: 2, value: 8, up: true }]; state.turn = 3; state.hand = [2, 5, 11, 14, 20]; await sync({ instant: true }); await demo.setTurn(3); },
  };
  Promise.resolve((scenes[q.get('etat')] || (() => deal()))()).then(() => (['fin', 'vol', 'lancer'].includes(q.get('etat')) ? null : engine.anim.idle())).then(() => document.fonts.ready).then(() => { window.ready = true; });
}
if (hasWebGL()) start();
else { drawer.hidden = true; open.hidden = true; stage.append(el('p', { class: 'panneau', style: 'margin:20vh auto;max-width:28rem', text: 'Ce navigateur n’affiche pas la 3D (WebGL 2). Les jeux restent jouables dans leur version simple.' })); window.ready = true; }
