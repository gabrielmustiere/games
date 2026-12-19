# Direction artistique — « la salle de jeux de nuit »

Une ludothèque cosy, la nuit, vue en isométrique. Des lampes chaudes sur les tables, un clair de lune froid par la fenêtre, un chat qui dort. Chaque jeu est une table de cette salle.

Tout se voit et se règle dans le bac à sable : `npm start`, puis `/dev/sandbox.html`.

## Les cinq règles

1. **Lisibilité d'abord.** L'état de la partie se comprend en deux secondes. L'information vit dans le DOM, la scène l'illustre.
2. **Une seule lumière.** Clé chaude (la lampe de la table), contre-jour froid (la lune), ambiance nuit. Pas d'autre ombre portée.
3. **Une seule palette.** 30 couleurs, appliquées à toute l'image ; `npm run check:ui` le vérifie pixel par pixel.
4. **Une seule taille de pixel.** `--px` sert à la scène et à l'interface.
5. **Le rendu ne décide rien.** Il lit l'état du serveur. Aucun hasard dans un résultat : `engine/rng.js` ne sert qu'à l'habillage.

## Palette

Source unique : `public/engine/palette.js`. On nomme une couleur, on n'écrit jamais son code.

| Famille | Couleurs |
|---|---|
| Nuit | `nuit0` #0b0d1c · `nuit1` #161a33 · `nuit2` #252a4a · `nuit3` #3a3f6b |
| Bois | `bois0` #3b2219 · `bois1` #5e3624 · `bois2` #8a5634 · `bois3` #b9824f |
| Feutrine verte | `feutre0` #123b2e · `feutre1` #1d5a43 · `feutre2` #2f7d5b |
| Lumière, laiton | `laiton` #e8b04b · `lueur` #ffd98a · `creme` #fff4d6 |
| Accents | `rouge` #c8453a (danger, bluff) · `lune` #4fa3d9 (info, focus) |
| *Extension :* feutrine bordeaux | `vin0` #3a1224 · `vin1` #5f1c33 · `vin2` #8f3145 |
| *Extension :* papier dans l'ombre | `papier0` #a98f6e · `papier1` #dcc79d |
| *Extension :* peaux | `peau0` #7d4a35 · `peau1` #c98d64 · `peau2` #f2c79c |
| *Extension :* sous la lune | `verre` #a9d8e6 · `ardoise` #5d6f9e |
| *Extension :* couleurs de jeu | `violet` #7a4f9a · `feuille` #8fc15a · `orange` #df7a3a · `rose` #e56a9c (réservée : un fondu n'y mène pas) |

**La lumière ne multiplie jamais une couleur.** Chaque couleur a deux rampes de 7 marches, l'une chaude, l'autre froide ; l'éclairage choisit la marche. La marche 4 est la couleur telle qu'on la nomme. Il reste 2 places avant la limite de 32.

Une couleur de jeu (famille, guilde, pigment) est toujours doublée d'un symbole ou d'un texte.

## Échelle et caméra

- `--px` vaut 2 px CSS sur téléphone, 3 sur ordinateur, 4 au-delà de 2200 px de large, arrondi à un nombre entier de pixels physiques (`engine/scale.js`).
- Caméra orthographique, yaw 45°, élévation 30° : les diagonales du sol avancent de 2 texels pour 1.
- Elle est calée sur la grille de texels ; le reste est rendu par un décalage du canvas. L'échelle `ppu` (texels par unité) est entière au repos.
- 1 unité de scène ≈ la largeur d'une carte. Une table fait 3,6 de rayon, son plateau est à 2 de haut.
- Un objet posé sur la table est vu **écrasé de moitié** en hauteur : étirer les chiffres (`sy: 4` pour `sx: 2`).

## Lumière

Réglages par défaut dans `engine/lights.js`.

