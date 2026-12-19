// Contrôles et captures communs à tous les jeux. Un jeu décrit seulement ce qui lui est propre (tools/games/<jeu>.mjs) :
//   options   réglages du salon ; seats : joueurs au contrôle (2 par défaut)
//   next      sélecteurs cliqués dans l'ordre, le premier présent gagne ; move(page, press) pour un coup plus long (press(élément, point) : le point visible d'une carte à moitié couverte)
//   sees      move reçoit aussi la vue de chaque joueur (jeux coopératifs : il faut un équipage qui sait jouer)
//   boxes     éléments qui doivent rester dans l'écran ; recap : lignes attendues à la fin
import assert from 'node:assert/strict';
import { VIEWPORTS, startServer, openRoom } from './lib.mjs';
import { audit, ringed } from './audit.mjs';

export const load = (id) => import(`./games/${id}.mjs`).then((m) => m.default);
export const idle = (p) => p.evaluate(async () => { const e = window.pixeltable.engine; await new Promise((r) => requestAnimationFrame(r)); await e.anim.idle(); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); });

/** Débordements et chevauchements : commandes, statut, étiquettes, bandeau */
export const layout = (p, boxes = []) => p.evaluate((more) => {
  const hit = (a, b) => a.left < b.right - 2 && b.left < a.right - 2 && a.top < b.bottom - 2 && b.top < a.bottom - 2;
  const box = (s) => [...document.querySelectorAll(s)].filter((e) => e.offsetWidth && getComputedStyle(e).visibility !== 'hidden').map((e) => [e.dataset.k || e.className || e.tagName, e.getBoundingClientRect()]); const bad = [];
  for (const [n, r] of box(['.commandes button', '.statut', '.etiquette-joueur', '.manche', '.moi', ...more].join(','))) if (r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1) bad.push(`${n} hors écran`);
  const top = [...box('.manche'), ...box('.barre .btn')]; for (const [a, ra] of box('.etiquette-joueur')) for (const [b, rb] of top) if (hit(ra, rb)) bad.push(`${a} / ${b}`);
  for (const [a, ra] of box('.manche')) for (const [b, rb] of box('.barre .btn')) if (hit(ra, rb)) bad.push(`${a} / ${b}`);
  const act = box(['.commandes button', ...more].join(',')); for (const [a, ra] of box('.statut')) for (const [b, rb] of act) if (hit(ra, rb)) bad.push(`${a} / ${b}`);
  if (document.documentElement.scrollWidth > innerWidth) bad.push('défilement horizontal'); return bad;
}, boxes);

