/* RÈGLES EN VIDÉO — le scénario d'un jeu (GET /api/demos/<jeu>), joué avec le vrai moteur de règles, est rejoué sur la
   vraie table et dans la vraie interface. Une légende explique, un cadre montre, une main clique.
   Chaque plan : { caption, view, me, same, mark, point, click, type, toast, fx, ms, over, offline } */
import { el, button, swap, typo } from '../ui/components.js';
import { pixmap } from '../engine/pixmap.js';
import { loadGame } from '../games/registry.js';
import { TablePlace } from './table.js';
import { Match } from './match.js';
import { playersLabel } from './core.js';

const LOOKS = ['1-4-1-3-1', '0-2-3-1-0', '2-1-4-4-2', '0-7-7-2-3', '1-5-2-7-0', '2-5-0-5-4', '0-1-5-6-1', '1-2-6-0-5', '0-3-2-3-2', '2-6-4-1-3'];
const pointer = () => pixmap(12, 14).art(0, 0, ['...nn.......', '..nccn......', '..nccn......', '..nccn......', '..nccnnn....', '..nccnccnn..', 'nnnccnccncn.', 'nccnccccccn.', 'ncccccccccn.', '.nccccccccn.', '..nccccccn..', '..nccccccn..', '...nccccn...', '...nnnnnn...'], { n: 'nuit0', c: 'creme' }).toURL();
const list = (x) => (x == null ? [] : [].concat(x));
const duration = (s) => (s.ms || Math.max(2800, Math.min(7200, 1900 + s.caption.length * 46))) + (s.click ? 900 : 0);

