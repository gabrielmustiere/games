/* MOTEUR — un canvas à la résolution des texels, agrandi par un facteur entier. Boucle, lumières, passes d'image,
   qualité et mouvement réduit. Le moteur montre un lieu à la fois (place.js) : `show(lieu)`. */
import { WebGLRenderer, Scene, Vector2, Vector3, Raycaster, LinearSRGBColorSpace } from '../vendor/three.js';
import { Pipeline } from './post/pipeline.js';
import { IsoCamera } from './camera.js';
import { Lights, LightRig, LAYER } from './lights.js';
import { Animator } from './anim.js';
import { Quality } from './quality.js';
import { shared } from './materials.js';
import { applyScale } from './scale.js';

export const hasWebGL = () => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } };
const prefersReduced = matchMedia('(prefers-reduced-motion: reduce)');
/** Sans WebGL, rien n'est dessiné mais tout vit : caméra, animations et étiquettes. L'interface suffit à jouer. */
const blind = () => ({ gl: { info: { reset() {}, render: { calls: 0, triangles: 0 } }, setSize() {}, dispose() {} }, lights: { dim: 1, dispose() {} }, pipeline: { opts: {}, setSize() {}, dispose() {} } });
const OVERSCAN = 1; // un texel de marge de chaque côté, pour le décalage sous le texel

