import { describe, expect, it } from "vitest";
import {
  FAST_APPROACH,
  GENERATOR_BEFORE_34,
  PREMIER_JOUR,
  parseDay,
  formatDay,
  GENERATOR_GRAMMAIRE,
  GENERATOR_PLAQUES,
  TENTATIVES_24,
  GENERATOR_VERSION,
  TENTATIVES_26,
  auteurMaxMs,
  MAX_BRAKING_ADD,
  SIGNATURE_FIGURE,
  TRAP_SLACK,
  approachAfter,
  bestPilotRun,
  brakingDeficit,
  composeFigures,
  dailyCircuit,
  dailyTrackId,
  generatorVersionOf,
  humanRun,
  isCurve,
  parseToken,
  salonCircuit,
  secureBraking,
  themeByName,
  turnReports,
  type DailyCircuit,
} from "../src/index";
import { JOUR_V16, jourAbsentDuRegistre } from "./helpers/versions";

// Lot 34 — freinage possible après un boost. Règles du générateur v16 (à partir du 28/10/2026), chacune comptée ici et mesurée par
// `npm run measure:generator` (section 3 : virages-pièges et contacts du pilote « humain correct », v15 contre v16 ; README du lot).

/** Recompose la tentative `attempt` d'un jour comme `generateCircuit` : v26 ; au-delà de `TENTATIVES_26`, la v25 ; au-delà de `TENTATIVES_24` de celle-ci, la v23. */
function recompose(day: number, attempt: number, theme: ReturnType<typeof themeByName> & object) {
  if (attempt < TENTATIVES_26) return composeFigures(day, attempt, theme, 0);
  const interne = attempt - TENTATIVES_26;
  return interne < TENTATIVES_24 ? composeFigures(day, interne, theme, 0, GENERATOR_PLAQUES) : composeFigures(day, interne - TENTATIVES_24, theme, 0, GENERATOR_GRAMMAIRE);
}
const AFTER = Array.from({ length: 24 }, (_, i) => JOUR_V16 + 4 + i * 5);
const circuits = new Map<number, DailyCircuit>();
const circuit = (day: number) => {
  let c = circuits.get(day);
  if (!c) circuits.set(day, (c = dailyCircuit(day)));
  return c;
};

describe("la version du générateur d'un jour (lot 34, registre du lot R11)", () => {
  it("un jour du registre garde sa version (v15 jusqu'au 27/10/2026), un jour absent et le Salon prennent la dernière, une version imposée change l'identifiant", () => {
    expect(GENERATOR_BEFORE_34).toBe(15);
    expect(GENERATOR_VERSION).toBe(27); // lot TM5 (Track) : les murs dans le circuit du jour ; lot TM2 (Track) : les obstacles animés et la mécanique du jour ; lot TM1 (Track) : les plaques spéciales (glissante, rebond, fin d'effet verte) et leurs figures ; lot TC1 (Track) : les séquences techniques, les transitions courtes, le plafond des sauts longs, les nouveaux poids des rythmes ; lot 57b (Track) : les sauts et les transitions de la grammaire du lot 57 ; lot 58 (Track) : les familles de blocs nouveaux (effets, route bombée, 45°, tube de glace, mur roulable) ; lot V2 (Track) : rythmes, fiches de biomes, motif « boost → longue ligne droite → virage serré » plafonné ; lot V1 (plateforme) : le sac de thèmes (les circuits de la v19 ne changent que par leur thème) ; lot G1 : la v19 a les circuits de la v18 (identité des thèmes, lot 49), seules les médailles changent ; la v16 et la v17 ne restent dans le code que pour les jours que le registre leur donnerait
    expect(generatorVersionOf(PREMIER_JOUR)).toBe(15);
    expect(generatorVersionOf(parseDay("2026-10-26")!)).toBe(15);
    expect(dailyTrackId(parseDay("2026-10-26")!)).toBe("jour-2026-10-26-g15");
    // Absent du registre : la dernière version (la mise en production écrira ces jours-là, avec le code alors en production, jusqu'à la veille de sa bascule).
    const absent = jourAbsentDuRegistre();
    expect(generatorVersionOf(absent)).toBe(GENERATOR_VERSION);
    expect(dailyTrackId(absent)).toBe(`jour-${formatDay(absent)}-g${GENERATOR_VERSION}`);
    expect(dailyTrackId(JOUR_V16, "ville", 2, 16)).toBe("jour-2026-10-28-g16-v2-ville");
    expect(salonCircuit(2_946_000).id).toBe(`salon-2946000-g${GENERATOR_VERSION}`);
  });

  it("un jour du registre rejoue son circuit v15 même si l'on impose la dernière version (sinon ce ne serait pas le même jour)", () => {
    const day = parseDay("2026-10-24")!;
    const old = dailyCircuit(day);
    expect(old.track.id).toBe(dailyTrackId(day));
    expect(old.track.id.endsWith("-g15")).toBe(true);
    // La v16 sur cette date serait un autre circuit, sous un autre identifiant : jamais servi pour ce jour.
    expect(dailyCircuit(day, 0, null, 16).track.id.endsWith("-g16")).toBe(true);
  }, 30_000);
});

