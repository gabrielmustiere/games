/* PIXEL TABLE — moteur de décors : une scène pixel art animée par jeu, en basse résolution agrandie sans lissage.
   Parallaxe (souris, défilement, balancement au repos), particules d'ambiance, fondu tramé entre deux scènes.

   Une scène est un module de public/js/scenes/<id>.js :
     export default {
       init(S)                  -> état : construit les calques (S.layer, S.strip) et les émetteurs (S.emitter)
       frame(g, S, st)          : dessine une image complète (S.t = secondes, S.dt, S.mx / S.my = parallaxe, S.p = paramètres)
       pulse(S, st, kind, data) : (facultatif) réagit à un événement du jeu
     };
   Unités : pixels basse résolution ; vitesses en pixels par seconde. */
import { mk, rng, clamp } from './pix.js';

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const KNOWN = new Set(['home', 'tarot', 'huit', 'yams', 'minimax', 'surchauffe', 'oracles', 'menteurs', 'frequence',
  'abysses', 'complot', 'mutinerie', 'neon', 'palette']);

// taille d'un pixel de décor, en pixels CSS
export const pixelSize = () => (innerWidth >= 2200 ? 4 : 3);

const modules = new Map();
const FALLBACK = {
  init() { return {}; },
  frame(g, S) { g.fillStyle = '#1a1c2c'; g.fillRect(0, 0, S.W, S.H); },
};
export function loadScene(id) {
  if (!KNOWN.has(id)) id = 'home';
  if (!modules.has(id)) {
    modules.set(id, import(`./scenes/${id}.js`).then((m) => m.default).catch((e) => {
      console.warn(`décor « ${id} » indisponible`, e);
      return id === 'home' ? FALLBACK : loadScene('home');
    }));
  }
  return modules.get(id);
}

function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

// ---------------------------------------------------------------------------
// Particules d'ambiance
// ---------------------------------------------------------------------------
class Emitter {
  // spawn(p, S) initialise une particule { x, y, vx, vy, life, c, s } ; tick(p, dt, S) la fait évoluer ;
  // draw(g, p, x, y, S) la dessine (par défaut : carré p.s de couleur p.c) ; warm = secondes simulées d'avance
  constructor(S, { max = 60, rate = 6, spawn, tick = null, draw = null, warm = 0 }) {
    this.S = S;
    this.list = [];
    this.max = max;
    this.rate = rate;
    this.spawn = spawn;
    this.tick = tick;
    this.drawFn = draw;
    this.acc = 0;
    for (let i = 0; i < warm * 20; i++) this.step(1 / 20);
  }
  add(n = 1, init = null) {
    for (let i = 0; i < n && this.list.length < this.max; i++) {
      const p = { x: 0, y: 0, vx: 0, vy: 0, life: 1, age: 0, c: '#f4f4f4', s: 1 };
      this.spawn(p, this.S);
      if (init) init(p);
      this.list.push(p);
    }
  }
  step(dt) {
    this.acc += this.rate * dt;
    while (this.acc >= 1) { this.acc -= 1; this.add(1); }
    for (let i = this.list.length - 1; i >= 0; i--) {
      const p = this.list[i];
      p.age += dt;
      p.life -= dt;
      if (this.tick) this.tick(p, dt, this.S);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.life <= 0) this.list.splice(i, 1);
    }
  }
  draw(g, depth = 0) {
    const [ox, oy] = this.S.par(depth);
    for (const p of this.list) {
      const x = Math.round(p.x) + ox;
      const y = Math.round(p.y) + oy;
      if (this.drawFn) this.drawFn(g, p, x, y, this.S);
      else { g.fillStyle = p.c; g.fillRect(x, y, p.s, p.s); }
    }
  }
}

