/* PIMENT — interface et accord avec la scène */
import { el, button, swap } from '../../ui/components.js';
import { inFront } from '../../engine/props/table.js';
import { handDock } from '../common/handdock.js';
import { present, results, cardName, toggle, pts, SUITS } from './present.js';
import { PimentScene } from './scene.js';
import { face, mini, sign } from './faces.js';

export const css = '/games/piment/piment.css';

export function create(c) {
  const scene = new PimentScene(c.place); let picked = []; let round = null; let rolling = null;
  const D = handDock(c, { kind: 'piment', onPlay: (card) => {
    const v = c.view; if (v.phase !== 'pass') { c.act({ type: 'play', card }); return; }
    picked = toggle(picked, card, v.passCount); c.sfx.card(); paint();
  } });
  const { head, controls, spoken, mine, hand } = D;
  const you = (pid) => (pid === c.me ? 'Toi' : c.name(pid));
  const pic = (card) => el('img', { class: 'epice', src: mini(card).toURL(), alt: cardName(card), title: cardName(card) });
  const flame = () => el('img', { class: 'diable', src: sign('P').toURL(), alt: 'Piment du diable', title: 'A ramassé le Piment du diable : 40 points' });
  const tally = (p) => el('span', { class: 'plis' }, el('b', { text: String(p.points) }), ` point${p.points > 1 ? 's' : ''}`, p.devil && flame());

  function table(rows, next) {
    return el('div', { class: 'panneau resultats' }, el('table', { class: 'results' }, el('thead', {}, el('tr', {}, ['Joueur', 'Manche', 'Total'].map((t) => el('th', { scope: 'col', text: t })))),
      el('tbody', {}, rows.map((r) => el('tr', { class: r.best ? 'tete-de-course' : '', 'data-pid': r.pid }, el('th', { scope: 'row' }, c.face(r.pid), el('span', { text: you(r.pid) })), el('td', {}, `+${r.points}`, r.devil && flame()), el('td', {}, el('b', { text: String(r.score) })))))),
    el('p', { class: 'discret', text: 'Le plus petit total gagne.' }),
    next && button('Manche suivante', () => c.act({ type: 'next' }), { kind: 'laiton', big: true, 'data-next': true, 'data-k': 'next' }));
  }
  function paint() {
    const v = c.view; const m = present(v, { me: c.me, name: c.name, online: c.online, picked, rolling: !!rolling });
    head.replaceChildren(...[el('b', { class: 'titre', text: m.title }), m.goal && el('span', { class: 'annonces', text: m.goal }), m.devil && el('span', { class: 'sept', 'data-diable': m.devil }, pic(m.devil), el('span', { text: 'Piment du diable' }), el('b', { text: '40' }))].filter(Boolean));
    D.setStatus(m.status, m.yours);
    const k = m.controls;
    swap(controls, k && (k.kind === 'pass' ? button(`Donner ${k.n}/${k.max}`, () => { const cards = picked; c.act({ type: 'pass', cards }); }, { kind: 'laiton', big: true, 'data-give': true, 'data-k': 'give', disabled: !k.ok, 'aria-label': `Donner à ${c.name(k.to)} : ${k.n} sur ${k.max}` })
      : k.kind === 'given' ? el('p', { class: 'donnees' }, `Données à ${c.name(k.to)} :`, k.cards.map(pic))
        : k.kind === 'roll' ? button('Lancer le dé', () => c.act({ type: 'roll' }), { kind: 'rouge', big: true, 'data-roll': true, 'data-k': 'roll' })
          : table(k.rows, k.next)),
    ...m.autos.map((a) => button(a.text, () => c.act({ type: 'auto', target: a.target }), { kind: 'nuit', 'data-auto': a.target, 'data-k': `auto-${a.target}`, title: 'Hors ligne : un coup prudent sera joué à sa place' })));
    spoken.textContent = v.trick.length ? `Pli : ${v.trick.map((t) => `${t.pid === c.me ? 'toi' : c.name(t.pid)} ${cardName(t.card).toLowerCase()}${t.card === m.devil ? ' (le diable)' : ''}`).join(', ')}` : '';
    spoken.classList.toggle('montre', v.players.length > 5); c.hud.classList.toggle('foule', v.players.length > 6); mine.hidden = !m.mine; if (m.mine) mine.replaceChildren(...info(m.mine, v));
    hand.sync(m.hand.map((h) => ({ id: h.card, pix: face(h.card), playable: h.playable, pressed: h.picked, mark: h.got, note: h.devil ? '40' : null, data: { card: h.card, suit: h.card[0], ...(h.got && { recue: 1 }), ...(h.devil && { diable: 1 }) },
      label: `${cardName(h.card)}${h.devil ? ', Piment du diable, 40 points' : ''}${h.got ? ', reçue' : ''}` })), { calm: v.phase !== 'play' || !m.myTurn });
    return m;
  }
  const info = (p, v) => [v.phase !== 'pass' && tally(p), el('span', { class: 'discret', text: `Total : ${p.score}` }), v.dealer === p.id && v.phase !== 'over' && el('span', { class: 'donneur', text: 'Donneur' })].filter(Boolean);

  return {
    update(v, events, { first }) {
      const key = `${v.manche}:${v.phase}`; if (key !== round) { round = key; picked = []; } picked = picked.filter((x) => v.hand?.includes(x));
      const { done, win, roll } = scene.update(v, { me: c.me, first, events });
      if (roll) {
        rolling = roll; c.sfx.dice();
        roll.then(() => { if (rolling !== roll) return; rolling = null; const m = paint(); c.refresh(); c.sfx.alert(); if (events.length) c.toast(`Piment du diable : le 7 de ${SUITS[v.suit]} !`, 3200); D.yourTurn(`${v.manche}:dé`, m.yours, first); });
      } else if (v.phase !== 'play' || v.trick.length) rolling = null;
      const m = paint();
      c.place.setTurn(v.phase === 'score' || v.phase === 'over' ? v.trickWinner : v.turn);
      c.anchor('gagnant', win ? inFront(win, 0.32).setY(2) : null); c.anchor('de', scene.cup.position.clone().setY(2), [44, 40]); c.anchor('pli', v.trick.length ? inFront({ angle: Math.PI / 4 }, 1.7).setY(2) : null, [100, 60]);
      for (const p of v.players) { const s = c.place.seats.get(p.id); c.anchor(`braises-${p.id}`, p.points ? scene.kits.get(p.id).stack.object.position.clone().setY(2) : null, [30, 30]); c.anchor(`ecart-${p.id}`, v.phase === 'pass' && p.passed ? inFront(s, 0.9).setY(2) : null, [54, 30]); }
      for (const e of events) {
        if (e.type === 'auto') c.toast(`${e.by === c.me ? 'Tu joues' : `${c.name(e.by)} joue`} pour ${c.name(e.pid)}, hors ligne`);
        if (e.type === 'pass') { c.sfx.card(); if (e.pid !== c.me) requestAnimationFrame(() => c.flash(e.pid)); }
        if (e.type === 'exchange') { c.sfx.whoosh(); if (m.mine) c.toast(`Échange : tu reçois ${v.passCount} cartes de ${c.name(m.right)}`); }
        if (e.type === 'play') c.sfx.card();
        if (e.type === 'trick') done.then(() => { c.flash(e.pid); if (e.devil) { c.sfx.boom(); c.toast(`${e.pid === c.me ? 'Tu ramasses' : `${c.name(e.pid)} ramasse`} le Piment du diable : +40 !`, 3200); } else if (e.points) { c.sfx.thud(); c.say(e.pid, `Aïe : +${e.points}`); } else c.sfx.trick(); });
        if (e.type === 'mancheEnd') done.then(() => c.sfx.good());
        if (e.type === 'manche') { c.sfx.whoosh(); c.sfx.draw(10); c.toast(`Manche ${e.manche} : ${e.dealer === c.me ? 'tu donnes' : `${c.name(e.dealer)} donne`}`); }
      }
      if (!rolling) D.yourTurn(`${v.manche}:${v.phase}:${v.tricks}:${v.trick.length}:${m.yours}`, m.yours, first, { cards: m.choosing });
    },
    tag: (pid) => { const v = c.view; const p = v.players.find((x) => x.id === pid); return [v.phase === 'pass' && el('span', { class: p.passed ? 'a-donne' : '', text: p.passed ? 'A donné' : 'Choisit…' }), ...info(p, v)]; },
    recap: (v) => table(results(v), false),
    dispose() { scene.dispose(); D.dispose(); },
  };
}
