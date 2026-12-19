import { lineProblem, preview } from '../../public/games/palette/present.js';
const PIG = 'button.pigment:not([tabindex="-1"])'; const LINE = '.ligne.cible'; let n = 0;
const moves = (v, p) => [...v.pots.map((x, i) => [i, x]), ['center', v.center]].flatMap(([source, l]) => [...new Set(l)].flatMap((color) => [-1, 0, 1, 2, 3, 4].filter((row) => row < 0 || !lineProblem(p, row, color)).map((line) => ({ source, color, line }))));
export default { next: ['[data-next]', PIG], boxes: ['.pigment', '.ligne', '.fresque span', '.dalle'], recap: '.results tbody tr', turns: 900,
  // une couleur différente à chaque fois : la première ligne de la fresque finit par se remplir
  async move(page, press) {
    const go = page.locator('[data-next]'); if (await go.count()) { await press(go.first()); return true; }
    const all = page.locator(PIG); const k = await all.count(); if (!k) return false; await press(all.nth(n++ % k));
    const line = page.locator(LINE); if (!(await line.count())) { await press(page.locator('[data-sol]')); return true; }
    const top = page.locator(`${LINE}[data-row="0"]`); await press((await top.count()) ? top : line.last()); return true;
  },
  shots: {
    players: 3, turns: 900,
    bot(v, pid, r) {
      if (v.phase === 'score') return { type: 'next' }; if (v.turn !== pid) return null; const p = v.players.find((x) => x.id === pid);
      const rated = moves(v, p).map((m) => { const x = preview(v, p, m, m.line); return { m, k: x.floor * 2 + (x.points ?? -x.missing) + r(2) }; }).sort((a, b) => b.k - a.k); return { type: 'take', ...rated[0].m };
    },
    want: { choix: (v, me) => v.phase === 'play' && v.turn === me && v.round > 1 && v.pots.filter((p) => p.length).length > 3, selection: (v, me) => v.phase === 'play' && v.turn === me && v.round > 1 && v.pots.some((p) => p.length), centre: (v, me) => v.phase === 'play' && v.turn === me && v.round > 1 && v.center.length > 6, manche: (v) => v.phase === 'score' && v.round > 2, fin: (v, me, over) => over },
    before: { selection: (p) => p.locator(PIG).first().click() },
  },
};
