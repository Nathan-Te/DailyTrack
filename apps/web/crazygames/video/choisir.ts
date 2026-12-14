// Lot TCG8 (plateforme et Track) — les vidéos d'aperçu de Daily Track sur CrazyGames : le choix des passages (`npm run crazygames:video -- track`, `scripts/crazygames-video.mjs`).
// Logique pure, lue par l'outil (Node) et par son test : rien ici n'est importé par le jeu, ni par le build de Du Jour, ni par le zip CrazyGames.
// Un passage = un circuit de la campagne, un pas de début dans **la rediffusion du fantôme Diamant** de ce circuit (une vraie course de la simulation, publique, jamais une partie de
// joueur ni un pseudo) et une durée. Le choix automatique prend, pour chaque thème, la fenêtre la plus spectaculaire : sauts, turbos et plaques, portiques franchis, dérapages, vitesse.
// Règles : docs/regles/racine/crazygames.md, « Les vidéos d'aperçu ».
import { ReplayPlayer, TICK_RATE, createRace, replayRace, stepRace, type Replay, type Track } from "@cdj/sim";

/** Un passage du montage, tel qu'il est écrit dans `crazygames/track/video/montage.json`. */
export interface Passage {
  /** Le thème de la coupe (`stade`, `rallye`…). */
  theme: string;
  /** Le circuit de la campagne, « coupe-circuit » comme dans l'adresse du jeu (`?campagne=3-2`). */
  circuit: string;
  /** Premier pas montré de la rediffusion du Diamant (1 pas = 1/120 s ; pair : une image = 2 pas). */
  debut: number;
  /** Durée montrée, en secondes (arrondie à l'image, 60 images par seconde). */
  duree: number;
  /** La caméra du passage (`CAMERAS_VIDEO`) : arrière, avant ou flanc. */
  camera: string;
  /** Pour Nathan : ce que le passage montre (écrit par le choix automatique, ignoré par le rendu). */
  note?: string;
}

/** Une pose de la caméra de la vidéo, relative à la voiture (celle de `capture.ts`, `PoseAffiche`). */
export interface PoseVideo {
  lacet: number;
  distance: number;
  haut: number;
  devant: number;
  vise: number;
  fov: number;
  lissage: number;
}
/**
 * Les trois mouvements de caméra de la vidéo : une pose au début du passage, une à la fin, et la caméra glisse de l'une à l'autre. La scène, la voiture (la GT) et ses effets sont
 * ceux du jeu ; seule la caméra n'est pas la caméra de poursuite, qui laisse la voiture toute petite à 300 km/h. Le lacet : 0 derrière, π devant, positif du côté droit.
 */
export const CAMERAS_VIDEO: Readonly<Record<string, { de: PoseVideo; a: PoseVideo }>> = {
  arriere: { de: { lacet: 0.5, distance: 6.4, haut: 1.5, devant: 14, vise: 1, fov: 64, lissage: 7 }, a: { lacet: -0.15, distance: 5.4, haut: 2, devant: 14, vise: 1, fov: 70, lissage: 7 } },
  avant: { de: { lacet: -2.8, distance: 8, haut: 1.1, devant: 0, vise: 1.1, fov: 58, lissage: 7 }, a: { lacet: -2.4, distance: 9.5, haut: 1.7, devant: 0, vise: 1.1, fov: 62, lissage: 7 } },
  flanc: { de: { lacet: 1.15, distance: 8.5, haut: 0.9, devant: 1.5, vise: 1.1, fov: 56, lissage: 7 }, a: { lacet: 1.9, distance: 8.5, haut: 1.2, devant: 0.5, vise: 1.1, fov: 60, lissage: 7 } },
};
/** L'ordre des caméras d'un montage fait par le choix automatique. */
export const ORDRE_CAMERAS = ["arriere", "avant", "flanc", "arriere", "avant"] as const;

/** Le fichier de montage : la couverture, les transitions et les passages, dans l'ordre. */
export interface Montage {
  /** Couverture fixe (s), puis son fondu vers le premier passage (s). */
  couverture: { fixe: number; fondu: number };
  /** Fondu entre deux passages (s) ; 0 : coupe franche. */
  transition: number;
  passages: Passage[];
}

