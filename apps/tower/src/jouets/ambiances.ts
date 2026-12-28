import type { ThemeTower } from "@cdj/tower-sim";

// Lots DA3 et DA7 — les couleurs des six décors « jouets » de Tower que le décor assemble et que le test de contraste lit (sans Three.js ni navigateur).
export interface Ambiance {
  /** Le ciel, de haut en bas. */
  ciel: readonly string[];
  /** La teinte vers laquelle le ciel tourne avec l'altitude (voile à 0,85 au plus). */
  haut: string;
  /** Les grandes surfaces lointaines qui passent derrière la tour. */
  lointain: readonly string[];
  /** Le sol ou l'eau, sous la partie peinte. */
  fond: string;
  nuage: readonly [string, string];
}

export const VOILE_MAX = 0.85;

export const AMBIANCES: Readonly<Record<ThemeTower, Ambiance>> = {
  port: { ciel: ["#46ABF7", "#C4EBFA"], haut: "#0A2A55", lointain: ["#A6DCD2", "#9AD6CF"], fond: "#2F6F96", nuage: ["#FFFFFF", "#CFE3F5"] },
  chantier: { ciel: ["#F9B96A", "#FFDFA8", "#FFF1D6"], haut: "#D9AEE8", lointain: ["#F6D3A0", "#FBE3BE"], fond: "#7D7892", nuage: ["#FFFFFF", "#FBE3C4"] },
  canyon: { ciel: ["#D06C8C", "#F59C80", "#FFD9A0"], haut: "#A486D8", lointain: ["#EC9C86"], fond: "#D98F55", nuage: ["#FFE3D3", "#F2A99A"] },
  banquise: { ciel: ["#6DB6EE", "#B7E2FB", "#EEFAFF"], haut: "#93ADF2", lointain: ["#BFE2F6", "#C8E7F8"], fond: "#1F629B", nuage: ["#FFFFFF", "#D3E9F8"] },
  jungle: { ciel: ["#46BFC4", "#9FE3C4", "#EDF7C2"], haut: "#84AEF0", lointain: ["#A5DDB4"], fond: "#2C86A8", nuage: ["#FFFFFF", "#D5F0DC"] },
  nuit: { ciel: ["#131F45", "#3A4F86"], haut: "#05081C", lointain: ["#34508A", "#2C4579"], fond: "#0D1834", nuage: ["#5A6FA8", "#384A7A"] },
};
