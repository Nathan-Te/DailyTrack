import type { Catalogues } from "./i18n";

// Lot CG0 (plateforme) : les erreurs du **mode CrazyGames** du serveur (`apps/api/src/crazygames.ts`). **Un catalogue à part, que seule la construction CrazyGames d'un jeu charge** :
// aucun octet de plus pour les jeux publiés sur Du Jour. Parité et couverture des codes : packages/ui/test/catalogues.test.ts. Texte sans nom de plateforme du site.
const fr = {
  "erreur.cg_token_invalid": "Connexion CrazyGames expirée : reconnecte-toi.",
  "erreur.cg_wrong_game": "Ce compte CrazyGames ne peut pas jouer ici.",
} as const;

const en: Catalogues<typeof fr>["en"] = {
  "erreur.cg_token_invalid": "Your CrazyGames sign-in has expired. Please sign in again.",
  "erreur.cg_wrong_game": "This CrazyGames account can't be used here.",
};

export const CATALOGUE_CRAZYGAMES = { fr, en };
