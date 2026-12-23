import { Rng, mixSeed } from "@cdj/core";
import { SLOW_ZONE_TICKS, campagneAlternesOk, campagneHauteur, campagnePool, maxDailyHeight, type CampagneVariante } from "../src/daily";
import { CHECKPOINT_ZONE_VERSION, JUMP_SIM_VERSION, TICK_RATE } from "../src/constants";
import { MONDES_CAMPAGNE, NIVEAUX_PAR_MONDE, type PlaceCampagne } from "../src/campagne";
import { ELEMENT_MAX_PIECES, ELEMENT_TAG, isElementPiece } from "../src/daily";
import { MONTEE_PAR_MORCEAU, aUnChoix, aUneMontee } from "../src/dispositions";
import type { JumpThemeName } from "../src/themes";

// Lot JCG6 — **la composition d'un niveau de la campagne** (outil hors CI : `campagne:choisir`). Compose une suite de morceaux d'un thème visant une durée et un profil d'exigence, sous les règles de
// construction du générateur (les morceaux se prouvent ensuite : `campagneProuver`). Déterministe pour une graine.

/** La durée visée (s) du niveau `niveau` (0 à 7) du monde `monde` (0 à 4) : de 15 s au premier niveau à 31 s au huitième dans le premier monde, une seconde de plus à chaque monde (39 s au dernier niveau du dernier). */
export function dureeVisee(p: PlaceCampagne): number {
  return 15 + p.monde + (p.niveau / 7) * (16 + p.monde);
}

/** L'exigence moyenne visée (de 1 à 5) : elle monte de 1,3 au niveau 1-1 à 3,4 au niveau 5-8, à travers toute la campagne. */
export function exigenceVisee(p: PlaceCampagne): number {
  return 1.3 + (2.1 * (p.monde * NIVEAUX_PAR_MONDE + p.niveau)) / 39;
}

/** Le nombre de morceaux de la mécanique du thème visé : un seul au début du premier monde, deux ensuite, trois dans les derniers niveaux d'un monde. */
export function mecaniqueVisee(p: PlaceCampagne): number {
  return p.niveau < 2 && p.monde === 0 ? 1 : p.niveau < 6 ? 2 : 3;
}

export interface Composition {
  picks: { id: string; variant: number }[];
  /** La durée estimée (pas) : la somme des solutions entre leurs entrées et leurs sorties. */
  estimation: number;
}

/**
 * Lot JCG8 — **le programme d'une place** : ce que le lot décide pour un niveau remplacé ou neuf (la relecture de la campagne). Sans programme, `composer` se conduit comme au lot JCG6 (profil d'exigence et
 * de durée de la place) ; avec lui, la difficulté composite visée (`exigence × 10 + 3 × morts + durée / 2`, celle du registre) donne l'exigence moyenne visée, et :
 *   - `forcer` : des groupes de morceaux, **au moins un de chaque groupe** est posé (une nouveauté qu'on découvre ici, ou une combinaison) ;
 *   - `exigenceMax` : plafond d'exigence d'une variante (un niveau où l'on découvre est doux) ; `eviter` : morceaux à ne pas reprendre (déjà trop vus) ; `sansEtiquettes` : étiquettes écartées ;
 *   - `mecaniques` : nombre de morceaux de la mécanique du thème ; `canonsMax` : au plus tant de morceaux à canon ou à ennemi.
 */
export interface Programme {
  place: string;
  difficulte: number;
  /** Durée visée de l'auteur, en secondes. */
  duree: number;
  forcer?: string[][];
  exigenceMax?: number;
  eviter?: string[];
  sansEtiquettes?: string[];
  mecaniques?: number;
  canonsMax?: number;
  /** Exigence maximale d'une variante des morceaux de `forcer` (un niveau où l'on découvre est doux). */
  plafondForces?: number;
  /** Aucune variante propre au thème (la mécanique d'origine : le vent de la forêt, le givre…) : le premier contact n'a que des morceaux communs. */
  sansMecanique?: boolean;
  /** Lot JCG12 : étiquettes écartées même dans les groupes `forcer` (les mécaniques pas encore présentées). */
  interdits?: string[];
  /** Lot JCG12 : la forme voulue (`dispositions.ts`) : une montée (trois morceaux qui grimpent à la suite) ou un choix de chemin (deux portions dures à la suite, chacune avec sa voie lente). */
  forme?: "montee" | "choix";
  /** Ce qu'on y découvre (pour le rapport). */
  nouveaute?: string;
}

/** Les morts moyennes supposées d'un joueur fictif pour passer de la difficulté composite à l'exigence visée. */
const MORTS_SUPPOSEES = 0.8;
/** L'exigence moyenne visée par une difficulté composite et une durée. */
export const exigenceDeProgramme = (p: Pick<Programme, "difficulte" | "duree">): number => Math.max(1, (p.difficulte - 0.5 * p.duree - 3 * MORTS_SUPPOSEES) / 10);

