/* PIXEL TABLE — moteur de décors : une scène pixel art animée par jeu, dessinée en gros pixels.
   Parallaxe (souris, défilement), particules d'ambiance, fondu tramé entre deux scènes.

   Les dessins sont en basse résolution, mais composés à celle de l'écran : un calque glisse d'un pixel d'écran à la fois,
   pas d'un gros pixel. Les décalages de S.par() sont donc fractionnaires : ne jamais arrondir APRÈS les avoir ajoutés
   (Math.round(x) + ox, et non Math.round(x + ox)), et passer par S.at() pour les primitives de pix.js, qui arrondissent.

   Une scène est un module de public/js/scenes/<id>.js :
     export default {
       init(S)                  -> état : construit les calques (S.layer, S.strip) et les émetteurs (S.emitter)
       frame(g, S, st)          : dessine une image complète (S.t = secondes, S.dt, S.mx / S.my = parallaxe, S.p = paramètres,
                                  S.n = compteur à 30 pas par seconde, pour les clignotements et les tirages au sort ; S.tic = nouveau pas)
       pulse(S, st, kind, data) : (facultatif) réagit à un événement du jeu
     };
   Unités : pixels basse résolution ; vitesses en pixels par seconde. */
import { mk, rng, clamp } from './pix.js';

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const KNOWN = new Set(['home', 'tarot', 'huit', 'yams', 'minimax', 'surchauffe', 'oracles', 'menteurs', 'frequence',
  'abysses', 'complot', 'mutinerie', 'neon', 'palette', 'piment']);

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
    const S = this.S;
    const [ox, oy] = S.par(depth);
    for (const p of this.list) {
      const x = S.snap(p.x) + ox;
      const y = S.snap(p.y) + oy;
      if (this.drawFn) this.drawFn(g, p, x, y, S);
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
    this.PX = PX; // pixels d'écran par pixel de décor
    this.id = id;
    this.maxX = Math.max(2, Math.round(W * 0.05)); // décalage maximal d'un calque de profondeur 1
    this.maxY = Math.max(2, Math.round(H * 0.045));
    this.mx = 0; // parallaxe lissée, dans [-1, 1]
    this.my = 0;
    this.t = 0;
    this.dt = 0;
    this.n = 0; // pas de 1/30 s, quelle que soit la cadence d'affichage
    this.tic = false; // vrai sur la première image de chaque pas : pour ce qui se produit « à chaque pas »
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
  // arrondi au pixel d'écran (une fraction de pixel de décor)
  snap(v) { return Math.round(v * this.PX) / this.PX; }
  // décalage d'un calque : profondeur 0 = infini (fixe), 1 = premier plan
  par(depth) {
    return [this.snap(-this.mx * this.maxX * depth), this.snap(-this.my * this.maxY * depth)];
  }
  // dessine dans un repère décalé : draw() y travaille en coordonnées entières, les primitives de pix.js restent calées
  shift(g, x, y, draw) {
    g.save();
    g.translate(x, y);
    draw();
    g.restore();
  }
  // idem, dans le repère d'un calque
  at(g, depth, draw) { this.shift(g, ...this.par(depth), draw); }
  // décale une tranche horizontale de l'image déjà dessinée (friture, interférences)
  smear(g, y, h, dx) {
    const c = g.canvas;
    const T = g.getTransform();
    const top = Math.round(y * T.d + T.f);
    const hh = Math.round(h * T.d);
    if (top < 0 || top + hh > c.height) return;
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(c, 0, top, c.width, hh, Math.round(dx * T.a), top, c.width, hh);
    g.restore();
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
    g.drawImage(L.c, -L.mx + ox + this.snap(dx), -L.my + oy + this.snap(dy));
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
    let sx = (ox - this.snap(x)) % tw;
    if (sx > 0) sx -= tw;
    for (; sx < this.W; sx += tw) g.drawImage(tile, sx, Math.round(y) + oy);
  }
  emitter(o) { return new Emitter(this, o); }
}

