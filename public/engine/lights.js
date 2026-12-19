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

/** Réglages de lumière d'un lieu */
export class LightRig {
  constructor() {
    this.lamp = { pos: new Vector3(0, 6.4, 0), aim: new Vector3(0, 2.2, 0), intensity: 1.06, range: 7, cone: [0.26, 0.72] };
    this.moon = { dir: new Vector3(0.78, -0.62, 0.3).normalize(), intensity: 0.75, rim: 0.16, at: new Vector3() }; // at : centre de la zone couverte par son ombre
    this.ambient = 0.275; // lumière diffuse de la nuit
    this.bounce = 0.33; // chaleur renvoyée par la table
    this.dim = 1; // suspense, transitions : baisse la lampe et les points chauds
    this.points = []; // { pos: Vector3, intensity, range, flicker }
  }
  addPoint(p) { const l = { intensity: 0.8, range: 4, flicker: 0, ...p }; this.points.push(l); return l; }
  removePoint(l) { this.points = this.points.filter((x) => x !== l); }
}

export class Lights {
  constructor(gl) {
    this.gl = gl;
    this.depth = depthMaterial();
    this.lampMap = shadowTarget(1024); this.moonMap = shadowTarget(1024);
    this.lampCam = new PerspectiveCamera(130, 1, 0.5, 24);
    this.moonCam = new OrthographicCamera(-13, 13, 13, -13, 1, 60);
    this.lampCam.layers.set(LAYER.shadow);
    this.moonCam.layers.set(LAYER.shadow);
    shared.uLampMap.value = this.lampMap.depthTexture;
    shared.uMoonMap.value = this.moonMap.depthTexture;
  }

  update(rig, time, { lite, calm }) {
    const { lamp, moon } = rig;
    const s = shared;
    s.uLampPos.value.copy(lamp.pos);
    s.uLampDir.value.copy(lamp.aim).sub(lamp.pos).normalize();
    s.uLampCone.value.set(...lamp.cone);
    s.uLampI.value = lamp.intensity * rig.dim;
    s.uLampRange.value = lamp.range;
    s.uMoonDir.value.copy(moon.dir);
    s.uMoonI.value = moon.intensity; s.uRimI.value = moon.rim;
    s.uMoonOn.value = lite ? 0 : 1;
    s.uAmbient.value = rig.ambient; s.uBounce.value = rig.bounce; s.uDim.value = rig.dim;
    const n = Math.min(rig.points.length, MAX_POINTS);
    s.uPointN.value = n;
    for (let i = 0; i < n; i++) {
      const p = rig.points[i];
      // vacillement par paliers, comme une animation dessinée (8 images/s)
      const t = Math.floor(time * 8);
      const f = calm || !p.flicker ? 1 : 1 - p.flicker * (0.5 + 0.5 * Math.sin(t * 2.1 + i * 7) * Math.sin(t * 1.3 + i * 3));
      s.uPointPos.value[i].copy(p.pos);
      s.uPointK.value[i].set(p.intensity * f * rig.dim, p.range);
    }
  }
  render(scene, { lamp, moon, dim }, { lite }) {
    const { gl } = this;
    const bias = new Matrix4(); // la conversion vers 0..1 se fait dans le shader
    scene.overrideMaterial = this.depth;
    if (lamp.intensity * dim > 0.01) {
      const c = this.lampCam;
      c.position.copy(lamp.pos);
      c.up.set(0, 0, 1);
      c.lookAt(lamp.aim);
      c.updateMatrixWorld(true);
      shared.uLampMat.value.copy(bias).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
      gl.setRenderTarget(this.lampMap); gl.clear(); gl.render(scene, c);
    }
    if (!lite && moon.intensity > 0) {
      const c = this.moonCam;
      c.position.copy(moon.at).addScaledVector(moon.dir, -30);
      c.lookAt(moon.at);
      c.updateMatrixWorld(true);
      shared.uMoonMat.value.copy(bias).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
      gl.setRenderTarget(this.moonMap); gl.clear(); gl.render(scene, c);
    }
    scene.overrideMaterial = null;
  }
  dispose() { this.lampMap.dispose(); this.moonMap.dispose(); }
}
