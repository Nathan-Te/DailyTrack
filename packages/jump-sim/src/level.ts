import { JUMP_MICRO_MAX, JUMP_MIN_HOLD, JUMP_SIM_VERSION_MAX, GRAVITY_VERSION, HAZARD_VERSION, MIN_HOLD_VERSION, MOBILE_VERSION, SECTION_CLOCK_VERSION, SINGLE_CLOCK_VERSION, STARS_PER_LEVEL, STAR_VERSION, UNITS_PER_TILE } from "./constants";
import {
  BOULDER_MAX_CYCLE,
  BOULDER_MAX_FLIGHT,
  BOULDER_MIN_CYCLE,
  BOULDER_MIN_FLIGHT,
  BOULDER_SIZE,
  CHAIN_MAX_TILES,
  CHAIN_MIN_TILES,
  DIVE_DOWN,
  DIVE_HOLD,
  DIVE_MAX_DEPTH,
  DIVE_MIN_DEPTH,
  DIVE_UP,
  FLYER_MAX_AMPLITUDE,
  FLYER_MAX_CYCLE,
  FLYER_MIN_CYCLE,
  HOP_MAX_CYCLE,
  HOP_MAX_HEIGHT,
  HOP_MIN_CYCLE,
  HOP_MIN_HEIGHT,
  boulderPath,
  diveOffset,
  hopOffset,
} from "./bestiaire";
import { idiv } from "./idiv";

// Un niveau est une grille ASCII, une ligne de texte par rangée de tuiles, la rangée 0 en haut, suivie (après une ligne vide) d'un
// **bloc annexe** facultatif qui déclare les sections et les scies mobiles. `parseLevel` ne fait que lire le texte ; les règles de jeu
// sont dans `player.ts` (le personnage) et `attempt.ts` (dangers, essais, chrono, arrivée).
//
// Légende de la grille (lot 2) :
//   `#` bloc plein · `.` vide · `S` départ · `F` arrivée (ces deux-là sont des tuiles vides repérées)
//   `^` `v` `<` `>` pics, pointe vers le haut / le bas / la gauche / la droite (tuile traversable, boîte mortelle réduite)
//   `o` petite scie fixe (rayon ≈ ½ tuile) · `O` grande scie fixe (rayon ≈ 1,5 tuile), centrées sur leur tuile (traversable)
//   `x` bloc friable (plein, cède `crumbleDelay` pas après le premier contact) · `*` ressort (plein, lance vers le haut qui s'y pose)
//   `[` tapis roulant vers la gauche · `]` tapis roulant vers la droite · `~` glace (lot 11) : blocs pleins dont seule la **face du dessus**
//       agit (le tapis fait avancer, la glace fait glisser) ; leurs murs et leur dessous sont ceux d'un bloc ordinaire
//   `b` `d` **blocs clignotants** (lot 12, thème nuit) : blocs pleins qui apparaissent et disparaissent en rythme. Le cycle est déclaré dans
//       le bloc annexe (`clignote`, ci-dessous) ; `b` est solide pendant la fenêtre déclarée, `d` (le second groupe) **en opposition de
//       phase** : solide pendant le reste du cycle. Un bloc qui devrait devenir solide pendant que le personnage le chevauche **reste
//       traversable jusqu'à ce que le personnage en sorte** : on ne meurt jamais écrasé ni coincé
//   `A` `B` **blocs alternés** (lot 12, thème néon) : deux jeux de blocs pleins dont **exactement un est solide à la fois**. **Chaque saut qui
//       part** (sol, coyote, saut mural, saut gardé dans le tampon qui part vraiment — pas un ressort, pas un simple appui) inverse les deux
//       jeux. Au départ de l'essai, **A est solide** ; **franchir un point de passage** remet A solide (jusqu’à la version 13 ; lot 32 : plus depuis la version 14), et la mort ramène l'état du point de
//       reprise (donc A). Même règle de sortie que les clignotants
//   `%` **sables mouvants** (lot JC2, Désert) : un bloc plein dont la face du dessus **engloutit** : posé dessus sans avancer, le personnage s'enfonce (`AttemptState.sink`) ; en courant il remonte ;
//       un saut l'en sort ; au bout de `SINK_TICKS` pas d'enfoncement il s'enlise et meurt (`DEATH_SAND`)
//   `m` `w` `(` `)` **champignons rebonds** (lot 23, thème forêt) : tuiles **traversables** (ni un bloc, ni un danger) posées contre un bloc plein — `m` sur un
//       sol (le chapeau regarde vers le haut), `w` sous un plafond (vers le bas), `)` contre un mur à sa gauche (le chapeau regarde vers la droite), `(` contre un mur
//       à sa droite (vers la gauche) : le renflement du signe est du côté du chapeau. **Au contact** de son chapeau (la moitié de la tuile du côté du chapeau, `mushroomPad`),
//       quand la boîte du personnage commence à la chevaucher, il donne une impulsion entière dans la direction du chapeau (`mushroomBounce`, constantes `MUSHROOM_*`)
//   `W` **mur accrocheur** (lot JM2, version 19) : un bloc plein dont les flancs **retiennent** : le personnage qui s'y appuie en l'air y glisse à `GRIP_SLIDE_SPEED` (≈ 1,9 tuile/s) au lieu de `slideSpeed`.
//       Le saut mural, lui, marche sur tout mur plein (depuis le lot 1) ; le `W` est le mur **marqué**, celui sur lequel on a le temps de réagir.
//   `=` **sol qui s'effondre en chaîne** (lot JM3, version 20) : une rangée d'au moins 3 `=` côte à côte est **une** chaîne ; pleine tant qu'on ne s'y est pas posé, puis elle tombe tuile après tuile,
//       de gauche à droite (`bestiaire.ts`).
//   Lot JM3 (version 20), bloc annexe :
//   volant <id> vague <c0>-<c1> <rangée> <amplitude> <cycle> <décalage>   ·   volant <id> pique <col,rangée> <profondeur> <cycle> <décalage>
//   sauteur <id> <col,rangée> <hauteur> <cycle> <décalage> [plafond]      ·   epineux <id> <col,rangée> <décalage> [plafond]
//   rocher <id> <g|d> <col,rangée> <cycle> <décalage> [plafond]
//   `U` `D` **portiques de gravité** (lot JM2, version 19) : tuiles **vides** (traversables). Quand le **centre** du personnage entre dans un `U`, la gravité s'**inverse** (il « tombe » vers le haut, la tête en bas) ;
//       dans un `D`, elle redevient normale. Idempotent : traverser deux `U` de suite n'a pas d'autre effet. Un portique est une colonne de tuiles qui barre toute la hauteur libre ; la gravité est normale au départ
//       d'un essai et à chaque reprise (`AttemptState.gravity`).
//   `C` point de passage (tuile vide repérée, posée sur un sol sûr ; un seul par colonne) : le centre du personnage qui **franchit sa colonne**
//       vers la droite, vivant, à n'importe quelle hauteur, l'active (lot 4) ; à la mort, on reprend sur lui, au sol, chrono qui continue
//
// Bloc annexe (une déclaration par ligne, `//` commente la ligne) :
//   maintien <pas>
//       (lot 30) le maintien minimal du saut du niveau (0 à `MAX_MIN_HOLD`) ; absent : `JUMP_MIN_HOLD` (10) depuis la version 13, 0 avant. Les morceaux joués seuls le
//       déclarent (ils restent en version 3 : une horloge par section) ; un niveau du jour n'a pas besoin de la ligne.
//   version <3|4|5|6|7|8|9>
//       (lot 15) la version de la simulation du niveau (`Level.simVersion`) ; absente : 3. **En v3**, chaque section a son horloge, mise en
//       marche la première fois que le personnage y entre (« phase » d'un élément = pas écoulés depuis, 0 avant) ; **en v4, une seule horloge** :
//       la phase d'un élément vaut `t + phase de sa section` (`t` : le chrono de l'essai), dès avant le départ et sans jamais revenir à zéro.
//   section <nom> <col0>-<col1> [phase <p>]
//       plage de colonnes (bornes comprises), sans chevauchement ; un élément mobile appartient à la section de son premier point. En v3 son
//       cycle démarre la première fois que le personnage y entre ; en v4 (lot 15) il tourne toujours, décalé de `p` pas (0 à `MAX_PHASE`,
//       défaut 0 ; seulement en v4).
//   scie <id> <rayon> <cycle> <aller-retour|boucle> <col,rangée> <col,rangée>…
//       rayon : `o`, `O` ou un nombre de tuiles (`0.75`) ; cycle : durée d'un tour complet, en pas (120 = 1 s) ; points de passage : centres
//       de tuiles. `boucle` revient du dernier point au premier ; `aller-retour` repart en sens inverse.
//   clignote <section> <cycle> <solide> <décalage>
//       (lot 12) le cycle des blocs clignotants `b` et `d` de la section : `cycle` pas en tout, `solide` pas où `b` est solide (1 à cycle − 1),
//       `décalage` : position dans le cycle au pas 0 (0 à cycle − 1). Au pas de phase `p` (pas écoulés depuis que le personnage est entré dans
//       la section ; 0 avant), `q = (p + décalage) mod cycle` : `b` est solide si `q < solide`, `d` si `q ≥ solide`. Un bloc `b` ou `d` doit
//       être dans une section qui déclare son cycle.
//   plateforme <id> <largeur> <h|v> <cycle> <col,rangée> <col,rangée>
//       (lot 20, version 5) une **plateforme mobile** : une rangée de `largeur` (2 à 4) tuiles qui fait un aller-retour entre deux positions (le coin
//       haut-gauche de sa première tuile : `col,rangée` du départ, puis de l'autre extrémité), horizontal (`h`, même rangée) ou vertical (`v`, même
//       colonne), en `cycle` pas (pair, 120 à 1 200) : position = `f(phase)` entière, la phase de sa section (comme une scie), **ralentie aux deux
//       extrémités** par une table entière (`PLATFORM_EASE`). **À sens unique** : on se pose dessus par le haut ; on la traverse par-dessous et
//       par les côtés, sans saut mural, sans jamais être écrasé. Posé dessus, le personnage est porté (il reçoit son déplacement à chaque pas) ;
//       au saut il garde sa vitesse horizontale (pas la verticale). Elle n'est pas dans la grille : toutes les tuiles de son trajet sont vides.
//   plateforme <id> <largeur> cercle <cycle> <col,rangée> <rayon> [anti]
//       (lot JM1, version 18) une plateforme qui **tourne en cercle** : `col,rangée` est le centre du cercle (le coin haut-gauche de sa première tuile quand elle y passe), `rayon` de 1 à `MAX_CIRCLE_RADIUS`
//       tuiles, un tour en `cycle` pas (pair, `MIN_CIRCLE_CYCLE` à `MAX_PLATFORM_CYCLE`), **à vitesse constante** sur l'horloge de sa section (`f(phase)`, table de sinus entière `CIRCLE_SIN`) ; elle part du point
//       le plus à droite (`col + rayon, rangée`) et descend (sens des aiguilles d'une montre) ; `anti` : elle monte (sens inverse). Même sens unique et même portage que les rails.
//   plateforme <id> <largeur> chute <délai> <col,rangée>
//       (lot JM1, version 18) une plateforme qui **tombe** : fixe tant qu'on n'y est pas monté ; `délai` pas (`FALL_MIN_DELAY` à `FALL_MAX_DELAY`) après qu'on s'y est posé, elle lâche (elle tremble pendant l'attente)
//       et tombe en accélérant (`FALL_ACCEL`) : on n'est plus porté, on tombe. Son état (`AttemptState.mobiles`, 0 intacte, sinon les pas écoulés depuis qu'on s'y est posé) **revient à intact à la reprise**, comme les blocs friables.
//   plateforme <id> <largeur> ascenseur <aller> <attente> <col,rangée> <col,rangée>
//       (lot JM1, version 18) un **ascenseur** : au repos en `a` (première position, même colonne ou même rangée que la seconde) ; quand on **monte dessus** il part vers `b` en `aller` pas (`LIFT_MIN_GO` à `LIFT_MAX_GO`,
//       ralenti aux deux bouts par `PLATFORM_EASE`), attend `attente` pas (`LIFT_MIN_WAIT` à `LIFT_MAX_WAIT`) puis revient en `a` en `aller` pas, où il se remet au repos. Même état que la chute (`AttemptState.mobiles`, les pas
//       écoulés depuis qu'on y est monté, 0 au repos). Un niveau en version 18 seulement.
//   presse <id> <largeur> <col,rangée> <course> <attente> <chute> <pause> <remontée>
//       (lot 22, version 6, thème usine) une **presse** : un bloc de `largeur` (2 ou 3) tuiles sur `PRESS_HEIGHT_TILES` (2) de haut, qui descend et remonte à la
//       verticale dans une colonne libre. `col,rangée` : le coin haut-gauche de sa position **haute** ; `course` : de combien de tuiles elle descend. Son cycle,
//       en pas, est `attente` (en haut, au moins 120 : 1 s) + `chute` (rapide, table `PRESS_FALL`) + `pause` (en bas) + `remontée` (lente, au moins
//       `PRESS_RISE_FACTOR` fois la chute, table de ralenti `PLATFORM_EASE`). Position = `f(phase)` de sa section, **entière et pure**, exactement en haut à la
//       phase 0 de chaque cycle. **Toute la presse tue au contact** (`DEATH_PRESS`) : on ne monte pas dessus, elle ne pousse ni n'écrase physiquement, elle
//       n'est pas dans la grille (toute la colonne de sa course est vide). Le sol sous sa position basse est une règle du générateur (`presses.ts`).
//   stalactite <id> <col,rangée> <avant> <après>
//       (lot 24, version 8, thème glace) une **stalactite** : un pic de glace de `STALACTITE_TILES` (2) tuiles de haut accroché à un plafond plein (la tuile au-dessus de
//       `col,rangée` est un bloc plein, les deux tuiles du corps sont vides). **Elle se déclenche** quand le centre du personnage entre dans sa **zone** : les colonnes
//       `col − avant` à `col + après` (1 à `STALACTITE_MAX_REACH` de chaque côté), à hauteur de son corps ou plus bas. Déclenchée, elle **tremble**
//       `STALACTITE_SHAKE_TICKS` pas (0,5 s, sans bouger), **tombe** en accélérant (`STALACTITE_DROP`, table entière) puis **se brise** au premier contact avec un bloc
//       plein (ou en sortant de la grille) et disparaît. **Elle tue au contact tant qu'elle tremble ou tombe** (`DEATH_STALACTITE`) ; intacte ou brisée, elle ne tue pas.
//       Elle n'est pas sur l'horloge : son état (`AttemptState.stalactites`) revient à intact à la reprise, comme les blocs friables. Rien n'est dans la grille.
//   laser <id> <h|v> <col,rangée> <longueur> <cycle> <allumé> <décalage>
//       (lot 25, version 9, thème néon) un **laser fixe** : un rayon horizontal (`h`) ou vertical (`v`) de `longueur` (1 à `LASER_MAX_LENGTH`) tuiles dont la première est
//       `col,rangée`, **entre deux émetteurs posés sur des pleins** : les deux tuiles qui le bornent (avant la première, après la dernière) sont des blocs pleins `#`, les tuiles
//       du rayon sont vides. Allumé ou éteint selon l'horloge de sa section (`f(t + phase)`, entière) : au chrono de section `p`, `q = (p + décalage) mod cycle`, il est
//       **allumé pour `q < allumé`**. Chaque phase dure au moins `LASER_MIN_OFF` (1 s) éteinte et `LASER_MIN_ON` (0,75 s) allumée. **Allumé, le rayon tue au contact**
//       (`DEATH_LASER`, une bande de `LASER_THICKNESS` au milieu de ses tuiles) ; éteint, on le traverse. Les émetteurs sont des pleins inoffensifs.
//   barre <id> <h|v> <longueur> <cycle> <col,rangée> <col,rangée>
//       (lot 25, version 9, thème néon) une **barre laser coulissante** : un rayon toujours allumé de `longueur` (2 à `LASER_BAR_MAX_LENGTH`) tuiles, horizontal (`h`) ou vertical
//       (`v`), dont les deux émetteurs glissent **en parallèle** (le rayon reste parallèle à lui-même) perpendiculairement à sa longueur, d'une position à l'autre (le coin
//       haut-gauche de sa première tuile : `col,rangée` du départ, puis de l'autre extrémité — même colonne pour `h`, même rangée pour `v`), en aller-retour de `cycle` pas (pair,
//       `LASER_BAR_MIN_CYCLE` à `LASER_BAR_MAX_CYCLE`) : position = `f(phase)` entière, **ralentie aux deux extrémités** par `PLATFORM_EASE`, vitesse de pointe sous `MAX_LASER_STEP`.
//       Toutes les tuiles de son trajet sont vides. **Seul le rayon tue** ; les émetteurs, dessinés aux deux bouts, ne bloquent ni ne tuent (aucun plein mobile).
//   pont <id> <délai> <col,rangée> <tuiles>…
//       (lot 26, version 10, thème nuit) un **pont à interrupteur** : `col,rangée` est l'**interrupteur**, une tuile au sol (un bloc plein `#`) ; `tuiles` sont les tuiles du pont **dans
//       l'ordre où il s'éteint**, en partant de l'interrupteur : `c,r` une tuile, `c0-c1,r` une rangée (de `c0` à `c1`, dans ce sens), `c,r0-r1` une colonne (de `r0` à `r1`) ; droit,
//       en marches ou coudé selon ce qu'on écrit (au plus `BRIDGE_MAX_TILES`). Toutes sont **vides** dans la grille : éteint, le pont se traverse comme du vide. Quand le personnage
//       **se pose** sur l'interrupteur (il y arrive au sol alors qu'il n'y était pas au pas d'avant), tout le pont s'allume : ses tuiles deviennent pleines. Après `délai` pas
//       (`BRIDGE_MIN_DELAY` : 1 s au moins), elles s'éteignent **une à une** : la tuile de rang `k` reste pleine `délai + k × BRIDGE_STEP` pas depuis l'allumage. Se poser de nouveau
//       sur l'interrupteur rallume tout le pont et relance le délai. Une tuile qui s'éteint sous le personnage le laisse tomber. Pas sur l'horloge : son état (`AttemptState.bridges`)
//       revient à éteint à la reprise, comme les blocs friables.
//   canon <id> <g|d|h|b> <col,rangée> <cycle> <décalage>
//       (lot JC1, version 15, tous les thèmes) un **canon** : un bloc plein `#` en `col,rangée` qui tire, vers la gauche (`g`), la droite (`d`), le haut (`h`) ou le bas (`b`), un **boulet**
//       à rythme fixe. La tuile qui suit le canon dans le sens du tir est sa bouche (vide) ; le boulet part de là, **en ligne droite à vitesse fixe** (`BALL_SPEED`), et **disparaît sur le premier bloc
//       plein** (ou au bord de la grille) : de la bouche à ce bloc, au moins `CANNON_MIN_REACH` et au plus `CANNON_MAX_REACH` tuiles libres. Horloge de sa section (`f(t + phase)`, entière) :
//       `q = (phase + décalage) mod cycle`, un boulet part au pas où `q = 0` (`cycle` de `CANNON_MIN_CYCLE` à `CANNON_MAX_CYCLE`) ; plusieurs boulets peuvent voler ensemble. **Un boulet tue au contact**
//       (`DEATH_BALL`, une boîte de `BALL_SIZE`) ; le canon, lui, est un plein inoffensif. Dans le trajet : ni bloc friable, clignotant, alterné ni pont (rien qui change la longueur du vol).
//   patrouilleur <id> <col,rangée> <décalage>
//       (lot JC1, version 15, tous les thèmes) un **patrouilleur** : un ennemi qui se tient dans la tuile vide `col,rangée`, **sur un sol plein** (la tuile d'en dessous), et va et vient
//       **à vitesse fixe** (`ENEMY_SPEED`) sur ce sol, jusqu'au bord (une tuile sans sol) ou contre un mur (une tuile qui n'est pas vide), où il **fait demi-tour** : son aller-retour est lu
//       dans la grille (`patrolRange`, au moins `ENEMY_MIN_TILES` tuiles). Position = `f(phase)` entière : triangle de période `cycle` (`enemyCycle`), `décalage` pas d'avance sur la phase de sa
//       section. **Le toucher de côté ou par en dessous tue** (`DEATH_ENEMY`, une boîte de `ENEMY_SIZE`) ; **lui sauter dessus l'écrase** (`enemyStomped`) : le personnage rebondit, le patrouilleur
//       disparaît jusqu'à la reprise (`AttemptState.enemies`). Il n'est pas dans la grille et ne porte pas : on le traverse une fois écrasé.
//   etoile <n> <col,rangée>
//       (lot JCG9, version 17, **campagne seulement**) une **étoile** : la n-ième (1 à `STARS_PER_LEVEL`) d'un niveau de la campagne, posée au centre de la tuile **vide** `col,rangée` (ni plein, ni danger, ni
//       point de passage, ni départ ou arrivée). **La toucher la ramasse** (`AttemptState.stars`, un bit par étoile ; `AttemptEvents.star`) : la boîte du personnage chevauche son carré de `STAR_SIZE`.
//       Elle n'est pas dans la grille, ne gêne rien, n'a ni horloge ni danger : la physique d'un niveau à étoiles est celle de la v16. Un niveau en version 17 déclare ses trois étoiles (ou aucune : les essais).
//   vent <col0>-<col1> <rang0>-<rang1> <haut|gauche|droite> <force> [rafale <cycle> <actif> <décalage>]
//       (lot 13, thème forêt) une **zone de vent** : un rectangle de tuiles (bornes comprises), **traversable** (ce n'est pas un bloc), qui
//       pousse le personnage tant que **le centre** de sa boîte y est, au sol comme en l'air. `haut` : une accélération verticale qui compense
//       la gravité et au-delà, jusqu'à une vitesse de montée `windRise` (on plane, on se fait porter) ; `gauche` / `droite` : une accélération
//       horizontale jusqu'à une vitesse de dérive `windDrift`, qui s'ajoute à la commande (comme un tapis). `force` : en pourcentage des
//       réglages (`WIND_MIN_FORCE` à `WIND_MAX_FORCE`, 100 = les réglages tels quels). En sortant de la zone, la vitesse acquise est gardée et la
//       physique ordinaire reprend. Sans `rafale`, la zone souffle toujours ; avec, elle souffle `actif` pas sur `cycle`, décalée de
//       `décalage` : au pas de phase `p` de la section de sa première colonne (pas écoulés depuis que le personnage y est entré ; 0 avant),
//       `q = (p + décalage) mod cycle`, elle souffle si `q < actif`. La mort et la reprise remettent l'horloge à zéro (comme les scies). Deux
//       zones ne se chevauchent pas ; une zone en rafale doit être dans une section.

