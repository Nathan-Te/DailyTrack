import { describe, expect, it } from "vitest";
import { seuilsBrutsDeLaVue } from "../src/classementDonnees";
import { seuilsDuServeur } from "@cdj/ui/src/classementLogique";

// Lot PCG4 : les seuils d'une vue de jeu viennent du classement rendu par le serveur (jour passé compris) ; la copie de l'accueil n'est qu'un secours, du même jour seulement.

const SERVEUR = { author: 30_000, gold: 32_000, silver: 34_000, bronze: 38_000 };
const COPIE = { date: "2026-12-14", jeux: [{ site: "track", seuils: { author: 1, gold: 2, silver: 3, bronze: 4 } }, { site: "pilepoil", seuils: null }] };

describe("les seuils d'une vue de jeu", () => {
  it("le serveur d'abord, pour un jour passé comme pour aujourd'hui, même sans copie de l'accueil", () => {
    expect(seuilsBrutsDeLaVue({ date: "2026-12-01", vue: "track", seuils: SERVEUR }, null)).toEqual(SERVEUR);
    expect(seuilsBrutsDeLaVue({ date: "2026-12-14", vue: "track", seuils: SERVEUR }, COPIE)).toEqual(SERVEUR); // pas la copie
    expect(seuilsDuServeur(seuilsBrutsDeLaVue({ date: "2026-12-01", vue: "track", seuils: SERVEUR }, undefined))!.map((s) => s.type)).toEqual(["diamant", "or", "argent", "bronze"]);
  });

  it("secours : la copie de l'accueil, aujourd'hui seulement", () => {
    expect(seuilsBrutsDeLaVue({ date: "2026-12-14", vue: "track" }, COPIE)).toEqual(COPIE.jeux[0]!.seuils);
    expect(seuilsBrutsDeLaVue({ date: "2026-12-01", vue: "track" }, COPIE)).toBeUndefined(); // un autre jour : jamais les seuils d'aujourd'hui
    expect(seuilsBrutsDeLaVue({ date: "2026-12-14", vue: "pilepoil" }, COPIE)).toBeNull(); // jeu sans médailles
    expect(seuilsDuServeur(seuilsBrutsDeLaVue({ date: "2026-12-14", vue: "pilepoil" }, COPIE))).toBeNull();
  });

  it("le cumul n'a jamais de seuils", () => {
    expect(seuilsBrutsDeLaVue({ date: "2026-12-14", vue: "cumul", seuils: SERVEUR }, COPIE)).toBeUndefined();
  });
});