/** Ce qu'il faut à CrazyGames (https://docs.crazygames.com/requirements/game-covers/#preview-video) : de 15 à 20 s, 50 Mo au plus. */
export const VIDEO = {
  images: 60,
  dureeMin: 15,
  dureeMax: 20,
  octetsMax: 50 * 1024 * 1024,
  /** Notre cible : 18 s, moins de 15 Mo. */
  dureeVisee: 18,
  octetsVises: 15 * 1024 * 1024,
  formats: {
    paysage: { largeur: 1920, hauteur: 1080 },
    portrait: { largeur: 1080, hauteur: 1620 },
  },
} as const;

/** Pas de la simulation par image : 120 pas par seconde, 60 images par seconde. */
export const PAS_PAR_IMAGE = TICK_RATE / VIDEO.images;

/** Nombre d'images d'une durée (s). */
export const images = (secondes: number): number => Math.round(secondes * VIDEO.images);

/** Durée totale de la vidéo (s) d'après le montage, à l'image près : couverture fixe, puis chaque passage, moins les fondus entre passages. */
export function dureeTotale(m: Montage): number {
  const n = m.passages.length;
  const total = images(m.couverture.fixe) + m.passages.reduce((s, p) => s + images(p.duree), 0) - Math.max(0, n - 1) * images(m.transition);
  return total / VIDEO.images;
}

/** Ce que l'outil sait d'un circuit de la campagne pour vérifier un montage : son thème et la rediffusion de son Diamant, rejouée par la simulation. */
export interface CircuitConnu {
  theme: string;
  /** Nombre de pas de la rediffusion du Diamant (la course va de la ligne de départ à l'arrivée). */
  pas: number;
  /** Vrai si la simulation refait la course : elle finit, sans reprise, exactement au seuil du Diamant. */
  valide: boolean;
}

/** Les reproches d'un montage (vide : il est bon). `circuits` : les circuits de la campagne connus, par « coupe-circuit ». */
export function verifierMontage(m: unknown, circuits: ReadonlyMap<string, CircuitConnu>): string[] {
  const out: string[] = [];
  if (typeof m !== "object" || m === null) return ["montage illisible"];
  const x = m as Partial<Montage>;
  const c = x.couverture;
  if (!c || !(c.fixe >= 0.5) || !(c.fondu > 0) || c.fondu > 1) out.push("couverture : « fixe » ≥ 0,5 s et « fondu » entre 0 et 1 s");
  if (typeof x.transition !== "number" || x.transition < 0 || x.transition > 0.5) out.push("transition : de 0 (coupe franche) à 0,5 s");
  if (!Array.isArray(x.passages) || x.passages.length === 0) return [...out, "aucun passage"];
  const themes = new Set<string>();
  for (const [i, p] of x.passages.entries()) {
    const nom = `passage ${i + 1}`;
    const circuit = circuits.get(p.circuit);
    if (!circuit) {
      out.push(`${nom} : « ${p.circuit} » n'est pas un circuit de la campagne`);
      continue;
    }
    if (circuit.theme !== p.theme) out.push(`${nom} : le circuit ${p.circuit} est du thème « ${circuit.theme} », pas « ${p.theme} »`);
    if (!(p.camera in CAMERAS_VIDEO)) out.push(`${nom} : caméra inconnue (« ${p.camera} » : ${Object.keys(CAMERAS_VIDEO).join(", ")})`);
    if (themes.has(p.theme)) out.push(`${nom} : le thème « ${p.theme} » est déjà montré (un passage par thème)`);
    themes.add(p.theme);
    if (!circuit.valide) out.push(`${nom} : la rediffusion du Diamant du circuit ${p.circuit} n'est pas une course valide (elle doit finir au seuil du Diamant, sans reprise)`);
    if (!Number.isInteger(p.debut) || p.debut < 0 || p.debut % PAS_PAR_IMAGE !== 0) out.push(`${nom} : « debut » est un nombre de pas entier, pair, ≥ 0`);
    if (!(p.duree >= 1) || p.duree > 6) out.push(`${nom} : « duree » entre 1 et 6 s`);
    if (p.debut + images(p.duree) * PAS_PAR_IMAGE > circuit.pas) out.push(`${nom} : le passage dépasse la fin de la rediffusion du Diamant (${circuit.pas} pas)`);
    if (x.transition !== undefined && images(p.duree) <= 2 * images(x.transition)) out.push(`${nom} : trop court pour ses fondus`);
  }
  if (out.length === 0) {
    const d = dureeTotale(x as Montage);
    if (d < VIDEO.dureeMin || d > VIDEO.dureeMax) out.push(`durée totale ${d.toFixed(2)} s : CrazyGames veut de ${VIDEO.dureeMin} à ${VIDEO.dureeMax} s`);
  }
  return out;
}

