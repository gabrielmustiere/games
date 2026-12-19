/* MATIÈRES — une seule matière pour tous les objets. Elle n'écrit pas une couleur mais un « g-buffer » :
     R = couleur de palette, G = marche de lumière (+8 lumière froide, +16 source lumineuse), BA = normale.
   La couleur finale, les contours et le bloom sont calculés ensuite (post/). */
import { ShaderMaterial, GLSL3, Vector2, Vector3, Matrix4, AdditiveBlending, DoubleSide, FrontSide, NoBlending, CustomBlending, OneFactor } from '../vendor/three.js';

export const MAX_POINTS = 16;

// Uniformes partagés par toutes les matières : le moteur les met à jour une fois par image
export const shared = {
  uLampPos: { value: new Vector3(0, 7, 0) }, uLampDir: { value: new Vector3(0, -1, 0) }, uLampCone: { value: new Vector2(0.45, 0.8) },
  uLampI: { value: 1 }, uLampRange: { value: 7 }, uLampMat: { value: new Matrix4() }, uLampMap: { value: null }, uLampTexel: { value: 1 / 1024 },
  uMoonDir: { value: new Vector3(1, -1, 0.4).normalize() }, uMoonI: { value: 0.8 }, uRimI: { value: 0.22 },
  uMoonMat: { value: new Matrix4() }, uMoonMap: { value: null }, uMoonOn: { value: 1 },
  uAmbient: { value: 0.2 }, uBounce: { value: 0.3 }, uDim: { value: 1 },
  uPointN: { value: 0 }, uPointPos: { value: Array.from({ length: MAX_POINTS }, () => new Vector3()) },
  uPointK: { value: Array.from({ length: MAX_POINTS }, () => new Vector2()) }, // x = intensité, y = portée
  uTexel: { value: new Vector2() }, // décalage de la trame : elle colle au décor quand la caméra glisse
  uTime: { value: 0 }, uDepth: { value: null }, uPpu: { value: 28 },
};

export const BAYER = `
float bayer(vec2 p){ ivec2 q = ivec2(p) & 3; int i = q.x + q.y*4;
  const float m[16] = float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
  return (m[i]+.5)/16.; }`;

const VERT = `
attribute vec2 aMat; // x = couleur de palette (255 = texture), y = force d'émission
out vec3 vN; out vec3 vW; out vec2 vUv2; flat out vec2 vMat;
#ifdef POINTS
uniform float uPpu;
attribute float aSize;
#endif
void main(){
  mat4 m = modelMatrix;
  #ifdef USE_INSTANCING
  m = m * instanceMatrix;
  #endif
  vec4 w = m * vec4(position, 1.);
  vW = w.xyz; vUv2 = uv; vMat = aMat;
  vN = normalize(mat3(m) * normal);
  gl_Position = projectionMatrix * viewMatrix * w;
  #ifdef POINTS
  gl_PointSize = aSize;
  #endif
}`;

const FRAG = `
precision highp float; precision highp sampler2D;
in vec3 vN; in vec3 vW; in vec2 vUv2; flat in vec2 vMat;
layout(location=0) out vec4 outG;
uniform sampler2D uMap; uniform float uGlow, uPower, uLift, uFloor, uDim;
uniform vec3 uLampPos, uLampDir, uMoonDir; uniform vec2 uLampCone, uTexel;
uniform float uBounce, uLampI, uLampRange, uLampTexel, uMoonI, uRimI, uMoonOn, uAmbient;
uniform mat4 uLampMat, uMoonMat; uniform sampler2D uLampMap, uMoonMap;
uniform int uPointN; uniform vec3 uPointPos[${MAX_POINTS}]; uniform vec2 uPointK[${MAX_POINTS}];
${BAYER}
float shade(sampler2D map, mat4 mat, vec3 p, float bias, float t, float outside){
  vec4 c = mat * vec4(p,1.); vec3 q = c.xyz/c.w*.5+.5;
  if(c.w<=0. || q.x<=0.||q.y<=0.||q.x>=1.||q.y>=1.||q.z>=1.) return outside;
  float s=0.;
  for(int i=0;i<4;i++){ vec2 o = vec2(i&1, i>>1)-.5; s += step(q.z-bias, texture(map, q.xy+o*t).r); }
  return s*.25;
}
void main(){
  float idx = vMat.x;
  if(idx>254.5){ idx = floor(texture(uMap, vUv2).r*255.+.5); if(idx>254.5) discard; }
  vec3 n = normalize(vN); if(!gl_FrontFacing) n = -n;
  float level, cool = 0., bloom = 0.;
  if(vMat.y*uPower > .05){ level = 3.5 + vMat.y*uPower*2.; bloom = 1.; }
  else {
    vec3 toL = uLampPos - vW; float d = length(toL); vec3 l = toL/d;
    float cone = smoothstep(uLampCone.x, uLampCone.y, dot(-l, uLampDir));
    float att = uLampI / (1. + d*d/(uLampRange*uLampRange));
    float W = att * cone * (.1 + .9*max(dot(n,l),0.));
    if(W > .01) W *= shade(uLampMap, uLampMat, vW + n*.05, .0006, uLampTexel, 1.);
    // rebond : la table éclairée renvoie un peu de chaleur autour d'elle, même dans l'ombre et de dos
    W += uBounce * uLampI * smoothstep(9.5, 2., length(vW.xz - uLampPos.xz)) * (.55 + .45*dot(n, vec3(.612,.5,.612)));
    for(int i=0;i<uPointN;i++){
      vec3 v = uPointPos[i]-vW; float r = length(v)/uPointK[i].y;
      if(r<1.){ float f = 1.-r*r; W += uPointK[i].x * f*f * (.35+.65*max(dot(n,normalize(v)),0.)); }
    }
    float md = max(dot(n,-uMoonDir),0.);
    float M = uAmbient*(.7+.3*dot(n, vec3(.612,.5,.612))) + uRimI*md;
    if(uMoonOn>.5 && md>.01) M += uMoonI*md*shade(uMoonMap, uMoonMat, vW + n*.05, .002, 1./1024., 0.);
    float b = bayer(gl_FragCoord.xy + uTexel);
    cool = step(W + (b-.5)*.06, M);
    // la plus forte des deux lumières domine ; l'autre ne fait que l'adoucir
    level = .8 + (max(W,M) + .35*min(W,M))*3.8 + uGlow;
    level = floor(level + .5 + (b-.5)*.4);
    float low = floor(uFloor*mix(.7,1.,min(uDim,1.)) + .5);
    if(uFloor > 0. && level <= low){ level = low; cool = 0.; } // personnages : toujours lisibles
  }
  level = clamp(level + uLift, 0., 6.);
  vec2 e = n.xz/(abs(n.x)+abs(n.y)+abs(n.z)); // toutes les normales visibles regardent la caméra : x et z suffisent
  outG = vec4(idx, floor(level) + cool*8. + bloom*16., floor((e*.5+.5)*255.+.5))/255.;
}`;

