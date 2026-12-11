import { describe, expect, it } from "vitest";
import { DEBLOCAGES, DEBLOCAGES_CRAZYGAMES, PROGRES_CAMPAGNE_VIDE, VOITURES_GARAGE, VOITURE_DEPART_CRAZYGAMES, avancementCrazyGames, etatGarageCrazyGames, nouvellesVoituresCrazyGames, voituresCrazyGames, type ProgresCampagne } from "../src";

// Lot TCG5 : les déblocages du Garage sur CrazyGames passent par la campagne (une table à part ; celle de Du Jour ne change pas).

const progres = (finis: number[], diamants = 0): ProgresCampagne => ({ finis: [...finis, ...Array(8).fill(0)].slice(0, 8), diamants });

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