// ---------------------------------------------------------------------------
// Vue donnée aux scènes
// ---------------------------------------------------------------------------
class View {
  constructor(W, H, PX, id) {
    this.W = W;
    this.H = H;
    this.PX = PX;
    this.id = id;
    this.maxX = Math.max(2, Math.round(W * 0.05)); // décalage maximal d'un calque de profondeur 1
    this.maxY = Math.max(2, Math.round(H * 0.045));
    this.mx = 0; // parallaxe lissée, dans [-1, 1]
    this.my = 0;
    this.t = 0;
    this.dt = 0;
    this.n = 0; // numéro d'image
    this.p = {}; // paramètres lissés (scene.param)
    this.rand = rng(hashStr(id));
    this.reduced = reduceMotion;
    this.probes = []; // un pixel témoin par calque ou bande : voir blank()
  }
  // retient un pixel opaque du calque (ou de la bande), pour vérifier plus tard que le navigateur ne l'a pas vidé
  watch(g, w, h) {
    for (const [fx, fy] of [[0.5, 0.5], [0.5, 0.95], [0.2, 0.8], [0.8, 0.8], [0.5, 0.05]]) {
      const x = Math.floor(w * fx);
      const y = Math.floor(h * fy);
      if (g.getImageData(x, y, 1, 1).data[3]) return void this.probes.push([g, x, y]);
    }
    // dessin clairsemé (nuages, câbles…) : le premier pixel opaque venu
    const d = g.getImageData(0, 0, w, h).data;
    for (let i = 3; i < d.length; i += 4) {
      if (d[i]) return void this.probes.push([g, (i >> 2) % w, Math.floor((i >> 2) / w)]);
    }
  }
  // un navigateur à court de mémoire peut effacer un canvas hors écran sans prévenir
  blank() { return this.probes.some(([g, x, y]) => !g.getImageData(x, y, 1, 1).data[3]); }
  // décalage en pixels d'un calque : profondeur 0 = infini (fixe), 1 = premier plan
  par(depth) {
    return [Math.round(-this.mx * this.maxX * depth), Math.round(-this.my * this.maxY * depth)];
  }
  // calque fixe plus grand que l'écran. draw(g, b) dessine en coordonnées écran ; b = { x0, y0, x1, y1 } bornes à couvrir
  layer(depth, draw) {
    const mx = Math.ceil(this.maxX * depth) + 1;
    const my = Math.ceil(this.maxY * depth) + 1;
    const [c, g] = mk(this.W + 2 * mx, this.H + 2 * my);
    g.translate(mx, my);
    draw(g, { x0: -mx, y0: -my, x1: this.W + mx, y1: this.H + my, w: this.W + 2 * mx, h: this.H + 2 * my });
    g.setTransform(1, 0, 0, 1, 0, 0);
    this.watch(g, c.width, c.height);
    return { c, depth, mx, my };
  }
  blit(g, L, dx = 0, dy = 0) {
    const [ox, oy] = this.par(L.depth);
    g.drawImage(L.c, -L.mx + ox + Math.round(dx), -L.my + oy + Math.round(dy));
  }
  // bande répétable horizontalement (nuages, vagues…) : draw(g, w, h)
  strip(w, h, draw) {
    const [c, g] = mk(w, h);
    draw(g, c.width, c.height);
    this.watch(g, c.width, c.height);
    return c;
  }
  // dessine une bande en la répétant sur toute la largeur ; x = défilement, y = position écran
  scroll(g, tile, x, y, depth = 0) {
    const [ox, oy] = this.par(depth);
    const tw = tile.width;
    let sx = Math.round(-x + ox) % tw;
    if (sx > 0) sx -= tw;
    for (; sx < this.W; sx += tw) g.drawImage(tile, sx, Math.round(y) + oy);
  }
  emitter(o) { return new Emitter(this, o); }
}

// ---------------------------------------------------------------------------
// Scène : un canvas, une scène, une boucle
// ---------------------------------------------------------------------------
const stages = new Set();
const ptr = { x: 0, y: 0, tx: 0, ty: 0, last: -1e9 };
let scrollF = 0;

// motifs de fondu tramé (16 niveaux)
let dissolve = null;
function dissolvePatterns(g) {
  if (dissolve) return dissolve;
  const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  dissolve = [];
  for (let lvl = 1; lvl <= 16; lvl++) {
    const [c, t] = mk(4, 4);
    t.fillStyle = '#000';
    for (let i = 0; i < 16; i++) if (B4[i] < lvl) t.fillRect(i % 4, Math.floor(i / 4), 1, 1);
    dissolve.push(g.createPattern(c, 'repeat'));
  }
  return dissolve;
}

