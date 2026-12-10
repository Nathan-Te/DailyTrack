import { describe, expect, it } from "vitest";
import { REGISTRE_CAMPAGNE, campagneTrackId, type PlaceCampagne } from "@cdj/sim";
import {
  DERRIERE,
  DEVANT,
  avanceeSurPilote,
  circuitOuvert,
  compteMedailles,
  coupeFinie,
  coupeOuverte,
  gagnees,
  lireProgression,
  nouveauSuivi,
  pasArriveeFantome,
  pasDuFantome,
  placeCourante,
  plusHaute,
  suivreDepassement,
} from "../src/campagne/campagneLogique";
import { campagneHref } from "../src/homeLogic";
import { ECRANS_MANETTE } from "../src/manette";

// Lot TCG4 — la logique de la campagne (sans navigateur) : la progression lue dans les records, le déblocage (finir ouvre la suite, quel que soit le temps), les médailles,
// les fantômes des médailles (le pilote ralenti ou accéléré) et le dépassement. Le parcours dans la page : `e2e/campagne.spec.ts`.

/** Un stockage où les places données ont un record de `ms` (le temps du pilote multiplié par `facteur` : 1,2 = pas de médaille, 0,9 = Diamant). */
function stockage(finis: Array<[PlaceCampagne, number]>): Pick<Storage, "getItem"> {
  const m = new Map<string, string>();
  for (const [p, facteur] of finis) {
    const e = REGISTRE_CAMPAGNE.coupes[p.coupe]!.circuits[p.circuit]!;
    m.set(`cdj:best:${campagneTrackId(p, e.g)}`, JSON.stringify({ ms: Math.round(e.pilote * facteur), splits: [], replay: "", simVersion: 1 }));
  }
  return { getItem: (k) => m.get(k) ?? null };
}
const p = (coupe: number, circuit: number): PlaceCampagne => ({ coupe, circuit });

describe("progression et déblocage", () => {
  it("au départ : seul le 1-1 est ouvert, c'est là qu'on reprend", () => {
    const prog = lireProgression(stockage([]));
    expect(prog.size).toBe(0);
    expect(circuitOuvert(p(0, 0), prog)).toBe(true);
    expect(circuitOuvert(p(0, 1), prog)).toBe(false);
    expect(coupeOuverte(1, prog)).toBe(false);
    expect(placeCourante(prog)).toEqual(p(0, 0));
  });

  it("finir un circuit, même sans médaille, ouvre le suivant", () => {
    const prog = lireProgression(stockage([[p(0, 0), 1.5]]));
    expect(prog.get("1-1")?.medaille).toBeNull();
    expect(circuitOuvert(p(0, 1), prog)).toBe(true);
    expect(circuitOuvert(p(0, 2), prog)).toBe(false);
    expect(placeCourante(prog)).toEqual(p(0, 1));
  });

  it("finir les cinq circuits d'une coupe ouvre la coupe suivante", () => {
    const quatre = [0, 1, 2, 3].map((n) => [p(0, n), 1] as [PlaceCampagne, number]);
    expect(coupeOuverte(1, lireProgression(stockage(quatre)))).toBe(false);
    const prog = lireProgression(stockage([...quatre, [p(0, 4), 1]]));
    expect(coupeFinie(0, prog)).toBe(true);
    expect(coupeOuverte(1, prog)).toBe(true);
    expect(circuitOuvert(p(1, 0), prog)).toBe(true);
    expect(circuitOuvert(p(1, 1), prog)).toBe(false);
    expect(placeCourante(prog)).toEqual(p(1, 0));
  });

  it("« ouverte » (essai) ouvre tout", () => {
    const prog = lireProgression(stockage([]));
    expect(circuitOuvert(p(7, 4), prog, true)).toBe(true);
    expect(circuitOuvert(p(8, 0), prog, true)).toBe(false);
  });

  it("un record illisible ne compte pas", () => {
    const e = REGISTRE_CAMPAGNE.coupes[0]!.circuits[0]!;
    const prog = lireProgression({ getItem: (k) => (k === `cdj:best:${campagneTrackId(p(0, 0), e.g)}` ? "{pas du json" : null) });
    expect(prog.size).toBe(0);
  });

  it("les médailles se comptent (une médaille compte aussi les plus faciles) sur les seuils figés", () => {
    const prog = lireProgression(stockage([
      [p(0, 0), 0.9],
      [p(0, 1), 1.02], // bronze à ×1,04 du pilote : ×1,02 a le bronze
    ]));
    expect(prog.get("1-1")?.medaille).toBe("author");
    const c = compteMedailles(prog);
    expect(c.author).toBe(1);
    expect(c.bronze).toBe(2);
    expect(c.possible).toBe(160);
    expect([...gagnees("gold")]).toEqual(["bronze", "silver", "gold"]);
    expect(plusHaute("silver", "gold")).toBe("gold");
    expect(plusHaute(null, "bronze")).toBe("bronze");
  });
});

