// Parcours complet dans un vrai navigateur : salle, profil, salon à deux, options, ancienne page, retour, erreurs
import assert from 'node:assert/strict';
import { startServer, launch, VIEWPORTS, openRoom } from './lib.mjs';
const srv = await startServer(); const browser = await launch(); const done = []; const errors = [];
const step = async (n, fn) => { await fn(); done.push(n); };
const person = async (f, name, look = '1-4-1-3-1', extra = {}) => {
  const ctx = await browser.newContext({ ...VIEWPORTS[f], ...extra }); if (f === 'desktop') await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: srv.base });
  if (name) await ctx.addInitScript(([n, l]) => { if (!localStorage.getItem('pixeltable.name')) { localStorage.setItem('pixeltable.name', n); localStorage.setItem('pixeltable.look', l); } }, [name, look]);
  const page = await ctx.newPage(); page.on('pageerror', (e) => errors.push(`${name} ${f} : ${e.message}`)); return { ctx, page };
};
const fits = (page) => page.evaluate(() => ({ over: document.documentElement.scrollWidth > innerWidth, small: [...document.querySelectorAll('button, input, select, a')].filter((b) => b.offsetWidth && getComputedStyle(b).visibility === 'visible' && (b.offsetHeight < 44 || b.offsetWidth < 44)).map((b) => `${b.textContent || b.ariaLabel} ${b.offsetWidth}×${b.offsetHeight}`) }));
try {
  const a = await person('desktop', 'Ana'); const b = await person('mobile', null);
  await a.page.goto(srv.base); await a.page.waitForFunction(() => window.ready);
  await step('salle : 13 tables, aucun débordement, cibles ≥ 44 px', async () => { assert.equal(await a.page.locator('[data-game]').count(), 13); assert.deepEqual(await fits(a.page), { over: false, small: [] }); });
  await step('salle : flèches d’une table à l’autre, info-bulle', async () => {
    await a.page.locator('[data-game="tarot"]').focus(); await a.page.keyboard.press('ArrowRight');
    assert.equal(await a.page.evaluate(() => document.activeElement.dataset.game), 'huit');
    await a.page.keyboard.press('ArrowDown'); await a.page.keyboard.press('ArrowLeft');
    assert.match(await a.page.locator('#info').innerText(), /joueurs/);
  });
  await step('clic sur une table : la caméra plonge, le salon s’ouvre', async () => { await a.page.locator('[data-game="yams"]').click(); await a.page.waitForURL(/\/s\/[A-Z0-9]{6}$/); await a.page.waitForSelector('.salon h1'); assert.equal(await a.page.locator('.salon h1').innerText(), 'Yams'); });
  const url = a.page.url(); const id = url.slice(-6);
  await step('copier le lien', async () => { await a.page.click('.jeton'); await a.page.waitForSelector('.jeton.fait'); assert.equal(await a.page.evaluate(() => navigator.clipboard.readText()), url); });
  await step('mobile, sans pseudo : « Qui es-tu ? », champ vide refusé, avatar choisi', async () => {
    await b.page.goto(url); await b.page.waitForSelector('.profil'); await b.page.click('.profil [type=submit]'); assert.ok(await b.page.locator('.erreur').isVisible());
    await b.page.fill('#pseudo', 'Ben'); await b.page.click('[aria-label="Accessoire : suivant"]'); assert.deepEqual(await fits(b.page), { over: false, small: [] });
    await b.page.click('.profil [type=submit]'); await b.page.waitForSelector('.salon .joueur');
  });
  await step('l’apparence choisie est la même chez les deux joueurs', async () => {
    await a.page.waitForFunction(() => document.querySelectorAll('.salon .joueur').length === 2);
    const src = (p) => p.evaluate(() => [...document.querySelectorAll('.salon .joueur')].map((l) => [l.querySelector('.nom').firstChild.textContent, l.querySelector('img').src]).sort());
    assert.deepEqual(await src(a.page), await src(b.page)); assert.deepEqual(await fits(b.page), { over: false, small: [] });
  });
  await step('changer de jeu au clavier : la table suit chez l’autre', async () => { await a.page.focus('[data-k="changer"]'); await a.page.keyboard.press('Enter'); await a.page.waitForSelector('.choix-jeu[open]'); await a.page.getByRole('button', { name: /^Tarot africain/ }).click(); for (const p of [a.page, b.page]) await p.waitForFunction(() => document.querySelector('.salon h1').textContent === 'Tarot africain'); });
  await step('option : le focus reste sur le bouton, la valeur change partout', async () => { await a.page.focus('[data-k="lives1"]'); await a.page.keyboard.press('Enter'); await b.page.waitForFunction(() => document.querySelector('.reglage b').textContent === '6'); assert.equal(await a.page.evaluate(() => document.activeElement.dataset.k), 'lives1'); });
  await step('hors ligne puis retour : état de connexion annoncé', async () => { await b.ctx.setOffline(true); await b.page.waitForFunction(() => document.querySelector('.connexion').dataset.etat !== 'ok', null, { timeout: 15000 }); await b.ctx.setOffline(false); await b.page.waitForFunction(() => document.querySelector('.connexion').dataset.etat === 'ok', null, { timeout: 20000 }); });
  await step('lancer un autre jeu, abandonner, retrouver le salon', async () => {
    await a.page.click('[data-k="changer"]'); await a.page.getByRole('button', { name: /^Fréquence/ }).click(); await b.page.waitForFunction(() => document.querySelector('.salon h1').textContent === 'Fréquence');
    await a.page.click('[data-k="lancer"]'); for (const p of [a.page, b.page]) { await p.waitForSelector('.dock .statut:not(:empty)'); assert.equal(new URL(p.url()).pathname, `/s/${id}`); }
    await a.page.getByRole('button', { name: 'Salon' }).click(); await a.page.getByRole('button', { name: 'Abandonner la partie' }).click(); await a.page.getByRole('button', { name: 'Abandonner', exact: true }).click(); for (const p of [a.page, b.page]) await p.waitForSelector('.salon h1');
  });
  await step('retour à la salle, puis bouton Précédent', async () => { await a.page.getByRole('button', { name: 'Retour à la salle' }).click(); await a.page.waitForSelector('[data-game]'); assert.equal(new URL(a.page.url()).pathname, '/'); await a.page.waitForFunction(() => !document.querySelector('.part')); await a.page.goBack(); await a.page.waitForSelector('.salon h1'); });
  await step('salon inconnu, code invalide', async () => { await a.page.goto(`${srv.base}/s/ZZZZZZ`); await a.page.waitForSelector('.perdu'); await a.page.getByRole('button', { name: 'Retour à la salle' }).click(); await a.page.fill('.code', 'abc'); await a.page.click('.rejoindre button'); await a.page.waitForSelector('.message'); await a.page.fill('.code', id.toLowerCase()); await a.page.click('.rejoindre button'); await a.page.waitForSelector('.salon h1'); });
  await step('règles et décor seul', async () => { await a.page.goto(`${srv.base}/regles/tarot`); await a.page.waitForSelector('.regles .legende:not(:empty)'); await a.page.goto(`${srv.base}/regles/frequence`); await a.page.waitForSelector('.regles .legende:not(:empty)'); await a.page.goto(`${srv.base}/scene/neon`); await a.page.waitForSelector('.ecran-scene h1'); await a.page.keyboard.press('ArrowRight'); await a.page.waitForFunction(() => document.querySelector('.ecran-scene h1').textContent === 'Palette'); });
  await step('mobile : la salle défile jusqu’à la dernière table, au clavier aussi', async () => { await b.page.goto(srv.base); await b.page.waitForFunction(() => window.ready); await b.page.locator('[data-game="palette"]').focus(); await b.page.keyboard.press('ArrowUp'); await b.page.keyboard.press('ArrowDown'); await b.page.waitForFunction(() => { const r = document.activeElement.getBoundingClientRect(); return document.activeElement.dataset.game && r.top >= 0 && r.bottom <= innerHeight - 60 && document.querySelector('.salle').scrollTop > 300; }); assert.deepEqual(await fits(b.page), { over: false, small: [] }); });
  await step('mouvement réduit : pas de plongeon, salon immédiat, aucune image au repos', async () => {
    const c = await person('desktop', 'Cléo', '0-1-2-3-4', { reducedMotion: 'reduce' }); await c.page.goto(srv.base); await c.page.waitForFunction(() => window.ready); await c.page.locator('[data-game="neon"]').click(); await c.page.waitForSelector('.salon h1');
    await c.page.waitForFunction(() => new Promise((r) => { const e = window.pixeltable.engine; const d = e.draw; let n = 0; e.draw = function () { n++; return d.call(this); }; setTimeout(() => { e.draw = d; r(n === 0); }, 300); }), null, { timeout: 8000 });
  });
  await step('mémoire : dix allers-retours ne laissent pas de géométries derrière eux', async () => {
    const c = await person('desktop', 'Dan'); await c.page.goto(`${srv.base}/scene/tarot`); await c.page.waitForFunction(() => window.ready);
    const g = () => c.page.evaluate(() => window.pixeltable.engine.gl.info.memory.geometries); const lap = async (n) => { for (let i = 0; i < n; i++) { const t = await c.page.locator('h1').innerText(); await c.page.keyboard.press('ArrowRight'); await c.page.waitForFunction((x) => document.querySelector('h1').textContent !== x, t); } await c.page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); };
    await lap(13); const g0 = await g(); await lap(13); assert.ok(await g() <= g0 + 2, `${g0} → ${await g()}`);
  });
  assert.deepEqual(errors, []); void openRoom;
  console.log(done.map((d) => `✔ ${d}`).join('\n'));
} catch (e) { console.log(done.map((d) => `✔ ${d}`).join('\n')); console.error('✖ après :', done.at(-1), '\n', e.message.slice(0, 900), '\n', errors); process.exitCode = 1; } finally { await browser.close(); srv.stop(); }
