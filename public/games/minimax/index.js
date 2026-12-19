/* MINIMAX — interface et accord avec la scène. Ma grille est faite de boutons ; celles des autres sont sur la table,
   et toutes se relisent en grand à la demande. */
import { el, button, swap } from '../../ui/components.js';
import { handDock } from '../common/handdock.js';
import { present, board, moves, points, signed, COLS } from './present.js';
import { MinimaxScene, DECK, DISCARD, DRAWN } from './scene.js';
import { tile, rack } from './faces.js';

export const css = '/games/minimax/minimax.css';

export function create(c) {
  const scene = new MinimaxScene(c.place); let mode = null; let prev = null; let all = false;
  const grid = el('div', { class: 'grille', role: 'group', 'aria-label': 'Ta grille' }); const sheet = el('section', { class: 'grilles panneau', 'aria-label': 'Les grilles de tous', hidden: true });
  const D = handDock(c, { body: grid, side: true }); const { head, controls, spoken, mine } = D; c.hud.append(sheet);
  const you = (pid) => (pid === c.me ? 'Toi' : c.name(pid));
  grid.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: COLS, ArrowUp: -COLS }[e.key]; const at = Number(document.activeElement?.dataset.cell); if (!d || Number.isNaN(at)) return; e.preventDefault(); for (let i = at + d; i >= 0 && i < 12; i += d) { const b = grid.querySelector(`button[data-cell="${i}"]`); if (b) { b.focus(); return; } } });

  function press(t) {
    const v = c.view; const m = present(v, { me: c.me, name: c.name, mode }); if (!m.tiles[t.i].can) return;
    if (v.phase === 'reveal') c.act({ type: 'reveal', cell: t.i }); else if (m.mode === 'take') { c.act({ type: 'swap', cell: t.i, from: 'discard' }); if (!c.demo) mode = null; } else c.act({ type: m.mode === 'flip' ? 'flip' : 'swap', cell: t.i });
  }
  const choose = (x) => { mode = x; c.sfx.click(); paint(); if (x) grid.querySelector('button:not([aria-disabled])')?.focus({ preventScroll: true }); };
  const thumb = (v) => el('img', { class: 'tenue', src: tile(v).toURL(), alt: '' });
  function paint(moved = []) {
    const v = c.view; const m = present(v, { me: c.me, name: c.name, online: c.online, mode }); if (!m.myTurn) mode = null;
    swap(head, el('b', { class: 'titre', text: m.title }), m.lastRound ? el('b', { class: 'dernier', text: `Dernier tour : ${m.lastRound === c.me ? 'tu as' : `${c.name(m.lastRound)} a`} fermé` }) : el('span', { class: 'annonces', text: `Fin à ${m.limit} points` }));
    D.setStatus(m.status, m.yours);
    swap(controls, ...(m.results ? [results(m)] : [
      m.draw && button('Piocher', () => c.act({ type: 'draw' }), { kind: 'laiton', 'data-draw': true, 'data-k': 'draw' }),
      m.take != null && button([`Prendre le ${m.take}`], () => choose('take'), { kind: 'bois', 'data-discard': true, 'data-k': 'take' }),
      m.mode === 'take' && button('Annuler', () => { choose(null); controls.querySelector('[data-discard]')?.focus(); }, { kind: 'nuit', 'data-cancel': true, 'data-k': 'annuler' }),
      ...(m.choose ? [el('span', { class: 'en-main' }, thumb(v.drawn)), button('Échanger', () => choose('swap'), { kind: 'nuit', 'data-mode': 'swap', 'data-k': 'swap', 'aria-pressed': String(m.mode === 'swap') }), button('Défausser et retourner', () => choose('flip'), { kind: 'nuit', 'data-mode': 'flip', 'data-k': 'flip', 'aria-pressed': String(m.mode === 'flip'), disabled: !m.canFlip })] : []),
      m.late && button(`Jouer pour ${m.late.length > 1 ? 'les absents' : c.name(m.late[0])}`, () => c.act({ type: 'afk' }), { kind: 'rouge', 'data-afk': true, 'data-k': 'afk' }),
      button([el('i', { class: 'ico-grille', 'aria-hidden': 'true' }), el('span', { class: 'mot', text: 'Grilles' })], () => { all = !all; paint(); if (all) sheet.querySelector('button')?.focus(); }, { kind: 'nuit', 'data-k': 'grilles', 'aria-expanded': String(all), 'aria-label': 'Les grilles de tous', title: 'Voir les grilles de tous en grand' })]));
    const hot = new Set(moved.filter((x) => x.pid === c.me).map((x) => x.cell));
    grid.hidden = !m.mine; swap(grid, m.tiles.map((t) => {
      const img = el('img', { src: tile(t.gone ? 'x' : t.v).toURL(), alt: '' }); const k = `cell${t.i}`;
      if (t.gone) return el('span', { class: `tuile vide ${hot.has(t.i) ? 'neuve' : ''}`, 'data-cell': String(t.i), role: 'img', 'aria-label': t.label }, img);
      return el('button', { type: 'button', class: `tuile ${t.up ? '' : 'cachee'} ${hot.has(t.i) ? 'neuve' : ''}`, 'data-cell': String(t.i), 'data-k': k, 'aria-label': t.label, 'aria-disabled': t.can ? null : 'true', onclick: () => press(t) }, img, t.note && el('span', { class: `apercu ${t.note === 'Colonne !' ? 'or' : t.note[0] === '-' ? 'mieux' : t.note[0] === '+' ? 'pire' : ''}`, text: t.note }));
    }));
    grid.classList.toggle('active', m.tiles.some((t) => t.can));
    spoken.textContent = v.drawn != null ? `Carte piochée : ${v.drawn}. Défausse : ${v.discardTop ?? 'vide'}.` : v.discardTop != null && !m.results ? `Défausse : ${v.discardTop}` : '';
    mine.hidden = !m.mine; if (m.mine) mine.replaceChildren(...info(m.mine, v));
    sheet.hidden = !all; if (all) swap(sheet, el('div', { class: 'toutes' }, v.players.map((p) => el('figure', {}, el('img', { src: rack(board(p)).toURL(), alt: `${you(p.id)} : ${board(p).map((x) => (x === 'x' ? 'vide' : x ?? 'cachée')).join(', ')}` }), el('figcaption', {}, el('b', { text: you(p.id) }), ` ${points(p.visible)}`)))), button('Fermer', () => { all = false; paint(); controls.querySelector('[data-k="grilles"]')?.focus(); }, { kind: 'laiton', 'data-k': 'fermer' }));
    return m;
  }
  const info = (p, v) => [el('span', { class: 'plis', 'aria-label': `${points(p.visible)} visibles, ${p.hidden} cartes cachées` }, el('b', { text: String(p.visible) }), p.hidden ? ` + ${p.hidden} cachée${p.hidden > 1 ? 's' : ''}` : ' au total'), el('span', { class: 'discret', text: `Partie : ${p.total}` }), v.closer === p.id && el('span', { class: 'ferme', text: 'A fermé' })].filter(Boolean);
  const results = (m) => el('div', { class: 'panneau resultats' }, el('table', { class: 'results' }, el('thead', {}, el('tr', {}, ['Joueur', 'Grille', 'Manche', 'Total'].map((t) => el('th', { scope: 'col', text: t })))),
    el('tbody', {}, m.results.map((r) => el('tr', { class: r.doubled ? 'perd' : 'juste', 'data-pid': r.pid }, el('th', { scope: 'row' }, c.face(r.pid), el('span', { text: you(r.pid) }), r.closer && el('small', { class: 'ferme', text: 'a fermé' })), el('td', { text: String(r.raw) }), el('td', {}, signed(r.score), r.doubled && el('span', { class: 'ecart', text: ' doublé' })), el('td', {}, el('b', { text: String(r.total) })))))),
  m.next && button('Manche suivante', () => c.act({ type: 'next' }), { kind: 'laiton', big: true, 'data-next': true, 'data-k': 'next' }));

  return {
    update(v, events, { first }) {
      const same = prev && prev.turn === v.turn && prev.round === v.round && prev.phase === v.phase; if (!same || (prev.drawn == null) !== (v.drawn == null)) mode = null;
      const moved = first ? [] : moves(prev, v); const m = paint(moved); const me = m.mine ? c.me : null; const done = scene.update(v, { prev, first, me });
      c.place.setTurn(v.phase === 'play' ? v.turn : v.phase === 'over' ? v.winners[0] : null);
      c.anchor('pioche', DECK.clone().setY(2), [34, 30]); c.anchor('defausse', DISCARD.clone().setY(2), [34, 26]); c.anchor('piochee', v.drawn != null ? DRAWN.clone().setY(2) : null, [34, 26]);
      for (const k of moved) if (k.kind !== 'gone') { if (k.kind === 'flip') c.sfx.flip(); else c.sfx.card(); break; }
      const gone = moved.filter((k) => k.kind === 'gone'); if (gone.length && v.phase === 'play') { const pid = gone[0].pid; done.then(() => c.sfx.coin()); c.toast(`${pid === c.me ? 'Tu élimines' : `${c.name(pid)} élimine`} une colonne !`); requestAnimationFrame(() => c.flash(pid)); }
      for (const e of events) {
        if (e.type === 'draw') c.sfx.draw(1);
        if (e.type === 'first') c.toast(`${e.pid === c.me ? 'Tu commences' : `${c.name(e.pid)} commence`} : plus gros total, ${e.sum}`);
        if (e.type === 'close') { c.sfx.alert(); c.toast(`${e.pid === c.me ? 'Tu as' : `${c.name(e.pid)} a`} tout retourné : dernier tour !`); }
        if (e.type === 'round') c.sfx.draw(8);
        if (e.type === 'roundEnd') { const r = e.results.find((x) => x.pid === c.me); if (r) done.then(() => (r.raw === Math.min(...e.results.map((x) => x.raw)) ? c.sfx.good() : r.doubled ? c.sfx.bad() : c.sfx.trick())); for (const x of e.results) if (x.doubled) c.toast(x.pid === c.me ? 'Tes points sont doublés !' : `${c.name(x.pid)} : points doublés !`); }
      }
      prev = v; D.yourTurn(`${v.round}:${v.phase}:${v.turn}:${v.drawn != null}`, m.yours, first, { cards: v.drawn != null || v.phase === 'reveal' });
    },
    tag: (pid) => info(c.view.players.find((x) => x.id === pid), c.view),
    recap: (v) => results(present(v, { me: c.me, name: c.name })),
    dispose() { scene.dispose(); D.dispose(); sheet.remove(); },
  };
}
