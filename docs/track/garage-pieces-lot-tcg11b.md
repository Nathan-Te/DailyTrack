# Les pièces du Garage de Track (lots TCG11b et TCG11c)

Règle en vigueur. Maquette : `docs/track/maquettes/personnalisation.html` (lot MQ2) ; rapport du lot : `docs/plateforme/lots/lot-TCG11b-garage-pieces.md`. **Tout se gagne en jouant, aucun achat.** Voitures, couleurs et motifs ne changent pas ; rien n'est reverrouillé.

## Les 34 premières pièces (lot TCG11b ; depuis TCG11c, 77, depuis TCG11d, 101 : voir la dernière section)
| catégorie | pièces à gagner | départ |
|---|---|---|
| Flammes du turbo (6) | bleue, verte, violette, rose, blanche, arc-en-ciel | orange |
| Plaque (3) | noire, dégradée, damier | blanche |
| Traînée (4) | étincelles, ruban, fumée, filantes | aucune |
| Autocollants (10, deux emplacements : portière, malle) | étoile, éclair, flamme, nuage, visage, soleil, lune, fleur, poisson, couronne | aucun |
| Jantes (6, couleur et finition seulement) | noir, bronze, blanc, assortie, lagon, or | argent |
| Klaxon (5, au plus 1,2 s) | fanfare, cloche, coucou, gamme, clown | duo |
| Numéro | 0 à 99 sur la carrosserie (choix libre, sans condition) | aucun |

Le compteur du Garage est « n / 77 gagnées » (`TOTAL_PIECES`, 77 depuis la retouche ci-dessous).

## Deux règles de déblocage (pures, dans `packages/sim`, jamais dans la simulation ni dans le golden)
- **Du Jour** (`piecesDuJour.ts`, `DEBLOCAGES_PIECES`) : jours joués, circuits à l'or, médailles d'auteur (Diamant), plus longue série (7, 14, 21 et 30 jours : `ProgresGarage.serie`, `plusLongueSerie` de `garage.ts`).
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
- **Coût** (mesuré, README du lot) : d'abord traînée coupée au niveau le plus bas et par « Réduire les effets » ; **depuis TCG11d, la traînée reste (raccourcie au niveau le plus bas, atténuée par « Réduire les effets »)** : voir la section TCG11d.
- **Aperçu d'une pièce pas encore gagnée** (donner envie) : un clic sur une pièce verrouillée la fait porter à ta voiture le temps du regard (`piecesEssai` de `main.ts`, jamais enregistré ni envoyé ; fin au changement de catégorie ou d'emplacement, à l'équipement d'une autre pièce et à la fermeture du Garage). Flammes et traînée allument le « Turbo » (la traînée est alors émise comme en roulant), le klaxon se joue, la fiche dit « Aperçu » et la condition pour la gagner. La pièce équipée ne change pas.
- **Arrivée** : la pièce gagnée s'affiche (« Nouvelle pièce », « Essayer » l'équipe, « Voir au Garage » ouvre sa catégorie). **Klaxon** : seulement à l'arrivée du circuit du jour ou de la campagne, **seulement pour soi** (jamais au Salon), par `ouvrirContexteAudio` donc coupé par `muteAudio` sur CrazyGames ; le klaxon `duo` de départ joue pour tout le monde derrière le parcours.
- Textes : `catalogue.base.pieces.fr.ts` / `.en.ts` (à la demande), jamais dans le premier chargement.

## Tests
`packages/sim/test/garagePieces.test.ts` (règles, séries, CrazyGames), `apps/api/test/garagePieces.test.ts` (serveur), `apps/web/test/piecesTcg11b.test.ts`, e2e `garage-pieces.spec.ts` (équiper, courir, débloquer ; **Régression** : le budget Essentiel de la CI de PR est plein, voir `docs/tests.md`), outils `mesure-tcg11b.spec.ts` et `captures-tcg11b.spec.ts` (jamais en CI).

