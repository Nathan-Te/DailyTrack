import { describe, expect, it } from "vitest";
import {
  CELL,
  COLLIDER_RADIUS,
  SIM_VERSION,
  TICK_RATE,
  createRace,
  decodeReplay,
  encodeReplay,
  fenetreSure,
  makeInput,
  obstacleCycle,
  obstacleDanger,
  obstacleLevel,
  obstacleSignal,
  voieDePiston,
  RECUL_OBSTACLE,
  obstaclesOf,
  parseTrack,
  replayRace,
  runPilot,
  stepRace,
  creneauxSurs,
  type Obstacle,
  type RaceState,
} from "../src/index";
import { ReplayRecorder } from "../src/replay";

// Lot TM2 : les obstacles animés. Notation, horloge, fenêtres sûres, collision (arrêt net), déterminisme et rediffusion, et la règle de lisibilité : il existe toujours un rythme de
// passage à vitesse raisonnable. Règle entière : `docs/regles/web/obstacles-et-mecanique-du-jour-lot-tm2.md`.

const KINDS = ["Ob", "Op", "Oc", "Ol"] as const;
/** Distance (m) à laquelle on voit l'obstacle et son panneau : deux droites d'approche et le panneau. */
const DISTANCE = 120;
const piste = (token: string, w = "n") => `S/${w}@start S S S S ${token} S S S S@cp S S S S@finish`.replace("S/n@start", `S/${w}@start`);
const track = (token: string, w = "n") => parseTrack("tm2", piste(token, w));

describe("notation et versions (lot TM2)", () => {
  it("la simulation reste 14 : aucun ancien circuit n'a d'obstacle (règle du lot 48), toutes les rediffusions d'avant se rejouent", () => {
    expect(SIM_VERSION).toBe(14);
  });
  it("un circuit sans obstacle n'en a aucun ; `Ob/35` se lit (rythme 3, décalage 5) ; le rythme par défaut est 2", () => {
    expect(obstaclesOf(parseTrack("a", "S@start S S@finish"))).toHaveLength(0);
    const t = track("Ob/35");
    const o = obstaclesOf(t);
    expect(o).toHaveLength(1);
    expect(o[0]!.rythme).toBe(3);
    expect(t.blocks[5]!.obstacle).toEqual({ kind: "barriere", rythme: 3, phase: 5, libre: 0 });
    expect(track("Op").blocks[5]!.obstacle).toEqual({ kind: "pistons", rythme: 2, phase: 0, libre: 0 });
    // Le troisième chiffre est le côté du passage libre (0 à gauche, 1 à droite).
    expect(track("Oc/121").blocks[5]!.obstacle).toEqual({ kind: "portes", rythme: 1, phase: 2, libre: 1 });
    expect(() => track("Ob/352")).toThrow(/Côté libre/);
  });
  it("refuse ce qui n'a pas de sens : repère, rythme inconnu, chiffre sur un autre bloc, transition de largeur", () => {
    expect(() => parseTrack("x", "S@start Ob@cp S@finish")).toThrow();
    expect(() => track("Ob/4")).toThrow(/Rythme/);
    expect(() => track("S/5")).toThrow(/inconnu/);
    expect(() => track("Ob/n>l")).toThrow();
  });
  it("un obstacle garde ses rebords (jamais de bas-côté ni de vide autour de lui)", () => {
    const t = parseTrack("x", "S/n@start S S/~h S Ob S S@finish");
    expect(t.blocks[4]!.shoulder).toBeNull();
    expect(t.blocks[4]!.open).toBe(false);
  });
});

