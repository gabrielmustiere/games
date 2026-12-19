# Changelog

Toutes les évolutions notables de Pixel Table. Format inspiré de [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/) : chaque version porte un titre, et ses changements sont rangés en « Fonctionnel » et « Technique ».

## [Unreleased]

### ✨ Fonctionnel
- **La salle de jeux de nuit** — nouvel accueil isométrique : 14 tables habillées, la caméra plonge vers celle qu'on choisit.
- **Avatar au choix** — « Qui es-tu ? » compose un personnage, assis ensuite autour des tables et visible des autres.
- **Tarot africain refait** — cartes à masques distribuées et retournées sur la table, carte tenue sur le front, vies en perles de laiton, et règles en vidéo jouées à la nouvelle table.
- **Yams refait** — gobelet, piste et réglette de laiton pour les dés gardés, carnets de tous les joueurs à côté de la table, règles en vidéo rejouées.
- **Abysses refait** — plis sur l'écran du sonar, sous-marin qui descend dans son profondimètre, missions et cartes révélées toujours sous les yeux.
- **8 américain refait** — enseigne qui affiche la couleur demandée ou la pénalité, flèches du sens de jeu sur le tapis, addition en fin de manche avec les cartes de chacun.
- **Minimax refait** — un pupitre par joueur, tuiles colorées comme une température, aperçu de chaque échange avant de le faire.
- **Surchauffe refait** — un fourneau qui rougeoie avec le risque, jauge et voyants près de la main, décompte avec les cartes de chacun.
- **Dés menteurs refait** — gobelets qui se lèvent sur « Dudo ! », ardoise au centre, enchères de la manche et chances toujours visibles.
- **Néon refait** — une enseigne à quatre tubes par joueur, dés de couleur sur la table, cases permises et points annoncés avant de valider.
- **Palette refait** — pots et pigments sur la table, un plateau par joueur, points et pénalités annoncés ligne par ligne avant de poser.
- **Complot refait** — cinq portraits, annonces posées au centre de la table, « Tu l'as » ou « Bluff » sur chaque action, chronique de la cour.
- **Mutinerie refait** — carte marine et navire sur la table, votes en jetons, cartes d'expédition mélangées puis retournées, rôle secret caché par défaut, journal de bord.
- **Oracles refait** — grimoire de 25 tablettes, grille lisible en un coup d'œil, un emblème par guilde, indice vérifié pendant la saisie, liste des indices donnés.
- **Fréquence refait** — un vieux poste de radio sur la table, une réglette à glisser du doigt, secteurs qui s'ouvrent à la révélation, journal d'antenne.
- **Piment** — nouveau jeu de plis à pénalités, de 3 à 8 joueurs (proposé par Romain Gautier) : un gril qui chauffe avec les points du pli, le dé du Piment du diable, 20 piments à refiler aux autres.
- **Mains serrées** — la carte survolée ne recouvre plus sa voisine : la souris n'en saute plus aucune.
- **Ambiance sonore** — le feu dans la salle, la mer, la pluie ou la friture selon la table ; coupée par défaut, dans les réglages.
- **Sans carte graphique** — la salle n'est plus dessinée mais tout reste jouable, au lieu de l'ancienne interface.
- **Plus lisible pour tous** — contrastes, noms des commandes, taille des cibles et focus vérifiés pendant des parties entières des quatorze jeux.
- **Salon d'attente** — les chaises se remplissent quand les joueurs arrivent.

### 🔧 Technique
- **Ancien style supprimé** — interface, décors, styles et police Press Start 2P retirés ; plus aucun domaine externe autorisé par la politique de sécurité.
- **Contrôles** — `check:voice` (vocal entre deux navigateurs) et audit d'accessibilité dans `check:game` et `check:app`.
- **Champ `look`** — apparence du joueur, partagée à côté du pseudo.
- **Socle de la refonte HD-2D** — moteur de rendu isométrique, design system et bac à sable (`/dev/sandbox.html`). Aucune page du site ne les utilise encore.
- **Fichiers statiques compressés** — Brotli ou gzip selon le navigateur.

## [1.2.1] - 2026-12-15 — Parallaxe fluide

### ✨ Fonctionnel
- **Décors sans saccades** — les plans glissent pixel par pixel à 60 images/s au lieu de sauter par paliers de 3 px, et restent immobiles quand la souris ne bouge plus. Le balancement automatique au repos est supprimé (sur mobile, la parallaxe ne suit donc plus que le défilement).
- **Bandeau, tuiles survolées, logo et tapis** — ils suivent la même parallaxe que le fond au lieu d'osciller chacun de leur côté.
- **Décor stable** — il ne glisse plus quand la page s'allonge en cours de partie.

### 🔧 Technique
- **Moteur de décors** — calques composés à la résolution de l'écran, lissage indépendant de la fréquence de l'écran, cadence à 60 images/s qui retombe à 30, 20 ou 12 sur une machine lente.
- **13 scènes adaptées** — néons, éclairs, enseignes, explosions et friture restent collés à leur plan, et les clignotements gardent leur vitesse.

