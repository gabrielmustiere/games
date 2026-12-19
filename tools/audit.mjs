// Audit d'accessibilité d'un écran, lancé pendant de vraies parties (play.mjs) et sur les écrans communs (check-app.mjs).
// Renvoie la liste des défauts : nom manquant, image sans alt, identifiant en double, cible trop petite, contraste sous AA.
export const audit = (page) => page.evaluate(() => {
  const bad = new Set(); const root = getComputedStyle(document.documentElement); const hex = (n) => { const h = root.getPropertyValue(`--c-${n}`).trim(); return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); };
  const label = (e) => `${e.tagName.toLowerCase()}.${String(e.className?.baseVal ?? e.className).trim().split(/\s+/).slice(0, 2).join('.')}`; const seen = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility === 'visible'; };
  const nameOf = (e) => e.getAttribute('aria-label') || (e.getAttribute('aria-labelledby') && document.getElementById(e.getAttribute('aria-labelledby'))?.textContent) || e.textContent.trim() || e.title || [...e.querySelectorAll('img')].map((i) => i.alt).join('') || e.labels?.[0]?.textContent || '';
  for (const e of document.querySelectorAll('button, input, select, a, [role="slider"], [role="img"]')) { if (!seen(e)) continue; if (!nameOf(e).trim()) bad.add(`sans nom : ${label(e)}`); const r = e.getBoundingClientRect(); if (e.matches('button, input, select, a') && (r.width < 24 || r.height < 24)) bad.add(`cible ${Math.round(r.width)}×${Math.round(r.height)} : ${label(e)}`); }
  for (const i of document.images) if (!i.hasAttribute('alt')) bad.add(`image sans alt : ${label(i)} dans ${label(i.parentElement)}`);
  const ids = new Map(); for (const e of document.querySelectorAll('[id]')) ids.set(e.id, (ids.get(e.id) || 0) + 1); for (const [id, n] of ids) if (n > 1) bad.add(`identifiant en double : ${id}`);
  // fond d'un texte : la première couleur pleine en remontant, ou le cœur du cadre dessiné par skin.js
  const rgba = (c) => { const m = c.match(/[\d.]+/g).map(Number); return [m.slice(0, 3), m[3] ?? 1]; }; const mix = (a, b, k) => a.map((v, i) => v * k + b[i] * (1 - k));
  const frame = (e) => { const c = e.classList; const on = e.getAttribute('aria-pressed') === 'true'; if (c.contains('btn')) return e.disabled ? 'nuit2' : c.contains('laiton') ? 'laiton' : c.contains('rouge') ? 'vin2' : c.contains('nuit') ? (on ? 'nuit3' : 'nuit2') : on ? 'bois2' : 'bois1'; for (const [k, v] of [['papier', 'creme'], ['plaque', 'laiton'], ['champ', 'nuit0'], ['panneau', 'nuit1'], ['ardoise', 'nuit1']]) if (c.contains(k) && getComputedStyle(e).borderImageSource !== 'none') return v; return null; };
  const ground = (e) => { let veil = null; for (let n = e; n && n !== document.documentElement; n = n.parentElement) { const s = getComputedStyle(n); const [c, a] = rgba(s.backgroundColor); if (a > 0.98) return veil ? mix(veil[0], c, veil[1]) : c; if (a > 0.02) veil ??= [c, a]; const f = frame(n); if (f) return veil ? mix(veil[0], hex(f), veil[1]) : hex(f); if (s.backgroundImage !== 'none') { const g = /rgba?\([^)]+\)/.exec(s.backgroundImage); return g ? rgba(g[0])[0] : null; } } return null; };
  const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; }; const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const t = walk.currentNode; const e = t.parentElement; if (!t.data.trim() || !seen(e) || e.closest('script, style, noscript, :disabled, [aria-disabled="true"], [aria-hidden="true"], .reperes')) continue;
    // un texte en plein fondu n'a pas encore sa couleur : il sera vu à un autre passage
    let k = 1; let hidden = false; for (let n = e; n && n !== document.body; n = n.parentElement) { const s = getComputedStyle(n); k *= Number(s.opacity); if (/inset\(50%/.test(s.clipPath) || n.getAnimations().some((a) => a.playState === 'running')) hidden = true; } if (hidden || k < 0.05) continue;
    const bg = ground(e); if (!bg) { bad.add(`texte sans fond : ${label(e)} « ${t.data.trim().slice(0, 24)} »`); continue; } const s = getComputedStyle(e); const size = parseFloat(s.fontSize); const r = ratio(mix(rgba(s.color)[0], bg, k), bg); const need = size >= 24 || (size >= 18.66 && Number(s.fontWeight) >= 700) ? 3 : 4.5;
    if (r < need - 0.02) bad.add(`contraste ${r.toFixed(1)} < ${need} : ${label(e)} « ${t.data.trim().slice(0, 24)} »`); if (size < 11) bad.add(`texte de ${size.toFixed(1)} px : ${label(e)}`);
  }
  return [...bad];
});
/** Le focus clavier doit se voir : liseré d'au moins 2 px */
export const ringed = (el) => el.evaluate((e) => { const s = getComputedStyle(e); return !e.matches(':focus-visible') || (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2) ? null : `focus invisible : ${e.className}`; });
