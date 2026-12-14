import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parcoursDailyTrack } from "../src/parcours";
import { joueurNouveau } from "../src/menu/parcoursDuJour";
import { fusionnerCopie, synchroniserCampagne } from "../src/campagne/copieServeur";
import { CLE_COPIE_SERVEUR, lireProgression } from "../src/campagne/campagneLogique";
import { creerRegleDuJour } from "../src/menu/regleDuJour";
import { regle, voituresDebloquees, noterDeblocages } from "../src/voiture/choix";
import { campagneTrackId, REGISTRE_CAMPAGNE } from "@cdj/sim";
import { clesDeDonnees } from "@cdj/profile";

// Lot PDJ1 — l'option `parcoursDailyTrack` (recette d'abord), la copie de la campagne du serveur, la règle du Garage de Du Jour.

const memoire = (init: Record<string, string> = {}) => {
  const m = new Map(Object.entries(init));
  return {
    m,
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
    get length() {
      return m.size;
    },
    key: (i: number) => [...m.keys()][i] ?? null,
  };
};

describe("parcoursDailyTrack : la règle recette / production", () => {
  it("actif sur un site construit sans VITE_PRODUCTION (recette, aperçu, essais)", () => {
    expect(parcoursDailyTrack("", undefined, undefined)).toBe(true);
    expect(parcoursDailyTrack("?seed=2026-11-02", "", undefined)).toBe(true);
  });
  it("coupé en production, quelle que soit l'adresse", () => {
    expect(parcoursDailyTrack("", "1", undefined)).toBe(false);
    expect(parcoursDailyTrack("?menu&campagne", "1", undefined)).toBe(false);
  });
  it("?parcours=0 coupe le parcours seul ; il ne peut rien allumer", () => {
    expect(parcoursDailyTrack("?parcours=0", undefined, undefined)).toBe(false);
    expect(parcoursDailyTrack("?parcours=1", undefined, undefined)).toBe(true);
    expect(parcoursDailyTrack("?parcours=1", "1", undefined)).toBe(false);
  });
  it("l'adresse ne peut que le couper : ?prod", () => {
    expect(parcoursDailyTrack("?prod", undefined, undefined)).toBe(false);
  });
  it("le build CrazyGames garde son menu : pas celui de Du Jour", () => {
    expect(parcoursDailyTrack("", undefined, "1")).toBe(false);
  });
  it("main.ts écrit VITE_PRODUCTION en clair : l'empaqueteur retire tout le parcours en production", () => {
    const main = readFileSync(new URL("../src/main.ts", import.meta.url), "utf8");
    expect(main).toMatch(/const PARCOURS = \(import\.meta\.env\.VITE_PRODUCTION as string \| undefined\) !== "1" &&/);
  });
});

describe("joueurNouveau", () => {
  it("aucune course de Track = nouveau ; un record, quel qu'il soit, = plus nouveau", () => {
    expect(joueurNouveau(memoire({ "cdj:settings": "{}" }))).toBe(true);
    expect(joueurNouveau(memoire({ "cdj:best:jour-2026-11-02-g20": "{}" }))).toBe(false);
    expect(joueurNouveau(memoire({ "cdj:best:campagne-1-1-g1": "{}" }))).toBe(false);
  });
});