/** Ce que la simulation dit d'un pas de la rediffusion, et sa note de spectacle. */
export interface PasNote {
  note: number;
  /** En l'air, à plus de 0,4 m du sol. */
  saut: boolean;
  /** Sous l'effet d'un super turbo ou d'une plaque. */
  turbo: boolean;
  /** Dans la seconde qui entoure un portique (point de contrôle). */
  portique: boolean;
  derapage: boolean;
  /** Vitesse (m/s). */
  vitesse: number;
}

/** Les pas qu'on ne montre jamais : le départ (décompte, démarrage) et l'arrivée. */
export const MARGE_DEBUT = 3 * TICK_RATE;
export const MARGE_FIN = 2 * TICK_RATE;
/** Un portique franchi note les pas dans cette fenêtre (± 0,4 s). */
const AUTOUR_PORTIQUE = Math.round(0.4 * TICK_RATE);

/**
 * La note de chaque pas de la rediffusion (la course est rejouée par la simulation : ce sont les vraies valeurs de la voiture). Un saut vaut de 0,6 à 2,6 par pas selon sa hauteur, un super turbo 1,6,
 * une plaque 0,9, un dérapage 0,7, un portique franchi 1,1 par pas autour de lui, et la vitesse jusqu'à 0,6 de plus : une fenêtre de 3,5 s qui saute, passe un portique en
 * turbo et glisse vaut 2 à 3 fois une fenêtre de ligne droite.
 */
export function noterLesPas(track: Track, replay: Replay): PasNote[] {
  const race = createRace(track);
  const player = new ReplayPlayer(replay);
  const brut: { hauteur: number; saut: boolean; turbo: boolean; plaque: boolean; derapage: boolean; vitesse: number; porte: boolean }[] = [];
  while (!player.done && race.finishMs < 0) {
    const avant = race.splits.length;
    stepRace(race, player.next());
    const c = race.car;
    brut.push({
      hauteur: c.y,
      saut: c.grounded === 0 && c.y > 0.4,
      turbo: c.turbo > 0,
      plaque: c.boost > 0,
      derapage: c.drift > 0.3,
      vitesse: Math.hypot(c.vx, c.vz),
      porte: race.splits.length > avant || race.finishMs >= 0,
    });
  }
  const portes = brut.flatMap((b, i) => (b.porte ? [i] : []));
  return brut.map((b, i) => {
    const portique = portes.some((p) => Math.abs(p - i) <= AUTOUR_PORTIQUE);
    const note = (b.saut ? 0.6 + Math.min(2, 0.12 * b.hauteur) : 0) + (b.turbo ? 1.6 : b.plaque ? 0.9 : 0) + (b.derapage ? 0.7 : 0) + (portique ? 1.1 : 0) + Math.min(0.6, b.vitesse / 80);
    return { note, saut: b.saut, turbo: b.turbo || b.plaque, portique, derapage: b.derapage, vitesse: b.vitesse };
  });
}

/** La meilleure fenêtre de `longueur` pas d'une liste de pas notés (hors départ et arrivée), au pas de `grain` pas (pair) ; null si la rediffusion est trop courte. */
export function meilleureFenetre(notes: readonly PasNote[], longueur: number, grain = 30): { debut: number; note: number } | null {
  const fin = notes.length - MARGE_FIN;
  if (fin - MARGE_DEBUT < longueur) return null;
  const cumul = [0];
  for (const n of notes) cumul.push(cumul[cumul.length - 1]! + n.note);
  let best: { debut: number; note: number } | null = null;
  for (let d = MARGE_DEBUT; d + longueur <= fin; d += grain) {
    const note = cumul[d + longueur]! - cumul[d]!;
    if (!best || note > best.note) best = { debut: d, note };
  }
  return best;
}

