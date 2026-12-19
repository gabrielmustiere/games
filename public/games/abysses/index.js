/* ABYSSES — interface et accord avec la scène */
import { el, button, swap } from '../../ui/components.js';
import { inFront } from '../../engine/props/table.js';
import { handDock } from '../common/handdock.js';
import { present, cardName, the, failure, revealed, tally, KIND } from './present.js';
import { AbyssesScene } from './scene.js';
import { face, mini } from './faces.js';

export const css = '/games/abysses/abysses.css';

export function create(c) {
  const scene = new AbyssesScene(c.place); let comm = false;
  const list = el('ul', { class: 'missions', 'aria-label': 'Missions' });
  const D = handDock(c, { above: [list], onPlay: (card) => { if (comm) { const k = c.view.commOptions.find((o) => o.card === card)?.kind; comm = false; c.act({ type: 'comm', card, kind: k }); if (!c.demo) paint(); } else c.act({ type: 'play', card }); } });
  const { head, controls, spoken, mine, hand } = D;
  const badge = (t) => t && el('i', { class: 'jeton-ordre', text: t });
  const pic = (card) => el('img', { class: 'plaquette', src: mini(card).toURL(), alt: '' });
  const you = (pid) => (pid === c.me ? 'Toi' : c.name(pid));

  function paint() {
    const v = c.view; const m = present(v, { me: c.me, name: c.name, online: c.online, comm }); if (!m.talking) comm = false;
    head.replaceChildren(...[el('b', { class: 'titre', text: m.title }), el('span', { class: 'fond', role: 'img', 'aria-label': `Profondeur ${v.depth * 100} mètres sur ${v.goal * 100}` }, Array.from({ length: m.goal }, (_, i) => el('i', { class: m.over || i + 1 < m.depth ? 'fait' : i + 1 === m.depth ? 'ici' : '' }))), el('span', { class: 'annonces', text: `${m.goal * 100} m` }), m.attempt && el('span', { text: m.attempt })].filter(Boolean));
    list.replaceChildren(...m.missions.map((x) => el('li', { class: `mission ${x.state} ${x.owner === c.me ? 'a-moi' : ''}`, 'data-mission': x.card, 'aria-label': x.label }, badge(x.badge), pic(x.card), el('span', { class: 'qui', 'aria-hidden': 'true', text: x.owner ? you(x.owner) : 'À prendre' }), x.state && el('i', { class: 'sceau', 'aria-hidden': 'true' }))),
      ...(m.out ? [el('li', { class: 'mission hors-jeu', 'aria-label': `Hors jeu : ${cardName(m.out)}`, title: 'Carte retirée du paquet pour cette plongée' }, pic(m.out), el('span', { class: 'qui', 'aria-hidden': 'true', text: 'Hors jeu' }))] : []));
    D.setStatus(m.status, m.myTurn || m.talking);
    const k = m.controls;
    swap(controls, ...(!k ? [] : k.kind === 'draft' ? [el('div', { class: 'panneau bid-pad' }, el('p', { text: 'Quelle carte t’engages-tu à gagner ?' }), el('div', { class: 'rang' }, k.cards.map((x) => button('', () => c.act({ type: 'draft', card: x.card }), { kind: 'bois prise', 'data-draft': x.card, 'data-k': `m${x.card}`, 'aria-label': `Prendre la mission ${cardName(x.card)}` }))))]
      : k.kind === 'comm' ? [button('Annuler', () => { comm = false; paint(); controls.querySelector('[data-comm]')?.focus(); }, { kind: 'nuit', 'data-comm-cancel': true, 'data-k': 'annuler' })]
        : k.kind === 'auto' ? [button(`Jouer pour ${c.name(k.target)}`, () => c.act({ type: 'auto', target: k.target }), { kind: 'laiton', 'data-auto': k.target, 'data-k': 'auto' })]
          : [el('div', { class: `panneau fin-plongee ${k.ok ? 'ok' : 'ko'}` }, el('h2', { text: k.title }), el('p', { text: k.text }), k.next && button(k.ok ? 'Plongée suivante' : 'Réessayer', () => c.act({ type: 'next' }), { kind: 'laiton', big: true, 'data-next': true, 'data-k': 'next' }))]),
    m.canTalk && !m.talking && button('Révéler une carte', () => { comm = true; c.sfx.alert(); paint(); hand.root.querySelector('button:not([aria-disabled])')?.focus(); }, { kind: 'nuit', 'data-comm': true, 'data-k': 'comm', title: 'Une fois par plongée, entre deux plis : ta plus haute, ta plus basse ou ta seule carte d’une couleur' }));
    for (const b of controls.querySelectorAll('[data-draft]')) { const x = k.cards.find((y) => y.card === b.dataset.draft); b.append(...[badge(m.missions.find((y) => y.card === x.card).badge), pic(x.card)].filter(Boolean)); }
    spoken.textContent = v.trick.length ? `Pli : ${v.trick.map((t) => `${you(t.pid).toLowerCase() === 'toi' ? 'toi' : c.name(t.pid)} ${cardName(t.card)}`).join(', ')}` : '';
    mine.hidden = !m.mine; if (m.mine) mine.replaceChildren(...info(m.mine, v));
    hand.sync(m.hand.map((h) => ({ id: h.card, pix: face(h.card), playable: h.playable, data: { card: h.card, suit: h.card[0] }, mark: !!h.owner, note: h.kind ? KIND[h.kind] : null,
      label: `${cardName(h.card)}${h.kind ? `, ${KIND[h.kind]}` : ''}${h.owner ? `, mission de ${you(h.owner).toLowerCase() === 'toi' ? 'toi' : c.name(h.owner)}` : ''}` })), { calm: !m.talking && (v.phase !== 'play' || !m.myTurn) });
    return m;
  }
  const info = (p, v) => [el('span', { class: 'plis' }, 'Plis ', el('b', { text: String(p.won) })), v.captain === p.id && el('span', { class: 'donneur', text: 'Capitaine' }), p.comm ? el('span', { class: `revele ${p.comm.played ? 'jouee' : ''}`, 'data-revele': p.id, 'aria-label': `A révélé : ${revealed(p.comm, p.id === c.me)}` }, pic(p.comm.card), el('b', { text: KIND[p.comm.kind] })) : el('span', { class: 'discret', text: 'Peut révéler' })].filter(Boolean);

  return {
    update(v, events, { first }) {
      const m = paint(); const { done, win } = scene.update(v, { me: c.me, first, events });
      c.place.setTurn(v.phase === 'end' ? v.trickWinner : v.turn);
      c.anchor('gagnant', win ? inFront(win, 0.32).setY(2) : null); c.anchor('sous-marin', scene.gauge.position.clone().setY(2), [30, 56]);
      for (const p of v.players) { const s = c.place.seats.get(p.id); c.anchor(`pli-${p.id}`, v.trick.some((t) => t.pid === p.id) ? inFront(s, s.i === 0 ? 0.66 : 0.82).setY(2) : null, [34, 24]); }
      for (const e of events) {
        if (e.type === 'auto') c.toast(`${you(e.by) === 'Toi' ? 'Tu fais' : `${c.name(e.by)} fait`} jouer ${c.name(e.pid)}, hors ligne`);
        if (e.type === 'draft') { c.sfx.click(); c.say(e.pid, `Je prends ${the(e.card)}`); requestAnimationFrame(() => c.flash(e.pid)); }
        if (e.type === 'dive-start') c.toast(`Missions réparties : ${e.captain === c.me ? 'tu entames' : `${c.name(e.captain)} entame`}`);
        if (e.type === 'comm') { c.sfx.chime(); scene.pulse(e.pid); c.toast(`${you(e.pid)} : ${revealed(e, e.pid === c.me)}`); requestAnimationFrame(() => c.flash(e.pid)); }
        if (e.type === 'play') c.sfx.card();
        if (e.type === 'trick') done.then(() => c.sfx.trick());
        if (e.type === 'mission') done.then(() => { c.sfx.coin(); c.toast(`Mission réussie : ${the(e.card)}`); });
        if (e.type === 'fail') done.then(() => { c.sfx.bad(); c.toast(failure(e, { me: c.me, name: c.name }), 4000); });
        if (e.type === 'success') done.then(() => c.sfx.good());
        if (e.type === 'dive') { comm = false; c.sfx.whoosh(); c.sfx.draw(8); if (e.outCard) c.toast(`Hors jeu : ${the(e.outCard)}`, 3500); }
      }
      D.yourTurn(`${v.dives}:${v.phase}:${v.tricks}:${v.trick.length}:${v.turn}`, m.myTurn, first);
    },
    tag: (pid) => { const p = c.view.players.find((x) => x.id === pid); return [el('span', { class: 'plis', text: `${p.count} carte${p.count > 1 ? 's' : ''} · ${tally(p)}` }), ...info(p, c.view).slice(1)]; },
    title: () => 'Abysses atteintes !',
    recap: (v) => el('p', { class: 'recap', text: `${v.goal * 100} m en ${v.dives} plongée${v.dives > 1 ? 's' : ''}. Tout l’équipage a gagné.` }),
    dispose() { scene.dispose(); D.dispose(); },
  };
}