// ---------------------------------------------------------------------------
// Scène : un canvas, une scène, une boucle
// ---------------------------------------------------------------------------
const stages = new Set();
const ptr = { x: 0, y: 0, tx: 0, ty: 0 }; // position lissée et cible, dans [-1, 1]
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
  // px : pixels de canvas par pixel de décor
  // virtual : [largeur, hauteur] d'une scène plus grande que le canvas, dont on ne montre qu'une fenêtre
  // centrée sur le point d'intérêt de la scène (module.focus = [fx, fy], fractions de l'écran)
  constructor(canvas, { main = false, fps = 60, virtual = null, px = 1 } = {}) {
    this.canvas = canvas;
    this.g = canvas.getContext('2d');
    this.main = main;
    this.fps = fps;
    this.top = fps; // cadence visée quand la machine suit
    this.px = px;
    this.virtual = virtual;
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
    this.blend = main ? 1 : 0; // une vignette part du décor centré (sa couverture fixe), puis rejoint la parallaxe de la page
    this.frames = 0;
    this.cost = 0; // coût moyen d'une image (ms)
    this.lag = 0; // écart moyen entre deux images affichées (ms)
    if (main) this.fit();
    stages.add(this);
  }
  // canvas à la taille de son bloc, 1 pixel de canvas = 1 pixel CSS. Renvoie vrai si elle a changé.
  fit() {
    if (this.main) this.px = pixelSize();
    const w = Math.max(8, Math.round(this.canvas.clientWidth || (this.main ? innerWidth : 0)));
    const h = Math.max(8, Math.round(this.canvas.clientHeight || (this.main ? innerHeight : 0)));
    if (this.canvas.width === w && this.canvas.height === h) return false;
    this.canvas.width = w;
    this.canvas.height = h;
    return true;
  }
  // taille visible, en pixels de décor
  get size() { return [Math.ceil(this.canvas.width / this.px), Math.ceil(this.canvas.height / this.px)]; }
  build() {
    if (!this.mod) return;
    let [W, H] = this.size;
    if (this.virtual) {
      W = Math.max(W, Math.round(this.virtual[0]));
      H = Math.max(H, Math.round(this.virtual[1]));
    }
    const old = this.S;
    this.S = new View(W, H, this.px, this.id);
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
    this.fps = this.top; // nouveau décor : on lui redonne sa chance à pleine cadence
    this.cost = 0;
    this.lag = 0;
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
    // à pleine cadence, on suit l'écran (un sur deux au-delà de 110 Hz) ; sinon, marge pour les arrondis de l'horloge
    const step = this.fps >= 60 ? 9 : 1000 / this.fps - 2;
    const gap = now - this.last;
    if (gap < step && !this.dirty) return;
    const dt = Math.min(0.1, this.last ? gap / 1000 : 1 / this.fps);
    this.last = now;
    const S = this.S;
    S.dt = reduceMotion ? 0 : dt;
    S.t += S.dt;
    const n = Math.floor(S.t * 30);
    S.tic = n !== S.n;
    S.n = n;
    this.frames++;
    // calque vidé : on redessine le décor (mouvement réduit : images rares, on vérifie à chacune sauf la première)
    if ((reduceMotion ? this.frames > 1 : this.frames % 120 === 0) && S.blank()) return this.build();
    if (!reduceMotion) {
      // toutes les scènes partagent la même parallaxe : une vignette bouge d'un bloc avec le décor de la page
      this.blend = Math.min(1, this.blend + dt / 0.6);
      const k = this.blend * this.blend * (3 - 2 * this.blend);
      S.mx = ptr.x * k;
      S.my = (ptr.y + scrollF) * 0.5 * k;
    }
    for (const k of Object.keys(this.params)) {
      const cur = S.p[k] ?? this.params[k];
      S.p[k] = reduceMotion ? this.params[k] : cur + (this.params[k] - cur) * Math.min(1, dt * 2.5);
    }
    const g = this.g;
    const px = this.px;
    const { width: cw, height: ch } = this.canvas;
    let sx = 0;
    let sy = 0;
    if (this.virtual) {
      // fenêtre centrée sur le point d'intérêt, sans sortir de la scène
      const [fx, fy] = this.mod.focus || [0.5, 0.4];
      const [vw, vh] = this.size;
      sx = Math.round(clamp(fx * S.W - vw / 2, 0, S.W - vw));
      sy = Math.round(clamp(fy * S.H - vh / 2, 0, S.H - vh));
    }
    g.setTransform(px, 0, 0, px, -sx * px, -sy * px);
    g.imageSmoothingEnabled = false;
    const t0 = performance.now();
    try {
      this.mod.frame(g, S, this.st);
    } catch (e) {
      console.error(`décor « ${this.id} » : frame`, e);
      this.mod = FALLBACK;
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
    // machine lente : on baisse la cadence du décor plutôt que de ralentir le jeu (60 → 30 → 20 → 12 images / s)
    if (this.main) {
      this.cost = this.cost * 0.95 + (performance.now() - t0) * 0.05;
      if (gap < 250) this.lag = this.lag * 0.95 + gap * 0.05;
      if (this.frames % 90 === 0) {
        // l'écran ne suit plus (rendu trop lourd hors script) : 30 images / s régulières jusqu'au prochain décor
        const late = this.fps < 60 || this.lag > 22;
        this.fps = this.cost > 24 ? 12 : this.cost > 14 ? 20 : this.cost > 7 || late ? 30 : 60;
      }
    }
    if (this.prev) {
      this.fade += dt / 0.7;
      const lvl = Math.min(16, Math.floor(this.fade * 17));
      if (lvl > this.fadeLvl) {
        const pg = this.prev.g;
        pg.globalCompositeOperation = 'destination-out';
        pg.setTransform(px, 0, 0, px, 0, 0);
        pg.fillStyle = dissolvePatterns(g)[lvl - 1];
        pg.fillRect(0, 0, this.prev.c.width, this.prev.c.height);
        pg.setTransform(1, 0, 0, 1, 0, 0);
        pg.globalCompositeOperation = 'source-over';
        this.fadeLvl = lvl;
      }
      if (lvl >= 16) this.prev = null;
      else g.drawImage(this.prev.c, 0, 0, cw, ch);
    }
    this.dirty = false;
  }
  destroy() { stages.delete(this); }
}

