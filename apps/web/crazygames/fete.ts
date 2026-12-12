import type { SdkCG } from "@cdj/kit/crazygames";

// Lot TCG7 — `happytime()` : la plateforme fait la fête (confettis) quand le joueur réalise un exploit — **avec parcimonie** (leur documentation : pas pour un circuit fini). Ici, deux exploits seulement :
// **un premier Diamant sur un circuit de la campagne**, ou **une coupe finie pour la première fois**. L'état se lit dans les records que le jeu écrit (la progression de la campagne, `lireProgression`) :
// la fête part quand un record qui vient d'être écrit fait gagner l'un des deux, jamais pour un meilleur temps de plus, un autre circuit fini ou un Diamant déjà tenu.
export interface Progres {
  diamants: ReadonlySet<string>;
  coupes: ReadonlySet<number>;
}

/** Ce que la fête compare : les circuits où le Diamant est tenu et les coupes finies (d'après une progression de `campagneLogique`). */
export function progresDe(prog: ReadonlyMap<string, { medaille: string | null }>, coupes: number, circuitsParCoupe: number): Progres {
  const diamants = new Set<string>();
  for (const [place, fini] of prog) if (fini.medaille === "author") diamants.add(place);
  const finies = new Set<number>();
  for (let c = 1; c <= coupes; c++) if (Array.from({ length: circuitsParCoupe }, (_, n) => prog.has(`${c}-${n + 1}`)).every(Boolean)) finies.add(c);
  return { diamants, coupes: finies };
}

/** Faut-il faire la fête ? Un Diamant ou une coupe de plus qu'avant. */
export function merite(avant: Progres, apres: Progres): boolean {
  for (const d of apres.diamants) if (!avant.diamants.has(d)) return true;
  for (const c of apres.coupes) if (!avant.coupes.has(c)) return true;
  return false;
}

/**
 * Suit les records de la campagne : renvoie la fonction à appeler à chaque écriture d'une clé du stockage. `initial` : l'état **avant** que le jeu n'écrive quoi que ce soit (lu au démarrage) ; `lire` : l'état
 * d'après une écriture (la progression lue dans les records du navigateur).
 */
export function celebrerLaCampagne(sdk: SdkCG | null, initial: Progres, lire: () => Progres): (cle: string) => void {
  let avant = initial;
  return (cle) => {
    if (!cle.startsWith("cdj:best:campagne-")) return;
    const apres = lire();
    const fete = merite(avant, apres);
    avant = apres;
    if (fete) sdk?.game.happytime?.();
  };
}