## TCG11c — une personnalisation franche : peinture, livrées, kits, jantes
Rapport et planche : `docs/plateforme/lots/lot-TCG11c-personnalisation.md`. Mêmes principes : tout se gagne en jouant, **rien n'est reverrouillé**, rendu seul (ni simulation, ni rediffusion, ni golden), derrière `parcoursDailyTrack`.
- **Peinture** : finitions brillant, mat, métallisé, nacré, satiné chromé ; deux tons (toit, capot ou bas de caisse) avec sa seconde couleur ; les 8 couleurs de la voiture et 16 de plus (`COULEURS_PIECES`, `voiture/persoDonnees.ts`).
- **Grandes livrées** (douze, en plus des 8 motifs) : flammes, damier, dégradé, larges bandes de rallye, camouflage, éclaboussures, tigre, circuit néon, pixels, vagues, éclairs, lignes de vitesse ; deux teintes réglables (ou automatiques) ; calculées par pixel (`voiture/persoNuanceur.ts`), bords nets à toute distance.
- **Décor** : numéro 0 à 99 (plaques, ou en grand sur les portières, le capot, le toit, l'aileron ; trois tailles, trois polices) ; 18 autocollants sur cinq emplacements, trois tailles.
- **Kits** (vraie géométrie, fondue dans la caisse : aucun appel de rendu de plus) : ailerons (aucun, becquet, GT, haut), lame avant, jupes, capot à prises d'air, deux ou quatre sorties d'échappement ; seulement sur les voitures qui s'y prêtent (`COMPATIBILITE` ; la monoplace n'en a pas). **La conduite ne change pas.**
- **Jantes** : sept formes (plus celle d'origine), leur couleur et leur finition (mate, chromée, satinée).
- **Matériaux** : au Garage, peinture à deux couches et reflets à tous les niveaux de qualité (`persoEnv.ts` au niveau 1) ; en course et à l'arrivée, deux couches aux niveaux 2 et 3 seulement (au niveau 1, reconstruire la voiture au passage de la ligne figeait l'image).
- **Trois configurations gardées** (pièces, couleur, motif ; sur l'appareil seulement) et « Au hasard » (parmi ce qu'on a).
- **Au Garage**, plus de sections « Couleur » et « Motif » à part : les 8 couleurs de la voiture ouvrent « Peinture », les 8 motifs et leur couleur ouvrent « Livrées » ; un motif et une grande livrée s'excluent. Elles gardent leur enregistrement (`ChoixVoiture`), que portent le record et le fantôme. Sans les pièces (production), le Garage est inchangé.
- **Greffe du nuanceur** (`GREFFES`, `persoNuanceur.ts`) : **toujours sur du code, jamais sur un commentaire** (`outils/glsl.ts` les retire à la construction).

### Lisibilité
La règle reste : une voiture se distingue toujours de la piste (ΔE 2000 > 12 sur les huit thèmes, et assez claire la nuit). Douze peintures n'y suffisent pas seules (blanc, noir, rouge, cobalt, jaune, sapin, argent, graphite, bordeaux, turquoise, bleu nuit, or) : elles portent un **liseré clair** à la ceinture de caisse et un léger reflet de contour, comme toute peinture chromée (elle reflète son décor). `apps/web/test/persoLisibilite.test.ts` refait le calcul pour chaque couleur et chaque finition.

