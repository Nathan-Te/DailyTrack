import { describe, expect, it } from "vitest";
import { DEBLOCAGES, DEBLOCAGES_CRAZYGAMES, PROGRES_CAMPAGNE_VIDE, VOITURES_GARAGE, VOITURE_DEPART_CRAZYGAMES, avancementCrazyGames, etatGarageCrazyGames, progresCampagneDesTemps, REGISTRE_CAMPAGNE, voitureAutoriseeCrazyGames, voitureOfferte, nouvellesVoituresCrazyGames, voituresCrazyGames, type ProgresCampagne } from "../src";

// Lot TCG5 : les déblocages du Garage sur CrazyGames passent par la campagne (une table à part ; celle de Du Jour ne change pas).

const progres = (finis: number[], diamants = 0): ProgresCampagne => ({ finis: [...finis, ...Array(10).fill(0)].slice(0, 10), diamants });

describe("DEBLOCAGES_CRAZYGAMES (décision de Nathan, lot TCG5)", () => {
  it("une ligne par voiture : la GT et la civile offertes, une voiture par coupe finie (sauf la 7), le proto pour 10 Diamants", () => {
    expect(DEBLOCAGES_CRAZYGAMES).toEqual({
      civile: { type: "defaut" },
      fourgon: { type: "coupe", coupe: 2 },
      evolution: { type: "coupe", coupe: 3 },
      rallye: { type: "coupe", coupe: 1 },
      gt: { type: "defaut" },
      roadster: { type: "coupe", coupe: 4 },
      pickup: { type: "coupe", coupe: 5 },
      proto: { type: "diamants", nombre: 10 },
      muscle: { type: "coupe", coupe: 6 },
      monoplace: { type: "coupe", coupe: 8 },
    });
    expect(Object.keys(DEBLOCAGES_CRAZYGAMES).sort()).toEqual([...VOITURES_GARAGE].sort());
    expect(VOITURE_DEPART_CRAZYGAMES).toBe("gt");
  });

  it("la table de Du Jour ne change pas : la GT y reste à 10 jours joués", () => {
    expect(DEBLOCAGES.gt).toEqual({ type: "jours", nombre: 10 });
    expect(DEBLOCAGES.civile).toEqual({ type: "defaut" });
  });

  it("au départ : la GT et la civile seulement", () => {
    expect(voituresCrazyGames(PROGRES_CAMPAGNE_VIDE)).toEqual(["civile", "gt"]);
  });

  it("finir la coupe 1 donne la rallye ; une coupe à moitié faite montre sa progression sur 5", () => {
    expect(voituresCrazyGames(progres([4]))).toEqual(["civile", "gt"]);
    expect(avancementCrazyGames(DEBLOCAGES_CRAZYGAMES.rallye, progres([4]))).toEqual({ fait: 4, nombre: 5 });
    expect(voituresCrazyGames(progres([5]))).toEqual(["civile", "rallye", "gt"]);
    expect(nouvellesVoituresCrazyGames(progres([4]), progres([5]))).toEqual(["rallye"]);
  });

  it("toute la campagne et 10 Diamants : les dix voitures ; 9 Diamants : pas le proto", () => {
    const tout = [5, 5, 5, 5, 5, 5, 5, 5];
    expect(voituresCrazyGames(progres(tout, 10))).toEqual([...VOITURES_GARAGE]);
    expect(voituresCrazyGames(progres(tout, 9))).not.toContain("proto");
    expect(avancementCrazyGames(DEBLOCAGES_CRAZYGAMES.proto, progres([], 14))).toEqual({ fait: 10, nombre: 10 });
  });

  it("l'état rendu au Garage : débloquée et progression, rien pour une voiture offerte", () => {
    const e = etatGarageCrazyGames(progres([5, 2], 3));
    expect(e.map((v) => v.id)).toEqual([...VOITURES_GARAGE]);
    expect(e.find((v) => v.id === "gt")).toEqual({ id: "gt", debloquee: true, progres: null });
    expect(e.find((v) => v.id === "fourgon")).toEqual({ id: "fourgon", debloquee: false, progres: { fait: 2, nombre: 5 } });
    expect(e.find((v) => v.id === "proto")).toEqual({ id: "proto", debloquee: false, progres: { fait: 3, nombre: 10 } });
  });
});

