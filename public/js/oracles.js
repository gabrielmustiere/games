/* PIXEL TABLE — interface d'ORACLES (deux guildes de mages, un grimoire de 25 mots) */
import { $, $$, esc, spriteUrl } from './core.js';

const TEAM = { sun: 'SOLEIL', moon: 'LUNE' };
const DU = { sun: 'DU SOLEIL', moon: 'DE LA LUNE' };
const LE = { sun: 'LE SOLEIL', moon: 'LA LUNE' };
const other = (t) => (t === 'sun' ? 'moon' : 'sun');
const INF = 'inf';
const countLabel = (n) => (n === INF ? '∞' : String(n));

const SUN_URL = spriteUrl([
  '....y....',
  '.y..y..y.',
  '..yyyyy..',
  '..yoooy..',
  'yyyoooyyy',
  '..yoooy..',
  '..yyyyy..',
  '.y..y..y.',
  '....y....',
], { y: '#ffcd75', o: '#ef7d57' });

const MOON_URL = spriteUrl([
  '...cccc..',
  '.cccb....',
  '.ccb.....',
  'ccb......',
  'ccb......',
  'ccb......',
  '.ccb.....',
  '.cccb....',
  '...cccc..',
], { c: '#73eff7', b: '#41a6f6' });

const SKULL_URL = spriteUrl([
  '.wwwww.',
  'wwwwwww',
  'wkkwkkw',
  'wkkwkkw',
  'wwwkwww',
  '.wwwww.',
  '.w.w.w.',
], { w: '#f4f4f4', k: '#1a1c2c' });

const ICON = { sun: SUN_URL, moon: MOON_URL, curse: SKULL_URL };
const icon = (t, cls = 'or-ico') => (ICON[t] ? `<img class="${cls}" src="${ICON[t]}" alt="">` : '');

// Même pliage que le serveur : sans accents, Œ -> OE, majuscules, lettres et chiffres seulement
const wfold = (w) => String(w ?? '')
  .replace(/œ/gi, 'OE').replace(/æ/gi, 'AE')
  .normalize('NFD').replace(/[̀-ͯ]/g, '')
  .toUpperCase().replace(/[^A-Z0-9]/g, '');

// État local (survit aux rendus déclenchés par les autres joueurs)
let draft = '';
let count = 1;
let turnKey = null;
let seen = new Set(); // mots déjà affichés révélés (l'animation ne joue qu'une fois)
let autoFocused = null; // le champ indice prend le focus une seule fois par tour