export class Engine {
  /** host : élément qui contient le canvas (il le remplit) */
  constructor(host, { quality, onQuality = () => {}, onLost = () => {} } = {}) {
    this.host = host;
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'hd-canvas';
    this.canvas.setAttribute('aria-hidden', 'true'); // tout ce qui compte est aussi dans le DOM
    host.prepend(this.canvas);
    this.flat = !hasWebGL(); document.body.classList.toggle('sans-image', this.flat);
    if (this.flat) Object.assign(this, blind()); else this.renderer();
    this.scene = new Scene();
    this.fx = new Scene();
    this.camera = new IsoCamera();
    this.anim = new Animator();
    this.quality = new Quality({ ...(quality ? { mode: quality } : {}), onChange: (t) => { this.invalidate(); onQuality(t); } });
    this.updaters = new Set(); // fn(dt, time) à chaque image, quel que soit le lieu
    this.place = null;
    this.empty = new LightRig();
    this.time = 0;
    this.dirty = true;
    this.cpu = 0;
    this.running = true;
    this.setReduced(prefersReduced.matches);
    this.onPrefers = (e) => this.setReduced(e.matches);
    prefersReduced.addEventListener('change', this.onPrefers);
    this.anim.onStart = () => this.invalidate();
    this.canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; onLost(); });
    this.canvas.addEventListener('webglcontextrestored', () => { this.lost = false; this.resize(); });
    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(host);
    this.resize();
    this.last = performance.now();
    this.frame = this.frame.bind(this);
    this.raf = requestAnimationFrame(this.frame);
  }
  /** Rendu : carte graphique, lumières, passes d'image */
  renderer() {
    this.gl = new WebGLRenderer({ canvas: this.canvas, antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' });
    this.gl.outputColorSpace = LinearSRGBColorSpace; // les couleurs de la palette sortent telles quelles
    this.gl.autoClear = false;
    this.gl.setPixelRatio(1);
    this.gl.setClearColor(0x000000, 0);
    this.gl.info.autoReset = false;
    this.lights = new Lights(this.gl);
    this.pipeline = new Pipeline(this.gl);
  }
  get lite() { return this.quality.tier === 'lite'; }
  setReduced(v) { this.reduced = v; this.anim.reduced = v; if (v) this.anim.flush(); this.invalidate(); }
  /** Demande une image (utile en mouvement réduit, où rien ne tourne au repos) */
  invalidate() { this.dirty = true; }
  onFrame(fn) { this.updaters.add(fn); return () => this.updaters.delete(fn); }

  resize() {
    const s = applyScale();
    const { clientWidth: cw, clientHeight: ch } = this.host;
    if (!cw || !ch) return;
    this.px = s.css;
    this.w = Math.ceil(cw / s.css) + OVERSCAN * 2;
    this.h = Math.ceil(ch / s.css) + OVERSCAN * 2;
    this.gl.setSize(this.w, this.h, false);
    this.canvas.style.width = `${this.w * s.css}px`;
    this.canvas.style.height = `${this.h * s.css}px`;
    this.pipeline.setSize(this.w, this.h);
    this.camera.setSize(this.w, this.h);
    this.relayout();
    this.invalidate();
  }
  /** Recalcule l'échelle et le cadrage du lieu (taille de l'écran, panneau ouvert ou fermé) */
  relayout() {
    if (!this.place || !this.w) return;
    this.flight?.stop();
    this.basePpu = Math.max(5, this.place.fit(this.w, this.h));
    this.camera.ppu = this.basePpu;
    this.camera.inset.x = this.camera.inset.y = 0;
    this.place.layout(this);
    this.camera.target.copy(this.place.target);
    this.invalidate();
  }
  /** Montre un lieu ; le précédent est suspendu, pas détruit. `keep` garde la caméra où elle est (transition) */
  show(place, { keep = false } = {}) {
    if (this.place) { this.scene.remove(this.place.scene); this.fx.remove(this.place.fx); }
    this.place = place;
    if (place) { this.scene.add(place.scene); this.fx.add(place.fx); if (!keep) this.relayout(); }
    this.invalidate();
  }
  frame(now) {
    if (!this.running) return;
    this.raf = requestAnimationFrame(this.frame);
    const real = now - this.last;
    this.last = now;
    if (this.lost) return;
    const dt = Math.min(real, 100);
    const moving = this.anim.busy;
    this.anim.update(dt);
    if (this.reduced && !this.dirty && !moving) return;
    this.dirty = false;
    if (!this.reduced && !this.flat) this.quality.frame(real);
    const t0 = performance.now();
    if (!this.reduced) this.time += dt / 1000;
    for (const set of [this.place?.updaters, this.updaters]) if (set) for (const fn of [...set]) fn(this.reduced ? 0 : dt, this.time);
    this.draw();
    this.cpu = this.cpu * 0.9 + (performance.now() - t0) * 0.1;
  }
  draw() {
    const { gl, camera: c, lights, pipeline: p, lite } = this;
    gl.info.reset();
    c.update();
    if (this.flat) { this.scene.updateMatrixWorld(); return; }
    shared.uTexel.value.set(((c.cell.x % 4) + 4) % 4, ((c.cell.y % 4) + 4) % 4);
    shared.uPpu.value = c.ppu;
    shared.uTime.value = this.time;
    this.scene.updateMatrixWorld();
    const rig = this.place?.lights || this.empty;
    lights.update(rig, this.time, { lite, calm: this.reduced });
    lights.render(this.scene, rig, { lite });
    gl.setRenderTarget(p.gbuffer);
    gl.clear();
    gl.render(this.scene, c.cam);
    p.render(this.fx, c.cam, { range: c.range, ppu: c.ppu, lite });
    const k = this.px;
    this.canvas.style.transform = `translate3d(${(-OVERSCAN - c.offset.x) * k}px, ${(-OVERSCAN + c.offset.y) * k}px, 0)`;
  }
  /** Point du monde -> pixels CSS dans l'hôte (pour poser un élément du DOM sur un objet) */
  toScreen(v) { const p = this.camera.project(v); return { x: (p.x - OVERSCAN) * this.px, y: (p.y - OVERSCAN) * this.px }; }
  /** Premier objet sous un point de l'hôte, en pixels CSS */
  pick(x, y, objects) {
    const p = new Vector2(((x / this.px + OVERSCAN) / this.w) * 2 - 1, -(((y / this.px + OVERSCAN) / this.h) * 2 - 1));
    const r = new Raycaster();
    r.setFromCamera(p, this.camera.cam);
    return r.intersectObjects(objects, true)[0] || null;
  }
  /** Caméra vers un point et une échelle : l'échelle d'arrivée est entière, donc nette */
  flyTo(target, { ppu = this.camera.ppu, ms = 760 } = {}) {
    const from = this.camera.target.clone(); const p0 = this.camera.ppu; const to = new Vector3().copy(target); const p1 = Math.round(ppu);
    this.flight?.stop();
    this.flight = this.anim.run(ms, (k) => { this.camera.target.lerpVectors(from, to, k); this.camera.ppu = k >= 1 ? p1 : p0 + (p1 - p0) * k; });
    return this.flight;
  }
  stats() { const { render: r } = this.gl.info; return { qualité: this.quality.tier, fps: this.quality.fps && Math.round(this.quality.fps), cpuMs: +this.cpu.toFixed(2), appels: r.calls, triangles: r.triangles, texels: `${this.w}×${this.h}`, ppu: this.camera.ppu }; }
  dispose() {
    this.running = false;
    cancelAnimationFrame(this.raf);
    this.observer.disconnect();
    prefersReduced.removeEventListener('change', this.onPrefers);
    this.place?.dispose();
    this.lights.dispose(); this.pipeline.dispose(); this.gl.dispose();
    this.canvas.remove();
  }
}
export { LAYER };
