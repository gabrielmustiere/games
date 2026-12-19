/* « QUI ES-TU ? » — pseudo et avatar. Le personnage assis se transforme en direct. */
import { Vector3 } from '../vendor/three.js';
import { Place } from '../engine/place.js';
import { makeRoom } from '../engine/props/room.js';
import { makeChair } from '../engine/props/table.js';
import { Lamp } from '../engine/props/lamp.js';
import { Avatar, portrait } from '../engine/props/avatar.js';
import { Dust } from '../engine/particles.js';
import { LOOK } from '../engine/look.js';
import { el, button } from '../ui/components.js';
import { me, myLook, saveMe, sfx } from './core.js';

const LABELS = { peau: 'Peau', coiffure: 'Coiffure', cheveux: 'Cheveux', habit: 'Habit', accessoire: 'Accessoire' };
const COLORS = { bois0: 'brun foncé', bois2: 'châtain', laiton: 'blond', orange: 'roux', nuit2: 'noir bleuté', papier1: 'argent', violet: 'violet', vin2: 'bordeaux', rouge: 'rouge', lune: 'bleu', feutre2: 'vert', ardoise: 'gris bleu', peau2: 'claire', peau1: 'mate', peau0: 'foncée' };
const nameOf = (k, v) => { const s = COLORS[v] && k !== 'coiffure' && k !== 'accessoire' ? COLORS[v] : v; return s[0].toUpperCase() + s.slice(1); };

class MirrorPlace extends Place {
  constructor(engine, insets) {
    super(engine, { target: new Vector3(0, 2.3, 0) });
    this.insets = insets;
    this.fit = (w, h) => { const i = this.insets(); return Math.floor(Math.min((w - i.right / engine.px) / 4.6, (h - i.bottom / engine.px) / 5.2, 64)); };
    this.layout = ({ camera, pipeline }) => { const i = this.insets(); camera.inset.x = Math.round(-i.right / 2 / engine.px); camera.inset.y = Math.round(i.bottom / 2 / engine.px); Object.assign(pipeline.opts, { focus: 0.5 + camera.inset.y / engine.h, band: 0.32, tilt: 1.1 }); };
    makeRoom(this, { mur: 5, chat: [2.9, 0.4], plante: null });
    this.lamp = new Lamp(this, { height: 4.4 });
    this.lamp.group.visible = false; this.lights.lamp.pos.set(2.2, 6.4, 2.2); this.lights.lamp.aim.set(0, 1.6, 0); this.lamp.beamGroup.visible = false; // lumière de face, hors champ
    new Dust(this, { count: 20, radius: 2 });
    const chair = makeChair(); chair.rotation.y = Math.PI / 4 + 0.32; this.scene.add(chair);
    this.onFrame((dt, t) => { if (!this.reduced) this.avatar?.update(t, this.camera.ppu); });
  }
  wear(look) {
    if (this.avatar) { this.scene.remove(this.avatar.object); this.avatar.dispose(); }
    this.avatar = new Avatar(look); this.avatar.object.rotation.y = Math.PI / 4 + 0.32; this.scene.add(this.avatar.object);
    const o = this.avatar.object; this.anim.run(180, (k) => { o.scale.y = 0.94 + 0.06 * k; });
    this.invalidate();
  }
}

/** Ouvre l'écran ; renvoie { name, look }, ou null si on l'a fermé (possible seulement avec un pseudo déjà choisi) */
export function askProfile(engine, root) {
  return new Promise((resolve) => {
    const before = engine.place; const look = myLook();
    const panel = el('form', { class: 'panneau feuille profil', 'aria-labelledby': 'qui' });
    const place = new MirrorPlace(engine, () => (innerWidth >= 900 ? { right: panel.offsetWidth + 24, bottom: 0 } : innerHeight < 520 ? { right: panel.offsetWidth, bottom: 0 } : { right: 0, bottom: panel.offsetHeight }));
    const name = el('input', { class: 'champ', id: 'pseudo', maxlength: '16', placeholder: 'Ton pseudo', autocomplete: 'nickname', required: true, value: me.name });
    const error = el('p', { class: 'erreur', role: 'alert', hidden: true, text: 'Choisis un pseudo pour que les autres te reconnaissent.' });
    const face = el('img', { alt: '', width: 60, height: 60 });
    const rows = Object.keys(LABELS).map((k) => {
      const value = el('b', { 'aria-live': 'polite' });
      const turn = (d) => { look[k] = (look[k] + d + LOOK[k].length) % LOOK[k].length; sfx.click(); paint(); };
      const row = el('div', { class: 'reglage', role: 'group', 'aria-label': LABELS[k] }, el('span', { text: LABELS[k] }), button('', () => turn(-1), { kind: 'nuit fleche gauche', 'aria-label': `${LABELS[k]} : précédent` }), value, button('', () => turn(1), { kind: 'nuit fleche', 'aria-label': `${LABELS[k]} : suivant` }));
      return { k, value, row };
    });
    function paint() { for (const r of rows) r.value.textContent = nameOf(r.k, LOOK[r.k][look[r.k]]); face.src = portrait(look).toURL(); place.wear(look); }
    const random = button('Au hasard', () => { for (const k of Object.keys(LABELS)) look[k] = Math.floor(Math.random() * LOOK[k].length); sfx.draw(3); paint(); }, { kind: '' });
    const close = (v) => { removeEventListener('keydown', onKey); panel.remove(); engine.show(before); place.dispose(); resolve(v); };
    const onKey = (e) => { if (e.key === 'Escape' && me.name) close(null); };
    addEventListener('keydown', onKey);
    panel.append(
      el('div', { class: 'tete' }, el('h1', { id: 'qui', text: 'Qui es-tu ?' }), me.name && button('Annuler', () => close(null), { kind: 'nuit' })),
      el('div', { class: 'corps' }, el('label', { class: 'etiquette' }, 'Pseudo', name), error, el('div', { class: 'reglages' }, rows.map((r) => r.row))),
      el('div', { class: 'pied' }, random, el('button', { class: 'btn laiton grand', type: 'submit' }, me.name ? 'Enregistrer' : 'C’est parti')));
    panel.noValidate = true;
    panel.addEventListener('submit', (e) => { e.preventDefault(); const v = name.value.trim().slice(0, 16); if (!v) { error.hidden = false; name.setAttribute('aria-invalid', 'true'); name.focus(); sfx.error(); engine.relayout(); return; } sfx.good(); saveMe({ name: v, look }); close({ name: v, look: me.look }); });
    root.append(panel);
    paint();
    engine.show(place);
    if (!me.name || matchMedia('(hover: hover)').matches) name.focus({ preventScroll: true });
  });
}