/** Les morceaux « à canon ou à ennemi » (les étiquettes `canon` et `ennemi` de JC1) : au plus `canonsMax` par niveau. */
const estCanon = (c: Pick<CampagneVariante, "tags">): boolean => c.tags.includes("canon") || c.tags.includes("ennemi");

const poolDe = new Map<string, CampagneVariante[][]>();
/** Les morceaux d'un thème à la version de simulation `version` (par défaut celle des niveaux du lot JCG6, 14 ; les niveaux neufs se tirent à `JUMP_SIM_VERSION`, canons, ennemis et Désert compris). */
export function pool(theme: JumpThemeName, version = CHECKPOINT_ZONE_VERSION): CampagneVariante[][] {
  const clef = `${theme}:${version}`;
  let p = poolDe.get(clef);
  if (!p) {
    p = campagnePool(theme, version);
    poolDe.set(clef, p);
  }
  return p;
}
export { JUMP_SIM_VERSION };

const ticksOf = (c: CampagneVariante, premier: boolean): number => (premier ? c.arret : c.elan) + (c.hard && !premier ? SLOW_ZONE_TICKS : 0);

/**
 * Compose un niveau. `dejaVus` : les morceaux déjà posés dans le monde (ils sont moins tirés : la variété d'un monde). Rend `null` si la suite n'aboutit pas (impasse).
 * Avec un `programme` (lot JCG8) : le niveau se tire à `JUMP_SIM_VERSION` (canons, ennemis et Désert au catalogue) et suit ce programme (voir `Programme`).
 */