export const TILE_EMPTY = 0;
export const TILE_SOLID = 1;
/** Bloc friable `x` : plein tant qu'il n'est pas tombé. */
export const TILE_CRUMBLE = 2;
/** Ressort `*` : plein ; s'y poser lance vers le haut. */
export const TILE_SPRING = 3;
/** Pics : la pointe vers le haut `^`, le bas `v`, la gauche `<`, la droite `>`. */
export const TILE_SPIKE_UP = 4;
export const TILE_SPIKE_DOWN = 5;
export const TILE_SPIKE_LEFT = 6;
export const TILE_SPIKE_RIGHT = 7;
/** Lot 11 : tapis roulant vers la gauche `[`, vers la droite `]`, glace `~` (blocs pleins à face du dessus particulière). */
export const TILE_BELT_LEFT = 8;
export const TILE_BELT_RIGHT = 9;
export const TILE_ICE = 10;
/**
 * Lot 12 : blocs clignotants (`b`, `d`) et alternés (`A`, `B`). Le code d'une tuile de `Level.tiles` et de `AttemptState.tiles` est son **état
 * actuel** : plein (`…_ON`) ou absent (`…_OFF`, traversable) ; à quel groupe elle appartient se lit dans `Level.blinks` / `Level.alts`.
 */
export const TILE_BLINK_ON = 11;
export const TILE_BLINK_OFF = 12;
export const TILE_ALT_ON = 13;
export const TILE_ALT_OFF = 14;
/**
 * Lot 26 : une tuile de pont allumée (pleine). Éteinte, c'est `TILE_EMPTY` : dans `Level.tiles` (et pour le dessin des blocs) les tuiles d'un pont sont toujours vides ; `AttemptState.tiles`
 * y met `TILE_BRIDGE_ON` tant que la tuile est allumée (`settleBridges`).
 */
export const TILE_BRIDGE_ON = 15;
/** Lot JC2 : les sables mouvants (`%`) : un bloc plein dont la face du dessus engloutit celui qui s'y tient sans avancer (voir `SINK_TICKS`). */
export const TILE_QUICKSAND = 16;
/** Lot JM2 : le mur accrocheur (`W`) : un bloc plein dont les flancs retiennent (glisse lente). */
export const TILE_GRIP = 17;
/** Lot JM3 : une tuile (`=`) d'un sol qui s'effondre en chaîne. */
export const TILE_CHAIN = 18;
export type Tile = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18;

/** Vrai pour une tuile qui arrête le personnage : bloc plein, bloc friable (pas encore tombé), ressort, tapis, glace, bloc clignotant ou alterné présent. */
export function isSolidTile(t: number): boolean {
  return (t >= TILE_SOLID && t <= TILE_SPRING) || (t >= TILE_BELT_LEFT && t <= TILE_ICE) || t === TILE_BLINK_ON || t === TILE_ALT_ON || t === TILE_BRIDGE_ON || t === TILE_QUICKSAND || t === TILE_GRIP || t === TILE_CHAIN;
}

/** Vrai pour un bloc clignotant ou alterné (présent ou absent). */
export function isDynamicTile(t: number): boolean {
  return t >= TILE_BLINK_ON && t <= TILE_ALT_OFF;
}

/** Vrai pour un tapis roulant (l'un ou l'autre sens). */
export function isBeltTile(t: number): boolean {
  return t === TILE_BELT_LEFT || t === TILE_BELT_RIGHT;
}

/** Vrai pour un pic (n'importe quelle orientation). */
export function isSpikeTile(t: number): boolean {
  return t >= TILE_SPIKE_UP && t <= TILE_SPIKE_RIGHT;
}

/**
 * Taille maximale d'un niveau, en tuiles. Bornes choisies pour que tous les calculs entiers restent exacts : coordonnées sur 32 bits
 * (`tileOf`), distances au carré des scies et interpolations des trajets sous `Number.MAX_SAFE_INTEGER` (test « bornes »).
 */
export const MAX_LEVEL_WIDTH = 2048;
export const MAX_LEVEL_HEIGHT = 512;
/** Au plus ce nombre de points de passage par scie mobile, et ce cycle (10 minutes). */
export const MAX_SAW_POINTS = 32;
export const MAX_SAW_CYCLE = 72_000;
/** Rayon maximal d'une scie : 4 tuiles. */
export const MAX_SAW_RADIUS = 4 * UNITS_PER_TILE;
/** Lot 12 : cycle d'un bloc clignotant, en pas : de 2 à 1 200 (10 s). */
export const MIN_BLINK_CYCLE = 2;
export const MAX_BLINK_CYCLE = 1200;
/** Lot 13 : force d'une zone de vent, en % des réglages (`windAccel`, `windRise`, `windDrift`), et cycle d'une rafale (de 2 pas à 10 s). */
export const WIND_MIN_FORCE = 25;
export const WIND_MAX_FORCE = 200;
export const MIN_GUST_CYCLE = 2;
export const MAX_GUST_CYCLE = 1200;

/**
 * Rayon **mortel** des scies fixes, en unités. Un peu moins que le dessin : le disque plein a ce rayon, les dents le dépassent
 * (`o` : 7/16 de tuile, dents jusqu'à ½ ; `O` : 11/8, dents jusqu'à 1,5). Toucher une dent ne tue pas, toucher le disque tue.
 */
export const SAW_SMALL_RADIUS = 1792;
export const SAW_BIG_RADIUS = 5632;

/** Une tuile, par colonne (de gauche à droite) et rangée (de haut en bas). */
export interface Cell {
  col: number;
  row: number;
}

export interface Point {
  x: number;
  y: number;
}

export interface Section {
  name: string;
  /** Colonnes couvertes, bornes comprises. */
  c0: number;
  c1: number;
  /** Lot 15, niveau v4 : décalage de l'horloge de la section, en pas (phase d'un élément = `t + phase`) ; toujours 0 en v3. */
  phase: number;
}

/** Lot 15 : plus grand décalage d'une section (en pas) : le chrono plus la phase restent des entiers exacts. */
export const MAX_PHASE = 1_000_000_000;
/** Lot 30 : le plus grand maintien minimal déclarable (`maintien <n>`). */
export const MAX_MIN_HOLD = 60;

/** Lot 15 : `v mod n` toujours dans [0, n) (aussi pour `v` négatif : l'affichage avant le départ), entier, jamais −0. */
export function cycleMod(v: number, n: number): number {
  const r = v % n;
  return r < 0 ? r + n : r + 0;
}

export type SawMode = "fixe" | "aller-retour" | "boucle";

export interface Saw {
  /** Identifiant (`o3`, `O7` pour une scie fixe : sa lettre et son rang dans la grille). */
  id: string;
  /** Rayon mortel, unités. */
  radius: number;
  mode: SawMode;
  /** Points de passage déclarés (centres, unités). */
  points: readonly Point[];
  /** Durée d'un cycle, en pas (0 pour une scie fixe). */
  cycle: number;
  /** Section qui la met en marche (indice dans `Level.sections`), −1 pour une scie fixe. */
  section: number;
  /** Trajet fermé parcouru en un cycle : `nodes[0] … nodes[n−1]` puis retour à `nodes[0]` ; `times[k]` = pas où l'on passe au nœud k. */
  nodes: readonly Point[];
  times: readonly number[];
}

/** Lot 12 : le cycle des blocs clignotants d'une section (`clignote`, voir l'en-tête). */
export interface BlinkCycle {
  cycle: number;
  solid: number;
  shift: number;
}

/** Lot 12 : un bloc clignotant. `group` : 0 pour `b`, 1 pour `d` (en opposition de phase) ; `section` : indice dans `Level.sections`. */
export interface BlinkBlock {
  col: number;
  row: number;
  group: number;
  section: number;
}

/** Lot JM2 : un portique de gravité (tuile `U` ou `D`, vide). `inverted` : vrai pour `U` (la gravité s'inverse), faux pour `D` (elle revient). */
export interface Gate {
  col: number;
  row: number;
  inverted: boolean;
}

/** Lot 12 : un bloc alterné. `set` : 0 pour `A` (solide au départ), 1 pour `B`. */
export interface AltBlock {
  col: number;
  row: number;
  set: number;
}

/** Lot 13 : sens d'une zone de vent. */
export const WIND_UP = 1;
export const WIND_LEFT = 2;
export const WIND_RIGHT = 3;
export const WIND_DIR_NAMES = ["", "haut", "gauche", "droite"] as const;

/** Lot 13 : une rafale (`rafale <cycle> <actif> <décalage>`, voir l'en-tête). */
export interface Gust {
  cycle: number;
  active: number;
  shift: number;
}

/** Lot 13 : une zone de vent (traversable). Colonnes et rangées bornes comprises ; `section` : celle de sa première colonne (−1 : aucune). */
export interface WindZone {
  c0: number;
  c1: number;
  r0: number;
  r1: number;
  /** `WIND_UP`, `WIND_LEFT` ou `WIND_RIGHT`. */
  dir: number;
  /** En % des réglages. */
  force: number;
  /** null : souffle toujours. */
  gust: Gust | null;
  section: number;
}

/** Lot 20 : largeur d'une plateforme mobile, en tuiles ; cycle d'un aller-retour (pas, pair) ; trajet (tuiles) ; déplacement maximal par pas (unités). */
export const PLATFORM_MIN_WIDTH = 2;
export const PLATFORM_MAX_WIDTH = 4;
export const MIN_PLATFORM_CYCLE = 120;
export const MAX_PLATFORM_CYCLE = 1200;
export const MAX_PLATFORM_TRAVEL = 12;
export const MAX_PLATFORM_STEP = 256;

/** Lot 20 : le nombre d'intervalles de la table de ralenti, et la valeur d'arrivée (le trajet entier). */
export const PLATFORM_EASE_STEPS = 64;
export const PLATFORM_EASE_ONE = 4096;

/**
 * Lot 20 : la **table de ralenti** d'une plateforme (entiers, 65 valeurs de 0 à 4 096) : `3k² − k³/32` tronqué, soit la courbe 3u² − 2u³ (u = k/64) :
 * elle démarre et finit presque à l'arrêt (2, 11, 26, 46… sur 4 096 pour les premiers intervalles) et va vite au milieu (environ 96 par intervalle).
 * Écrite en dur, aucun calcul à virgule ; `test/plateformes.test.ts` vérifie la formule.
 */
export const PLATFORM_EASE: readonly number[] = Object.freeze([
  0, 2, 11, 26, 46, 71, 101, 136, 176, 220, 268, 321, 378, 438, 502, 569,
  640, 713, 789, 868, 950, 1033, 1119, 1206, 1296, 1386, 1478, 1571, 1666, 1760, 1856, 1952,
  2048, 2143, 2239, 2335, 2430, 2524, 2617, 2709, 2800, 2889, 2976, 3062, 3146, 3227, 3306, 3382,
  3456, 3526, 3593, 3657, 3718, 3774, 3827, 3875, 3920, 3959, 3994, 4024, 4050, 4069, 4084, 4093,
  4096,
]);

/** Lot JM1 : plateformes en cercle (rayon en tuiles, cycle d'un tour), qui tombent (délai avant la chute, pas) et ascenseurs (durée du trajet, attente en haut, pas). */
export const MIN_CIRCLE_RADIUS = 1;
export const MAX_CIRCLE_RADIUS = 4;
export const MIN_CIRCLE_CYCLE = 240;
export const FALL_MIN_DELAY = 24;
export const FALL_MAX_DELAY = 120;
export const LIFT_MIN_GO = 90;
export const LIFT_MAX_GO = 480;
export const LIFT_MIN_WAIT = 60;
export const LIFT_MAX_WAIT = 360;
/** Lot JM1 : une plateforme qui lâche accélère de `FALL_ACCEL` unités par pas², pendant `FALL_TICKS` pas (puis son état se fige : elle est loin sous la grille). */
export const FALL_ACCEL = 5;
export const FALL_TICKS = 90;

/**
 * Lot JM1 : le quart d'onde du sinus de la plateforme en cercle, entier : `round(4096 · sin(k · π / 128))` pour `k` de 0 à 64 (0 à 4 096). Écrit en dur : aucun calcul à virgule dans la simulation ;
 * `test/plateformesMobiles.test.ts` le compare à la formule (à 1 près : exactement).
 */
export const CIRCLE_SIN: readonly number[] = Object.freeze([
  0, 101, 201, 301, 401, 501, 601, 700, 799, 897, 995, 1092, 1189, 1285, 1380, 1474,
  1567, 1660, 1751, 1842, 1931, 2019, 2106, 2191, 2276, 2359, 2440, 2520, 2598, 2675, 2751, 2824,
  2896, 2967, 3035, 3102, 3166, 3229, 3290, 3349, 3406, 3461, 3513, 3564, 3612, 3659, 3703, 3745,
  3784, 3822, 3857, 3889, 3920, 3948, 3973, 3996, 4017, 4036, 4052, 4065, 4076, 4085, 4091, 4095,
  4096,
]);

/** Lot 20 : une plateforme mobile (voir l'en-tête). `a` et `b` : les deux positions extrêmes (coin haut-gauche de sa première tuile, en tuiles). */
export interface Platform {
  id: string;
  /** Largeur en tuiles (2 à 4). */
  width: number;
  /** `h` : va et vient sur sa rangée ; `v` : sur sa colonne. (Cercle : `h` ; chute : `v`.) */
  axis: "h" | "v";
  /**
   * Un aller-retour, en pas (pair) pour un rail ; un tour pour un cercle. **Lot JM1** : pour un ascenseur, le nombre de valeurs que prend son compteur (`2 × aller + attente + 2`, voir `liftPos`) ; pour une plateforme
   * qui tombe, 1. C'est dans tous les cas le nombre de positions à parcourir pour balayer tout ce qu'elle peut occuper (`platformPos(p, t)`, `t` de 0 à `cycle − 1`).
   */
  cycle: number;
  /** Rail et ascenseur : la première position ; cercle : le départ du tour (`col + rayon, rangée`) ; chute : sa place. */
  a: Cell;
  /** Rail et ascenseur : la seconde position ; cercle : le point opposé (`col − rayon, rangée`) ; chute : sa place (= `a`). */
  b: Cell;
  /** Section dont elle suit l'horloge (indice dans `Level.sections`). */
  section: number;
  /** Lot JM1 (version 18) : **absent = un rail** (aller-retour `h` ou `v`, lot 20). `cercle` : tourne autour d'un axe ; `chute` : tombe après qu'on s'y est posé ; `ascenseur` : ne part que quand on monte dessus. */
  kind?: "cercle" | "chute" | "ascenseur";
  /** Cercle : le rayon (tuiles, `MIN_CIRCLE_RADIUS` à `MAX_CIRCLE_RADIUS`) et le sens (1 : descend d'abord, −1 : monte d'abord). */
  radius?: number;
  sens?: 1 | -1;
  /** Chute : les pas entre qu'on s'y pose et qu'elle lâche. */
  delay?: number;
  /** Ascenseur : les pas du trajet d'un bout à l'autre (`go`), et l'attente en haut (`wait`). */
  go?: number;
  wait?: number;
}

/** Lot JM1 : cette plateforme suit-elle l'horloge de sa section (rail, cercle) ? Une chute et un ascenseur n'ont que l'état `AttemptState.mobiles`. */
export const isClockPlatform = (p: Pick<Platform, "kind">): boolean => p.kind === undefined || p.kind === "cercle";
/** Lot JM1 : cette plateforme a-t-elle un état (`AttemptState.mobiles`) : une chute ou un ascenseur ? */
export const isEventPlatform = (p: Pick<Platform, "kind">): boolean => p.kind === "chute" || p.kind === "ascenseur";

/** Lot 22 : largeur d'une presse (tuiles), hauteur (tuiles), course (tuiles), durées (pas) et pas maximal de la chute (unités). */
export const PRESS_MIN_WIDTH = 2;
export const PRESS_MAX_WIDTH = 3;
export const PRESS_HEIGHT_TILES = 2;
export const PRESS_MIN_TRAVEL = 2;
export const PRESS_MAX_TRAVEL = 8;
/** Attente en haut : au moins 1 s (le joueur lit l'annonce et passe), au plus 5 s. */
export const PRESS_MIN_HOLD = 120;
export const PRESS_MAX_HOLD = 600;
/** Chute : de 0,15 s à 0,5 s ; pause en bas : de 0,25 s à 2 s ; remontée : au moins `PRESS_RISE_FACTOR` fois la chute (nettement plus lente), au plus 5 s. */
export const PRESS_MIN_FALL = 18;
export const PRESS_MAX_FALL = 60;
export const PRESS_MIN_REST = 30;
export const PRESS_MAX_REST = 240;
export const PRESS_RISE_FACTOR = 3;
export const PRESS_MAX_RISE = 600;
export const PRESS_MAX_CYCLE = 1200;
/** Déplacement maximal par pas à la fin de la chute : trois quarts de tuile (la presse, haute de 2 tuiles, n'enjambe jamais le personnage entre deux pas). */
export const MAX_PRESS_STEP = 3 * (UNITS_PER_TILE / 4);

/** Lot 23 : orientation d'un champignon = la direction de son chapeau (il y envoie le personnage). */
export const MUSHROOM_UP = 1;
export const MUSHROOM_DOWN = 2;
export const MUSHROOM_RIGHT = 3;
export const MUSHROOM_LEFT = 4;
/** Caractère de la grille de chaque orientation (`m` sol, `w` plafond, `)` mur à gauche, `(` mur à droite) et nom pour l'affichage et les outils. */
export const MUSHROOM_CHARS = ["", "m", "w", ")", "("] as const;
export const MUSHROOM_NAMES = ["", "sol", "plafond", "mur gauche", "mur droit"] as const;
/**
 * Lot 23 : les impulsions (unités/pas), **fixes et entières**. Au sol : 900 vers le haut (≈ 5,2 tuiles, un saut normal en fait 800 : ≈ 4,2) ; au plafond : 700 vers
 * le bas ; au mur : 460 à l'opposé du mur (13,5 tuiles/s, au-dessus de la course) et une légère montée de 420 (≈ 1,1 tuile). Un saut **tenu** au contact (le bit de saut
 * de la commande, à ce pas) multiplie le tout par `MUSHROOM_BOOST_PERCENT` / 100 (×1,3 : 1 170 vers le haut, ≈ 8,8 tuiles, mais la courbe se lit avant tout comme une
 * hauteur nettement plus grande que celle du rebond simple). Tous restent sous `MAX_SPEED`.
 */
export const MUSHROOM_UP_SPEED = 900;
export const MUSHROOM_DOWN_SPEED = 700;
export const MUSHROOM_SIDE_SPEED = 460;
export const MUSHROOM_RISE_SPEED = 420;
export const MUSHROOM_BOOST_PERCENT = 130;
/** Lot 23 : le chapeau est la moitié de la tuile du côté de sa direction : c'est là que le contact compte. */
export const MUSHROOM_PAD = UNITS_PER_TILE / 2;

/** Lot 23 : un champignon (tuile de la grille). `dir` : `MUSHROOM_UP`, `_DOWN`, `_RIGHT` ou `_LEFT`. */
export interface Mushroom {
  col: number;
  row: number;
  dir: number;
}

/**
 * Lot 23 : la zone de contact d'un champignon (unités) : la moitié de sa tuile du côté du chapeau, sur toute la largeur de la tuile. Un champignon de sol est
 * touché par le haut (on s'y pose) ou en y entrant de côté ; un champignon de mur, en s'en approchant.
 */
export function mushroomPad(m: Mushroom): { x: number; y: number; w: number; h: number } {
  const T = UNITS_PER_TILE;
  const x = m.col * T;
  const y = m.row * T;
  switch (m.dir) {
    case MUSHROOM_UP:
      return { x, y, w: T, h: MUSHROOM_PAD };
    case MUSHROOM_DOWN:
      return { x, y: y + T - MUSHROOM_PAD, w: T, h: MUSHROOM_PAD };
    case MUSHROOM_RIGHT:
      return { x: x + T - MUSHROOM_PAD, y, w: MUSHROOM_PAD, h: T };
    case MUSHROOM_LEFT:
      return { x, y, w: MUSHROOM_PAD, h: T };
    default:
      throw new RangeError(`mushroomPad : l'orientation ${m.dir} n'existe pas`);
  }
}

