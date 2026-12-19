// Captures du tarot en vraie partie à 4 : node tools/tarot-shots.mjs dossier formats
import { mkdirSync } from 'node:fs';
import { startServer, launch, VIEWPORTS, ROOT, openRoom } from './lib.mjs';
const [dir = 'tarot', fmt = 'desktop,mobile'] = process.argv.slice(2); mkdirSync(`${ROOT}shots/${dir}`, { recursive: true });
const browser = await launch(); let bad = 0;
const bot = (g) => { const v = g.state.match?.view; if (!v || v.turn !== g.pid) return null; if (v.phase === 'bid') return { type: 'bid', bid: v.forbidden === 1 ? 0 : 1 }; if (v.phase === 'excuse') return { type: 'excuse', as: 22 }; if (v.phase === 'play') return { type: 'play', card: v.hand.at(-1), as: 22 }; return null; };
try {
  await Promise.all((fmt === 'tous' ? Object.keys(VIEWPORTS) : fmt.split(',')).map(async (f) => {
    const srv = await startServer(); // un serveur par format : la limite de débit vaut par adresse
    const { id, guests } = await openRoom(srv.base, 'tarot', [['Léa', '0-2-3-1-0'], ['Maximilien', '2-1-4-4-2'], ['Zoé', '0-7-7-2-3']], { lives: 5, start: 4 });
    const ctx = await browser.newContext(VIEWPORTS[f]); await ctx.addInitScript(() => { localStorage.setItem('pixeltable.name', 'Gabriel'); localStorage.setItem('pixeltable.look', '1-4-1-3-1'); });
    const p = await ctx.newPage(); p.on('pageerror', (e) => { bad++; console.error(f, e.message); }); p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall/.test(m.text())) { bad++; console.error(f, m.text().slice(0, 600)); } });
    await p.goto(`${srv.base}/s/${id}`); await p.waitForSelector('[data-k="lancer"]'); await p.click('[data-k="lancer"]'); await p.waitForSelector('.dock');
    const idle = () => p.evaluate(async () => { const e = window.pixeltable.engine; await new Promise((r) => requestAnimationFrame(r)); await e.anim.idle(); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); });
    const snap = async (n) => { await p.waitForFunction((x) => window.pixeltable.seq >= x, guests[0].state.seq); await idle(); await p.screenshot({ path: `${ROOT}shots/${dir}/${n}-${f}.png` }); };
    const want = new Set(['annonce', 'jeu', 'pli', 'resultats', 'front', 'fin']); const seen = new Set(); let short = false;
    try { for (let i = 0; i < 400 && seen.size < want.size; i++) {
      const st = guests[0].state.match; const v = st.view; const me = v.players.find((x) => !guests.some((g) => g.pid === x.id)).id;
      const shot = async (n) => { if (!seen.has(n)) { seen.add(n); await snap(n); } };
      if (st.over) { await p.waitForSelector('.fin'); await shot('fin'); break; }
      if (v.phase === 'score') { await p.waitForSelector('[data-next]', { timeout: 6000 }); await shot('resultats'); const n = guests[0].state.seq; await guests[0].act({ type: 'next' }); while (guests[0].state.seq === n) await new Promise((r) => setTimeout(r, 4)); } else if (v.trickDone && v.phase === 'play' && !seen.has('pli')) await shot('pli');
      else if (v.turn === me) {
        if (v.phase === 'bid') { await p.waitForSelector('[data-bid]'); await shot(v.cards === 1 ? 'front' : 'annonce'); if (v.cards === 1 && !short) { short = true; const n = guests[0].state.match.n; await guests[0].post('stop', { match: n }); await guests[0].post('lobby', { options: { lives: 1, start: 1 } }); await guests[0].post('start'); while (!(guests.every((g) => g.state.match && g.state.match.n > n))) await new Promise((r) => setTimeout(r, 4)); await p.waitForFunction((x) => window.pixeltable.seq >= x, guests[0].state.seq); continue; } await p.locator(v.forbidden === 1 ? '[data-bid="0"]' : '[data-bid="1"]').click(); } else if (v.phase === 'excuse') await p.locator('[data-exc]').last().click();
        else { await p.waitForSelector('.hand .carte:not([aria-disabled])'); if (v.trick.length >= 1 && !v.trickDone) await shot('jeu'); const card = p.locator('.hand .carte').first(); const n = await card.getAttribute('data-card'); await card.click(); if (n === '0') await p.locator('[data-play-exc]').last().click(); }
        const key = JSON.stringify([v.round, v.phase, v.trick.length, v.turn]); for (let k = 0; k < 500; k++) { const w = guests[0].state.match.view; if (JSON.stringify([w.round, w.phase, w.trick.length, w.turn]) !== key) break; await new Promise((r) => setTimeout(r, 10)); }
      } else { const g = guests.find((x) => x.pid === v.turn); const n = guests[0].state.seq; await g.act(bot(g)); while (guests[0].state.seq === n || g.state.seq < guests[0].state.seq) await new Promise((r) => setTimeout(r, 4)); }
    }
    } catch (e) { bad++; await p.screenshot({ path: `${ROOT}shots/${dir}/echec-${f}.png` }); console.error(f, e.message.split('\n')[0], JSON.stringify({ phase: guests[0].state.match.view.phase, dom: await p.evaluate(() => document.querySelector('.commandes')?.innerHTML.slice(0, 300)) })); }
    console.log(f, [...seen].join(' ')); if (seen.size < 5) bad++;
    await ctx.close(); guests.forEach((g) => g.leave()); srv.stop();
  }));
} catch (e) { bad++; console.error(e.message.slice(0, 900)); } finally { await browser.close(); }
process.exitCode = bad ? 1 : 0;
