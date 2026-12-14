# Changelog

Toutes les évolutions notables de Pixel Table. Format inspiré de [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/) : chaque version porte un titre, et ses changements sont rangés en « Fonctionnel » et « Technique ».

## [Unreleased]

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

[Unreleased]: https://github.com/gabrielmustiere/games/compare/v1.1.0...HEAD
[1.1.0]: https://github.com/gabrielmustiere/games/compare/1d15ef2...v1.1.0
