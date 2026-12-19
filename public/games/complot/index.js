/* COMPLOT — interface et accord avec la scène */
import { el, button, swap } from '../../ui/components.js';
import { inFront } from '../../engine/props/table.js';
import { handDock } from '../common/handdock.js';
import { present, badge, line, ROLE, ACT } from './present.js';
import { ComplotScene, DECK, CLAIM, COUNTER } from './scene.js';
import { face, broken, claim, icon } from './faces.js';

export const css = '/games/complot/complot.css';
const pic = (pix, cls, alt = '') => el('img', { class: cls, src: pix.toURL(), alt });
const soft = (role) => ROLE[role].name.replace('Empoi', 'Empoi\u00ad').replace('Alchi', 'Alchi\u00ad'); // coupure permise si la carte est étroite

export function create(c) {
  const scene = new ComplotScene(c.place); let pick = null; let keep = []; let optionsKey = null; let help = false;
  const journal = el('ol', { class: 'journal papier', 'aria-label': 'Chronique de la cour' }); const sheet = el('section', { class: 'pouvoirs panneau', 'aria-label': 'Aide-mémoire', hidden: true });
  const cards = el('div', { class: 'persos', role: 'group', 'aria-label': 'Tes personnages' });
  const D = handDock(c, { body: cards, above: [journal], reserve: [300, 210], side: (w, h) => (w >= 900 && h >= 480 ? 380 : w >= 700 && h < 480 ? 350 : 0) }); const { head, controls, spoken, mine } = D; c.hud.append(sheet);
  const you = (pid) => (pid === c.me ? 'toi' : c.name(pid)); const tag = (have) => el('span', { class: have ? 'vrai' : 'bluff', text: have ? 'Tu l’as' : 'Bluff' });
  sheet.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); toggle(); } });
  function toggle() { help = !help; c.sfx.click(); paint(); (help ? sheet : mine).querySelector('button')?.focus({ preventScroll: true }); }
  const perso = (role, { lost = false, cls = '', ...props } = {}) => el(props.onclick ? 'button' : 'div', { type: props.onclick ? 'button' : null, class: `perso ${lost ? 'fendue' : ''} ${cls}`, title: ROLE[role].name, ...props }, pic(lost ? broken(role) : face(role), 'portrait'), el('span', { class: 'nom-perso', text: soft(role) }), lost && el('span', { class: 'discret', text: 'Perdue' }));

  function choose(a) { c.sfx.click(); if (a.targets?.length === 1) { c.act({ type: 'action', action: a.id, target: a.targets[0] }); return; } if (a.target) { pick = a.id; paint(); if (!c.demo) controls.querySelector('[data-target]')?.focus(); return; } c.act({ type: 'action', action: a.id }); }
  const actions = (m) => el('div', { class: 'panneau actions-cour' }, m.actions.map((a) => el('button', { type: 'button', class: `action ${a.id === 'revolte' ? 'revolte' : ''}`, 'data-act': a.id, 'data-k': `a-${a.id}`, disabled: !!a.why, onclick: () => choose(a) },
    pic(icon(a.claim || a.id), 'embleme'), el('span', { class: 'dit' }, el('b', { text: a.name }), el('span', { text: a.why || a.effect }), a.claim && el('span', { class: 'qualite' }, `${ROLE[a.claim].name} · `, tag(a.have))))));
  const targets = (m) => el('div', { class: 'panneau bid-pad' }, el('div', { class: 'rang' }, m.aim.targets.map((pid) => button([c.face(pid), c.name(pid), el('span', { class: 'or' }, el('i', { class: 'perle' }), String(c.view.players.find((p) => p.id === pid).gold))], () => { const action = pick; pick = null; c.act({ type: 'action', action, target: pid }); }, { kind: 'rouge', 'data-target': pid, 'data-k': `t-${pid}` }))), button('Annuler', () => { const k = pick; pick = null; c.sfx.click(); paint(); controls.querySelector(`[data-act="${k}"]`)?.focus(); }, { kind: 'nuit', 'data-cancel': true, 'data-k': 'annuler' }));
  const says = (pid, role, text, cls) => el('div', { class: `pretend ${cls}` }, pic(claim(role), 'portrait', ''), el('p', {}, el('b', { text: pid === c.me ? 'Toi' : c.name(pid) }), el('span', { text }), el('b', { class: 'role', text: ROLE[role].name })));
  function decree(m) {
    const d = m.deed; const r = m.react;
    return el('div', { class: 'panneau decret' },
      el('p', { class: 'acte' }, pic(icon(d.claim || d.act.id), 'embleme'), el('b', { text: d.act.name }), el('span', { text: ` de ${you(d.actor)}${d.target ? ` contre ${you(d.target)}` : ''}`.replace(' de toi', ' : toi') })),
      (d.claim || d.block) && el('div', { class: 'pretendus' }, d.claim && says(d.actor, d.claim, d.actor === c.me ? 'te dis' : 'se dit', 'annonce'), d.block && says(d.block.pid, d.block.role, 'contre avec', 'contre')),
      d.answers.length > 0 && el('ul', { class: 'reponses' }, d.answers.map((a) => el('li', { class: a.done ? 'fait' : '', text: a.pid === c.me ? (a.done ? 'Tu laisses passer' : 'À toi de répondre') : `${c.name(a.pid)} ${a.done ? 'laisse passer' : 'réfléchit…'}` }))),
      r && el('div', { class: 'rang' }, r.challenge && button('Contester', () => c.act({ type: 'challenge' }), { kind: 'rouge', 'data-challenge': true, 'data-k': 'challenge', title: `Tu penses que ${c.name(r.challenge.pid)} n’a pas ${ROLE[r.challenge.role].un}. Si c’est faux, tu perds une influence.` }),
        r.block?.map((b) => button([`Contrer : ${ROLE[b.role].name}`, tag(b.have)], () => c.act({ type: 'block', role: b.role }), { kind: 'laiton', 'data-block': b.role, 'data-k': `b-${b.role}` })), button('Laisser passer', () => c.act({ type: 'pass' }), { kind: 'nuit', 'data-pass': true, 'data-k': 'pass' })));
  }
  const flip = (k, need) => { keep = keep.includes(k) ? keep.filter((x) => x !== k) : [...keep.slice(keep.length >= need ? 1 : 0), k]; c.sfx.click(); paint(); };
  const exchange = (x) => el('div', { class: 'panneau echange' }, el('div', { class: 'choix-cartes' }, x.options.map((o) => perso(o.role, { cls: o.on ? 'garde' : '', 'data-keep': String(o.k), 'data-k': `g-${o.k}`, 'aria-pressed': String(o.on), 'aria-label': `Garder : ${ROLE[o.role].name}`, onclick: () => flip(o.k, x.need) }))), button('Garder ces cartes', () => c.act({ type: 'exchange', keep }), { kind: 'laiton', 'data-exchange': true, 'data-k': 'exchange', disabled: !x.ok }));
  const helpSheet = () => [el('table', { class: 'results memento' }, el('thead', {}, el('tr', {}, ['Personnage', 'Pouvoir', 'Contre'].map((t) => el('th', { scope: 'col', text: t })))), el('tbody', {}, Object.entries(ROLE).map(([id, r]) => el('tr', {}, el('th', { scope: 'row' }, pic(icon(id), 'embleme'), el('span', { text: r.name })), el('td', { text: r.act || 'Aucun' }), el('td', { text: r.counter || 'Rien' }))))),
    el('p', { text: 'Sans personnage : revenu +1, collecte +2, révolte (7 or). Tout le monde peut bluffer ; contester à tort coûte une influence.' }), button('Fermer', toggle, { kind: 'nuit', 'data-k': 'fermer' })];

  const info = (p, v) => { const b = badge(v, p, c.me); return [el('span', { class: 'bourse' }, el('span', { class: 'or', role: 'img', 'aria-label': `${p.gold} or` }, el('i', { class: 'perle' }), el('b', { text: String(p.gold) })), el('span', { class: 'cire', role: 'img', 'aria-label': `${p.influence} influence${p.influence > 1 ? 's' : ''}` }, p.cards.map((_, i) => el('i', { class: i < p.influence ? '' : 'perdue' })))), b && el('span', { class: `marque ${b.key}`, text: b.text })].filter(Boolean); };
  function paint() {
    const v = c.view; const m = present(v, { me: c.me, name: c.name, online: c.online, pick, keep }); const who = { me: c.me, name: c.name };
    head.replaceChildren(el('b', { class: 'titre', text: 'La cour' }), el('span', { class: 'annonces', text: `Pioche ${v.deckCount} · en jeu ${m.left}/${v.players.length}` })); D.setStatus(m.status, m.yours);
    swap(controls, m.actions ? actions(m) : m.aim ? targets(m) : m.exchange ? exchange(m.exchange) : m.deed && decree(m), m.late.length > 0 && button(`Jouer pour ${m.late.map(c.name).join(', ')}`, () => c.act({ type: 'afk' }), { kind: 'nuit', 'data-afk': true, 'data-k': 'afk' }));
    const log = v.log.map((e) => line(e, who)).filter(Boolean).reverse(); journal.replaceChildren(...(log.length ? log.slice(0, 9).map((l) => el('li', { class: l.tone, text: l.text })) : [el('li', { class: 'vide', text: 'La partie commence' })])); const last = v.log.at(-1); spoken.textContent = last && !(m.deed && /^(declare|block)$/.test(last.type)) ? log[0]?.text || '' : ''; // le statut dit déjà l'annonce en cours
    cards.hidden = !m.mine; if (m.mine) swap(cards, m.mine.cards.map((x, k) => perso(x.role, { lost: x.revealed, ...(m.lose && !x.revealed ? { cls: 'sacrifier', 'data-lose': String(k), 'data-k': `p-${k}`, 'aria-label': `Révéler : ${ROLE[x.role].name}`, onclick: () => c.act({ type: 'lose', index: k }) } : {}) })));
    mine.hidden = !m.mine; if (m.mine) swap(mine, ...info(m.mine, v), button('Aide', toggle, { kind: 'nuit', 'data-k': 'aide', 'aria-expanded': String(help), title: 'Pouvoirs et contres de chaque personnage' }));
    sheet.hidden = !help; if (help) swap(sheet, ...helpSheet()); return m;
  }

  return {
    update(v, events, { first }) {
      if (v.phase !== 'action' || v.turn !== c.me || c.demo) pick = null; const key = v.options ? v.options.join() : null; if (key !== optionsKey || c.demo) { optionsKey = key; keep = []; }
      const m = paint(); const done = scene.update(v, { me: m.mine ? c.me : null, first }); c.place.setTurn(v.phase === 'lose' ? v.loser : v.phase === 'exchange' ? v.pending.actor : v.pending?.block?.pid ?? v.turn ?? v.winners?.[0] ?? null);
      c.anchor('pioche', DECK.clone().setY(2), [34, 34]); c.anchor('annonce', v.pending ? CLAIM.clone().setY(2) : null, [32, 30]); c.anchor('contre', v.pending?.block ? COUNTER.clone().setY(2) : null, [32, 30]); for (const p of v.players) c.anchor(`cartes-${p.id}`, p.id === c.me ? null : inFront(c.place.seats.get(p.id), 2.3).setY(2), [58, 34]);
      const flash = new Set(); const tell = (e) => { if (/^(challenge|eliminated|afk)$/.test(e.type) || [e.pid, e.target, e.actor].includes(c.me)) c.toast(line(e, { me: c.me, name: c.name }).text); }; // le reste se lit dans la chronique
      for (const e of events) switch (e.type) {
        case 'declare': c.sfx.card(); c.say(e.pid, `${ACT[e.action].name} !`); if (e.target === c.me) c.sfx.alert(); if (e.target) flash.add(e.target); break;
        case 'pass': c.sfx.tick(); break;
        case 'challenge': c.sfx.alert(); c.say(e.pid, 'Je conteste !'); tell(e); flash.add(e.truth ? e.pid : e.target); break;
        case 'block': c.sfx.alert(); c.say(e.pid, 'Je contre !'); flash.add(e.pid); break;
        case 'blocked': c.sfx.thud(); tell(e); break;
        case 'lose': if (e.pid === c.me) c.sfx.bad(); else c.sfx.card(); tell(e); flash.add(e.pid); break;
        case 'eliminated': done.then(() => c.sfx.boom()); tell(e); break;
        case 'gain': c.sfx.token(e.amount); flash.add(e.pid); break;
        case 'steal': c.sfx.token(e.amount); tell(e); flash.add(e.pid); flash.add(e.target); break;
        case 'hit': c.sfx.boom(); break;
        case 'exchange': c.sfx.chime(); tell(e); break;
        case 'afk': tell(e); break;
        default:
      }
      requestAnimationFrame(() => flash.forEach((pid) => c.flash(pid)));
      D.yourTurn(`${v.phase}:${v.turn}:${v.pending?.actor}:${v.pending?.action}:${v.log.length}:${v.players.map((p) => p.gold + p.influence * 20).join()}`, m.yours, first);
    },
    tag: (pid) => info(c.view.players.find((x) => x.id === pid), c.view),
    recap: (v) => el('div', { class: 'panneau resultats' }, el('table', { class: 'results' }, el('thead', {}, el('tr', {}, ['Joueur', 'Personnages', 'Or'].map((t) => el('th', { scope: 'col', text: t })))), el('tbody', {}, [...v.players].sort((a, b) => b.alive - a.alive).map((p) => el('tr', { 'data-pid': p.id }, el('th', { scope: 'row' }, c.face(p.id), el('span', { text: p.id === c.me ? 'Toi' : c.name(p.id) })), el('td', { class: 'cartes-fin' }, p.cards.map((x) => el('span', { class: x.revealed ? 'fendue' : '', text: ROLE[x.role].name }))), el('td', { text: String(p.gold) })))))),
    dispose() { scene.dispose(); D.dispose(); sheet.remove(); },
  };
}
