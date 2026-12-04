import type { CompteCG } from "./compte";

// Lot CG0 — le `fetch` du jeu sur CrazyGames : les appels au serveur du jeu portent le jeton du compte (`Authorization: Bearer`), et un invité n'écrit pas.
// Le serveur (`apps/api/src/crazygames.ts`) ne lit ni `X-Player-Id` ni pseudo : il reconnaît le joueur par le jeton. Un invité qui voudrait écrire (envoyer un temps) reçoit tout de suite
// le refus que le serveur donnerait (`cg_token_invalid`), sans requête : le jeu l'affiche comme « connecte-toi pour entrer au classement ».

/** Le refus d'un envoi sans compte : le même corps et le même code que le serveur (`erreur.cg_token_invalid` du catalogue). */
export const CODE_INVITE = "cg_token_invalid";

const ECRITURES = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export function fetchCrazyGames(base: string, compte: CompteCG, reel: typeof fetch): typeof fetch {
  const racine = base.replace(/\/+$/, "");
  return async (entree, init) => {
    const url = typeof entree === "string" ? entree : entree instanceof URL ? entree.href : entree.url;
    if (!url.startsWith(`${racine}/`)) return reel(entree, init);
    const methode = (init?.method ?? (typeof entree === "object" && "method" in entree ? entree.method : "GET")).toUpperCase();
    const jeton = await compte.jeton();
    if (jeton === null && ECRITURES.has(methode)) {
      return new Response(JSON.stringify({ error: CODE_INVITE }), { status: 401, headers: { "Content-Type": "application/json" } });
    }
    const entetes = new Headers(init?.headers ?? (typeof entree === "object" && "headers" in entree ? entree.headers : undefined));
    entetes.delete("X-Player-Id");
    if (jeton !== null) entetes.set("Authorization", `Bearer ${jeton}`);
    let reponse = await reel(entree, { ...init, headers: entetes });
    if (reponse.status === 401 && jeton !== null) {
      // Jeton refusé (expiré entre-temps) : un seul nouvel essai, avec un jeton neuf.
      const neuf = await compte.jeton(true);
      if (neuf !== null && neuf !== jeton) {
        entetes.set("Authorization", `Bearer ${neuf}`);
        reponse = await reel(entree, { ...init, headers: entetes });
      }
    }
    return reponse;
  };
}
