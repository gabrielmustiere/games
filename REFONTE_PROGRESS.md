# Refonte HD-2D — avancement

À lire en premier pour reprendre le chantier sans contexte. Direction artistique et mode d'emploi du moteur : `ART_DIRECTION.md`.

**Les quatre phases sont terminées et les PR n° 2 à 17 sont fusionnées dans `refonte/hd2d`.** `main` ayant reçu entre-temps un quatorzième jeu, Piment (PR n° 1, de Romain Gautier), une dernière PR intègre `main` et porte ce jeu. Reste ensuite `refonte/hd2d` → `main`.

Règle d'or : ne toucher ni à la logique de jeu, ni aux règles, ni au temps réel, ni au modèle de données. Chaque phase se termine par un arrêt et un « go » de Gabriel.

## Fait

- **Phase 1** — audit et plan, validés le 2026-12-19.
- **Phase 2** — socle, le 2026-12-19 :
  - moteur `public/engine/` et design system `public/ui/` ;
  - bac à sable `/dev/sandbox.html`, absent de l'image Docker ;
  - `ART_DIRECTION.md` complété, `ASSETS.md` créé ;
  - serveur : type `.woff2` et compression des fichiers statiques. Rien d'autre n'y change.

- **Phase 3, coque** — salle, « Qui es-tu ? », salon d'attente, invitation, réglages, erreurs :
  - `public/app/` (aiguillage dans `main.js`), `public/games/registry.js` et `dressings.js` ;
  - champ `look` côté serveur, accordé par Gabriel : `stream?look=`, `rename { look }`, `players[].look` ;
  - noms, accroches, options et règles des 13 jeux en casse normale.
- **Phase 3, Tarot africain (jeu pilote)** — validé :
  - cadre commun `app/match.js`, jeu `games/tarot/`, règles en vidéo `app/rules.js` ;
  - scénario réécrit en casse normale, avec les repères de la nouvelle interface.
- **Phase 3, Yams** :
  - piste, réglette des dés gardés, gobelet, carnets sur la table ; tous les carnets à droite sur grand écran, mes cases sous la table sur téléphone ;
  - tant que les dés roulent, ni les dés de l'interface ni les points possibles ne trahissent le résultat ;
  - feuille de style chargée avec le jeu (`export const css`), outils de contrôle et de captures communs à tous les jeux.
- **Phase 3, Abysses** :
  - écran de sonar au centre, profondimètre et son sous-marin, missions toujours visibles, cartes révélées posées devant leur joueur ;
  - `public/games/common/` : bas de l'écran (`handdock.js`) et plis (`tricks.js`), partagés avec le Tarot ;
  - main sur deux rangs quand il resterait moins de 36 px visibles par carte.
- **Phase 3, 8 américain** :
  - talon, défausse, enseigne lumineuse (couleur demandée ou pénalité), flèches du sens de jeu sur le tapis ;
  - cartes françaises (V, D, R) ; les quatre cartes spéciales portent leur effet sur un panneau de couleur ;
  - les panneaux passent devant les bulles et les étiquettes, pour tous les jeux.
- **Phase 3, Minimax** :
  - un pupitre incliné par joueur, ma grille en boutons avec l'aperçu de chaque échange, toutes les grilles en grand à la demande ;
  - `steady()` (`engine/materials.js`) : une surface qui porte une information garde sa couleur, à l'ombre comme sous la lampe ;
  - `handdock.js` accepte autre chose que des cartes (`body`) et le place à droite sur téléphone couché (`side`).
- **Phase 3, Surchauffe** :
  - le fourneau central rougeoie avec le risque de celui qui hésite ; cartes de chacun à la vue de tous, réduites à leur couleur quand elles sont trop petites, et écrites en toutes lettres ;
  - sur téléphone couché, les boutons passent à droite, au-dessus de la main, pour tous les jeux de cartes ;
  - corrigé : un coup nommé « stop » faisait annoncer que la partie s'arrêtait. Contrôlé désormais pour chaque jeu.
