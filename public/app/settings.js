/* RÉGLAGES — son, qualité d'image, mouvement */
import { el, button, choice } from '../ui/components.js';
import { sfx, store } from './core.js';
import { ambience } from './ambience.js';

export const readMotion = () => store.get('mouvement', 'auto');
export function applyMotion(engine) {
  const v = readMotion();
  const calm = v === 'reduit' || (v === 'auto' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  engine?.setReduced(calm);
  document.body.classList.toggle('calme', calm);
}
export function openSettings(engine) {
  const line = (label, note, control) => el('div', { class: 'ligne' }, el('div', {}, el('h3', { text: label }), note && el('p', { class: 'discret', text: note })), control);
  const d = el('dialog', { class: 'panneau', 'aria-labelledby': 'titre-reglages' }, el('div', { class: 'dialogue' },
    el('h2', { id: 'titre-reglages', text: 'Réglages' }),
    line('Sons', null, choice('Sons', [['on', 'Activés'], ['off', 'Coupés']], sfx.muted ? 'off' : 'on', (v) => { if ((v === 'off') !== sfx.muted) sfx.toggle(); sfx.click(); })),
    line('Ambiance', 'Un fond discret : le feu, la mer, la pluie… selon la table.', choice('Ambiance', [['off', 'Coupée'], ['on', 'Activée']], ambience.on ? 'on' : 'off', (v) => ambience.set(v === 'on'))),
    engine && !engine.flat && line('Image', 'Automatique : passe en lite si ton appareil peine.', choice('Image', [['auto', 'Auto'], ['full', 'Complet'], ['lite', 'Lite']], engine.quality.mode, (v) => engine.quality.set(v))),
    line('Mouvement', 'Réduit : pas de caméra qui bouge, tout arrive en place.', choice('Mouvement', [['auto', 'Selon l’appareil'], ['reduit', 'Réduit']], readMotion(), (v) => { store.set('mouvement', v); applyMotion(engine); })),
    el('div', { class: 'actions' }, button('Fermer', () => d.close(), { kind: 'laiton' }))));
  d.addEventListener('close', () => d.remove());
  d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
  document.body.append(d);
  d.showModal();
}
