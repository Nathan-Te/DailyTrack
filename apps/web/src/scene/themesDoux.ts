// Lot TR2 — **la table du rendu doux, une ligne par thème**. Un thème est « doux » s'il a sa ligne ici, « ancien » sinon : ajouter un thème, c'est ajouter
// une ligne (recette : `docs/regles/web/rendu-doux.md`). À la demande (avec le pas `doux`, `douxJeu.ts`) : ni le premier chargement ni la production ne
// portent ces réglages. Les tables d'origine (`lumiere.ts`, `lumiere3.ts`, `palier1.ts`, `trackMesh.ts`) restent celles de l'ancien rendu.
import type { PaletteName } from "@cdj/sim";
import type { ThemeC } from "./lumiere";
import type { Ciel3 } from "./lumiere3";
import { collinesHorizon, foretHorizon, mesasHorizon, stadeHorizon, villeHorizon } from "./douxFormes";
import type { Builder } from "../meshKit";
import type { ModuleDecor } from "./types";

export interface LigneDouce {
  /** La lumière, la brume et le ciel (`THEMES_C`). */
  lumiere: ThemeC;
  /** La brume de profondeur et les nuages du palier 3 (`CIEL_3`). */
  ciel3: Ciel3;
  /** La hauteur du soleil. */
  soleil: number;
  /** La route (deux tons), les rebords (galets), les bas-côtés et le remblai, les points de passage. */
  route: readonly [number, number];
  rebords: readonly [number, number];
  cloture: readonly [number, number];
  remblai: number;
  /** La terre des bas-côtés et des tronçons de terre (l'ancien brun se lisait comme un trou). */
  terre: readonly [number, number];
  /** La forme de l'horizon (mesas, collines, forêt, tribunes, tours) et ses trois teintes : plan proche, moyen, lointain. */
  formeHorizon: (g: Builder, teintes: readonly [number, number, number], rnd: () => number) => void;
  horizon: readonly [number, number, number];
  /** Rebords réguliers (même hauteur, couleurs alternées) plutôt que des pierres inégales. */
  regulier?: boolean;
  /** Le dégradé des parois du décor : teinte du pied, teinte du haut (facteurs), force des couches horizontales. */
  parois: readonly [pied: readonly [number, number, number], haut: readonly [number, number, number], couches: number];
  /** Le dessin du sol lointain : nappes fondues (défaut), bandes de tonte, parcelles de champs, dalles. */
  motifSol?: "bandes" | "parcelles" | "dalles";
  /** Les nuages : blanc du dessus, ombre du dessous. */
  nuages: readonly [number, number];
  /** Le décor doux du thème, à la demande. */
  decor: () => Promise<{ DECOR: ModuleDecor }>;
}

