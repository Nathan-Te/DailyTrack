// Lot TR3 — le décor doux de la Ville (à la demande) : des immeubles aux angles arrondis dont les vitres reprennent le ciel (bleu en bas, doré en haut), des
// lampadaires, des arbres de rue en boules, des abribus. Fin d'après-midi ; **la Ville reste dégagée** (lot 37) et le front de rue est posé comme avant.
import { mix, shade, type Builder, type V3 } from "../../meshKit";
import { arbreBoule, buisson, rocheRonde, type STRATES_DOUCES } from "../douxFormes";
import { boite, repereSol } from "../outils";
import { METAL_SOMBRE } from "../piste";
import { rectSponsor, sponsorsDuTheme } from "../sponsors";
import { lampadaire, moduleDecor, versRoute } from "./commun";
import { frontDeRue } from "./villeBase";

/** Pierres claires : rose, beige, crème, bleu-gris. */
const MURS = [0xd9b4a4, 0xe4cbac, 0xf0e2cc, 0xb9bccb] as const;
const VERTS = [0x5a8a40, 0x9ab458] as const;
const CORPS: typeof STRATES_DOUCES = [[0, 1, 1], [1, 1, 1]];
const CORNICHE: typeof STRATES_DOUCES = [[0, 1.04, 0.88], [1, 0.94, 1.12]];

/** Le trumeau d'une façade : sa part de la largeur plate. */
const TRUMEAUX = [[0.41, 0.59]] as const;
/** Le verre reflète le ciel : bleu en bas, puis l'horizon doré vers le haut. */
const verre = (part: number) => (part < 0.5 ? mix(0x6f9ccc, 0xa9c8ea, part * 2) : mix(0xa9c8ea, 0xffdcb4, (part - 0.5) * 2));

/** Un immeuble aux angles arrondis, base en `y`, de `w` × `d` m et `h` de haut ; les vitres à partir de `de`. */
function tour(g: Builder, x: number, y: number, z: number, w: number, d: number, h: number, teinte: number, de: number, rnd: () => number, vitres: Builder = g): void {
  const couleur = MURS[Math.min(MURS.length - 1, Math.floor(teinte * MURS.length))]!;
  rocheRonde(g, repereSol(x, y, z), w, d, h, couleur, rnd, 8, CORPS, 0);
  rocheRonde(g, repereSol(x, y + h, z), w, d, 0.8, shade(couleur, 0.92), rnd, 8, CORNICHE, 0);
  // Les vitres : une bande par étage, posée à plat sur les quatre faces, puis un trumeau de pierre qui la découpe en deux fenêtres (lot TR4 : une bande
  // pleine se lisait comme un trait ; un trumeau sur toute la hauteur coûte 2 triangles par face, trois fenêtres ou des fenêtres une à une dépassaient le budget).
  const e = 0.06;
  const [hx, hz, c] = [w / 2, d / 2, 0.19]; // la façade plate entre les angles arrondis
  const faces: [V3, V3][] = [
    [[x - hx * (1 - c * 2), 0, z + hz + e], [x + hx * (1 - c * 2), 0, z + hz + e]],
    [[x + hx * (1 - c * 2), 0, z - hz - e], [x - hx * (1 - c * 2), 0, z - hz - e]],
    [[x + hx + e, 0, z + hz * (1 - c * 2)], [x + hx + e, 0, z - hz * (1 - c * 2)]],
    [[x - hx - e, 0, z - hz * (1 - c * 2)], [x - hx - e, 0, z + hz * (1 - c * 2)]],
  ];
  const premier = Math.max(3, de);
  let dernier = 0;
  for (let f = premier; f < h - 1.6; f += 5.6) {
    dernier = f;
    const col = verre(Math.min(1, f / 30));
    const [y0, y1] = [y + f, y + f + 2.4];
    for (const [a, b] of faces) vitres.quad([a[0], y0, a[2]], [b[0], y0, b[2]], [b[0], y1, b[2]], [a[0], y1, a[2]], col);
  }
  // Le trumeau, un souffle devant le verre : sur le front de rue seulement (ses vitres ont leur propre calque), les tours du lointain restent en bandes.
  if (!dernier || vitres === g) return;
  for (const [i, [a, b]] of faces.entries()) {
    const [ox, oz] = i === 0 ? [0, 0.03] : i === 1 ? [0, -0.03] : i === 2 ? [0.03, 0] : [-0.03, 0];
    for (const [g0, g1] of TRUMEAUX) {
      const [x0, z0, x1, z1] = [a[0] + (b[0] - a[0]) * g0 + ox, a[2] + (b[2] - a[2]) * g0 + oz, a[0] + (b[0] - a[0]) * g1 + ox, a[2] + (b[2] - a[2]) * g1 + oz];
      g.quad([x0, y + premier, z0], [x1, y + premier, z1], [x1, y + dernier + 2.4, z1], [x0, y + dernier + 2.4, z0], couleur);
    }
  }
}

export const DECOR = moduleDecor({
  densite: [0.9, 0.8, 0.6, 0],
  recette(c, x, p, rnd) {
    const r = repereSol(p.x, p.y, p.z, versRoute(p));
    const k = rnd();
    if (p.anneau === 2 && k < 0.5) tour(c.decor, p.x, x.floorY, p.z, 7 + rnd() * 4, 7 + rnd() * 4, p.y - x.floorY + 10 + rnd() * 16, rnd(), p.y - x.floorY, rnd);
    else if (k < 0.7) {
      arbreBoule(c.decor, p.x, p.y, p.z, 4.5 + rnd() * 2, VERTS, rnd, 2, 8);
      boite(c.decor, r, -1, 1, 0, 0.5, -1, 1, 0xd8d0c4);
    } else if (k < 0.85) {
      lampadaire(c, r, 6, 0xfff0c8);
      const ab = repereSol(p.x + 3, p.y, p.z, versRoute(p));
      boite(c.decor, ab, -2, 2, 2.4, 2.7, -0.8, 0.8, METAL_SOMBRE);
      for (const g of [-1.9, 1.9]) boite(c.decor, ab, g - 0.05, g + 0.05, 0, 2.4, 0.6, 0.7, METAL_SOMBRE);
      const logos = sponsorsDuTheme(x.palette);
      c.affiches.face(ab, -1.8, -0.2, 0.4, 2.2, 0.69, rectSponsor(logos[Math.floor(rnd() * logos.length)]!));
    } else for (let i = -1; i <= 1; i++) buisson(c.decor, p.x + i * 1.6, p.y, p.z, 1, 0.9, 7, VERTS[0], VERTS[1]);
  },
  remplissage(g, x, p, rnd) {
    tour(g, p.x, x.floorY, p.z, 7 + rnd() * 6, 7 + rnd() * 6, p.y - x.floorY + 8 + rnd() * 20, rnd(), 1e9, rnd);
  },
  petits(g, p, rnd) {
    if (rnd() < 0.3) buisson(g, p.x, p.y, p.z, 0.9, 0.85, 7, VERTS[0], VERTS[1]);
  },
  plus(s, c, x, near) {
    const rnd = () => 0.5; // le corps d'un immeuble est sans irrégularité : aucun tirage de la suite du décor
    frontDeRue(s, c, x, near, (m, w, d, h, teinte, de) => tour(c.decor, m[0], x.floorY, m[2], w, d, h, teinte, de, rnd, c.decorLumineux));
  },
});
