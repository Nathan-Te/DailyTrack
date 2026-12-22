import { FX_RESET, parseTokenLu } from "./track";
import { FIGURES, buildFigure, figureByName, type Figure } from "./figures";
import type { Theme } from "./themes";
import type { Mecanique } from "./mecaniques";
import { NOMS_PLAQUES, PLAQUES_V26 } from "./themesVersion";

// Lot TM2 — **ce qui compte comme un moment de la mécanique du jour** (fichier lourd : il lit les figures). Un moment = un passage où la mécanique se joue : un obstacle animé, une plaque spéciale
// (un effet de bloc `Ed`, `Ef`, `Er`, `Ex`, ou un moteur coupé `C`), un vol au-dessus du vide, une séquence technique, une section de mur (lot TM5 : des `WL` / `WR` de suite, ou un virage `/w`). Une figure compte ses moments sur sa variante d'ordre 0
// (`momentsDeLaFigure`) ; le circuit fini les recompte sur ses figures posées (`momentsDuCircuit`).

export { PLAQUES_V26, NOMS_PLAQUES };

const caches = new Map<string, number>();

/** Les moments de la mécanique `m` que la figure `f` pose (sa variante 0, route normale, sens gauche). */
export function momentsDeLaFigure(f: Figure, m: Mecanique): number {
  const cle = `${f.name}/${m}`;
  let n = caches.get(cle);
  if (n === undefined) {
    const corps = buildFigure(f, true, "n", 0) ?? [];
    n = momentsDesBlocs(corps, m, f);
    caches.set(cle, n);
  }
  return n;
}

/** Les moments de `m` dans une suite de blocs ; `f` : la figure d'où elle vient (pour les séquences techniques, qu'une étiquette désigne). */
export function momentsDesBlocs(tokens: readonly string[], m: Mecanique, f?: Figure): number {
  let n = 0;
  let enVide = false;
  let mur = 0; // le côté du mur droit en cours (0 : aucun)
  for (const token of tokens) {
    const p = parseTokenLu(token);
    if (m === "obstacles" && p.obstacle) n++;
    else if (m === "plaques" && ((p.fx && p.fx !== FX_RESET) || p.kind === "cut")) n++;
    else if (m === "murs") {
      const cote = p.mur && !p.mur.virage ? p.mur.cote : 0;
      if (p.mur?.virage || (cote !== 0 && cote !== mur)) n++;
      mur = cote;
    } else if (m === "sauts") {
      if (p.kind === "gap" && !enVide) n++;
      enVide = p.kind === "gap";
    }
  }
  if (m === "techniques" && f?.enchainement) n = 1;
  return n;
}

/** Les moments de `m` de ces figures posées (par leur nom). */
export function momentsDuCircuit(noms: readonly string[], m: Mecanique): number {
  let n = 0;
  for (const nom of noms) {
    const f = figureByName(nom);
    if (f) n += momentsDeLaFigure(f, m);
  }
  return n;
}

const pools = new Map<string, readonly Figure[]>();

/**
 * Les figures qui mettent la mécanique `m` en valeur dans ce thème : celles de la mécanique, que le thème n'interdit pas et qu'il peut poser (`only`, `aussi`). Les figures du thème
 * dont la mécanique est une plaque viennent de `PLAQUES_V26`. Un saut ne compte que s'il n'est ni une cuve ni une plaque (la voiture fragile).
 */
export function figuresDeLaMecanique(m: Mecanique, theme: Theme, generator: number): readonly Figure[] {
  const cle = `${m}/${theme.name}/${generator}`;
  let pool = pools.get(cle);
  if (!pool) {
    const interdit = new Set(theme.figures.ban);
    const permise = (f: Figure) => !interdit.has(f.name) && (!f.since || f.since <= generator) && (!f.only || f.only.includes(theme.name) || !!theme.figures.aussi?.includes(f.name));
    const plaques = new Set(PLAQUES_V26[theme.name] ?? []);
    pool = FIGURES.filter((f) => {
      if (!permise(f) || momentsDeLaFigure(f, m) === 0) return false;
      if (m === "plaques") return plaques.has(f.name);
      if (m === "sauts") return !f.bloc && !f.cuve && !NOMS_PLAQUES.has(f.name);
      return true;
    });
    pools.set(cle, pool);
  }
  return pool;
}
