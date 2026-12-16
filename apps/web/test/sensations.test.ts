import { describe, expect, it } from "vitest";
import { valeurJeton } from "@cdj/ui/src/jetons";
import { ROUGE, VERT } from "../src/sensations";
import { FOV_MAX, FX_COUPES, FX_DEFAUT, chiffreDecompte, claque, coupApres, demiTonsCarillon, dosageJoueur, ecartVolant, lueurPorte, serieSuivante } from "../src/sensationsLogique";
import { CURSEURS_FX, lireFx, texteFx } from "../src/sensationsPanneau";

// Lot TCG1 — les sensations de course : la logique pure (présentation seule) et le panneau de dosage `?debug&fx`.

describe("sensations de course : dosage", () => {
  it("un curseur par réglage, et chaque valeur par défaut dans les bornes de son curseur", () => {
    expect(CURSEURS_FX.map((c) => c.cle).sort()).toEqual(Object.keys(FX_DEFAUT).sort());
    for (const c of CURSEURS_FX) {
      expect(FX_DEFAUT[c.cle], c.cle).toBeGreaterThanOrEqual(c.min);
      expect(FX_DEFAUT[c.cle], c.cle).toBeLessThanOrEqual(c.max);
    }
  });
  it("« Réduire les effets » coupe les secousses, le flash et le flou, rien d'autre", () => {
    const r = dosageJoueur(FX_DEFAUT, true);
    expect([r.secousseSaut, r.secousseMur, r.flash, r.flou, r.eclatGo]).toEqual([0, 0, 0, 0, 0]);
    expect(r.ralenti).toBe(FX_DEFAUT.ralenti);
    expect(r.carillon).toBe(FX_DEFAUT.carillon);
    expect(dosageJoueur(FX_DEFAUT, false)).toEqual(FX_DEFAUT);
  });
  it("`?fx=off` coupe tout ce qui se voit, et le ralenti ; les sons gardent leur dosage", () => {
    for (const k of ["decompte", "lueurPorte", "eclatPorte", "ecartGrand", "flash", "coupTurbo", "flou", "confettis", "fumigenes", "ralenti"] as const) expect(FX_COUPES[k], k).toBe(0);
    expect(FX_COUPES.carillon).toBe(FX_DEFAUT.carillon);
  });
  it("« Copier les réglages » se relit tel quel ; une valeur hors bornes est ramenée, une valeur illisible garde le défaut", () => {
    const r = { ...FX_DEFAUT, ralenti: 3.1, flou: 0.25 };
    expect(lireFx(texteFx(r))).toEqual(r);
    expect(lireFx('{"ralenti": 99, "flou": "beaucoup", "inconnu": 1}')).toEqual({ ...FX_DEFAUT, ralenti: 5 });
    expect(lireFx("pas du json")).toEqual(FX_DEFAUT);
    expect(Object.keys(JSON.parse(texteFx(FX_DEFAUT)))).toEqual(Object.keys(FX_DEFAUT));
  });
});

describe("sensations de course : points de contrôle", () => {
  it("la série monte à chaque vert, retombe au premier rouge ou sans référence", () => {
    let s = 0;
    for (const d of [true, true, true]) s = serieSuivante(s, d);
    expect(s).toBe(3);
    expect(serieSuivante(s, false)).toBe(0);
    expect(serieSuivante(s, null)).toBe(0);
  });
  it("le carillon monte d'un cran par vert d'affilée, au plus 8 crans", () => {
    expect(demiTonsCarillon(1, 2)).toBe(0);
    expect(demiTonsCarillon(2, 2)).toBe(2);
    expect(demiTonsCarillon(4, 2)).toBe(6);
    expect(demiTonsCarillon(40, 2)).toBe(16);
    expect(demiTonsCarillon(0, 2)).toBe(0);
  });
  it("le portique s'allume à l'approche : rien au-delà de 80 m, plein à 10 m, de plus en plus fort", () => {
    expect(lueurPorte(120)).toBe(0);
    expect(lueurPorte(80)).toBe(0);
    expect(lueurPorte(10)).toBe(1);
    expect(lueurPorte(0)).toBe(1);
    expect(lueurPorte(30)).toBeGreaterThan(lueurPorte(60));
  });
  it("l'écart en grand tient, puis vole jusqu'à sa plaque en rapetissant, puis disparaît", () => {
    const debut = ecartVolant(0.5, 1)!;
    expect(debut.vol).toBe(0);
    expect(debut.opacite).toBe(1);
    const vol = ecartVolant(1.2, 1)!;
    expect(vol.vol).toBeGreaterThan(0);
    expect(vol.vol).toBeLessThan(1);
    expect(vol.echelle).toBeLessThan(1);
    expect(ecartVolant(1.36, 1)).toBeNull();
    expect(ecartVolant(-0.1, 1)).toBeNull();
  });
});

describe("sensations de course : départ et caméra", () => {
  it("le grand décompte montre 3, 2, 1 ; un texte claque (grand puis à sa taille) puis s'efface", () => {
    expect([3, 2.4, 1.6, 0.2].map(chiffreDecompte)).toEqual([3, 3, 2, 1]);
    expect(claque(0, 1).echelle).toBeCloseTo(1.8);
    expect(claque(0.3, 1)).toEqual({ echelle: 1, opacite: 1 });
    expect(claque(0.9, 1).opacite).toBeLessThan(1);
    expect(claque(1, 1).opacite).toBe(0);
  });
  it("le coup de champ de vision du turbo retombe en une demi-seconde ; le champ total reste plafonné à 105°", () => {
    let c = FX_DEFAUT.coupTurbo;
    for (let i = 0; i < 30; i++) c = coupApres(c, 1 / 60);
    expect(c).toBeLessThan(FX_DEFAUT.coupTurbo * 0.1);
    expect(FOV_MAX).toBe(105);
  });
});

describe("sensations de course : les couleurs de Track (lot TCG9)", () => {
  it("l'éclat des portiques a la couleur des jetons `--track-avance` et `--track-retard`", () => {
    expect(VERT).toBe(parseInt(valeurJeton("track-avance").slice(1), 16));
    expect(ROUGE).toBe(parseInt(valeurJeton("track-retard").slice(1), 16));
  });
});
