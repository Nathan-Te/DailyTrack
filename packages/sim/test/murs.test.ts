import { describe, expect, it } from "vitest";
import {
  DEFAULT_CAR_PARAMS,
  DT,
  FIGURES_MURS,
  MURS_ID,
  NO_INPUT,
  SIM_VERSION,
  buildFigure,
  createMursTrack,
  createRace,
  decodeReplay,
  encodeReplay,
  parseTrack,
  replayRace,
  runPilot,
  stepRace,
  type CarInput,
} from "../src/index";
import { installerMurs, rubansDuCircuit } from "../src/murs";
import { PARAMS_MUR, creerVoiture, pasRuban, poserSur, volantRuban } from "../src/ruban";

// Lot TM4 — les murs : la notation, le passage de la route au ruban et retour, la vitesse qu'il faut, le pilote, la rediffusion. Règle : `docs/regles/web/murs-lot-tm4.md`.
installerMurs();

const droite = "S/n@start S S S WL WL WL S S S@finish";
const AXE = { ...NO_INPUT, throttle: 1000 } as CarInput;

describe("notation des murs", () => {
  it("lit un mur droit : une section de trois cellules, la route couchée à gauche", () => {
    const t = parseTrack("m", droite);
    expect(t.murs).toHaveLength(1);
    const m = t.murs![0]!;
    expect([m.de, m.a, m.l, m.virage]).toEqual([4, 6, 96, 0]);
    expect(m.roulis).toBeCloseTo(-Math.PI / 2, 9);
    expect(t.blocks[4]!.mur).toMatchObject({ cote: 1, premier: true, dernier: false });
    expect(t.blocks[6]!.mur).toMatchObject({ dernier: true });
  });

  it("lit un virage relevé en mur : une section à lui seul, le mur côté extérieur", () => {
    const g = parseTrack("g", "S/n@start S S L2/w S S S@finish").murs![0]!;
    const d = parseTrack("d", "S/n@start S S R2/w S S S@finish").murs![0]!;
    expect(g.virage).toBeCloseTo(Math.PI / 2, 9);
    expect(g.roulis).toBeCloseTo(Math.PI / 2, 9);
    expect(d.virage).toBeCloseTo(-Math.PI / 2, 9);
    expect(d.roulis).toBeCloseTo(-Math.PI / 2, 9);
    expect(g.rayon).toBe(48);
  });

  it("abaisse le vide : la route couchée descend d'une demi-largeur sous l'axe", () => {
    const sans = parseTrack("s", "S/n@start S S S S S S S S S@finish");
    const avec = parseTrack("m", droite);
    expect(avec.voidY).toBeLessThan(sans.voidY);
    expect(avec.voidY).toBeLessThanOrEqual(-avec.murs![0]!.largeur / 2);
  });

  it.each([
    ["deux cellules seulement", "S/n@start S S WL WL S S S@finish"],
    ["au début du circuit", "WL/n@start WL WL S S S S@finish"],
    ["un virage serré", "S/n@start S S L/w S S S@finish"],
    ["un point de contrôle sur le mur", "S/n@start S S WL WL@cp WL S S S@finish"],
    ["collé à un saut", "S/n@start S K GD WL WL WL S S S@finish"],
    ["avec un revêtement", "S/n@start S S WL/t WL WL S S S@finish"],
  ])("refuse un mur %s", (_nom, texte) => {
    expect(() => parseTrack("x", texte)).toThrow();
  });

  it("n'ajoute rien à un circuit sans mur : ni section, ni moteur dans sa course", () => {
    const t = parseTrack("s", "S/n@start S S S@finish");
    expect(t.murs).toBeUndefined();
    expect(createRace(t).murs).toBeNull();
  });
});

