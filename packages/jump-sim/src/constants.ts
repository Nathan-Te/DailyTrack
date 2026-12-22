/** Fréquence de simulation, en pas par seconde (pas fixe : jamais de `dt` variable). */
export const TICK_RATE = 120;

/**
 * Version de la simulation du saut. À incrémenter dès que la physique, un élément de niveau ou un niveau d'essai change le résultat d'un essai
 * (même règle que `SIM_VERSION` de DailyTrack) : les rediffusions d'une autre version ne sont plus rejouables.
 */
export const JUMP_SIM_VERSION = 21;

/**
 * Lot 15 : **la version de la simulation est inscrite dans chaque niveau** (`Level.simVersion`, ligne `version 4` du bloc annexe ; absente : 3).
 * Le code sait jouer les deux, chacune exactement comme elle a été écrite :
 *   - **3** (`SECTION_CLOCK_VERSION`) : chaque section a son horloge, mise en marche à l'entrée du personnage, remise à l'arrêt à la mort ; le
 *     monde attend la première commande ; une mort sans point de passage termine l'essai. Les niveaux d'essai, les morceaux joués seuls (et le
 *     solveur) et les jours figés jusqu'au 22/10/2026 sont en v3 : leurs rediffusions, leurs solutions et leurs références n'ont pas changé ;
 *   - **4** (`SINGLE_CLOCK_VERSION`) : **une seule horloge de course** — tout élément cyclique vaut `f(t + phase)` (`t` : le chrono, `phase` :
 *     celle de sa section, choisie par le générateur), rien ne s'active à l'approche, rien ne revient à zéro à la mort ; le chrono part à heure
 *     fixe (à la fin du « Prêt… », que le joueur bouge ou non) ; une mort avant le premier point de passage fait reprendre au départ, chrono qui
 *     continue. Les niveaux du jour depuis le générateur g10.
 * Une rediffusion porte la version de son niveau ; elle ne se rejoue que sur un niveau de la même version (`JumpReplayError` `version`).
 */
export const SECTION_CLOCK_VERSION = 3;
export const SINGLE_CLOCK_VERSION = 4;
/**
 * Lot 20 : **version 5 = version 4 + plateformes mobiles** (`plateforme` du bloc annexe, `Level.platforms`). Une plateforme est une rangée de 2 à 4
 * tuiles qui fait un aller-retour (horizontal ou vertical) sur l'horloge de sa section (`f(t + phase)`, entière, ralentie à ses deux extrémités par
 * une table entière) ; le personnage posé dessus est porté, garde sa vitesse horizontale au saut, la traverse par-dessous et par les côtés. Un niveau
 * sans plateforme se joue **exactement** comme en v4 (ou en v3) : les golden v3 et v4 n'ont pas bougé. Les niveaux du jour depuis le générateur g15 sont en
 * v5 ; les morceaux joués seuls restent en v3 (`MODULE_SIM_VERSION`), leurs plateformes suivent l'horloge de leur section comme les scies.
 */
export const PLATFORM_VERSION = 5;
/**
 * Lot 22 : **version 6 = version 5 + presses** (`presse` du bloc annexe, `Level.presses`). Une presse est un bloc de 2 ou 3 tuiles de large qui descend
 * et remonte à la verticale sur l'horloge de sa section (`f(t + phase)`, entière, par des tables entières) : attente en haut, chute rapide, pause en
 * bas, remontée lente. **Toute la presse tue au contact** (on ne monte pas dessus, rien ne pousse ni n'écrase physiquement). Un niveau sans presse se
 * joue **exactement** comme en v3, v4 ou v5 : les golden n'ont pas bougé. Les niveaux du jour depuis le générateur g16 sont en v6 ; les morceaux joués
 * seuls restent en v3 (`MODULE_SIM_VERSION`), leurs presses suivent l'horloge de leur section comme les scies.
 */