/** Lot 24 : hauteur du corps d'une stalactite (tuiles), retrait de chaque côté de sa boîte mortelle (unités : elle est plus étroite que la tuile) et portée maximale de la zone de chaque côté (colonnes). */
export const STALACTITE_TILES = 2;
export const STALACTITE_INSET = 1024;
export const STALACTITE_MAX_REACH = 8;
/** Lot 24 : le tremblement d'une stalactite déclenchée dure 60 pas (0,5 s) avant qu'elle ne tombe : le point de départ du lot, une constante de la simulation. */
export const STALACTITE_SHAKE_TICKS = 60;
/** Lot 24 : vitesse de chute maximale (unités/pas, un quart de tuile : le corps, haut de 2 tuiles, n'enjambe jamais un bloc ni le personnage entre deux pas). */
export const STALACTITE_MAX_STEP = 1024;
/** Lot 24 : accélération de la chute (unités/pas²). */
export const STALACTITE_ACCEL = 24;
/**
 * Lot 24 : la **table de chute** d'une stalactite (entiers) : `STALACTITE_DROP[k]` = de combien elle est descendue (unités) `k` pas après le début de la chute. La vitesse
 * du pas `i` est `min(i × STALACTITE_ACCEL, STALACTITE_MAX_STEP)` : elle part presque à l'arrêt et accélère jusqu'à 30 tuiles/s. Au-delà de la table, 1 024 par pas.
 * Calculée par des additions d'entiers : aucun flottant.
 */
export const STALACTITE_DROP: readonly number[] = Object.freeze(
  (() => {
    const out = [0];
    for (let i = 1; i * STALACTITE_ACCEL < STALACTITE_MAX_STEP + STALACTITE_ACCEL; i++) out.push(out[i - 1]! + Math.min(i * STALACTITE_ACCEL, STALACTITE_MAX_STEP));
    return out;
  })(),
);

/** Lot 24 : une stalactite (voir l'en-tête). `col`, `row` : la tuile de la pointe haute du corps (sous le plafond) ; zone de déclenchement : `col − before` à `col + after`. */
export interface Stalactite {
  id: string;
  col: number;
  row: number;
  before: number;
  after: number;
}

/**
 * Lot 24 : de combien une stalactite d'âge `age` est descendue (unités). `age` : pas écoulés depuis son déclenchement (1 au pas du déclenchement). Elle ne bouge pas
 * pendant les `STALACTITE_SHAKE_TICKS` premiers pas, puis tombe selon `STALACTITE_DROP`. Entière et pure.
 */
export function stalactiteOffset(age: number): number {
  const k = age - STALACTITE_SHAKE_TICKS;
  if (k <= 0) return 0;
  const last = STALACTITE_DROP.length - 1;
  return k <= last ? STALACTITE_DROP[k]! : STALACTITE_DROP[last]! + (k - last) * STALACTITE_MAX_STEP;
}

/** Lot 24 : la boîte mortelle d'une stalactite descendue de `offset` unités : le corps entier (2 tuiles de haut), retiré de `STALACTITE_INSET` de chaque côté. */
export function stalactiteBox(s: Pick<Stalactite, "col" | "row">, offset: number): { x: number; y: number; w: number; h: number } {
  return { x: s.col * UNITS_PER_TILE + STALACTITE_INSET, y: s.row * UNITS_PER_TILE + offset, w: UNITS_PER_TILE - 2 * STALACTITE_INSET, h: STALACTITE_TILES * UNITS_PER_TILE };
}

/**
 * Lot 25 : lasers. L'épaisseur de la bande mortelle d'un rayon (unités : un quart de tuile, centrée sur la rangée ou la colonne de ses tuiles), la longueur d'un laser fixe
 * (tuiles), ses durées minimales (pas : 0,75 s allumé, 1 s éteint) et son cycle maximal ; pour la barre coulissante : longueur, trajet (tuiles), cycle (pair) et déplacement
 * maximal par pas à la pointe de sa vitesse (160 unités = 4,7 tuiles/s, moins de la moitié de la course à 11 tuiles/s et sous le plafond des plateformes, 256 : un rayon qui tue
 * ne doit pas rattraper un joueur qui s'écarte).
 */
export const LASER_THICKNESS = 1024;
export const LASER_MIN_LENGTH = 1;
export const LASER_MAX_LENGTH = 12;
export const LASER_MIN_ON = 90;
export const LASER_MIN_OFF = 120;
export const LASER_MAX_CYCLE = 1200;
export const LASER_BAR_MIN_LENGTH = 2;
export const LASER_BAR_MAX_LENGTH = 8;
export const LASER_BAR_MAX_TRAVEL = 8;
export const LASER_BAR_MIN_CYCLE = 240;
export const LASER_BAR_MAX_CYCLE = 1200;
export const MAX_LASER_STEP = 160;

/** Lot 25 : un laser fixe (voir l'en-tête). `col`, `row` : la première tuile du rayon ; `on` : pas allumés par cycle ; `shift` : position dans le cycle à la phase 0. */
export interface Laser {
  id: string;
  axis: "h" | "v";
  col: number;
  row: number;
  length: number;
  cycle: number;
  on: number;
  shift: number;
  /** Section dont il suit l'horloge (indice dans `Level.sections`). */
  section: number;
}

/** Lot 25 : une barre laser coulissante (voir l'en-tête). `a` et `b` : les deux positions extrêmes (coin haut-gauche de la première tuile du rayon). */
export interface LaserBar {
  id: string;
  axis: "h" | "v";
  length: number;
  cycle: number;
  a: Cell;
  b: Cell;
  section: number;
}

/**
 * Lot JC1 : canons et boulets. Le boulet vole à `BALL_SPEED` unités par pas (128 : 3,75 tuiles/s, un tiers de la course : de quoi le voir venir et l'esquiver au saut), sa boîte
 * mortelle est un carré de `BALL_SIZE` (la moitié d'une tuile), le cycle d'un canon va de 1,25 s à 10 s ; le vol libre de la bouche au premier plein est de 3 à 24 tuiles. Annonce du tir :
 * `CANNON_WARN_TICKS` pas (0,4 s) avant que le boulet ne parte, le canon s'allume (affichage et son : la simulation ne s'en sert pas).
 */
export const BALL_SPEED = 128;
export const BALL_SIZE = 2048;
export const CANNON_MIN_CYCLE = 150;
export const CANNON_MAX_CYCLE = 1200;
export const CANNON_MIN_REACH = 3;
export const CANNON_MAX_REACH = 24;
export const CANNON_WARN_TICKS = 48;
/** Lot JC1 : les quatre sens de tir, `g` gauche, `d` droite, `h` haut, `b` bas. */
export const CANNON_DIRS = ["g", "d", "h", "b"] as const;
export type CannonDir = (typeof CANNON_DIRS)[number];

/** Lot JC1 : un canon (voir l'en-tête). `col`, `row` : sa tuile ; `reach` : tuiles libres de sa bouche au premier plein ; `flight` : pas de vol d'un boulet (de 0 à `flight − 1` il vole, au pas `flight` il s'écrase) ; `shift` : position dans le cycle à la phase 0. */
export interface Cannon {
  id: string;
  dir: CannonDir;
  col: number;
  row: number;
  cycle: number;
  shift: number;
  reach: number;
  flight: number;
  /** Section dont il suit l'horloge (indice dans `Level.sections`). */
  section: number;
}

/**
 * Lot JC1 : patrouilleurs. La boîte mortelle (et écrasable) est un carré de `ENEMY_SIZE` (0,625 tuile) posé sur le sol de sa tuile ; il avance de `ENEMY_SPEED` unités par pas (64 : 1,9 tuile/s,
 * moins du cinquième de la course). Une patrouille fait au moins `ENEMY_MIN_TILES` tuiles et au plus `ENEMY_MAX_TILES`. **On l'écrase** quand le personnage, qui descend (`vy ≥ 0`), le touche
 * en ayant les pieds à au plus `ENEMY_STOMP_REACH` sous sa tête au pas d'avant ; il rebondit alors de `ENEMY_BOUNCE_SPEED` (2,6 tuiles) ou de `ENEMY_BOUNCE_BOOST` (4,1 tuiles : un saut) si le
 * saut est **tenu** à ce pas. Tous restent sous `MAX_SPEED`.
 */
export const ENEMY_SPEED = 64;
export const ENEMY_SIZE = 2560;
export const ENEMY_MIN_TILES = 2;
export const ENEMY_MAX_TILES = 12;
export const ENEMY_STOMP_REACH = 1024;
export const ENEMY_BOUNCE_SPEED = 640;
export const ENEMY_BOUNCE_BOOST = 800;
/** Lot JC1 : état d'un patrouilleur dans `AttemptState.enemies` : vivant, ou écrasé (disparu jusqu'à la reprise). */
export const ENEMY_ALIVE = 0;
export const ENEMY_STOMPED = 1;

/**
 * Lot JC2 : **sables mouvants**. Posé sur du sable et presque immobile (`|vx|` sous `SINK_STILL_SPEED`, 2,8 tuiles/s), le personnage s'enfonce d'un cran par pas ; en courant il remonte de
 * `SINK_RECOVER` crans par pas ; dès qu'il quitte le sol (un saut), il est dégagé. Au bout de `SINK_TICKS` crans (1,25 s) il s'enlise et meurt.
 */
export const SINK_TICKS = 150;
export const SINK_STILL_SPEED = 96;
export const SINK_RECOVER = 2;

/**
 * Lot JC2 : **tourbillons de sable** : une colonne de vent large de `WHIRL_WIDTH` tuiles qui va et vient entre deux colonnes (triangle, à vitesse constante) et porte vers le haut celui dont le
 * centre est dedans (force `WHIRL_FORCE` du réglage `windRise`). Au plus `WHIRL_MAX_SPEED` unités par pas (≈ 4,2 tuiles/s : on peut le rattraper en courant), cycle pair de 1 à 10 s.
 */
export const WHIRL_WIDTH = 2;
export const WHIRL_FORCE = 100;
export const WHIRL_MAX_SPEED = 144;
export const WHIRL_MIN_CYCLE = 120;
export const WHIRL_MAX_CYCLE = 1200;

/** Lot JC2 : un tourbillon : il couvre les colonnes `c0` à `c1` (bornes comprises, sa course) et les rangées `r0` à `r1` ; il part du côté gauche à la phase `−shift`. */
export interface Whirl {
  id: string;
  c0: number;
  c1: number;
  r0: number;
  r1: number;
  cycle: number;
  shift: number;
  /** Section dont il suit l'horloge. */
  section: number;
}

/**
 * Lot JC2 : **statues à dards** : un bloc plein qui crache, à chaque cycle, une **salve** de `DART_COUNT` dards espacés de `DART_GAP` pas. Un dard **retombe en cloche** (il monte d'abord :
 * `DART_LIFT`, puis la gravité `DART_GRAVITY`), avance de `DART_SPEED` par pas et disparaît sur le premier bloc plein (ou au bord de la grille). Boîte mortelle : un carré de `DART_SIZE`.
 */
export const DART_COUNT = 3;
export const DART_GAP = 30;
export const DART_SPEED = 144;
export const DART_LIFT = 150;
export const DART_GRAVITY = 2;
export const DART_SIZE = 1536;
/** Le vol d'un dard, en pas : de `DART_MIN_FLIGHT` à `DART_MAX_FLIGHT`. */
export const DART_MIN_FLIGHT = 40;
export const DART_MAX_FLIGHT = 600;
export const STATUE_MIN_CYCLE = 240;

/** Lot JC2 : une statue à dards : sa tuile, son côté (`g` ou `d`), son cycle, son décalage ; `flight` : pas de vol de chaque dard ; `lane` : la boîte qui contient toute sa trajectoire. */
export interface Statue {
  id: string;
  dir: "g" | "d";
  col: number;
  row: number;
  cycle: number;
  shift: number;
  flight: number;
  lane: { x: number; y: number; w: number; h: number };
  section: number;
}

/**
 * Lot JC2 : **le scorpion** : un patrouilleur qui, à chaque bout de sa course, **s'arrête pour frapper** (`SCORPION_STOP` pas au moins : `scorpionCycle`) : les `SCORPION_WARN` premiers, il lève la queue (annonce, encore
 * écrasable) ; ensuite le dard est dressé : il monte de `SCORPION_STING` au-dessus de lui, tue au contact et **ne s'écrase pas**.
 */
export const SCORPION_STOP = 144;
export const SCORPION_ROUND = 240;
export const SCORPION_WARN = 48;
export const SCORPION_STING = 2048;

/** Lot JCG9 : une étoile de la campagne (voir l'en-tête) : son numéro (1 à `STARS_PER_LEVEL`) et sa tuile. */
export interface Star {
  id: number;
  col: number;
  row: number;
}

/** Lot JC1 : un patrouilleur (voir l'en-tête). `col`, `row` : sa tuile de départ ; `c0`, `c1` : les tuiles de sa patrouille (bornes comprises, même rangée) ; `cycle` : période de l'aller-retour. */
export interface Patroller {
  id: string;
  col: number;
  row: number;
  c0: number;
  c1: number;
  shift: number;
  cycle: number;
  /** Section dont il suit l'horloge (indice dans `Level.sections`). */
  section: number;
  /** Lot JC2 : présent (1) pour un scorpion ; son cycle compte alors les deux arrêts. */
  scorpion?: 1;
  /**
   * Lot JM3 : la sorte, absente pour un patrouilleur ou un scorpion. `volant` (vague d'un bord à l'autre) et `pique` (plonge puis remonte) volent ; `sauteur` bondit sur place ; `epineux` patrouille et ne s'écrase pas.
   * `row` est la tuile de repos (la ligne médiane d'un volant « vague », le perchoir d'un « pique »).
   */
  kind?: EnemyKind;
  /** Lot JM3 : en tuiles — l'amplitude d'un volant « vague », la profondeur d'un « pique », la hauteur d'un sauteur. */
  amp?: number;
  /** Lot JM3 : présent (1) pour un sauteur ou un épineux posé **au plafond** (un plein au-dessus ; il bondit vers le bas). */
  ceil?: 1;
}

export type EnemyKind = "volant" | "pique" | "sauteur" | "epineux";

/** Lot JM3 : un rocher : à chaque cycle il est lâché en `col,row` et suit `path` (une position par pas). */
export interface Boulder {
  id: string;
  dir: "g" | "d";
  col: number;
  row: number;
  cycle: number;
  shift: number;
  /** Pas de vol (`path` a `2 × flight` nombres). */
  flight: number;
  path: readonly number[];
  /** Le rectangle (unités) que balaie toute sa course. */
  lane: { x: number; y: number; w: number; h: number };
  section: number;
  ceil?: 1;
}

/** Lot JM3 : une chaîne : ses tuiles de gauche à droite. */
export interface Chain {
  tiles: readonly { col: number; row: number }[];
}

/**
 * Lot 26 : ponts à interrupteur. Délai minimal avant la première extinction (pas : 1 s), pas entre deux extinctions (pas par tuile : 16 pas = 7,5 tuiles/s, soit 68 % de la
 * vitesse de course de 11 tuiles/s — « environ 70 % », point de départ du lot, une constante de la simulation), longueur et délai maximaux.
 */
export const BRIDGE_MIN_DELAY = 120;
export const BRIDGE_MAX_DELAY = 1200;
export const BRIDGE_STEP = 16;
export const BRIDGE_MAX_TILES = 24;

/** Lot 26 : un pont à interrupteur (voir l'en-tête). `tiles` : dans l'ordre où le pont s'éteint, en partant de l'interrupteur ; `delay` : pas avant la première extinction. */
export interface Bridge {
  id: string;
  switchCol: number;
  switchRow: number;
  delay: number;
  tiles: readonly Cell[];
}

/**
 * Lot 26 : la tuile de rang `k` d'un pont allumé depuis `age` pas est-elle pleine ? `age` : 1 au pas où il s'allume, 0 : éteint (jamais allumé, ou tout éteint). Pleine pour
 * `age` de 1 à `délai + k × BRIDGE_STEP`. Pure, entière.
 */
export function bridgeTileLit(b: Pick<Bridge, "delay">, age: number, k: number): boolean {
  return age > 0 && age <= b.delay + k * BRIDGE_STEP;
}

/** Lot 26 : l'âge à partir duquel tout le pont est éteint (la dernière tuile s'éteint juste après) : `délai + (longueur − 1) × BRIDGE_STEP`. */
export function bridgeLastLit(b: Pick<Bridge, "delay" | "tiles">): number {
  return b.delay + (b.tiles.length - 1) * BRIDGE_STEP;
}

/**
 * Lot 22 : la **table de chute** d'une presse (entiers, 65 valeurs de 0 à 4 096) : `k²` pour `k` de 0 à 64, la chute libre — la presse part presque à
 * l'arrêt et frappe à pleine vitesse (127 sur 4 096 pour le dernier intervalle, soit 2 fois la moyenne). Écrite par `k * k` : aucun flottant,
 * `test/presses.test.ts` la compare à la formule. La remontée lit `PLATFORM_EASE` (démarrage doux, fin douce), à l'envers.
 */
export const PRESS_FALL: readonly number[] = Object.freeze(Array.from({ length: PLATFORM_EASE_STEPS + 1 }, (_, k) => k * k));

/** Lot 22 : une presse (voir l'en-tête). Colonnes et rangées en tuiles (coin haut-gauche de la position haute) ; durées en pas. */
export interface Press {
  id: string;
  /** Largeur en tuiles (2 ou 3). */
  width: number;
  col: number;
  row: number;
  /** Tuiles de descente. */
  travel: number;
  /** Attente en haut, chute, pause en bas, remontée (pas). */
  hold: number;
  fall: number;
  rest: number;
  rise: number;
  /** `hold + fall + rest + rise`. */
  cycle: number;
  /** Section dont elle suit l'horloge (indice dans `Level.sections`). */
  section: number;
}

export interface Level {
  /** Lot 15 : la version de la simulation du niveau (3 : une horloge par section ; 4 : une seule horloge de course). */
  simVersion: number;
  /**
   * Lot 32 : les alternés gardent leur parité en franchissant un point de passage (aucune remise à A). Absent : selon la version du niveau (vrai depuis la version 14). Posé par le générateur
   * sur le niveau assemblé (encore en version 3) pour que la chaîne des solutions joue la règle de la version 14.
   */
  altKeep?: boolean;
  /**
   * Lot 30 : le **maintien minimal du saut** du niveau (pas) : un saut relâché avant ce nombre de pas continue comme s'il était tenu jusque-là (`stepPlayerJump`).
   * 0 avant la version 13 ; `JUMP_MIN_HOLD` depuis, sauf déclaration `maintien <n>` du bloc annexe (les morceaux joués seuls, qui restent en version 3).
   */
  minHold: number;
  /** Lot 30 : le micro-saut du niveau (pas) : un appui de ce nombre de pas ou moins n'est pas prolongé par le maintien minimal. `JUMP_MICRO_MAX` avec un maintien, 0 sans. */
  microMax: number;
  width: number;
  height: number;
  /** Rangée par rangée, la rangée 0 en haut : `tiles[row * width + col]`, codes `TILE_*` (l'état initial des blocs friables). */
  tiles: readonly number[];
  start: Cell;
  finish: Cell;
  sections: readonly Section[];
  /** Scies fixes (dans l'ordre de lecture de la grille) puis mobiles (dans l'ordre du bloc annexe). */
  saws: readonly Saw[];
  /** Blocs friables, dans l'ordre de lecture ; `crumbleIndex[row * width + col]` = leur rang, −1 ailleurs. */
  crumbles: readonly Cell[];
  crumbleIndex: readonly number[];
  /** Points de passage `C` (lot 2b), de gauche à droite (ordre du parcours), un par colonne au plus (lot 4). */
  checkpoints: readonly Cell[];
  /** Lot 12 : blocs clignotants (ordre de lecture) et le cycle déclaré de chaque section (`null` : aucun) ; vides sans ces blocs. */
  blinks: readonly BlinkBlock[];
  blinkCycles: readonly (BlinkCycle | null)[];
  /** Lot 12 : blocs alternés (ordre de lecture). */
  alts: readonly AltBlock[];
  /** Lot 13 : zones de vent (ordre du bloc annexe) ; vide sans vent. */
  winds: readonly WindZone[];
  /** Lot 20 : plateformes mobiles (ordre du bloc annexe) ; vide sans plateforme. */
  platforms: readonly Platform[];
  /** Lot 22 : presses (ordre du bloc annexe) ; vide sans presse. */
  presses: readonly Press[];
  /** Lot 23 : champignons (ordre de lecture de la grille) ; vide sans champignon. Leur tuile est vide dans `tiles`. */
  mushrooms: readonly Mushroom[];
  /** Lot 24 : stalactites (ordre du bloc annexe) ; vide sans stalactite. */
  stalactites: readonly Stalactite[];
  /** Lot 25 : lasers fixes (ordre du bloc annexe) ; vide sans laser. Leurs tuiles sont vides dans `tiles` ; leurs émetteurs sont des blocs pleins. */
  lasers: readonly Laser[];
  /** Lot 25 : barres laser coulissantes (ordre du bloc annexe) ; vide sans barre. */
  laserBars: readonly LaserBar[];
  /** Lot 26 : ponts à interrupteur (ordre du bloc annexe) ; vide sans pont. Leurs tuiles sont vides dans `tiles` ; leur interrupteur est un bloc plein. */
  bridges: readonly Bridge[];
  /** Lot JC1 : canons (ordre du bloc annexe) ; vide sans canon. Leur tuile est un bloc plein dans `tiles`. */
  cannons: readonly Cannon[];
  /** Lot JC1 : patrouilleurs (ordre du bloc annexe) ; vide sans patrouilleur. Ils ne sont pas dans la grille. */
  patrollers: readonly Patroller[];
  /** Lot JC2 : tourbillons de sable (ordre du bloc annexe) ; vide sans tourbillon. */
  whirls: readonly Whirl[];
  /** Lot JC2 : statues à dards (ordre du bloc annexe) ; vide sans statue. Leur tuile est un bloc plein dans `tiles`. */
  statues: readonly Statue[];
  /** Lot JCG9 : les étoiles du niveau (v17, campagne) rangées par numéro ; vide sans étoile. Elles ne sont pas dans la grille. */
  stars: readonly Star[];
  /** Lot JC2 : vrai si la grille a des sables mouvants (l'état de l'essai porte alors `sink`). */
  sand: boolean;
  /** Lot JM3 : rochers (ordre du bloc annexe) ; vide sans rocher. */
  boulders: readonly Boulder[];
  /** Lot JM3 : les sols qui s'effondrent ; vide sans chaîne. */
  chains: readonly Chain[];
  /** Lot JM2 : les portiques de gravité (ordre de lecture) ; vide sans portique (l'état de l'essai porte alors `gravity`). Leur tuile est vide dans `tiles`. */
  gates: readonly Gate[];
  /** Lot JM2 : `gateIndex[row * width + col]` = 0 sans portique, 1 pour un `U` (inverse), 2 pour un `D` (rétablit) ; tableau vide sans portique. */
  gateIndex: readonly number[];
}

