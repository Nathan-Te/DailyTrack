import { INPUT_RIGHT, fromRuns, type JumpReplay } from "@cdj/jump-sim";

// Lot PJ1 (plateforme et Jump) — **l'anti-triche des fantômes de la campagne de Jump.** Les rediffusions des fantômes des médailles sont **publiques** (la preuve de l'auteur est le Diamant, les parties du joueur
// fictif sont l'Or, l'Argent et le Bronze : le jeu les charge pour les montrer, `packages/jump-sim/src/campagne-fantomes/` et `campagne-niveaux/`). Qui les renvoie telles quelles décroche la médaille et une place sans
// avoir joué : le serveur **refuse une partie dont les commandes sont celles d'un fantôme** (409 `campaign_ghost_copy`). Même idée que `copieFantome.ts` (Track, PCG2), **autre mesure** : voir ci-dessous.
// Règle, seuil mesuré et limites : `docs/jump/campagne-lot-jcg6.md`, « Classement des niveaux (PJ1) » ; mesure : `npm run measure:copie-fantomes-jump -w @cdj/api`.
//
// **Pourquoi pas la mesure de Track.** Track compte la part des pas dont les commandes sont identiques : les commandes y varient d'un pas à l'autre (volant sur 17 crans), deux courses indépendantes en
// partagent peu. À Jump, le personnage court tout seul : **presque tous les pas sont « droite tenue »** (`INPUT_RIGHT`, ≈ 65 à 70 % des pas d'une partie, et 90 % avec la montée, `6` = droite + saut) : deux parties
// qui n'ont rien en commun auraient une « ressemblance » de 0,9. **La ressemblance de Jump ne compte donc que les pas où l'une des deux parties commande autre chose que la course seule** (un saut, un arrêt,
// une reprise, un pas à gauche) : de ces pas-là, la part de ceux où les deux parties commandent **la même chose**. Deux précautions de Track sont gardées : les pas neutres du début sont écartés des deux côtés ;
// par fenêtre d'une seconde, la référence peut être décalée de quelques pas (une pause d'un pas ne décale pas tout ce qui suit) — le décalage choisi est celui qui ressemble le plus.

/** Au-delà de cette ressemblance (part des pas « actifs » où la partie commande ce que commande un fantôme), la partie est refusée. Mesure : `docs/jump/campagne-lot-jcg6.md`. */
export const SEUIL_COPIE_FANTOME_JUMP = 0.9;
/** La référence peut être décalée jusqu'à ce nombre de pas (1/120 s) dans chaque fenêtre. */
export const DECALAGE_MAX_JUMP = 6;
/** La fenêtre (pas) où le décalage est choisi : une seconde. */
export const FENETRE_JUMP = 120;
/** La commande de la course seule : un pas qui la porte chez les deux n'apprend rien (il ne compte pas). */
export const COMMANDE_DE_COURSE = INPUT_RIGHT;

/** Les commandes de chaque pas d'une rediffusion, un octet par pas. */
export function pasDeCommandes(replay: Pick<JumpReplay, "runs">): Uint8Array {
  return Uint8Array.from(fromRuns(replay.runs));
}

/** Sans les pas du début où rien n'est commandé. */
function sansDebutNeutre(pas: Uint8Array): Uint8Array {
  let d = 0;
  while (d < pas.length && pas[d] === 0) d++;
  return pas.subarray(d);
}

/**
 * La ressemblance (0 à 1) de la partie envoyée à une référence : parmi les pas où l'une des deux commande autre chose que la course seule, la part de ceux où elles commandent la même chose (au même pas,
 * ou décalé d'au plus `decalage` pas dans la fenêtre de `fenetre` pas : le décalage retenu est, par fenêtre, celui qui compte le plus de pas identiques moins de pas différents). Une partie sans aucun pas actif : 0.
 */
export function ressemblanceJump(course: Uint8Array, reference: Uint8Array, decalage = DECALAGE_MAX_JUMP, fenetre = FENETRE_JUMP): number {
  const a = sansDebutNeutre(course);
  const g = sansDebutNeutre(reference);
  let identiques = 0;
  let actifs = 0;
  for (let debut = 0; debut < a.length; debut += fenetre) {
    const fin = Math.min(a.length, debut + fenetre);
    let meilleurScore = -Infinity;
    let meilleurId = 0;
    let meilleurAct = 0;
    for (let s = 0; s <= 2 * decalage; s++) {
      // 0, +1, -1, +2, -2… : à score égal, le plus petit décalage.
      const dec = s === 0 ? 0 : s % 2 === 1 ? (s + 1) / 2 : -(s / 2);
      if (Math.abs(dec) > decalage) continue;
      let id = 0;
      let act = 0;
      for (let t = debut; t < fin; t++) {
        const j = t + dec;
        const x = a[t]!;
        const y = j >= 0 && j < g.length ? g[j]! : 0;
        if (x === COMMANDE_DE_COURSE && y === COMMANDE_DE_COURSE) continue;
        act++;
        if (x === y) id++;
      }
      const score = id - (act - id);
      if (score > meilleurScore) {
        meilleurScore = score;
        meilleurId = id;
        meilleurAct = act;
      }
    }
    identiques += meilleurId;
    actifs += meilleurAct;
  }
  return actifs === 0 ? 0 : identiques / actifs;
}

/** La plus forte ressemblance de `course` à une des références (fantômes), et laquelle. */
export function plusProcheJump(course: Uint8Array, references: ReadonlyMap<string, Uint8Array>, decalage = DECALAGE_MAX_JUMP, fenetre = FENETRE_JUMP): { nom: string; ressemblance: number } | null {
  let best: { nom: string; ressemblance: number } | null = null;
  for (const [nom, ref] of references) {
    const r = ressemblanceJump(course, ref, decalage, fenetre);
    if (!best || r > best.ressemblance) best = { nom, ressemblance: r };
  }
  return best;
}