export const PRESS_VERSION = 6;
/**
 * Lot 23 : **version 7 = version 6 + champignons rebonds** (`m` `w` `(` `)` de la grille, `Level.mushrooms`). Un champignon est une tuile traversable posée sur
 * un sol, un plafond ou un mur : au contact de son chapeau il donne une impulsion fixe et entière dans la direction du chapeau (vers le haut, le bas, ou
 * l'opposé du mur avec une légère montée), la vitesse parallèle à sa surface est conservée, et un saut **tenu** au contact renforce le rebond (×1,3).
 * Ce n'est ni une tuile solide ni un danger, et il n'a ni horloge ni état. Un niveau sans champignon se joue **exactement** comme en v3, v4, v5 ou v6 : les
 * golden n'ont pas bougé. Les niveaux du jour depuis le générateur g17 sont en v7 ; les morceaux joués seuls restent en v3 (`MODULE_SIM_VERSION`).
 */
export const MUSHROOM_VERSION = 7;
/**
 * Lot 24 : **version 8 = version 7 + stalactites** (`Level.stalactites`, annexe `stalactite`, thème glace). Une stalactite est accrochée à un plafond plein ; elle se déclenche
 * quand le centre du personnage entre dans sa zone, tremble 0,5 s, tombe (table entière) et se brise au contact d'un plein ; elle tue au contact tant qu'elle tremble ou
 * tombe. Son état (`AttemptState.stalactites`, absent sans stalactite) revient à intact à la reprise, comme les blocs friables ; elle n'est pas sur l'horloge. Un niveau
 * sans stalactite se joue **exactement** comme en v3 à v7 : les golden n'ont pas bougé. Les niveaux du jour depuis le générateur g18 sont en v8 ; les morceaux seuls restent en v3.
 */
export const STALACTITE_VERSION = 8;
/**
 * Lot 25 : **version 9 = version 8 + lasers** (`Level.lasers`, `Level.laserBars`, annexes `laser` et `barre`, thème néon). Un **laser fixe** est un rayon horizontal ou vertical
 * entre deux émetteurs posés sur des pleins, allumé ou éteint selon l'horloge (`f(t + phase)`, entière) ; une **barre laser coulissante** est un rayon toujours allumé dont les
 * émetteurs glissent en parallèle sur un trajet en aller-retour (table de ralenti `PLATFORM_EASE`, vitesse plafonnée). Seul le rayon tue. Un niveau sans laser se joue
 * **exactement** comme en v3 à v8 : les golden n'ont pas bougé. Les niveaux du jour depuis le générateur g19 sont en v9 ; les morceaux seuls restent en v3.
 */
export const LASER_VERSION = 9;
/**
 * Lot 26 : **version 10 = version 9 + ponts à interrupteur** (`Level.bridges`, annexe `pont`, thème nuit). Un **interrupteur** (un plein) est relié à un **pont**, une suite de tuiles
 * éteintes (traversables) : quand le personnage se **pose** sur l'interrupteur, tout le pont s'allume (ses tuiles deviennent pleines) ; après un délai d'au moins 1 s, elles
 * **s'éteignent une à une** dans l'ordre du pont, en partant de l'interrupteur, à `BRIDGE_STEP` pas par tuile (≈ 70 % de la vitesse de course) ; se poser de nouveau sur l'interrupteur
 * rallume tout et relance le délai. Son état (`AttemptState.bridges`, absent sans pont) revient à éteint à la reprise, comme les blocs friables ; il n'est pas sur l'horloge. Un niveau
 * sans pont se joue **exactement** comme en v3 à v9 : les golden n'ont pas bougé. Les niveaux du jour depuis le générateur g20 sont en v10 ; les morceaux seuls restent en v3.
 */
