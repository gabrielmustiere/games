/* JOUEURS du salon — liste, présence, victoires, vocal, lien d'invitation. Commun au salon et à la partie. */
import { el, button, swap } from '../ui/components.js';
import { portrait } from '../engine/props/avatar.js';
import { me, lookOf, plural, sfx, toast } from './core.js';
import { voice } from './voice.js';

export function peopleList(state, { onProfile } = {}) {
  return el('ul', { class: 'joueurs', 'aria-label': 'Joueurs' }, state.players.map((p) => {
    const mine = p.id === me.pid; const wins = state.wins[p.id] || 0;
    const bits = [!p.online && 'Hors ligne', state.match && !p.seated && 'Spectateur', p.voice === 'on' && 'Dans le vocal', p.voice === 'muted' && 'Micro coupé'].filter(Boolean);
    return el('li', { class: `joueur ${p.online ? '' : 'absent'} ${voice.isSpeaking(p.id) ? 'parle' : ''}`, 'data-pid': p.id },
      el('img', { src: portrait(lookOf(p)).toURL(), alt: '' }),
      el('div', { class: 'qui' }, el('span', { class: 'nom' }, p.name, mine && el('em', { text: ' (toi)' })), bits.length > 0 && el('span', { class: 'etat', text: bits.join(' · ') })),
      wins > 0 && el('span', { class: 'compteur petit', title: plural(wins, 'partie gagnée', 'parties gagnées') }, el('span', { class: 'sr', text: 'Victoires : ' }), el('i', { class: 'etoile', 'aria-hidden': 'true' }), String(wins)),
      mine && onProfile && button('Modifier', onProfile, { kind: 'nuit', 'data-k': 'profil', 'aria-label': 'Modifier mon pseudo et mon avatar' }));
  }));
}
export function voiceBar(state) {
  const { active, muted, busy } = voice;
  const others = state.players.filter((p) => p.voice && p.id !== me.pid).length;
  const waiting = voice.peerCount() - voice.connectedCount();
  const text = !active ? (others ? `${plural(others, 'joueur')} dans le vocal` : 'Discutez en jouant, de navigateur à navigateur.') : others === 0 ? 'Tu es seul dans le vocal.' : `${plural(others, 'autre')} dans le vocal${waiting > 0 ? ', connexion…' : ''}. Touche M : micro.`;
  return el('div', { class: 'vocal' }, el('div', { class: 'rang' },
    !active && button(busy ? 'Connexion…' : 'Rejoindre le vocal', () => { sfx.unlock(); voice.join(); }, { disabled: busy, 'data-k': 'vocal' }),
    active && button(muted ? 'Micro coupé' : 'Micro ouvert', () => voice.toggleMute(), { kind: muted ? 'rouge' : '', 'aria-pressed': String(!muted), 'data-k': 'micro' }),
    active && button('Quitter', () => voice.leave(), { kind: 'nuit', 'data-k': 'vocal' })), el('p', { class: 'discret', 'aria-live': 'polite', text }));
}
export async function copyLink(id, coin) {
  const url = `${location.origin}/s/${id}`; let ok = false;
  try { await navigator.clipboard.writeText(url); ok = true; } catch {
    const t = el('textarea', { style: 'position:fixed;opacity:0' }); t.value = url; document.body.append(t); t.select();
    try { ok = document.execCommand('copy'); } catch { ok = false; } t.remove();
  }
  sfx.coin(); toast(ok ? 'Lien copié, envoie-le à tes amis' : url, ok ? 2600 : 8000);
  if (ok && coin) { coin.classList.add('fait'); setTimeout(() => coin.classList.remove('fait'), 1800); }
}
export function invite(id) {
  const coin = el('button', { class: 'jeton', type: 'button', 'data-k': 'lien', 'aria-label': 'Copier le lien d’invitation', title: 'Copier le lien', onclick: () => copyLink(id, coin) });
  return el('div', { class: 'invite' }, coin, el('div', {}, el('span', { class: 'etat', text: 'Copie le lien, ou donne ce code' }), el('b', { class: 'code-salon', text: id })));
}

/** Tiroir « Salon » pendant une partie : joueurs, vocal, lien, abandon */
export function openPeople(getState, { id, onProfile, onStop, onSettings, canStop }) {
  const body = el('div', { class: 'dialogue' });
  const d = el('dialog', { class: 'panneau tiroir-salon', 'aria-label': 'Salon' }, body);
  const paint = () => { const s = getState(); if (!s) { d.close(); return; } swap(body, el('div', { class: 'tete' }, el('h2', { text: 'Salon' }), button('Fermer', () => d.close(), { kind: 'nuit', 'data-k': 'fermer' })), peopleList(s, { onProfile: () => { d.close(); onProfile(); } }), voiceBar(s), invite(id), button('Réglages', () => { d.close(); onSettings(); }, { kind: 'nuit', 'data-k': 'reglages' }), canStop(s) && button('Abandonner la partie', () => { d.close(); onStop(); }, { kind: 'rouge', 'data-k': 'stop' })); };
  d.paint = paint;
  d.addEventListener('close', () => d.remove());
  d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
  paint(); document.body.append(d); d.showModal();
  return d;
}
