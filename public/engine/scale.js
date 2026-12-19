/* ÉCHELLE — un seul « gros pixel » sur tout le site. Il vaut 2, 3 ou 4 px CSS selon l'écran, arrondi à un nombre entier
   de pixels physiques ; la scène et l'interface (--px) utilisent la même valeur. */
export function pixelScale({ width = innerWidth, height = innerHeight, dpr = devicePixelRatio || 1 } = {}) {
  const small = Math.min(width, height) < 600;
  const want = small ? 2 : width >= 2200 ? 4 : 3;
  const device = Math.max(1, Math.round(want * dpr)); // pixels physiques par texel
  return { device, css: device / dpr };
}
export function applyScale(root = document.documentElement) {
  const s = pixelScale();
  root.style.setProperty('--px', `${s.css}px`);
  return s;
}
