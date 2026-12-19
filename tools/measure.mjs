// Poids chargé et images par seconde : node tools/measure.mjs [--json] chemin…   (« @tarot » = une partie à 2)
import { gzipSync } from 'node:zlib';
import { startServer, launch, VIEWPORTS } from './lib.mjs';

const paths = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const srv = await startServer();
const browser = await launch();
const post = (p, body) => fetch(srv.base + p, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).then((r) => r.json());
const rows = [];
try {
  for (const path of paths) {
    for (const [name, cpu] of [['desktop', 1], ['mobile', 4]]) {
      const ctx = await browser.newContext(VIEWPORTS[name]);
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      const bodies = [];
      page.on('response', (r) => { if (/javascript|css|font|html/.test(r.headers()['content-type'] || '') || /woff2$/.test(r.url())) bodies.push(r.body().then((b) => [r.url(), b]).catch(() => null)); });
      let url = path;
      let guest = null;
      if (path.startsWith('@')) {
        const { id } = await post('/api/rooms', { game: path.slice(1) }); const min = (await fetch(`${srv.base}/api/games`).then((r) => r.json())).find((g) => g.id === path.slice(1)).min;
        guest = new AbortController();
        const key = 'b'.repeat(32); const seats = Math.max(2, min); // autant de joueurs que le jeu en demande
        for (let i = 0; i < seats - 1; i++) fetch(`${srv.base}/api/rooms/${id}/stream?name=BOB${i}`, { headers: { cookie: `pt_key=${i ? String(i).repeat(32) : key}` }, signal: guest.signal }).then(async (r) => { for await (const _ of r.body); }).catch(() => {});
        await page.addInitScript(() => localStorage.setItem('pixeltable.name', 'ALICE'));
        url = `/s/${id}`;
        await page.goto(srv.base + url);
        await page.waitForFunction((n) => document.querySelectorAll('#players li, .salon .joueur').length === n, seats);
        await post(`/api/rooms/${id}/start`, { key });
        await page.waitForSelector('#game *, .dock');
      } else await page.goto(srv.base + url, { waitUntil: 'load' });
      const cdp = await ctx.newCDPSession(page);
      if (cpu > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
      // chauffe : le moteur dit quand il est prêt ; l'ancienne interface prépare ses décors en tâche de fond, sans signal
      if (await page.evaluate(() => !!document.querySelector('#ui, #tiroir'))) await page.waitForFunction(() => window.ready); else await page.waitForTimeout(2500);
      const f = await page.evaluate(() => new Promise((done) => {
        const d = []; let last = performance.now(); const t0 = last;
        requestAnimationFrame(function tick(t) { d.push(t - last); last = t; if (t - t0 < 5000) requestAnimationFrame(tick); else { d.shift(); d.sort((a, b) => a - b); done({ fps: 1000 / (d.reduce((a, b) => a + b, 0) / d.length), p95: d[Math.floor(d.length * 0.95)] }); } });
      }));
      const engine = await page.evaluate(() => window.__engineStats?.() ?? null);
      // coût complet d'une image, GPU compris (readPixels force l'attente) : la marge derrière les 60 i/s plafonnés
      const frameMs = await page.evaluate(() => { const e = window.demo?.engine || window.pixeltable?.engine; if (!e) return null; const g = e.gl.getContext(); const px = new Uint8Array(4); const t = []; for (let i = 0; i < 80; i++) { const a = performance.now(); e.draw(); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); t.push(performance.now() - a); } t.sort((x, y) => x - y); return +t[40].toFixed(2); });
      const gpu = await page.evaluate(() => { const g = document.createElement('canvas').getContext('webgl2'); const e = g?.getExtension('WEBGL_debug_renderer_info'); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'aucun'; });
      const got = (await Promise.all(bodies)).filter(Boolean);
      const sum = (re, f) => got.filter(([u]) => re.test(new URL(u).pathname)).reduce((t, [, b]) => t + f(b), 0);
      const raw = (b) => b.length; const gz = (b) => gzipSync(b).length;
      rows.push({ page: path, écran: name, cpu: `÷${cpu}`, fps: +f.fps.toFixed(1), p95ms: +f.p95.toFixed(1), jsKo: +(sum(/\.js$/, raw) / 1024).toFixed(0), jsGzKo: +(sum(/\.js$/, gz) / 1024).toFixed(0), cssKo: +(sum(/\.css2?$/, raw) / 1024).toFixed(0), cssGzKo: +(sum(/\.css2?$/, gz) / 1024).toFixed(0), policesKo: +(sum(/woff2$/, raw) / 1024).toFixed(0), imageMs: frameMs, moteur: engine && `${engine.qualité} ${engine.appels} appels ${engine.texels}`, erreurs: errors.length });
      if (errors.length) console.error(path, name, errors);
      if (rows.length === 1) console.log('GPU :', gpu);
      guest?.abort();
      await ctx.close();
    }
  }
} finally { await browser.close(); srv.stop(); }
if (process.argv.includes('--json')) console.log(JSON.stringify(rows, null, 1)); else console.table(rows);
