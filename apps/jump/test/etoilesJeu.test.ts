import "./calendrier";
import { describe, expect, it } from "vitest";
import {
  DEFAULT_JUMP_PARAMS,
  INPUT_RIGHT,
  UNITS_PER_TILE,
  initialAttempt,
  parseLevel,
  stepAttempt,
  type AttemptState,
  type Level,
} from "@cdj/jump-sim";
import { contrastRatio, hueDistance } from "../src/contrast";
import { soundFor, STAR_NOTES, noteFreq } from "../src/audioLogic";
import { EVENT_KINDS, eventsBetween, starEvents, type GameEvent } from "../src/events";
import { PALETTES } from "../src/palette";
import { Particles, feelColors, feelEvent } from "../src/feel";
import { defaultSettings, feelLevels } from "../src/settings";
import { BURST_SECONDS, BURST_SHARDS, STAR_LOOK, STAR_OUTLINE, STAR_RADIUS, buildStarArt, starBob, starBurst, starPoints } from "../src/star";
import { HAZARD, PLAYER, THEMES, solidColors } from "../src/themes";
import { backdropColors } from "./fonds";
import { accorderEtoiles, lireProgression, ecrireProgression, noterArrivee, progressionVide, totalEtoiles, unionEtoiles, etoilesDuNiveau } from "../src/campagne/campagneLogique";
import { fusion } from "../crazygames/sauvegarde";
import { Group } from "three";
import { createStarArt } from "../src/starArt";

// Lot JCG9 — les étoiles de campagne vues par le jeu : l'événement de ramassage (lu dans `AttemptState.stars`), le carillon qui monte, l'éclat sans secousse, le dessin (or cerné, lisible sur les six
// thèmes, jamais rouge), et l'étoile **acquise pour toujours** (union des masques à chaque arrivée, y compris une partie plus lente ; fusion des appareils et du compte).

const T = UNITS_PER_TILE;
const P = DEFAULT_JUMP_PARAMS;

/** Un couloir plat de 30 colonnes, départ à gauche, arrivée à droite, trois étoiles sur le chemin (au sol : on les ramasse en courant). */
function couloir(): Level {
  const rows: string[] = [];
  for (let r = 0; r < 12; r++) rows.push("#" + ".".repeat(28) + "#");
  rows[0] = "#".repeat(30);
  rows[10] = "#S" + ".".repeat(26) + "F#";
  rows[11] = "#".repeat(30);
  return parseLevel(rows.join("\n") + "\n\nversion 17\nsection salle 0-29\netoile 1 8,10\netoile 2 14,10\netoile 3 20,10\n");
}

const jouer = (level: Level, n: number): { events: GameEvent[]; last: AttemptState } => {
  let s = initialAttempt(level);
  const events: GameEvent[] = [];
  for (let k = 0; k < n; k++) {
    const next = stepAttempt(s, INPUT_RIGHT, level, P);
    events.push(...eventsBetween(s, next, level, P, k));
    s = next;
  }
  return { events, last: s };
};

describe("lot JCG9 — l'événement de ramassage", () => {
  const level = couloir();
  it("`etoile` est un événement de jeu ; une étoile ramassée en courant en donne un seul, avec son rang dans la partie", () => {
    expect(EVENT_KINDS).toContain("etoile");
    const { events } = jouer(level, 280);
    const pris = events.filter((e) => e.kind === "etoile") as Extract<GameEvent, { kind: "etoile" }>[];
    expect(pris.map((e) => e.index)).toEqual([0, 1, 2]);
    expect(pris.map((e) => e.count)).toEqual([1, 2, 3]);
    expect(pris.every((e) => e.source === "jeu")).toBe(true);
    // Au centre de l'étoile (tuiles, y vers le bas).
    expect(pris[0]).toMatchObject({ x: 8.5, y: 10.5 });
  });
  it("rien pour un niveau sans étoile, ni quand l'état ne change pas", () => {
    const rows = ["#####", "#S.F#", "#####"].join("\n") + "\n";
    const sans = parseLevel(rows);
    const a = initialAttempt(sans);
    expect(starEvents(sans, a, a, 0, "jeu")).toEqual([]);
    expect(starEvents(level, initialAttempt(level), initialAttempt(level), 0, "jeu")).toEqual([]);
  });
  it("une étoile gardée après une mort ne se ramasse pas deux fois : la comparaison ne voit que le bit qui passe de 0 à 1", () => {
    const a = { ...initialAttempt(level), stars: 1 };
    const b = { ...initialAttempt(level), stars: 3 };
    const ev = starEvents(level, a, b, 5, "jeu");
    expect(ev).toHaveLength(1);
    expect(ev[0]).toMatchObject({ kind: "etoile", index: 1, count: 2 });
    // Un nouvel essai efface : aucun événement.
    expect(starEvents(level, b, { ...b, stars: 0 }, 6, "jeu")).toEqual([]);
  });
});