let cssKey = '';
let loopAt = 0;
// rapproche v de sa cible, puis l'y pose : pas de derniers pixels qui s'égrènent
const approach = (v, to, k) => (Math.abs(to - v) < 0.004 ? to : v + (to - v) * k);
function loop(now) {
  // même vitesse de lissage quelle que soit la fréquence de l'écran
  const k = 1 - Math.exp(-Math.min(0.1, (now - loopAt) / 1000) / 0.14);
  loopAt = now;
  if (!reduceMotion) {
    ptr.x = approach(ptr.x, ptr.tx, k);
    ptr.y = approach(ptr.y, ptr.ty, k);
    // rapporté à la hauteur de l'écran, pas de la page : le décor ne bouge pas quand le contenu s'allonge
    scrollF = approach(scrollF, clamp(scrollY / innerHeight), k);
    // exposé au CSS pour les éléments de page, en pixels entiers comme les calques du décor
    const x = Math.round(ptr.x * -10);
    const y = Math.round(ptr.y * -6);
    const key = `${x}:${y}`;
    if (key !== cssKey) {
      cssKey = key;
      const rs = document.documentElement.style;
      rs.setProperty('--par-x', `${x}px`);
      rs.setProperty('--par-y', `${y}px`);
    }
  }
  for (const s of stages) s.tick(now);
  requestAnimationFrame(loop);
}

addEventListener('pointermove', (e) => {
  if (e.pointerType === 'touch') return;
  ptr.tx = (e.clientX / innerWidth) * 2 - 1;
  ptr.ty = (e.clientY / innerHeight) * 2 - 1;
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
    if (mainStage?.fit()) mainStage.build();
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
//   fit : le canvas prend la taille de son bloc, suivie au redimensionnement ; sinon, sa taille est en pixels de décor
//   px : pixels d'écran par pixel de décor
//   virtual : [w, h] taille de la scène complète, dont le canvas montre la partie intéressante (module.focus)
// Renvoie { play(on), destroy() }.
export function thumbnail(canvas, id, { fps = 60, fit = false, virtual = null, px = 3 } = {}) {
  const s = new Stage(canvas, { fps, px });
  if (fit) s.fit();
  else { canvas.width *= px; canvas.height *= px; }
  const virt = () => (typeof virtual === 'function' ? virtual(...s.size) : virtual);
  s.virtual = virt();
  s.running = false;
  s.set(id);
  const onResize = () => { if (s.fit()) { s.virtual = virt(); s.build(); } };
  if (fit) addEventListener('resize', onResize);
  return {
    play(on) { s.running = !!on && !reduceMotion; s.dirty = true; },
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
