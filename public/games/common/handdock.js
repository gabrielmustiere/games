/* BAS DE L'ÉCRAN commun aux jeux de cartes : bandeau, commandes, statut, main et résumé du joueur local.
   La place laissée à la table suit la hauteur de tout cela. */
import { el, Hand } from '../../ui/components.js';

/** reserve : hauteur gardée pour les commandes, en pixels, sur tablette puis sur téléphone */
export function handDock(c, { onPlay, label = 'Ta main', above = [], kind = '', body = null, side = false, reserve = [0, 70] }) {
  const head = el('div', { class: 'ardoise manche' });
  const status = el('p', { class: 'statut', role: 'status', 'aria-live': 'polite' });
  const controls = el('div', { class: 'commandes' });
  const spoken = el('p', { class: 'pli-texte' }); // ce qui est sur la table, en toutes lettres : petits écrans et lecteurs d'écran
  const mine = el('div', { class: 'moi', 'aria-label': 'Ton jeu' });
  const hand = body ? null : new Hand({ label, onPlay }); hand?.root.classList.add('hand'); const tray = body || hand.root; // body : autre chose que des cartes (grille de tuiles, papier…)
  const dock = el('div', { class: `dock ${kind} ${side === true ? 'cote' : ''}` }, controls, spoken, status, el('div', { class: 'rang-main' }, mine, tray));
  c.hud.append(head, ...above, dock);
  const size = new ResizeObserver(() => {
    const tall = c.hud.clientHeight > 1000; const small = c.hud.clientWidth < 700; // ce qui prend de la place passe à droite : le plateau du joueur (side: true) sur téléphone couché, ou une colonne de
    // largeur fixe (side: (largeur, hauteur) => pixels), réservée en permanence pour que la table ne bouge pas
    const column = typeof side === 'function' ? side(c.hud.clientWidth, c.hud.clientHeight) : side && !small && c.hud.clientHeight < 480 ? tray.offsetWidth : 0;
    if (column) { c.inset({ top: head.offsetTop + head.offsetHeight + 4, right: column + 8, bottom: status.offsetHeight + (side === true || getComputedStyle(tray).position === 'fixed' ? 8 : tray.offsetHeight) }); return; } const base = status.offsetHeight + tray.offsetHeight + (small ? mine.offsetHeight : 0); const h = c.hud.clientHeight;
    // un élément posé sous le bandeau sur téléphone (missions, défausse…) pousse la table vers le bas
    const low = Math.max(head.offsetTop + head.offsetHeight, ...above.filter((e) => small && e.offsetHeight).map((e) => e.offsetTop + e.offsetHeight));
    c.inset({ top: low + 4, right: 0, bottom: h < 480 ? base * 0.8 : small ? base + (h > 640 ? reserve[1] : 0) : base * 0.86 + (tall ? reserve[0] : 0) });
  });
  for (const e of [c.hud, head, status, tray, mine, ...above]) size.observe(e);
  let turnKey = null;
  return {
    head, status, controls, spoken, mine, hand, dock,
    setStatus(text, yours) { if (status.textContent !== text) status.textContent = text; status.classList.toggle('a-toi', yours); },
    /** À toi : un son, et le clavier arrive sur la bonne commande si rien d'autre n'a le focus. key change à chaque tour.
        cards : une carte jouable passe avant les commandes */
    yourTurn(key, yours, first, { cards = false } = {}) {
      if (yours && key !== turnKey) { if (!first) c.sfx.turn(); if (!c.demo && document.activeElement === document.body) ((cards && tray.querySelector('button:not([aria-disabled])')) || controls.querySelector('button:not(:disabled)') || tray.querySelector('button:not([aria-disabled])') || tray.querySelector('button'))?.focus({ preventScroll: true }); }
      turnKey = key;
    },
    dispose() { size.disconnect(); for (const e of [head, ...above, dock]) e.remove(); },
  };
}
