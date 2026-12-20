# Plateformes mobiles (lot JM1) — cercles, dalles qui tombent, ascenseurs

Fiche de référence du lot JM1 de Jump. Le `CLAUDE.md` de `packages/jump-sim` n'en garde que le titre et le renvoi ; **la règle est ici**. Le rapport du lot (mesures, captures) est le README de la PR. Modèle précédent : [canons-et-ennemis-lot-jc1.md](canons-et-ennemis-lot-jc1.md).

**Ce qui existait déjà** : les plateformes **sur rail** (aller-retour horizontal ou vertical, portage, sens unique) datent du lot 20 (version 5, `plateforme <id> <largeur> <h|v> <cycle> <a> <b>`). JM1 **ne les change pas** et leur ajoute trois sortes. Un niveau d'avant la version 18, ou sans ces trois sortes, se joue exactement comme avant (test : `plateformesMobiles.test.ts`, « un niveau sans ces plateformes se joue comme avant »).

## Versions et bascule
- `JUMP_SIM_VERSION` **18** (`MOBILE_VERSION`) : version 17 + les trois sortes. `STAR_VERSION` 17 reste celle de la campagne seule. `JUMP_SIM_VERSION_MAX = MOBILE_VERSION`.
- `JUMP_GENERATOR_VERSION` **29** (`MOBILE_GENERATOR`, identifiants `…-g29`) ; `generatorOfSim(18) = 29`, `generatorOfSim(16..17) = 28` ; `frozen.ts` refuse un fichier figé dont les deux versions ne vont pas ensemble.
- **Bascule `src/bascules.json` : `{ depuis: "2026-12-23", generateur: 29 }`.** À décaler (la date doit être « demain au plus tôt » le jour de la mise en production, jusqu'à 14 jours après ; « Mettre en production » refuse une bascule datée d'aujourd'hui ou avant) si la mise en production a lieu après le 22/12/2026. Les jours d'avant la bascule restent g28 : fichiers figés par la mise en production. Les tests qui génèrent des dates passées avec le code courant importent `test/calendrier.ts`.
- Références nouvelles : `daily-golden-v18.json`, `replay-golden-v18.json`, `replay-golden-mobile-v18.json` (un jour néon qui porte les trois sortes). **Aucune référence plus ancienne n'a été régénérée** (`GOLDEN_FILES` v3 à v17 intacts).
- **L'analyse d'un niveau texte** : les trois sortes ne sont refusées que si **le texte annonce une version d'avant la 18** (ligne `version n`) ; un texte sans ligne de version (un morceau seul, un assemblage avant `withSingleClock`) les accepte. `tools/phasesFile.ts` donne la version 18 à un morceau qui en contient.

## Les trois plateformes (bloc annexe)
Même dalle que celle du lot 20 : 2 à 4 tuiles de large, **à sens unique** (on se pose dessus par le haut, on la traverse par-dessous), elle **porte** : le personnage garde sa vitesse en sautant. Position **entière et pure**.
- **Cercle** — `plateforme <id> <largeur> cercle <cycle> <col,rangée> <rayon> [anti]` : `col,rangée` est le **centre**, `rayon` de 1 à 4 tuiles (`MAX_CIRCLE_RADIUS`), un tour en `cycle` pas (pair), **à vitesse constante** sur l'horloge de sa section (table de sinus entière `CIRCLE_SIN`, aucun calcul à virgule : `circleWave`). Elle part du point le plus à droite et descend (sens des aiguilles d'une montre) ; `anti` : elle monte.
- **Dalle qui tombe** — `plateforme <id> <largeur> chute <délai> <col,rangée>` : fixe tant qu'on n'y est pas ; **`délai` pas (24 à 120) après qu'on s'y est posé**, elle lâche et tombe en accélérant (`FALL_ACCEL` 5 unités/pas², pendant `FALL_TICKS` 90 pas). Pendant l'attente elle porte encore (on peut sauter à temps). **Elle revient intacte à l'essai suivant** (reprise, point de passage, nouvel essai).
- **Ascenseur** — `plateforme <id> <largeur> ascenseur <aller> <attente> <a> <b>` : au repos en `a` ; **quand on monte dessus** il part vers `b` en `aller` pas (90 à 480, ralenti aux deux bouts), attend `attente` pas (60 à 360) puis revient en `a` et se remet au repos. Même colonne ou même rangée pour `a` et `b`.
- **État** : `AttemptState.mobiles` (un compteur par plateforme, absent sans chute ni ascenseur) : 0 = au repos ; 1 = le pas où l'on monte ; puis les pas écoulés. Une chute **sature** à `délai + FALL_TICKS` ; un ascenseur retombe à 0 après `2 × aller + attente + 1`. Il entre dans l'empreinte de rediffusion (`replay.ts`) ; `advanceMobiles` l'avance, `platformSolid` dit si une chute porte encore, `platformAt(level, sections, time, index, mobiles)` donne la position (rail et cercle : l'horloge ; chute et ascenseur : le compteur).
- **Jamais d'écrasement injuste** : une plateforme ne tue jamais. Au début d'un pas le personnage porté reçoit le déplacement de sa plateforme, **balayé contre la grille** (un mur l'arrête : il n'est ni coincé ni écrasé) ; la vitesse d'une plateforme reste sous `MAX_PLATFORM_STEP` (256 unités/pas ; un ascenseur de 8 tuiles demanderait ≥ ~210 pas d'aller : les morceaux montent de 6 rangées), donc elle n'enjambe jamais le personnage entre deux pas. Le portage garde la vitesse horizontale au saut.

