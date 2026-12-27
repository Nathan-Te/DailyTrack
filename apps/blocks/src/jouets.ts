import type { Famille, Special } from "@cdj/blocks-sim";
import { type Expression, type Genre, melanger, type Niveau } from "@cdj/visuels/blocs";
import { boucheDe, disposerYeuxJouet, formeDe, type FormeJouet, PIECES_JOUETS } from "@cdj/visuels/jouets";
import { DECALAGE_OMBRE, dessinerVisage, imageCorps, imageOmbre, poser, tracer } from "@cdj/visuels/jouets/canvas";
import { colline, degrade, nuage, phare } from "@cdj/visuels/jouets/decor";
import { boitesDeCases, type Case } from "./boites";
import { dessinerIcone } from "./symbolesIcones";

// Lot DA3 — Blocks en « blocs-jouets » : la grille en plateau creusé, le plateau des trois pièces, les pièces d'un seul tenant, l'ombre, l'aperçu, les éclats de plastique, les tuiles des symboles, et les décors
// du port et de la nuit. **De l'affichage seulement.** Module à la demande (`jouets-`, ligne `blocks.demande`) ; les blocs viennent de `@cdj/visuels/jouets` (les mêmes images que Tower). Canvas 2D, aucune 3D :
// chaque pièce est peinte une fois puis recopiée.

