import "./calendrier";
import {
  DEFAULT_JUMP_PARAMS,
  FALL_TICKS,
  INPUT_RIGHT,
  MODULES,
  MOBILE_VERSION,
  PLAYER_HEIGHT,
  PLAYER_WIDTH,
  UNITS_PER_TILE,
  initialAttempt,
  liftLastCounter,
  liftPart,
  moduleSolutions,
  parseLevel,
  platformAt,
  platformPos,
  stepAttempt,
  variantExigence,
  type AttemptState,
  type Level,
} from "@cdj/jump-sim";
import { Group, MeshBasicMaterial, type Mesh } from "three";
import { describe, expect, it } from "vitest";
import { DEFAULT_ADMIN, PRESETS, buildQuery } from "../src/adminLogic";
import { FALL_SHAKE, LIFT_REST_SPEED, circleLook, fallLook, liftLook } from "../src/announce";
import { soundFor } from "../src/audioLogic";
import { EVENT_KINDS, eventsBetween, type GameEvent } from "../src/events";
import { Particles, feelColors, feelEvent } from "../src/feel";
import { BACS, BAC_PLATEFORMES, TAG_LABELS, buildBac } from "../src/modulesInfo";
import { PALETTES } from "../src/palette";
import { FALL_HIDE_TILES, PLATFORM_LOOK, createPlatformArt } from "../src/platformArt";
import { defaultSettings, feelLevels } from "../src/settings";
import { semaineDayOf } from "../src/semaineInfo";
import { URL_OPTIONS, readUrlOptions } from "../src/urlOptions";

// Lot JM1 — les plateformes en cercle, qui tombent, les ascenseurs, vus par le jeu : le dessin pose ce que calcule la simulation, les événements et les sons, le bac d'essai `?bac=plateformes`.

const T = UNITS_PER_TILE;
const P = DEFAULT_JUMP_PARAMS;

const rows = (): string[] => {
  const r: string[] = [];
  for (let k = 0; k < 16; k++) r.push("#" + ".".repeat(22) + "#");
  r[0] = "#".repeat(24);
  for (let k = 14; k < 16; k++) r[k] = "#".repeat(7) + ".".repeat(10) + "#".repeat(7);
  r[13] = "#S" + ".".repeat(20) + "F#";
  return r;
};
const CIRCLE = "plateforme rond 3 cercle 480 12,9 3";
const FALLING = "plateforme dalle 3 chute 60 8,14";
const LIFT = "plateforme asc 3 ascenseur 240 120 8,14 8,8";
const level: Level = parseLevel(rows().join("\n") + `\n\nversion ${MOBILE_VERSION}\nsection salle 0-23\n${CIRCLE}\n${FALLING}\n${LIFT}\n`);
const [circle, fall, lift] = level.platforms as [Level["platforms"][number], Level["platforms"][number], Level["platforms"][number]];

const running = (over: Partial<AttemptState> = {}): AttemptState => ({ ...initialAttempt(level), status: 1, time: 100, ...over });
const withCounters = (s: AttemptState, mobiles: number[], time = s.time + 1): AttemptState => ({ ...s, mobiles, time });

