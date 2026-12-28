import { boites, type PieceKind } from "@cdj/tower-sim";
import { el } from "@cdj/ui";
import { centreDesYeux, expressionDe, melanger } from "@cdj/visuels/blocs";
import { disposerYeuxJouet, formeDe } from "@cdj/visuels/jouets";
import { dessinerVisage, imageCorps, poser } from "@cdj/visuels/jouets/canvas";
import { type Plaque } from "./tampon";

// Lot UI4-T — la pièce « Suivante » en jouet : le corps arrondi et les yeux du module commun (`@cdj/visuels/jouets`, lu seulement), sur une petite toile. La couleur est celle de la pièce
// dans la scène (jouets ou palette, au choix de l'appelant). Les marques d'un effet restent : la petite à la moitié, la géante au trait épais, la glissante givrée, la figée avec sa bande
// rayée (et les yeux fermés), celle du lierre avec sa liane (lot T9).

/** La pièce dessinée dans une boîte de `largeur` × `hauteur` pixels CSS. */
export function suivanteJouet(kind: PieceKind, couleur: string, habit: Plaque["piece"] | null = null, largeur = 56, hauteur = 40): HTMLCanvasElement {
  const bs = boites(kind, 0);
  const forme = formeDe(bs);
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  const canvas = el("canvas", { classe: "apercu-piece", attrs: { "aria-hidden": "true" } });
  canvas.width = Math.round(largeur * dpr);
  canvas.height = Math.round(hauteur * dpr);
  canvas.style.width = `${largeur}px`;
  canvas.style.height = `${hauteur}px`;
  const g = canvas.getContext("2d");
  if (!g) return canvas;
  const l = forme.x1 - forme.x0;
  const h = forme.y1 - forme.y0;
  const px = Math.floor(Math.min((canvas.width - 4) / l, (canvas.height - 4) / h, 22 * dpr) * (habit?.echelle ?? 1));
  // Le pixel de l'origine des cases (y vers le haut), la pièce centrée dans la toile.
  const ox = canvas.width / 2 - ((forme.x0 + forme.x1) / 2) * px;
  const oy = canvas.height / 2 + ((forme.y0 + forme.y1) / 2) * px;
  const lisere = habit?.givre ? { couleur: "#BFE6F5", largeur: 0.12 } : habit?.bordEpais ? { couleur: "#2A0E2E", largeur: 0.14 } : null;
  poser(g, imageCorps(forme, habit?.givre ? melanger(couleur, "#FFFFFF", 0.55) : couleur, px, lisere), ox, oy, px);
  if (habit?.bande) {
    const y = oy - (forme.y0 + 0.34) * px;
    const x0 = ox + (forme.x0 + 0.1) * px;
    const w = (l - 0.2) * px;
    g.save();
    g.beginPath();
    g.rect(x0, y, w, 0.24 * px);
    g.clip();
    g.fillStyle = "#F2B705";
    g.fill();
    g.strokeStyle = "#2A0E2E";
    g.lineWidth = 0.14 * px;
    for (let x = x0; x < x0 + w + px; x += 0.4 * px) {
      g.beginPath();
      g.moveTo(x, y + 0.24 * px);
      g.lineTo(x + 0.24 * px, y);
      g.stroke();
    }
    g.restore();
  } else if (habit?.liane) {
    g.strokeStyle = "#2F7D3A";
    g.lineWidth = 0.16 * px;
    g.beginPath();
    let x = ox + (forme.x0 + 0.1) * px;
    const y = oy - (forme.y1 - 0.3) * px;
    g.moveTo(x, y);
    for (let i = 0; x + 0.8 * px <= ox + forme.x1 * px; i++, x += 0.8 * px) g.quadraticCurveTo(x + 0.4 * px, y + (i % 2 ? 0.3 : -0.3) * px, x + 0.8 * px, y);
    g.stroke();
  }
  const centre = centreDesYeux(bs);
  const genre = habit?.bande ? "figee" : habit?.givre ? "glissante" : "normal";
  dessinerVisage(g, disposerYeuxJouet(centre.x, centre.y, habit?.bordEpais ? 1.15 : 1, expressionDe({ genre, niveau: 0, regard: { x: 0, y: 0 }, clignement: 0, t: 0 }), "content", 0), ox, oy, px);
  return canvas;
}
