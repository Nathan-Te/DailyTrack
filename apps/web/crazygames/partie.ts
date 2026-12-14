import type { SdkCG } from "@cdj/kit/crazygames";

// Lot TCG7 — dit à CrazyGames quand le jeu charge (`loadingStart/Stop`) et quand une course est en cours (`gameplayStart/Stop`) : **seulement pendant que le joueur court** (ni menu, ni pause, ni arrivée, ni
// Garage, ni réglages, ni tutoriel entre deux consignes en pause). Le jeu n'est pas modifié : l'état se lit sur la page — `body.en-course` (`syncCalqueHud` de `main.ts`) vaut vrai du décompte à l'arrivée, hors pause,
// menu et fenêtres.

/** Une course tourne (le jeu l'écrit sur `<body>` : du décompte à l'arrivée, jamais en pause, au menu ou dans une fenêtre). */
export function enPartie(doc: Document = document): boolean {
  return doc.body.classList.contains("en-course");
}

/** Le chargement est fini quand l'écran de chargement du jeu (`#splash`) est retiré (premier rendu fait). */
export function chargementFini(doc: Document = document): boolean {
  return doc.getElementById("splash") === null;
}

export function suivreLaPartie(sdk: SdkCG | null, doc: Document = document): () => void {
  let jouait = false;
  let pret = false;
  const verifier = (): void => {
    if (!pret && chargementFini(doc)) {
      pret = true;
      sdk?.game.loadingStop();
    }
    // Pas de course avant la fin du chargement (la page se construit sans écran ouvert pendant un instant).
    const joue = pret && enPartie(doc) && !doc.hidden;
    if (joue === jouait) return;
    jouait = joue;
    if (joue) doc.body.setAttribute("data-cg-partie", "");
    else doc.body.removeAttribute("data-cg-partie");
    if (joue) sdk?.game.gameplayStart();
    else sdk?.game.gameplayStop();
  };
  const observateur = new MutationObserver(verifier);
  observateur.observe(doc.body, { attributes: true, attributeFilter: ["class", "hidden"], childList: true });
  doc.addEventListener("visibilitychange", verifier);
  // Sans premier rendu (erreur, WebGL absent) : le chargement se termine quand même.
  const secours = setTimeout(() => {
    if (!pret) {
      pret = true;
      sdk?.game.loadingStop();
    }
  }, 15000);
  verifier();
  return () => {
    observateur.disconnect();
    clearTimeout(secours);
    doc.removeEventListener("visibilitychange", verifier);
  };
}