type G = CanvasRenderingContext2D;
export interface Rectangle {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Les couleurs du plateau creusé et de ses cases, par thème. */
export const PLATEAUX: Readonly<Record<string, { plateau: string; case: string; carte: string }>> = {
  port: { plateau: "#2C709A", case: "#4A9AC4", carte: "#FDFAF4" },
  chantier: { plateau: "#444E63", case: "#66718A", carte: "#FDFAF4" },
  canyon: { plateau: "#8C4430", case: "#AE5F46", carte: "#FFF8EE" },
  banquise: { plateau: "#3B6A93", case: "#5A8DB5", carte: "#FBFEFF" },
  jungle: { plateau: "#27604A", case: "#3F7F63", carte: "#FBFAF0" },
  nuit: { plateau: "#1D2850", case: "#313E72", carte: "#E6EAF8" },
};
/** Les cases de départ d'un scénario et les pièces grisées. */
export const GRIS = "#AEB6C6";
export const DEPART = "#C9A27C";
const FORMES: Readonly<Record<Exclude<Famille, "rectangle">, "I" | "O" | "T" | "L" | "J" | "S" | "Z">> = { petite: "O", barre: "I", carre: "J", coin: "S", l: "L", grandL: "Z", tsz: "T" };
/** La couleur jouet d'une famille ; « rectangle » : le mélange du J et du S, comme avant. */
export function familleJouet(theme: string, f: Famille): string {
  const p = PIECES_JOUETS[theme as keyof typeof PIECES_JOUETS] ?? PIECES_JOUETS.port;
  return f === "rectangle" ? melanger(p.J, p.S, 0.5) : p[FORMES[f]];
}
/** La tuile de chaque symbole : son fond, son trait et son accent. */
export const TUILES: Readonly<Record<Special, { fond: string; trait: string; accent: string }>> = {
  bombe: { fond: "#FF6A3D", trait: "#1F1B2C", accent: "#FFE14D" },
  eclair: { fond: "#2B3A7A", trait: "#10163A", accent: "#FFE14D" },
  etoile: { fond: "#FFB81F", trait: "#8A5200", accent: "#FFFFFF" },
  peinture: { fond: "#FFF8EC", trait: "#C4554A", accent: "#FFFFFF" },
  aimant: { fond: "#8FE3D6", trait: "#D8342F", accent: "#1F1B2C" },
};

const rond = (g: G | Path2D, x: number, y: number, l: number, h: number, r: number): void => {
  const k = Math.max(0, Math.min(r, l / 2, h / 2));
  g.moveTo(x + k, y);
  g.arcTo(x + l, y, x + l, y + h, k);
  g.arcTo(x + l, y + h, x, y + h, k);
  g.arcTo(x, y + h, x, y, k);
  g.arcTo(x, y, x + l, y, k);
  g.closePath();
};
const boite = (g: G, x: number, y: number, l: number, h: number, r: number, teinte: string | CanvasGradient): void => {
  g.fillStyle = teinte;
  g.beginPath();
  rond(g, x, y, l, h, r);
  g.fill();
};

/** Le décor du port ou de la nuit, derrière la grille : un fond peint une fois, des nuages qui passent. Les autres thèmes gardent leur décor. */
function decorJouet(theme: string): { dimensionner(l: number, h: number, dpr: number): void; dessiner(g: G, t: number, reduit: boolean): void } | null {
  if (theme !== "port" && theme !== "nuit") return null;
  const nuit = theme === "nuit";
  const c = document.createElement("canvas");
  const boules = document.createElement("canvas");
  boules.width = 300;
  boules.height = 180;
  nuage(boules.getContext("2d")!, 138, 100, 62, nuit ? "#5A6FA8" : "#FFFFFF", nuit ? "#384A7A" : "#CFE3F5");
  let l = 1;
  let h = 1;
  return {
    dimensionner(largeur, hauteur, dpr) {
      l = largeur;
      h = hauteur;
      c.width = Math.max(1, Math.round(l * dpr));
      c.height = Math.max(1, Math.round(h * dpr));
      const g = c.getContext("2d")!;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      degrade(g, 0, 0, l, h, nuit ? "#131F45" : "#47ACF8", nuit ? "#41548C" : "#D3EFFB");
      if (nuit) {
        g.fillStyle = "#FFF6E0";
        for (let i = 0; i < 60; i++) {
          g.globalAlpha = 0.3 + ((i * 7) % 10) / 16;
          g.beginPath();
          g.arc(((i * 397) % 1021) / 1021 * l, ((i * 631) % 1013) / 1013 * h * 0.75, 0.6 + (i % 3) * 0.5, 0, 2 * Math.PI);
          g.fill();
        }
        g.globalAlpha = 1;
        boite(g, l * 0.82, h * 0.05, 34, 34, 17, "#F7EDC8");
      }
      const u = Math.min(l, h);
      const mer = h - u * 0.1;
      colline(g, l * 0.12, mer, u * 0.42, u * 0.17, nuit ? "#34508A" : "#A6DCD2", nuit ? "#2C4579" : "#9AD6CF");
      colline(g, l * 0.86, mer, u * 0.55, u * 0.2, nuit ? "#2A4274" : "#93DDB6", nuit ? "#223763" : "#78BF9C");
      degrade(g, 0, mer, l, h - mer, nuit ? "#1B2F5C" : "#5FA9CC", nuit ? "#0D1834" : "#3C7FA6");
      phare(g, l * 0.09, mer + u * 0.01, u * 0.2);
      colline(g, l * 0.09, mer + u * 0.012, u * 0.11, u * 0.035, nuit ? "#24395F" : "#A2EC90", nuit ? "#1B2C4C" : "#86CE86");
      g.strokeStyle = "rgba(255,255,255,0.3)";
      g.lineWidth = 2;
      g.lineCap = "round";
      g.beginPath();
      for (const [x, y, k] of [[0.22, 0.35, 0.06], [0.55, 0.62, 0.09], [0.8, 0.3, 0.05], [0.36, 0.8, 0.07]] as const) {
        g.moveTo(l * x, mer + (h - mer) * y);
        g.lineTo(l * (x + k), mer + (h - mer) * y);
      }
      g.stroke();
    },
    dessiner(g, t, reduit) {
      g.drawImage(c, 0, 0, l, h);
      const u = Math.min(l, h);
      [[0.08, 0.04, 0.34], [0.7, 0.12, 0.26], [0.4, 0.73, 0.3]].forEach(([x, y, k], i) => {
        const large = u * k!;
        const x0 = reduit ? l * x! : ((((l * x! + t * (4 + i * 2)) % (l + large)) + l + large) % (l + large)) - large * 0.5;
        g.drawImage(boules, x0, h * y!, large, large * 0.6);
      });
    },
  };
}

export type StyleJouet = ReturnType<typeof creerStyle>;

export function creerStyle(theme: string) {
  const p = PLATEAUX[theme] ?? PLATEAUX.port!;
  const formes = new Map<string, FormeJouet>();
  const formeCases = (cases: readonly Case[]): FormeJouet => {
    const cle = cases.map((c) => `${c.col},${c.ligne}`).join(" ");
    let f = formes.get(cle);
    if (!f) formes.set(cle, (f = formeDe(boitesDeCases(cases, 0, 0))));
    return f;
  };
  /** La résolution des images : la taille des cases de la grille × la densité de l'écran (les pièces au repos les recopient en plus petit). */
  let net = 96;
  let fond: HTMLCanvasElement | null = null;
  let cleFond = "";

  const chemin = (cases: readonly Case[], x: number, y: number, cote: number): Path2D => {
    const c = new Path2D();
    tracer(c, formeCases(cases), cote, (cx) => x + cx * cote, (cy) => y - cy * cote);
    return c;
  };
  /** L'ombre douce sous les cases ; `(x, y)` : le pixel du coin haut-gauche de la case (0, 0). */
  const ombre = (g: G, cases: readonly Case[], x: number, y: number, cote: number): void => poser(g, imageOmbre(formeCases(cases), net), x + DECALAGE_OMBRE.x * cote, y - DECALAGE_OMBRE.y * cote, cote);
  const corps = (g: G, cases: readonly Case[], x: number, y: number, cote: number, couleur: string): void => poser(g, imageCorps(formeCases(cases), couleur, net), x, y, cote);

  return {
    theme,
    decor: decorJouet(theme),
    famille: (f: Famille): string => familleJouet(theme, f),
    depart: DEPART,
    gris: GRIS,
    dimensionner(cote: number, dpr: number): void {
      net = Math.max(16, Math.round(cote * dpr));
    },
    ombre,
    corps,
    /** Les yeux et la bouche posés sur la case `c` ; `(x, y)` : le pixel du coin de la case (0, 0). */
    visage(g: G, c: Case, x: number, y: number, cote: number, expression: Expression, genre: Genre, niveau: Niveau, t: number, phase: number): void {
      dessinerVisage(g, disposerYeuxJouet(c.col + 0.5, -(c.ligne + 0.5), 1, expression, boucheDe(genre, niveau), t, phase), x, y, cote);
    },
    /** Le plateau creusé de la grille et ses 64 cases (préparé une fois par taille) ; `eclairees` : les cases que la pose effacerait. */
    grille(g: G, r: Rectangle, cote: number, eclairees: readonly Case[], dpr: number): void {
      // 6 px au plus : sous les 8 px d'écart avec les plaques du HUD et de marge au bord de l'écran (`miseEnPage.ts`).
      const marge = Math.min(6, cote * 0.14);
      const cle = `${cote},${dpr}`;
      if (!fond || cle !== cleFond) {
        cleFond = cle;
        fond = document.createElement("canvas");
        const l = 8 * cote + 2 * marge;
        fond.width = Math.ceil(l * dpr);
        fond.height = Math.ceil((l + marge) * dpr);
        const f = fond.getContext("2d")!;
        f.scale(dpr, dpr);
        boite(f, 0, marge * 0.6, l, l, marge * 2.4, "rgba(20,24,60,0.22)");
        const bord = f.createLinearGradient(0, 0, 0, l);
        bord.addColorStop(0, melanger(p.plateau, "#FFFFFF", 0.3));
        bord.addColorStop(0.08, p.plateau);
        bord.addColorStop(1, melanger(p.plateau, "#000000", 0.18));
        boite(f, 0, 0, l, l, marge * 2.4, bord);
        for (let i = 0; i < 64; i++) {
          const x = marge + (i % 8) * cote + cote * 0.035;
          const y = marge + (i >> 3) * cote + cote * 0.035;
          const k = cote * 0.93;
          boite(f, x, y, k, k, cote * 0.14, melanger(p.case, "#000000", 0.18));
          boite(f, x, y + cote * 0.05, k, k - cote * 0.05, cote * 0.14, p.case);
        }
      }
      g.drawImage(fond, r.x - marge, r.y - marge, fond.width / dpr, fond.height / dpr);
      for (const c of eclairees) boite(g, r.x + c.col * cote + cote * 0.035, r.y + c.ligne * cote + cote * 0.035, cote * 0.93, cote * 0.93, cote * 0.14, "rgba(255,255,255,0.55)");
    },
    /** La plaque blanche des trois pièces. */
    carte(g: G, r: Rectangle): void {
      boite(g, r.x, r.y + 5, r.w, r.h, 18, "rgba(20,24,60,0.2)");
      boite(g, r.x, r.y, r.w, r.h, 18, p.carte);
    },
    /** Un emplacement : un creux léger (vide : plus pâle) ; `choisi` au clavier : un anneau, forme et couleur. */
    emplacement(g: G, r: Rectangle, vide: boolean, choisi: boolean, encre: string, surligne: string): void {
      boite(g, r.x + 1, r.y + 1, r.w - 2, r.h - 2, 12, vide ? "rgba(70,80,130,0.06)" : "rgba(70,80,130,0.11)");
      if (!choisi) return;
      g.save();
      g.beginPath();
      rond(g, r.x + 2, r.y + 2, r.w - 4, r.h - 4, 12);
      g.strokeStyle = encre;
      g.lineWidth = 6;
      g.stroke();
      g.strokeStyle = surligne;
      g.lineWidth = 3;
      g.stroke();
      g.restore();
    },
    /** Des hachures sur une pièce grisée : le grisé se lit à la forme. */
    hachures(g: G, cases: readonly Case[], x: number, y: number, cote: number): void {
      const f = formeCases(cases);
      g.save();
      g.clip(chemin(cases, x, y, cote));
      g.strokeStyle = "rgba(35,30,60,0.35)";
      g.lineWidth = Math.max(2, cote * 0.1);
      g.beginPath();
      const x0 = x + f.x0 * cote;
      const x1 = x + f.x1 * cote;
      const y0 = y - f.y1 * cote;
      const haut = (f.y1 - f.y0) * cote;
      for (let d = x0 - haut; d < x1; d += cote * 0.34) {
        g.moveTo(d, y0 + haut);
        g.lineTo(d + haut, y0);
      }
      g.stroke();
      g.restore();
    },
    /** La place visée : la pièce en transparence, cernée de pointillés ; illégale : rouge et barrée de croix (la forme, pas seulement la couleur). */
    fantome(g: G, cases: readonly Case[], x: number, y: number, cote: number, couleur: string, legale: boolean, alerte: string): void {
      g.save();
      if (legale) {
        g.globalAlpha = 0.45;
        corps(g, cases, x, y, cote, couleur);
        g.globalAlpha = 1;
      }
      g.lineWidth = Math.max(2, cote * 0.07);
      g.strokeStyle = legale ? "#FFFFFF" : alerte;
      g.setLineDash(legale ? [cote * 0.22, cote * 0.14] : []);
      g.stroke(chemin(cases, x, y, cote));
      if (!legale) {
        g.beginPath();
        for (const c of cases) {
          const [cx, cy, k] = [x + (c.col + 0.5) * cote, y + (c.ligne + 0.5) * cote, cote * 0.2];
          g.moveTo(cx - k, cy - k);
          g.lineTo(cx + k, cy + k);
          g.moveTo(cx - k, cy + k);
          g.lineTo(cx + k, cy - k);
        }
        g.stroke();
      }
      g.restore();
    },
    /** Une case qui serait effacée : un anneau rond clair, doublé d'un trait sombre. */
    anneau(g: G, x: number, y: number, cote: number, surligne: string): void {
      g.save();
      g.beginPath();
      rond(g, x + 3, y + 3, cote - 6, cote - 6, cote * 0.18);
      g.strokeStyle = "rgba(40,20,60,0.55)";
      g.lineWidth = 5;
      g.stroke();
      g.strokeStyle = surligne;
      g.lineWidth = 3;
      g.stroke();
      g.restore();
    },
    /** La brève lumière sur une case qui s'efface (`force` de 0 à 1) : sur la case seule, jamais sur l'écran. */
    lumiere(g: G, x: number, y: number, cote: number, force: number): void {
      g.save();
      g.globalAlpha = 0.85 * force;
      boite(g, x + cote * 0.06, y + cote * 0.06, cote * 0.88, cote * 0.88, cote * 0.2, "#FFFFFF");
      g.restore();
    },
    /** Un éclat de plastique : un quadrilatère irrégulier avec son reflet. `s` : sa taille en pixels, `n` : de quoi varier sa forme. */
    eclat(g: G, s: number, couleur: string, n: number): void {
      const k = 0.35 + (n % 3) * 0.12;
      g.fillStyle = couleur;
      g.beginPath();
      g.moveTo(-s * 0.6, -s * k);
      g.lineTo(s * 0.55, -s * 0.5);
      g.lineTo(s * k, s * 0.6);
      g.lineTo(-s * 0.45, s * 0.4);
      g.closePath();
      g.fill();
      g.strokeStyle = "rgba(255,255,255,0.75)";
      g.lineWidth = Math.max(1, s * 0.14);
      g.beginPath();
      g.moveTo(-s * 0.42, -s * k * 0.7);
      g.lineTo(s * 0.32, -s * 0.34);
      g.stroke();
    },
    /** La tuile d'un symbole, centrée en (x, y) : un jouet carré cerné de blanc, sa couleur et son icône. */
    tuile(g: G, special: Special, x: number, y: number, cote: number, famille: string | null): void {
      const t = TUILES[special];
      const k = cote * 0.84;
      boite(g, x - k / 2 - 2, y - k / 2 - 2, k + 4, k + 4, cote * 0.24, "#FFFFFF");
      corps(g, [{ col: 0, ligne: 0 }], x - k / 2, y - k / 2, k, t.fond);
      dessinerIcone(g, special, x, y, k * 0.95, special === "peinture" ? (famille ?? t.trait) : t.trait, t.accent);
    },
    /** `?debug` : le bouton « Avant / Après » et les images par seconde avec « Copier ». Rend le compte d'une image et de quoi tout retirer. */
    debug(hote: HTMLElement, basculer: () => boolean): { image(): void; retirer(): void } {
      const barre = document.createElement("div");
      barre.className = "blocks-debug-barre";
      const bouton = (id: string, texte: string): HTMLButtonElement => {
        const b = document.createElement("button");
        b.type = "button";
        b.id = id;
        b.textContent = texte;
        b.className = "blocks-debug";
        barre.append(b);
        return b;
      };
      const avant = bouton("avant-apres", "Avant / Après : après (jouets)");
      const copier = bouton("copier-debug", "Copier");
      const ligne = document.createElement("span");
      ligne.className = "blocks-debug";
      barre.append(ligne);
      avant.addEventListener("click", () => (avant.textContent = basculer() ? "Avant / Après : après (jouets)" : "Avant / Après : avant"));
      copier.addEventListener("click", () => void navigator.clipboard?.writeText(`${ligne.textContent} · ${theme} · ${innerWidth}×${innerHeight} @${devicePixelRatio} · ${navigator.userAgent}`));
      hote.append(barre);
      let n = 0;
      let depuis = performance.now();
      return {
        image() {
          n++;
          const t = performance.now();
          if (t - depuis < 1000) return;
          ligne.textContent = `${Math.round((n * 1000) / (t - depuis))} images/s`; // i18n-ok: outil de ?debug
          n = 0;
          depuis = t;
        },
        retirer: () => barre.remove(),
      };
    },
  };
}