describe("fantômes des médailles", () => {
  it("le fantôme d'une médaille roule à la vitesse du pilote multipliée par pilote ÷ médaille, et s'arrête sur la ligne", () => {
    // Pilote 40 s (4 800 pas) ; bronze 45,2 s : plus lent ; Diamant 36,8 s : plus rapide.
    expect(pasDuFantome(1200, 4800, 40_000, 40_000)).toBe(1200);
    expect(pasDuFantome(1200, 4800, 40_000, 45_200)).toBeLessThan(1200);
    expect(pasDuFantome(1200, 4800, 40_000, 36_800)).toBeGreaterThan(1200);
    expect(pasDuFantome(99_999, 4800, 40_000, 36_800)).toBe(4800);
    expect(pasDuFantome(-5, 4800, 40_000, 36_800)).toBe(0);
    // Il passe la ligne au temps de sa médaille.
    expect(pasArriveeFantome(4800, 40_000, 45_200)).toBeCloseTo(5424, 6);
  });

  it("l'avancée du joueur est le pas le plus proche de la trajectoire du pilote, cherché près de la précédente", () => {
    const pas = 11;
    const traj = new Float32Array(100 * pas);
    for (let i = 0; i < 100; i++) traj[i * pas + 2] = i; // une ligne droite le long de z
    expect(avanceeSurPilote(traj, pas, 0, 0, 42.2, 40)).toBe(42);
    expect(avanceeSurPilote(traj, pas, 0, 0, 99, 0)).toBe(99);
    expect(avanceeSurPilote(traj, pas, 0, 0, 90, 0, 10, 20)).toBe(20); // fenêtre bornée autour de la dernière avancée
  });

  it("« Dépassé ! » : une fois, après avoir été franchement derrière puis franchement devant", () => {
    const s = nouveauSuivi();
    expect(suivreDepassement(s, 100, 100)).toBe(false); // côte à côte au départ : rien
    expect(suivreDepassement(s, 120, 100)).toBe(false); // devant sans avoir été derrière : rien
    expect(suivreDepassement(s, 100 - DERRIERE - 1, 100)).toBe(false); // derrière
    expect(suivreDepassement(s, 100 + DEVANT, 100)).toBe(false); // pas encore franchement devant
    expect(suivreDepassement(s, 100 + DEVANT + 1, 100)).toBe(true);
    expect(suivreDepassement(s, 50, 100)).toBe(false);
    expect(suivreDepassement(s, 200, 100)).toBe(false); // une seule fois par course
  });
});

describe("adresses et manette", () => {
  it("l'adresse de la campagne garde les réglages d'essai et quitte les autres choix de circuit", () => {
    expect(campagneHref("?campagne=1-1&debug&ouverte&seed=2026-01-01", "1-2")).toBe("?debug&campagne=1-2&ouverte");
    expect(campagneHref("?campagne=1-1&api=demo", null)).toBe("?api=demo&campagne");
  });

  it("l'écran de la campagne se pilote à la manette (« Courir »)", () => {
    expect(ECRANS_MANETTE.find((e) => e.ecran === "#campagne")?.principal).toBe("#campagne-courir");
  });
});
