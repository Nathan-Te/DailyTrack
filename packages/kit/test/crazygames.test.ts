import { describe, expect, it, vi } from "vitest";
import {
  CODE_INVITE,
  MARGE_JETON_S,
  appareilSelonLeSdk,
  estTelephone,
  installerLeSilence,
  suivreLeSilence,
  expirationDuJeton,
  fetchCrazyGames,
  langueDuSdk,
  ouvrirCompte,
  ouvrirSdk,
  reprendreLeSon,
  surPremierGeste,
  type SdkCG,
  type UtilisateurCG,
} from "../src/crazygames";

// Lot CG0 — l'adaptateur du SDK de CrazyGames : langue, appareil, compte, jeton et `fetch` du jeu. Le SDK est un faux (aucun réseau, aucun navigateur).
const jetonExp = (exp: number): string => `${btoa("{}")}.${btoa(JSON.stringify({ exp })).replace(/=+$/, "")}.sig`;

function faux(o: { utilisateur?: UtilisateurCG | null; locale?: string; appareil?: string; compte?: boolean } = {}) {
  const ecouteurs: Array<(u: UtilisateurCG | null) => void> = [];
  let courant = o.utilisateur ?? null;
  let n = 0;
  const sdk: SdkCG = {
    init: async () => {},
    environment: "crazygames",
    game: { loadingStart() {}, loadingStop() {}, gameplayStart() {}, gameplayStop() {} },
    user: {
      isUserAccountAvailable: o.compte ?? true,
      systemInfo: { locale: o.locale, device: o.appareil ? { type: o.appareil } : undefined },
      getUser: async () => courant,
      getUserToken: async () => jetonExp(2_000_000_000 + n++),
      showAuthPrompt: async () => {
        courant = { username: "Zoe" };
        for (const f of ecouteurs) f(courant);
        return courant;
      },
      addAuthListener: (f) => void ecouteurs.push(f),
      removeAuthListener: () => {},
    },
  };
  return sdk;
}

describe("langue et appareil selon le SDK", () => {
  it("l'anglais est la langue par défaut ; le français seulement si CrazyGames le dit", () => {
    expect(langueDuSdk(null)).toBe("en");
    expect(langueDuSdk(faux())).toBe("en");
    expect(langueDuSdk(faux({ locale: "en-US" }))).toBe("en");
    expect(langueDuSdk(faux({ locale: "fr-FR" }))).toBe("fr");
    expect(langueDuSdk(faux({ locale: "fr" }))).toBe("fr");
    expect(langueDuSdk(faux({ locale: "fro" }))).toBe("en");
  });
  it("un téléphone est ce que le SDK dit, jamais le tactile", () => {
    expect(estTelephone(null)).toBeNull();
    expect(estTelephone(faux())).toBeNull();
    expect(estTelephone(faux({ appareil: "desktop" }))).toBe(false);
    expect(estTelephone(faux({ appareil: "mobile" }))).toBe(true);
    expect(estTelephone(faux({ appareil: "tablet" }))).toBe(true);
  });
  it("matchMedia répond selon le SDK pour (pointer: coarse) seulement", () => {
    const reel = (q: string) => ({ matches: q === "(prefers-reduced-motion: reduce)", media: q, addEventListener() {} }) as unknown as MediaQueryList;
    const f = { matchMedia: reel };
    appareilSelonLeSdk(true, f);
    expect(f.matchMedia("(pointer: coarse)").matches).toBe(true);
    expect(f.matchMedia("( pointer:coarse )").matches).toBe(true);
    expect(f.matchMedia("(prefers-reduced-motion: reduce)").matches).toBe(true);
    expect(f.matchMedia("(pointer: fine)").matches).toBe(false);
    const g = { matchMedia: reel };
    appareilSelonLeSdk(false, g);
    expect(g.matchMedia("(pointer: coarse)").matches).toBe(false);
    const h = { matchMedia: reel };
    appareilSelonLeSdk(null, h);
    expect(h.matchMedia).toBe(reel);
  });
  it("le premier geste appelle `reprendre` une fois puis se retire", () => {
    const cibles = new Map<string, () => void>();
    const doc = {
      addEventListener: (e: string, f: () => void) => void cibles.set(e, f),
      removeEventListener: (e: string) => void cibles.delete(e),
    };
    const reprendre = vi.fn();
    surPremierGeste(reprendre, doc as never);
    cibles.get("keydown")!();
    expect(reprendre).toHaveBeenCalledTimes(1);
    expect(cibles.size).toBe(0);
  });
});

