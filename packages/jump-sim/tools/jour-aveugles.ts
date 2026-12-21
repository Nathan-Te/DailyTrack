import { daysFromCivil } from "@cdj/core";
import { calendrierDuCodePartout } from "../src/bascules";
import { dailyLevel } from "../src/daily";
import { MECHANIC_THEMES } from "../src/themes";
import { parcourir, sautsAveugles, type Course, type ModeCamera } from "./relecture-mesures";

// Lot JCG11 — `npm run jour:aveugles -w @cdj/jump-sim -- --jours 400 --themes foret,usine` (**hors CI**) : la part des sauts à l'aveugle dans les **niveaux du jour**, avant (l'ancienne caméra : suivi seul) et après (la caméra qui anticipe
// d'après la grille, `vueGeometrie.ts`), sur `--jours` niveaux de chaque thème (jours à partir du 05/01/2027, thème forcé). Trois critères : à l'instant du décollage (`0`, celui de JCG10), 0,25 s (`30` pas) et 0,5 s (`60`) après :
// la caméra du niveau du jour ne connaît pas l'intention du joueur, elle ne peut cadrer l'arrivée qu'une fois qu'il est parti. Confort : part du temps où l'image est élargie. Aucune écriture.
calendrierDuCodePartout();
const args = process.argv.slice(2);
const opt = (n: string, d: string) => {
  const i = args.indexOf(`--${n}`);
  return i >= 0 ? (args[i + 1] ?? d) : d;
};
const themes = opt("themes", MECHANIC_THEMES.join(",")).split(",");
const jours = Number(opt("jours", "400"));
const DELAIS = [0, 30, 60];
const MODES: ModeCamera[] = ["ancienne", "geometrie"];

interface Bilan {
  niveaux: number;
  /** Par délai : niveaux avec au moins un saut à l'aveugle, sauts. */
  avec: number[];
  sauts: number[];
  /** Pas comptés, et part de ceux où l'image est élargie de plus de 1,2, 1,5 et 2 ; élargissement maximal. */
  pas: number;
  z12: number;
  z15: number;
  z2: number;
  zmax: number;
  /** Retouche JM1 (2) : les élargissements qui commencent (l'image passe de moins de 1,1 à plus de 1,2) : le « pompage » que le joueur ressent. */
  debuts: number;
}
const vide = (): Bilan => ({ niveaux: 0, avec: DELAIS.map(() => 0), sauts: DELAIS.map(() => 0), pas: 0, z12: 0, z15: 0, z2: 0, zmax: 0, debuts: 0 });
const note = (b: Bilan, level: Parameters<typeof sautsAveugles>[0], c: Course): void => {
  b.niveaux++;
  DELAIS.forEach((d, i) => {
    const n = sautsAveugles(level, c, d).length;
    if (n) b.avec[i]!++;
    b.sauts[i]! += n;
  });
  let large = false;
  for (const cam of c.cameras) {
    b.pas++;
    if (!large && cam.zoom > 1.2) (large = true), b.debuts++;
    else if (large && cam.zoom < 1.1) large = false;
    if (cam.zoom > 1.2) b.z12++;
    if (cam.zoom > 1.5) b.z15++;
    if (cam.zoom > 2) b.z2++;
    if (cam.zoom > b.zmax) b.zmax = cam.zoom;
  }
};
const pc = (a: number, b: number): string => `${((100 * a) / Math.max(1, b)).toFixed(a / b < 0.1 ? 1 : 0)} %`;

const total = new Map<ModeCamera, Bilan>(MODES.map((m) => [m, vide()]));
for (const th of themes) {
  const bilans = new Map<ModeCamera, Bilan>(MODES.map((m) => [m, vide()]));
  const t0 = Date.now();
  for (let i = 0; i < jours; i++) {
    const d = dailyLevel(daysFromCivil(2027, 1, 5) + i, th as never);
    for (const m of MODES) {
      const c = parcourir(d.level, d.replay, m);
      note(bilans.get(m)!, d.level, c);
      note(total.get(m)!, d.level, c);
    }
  }
  console.log(`\n${th} (${jours} niveaux, ${((Date.now() - t0) / 1000).toFixed(0)} s)`);
  for (const m of MODES) print(m, bilans.get(m)!);
}
if (themes.length > 1) {
  console.log("\ntous les thèmes");
  for (const m of MODES) print(m, total.get(m)!);
}

function print(m: ModeCamera, b: Bilan): void {
  const sauts = DELAIS.map((d, i) => `${d / 120} s : ${b.sauts[i]} (${b.avec[i]} niveaux, ${pc(b.avec[i]!, b.niveaux)})`).join(" · ");
  console.log(`  ${m === "ancienne" ? "avant " : "après"} sauts à l'aveugle après ${sauts} — image élargie > 1,2 : ${pc(b.z12, b.pas)}, > 1,5 : ${pc(b.z15, b.pas)}, > 2 : ${pc(b.z2, b.pas)}, max ${b.zmax.toFixed(2)} — élargissements : ${(b.debuts / Math.max(1, b.pas / 7200)).toFixed(1)} par minute de jeu`);
}
