/* NÉON — interface et accord avec la scène. Ma fiche est faite de boutons ; celles des autres sont des enseignes. */
import { el, button, swap } from '../../ui/components.js';
import { handDock } from '../common/handdock.js';
import { present, moves, LABEL, ROWS, START, count } from './present.js';
import { NeonScene, TRAY } from './scene.js';
import { symbol, die, lock } from './faces.js';

export const css = '/games/neon/neon.css';

export function create(c) {
  const scene = new NeonScene(c.place); let sel = { ...START }; let key = null; let prev = null; let rolling = null; let fresh = new Set();
  const sheet = el('div', { class: 'fiche', role: 'group', 'aria-label': 'Ta fiche' }); const D = handDock(c, { body: sheet, side: true }); const { head, controls, spoken, mine } = D;
  const you = (pid) => (pid === c.me ? 'Toi' : c.name(pid)); const img = (pix, cls, alt = '') => el('img', { class: cls, src: pix.toURL(), alt });
  sheet.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; const all = [...sheet.querySelectorAll('button')]; const i = all.indexOf(document.activeElement); if (!d || i < 0) return; e.preventDefault(); all[(i + d + all.length) % all.length].focus(); });
  const set = (x) => { sel = x; c.sfx.click(); paint(); };
  function tap(cell, roller) {
    if (cell.picked === 'white') { set({ ...START }); return; } if (cell.picked === 'color') { set({ ...sel, color: null }); return; }
    const o = cell.option; if (!o) return; if (o.kind === 'white') set({ stage: roller ? 'color' : 'white', white: o.row, color: null }); else set({ ...sel, color: { row: o.row, w: o.w, value: o.value } });
  }
  function tray(v) {
    const d = v.dice; const sum = (w, row) => el('small', { text: `${d.w1 + d[row]} · ${d.w2 + d[row]}` });
    return el('div', { class: 'jet-neon' }, el('span', { class: 'blancs', role: 'img', 'aria-label': `Dés blancs : ${d.w1} et ${d.w2}, somme ${v.whiteSum}` }, img(die(d.w1), 'de-neon'), img(die(d.w2), 'de-neon'), el('b', { class: 'somme-blanche', text: String(v.whiteSum) })),
      ...ROWS.filter((r) => d[r] != null).map((r) => el('span', { class: 'couleur-neon', 'data-c': r, role: 'img', 'aria-label': `Dé ${LABEL[r].toLowerCase()} : ${d[r]}. Avec un blanc : ${d.w1 + d[r]} ou ${d.w2 + d[r]}` }, img(die(d[r], r), 'de-neon'), sum(d, r))));
  }
  function paint() {
    const v = c.view; const m = present(v, { me: c.me, name: c.name, online: c.online, sel, rolling: !!rolling });
    head.replaceChildren(el('b', { class: 'titre', text: m.title }), el('span', { class: 'fermes', role: 'img', 'aria-label': `${m.shut} tube${m.shut > 1 ? 's' : ''} fermé${m.shut > 1 ? 's' : ''} sur 2` }, el('span', { text: 'Tubes fermés' }), [0, 1].map((i) => el('i', { class: i < m.shut ? 'perle' : 'perle vide' }))));
    D.setStatus(m.status, m.yours);
    swap(controls, ...[v.phase === 'mark' && !rolling && tray(v), m.log && v.phase === 'roll' && el('p', { class: 'bilan' }, m.log.map((x) => el('span', {}, el('b', { text: `${you(x.pid)} : ` }), x.text))),
      el('div', { class: 'boutons' }, m.roll && button(m.roll, () => c.act({ type: 'roll' }), { kind: 'laiton', big: true, 'data-roll': true, 'data-k': 'roll' }), m.clear && button('Effacer', () => set({ ...START }), { kind: 'nuit', 'data-clear': true, 'data-k': 'clear' }), m.skip && button(m.skip, () => set({ ...sel, stage: 'color' }), { kind: 'bois', 'data-skip': true, 'data-k': 'skip' }),
        m.done && button(m.done.text, () => c.act({ type: 'done', white: sel.white, color: sel.color ? { row: sel.color.row, w: sel.color.w } : null }), { kind: m.done.penalty ? 'rouge' : 'laiton', 'data-done': true, 'data-k': 'done' }), m.absent && button('Les absents passent', () => c.act({ type: 'afk' }), { kind: 'nuit', 'data-afk': true, 'data-k': 'afk' }))].filter(Boolean));
    sheet.hidden = !m.mine; swap(sheet, m.rows.map((r) => el('div', { class: `tube ${r.row} ${r.closed ? 'clos' : ''}`, 'data-row': r.row, role: 'group', 'aria-label': `Tube ${LABEL[r.row].toLowerCase()}${r.closed ? ', fermé' : ''}` }, el('span', { class: 'nom-tube' }, img(symbol(r.row), 'symbole')),
      el('span', { class: 'cellules' }, r.cells.map((x) => { const cls = `cellule ${x.lit ? 'allumee' : ''} ${x.lost ? 'perdue' : ''} ${x.picked ? 'choisie' : ''} ${fresh.has(`${r.row}:${x.i}`) ? 'neuve' : ''}`; const name = `${LABEL[r.row]} ${x.value}`;
        return x.option || (x.picked && m.mark) ? el('button', { type: 'button', class: `${cls} possible`, 'data-row': r.row, 'data-i': String(x.i), 'data-k': `${r.row}${x.i}`, 'aria-pressed': String(!!x.picked), 'aria-label': `${name}${x.picked ? ', choisie' : ''}`, onclick: () => tap(x, m.roller) }, String(x.value)) : el('span', { class: cls, 'data-i': String(x.i), title: `${name}${x.lit ? ', allumée' : x.lost ? ', perdue' : ''}` }, String(x.value)); }),
      el('span', { class: `cellule serrure ${r.lock ? 'allumee' : ''}`, title: r.closed ? 'Tube fermé' : 'Une case de plus quand tu fermes le tube' }, img(lock(r.row, r.lock), 'cadenas'))),
      el('span', { class: 'gain' }, el('b', { text: String(r.points) }), r.after !== r.points && el('i', { text: `→ ${r.after}` })))));
    spoken.textContent = ''; mine.hidden = !m.mine; if (m.mine) mine.replaceChildren(...info(m.mine, m.total)); return m;
  }
  const fuses = (n) => el('span', { class: 'fusibles', role: 'img', 'aria-label': `${n} pénalité${n > 1 ? 's' : ''} sur 4`, title: 'Pénalités : −5 chacune, la quatrième arrête la partie' }, [0, 1, 2, 3].map((i) => el('i', { class: i < n ? 'grille' : '' })));
  const info = (p, after = p.total) => [el('span', { class: 'plis' }, 'Total ', el('b', { text: String(p.total) }), after !== p.total && el('i', { class: 'apres', text: ` → ${after}` })), fuses(p.penalties), c.view.roller === p.id && c.view.phase !== 'over' && el('span', { class: 'donneur', text: 'Lanceur' }), c.view.phase === 'mark' && p.id !== c.me && p.done && el('span', { class: 'sur', text: 'A validé' })].filter(Boolean);
  const results = (v) => el('div', { class: 'resultats' }, el('table', { class: 'results' }, el('thead', {}, el('tr', {}, el('th', { scope: 'col', text: 'Joueur' }), ROWS.map((r) => el('th', { scope: 'col' }, img(symbol(r), 'symbole', LABEL[r]))), el('th', { scope: 'col', text: 'Pénalités' }), el('th', { scope: 'col', text: 'Total' }))),
    el('tbody', {}, present(v, { me: c.me, name: c.name }).ranking.map((p) => el('tr', { 'data-pid': p.id }, el('th', { scope: 'row' }, c.face(p.id), el('span', { text: you(p.id) })), ROWS.map((r) => el('td', { title: `${count(p, r)} cases`, text: String(p.rowScores[r]) })), el('td', { text: p.penalties ? `−${p.penalties * 5}` : '0' }), el('td', {}, el('b', { text: String(p.total) }))))))); 

  return {
    update(v, events, { first }) {
      const k = `${v.rolls}:${v.phase}`; if (k !== key) { key = k; sel = { ...START }; }
      const rolled = !!v.dice && (!prev || prev.rolls !== v.rolls) && !first; const was = prev?.players.find((p) => p.id === c.me); const now = v.players.find((p) => p.id === c.me); fresh = new Set(!first && was && now ? ROWS.flatMap((r) => now.marks[r].filter((i) => !was.marks[r].includes(i)).map((i) => `${r}:${i}`)) : []);
      const resolved = !first && v.last && prev && v.phase !== 'mark' && prev.phase === 'mark'; const done = scene.update(v, { me: now ? c.me : null, first, rolled }); prev = v;
      if (done) { rolling = done; c.sfx.dice(); done.then(() => { if (rolling !== done) return; rolling = null; const m = paint(); D.yourTurn(`${v.rolls}:mark`, m.mark, false); }); } else if (!rolled && v.phase !== 'mark') rolling = null;
      const m = paint(); c.place.setTurn(v.phase === 'over' ? v.winners[0] : v.roller); c.anchor('des', TRAY.clone().setY(2), [72, 40]); for (const p of v.players) { const r = scene.desks.get(p.id); c.anchor(`fiche-${p.id}`, r ? scene.desks.point(r, 28, 41) : null, [58, 42]); }
      if (resolved) {
        const mine2 = v.last.marks.find((x) => x.pid === c.me); if (mine2?.penalty) { c.sfx.bad(); c.toast('Pénalité : −5 points'); } else if (mine2?.white || mine2?.color) c.sfx.good(); else c.sfx.tick();
        for (const x of v.last.marks) { c.say(x.pid, moves(x)); } for (const r of v.last.closed) { c.sfx.coin(); const by = v.last.marks.filter((x) => x.locked.includes(r)).map((x) => you(x.pid)); c.toast(`Tube ${LABEL[r].toLowerCase()} fermé par ${by.join(' et ').replace(/^Toi/, 'toi')}`); }
      }
      if (v.phase === 'roll') D.yourTurn(`${v.rolls}:roll`, m.yours, first); else if (first) D.yourTurn(`${v.rolls}:mark`, m.mark, true);
    },
    tag: (pid) => info(c.view.players.find((x) => x.id === pid)), recap: results,
    dispose() { rolling = null; scene.dispose(); D.dispose(); },
  };
}
