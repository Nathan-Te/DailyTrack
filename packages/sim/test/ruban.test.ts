import { describe, expect, it } from "vitest";
import { decodeReplay, encodeReplay } from "../src/replay";
import { creerPoint, pointRuban, poserSur, pasRuban, vitesseMinLooping, atan2 } from "../src/ruban";
import { circuitEssai, circuitEssaiMesure, courseDuPilote, creerCourse, pasCourse, piloteRuban, rejouerRuban, repereNomme, tientSurLeMur, traverse, vitesseMinimale, vitesseMinimaleMur } from "../src/rubanCourse";

// Lot TM3 — la version d'essai de la simulation (le ruban) : géométrie, déterminisme, rediffusion, vitesses minimales, pilote. Rien de ce fichier ne touche `stepCar`.
const circuit = circuitEssai();
const ruban = circuit.ruban;

describe("le ruban : la géométrie ferme ses pièces", () => {
  it("après le looping : cap et haut d'avant, décalé d'une largeur à gauche, et rien d'autre", () => {
    const p = creerPoint();
    const loop = repereNomme(ruban, "looping");
    pointRuban(ruban, loop.s, 0, p);
    const x0 = p.x;
    const z0 = p.z;
    pointRuban(ruban, loop.fin, 0, p);
    expect(p.x - x0).toBeCloseTo(22, 1);
    expect(p.y).toBeCloseTo(0, 1);
    expect(p.z - z0).toBeGreaterThan(10);
    expect(p.tx).toBeCloseTo(0, 3);
    expect(p.ty).toBeCloseTo(0, 3);
    expect(p.tz).toBeCloseTo(1, 3);
    expect(p.ny).toBeCloseTo(1, 3);
  });

  it("le looping monte à deux rayons, à l'envers en haut", () => {
    const p = creerPoint();
    const loop = repereNomme(ruban, "looping");
    let haut = 0;
    let nyMin = 1;
    for (let s = loop.s; s <= loop.fin; s += 0.5) {
      pointRuban(ruban, s, 0, p);
      if (p.y > haut) haut = p.y;
      if (p.ny < nyMin) nyMin = p.ny;
    }
    expect(haut).toBeGreaterThan(34);
    expect(haut).toBeLessThan(38);
    expect(nyMin).toBeLessThan(-0.99);
  });

  it("le mur bascule de 90° puis revient, sans décalage", () => {
    const p = creerPoint();
    const mur = repereNomme(ruban, "mur");
    let nyMin = 1;
    for (let s = mur.s; s <= mur.fin; s += 0.5) {
      pointRuban(ruban, s, 0, p);
      if (Math.abs(p.ny) < nyMin) nyMin = Math.abs(p.ny);
    }
    expect(nyMin).toBeLessThan(0.01); // le haut est horizontal : le mur est vertical
    pointRuban(ruban, mur.fin, 0, p);
    expect(p.ny).toBeCloseTo(1, 3);
  });

  it("les courbures lues sur la table sont celles du looping (2π sur le tour, une seule fois)", () => {
    const loop = repereNomme(ruban, "looping");
    let somme = 0;
    for (let i = Math.round(loop.s / 0.5); i < Math.round(loop.fin / 0.5); i++) somme += ruban.kn[i]! * 0.5;
    expect(somme).toBeGreaterThan(6.0);
    expect(somme).toBeLessThan(6.6);
  });

  it("atan2 déterministe : erreur sous 1e-9 sur le cercle", () => {
    for (let k = -3; k <= 3; k += 0.37) expect(Math.abs(atan2(Math.sin(k), Math.cos(k)) - k)).toBeLessThan(1e-9);
  });
});

describe("le ruban : vitesse minimale d'un looping, et on le comprend", () => {
  it("à plein gaz, la vitesse minimale d'entrée est celle que dit la formule (à 5 m/s près), sous la pointe du plat (48 m/s) : on peut le passer sans plaque, de justesse", () => {
    const v = vitesseMinimale(circuit, "looping");
    expect(Math.abs(v - vitesseMinLooping(18))).toBeLessThan(5);
    expect(v).toBeLessThan(48);
    expect(v).toBeGreaterThan(40);
  });

  it("en roue libre il en faut plus que la pointe du plat : la plaque devient obligatoire", () => {
    expect(vitesseMinimale(circuit, "looping", false)).toBeGreaterThan(55);
  });

  it("trop lent, au volant du pilote mais pied levé : elle décroche dans la moitié haute (appui négatif), vole, ne finit pas le looping", () => {
    const rp = repereNomme(ruban, "looping");
    const c = creerCourse(circuit);
    poserSur(c.car, ruban, rp.s - 10, 44);
    let decroche = 0;
    let hauteur = 0;
    for (let i = 0; i < 120 * 6; i++) {
      const input = piloteRuban(c.car, ruban);
      input.throttle = 0;
      input.brake = 0;
      pasRuban(c.car, input, ruban, c.params, c.par);
      if (c.car.mode === 1 && !decroche) {
        decroche = c.car.decroche;
        hauteur = c.car.y;
      }
    }
    expect(decroche).toBe(1);
    expect(hauteur).toBeGreaterThan(15);
  });

  it("encore plus lent : elle cale dans la montée et redescend en marche arrière, sans que l'appui s'annule", () => {
    const rp = repereNomme(ruban, "looping");
    const c = creerCourse(circuit);
    poserSur(c.car, ruban, rp.s - 10, 30);
    let vMin = 0;
    let premier = 0;
    for (let i = 0; i < 120 * 6; i++) {
      const input = piloteRuban(c.car, ruban);
      input.throttle = 0;
      input.brake = 0;
      pasRuban(c.car, input, ruban, c.params, c.par);
      if (c.car.v < vMin) vMin = c.car.v;
      if (c.car.mode === 1 && !premier) premier = c.car.decroche;
    }
    expect(vMin).toBeLessThan(-5);
    expect(premier).not.toBe(1); // jamais par l'appui négatif : si elle quitte le ruban, c'est en reculant (le bord, le bout du départ)
  });

  it("la vitesse minimale ne dépend pas du moment : monotone (plus vite passe toujours)", () => {
    const v = vitesseMinimale(circuit, "looping");
    for (const d of [1, 3, 8, 20]) expect(traverse(circuit, "looping", v + d).ok).toBe(true);
    for (const d of [1, 3, 8, 20]) expect(traverse(circuit, "looping", v - d).ok).toBe(false);
  });
});

