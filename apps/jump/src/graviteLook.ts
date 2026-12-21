import { GRAVITY_INVERTED, PLAYER_HEIGHT, PLAYER_WIDTH, TILE_GRIP, mirrorPlayer, tileAt, tileOf, type AttemptState, type Level, type PlayerState } from "@cdj/jump-sim";

// Le mur accrocheur et l'inversion de gravité vus par le jeu (lot JM2), **logique pure** et très petite (elle reste dans le premier chargement ; le dessin, lui, est à la demande :
// `gripArt.ts`, `gateArt.ts`, chargés par `course-gravite.ts` seulement pour un niveau qui en a).
//   - **Les couleurs** : celles de la charte « Cartouches » (`--dj-papier` cerné de `--dj-encre`, comme le repère de la voie lente et les plateformes mobiles) : neutres, **jamais le rouge des dangers, jamais le jaune
//     du personnage** ; un test (`murAccrocheur.test.ts`) les lit contre chaque thème.
//   - **Le personnage à l'envers** (`flipOf`, `stepFlip`, `flipScale`) : affichage seul, une valeur de 0 (à l'endroit) à 1 (la tête en bas) qui glisse en `FLIP_SECONDS`, instantanée sans mouvement.
//   - **Les yeux de la simulation** (`lookPlayers`, `gripContact`) : l'animation, les événements et la caméra lisent le personnage **dans le repère miroir** quand la gravité est inversée (là, il « tombe » comme d'habitude),
//     jamais autrement : la simulation n'est pas modifiée.

/** Couleurs du mur accrocheur : le ruban (face) et son cerne. */
export const GRIP_LOOK = { face: 0xfff6e0, edge: 0x2a1e16 } as const;
/** Couleurs d'un portique de gravité : cadre crème cerné d'encre ; la flèche à l'intérieur est de l'autre couleur (crème sur encre pour le `U`, encre sur crème pour le `D`). */
export const GATE_LOOK = { face: 0xfff6e0, edge: 0x2a1e16 } as const;
/** Durée du retournement du personnage (s) : court et doux. */
export const FLIP_SECONDS = 0.16;
/** Durée de l'éclat d'un portique qu'on vient de traverser (s). */
export const GATE_FLASH_SECONDS = 0.4;

/** La gravité de l'état est-elle inversée ? (absente : jamais) */
export const flipOf = (state: Readonly<Pick<AttemptState, "gravity">>): boolean => state.gravity === GRAVITY_INVERTED;

/** Un pas de la valeur de retournement vers `cible` (0 ou 1) ; sans mouvement, elle y est tout de suite. */
export function stepFlip(value: number, cible: number, dt: number, animate: boolean): number {
  if (!animate) return cible;
  const d = (dt / FLIP_SECONDS) * (cible > value ? 1 : -1);
  const next = value + d;
  return cible > value ? Math.min(cible, next) : Math.max(cible, next);
}

/** L'échelle verticale du personnage pour une valeur de retournement : 1 à l'endroit, −1 la tête en bas, 0 à mi-course (il se retourne comme une carte). */
export const flipScale = (value: number): number => Math.cos(Math.PI * Math.max(0, Math.min(1, value)));

/**
 * Les deux états successifs d'un joueur, **dans le repère où il tombe vers le bas** : tels quels à l'endroit, en miroir quand `cur` est à l'envers (les deux, même au pas de la bascule : c'est la même position, vue dans le repère
 * d'arrivée). Sert à l'animation (`onStep`, `motionOf`), aux événements et à l'estimation de la caméra.
 */
export function lookPlayers(level: Pick<Level, "height">, prev: Readonly<AttemptState>, cur: Readonly<AttemptState>): { prev: PlayerState; cur: PlayerState } {
  if (!flipOf(cur)) return { prev: prev.player, cur: cur.player };
  return { prev: mirrorPlayer(level, prev.player), cur: mirrorPlayer(level, cur.player) };
}

/** Le personnage d'un état dans son repère de chute (le miroir à l'envers). */
export function lookPlayer(level: Pick<Level, "height">, state: Readonly<AttemptState>): PlayerState {
  return flipOf(state) ? mirrorPlayer(level, state.player) : state.player;
}

/**
 * Le mur contre lequel le personnage est appuyé est-il un **mur accrocheur** ? Même question que la simulation (`gripWall`), posée sur le joueur **dans son repère de chute** (`player` : déjà en miroir quand `inverted`) :
 * le plein collé au bord de la boîte, du côté `side`, contient une tuile `W` sur l'une des rangées couvertes.
 */
export function gripContact(level: Pick<Level, "width" | "height" | "tiles">, player: Readonly<PlayerState>, side: number, inverted: boolean): boolean {
  if (side === 0) return false;
  const grid = { width: level.width, height: level.height, tiles: level.tiles, flip: inverted ? 1 : 0 };
  const col = side < 0 ? tileOf(player.x) - 1 : tileOf(player.x + PLAYER_WIDTH - 1) + 1;
  const r1 = tileOf(player.y + PLAYER_HEIGHT - 1);
  for (let r = tileOf(player.y); r <= r1; r++) if (tileAt(grid, col, r) === TILE_GRIP) return true;
  return false;
}
