# Refonte HD-2D — avancement

À lire en premier pour reprendre le chantier sans contexte. Direction artistique et mode d'emploi du moteur : `ART_DIRECTION.md`.

**Phase en cours : 2 — socle** (branche `refonte/phase-2-socle`, PR vers `refonte/hd2d`).

Règle d'or : ne toucher ni à la logique de jeu, ni aux règles, ni au temps réel, ni au modèle de données. Chaque phase se termine par un arrêt et un « go » de Gabriel.

## Fait

- **Phase 1** — audit et plan, validés le 2026-12-19.

## Reste à faire

- **Phase 2** — moteur, design system, bac à sable, mesures, captures.
- **Phase 3** — une PR par écran ou par jeu, dans cet ordre :
  1. Accueil (la salle), onboarding, salon / attente / invitation, fin de partie.
  2. Jeu pilote : Tarot africain. Captures, puis « ok » attendu avant de généraliser.
  3. Yams, Abysses, 8 américain, Minimax, Surchauffe, Dés menteurs, Néon, Palette, Complot, Mutinerie, Oracles, Fréquence.
  4. Polish et suppression complète de l'ancien style.

## Décisions prises

- Three.js 0.187 embarqué dans `public/vendor/three.js`. Le site n'a pas d'étape de build ; `npm run vendor` régénère ce fichier, qui est versionné. Les dépendances npm ne servent qu'au développement.
- Branche d'intégration `refonte/hd2d`, ciblée par toutes les PR, fusionnée dans `main` à la fin.
- Le DOM porte l'interaction, la 3D projette l'état. Chaque jeu reste jouable au clavier et sans WebGL.
- Trois couches par jeu : `present` (vue → modèle d'affichage, pur), `hud` (DOM), `scene` (3D). `c.act(action)` inchangé.
- Pendant la phase 3, les jeux non portés restent jouables dans un cadre `legacy`.
- Polices auto-hébergées : Pixelify Sans et Atkinson Hyperlegible.

## Points ouverts

- **Avatar choisi** : le partager entre joueurs demande un champ `look` côté serveur, à côté du pseudo. C'est le modèle de données : accord explicite de Gabriel requis avant l'onboarding.
- **Textes en capitales** : le serveur envoie tout en capitales (méta, règles, erreurs). Les garder, ou les réécrire au polish (tests `demos` à ajuster).
- **Règles en vidéo** : 865 directives de `games/demos/*.js` visent des sélecteurs CSS de l'ancienne interface ; à réécrire avec chaque jeu.
- `test/symbols.test.js` vérifie Press Start 2P : à supprimer avec l'ancien style.

## Mesures

`node tools/measure.mjs / @tarot` (Chromium headless, GPU Apple M1 Pro ; mobile = 390×844 @3x, processeur bridé ÷4, pas un vrai téléphone).

| Page (avant refonte) | JS gzip | CSS gzip | fps desktop | fps mobile ÷4 |
|---|---|---|---|---|
| Accueil | 369 Ko | 65 Ko | 60 | 49 |
| Partie de tarot | 365 Ko | 65 Ko | 60 | 60 |
