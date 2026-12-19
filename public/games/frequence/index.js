/* FRÉQUENCE — interface et accord avec la scène. Le poste (indice, réglette, extrêmes) reste en place d'un état à l'autre :
   on peut glisser l'aiguille pendant que les autres la tournent aussi. */
import { el, button, swap } from '../../ui/components.js';
import { handDock } from '../common/handdock.js';
import { present, duty, history, ending, headline } from './present.js';
import { FrequenceScene, RADIO } from './scene.js';

export const css = '/games/frequence/frequence.css';
const SEND = 110; const clamp = (n) => Math.max(0, Math.min(100, Math.round(n)));

export function create(c) {
  const scene = new FrequenceScene(c.place); let prev = null; let log = false; let local = null; let until = 0; let dragging = false; let pending = null; let timer = null; let sent = 0; let controlsKey = null; let calm = null;
  const left = el('span', { class: 'extreme gauche' }); const right = el('span', { class: 'extreme droite' }); const clueBox = el('p', { class: 'afficheur' }); const zones = el('div', { class: 'secteurs', 'aria-hidden': 'true' }); const needle = el('div', { class: 'aiguille', 'aria-hidden': 'true' }); const track = el('div', { class: 'piste' }, zones, needle);
  const dial = el('div', { class: 'cadran', 'data-cadran': true, role: 'slider', tabindex: '0', 'aria-label': 'Aiguille', 'aria-valuemin': '0', 'aria-valuemax': '100' }, track); const readout = el('p', { class: 'lecture-cadran' });
  const post = el('div', { class: 'poste', role: 'group', 'aria-label': 'Poste de radio' }, clueBox, dial, el('div', { class: 'extremes' }, left, right), readout); const sheet = el('section', { class: 'antenne panneau', 'aria-label': 'Journal d’antenne', hidden: true });
  const D = handDock(c, { body: post, reserve: [190, 110], side: (w, h) => (w >= 700 && h < 480 ? 420 : 0) }); const { head, controls, mine } = D; c.hud.append(sheet);
  const you = (pid) => (pid === c.me ? 'Toi' : c.name(pid)); sheet.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); toggle(); } });
  function toggle() { log = !log; c.sfx.click(); paint(); (log ? sheet : mine).querySelector('button')?.focus({ preventScroll: true }); }

  // --- l'aiguille : mouvement immédiat chez soi, envoyé aux autres au plus neuf fois par seconde ---
  const mineNow = () => local != null && (dragging || Date.now() < until) && c.view.phase === 'guess'; const shown = () => (mineNow() ? local : c.view.dial); const canTune = () => c.view.phase === 'guess' && c.seated && c.view.guessers.includes(c.me);
  function flush() { clearTimeout(timer); timer = null; if (pending == null) return Promise.resolve(); const pos = pending; pending = null; sent = Date.now(); until = Date.now() + 1000; return c.act({ type: 'dial', pos }); }
  function move(to) { if (!canTune()) return; const p = clamp(to); if (p === shown() && mineNow()) return; local = pending = p; until = Date.now() + 1000; c.sfx.tick(); point(); const wait = SEND - (Date.now() - sent); if (wait <= 0) flush(); else timer ??= setTimeout(flush, wait); }
  async function lock() { dragging = false; await flush(); c.act({ type: 'lock' }); }
  const at = (e) => { const r = track.getBoundingClientRect(); return ((e.clientX - r.left) / r.width) * 100; };
  dial.addEventListener('pointerdown', (e) => { if (!canTune()) return; dragging = true; dial.setPointerCapture(e.pointerId); move(at(e)); }); dial.addEventListener('pointermove', (e) => { if (dragging) move(at(e)); }); for (const t of ['pointerup', 'pointercancel']) dial.addEventListener(t, () => { if (!dragging) return; dragging = false; until = Date.now() + 1000; flush(); });
  dial.addEventListener('keydown', (e) => { const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 5, PageDown: -5 }[e.key]; if (step) { e.preventDefault(); move(shown() + step * (e.shiftKey && Math.abs(step) === 1 ? 5 : 1)); } else if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); move(e.key === 'Home' ? 0 : 100); } else if (e.key === 'Enter' && canTune()) { e.preventDefault(); lock(); } });
  function point() {
    const v = c.view; const p = shown(); needle.style.left = `${p}%`; dial.setAttribute('aria-valuenow', String(p)); dial.setAttribute('aria-valuetext', `${p}, entre ${left.textContent} et ${right.textContent}`); scene.tune(p); const m = v.result && (v.phase === 'reveal' || v.phase === 'over') ? v.result : null;
    readout.replaceChildren(...[m ? el('span', {}, 'Cible ', el('b', { text: String(m.target) })) : v.target != null && el('span', { class: 'secret' }, 'Cible ', el('b', { text: String(v.target) }), ' · toi seul la vois'), v.phase !== 'clue' && el('span', {}, 'Aiguille ', el('b', { text: String(p) })), m && el('span', {}, 'Écart ', el('b', { text: String(m.gap) })), v.phase === 'guess' && v.dialBy && el('span', { class: 'tourneur' }, c.face(v.dialBy), v.dialBy === c.me ? 'tu tournes' : `${c.name(v.dialBy)} tourne`)].filter(Boolean));
  }

  // --- commandes ---
  const input = el('input', { class: 'champ', id: 'emission', maxlength: '30', placeholder: 'Ton indice', autocomplete: 'off', spellcheck: 'false', 'aria-label': 'Ton indice', 'data-k': 'emission' });
  const emit = async () => { const clue = input.value.trim(); if (!clue) { c.sfx.error(); c.toast('Écris un indice'); if (!c.demo) input.focus(); return; } if (await c.act({ type: 'clue', clue }) && !c.demo) input.value = ''; }; input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); emit(); } });
  const reroll = button('Autre spectre (1 fois)', () => c.act({ type: 'reroll' }), { kind: 'nuit', 'data-reroll': true, 'data-k': 'reroll' }); const form = el('div', { class: 'panneau emission' }, el('div', { class: 'ligne-indice' }, input, button('Émettre', emit, { kind: 'rouge', 'data-emettre': true, 'data-k': 'emettre' })), el('p', { class: 'discret', text: 'Un mot ou une courte idée, jamais de nombre.' }), reroll);
  const nudge = (d) => button(d > 0 ? `+${d}` : `−${-d}`, () => move(shown() + d), { kind: 'nuit', 'data-d': String(d), 'data-k': `d${d}`, 'aria-label': `${d > 0 ? 'Plus' : 'Moins'} ${Math.abs(d)}` });
  const verdict = (r) => el('div', { class: `bilan pts${r.pts}` }, el('b', { class: 'points', text: `+${r.pts}` }), el('span', { text: r.team ? `pour ${r.team}` : `point${r.pts > 1 ? 's' : ''}` }), r.bet && el('span', { class: `pari ${r.bet.ok ? 'gagne' : ''}`, text: r.bet.none ? 'Pas de pari' : `${you(r.bet.by)}, pari ${r.bet.side} : ${r.bet.ok ? `gagné, +1 pour ${r.bet.team}` : 'perdu'}` }));
  function commands(m) {
    if (m.form) return [form]; const act = (a) => () => c.act(a);
    return [m.tune ? el('div', { class: 'reglage' }, nudge(-5), nudge(-1), button('Verrouiller', lock, { kind: 'laiton', 'data-lock': true, 'data-k': 'lock' }), nudge(1), nudge(5)) : m.lock && button('Personne ne règle : verrouiller', lock, { kind: 'nuit', 'data-lock': true, 'data-k': 'lock' }),
      m.bet && el('div', { class: 'reglage paris' }, button('À gauche', act({ type: 'bet', side: 'left' }), { kind: 'laiton', big: true, 'data-side': 'left', 'data-k': 'left' }), button('À droite', act({ type: 'bet', side: 'right' }), { kind: 'laiton', big: true, 'data-side': 'right', 'data-k': 'right' })),
      m.result && c.view.phase === 'reveal' && el('div', { class: 'panneau fin-manche' }, verdict(m.result), m.next && button('Manche suivante', act({ type: 'next' }), { kind: 'laiton', big: true, 'data-next': true, 'data-k': 'next' })), m.skip && button(m.skip, act({ type: 'skip' }), { kind: 'nuit', 'data-skip': true, 'data-k': 'skip' })];
  }
  const table = (v) => { const teams = v.mode === 'teams'; return el('table', { class: 'results journal-antenne' }, el('thead', {}, el('tr', {}, ['Indice', 'Cible', 'Aiguille', 'Points', teams && 'Pari'].filter(Boolean).map((t) => el('th', { scope: 'col', text: t })))), el('tbody', {}, history(v).map((h) => el('tr', {}, el('th', { scope: 'row' }, el('div', {}, el('b', { text: `« ${h.clue} »` }), el('span', { class: 'discret', text: `${h.left} ↔ ${h.right}` }), el('span', { class: 'discret', text: h.team ? `${you(h.emitter)}, ${h.team}` : you(h.emitter) }))), el('td', { text: String(h.target) }), el('td', { text: String(h.dial) }), el('td', { class: `pts${h.pts}`, text: `+${h.pts}` }), teams && el('td', { text: h.bet ?? '-' }))))); };
  const info = (pid, v) => { const t = v.players.find((p) => p.id === pid)?.team; const d = duty(v, pid); return [t != null && el('span', { class: `station s${t}`, text: v.teams[t].name }), d && el('b', { class: `role-onde ${d === 'Émet' ? 'emet' : ''}`, text: pid !== c.me ? d : { Émet: 'Tu émets', Règle: 'Tu règles', Parie: 'Tu paries' }[d] })].filter(Boolean); };

  function paint() {
    const v = c.view; const m = present(v, { me: c.me, name: c.name, online: c.online });
    head.replaceChildren(el('b', { class: 'titre', text: m.title }), m.common ? el('span', { class: 'commun' }, 'Score ', el('b', { text: String(m.common.score) }), ` / ${m.common.max} · objectif ${m.common.need}`) : el('span', { class: 'stations' }, m.score.map((s, i) => el('span', { class: `station s${i} ${s.active ? 'active' : ''}`, 'data-station': String(i) }, s.name, el('b', { text: String(s.score) })))));
    D.setStatus(m.status, m.yours); left.textContent = m.left; right.textContent = m.right; clueBox.classList.toggle('attente', !m.clue); clueBox.textContent = m.clue ? `« ${m.clue} »` : 'En attente de l’indice'; dial.classList.toggle('eteint', !m.live && !m.secret); dial.classList.toggle('reglable', m.tune); dial.classList.toggle('sans-aiguille', v.phase === 'clue'); if (m.tune) dial.removeAttribute('aria-disabled'); else dial.setAttribute('aria-disabled', 'true');
    zones.replaceChildren(...m.sectors.map((s) => el('i', { class: `z${s.pts}`, style: `left:${s.from - 0.5}%;width:${s.to - s.from + 1}%` }, s.to - s.from > 2 && String(s.pts))), ...(m.target != null ? [el('i', { class: 'repere-cible', style: `left:${m.target}%` })] : [])); zones.classList.toggle('ouvre', calm === false && !!m.result); point(); reroll.hidden = !m.form?.reroll;
    // les boutons ne sont refaits que si la commande change : un tour d'aiguille des autres n'avale pas un clic
    const key = JSON.stringify([v.phase, v.round, m.tune, m.lock, m.bet, m.skip, !!m.form, v.phase === 'reveal' && m.result, m.next]); if (key !== controlsKey) { controlsKey = key; swap(controls, ...commands(m)); }
    swap(mine, ...(m.mine ? info(c.me, v) : []), button('Journal', toggle, { kind: 'nuit', 'data-k': 'journal', 'aria-expanded': String(log), title: 'Toutes les manches jouées' })); sheet.hidden = !log; if (log) swap(sheet, el('h2', { text: 'Journal d’antenne' }), v.history.length ? table(v) : el('p', { text: 'Aucune manche jouée pour l’instant.' }), button('Fermer', toggle, { kind: 'nuit', 'data-k': 'fermer' })); return m;
  }

  return {
    update(v, events, { first }) {
      const round = !prev || prev.round !== v.round || prev.emitter !== v.emitter; if (round || (c.demo && prev !== v)) input.value = ''; if (v.phase !== 'guess' || round || c.demo) { local = null; dragging = false; pending = null; clearTimeout(timer); timer = null; } if (c.demo && prev !== v) log = false;
      const opened = !first && !!v.result && !prev?.result; calm = !(opened || (calm === false && prev?.result && v.round === prev.round)); const m = paint(); const done = scene.update(v, { prev, first, pos: shown() }); const key = `${v.round}:${v.phase}:${v.emitter}`; const fresh = !prev || `${prev.round}:${prev.phase}:${prev.emitter}` !== key; prev = v;
      c.place.setTurn(v.phase === 'clue' ? v.emitter : v.phase === 'guess' ? v.dialBy : v.winners?.[0] ?? null); c.anchor('radio', RADIO.clone().setY(2), [116, 70]);
      for (const e of events) switch (e.type) {
        case 'reroll': c.sfx.dice(); c.toast(`${e.pid === c.me ? 'Tu changes' : `${c.name(e.pid)} change`} de spectre`); break;
        case 'clue': c.sfx.chime(); c.say(e.pid, `« ${e.clue} »`); break;
        case 'dial': if (e.pid !== c.me) c.sfx.tick(); break;
        case 'lock': c.sfx.thud(); if (e.pid !== c.me) c.toast(`${c.name(e.pid)} verrouille à ${e.dial}`); break;
        case 'bet': c.sfx.token(1); c.say(e.pid, e.side === 'left' ? 'À gauche !' : 'À droite !'); break;
        case 'skip': c.toast(e.bet ? 'Pas de pari : équipe hors ligne' : `${c.name(e.from)} est hors ligne : ${e.to === c.me ? 'tu émets' : `${c.name(e.to)} émet`}`); break;
        case 'reveal': done.then(() => { if (e.pts === 4) { c.sfx.win(); if (v.phase !== 'over') c.place.celebrate(v.round); } else if (e.pts) c.sfx.good(); else c.sfx.bad(); }); break;
        case 'round': c.sfx.whoosh(); break;
        default:
      }
      if (fresh && !first && !c.demo && document.activeElement === document.body) { if (m.form && !matchMedia('(pointer: coarse)').matches) input.focus({ preventScroll: true }); else if (m.tune) dial.focus({ preventScroll: true }); }
      D.yourTurn(key, m.yours || m.next, first);
    },
    tag: (pid) => info(pid, c.view), title: headline, recap: (v) => el('div', { class: 'panneau resultats' }, el('p', { text: ending(v) }), table(v)),
    dispose() { clearTimeout(timer); scene.dispose(); D.dispose(); sheet.remove(); },
  };
}