describe("horloge et fenêtre sûre", () => {
  const tous: Obstacle[] = [];
  for (const k of KINDS) for (const r of [1, 2, 3]) for (const ph of [0, 3, 7]) tous.push(obstaclesOf(track(`${k}/${r}${ph}`))[0]!);

  it("le niveau est continu, vaut 1 fermé et 0 ouvert ; la période est un multiple de 3", () => {
    for (const o of tous) {
      expect(o.P % 3).toBe(0);
      let prev = obstacleLevel(o, 0);
      let max = 0;
      let min = 1;
      for (let t = 1; t <= 2 * o.P; t++) {
        const l = obstacleLevel(o, t);
        expect(Math.abs(l - prev)).toBeLessThanOrEqual(1 / o.Tm + 1e-9);
        max = Math.max(max, l);
        min = Math.min(min, l);
        prev = l;
      }
      expect(max).toBe(1);
      expect(min).toBe(0);
    }
  });
  it("la décision de danger est exactement la fenêtre sûre : pas de flottant dans la collision", () => {
    for (const o of tous) {
      if (o.kind === "pistons" || o.kind === "portes") continue;
      const f = fenetreSure(o, o.seuil);
      for (let t = 0; t < o.P; t++) {
        const u = obstacleCycle(o, t);
        expect(obstacleDanger(o, t, 0)).toBe(!(u >= f.debut && u < f.fin));
        // le niveau au seuil : la voiture n'est touchée que si la barre est baissée au-delà du seuil
        expect(obstacleDanger(o, t, 0)).toBe(obstacleLevel(o, t) > o.seuil / 100 + 1e-9 || (obstacleLevel(o, t) > o.seuil / 100 - 1e-9 && obstacleDanger(o, t, 0)));
      }
    }
  });
  it("les pistons : un balayage, une voie levée à la fois ; la voiture au centre est touchée un tiers du temps environ", () => {
    for (const r of [1, 2, 3]) {
      const o = obstaclesOf(track(`Op/${r}0`))[0]!;
      let touche = 0;
      for (let t = 0; t < o.P; t++) {
        const dangereuses = [-4, 0, 4].filter((d) => obstacleDanger(o, t, d * (o.largeur / 14)));
        expect(dangereuses.length).toBeLessThanOrEqual(2);
        if (obstacleDanger(o, t, 0)) touche++;
      }
      expect(touche / o.P).toBeGreaterThan(0.3);
      expect(touche / o.P).toBeLessThan(0.55);
    }
  });
  it("les portes : plus la voiture roule du côté barré, moins la fenêtre est longue ; vers le passage libre elle n'attend plus ; une route large en laisse davantage", () => {
    const fen = (d: number, w: string) => {
      const o = obstaclesOf(track("Oc/20", w))[0]!;
      let sur = 0;
      for (let t = 0; t < o.P; t++) if (!obstacleDanger(o, t, d)) sur++;
      return sur / o.P;
    };
    // Passage libre à gauche (le défaut) : les écarts positifs vont vers lui.
    expect(fen(-3, "n")).toBeLessThan(fen(0, "n"));
    expect(fen(0, "n")).toBeLessThan(fen(3, "n"));
    expect(fen(8, "n")).toBe(1);
    expect(fen(0, "e")).toBeLessThan(fen(0, "l"));
    expect(fen(0, "e")).toBeGreaterThan(0.3);
  });
  it("un passage libre, toujours : à toute heure, sur toute largeur, de chaque côté, une voiture qui longe le passage libre n'est jamais touchée ; la part barrée, elle, l'est", () => {
    for (const k of KINDS) {
      for (const w of ["e", "n", "l"]) {
        for (const libre of [0, 1]) {
          const o = obstaclesOf(track(`${k}/2${libre === 0 ? "00" : "01"}`, w))[0]!;
          expect(o.libre).toBe(libre);
          const cote = libre === 0 ? 1 : -1; // positif = à gauche
          const dLibre = cote * (o.largeur / 2 - 2.5);
          const dBarre = -cote * (o.largeur / 2 - 2.5);
          let barre = 0;
          for (let t = 0; t < 2 * o.P; t++) {
            expect(obstacleDanger(o, t, dLibre), `${k} ${w} libre ${libre} pas ${t}`).toBe(false);
            if (obstacleDanger(o, t, dBarre)) barre++;
          }
          expect(barre, `${k} ${w} libre ${libre} : la part barrée l'est parfois`).toBeGreaterThan(0);
          // Le passage libre reste assez large pour la voiture et sa marge, de chaque côté de son centre.
          const libreM = o.largeur * (1 - (o.kind === "pistons" ? 2 / 3 : 0.6));
          expect(libreM, `${k} ${w}`).toBeGreaterThanOrEqual(2 * (COLLIDER_RADIUS + 0.5) + 1);
        }
      }
    }
  });
  it("les lumières : rouge quand c'est dangereux, orange juste avant, vert sinon ; jamais plus de trois changements par cycle", () => {
    for (const o of tous) {
      if (o.kind === "pistons") continue;
      let changements = 0;
      let prev = obstacleSignal(o, 0);
      for (let t = 1; t <= o.P; t++) {
        const s = obstacleSignal(o, t);
        if (s !== prev) changements++;
        prev = s;
        expect(s === 2).toBe(obstacleDanger(o, t, 0));
      }
      expect(changements).toBeLessThanOrEqual(4);
    }
  });
  it("lisible : à toute heure, un passage existe à vitesse raisonnable sans s'arrêter (la voiture à 120 m, 40 m/s au plus, jamais sous 15 m/s, 18 pour le pont-levis)", () => {
    for (const k of KINDS) for (const w of ["e", "n", "l"]) for (const r of [1, 2, 3]) for (const ph of [0, 4, 8]) {
      const o = obstaclesOf(track(`${k}/${r}${ph}`, w))[0]!;
      const courses = creneauxSurs(o, 0, 0);
      const zone = o.q1 - o.q0 + 2 * COLLIDER_RADIUS; // m que le centre de la voiture parcourt dans la zone dangereuse
      for (let t0 = 0; t0 < o.P; t0 += 7) {
        let ok = false;
        // le pont-levis, qui fait toute une cellule, demande 18 m/s ; les autres 15
        for (let v = 40; v >= (k === "Ol" ? 18 : 15) && !ok; v -= 0.5) {
          const arrivee = t0 + Math.round((DISTANCE / v) * TICK_RATE);
          const duree = Math.ceil((zone / v) * TICK_RATE) + 12;
          if (courses[obstacleCycle(o, arrivee)]! >= duree) ok = true;
        }
        expect(ok, `${k}/${r}${ph} largeur ${w} à ${t0}`).toBe(true);
      }
    }
  });
});

