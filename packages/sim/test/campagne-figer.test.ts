import { describe, expect, it } from "vitest";
import { CIRCUITS_PAR_COUPE, COUPES, REGISTRE_CAMPAGNE, THEME_NAMES, empreinteTexte } from "../src/index";

// Lot TCG11 — **« prêt à figer »** : la courbe, les médailles et le verrou du registre. Le reste du « prêt à figer » est dans `helpers/campagne.ts` (`campagne-a` … `campagne-e`),
// qui refait chaque circuit : reconstruit à l'identique, fini par ses quatre fantômes (de vraies courses), sans saut à l'aveugle ni piège, chaque mécanique à sa coupe.
//
// **La règle** (`docs/track/campagne-lot-tcg4.md`) : une fois la campagne publiée, aucun circuit ne change plus. `EMPREINTE_FIGEE` en est le verrou : ne la changer que dans un lot
// qui le décide **avant** la publication.

const EMPREINTE_FIGEE = "17e9a847"; // lot TCG11, avant publication : parapets solides, fantômes du 7-5 refaits

const coupes = REGISTRE_CAMPAGNE.coupes;
const tous = coupes.flatMap((c) => c.circuits);
const noms = coupes.flatMap((c, i) => c.circuits.map((e, n) => ({ nom: `${i + 1}-${n + 1}`, e })));

describe("la campagne est prête à figer", () => {
  it("50 circuits, un thème par coupe : les dix thèmes du jeu", () => {
    expect(tous).toHaveLength(COUPES * CIRCUITS_PAR_COUPE);
    expect(coupes.map((c) => c.theme).sort()).toEqual([...THEME_NAMES].sort());
  });

  it("la courbe : le 1-1 est le plus doux, la difficulté monte dans chaque coupe et d'un début de coupe au suivant", () => {
    const premier = tous[0]!.mesure.difficulte;
    for (const e of tous.slice(1)) expect(e.mesure.difficulte).toBeGreaterThan(premier);
    for (const c of coupes) for (let i = 1; i < CIRCUITS_PAR_COUPE; i++) expect(c.circuits[i]!.mesure.difficulte).toBeGreaterThanOrEqual(c.circuits[i - 1]!.mesure.difficulte);
    for (let c = 1; c < COUPES; c++) expect(coupes[c]!.circuits[0]!.mesure.difficulte).toBeGreaterThanOrEqual(coupes[c - 1]!.circuits[0]!.mesure.difficulte);
  });

  it("des médailles aux écarts sains : chaque marche demande de vraiment rouler mieux, sans gouffre", () => {
    for (const { nom, e } of noms) {
      const { author, gold, silver, bronze } = e.medailles;
      for (const [plus_dur, plus_doux] of [[author, gold], [gold, silver], [silver, bronze]] as const) {
        expect((plus_doux - plus_dur) / plus_dur, `${nom} : ${plus_dur} → ${plus_doux}`).toBeGreaterThan(0.01);
        expect((plus_doux - plus_dur) / plus_dur, `${nom} : ${plus_dur} → ${plus_doux}`).toBeLessThan(0.1);
      }
      expect(bronze / author, nom).toBeGreaterThan(1.08);
    }
  });

  it("3 à 5 circuits des dernières coupes ont un ou deux loopings posés à la main", () => {
    const poses = noms.filter(({ e }) => e.spec !== undefined);
    expect(poses.length).toBeGreaterThanOrEqual(3);
    expect(poses.length).toBeLessThanOrEqual(5);
    for (const { e } of poses) {
      const n = e.spec!.split(" ").filter((t) => t === "QL" || t === "QR").length;
      expect([5, 10]).toContain(n);
    }
  });

  it("le verrou : rien ne change dans un circuit ni dans ses seuils sans le dire ici", () => {
    const figee = empreinteTexte(JSON.stringify(noms.map(({ nom, e }) => [nom, e.g, e.sim, e.graine, e.empreinte, e.medailles])));
    expect(figee).toBe(EMPREINTE_FIGEE);
  });
});
