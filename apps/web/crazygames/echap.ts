// Lot TCG7 — **Échap n'est jamais une touche du jeu** : CrazyGames la réserve à la sortie du plein écran (leçon du refus de Daily Jump : une pause sur Échap fait fermer le plein écran *et* ouvrir la pause).
// Ce module, installé par `entree.ts` avant le jeu, sur la fenêtre et en capture, **retire Échap des événements clavier** avant que le jeu, ses fenêtres ou le socle ne les lisent ; le navigateur, lui, la garde
// (rien n'est annulé : le plein écran se ferme). La pause se met avec **P** (la touche de la pause) et le bouton ⏸ de la partie ; les fenêtres se ferment par leur bouton. Il n'importe rien du jeu.
export function ecarterEchap(fenetre: Window = window): void {
  const ecarter = (e: KeyboardEvent): void => {
    if (e.key === "Escape" || e.code === "Escape") e.stopImmediatePropagation();
  };
  for (const type of ["keydown", "keyup", "keypress"] as const) fenetre.addEventListener(type, ecarter, true);
}
