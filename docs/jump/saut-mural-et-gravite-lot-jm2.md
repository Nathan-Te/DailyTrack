# Saut mural (mur accrocheur) et inversion de gravité (lot JM2)

Fiche de référence du lot JM2 de Jump. Le `CLAUDE.md` de `packages/jump-sim` n'en garde que le titre et le renvoi ; **la règle est ici**. Le rapport du lot (mesures, captures) est le README de la PR. Modèle précédent : [plateformes-mobiles-lot-jm1.md](plateformes-mobiles-lot-jm1.md).

## Ce qui existait déjà, et le choix fait (à valider par Nathan)
**Le saut mural existe depuis le lot 1** : contre n'importe quel mur plein, en l'air, sauter rebondit à l'opposé et vers le haut (`wallJumpX` 340, `wallJumpY` 680), avec un glissement (`slideSpeed` 171 ≈ 5 tuiles/s) et un instant de grâce (`wallCoyote`) ; le tutoriel avait déjà « Rebondis », et le catalogue des cheminées (étiquette `mural`).
La demande disait « seules certaines surfaces le permettent, marquées ». **Tranché par la mesure : tous les murs gardent le saut mural, et les murs marqués ajoutent un glissement lent.**
- Mesure (solutions du catalogue d'avant le lot, `packages/jump-sim/modules`) : **400 variantes sur 850 (47 %) emploient un saut mural contre un mur ordinaire** (928 sauts sur 936). Le restreindre aux murs marqués casserait ces 400 solutions, leurs preuves, les jours figés et la campagne (hors périmètre) : impossible sans nouvelle version de tout le catalogue.
- Donc **`W` (« mur accrocheur »)** : même saut mural, mais le glissement y est **lent** (`GRIP_SLIDE_SPEED` 64 ≈ 1,9 tuile/s au lieu de ≈ 5) : le temps de réagir que Nathan demandait, là où le morceau le veut. Les autres murs sont inchangés. Dessin : un ruban crème cerné d'encre sur la face libre.
- Si Nathan veut malgré tout « seuls les murs marqués » : c'est une version de plus (refus du saut mural hors `W`) et la réécriture des 400 solutions ; non fait ici.

## Versions et bascule
- `JUMP_SIM_VERSION` **19** (`GRAVITY_VERSION`) ; `JUMP_GENERATOR_VERSION` **30** (`GRAVITY_GENERATOR`, identifiants `…-g30`) ; `generatorOfSim(19) = 30` ; `frozen.ts` refuse un fichier figé dont les deux versions ne vont pas ensemble. **Un niveau sans portique ni `W` se joue exactement comme en v18** (test `gravite.test.ts`) ; refus des nouvelles cases si le texte déclare < 19.
- **Bascule `src/bascules.json` : `{ depuis: "2026-12-25", generateur: 30 }`** (après g29 au 23/12). À décaler si la mise en production a lieu après le 24/12 (« demain au plus tôt », jusqu'à 14 jours après). **Jours 23 et 24/12 figés dans cette PR** (code g29 d'avant le lot copié dans un `git worktree`, outil d'aujourd'hui, `freeze:days -- 2026-12-24` ; les 68 fichiers déjà là se relisent à l'identique), comme JM1 pour le 21 et le 22.
- Références nouvelles : `daily-golden-v19.json`, `replay-golden-v19.json` (jour 28/01/2027 : un mur accrocheur et des blocs alternés), `replay-golden-gravite-v19.json` (26/01/2027 : portiques, morts). **Aucune référence plus ancienne n'a été régénérée.**

## Le mur accrocheur (`W`, étiquette `accroche`)
Case `W` de la grille : solide comme `#`. Le mouvement ne change que par la vitesse de glissement (`gripWall` dans `player.ts`) ; tout est entier. Un morceau étiqueté `accroche` contient au moins un `W` (et inversement).

## Les portiques de gravité (`U`, `D`, étiquette `gravite`)
- **`U`** met la gravité à l'envers, **`D`** la rétablit, quand le **centre** du personnage entre dans la case (idempotent). 
- **Repère miroir** : la simulation joue toujours « à l'endroit » ; `AttemptState.gravity` (0 ou 1, présent seulement si le niveau a des portiques) fait lire la grille à l'envers (`tileAt` avec `flip`, `Grid.flip`) et retourne le personnage (`mirrorPlayer`) pour chaque pas. Le saut, le saut mural, le glissement, le portage et la mort sont donc **identiques**, vus à l'envers. À la bascule : `ground` 0, `air` au plafond du compteur, `jumping` 0, `ride` −1 ; **la mort et la reprise remettent la gravité à 0** (le départ est toujours à l'endroit). Elle entre dans l'empreinte de rediffusion (`replay.ts`).
- **Dans les deux sens** : écrasement d'ennemi, scies, pointes, canons, lasers, plateformes (abordées par le dessous, épaisseur `PLATFORM_THICKNESS`), étoiles. **Inertes à l'envers** : ressort, bloc friable (à l'atterrissage), sable mouvant ; le vent vers le haut est annulé. `platformProblems` mesure le dégagement sous la plateforme dans une zone inversée et refuse une trajectoire qui croise un portique.
- **Règle des plats** : « plus de 6 tuiles de plat sans relief » vaut dans le sens de la gravité (`tools/plats.ts`).

## Règles du générateur (`daily.ts`, g30)
1. **Jours à capacité nouvelle** : `hasGravityDay(jour)` (sel `0x67726176`, `GRAVITY_DAY_PERMILLE` 500 ‰) ; un tel jour pose **un ou deux** (`GRAVITY_MAX_PIECES`) morceaux `gravite` ou `accroche` ; au-delà du tirage `GRAVITY_RELAX_AT` (300) la contrainte se relâche. Les catalogues d'avant la 19 les excluent (`gravityModuleIds`) : **un jour g29 se génère à l'identique**.
2. **Découverte d'abord** : la première apparition de chaque capacité dans un niveau est un morceau de `GRAVITY_DISCOVERY` (`gravite` : `envers-decouverte`, `envers-fosses`, `envers-pics` ; `accroche` : `grimpe-douce`, `grimpe-haute`), **variante d'exigence ≤ 3** (`GRAVITY_DISCOVERY_MAX_EXIGENCE`), avant toute combinaison. Mesuré : 0 violation.
3. **Sel des jours g30** `DAILY_SALT_G30` = celui de g29 (`0x6a6f75a1`) : les tests de variété (365 dates, aucun niveau de secours) et des voies lentes tiennent sans le changer.

## Morceaux (15 ; exigence des variantes)
Tous « dans tous les thèmes » (`envers-vent` : forêt), solutions des deux entrées, phases et voies lentes validées.

| morceau | contenu | exigences |
|---|---|---|
| `envers-decouverte` | franchir un portique et courir au plafond, quelques passages bas | 1·3·1 |
| `envers-pics`, `envers-fosses` | plaques de pointes suspendues ; trous au plafond | 1·1·1 · 1·1·1 |
| `envers-canon`, `envers-vent`, `envers-radeau` | à l'envers sous un canon, avec le vent, sur un rail | 1·1·1·1 chacun |
| `envers-alternance` | le sol puis le plafond, chaque face son obstacle | 2·3·3 |
| `envers-scie` | une lame au plafond | 3·3·2·3 |
| `envers-chute` | un haut couloir : après le portique on « tombe » sur toute la hauteur (1 à 5) | 4·4·5·4 |
| `grimpe-douce`, `grimpe-haute` | une cheminée à `W`, basse puis haute | 2·2·2·5 · 5·2·2·2 |
| `grimpe-pics`, `grimpe-scie` | la cheminée avec des pointes, avec une lame | 2·2·2 · 5·5·2·2 |
| `grimpe-alternee` | une cheminée dont un seul mur accroche (l'autre glisse vite) | 5·5·1·2 |
| `descente-accroche` | descendre un puits en glissant, freiner au bon niveau | 3·3·4·4 |

Outils : `npm run solve:modules -w @cdj/jump-sim -- --only=<ids>`, `phases:modules … -- --only=<ids>`, `lame:modules -- --ecrire` (après un morceau à lame), puis **`voies:modules` sans `--only`** (≈ 6 min ; avec `--only` il réécrit `parasites.ts` à vide). `tools/beam.ts` et `tools/plats.ts` connaissent la gravité (clé de déduplication).

## Le côté jeu (`apps/jump`)
- **Dessin** : `gripArt.ts` (ruban crème et hachures, jamais rouge ni jaune), `gateArt.ts` (montants, arcs, une flèche par tuile, voile et éclat à la traversée), `graviteLook.ts` (couleurs, retournement, repère miroir) ; **`course-gravite.ts` est chargé par `import()` seulement pour un niveau à `W` ou portique** (2,9 Ko, hors `jump.jsCss`). Un jour sans `W` ni portique se dessine comme avant.
- **Jumpy** retourné autour du centre de sa boîte (0,16 s, instantané en mouvement réduit) ; son look (JCG7) est simplement à l'envers ; liseré papier `#envers` sur le bord de l'image (plus épais en haut), sans texte.
- **Caméra** : `VueGeometrie` estime le vol dans le repère miroir et repart de zéro à la bascule (test de symétrie exacte avec le cas à l'endroit) ; `camera.ts` et sa copie `tools/relecture-camera.ts` aussi.
- **Événements** : `graviteInverse`, `graviteRetablie`, `accrocheDebut`, `accrocheFin` (`EVENT_KINDS` : 50), quatre sons synthétisés, étincelles de glisse sur le ruban, particules retournées ; pas de secousse ; `?fx=off` et mouvement réduit respectés.
- **Tutoriel** (`tutoriel.ts`, v19, 171 colonnes, preuve 18,1 s) : deux consignes de plus, « Accroche » (`grimpe-douce`) puis « Portique » (`envers-decouverte`), après la consigne de saut mural ; **« Comment jouer »** : deux points de plus (4 et 5) avec un dessin au trait, fr et en.
- **`?bac=gravite`** (`BAC_GRAVITE`) : les 15 morceaux, découverte d'abord (`envers-decouverte`, `grimpe-douce`), puis exigence jamais décroissante ; page d'outils `/jump/admin/` (« Mur accrocheur et gravité ») ; `semaineInfo.ts` compte `W`, `U`, `D` comme mécaniques. L'ordre dépend de `solutions.json` : `murAccrocheur.test.ts` le dit si un re-solve le change.
- **Tests** : `packages/jump-sim/test/gravite.test.ts`, `apps/jump/test/murAccrocheur.test.ts` ; e2e `gravite.spec.ts` (+ `captures-lot-jm2.spec.ts`, outil `CAPTURES=1`).

## Mesures (120 dates, `measure:jump`, code partout en g30)
- **54 jours sur 120 (45 %)** ont un morceau de gravité ou à mur accrocheur (28 gravité, 29 mur accrocheur, 18 à deux morceaux) ; **niveau de secours : 0** ; **0** première apparition hors découverte.
- Temps de l'auteur 28,0 · 29,5 · 31,8 s (permis 25–40 s) ; exigence par minute 427 · 485 · 547 (fenêtre 425–570) ; morceau le plus exigeant 4,9 en moyenne ; plus longue course sans saut 1,26 s en moyenne (max 1,98 s).
- Coût : génération d'un niveau 160 ms en moyenne, 1,06 s au plus (g29 : 104 ms) ; preuve de 240 caractères.
- Emploi : `grimpe-douce` 16 niveaux, `envers-decouverte` 13, `grimpe-haute` 13, `envers-pics` 10, `envers-fosses` 6, `descente-accroche`, `envers-chute`, `grimpe-scie` 3, `grimpe-pics` 2, `envers-alternance`, `envers-radeau`, `envers-scie` 1 ; **`envers-canon`, `envers-vent` et `grimpe-alternee` : 0 sur ces 120 dates** (au catalogue et prouvés, non retenus par le tirage ; à regarder sur 365 dates).
