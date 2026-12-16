// Lot TCG11b — **le klaxon de victoire** : quelques notes (au plus 1,2 s) jouées **à l'arrivée et seulement pour toi** (jamais au Salon, jamais chez les autres, jamais en course). Web Audio : le contexte est
// ouvert par `ouvrirContexteAudio` (session `ambient`, le son se mêle à celui du téléphone : aucun élément `<audio>`). **`muteAudio` de CrazyGames** coupe tout contexte (le `destination` de chaque contexte
// passe par un gain maître que la plateforme met à 0 : `installerLeSilence`) ; le volume du jeu (M, réglages) s'applique en plus : volume général × effets. Chargé à la demande.
import { ouvrirContexteAudio } from "@cdj/core/audio";

/** Une note : fréquence de départ (Hz), éventuellement une glissade vers `vers`, début et durée (s), forme d'onde, niveau. */
interface Note {
  f: number;
  vers?: number;
  debut: number;
  duree: number;
  onde: OscillatorType;
  niveau: number;
}

/** La durée maximale d'un klaxon (décision de Nathan). */
export const KLAXON_DUREE_MAX = 1.2;

const note = (m: number) => 440 * 2 ** ((m - 9) / 12); // m : demi-tons au-dessus du do central

/** Les six klaxons (`duo` : celui de départ). */
export const KLAXONS: Readonly<Record<string, readonly Note[]>> = {
  duo: [
    { f: 392, debut: 0, duree: 0.34, onde: "square", niveau: 0.5 },
    { f: 523.25, debut: 0.36, duree: 0.5, onde: "square", niveau: 0.5 },
  ],
  fanfare: [
    { f: note(0), debut: 0, duree: 0.16, onde: "sawtooth", niveau: 0.45 },
    { f: note(4), debut: 0.17, duree: 0.16, onde: "sawtooth", niveau: 0.45 },
    { f: note(7), debut: 0.34, duree: 0.16, onde: "sawtooth", niveau: 0.45 },
    { f: note(12), debut: 0.51, duree: 0.6, onde: "sawtooth", niveau: 0.5 },
  ],
  cloche: [
    { f: 880, debut: 0, duree: 1.1, onde: "sine", niveau: 0.6 },
    { f: 1760, debut: 0, duree: 0.7, onde: "sine", niveau: 0.25 },
    { f: 2637, debut: 0, duree: 0.4, onde: "sine", niveau: 0.12 },
  ],
  coucou: [
    { f: 659.25, debut: 0, duree: 0.2, onde: "sine", niveau: 0.6 },
    { f: 523.25, debut: 0.22, duree: 0.3, onde: "sine", niveau: 0.6 },
    { f: 659.25, debut: 0.6, duree: 0.2, onde: "sine", niveau: 0.6 },
    { f: 523.25, debut: 0.82, duree: 0.3, onde: "sine", niveau: 0.6 },
  ],
  gamme: [0, 2, 4, 5, 7, 9, 11, 12].map((m, i) => ({ f: note(m), debut: i * 0.135, duree: 0.12, onde: "square" as const, niveau: 0.4 })),
  clown: [
    { f: 320, vers: 1300, debut: 0, duree: 0.26, onde: "sawtooth", niveau: 0.5 },
    { f: 700, vers: 240, debut: 0.34, duree: 0.34, onde: "sawtooth", niveau: 0.5 },
  ],
};

/** La durée d'un klaxon (s) : la fin de sa dernière note. */
export const dureeKlaxon = (id: string): number => Math.max(0, ...(KLAXONS[id] ?? KLAXONS.duo!).map((n) => n.debut + n.duree));

let ctx: AudioContext | null = null;

/**
 * Joue un klaxon ; `volume` : le niveau du jeu (volume général × effets, 0 : muet : rien n'est joué). Rend la durée (ms) ou 0 s'il n'a rien joué (muet, ou Web Audio absent).
 * À appeler de préférence pendant un geste du joueur (le contexte se réveille) ; à l'arrivée, le contexte du jeu est déjà éveillé par ses gestes.
 */
export function jouerKlaxon(id: string, volume: number): number {
  if (volume <= 0) return 0;
  ctx ??= ouvrirContexteAudio<AudioContext>();
  if (!ctx) return 0;
  if (ctx.state === "suspended") void ctx.resume();
  const c = ctx;
  const t0 = c.currentTime + 0.02;
  const maitre = c.createGain();
  maitre.gain.value = Math.min(1, volume) * 0.5;
  maitre.connect(c.destination); // passe par le gain maître de CrazyGames (`muteAudio`)
  for (const n of KLAXONS[id] ?? KLAXONS.duo!) {
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = n.onde;
    o.frequency.setValueAtTime(n.f, t0 + n.debut);
    if (n.vers) o.frequency.exponentialRampToValueAtTime(n.vers, t0 + n.debut + n.duree);
    g.gain.setValueAtTime(0.0001, t0 + n.debut);
    g.gain.exponentialRampToValueAtTime(n.niveau, t0 + n.debut + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + n.debut + n.duree);
    o.connect(g).connect(maitre);
    o.start(t0 + n.debut);
    o.stop(t0 + Math.min(n.debut + n.duree, KLAXON_DUREE_MAX) + 0.02);
  }
  return Math.round(dureeKlaxon(id) * 1000);
}
