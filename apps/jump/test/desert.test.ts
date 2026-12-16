import "./calendrier";
import {
  ATTEMPT_RUNNING,
  DART_GRAVITY,
  DART_LIFT,
  DEATH_DART,
  DEATH_SAND,
  DEATH_SCORPION,
  DEFAULT_JUMP_PARAMS,
  JUMP_SIM_VERSION,
  MODULES,
  PLAYER_HEIGHT,
  SCORPION_WARN,
  SINK_TICKS,
  UNITS_PER_TILE,
  dartBox,
  initialAttempt,
  sectionClock,
  statueDartAges,
  type AttemptState,
  type Level,
} from "@cdj/jump-sim";
import { readFileSync, readdirSync } from "node:fs";
import { Group } from "three";
import { describe, expect, it } from "vitest";
import { BACS, BAC_DESERT, buildBac, galleryOrder } from "../src/modulesInfo";
import { DEFAULT_ADMIN, PRESETS, buildQuery } from "../src/adminLogic";
import { soundFor } from "../src/audioLogic";
import { cannonQ } from "../src/cannon";
import { createCannonArt } from "../src/course-canons";
import { createDesertArt } from "../src/course-desert";
import { SINK_COVER, dartAngle, scorpionTail, sinkHeight } from "../src/desert";
import { causeName, eventsBetween, type GameEvent } from "../src/events";
import { CAUSES_MORT } from "../src/sensationsLogique";
import { readUrlOptions } from "../src/urlOptions";

// Lot JC2 : le côté jeu du Désert (adresse d'essai `?bac=desert`, dessin des sables, tourbillons, statues, dards et scorpions, événements et sons). La simulation est testée dans `packages/jump-sim`.

const T = UNITS_PER_TILE;
const P = DEFAULT_JUMP_PARAMS;
const bac = buildBac("desert");
const level: Level = bac.level;
const running = (time: number, extra: Partial<AttemptState> = {}): AttemptState => ({ ...initialAttempt(level), status: ATTEMPT_RUNNING, time, ...extra });
/** L'état au temps `time`, le joueur posé au point (x, y) en tuiles. */
const at = (time: number, x: number, y: number): AttemptState => {
  const s = running(time);
  return { ...s, player: { ...s.player, x: Math.round(x * T), y: Math.round(y * T), ground: 1 } };
};

describe("le bac d'essai `?bac=desert`", () => {
  it("l'adresse est lue, déclarée à la page d'outils et écrite par elle", () => {
    expect(readUrlOptions("?bac=desert").bac).toBe("desert");
    expect(readUrlOptions("?bac=desert").daily).toBe(false);
    expect(readUrlOptions("?bac=desert&module=desert-gue").bac).toBeNull();
    expect(buildQuery({ ...DEFAULT_ADMIN, cible: "bac-desert", hitbox: true }, { restreint: true, aujourdhui: "2026-12-16" })).toBe("bac=desert&debug&hitbox");
    expect(PRESETS.some((p) => p.state.cible === "bac-desert")).toBe(true);
  });

  it("les quatorze morceaux du Désert, et eux seuls, du plus simple au plus retors (l'exigence ne baisse jamais)", () => {
    const attendus = MODULES.filter((m) => m.theme === "desert").map((m) => m.id).sort();
    expect(attendus).toHaveLength(14);
    expect(BAC_DESERT.map((b) => b.id).sort()).toEqual(attendus);
    expect(BACS.desert).toBe(BAC_DESERT);
    const info = new Map(galleryOrder().map((m) => [m.id, m]));
    const exigences = BAC_DESERT.map((b) => info.get(b.id)!.variants[b.variant]!.exigence);
    for (let i = 1; i < exigences.length; i++) expect(exigences[i]!, BAC_DESERT[i]!.id).toBeGreaterThanOrEqual(exigences[i - 1]!);
    expect(exigences[0]).toBe(1);
    expect(exigences[exigences.length - 1]).toBe(5);
  });

  it("le niveau assemblé est de la version courante, au thème désert, avec ses quatre dangers et un point de passage entre les morceaux", () => {
    expect(level.simVersion).toBe(JUMP_SIM_VERSION);
    expect(bac.levelId).toBe("bac-desert");
    expect(bac.theme).toBe("desert");
    expect(buildBac("canons").theme).toBeNull();
    expect(level.sections).toHaveLength(BAC_DESERT.length);
    expect(level.sand).toBeTruthy();
    expect(level.whirls.length).toBeGreaterThanOrEqual(2);
    expect(level.statues.length).toBeGreaterThanOrEqual(2);
    expect(level.patrollers.filter((p) => p.scorpion).length).toBeGreaterThanOrEqual(2);
    expect(level.checkpoints.length).toBe(BAC_DESERT.length - 1);
  });
});

