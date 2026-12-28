import "./calendrier";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { TILE_ICE, isSpikeTile, parseLevel, type Level } from "@cdj/jump-sim";
import { PIQUE, STEP, squashScale, trianglesDePiques } from "@cdj/visuels/plateformes";
import { describe, expect, it } from "vitest";
import { depthMap, isMatterTile, neighbourMask, tileShape } from "../src/autotile";
import { contrastRatio } from "../src/contrast";
import { LIGNES_VOLUME } from "../src/course-volume";
import { keepouts, nearestKeepout } from "../src/decor";
import { layerOffset } from "../src/parallax";
import { beltDirection } from "../src/surfaceArt";
import { HAZARD, PLAYER, THEMES, THEME_NAMES } from "../src/themes";
import { sensDuPic } from "../src/tileArt";
import { peindrePics } from "../src/volume/pics";
import type { Outils } from "../src/volume/prete";
import { TUILE_GLACE, peindreTerrain } from "../src/volume/terrain";

// Lot DA4 — la 2D en volume : qui a sa ligne, ce qu'on lit (contrastes), ce qu'on voit (rien ne dépasse de la collision) et la production inchangée.

const outils: Outils = { STEP, squashScale, BELT_BAND: 0.22, PIQUE_CERNE: PIQUE.cerne, trianglesDePiques, sensDuPic, depthMap, isMatterTile, neighbourMask, tileShape, keepouts, nearestKeepout, beltDirection, layerOffset };
const lignes = Object.entries(LIGNES_VOLUME);
const source = (f: string): string => readFileSync(join(import.meta.dirname, "..", "src", f), "utf8");

describe("un thème a sa ligne ou garde l'ancien décor", () => {
  it("la Forêt et le Néon ont une ligne ; l'Usine, la Glace, la Nuit et le Désert gardent leur décor", () => {
    expect(Object.keys(LIGNES_VOLUME).sort()).toEqual(["foret", "neon"]);
    expect(THEME_NAMES.filter((n) => !(n in LIGNES_VOLUME)).sort()).toEqual(["desert", "glace", "nuit", "usine"]);
  });
});

describe("lisibilité : les mêmes seuils (3:1), le trait sombre comptant comme le cerne du Désert", () => {
  /** Le plein atteint 3:1 sur le fond, ou bien le trait l'atteint et le plein se détache à 3:1 du trait. */
  const lit = (trait: number, plein: number, fond: number): boolean => contrastRatio(plein, fond) >= 3 || (contrastRatio(trait, fond) >= 3 && contrastRatio(plein, trait) >= 3);

  it.each(lignes)("%s : le danger, Jumpy et les étoiles contre le ciel, les trois plans et le sol", (nom, l) => {
    for (const fond of [...l.ciel, ...l.plans.flat(), l.sol, l.profond]) {
      for (const [quoi, c] of [["pic", l.pics[1]], ["danger", HAZARD], ["Jumpy et étoile", PLAYER]] as const) expect(lit(l.trait, c, fond), `${nom} ${quoi} sur ${fond.toString(16)}`).toBe(true);
    }
  });

  it.each(lignes)("%s : les plateformes se détachent du ciel et des plans (≥ 1,45:1), les plans restent près du ciel (≤ 2,2:1)", (nom, l) => {
    for (const fond of [...l.ciel, ...l.plans.flat()]) expect(contrastRatio(l.sol, fond), `${nom} ${fond.toString(16)}`).toBeGreaterThanOrEqual(1.45);
    for (const c of l.plans.flat()) expect(contrastRatio(c, l.ciel[1]), `${nom} ${c.toString(16)}`).toBeLessThanOrEqual(2.2);
  });

  it.each(lignes)("%s : le rouge n'est qu'aux dangers, le jaune qu'à Jumpy et aux étoiles", (_nom, l) => {
    const rouge = (c: number): boolean => c >> 16 > 150 && ((c >> 8) & 255) < 120 && (c & 255) < 130;
    const jaune = (c: number): boolean => c >> 16 > 200 && ((c >> 8) & 255) > 160 && (c & 255) < 110;
    for (const c of [l.sol, l.profond, l.clair, l.lueur, ...l.garniture, ...l.ciel, ...l.plans.flat()]) expect(rouge(c) || jaune(c), c.toString(16)).toBe(false);
  });
});