export class LevelError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "LevelError";
  }
}

const GRID_CODES: Record<string, number> = {
  "#": TILE_SOLID,
  ".": TILE_EMPTY,
  "%": TILE_QUICKSAND,
  W: TILE_GRIP,
  U: TILE_EMPTY,
  "=": TILE_CHAIN,
  D: TILE_EMPTY,
  S: TILE_EMPTY,
  F: TILE_EMPTY,
  C: TILE_EMPTY,
  m: TILE_EMPTY,
  w: TILE_EMPTY,
  ")": TILE_EMPTY,
  "(": TILE_EMPTY,
  o: TILE_EMPTY,
  O: TILE_EMPTY,
  x: TILE_CRUMBLE,
  "*": TILE_SPRING,
  "[": TILE_BELT_LEFT,
  "]": TILE_BELT_RIGHT,
  "~": TILE_ICE,
  b: TILE_BLINK_ON,
  d: TILE_BLINK_ON,
  A: TILE_ALT_ON,
  B: TILE_ALT_OFF,
  "^": TILE_SPIKE_UP,
  v: TILE_SPIKE_DOWN,
  "<": TILE_SPIKE_LEFT,
  ">": TILE_SPIKE_RIGHT,
};

const half = idiv(UNITS_PER_TILE, 2);
const centerOf = (col: number, row: number): Point => ({ x: col * UNITS_PER_TILE + half, y: row * UNITS_PER_TILE + half });

/** Nombre de tuiles écrit en décimal (`1.5`, `0.4375`) → unités, arrondi au plus proche, sans flottant. */
function tilesToUnits(text: string, where: string): number {
  const m = /^(\d+)(?:\.(\d{1,6}))?$/.exec(text);
  if (!m) throw new LevelError(`${where} : « ${text} » n'est pas un nombre de tuiles`);
  const frac = m[2] ?? "";
  let den = 1;
  for (let i = 0; i < frac.length; i++) den *= 10;
  const num = Number(m[1]) * den + (frac ? Number(frac) : 0);
  return idiv(num * UNITS_PER_TILE * 2 + den, den * 2);
}

/** Trajet fermé d'une scie mobile et pas de passage à chaque nœud (temps proportionnels aux longueurs, en distance de Manhattan). */
function sawPath(points: readonly Point[], mode: SawMode, cycle: number): { nodes: Point[]; times: number[] } {
  const nodes = mode === "aller-retour" ? [...points, ...points.slice(1, -1).reverse()] : [...points];
  const lengths: number[] = [];
  let total = 0;
  for (let k = 0; k < nodes.length; k++) {
    const a = nodes[k]!;
    const b = nodes[(k + 1) % nodes.length]!;
    const len = (a.x > b.x ? a.x - b.x : b.x - a.x) + (a.y > b.y ? a.y - b.y : b.y - a.y);
    lengths.push(len);
    total += len;
  }
  const times = [0];
  let cum = 0;
  for (let k = 0; k < nodes.length; k++) {
    cum += lengths[k]!;
    times.push(total === 0 ? cycle : idiv(cycle * cum, total));
  }
  return { nodes, times };
}

/**
 * Lit un niveau : la grille, puis le bloc annexe. Refuse tout ce qui est mal formé (lignes de longueurs différentes, caractère inconnu,
 * pas exactement un `S` et un `F`, niveau trop grand, déclaration inconnue, section qui chevauche, scie hors section…).
 */
