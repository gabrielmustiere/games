/* SALON D'ATTENTE — la table choisie, les chaises qui se remplissent, les options et le lancement */
import { el, button, swap } from '../ui/components.js';
import { DURATION } from '../games/registry.js';
import { me, lookOf, playersLabel, plural, sfx } from './core.js';
import { peopleList, voiceBar, invite } from './people.js';

export class Lobby {
  /** on : { option(key, value), game(id), start(), rules(id), profile() } */
  constructor(root, { id, games, place, on }) {
    this.root = root; this.id = id; this.games = games; this.place = place; this.on = on;
    this.tags = el('div', { class: 'etiquettes', 'aria-hidden': 'true' });
    this.body = el('div', { class: 'corps' }); this.foot = el('div', { class: 'pied' }); this.head = el('div', { class: 'tete' });
    this.panel = el('section', { class: 'panneau feuille salon', 'aria-label': 'Salon d’attente', tabindex: '-1' }, this.head, this.body, this.foot);
    root.append(this.tags, this.panel);
    this.size = new ResizeObserver(() => this.inset()); this.size.observe(this.panel); this.onResize = () => this.inset(); addEventListener('resize', this.onResize);
    this.inset();
  }
  inset() {
    const side = innerWidth >= 900 || innerHeight < 520;
    this.place.setInsets(side ? { right: this.panel.offsetWidth + (innerWidth >= 900 ? 12 : 0), bottom: 0, top: innerHeight < 520 ? 20 : 48, left: 0 } : { right: 0, bottom: this.panel.offsetHeight - 12, top: 60, left: 0 });
  }
  update(s) {
    this.state = s;
    const g = this.games.find((x) => x.id === s.game); if (!g) return;
    const here = s.players.filter((p) => p.online); const n = here.length; const enough = n >= g.min; const extra = Math.max(0, n - g.max);
    const opts = s.options[g.id] || {};
    this.place.setGame(g.id);
    // le joueur local en bas, les autres à la suite dans l'ordre d'arrivée
    const i = here.findIndex((p) => p.id === me.pid); const round = i < 0 ? here : [...here.slice(i), ...here.slice(0, i)];
    const sat = round.slice(0, g.max);
    this.place.setSeats(sat.map((p) => ({ id: p.id, look: lookOf(p), online: p.online })), { total: g.max });
    this.place.setTurn(null); this.place.showProps(true);
    this.place.setTags(this.tags, sat.filter((p) => p.id !== me.pid).map((p) => p.id), { make: () => el('div', { class: 'bulle' }, el('span', { class: 'plaque petite' })), fill: (e, pid) => { e.firstChild.textContent = s.players.find((p) => p.id === pid).name; }, height: 3.9 });

    swap(this.head, el('div', {}, el('h1', { text: g.name }), el('p', { class: 'faits', text: `${playersLabel(g)} · ${DURATION[g.id]}` })), button('Changer', () => this.chooser(), { kind: 'nuit', 'data-k': 'changer', 'aria-label': 'Changer de jeu' }));
    const step = (o) => {
      const v = opts[o.key]; const d = o.step || 1; const label = o.labels?.[v] ?? v;
      const b = (dir, name) => button('', () => { sfx.click(); this.on.option(o.key, v + dir * d); }, { kind: `nuit fleche ${dir < 0 ? 'gauche' : ''}`, 'data-k': `${o.key}${dir}`, 'aria-label': `${o.label} : ${name}`, disabled: dir < 0 ? v - d < o.min : v + d > o.max });
      return el('div', { class: 'reglage', role: 'group', 'aria-label': o.label }, el('span', { text: o.label }), b(-1, 'moins'), el('b', { text: String(label) }), b(1, 'plus'));
    };
    swap(this.body, el('p', { text: g.pitch }),
      g.options.length > 0 && el('div', { class: 'reglages' }, g.options.map(step)),
      invite(this.id),
      el('h2', { text: 'Autour de la table' }), peopleList(s, { onProfile: this.on.profile }), voiceBar(s));
    const note = !enough ? `Il manque ${plural(g.min - n, 'joueur')}. Envoie le lien !` : extra ? `${extra === 1 ? 'Le dernier arrivé regardera' : `Les ${extra} derniers arrivés regarderont`} la partie.` : '';
    swap(this.foot, note && el('p', { class: 'note', role: 'status', text: note }), button('Règles', () => this.on.rules(g.id), { 'data-k': 'regles' }), button('Lancer la partie', () => this.on.start(), { kind: 'laiton', big: true, 'data-k': 'lancer', disabled: !enough }));
  }
  chooser() {
    const d = el('dialog', { class: 'panneau choix-jeu', 'aria-labelledby': 'titre-jeux' });
    const n = this.state.players.filter((p) => p.online).length;
    d.append(el('div', { class: 'dialogue' }, el('div', { class: 'tete' }, el('h2', { id: 'titre-jeux', text: 'À quoi joue-t-on ?' }), button('Fermer', () => d.close(), { kind: 'nuit' })),
      el('ul', { class: 'jeux' }, this.games.map((g) => el('li', {}, el('button', { type: 'button', class: 'btn jeu', 'aria-pressed': String(g.id === this.state.game), onclick: () => { d.close(); if (g.id !== this.state.game) this.on.game(g.id); } },
        el('span', { class: 'titre', text: g.name }), el('span', { class: 'faits', text: `${playersLabel(g)} · ${DURATION[g.id]}${n > g.max ? ' · trop nombreux' : n < g.min ? ` · il en manque ${g.min - n}` : ''}` })))))));
    d.addEventListener('close', () => d.remove()); d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
    document.body.append(d); d.showModal(); d.querySelector('[aria-pressed="true"]')?.focus();
  }
  dispose() { this.size.disconnect(); removeEventListener('resize', this.onResize); this.place.clearTags(); this.panel.remove(); this.tags.remove(); }
}
