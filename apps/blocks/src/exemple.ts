import { COLONNES, medailleDe, Partie, type Piece, seuilsDuJour, type Contenu, type Medaille } from "@cdj/blocks-sim";
import { jouerDiamant } from "@cdj/blocks-sim/diamant";
import { casesDe } from "./boites";
import type { MedailleExemple } from "./essai";

// Le résultat d'EXEMPLE de `?scenario=partage` (lot B4, essai local, jamais classé) : le début de la partie du bot Diamant sur la suite du jour, arrêté au premier score qui tombe dans la bande de la médaille voulue
// (« aucune » : le dernier score sous le bronze). Le score ne baisse jamais et les seuils croissent : la bande existe presque toujours ; si un saut de score la saute, on prend la première pose qui atteint au moins la médaille.
// Pur et déterministe ; de l'affichage seulement (la rediffusion d'un essai n'est jamais envoyée).
const CODE: Record<Exclude<MedailleExemple, "aucune">, Medaille> = { bronze: "bronze", argent: "silver", or: "gold", diamant: "author" };
const RANG: readonly (Medaille | null)[] = [null, "bronze", "silver", "gold", "author"];

/** Les poses (octets d'action) du résultat d'exemple pour la médaille voulue. */
export function exempleDePartage(contenu: Contenu, voulue: MedailleExemple): number[] {
  // Le bot joue la partie entière (sans s'arrêter à `PIECES_DU_DIAMANT`) : un jour où il n'atteint pas le Diamant, l'exemple « diamant » est la partie entière (au mieux).
  const { actions } = jouerDiamant(contenu);
  const seuils = seuilsDuJour(contenu);
  const partie = new Partie(contenu);
  const but = voulue === "aucune" ? null : CODE[voulue];
  let dernierSous = 0; // la dernière longueur de préfixe sans médaille (au moins une pose)
  for (let k = 1; k <= actions.length; k++) {
    partie.jouerAction(actions[k - 1]!);
    const m = medailleDe([partie.score], seuils);
    if (but === null) {
      if (m !== null) return actions.slice(0, Math.max(1, dernierSous));
      dernierSous = k;
    } else if (RANG.indexOf(m) >= RANG.indexOf(but)) return actions.slice(0, k);
  }
  return actions;
}

/** Joue ces poses sur la partie de la scène, sans effets : la grille montrée suit (la famille de chaque pose, la pose d'origine de chaque case, chaînes et chutes comprises). */
export function appliquerExemple(poses: readonly number[], { partie, actions, familles, poseDe }: { partie: Partie; actions: number[]; familles: (Piece["famille"] | null)[]; poseDe: Int16Array }): void {
  for (const a of poses) {
    const pose = partie.jouerAction(a);
    if (!pose) break;
    actions.push(a);
    familles[actions.length - 1] = pose.piece.famille;
    for (const c of casesDe(pose.piece)) poseDe[(pose.ligne + c.ligne) * COLONNES + pose.col + c.col] = actions.length;
    for (const e of pose.etapes) {
      for (const i of e.cases) poseDe[i] = 0;
      const tombees = e.chutes.map(([de]) => poseDe[de]!);
      for (const [de] of e.chutes) poseDe[de] = 0;
      e.chutes.forEach(([, vers], k) => (poseDe[vers] = tombees[k]!));
    }
  }
}
