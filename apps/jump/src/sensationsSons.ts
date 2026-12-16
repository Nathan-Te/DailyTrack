import { noteFreq, type Layer, type SoundId, type SoundSpec } from "./audioLogic";

// Lot JCG3 — les sons des sensations (départ, voie lente, morceau, record, foule, mort, carillon des points de passage), **logique pure** et testée : des recettes procédurales (oscillateurs et bruit
// filtré, zéro fichier, aucune licence à garder : le code les calcule), comme `audioLogic.ts`. Chargé à la demande avec `sensations.ts`. `JumpAudio.jouer` les joue ; leur volume suit le dosage
// (`ReglagesFx`) et les réglages sonores du joueur (volume général, effets, « Son : non »). **Sans hasard ni horloge** : la foule est une suite fixe de claquements.

const tone = (wave: OscillatorType, freq: number, dur: number, gain: number, delay = 0, to?: number): Layer => ({ type: "tone", wave, freq, dur, gain, delay, to });
const noise = (freq: number, dur: number, gain: number, delay = 0, to?: number, filter: BiquadFilterType = "bandpass", q = 1.2): Layer => ({ type: "noise", freq, dur, gain, delay, to, filter, q });

function spec(id: SoundId, priority: number, layers: Layer[]): SoundSpec {
  return { id, priority, layers, duration: layers.reduce((m, l) => Math.max(m, (l.delay ?? 0) + l.dur), 0) };
}

/** Le bip du décompte : de plus en plus haut de « 3 » à « 1 » (`chiffre` ∈ 1…3). */
export const bip = (chiffre: number): SoundSpec => spec("bip", 2, [tone("square", noteFreq(-3 + (3 - Math.min(3, Math.max(1, chiffre))) * 3), 0.09, 0.07), tone("sine", noteFreq(9 + (3 - chiffre) * 3), 0.1, 0.05)]);

/** « Partez ! » : un souffle qui monte, un petit accord franc et une note longue — le départ a un son d'élan. */
export const go = (): SoundSpec =>
  spec("go", 3, [
    noise(500, 0.38, 0.13, 0, 5200, "bandpass", 0.9),
    tone("square", noteFreq(3), 0.12, 0.08),
    tone("square", noteFreq(10), 0.12, 0.08, 0.07),
    tone("square", noteFreq(15), 0.34, 0.1, 0.14),
    tone("triangle", noteFreq(3), 0.4, 0.1, 0.14),
  ]);

/** L'entrée de la seconde voie : une onde qui plonge dans l'ouverture et des étincelles qui montent. */
export const voieLente = (): SoundSpec =>
  spec("voieLente", 2, [
    tone("sine", 1700, 0.34, 0.07, 0, 520),
    noise(2600, 0.3, 0.05, 0, 900, "highpass", 0.7),
    tone("sine", noteFreq(15), 0.2, 0.05, 0.1),
    tone("sine", noteFreq(22), 0.22, 0.05, 0.17),
    tone("triangle", noteFreq(27), 0.3, 0.035, 0.24),
  ]);

/** Le passage d'un morceau : un « ding » à deux notes, court et clair (il revient souvent, il reste discret). */
export const morceau = (): SoundSpec => spec("morceau", 1, [tone("sine", noteFreq(15), 0.1, 0.06), tone("sine", noteFreq(22), 0.18, 0.05, 0.06)]);

/** Lot JCG4 : une consigne du tutoriel réussie — deux notes hautes et brillantes, la seconde qui sonne plus longtemps (plus claire que le passage d'un morceau). */
export const ding = (): SoundSpec => spec("ding", 2, [tone("sine", noteFreq(27), 0.09, 0.08), tone("sine", noteFreq(34), 0.26, 0.07, 0.06), tone("triangle", noteFreq(39), 0.2, 0.025, 0.06)]);

/** Le record battu : une fanfare qui monte en arpège et finit sur un accord plein qui scintille. */
export const record = (): SoundSpec =>
  spec("record", 3, [
    tone("square", noteFreq(3), 0.1, 0.07),
    tone("square", noteFreq(7), 0.1, 0.07, 0.08),
    tone("square", noteFreq(10), 0.1, 0.07, 0.16),
    tone("square", noteFreq(15), 0.12, 0.08, 0.24),
    tone("triangle", noteFreq(15), 0.7, 0.09, 0.34),
    tone("triangle", noteFreq(19), 0.7, 0.07, 0.34),
    tone("triangle", noteFreq(22), 0.7, 0.07, 0.34),
    tone("sine", noteFreq(34), 0.5, 0.03, 0.4),
  ]);

/** La foule : une volée de claquements (suite fixe) qui monte, tient, s'éteint — des mains, pas du bruit blanc. */
export const foule = (): SoundSpec => {
  const layers: Layer[] = [noise(1500, 1.1, 0.045, 0, 2600, "bandpass", 0.6)];
  // 18 claquements, espacés à peu près à la cadence d'une salle : une suite fixe (aucun hasard), la fréquence varie avec l'indice.
  for (let i = 0; i < 18; i++) layers.push(noise(2200 + ((i * 7) % 5) * 380, 0.05, 0.06 * (1 - i / 30), 0.04 + i * 0.047 + ((i * 3) % 4) * 0.008, 1400, "bandpass", 1.8));
  return spec("foule", 2, layers);
};

/** La mort : un coup sourd qui s'écrase, puis un « whoop » qui remonte — « retour immédiat », le son dit que ça repart tout de suite. */
export const mortPlus = (): SoundSpec =>
  spec("mortPlus", 3, [
    tone("sine", 150, 0.26, 0.2, 0, 38),
    noise(380, 0.16, 0.14, 0, 140, "lowpass", 0.8),
    noise(420, 0.22, 0.06, 0.1, 3200, "bandpass", 1),
    tone("triangle", 190, 0.2, 0.06, 0.1, 760),
  ]);

/** Le carillon d'un point de passage en avance : deux notes claires qui montent de `demiTons` à chaque point d'affilée. */
export const carillon = (demiTons: number): SoundSpec => spec("carillon", 2, [tone("sine", noteFreq(15 + demiTons), 0.2, 0.1), tone("sine", noteFreq(22 + demiTons), 0.42, 0.09, 0.08), tone("triangle", noteFreq(27 + demiTons), 0.26, 0.03, 0.08)]);

/** Un point de passage en retard : une note grave et douce (jamais une punition). */
export const retard = (): SoundSpec => spec("retard", 1, [tone("sine", noteFreq(-9), 0.2, 0.08, 0, noteFreq(-12))]);

/** Toutes les recettes, pour les tests (chacune : au moins une couche, des volumes bornés, une durée positive). */
export const RECETTES: readonly SoundSpec[] = [bip(3), bip(2), bip(1), go(), voieLente(), morceau(), record(), foule(), mortPlus(), carillon(0), carillon(16), retard()];
