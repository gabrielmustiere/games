/* CAMÉRA isométrique 2:1 — yaw 45°, élévation 30° (sin 30° = ½ : une diagonale du sol avance de 2 texels pour 1).
   Elle est calée sur la grille de texels ; le reste, plus petit qu'un texel, est rendu par un décalage du canvas. */
import { OrthographicCamera, Vector3, Matrix4 } from '../vendor/three.js';

const c30 = Math.cos(Math.PI / 6); const s45 = Math.SQRT1_2;
export const DIR = new Vector3(c30 * s45, 0.5, c30 * s45); // de la cible vers la caméra
export const RIGHT = new Vector3(s45, 0, -s45);
export const UP = new Vector3(-0.5 * s45, c30, -0.5 * s45);
const DIST = 60; const NEAR = 10; const FAR = 110;

export class IsoCamera {
  constructor() {
    this.cam = new OrthographicCamera(-1, 1, 1, -1, NEAR, FAR);
    this.cam.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(RIGHT, UP, DIR));
    this.range = FAR - NEAR;
    this.target = new Vector3(); // point du monde au centre de la zone libre
    this.ppu = 28; // texels par unité de monde (entier au repos)
    this.inset = { x: 0, y: 0 }; // décalage du centre, en texels (place prise par l'interface)
    this.snapped = new Vector3();
    this.offset = { x: 0, y: 0 }; // reste sous le texel
    this.cell = { x: 0, y: 0 };
  }
  setSize(w, h) { this.w = w; this.h = h; }
  update() {
    const { ppu } = this;
    const a = this.target.dot(RIGHT) * ppu - this.inset.x;
    const b = this.target.dot(UP) * ppu - this.inset.y;
    const ia = Math.round(a); const ib = Math.round(b);
    this.offset.x = a - ia; this.offset.y = b - ib;
    this.cell.x = ia; this.cell.y = ib;
    this.snapped.copy(this.target).addScaledVector(RIGHT, (ia - this.target.dot(RIGHT) * ppu) / ppu).addScaledVector(UP, (ib - this.target.dot(UP) * ppu) / ppu);
    const c = this.cam;
    c.position.copy(this.snapped).addScaledVector(DIR, DIST);
    // bornes entières de part et d'autre du centre : la grille de texels ne bouge pas quand la taille est impaire
    const L = Math.floor(this.w / 2); const B = Math.floor(this.h / 2);
    c.left = -L / ppu; c.right = (this.w - L) / ppu; c.bottom = -B / ppu; c.top = (this.h - B) / ppu;
    c.updateProjectionMatrix();
    c.updateMatrixWorld(true);
  }
  /** Point du monde -> texels depuis le coin haut gauche du canvas */
  project(v) {
    const L = Math.floor(this.w / 2); const B = Math.floor(this.h / 2);
    return { x: v.dot(RIGHT) * this.ppu - this.cell.x + L, y: this.h - (v.dot(UP) * this.ppu - this.cell.y + B) };
  }
  /** Cale une position sur la grille de texels (objets en mouvement) */
  snap(v) {
    const a = v.dot(RIGHT) * this.ppu; const b = v.dot(UP) * this.ppu;
    return v.addScaledVector(RIGHT, (Math.round(a) - a) / this.ppu).addScaledVector(UP, (Math.round(b) - b) / this.ppu);
  }
}
