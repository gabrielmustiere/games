import { options, START } from '../../public/games/neon/present.js';
export default { next: ['[data-roll]', '[data-done]'], boxes: ['.cellule', '.tube'], recap: '.results tbody tr', turns: 900,
  // allume la première case proposée à chaque étape, puis valide
  async move(page, press) {
    const roll = page.locator('[data-roll]'); if (await roll.count()) { await press(roll); return true; }
    const done = page.locator('[data-done]'); if (!(await done.count())) return false;
    const free = page.locator('.cellule.possible:not(.choisie)'); if (await free.count()) await press(free.first()); else if (await page.locator('[data-skip]').count()) await press(page.locator('[data-skip]'));
    if (await page.locator('.cellule.possible:not(.choisie)').count() && await page.locator('.cellule.choisie').count()) await press(page.locator('.cellule.possible:not(.choisie)').first());
    await press(done); return true;
  },
  shots: {
    players: 4,
    bot(v, pid, r) { const p = v.players.find((x) => x.id === pid); if (v.phase === 'roll') return v.roller === pid ? { type: 'roll' } : null; if (v.phase !== 'mark' || p.done) return null; const near = (m) => { const l = [...m].map(([k, o]) => ({ o, i: Number(k.split(':')[1]) })).sort((a, b) => (a.i - Math.max(-1, ...p.marks[a.o.row])) - (b.i - Math.max(-1, ...p.marks[b.o.row]))); const x = l[0]; return x && x.i - Math.max(-1, ...p.marks[x.o.row]) <= 3 + r(2) ? x.o : null; }; const w = near(options(v, p, v.roller === pid, START)); const c = v.roller === pid ? near(options(v, p, true, { stage: 'color', white: w?.row ?? null, color: null })) : null; return { type: 'done', white: w?.row ?? null, color: c ? { row: c.row, w: c.w } : null }; },
    want: { lancer: (v, me) => v.phase === 'roll' && v.roller === me && v.rolls > 3, blanc: (v, me) => v.phase === 'mark' && v.roller !== me && !v.players.find((p) => p.id === me).done && v.rolls > 6, couleur: (v, me) => v.phase === 'mark' && v.roller === me && !v.players.find((p) => p.id === me).done && v.rolls > 8, ferme: (v) => v.phase !== 'over' && Object.values(v.closed).some(Boolean), fin: (v, me, over) => over },
  },
};
