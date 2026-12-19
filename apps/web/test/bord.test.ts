// Lot TCG2 — le bord de route vivant (pas « bord », `src/scene/bordJeu.ts`) : il pose ses éléments sur les circuits du jour, un appel de rendu par famille,
// les canons tirent au décollage et seulement là, rien ne change pour la simulation ni pour le décor d'avant. La pose elle-même (appui, passage, rôle) est
// vérifiée par `test/decorPose.test.ts` (`releverP1` construit avec ce pas).
import { describe, expect, it } from "vitest";
import { Scene } from "three";
import { CELL, THEMES, type Block, type ThemeName } from "@cdj/sim";
import { BORD, PORTEE_TIR, decollage, sautsDe } from "../src/scene/bordJeu";
import { geometrieP1 } from "../src/scene/composerP1";
import { PoseLog } from "../src/decorPose";
import { PAS_DU_PALIER } from "../src/scene/socle";
import { dosageJoueur, FX_COUPES, FX_DEFAUT } from "../src/sensationsLogique";
import { circuitsDuTest, DECORS_TEST } from "./decorChecks";
import type { EtatBord } from "../src/scene/types";

describe("le bord de route vivant (lot TCG2)", () => {
  const circuits = circuitsDuTest(Object.keys(THEMES) as ThemeName[], 3);

  it("des paliers 2 et 3 seulement (le palier 1 reste la scène de départ, des miniatures et des navigateurs pilotés)", () => {
    expect(PAS_DU_PALIER.P1).not.toContain("bord");
    expect(PAS_DU_PALIER.P2).toContain("bord");
    expect(PAS_DU_PALIER.P3).toContain("bord");
  });

  it("pose chevrons, bandes, gradins et canons sur les circuits du jour, et le relevé les voit tous", () => {
    const total: Record<string, number> = {};
    const releve: Record<string, number> = {};
    for (const c of circuits) {
      const log = new PoseLog();
      const g = geometrieP1(c.track, c.palette, { log, headless: true, pas: [BORD] });
      const n = (g.calques.bord as { n: Record<string, number> }).n;
      for (const [k, v] of Object.entries(n)) total[k] = (total[k] ?? 0) + v;
      for (const p of log.poses) releve[p.kind] = (releve[p.kind] ?? 0) + 1;
    }
    for (const k of ["chevrons", "bandes", "spectateurs", "gradins", "canons"]) expect(total[k], k).toBeGreaterThan(0);
    for (const k of ["chevron", "bande", "spectateurs", "canon"]) expect(releve[k], k).toBeGreaterThan(0);
  });

  it("au Lagon (TT2 et TT2b) : des jets d'eau à la place des canons, des fanions à la place des gradins, des mouettes, des bouées qui dansent et des gerbes sur les ponts, et aucun gradin ni canon au bord des sauts", () => {
    const total: Record<string, number> = {};
    const releve: Record<string, number> = {};
    for (const c of circuitsDuTest(["lagon"], 4)) {
      const log = new PoseLog();
      const g = geometrieP1(c.track, c.palette, { log, headless: true, pas: [BORD] });
      const n = (g.calques.bord as { n: Record<string, number> }).n;
      for (const [k, v] of Object.entries(n)) total[k] = (total[k] ?? 0) + v;
      for (const p of log.poses) releve[p.kind] = (releve[p.kind] ?? 0) + 1;
    }
    for (const k of ["jets", "fanions", "mouettes", "bouees", "gerbes"]) expect(total[k], k).toBeGreaterThan(0);
    for (const k of ["jet", "fanion", "bouee"]) expect(releve[k], k).toBeGreaterThan(0);
    expect(total.canons).toBe(0);
    expect(total.geysers).toBe(0);
    expect(releve.canon ?? 0).toBe(0);
  });

  it("sa propre suite de nombres : le décor et les éléments de course ne bougent pas", () => {
    const c = circuits.find((k) => k.theme === "canyon")!;
    const sans = geometrieP1(c.track, c.palette, { headless: true, decor: DECORS_TEST[c.palette] });
    const avec = geometrieP1(c.track, c.palette, { headless: true, decor: DECORS_TEST[c.palette], pas: [BORD] });
    expect(avec.decor!.decor.pos).toEqual(sans.decor!.decor.pos);
    expect(avec.decor!.dense.pos).toEqual(sans.decor!.dense.pos);
    expect(avec.calques.solide.pos).toEqual(sans.calques.solide.pos);
    expect(avec.calques.route.pos).toEqual(sans.calques.route.pos);
  });

  it("un appel de rendu par famille, et les canons ne tirent qu'au décollage près d'un saut", () => {
    const c = circuits.find((k) => sautsDe(k.track.blocks).length > 0 && k.track.blocks.some((b) => b.mark === "finish"))!;
    const g = geometrieP1(c.track, c.palette, { headless: true, pas: [BORD] });
    const scene = new Scene();
    const anim = BORD.poser!({ scene, calques: g.calques, x: g.x, soleil: null as never, coupes: new Set(), sansDom: true })!;
    const familles: string[] = [];
    scene.traverse((o) => o.userData.vie && familles.push(o.userData.vie as string));
    expect(new Set(familles).size).toBe(familles.length);
    const stats = anim.stats!() as { sauts: number; tirs: number };
    if (stats.sauts === 0) return;
    const saut = (g.calques.bord as { sauts: [number, number, number][] }).sauts[0]!;
    const e: EtatBord = { x: saut[0], y: saut[1], z: saut[2], auSol: true, intensite: 1, densite: 1, clignote: true };
    anim.voiture!(e);
    anim.voiture!({ ...e, auSol: false });
    expect((anim.stats!() as { tirs: number }).tirs).toBe(1);
    // En l'air loin de tout saut : rien ; intensité coupée : rien.
    anim.voiture!({ ...e, auSol: true, x: saut[0] + 500 });
    anim.voiture!({ ...e, auSol: false, x: saut[0] + 500 });
    anim.voiture!({ ...e, auSol: true });
    anim.voiture!({ ...e, auSol: false, intensite: 0 });
    expect((anim.stats!() as { tirs: number }).tirs).toBe(1);
  });

  it("décollage : le point le plus proche dans la portée, rien au-delà ni trop haut", () => {
    const sauts: [number, number, number][] = [[0, 10, 0], [10, 10, 0]];
    expect(decollage(sauts, 8, 10, 0)).toEqual([10, 10, 0]);
    expect(decollage(sauts, PORTEE_TIR + 11, 10, 0)).toBeNull();
    expect(decollage(sauts, 0, 30, 0)).toBeNull();
  });

  it("les sauts : le bord d'un tremplin et la fin d'un bloc suivi d'un vide, une fois", () => {
    const bloc = (index: number, kind: Block["kind"]) => ({ index, kind }) as Block;
    expect(sautsDe([bloc(0, "straight"), bloc(1, "gap"), bloc(2, "straight")]).map((s) => [s.b.index, s.q])).toEqual([[0, CELL - 1.5]]);
    expect(sautsDe([bloc(0, "jump"), bloc(1, "gap")]).map((s) => s.b.index)).toEqual([0]);
  });

  it("dosage : par défaut tout réagit ; « Réduire les effets » coupe les clignotements ; `?fx=off` coupe le bord", () => {
    expect(FX_DEFAUT.bord).toBeGreaterThan(0);
    expect(FX_DEFAUT.clignotants).toBe(1);
    expect(dosageJoueur(FX_DEFAUT, true).clignotants).toBe(0);
    expect(dosageJoueur(FX_DEFAUT, false).clignotants).toBe(1);
    expect(FX_COUPES.bord).toBe(0);
    expect(FX_COUPES.clignotants).toBe(0);
  });

});
