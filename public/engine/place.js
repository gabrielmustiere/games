/* LIEU — un décor complet (salle, table, onboarding) avec ses objets, ses lumières et ses mises à jour. Le moteur n'en
   montre qu'un à la fois : en quitter un suspend tout ce qui y bouge, le libérer rend la mémoire.
   Un lieu se présente comme un petit moteur : les objets de props/ reçoivent un lieu. */
import { Group, Vector3 } from '../vendor/three.js';
import { LightRig } from './lights.js';

export class Place {
  /** fit(w, h) : texels par unité ; layout(engine) : place du centre, zone nette… appelé à chaque changement de taille */
  constructor(engine, { fit = (w, h) => Math.floor(Math.min(w / 15.5, h / 10.2)), layout = () => {}, target = new Vector3(0, 2.35, 0) } = {}) {
    this.engine = engine; this.fit = fit; this.layout = layout;
    this.scene = new Group(); this.fx = new Group();
    this.lights = new LightRig();
    this.updaters = new Set();
    this.target = target;
  }
  get anim() { return this.engine.anim; }
  get camera() { return this.engine.camera; }
  get reduced() { return this.engine.reduced; }
  get lite() { return this.engine.lite; }
  get visible() { return this.engine.place === this; }
  onFrame(fn) { this.updaters.add(fn); return () => this.updaters.delete(fn); }
  invalidate() { this.engine.invalidate(); }
  dispose() {
    if (this.visible) this.engine.show(null);
    this.updaters.clear();
    for (const root of [this.scene, this.fx]) root.traverse((o) => { if (!o.geometry?.userData.shared) o.geometry?.dispose(); o.material?.dispose?.(); });
    this.disposed = true;
  }
}