function clueProblem(v, word) {
  const w0 = word.trim();
  if (!w0) return '';
  if (/\s/.test(w0)) return 'UN SEUL MOT, SANS ESPACE';
  if (!/^[\p{L}\p{N}'’-]+$/u.test(w0)) return 'LETTRES SEULEMENT';
  const f = wfold(w0);
  if (f.length < 2) return 'INDICE TROP COURT';
  for (let i = 0; i < 25; i++) {
    if (v.revealed[i]) continue;
    const w = wfold(v.words[i]);
    if (f === w) return `INTERDIT : C’EST UN MOT DE LA GRILLE (${v.words[i]})`;
    if ((w.length >= 3 && f.includes(w)) || (f.length >= 3 && w.includes(f))) return `INTERDIT : TROP PROCHE DE ${v.words[i]}`;
  }
  return null;
}

// ---------------------------------------------------------------------------
// Morceaux d'interface
// ---------------------------------------------------------------------------
function guild(t, v, c) {
  const list = v.players.filter((p) => p.team === t);
  const meP = v.players.find((p) => p.id === c.me);
  const teams = v.phase === 'teams';
  const oracle = v.oracles[t];
  const playing = v.phase === 'clue' || v.phase === 'guess';
  const canReplace = playing && c.seated && oracle && !c.online(oracle) && list.some((p) => p.id !== oracle && c.online(p.id));
  return `<div class="or-guild g-${t} ${v.turn === t ? 'turn' : ''} ${v.winTeam === t ? 'won' : ''}">
    <div class="or-guild-head">${icon(t)}<b>${TEAM[t]}</b>
      <span class="or-runes" title="Runes restantes">${v.phase === 'teams' ? `${list.length} MAGE${list.length > 1 ? 'S' : ''}` : `RUNES ${v.left[t]}/${v.total[t]}`}</span>
      ${v.turn === t ? '<span class="or-turn-tag">À SON TOUR</span>' : ''}
    </div>
    <ul class="or-members">
      ${list.map((p) => `<li class="${p.id === c.me ? 'me' : ''}">${c.chip(p.id)}<span class="or-role ${p.oracle ? 'oracle' : ''}">${p.oracle ? 'ORACLE' : 'MAGE'}</span></li>`).join('') || '<li class="muted tiny">PERSONNE</li>'}
    </ul>
    ${teams && meP ? `<div class="or-guild-actions">
      ${meP.team !== t ? `<button class="btn btn-small ${t === 'sun' ? 'btn-yellow' : 'btn-blue'}" data-team="${t}">REJOINDRE ${LE[t]}</button>` : ''}
      ${meP.team === t && !meP.oracle ? '<button class="btn btn-small btn-dark" data-oracle>DEVENIR ORACLE</button>' : ''}
    </div>` : ''}
    ${canReplace ? `<button class="btn btn-small btn-red" data-replace="${t}" title="L’oracle est hors ligne">REMPLACER L’ORACLE ABSENT</button>` : ''}
  </div>`;
}

function tileHtml(v, i, canGuess, c) {
  const r = v.revealed[i];
  const k = v.key ? v.key[i] : null;
  const pointed = v.pointed && v.pointed.i === i;
  const cls = ['or-word'];
  if (r) cls.push('rev', 'rev-' + r.color, seen.has(i) ? '' : 'fresh');
  else if (k) cls.push('k-' + k);
  if (pointed) cls.push('pointed');
  const clickable = canGuess && !r;
  if (clickable) cls.push('can');
  const word = esc(v.words[i]);
  const mark = r ? icon(r.color, 'or-mark') : k ? icon(k, 'or-mark') : '';
  const who = pointed ? `<img class="avatar or-pointer" src="${c.avatar(v.pointed.pid)}" alt="" title="${esc(c.name(v.pointed.pid))}">` : '';
  const title = clickable ? (pointed ? 'RECLIQUE POUR RÉVÉLER' : 'CLIQUE POUR POINTER') : '';
  const tag = clickable ? 'button' : 'div';
  return `<${tag} class="${cls.join(' ')}" data-i="${i}" ${tag === 'button' ? 'type="button"' : ''} ${title ? `title="${title}"` : ''}>
    <span class="or-text">${word}</span>${mark}${who}${pointed && clickable ? '<span class="or-confirm">RÉVÉLER ?</span>' : ''}
  </${tag}>`;
}

function status(v, c) {
  const meP = v.players.find((p) => p.id === c.me);
  const myTeam = meP?.team;
  switch (v.phase) {
    case 'teams':
      return v.ready
        ? 'GUILDES PRÊTES : APPUYEZ SUR C’EST PARTI !'
        : 'FORMEZ LES GUILDES : AU MOINS 2 MAGES ET UN ORACLE DE CHAQUE CÔTÉ';
    case 'clue': {
      const o = v.oracles[v.turn];
      if (o === c.me) return `ORACLE ${DU[v.turn]} : DONNE UN INDICE`;
      if (myTeam === v.turn) return `TON ORACLE (${c.name(o)}) CHERCHE UN INDICE...`;
      return `L’ORACLE ${DU[v.turn]} (${c.name(o)}) CHERCHE UN INDICE...`;
    }
    case 'guess': {
      const cl = v.clue;
      const left = cl.max == null ? null : cl.max - cl.guesses;
      const goal = cl.count === INF || cl.count === 0
        ? 'ESSAIS ILLIMITÉS'
        : `${cl.count} MOT${cl.count > 1 ? 'S' : ''}, ${left} ESSAI${left > 1 ? 'S' : ''} RESTANT${left > 1 ? 'S' : ''}`;
      if (v.oracles[v.turn] === c.me) return `TES MAGES CHERCHENT (${goal}). PAS UN MOT, ORACLE !`;
      if (myTeam === v.turn) return `${TEAM[v.turn]} : TROUVEZ VOS RUNES (${goal})`;
      return `${LE[v.turn]} CHERCHE SES RUNES (${goal})...`;
    }
    case 'over': {
      const loser = other(v.winTeam);
      return v.reason === 'curse'
        ? `${LE[loser]} A RÉVÉLÉ LE MOT MAUDIT : VICTOIRE ${DU[v.winTeam]} !`
        : `TOUTES LES RUNES ${DU[v.winTeam]} SONT RÉVÉLÉES : VICTOIRE !`;
    }
    default: return '';
  }
}

function clueForm(v) {
  const problem = clueProblem(v, draft);
  const ok = problem === null;
  const counts = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, INF];
  return `<div class="or-form">
    <div class="or-form-row">
      <input id="or-clue" class="input or-input" maxlength="24" placeholder="TON INDICE" autocomplete="off" spellcheck="false" aria-label="Indice d’un seul mot">
      <button class="btn btn-green" data-send ${ok ? '' : 'disabled'}>DONNER L’INDICE</button>
    </div>
    <div class="or-counts" role="group" aria-label="Nombre de mots visés">
      <span class="muted tiny">NOMBRE DE MOTS :</span>
      ${counts.map((n) => `<button class="btn btn-small ${n === count ? 'btn-yellow' : 'btn-dark'}" data-count="${n}" aria-pressed="${n === count}">${countLabel(n)}</button>`).join('')}
    </div>
    <p class="or-hint tiny ${problem ? 'bad' : ''}" id="or-hint">${hintText(problem)}</p>
  </div>`;
}

function hintText(problem) {
  if (problem) return problem;
  if (problem === '') return 'UN SEUL MOT, QUI NE SOIT NI DANS LA GRILLE NI PROCHE D’UN MOT DE LA GRILLE. 0 OU ∞ = ESSAIS ILLIMITÉS.';
  return `TES MAGES AURONT ${count === INF || count === 0 ? 'DES ESSAIS ILLIMITÉS' : `${count + 1} ESSAIS AU PLUS`}.`;
}

function clueBanner(v, c) {
  if (v.phase === 'guess') {
    const cl = v.clue;
    return `<div class="or-clue g-${v.turn}">
      ${icon(v.turn)}<span class="or-clue-word">« ${esc(cl.word)} »</span><span class="or-clue-n">${countLabel(cl.count)}</span>
      <span class="or-clue-meta tiny">${cl.guesses} RÉVÉLÉ${cl.guesses > 1 ? 'S' : ''}${cl.max != null ? ` / ${cl.max} MAX` : ''}</span>
    </div>`;
  }
  if (v.phase === 'clue') {
    return `<div class="or-clue g-${v.turn} waiting">${icon(v.turn)}<span class="tiny">L’ORACLE ${DU[v.turn]} RÉFLÉCHIT<span class="dots">...</span></span></div>`;
  }
  return '';
}

function logHtml(v) {
  if (!v.log.length) return '';
  return `<div class="or-log">
    <span class="muted tiny">INDICES DONNÉS</span>
    <ol>${[...v.log].reverse().map((e) => `<li class="g-${e.team}">${icon(e.team)}<b>${esc(e.word)}</b> ${countLabel(e.count)}<span class="muted"> → ${e.found} TROUVÉ${e.found > 1 ? 'S' : ''}</span></li>`).join('')}</ol>
  </div>`;
}

// ---------------------------------------------------------------------------
// Rendu
// ---------------------------------------------------------------------------
function render(root, c) {
  const v = c.view;
  const meP = v.players.find((p) => p.id === c.me);

  // Préserver la saisie de l'indice (focus, curseur) à travers les rendus
  const prev = $('#or-clue', root);
  const focused = !!prev && document.activeElement === prev;
  const sel = focused ? [prev.selectionStart, prev.selectionEnd] : null;

  // nouveau tour d'indice : on repart d'une saisie vide
  const key = `${v.phase}:${v.turn}:${v.clues}`;
  if (key !== turnKey) {
    if (turnKey !== null && v.phase === 'clue' && v.oracles[v.turn] === c.me) c.sfx.turn();
    if (v.phase === 'clue') { draft = ''; count = 1; }
    turnKey = key;
  }

  const myOracleTurn = v.phase === 'clue' && v.oracles[v.turn] === c.me;
  // un mage qui a remplacé l'oracle a vu la clé : il ne devine plus
  const isGuesser = !!meP && meP.team === v.turn && !meP.oracle && !meP.seer;
  const canGuess = v.phase === 'guess' && isGuesser;
  const guessers = v.players.filter((p) => p.team === v.turn && !p.oracle && !p.seer);
  const allAway = v.phase === 'guess' && guessers.every((p) => !c.online(p.id));
  const canPass = v.phase === 'guess' && ((isGuesser && v.clue.guesses >= 1) || (c.seated && allAway));

  let center;
  if (v.phase === 'teams') {
    center = `<div class="felt or-felt or-lobby">
      <p class="or-intro">CHAQUE GUILDE A SON <b>ORACLE</b> : LUI SEUL VOIT QUELS MOTS SONT SES RUNES.<br>LES AUTRES SONT LES <b>MAGES</b> : ILS DEVINENT À PARTIR DE SES INDICES.</p>
      ${c.seated ? `<button class="btn btn-big btn-green" data-go ${v.ready ? '' : 'disabled'}>C’EST PARTI !</button>` : ''}
    </div>`;
  } else {
    center = `<div class="felt or-felt">
      ${clueBanner(v, c)}
      <div class="or-board ${canGuess ? 'guessing' : ''}">${v.words.map((_, i) => tileHtml(v, i, canGuess, c)).join('')}</div>
    </div>`;
  }

  let controls = '';
  if (myOracleTurn) controls = clueForm(v);
  else if (canGuess) {
    controls = `<p class="muted tiny center">CLIQUE UN MOT POUR LE POINTER (TA GUILDE LE VOIT), PUIS RECLIQUE POUR LE RÉVÉLER.</p>`;
  }
  if (canPass) {
    controls += `<div class="actions-row"><button class="btn btn-dark" data-pass>${allAway && !isGuesser ? 'PASSER (MAGES ABSENTS)' : 'PASSER LA MAIN'}</button></div>`;
  }
  if (v.isOracle && v.phase !== 'over' && v.phase !== 'teams' && !myOracleTurn) {
    controls += `<p class="muted tiny center">TU ES ORACLE : TU VOIS LA COULEUR DE CHAQUE MOT. NE DIS RIEN D’AUTRE QUE TES INDICES !</p>`;
  }
  if (meP?.seer && !meP.oracle && v.phase !== 'over') {
    controls += '<p class="muted tiny center">TU AS VU LA CLÉ EN REMPLAÇANT L’ORACLE : TU NE DEVINES PLUS, AIDE TA GUILDE SANS RIEN DÉVOILER.</p>';
  }
  if (!c.seated) controls += '<p class="muted tiny center">TU REGARDES CETTE PARTIE.</p>';

  root.innerHTML = `
    <div class="g-head">
      <span class="round-label">ORACLES</span>
      ${v.phase !== 'teams' ? `<span class="or-score">
        <span class="g-sun ${v.turn === 'sun' ? 'turn' : ''}">${icon('sun')} ${v.left.sun}</span>
        <span class="g-moon ${v.turn === 'moon' ? 'turn' : ''}">${icon('moon')} ${v.left.moon}</span>
        <span class="muted tiny">RUNES À TROUVER</span>
      </span>` : `<span class="muted tiny">${LE[v.start]} COMMENCERA (9 RUNES)</span>`}
    </div>
    <div class="or-guilds">${guild('sun', v, c)}${guild('moon', v, c)}</div>
    <div class="status ${myOracleTurn || canGuess ? 'my-turn' : ''}">${status(v, c)}</div>
    ${center}
    ${controls}
    ${logHtml(v)}
  `;

  v.revealed.forEach((r, i) => { if (r) seen.add(i); });

  // --- interactions ---
  for (const b of $$('[data-team]', root)) b.addEventListener('click', () => c.act({ type: 'team', team: b.dataset.team }));
  $('[data-oracle]', root)?.addEventListener('click', () => c.act({ type: 'oracle' }));
  $('[data-go]', root)?.addEventListener('click', () => c.act({ type: 'go' }));
  for (const b of $$('[data-replace]', root)) b.addEventListener('click', () => c.act({ type: 'replace', team: b.dataset.replace }));
  $('[data-pass]', root)?.addEventListener('click', () => c.act({ type: 'pass' }));
  for (const b of $$('.or-board button.or-word', root)) {
    b.addEventListener('click', () => { c.sfx.click(); c.act({ type: 'point', i: Number(b.dataset.i) }); });
  }

  const input = $('#or-clue', root);
  if (input) {
    input.value = draft;
    if (focused) {
      input.focus();
      try { input.setSelectionRange(sel[0], sel[1]); } catch { /* ignore */ }
    }
    const refresh = () => {
      const problem = clueProblem(v, draft);
      const hint = $('#or-hint', root);
      hint.textContent = hintText(problem);
      hint.classList.toggle('bad', !!problem);
      $('[data-send]', root).disabled = problem !== null;
    };
    input.addEventListener('input', () => { draft = input.value; refresh(); });
    const send = async () => {
      if (clueProblem(v, draft) !== null) { c.sfx.error(); return; }
      const ok = await c.act({ type: 'clue', word: draft.trim(), count });
      if (ok) draft = '';
    };
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); send(); } });
    $('[data-send]', root).addEventListener('click', send);
    for (const b of $$('[data-count]', root)) {
      b.addEventListener('click', () => {
        count = b.dataset.count === INF ? INF : Number(b.dataset.count);
        c.sfx.click();
        render(root, c);
        $('#or-clue', root)?.focus();
      });
    }
    if (!focused && autoFocused !== turnKey && !matchMedia('(pointer: coarse)').matches) input.focus();
    autoFocused = turnKey;
  }
}