describe("la logique pure du dessin", () => {
  it("le sable monte avec le temps passé dedans, jusqu'à SINK_COVER de la taille", () => {
    expect(sinkHeight(0)).toBe(0);
    expect(sinkHeight(SINK_TICKS)).toBeCloseTo((PLAYER_HEIGHT / T) * SINK_COVER, 12);
    expect(sinkHeight(SINK_TICKS * 3)).toBe(sinkHeight(SINK_TICKS));
    expect(sinkHeight(SINK_TICKS / 2)).toBeCloseTo(sinkHeight(SINK_TICKS) / 2, 12);
  });

  it("un dard monte d'abord puis retombe, dans son sens", () => {
    expect(Math.sin(dartAngle("d", 0))).toBeGreaterThan(0);
    expect(Math.cos(dartAngle("d", 0))).toBeGreaterThan(0);
    expect(Math.cos(dartAngle("g", 0))).toBeLessThan(0);
    expect(Math.sin(dartAngle("d", Math.ceil(DART_LIFT / DART_GRAVITY) + 1))).toBeLessThan(0);
  });

  it("la queue d'un scorpion s'annonce en montant avant de tuer", () => {
    const p = level.patrollers.find((q) => q.scorpion)!;
    const seen = Array.from({ length: p.cycle }, (_, t) => scorpionTail(p, t));
    expect(new Set(seen.map((l) => l.state))).toEqual(new Set(["repos", "annonce", "frappe"]));
    for (const l of seen.filter((x) => x.state === "annonce")) expect(l.rise).toBeLessThanOrEqual(1);
    for (let t = 1; t < p.cycle; t++) if (seen[t]!.state === "frappe") expect(seen[t - 1]!.state).not.toBe("repos");
    expect(seen.filter((l) => l.state === "annonce").length % SCORPION_WARN).toBe(0);
  });
});

describe("le dessin dans la scène", () => {
  const art = createDesertArt(new Group(), level, true)!;

  it("un niveau sans sable, tourbillon ni statue n'a rien à dessiner", () => {
    expect(createDesertArt(new Group(), buildBac("canons").level)).toBeNull();
  });

  it("chaque tourbillon a sa colonne, et chaque dard est dessiné au centre de sa boîte de la simulation", () => {
    let darts = 0;
    for (let t = 1; t < 900; t++) {
      const s = running(t);
      art.update(running(t - 1), s, 1, 1, t / 120, true);
      expect(art.stats.whirls).toHaveLength(level.whirls.length);
      const expected = level.statues.flatMap((c, i) => statueDartAges(level, s.sections, t, i).map((age) => ({ statue: i, box: dartBox(c, age) })));
      expect(art.stats.darts, `t=${t}`).toHaveLength(expected.length);
      art.stats.darts.forEach((d, k) => {
        const b = expected[k]!.box;
        expect(d.statue).toBe(expected[k]!.statue);
        expect(d.x * T).toBeCloseTo(b.x + b.w / 2, 6);
        expect(d.y * T).toBeCloseTo(b.y + b.h / 2, 6);
      });
      darts += expected.length;
    }
    expect(darts).toBeGreaterThan(0);
  });

  it("entre deux images (le jeu dessine à la fréquence de l'écran), un dard se place entre ses deux positions, sans jamais lever", () => {
    let seen = 0;
    for (let t = 1; t < 400; t++) {
      art.update(running(t - 1), running(t), 0.37, 1, t / 120, true);
      for (const d of art.stats.darts) {
        const c = level.statues[d.statue]!;
        const age = Math.floor(d.age);
        const a = dartBox(c, age);
        const b = dartBox(c, age + 1);
        const x = (a.x + (b.x - a.x) * (d.age - age) + a.w / 2) / T;
        expect(d.x, `t=${t}`).toBeCloseTo(x, 9);
        seen++;
      }
    }
    expect(seen).toBeGreaterThan(0);
  });

  it("le sable recouvre le personnage selon `sink`, et le carnage estompe les dangers à horloge", () => {
    const s = running(10, { sink: SINK_TICKS / 2 });
    art.update(running(9, { sink: SINK_TICKS / 2 }), s, 1, 0.4, 0, false);
    expect(art.stats.sink).toBeCloseTo(sinkHeight(SINK_TICKS / 2), 12);
    expect(art.stats.opacity).toBe(0.4);
    art.update(running(10), running(11), 1, 1, 0, false);
    expect(art.stats.sink).toBe(0);
    expect(art.stats.opacity).toBe(1);
  });

  it("les scorpions sont dessinés avec leur queue, dans l'habillage désert", () => {
    const cannons = createCannonArt(new Group(), level, "desert")!;
    const i = level.patrollers.findIndex((p) => p.scorpion);
    cannons.update(running(0), running(1), 1, 1, 0, true);
    expect(cannons.stats.tails[i]).not.toBeNull();
  });
});

