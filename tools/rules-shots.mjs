// Captures des règles en vidéo : node tools/rules-shots.mjs jeu chapitre plan [formats] [--docs]
import { mkdirSync } from 'node:fs';
import { startServer, launch, VIEWPORTS, ROOT } from './lib.mjs';
import { idle } from './play.mjs';
const args = process.argv.slice(2); const docs = args.includes('--docs'); const [id, ch = 1, shot = 0, fmt = 'desktop,mobile'] = args.filter((a) => !a.startsWith('--'));
const dir = docs ? `${ROOT}docs/refonte/phase-3-${id}` : `${ROOT}shots/${id}`; mkdirSync(dir, { recursive: true });
const srv = await startServer(); const browser = await launch();
for (const f of fmt.split(',')) { const p = await (await browser.newContext(VIEWPORTS[f])).newPage(); p.on('pageerror', (e) => { process.exitCode = 1; console.error(f, e.message); }); await p.goto(`${srv.base}/regles/${id}?pause=1&ch=${ch}&shot=${shot}`); await p.waitForSelector('.partie .dock'); await idle(p); await p.waitForTimeout(300); await p.screenshot({ path: `${dir}/regles-${f}.png` }); await p.context().close(); }
await browser.close(); srv.stop();