export const BRIDGE_VERSION = 10;
/**
 * Lot 27 : **version 11 = version 10 + un nouvel essai à zéro avant le premier point de passage, et la reprise volontaire**. (1) Une mort **avant** le premier point de passage ne fait plus
 * reprendre au départ avec un chrono qui continue (lot 15) : après l'attente (`RESPAWN_TICKS`, pendant laquelle le décor continue de tourner, ce qui masque le changement), l'essai **recommence à
 * zéro** — chrono à 0, horloge des dangers à leur phase de départ, immédiatement, sans décompte. L'essai qui a fini par cette mort est clos (rediffusion, vie). Après le premier point, rien ne change :
 * on reprend au dernier point et le chrono continue. (2) Une **commande de plus**, `INPUT_RESPAWN` (bit 8) : au pas où elle est donnée, un personnage vivant reprend **tout de suite** au dernier
 * point de passage franchi, chrono qui continue (ce pas compris) ; sans point franchi elle est sans effet (le jeu fait alors « recommencer à zéro », qui n'est pas une commande). Ce n'est pas
 * une mort. Dans une rediffusion de version 11, une série est codée `count × 16 + bits` (les rediffusions des versions d'avant gardent `count × 8 + bits`). Les niveaux du jour depuis le générateur g21 sont en v11 ;
 * un niveau sans point de passage ni commande de reprise se joue comme avant, mais ses morts ne reprennent plus au départ : les golden v3 à v10 n'ont pas bougé.
 */
export const RESTART_VERSION = 11;
/**
 * Lot 28 : **version 12 = version 11 + les blocs alternés gardent leur état à la reprise**. Dans un niveau à blocs alternés, la reprise sur un point de passage — après une mort ou par la
 * reprise volontaire — **garde la parité** (A ou B) qu'avait le jeu au moment de la reprise, au lieu de la remettre à A (lot 15) : seul un nouvel essai à zéro (départ, mort avant le premier
 * point, « recommencer ») la remet à A, et franchir un point de passage la remet toujours à A (lot 12). Une vie qui repart d'un point de passage porte donc cette parité dans son en-tête
 * (`ReplayStart.alt`, drapeau de départ 16, seulement depuis la version 12). Un niveau sans bloc alterné se joue comme en v11 ; les golden v3 à v11 n'ont pas bougé. Les niveaux du jour
 * depuis le générateur g22 sont en v12.
 */
export const ALT_KEPT_VERSION = 12;
/**
 * Lot 30 : **version 13 = version 12 + le maintien minimal du saut**. Un saut relâché avant `JUMP_MIN_HOLD` pas (6, environ 50 ms) continue comme s'il avait été tenu 6 pas : tout appui de
 * 5 à 6 pas donne exactement le même petit saut (celui d'un appui de 6 pas : 1,89 tuile, hauteur et courbe inchangées) ; au-delà, la courbe est celle d'avant. Vaut pour tout saut qui part (sol, coyote,
 * mural, tampon) ; un ressort ou un champignon ne se coupent pas. Exception du micro-saut (`JUMP_MICRO_MAX`, plus bas). Retour des joueurs : le petit saut s'obtenait par un appui de 5 pas (42 ms) qu'on ne dose pas au clavier ou à la manette.
 * Les niveaux du jour depuis le générateur g24 sont en v13 ; les golden et les rediffusions des versions 3 à 12 n'ont pas bougé (le champ `PlayerState.jumpAge` n'existe qu'avec un maintien).
 */
export const MIN_HOLD_VERSION = 13;
/**
 * Lot 32 : **version 14 = version 13 + un point de passage ne se valide que sur son palier**. Jusqu'à la version 13 un point se prenait en franchissant sa colonne vers la droite, à n'importe quelle
 * hauteur : le puits ouvert au-dessus d'un palier (ou la descente d'une voie lente) laissait le prendre d'en haut, sans faire la portion, puis reprendre au point (mort ou reprise volontaire) pour se
 * retrouver en bas. Depuis la version 14 le personnage doit être **dans la zone du palier** à la fin d'un pas : son centre dans les `PASSAGE_ZONE_COLS` colonnes du palier (la colonne du fanion et la suivante)
 * et ses pieds à au plus `PASSAGE_ZONE_ROWS` rangées au-dessus du sol (de la rangée du fanion, le sol est celle d'en dessous). Le traverser plus haut ne le valide pas ; se poser dans la zone en tombant du
 * haut du puits, si. Les versions d'avant gardent exactement leur règle. Les niveaux du jour depuis le générateur g26 sont en v14.
 */
