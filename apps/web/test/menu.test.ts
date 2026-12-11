import { afterEach, describe, expect, it } from "vitest";
import { REGISTRE_CAMPAGNE, campagneTrackId, type PlaceCampagne } from "@cdj/sim";
import { lireProgression } from "../src/campagne/campagneLogique";
import { CLE_GARAGE, noterDeblocages, regle, voitureChoisie, voituresDebloquees } from "../src/voiture/choix";
import { creerRegle, poserRegle, progresDe } from "../src/menu/regleCrazyGames";
import { ECRANS_MANETTE } from "../src/manette";

// Lot TCG5 : la règle des déblocages du menu de CrazyGames (la campagne, sur l'appareil), posée dans `choix.ts` ; la GT au départ ; la manette du menu.

/** Un stockage en mémoire où les places données ont un record (le temps du pilote × `facteur` : 0,9 = Diamant, 1,2 = sans médaille). */
function stockage(finis: Array<[PlaceCampagne, number]> = []): Storage {
  const m = new Map<string, string>();
  for (const [p, facteur] of finis) {
    const e = REGISTRE_CAMPAGNE.coupes[p.coupe]!.circuits[p.circuit]!;
    m.set(`cdj:best:${campagneTrackId(p, e.g)}`, JSON.stringify({ ms: Math.round(e.medailles.author * facteur) }));
  }
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k), clear: () => m.clear(), key: () => null, length: 0 } as Storage;
}
const coupe = (c: number, facteur = 1.2): Array<[PlaceCampagne, number]> => [0, 1, 2, 3, 4].map((n) => [{ coupe: c, circuit: n }, facteur]);

afterEach(() => {
  regle.r = null;
});

describe("progression de la campagne pour les déblocages", () => {
  it("compte les circuits finis par coupe et les Diamants ; une coupe compte finie quand son dernier circuit l'est", () => {
    const s = stockage([...coupe(0), [{ coupe: 1, circuit: 0 }, 0.9], [{ coupe: 1, circuit: 1 }, 1.2]]);
    expect(progresDe(lireProgression(s))).toEqual({ finis: [5, 2, 0, 0, 0, 0, 0, 0], diamants: 1 });
    // `&debug&ouverte` : finir le 1-5 seul (recette) compte la coupe 1 comme finie ; quatre circuits sans le dernier : 4 sur 5.
    expect(progresDe(lireProgression(stockage([[{ coupe: 0, circuit: 4 }, 1.2]]))).finis[0]).toBe(5);
    expect(progresDe(lireProgression(stockage(coupe(0).slice(0, 4)))).finis[0]).toBe(4);
  });
});

describe("la règle du menu dans le choix de voiture (choix.ts)", () => {
  it("sans la règle (Du Jour) : la civile et ce que le serveur a débloqué ; la GT verrouillée", () => {
    const s = stockage();
    expect([...voituresDebloquees(() => s)]).toEqual(["civile"]);
    noterDeblocages(["fourgon"], () => s);
    expect([...voituresDebloquees(() => s)].sort()).toEqual(["civile", "fourgon"]);
  });

  it("avec la règle : la GT au départ (choisie si rien ne l'était), la civile aussi ; finir la coupe 1 donne la rallye ; le serveur n'en décide plus", () => {
    const s = stockage();
    poserRegle(s);
    expect([...voituresDebloquees(() => s)].sort()).toEqual(["civile", "gt"]);
    expect(voitureChoisie(() => s).id).toBe("gt");
    expect(JSON.parse(s.getItem(CLE_GARAGE)!).minute).toBeUndefined(); // jamais envoyé au serveur (lot 51)
    noterDeblocages(["fourgon", "monoplace"], () => s); // une réponse du serveur (Du Jour) : ignorée
    expect([...voituresDebloquees(() => s)].sort()).toEqual(["civile", "gt"]);
    const fini = stockage(coupe(0));
    expect([...voituresDebloquees(() => fini)].sort()).toEqual(["civile", "gt", "rallye"]);
  });

  it("un choix déjà fait n'est pas remplacé par la GT", () => {
    const s = stockage();
    s.setItem(CLE_GARAGE, JSON.stringify({ id: "civile", couleur: 3, motif: "course" }));
    poserRegle(s);
    expect(voitureChoisie(() => s)).toMatchObject({ id: "civile", couleur: 3 });
  });

  it("la condition de chaque voiture (le Garage l'écrit : « Finir la coupe 3 ») et les voitures qu'une course débloque", () => {
    const r = creerRegle();
    expect(r.condition("gt")).toBeNull();
    expect(r.condition("civile")).toBeNull();
    expect(r.condition("evolution")).toEqual({ cle: "coupe", n: 3 });
    expect(r.condition("proto")).toEqual({ cle: "diamants", n: 10 });
    const avant = progresDe(lireProgression(stockage(coupe(0).slice(0, 4))));
    const apres = progresDe(lireProgression(stockage(coupe(0))));
    expect(r.nouvelles(avant, apres)).toEqual(["rallye"]);
    expect(r.nouvelles(apres, apres)).toEqual([]);
  });
});

describe("la manette", () => {
  it("le menu déclare son action principale : la campagne", () => {
    expect(ECRANS_MANETTE).toContainEqual({ ecran: "#menu-principal", principal: "#menu-campagne" });
  });
});

describe("studio du Garage : sans plateau, il suit la scène courante (retour de Nathan, lot TCG5)", () => {
  it("ne pose que deux lumières (plus de plateau miroir) et passe dans la nouvelle scène quand la qualité la reconstruit", async () => {
    const { DirectionalLight, Mesh, Scene } = await import("three");
    const { creerStudio } = await import("../src/garageStudio");
    let courante = new Scene();
    const premiere = courante;
    const studio = creerStudio(() => courante);
    studio.monter();
    expect(premiere.children).toHaveLength(1);
    const objets: unknown[] = [];
    premiere.children[0]!.traverse((o) => objets.push(o));
    expect(objets.filter((o) => o instanceof Mesh)).toHaveLength(0);
    expect(objets.filter((o) => o instanceof DirectionalLight)).toHaveLength(2);
    courante = new Scene();
    studio.placer(0, 0, 0);
    expect(premiere.children).toHaveLength(0);
    expect(courante.children).toHaveLength(1);
    studio.demonter();
    expect(courante.children).toHaveLength(0);
  });
});