describe("modèle de freinage (braking.ts)", () => {
  it("un serré derrière un super turbo et cinq droites ne se freine pas ; derrière trois droites ordinaires, si", () => {
    expect(brakingDeficit(approachAfter(["S", "T", "S", "S", "S", "S", "S"]), "L")).toBeGreaterThan(0);
    expect(brakingDeficit(approachAfter(["S", "P", "S", "S", "S"]), "R")).toBeGreaterThan(0);
    expect(brakingDeficit(approachAfter(["S", "S", "S"]), "L")).toBeLessThanOrEqual(0);
    // Un virage abordé à sa vitesse (deux virages enchaînés) n'est pas un freinage.
    expect(brakingDeficit(approachAfter(["S", "L2"]), "R2")).toBe(-Infinity);
  });

  it("la distance se calcule à partir de la vitesse : plus de droites derrière un super turbo que derrière une plaque", () => {
    const fix = (before: string[], turn: string) => secureBraking(before, ["S", turn, "S"], { escape: false, allowTrap: false })!;
    // Un enchaînement technique sous la pointe du plat n'est pas touché (l'intention de la figure).
    expect(secureBraking(["S", "S", "L2"], ["R", "S"], { escape: false, allowTrap: false })!.added).toBe(0);
    const turbo = fix(["S", "T", "S", "S", "S", "S"], "L");
    const pad = fix(["S", "P", "S", "S"], "L");
    expect(turbo.added).toBeGreaterThan(pad.added);
    expect(pad.added).toBeGreaterThan(0);
    for (const f of [turbo, pad]) {
      const at = f.tokens.indexOf("L");
      expect(brakingDeficit(approachAfter([...(f === turbo ? ["S", "T", "S", "S", "S", "S"] : ["S", "P", "S", "S"]), ...f.tokens.slice(0, at)]), "L")).toBeLessThanOrEqual(0);
    }
  });

  it("le seul virage-piège permis est gardé tel quel ; au-delà de MAX_BRAKING_ADD droites, la variante est refusée", () => {
    const kept = secureBraking(["S", "T", "S", "S", "S", "S"], ["S", "L", "S"], { escape: false, allowTrap: true })!;
    expect(kept.kept).toBe(1);
    expect(kept.added).toBe(0);
    expect(kept.tokens).toEqual(["S", "L", "S"]);
    // Un serré sur la glace juste derrière un super turbo : trop loin du compte.
    expect(secureBraking(["S", "T"], ["L/g", "S"], { escape: false, allowTrap: false })).toBeNull();
    expect(MAX_BRAKING_ADD).toBe(4);
  });

  it("un virage abordé vite reçoit le bas-côté du thème (lui et le bloc qui le suit), jamais un virage relevé", () => {
    const f = secureBraking(["S", "P", "S", "S", "S", "S", "S"], ["S", "L2", "S", "R2/b", "S"], { escape: true, allowTrap: false })!;
    expect(f.escapes).toEqual([1, 2]);
  });
});

