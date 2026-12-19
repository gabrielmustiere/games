/* ACCUEIL — l'interface posée sur la salle : une zone active par table, l'info-bulle, le profil et le code de salon */
import { el, button } from '../ui/components.js';
import { portrait } from '../engine/props/avatar.js';
import { DURATION } from '../games/registry.js';
import { FOOT } from './hall.js';
import { me, myLook, playersLabel, sfx } from './core.js';

export function renderHome(root, { hall, games, onPlay, onRules, onJoin, onProfile, onSettings }) {
  const off = [];
  const tip = el('div', { class: 'bulle info', id: 'info', role: 'tooltip', hidden: true });
  const items = games.map((g, i) => {
    const b = el('button', { type: 'button', class: 'table-zone', 'data-game': g.id, 'aria-describedby': 'info', onclick: () => pick(i) },
      el('span', { class: 'plaque' }, g.name), el('span', { class: 'sous', text: playersLabel(g) }));
    const r = el('button', { type: 'button', class: 'aide', 'aria-label': `Règles : ${g.name}`, title: 'Règles', onclick: () => onRules(g.id) }, el('span', { text: '?' }));
    return { box: el('li', { class: 'table-item' }, b, r), b, g, i };
  });
  const list = el('ul', { class: 'tables', 'aria-label': 'Jeux' }, items.map((t) => t.box));
  const spacer = el('div', { class: 'cale' });
  const scroller = el('main', { class: 'salle', tabindex: '-1' }, el('div', { class: 'salle-vue' }, list, tip), spacer);
  const code = el('input', { class: 'champ code', maxlength: '6', placeholder: 'Code', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', 'aria-label': 'Code du salon', oninput: () => { code.value = code.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); } });
  const join = el('form', { class: 'rejoindre panneau', onsubmit: (e) => { e.preventDefault(); onJoin(code.value); } }, el('span', { text: 'Un ami t’attend ?' }), code, el('button', { class: 'btn laiton', type: 'submit' }, 'Rejoindre'));
  const who = button('', onProfile, { kind: 'nuit', class: 'btn nuit profil-btn', 'aria-label': me.name ? `Mon profil : ${me.name}` : 'Choisir mon profil' });
  who.append(el('img', { src: portrait(myLook()).toURL(), alt: '', width: 30, height: 30 }), el('span', { text: me.name || 'Qui es-tu ?' }));
  const head = el('header', { class: 'bandeau' }, el('h1', { class: 'enseigne' }, 'Pixel Table'), el('p', { class: 'devise', text: 'Choisis une table, partage le lien, tout le monde s’assoit.' }), el('div', { class: 'outils' }, who, button('Réglages', onSettings, { kind: 'nuit' })));
  root.replaceChildren(scroller, head, join);

  let gone = false;
  function pick(i) { if (gone) return; gone = true; root.classList.add('part'); tip.hidden = true; onPlay(games[i].id, i); }
  const show = (t) => {
    hall.focus(t ? t.i : -1);
    tip.hidden = !t;
    if (!t) return;
    tip.replaceChildren(el('div', { class: 'papier' }, el('h3', { text: t.g.name }), el('p', { class: 'faits', text: `${playersLabel(t.g)} · ${DURATION[t.g.id]}` }), el('p', { text: t.g.pitch })));
    place();
  };
  let current = null;
  for (const t of items) {
    t.b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && current !== t) { current = t; sfx.hover(); show(t); } });
    t.b.addEventListener('pointerleave', () => { if (current === t && document.activeElement !== t.b) { current = null; show(null); } });
    t.b.addEventListener('focus', () => {
      if (!t.b.matches(':focus-visible')) return;
      current = t;
      const y = hall.tables[t.i].screenY; const h = scroller.clientHeight;
      if (hall.scrollMax > 0) scroller.scrollTo({ top: y - h / 2 });
      show(t);
    });
    t.b.addEventListener('blur', () => { if (current === t) { current = null; show(null); } });
  }
  // flèches : d'une table à l'autre, dans la direction demandée
  list.addEventListener('keydown', (e) => {
    const d = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key];
    const from = items.find((t) => t.b === document.activeElement); if (!d || !from) return;
    e.preventDefault();
    const best = items.filter((t) => t !== from).map((t) => { const dx = t.x - from.x; const dy = t.y - from.y; const along = dx * d[0] + dy * d[1]; return { t, along, cost: along + Math.abs(dx * d[1] + dy * d[0]) * 2.2 }; }).filter((c) => c.along > 8).sort((a, b) => a.cost - b.cost)[0];
    best?.t.b.focus();
  });

  function place() {
    const { px } = hall.engine;
    for (const t of items) {
      const p = hall.spot(t.i); t.x = p.x; t.y = p.y;
      hall.tables[t.i].screenY = p.y + hall.scroll;
      t.box.style.transform = `translate(${Math.round(p.x)}px, ${Math.round(p.y)}px)`;
    }
    if (current && !tip.hidden) {
      const { clientWidth: W } = scroller; const [w, h] = [tip.offsetWidth, tip.offsetHeight];
      const x = Math.max(8, Math.min(W - w - 8, current.x - w / 2));
      const above = current.y - 46 * px - h;
      tip.style.transform = `translate(${Math.round(x)}px, ${Math.round(above > head.offsetHeight ? above : current.y + (FOOT + 4) * px)}px)`;
    }
  }
  hall.onArrange = () => {
    const { px, h } = hall.engine;
    root.style.setProperty('--zone-l', `${(hall.cell - 6) * px}px`);
    spacer.style.height = `${Math.round(hall.scrollMax)}px`;
    scroller.classList.toggle('defile', hall.scrollMax > 0);
    void h;
  };
  scroller.addEventListener('scroll', () => hall.scrollTo(scroller.scrollTop), { passive: true });
  off.push(hall.onFrame(place));
  if (hall.contentHeight) { hall.onArrange(); scroller.scrollTop = hall.scroll; }
  return () => { off.forEach((f) => f()); hall.onArrange = null; };
}
