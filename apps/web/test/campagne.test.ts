import { describe, expect, it } from "vitest";
import { REGISTRE_CAMPAGNE, campagneCircuit, campagneTrackId, createRace, type PlaceCampagne } from "@cdj/sim";
import { fantomesDuCircuit } from "@cdj/sim/src/campagneFantomes";
import { CoursesMedailles } from "../src/campagne/coursesMedailles";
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
  placeCourante,
  plusHaute,
  suivreDepassement,
} from "../src/campagne/campagneLogique";
import { campagneHref } from "../src/homeLogic";
import { ECRANS_MANETTE } from "../src/manette";

// Lot TCG4 — la logique de la campagne (sans navigateur) : la progression lue dans les records, le déblocage (finir ouvre la suite, quel que soit le temps), les médailles,
// les fantômes des médailles (lot TCG4b : de vraies courses, rejouées au pas du joueur) et le dépassement. Le parcours dans la page : `e2e/campagne.spec.ts`.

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
    expect(circuitOuvert(p(9, 4), prog, true)).toBe(true);
    expect(circuitOuvert(p(10, 0), prog, true)).toBe(false);
  });

  it("un record illisible ne compte pas", () => {
    const e = REGISTRE_CAMPAGNE.coupes[0]!.circuits[0]!;
    const prog = lireProgression({ getItem: (k) => (k === `cdj:best:${campagneTrackId(p(0, 0), e.g)}` ? "{pas du json" : null) });
    expect(prog.size).toBe(0);
  });

  it("les médailles se comptent (une médaille compte aussi les plus faciles) sur les seuils figés", () => {
    const prog = lireProgression(stockage([
      [p(0, 0), 0.9],
      [p(0, 1), 1.02], // ×1,02 du pilote : entre le Diamant et l'Or (les seuils sont les temps des fantômes) — l'or compte aussi le bronze
    ]));
    expect(prog.get("1-1")?.medaille).toBe("author");
    const c = compteMedailles(prog);
    expect(c.author).toBe(1);
    expect(c.bronze).toBe(2);
    expect(c.possible).toBe(200);
    expect([...gagnees("gold")]).toEqual(["bronze", "silver", "gold"]);
    expect(plusHaute("silver", "gold")).toBe("gold");
    expect(plusHaute(null, "bronze")).toBe("bronze");
  });
});

describe("fantômes des médailles", () => {
  it("les fantômes sont de vraies courses : au même pas que le joueur, ensemble au départ, chacun à l'arrivée au temps de sa médaille", async () => {
    const place = p(0, 0);
    const circuit = campagneCircuit(place)!;
    const replays = (await fantomesDuCircuit(place))!.replays;
    const courses = new CoursesMedailles(circuit.track, { ...replays, author: "illisible" }, ["bronze", "silver", "gold", "author"]);
    // Une rediffusion illisible est écartée sans planter (le Diamant ici) ; les trois autres roulent.
    expect(courses.courses.map((c) => c.medaille)).toEqual(["bronze", "silver", "gold"]);
    const toutes = new CoursesMedailles(circuit.track, replays, ["bronze", "silver", "gold", "author"]);
    const depart = createRace(circuit.track).car;
    for (const c of toutes.courses) expect([c.race.car.x, c.race.car.z]).toEqual([depart.x, depart.z]); // sur la ligne, avec le joueur
    toutes.avancer(60); // 0,5 s après le « GO! » : au même pas que le joueur, encore ensemble
    for (const c of toutes.courses) expect(c.race.car.tick).toBe(60);
    for (const a of toutes.courses) for (const b of toutes.courses) expect(Math.hypot(a.race.car.x - b.race.car.x, a.race.car.z - b.race.car.z)).toBeLessThan(1);
    toutes.avancer(150 * 120); // jusqu'au bout : chacun finit exactement au seuil de sa médaille
    const e = REGISTRE_CAMPAGNE.coupes[0]!.circuits[0]!;
    for (const c of toutes.courses) expect(c.race.finishMs).toBe(e.medailles[c.medaille]);
    toutes.avancer(10); // un nouveau départ (le joueur recommence) : tout repart de la ligne
    for (const c of toutes.courses) expect(c.race.car.tick).toBe(10);
    expect(toutes.pasCourus).toBe(10);
  });

  it("l'avancée (joueur ou fantôme) est le pas le plus proche du tracé du pilote, cherché près de la précédente", () => {
    const pas = 3;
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
    // Lot TCG10 : « Suivant » et « Menu » de l'arrivée ramènent au panneau, sur la carte demandée.
    expect(campagneHref("?campagne=1-1&api=demo", null, "1-2")).toBe("?api=demo&campagne&carte=1-2");
    expect(campagneHref("?campagne&carte=1-2&api=demo", "1-3", "1-2")).toBe("?api=demo&campagne=1-3");
  });

  it("le panneau de la campagne se pilote à la manette (« Play », B revient)", () => {
    expect(ECRANS_MANETTE.find((e) => e.ecran === "#campagne-panneau")).toMatchObject({ principal: "#campagne-courir", retour: "#campagne-retour" });
    expect(ECRANS_MANETTE.some((e) => e.ecran === "#campagne")).toBe(false);
  });
});

describe("étiquettes des fantômes (lot TCG5, retouche de TCG4b)", () => {
  it("au départ, les quatre étiquettes s'empilent ; séparés, elles reviennent à leur place", async () => {
    const { etagesEtiquettes } = await import("../src/campagne/fantomesMedailles");
    const ligne = [{ x: 0, z: 0 }, { x: 0.5, z: 1 }, { x: -0.5, z: 2 }, { x: 0, z: 3 }];
    expect(etagesEtiquettes(ligne)).toEqual([0, 1, 2, 3]);
    expect(etagesEtiquettes([{ x: 0, z: 0 }, { x: 0, z: 40 }, { x: 0, z: 80 }, { x: 0, z: 120 }])).toEqual([0, 0, 0, 0]);
    // Deux paires éloignées : chacune a ses deux étages ; un fantôme caché ne compte pas.
    expect(etagesEtiquettes([{ x: 0, z: 0 }, { x: 0, z: 50 }, { x: 0, z: 2 }, { x: 0, z: 51 }])).toEqual([0, 0, 1, 1]);
    expect(etagesEtiquettes([null, { x: 0, z: 0 }, { x: 0, z: 1 }, null])).toEqual([0, 0, 1, 0]);
  });
});
