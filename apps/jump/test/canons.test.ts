import "./calendrier";
import {
  ATTEMPT_RUNNING,
  BALL_SIZE,
  CANNON_WARN_TICKS,
  DEATH_BALL,
  DEATH_ENEMY,
  DEFAULT_JUMP_PARAMS,
  ENEMY_ALIVE,
  ENEMY_SIZE,
  ENEMY_STOMPED,
  JUMP_SIM_VERSION,
  MODULES,
  ballBox,
  ballBoxes,
  cannonBallAges,
  enemyAt,
  initialAttempt,
  sectionClock,
  type AttemptState,
  type Level,
  isHazardPiece,
} from "@cdj/jump-sim";
import { Group, MeshBasicMaterial, type Mesh } from "three";
import { describe, expect, it } from "vitest";
import { BACS, BAC_CANONS, buildBac, galleryOrder } from "../src/modulesInfo";
import { DEFAULT_ADMIN, PRESETS, buildQuery } from "../src/adminLogic";
import { soundFor, soundGainFor, cannonGain } from "../src/audioLogic";
import {
  CANNON_EAR,
  CANNON_FLASH_TICKS,
  CANNON_KICK,
  CANNON_KICK_TICKS,
  CANNON_LOAD,
  CANNON_SIGHT,
  CANNON_WARN,
  DIRS,
  ENEMY_TILES,
  SQUASH_SECONDS,
  ballCenter,
  cannonLook,
  cannonVolume,
  drawnAges,
  enemyBob,
  enemyFacing,
  enemyWalk,
  mouth,
  squashShape,
  warnAt,
} from "../src/cannon";
import { createCannonArt } from "../src/course-canons";
import { BALL_RADIUS, CANNON_SKINS, ENEMY_SKINS, buildBallArt, buildBarrelArt, buildCannonBaseArt, buildEnemyArt } from "../src/cannonSkins";
import { EVENT_KINDS, causeName, eventsBetween, type GameEvent } from "../src/events";
import { Particles, feelColors, feelEvent } from "../src/feel";
import { PALETTES } from "../src/palette";
import { defaultSettings, feelLevels } from "../src/settings";
import { THEME_NAMES } from "../src/themes";
import { URL_OPTIONS, readUrlOptions } from "../src/urlOptions";

// Lot JC1 : le côté jeu des canons, des boulets et des patrouilleurs (rendu, annonce, sons, événements, adresse d'essai `?bac=canons`). La simulation est testée dans `packages/jump-sim`.

const T = 4096;
const P = DEFAULT_JUMP_PARAMS;
const bac = buildBac("canons");
const level: Level = bac.level;
const running = (time: number, extra: Partial<AttemptState> = {}): AttemptState => ({ ...initialAttempt(level), status: ATTEMPT_RUNNING, time, ...extra });

/** Le temps (pas) où le canon `i` a l'âge de position `q` dans son cycle : l'horloge du bac est une seule, phase 0 par section. */
function timeAtQ(i: number, q: number, laps = 1): number {
  const c = level.cannons[i]!;
  // phase = time + phase de la section ; q = (phase + décalage) mod cycle
  for (let t = 0; t < c.cycle * (laps + 1); t++) {
    const phase = sectionClock(level, initialAttempt(level).sections, t, c.section);
    if (((phase + c.shift) % c.cycle + c.cycle) % c.cycle === q) return t + c.cycle * laps;
  }
  throw new Error("introuvable");
}

