# PIXEL TABLE 🃏

Un salon de 14 jeux de société à plusieurs dans le navigateur, dans le même esprit que Pixel Roll. On ouvre un salon, on partage le lien, et tout le monde joue en temps réel. On peut enchaîner plusieurs jeux avec les mêmes potes.

Chaque jeu a **son univers en pixel art** : un décor animé à plusieurs plans de parallaxe, ses cadres, ses textures, ses pièces illustrées, ses effets et ses sons 8‑bit. Et chaque jeu s'apprend en regardant ses **règles en vidéo** : de courtes séquences commentées, faites d'images du jeu lui‑même. Tout est dessiné par le code : aucun fichier image.

- **Aucune dépendance** : Node.js ≥ 18 uniquement.
- **Pas de base de données** : les salons vivent en mémoire et disparaissent après 12 h d'inactivité.
- **Pas de triche** : toute la logique tourne côté serveur (mélanges et dés avec `crypto.randomInt`). Chaque joueur reçoit **sa propre vue** : personne ne reçoit la main des autres. Chaque joueur a une clé secrète locale, les autres ne voient que son identifiant public.

## Lancer

```bash
npm start            # http://localhost:3000
PORT=8080 npm start  # autre port
npm run dev          # redémarre à chaque modif du serveur
npm test             # tests des règles et du serveur (node:test)
```

## Jeux