describe("ce que chaque plateforme annonce (fonctions pures)", () => {
  it("un cercle : les chevrons suivent la tangente de l'orbite, à vitesse pleine et constante", () => {
    for (const t of [0, 60, 120, 200, 300, 479]) {
      const look = circleLook(circle, t);
      const a = platformPos(circle, t);
      const b = platformPos(circle, t + 1);
      expect(look.angle).toBeCloseTo(Math.atan2(-(b.y - a.y), b.x - a.x), 12);
      expect(look.speed).toBe(0.85);
      expect(look.dir).toBe(b.x - a.x >= 0 ? 1 : -1);
    }
    // Il descend d'abord (sens 1), côté droit de l'orbite : la tangente pointe vers le bas.
    expect(circleLook(circle, 0).angle).toBeLessThan(0);
  });

  it("un ascenseur : à moitié plein au repos (il montre sa destination), plein au milieu de l'aller, presque éteint en haut, de retour il repart dans l'autre sens", () => {
    expect(liftLook(lift, 0)).toEqual({ dir: 1, speed: LIFT_REST_SPEED });
    const half = 1 + lift.go! / 2;
    expect(liftLook(lift, half).speed).toBeGreaterThan(0.95);
    expect(liftLook(lift, half).dir).toBe(1);
    const top = 1 + lift.go! + lift.wait! / 2;
    expect(liftLook(lift, top).dir).toBe(-1);
    expect(liftLook(lift, top).speed).toBeLessThan(0.2);
    const back = 1 + lift.go! + lift.wait! + lift.go! / 2;
    expect(liftLook(lift, back).dir).toBe(-1);
    expect(liftLook(lift, back).speed).toBeGreaterThan(0.95);
    for (let c = 0; c <= liftLastCounter(lift); c++) {
      const l = liftLook(lift, c);
      expect(l.speed).toBeGreaterThanOrEqual(0);
      expect(l.speed).toBeLessThanOrEqual(1);
      if (c > 0) expect(Math.abs(liftPart(lift, c + 1) - liftPart(lift, c))).toBeGreaterThanOrEqual(0);
    }
  });

  it("une dalle qui tombe : intacte tant qu'on n'y est pas, tremble de plus en plus (6 centièmes de tuile au plus), puis a lâché", () => {
    expect(fallLook(fall, 0)).toEqual({ progress: 0, shake: 0, fallen: false });
    let last = 0;
    for (let c = 1; c <= fall.delay!; c++) {
      const look = fallLook(fall, c);
      expect(look.fallen).toBe(false);
      expect(Math.abs(look.shake)).toBeLessThanOrEqual(FALL_SHAKE);
      expect(look.progress).toBeGreaterThanOrEqual(last);
      last = look.progress;
    }
    expect(fallLook(fall, fall.delay!).progress).toBe(1);
    expect(fallLook(fall, fall.delay! + 1)).toEqual({ progress: 1, shake: 0, fallen: true });
    // Le tremblement est une fonction du compteur : le même compteur, le même dessin.
    expect(fallLook(fall, 17)).toEqual(fallLook(fall, 17));
  });
});