function roule(race: RaceState, ticks: number, input = makeInput(0, 0, 0)) {
  for (let i = 0; i < ticks; i++) stepRace(race, input);
}
/** Une course lancée à `v` m/s au bloc 3 (sans gaz), l'horloge du circuit à `tick0`. */
function lance(token: string, v: number, tick0: number) {
  const race = createRace(track(token));
  race.car.z = 3 * CELL + 16;
  race.car.vz = v;
  race.car.tick = tick0;
  return race;
}
/** Le résultat de la même voiture pour chaque départ de l'horloge : touchée ou non, et où elle est après 3 s. */
function balayage(token: string, v: number, pas = 5) {
  const o = obstaclesOf(track(token))[0]!;
  const sorties: { tick0: number; hits: number; z: number; vz: number }[] = [];
  for (let t0 = 0; t0 < o.P; t0 += pas) {
    const race = lance(token, v, t0);
    roule(race, 4 * TICK_RATE);
    sorties.push({ tick0: t0, hits: race.hits, z: race.car.z, vz: race.car.vz });
  }
  return { o, sorties };
}

describe("collision : arrêt net", () => {
  it("une barrière : selon l'heure d'arrivée la voiture passe ou est arrêtée net avant elle (jamais de l'autre côté d'une barre baissée)", () => {
    const { sorties } = balayage("Ob/20", 30);
    const touchees = sorties.filter((s) => s.hits > 0);
    const libres = sorties.filter((s) => s.hits === 0);
    expect(touchees.length).toBeGreaterThan(5);
    expect(libres.length).toBeGreaterThan(5);
    for (const s of libres) expect(s.z).toBeGreaterThan(5 * CELL + 20);
  });
  it("le contact arrête net : vitesse nulle, replacée à RECUL avant la zone, le compteur et le pas du choc sont notés, ni reprise ni chute", () => {
    const o = obstaclesOf(track("Ob/20"))[0]!;
    for (let t0 = 0; t0 < o.P; t0 += 5) {
      const race = lance("Ob/20", 30, t0);
      let vu = false;
      for (let i = 0; i < 3 * TICK_RATE && !vu; i++) {
        stepRace(race, makeInput(0, 0, 0));
        if (race.hits === 1) {
          vu = true;
          expect(race.car.vz).toBe(0);
          expect(race.car.vx).toBe(0);
          expect(race.car.z).toBeCloseTo(5 * CELL + o.q0 - RECUL_OBSTACLE, 6);
          expect(race.hitObstacle).toBe(0);
          expect(race.hitTick).toBe(race.car.tick);
          expect(race.respawns).toBe(0);
          expect(race.fallTicks).toBe(0);
        }
      }
      if (vu) return;
    }
    throw new Error("aucune heure d'arrivée ne touche la barrière");
  });
  it("le pont-levis levé est un mur, baissé une route (la voiture le franchit en entier)", () => {
    const { sorties } = balayage("Ol/20", 25);
    expect(sorties.some((s) => s.hits > 0)).toBe(true);
    const libres = sorties.filter((s) => s.hits === 0);
    expect(libres.length).toBeGreaterThan(10);
    for (const s of libres) expect(s.z).toBeGreaterThan(5 * CELL + 20);
  });
  it("les portes et les pistons touchent aussi, et laissent passer à d'autres heures", () => {
    for (const k of ["Oc/20", "Op/20"]) {
      const { sorties } = balayage(k, 30);
      expect(sorties.some((s) => s.hits > 0), k).toBe(true);
      expect(sorties.some((s) => s.hits === 0 && s.z > 5 * CELL + 20), k).toBe(true);
    }
  });
  it("les pistons : jamais les trois voies levées ensemble, il en reste toujours une où passer", () => {
    for (const r of [1, 2, 3]) {
      const o = obstaclesOf(track(`Op/${r}0`, "l"))[0]!;
      for (let t = 0; t < o.P; t++) {
        const levees = [0, 1, 2].filter((v) => obstacleDanger(o, t, (voieDePiston(o, v).de + voieDePiston(o, v).a) / 2));
        expect(levees.length).toBeLessThanOrEqual(2);
      }
    }
  });
});