export const CHECKPOINT_ZONE_VERSION = 14;
/**
 * Lot JC1 : **version 15 = version 14 + canons et patrouilleurs** (`Level.cannons`, `Level.patrollers`, annexes `canon` et `patrouilleur`, tous les thèmes). Un **canon** est un plein qui tire,
 * à rythme fixe calé sur l'horloge de sa section (`f(t + phase)`, entière), un **boulet** en ligne droite (à l'horizontale ou à la verticale, dans les quatre sens) qui s'arrête sur le premier
 * bloc plein et **tue au contact**. Un **patrouilleur** va et vient à vitesse fixe sur son sol (position = `f(phase)` entière : triangle entre ses deux extrémités, demi-tour au bord ou contre un
 * mur) ; le toucher de côté ou par-dessous tue, lui **sauter dessus l'écrase** : Jumpy rebondit et le patrouilleur disparaît jusqu'à la reprise. Son état (`AttemptState.enemies`, absent sans
 * patrouilleur) revient à vivant à la reprise, comme les blocs friables. Un niveau sans canon ni patrouilleur se joue **exactement** comme en v3 à v14 : les golden n'ont pas bougé. Les niveaux
 * du jour depuis le générateur g27 sont en v15 ; les morceaux joués seuls restent en v3 (`MODULE_SIM_VERSION`).
 */
export const CANNON_VERSION = 15;
/**
 * Lot JC2 : **version 16 = version 15 + le Désert** : les **sables mouvants** (tuile `%` : on s'enfonce tant qu'on reste immobile, un saut en sort, trop longtemps on s'enlise), les
 * **tourbillons** (annexe `tourbillon` : une colonne de sable qui se déplace et porte vers le haut), les **statues à dards** (annexe `statue` : une salve de dards qui retombent en cloche) et
 * le **scorpion** (annexe `scorpion` : un patrouilleur qui s'arrête pour frapper). Un niveau sans rien de tout cela se joue **exactement** comme en v15 : les golden n'ont pas bougé. Les niveaux
 * du jour depuis le générateur g28 sont en v16 ; les morceaux joués seuls restent en v3 (`MODULE_SIM_VERSION`).
 */
export const DESERT_VERSION = 16;
/**
 * Lot JCG9 : **version 17 = version 16 + les étoiles** (annexe `etoile`, `Level.stars`, `AttemptState.stars`), **pour les niveaux de la campagne seulement**. Un niveau de la campagne porte trois étoiles (une
 * ligne `etoile <n> <col,rangée>` du bloc annexe) ; **toucher** l'une d'elles (la boîte du personnage chevauche son carré de `STAR_SIZE`) la **ramasse** : son bit passe à 1 dans `AttemptState.stars`, un
 * événement de la simulation que le serveur rejoue. Ce n'est ni un solide ni un danger : la physique ne change pas d'un pas (un niveau v17 sans étoile se joue **exactement** comme en v16, les fantômes et la preuve de
 * l'auteur d'un niveau se retranscrivent en v17 sans changer un pas). Les étoiles ramassées **restent acquises** à la mort et à la reprise sur un point de passage (elles ne reviennent qu'avec un nouvel essai à
 * zéro) ; on les compte **à l'arrivée**. **Aucun niveau du jour n'est en v17** : le générateur reste g28 (`JUMP_SIM_VERSION` 16, `dailyLevel`), les jours figés et leurs rediffusions n'ont pas bougé ; `JUMP_SIM_VERSION_MAX`
 * est la plus haute version que le code sait jouer (niveau et rediffusion).
 */
