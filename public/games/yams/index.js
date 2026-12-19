/* YAMS — interface et accord avec la scène. Grand écran : tous les carnets à droite. Petit écran : mes cases sous la
   table, et les carnets de tous à la demande. */
import { el, button, swap } from '../../ui/components.js';
import { dieFace } from '../../engine/props/dice.js';
import { UPPER, CATS, label, present, cell, scored, turnOf } from './present.js';
import { YamsScene, spot } from './scene.js';

export const css = '/games/yams/yams.css';
const urls = []; const face = (v) => (urls[v] ??= dieFace(v, v ? undefined : { fond: 'papier1' }).toURL());

export function create(c) {
  const scene = new YamsScene(c.place);
  let keep = [false, false, false, false, false]; // dés gardés, avant de relancer
  let prev = null; let rolling = false; let sent = false; let fresh = null; let open = false; let left = null;
  const head = el('div', { class: 'ardoise manche' });
  const status = el('p', { class: 'statut', role: 'status', 'aria-live': 'polite' });
  const dice = el('div', { class: 'des', role: 'group', 'aria-label': 'Les dés' });
  const controls = el('div', { class: 'commandes lancer' });
  const boxes = el('div', { class: 'cases papier', role: 'group', 'aria-label': 'Ton carnet' });
  const book = el('section', { class: 'carnet papier', 'aria-label': 'Carnets de marque' });
  const dock = el('div', { class: 'dock yams' }, status, el('div', { class: 'jet' }, dice, controls), boxes);
  c.hud.append(head, book, dock);
  const size = new ResizeObserver(() => {
    const mode = getComputedStyle(dock).getPropertyValue('--mode').trim(); const top = head.offsetTop + head.offsetHeight + 4;
    if (mode === 'large') c.inset({ top, right: book.offsetWidth + 8, bottom: dock.offsetHeight * 0.8 });
    else if (mode === 'couche') c.inset({ top, right: boxes.offsetWidth + 8, bottom: dock.offsetHeight * 0.8 });
    else c.inset({ top, right: 0, bottom: dock.offsetHeight + 4 });
  });
  for (const e of [c.hud, head, dock, book, boxes]) size.observe(e);
  // ↑ ↓ d'une case libre à l'autre, ← → d'un dé à l'autre
  const arrows = (box, sel, back, next) => box.addEventListener('keydown', (e) => { const d = { [next]: 1, [back]: -1 }[e.key]; const list = [...box.querySelectorAll(sel)]; const i = list.indexOf(document.activeElement); if (!d || i < 0) return; e.preventDefault(); list[(i + d + list.length) % list.length].focus(); });
  arrows(book, '[data-cat]', 'ArrowUp', 'ArrowDown'); arrows(boxes, '[data-cat]', 'ArrowUp', 'ArrowDown'); arrows(dice, 'button', 'ArrowLeft', 'ArrowRight');

  const send = (a) => { if (sent) return; if (!c.demo) { sent = true; c.act(a).then((ok) => { if (!ok) { sent = false; paint(); } }); } };
  const toggle = (i) => { keep[i] = !keep[i]; c.sfx.tick(); paint(); scene.update(c.view, { prev: c.view, first: false, keep }); anchors(); };
  const write = (k) => send({ type: 'score', cat: k });
  const shown = () => (c.view.turn === c.me ? keep : c.view.kept);
  const anchors = () => { c.anchor('piste', spot(0, 0.1).setY(2), [150, 66]); c.anchor('reglette', spot(0, 1.2).setY(2), [140, 22]); };

  const icon = (k) => (UPPER.includes(k) ? el('img', { class: 'petit-de', src: face(Number(k[1])), alt: '' }) : null);
  const pickButton = (k, n, extra) => el('button', { type: 'button', class: `case libre ${n ? '' : 'nulle'}`, 'data-cat': k, 'data-k': `cat${k}`, title: CATS[k][1], 'aria-label': `${label(k)} : inscrire ${n}. ${CATS[k][1]}`, onclick: () => write(k) }, extra, el('b', { text: String(n) }));
  function paint() {
    const v = c.view; const m = present(v, { me: c.me, name: c.name, online: c.online, keep: shown(), rolling });
    const lamps = v.phase === 'play' && el('span', { class: 'lancers', role: 'img', 'aria-label': `${m.left} lancer${m.left > 1 ? 's' : ''} restant${m.left > 1 ? 's' : ''}` }, el('span', { text: 'Lancers' }), [0, 1, 2].map((i) => el('i', { class: i < m.left ? 'perle' : 'perle vide' })));
    const all = button(open ? 'Fermer' : 'Carnets', () => { open = !open; paint(); if (open) book.querySelector('button')?.focus(); }, { kind: 'nuit voir', 'aria-expanded': String(open), 'data-k': 'carnets' });
    swap(head, el('b', { class: 'titre', text: m.title }), lamps || null);
    if (status.textContent !== m.status) status.textContent = m.status;
    status.classList.toggle('a-toi', m.myTurn);
    swap(dice, (m.dice || (v.phase === 'play' ? Array.from({ length: 5 }, () => ({ value: 0, kept: false })) : [])).map((d, i) => {
      const name = d.value ? `Dé ${i + 1} : ${d.value}` : `Dé ${i + 1}`; const img = el('img', { src: face(d.value), alt: '' });
      return m.canKeep ? el('button', { type: 'button', class: 'de', 'data-i': String(i), 'data-k': `de${i}`, 'aria-pressed': String(d.kept), 'aria-label': `${name}${d.kept ? ', gardé' : ''}`, title: d.kept ? 'Remettre ce dé en jeu' : 'Garder ce dé', onclick: () => toggle(i) }, img)
        : el('span', { class: `de ${d.kept ? 'garde' : ''} ${d.value ? '' : 'vierge'}`, 'data-i': String(i), role: 'img', 'aria-label': `${name}${d.kept ? ', gardé' : ''}` }, img);
    }));
    swap(controls, m.myTurn && button(m.rollText, () => { if (!m.canRoll || sent) return; send({ type: 'roll', keep: v.dice ? keep : [] }); }, { kind: 'laiton', big: true, 'data-roll': true, 'data-k': 'lancer', 'aria-disabled': m.canRoll ? null : 'true' }), all);
    const mine = m.mine || m.cur || v.players[0];
    const small = (k) => { const x = cell(v, m, mine, k); const text = el('span', {}, icon(k), label(k)); const data = { 'data-cell': `${mine.id}:${k}` };
      return el('div', data, x.pick ? pickButton(k, x.value, text) : el('div', { class: `case ${x.ghost ? 'possible' : x.value === 0 ? 'barree' : x.value == null ? '' : 'remplie'} ${fresh === `${mine.id}:${k}` ? 'fraiche' : ''}` }, text, el('b', { text: x.value == null ? '' : String(x.value) }))); };
    swap(boxes, el('div', { class: 'col' }, UPPER.map(small), el('div', { class: 'case somme', 'data-sub': mine.id }, el('span', { text: 'Haut' }), el('b', { class: mine.bonus ? 'ok' : '' }, String(mine.upper), el('small', { text: mine.bonus ? ' +35' : ' / 63' })))),
      el('div', { class: 'col' }, v.cats.slice(6).map(small)), el('div', { class: 'case somme total', 'data-total': mine.id }, el('span', { text: mine.id === c.me ? 'Ton total' : `Total de ${c.name(mine.id)}` }), el('b', { text: String(mine.total) })));
    book.classList.toggle('ouvert', open); paintBook(v, m);
    return m;
  }
  function paintBook(v, m) {
    const cls = (p) => `${p.id === c.me ? 'moi-col' : ''} ${p.id === v.turn ? 'tour' : ''}`;
    const row = (k) => el('tr', { 'data-row': k }, el('th', { scope: 'row', title: CATS[k][1] }, el('span', {}, icon(k), label(k), CATS[k][2] && el('small', { text: CATS[k][2] }))), v.players.map((p) => { const x = cell(v, m, p, k); const id = `${p.id}:${k}`;
      return el('td', { class: `${cls(p)} ${x.ghost ? 'possible' : x.value === 0 ? 'barree' : ''} ${fresh === id ? 'fraiche' : ''}`, 'data-cell': id }, x.pick ? pickButton(k, x.value) : el('b', { text: x.value == null ? '' : String(x.value) })); }));
    const sum = (name, title, get, hint) => el('tr', { class: `somme ${name}`, 'data-row': name }, el('th', { scope: 'row' }, el('span', {}, title, hint && el('small', { text: hint }))), v.players.map((p) => el('td', { class: `${cls(p)} ${name === 'bonus' && p.bonus ? 'ok' : ''} ${name === 'total' && v.winners?.includes(p.id) ? 'gagne' : ''}`, [`data-${name === 'sous' ? 'sub' : name}`]: p.id }, get(p))));
    const num = (n) => el('b', { text: String(n) });
    swap(book, el('table', { style: `--n:${v.players.length}` },
      el('thead', {}, el('tr', {}, el('th', { scope: 'col', text: 'Carnet' }), v.players.map((p) => el('th', { scope: 'col', class: cls(p), 'data-pl': p.id, title: c.name(p.id) }, c.face(p.id), el('span', { text: p.id === c.me ? 'Toi' : c.name(p.id) }))))),
      el('tbody', {}, UPPER.map(row), sum('sous', 'Haut', (p) => num(p.upper), 'sur 63'), sum('bonus', 'Bonus', (p) => num(p.bonus ? '+35' : '-')), v.cats.slice(6).map(row), sum('total', 'Total', (p) => num(p.total)))),
    open && button('Fermer les carnets', () => { open = false; paint(); controls.querySelector('[data-k="carnets"]')?.focus(); }, { kind: 'bois voir', 'data-k': 'fermer' }));
  }

  return {
    update(v, events, { first }) {
      const same = prev && turnOf(prev) === turnOf(v); const mine = v.turn === c.me && v.phase === 'play';
      if (first || !same || v.rollsLeft !== left) keep = v.kept.map(Boolean); // après un lancer, on s'en remet au serveur
      left = v.rollsLeft; sent = false;
      const score = first ? null : scored(prev, v); fresh = score ? `${score.pid}:${score.cat}` : null;
      if (score) open = false;
      const roll = scene.update(v, { prev, first, keep: v.turn === c.me ? keep : v.kept });
      c.place.setTurn(v.phase === 'play' ? v.turn : v.winners?.[0] ?? null);
      if (roll) { rolling = roll; c.sfx.dice(); roll.then(() => { if (rolling !== roll) return; rolling = false; paint(); if (v.dice.every((d) => d === v.dice[0])) { c.sfx.trick(); c.toast(`${v.turn === c.me ? 'Cinq' : `${c.name(v.turn)} : cinq`} dés identiques !`); } }); } else if (!same || !v.dice) rolling = false;
      paint(); anchors();
      if (score) {
        const who = score.pid === c.me ? 'Tu marques' : `${c.name(score.pid)} marque`;
        if (score.yams) { c.sfx.win(); c.place.celebrate(v.players.reduce((n, p) => n + p.filled, 0)); c.toast(`Yams ! ${who} 50 points`); } else if (!score.pts) { c.sfx.bad(); c.say(score.pid, `0 en ${label(score.cat).toLowerCase()}`); } else { c.sfx.thud(); if (score.pts >= 25) c.sfx.chime(); c.say(score.pid, `${score.pts} en ${label(score.cat).toLowerCase()}`); }
        if (score.bonus) { c.sfx.coin(); c.toast(`63 points en haut : ${score.pid === c.me ? 'tu gagnes' : `${c.name(score.pid)} gagne`} le bonus de 35 !`); }
        requestAnimationFrame(() => c.flash(score.pid));
      }
      if (mine && !v.dice && !same) { if (!first) c.sfx.turn(); if (!c.demo && document.activeElement === document.body) controls.querySelector('[data-roll]')?.focus({ preventScroll: true }); }
      prev = v;
    },
    tag(pid) { const p = c.view.players.find((x) => x.id === pid); return [el('span', { class: 'plis' }, 'Total ', el('b', { text: String(p.total) })), el('span', { class: 'discret', text: `${p.filled}/13 cases` })]; },
    recap: (v) => el('div', { class: 'resultats' }, el('table', { class: 'results' }, el('thead', {}, el('tr', {}, ['Joueur', 'Haut', 'Bonus', 'Bas', 'Total'].map((t) => el('th', { scope: 'col', text: t })))),
      el('tbody', {}, [...v.players].sort((a, b) => b.total - a.total).map((p) => el('tr', { class: v.winners.includes(p.id) ? 'juste' : '' }, el('th', { scope: 'row' }, c.face(p.id), el('span', { text: p.id === c.me ? 'Toi' : c.name(p.id) })), [p.upper, p.bonus ? '+35' : '-', p.lower].map((x) => el('td', { text: String(x) })), el('td', {}, el('b', { text: String(p.total) }))))))),
    dispose() { size.disconnect(); scene.dispose(); for (const e of [head, dock, book]) e.remove(); },
  };
}
