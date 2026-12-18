// Lot TCG11d — **le claquement d'une pétarade** : un court bruit sec (60 à 90 ms) quand on lève le pied à haut régime, ou quand le Garage éteint le turbo. Web Audio, le contexte est ouvert par
// `ouvrirContexteAudio` (session `ambient` : le son se mêle à celui du téléphone, aucun élément `<audio>`) ; le `destination` passe par le gain maître de CrazyGames (`muteAudio`). Le volume du jeu
// (volume général × effets) s'applique ; 0 : rien n'est joué. **Chargé à la demande** par `accessoires.ts`, jamais au premier chargement, et **coupé par « Réduire les effets »**.
import { ouvrirContexteAudio } from "@cdj/core/audio";

let ctx: AudioContext | null = null;
let bruit: AudioBuffer | null = null;
/** Le dernier claquement joué (s, horloge du contexte) : jamais plus de quinze par seconde, même si le jeu en demande plus. */
let dernier = -1;

/** Joue un claquement ; `volume` : le niveau du jeu (0 : muet). */
export function claquement(volume: number): void {
  if (volume <= 0) return;
  ctx ??= ouvrirContexteAudio<AudioContext>();
  if (!ctx) return;
  if (ctx.state === "suspended") void ctx.resume();
  const c = ctx;
  const t0 = c.currentTime + 0.005;
  if (t0 - dernier < 0.065) return;
  dernier = t0;
  if (!bruit) {
    bruit = c.createBuffer(1, Math.round(c.sampleRate * 0.1), c.sampleRate);
    const d = bruit.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const maitre = c.createGain();
  maitre.gain.value = Math.min(1, volume) * 0.45;
  maitre.connect(c.destination);
  // Le claquement sec : du bruit filtré, qui retombe en 70 ms.
  const source = c.createBufferSource();
  source.buffer = bruit;
  const filtre = c.createBiquadFilter();
  filtre.type = "bandpass";
  filtre.frequency.value = 1500 + Math.random() * 1500;
  filtre.Q.value = 0.9;
  const g = c.createGain();
  g.gain.setValueAtTime(0.9, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.07);
  source.connect(filtre).connect(g).connect(maitre);
  source.start(t0);
  source.stop(t0 + 0.09);
  // Le coup sourd en dessous.
  const o = c.createOscillator();
  const go = c.createGain();
  o.type = "triangle";
  o.frequency.setValueAtTime(150 + Math.random() * 40, t0);
  o.frequency.exponentialRampToValueAtTime(55, t0 + 0.06);
  go.gain.setValueAtTime(0.7, t0);
  go.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.07);
  o.connect(go).connect(maitre);
  o.start(t0);
  o.stop(t0 + 0.09);
}
