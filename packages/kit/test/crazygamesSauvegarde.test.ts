import { afterEach, describe, expect, it, vi } from "vitest";
import { CLE_SAUVEGARDE, creerSauvegarde, ecouterLeStockage, identifiantDuCompte, lireSauvegarde, type DonneesSdk } from "../src/crazygames";

// Lot TCG7 — la sauvegarde du compte par le module `data` du SDK : fusion au démarrage, un autre compte ne reçoit rien, écriture groupée, plafond de 1 Mo, module désactivé. Tout est faux (aucun navigateur).
class Memoire implements Pick<Storage, "getItem" | "setItem" | "removeItem" | "key" | "length"> {
  constructor(public m = new Map<string, string>()) {}
  get length(): number {
    return this.m.size;
  }
  key(i: number): string | null {
    return [...this.m.keys()][i] ?? null;
  }
  getItem(k: string): string | null {
    return this.m.get(k) ?? null;
  }
  setItem(k: string, v: string): void {
    this.m.set(k, v);
  }
  removeItem(k: string): void {
    this.m.delete(k);
  }
}
const donneesFausses = (init: Record<string, string> = {}): DonneesSdk & { m: Map<string, string>; ecritures: number } => {
  const m = new Map(Object.entries(init));
  const o = { m, ecritures: 0, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); o.ecritures++; }, removeItem: (k: string) => void m.delete(k) };
  return o;
};
const compteAppareil = (id: string | null = null) => {
  let courant = id;
  return { lire: () => courant, ecrire: (x: string) => void (courant = x) };
};
const retenue = (k: string) => k.startsWith("jeu:");
const sauvegardeDe = (cles: Record<string, string>): string => JSON.stringify({ v: 1, cles });

afterEach(() => vi.useRealTimers());

