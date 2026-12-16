import type { Catalogues } from "@cdj/ui";
import type { fr } from "./catalogue.course.tutoriel.fr";

// Lot TCG3 — the arrival tutorial (`?tutoriel`), in English: loaded with the tutorial module (both languages travel together); same keys as the French.

export const en: Catalogues<typeof fr>["en"] = {
  "course.scenario.tutoriel": "Tutorial",
  "tutoriel.titre": "Tutorial",
  "tutoriel.etapes.aria": "Step {n} of {total}",
  "tutoriel.passer": "Skip tutorial",
  "tutoriel.accelerer.titre": "Hold to accelerate",
  "tutoriel.accelerer.clavier": "Keep {accelerer} pressed.",
  "tutoriel.accelerer.tactile": "Keep your thumb on GAS, bottom right.",
  "tutoriel.accelerer.manette": "Keep {m_accelerer} pressed.",
  "tutoriel.tourner.titre": "Steer into the turn",
  "tutoriel.tourner.clavier": "{gauche} for left, {droite} for right.",
  "tutoriel.tourner.tactile": "Left and right: the arrows on the steering side.",
  "tutoriel.tourner.manette": "Use the left stick to steer.",
  "tutoriel.pointDePassage.titre": "Go through the checkpoint",
  "tutoriel.pointDePassage.texte": "Your time there is compared to your best.",
  "tutoriel.turbo.titre": "Hit the boost pad",
  "tutoriel.turbo.texte": "Drive over it: it launches you.",
  "tutoriel.freiner.titre": "Brake before the hairpin",
  "tutoriel.freiner.clavier": "{freiner} to brake, then steer.",
  "tutoriel.freiner.tactile": "BRAKE, bottom right, then steer.",
  "tutoriel.freiner.manette": "{m_freiner} to brake, then steer.",
  "tutoriel.revenir.titre": "Back to the checkpoint",
  "tutoriel.revenir.clavier": "Off the track or stuck? {point} takes you back to the last one.",
  "tutoriel.revenir.tactile": "Off the track or stuck? The flag, top left, takes you back to the last one.",
  "tutoriel.revenir.manette": "Off the track or stuck? {m_point} takes you back to the last one.",
  "tutoriel.finir.titre": "Cross the finish line",
  "tutoriel.finir.texte": "Just the line left: go for it!",
  "tutoriel.fin.titre": "You're ready!",
  "tutoriel.fin.texte": "You know the controls: today's track is waiting, the same for everyone.",
  "tutoriel.fin.jour": "Race today's track",
  "tutoriel.fin.rejouer": "Replay the tutorial",
};
