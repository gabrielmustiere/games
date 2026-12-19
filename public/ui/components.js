/* COMPOSANTS DOM réutilisables. Ils ne connaissent ni le réseau ni les règles : ils reçoivent des données et
   préviennent par des fonctions. */
import { portrait } from '../engine/props/avatar.js';

export function el(tag, props = {}, ...children) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'class') e.className = v;
    else if (k === 'text') e.textContent = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...children.flat().filter((c) => c != null && c !== false));
  return e;
}

export function button(label, onclick, { kind = '', big = false, ...props } = {}) {
  return el('button', { type: 'button', class: `btn ${kind} ${big ? 'grand' : ''}`.trim(), onclick, ...props }, label);
}

/** Groupe de choix exclusifs. options : [[valeur, libellé]] */
export function choice(label, options, value, onchange) {
  const box = el('div', { class: 'choix', role: 'group', 'aria-label': label });
  const paint = (v) => { for (const b of box.children) b.setAttribute('aria-pressed', String(b.dataset.v === String(v))); };
  for (const [v, text] of options) box.append(el('button', { type: 'button', class: 'btn nuit', 'data-v': String(v), onclick: () => { paint(v); onchange(v); } }, text));
  paint(value);
  box.set = paint;
  return box;
}

export function playerChip({ name, look, state = '', score = null, active = false, online = true }) {
  return el('div', { class: `joueur ${active ? 'actif' : ''} ${online ? '' : 'absent'}` },
    el('img', { src: portrait(look).toURL(), alt: '' }),
    el('div', { style: 'min-width:0;flex:1' }, el('div', { class: 'nom', text: name }), el('div', { class: 'etat', text: online ? state : 'Hors ligne' })),
    score != null && el('span', { class: 'compteur', 'aria-label': `${score} points`, text: String(score) }));
}

/** Main du joueur : une rangée de cartes, flèches ← → pour circuler, Entrée pour jouer */
export class Hand {
  constructor({ label = 'Ta main', onPlay }) {
    this.onPlay = onPlay;
    this.root = el('ul', { class: 'main-joueur', 'aria-label': label });
    new ResizeObserver(() => this.fit()).observe(this.root);
    // au clavier seulement, la carte choisie passe devant sa voisine : après un clic, elle la cacherait
    for (const [type, on] of [['keydown', true], ['keyup', true], ['pointerdown', false]]) this.root.addEventListener(type, () => this.root.classList.toggle('clavier', on));
    this.root.addEventListener('keydown', (e) => {
      const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!d) return;
      const list = [...this.root.querySelectorAll('button')];
      const i = list.indexOf(document.activeElement);
      if (i < 0) return;
      e.preventDefault();
      this.focus((i + d + list.length) % list.length);
    });
  }
  /** Les cartes se chevauchent juste assez pour tenir ; si elles devenaient trop fines à toucher, deux rangs */
  fit() {
    const px = parseFloat(getComputedStyle(this.root).getPropertyValue('--px')) || 3;
    const room = this.root.clientWidth / px - 6; const two = room > 0 && this.count > 6 && (room / this.count) * px < 36; const n = two ? Math.ceil(this.count / 2) : this.count;
    this.root.classList.toggle('deux-rangs', two); [...this.root.children].forEach((li, i) => li.classList.toggle('rang-2', two && i >= n));
    this.root.style.setProperty('--serre', room > 0 && n > 1 ? Math.max(-13, Math.min(1, (room - 30 * n) / (2 * (n - 1)))).toFixed(2) : 1);
    this.root.style.setProperty('--par-rang', Math.max(1, n - 1));
  }
  focus(i) { const list = [...this.root.querySelectorAll('button')]; list.forEach((b, k) => { b.tabIndex = k === i ? 0 : -1; }); list[i]?.focus(); }
  /** cards : [{ id, pix: Pixmap, label, playable, note (petit texte posé dessus), mark (liseré), pressed (choisie ou non) }]. Le clavier garde sa place quand une carte part. */
  sync(cards, { calm = false } = {}) {
    this.root.classList.toggle('calme-main', calm); // pas ton tour : les cartes restent bien lisibles
    const list = [...this.root.querySelectorAll('button')];
    const had = list.indexOf(document.activeElement);
    this.count = cards.length;
    this.root.replaceChildren(...cards.map((c, i) => el('li', {}, el('button', {
      type: 'button', class: `carte ${c.mark ? 'reperee' : ''}`, 'aria-label': c.label, 'aria-disabled': c.playable ? null : 'true', 'aria-pressed': c.pressed == null ? null : String(c.pressed), tabindex: i === Math.max(0, Math.min(had, cards.length - 1)) ? '0' : '-1',
      onclick: () => { if (c.playable) this.onPlay(c.id); }, ...Object.fromEntries(Object.entries(c.data || {}).map(([k, v]) => [`data-${k}`, String(v)])),
    }, el('img', { src: c.pix.toURL(), alt: '' }), c.note && el('span', { class: 'note', text: c.note })))));
    this.fit();
    if (had >= 0 && cards.length) this.focus(Math.min(had, cards.length - 1));
  }
}