export function parseLevel(text: string): Level {
  const all = text.replace(/\r/g, "").split("\n");
  while (all.length > 0 && all[0]!.trim() === "") all.shift();
  while (all.length > 0 && all[all.length - 1]!.trim() === "") all.pop();
  if (all.length === 0) throw new LevelError("Niveau vide");
  let end = all.findIndex((l) => l.trim() === "");
  if (end < 0) end = all.length;
  const lines = all.slice(0, end);
  const annex = all.slice(end);

  const width = lines[0]!.length;
  const height = lines.length;
  if (width > MAX_LEVEL_WIDTH || height > MAX_LEVEL_HEIGHT) throw new LevelError(`Niveau trop grand (${width} × ${height}, au plus ${MAX_LEVEL_WIDTH} × ${MAX_LEVEL_HEIGHT})`);
  const tiles: number[] = [];
  const starts: Cell[] = [];
  const finishes: Cell[] = [];
  const saws: Saw[] = [];
  const crumbles: Cell[] = [];
  const crumbleIndex: number[] = [];
  const checkpoints: Cell[] = [];
  const blinkCells: { col: number; row: number; group: number }[] = [];
  const alts: AltBlock[] = [];
  const mushrooms: Mushroom[] = [];
  const gates: Gate[] = [];
  let hasGrip = false;
  for (let row = 0; row < height; row++) {
    const line = lines[row]!;
    if (line.length !== width) throw new LevelError(`Ligne ${row + 1} : ${line.length} colonnes au lieu de ${width}`);
    for (let col = 0; col < width; col++) {
      const c = line[col]!;
      const code = GRID_CODES[c];
      if (code === undefined) throw new LevelError(`Ligne ${row + 1}, colonne ${col + 1} : caractère « ${c} » inconnu`);
      tiles.push(code);
      crumbleIndex.push(code === TILE_CRUMBLE ? crumbles.length : -1);
      if (code === TILE_CRUMBLE) crumbles.push({ col, row });
      if (c === "W") hasGrip = true;
      if (c === "U" || c === "D") gates.push({ col, row, inverted: c === "U" });
      if (c === "S") starts.push({ col, row });
      if (c === "F") finishes.push({ col, row });
      if (c === "C") checkpoints.push({ col, row });
      if (c === "b" || c === "d") blinkCells.push({ col, row, group: c === "b" ? 0 : 1 });
      if (c === "A" || c === "B") alts.push({ col, row, set: c === "A" ? 0 : 1 });
      if (c === "m" || c === "w" || c === ")" || c === "(") mushrooms.push({ col, row, dir: MUSHROOM_CHARS.indexOf(c) });
      if (c === "o" || c === "O") {
        const p = centerOf(col, row);
        saws.push({ id: `${c}${saws.length}`, radius: c === "o" ? SAW_SMALL_RADIUS : SAW_BIG_RADIUS, mode: "fixe", points: [p], cycle: 0, section: -1, nodes: [p], times: [0, 0] });
      }
    }
  }
  checkpoints.sort((a, b) => a.col - b.col || a.row - b.row);
  // Un point se prend en franchissant sa colonne (lot 4) : deux points dans la même colonne seraient pris ensemble.
  for (let i = 1; i < checkpoints.length; i++) {
    if (checkpoints[i]!.col === checkpoints[i - 1]!.col) throw new LevelError(`Deux points de passage « C » dans la colonne ${checkpoints[i]!.col + 1} (un seul par colonne)`);
  }
  if (starts.length !== 1) throw new LevelError(`Il faut exactement un départ « S » (${starts.length} trouvés)`);
  if (finishes.length !== 1) throw new LevelError(`Il faut exactement une arrivée « F » (${finishes.length} trouvées)`);

  // ——— Bloc annexe ———
  const sections: Section[] = [];
  let simVersion = SECTION_CLOCK_VERSION;
  let versionLine = 0;
  let holdDeclared = -1;
  const pending: { line: number; words: string[] }[] = [];
  const blinkLines: { line: number; words: string[] }[] = [];
  const windLines: { line: number; words: string[] }[] = [];
  const platformLines: { line: number; words: string[] }[] = [];
  const pressLines: { line: number; words: string[] }[] = [];
  const stalactiteLines: { line: number; words: string[] }[] = [];
  const laserLines: { line: number; words: string[] }[] = [];
  const barLines: { line: number; words: string[] }[] = [];
  const bridgeLines: { line: number; words: string[] }[] = [];
  const cannonLines: { line: number; words: string[] }[] = [];
  const patrolLines: { line: number; words: string[] }[] = [];
  const beastLines: { line: number; words: string[] }[] = [];
  const boulderLines: { line: number; words: string[] }[] = [];
  const whirlLines: { line: number; words: string[] }[] = [];
  const statueLines: { line: number; words: string[] }[] = [];
  const starLines: { line: number; words: string[] }[] = [];
  for (let i = 0; i < annex.length; i++) {
    const raw = annex[i]!.trim();
    if (raw === "" || raw.startsWith("//")) continue;
    const words = raw.split(/\s+/);
    const where = `Annexe, ligne ${end + i + 1}`;
    if (words[0] === "version") {
      const v = words.length === 2 && /^\d+$/.test(words[1]!) ? Number(words[1]) : -1;
      if (v < SECTION_CLOCK_VERSION || v > JUMP_SIM_VERSION_MAX) throw new LevelError(`${where} : « version ${SECTION_CLOCK_VERSION} » à « version ${JUMP_SIM_VERSION_MAX} » attendu`);
      if (versionLine) throw new LevelError(`${where} : version déjà déclarée`);
      versionLine = end + i + 1;
      simVersion = v;
    } else if (words[0] === "maintien") {
      const h = words.length === 2 && /^\d+$/.test(words[1]!) ? Number(words[1]) : -1;
      if (h < 0 || h > MAX_MIN_HOLD) throw new LevelError(`${where} : « maintien <0 à ${MAX_MIN_HOLD}> » attendu`);
      if (holdDeclared >= 0) throw new LevelError(`${where} : maintien déjà déclaré`);
      holdDeclared = h;
    } else if (words[0] === "section") {
      const m = (words.length === 3 || (words.length === 5 && words[3] === "phase" && /^\d+$/.test(words[4]!))) ? /^(\d+)-(\d+)$/.exec(words[2]!) : null;
      if (!m) throw new LevelError(`${where} : « section <nom> <col0>-<col1> [phase <p>] » attendu`);
      const phase = words.length === 5 ? Number(words[4]) : 0;
      if (phase > MAX_PHASE) throw new LevelError(`${where} : phase au plus ${MAX_PHASE}`);
      const c0 = Number(m[1]);
      const c1 = Number(m[2]);
      if (c0 > c1 || c1 >= width) throw new LevelError(`${where} : colonnes ${c0}-${c1} hors de la grille (0-${width - 1})`);
      if (sections.some((s) => s.name === words[1])) throw new LevelError(`${where} : section « ${words[1]} » déjà déclarée`);
      const clash = sections.find((s) => c0 <= s.c1 && s.c0 <= c1);
      if (clash) throw new LevelError(`${where} : chevauche la section « ${clash.name} »`);
      sections.push({ name: words[1]!, c0, c1, phase });
    } else if (words[0] === "scie") pending.push({ line: end + i + 1, words });
    else if (words[0] === "clignote") blinkLines.push({ line: end + i + 1, words });
    else if (words[0] === "vent") windLines.push({ line: end + i + 1, words });
    else if (words[0] === "plateforme") platformLines.push({ line: end + i + 1, words });
    else if (words[0] === "presse") pressLines.push({ line: end + i + 1, words });
    else if (words[0] === "stalactite") stalactiteLines.push({ line: end + i + 1, words });
    else if (words[0] === "laser") laserLines.push({ line: end + i + 1, words });
    else if (words[0] === "barre") barLines.push({ line: end + i + 1, words });
    else if (words[0] === "pont") bridgeLines.push({ line: end + i + 1, words });
    else if (words[0] === "canon") cannonLines.push({ line: end + i + 1, words });
    else if (words[0] === "patrouilleur" || words[0] === "scorpion") patrolLines.push({ line: end + i + 1, words });
    else if (words[0] === "volant" || words[0] === "sauteur" || words[0] === "epineux") beastLines.push({ line: end + i + 1, words });
    else if (words[0] === "rocher") boulderLines.push({ line: end + i + 1, words });
    else if (words[0] === "tourbillon") whirlLines.push({ line: end + i + 1, words });
    else if (words[0] === "statue") statueLines.push({ line: end + i + 1, words });
    else if (words[0] === "etoile") starLines.push({ line: end + i + 1, words });
    else throw new LevelError(`${where} : déclaration « ${words[0]} » inconnue (version, maintien, section, scie, clignote, vent, plateforme, presse, stalactite, laser, barre, pont, canon, patrouilleur, scorpion, tourbillon, statue, etoile, volant, sauteur, epineux, rocher)`);
  }
  if (simVersion < SINGLE_CLOCK_VERSION && sections.some((s) => s.phase !== 0)) throw new LevelError("Une phase de section n'existe qu'en version 4 (une seule horloge)");
  // ——— Lot 12 : les cycles des blocs clignotants, par section ———
  const blinkCycles: (BlinkCycle | null)[] = sections.map(() => null);
  for (const { line, words } of blinkLines) {
    const where = `Annexe, ligne ${line}`;
    const section = words.length === 5 ? sections.findIndex((s) => s.name === words[1]) : -1;
    if (words.length !== 5) throw new LevelError(`${where} : « clignote <section> <cycle> <solide> <décalage> » attendu`);
    if (section < 0) throw new LevelError(`${where} : section « ${words[1]} » inconnue`);
    if (blinkCycles[section] !== null) throw new LevelError(`${where} : cycle de la section « ${words[1]} » déjà déclaré`);
    if (!words.slice(2).every((w) => /^\d+$/.test(w))) throw new LevelError(`${where} : cycle, solide et décalage sont des nombres de pas`);
    const [cycle, solid, shift] = words.slice(2).map(Number) as [number, number, number];
    if (cycle < MIN_BLINK_CYCLE || cycle > MAX_BLINK_CYCLE) throw new LevelError(`${where} : cycle de ${cycle} pas hors de ${MIN_BLINK_CYCLE}–${MAX_BLINK_CYCLE}`);
    if (solid < 1 || solid >= cycle) throw new LevelError(`${where} : « solide » vaut de 1 à cycle − 1 (${cycle - 1})`);
    if (shift >= cycle) throw new LevelError(`${where} : « décalage » vaut de 0 à cycle − 1 (${cycle - 1})`);
    blinkCycles[section] = { cycle, solid, shift };
  }
  const blinks: BlinkBlock[] = blinkCells.map((b) => {
    const section = sections.findIndex((s) => b.col >= s.c0 && b.col <= s.c1);
    if (section < 0) throw new LevelError(`Bloc clignotant (colonne ${b.col}, rangée ${b.row}) dans aucune section`);
    const cycle = blinkCycles[section];
    if (!cycle) throw new LevelError(`Bloc clignotant (colonne ${b.col}, rangée ${b.row}) : la section « ${sections[section]!.name} » ne déclare pas de « clignote »`);
    // L'état initial : celui du pas de phase 0 (v3) ; v4 (lot 15) : celui du chrono 0, donc de la phase de la section.
    tiles[b.row * width + b.col] = blinkIsSolid(cycle, b.group, sections[section]!.phase) ? TILE_BLINK_ON : TILE_BLINK_OFF;
    return { ...b, section };
  });
  for (const { line, words } of pending) {
    const where = `Annexe, ligne ${line}`;
    if (words.length < 7) throw new LevelError(`${where} : « scie <id> <rayon> <cycle> <aller-retour|boucle> <col,rangée> <col,rangée>… » attendu`);
    const [, id, r, cycleText, mode] = words as [string, string, string, string, string];
    if (saws.some((s) => s.id === id)) throw new LevelError(`${where} : scie « ${id} » déjà déclarée`);
    const radius = r === "o" ? SAW_SMALL_RADIUS : r === "O" ? SAW_BIG_RADIUS : tilesToUnits(r, where);
    if (radius <= 0 || radius > MAX_SAW_RADIUS) throw new LevelError(`${where} : rayon hors bornes (au plus 4 tuiles)`);
    if (!/^\d+$/.test(cycleText) || Number(cycleText) < 1 || Number(cycleText) > MAX_SAW_CYCLE) throw new LevelError(`${where} : cycle en pas attendu (1 à ${MAX_SAW_CYCLE})`);
    if (mode !== "aller-retour" && mode !== "boucle") throw new LevelError(`${where} : mode « ${mode} » inconnu (aller-retour, boucle)`);
    const cells: Cell[] = words.slice(5).map((w) => {
      const m = /^(\d+),(\d+)$/.exec(w);
      if (!m) throw new LevelError(`${where} : point « ${w} » (col,rangée) attendu`);
      const cell = { col: Number(m[1]), row: Number(m[2]) };
      if (cell.col >= width || cell.row >= height) throw new LevelError(`${where} : point ${w} hors de la grille`);
      return cell;
    });
    if (cells.length > MAX_SAW_POINTS) throw new LevelError(`${where} : au plus ${MAX_SAW_POINTS} points`);
    const section = sections.findIndex((s) => cells[0]!.col >= s.c0 && cells[0]!.col <= s.c1);
    if (section < 0) throw new LevelError(`${where} : le premier point (colonne ${cells[0]!.col}) n'est dans aucune section`);
    const points = cells.map((c) => centerOf(c.col, c.row));
    const cycle = Number(cycleText);
    saws.push({ id, radius, mode, points, cycle, section, ...sawPath(points, mode, cycle) });
  }
  // ——— Lot 13 : les zones de vent ———
  const winds: WindZone[] = [];
  for (const { line, words } of windLines) {
    const where = `Annexe, ligne ${line}`;
    const usage = "« vent <col0>-<col1> <rang0>-<rang1> <haut|gauche|droite> <force> [rafale <cycle> <actif> <décalage>] » attendu";
    if (words.length !== 5 && words.length !== 9) throw new LevelError(`${where} : ${usage}`);
    const cm = /^(\d+)-(\d+)$/.exec(words[1]!);
    const rm = /^(\d+)-(\d+)$/.exec(words[2]!);
    if (!cm || !rm) throw new LevelError(`${where} : ${usage}`);
    const [c0, c1, r0, r1] = [cm[1], cm[2], rm[1], rm[2]].map(Number) as [number, number, number, number];
    if (c0 > c1 || c1 >= width || r0 > r1 || r1 >= height) throw new LevelError(`${where} : zone ${c0}-${c1} × ${r0}-${r1} hors de la grille`);
    const dir = WIND_DIR_NAMES.indexOf(words[3] as (typeof WIND_DIR_NAMES)[number]);
    if (dir < 1) throw new LevelError(`${where} : sens « ${words[3]} » inconnu (haut, gauche, droite)`);
    if (!/^\d+$/.test(words[4]!) || Number(words[4]) < WIND_MIN_FORCE || Number(words[4]) > WIND_MAX_FORCE) throw new LevelError(`${where} : force en % de ${WIND_MIN_FORCE} à ${WIND_MAX_FORCE}`);
    const section = sections.findIndex((s) => c0 >= s.c0 && c0 <= s.c1);
    let gust: Gust | null = null;
    if (words.length === 9) {
      if (words[5] !== "rafale" || !words.slice(6).every((w) => /^\d+$/.test(w))) throw new LevelError(`${where} : ${usage}`);
      const [cycle, active, shift] = words.slice(6).map(Number) as [number, number, number];
      if (cycle < MIN_GUST_CYCLE || cycle > MAX_GUST_CYCLE) throw new LevelError(`${where} : rafale de ${cycle} pas hors de ${MIN_GUST_CYCLE}–${MAX_GUST_CYCLE}`);
      if (active < 1 || active >= cycle) throw new LevelError(`${where} : « actif » vaut de 1 à cycle − 1 (${cycle - 1})`);
      if (shift >= cycle) throw new LevelError(`${where} : « décalage » vaut de 0 à cycle − 1 (${cycle - 1})`);
      if (section < 0) throw new LevelError(`${where} : une zone en rafale doit être dans une section (colonne ${c0})`);
      gust = { cycle, active, shift };
    }
    const clash = winds.find((w) => c0 <= w.c1 && w.c0 <= c1 && r0 <= w.r1 && w.r0 <= r1);
    if (clash) throw new LevelError(`${where} : chevauche la zone de vent ${clash.c0}-${clash.c1} × ${clash.r0}-${clash.r1}`);
    winds.push({ c0, c1, r0, r1, dir, force: Number(words[4]), gust, section });
  }
  // ——— Lot 20 : les plateformes mobiles ———
  const platforms: Platform[] = [];
  for (const { line, words } of platformLines) {
    const where = `Annexe, ligne ${line}`;
    // ——— Lot JM1 (version 18) : une plateforme en cercle, qui tombe, ou un ascenseur ———
    if (words[3] === "cercle" || words[3] === "chute" || words[3] === "ascenseur") {
      const kind = words[3];
      // Un niveau **qui déclare** une version d'avant la 18 les refuse ; le texte sans ligne `version` (un morceau seul, ou un assemblage avant que `withSingleClock` ne lui donne sa version) les admet.
      if (simVersion < MOBILE_VERSION && versionLine !== 0) throw new LevelError(`${where} : une plateforme « ${kind} » n'existe qu'en version ${MOBILE_VERSION}`);
      const usageNew =
        kind === "cercle" ? "« plateforme <id> <largeur> cercle <cycle> <col,rangée> <rayon> [anti] » attendu"
        : kind === "chute" ? "« plateforme <id> <largeur> chute <délai> <col,rangée> » attendu"
        : "« plateforme <id> <largeur> ascenseur <aller> <attente> <col,rangée> <col,rangée> » attendu";
      const expected = kind === "cercle" ? [7, 8] : kind === "chute" ? [6] : [8];
      if (!expected.includes(words.length) || (kind === "cercle" && words.length === 8 && words[7] !== "anti")) throw new LevelError(`${where} : ${usageNew}`);
      const id = words[1]!;
      if (platforms.some((q) => q.id === id)) throw new LevelError(`${where} : plateforme « ${id} » déjà déclarée`);
      const wText = words[2]!;
      if (!/^\d+$/.test(wText) || Number(wText) < PLATFORM_MIN_WIDTH || Number(wText) > PLATFORM_MAX_WIDTH) throw new LevelError(`${where} : largeur de ${PLATFORM_MIN_WIDTH} à ${PLATFORM_MAX_WIDTH} tuiles`);
      const pw = Number(wText);
      const num = (text: string | undefined, lo: number, hi: number, what: string): number => {
        const v = text !== undefined && /^\d+$/.test(text) ? Number(text) : -1;
        if (v < lo || v > hi) throw new LevelError(`${where} : ${what} de ${lo} à ${hi}`);
        return v;
      };
      const cell = (word: string): Cell => {
        const m = /^(\d+),(\d+)$/.exec(word);
        if (!m) throw new LevelError(`${where} : point « ${word} » (col,rangée) attendu`);
        return { col: Number(m[1]), row: Number(m[2]) };
      };
      let plat: Platform;
      if (kind === "cercle") {
        const cycle = num(words[4], MIN_CIRCLE_CYCLE, MAX_PLATFORM_CYCLE, "cycle pair");
        if (cycle % 2 !== 0) throw new LevelError(`${where} : cycle pair de ${MIN_CIRCLE_CYCLE} à ${MAX_PLATFORM_CYCLE} pas`);
        const centre = cell(words[5]!);
        const radius = num(words[6], MIN_CIRCLE_RADIUS, MAX_CIRCLE_RADIUS, "rayon (tuiles)");
        // La vitesse (un tour de 2π·rayon tuiles en `cycle` pas : 2π < 7) reste sous un pas de `MAX_PLATFORM_STEP`.
        if (idiv(radius * UNITS_PER_TILE * 7, cycle) + 1 > MAX_PLATFORM_STEP) throw new LevelError(`${where} : trop rapide (rayon ${radius} en ${cycle} pas)`);
        plat = { id, width: pw, axis: "h", cycle, a: { col: centre.col + radius, row: centre.row }, b: { col: centre.col - radius, row: centre.row }, section: 0, kind: "cercle", radius, sens: words[7] === "anti" ? -1 : 1 };
      } else if (kind === "chute") {
        const delay = num(words[4], FALL_MIN_DELAY, FALL_MAX_DELAY, "délai (pas)");
        const at = cell(words[5]!);
        plat = { id, width: pw, axis: "v", cycle: 1, a: at, b: at, section: 0, kind: "chute", delay };
      } else {
        const go = num(words[4], LIFT_MIN_GO, LIFT_MAX_GO, "trajet (pas)");
        const wait = num(words[5], LIFT_MIN_WAIT, LIFT_MAX_WAIT, "attente (pas)");
        const a = cell(words[6]!);
        const b = cell(words[7]!);
        const horizontal = a.row === b.row && a.col !== b.col;
        if (!horizontal && !(a.col === b.col && a.row !== b.row)) throw new LevelError(`${where} : deux points distincts sur la même rangée ou la même colonne attendus`);
        const travel = horizontal ? Math.abs(b.col - a.col) : Math.abs(b.row - a.row);
        if (travel > MAX_PLATFORM_TRAVEL) throw new LevelError(`${where} : trajet de ${travel} tuiles (au plus ${MAX_PLATFORM_TRAVEL})`);
        if (idiv(travel * UNITS_PER_TILE * 3, 2 * go) + 1 > MAX_PLATFORM_STEP) throw new LevelError(`${where} : trop rapide (${travel} tuiles en ${go} pas)`);
        plat = { id, width: pw, axis: horizontal ? "h" : "v", cycle: 2 * go + wait + 2, a, b, section: 0, kind: "ascenseur", go, wait };
      }
      // Tout ce que la plateforme occupe, pas après pas, est dans la grille et vide ; tout est dans une seule section.
      let c0 = width;
      let c1 = -1;
      for (let t = 0; t < plat.cycle; t++) {
        const at = platformPos(plat, t);
        const col0 = idiv(at.x, UNITS_PER_TILE);
        const col1 = idiv(at.x + pw * UNITS_PER_TILE - 1, UNITS_PER_TILE);
        const row = idiv(at.y, UNITS_PER_TILE);
        if (at.x < 0 || at.y < 0 || col1 >= width || row >= height) throw new LevelError(`${where} : trajet hors de la grille`);
        for (let c = col0; c <= col1; c++) if (tiles[row * width + c] !== TILE_EMPTY) throw new LevelError(`${where} : la tuile (${c}, ${row}) de son trajet n'est pas vide`);
        if (col0 < c0) c0 = col0;
        if (col1 > c1) c1 = col1;
      }
      const section = sections.findIndex((q) => c0 >= q.c0 && c1 <= q.c1);
      if (section < 0) throw new LevelError(`${where} : le trajet (colonnes ${c0}-${c1}) n'est pas dans une seule section`);
      plat.section = section;
      platforms.push(plat);
      continue;
    }
    const usage = "« plateforme <id> <largeur> <h|v> <cycle> <col,rangée> <col,rangée> » attendu";
    if (words.length !== 7) throw new LevelError(`${where} : ${usage}`);
    const [, id, w, axis, cycleText] = words as [string, string, string, string, string];
    if (platforms.some((q) => q.id === id)) throw new LevelError(`${where} : plateforme « ${id} » déjà déclarée`);
    if (!/^\d+$/.test(w) || Number(w) < PLATFORM_MIN_WIDTH || Number(w) > PLATFORM_MAX_WIDTH) throw new LevelError(`${where} : largeur de ${PLATFORM_MIN_WIDTH} à ${PLATFORM_MAX_WIDTH} tuiles`);
    if (axis !== "h" && axis !== "v") throw new LevelError(`${where} : axe « ${axis} » inconnu (h, v)`);
    const cycle = /^\d+$/.test(cycleText) ? Number(cycleText) : -1;
    if (cycle < MIN_PLATFORM_CYCLE || cycle > MAX_PLATFORM_CYCLE || cycle % 2 !== 0) throw new LevelError(`${where} : cycle pair de ${MIN_PLATFORM_CYCLE} à ${MAX_PLATFORM_CYCLE} pas`);
    const cells: Cell[] = words.slice(5).map((word) => {
      const m = /^(\d+),(\d+)$/.exec(word);
      if (!m) throw new LevelError(`${where} : point « ${word} » (col,rangée) attendu`);
      return { col: Number(m[1]), row: Number(m[2]) };
    });
    const [a, b] = cells as [Cell, Cell];
    const pw = Number(w);
    if (axis === "h" ? a.row !== b.row || a.col === b.col : a.col !== b.col || a.row === b.row) throw new LevelError(`${where} : deux points distincts sur ${axis === "h" ? "la même rangée" : "la même colonne"} attendus`);
    const travel = axis === "h" ? Math.abs(b.col - a.col) : Math.abs(b.row - a.row);
    if (travel > MAX_PLATFORM_TRAVEL) throw new LevelError(`${where} : trajet de ${travel} tuiles (au plus ${MAX_PLATFORM_TRAVEL})`);
    const c0 = Math.min(a.col, b.col);
    const c1 = Math.max(a.col, b.col) + pw - 1;
    const r0 = Math.min(a.row, b.row);
    const r1 = Math.max(a.row, b.row);
    if (c1 >= width || r1 >= height) throw new LevelError(`${where} : trajet hors de la grille`);
    const section = sections.findIndex((q) => c0 >= q.c0 && c1 <= q.c1);
    if (section < 0) throw new LevelError(`${where} : le trajet (colonnes ${c0}-${c1}) n'est pas dans une seule section`);
    // La vitesse de pointe (table de ralenti : 96 / 4 096 de trajet par intervalle de `cycle / 128` pas) reste sous un pas de `MAX_PLATFORM_STEP`.
    if (idiv(travel * UNITS_PER_TILE * 3, cycle) + 1 > MAX_PLATFORM_STEP) throw new LevelError(`${where} : trop rapide (${travel} tuiles en ${cycle} pas)`);
    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) if (tiles[r * width + c] !== TILE_EMPTY) throw new LevelError(`${where} : la tuile (${c}, ${r}) de son trajet n'est pas vide`);
    }
    platforms.push({ id, width: pw, axis, cycle, a, b, section });
  }
  // ——— Lot 22 : les presses ———
  const presses: Press[] = [];
  for (const { line, words } of pressLines) {
    const where = `Annexe, ligne ${line}`;
    const usage = "« presse <id> <largeur> <col,rangée> <course> <attente> <chute> <pause> <remontée> » attendu";
    if (words.length !== 9) throw new LevelError(`${where} : ${usage}`);
    const [, id, w, at] = words as [string, string, string, string];
    if (presses.some((q) => q.id === id)) throw new LevelError(`${where} : presse « ${id} » déjà déclarée`);
    if (!/^\d+$/.test(w) || Number(w) < PRESS_MIN_WIDTH || Number(w) > PRESS_MAX_WIDTH) throw new LevelError(`${where} : largeur de ${PRESS_MIN_WIDTH} à ${PRESS_MAX_WIDTH} tuiles`);
    const cm = /^(\d+),(\d+)$/.exec(at);
    if (!cm) throw new LevelError(`${where} : point « ${at} » (col,rangée) attendu`);
    if (!words.slice(4).every((n) => /^\d+$/.test(n))) throw new LevelError(`${where} : ${usage}`);
    const [travel, hold, fall, rest, rise] = words.slice(4).map(Number) as [number, number, number, number, number];
    if (travel < PRESS_MIN_TRAVEL || travel > PRESS_MAX_TRAVEL) throw new LevelError(`${where} : course de ${PRESS_MIN_TRAVEL} à ${PRESS_MAX_TRAVEL} tuiles`);
    if (hold < PRESS_MIN_HOLD || hold > PRESS_MAX_HOLD) throw new LevelError(`${where} : attente en haut de ${PRESS_MIN_HOLD} à ${PRESS_MAX_HOLD} pas (au moins 1 s)`);
    if (fall < PRESS_MIN_FALL || fall > PRESS_MAX_FALL) throw new LevelError(`${where} : chute de ${PRESS_MIN_FALL} à ${PRESS_MAX_FALL} pas`);
    if (rest < PRESS_MIN_REST || rest > PRESS_MAX_REST) throw new LevelError(`${where} : pause en bas de ${PRESS_MIN_REST} à ${PRESS_MAX_REST} pas`);
    if (rise < PRESS_RISE_FACTOR * fall || rise > PRESS_MAX_RISE) throw new LevelError(`${where} : remontée de ${PRESS_RISE_FACTOR} fois la chute (${PRESS_RISE_FACTOR * fall}) à ${PRESS_MAX_RISE} pas`);
    const cycle = hold + fall + rest + rise;
    if (cycle > PRESS_MAX_CYCLE) throw new LevelError(`${where} : cycle de ${cycle} pas (au plus ${PRESS_MAX_CYCLE})`);
    // La vitesse à la fin de la chute (dernier intervalle de `PRESS_FALL` : 127 / 4 096 de la course en `fall / 64` pas) reste sous `MAX_PRESS_STEP`.
    if (idiv(travel * UNITS_PER_TILE * (PRESS_FALL[PLATFORM_EASE_STEPS]! - PRESS_FALL[PLATFORM_EASE_STEPS - 1]!) * PLATFORM_EASE_STEPS, PLATFORM_EASE_ONE * fall) + 1 > MAX_PRESS_STEP) {
      throw new LevelError(`${where} : trop rapide (${travel} tuiles en ${fall} pas)`);
    }
    const pw = Number(w);
    const col = Number(cm[1]);
    const row = Number(cm[2]);
    const c1 = col + pw - 1;
    const r1 = row + travel + PRESS_HEIGHT_TILES - 1;
    if (c1 >= width || r1 >= height) throw new LevelError(`${where} : sa course sort de la grille`);
    const section = sections.findIndex((q) => col >= q.c0 && c1 <= q.c1);
    if (section < 0) throw new LevelError(`${where} : la presse (colonnes ${col}-${c1}) n'est pas dans une seule section`);
    for (let r = row; r <= r1; r++) {
      for (let c = col; c <= c1; c++) if (tiles[r * width + c] !== TILE_EMPTY) throw new LevelError(`${where} : la tuile (${c}, ${r}) de sa course n'est pas vide`);
    }
    presses.push({ id, width: pw, col, row, travel, hold, fall, rest, rise, cycle, section });
  }
  const clashing = presses.find((p, k) => presses.some((q, j) => j < k && p.col <= q.col + q.width - 1 && q.col <= p.col + p.width - 1 && p.row <= q.row + q.travel + PRESS_HEIGHT_TILES - 1 && q.row <= p.row + p.travel + PRESS_HEIGHT_TILES - 1));
  if (clashing) throw new LevelError(`Annexe : la course de la presse « ${clashing.id} » en recoupe une autre`);
  // ——— Lot 24 : les stalactites ———
  const stalactites: Stalactite[] = [];
  for (const { line, words } of stalactiteLines) {
    const where = `Annexe, ligne ${line}`;
    const usage = "« stalactite <id> <col,rangée> <avant> <après> » attendu";
    if (words.length !== 5) throw new LevelError(`${where} : ${usage}`);
    const [, id, at, b, a] = words as [string, string, string, string, string];
    const m = /^(\d+),(\d+)$/.exec(at);
    if (!m || !/^\d+$/.test(b) || !/^\d+$/.test(a)) throw new LevelError(`${where} : ${usage}`);
    if (stalactites.some((q) => q.id === id)) throw new LevelError(`${where} : stalactite « ${id} » déjà déclarée`);
    const col = Number(m[1]);
    const row = Number(m[2]);
    const before = Number(b);
    const after = Number(a);
    if (before < 1 || before > STALACTITE_MAX_REACH || after < 1 || after > STALACTITE_MAX_REACH) throw new LevelError(`${where} : la zone vaut de 1 à ${STALACTITE_MAX_REACH} colonnes de chaque côté`);
    if (col >= width || row < 1 || row + STALACTITE_TILES > height) throw new LevelError(`${where} : la stalactite (${col},${row}) sort de la grille`);
    if (tiles[(row - 1) * width + col] !== TILE_SOLID) throw new LevelError(`${where} : la stalactite (${col},${row}) n'est pas accrochée à un bloc plein`);
    for (let r = row; r < row + STALACTITE_TILES; r++) if (tiles[r * width + col] !== TILE_EMPTY) throw new LevelError(`${where} : le corps de la stalactite (${col},${r}) n'est pas vide`);
    if (stalactites.some((q) => q.col === col)) throw new LevelError(`${where} : une autre stalactite pend déjà dans la colonne ${col}`);
    stalactites.push({ id, col, row, before, after });
  }
  // ——— Lot 25 : les lasers fixes ———
  const lasers: Laser[] = [];
  for (const { line, words } of laserLines) {
    const where = `Annexe, ligne ${line}`;
    const usage = "« laser <id> <h|v> <col,rangée> <longueur> <cycle> <allumé> <décalage> » attendu";
    if (words.length !== 8) throw new LevelError(`${where} : ${usage}`);
    const [, id, axis, at] = words as [string, string, string, string];
    if (lasers.some((q) => q.id === id)) throw new LevelError(`${where} : laser « ${id} » déjà déclaré`);
    if (axis !== "h" && axis !== "v") throw new LevelError(`${where} : axe « ${axis} » inconnu (h, v)`);
    const m = /^(\d+),(\d+)$/.exec(at);
    if (!m || !words.slice(4).every((n) => /^\d+$/.test(n))) throw new LevelError(`${where} : ${usage}`);
    const [length, cycle, on, shift] = words.slice(4).map(Number) as [number, number, number, number];
    if (length < LASER_MIN_LENGTH || length > LASER_MAX_LENGTH) throw new LevelError(`${where} : longueur de ${LASER_MIN_LENGTH} à ${LASER_MAX_LENGTH} tuiles`);
    if (cycle > LASER_MAX_CYCLE) throw new LevelError(`${where} : cycle de ${cycle} pas (au plus ${LASER_MAX_CYCLE})`);
    if (on < LASER_MIN_ON) throw new LevelError(`${where} : allumé ${on} pas (au moins ${LASER_MIN_ON} : 0,75 s)`);
    if (cycle - on < LASER_MIN_OFF) throw new LevelError(`${where} : éteint ${cycle - on} pas (au moins ${LASER_MIN_OFF} : 1 s)`);
    if (shift >= cycle) throw new LevelError(`${where} : « décalage » vaut de 0 à cycle − 1 (${cycle - 1})`);
    const col = Number(m[1]);
    const row = Number(m[2]);
    const c1 = axis === "h" ? col + length - 1 : col;
    const r1 = axis === "v" ? row + length - 1 : row;
    // Les deux émetteurs : les tuiles qui bornent le rayon, des blocs pleins (ils tiennent dans la grille).
    const ca = axis === "h" ? col - 1 : col;
    const ra = axis === "v" ? row - 1 : row;
    const cb = axis === "h" ? c1 + 1 : col;
    const rb = axis === "v" ? r1 + 1 : row;
    if (ca < 0 || ra < 0 || cb >= width || rb >= height) throw new LevelError(`${where} : le laser et ses émetteurs sortent de la grille`);
    if (tiles[ra * width + ca] !== TILE_SOLID || tiles[rb * width + cb] !== TILE_SOLID) throw new LevelError(`${where} : un émetteur doit être posé sur un bloc plein « # » (${ca},${ra}) et (${cb},${rb})`);
    for (let r = row; r <= r1; r++) {
      for (let c = col; c <= c1; c++) if (tiles[r * width + c] !== TILE_EMPTY) throw new LevelError(`${where} : la tuile (${c}, ${r}) du rayon n'est pas vide`);
    }
    const section = sections.findIndex((q) => col >= q.c0 && c1 <= q.c1);
    if (section < 0) throw new LevelError(`${where} : le rayon (colonnes ${col}-${c1}) n'est pas dans une seule section`);
    lasers.push({ id, axis, col, row, length, cycle, on, shift, section });
  }
  // ——— Lot 25 : les barres laser coulissantes ———
  const laserBars: LaserBar[] = [];
  for (const { line, words } of barLines) {
    const where = `Annexe, ligne ${line}`;
    const usage = "« barre <id> <h|v> <longueur> <cycle> <col,rangée> <col,rangée> » attendu";
    if (words.length !== 7) throw new LevelError(`${where} : ${usage}`);
    const [, id, axis, lengthText, cycleText] = words as [string, string, string, string, string];
    if (laserBars.some((q) => q.id === id)) throw new LevelError(`${where} : barre « ${id} » déjà déclarée`);
    if (axis !== "h" && axis !== "v") throw new LevelError(`${where} : axe « ${axis} » inconnu (h, v)`);
    const length = /^\d+$/.test(lengthText) ? Number(lengthText) : -1;
    if (length < LASER_BAR_MIN_LENGTH || length > LASER_BAR_MAX_LENGTH) throw new LevelError(`${where} : longueur de ${LASER_BAR_MIN_LENGTH} à ${LASER_BAR_MAX_LENGTH} tuiles`);
    const cycle = /^\d+$/.test(cycleText) ? Number(cycleText) : -1;
    if (cycle < LASER_BAR_MIN_CYCLE || cycle > LASER_BAR_MAX_CYCLE || cycle % 2 !== 0) throw new LevelError(`${where} : cycle pair de ${LASER_BAR_MIN_CYCLE} à ${LASER_BAR_MAX_CYCLE} pas`);
    const cells: Cell[] = words.slice(5).map((word) => {
      const m = /^(\d+),(\d+)$/.exec(word);
      if (!m) throw new LevelError(`${where} : point « ${word} » (col,rangée) attendu`);
      return { col: Number(m[1]), row: Number(m[2]) };
    });
    const [a, b] = cells as [Cell, Cell];
    // Le rayon glisse perpendiculairement à sa longueur : un rayon horizontal monte et descend (même colonne), un rayon vertical va et vient (même rangée).
    if (axis === "h" ? a.col !== b.col || a.row === b.row : a.row !== b.row || a.col === b.col) throw new LevelError(`${where} : deux points distincts sur ${axis === "h" ? "la même colonne" : "la même rangée"} attendus`);
    const travel = axis === "h" ? Math.abs(b.row - a.row) : Math.abs(b.col - a.col);
    if (travel > LASER_BAR_MAX_TRAVEL) throw new LevelError(`${where} : trajet de ${travel} tuiles (au plus ${LASER_BAR_MAX_TRAVEL})`);
    const c0 = Math.min(a.col, b.col);
    const c1 = Math.max(a.col, b.col) + (axis === "h" ? length - 1 : 0);
    const r0 = Math.min(a.row, b.row);
    const r1 = Math.max(a.row, b.row) + (axis === "v" ? length - 1 : 0);
    if (c1 >= width || r1 >= height) throw new LevelError(`${where} : trajet hors de la grille`);
    const section = sections.findIndex((q) => c0 >= q.c0 && c1 <= q.c1);
    if (section < 0) throw new LevelError(`${where} : le trajet (colonnes ${c0}-${c1}) n'est pas dans une seule section`);
    // La vitesse de pointe (table de ralenti : 96 / 4 096 de trajet par intervalle de `cycle / 128` pas) reste sous `MAX_LASER_STEP`.
    if (idiv(travel * UNITS_PER_TILE * 3, cycle) + 1 > MAX_LASER_STEP) throw new LevelError(`${where} : trop rapide (${travel} tuiles en ${cycle} pas)`);
    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) if (tiles[r * width + c] !== TILE_EMPTY) throw new LevelError(`${where} : la tuile (${c}, ${r}) de son trajet n'est pas vide`);
    }
    laserBars.push({ id, axis, length, cycle, a, b, section });
  }
  // ——— Lot 26 : les ponts à interrupteur ———
  const bridges: Bridge[] = [];
  const bridgeCells = new Set<number>();
  for (const { line, words } of bridgeLines) {
    const where = `Annexe, ligne ${line}`;
    const usage = "« pont <id> <délai> <col,rangée> <tuiles : c,r | c0-c1,r | c,r0-r1>… » attendu";
    if (words.length < 5) throw new LevelError(`${where} : ${usage}`);
    const [, id, delayText, at] = words as [string, string, string, string];
    if (bridges.some((q) => q.id === id)) throw new LevelError(`${where} : pont « ${id} » déjà déclaré`);
    const delay = /^\d+$/.test(delayText) ? Number(delayText) : -1;
    if (delay < BRIDGE_MIN_DELAY || delay > BRIDGE_MAX_DELAY) throw new LevelError(`${where} : délai de ${BRIDGE_MIN_DELAY} à ${BRIDGE_MAX_DELAY} pas (au moins 1 s)`);
    const sm = /^(\d+),(\d+)$/.exec(at);
    if (!sm) throw new LevelError(`${where} : ${usage}`);
    const switchCol = Number(sm[1]);
    const switchRow = Number(sm[2]);
    if (switchCol >= width || switchRow >= height) throw new LevelError(`${where} : l'interrupteur (${switchCol},${switchRow}) sort de la grille`);
    if (tiles[switchRow * width + switchCol] !== TILE_SOLID) throw new LevelError(`${where} : l'interrupteur (${switchCol},${switchRow}) doit être un bloc plein « # »`);
    const cells: Cell[] = [];
    for (const word of words.slice(4)) {
      const m = /^(\d+)(?:-(\d+))?,(\d+)(?:-(\d+))?$/.exec(word);
      if (!m || (m[2] !== undefined && m[4] !== undefined)) throw new LevelError(`${where} : tuiles « ${word} » : ${usage}`);
      const col = Number(m[1]);
      const row = Number(m[3]);
      if (m[2] !== undefined) {
        const to = Number(m[2]);
        const step = to >= col ? 1 : -1;
        for (let c = col; c !== to + step; c += step) cells.push({ col: c, row });
      } else if (m[4] !== undefined) {
        const to = Number(m[4]);
        const step = to >= row ? 1 : -1;
        for (let r = row; r !== to + step; r += step) cells.push({ col, row: r });
      } else cells.push({ col, row });
    }
    if (cells.length < 1 || cells.length > BRIDGE_MAX_TILES) throw new LevelError(`${where} : un pont a de 1 à ${BRIDGE_MAX_TILES} tuiles (${cells.length})`);
    for (const c of cells) {
      if (c.col >= width || c.row >= height) throw new LevelError(`${where} : la tuile (${c.col},${c.row}) du pont sort de la grille`);
      const k = c.row * width + c.col;
      if (tiles[k] !== TILE_EMPTY) throw new LevelError(`${where} : la tuile (${c.col},${c.row}) du pont n'est pas vide`);
      if (bridgeCells.has(k)) throw new LevelError(`${where} : la tuile (${c.col},${c.row}) est déjà dans un pont`);
      bridgeCells.add(k);
    }
    if (bridges.some((q) => q.switchCol === switchCol && q.switchRow === switchRow)) throw new LevelError(`${where} : l'interrupteur (${switchCol},${switchRow}) a déjà un pont`);
    bridges.push({ id, switchCol, switchRow, delay, tiles: cells });
  }
  // ——— Lot JC1 : les canons ———
  const cannons: Cannon[] = [];
  for (const { line, words } of cannonLines) {
    const where = `Annexe, ligne ${line}`;
    const usage = "« canon <id> <g|d|h|b> <col,rangée> <cycle> <décalage> » attendu";
    if (words.length !== 6) throw new LevelError(`${where} : ${usage}`);
    const [, id, dirText, at, cycleText, shiftText] = words as [string, string, string, string, string, string];
    if (cannons.some((q) => q.id === id)) throw new LevelError(`${where} : canon « ${id} » déjà déclaré`);
    if (!(CANNON_DIRS as readonly string[]).includes(dirText)) throw new LevelError(`${where} : sens « ${dirText} » inconnu (g, d, h, b)`);
    const dir = dirText as CannonDir;
    const m = /^(\d+),(\d+)$/.exec(at);
    if (!m || !/^\d+$/.test(cycleText) || !/^\d+$/.test(shiftText)) throw new LevelError(`${where} : ${usage}`);
    const col = Number(m[1]);
    const row = Number(m[2]);
    const cycle = Number(cycleText);
    const shift = Number(shiftText);
    if (cycle < CANNON_MIN_CYCLE || cycle > CANNON_MAX_CYCLE) throw new LevelError(`${where} : cycle de ${CANNON_MIN_CYCLE} à ${CANNON_MAX_CYCLE} pas`);
    if (shift >= cycle) throw new LevelError(`${where} : « décalage » vaut de 0 à cycle − 1 (${cycle - 1})`);
    if (col >= width || row >= height) throw new LevelError(`${where} : le canon (${col},${row}) sort de la grille`);
    if (tiles[row * width + col] !== TILE_SOLID) throw new LevelError(`${where} : le canon (${col},${row}) doit être posé sur un bloc plein « # »`);
    if (cannons.some((q) => q.col === col && q.row === row)) throw new LevelError(`${where} : un autre canon occupe déjà (${col},${row})`);
    const dc = dir === "d" ? 1 : dir === "g" ? -1 : 0;
    const dr = dir === "b" ? 1 : dir === "h" ? -1 : 0;
    // Le vol libre : les tuiles de la bouche au premier bloc plein (ou au bord de la grille). Rien de changeant dans le trajet ni sur le bloc d'arrivée.
    let reach = 0;
    for (let c = col + dc, r = row + dr; ; c += dc, r += dr) {
      if (c < 0 || r < 0 || c >= width || r >= height) break;
      const t = tiles[r * width + c]!;
      if (t === TILE_CRUMBLE || t === TILE_CHAIN || isDynamicTile(t)) throw new LevelError(`${where} : le trajet du boulet traverse un bloc qui change (${c},${r})`);
      if (isSolidTile(t)) break;
      if (bridgeCells.has(r * width + c)) throw new LevelError(`${where} : le trajet du boulet traverse un pont (${c},${r})`);
      reach++;
    }
    if (reach < CANNON_MIN_REACH || reach > CANNON_MAX_REACH) throw new LevelError(`${where} : le boulet vole sur ${reach} tuiles libres (de ${CANNON_MIN_REACH} à ${CANNON_MAX_REACH})`);
    const section = sections.findIndex((q) => col >= q.c0 && col <= q.c1);
    if (section < 0) throw new LevelError(`${where} : le canon (colonne ${col}) n'est dans aucune section`);
    cannons.push({ id, dir, col, row, cycle, shift, reach, flight: cannonFlight(reach), section });
  }
  // ——— Lot JC1 : les patrouilleurs ———
  const patrollers: Patroller[] = [];
  for (const { line, words } of patrolLines) {
    const where = `Annexe, ligne ${line}`;
    const scorpion = words[0] === "scorpion";
    const usage = `« ${words[0]} <id> <col,rangée> <décalage> » attendu`;
    if (words.length !== 4) throw new LevelError(`${where} : ${usage}`);
    const [, id, at, shiftText] = words as [string, string, string, string];
    if (patrollers.some((q) => q.id === id)) throw new LevelError(`${where} : ennemi « ${id} » déjà déclaré`);
    const m = /^(\d+),(\d+)$/.exec(at);
    if (!m || !/^\d+$/.test(shiftText)) throw new LevelError(`${where} : ${usage}`);
    const col = Number(m[1]);
    const row = Number(m[2]);
    const shift = Number(shiftText);
    if (col >= width || row + 1 >= height) throw new LevelError(`${where} : le patrouilleur (${col},${row}) sort de la grille`);
    const range = patrolRange({ width, height, tiles }, col, row);
    if (typeof range === "string") throw new LevelError(`${where} : ${range}`);
    const n = range.c1 - range.c0 + 1;
    if (n < ENEMY_MIN_TILES || n > ENEMY_MAX_TILES) throw new LevelError(`${where} : une patrouille de ${n} tuiles (de ${ENEMY_MIN_TILES} à ${ENEMY_MAX_TILES})`);
    const cycle = scorpion ? scorpionCycle(n) : enemyCycle(n);
    if (shift >= cycle) throw new LevelError(`${where} : « décalage » vaut de 0 à cycle − 1 (${cycle - 1})`);
    const section = sections.findIndex((q) => range.c0 >= q.c0 && range.c1 <= q.c1);
    if (section < 0) throw new LevelError(`${where} : la patrouille (colonnes ${range.c0}-${range.c1}) n'est pas dans une seule section`);
    patrollers.push({ id, col, row, c0: range.c0, c1: range.c1, shift, cycle, section, ...(scorpion ? { scorpion: 1 as const } : {}) });
  }
  // ——— Lot JM3 : volants, sauteurs, épineux ; rochers ———
  const at = (c: number, r: number): number => (c < 0 || c >= width || r < 0 || r >= height ? TILE_SOLID : tiles[r * width + c]!);
  const sectionOf = (c0: number, c1: number): number => sections.findIndex((q) => c0 >= q.c0 && c1 <= q.c1);
  const requireHazardVersion = (where: string, word: string): void => {
    if (simVersion < HAZARD_VERSION && versionLine !== 0) throw new LevelError(`${where} : « ${word} » n'existe qu'en version ${HAZARD_VERSION}`);
  };
  const emptyBox = (where: string, c0: number, c1: number, r0: number, r1: number): void => {
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) if (at(c, r) !== TILE_EMPTY) throw new LevelError(`${where} : sa course traverse une tuile qui n'est pas vide (${c},${r})`);
  };
  const cell = (where: string, text: string): [number, number] => {
    const m = /^(\d+),(\d+)$/.exec(text);
    if (!m) throw new LevelError(`${where} : « col,rangée » attendu (« ${text} »)`);
    return [Number(m[1]), Number(m[2])];
  };
  const int = (where: string, text: string | undefined, lo: number, hi: number, name: string): number => {
    const v = Number(text);
    if (text === undefined || !/^\d+$/.test(text) || v < lo || v > hi) throw new LevelError(`${where} : « ${name} » vaut de ${lo} à ${hi}`);
    return v;
  };
  const ceilWord = (where: string, words: readonly string[], n: number): 1 | undefined => {
    if (words.length === n) return undefined;
    if (words.length !== n + 1 || words[n] !== "plafond") throw new LevelError(`${where} : seul « plafond » peut suivre`);
    return 1;
  };
  for (const { line, words } of beastLines) {
    const where = `Annexe, ligne ${line}`;
    const word = words[0]!;
    requireHazardVersion(where, word);
    const id = words[1] ?? "";
    if (patrollers.some((q) => q.id === id)) throw new LevelError(`${where} : ennemi « ${id} » déjà déclaré`);
    let beast: Omit<Patroller, "section">;
    if (word === "volant" && words[2] === "vague") {
      const m = /^(\d+)-(\d+)$/.exec(words[3] ?? "");
      if (words.length !== 8 || !m) throw new LevelError(`${where} : « volant <id> vague <c0>-<c1> <rangée> <amplitude> <cycle> <décalage> » attendu`);
      const c0 = Number(m[1]);
      const c1 = Number(m[2]);
      const row = int(where, words[4], 0, height - 1, "rangée");
      const amp = int(where, words[5], 0, FLYER_MAX_AMPLITUDE, "amplitude");
      const cycle = int(where, words[6], FLYER_MIN_CYCLE, FLYER_MAX_CYCLE, "cycle");
      if (cycle % 2 !== 0) throw new LevelError(`${where} : le cycle d'un volant est pair`);
      if (c1 - c0 + 1 < ENEMY_MIN_TILES || c1 - c0 + 1 > ENEMY_MAX_TILES) throw new LevelError(`${where} : une course de ${ENEMY_MIN_TILES} à ${ENEMY_MAX_TILES} tuiles`);
      emptyBox(where, c0, c1, row - amp, row + amp);
      beast = { id, kind: "volant", col: c0, row, c0, c1, amp, cycle, shift: int(where, words[7], 0, cycle - 1, "décalage") };
    } else if (word === "volant") {
      if (words.length !== 7 || words[2] !== "pique") throw new LevelError(`${where} : « volant <id> pique <col,rangée> <profondeur> <cycle> <décalage> » attendu`);
      const [col, row] = cell(where, words[3]!);
      const amp = int(where, words[4], DIVE_MIN_DEPTH, DIVE_MAX_DEPTH, "profondeur");
      const cycle = int(where, words[5], DIVE_DOWN + DIVE_HOLD + DIVE_UP + 48, FLYER_MAX_CYCLE, "cycle");
      emptyBox(where, col, col, row, row + amp);
      beast = { id, kind: "pique", col, row, c0: col, c1: col, amp, cycle, shift: int(where, words[6], 0, cycle - 1, "décalage") };
    } else if (word === "sauteur") {
      const ceil = ceilWord(where, words, 6);
      const [col, row] = cell(where, words[2] ?? "");
      const amp = int(where, words[3], HOP_MIN_HEIGHT, HOP_MAX_HEIGHT, "hauteur");
      const cycle = int(where, words[4], HOP_MIN_CYCLE, HOP_MAX_CYCLE, "cycle");
      if (ceil) emptyBox(where, col, col, row, row + amp);
      else emptyBox(where, col, col, row - amp, row);
      if (!isPatrolFloor(at(col, ceil ? row - 1 : row + 1))) throw new LevelError(`${where} : le sauteur (${col},${row}) n'a pas d'appui plein`);
      beast = { id, kind: "sauteur", col, row, c0: col, c1: col, amp, cycle, shift: int(where, words[5], 0, cycle - 1, "décalage"), ...(ceil ? { ceil } : {}) };
    } else {
      const ceil = ceilWord(where, words, 4);
      const [col, row] = cell(where, words[2] ?? "");
      const range = patrolRange({ width, height, tiles }, col, row, ceil ? -1 : 1);
      if (typeof range === "string") throw new LevelError(`${where} : ${range}`);
      const n = range.c1 - range.c0 + 1;
      if (n < ENEMY_MIN_TILES || n > ENEMY_MAX_TILES) throw new LevelError(`${where} : une patrouille de ${n} tuiles (de ${ENEMY_MIN_TILES} à ${ENEMY_MAX_TILES})`);
      const cycle = enemyCycle(n);
      beast = { id, kind: "epineux", col, row, c0: range.c0, c1: range.c1, cycle, shift: int(where, words[3], 0, cycle - 1, "décalage"), ...(ceil ? { ceil } : {}) };
    }
    const section = sectionOf(beast.c0, beast.c1);
    if (section < 0) throw new LevelError(`${where} : la course (colonnes ${beast.c0}-${beast.c1}) n'est pas dans une seule section`);
    patrollers.push({ ...beast, section });
  }
  const boulders: Boulder[] = [];
  for (const { line, words } of boulderLines) {
    const where = `Annexe, ligne ${line}`;
    requireHazardVersion(where, "rocher");
    const ceil = ceilWord(where, words, 6);
    const [, id, dirText] = words as [string, string, string];
    if (boulders.some((q) => q.id === id)) throw new LevelError(`${where} : rocher « ${id} » déjà déclaré`);
    if (dirText !== "g" && dirText !== "d") throw new LevelError(`${where} : sens « ${dirText} » inconnu (g, d)`);
    const [col, row] = cell(where, words[3] ?? "");
    const cycle = int(where, words[4], BOULDER_MIN_CYCLE, BOULDER_MAX_CYCLE, "cycle");
    const shift = int(where, words[5], 0, cycle - 1, "décalage");
    if (at(col, row) !== TILE_EMPTY) throw new LevelError(`${where} : la tuile (${col},${row}) du rocher n'est pas vide`);
    const solid = (c: number, r: number): boolean => {
      const t = at(c, r);
      if (t === TILE_CRUMBLE || t === TILE_CHAIN || isDynamicTile(t) || bridgeCells.has(r * width + c)) throw new LevelError(`${where} : la course du rocher passe par un bloc qui change (${c},${r})`);
      return isSolidTile(t);
    };
    const path = boulderPath({ width, height, solid }, col, row, dirText === "d" ? 1 : -1, ceil === 1);
    const flight = path.length / 2;
    if (flight < BOULDER_MIN_FLIGHT || flight >= BOULDER_MAX_FLIGHT) throw new LevelError(`${where} : le rocher roule ${flight} pas (de ${BOULDER_MIN_FLIGHT} à ${BOULDER_MAX_FLIGHT - 1})`);
    let x0 = path[0]!;
    let x1 = x0;
    let y0 = path[1]!;
    let y1 = y0;
    for (let k = 0; k < path.length; k += 2) {
      x0 = Math.min(x0, path[k]!);
      x1 = Math.max(x1, path[k]!);
      y0 = Math.min(y0, path[k + 1]!);
      y1 = Math.max(y1, path[k + 1]!);
    }
    const section = sectionOf(col, col);
    if (section < 0) throw new LevelError(`${where} : le rocher (colonne ${col}) n'est dans aucune section`);
    boulders.push({ id, dir: dirText, col, row, cycle, shift, flight, path, lane: { x: x0, y: y0, w: x1 - x0 + BOULDER_SIZE, h: y1 - y0 + BOULDER_SIZE }, section, ...(ceil ? { ceil } : {}) });
  }
  // ——— Lot JM3 : les chaînes, une par rangée de `=` côte à côte ———
  const chains: Chain[] = [];
  for (let row = 0; row < height; row++) {
    for (let col = 0; col < width; col++) {
      if (tiles[row * width + col] !== TILE_CHAIN) continue;
      const run: { col: number; row: number }[] = [];
      while (col < width && tiles[row * width + col] === TILE_CHAIN) run.push({ col: col++, row });
      requireHazardVersion(`Rangée ${row}`, "=");
      if (run.length < CHAIN_MIN_TILES || run.length > CHAIN_MAX_TILES) throw new LevelError(`Rangée ${row} : un sol qui s'effondre fait de ${CHAIN_MIN_TILES} à ${CHAIN_MAX_TILES} tuiles (${run.length})`);
      chains.push({ tiles: run });
    }
  }
  // ——— Lot JCG9 : les étoiles de la campagne (version 17) ———
  const stars: Star[] = [];
  for (const { line, words } of starLines) {
    const where = `Annexe, ligne ${line}`;
    const usage = `« etoile <1 à ${STARS_PER_LEVEL}> <col,rangée> » attendu`;
    if (simVersion < STAR_VERSION) throw new LevelError(`${where} : une étoile n'existe qu'en version ${STAR_VERSION}`);
    if (words.length !== 3) throw new LevelError(`${where} : ${usage}`);
    const m = /^(\d+),(\d+)$/.exec(words[2]!);
    if (!/^\d+$/.test(words[1]!) || !m) throw new LevelError(`${where} : ${usage}`);
    const id = Number(words[1]);
    const col = Number(m[1]);
    const row = Number(m[2]);
    if (id < 1 || id > STARS_PER_LEVEL) throw new LevelError(`${where} : ${usage}`);
    if (stars.some((q) => q.id === id)) throw new LevelError(`${where} : étoile ${id} déjà déclarée`);
    if (col >= width || row >= height) throw new LevelError(`${where} : l'étoile (${col},${row}) sort de la grille`);
    if (tiles[row * width + col] !== TILE_EMPTY) throw new LevelError(`${where} : la tuile (${col},${row}) de l'étoile n'est pas vide`);
    if (starts.some((q) => q.col === col && q.row === row) || finishes.some((q) => q.col === col && q.row === row) || checkpoints.some((q) => q.col === col && q.row === row)) throw new LevelError(`${where} : l'étoile (${col},${row}) est sur le départ, l'arrivée ou un point de passage`);
    stars.push({ id, col, row });
  }
  stars.sort((a, b) => a.id - b.id);
  // ——— Lot JC2 : les tourbillons de sable ———
  const whirls: Whirl[] = [];
  for (const { line, words } of whirlLines) {
    const where = `Annexe, ligne ${line}`;
    const usage = "« tourbillon <id> <col0>-<col1> <rang0>-<rang1> <cycle> <décalage> » attendu";
    if (words.length !== 6) throw new LevelError(`${where} : ${usage}`);
    const [, id, colsText, rowsText, cycleText, shiftText] = words as [string, string, string, string, string, string];
    if (whirls.some((q) => q.id === id)) throw new LevelError(`${where} : tourbillon « ${id} » déjà déclaré`);
    const cm = /^(\d+)-(\d+)$/.exec(colsText);
    const rm = /^(\d+)-(\d+)$/.exec(rowsText);
    if (!cm || !rm || !/^\d+$/.test(cycleText) || !/^\d+$/.test(shiftText)) throw new LevelError(`${where} : ${usage}`);
    const [c0, c1, r0, r1] = [Number(cm[1]), Number(cm[2]), Number(rm[1]), Number(rm[2])];
    const cycle = Number(cycleText);
    const shift = Number(shiftText);
    if (c1 - c0 + 1 < WHIRL_WIDTH || c1 >= width) throw new LevelError(`${where} : colonnes ${c0}-${c1} : au moins ${WHIRL_WIDTH} colonnes, dans la grille`);
    if (r0 > r1 || r1 >= height) throw new LevelError(`${where} : rangées ${r0}-${r1} hors de la grille`);
    if (cycle < WHIRL_MIN_CYCLE || cycle > WHIRL_MAX_CYCLE || cycle % 2 !== 0) throw new LevelError(`${where} : cycle pair de ${WHIRL_MIN_CYCLE} à ${WHIRL_MAX_CYCLE} pas`);
    if (shift >= cycle) throw new LevelError(`${where} : « décalage » vaut de 0 à cycle − 1 (${cycle - 1})`);
    if ((c1 - c0 + 1 - WHIRL_WIDTH) * UNITS_PER_TILE > (WHIRL_MAX_SPEED * cycle) / 2) throw new LevelError(`${where} : le tourbillon irait plus vite que ${WHIRL_MAX_SPEED} unités par pas`);
    const section = sections.findIndex((q) => c0 >= q.c0 && c1 <= q.c1);
    if (section < 0) throw new LevelError(`${where} : la course du tourbillon (colonnes ${c0}-${c1}) n'est pas dans une seule section`);
    whirls.push({ id, c0, c1, r0, r1, cycle, shift, section });
  }
  // ——— Lot JC2 : les statues à dards ———
  const statues: Statue[] = [];
  for (const { line, words } of statueLines) {
    const where = `Annexe, ligne ${line}`;
    const usage = "« statue <id> <g|d> <col,rangée> <cycle> <décalage> » attendu";
    if (words.length !== 6) throw new LevelError(`${where} : ${usage}`);
    const [, id, dirText, at, cycleText, shiftText] = words as [string, string, string, string, string, string];
    if (statues.some((q) => q.id === id)) throw new LevelError(`${where} : statue « ${id} » déjà déclarée`);
    if (dirText !== "g" && dirText !== "d") throw new LevelError(`${where} : sens « ${dirText} » inconnu (g, d)`);
    const m = /^(\d+),(\d+)$/.exec(at);
    if (!m || !/^\d+$/.test(cycleText) || !/^\d+$/.test(shiftText)) throw new LevelError(`${where} : ${usage}`);
    const col = Number(m[1]);
    const row = Number(m[2]);
    const cycle = Number(cycleText);
    const shift = Number(shiftText);
    if (cycle < STATUE_MIN_CYCLE || cycle > CANNON_MAX_CYCLE) throw new LevelError(`${where} : cycle de ${STATUE_MIN_CYCLE} à ${CANNON_MAX_CYCLE} pas`);
    if (shift >= cycle) throw new LevelError(`${where} : « décalage » vaut de 0 à cycle − 1 (${cycle - 1})`);
    if (col >= width || row >= height) throw new LevelError(`${where} : la statue (${col},${row}) sort de la grille`);
    if (tiles[row * width + col] !== TILE_SOLID) throw new LevelError(`${where} : la statue (${col},${row}) doit être posée sur un bloc plein « # »`);
    if (statues.some((q) => q.col === col && q.row === row) || cannons.some((q) => q.col === col && q.row === row)) throw new LevelError(`${where} : (${col},${row}) est déjà occupée`);
    const lob = { dir: dirText, col, row } as const;
    // Le vol : le premier âge où le dard touche un plein (ou sort de la grille). Rien de changeant dans sa trajectoire.
    let flight = 0;
    let x0 = Infinity;
    let y0 = Infinity;
    let x1 = -Infinity;
    let y1 = -Infinity;
    for (; flight <= DART_MAX_FLIGHT; flight++) {
      const box = dartBox(lob, flight);
      let hit = box.y >= height * UNITS_PER_TILE;
      for (let r = Math.floor(box.y / UNITS_PER_TILE); r <= Math.floor((box.y + box.h - 1) / UNITS_PER_TILE) && !hit; r++) {
        for (let c = Math.floor(box.x / UNITS_PER_TILE); c <= Math.floor((box.x + box.w - 1) / UNITS_PER_TILE) && !hit; c++) {
          if (c < 0 || r < 0 || c >= width) hit = true;
          else if (r >= height) continue;
          else {
            const t = tiles[r * width + c]!;
            if (t === TILE_CRUMBLE || t === TILE_CHAIN || isDynamicTile(t) || bridgeCells.has(r * width + c)) throw new LevelError(`${where} : la trajectoire des dards traverse un bloc qui change (${c},${r})`);
            hit = isSolidTile(t);
          }
        }
      }
      if (hit) break;
      x0 = Math.min(x0, box.x);
      y0 = Math.min(y0, box.y);
      x1 = Math.max(x1, box.x + box.w);
      y1 = Math.max(y1, box.y + box.h);
    }
    if (flight < DART_MIN_FLIGHT || flight > DART_MAX_FLIGHT) throw new LevelError(`${where} : les dards volent ${flight} pas (de ${DART_MIN_FLIGHT} à ${DART_MAX_FLIGHT})`);
    const section = sections.findIndex((q) => col >= q.c0 && col <= q.c1);
    if (section < 0) throw new LevelError(`${where} : la statue (colonne ${col}) n'est dans aucune section`);
    statues.push({ id, dir: dirText, col, row, cycle, shift, flight, lane: { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }, section });
  }
  // Lot JM2 : le mur accrocheur et les portiques n'existent qu'en version 19 (un texte sans ligne de version — un morceau seul, un assemblage — les accepte).
  if (simVersion < GRAVITY_VERSION && versionLine !== 0 && (hasGrip || gates.length > 0)) throw new LevelError(`Le mur accrocheur « W » et les portiques « U » « D » n'existent qu'en version ${GRAVITY_VERSION}`);
  const gateIndex: number[] = [];
  if (gates.length > 0) {
    for (let k = 0; k < width * height; k++) gateIndex.push(0);
    for (const g of gates) gateIndex[g.row * width + g.col] = g.inverted ? 1 : 2;
  }
  const minHold = holdDeclared >= 0 ? holdDeclared : simVersion >= MIN_HOLD_VERSION ? JUMP_MIN_HOLD : 0;
  const microMax = minHold > 0 ? JUMP_MICRO_MAX : 0;
  return { simVersion, minHold, microMax, width, height, tiles, start: starts[0]!, finish: finishes[0]!, sections, saws, crumbles, crumbleIndex, checkpoints, blinks, blinkCycles, alts, winds, platforms, presses, mushrooms, stalactites, lasers, laserBars, bridges, cannons, patrollers, boulders, chains, whirls, statues, stars, sand: tiles.includes(TILE_QUICKSAND), gates, gateIndex };
}

