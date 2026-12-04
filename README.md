# PIXEL TABLE 🃏

Un salon de jeux de société à plusieurs dans le navigateur, dans le même esprit que Pixel Roll. On ouvre un salon, on partage le lien, et tout le monde joue en temps réel. On peut enchaîner plusieurs jeux avec les mêmes potes. Effets pixel art (particules, confettis, sons 8‑bit).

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

Options réglables dans le salon : vies et cartes de départ (tarot), taille de la main et limite de points (8 américain).

## Chat audio

Dans la colonne des joueurs, **REJOINDRE LE VOCAL** demande l'accès au micro et connecte le joueur aux autres participants du vocal (10 au maximum). **MICRO:ON/OFF**, ou la touche `M`, coupe le micro. **QUITTER** sort du vocal. Dans la liste, un haut-parleur indique qui est dans le vocal (barré si son micro est coupé), et l'avatar s'anime quand la personne parle.

- **Pair à pair (WebRTC)** : l'audio va directement d'un navigateur à l'autre, en maillage. Le serveur ne fait que relayer la signalisation (offres SDP et candidats ICE) via le flux SSE. Aucun son ne passe par le serveur.
- **HTTPS obligatoire** : les navigateurs ne donnent le micro qu'en HTTPS (ou sur `localhost`).
- **NAT** : un serveur STUN public suffit dans la plupart des cas. Derrière certains réseaux d'entreprise ou certains réseaux mobiles (NAT symétrique), la connexion peut échouer. Il faut alors un serveur TURN, à déclarer avec la variable `ICE_SERVERS` (JSON), par exemple `ICE_SERVERS='[{"urls":"turn:turn.exemple.fr:3478","username":"u","credential":"p"}]'`.

## Déroulé

1. **Accueil** : cliquer un jeu ouvre un salon `/s/CODE`. On partage ce lien (bouton « COPIER LE LIEN »).
2. **Salon** : n'importe qui choisit le jeu et les options, puis clique sur **LANCER LA PARTIE**. Les joueurs connectés s'assoient par ordre d'arrivée. Au‑delà du maximum, ou si on arrive en cours de partie, on est spectateur.
3. **Fin de partie** : **REVANCHE** relance le même jeu, **CHANGER DE JEU** ramène au salon. Les victoires sont comptées par salon (trophées).
4. Un joueur qui ferme l'onglet garde sa place : il la retrouve en revenant sur le lien (même navigateur). **ABANDONNER LA PARTIE** ramène tout le monde au salon.

## Architecture

| Fichier | Rôle |
|---|---|
| `server.js` | Serveur HTTP natif : statiques, API JSON, flux SSE (une vue par joueur) |
| `games/*.js` | Logique pure de chaque jeu : `create`, `act`, `view`, `isOver` + `meta` (nom, joueurs, options, règles) |
| `public/js/app.js` | Client : accueil, salon, lobby, synchro SSE, aiguillage vers le jeu |
| `public/js/{tarot,huit,yams}.js` | Interface de chaque jeu (`render`, `onEvents`) |
| `public/js/voice.js` | Chat audio WebRTC : micro, connexions pair à pair, indicateur « parle » |
| `public/js/core.js`, `cards.js` | Sprites, avatars, sons, particules ; rendu des cartes et des dés |

**Ajouter un jeu** : un module dans `games/` (à déclarer dans `games/index.js`), une interface dans `public/js/` (à déclarer dans `UIS` et `TILE_ART` de `app.js`), et des tests dans `test/`.

API :

- `GET /api/games` → catalogue (méta des jeux)
- `POST /api/rooms` `{ game? }` → `{ id }`
- `GET /api/rooms/:id/stream?key=…&name=…` → flux SSE (`hello`, `state`, `events`, `join`, `leave`, `signal`, `voice-leave`)
- `POST /api/rooms/:id/lobby` `{ key, game?, options? }` : choix du jeu et des options, hors partie en cours
- `POST /api/rooms/:id/start` `{ key, match? }` : lance (ou relance) la partie
- `POST /api/rooms/:id/act` `{ key, match, action }` : action de jeu, par exemple `{ type: "play", card }`
- `POST /api/rooms/:id/stop` `{ key, match }` : abandon, retour au salon
- `POST /api/rooms/:id/rename` `{ key, name }`
- `GET /api/rtc` → `{ iceServers }` pour WebRTC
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
