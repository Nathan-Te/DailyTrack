# Les pièces du Garage de Track (lot TCG11b)

Règle en vigueur. Maquette : `docs/track/maquettes/personnalisation.html` (lot MQ2) ; rapport du lot : `docs/plateforme/lots/lot-TCG11b-garage-pieces.md`. **Tout se gagne en jouant, aucun achat.** Voitures, couleurs et motifs ne changent pas ; rien n'est reverrouillé.

## Les 34 pièces (hors celles de départ, offertes)
| catégorie | pièces à gagner | départ |
|---|---|---|
| Flammes du turbo (6) | bleue, verte, violette, rose, blanche, arc-en-ciel | orange |
| Plaque (3) | noire, dégradée, damier | blanche |
| Traînée (4) | étincelles, ruban, fumée, filantes | aucune |
| Autocollants (10, deux emplacements : portière, malle) | étoile, éclair, flamme, nuage, visage, soleil, lune, fleur, poisson, couronne | aucun |
| Jantes (6, couleur et finition seulement) | noir, bronze, blanc, assortie, lagon, or | argent |
| Klaxon (5, au plus 1,2 s) | fanfare, cloche, coucou, gamme, clown | duo |
| Numéro | 0 à 99 sur la carrosserie (choix libre, sans condition) | aucun |

Le compteur du Garage est « n / 34 pièces gagnées » (`TOTAL_PIECES`).

## Deux règles de déblocage (pures, dans `packages/sim`, jamais dans la simulation ni dans le golden)
- **Du Jour** (`pieces.ts`, `DEBLOCAGES_PIECES`) : jours joués, circuits à l'or, médailles d'auteur (Diamant), plus longue série (7, 14, 21 et 30 jours : `ProgresGarage.serie`, `plusLongueSerie` de `garage.ts`).
- **Campagne** (`piecesCampagne.ts`, `DEBLOCAGES_PIECES_CAMPAGNE`) : circuits finis (1 à 37 sur 40), fin de coupe (les 5 circuits), Diamants.
- **Sur Du Jour : l'une ou l'autre suffit** (`piecesGagneesDuJour`, comme PDJ1). **Sur CrazyGames : la campagne seule** (`garageCrazyGames.ts`, `piecesCampagne`). Une ligne de table à changer pour ajuster ; **jamais vers le haut pour une pièce déjà donnée**.
- Fichiers séparés exprès : le premier chargement et le menu ne portent pas ces tables (budgets, `docs/plateforme/budgets.md`).

## Le serveur garde et vérifie
- Colonne **`garage_choices.pieces`** (JSON, dernier choix par minute comme la voiture) : une colonne et non une table, donc couverte par `TABLES_VIDEES`, l'effacement d'un joueur et le changement de code (`apps/api/src/db.ts`, `remiseAZero.ts`).
- `GET /api/garage` renvoie `pieces: { gagnees }` **recalculé à partir des parties du joueur** (Du Jour : une lecture indexée de plus, `campaign_runs`, ≤ 40 lignes) ; `PUT /api/garage` n'enregistre que des pièces **gagnées** (`piecesAutorisees` : une autre retombe à la pièce de départ) ; la réponse d'un envoi porte `garage.pieces.nouvelles` (la campagne n'est relue que si une pièce de Du Jour vient d'apparaître).
- CrazyGames : `/api/garage` est dans `ROUTES_CRAZYGAMES.track` (règle de la campagne côté service) ; le client CrazyGames n'envoie pas ses choix (comme au lot TCG5) : tout passe par la sauvegarde du compte (`cdj:track:garage`). Une pièce de la campagne équipée sur Du Jour peut être ramenée au départ par le serveur tant que les parties de campagne ne l'ont pas atteinte : l'appareil se resynchronise.
- Mentions légales (fr et en) : le choix de pièces est gardé avec le choix de voiture. Test : `apps/portail/test/mentions.test.ts`.

## La plaque : le pseudo n'est montré que sur sa propre voiture
Le serveur n'a **pas de filtre de mots** : le pseudo d'un autre ne s'affiche jamais sur une plaque. La plaque porte le pseudo du joueur sur **sa** voiture seulement (jamais au Salon, jamais sur un fantôme) ; sans pseudo, « TRACK ». Chez les autres (Salon, fantômes) : lot PE1.

## En jeu
- **Derrière `parcoursDailyTrack`** (`PIECES_ACTIVES` dans `main.ts` : `VITE_PRODUCTION !== "1"` et parcours ou menu principal) : **la production de Du Jour est identique** (l'empaqueteur retire tout). Les modules (`piecesChoix`, `piecesAspect`, `accessoires`, `piecesEnJeu`, `klaxon`, `arriveePieces`, `garagePieces`, `piecesCampagne`, `pieces`) sont chargés **à la demande** et hors du morceau `voiture` (`vite.config.ts`, `manualChunks`) ; ligne de budget `track.pieces`.
- **Flammes, plaque, traînée** : `accessoires.ts`, posés en enfant de la voiture ; **numéro, autocollants, jantes** : le nuanceur de livrée (`nuanceurLivree.ts`, `modele.ts`). Au Garage, la course est figée : les flammes (bouton « Turbo ») vivent sur le temps réel de l'image.
- **Coût** (mesuré, README du lot) : traînée coupée au niveau de qualité le plus bas (P1) et par « Réduire les effets » ; flammes gardées.
- **Aperçu d'une pièce pas encore gagnée** (donner envie) : un clic sur une pièce verrouillée la fait porter à ta voiture le temps du regard (`piecesEssai` de `main.ts`, jamais enregistré ni envoyé ; fin au changement de catégorie ou d'emplacement, à l'équipement d'une autre pièce et à la fermeture du Garage). Flammes et traînée allument le « Turbo » (la traînée est alors émise comme en roulant), le klaxon se joue, la fiche dit « Aperçu » et la condition pour la gagner. La pièce équipée ne change pas.
- **Arrivée** : la pièce gagnée s'affiche (« Nouvelle pièce », « Essayer » l'équipe, « Voir au Garage » ouvre sa catégorie). **Klaxon** : seulement à l'arrivée du circuit du jour ou de la campagne, **seulement pour soi** (jamais au Salon), par `ouvrirContexteAudio` donc coupé par `muteAudio` sur CrazyGames ; le klaxon `duo` de départ joue pour tout le monde derrière le parcours.
- Textes : `catalogue.base.pieces.fr.ts` / `.en.ts` (à la demande), jamais dans le premier chargement.

## Tests
`packages/sim/test/garagePieces.test.ts` (règles, séries, CrazyGames), `apps/api/test/garagePieces.test.ts` (serveur), `apps/web/test/piecesTcg11b.test.ts`, e2e `garage-pieces.spec.ts` (équiper, courir, débloquer ; **Régression** : le budget Essentiel de la CI de PR est plein, voir `docs/tests.md`), outils `mesure-tcg11b.spec.ts` et `captures-tcg11b.spec.ts` (jamais en CI).