/**
 * La tuile en (col, row), dans la grille `level.tiles`. Hors de la grille : plein à gauche, à droite et en haut (le monde est clos) ;
 * **vide sous la dernière rangée** (lot 2) : le personnage qui sort par le bas meurt (`attempt.ts`).
 */
export function tileAt(level: Pick<Level, "width" | "height" | "tiles"> & { flip?: number }, col: number, row: number): number {
  // Lot JM2 : la vue **miroir** (gravité inversée) lit la grille à l'envers : la rangée r est la rangée `height − 1 − r` (le plafond devient le sol, le bas ouvert devient le haut).
  if (level.flip === 1) row = level.height - 1 - row;
  if (row >= level.height) return TILE_EMPTY;
  if (col < 0 || row < 0 || col >= level.width) return TILE_SOLID;
  return level.tiles[row * level.width + col]!;
}

/** Coin haut-gauche d'une tuile, en unités entières (x vers la droite, y vers le bas, comme les rangées). */
export function cellOrigin(cell: Cell): { x: number; y: number } {
  return { x: cell.col * UNITS_PER_TILE, y: cell.row * UNITS_PER_TILE };
}

/**
 * Lot 12 : le groupe `group` (0 : `b`, 1 : `d`) d'un cycle de clignotement est-il solide à la phase `phase` (pas écoulés depuis l'entrée dans
 * la section, 0 avant) ? Pure, entière : `q = (phase + décalage) mod cycle` ; `b` est solide pour `q < solide`, `d` pour `q ≥ solide`.
 */
