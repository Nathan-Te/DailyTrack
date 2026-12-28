import type { Boite8 } from "../blocs/formes";
import { melanger } from "../blocs/couleurs";
import type { Expression, Genre, Niveau } from "../blocs/expression";
import { disposerYeux, type PoseOeil } from "../blocs/yeux";
import type { ThemeBloc } from "../blocs/palettes";
import type { Forme } from "../blocs/formes";

// Les blocs « JOUETS » (lot DA3) : la DESCRIPTION, sans moteur de rendu ni navigateur. Du plastique brillant, coins ronds, bord adouci, reflet clair en haut, dessous plus sombre, ombre douce, aucun contour noir.
// Une pièce est UN objet : son contour est l'union de ses boîtes (celles de la physique), sans joint entre ses cases. Le peintre est `./canvas` ; `./three` pose les mêmes images en textures.

/** Le style jouet est-il actif sur la production ? Oui depuis le lot VP2 (29/12/2026). Pour revenir à l’ancien style : `false` ici, et rien d’autre. La recette et les aperçus l’ont toujours. */
export const JOUETS_EN_PRODUCTION = true;

export interface Point {
  x: number;
  y: number;
}
/** La forme d'un jouet : ses boucles (en cases, y vers le haut, parcourues intérieur à gauche) et sa boîte englobante. */
export interface FormeJouet {
  boucles: Point[][];
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** Les rayons (en cases) : les coins sortants sont ronds, les coins rentrants presque droits (un rayon y ajouterait de la matière, qui chevaucherait la pièce logée là). */
export const RAYON = 0.14;
export const RAYON_RENTRANT = 0.04;

/** Le contour de l'union de boîtes `Boite8` (huitièmes de case). Les bords sont EXACTEMENT ceux des boîtes : seuls les coins sont arrondis au dessin. */
export function formeDe(boites: readonly Boite8[]): FormeJouet {
  const r = boites.map((b) => ({ x0: (b.cx - b.hw) / 8, x1: (b.cx + b.hw) / 8, y0: (b.cy - b.hh) / 8, y1: (b.cy + b.hh) / 8 }));
  const tri = (v: number[]): number[] => [...new Set(v.map((n) => Math.round(n * 1e4) / 1e4))].sort((a, b) => a - b);
  const xs = tri(r.flatMap((b) => [b.x0, b.x1]));
  const ys = tri(r.flatMap((b) => [b.y0, b.y1]));
  const plein = (i: number, j: number): boolean => {
    if (i < 0 || j < 0 || i >= xs.length - 1 || j >= ys.length - 1) return false;
    const x = (xs[i]! + xs[i + 1]!) / 2;
    const y = (ys[j]! + ys[j + 1]!) / 2;
    return r.some((b) => x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1);
  };
  // Les arêtes du bord, orientées (l'intérieur à gauche), rangées par leur départ. Un sommet en « pincement » en a deux : on prend le virage le plus à droite.
  const aretes = new Map<string, [number, number][]>();
  const ajouter = (ax: number, ay: number, bx: number, by: number): void => {
    const k = `${ax},${ay}`;
    aretes.set(k, [...(aretes.get(k) ?? []), [bx, by]]);
  };
  for (let i = 0; i < xs.length - 1; i++) {
    for (let j = 0; j < ys.length - 1; j++) {
      if (!plein(i, j)) continue;
      if (!plein(i, j - 1)) ajouter(i, j, i + 1, j);
      if (!plein(i + 1, j)) ajouter(i + 1, j, i + 1, j + 1);
      if (!plein(i, j + 1)) ajouter(i + 1, j + 1, i, j + 1);
      if (!plein(i - 1, j)) ajouter(i, j + 1, i, j);
    }
  }
  const boucles: Point[][] = [];
  for (const depart of [...aretes.keys()]) {
    while ((aretes.get(depart)?.length ?? 0) > 0) {
      const sommets: [number, number][] = [depart.split(",").map(Number) as [number, number]];
      let courant = sommets[0]!;
      let dir: [number, number] = [1, 0];
      for (;;) {
        const sorties = aretes.get(`${courant[0]},${courant[1]}`)!;
        const virage = (s: [number, number]): number => {
          const d = [s[0] - courant[0], s[1] - courant[1]];
          return Math.atan2(dir[0] * d[1]! - dir[1] * d[0]!, dir[0] * d[0]! + dir[1] * d[1]!);
        };
        const k = sorties.reduce((m, s, i) => (virage(s) < virage(sorties[m]!) ? i : m), 0);
        const suivant = sorties.splice(k, 1)[0]!;
        dir = [Math.sign(suivant[0] - courant[0]), Math.sign(suivant[1] - courant[1])];
        courant = suivant;
        if (courant[0] === sommets[0]![0] && courant[1] === sommets[0]![1]) break;
        sommets.push(courant);
      }
      const pts = sommets.map(([i, j]) => ({ x: xs[i]!, y: ys[j]! }));
      boucles.push(pts.filter((p, k) => {
        const a = pts[(k + pts.length - 1) % pts.length]!;
        const b = pts[(k + 1) % pts.length]!;
        return Math.abs((p.x - a.x) * (b.y - p.y) - (p.y - a.y) * (b.x - p.x)) > 1e-9;
      }));
    }
  }
  const tous = boucles.flat();
  return { boucles, x0: Math.min(...tous.map((p) => p.x)), x1: Math.max(...tous.map((p) => p.x)), y0: Math.min(...tous.map((p) => p.y)), y1: Math.max(...tous.map((p) => p.y)) };
}

/** Les traits de reflet : un par arête tournée vers le haut, en retrait sous elle, raccourci des deux côtés. */
export function refletsDe(f: FormeJouet): { x0: number; x1: number; y: number }[] {
  const out: { x0: number; x1: number; y: number }[] = [];
  for (const b of f.boucles) {
    b.forEach((p, i) => {
      const q = b[(i + 1) % b.length]!;
      // Intérieur à gauche, y vers le haut : une arête du dessus va vers les x décroissants.
      if (Math.abs(p.y - q.y) < 1e-9 && q.x < p.x && p.x - q.x > 0.34) out.push({ x0: q.x + 0.16, x1: p.x - 0.16, y: p.y - 0.11 });
    });
  }
  return out;
}

/** Les teintes d'un jouet, déduites de sa couleur. */
export const teintesDe = (couleur: string): { base: string; bord: string; dessous: string; dessus: string } => ({
  base: couleur,
  bord: melanger(couleur, "#3A1030", 0.42),
  dessous: melanger(couleur, "#2A0E2E", 0.5),
  dessus: melanger(couleur, "#FFFFFF", 0.62),
});

/** Les couleurs des pièces « jouets » par thème : la même famille de teinte que les blocs d'avant, plus franche. Mesurées par `apps/tower/test/jouets.test.ts` et `apps/blocks/test/jouets.test.ts` (fonds, voisines, daltonisme). */
export const PIECES_JOUETS: Record<ThemeBloc, Record<Forme, string>> = {
  port: { I: "#FF9440", O: "#FFD43B", T: "#8757CB", L: "#FF8CC0", J: "#5293F2", S: "#51C264", Z: "#EC4640" },
  chantier: { I: "#F47D1C", O: "#FFC20A", T: "#7749B1", L: "#EA5FA0", J: "#2F74D6", S: "#3BAA4E", Z: "#DC3A34" },
  canyon: { I: "#FF9440", O: "#FFD43B", T: "#8757CB", L: "#FF8CC0", J: "#5293F2", S: "#51C264", Z: "#EC4640" },
  banquise: { I: "#F47D1C", O: "#FFC20A", T: "#7749B1", L: "#EA5FA0", J: "#2F74D6", S: "#3BAA4E", Z: "#DC3A34" },
  jungle: { I: "#FF9440", O: "#FFD43B", T: "#8757CB", L: "#FF8CC0", J: "#5293F2", S: "#51C264", Z: "#EC4640" },
  nuit: { I: "#FF9C4A", O: "#FFDA4D", T: "#9A77D3", L: "#FF9FCC", J: "#67A3F8", S: "#66CC76", Z: "#FA625C" },
};

/** La bouche, selon l'humeur : contente, inquiète, « oh ! ». */
export type Bouche = "content" | "inquiet" | "oh";
export function boucheDe(genre: Genre, niveau: Niveau): Bouche {
  if (genre === "chute") return "oh";
  if (genre === "soulage" || genre === "figee") return "content";
  if (genre === "plisse" || genre === "glissante") return niveau >= 3 ? "oh" : "inquiet";
  return niveau >= 3 ? "oh" : niveau >= 1 ? "inquiet" : "content";
}

export interface PoseYeuxJouet {
  yeux: (PoseOeil & { ferme: boolean; miclos?: boolean })[];
  bouche: { genre: Bouche; x: number; y: number; taille: number };
}

/**
 * Les yeux d'un jouet : l'expression est celle des blocs (`expressionDe`, toutes gardées), la géométrie vient de `disposerYeux`, plus ronde et un peu écartée ; au-delà de 0,75 de fermeture l'œil est un trait courbe.
 * `ex`, `ey` en cases ; la bouche sous les yeux.
 */
export function disposerYeuxJouet(ex: number, ey: number, echelle: number, x: Expression, bouche: Bouche, t: number, phase = 0): PoseYeuxJouet {
  const poses = disposerYeux(ex, ey + 0.05 * echelle, echelle, x, t, phase);
  return {
    yeux: poses.map((p) => ({
      ...p,
      x: ex + p.cote * 0.228 * echelle,
      sy: p.sx * (1 - 0.6 * Math.min(1, x.fermeture)) * 1.1,
      rBlanc: 0.222 * echelle,
      pupille: { x: p.pupille.x * 1.2, y: p.pupille.y * 1.2, r: p.pupille.r * 1.55 },
      sourcil: { ...p.sourcil, x: ex + p.cote * 0.228 * echelle },
      ferme: x.fermeture >= 0.75,
    })),
    bouche: { genre: bouche, x: ex, y: ey - 0.27 * echelle, taille: echelle },
  };
}

/** La même pose, endormie et triste (lot DA7) : yeux mi-clos, sans sourcils, bouche vers le bas. Une pièce qui ne rentre plus se reconnaît ainsi sans la couleur. */
export function endormie(p: PoseYeuxJouet): PoseYeuxJouet {
  return { yeux: p.yeux.map((o) => ({ ...o, ferme: false, miclos: true, sourcil: { ...o.sourcil, visible: false } })), bouche: { ...p.bouche, genre: "inquiet" } };
}
