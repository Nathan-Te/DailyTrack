import { DoubleSide, Group, Mesh, MeshBasicMaterial } from "three";
import { TILE_GRIP, isSolidTile, type Level } from "@cdj/jump-sim";
import { artGeometry } from "@cdj/visuels/plateformes/three";
import { Art } from "./artKit";
import { GRIP_LOOK } from "./graviteLook";

// Le mur accrocheur `W` (lot JM2), **affichage seul** : un bloc plein comme un autre pour l'auto-tuilage (ses voisins se raccordent, `isMatterTile`), dont **chaque flanc ouvert porte un ruban** : un cerne d'encre, un ruban crème et des
// hachures obliques d'encre (le ruban d'une raquette, qui ne ressemble ni à une dalle, ni à un pic, ni à une scie). Couleurs neutres de la charte « Cartouches » (`--dj-papier` cerné de `--dj-encre`, `GRIP_LOOK`) :
// **jamais le rouge des dangers, jamais le jaune du personnage**. Les hachures sont calées sur la rangée (elles se prolongent d'une tuile à l'autre : un mur marqué fait un seul ruban), le ruban ne déborde jamais de sa tuile.
// Un seul tampon pour tout le niveau, un seul maillage, rien de créé en jeu. **Un niveau sans `W` n'en dessine aucun** (`null`) : son dessin est octet pour octet celui d'avant (`test/dessinFige.test.ts`).
// Dessiné en superposition des tuiles du thème (`packages/visuels` est une zone partagée : on n'y touche pas) ; chargé à la demande avec `course-gravite.ts`.

/** Profondeur du ruban : au-dessus des tuiles (garniture comprise, ≤ 0,006), sous tout ce qui bouge. */
export const GRIP_Z = 0.03;
/** Largeur du ruban (tuiles, le cerne compris) et du cerne ; la part de la tuile qu'il couvre est faible : le thème reste lisible. */
export const GRIP_WIDTH = 0.26;
const RIM = 0.05;
/** Pas des hachures (tuiles) : un demi-tour de la tuile, calé sur la rangée. */
const HATCH = 0.5;

/** Une tuile `W` du niveau, avec ses deux flancs (gauche, droit) ouverts ou non. */
export interface GripTile {
  col: number;
  row: number;
  left: boolean;
  right: boolean;
}

/** Les tuiles `W` d'un niveau et celles de leurs faces qui touchent un vide (une face qui touche un plein n'est pas un mur où s'accrocher). */
export function gripTiles(level: Pick<Level, "width" | "height" | "tiles">): GripTile[] {
  const out: GripTile[] = [];
  const open = (col: number, row: number) => col >= 0 && col < level.width && !isSolidTile(level.tiles[row * level.width + col]!);
  for (let row = 0; row < level.height; row++) {
    for (let col = 0; col < level.width; col++) {
      if (level.tiles[row * level.width + col] !== TILE_GRIP) continue;
      out.push({ col, row, left: open(col - 1, row), right: open(col + 1, row) });
    }
  }
  return out;
}

/** Le ruban d'un flanc (`side` : −1 gauche, 1 droite) d'une tuile, dans le tampon. Coordonnées du monde (y vers le haut). */
function ribbon(a: Art, col: number, row: number, side: number): void {
  const y0 = -row - 1;
  const y1 = -row;
  // Le bord libre de la tuile et l'intérieur du ruban.
  const edge = side < 0 ? col : col + 1;
  const toward = -side; // le ruban est dans la tuile : il part du bord libre et va vers l'intérieur
  const x0 = edge;
  const x1 = x0 + toward * GRIP_WIDTH;
  a.rect(Math.min(x0, x1), y0, Math.max(x0, x1), y1, GRIP_Z, GRIP_LOOK.edge);
  const f0 = x0 + toward * RIM;
  const f1 = x1 - toward * RIM;
  a.rect(Math.min(f0, f1), y0, Math.max(f0, f1), y1, GRIP_Z + 0.0005, GRIP_LOOK.face);
  // Les hachures obliques d'encre : deux par tuile, calées sur la rangée (le ruban se prolonge d'une tuile à l'autre).
  const w = Math.abs(f1 - f0);
  const lo = Math.min(f0, f1);
  for (let k = 0; k < 1 / HATCH; k++) {
    const yb = y0 + k * HATCH;
    // Un parallélogramme de trait 0,09, qui monte de gauche à droite dans le ruban.
    const t = 0.09;
    a.quad([lo, yb, lo + w, yb + 0.2, lo + w, yb + 0.2 + t, lo, yb + t], GRIP_Z + 0.001, GRIP_LOOK.edge);
  }
}

/** Le dessin de tous les rubans d'un niveau (un tampon). Vide : aucun triangle. */
export function buildGripArt(level: Pick<Level, "width" | "height" | "tiles">): Art {
  const a = new Art();
  for (const t of gripTiles(level)) {
    if (t.left) ribbon(a, t.col, t.row, -1);
    if (t.right) ribbon(a, t.col, t.row, 1);
  }
  return a;
}

export interface GripStats {
  /** Les tuiles marquées et les triangles dessinés. */
  tiles: number;
  ribbons: number;
  triangles: number;
}

export interface GripArt {
  readonly stats: GripStats;
}

/** Le mur accrocheur d'un niveau ; `null` s'il n'en a pas (rien n'est créé). */
export function createGripArt(world: Group, level: Level): GripArt | null {
  const tiles = gripTiles(level);
  if (tiles.length === 0) return null;
  const art = buildGripArt(level);
  const mesh = new Mesh(artGeometry(art), new MeshBasicMaterial({ vertexColors: true, side: DoubleSide }));
  world.add(mesh);
  return { stats: { tiles: tiles.length, ribbons: tiles.reduce((n, t) => n + (t.left ? 1 : 0) + (t.right ? 1 : 0), 0), triangles: art.triangles } };
}
