import type { Plugin } from "vite";

// Lot CG1b (plateforme) — le titre de l'accueil du build CrazyGames : « DAILY » plus petit au-dessus de « JUMP », dans la typographie de l'étiquette. Le nom vient du catalogue
// (`jeu.jump.titre`, surchargé par `neutraliser.ts`) ; le jeu de Du Jour n'est pas modifié : cette réécriture n'existe que dans la construction CrazyGames (comme `renommer`).
// Le premier mot du titre devient la ligne du dessus (`.accueil__titre-serie`), le reste la ligne du nom (`.accueil__titre-nom`) ; un espace reste entre les deux (lecteurs d'écran, `textContent`).
const CIBLE = "title.textContent = v.title;";
const REMPLACE = 'title.replaceChildren(...((m) => (m < 0 ? [v.title] : [el("span", { classe: "accueil__titre-serie", texte: v.title.slice(0, m) }), " ", el("span", { classe: "accueil__titre-nom", texte: v.title.slice(m + 1) })]))(v.title.indexOf(" ")));';

/** `home.ts` avec le titre en deux lignes ; **lève une erreur si l'ancre a bougé** (la construction s'arrête : le titre ne redevient jamais « JUMP » sans que personne le voie). */
export function titreEnDeuxLignes(source: string): string {
  if (source.split(CIBLE).length !== 2) throw new Error("CrazyGames : le titre de l'accueil (home.ts) a changé, adapter crazygames/titre.ts");
  return source.replace(CIBLE, REMPLACE);
}

export function titreDeLAccueil(): Plugin {
  return {
    name: "cg-titre-de-l-accueil",
    enforce: "pre",
    transform(code, id) {
      const chemin = id.split("?")[0]!.replace(/\\/g, "/");
      if (!chemin.endsWith("/apps/jump/src/home.ts")) return null;
      return { code: titreEnDeuxLignes(code), map: null };
    },
  };
}
