import { beforeAll, describe, expect, it } from "vitest";
import { COMMANDE, dailyTower, empreinteVue, encoderRediffusion, enregistrer, NB_PIECES, Partie, type Rapier, rejouerComplet, scenarioNomme } from "../src";
import { accelerationDe, forceDeRafale, PARAMS_RAFALES, problemeRafales, rafalesDeLaPartie, souffle, ticksDeRafale, ticksDUnSens } from "../src/rafales";
import { chargerRapier } from "../src/rapier";

// Lot T10 — les rafales (simulation 6) : la poussée (entière, dans un sens puis dans l'autre), le calme entre deux rafales, la dernière rafale, et ce que Nathan a demandé : un mât tombe, une tour large tient.
let R: Rapier;
beforeAll(async () => {
  R = await chargerRapier();
});
const P = PARAMS_RAFALES;
const JOUR = 20_800;

describe("la poussée", () => {
  it("la force monte avec la hauteur, sans palier brusque, jusqu'à son plafond ; entière partout", () => {
    expect([0, 20_000, 40_000].map((h) => forceDeRafale(h, P))).toEqual([P.force0, P.force20, P.force40]);
    expect(forceDeRafale(200_000, P)).toBe(P.forceMax);
    let avant = -1;
    for (let h = 0; h <= 100_000; h += 137) {
      const f = forceDeRafale(h, P);
      expect(Number.isInteger(f)).toBe(true);
      expect(f).toBeGreaterThanOrEqual(avant);
      if (avant >= 0) expect(f - avant).toBeLessThanOrEqual(1);
      avant = f;
    }
  });

  it("le souffle : rien pendant l'annonce, une montée et une descente progressives, un sens puis l'autre, rien ensuite ; l'accélération est un entier ÷ 1024", () => {
    const f = 60;
    const s = Array.from({ length: ticksDeRafale(P) + 5 }, (_, t) => souffle(t, f, 1, P));
    expect(s.slice(0, P.attente).every((x) => x === 0)).toBe(true);
    expect(Math.max(...s)).toBe(f);
    expect(Math.min(...s)).toBe(-f);
    const milieu = P.attente + ticksDUnSens(P);
    expect(s.slice(P.attente, milieu).every((x) => x >= 0)).toBe(true);
    expect(s.slice(milieu).every((x) => x <= 0)).toBe(true);
    expect(s.slice(milieu + ticksDUnSens(P)).every((x) => x === 0)).toBe(true);
    for (let t = 1; t < s.length; t++) expect(Math.abs(s[t]! - s[t - 1]!)).toBeLessThanOrEqual(2 * Math.ceil(f / P.montee)); // 2 : le passage d'un sens à l'autre
    expect(s.reduce((a, b) => a + b, 0)).toBe(0); // autant d'un côté que de l'autre
    for (const x of [1, 17, -60, 90]) expect(Number.isInteger(accelerationDe(x) * 1024)).toBe(true);
    expect(accelerationDe(1000)).toBeCloseTo(9.81, 2);
  });

  it("les suites mal formées sont refusées ; le rythme forcé (réglage d'essai) finit toujours par une rafale après la dernière pièce", () => {
    expect(problemeRafales([{ apres: 5, sens: 1 }, { apres: 5, sens: 1 }], 5)).toMatch(/désordre/);
    expect(problemeRafales([{ apres: 5, sens: 1 }], 40)).toMatch(/dernière/);
    const jour = dailyTower(JOUR).rafales!;
    expect(rafalesDeLaPartie(jour, 40, P)).toEqual(jour);
    expect(rafalesDeLaPartie(jour, 40, { ...P, periode: 10 }).map((r) => r.apres)).toEqual([10, 20, 30, 40]);
    expect(rafalesDeLaPartie(undefined, 40, { ...P, periode: 10 })).toEqual([]);
  });
});

/** Joue le jour en posant toutes les pièces là où elles naissent, neuf vies : de quoi voir plusieurs rafales. */
function partieDuJour(): Partie {
  return new Partie(R, dailyTower(JOUR), { ...new Partie(R, dailyTower(JOUR)).reglages, vies: 9 });
}

