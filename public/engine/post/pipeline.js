/* Enchaînement des passes, toutes à la résolution des texels */
import { WebGLRenderTarget, DepthTexture, NearestFilter, LinearFilter, RGBAFormat, UnsignedByteType, UnsignedIntType, DepthFormat, Scene, Mesh, BufferGeometry, BufferAttribute, ShaderMaterial, GLSL3, OrthographicCamera, Vector2, NoBlending } from '../../vendor/three.js';
import { colormapTexture, lutTexture } from '../textures.js';
import { shared } from '../materials.js';
import * as S from './shaders.js';

const pass = (fragmentShader, uniforms) => new ShaderMaterial({
  glslVersion: GLSL3, vertexShader: S.QUAD, fragmentShader, depthTest: false, depthWrite: false, blending: NoBlending,
  uniforms: Object.fromEntries(Object.entries(uniforms).map(([k, v]) => [k, v && v.value !== undefined ? v : { value: v }])),
});
const target = (filter, depth = false) => new WebGLRenderTarget(4, 4, {
  format: RGBAFormat, type: UnsignedByteType, minFilter: filter, magFilter: filter, depthBuffer: depth, stencilBuffer: false, generateMipmaps: false,
});

export class Pipeline {
  constructor(gl) {
    this.gl = gl;
    /** Réglages, modifiables à tout moment (bac à sable, mode lite) */
    this.opts = { outline: true, bloom: 0.6, tilt: 1.1, focus: 0.5, band: 0.24, quantize: true, dither: 0.1, fade: 1 };
    this.gbuffer = target(NearestFilter, true);
    const d = new DepthTexture(4, 4, UnsignedIntType);
    d.format = DepthFormat; d.minFilter = d.magFilter = NearestFilter;
    this.gbuffer.depthTexture = d;
    this.color = target(LinearFilter); this.tmp = target(LinearFilter); this.out = target(LinearFilter);
    this.b0 = target(LinearFilter); this.b1 = target(LinearFilter);
    this.mOutline = pass(S.OUTLINE, { tG: this.gbuffer.texture, tDepth: d, tPal: colormapTexture(), uRange: 100, uOutline: 1, uPpu: 28 });
    this.mBright = pass(S.BRIGHT, { tIn: this.color.texture });
    this.mBlur = pass(S.BLUR, { tIn: { value: null }, uDir: { value: new Vector2() } });
    this.mTilt = pass(S.TILT, { tIn: { value: null }, tBloom: this.b0.texture, uDir: { value: new Vector2() }, uBloom: 0, uFocus: 0.5, uBand: 0.2, uTilt: 1 });
    this.mQuant = pass(S.QUANTIZE, { tIn: { value: null }, tLut: lutTexture(), uTexel: shared.uTexel, uQuant: 1, uDither: 0.16, uFade: 1 });
    shared.uDepth.value = d;
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    this.quad = new Mesh(g, this.mOutline);
    this.quad.frustumCulled = false;
    this.scene = new Scene();
    this.scene.add(this.quad);
    this.cam = new OrthographicCamera();
  }
  setSize(w, h) {
    this.w = w; this.h = h;
    for (const t of [this.gbuffer, this.color, this.tmp, this.out]) t.setSize(w, h);
    for (const t of [this.b0, this.b1]) t.setSize(Math.ceil(w / 2), Math.ceil(h / 2));
  }
  draw(material, to) { this.quad.material = material; this.gl.setRenderTarget(to); this.gl.render(this.scene, this.cam); }
  render(fxScene, camera, { range, ppu, lite }) {
    const { opts: o } = this;
    const u = (m, k, v) => { m.uniforms[k].value = v; };
    u(this.mOutline, 'uRange', range); u(this.mOutline, 'uPpu', ppu); u(this.mOutline, 'uOutline', o.outline ? 1 : 0);
    this.draw(this.mOutline, this.color);
    if (fxScene.children.length) { this.gl.setRenderTarget(this.color); this.gl.render(fxScene, camera); }
    const bloom = o.bloom;
    if (bloom > 0) {
      this.draw(this.mBright, this.b0);
      for (const k of lite ? [1.2] : [1, 2.2]) {
        u(this.mBlur, 'tIn', this.b0.texture); this.mBlur.uniforms.uDir.value.set((k * 2) / this.w, 0); this.draw(this.mBlur, this.b1);
        u(this.mBlur, 'tIn', this.b1.texture); this.mBlur.uniforms.uDir.value.set(0, (k * 2) / this.h); this.draw(this.mBlur, this.b0);
      }
    }
    const tilt = lite ? 0 : o.tilt;
    u(this.mTilt, 'uFocus', o.focus); u(this.mTilt, 'uBand', o.band); u(this.mTilt, 'uTilt', tilt);
    u(this.mTilt, 'tIn', this.color.texture); u(this.mTilt, 'uBloom', bloom); this.mTilt.uniforms.uDir.value.set(1 / this.w, 0);
    this.draw(this.mTilt, this.tmp);
    let last = this.tmp;
    if (tilt > 0) { u(this.mTilt, 'tIn', this.tmp.texture); u(this.mTilt, 'uBloom', 0); this.mTilt.uniforms.uDir.value.set(0, 1 / this.h); this.draw(this.mTilt, this.out); last = this.out; }
    u(this.mQuant, 'tIn', last.texture); u(this.mQuant, 'uQuant', o.quantize ? 1 : 0); u(this.mQuant, 'uDither', o.dither); u(this.mQuant, 'uFade', o.fade);
    this.draw(this.mQuant, null);
  }
  dispose() { for (const t of [this.gbuffer, this.color, this.tmp, this.out, this.b0, this.b1]) t.dispose(); }
}
