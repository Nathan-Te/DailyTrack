import type { SdkCG, UtilisateurCG } from "./sdk";

// Lot CG0 — le compte CrazyGames du joueur : qui est connecté, son jeton (celui que le serveur vérifie : `apps/api/src/crazygames.ts`), et les changements de connexion.

export interface CompteCG {
  /** Le joueur connecté (pseudo, photo), `null` : invité. */
  utilisateur(): UtilisateurCG | null;
  /** Le jeton du joueur connecté (gardé jusqu'à ses dernières secondes), `null` : invité ou refusé. */
  jeton(forcer?: boolean): Promise<string | null>;
  /** Ouvre la fenêtre de connexion de CrazyGames ; rend le joueur connecté ou `null`. */
  connecter(): Promise<UtilisateurCG | null>;
  /** Appelé quand le joueur se connecte, se déconnecte ou change de compte ; rend de quoi se désabonner. */
  surChangement(fn: (u: UtilisateurCG | null) => void): () => void;
  /** Le compte est-il possible ici (sinon, jamais de bouton « Se connecter ») ? */
  disponible(): boolean;
}

/** L'expiration (`exp`, secondes) d'un jeton JWT, sans vérifier sa signature (le serveur la vérifie) : `null` si illisible. */
export function expirationDuJeton(jeton: string): number | null {
  try {
    const corps = jeton.split(".")[1] ?? "";
    const json = atob(corps.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(corps.length / 4) * 4, "="));
    const exp = (JSON.parse(json) as { exp?: unknown }).exp;
    return typeof exp === "number" ? exp : null;
  } catch {
    return null;
  }
}

/** Marge avant l'expiration au-delà de laquelle le jeton est redemandé (s). */
export const MARGE_JETON_S = 30;

export async function ouvrirCompte(sdk: SdkCG | null, maintenantMs: () => number = Date.now): Promise<CompteCG> {
  let utilisateur: UtilisateurCG | null = null;
  let gardé: { jeton: string; exp: number } | null = null;
  const ecouteurs = new Set<(u: UtilisateurCG | null) => void>();
  const disponible = (): boolean => !!sdk && sdk.user.isUserAccountAvailable === true;
  if (disponible()) {
    try {
      utilisateur = (await sdk!.user.getUser()) ?? null;
    } catch {
      utilisateur = null;
    }
    sdk!.user.addAuthListener((u) => {
      utilisateur = u ?? null;
      gardé = null;
      for (const f of [...ecouteurs]) f(utilisateur);
    });
  }
  return {
    utilisateur: () => utilisateur,
    disponible,
    async jeton(forcer = false) {
      if (!disponible() || utilisateur === null) return null;
      if (!forcer && gardé && gardé.exp - MARGE_JETON_S > maintenantMs() / 1000) return gardé.jeton;
      try {
        const jeton = await sdk!.user.getUserToken({ signingKeyType: "IN_GAME_AUTH" });
        gardé = { jeton, exp: expirationDuJeton(jeton) ?? maintenantMs() / 1000 + 60 };
        return jeton;
      } catch {
        gardé = null;
        return null;
      }
    },
    async connecter() {
      if (!disponible()) return null;
      try {
        const u = (await sdk!.user.showAuthPrompt()) ?? null;
        if (u !== null && utilisateur === null) {
          utilisateur = u;
          gardé = null;
          for (const f of [...ecouteurs]) f(u);
        }
        return u;
      } catch {
        return null;
      }
    },
    surChangement(fn) {
      ecouteurs.add(fn);
      return () => void ecouteurs.delete(fn);
    },
  };
}