describe("le roulage sur le ruban", () => {
  /** Une course à vitesse d'entrée donnée, sans gaz, le pilote du ruban au volant sur le mur ; renvoie si elle finit sans reprise. */
  function traverse(texte: string, v0: number, gaz: number) {
    const race = createRace(parseTrack("m", texte));
    race.car.vz = v0;
    let entree = 0;
    let dessus = false;
    for (let i = 0; i < 4000 && race.finishMs < 0 && race.respawns === 0; i++) {
      const m = race.murs!;
      const steer = m.section >= 0 && m.car.mode === 0 ? Math.round(volantRuban(m.car, m.rubans[m.section]!) * 1000) : 0;
      stepRace(race, { ...NO_INPUT, throttle: gaz, steer } as CarInput);
      if (m.section >= 0 && !dessus) entree = Math.hypot(race.car.vx, race.car.vz);
      dessus = m.section >= 0;
    }
    return { entree, reprises: race.respawns, passe: race.respawns === 0 && race.murs!.section < 0 && race.car.z > 6 * 32 };
  }

  it("tient le mur à plein gaz, droit ou en virage, sans reprise", () => {
    for (const texte of [droite, "S/n@start S S L2/w S S S@finish", "S/n@start S S R3/w S S S@finish"]) {
      const r = traverse(texte, 0, 1000);
      expect(r.reprises).toBe(0);
    }
  });

  it("les murs ne laissent pas tomber la voiture : un volant tenu vers le haut ou le bas du mur la garde sur le bord (retour de Nathan)", () => {
    // Avant, le bord d'un mur n'avait aucun rebord : un volant tenu un peu trop longtemps vers le haut (ou le bas) du mur faisait passer la voiture par-dessus, une reprise. Le bord haut tient toujours ;
    // le bord bas tient la voiture tant qu'elle est collée (au-delà de 21 m/s) ; plus lente, elle glisse vers lui et retombe (test voisin).
    for (const texte of ["S/n@start S S WL WL WL S S S S S@finish", "S/n@start S S WR WR WR S S S S S@finish"]) {
      for (const v0 of [26, 34, 44]) {
        for (const steer of [-400, 400, -1000, 1000]) {
          const race = createRace(parseTrack("m", texte));
          race.car.vz = v0;
          const m = race.murs!;
          let surLeMur = 0;
          for (let n = 0; n < 2500 && race.finishMs < 0 && race.respawns === 0; n++) {
            if (m.section >= 0) surLeMur++;
            stepRace(race, { ...NO_INPUT, throttle: 1000, steer: surLeMur === 0 ? 0 : steer } as CarInput);
          }
          expect(race.respawns, `${texte.slice(15, 33)} ${v0} m/s volant ${steer}`).toBe(0);
        }
      }
    }
  });

  it("tient le mur dès environ 22 m/s (vitesse tenue au pied) ; en dessous, glisse jusqu'au parapet du bas, qui la retient", () => {
    const texte = "S/n@start S WL WL WL S S S S S S S@finish";
    // Mesuré (lot TM4) : la vitesse tenue au pied, le mur tient dès 21 m/s ; à 20 m/s et en dessous la voiture glisse vers le bas du mur. Lot TCG11 : elle ne passe plus par le bord (aucune reprise).
    const tenue = (v0: number) => {
      const race = createRace(parseTrack("m", texte));
      race.car.vz = v0;
      let ecart = 0;
      for (let i = 0; i < 8000 && race.finishMs < 0 && race.respawns === 0; i++) {
        const m = race.murs!;
        const sur = m.section >= 0 && m.car.mode === 0;
        const steer = sur ? Math.round(volantRuban(m.car, m.rubans[m.section]!) * 1000) : 0;
        stepRace(race, { ...NO_INPUT, throttle: Math.hypot(race.car.vx, race.car.vz) < v0 ? 1000 : 0, steer } as CarInput);
        if (sur) {
          ecart = Math.max(ecart, Math.abs(m.car.w));
          expect(Math.abs(m.car.w), `${v0} m/s`).toBeLessThanOrEqual(m.rubans[0]!.largeur / 2 - 0.9 + 1e-9);
        }
      }
      return { race, bord: ecart > race.murs!.rubans[0]!.largeur / 2 - 2 };
    };
    for (const v0 of [8, 16, 19, 22, 26, 32]) {
      const r = tenue(v0);
      expect(r.race.respawns, `${v0} m/s`).toBe(0);
      expect(r.race.finishMs, `${v0} m/s`).toBeGreaterThan(0);
      expect(r.bord, `${v0} m/s`).toBe(v0 < 20);
    }
  });

  it("roule sur le mur comme sur la route : le même braquage fait tourner la voiture presque pareil (à 15 % près)", () => {
    const pied = (sp: number, v0: number) => ({ ...NO_INPUT, throttle: sp < v0 ? 1000 : 0 });
    for (const v0 of [26, 32, 40]) {
      const plat = createRace(parseTrack("p", "S/n@start S S S S S S S S S@finish"));
      plat.car.vz = v0;
      for (let i = 0; i < 100; i++) stepRace(plat, pied(Math.hypot(plat.car.vx, plat.car.vz), v0) as CarInput);
      const cap0 = plat.car.yaw;
      for (let i = 0; i < 60; i++) stepRace(plat, { ...pied(Math.hypot(plat.car.vx, plat.car.vz), v0), steer: 1000 } as CarInput);
      const route = (plat.car.yaw - cap0) / 0.5;

      const mur = createRace(parseTrack("m", "S/n@start S WL WL WL WL WL S S S S@finish"));
      mur.car.vz = v0;
      const m = mur.murs!;
      for (let n = 0; (m.section < 0 || n < 400) && n < 3000; n++) {
        const st = m.section >= 0 ? Math.round(volantRuban(m.car, m.rubans[m.section]!) * 1000) : 0;
        stepRace(mur, { ...pied(Math.hypot(mur.car.vx, mur.car.vz), v0), steer: st } as CarInput);
      }
      const cap1 = m.car.psi;
      const yaw1 = mur.car.yaw;
      for (let i = 0; i < 60; i++) stepRace(mur, { ...pied(m.car.v, v0), steer: 1000 } as CarInput);
      const sur = (m.car.psi - cap1) / 0.5;
      expect(m.section).toBe(0);
      // Le cap que voit le rendu (`car.yaw`, avant l'inclinaison de la route) tourne avec le volant : sans cela le nez de la voiture ne tournerait pas sur le mur (retour de Nathan : « je ne fais que décaler la voiture »).
      expect(Math.abs((mur.car.yaw - yaw1) / 0.5 / route - 1), `cap affiché à ${v0} m/s`).toBeLessThan(0.15);
      expect(Math.abs(sur / route - 1), `${v0} m/s`).toBeLessThan(0.15);
    }
  });

  it("le mur a du poids : au-delà de 3 m/s de vitesse verticale la pesanteur revient (en route droite le long du mur, elle est effacée par la vitesse)", () => {
    const ruban = rubansDuCircuit(parseTrack("m", "S/n@start S WL WL WL WL WL WL S S S S@finish"))[0]!;
    const accelerationLaterale = (psi: number): { vy: number; ay: number } => {
      const v = creerVoiture();
      v.dyn = true;
      poserSur(v, ruban, ruban.longueur / 2, 30, 0, psi, 0, 0, 0);
      const vy = v.vy;
      pasRuban(v, NO_INPUT as CarInput, ruban, DEFAULT_CAR_PARAMS, PARAMS_MUR);
      return { vy, ay: v.vl / DT };
    };
    const droit = accelerationLaterale(0);
    expect(Math.abs(droit.vy)).toBeLessThan(0.5);
    expect(Math.abs(droit.ay), "le long du mur, sans poids").toBeLessThan(2);
    for (const psi of [0.3, -0.3]) {
      const penche = accelerationLaterale(psi);
      expect(Math.abs(penche.vy), `psi ${psi}`).toBeGreaterThan(6);
      expect(Math.abs(penche.ay), `la pesanteur est revenue à psi ${psi}`).toBeGreaterThan(15);
    }
  });

  it("la caisse se penche vers l'extérieur du virage sur le mur comme sur la route (le poids se voit), et le roulis passe à la sortie sans saut", () => {
    const race = createRace(parseTrack("m", "S/n@start S WL WL WL WL WL WL S S S S@finish"));
    race.car.vz = 32;
    const m = race.murs!;
    const pied = (): CarInput => ({ ...NO_INPUT, throttle: Math.hypot(race.car.vx, race.car.vz) < 32 ? 1000 : 0 }) as CarInput;
    for (let n = 0; (m.section < 0 || n < 400) && n < 3000; n++) {
      const st = m.section >= 0 ? Math.round(volantRuban(m.car, m.rubans[m.section]!) * 1000) : 0;
      stepRace(race, { ...pied(), steer: st } as CarInput);
    }
    for (let i = 0; i < 50; i++) stepRace(race, { ...pied(), steer: 1000 } as CarInput);
    // à plat, le même volant donne −0,07 de pente à 32 m/s (mesuré) : de ce côté-ci, de ce signe, de cet ordre de grandeur
    expect(race.car.roll).toBeLessThan(-0.03);
    expect(race.car.roll).toBeGreaterThan(-0.12);
  });

  it("le nez se lève au gaz et plonge au freinage sur le mur comme sur la route", () => {
    const sur = (input: Partial<CarInput>): number => {
      const race = createRace(parseTrack("m", "S/n@start S WL WL WL WL WL WL S S S S@finish"));
      race.car.vz = 24;
      const m = race.murs!;
      for (let n = 0; m.section < 0 && n < 3000; n++) stepRace(race, { ...NO_INPUT, throttle: 1000 } as CarInput);
      for (let i = 0; i < 40; i++) {
        const st = m.section >= 0 ? Math.round(volantRuban(m.car, m.rubans[m.section]!) * 1000) : 0;
        stepRace(race, { ...NO_INPUT, steer: st, ...input } as CarInput);
      }
      return race.car.pitch;
    };
    expect(sur({ throttle: 1000 })).toBeGreaterThan(0.002);
    expect(sur({ brake: 1000 })).toBeLessThan(-0.01);
  });

  it("passe de la route au mur et en revient sans à-coup : jamais plus d'un pas de vitesse d'écart", () => {
    const t = parseTrack("m", droite);
    const race = createRace(t);
    let px = race.car.x;
    let py = race.car.y;
    let pz = race.car.z;
    let pv = 0;
    let pire = 0;
    let pireV = 0;
    let passages = 0;
    let avant = false;
    for (let i = 0; i < 3000 && race.finishMs < 0; i++) {
      stepRace(race, AXE);
      const v = Math.hypot(race.car.vx, race.car.vy, race.car.vz);
      const d = Math.hypot(race.car.x - px, race.car.y - py, race.car.z - pz);
      if (i > 5) {
        pire = Math.max(pire, Math.abs(d - v * DT));
        pireV = Math.max(pireV, Math.abs(v - pv));
      }
      const dessus = race.murs!.section >= 0;
      if (dessus !== avant) passages++;
      avant = dessus;
      px = race.car.x;
      py = race.car.y;
      pz = race.car.z;
      pv = v;
    }
    expect(passages).toBe(2); // l'entrée, la sortie
    expect(pire).toBeLessThan(0.12); // moins de 12 cm d'écart entre le trajet et la vitesse, à chaque pas (entrée et sortie comprises)
    expect(pireV).toBeLessThan(0.6); // et moins de 0,6 m/s d'écart de vitesse d'un pas à l'autre
  });
});

