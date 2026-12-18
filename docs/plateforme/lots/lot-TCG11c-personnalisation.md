# Lot TCG11c (plateforme et Track) — Une personnalisation franche : peinture, livrées, kits, jantes

Branche `claude/plateforme-track-perso-tcg11c`. Règle : `docs/track/garage-pieces-lot-tcg11b.md`, section TCG11c. **Pour les joueurs : rien** (tout est derrière `parcoursDailyTrack`, donc en recette ; la production de Du Jour se comporte comme avant, pour 0,4 Ko de plus).

## La planche : la GT, le rallye et la muscle, quatre configurations chacune
![Douze voitures au Garage](img/tcg11c-planche.jpg)

## Après l'essai de Nathan (16/12)
- **Sur l'aperçu, les livrées, les décors (hors portière et malle), les finitions et le deux tons ne se dessinaient pas.** Le nuanceur était greffé sur deux commentaires repères, que la construction retire sous Linux (CI, aperçu) mais gardait sous Windows (fins de ligne CRLF) : tout marchait en local. La greffe se fait désormais sur du code, `outils/glsl.ts` resserre CRLF comme LF, et deux tests le gardent (`persoGreffe.test.ts` ; le parcours `garage-pieces` lit le nuanceur réellement compilé).
- **Les trois sections « Couleur », « Motif » et « Couleur du motif » ont disparu** (avec les pièces seulement) : les huit couleurs de la voiture sont les premières cases de « Peinture » ; les huit motifs et leur couleur sont en tête de « Livrées ». Un motif et une grande livrée s'excluent.
- **Aucun autocollant n'est offert au départ** : verrouillé, il se regarde sur la voiture sans s'enregistrer.