| Jeu | Joueurs | En bref |
|---|---|---|
| **Tarot africain** | 2‑5 | 22 cartes (atouts 1‑21 + Excuse à 0 ou 22). On annonce ses plis, et on perd une vie par pli d'écart. Les manches passent de 5 cartes à 1, puis on recommence. À 1 carte, elle est « sur le front » : on voit celles des autres, pas la sienne. Le dernier à annoncer ne peut pas faire tomber le total juste. |
| **8 américain** | 2‑8 | On pose une carte de même couleur ou de même valeur. 8 = joker qui change la couleur, 2 = +2 cumulable, Valet = passe, As = inverse le sens. Il faut crier « CARTE ! » quand il en reste une, sinon on peut être dénoncé (+2). Pénalités : les cartes restantes, et le plus petit score gagne à la limite. Deux jeux de cartes à partir de 6 joueurs. |
| **Yams** | 1‑8 | 5 dés, 3 lancers par tour (on garde les dés qu'on veut), 13 cases à remplir, et un bonus de 35 à 63 points en haut de la grille. |
| **Minimax** | 2‑8 | Grille de 12 cartes cachées (‑2 à 12). On pioche ou on prend la défausse pour échanger ; 3 cartes identiques en colonne disparaissent. Celui qui retourne tout ferme la manche, et ses points sont doublés s'il n'est pas le plus bas. Le plus petit total gagne. |
| **Surchauffe** | 2‑8 | Stop ou encore : on ajoute des cartes énergie à son réacteur. Un doublon et il surchauffe (0 point), 7 valeurs différentes et c'est l'hyperespace (+15). Cartes GEL, TURBO, BOUCLIER, boosts et ×2. |
| **Oracles** | 4‑10 | Deux guildes, 25 mots. L'oracle donne un indice d'un mot et un nombre, sa guilde révèle les mots. Mots adverses, neutres, et un mot maudit qui fait perdre. |
| **Dés menteurs** | 2‑8 | Le jeu traditionnel (dudo) : enchères sur les dés cachés de toute la table, pacos jokers, DUDO, PILE et palifico. Le dernier avec des dés gagne. |
| **Fréquence** | 2‑10 | Un émetteur voit une fréquence secrète sur un spectre (« GLACÉ ↔ BRÛLANT ») et donne un indice ; les autres règlent ensemble l'aiguille. En coop ou en deux équipes. |
| **Abysses** | 3‑5 | Jeu de plis coopératif : l'équipage doit remporter des cartes précises avec le bon joueur, dans le bon ordre, avec une seule communication chacun. La profondeur augmente à chaque plongée réussie. |
| **Complot** | 2‑6 | Deux personnages cachés, de l'or, des actions de personnage qu'on peut bluffer, contester ou contrer. Le dernier à la cour gagne. |
| **Mutinerie** | 5‑10 | Rôles cachés sur un navire : les loyaux veulent réussir 3 expéditions, les mutins les saboter. Vote des équipages, sabotages anonymes, et une vigie qui connaît les mutins. |
| **Néon** | 1‑8 | Roll & write : 4 tubes à allumer de gauche à droite avec les dés. Tout le monde joue à chaque lancer. On ferme un tube après 5 cases, la partie s'arrête à 2 tubes fermés ou 4 pénalités. |
| **Palette** | 2‑4 | On prend des pigments dans des pots, on les range sur ses lignes de préparation, et chaque ligne complète peint une case de sa fresque. Points d'adjacence, malus du sol, bonus de fin. |
| **Piment** | 3‑8 | Jeu de plis à pénalités : 4 couleurs de 1 à 10 et 20 piments de 1 à 20, sans atout. On refile des cartes à son voisin à l'aveugle, puis le dé désigne le Piment du diable (un 7 qui vaut 40). Chaque piment ramassé coûte sa valeur, le plus petit total gagne. |

Options réglables dans le salon : vies et cartes de départ (tarot), taille de la main et limite de points (8 américain), fin de partie (Minimax, Surchauffe, Abysses), nombre de dés, PILE et palifico (Dés menteurs), mode et manches (Fréquence), vigie (Mutinerie), fin par manches ou par points (Piment).

Partout, un joueur hors ligne ne bloque pas la partie : un bouton permet de le faire jouer (ou passer) à sa place. Un joueur n'est considéré absent qu'après 20 secondes sans onglet ouvert : une page rechargée ou un téléphone en veille ne laisse pas les autres jouer à sa place. Les mécaniques s'inspirent de jeux connus, mais les noms, thèmes et visuels sont originaux.

## Un univers par jeu

| Jeu | Décor |
|---|---|
| Accueil | Nuit étoilée sur les collines, constellations de jeux, chaumière éclairée |
| Tarot africain | La savane au coucher du soleil : acacias, girafes, point d'eau ; la nuit tombe au fil des manches |
| 8 américain | Road trip au crépuscule : route du désert, diner et néons |
| Yams | Casino de bord de mer des années folles |
| Minimax | La banquise sous l'aurore boréale |
| Surchauffe | En orbite : la fusée, son réacteur et l'hyperespace |
| Oracles | L'observatoire des mages, entre Soleil et Lune |
| Dés menteurs | Une auberge dans les Andes |
| Fréquence | La station de radio pirate, de nuit sur la colline |
| Abysses | Plongée en sous-marin : l'eau s'assombrit avec la profondeur |
| Complot | Le château, une nuit de pleine lune |
| Mutinerie | Un trois-mâts en pleine mer : la tempête monte avec les refus |
| Néon | La ville des néons, une nuit de pluie |
| Palette | L'atelier du fresquiste, un matin d'été dans le Sud |
| Piment | Un marché de nuit : étals sous les guirlandes, piments qui sèchent, et le grill qui s'embrase quand tombe le Piment du diable |

Le décor réagit à la partie (un pli gagné fait s'envoler les oiseaux de la savane, un sabotage fait tonner l'orage…) et suit la souris, le défilement, ou se balance doucement sur téléphone. `/scene/<jeu>` affiche un décor seul, en plein écran (flèches ← → pour passer de l'un à l'autre). Sur une machine lente, le décor baisse tout seul sa cadence ; avec « réduire les animations » activé dans le système, il devient une image fixe et les animations d'interface sont coupées.

## Règles en vidéo

Bouton **?** sur chaque tuile de l'accueil, **COMMENT JOUER ?** dans le salon, **RÈGLES ▶** pendant la partie, ou directement `/regles/<jeu>`.

Chaque jeu a un scénario découpé en chapitres (le but, chaque étape d'un tour, les cas particuliers, le décompte, la fin). Le lecteur rejoue ce scénario **dans la vraie interface du jeu** : une caméra cadre la zone utile, un pointeur clique pour de vrai, une légende explique. Lecture / pause (espace ou clic sur la vidéo), plan par plan (← →), vitesse, boucle sur un chapitre, et un onglet **MÉMO** pour relire les règles en texte.

Les scénarios sont joués par le serveur avec le **vrai moteur du jeu** (`games/demos/<jeu>.js`) : une vidéo ne peut pas montrer un coup interdit, et elle suit automatiquement l'apparence du jeu. Les tests rejouent tous les scénarios.

## Chat audio

Dans la colonne des joueurs, **REJOINDRE LE VOCAL** demande l'accès au micro et connecte le joueur aux autres participants du vocal (10 au maximum). **MICRO:ON/OFF**, ou la touche `M`, coupe le micro. **QUITTER** sort du vocal. Dans la liste, un haut-parleur indique qui est dans le vocal (barré si son micro est coupé), et l'avatar s'anime quand la personne parle.

- **Pair à pair (WebRTC)** : l'audio va directement d'un navigateur à l'autre, en maillage. Le serveur ne fait que relayer la signalisation (offres SDP et candidats ICE) via le flux SSE. Aucun son ne passe par le serveur.
- **HTTPS obligatoire** : les navigateurs ne donnent le micro qu'en HTTPS (ou sur `localhost`).
- **NAT** : un serveur STUN public suffit dans la plupart des cas. Derrière certains réseaux d'entreprise ou certains réseaux mobiles (NAT symétrique), la connexion peut échouer. Il faut alors un serveur TURN, à déclarer avec la variable `ICE_SERVERS` (JSON), par exemple `ICE_SERVERS='[{"urls":"turn:turn.exemple.fr:3478","username":"u","credential":"p"}]'`.
- **Adresses IP** : en pair à pair, chaque participant du vocal peut voir l'adresse IP des autres. Avec un TURN déclaré, `ICE_RELAY_ONLY=1` fait tout passer par le relais : plus aucune IP n'est échangée entre joueurs.

## Déroulé

1. **Accueil** : cliquer un jeu ouvre un salon `/s/CODE`. On partage ce lien (bouton « COPIER LE LIEN »). Le **?** d'une tuile ouvre ses règles en vidéo.
2. **Salon** : n'importe qui choisit le jeu et les options, puis clique sur **LANCER LA PARTIE**. Les joueurs connectés s'assoient par ordre d'arrivée. Au‑delà du maximum, ou si on arrive en cours de partie, on est spectateur.
3. **Fin de partie** : **REVANCHE** relance le même jeu, **CHANGER DE JEU** ramène au salon. Les victoires sont comptées par salon (trophées).
4. Un joueur qui ferme l'onglet garde sa place : il la retrouve en revenant sur le lien (même navigateur). **ABANDONNER LA PARTIE** ramène tout le monde au salon.

## Architecture

| Fichier | Rôle |
|---|---|
| `server.js` | Serveur HTTP natif : statiques, API JSON, flux SSE (une vue par joueur) |
| `games/*.js` | Logique pure de chaque jeu : `create`, `act`, `view`, `isOver` + `meta` (nom, joueurs, options, règles) |
| `games/demos/*.js` | Règles en vidéo : un scénario par jeu, joué avec le vrai moteur (`index.js` : la boîte à outils) |
| `games/data/` | Listes de mots (Oracles) et de spectres (Fréquence) |
| `public/js/app.js` | Client : accueil, salon, lobby, synchro SSE, aiguillage vers le jeu, ambiance (thème + décor) |
| `public/js/<jeu>.js`, `public/css/<jeu>.css` | Interface de chaque jeu (`render`, `onEvents`, `reset`, `tile`), son thème et ses styles |
| `public/js/scenes/<jeu>.js` | Décor animé de chaque jeu |
| `public/js/pix.js` | Boîte à outils pixel art : hasard déterministe, tramage, formes, sprites, paysages, textures, cadres, police 3×5 |
| `public/js/scene.js` | Moteur de décors : calques et parallaxe, particules d'ambiance, fondu entre scènes, vignettes |
| `public/js/theme.js` | Thèmes : cadres, textures et images générés par le code, exposés au CSS en variables |
| `public/js/fx.js` | Effets : particules (étincelles, bulles, pièces, fumée…), pluies, ondes, textes flottants, flash, secousse |
| `public/js/symbols.js` | Police de symboles 8×8 fabriquée par le code (flèches, triangles, ✓ ∞ ≤…), en complément de Press Start 2P |
| `public/js/rules.js`, `public/css/rules.css` | Lecteur des règles en vidéo |
| `public/js/core.js`, `cards.js` | Identité locale, sprites communs, avatars costumés selon le jeu, sons ; dos de carte et dé partagés |
| `public/js/voice.js` | Chat audio WebRTC : micro, connexions pair à pair, indicateur « parle » |
| `public/style.css` | Socle graphique : variables de thème `--t-*`, panneaux, boutons, cartes, dés |

**Ajouter un jeu** :

1. La logique dans `games/<jeu>.js` (à déclarer dans `games/index.js`), avec ses tests dans `test/`. `act` reçoit en 5e argument `env.online(pid)` pour gérer les absents.
2. L'interface dans `public/js/<jeu>.js` (à déclarer dans `UIS` de `app.js`) : `render(root, c)`, `onEvents(list, by, c)`, `reset()`, `tile()`. Le contexte `c` donne la vue, les joueurs, `c.act`, les sons `c.sfx`, les effets `c.fx` et le décor `c.scene` (`pulse`, `param`).
3. Le thème : `defineTheme('<jeu>', …)` dans l'interface pour les cadres, textures et images générés, et `public/css/<jeu>.css` (à lier dans `index.html`) qui redéfinit les variables `--t-*` sous `[data-theme="<jeu>"]`. Toutes les règles CSS d'un jeu commencent par son préfixe de classes ou par `[data-theme="<jeu>"]`.
4. Le décor dans `public/js/scenes/<jeu>.js` (à ajouter à la liste `KNOWN` de `scene.js`) : `init(S)` construit les calques, `frame(g, S, st)` dessine une image, `pulse` réagit au jeu.
5. Les règles en vidéo dans `games/demos/<jeu>.js` : `d.start`, `d.act`, `d.chapter`, `d.shot` (voir l'en-tête de `games/demos/index.js`). `test/demos.test.js` les vérifie tous.

Le Tarot africain (`tarot.js` dans chacun de ces dossiers) sert d'exemple complet.

API :

- `GET /api/games` → catalogue (méta des jeux)
- `GET /api/demos/<jeu>` → règles en vidéo : `{ id, name, me, players, chapters: [{ title, lines, shots }] }`
- `POST /api/rooms` `{ game? }` → `{ id }`
- `GET /api/rooms/:id/stream?name=…` avec le cookie `pt_key` (clé secrète, jamais dans l'URL) → flux SSE (`hello`, `state`, `events`, `join`, `leave`, `signal`, `voice-leave`)
- `POST /api/rooms/:id/lobby` `{ key, game?, options? }` : choix du jeu et des options, hors partie en cours
- `POST /api/rooms/:id/start` `{ key, match? }` : lance (ou relance) la partie
- `POST /api/rooms/:id/act` `{ key, match, action }` : action de jeu, par exemple `{ type: "play", card }`
- `POST /api/rooms/:id/stop` `{ key, match }` : abandon, retour au salon (joueurs assis seulement, sauf si aucun n'est présent)
- `POST /api/rooms/:id/rename` `{ key, name }`
- `GET /api/rtc` → `{ iceServers, iceTransportPolicy? }` pour WebRTC
- `POST /api/rooms/:id/voice` `{ key, cid, type }` : `join` (→ `{ peers }`), `leave`, `mute` `{ muted }`, `signal` `{ to, data }`. Le `cid` identifie la connexion SSE (événement `hello`). Les signaux arrivent par les événements SSE `signal` et `voice-leave`.

## Déploiement

Même mécanique que roll : `./deploy.sh` déploie ce qui est **poussé sur git**. Il clone ou met à jour le dépôt sur le serveur, lance Docker Compose sur `127.0.0.1:$PROJECT_PORT`, puis ajoute le site au Caddy hôte.

Une seule fois :

1. Enregistrement DNS du domaine choisi → IP du serveur.
2. `cp environments/prod/.env.script.example environments/prod/.env.script`, puis vérifier les valeurs : domaine, URL du dépôt, et `PROJECT_PORT` libre sur le serveur (roll utilise déjà 9019).

Puis à chaque mise à jour :

```bash
git push && ./deploy.sh
```

Limite connue : les salons sont en mémoire. Un déploiement ou un redémarrage efface les parties en cours.

## Sécurité

- **Identité** : chaque navigateur tire une clé secrète de 128 bits (localStorage). Le serveur n'en montre qu'un identifiant dérivé (SHA-256), et la clé voyage dans le corps des requêtes ou dans un cookie `SameSite=Strict`, jamais dans une URL.
- **Entrées** : les corps JSON sont réduits à des données inertes (pas de clés héritées comme `__proto__` ou `toString`, profondeur et tailles bornées). Si une action lève une exception, l'état de la partie est restauré et la requête est refusée, sans arrêter le serveur.
- **Secrets de jeu** : chaque joueur reçoit sa propre vue, et un spectateur ne voit rien de caché. Pour agir, il faut avoir un onglet ouvert : impossible de se faire passer pour absent tout en jouant.
- **Abus** : débit limité par IP (création de salons, codes inexistants, actions, flux), 5 onglets par joueur et 30 flux par IP. Un salon où aucune partie n'a été jouée est supprimé au bout de 10 min sans connexion.
- **Navigateur** : en-têtes CSP (scripts du site seulement), `nosniff`, interdiction d'affichage en iframe, `Referrer-Policy: same-origin`. Les pseudos sont filtrés côté serveur et échappés côté client.

Variables d'environnement : `PORT`, `ICE_SERVERS`, `ICE_RELAY_ONLY=1`, `AWAY_GRACE_MS` (délai avant qu'un joueur soit absent, 20000 par défaut), `TRUST_PROXY=1` (derrière un reverse proxy, l'IP du client est lue dans `X-Forwarded-For`, utile pour les limites de débit). Ne l'activer que si le serveur n'est joignable qu'à travers le proxy, comme dans `environments/prod/compose.yaml`.
