/* PASSES D'IMAGE, dans l'ordre : contours et couleurs -> bloom -> tilt-shift -> retour strict à la palette */
import { BAYER } from '../materials.js';

const HEAD = 'precision highp float; precision highp sampler2D; precision highp sampler3D; layout(location=0) out vec4 o; in vec2 vUv;';
export const QUAD = 'out vec2 vUv; void main(){ vUv = position.xy*.5+.5; gl_Position = vec4(position.xy,0.,1.); }';

/* Contours : un texel posé sur l'objet le plus proche, dans une teinte sombre de SA matière. Les arêtes du dessus
   prennent au contraire une marche de lumière, et les silhouettes hors de la lampe un liseré de lune. */
export const OUTLINE = `${HEAD}
uniform sampler2D tG, tDepth, tPal; uniform float uRange, uOutline, uPpu;
struct S { float idx, lvl, cool, bloom, z; vec3 n; };
S at(ivec2 p){ vec4 g = texelFetch(tG,p,0)*255.; S s; s.idx=floor(g.r+.5); float l=floor(g.g+.5);
  s.bloom=step(15.5,l); l-=s.bloom*16.; s.cool=step(7.5,l); s.lvl=l-s.cool*8.; s.z=texelFetch(tDepth,p,0).r*uRange;
  vec2 e=g.ba/255.*2.-1.; s.n=normalize(vec3(e.x, 1.-abs(e.x)-abs(e.y), e.y)); return s; }
vec3 pal(float i, float l, float c){ return texelFetch(tPal, ivec2(int(i), int(l+c*8.)), 0).rgb; }
void main(){
  ivec2 p = ivec2(gl_FragCoord.xy), m = textureSize(tG,0)-1; S c = at(p);
  float T = .16 + 3.2/uPpu, lvl=c.lvl, cool=c.cool;
  if(uOutline>.5 && c.bloom<.5 && c.z < uRange*.999){
    S u=at(min(p+ivec2(0,1),m)), d=at(max(p-ivec2(0,1),ivec2(0))), l=at(max(p-ivec2(1,0),ivec2(0))), r=at(min(p+ivec2(1,0),m));
    bool eu=u.z-c.z>T, ed=d.z-c.z>T, el=l.z-c.z>T, er=r.z-c.z>T;
    if(eu||ed||el||er){
      if(eu && c.cool>.5 && c.lvl>0.) { lvl=min(c.lvl+2.,5.); }
      else if(eu && c.lvl>=5. ) { lvl=c.lvl; }
      else lvl=max(c.lvl-2.,1.);
    } else if(c.lvl>2.){
      bool crease = c.n.y>.75 && ((d.n.y<.5 && abs(d.z-c.z)<T) || (r.n.y<.5 && abs(r.z-c.z)<T) || (l.n.y<.5 && abs(l.z-c.z)<T));
      if(crease) lvl=min(lvl+1.,6.);
    }
  }
  o = vec4(pal(c.idx,lvl,cool), c.bloom);
}`;

/* Extraction des sources lumineuses, à demi-résolution */
export const BRIGHT = `${HEAD} uniform sampler2D tIn; void main(){ ivec2 p=ivec2(gl_FragCoord.xy)*2; vec3 s=vec3(0.);
  for(int i=0;i<4;i++){ vec4 c=texelFetch(tIn,p+ivec2(i&1,i>>1),0); s+=c.rgb*c.a; } o=vec4(s*.25,1.); }`;
export const BLUR = `${HEAD} uniform sampler2D tIn; uniform vec2 uDir; void main(){ vec3 s=texture(tIn,vUv).rgb*.2;
  for(int i=1;i<=4;i++){ float w=float[5](0.,.17,.12,.07,.04)[i]; s+=(texture(tIn,vUv+uDir*float(i)).rgb+texture(tIn,vUv-uDir*float(i)).rgb)*w; } o=vec4(s,1.); }`;

/* Tilt-shift : net sur une bande horizontale autour de la table, flou progressif au-dessus et en dessous */
const RADIUS = 'uniform float uFocus, uBand, uTilt; float radius(){ return uTilt*smoothstep(uBand, uBand+.32, abs(vUv.y-uFocus)); }';
export const TILT = `${HEAD} uniform sampler2D tIn, tBloom; uniform vec2 uDir; uniform float uBloom; ${RADIUS}
vec3 src(vec2 uv){ vec3 c = texture(tIn,uv).rgb; if(uBloom>0.) { vec3 b=texture(tBloom,uv).rgb*uBloom; c = c + b*(1.-c*.6); } return c; }
void main(){ float r=radius(); vec3 s=src(vUv); if(r>.05){ s*=.36; s+=(src(vUv+uDir*r)+src(vUv-uDir*r))*.22+(src(vUv+uDir*r*2.)+src(vUv-uDir*r*2.))*.1; } o=vec4(s,1.); }`;

/* Palette : une couleur déjà juste reste intacte ; une couleur intermédiaire (bloom, flou) est tramée entre ses voisines */
export const QUANTIZE = `${HEAD} uniform sampler2D tIn; uniform sampler3D tLut; uniform vec2 uTexel; uniform float uQuant, uDither, uFade; ${BAYER}
vec3 q(vec3 c){ return texelFetch(tLut, ivec3(clamp(c*255./8.,0.,31.)), 0).rgb; }
void main(){ vec3 c=texelFetch(tIn,ivec2(gl_FragCoord.xy),0).rgb; c*=uFade;
  if(uQuant>.5){ vec3 a=q(c); float e=length(c-a); float b=bayer(gl_FragCoord.xy+uTexel)-.5; c = e<.02 ? a : q(clamp(c+b*min(e*1.6,uDither),0.,1.)); }
  o=vec4(c,1.); }`;