## [1.2.0] - 2026-12-15 — Refonte pixel art & règles en vidéo

### ✨ Fonctionnel
- **Un univers par jeu** — refonte graphique complète : chacun des 13 jeux a son thème en pixel art détaillé (savane du Tarot africain, banquise de Minimax, trois-mâts de Mutinerie, château de Complot…), avec ses cadres, ses textures, ses cartes, dés et jetons illustrés.
- **Décors animés** — un paysage à plusieurs plans de parallaxe derrière chaque jeu, qui vit (créatures, météo, lumières) et réagit à la partie : la nuit tombe sur la savane, la tempête monte avec les refus, l'eau s'assombrit avec la profondeur. Il suit la souris et le défilement. `/scene/<jeu>` l'affiche seul.
- **Règles en vidéo** — chaque jeu s'apprend en regardant de courtes séquences commentées, rejouées dans sa vraie interface : chapitres par étape, caméra sur la zone utile, pointeur qui montre où cliquer, lecture plan par plan, et un mémo en texte. Accessibles depuis l'accueil (**?**), le salon et la partie.
- **Effets et animations** — particules thématiques (bulles, étincelles, pièces, flocons, pétales…), ondes de choc, textes qui s'envolent, cartes distribuées une à une, dés qui roulent, nouveaux sons.
- **Avatars** — de petits personnages remplacent les pictogrammes, costumés selon le jeu (tricorne à bord, casque d'astronaute en orbite, béret à l'atelier…).
- **Accueil et salon** — tuiles illustrées par le décor de chaque jeu, qui s'animent au survol ; bandeau animé au-dessus de la table.

### 🔧 Technique
- **Tout est dessiné par le code** — boîte à outils pixel art (`pix.js` : tramage, formes, sprites, paysages, textures, cadres), moteur de décors (`scene.js`), thèmes générés exposés au CSS (`theme.js`), effets (`fx.js`). Aucun fichier image.
- **Scénarios de règles joués par le vrai moteur** — `games/demos/<jeu>.js`, servis par `GET /api/demos/<jeu>` : une vidéo ne peut pas montrer un coup interdit. Les tests rejouent tous les scénarios.
- **Styles cloisonnés par jeu** — Dés menteurs et Mutinerie partageaient un préfixe de classes et se marchaient dessus ; chaque jeu a désormais le sien.
- **Fluidité** — le décor baisse seul sa cadence sur une machine lente, et se fige si le système demande de réduire les animations.
- **Symboles en pixels** — flèches, triangles, ✓, ∞, ≤… absents de la police du site sont dessinés par le code (`symbols.js`, une petite police fabriquée dans le navigateur).
- **Décor auto-réparé** — si le navigateur vide un calque ou une bande défilante du décor (mémoire saturée), il est redessiné.

## [1.1.0] - 2026-12-14 — 10 nouveaux jeux & serveur durci

### ✨ Fonctionnel
- **10 nouveaux jeux** — Minimax, Surchauffe, Oracles, Dés menteurs, Fréquence, Abysses, Complot, Mutinerie, Néon et Palette : le salon passe à 13 jeux, avec les règles et les coups possibles guidés pendant la partie.
- **Joueurs absents** — un joueur n'est considéré absent qu'après 20 secondes sans onglet ouvert ; les autres peuvent alors le faire jouer ou passer, pour ne jamais rester bloqués.
- **Oracles** — un mage qui a remplacé l'oracle a vu la clé : il ne peut plus deviner.
- **8 américain** — après une pioche, on pose la carte ou on passe, sans révéler aux autres si elle était jouable.
- **Tarot** — en manche à 1 carte, un spectateur ne voit plus les cartes des joueurs.
- **Néon** — le lanceur absent prend sa pénalité comme les autres.
- **Abandon de partie** — réservé aux joueurs assis, sauf s'il n'en reste aucun.

### 🔧 Technique
- **Serveur robuste** — une requête malformée ne peut plus l'arrêter ; une action en erreur laisse la partie intacte.
- **Limites anti-abus** — débit limité par IP, plafond d'onglets par joueur et de connexions par IP, salons jamais joués supprimés au bout de 10 minutes.
- **Clé secrète en cookie** — elle n'apparaît plus dans les URL ni dans les journaux.
- **En-têtes de sécurité** — CSP, `nosniff`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`.
- **Vocal** — option `ICE_RELAY_ONLY` pour faire tout passer par un relais TURN et masquer les IP entre joueurs.

[Unreleased]: https://github.com/gabrielmustiere/games/compare/v1.2.1...HEAD
[1.2.1]: https://github.com/gabrielmustiere/games/compare/v1.2.0...v1.2.1
[1.2.0]: https://github.com/gabrielmustiere/games/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/gabrielmustiere/games/compare/1d15ef2...v1.1.0
