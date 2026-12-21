# Les murs : le ruban en production (lot TM4)

Règle en vigueur ; l'essai qui l'a décidé : [essai-loopings-murs-lot-tm3.md](essai-loopings-murs-lot-tm3.md). **Murs partout, loopings dans la campagne seulement** (décision de Nathan). Ce lot : un circuit à murs est jouable, classable, rejoué par le serveur. Pas encore tiré par le générateur du jour (lot suivant).

## Deux modèles de roulage, un seul circuit
- **La route** : `stepCar` sur le champ de hauteurs (tout ce qui existait). **Le ruban** : `ruban.ts` (table de repères tous les 0,5 m, force normale, décrochage), pour les seules sections de mur.
- **Un mur est un bloc de la grille** : `WL` / `WR` (mur à gauche / à droite, **3 cellules de suite au moins** : rampe d'une cellule, tenue, rampe d'une cellule) ; `L2/w`, `L3/w`, `R2/w`, `R3/w` : un virage large ou ample relevé en mur du côté extérieur, section à lui seul. Le parseur (`track.ts`, `construireSectionsMur`) rend `Track.murs` (`SectionMur[]`, données pures) et refuse : moins de 3 cellules, début ou fin de circuit, voisin vide / saut / bosse / cuve / effet / obstacle, largeur variable, repère (`@start`, `@cp`, `@finish`), dévers ou bombé avant, revêtement.
- **Passage** (`race.ts` → `race.murs`, `null` sans mur) : `stepCar` roule jusqu'au plan d'entrée de la section, la voiture passe alors au ruban (`entree`, même position, cap, vitesse) ; à la sortie (route plate, roulis 0) ou si elle décroche (sous 3 pas de force normale négative), `stepCar` reprend. **Porche** (`MUR_PORCHE` 1,8 m) : sol plat aux bords de la section, pour que les roues y soient encore au moment du passage ; ailleurs un bloc de mur est du vide (`NO_GROUND`, `collide` faux) et `voidY` descend de `largeur / 2`.
- **Mesuré** : le mur tient dès ≈ 23,7 m/s sans gaz (passe à 28 m/s de départ, entrée ≈ 21 m/s : glisse, décroche, tombe, une reprise) ; passage route↔mur sans à-coup (< 0,12 m et < 0,6 m/s par pas, testé).

## Le marqueur du modèle de roulage : le circuit lui-même
**`SIM_VERSION` reste 14, la rediffusion ne change pas.** Raisons : (1) la rediffusion ne contient que des commandes ; le modèle est fixé par le circuit, que le serveur reconstruit depuis `trackId` ; (2) aucun circuit d'avant ne porte `WL` / `WR` / `/w` : les jours figés, leurs rediffusions et le golden des versions passées sont inchangés (précédent TM1 et TM2) ; (3) monter la version invaliderait toutes les rediffusions déjà enregistrées. **Règle : tant qu'aucun jour à murs n'est servi, la physique des murs se règle librement ; dès qu'un jour à murs est servi (lot suivant), la changer demande de monter `SIM_VERSION` ou la version du générateur, comme la route.**

## Chargé à la demande
`race.ts` / `track.ts` / `world.ts` n'importent que `moteurMurs.ts` (registre de quelques lignes). Le moteur (`murs.ts`, ≈ 10 Ko : ruban par section, passage, reprise) s'installe (`installerMurs()`) : le serveur (`cdj.ts`) au chargement, le jeu par `import("./murs/rendu")` **seulement pour un circuit à murs**, les tests à la main. `index.ts` n'exporte pas `murs.ts` (`packages/sim` est `sideEffects: false`).

## Pilote, figures, essai
- **Pilote** (`autopilot.ts`) : sur un mur, le volant est `volantRuban` (`ruban.ts`, fusionné de l'essai) et le gaz plein ; `calm` autour des murs. Tout circuit à murs de `murs.test.ts` est fini sans reprise.
- **Figures** (`figuresMurs.ts`, **hors `FIGURES`** : le générateur ne les tire pas) : `mur-virage` (`L2/w` ou `L3/w`), `mur-vide` (4 ou 6 cellules dont l'empreinte est du vide), `mur-entre-sauts`. Circuit d'essai `essai-murs` (`createMursTrack`), adresse **`?scenario=murs`** ; à l'arrivée, la rediffusion part en `POST /api/essai-murs` (le serveur la rejoue et rend le temps ; **rien n'est stocké ni classé** ; le chemin est `/api/essai-murs` et non `/api/essai/…` : le préfixe `/api/essai` est celui du jeu fictif de la CI (`scripts/jeu-fictif.mjs`), qui aurait pris la route : un classement imposerait table, remise à zéro, effacement d'un joueur et mentions légales, donc le lot du classement des murs).

## Rendu
La scène voit un bloc de mur comme un vide (`vueMurs.ts`) ; la route couchée est un maillage dessiné d'après le ruban (`murs/rendu.ts`, à la demande : vibreurs, route, pointillés, parapets de 1,2 m, dalle) sur la palette P1 du thème. Caméra : `CAMERA_ROLL_FOLLOW_MUR` 0,55 (≈ 51°, retenu à l'essai) contre 0,6 ailleurs. Télémétrie sur mur (`telemetrie` de `murs/rendu.ts`) : les roues dans le plan de la voiture couchée, donc traces, fumée, néons et flammes suivent le mur. `turbo`, `fx` et `cut` de `CarState` sont figés pendant un mur ; pas de plaque ni d'obstacle sur un mur.

## Limites connues
Pas de collision entre couches (une route peut en croiser une autre) ; la miniature d'un circuit à murs n'a pas de mur ; ressenti sur téléphone non mesuré.
