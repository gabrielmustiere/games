/* MUTINERIE — interface et accord avec la scène. Le rôle secret est montré une fois, puis caché jusqu'à ce qu'on le demande. */
import { el, button, swap } from '../../ui/components.js';
import { handDock } from '../common/handdock.js';
import { present, marks, logbook, ending, many, ROLE, CARD } from './present.js';
import { MutinerieScene, MAP_AT, KEG, isleAt } from './scene.js';
import { BACK, role as roleCard, mission, isle, hat, anchor } from './faces.js';

export const css = '/games/mutinerie/mutinerie.css';
const pic = (pix, cls, alt = '') => el('img', { class: cls, src: pix.toURL(), alt });

export function create(c) {
  const scene = new MutinerieScene(c.place); let prev = null; let who = null; let ack = false; let shown = false; let picked = []; let target = null; let phaseKey = null; let log = false; let hold = false;
  const route = el('div', { class: 'traversee' }); const sheet = el('section', { class: 'bord panneau', 'aria-label': 'Journal de bord', hidden: true }); const tray = el('div', { class: 'role', role: 'group', 'aria-label': 'Ton rôle' });
  const D = handDock(c, { body: tray, above: [route], reserve: [300, 200], side: (w, h) => (w >= 900 && h >= 480 ? 380 : w >= 700 && h < 480 ? 350 : 0) }); const { head, controls, mine } = D; c.hud.append(sheet);
  const you = (pid) => (pid === c.me ? 'Toi' : c.name(pid)); const names = (l) => l.map(you).join(', ') || '-';
  sheet.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); toggleLog(); } });
  function toggleLog() { log = !log; c.sfx.click(); paint(); (log ? sheet : mine).querySelector('button')?.focus({ preventScroll: true }); }
  const show = (v) => { shown = v; c.sfx.click(); paint(); c.refresh(); };

  const sailor = (x, on) => el('button', { type: 'button', class: 'marin', 'data-marin': x.pid, 'data-k': `m-${x.pid}`, 'aria-pressed': String(x.on), onclick: on }, c.face(x.pid), el('span', { text: you(x.pid) }));
  const toggle = (pid, size) => { if (picked.includes(pid)) picked = picked.filter((x) => x !== pid); else if (picked.length < size) picked = [...picked, pid]; else { c.sfx.error(); c.toast(`Équipage complet : ${many(size, 'marin')}`); return; } c.sfx.click(); paint(); };
  const reveal = (r) => el('div', { class: `panneau revelation ${r.id}` }, pic(roleCard(r.id), 'portrait'), el('div', {}, el('h2', { class: 'titre-role', text: r.title }), el('p', { text: r.goal }), el('p', { class: 'garde-fou', text: 'Personne ne doit voir ton écran.' })), button('C’est noté : cacher mon rôle', () => { ack = true; show(false); }, { kind: 'laiton', 'data-ack': true, 'data-k': 'ack' }));
  const pickPad = (p) => el('div', { class: 'panneau bid-pad' }, el('div', { class: 'marins' }, p.list.map((x) => sailor(x, () => toggle(x.pid, p.size)))), button('Proposer cet équipage', () => c.act({ type: 'propose', crew: picked }), { kind: 'laiton', 'data-propose': true, 'data-k': 'propose', disabled: !p.ok }));
  const accusePad = (a) => el('div', { class: 'panneau bid-pad' }, el('p', { text: 'Qui est la vigie ? Concertez-vous : un seul essai.' }), el('div', { class: 'marins' }, a.list.map((x) => sailor(x, () => { target = target === x.pid ? null : x.pid; c.sfx.click(); paint(); }))), button(target ? `Accuser ${c.name(target)}` : 'Choisis un marin', () => c.act({ type: 'accuse', target }), { kind: 'rouge', 'data-accuse': true, 'data-k': 'accuse', disabled: !a.ok }));
  const crewLine = (k, v) => el('div', { class: 'equipage' }, el('p', { text: v.phase === 'vote' ? `Équipage proposé par ${k.by === c.me ? 'toi' : c.name(k.by)}` : 'En expédition' }), el('ul', {}, k.list.map((pid) => el('li', {}, c.face(pid), el('span', { text: you(pid) })))), k.two && el('p', { class: 'alerte', text: 'Il faut 2 sabotages pour la faire rater' }));
  const votePad = (m, v) => el('div', { class: 'panneau bid-pad' }, crewLine(m.crew, v), m.vote.can && el('div', { class: `rang votes ${m.vote.mine == null ? '' : 'fait'}` }, [[true, 'Pour', 'laiton'], [false, 'Contre', 'rouge']].map(([yes, t, kind]) => button(t, () => c.act({ type: 'vote', yes }), { kind, big: true, 'data-vote': yes ? '1' : '0', 'data-k': `v${yes ? 1 : 0}`, 'aria-pressed': String(m.vote.mine === yes) }))),
    m.vote.can && el('p', { class: m.danger ? 'alerte' : 'discret', text: m.danger ? 'Un refus de plus et les mutins gagnent !' : m.vote.mine == null ? `Refus d’affilée : ${m.refusals}/${m.max}` : 'Tu peux encore changer d’avis' }));
  const missionPad = (m, v) => el('div', { class: 'panneau bid-pad' }, crewLine(m.crew, v), m.play && (m.play.done ? el('p', { class: 'discret', text: shown || m.play.done === 'ok' ? `Tu as joué ${CARD[m.play.done].toLowerCase()}` : 'Tu as joué ta carte' })
    : [el('div', { class: 'rang cartes-mission' }, ['ok', 'sabo'].map((k) => el('button', { type: 'button', class: 'carte-mission', 'data-card': k, 'data-k': `c-${k}`, onclick: () => { if (k === 'sabo' && !v.canSabotage) { c.sfx.error(); c.toast('Seuls les mutins peuvent saboter'); return; } c.act({ type: 'play', card: k }); } }, pic(mission(k), 'portrait'), el('span', { text: CARD[k] })))), el('p', { class: 'discret', text: 'Personne ne saura qui a joué quoi.' })]));
  const lastPad = (l) => el('div', { class: `panneau bid-pad derniere ${l.ok ? 'ok' : 'ko'}` }, el('p', { text: `Expédition ${l.n} : ${names(l.crew)}` }), el('div', { class: 'rang' }, l.cards.map((x) => pic(mission(x), 'portrait petit', CARD[x]))), el('b', { text: l.text }));
  const logSheet = (v) => [el('h2', { text: 'Journal de bord' }), v.history.length ? el('ol', {}, logbook(v).map((h) => el('li', { class: h.state }, el('p', {}, el('b', { text: `Expédition ${h.quest + 1}` }), ` · ${h.captain === c.me ? 'Tu proposes' : `${c.name(h.captain)} propose`} ${names(h.crew)}`), el('p', {}, el('span', { class: 'pour', text: `Pour : ${names(h.yes)}` }), ' · ', el('span', { class: 'contre', text: `Contre : ${names(h.no)}` })), el('p', { class: 'issue', text: h.result })))) : el('p', { text: 'Aucun vote pour l’instant.' }), button('Fermer', toggleLog, { kind: 'nuit', 'data-k': 'fermer' })];

  const info = (p, v) => { const k = marks(v, p, shown && !hold); return [(k.captain || k.crew || k.vote) && el('span', { class: 'insignes' }, k.captain && pic(hat(), 'ico tricorne', 'Capitaine'), k.crew && pic(anchor(), 'ico ancre-equipage', 'Équipage'), k.vote && el('b', { class: k.vote, text: k.vote === 'pour' ? 'Pour' : 'Contre' })), k.role && el('b', { class: `camp ${k.role}`, text: ROLE[k.role].name }), k.accused && el('b', { class: 'contre', text: 'Accusé' }), k.state && p.id !== c.me && el('span', { class: `etat-marin ${p.voted || p.played ? 'pret' : ''}`, text: k.state })].filter(Boolean); };
  function paint() {
    // pendant que les cartes se retournent sur la table, l'interface ne dévoile pas le résultat
    const v = hold ? { ...c.view, results: c.view.results.slice(0, -1), quest: c.view.results.length - 1 } : c.view; const m = present(v, { me: c.me, name: c.name, online: c.online, picked, target });
    head.replaceChildren(el('b', { class: 'titre', text: m.title }), el('span', { class: 'annonces', text: `${many(v.n, 'marin')} · ${many(hold ? v.results.filter((r) => r.ok).length : v.score.ok, 'réussie')} · ${many(hold ? v.results.filter((r) => !r.ok).length : v.score.ko, 'ratée')}` }));
    D.setStatus(hold ? 'On mélange les cartes, puis on les retourne…' : m.status, m.yours && !hold);
    route.replaceChildren(el('ol', { class: 'iles', 'aria-label': 'Les cinq expéditions' }, m.isles.map((x) => el('li', { class: `ile ${x.state}`, 'data-quest': String(x.q), title: `Expédition ${x.q + 1} : ${many(x.size, 'marin')}${x.need > 1 ? ', 2 sabotages pour la faire rater' : ''}` }, pic(isle(x.state), 'vignette'), el('span', { text: x.state === 'ok' ? 'Réussie' : x.state === 'ko' ? `Sabotée ×${x.sabotages}` : many(x.size, 'marin') }), x.need > 1 && x.sabotages == null && el('em', { text: '2 sabotages' })))),
      el('div', { class: `poudre ${m.danger ? 'danger' : ''}` }, el('span', { text: `Refus ${m.refusals}/${m.max}` }), el('span', { class: 'meche', 'aria-hidden': 'true' }, Array.from({ length: m.max }, (_, i) => el('i', { class: i < m.refusals ? 'brulee' : '' }))), el('span', { class: 'discret', text: m.danger ? 'La poudre va sauter !' : 'À 5, la poudre explose' })));
    const asks = m.role && !ack; // le rôle passe avant tout le reste
    swap(controls, asks ? reveal(m.role) : hold ? null : m.pick ? pickPad(m.pick) : m.accuse ? accusePad(m.accuse) : m.vote ? votePad(m, v) : v.phase === 'mission' ? missionPad(m, v) : m.last && lastPad(m.last), !hold && m.late && button(m.late.text, () => c.act({ type: 'afk' }), { kind: 'nuit', 'data-afk': true, 'data-k': 'afk' }));
    tray.hidden = !m.role || asks; if (!tray.hidden) swap(tray, pic(shown ? roleCard(m.role.id) : BACK, 'portrait petit'), el('div', { class: 'texte-role' }, el('b', { class: shown ? `camp ${m.role.id}` : '', text: shown ? m.role.title : 'Ton rôle est caché' }), shown && el('span', { text: m.role.goal })), button(shown ? 'Cacher' : 'Voir mon rôle', () => show(!shown), { kind: 'nuit', 'data-role': true, 'data-k': 'role', 'aria-pressed': String(shown) }));
    mine.hidden = asks || v.phase === 'over'; swap(mine, ...(m.mine ? info({ ...m.mine, role: null }, v) : []), button('Journal', toggleLog, { kind: 'nuit', 'data-k': 'journal', 'aria-expanded': String(log), title: 'Tous les votes depuis le début' }));
    sheet.hidden = !log; if (log) swap(sheet, ...logSheet(v)); return m;
  }

  return {
    update(v, events, { first }) {
      if (who !== c.me) { who = c.me; ack = shown = !!c.demo && (v.history.length > 0 || v.phase !== 'pick' || v.captain === c.me); } // règles en vidéo : le rôle filmé reste lisible
      const key = `${v.phase}:${v.quest}:${v.captain}:${c.me}`; if (key !== phaseKey) { phaseKey = key; picked = []; target = null; } if (c.demo && prev !== v) { picked = []; target = null; log = false; }
      const news = !first && prev && v.results.length > prev.results.length; hold = !!news && v.phase !== 'over' && !c.place.reduced; const done = scene.update(v, { prev, first }); const was = prev; prev = v; const m = paint();
      const ring = () => { if (prev === v) D.yourTurn(key, m.yours, first); };
      if (hold) done.then(() => { if (prev !== v) return; hold = false; const now = paint(); c.refresh(); if (v.results.at(-1).ok) c.sfx.good(); else c.sfx.boom(); D.yourTurn(key, now.yours, false); }); else ring();
      c.place.setTurn(v.phase === 'over' ? v.winners?.[0] ?? null : v.phase === 'accuse' ? null : v.captain);
      c.anchor('carte', MAP_AT.clone().setY(2), [104, 34]); c.anchor('poudre', KEG.clone().setY(2), [30, 26]); c.anchor('navire', isleAt(Math.min(v.quest, 4)), [30, 30]);
      for (const e of events) switch (e.type) {
        case 'propose': c.sfx.whoosh(); c.say(e.pid, 'Voici mon équipage !'); break;
        case 'voted': if (e.pid !== c.me) c.sfx.tick(); break;
        case 'voteResult': if (e.approved) { c.sfx.good(); c.toast(`Équipage accepté : ${e.yes} pour sur ${v.n}`); } else { c.sfx.bad(); c.toast(`Équipage refusé : ${e.yes} pour sur ${v.n}`); if (e.refusals === v.maxRefusals - 1) { c.sfx.alert(); c.toast('Encore un refus et la poudre explose !'); } } break;
        case 'played': c.sfx.card(); break;
        case 'mission': { const say = () => c.toast(`Expédition ${e.quest + 1} ${e.ok ? 'réussie' : 'ratée'} : ${e.sabotages ? many(e.sabotages, 'sabotage') : 'aucun sabotage'}`); if (hold) done.then(say); else say(); break; }
        case 'hunt': c.sfx.alert(); break;
        case 'accuse': c.sfx.thud(); c.toast(`${e.pid === c.me ? 'Tu accuses' : `${c.name(e.pid)} accuse`} ${e.target === c.me ? 'toi' : c.name(e.target)}`); break;
        case 'skipCaptain': c.toast(`${c.name(e.pid)} est hors ligne : ${e.captain === c.me ? 'tu deviens' : `${c.name(e.captain)} devient`} capitaine`); break;
        case 'afk': c.toast(`Choix automatique pour ${e.pids.map(c.name).join(', ')}`); break;
        default:
      }
      if (was && was.refusals < v.refusals && !c.demo) c.sfx.thud();
    },
    tag: (pid) => info(c.view.players.find((x) => x.id === pid), c.view),
    title: (v) => (v.side === 'mutins' ? 'Les mutins gagnent' : 'Les loyaux gagnent'),
    recap: (v) => el('div', { class: 'panneau resultats' }, el('p', { text: ending(v, { me: c.me, name: c.name }) }), el('table', { class: 'results' }, el('thead', {}, el('tr', {}, ['Marin', 'Rôle', 'Issue'].map((t) => el('th', { scope: 'col', text: t })))), el('tbody', {}, v.players.map((p) => el('tr', { class: v.winners.includes(p.id) ? 'juste' : 'perd', 'data-pid': p.id }, el('th', { scope: 'row' }, c.face(p.id), el('span', { text: you(p.id) })), el('td', {}, el('b', { class: `camp ${p.role}`, text: ROLE[p.role].name })), el('td', {}, el('span', { class: 'ecart', text: v.winners.includes(p.id) ? 'Gagne' : 'Perd' }))))))),
    dispose() { scene.dispose(); D.dispose(); sheet.remove(); },
  };
}