class Stage {
  // virtual : [largeur, hauteur] d'une scène plus grande que le canvas, dont on ne montre qu'une fenêtre
  // centrée sur le point d'intérêt de la scène (module.focus = [fx, fy], fractions de l'écran)
  constructor(canvas, { main = false, fps = 30, virtual = null } = {}) {
    this.canvas = canvas;
    this.g = canvas.getContext('2d', { willReadFrequently: true });
    this.main = main;
    this.fps = fps;
    this.virtual = virtual;
    this.buf = null;
    this.id = null;
    this.want = null;
    this.mod = null;
    this.st = null;
    this.S = null;
    this.params = {};
    this.prev = null; // image de l'ancienne scène pendant le fondu
    this.fade = 0;
    this.fadeLvl = 0;
    this.last = 0;
    this.running = true;
    this.dirty = true;
    this.auto = 0; // balancement automatique (vignettes)
    if (main) this.fit();
    stages.add(this);
  }
  fit() {
    const PX = pixelSize();
    const W = Math.ceil(innerWidth / PX);
    const H = Math.ceil(innerHeight / PX);
    if (this.canvas.width !== W || this.canvas.height !== H) {
      this.canvas.width = W;
      this.canvas.height = H;
    }
    this.PX = PX;
  }
  build() {
    if (!this.mod) return;
    let { width: W, height: H } = this.canvas;
    if (this.virtual) {
      W = Math.max(W, Math.round(this.virtual[0]));
      H = Math.max(H, Math.round(this.virtual[1]));
      if (!this.buf || this.buf.c.width !== W || this.buf.c.height !== H) {
        const [c, g] = mk(W, H);
        this.buf = { c, g };
      }
    } else this.buf = null;
    const old = this.S;
    this.S = new View(W, H, this.PX || 3, this.id);
    if (old && old.id === this.id) { this.S.t = old.t; this.S.p = old.p; this.S.mx = old.mx; this.S.my = old.my; }
    else for (const [k, v] of Object.entries(this.params)) this.S.p[k] = v;
    try {
      this.st = this.mod.init(this.S) || {};
    } catch (e) {
      console.error(`décor « ${this.id} » : init`, e);
      this.mod = FALLBACK;
      this.st = {};
    }
    this.dirty = true;
  }
  async set(id) {
    if (!KNOWN.has(id)) id = 'home';
    if (this.want === id) return;
    this.want = id;
    const mod = await loadScene(id);
    if (this.want !== id) return; // un autre choix est arrivé entre-temps
    if (this.mod && this.main && !reduceMotion) {
      const [c, g] = mk(this.canvas.width, this.canvas.height);
      g.drawImage(this.canvas, 0, 0);
      this.prev = { c, g };
      this.fade = 0;
      this.fadeLvl = 0;
    }
    this.id = id;
    this.mod = mod;
    this.params = {};
    this.build();
  }
  param(name, value) {
    this.params[name] = value;
    if (this.S && !(name in this.S.p)) this.S.p[name] = value;
    this.dirty = true;
  }
  pulse(kind, data) {
    // mouvement réduit : le temps du décor n'avance pas, un éclair ou un voile resterait allumé
    if (reduceMotion || !this.mod?.pulse || !this.S) return;
    try { this.mod.pulse(this.S, this.st, kind, data); } catch (e) { console.error(`décor « ${this.id} » : pulse`, e); }
    this.dirty = true;
  }
  tick(now) {
    if (!this.mod || !this.S) return;
    if (reduceMotion && !this.dirty) return;
    if (!this.running && !this.dirty) return;
    const step = 1000 / this.fps;
    if (now - this.last < step - 2 && !this.dirty) return;
    const dt = Math.min(0.1, this.last ? (now - this.last) / 1000 : 1 / this.fps);
    this.last = now;
    const S = this.S;
    S.dt = reduceMotion ? 0 : dt;
    S.t += S.dt;
    S.n++;
    // calque vidé : on redessine le décor (mouvement réduit : images rares, on vérifie à chacune sauf la première)
    if ((reduceMotion ? S.n > 1 : S.n % 60 === 0) && S.blank()) return this.build();
    if (this.main) {
      S.mx = clamp(ptr.x, -1, 1);
      S.my = clamp(ptr.y * 0.5 + scrollF * 0.8, -1, 1);
    } else if (this.auto) {
      S.mx = Math.sin(S.t * 0.8) * 0.7;
      S.my = Math.sin(S.t * 0.5) * 0.4;
    }
    for (const k of Object.keys(this.params)) {
      const cur = S.p[k] ?? this.params[k];
      S.p[k] = reduceMotion ? this.params[k] : cur + (this.params[k] - cur) * Math.min(1, dt * 2.5);
    }
    const g = this.buf ? this.buf.g : this.g;
    g.imageSmoothingEnabled = false;
    const t0 = performance.now();
    try {
      this.mod.frame(g, S, this.st);
    } catch (e) {
      console.error(`décor « ${this.id} » : frame`, e);
      this.mod = FALLBACK;
    }
    // machine lente : on baisse la cadence du décor plutôt que de ralentir le jeu (30 → 20 → 12 images / s)
    if (this.main) {
      this.cost = this.cost == null ? 0 : this.cost * 0.95 + (performance.now() - t0) * 0.05;
      if (S.n % 90 === 0) this.fps = this.cost > 14 ? 12 : this.cost > 7 ? 20 : 30;
    }
    if (this.buf) {
      // fenêtre centrée sur le point d'intérêt, sans sortir de la scène
      const [fx, fy] = this.mod.focus || [0.5, 0.4];
      const cw = this.canvas.width;
      const ch = this.canvas.height;
      const sx = Math.round(clamp(fx * S.W - cw / 2, 0, S.W - cw));
      const sy = Math.round(clamp(fy * S.H - ch / 2, 0, S.H - ch));
      this.g.imageSmoothingEnabled = false;
      this.g.drawImage(this.buf.c, -sx, -sy);
      return void (this.dirty = false);
    }
    if (this.prev) {
      this.fade += dt / 0.7;
      const lvl = Math.min(16, Math.floor(this.fade * 17));
      if (lvl > this.fadeLvl) {
        const pg = this.prev.g;
        pg.globalCompositeOperation = 'destination-out';
        pg.fillStyle = dissolvePatterns(g)[lvl - 1];
        pg.fillRect(0, 0, this.prev.c.width, this.prev.c.height);
        pg.globalCompositeOperation = 'source-over';
        this.fadeLvl = lvl;
      }
      if (lvl >= 16) this.prev = null;
      else g.drawImage(this.prev.c, 0, 0, this.canvas.width, this.canvas.height);
    }
    this.dirty = false;
  }
  destroy() { stages.delete(this); }
}

