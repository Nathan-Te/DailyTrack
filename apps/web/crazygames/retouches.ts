import type { Plugin } from "vite";

// Lot TCG7 — les retouches de source que le build CrazyGames de Daily Track fait **à la construction seulement** (les fichiers du jeu ne changent pas) : l'**Échap** n'est jamais une touche du jeu (CrazyGames la
// réserve à la sortie du plein écran), donc aucun texte ne la cite plus (aide « Comment jouer », liste des touches fixes des Réglages). Chaque retouche a son **ancre** : si le fichier du jeu change et que l'ancre
// disparaît, **la construction s'arrête** (jamais une aide qui parle d'Échap sans que personne le voie).
interface Retouche {
  fichier: string;
  /** Texte à remplacer (chaque occurrence) et son remplaçant ; `attendues` : combien de fois l'ancre doit s'y trouver. */
  ancre: string;
  par: string;
  attendues: number;
}
export const RETOUCHES: readonly Retouche[] = [
  { fichier: "apps/web/src/howto.ts", ancre: ', "aide.touche.echap"]', par: "]", attendues: 2 },
  { fichier: "packages/ui/src/commandesEcran.ts", ancre: '    liste.append(ligneFixe({ nom: txt("commandes.fixe.echap"), touche: txt("commandes.touche.echap") }));\n', par: "", attendues: 1 },
];

export function retoucher(source: string, chemin: string): string {
  let sortie = source;
  for (const r of RETOUCHES) {
    if (!chemin.endsWith(r.fichier)) continue;
    const n = sortie.split(r.ancre).length - 1;
    if (n !== r.attendues) throw new Error(`CrazyGames : ${r.fichier} a changé (ancre trouvée ${n} fois au lieu de ${r.attendues}), adapter crazygames/retouches.ts`);
    sortie = sortie.split(r.ancre).join(r.par);
  }
  return sortie;
}

export function retouchesDeSource(): Plugin {
  return {
    name: "cg-retouches",
    enforce: "pre",
    transform(code, id) {
      const chemin = id.split("?")[0]!.replace(/\\/g, "/");
      if (!RETOUCHES.some((r) => chemin.endsWith(r.fichier))) return null;
      return { code: retoucher(code, chemin), map: null };
    },
  };
}