- **Phase 3, Dés menteurs** :
  - un gobelet par joueur, ardoise au centre ; sur « Dudo ! », les gobelets se lèvent, puis le verdict s'affiche ;
  - enchère par six faces de dé et un curseur, aide aux probabilités conservée ; les règles d'enchère du client sont comparées à celles du serveur sur tous les cas ;
  - colonne de droite de largeur fixe (`side: (largeur, hauteur) => pixels` dans `handdock.js`) : la table ne bouge pas d'un tour à l'autre ;
  - le lecteur de règles rejoue aussi ce qui a été saisi (`type`).
- **Phase 3, Néon** :
  - une enseigne par joueur, dés lancés au centre, ma fiche en boutons ; les cases permises sont comparées à celles du serveur ;
  - `games/common/desk.js` : pupitres partagés avec Minimax ;
  - palette portée à 30 couleurs : `rose`, réservée (les fondus n'y mènent pas, les autres écrans ne changent pas).
- **Phase 3, Palette** :
  - pots et centre sur la table, un plateau par joueur sur pupitre ; l'atelier (pots, centre) et mon plateau sont faits de boutons ;
  - chaque ligne annonce avant de poser les points gagnés, les cases manquantes et le malus ; lignes permises, points et malus sont comparés au serveur ;
  - un motif par couleur, pour ne pas dépendre de la teinte ;
  - `handdock.js` : place réservée réglable par jeu (`reserve: [tablette, téléphone]`).
- **Phase 3, Complot** :
  - deux cartes et une pile d'or par joueur, l'annonce et son contre posés au centre sous un sceau « ? » ; cinq portraits, une couleur et un emblème chacun ;
  - les sept actions disent leur effet et « Tu l'as » ou « Bluff » ; celles qui sont proposées sont comparées à ce que le serveur accepte ;
  - chronique de la partie sur grand écran, dernière ligne sur téléphone, aide-mémoire à la demande ;
  - corrigé au passage au Tarot : un joueur éliminé ne restait pas grisé.
- **Phase 3, Mutinerie** :
  - carte marine et navire au centre, coffre ou épave sur chaque île, baril dont la mèche brûle à chaque refus ; jeton de vote, pavillon d'équipage et tricorne devant chacun ;
  - le rôle s'affiche une fois, puis reste caché jusqu'à ce qu'on le demande ; un test vérifie qu'aucun rôle ne fuit ;
  - les cartes d'une expédition se mélangent puis se retournent sur la table ; l'interface attend ce moment pour donner le résultat ;
  - journal de bord avec tous les votes ; `games/common/portrait.js` partagé avec Complot.
- **Phase 3, Oracles** :
  - 25 tablettes sur la table, doublées d'une grille de boutons toujours lisible (cinq colonnes, même sur téléphone) ; jeton de guilde devant chacun, boule de cristal devant les oracles ;
  - une couleur et un emblème par camp ; la clé ne s'affiche que si le serveur la donne, un test le vérifie ;
  - l'indice est jugé pendant la saisie, comme le fera le serveur (comparé sur des milliers de mots) ; le champ n'est jamais vidé par un coup des autres ;
  - `tools/play.mjs` : un coup sans effet dit maintenant pourquoi (statut, élément actif, messages).
- **Phase 3, Fréquence** (les treize jeux sont portés) :
  - un poste de radio sur la table, dont l'aiguille suit la vôtre ; dans l'interface, une réglette horizontale remplace le cadran en demi-cercle : plus lisible, plus facile à glisser ;
  - l'aiguille bouge tout de suite chez soi, la position part au plus neuf fois par seconde ; un tour d'aiguille des autres n'avale jamais un clic ;
  - secteurs dessinés comparés aux points du serveur pour les 10 201 couples aiguille-cible ;
  - `check-app` : l'étape « jeu non porté » devient « lancer un autre jeu, abandonner ».

- **Phase 4, polish** :
  - ancien style supprimé : `ancien.html`, `public/js`, `public/css`, `style.css`, Press Start 2P, domaines Google dans la politique de sécurité ;
  - `engine.flat` : sans WebGL, la salle n'est pas dessinée et l'interface suffit à jouer ;
  - `app/ambience.js` : fond sonore par lieu, synthétisé, coupé par défaut ;
  - `tools/audit.mjs` : noms, contrastes, cibles et focus vérifiés pendant des parties entières et sur les écrans communs ; défauts trouvés corrigés (Complot, Fréquence, Néon, Palette) ;
  - `tools/check-voice.mjs` : vocal entre deux navigateurs, liaison gardée au lancement de la partie ;
  - image Docker construite et interrogée : pages servies, ancien style et bac à sable absents.

- **Piment** (quatorzième jeu, arrivé par `main` pendant la refonte) :
  - `main` fusionné dans la refonte : moteur, tests et règles en vidéo repris ; son ancienne interface (`public/js`, `public/css`) ne l'est pas ;
  - un gril au centre, qui rougeoie avec les points étalés dans le pli ; le dé du diable dans sa coupelle ; une pile de jetons rouges (un par tranche de 20 points) et une flamme pour qui tient le Piment du diable ;
  - piments sur papier jaune bordé de rouge, couleurs classiques sur papier clair : ce qui coûte se voit tout de suite ;
  - tant que le dé roule, ni l'interface ni la main ne trahissent le Piment du diable (testé) ;
  - corrigé pour tous les jeux de cartes : la carte survolée ou cliquée ne passe plus devant sa voisine, la souris n'en saute plus ;
  - briques : `Die({ faces })`, `TrickScene({ plain })` (cartes insensibles à la lumière), cartes à cocher dans `Hand` (`pressed`).

## Bilan face à la définition de terminé

| Critère | État |
|---|---|
| Plus aucune trace de l'ancien style | Oui : fichiers supprimés, 404 dans l'image Docker, plus de texte en capitales |
| Une échelle, une palette, une lumière | Oui : `--px` partout, 30 couleurs (contrôlées pixel par pixel), une lampe et une lune |
| Tous les jeux jouables de bout en bout | Oui : partie complète pour les 14, souris, clavier, mouvement réduit, ordinateur et format mobile |
| 60 i/s sur ordinateur, 30 sur mobile | 60 sur les deux, mais le mobile est émulé |
| Accessibilité | Audit automatique au vert ; pas de passage avec un vrai lecteur d'écran |
| `ART_DIRECTION.md` à jour | Oui |
| Règles, réseau et données intacts | Oui : dans `games/*.js`, seuls les textes changent ; seul ajout serveur, `look` |

## Reste à faire

- Essayer sur un vrai téléphone, vocal compris.
- Relire et fusionner la PR Piment, puis `refonte/hd2d` dans `main`, puis déployer.

## Décisions prises

- Three.js 0.187 embarqué dans `public/vendor/three.js`. Le site n'a pas d'étape de build ; `npm run vendor` régénère ce fichier, qui est versionné. Les dépendances npm ne servent qu'au développement.
- Branche d'intégration `refonte/hd2d`, ciblée par toutes les PR, fusionnée dans `main` à la fin.
- Le DOM porte l'interaction, la 3D projette l'état. Chaque jeu reste jouable au clavier et sans WebGL.
- Trois couches par jeu : `present` (vue → modèle d'affichage, pur), `hud` (DOM), `scene` (3D). `c.act(action)` inchangé.
- Polices : voir `ART_DIRECTION.md` ; la police pixel est réservée aux titres, noms de jeux et scores.
- three.js 0.187 n'est plus livré minifié : `tools/vendor-three.mjs` produit le fichier embarqué avec esbuild.
- L'éclairage choisit une marche dans une rampe de palette au lieu de multiplier une couleur ; la quantification finale ne corrige que bloom et flou.
- Le joueur local est assis en retrait et sa main n'est que dans le DOM : il ne cache pas la table.
- Polices auto-hébergées : Pixelify Sans et Atkinson Hyperlegible.

## Points ouverts

- **Tarot, joueur absent** : comme avant la refonte, rien ne permet de jouer à sa place ; la partie attend ou s'abandonne. Le changer toucherait aux règles.
- **Ambiance sonore** : contrôlée par programme (démarrage, arrêt, choix du fond), pas à l'oreille.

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

| Coque (phase 3) | JS gzip | CSS gzip | fps desktop | fps mobile ÷4 | Image, GPU compris |
|---|---|---|---|---|---|
| La salle | 199 Ko | 5 Ko | 60 | 60 | 3,4 ms desktop, 3,2 ms mobile |

| Tarot africain (phase 3) | JS gzip | CSS gzip | fps desktop | fps mobile ÷4 | Image, GPU compris |
|---|---|---|---|---|---|
| Partie | 220 Ko, dont 12 pour le jeu | 8 Ko | 60 | 60 | 2,5 ms desktop, 2,2 ms mobile |

| Yams (phase 3) | JS gzip | CSS gzip | fps desktop | fps mobile ÷4 | Image, GPU compris |
|---|---|---|---|---|---|
| Partie | 219 Ko | 10 Ko | 60 | 60 | 2,1 ms desktop, 2 ms mobile |

| Abysses (phase 3) | JS gzip | CSS gzip | fps desktop | fps mobile ÷4 | Image, GPU compris |
|---|---|---|---|---|---|
| Partie à 3 | 223 Ko | 9 Ko | 60 | 60 | 1,6 ms desktop, 2,3 ms mobile |

| 8 américain (phase 3) | JS gzip | CSS gzip | fps desktop | fps mobile ÷4 | Image, GPU compris |
|---|---|---|---|---|---|
| Partie à 2 | 223 Ko | 9 Ko | 60 | 60 | 1,8 ms desktop, 2,1 ms mobile |

| Minimax (phase 3) | JS gzip | CSS gzip | fps desktop | fps mobile ÷4 | Image, GPU compris |
|---|---|---|---|---|---|
| Partie à 2 | 220 Ko | 10 Ko | 60 | 60 | 2,3 ms desktop, 2,3 ms mobile |

| Surchauffe (phase 3) | JS gzip | CSS gzip | fps desktop | fps mobile ÷4 | Image, GPU compris |
|---|---|---|---|---|---|
| Partie à 2 | 221 Ko | 9 Ko | 60 | 60 | 1,5 ms desktop, 2,1 ms mobile |

| Dés menteurs (phase 3) | JS gzip | CSS gzip | fps desktop | fps mobile ÷4 | Image, GPU compris |
|---|---|---|---|---|---|
| Partie à 2 | 220 Ko | 10 Ko | 60 | 60 | 2,3 ms desktop, 2 ms mobile |

| Néon (phase 3) | JS gzip | CSS gzip | fps desktop | fps mobile ÷4 | Image, GPU compris |
|---|---|---|---|---|---|
| Partie à 2 | 222 Ko | 10 Ko | 60 | 60 | 1,9 ms desktop, 1,9 ms mobile |

| Palette (phase 3) | JS gzip | CSS gzip | fps desktop | fps mobile ÷4 | Image, GPU compris |
|---|---|---|---|---|---|
| Partie à 2 | 221 Ko | 10 Ko | 60 | 60 | 1,6 ms desktop, 2 ms mobile |

| Complot (phase 3) | JS gzip | CSS gzip | fps desktop | fps mobile ÷4 | Image, GPU compris |
|---|---|---|---|---|---|
| Partie à 2 | 227 Ko | 11 Ko | 60 | 60 | 1,6 ms desktop, 2,8 ms mobile |

| Mutinerie (phase 3) | JS gzip | CSS gzip | fps desktop | fps mobile ÷4 | Image, GPU compris |
|---|---|---|---|---|---|
| Partie à 5 | 230 Ko | 11 Ko | 60 | 60 | 2,4 ms desktop, 2,9 ms mobile |

| Oracles (phase 3) | JS gzip | CSS gzip | fps desktop | fps mobile ÷4 | Image, GPU compris |
|---|---|---|---|---|---|
| Partie à 4 | 225 Ko | 11 Ko | 60 | 60 | 2,2 ms desktop, 2,4 ms mobile |

| Fréquence (phase 3) | JS gzip | CSS gzip | fps desktop | fps mobile ÷4 | Image, GPU compris |
|---|---|---|---|---|---|
| Partie à 2 | 222 Ko | 11 Ko | 60 | 60 | 1,5 ms desktop, 1,9 ms mobile |

| Final (phase 4) | JS gzip | CSS gzip | fps desktop | fps mobile ÷4 | Image, GPU compris |
|---|---|---|---|---|---|
| La salle | 211 Ko | 9 Ko | 60 | 60 | 2,5 ms desktop, 3 ms mobile |
| Tarot africain | 225 Ko | 9 Ko | 60 | 60 | 2,5 ms desktop, 2,2 ms mobile |
| 8 américain | 225 Ko | 9 Ko | 60 | 60 | 2,2 ms desktop, 2,2 ms mobile |
| Yams | 221 Ko | 10 Ko | 60 | 60 | 2 ms desktop, 2,3 ms mobile |
| Minimax | 223 Ko | 10 Ko | 60 | 60 | 2,2 ms desktop, 1,9 ms mobile |
| Surchauffe | 223 Ko | 9 Ko | 60 | 60 | 2,4 ms desktop, 1,9 ms mobile |
| Oracles | 227 Ko | 11 Ko | 60 | 60 | 2,2 ms desktop, 2,1 ms mobile |
| Dés menteurs | 222 Ko | 10 Ko | 60 | 60 | 1,6 ms desktop, 1,9 ms mobile |
| Fréquence | 224 Ko | 11 Ko | 60 | 60 | 2,2 ms desktop, 1,9 ms mobile |
| Abysses | 226 Ko | 10 Ko | 60 | 60 | 2,7 ms desktop, 2,4 ms mobile |
| Complot | 229 Ko | 11 Ko | 60 | 60 | 2 ms desktop, 1,8 ms mobile |
| Mutinerie | 231 Ko | 11 Ko | 60 | 60 | 2,4 ms desktop, 2,3 ms mobile |
| Néon | 224 Ko | 10 Ko | 60 | 60 | 2,3 ms desktop, 1,9 ms mobile |
| Palette | 223 Ko | 10 Ko | 60 | 60 | 2 ms desktop, 1,9 ms mobile |
| Piment | 233 Ko | 10 Ko | 60 | 60 | 2,7 ms desktop, 2,3 ms mobile |

Avant la refonte, l'accueil pesait 369 Ko de JS et 65 Ko de CSS, police externe en plus.

## Commandes

- `npm run check:game -- yams` : partie complète à deux navigateurs (souris, clavier, mouvement réduit), revanche, spectateur, abandon, règles en vidéo. Ce qui est propre au jeu est dans `tools/games/<jeu>.mjs`.
- `npm run shots:game -- yams tous --docs` : captures d'une vraie partie à 4, rangées dans `docs/refonte/`. `--joueurs=8` pour une table pleine.
- `npm run shots:rules -- yams chapitre plan --docs` : captures des règles en vidéo.

- `npm run check:app` : parcours complet à deux joueurs, de la salle à une partie et retour, erreurs, sans WebGL, ambiance, accessibilité.
- `npm run check:voice` : vocal entre deux navigateurs, micros factices.
- `npm run shots:app -- dossier formats` : captures des écrans hors jeu.

- `npm test` : règles, serveur, modules purs du moteur.
- `npm run check:ui` : bac à sable dans un vrai navigateur (clavier, souris, dés imposés, lite, mouvement réduit, contexte WebGL perdu, palette).
- `npm run shots -- dossier tous "/dev/sandbox.html?etat=table@table"` : captures dans `shots/`, non versionné.
- `npm run measure -- / @tarot` : poids et images par seconde, à lancer seul.