describe("le ruban : le mur", () => {
  it("on y tient à partir d'une vitesse minimale (≈ 22 m/s), moins : on glisse jusqu'au parapet du bas", () => {
    const v = vitesseMinimaleMur(circuit);
    expect(v).toBeGreaterThan(18);
    expect(v).toBeLessThan(28);
    expect(tientSurLeMur(circuit, v + 3)).toBe(true);
    expect(tientSurLeMur(circuit, v - 4)).toBe(false);
  });
});

describe("le ruban : déterminisme et rediffusion (les garanties du modèle de Du Jour)", () => {
  const run = courseDuPilote(circuit)!;

  it("le pilote finit le circuit d'essai, sans reprise, en 15 à 25 s", () => {
    expect(run).not.toBeNull();
    expect(run.respawns).toBe(0);
    expect(run.finishMs).toBeGreaterThan(15000);
    expect(run.finishMs).toBeLessThan(25000);
  });

  it("deux courses du même pilote sont identiques au bit près", () => {
    const b = courseDuPilote(circuit)!;
    expect(b.finishMs).toBe(run.finishMs);
    expect(b.empreinte).toBe(run.empreinte);
  });

  it("la rediffusion, passée par le texte (base64url), redonne le temps et l'empreinte", () => {
    const texte = encodeReplay(run.replay);
    const r = rejouerRuban(circuit, decodeReplay(texte));
    expect(r.finishMs).toBe(run.finishMs);
    expect(r.empreinte).toBe(run.empreinte);
    expect(r.respawns).toBe(0);
    expect(texte.length).toBeLessThan(2500);
  });

  it("une rediffusion truquée (un volant de plus) ne redonne pas le même temps ni la même empreinte", () => {
    const faux = { ...run.replay, runs: run.replay.runs.map((r, i) => (i === 40 ? { ...r, steer: r.steer + 20 } : r)) };
    const r = rejouerRuban(circuit, faux);
    expect(r.empreinte).not.toBe(run.empreinte);
  });

  it("le circuit d'essai mesuré affiche des vitesses minimales cohérentes (entiers, du plus petit au plus grand ordre)", () => {
    const m = circuitEssaiMesure();
    const l = repereNomme(m.ruban, "looping");
    const w = repereNomme(m.ruban, "mur");
    expect(Number.isInteger(l.vmin) && Number.isInteger(w.vmin)).toBe(true);
    expect(l.vmin).toBeGreaterThan(w.vmin);
  });
});

describe("le ruban : le pilote et le volant", () => {
  it("un pilote qui ne braque pas du tout frotte le parapet (la sortie du looping est décalée) sans jamais passer au travers", () => {
    const rp = repereNomme(ruban, "looping");
    const c = creerCourse(circuit);
    poserSur(c.car, ruban, rp.s - 10, 60);
    const bord = ruban.largeur / 2 - 0.9;
    let auBord = 0;
    for (let i = 0; i < 120 * 8 && c.car.s < rp.fin; i++) {
      pasRuban(c.car, { steer: 0, throttle: 64, brake: 0, respawn: 0 }, ruban, c.params, c.par);
      expect(c.car.decroche).not.toBe(2);
      if (c.car.mode === 0) expect(Math.abs(c.car.w)).toBeLessThanOrEqual(bord + 1e-9);
      if (c.car.mode === 0 && Math.abs(c.car.w) > bord - 1e-6) auBord++;
    }
    expect(auBord).toBeGreaterThan(0);
  });

  it("un pilote qui vise 30 m/s ne finit pas : la plaque ne suffit pas s'il lève avant le looping", () => {
    expect(courseDuPilote(circuit, { cible: 30 }, 40)).toBeNull();
  });

  it("le pilote voit le repère : son volant anticipe la courbure en travers", () => {
    const c = creerCourse(circuit);
    poserSur(c.car, ruban, repereNomme(ruban, "looping").s + 30, 55);
    expect(piloteRuban(c.car, ruban).steer).not.toBe(0);
  });
});

describe("le ruban : un pas du jeu ne change pas", () => {
  it("pasCourse sans commande ne fait rien de fou : la voiture à l'arrêt reste posée", () => {
    const c = creerCourse(circuit);
    for (let i = 0; i < 240; i++) pasCourse(c, { steer: 0, throttle: 0, brake: 0, respawn: 0 });
    expect(c.car.mode).toBe(0);
    expect(Math.abs(c.car.v)).toBeLessThan(0.01);
  });
});
