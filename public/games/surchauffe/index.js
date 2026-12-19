/* SURCHAUFFE — interface et accord avec la scène */
import { el, button, swap } from '../../ui/components.js';
import { handDock } from '../common/handdock.js';
import { present, points, cardName, stateOf, cardsOf, valueOf } from './present.js';
import { SurchauffeScene, DECK, STOVE, ACTION as SPOT } from './scene.js';
import { face, mini } from './faces.js';

export const css = '/games/surchauffe/surchauffe.css';

export function create(c) {
  const scene = new SurchauffeScene(c.place); const D = handDock(c, { label: 'Ton réacteur', onPlay() {} }); const { head, controls, spoken, mine, hand } = D;
  const you = (pid) => (pid === c.me ? 'Toi' : c.name(pid)); const does = (pid, tu, il) => (pid === c.me ? `Tu ${tu}` : `${c.name(pid)} ${il}`);
  const pic = (x) => el('img', { class: 'restante', src: mini(x).toURL(), alt: cardName(x), title: cardName(x) });
  const lamps = (n) => el('span', { class: 'valeurs', role: 'img', 'aria-label': `${n} valeurs différentes sur 7` }, Array.from({ length: 7 }, (_, i) => el('i', { class: i < n ? 'perle' : 'perle vide' })));
  const risk = (r) => el('span', { class: `risque ${r >= 40 ? 'fort' : r >= 20 ? 'moyen' : ''}`, title: 'Part de la pioche qui te ferait surchauffer' }, el('span', { class: 'jauge', 'aria-hidden': 'true' }, el('i', { style: `width:${Math.min(100, r)}%` })), `Risque ${r} %`);
  const badge = (s) => s?.text && el('b', { class: `etat-${s.key}`, text: s.text });

  function paint() {
    const v = c.view; const m = present(v, { me: c.me, name: c.name, online: c.online });
    head.replaceChildren(el('b', { class: 'titre', text: m.title }), el('span', { class: 'annonces', text: `Objectif : ${m.goal} points` }));
    D.setStatus(m.status, m.yours);
    swap(controls, ...(m.results ? [results(m)] : [
      m.aim && el('div', { class: 'panneau bid-pad cibles' }, el('p', { text: m.aim.ask }), el('div', { class: 'rang' }, m.aim.targets.map((pid) => button([c.face(pid), you(pid)], () => c.act({ type: 'target', target: pid }), { kind: 'laiton', 'data-target': pid, 'data-k': `t${pid}` }))), m.queued > 0 && el('p', { class: 'discret', text: `${m.queued} autre${m.queued > 1 ? 's' : ''} action${m.queued > 1 ? 's' : ''} en attente` })),
      m.draw && button('Piocher', () => c.act({ type: 'draw' }), { kind: 'rouge', big: true, 'data-draw': true, 'data-k': 'draw' }),
      m.stop && button(m.stop.ok ? `Stop : ${points(m.stop.points)}` : 'Stop', () => c.act({ type: 'stop' }), { kind: 'laiton', big: true, 'data-stop': true, 'data-k': 'stop', disabled: !m.stop.ok, title: m.stop.ok ? 'Tu encaisses et tu sors de la manche' : 'Il faut au moins une carte énergie' }),
      m.late && button(`Jouer pour ${c.name(m.late)}`, () => c.act({ type: 'afk' }), { kind: 'nuit', 'data-afk': true, 'data-k': 'afk' })]));
    spoken.textContent = m.results ? '' : v.players.filter((p) => p.id !== c.me && p.cards.length).map((p) => `${c.name(p.id)} : ${cardsOf(v, p).map((x) => (x[0] === 'E' ? valueOf(x) : x === 'SHIELD' ? 'bouclier' : x === 'X2' ? '×2' : `+${valueOf(x)}`)).join(' ')}`).join(' · ');
    spoken.classList.toggle('montre', v.players.length > 4); mine.hidden = !m.mine; if (m.mine) mine.replaceChildren(...[el('span', { class: 'plis' }, el('b', { text: String(m.results ? v.results.find((r) => r.pid === c.me).points : m.mine.potential) }), m.state.key === 'vol' ? ' en jeu' : ` point${(m.results ? v.results.find((r) => r.pid === c.me).points : m.mine.potential) > 1 ? 's' : ''}`), lamps(m.mine.distinct), m.hot != null && risk(m.hot), badge(m.state), el('span', { class: 'discret', text: `Total : ${m.mine.total}` })].filter(Boolean));
    const seen = new Map(); hand.sync(m.hand.map((card) => { const n = seen.get(card) || 0; seen.set(card, n + 1); return { id: `${card}${n}`, pix: face(card), label: cardName(card), playable: false, data: { card }, mark: n > 0 }; }), { calm: m.state?.key !== 'saute' });
    return m;
  }
  const results = (m) => el('div', { class: 'panneau resultats' }, el('table', { class: 'results' }, el('thead', {}, el('tr', {}, ['Joueur', 'Réacteur', 'Manche', 'Total'].map((t) => el('th', { scope: 'col', text: t })))),
    el('tbody', {}, m.results.map((r) => el('tr', { class: r.status === 'busted' ? 'perd' : 'juste', 'data-pid': r.pid }, el('th', { scope: 'row' }, c.face(r.pid), el('span', { text: you(r.pid) })), el('td', {}, el('div', { class: 'restes' }, r.cards.map(pic))), el('td', {}, `+${r.points}`, r.status === 'busted' ? el('span', { class: 'ecart', text: ' surchauffe' }) : r.status === 'hyper' && el('span', { class: 'ecart', text: ' dont 15' })), el('td', {}, el('b', { text: String(r.total) })))))),
  m.next && button('Manche suivante', () => c.act({ type: 'next' }), { kind: 'laiton', big: true, 'data-next': true, 'data-k': 'next' }));

  return {
    update(v, events, { first }) {
      const m = paint(); const done = scene.update(v, { me: m.mine ? c.me : null, first }); c.place.setTurn(v.turn ?? v.chooser ?? v.winners?.[0] ?? null);
      c.anchor('pioche', DECK.clone().setY(2), [32, 34]); c.anchor('fourneau', STOVE.clone().setY(2), [34, 40]); c.anchor('action', v.pending ? SPOT.clone().setY(2) : null, [34, 26]);
      const flash = new Set(); let drawn = 0;
      for (const e of events) {
        if (e.pid) flash.add(e.target ?? e.pid);
        switch (e.type) {
          case 'draw': if (!drawn++) c.sfx.card(); if (e.pid === c.me && e.card[0] !== 'E') c.toast(cardName(e.card)); break;
          case 'bust': done.then(() => (e.pid === c.me ? c.sfx.boom() : c.sfx.bad())); c.toast(`${does(e.pid, 'surchauffes', 'surchauffe')} : deux fois ${valueOf(e.card)} !`); break;
          case 'shield': c.sfx.chime(); c.toast(`${e.pid === c.me ? 'Ton bouclier' : `Le bouclier de ${c.name(e.pid)}`} absorbe le ${valueOf(e.card)}`); break;
          case 'gainShield': c.say(e.pid, 'Un bouclier !'); break;
          case 'giveShield': c.toast(`${does(e.pid, 'donnes', 'donne')} un bouclier à ${e.target === c.me ? 'toi' : c.name(e.target)}`); break;
          case 'hyper': done.then(() => { c.sfx.win(); c.place.celebrate(v.round); }); c.toast(`${does(e.pid, 'passes', 'passe')} en hyperespace : +15 !`); break;
          case 'stop': c.sfx.thud(); c.say(e.pid, `Stop : ${points(e.score)}`); break;
          case 'gel': c.sfx.chime(); c.toast(`Gel : ${e.target === c.me ? 'tu encaisses' : `${c.name(e.target)} encaisse`} ${points(e.score)}`); break;
          case 'turbo': c.sfx.alert(); c.toast(`Turbo : 3 cartes pour ${e.target === c.me ? 'toi' : c.name(e.target)}`); break;
          case 'round': c.sfx.whoosh(); break;
          case 'roundEnd': { const r = e.results.find((x) => x.pid === c.me); if (r?.points) done.then(() => c.sfx.good()); break; }
          default:
        }
      }
      requestAnimationFrame(() => flash.forEach((pid) => c.flash(pid)));
      D.yourTurn(`${v.round}:${v.phase}:${v.turn}:${v.chooser}:${v.queued}:${m.hand.length}`, m.yours, first);
    },
    tag(pid) { const v = c.view; const p = v.players.find((x) => x.id === pid); const s = stateOf(v, p); const r = v.results?.find((x) => x.pid === pid); return [el('span', { class: 'plis' }, el('b', { text: String(r ? r.points : p.potential) }), p.risk != null && !r ? ` · risque ${p.risk} %` : ` point${(r ? r.points : p.potential) > 1 ? 's' : ''}`), badge(s), el('span', { class: 'discret', text: `Total : ${p.total}` })]; },
    recap: (v) => results(present(v, { me: c.me, name: c.name })),
    dispose() { scene.dispose(); D.dispose(); },
  };
}
