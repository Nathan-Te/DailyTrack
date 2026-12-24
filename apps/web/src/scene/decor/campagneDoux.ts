// Lot TR3 — le décor doux de la Campagne (à la demande) : fermes aux toits ronds, arbres en boules, bottes de foin, haies, champs en parcelles sur les pentes.
// Matin doux ; mêmes règles de pose que l'ancien (`campagne.ts`).
import { mix, shade, type V3 } from "../../meshKit";
import { arbreBoule, boule, buisson, rocheRonde, touffe } from "../douxFormes";
import { boite, face, pt, repereSol, tube } from "../outils";
import { moduleDecor, versRoute } from "./commun";

const VERTS = [0x5a9a3e, 0x96c454] as const;
const POMMIER = [0x6fae48, 0xb4d466] as const;
const FOIN = 0xe4c468;
const TOIT = 0xa8504a;
/** Les champs des pentes : des parcelles de 24 m, prés, blé, labour clair. */
const CHAMPS = [0x8cbc58, 0x7cae50, 0xd9c46c, 0x9cc664, 0xc4b060, 0x86b456] as const;

export const DECOR = moduleDecor({
  densite: [1.0, 1.1, 0.8, 0.3],
  teinte: (a: V3, b: V3, c: V3) => {
    const i = Math.floor((a[0] + b[0] + c[0]) / 72);
    const k = Math.floor((a[2] + b[2] + c[2]) / 72);
    return CHAMPS[((i * 5 + k * 3) % CHAMPS.length + CHAMPS.length) % CHAMPS.length]!;
  },
  recette(c, _x, p, rnd) {
    const r = repereSol(p.x, p.y, p.z, versRoute(p));
    const k = rnd();
    if (p.anneau === 2 && k < 0.22) {
      // La ferme : murs crème, toit rond, porte et fenêtres ; un silo à dôme.
      boite(c.decor, r, -4, 4, 0, 3.8, -3, 3, 0xf0e2c6);
      rocheRonde(c.decor, repereSol(p.x, p.y + 3.8, p.z, versRoute(p)), 7, 9.2, 3, TOIT, rnd, 12, [[0, 1, 0.9], [0.55, 0.84, 1.05], [1, 0.42, 1.18]], 0);
      face(c.decor, r, -1, 1, 0, 2.4, -3.02, 0x8a5a36);
      for (const g of [-2.8, 2.8]) face(c.decor, r, g - 0.6, g + 0.6, 1.4, 2.7, -3.02, 0x8fbbe0);
      const [sx, sy, sz] = pt(r, 6, 0, 0);
      c.decor.prism(sx, sy, sz, 1.6, 1.6, 7, 10, 0xd8d0c0, 0xd8d0c0);
      boule(c.decor, sx, sy + 7, sz, 1.7, 1.4, 10, TOIT, shade(TOIT, 1.2));
    } else if (k < 0.5) {
      arbreBoule(c.decor, p.x, p.y, p.z, 6 + rnd() * 3, rnd() < 0.5 ? VERTS : POMMIER, rnd, 3, 8);
    } else if (k < 0.68) {
      // Trois bottes de foin rondes.
      for (let i = -1; i <= 1; i++) tube(c.decor, pt(r, i * 2.3, 0.85, -0.7), pt(r, i * 2.3, 0.85, 0.7), 0.85, 10, mix(FOIN, 0xd0a84c, rnd()));
    } else if (k < 0.86) {
      // Une haie ronde.
      for (let i = -2; i <= 2; i++) buisson(c.decor, ...pt(r, i * 1.5, 0, 0), 1.15, 0.95 + rnd() * 0.3, 7, VERTS[0], 0x78ae48);
    } else for (let i = 0; i < 6; i++) touffe(c.decor, p.x + (rnd() - 0.5) * 5, p.y, p.z + (rnd() - 0.5) * 5, 0.9 + rnd() * 0.5, FOIN, rnd);
  },
  remplissage(g, _x, p, rnd) {
    const k = rnd();
    if (k < 0.6) arbreBoule(g, p.x, p.y, p.z, 5 + rnd() * 3.5, rnd() < 0.6 ? VERTS : POMMIER, rnd, 1);
    else if (k < 0.85) for (let i = -1; i <= 1; i++) buisson(g, p.x + i * 1.5, p.y, p.z, 1.1, 0.9, 7, VERTS[0], 0x78ae48);
    else tube(g, [p.x, p.y + 0.85, p.z - 0.7], [p.x, p.y + 0.85, p.z + 0.7], 0.85, 8, FOIN);
  },
  petits(g, p, rnd) {
    const k = rnd();
    if (k < 0.2) buisson(g, p.x, p.y, p.z, 0.8, 0.6, 6, VERTS[0], VERTS[1]);
    // Des fleurs : quelques points clairs au ras du pré.
    else if (k < 0.5) for (let i = 0; i < 3; i++) buisson(g, p.x + (rnd() - 0.5) * 3, p.y + 0.1, p.z + (rnd() - 0.5) * 3, 0.22, 0.2, 5, 0xf4efe2, i % 2 ? 0xf2d45c : 0xffffff);
  },
});