describe("le pilote et la rediffusion", () => {
  const circuits: [string, ReturnType<typeof parseTrack>][] = [[MURS_ID, createMursTrack()]];
  for (const f of FIGURES_MURS)
    for (const gauche of [true, false])
      for (let v = 0; v < f.variants; v++) {
        const corps = buildFigure(f, gauche, "n", v)!;
        circuits.push([`${f.name} ${gauche ? "gauche" : "droite"} v${v}`, parseTrack(f.name, ["S/n@start", "S", "S", "S", "S", "S@cp", ...corps.slice(1), "S", "S@finish"].join(" "))]);
      }

  it.each(circuits)("le pilote finit %s sans reprise", (_nom, t) => {
    const p = runPilot(t, {});
    expect(p.valid).toBe(true);
    expect(p.respawns).toBe(0);
  });

  it("le serveur rejoue la rediffusion du pilote : même temps, même arrivée, même état final", () => {
    const t = createMursTrack();
    const p = runPilot(t, {});
    expect(p.valid).toBe(true);
    // la rediffusion passe par son codage binaire comme à l'envoi
    const replay = decodeReplay(encodeReplay(p.replay));
    expect(replay.simVersion).toBe(SIM_VERSION);
    expect(replay.trackId).toBe(MURS_ID);
    const r = replayRace(t, replay);
    expect(r.finished).toBe(true);
    expect(r.finishMs).toBe(p.finishMs);
    expect(r.respawns).toBe(0);
    // la même rediffusion, rejouée deux fois, finit au même point (déterminisme)
    const r2 = replayRace(createMursTrack(), replay);
    expect(r2.finalCar).toEqual(r.finalCar);
  });

  it("une rediffusion qui coupe par le mur trop lentement n'est pas un temps : la voiture est reprise", () => {
    const t = createMursTrack();
    const p = runPilot(t, {});
    const replay = decodeReplay(encodeReplay(p.replay));
    // le même parcours sans accélérateur dès le deuxième mur : la voiture arrive trop lentement
    const faux = { ...replay, runs: replay.runs.map((run, i) => (i >= 1 ? { ...run, throttle: 0 } : run)) };
    const r = replayRace(t, faux);
    expect(r.finished && r.respawns === 0).toBe(false);
  });
});
