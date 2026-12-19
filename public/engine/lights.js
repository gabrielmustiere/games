/* LUMIÈRES — une seule logique partout : une lampe chaude (clé, avec ombre), la lune (contre-jour froid, avec ombre),
   des points chauds sans ombre (bougies, autres lampes) et l'ambiance nuit. */
import { PerspectiveCamera, OrthographicCamera, WebGLRenderTarget, DepthTexture, UnsignedIntType, DepthFormat, NearestFilter, Vector3, Matrix4 } from '../vendor/three.js';
import { shared, depthMaterial, MAX_POINTS } from './materials.js';

export const LAYER = { scene: 0, shadow: 1 };
const shadowTarget = (n) => {
  const t = new WebGLRenderTarget(n, n, { minFilter: NearestFilter, magFilter: NearestFilter, generateMipmaps: false });
  t.depthTexture = new DepthTexture(n, n, UnsignedIntType);
  t.depthTexture.format = DepthFormat;
  t.depthTexture.minFilter = t.depthTexture.magFilter = NearestFilter;
  return t;
};
const tmp = new Vector3();

export class Lights {
  constructor(gl) {
    this.gl = gl;
    this.depth = depthMaterial();
    this.lamp = { pos: new Vector3(0, 6.4, 0), aim: new Vector3(0, 2.2, 0), intensity: 1.06, range: 7, cone: [0.26, 0.72], map: shadowTarget(1024), cam: new PerspectiveCamera(130, 1, 0.5, 24) };
    this.moon = { dir: new Vector3(0.78, -0.62, 0.3).normalize(), intensity: 0.75, rim: 0.16, map: shadowTarget(1024), cam: new OrthographicCamera(-13, 13, 13, -13, 1, 60) };
    this.ambient = 0.275; // lumière diffuse de la nuit
    this.bounce = 0.33; // chaleur renvoyée par la table
    this.dim = 1; // suspense : baisse la lampe et les bougies
    this.points = []; // { pos: Vector3, intensity, range, flicker }
    this.lamp.cam.layers.set(LAYER.shadow);
    this.moon.cam.layers.set(LAYER.shadow);
    shared.uLampMap.value = this.lamp.map.depthTexture;
    shared.uMoonMap.value = this.moon.map.depthTexture;
  }
  addPoint(p) { const l = { intensity: 0.8, range: 4, flicker: 0, ...p }; this.points.push(l); return l; }
  removePoint(l) { this.points = this.points.filter((x) => x !== l); }

  update(time, { lite, calm }) {
    const { lamp, moon } = this;
    const s = shared;
    s.uLampPos.value.copy(lamp.pos);
    s.uLampDir.value.copy(lamp.aim).sub(lamp.pos).normalize();
    s.uLampCone.value.set(...lamp.cone);
    s.uLampI.value = lamp.intensity * this.dim;
    s.uLampRange.value = lamp.range;
    s.uMoonDir.value.copy(moon.dir);
    s.uMoonI.value = moon.intensity; s.uRimI.value = moon.rim;
    s.uMoonOn.value = lite ? 0 : 1;
    s.uAmbient.value = this.ambient; s.uBounce.value = this.bounce; s.uDim.value = this.dim;
    const n = Math.min(this.points.length, MAX_POINTS);
    s.uPointN.value = n;
    for (let i = 0; i < n; i++) {
      const p = this.points[i];
      // vacillement par paliers, comme une animation dessinée (8 images/s)
      const t = Math.floor(time * 8);
      const f = calm || !p.flicker ? 1 : 1 - p.flicker * (0.5 + 0.5 * Math.sin(t * 2.1 + i * 7) * Math.sin(t * 1.3 + i * 3));
      s.uPointPos.value[i].copy(p.pos);
      s.uPointK.value[i].set(p.intensity * f * this.dim, p.range);
    }
  }
  render(scene, { lite }) {
    const { gl, lamp, moon } = this;
    const bias = new Matrix4(); // la conversion vers 0..1 se fait dans le shader
    scene.overrideMaterial = this.depth;
    if (lamp.intensity * this.dim > 0.01) {
      const c = lamp.cam;
      c.position.copy(lamp.pos);
      c.up.set(0, 0, 1);
      c.lookAt(lamp.aim);
      c.updateMatrixWorld(true);
      shared.uLampMat.value.copy(bias).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
      gl.setRenderTarget(lamp.map); gl.clear(); gl.render(scene, c);
    }
    if (!lite && moon.intensity > 0) {
      const c = moon.cam;
      c.position.copy(tmp.copy(moon.dir).multiplyScalar(-30));
      c.lookAt(0, 0, 0);
      c.updateMatrixWorld(true);
      shared.uMoonMat.value.copy(bias).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
      gl.setRenderTarget(moon.map); gl.clear(); gl.render(scene, c);
    }
    scene.overrideMaterial = null;
  }
  dispose() { this.lamp.map.dispose(); this.moon.map.dispose(); }
}
