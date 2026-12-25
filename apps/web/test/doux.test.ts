// Lot TR2 — le rendu doux, socle : la bascule ne l'installe jamais en production ; installé, il ne change que les thèmes qui ont leur ligne (le Canyon),
// « Avant » rend l'ancienne scène à l'identique ; budgets de triangles des formes ; lisibilité (couleurs des tables) ; jamais l'orange de la voiture.
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { Mesh, type Fog, type Light, type MeshStandardMaterial } from "three";
import { TOUS_LES_THEMES, dailyCircuit, daysFromCivil, type PaletteName, type ThemeName } from "@cdj/sim";
import { Builder } from "../src/meshKit";
import { PALETTE_DEFS, SURFACE_COLORS } from "../src/trackMesh";
import { geometrieP1 } from "../src/scene/composerP1";
import { DECORS } from "../src/scene/decor";
import { boiteDouce, rebordDoux } from "../src/scene/douxFormes";
import { DOUX, SEUIL_ARETE, installer, lisserNormales, poserLignes } from "../src/scene/douxJeu";
import { THEMES_C } from "../src/scene/lumiere";
import { COULEURS_OBSTACLE } from "../src/scene/obstaclesJeu";
import { ROUGE_PISTE, paletteP1 } from "../src/scene/palier1";
import { FINITION } from "../src/scene/finitionJeu";
import { boite, repereSol } from "../src/scene/outils";
import { composer, PAS_DU_PALIER } from "../src/scene/socle";
import { THEMES_DOUX } from "../src/scene/themesDoux";
import { PoseLog } from "../src/decorPose";
import { BORD } from "../src/scene/bordJeu";
import { circuitsDuTest, verifier } from "./decorChecks";
import type { TronconRebord } from "../src/scene/route";
import { LIVREE, ecartCouleurs } from "../src/voiture/livree";
import { LAVE } from "../src/scene/decor/volcanDoux";

/** Un faux canvas : le ciel est dessiné à la construction, même sans DOM réel. Il note les couleurs du dégradé. */
const couleurs: string[] = [];
beforeAll(() => {
  const degrade = { addColorStop: (_: number, c: string) => couleurs.push(c) };
  const ctx = new Proxy({}, { get: (_, k) => (String(k).includes("Gradient") ? () => degrade : k === "createImageData" ? (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }) : () => undefined), set: () => true });
  vi.stubGlobal("document", { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) });
});
afterAll(() => vi.unstubAllGlobals());

/** Les thèmes refaits : [thème joué, palette]. */
const DOUCES: readonly (readonly [ThemeName, PaletteName])[] = [["canyon", "canyon"], ["stade", "stade"], ["campagne", "campagne"], ["rallye", "desert"], ["ville", "ville"], ["lagon", "lagon"], ["col", "alpin"], ["banquise", "neige"], ["nuit", "nuit"], ["volcan", "volcan"]];
const circuits = new Map<ThemeName, ReturnType<typeof dailyCircuit>>();
const circuitDe = (t: ThemeName) => circuits.get(t) ?? circuits.set(t, dailyCircuit(daysFromCivil(2026, 10, 6), 0, t)).get(t)!;

/** Ce qui se voit d'une scène : brume, lumières, ciel, et chaque maillage (sommets, couleurs, normales, matériau), décor compris. */
async function empreinte(theme: ThemeName) {
  const c = circuitDe(theme);
  const decor = (await DECORS[c.palette]()).DECOR;
  couleurs.length = 0;
  const s = composer(c.track, c.palette, "P1", { headless: true, decor });
  const out: unknown[] = [couleurs.join()];
  const fog = s.scene.fog as Fog;
  out.push([fog.color.getHex(), fog.near, fog.far]);
  s.scene.traverse((o) => {
    const l = o as Light;
    if (l.isLight) out.push([l.type, l.color.getHex(), l.intensity]);
    if (!(o instanceof Mesh)) return;
    const m = o.material as MeshStandardMaterial;
    const somme = (nom: string) => Math.round(Array.from((o as Mesh).geometry.getAttribute(nom)?.array ?? []).reduce((a, v, i) => a + v * ((i % 7) + 1), 0) * 100);
    out.push([o.userData.calque ?? o.name, o.visible, o.geometry.getAttribute("position").count, somme("color"), somme("normal"), m.flatShading ?? false, m.color?.getHex()]);
  });
  s.dispose();
  return JSON.stringify(out);
}