export const STAR_VERSION = 17;
/**
 * Lot JM1 : **version 18 = version 17 + les plateformes mobiles nouvelles** (annexe `plateforme … cercle | chute | ascenseur`). Trois façons de plus de se déplacer : une plateforme qui tourne **en cercle** autour d'un
 * axe (sur l'horloge de sa section, comme un rail), une plateforme qui **tombe** quelques pas après qu'on s'y est posé (état `AttemptState.mobiles`, remis à intact à la reprise comme les blocs friables), un **ascenseur** qui
 * ne part que lorsqu'on monte dessus (même état : les pas écoulés depuis qu'on y est monté), attend en haut puis redescend. Tout est entier, calé sur l'horloge du niveau ou sur l'instant où l'on monte : déterministe et
 * rejouable. Un niveau sans rien de tout cela se joue **exactement** comme en v17 / v16 : les golden n'ont pas bougé. Les niveaux du jour depuis le générateur g29 sont en v18 ; les morceaux joués seuls restent en v3
 * (`MODULE_SIM_VERSION`). Le numéro 17 est celui des niveaux de la campagne (étoiles, `STAR_VERSION`) : un niveau v18 peut porter des étoiles comme un v17.
 */
export const MOBILE_VERSION = 18;
/**
 * Lot JM2 : **version 19 = version 18 + l'inversion de gravité et le mur accrocheur.** Des **portiques** (`U` : la gravité s'inverse, `D` : elle revient) fixent le sens de la gravité quand le centre du personnage les
 * traverse (`AttemptState.gravity`, 0 normale, 1 inversée) : inversée, le personnage « tombe » vers le plafond, y court la tête en bas, y saute vers le sol ; toute la physique du personnage est jouée dans le repère
 * miroir (même code, mêmes réglages). Le **mur accrocheur** (`W`) est un bloc plein dont les flancs retiennent : le personnage y glisse bien plus lentement (`GRIP_SLIDE_SPEED`). Le saut mural lui-même, lui, existe depuis le lot 1
 * sur tous les murs et n'est pas changé. Un niveau sans portique ni mur accrocheur se joue **exactement** comme en v18 : les golden d'avant n'ont pas bougé. Les niveaux du jour depuis le générateur g30 sont en v19.
 */
export const GRAVITY_VERSION = 19;
/**
 * Lot JM3 : **20** — volants, sauteurs, épineux, rochers roulants et sols qui s'effondrent en chaîne (`bestiaire.ts`). Un niveau sans rien de cela se joue exactement comme en v19. Les niveaux du jour depuis le
 * générateur g31 sont en v20 ; les morceaux joués seuls restent en v3 (`MODULE_SIM_VERSION`).
 */
export const HAZARD_VERSION = 20;
/** Lot JM4 (g32) : la mécanique à l'honneur et les formes de niveau (`dispositions.ts`). La physique ne change pas : la version 21 sépare les niveaux d'après des niveaux v20 (g31), qui se génèrent et se rejouent comme avant. */
export const LAYOUT_VERSION = 21;
/** Lot JCG9 : la plus haute version de la simulation que ce code joue (niveaux du jour en v19, campagne en v17) ; `JUMP_SIM_VERSION` est celle des niveaux du jour. */
export const JUMP_SIM_VERSION_MAX = LAYOUT_VERSION;
/** Lot JM2 : vitesse de glisse (unités/pas, ≈ 1,9 tuile/s) le long d'un mur accrocheur ; un mur ordinaire garde `slideSpeed` (5 tuiles/s). */
export const GRIP_SLIDE_SPEED = 64;
/** Lot JCG9 : nombre d'étoiles d'un niveau de la campagne. */
export const STARS_PER_LEVEL = 3;
/** Lot 32 : largeur de la zone d'un point de passage (colonnes, à partir de la colonne du fanion) : le palier standard, `PALIER_LENGTH`. */
export const PASSAGE_ZONE_COLS = 2;
/** Lot 32 (g26) : rangées libres au-dessus du sol d'un palier de raccord dans l'assemblage de la version 14 (un saut complet monte de 4,1 tuiles, tête comprise 4,9 ; 6 laisse de la marge) : au-dessus, du plein. */
export const PALIER_HEADROOM_ROWS = 6;
/** Lot 32 : hauteur de la zone d'un point de passage : pieds du personnage à au plus tant de rangées au-dessus du sol du palier (le fanion et les deux tuiles au-dessus). */
export const PASSAGE_ZONE_ROWS = 3;
/** Lot 30 : le maintien minimal du saut (pas) des niveaux de la version 13 et suivantes : 6 pas = 50 ms. Réglable pour essayer (`JumpParams.jumpMinHold`, `?debug&tune`). */
export const JUMP_MIN_HOLD = 6;
/**
 * Lot 30 (retour de Nathan après l'essai de l'aperçu) : le **micro-saut reste possible**. Un appui de `JUMP_MICRO_MAX` pas ou moins (4 pas, 33 ms : un effleurement volontaire, une image à 60 Hz) n'est pas
 * prolongé par le maintien minimal : le saut est coupé au relâchement comme avant la version 13 (0,98 tuile à 1 pas, 1,36 à 3 pas, 1,55 à 4 pas). Les 5ᵉ et 6ᵉ pas, c'est le petit saut du maintien minimal (1,89
 * tuile) ; au-delà, la courbe d'avant. Le catalogue n'a aucun appui de moins de 6 pas : aucune solution n'exige de micro-saut. Réglable pour essayer (`JumpParams.jumpMicroMax`, `?debug&tune`).
 */
