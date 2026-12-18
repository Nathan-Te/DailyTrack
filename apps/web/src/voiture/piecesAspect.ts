// Lot TCG11b — **l'aspect des pièces du Garage** : les finitions des jantes, les couleurs des flammes et des plaques, les dix autocollants (dessinés une fois sur une bande, lue par le nuanceur de la
// livrée). Rendu seul : rien ici ne touche à la simulation. Chargé **à la demande** (`import()` depuis `enJeu.ts` et le Garage) quand une pièce autre que celles de départ est équipée ou regardée :
// jamais dans le premier chargement. Les formes des autocollants viennent de la maquette (`docs/track/maquettes/personnalisation.html`, `sticker()`), redessinées en Canvas 2D.
import { CanvasTexture, LinearFilter, SRGBColorSpace, type Texture } from "three";
import { PIECES } from "@cdj/sim";

/** Les jantes : une couleur et une matière, jamais une forme (décision de Nathan). `assortie` prend la couleur de la caisse. */
const JANTES: Readonly<Record<string, { hex: number | null; rugosite: number; metal: number }>> = {
  argent: { hex: 0xf0f2f6, rugosite: 0.3, metal: 0.18 },
  noir: { hex: 0x17181c, rugosite: 0.45, metal: 0.25 },
  bronze: { hex: 0xa8703a, rugosite: 0.32, metal: 0.55 },
  blanc: { hex: 0xfbfbfb, rugosite: 0.4, metal: 0.05 },
  assortie: { hex: null, rugosite: 0.35, metal: 0.2 },
  lagon: { hex: 0x2fb7c4, rugosite: 0.3, metal: 0.3 },
  or: { hex: 0xe4b437, rugosite: 0.22, metal: 0.85 },
};

/** La finition d'une jante pour `construireVoiture` ; `undefined` pour l'argent d'origine (rien à changer). */
export function jantesFini(id: string, couleurCaisse: number): { hex: number; rugosite: number; metal: number } | undefined {
  const j = JANTES[id];
  if (!j || id === "argent") return undefined;
  return { hex: j.hex ?? couleurCaisse, rugosite: j.rugosite, metal: j.metal };
}

/** La couleur d'une jante pour un échantillon (la caisse pour `assortie`). */
export const jantesApercu = (id: string, couleurCaisse: number): number => JANTES[id]?.hex ?? couleurCaisse;

/** Les flammes du turbo : le cœur (clair) et le bord ; `arc` (arc-en-ciel) fait tourner la teinte. */
export const FLAMMES: Readonly<Record<string, { coeur: number; bord: number } | null>> = {
  orange: { coeur: 0xfff0b8, bord: 0xff7a1a },
  bleue: { coeur: 0xe0f4ff, bord: 0x2f7bff },
  verte: { coeur: 0xe8ffe0, bord: 0x2fd05a },
  violette: { coeur: 0xf6e8ff, bord: 0x9b3dff },
  rose: { coeur: 0xffe8f4, bord: 0xff4fa8 },
  blanche: { coeur: 0xffffff, bord: 0xbcd8ff },
  arc: null,
  doree: { coeur: 0xfffbe0, bord: 0xd9a514 },
  cyan: { coeur: 0xeafffd, bord: 0x10d8c8 },
  lime: { coeur: 0xfbffe0, bord: 0xa6e61e },
};

/** Les plaques : fond, encre, liseré (damier : deux tons). */
export const PLAQUES: Readonly<Record<string, { fond: [number, number] | number; encre: string; lisere: string; damier?: boolean }>> = {
  blanche: { fond: 0xf6f4ee, encre: "#16181d", lisere: "#16181d" },
  noire: { fond: 0x16181d, encre: "#f6f4ee", lisere: "#f6f4ee" },
  degrade: { fond: [0xff8a1f, 0xd02f7a], encre: "#ffffff", lisere: "#ffffff" },
  damier: { fond: 0xf6f4ee, encre: "#16181d", lisere: "#16181d", damier: true },
};

// --- Les autocollants -----------------------------------------------------------------------------------------------------------------------

/** Les autocollants dans l'ordre du catalogue (le rang est celui de la bande, `uStickers`). */
export const AUTOCOLLANTS: readonly string[] = PIECES.sticker.slice(1);
export const rangAutocollant = (id: string): number => AUTOCOLLANTS.indexOf(id);