let cssKey = '';
function loop(now) {
  // parallaxe : la souris, ou un lent balancement quand elle ne bouge plus (ou sur écran tactile)
  const idle = now - ptr.last > 6000;
  const t = now / 1000;
  const tx = idle ? Math.sin(t * 0.21) * 0.55 : ptr.tx;
  const ty = idle ? Math.sin(t * 0.13) * 0.4 : ptr.ty;
  const k = idle ? 0.02 : 0.09;
  ptr.x += (tx - ptr.x) * k;
  ptr.y += (ty - ptr.y) * k;
  const max = document.documentElement.scrollHeight - innerHeight;
  scrollF += ((max > 4 ? clamp(scrollY / max) : 0) - scrollF) * 0.15;
  if (!reduceMotion) {
    // exposé au CSS pour la parallaxe des éléments de page (par pas, pour limiter les recalculs de style)
    const key = `${Math.round(ptr.x * 40)}:${Math.round(ptr.y * 40)}`;
    if (key !== cssKey) {
      cssKey = key;
      const rs = document.documentElement.style;
      rs.setProperty('--mx', (Math.round(ptr.x * 40) / 40).toFixed(3));
      rs.setProperty('--my', (Math.round(ptr.y * 40) / 40).toFixed(3));
    }
  }
  for (const s of stages) s.tick(now);
  requestAnimationFrame(loop);
}

