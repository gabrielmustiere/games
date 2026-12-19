/* PARTIE EN COURS — le cadre commun à tous les jeux : qui est assis où, étiquettes des joueurs, bulles, fin de partie.
   Un jeu (public/games/<id>/index.js) exporte `create(c)` et renvoie :
     update(view, events, { first })  met la table et l'interface en accord avec l'état ; `first` : sans animation
     tag(pid)                         contenu de l'étiquette d'un joueur (éléments du DOM)
     recap(view)                      récapitulatif de fin de partie, facultatif
     title(view)                      titre de fin de partie, facultatif (jeux d'équipe)
     dispose()
   c : { place, hud, me, view, seated, seats, name, look, online, act, sfx, toast, say, anchor, inset, store, refresh (étiquettes), demo } */
import { Vector3 } from '../vendor/three.js';
import { el, button, pin } from '../ui/components.js';
import { portrait } from '../engine/props/avatar.js';
import { lookOf, me, sfx, store, toast } from './core.js';

export class Match {
  /** on : { act(action), again(), lobby() } ; demo : lecteur de règles (identité imposée, aucun appel au serveur) */
  constructor(root, { place, module, on, demo = null }) {
    this.place = place; this.on = on; this.demo = demo;
    this.hud = el('div', { class: 'partie' });
    this.layer = el('div', { class: 'etiquettes' });
    this.hud.append(this.layer); root.append(this.hud);
    this.want = { top: 56, right: 0, bottom: 0 }; this.anchors = new Map(); this.bubbles = new Map();
    const self = this;
    this.c = {
      place, hud: this.hud, demo: !!demo, sfx: demo ? silent : sfx, toast: demo ? demo.toast : toast,
      get view() { return self.state.match.view; }, get me() { return self.me; }, get seated() { return self.state.match.seats.includes(self.me); },
      get seats() { return self.order; },
      name: (pid) => this.player(pid)?.name || 'Quelqu’un', look: (pid) => lookOf(this.player(pid) || { id: pid }), online: (pid) => this.player(pid)?.online !== false,
      face: (pid) => el('img', { class: 'visage', src: portrait(this.c.look(pid)).toURL(), alt: '' }),
      act: (a) => on.act(a), say: (pid, text) => this.say(pid, text), flash: (pid) => this.flash(pid), anchor: (name, point, size) => this.anchor(name, point, size),
      store, refresh: () => this.tags(),
      inset: (i) => { this.want = { ...this.want, ...i }; this.inset(); },
    };
    this.onResize = () => this.inset(); this.size = new ResizeObserver(this.onResize); this.size.observe(this.hud);
    this.game = module.create(this.c);
    place.showProps(false, { instant: !!demo });
  }
  get me() { return this.demo ? this.demo.me() : me.pid; }
  player(pid) { return this.state?.players.find((p) => p.id === pid); }
  /** Place prise par l'interface du jeu, plus celle qui entoure le cadre (lecteur de règles) */
  inset() { const r = this.hud.getBoundingClientRect(); if (!r.width) return; this.hud.style.setProperty('--cote', `${this.want.right}px`); this.hud.classList.toggle('colonne', this.want.right > 0); document.body.style.setProperty('--messages-haut', `${r.top + this.want.top}px`); this.place.setInsets({ left: r.left, right: innerWidth - r.right + this.want.right, top: r.top + this.want.top, bottom: innerHeight - r.bottom + this.want.bottom }); }

