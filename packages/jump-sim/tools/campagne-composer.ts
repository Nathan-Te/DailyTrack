import { Rng, mixSeed } from "@cdj/core";
import { SLOW_ZONE_TICKS, campagneAlternesOk, campagneHauteur, campagnePool, maxDailyHeight, type CampagneVariante } from "../src/daily";
import { CHECKPOINT_ZONE_VERSION } from "../src/constants";
import { TICK_RATE } from "../src/constants";
import { MONDES_CAMPAGNE, NIVEAUX_CAMPAGNE, NIVEAUX_PAR_MONDE, type PlaceCampagne } from "../src/campagne";
import { ELEMENT_MAX_PIECES, ELEMENT_TAG, isElementPiece } from "../src/daily";
import type { JumpThemeName } from "../src/themes";

// Lot JCG6 — **la composition d'un niveau de la campagne** (outil hors CI : `campagne:choisir`). Compose une suite de morceaux d'un thème visant une durée et un profil d'exigence, sous les règles de
// construction du générateur (les morceaux se prouvent ensuite : `campagneProuver`). Déterministe pour une graine.

/** La durée visée (s) du niveau `niveau` (0 à 7) du monde `monde` (0 à 4) : de 15 s au premier niveau à 31 s au huitième dans le premier monde, une seconde de plus à chaque monde (39 s au dernier niveau du dernier). */
export function dureeVisee(p: PlaceCampagne): number {
  return 15 + p.monde + (p.niveau / 7) * (16 + p.monde);
}

/** L'exigence moyenne visée (de 1 à 5) : elle monte de 1,3 au niveau 1-1 à 3,4 au niveau 5-8, à travers toute la campagne. */
export function exigenceVisee(p: PlaceCampagne): number {
  return 1.3 + (2.1 * (p.monde * NIVEAUX_PAR_MONDE + p.niveau)) / (NIVEAUX_CAMPAGNE - 1);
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

const poolDe = new Map<JumpThemeName, CampagneVariante[][]>();
export function pool(theme: JumpThemeName): CampagneVariante[][] {
  let p = poolDe.get(theme);
  if (!p) {
    p = campagnePool(theme);
    poolDe.set(theme, p);
  }
  return p;
}

const ticksOf = (c: CampagneVariante, premier: boolean): number => (premier ? c.arret : c.elan) + (c.hard && !premier ? SLOW_ZONE_TICKS : 0);

/**
 * Compose un niveau. `dejaVus` : les morceaux déjà posés dans le monde (ils sont moins tirés : la variété d'un monde). Rend `null` si la suite n'aboutit pas (impasse).
 */
export function composer(p: PlaceCampagne, tirage: number, dejaVus: ReadonlyMap<string, number>): Composition | null {
  const theme = MONDES_CAMPAGNE[p.monde]!;
  const rng = new Rng(mixSeed(mixSeed(0x6a636736, p.monde * NIVEAUX_PAR_MONDE + p.niveau), tirage));
  const candidats = pool(theme);
  const cible = dureeVisee(p) * TICK_RATE;
  const exigence = exigenceVisee(p);
  const mecaniques = mecaniqueVisee(p);
  const picks: { id: string; variant: number; c: CampagneVariante }[] = [];
  const ids = new Set<string>();
  const familles = new Set<string>();
  let estimation = 0;
  for (;;) {
    if (picks.length >= 16) return null;
    const premier = picks.length === 0;
    const part = Math.min(1, estimation / cible);
    // Le profil : un peu moins exigeant au début, un peu plus à la fin.
    const but = Math.max(1, Math.min(5, exigence - 0.7 + 1.4 * part));
    const elements = picks.filter((q) => isElementPiece(q.c.tags, theme)).length;
    const mecaPosees = picks.filter((q) => q.c.mechanic !== null).length;
    const reste = Math.max(0, cible - estimation);
    // Le dernier morceau est celui qui franchit la cible : la mécanique du thème doit alors être là (sinon on la force dès que la place manque).
    const forcerMeca = theme !== "foret" || true ? mecaPosees < mecaniques && reste < 7 * TICK_RATE * (mecaniques - mecaPosees) : false;
    const respirations = picks.filter((q) => q.c.tags.includes("respiration")).length;
    const precisionDeSuite = picks.length >= 2 && picks.slice(-2).every((q) => q.c.tags.includes("precision"));
    const liste: { c: CampagneVariante; poids: number }[] = [];
    for (const variantes of candidats) {
      const c0 = variantes[0]!;
      if (ids.has(c0.id) || familles.has(c0.family)) continue;
      if (c0.tags.includes("respiration") && (respirations >= 1 || exigence > 3)) continue;
      if (precisionDeSuite && c0.tags.includes("precision")) continue;
      if (isElementPiece(c0.tags, theme) && elements >= ELEMENT_MAX_PIECES) continue;
      // Sous la hauteur permise (les voies lentes des portions dures réservent de la place au-dessus d'elles).
      const permis = variantes.filter((c) => !(premier && c.hard) && campagneHauteur([...picks.map((q) => q.c), c]) <= maxDailyHeight(CHECKPOINT_ZONE_VERSION) && campagneAlternesOk([...picks, c]));
      if (permis.length === 0) continue;
      const aMeca = permis.filter((c) => c.mechanic !== null);
      const sous = forcerMeca ? aMeca : permis;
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
      const vu = dejaVus.get(c.id) ?? 0;
      poids = Math.max(1, Math.round(poids / (1 + 2 * vu)));
      liste.push({ c, poids });
    }
    if (liste.length === 0) return null;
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
    if (estimation >= cible) {
      if (mecaPosees + (choisi.c.mechanic !== null ? 1 : 0) < mecaniques) {
        // Pas assez de mécanique du thème : un tirage de plus ne l'arrangera pas, on laisse la preuve et le choix juger (la mesure compte les morceaux du thème).
      }
      return { picks: picks.map(({ id, variant }) => ({ id, variant })), estimation };
    }
  }
}
export { ELEMENT_TAG };
