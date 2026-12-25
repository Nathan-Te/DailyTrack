// Lot PDJ1 — **le parcours de Daily Track** sur Du Jour (tutoriel au premier passage, menu à grandes tuiles, campagne de 50 circuits, Garage enrichi). Lot VP1 (décision de Nathan, 25/12) :
// **en production aussi**. L'adresse ne peut que le couper (`?parcours=0`, ou `?prod` aux essais, qui rend l'ancien accueil). Le build CrazyGames a ses propres options (`VITE_MENU_PRINCIPAL`…).
// Règle : `docs/track/parcours-du-jour-lot-pdj1.md` ; test : `test/parcours.test.ts`.
// Fichier minuscule du premier chargement : le reste du parcours (textes, joueur nouveau, copie de la campagne) est dans `menu/parcoursDuJour.ts`, chargé seulement sous l'option.
export function parcoursDailyTrack(search: string, menuCrazyGames: string | undefined = import.meta.env.VITE_MENU_PRINCIPAL as string | undefined): boolean {
  const p = new URLSearchParams(search);
  return menuCrazyGames !== "1" && !p.has("prod") && p.get("parcours") !== "0";
}