describe("les événements et les sons", () => {
  const kinds = (prev: AttemptState, cur: AttemptState) => eventsBetween(prev, cur, level, P, 1);

  it("une statue s'annonce puis tire, entendue de près seulement", () => {
    const c = level.statues[0]!;
    const found = new Set<string>();
    for (let t = 1; t < c.cycle * 2 + 1; t++) {
      for (const e of kinds(at(t - 1, c.col, c.row), at(t, c.col, c.row))) if (e.kind === "dardAmorce" || e.kind === "dardTir") found.add(e.kind);
    }
    expect(found).toEqual(new Set(["dardAmorce", "dardTir"]));
    const tir = Array.from({ length: c.cycle * 2 }, (_, k) => k + 1).find((t) => cannonQ(c, sectionClock(level, running(t).sections, t, c.section)) === 0)!;
    expect(kinds(at(tir - 1, c.col + 200, c.row), at(tir, c.col + 200, c.row)).filter((e) => e.kind === "dardTir")).toHaveLength(0);
  });

  it("entrer dans les sables et dans un tourbillon s'entend", () => {
    const sand = kinds(running(5), running(6, { sink: 1 }));
    expect(sand.map((e) => e.kind)).toContain("sableDebut");
    const w = level.whirls[0]!;
    const inside = at(6, w.c0, w.r0 + 1);
    const hits = Array.from({ length: 2000 }, (_, t) => kinds(at(t + 1, w.c0 - 30, w.r0), { ...inside, time: t + 2 }).some((e) => e.kind === "tourbillonEntre"));
    expect(hits.some(Boolean)).toBe(true);
  });

  it("chaque événement du Désert a son son, et les trois morts leur nom et leur couleur", () => {
    const base = { tick: 0, source: "jeu" as const, x: 3, y: 3 };
    for (const kind of ["dardAmorce", "dardTir", "scorpionDard", "sableDebut", "sableSort", "tourbillonEntre"]) {
      const e = { ...base, kind, index: 0, dir: "d", vol: 1 } as GameEvent;
      expect(soundFor(e), kind).not.toBeNull();
    }
    const mort = (cause: string) => JSON.stringify(soundFor({ ...base, kind: "mort", cause } as GameEvent)!.layers);
    const names = [DEATH_DART, DEATH_SCORPION, DEATH_SAND].map(causeName);
    expect(names).toEqual(["dard", "scorpion", "sable"]);
    for (const n of names) {
      expect(mort(n), n).not.toBe(mort("pic"));
      expect(CAUSES_MORT).toContain(n);
    }
    expect(new Set(names.map(mort)).size).toBe(3);
  });
});

describe("le Désert clair : les mécaniques que ses contrastes ne couvrent pas n'y entrent jamais", () => {
  it("aucun morceau du Désert (ni sans thème) n'a de vent, de laser, de bloc clignotant ou alterné : `blocks`, `lasers` et `vent` ne jugent que les thèmes sombres", () => {
    const dossier = new URL("../../../packages/jump-sim/modules/", import.meta.url);
    let vus = 0;
    for (const f of readdirSync(dossier).filter((x) => x.endsWith(".txt"))) {
      const lignes = readFileSync(new URL(f, dossier), "utf8").split(/\r?\n/);
      const theme = lignes.find((l) => l.startsWith("theme:"))?.slice(6).trim();
      if (theme !== undefined && theme !== "desert") continue;
      vus++;
      for (const l of lignes) {
        expect(/^(vent|laser|clignote|alterne)\b/.test(l), `${f} : ${l}`).toBe(false);
        // Les rangées de la grille : ni bloc clignotant (b, d) ni alterné (A, B).
        if (/^[.#]/.test(l)) expect(/[bdAB]/.test(l), `${f} : ${l}`).toBe(false);
      }
    }
    expect(vus).toBeGreaterThanOrEqual(14);
  });
});
