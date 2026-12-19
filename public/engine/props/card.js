/* CARTE — un objet fin à deux faces, et la même image pour la main dans le DOM */
import { Group, Mesh } from '../../vendor/three.js';
import { C } from '../palette.js';
import { Pixmap, pixmap } from '../pixmap.js';
import { texture } from '../textures.js';
import { Build } from '../build.js';
import { material } from '../materials.js';
import { asMesh } from '../build.js';

export const CARD = { w: 1, h: 1.4, t: 0.035, px: 30, py: 42 };

/** Fond de carte commun : papier, bord, coins rognés */
export function cardBase(paper = C.creme, edge = C.papier1) {
  const p = pixmap(CARD.px, CARD.py, paper).frame(0, 0, CARD.px, CARD.py, edge);
  return p;
}
/** Dos commun : losanges sur fond de couleur, médaillon de laiton */
export function cardBack({ fond = 'vin1', motif = 'vin2', filet = 'laiton' } = {}) {
  const { px: w, py: h } = CARD;
  const p = cardBase(C.creme, C.papier1).rect(2, 2, w - 4, h - 4, C[fond]);
  for (let y = 3; y < h - 3; y++) for (let x = 3; x < w - 3; x++) if ((x + y) % 6 === 0 || (x - y + 60) % 6 === 0) p.set(x, y, C[motif]);
  p.frame(3, 3, w - 6, h - 6, C[filet]);
  // losange de laiton, étiré en hauteur : la table est vue écrasée de moitié
  for (let y = 0; y < 22; y++) { const r = Math.round(5.5 - Math.abs(y - 10.5) / 2); p.rect(15 - r - 1, 10 + y, r * 2 + 2, 1, C[fond]); if (r > 0) p.rect(15 - r, 10 + y, r * 2, 1, C[filet]); if (r > 2) p.rect(15 - r + 2, 10 + y, r * 2 - 4, 1, C[fond]); }
  return p;
}
/** Face chiffrée simple (les jeux dessinent les leurs). Chiffre central haut : il reste lisible vu de biais. */
export function numberFace(n, { encre = 'bois0', accent = 'rouge' } = {}) {
  const s = String(n); const p = cardBase();
  p.frame(2, 2, CARD.px - 4, CARD.py - 4, C[accent]);
  p.rect(3, 3, CARD.px - 6, 3, C[accent]).rect(3, CARD.py - 6, CARD.px - 6, 3, C[accent]);
  return p.textCenter(s, 7, C[encre], { sx: 2, sy: 4 });
}

const sheets = new Map();
let geo = null;
/** Recto et verso côte à côte dans une seule texture */
function sheet(face, back) {
  const key = face; let m = sheets.get(key); if (!m) sheets.set(key, (m = new Map()));
  if (!m.has(back)) m.set(back, new Pixmap(CARD.px * 2, CARD.py).blit(face, 0, 0).blit(back, CARD.px, 0));
  return m.get(back);
}
function geometry() {
  if (geo) return geo;
  const { w, h, t } = CARD; const b = new Build(); const M = 255;
  const [x, z] = [w / 2, h / 2];
  b.quad([-x, t, z], [x, t, z], [x, t, -z], [-x, t, -z], M, [0, 0, 0.5, 1]);
  b.quad([-x, 0, -z], [x, 0, -z], [x, 0, z], [-x, 0, z], M, [0.5, 0, 1, 1]);
  b.quad([-x, 0, z], [x, 0, z], [x, t, z], [-x, t, z], C.papier1);
  b.quad([x, 0, z], [x, 0, -z], [x, t, -z], [x, t, z], C.papier1);
  b.quad([x, 0, -z], [-x, 0, -z], [-x, t, -z], [x, t, -z], C.papier1);
  b.quad([-x, 0, -z], [-x, 0, z], [-x, t, z], [-x, t, -z], C.papier1);
  geo = b.geometry(); geo.userData.shared = true;
  return geo;
}

export class Card {
  constructor(face, back) {
    this.object = new Group(); // posé à plat, recto vers le haut
    this.back = back;
    this.mesh = asMesh(geometry(), material({ map: texture(sheet(face || back, back)) }));
    this.object.add(this.mesh);
  }
  /** Change le recto (carte révélée : pendant le retournement, recto caché) */
  setFace(face) { this.mesh.material.uniforms.uMap.value = texture(sheet(face || this.back, this.back)); }
  glow(v) { this.mesh.material.uniforms.uGlow.value = v; }
  /** Carte battue : une marche plus sombre, elle reste lisible */
  fade(on) { this.mesh.material.uniforms.uLift.value = on ? -1 : 0; }
  dispose() { this.mesh.material.dispose(); } // la géométrie est partagée
}

/** Paquet de n cartes, dos visible */
export function makeDeck(n, back) {
  const g = new Group();
  const h = Math.max(1, n) * CARD.t * 0.7;
  const b = new Build(); const { w, h: d } = CARD;
  const slabs = Math.max(1, Math.round(h / 0.13)); // tranches visibles, une sur deux dans l'ombre
  for (let i = 0; i < slabs; i++) { const o = i % 2 ? 0.02 : 0; b.box(0, (i * h) / slabs, 0, w - o, h / slabs, d - o, i % 2 ? C.papier0 : C.papier1); }
  g.add(b.mesh());
  const top = new Card(back, back);
  top.object.position.y = h;
  g.add(top.object);
  g.userData = { height: h + CARD.t, top };
  return g;
}
export { Mesh };
