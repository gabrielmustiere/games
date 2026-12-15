/* PIXEL TABLE — règles en vidéo.
   Le serveur fournit, pour chaque jeu, un scénario joué avec le vrai moteur (GET /api/demos/<jeu>) :
   des chapitres, et dans chaque chapitre des « plans » = ce que voit un joueur à un instant donné.
   Ce lecteur rejoue ces plans dans la vraie interface du jeu (une instance privée du module, chargée
   avec ?demo pour ne pas mélanger son état avec la partie en cours), cadre la zone utile comme une
   caméra, déplace un pointeur qui clique pour de vrai, et affiche la légende. */
import { $, $$, esc, upper, avatar, CROWN_URL } from './core.js';
import fx from './fx.js';
import { scene, thumbnail } from './scene.js';
import { applyTheme } from './theme.js';
import { spr, outline, scaled } from './pix.js';

// largeur de l'écran virtuel où le jeu est rendu : étroit sur téléphone (le jeu y prend sa mise en page mobile)
const screenWidth = () => (innerWidth < 720 ? 400 : 760);
let cfg = { catalog: [], restore: () => {} };
const demos = new Map();
const mods = new Map();
let V = null; // lecteur ouvert

export function initRules(o) { cfg = { ...cfg, ...o }; }

const loadDemo = (id) => {
  if (!demos.has(id)) demos.set(id, fetch(`/api/demos/${id}`).then((r) => (r.ok ? r.json() : null)).catch(() => null));
  return demos.get(id);
};
// instance privée de l'interface du jeu : son état local (sélections, animations déjà jouées…) reste à part
const loadUi = (id) => {
  if (!mods.has(id)) mods.set(id, import(`./${id}.js?demo`).then((m) => m.default));
  return mods.get(id);
};

let POINTER = null;
const pointerUrl = () => (POINTER ||= scaled(outline(spr([
  '...ww.......',
  '..wllw......',
  '..wllw......',
  '..wllw......',
  '..wllwww....',
  '..wllwllww..',
  'wwwllwllwlw.',
  'wllwllllllw.',
  'wllllllllld.',
  '.wllllllldd.',
  '..wlllllldd.',
  '..wllllldd..',
  '...wddddd...',
], { w: '#f4f4f4', l: '#fff3d4', d: '#cfc6b0' }), '#0b0d18'), 3).toDataURL());

const silent = new Proxy({}, { get: (_, k) => (k === 'muted' ? true : () => {}) });
const mmss = (ms) => `${Math.floor(ms / 60000)}:${String(Math.round(ms / 1000) % 60).padStart(2, '0')}`;
const duration = (shot) => (shot.ms || Math.max(2600, Math.min(6800, 1700 + shot.caption.length * 42))) + (shot.click ? 700 : 0);

