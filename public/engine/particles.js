/* PARTICULES — poussière dans le faisceau (lumière) et confettis (matière). Un grain = un ou deux texels, jamais plus. */
import { BufferGeometry, BufferAttribute, Points } from '../vendor/three.js';
import { C } from './palette.js';
import { material, fxMaterial } from './materials.js';
import { rng } from './rng.js';

export class Dust {
  constructor(engine, { count = 46, radius = 2.9, y0 = 2.2, y1 = 5.8 } = {}) {
    const r = rng('poussiere');
    this.p = Array.from({ length: count }, () => ({ a: r.range(0, 6.28), d: Math.sqrt(r()), y: r(), v: r.range(0.01, 0.035), w: r.range(-0.08, 0.08), f: r.range(0, 6) }));
    const g = this.g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(count * 3), 3));
    g.setAttribute('normal', new BufferAttribute(new Float32Array(count * 3), 3));
    g.setAttribute('uv', new BufferAttribute(new Float32Array(count * 2), 2));
    g.setAttribute('aFx', new BufferAttribute(new Float32Array(count * 3), 3));
    this.points = new Points(g, fxMaterial('void main(){ clipDepth(); o = vec4(vec3(1.,.85,.54)*vFx.x, 0.); }', { points: true }));
    this.points.frustumCulled = false;
    engine.fx.add(this.points);
    engine.onFrame((dt, t) => {
      this.points.visible = !engine.lite;
      if (engine.lite) return;
      const [pos, fx] = [g.attributes.position, g.attributes.aFx];
      this.p.forEach((q, i) => {
        q.y = (q.y + (q.v * dt) / 1000) % 1; q.a += (q.w * dt) / 1000;
        const rad = q.d * radius * (1 - q.y * 0.66);
        pos.setXYZ(i, Math.cos(q.a) * rad, y0 + (y1 - y0) * q.y, Math.sin(q.a) * rad);
        fx.setXYZ(i, (0.22 + 0.2 * Math.sin(t * 0.9 + q.f)) * Math.sin(q.y * Math.PI) * engine.lights.dim, 1, 0);
      });
      pos.needsUpdate = fx.needsUpdate = true;
    });
  }
}

export class Confetti {
  constructor(engine, { count = 150 } = {}) {
    this.engine = engine; this.n = count; this.live = 0; this.list = [];
    const g = this.g = new BufferGeometry();
    const nor = new Float32Array(count * 3); for (let i = 0; i < count; i++) nor[i * 3 + 1] = 1;
    g.setAttribute('position', new BufferAttribute(new Float32Array(count * 3), 3));
    g.setAttribute('normal', new BufferAttribute(nor, 3));
    g.setAttribute('uv', new BufferAttribute(new Float32Array(count * 2), 2));
    g.setAttribute('aMat', new BufferAttribute(new Float32Array(count * 2), 2));
    g.setAttribute('aSize', new BufferAttribute(new Float32Array(count), 1));
    this.points = new Points(g, material({ points: true }));
    this.points.material.uniforms.uLift.value = 1;
    this.points.frustumCulled = false; this.points.visible = false;
    engine.scene.add(this.points);
    engine.onFrame((dt) => this.step(dt / 1000));
  }
  /** Gerbe depuis un point. En mouvement réduit : rien (le texte de victoire suffit). */
  burst(origin, { count = 130, seed = 1, colors = ['rouge', 'laiton', 'lune', 'feuille', 'creme', 'violet'], power = 6 } = {}) {
    if (this.engine.reduced) return;
    const r = rng(seed);
    for (let i = 0; i < count; i++) {
      const a = r.range(0, 6.28); const s = r.range(0.3, 1) * power * 0.5;
      this.list.push({ x: origin.x, y: origin.y, z: origin.z, vx: Math.cos(a) * s, vy: r.range(0.7, 1.25) * power, vz: Math.sin(a) * s, life: r.range(2.2, 3.6), c: C[r.pick(colors)], f: r.range(0, 6), size: r.chance(0.75) ? 2 : 1 });
    }
    this.list = this.list.slice(-this.n);
    this.engine.invalidate();
  }
  step(dt) {
    if (!this.list.length) { this.points.visible = false; return; }
    const { position: pos, aMat, aSize } = this.g.attributes;
    this.list = this.list.filter((p) => p.life > 0);
    this.points.visible = this.list.length > 0;
    this.list.forEach((p, i) => {
      p.life -= dt; p.vy -= 9 * dt; const drag = Math.exp(-dt * (p.vy < 0 ? 2.4 : 0.8)); p.vx *= drag; p.vz *= drag; p.vy *= drag;
      p.x += (p.vx + Math.sin(p.life * 6 + p.f) * 0.5) * dt; p.y = Math.max(0.05, p.y + p.vy * dt); p.z += p.vz * dt;
      pos.setXYZ(i, p.x, p.y, p.z); aMat.setXY(i, p.c, 0); aSize.setX(i, Math.sin(p.life * 12 + p.f) > -0.4 ? p.size : 1);
    });
    this.g.setDrawRange(0, this.list.length);
    pos.needsUpdate = aMat.needsUpdate = aSize.needsUpdate = true;
  }
}
