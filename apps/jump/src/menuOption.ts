// Lot JCG5 — **l'option `menuPrincipal`** : le menu principal de Daily Jump (grandes tuiles, le personnage qui saute au toucher) à la place de l'accueil.
// Même règle que `parcoursDailyTrack` de Track (lot PDJ1, `apps/web/src/parcours.ts`) : une seule décision, un fichier minuscule du premier chargement ; **tout le reste du menu est dans `menu/course-menu.ts`**,
// chargé à la demande (`import()` de `main.ts`), jamais hors de l'option. Règle écrite dans `docs/jump/menu-lot-jcg5.md` ; test : `test/manette.test.ts` (bloc « lot JCG5 »).
//
// - **Build CrazyGames** (`VITE_MENU_PRINCIPAL=1`, posé par `vite.crazygames.config.ts`) : toujours — le menu est l'accueil du jeu, sur tous les écrans qui montraient l'accueil.
// - **Du Jour, hors production** (la recette, les aperçus de PR, le serveur de développement, les essais : `VITE_PRODUCTION` absent) : sur **la page nue du niveau du jour** (même définition que le tutoriel :
//   ni lien direct, ni `?debug`, ni `?api=`, ni `?theme=` : les tests et les outils ne sont jamais détournés), et partout où l'adresse le demande (`?menu`, `?menu&debug`…) ; `?menu=0` le coupe.
// - **La production de Du Jour** : jamais, et rien dans l'adresse n'y change cela (`?menu` n'y fait rien : comme tout ce qui est restreint, l'adresse ne peut que couper).
import type { UrlChoices } from "./urlOptions";

export type EntreesMenu = Pick<UrlChoices, "menu" | "daily" | "seed" | "solution" | "watchBest" | "watchFirst" | "carnageDemo" | "home" | "archives" | "debug" | "api" | "theme" | "tutoriel" | "campagneOuverte">;

/**
 * Le menu principal remplace-t-il l'accueil ? `crazygames` : le build CrazyGames (`VITE_MENU_PRINCIPAL=1`) ; `restreint` : la construction de production (`VITE_PRODUCTION=1`, `BUILD_RESTRICTED`).
 */
export function menuPrincipalJump(o: EntreesMenu, crazygames: boolean, restreint: boolean): boolean {
  if (crazygames) return true;
  if (restreint) return false;
  if (o.menu !== null) return o.menu;
  if (o.campagneOuverte) return true; // lot JCG6 : `?campagne` seul ouvre le menu sur son panneau ; un niveau de campagne (`?campagne=2-4`) n'a pas de menu : « Menu » y mène par l'adresse (`campagneMenuHref`)
  const nue = o.daily && o.seed === null && !o.solution && !o.watchBest && !o.watchFirst && !o.carnageDemo && !o.archives && !o.debug && o.api === null && o.theme === null && !o.tutoriel;
  return nue && o.home !== false;
}