export function composer(p: PlaceCampagne, tirage: number, dejaVus: ReadonlyMap<string, number>, programme?: Programme): Composition | null {
  const theme = MONDES_CAMPAGNE[p.monde]!;
  const rng = new Rng(mixSeed(mixSeed(programme ? 0x6a636738 : 0x6a636736, p.monde * NIVEAUX_PAR_MONDE + p.niveau), tirage));
  const candidats = pool(theme, programme ? JUMP_SIM_VERSION : CHECKPOINT_ZONE_VERSION);
  const cible = (programme ? programme.duree : dureeVisee(p)) * TICK_RATE;
  const exigence = programme ? exigenceDeProgramme(programme) : exigenceVisee(p);
  const mecaniques = programme?.mecaniques ?? mecaniqueVisee(p);
  const picks: { id: string; variant: number; c: CampagneVariante }[] = [];
  const ids = new Set<string>();
  const familles = new Set<string>();
  const groupes = programme?.forcer ?? [];
  const eviter = new Set(programme?.eviter ?? []);
  const sans = programme?.sansEtiquettes ?? [];
  let estimation = 0;
  // Lot JCG12 : un groupe écrit deux fois demande deux morceaux différents.
  const restantsDe = (): string[][] => {
    const pris = new Set<string>();
    return groupes.filter((g) => {
      const q = picks.find((x) => g.includes(x.id) && !pris.has(x.id));
      if (q) pris.add(q.id);
      return !q;
    });
  };
  const groupesPoses = (): boolean => restantsDe().length === 0;
  const hauteurMax = maxDailyHeight(programme ? JUMP_SIM_VERSION : CHECKPOINT_ZONE_VERSION);
  const formeFaite = (): boolean =>
    programme?.forme === "montee" ? aUneMontee(picks.map((q) => ({ montee: q.c.entryRow - q.c.exitRow }))) : programme?.forme === "choix" ? aUnChoix(picks.map((q, k) => ({ dure: k > 0 && q.c.hard }))) : true;
  // La forme commence au hasard dans le premier tiers, et ses morceaux se suivent.
  const debutForme = 1 + rng.int(3);
  for (;;) {
    if (picks.length >= 16) return null;
    const premier = picks.length === 0;
    const part = Math.min(1, estimation / cible);
    // Le profil : un peu moins exigeant au début, un peu plus à la fin.
    const but = Math.max(1, Math.min(5, exigence - 0.7 + 1.4 * part));
    const elements = picks.filter((q) => isElementPiece(q.c.tags, theme)).length;
    const mecaPosees = picks.filter((q) => q.c.mechanic !== null).length;
    const canons = picks.filter((q) => estCanon(q.c)).length;
    const reste = Math.max(0, cible - estimation);
    // Le dernier morceau est celui qui franchit la cible : la mécanique du thème doit alors être là (sinon on la force dès que la place manque).
    const forcerMeca = mecaPosees < mecaniques && reste < 7 * TICK_RATE * (mecaniques - mecaPosees);
    // Les groupes de morceaux à poser : un de chaque ; on les force dès que la place manque.
    const restants = restantsDe();
    const forcerGroupes = restants.length > 0 && reste < 9 * TICK_RATE * restants.length;
    const respirations = picks.filter((q) => q.c.tags.includes("respiration")).length;
    const precisionDeSuite = picks.length >= 2 && picks.slice(-2).every((q) => q.c.tags.includes("precision"));
    const enForme = !formeFaite() && picks.length >= debutForme;
    const convient = (c: CampagneVariante): boolean => !enForme || (programme?.forme === "montee" ? c.entryRow - c.exitRow >= (picks.length - debutForme >= 2 ? 6 : MONTEE_PAR_MORCEAU) : c.hard);
    const liste: { c: CampagneVariante; poids: number }[] = [];
    for (const variantes of candidats) {
      const c0 = variantes[0]!;
      if (ids.has(c0.id) || familles.has(c0.family)) continue;
      const dansGroupe = restants.some((g) => g.includes(c0.id));
      if (eviter.has(c0.id) || (!dansGroupe && sans.some((t) => c0.tags.includes(t as never)))) continue;
      if (programme?.interdits?.some((t) => c0.tags.includes(t as never))) continue;
      if (forcerGroupes && !enForme && !dansGroupe) continue;
      if (c0.tags.includes("respiration") && (respirations >= 1 || exigence > 3) && !dansGroupe) continue;
      if (precisionDeSuite && c0.tags.includes("precision")) continue;
      if (isElementPiece(c0.tags, theme) && elements >= ELEMENT_MAX_PIECES) continue;
      if (estCanon(c0) && canons >= (programme?.canonsMax ?? 2)) continue;
      // Sous la hauteur permise (les voies lentes des portions dures réservent de la place au-dessus d'elles).
      const permis = variantes.filter(
        (c) => !(premier && c.hard) && convient(c) && (programme?.exigenceMax === undefined || (enForme && programme.forme === "choix") || c.exigence <= programme.exigenceMax) && (!programme?.sansMecanique || c.mechanic === null || dansGroupe) && (!dansGroupe || programme?.plafondForces === undefined || c.exigence <= programme.plafondForces) && campagneHauteur([...picks.map((q) => q.c), c]) <= hauteurMax && campagneAlternesOk([...picks, c]),
      );
      if (permis.length === 0) continue;
      const aMeca = permis.filter((c) => c.mechanic !== null);
      const sous = forcerMeca && !dansGroupe ? aMeca : permis;
      if (sous.length === 0) continue;
      // La variante la plus proche du but ; à égalité, au hasard.
      let meilleures: CampagneVariante[] = [];
      let ecart = Infinity;
      for (const c of sous) {
        const e = Math.abs(c.exigence - but);
        if (e < ecart - 1e-9) {
          ecart = e;
          meilleures = [c];
        } else if (Math.abs(e - ecart) < 1e-9) meilleures.push(c);
      }
      const c = meilleures.length === 1 ? meilleures[0]! : rng.pick(meilleures);
      let poids = ecart <= 0.01 ? 8 : ecart <= 1 ? 5 : ecart <= 2 ? 2 : 1;
      if (c.mechanic !== null && mecaPosees < mecaniques) poids *= 3;
      if (dansGroupe) poids *= 12;
      const vu = dejaVus.get(c.id) ?? 0;
      poids = Math.max(1, Math.round(poids / (1 + 2 * vu)));
      liste.push({ c, poids });
    }
    if (liste.length === 0) {
      if (process.env.JCG8_DEBUG) console.log(`impasse ${p.monde + 1}-${p.niveau + 1} après ${picks.map((q) => q.id).join(" ")} (${(estimation / TICK_RATE).toFixed(1)} s sur ${(cible / TICK_RATE).toFixed(1)}, groupes restants ${restants.length}, forcerGroupes ${forcerGroupes})`);
      return null;
    }
    let total = 0;
    for (const x of liste) total += x.poids;
    let r = rng.int(total);
    let choisi = liste[0]!;
    for (const x of liste) {
      if (r < x.poids) {
        choisi = x;
        break;
      }
      r -= x.poids;
    }
    picks.push({ id: choisi.c.id, variant: choisi.c.variant, c: choisi.c });
    ids.add(choisi.c.id);
    familles.add(choisi.c.family);
    estimation += ticksOf(choisi.c, premier);
    // La suite n'est finie que quand la cible est franchie **et** que tous les groupes sont posés (sinon un tirage de plus).
    if (estimation >= cible && formeFaite() && groupesPoses()) return { picks: picks.map(({ id, variant }) => ({ id, variant })), estimation };
  }
}
export { ELEMENT_TAG };
