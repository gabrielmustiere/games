/* PALETTE — interface et accord avec la scène. L'atelier (pots et centre) et mon plateau sont faits de boutons. */
import { el, button, swap } from '../../ui/components.js';
import { handDock } from '../common/handdock.js';
import { present, pigments, countOf, signed, taken, NAMES, BRUSH } from './present.js';
import { PaletteScene, CENTER } from './scene.js';
import { tile, ghost, slot, brush } from './faces.js';

export const css = '/games/palette/palette.css';

export function create(c) {
  const scene = new PaletteScene(c.place); let sel = null; let prev = null;
  const plate = el('div', { class: 'plateau papier', role: 'group', 'aria-label': 'Ton plateau' });
  const D = handDock(c, { body: plate, reserve: [230, 195], side: (w, h) => (w >= 900 && h >= 480 ? 380 : w >= 700 && h < 480 ? 356 : 0) }); const { head, controls, spoken, mine } = D;
  const you = (pid) => (pid === c.me ? 'Toi' : c.name(pid)); const img = (pix, cls = '', alt = '') => el('img', { class: `carreau ${cls}`, src: pix.toURL(), alt });
  const piece = (x, cls = '') => (x === BRUSH ? img(brush(), `pinceau ${cls}`, 'Pinceau') : img(tile(x), cls, NAMES[x]));
  plate.addEventListener('keydown', (e) => { const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; const all = [...plate.querySelectorAll('button')]; const i = all.indexOf(document.activeElement); if (!d || i < 0) return; e.preventDefault(); all[(i + d + all.length) % all.length].focus(); });
  const choose = (s) => { sel = sel && s && sel.source === s.source && sel.color === s.color ? null : s; c.sfx.click(); paint(); if (sel && !c.demo) plate.querySelector('button')?.focus({ preventScroll: true }); };
  const put = (row) => { const s = sel; if (!s) return; if (!c.demo) sel = null; c.act({ type: 'take', source: s.source, color: s.color, line: row }); };
  function workshop(m, v) {
    const on = (s, x) => m.pick && m.pick.source === s && m.pick.color === x; const spot2 = (s, x, label, body, cls = '') => (m.myTurn ? el('button', { type: 'button', class: `pigment ${cls} ${on(s, x) ? 'pris' : ''}`, 'data-color': String(x), 'aria-label': label, 'aria-pressed': String(!!on(s, x)), onclick: () => choose({ source: s, color: x }) }, body) : el('span', { class: `pigment ${cls}`, 'data-color': String(x), role: 'img', 'aria-label': label }, body));
    return el('div', { class: 'atelier' }, el('div', { class: 'pots' }, v.pots.map((pot, i) => el('div', { class: `pot ${pot.length ? '' : 'vide'}`, 'data-pot': String(i), role: 'group', 'aria-label': `Pot ${i + 1}${pot.length ? '' : ', vide'}` }, pot.map((x, k) => { const b = spot2(i, x, `Pot ${i + 1} : ${pigments(countOf(v, i, x), x)}`, img(tile(x)), m.pick?.source === i && x !== m.pick.color ? 'part' : ''); if (m.myTurn) { b.dataset.k = `p${i}${k}`; if (pot.indexOf(x) !== k) b.tabIndex = -1; } return b; })))),
      el('div', { class: 'centre', role: 'group', 'aria-label': 'Centre' }, el('span', { class: 'nom' }, 'Centre', m.brush && piece(BRUSH)), m.center.map(({ color, n }) => { const b = spot2('center', color, `Centre : ${pigments(n, color)}`, [img(tile(color)), el('b', { text: `×${n}` })], 'tas'); if (m.myTurn) b.dataset.k = `c${color}`; return b; }), !m.center.length && !m.brush && el('span', { class: 'discret', text: 'vide' })));
  }
  function paintPlate(m, v) {
    const line = (l) => {
      const note = l.look ? [el('b', { text: l.look.missing ? `manque ${l.look.missing}` : `${signed(l.look.points)} pt${l.look.points > 1 ? 's' : ''}` }), l.look.floor ? el('i', { text: `sol ${signed(l.look.floor)}` }) : null] : l.why ? [el('span', { text: '×' })] : l.points != null ? [el('b', { text: signed(l.points) })] : [];
      const body = [el('span', { class: 'avis-ligne' }, note.filter(Boolean)), el('span', { class: 'cases' }, Array.from({ length: l.size }, (_, i) => (i >= l.size - l.n ? piece(l.color) : img(slot()))))]; const name = `Ligne ${l.row + 1}${l.n ? `, ${pigments(l.n, l.color)} sur ${l.size}` : `, ${l.size} case${l.size > 1 ? 's' : ''}`}`;
      return l.target ? el('button', { type: 'button', class: 'ligne cible', 'data-row': String(l.row), 'data-k': `l${l.row}`, 'aria-label': `${name} : ${l.look.missing ? `il manquera ${l.look.missing}` : `${l.look.points} points`}${l.look.floor ? `, sol ${l.look.floor}` : ''}`, onclick: () => put(l.row) }, body) : el('div', { class: `ligne ${l.why ? 'refusee' : ''} ${l.points != null ? 'pleine' : ''}`, 'data-row': String(l.row), title: l.why ? `Impossible : ${l.why}` : name }, body);
    };
    swap(plate, el('div', { class: 'lignes' }, m.lines.map(line)), el('div', { class: 'fresque', role: 'img', 'aria-label': `Fresque : ${m.wall.flat().filter((x) => x.done).length} cases peintes sur 25` }, m.wall.flatMap((r, row) => r.map((x, col) => el('span', { class: m.fresh.has(`${row}-${col}`) ? 'neuve' : '', 'data-cell': `${row}-${col}`, title: x.done ? NAMES[x.color] : `À peindre : ${NAMES[x.color]}` }, img(x.done ? tile(x.color) : ghost(x.color)))))),
      el('div', { class: 'sol', title: 'Sol : pénalités' }, v.floorValues.map((x, i) => el('span', { class: 'dalle' }, m.mine.floor[i] != null ? piece(m.mine.floor[i], 'casse') : el('i', { text: signed(x) }))), el('b', { class: m.floorPen ? 'mal' : '', text: signed(m.floorPen) })),
      m.pick && button(`Tout au sol (${signed(m.floorAll)})`, () => put(-1), { kind: 'rouge', 'data-sol': true, 'data-k': 'sol' }));
  }
  function paint() {
    const v = c.view; const m = present(v, { me: c.me, name: c.name, online: c.online, sel }); if (!m.pick) sel = null;
    head.replaceChildren(el('b', { class: 'titre', text: m.title }), el('span', { class: 'annonces reserve', title: 'Pigments jetés : ils remplissent le sac quand il est vide', text: `Sac ${v.bagCount} · réserve ${v.boxCount}` })); D.setStatus(m.stuck ? 'Aucune ligne possible : tout va au sol' : m.status, m.myTurn);
    swap(controls, ...[m.recap ? v.phase === 'score' && results(m, v) : workshop(m, v), m.late && button(`Jouer pour ${c.name(m.late)}`, () => c.act({ type: 'auto' }), { kind: 'nuit', 'data-auto': true, 'data-k': 'auto' })].filter(Boolean));
    plate.hidden = !m.mine; if (m.mine) paintPlate(m, v); mine.hidden = !m.mine; if (m.mine) mine.replaceChildren(...info(m.mine)); spoken.textContent = ''; return m;
  }
  const info = (p) => [el('span', { class: 'plis' }, 'Score ', el('b', { text: String(p.score) })), p.rows > 0 && el('span', { class: 'sur', text: `${p.rows} ligne${p.rows > 1 ? 's' : ''}` }), c.view.brush === p.id && el('span', { class: 'tient' }, piece(BRUSH), 'pinceau')].filter(Boolean);
  const bonus = (b) => [b.rows && `${b.rows} ligne${b.rows > 1 ? 's' : ''} +${b.rowPts}`, b.cols && `${b.cols} colonne${b.cols > 1 ? 's' : ''} +${b.colPts}`, b.colors && `${b.colors} couleur${b.colors > 1 ? 's' : ''} +${b.colorPts}`].filter(Boolean).join(', ') || 'aucun';
  const results = (m, v) => el('div', { class: 'panneau resultats decompte' }, el('table', { class: 'results' }, el('thead', {}, el('tr', {}, ['Joueur', 'Peint', 'Sol', 'Score'].map((t) => el('th', { scope: 'col', text: t })))),
    el('tbody', {}, m.recap.map((r) => [el('tr', { 'data-pid': r.pid }, el('th', { scope: 'row' }, c.face(r.pid), el('span', { text: you(r.pid) })), el('td', {}, el('div', { class: 'peints' }, r.placed.length ? r.placed.map((x) => el('span', { title: `Ligne ${x.row + 1} : ${x.h} en ligne, ${x.v} en colonne` }, piece(x.color), el('b', { text: `+${x.pts}` }))) : '-')), el('td', { class: r.floorPen ? 'mal' : '', text: signed(r.floorPen) }), el('td', {}, `${r.before} → `, el('b', { text: String(r.after) }))), r.bonus && el('tr', { class: 'bonus', 'data-bonus': r.pid }, el('td', { colspan: '4', text: `Bonus : ${bonus(r.bonus)}` }))]).flat().filter(Boolean))),
  m.next && button('Manche suivante', () => c.act({ type: 'next' }), { kind: 'laiton', big: true, 'data-next': true, 'data-k': 'next' }));

  return {
    update(v, events, { first }) {
      if (!prev || prev.turn !== v.turn || prev.round !== v.round || prev.phase !== v.phase || first || (c.demo && prev !== v)) sel = null;
      const was = prev; const move = first ? null : taken(prev, v); const seated = v.players.some((p) => p.id === c.me); const done = scene.update(v, { prev, first, me: seated ? c.me : null }); prev = v; const m = paint();
      c.place.setTurn(v.turn ?? v.winners?.[0] ?? null); c.anchor('centre', CENTER.clone().setY(2), [66, 24]); for (const p of v.players) { const d = scene.desks.get(p.id); c.anchor(`fiche-${p.id}`, d ? scene.desks.point(d, 28, 41) : null, [58, 42]); }
      if (move) { c.sfx.token(move.n); if (!c.demo) c.say(move.pid, pigments(move.n, move.color)); }
      for (const e of events) {
        if (e.type === 'take') { if (e.brush) c.toast(`${e.pid === c.me ? 'Tu prends' : `${c.name(e.pid)} prend`} le pinceau`); if (e.dropped) done.then(() => (e.pid === c.me ? c.sfx.bad() : c.sfx.tick())); requestAnimationFrame(() => c.flash(e.pid)); }
        if (e.type === 'auto') c.toast(`${e.by === c.me ? 'Tu joues' : `${c.name(e.by)} joue`} pour ${c.name(e.pid)}`);
        if (e.type === 'round') { c.sfx.draw(6); c.toast(e.first === c.me ? 'Tu commences : tu avais le pinceau' : `${c.name(e.first)} commence`); }
        if (e.type === 'roundEnd') { const r = e.recap.find((x) => x.pid === c.me); if (r) done.then(() => (r.after > r.before ? c.sfx.good() : c.sfx.bad())); }
      }
      if (was && was.round === v.round && v.phase !== 'play' && was.phase === 'play') c.sfx.trick();
      D.yourTurn(`${v.round}:${v.phase}:${v.turn}`, m.myTurn || m.next, first);
    },
    tag: (pid) => info(c.view.players.find((x) => x.id === pid)), recap: (v) => results(present(v, { me: c.me, name: c.name }), v),
    dispose() { scene.dispose(); D.dispose(); },
  };
}
