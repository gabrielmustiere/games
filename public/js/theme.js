/* PIXEL TABLE — thèmes : chaque jeu a ses cadres, ses textures et ses images, dessinés par le code
   (pix.js) puis exposés au CSS sous forme de variables.

   Dans l'interface d'un jeu (public/js/<jeu>.js) :
     defineTheme('abysses', (T) => ({
       frame: T.frame([...anneaux], { round: 2 }),   // cadre 9 tranches  -> --frame, --frame-s, --frame-w
       tex: T.P.tex.planks(32, 32, {...}),            // canvas « tuile »   -> --tex: url(...)
       felt: unCanvas,                                // idem               -> --felt
       vars: { '--truc': '12px' },                    // variables brutes
       css: '.abc[data-card="R1"]{…}',                // règles CSS libres (cartes illustrées…)
     }));
   Les variables sont posées sur [data-theme="<jeu>"] : un thème s'applique à la page (applyTheme)
   ou à n'importe quel bloc (attribut data-theme), par exemple le lecteur de règles.
   Le thème « home » sert de valeur par défaut à tous les autres. */
import * as P from './pix.js';

const defs = new Map();
const built = new Set();
let current = 'home';

export function defineTheme(id, build) {
  defs.set(id, build);
}
export const currentTheme = () => current;

// image agrandie sans lissage, en url() CSS (1 pixel dessiné = `scale` pixels CSS)
function img(canvas, scale = 3) {
  return `url("${(scale === 1 ? canvas : P.scaled(canvas, scale)).toDataURL()}")`;
}

const T = {
  P,
  U: 3,
  img,
  // cadre : voir pix.frame9. Renvoie un objet reconnu par le thème (clé k -> --k, --k-s, --k-w)
  frame(rings, opts = {}, scale = 3) {
    const { canvas, slice } = P.frame9(rings, opts);
    return { frame9: true, url: img(canvas, scale), slice: slice * scale, width: slice * scale };
  },
};

export function ensureTheme(id) {
  if (built.has(id)) return;
  built.add(id);
  const build = defs.get(id);
  if (!build) return;
  let out;
  try {
    out = build(T) || {};
  } catch (e) {
    console.error(`thème « ${id} »`, e);
    return;
  }
  const vars = [];
  for (const [k, v] of Object.entries(out)) {
    if (k === 'vars' || k === 'css' || v == null) continue;
    if (v.frame9) vars.push(`--${k}:${v.url}`, `--${k}-s:${v.slice}`, `--${k}-w:${v.width}px`);
    else if (v instanceof HTMLCanvasElement) vars.push(`--${k}:${img(v)}`);
    else vars.push(`--${k}:${v}`);
  }
  for (const [k, v] of Object.entries(out.vars || {})) vars.push(`${k}:${v}`);
  const sel = id === 'home' ? ':root' : `[data-theme="${id}"]`;
  const style = document.createElement('style');
  style.dataset.themeCss = id;
  style.textContent = `${sel}{${vars.join(';')}}\n${out.css || ''}`;
  document.head.append(style);
}

// Applique un thème à la page (ou à un bloc). Le décor, lui, se change avec scene.set(id).
export function applyTheme(id, el = document.body) {
  ensureTheme('home');
  ensureTheme(id);
  el.dataset.theme = id;
  if (el === document.body) {
    current = id;
    const bg = getComputedStyle(el).getPropertyValue('--t-bg').trim();
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta && bg) meta.setAttribute('content', bg);
  }
}

// ---------------------------------------------------------------------------
// Thème par défaut (accueil, salon sans jeu) : salle d'arcade de nuit
// ---------------------------------------------------------------------------
defineTheme('home', (t) => {
  const { tex } = t.P;
  return {
    // cadre principal : acier clair biseauté, coins en escalier
    frame: t.frame(['#0b0d18', ['#f4f4f4', '#94b0c2'], ['#94b0c2', '#566c86'], ['#333c57', '#222639'], '#0b0d18'], { round: 2 }),
    // cadre fin des sous-blocs (sièges, encarts)
    frame2: t.frame(['#0b0d18', ['#566c86', '#333c57'], '#0b0d18'], { round: 1 }),
    // cadre doré (bloc actif, vainqueur) : même épaisseur que frame2, pour passer de l'un à l'autre sans décalage
    frame3: t.frame(['#0b0d18', ['#fff3d4', '#ef7d57'], ['#ffcd75', '#b13e53']], { round: 1 }),
    tex: tex.blotch(48, 48, { colors: ['#262b44', '#20243b', '#2c3250'], seed: 7, scale: 0.09, amount: 0.9 }),
    tex2: tex.speckle(32, 32, '#1f2238', ['#1a1d31', '#262b44'], 0.1, 3),
    felt: (() => {
      const c = tex.felt(32, 32, { colors: ['#1d4b3c', '#173f33', '#236150'], seed: 5, density: 0.14 });
      const g = c.getContext('2d');
      // semis de petits losanges
      for (const [x, y] of [[8, 8], [24, 24]]) {
        t.P.px(g, x, y - 1, '#2c7560'); t.P.px(g, x - 1, y, '#2c7560'); t.P.px(g, x + 1, y, '#2c7560'); t.P.px(g, x, y + 1, '#143329');
      }
      return c;
    })(),
  };
});