## Ce qui est fait
- **Peinture** : cinq finitions, deux tons, 24 couleurs. Douze couleurs trop proches d'une piste portent un liseré clair (test sur les huit thèmes et la nuit).
- **Douze grandes livrées** dans le nuanceur, en plus des huit motifs, deux teintes réglables.
- **Numéro** 0 à 99 en grand (quatre emplacements, trois tailles, trois polices) ; 18 autocollants sur cinq emplacements.
- **Kits** en vraie géométrie (aileron, lame, jupes, prises d'air, échappements) et **sept formes de jantes**, avec leur finition.
- **Matériaux** : peinture à deux couches et reflets au Garage à tous les niveaux ; en course et à l'arrivée, aux niveaux 2 et 3.
- **Trois configurations gardées** et « Au hasard ». Aperçu immédiat : la voiture tourne, bouton « Turbo ».
- **Serveur** : les nouveaux champs rejoignent `garage_choices.pieces` (ni table ni colonne nouvelle) ; une pièce non gagnée est refusée. Mentions FR et EN mises à jour.

## La mesure (`mesure-tcg11c.spec.ts`, hors CI)
Profil téléphone (844 × 390 @2, processeur ×4), Chromium en rendu **logiciel** : images par seconde, deux passages, la GT roulant.
| qualité | sans pièce | tout + éclaboussures | tout + camouflage |
|---|---|---|---|
| 1 (la plus basse) | 7,8 · 8,2 | 8,0 · 7,6 | 7,7 · 7,7 |
| 3 | 13,0 · 13,1 | 11,1 · 11,0 | 12,6 · 10,3 |
- **Au niveau le plus bas, l'écart est dans le bruit** : rien n'est coupé. Au niveau 3, 1 à 3 images/s de moins en rendu logiciel. **Non mesuré sur un vrai téléphone.**
- Appels de rendu : aucun de plus. **Salon avec ses cinq robots**, niveau 1 : 4,8 · 4,6 images/s sans pièce, 5,2 · 5,0 avec (ta voiture n'y porte pas ses pièces : même rendu).
- **Coupé au niveau 1** : les matériaux soignés à l'arrivée. Ils figeaient l'image 930 à 1 000 ms au passage de la ligne (rendu logiciel, trois passes), contre 230 à 270 ms sans (une passe à 900).
- **Triangles par voiture**, kit complet (test) : niveau 1, 4 056 à 4 592 (3 650 à 3 972 sans kit) ; niveau 2, 9 240 à 10 740.
- Sans pièce, les dix voitures ont **la même géométrie que sur `main`** (comparaison sommet par sommet, hors CI).

## Les déblocages (77 à gagner depuis la retouche des autocollants offerts, résumé ; détail dans la règle)
| à gagner | Du Jour | campagne (CrazyGames) |
|---|---|---|
| Peinture et finitions (13) | jusqu'à 40 jours, 7 ors, 4 Diamants, série de 7 | jusqu'à 36 circuits, coupes 2 et 4, 18 Diamants |
| Livrées (8) | jusqu'à 36 jours, 9 ors, série de 14 | jusqu'à 33 circuits, coupes 5 et 6 |
| Jantes (formes et finis, 7) | jusqu'à 30 jours, 11 ors, 10 Diamants, série de 30 | jusqu'à 28 circuits, 28 Diamants |
| Kits et police (7) | jusqu'à 16 jours, 15 ors, série de 21 | jusqu'à 21 circuits, coupes 7 et 8 |
| Flammes, autocollants, plaque, traînée, jantes, klaxon (45) | les 34 de TCG11b inchangées, 11 de plus | idem |

Offert dès la première minute : 14 couleurs, mat, les trois deux tons, les livrées flammes, damier, dégradé et rallye, l'aileron GT, les jantes à branches. **Rien n'est reverrouillé.**

## Décisions pour Nathan
1. **Budget à valider** : `track.pieces` passe de 17 à **34 Ko** (30,9 Ko mesurés en CI, à la demande ; `main` : 15,0). Détail dans `budgets.md`. Le premier chargement grossit de 0,4 Ko (161,2 Ko pour 162).
2. **Arrivée au niveau 1** : pas de reflets soignés (à-coup mesuré, voir plus haut). Le brief les demandait à l'arrivée : ils y sont aux niveaux 2 et 3.
3. Les couleurs à liseré restent offertes ou gagnables comme les autres ; le liseré ne s'enlève pas.
4. Chez les autres joueurs (Salon, fantômes) : toujours la voiture, la couleur et le motif (lot PE1).
5. **CI : `jeu fictif (3/3)` rouge**, hors du lot. `packages/sim/test/variete365.test.ts` mesure le temps de génération (moyenne permise : 800 ms) : 822 ms puis 869 ms sur la PR (runs 49822577180 et 49827584196), les autres jobs verts. **Même échec sur `main`** au commit de départ (run 49797839887 : 815 ms ; run 49797356373 : 828 ms). Relancé une fois, non corrigé (règle d'arrêt).

## Vérifié / pas vérifié
- Tests : règles et déblocages, serveur (SQLite et libSQL), lisibilité (chaque couleur et finition), kits (triangles, silhouette, vue capot, dix voitures), e2e `garage-pieces.spec.ts` dont le scénario demandé, avec la GT (serveur local). La planche et les mesures viennent d'un build Windows, qui dessinait ces pièces : elles restent valables.
- Sous Windows, des tests du dépôt échouent aussi sur `main` (chemins, fins de ligne) : la CI Linux fait foi.
- Non vérifié : un vrai téléphone, le service CrazyGames réel. Les effets (néons, fumée, flammes plus fortes) sont le lot suivant.

## Scénario de test
Aperçu de la PR, `/track/?menu` (passer le tutoriel), puis Garage. **La GT (« Moray ») se gagne à 10 jours joués : sur un aperçu neuf elle est verrouillée** (le joueur « Démo » n'y existe pas). Faire le scénario sur la **Sparrow**, qui accepte tous les kits : mat, deux tons, livrée flammes, 72 en grand sur les portières, aileron GT, jantes à branches (offerts dès le départ) ; « Garder » ; faire le circuit du jour.
