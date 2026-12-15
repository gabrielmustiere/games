// Règles en vidéo des DÉS MENTEURS : une vraie partie, dés truqués pour montrer chaque règle.

// Pose des dés choisis sous les gobelets (hands[i] = dés du joueur i ; [] = éliminé)
function rig(d, hands, turn = null) {
  d.s.players.forEach((p, i) => {
    p.dice = [...hands[i]].sort((a, b) => a - b);
    p.count = p.dice.length;
  });
  if (turn != null) d.s.turn = `p${turn}`;
}

const GOLD = ['#f8c838', '#fff0a0', '#e08a20'];

module.exports = (d) => {
  // -------------------------------------------------------------------------
  d.start({ players: 4, options: { dice: 5, exact: 1, palifico: 1 } });
  rig(d, [[1, 4, 4, 5, 6], [2, 3, 3, 6, 6], [1, 3, 4, 5, 5], [2, 2, 4, 6, 6]], 0);

  d.chapter('LE BUT DU JEU', [
    'CHACUN SECOUE SES DÉS SOUS SON GOBELET : TU NE VOIS QUE LES TIENS.',
    'ON PARIE SUR LES DÉS DE TOUTE LA TABLE. QUI SE TROMPE PERD UN DÉ.',
    'SANS DÉ, TU ES ÉLIMINÉ. LE DERNIER À AVOIR DES DÉS GAGNE.',
  ]);
  d.shot('DÉS MENTEURS : LE DUDO DES ANDES, UN JEU DE BLUFF AUX DÉS, DE 2 À 8 JOUEURS.', { ms: 3600 });
  d.shot('VOICI TES 5 DÉS EN OS. TOI SEUL LES VOIS.', { focus: '.dm-mycup', mark: '.dm-hand' });
  d.shot('LES AUTRES CACHENT LES LEURS SOUS LEUR GOBELET DE CUIR : 20 DÉS EN JEU EN TOUT.', { focus: ['.dm-head', '.seats'], mark: '.dm-info' });

  // -------------------------------------------------------------------------
  d.chapter('1 · OUVRIR LA MANCHE', [
    'UNE ENCHÈRE « 3 × 4 » VEUT DIRE : IL Y A AU MOINS TROIS 4 SUR TOUTE LA TABLE.',
    'ON PARIE SUR TOUS LES DÉS EN JEU, PAS SEULEMENT SUR LES SIENS.',
    'ON N’OUVRE PAS SUR LES PACOS (LES 1).',
  ]);
  d.shot('C’EST À TOI D’OUVRIR. TON ABAQUE D’ENCHÈRE T’ATTEND.', { focus: '.dm-abaco' });
  d.shot('TU AS DEUX 4 ET UN PACO : TU CHOISIS LA VALEUR 4…', { same: true, focus: '.dm-abaco', click: '.dm-faces [data-i="4"]' });
  d.shot('…ET TU FAIS GLISSER 3 PERLES : « AU MOINS TROIS 4 SUR TOUTE LA TABLE ».', { same: true, focus: '.dm-abaco', click: '[data-bead="3"]' });
  d.shot('L’AIDE PROBA ESTIME TES CHANCES, D’APRÈS TES DÉS ET LES DÉS CACHÉS.', { same: true, focus: '.dm-abaco', mark: '.dm-ab-msg' });
  d.shot('TU ANNONCES 3 × 4.', { same: true, focus: '.dm-abaco', click: '[data-bid]', ms: 2400 });
  d.act(0, { type: 'bid', qty: 3, face: 4 });
  d.shot('TON ENCHÈRE S’INSCRIT À LA CRAIE SUR L’ARDOISE. À LÉA DE PARLER.', { focus: '.dm-felt', mark: '.dm-slate' });

  // -------------------------------------------------------------------------
  d.chapter('2 · SURENCHÉRIR', [
    'À TON TOUR, TU DOIS MONTER : PLUS DE DÉS, OU AUTANT DE DÉS D’UNE VALEUR PLUS HAUTE.',
    'APRÈS 3 × 4 : 3 × 6 OU 4 × 2 SONT PERMIS. 3 × 3 NE L’EST PAS.',
    'SI TU N’Y CROIS PLUS, CRIE DUDO (VOIR PLUS LOIN).',
  ]);
  d.act(1, { type: 'bid', qty: 3, face: 6 });
  d.shot('LÉA GARDE 3 DÉS MAIS MONTE LA VALEUR : 3 × 6.', { focus: ['.dm-felt', '.dm-history'], mark: '.dm-plaque.last' });
  d.act(2, { type: 'bid', qty: 4, face: 4 });
  d.act(3, { type: 'bid', qty: 4, face: 5 });
  d.shot('MAX AJOUTE UN DÉ : 4 × 4. ZOÉ MONTE LA VALEUR : 4 × 5.', { focus: '.dm-history', mark: '.dm-plaque.last' });
  d.shot('À TOI. ET SI TU PARLAIS DES 3 ?', { same: true, focus: '.dm-abaco', click: '.dm-faces [data-i="3"]' });
  d.shot('4 × 3 ? REFUSÉ : IL FAUT PLUS DE DÉS, OU UNE VALEUR PLUS HAUTE.', { same: true, focus: '.dm-abaco', click: '[data-bead="4"]', mark: '.dm-ab-msg', ms: 4200 });

  // -------------------------------------------------------------------------
  d.chapter('LES PACOS, JOKERS', [
    'LES 1, OU PACOS, SONT DES JOKERS : ILS COMPTENT POUR TOUTES LES VALEURS.',
    'PASSER AUX PACOS : IL SUFFIT DE LA MOITIÉ DE LA QUANTITÉ, ARRONDIE AU-DESSUS.',
    'EN SORTIR : IL FAUT LE DOUBLE + 1.',
  ]);
  d.shot('TON PACO, MARQUÉ D’UN SOLEIL, EST UN JOKER : IL COMPTE COMME UN 3, UN 5, UN 6…', { focus: '.dm-mycup', mark: '.dm-hand [data-v="1"]', ms: 4400 });
  d.shot('TU PASSES AUX PACOS…', { same: true, focus: '.dm-abaco', click: '.dm-faces [data-i="1"]', ms: 2400 });
  d.shot('…ET LA MOITIÉ DE 4 SUFFIT : 2 PACOS AU MOINS.', { same: true, focus: '.dm-abaco', click: '[data-bead="2"]', mark: '.dm-ab-msg' });
  d.shot('TU ANNONCES 2 × PACO.', { same: true, focus: '.dm-abaco', click: '[data-bid]', ms: 2400 });
  d.act(0, { type: 'bid', qty: 2, face: 1 });
  d.act(1, { type: 'bid', qty: 5, face: 3 });
  d.shot('POUR EN SORTIR, LÉA DOIT DOUBLER ET AJOUTER 1 : 2 × 2 + 1 = 5. ELLE DIT 5 × 3.', { focus: ['.dm-felt', '.dm-history'], mark: '.dm-plaque.last', ms: 4800 });

  // -------------------------------------------------------------------------
  d.chapter('3 · DUDO ! MENTEUR !', [
    'À TON TOUR, AU LIEU DE MONTER, TU PEUX CRIER DUDO : « TU MENS ! ».',
    'TOUS LES GOBELETS SE LÈVENT ET ON COMPTE LES DÉS, PACOS COMPRIS.',
    'S’IL Y EN A ASSEZ, LE CRIEUR PERD UN DÉ. SINON, C’EST L’ENCHÉRISSEUR.',
    'LE PERDANT OUVRE LA MANCHE SUIVANTE.',
  ]);
  d.act(2, { type: 'bid', qty: 6, face: 3 });
  d.act(3, { type: 'bid', qty: 7, face: 3 });
  d.shot('MAX DIT 6 × 3, PUIS ZOÉ 7 × 3. SEPT 3 SUR 20 DÉS ? TU N’Y CROIS PAS.', { focus: '.dm-felt', mark: '.dm-odds', ms: 4400 });
  d.shot('¡DUDO! TU ACCUSES ZOÉ DE MENTIR.', { same: true, focus: '.dm-abaco', click: '[data-dudo]', ms: 2400 });
  d.act(0, { type: 'dudo' });
  d.shot('TOUS LES GOBELETS SE LÈVENT : CHACUN MONTRE SES DÉS.', { focus: '.seats', ms: 3200 });
  d.shot('ON COMPTE LES 3, PLUS LES PACOS : IL Y EN A 5, PAS 7.', { focus: '.dm-reveal', mark: ['.dm-count', '.dm-tally'] });
  d.shot('ZOÉ A MENTI : ELLE PERD UN DÉ. SI ELLE AVAIT DIT VRAI, C’EST TOI QUI L’AURAIS PERDU.', {
    focus: ['.dm-verdict', '.seat[data-pid="p3"]'], mark: '.seat[data-pid="p3"]', fx: { burst: '.seat[data-pid="p3"]', colors: ['#f2e8d0', '#c2aa80'] }, ms: 4800,
  });
  d.shot('ON PASSE À LA MANCHE SUIVANTE, QUE ZOÉ OUVRIRA.', { same: true, focus: ['.dm-verdict', '.dm-next'], click: '[data-next]', ms: 2600 });
  d.act(0, { type: 'next' });

  // -------------------------------------------------------------------------
  d.chapter('¡PILE! C’EST EXACT', [
    'PILE : TU PARIES QUE L’ENCHÈRE EST EXACTE, NI PLUS NI MOINS.',
    'TU PEUX LE CRIER MÊME HORS DE TON TOUR, MAIS PAS SUR TA PROPRE ENCHÈRE.',
    'JUSTE : TU REGAGNES UN DÉ (JAMAIS PLUS QU’AU DÉPART). FAUX : TU EN PERDS UN.',
    'PAS DE PILE QUAND IL NE RESTE QUE DEUX JOUEURS.',
  ]);
  rig(d, [[1, 3, 5, 5], [2, 4, 5, 6, 6], [1, 2, 3, 3, 6], [2, 4, 4, 6]]);
  d.shot('NOUVELLE MANCHE : ON RESECOUE LES GOBELETS. TU AS PERDU UN DÉ PLUS TÔT : IL T’EN RESTE 4.', { focus: ['.seats', '.my-zone'], ms: 4400 });
  d.act(3, { type: 'bid', qty: 3, face: 5 });
  d.act(0, { type: 'bid', qty: 4, face: 5 });
  d.act(1, { type: 'bid', qty: 5, face: 5 });
  d.shot('ZOÉ DIT 3 × 5, TOI 4 × 5, LÉA 5 × 5. AU TOUR DE MAX…', { focus: ['.dm-felt', '.dm-history'] });
  d.shot('…MAIS TU AS DEUX 5 ET UN PACO : TU SENS LE COMPTE JUSTE.', { focus: '.dm-mycup', mark: '.dm-hand .hit' });
  d.shot('LE BOUTON PILE EST LÀ, MÊME SI CE N’EST PAS TON TOUR.', { focus: '.dm-pile', mark: '.dm-pile .btn' });
  d.shot('¡PILE! TU PARIES QU’IL Y A EXACTEMENT 5 CINQ.', { same: true, focus: '.dm-pile', click: '[data-pile]', ms: 2600 });
  d.act(0, { type: 'pile' });
  d.shot('IL Y EN A PILE 5 : TU REGAGNES TON DÉ ! TU REPASSES À 5.', {
    focus: '.dm-reveal', mark: '.dm-verdict', fx: { burst: '.dm-verdict', colors: GOLD, shape: 'star' },
  });

  // -------------------------------------------------------------------------
  d.chapter('PALIFICO', [
    'QUAND UN JOUEUR TOMBE À 1 DÉ POUR LA PREMIÈRE FOIS, IL OUVRE UNE MANCHE PALIFICO.',
    'PENDANT CETTE MANCHE, LES PACOS NE SONT PLUS DES JOKERS.',
    'LA VALEUR ANNONCÉE NE CHANGE PLUS : SEULE LA QUANTITÉ MONTE. ON PEUT OUVRIR SUR LES 1.',
  ]);
  d.start({ players: 4, options: { dice: 5, exact: 1, palifico: 1 }, seed: 3 });
  rig(d, [[3, 6], [2, 2, 5], [1, 4, 4, 6], [3, 5, 6]], 0);
  d.act(0, { type: 'bid', qty: 5, face: 6 });
  d.act(1, { type: 'dudo' });
  d.shot('PLUS TARD… TU ANNONCES 5 × 6 ET LÉA CRIE DUDO : IL N’Y EN A QUE 4. TU TOMBES À 1 DÉ.', { focus: '.dm-reveal', mark: '.dm-verdict', ms: 4800 });
  d.shot('C’EST TA PREMIÈRE FOIS À 1 DÉ : LA PROCHAINE MANCHE SERA PALIFICO.', { focus: '.dm-reveal', mark: '.dm-palnote' });
  d.shot('ON PASSE À LA MANCHE SUIVANTE.', { same: true, focus: '.dm-next', click: '[data-next]', ms: 2200 });
  d.act(0, { type: 'next' });
  rig(d, [[4], [1, 4, 6], [2, 4, 4, 5], [3, 3, 6]]);
  d.shot('LE BANDEAU BRODÉ L’ANNONCE : MANCHE PALIFICO. C’EST TOI QUI OUVRES.', { focus: ['.dm-palifico', '.seats'], mark: '.dm-palifico' });
  d.shot('CETTE FOIS, PAS DE JOKER. TU PEUX MÊME OUVRIR SUR LES 1.', { focus: '.dm-abaco', mark: '.dm-faces [data-i="1"]' });
  d.shot('TU CHOISIS LA VALEUR DE TON DÉ, LE 4…', { same: true, focus: '.dm-abaco', click: '.dm-faces [data-i="4"]' });
  d.shot('…À 2 × 4. CETTE VALEUR NE CHANGERA PLUS DE TOUTE LA MANCHE.', { same: true, focus: '.dm-abaco', click: '[data-bead="2"]' });
  d.shot('TU ANNONCES 2 × 4.', { same: true, focus: '.dm-abaco', click: '[data-bid]', ms: 2200 });
  d.act(0, { type: 'bid', qty: 2, face: 4 });
  d.act(1, { type: 'bid', qty: 3, face: 4 });
  d.shot('LÉA NE PEUT QUE MONTER LA QUANTITÉ : 3 × 4. LES 4 RESTENT FIGÉS.', { focus: ['.dm-felt', '.dm-history'], mark: '.dm-plaque.last' });

  // -------------------------------------------------------------------------
  d.chapter('LA FIN DE LA PARTIE', [
    'À 0 DÉ, TU ES ÉLIMINÉ : TU REGARDES LA SUITE.',
    'SI LE PERDANT EST ÉLIMINÉ, C’EST LE JOUEUR SUIVANT QUI OUVRE.',
    'LE DERNIER JOUEUR À AVOIR ENCORE DES DÉS GAGNE.',
  ]);
  d.start({ players: 4, options: { dice: 5, exact: 1, palifico: 1 }, seed: 7 });
  rig(d, [[5, 5], [3], [2], []], 2);
  for (const p of d.s.players) p.palificoDone = true;
  d.act(2, { type: 'bid', qty: 3, face: 5 });
  d.shot('ZOÉ EST DÉJÀ ÉLIMINÉE. MAX, AVEC SON DERNIER DÉ, ANNONCE 3 × 5.', { focus: ['.dm-felt', '.seats'], ms: 3800 });
  d.shot('TU AS DEUX 5. IL LUI FAUDRAIT UN 5 OU UN PACO… ¡DUDO!', { same: true, focus: '.dm-abaco', click: '[data-dudo]', ms: 3600 });
  d.act(0, { type: 'dudo' });
  d.shot('IL N’Y EN A QUE 2 : MAX PERD SON DERNIER DÉ. IL EST ÉLIMINÉ !', {
    focus: ['.dm-reveal', '.seats'], mark: '.seat[data-pid="p2"]', fx: { burst: '.seat[data-pid="p2"]', colors: ['#8a7a88', '#5a4a58', '#c4b0b8'], shape: 'smoke' },
  });
  d.act(0, { type: 'next' });
  rig(d, [[1, 6], [4], [], []]);
  d.act(0, { type: 'bid', qty: 2, face: 6 });
  d.shot('DUEL FINAL, SANS PILE. TU OUVRES À 2 × 6, AVEC TON 6 ET TON PACO.', { focus: ['.dm-felt', '.dm-mycup'], mark: '.dm-slate' });
  d.act(1, { type: 'dudo' });
  d.shot('LÉA CRIE DUDO… MAIS IL Y A BIEN 2 SIX. ELLE PERD SON DERNIER DÉ : TU AS GAGNÉ !', { focus: '.dm-reveal', fx: 'confetti', ms: 5600 });
};
