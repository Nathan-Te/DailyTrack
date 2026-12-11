import { replayTicks, type Replay, type ReplayRun } from "@cdj/sim";

// Lot PCG2 (plateforme et Track) — **l'anti-triche des fantômes de la campagne.** Les rediffusions des fantômes des médailles sont **publiques** (le jeu les charge pour les montrer : `packages/sim/src/campagne-fantomes/`),
// comme la course du pilote d'un circuit de la campagne, que la page calcule. Qui les renvoie telles quelles décroche la médaille et une place sans avoir joué : le serveur **refuse une course dont les commandes sont celles d'un
// fantôme sur presque tous les pas** (409 `campaign_ghost_copy`). Le refus des copies du jour (`copies.ts`, lot R9) ne suffit pas ici : il compare des empreintes de séries entières, et une copie retouchée en un pas a une autre empreinte.
// Règle, seuil mesuré et limites : `docs/track/campagne-lot-tcg4.md`, « Classement des circuits (PCG2) » ; mesure : `npm run measure:copie-fantomes -w @cdj/api`.
//
// **La ressemblance** de la course envoyée à un fantôme = la part des pas de la course envoyée dont les quatre commandes (volant, gaz, frein, reprise) sont **identiques** à celles du fantôme au pas correspondant.
// Deux précautions contre les copies qui se déguisent sans rien changer à la course : les pas du début où rien n'est commandé sont écartés des deux côtés (partir une seconde plus tard donne la même course, décalée), et le
// fantôme peut être décalé de quelques pas par fenêtre d'une seconde (une pause d'un pas au milieu d'une course décale tout ce qui suit). Elle ne dit rien d'une course *réécrite* qui rendrait un autre tracé : celle-là est une autre course
// (et un jeu de commandes plausibles, lot L-ROB de `copies.ts`, reste à faire).

/** Au-delà de cette ressemblance (part des pas identiques à un fantôme), la course est refusée. Mesure : `docs/track/campagne-lot-tcg4.md`. */
export const SEUIL_COPIE_FANTOME = 0.8;
/** Le fantôme peut être décalé jusqu'à ce nombre de pas (1/60 s) dans chaque fenêtre. */
export const DECALAGE_MAX = 6;
/** La fenêtre (pas) où le décalage est choisi : une seconde. */
export const FENETRE = 60;

/** Les commandes de chaque pas, une valeur par pas (les quatre commandes réunies : deux pas sont identiques quand leurs valeurs le sont). */
export function pasDeCommandes(runs: readonly ReplayRun[], jusqua = Infinity): Float64Array {
  let n = 0;
  for (const r of runs) n += r.count;
  n = Math.min(n, jusqua);
  const out = new Float64Array(n);
  let i = 0;
  for (const r of runs) {
    const v = valeur(r);
    for (let k = 0; k < r.count && i < n; k++) out[i++] = v;
  }
  return out;
}

const valeur = (r: ReplayRun): number => (((r.steer + 1024) * 2048 + r.throttle) * 2048 + r.brake) * 2 + (r.respawn ? 1 : 0);
/** La valeur d'un pas où rien n'est commandé. */
const NEUTRE = valeur({ count: 1, steer: 0, throttle: 0, brake: 0, respawn: 0 });

/** Sans les pas du début où rien n'est commandé. */
function sansDebutNeutre(pas: Float64Array): Float64Array {
  let d = 0;
  while (d < pas.length && pas[d] === NEUTRE) d++;
  return pas.subarray(d);
}

/**
 * La ressemblance (0 à 1) de la course envoyée à un fantôme : la part de ses pas dont les commandes sont celles du fantôme (au même pas, ou décalé d'au plus `decalage` pas dans la fenêtre de `fenetre` pas).
 * `course` : les commandes jusqu'à l'arrivée (`pasDeCommandes(runs, ticks)`).
 */
export function ressemblanceCommandes(course: Float64Array, fantome: Float64Array, decalage = DECALAGE_MAX, fenetre = FENETRE): number {
  const a = sansDebutNeutre(course);
  const g = sansDebutNeutre(fantome);
  if (a.length === 0) return 0;
  let identiques = 0;
  for (let debut = 0; debut < a.length; debut += fenetre) {
    const fin = Math.min(a.length, debut + fenetre);
    let meilleur = 0;
    for (let s = -decalage; s <= decalage; s++) {
      let n = 0;
      for (let t = debut; t < fin; t++) {
        const j = t + s;
        if (a[t] === (j >= 0 && j < g.length ? g[j]! : NEUTRE)) n++;
      }
      if (n > meilleur) meilleur = n;
    }
    identiques += meilleur;
  }
  return identiques / a.length;
}

/** Les commandes d'une rediffusion jusqu'à `jusqua` pas. */
export const commandesDe = (replay: Replay, jusqua = replayTicks(replay)): Float64Array => pasDeCommandes(replay.runs, jusqua);

/** La plus forte ressemblance de `course` à une des références (fantômes, pilote), et laquelle. */
export function plusProche(course: Float64Array, references: ReadonlyMap<string, Float64Array>, decalage = DECALAGE_MAX, fenetre = FENETRE): { nom: string; ressemblance: number } | null {
  let best: { nom: string; ressemblance: number } | null = null;
  for (const [nom, ref] of references) {
    const r = ressemblanceCommandes(course, ref, decalage, fenetre);
    if (!best || r > best.ressemblance) best = { nom, ressemblance: r };
  }
  return best;
}
