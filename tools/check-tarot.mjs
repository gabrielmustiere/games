// Le Tarot de bout en bout : partie complète à deux navigateurs (souris sur ordinateur, clavier sur mobile et en
// mouvement réduit), revanche, rechargement, spectateur, abandon, et toutes les règles en vidéo
import assert from 'node:assert/strict';
import { startServer, launch, VIEWPORTS, openRoom } from './lib.mjs';
const srv = await startServer(); const browser = await launch(); const done = []; const errors = [];
const step = async (n, fn) => { await fn(); done.push(n); };
const person = async (f, name, extra = {}) => { const ctx = await browser.newContext({ ...VIEWPORTS[f], ...extra }); await ctx.addInitScript((n) => { if (!localStorage.getItem('pixeltable.name')) localStorage.setItem('pixeltable.name', n); }, name); const page = await ctx.newPage(); page.on('pageerror', (e) => errors.push(`${name} : ${e.message}`)); page.on('console', (m) => { if (m.type() === 'error' && !/ERR_INTERNET|Failed to load/.test(m.text())) errors.push(`${name} : ${m.text()}`); }); return { ctx, page }; };
const layout = (p) => p.evaluate(() => { const hit = (a, b) => a.left < b.right - 2 && b.left < a.right - 2 && a.top < b.bottom - 2 && b.top < a.bottom - 2; const box = (s) => [...document.querySelectorAll(s)].filter((e) => e.offsetWidth).map((e) => [e.className || e.tagName, e.getBoundingClientRect()]); const bad = []; for (const [n, r] of box('.carte, .commandes button, .statut, .etiquette-joueur, .manche')) if (r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1) bad.push(`${n} hors écran`); const top = [...box('.manche'), ...box('.barre .btn')]; for (const [a, ra] of box('.etiquette-joueur')) for (const [b, rb] of top) if (hit(ra, rb)) bad.push(`${a} / ${b}`); const act = box('.commandes button, .carte'); for (const [a, ra] of box('.statut')) for (const [b, rb] of act) if (hit(ra, rb)) bad.push(`${a} / ${b}`); return bad; });
// un coup avec ce que l'écran propose ; true si c'était à ce joueur
async function move(p, keyboard) {
  const el = p.locator('[data-next], [data-bid]:not([disabled]), [data-exc], [data-play-exc], .hand .carte:not([aria-disabled])').first();
  if (!(await el.count())) return false;
  const bad = await layout(p); assert.deepEqual(bad, [], 'mise en page');
  if (keyboard) { await el.focus(); await p.keyboard.press('Enter'); } else await el.click();
  return true;
}
const sig = (p) => p.evaluate(() => [document.querySelector('.manche')?.textContent, document.querySelector('.statut')?.textContent, document.querySelectorAll('.hand .carte').length, document.querySelector('.commandes')?.textContent, !!document.querySelector('.fin')].join('|'));
async function game(players) {
  for (let i = 0; i < 400; i++) {
    if ((await Promise.all(players.map((x) => x.page.locator('.fin').count()))).every(Boolean)) return i;
    let moved = false;
    for (const x of players) { const before = await sig(x.page); if (await move(x.page, x.keyboard)) { moved = true; await x.page.waitForFunction(([b]) => [document.querySelector('.manche')?.textContent, document.querySelector('.statut')?.textContent, document.querySelectorAll('.hand .carte').length, document.querySelector('.commandes')?.textContent, !!document.querySelector('.fin')].join('|') !== b, [before], { timeout: 8000 }); break; } }
    if (!moved) await players[0].page.evaluate(() => new Promise((r) => requestAnimationFrame(r)));
  }
  throw new Error('la partie ne se termine pas');
}
async function play() {
  const { id, guests } = await openRoom(srv.base, 'tarot', [['Hôte']], { lives: 2, start: 3 }); 
  const a = { ...(await person('desktop', 'Ana')), keyboard: false }; const b = { ...(await person('mobile', 'Ben', { reducedMotion: 'reduce' })), keyboard: true };
  for (const x of [a, b]) { await x.page.goto(`${srv.base}/s/${id}`); await x.page.waitForSelector('.salon .joueur'); }
  guests[0].leave(); await a.page.waitForFunction(() => document.querySelectorAll('.salon .joueur').length === 2 || document.querySelectorAll('.salon .joueur.absent').length === 1, null, { timeout: 30000 });
  await step('lancement : les deux navigateurs sont à table', async () => { await a.page.click('[data-k="lancer"]'); for (const x of [a, b]) await x.page.waitForSelector('.dock'); });
  await step('partie complète, souris contre clavier, mobile en mouvement réduit', async () => { await game([a, b]); });
  await step('fin : vainqueur et récapitulatif chez les deux', async () => { for (const x of [a, b]) { assert.match(await x.page.locator('.fin h1').innerText(), /Victoire|gagne/); assert.ok(await x.page.locator('.fin .results tbody tr').count() >= 2); } });
  await step('revanche, puis rechargement en pleine partie : la main revient', async () => { await a.page.getByRole('button', { name: 'Rejouer' }).click(); for (const x of [a, b]) { await x.page.waitForSelector('.fin', { state: 'detached' }); await x.page.waitForFunction(() => document.querySelectorAll('.hand .carte').length === 3); } await b.page.reload(); await b.page.waitForFunction(() => document.querySelectorAll('.hand .carte').length === 3); });
  await step('spectateur : il voit la table, aucune carte ni commande', async () => { const s = await person('desktop', 'Spy'); await s.page.goto(`${srv.base}/s/${id}`); await s.page.waitForSelector('.etiquette-joueur'); assert.equal(await s.page.locator('.etiquette-joueur').count(), 2); assert.equal(await s.page.locator('.hand .carte, .commandes button').count(), 0); await s.ctx.close(); });
  await step('tiroir du salon, abandon confirmé, retour au salon', async () => { await a.page.getByRole('button', { name: 'Salon' }).click(); await a.page.getByRole('button', { name: 'Abandonner la partie' }).click(); await a.page.getByRole('button', { name: 'Abandonner', exact: true }).click(); for (const x of [a, b]) await x.page.waitForSelector('.salon h1'); });
}
async function rules() {
  const r = await person('desktop', 'Lou');
  await step('règles : chaque plan montre un repère ou une cible qui existe', async () => {
    await r.page.goto(`${srv.base}/regles/tarot?pause=1`); await r.page.waitForSelector('.legende:not(:empty)');
    const demo = await (await fetch(`${srv.base}/api/demos/tarot`)).json(); const missing = [];
    for (const c of demo.chapters) for (const s of c.shots) {
      await r.page.waitForFunction((t) => document.querySelector('.legende').textContent === t, s.caption);
      const want = [].concat(s.mark ?? [], s.click ?? [], s.point ?? []);
      for (const w of want) await r.page.waitForFunction((x) => [...document.querySelectorAll(`.lecteur ${x.split(',').join(', .lecteur ')}`)].some((e) => e.getBoundingClientRect().width > 0), w, { timeout: 4000 }).catch(() => missing.push(`${s.caption} → ${w}`));
      if (s.mark) await r.page.waitForSelector('.reperes i', { timeout: 4000 }).catch(() => missing.push(`${s.caption} : aucun cadre`));
      await r.page.keyboard.press('ArrowRight');
    }
    assert.deepEqual(missing, []);
  });
  await step('règles : la lecture enchaîne et clique toute seule', async () => { await r.page.goto(`${srv.base}/regles/tarot?ch=1&shot=4`); await r.page.waitForFunction(() => document.querySelector('.main-guide.on')); await r.page.waitForFunction(() => /^6 plis/.test(document.querySelector('.legende').textContent), null, { timeout: 15000 }); });
  const m = await person('mobile', 'Mia');
  await step('règles sur mobile : rien ne déborde', async () => { await m.page.goto(`${srv.base}/regles/tarot?pause=1&ch=1&shot=3`); await m.page.waitForSelector('.reperes i'); const over = await m.page.evaluate(() => { const b = document.querySelector('.regles').getBoundingClientRect().top; return [...document.querySelectorAll('.partie .carte, .partie .commandes button')].filter((e) => { const r = e.getBoundingClientRect(); return r.bottom > b + 2 || r.right > innerWidth || r.left < 0 || r.top < 0; }).length; }); assert.equal(over, 0); });
}
const r = await Promise.allSettled([play(), rules()]);
console.log(done.map((d) => `✔ ${d}`).join('\n'));
for (const x of r) if (x.status === 'rejected') { process.exitCode = 1; console.error('✖', x.reason.message.slice(0, 1200)); }
if (errors.length) { process.exitCode = 1; console.error('erreurs de page :', errors.slice(0, 5)); }
await browser.close(); srv.stop();