/** Ce que montre une fenêtre, en mots (pour la note du montage). */
export function resume(notes: readonly PasNote[], debut: number, longueur: number): string {
  let sauts = 0;
  let enVol = false;
  let turbo = 0;
  let derapage = 0;
  let portiques = 0;
  let precedent: PasNote | null = null;
  let vmax = 0;
  for (let i = debut; i < debut + longueur; i++) {
    const n = notes[i]!;
    if (n.saut && !enVol) sauts++;
    enVol = n.saut;
    if (n.turbo) turbo++;
    if (n.derapage) derapage++;
    if (n.portique && !precedent?.portique) portiques++;
    precedent = n;
    vmax = Math.max(vmax, n.vitesse);
  }
  const s = (pas: number) => (pas / TICK_RATE).toFixed(1).replace(".", ",");
  return `${sauts} saut${sauts > 1 ? "s" : ""}, ${s(turbo)} s de turbo, ${s(derapage)} s de dérapage, ${portiques} portique${portiques > 1 ? "s" : ""}, jusqu'à ${Math.round(vmax * 3.6)} km/h`;
}

/** Les durées par défaut : 18 s en tout, la couverture 0,7 s ; le reste partagé entre cinq thèmes (3,5 s, 3,5 s, 3,5 s, 3,4 s, 3,4 s). */
export const MONTAGE_PAR_DEFAUT = { couverture: { fixe: 0.7, fondu: 0.3 }, transition: 0, durees: [3.5, 3.5, 3.5, 3.4, 3.4] } as const;
/** Nombre de thèmes montrés : 8 thèmes à 3,5 s dépasseraient les 20 s de CrazyGames ; on garde les cinq passages les plus spectaculaires. */
export const THEMES_MONTRES = MONTAGE_PAR_DEFAUT.durees.length;

/** Un circuit proposé au choix : sa place, son thème, le circuit et la rediffusion de son Diamant. */
export interface Candidat {
  circuit: string;
  theme: string;
  track: Track;
  replay: Replay;
}

/**
 * Le choix automatique : pour chaque thème, le circuit et la fenêtre de sa rediffusion du Diamant les plus spectaculaires ; puis les {@link THEMES_MONTRES} thèmes qui ont la
 * meilleure note, montrés dans l'ordre de `ordre` (celui de la campagne). Déterministe : les mêmes circuits donnent le même montage.
 */
export function choisirLesPassages(candidats: readonly Candidat[], ordre: readonly string[]): Montage {
  const duree = (i: number) => MONTAGE_PAR_DEFAUT.durees[i] ?? 3.4;
  const parTheme = new Map<string, { circuit: string; debut: number; note: number; notes: PasNote[] }>();
  // Les durées diffèrent de 0,1 s : on note sur la plus longue (3,5 s), la fenêtre est ensuite recoupée à la durée du passage.
  const longueur = images(Math.max(...MONTAGE_PAR_DEFAUT.durees)) * PAS_PAR_IMAGE;
  for (const c of candidats) {
    const notes = noterLesPas(c.track, c.replay);
    const f = meilleureFenetre(notes, longueur);
    const actuel = parTheme.get(c.theme);
    if (f && (!actuel || f.note > actuel.note)) parTheme.set(c.theme, { circuit: c.circuit, debut: f.debut, note: f.note, notes });
  }
  const retenus = [...parTheme.entries()].sort((a, b) => b[1].note - a[1].note || a[0].localeCompare(b[0])).slice(0, THEMES_MONTRES);
  if (retenus.length < THEMES_MONTRES) throw new Error(`Seulement ${retenus.length} thèmes ont un passage montrable (${THEMES_MONTRES} attendus).`);
  retenus.sort((a, b) => ordre.indexOf(a[0]) - ordre.indexOf(b[0]));
  const passages = retenus.map(([theme, r], i): Passage => ({ theme, circuit: r.circuit, debut: r.debut, duree: duree(i), camera: ORDRE_CAMERAS[i] ?? "arriere", note: resume(r.notes, r.debut, images(duree(i)) * PAS_PAR_IMAGE) }));
  return { couverture: { ...MONTAGE_PAR_DEFAUT.couverture }, transition: MONTAGE_PAR_DEFAUT.transition, passages };
}

/** Un circuit est-il bien refait par sa rediffusion de Diamant ? (la course finit exactement au seuil, sans reprise) */
export function diamantValide(track: Track, replay: Replay, seuilMs: number): { valide: boolean; pas: number } {
  const r = replayRace(track, replay);
  return { valide: r.finished && r.respawns === 0 && r.finishMs === seuilMs, pas: r.ticks };
}