describe("lot JCG9 — le son, l'éclat, jamais de secousse", () => {
  const e = (count: number, source: "jeu" | "heros" | "vie" = "jeu"): GameEvent => ({ tick: 0, source, kind: "etoile", index: count - 1, count, x: 3, y: 4 });
  it("le carillon monte avec les étoiles prises dans la partie", () => {
    expect(STAR_NOTES[0]).toBeLessThan(STAR_NOTES[1]);
    expect(STAR_NOTES[1]).toBeLessThan(STAR_NOTES[2]);
    const freq = (n: number) => soundFor(e(n))!.layers[0]!.freq;
    expect(freq(1)).toBeCloseTo(noteFreq(STAR_NOTES[0]), 3);
    expect(freq(2)).toBeGreaterThan(freq(1));
    expect(freq(3)).toBeGreaterThan(freq(2));
    expect(soundFor(e(1))!.id).toBe("etoile");
  });
  it("seule la partie du joueur sonne (ni le héros, ni les autres vies d'un carnage)", () => {
    expect(soundFor(e(1, "heros"))).toBeNull();
    expect(soundFor(e(1, "vie"))).toBeNull();
  });
  it("des étincelles claires, aucune secousse de caméra ni vibration ; rien pour un autre que le joueur", () => {
    const pool = new Particles(64);
    const out = feelEvent(e(2), pool, feelColors(PALETTES[0]!), feelLevels(defaultSettings()));
    expect(pool.emitted).toBeGreaterThan(0);
    expect(out.shake).toBe(0);
    expect(out.vibrate).toBeNull();
    const none = new Particles(64);
    feelEvent(e(2, "heros"), none, feelColors(PALETTES[0]!), feelLevels(defaultSettings()));
    expect(none.emitted).toBe(0);
  });
});

describe("lot JCG9 — le dessin : or franc, cerné, lisible sur les six thèmes, jamais rouge", () => {
  it("la couleur : loin du rouge des dangers (≥ 40°) ; les teintes de l'or sont chaudes mais ne sont pas celles du danger", () => {
    for (const c of [STAR_LOOK.fill, STAR_LOOK.shade, STAR_LOOK.light, STAR_LOOK.halo]) expect(hueDistance(c, HAZARD), c.toString(16)).toBeGreaterThanOrEqual(25);
    expect(hueDistance(STAR_LOOK.fill, HAZARD)).toBeGreaterThanOrEqual(40);
    // Le personnage est un carré : la forme (cinq branches, flottement) le distingue, le test garde la trace de la proximité de teinte.
    expect(hueDistance(STAR_LOOK.fill, PLAYER)).toBeLessThan(40);
  });
  it("sur le ciel, chaque plan et chaque tuile pleine de chacun des six thèmes : le plein ou son cerne à 3:1, et le plein à 3:1 du cerne s'il en a besoin", () => {
    expect(Object.keys(THEMES)).toHaveLength(6);
    expect(contrastRatio(STAR_LOOK.fill, STAR_LOOK.outline)).toBeGreaterThanOrEqual(3);
    for (const [nom, th] of Object.entries(THEMES)) {
      for (const fond of [...backdropColors(th), ...solidColors(th)]) {
        const direct = contrastRatio(STAR_LOOK.fill, fond) >= 3;
        const cerne = contrastRatio(STAR_LOOK.outline, fond) >= 3 && contrastRatio(STAR_LOOK.fill, STAR_LOOK.outline) >= 3;
        expect(direct || cerne, `${nom} ${fond.toString(16)}`).toBe(true);
      }
    }
  });
  it("la géométrie : une étoile à cinq branches centrée sur sa tuile, dans la boîte de ramassage élargie du cerne", () => {
    const pts = starPoints(STAR_RADIUS);
    expect(pts).toHaveLength(20);
    const b = buildStarArt().bounds();
    expect(b.maxY).toBeCloseTo(STAR_RADIUS + STAR_OUTLINE, 3);
    expect(b.minX).toBeCloseTo(-b.maxX, 3);
    expect(b.maxX - b.minX).toBeLessThanOrEqual(1);
    expect(buildStarArt().triangles).toBeGreaterThan(20);
  });
});

