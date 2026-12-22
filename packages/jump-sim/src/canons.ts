import { circleHitsBox } from "./attempt";
import { PALIER_LENGTH, UNITS_PER_TILE } from "./constants";
import { cannonLane, enemyBounds, laserBarBox, laserBox, platformPos, pressBox, sawCenter, type Level } from "./level";

// Les règles du générateur pour les canons et les patrouilleurs (lot JC1) — ce qu'un morceau ou un niveau du jour doit tenir pour que le rythme reste lisible.
// Fonctions pures (le générateur les applique à chaque niveau v15, les tests au catalogue) :
//   1. **Dans son morceau** : la course d'un boulet (de sa bouche au premier plein) et la patrouille entière d'un ennemi restent à au moins une colonne des bords de leur section.
//   2. **Rien d'autre dans leur course** : aucune scie (sur tout son cycle), presse, plateforme mobile, rayon ni autre canon ne passe dans la ligne de tir d'un canon, et rien
//      de cela ne passe dans la patrouille d'un ennemi (la boîte qu'il balaie, un carré de `ENEMY_SIZE`) ; deux patrouilles ne se recoupent pas.
//   3. **Aucun point de passage dans leur course** : le départ `S` et les points `C` ne sont jamais sur les colonnes d'une ligne de tir ni d'une patrouille, à moins de
//      `CANNON_PALIER_ROWS` rangées de leur hauteur ; que ce point reste **sûr à toute phase** est dans `respawnProblems` (`daily.ts`) et `palierProblems` (`modules.ts`).
// Qu'un morceau soit jouable à toute phase (huit phases, attente d'au plus 12 s) est la preuve du solveur (`npm run phases:modules`), comme pour les lasers.

const T = UNITS_PER_TILE;

/** Rangées au-dessus du sol d'un point de passage où une ligne de tir ou une patrouille est « dans sa course ». */
export const CANNON_PALIER_ROWS = 3;

type Box = { x: number; y: number; w: number; h: number };
const overlaps = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

interface Course {
  kind: "canon" | "patrouilleur" | "statue" | "rocher";
  id: string;
  section: number;
  box: Box;
  c0: number;
  c1: number;
  r0: number;
  r1: number;
}

/** Toutes les courses du niveau : la ligne de tir de chaque canon (sa boîte, de la bouche au premier plein), la patrouille de chaque ennemi (sa colonne de tuiles, à sa hauteur). */
function courses(level: Level): Course[] {
  const out: Course[] = [];
  for (const c of level.cannons) {
    const box = cannonLane(c);
    out.push({ kind: "canon", id: c.id, section: c.section, box, c0: Math.floor(box.x / T), c1: Math.floor((box.x + box.w - 1) / T), r0: Math.floor(box.y / T), r1: Math.floor((box.y + box.h - 1) / T) });
  }
  for (const s of level.statues) {
    const box = s.lane;
    out.push({ kind: "statue", id: s.id, section: s.section, box, c0: Math.floor(box.x / T), c1: Math.floor((box.x + box.w - 1) / T), r0: Math.floor(box.y / T), r1: Math.floor((box.y + box.h - 1) / T) });
  }
  // Lot JM3 : un volant et un sauteur balaient plus d'une rangée (`enemyBounds`) ; un rocher, toute sa course.
  for (const b of level.boulders) {
    const box = b.lane;
    out.push({ kind: "rocher", id: b.id, section: b.section, box, c0: Math.floor(box.x / T), c1: Math.floor((box.x + box.w - 1) / T), r0: Math.floor(box.y / T), r1: Math.floor((box.y + box.h - 1) / T) });
  }
  for (const e of level.patrollers) {
    const at = enemyBounds(e);
    const box = { x: at.c0 * T, y: at.r0 * T, w: (at.c1 - at.c0 + 1) * T, h: (at.r1 - at.r0 + 1) * T };
    out.push({ kind: "patrouilleur", id: e.id, section: e.section, box, ...at });
  }
  return out;
}

/** Ce qui ne va pas dans les canons et les patrouilleurs d'un niveau (vide : conformes). */
export function cannonProblems(level: Level): string[] {
  const out: string[] = [];
  if (level.cannons.length === 0 && level.patrollers.length === 0 && level.statues.length === 0 && level.boulders.length === 0) return out;
  const all = courses(level);
  for (const c of all) {
    const where = `${c.kind} ${c.id}`;
    const sec = level.sections[c.section]!;
    // 1. Dans son morceau.
    if (c.c0 < sec.c0 + 1 || c.c1 > sec.c1 - 1) out.push(`${where} : sa course (colonnes ${c.c0}-${c.c1}) sort de la section ${sec.name} (${sec.c0 + 1}-${sec.c1 - 1} permis)`);
    // 2. Rien d'autre dans sa course.
    for (const saw of level.saws) {
      const steps = saw.cycle === 0 ? 1 : saw.cycle;
      for (let t = 0; t < steps; t++) {
        const s = sawCenter(saw, t);
        if (circleHitsBox(s.x, s.y, saw.radius, c.box)) {
          out.push(`${where} : la scie ${saw.id} passe dans sa course (pas ${t} de son cycle)`);
          break;
        }
      }
    }
    for (const q of level.presses) {
      if (overlaps(c.box, { x: q.col * T, y: q.row * T, w: q.width * T, h: (q.travel + 2) * T })) out.push(`${where} : la course de la presse ${q.id} recoupe la sienne`);
    }
    // Lot JM3 : un rocher ne roule jamais sur une plateforme mobile : la règle refuse qu'une plateforme passe dans sa course (comme dans celle d'un canon).
    for (const q of level.platforms) {
      for (let t = 0; t < q.cycle; t++) {
        const at = platformPos(q, t);
        if (overlaps(c.box, { x: at.x, y: at.y, w: q.width * T, h: T })) {
          out.push(`${where} : la plateforme ${q.id} passe dans sa course (pas ${t} de son cycle)`);
          break;
        }
      }
    }
    for (const l of level.lasers) if (overlaps(c.box, laserBox(l))) out.push(`${where} : le laser ${l.id} passe dans sa course`);
    for (const b of level.laserBars) {
      for (let t = 0; t < b.cycle; t++) {
        if (overlaps(c.box, laserBarBox(b, t))) {
          out.push(`${where} : la barre ${b.id} passe dans sa course (pas ${t} de son cycle)`);
          break;
        }
      }
    }
    for (const o of all) {
      // Un boulet ne touche pas un patrouilleur (ils se croisent sans effet) : seules deux courses de même nature ne se recoupent pas.
      if (o.kind !== c.kind || o.id === c.id) continue;
      if (overlaps(c.box, o.box) && o.id < c.id) out.push(`${where} : sa course recoupe celle de ${o.kind} ${o.id}`);
    }
    // 3. Pas de point de passage dans sa course.
    for (const [name, cell] of [["départ", level.start] as const, ...level.checkpoints.map((p, i) => [`point ${i + 1}`, p] as const)]) {
      if (cell.col <= c.c1 && cell.col + PALIER_LENGTH - 1 >= c.c0 && c.r1 >= cell.row - CANNON_PALIER_ROWS && c.r0 <= cell.row + 1) out.push(`${where} : le ${name} (${cell.col},${cell.row}) est dans sa course`);
    }
  }
  return out;
}