describe("générateur v16 : la règle tient sur les circuits du jour d'après la bascule", () => {
  it("chaque virage abordé vite (hors cuve) se freine à temps (modèle statique), sauf au plus un, dans le passage signature ou en Ville", () => {
    for (const day of AFTER) {
      const c = circuit(day);
      const theme = themeByName(c.theme)!;
      const tokens = c.spec.split(" ");
      const traps: number[] = [];
      for (let i = 1; i < tokens.length; i++) {
        const p = parseToken(tokens[i]!);
        if (!isCurve(p.kind) || p.cuve) continue;
        const a = approachAfter(tokens.slice(0, i));
        if ((a.boosted || Math.max(a.peak, a.v) > FAST_APPROACH) && brakingDeficit(a, tokens[i]!) > 0) traps.push(i);
      }
      expect(traps.length, c.spec).toBeLessThanOrEqual(1);
      for (const i of traps) {
        const owner = c.figures.find((f) => i >= f.from && i < f.to)?.name;
        expect(theme.name === "ville" || owner === SIGNATURE_FIGURE[theme.signature], `${c.date} ${c.theme} : ${owner}`).toBe(true);
      }
      // Lot TM2 : une tentative au-delà de `TENTATIVES_26` est celle du repli, qui reprend la recherche de la v25 (numérotée depuis zéro, avec son propre repli sur la v23).
      const braking = recompose(day, c.attempt, theme)!.braking;
      expect(braking.kept).toBeLessThanOrEqual(1);
    }
  }, 120_000);

  it("les virages abordés vite ont le bas-côté du thème quand il en a un (ni vide, ni Ville) et qu'ils ne sont pas relevés", () => {
    let fast = 0;
    for (const day of AFTER) {
      const c = circuit(day);
      const theme = themeByName(c.theme)!;
      if (theme.shoulder.kind === "void" || theme.shoulder.share === 0) continue;
      const tokens = c.spec.split(" ");
      for (let i = 1; i < tokens.length - 1; i++) {
        const b = c.track.blocks[i]!;
        if (!isCurve(b.kind) || b.cuve || b.banked || b.open || b.ramp || b.mur) continue; // lot 57b : un virage-tremplin (`/k`) garde ses rebords, comme la rampe `K` ; lot TM5 : un virage-mur (`/w`) est un ruban, sans sol à côté
        const a = approachAfter(tokens.slice(0, i));
        if (!(brakingDeficit(a, tokens[i]!) > -Infinity && (a.boosted || Math.max(a.peak, a.v) > FAST_APPROACH))) continue;
        if (c.track.blocks[i - 1]!.kind === "gap") continue;
        fast++;
        expect(b.shoulder, `${c.date} ${c.theme} bloc ${i} : ${tokens[i]}`).not.toBeNull();
      }
    }
    expect(fast).toBeGreaterThan(10);
  }, 120_000);

  it("mesure dynamique : au plus un virage-piège par circuit, et le pilote « humain correct » touche moins les murs qu'en v15", () => {
    const sample = AFTER.slice(0, 8);
    let before = 0;
    let after = 0;
    for (const day of sample) {
      const c = circuit(day);
      const run = bestPilotRun(c.track)!;
      const reports = turnReports(c.track, run);
      expect(reports.filter((r) => r.trap).length, c.spec).toBeLessThanOrEqual(1);
      for (const r of reports.filter((t) => t.trap)) expect(r.slack).toBeLessThan(TRAP_SLACK);
      after += humanRun(c.track, run).contacts;
      const old = dailyCircuit(day, 0, null, 15);
      before += humanRun(old.track, bestPilotRun(old.track)!).contacts;
    }
    // Mesuré sur 156 circuits (README) : 2,36 → 0,49 contacts par circuit. Ici, sur 8 dates : au moins deux fois moins.
    expect(after * 2).toBeLessThanOrEqual(before);
  }, 240_000);

  it("temps de l'auteur toujours dans la fenêtre 30–40 s", () => {
    for (const day of AFTER) {
      const c = circuit(day);
      expect(c.fallback).toBe(false);
      expect(c.authorMs).toBeGreaterThanOrEqual(30_000);
      expect(c.authorMs).toBeLessThanOrEqual(auteurMaxMs(day)); // 44 s un jour à mécanique (v26)
    }
  }, 120_000);
});
