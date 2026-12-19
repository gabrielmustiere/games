// Captures des écrans hors jeu, dans un vrai salon : node tools/app-shots.mjs dossier formats
import { mkdirSync } from 'node:fs';
import { startServer, launch, VIEWPORTS, ROOT, openRoom } from './lib.mjs';
const [dir = 'coque', fmt = 'desktop,mobile', only = ''] = process.argv.slice(2);
mkdirSync(`${ROOT}shots/${dir}`, { recursive: true });
const srv = await startServer(); const browser = await launch(); let bad = 0;
const idle = (page) => page.evaluate(async () => { const e = window.pixeltable.engine; await e.anim.idle(); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); });
try {
  const { id } = await openRoom(srv.base, 'tarot', [['Léa', '0-2-3-1-0'], ['Maximilien', '2-1-4-4-2'], ['Zoé', '0-7-7-2-3']]);
  const big = await openRoom(srv.base, 'mutinerie', [['Léa'], ['Max'], ['Zoé'], ['Noa'], ['Inès'], ['Tom'], ['Jade']]);
  await Promise.all((fmt === 'tous' ? Object.keys(VIEWPORTS) : fmt.split(',')).map(async (f) => {
    const ctx = await browser.newContext(VIEWPORTS[f]);
    const open = async (path, name = 'Gabriel') => { const page = await (name ? ctx : await browser.newContext(VIEWPORTS[f])).newPage(); page.on('pageerror', (e) => { bad++; console.error(f, path, e.message); }); page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|404/.test(m.text())) { bad++; console.error(f, path, m.text().slice(0, 900)); } }); if (name) await page.addInitScript((n) => { localStorage.setItem('pixeltable.name', n); localStorage.setItem('pixeltable.look', '1-4-1-3-1'); }, name); await page.goto(srv.base + path); await page.waitForFunction(() => window.ready); return page; };
    const snap = async (page, n) => { await idle(page); await page.screenshot({ path: `${ROOT}shots/${dir}/${n}-${f}.png` }); };
    const jobs = [
      async () => { const p = await open('/'); await snap(p, 'accueil'); await p.locator('[data-game="oracles"]').focus(); await p.keyboard.press('ArrowRight'); await p.evaluate(() => new Promise((r) => { const t = window.pixeltable.hall.tables[window.pixeltable.hall.focused]; (function w() { t.k > 0.98 ? r() : requestAnimationFrame(w); })(); })); await snap(p, 'survol'); },
      async () => { const p = await open(`/s/${id}`, null); await p.waitForSelector('.profil'); await p.fill('#pseudo', 'Gabriel'); await snap(p, 'profil'); },
      async () => { const p = await open(`/s/${id}`); await p.waitForSelector('.salon .joueur'); await snap(p, 'salon'); await p.click('[data-k="changer"]'); await snap(p, 'choix'); },
      async () => { const p = await open(`/s/${big.id}`); await p.waitForSelector('.salon .joueur'); await snap(p, 'salon10'); },
      async () => { const p = await open('/s/ZZZZZZ'); await p.waitForSelector('.perdu'); await snap(p, 'perdu'); },
    ];
    for (const j of jobs) if (!only || only.split(',').some((o) => j.toString().includes(`'${o}'`))) await j().catch((e) => { bad++; console.error(f, e.message.slice(0, 400)); });
    await ctx.close();
  }));
} finally { await browser.close(); srv.stop(); }
process.exitCode = bad ? 1 : 0;