describe("lot JCG9 — le mouvement (pur) : posée sans effets, éclat de 0,45 s", () => {
  it("sans mouvement : aucun flottement, aucun éclat", () => {
    expect(starBob(1.234, 2, false)).toEqual({ dy: 0, scale: 1 });
    expect(starBurst(0.1, false)).toBeNull();
  });
  it("avec mouvement : flotte peu (jamais plus de 0,1 tuile), l'éclat naît, grandit en s'éteignant, finit", () => {
    for (let t = 0; t < 5; t += 0.1) expect(Math.abs(starBob(t, 1, true).dy)).toBeLessThanOrEqual(0.1);
    expect(starBurst(-0.1, true)).toBeNull();
    const a = starBurst(0.05, true)!;
    const b = starBurst(0.3, true)!;
    expect(b.ringScale).toBeGreaterThan(a.ringScale);
    expect(b.ringOpacity).toBeLessThan(a.ringOpacity);
    expect(b.shardDistance).toBeGreaterThan(a.shardDistance);
    expect(starBurst(BURST_SECONDS, true)).toBeNull();
    expect(BURST_SHARDS).toBe(8);
  });
});

describe("lot JCG9 — une étoile ramassée reste acquise", () => {
  const MED = { author: 1000, gold: 1100, silver: 1300, bronze: 1700 };
  const place = { monde: 0, niveau: 0 };
  it("la partie lente sans étoile n'enlève rien ; le record de temps reste celui de la meilleure partie", () => {
    const p = progressionVide();
    const a = noterArrivee(p, place, 1500, 0, MED, 0b001); // 1re partie : l'étoile 1
    expect(a).toMatchObject({ etoilesEssai: 1, etoilesNouvelles: 1, etoilesAcquises: 1 });
    const b = noterArrivee(p, place, 2200, 2, MED, 0); // plus lente, sans étoile
    expect(b.record).toBe(false);
    expect(b).toMatchObject({ etoilesEssai: 0, etoilesNouvelles: 0, etoilesAcquises: 1 });
    expect(p.niveaux["1-1"]).toMatchObject({ t: 1500, e: 1 });
    expect(etoilesDuNiveau(p, "1-1")).toBe(1);
  });
  it("une partie plus lente qui prend une autre étoile l'ajoute sans toucher au temps ; une partie plus rapide garde les anciennes", () => {
    const p = progressionVide();
    noterArrivee(p, place, 1500, 0, MED, 0b001);
    const lente = noterArrivee(p, place, 2000, 0, MED, 0b100);
    expect(lente).toMatchObject({ etoilesNouvelles: 0b100, etoilesAcquises: 0b101 });
    expect(p.niveaux["1-1"]).toMatchObject({ t: 1500, e: 0b101 });
    const rapide = noterArrivee(p, place, 1200, 0, MED, 0b010);
    expect(rapide.record).toBe(true);
    expect(p.niveaux["1-1"]).toMatchObject({ t: 1200, e: 0b111 });
    expect(totalEtoiles(p)).toBe(3);
    // Reprise de la même étoile : rien de nouveau.
    expect(noterArrivee(p, place, 1300, 0, MED, 0b111).etoilesNouvelles).toBe(0);
  });
  it("sans étoile jamais, le record n'a pas de champ `e` (la forme d'avant)", () => {
    const p = progressionVide();
    noterArrivee(p, place, 1500, 0, MED);
    expect(p.niveaux["1-1"]).toEqual({ t: 1500, d: 0, m: 3 });
    expect(ecrireProgression(p)).not.toContain('"e"');
  });
  it("gardée puis relue ; un masque illisible est ignoré", () => {
    const p = progressionVide();
    noterArrivee(p, place, 1500, 0, MED, 0b110);
    expect(lireProgression(ecrireProgression(p)).niveaux["1-1"]).toMatchObject({ e: 0b110 });
    const brut = JSON.stringify({ v: 1, n: { "1-1": { t: 10, d: 0, m: 0, e: 9 }, "1-2": { t: 10, d: 0, m: 0, e: "x" } }, f: true });
    expect(lireProgression(brut).niveaux["1-1"]).toEqual({ t: 10, d: 0, m: 0 });
    expect(lireProgression(brut).niveaux["1-2"]).toEqual({ t: 10, d: 0, m: 0 });
  });
  it("la réponse du serveur ajoute ses étoiles (jamais moins que l'appareil) et rend les nouvelles", () => {
    const p = progressionVide();
    noterArrivee(p, place, 1500, 0, MED, 0b001);
    expect(accorderEtoiles(p, place, 0b011)).toBe(0b010);
    expect(p.niveaux["1-1"]!.e).toBe(0b011);
    expect(accorderEtoiles(p, place, 0)).toBe(0); // un serveur qui ne sait rien n'enlève rien
    expect(accorderEtoiles(p, place, undefined)).toBe(0);
    expect(accorderEtoiles(p, { monde: 3, niveau: 3 }, 7)).toBe(0); // niveau jamais fini ici : rien à accorder
    expect(p.niveaux["1-1"]!.e).toBe(0b011);
    expect(unionEtoiles(0b001, 0b100)).toBe(0b101);
    expect(unionEtoiles(9, "x")).toBe(0);
  });
});

