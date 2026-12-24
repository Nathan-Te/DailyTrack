// Lot TR2 — **la table du rendu doux, une ligne par thème**. Un thème est « doux » s'il a sa ligne ici, « ancien » sinon : ajouter un thème, c'est ajouter
// une ligne (recette : `docs/regles/web/rendu-doux.md`). À la demande (avec le pas `doux`, `douxJeu.ts`) : ni le premier chargement ni la production ne
// portent ces réglages. Les tables d'origine (`lumiere.ts`, `lumiere3.ts`, `palier1.ts`, `trackMesh.ts`) restent celles de l'ancien rendu.
import type { PaletteName } from "@cdj/sim";
import type { ThemeC } from "./lumiere";
import type { Ciel3 } from "./lumiere3";
import { banquiseHorizon, colHorizon, collinesHorizon, foretHorizon, lagonHorizon, mesasHorizon, nuitHorizon, stadeHorizon, villeHorizon, volcanHorizon } from "./douxFormes";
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
  formeHorizon: (g: Builder, teintes: readonly [number, number, number], rnd: () => number, crateres?: [number, number, number, number][]) => void;
  horizon: readonly [number, number, number];
  /** Rebords réguliers (même hauteur, couleurs alternées) plutôt que des pierres inégales. */
  regulier?: boolean;
  /** Le dégradé des parois du décor : teinte du pied, teinte du haut (facteurs), force des couches horizontales. */
  parois: readonly [pied: readonly [number, number, number], haut: readonly [number, number, number], couches: number];
  /** Le dessin du sol lointain : nappes fondues (défaut), bandes de tonte, parcelles de champs, dalles. */
  /** `"propre"` : le thème garde son sol (le Lagon : la mer, aux couleurs de `lumiere.sol`). */
  /** `"lave"` (lot TR5) : de la lave franche, des plaques rondes de basalte qui flottent dessus. */
  motifSol?: "bandes" | "parcelles" | "dalles" | "propre" | "lave";
  /** La glace de piste (les blocs de glace), quand le thème en a. */
  glace?: readonly [number, number];
  /** Des couleurs de la piste à remplacer (la neige des bas-côtés, qui brûlait) : `[ancienne, nouvelle]`. */
  remplacer?: readonly (readonly [number, number])[];
  /** Les nuages : blanc du dessus, ombre du dessous. */
  nuages: readonly [number, number];
  /** Lot TR5 : un liseré lumineux sur la face des rebords tournée vers la piste (à gauche, à droite) : la nuit, la route se lit par lui. */
  lisere?: readonly [number, number];
  /** Lot TR5 : le marquage central repeint sans éclairage, dans cette couleur. */
  marquage?: number;
  /** Lot TR5 : des halos de néon sur la route, en alternance. */
  neons?: readonly number[];
  /** Lot TR5 : une grande lune douce et davantage d'étoiles. */
  lune?: number;
  /** Lot TR5 : le décor garde les matières de l'ancien rendu (les fissures de lave du Volcan), à la place du dégradé. */
  stratesAnciennes?: boolean;
  /** Lot TR5 : la hauteur des rebords (m), quand elle est plus basse (le Lagon : l'eau se voit). Présentation seule : la limite de la piste ne bouge pas. */
  rebordHaut?: number;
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
    // Lot TR5 : vert et blanc (le bleu et crème était aussi celui du Canyon : les deux thèmes se ressemblaient).
    rebords: [0x2fae5c, 0xf4f1e8],
    cloture: [0x2fae5c, 0xf4f1e8],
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
      hemi: [0xd4d8e8, 0x8c7050, 1.35],
      ambiante: 0.28,
      exposition: 1.0,
      ombre: [0.8, 3],
      ao: 0.3,
      sol: ["#7d8a48", "#96774c"],
      silhouettes: 0.35,
    },
    ciel3: { brume: { densite: 0.0035, epaisseur: 14, soleil: 0xffd490, force: 0.55 }, nuages: { couverture: 0.12, clair: 0xfff0d0, sombre: 0xc4bca8, vitesse: 0.003 } },
    soleil: 0.2,
    // Lot TR5 : un gris à peine bleuté (le gris chaud de TR4 se lisait brun sous la lumière ambrée, à part des autres routes).
    route: [0x4c586a, 0x475364],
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
      ombre: [0.45, 3],
      ao: 0.3,
      sol: ["#b8a8a0", "#a89a96"],
      silhouettes: 0.45,
    },
    ciel3: { brume: { densite: 0.0028, epaisseur: 18, soleil: 0xffdcb0, force: 0.45 }, nuages: { couverture: 0.3, clair: 0xfff0e0, sombre: 0xc4bcd8, vitesse: 0.002 } },
    soleil: 0.24,
    // Lot TR4 : un asphalte gris-bleu, comme au Canyon (le bleu nuit d'avant se lisait noir). Lot TR5 : un ton plus foncé, les obstacles d'acier et les points
    // de passage s'en détachent de nouveau.
    route: [0x4e5e68, 0x495963],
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
  lagon: {
    // Grand soleil de vacances : soleil haut et doré, ciel bleu vif, ombres courtes ; l'eau turquoise claire et le sable blond dominent.
    lumiere: {
      ciel: [0x1478dc, 0x66c2f2, 0xd6f4f4],
      brume: [0xd2f0f2, 220, 720],
      soleil: [0xfff2d4, 2.6],
      hemi: [0xd4f0ff, 0xf0d49a, 1.2],
      ambiante: 0.24,
      exposition: 1.0,
      ombre: [0.8, 2],
      ao: 0.24,
      sol: ["#52e6cc", "#149ad6"],
      silhouettes: 0.12,
      talus: 0xf0d696,
      eau: 0.5,
    },
    ciel3: { brume: { densite: 0.0011, epaisseur: 8, soleil: 0xffecc4, force: 0.3 }, nuages: { couverture: 0.2, clair: 0xffffff, sombre: 0xbcd6f0, vitesse: 0.006 } },
    soleil: 0.7,
    route: [0x4c5664, 0x47515e],
    rebordHaut: 0.6,
    rebords: [0x2c9cc0, 0xf8f2e2],
    cloture: [0x2c9cc0, 0xf8f2e2],
    regulier: true,
    remblai: 0xc4a674,
    terre: [0xc9a273, 0xbf986a],
    formeHorizon: lagonHorizon,
    horizon: [0x3c9a60, 0x66b0a0, 0x9cccd2],
    nuages: [0xffffff, 0xcce2f4],
    parois: [[0.9, 0.9, 0.96], [1.08, 1.06, 1], 0],
    motifSol: "propre",
    decor: () => import("./decor/lagonDoux"),
  },
  // Le Col alpin (palette « alpin »).
  alpin: {
    // Fin de matinée, air vif : soleil franc et blanc, ciel bleu profond, ombres nettes et fraîches ; le vert des alpages et le blanc des sommets dominent.
    lumiere: {
      ciel: [0x1c60c8, 0x66a8ec, 0xe2f2fc],
      brume: [0xd8ecfa, 160, 540],
      soleil: [0xfff4e2, 2.5],
      hemi: [0xc6deff, 0x86a860, 1.3],
      ambiante: 0.26,
      exposition: 1.0,
      ombre: [0.85, 2],
      ao: 0.28,
      sol: ["#74b252", "#94c262"],
      silhouettes: 0.2,
    },
    ciel3: { brume: { densite: 0.0016, epaisseur: 18, soleil: 0xfff4e0, force: 0.25 }, nuages: { couverture: 0.2, clair: 0xffffff, sombre: 0xb4c8e8, vitesse: 0.004 } },
    soleil: 0.56,
    route: [0x505a68, 0x4b5562],
    rebords: [0xb4804e, 0xf2ecde],
    cloture: [0xb4804e, 0xf2ecde],
    regulier: true,
    remblai: 0x86888e,
    terre: [0xc4a078, 0xba966e],
    formeHorizon: colHorizon,
    horizon: [0x4c8656, 0x7890b4, 0xa4bada],
    nuages: [0xffffff, 0xc8daf4],
    parois: [[0.86, 0.88, 0.96], [1.08, 1.08, 1.04], 0],
    glace: [0x96d2e6, 0x8ac6dc],
    remplacer: [[0xf4f8fc, 0xe6ecf4], [0xe9f0f7, 0xdae4f0]],
    decor: () => import("./decor/colDoux"),
  },
  // La Banquise (palette « neige »).
  neige: {
    // Lumière froide et rasante : un soleil très bas, rosé, ombres longues et bleues ; le blanc cassé de la neige et le bleu de la glace dominent.
    lumiere: {
      ciel: [0x3f70b4, 0x94bae6, 0xf8ddd4],
      brume: [0xd4e0f2, 80, 340],
      soleil: [0xffe8d6, 2.3],
      hemi: [0xd2e6ff, 0xaab8d0, 1.4],
      ambiante: 0.24,
      exposition: 1.0,
      ombre: [0.8, 3],
      ao: 0.3,
      sol: ["#eef1f4", "#d4e2f0"],
      silhouettes: 0.4,
    },
    ciel3: { brume: { densite: 0.0038, epaisseur: 14, soleil: 0xffdccc, force: 0.4 }, nuages: { couverture: 0.3, clair: 0xffefe8, sombre: 0xb4c4e4, vitesse: 0.002 } },
    soleil: 0.22,
    // Lot TR5 : la route un ton plus foncée et des rebords d'un bleu plus clair : ils s'en détachent (contraste 1,43 avant).
    route: [0x525e6e, 0x4d5968],
    rebords: [0x6fb0f4, 0xeaeef6],
    cloture: [0x6fb0f4, 0xeaeef6],
    regulier: true,
    remblai: 0x8696b8,
    terre: [0xb8a08a, 0xae9680],
    formeHorizon: banquiseHorizon,
    horizon: [0x4f9ccc, 0x72a6da, 0x94b8e6],
    nuages: [0xfff4ee, 0xc2d0ee],
    parois: [[0.82, 0.86, 1], [1.06, 1.05, 1.04], 0],
    glace: [0x86d6de, 0x7acad6],
    remplacer: [[0xf4f8fc, 0xe2e9f4], [0xe9f0f7, 0xd4deee]],
    decor: () => import("./decor/banquiseDoux"),
  },
  nuit: {
    // Une nuit bleue et profonde : le ciel reste sombre (étoiles, grande lune douce) ; une lune bleutée et un ciel bleu modèlent les formes, les lampadaires
    // et les néons posent des halos sur la route ; la route se lit par son marquage et les liserés lumineux des rebords.
    lumiere: {
      ciel: [0x030826, 0x0b1850, 0x22387e],
      brume: [0x14235a, 60, 300],
      soleil: [0xa8c0ff, 0.95],
      hemi: [0x5a74c8, 0x1c2048, 0.85],
      ambiante: 0.16,
      exposition: 1.0,
      ombre: [0.45, 3],
      ao: 0.3,
      sol: ["#101c48", "#182a62"],
      silhouettes: 0.15,
      lampes: { couleur: 0xffb45c, nombre: 4, intensite: 320, portee: 28 },
    },
    ciel3: { brume: { densite: 0.0028, epaisseur: 10, soleil: 0x9cb4ff, force: 0.25 }, nuages: { couverture: 0.22, clair: 0x32468c, sombre: 0x0c1440, vitesse: 0.003 } },
    soleil: 0.3,
    route: [0x46507a, 0x404a70],
    rebords: [0xb8c8ff, 0x7486d0],
    cloture: [0xb8c8ff, 0x7486d0],
    regulier: true,
    remblai: 0x283260,
    terre: [0x6a5c70, 0x62546a],
    formeHorizon: nuitHorizon,
    horizon: [0x101b4a, 0x172862, 0x22367a],
    nuages: [0x2c3c7c, 0x141e52],
    parois: [[0.82, 0.86, 1.05], [1.1, 1.1, 1.18], 0],
    lisere: [0x4ae8ff, 0xff6ad8],
    marquage: 0xc8ccf0,
    neons: [0x35d8ff, 0xff4fd0],
    lune: 0xe8eeff,
    decor: () => import("./decor/nuitDoux"),
  },
  volcan: {
    // Crépuscule rouge sombre : le ciel va du prune au rouge braise ; la lave, en contrebas et dans ses bassins, éclaire tout par-dessous.
    lumiere: {
      ciel: [0x14050f, 0x4c0f20, 0xb42c18],
      brume: [0x571a20, 140, 540],
      soleil: [0xffc4ac, 1.9],
      hemi: [0xc4bcdc, 0xf0401c, 1.1],
      ambiante: 0.16,
      exposition: 1.0,
      ombre: [0.6, 3],
      ao: 0.35,
      sol: ["#ffa01a", "#c81410"],
      silhouettes: 0.12,
      solLumineux: 1.5,
      eclatDecor: 1.35,
      talus: 0x221c26,
    },
    ciel3: { brume: { densite: 0.0022, epaisseur: 10, soleil: 0xff6a30, force: 0.4 }, nuages: { couverture: 0.35, clair: 0x8a2838, sombre: 0x1c0814, vitesse: 0.003 } },
    soleil: 0.26,
    route: [0x6e6a76, 0x67636f],
    // Du basalte seul au bord de la route : plus de bandes jaunes, qui se lisaient comme des plaques.
    rebords: [0x211e28, 0x342c36],
    cloture: [0x211e28, 0x342c36],
    remblai: 0x3a1410,
    terre: [0x8a6450, 0x805c4a],
    formeHorizon: volcanHorizon,
    horizon: [0x190c14, 0x2e101a, 0x4c1620],
    nuages: [0x7a2434, 0x2a0c1a],
    parois: [[1.2, 0.85, 0.75], [0.95, 0.92, 1.05], 0],
    motifSol: "lave",
    // Un liseré de cendre claire (jamais la couleur de la lave) : le bord de la piste se lit sur le basalte.
    lisere: [0xf2e2dc, 0xf2e2dc],
    stratesAnciennes: true,
    // Des rebords bas : la lave des vasques et du sol se voit par-dessus.
    rebordHaut: 0.6,
    decor: () => import("./decor/volcanDoux"),
  },
};
