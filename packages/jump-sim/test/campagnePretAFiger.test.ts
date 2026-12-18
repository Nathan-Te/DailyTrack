import { describe, expect, it } from "vitest";
import { MONDES_CAMPAGNE, NIVEAUX_CAMPAGNE, NIVEAUX_PAR_MONDE, chargerRegistre, placeId } from "../src/campagne";
import { bilanMedailles, noteCourbe, problemesCourbe } from "../tools/relecture-notes";

// Lot JCG8 — **la campagne est prête à être figée** : la courbe de difficulté et les écarts des médailles du registre final, relus avec les seuils de la relecture (`tools/relecture-notes.ts`, ceux des planches de
// `docs/jump/relecture-campagne/`). Un futur changement du registre qui abîme la courbe, les médailles ou la place des nouveautés fait échouer ce test ; **une fois la campagne publiée, plus aucun niveau ne se remplace**
// (`docs/jump/campagne-lot-jcg6.md`). Le registre est lu seul (ni générateur ni catalogue).

const registre = await chargerRegistre();
const difficultes = registre.mondes.map((m) => m.niveaux.map((e) => e.mesure.difficulte));
const places = registre.mondes.flatMap((m, mi) => m.niveaux.map((e, ni) => ({ id: placeId({ monde: mi, niveau: ni }), e, monde: mi, niveau: ni })));
const emploi = (prefixe: string) => places.filter((p) => p.e.recette.some(([id]) => id.startsWith(prefixe)));

describe("la campagne est prête à figer (lot JCG8)", () => {
  it("six mondes de huit niveaux, le Désert en dernier", () => {
    expect([...MONDES_CAMPAGNE]).toEqual(["foret", "glace", "usine", "nuit", "neon", "desert"]);
    expect(registre.mondes).toHaveLength(6);
    expect(places).toHaveLength(NIVEAUX_CAMPAGNE);
    for (const m of registre.mondes) expect(m.niveaux).toHaveLength(NIVEAUX_PAR_MONDE);
  });

  it("la courbe de difficulté : les moyennes montent d'un monde à l'autre, sans à-coup dans un monde", () => {
    expect(problemesCourbe(difficultes)).toEqual([]);
    // Chaque niveau reçoit un « ✔ » ou un « ⚠ » de la planche, jamais un « ✘ ».
    for (const p of places) expect(noteCourbe(difficultes, p.monde, p.niveau).note, p.id).not.toBe("refuse");
  });

  it("le Désert est le monde le plus dur : sa moyenne dépasse celle du Néon d'au moins 3 points, et son dernier niveau est le plus dur de la campagne", () => {
    const moyenne = (m: number[]) => m.reduce((a, b) => a + b, 0) / m.length;
    expect(moyenne(difficultes[5]!)).toBeGreaterThanOrEqual(moyenne(difficultes[4]!) + 3);
    expect(difficultes[5]![7]).toBe(Math.max(...difficultes.flat()));
  });

  it("les écarts des médailles sont sains dans chaque niveau (écarts d'au moins 1,5 s dont aucun ne tombe sous 45 % du précédent, Bronze à 135-185 % du Diamant)", () => {
    for (const p of places) {
      const b = bilanMedailles(p.e.medailles);
      expect(b.problemes, p.id).toEqual([]);
      expect(b.note, p.id).toBe("ok");
    }
  });

  it("les nouveautés de JC1 et de JC2 : canons et patrouilleurs dès la Forêt, le Désert garde les siens", () => {
    // Un canon et un patrouilleur se découvrent dans le premier monde ; le Désert pose ses morceaux dans chacun de ses huit niveaux.
    expect(emploi("canon-").some((p) => p.monde === 0)).toBe(true);
    expect(emploi("ennemi-").some((p) => p.monde === 0)).toBe(true);
    expect(emploi("canon-").length).toBeGreaterThanOrEqual(8);
    expect(emploi("ennemi-").length).toBeGreaterThanOrEqual(5);
    for (const p of places.filter((x) => x.monde === 5)) expect(p.e.recette.some(([id]) => id.startsWith("desert-")), p.id).toBe(true);
    // Les sables mouvants (le gué) se découvrent au premier niveau du Désert, et aucun morceau du Désert n'est posé dans un autre monde.
    expect(registre.mondes[5]!.niveaux[0]!.recette.some(([id]) => id.startsWith("desert-"))).toBe(true);
    for (const p of places.filter((x) => x.monde < 5)) expect(p.e.recette.some(([id]) => id.startsWith("desert-")), p.id).toBe(false);
  });

  it("le premier niveau est court (17,5 s au plus) et sans morceau difficile : le meilleur premier contact", () => {
    const premier = registre.mondes[0]!.niveaux[0]!;
    expect(premier.auteur).toBeLessThanOrEqual(Math.round(17.5 * 120));
    expect(premier.mesure.exigence).toBeLessThanOrEqual(13);
    expect(premier.recette.length).toBeLessThanOrEqual(8);
  });
});
