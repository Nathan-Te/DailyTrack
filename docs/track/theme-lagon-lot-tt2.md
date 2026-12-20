# Le thème Lagon (lots TT2 et TT2b)

Dixième thème de Track, **hors de la rotation du jour tant que Nathan ne l'a pas validé** (comme le Volcan : `docs/track/theme-volcan-lot-tt1.md`). Lot TT2 : le Port-Plage (`docs/lots/lot-TT2-port-plage.md`) ; **lot TT2b : il devient le Lagon, un archipel où la mer est le spectacle** (`docs/lots/lot-TT2b-lagon.md`, planche `docs/lots/img/tt2b-avant-apres.jpg`). Nathan : « on ne voit que des grosses boîtes colorées ».

## Hors rotation
- `THEMES_HORS_ROTATION = ["volcan", "lagon"]` (`packages/sim/src/themes.ts`) ; `THEME_NAMES`, la fiche `config/jeux/track.json`, le sac du jour, le Salon n'ont pas changé : **aucun jour, aucun circuit, aucune session ne change**. `themeByName` connaît le thème (`?theme=lagon`, l'admin, les scénarios), **`themeDeRotation` le refuse** ; Salon d'essai : `?mode=salon&salonMinutes=2&theme=lagon`.
- Nom affiché : clé `theme.lagon` du catalogue (« Lagon » / “Lagoon”) ; la fiche n'a pas `nomsThemes` pour lui avant la rotation (elle ne nomme que les thèmes du sac).
- **Entrer dans la rotation** : un lot à part, avec le Volcan ; la campagne ne change pas.

## La mer est un vide
Bas-côtés `void` (35 % des blocs, `openChance` 35 : **mêmes tirages que le Port-Plage**) : y tomber est une chute ordinaire, le jeu joue l'éclaboussure (`OneShot` `"eau"`, `son/extension.ts`). **Aucune physique nouvelle** : `SIM_VERSION` 14, `GENERATOR_VERSION` et golden inchangés. La mer *domine* par le sol et non par le circuit : `terrain: { replat: 7, pente: 0.7 }` (`decor/lagon.ts`, `FormeTerrain` de `decor/commun.ts`) donne des plages étroites qui plongent dans l'eau ; (essayé : plus de vide et de ponts dans le générateur — `terrain.test.ts` refuse : trop peu de bords relevés).

## Trois valeurs (rendu seul)
- **La mer** : turquoise clair sur les hauts-fonds `#35d0a0`, bleu profond au large `#1470c8` (ΔE 2000 à la mesure : route > 20 du large, > 12 de « Lagon » et des peintures sans liseré, néons > 8, `persoLisibilite.test.ts`). **`decor/eau.ts`** : une carte de distance au rivage (`carteDuRivage`, R8, dessinée du terrain) et un shader posé sur le matériau du sol (`onBeforeCompile`) : dégradé de profondeur, **ligne d'écume** au rivage et franges animées, et selon la qualité : **niveau 0 = dégradé + écume seulement** (la tuile ne glisse pas) ; **niveau 1** : houles (deux), reflet du ciel sous l'angle rasant, scintillements de soleil (émissifs : le halo `POST_3.lagon` les attrape) ; **niveau 2** : quatre houles. `composerP1.ts` branche (`module.eau`, `qualite`, `animer`, `dispose`). Coût mesuré : `e2e/mesure-lot-tt2b.mjs` (README du lot).
- **Le sable et le vert** : sable `#e2c88a` (`teinte` : roche sur les triangles raides, sable mouillé près de l'eau), palmiers penchés, îlots. **La route anthracite** `#4c505c`, lignes claires, rebords de pont béton blanc et bleu marine.
- **Ciel** en dégradé, soleil bas et chaud, nuages (`CIEL_3.lagon`), brume longue, pas de variante de nuit.

## Le décor (`scene/decor/lagon.ts`)
Sur la mer : **îlots** (dôme de sable, rochers, palmiers), **aiguilles de roche**, **cabanes sur pilotis** (et leur ponton), **voiliers**, bouées, phare sur son rocher (rare) ; sur le sable : palmiers penchés, rochers, **village de pêcheurs** (maisons blanches, jetée de bois, barques), **un conteneur isolé** de loin en loin. **Plus de murs de conteneurs.** **L'arche de roche** (`plus`) : au milieu de chaque série de trois blocs droits étroits (la figure « sous l'arche »), deux piliers de roche (appui au sol lointain) et un linteau à 9,6 m au-dessus de la route (`PASSAGE_HAUT` 4,6 m) ; règle de pose : rôle `arche-roche`.
**L'horizon** (`FormeHorizon` `"lagon"`, `scene/ciel.ts`) : îles (sable au pied, verdure au sommet, palmiers), arches, phares, voiles, fondus vers la brume.

## Le bord de route vivant (`bordJeu.ts`, paliers 2 et 3)
Pieux de balisage à jets d'eau (à la place des canons : ils jaillissent au décollage) ; **fanions** au vent (couleurs vives, jamais l'orange de la voiture) ; **bouées qui dansent** (`ond` vertical, plus fort près de la voiture ; règle de pose `bouee`) ; **gerbes d'eau** des deux côtés des ponts (blocs droits sans rebords, huit au plus) quand la voiture les franchit ; douze mouettes. **Pas de variante de nuit : le phare ne tourne pas** (la consigne : seulement si le thème en a une).

## Figures (générateur v24, `since: 24`, `only: ["lagon"]`, `figuresLagon.ts`)
`saut-d-ilot` (la **signature** `ilotJump`) : d'un îlot à l'autre au-dessus de l'eau, réception balisée ; `jetee-etroite` : un enchaînement serré sur la jetée ; `virages-pont` : des virages sur un pont ; `sous-l-arche` : trois blocs étroits droits où passe l'arche. Validation : le pilote finit chaque figure (deux sens, trois largeurs) et 24 circuits du jour au Lagon sans circuit de secours (`packages/sim/test/lagon.test.ts`) ; pose : `decorPose.test.ts`, `terrain.test.ts`, `bord.test.ts`.

## Outils
- Planche : `node apps/web/e2e/captures-lot-tt2b.mjs` (vite preview sur 4173 ; `SEULE=<vue>`, `PLANCHE=1`, `AVANT=<dossier>` pour la planche avant / après, `OUT=<dossier>`).
- Coût de l'eau : `node apps/web/e2e/mesure-lot-tt2b.mjs`.
- Vignettes : `npm run campagne:vignettes -w @cdj/web -- --theme lagon --jours AAAA-MM-JJ,…`.
