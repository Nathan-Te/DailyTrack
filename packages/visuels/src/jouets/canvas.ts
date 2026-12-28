import { type Bouche, type FormeJouet, type PoseYeuxJouet, type Point, RAYON, RAYON_RENTRANT, refletsDe, teintesDe } from "./index";

// Le PEINTRE des blocs jouets (lot DA3), en Canvas 2D : le seul endroit qui dessine un jouet. Le dessinateur Three.js (`./three`) pose les images qu'il peint en textures : les deux donnent la même image.
// Chaque image est préparée UNE fois (forme × couleur × taille) puis recopiée : aucun flou ni dégradé n'est recalculé par trame.

export interface Image {
  canvas: HTMLCanvasElement;
  /** Le coin haut-gauche (en cases, y vers le haut) et les dimensions de l'image en cases. */
  x: number;
  y: number;
  l: number;
  h: number;
}

export interface Lisere {
  couleur: string;
  /** L'épaisseur, en cases. */
  largeur: number;
}

const toile = (l: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] => {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.ceil(l));
  c.height = Math.max(1, Math.ceil(h));
  return [c, c.getContext("2d")!];
};

/** Le chemin arrondi d'une forme, en pixels : `X`, `Y` convertissent les cases. */
export function tracer(g: CanvasRenderingContext2D | Path2D, f: FormeJouet, px: number, X: (x: number) => number, Y: (y: number) => number): void {
  for (const b of f.boucles) {
    const n = b.length;
    const milieu = (a: Point, c: Point): Point => ({ x: (a.x + c.x) / 2, y: (a.y + c.y) / 2 });
    const d = milieu(b[n - 1]!, b[0]!);
    g.moveTo(X(d.x), Y(d.y));
    for (let i = 0; i < n; i++) {
      const p = b[i]!;
      const s = b[(i + 1) % n]!;
      const a = b[(i + n - 1) % n]!;
      const sortant = (p.x - a.x) * (s.y - p.y) - (p.y - a.y) * (s.x - p.x) > 0;
      const court = Math.min(Math.hypot(s.x - p.x, s.y - p.y), Math.hypot(p.x - a.x, p.y - a.y)) / 2;
      const m = milieu(p, s);
      g.arcTo(X(p.x), Y(p.y), X(m.x), Y(m.y), Math.min(sortant ? RAYON : RAYON_RENTRANT, court) * px);
    }
    g.closePath();
  }
}

const caches = new Map<string, Image>();
/** Le cache des images ; vidé quand il grossit trop (un changement de taille d'écran en crée de nouvelles). */
function cache(cle: string, fabrique: () => Image): Image {
  let i = caches.get(cle);
  if (!i) {
    if (caches.size > 400) caches.clear();
    caches.set(cle, (i = fabrique()));
  }
  return i;
}
const cleDe = (f: FormeJouet): string => f.boucles.map((b) => b.map((p) => `${p.x},${p.y}`).join(" ")).join("|");