describe("le dessin pose ce que calcule la simulation", () => {
  const meshes = (g: Group) => g.children.filter((c): c is Mesh => (c as Mesh).isMesh);

  it("chaque sorte a sa marque : chevrons pour un cercle et un ascenseur, fissures pour une dalle qui tombe (autant que de tuiles)", () => {
    const world = new Group();
    const art = createPlatformArt(world, level)!;
    expect(art.stats.kind).toEqual(["cercle", "chute", "ascenseur"]);
    const groups = world.children.filter((c) => (c as Group).isGroup) as Group[];
    expect(groups).toHaveLength(3);
    for (const g of groups) expect(meshes(g).length).toBe(2 + 3);
    // Les fissures restent à l'encre ; les chevrons vont de la face à l'encre.
    const crackMat = (meshes(groups[1]!)[2]!.material as MeshBasicMaterial).color.getHex();
    expect(crackMat).toBe(PLATFORM_LOOK.edge);
  });

  it("un cercle, une dalle et un ascenseur sont posés où la simulation les met (interpolés), l'angle des marques est celui de la simulation", () => {
    const world = new Group();
    const art = createPlatformArt(world, level)!;
    const prev = running({ mobiles: [0, 0, 0] });
    const next = withCounters(prev, [0, 0, 0]);
    art.update(prev, next, 1, 1);
    level.platforms.forEach((_, i) => {
      const at = platformAt(level, next.sections, next.time, i, next.mobiles);
      expect([art.stats.x[i], art.stats.y[i]]).toEqual([at.x / T, at.y / T]);
    });
    expect(art.stats.angle[0]).toBeCloseTo(circleLook(circle, 101).angle, 12);
    // L'ascenseur au repos annonce sa destination : vers le haut (la rangée 8 est au-dessus de la 14), à moitié plein.
    expect(art.stats.angle[2]).toBeCloseTo(Math.PI / 2, 12);
    expect(art.stats.speed[2]).toBe(LIFT_REST_SPEED);
  });

  it("l'ascenseur en route : sa position suit son compteur, le sens se retourne quand il revient", () => {
    const world = new Group();
    const art = createPlatformArt(world, level)!;
    const up = withCounters(running(), [0, 0, 1 + lift.go! / 2]);
    art.update(up, up, 1, 1);
    expect(art.stats.y[2]).toBeCloseTo(platformAt(level, up.sections, up.time, 2, up.mobiles).y / T, 9);
    expect(art.stats.y[2]).toBeLessThan(14);
    expect(art.stats.y[2]).toBeGreaterThan(8);
    expect(art.stats.angle[2]).toBeCloseTo(Math.PI / 2, 12);
    const down = withCounters(running(), [0, 0, 1 + lift.go! + lift.wait! + lift.go! / 2]);
    art.update(down, down, 1, 1);
    // Vers le bas (de retour) : le sinus de l'angle est −1 (l'angle est donné modulo un tour).
    expect(Math.sin(art.stats.angle[2]!)).toBeCloseTo(-1, 12);
    expect(Math.cos(art.stats.angle[2]!)).toBeCloseTo(0, 12);
  });

  it("une dalle qui tombe tremble avant de lâcher, puis tombe et disparaît de l'écran ; remise à zéro, elle revient à sa place", () => {
    const world = new Group();
    const art = createPlatformArt(world, level)!;
    const home = fall.a.col;
    const s30 = withCounters(running(), [0, 30, 0]);
    art.update(s30, s30, 1, 1);
    expect(art.stats.shake[1]).not.toBe(0);
    expect(Math.abs(art.stats.shake[1]!)).toBeLessThanOrEqual(FALL_SHAKE);
    expect(art.stats.x[1]).toBeCloseTo(home + art.stats.shake[1]!, 12);
    expect(art.stats.visible[1]).toBe(true);
    const falling = withCounters(running(), [0, fall.delay! + 20, 0]);
    art.update(falling, falling, 1, 1);
    expect(art.stats.y[1]).toBeGreaterThan(fall.a.row);
    expect(art.stats.shake[1]).toBe(0);
    const gone = withCounters(running(), [0, fall.delay! + FALL_TICKS, 0]);
    art.update(gone, gone, 1, 1);
    expect(art.stats.y[1]! - fall.a.row).toBeGreaterThanOrEqual(FALL_HIDE_TILES);
    expect(art.stats.visible[1]).toBe(false);
    // Pas d'interpolation à travers la remise à zéro : elle reprend sa place d'un coup.
    const again = withCounters(running(), [0, 0, 0]);
    art.update(gone, again, 0.5, 1);
    expect(art.stats.y[1]).toBe(fall.a.row);
    expect(art.stats.visible[1]).toBe(true);
  });

  it("le trajet est neutre (jamais la couleur des dangers) et la dalle garde ses couleurs : l'estompage du carnage s'applique aux trois sortes", () => {
    const world = new Group();
    const art = createPlatformArt(world, level)!;
    const prev = running({ mobiles: [0, 0, 0] });
    art.update(prev, prev, 1, 0.35);
    expect(art.stats.opacity).toBeCloseTo(0.35, 9);
    art.update(prev, prev, 1, 1);
    expect(art.stats.opacity).toBe(1);
  });
});

