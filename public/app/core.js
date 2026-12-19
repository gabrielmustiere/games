/* SOCLE DE L'APPLICATION — identité locale, appels au serveur, messages, sons */
import { message } from '../ui/components.js';
import { defaultLook, decodeLook, encodeLook } from '../engine/look.js';
export { sfx } from './sfx.js';

export const $ = (s, root = document) => root.querySelector(s);
export const toast = message;

export const store = {
  get(k, d = null) { try { return localStorage.getItem('pixeltable.' + k) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('pixeltable.' + k, v); } catch { /* mode privé */ } },
};
const hex = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => b.toString(16).padStart(2, '0')).join('');

/** key : clé secrète, jamais montrée aux autres ; le serveur en dérive pid, l'identifiant public */
export const me = { key: store.get('key'), name: store.get('name', ''), look: store.get('look', ''), pid: null };
if (!me.key) { me.key = hex(16); store.set('key', me.key); }
export function saveMe({ name, look }) { me.name = name; me.look = encodeLook(look); store.set('name', name); store.set('look', me.look); }

/** Apparence d'un joueur : celle qu'il a choisie, sinon tirée de son identifiant */
export const lookOf = (p) => (p?.look ? decodeLook(p.look) : defaultLook(p?.id ?? ''));
export const myLook = () => (me.look ? decodeLook(me.look) : defaultLook(me.pid || me.key.slice(0, 4)));

export async function api(path, body) {
  const res = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || 'Erreur du serveur'), { status: res.status });
  return data;
}
export const playersLabel = (g) => `${g.min === g.max ? g.min : `${g.min} à ${g.max}`} joueur${g.max > 1 ? 's' : ''}`;
export const plural = (n, word, words = `${word}s`) => `${n} ${n > 1 ? words : word}`;
