import "./calendrier";
import {
  DEFAULT_JUMP_PARAMS,
  GRAVITY_INVERTED,
  GRAVITY_NORMAL,
  GRAVITY_VERSION,
  INPUT_JUMP,
  INPUT_LEFT,
  INPUT_RIGHT,
  JUMP_SIM_VERSION,
  MODULES,
  PLAYER_HEIGHT,
  TUTORIEL_DONNEES,
  UNITS_PER_TILE,
  initialAttempt,
  mirrorPlayer,
  moduleSolutions,
  parseLevel,
  stepAttempt,
  tutorielLevel,
  variantExigence,
  type AttemptState,
  type Level,
  isHazardPiece,
} from "@cdj/jump-sim";
import { Group } from "three";
import { describe, expect, it } from "vitest";
import { buildQuery, CIBLES, DEFAULT_ADMIN, PRESETS } from "../src/adminLogic";
import { soundFor } from "../src/audioLogic";
import { followCamera, snapCamera, type CameraView, type Follow, type Frame } from "../src/camera";
import { contrastRatio, hueDistance, hueOf } from "../src/contrast";
import { EVENT_KINDS, eventsBetween, type GameEvent } from "../src/events";
import { Particles, feelColors, feelEvent } from "../src/feel";
import { GATE_LOOK, GRIP_LOOK, FLIP_SECONDS, flipOf, flipScale, gripContact, lookPlayers, stepFlip } from "../src/graviteLook";
import { HOWTO_DESSINS, HOWTO_POINTS } from "../src/howtoUi";
import { BACS, BAC_GRAVITE, TAG_LABELS, buildBac } from "../src/modulesInfo";
import { PALETTES } from "../src/palette";
import { defaultSettings, feelLevels } from "../src/settings";
import { HAZARD, PLAYER, THEMES, THEME_NAMES } from "../src/themes";
import { backdropColors } from "./fonds";
import { URL_OPTIONS, readUrlOptions } from "../src/urlOptions";
import { CONSIGNES } from "../src/tutoriel/tutorielLogique";
import { fr as TUTO_FR } from "../src/catalogue.tutoriel.fr";
import { en as TUTO_EN } from "../src/catalogue.tutoriel.en";
import { CATALOGUE_JUMP } from "../src/catalogue";
import { buildGateArt, gateRuns } from "../src/gateArt";
import { GRIP_WIDTH, buildGripArt, gripTiles } from "../src/gripArt";
import { createGraviteArt } from "../src/course-gravite";
import "./francais";

// Lot JM2 — le mur accrocheur (`W`) et les portiques de gravité (`U`, `D`) vus par le jeu : couleurs et contrastes, dessin (tampons purs), personnage la tête en bas, événements, sons, particules, caméra, bac `?bac=gravite`,
// tutoriel et « Comment jouer ». Le parcours dans le navigateur est `e2e/gravite.spec.ts`.

const T = UNITS_PER_TILE;
const P = DEFAULT_JUMP_PARAMS;

/** Un couloir (rangées 1 à 6 libres), un portique `U` à la colonne 10 et un `D` à la colonne 30, un mur accrocheur `W` à la colonne 40 (de la rangée 2 à la 6). */
const COULOIR = (gates = true, grip = true): Level => {
  const rows = ["#".repeat(44), ...Array.from({ length: 6 }, () => "#" + ".".repeat(42) + "#"), "#".repeat(44)];
  const set = (col: number, ch: string, from = 1, to = 6) => {
    for (let r = from; r <= to; r++) rows[r] = rows[r]!.slice(0, col) + ch + rows[r]!.slice(col + 1);
  };
  if (gates) {
    set(10, "U");
    set(30, "D");
  }
  if (grip) set(40, "W", 2, 6);
  rows[6] = rows[6]!.slice(0, 2) + "S" + rows[6]!.slice(3, 42) + "F" + rows[6]!.slice(43);
  return parseLevel(rows.join("\n") + `\n\nversion ${GRAVITY_VERSION}`);
};