describe("dans la partie", () => {
  it("la rafale se lève après la pièce dite par le jour, la pièce suivante attend qu'elle soit passée ; le compte à rebours est en pièces", () => {
    const p = partieDuJour();
    const jour = dailyTower(JOUR).rafales!;
    let vues = 0;
    let pendant = false;
    for (let t = 0; t < 6_000 && p.etape === "jeu" && vues < 2; t++) {
      p.avancer(COMMANDE.DESCENDRE);
      const v = p.vue();
      if (v.rafale && !pendant) {
        expect(v.posees + v.tombees).toBeGreaterThanOrEqual(jour[vues]!.apres);
        expect(v.rafale.sens).toBe(jour[vues]!.sens);
        vues++;
      }
      if (v.rafale) expect(v.active).toBe(-1);
      else if (v.active >= 0 && v.prochaineRafale) expect(v.prochaineRafale.dans).toBeGreaterThan(0);
      pendant = v.rafale !== null;
    }
    expect(vues).toBe(2);
    p.dispose();
  });

  it("une dernière rafale souffle après la dernière pièce, avant que la hauteur soit figée, et son temps ne compte pas au départage", () => {
    const p = new Partie(R, scenarioNomme("large")!);
    let derniere = false;
    while (p.etape !== "fini") {
      p.avancer(COMMANDE.DESCENDRE);
      const v = p.vue();
      if (v.rafale?.derniere) {
        derniere = true;
        expect(v.phase).toBe("stabilisation");
      }
    }
    const r = p.resultat()!;
    expect(derniere).toBe(true);
    expect(r.ticksGel - r.ticks).toBeGreaterThanOrEqual(ticksDeRafale(P));
    p.dispose();
  });

  it("la même rafale : le mât de 30 m s'abat, la tour large de même masse n'y perd pas un bloc", () => {
    // Les pièces suivantes tombent toutes au centre (une colonne sur la tour) : la comparaison porte sur la PREMIÈRE rafale, jugée au lever de la deuxième.
    const jouer = (nom: string) => {
      const p = new Partie(R, scenarioNomme(nom)!);
      let rafales = 0;
      let avant = false;
      let perdues = -1;
      while (p.etape !== "fini") {
        p.avancer(COMMANDE.DESCENDRE);
        if (p.rafaleEnCours && !avant && ++rafales === 2) perdues = p.nbTombees;
        avant = p.rafaleEnCours;
      }
      const r = p.resultat()!;
      p.dispose();
      return { perdues, vies: r.vies, motif: r.motif };
    };
    const mat = jouer("mat");
    expect(mat).toMatchObject({ vies: 0, motif: "vies" });
    expect(mat.perdues).toBeGreaterThan(1);
    expect(jouer("large").perdues).toBe(0);
  });

  it("une pièce figée ne reste pas accrochée dans le ciel : quand le mât qui la portait est tombé, elle se dévisse et tombe ; tant qu'une tour la porte, elle ne bouge pas", () => {
    const jouer = (nom: string) => {
      const p = new Partie(R, { ...scenarioNomme(nom)!, paliers: [{ metres: 5, effet: "figee" }] });
      let figee: { x: number; y: number } | null = null;
      while (p.etape !== "fini") {
        p.avancer(COMMANDE.DESCENDRE);
        const q = p.vue().pieces.find((x) => x.fixe);
        if (q) figee ??= { x: q.x, y: q.y };
      }
      const v = p.vue();
      const r = p.resultat()!;
      p.dispose();
      return { figee, reste: v.pieces.filter((x) => x.fixe), hauteur: r.hauteurMm };
    };
    const mat = jouer("mat");
    expect(mat.figee!.y).toBeGreaterThan(29);
    expect(mat.reste).toEqual([]);
    expect(mat.hauteur).toBeLessThan(20_000);
    const large = jouer("large");
    expect(large.reste).toHaveLength(1);
    expect({ x: large.reste[0]!.x, y: large.reste[0]!.y }).toEqual(large.figee);
  });

  it("une partie avec rafales se rejoue au bit près, et sa copie en pleine rafale continue comme elle", () => {
    const p = partieDuJour();
    let copie: Partie | null = null;
    while (p.etape !== "fini") {
      p.avancer(COMMANDE.DESCENDRE);
      if (!copie && p.vue().rafale?.etape === "souffle") copie = p.cloner();
      else copie?.avancer(COMMANDE.DESCENDRE);
    }
    expect(empreinteVue(copie!.vue())).toBe(empreinteVue(p.vue()));
    const rejeu = rejouerComplet(R, dailyTower(JOUR), encoderRediffusion(enregistrer(p)));
    expect(rejeu.resultat).toEqual(p.resultat());
    expect(empreinteVue(rejeu.vue)).toBe(empreinteVue(p.vue()));
    copie!.dispose();
    p.dispose();
  });

  it("`viesMax` (proposé, éteint) : une cascade pendant une rafale ne coûte que le nombre de vies permis", () => {
    // Le mât perd ses vies à la première rafale, avant la deuxième pièce : on compte celles qui restent au lever de la deuxième.
    const vies = (viesMax: number): number => {
      const p = new Partie(R, scenarioNomme("mat")!, undefined, { rafales: { viesMax } });
      let rafales = 0;
      let avant = false;
      while (p.etape !== "fini") {
        p.avancer(COMMANDE.DESCENDRE);
        const r = p.rafaleEnCours;
        if (r && !avant && ++rafales === 2) break;
        avant = r;
      }
      const v = p.vue();
      p.dispose();
      expect(v.tombees).toBeGreaterThan(1);
      return 3 - v.vies;
    };
    expect(PARAMS_RAFALES.viesMax).toBe(0);
    expect(vies(1)).toBe(1);
    expect(vies(0)).toBeGreaterThan(1);
  });
});

it("un jour a huit rafales : sept en route, une à la fin", () => {
  expect(dailyTower(JOUR).rafales).toHaveLength(8);
  expect(NB_PIECES).toBe(40);
});
