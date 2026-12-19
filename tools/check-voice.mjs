// Vocal entre deux vrais navigateurs, micros factices, sans serveur STUN : rejoindre, couper, garder la liaison pendant une partie, quitter
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { chromium } from 'playwright';
import { ROOT, VIEWPORTS, openRoom } from './lib.mjs';
const port = 20000 + Math.floor(Math.random() * 20000); const proc = spawn(process.execPath, ['server.js'], { cwd: ROOT, env: { ...process.env, PORT: String(port), ICE_SERVERS: '[]' }, stdio: ['ignore', 'pipe', 'inherit'] }); await new Promise((ok) => proc.stdout.once('data', ok));
const base = `http://localhost:${port}`; const browser = await chromium.launch({ channel: 'chromium', args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] }); const done = []; const step = async (n, fn) => { await fn(); done.push(n); };
const text = (p, re) => p.waitForFunction((s) => [...document.querySelectorAll('.vocal p')].some((e) => new RegExp(s).test(e.textContent)), re.source, { timeout: 20000 }); const errors = [];
try {
  const { id, guests } = await openRoom(base, 'huit', [['Hôte']]); const pages = [];
  for (const [f, name] of [['desktop', 'Ana'], ['mobile', 'Ben']]) { const ctx = await browser.newContext({ ...VIEWPORTS[f], permissions: ['microphone'] }); await ctx.addInitScript((n) => localStorage.setItem('pixeltable.name', n), name); const p = await ctx.newPage(); p.on('pageerror', (e) => errors.push(e.message)); await p.goto(`${base}/s/${id}`); await p.waitForSelector('.vocal'); pages.push(p); }
  await step('rejoindre : les deux navigateurs sont reliés', async () => { for (const p of pages) await p.getByRole('button', { name: 'Rejoindre le vocal' }).click(); for (const p of pages) await text(p, /^1 autre dans le vocal\. /); });
  await step('couper son micro se voit chez l’autre', async () => { await pages[0].getByRole('button', { name: 'Micro ouvert' }).click(); await pages[1].waitForFunction(() => /Micro coupé/.test(document.querySelector('.joueurs').textContent)); });
  await step('la liaison tient quand la partie commence', async () => { await pages[0].click('[data-k="lancer"]'); for (const p of pages) { await p.waitForSelector('.dock'); await p.getByRole('button', { name: 'Salon' }).click(); await text(p, /^1 autre dans le vocal\. /); } });
  await step('quitter', async () => { await pages[1].getByRole('button', { name: 'Quitter', exact: true }).click(); await text(pages[0], /Tu es seul/); }); guests[0].leave(); assert.deepEqual(errors, []);
  console.log(done.map((d) => `✔ ${d}`).join('\n'));
} catch (e) { console.log(done.map((d) => `✔ ${d}`).join('\n')); console.error('✖ après :', done.at(-1), e.message.slice(0, 600), errors); process.exitCode = 1; } finally { await browser.close(); proc.kill(); }