describe("la voiture d'une course sur le service CrazyGames (lot TCG9)", () => {
  const gt = { id: "gt", couleur: 3, motif: "chevrons", teinteMotif: 1 };
  it("la GT et la civile sont offertes d'office ; une autre voiture selon la campagne ; un choix illisible donne la Sparrow en orange", () => {
    expect(voitureOfferte("gt") && voitureOfferte("civile") && !voitureOfferte("rallye")).toBe(true);
    expect(voitureAutoriseeCrazyGames(gt, PROGRES_CAMPAGNE_VIDE)).toEqual(gt);
    expect(voitureAutoriseeCrazyGames({ ...gt, id: "rallye" }, PROGRES_CAMPAGNE_VIDE).id).toBe("civile");
    expect(voitureAutoriseeCrazyGames({ ...gt, id: "rallye" }, progres([5])).id).toBe("rallye");
    expect(voitureAutoriseeCrazyGames("n'importe quoi", progres([5]))).toEqual({ id: "civile", couleur: 0, motif: "course", teinteMotif: 0 });
  });
  it("la progression lue des temps du serveur : même règle que le jeu (coupe finie au 5ᵉ circuit, sinon 4 au plus), Diamants au seuil figé", () => {
    const seuil = (c: number, n: number) => REGISTRE_CAMPAGNE.coupes[c - 1]!.circuits[n - 1]!.medailles.author;
    expect(progresCampagneDesTemps([])).toEqual(PROGRES_CAMPAGNE_VIDE);
    expect(progresCampagneDesTemps([{ circuit: "1-1", ms: 99_000 }, { circuit: "1-2", ms: seuil(1, 2) }, { circuit: "9-9", ms: 1 }, { circuit: "x", ms: 1 }])).toEqual(progres([2], 1));
    expect(progresCampagneDesTemps([{ circuit: "2-5", ms: seuil(2, 5) + 1 }])).toEqual(progres([0, 5], 0));
    const quatre = [1, 2, 3, 4].map((n) => ({ circuit: `3-${n}`, ms: seuil(3, n) }));
    expect(progresCampagneDesTemps(quatre)).toEqual(progres([0, 0, 4], 4));
  });
});

// Lot PDJ1 : le Garage de Du Jour avec la campagne — seules les voitures GAGNÉES dans la campagne comptent (pas la GT offerte d'office).
import { gagneeParLaCampagne, voituresGagneesParLaCampagne } from "../src/garageCrazyGames";

describe("le Garage de Du Jour avec la campagne (lot PDJ1)", () => {
  it("rien de gagné au départ : ni la GT ni la civile ne sont des voitures de la campagne", () => {
    expect(voituresGagneesParLaCampagne(PROGRES_CAMPAGNE_VIDE)).toEqual([]);
    expect(gagneeParLaCampagne("gt", PROGRES_CAMPAGNE_VIDE)).toBe(false);
  });
  it("une coupe finie donne sa voiture ; les Diamants donnent le proto ; la GT jamais", () => {
    const tout = { finis: [5, 5, 5, 5, 5, 5, 5, 5], diamants: 40 };
    expect(voituresGagneesParLaCampagne(tout).sort()).toEqual(["evolution", "fourgon", "monoplace", "muscle", "pickup", "proto", "rallye", "roadster"]);
    expect(gagneeParLaCampagne("rallye", { finis: [5, 0, 0, 0, 0, 0, 0, 0], diamants: 0 })).toBe(true);
    expect(gagneeParLaCampagne("rallye", { finis: [4, 0, 0, 0, 0, 0, 0, 0], diamants: 0 })).toBe(false);
    expect(gagneeParLaCampagne("proto", { finis: [0, 0, 0, 0, 0, 0, 0, 0], diamants: 10 })).toBe(true);
    expect(gagneeParLaCampagne("gt", tout)).toBe(false);
  });
  it("la progression ne recule pas : plus de circuits finis ne retire jamais une voiture", () => {
    let avant = voituresGagneesParLaCampagne({ finis: [5, 5, 0, 0, 0, 0, 0, 0], diamants: 0 });
    for (const finis of [[5, 5, 1, 0, 0, 0, 0, 0], [5, 5, 5, 3, 0, 0, 0, 0]]) {
      const apres = voituresGagneesParLaCampagne({ finis, diamants: 0 });
      for (const id of avant) expect(apres).toContain(id);
      avant = apres;
    }
  });
});