const CASE = 64;
const ENCRE = "#1b1d22";

type Dessin = (x: CanvasRenderingContext2D) => void;

function etoile(x: CanvasRenderingContext2D, cx: number, cy: number, R: number, r: number, branches = 5) {
  x.beginPath();
  for (let i = 0; i < branches * 2; i++) {
    const a = (Math.PI * i) / branches - Math.PI / 2;
    const rr = i % 2 ? r : R;
    x[i ? "lineTo" : "moveTo"](cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
  }
  x.closePath();
}

const polygone = (x: CanvasRenderingContext2D, pts: readonly (readonly [number, number])[]) => {
  x.beginPath();
  pts.forEach(([a, b], i) => x[i ? "lineTo" : "moveTo"](a, b));
  x.closePath();
};

/** Chaque autocollant est dessiné dans une case de 64 × 64 (origine au coin haut gauche, marge de 4 px), avec un contour sombre : lisible sur toutes les peintures. */
const DESSINS: Readonly<Record<string, Dessin>> = {
  etoile: (x) => {
    etoile(x, 32, 33, 26, 11);
    x.fillStyle = "#ffcf2e";
    x.fill();
    x.stroke();
  },
  eclair: (x) => {
    polygone(x, [[38, 4], [14, 36], [28, 36], [22, 60], [50, 26], [34, 26]]);
    x.fillStyle = "#ffe14d";
    x.fill();
    x.stroke();
  },
  flamme: (x) => {
    x.beginPath();
    x.moveTo(32, 4);
    x.bezierCurveTo(46, 20, 56, 30, 50, 46);
    x.bezierCurveTo(46, 58, 18, 58, 14, 44);
    x.bezierCurveTo(10, 32, 22, 26, 22, 14);
    x.bezierCurveTo(28, 18, 30, 12, 32, 4);
    x.closePath();
    x.fillStyle = "#ff6a1f";
    x.fill();
    x.stroke();
    x.beginPath();
    x.moveTo(32, 30);
    x.bezierCurveTo(40, 40, 42, 48, 36, 52);
    x.bezierCurveTo(28, 54, 22, 48, 26, 40);
    x.closePath();
    x.fillStyle = "#ffd23a";
    x.fill();
  },
  nuage: (x) => {
    x.beginPath();
    x.arc(22, 38, 14, Math.PI * 0.5, Math.PI * 1.5);
    x.arc(34, 24, 14, Math.PI, Math.PI * 2);
    x.arc(46, 36, 12, Math.PI * 1.5, Math.PI * 2.5);
    x.closePath();
    x.fillStyle = "#f4f8ff";
    x.fill();
    x.stroke();
  },
  visage: (x) => {
    x.beginPath();
    x.arc(32, 32, 26, 0, Math.PI * 2);
    x.fillStyle = "#ffd23a";
    x.fill();
    x.stroke();
    x.fillStyle = ENCRE;
    x.beginPath();
    x.arc(23, 26, 3.4, 0, Math.PI * 2);
    x.arc(41, 26, 3.4, 0, Math.PI * 2);
    x.fill();
    x.beginPath();
    x.arc(32, 34, 14, 0.2 * Math.PI, 0.8 * Math.PI);
    x.lineWidth = 3.4;
    x.lineCap = "round";
    x.stroke();
  },
  soleil: (x) => {
    etoile(x, 32, 32, 29, 20, 12);
    x.fillStyle = "#ff9f1a";
    x.fill();
    x.stroke();
    x.beginPath();
    x.arc(32, 32, 14, 0, Math.PI * 2);
    x.fillStyle = "#ffe066";
    x.fill();
    x.stroke();
  },
  lune: (x) => {
    x.beginPath();
    x.arc(32, 32, 26, 0.55 * Math.PI, 1.55 * Math.PI, false);
    x.arc(42, 28, 22, 1.45 * Math.PI, 0.45 * Math.PI, true);
    x.closePath();
    x.fillStyle = "#fff0a6";
    x.fill();
    x.stroke();
  },
  fleur: (x) => {
    x.fillStyle = "#ff6fae";
    for (let i = 0; i < 5; i++) {
      const a = (Math.PI * 2 * i) / 5 - Math.PI / 2;
      x.beginPath();
      x.arc(32 + Math.cos(a) * 15, 32 + Math.sin(a) * 15, 11.5, 0, Math.PI * 2);
      x.fill();
      x.stroke();
    }
    x.beginPath();
    x.arc(32, 32, 9, 0, Math.PI * 2);
    x.fillStyle = "#ffd23a";
    x.fill();
    x.stroke();
  },
  poisson: (x) => {
    x.beginPath();
    x.ellipse(28, 32, 22, 15, 0, 0, Math.PI * 2);
    x.fillStyle = "#3aa7ff";
    x.fill();
    x.stroke();
    polygone(x, [[46, 32], [60, 18], [60, 46]]);
    x.fill();
    x.stroke();
    x.beginPath();
    x.arc(18, 28, 3.2, 0, Math.PI * 2);
    x.fillStyle = "#ffffff";
    x.fill();
    x.fillStyle = ENCRE;
    x.beginPath();
    x.arc(18, 28, 1.5, 0, Math.PI * 2);
    x.fill();
  },
  coeur: (x) => {
    x.beginPath();
    x.moveTo(32, 56);
    x.bezierCurveTo(2, 36, 4, 8, 19, 8);
    x.bezierCurveTo(27, 8, 31, 14, 32, 20);
    x.bezierCurveTo(33, 14, 37, 8, 45, 8);
    x.bezierCurveTo(60, 8, 62, 36, 32, 56);
    x.closePath();
    x.fillStyle = "#e8233f";
    x.fill();
    x.stroke();
  },
  crane: (x) => {
    x.beginPath();
    x.arc(32, 27, 22, 0.8 * Math.PI, 0.2 * Math.PI);
    x.lineTo(44, 56);
    x.lineTo(20, 56);
    x.closePath();
    x.fillStyle = "#f4f2ec";
    x.fill();
    x.stroke();
    x.fillStyle = ENCRE;
    for (const a of [23, 41]) {
      x.beginPath();
      x.arc(a, 29, 6, 0, Math.PI * 2);
      x.fill();
    }
    polygone(x, [[32, 36], [28, 44], [36, 44]]);
    x.fill();
    for (const a of [26, 32, 38]) x.fillRect(a - 1, 48, 2, 8);
  },
  trefle: (x) => {
    x.fillStyle = "#2fb35a";
    polygone(x, [[30, 34], [34, 34], [40, 60], [24, 60]]);
    x.fill();
    x.stroke();
    for (const [a, b] of [[32, 17], [18, 35], [46, 35]] as const) {
      x.beginPath();
      x.arc(a, b, 13, 0, Math.PI * 2);
      x.fill();
      x.stroke();
    }
  },
  diamant: (x) => {
    polygone(x, [[18, 10], [46, 10], [60, 26], [32, 58], [4, 26]]);
    x.fillStyle = "#59d8ff";
    x.fill();
    x.stroke();
    polygone(x, [[4, 26], [60, 26], [46, 10], [32, 26], [18, 10]]);
    x.stroke();
  },
  fusee: (x) => {
    x.fillStyle = "#e8233f";
    polygone(x, [[22, 34], [10, 52], [24, 46]]);
    x.fill();
    x.stroke();
    polygone(x, [[42, 34], [54, 52], [40, 46]]);
    x.fill();
    x.stroke();
    x.beginPath();
    x.moveTo(32, 4);
    x.bezierCurveTo(46, 16, 46, 34, 40, 48);
    x.lineTo(24, 48);
    x.bezierCurveTo(18, 34, 18, 16, 32, 4);
    x.closePath();
    x.fillStyle = "#f4f2ec";
    x.fill();
    x.stroke();
    x.beginPath();
    x.arc(32, 24, 6, 0, Math.PI * 2);
    x.fillStyle = "#3aa7ff";
    x.fill();
    x.stroke();
    polygone(x, [[26, 50], [38, 50], [32, 62]]);
    x.fillStyle = "#ff9f1a";
    x.fill();
  },
  cible: (x) => {
    for (const [r, c] of [[28, "#e8233f"], [20, "#f4f2ec"], [12, "#e8233f"], [4, "#f4f2ec"]] as const) {
      x.beginPath();
      x.arc(32, 32, r, 0, Math.PI * 2);
      x.fillStyle = c;
      x.fill();
      x.stroke();
    }
  },
  ancre: (x) => {
    const trait = () => {
      x.beginPath();
      x.arc(32, 12, 6, 0, Math.PI * 2);
      x.moveTo(32, 18);
      x.lineTo(32, 54);
      x.moveTo(20, 26);
      x.lineTo(44, 26);
      x.moveTo(10, 36);
      x.bezierCurveTo(12, 50, 22, 54, 32, 54);
      x.bezierCurveTo(42, 54, 52, 50, 54, 36);
    };
    x.lineCap = "round";
    trait();
    x.lineWidth = 10;
    x.stroke();
    trait();
    x.lineWidth = 4;
    x.strokeStyle = "#f4f2ec";
    x.stroke();
  },
  piment: (x) => {
    x.beginPath();
    x.moveTo(44, 16);
    x.bezierCurveTo(58, 26, 46, 56, 8, 56);
    x.bezierCurveTo(26, 46, 26, 34, 30, 20);
    x.bezierCurveTo(32, 14, 40, 12, 44, 16);
    x.closePath();
    x.fillStyle = "#e8233f";
    x.fill();
    x.stroke();
    polygone(x, [[30, 20], [38, 16], [40, 6], [46, 8], [44, 16], [48, 20], [38, 22]]);
    x.fillStyle = "#2fb35a";
    x.fill();
    x.stroke();
  },
  couronne: (x) => {
    polygone(x, [[8, 50], [6, 18], [20, 32], [32, 10], [44, 32], [58, 18], [56, 50]]);
    x.fillStyle = "#ffcf2e";
    x.fill();
    x.stroke();
    x.fillStyle = "#e23d5a";
    for (const [a, b] of [[20, 43], [32, 43], [44, 43]] as const) {
      x.beginPath();
      x.arc(a, b, 3.6, 0, Math.PI * 2);
      x.fill();
    }
  },
};

let bande: CanvasTexture | null = null;

/** La bande des autocollants (une case de 64 px chacun, couleurs cuites) ; faite une fois. `null` sans DOM (tests). */
export function bandeAutocollants(): Texture | null {
  if (bande) return bande;
  if (typeof document === "undefined") return null;
  const toile = document.createElement("canvas");
  toile.width = CASE * AUTOCOLLANTS.length;
  toile.height = CASE;
  const x = toile.getContext("2d");
  if (!x) return null;
  AUTOCOLLANTS.forEach((id, i) => {
    x.save();
    x.translate(CASE * i, 0);
    x.lineJoin = "round";
    x.lineWidth = 3;
    x.strokeStyle = ENCRE;
    DESSINS[id]?.(x);
    x.restore();
  });
  bande = new CanvasTexture(toile);
  bande.colorSpace = SRGBColorSpace;
  bande.minFilter = LinearFilter; // pas de mipmaps : pas de couture entre deux cases
  bande.magFilter = LinearFilter;
  bande.generateMipmaps = false;
  return bande;
}

/** Dessine un autocollant dans un canvas 2D (la vignette du Garage). */
export function dessinerAutocollant(x: CanvasRenderingContext2D, id: string): void {
  x.save();
  x.lineJoin = "round";
  x.lineWidth = 3;
  x.strokeStyle = ENCRE;
  DESSINS[id]?.(x);
  x.restore();
}

/** Lot TCG11d — les couleurs des néons sous caisse (hex) ; `arc` (l'arc-en-ciel) tourne : il n'a pas de couleur fixe. */
export const NEONS: Readonly<Record<string, number>> = { violet: 0xa43cff, cyan: 0x18e6ff, bleu: 0x2f6bff, vert: 0x2dff7a, rose: 0xff3fb0, jaune: 0xffe53a, orange: 0xff8a1f, rouge: 0xff2a3a, blanc: 0xf4f8ff };
/** Lot TCG11d — les couleurs de la fumée de pneus (hex) ; `classique` : la fumée grise de toujours, `arc` : l'arc-en-ciel qui tourne. */
export const FUMEES: Readonly<Record<string, number>> = { rose: 0xff5fb8, bleue: 0x3f86ff, verte: 0x35e07a, violette: 0xa755ff, jaune: 0xffe14a, orange: 0xff8f2a, rouge: 0xff3b3b, cyan: 0x2ee8ee, blanche: 0xffffff };