export const THEMES_DOUX: Partial<Record<PaletteName, LigneDouce>> = {
  canyon: {
    formeHorizon: mesasHorizon,
    parois: [[0.86, 0.8, 0.86], [1.12, 1.08, 1], 0.09],
    // Soleil chaud, ciel bleu, ombres bleutées (le ciel remplit les faces à l'ombre : rien n'y est noir), brume pêche qui détache les plans.
    lumiere: {
      ciel: [0x2a78d8, 0x7fbdf2, 0xf7d9b8],
      brume: [0xecc2a8, 60, 370],
      soleil: [0xffc188, 2.3],
      hemi: [0xb8d4ff, 0xdb9a68, 1.6],
      ambiante: 0.34,
      exposition: 1.0,
      ombre: [0.75, 4],
      ao: 0.26,
      sol: ["#d8975f", "#c6804d"],
      silhouettes: 0.55,
    },
    ciel3: { brume: { densite: 0.003, epaisseur: 16, soleil: 0xffd2a8, force: 0.4 }, nuages: { couverture: 0.16, clair: 0xffffff, sombre: 0xc9d2ee, vitesse: 0.003 } },
    soleil: 0.34,
    // Gris-bleu neutre (lot TR3 : sous cette lumière, le gris de TR2 tirait sur le violet).
    route: [0x52616b, 0x4d5b65],
    // Lot TR3 : des blocs bleu et crème réguliers, comme sur l'image de référence (les galets ocre de TR2 se fondaient dans le sable).
    rebords: [0x49a0ee, 0xf4ecda],
    cloture: [0x49a0ee, 0xf4ecda],
    regulier: true,
    remblai: 0x9c6448,
    terre: [0xc69a6c, 0xbc9064],
    horizon: [0xb47260, 0xbc7a63, 0xc99080],
    nuages: [0xfff8ee, 0xc9cfee],
    decor: () => import("./decor/canyonDoux"),
  },
  stade: {
    // Grand midi d'été : soleil haut et blanc, ombres courtes et nettes, ciel bleu franc ; le vert vif de la pelouse domine.
    lumiere: {
      ciel: [0x1565d8, 0x55a8f2, 0xcdeaff],
      brume: [0xcdeaff, 150, 520],
      soleil: [0xfff8ea, 2.5],
      hemi: [0xd4ecff, 0x7cc25a, 1.25],
      ambiante: 0.26,
      exposition: 1.0,
      ombre: [0.8, 2],
      ao: 0.26,
      sol: ["#4fbe3c", "#62cc46"],
      silhouettes: 0.25,
    },
    ciel3: { brume: { densite: 0.0012, epaisseur: 10, soleil: 0xfff6e0, force: 0.2 }, nuages: { couverture: 0.2, clair: 0xffffff, sombre: 0xc2d8f2, vitesse: 0.004 } },
    soleil: 0.8,
    route: [0x424a57, 0x3e4653],
    rebords: [0x52a8f4, 0xf4f1e8],
    cloture: [0x52a8f4, 0xf4f1e8],
    regulier: true,
    remblai: 0x8f9aa6,
    terre: [0xc9a273, 0xbf986a],
    formeHorizon: stadeHorizon,
    horizon: [0x6f8fb8, 0x5fae68, 0x8cc49a],
    nuages: [0xffffff, 0xd0e2f6],
    parois: [[0.9, 0.93, 0.98], [1.06, 1.06, 1.06], 0],
    motifSol: "bandes",
    decor: () => import("./decor/stadeDoux"),
  },
  campagne: {
    // Matin doux : soleil bas et rosé-doré, brume claire et lointaine ; le vert tendre et le blond des champs dominent.
    lumiere: {
      ciel: [0x5a9ad8, 0xa9d2ee, 0xfde6cc],
      brume: [0xf1e2cf, 80, 420],
      soleil: [0xffd9a6, 2.3],
      hemi: [0xd2e2ff, 0xa9b868, 1.45],
      ambiante: 0.3,
      exposition: 1.0,
      ombre: [0.65, 4],
      ao: 0.24,
      sol: ["#8cbc58", "#d9c46c"],
      silhouettes: 0.4,
    },
    ciel3: { brume: { densite: 0.003, epaisseur: 12, soleil: 0xffe0b0, force: 0.5 }, nuages: { couverture: 0.3, clair: 0xfff6ea, sombre: 0xd8cfe4, vitesse: 0.003 } },
    soleil: 0.3,
    route: [0x5a6470, 0x555f6a],
    rebords: [0xe6dbc0, 0xcdbb98],
    cloture: [0x9c7048, 0xc69a68],
    remblai: 0x8f8a52,
    terre: [0xc8a678, 0xbe9c6e],
    formeHorizon: collinesHorizon,
    horizon: [0x86ab62, 0x9cbc8a, 0xb6cbb6],
    nuages: [0xfffaf2, 0xdcd6ec],
    parois: [[0.88, 0.9, 0.94], [1.1, 1.08, 0.98], 0],
    motifSol: "parcelles",
    decor: () => import("./decor/campagneDoux"),
  },
  // Le Rallye (palette « desert »).
  desert: {
    // Fin de journée en forêt : lumière basse et ambrée entre les sapins, ombres longues et fraîches ; le vert sombre et la terre dominent.
    lumiere: {
      ciel: [0x4a86b8, 0x9cc4cc, 0xf6dca4],
      brume: [0xd9cfa4, 60, 330],
      soleil: [0xffcc80, 2.6],
      hemi: [0xc4dcd8, 0x8a7448, 1.35],
      ambiante: 0.28,
      exposition: 1.0,
      ombre: [0.8, 3],
      ao: 0.3,
      sol: ["#7d8a48", "#96774c"],
      silhouettes: 0.35,
    },
    ciel3: { brume: { densite: 0.0035, epaisseur: 14, soleil: 0xffd490, force: 0.55 }, nuages: { couverture: 0.12, clair: 0xfff0d0, sombre: 0xc4bca8, vitesse: 0.003 } },
    soleil: 0.2,
    route: [0x525c66, 0x4d5761],
    rebords: [0xd9b27c, 0xb48a5c],
    cloture: [0xc9a270, 0xa98258],
    regulier: true,
    remblai: 0x7a6040,
    terre: [0xb4946c, 0xaa8a64],
    formeHorizon: foretHorizon,
    horizon: [0x3f5c46, 0x67826a, 0x96a68c],
    nuages: [0xfff2d8, 0xd2c8b8],
    parois: [[0.84, 0.86, 0.9], [1.14, 1.08, 0.92], 0],
    decor: () => import("./decor/rallyeDoux"),
  },
  ville: {
    // Fin d'après-midi : soleil doré rasant, ombres bleutées ; la pierre rose-beige et les vitres couleur du ciel dominent.
    lumiere: {
      ciel: [0x4f7fc4, 0xa6c2e6, 0xffd8ae],
      brume: [0xefd2bc, 90, 380],
      soleil: [0xffcf94, 2.4],
      hemi: [0xbcd0ff, 0xc8a890, 1.45],
      ambiante: 0.3,
      exposition: 1.0,
      ombre: [0.7, 3],
      ao: 0.3,
      sol: ["#b8a8a0", "#a89a96"],
      silhouettes: 0.45,
    },
    ciel3: { brume: { densite: 0.0028, epaisseur: 18, soleil: 0xffdcb0, force: 0.45 }, nuages: { couverture: 0.3, clair: 0xfff0e0, sombre: 0xc4bcd8, vitesse: 0.002 } },
    soleil: 0.24,
    route: [0x39434f, 0x353f4a],
    rebords: [0xe8e0d4, 0xbcb4ac],
    cloture: [0xe8e0d4, 0xbcb4ac],
    regulier: true,
    remblai: 0x857a7c,
    terre: [0xc4a07c, 0xba9672],
    formeHorizon: villeHorizon,
    horizon: [0xb0919a, 0xc3a8b0, 0xd6c0c2],
    nuages: [0xfff4e8, 0xd4cce6],
    parois: [[0.86, 0.86, 0.96], [1.1, 1.04, 0.96], 0],
    motifSol: "dalles",
    decor: () => import("./decor/villeDoux"),
  },
};