### Déblocages (77 à gagner ; 80 avant la retouche « autocollants offerts »)
Offerts dès la première minute : 14 couleurs et « celle de la voiture », finitions brillant et mat, les trois deux tons, livrées flammes, damier, dégradé et rallye, tous les emplacements et tailles, polices classique et carrée, jantes d'origine, cinq et à branches, fini mat, ailerons aucun, becquet et GT.
| catégorie (à gagner) | Du Jour : jours, ors, Diamants, séries | campagne (CrazyGames) : circuits, coupes, Diamants |
|---|---|---|
| Peinture (10) | 7 à 40 jours · 6 ors · série de 7 · 3 Diamants | 8 à 36 circuits · coupes 2 et 4 · 12 Diamants |
| Finitions (3) | 10 jours · 7 ors · 4 Diamants | 9 circuits · coupe 4 · 18 Diamants |
| Livrées (8) | 9 à 36 jours · 9 ors · série de 14 | 11 à 33 circuits · coupes 5 et 6 |
| Jantes (formes 5, finis 2) | 7, 19, 30 jours · 11 ors · séries de 14 et 30 · 10 Diamants | 8 à 28 circuits · 6, 22, 28 Diamants |
| Kits et police (7) | 8 à 16 jours · 15 ors · série de 21 | 9 à 21 circuits · coupes 7 et 8 |
| Flammes, autocollants, plaque, traînée, jantes, klaxon (45) | 34 pièces de TCG11b inchangées, 11 de plus : jusqu'à 55 jours, 12 ors, 8 Diamants | 34 inchangées, 11 de plus : jusqu'à 39 circuits, 30 Diamants |

### Serveur
Aucune table ni colonne nouvelle : les champs rejoignent le JSON de `garage_choices.pieces` (seuls ceux qui ne sont pas de départ). `piecesAutorisees` refuse toute pièce non gagnée ; une valeur inconnue retombe sur la pièce de départ.

### Garage sur ordinateur (retouche TCG11c)
À partir de 1000 × 561 px (`garage--large`, `garage.ts`), trois zones : les voitures à gauche, la voiture au centre (`zoneLibre` la cadre entre les deux plaques), la personnalisation dans sa propre plaque à droite (`.garage__perso`, elle défile seule, onglets sur plusieurs lignes). Dessous, téléphone et tablette étroite gardent la colonne unique. Un changement de taille redessine l'écran.

### Retouche TCG11c : trois autocollants offerts, turbo et traînée refaits
- **Offerts dès le départ** : l'étoile, l'éclair et la flamme (`OFFERTES.sticker = 4` dans `pieces.ts`, avec « aucun » ; les deux tables disent la même chose) : **77 pièces à gagner**. Le premier circuit de la campagne et le premier jour joué donnent désormais les **jantes noires** (`circuits(1)` / `jours(1)`), pour qu'une première « Nouvelle pièce » reste au rendez-vous.
- **Turbo** (`voiture/accessoires.ts`, inspiré du boost de Rocket League) : par échappement un panache en goutte (surface de révolution) dessiné par un nuanceur (cœur blanc très chaud, bord de la couleur choisie, ondulation, bord adouci vu de côté), un noyau, un éclat à la tuyère, un **flash à l'allumage** (éclat qui gonfle, jet qui dépasse, braises) et des braises tant qu'il brûle. `arc` fait tourner la teinte.
- **Traînée** : `ruban` (néon arc-en-ciel), `etincelles` (filet incandescent + étincelles) et `filantes` (étoile filante) sont de **vrais rubans** (un maillage, deux rubans de 26 points, tournés vers la caméra, effilés, effacés) ; `fumee` reste un nuage de bouffées, plus doux. Au Garage, le turbo fait défiler la traînée comme en roulant. Toujours coupée au niveau de qualité le plus bas (`P1`) et par « Réduire les effets » ; rien ne change à la simulation.
- Test de vitesse du générateur (`variete365.test.ts`) : seuil moyen relevé de 800 à 1 000 ms (décision de Nathan ; mesures de CI à 815–870 ms, y compris sur `main`).

