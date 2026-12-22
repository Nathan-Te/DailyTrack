import "./calendrier";
import { DEFAULT_JUMP_PARAMS, JUMP_SIM_VERSION, MODULES, UNITS_PER_TILE, initialAttempt, isHazardPiece, moduleSolutions, stepAttempt, variantExigence, type AttemptState, type Level } from "@cdj/jump-sim";
import { Group } from "three";
import { describe, expect, it } from "vitest";
import { buildQuery, CIBLES, DEFAULT_ADMIN, PRESETS } from "../src/adminLogic";
import { soundFor } from "../src/audioLogic";
import { createBeastArt } from "../src/course-ennemis";
import { BEAST_LOOKS, buildBoulderArt, buildChainTileArt, buildFlyerArt, buildHatchArt, buildHopperArt, buildSpikyArt, buildWingArt } from "../src/ennemiSkins";
import { eventsBetween, type GameEvent } from "../src/events";
import { BACS, BAC_ENNEMIS, buildBac, TAG_LABELS } from "../src/modulesInfo";
import { THEME_NAMES } from "../src/themes";
import { readUrlOptions, URL_OPTIONS } from "../src/urlOptions";

const nouveaux = MODULES.filter((m) => isHazardPiece(m.tags));

/** Les évènements entendus par un héros posé à la tuile (`col`, `row`) pendant que l'horloge tourne : les annonces ne portent qu'à portée (`CANNON_SIGHT`). */
function evenements(level: Level, col: number, row: number, ticks: number): GameEvent[] {
  let s: AttemptState = initialAttempt(level);
  const out: GameEvent[] = [];
  const la = (x: AttemptState): AttemptState => ({ ...x, player: { ...x.player, x: col * UNITS_PER_TILE, y: row * UNITS_PER_TILE } });
  for (let t = 0; t < ticks; t++) {
    const next = stepAttempt(s, t === 0 ? 2 : 0, level, DEFAULT_JUMP_PARAMS);
    out.push(...eventsBetween(la(s), la(next), level, DEFAULT_JUMP_PARAMS, t));
    s = next;
  }
  return out;
}

describe("`?bac=ennemis` (lot JM3)", () => {
  it("les seize morceaux des ennemis et dangers nouveaux, et eux seuls", () => {
    expect(nouveaux).toHaveLength(16);
    expect(BAC_ENNEMIS.map((b) => b.id).sort()).toEqual(nouveaux.map((m) => m.id).sort());
    expect(BACS.ennemis).toBe(BAC_ENNEMIS);
    for (const tag of ["volant", "sauteur", "epineux", "rocher", "chaine"]) expect(TAG_LABELS).toHaveProperty(tag);
  });

  it("les cinq découvertes d'abord, puis du plus simple au plus retors : l'exigence mesurée ne baisse jamais", () => {
    expect(BAC_ENNEMIS.slice(0, 5).map((b) => b.id)).toEqual(["volant-decouverte", "sauteur-decouverte", "epineux-decouverte", "rocher-decouverte", "chaine-decouverte"]);
    let last = 0;
    for (const b of BAC_ENNEMIS.slice(5)) {
      const e = variantExigence(moduleSolutions(b.id, b.variant));
      expect(e, `${b.id} v${b.variant}`).toBeGreaterThanOrEqual(last);
      last = e;
    }
  });

  it("s'assemble en un niveau de la version courante avec les trois ennemis, des boulets et des sols en chaîne", () => {
    const bac = buildBac("ennemis");
    expect(bac.pieces.map((p) => p.id)).toEqual(BAC_ENNEMIS.map((b) => b.id));
    expect(bac.level.simVersion).toBe(JUMP_SIM_VERSION);
    for (const kind of ["volant", "pique", "sauteur", "epineux"]) expect(bac.level.patrollers.some((p) => p.kind === kind), kind).toBe(true);
    expect(bac.level.boulders.length).toBeGreaterThan(0);
    expect(bac.level.chains.length).toBeGreaterThan(0);
  });

  it("l'adresse, la page d'outils et son préréglage", () => {
    expect(readUrlOptions("?bac=ennemis").bac).toBe("ennemis");
    expect(URL_OPTIONS.some((o) => o.name === "bac" && o.values.includes("ennemis"))).toBe(true);
    expect(CIBLES).toContain("bac-ennemis");
    expect(buildQuery({ ...DEFAULT_ADMIN, cible: "bac-ennemis" }, { restreint: false, aujourdhui: "2026-12-29" })).toContain("bac=ennemis");
    expect(PRESETS.some((x) => x.state.cible === "bac-ennemis")).toBe(true);
  });
});