// ---------------------------------------------------------------------------
// Événements (toasts, sons, particules)
// ---------------------------------------------------------------------------
const COLORS = { sun: ['#ffcd75', '#ef7d57', '#f4f4f4'], moon: ['#73eff7', '#41a6f6', '#3b5dc9'], neutral: ['#94b0c2', '#566c86'], curse: ['#b13e53', '#1a1c2c', '#5d275d'] };
const later = (fn) => setTimeout(fn, 80);

function onEvents(list, by, c) {
  const v = c.view;
  const meP = v?.players.find((p) => p.id === c.me);
  for (const e of list) {
    switch (e.type) {
      case 'team':
        c.sfx.click();
        if (e.pid !== c.me) c.toast(`${c.name(e.pid)} REJOINT ${LE[e.team]}`);
        break;
      case 'oracle':
        c.sfx.click();
        c.toast(`${c.name(e.pid)} DEVIENT L’ORACLE ${DU[e.team]}`);
        break;
      case 'go':
        c.sfx.coin();
        c.toast(`LE GRIMOIRE S’OUVRE : ${LE[e.start]} COMMENCE !`, 3000);
        break;
      case 'clue':
        c.sfx.alert();
        c.toast(`${TEAM[e.team]} : « ${e.word} » ${countLabel(e.count)}`, 3500);
        later(() => c.burstOn($('.or-clue'), { count: 24, speed: 1.8, colors: COLORS[e.team] }));
        break;
      case 'point':
        if (e.pid !== c.me) c.sfx.click();
        break;
      case 'reveal': {
        const mine = meP && meP.team === e.team;
        later(() => c.burstOn($(`.or-word[data-i="${e.i}"]`), { count: e.color === 'curse' ? 70 : 30, speed: e.color === 'curse' ? 3 : 2, colors: COLORS[e.color] }));
        if (e.color === 'curse') {
          c.sfx.bad();
          c.shake(4, 500);
          c.toast(`${c.name(e.pid)} RÉVÈLE ${e.word} : LE MOT MAUDIT !`, 3500);
        } else if (e.color === e.team) {
          if (mine || !meP) c.sfx.good(); else c.sfx.card();
          c.toast(`${e.word} : RUNE ${DU[e.team]} !`);
        } else if (e.color === 'neutral') {
          c.sfx.card();
          c.toast(`${e.word} : MOT NEUTRE`);
        } else {
          if (mine) { c.sfx.bad(); c.shake(2, 250); } else c.sfx.good();
          c.toast(`${e.word} : RUNE ${DU[e.color]} !`);
        }
        break;
      }
      case 'pass':
        c.toast(`${c.name(e.pid)} PASSE LA MAIN`);
        break;
      case 'endTurn':
        if (meP && meP.team === other(e.team)) c.sfx.turn();
        c.toast(`AU TOUR ${DU[other(e.team)]}`);
        break;
      case 'replace':
        c.sfx.alert();
        c.toast(`${c.name(e.pid)} REMPLACE L’ORACLE ${DU[e.team]}`, 3000);
        break;
      default:
    }
  }
}

function reset() { draft = ''; count = 1; turnKey = null; autoFocused = null; seen = new Set(); }

const tile = () => `<span class="or-tile-art"><span class="or-mini g-sun">${icon('sun')}</span><span class="or-mini g-moon">${icon('moon')}</span></span>`;

export default { render, onEvents, reset, tile };
