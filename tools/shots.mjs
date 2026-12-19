// Captures Playwright : node tools/shots.mjs dossier format chemin[=nom] …   (formats : desktop, tablette, mobile, paysage, tous)
import { mkdirSync } from 'node:fs';
import { startServer, launch, VIEWPORTS, ROOT } from './lib.mjs';
const [dir, fmt, ...paths] = process.argv.slice(2);
mkdirSync(`${ROOT}shots/${dir}`, { recursive: true });
const srv = await startServer(); const browser = await launch(); let bad = 0;
try {
  await Promise.all((fmt === 'tous' ? Object.keys(VIEWPORTS) : fmt.split(',')).map(async (f) => {
    const ctx = await browser.newContext(VIEWPORTS[f]);
    for (const arg of paths) {
      const i = arg.lastIndexOf('@'); const [path, name] = i > 0 ? [arg.slice(0, i), arg.slice(i + 1)] : [arg, 'page'];
      const page = await ctx.newPage();
      page.on('pageerror', (e) => { bad++; console.error(f, name, e.message); });
      page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') { if (!/GPU stall/.test(m.text())) { bad++; console.error(f, name, m.text().slice(0, 1500)); } } });
      await page.goto(srv.base + path);
      await page.waitForFunction(() => window.ready === true, null, { timeout: 20000 }).catch(() => { bad++; console.error(f, name, 'page jamais prête'); });
      await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
      await page.screenshot({ path: `${ROOT}shots/${dir}/${name}-${f}.png` });
      console.log(name, f, JSON.stringify(await page.evaluate(() => window.__engineStats?.())));
      await page.close();
    }
    await ctx.close();
  }));
} finally { await browser.close(); srv.stop(); }
process.exitCode = bad ? 1 : 0;
