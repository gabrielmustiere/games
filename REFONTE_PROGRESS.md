# Refonte HD-2D — avancement

À lire en premier pour reprendre le chantier sans contexte. Direction artistique et mode d'emploi du moteur : `ART_DIRECTION.md`.

**Phase 2 — socle : terminée, en attente de validation** (branche `refonte/phase-2-socle`, PR vers `refonte/hd2d`). Ne pas commencer la phase 3 sans le « go » de Gabriel.

Règle d'or : ne toucher ni à la logique de jeu, ni aux règles, ni au temps réel, ni au modèle de données. Chaque phase se termine par un arrêt et un « go » de Gabriel.

## Fait

- **Phase 1** — audit et plan, validés le 2026-12-19.
- **Phase 2** — socle, le 2026-12-19 :
  - moteur `public/engine/` et design system `public/ui/` ;
  - bac à sable `/dev/sandbox.html`, absent de l'image Docker ;
  - `ART_DIRECTION.md` complété, `ASSETS.md` créé ;
  - serveur : type `.woff2` et compression des fichiers statiques. Rien d'autre n'y change.

L'ancien site est intact : aucune page existante ne charge encore le nouveau moteur.

## Reste à faire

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
- three.js 0.187 n'est plus livré minifié : `tools/vendor-three.mjs` produit le fichier embarqué avec esbuild.
- L'éclairage choisit une marche dans une rampe de palette au lieu de multiplier une couleur ; la quantification finale ne corrige que bloom et flou.
- Le joueur local est assis en retrait et sa main n'est que dans le DOM : il ne cache pas la table.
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

| Bac à sable (socle complet) | JS gzip | CSS gzip | fps desktop | fps mobile ÷4 | Image, GPU compris |
|---|---|---|---|---|---|
| Complet | 180 Ko, dont three 134 | 3 Ko | 60 | 60 | 2,1 ms desktop, 2,9 ms mobile |
| Lite | idem | idem | 60 | 60 | 2,3 ms desktop, 2,6 ms mobile |

L'accueil actuel varie de 43 à 49 fps sur mobile bridé selon les passages. Le bridage ne ralentit que le processeur : le GPU reste celui du Mac. **À confirmer sur un vrai téléphone.**

## Commandes

- `npm test` : règles, serveur, modules purs du moteur.
- `npm run check:ui` : bac à sable dans un vrai navigateur (clavier, souris, dés imposés, lite, mouvement réduit, contexte WebGL perdu, palette).
- `npm run shots -- dossier tous "/dev/sandbox.html?etat=table@table"` : captures dans `shots/`, non versionné.
- `npm run measure -- / @tarot` : poids et images par seconde, à lancer seul.