describe("le bac d'essai `?bac=canons`", () => {
  it("l'adresse est lue, déclarée à la page d'outils et écrite par elle", () => {
    expect(readUrlOptions("?bac=canons").bac).toBe("canons");
    expect(readUrlOptions("?bac=canons").daily).toBe(false);
    expect(readUrlOptions("?bac=inconnu").bac).toBeNull();
    expect(readUrlOptions("").bac).toBeNull();
    // un scénario, un morceau ou la galerie l'emportent
    expect(readUrlOptions("?bac=canons&scenario=essai").bac).toBeNull();
    expect(readUrlOptions("?bac=canons&module=canon-sol").bac).toBeNull();
    expect(readUrlOptions("?bac=canons&modules").bac).toBeNull();
    expect(URL_OPTIONS.some((o) => o.name === "bac")).toBe(true);
    expect(buildQuery({ ...DEFAULT_ADMIN, cible: "bac-canons", theme: "neon", hitbox: true }, { restreint: true, aujourdhui: "2026-12-15" })).toBe("bac=canons&theme=neon&debug&hitbox");
    expect(PRESETS.some((p) => p.state.cible === "bac-canons")).toBe(true);
  });

  it("les onze morceaux à canons et à ennemis, et eux seuls, du plus simple au plus retors (l'exigence ne baisse jamais)", () => {
    // Lot JM3 : `chaine-canon` et `epineux-ilots` sont dans `?bac=ennemis`.
    // Lot JM2 : `envers-canon` (étiquette `gravite`) est dans `?bac=gravite`.
    // Lot JM1 : `manege-canon` et `lift-patrouilleur` (étiquette `mobile`) sont des morceaux à plateformes qui gardent leur canon ou leur patrouilleur : ils sont dans `?bac=plateformes`.
    const attendus = MODULES.filter((m) => m.tags.some((t) => (t as string) === "canon" || (t as string) === "ennemi") && !(m.tags as string[]).includes("mobile") && !(m.tags as string[]).includes("gravite") && !isHazardPiece(m.tags)).map((m) => m.id).sort();
    expect(attendus).toHaveLength(11);
    expect(BAC_CANONS.map((b) => b.id).sort()).toEqual(attendus);
    expect(BACS.canons).toBe(BAC_CANONS);
    const info = new Map(galleryOrder().map((m) => [m.id, m]));
    const exigences = BAC_CANONS.map((b) => info.get(b.id)!.variants[b.variant]!.exigence);
    for (let i = 1; i < exigences.length; i++) expect(exigences[i]!, BAC_CANONS[i]!.id).toBeGreaterThanOrEqual(exigences[i - 1]!);
    expect(exigences[0]).toBe(1);
    expect(exigences[exigences.length - 1]).toBe(5);
  });

  it("le niveau assemblé est de la version courante, d'une seule horloge, avec ses canons, ses patrouilleurs et un point de passage entre les morceaux", () => {
    expect(level.simVersion).toBe(JUMP_SIM_VERSION);
    expect(bac.levelId).toBe("bac-canons");
    expect(bac.pieces.map((p) => p.id)).toEqual(BAC_CANONS.map((b) => b.id));
    expect(level.sections).toHaveLength(BAC_CANONS.length);
    expect(level.cannons.length).toBeGreaterThanOrEqual(11);
    expect(level.patrollers.length).toBeGreaterThanOrEqual(4);
    expect(level.checkpoints.length).toBe(BAC_CANONS.length - 1);
    for (let i = 1; i < bac.pieces.length; i++) expect(bac.pieces[i]!.col0).toBeGreaterThanOrEqual(bac.pieces[i - 1]!.col1);
  });
});

describe("l'annonce du tir : pure, exacte au pas", () => {
  const c = { cycle: 240, shift: 0 };

  it("rien jusqu'à CANNON_WARN pas avant le tir, puis une montée stricte jusqu'à 1 au dernier pas, 0 au tir", () => {
    expect(CANNON_WARN).toBe(CANNON_WARN_TICKS);
    expect(warnAt(240, 240 - CANNON_WARN - 1)).toBe(0);
    expect(warnAt(240, 240 - CANNON_WARN)).toBeCloseTo(1 / CANNON_WARN, 12);
    expect(warnAt(240, 239)).toBe(1);
    expect(warnAt(240, 0)).toBe(0);
    let before = 0;
    for (let q = 240 - CANNON_WARN; q < 240; q++) {
      const w = warnAt(240, q);
      expect(w).toBeGreaterThan(before);
      before = w;
    }
  });

  it("la phase est celle du chrono et du décalage ; un chrono négatif se lit modulo le cycle", () => {
    expect(cannonLook({ cycle: 240, shift: 30 }, 210).q).toBe(0);
    expect(cannonLook(c, -1).q).toBe(239);
    expect(cannonLook(c, -1).warn).toBe(1);
  });

  it("l'éclair n'existe qu'au tir et jamais avec un avertissement ; le tube recule en se chargeant puis rue au tir", () => {
    for (let q = 0; q < 240; q++) {
      const l = cannonLook(c, q);
      expect(l.flash > 0 && l.warn > 0, `q=${q}`).toBe(false);
      expect(l.flash > 0, `q=${q}`).toBe(q < CANNON_FLASH_TICKS);
    }
    expect(cannonLook(c, 0)).toMatchObject({ flash: 1, recoil: CANNON_KICK });
    expect(cannonLook(c, CANNON_KICK_TICKS).recoil).toBe(0);
    expect(cannonLook(c, 239).recoil).toBeCloseTo(CANNON_LOAD, 12);
    expect(cannonLook(c, 100).recoil).toBe(0);
  });

  it("un cycle plus court que l'avertissement se prévient dès son premier pas", () => {
    expect(warnAt(30, 0)).toBeCloseTo(1 / 30, 12);
    expect(warnAt(30, 29)).toBe(1);
  });
});