  update(state, events = [], { first = false } = {}) {
    this.state = state; const m = state.match;
    const i = m.seats.indexOf(this.me);
    this.order = i < 0 ? m.seats : [...m.seats.slice(i), ...m.seats.slice(0, i)]; // le joueur local en bas
    this.place.setSeats(this.order.map((id) => ({ id, look: this.c.look(id), online: this.c.online(id) })));
    this.game.update(m.view, events, { first });
    this.tags(); this.over(m, first);
  }
  tags() {
    // le joueur local n'a pas d'étiquette : ses chiffres sont près de sa main. Un spectateur voit tout le monde.
    this.place.setTags(this.layer, this.order.filter((id) => id !== this.me), {
      make: (pid) => el('div', { class: 'etiquette-joueur', 'data-pid': pid }),
      fill: (e, pid) => { e.classList.toggle('actif', this.place.turn === pid); e.classList.toggle('absent', !this.c.online(pid)); e.replaceChildren(el('b', { class: 'nom', text: this.c.name(pid) }), ...[!this.c.online(pid) && el('span', { class: 'etat', text: 'Hors ligne' }), ...(this.game.tag?.(pid) || [])].filter(Boolean)); },
    });
  }
  /** Attire l'œil sur l'étiquette d'un joueur : son contenu vient de changer */
  flash(pid) { const e = this.place.tags.get(pid)?.el; if (!e) return; e.classList.remove('eclat'); void e.offsetWidth; e.classList.add('eclat'); }
  /** Ce que dit un joueur : une bulle devant lui, le temps de la lire, sans cacher son visage */
  say(pid, text) {
    const s = this.place.seats.get(pid); if (!s || pid === this.me) return;
    this.bubbles.get(pid)?.();
    const b = el('div', { class: 'bulle-dite' }, el('span', { class: 'papier', text }));
    this.layer.append(b);
    const off = pin(this.place, b, s.pos.clone().setY(1.75));
    const end = () => { off(); b.remove(); clearTimeout(t); if (this.bubbles.get(pid) === end) this.bubbles.delete(pid); };
    const t = setTimeout(end, 1900);
    this.bubbles.set(pid, end);
  }
  /** Repère invisible posé sur un objet de la scène : le lecteur de règles peut le montrer du doigt. null : retiré */
  anchor(name, point, [w, h] = [34, 24]) {
    let a = this.anchors.get(name);
    if (!point) { if (a) { a.off(); a.el.remove(); this.anchors.delete(name); } return; }
    if (!a) { a = { el: el('i', { class: 'ancre', 'data-a': name }), at: new Vector3() }; this.layer.append(a.el); a.off = pin(this.place, a.el, a.at); this.anchors.set(name, a); }
    a.at.copy(point); a.el.style.width = `calc(var(--px) * ${w})`; a.el.style.height = `calc(var(--px) * ${h})`;
    this.place.invalidate();
  }
  over(m, first) {
    if (!m.over) { this.end?.remove(); this.end = null; this.ended = false; return; }
    if (this.ended) return; this.ended = true;
    const winners = m.view.winners || []; const mine = winners.includes(this.me); const { c } = this;
    const names = winners.map((w) => (w === this.me ? 'Toi' : c.name(w)));
    const title = this.game.title?.(m.view) ?? (mine ? (winners.length > 1 ? 'Victoire partagée !' : 'Victoire !') : winners.length === 1 ? `${names[0]} gagne` : winners.length ? 'Ils gagnent !' : 'Fin de partie');
    const show = () => {
      if (!this.ended || this.gone) return;
      this.end = el('section', { class: 'panneau fin', tabindex: '-1', 'aria-label': 'Fin de partie' }, el('h1', { text: title }),
        winners.length > 0 && el('div', { class: 'gagnants' }, winners.map((w, i) => el('figure', {}, c.face(w), el('figcaption', { text: names[i] })))), this.game.recap?.(m.view),
        !this.demo && el('div', { class: 'actions' }, button('Retour au salon', () => this.on.lobby()), button('Rejouer', () => this.on.again(), { kind: 'laiton', big: true })));
      this.hud.append(this.end); if (!this.demo) this.end.focus({ preventScroll: true });
    };
    if (first) { show(); return; }
    this.place.setTurn(winners[0] ?? null);
    this.place.anim.wait(900).then(() => { if (this.gone) return; if (mine) c.sfx.win(); else c.sfx.good(); this.place.celebrate(m.n); show(); });
  }
  dispose() { this.gone = true; this.size.disconnect(); for (const end of [...this.bubbles.values()]) end(); for (const n of [...this.anchors.keys()]) this.anchor(n, null); this.game.dispose(); this.place.clearTags(); this.place.setTurn(null); this.hud.remove(); }
}
const silent = new Proxy({}, { get: () => () => {} });
