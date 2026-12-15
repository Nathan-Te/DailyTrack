// Lot TCG11b — **la pièce gagnée, à l'arrivée** : « Nouvelle pièce : Flammes violettes — Essayer » (Du Jour : la réponse de l'envoi ; campagne : la différence des circuits finis). « Essayer » équipe la
// pièce tout de suite (elle se voit à la prochaine course, ou au Garage), « Voir au Garage » l'ouvre dessus. Plusieurs pièces : la plus rare d'abord (la dernière de la table : les déblocages sont rangés
// par difficulté croissante), et « +N autres ». Chargé **à la demande** (`import()` depuis `main.ts` et la campagne) : rien au premier chargement.
import { pieceDeCle } from "@cdj/sim";
import { el } from "@cdj/ui";
import { ajouterTextes, t } from "../i18n";
import { en as textesEn } from "../catalogue.base.pieces.en";
import { fr as textesFr } from "../catalogue.base.pieces.fr";
import { equiperCle, noterPiecesGagnees, piecesGagnees } from "./piecesChoix";
import { noterChoixLocal } from "./synchro";

export interface OptionsLignePieces {
  /** Une pièce vient d'être équipée (« Essayer ») : le jeu relit ses pièces et envoie le choix. */
  apres(): void;
  /** « Voir au Garage » : ouvre le Garage sur cette pièce (sa catégorie). */
  voir(cle: string): void;
}

/** Les pièces qu'une réponse du serveur vient de donner entrent dans celles de l'appareil sans attendre la prochaine lecture du Garage. */
export function noterNouvelles(cles: readonly string[]): void {
  noterPiecesGagnees([...piecesGagnees(), ...cles]);
}

/** La pièce montrée : la plus rare des nouvelles (la dernière dans l'ordre du Garage). */
export const pieceMontree = (cles: readonly string[]): string => cles[cles.length - 1]!;

export function lignePieces(cles: readonly string[], o: OptionsLignePieces): HTMLElement {
  ajouterTextes({ fr: textesFr, en: textesEn });
  const cle = pieceMontree(cles);
  const p = pieceDeCle(cle)!;
  const nomPiece = `${t(`garage.cat.${p.cat}`)} — ${t(`piece.${p.cat}.${p.id}`)}`;
  const essayer = el("button", { classe: ["dj-bouton", "dj-bouton--secondaire"], attrs: { type: "button", id: "finish-piece-essayer", "data-piece": cle }, texte: t("garage.arrivee.essayer") });
  essayer.addEventListener("click", () => {
    if (equiperCle(cle)) {
      noterChoixLocal();
      o.apres();
    }
    essayer.textContent = t("garage.arrivee.essayee");
    essayer.disabled = true;
  });
  const voir = el("button", { classe: "lien", attrs: { type: "button", id: "finish-piece-garage" }, texte: t("garage.arrivee.voirPiece") });
  voir.addEventListener("click", () => o.voir(cle));
  return el(
    "div",
    { classe: "arrivee__garage arrivee__piece", attrs: { role: "status", "data-piece": cle } },
    el("span", { texte: t(cles.length > 1 ? "garage.arrivee.pieces" : "garage.arrivee.piece") }),
    el("b", { texte: nomPiece }),
    ...(cles.length > 1 ? [el("span", { classe: "note", texte: t("garage.arrivee.autres", { n: cles.length - 1 }) })] : []),
    essayer,
    voir,
  );
}

/** Ce que l'arrivée prête (`main.ts`) : relire les pièces de l'appareil, ce qu'« Essayer » fait ensuite, et « Voir au Garage ». */
export interface HoteArrivee extends OptionsLignePieces {
  relire(): void;
}

/** La ligne « Nouvelle pièce » d'une arrivée : les pièces gagnées entrent dans celles de l'appareil avant d'être montrées. */
export function ligneArrivee(cles: readonly string[], hote: HoteArrivee): HTMLElement {
  noterNouvelles(cles);
  hote.relire();
  return lignePieces(cles, hote);
}