/** Matière d'un objet. `map` : Pixmap (texture) ; `glow` : marches ajoutées (survol) ; `power` : allumage des sources ;
    `floor` : marche minimale (personnages) */
export function material({ map = null, double = false, points = false, floor = 0 } = {}) {
  const m = new ShaderMaterial({
    glslVersion: GLSL3, vertexShader: VERT, fragmentShader: FRAG, side: double ? DoubleSide : FrontSide, blending: NoBlending,
    defines: points ? { POINTS: '' } : {},
    uniforms: { ...shared, uMap: { value: map }, uGlow: { value: 0 }, uPower: { value: 1 }, uLift: { value: 0 }, uFloor: { value: floor } },
  });
  return m;
}

/** Surface qui porte une information (pupitre, écran) : sa couleur est celle de la palette, à l'ombre comme sous la lampe */
export function steady(mesh) { const u = mesh.material.uniforms; u.uGlow.value = -20; u.uFloor.value = 4; return mesh; }

/** Profondeur seule, pour les ombres portées */
export const depthMaterial = () => new ShaderMaterial({
  glslVersion: GLSL3, side: DoubleSide, blending: NoBlending,
  vertexShader: `void main(){ mat4 m = modelMatrix;
    #ifdef USE_INSTANCING
    m = m*instanceMatrix;
    #endif
    gl_Position = projectionMatrix*viewMatrix*m*vec4(position,1.); }`,
  fragmentShader: 'precision highp float; layout(location=0) out vec4 o; void main(){ o = vec4(1.); }',
});

/* Lumières dans l'air (faisceau, halo, poussière) : ajoutées à l'image résolue, masquées par la profondeur de la scène */
const FX_HEAD = `precision highp float; precision highp sampler2D; layout(location=0) out vec4 o; uniform sampler2D uDepth; uniform float uTime;
void clipDepth(){ if(gl_FragCoord.z > texelFetch(uDepth, ivec2(gl_FragCoord.xy), 0).r) discard; }`;
export function fxMaterial(fragment, { uniforms = {}, points = false } = {}) {
  return new ShaderMaterial({
    glslVersion: GLSL3, side: DoubleSide, transparent: true, depthTest: false, depthWrite: false,
    blending: CustomBlending, blendSrc: OneFactor, blendDst: OneFactor,
    vertexShader: `out vec2 vUv2; out vec3 vN; out vec3 vW; ${points ? 'attribute vec3 aFx; out vec3 vFx;' : ''}
      void main(){ vUv2 = uv; vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; vN = normalize(mat3(modelMatrix)*normal);
      gl_Position = projectionMatrix*viewMatrix*w; ${points ? 'vFx = aFx; gl_PointSize = aFx.y;' : ''} }`,
    fragmentShader: `${FX_HEAD} in vec2 vUv2; in vec3 vN; in vec3 vW; ${points ? 'in vec3 vFx;' : ''} ${fragment}`,
    uniforms: { uDepth: shared.uDepth, uTime: shared.uTime, ...uniforms },
  });
}
export { AdditiveBlending };
