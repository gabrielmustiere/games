let n = 0;
export default { next: ['[data-roll]:not([aria-disabled])', '[data-cat]'], boxes: ['.de', '.case', '.carnet td'], recap: '.results tbody tr',
  // un lancer, parfois un dé gardé puis un deuxième lancer, puis la première case libre
  async move(page, press) {
    const roll = page.locator('[data-roll]:not([aria-disabled])'); const cat = page.locator('[data-cat]:visible');
    if (await roll.count() && !(await cat.count())) { await press(roll); return true; }
    if (!(await cat.count())) return false;
    if (n++ % 5 === 0 && await roll.count()) { const die = page.locator('button.de').nth(n % 5); await press(die); if (await die.getAttribute('aria-pressed') !== 'true') throw new Error('dé non gardé'); await press(roll); return true; }
    await press(cat.first()); return true;
  },
  shots: {
    bot(v, pid, rng) { if (v.turn !== pid) return null; if (v.rollsLeft === 3 || (v.rollsLeft > 0 && rng(3))) { const best = v.dice && [1, 2, 3, 4, 5, 6].sort((a, b) => v.dice.filter((d) => d === b).length - v.dice.filter((d) => d === a).length)[0]; const keep = v.dice ? v.dice.map((d) => d === best) : []; if (!keep.length || !keep.every(Boolean)) return { type: 'roll', keep }; } const k = Object.entries(v.preview).sort((a, b) => b[1] - a[1])[0][0]; return { type: 'score', cat: k }; },
    want: { gobelet: (v, me) => v.turn === me && !v.dice && v.players[0].filled === 1, choix: (v, me) => v.turn === me && v.dice && v.rollsLeft === 1 && v.players[0].filled > 3, autre: (v, me) => v.turn && v.turn !== me && v.dice && v.kept.some(Boolean) && v.players[0].filled > 5, carnets: (v, me) => v.turn === me && v.dice && v.players[0].filled > 7, fin: (v, me, over) => over },
    covers: ['carnets'], before: { carnets: (p) => p.locator('[data-k="carnets"]:visible').click({ timeout: 1000 }).catch(() => {}) }, after: { carnets: (p) => p.locator('[data-k="fermer"]:visible').click({ timeout: 1000 }).catch(() => {}) },
  },
};
