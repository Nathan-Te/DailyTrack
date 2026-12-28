// Lot DA4 — les pics en volume. **La silhouette est celle d'avant** (les mêmes triangles, `trianglesDePiques` de `@cdj/visuels`) : le trait sombre est
// le cerne d'avant, le rouge va de la pointe claire à la base sombre, la moitié droite est à l'ombre, un éclat à gauche, un halo rouge discret.
import type { Level } from "@cdj/jump-sim";
import type { Outils } from "./prete";
import type { LigneVolume } from "./lignes";
import { Peinture, type Point } from "./peinture";

const points = (t: readonly number[], k: number): [Point, Point, Point] => [
  [t[k]!, t[k + 1]!],
  [t[k + 3]!, t[k + 4]!],
  [t[k + 6]!, t[k + 7]!],
];
const entre = (a: Point, b: Point, k: number): Point => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];

export function peindrePics(level: Level, l: LigneVolume, simple: boolean, jeu: Outils): Peinture {
  const p = new Peinture();
  const faces = jeu.trianglesDePiques(level, jeu.sensDuPic);
  const cernes = jeu.trianglesDePiques(level, jeu.sensDuPic, jeu.PIQUE_CERNE);
  const [pointe, corps, base] = l.pics;
  for (let k = 0; k < faces.length; k += 9) {
    const f = points(faces, k);
    // La pointe est le sommet le plus loin des deux autres (la base du triangle est son petit côté d'appui).
    const loin = (i: number): number => Math.hypot(f[i]![0] - f[(i + 1) % 3]![0], f[i]![1] - f[(i + 1) % 3]![1]) + Math.hypot(f[i]![0] - f[(i + 2) % 3]![0], f[i]![1] - f[(i + 2) % 3]![1]);
    let s = 0;
    for (let i = 1; i < 3; i++) if (loin(i) > loin(s)) s = i;
    const sommet = f[s]!;
    const a = f[(s + 1) % 3]!;
    const b = f[(s + 2) % 3]!;
    const milieu = entre(a, b, 0.5);
    if (!simple) p.halo((sommet[0] + milieu[0]) / 2, (sommet[1] + milieu[1]) / 2, 0.85, 0xff2f28, 0.22, 16);
    p.forme(points(cernes, k), [l.trait, 1]);
    const ca = entre(a, sommet, 0.45);
    const cb = entre(b, sommet, 0.45);
    p.forme([a, b, cb, ca], (_q, i) => [i < 2 ? base : corps, 1]);
    p.forme([ca, cb, sommet], (_q, i) => [i < 2 ? corps : pointe, 1]);
    // L'ombre du côté droit (ou du bas pour un pic couché), et l'éclat de l'autre.
    const [clair, sombre] = a[0] + a[1] * -1 <= b[0] + b[1] * -1 ? [a, b] : [b, a];
    p.forme([milieu, sombre, sommet], [0x3c0010, 0.32]);
    p.forme([entre(clair, milieu, 0.3), entre(clair, milieu, 0.55), entre(sommet, clair, 0.14)], [0xffffff, 0.4]);
  }
  return p;
}