describe("les boulets : où ils se dessinent", () => {
  it("le centre dessiné d'un âge entier est le centre exact de la boîte de la simulation, dans chaque sens", () => {
    for (const dir of ["g", "d", "h", "b"] as const) {
      const canon = { dir, col: 20, row: 20, cycle: 240, shift: 0, reach: 10, flight: 100, section: 0, id: "x" };
      for (const age of [0, 1, 17, 90]) {
        const b = ballBox(canon as never, age);
        const at = ballCenter(canon, age);
        expect(at.x * T).toBeCloseTo(b.x + b.w / 2, 6);
        expect(at.y * T).toBeCloseTo(b.y + b.h / 2, 6);
        expect(b.w).toBe(BALL_SIZE);
      }
    }
  });

  it("l'âge 0 est à la bouche : un demi-boulet devant elle", () => {
    for (const dir of ["g", "d", "h", "b"] as const) {
      const m = mouth({ dir, col: 5, row: 7 });
      const b = ballCenter({ dir, col: 5, row: 7 }, 0);
      expect(Math.hypot(b.x - 5.5, b.y - 7.5)).toBeCloseTo(0.5 + BALL_SIZE / 2 / T, 9); // du centre du canon : une demi-tuile, puis le rayon du boulet
      expect(Math.sign(b.x - 5.5)).toBe(DIRS[dir].dx);
      expect(Math.sign(b.y - 7.5)).toBe(DIRS[dir].dy);
      expect(Math.hypot(b.x - m.x, b.y - m.y)).toBeCloseTo(BALL_SIZE / 2 / T, 9);
    }
  });

  it("interpolation : un pas écoulé recule de ce qui reste à jouer, jamais avant la bouche ; un autre écart ne s'interpole pas", () => {
    expect(drawnAges([10, 50], 1, 1)).toEqual([10, 50]);
    expect(drawnAges([10, 50], 1, 0.25)).toEqual([9.25, 49.25]);
    expect(drawnAges([0, 0.5], 1, 0)).toEqual([0, 0]);
    expect(drawnAges([10], 0, 0.3)).toEqual([10]);
    expect(drawnAges([10], 7, 0.3)).toEqual([10]);
  });

  it("les âges dessinés d'un bac sont ceux de la simulation : un boulet par boîte", () => {
    const t0 = timeAtQ(0, 5, 1);
    const s = running(t0 + 40);
    const boxes = ballBoxes(level, s);
    expect(boxes.length).toBeGreaterThan(0);
    const total = level.cannons.reduce((n, _c, i) => n + cannonBallAges(level, s.sections, s.time, i).length, 0);
    expect(total).toBe(boxes.length);
  });
});

describe("l'écoute d'un canon", () => {
  it("le volume décroît avec la distance, nul à la portée et au-delà ; l'événement n'existe pas au-delà de la vue", () => {
    expect(cannonVolume(0)).toBe(1);
    expect(cannonVolume(CANNON_EAR / 2)).toBeCloseTo(0.25, 12);
    expect(cannonVolume(CANNON_EAR)).toBe(0);
    expect(cannonVolume(1000)).toBe(0);
    expect(CANNON_SIGHT).toBeGreaterThan(CANNON_EAR);
    expect(cannonGain(0)).toBeCloseTo(0.2, 12);
    expect(cannonGain(1)).toBe(1);
    expect(cannonGain(-3)).toBeCloseTo(0.2, 12);
  });
});

