/* LAMPE suspendue : abat-jour, ampoule, faisceau. C'est la lumière clé : elle s'incline vers le joueur actif. */
import { Group, Vector3, Color } from '../../vendor/three.js';
import { C, HEX } from '../palette.js';
import { build } from '../build.js';
import { fxMaterial } from '../materials.js';
import { Mesh } from '../../vendor/three.js';
import { TABLE_H } from './table.js';

export class Lamp {
  constructor(engine, { height = 5.3, reach = 3.5, teinte = 'feutre2' } = {}) {
    this.engine = engine;
    this.y = TABLE_H + height;
    this.group = new Group(); // pivot au plafond
    this.group.position.set(0, this.y + 6, 0);
    const shade = build((b) => {
      b.at(0, -6, 0, {}, () => {
        b.cyl(0, 0.62, 0, 0.035, 0.035, 6, 4, C.bois0, { open: true });
        b.cyl(0, 0.5, 0, 0.2, 0.12, 0.2, 8, C.laiton);
        // verre teinté éclairé de l'intérieur : plus clair vers le bas
        b.glow(0.14, () => b.cyl(0, 0.36, 0, 0.55, 0.22, 0.2, 12, C.feutre1, { open: true }));
        b.glow(0.2, () => b.cyl(0, 0.14, 0, 0.9, 0.55, 0.22, 12, C[teinte], { open: true }));
        b.glow(0.2, () => b.cyl(0, 0, 0, 1.12, 0.9, 0.14, 12, C.feuille, { open: true }));
        b.glow(0.6, () => b.cyl(0, -0.1, 0, 1.12, 1.12, 0.1, 12, C.laiton, { open: true }));
        b.glow(1, () => b.cyl(0, -0.2, 0, 0.94, 0.98, 0.1, 12, C.lueur, { top: C.lueur, bottom: C.creme }));
      });
    }).mesh({ shadow: false });
    this.shade = shade;
    this.group.add(shade);
    const h = height - 0.2;
    const cone = build((b) => b.at(0, -6 - h - 0.2, 0, {}, () => b.cyl(0, 0, 0, reach, 0.95, h, 28, 0, { open: true }))).geometry();
    this.beam = new Mesh(cone, fxMaterial(`uniform float uI; uniform vec3 uC; uniform float uTop, uH; void main(){ clipDepth();
      float e = abs(dot(vN, vec3(.612,.5,.612))); float k = clamp((vW.y-uTop+uH)/uH,0.,1.);
      o = vec4(uC*uI*smoothstep(.0,.8,e)*(.25+.75*k*k)*smoothstep(0.,.25,k), 0.); }`, { uniforms: { uI: { value: 0.1 }, uC: { value: new Color(HEX[C.laiton]) }, uTop: { value: this.y }, uH: { value: h } } }));
    this.beam.material.uniforms.uC.value.setRGB(0.95, 0.72, 0.36);
    this.beam.frustumCulled = false;
    this.beamGroup = new Group();
    this.beamGroup.position.copy(this.group.position);
    this.beamGroup.add(this.beam);
    engine.scene.add(this.group);
    engine.fx.add(this.beamGroup);
    this.lean = new Vector3();
    this.power = 1;
    this.sync();
  }
  sync() {
    const { lean, engine: { lights } } = this;
    for (const g of [this.group, this.beamGroup]) g.rotation.set(-lean.z * 0.022, 0, lean.x * 0.022);
    this.group.updateMatrixWorld(true);
    lights.lamp.pos.set(0, -6.1, 0).applyMatrix4(this.group.matrixWorld);
    lights.lamp.aim.set(lean.x * 0.22, TABLE_H, lean.z * 0.22);
    this.shade.material.uniforms.uPower.value = this.power * lights.dim;
    this.beam.material.uniforms.uI.value = 0.13 * this.power * lights.dim;
  }
  /** Incline la lampe vers un point de la salle (null = au centre) */
  aimAt(p, ms = 700) {
    const from = this.lean.clone(); const to = p ? new Vector3(p.x, 0, p.z).clampLength(0, 4) : new Vector3();
    this.move?.stop();
    this.move = this.engine.anim.run(ms, (k) => { this.lean.lerpVectors(from, to, k); this.sync(); });
    return this.move;
  }
  /** Suspense : baisse la lumière (0 = noir, 1 = normal) */
  dimTo(v, ms = 500) {
    const { lights } = this.engine; const from = lights.dim;
    this.dimming?.stop();
    this.dimming = this.engine.anim.run(ms, (k) => { lights.dim = from + (v - from) * k; this.sync(); });
    return this.dimming;
  }
}
