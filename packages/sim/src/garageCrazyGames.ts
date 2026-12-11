// Lot TCG5 — les déblocages du Garage **sur CrazyGames** (le menu principal : option `menuPrincipal`, adresse d'essai `?menu`). Sur Du Jour, il faut 10 à 30 jours
// joués (`DEBLOCAGES`, garage.ts, qui ne change pas) : trop long ici. Sur CrazyGames, les voitures se gagnent **dans la campagne** (coupes finies, Diamants), calculées
// sur l'appareil à partir des records de la campagne (le build CrazyGames les branchera sur la sauvegarde du compte). Une ligne par voiture, comme `DEBLOCAGES`.
// Fichier léger : il n'importe que des constantes et des types (la campagne, le Garage). Purement cosmétique : rien ici ne touche à la simulation.
import { CIRCUITS_PAR_COUPE, COUPES } from "./campagne";
import { VOITURES_GARAGE, type EtatVoiture, type IdVoiture } from "./garage";

/** Comment une voiture se gagne sur CrazyGames : `defaut` (offerte), `coupe` (finir la coupe `n`, comptée à partir de 1), `diamants` (`nombre` Diamants dans la campagne). */
export type DeblocageCrazyGames = { type: "defaut" } | { type: "coupe"; coupe: number } | { type: "diamants"; nombre: number };

/**
 * **La table (décision de Nathan, lot TCG5)** : la GT (la plus belle modélisation, la voiture de départ) et la civile offertes ; une voiture par coupe finie, sauf la
 * coupe 7, et le proto pour 10 Diamants. Une ligne à changer pour ajuster une règle.
 */
export const DEBLOCAGES_CRAZYGAMES: Readonly<Record<IdVoiture, DeblocageCrazyGames>> = {
  civile: { type: "defaut" },
  fourgon: { type: "coupe", coupe: 2 },
  evolution: { type: "coupe", coupe: 3 },
  rallye: { type: "coupe", coupe: 1 },
  gt: { type: "defaut" },
  roadster: { type: "coupe", coupe: 4 },
  pickup: { type: "coupe", coupe: 5 },
  proto: { type: "diamants", nombre: 10 },
  muscle: { type: "coupe", coupe: 6 },
  monoplace: { type: "coupe", coupe: 8 },
};

/** La voiture de départ sur CrazyGames (celle qu'on a avant tout choix). */
export const VOITURE_DEPART_CRAZYGAMES: IdVoiture = "gt";

/** Ce que la campagne a fait : le nombre de circuits finis de chaque coupe (8 nombres, 0 à 5) et le nombre de Diamants. */
export interface ProgresCampagne {
  finis: readonly number[];
  diamants: number;
}

/** Où en est le joueur pour une voiture : `fait` sur `nombre` (`null` : offerte). Une coupe se compte en circuits finis (sur 5). */
export function avancementCrazyGames(d: DeblocageCrazyGames, p: ProgresCampagne): { fait: number; nombre: number } | null {
  if (d.type === "coupe") return { fait: Math.min(CIRCUITS_PAR_COUPE, Math.max(0, p.finis[d.coupe - 1] ?? 0)), nombre: CIRCUITS_PAR_COUPE };
  if (d.type === "diamants") return { fait: Math.min(d.nombre, Math.max(0, p.diamants)), nombre: d.nombre };
  return null;
}

/** L'état de toutes les voitures sur CrazyGames, dans l'ordre du Garage. */
export function etatGarageCrazyGames(p: ProgresCampagne): EtatVoiture[] {
  return VOITURES_GARAGE.map((id) => {
    const progres = avancementCrazyGames(DEBLOCAGES_CRAZYGAMES[id], p);
    return { id, debloquee: !progres || progres.fait >= progres.nombre, progres };
  });
}

/** Les voitures gagnées sur CrazyGames. */
export const voituresCrazyGames = (p: ProgresCampagne): IdVoiture[] => etatGarageCrazyGames(p).filter((v) => v.debloquee).map((v) => v.id);

/** Les voitures que `apres` gagne et que `avant` n'avait pas (une course de la campagne vient de les débloquer). */
export function nouvellesVoituresCrazyGames(avant: ProgresCampagne, apres: ProgresCampagne): IdVoiture[] {
  const deja = new Set(voituresCrazyGames(avant));
  return voituresCrazyGames(apres).filter((id) => !deja.has(id));
}

/** Une progression vide (rien de fait) : la GT et la civile seulement. */
export const PROGRES_CAMPAGNE_VIDE: ProgresCampagne = Object.freeze({ finis: Object.freeze(Array.from({ length: COUPES }, () => 0)), diamants: 0 });
