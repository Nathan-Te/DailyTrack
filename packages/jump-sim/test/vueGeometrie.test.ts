import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { ATTEMPT_RUNNING, DEFAULT_JUMP_PARAMS, INPUT_JUMP, INPUT_RIGHT, PLAYER_HEIGHT, PLAYER_WIDTH, UNITS_PER_TILE as T, initialAttempt, parseLevel, stepAttempt, type AttemptState, type Level } from "../src/index";
import { GRAVITY_INVERTED, mirrorPlayer } from "../src/index";
import { ROUTE_HUD } from "../src/vueCadre";
import { ENTREE_PAS, GARDE_PAS, VueGeometrie, ZOOM_BAS_MAX, extremesGeometrie } from "../src/vueGeometrie";

// Lot JCG11 — la caméra du niveau du jour : elle anticipe d'après la grille et la vitesse du personnage, jamais d'après la preuve de l'auteur.
const DEMI = 6.5;
const DEMI_L = (6.5 * 16) / 9;
const ICI = dirname(fileURLToPath(import.meta.url));

/** Une plate-forme de départ (rangée 8), un puits de 4 tuiles de large qui descend de 24 rangées, un sol au fond (rangée 33) et l'arrivée au fond. */
function puits(): Level {
  const rows: string[] = [];
  for (let r = 0; r < 34; r++) {
    if (r === 0 || r === 33) rows.push("#".repeat(16));
    else if (r === 8) rows.push("#S.............#");
    else if (r < 8) rows.push("#" + ".".repeat(14) + "#");
    else if (r === 32) rows.push("#######.F..#####");
    else rows.push("#######....#####");
  }
  return parseLevel(rows.join("\n"));
}

/** Le texte du puits (rangées de haut en bas), pour en faire le miroir. */
function puitsTexte(): string[] {
  const rows: string[] = [];
  for (let r = 0; r < 34; r++) {
    if (r === 0 || r === 33) rows.push("#".repeat(16));
    else if (r === 8) rows.push("#S.............#");
    else if (r < 8) rows.push("#" + ".".repeat(14) + "#");
    else if (r === 32) rows.push("#######.F..#####");
    else rows.push("#######....#####");
  }
  return rows;
}

/** Une salle plate et large : un sol, un plafond à 12 rangées, départ au milieu, rien d'autre (aucun mur à portée de saut). */
function salle(): Level {
  const rows: string[] = ["#".repeat(120)];
  for (let r = 1; r < 12; r++) rows.push(r === 10 ? "#" + ".".repeat(50) + "S" + ".".repeat(66) + "F#" : "#" + ".".repeat(118) + "#");
  rows.push("#".repeat(120));
  return parseLevel(rows.join("\n"));
}

/** Le personnage posé en (x, y) tuiles (coin haut-gauche), en l'air avec la vitesse donnée (unités par pas). */
function enAir(level: Level, col: number, row: number, vx: number, vy: number): AttemptState {
  const a = initialAttempt(level);
  return { ...a, status: ATTEMPT_RUNNING, time: 10, player: { ...a.player, x: Math.round(col * T), y: Math.round(row * T), vx, vy, ground: 0, air: 20 } };
}
const centre = (a: AttemptState) => ({ cx: (a.player.x + PLAYER_WIDTH / 2) / T, cy: -(a.player.y + PLAYER_HEIGHT / 2) / T });

