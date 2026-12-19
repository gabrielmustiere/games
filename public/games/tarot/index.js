/* TAROT AFRICAIN — interface et accord avec la scène */
import { el, button, swap, Hand } from '../../ui/components.js';
import { inFront } from '../../engine/props/table.js';
import { present, score, cardName } from './present.js';
import { TarotScene } from './scene.js';
import { face, BACK } from './faces.js';

export function create(c) {
  const scene = new TarotScene(c.place);
  let pending = false; // l'Excuse est choisie, on attend sa valeur
  let last = null; let turnKey = null;
  const head = el('div', { class: 'ardoise manche' });
  const status = el('p', { class: 'statut', role: 'status', 'aria-live': 'polite' });
  const controls = el('div', { class: 'commandes' });
  const spoken = el('p', { class: 'pli-texte' }); // le pli en toutes lettres : petits écrans et lecteurs d'écran
  const mine = el('div', { class: 'moi', 'aria-label': 'Ton jeu' });
  const hand = new Hand({ onPlay: (n) => { if (n === 0) { pending = true; c.sfx.click(); paint(); controls.querySelector('button')?.focus(); } else { c.act({ type: 'play', card: n }); } } });
  hand.root.classList.add('hand');
  const dock = el('div', { class: 'dock' }, controls, spoken, status, el('div', { class: 'rang-main' }, mine, hand.root));
  c.hud.append(head, dock);
  const size = new ResizeObserver(() => { const small = c.hud.clientWidth < 700; const base = status.offsetHeight + hand.root.offsetHeight + (small ? mine.offsetHeight : 0); const h = c.hud.clientHeight; c.inset({ top: head.offsetTop + head.offsetHeight + 4, bottom: h < 480 ? base * 0.8 : small ? base + (h > 640 ? 70 : 0) : base * 0.86 }); });
  for (const e of [c.hud, head, status, hand.root, mine]) size.observe(e);

  const lives = (n) => el('span', { class: 'vies', role: 'img', 'aria-label': `${n} vie${n > 1 ? 's' : ''}` }, n <= 6 ? Array.from({ length: n }, () => el('i', { class: 'perle' })) : [el('i', { class: 'perle' }), el('b', { text: `×${n}` })]);
  const tally = (p) => { const s = score(p); return s.bid == null ? el('span', { class: `plis ${s.tone}`, text: s.text }) : el('span', { class: `plis ${s.tone}`, 'aria-label': s.text }, 'Plis ', el('b', { text: String(s.won) }), ` / ${s.bid}`); };

  function paint() {
    const v = c.view; if (v.turn !== c.me || v.phase !== 'play') pending = false;
    const m = present(v, { me: c.me, name: c.name, online: c.online, pending });
    head.replaceChildren(el('b', { class: 'titre', text: m.title }), el('span', { text: m.sub }), m.bids && el('span', { class: 'annonces', text: m.bids }));
    if (status.textContent !== m.status) status.textContent = m.status;
    status.classList.toggle('a-toi', m.myTurn);
    const k = m.controls;
    swap(controls, !k ? [] : k.kind === 'bid' ? el('div', { class: 'panneau bid-pad' }, el('p', { text: k.forbidden == null ? 'Combien de plis ?' : `Combien de plis ? Tu parles en dernier : ${k.forbidden} est interdit.` }), el('div', { class: 'rang' }, k.choices.map(({ n, ok }) => button(String(n), () => c.act({ type: 'bid', bid: n }), { kind: 'laiton chiffre', 'data-bid': String(n), 'data-k': `bid${n}`, disabled: !ok, 'aria-label': ok ? `Annoncer ${n}` : `${n} : interdit` }))))
      : k.kind === 'results' ? results(k)
        : el('div', { class: 'panneau bid-pad' }, el('p', { text: 'L’Excuse vaut…' }), el('div', { class: 'rang' }, [[0, '0, la plus faible'], [22, '22, la plus forte']].map(([n, t]) => button(t, () => { if (k.kind === 'excuse') c.act({ type: 'excuse', as: n }); else { pending = false; c.act({ type: 'play', card: 0, as: n }); } }, { kind: 'laiton', 'data-k': `exc${n}`, ...(k.kind === 'excuse' ? { 'data-exc': String(n) } : { 'data-play-exc': String(n) }) })), k.kind === 'playExcuse' && button('Annuler', () => { pending = false; paint(); hand.focus(0); }, { kind: 'nuit', 'data-k': 'annuler' }))));
    spoken.textContent = v.trick.length ? `Pli : ${v.trick.map((t) => `${t.pid === c.me ? 'toi' : c.name(t.pid)} ${t.card === 0 ? `Excuse (${t.value})` : t.card}`).join(', ')}` : '';
    mine.hidden = !m.mine;
    if (m.mine) mine.replaceChildren(lives(Math.max(0, m.mine.lives)), tally(m.mine), v.dealer === c.me && v.phase !== 'over' && el('span', { class: 'donneur', text: 'Donneur' }) || '');
    if (m.blind && m.mine?.alive) hand.sync([{ id: -1, pix: BACK, label: 'Ta carte, sur ton front : tu ne la vois pas', playable: false }]);
    else hand.sync(m.hand.map(({ n, playable }) => ({ id: n, pix: face(n), label: `${n === 0 ? 'Excuse, 0 ou 22' : `Atout ${n}`}`, playable, data: { card: n } })), { calm: v.phase !== 'play' || !m.myTurn });
    hand.root.classList.toggle('attend', m.blind);
    return m;
  }
  function results({ rows, next }) {
    return el('div', { class: 'panneau resultats' }, el('table', { class: 'results' }, el('thead', {}, el('tr', {}, ['Joueur', 'Annonce', 'Plis', 'Vies'].map((t) => el('th', { scope: 'col', text: t })))),
      el('tbody', {}, rows.map((r) => el('tr', { class: r.loss ? 'perd' : 'juste' }, el('th', { scope: 'row' }, c.face(r.pid), el('span', { text: r.pid === c.me ? 'Toi' : c.name(r.pid) })), el('td', { text: String(r.bid) }), el('td', { text: String(r.won) }), el('td', {}, el('b', { text: String(Math.max(0, r.lives)) }), el('span', { class: 'ecart', text: r.lives <= 0 ? ' éliminé' : r.loss ? ` −${r.loss}` : ' juste !' })))))),
    next && button('Manche suivante', () => c.act({ type: 'next' }), { kind: 'laiton', big: true, 'data-next': true, 'data-k': 'next' }));
  }

  return {
    update(v, events, { first }) {
      if (v.phase !== 'play' || v.turn !== c.me) pending = false;
      const m = paint();
      const { done, win } = scene.update(v, { me: c.me, first, events });
      c.place.setTurn(v.phase === 'score' || v.phase === 'over' ? v.trickWinner : v.turn);
      c.anchor('gagnant', win ? inFront(win, 0.32).setY(2) : null); c.anchor('pli', v.phase === 'play' ? inFront({ angle: Math.PI / 4 }, 1.9).setY(2) : null, [110, 62]);
      for (const p of v.players) if (p.front != null) { const s = c.place.seats.get(p.id); c.anchor(`front-${p.id}`, s.pos.clone().setY(2.2), [34, 40]); } else c.anchor(`front-${p.id}`, null);
      const bids = [];
      for (const e of events) {
        if (e.type === 'bid') { c.sfx.click(); bids.push(e.pid); }
        if (e.type === 'excuse') { c.sfx.chime(); c.toast(`L’Excuse de ${c.name(e.pid)} vaut ${e.as}`); }
        if (e.type === 'play') { c.sfx.card(); if (e.card === 0) c.say(e.pid, `Excuse : ${e.value}`); }
        if (e.type === 'trick') { done.then(() => c.sfx.trick()); if (v.blind) c.toast(`${e.pid === c.me ? 'Tu prends' : `${c.name(e.pid)} prend`} le pli avec ${cardName(v.trick.find((t) => t.pid === e.pid).card)}`); }
        if (e.type === 'round') { c.sfx.draw(Math.min(12, e.cards * v.players.length)); if (e.cards === 1) c.toast('Une seule carte : elle va sur ton front !'); }
        if (e.type === 'roundEnd') {
          const r = e.results.find((x) => x.pid === c.me); if (r) done.then(() => (r.loss ? c.sfx.bad() : c.sfx.good()));
          const out = e.results.filter((x) => x.lives <= 0); if (out.length) c.toast(`${out.map((x) => (x.pid === c.me ? 'Toi' : c.name(x.pid))).join(', ')} : plus de vie`);
        }
      }
      for (const pid of bids) requestAnimationFrame(() => c.flash(pid)); // l'étiquette est remplie juste après
      // à toi : un son, et le clavier arrive sur la bonne commande si rien d'autre n'a le focus
      const key = `${v.round}:${v.phase}:${v.trick.length}:${v.turn}`;
      if (m.myTurn && key !== turnKey) { if (!first) c.sfx.turn(); if (!c.demo && document.activeElement === document.body) (controls.querySelector('button:not(:disabled)') || hand.root.querySelector('button'))?.focus({ preventScroll: true }); }
      turnKey = key; last = v; void last;
    },
    tag(pid) {
      const v = c.view; const p = v.players.find((x) => x.id === pid);
      return [p.alive ? lives(Math.max(0, p.lives)) : null, tally(p), p.front != null && el('span', { class: 'front' }, 'Front : ', p.front === 0 ? 'Excuse' : el('b', { text: String(p.front) })), v.dealer === pid && v.phase !== 'over' && el('span', { class: 'donneur', text: 'Donneur' })];
    },
    recap: (v) => (v.results ? results({ rows: v.results, next: false }) : null),
    dispose() { size.disconnect(); scene.dispose(); head.remove(); dock.remove(); },
  };
}