/** Le corps d'un jouet, `px` pixels par case. */
export function imageCorps(f: FormeJouet, couleur: string, px: number, lisere: Lisere | null = null): Image {
  return cache(`c${cleDe(f)}${couleur}${px}${lisere ? lisere.couleur + lisere.largeur : ""}`, () => {
    const marge = 2;
    const [c, g] = toile((f.x1 - f.x0) * px + 2 * marge, (f.y1 - f.y0) * px + 2 * marge);
    const X = (x: number): number => (x - f.x0) * px + marge;
    const Y = (y: number): number => (f.y1 - y) * px + marge;
    const t = teintesDe(couleur);
    const chemin = new Path2D();
    tracer(chemin, f, px, X, Y);
    g.fillStyle = t.base;
    g.fill(chemin);
    g.save();
    g.clip(chemin);
    // La lumière vient d'en haut : un dégradé doux sur toute la hauteur.
    const d = g.createLinearGradient(0, Y(f.y1), 0, Y(f.y0));
    d.addColorStop(0, "rgba(255,255,255,0.16)");
    d.addColorStop(0.55, "rgba(255,255,255,0)");
    d.addColorStop(1, "rgba(40,10,50,0.10)");
    g.fillStyle = d;
    g.fillRect(0, 0, c.width, c.height);
    g.lineJoin = "round";
    if (lisere) {
      g.strokeStyle = lisere.couleur;
      g.lineWidth = 2 * lisere.largeur * px;
      g.stroke(chemin);
    }
    // Le bord adouci : trois passes de plus en plus étroites.
    g.strokeStyle = t.bord;
    for (const [l, a] of [[0.15, 0.14], [0.09, 0.2], [0.04, 0.45]] as const) {
      g.globalAlpha = a;
      g.lineWidth = l * px;
      g.stroke(chemin);
    }
    // Un croissant sombre en bas, un croissant clair en haut : ce qui reste de la forme quand on la décale.
    const croissant = (dy: number, teinte: string, alpha: number): void => {
      const p = new Path2D();
      p.rect(-px, -px, c.width + 2 * px, c.height + 2 * px);
      tracer(p, f, px, X, (y) => Y(y) + dy * px);
      g.globalAlpha = alpha;
      g.fillStyle = teinte;
      g.fill(p, "evenodd");
    };
    for (const [dy, a] of [[-0.13, 0.18], [-0.07, 0.38]] as const) croissant(dy, t.dessous, a);
    for (const [dy, a] of [[0.1, 0.2], [0.05, 0.4]] as const) croissant(dy, t.dessus, a);
    g.globalAlpha = 0.72;
    g.strokeStyle = "#FFFFFF";
    g.lineCap = "round";
    g.lineWidth = 0.055 * px;
    g.beginPath();
    for (const r of refletsDe(f)) {
      g.moveTo(X(r.x0), Y(r.y));
      g.lineTo(X(r.x1), Y(r.y));
    }
    g.stroke();
    g.restore();
    return { canvas: c, x: f.x0 - marge / px, y: f.y1 + marge / px, l: c.width / px, h: c.height / px };
  });
}

/** L'ombre portée douce d'un jouet (à décaler vers le bas et la droite par celui qui la pose). */
export function imageOmbre(f: FormeJouet, px: number): Image {
  return cache(`o${cleDe(f)}${px}`, () => {
    const marge = Math.ceil(0.35 * px);
    const [c, g] = toile((f.x1 - f.x0) * px + 2 * marge, (f.y1 - f.y0) * px + 2 * marge);
    // Le flou d'ombre du contexte : la forme est tracée hors de l'image, seule son ombre y tombe (`filter: blur` n'existe pas partout).
    const loin = c.width + px * 4;
    g.shadowColor = "rgba(20,24,60,0.34)";
    g.shadowBlur = 0.22 * px;
    g.shadowOffsetX = loin;
    g.beginPath();
    tracer(g, f, px, (x) => (x - f.x0) * px + marge - loin, (y) => (f.y1 - y) * px + marge);
    g.fill();
    return { canvas: c, x: f.x0 - marge / px, y: f.y1 + marge / px, l: c.width / px, h: c.height / px };
  });
}
/** Le décalage de l'ombre, en cases (y vers le haut). */
export const DECALAGE_OMBRE = { x: 0.14, y: -0.18 } as const;

/** Recopie une image de jouet ; `(ox, oy)` : le pixel de l'origine de la forme, `px` : pixels par case à l'écran. */
export function poser(g: CanvasRenderingContext2D, i: Image, ox: number, oy: number, px: number): void {
  g.drawImage(i.canvas, ox + i.x * px, oy - i.y * px, i.l * px, i.h * px);
}

// --- Les pièces du visage, chacune préparée une fois ---
export type Visage = "blanc" | "pupille" | "ferme" | "miclos" | "sourcil" | Bouche;
const COTE_VISAGE = 96;
const SOMBRE = "#1F1B2C";