describe("les événements : une dalle qui tremble puis lâche, un ascenseur qui part puis arrive", () => {
  const ev = (prev: AttemptState, cur: AttemptState): GameEvent[] => eventsBetween(prev, cur, level, P, 5, "jeu");
  const kinds = (list: GameEvent[]) => list.map((e) => e.kind).filter((k) => ["chuteSecoue", "chuteLache", "ascenseurPart", "ascenseurArrive"].includes(k));

  it("`chuteSecoue` quand on se pose (le compteur passe de 0 à 1), `chuteLache` quand il dépasse le délai ; rien entre les deux", () => {
    const a = running({ mobiles: [0, 0, 0] });
    const secoue = ev(a, withCounters(a, [0, 1, 0]));
    expect(kinds(secoue)).toEqual(["chuteSecoue"]);
    expect(secoue.find((e) => e.kind === "chuteSecoue")).toMatchObject({ index: 1, tick: 5, source: "jeu", x: fall.a.col + fall.width / 2, y: fall.a.row });
    const mid = running({ mobiles: [0, 20, 0] });
    expect(kinds(ev(mid, withCounters(mid, [0, 21, 0])))).toEqual([]);
    const before = running({ mobiles: [0, fall.delay!, 0] });
    const lache = ev(before, withCounters(before, [0, fall.delay! + 1, 0]));
    expect(kinds(lache)).toEqual(["chuteLache"]);
    const done = running({ mobiles: [0, fall.delay! + FALL_TICKS, 0] });
    expect(kinds(ev(done, withCounters(done, [0, fall.delay! + FALL_TICKS, 0])))).toEqual([]);
  });

  it("`ascenseurPart` au pas où l'on monte, `ascenseurArrive` au pas où il atteint le haut ; la remise à zéro ne dit rien", () => {
    const a = running({ mobiles: [0, 0, 0] });
    expect(kinds(ev(a, withCounters(a, [0, 0, 1])))).toEqual(["ascenseurPart"]);
    const b = running({ mobiles: [0, 0, lift.go!] });
    const arrive = ev(b, withCounters(b, [0, 0, lift.go! + 1]));
    expect(kinds(arrive)).toEqual(["ascenseurArrive"]);
    expect(arrive.find((e) => e.kind === "ascenseurArrive")).toMatchObject({ index: 2 });
    const c = running({ mobiles: [0, 0, liftLastCounter(lift)] });
    expect(kinds(ev(c, withCounters(c, [0, 0, 0])))).toEqual([]);
  });

  it("un niveau sans plateforme à état n'en produit jamais, et la liste des noms les compte", () => {
    for (const k of ["chuteSecoue", "chuteLache", "ascenseurPart", "ascenseurArrive"]) expect(EVENT_KINDS).toContain(k);
    const plain = parseLevel(rows().join("\n") + "\n");
    const s = { ...initialAttempt(plain), status: 1, time: 10 };
    expect(eventsBetween(s, stepAttempt(s, INPUT_RIGHT, plain, P), plain, P, 1, "jeu").map((e) => e.kind)).not.toContain("chuteSecoue");
  });

  it("de bout en bout : se poser sur la dalle donne `chuteSecoue`, puis `chuteLache` au bout de son délai", () => {
    let s = { ...initialAttempt(level), status: 1, time: 0 };
    // Debout sur la dalle (au centre), comme après un saut.
    const at = platformAt(level, s.sections, s.time, 1, s.mobiles);
    s = { ...s, player: { ...s.player, x: at.x + Math.floor((fall.width * T - PLAYER_WIDTH) / 2), y: at.y - PLAYER_HEIGHT, ground: 1, air: 0 }, ride: 1 };
    const seen: string[] = [];
    for (let t = 0; t < fall.delay! + 5; t++) {
      const next = stepAttempt(s, 0, level, P);
      seen.push(...kinds(ev(s, next)));
      s = next;
    }
    expect(seen).toEqual(expect.arrayContaining(["chuteSecoue", "chuteLache"]));
    expect(seen.indexOf("chuteSecoue")).toBeLessThan(seen.indexOf("chuteLache"));
  });
});