describe("lot TR2 — le rendu doux : la bascule", () => {
  it("la bascule de production est faite (lot VP1) ; le build CrazyGames garde l'ancien rendu et `?rendu=ancien` l'écarte", () => {
    const source = readFileSync(new URL("../src/main.ts", import.meta.url), "utf8");
    expect(source.match(/scene\/douxJeu/g)).toHaveLength(1);
    expect(source).toContain("const DOUX_EN_PRODUCTION = true;");
    expect(source).toContain('((DOUX_EN_PRODUCTION && (import.meta.env.VITE_MENU_PRINCIPAL as string | undefined) !== "1") || ((import.meta.env.VITE_PRODUCTION as string | undefined) !== "1" && !restricted)) && params.get("rendu") !== "ancien" ? await import("./scene/douxJeu") : null');
  });

  it("le rendu doux est installé avant le premier chargement d'un décor (sinon l'ancien reste en mémoire)", () => {
    const source = readFileSync(new URL("../src/main.ts", import.meta.url), "utf8");
    expect(source.indexOf("rendu?.installer(DECORS)")).toBeGreaterThan(0);
    expect(source.indexOf("rendu?.installer(DECORS)")).toBeLessThan(source.indexOf("void chargerDecor("));
  });

  it("les dix thèmes ont leur ligne (lot TR5 : la Nuit et le Volcan) ; la palette « neon », qui ne sert à aucun thème, n'en a pas", () => {
    expect(Object.keys(THEMES_DOUX).sort()).toEqual(DOUCES.map(([, p]) => p).sort());
    expect(TOUS_LES_THEMES.filter((t) => !DOUCES.some(([d]) => d === t))).toEqual([]);
  });

  it("installé, les dix thèmes changent, et « Avant » les rend à l'identique", { timeout: 240_000 }, async () => {
    const avant = new Map<ThemeName, string>();
    for (const [t] of DOUCES) avant.set(t, await empreinte(t));
    const tables = JSON.stringify([THEMES_C, PALETTE_DEFS]);

    installer(DECORS);
    expect(PAS_DU_PALIER.P1).toContain("doux");
    const doux = new Map<ThemeName, string>();
    for (const [t] of DOUCES) {
      doux.set(t, await empreinte(t));
      expect(doux.get(t), t).not.toBe(avant.get(t));
    }

    poserLignes(false);
    expect(JSON.stringify([THEMES_C, PALETTE_DEFS])).toBe(tables);
    for (const [t] of DOUCES) expect(await empreinte(t), t).toBe(avant.get(t));
    poserLignes(true);
    for (const [t] of DOUCES) expect(await empreinte(t), t).toBe(doux.get(t));
  });
});

/** Les triangles d'un constructeur. */
const triangles = (b: Builder) => b.pos.length / 9;

