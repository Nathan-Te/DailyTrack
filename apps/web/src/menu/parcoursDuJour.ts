import type { Catalogue } from "@cdj/ui";
import { synchroniserCampagne } from "../campagne/copieServeur";
import { en as TEXTES_EN } from "../catalogue.accueil.menu.en";
import { fr as TEXTES_FR } from "../catalogue.accueil.menu.fr";
import { en as PARCOURS_EN } from "../catalogue.accueil.parcours.en";
import { fr as PARCOURS_FR } from "../catalogue.accueil.parcours.fr";

// Lot PDJ1 — les textes du menu de Track **sur Du Jour** : ceux du menu de CrazyGames pour les tuiles communes, plus les clés `parcours.*` (« Track » et non « Daily Track », « Circuit du jour » et non
// « Défi du jour »). **Un module à part** que `main.ts` n'importe que sous l'option `parcoursDailyTrack` : le build CrazyGames (qui ne l'allume jamais) n'en porte aucune trace (`crazygamesAucuneTrace.test.ts`).
export const TEXTES_PARCOURS: { fr: Catalogue; en: Catalogue } = {
  fr: { ...TEXTES_FR, ...PARCOURS_FR, "arrivee.accueil": PARCOURS_FR["parcours.retour"], "tutoriel.fin.jour": PARCOURS_FR["parcours.fin"], "menu.salon": PARCOURS_FR["parcours.salon"], "menu.jour": PARCOURS_FR["parcours.jour"] },
  en: { ...TEXTES_EN, ...PARCOURS_EN, "arrivee.accueil": PARCOURS_EN["parcours.retour"], "tutoriel.fin.jour": PARCOURS_EN["parcours.fin"], "menu.salon": PARCOURS_EN["parcours.salon"], "menu.jour": PARCOURS_EN["parcours.jour"] },
};

/** Un joueur nouveau : aucune course de Track gardée sur cet appareil (un record `cdj:best:…` : circuit du jour, d'une archive ou de la campagne). Le tutoriel ne se lance qu'à lui, au premier passage. */
export function joueurNouveau(stockage: Pick<Storage, "length" | "key">): boolean {
  try {
    for (let i = 0; i < stockage.length; i++) if (stockage.key(i)?.startsWith("cdj:best:")) return false;
  } catch {
    /* stockage indisponible : un joueur nouveau, le tutoriel se passe d'un geste */
  }
  return true;
}

/** Ce que `main.ts` prête au module (il l'a déjà en mémoire) : **ce module n'importe ni `api`, ni `i18n`, ni `identity`, ni `storage`**, qui sinon se détacheraient du premier chargement en morceaux de plus (octets : `track.horsThree` est au plafond ; même leçon que le lot TCG4). */
export interface OutilsParcours {
  ajouterTextes(textes: { fr: Catalogue; en: Catalogue }): void;
  /** L'API de la page (`apiBase()`) ; `null` sans serveur. */
  base(): string | null;
  playerId(): string;
  stockage: Pick<Storage, "getItem" | "setItem">;
}

/**
 * Relit au serveur la progression de la campagne et en garde la copie sur l'appareil ; vrai si elle a changé. Sans serveur (ou en démonstration, `demo`) : faux. Jamais d'exception.
 * `delaiMs` (> 0) : n'attend pas plus longtemps (le chargement de l'écran de la campagne : hors ligne, on garde les records).
 */
export async function relireCampagne(o: OutilsParcours, delaiMs = 0): Promise<boolean> {
  const base = o.base();
  if (!base || base === "demo") return false;
  const relire = synchroniserCampagne(base, o.playerId(), o.stockage);
  return delaiMs > 0 ? await Promise.race([relire, new Promise<boolean>((fin) => setTimeout(() => fin(false), delaiMs))]) : await relire;
}

/** Prépare le menu de Du Jour (appelé par `main.ts` sous l'option) : sa variante, la relecture de la campagne au serveur à chaque ouverture, et ses textes (après ceux du menu de CrazyGames, qu'ils complètent). */
export function preparer(menu: { preparerMenu(variante: "dujour", relire: () => Promise<boolean>): void }, o: OutilsParcours): void {
  menu.preparerMenu("dujour", () => relireCampagne(o));
  o.ajouterTextes(TEXTES_PARCOURS);
}
