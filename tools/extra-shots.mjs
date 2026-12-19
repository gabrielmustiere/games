// Captures des écrans hors partie qu'on voit rarement : sans WebGL, serveur muet, salon introuvable, hors ligne, réglages
import { mkdirSync } from 'node:fs';
import { startServer, launch, VIEWPORTS, ROOT, openRoom } from './lib.mjs';
const dir = `${ROOT}docs/refonte/phase-4-polish`; mkdirSync(dir, { recursive: true }); const srv = await startServer(); const browser = await launch();
const open = async (f, init) => { const ctx = await browser.newContext(VIEWPORTS[f]); await ctx.addInitScript(() => { localStorage.setItem('pixeltable.name', 'Alix'); localStorage.setItem('pixeltable.look', '1-4-1-3-1'); }); if (init) await ctx.addInitScript(init); return { ctx, page: await ctx.newPage() }; };
const blind = () => { const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...o) { return /webgl/.test(k) ? null : get.call(this, k, ...o); }; }; const ready = (p) => p.waitForFunction(() => window.ready);
try {
  for (const f of ['desktop', 'mobile']) {
    const shot = (p, n) => p.screenshot({ path: `${dir}/${n}-${f}.png` }); const a = await open(f, blind); await a.page.goto(srv.base); await ready(a.page); await shot(a.page, 'sans-webgl-salle');
    const { id, guests } = await openRoom(srv.base, 'huit', [['Léa'], ['Max']]); await a.page.goto(`${srv.base}/s/${id}`); await a.page.waitForFunction(() => document.querySelectorAll('.salon .joueur').length === 3); await a.page.click('[data-k="lancer"]'); await a.page.waitForSelector('.hand .carte'); await a.page.waitForFunction(() => document.querySelector('.etiquette-joueur')?.getBoundingClientRect().top > 0); await shot(a.page, 'sans-webgl-partie'); guests.forEach((g) => g.leave()); await a.ctx.close();
    const b = await open(f); await b.page.route('**/api/games', (r) => r.abort()); await b.page.goto(srv.base); await b.page.waitForSelector('.perdu'); await shot(b.page, 'serveur-muet'); await b.page.unroute('**/api/games'); await b.page.goto(`${srv.base}/s/ZZZZZZ`); await b.page.waitForSelector('.perdu'); await ready(b.page); await shot(b.page, 'introuvable');
    await b.page.goto(srv.base); await ready(b.page); await b.page.getByRole('button', { name: 'Réglages' }).click(); await shot(b.page, 'reglages'); await b.page.getByRole('button', { name: 'Fermer' }).click(); const { id: r2, guests: g2 } = await openRoom(srv.base, 'huit', [['Léa']]); await b.page.goto(`${srv.base}/s/${r2}`); await b.page.waitForFunction(() => document.querySelectorAll('.salon .joueur').length === 2); await b.ctx.setOffline(true); await b.page.waitForFunction(() => document.querySelector('.connexion').dataset.etat === 'coupee'); await shot(b.page, 'hors-ligne'); g2.forEach((g) => g.leave()); await b.ctx.close();
  }
} finally { await browser.close(); srv.stop(); }