export async function openRules(engine, ui, meta, { onClose }) {
  const calm = () => engine.reduced;
  const frame = el('div', { class: 'lecteur' });
  const caption = el('p', { class: 'legende', 'aria-live': 'polite' }); const bar = el('div', { class: 'avance', 'aria-hidden': 'true' }); const count = el('span', { class: 'discret' });
  const nav = el('ol', { class: 'chapitres', 'aria-label': 'Chapitres' }); const text = el('div', { class: 'papier memo' });
  const playBtn = button('Pause', () => toggle(), { kind: 'laiton', 'data-rv': 'play' });
  const loopBtn = button('Boucle', () => { loop = !loop; loopBtn.setAttribute('aria-pressed', String(loop)); }, { kind: 'nuit', 'aria-pressed': 'false', title: 'Rejouer ce chapitre en boucle' });
  const speedBtn = button('×1', () => { speed = { 1: 1.5, 1.5: 0.75, 0.75: 1 }[speed]; speedBtn.textContent = `×${String(speed).replace('.', ',')}`; go(ch, si); }, { kind: 'nuit', 'aria-label': 'Vitesse de lecture' });
  const panel = el('section', { class: 'panneau feuille regles', 'aria-label': `Règles : ${meta.name}`, tabindex: '-1' },
    el('div', { class: 'tete' }, el('div', {}, el('h1', { text: meta.name }), el('p', { class: 'faits', text: `Règles · ${playersLabel(meta)}` })), button('Fermer', () => onClose(), { kind: 'nuit', 'data-rv': 'close' })),
    el('div', { class: 'lecture' }, caption, bar, el('div', { class: 'rang' }, button('', () => step(-1), { kind: 'nuit fleche gauche', 'aria-label': 'Plan précédent', 'data-rv': 'prev' }), playBtn, button('', () => step(1), { kind: 'nuit fleche', 'aria-label': 'Plan suivant', 'data-rv': 'next' }), loopBtn, speedBtn, count)),
    el('div', { class: 'corps' }, nav, text));
  const marks = el('div', { class: 'reperes', 'aria-hidden': 'true' }); const hand = el('img', { class: 'main-guide', alt: '', src: pointer() }); const toastBox = el('div', { class: 'annonce-guide', 'aria-hidden': 'true' });
  ui.replaceChildren(frame, panel);

  let alive = true; let match = null; let run = 0; let ch = -1; let si = 0; let playing = !calm(); let loop = false; let speed = 1; let timers = []; let shown = null; let clicked = false;
  const place = new TablePlace(engine, meta.id);
  const [demo, module] = await Promise.all([fetch(`/api/demos/${meta.id}`).then((r) => (r.ok ? r.json() : null)).catch(() => null), loadGame(meta.id)]);
  const handle = { close() { if (!alive) return; alive = false; clear(); removeEventListener('keydown', onKey); match?.dispose(); document.body.style.removeProperty('--jeu-droite'); document.body.style.removeProperty('--jeu-bas'); size.disconnect(); removeEventListener('resize', fit); ui.replaceChildren(); place.dispose(); } };
  const fit = () => { const side = innerWidth >= 900 || innerHeight < 520; document.body.style.setProperty('--jeu-droite', side ? `${panel.offsetWidth + 12}px` : '0px'); document.body.style.setProperty('--jeu-bas', side ? '0px' : `${panel.offsetHeight}px`); };
  const size = new ResizeObserver(fit); size.observe(panel); addEventListener('resize', fit); fit();
  if (!demo) { caption.textContent = 'La vidéo n’a pas pu se charger. Voici les règles en bref.'; memo(); return handle; }

  const toast = (t) => { toastBox.textContent = typo(t); toastBox.classList.add('on'); later(() => toastBox.classList.remove('on'), 1900); };
  const state = (shot) => { const off = new Set(shot.offline || []); return { id: 'REGLES', game: meta.id, options: {}, wins: {}, players: demo.players.map((p, i) => ({ ...p, look: LOOKS[i % LOOKS.length], online: !off.has(p.id), seated: true })), match: { n: 1, game: meta.id, seats: (shot.view.players || demo.players).map((p) => p.id), over: !!shot.over, view: shot.view } }; };
  function mount() { match?.dispose(); match = new Match(frame, { place, module, on: { act: async () => true, again() {}, lobby() {} }, demo: { me: () => shown?.me || demo.me, toast } }); match.hud.append(marks, hand, toastBox); }
  function draw(shot, first) { const other = !shown || state(shown).match.seats.join() !== state(shot).match.seats.join(); shown = shot; if (first || other) mount(); match.update(state(shot), [], { first: first || other }); }

  const find = (sel) => { try { return [...frame.querySelectorAll(sel)].filter((e) => e.getBoundingClientRect().width > 0); } catch { return []; } };
  const spot = (e) => { const r = e.getBoundingClientRect(); const f = match.hud.getBoundingClientRect(); return { x: r.left - f.left, y: r.top - f.top, w: r.width, h: r.height }; };
  const clearMarks = () => { marks.replaceChildren(); hand.classList.remove('on'); };
  function mark(shot) { marks.replaceChildren(...list(shot.mark).flatMap(find).slice(0, 8).map((e) => { const r = spot(e); return el('i', { style: `left:${r.x - 5}px;top:${r.y - 5}px;width:${r.w + 10}px;height:${r.h + 10}px` }); })); }
  function aim(sel) { const e = find(sel)[0]; if (!e) return null; const r = spot(e); hand.style.transform = `translate(${Math.round(r.x + r.w / 2)}px, ${Math.round(r.y + Math.min(r.h * 0.6, 46))}px)`; hand.classList.add('on'); return e; }
  function press(sel) { const e = find(sel)[0]; if (!e) return; clicked = true; hand.classList.add('appuie'); later(() => hand.classList.remove('appuie'), 180); e.click(); }

  const clear = () => { timers.forEach(clearTimeout); timers = []; };
  const later = (fn, ms) => timers.push(setTimeout(() => { if (alive) fn(); }, ms / speed));

  const fill = (sel, text) => { const e = find(sel)[0]; if (e) { e.value = text; e.dispatchEvent(new Event('input', { bubbles: true })); } };
  const redo = (shot) => { if (shot.type) fill(...shot.type); if (shot.click) find(shot.click)[0]?.click(); };
  /** next : on enchaîne depuis le plan précédent, la table s'anime ; sinon elle est remise en place d'un coup */
  async function go(c, i, { next = false } = {}) {
    const my = ++run; clear(); clearMarks(); toastBox.classList.remove('on');
    const shots = demo.chapters[c].shots; const shot = shots[i]; const turned = c !== ch; ch = c; si = i;
    caption.textContent = typo(shot.caption); playBtn.textContent = playing ? 'Pause' : 'Lire'; count.textContent = `${i + 1} / ${shots.length}`;
    if (turned) { chapters(); memo(); }
    if (!next || (turned && !shot.same)) {
      let j = i; while (j > 0 && shots[j].same) j--;
      draw(shots[j], true);
      for (let k = j; k < i; k++) redo(shots[k]); // choix locaux déjà faits
    } else if (!shot.same) draw(shot, false);
    else if (!clicked && shots[i - 1]) redo(shots[i - 1]); // avance plan par plan : le choix précédent compte aussi
    clicked = false;
    progress(0, playing);
    await engine.anim.idle(); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    if (!alive || my !== run) return;
    mark(shot); if (shot.toast) toast(shot.toast);
    if (shot.fx === 'confetti') place.celebrate(i + 1);
    const target = shot.click || shot.point || shot.type?.[0]; let t = 500;
    if (target) { later(() => aim(target), playing ? 350 : 0); t = 1250; }
    if (playing && shot.click) { later(() => press(shot.click), t); t += 500; }
    if (playing && shot.type) { clicked = true; const [sel, word] = shot.type; [...word].forEach((_, n) => later(() => { fill(sel, word.slice(0, n + 1)); }, t + n * 80)); t += word.length * 80 + 300; }
    const ms = Math.max(duration(shot), t + 900);
    progress(ms / speed, playing);
    if (playing) later(forward, ms);
  }
  function forward() {
    if (si + 1 < demo.chapters[ch].shots.length) return go(ch, si + 1, { next: true });
    if (loop) return go(ch, 0);
    if (ch + 1 < demo.chapters.length) return go(ch + 1, 0, { next: true });
    playing = false; playBtn.textContent = 'Revoir'; caption.textContent = 'Tu connais les règles : à toi de jouer !'; return null;
  }
  function step(d) {
    playing = false; let c = ch; let i = si + d;
    if (i < 0) { if (c === 0) i = 0; else { c--; i = demo.chapters[c].shots.length - 1; } } else if (i >= demo.chapters[c].shots.length) { if (c + 1 >= demo.chapters.length) i--; else { c++; i = 0; } }
    go(c, i, { next: d > 0 && (c !== ch || i !== si) });
  }
  function toggle() { const end = playBtn.textContent === 'Revoir'; playing = end || !playing; go(end ? 0 : ch, end ? 0 : si); }
  function progress(ms, on) { bar.replaceChildren(...demo.chapters[ch].shots.map((_, i) => el('i', { class: i < si ? 'fait' : i === si ? 'ici' : '' }, i === si && el('b', { style: on && ms ? `animation-duration:${Math.round(ms)}ms` : 'animation:none' })))); }
  function chapters() { swap(nav, demo.chapters.map((c, i) => el('li', {}, button(c.title, () => { playing = true; go(i, 0); }, { kind: 'nuit', 'data-k': `ch${i}`, ...(i === ch ? { 'aria-current': 'step', 'aria-pressed': 'true' } : {}) })))); }
  function memo() { const c = demo?.chapters[ch]; text.replaceChildren(...[c && el('h3', { text: c.title.replace(/^\d · /, '') }), c && el('ul', {}, c.lines.map((l) => el('li', { text: typo(l) }))), el('h3', { text: 'En bref' }), el('ul', {}, meta.rules.map((r) => el('li', { text: typo(r) })))].filter(Boolean)); }
  const onKey = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return;
    if (e.key === 'Escape') { onClose(); return; }
    if (e.key === ' ' && !e.target.closest?.('button')) { e.preventDefault(); toggle(); }
    if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
  };
  addEventListener('keydown', onKey);
  engine.show(place); place.reveal(); panel.focus({ preventScroll: true });
  const q = new URLSearchParams(location.search); if (q.get('pause') === '1') playing = false;
  const c0 = Math.max(0, Math.min(demo.chapters.length - 1, Number(q.get('ch')) || 0));
  go(c0, Math.max(0, Math.min(demo.chapters[c0].shots.length - 1, Number(q.get('shot')) || 0)));
  return handle;
}