describe("les annonces et les sons", () => {
  it("chaque plongée, chaque bond et chaque lâcher de boulet est annoncé avant, avec un son", () => {
    const level = buildBac("ennemis").level;
    const pique = level.patrollers.find((p) => p.kind === "pique")!;
    const sauteur = level.patrollers.find((p) => p.kind === "sauteur")!;
    const rocher = level.boulders[0]!;
    const entendus = [
      ...evenements(level, pique.col, pique.row, 1200).filter((e) => e.kind === "piqueAmorce"),
      ...evenements(level, sauteur.col, sauteur.row, 1200).filter((e) => e.kind === "bondAmorce"),
      ...evenements(level, rocher.col, rocher.row, 1200).filter((e) => e.kind === "rocherAmorce" || e.kind === "rocherLache"),
    ];
    for (const kind of ["piqueAmorce", "bondAmorce", "rocherAmorce", "rocherLache"] as const) {
      expect(entendus.some((e) => e.kind === kind), kind).toBe(true);
      expect(soundFor(entendus.find((e) => e.kind === kind)!), kind).not.toBeNull();
    }
  });
});

describe("le dessin", () => {
  it("chaque thème a son allure : drone, ressort et mine à l'usine et au néon, bêtes ailleurs", () => {
    for (const theme of THEME_NAMES) {
      const look = BEAST_LOOKS[theme];
      expect(look.machine, theme).toBe(theme === "usine" || theme === "neon");
      for (const build of [buildFlyerArt, buildWingArt, buildHopperArt, buildSpikyArt, buildBoulderArt, buildHatchArt, buildChainTileArt]) {
        const art = build(look);
        expect(art.pos.length, `${theme} ${build.name}`).toBeGreaterThan(0);
        expect(art.pos.every(Number.isFinite)).toBe(true);
        // Un triangle dessiné dans le sens des aiguilles est éliminé par le rendu : la forme manque à l'écran (les ailes du volant).
        for (let k = 0; k < art.idx.length; k += 3) {
          const [p, q, r] = [0, 1, 2].map((n) => art.idx[k + n]! * 3) as [number, number, number];
          const aire = (art.pos[q]! - art.pos[p]!) * (art.pos[r + 1]! - art.pos[p + 1]!) - (art.pos[r]! - art.pos[p]!) * (art.pos[q + 1]! - art.pos[p + 1]!);
          expect(aire, `${theme} ${build.name} triangle ${k / 3}`).toBeGreaterThan(-1e-9);
        }
      }
    }
  });

  it("dessine les nouveautés d'un niveau, et rien pour un niveau qui n'en a pas", () => {
    const level = buildBac("ennemis").level;
    const art = createBeastArt(new Group(), level, "foret")!;
    const s = initialAttempt(level);
    art.update(s, s, 1, 1, 0, true);
    expect(art.stats.enemies.filter(Boolean)).toHaveLength(level.patrollers.filter((p) => p.kind).length);
    expect(art.stats.chains).toHaveLength(level.chains.length);
    expect(createBeastArt(new Group(), { ...level, patrollers: [], boulders: [], chains: [] }, "foret")).toBeNull();
  });
});