describe("la sauvegarde du compte (lot TCG7)", () => {
  it("reprend la sauvegarde du compte dans l'appareil et y écrit la somme", () => {
    const donnees = donneesFausses({ [CLE_SAUVEGARDE]: sauvegardeDe({ "jeu:a": "compte", "autre:x": "ignoré" }) });
    const stock = new Memoire(new Map([["jeu:b", "appareil"], ["reglage-appareil", "garde"]]));
    const s = creerSauvegarde({ donnees, stockage: () => stock, retenue, compteDeLAppareil: compteAppareil() });
    s.reprendre("u1");
    expect(stock.getItem("jeu:a")).toBe("compte");
    expect(stock.getItem("autre:x")).toBeNull(); // une clé que le jeu ne retient pas ne vient pas du compte
    expect(lireSauvegarde(donnees).cles).toEqual({ "jeu:a": "compte", "jeu:b": "appareil" }); // la progression d'un invité rejoint son compte ; le réglage de l'appareil, non
  });

  it("garde la meilleure valeur quand le jeu sait fusionner, le compte sinon", () => {
    const donnees = donneesFausses({ [CLE_SAUVEGARDE]: sauvegardeDe({ "jeu:temps": "100", "jeu:autre": "compte" }) });
    const stock = new Memoire(new Map([["jeu:temps", "90"], ["jeu:autre", "appareil"]]));
    creerSauvegarde({ donnees, stockage: () => stock, retenue, fusion: (k, l, c) => (k === "jeu:temps" ? String(Math.min(Number(l), Number(c))) : c), compteDeLAppareil: compteAppareil() }).reprendre("u1");
    expect(stock.getItem("jeu:temps")).toBe("90");
    expect(stock.getItem("jeu:autre")).toBe("compte");
  });

  it("un autre compte que celui qui a rempli l'appareil le vide d'abord : la progression de A ne passe jamais chez B", () => {
    const donnees = donneesFausses();
    const stock = new Memoire(new Map([["jeu:a", "de A"], ["reglage-appareil", "garde"]]));
    creerSauvegarde({ donnees, stockage: () => stock, retenue, compteDeLAppareil: compteAppareil("A") }).reprendre("B");
    expect(stock.getItem("jeu:a")).toBeNull();
    expect(stock.getItem("reglage-appareil")).toBe("garde");
    expect(lireSauvegarde(donnees).cles).toEqual({});
  });

  it("groupe les écritures : une seule sauvegarde 1,5 s après la dernière, et rien pour une clé non retenue", () => {
    vi.useFakeTimers();
    const donnees = donneesFausses();
    const stock = new Memoire();
    const s = creerSauvegarde({ donnees, stockage: () => stock, retenue, compteDeLAppareil: compteAppareil() });
    s.reprendre("u1");
    const avant = donnees.ecritures;
    stock.setItem("jeu:a", "1");
    s.noter("jeu:a");
    stock.setItem("jeu:a", "2");
    s.noter("jeu:a");
    s.noter("autre");
    expect(donnees.ecritures).toBe(avant);
    vi.advanceTimersByTime(1500);
    expect(donnees.ecritures).toBe(avant + 1);
    expect(lireSauvegarde(donnees).cles["jeu:a"]).toBe("2");
  });

  it("écrit tout de suite quand on le demande (page cachée) ; avant la reprise, rien n'est écrit (un invité n'écrit pas)", () => {
    const donnees = donneesFausses();
    const stock = new Memoire(new Map([["jeu:a", "1"]]));
    const s = creerSauvegarde({ donnees, stockage: () => stock, retenue, compteDeLAppareil: compteAppareil() });
    s.enregistrer();
    s.noter("jeu:a");
    expect(donnees.ecritures).toBe(0);
    s.reprendre("u1");
    stock.setItem("jeu:a", "3");
    s.enregistrer();
    expect(lireSauvegarde(donnees).cles["jeu:a"]).toBe("3");
  });

  it("tient sous le plafond : la rediffusion se retire d'abord ; trop gros même allégé, la sauvegarde existante n'est pas touchée", () => {
    const donnees = donneesFausses({ [CLE_SAUVEGARDE]: sauvegardeDe({ "jeu:vieux": "v" }) });
    const stock = new Memoire(new Map([["jeu:r", JSON.stringify({ ms: 1, replay: "x".repeat(500) })]]));
    const alleger = (k: string, t: string): string => (k === "jeu:r" ? JSON.stringify({ ...(JSON.parse(t) as object), replay: undefined }) : t);
    creerSauvegarde({ donnees, stockage: () => stock, retenue, alleger, max: 200, compteDeLAppareil: compteAppareil() }).reprendre("u1");
    expect(lireSauvegarde(donnees).cles["jeu:r"]).toBe('{"ms":1}');
    stock.setItem("jeu:gros", "y".repeat(1000));
    const avant = donnees.m.get(CLE_SAUVEGARDE);
    creerSauvegarde({ donnees, stockage: () => stock, retenue, alleger, max: 200, compteDeLAppareil: compteAppareil("u1") }).reprendre("u1");
    expect(donnees.m.get(CLE_SAUVEGARDE)).toBe(avant);
  });

  it("le module data désactivé (« dataModuleDisabled ») ne casse rien : tout reste sur l'appareil", () => {
    const refuse = (): never => {
      throw new Error("dataModuleDisabled");
    };
    const donnees: DonneesSdk = { getItem: refuse, setItem: refuse, removeItem: refuse };
    const stock = new Memoire(new Map([["jeu:a", "1"]]));
    const s = creerSauvegarde({ donnees, stockage: () => stock, retenue, compteDeLAppareil: compteAppareil() });
    expect(() => {
      s.reprendre("u1");
      s.enregistrer();
    }).not.toThrow();
    expect(stock.getItem("jeu:a")).toBe("1");
  });

  it("une sauvegarde illisible vaut une sauvegarde vide", () => {
    expect(lireSauvegarde(donneesFausses({ [CLE_SAUVEGARDE]: "{pas du json" })).cles).toEqual({});
    expect(lireSauvegarde(donneesFausses({ [CLE_SAUVEGARDE]: JSON.stringify({ v: 2, cles: { a: "b" } }) })).cles).toEqual({});
    expect(lireSauvegarde(donneesFausses({ [CLE_SAUVEGARDE]: JSON.stringify({ v: 1, cles: { a: 3, b: "ok" } }) })).cles).toEqual({ b: "ok" });
  });

  it("lit l'identifiant du compte dans le jeton, sans le vérifier", () => {
    const jeton = (c: object) => `e30.${btoa(JSON.stringify(c)).replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_")}.sig`;
    expect(identifiantDuCompte(jeton({ userId: "u-42", exp: 1 }))).toBe("u-42");
    expect(identifiantDuCompte(jeton({ exp: 1 }))).toBeNull();
    expect(identifiantDuCompte("n'importe quoi")).toBeNull();
    expect(identifiantDuCompte(null)).toBeNull();
  });

  it("remonte les écritures du stockage du navigateur au nom logique de la clé", () => {
    const local = new Memoire();
    class Stock {
      setItem(this: Memoire, k: string, v: string): void {
        local.setItem(k, v);
      }
      removeItem(this: Memoire, k: string): void {
        local.removeItem(k);
      }
    }
    const proto = Stock.prototype as unknown as Storage;
    const fenetre = { localStorage: proto, Storage: { prototype: proto } } as unknown as Pick<Window, "localStorage"> & { Storage: { prototype: Storage } };
    const vues: string[] = [];
    ecouterLeStockage((k) => vues.push(k), "cdj:", fenetre);
    proto.setItem("cdj:best:x", "1");
    proto.removeItem("cdj:settings");
    proto.setItem("autre", "2");
    expect(vues).toEqual(["best:x", "settings"]);
    expect(local.getItem("cdj:best:x")).toBe("1"); // l'écriture d'origine a bien lieu
  });
});