addEventListener('pointermove', (e) => {
  if (e.pointerType === 'touch') return;
  ptr.tx = (e.clientX / innerWidth) * 2 - 1;
  ptr.ty = (e.clientY / innerHeight) * 2 - 1;
  ptr.last = performance.now();
}, { passive: true });

// ---------------------------------------------------------------------------
// Scène principale (fond de page) et vignettes
// ---------------------------------------------------------------------------
const bg = document.getElementById('bg');
const mainStage = bg ? new Stage(bg, { main: true }) : null;
let resizeTimer = null;
addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    if (!mainStage) return;
    const { width, height } = mainStage.canvas;
    mainStage.fit();
    if (mainStage.canvas.width !== width || mainStage.canvas.height !== height) mainStage.build();
  }, 120);
});
requestAnimationFrame(loop);

export const scene = {
  get id() { return mainStage?.id; },
  // change le décor de la page
  set(id) { return mainStage?.set(id); },
  // événement de jeu : la scène peut y réagir (éclair, feu d'artifice, banc de poissons…)
  pulse(kind, data) { mainStage?.pulse(kind, data); },
  // paramètre continu (profondeur, tempête, risque…) lissé d'une image à l'autre, lu par la scène dans S.p
  param(name, value) { mainStage?.param(name, value); },
  // mesure : coût moyen d'une image (ms) et cadence retenue
  stats() { return { id: mainStage?.id, fps: mainStage?.fps, cost: Math.round((mainStage?.cost || 0) * 100) / 100, w: mainStage?.canvas.width, h: mainStage?.canvas.height }; },
};

// Vignette animée : la même scène dans un petit canvas (bandeau de la table, tuile survolée, règles).
//   fit : le canvas prend la taille de son bloc (1 pixel de décor = `px` pixels CSS), suivie au redimensionnement
//   virtual : [w, h] taille de la scène complète, dont le canvas montre la partie intéressante (module.focus)
// Renvoie { play(on), destroy() }.
export function thumbnail(canvas, id, { fps = 12, fit = false, virtual = null, px = 3 } = {}) {
  const size = () => {
    if (!fit) return false;
    const w = Math.max(8, Math.round(canvas.clientWidth / px));
    const h = Math.max(8, Math.round(canvas.clientHeight / px));
    if (canvas.width === w && canvas.height === h) return false;
    canvas.width = w;
    canvas.height = h;
    return true;
  };
  size();
  const virt = () => (typeof virtual === 'function' ? virtual(canvas.width, canvas.height) : virtual);
  const s = new Stage(canvas, { fps, virtual: virt() });
  s.PX = px;
  s.running = false;
  s.set(id);
  const onResize = () => { if (size()) { s.virtual = virt(); s.build(); } };
  if (fit) addEventListener('resize', onResize);
  return {
    play(on) { s.running = !!on && !reduceMotion; s.auto = on ? 1 : 0; s.dirty = true; },
    refit: onResize,
    destroy() { s.destroy(); removeEventListener('resize', onResize); },
  };
}

// Couverture fixe d'une scène (image), mise en cache : pour les tuiles de jeux.
const covers = new Map();
export function cover(id, w = 80, h = 48, virtual = [176, 110]) {
  const key = `${id}:${w}x${h}`;
  if (!covers.has(key)) {
    covers.set(key, loadScene(id).then(() => new Promise((resolve) => {
      const [c] = mk(w, h);
      const s = new Stage(c, { virtual });
      stages.delete(s); // hors boucle : une seule image
      s.PX = 3;
      s.set(id).then(() => {
        if (s.S) s.S.t = 3;
        s.dirty = true;
        s.tick(performance.now());
        resolve(c.toDataURL());
      });
    })));
  }
  return covers.get(key);
}
