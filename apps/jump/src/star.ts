import { Art } from "./artKit";

// Lot JCG9 — **l'étoile de campagne**, dessin et animation (logique pure : `starArt.ts` en fait des objets Three.js ; la simulation ne connaît ni la couleur ni le mouvement).
//   - **Couleur** : un or franc, très clair au centre, cerné d'un violet presque noir. Ni rouge (réservé aux dangers : `test/etoiles.test.ts` vérifie la teinte), ni confondue avec le personnage :
//     le personnage est un carré jaune, l'étoile est une étoile à cinq branches qui **flotte et scintille**. Lisible sur le ciel et chaque plan des six thèmes : le plein à 3:1, ou bien le cerne
//     à 3:1 sur ce fond et le plein à 3:1 de son cerne.
//   - **Taille** : le plein occupe `STAR_RADIUS` tuile de rayon (la boîte de ramassage de la simulation fait 0,75 tuile de côté : le dessin la remplit à peu près), le cerne dépasse de `STAR_OUTLINE`.
//   - **Mouvement** : un léger flottement vertical et un battement d'échelle (`starBob`) ; sans mouvement (« Réduire les effets », `?fx=off`) l'étoile est posée tout droit, immobile.
//   - **Ramassage** : un anneau qui s'élargit en s'éteignant et huit éclats qui partent en rond (`starBurst`), 0,45 s ; sans mouvement : rien, l'étoile disparaît simplement.
//   Aucune secousse de caméra (réservées à la mort, lot 14).

export const STAR_LOOK = {
  fill: 0xffd84a,
  light: 0xfff6c4,
  shade: 0xe39a12,
  outline: 0x1a1236,
  halo: 0xfff0a0,
} as const;

/** Rayon des pointes du plein et du cerne (tuiles), rayon creux (part du rayon des pointes). */
export const STAR_RADIUS = 0.4;
export const STAR_OUTLINE = 0.06;
export const STAR_INNER = 0.48;
export const STAR_POINTS = 5;

/** Les points d'une étoile à `n` branches (pointe en haut), de rayon extérieur `r` et creux `r × inner`, autour de (0, 0) ; tournée de `rot` rad. */
export function starPoints(r: number, inner = STAR_INNER, n = STAR_POINTS, rot = 0): number[] {
  const pts: number[] = [];
  for (let k = 0; k < n * 2; k++) {
    const a = Math.PI / 2 + rot + (k * Math.PI) / n;
    const rr = k % 2 === 0 ? r : r * inner;
    pts.push(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  return pts;
}

/** La géométrie d'une étoile, centrée en (0, 0) : le cerne, le plein, un côté plus sombre et un cœur clair. */
export function buildStarArt(): Art {
  const art = new Art();
  const L = STAR_LOOK;
  art.fan(0, 0, starPoints(STAR_RADIUS + STAR_OUTLINE, STAR_INNER * 0.92), 0, L.outline, L.outline);
  art.fan(0, 0, starPoints(STAR_RADIUS), 0.01, L.fill, L.fill);
  // Les facettes basses, plus sombres (la lumière vient d'en haut à gauche).
  const pts = starPoints(STAR_RADIUS);
  const m = pts.length / 2;
  for (let k = 0; k < m; k += 2) {
    // La moitié droite de chaque branche (de la pointe au creux suivant) : un triangle sombre.
    const tip = [pts[k * 2]!, pts[k * 2 + 1]!];
    const dip = [pts[((k + 1) % m) * 2]!, pts[((k + 1) % m) * 2 + 1]!];
    const c = art.vertex(0, 0, 0.02, L.shade);
    const a = art.vertex(tip[0]!, tip[1]!, 0.02, L.shade);
    const b = art.vertex(dip[0]!, dip[1]!, 0.02, L.shade);
    art.tri(c, a, b);
  }
  art.fan(0, 0, starPoints(STAR_RADIUS * 0.46, 0.62), 0.03, L.light, L.light);
  return art;
}

/** Flottement et battement de l'étoile `index` à l'instant `seconds` : `dy` en tuiles (y vers le haut), `scale` autour de 1. Sans mouvement : (0, 1). */
export function starBob(seconds: number, index: number, animate: boolean): { dy: number; scale: number } {
  if (!animate) return { dy: 0, scale: 1 };
  const t = seconds * 2.2 + index * 2.1;
  return { dy: Math.sin(t) * 0.07, scale: 1 + Math.sin(t * 1.7 + 1) * 0.045 };
}

/** Durée de l'éclat du ramassage (s), nombre d'éclats, portée de l'anneau (rayon de fin, tuiles) et des éclats. */
export const BURST_SECONDS = 0.45;
export const BURST_SHARDS = 8;
export const BURST_RING_END = 1.5;
export const BURST_SHARD_END = 1.25;

export interface BurstPose {
  /** L'anneau : échelle (de 0,4 à `BURST_RING_END`) et opacité (de 0,9 à 0). */
  ringScale: number;
  ringOpacity: number;
  /** Les éclats : distance au centre (tuiles) et opacité. */
  shardDistance: number;
  shardOpacity: number;
}

/** L'éclat `ago` secondes après le ramassage, ou `null` (pas commencé, fini, ou sans mouvement). */
export function starBurst(ago: number, animate: boolean): BurstPose | null {
  if (!animate || !(ago >= 0) || ago >= BURST_SECONDS) return null;
  const u = ago / BURST_SECONDS;
  const ease = 1 - (1 - u) * (1 - u); // part vite, finit doucement
  return { ringScale: 0.4 + (BURST_RING_END - 0.4) * ease, ringOpacity: 0.9 * (1 - u), shardDistance: 0.3 + (BURST_SHARD_END - 0.3) * ease, shardOpacity: 1 - u * u };
}