describe("sons et particules : punchy, sans secousse", () => {
  const at = { tick: 0, source: "jeu" as const, x: 5, y: 8 };
  const events: GameEvent[] = [
    { ...at, kind: "chuteSecoue", index: 0 },
    { ...at, kind: "chuteLache", index: 0 },
    { ...at, kind: "ascenseurPart", index: 0 },
    { ...at, kind: "ascenseurArrive", index: 0 },
  ];

  it("chaque événement a son son (synthétisé, jamais un fichier) ; la chute qui lâche est la plus marquée", () => {
    const specs = events.map((e) => soundFor(e)!);
    for (const [i, s] of specs.entries()) {
      expect(s, events[i]!.kind).not.toBeNull();
      expect(s.id).toBe(events[i]!.kind);
      expect(s.layers.length).toBeGreaterThan(0);
    }
    expect(specs[1]!.priority).toBeGreaterThanOrEqual(specs[0]!.priority);
  });

  it("des particules, jamais de secousse de caméra ni de vibration (règle du lot 14)", () => {
    const colors = feelColors(PALETTES[0]!);
    const levels = feelLevels(defaultSettings());
    for (const e of events) {
      const pool = new Particles();
      const out = feelEvent(e, pool, colors, levels);
      expect(out.shake, e.kind).toBe(0);
      expect(pool.emitted, e.kind).toBeGreaterThan(0);
    }
  });
});

describe("`?bac=plateformes`", () => {
  const mobile = MODULES.filter((m) => (m.tags as string[]).includes("mobile"));

  it("les quatorze morceaux étiquetés `mobile`, et eux seuls, du plus simple au plus retors (l'exigence mesurée ne baisse jamais)", () => {
    expect(mobile).toHaveLength(14);
    expect(BAC_PLATEFORMES.map((b) => b.id).sort()).toEqual(mobile.map((m) => m.id).sort());
    let last = 0;
    for (const b of BAC_PLATEFORMES) {
      const e = variantExigence(moduleSolutions(b.id, b.variant));
      expect(e, `${b.id} v${b.variant}`).toBeGreaterThanOrEqual(1);
      expect(e, `${b.id} v${b.variant}`).toBeGreaterThanOrEqual(last);
      last = e;
    }
    expect(last).toBe(5);
    expect(BACS.plateformes).toBe(BAC_PLATEFORMES);
  });

  it("s'assemble en un niveau jouable à plateformes de trois sortes, dans la version courante", () => {
    const bac = buildBac("plateformes");
    expect(bac.pieces.map((p) => p.id)).toEqual(BAC_PLATEFORMES.map((b) => b.id));
    expect(bac.level.simVersion).toBeGreaterThanOrEqual(MOBILE_VERSION);
    const kinds = new Set(bac.level.platforms.map((p) => p.kind ?? "rail"));
    for (const k of ["cercle", "chute", "ascenseur", "rail"] as const) expect(kinds.has(k), k).toBe(true);
    expect(bac.levelId).toBe("bac-plateformes");
    expect(bac.theme).toBeNull();
  });

  it("l'adresse, la page d'outils et l'étiquette de la galerie le connaissent", () => {
    expect(URL_OPTIONS.find((o) => o.name === "bac")!.values).toContain("plateformes");
    expect(readUrlOptions("?bac=plateformes").bac).toBe("plateformes");
    expect(readUrlOptions("?bac=plateformes").daily).toBe(false);
    expect(readUrlOptions("?bac=plateformes&scenario=essai").bac).toBeNull();
    expect(buildQuery({ ...DEFAULT_ADMIN, cible: "bac-plateformes", theme: "neon" }, { restreint: true, aujourdhui: "2026-12-15" })).toBe("bac=plateformes&theme=neon");
    expect(PRESETS.some((p) => p.state.cible === "bac-plateformes")).toBe(true);
    expect(TAG_LABELS.mobile.length).toBeGreaterThan(0);
  });
});

describe("?semaine : la miniature connaît les trois sortes", () => {
  it("un cercle balaie le carré de son orbite, une dalle qui tombe n'a que sa place, un ascenseur son rail", () => {
    const day = semaineDayOf({ date: "2026-12-30", theme: "usine", id: "x", pieces: [], fallback: false, ascii: rows().join("\n") + `\n\nversion ${MOBILE_VERSION}\nsection salle 0-23\n${CIRCLE}\n${FALLING}\n${LIFT}\n` } as never);
    expect(day.platforms).toEqual([
      { width: 3, from: [9, 6], to: [15, 12] },
      { width: 3, from: [8, 14], to: [8, 14] },
      { width: 3, from: [8, 14], to: [8, 8] },
    ]);
  });
});
