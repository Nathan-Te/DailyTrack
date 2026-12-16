import type { BrowserContext, Request, Route } from "@playwright/test";

// Lot CG0 — un SDK de CrazyGames factice et un serveur du jeu fictif, pour l'e2e du build. Le SDK est le script que le jeu charge depuis `sdk.crazygames.com` (intercepté) ; il garde le joueur
// connecté dans `sessionStorage` (une page rechargée retrouve son compte, comme sur la plateforme) et note chaque appel dans `window.__cg`.
/** L'adresse du serveur du jeu que le zip porte (`CRAZYGAMES_API` quand la CI donne le zip de l'artefact, sinon l'adresse fictive du zip construit par `serveur.mjs`). */
export const API = process.env.CRAZYGAMES_API ?? "https://api-cg.invalid";

export interface Appels {
  sdk: string[];
}

const SCRIPT = `(() => {
  const cle = "fake-cg-user";
  let ecouteurReglages = null;
  const appels = (window.__cg = { sdk: [], ecouteurs: [], donnees: Object.assign({}, window.__cgDonnees || {}), reglages: (r) => ecouteurReglages && ecouteurReglages(r) });
  const lu = () => JSON.parse(sessionStorage.getItem(cle) || "null");
  const jeton = () => "e30." + btoa(JSON.stringify({ exp: 4102444800, userId: "u1" })).replace(/=+$/, "") + ".signature";
  window.CrazyGames = { SDK: {
    environment: "crazygames",
    init: async () => { appels.sdk.push("init"); },
    game: {
      loadingStart() { appels.sdk.push("loadingStart"); }, loadingStop() { appels.sdk.push("loadingStop"); },
      gameplayStart() { appels.sdk.push("gameplayStart"); }, gameplayStop() { appels.sdk.push("gameplayStop"); },
      happytime() { appels.sdk.push("happytime"); },
      settings: { muteAudio: !!window.__cgMute },
      addSettingsChangeListener(f) { ecouteurReglages = f; },
    },
    // Lot JCG6 : le module « data » (la sauvegarde du compte : la progression de la campagne) ; window.__cg.donnees est ce qu'il contient.
    data: {
      getItem(k) { return Object.prototype.hasOwnProperty.call(appels.donnees, k) ? appels.donnees[k] : null; },
      setItem(k, v) { appels.donnees[k] = String(v); appels.sdk.push("data.setItem"); },
      removeItem(k) { delete appels.donnees[k]; },
    },
    user: {
      isUserAccountAvailable: true,
      systemInfo: { locale: window.__cgLocale || "en-US", device: { type: window.__cgDevice || "desktop" } },
      getUser: async () => lu(),
      getUserToken: async () => jeton(),
      showAuthPrompt: async () => {
        appels.sdk.push("showAuthPrompt");
        const u = { username: "Zoe", profilePictureUrl: "" };
        sessionStorage.setItem(cle, JSON.stringify(u));
        for (const f of appels.ecouteurs) f(u);
        return u;
      },
      addAuthListener(f) { appels.ecouteurs.push(f); },
      removeAuthListener() {},
    },
  } };
})();`;

/** Branche le SDK factice : `connecte` pose un joueur déjà connecté ; `locale` et `appareil` sont ceux que le SDK annonce. */
export async function brancherSdk(context: BrowserContext, o: { connecte?: boolean; locale?: string; appareil?: string; muet?: boolean; donnees?: Record<string, string> } = {}): Promise<void> {
  await context.addInitScript(
    ({ connecte, locale, appareil, muet, donnees }) => {
      const w = window as unknown as { __cgLocale?: string; __cgDevice?: string; __cgMute?: boolean; __cgDonnees?: Record<string, string> };
      w.__cgDonnees = donnees;
      w.__cgLocale = locale;
      w.__cgDevice = appareil;
      w.__cgMute = muet;
      if (connecte && !sessionStorage.getItem("fake-cg-user")) sessionStorage.setItem("fake-cg-user", JSON.stringify({ username: "Zoe", profilePictureUrl: "" }));
    },
    { connecte: o.connecte ?? false, locale: o.locale ?? "en-US", appareil: o.appareil ?? "desktop", muet: o.muet ?? false, donnees: o.donnees ?? {} },
  );
  await context.route("https://sdk.crazygames.com/**", (r) => r.fulfill({ contentType: "text/javascript", body: SCRIPT }));
}

export interface JournalApi {
  requetes: Array<{ methode: string; chemin: string; autorisation: string | null; joueur: string | null }>;
}

const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "authorization, content-type, x-player-id", "access-control-allow-methods": "GET, POST, OPTIONS", vary: "Authorization" };

/** Le serveur du jeu fictif : refuse sans jeton (comme le vrai : `cg_token_invalid`), accepte un envoi avec jeton et rend un classement où le joueur est premier. */
export async function brancherApi(context: BrowserContext, ticksDe: () => number): Promise<JournalApi> {
  const journal: JournalApi = { requetes: [] };
  let envoye: { ticks: number; date: string; levelId: string } | null = null; // le classement du jour : vide jusqu'à l'envoi, puis le joueur y est premier
  const json = (route: Route, status: number, corps: unknown) => route.fulfill({ status, contentType: "application/json", headers: CORS, body: JSON.stringify(corps) });
  await context.route(`${API}/**`, async (route) => {
    const q: Request = route.request();
    if (q.method() === "OPTIONS") return route.fulfill({ status: 204, headers: CORS });
    const chemin = new URL(q.url()).pathname;
    const h = q.headers();
    journal.requetes.push({ methode: q.method(), chemin, autorisation: h["authorization"] ?? null, joueur: h["x-player-id"] ?? null });
    if (q.method() === "POST" && !h["authorization"]) return json(route, 401, { error: "cg_token_invalid" });
    if (chemin === "/api/jump/submit") {
      const corps = q.postDataJSON() as { date: string; levelId: string };
      const ticks = ticksDe();
      envoye = { ticks, date: corps.date, levelId: corps.levelId };
      const moi = { rank: 1, name: "Zoe", ticks, deaths: 0, medal: null as null, ref: "0123456789ab" };
      return json(route, 200, {
        accepted: true, date: corps.date, levelId: corps.levelId, ticks, deaths: 0, improved: true, bestTicks: ticks, bestDeaths: 0, medal: null, rank: 1, participants: 1,
        board: { date: corps.date, open: true, participants: 1, levelId: corps.levelId, top: [moi], me: moi },
      });
    }
    const jour = /^\/api\/jump\/day\/([^/]+)\/bundle$/.exec(chemin);
    if (jour) {
      // La lecture regroupée du jour (le jeu la relit à l'arrivée) : le même classement que la réponse de l'envoi, pour que l'écran ne dépende pas de l'ordre des deux.
      const date = jour[1]!;
      const moi = envoye ? { rank: 1, name: "Zoe", ticks: envoye.ticks, deaths: 0, medal: null as null, ref: "0123456789ab" } : null;
      return json(route, 200, {
        date, open: true,
        board: { date, open: true, participants: moi ? 1 : 0, levelId: envoye?.levelId ?? null, top: moi ? [moi] : [], me: moi },
        ghost: null,
        deaths: { date, levelId: envoye?.levelId ?? null, open: true, players: 0, deaths: 0, tiles: [] },
      });
    }
    if (chemin === "/api/jump/lives") return json(route, 200, { accepted: 0, received: 0, duplicates: 0, invalid: 0, notDeath: 0, overCap: 0, dayCount: 0, cap: 30, results: [], message: "" });
    return json(route, 404, { error: "not_found" });
  });
  return journal;
}
