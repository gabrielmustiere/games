const free = '.grille button:not([aria-disabled])'; let n = 0;
export default { options: { limit: 50 }, next: ['[data-next]', free, '[data-draw]'], boxes: ['.tuile'], recap: '.results tbody tr', turns: 1200,
  // retourne ou remplace d'abord les cartes cachées ; parfois prend la défausse, parfois défausse
  async move(page, press) {
    const go = page.locator('[data-next]'); if (await go.count()) { await press(go.first()); return true; }
    const tile = async () => { const h = page.locator('.grille .cachee:not([aria-disabled])'); await press((await h.count()) ? h.first() : page.locator(free).first()); return true; };
    const flip = page.locator('[data-mode="flip"]:not([disabled])'); if (n++ % 3 === 0 && await flip.count()) { await press(flip); return tile(); }
    if (await page.locator(free).count()) return tile();
    const take = page.locator('[data-discard]'); if (n % 5 === 0 && await take.count()) { await press(take); return tile(); }
    const draw = page.locator('[data-draw]'); if (!(await draw.count())) return false; await press(draw); return true;
  },
  shots: {
    options: { limit: 100 }, players: 4, turns: 1500,
    bot(v, pid, r) { const p = v.players.find((x) => x.id === pid); const pick = (f) => { const l = p.cells.map((c, i) => [c, i]).filter(([c]) => c && f(c)); return l.length ? l[r(l.length)][1] : null; }; if (v.phase === 'score') return { type: 'next' }; if (v.phase === 'reveal') return p.revealed < v.reveal ? { type: 'reveal', cell: pick((c) => !c.up) } : null; if (v.turn !== pid) return null; if (v.drawn == null) return { type: 'draw' }; const high = pick((c) => c.up && c.v > v.drawn + 2); const hid = pick((c) => !c.up); return high != null ? { type: 'swap', cell: high } : v.drawn > 4 && hid != null ? { type: 'flip', cell: hid } : { type: 'swap', cell: hid ?? pick(() => true) }; },
    want: { depart: (v, me) => v.phase === 'reveal' && v.players.find((p) => p.id === me).revealed === 1, choix: (v, me) => v.turn === me && v.drawn == null && v.players.find((p) => p.id === me).hidden < 7, echange: (v, me) => v.turn === me && v.drawn != null && v.players.find((p) => p.id === me).hidden < 6, colonne: (v) => v.phase === 'play' && v.players.some((p) => p.cells.some((c) => !c)), manche: (v) => v.phase === 'score', grilles: (v) => v.round > 1 && v.phase === 'play' && v.players.every((p) => p.hidden < 7), fin: (v, me, over) => over },
    covers: ['grilles'], before: { grilles: (p) => p.locator('[data-k="grilles"]').click() }, after: { grilles: (p) => p.locator('[data-k="fermer"]').click() },
  },
};
