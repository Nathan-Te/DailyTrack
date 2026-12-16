import { describe, expect, it } from "vitest";
import { createAutopilot, createRace, createTutorielTrack, stepRace, TICK_RATE, TUTORIEL_REPERES } from "@cdj/sim";
import { CONSIGNES, LogiqueTutoriel, blocSous, type EtatCourse, type IdConsigne } from "../src/tutoriel/tutorielLogique";

// Lot TCG3 : les consignes du tutoriel apparaissent à leur endroit du circuit et se valident par le geste.
const DT = 1 / TICK_RATE;
const base = (e: Partial<EtatCourse> = {}): EtatCourse => ({ enCourse: true, bloc: 0, points: 0, reprises: 0, chute: false, vitesse: 0, gaz: false, volant: 0, frein: false, turbo: false, fini: false, ...e });

describe("lot TCG3 : la logique des consignes", () => {
  it("le pilote automatique fait chaque geste à son endroit : accélérer, tourner, point de passage, turbo, freiner, puis « revenir » au 3ᵉ point de passage et « finir »", () => {
    const track = createTutorielTrack();
    const race = createRace(track);
    const drive = createAutopilot(track);
    const logique = new LogiqueTutoriel();
    const ordre: { id: IdConsigne; quoi: string; bloc: number }[] = [];
    for (let i = 0; i < 60 * TICK_RATE && race.finishMs < 0; i++) {
      const input = drive(race);
      stepRace(race, input);
      const c = race.car;
      const ev = logique.pas({ enCourse: true, bloc: blocSous(track, c.x, c.z), points: race.splits.length, reprises: race.respawns, chute: race.fallTicks > 0, vitesse: Math.hypot(c.vx, c.vz), gaz: input.throttle > 0, volant: input.steer, frein: input.brake > 0, turbo: c.boost > 0 || c.turbo > 0, fini: race.finishMs >= 0 }, DT);
      const bloc = blocSous(track, c.x, c.z);
      if (ev.montree) ordre.push({ id: ev.montree, quoi: "montree", bloc });
      if (ev.faite) ordre.push({ id: ev.faite, quoi: "faite", bloc });
      if (ev.passee) ordre.push({ id: ev.passee, quoi: "passee", bloc });
    }
    expect(race.finishMs).toBeGreaterThan(0);
    const faites = ordre.filter((o) => o.quoi === "faite").map((o) => o.id);
    expect(faites).toEqual(["accelerer", "tourner", "pointDePassage", "turbo", "freiner", "finir"]);
    // « revenir » s'est montré au 3ᵉ point de passage ; le pilote ne revient pas en arrière : elle est encore là à l'arrivée (passée).
    expect(ordre.find((o) => o.id === "revenir" && o.quoi === "montree")!.bloc).toBeGreaterThanOrEqual(TUTORIEL_REPERES.pc3);
    expect(logique.statuts.revenir).toBe("passee");
    // Chaque consigne s'est montrée avant son endroit (le virage, la plaque, l'épingle).
    const montree = (id: IdConsigne) => ordre.find((o) => o.id === id && o.quoi === "montree")!.bloc;
    expect(montree("tourner")).toBeLessThanOrEqual(TUTORIEL_REPERES.virage);
    expect(montree("turbo")).toBeLessThanOrEqual(TUTORIEL_REPERES.plaque);
    expect(montree("freiner")).toBeLessThanOrEqual(TUTORIEL_REPERES.epingle);
  });

  it("une consigne à la fois ; un effleurement ne valide pas « maintiens pour accélérer »", () => {
    const l = new LogiqueTutoriel();
    expect(l.pas(base(), 0.1).montree).toBe("accelerer");
    expect(l.pas(base({ gaz: true }), 0.1).faite).toBeUndefined();
    expect(l.pas(base({ gaz: false }), 0.1).faite).toBeUndefined(); // relâché : on recommence à compter
    for (let i = 0; i < 3; i++) l.pas(base({ gaz: true }), 0.1);
    expect(l.pas(base({ gaz: true }), 0.1).faite).toBe("accelerer");
    expect(CONSIGNES.filter((c) => l.statuts[c] === "montree")).toEqual([]);
  });

  it("une consigne dont l'endroit est passé sans geste est passée (le turbo manqué)", () => {
    const l = new LogiqueTutoriel();
    l.statuts.accelerer = "faite";
    l.statuts.tourner = "faite";
    l.statuts.pointDePassage = "faite";
    expect(l.pas(base({ bloc: TUTORIEL_REPERES.plaque - 1, points: 1, vitesse: 30 }), 1).montree).toBe("turbo");
    expect(l.pas(base({ bloc: TUTORIEL_REPERES.plaque + 2, points: 1, vitesse: 30 }), 0.1).passee).toBe("turbo");
  });

  it("« revenir au dernier point de passage » apparaît après une chute (la voiture revenue) et se valide quand le joueur demande le retour", () => {
    const l = new LogiqueTutoriel();
    l.statuts.accelerer = "faite";
    l.statuts.tourner = "faite";
    l.pas(base({ bloc: 8, points: 1, vitesse: 20 }), 1);
    l.statuts.pointDePassage = "faite";
    l.courante = null;
    expect(l.pas(base({ bloc: -1, points: 1, chute: true, vitesse: 20 }), 1).montree).toBeUndefined(); // en tombant : rien
    const apres = l.pas(base({ bloc: 7, points: 1, reprises: 1, vitesse: 10 }), 1); // la reprise de la chute : la consigne vient, sans être validée
    expect(apres.montree).toBe("revenir");
    expect(l.pas(base({ bloc: 7, points: 1, reprises: 1, vitesse: 10 }), 0.1).faite).toBeUndefined();
    expect(l.pas(base({ bloc: 7, points: 1, reprises: 2, vitesse: 10 }), 0.1).faite).toBe("revenir");
  });

  it("coincée à l'arrêt, la voiture reçoit « revenir » ; l'arrivée termine le tutoriel", () => {
    const l = new LogiqueTutoriel();
    l.statuts.accelerer = "faite";
    for (let i = 0; i < 4; i++) l.pas(base({ bloc: 9, points: 1, vitesse: 0 }), 1);
    expect(l.courante).toBe("revenir");
    expect(l.pas(base({ bloc: 30, points: 3, fini: true }), 0.1).faite).toBe("finir");
    expect(l.statuts.revenir).toBe("passee");
  });
});
