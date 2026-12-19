// Outils communs aux scripts Playwright : serveur local jetable, navigateur avec GPU, formats d'écran
import { spawn } from 'node:child_process';
import { chromium } from 'playwright';

export const ROOT = new URL('..', import.meta.url).pathname;
export const VIEWPORTS = {
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 },
  tablette: { viewport: { width: 820, height: 1180 }, deviceScaleFactor: 2, hasTouch: true },
  mobile: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
  paysage: { viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
};

export async function startServer() {
  const port = 20000 + Math.floor(Math.random() * 20000);
  const proc = spawn(process.execPath, ['server.js'], { cwd: ROOT, env: { ...process.env, PORT: String(port) }, stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise((ok, ko) => { proc.stdout.once('data', ok); proc.once('exit', () => ko(new Error('le serveur ne démarre pas'))); });
  return { base: `http://localhost:${port}`, stop: () => proc.kill() };
}

// Chromium complet en mode headless : contrairement au « headless shell », il accède au vrai GPU
export const launch = () => chromium.launch({ channel: 'chromium', args: ['--enable-gpu', '--ignore-gpu-blocklist', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])] });

const post = (base, p, body) => fetch(base + p, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).then(async (r) => { const d = await r.json(); if (!r.ok) throw new Error(`${p} : ${d.error}`); return d; });
/** Salon réel avec des joueurs sans navigateur. guest.state : leur vue ; guest.act(action) : jouer */
export async function openRoom(base, game, names = [], options = null) {
  const { id } = await post(base, '/api/rooms', { game });
  const guests = [];
  for (const [i, [name, look = '']] of names.entries()) {
    const key = `${i}${name}`.padEnd(32, 'x'); const ctrl = new AbortController();
    const g = { key, name, id, state: null, act: (action) => post(base, `/api/rooms/${id}/act`, { key, match: g.state.match.n, action }), post: (p, body = {}) => post(base, `/api/rooms/${id}/${p}`, { key, ...body }), leave: () => ctrl.abort() };
    const res = await fetch(`${base}/api/rooms/${id}/stream?${new URLSearchParams({ name, look })}`, { headers: { cookie: `pt_key=${key}` }, signal: ctrl.signal });
    (async () => { const dec = new TextDecoder(); let buf = ''; try { for await (const c of res.body) { buf += dec.decode(c, { stream: true }); let k; while ((k = buf.indexOf('\n\n')) >= 0) { const b = buf.slice(0, k); buf = buf.slice(k + 2); if (/^event: state$/m.test(b)) { g.state = JSON.parse(/^data: (.*)$/m.exec(b)[1]); g.pid = g.state.me; g.onState?.(g.state); } } } } catch { /* fermé */ } })();
    while (!g.state) await new Promise((r) => setTimeout(r, 5));
    guests.push(g);
  }
  if (options) await guests[0].post('lobby', { options });
  return { id, guests };
}
