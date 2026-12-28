import { boitesE, PIECE_KINDS } from "@cdj/tower-sim";
import { melanger } from "@cdj/visuels/blocs";
import { formeDe, PIECES_JOUETS, teintesDe } from "@cdj/visuels/jouets";
import { describe, expect, it } from "vitest";
import { contraste, deltaE, plusProches, VUES_TESTEES } from "../../../packages/visuels/test/_couleurs";
import { AMBIANCES, VOILE_MAX } from "../src/jouets/ambiances";

// Lot DA3 — Tower en blocs jouets : la forme dessinée est celle de la physique, et les pièces se lisent dans les six thèmes, daltonisme compris. Seuils : sous les valeurs mesurées (README du lot), pas au-delà.
const THEMES = Object.keys(PIECES_JOUETS) as (keyof typeof PIECES_JOUETS)[];
/** Ce qui passe derrière une pièce : le ciel du décor (les six), ses grandes surfaces lointaines, et le ciel tout en haut d'une grande tour (lot DA7 : le voile à son maximum). */
const CIELS: Record<string, string[]> = Object.fromEntries(THEMES.map((t) => {
  const a = AMBIANCES[t];
  return [t, [...a.ciel, ...a.lointain, ...a.ciel.map((c) => melanger(c, a.haut, VOILE_MAX))]];
}));

describe("la forme dessinée est la forme physique", () => {
  it("pour les sept pièces, leurs quatre quarts de tour et les trois tailles : même aire, mêmes bords que les boîtes du moteur", () => {
    for (const kind of PIECE_KINDS) for (let rot = 0; rot < 4; rot++) for (const taille of ["petite", "normale", "geante"] as const) {
      const bs = boitesE(kind, rot, taille);
      const f = formeDe(bs);
      const aireBoites = bs.reduce((s, b) => s + (b.hw * b.hh * 4) / 64, 0);
      const aireForme = f.boucles.reduce((s, c) => s + c.reduce((a, p, i) => a + p.x * c[(i + 1) % c.length]!.y - c[(i + 1) % c.length]!.x * p.y, 0) / 2, 0);
      const nom = `${kind} ${rot} ${taille}`;
      expect(aireForme, nom).toBeCloseTo(aireBoites, 3);
      expect(f.x0, nom).toBeCloseTo(Math.min(...bs.map((b) => (b.cx - b.hw) / 8)), 3);
      expect(f.x1, nom).toBeCloseTo(Math.max(...bs.map((b) => (b.cx + b.hw) / 8)), 3);
      expect(f.y0, nom).toBeCloseTo(Math.min(...bs.map((b) => (b.cy - b.hh) / 8)), 3);
      expect(f.y1, nom).toBeCloseTo(Math.max(...bs.map((b) => (b.cy + b.hh) / 8)), 3);
    }
  });
});

describe.each(THEMES)("lisibilité — %s", (theme) => {
  const couleurs = Object.values(PIECES_JOUETS[theme]);
  it("deux familles voisines se distinguent, aussi pour un daltonien", () => {
    for (const v of VUES_TESTEES) {
      const p = plusProches(couleurs, v);
      expect(p.d, `${v} : ${p.paire}`).toBeGreaterThanOrEqual(v === "normal" ? 28 : 11);
    }
  });
  it("chaque pièce se détache du ciel : par sa couleur, et par son bord sombre ou sa lumière", () => {
    for (const ciel of CIELS[theme]!) for (const c of couleurs) {
      // Le plus juste : le bleu sur le haut du ciel du port (ΔE 17), que son bord sombre détache (contraste ≥ 2).
      expect(deltaE(c, ciel), `${c} sur ${ciel}`).toBeGreaterThanOrEqual(15);
      expect(Math.max(contraste(c, ciel), contraste(teintesDe(c).bord, ciel)), `bord de ${c} sur ${ciel}`).toBeGreaterThanOrEqual(1.5);
    }
  });
  it("à toutes les altitudes, la couleur d'une pièce reste distincte du ciel qui change", () => {
    const a = AMBIANCES[theme];
    for (let k = 0; k <= VOILE_MAX; k += 0.05) for (const ciel of a.ciel) for (const c of couleurs) expect(deltaE(c, melanger(ciel, a.haut, k)), `${c}, voile ${k.toFixed(2)}`).toBeGreaterThanOrEqual(15);
  });
  it("deux pièces de même couleur côte à côte gardent un bord visible", () => {
    for (const c of couleurs) expect(deltaE(c, teintesDe(c).bord), c).toBeGreaterThanOrEqual(15);
  });
});
