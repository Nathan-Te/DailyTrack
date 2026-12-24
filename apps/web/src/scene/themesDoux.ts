// Lot TR2 — **la table du rendu doux, une ligne par thème**. Un thème est « doux » s'il a sa ligne ici, « ancien » sinon : ajouter un thème, c'est ajouter
// une ligne (recette : `docs/regles/web/rendu-doux.md`). À la demande (avec le pas `doux`, `douxJeu.ts`) : ni le premier chargement ni la production ne
// portent ces réglages. Les tables d'origine (`lumiere.ts`, `lumiere3.ts`, `palier1.ts`, `trackMesh.ts`) restent celles de l'ancien rendu.
import type { PaletteName } from "@cdj/sim";
import type { ThemeC } from "./lumiere";
import type { Ciel3 } from "./lumiere3";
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
  /** Les mesas de l'horizon : plan proche, moyen, lointain. */
  horizon: readonly [number, number, number];
  /** Les nuages : blanc du dessus, ombre du dessous. */
  nuages: readonly [number, number];
  /** Le décor doux du thème, à la demande. */
  decor: () => Promise<{ DECOR: ModuleDecor }>;
}

export const THEMES_DOUX: Partial<Record<PaletteName, LigneDouce>> = {
  canyon: {
    // Soleil chaud, ciel bleu, ombres bleutées (le ciel remplit les faces à l'ombre : rien n'y est noir), brume pêche qui détache les plans.
    lumiere: {
      ciel: [0x3b7fd0, 0x8cc0ee, 0xf7d9b8],
      brume: [0xecc2a8, 60, 370],
      soleil: [0xffc188, 2.3],
      hemi: [0xbcc6ff, 0xdb9a68, 1.6],
      ambiante: 0.34,
      exposition: 1.0,
      ombre: [0.75, 4],
      ao: 0.26,
      sol: ["#d8975f", "#c6804d"],
      silhouettes: 0.55,
    },
    ciel3: { brume: { densite: 0.003, epaisseur: 16, soleil: 0xffd2a8, force: 0.4 }, nuages: { couverture: 0.16, clair: 0xffffff, sombre: 0xc9d2ee, vitesse: 0.003 } },
    soleil: 0.34,
    route: [0x596270, 0x545c6a],
    // Ocre et terre cuite : jamais l'orange de la voiture (ΔE 2000 > 12, `test/doux.test.ts`).
    rebords: [0xd08f52, 0xe6b774],
    cloture: [0xc58150, 0xe9bd7e],
    remblai: 0x9c6448,
    terre: [0xc69a6c, 0xbc9064],
    horizon: [0xb47260, 0xbc7a63, 0xc99080],
    nuages: [0xfff8ee, 0xc9cfee],
    decor: () => import("./decor/canyonDoux"),
  },
};
