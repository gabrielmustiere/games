// Vérifie le bac à sable dans un vrai navigateur : clavier, souris, dialogue, lite, mouvement réduit, texte, débordements
import assert from 'node:assert/strict';
import { startServer, launch, VIEWPORTS } from './lib.mjs';
const srv = await startServer(); const browser = await launch();
const done = [];
const step = async (name, fn) => { await fn(); done.push(name); };
try {
  for (const f of ['desktop', 'mobile']) {
    const ctx = await browser.newContext(VIEWPORTS[f]);
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await page.goto(`${srv.base}/dev/sandbox.html`); await page.waitForFunction(() => window.ready);
    const cards = page.locator('.carte');
    await step(`${f} : distribution`, async () => assert.equal(await cards.count(), 5));
    await step(`${f} : jouer au clavier, un pli complet`, async () => {
      await cards.first().focus(); await page.keyboard.press('ArrowRight');
      const label = await page.evaluate(() => document.activeElement.getAttribute('aria-label'));
      assert.equal(label, await cards.nth(1).getAttribute('aria-label'));
      await page.keyboard.press('Enter');
      await page.waitForFunction(() => document.querySelectorAll('.carte').length === 4);
      assert.ok(await page.evaluate(() => document.activeElement.classList.contains('carte')), 'le focus reste dans la main');
      await page.waitForFunction(() => document.querySelector('.carte') && !document.querySelector('.carte[aria-disabled]') && demo.director.actors.size === 6, null, { timeout: 15000 });
    });
    await step(`${f} : jouer à la souris`, async () => { await cards.first().click(); await page.waitForFunction(() => document.querySelectorAll('.carte').length === 3 && !document.querySelector('.carte[aria-disabled]'), null, { timeout: 15000 }); });
    if (f === 'mobile') await page.click('#ouvrir');
    await step(`${f} : dés, valeurs imposées`, async () => {
      for (const [i, v] of [6, 6, 3, 5, 2].entries()) await page.selectOption(`select[aria-label="Valeur du dé ${i + 1}"]`, String(v));
      await page.getByRole('button', { name: 'Lancer les dés' }).click();
      await page.waitForFunction(() => document.querySelector('#annonce').textContent === 'Dés : 6, 6, 3, 5, 2.');
      const tops = await page.evaluate(async () => { const { topFace } = await import('/engine/props/dice.js'); return demo.dice.map((d) => topFace(d.object.quaternion)); });
      assert.deepEqual(tops, [6, 6, 3, 5, 2]);
    });
    await step(`${f} : dialogue au clavier, focus rendu`, async () => {
      const b = page.getByRole('button', { name: 'Ouvrir un dialogue' }); await b.focus(); await page.keyboard.press('Enter');
      await page.waitForSelector('dialog[open]'); await page.keyboard.press('Escape'); await page.waitForSelector('dialog', { state: 'detached' });
      assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Ouvrir un dialogue');
    });
    await step(`${f} : mode lite`, async () => { await page.getByRole('button', { name: 'Lite', exact: true }).click(); assert.equal((await page.evaluate(() => window.__engineStats())).qualité, 'lite'); await page.getByRole('button', { name: 'Complet', exact: true }).click(); });
    await step(`${f} : aucun débordement horizontal`, async () => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('.tiroir-corps *')].every((e) => !e.offsetWidth || e.getBoundingClientRect().right <= innerWidth + 1))));
    await step(`${f} : cibles tactiles ≥ 44 px`, async () => assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('button, select, input')].filter((b) => b.offsetWidth).filter((b) => b.offsetHeight < 44 || b.offsetWidth < 44).map((b) => `${b.textContent || b.ariaLabel} ${b.offsetWidth}×${b.offsetHeight}`)), []));
    assert.deepEqual(errors, []);
    await ctx.close();
  }
  await step('mouvement réduit du système : plus aucune image au repos, l’état reste à jour', async () => {
    const ctx = await browser.newContext({ ...VIEWPORTS.desktop, reducedMotion: 'reduce' }); const page = await ctx.newPage();
    await page.goto(`${srv.base}/dev/sandbox.html`); await page.waitForFunction(() => window.ready);
    const count = () => page.evaluate(async () => { const e = demo.engine; const d = e.draw; let n = 0; e.draw = function () { n++; return d.call(this); }; await new Promise((r) => setTimeout(r, 700)); e.draw = d; return n; });
    await page.waitForTimeout(300);
    assert.equal(await count(), 0);
    await page.locator('.carte').first().click(); await page.waitForFunction(() => document.querySelectorAll('.carte').length === 4);
    assert.equal(await page.evaluate(() => demo.engine.anim.busy), false);
    await ctx.close();
  });
  await step('mode lite automatique quand les images chutent', async () => {
    const page = await browser.newPage(); await page.goto(`${srv.base}/dev/sandbox.html`); await page.waitForFunction(() => window.ready);
    const tier = await page.evaluate(() => { const q = demo.engine.quality; q.reset(); for (let i = 0; i < 200; i++) q.frame(40); return q.tier; });
    assert.equal(tier, 'lite'); await page.close();
  });
  await step('contexte WebGL perdu puis rendu : la scène revient', async () => {
    const page = await browser.newPage(); const errors = []; page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(`${srv.base}/dev/sandbox.html?etat=table`); await page.waitForFunction(() => window.ready);
    await page.evaluate(async () => { const x = demo.engine.gl.getContext().getExtension('WEBGL_lose_context'); x.loseContext(); await new Promise((r) => setTimeout(r, 300)); x.restoreContext(); });
    await page.waitForFunction(() => !demo.engine.lost && demo.engine.gl.info.render.calls > 100);
    const lit = await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => { demo.engine.draw(); const c = document.createElement('canvas'); c.width = 60; c.height = 40; const g = c.getContext('2d'); g.drawImage(demo.engine.canvas, 0, 0, 60, 40); const d = g.getImageData(0, 0, 60, 40).data; const s = new Set(); for (let i = 0; i < d.length; i += 4) s.add(`${d[i]},${d[i + 1]},${d[i + 2]}`); r(s.size); })));
    assert.ok(lit > 10, `${lit} couleurs`); assert.deepEqual(errors, []); await page.close();
  });
  await step('palette : toute l’image est dans les 29 couleurs', async () => {
    const page = await browser.newPage(); await page.goto(`${srv.base}/dev/sandbox.html?etat=fin`); await page.waitForFunction(() => window.ready);
    const out = await page.evaluate(async () => { const { RGB } = await import('/engine/palette.js'); const ok = new Set(RGB.map((c) => c.join())); demo.engine.draw(); const e = demo.engine; const c = document.createElement('canvas'); c.width = e.w; c.height = e.h; const g = c.getContext('2d'); g.drawImage(e.canvas, 0, 0); const d = g.getImageData(0, 0, e.w, e.h).data; const bad = new Set(); for (let i = 0; i < d.length; i += 4) { const k = `${d[i]},${d[i + 1]},${d[i + 2]}`; if (!ok.has(k)) bad.add(k); } return [...bad].slice(0, 5); });
    assert.deepEqual(out, []); await page.close();
  });
  console.log(done.map((d) => `✔ ${d}`).join('\n'));
} catch (e) { console.log(done.map((d) => `✔ ${d}`).join('\n')); console.error('✖ après :', done.at(-1), '\n', e.message); process.exitCode = 1; } finally { await browser.close(); srv.stop(); }