/** Une pièce du visage, dans un carré de côté 1 (le disque de l'œil occupe tout le carré). */
export function imageVisage(v: Visage): HTMLCanvasElement {
  return cache(`v${v}`, () => {
    const s = COTE_VISAGE;
    const [c, g] = toile(s, s);
    const m = s / 2;
    const disque = (x: number, y: number, r: number, teinte: string | CanvasGradient): void => {
      g.fillStyle = teinte;
      g.beginPath();
      g.arc(x, y, r, 0, 2 * Math.PI);
      g.fill();
    };
    g.lineCap = "round";
    g.strokeStyle = SOMBRE;
    if (v === "blanc") {
      disque(m, m, m - 1, "rgba(40,20,60,0.28)");
      const d = g.createRadialGradient(m, m * 0.7, m * 0.2, m, m, m);
      d.addColorStop(0, "#FFFFFF");
      d.addColorStop(1, "#E4E0EE");
      disque(m, m * 0.97, m - 5, d);
    } else if (v === "pupille") {
      disque(m, m, m - 1, SOMBRE);
      disque(m * 1.34, m * 0.62, m * 0.3, "#FFFFFF");
      disque(m * 0.66, m * 1.34, m * 0.13, "rgba(255,255,255,0.7)");
    } else if (v === "ferme") {
      g.lineWidth = s * 0.13;
      g.beginPath();
      g.arc(m, m * 1.3, m * 0.68, 1.2 * Math.PI, 1.8 * Math.PI);
      g.stroke();
    } else if (v === "miclos") {
      // La moitié basse de l'œil, la paupière en trait droit et la pupille tombée.
      g.save();
      g.beginPath();
      g.rect(0, m * 0.92, s, s);
      g.clip();
      disque(m, m, m - 1, "rgba(40,20,60,0.28)");
      disque(m, m * 0.97, m - 5, "#F2F0F8");
      disque(m, m * 1.32, m * 0.34, SOMBRE);
      g.restore();
      g.lineWidth = s * 0.12;
      g.beginPath();
      g.moveTo(s * 0.06, m * 0.94);
      g.lineTo(s * 0.94, m * 0.94);
      g.stroke();
    } else if (v === "sourcil") {
      g.lineWidth = s * 0.2;
      g.beginPath();
      g.moveTo(s * 0.12, m);
      g.lineTo(s * 0.88, m);
      g.stroke();
    } else if (v === "content") {
      g.lineWidth = s * 0.13;
      g.beginPath();
      g.arc(m, m * 0.6, m * 0.6, 0.15 * Math.PI, 0.85 * Math.PI);
      g.stroke();
    } else if (v === "inquiet") {
      g.lineWidth = s * 0.12;
      g.beginPath();
      g.arc(m, m * 1.72, m * 0.68, 1.25 * Math.PI, 1.75 * Math.PI);
      g.stroke();
    } else {
      disque(m, m, m * 0.42, SOMBRE);
      disque(m, m * 1.14, m * 0.2, "#C4546A");
    }
    return { canvas: c, x: 0, y: 0, l: 1, h: 1 };
  }).canvas;
}

/** La taille (en cases, pour une pièce de taille 1) de la bouche. */
export const LARGEUR_BOUCHE = 0.26;

/** Les yeux et la bouche d'un jouet ; `(ox, oy)` : le pixel de l'origine des cases de la pose, `px` : pixels par case. */
export function dessinerVisage(g: CanvasRenderingContext2D, pose: PoseYeuxJouet, ox: number, oy: number, px: number): void {
  const image = (v: Visage, x: number, y: number, l: number, h: number, rot = 0): void => {
    g.save();
    g.translate(ox + x * px, oy - y * px);
    if (rot) g.rotate(-rot);
    g.drawImage(imageVisage(v), (-l * px) / 2, (-h * px) / 2, l * px, h * px);
    g.restore();
  };
  for (const o of pose.yeux) {
    const d = 2 * o.rBlanc;
    if (o.ferme) image("ferme", o.x, o.y, d * o.sx, d * o.sx);
    else if (o.miclos) image("miclos", o.x, o.y, d * o.sx, d * o.sx);
    else {
      image("blanc", o.x, o.y, d * o.sx, d * o.sy);
      const r = 2 * o.pupille.r;
      image("pupille", o.x + o.pupille.x * o.sx, o.y + o.pupille.y * o.sy, r * o.sx, r * Math.min(o.sx * 1.12, o.sy));
    }
  }
  for (const o of pose.yeux) if (o.sourcil.visible) image("sourcil", o.sourcil.x, o.sourcil.y + 0.03, o.sourcil.w, o.sourcil.h * 3, o.sourcil.rot);
  const b = pose.bouche;
  image(b.genre, b.x, b.y, LARGEUR_BOUCHE * b.taille, LARGEUR_BOUCHE * b.taille);
}
