// Lot CG0 (plateforme) — l'adaptateur du SDK HTML5 v3 de CrazyGames, **le seul endroit du dépôt qui parle à ce SDK**. Un jeu publié sur CrazyGames le réutilise (`@cdj/kit/crazygames`) ;
// **le code CrazyGames n'entre jamais dans la construction de Du Jour** : seuls les points d'entrée des builds `crazygames` l'importent (docs/regles/racine/crazygames.md).
//
// Ce que fait ce module : charger le script du SDK, l'initialiser, rendre `null` quand le jeu n'est pas sur CrazyGames (ouvert hors de la plateforme, SDK absent, bloqué ou refusé : le jeu
// se joue alors en invité, sans compte). Aucune dépendance au reste du dépôt.

/** Le script du SDK (CrazyGames impose son adresse : le jeu le charge depuis leur serveur). */
export const URL_SDK = "https://sdk.crazygames.com/crazygames-sdk-v3.js";
/** Au bout de ce délai (ms) sans SDK, le jeu démarre en invité. */
export const DELAI_SDK_MS = 8000;

export interface UtilisateurCG {
  username: string;
  profilePictureUrl?: string;
}

export interface SdkCG {
  init(): Promise<void>;
  /** `crazygames` (sur la plateforme), `local` (essai en local) ou `disabled` (ailleurs : aucun appel ne fait rien). */
  environment?: string;
  game: {
    loadingStart(): void;
    loadingStop(): void;
    gameplayStart(): void;
    gameplayStop(): void;
    /** La plateforme fait la fête (confettis) : à n'appeler que pour un vrai exploit, avec parcimonie. */
    happytime?(): void;
    /** Réglages de la plateforme : `muteAudio` = le jeu coupe tout son (il passe avant les réglages du jeu). */
    settings?: { muteAudio?: boolean; disableChat?: boolean };
    addSettingsChangeListener?(fn: (reglages: { muteAudio?: boolean; disableChat?: boolean }) => void): void;
    removeSettingsChangeListener?(fn: (reglages: { muteAudio?: boolean; disableChat?: boolean }) => void): void;
  };
  /** Le module de sauvegarde du compte (lot TCG7) : même interface que `localStorage` ; **absent ou désactivé** (« Progress Save » non coché) : ses méthodes lèvent `dataModuleDisabled`. */
  data?: { getItem(cle: string): string | null; setItem(cle: string, valeur: string): void; removeItem(cle: string): void };
  user: {
    isUserAccountAvailable: boolean;
    systemInfo?: { countryCode?: string; locale?: string; device?: { type?: string } };
    getUser(): Promise<UtilisateurCG | null>;
    getUserToken(o: { signingKeyType: "IN_GAME_AUTH" }): Promise<string>;
    showAuthPrompt(): Promise<UtilisateurCG | null>;
    addAuthListener(fn: (u: UtilisateurCG | null) => void): void;
    removeAuthListener(fn: (u: UtilisateurCG | null) => void): void;
  };
}

interface Fenetre {
  CrazyGames?: { SDK?: SdkCG };
}

function chargerScript(url: string, doc: Document, delaiMs: number): Promise<void> {
  return new Promise((ok, ko) => {
    const s = doc.createElement("script");
    const minuteur = setTimeout(() => ko(new Error("sdk_delai")), delaiMs);
    s.src = url;
    s.async = true;
    s.onload = () => {
      clearTimeout(minuteur);
      ok();
    };
    s.onerror = () => {
      clearTimeout(minuteur);
      ko(new Error("sdk_script"));
    };
    doc.head.append(s);
  });
}

/** Le SDK initialisé, ou `null` (jamais d'exception : un jeu sans SDK reste jouable). */
export async function ouvrirSdk(o: { url?: string; delaiMs?: number; fenetre?: Window & Fenetre } = {}): Promise<SdkCG | null> {
  const w = (o.fenetre ?? (typeof window === "undefined" ? undefined : (window as Window & Fenetre)))!;
  if (!w) return null;
  const delai = o.delaiMs ?? DELAI_SDK_MS;
  try {
    if (!w.CrazyGames?.SDK) await chargerScript(o.url ?? URL_SDK, w.document, delai);
    const sdk = w.CrazyGames?.SDK;
    if (!sdk) return null;
    await Promise.race([sdk.init(), new Promise<never>((_, ko) => setTimeout(() => ko(new Error("sdk_delai")), delai))]);
    return sdk.environment === "disabled" ? null : sdk;
  } catch {
    return null;
  }
}

/** « fr » si la langue de CrazyGames est le français, « en » sinon (l'anglais est la langue par défaut). */
export function langueDuSdk(sdk: SdkCG | null): "fr" | "en" {
  const l = sdk?.user.systemInfo?.locale ?? "";
  return /^fr\b/i.test(l) ? "fr" : "en";
}

/** Un téléphone ou une tablette, **selon CrazyGames** (jamais d'après le tactile : un portable à écran tactile reste un ordinateur). Hors SDK : `null` (le jeu décide lui-même). */
export function estTelephone(sdk: SdkCG | null): boolean | null {
  const type = sdk?.user.systemInfo?.device?.type;
  if (type === undefined) return null;
  return type === "mobile" || type === "tablet";
}

/** Un « geste » du joueur reprend le son (les navigateurs l'interdisent avant) : appelle `reprendre` au premier clic, toucher ou touche, puis se retire. */
export function surPremierGeste(reprendre: () => void, cible: Pick<Document, "addEventListener" | "removeEventListener"> = document): () => void {
  const evenements = ["pointerdown", "touchstart", "keydown", "mousedown"] as const;
  const fait = (): void => {
    for (const e of evenements) cible.removeEventListener(e, fait, true);
    reprendre();
  };
  for (const e of evenements) cible.addEventListener(e, fait, true);
  return () => {
    for (const e of evenements) cible.removeEventListener(e, fait, true);
  };
}

