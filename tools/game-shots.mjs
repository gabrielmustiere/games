// Captures d'une vraie partie : node tools/game-shots.mjs jeu [formats|tous] [--docs] [--joueurs=8]
// Le jeu décrit dans tools/games/<jeu>.mjs : shots = { players, options, bot(view, pid, rng), want: { nom: (view, pid) => bool }, before: { nom(page) }, covers: [plans où un panneau recouvre le jeu] }
// --docs : range les captures dans docs/refonte/phase-3-<jeu>/, versionnées
import { mkdirSync } from 'node:fs';
import { startServer, launch, VIEWPORTS, ROOT, openRoom } from './lib.mjs';
import { load, idle, layout } from './play.mjs';
const args = process.argv.slice(2); const docs = args.includes('--docs'); const many = Number(args.find((a) => a.startsWith('--joueurs='))?.slice(10)) || 0; const [id, fmt = 'tous'] = args.filter((a) => !a.startsWith('--'));
const dir = docs ? `${ROOT}docs/refonte/phase-3-${id}` : `${ROOT}shots/${id}`; mkdirSync(dir, { recursive: true });
// le serveur limite le débit par adresse : on attend qu'il accepte à nouveau
const patient = async (fn) => { for (let i = 0; ; i++) try { return await fn(); } catch (e) { if (i > 40 || !/Trop de requêtes/.test(e.message)) throw e; await new Promise((r) => setTimeout(r, 250)); } };
const g = await load(id); const o = g.shots; const browser = await launch(); let bad = 0;
const CAST = [['Léa', '0-2-3-1-0'], ['Maximilien', '2-1-4-4-2'], ['Zoé', '0-7-7-2-3'], ['Noa', '1-5-2-7-0'], ['Inès', '2-5-0-5-4'], ['Tom', '0-1-5-6-1'], ['Jade', '1-2-6-0-5'], ['Hugo', '0-3-2-3-2'], ['Lina', '2-6-4-1-3']];
await Promise.all((fmt === 'tous' ? Object.keys(VIEWPORTS) : fmt.split(',')).map(async (f) => {
  const srv = await startServer(); const { id: room, guests } = await openRoom(srv.base, id, CAST.slice(0, (many || o.players || 4) - 1), o.options || null);
  const ctx = await browser.newContext(VIEWPORTS[f]); await ctx.addInitScript(() => { localStorage.setItem('pixeltable.name', 'Gabriel'); localStorage.setItem('pixeltable.look', '1-4-1-3-1'); });
  const p = await ctx.newPage(); const complain = (t) => { bad++; console.error(f, t.slice(0, 600)); };
  p.on('pageerror', (e) => complain(e.message)); p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|429/.test(m.text())) complain(m.text()); });
  const seen = []; const want = Object.entries(o.want); let a = 7; const rng = (n) => { a = (Math.imul(a, 1103515245) + 12345) & 0x7fffffff; return (a >> 8) % n; };
  try {
    await p.goto(`${srv.base}/s/${room}`); await p.waitForSelector('[data-k="lancer"]'); await p.click('[data-k="lancer"]'); await p.waitForSelector('.dock');
    for (let i = 0; i < (o.turns || 900) && seen.length < want.length; i++) {
      const s = await p.evaluate(() => { const { seq, me, match } = window.pixeltable.state; return { seq, me, view: match.view, over: match.over, n: match.n }; });
      for (const [name, when] of want) if (!seen.includes(name) && when(s.view, s.me, s.over)) {
        if (s.over) await p.waitForSelector('.fin'); await idle(p); await o.before?.[name]?.(p); await idle(p);
        const m = await layout(p, g.boxes); if (m.length && !s.over && !o.covers?.includes(name)) complain(`${name} : ${[...new Set(m)].join(', ')}`);
        await p.screenshot({ path: `${dir}/${name}-${f}${many ? `-${many}` : ''}.png` }); await o.after?.[name]?.(p); seen.push(name); break;
      }
      if (s.over) break;
      let acted = false; for (const gst of guests) while (gst.state.seq < s.seq) await new Promise((r) => setTimeout(r, 2));
      const all = [{ me: s.me, view: s.view }, ...guests.map((x) => ({ me: x.pid, view: x.state.match.view }))];
      for (const gst of guests) { const act = o.bot(gst.state.match.view, gst.pid, rng, all); if (act) { await patient(() => gst.act(act)); acted = true; break; } }
      if (!acted) { const act = o.bot(s.view, s.me, rng, all); if (!act) throw new Error(`personne ne peut jouer : ${JSON.stringify(s.view).slice(0, 300)}`); await patient(async () => { const r = await p.evaluate(async ([url, n, action]) => { const key = localStorage.getItem('pixeltable.key') || window.pixeltable.key; const q = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ key, match: n, action }) }); return q.ok ? null : q.text(); }, [`/api/rooms/${room}/act`, s.n, act]); if (r) throw new Error(`${r} ${JSON.stringify(act)}`); }); }
      await p.waitForFunction((x) => window.pixeltable.seq > x, s.seq);
    }
  } catch (e) { complain(e.message); await p.screenshot({ path: `${ROOT}shots/echec-${id}-${f}.png` }); }
  const miss = want.map(([n]) => n).filter((n) => !seen.includes(n)); console.log(f, seen.join(' '), miss.length ? `· manque ${miss.join(' ')}` : '');
  await ctx.close(); guests.forEach((x) => x.leave()); srv.stop();
}));
await browser.close(); process.exitCode = bad ? 1 : 0;
