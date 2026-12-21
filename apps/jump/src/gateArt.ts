import { DoubleSide, Group, Mesh, MeshBasicMaterial, PlaneGeometry } from "three";
import { type Gate, type Level } from "@cdj/jump-sim";
import { artGeometry } from "@cdj/visuels/plateformes/three";
import { Art } from "./artKit";
import { GATE_FLASH_SECONDS, GATE_LOOK } from "./graviteLook";

// Les portiques de gravité `U` (inverse : la gravité devient « vers le haut ») et `D` (rétablit) du lot JM2, **affichage seul**. Un portique est un empilement de tuiles vides (une colonne : on le traverse en courant ou en volant) :
// **deux montants et deux arcs** (le cadre crème cerné d'encre de la charte « Cartouches », `GATE_LOOK`, comme les plateformes mobiles et la voie lente), **une flèche par tuile** (vers le haut pour `U`, vers le bas pour `D` : le sens
// où le monde va tomber) sur un voile très léger (crème pour `U`, encre pour `D`). **Jamais rouge** (réservé aux dangers), jamais le jaune du personnage, pas de texte. À la traversée, le voile de la colonne **éclate** un court instant
// (`GATE_FLASH_SECONDS`, rien sans mouvement) ; **aucune secousse de caméra** (règle du lot 14). Un seul maillage pour le cadre et les flèches de tout le niveau, un voile par colonne, rien de créé en jeu ; **un niveau sans portique n'en
// dessine aucun** (`null`). Chargé à la demande avec `course-gravite.ts`.

/** Profondeur : derrière le personnage (0,2) et les dalles (0,12), au-dessus du décor et des tuiles. */
export const GATE_Z = 0.08;
const VEIL_Z = 0.075;
/** Épaisseur des montants et des arcs (cerne compris) et du cerne. */
const POST = 0.16;
const RIM = 0.035;
/** Opacité du voile au repos, selon le sens, et à son plus fort quand il éclate. */
export const VEIL = { up: 0.18, down: 0.2, flash: 0.7 } as const;

/** Une colonne de portiques de même sens (tuiles voisines d'une même colonne). */
export interface GateRun {
  col: number;
  /** Première et dernière rangée (y vers le bas). */
  row0: number;
  row1: number;
  /** Vrai pour `U` (la gravité s'inverse), faux pour `D`. */
  inverted: boolean;
}

/** Les colonnes de portiques d'un niveau, de gauche à droite puis de haut en bas. */
export function gateRuns(gates: readonly Gate[]): GateRun[] {
  const list = [...gates].sort((a, b) => a.col - b.col || a.row - b.row);
  const runs: GateRun[] = [];
  for (const g of list) {
    const last = runs[runs.length - 1];
    if (last && last.col === g.col && last.inverted === g.inverted && last.row1 === g.row - 1) last.row1 = g.row;
    else runs.push({ col: g.col, row0: g.row, row1: g.row, inverted: g.inverted });
  }
  return runs;
}

/** Un trait cerné : un rectangle d'encre et, dedans, un rectangle crème (le cadre d'un montant ou d'un arc). */
function bar(a: Art, x0: number, y0: number, x1: number, y1: number): void {
  a.rect(x0, y0, x1, y1, GATE_Z, GATE_LOOK.edge);
  a.rect(x0 + RIM, y0 + RIM, x1 - RIM, y1 - RIM, GATE_Z + 0.0005, GATE_LOOK.face);
}

/** Une flèche cernée, centrée en (cx, cy) ; `up` : vers le haut du monde. Le cerne est la même forme, plus grande. */
function arrow(a: Art, cx: number, cy: number, up: boolean): void {
  const s = up ? 1 : -1;
  const shape = (grow: number, z: number, rgb: number) => {
    // La pointe, puis la hampe.
    a.quad([cx, cy + s * (0.26 + grow * 1.2), cx - (0.22 + grow), cy - s * (0.02 + grow * 0.6), cx + (0.22 + grow), cy - s * (0.02 + grow * 0.6), cx, cy + s * (0.26 + grow * 1.2)], z, rgb);
    a.rect(cx - (0.08 + grow), Math.min(cy - s * (0.02 + grow * 0.6), cy - s * (0.24 + grow)), cx + (0.08 + grow), Math.max(cy - s * (0.02 + grow * 0.6), cy - s * (0.24 + grow)), z, rgb);
  };
  shape(0.045, GATE_Z + 0.001, GATE_LOOK.edge);
  shape(0, GATE_Z + 0.0015, GATE_LOOK.face);
}

/** Le cadre (montants, arcs) et les flèches de toutes les colonnes d'un niveau (un tampon). */
export function buildGateArt(runs: readonly GateRun[]): Art {
  const a = new Art();
  for (const r of runs) {
    const top = -r.row0;
    const bottom = -r.row1 - 1;
    bar(a, r.col, bottom, r.col + POST, top);
    bar(a, r.col + 1 - POST, bottom, r.col + 1, top);
    bar(a, r.col, top - POST, r.col + 1, top);
    bar(a, r.col, bottom, r.col + 1, bottom + POST);
    for (let row = r.row0; row <= r.row1; row++) arrow(a, r.col + 0.5, -row - 0.5, r.inverted);
  }
  return a;
}

export interface GateStats {
  /** Les colonnes de portiques et, pour chacune, l'éclat dessiné (0 : au repos, 1 : le plus fort). */
  runs: GateRun[];
  flash: number[];
}

export interface GateArt {
  readonly stats: GateStats;
  /** Le personnage vient de traverser la tuile (col, rangée) : son voile éclate à l'horloge `clock` (s). */
  flash(col: number, row: number, clock: number): void;
  update(clock: number, animate: boolean): void;
}

/** Les portiques d'un niveau ; `null` s'il n'en a pas. */
export function createGateArt(world: Group, level: Level): GateArt | null {
  if (level.gates.length === 0) return null;
  const runs = gateRuns(level.gates);
  world.add(new Mesh(artGeometry(buildGateArt(runs)), new MeshBasicMaterial({ vertexColors: true, side: DoubleSide })));
  const plane = new PlaneGeometry(1, 1);
  const veils = runs.map((r) => {
    const mat = new MeshBasicMaterial({ color: r.inverted ? GATE_LOOK.face : GATE_LOOK.edge, transparent: true, depthWrite: false, opacity: r.inverted ? VEIL.up : VEIL.down });
    const mesh = new Mesh(plane, mat);
    const h = r.row1 - r.row0 + 1;
    mesh.scale.set(1 - 2 * POST, h - 2 * POST, 1);
    mesh.position.set(r.col + 0.5, -(r.row0 + r.row1 + 1) / 2, VEIL_Z);
    world.add(mesh);
    return mat;
  });
  const flashAt = runs.map(() => -Infinity);
  const stats: GateStats = { runs, flash: runs.map(() => 0) };
  return {
    stats,
    flash(col, row, clock) {
      runs.forEach((r, i) => {
        if (r.col === col && row >= r.row0 && row <= r.row1) flashAt[i] = clock;
      });
    },
    update(clock, animate) {
      runs.forEach((r, i) => {
        const k = animate ? Math.max(0, 1 - (clock - flashAt[i]!) / GATE_FLASH_SECONDS) : 0;
        stats.flash[i] = k;
        const rest = r.inverted ? VEIL.up : VEIL.down;
        veils[i]!.opacity = rest + (VEIL.flash - rest) * k;
      });
    },
  };
}
