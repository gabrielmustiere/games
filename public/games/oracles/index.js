/* ORACLES — interface et accord avec la scène. La grille de mots est faite de boutons, toujours au premier plan. */
import { el, button, swap } from '../../ui/components.js';
import { handDock } from '../common/handdock.js';
import { present, ending, clueProblem, tries, word, cap, many, countLabel, INF, TEAM, COLOR, TEAMS } from './present.js';
import { OraclesScene, tileAt } from './scene.js';
import { emblem, HUE } from './faces.js';

export const css = '/games/oracles/oracles.css';
const ico = (id, ink = HUE[id][0]) => el('img', { class: 'embleme', src: emblem(id, ink).toURL(), alt: '' });
const INK = { sun: 'bois2', moon: 'nuit3', neutral: 'papier0', curse: 'rouge' }; // sur papier

export function create(c) {
  const scene = new OraclesScene(c.place); let prev = null; let count = 1; let turnKey = null; let log = false;
  const grid = el('div', { class: 'grille-mots', role: 'group', 'aria-label': 'Grimoire : 25 mots' }); const journal = el('section', { class: 'indices papier', 'aria-label': 'Indices donnés' }); const sheet = el('section', { class: 'carnet panneau', 'aria-label': 'Indices donnés', hidden: true });
  const D = handDock(c, { body: grid, above: [journal], reserve: [170, 150], side: (w, h) => (w >= 900 && h >= 480 ? 300 : w >= 700 && h < 480 ? 466 : 0) }); const { head, controls, mine } = D; c.hud.append(sheet);
  const you = (pid) => (pid === c.me ? 'Toi' : c.name(pid));
  sheet.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); toggle(); } });
  function toggle() { log = !log; c.sfx.click(); paint(); (log ? sheet : mine).querySelector('button')?.focus({ preventScroll: true }); }
  grid.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 5, ArrowUp: -5 }[e.key]; const i = Number(document.activeElement?.dataset.i); if (!d || !(i >= 0)) return; e.preventDefault(); for (let k = i + d; k >= 0 && k < 25; k += d) { const b = grid.querySelector(`button[data-i="${k}"]`); if (b) { b.focus(); return; } } });

  // le formulaire de l'oracle garde son champ d'un état à l'autre : la saisie n'est jamais perdue
  const input = el('input', { class: 'champ', id: 'indice', maxlength: '24', placeholder: 'Ton indice', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-label': 'Ton indice, un seul mot', 'aria-describedby': 'avis-indice', 'data-k': 'indice' }); const advice = el('p', { class: 'avis', id: 'avis-indice', 'aria-live': 'polite' });
  const send = async () => { if (clueProblem(c.view, input.value) !== null) { c.sfx.error(); return; } if (await c.act({ type: 'clue', word: input.value.trim(), count }) && !c.demo) input.value = ''; };
  const sendBtn = button('Donner l’indice', send, { kind: 'laiton', 'data-send': true, 'data-k': 'send' });
  const counts = el('div', { class: 'nombres', role: 'group', 'aria-label': 'Nombre de mots visés' }, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, INF].map((n) => el('button', { type: 'button', class: 'nombre', 'data-count': String(n), 'data-k': `n${n}`, 'aria-label': n === INF ? 'Sans limite' : many(n, 'mot'), onclick: () => { count = n; c.sfx.click(); judge(); } }, countLabel(n))));
  const form = el('div', { class: 'panneau formulaire' }, el('div', { class: 'ligne-indice' }, input, sendBtn), counts, advice);
  input.addEventListener('input', judge); input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); send(); } });
  function judge() { const p = clueProblem(c.view, input.value); sendBtn.disabled = p !== null; advice.textContent = p || (p === '' ? 'Un seul mot, sans rapport d’écriture avec la grille. 0 ou ∞ : essais illimités.' : `${tries(count)}.`); advice.classList.toggle('refus', !!p); for (const b of counts.children) b.setAttribute('aria-pressed', String(b.dataset.count === String(count))); }

  const tile = (t, still = false, seer = false) => {
    const k = t.open || t.key; const label = `${t.word}${t.open ? `, ${COLOR[t.open]}` : t.key ? `, caché : ${COLOR[t.key]}` : ''}${t.pointed ? `, pointé par ${t.pointed === c.me ? 'toi' : c.name(t.pointed)}` : ''}`;
    const props = { class: `mot ${t.open ? `ouvert ${t.open}` : t.key ? `cle ${t.key}` : ''} ${t.word.length > 8 ? 'long' : ''} ${t.pointed ? 'pointe' : ''}`, 'data-i': String(t.i) }; const body = [el('span', { text: t.word }), t.pointed ? c.face(t.pointed) : k && ico(k, t.open ? HUE[k][seer && !still ? 0 : 1] : INK[k])];
    return t.can && !still ? el('button', { type: 'button', ...props, 'data-k': `w${t.i}`, 'aria-label': `${label}${t.pointed ? ' : révéler' : ''}`, onclick: () => { c.sfx.click(); c.act({ type: 'point', i: t.i }); } }, body) : el('div', { ...props, role: 'img', 'aria-label': label }, body);
  };
  const guild = (g, v) => el('section', { class: `guilde ${g.team}`, 'data-guilde': g.team, 'aria-label': `Guilde ${TEAM[g.team].du}` }, el('h2', {}, ico(g.team), TEAM[g.team].name), el('p', { class: 'discret', text: g.first ? 'Commence, 9 runes' : '8 runes' }),
    el('ul', {}, g.list.map((p) => el('li', { 'data-pid': p.id, class: p.oracle ? 'oracle' : '' }, c.face(p.id), el('span', { class: 'qui', text: you(p.id) }), el('b', { text: p.oracle ? 'Oracle' : 'Mage' })))),
    g.join && button(`Rejoindre ${TEAM[g.team].le}`, () => c.act({ type: 'team', team: g.team }), { kind: 'nuit', 'data-team': g.team, 'data-k': `team-${g.team}` }), g.rise && button('Devenir oracle', () => c.act({ type: 'oracle' }), { kind: 'nuit', 'data-oracle': true, 'data-k': 'oracle' }));
  const lobby = (l, v) => el('div', { class: 'panneau formation' }, el('p', { text: 'L’oracle voit à qui est chaque mot et donne des indices. Les mages devinent.' }), el('div', { class: 'guildes' }, l.guilds.map((g) => guild(g, v))), l.can && button('C’est parti !', () => c.act({ type: 'go' }), { kind: 'laiton', big: true, 'data-go': true, 'data-k': 'go', disabled: !l.ready }));
  const banner = (k, pass) => el('div', { class: `panneau indice ${k.team}` }, el('div', { class: 'annonce-indice' }, ico(k.team), el('b', { class: 'mot-indice', text: k.word }), el('b', { class: 'combien', text: k.count })), el('span', { class: 'essais', text: k.text }), pass && button(pass, () => c.act({ type: 'pass' }), { kind: 'nuit', 'data-pass': true, 'data-k': 'pass' }));
  const clues = (v) => (v.log.length ? el('ol', {}, [...v.log].reverse().map((e) => el('li', {}, ico(e.team, INK[e.team]), el('b', { text: word(e.word) }), ` ${countLabel(e.count)}`, el('span', { class: 'trouves', text: many(e.found, 'trouvé') })))) : el('p', { text: 'Aucun indice pour l’instant.' }));
  const chip = (p, full) => el('span', { class: `rang-guilde ${p.team}` }, el('img', { class: 'embleme', src: emblem(p.team, HUE[p.team][0]).toURL(), alt: full ? '' : `${TEAM[p.team].name},` }), `${p.oracle ? 'Oracle' : 'Mage'}${full ? ` ${TEAM[p.team].du}` : ''}`);

  function paint() {
    const v = c.view; const m = present(v, { me: c.me, name: c.name, online: c.online });
    head.replaceChildren(el('b', { class: 'titre', text: m.title }), m.score ? el('span', { class: 'runes' }, m.score.map((s) => el('span', { class: `reste ${s.team} ${s.turn ? 'joue' : ''}`, 'data-reste': s.team, title: `Runes ${TEAM[s.team].du} à trouver` }, ico(s.team), el('b', { text: String(s.left) }), el('span', { class: 'sur-total', text: ` / ${s.total}` })))) : el('span', { class: 'annonces', text: `${cap(TEAM[v.start].le)} commencera` }));
    D.setStatus(m.status, m.yours); if (m.form) judge();
    swap(controls, m.lobby ? lobby(m.lobby, v) : m.form ? form : m.clue && banner(m.clue, m.pass), ...m.replace.map((t) => button(`Remplacer l’oracle ${TEAM[t].du}, absent`, () => c.act({ type: 'replace', team: t }), { kind: 'rouge', 'data-replace': t, 'data-k': `rep-${t}` })));
    grid.hidden = !m.grid || v.phase === 'over'; grid.classList.toggle('voyante', m.seer); swap(grid, grid.hidden ? [] : m.grid.map((t) => tile(t, false, m.seer)));
    mine.hidden = v.phase === 'over' || v.phase === 'teams'; if (!mine.hidden) swap(mine, m.mine && chip(m.mine, true), button('Indices', toggle, { kind: 'nuit', 'data-k': 'carnet', 'aria-expanded': String(log), title: 'Tous les indices donnés' }));
    journal.hidden = v.phase === 'teams'; if (!journal.hidden) journal.replaceChildren(el('h3', { text: 'Indices donnés' }), clues(v)); sheet.hidden = !log; if (log) swap(sheet, el('h2', { text: 'Indices donnés' }), clues(v), button('Fermer', toggle, { kind: 'nuit', 'data-k': 'fermer' })); return m;
  }

  return {
    update(v, events, { first }) {
      const key = `${v.phase}:${v.turn}:${v.clues}:${c.me}`; if (key !== turnKey) { if (v.phase === 'clue' || c.demo) { input.value = ''; count = 1; } turnKey = key; } if (c.demo && prev !== v) log = false;
      const m = paint(); const done = scene.update(v, { first }); prev = v; c.place.setTurn(v.phase === 'clue' ? v.oracles[v.turn] : v.pointed?.pid ?? v.winners?.[0] ?? null);
      c.anchor('grimoire', v.words ? tileAt(12) : null, [130, 48]);
      for (const e of events) switch (e.type) {
        case 'team': c.sfx.card(); if (e.pid !== c.me) c.toast(`${c.name(e.pid)} rejoint ${TEAM[e.team].le}`); break;
        case 'oracle': c.sfx.chime(); if (e.pid !== c.me) c.toast(`${c.name(e.pid)} devient l’oracle ${TEAM[e.team].du}`); break;
        case 'go': c.sfx.draw(10); c.toast(`Le grimoire s’ouvre : ${TEAM[e.start].le} commence`); break;
        case 'replace': c.sfx.chime(); c.toast(`${you(e.pid)} : nouvel oracle ${TEAM[e.team].du}`); break;
        case 'clue': c.sfx.chime(); c.say(e.pid, `${word(e.word)}, ${countLabel(e.count)}`); break;
        case 'point': c.sfx.tick(); requestAnimationFrame(() => c.flash(e.pid)); break;
        case 'reveal': c.sfx.card(); c.toast(`${word(e.word)} : ${COLOR[e.color]}`); done.then(() => { if (e.color === 'curse') c.sfx.boom(); else if (e.color === e.team) c.sfx.good(); else c.sfx.bad(); }); break;
        case 'endTurn': if (v.turn) c.toast(`Au tour ${TEAM[v.turn].du}`); break;
        default:
      }
      if (m.form && !c.demo && !first && !matchMedia('(pointer: coarse)').matches && (document.activeElement === document.body || grid.contains(document.activeElement))) input.focus({ preventScroll: true });
      D.yourTurn(key, m.yours, first, { cards: m.guess });
    },
    tag: (pid) => { const p = c.view.players.find((x) => x.id === pid); return [chip(p)]; },
    title: (v) => `${cap(TEAM[v.winTeam].le)} gagne`,
    recap: (v) => { const m = present(v, { me: c.me, name: c.name }); return el('div', { class: 'panneau resultats' }, el('p', { text: ending(v) }), el('div', { class: 'grille-mots finale' }, m.grid.map((t) => tile(t, true))), el('p', { class: 'discret', text: TEAMS.map((t) => `${TEAM[t].name} : ${many(v.left[t], 'rune')} à trouver`).join(' · ') })); },
    dispose() { scene.dispose(); D.dispose(); sheet.remove(); },
  };
}