describe("vueGeometrie : où l'on va retomber, d'après la grille (lot JCG11)", () => {
  it("au sol : rien à anticiper, l'image reste normale", () => {
    const level = puits();
    const a = initialAttempt(level);
    const { cx, cy } = centre(a);
    expect(a.player.ground).toBe(1);
    expect(new VueGeometrie().vue(level, a, DEFAULT_JUMP_PARAMS, cx, cy, DEMI, DEMI_L, cx)).toBeNull();
  });

  it("une chute au-dessus d'un puits de 24 rangées : après un court délai l'image descend avec le personnage et ne s'élargit que de ZOOM_BAS_MAX (retouche JM1)", () => {
    const level = puits();
    let a = enAir(level, 7.1, 8.2, 0, 300);
    const vue = new VueGeometrie();
    let premier = -1;
    let derniere: ReturnType<VueGeometrie["vue"]> = null;
    let milieu: { v: ReturnType<VueGeometrie["vue"]>; cy: number } | null = null;
    let c = centre(a);
    for (let t = 0; t < 150; t++) {
      a = stepAttempt(a, 0, level, DEFAULT_JUMP_PARAMS);
      c = centre(a);
      derniere = vue.vue(level, a, DEFAULT_JUMP_PARAMS, c.cx, c.cy, DEMI, DEMI_L, c.cx);
      if (derniere && premier < 0) premier = t;
      if (derniere) expect(derniere.demi).toBeLessThanOrEqual(DEMI * ZOOM_BAS_MAX + 1e-9);
      if (t === 90) milieu = { v: derniere, cy: c.cy };
    }
    // le délai d'entrée : rien pendant les premiers pas, puis l'image arrive
    expect(premier).toBeGreaterThanOrEqual(ENTREE_PAS - 1);
    expect(milieu!.v).not.toBeNull();
    // en pleine chute le personnage reste dans l'image, avec la marge de la bande des plaques au-dessus de lui, et on voit loin sous lui
    expect(milieu!.v!.y + milieu!.v!.demi).toBeGreaterThan(milieu!.cy + ROUTE_HUD * DEMI);
    expect(milieu!.v!.y - milieu!.v!.demi).toBeLessThan(milieu!.cy - 6);
  });

  it("l'image ne se resserre pas en plein vol, se garde après l'atterrissage, puis se relâche (retouche JM1 : plus de pompage d'un saut à l'autre)", () => {
    const level = puits();
    let a = enAir(level, 7.1, 8.2, 0, 300);
    const vue = new VueGeometrie();
    let demiMax = 0;
    let atterri = -1;
    let dernierVol: ReturnType<VueGeometrie["vue"]> = null;
    for (let t = 0; t < 400; t++) {
      a = stepAttempt(a, 0, level, DEFAULT_JUMP_PARAMS);
      const { cx, cy } = centre(a);
      const v = vue.vue(level, a, DEFAULT_JUMP_PARAMS, cx, cy, DEMI, DEMI_L, cx);
      if (a.player.ground !== 1) {
        dernierVol = v;
        if (v) {
          expect(v.demi, `pas ${t}`).toBeGreaterThanOrEqual(demiMax - 1e-9);
          demiMax = v.demi;
        }
      } else {
        if (atterri < 0) atterri = t;
        // à la pose : l'image qu'on montrait en vol est gardée, centrée sur le personnage
        if (t === atterri && dernierVol) expect(v, "gardée à la pose").not.toBeNull();
        if (t - atterri > GARDE_PAS + 4) expect(v).toBeNull();
      }
    }
    expect(atterri).toBeGreaterThan(0);
    expect(demiMax).toBeGreaterThan(DEMI * 1.1);
  });

  it("une montée rapide dans une cheminée (sauts muraux enchaînés) : l'image ne s'élargit que de ZOOM_BAS_MAX et le personnage reste dans l'image visée (retouche JM1 : la montée est bornée comme la chute)", () => {
    const rows: string[] = ["#".repeat(8)];
    for (let r = 1; r < 44; r++) rows.push(r === 42 ? "#S....F#" : "#" + ".".repeat(6) + "#");
    rows.push("#".repeat(8));
    const level = parseLevel(rows.join("\n"));
    let a = enAir(level, 3, 40, 0, -2000);
    const vue = new VueGeometrie();
    let vues = 0;
    for (let t = 0; t < 200; t++) {
      a = stepAttempt(a, INPUT_RIGHT | INPUT_JUMP, level, DEFAULT_JUMP_PARAMS);
      const { cx, cy } = centre(a);
      const v = vue.vue(level, a, DEFAULT_JUMP_PARAMS, cx, cy, DEMI, DEMI_L, cx);
      if (!v) continue;
      vues++;
      expect(v.demi, `pas ${t}`).toBeLessThanOrEqual(DEMI * ZOOM_BAS_MAX + 1e-9);
      expect(cy, `pas ${t} : personnage sous le haut de l'image`).toBeLessThan(v.y + v.demi);
      expect(cy, `pas ${t} : personnage au-dessus du bas de l'image`).toBeGreaterThan(v.y - v.demi);
    }
    expect(vues).toBeGreaterThan(0);
  });

  it("l'estimation donne le plus bas où l'on se pose, avec la vraie physique", () => {
    const level = puits();
    const a = enAir(level, 7.1, 8.2, 0, 300);
    const { cx, cy } = centre(a);
    const e = extremesGeometrie(level, a, DEFAULT_JUMP_PARAMS, cx, cy)!;
    expect(e.ymin).toBeGreaterThan(-33);
    expect(e.ymin).toBeLessThan(-30);
    expect(e.ymax).toBeCloseTo(cy, 5);
  });

  it("un saut ordinaire sur le plat : l'image reste normale", () => {
    const level = salle();
    let a = initialAttempt(level);
    const vue = new VueGeometrie();
    let enL = 0;
    let vues = 0;
    for (let t = 0; t < 200; t++) {
      a = stepAttempt(a, INPUT_RIGHT | (t % 60 < 30 ? 4 : 0), level, DEFAULT_JUMP_PARAMS); // des sauts en courant
      const { cx, cy } = centre(a);
      if (a.player.ground !== 1) enL++;
      if (vue.vue(level, a, DEFAULT_JUMP_PARAMS, cx, cy, DEMI, DEMI_L, cx) !== null) vues++;
    }
    expect(enL).toBeGreaterThan(20); // il a bien sauté
    expect(vues).toBe(0);
  });

  // Lot JM2 — la gravité inversée : la caméra regarde au-dessus du plafond comme elle regarde sous le sol, c'est le même calcul dans le repère miroir.
  it("gravité inversée : la même chute, retournée, donne exactement les mêmes images visées, retournées (le plafond est le sol)", () => {
    const normal = puits();
    // Le puits retourné : les rangées dans l'ordre inverse (départ en bas, vide au-dessus), et un portique `U` posé hors de portée du personnage pour que le niveau soit un niveau de gravité.
    const texte = [...puitsTexte()].reverse();
    const miroir = parseLevel(texte.join("\n") + "\n\nversion 19");
    expect(miroir.height).toBe(normal.height);
    const H = normal.height;
    let a = enAir(normal, 7.1, 8.2, 0, 300);
    // L'état inversé : le miroir exact du personnage, la gravité à l'envers.
    let b: AttemptState = { ...a, gravity: GRAVITY_INVERTED, player: mirrorPlayer(miroir, a.player) };
    const vn = new VueGeometrie();
    const vi = new VueGeometrie();
    let vus = 0;
    for (let t = 0; t < 160; t++) {
      a = stepAttempt(a, 0, normal, DEFAULT_JUMP_PARAMS);
      b = stepAttempt(b, 0, miroir, DEFAULT_JUMP_PARAMS);
      const cn = centre(a);
      const ci = centre(b);
      expect(ci.cy).toBeCloseTo(-H - cn.cy, 6);
      const n = vn.vue(normal, a, DEFAULT_JUMP_PARAMS, cn.cx, cn.cy, DEMI, DEMI_L, cn.cx);
      const i = vi.vue(miroir, b, DEFAULT_JUMP_PARAMS, ci.cx, ci.cy, DEMI, DEMI_L, ci.cx);
      expect(i === null, `pas ${t}`).toBe(n === null);
      if (n && i) {
        vus++;
        expect(i.y).toBeCloseTo(-H - n.y, 6);
        expect(i.demi).toBeCloseTo(n.demi, 6);
        // Le personnage au plafond reste dans l'image visée.
        expect(Math.abs(ci.cy - i.y)).toBeLessThan(i.demi);
      }
    }
    expect(vus).toBeGreaterThan(20);
  });

  it("gravité inversée : un portique traversé repart de zéro (aucune estimation gardée d'un repère à l'autre)", () => {
    const miroir = parseLevel([...puitsTexte()].reverse().join("\n") + "\n\nversion 19");
    const a0 = enAir(miroir, 7.1, 20.2, 0, -300);
    const b: AttemptState = { ...a0, gravity: GRAVITY_INVERTED, player: mirrorPlayer(miroir, a0.player) };
    const vue = new VueGeometrie();
    const c = centre(b);
    for (let t = 0; t < 90; t++) vue.vue(miroir, b, DEFAULT_JUMP_PARAMS, c.cx, c.cy, DEMI, DEMI_L, c.cx);
    // Retour à l'endroit : la vue ne garde rien de ce qui a été visé à l'envers (au premier pas, aucun délai d'entrée n'est déjà écoulé).
    const retour = vue.vue(miroir, { ...b, gravity: 0 }, DEFAULT_JUMP_PARAMS, c.cx, c.cy, DEMI, DEMI_L, c.cx);
    expect(retour).toBeNull();
  });

  it("déterministe : la même partie donne exactement les mêmes images visées", () => {
    const jouer = (): string => {
      const level = puits();
      let a = initialAttempt(level);
      const vue = new VueGeometrie();
      const sortie: unknown[] = [];
      for (let t = 0; t < 400; t++) {
        a = stepAttempt(a, INPUT_RIGHT, level, DEFAULT_JUMP_PARAMS);
        const { cx, cy } = centre(a);
        sortie.push(vue.vue(level, a, DEFAULT_JUMP_PARAMS, cx, cy, DEMI, DEMI_L, cx));
      }
      return JSON.stringify(sortie);
    };
    const un = jouer();
    expect(un).toBe(jouer());
    expect(un).toContain('"demi"'); // la partie a bien traversé le puits
  });

  it("jamais de lecture de la preuve de l'auteur : aucun module chargé par la caméra n'est une rediffusion, un niveau du jour ou un fichier figé", () => {
    const vus = new Set<string>();
    const lire = (fichier: string): void => {
      if (vus.has(fichier)) return;
      vus.add(fichier);
      const texte = readFileSync(join(ICI, "..", "src", `${fichier}.ts`), "utf8");
      for (const m of texte.matchAll(/from "\.\/([^"]+)"/g)) lire(m[1]!);
    };
    lire("vueGeometrie");
    expect([...vus].sort()).not.toEqual([]);
    for (const interdit of ["replay", "daily", "frozen", "figes", "solutions", "vueAnticipee", "demo", "campagne"]) expect(vus.has(interdit), interdit).toBe(false);
    const source = readFileSync(join(ICI, "..", "src", "vueGeometrie.ts"), "utf8").replace(/\/\/.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "");
    expect(source).not.toMatch(/ReplayRunner|JumpReplay|routeDe|decodeReplay|\.replay|preuve/i);
  });
});
