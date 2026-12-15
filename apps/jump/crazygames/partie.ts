import type { SdkCG } from "@cdj/kit/crazygames";

// Lot CG0 — dit à CrazyGames quand le jeu charge (`loadingStart/Stop`) et quand une partie est en cours (`gameplayStart/Stop`) : **seulement pendant que le joueur joue** (ni sur l'accueil, ni sur la
// pause, ni sur l'arrivée ni dans un réglage). Le jeu n'est pas modifié : l'état se lit sur la page (l'écran ouvert, la pause, le carnage).

/** Un élément se voit : ni lui ni un parent n'est `hidden`, `display: none` ou `visibility: hidden` (le jeu ferme ses écrans par des classes autant que par `hidden`). */
export function visible(e: Element, doc: Document = document): boolean {
  const vue = doc.defaultView;
  for (let n: Element | null = e; n; n = n.parentElement) {
    if (n.hasAttribute("hidden")) return false;
    const st = vue?.getComputedStyle(n);
    if (st && (st.display === "none" || st.visibility === "hidden")) return false;
  }
  return true;
}

/** Un niveau tourne : aucun écran (accueil, arrivée, réglages, aide…) n'est ouvert, ni la pause, ni le carnage. */
export function enPartie(doc: Document = document): boolean {
  if (doc.body.classList.contains("paused") || doc.body.classList.contains("carnage")) return false;
  if (!doc.body.classList.contains("daily") && !doc.getElementById("hud")) return false;
  return ![...doc.querySelectorAll('[role="dialog"], .cadre, .dialogue, #nogl')].some((e) => visible(e, doc));
}

export function suivreLaPartie(sdk: SdkCG | null, doc: Document = document): () => void {
  let jouait = false;
  let pret = false;
  const verifier = (): void => {
    const accueil = doc.getElementById("home") ?? doc.getElementById("menu-principal"); // lot JCG5 : le menu principal est l'accueil du build
    if (!pret && accueil && visible(accueil, doc)) {
      pret = true;
      sdk?.game.loadingStop();
    }
    // Pas de partie avant la fin du chargement (la page se construit sans écran ouvert pendant un instant).
    const joue = pret && enPartie(doc) && !doc.hidden;
    if (joue === jouait) return;
    jouait = joue;
    if (joue) doc.body.setAttribute("data-cg-partie", "");
    else doc.body.removeAttribute("data-cg-partie");
    if (joue) sdk?.game.gameplayStart();
    else sdk?.game.gameplayStop();
  };
  const observateur = new MutationObserver(verifier);
  observateur.observe(doc.body, { attributes: true, attributeFilter: ["class", "hidden", "style"], subtree: true, childList: true });
  doc.addEventListener("visibilitychange", verifier);
  // Sans accueil (arrivée directe sur un niveau, erreur) : le chargement se termine quand même.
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

/**
 * `happytime()` : la plateforme fait la fête (confettis) quand le joueur réalise un exploit — **avec parcimonie** (leur documentation : pas pour un niveau fini). Ici : un **nouveau record du jour**
 * (« Nouveau record du jour ! » de l'écran d'arrivée), une seule fois par arrivée. Le jeu n'est pas modifié : l'état se lit sur la page.
 */
export function celebrerLesRecords(sdk: SdkCG | null, doc: Document = document): () => void {
  let fait = false;
  const verifier = (): void => {
    const arrivee = doc.getElementById("arrival");
    if (!arrivee || !visible(arrivee, doc)) {
      fait = false; // la prochaine arrivée peut célébrer
      return;
    }
    const record = arrivee.querySelector(".arrivee__meilleur--record");
    if (fait || !record || !visible(record, doc)) return;
    fait = true;
    sdk?.game.happytime?.();
  };
  const observateur = new MutationObserver(verifier);
  observateur.observe(doc.body, { attributes: true, attributeFilter: ["class", "hidden", "style"], subtree: true, childList: true });
  return () => observateur.disconnect();
}