/**
 * Le jeu choisit l'interface tactile d'après `(pointer: coarse)` : sur CrazyGames, c'est le SDK qui dit si l'appareil est un téléphone ou une tablette. `matchMedia` répond donc selon le SDK pour
 * cette seule requête (les autres restent celles du navigateur). `telephone === null` (pas de SDK) : le navigateur décide, comme partout.
 */
export function appareilSelonLeSdk(telephone: boolean | null, fenetre: Pick<Window, "matchMedia"> = window): void {
  if (telephone === null || typeof fenetre.matchMedia !== "function") return;
  const reel = fenetre.matchMedia.bind(fenetre);
  fenetre.matchMedia = (requete: string): MediaQueryList => {
    const mql = reel(requete);
    if (!/^\s*\(\s*pointer\s*:\s*coarse\s*\)\s*$/.test(requete)) return mql;
    return new Proxy(mql, {
      get(cible, cle) {
        if (cle === "matches") return telephone;
        const v = Reflect.get(cible, cle, cible) as unknown;
        return typeof v === "function" ? (v as (...a: unknown[]) => unknown).bind(cible) : v;
      },
    });
  };
}

/** Les méthodes par lesquelles un contexte audio sert : la première qu'on appelle le fait connaître (le jeu ouvre ses contextes lui-même, par `ouvrirContexteAudio` : on n'en ouvre aucun ici). */
const METHODES_DE_SON = ["createGain", "createBufferSource", "createOscillator", "decodeAudioData"] as const;

/**
 * Le son : les navigateurs suspendent un contexte audio créé avant le premier geste du joueur (et la plateforme peut le suspendre pendant une publicité). Chaque contexte que le jeu utilise est
 * suivi ; au premier clic, toucher ou touche, puis au retour de l'onglet, ceux qui dorment reprennent. Le jeu n'est pas modifié, et **aucun contexte n'est ouvert ici** : le suivi passe par
 * le prototype de `BaseAudioContext` (la règle du son des jeux, `packages/core/test/sonMelange.test.ts`, veut qu'un contexte s'ouvre par `ouvrirContexteAudio` seulement).
 */
export function reprendreLeSon(fenetre: Pick<Window, "document"> & { BaseAudioContext?: unknown } = window): void {
  const proto = (fenetre.BaseAudioContext as { prototype?: Record<string, unknown> } | undefined)?.prototype;
  if (!proto) return;
  const contextes = new Set<{ state: string; resume(): Promise<void> }>();
  for (const nom of METHODES_DE_SON) {
    const origine = proto[nom];
    if (typeof origine !== "function") continue;
    proto[nom] = function (this: { state: string; resume(): Promise<void> }, ...args: unknown[]): unknown {
      contextes.add(this);
      return (origine as (...a: unknown[]) => unknown).apply(this, args);
    };
  }
  const reprendre = (): void => {
    for (const c of contextes) if (c.state === "suspended") void c.resume().catch(() => {});
  };
  surPremierGeste(reprendre, fenetre.document);
  fenetre.document.addEventListener("visibilitychange", () => {
    if (fenetre.document.visibilityState === "visible") reprendre();
  });
}

/**
 * Le réglage `muteAudio` de CrazyGames passe **avant** les réglages du jeu (leur documentation : un interrupteur « son » du jeu ne doit jamais le rallumer). Le jeu n'est pas modifié : chaque
 * contexte audio reçoit un **gain maître** que son `destination` rend à sa place (tout ce que le jeu branche sur `destination` passe par lui : musique, effets, couche) ; `muet(true)` le met à 0,
 * `muet(false)` le rend. Le gain tient pour les contextes ouverts plus tard comme pour ceux d'avant. À installer **avant** que le jeu n'ouvre son premier contexte. Rien n'est ouvert ici.
 */
export function installerLeSilence(fenetre: { BaseAudioContext?: unknown } = window): (muet: boolean) => void {
  const proto = (fenetre.BaseAudioContext as { prototype?: object } | undefined)?.prototype;
  const origine = proto ? Object.getOwnPropertyDescriptor(proto, "destination") : undefined;
  if (!proto || !origine?.get) return () => {};
  const lire = origine.get;
  let muet = false;
  const maitres = new WeakMap<object, { gain: { value: number } }>();
  const tous = new Set<{ gain: { value: number } }>();
  Object.defineProperty(proto, "destination", {
    configurable: true,
    enumerable: origine.enumerable ?? true,
    get(this: { createGain(): { gain: { value: number }; connect(n: unknown): void } }) {
      let g = maitres.get(this);
      if (!g) {
        const maitre = this.createGain();
        maitre.gain.value = muet ? 0 : 1;
        maitre.connect(lire.call(this));
        g = maitre;
        maitres.set(this, g);
        tous.add(g);
      }
      return g;
    },
  });
  return (m: boolean): void => {
    muet = m;
    for (const g of tous) g.gain.value = m ? 0 : 1;
  };
}

/** Suit `muteAudio` : à l'ouverture du jeu, puis à chaque changement annoncé par la plateforme. Sans SDK (ou sans ce réglage) : le jeu garde ses propres réglages. */
export function suivreLeSilence(sdk: SdkCG | null, muet: (m: boolean) => void): void {
  const jeu = sdk?.game;
  if (!jeu) return;
  muet(jeu.settings?.muteAudio === true);
  jeu.addSettingsChangeListener?.((r) => muet(r?.muteAudio === true));
}