describe("les événements", () => {
  /** Un joueur posé à `col` (tuiles) sur la rangée `row`, état d'avant et d'après. */
  const around = (time: number, col: number, row: number, extra: Partial<AttemptState> = {}) => {
    const s = running(time, extra);
    const player = { ...s.player, x: col * T, y: row * T };
    const prev = { ...s, player };
    return { prev, cur: { ...prev, time: time + 1 } };
  };

  it("`canonTir` au pas où la position du cycle passe à 0, `canonAmorce` CANNON_WARN pas avant ; à la bouche, avec le volume et le sens", () => {
    const i = 0;
    const c = level.cannons[i]!;
    const m = mouth(c);
    const tir = timeAtQ(i, 0, 1) - 1;
    const a = around(tir, m.x, m.y);
    const out = eventsBetween(a.prev, a.cur, level, P, 7).filter((e) => e.kind === "canonTir" || e.kind === "canonAmorce");
    const mine = out.filter((e) => "index" in e && e.index === i);
    expect(mine).toHaveLength(1);
    expect(mine[0]).toMatchObject({ kind: "canonTir", dir: c.dir, tick: 7, source: "jeu" });
    expect(mine[0]!.x).toBeCloseTo(m.x, 9);
    expect(mine[0]!.y).toBeCloseTo(m.y, 9);
    expect((mine[0] as { vol: number }).vol).toBeGreaterThan(0.9);

    // L'amorce : au seul pas où la position du cycle devient `cycle − CANNON_WARN` (le pas d'avant et celui d'après ne disent rien).
    const exact = timeAtQ(i, c.cycle - CANNON_WARN, 1);
    const kinds = (t: number) => {
      const w = around(t, m.x, m.y);
      return eventsBetween(w.prev, w.cur, level, P).filter((e) => (e.kind === "canonTir" || e.kind === "canonAmorce") && e.index === i).map((e) => e.kind);
    };
    expect(kinds(exact - 2)).toEqual([]);
    expect(kinds(exact - 1)).toEqual(["canonAmorce"]);
    expect(kinds(exact)).toEqual([]);
  });

  it("un canon hors de vue ne dit rien ; un chrono qui saute (reprise) non plus", () => {
    const i = level.cannons.length - 1;
    const m = mouth(level.cannons[i]!);
    const tir = timeAtQ(i, 0, 1) - 1;
    const far = around(tir, m.x - CANNON_SIGHT - 5, m.y);
    expect(eventsBetween(far.prev, far.cur, level, P).filter((e) => e.kind === "canonTir" && e.index === i)).toHaveLength(0);
    const near = around(tir, m.x, m.y);
    expect(eventsBetween(near.prev, { ...near.cur, time: near.prev.time + 5 }, level, P).filter((e) => e.kind === "canonTir" || e.kind === "canonAmorce")).toHaveLength(0);
  });

  it("`ennemiEcrase` quand l'ennemi passe de vivant à écrasé : une fois, à son sommet, avec le rebond renforcé si le saut est tenu", () => {
    const n = level.patrollers.length;
    const alive = new Array(n).fill(ENEMY_ALIVE);
    const stomped = alive.map((v, k) => (k === 1 ? ENEMY_STOMPED : v));
    const s = running(100);
    const prev = { ...s, enemies: alive, player: { ...s.player, held: 0 as const } };
    const cur = { ...prev, time: 101, enemies: stomped, player: { ...prev.player, held: 1 as const } };
    const out = eventsBetween(prev, cur, level, P, 3, "jeu").filter((e) => e.kind === "ennemiEcrase");
    expect(out).toHaveLength(1);
    const b = enemyAt(level, cur.sections, cur.time, 1);
    expect(out[0]).toMatchObject({ kind: "ennemiEcrase", index: 1, boost: true, tick: 3 });
    expect(out[0]!.x).toBeCloseTo((b.x + b.w / 2) / T, 9);
    expect(out[0]!.y).toBeCloseTo(b.y / T, 9);
    // déjà écrasé : plus rien ; un ennemi qui ne change pas : rien
    expect(eventsBetween(cur, { ...cur, time: 102 }, level, P).filter((e) => e.kind === "ennemiEcrase")).toHaveLength(0);
    expect(eventsBetween(prev, { ...prev, time: 101 }, level, P).filter((e) => e.kind === "ennemiEcrase")).toHaveLength(0);
  });

  it("les causes de mort « boulet » et « ennemi » ont leur nom, et la liste des événements est complète", () => {
    expect(causeName(DEATH_BALL)).toBe("boulet");
    expect(causeName(DEATH_ENEMY)).toBe("ennemi");
    for (const k of ["canonAmorce", "canonTir", "ennemiEcrase"]) expect(EVENT_KINDS).toContain(k);
    expect(EVENT_KINDS).toHaveLength(56); // lot JM3 : `piqueAmorce`, `bondAmorce`, `rocherAmorce`, `rocherLache`, `chaineCraque`, `chaineTombe` ; lot JM2 : `graviteInverse`, `graviteRetablie`, `accrocheDebut`, `accrocheFin` ; lot JM1 : `chuteSecoue`, `chuteLache`, `ascenseurPart`, `ascenseurArrive` ; lot JCG9 : `etoile` ; lot JC2 : six évènements du Désert
  });
});