// ---------------------------------------------------------------------------
// Ouverture / fermeture
// ---------------------------------------------------------------------------
export async function openRules(id, { chapter = 0, shot = null, paused = false, onClose = null } = {}) {
  const meta = cfg.catalog.find((g) => g.id === id);
  if (!meta) return;
  closeRules({ silent: true });
  const root = $('#rules-view');
  // toute la page prend le thème du jeu expliqué (un seul thème de jeu actif à la fois) ; restauré à la fermeture
  applyTheme(id);
  root.hidden = false;
  document.body.classList.add('rules-open');
  scene.set(id);
  root.innerHTML = `
    <div class="rv-shell panel" role="dialog" aria-modal="true" aria-label="Règles de ${esc(meta.name)}">
      <header class="rv-head">
        <canvas class="rv-cover" aria-hidden="true"></canvas>
        <div class="rv-title"><b>${esc(meta.name)}</b><span>RÈGLES EN VIDÉO<i> · ${meta.min === meta.max ? meta.min : `${meta.min}-${meta.max}`} JOUEURS</i></span></div>
        <button class="btn btn-small btn-red rv-close" type="button">FERMER ✕</button>
      </header>
      <div class="rv-body">
        <nav class="rv-chapters" aria-label="Chapitres"></nav>
        <section class="rv-main">
          <div class="rv-video">
            <div class="rv-viewport">
              <div class="rv-screen" style="width:${screenWidth()}px">
                <div class="panel table rv-table"><div class="over rv-over" hidden></div><div class="game rv-game"></div></div>
                <div class="rv-marks" aria-hidden="true"></div>
              </div>
              <div class="rv-pointer" aria-hidden="true" style="background-image:url(${pointerUrl()})"></div>
              <div class="rv-toast" aria-hidden="true"></div>
              <div class="rv-card" aria-hidden="true"></div>
              <div class="rv-loading">CHARGEMENT…</div>
            </div>
            <div class="rv-caption"><p aria-live="polite"></p></div>
            <div class="rv-bar" aria-hidden="true"></div>
            <div class="rv-controls">
              <button class="btn btn-small btn-dark" data-rv="prev" type="button" title="Plan précédent (←)">◄◄</button>
              <button class="btn btn-small btn-green rv-play" data-rv="play" type="button" title="Lecture / pause (espace)">PAUSE</button>
              <button class="btn btn-small btn-dark" data-rv="next" type="button" title="Plan suivant (→)">►►</button>
              <span class="rv-count tiny"></span>
              <button class="btn btn-small btn-dark" data-rv="loop" type="button" aria-pressed="false" title="Rejouer ce chapitre en boucle">BOUCLE:OFF</button>
              <button class="btn btn-small btn-dark" data-rv="speed" type="button" title="Vitesse de lecture">×1</button>
            </div>
          </div>
          <div class="rv-text"></div>
          <div class="rv-memo" hidden></div>
        </section>
      </div>
    </div>`;

  const v = V = {
    id, meta, root, onClose, sw: screenWidth(),
    demo: null, ui: null,
    // animations réduites demandées par le système : la vidéo attend qu'on la lance, plan par plan
    ch: -1, si: 0, playing: !paused && !matchMedia('(prefers-reduced-motion: reduce)').matches, quiet: paused, loop: false, speed: 1,
    timers: [], cam: { x: 0, y: 0, s: 1 }, cur: null, memo: false,
    viewport: $('.rv-viewport', root), screen: $('.rv-screen', root), game: $('.rv-game', root), table: $('.rv-table', root),
    marks: $('.rv-marks', root), pointer: $('.rv-pointer', root), caption: $('.rv-caption p', root),
    thumb: null,
  };
  v.thumb = thumbnail($('.rv-cover', root), id, { fit: true, virtual: (w) => [w, Math.max(96, Math.round(w * 0.42))] });
  v.thumb.play(true);
  $('.rv-close', root).addEventListener('click', () => closeRules());
  root.addEventListener('click', onClick);
  addEventListener('keydown', onKey);
  addEventListener('resize', onResize);
  // un champ qui prend le focus ne doit pas faire défiler la fenêtre de la vidéo
  v.viewport.addEventListener('scroll', () => { v.viewport.scrollTop = 0; v.viewport.scrollLeft = 0; });
  $('.rv-close', root).focus({ preventScroll: true });

  const [demo, ui] = await Promise.all([loadDemo(id), loadUi(id).catch((e) => { console.error(e); return null; })]);
  if (V !== v) return; // fermé ou remplacé pendant le chargement
  v.demo = demo && ui && demo.chapters?.length ? demo : null;
  v.ui = ui;
  $('.rv-loading', root).remove();
  renderNav();
  renderMemo();
  if (!v.demo) { showMemo(true); return; }
  const ci = Math.max(0, Math.min(v.demo.chapters.length - 1, chapter));
  play(ci, Math.max(0, Math.min(v.demo.chapters[ci].shots.length - 1, shot ?? 0)), { instant: true });
}

export function closeRules({ silent = false } = {}) {
  if (!V) return;
  const v = V;
  V = null;
  v.timers.forEach(clearTimeout);
  v.thumb?.destroy();
  try { v.ui?.reset?.(); } catch { /* */ }
  removeEventListener('keydown', onKey);
  removeEventListener('resize', onResize);
  v.root.removeEventListener('click', onClick);
  v.root.hidden = true;
  v.root.innerHTML = '';
  document.body.classList.remove('rules-open');
  cfg.restore();
  if (!silent) v.onClose?.();
}