export function blinkIsSolid(c: BlinkCycle, group: number, phase: number): boolean {
  const q = cycleMod(phase + c.shift, c.cycle);
  return group === 0 ? q < c.solid : q >= c.solid;
}

/**
 * Centre d'une scie au pas `phase` de son cycle (pas écoulés depuis la mise en marche de sa section ; 0 avant). Fonction entière et pure :
 * interpolation linéaire par `idiv` entre deux nœuds du trajet ; revient exactement au départ à chaque cycle.
 */
export function sawCenter(saw: Saw, phase: number): Point {
  if (saw.cycle === 0) return saw.nodes[0]!;
  // Lot 15 : une phase négative (v4, l'affichage avant le départ) se lit dans le cycle ; en v3 elle n'est jamais négative (0 avant l'entrée).
  const t = cycleMod(phase, saw.cycle);
  const n = saw.nodes.length;
  let k = 0;
  while (k < n - 1 && t >= saw.times[k + 1]!) k++;
  const a = saw.nodes[k]!;
  const b = saw.nodes[(k + 1) % n]!;
  const t0 = saw.times[k]!;
  const span = saw.times[k + 1]! - t0;
  if (span <= 0) return a;
  return { x: a.x + idiv((b.x - a.x) * (t - t0), span), y: a.y + idiv((b.y - a.y) * (t - t0), span) };
}

/**
 * Lot 13 : la zone de vent souffle-t-elle à la phase `phase` de sa section (pas écoulés depuis l'entrée du personnage dans la section, 0 avant) ?
 * Pure, entière : toujours sans rafale ; avec, `q = (phase + décalage) mod cycle < actif`.
 */
export function windBlows(zone: Pick<WindZone, "gust">, phase: number): boolean {
  const g = zone.gust;
  if (!g) return true;
  return cycleMod(phase + g.shift, g.cycle) < g.active;
}

/** Lot 13 : l'indice de la zone de vent qui contient la tuile (col, row), −1 aucune (les zones ne se chevauchent pas). */
export function windZoneAt(level: Pick<Level, "winds">, col: number, row: number): number {
  for (let i = 0; i < level.winds.length; i++) {
    const w = level.winds[i]!;
    if (col >= w.c0 && col <= w.c1 && row >= w.r0 && row <= w.r1) return i;
  }
  return -1;
}

/**
 * Lot 20 : la part du trajet déjà faite (0 à `PLATFORM_EASE_ONE`) après `tri` pas de l'aller (0 à `half`, le demi-cycle) : la table de ralenti
 * `PLATFORM_EASE`, interpolée linéairement entre deux valeurs par `idiv`. Entière, croissante, 0 au départ, 4 096 à `half`.
 */
export function platformEase(tri: number, half: number): number {
  const s = tri * PLATFORM_EASE_STEPS;
  const k = idiv(s, half);
  if (k >= PLATFORM_EASE_STEPS) return PLATFORM_EASE_ONE;
  const lo = PLATFORM_EASE[k]!;
  return lo + idiv((PLATFORM_EASE[k + 1]! - lo) * (s - k * half), half);
}

/**
 * Lot 20 : le coin haut-gauche d'une plateforme à la phase `phase` de sa section (comme `sawCenter` : la phase d'un élément à horloge). Position
 * `f(phase)` **entière et pure** : `a` à la phase 0, `b` au demi-cycle, retour exact à `a` à chaque cycle ; le ralenti de `PLATFORM_EASE` aux deux
 * extrémités. Une phase négative (v4, l'affichage avant le départ) se lit dans le cycle.
 */
export function platformPos(p: Platform, phase: number): Point {
  // Lot JM1 : une plateforme qui tombe est fixe tant qu'elle n'a pas lâché (sa chute, `fallOffset`, se lit sur son compteur).
  if (p.kind === "chute") return { x: p.a.col * UNITS_PER_TILE, y: p.a.row * UNITS_PER_TILE };
  // Lot 25 (optimisation, mêmes valeurs) : la position ne dépend que de la phase dans le cycle ; une table (construite une fois par plateforme, par la fonction ci-dessous)
  // remplace le calcul à chaque pas de chaque rejeu.
  let tab = platformTables.get(p);
  if (!tab) {
    tab = new Int32Array(p.cycle * 2);
    for (let q = 0; q < p.cycle; q++) {
      const at = platformPosRaw(p, q);
      tab[2 * q] = at.x;
      tab[2 * q + 1] = at.y;
    }
    platformTables.set(p, tab);
  }
  // Un ascenseur lit son compteur (`AttemptState.mobiles`), pas une horloge : hors de sa plage, il est au repos.
  const q = p.kind === "ascenseur" ? (phase > 0 && phase < p.cycle ? phase : 0) : cycleMod(phase, p.cycle);
  return { x: tab[2 * q]!, y: tab[2 * q + 1]! };
}

const platformTables = new WeakMap<object, Int32Array>();

/** Lot JM1 : le sinus (de −4 096 à 4 096) de l'indice `i` d'un tour de 256 (la table `CIRCLE_SIN` en quart d'onde). Entier, périodique, négatif ou non. */
function circleSin(i: number): number {
  const k = ((i % 256) + 256) % 256;
  const quarter = k >> 6;
  const r = k & 63;
  return quarter === 0 ? CIRCLE_SIN[r]! : quarter === 1 ? CIRCLE_SIN[64 - r]! : quarter === 2 ? -CIRCLE_SIN[r]! : -CIRCLE_SIN[64 - r]!;
}

/** Lot JM1 : le sinus, puis le cosinus (de −4 096 à 4 096), d'un tour de `cycle` pas après `q` pas : l'interpolation linéaire entière entre deux des 256 points du tour. */
export function circleWave(q: number, cycle: number): { sin: number; cos: number } {
  const s = q * 256;
  const k = idiv(s, cycle);
  const f = s - k * cycle;
  const lerp = (shift: number): number => {
    const lo = circleSin(k + shift);
    return lo + idiv((circleSin(k + shift + 1) - lo) * f, cycle);
  };
  return { sin: lerp(0), cos: lerp(64) };
}

/**
 * Lot JM1 : la part (0 à 4 096) du trajet d'un ascenseur faite au compteur `c` (`AttemptState.mobiles`) : 0 au repos (`c` = 0) et au pas du départ (`c` = 1, le pas où l'on monte dessus : il ne bouge pas encore),
 * puis `PLATFORM_EASE` sur `go` pas, 4 096 pendant `wait` pas, puis le retour sur `go` pas ; 0 de nouveau au dernier compteur (`2 × go + wait + 1`). Entière et pure.
 */
export function liftPart(p: Pick<Platform, "go" | "wait">, c: number): number {
  const go = p.go!;
  const u = c - 1;
  if (u <= 0) return 0;
  if (u < go) return tablePart(PLATFORM_EASE, u, go);
  if (u <= go + p.wait!) return PLATFORM_EASE_ONE;
  const back = u - go - p.wait!;
  if (back >= go) return 0;
  return PLATFORM_EASE_ONE - tablePart(PLATFORM_EASE, back, go);
}

/** Lot JM1 : le dernier compteur d'un ascenseur (au suivant il est au repos : 0). */
export const liftLastCounter = (p: Pick<Platform, "go" | "wait">): number => 2 * p.go! + p.wait! + 1;

/** Lot JM1 : de combien (unités) une plateforme qui tombe est descendue au compteur `c` : 0 tant qu'elle n'a pas lâché (`c` ≤ `delay`), puis `FALL_ACCEL · n · (n + 1) / 2` après `n` pas de chute. */
export function fallOffset(p: Pick<Platform, "delay">, c: number): number {
  const n = c - p.delay!;
  if (n <= 0) return 0;
  const m = n < FALL_TICKS ? n : FALL_TICKS;
  return idiv(FALL_ACCEL * m * (m + 1), 2);
}

/** Lot JM1 : la dernière valeur du compteur d'une plateforme qui tombe (au-delà, son état ne bouge plus). */
export const fallLastCounter = (p: Pick<Platform, "delay">): number => p.delay! + FALL_TICKS;

/** Lot JM1 : la plateforme porte-t-elle encore, à ce compteur ? Seule une plateforme qui a lâché (`c` > `delay`) ne porte plus. */
export const platformSolid = (p: Pick<Platform, "kind" | "delay">, c: number): boolean => p.kind !== "chute" || c <= p.delay!;

function platformPosRaw(p: Platform, phase: number): Point {
  if (p.kind === "cercle") {
    const q = cycleMod(phase, p.cycle);
    const w = circleWave(q, p.cycle);
    const r = p.radius! * UNITS_PER_TILE;
    return { x: (p.a.col - p.radius!) * UNITS_PER_TILE + idiv(r * w.cos, PLATFORM_EASE_ONE), y: p.a.row * UNITS_PER_TILE + p.sens! * idiv(r * w.sin, PLATFORM_EASE_ONE) };
  }
  if (p.kind === "ascenseur") {
    const part = liftPart(p, phase);
    const x = p.a.col * UNITS_PER_TILE;
    const y = p.a.row * UNITS_PER_TILE;
    return p.axis === "h" ? { x: x + idiv((p.b.col - p.a.col) * UNITS_PER_TILE * part, PLATFORM_EASE_ONE), y } : { x, y: y + idiv((p.b.row - p.a.row) * UNITS_PER_TILE * part, PLATFORM_EASE_ONE) };
  }
  const half = idiv(p.cycle, 2);
  const q = cycleMod(phase, p.cycle);
  const e = platformEase(q <= half ? q : p.cycle - q, half);
  const T = UNITS_PER_TILE;
  const x = p.a.col * T;
  const y = p.a.row * T;
  if (p.axis === "h") return { x: x + idiv((p.b.col - p.a.col) * T * e, PLATFORM_EASE_ONE), y };
  return { x, y: y + idiv((p.b.row - p.a.row) * T * e, PLATFORM_EASE_ONE) };
}

/**
 * Lot 22 : la part (0 à 4 096) lue dans une table de 65 valeurs après `step` pas sur `span` : l'interpolation linéaire entière de `platformEase`, pour
 * n'importe quelle table (`PRESS_FALL` pour la chute, `PLATFORM_EASE` pour la remontée).
 */
function tablePart(table: readonly number[], step: number, span: number): number {
  const s = step * PLATFORM_EASE_STEPS;
  const k = idiv(s, span);
  if (k >= PLATFORM_EASE_STEPS) return PLATFORM_EASE_ONE;
  const lo = table[k]!;
  return lo + idiv((table[k + 1]! - lo) * (s - k * span), span);
}

/**
 * Lot 22 : la part (0 à 4 096) de la course d'une presse déjà faite à la phase `phase` de sa section. Le cycle : `hold` pas en haut (0), `fall` pas de
 * chute (`PRESS_FALL`), `rest` pas en bas (4 096), `rise` pas de remontée (`PLATFORM_EASE` à l'envers). Entière et pure ; une phase négative (v4+, l'affichage
 * avant le départ) se lit dans le cycle.
 */
export function pressPart(p: Pick<Press, "hold" | "fall" | "rest" | "rise" | "cycle">, phase: number): number {
  const q = cycleMod(phase, p.cycle);
  if (q < p.hold) return 0;
  if (q < p.hold + p.fall) return tablePart(PRESS_FALL, q - p.hold, p.fall);
  if (q < p.hold + p.fall + p.rest) return PLATFORM_EASE_ONE;
  return PLATFORM_EASE_ONE - tablePart(PLATFORM_EASE, q - p.hold - p.fall - p.rest, p.rise);
}

