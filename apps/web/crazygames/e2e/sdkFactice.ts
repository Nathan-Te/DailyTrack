import type { BrowserContext, Request, Route } from "@playwright/test";

// Lot TCG7 — un SDK de CrazyGames factice pour l'e2e du build de Daily Track. Le SDK est le script que le jeu charge depuis `sdk.crazygames.com` (intercepté) ; il garde le joueur connecté dans `sessionStorage`
// (une page rechargée retrouve son compte, comme sur la plateforme), note chaque appel dans `window.__cg`, et son module `data` est celui du compte : **`window.__cg.donnees`** (un objet), préchargé
// par `donnees` et lu par le test (« un autre appareil » : un autre contexte, préchargé avec ces données).
/** L'adresse du serveur du jeu que le zip porte (`CRAZYGAMES_API` quand la CI donne le zip de l'artefact, sinon l'adresse fictive du zip construit par `serveur.mjs`). */
export const API = process.env.CRAZYGAMES_API ?? "https://api-cg.invalid";

const SCRIPT = `(() => {
  const cle = "fake-cg-user";
  let ecouteurReglages = null;
  const appels = (window.__cg = { sdk: [], ecouteurs: [], donnees: Object.assign({}, window.__cgDonnees || {}), reglages: (r) => ecouteurReglages && ecouteurReglages(r) });
  const lu = () => JSON.parse(sessionStorage.getItem(cle) || "null");
  const jeton = () => "e30." + btoa(JSON.stringify({ exp: 4102444800, userId: (lu() && lu().userId) || "u1" })).replace(/=+$/, "") + ".signature";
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
    data: window.__cgSansData ? undefined : {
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
        const u = { username: "Zoe", profilePictureUrl: "", userId: window.__cgUserId || "u1" };
        sessionStorage.setItem(cle, JSON.stringify(u));
        for (const f of appels.ecouteurs) f(u);
        return u;
      },
      addAuthListener(f) { appels.ecouteurs.push(f); },
      removeAuthListener() {},
    },
  } };
})();`;

export interface OptionsSdk {
  connecte?: boolean;
  locale?: string;
  appareil?: string;
  muet?: boolean;
  /** Le compte (son `userId` dans le jeton) : deux comptes différents ne partagent rien. */
  compte?: string;
  /** Ce que le module `data` contient déjà (la sauvegarde du compte, vue d'un autre appareil). */
  donnees?: Record<string, string>;
  /** Le module `data` n'existe pas (« Progress Save » non coché). */
  sansData?: boolean;
}

/** Branche le SDK factice : `connecte` pose un joueur déjà connecté ; `locale` et `appareil` sont ceux que le SDK annonce. */
export async function brancherSdk(context: BrowserContext, o: OptionsSdk = {}): Promise<void> {
  await context.addInitScript(
    (p) => {
      const w = window as unknown as { __cgLocale?: string; __cgDevice?: string; __cgMute?: boolean; __cgUserId?: string; __cgDonnees?: Record<string, string>; __cgSansData?: boolean };
      w.__cgLocale = p.locale;
      w.__cgDevice = p.appareil;
      w.__cgMute = p.muet;
      w.__cgUserId = p.compte;
      w.__cgSansData = p.sansData;
      // Les données du compte ne se rechargent qu'une fois par contexte : une page rechargée garde ce que le jeu y a écrit (sessionStorage), comme le nuage de CrazyGames.
      const memo = sessionStorage.getItem("fake-cg-data");
      w.__cgDonnees = memo ? (JSON.parse(memo) as Record<string, string>) : p.donnees;
      if (p.connecte && !sessionStorage.getItem("fake-cg-user")) sessionStorage.setItem("fake-cg-user", JSON.stringify({ username: "Zoe", profilePictureUrl: "", userId: p.compte }));
      addEventListener("pagehide", () => sessionStorage.setItem("fake-cg-data", JSON.stringify((window as unknown as { __cg: { donnees: unknown } }).__cg.donnees)));
    },
    { connecte: o.connecte ?? false, locale: o.locale ?? "en-US", appareil: o.appareil ?? "desktop", muet: o.muet ?? false, compte: o.compte ?? "u1", donnees: o.donnees ?? {}, sansData: o.sansData ?? false },
  );
  await context.route("https://sdk.crazygames.com/**", (r) => r.fulfill({ contentType: "text/javascript", body: SCRIPT }));
}

const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "GET,POST,OPTIONS" };

export interface JournalApi {
  requetes: { methode: string; chemin: string; autorisation: string | null; joueur: string | null }[];
}

/**
 * Le serveur du jeu, factice : il note chaque requête (méthode, chemin, jeton du compte, identifiant du jeu) et répond comme le service CrazyGames de Track —
 * un envoi sans jeton est refusé (`cg_token_invalid`), les lectures n'ont encore rien à dire (classements vides), le reste n'existe pas (404).
 */
export async function brancherApi(context: BrowserContext): Promise<JournalApi> {
  const journal: JournalApi = { requetes: [] };
  const json = (route: Route, status: number, corps: unknown) => route.fulfill({ status, contentType: "application/json", headers: CORS, body: JSON.stringify(corps) });
  await context.route(`${API}/**`, async (route) => {
    const q: Request = route.request();
    if (q.method() === "OPTIONS") return route.fulfill({ status: 204, headers: CORS });
    const chemin = new URL(q.url()).pathname;
    const h = q.headers();
    journal.requetes.push({ methode: q.method(), chemin, autorisation: h["authorization"] ?? null, joueur: h["x-player-id"] ?? null });
    if (q.method() === "POST" && !h["authorization"]) return json(route, 401, { error: "cg_token_invalid" });
    return json(route, 404, { error: "not_found" });
  });
  return journal;
}