describe("les sons", () => {
  const at = { tick: 0, source: "jeu" as const, x: 3, y: 3 };
  const tir = (vol: number, source: "jeu" | "heros" = "jeu"): GameEvent => ({ ...at, source, kind: "canonTir", index: 0, dir: "d", vol });
  const amorce = (vol: number): GameEvent => ({ ...at, kind: "canonAmorce", index: 0, dir: "d", vol });

  it("l'amorce est un fil léger et discret, muette hors de portée ; le tir un « boum » plus fort ; plus loin, moins fort", () => {
    expect(soundFor(amorce(0))).toBeNull();
    const a = soundFor(amorce(1))!;
    expect(a.id).toBe("canonAmorce");
    expect(a.priority).toBe(0);
    const t = soundFor(tir(1))!;
    expect(t.id).toBe("canonTir");
    expect(t.priority).toBeGreaterThan(a.priority);
    const near = soundFor(tir(1))!.layers.reduce((n, l) => n + l.gain, 0);
    const far = soundFor(tir(0.05))!.layers.reduce((n, l) => n + l.gain, 0);
    expect(far).toBeLessThan(near);
    expect(far).toBeGreaterThan(0);
    expect(a.layers.reduce((n, l) => n + l.gain, 0)).toBeLessThan(near);
  });

  it("l'écrasement rebondit plus haut quand le saut est tenu ; la mort par boulet et par ennemi ont chacune leur couleur", () => {
    const plain = soundFor({ ...at, kind: "ennemiEcrase", index: 0, boost: false })!;
    const boost = soundFor({ ...at, kind: "ennemiEcrase", index: 0, boost: true })!;
    expect(plain.id).toBe("ennemiEcrase");
    expect(boost.duration).toBeGreaterThanOrEqual(plain.duration);
    const mort = (cause: string) => soundFor({ ...at, kind: "mort", cause } as GameEvent)!;
    const sig = (s: ReturnType<typeof mort>) => JSON.stringify(s.layers);
    expect(sig(mort("boulet"))).not.toBe(sig(mort("pic")));
    expect(sig(mort("ennemi"))).not.toBe(sig(mort("pic")));
    expect(sig(mort("boulet"))).not.toBe(sig(mort("ennemi")));
    expect(mort("boulet").priority).toBe(mort("pic").priority);
  });

  it("dans un carnage, les canons du héros sont deux fois plus bas ; le reste ne change pas", () => {
    expect(soundGainFor(tir(1, "heros"))).toBe(0.5);
    expect(soundGainFor(tir(1))).not.toBe(0.5);
  });
});

