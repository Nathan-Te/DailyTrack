import "./doux-ecrans.css";
import { el } from "@cdj/ui";
import { echelleMedailles, medailleDouce } from "@cdj/ui/src/doux";
import type { PiecesDeFin, VarianteDouce } from "./types";

const CODES = ["bronze", "silver", "gold", "author"] as const;
const TYPE = { bronze: "bronze", silver: "argent", gold: "or", author: "diamant" } as const;

/** Chaque ligne du bilan (libellé, valeur) devient une étiquette. */
function enEtiquettes(bilan: HTMLElement): HTMLElement {
  for (const dt of bilan.querySelectorAll("dl > dt")) {
    const paire = el("div");
    const dd = dt.nextElementSibling!;
    dt.replaceWith(paire);
    paire.append(dt, dd);
  }
  return bilan;
}

// Lot UI4-B — la variante douce, côté code, **à la demande** : un jeu la donne à `brancherJeu` (`doux: () => import("@cdj/kit/jeu/doux")`), les autres n'en chargent rien. L'habillage est en CSS
// (`jeu-doux.css`, `doux-ecrans.css`) ; ici, seulement l'arrivée, qui range les mêmes éléments autrement : la médaille et le score d'abord, les étiquettes, une seule action forte, l'échelle des seuils.

export const corpsDeFin: VarianteDouce["corpsDeFin"] = (p: PiecesDeFin) => {
  const m = p.medailles;
  const eue = m?.obtenue ? CODES.indexOf(m.obtenue) : -1;
  const hero = m?.obtenue ? [medailleDouce(TYPE[m.obtenue], m.nom(m.obtenue))] : [];
  const puces = el("ul", { classe: "doux-fin__puces" }, ...(p.nouveau ? [el("li", { classe: "doux-fin__forte", texte: p.nouveau })] : []), el("li", {}, p.rang));
  return [
    p.titre,
    el("div", { classe: "doux-fin__resultat" }, ...hero, p.score),
    ...(p.encore ? [p.encore] : []),
    ...(p.bilan ? [enEtiquettes(p.bilan)] : []),
    puces,
    ...(p.pseudo ? [p.pseudo] : []),
    p.rejouer,
    p.secondaires,
    ...(m ? [echelleMedailles(m.titre, CODES.map((c, i) => ({ type: TYPE[c], nom: m.nom(c), valeur: m.valeur(m.seuils[c]), ...(i <= eue ? { etat: "eue" as const, mention: "\u2713" } : c === m.visee ? { etat: "viser" as const } : {}) })))] : []),
    p.partage,
  ];
};

/** Un toucher passe la fête (les animations d'entrée) d'un coup. */
export const passerAuToucher: VarianteDouce["passerAuToucher"] = (racine) => {
  racine.classList.remove("doux-passe");
  racine.addEventListener("pointerdown", () => racine.classList.add("doux-passe"), { once: true, capture: true });
};

/**
 * Le retour de la barre d'un écran : son nom lu doit contenir le texte vu (WCAG 2.5.3, `label-content-name-mismatch` d'axe) — « BLOCKS : C'est parti ». Fait ici, et non dans chaque écran du kit : un octet
 * ajouté à ces écrans compte dans le premier chargement des sept jeux (les barres sont redessinées à chaque ouverture et à chaque changement de langue : d'où l'observation).
 */
function nommerLesRetours(): void {
  for (const b of document.querySelectorAll(".dj-barre-jeu__retour[aria-label]")) {
    const vu = b.textContent!.trim();
    const lu = b.getAttribute("aria-label")!;
    if (!lu.includes(vu)) b.setAttribute("aria-label", `${vu} : ${lu}`);
  }
}
if (typeof document !== "undefined") {
  new MutationObserver(nommerLesRetours).observe(document.body, { childList: true, subtree: true });
  nommerLesRetours();
}