// ---------------------------------------------------------------------------
// Chapitres, mémo
// ---------------------------------------------------------------------------
function renderNav() {
  const v = V;
  const nav = $('.rv-chapters', v.root);
  const chapters = v.demo?.chapters || [];
  nav.innerHTML = chapters.map((c, i) => `
    <button class="rv-ch ${!v.memo && i === v.ch ? 'active' : ''} ${i < v.ch ? 'seen' : ''}" data-ch="${i}" type="button" ${!v.memo && i === v.ch ? 'aria-current="step"' : ''}>
      <i>${i + 1}</i><span>${esc(c.title)}</span><em>${mmss(c.shots.reduce((t, s) => t + duration(s), 0))}</em>
    </button>`).join('') + `<button class="rv-ch rv-ch-memo ${v.memo ? 'active' : ''}" data-ch="memo" type="button"><i>≡</i><span>MÉMO</span><em>TEXTE</em></button>`;
  nav.querySelector('.active')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

function renderMemo() {
  const v = V;
  const chapters = v.demo?.chapters || [];
  $('.rv-memo', v.root).innerHTML = `
    ${v.demo ? '' : '<p class="rv-soon">LA VIDÉO DE CE JEU ARRIVE BIENTÔT. VOICI SES RÈGLES :</p>'}
    <h3>EN BREF</h3>
    <ul class="rules-list">${v.meta.rules.map((r) => `<li>${r}</li>`).join('')}</ul>
    ${chapters.map((c, i) => `<h3><button class="rv-memo-go" data-ch="${i}" type="button" title="Voir la vidéo">▶</button> ${esc(c.title)}</h3>
      <ul class="rules-list">${c.lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>`).join('')}`;
}

function showMemo(on) {
  const v = V;
  v.memo = on;
  if (on) { clearTimers(); v.playing = false; }
  $('.rv-video', v.root).hidden = on;
  $('.rv-text', v.root).hidden = on;
  $('.rv-memo', v.root).hidden = !on;
  renderNav();
  syncControls();
}

// ---------------------------------------------------------------------------
// Rendu d'un plan dans la vraie interface du jeu
// ---------------------------------------------------------------------------
function ctxFor(shot) {
  const v = V;
  const { demo, id } = v;
  const off = new Set(shot.offline || []);
  const nameOf = (pid) => demo.players.find((p) => p.id === pid)?.name || '???';
  const me = shot.me || demo.me;
  const seats = demo.players.map((p) => p.id);
  const c = {
    state: { id: 'DEMO00', game: id, options: {}, wins: {}, players: demo.players.map((p) => ({ ...p, online: !off.has(p.id), seated: true, voice: null })) },
    match: { n: 1, game: id, seats, over: !!shot.over, view: shot.view },
    view: shot.view,
    me,
    seated: shot.seated !== false,
    name: (pid) => esc(upper(nameOf(pid))),
    online: (pid) => !off.has(pid),
    avatar: (pid) => avatar(pid, id),
    chip(pid, { you = true } = {}) {
      return `<img class="avatar" src="${avatar(pid, id)}" alt=""><span class="chip-name">${esc(upper(nameOf(pid)))}${you && pid === me ? ' <em>(TOI)</em>' : ''}</span>${off.has(pid) ? '<span class="off-tag" title="Hors ligne">ZZZ</span>' : ''}`;
    },
    act: async () => true, // rien ne part au serveur : le plan suivant montre le résultat
    sfx: silent,
    toast: (t) => stageToast(t),
    burstOn: (el, o) => { if (V === v && !v.quiet) fx.burstOn(el, o); },
    confettiRain: () => { if (V === v && !v.quiet) fx.rain('confetti', 900); },
    shake: () => shakeStage(),
    fx: { ...fx, shake: () => shakeStage() },
    scene,
    demo: true,
  };
  return c;
}

function draw(shot) {
  const v = V;
  v.cur = shot;
  try {
    v.ui.render(v.game, ctxFor(shot));
  } catch (e) {
    console.error(`règles « ${v.id} » : rendu du plan`, e);
  }
  const over = $('.rv-over', v.root);
  const winners = shot.over ? shot.view?.winners || [] : null;
  over.hidden = !winners;
  if (winners) {
    const c = ctxFor(shot);
    over.innerHTML = `<div class="over-title">${winners.includes(c.me) ? 'VICTOIRE !' : 'FIN DE PARTIE'}</div>
      <div class="over-winners">${winners.map((w) => `<span class="winner"><img class="crown-s" src="${CROWN_URL}" alt="">${c.chip(w)}</span>`).join('')}</div>`;
  }
  v.viewport.scrollTop = 0;
  v.viewport.scrollLeft = 0;
}

// Reconstruit l'écran d'un plan atteint directement (saut, pause) : dernière vue complète + choix locaux rejoués
function rebuild(ci, si) {
  const v = V;
  const shots = v.demo.chapters[ci].shots;
  let j = si;
  while (j > 0 && shots[j].same) j--;
  try { v.ui.reset?.(); } catch { /* */ }
  if (shots[j].view) draw(shots[j]);
  for (let k = j; k < si; k++) if (shots[k].click) press(shots[k].click, true);
}

const find = (sel) => { try { return sel ? V.table.querySelector(sel) : null; } catch { return null; } };
const findAll = (sel) => { try { return sel ? [...V.table.querySelectorAll(sel)] : []; } catch { return []; } };
const list = (x) => (x == null ? [] : Array.isArray(x) ? x : [x]);

// rectangle d'éléments, en coordonnées de l'écran virtuel (indépendant de la caméra en cours de mouvement)
function rectOf(els) {
  const v = V;
  const sr = v.screen.getBoundingClientRect();
  const k = sr.width / v.screen.offsetWidth || 1;
  let x0 = Infinity; let y0 = Infinity; let x1 = -Infinity; let y1 = -Infinity;
  for (const el of els) {
    const r = el.getBoundingClientRect();
    if (!r.width && !r.height) continue;
    x0 = Math.min(x0, (r.left - sr.left) / k);
    y0 = Math.min(y0, (r.top - sr.top) / k);
    x1 = Math.max(x1, (r.right - sr.left) / k);
    y1 = Math.max(y1, (r.bottom - sr.top) / k);
  }
  return x0 === Infinity ? null : { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

// La caméra : cadre les éléments visés
function aim(shot, instant = false) {
  const v = V;
  const els = list(shot.focus).flatMap((s) => findAll(s));
  const r = (els.length && rectOf(els)) || rectOf([v.table]) || { x: 0, y: 0, w: v.sw, h: 400 };
  const vw = v.viewport.clientWidth;
  const vh = v.viewport.clientHeight;
  const pad = els.length ? 26 : 8;
  const s = Math.max(0.25, Math.min(shot.zoom || 1.6, (vw - 2 * pad) / r.w, (vh - 2 * pad) / r.h));
  const sw = v.sw * s;
  const sh = v.screen.offsetHeight * s;
  let x = vw / 2 - (r.x + r.w / 2) * s;
  let y = vh / 2 - (r.y + r.h / 2) * s;
  x = sw <= vw ? (vw - sw) / 2 : Math.max(vw - sw, Math.min(0, x));
  y = sh <= vh ? (vh - sh) / 2 : Math.max(vh - sh, Math.min(0, y));
  v.cam = { x, y, s };
  v.screen.classList.toggle('instant', instant);
  v.screen.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${s.toFixed(4)})`;
}

function clearMarks() { V.marks.innerHTML = ''; }
function mark(shot) {
  const v = V;
  clearMarks();
  for (const el of list(shot.mark).flatMap((s) => findAll(s)).slice(0, 8)) {
    const r = rectOf([el]);
    if (!r) continue;
    const m = document.createElement('i');
    m.className = 'rv-mark';
    m.style.cssText = `left:${r.x - 6}px;top:${r.y - 6}px;width:${r.w + 12}px;height:${r.h + 12}px`;
    v.marks.append(m);
  }
}

// position (dans la fenêtre vidéo) du centre d'un élément, une fois la caméra en place
function spot(el) {
  const r = rectOf([el]);
  if (!r) return null;
  const { x, y, s } = V.cam;
  return { x: (r.x + r.w / 2) * s + x, y: (r.y + Math.min(r.h / 2, 40)) * s + y };
}
function pointAt(sel) {
  const v = V;
  const el = find(sel);
  const p = el && spot(el);
  if (!p) { v.pointer.classList.remove('on'); return; }
  v.pointer.style.transform = `translate(${Math.round(p.x - 14)}px, ${Math.round(p.y - 2)}px)`;
  v.pointer.classList.add('on');
}
// un vrai clic sur l'élément : l'interface du jeu réagit comme en partie
function press(sel, quiet = false) {
  const v = V;
  const el = find(sel);
  if (!el) return;
  if (!quiet) {
    v.pointer.classList.add('down');
    setTimeout(() => v.pointer.classList.remove('down'), 200);
    const p = spot(el);
    if (p) {
      const ripple = document.createElement('i');
      ripple.className = 'rv-ripple';
      ripple.style.left = `${p.x}px`;
      ripple.style.top = `${p.y}px`;
      v.viewport.append(ripple);
      setTimeout(() => ripple.remove(), 500);
    }
    clearMarks();
  }
  try { el.click(); } catch (e) { console.error(e); }
  v.viewport.scrollTop = 0;
  v.viewport.scrollLeft = 0;
}
function typeInto([sel, text]) {
  const v = V;
  const input = find(sel);
  if (!input) return;
  for (let i = 1; i <= text.length; i++) {
    later(() => {
      const el = find(sel) || input;
      el.value = text.slice(0, i);
      el.dispatchEvent(new Event('input', { bubbles: true }));
      v.viewport.scrollTop = 0;
    }, i * 90);
  }
}

function stageToast(text) {
  const v = V;
  if (!v) return;
  const box = $('.rv-toast', v.root);
  box.textContent = text;
  box.classList.remove('on');
  void box.offsetWidth;
  box.classList.add('on');
}
function shakeStage() {
  const v = V;
  if (!v || v.quiet) return;
  v.viewport.classList.remove('shake');
  void v.viewport.offsetWidth;
  v.viewport.classList.add('shake');
}
function effects(shot) {
  const f = shot.fx;
  if (!f) return;
  if (f === 'confetti') fx.rain('confetti', 1600);
  else if (f === 'shake') shakeStage();
  else if (f === 'flash') fx.flash();
  else if (typeof f === 'object') {
    if (f.rain) fx.rain(f.rain, f.ms || 1500, { colors: f.colors || null });
    if (f.burst) fx.burstOn(find(f.burst), { count: f.count || 26, speed: f.speed || 2, colors: f.colors, shape: f.shape || 'px' });
    if (f.ring) fx.ringOn(find(f.ring), { color: f.color || '#f4f4f4' });
    if (f.shake) shakeStage();
  }
}

function setCaption(text, instant) {
  const v = V;
  const el = v.caption;
  clearInterval(v.typing);
  if (instant || matchMedia('(prefers-reduced-motion: reduce)').matches) { el.textContent = text; return; }
  let i = 0;
  el.textContent = '';
  v.typing = setInterval(() => {
    i += 2;
    el.textContent = text.slice(0, i);
    if (i >= text.length || V !== v) clearInterval(v.typing);
  }, 16);
}

function chapterCard(ci) {
  const v = V;
  const card = $('.rv-card', v.root);
  const c = v.demo.chapters[ci];
  card.innerHTML = `<small>${ci + 1} / ${v.demo.chapters.length}</small><b>${esc(c.title)}</b>`;
  card.classList.remove('on');
  void card.offsetWidth;
  card.classList.add('on');
}

// ---------------------------------------------------------------------------
// Lecture
// ---------------------------------------------------------------------------
function later(fn, ms) {
  const v = V;
  const id = setTimeout(() => { if (V === v) fn(); }, ms / v.speed);
  v.timers.push(id);
}
function clearTimers() {
  V.timers.forEach(clearTimeout);
  V.timers = [];
  clearInterval(V.typing);
}

// sequential : on arrive du plan précédent en lecture (l'écran est déjà dans le bon état)
function play(ci, si, { sequential = false, instant = false } = {}) {
  const v = V;
  clearTimers();
  const ch = v.demo.chapters[ci];
  const shot = ch.shots[si];
  const newChapter = ci !== v.ch;
  v.ch = ci;
  v.si = si;
  if (v.memo) showMemo(false);
  if (newChapter) {
    renderNav();
    $('.rv-text', v.root).innerHTML = `<h3>${esc(ch.title)}</h3><ul class="rules-list">${ch.lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>`;
    if (v.playing && !instant) chapterCard(ci);
  }
  if (!sequential || si === 0) rebuild(ci, si);
  else if (!shot.same) draw(shot);

  setCaption(shot.caption, instant || !v.playing);
  clearMarks();
  v.pointer.classList.remove('on');
  // deux temps : le navigateur met en page le nouvel écran, puis la caméra vise
  requestAnimationFrame(() => {
    if (V !== v || v.ch !== ci || v.si !== si) return;
    aim(shot, instant || !v.playing);
    const settle = instant || !v.playing ? 30 : 560;
    if (shot.toast && v.playing) later(() => stageToast(shot.toast), settle * 0.5);
    later(() => { mark(shot); if (v.playing && !v.quiet) effects(shot); }, settle);
    let t = settle + 220;
    const target = shot.click || shot.point || shot.type?.[0];
    if (target) {
      later(() => pointAt(target), t);
      t += 640;
      if (v.playing) {
        if (shot.click) { later(() => press(shot.click), t); t += 300; }
        if (shot.type) { later(() => typeInto(shot.type), t); t += shot.type[1].length * 90 + 300; }
      }
    }
    const ms = Math.max(duration(shot) + (newChapter && si === 0 ? 700 : 0), t + 1000);
    progress(ms);
    if (v.playing) later(next, ms);
  });
  syncControls();
}

function next() {
  const v = V;
  const shots = v.demo.chapters[v.ch].shots;
  if (v.si + 1 < shots.length) play(v.ch, v.si + 1, { sequential: true });
  else if (v.loop) play(v.ch, 0, { sequential: true });
  else if (v.ch + 1 < v.demo.chapters.length) play(v.ch + 1, 0, { sequential: true });
  else finish();
}

function finish() {
  const v = V;
  clearTimers();
  v.playing = false;
  const card = $('.rv-card', v.root);
  card.innerHTML = `<b>À TOI DE JOUER !</b><small>TU CONNAIS LES RÈGLES DE ${esc(v.meta.name)}</small>
    <span class="rv-card-actions"><button class="btn btn-small btn-yellow" data-rv="replay" type="button">REVOIR</button>
    <button class="btn btn-small btn-green" data-rv="close" type="button">C’EST PARTI</button></span>`;
  card.classList.remove('on');
  card.classList.add('end');
  if (!v.quiet) fx.rain('confetti', 1400);
  syncControls();
}

function step(delta) {
  const v = V;
  if (!v.demo || v.memo) return;
  $('.rv-card', v.root).classList.remove('end');
  let ci = v.ch;
  let si = v.si + delta;
  if (si < 0) { ci--; if (ci < 0) { ci = 0; si = 0; } else si = v.demo.chapters[ci].shots.length - 1; }
  if (si >= v.demo.chapters[ci].shots.length) { ci++; si = 0; if (ci >= v.demo.chapters.length) { ci = v.demo.chapters.length - 1; si = v.demo.chapters[ci].shots.length - 1; } }
  play(ci, si);
}

function toggle() {
  const v = V;
  if (!v.demo || v.memo) return;
  v.playing = !v.playing;
  v.quiet = false;
  $('.rv-card', v.root).classList.remove('end');
  play(v.ch, v.si);
}

function progress(ms) {
  const v = V;
  const shots = v.demo.chapters[v.ch].shots;
  $('.rv-bar', v.root).innerHTML = shots.map((_, i) => `<i class="${i < v.si ? 'done' : i === v.si ? 'now' : ''}" ${i === v.si ? `style="--ms:${Math.round(ms / v.speed)}ms"` : ''}><b></b></i>`).join('');
  $('.rv-bar', v.root).classList.toggle('paused', !v.playing);
  $('.rv-count', v.root).textContent = `PLAN ${v.si + 1}/${shots.length}`;
}

function syncControls() {
  const v = V;
  const b = $('[data-rv="play"]', v.root);
  b.textContent = v.playing ? 'PAUSE' : 'LECTURE ▶';
  b.classList.toggle('btn-green', !v.playing);
  b.classList.toggle('btn-dark', v.playing);
  const l = $('[data-rv="loop"]', v.root);
  l.textContent = v.loop ? 'BOUCLE:ON' : 'BOUCLE:OFF';
  l.setAttribute('aria-pressed', String(v.loop));
  l.classList.toggle('btn-blue', v.loop);
  l.classList.toggle('btn-dark', !v.loop);
  $('[data-rv="speed"]', v.root).textContent = `×${String(v.speed).replace('.', ',')}`;
}

// ---------------------------------------------------------------------------
// Commandes
// ---------------------------------------------------------------------------
function onClick(e) {
  const v = V;
  if (!v) return;
  const ch = e.target.closest('[data-ch]');
  if (ch) {
    if (ch.dataset.ch === 'memo') { showMemo(true); return; }
    if (!v.demo) return;
    $('.rv-card', v.root).classList.remove('end');
    v.playing = true;
    v.quiet = false;
    v.ch = -1; // force le carton de chapitre
    play(Number(ch.dataset.ch), 0);
    return;
  }
  const b = e.target.closest('[data-rv]');
  if (!b) {
    // un clic sur la vidéo : lecture / pause. Les clics du pointeur de démonstration (dans l'écran du jeu,
    // inaccessible à la souris) ne comptent pas.
    if (e.target.closest('.rv-screen')) return;
    if (e.target.closest('.rv-viewport') && !e.target.closest('.rv-card.end')) toggle();
    return;
  }
  switch (b.dataset.rv) {
    case 'play': toggle(); break;
    case 'prev': v.playing = false; step(-1); break;
    case 'next': v.playing = false; step(1); break;
    case 'loop': v.loop = !v.loop; syncControls(); break;
    case 'speed': v.speed = { 1: 1.5, 1.5: 0.75, 0.75: 1 }[v.speed]; if (v.demo && !v.memo) play(v.ch, v.si); else syncControls(); break;
    case 'replay': $('.rv-card', v.root).classList.remove('end'); v.playing = true; v.ch = -1; play(0, 0); break;
    case 'close': closeRules(); break;
    default:
  }
}

function onKey(e) {
  if (!V || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'Escape') { e.preventDefault(); closeRules(); return; }
  if (e.target.closest?.('input, textarea, [contenteditable]') && !e.target.closest('.rv-screen')) return;
  if (e.key === ' ') { e.preventDefault(); toggle(); }
  if (e.key === 'ArrowRight') { e.preventDefault(); V.playing = false; step(1); }
  if (e.key === 'ArrowLeft') { e.preventDefault(); V.playing = false; step(-1); }
}

let resizeT = null;
function onResize() {
  clearTimeout(resizeT);
  resizeT = setTimeout(() => { if (V?.demo && !V.memo && V.cur) { aim(V.demo.chapters[V.ch].shots[V.si], true); mark(V.demo.chapters[V.ch].shots[V.si]); } }, 150);
}

export const rulesOpen = () => !!V;