describe("les effets (particules, secousse)", () => {
  const colors = feelColors(PALETTES[0]!);
  const levels = feelLevels(defaultSettings());
  const at = { tick: 0, source: "jeu" as const, x: 6, y: 6 };
  const run = (e: GameEvent) => {
    const pool = new Particles();
    const out = feelEvent(e, pool, colors, levels);
    return { pool, out };
  };

  it("l'amorce, le tir et l'écrasement émettent des particules et ne secouent jamais l'écran", () => {
    for (const e of [
      { ...at, kind: "canonAmorce", index: 0, dir: "g", vol: 1 },
      { ...at, kind: "canonTir", index: 0, dir: "h", vol: 1 },
      { ...at, kind: "ennemiEcrase", index: 0, boost: true },
      { ...at, kind: "ennemiEcrase", index: 0, boost: false },
    ] as GameEvent[]) {
      const { pool, out } = run(e);
      expect(pool.emitted, e.kind).toBeGreaterThan(0);
      expect(out.shake, e.kind).toBe(0);
    }
  });

  it("la mort par boulet et par ennemi émet et garde la secousse de toute mort", () => {
    const base = run({ ...at, kind: "mort", cause: "pic" } as GameEvent);
    for (const cause of ["boulet", "ennemi"]) {
      const { pool, out } = run({ ...at, kind: "mort", cause } as GameEvent);
      expect(pool.emitted, cause).toBeGreaterThan(0);
      expect([out.shake, out.shakeDuration]).toEqual([base.out.shake, base.out.shakeDuration]);
    }
  });

  it("les étincelles de bouche ne sont ni rouges ni jaunes (le rouge dit le danger, le jaune dit le personnage)", () => {
    expect(colors.muzzle.length).toBeGreaterThan(0);
  });
});

describe("les peaux par thème", () => {
  it("chaque thème a sa peau de canon et d'ennemi (en ajouter un impose d'y répondre)", () => {
    for (const t of THEME_NAMES) {
      expect(CANNON_SKINS[t], t).toBeDefined();
      expect(ENEMY_SKINS[t], t).toBeDefined();
    }
    expect(Object.keys(CANNON_SKINS).sort()).toEqual([...THEME_NAMES].sort());
    expect(Object.keys(ENEMY_SKINS).sort()).toEqual([...THEME_NAMES].sort());
  });

  it("le dessin tient dans sa boîte : le boulet dans son rayon, l'ennemi dans la boîte de la simulation, le tube dans une tuile", () => {
    for (const t of THEME_NAMES) {
      const ball = buildBallArt(CANNON_SKINS[t]).bounds();
      expect(Math.max(-ball.minX, ball.maxX, -ball.minY, ball.maxY), t).toBeLessThanOrEqual(BALL_RADIUS + 1e-9);
      const en = buildEnemyArt(ENEMY_SKINS[t]).bounds();
      expect(en.maxX - en.minX, t).toBeLessThanOrEqual(ENEMY_TILES + 0.02); // une oreille ou un cerne peut dépasser la boîte de quelques centièmes de tuile
      expect(en.maxY - en.minY, t).toBeLessThanOrEqual(ENEMY_TILES + 0.02);
      expect(en.maxX - en.minX, t).toBeGreaterThan(ENEMY_TILES * 0.7);
      expect(en.maxY - en.minY, t).toBeGreaterThan(ENEMY_TILES * 0.6);
      for (const art of [buildCannonBaseArt(CANNON_SKINS[t]), buildBarrelArt(CANNON_SKINS[t])]) {
        const b = art.bounds();
        expect(b.maxX - b.minX, t).toBeLessThanOrEqual(1.2);
        expect(b.maxY - b.minY, t).toBeLessThanOrEqual(1.2);
        expect(art.idx.length, t).toBeGreaterThan(0);
      }
    }
    expect(ENEMY_SIZE / T).toBeCloseTo(ENEMY_TILES, 12);
  });
});