export async function checkGame(id, { browser, only = null }) {
  const g = await load(id); const done = []; const errors = []; const faults = new Set(); const srv = await startServer(); const srv2 = await startServer(); // les règles ont leur serveur : la limite de débit vaut par adresse
  const step = async (n, fn) => { const t = performance.now(); await fn().catch((e) => { e.message = `${n} : ${e.message}`; throw e; }); done.push(`${n} (${((performance.now() - t) / 1000).toFixed(1)} s)`); };
  const person = async (f, name, extra = {}) => {
    const ctx = await browser.newContext({ ...VIEWPORTS[f], ...extra }); await ctx.addInitScript((n) => { if (!localStorage.getItem('pixeltable.name')) localStorage.setItem('pixeltable.name', n); }, name);
    const page = await ctx.newPage(); page.on('pageerror', (e) => errors.push(`${name} : ${e.message}`)); page.on('console', (m) => { if (m.type() === 'error' && !/ERR_INTERNET|Failed to load/.test(m.text())) errors.push(`${name} : ${m.text()}`); }); return { ctx, page, name };
  };
  async function move({ page, keyboard }, players) {
    const press = async (el, position) => { if (keyboard) { await el.focus(); const f = await ringed(el); if (f) faults.add(f); await page.keyboard.press('Enter'); } else await el.click({ position }); };
    if (g.move) return g.move(page, press, g.sees ? await Promise.all(players.map((x) => x.page.evaluate(() => { const { me, match } = window.pixeltable.state; return { me, view: match.view }; }))) : null);
    const el = page.locator(g.next.join(', ')).first(); if (!(await el.count())) return false;
    await press(el); return true;
  }
  /** Messages vus pendant la partie : le salon ne doit jamais annoncer qu'elle s'arrête */
  const spy = (p) => p.evaluate(() => { window.vus = []; new MutationObserver((l) => { for (const m of l) for (const n of m.addedNodes) if (n.classList?.contains('message')) window.vus.push(n.textContent); }).observe(document.body, { childList: true, subtree: true }); });
  async function game(players) {
    const limit = g.turns || 600; let checks = 0;
    for (let i = 0; i < limit; i++) {
      if ((await Promise.all(players.map((x) => x.page.locator('.fin').count()))).every(Boolean)) return;
      const seqs = await Promise.all(players.map((x) => x.page.evaluate(() => window.pixeltable.seq))); const seq = Math.max(...seqs); let moved = false;
      for (const x of players) if (await move(x, players)) { moved = true; if (checks++ % 5 === 0) { assert.deepEqual(await layout(x.page, g.boxes), [], `mise en page (${x.name})`); for (const f of await audit(x.page)) faults.add(f); } break; }
      // un coup joué : tout le monde reçoit l'état suivant ; sinon on attend qu'une commande apparaisse
      if (moved) await Promise.all(players.map((x) => x.page.waitForFunction((s) => window.pixeltable.seq > s, seq, { timeout: 8000 }).catch(async () => { const why = await x.page.evaluate(() => `${document.querySelector('.statut')?.textContent} | actif : ${document.activeElement?.outerHTML.slice(0, 160)} | messages : ${(window.vus || []).slice(-3).join(' / ')}`); throw new Error(`coup sans effet chez ${x.name} : ${why}`); })));
      else await Promise.race(players.map((x) => x.page.waitForFunction(([sel]) => document.querySelector(sel) || document.querySelector('.fin'), [[...(g.next || []), ...(g.wait || [])].join(', ')], { timeout: 8000 })));
    }
    throw new Error('la partie ne se termine pas');
  }
  async function play() {
    const { id: room, guests } = await openRoom(srv.base, id, [['Hôte']], g.options);
    const a = { ...(await person('desktop', 'Ana')), keyboard: false }; const b = { ...(await person('mobile', 'Ben', { reducedMotion: 'reduce' })), keyboard: true }; const all = [a, b];
    for (const [k, n] of ['Cleo', 'Dan', 'Eve'].slice(0, (g.seats || 2) - 2).entries()) all.push({ ...(await person(['tablette', 'paysage', 'desktop'][k], n, { reducedMotion: 'reduce' })), keyboard: k % 2 === 1 });
    for (const x of all) { await x.page.goto(`${srv.base}/s/${room}`); await x.page.waitForSelector('.salon .joueur'); }
    guests[0].leave(); await a.page.waitForFunction((n) => document.querySelectorAll('.salon .joueur:not(.absent)').length === n, all.length, { timeout: 40000 });
    await step('lancement : tous les navigateurs sont à table', async () => { await a.page.click('[data-k="lancer"]'); for (const x of all) await x.page.waitForSelector('.dock'); });
    await step('partie complète, souris et clavier, mouvement réduit', async () => { for (const x of all) await spy(x.page); await game(all); for (const x of all) assert.deepEqual((await x.page.evaluate(() => window.vus)).filter((t) => /arrête la partie/.test(t)), [], 'fausse annonce d’arrêt'); });
    await step('fin : vainqueur annoncé chez tous', async () => { for (const x of all) { assert.ok((await x.page.locator('.fin h1').innerText()).length > 4); if (g.recap) assert.ok(await x.page.locator(`.fin ${g.recap}`).count() >= 1, 'récapitulatif'); } });
    await step('accessibilité : noms, contrastes, cibles, focus, pendant toute la partie', async () => { for (const x of all) for (const f of await audit(x.page)) faults.add(f); assert.deepEqual([...faults], []); });
    await step('revanche, puis rechargement en pleine partie', async () => { await a.page.getByRole('button', { name: 'Rejouer' }).click(); for (const x of all) await x.page.waitForSelector('.fin', { state: 'detached' }); await b.page.reload(); await b.page.waitForSelector('.dock .statut:not(:empty)'); });
    await step('spectateur : la table sans commande', async () => { const s = await person('desktop', 'Spy'); await s.page.goto(`${srv.base}/s/${room}`); await s.page.waitForSelector('.etiquette-joueur'); assert.equal(await s.page.locator('.etiquette-joueur').count(), all.length); const n = (g.next || g.wait).join(', '); assert.equal(await s.page.locator(n).count(), 0); await s.ctx.close(); });
    await step('abandon confirmé, retour au salon', async () => { await a.page.getByRole('button', { name: 'Salon' }).click(); await a.page.getByRole('button', { name: 'Abandonner la partie' }).click(); await a.page.getByRole('button', { name: 'Abandonner', exact: true }).click(); for (const x of all) await x.page.waitForSelector('.salon h1'); });
  }
  async function rules() {
    const r = await person('desktop', 'Lou', { reducedMotion: 'reduce' }); const demo = await (await fetch(`${srv2.base}/api/demos/${id}`)).json();
    await step('règles : chaque repère et chaque cible existe', async () => {
      await r.page.goto(`${srv2.base}/regles/${id}?pause=1`); await r.page.waitForSelector('.legende:not(:empty)'); const missing = [];
      for (const c of demo.chapters) for (const s of c.shots) {
        await r.page.waitForFunction((t) => document.querySelector('.legende').textContent.replaceAll('\u00a0', ' ') === t, s.caption);
        for (const w of [].concat(s.mark ?? [], s.click ?? [], s.point ?? [], s.type?.[0] ?? [])) await r.page.waitForFunction((x) => [...document.querySelectorAll(x.split(',').map((y) => `.lecteur ${y}`).join(','))].some((e) => e.getBoundingClientRect().width > 0), w, { timeout: 2500 }).catch(() => missing.push(`${s.caption} → ${w}`));
        if (s.mark) await r.page.waitForSelector('.reperes i', { timeout: 2500 }).catch(() => missing.push(`${s.caption} : aucun cadre`));
        await r.page.keyboard.press('ArrowRight');
      }
      assert.deepEqual(missing, []);
    });
    await step('règles : la lecture enchaîne toute seule', async () => { const p = await person('desktop', 'Max'); const c = demo.chapters.findIndex((x) => x.shots.length > 2); await p.page.goto(`${srv2.base}/regles/${id}?ch=${c}&shot=0`); await p.page.waitForFunction((t) => document.querySelector('.legende')?.textContent.replaceAll('\u00a0', ' ') === t, demo.chapters[c].shots[2].caption, { timeout: 30000 }); await p.ctx.close(); });
    await step('règles sur mobile : rien ne déborde', async () => {
      const m = await person('mobile', 'Mia', { reducedMotion: 'reduce' }); const bad = [];
      for (const [c] of demo.chapters.entries()) { await m.page.goto(`${srv2.base}/regles/${id}?pause=1&ch=${c}`); await m.page.waitForFunction((t) => document.querySelector('.legende')?.textContent.replaceAll('\u00a0', ' ') === t, demo.chapters[c].shots[0].caption); await m.page.waitForSelector('.partie .dock'); await idle(m.page); bad.push(...await m.page.evaluate(([sel, c2]) => { const b = document.querySelector('.regles').getBoundingClientRect().top; return [...document.querySelectorAll(sel)].filter((e) => { const q = e.getBoundingClientRect(); return q.width && (q.bottom > b + 2 || q.right > innerWidth + 1 || q.left < -1 || q.top < -1); }).map((e) => `chapitre ${c2} : ${e.className}`); }, [['.partie .commandes button', '.partie .statut', ...(g.boxes || []).map((x) => `.partie ${x}`)].join(','), c])); }
      assert.deepEqual([...new Set(bad)], []);
    });
  }
  const r = await Promise.allSettled([...(only !== 'regles' ? [play()] : []), ...(only !== 'partie' ? [rules()] : [])]);
  srv.stop(); srv2.stop();
  const failed = [...r.filter((x) => x.status === 'rejected').map((x) => x.reason.message.slice(0, 1200)), ...(errors.length ? [`erreurs de page : ${errors.slice(0, 5).join(' | ')}`] : [])];
  return { done, failed };
}