/** Lot 22 : le coin haut-gauche d'une presse à la phase `phase` de sa section (unités) : sa colonne, et sa rangée haute plus la part de sa course. */
export function pressPos(p: Pick<Press, "col" | "row" | "travel" | "hold" | "fall" | "rest" | "rise" | "cycle">, phase: number): Point {
  const T = UNITS_PER_TILE;
  return { x: p.col * T, y: p.row * T + idiv(p.travel * T * pressPart(p, phase), PLATFORM_EASE_ONE) };
}

/** Lot 22 : le rectangle mortel d'une presse à la phase `phase` (unités) : toute la presse, largeur × `PRESS_HEIGHT_TILES`. */
export function pressBox(p: Pick<Press, "col" | "row" | "travel" | "width" | "hold" | "fall" | "rest" | "rise" | "cycle">, phase: number): { x: number; y: number; w: number; h: number } {
  const at = pressPos(p, phase);
  return { x: at.x, y: at.y, w: p.width * UNITS_PER_TILE, h: PRESS_HEIGHT_TILES * UNITS_PER_TILE };
}

/**
 * Lot 25 : le laser fixe est-il allumé à la phase `phase` de sa section ? Pure, entière : `q = (phase + décalage) mod cycle`, allumé pour `q < allumé`. Une phase
 * négative (v4+, l'affichage avant le départ) se lit dans le cycle.
 */
export function laserOn(l: Pick<Laser, "cycle" | "on" | "shift">, phase: number): boolean {
  return cycleMod(phase + l.shift, l.cycle) < l.on;
}

/** Lot 25 : la bande mortelle d'un laser fixe (unités), quand il est allumé : `LASER_THICKNESS` au milieu de ses tuiles, sur toute leur longueur. */
export function laserBox(l: Pick<Laser, "axis" | "col" | "row" | "length">): { x: number; y: number; w: number; h: number } {
  const T = UNITS_PER_TILE;
  const gap = idiv(T - LASER_THICKNESS, 2);
  return l.axis === "h" ? { x: l.col * T, y: l.row * T + gap, w: l.length * T, h: LASER_THICKNESS } : { x: l.col * T + gap, y: l.row * T, w: LASER_THICKNESS, h: l.length * T };
}

/**
 * Lot 25 : le coin haut-gauche de la première tuile du rayon d'une barre coulissante à la phase `phase` de sa section : `a` à la phase 0, `b` au demi-cycle, retour exact
 * à chaque cycle, le ralenti de `PLATFORM_EASE` aux deux extrémités (la même lecture que `platformPos`). Une phase négative se lit dans le cycle.
 */
export function laserBarPos(p: Pick<LaserBar, "cycle" | "a" | "b" | "axis">, phase: number): Point {
  const half = idiv(p.cycle, 2);
  const q = cycleMod(phase, p.cycle);
  const e = platformEase(q <= half ? q : p.cycle - q, half);
  const T = UNITS_PER_TILE;
  const x = p.a.col * T;
  const y = p.a.row * T;
  if (p.axis === "h") return { x, y: y + idiv((p.b.row - p.a.row) * T * e, PLATFORM_EASE_ONE) };
  return { x: x + idiv((p.b.col - p.a.col) * T * e, PLATFORM_EASE_ONE), y };
}

/** Lot 25 : la bande mortelle d'une barre coulissante à la phase `phase` (unités) : toujours allumée, `LASER_THICKNESS` au milieu de ses tuiles. */
export function laserBarBox(p: Pick<LaserBar, "cycle" | "a" | "b" | "axis" | "length">, phase: number): { x: number; y: number; w: number; h: number } {
  const T = UNITS_PER_TILE;
  const gap = idiv(T - LASER_THICKNESS, 2);
  const at = laserBarPos(p, phase);
  return p.axis === "h" ? { x: at.x, y: at.y + gap, w: p.length * T, h: LASER_THICKNESS } : { x: at.x + gap, y: at.y, w: LASER_THICKNESS, h: p.length * T };
}

/** Lot JC1 : les pas de vol d'un boulet qui a `reach` tuiles libres devant lui : il disparaît quand sa face avant touche le plein (`reach × tuile − BALL_SIZE` d'unités à parcourir, arrondi au pas supérieur). */
export function cannonFlight(reach: number): number {
  return idiv(reach * UNITS_PER_TILE - BALL_SIZE + BALL_SPEED - 1, BALL_SPEED);
}

/**
 * Lot JC1 : la position (pas écoulés depuis le tir) de **chaque boulet en vol** d'un canon à la phase `phase` de sa section, du plus récent au plus ancien : `q = (phase + décalage) mod cycle`,
 * un boulet d'âge `q`, un autre d'âge `q + cycle`, … tant que l'âge est sous `flight`. Pure, entière ; une phase négative (l'affichage avant le départ) se lit dans le cycle.
 */
export function cannonAges(c: Pick<Cannon, "cycle" | "shift" | "flight">, phase: number): number[] {
  const out: number[] = [];
  for (let age = cycleMod(phase + c.shift, c.cycle); age < c.flight; age += c.cycle) out.push(age);
  return out;
}

/** Lot JC1 : la boîte mortelle d'un boulet d'âge `age` (unités) : un carré de `BALL_SIZE`, au milieu de la ligne de tir, à `age × BALL_SPEED` de sa bouche. */
export function ballBox(c: Pick<Cannon, "dir" | "col" | "row">, age: number): { x: number; y: number; w: number; h: number } {
  const T = UNITS_PER_TILE;
  const half = idiv(BALL_SIZE, 2);
  const run = half + age * BALL_SPEED;
  const mid = idiv(T, 2);
  switch (c.dir) {
    case "d":
      return { x: (c.col + 1) * T + run - half, y: c.row * T + mid - half, w: BALL_SIZE, h: BALL_SIZE };
    case "g":
      return { x: c.col * T - run - half, y: c.row * T + mid - half, w: BALL_SIZE, h: BALL_SIZE };
    case "b":
      return { x: c.col * T + mid - half, y: (c.row + 1) * T + run - half, w: BALL_SIZE, h: BALL_SIZE };
    default:
      return { x: c.col * T + mid - half, y: c.row * T - run - half, w: BALL_SIZE, h: BALL_SIZE };
  }
}

/** Lot JC1 : le rectangle que balaient tous les boulets d'un canon (de sa bouche au plein d'arrivée), pour écarter d'un coup d'œil ce qui ne peut pas les toucher. */
export function cannonLane(c: Pick<Cannon, "dir" | "col" | "row" | "reach">): { x: number; y: number; w: number; h: number } {
  const T = UNITS_PER_TILE;
  const mid = idiv(T, 2);
  const half = idiv(BALL_SIZE, 2);
  const len = c.reach * T;
  switch (c.dir) {
    case "d":
      return { x: (c.col + 1) * T, y: c.row * T + mid - half, w: len, h: BALL_SIZE };
    case "g":
      return { x: c.col * T - len, y: c.row * T + mid - half, w: len, h: BALL_SIZE };
    case "b":
      return { x: c.col * T + mid - half, y: (c.row + 1) * T, w: BALL_SIZE, h: len };
    default:
      return { x: c.col * T + mid - half, y: c.row * T - len, w: BALL_SIZE, h: len };
  }
}

/** Lot JC1 : la tuile (bloc plein, sans changer) qui arrête les patrouilleurs en bas : le sol d'une patrouille. */
function isPatrolFloor(t: number): boolean {
  return t === TILE_SOLID || t === TILE_BELT_LEFT || t === TILE_BELT_RIGHT || t === TILE_ICE || t === TILE_QUICKSAND;
}

/**
 * Lot JC1 : l'aller-retour d'un patrouilleur posé dans la tuile `col,row` : de proche en proche, tant que la tuile voisine est **vide** et que le sol dessous est plein, la patrouille
 * s'étend ; elle s'arrête au bord (le sol manque) ou contre un mur (la tuile n'est pas vide). La tuile de départ elle-même doit être vide, sur un sol plein. Rend les colonnes extrêmes ou la raison du refus.
 */
/** `under` : 1 pour une patrouille au sol, −1 au plafond (lot JM3). */
export function patrolRange(grid: Pick<Level, "width" | "height" | "tiles">, col: number, row: number, under: 1 | -1 = 1): { c0: number; c1: number } | string {
  const at = (c: number, r: number): number => (c < 0 || c >= grid.width || r < 0 || r >= grid.height ? TILE_SOLID : grid.tiles[r * grid.width + c]!);
  if (at(col, row) !== TILE_EMPTY) return `la tuile (${col},${row}) du patrouilleur n'est pas vide`;
  if (!isPatrolFloor(at(col, row + under))) return `le patrouilleur (${col},${row}) n'a pas de sol plein sous lui`;
  let c0 = col;
  while (at(c0 - 1, row) === TILE_EMPTY && isPatrolFloor(at(c0 - 1, row + under))) c0--;
  let c1 = col;
  while (at(c1 + 1, row) === TILE_EMPTY && isPatrolFloor(at(c1 + 1, row + under))) c1++;
  return { c0, c1 };
}

/** Lot JC1 : la période (pas) de l'aller-retour d'un patrouilleur dont la patrouille fait `tiles` tuiles : deux fois le trajet de sa boîte (`tiles × tuile − ENEMY_SIZE`) à `ENEMY_SPEED`. Entière. */
export function enemyCycle(tiles: number): number {
  return idiv(2 * (tiles * UNITS_PER_TILE - ENEMY_SIZE), ENEMY_SPEED);
}

/** Lot JC2 : le cycle d'un scorpion : sa marche et deux arrêts d'au moins `SCORPION_STOP`, arrondi au multiple de `SCORPION_ROUND` supérieur (il se combine ainsi avec les dards et les tourbillons en une période courte). */
export function scorpionCycle(tiles: number): number {
  return idiv(enemyCycle(tiles) + 2 * SCORPION_STOP + SCORPION_ROUND - 1, SCORPION_ROUND) * SCORPION_ROUND;
}

/** Lot JC2 : la durée (pas) de chacun des deux arrêts d'un scorpion : au moins `SCORPION_STOP`. */
export function scorpionStop(p: Pick<Patroller, "c0" | "c1" | "cycle">): number {
  return idiv(p.cycle - enemyCycle(p.c1 - p.c0 + 1), 2);
}

/** Lot JC2 : depuis combien de pas un scorpion est **arrêté** à la phase `phase` de sa section (−1 : il marche, ou ce n'est pas un scorpion). */
export function scorpionStopAge(p: Pick<Patroller, "c0" | "c1" | "cycle" | "shift" | "scorpion">, phase: number): number {
  if (!p.scorpion) return -1;
  const stop = scorpionStop(p);
  const half = idiv(p.cycle - 2 * stop, 2);
  const q = cycleMod(phase + p.shift, p.cycle);
  if (q >= half && q < half + stop) return q - half;
  return q >= 2 * half + stop ? q - 2 * half - stop : -1;
}

/** Lot JC2 : le dard du scorpion est-il dressé (il tue et ne s'écrase pas) ? */
export function scorpionStinging(p: Pick<Patroller, "c0" | "c1" | "cycle" | "shift" | "scorpion">, phase: number): boolean {
  return scorpionStopAge(p, phase) >= SCORPION_WARN;
}

/** Lot JC1 : le coin haut-gauche d'un patrouilleur à la phase `phase` de sa section (unités) : triangle entre ses deux extrémités, `ENEMY_SPEED` par pas, retour exact à chaque période. Pure, entière. Lot JC2 : un scorpion s'arrête à chaque bout. */
export function enemyPos(p: Pick<Patroller, "c0" | "c1" | "row" | "cycle" | "shift" | "scorpion" | "kind" | "amp" | "ceil">, phase: number): Point {
  const T = UNITS_PER_TILE;
  const travel = (p.c1 - p.c0 + 1) * T - ENEMY_SIZE;
  let q = cycleMod(phase + p.shift, p.cycle);
  const inset = idiv(T - ENEMY_SIZE, 2);
  // Lot JM3 : volants et sauteurs ; un épineux marche comme un patrouilleur.
  if (p.kind === "pique") return { x: p.c0 * T + inset, y: p.row * T + inset + diveOffset(p.amp!, q) };
  if (p.kind === "sauteur") return { x: p.c0 * T + inset, y: p.ceil ? p.row * T + hopOffset(p.amp!, q) : (p.row + 1) * T - ENEMY_SIZE - hopOffset(p.amp!, q) };
  if (p.kind === "volant") {
    const half = idiv(p.cycle, 2);
    const x = p.c0 * T + idiv(travel * (q <= half ? q : p.cycle - q), half);
    // Deux ondulations par aller et retour.
    return { x, y: p.row * T + inset + idiv(p.amp! * T * circleWave((q * 4) % p.cycle, p.cycle).sin, 4096) };
  }
  if (p.scorpion) {
    // Le temps de marche : le temps du cycle moins les arrêts déjà passés (arrêté au bout, puis au départ).
    const stop = scorpionStop(p);
    const half = idiv(p.cycle - 2 * stop, 2);
    q = q < half ? q : q < half + stop ? half : q < 2 * half + stop ? q - stop : 0;
  }
  const s = q * ENEMY_SPEED;
  const off = s <= travel ? s : 2 * travel - s;
  return { x: p.c0 * T + off, y: p.ceil ? p.row * T : (p.row + 1) * T - ENEMY_SIZE };
}

/** Lot JC1 : la boîte d'un patrouilleur à la phase `phase` (unités) : un carré de `ENEMY_SIZE` posé sur son sol. Elle tue de côté et se laisse écraser par le dessus. Lot JC2 : le dard dressé d'un scorpion la prolonge de `SCORPION_STING` vers le haut. */
export function enemyBox(p: Pick<Patroller, "c0" | "c1" | "row" | "cycle" | "shift" | "scorpion" | "kind" | "amp" | "ceil">, phase: number): { x: number; y: number; w: number; h: number } {
  const at = enemyPos(p, phase);
  return scorpionStinging(p, phase) ? { x: at.x, y: at.y - SCORPION_STING, w: ENEMY_SIZE, h: ENEMY_SIZE + SCORPION_STING } : { x: at.x, y: at.y, w: ENEMY_SIZE, h: ENEMY_SIZE };
}

/** Lot JM3 : les tuiles (bornes comprises) que peut occuper un ennemi sur tout son cycle (règles du générateur, dessin, caméra). */
export function enemyBounds(p: Pick<Patroller, "c0" | "c1" | "row" | "kind" | "amp" | "ceil">): { c0: number; c1: number; r0: number; r1: number } {
  const a = p.amp ?? 0;
  const r0 = p.kind === "volant" || (p.kind === "sauteur" && !p.ceil) ? p.row - a : p.row;
  const r1 = p.kind === "volant" || p.kind === "pique" || (p.kind === "sauteur" && p.ceil) ? p.row + a : p.row;
  return { c0: p.c0, c1: p.c1, r0, r1 };
}

/** Lot JM3 : les âges (pas depuis le lâcher) des rochers qui roulent à la phase `phase`. */
export function boulderAges(b: Pick<Boulder, "cycle" | "shift" | "flight">, phase: number): number[] {
  return cannonAges(b, phase);
}

/** Lot JM3 : la boîte mortelle d'un rocher d'âge `age`. */
export function boulderBox(b: Pick<Boulder, "path">, age: number): { x: number; y: number; w: number; h: number } {
  return { x: b.path[2 * age]!, y: b.path[2 * age + 1]!, w: BOULDER_SIZE, h: BOULDER_SIZE };
}

/** Lot 15 : plus grand commun diviseur (entiers positifs). */
function gcd(a: number, b: number): number {
  while (b !== 0) {
    const r = a % b;
    a = b;
    b = r;
  }
  return a;
}

/**
 * Lot 15 : la **période** de la section `i` : le plus petit commun multiple des cycles de ce qui y tourne (scies mobiles, clignotants, rafales),
 * en pas (lot 20 : plateformes comprises ; lot 22 : presses ; lot 25 : lasers et barres) ; 0 si rien n'y tourne (l'horloge n'y change rien). Bornée par `MAX_PHASE` (au-delà : refusé, le générateur n'en produit pas).
 */
export function sectionPeriod(level: Level, i: number): number {
  const cycles: number[] = [];
  for (const s of level.saws) if (s.section === i && s.cycle > 0) cycles.push(s.cycle);
  const blink = level.blinkCycles[i];
  if (blink) cycles.push(blink.cycle);
  for (const w of level.winds) if (w.section === i && w.gust) cycles.push(w.gust.cycle);
  for (const q of level.platforms) if (q.section === i && isClockPlatform(q)) cycles.push(q.cycle);
  for (const q of level.presses) if (q.section === i) cycles.push(q.cycle);
  for (const q of level.lasers) if (q.section === i) cycles.push(q.cycle);
  for (const q of level.laserBars) if (q.section === i) cycles.push(q.cycle);
  for (const q of level.cannons) if (q.section === i) cycles.push(q.cycle);
  for (const q of level.patrollers) if (q.section === i) cycles.push(q.cycle);
  for (const q of level.statues) if (q.section === i) cycles.push(q.cycle);
  for (const q of level.boulders) if (q.section === i) cycles.push(q.cycle);
  for (const q of level.whirls) if (q.section === i) cycles.push(q.cycle);
  let l = 0;
  for (const c of cycles) {
    l = l === 0 ? c : idiv(l * c, gcd(l, c));
    if (l > MAX_PHASE) throw new LevelError(`Section « ${level.sections[i]!.name} » : période de plus de ${MAX_PHASE} pas`);
  }
  return l;
}

/**
 * Lot 15 : le texte d'un niveau en version 3 passé en **version 4** (une seule horloge) : la ligne `version 4` en tête du bloc annexe et la
 * phase `phases[i]` sur la ligne de la section `i` (dans l'ordre des déclarations). Le reste du texte ne change pas.
 */
export function withSingleClock(ascii: string, phases: readonly number[], version = SINGLE_CLOCK_VERSION): string {
  const lines = ascii.split("\n");
  const cut = lines.indexOf("");
  if (cut < 0) throw new LevelError("Niveau sans bloc annexe : rien à mettre à l'heure");
  let k = 0;
  const annex = lines
    .slice(cut + 1)
    .map((line) => {
      const words = line.trim().split(/\s+/);
      if (words[0] === "version") throw new LevelError("Niveau déjà versionné");
      // Lot 30 : le maintien minimal d'un niveau de la version 13 est celui de sa version : la ligne `maintien 10` (posée par l'assemblage pour jouer la preuve en version 3) n'a rien à y faire.
      if (words[0] === "maintien" && version >= MIN_HOLD_VERSION && words[1] === String(JUMP_MIN_HOLD)) return null;
      if (words[0] !== "section") return line;
      const p = phases[k++];
      if (p === undefined) throw new LevelError("Une phase par section attendue");
      return p === 0 ? line : `${line} phase ${p}`;
    })
    .filter((line): line is string => line !== null);
  if (k !== phases.length) throw new LevelError("Une phase par section attendue");
  return [...lines.slice(0, cut), "", `version ${version}`, ...annex].join("\n");
}

/** Lot JC2 : la boîte d'un tourbillon à la phase `phase` de sa section (unités) : il va et vient entre ses colonnes (triangle). Pure, entière. */
export function whirlBox(w: Pick<Whirl, "c0" | "c1" | "r0" | "r1" | "cycle" | "shift">, phase: number): { x: number; y: number; w: number; h: number } {
  const T = UNITS_PER_TILE;
  const travel = (w.c1 - w.c0 + 1 - WHIRL_WIDTH) * T;
  const half = idiv(w.cycle, 2);
  const q = cycleMod(phase + w.shift, w.cycle);
  const off = idiv(travel * (q <= half ? q : w.cycle - q), half);
  return { x: w.c0 * T + off, y: w.r0 * T, w: WHIRL_WIDTH * T, h: (w.r1 - w.r0 + 1) * T };
}

/** Lot JC2 : la boîte mortelle d'un dard d'âge `age` (unités) : un carré de `DART_SIZE` qui part à mi-hauteur de la statue et retombe en cloche. */
export function dartBox(c: Pick<Statue, "dir" | "col" | "row">, age: number): { x: number; y: number; w: number; h: number } {
  const T = UNITS_PER_TILE;
  const x0 = c.dir === "d" ? (c.col + 1) * T : c.col * T - DART_SIZE;
  const y0 = c.row * T + idiv(T - DART_SIZE, 2);
  return { x: x0 + (c.dir === "d" ? 1 : -1) * DART_SPEED * age, y: y0 - DART_LIFT * age + idiv(DART_GRAVITY * age * (age + 1), 2), w: DART_SIZE, h: DART_SIZE };
}

/** Lot JC2 : l'âge de **chaque dard en vol** d'une statue à la phase `phase` : les `DART_COUNT` dards de la salve (et ceux d'une salve d'avant encore en l'air). Pure, entière. */
export function dartAges(c: Pick<Statue, "cycle" | "shift" | "flight">, phase: number): number[] {
  const out: number[] = [];
  for (let k = 0; k < DART_COUNT; k++) for (let age = cycleMod(phase + c.shift - k * DART_GAP, c.cycle); age < c.flight; age += c.cycle) out.push(age);
  return out;
}
