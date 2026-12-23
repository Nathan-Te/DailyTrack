import { describe, expect, it } from "vitest";
import {
  AUTHOR_MAX_MS,
  AUTHOR_MIN_MS,
  CAMPAGNE_SEED_BASE,
  CIRCUITS_PAR_COUPE,
  COUPES,
  FORMAT_JOUR,
  REGISTRE_CAMPAGNE,
  SALON_SEED_BASE,
  THEME_NAMES,
  campagneTrackId,
  circuitCampagne,
  dailyTrackId,
  limites,
  lirePlace,
  nomCircuitCampagne,
  placeSuivante,
  themeOccurrence,
} from "../src/index";

// Lot TCG4 — la forme du registre de la campagne (`campagne-track.json`) et ses petites fonctions. La reconstruction des 50 circuits : `campagne-a` … `campagne-e`.

const tous = REGISTRE_CAMPAGNE.coupes.flatMap((c) => c.circuits);

describe("registre de la campagne", () => {
  it("10 coupes de 5 circuits, un thème différent par coupe", () => {
    expect(REGISTRE_CAMPAGNE.format).toBe(1);
    expect(REGISTRE_CAMPAGNE.coupes).toHaveLength(COUPES);
    for (const c of REGISTRE_CAMPAGNE.coupes) expect(c.circuits).toHaveLength(CIRCUITS_PAR_COUPE);
    expect(new Set(REGISTRE_CAMPAGNE.coupes.map((c) => c.theme)).size).toBe(COUPES);
    for (const c of REGISTRE_CAMPAGNE.coupes) expect(THEME_NAMES).toContain(c.theme);
  });

  it("des graines hors des jours et du Salon, toutes différentes", () => {
    const graines = tous.map((e) => e.graine);
    expect(new Set(graines).size).toBe(graines.length);
    for (const g of graines) {
      expect(g).toBeGreaterThanOrEqual(CAMPAGNE_SEED_BASE);
      expect(g).toBeLessThan(SALON_SEED_BASE);
    }
    // Le générateur compte une graine de la campagne comme le Salon : son numéro, sans parcourir les jours.
    expect(themeOccurrence(CAMPAGNE_SEED_BASE + 15, "campagne")).toBe(15);
  });

  it("la difficulté monte : coupe 1 courte, coupe 10 longue, et dans chaque coupe du circuit 1 au circuit 5", () => {
    const premier = circuitCampagne({ coupe: 0, circuit: 0 })!;
    expect(premier.pilote).toBeGreaterThanOrEqual(25_000);
    expect(premier.pilote).toBeLessThanOrEqual(35_000);
    for (const e of REGISTRE_CAMPAGNE.coupes[COUPES - 1]!.circuits) {
      expect(e.pilote).toBeGreaterThanOrEqual(50_000);
      expect(e.pilote).toBeLessThanOrEqual(e.spec ? 90_000 : 75_000); // 70 s de format, plus la mécanique ; un circuit à looping (posé à la main) est plus long
    }
    for (const c of REGISTRE_CAMPAGNE.coupes) {
      const d = c.circuits.map((e) => e.mesure.difficulte);
      for (let i = 1; i < d.length; i++) expect(d[i]).toBeGreaterThan(d[i - 1]!);
    }
    // Une coupe est plus longue que la précédente (format) et plus difficile en moyenne.
    const moyenne = (c: number) => REGISTRE_CAMPAGNE.coupes[c]!.circuits.reduce((s, e) => s + e.mesure.difficulte, 0) / CIRCUITS_PAR_COUPE;
    for (let c = 1; c < COUPES; c++) {
      expect(REGISTRE_CAMPAGNE.coupes[c]!.circuits[0]!.echelle).toBeGreaterThan(REGISTRE_CAMPAGNE.coupes[c - 1]!.circuits[0]!.echelle);
      expect(moyenne(c)).toBeGreaterThan(moyenne(c - 1));
    }
  });

  it("des seuils de médailles dans l'ordre", () => {
    for (const e of tous) {
      expect(e.medailles.author).toBeLessThan(e.medailles.gold);
      expect(e.medailles.gold).toBeLessThan(e.medailles.silver);
      expect(e.medailles.silver).toBeLessThan(e.medailles.bronze);
    }
  });
});

describe("format du circuit du jour", () => {
  it("les limites du jour sont celles d'avant la campagne (le circuit du jour ne change pas : golden)", () => {
    const l = limites(FORMAT_JOUR);
    expect(FORMAT_JOUR).toEqual({ echelle: 1, piloteMin: AUTHOR_MIN_MS, piloteMax: AUTHOR_MAX_MS });
    expect(l.piloteMin).toBe(AUTHOR_MIN_MS);
    expect(l.piloteMax).toBe(AUTHOR_MAX_MS);
    expect(l.points).toBe(2);
  });
});

describe("places et identifiants", () => {
  it("lit « 1-1 » … « 10-5 », refuse le reste", () => {
    expect(lirePlace("1-1")).toEqual({ coupe: 0, circuit: 0 });
    expect(lirePlace("8-5")).toEqual({ coupe: 7, circuit: 4 });
    expect(lirePlace("10-5")).toEqual({ coupe: 9, circuit: 4 });
    for (const t of ["", "0-1", "1-6", "11-1", "01-1", "1-1x", "a-b", null]) expect(lirePlace(t)).toBeNull();
  });

  it("le circuit suivant, puis la coupe suivante, puis rien", () => {
    expect(placeSuivante({ coupe: 0, circuit: 0 })).toEqual({ coupe: 0, circuit: 1 });
    expect(placeSuivante({ coupe: 0, circuit: 4 })).toEqual({ coupe: 1, circuit: 0 });
    expect(placeSuivante({ coupe: 7, circuit: 4 })).toEqual({ coupe: 8, circuit: 0 });
    expect(placeSuivante({ coupe: 9, circuit: 4 })).toBeNull();
  });

  it("un identifiant qui ne ressemble jamais à celui d'un jour", () => {
    const id = campagneTrackId({ coupe: 0, circuit: 0 }, 23);
    expect(id).toBe("campagne-1-1-g23");
    expect(id.startsWith("jour-")).toBe(false);
    expect(dailyTrackId(20_000).startsWith("jour-")).toBe(true);
    expect(nomCircuitCampagne({ coupe: 2, circuit: 3 })).toBe("3-4");
  });
});
