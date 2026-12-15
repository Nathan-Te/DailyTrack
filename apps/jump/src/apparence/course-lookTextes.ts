import { LOOK_DEFAUT, avancementLook, type CategorieLook, type ObjetLook, type ProgresLook } from "@cdj/jump-sim/src/look";
import { en as TEXTES_EN } from "../catalogue.look.en";
import { fr as TEXTES_FR } from "../catalogue.look.fr";
import { ajouterTextes, t } from "../i18n";
import { ombre, jumpySvg } from "./course-lookDessin";
import { figerEffet } from "./course-lookEffets";

// Lot JCG7 — les textes et les vignettes des objets du look, communs à l'écran Look, à la tuile du menu et au déblocage de l'arrivée.

export const TEXTES_LOOK = { fr: TEXTES_FR, en: TEXTES_EN };
ajouterTextes(TEXTES_LOOK);

export const nomObjet = (o: ObjetLook): string => t(`look.objet.${o.id}`);
export const nomCategorie = (c: CategorieLook): string => t(`look.cat.${c}`);

/** La condition d'un objet, en clair (« Finir 5 niveaux de la campagne »). */
export function condition(o: ObjetLook): string {
  const c = o.cond;
  switch (c.t) {
    case "depart":
    case "premierNiveau":
    case "premiere":
      return t(`look.cond.${c.t}`);
    case "diamant":
      return c.n === 1 ? t("look.cond.diamant1") : t("look.cond.diamant", { n: c.n });
    default:
      return t(`look.cond.${c.t}`, { n: c.n });
  }
}
/** La condition, en court (l'étiquette d'un objet verrouillé : « Monde 2 »). */
export function conditionCourte(o: ObjetLook): string {
  const c = o.cond;
  switch (c.t) {
    case "depart":
    case "premierNiveau":
    case "premiere":
      return t(`look.court.${c.t}`);
    case "diamant":
      return c.n === 1 ? t("look.court.diamant1") : t("look.court.diamant", { n: c.n });
    default:
      return t(`look.court.${c.t}`, { n: c.n });
  }
}
/** Où en est un objet : « Finir 5 niveaux de la campagne · 3 / 5 », ou la condition seule. */
export function avancement(o: ObjetLook, p: ProgresLook): string {
  const a = avancementLook(o, p);
  return a ? t("look.avance", { cond: condition(o), fait: Math.min(a.fait, a.n), n: a.n }) : condition(o);
}

/** Le petit Jumpy des vignettes d'effets (Canvas 2D). */
function jumpyMini(c: CanvasRenderingContext2D, x: number, y: number, s: number): void {
  const col = "#ffd23f";
  c.fillStyle = ombre(col);
  c.fillRect(x - 6 * s, y - 2 * s, 5 * s, 2 * s);
  c.fillRect(x + 1 * s, y - 2 * s, 5 * s, 2 * s);
  c.fillStyle = col;
  c.fillRect(x - 8 * s, y - 15 * s, 16 * s, 14 * s);
  c.fillStyle = "#ffffff";
  c.fillRect(x - 5 * s, y - 12 * s, 3 * s, 5 * s);
  c.fillRect(x + 2 * s, y - 12 * s, 3 * s, 5 * s);
  c.fillStyle = "#14121c";
  c.fillRect(x - 4 * s, y - 11 * s, 1.4 * s, 3.4 * s);
  c.fillRect(x + 3 * s, y - 11 * s, 1.4 * s, 3.4 * s);
}

/** La vignette d'un objet : Jumpy qui le porte (couleur, yeux, chapeau), ou l'effet figé (traînée, mort, arrivée). */
export function vignette(o: ObjetLook): SVGSVGElement | HTMLCanvasElement {
  if (o.cat === "corps" || o.cat === "yeux" || o.cat === "chapeau") return jumpySvg({ ...LOOK_DEFAUT, [o.cat]: o.id }, { contour: true });
  const cv = document.createElement("canvas");
  cv.width = 192;
  cv.height = 144;
  const c = cv.getContext("2d");
  if (c) {
    c.scale(2, 2);
    figerEffet(c, o.cat, o.id, (x, y, s) => jumpyMini(c, x, y, s));
  }
  return cv;
}