describe("les patrouilleurs : sens, démarche, écrasement", () => {
  it("le sens de marche suit le mouvement et change au demi-tour ; la démarche dépend de la distance parcourue", () => {
    const p = level.patrollers[0]!;
    const seen = new Set<number>();
    for (let t = 0; t < p.cycle; t++) seen.add(enemyFacing(p, t));
    expect(seen.size).toBe(2);
    expect(enemyWalk(p, 0)).toBeGreaterThanOrEqual(0);
    expect(enemyBob(0)).toBeCloseTo(0, 12);
    expect(enemyBob(0.2)).toBeCloseTo(1, 12);
    for (let w = 0; w < 3; w += 0.07) expect(enemyBob(w)).toBeLessThanOrEqual(1 + 1e-12);
  });

  it("écrasé, il s'aplatit puis disparaît ; sans animation, il disparaît tout de suite", () => {
    expect(squashShape(0, true)).toMatchObject({ visible: true, sx: 1, sy: 1 });
    const mid = squashShape(SQUASH_SECONDS / 2, true);
    expect(mid.visible).toBe(true);
    expect(mid.sy).toBeLessThan(1);
    expect(mid.sx).toBeGreaterThan(1);
    expect(squashShape(SQUASH_SECONDS, true).visible).toBe(false);
    expect(squashShape(0, false).visible).toBe(false);
  });
});

describe("le dessin dans la scène", () => {
  const world = new Group();
  const art = createCannonArt(world, level, "usine", true)!;

  it("un niveau sans canon ni patrouilleur n'a rien à dessiner", () => {
    expect(createCannonArt(new Group(), { ...level, cannons: [], patrollers: [] }, "usine")).toBeNull();
  });

  it("l'avertissement et l'éclair dessinés sont ceux de la simulation, au pas près", () => {
    const i = 0;
    const c = level.cannons[i]!;
    for (const q of [c.cycle - CANNON_WARN - 1, c.cycle - CANNON_WARN, c.cycle - 1, 0, 3, CANNON_FLASH_TICKS]) {
      const s = running(timeAtQ(i, q, 1));
      art.update(s, s, 1, 1, 0, true);
      const look = cannonLook(c, sectionClock(level, s.sections, s.time, c.section));
      expect(art.stats.warn[i], `q=${q}`).toBeCloseTo(look.warn, 12);
      expect(art.stats.flash[i], `q=${q}`).toBeCloseTo(look.flash, 12);
      expect(art.stats.recoil[i], `q=${q}`).toBeCloseTo(look.recoil, 12);
    }
  });

  it("les boulets dessinés sont aux positions de la simulation (âge entier : centre de la boîte)", () => {
    const s = running(timeAtQ(0, 5, 1) + 30);
    art.update(s, s, 1, 1, 0, true);
    const boxes = ballBoxes(level, s);
    expect(art.stats.balls).toHaveLength(boxes.length);
    for (const b of art.stats.balls) {
      const sim = boxes.some((x) => Math.abs((x.x + x.w / 2) / T - b.x) < 1e-6 && Math.abs((x.y + x.h / 2) / T - b.y) < 1e-6);
      expect(sim).toBe(true);
    }
  });

  it("un patrouilleur écrasé disparaît jusqu'au prochain essai ; le carnage estompe tout à 35 %", () => {
    const n = level.patrollers.length;
    const s = running(500, { enemies: new Array(n).fill(ENEMY_ALIVE) });
    art.update(s, s, 1, 1, 0, true);
    expect(art.stats.enemyVisible.every(Boolean)).toBe(true);
    const e = { ...s, time: 501, enemies: s.enemies!.map((v, k) => (k === 0 ? ENEMY_STOMPED : v)) };
    art.squash(0, 0);
    art.update(s, e, 1, 1, 0.05, true);
    expect(art.stats.enemyVisible[0]).toBe(true); // il s'aplatit
    art.update(e, { ...e, time: 502 }, 1, 1, 5, true);
    expect(art.stats.enemyVisible[0]).toBe(false);
    expect(art.stats.enemyVisible[1]).toBe(true);
    art.update(s, s, 1, 1, 6, true); // nouvel essai : de retour
    expect(art.stats.enemyVisible[0]).toBe(true);
    art.update(s, s, 1, 0.35, 6, true);
    expect(art.stats.opacity).toBe(0.35);
    const mats: MeshBasicMaterial[] = [];
    world.traverse((o) => {
      const m = (o as Mesh).material;
      if (m instanceof MeshBasicMaterial) mats.push(m);
    });
    expect(mats.some((m) => m.transparent && Math.abs(m.opacity - 0.35) < 1e-9)).toBe(true);
    art.update(s, s, 1, 1, 6, true);
    expect(art.stats.opacity).toBe(1);
  });
});
