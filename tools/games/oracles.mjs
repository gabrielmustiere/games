// MAGE=1 : pour les captures, je laisse la place d'oracle et je devine
import { clueProblem } from '../../public/games/oracles/present.js';
const mage = !!process.env.MAGE; let n = 0; const IDEAS = ['Xylophone', 'Kayak', 'Zigzag', 'Quiproquo', 'Wagon', 'Jonquille', 'Yaourt', 'Kiosque', 'Bivouac', 'Zeppelin', 'Judo', 'Oxygène'];
export default { seats: 4, next: ['[data-go]', '[data-send]', 'button.mot'], boxes: ['.mot', '.nombre', '.champ', '.guilde'], recap: '.finale .mot', turns: 900,
  // l'oracle donne un indice sans rapport, les mages révèlent au hasard et passent parfois
  async move(page, press) {
    const go = page.locator('[data-go]:not([disabled])'); if (await go.count()) { await press(go); return true; }
    if (await page.locator('[data-send]').count()) { const field = page.locator('#indice'); for (let i = n++; ; i++) { await field.fill(IDEAS[i % IDEAS.length]); if (await page.locator('[data-send]:not([disabled])').count()) break; } await press(page.locator(`[data-count="${n % 4}"]`)); await press(page.locator('[data-send]')); return true; }
    if (!(await page.locator('button.mot').count())) return false; const at = page.locator('button.mot.pointe'); const pass = page.locator('[data-pass]');
    if (await at.count()) await press(at); else if (n++ % 4 === 3 && await pass.count()) await press(pass); else { const all = page.locator('button.mot'); await press(all.nth((n * 7) % await all.count())); } return true;
  },
  shots: {
    players: 6, turns: 600,
    bot(v, pid, r, all) {
      const p = v.players.find((x) => x.id === pid); const host = all[0].me; const mine = v.players.find((x) => x.id === host);
      if (v.phase === 'teams') { if (mage !== mine.oracle) return { type: 'go' }; return mage ? (p.team === mine.team && pid !== host ? { type: 'oracle' } : null) : pid === host ? { type: 'oracle' } : null; }
      if (v.phase === 'clue') { if (v.oracles[v.turn] !== pid) return null; let i = r(IDEAS.length); while (clueProblem(v, IDEAS[i % IDEAS.length]) !== null) i++; return { type: 'clue', word: IDEAS[i % IDEAS.length], count: 1 + r(3) }; }
      if (p.team !== v.turn || p.oracle || p.seer) return null; if (v.pointed) return { type: 'point', i: v.pointed.i };
      const key = all.find((x) => x.view.key)?.view.key; const free = v.words.map((_, i) => i).filter((i) => !v.revealed[i] && (!key || key[i] !== 'curse')); const good = key ? free.filter((i) => key[i] === v.turn) : free; const list = r(4) ? good : free; return { type: 'point', i: list[r(list.length)] };
    },
    want: mage ? {
      mage: (v, me) => v.phase === 'guess' && v.turn === v.myTeam && !v.isOracle && !v.pointed && v.clues > 3, pointe: (v) => v.phase === 'guess' && v.turn === v.myTeam && !v.isOracle && !!v.pointed && v.clues > 5, attente: (v) => v.phase === 'clue' && v.clues > 4, fin: (v, me, over) => over,
    } : { guildes: (v) => v.phase === 'teams', oracle: (v, me) => v.phase === 'clue' && v.oracles[v.turn] === me && v.clues > 3, silence: (v) => v.phase === 'guess' && v.turn === v.myTeam && v.clues > 5, carnet: (v) => v.clues > 6 },
    covers: ['carnet'], before: { oracle: (p) => p.locator('#indice').fill('Océan'), carnet: (p) => p.evaluate(() => document.querySelector('[data-k="carnet"]').offsetWidth && document.querySelector('[data-k="carnet"]').click()) }, after: { oracle: (p) => p.locator('#indice').fill(''), carnet: (p) => p.evaluate(() => document.querySelector('[data-k="fermer"]')?.click()) },
  },
};
