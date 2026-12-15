// Lot TCG10 — les 40 vignettes de la campagne : une image de chaque circuit du registre figé (`vignettes/<coupe>-<n>.webp`, faites par `npm run campagne:vignettes -w @cdj/web`, l'outil
// hors CI `outils/vignettes-campagne.mjs`). Ce module ne garde que les **adresses** (hachées par l'empaqueteur) : les images, elles, ne sont demandées qu'à l'affichage d'une carte ou du
// décor du panneau, jamais au premier chargement. Importé par le panneau de la campagne seulement (`menu/panneauCampagne.ts`, à la demande).
const ADRESSES = import.meta.glob("./vignettes/*.webp", { eager: true, query: "?url", import: "default" }) as Record<string, string>;

/** L'adresse de la vignette d'un circuit (`"3-3"`) ; `undefined` si elle manque (le test `vignettesCampagne.test.ts` garantit qu'il y en a une par circuit du registre). */
export const vignette = (place: string): string | undefined => ADRESSES[`./vignettes/${place}.webp`];

/** Demande les images au navigateur sans les afficher (le menu au repos : la coupe en cours d'abord) ; rien ne casse si une image n'arrive pas. */
export function prechargerVignettes(places: readonly string[]): void {
  for (const p of places) {
    const url = vignette(p);
    if (!url) continue;
    const img = new Image();
    img.decoding = "async";
    img.src = url;
  }
}
