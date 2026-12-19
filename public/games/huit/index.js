/* 8 AMÉRICAIN — interface et accord avec la scène */
import { el, button, swap } from '../../ui/components.js';
import { inFront } from '../../engine/props/table.js';
import { handDock } from '../common/handdock.js';
import { present, cards, SUITS, rankOf, cardName } from './present.js';
import { HuitScene, TALON, PILE } from './scene.js';
import { face, mini, sign } from './faces.js';

export const css = '/games/huit/huit.css';

export function create(c) {
  const scene = new HuitScene(c.place); let eight = null; let prev = null;
  const D = handDock(c, { onPlay: (card) => { if (rankOf(card) === '8') { eight = card; c.sfx.click(); paint(); controls.querySelector('[data-pick]')?.focus(); } else c.act({ type: 'play', card }); } });
  const { head, controls, spoken, mine, hand } = D;
  const pic = (s, color = null) => el('img', { class: 'signe', src: sign(s, color).toURL(), alt: '' });
  const you = (pid) => (pid === c.me ? 'Toi' : c.name(pid));

  function paint() {
    const v = c.view; const m = present(v, { me: c.me, name: c.name, online: c.online, eight }); if (!m.picking) eight = null;
    head.replaceChildren(...[el('b', { class: 'titre', text: m.title }), el('span', { class: 'demande', 'aria-label': `Couleur demandée : ${SUITS[m.suit]}` }, pic(m.suit), el('b', { text: SUITS[m.suit] })),
      m.penalty ? el('span', { class: 'penalite', 'aria-label': `Pénalité : ${m.penalty} cartes`, text: `+${m.penalty}` }) : null, m.dir === -1 && el('span', { class: 'inverse', text: 'Sens inversé' }), el('span', { class: 'annonces', text: `Fin à ${m.limit} points` })].filter(Boolean));
    D.setStatus(m.status, m.myTurn);
    swap(controls, ...(m.results ? [bill(m, v)] : m.picking ? [el('div', { class: 'panneau bid-pad' }, el('p', { text: 'Ton 8 change la couleur' }), el('div', { class: 'rang' }, Object.keys(SUITS).map((s) => button('', () => { const card = eight; eight = null; c.act({ type: 'play', card, suit: s }); }, { kind: 'laiton couleur', 'data-pick': s, 'data-k': `pick${s}`, 'aria-label': SUITS[s] })), button('Annuler', () => { const card = eight; eight = null; paint(); hand.root.querySelector(`[data-card="${card}"]`)?.focus(); }, { kind: 'nuit', 'data-k': 'annuler' })))] : [
      m.draw && button(m.draw, () => c.act({ type: 'draw' }), { kind: m.penalty ? 'rouge' : 'nuit', 'data-draw': true, 'data-k': 'draw' }), m.pass && button('Passer', () => c.act({ type: 'pass' }), { kind: 'nuit', 'data-pass': true, 'data-k': 'pass' }),
      m.announce && button('Carte !', () => c.act({ type: 'announce' }), { kind: 'laiton', 'data-announce': true, 'data-k': 'annonce', title: 'À annoncer quand il te reste une carte' }), ...m.denounce.map((pid) => button(`Dénoncer ${c.name(pid)}`, () => c.act({ type: 'denounce', target: pid }), { kind: 'rouge', 'data-denounce': pid, 'data-k': `den${pid}`, title: 'Plus qu’une carte, et rien annoncé : 2 cartes de pénalité' }))]));
    for (const b of controls.querySelectorAll('[data-pick]')) b.append(pic(b.dataset.pick, { H: 'rouge', D: 'rouge' }[b.dataset.pick] || 'nuit0'));
    spoken.textContent = m.results ? '' : `Défausse : ${cardName(v.top)}. Sens ${v.dir === 1 ? 'normal' : 'inversé'}.`;
    mine.hidden = !m.mine; if (m.mine) mine.replaceChildren(...info(m.mine));
    hand.sync(m.hand.map((h) => ({ id: h.card, pix: face(h.card), label: h.label, playable: h.playable, mark: h.chosen, data: { card: h.card } })), { calm: !m.myTurn });
    return m;
  }
  const info = (p) => [el('span', { class: 'plis' }, 'Score ', el('b', { text: String(p.score) })), p.announced && el('b', { class: 'crie', 'data-crie': p.id, text: 'Carte !' })].filter(Boolean);
  function bill(m, v) {
    return el('div', { class: 'panneau resultats addition' }, el('table', { class: 'results' }, el('thead', {}, el('tr', {}, ['Joueur', 'Cartes restantes', 'Manche', 'Total'].map((t) => el('th', { scope: 'col', text: t })))),
      el('tbody', {}, m.results.map((r) => el('tr', { class: r.points ? 'perd' : 'juste', 'data-pid': r.pid }, el('th', { scope: 'row' }, c.face(r.pid), el('span', { text: you(r.pid) })), el('td', {}, el('div', { class: 'restes' }, r.hand.length ? r.hand.map((h) => el('img', { class: 'restante', src: mini(h).toURL(), alt: cardName(h) })) : el('span', { class: 'ecart', text: 'Main vide !' }))), el('td', { text: `+${r.points}` }), el('td', {}, el('b', { text: String(r.score) })))))),
    el('p', { class: 'discret', text: `La partie s’arrête à ${v.limit} points. Le plus petit score gagne.` }), m.next && button('Manche suivante', () => c.act({ type: 'next' }), { kind: 'laiton', big: true, 'data-next': true, 'data-k': 'next' }));
  }

  return {
    update(v, events, { first }) {
      if (v.turn !== c.me || v.phase !== 'play') eight = null;
      const by = events.findLast?.((e) => e.type === 'play')?.pid ?? (prev && prev.manche === v.manche ? prev.turn : null);
      const m = paint(); const done = scene.update(v, { me: c.me, first, events, by }); prev = v;
      c.place.setTurn(v.phase === 'play' ? v.turn : v.winnerOfManche);
      c.anchor('talon', TALON.clone().setY(2), [36, 30]); c.anchor('defausse', PILE.clone().setY(2), [36, 30]); c.anchor('enseigne', scene.sign.position.clone().setY(2.35), [44, 40]); c.anchor('sens', inFront({ angle: Math.PI / 4 }, 1.75).setY(2), [104, 14]);
      const flash = new Set();
      for (const e of events) {
        if (e.type === 'play') { c.sfx.card(); if (rankOf(e.card) === '8') { c.sfx.chime(); c.toast(`${e.pid === c.me ? 'Tu demandes' : `${c.name(e.pid)} demande`} ${SUITS[e.suit].toLowerCase()}`); } if (rankOf(e.card) === '2' && v.penalty) c.sfx.alert(); }
        if (e.type === 'skip') { c.say(e.pid, 'Je passe…'); if (e.pid === c.me) c.toast('Tu passes ton tour'); }
        if (e.type === 'reverse') { c.sfx.whoosh(); c.toast('Le sens du jeu change'); }
        if (e.type === 'draw') { c.sfx.draw(e.count); flash.add(e.pid); if (e.penalty) { c.toast(`${e.pid === c.me ? 'Tu pioches' : `${c.name(e.pid)} pioche`} ${cards(e.count)}`); if (e.pid === c.me) c.sfx.bad(); } }
        if (e.type === 'announce') { c.sfx.alert(); c.say(e.pid, 'Carte !'); flash.add(e.pid); }
        if (e.type === 'denounce') { c.sfx.bad(); flash.add(e.target); c.toast(`${e.pid === c.me ? 'Tu dénonces' : `${c.name(e.pid)} dénonce`} ${e.target === c.me ? 'ton oubli' : c.name(e.target)} : +2`); }
        if (e.type === 'manche') c.sfx.draw(8);
        if (e.type === 'mancheEnd') done.then(() => (e.pid === c.me ? c.sfx.good() : c.sfx.trick()));
      }
      requestAnimationFrame(() => flash.forEach((pid) => c.flash(pid)));
      D.yourTurn(`${v.manche}:${v.phase}:${v.turn}:${v.top}:${v.hasDrawn}`, m.myTurn, first, { cards: true });
    },
    tag: (pid) => { const p = c.view.players.find((x) => x.id === pid); return [el('b', { class: p.count === 1 ? 'derniere' : '', text: cards(p.count) }), ...info(p)]; },
    recap: (v) => bill(present(v, { me: c.me, name: c.name }), v),
    dispose() { scene.dispose(); D.dispose(); },
  };
}