/** Espaces insécables : jamais de ponctuation ni de guillemet seul en bout de ligne */
export const typo = (t) => String(t).replace(/ ([!?:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
let box = null;
export function message(raw, ms = 2600) {
  const text = typo(raw);
  box ??= document.body.appendChild(el('div', { class: 'messages', role: 'status', 'aria-live': 'polite' }));
  const m = el('div', { class: 'plaque message', text });
  box.append(m);
  while (box.children.length > 3) box.firstChild.remove();
  setTimeout(() => m.remove(), ms);
}

/** Dialogue de confirmation : promesse vraie si l'action est acceptée. Remplace confirm(). */
export function confirmDialog({ title, text, yes = 'Continuer', no = 'Annuler', kind = 'laiton' }) {
  return new Promise((resolve) => {
    const id = `d${Math.random().toString(36).slice(2)}`;
    const d = el('dialog', { class: 'panneau', 'aria-labelledby': id });
    d.append(el('form', { method: 'dialog', class: 'dialogue' }, el('h2', { id, text: title }), text && el('p', { text }),
      el('div', { class: 'actions' }, el('button', { class: 'btn', value: 'non' }, no), el('button', { class: `btn ${kind}`, value: 'oui' }, yes))));
    d.addEventListener('close', () => { d.remove(); resolve(d.returnValue === 'oui'); });
    document.body.append(d);
    d.showModal();
  });
}

/** Colle un élément du DOM à un point de la scène, sans le laisser sortir de l'écran.
    place : un lieu du moteur ; top() : hauteur à ne pas dépasser, en pixels */
export function pin(place, element, point, { top = () => 4 } = {}) {
  const { engine } = place; const box = element.parentElement; let w = 0; let h = 0; let last = '';
  const size = new ResizeObserver(() => { w = element.offsetWidth; h = element.offsetHeight; place.invalidate(); });
  size.observe(element);
  const off = place.onFrame(() => {
    const p = engine.toScreen(point);
    const x = Math.round(Math.max(4, Math.min((box.clientWidth || engine.host.clientWidth) - w - 4, p.x - w / 2)));
    const y = Math.round(Math.max(top(), Math.min((box.clientHeight || engine.host.clientHeight) - h - 4, p.y - h)));
    const t = `translate(${x}px, ${y}px)`;
    if (t !== last) element.style.transform = last = t;
  });
  return () => { off(); size.disconnect(); };
}

/** Remplace le contenu d'un conteneur sans perdre le focus : les éléments portant data-k le retrouvent */
export function swap(container, ...nodes) {
  const k = container.contains(document.activeElement) ? document.activeElement.dataset.k : null;
  container.replaceChildren(...nodes.flat().filter((n) => n != null && n !== false));
  if (k) container.querySelector(`[data-k="${CSS.escape(k)}"]`)?.focus({ preventScroll: true });
}