export const JUMP_MICRO_MAX = 4;

/**
 * Version du générateur de niveaux du jour. À incrémenter dès que le niveau d'une date change (morceaux, assemblage, règles, solveur) :
 * même règle que `GENERATOR_VERSION` de DailyTrack. 5 depuis le lot 8c (règle de jouabilité humaine : catalogue remesuré et adouci) ;
 * 6 depuis le lot 11 (le thème entre dans le générateur : morceaux des mécaniques tapis et glace, quota de signature, identifiants `-t<thème>`) ;
 * 7 depuis la retouche du lot 11 (jouable au clavier : appui de saut d'au moins `PRESS_MIN` pas, catalogue re-résolu, repos recalculé) ;
 * 8 depuis le lot 12 (nuit et néon ont leur mécanique : morceaux et mutateurs clignotants et alternés, quota de signature, repos, secours) ;
 * 9 depuis le lot 13 (la forêt a ses courants d'air : morceaux et mutateur de vent, quota de signature, repos, secours) ;
 * 10 depuis le lot 15 (horloge unique : niveaux en sim v4, phases des sections calculées sur la référence, validation toutes phases, point de
 * passage sûr à toute phase) ;
 * 11 depuis le lot 16 (seconde voie : zone de bifurcation, cage et galerie de la voie lente sur chaque portion notée 4 ou 5, voies parasites
 * fermées, médailles or / bronze ajustées aux temps rapide et lent) ;
 * 12 depuis le lot 17 (attente maximale de 12 s sur le palier dans la validation toutes phases ; `scie-sol` v3, `cheminee-scie` v3 et
 * `nuit-opposition` v4 corrigées et réadmises) ;
 * 13 depuis le lot 18 (chaque phase d'un bloc clignotant, présente ou absente, dure au moins 1,5 s : les variantes de nuit plus rapides sont
 * refusées et remplacées par des variantes plus lentes ; suite de secours de la nuit) ;
 * 14 depuis le lot 19 (variété : un morceau de base ne revient pas avant `VARIETY_DAYS` jours, par époques bornées, à la place du repos par
 * groupes ; tirages prouvés dans l'ordre de leur score estimé ; mutateurs de silhouette et 37 variantes ajoutées au bout de leurs morceaux) ;
 * 15 depuis le lot 20 (plateformes mobiles : niveaux en sim v5, morceaux à plateformes, règles de trajet) ;
 * 16 depuis le lot 22 (presses : niveaux en sim v6, morceaux de l'usine à presses, règles du générateur) ;
 * 17 depuis le lot 23 (champignons : niveaux en sim v7, morceaux de la forêt à champignons, règles du générateur) ;
 * 18 depuis le lot 24 (stalactites : niveaux en sim v8, morceaux de la glace à stalactites, règles du générateur) ;
 * 19 depuis le lot 25 (lasers : niveaux en sim v9, morceaux du néon à lasers, règles du générateur ; variété `VARIETY_DAYS` = 4) ;
 * 20 depuis le lot 26 (ponts à interrupteur : niveaux en sim v10, morceaux de la nuit à ponts, règles du générateur ; équilibre des mécaniques de chaque thème) ;
 * 21 depuis le lot 27 (niveaux en sim v11 : un nouvel essai à zéro avant le premier point de passage, reprise volontaire ; forêt : le vent souffle en continu, plus de rafales) ;
 * 22 depuis le lot 28 (niveaux en sim v12 : les blocs alternés gardent leur état à la reprise ; chaque variante à alternés se reprend aussi depuis l'état B ; jamais d'alterné hors du néon) ;
 * 23 depuis le lot V1 de la plateforme (le sac de thèmes : jamais deux jours de suite le même thème, chaque thème une fois par cycle de cinq jours ; la physique, les morceaux et la
 * simulation ne changent pas : `JUMP_SIM_VERSION` reste 12, un niveau g22 se rejoue tel quel et garde son thème de l'ancienne règle) ;
 * 24 depuis le lot 30 (niveaux en sim v13 : le maintien minimal du saut ; appuis humains d'au moins 6 pas, durée d'appui tolérée à ±4 pas ; catalogue re-résolu) ;
 * 25 depuis le lot 31 (la place autour de la lame : 2 tuiles libres entre une scie mobile et la paroi d'une cheminée ; portion dure selon la pire phase ; la simulation ne change pas :
 * `JUMP_SIM_VERSION` reste 13, un niveau g24 se rejoue tel quel) ;
 * 26 depuis le lot 32 (niveaux en sim v14 : un point de passage ne se valide que sur son palier ; règle « aucun raccourci par point de passage » : le puits d'un palier est fermé à
 * `PALIER_HEADROOM_ROWS` rangées, une zone ne s'atteint que par la portion qui la précède ou par sa voie lente ; un niveau g25 se rejoue tel quel en v13) ;
 * 27 depuis le lot JC1 (niveaux en sim v15 : canons, boulets et patrouilleurs écrasables ; morceaux qui les utilisent, jours « à canons ou ennemis », règles du générateur ; un niveau g26 se rejoue tel quel en v14) ;
 * 28 depuis le lot JC2 (niveaux en sim v16 : le Désert, 6ᵉ thème du sac ; ses morceaux à sables mouvants, tourbillons, statues à dards et scorpions ; un niveau g27 se rejoue tel quel en v15) ;
 * 29 depuis le lot JM1 (niveaux en sim v18 : plateformes en cercle, qui tombent, ascenseurs ; leurs morceaux, les jours « à plateformes mobiles », les règles du générateur ; un niveau g28 se rejoue tel quel en v16) ;
 * 30 depuis le lot JM2 (niveaux en sim v19 : inversion de gravité, mur accrocheur ; leurs morceaux, les jours « à gravité », les règles du générateur ; un niveau g29 se rejoue tel quel en v18).
 */
export const JUMP_GENERATOR_VERSION = 32;

/** Unités entières par tuile : 16 px × 256 sous-pixels. Tout l'état de la simulation (positions, vitesses par tick) est en unités. */
export const UNITS_PER_TILE = 4096;

/** Lot JCG9 : le côté du carré (unités) d'une étoile, centré sur sa tuile : 0,75 tuile, plus large que le personnage n'est haut de moins d'un quart de tuile. La boîte du personnage le chevauche (ses bords se touchent : non). */
export const STAR_SIZE = (UNITS_PER_TILE * 3) / 4;

/** Les deux entrées d'un morceau (lot 4) : à l'arrêt, ou en élan. Lot 21 : ici (et non dans `modules.ts`) pour que lire l'adresse du jeu ne charge pas le catalogue. */
export const MODULE_ENTRIES = ["arret", "elan"] as const;
export type ModuleEntry = (typeof MODULE_ENTRIES)[number];
/** Longueur du palier standard (lot 6), en tuiles : celle d'un raccord du niveau du jour. Lot 21 : ici, lue par les joueurs fictifs (`demo.ts`) sans le catalogue. */
export const PALIER_LENGTH = 2;