describe("la copie de la campagne du serveur", () => {
  it("fusionnerCopie garde le meilleur temps par circuit, refuse les places inconnues et ne recule jamais", () => {
    const r = fusionnerCopie([{ coupe: 0, circuit: 0, ms: 30000 }], [
      { circuit: "1-1", ms: 31000 },
      { circuit: "1-2", ms: 40000 },
      { circuit: "9-9", ms: 1 },
      { circuit: "1-3", ms: -5 },
    ]);
    expect(r).toEqual([
      { circuit: "1-1", ms: 30000 },
      { circuit: "1-2", ms: 40000 },
    ]);
  });
  it("lireProgression ajoute la copie aux records de l'appareil (le plus rapide l'emporte)", () => {
    const e = REGISTRE_CAMPAGNE.coupes[0]!.circuits[0]!;
    const s = memoire({ [`cdj:best:${campagneTrackId({ coupe: 0, circuit: 0 }, e.g)}`]: JSON.stringify({ ms: 50000 }), [CLE_COPIE_SERVEUR]: JSON.stringify([{ circuit: "1-1", ms: 45000 }, { circuit: "1-2", ms: 60000 }]) });
    const p = lireProgression(s);
    expect(p.get("1-1")?.ms).toBe(45000);
    expect(p.has("1-2")).toBe(true);
    expect(lireProgression(memoire({ [CLE_COPIE_SERVEUR]: "pas du json" })).size).toBe(0);
  });
  it("synchroniserCampagne écrit la copie, envoie l'identifiant en en-tête seulement, et reste muet hors ligne", async () => {
    const vus: { url: string; entetes: Record<string, string> }[] = [];
    const vraiFetch = globalThis.fetch;
    globalThis.fetch = (async (url: string, init?: RequestInit) => {
      vus.push({ url: String(url), entetes: { ...(init?.headers as Record<string, string>) } });
      return new Response(JSON.stringify({ circuits: [{ circuit: "1-1", ms: 33000, medal: "bronze" }] }), { status: 200, headers: { "content-type": "application/json" } });
    }) as typeof fetch;
    try {
      const s = memoire();
      expect(await synchroniserCampagne("http://api.test", "joueur-secret", s)).toBe(true);
      expect(JSON.parse(s.m.get(CLE_COPIE_SERVEUR)!)).toEqual([{ circuit: "1-1", ms: 33000 }]);
      expect(vus[0]!.url).not.toContain("joueur-secret");
      expect(vus[0]!.entetes["X-Player-Id"]).toBe("joueur-secret");
      expect(await synchroniserCampagne("http://api.test", "joueur-secret", s)).toBe(false); // rien de changé
      globalThis.fetch = (async () => {
        throw new Error("hors ligne");
      }) as typeof fetch;
      expect(await synchroniserCampagne("http://api.test", "joueur-secret", s)).toBe(false);
      expect(JSON.parse(s.m.get(CLE_COPIE_SERVEUR)!)).toEqual([{ circuit: "1-1", ms: 33000 }]); // la copie d'avant reste
    } finally {
      globalThis.fetch = vraiFetch;
    }
  });
});

describe("la clé de la copie est une donnée de jeu", () => {
  it("effacée au « Nouveau départ » (pas dans CLES_GARDEES)", () => {
    const s = memoire({ [CLE_COPIE_SERVEUR]: "[]", "cdj:langue": "fr" });
    expect(clesDeDonnees(s)).toContain(CLE_COPIE_SERVEUR);
  });
});

describe("la règle du Garage de Du Jour avec la campagne (fusion)", () => {
  it("l'union du serveur et de la campagne ; la GT n'est jamais offerte ; rien ne se reverrouille", () => {
    const avant = regle.r;
    try {
      regle.r = creerRegleDuJour();
      const s = memoire();
      noterDeblocages(["rallye"], () => s as never); // la réponse du serveur est gardée (fusion : elle n'est pas ignorée)
      const rien = voituresDebloquees(() => s as never);
      expect(rien.has("rallye")).toBe(true);
      expect(rien.has("gt")).toBe(false);
      const coupe2 = ["2-1", "2-2", "2-3", "2-4", "2-5"];
      s.m.set(CLE_COPIE_SERVEUR, JSON.stringify(coupe2.map((circuit) => ({ circuit, ms: 40000 }))));
      const apres = voituresDebloquees(() => s as never);
      for (const id of rien) expect(apres.has(id)).toBe(true);
      expect(apres.has("fourgon")).toBe(true); // la deuxième coupe finie
      expect(apres.has("gt")).toBe(false);
      // le serveur ne rend plus rien (liste vide) : la voiture de la campagne reste
      noterDeblocages([], () => s as never);
      expect(voituresDebloquees(() => s as never).has("fourgon")).toBe(true);
    } finally {
      regle.r = avant;
    }
  });
});
