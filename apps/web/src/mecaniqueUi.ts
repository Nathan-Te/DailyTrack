import type { Mecanique } from "@cdj/sim";
import { iconeTrack, type IconeTrack } from "./icones";
import { t } from "./i18n";

// Lot TM2 — la mécanique à l'honneur du jour, côté interface : l'icône et le texte « Aujourd'hui : obstacles » (accueil, menu, pause). Fichier léger : rien du générateur.
const ICONE: Record<Mecanique, IconeTrack> = { plaques: "plaques", obstacles: "obstacles", sauts: "sauts", techniques: "technique", murs: "murs" };

/** L'icône de la mécanique (décorative : le texte à côté la dit). */
export const iconeMecanique = (m: Mecanique, taille = 16): SVGSVGElement => iconeTrack(ICONE[m], taille);

/** « Aujourd'hui : obstacles » dans la langue courante. */
export const texteMecanique = (m: Mecanique): string => t("accueil.mecanique", { mecanique: t(`mecanique.${m}`) });
