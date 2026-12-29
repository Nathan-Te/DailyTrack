// Lot U7 — l'illustration d'une carte de l'accueil : celle du **thème du jour** si elle existe, sinon celle du jeu. Les fichiers sont dans `apps/portail/illustrations/`, nommés
// `<jeu>-<largeur>.webp` (le jeu) ou `<jeu>.<thème>-<largeur>.webp` (un thème ; aucune pour l'instant), en deux largeurs. Un jeu sans fichier montre son `illustration.svg` (fiche, lot K5).
// Pour en ajouter : déposer les fichiers, rien d'autre.

/** Lot DA8 : les jeux dont l'illustration est foncée. Sur une petite carte, le texte passe en clair sur le voile des grandes cartes (`carte--sombre`, `accueil.css`) : le texte foncé des autres ne s'y lirait pas. */
export const ILLUSTRATIONS_FONCEES: readonly string[] = ["gravity"];

export interface Illustration {
  src: string;
  srcset: string;
  /** La plus grande largeur disponible, pour les attributs `width` / `height` (la place est réservée par la carte). */
  largeur: number;
}

/** `adresses` : nom de fichier sans extension → adresse servie. Fonction pure (testée). */
export function choisirIllustration(adresses: Readonly<Record<string, string>>, jeu: string, theme: string | null): Illustration | null {
  for (const base of theme ? [`${jeu}.${theme}`, jeu] : [jeu]) {
    const tailles = Object.entries(adresses)
      .filter(([nom]) => nom.slice(0, nom.lastIndexOf("-")) === base)
      .map(([nom, url]) => ({ url, largeur: Number(nom.slice(nom.lastIndexOf("-") + 1)) }))
      .filter((v) => v.largeur > 0)
      .sort((a, b) => a.largeur - b.largeur);
    if (tailles.length > 0) return { src: tailles[0]!.url, srcset: tailles.map((v) => `${v.url} ${v.largeur}w`).join(", "), largeur: tailles.at(-1)!.largeur };
  }
  return null;
}