/** La boîte de chaque triangle d'une peinture opaque. */
function sommets(p: { geometrie(): { getAttribute(n: string): { count: number; getX(i: number): number; getY(i: number): number; getW(i: number): number } } }): [number, number, number][] {
  const g = p.geometrie();
  const pos = g.getAttribute("position");
  const col = g.getAttribute("color");
  return Array.from({ length: pos.count }, (_, i) => [pos.getX(i), pos.getY(i), col.getW(i)]);
}

const NIVEAU: Level = parseLevel(["..........", "..........", ".S.....F..", "####^^####", "##########"].join("\n"));

describe("ce qu'on voit est ce qui tue", () => {
  it("le code de la glace est celui de la simulation", () => expect(TUILE_GLACE).toBe(TILE_ICE));

  it("le sol ne dépasse pas ses tuiles ; seuls de petits brins montent au-dessus (0,14 tuile), loin des dangers", () => {
    for (const [nom, l] of lignes) {
      const t = peindreTerrain(NIVEAU, l, { glace: THEMES.foret.tiles.ice, tapis: THEMES.foret.tiles.belt, simple: false }, outils);
      for (const tr of t) {
        for (const [x, y] of sommets(tr.plein)) {
          expect(x, nom).toBeGreaterThanOrEqual(0);
          expect(x, nom).toBeLessThanOrEqual(NIVEAU.width);
          // La rangée 3 commence à y = −3 : au-dessus, des brins seulement.
          expect(y, nom).toBeLessThanOrEqual(-3 + 0.14 + 1e-9);
          if (y > -3 + 1e-9) expect(x < 4 - 1.5 || x > 6 + 1.5, `${nom} brin près d'un pic en x = ${x}`).toBe(true);
        }
      }
    }
  });

  it("les pics gardent la silhouette d'avant (les mêmes triangles et le même cerne)", () => {
    const pics = NIVEAU.tiles.filter((v) => isSpikeTile(v)).length;
    expect(pics).toBe(2);
    for (const [, l] of lignes) {
      const tout = sommets(peindrePics(NIVEAU, l, true, outils));
      const cerne = trianglesDePiques(NIVEAU, sensDuPic, PIQUE.cerne);
      const xs = cerne.filter((_v, i) => i % 3 === 0);
      const ys = cerne.filter((_v, i) => i % 3 === 1);
      for (const [x, y] of tout) {
        expect(x).toBeGreaterThanOrEqual(Math.min(...xs) - 1e-6);
        expect(x).toBeLessThanOrEqual(Math.max(...xs) + 1e-6);
        expect(y).toBeGreaterThanOrEqual(Math.min(...ys) - 1e-6);
        expect(y).toBeLessThanOrEqual(Math.max(...ys) + 1e-6);
      }
    }
  });
});

describe("la production ne change pas (la cover mise à part)", () => {
  const main = source("main.ts");

  it("le volume n'est importé que hors production et hors CrazyGames, par un seul `import()`", () => {
    expect(main.match(/import\("\.\/course-volume"\)/g)).toHaveLength(1);
    expect(main).toMatch(/\(import\.meta\.env\.VITE_PRODUCTION as string \| undefined\) !== "1" && !MENU_CRAZYGAMES && [^\n]*\n\s*\? await Promise\.race\(\[import\("\.\/course-volume"\)/);
  });

  it("l'ancien dessin remplacé est pris avant le premier élément du niveau (sinon le volume les enlèverait avec le sol)", () => {
    const scene = source("scene.ts");
    const pris = scene.indexOf("const ancien = options.volume ? world.children.slice()");
    expect(pris).toBeGreaterThan(scene.indexOf("creerPiques(level"));
    for (const element of ["const crumbles =", "createDynamicBlocks(world", "const springs =", "createSawArt(world", "const finish =", "const checkpoints ="]) expect(scene.indexOf(element), element).toBeGreaterThan(pris);
  });

  it("la scène et le reste du premier chargement n'importent rien du volume (types seuls)", () => {
    for (const f of ["scene.ts", "main.ts"]) expect(source(f), f).not.toMatch(/^import (?!type)[^\n]*(course-volume|\/volume\/)/m);
  });

  it("le morceau à la demande n'importe aucune valeur du jeu (le premier chargement ne serait plus le même)", () => {
    for (const f of ["course-volume.ts", ...["fond", "jumpy", "lignes", "outils", "peinture", "pics", "prete", "terrain", "volume"].map((n) => `volume/${n}.ts`)]) {
      for (const m of source(f).matchAll(/^import (?!type )[^\n]* from "([^"]+)";/gm)) expect(m[1] === "three" || /^\.\/(volume\/)?[a-z]+$/.test(m[1]!), `${f} importe ${m[1]}`).toBe(true);
    }
  });
});