## TCG11d — les effets de la voiture : néons, fumée, flammes, traînée, arrivée
**101 pièces à gagner** (77 + 24 : `neon` 8, `fumee` 9, `flammeStyle` 3, `arrivee` 2, `trainee` +2 : `eclairs`, `arcenciel`), cinq catégories nouvelles stockées dans le même JSON `garage_choices.pieces` (aucune table ni colonne : `TABLES_VIDEES`, mentions légales et effacement d'un joueur ne bougent pas ; le serveur vérifie par `piecesAutorisees`, générique). **Offerts dès le départ** : néons violet et cyan, les deux modes de néon, fumée rose, flammes en jet, effet d'arrivée « confettis » ; `ruban` reste une pièce gagnée (série de 7 jours, coupe 4) : le Garage le montre en « Aperçu ». Rendu seul, derrière `PIECES_ACTIVES`, hors du morceau `voiture` (`effetsPieces`, `petarades` y sont exclus dans `vite.config.ts`) : **ne jamais en importer une valeur depuis le premier chargement** (un import partagé fait sortir `fx.ts` ou `audioLogic.ts` en morceaux de plus : +1 Ko).
- **Néons** (`accessoires.ts`) : un seul quadrilatère additif posé au sol sous la caisse (nuanceur, rectangle arrondi), **aucune lumière** ; gain `0,28 + 0,9 × nuit` (francs la nuit, discrets le jour) ; mode `pulse` au rythme du moteur (`regime` = `engineSound(...).rpm`, calculé par `main.ts`) ; `arc` fait tourner la teinte. **Ils restent avec « Réduire les effets »**.
- **Flammes** : cinq styles (`flammeStyle` : goutte, jet à diamants de choc, torche, comète, plume) × six couleurs ; plus longues et plus vives (`0,5 + 2,4 × puissance + 1 × flash`) ; un jet qui grandit à l'entrée d'un turbo ; **forme à part au super turbo** (cône en spirale, `car.turbo`) ; **pétarades** quand on lève le pied à haut régime (gaz > 0,6 → < 0,15 au-dessus de 24 m/s) : 5 à 8 petites flammes, braises et claquements Web Audio (`petarades.ts`, par `ouvrirContexteAudio`, 65 ms entre deux claquements).
- **Traînée** : un vrai ruban lumineux (36 points) plus long et plus lumineux avec la vitesse (`min(1, v / 45)`) ; `ruban`, `etincelles`, `filantes`, `eclairs` (zigzag), `arcenciel` ; remplace la « traînée légère » ; **les traînées déjà gagnées restent acquises** (l'ordre de `PIECES.trainee` ne change pas pour les anciens identifiants).
- **Fumée de pneus** (`effetsPieces.ts`) : onze teintes (classique + dix dont l'arc-en-ciel), posées par `Effects.smokeTint` (`fx.ts`), au dérapage, **au départ** (1,3 s depuis les roues arrière) et au Garage par le bouton « Drift » ; taux par niveau de qualité (`TAUX_QUALITE` = `QUALITY_RATE`, copié, `test/piecesEffets.test.ts` les compare).
- **Arrivée** (seulement pour soi, jamais au Salon, avec le klaxon) : `confettis` aux couleurs de la voiture, `feu` d'artifice (six bouquets devant la voiture, réserve de lueurs), `eclair`.
- **Déblocages** : les deux tables (`piecesDuJour.ts`, `piecesCampagne.ts`) disent la même chose ; les coupes restent dans {2, 4, 5, 6, 7, 8}.
- **« Réduire les effets »** (`settings.reduire`) : flammes et traînée **atténuées de moitié**, **pétarades coupées**, fumée du départ coupée, **néons gardés**. **Niveau de qualité le plus bas** (`P1`) : traînée raccourcie (`legere`, ×0,6), fumées et arrivées au taux de `QUALITY_RATE` (0,25).
- **Coût** (README du lot) : +2 appels de rendu et ≈ 140 triangles à tout niveau ; aucune lumière ajoutée ; Salon sans pièces (aucun surcoût). Budgets : `track.pieces` 44 Ko, `track.garage` 12 Ko (relèvements à valider par Nathan), `track.horsThree` 161,65 Ko pour 162.

