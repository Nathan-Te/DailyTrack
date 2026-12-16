// Lot TCG5 — les déblocages du Garage **sur CrazyGames** (le menu principal : option `menuPrincipal`, adresse d'essai `?menu`). Sur Du Jour, il faut 10 à 30 jours
// joués (`DEBLOCAGES`, garage.ts, qui ne change pas) : trop long ici. Sur CrazyGames, les voitures se gagnent **dans la campagne** (coupes finies, Diamants), calculées
// sur l'appareil à partir des records de la campagne (le build CrazyGames les branchera sur la sauvegarde du compte). Une ligne par voiture, comme `DEBLOCAGES`.
// Fichier léger : il n'importe que des constantes et des types (la campagne, le Garage). Purement cosmétique : rien ici ne touche à la simulation.
import { CIRCUITS_PAR_COUPE, COUPES, REGISTRE_CAMPAGNE } from "./campagne";
import { VOITURES_GARAGE, VOITURE_PAR_DEFAUT, voitureLue, type EtatVoiture, type IdVoiture, type ProgresGarage, type VoitureDeCourse } from "./garage";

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

/**
 * Lot TCG9 — **la progression de la campagne telle que le serveur la lit** : les meilleurs temps d'un joueur par circuit (`campaign_runs` : `circuit` « 1-1 » à « 8-5 », `ms`). Même règle que
 * le jeu (`progresDe`, `regleCrazyGames.ts`) : une coupe compte finie quand son dernier circuit l'est, avant cela ses circuits finis (4 au plus) ; un Diamant = un temps au seuil Diamant figé du registre.
 */
export function progresCampagneDesTemps(temps: readonly { circuit: string; ms: number }[]): ProgresCampagne {
  const faits = Array.from({ length: COUPES }, () => new Set<number>());
  let diamants = 0;
  for (const t of temps) {
    const [c, n] = t.circuit.split("-").map(Number) as [number, number];
    const circuit = REGISTRE_CAMPAGNE.coupes[c - 1]?.circuits[n - 1];
    if (!circuit || !Number.isInteger(t.ms)) continue;
    faits[c - 1]!.add(n);
    if (t.ms <= circuit.medailles.author) diamants++;
  }
  const finis = faits.map((f) => (f.has(CIRCUITS_PAR_COUPE) ? CIRCUITS_PAR_COUPE : Math.min(CIRCUITS_PAR_COUPE - 1, f.size)));
  return { finis, diamants };
}

/**
 * Lot TCG9 — **la voiture d'une course sur le service CrazyGames** : celle qu'annonce le jeu si `DEBLOCAGES_CRAZYGAMES` la donne à ce joueur (la GT et la civile : d'office), sinon la Sparrow en
 * orange. (Sur Du Jour, c'est `voitureAutorisee`, selon le Garage de Du Jour : la GT y est une voiture à gagner en 30 jours.) Une donnée à part, jamais dans la rediffusion.
 */
export function voitureAutoriseeCrazyGames(brut: unknown, progres: ProgresCampagne): VoitureDeCourse {
  const v = voitureLue(brut);
  if (!v) return { ...VOITURE_PAR_DEFAUT };
  return voituresCrazyGames(progres).includes(v.id) ? v : { ...VOITURE_PAR_DEFAUT };
}

/**
 * Lot PDJ1 — **le Garage de Du Jour avec la campagne** : sur Du Jour, une voiture est débloquée par ses règles (`DEBLOCAGES` : jours joués, médailles) **ou** par la campagne, « selon ce qui vient en
 * premier ». Seules comptent les voitures **gagnées** dans la campagne (une coupe finie, des Diamants) : celles que la table CrazyGames offre d'office (`defaut` : la GT, la civile) ne sont pas
 * gagnées là, la GT reste à 10 jours joués sur Du Jour. Rien ne se reverrouille : la progression d'une campagne ne recule jamais (le meilleur temps d'un circuit ne s'efface pas).
 */
export const voituresGagneesParLaCampagne = (p: ProgresCampagne): IdVoiture[] => etatGarageCrazyGames(p).filter((v) => v.debloquee && DEBLOCAGES_CRAZYGAMES[v.id].type !== "defaut").map((v) => v.id);

/** Cette voiture est-elle gagnée par cette progression de la campagne (Du Jour, lot PDJ1) ? */
export const gagneeParLaCampagne = (id: IdVoiture, p: ProgresCampagne): boolean => voituresGagneesParLaCampagne(p).includes(id);

/** Une voiture est-elle offerte d'office sur CrazyGames (la GT, la civile) : aucune lecture de la progression n'est alors nécessaire. */
export const voitureOfferte = (id: IdVoiture): boolean => DEBLOCAGES_CRAZYGAMES[id]?.type === "defaut";