- **Lampe** : intensité 1,06, cône large, ombre portée 1024². Elle s'incline vers le joueur actif (`lamp.aimAt`).
- **Rebond** : la table renvoie un peu de chaleur autour d'elle, même dans l'ombre.
- **Lune** : entre seulement par la fenêtre, d'en haut à gauche ; ombre portée, coupée en mode lite.
- **Points chauds** (bougies, autres lampes) : 16 au maximum, sans ombre, vacillement par paliers.
- **Plancher des personnages** : jamais sous la marche 3, pour rester lisibles de dos.
- **Suspense** : `lamp.dimTo(0.4)`, pas moins. La révélation passe par `1.35` puis revient à `1`.

## Passes d'image

Dans l'ordre (`engine/post/`) : g-buffer → contours et couleurs → lumières dans l'air → bloom → tilt-shift → retour à la palette.

- **Contours** : teinte sombre de la matière, jamais de noir uniforme ; arêtes du dessus éclairées ; liseré froid hors de la lampe.
- **Bloom** : seulement les surfaces émissives (`glow`).
- **Tilt-shift** : net autour de la table. Coupé en lite.
- **Trame** Bayer 4×4, étroite, attachée au décor et non à l'écran.

## Typographie

- **Pixelify Sans** : grands titres et noms de jeux, à partir de 18 px.
- **Silkscreen** : tous les chiffres en police pixel. Ceux de Pixelify se confondent avec des lettres (5 et S, 2 et Z).
- **Atkinson Hyperlegible** : tout le reste, boutons, pseudos et codes compris. 16 px au minimum, 14 pour une mention.
- Dans la scène : police 5×7 de `engine/pixmap.js`, pour les chiffres des cartes et les plaques.
- Jamais de Press Start 2P.

## Interface

`ui/ui.css` (styles), `ui/skin.js` (cadres dessinés par le code), `ui/components.js` (composants).

| Élément | Classe ou fonction |
|---|---|
| Surfaces | `.panneau` (bois et laiton), `.papier` (règles), `.ardoise` (mots, indices), `.plaque` (noms) |
| Boutons | `.btn` et `laiton` (action principale, une par écran), `rouge` (danger), `nuit` (secondaire), `grand` |
| Copier le lien | `.jeton` |
| Saisie | `.champ`, `choice()` (choix exclusifs) |
| Joueurs | `playerChip()`, `.compteur`, `.connexion[data-etat]` |
| Main | `Hand` : mêmes images que sur la table, flèches ← → puis Entrée |
| Messages | `message()`, `confirmDialog()` (remplace `confirm()`), `pin()` (colle un élément à un objet) |

- Les annonces des joueurs font clignoter leur étiquette (`c.flash`) ; une parole brève s'affiche devant eux (`c.say`), jamais sur leur visage.
- Focus : liseré `lune`, toujours visible. Cibles d'au moins 44 px.
- Tout nouveau couple texte / fond s'ajoute à `TEXT_PAIRS` ; le test refuse moins de 4,5:1. `tools/audit.mjs` le revérifie à l'écran, pendant des parties entières, avec les noms, les cibles et le focus.
- Un choix retenu est enfoncé **et** souligné de laiton : jamais la couleur seule.

## Mouvement et qualité

- Mouvement réduit : les animations arrivent aussitôt à leur fin, la caméra ne glisse pas, rien n'est redessiné au repos.
- Ambiance : `app/ambience.js`, un fond par lieu (`foyer`, `mer`, `pluie`, `radio`), synthétisé, coupé par défaut et muet avec les sons.
- Sans WebGL : `engine.flat`. Rien n'est dessiné, tout le reste vit ; `.pli-texte` devient visible. Ce qui n'existe que sur la table doit donc aussi exister en texte.
- Lite : ni tilt-shift, ni ombre de lune, ni poussière, bloom simplifié. Automatique après 2 s sous 40 i/s, réglable à la main.
- Cartes : arc, rotation, petit rebond, 520 ms. Caméra : 760 ms.

