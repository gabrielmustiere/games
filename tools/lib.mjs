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