describe("le son", () => {
  it("reprend les contextes suspendus au premier geste et au retour de l'onglet, sans en ouvrir", () => {
    const resume = vi.fn(async () => {});
    class Base {
      state = "suspended";
      resume = resume;
      createGain() {
        return "gain";
      }
    }
    const rappels = new Map<string, () => void>();
    const document = {
      visibilityState: "visible",
      addEventListener: (e: string, f: () => void) => void rappels.set(e, f),
      removeEventListener: (e: string) => void rappels.delete(e),
    };
    reprendreLeSon({ BaseAudioContext: Base, document } as never);
    const ctx = new Base();
    expect(ctx.createGain()).toBe("gain"); // le jeu se sert de son contexte comme avant
    expect(resume).not.toHaveBeenCalled();
    rappels.get("pointerdown")!();
    expect(resume).toHaveBeenCalledTimes(1);
    rappels.get("visibilitychange")!();
    expect(resume).toHaveBeenCalledTimes(2);
    ctx.state = "running";
    rappels.get("visibilitychange")!();
    expect(resume).toHaveBeenCalledTimes(2);
    reprendreLeSon({ document } as never); // sans Web Audio : rien ne casse
  });
});

describe("le silence de la plateforme (lot CG1)", () => {
  /** Un `BaseAudioContext` factice : `destination` réelle, `createGain` qui rend un gain branchable. */
  function fauxAudio() {
    class Base {
      branches: unknown[] = [];
      get destination(): unknown {
        return "reelle";
      }
      createGain() {
        const g = { gain: { value: 1 }, connect: (n: unknown) => void this.branches.push(n) };
        return g;
      }
    }
    return Base;
  }

  it("rend un gain maître à la place de `destination`, branché sur la vraie, et le coupe ou le rend", () => {
    const Base = fauxAudio();
    const muet = installerLeSilence({ BaseAudioContext: Base });
    const a = new Base();
    const d = a.destination as { gain: { value: number } };
    expect(d.gain.value).toBe(1);
    expect(a.branches).toEqual(["reelle"]); // le maître est branché sur la vraie sortie
    expect(a.destination).toBe(d); // toujours le même objet
    muet(true);
    expect(d.gain.value).toBe(0);
    const b = new Base(); // un contexte ouvert plus tard naît muet
    expect((b.destination as { gain: { value: number } }).gain.value).toBe(0);
    muet(false);
    expect(d.gain.value).toBe(1);
    expect((b.destination as { gain: { value: number } }).gain.value).toBe(1);
  });

  it("sans Web Audio : rien ne casse", () => {
    expect(() => installerLeSilence({})(true)).not.toThrow();
  });

  it("suit `muteAudio` à l'ouverture et à chaque changement ; sans SDK, ne fait rien", () => {
    const appels: boolean[] = [];
    let ecouteur: ((r: { muteAudio?: boolean }) => void) | undefined;
    const sdk = { ...faux(), game: { loadingStart() {}, loadingStop() {}, gameplayStart() {}, gameplayStop() {}, settings: { muteAudio: true }, addSettingsChangeListener: (f: typeof ecouteur) => void (ecouteur = f) } } as unknown as SdkCG;
    suivreLeSilence(sdk, (m) => appels.push(m));
    expect(appels).toEqual([true]);
    ecouteur!({ muteAudio: false });
    ecouteur!({ muteAudio: true });
    expect(appels).toEqual([true, false, true]);
    const sans: boolean[] = [];
    suivreLeSilence(null, (m) => sans.push(m));
    suivreLeSilence({ ...faux() } as unknown as SdkCG, (m) => sans.push(m)); // ni réglage ni écouteur : un jeu non muet
    expect(sans).toEqual([false]);
  });
});

describe("ouvrir le SDK", () => {
  it("sans SDK, hors plateforme ou refusé : null, jamais d'exception", async () => {
    expect(await ouvrirSdk({ fenetre: { document: { createElement: () => ({ set onerror(f: () => void) { f(); } }), head: { append() {} } } } as never, delaiMs: 50 })).toBeNull();
    expect(await ouvrirSdk({ fenetre: { CrazyGames: { SDK: { ...faux(), environment: "disabled" } } } as never })).toBeNull();
    expect(await ouvrirSdk({ fenetre: { CrazyGames: { SDK: { ...faux(), init: async () => { throw new Error("non"); } } } } as never })).toBeNull();
    const sdk = faux();
    expect(await ouvrirSdk({ fenetre: { CrazyGames: { SDK: sdk } } as never })).toBe(sdk);
  });
});