describe("lot JCG9 — CrazyGames : la sauvegarde du compte fait l'union des étoiles", () => {
  const sauve = (n: Record<string, unknown>) => JSON.stringify({ v: 1, n, f: true });
  it("le meilleur temps vient d'un côté, les étoiles des deux", () => {
    const local = sauve({ "1-1": { t: 1000, d: 0, m: 1, e: 0b001 }, "1-2": { t: 900, d: 0, m: 2 } });
    const compte = sauve({ "1-1": { t: 1400, d: 1, m: 3, e: 0b110 }, "1-3": { t: 800, d: 0, m: 2, e: 0b010 } });
    const n = JSON.parse(fusion("jump:campagne", local, compte)).n;
    expect(n["1-1"]).toEqual({ t: 1000, d: 0, m: 1, e: 0b111 });
    expect(n["1-2"]).toEqual({ t: 900, d: 0, m: 2 });
    expect(n["1-3"]).toEqual({ t: 800, d: 0, m: 2, e: 0b010 });
  });
  it("un niveau fini sur l'appareil mais pas sur le compte garde ses étoiles ; un masque illisible vaut 0", () => {
    const n = JSON.parse(fusion("jump:campagne", sauve({ "2-1": { t: 700, d: 0, m: 1, e: 0b101 } }), sauve({ "2-1": { t: 900, d: 0, m: 2, e: 99 } }))).n;
    expect(n["2-1"]).toEqual({ t: 700, d: 0, m: 1, e: 0b101 });
  });
});

describe("lot JCG9 — la scène : les étoiles du niveau (Three.js sans WebGL)", () => {
  const level = couloir();
  it("rien pour un niveau sans étoile ; sinon une étoile visible par bit non pris, qui disparaît quand elle est prise et revient avec un nouvel essai", () => {
    expect(createStarArt(new Group(), parseLevel(["#####", "#S.F#", "#####"].join("\n") + "\n"))).toBeNull();
    const world = new Group();
    const art = createStarArt(world, level)!;
    const s0 = initialAttempt(level);
    art.update(s0, 1, true, true);
    expect(art.stats.visible).toEqual([true, true, true]);
    expect(art.stats.x).toEqual([8.5, 14.5, 20.5]);
    // Étoile 2 prise : seule elle disparaît, son éclat part ; une mort ne la rend pas (le bit reste).
    art.collect(1, 1);
    art.update({ ...s0, stars: 0b010 }, 1.1, true, true);
    expect(art.stats.visible).toEqual([true, false, true]);
    expect(art.stats.bursts).toBe(1);
    expect(art.stats.picked).toBe(1);
    art.update({ ...s0, stars: 0b010 }, 3, true, true); // l'éclat est fini
    expect(art.stats.bursts).toBe(0);
    // Nouvel essai (bit effacé) : elle revient.
    art.update(s0, 3.1, true, true);
    expect(art.stats.visible).toEqual([true, true, true]);
  });
  it("sans mouvement : posées tout droit, aucun éclat ; une lecture (`showing` faux) n'en montre aucune", () => {
    const art = createStarArt(new Group(), level)!;
    const s0 = initialAttempt(level);
    art.collect(0, 1);
    art.update({ ...s0, stars: 1 }, 1.1, false, true);
    expect(art.stats.bursts).toBe(0);
    art.update(s0, 5, false, true);
    expect(art.stats.y).toEqual([-10.5, -10.5, -10.5]);
    art.update(s0, 5, true, false);
    expect(art.stats.visible).toEqual([false, false, false]);
  });
});
