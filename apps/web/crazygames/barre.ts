import { homeHref } from "../src/homeLogic";
import { t } from "../src/i18n";

// Lot TCG9 — la barre « ‹ MENU » du build CrazyGames de Daily Track. Sur Du Jour, la barre des écrans de la campagne et de l'arrivée dit « ‹ TRACK » (le bouton qui ferme l'écran) ou « ‹ DU JOUR » (le lien vers le
// site) ; sur CrazyGames, le jeu n'a pas de site à rejoindre : la barre dit « ‹ MENU » et **ramène au menu**. Le jeu n'est pas modifié (règle du build) : ce module réécrit la barre, à la construction
// seulement, d'après ce que le jeu pose dans la page — `#finish` (l'arrivée du circuit, du Défi du jour ou du Live Lobby : son
// lien vers le site, caché par l'habillage, devient un bouton qui appuie sur le « Menu » de l'arrivée, `#finish-home`, ou le sien dans le Live Lobby ; **à l'arrivée d'un circuit de la campagne, le « Menu » du jeu
// mène à l'écran des coupes** (`aller(null)`) : la barre, elle, va au menu, par l'adresse de l'accueil (`homeHref`, comme le « Accueil » de la campagne)). Les autres écrans gardent leur barre. Lot TCG10 : le panneau de la campagne est dans le menu et a son propre retour ; l'ancien écran de la campagne et sa barre n'existent plus.

const RACINES = "#finish";
const BARRE = ".dj-barre-jeu";
const RETOUR = ".dj-barre-jeu__retour";

/** Le bouton « Menu » de l'arrivée : `#finish-home` (circuit, Défi du jour), ou, à la fin d'une session du Live Lobby, le bouton qui porte le même texte. */
function boutonMenuDeLArrivee(racine: Element): HTMLElement | null {
  const direct = racine.querySelector<HTMLElement>("#finish-home");
  if (direct) return direct;
  const texte = t("salon.arrivee.accueil");
  return [...racine.querySelectorAll<HTMLElement>("button")].find((b) => !b.classList.contains("dj-barre-jeu__retour") && b.textContent?.trim() === texte) ?? null;
}

/** Réécrit le retour d'une barre : le texte « MENU », le nom lu « Retour au menu », et — sur l'arrivée — l'action de ramener au menu. */
export function habillerLaBarre(barre: Element): void {
  const racine = barre.closest(RACINES);
  const retour = barre.querySelector<HTMLElement>(RETOUR);
  if (!racine || !retour) return;
  const texte = t("cg.barre.menu");
  const nom = t("cg.barre.menu.aria");
  let bouton = retour;
  if (retour.tagName === "A") {
    // L'arrivée : le lien vers le site (caché) devient un bouton qui appuie sur le « Menu » de l'arrivée, cherché au moment du geste (l'arrivée se remplit après la barre).
    bouton = document.createElement("button");
    bouton.className = retour.className;
    bouton.setAttribute("type", "button");
    bouton.append(...retour.childNodes);
    bouton.addEventListener("click", () => {
      if (racine.querySelector("#campagne-rejouer")) location.assign(homeHref(location.search)); // l'arrivée d'un circuit de la campagne
      else boutonMenuDeLArrivee(racine)?.click();
    });
    retour.replaceWith(bouton);
  }
  bouton.setAttribute("aria-label", nom);
  const mot = bouton.querySelector(".dj-logo");
  if (mot) mot.textContent = texte;
}

/** Habille les barres déjà posées et celles que le jeu pose ensuite (une barre se redessine au changement de langue et de jour). Rend la fonction qui arrête de suivre. */
export function monterLaBarreMenu(doc: Document = document): () => void {
  const tout = (): void => doc.querySelectorAll(BARRE).forEach(habillerLaBarre);
  const observateur = new MutationObserver((mutations) => {
    for (const m of mutations)
      for (const n of m.addedNodes) {
        if (n.nodeType !== 1) continue; // les textes que le HUD réécrit à chaque image ne coûtent rien
        const e = n as Element;
        if (e.matches(BARRE) || e.matches(RETOUR) || e.querySelector(BARRE)) return tout();
      }
  });
  observateur.observe(doc.body, { childList: true, subtree: true });
  tout();
  return () => observateur.disconnect();
}