describe("le compte", () => {
  it("expirationDuJeton lit exp sans vérifier, null si illisible", () => {
    expect(expirationDuJeton(jetonExp(1234))).toBe(1234);
    expect(expirationDuJeton("n'importe quoi")).toBeNull();
    expect(expirationDuJeton("a.b.c")).toBeNull();
  });
  it("un invité n'a ni utilisateur ni jeton ; sans compte possible, aucun bouton", async () => {
    const c = await ouvrirCompte(faux());
    expect(c.disponible()).toBe(true);
    expect(c.utilisateur()).toBeNull();
    expect(await c.jeton()).toBeNull();
    expect((await ouvrirCompte(faux({ compte: false }))).disponible()).toBe(false);
    expect((await ouvrirCompte(null)).disponible()).toBe(false);
  });
  it("un connecté a son pseudo et un jeton gardé jusqu'à 30 s de son expiration", async () => {
    let maintenant = 1_000_000_000_000;
    const sdk = faux({ utilisateur: { username: "Zoe" } });
    const spy = vi.spyOn(sdk.user, "getUserToken");
    const c = await ouvrirCompte(sdk, () => maintenant);
    expect(c.utilisateur()?.username).toBe("Zoe");
    const a = await c.jeton();
    expect(a).toBeTruthy();
    expect(await c.jeton()).toBe(a);
    expect(spy).toHaveBeenCalledTimes(1);
    maintenant = (2_000_000_000 - MARGE_JETON_S + 1) * 1000; // dans la marge : renouvelé
    expect(await c.jeton()).not.toBe(a);
    expect(spy).toHaveBeenCalledTimes(2);
    await c.jeton(true);
    expect(spy).toHaveBeenCalledTimes(3);
  });
  it("la connexion en cours de session prévient, une fois", async () => {
    const c = await ouvrirCompte(faux());
    const vu = vi.fn();
    c.surChangement(vu);
    const u = await c.connecter();
    expect(u?.username).toBe("Zoe");
    expect(vu).toHaveBeenCalledTimes(1);
    expect(c.utilisateur()?.username).toBe("Zoe");
    expect(await c.jeton()).toBeTruthy();
  });
});

describe("le fetch du jeu sur CrazyGames", () => {
  const BASE = "https://api.exemple.invalid";
  const ok = () => new Response("{}", { status: 200 });
  it("ajoute le jeton, retire X-Player-Id, ne touche pas les autres adresses", async () => {
    const reel = vi.fn(async (_u: unknown, _i?: RequestInit) => ok());
    const f = fetchCrazyGames(`${BASE}/`, await ouvrirCompte(faux({ utilisateur: { username: "Zoe" } })), reel as never);
    await f(`${BASE}/api/jump/me`, { headers: { "X-Player-Id": "abc", Accept: "application/json" } });
    const h = new Headers(reel.mock.calls[0]![1]!.headers);
    expect(h.get("Authorization")).toMatch(/^Bearer /);
    expect(h.has("X-Player-Id")).toBe(false);
    expect(h.get("Accept")).toBe("application/json");
    await f("https://autre.invalid/x", { headers: { "X-Player-Id": "abc" } });
    expect(reel.mock.calls[1]![1]).toEqual({ headers: { "X-Player-Id": "abc" } });
  });
  it("un invité lit sans jeton mais n'écrit pas : le refus du serveur, sans requête", async () => {
    const reel = vi.fn(async () => ok());
    const f = fetchCrazyGames(BASE, await ouvrirCompte(faux()), reel as never);
    expect((await f(`${BASE}/api/jump/day/2026-12-04/board`)).status).toBe(200);
    expect(new Headers((reel.mock.calls[0] as unknown as [string, RequestInit])[1].headers).has("Authorization")).toBe(false);
    const r = await f(`${BASE}/api/jump/attempts`, { method: "POST", body: "{}" });
    expect(r.status).toBe(401);
    expect(await r.json()).toEqual({ error: CODE_INVITE });
    expect(reel).toHaveBeenCalledTimes(1);
  });
  it("un 401 d'un connecté : un seul nouvel essai avec un jeton neuf", async () => {
    const jetons: Array<string | null> = [];
    const reponses = [new Response("{}", { status: 401 }), ok()];
    const reel = vi.fn(async (_u: unknown, i?: RequestInit) => {
      jetons.push(new Headers(i?.headers).get("Authorization"));
      return reponses.shift()!;
    });
    const f = fetchCrazyGames(BASE, await ouvrirCompte(faux({ utilisateur: { username: "Zoe" } })), reel as never);
    expect((await f(`${BASE}/api/jump/me`)).status).toBe(200);
    expect(reel).toHaveBeenCalledTimes(2);
    expect(jetons[0]).not.toBe(jetons[1]);
    reel.mockReset();
    reel.mockImplementation(async () => new Response("{}", { status: 401 }));
    expect((await f(`${BASE}/api/jump/me`)).status).toBe(401);
    expect(reel).toHaveBeenCalledTimes(2);
  });
});
