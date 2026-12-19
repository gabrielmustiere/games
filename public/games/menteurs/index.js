/* DÉS MENTEURS — interface et accord avec la scène */
import { el, button, swap } from '../../ui/components.js';
import { dieFace } from '../../engine/props/dice.js';
import { inFront } from '../../engine/props/table.js';
import { handDock } from '../common/handdock.js';
import { present, dice, bidName, faceName, bidError, minQty, defaultBid, said } from './present.js';
import { MenteursScene, SLATE } from './scene.js';

export const css = '/games/menteurs/menteurs.css';
const urls = []; const face = (v) => (urls[v] ??= dieFace(v, v === 1 ? { point: 'rouge' } : {}).toURL());
const die = (d, cls = '') => el('img', { class: `os ${cls}`, src: face(d), alt: faceName(d), 'data-v': String(d) });

export function create(c) {
  const scene = new MenteursScene(c.place); let draft = null; let prev = null; let open = true; let aid = c.store.get('menteurs.proba', '1') === '1';
  const journal = el('ol', { class: 'journal papier', 'aria-label': 'Enchères de la manche' });
  const mineDice = el('div', { class: 'mes-des', role: 'group', 'aria-label': 'Tes dés' }); const D = handDock(c, { body: mineDice, above: [journal], side: (w, h) => (w >= 900 && h >= 480 ? 380 : w >= 700 && h < 480 ? 350 : 0), reserve: [330, 70] }); const { head, controls, spoken, mine } = D;
  const you = (pid) => (pid === c.me ? 'Toi' : c.name(pid)); const odds = (p) => el('b', { class: p >= 50 ? 'sur' : 'douteux', text: `${p} %` });

  function setDraft(d) { draft = d; c.sfx.tick(); paint(); }
  function abacus(m, v) {
    const k = m.compose; const pick = (f) => setDraft({ face: f, qty: bidError(v.bid, k.qty, f, v.palifico, v.total) ? minQty(v, f) ?? k.qty : k.qty }); const qty = (n) => setDraft({ face: k.face, qty: Math.max(1, Math.min(k.max, n)) });
    return el('div', { class: 'panneau abaque' },
      m.bidOdds != null && el('p', { class: 'contre' }, `Enchère de ${c.name(m.bid.pid)} : `, el('b', { text: bidName(m.bid) }), aid && ' · vraie à ', aid && odds(m.bidOdds)),
      el('div', { class: 'faces', role: 'group', 'aria-label': 'Valeur' }, k.faces.map(({ face: f, min }) => el('button', { type: 'button', class: 'valeur', 'data-face': String(f), 'data-k': `face${f}`, 'aria-pressed': String(f === k.face), disabled: min == null, 'aria-label': `${faceName(f)}${min == null ? ', impossible' : `, à partir de ${min}`}`, onclick: () => pick(f) }, die(f), el('small', { text: min == null ? '-' : `${min}+` })))),
      el('div', { class: 'quantite' }, button('−', () => qty(k.qty - 1), { kind: 'nuit', 'data-q': '-1', 'data-k': 'moins', 'aria-label': 'Un dé de moins', disabled: k.qty <= 1 }),
        el('output', { class: 'combien', text: String(k.qty) }), button('+', () => qty(k.qty + 1), { kind: 'nuit', 'data-q': '1', 'data-k': 'plus', 'aria-label': 'Un dé de plus', disabled: k.qty >= k.max }),
        el('input', { type: 'range', class: 'curseur', min: '1', max: String(k.max), value: String(k.qty), 'data-k': 'curseur', 'data-curseur': true, 'aria-label': 'Nombre de dés', oninput: (e) => qty(Number(e.target.value)) })),
      el('div', { class: 'conseil' }, el('p', { class: `avis ${k.error ? 'refus' : ''}`, 'aria-live': 'polite' }, k.error || (aid ? 'Chance que ce soit vrai : ' : 'Enchère permise'), !k.error && aid && odds(k.odds)), button(`Aide : ${aid ? 'oui' : 'non'}`, () => { aid = !aid; c.store.set('menteurs.proba', aid ? '1' : '0'); paint(); }, { kind: 'nuit', 'data-proba': true, 'data-k': 'proba', 'aria-pressed': String(aid), title: 'Afficher les chances' })),
      el('div', { class: 'rang' }, button(`Annoncer ${bidName(k)}`, () => c.act({ type: 'bid', qty: k.qty, face: k.face }), { kind: 'laiton', 'data-bid': true, 'data-k': 'bid', disabled: !!k.error }), m.dudo && button('Dudo !', () => c.act({ type: 'dudo' }), { kind: 'rouge', 'data-dudo': true, 'data-k': 'dudo', title: 'Tu mens ! On compte les dés' }), m.pile && pile()));
  }
  const pile = () => button('Pile ! C’est exact', () => c.act({ type: 'pile' }), { kind: 'bois', 'data-pile': true, 'data-k': 'pile', title: 'Juste : un dé de plus. Faux : un dé de moins.' });
  const verdict = (x, next) => el('div', { class: 'panneau verdict' }, el('h2', { text: x.title }), el('p', { text: x.call }), el('p', { class: 'compte' }, 'Annoncé ', el('b', { text: bidName(x.bid) }), ' · il y en a ', el('b', { class: x.count >= x.bid.qty ? 'sur' : 'douteux', text: String(x.count) }), x.wild && ' avec les pacos'),
    el('ul', { class: 'main-levee' }, x.rows.map((r) => el('li', { 'data-pid': r.pid }, el('span', { class: 'qui', text: you(r.pid) }), r.dice.map(({ d, hit }) => die(d, hit ? 'compte-oui' : 'compte-non'))))),
    el('p', { class: `issue ${x.good ? 'sur' : ''}`, text: x.text }), x.palifico && el('p', { class: 'palifico', text: x.palifico }), next && button('Manche suivante', () => c.act({ type: 'next' }), { kind: 'laiton', big: true, 'data-next': true, 'data-k': 'next' }));

  function paint() {
    const v = c.view; const m = present(v, { me: c.me, name: c.name, online: c.online, draft, open });
    head.replaceChildren(el('b', { class: 'titre', text: m.title }), el('span', { class: 'en-jeu', text: `${dice(m.total)} en jeu` }), m.palifico ? el('b', { class: 'palifico', text: 'Palifico : pas de joker' }) : el('span', { class: 'annonces', text: 'Pacos jokers' }));
    D.setStatus(m.status, m.myTurn);
    swap(controls, ...(m.verdict && v.phase !== 'over' ? [verdict(m.verdict, m.next)] : [m.compose && abacus(m, v), m.pile && !m.compose && pile(), m.late && button(`Jouer pour ${c.name(m.late)}`, () => c.act({ type: 'auto' }), { kind: 'nuit', 'data-auto': true, 'data-k': 'auto' })]));
    const past = v.phase === 'bid' ? v.history : []; journal.replaceChildren(...(past.length ? past.slice(-9).reverse().map((h) => el('li', {}, c.face(h.pid), el('span', { class: 'qui', text: you(h.pid) }), el('b', { text: `${h.qty} ×` }), die(h.face))) : [el('li', { class: 'vide', text: v.phase === 'bid' ? 'Aucune enchère pour l’instant' : 'Les enchères sont closes' })]));
    spoken.textContent = m.bid ? `Enchère : ${bidName(m.bid)}, par ${m.bid.pid === c.me ? 'toi' : c.name(m.bid.pid)}` : '';
    mineDice.replaceChildren(...m.hand.map(({ d, hit }) => el('span', { class: hit ? 'touche' : '' }, die(d)))); mineDice.hidden = !m.hand.length;
    mine.hidden = !m.mine; if (m.mine) mine.replaceChildren(...info(m.mine, v)); return m;
  }
  const info = (p, v) => { const b = said(v, p.id); const r = open ? v.reveal : null; return [el('span', { class: 'plis' }, el('b', { text: String(p.count) }), ` dé${p.count > 1 ? 's' : ''}`), b && el('span', { class: 'a-dit' }, el('b', { text: `${b.qty} ×` }), die(b.face)), r?.loser === p.id && el('b', { class: 'douteux', text: r.eliminated === p.id ? 'Éliminé' : '−1 dé' }), r?.gainer === p.id && el('b', { class: 'sur', text: r.full ? 'Pile !' : '+1 dé' }), !p.alive && !r && el('span', { class: 'discret', text: 'Éliminé' }), v.palifico && v.palificoPid === p.id && el('b', { class: 'palifico', text: 'Palifico' })].filter(Boolean); };

  return {
    update(v, events, { first }) {
      if (!prev || prev.round !== v.round || prev.history.length !== v.history.length || v.turn !== c.me) draft = v.turn === c.me && v.phase === 'bid' ? defaultBid(v) : null;
      const lifting = !first && v.reveal && !prev?.reveal; open = !lifting; const done = scene.update(v, { prev, first }); prev = v; const m = paint();
      if (lifting) { const calm = c.place.reduced; const show = () => { if (prev !== v) return; open = true; const x = paint(); c.refresh(); if (x.verdict.good) c.sfx.good(); else if (v.reveal.loser === c.me) c.sfx.bad(); else c.sfx.trick(); D.yourTurn(`${v.round}:reveal`, x.next, false); }; if (calm) show(); else done.then(show); }
      c.place.setTurn(v.phase === 'bid' ? v.turn : v.winners?.[0] ?? v.reveal?.caller ?? null);
      c.anchor('ardoise', SLATE.clone().setY(2.15), [66, 46]); for (const p of v.players) { const s = c.place.seats.get(p.id); c.anchor(`des-${p.id}`, p.alive || p.dice ? inFront(s, 2.25).setY(2) : null, [44, 30]); }
      for (const e of events) {
        if (e.type === 'bid') { c.sfx.token(2); c.say(e.pid, `${bidName(e)} !`); requestAnimationFrame(() => c.flash(e.pid)); }
        if (e.type === 'dudo') { c.sfx.alert(); c.toast(`${e.pid === c.me ? 'Tu cries' : `${c.name(e.pid)} crie`} Dudo !`); }
        if (e.type === 'pile') { c.sfx.alert(); c.toast(`${e.pid === c.me ? 'Tu cries' : `${c.name(e.pid)} crie`} Pile !`); }
        if (e.type === 'round') { c.sfx.dice(); if (e.palifico) c.toast('Manche palifico : pas de joker'); }
      }
      if (m.myTurn) D.yourTurn(`${v.round}:${v.history.length}:${v.phase}`, true, first);
    },
    tag: (pid) => info(c.view.players.find((x) => x.id === pid), c.view),
    recap: (v) => (v.reveal ? verdict(present(v, { me: c.me, name: c.name }).verdict, false) : null),
    dispose() { scene.dispose(); D.dispose(); },
  };
}
