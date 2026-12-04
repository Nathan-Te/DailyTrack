// Lot CG0 — Échap ferme l'écran « Confidentialité » (`vie.ts`) **avant** que le jeu ne le lise (sinon il ouvrirait sa pause derrière l'écran). Ce module n'importe rien du jeu : `entree.ts` l'installe
// avant le jeu, sur la fenêtre, en capture ; l'écran est reconnu par sa place dans la page.
export function fermerLaVieSurEchap(fenetre: Window = window): void {
  fenetre.addEventListener(
    "keydown",
    (e) => {
      if (e.key !== "Escape") return;
      const ecran = fenetre.document.getElementById("cg-vie");
      if (!ecran || ecran.hidden) return;
      e.stopImmediatePropagation();
      e.preventDefault();
      fenetre.document.getElementById("cg-vie-fermer")?.click();
    },
    true,
  );
}