## Lieux

Un seul moteur vit d'un écran à l'autre et montre un **lieu** à la fois (`engine/place.js`) : objets, lumières, mises à jour. `engine.show(lieu)` suspend le précédent ; `lieu.dispose()` rend la mémoire.

- `app/hall.js` : la salle. Colonnes selon la largeur, défilement si besoin, plongeon vers une table.
- `app/table.js` : la table vue de près. Chaises, joueurs, tour en cours, étiquettes. Sert au salon et à la partie.
- `app/profile.js` : le personnage de « Qui es-tu ? ».

L'habillage des tables (feutrine, forme, tapis, objets signature) est dans `games/dressings.js`.

## Porter un jeu

Exemple complet : `public/games/tarot/`. Le cadre commun (places, étiquettes, bulles, fin de partie) est dans `app/match.js`.

| Fichier | Rôle |
|---|---|
| `present.js` | Pur, sans DOM ni three : vue du serveur → statut, commandes, objets à poser. Testé sous Node. |
| `faces.js` | Cartes et pièces dessinées en `Pixmap` : la même image sert à la table et à la main. |
| `scene.js` | Objets → poses, confiées au régisseur (`Director`). |
| `index.js` | `create(c)` → `{ update(view, events, { first }), tag(pid), recap(view), dispose() }`. |

1. Compléter `games/dressings.js` si la table a besoin d'autres objets.
2. Donner à chaque objet un identifiant stable (`c20` de la main au pli) : le régisseur anime la différence. Même état, mêmes poses. `first` : tout se pose d'un coup.
3. Ne jamais montrer une valeur que le serveur n'a pas révélée. Le test de présentation le vérifie sur toutes les vues.
4. Dés : `die.roll(anim, { from, to, value, seed })`, valeur du serveur, graine tirée du tour.
5. Interface : `.manche` en haut, `.dock` en bas (commandes, statut, main). `c.inset({ top, bottom })` donne à la table la place qui reste. Les mises en page suivent la taille du cadre (`@container jeu`), pas celle de la fenêtre.
6. Ce qui se lit sur la table existe aussi en texte (`.pli-texte`), visible sur téléphone couché.
7. Règles en vidéo : légendes en casse normale et sélecteurs de la nouvelle interface dans `games/demos/<jeu>.js`. `c.anchor(nom, point)` rend un objet de la scène désignable (`[data-a="nom"]`).
8. Passer les textes et erreurs de `games/<jeu>.js` en casse normale, sans toucher aux règles.
9. Ajouter le jeu à `READY` (chargement à la demande) dans `games/registry.js`, puis décrire ses coups et ses captures dans `tools/games/<jeu>.mjs` : `npm run check:game -- <jeu>` et `npm run shots:game -- <jeu>` font le reste.
10. Partir de `games/common/handdock.js` (bandeau, commandes, statut, main ou `body` au choix). Autres briques : `tricks.js` (plis), `desk.js` (pupitres), `portrait.js` (cartes à personnage).
11. Jeu d'équipe : `title(view)` donne le titre de fin. Dans `tools/games/<jeu>.mjs`, `sees: true` fournit toutes les mains aux joueurs automatiques.
12. Chiffre ou couleur à lire sur la table : `steady(mesh)`, et pas de chiffre s'il manque des pixels pour le dessiner.
13. Styles propres au jeu : `games/<jeu>/<jeu>.css`, annoncé par `export const css`. Un panneau à droite se déclare avec `c.inset({ right })` ; le bandeau et le bas de l'écran se recentrent seuls.
14. Cartes à choisir avant d'envoyer (écart, échange) : `pressed: true | false` dans `hand.sync`. Jeu de plis sur une surface lumineuse : `plain: true` dans `TrickScene`, les cartes gardent leurs couleurs. Dé à symboles : `new Die({ faces })`.
