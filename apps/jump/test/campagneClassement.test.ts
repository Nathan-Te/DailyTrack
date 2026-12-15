import { afterEach, describe, expect, it, vi } from "vitest";
import { envoyerPartie, lireClassement, lireMesTemps } from "../src/campagne/course-campagneClassement";

// Lot PJ1 : les trois appels du classement des niveaux de la campagne (la mise en page est vérifiée par l'e2e `campagne-classement.spec.ts`) : la bonne route, l'identifiant dans l'en-tête et jamais dans
// l'adresse, le pseudo seulement quand on en a un, et jamais d'exception hors ligne.

interface Appel {
  url: string;
  init: RequestInit;
}
function simuler(reponse: () => Response | Promise<Response>): Appel[] {
  const appels: Appel[] = [];
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    appels.push({ url, init });
    return reponse();
  });
  return appels;
}
const json = (corps: unknown, status = 200): Response => new Response(JSON.stringify(corps), { status, headers: { "Content-Type": "application/json" } });
const ID = "a".repeat(32);

afterEach(() => vi.unstubAllGlobals());

describe("classement des niveaux de la campagne (PJ1)", () => {
  it("envoie la partie : route, corps, identifiant en en-tête seulement", async () => {
    const appels = simuler(() => json({ accepted: true, rank: 87, participants: 4102 }));
    const r = await envoyerPartie("http://api", ID, "1-1", "REPLAY", "Léa");
    expect(r.ok && r.data.rank).toBe(87);
    expect(appels).toHaveLength(1);
    expect(appels[0]!.url).toBe("http://api/api/jump/campagne/submit");
    expect(appels[0]!.url).not.toContain(ID);
    expect(appels[0]!.init.method).toBe("POST");
    expect(JSON.parse(String(appels[0]!.init.body))).toEqual({ niveau: "1-1", replay: "REPLAY", name: "Léa" });
    expect((appels[0]!.init.headers as Record<string, string>)["X-Player-Id"]).toBe(ID);
  });

  it("sans pseudo, le corps n'en porte pas", async () => {
    const appels = simuler(() => json({ accepted: true }));
    await envoyerPartie("http://api", ID, "3-2", "R", null);
    expect(JSON.parse(String(appels[0]!.init.body))).toEqual({ niveau: "3-2", replay: "R" });
  });

  it("lit le classement d'un niveau, avec ou sans identifiant", async () => {
    const appels = simuler(() => json({ niveau: "1-1", participants: 0, top: [], me: null }));
    await lireClassement("http://api", ID, "1-1");
    await lireClassement("http://api", null, "5-8", 3);
    expect(appels[0]!.url).toBe("http://api/api/jump/campagne/1-1/leaderboard?limit=10");
    expect((appels[0]!.init.headers as Record<string, string>)["X-Player-Id"]).toBe(ID);
    expect(appels[1]!.url).toBe("http://api/api/jump/campagne/5-8/leaderboard?limit=3");
    expect(appels[1]!.init.headers).toBeUndefined();
  });

  it("lit tes meilleurs temps", async () => {
    const appels = simuler(() => json({ niveaux: [{ niveau: "1-1", ticks: 4000, deaths: 1, medal: "silver" }] }));
    const r = await lireMesTemps("http://api", ID);
    expect(r.ok && r.data.niveaux[0]!.niveau).toBe("1-1");
    expect(appels[0]!.url).toBe("http://api/api/jump/campagne/me");
  });

  it("hors ligne ou refusé : une réponse d'échec, jamais une exception", async () => {
    vi.stubGlobal("fetch", async () => {
      throw new TypeError("réseau");
    });
    const hors = await envoyerPartie("http://api", ID, "1-1", "R", null);
    expect(hors.ok).toBe(false);
    expect(!hors.ok && hors.status).toBe(0);
    simuler(() => json({ error: "campaign_ghost_copy" }, 409));
    const copie = await envoyerPartie("http://api", ID, "1-1", "R", null);
    expect(!copie.ok && copie.code).toBe("campaign_ghost_copy");
    expect(!copie.ok && copie.status).toBe(409);
  });
});