## Règles du générateur (`daily.ts`, g29)
1. **Jours à plateformes mobiles** : `hasMobileDay(jour)` (sel `0x6d6f6269`, `MOBILE_DAY_PERMILLE` 600 ‰), un jour à plateformes en pose **un ou deux** (`MOBILE_MAX_PIECES`) ; un morceau « mobile » est un morceau étiqueté `mobile` (`isMobilePiece`) ; un jour sans plateforme mobile n'en pose aucune ; au-delà du tirage `MOBILE_RELAX_AT` (300) la contrainte se relâche (le jour sort tout de même). Les catalogues d'avant la 18 excluent ces morceaux (`mobileModuleIds()`) : **un jour g28 se génère à l'identique**.
2. **Sel des jours g29** : `DAILY_SALT_G29`, choisi à la mesure (aucun niveau de secours sur les 365 dates du test de variété, la voie lente notée 2 au plus sur les 14 dates du test des voies).
3. `dailyProblems` et `respawnProblems` valent comme pour les rails : un point de passage reste sûr à toute phase, **y compris chute lâchée et ascenseur en route** (la reprise remet les compteurs à 0).
4. Étiquette d'impasse du générateur : « plateforme mobile ».

## Morceaux (14, étiquette `mobile` en plus de `plateforme`)
Tous « dans tous les thèmes » (l'habillage est côté jeu) ; solutions des deux entrées (arrêt, élan), toutes phases validées (`phases:modules`), voies lentes mesurées (`voies:modules`). Du plus simple au plus retors (exigence = la plus haute des deux entrées, `variantExigence`) :

| morceau | contenu | variantes (exigence) |
|---|---|---|
| `manege` | un cercle au-dessus d'un vide | 1 · 3 · 1 |
| `manege-montant` | un cercle à contre-sens qui monte à une corniche | 3 · 5 · 3 |
| `manege-double` | deux cercles qui se croisent | 1 · 5 · 4 |
| `manege-radeau` | un cercle puis un rail large | 5 · 5 · 2 |
| `dalle-radeau` | une dalle qui tombe puis un rail | 1 · 4 · 1 |
| `dalles` | trois dalles au-dessus du vide | 3 · 4 · 3 |
| `dalles-escalier` | trois dalles qui montent (délais 108, 96, 84) | 2 · 2 · 2 |
| `monte-nacelle` | un ascenseur de 6 rangées jusqu'à une étagère | 1 · 1 · 3 |
| `lift-travers` | un ascenseur horizontal | 3 · 4 · 5 |
| `tour-ascenseurs` | deux ascenseurs, étagères | 1 · 1 · 1 |
| `monte-et-dalles` | un ascenseur puis trois dalles | 5 · 3 · 2 |
| `manege-canon` | un cercle sous la ligne de tir d'un canon (étiquette `canon`) | 2 · 2 · 1 |
| `lift-patrouilleur` | un ascenseur et un patrouilleur sur l'étagère (étiquette `ennemi`) | 3 · 1 · 1 |
| `chute-vent` | dalles et courant d'air (thème forêt, étiquette `vent`) | 4 · 3 · 2 |

- **Règle des périodes** (comme pour les canons) : l'horloge d'un morceau a pour période le plus petit commun multiple de ses cycles ; `phases:modules` refuse toute variante dont la reprise attend plus de 12 s : les cycles d'un même morceau sont des multiples d'une période commune courte (480/480, 360/360, 600/300…).
- **Saut mural** : un ascenseur peut servir de tremplin et l'étagère de 2 tuiles de paroi de mur ; la solution du solveur l'emploie parfois, la plateforme reste nécessaire (les vides sont trop larges pour un saut direct). Le lot du saut mural décidera s'il s'y attaque.
- **Ne pas écraser un morceau existant** : `monte-charge`, `ascenseur`, `radeau`, `navette`, `tour-mobile` existaient déjà ; le morceau d'ascenseur de ce lot s'appelle `monte-nacelle`.
- Outils : `npm run solve:modules -w @cdj/jump-sim -- --only=<ids>`, `phases:modules … -- --only=<ids>`, puis **`voies:modules` sans `--only`** (réécrit `PARASITE_CLOSED` en entier, ≈ 4 min). `tools/beam.ts` : horloge filtrée pour le solveur, compteurs `mobiles` dans la clé de déduplication des états.

## Carnage et API
**Aucune cause de mort nouvelle** : une dalle qui lâche ne tue pas ; le personnage tombe, et la mort est la **chute** (`DEATH_FALL`, « chute »), déjà comptée par `apps/api/src/jumpLives.ts` (une case par cause de `DEATH_NAMES`). Un ascenseur ne tue jamais (voir « jamais d'écrasement injuste »). Le test `apps/api/test/jumpPlateformesMobiles.test.ts` rejoue une dalle qui lâche et vérifie qu'elle compte comme `chute`.

## Le côté jeu (`apps/jump`)
- **Dessin** (`src/platformArt.ts`) : **la même dalle crème cernée d'encre** (couleurs neutres de la charte, jamais rouge, jamais jaune) ; un **cercle** montre son orbite (pointillé rond) et son axe (petite croix), ses chevrons suivent la tangente ; un **ascenseur** montre son rail et ses deux empreintes, chevron à moitié plein au repos (il annonce où il va), presque éteint en haut, retourné au retour ; une **dalle qui tombe** porte des fissures, tremble de plus en plus avant de lâcher (6 centièmes de tuile au plus : un tremblement du dessin, **jamais** une secousse de caméra), puis tombe et disparaît (`FALL_HIDE_TILES` : trois tuiles) ; son empreinte reste en pointillé. Estompées à 35 % dans le carnage comme les autres éléments à horloge (pièces qui ne se recouvrent pas).
- **Annonce** (`src/announce.ts`, pur) : `circleLook`, `liftLook`, `fallLook` — des fonctions de la simulation (`circleWave`/`platformPos`, `liftPart`, compteur), jamais de l'affichage.
- **Événements** (`src/events.ts`) : `chuteSecoue` (on se pose), `chuteLache` (le compteur dépasse le délai), `ascenseurPart` (on monte), `ascenseurArrive` (en haut) ; `EVENT_KINDS` compte **46** noms. Sons Web Audio synthétisés (`audioLogic.ts` : craquement qui grogne, éboulis qui plonge, claquement de moteur, « ding » mat), poussière et étincelles (`feel.ts`), **aucune secousse ni vibration** (règle du lot 14).
- **Caméra** : la caméra du niveau du jour (JCG11, `vueGeometrie`) prolonge le vol avec la vraie physique, donc **avec la plateforme qui porte** (test : `packages/jump-sim/test/plateformesMobilesCamera.test.ts`). Aucun changement de `camera.ts`.
- **`?bac=plateformes`** : les quatorze morceaux enchaînés (`BAC_PLATEFORMES`, `src/modulesInfo.ts`), points de passage compris, **du plus simple au plus retors** (1, 1, 1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 5) ; la page d'outils `/jump/admin/` le propose (« Plateformes mobiles ») ; un test vérifie que ce sont exactement les morceaux étiquetés `mobile` et que l'exigence ne baisse jamais. Le morceau à canon est placé en deuxième : sa ligne de tir va jusqu'au bas de la grille (24 tuiles au plus), et un niveau qui grandit sous lui la refuserait.
- **Galerie `?modules`** : l'étiquette « plateforme cercle, chute ou ascenseur » (`TAG_LABELS.mobile`) ; la miniature `?semaine` connaît les trois sortes (`semaineInfo.ts`).
- **Tests** : `apps/jump/test/plateformesMobiles.test.ts` (annonces, dessin, événements, sons, particules, bac, miniature) ; `apps/jump/e2e/plateformes-mobiles.spec.ts` (le bac : chaque dalle dessinée là où la simulation la met).

## Mesures (120 dates, `measure:jump`, référence g28)
`npm run measure:jump -w @cdj/jump-sim`, 120 dates du 2026-10-16 au 2027-02-12, code partout en g29 (sel `0x6a6f75a1`) :
- **niveau de secours : 0** ; 139 tirages validés (3,3 % des tirages, 5,9 % des composés ; g28 : 5,3 % des tirages).
- **morceaux mobiles** : 0,79 par niveau, **64 jours sur 120 (53 %)** en contiennent au moins un ; `plateforme` (toutes sortes, rail du lot 20 compris) : 1,45 par niveau, 96 jours sur 120.
- **temps de l'auteur** : 27,98 s · 29,60 s · 31,94 s (permis 25–40 s) ; **exigence par minute** : 426 · 489,3 · 560 (fenêtre 425–570) ; morceau le plus exigeant : 4,9 en moyenne.
- **plus longue course au sol sans saut** : 1,28 s en moyenne (cible ≤ 1,3 s depuis g19 : le test relâché à 1,35 s, voir plus bas), 1,97 s au plus (cible 2 s) ; raccords : 3,9 % du temps de l'auteur en moyenne, 5,7 % au plus.
- **coût** : génération d'un niveau 104 ms en moyenne, 611 ms au plus (tous tirages, rejeux compris) ; preuve de 243 caractères en moyenne.
- **emploi** : `monte-et-dalles` 16 niveaux, `manege-radeau` 12, `manege-montant` 11, `manege` 10, `monte-nacelle` 9, `dalle-radeau` et `dalles` 8, `dalles-escalier` et `manege-double` 6, `chute-vent`, `lift-patrouilleur` et `tour-ascenseurs` 3 ; **`lift-travers` et `manege-canon` : 0 sur ces 120 dates** (les plus exigeants : ils sont au catalogue et prouvés, mais le tirage ne les retient pas sur cet échantillon ; à regarder sur 365 dates avant le lot suivant).

## Seuil relâché, avec sa mesure
`daily.test.ts`, durée moyenne de la plus longue course sans danger : **1,3 s → 1,35 s** (maximum de 2 s inchangé). Mesuré : 1,32 s sur les dates du test, 1,28 s sur 120 jours (g28 : 1,24 s environ) ; les morceaux de plateformes sont des traversées longues. À confirmer par Nathan.
