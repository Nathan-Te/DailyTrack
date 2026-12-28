import { couleursDuFond } from "../src/decors/lignes";
import { backdropColors as base, type Theme } from "../src/themes";

// Lot DA5 — **tout ce qu'une pièce peut avoir derrière elle** : le ciel et les plans du rendu de base, et chaque couleur du fond d'un thème qui a sa ligne (Forêt, Néon). Les seuils du jeu
// se vérifient contre cette liste. Le fond ne se mélange jamais en additif : la pire couleur d'un pixel est une de celles-ci (`decors.test.ts`).
export const backdropColors = (t: Theme): number[] => [...base(t), ...couleursDuFond(t.name)];