describe("lot TR2 — les budgets de triangles", () => {
  const troncon: TronconRebord = { a: [0, 0, 0], b: [60, 0, 0], dehors: [0, 1], cote: "left", s: 0, longueur: 60, couleurs: [0, 0], bande: false, hauteur: 1 };

  it("un rebord de galets : au plus 6,5 triangles par mètre (palier 2), 4 au palier 1", () => {
    for (const [fin, plafond] of [[true, 6.5], [false, 4]] as const) {
      const g = new Builder();
      rebordDoux(g, troncon, [0xc4844a, 0xdfae6c], fin);
      expect(triangles(g) / 60).toBeLessThanOrEqual(plafond);
    }
  });

  it("rien n'avance sur la route : tous les galets restent au-delà du bord", () => {
    const g = new Builder();
    rebordDoux(g, troncon, [0xc4844a, 0xdfae6c], true);
    for (let i = 2; i < g.pos.length; i += 3) expect(g.pos[i]!).toBeGreaterThan(0);
  });

  it("la boîte douce : 44 triangles au plus, dans la boîte d'origine", () => {
    const [a, b] = [new Builder(), new Builder()];
    b.adouci = boiteDouce;
    const r = repereSol(3, 1, -2, 0.7);
    boite(a, r, -2, 2, 0, 1, -0.5, 0.5, 0xffffff, 0xffffff, true);
    boite(b, r, -2, 2, 0, 1, -0.5, 0.5, 0xffffff, 0xffffff, true);
    expect(triangles(b)).toBeLessThanOrEqual(44);
    const [ba, bb] = [a.boxSince({ pos: 0, col: 0, halos: 0 })!, b.boxSince({ pos: 0, col: 0, halos: 0 })!];
    for (const k of ["x0", "y0", "z0"] as const) expect(bb[k]).toBeGreaterThanOrEqual(ba[k] - 1e-6);
    for (const k of ["x1", "y1", "z1"] as const) expect(bb[k]).toBeLessThanOrEqual(ba[k] + 1e-6);
  });

  it.each(DOUCES)("la scène du thème %s tient les budgets par niveau", { timeout: 60_000 }, async (theme, palette) => {
    const c = circuitDe(theme);
    installer(DECORS);
    const decor = (await DECORS[palette]()).DECOR;
    const compter = (finition: boolean, avecDoux: boolean) => {
      poserLignes(avecDoux);
      const g = geometrieP1(c.track, palette, { headless: true, decor, pas: [...(finition ? [FINITION] : []), ...(avecDoux ? [DOUX] : [])] });
      const piste = triangles(g.calques.route) + triangles(g.calques.solide) + triangles(g.calques.lumineux);
      const d = g.decor!;
      return { piste, decor: triangles(d.decor) + triangles(d.lumineux), dense: triangles(d.dense) };
    };
    const ancien = compter(false, false);
    const simple = compter(false, true);
    const fin = compter(true, true);
    poserLignes(true);
    console.log(`lot TR3, triangles ${theme} (ancien, doux palier 1, doux palier 2) :`, JSON.stringify({ ancien, simple, fin }));
    expect(simple.piste).toBeLessThanOrEqual(BUDGET.piste.simple);
    expect(fin.piste).toBeLessThanOrEqual(BUDGET.piste.fin);
    expect(simple.decor).toBeLessThanOrEqual(BUDGET.decor);
    expect(simple.dense).toBeLessThanOrEqual(BUDGET.dense);
  });

  it("lisse les arêtes douces et garde les vives, sans un sommet de plus", () => {
    const b = new Builder();
    b.prism(0, 0, 0, 2, 2, 3, 8, 0xffffff); // huit pans à 45° : lissés ; les dessus à 90° : vifs
    const g = b.geometry();
    const sommets = g.getAttribute("position").count;
    const avant = Array.from(g.getAttribute("normal").array);
    lisserNormales(g, SEUIL_ARETE, 0);
    const n = g.getAttribute("normal");
    expect(n.count).toBe(sommets);
    expect(Array.from(n.array)).not.toEqual(avant);
    for (let i = 0; i < n.count; i++) {
      const y = Math.abs(n.getY(i));
      expect(y < 0.01 || y > 0.99).toBe(true); // ni les pans ni les dessus ne se sont mélangés
    }
  });
});

/** Budgets de triangles d'un thème doux (`docs/regles/web/rendu-doux.md`) : la piste (route, rebords, portiques) par palier, le décor (qualité 1), le remplissage (qualité 2). */
const BUDGET = { piste: { simple: 30_000, fin: 55_000 }, decor: 40_000, dense: 40_000 };

/** Luminance relative (WCAG) d'une couleur 0xRRGGBB. */
function lum(hex: number): number {
  const lin = (v: number) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
  return 0.2126 * lin((hex >> 16) & 255) + 0.7152 * lin((hex >> 8) & 255) + 0.0722 * lin(hex & 255);
}
const contraste = (a: number, b: number) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);

describe.each(DOUCES)("lots TR2 à TR5 — lisibilité du thème doux %s (couleurs des tables, avant et après)", (theme, palette) => {
  const ancien = paletteP1(palette, PALETTE_DEFS[palette]);
  const ligne = THEMES_DOUX[palette]!;
  /** [élément, ses couleurs avant, après]. La route : ses deux tons. */
  const contre: readonly (readonly [string, readonly number[], readonly number[]])[] = [
    ["rebords (bords de piste, murs)", [ancien.wallA, ancien.wallB], ligne.rebords],
    ["marquage central", [ancien.dash], [ancien.dash]],
    ["plaque de boost", [ancien.boost], [ancien.boost]],
    ["plaque super turbo", [ROUGE_PISTE], [ROUGE_PISTE]],
    ["obstacles (jaune)", [COULEURS_OBSTACLE.jaune], [COULEURS_OBSTACLE.jaune]],
    ["obstacles (acier)", [COULEURS_OBSTACLE.acier], [COULEURS_OBSTACLE.acier]],
    ["points de passage", [ancien.checkpoint], [ancien.checkpoint]],
  ];

  it("chaque élément reste distinct de la route : ΔE 2000 > 12, le seuil des tests existants", () => {
    const releve: string[] = [];
    for (const [nom, avant, apres] of contre) {
      const mesure = (cs: readonly number[], route: readonly number[]) => [Math.min(...cs.flatMap((c) => route.map((r) => ecartCouleurs(c, r)))), Math.min(...cs.flatMap((c) => route.map((r) => contraste(c, r))))] as const;
      const a = mesure(avant, ancien.road);
      const b = mesure(apres, ligne.route);
      releve.push(`| ${nom} | ${a[0].toFixed(0)} · ${a[1].toFixed(2)} | ${b[0].toFixed(0)} · ${b[1].toFixed(2)} |`);
      expect(b[0], nom).toBeGreaterThan(12);
    }
    console.log(`lisibilité ${theme} (ΔE 2000 · rapport de contraste) :\n| élément | avant | après |\n${releve.join("\n")}`);
  });

  it("jamais l'orange de la voiture", () => {
    for (const c of [...ligne.rebords, ...ligne.cloture, ligne.remblai, ...ligne.terre, ...ligne.horizon, ...ligne.route, ...(ligne.lisere ?? []), ...(ligne.neons ?? [])]) expect(ecartCouleurs(LIVREE.orange, c), c.toString(16)).toBeGreaterThan(12);
  });
});