const step = (lv: Level, s: AttemptState, input: number, n = 1): AttemptState => {
  for (let i = 0; i < n; i++) s = stepAttempt(s, input, lv, P);
  return s;
};
/** Joue `input` en rendant chaque événement produit (pas à pas) jusqu'à ce que `cond` soit vrai. */
function play(lv: Level, s: AttemptState, input: number | ((s: AttemptState) => number), cond: (s: AttemptState) => boolean, max = 2000): { s: AttemptState; events: GameEvent[] } {
  const events: GameEvent[] = [];
  for (let i = 0; i < max && !cond(s); i++) {
    const next = stepAttempt(s, typeof input === "function" ? input(s) : input, lv, P);
    events.push(...eventsBetween(s, next, lv, P, i, "jeu"));
    s = next;
  }
  expect(cond(s)).toBe(true);
  return { s, events };
}

describe("couleurs du mur accrocheur et des portiques (charte « Cartouches »)", () => {
  it("neutres : ni le rouge des dangers ni le jaune du personnage, cerne lisible sur la face (7:1)", () => {
    for (const look of [GRIP_LOOK, GATE_LOOK]) {
      for (const c of [look.face, look.edge]) {
        expect(hueOf(c).chroma <= 0.15 || hueDistance(c, HAZARD) >= 30, c.toString(16)).toBe(true);
        expect(hueOf(c).chroma, c.toString(16)).toBeLessThan(hueOf(PLAYER).chroma / 2 + 0.2);
      }
      expect(contrastRatio(look.face, look.edge)).toBeGreaterThanOrEqual(7);
    }
  });

  it("lisibles sur le ciel et chaque plan de chaque thème : la face ou son cerne à 3:1 au moins", () => {
    for (const name of THEME_NAMES) {
      for (const b of backdropColors(THEMES[name])) {
        for (const look of [GRIP_LOOK, GATE_LOOK]) expect(Math.max(contrastRatio(look.face, b), contrastRatio(look.edge, b)), `${name} ${b.toString(16)}`).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it("lisibles sur les tuiles de chaque thème (un ruban se pose sur un mur plein)", () => {
    for (const name of THEME_NAMES) {
      for (const tile of [THEMES[name].tiles.face, THEMES[name].tiles.fill]) expect(Math.max(contrastRatio(GRIP_LOOK.face, tile), contrastRatio(GRIP_LOOK.edge, tile)), `${name} ${tile.toString(16)}`).toBeGreaterThanOrEqual(3);
    }
  });
});

describe("dessin : des tampons purs, rien pour un niveau qui n'en a pas", () => {
  it("un niveau sans `W` ni portique ne dessine rien et ne crée rien (l'empreinte du dessin d'avant ne bouge pas)", () => {
    const plain = COULOIR(false, false);
    const world = new Group();
    expect(createGraviteArt(world, plain)).toBeNull();
    expect(world.children).toHaveLength(0);
    expect(gripTiles(plain)).toEqual([]);
    expect(buildGripArt(plain).triangles).toBe(0);
    expect(buildGateArt(gateRuns(plain.gates)).triangles).toBe(0);
  });

  it("le ruban : une bande sur chaque flanc libre d'un mur `W`, dans la tuile, rien sur un flanc fermé", () => {
    const lv = COULOIR(false, true);
    const tiles = gripTiles(lv);
    expect(tiles.length).toBeGreaterThan(0);
    for (const t of tiles) {
      expect(lv.tiles[t.row * lv.width + t.col]).toBe(17);
      expect(t.left || t.right).toBe(true);
    }
    // Le mur `W` est au bord libre de gauche (la colonne 39 est vide), pas à droite (la colonne 41 est vide aussi : les deux flancs sont ouverts).
    expect(tiles.every((t) => t.col === 40)).toBe(true);
    expect(buildGripArt(lv).triangles).toBeGreaterThan(0);
    expect(GRIP_WIDTH).toBeLessThan(0.5);
    const world = new Group();
    const art = createGraviteArt(world, lv)!;
    expect(art.stats.grip?.tiles).toBe(tiles.length);
    expect(art.stats.gates).toBeNull();
    expect(world.children.length).toBeGreaterThan(0);
  });

  it("les portiques : une colonne par suite de tuiles de même sens, cadre et flèches, un éclat à la traversée sans mouvement réduit", () => {
    const lv = COULOIR(true, false);
    const runs = gateRuns(lv.gates);
    expect(runs).toEqual([
      { col: 10, row0: 1, row1: 6, inverted: true },
      { col: 30, row0: 1, row1: 6, inverted: false },
    ]);
    expect(buildGateArt(runs).triangles).toBeGreaterThan(0);
    const art = createGraviteArt(new Group(), lv)!;
    expect(art.stats.grip).toBeNull();
    expect(art.stats.gates!.runs).toHaveLength(2);
    art.flash(10, 3, 5);
    art.update(5.05, true);
    expect(art.stats.gates!.flash[0]).toBeGreaterThan(0.8);
    expect(art.stats.gates!.flash[1]).toBe(0);
    art.update(5.6, true);
    expect(art.stats.gates!.flash[0]).toBe(0);
    art.flash(30, 2, 6);
    art.update(6.01, false);
    expect(art.stats.gates!.flash[1]).toBe(0); // le mouvement réduit : jamais d'éclat
  });
});

describe("le personnage la tête en bas (affichage seul)", () => {
  it("le retournement glisse en un instant court et se fait d'un coup sans mouvement", () => {
    expect(stepFlip(0, 1, FLIP_SECONDS / 2, true)).toBeCloseTo(0.5);
    expect(stepFlip(0.9, 1, 1, true)).toBe(1);
    expect(stepFlip(1, 0, 1, true)).toBe(0);
    expect(stepFlip(0, 1, 0.001, false)).toBe(1);
    expect(stepFlip(1, 0, 0.001, false)).toBe(0);
    expect(flipScale(0)).toBe(1);
    expect(flipScale(1)).toBeCloseTo(-1);
    expect(flipScale(0.5)).toBeCloseTo(0);
  });

  it("vu dans le repère miroir quand la gravité est inversée, tel quel sinon", () => {
    const lv = COULOIR();
    const a = initialAttempt(lv);
    expect(flipOf(a)).toBe(false);
    expect(lookPlayers(lv, a, a).cur).toBe(a.player);
    const inv = { ...a, gravity: GRAVITY_INVERTED };
    expect(flipOf(inv)).toBe(true);
    const l = lookPlayers(lv, a, inv);
    expect(l.cur).toEqual(mirrorPlayer(lv, inv.player));
    expect(l.cur.y + PLAYER_HEIGHT).toBe(lv.height * T - inv.player.y);
  });

  it("un niveau sans portique n'a pas de gravité : jamais à l'envers", () => {
    const lv = COULOIR(false, true);
    expect(initialAttempt(lv).gravity).toBeUndefined();
    expect(flipOf(initialAttempt(lv))).toBe(false);
  });
});

describe("événements", () => {
  it("la bascule : un `graviteInverse` au portique U, un `graviteRetablie` au portique D, chacun une fois ; la tête en bas, les événements sont marqués `flip`", () => {
    const lv = COULOIR(true, false);
    const { s, events } = play(lv, initialAttempt(lv), INPUT_RIGHT, (x) => x.player.x > 33 * T);
    expect(s.gravity).toBe(GRAVITY_NORMAL);
    const kinds = events.map((e) => e.kind);
    expect(kinds.filter((k) => k === "graviteInverse")).toHaveLength(1);
    expect(kinds.filter((k) => k === "graviteRetablie")).toHaveLength(1);
    expect(kinds.indexOf("graviteInverse")).toBeLessThan(kinds.indexOf("graviteRetablie"));
    const inv = events.find((e) => e.kind === "graviteInverse")!;
    expect(Math.floor(inv.x)).toBe(10);
    // Entre les deux portiques, ce qui arrive est dit dans le repère miroir et marqué.
    const entre = events.filter((e) => e.kind !== "graviteInverse" && e.kind !== "graviteRetablie" && e.flip);
    expect(entre.length).toBeGreaterThan(0);
    expect(events.filter((e) => e.kind === "atterrissage" && e.flip).length).toBeGreaterThan(0); // l'atterrissage au plafond
    expect(events.filter((e) => e.flip).every((e) => e.x > 10 && e.x < 31 + 1)).toBe(true);
  });

  it("l'accroche : `accrocheDebut` au contact du ruban, `accrocheFin` quand on le quitte ; jamais sur un mur ordinaire", () => {
    const lv = COULOIR(false, true);
    // Le personnage court vers le mur `W`, saute et se laisse glisser contre sa face gauche.
    let s = initialAttempt(lv);
    const all: GameEvent[] = [];
    const jouer = (input: number, n: number) => {
      for (let i = 0; i < n; i++) {
        const next = stepAttempt(s, input, lv, P);
        all.push(...eventsBetween(s, next, lv, P, i, "jeu"));
        s = next;
      }
    };
    jouer(INPUT_RIGHT, 40 * 12);
    jouer(INPUT_RIGHT | INPUT_JUMP, 60);
    jouer(INPUT_RIGHT, 60);
    const debut = all.filter((e) => e.kind === "accrocheDebut");
    expect(debut.length).toBeGreaterThanOrEqual(1);
    jouer(INPUT_LEFT, 120);
    expect(all.filter((e) => e.kind === "accrocheFin").length).toBeGreaterThanOrEqual(1);
    // Un niveau sans `W` ne produit jamais d'accroche.
    const plain = parseLevel(COULOIR(false, false).tiles.length ? "#######\n#S..#.#\n#...#.#\n#...#F#\n#######\n\nversion 19" : "");
    let p = initialAttempt(plain);
    for (let i = 0; i < 400; i++) {
      const next = stepAttempt(p, i < 200 ? INPUT_RIGHT : INPUT_RIGHT | INPUT_JUMP, plain, P);
      expect(eventsBetween(p, next, plain, P, i, "jeu").map((e) => e.kind)).not.toContain("accrocheDebut");
      p = next;
    }
  });

  it("la prise est la même question que celle de la simulation (côté, mur `W`)", () => {
    const lv = COULOIR(false, true);
    const p = { ...initialAttempt(lv).player, x: 39 * T + (T - 3072), y: 4 * T, ground: 0 };
    expect(gripContact(lv, { ...p, x: 40 * T - 3072 - 1 }, 1, false)).toBe(true);
    expect(gripContact(lv, { ...p, x: 20 * T }, 1, false)).toBe(false);
  });

  it("la liste des noms compte les quatre nouveaux, sans doublon", () => {
    for (const k of ["graviteInverse", "graviteRetablie", "accrocheDebut", "accrocheFin"]) expect(EVENT_KINDS).toContain(k);
    expect(new Set(EVENT_KINDS).size).toBe(EVENT_KINDS.length);
  });
});

describe("sons, particules et sensations", () => {
  const at = { tick: 0, source: "jeu" as const, x: 5, y: 8 };
  const events: GameEvent[] = [
    { ...at, kind: "graviteInverse" },
    { ...at, kind: "graviteRetablie" },
    { ...at, kind: "accrocheDebut", side: 1 },
    { ...at, kind: "accrocheFin" },
  ];

  it("chaque événement a son son synthétisé (jamais un fichier) ; la bascule est plus marquée que le frottement", () => {
    const specs = events.map((e) => soundFor(e)!);
    for (const [i, s] of specs.entries()) {
      expect(s, events[i]!.kind).not.toBeNull();
      expect(s.id).toBe(events[i]!.kind);
      expect(s.layers.length).toBeGreaterThan(0);
    }
    expect(specs[0]!.priority).toBeGreaterThan(specs[3]!.priority);
    expect(specs[1]!.priority).toBeGreaterThan(specs[3]!.priority);
  });

  it("des particules, jamais de secousse de caméra (règle du lot 14), ni sans effets", () => {
    const colors = feelColors(PALETTES[0]!);
    const levels = feelLevels(defaultSettings());
    for (const e of events.slice(0, 3)) {
      const pool = new Particles();
      const out = feelEvent(e, pool, colors, levels);
      expect(out.shake, e.kind).toBe(0);
      expect(pool.emitted, e.kind).toBeGreaterThan(0);
    }
    for (const e of events) {
      const pool = new Particles();
      pool.amount = 0;
      feelEvent(e, pool, colors, levels);
      expect(pool.emitted, e.kind).toBe(0);
    }
  });

  it("la gravité inversée emporte les paillettes vers le haut, la rétablie vers le bas", () => {
    const colors = feelColors(PALETTES[0]!);
    const levels = feelLevels(defaultSettings());
    const moyenne = (e: GameEvent) => {
      const pool = new Particles();
      feelEvent(e, pool, colors, levels);
      const live = pool.items.filter((p) => p.life > 0);
      return live.reduce((s, p) => s + p.vy, 0) / live.length;
    };
    // La couronne est large (±π) mais le jet central (±0,5) l'emporte : le sens moyen est celui de la gravité qui vient.
    expect(moyenne(events[0]!)).toBeGreaterThan(0);
    expect(moyenne(events[1]!)).toBeLessThan(0);
  });

  it("un atterrissage la tête en bas soulève la poussière vers le bas du monde (le miroir de l'endroit)", () => {
    const colors = feelColors(PALETTES[0]!);
    const levels = feelLevels(defaultSettings());
    const poussiere = (flip: boolean) => {
      const pool = new Particles();
      feelEvent({ ...at, kind: "atterrissage", intensity: 1, ...(flip ? { flip: true } : {}) } as GameEvent, pool, colors, levels);
      const live = pool.items.filter((p) => p.life > 0);
      expect(live.length).toBeGreaterThan(0);
      return live.reduce((s, p) => s + p.vy, 0) / live.length;
    };
    expect(poussiere(false)).toBeGreaterThan(0);
    expect(poussiere(true)).toBeLessThan(0);
  });
});

describe("caméra : le plafond ne perd pas le joueur", () => {
  const frame: Frame = { width: 60, height: 20, halfW: 9, halfH: 6.5 };
  const p = (over: Partial<Follow> = {}): Follow => ({ cx: 20, cy: -8, vx: 0, ground: true, ...over });

  it("au sol à l'endroit l'image se recentre un peu au-dessus, au plafond un peu au-dessous", () => {
    expect(snapCamera(p(), frame).y).toBeGreaterThan(-8);
    expect(snapCamera(p({ flip: true }), frame).y).toBeLessThan(-8);
  });

  it("le suivi tient le personnage dans l'image des deux côtés (zone morte comprise)", () => {
    for (const flip of [false, true]) {
      let view: CameraView = snapCamera(p({ flip }), frame);
      for (let i = 0; i < 600; i++) {
        const cy = -8 + (i < 300 ? 0 : -3) + (i > 450 ? 4 : 0);
        view = followCamera(view, p({ flip, cy, ground: i % 7 === 0 }), frame, 1 / 60);
        expect(Math.abs(cy - view.y), `${flip} ${i}`).toBeLessThan(frame.halfH * view.zoom);
      }
    }
  });
});

describe("`?bac=gravite`", () => {
  const nouveaux = MODULES.filter((m) => (m.tags as string[]).some((t) => t === "gravite" || t === "accroche") && !isHazardPiece(m.tags));
  // Lot JM3 : `sauteur-plafond` (un sauteur au plafond) est dans `?bac=ennemis`.

  it("les quinze morceaux étiquetés `gravite` ou `accroche`, et eux seuls", () => {
    expect(nouveaux).toHaveLength(15);
    expect(BAC_GRAVITE.map((b) => b.id).sort()).toEqual(nouveaux.map((m) => m.id).sort());
    expect(BACS.gravite).toBe(BAC_GRAVITE);
    expect(TAG_LABELS).toHaveProperty("gravite");
    expect(TAG_LABELS).toHaveProperty("accroche");
  });

  it("la découverte d'abord (la gravité, puis le mur marqué), ensuite du plus simple au plus retors : l'exigence mesurée ne baisse jamais", () => {
    expect(BAC_GRAVITE[0]!.id).toBe("envers-decouverte");
    expect(BAC_GRAVITE[1]!.id).toBe("grimpe-douce");
    let last = 0;
    for (const b of BAC_GRAVITE.slice(2)) {
      const e = variantExigence(moduleSolutions(b.id, b.variant));
      expect(e, `${b.id} v${b.variant}`).toBeGreaterThanOrEqual(1);
      expect(e, `${b.id} v${b.variant}`).toBeGreaterThanOrEqual(last);
      last = e;
    }
    expect(last).toBe(5);
  });

  it("s'assemble en un niveau jouable avec des portiques et des murs accrocheurs, dans la version courante", () => {
    const bac = buildBac("gravite");
    expect(bac.pieces.map((p) => p.id)).toEqual(BAC_GRAVITE.map((b) => b.id));
    expect(bac.level.simVersion).toBe(JUMP_SIM_VERSION);
    expect(bac.level.gates.some((g) => g.inverted)).toBe(true);
    expect(bac.level.gates.some((g) => !g.inverted)).toBe(true);
    expect(bac.level.tiles.includes(17)).toBe(true);
    expect(bac.levelId).toBe("bac-gravite");
    expect(initialAttempt(bac.level).gravity).toBe(GRAVITY_NORMAL);
  });

  it("l'adresse, la page d'outils et son préréglage", () => {
    expect(readUrlOptions("?bac=gravite").bac).toBe("gravite");
    expect(readUrlOptions("?bac=inconnu").bac).toBeNull();
    expect(URL_OPTIONS.some((o) => o.name === "bac" && o.values.includes("gravite"))).toBe(true);
    expect(CIBLES).toContain("bac-gravite");
    expect(buildQuery({ ...DEFAULT_ADMIN, cible: "bac-gravite" }, { restreint: false, aujourdhui: "2026-10-29" })).toContain("bac=gravite");
    expect(PRESETS.some((x) => x.label.includes("gravité"))).toBe(true);
  });
});

describe("tutoriel et « Comment jouer »", () => {
  it("le tutoriel passe par un mur accrocheur et deux portiques (une consigne par capacité) et reste en version 19", () => {
    const lv = tutorielLevel();
    expect(lv.simVersion).toBe(GRAVITY_VERSION);
    expect(JUMP_SIM_VERSION).toBeGreaterThanOrEqual(GRAVITY_VERSION);
    expect(TUTORIEL_DONNEES.pieces.map((x) => x.id)).toEqual(expect.arrayContaining(["mur-seul", "grimpe-douce", "envers-decouverte"]));
    expect(lv.tiles.includes(17)).toBe(true);
    expect(lv.gates.length).toBeGreaterThan(0);
    expect(CONSIGNES.indexOf("mur")).toBeLessThan(CONSIGNES.indexOf("accroche"));
    expect(CONSIGNES.indexOf("accroche")).toBeLessThan(CONSIGNES.indexOf("gravite"));
    for (const id of ["accroche", "gravite"]) {
      for (const cat of [TUTO_FR, TUTO_EN]) {
        expect(cat, id).toHaveProperty([`tutoriel.${id}.titre`]);
        expect(cat, id).toHaveProperty([`tutoriel.${id}.texte`]);
      }
    }
  });

  it("« Comment jouer » a deux points de plus, chacun avec son dessin, en français et en anglais", () => {
    expect(HOWTO_POINTS).toHaveLength(5);
    for (const k of ["aide.point4", "aide.point5"] as const) {
      expect(HOWTO_DESSINS[k], k).toBeTruthy();
      expect(String(CATALOGUE_JUMP.fr[k]).length, k).toBeGreaterThan(20);
      expect(String(CATALOGUE_JUMP.en[k]).length, k).toBeGreaterThan(20);
    }
    expect(String(CATALOGUE_JUMP.fr["aide.point4"])).toMatch(/mur/);
    expect(String(CATALOGUE_JUMP.fr["aide.point5"])).toMatch(/portique/);
  });
});