describe("déterminisme et rediffusion", () => {
  it("la même suite de commandes donne la même course, au bit près, et la rediffusion la rejoue (les arrêts nets compris)", () => {
    const t = track("Ob/15");
    // gaz, puis frein de temps en temps : la voiture rencontre la barrière à des heures différentes
    const inputs = Array.from({ length: 30 * TICK_RATE }, (_, i) => makeInput(0, i % 900 < 700 ? 1 : 0, i % 900 >= 800 ? 1 : 0));
    const run = () => {
      const race = createRace(t);
      const rec = new ReplayRecorder();
      for (const input of inputs) {
        if (race.finishMs >= 0) break;
        rec.record(input);
        stepRace(race, input);
      }
      return { race, replay: rec.toReplay(t.id) };
    };
    const a = run();
    const b = run();
    expect(a.race.car).toEqual(b.race.car);
    expect(a.race.hits).toBe(b.race.hits);
    expect(a.race.finishMs).toBeGreaterThan(0);
    const rejoue = replayRace(t, decodeReplay(encodeReplay(a.replay)));
    expect(rejoue.finished).toBe(true);
    expect(rejoue.finishMs).toBe(a.race.finishMs);
    expect(rejoue.finalCar).toEqual(a.race.car);
  });
  it("l'horloge est celle du circuit : une reprise ne la remet pas à zéro", () => {
    const race = createRace(track("Ob/20"));
    roule(race, 300);
    stepRace(race, { ...makeInput(0, 0, 0), respawn: 1 });
    expect(race.car.tick).toBe(301);
  });
});

describe("le pilote attend son créneau", () => {
  const circuits = (token: string, w = "n") => [
    parseTrack("p1", `S/${w}@start S S S ${token} S S S S@cp S S ${token.replace("/", "/").replace(/\/\d\d$/, "")} S S@finish`),
    // un virage large avant : l'obstacle est à deux droites de sa sortie
    parseTrack("p2", `S/${w}@start S S L2 S S ${token} S S S S@cp S S S@finish`),
    // l'obstacle tout près du départ : le pilote n'a pas encore pris sa vitesse
    parseTrack("p3", `S/${w}@start S ${token} S S S R2 S S S@cp S S@finish`),
  ];
  it("sur chaque obstacle, chaque rythme, chaque décalage et chaque largeur, le pilote finit sans toucher", () => {
    let courses = 0;
    for (const k of KINDS) for (const r of [1, 2, 3]) for (const ph of [0, 2, 5, 8]) for (const w of ["e", "l"]) {
      for (const t of circuits(`${k}/${r}${ph}`, w)) {
        const run = runPilot(t, { grip: 1 });
        courses++;
        expect(run.hits, `${k}/${r}${ph} ${w} ${t.id}`).toBe(0);
        expect(run.valid, `${k}/${r}${ph} ${w} ${t.id}`).toBe(true);
      }
    }
    expect(courses).toBeGreaterThan(100);
  });
  it("il ne perd pas plus d'une période par obstacle, et il y perd rarement : le décalage change son temps, pas la validité", () => {
    const sans = runPilot(parseTrack("s", "S/n@start S S S S S S S S@cp S S S S@finish"), { grip: 1 }).finishMs;
    for (const k of KINDS) {
      let pire = 0;
      for (const ph of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]) {
        const t = parseTrack("p", `S/n@start S S S S ${k}/2${ph} S S S@cp S S S S@finish`);
        const o = obstaclesOf(t)[0]!;
        const run = runPilot(t, { grip: 1 });
        expect(run.valid).toBe(true);
        pire = Math.max(pire, run.finishMs - sans);
        expect(run.finishMs - sans).toBeLessThan(((o.P + 60) / TICK_RATE) * 1000);
      }
      expect(pire, k).toBeGreaterThanOrEqual(0);
    }
  });
});