describe.each([["col", "alpin"], ["banquise", "neige"]] as const)("lot TR4 — glace et neige de piste du thème doux %s", (_theme, palette) => {
  const ligne = THEMES_DOUX[palette]!;
  const neige = ligne.remplacer!;

  it("la neige remplacée est bien celle de la piste", () => {
    expect(neige.map(([de]) => de)).toEqual([...SURFACE_COLORS.snow]);
  });

  it("la glace se distingue de la route, de la neige et de la luge ; ni elle ni la neige ne prennent l'orange de la voiture", () => {
    for (const g of ligne.glace!) {
      for (const autre of [...ligne.route, ...neige.map(([, vers]) => vers), ...SURFACE_COLORS.sled]) expect(ecartCouleurs(g, autre), `${g.toString(16)} / ${autre.toString(16)}`).toBeGreaterThan(12);
    }
    for (const c of [...ligne.glace!, ...neige.map(([, vers]) => vers)]) expect(ecartCouleurs(LIVREE.orange, c)).toBeGreaterThan(12);
  });
});

describe("lot TR5 — la lave du Volcan est la vedette sans se confondre", () => {
  const ligne = THEMES_DOUX.volcan!;
  const lave = [...ligne.lumiere.sol.map((c) => parseInt(c.slice(1), 16)), ...LAVE];
  const boost = paletteP1("volcan", PALETTE_DEFS.volcan).boost;

  it("ni l'orange de la voiture ni le jaune d'une plaque (ΔE 2000 > 12)", () => {
    for (const c of lave) {
      expect(ecartCouleurs(LIVREE.orange, c), c.toString(16)).toBeGreaterThan(12);
      expect(ecartCouleurs(boost, c), c.toString(16)).toBeGreaterThan(12);
    }
  });

  it("les rebords et le liseré ne sont pas de la lave", () => {
    for (const c of [...ligne.rebords, ...ligne.cloture, ...ligne.lisere!]) for (const l of lave) expect(ecartCouleurs(l, c)).toBeGreaterThan(12);
  });
});

/** Les seuils demandés par le lot TR5 (la route de TR4 les avait fait tomber). */
describe("lot TR5 — la relecture des dix thèmes", () => {
  const mini = (cs: readonly number[], route: readonly number[], f: (a: number, b: number) => number) => Math.min(...cs.flatMap((c) => route.map((r) => f(c, r))));

  it("la Ville : points de passage au moins à 1,6 de contraste, obstacles d'acier au moins à ΔE 20", () => {
    const { route } = THEMES_DOUX.ville!;
    expect(mini([paletteP1("ville", PALETTE_DEFS.ville).checkpoint], route, contraste)).toBeGreaterThanOrEqual(1.6);
    expect(mini([COULEURS_OBSTACLE.acier], route, ecartCouleurs)).toBeGreaterThanOrEqual(20);
  });

  it("la Banquise : les rebords se détachent mieux de la route qu'à TR4 (au moins 1,8)", () => {
    const { route, rebords } = THEMES_DOUX.neige!;
    expect(mini(rebords, route, contraste)).toBeGreaterThanOrEqual(1.8);
  });
});

describe("lot TR3 — le décor doux suit les règles de pose (lot 37)", () => {
  it.each(DOUCES)("%s : aucune faute sur 6 circuits", { timeout: 120_000 }, async (theme, palette) => {
    installer(DECORS);
    const decor = (await DECORS[palette]()).DECOR;
    for (const c of circuitsDuTest([theme], 6)) {
      const log = new PoseLog();
      geometrieP1(c.track, palette, { log, headless: true, decor, pas: [BORD, DOUX] });
      expect(verifier(c, log.poses, decor.theme.terrain, THEMES_DOUX[palette]!.rebordHaut).slice(0, 4).map((f) => `${f.jour} ${f.kind} (bloc ${f.block}) : ${f.regle} — ${f.detail}`)).toEqual([]);
    }
  });
});
