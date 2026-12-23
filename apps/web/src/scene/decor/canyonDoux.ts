// Lot TR2 — le décor doux du Canyon (à la demande) : falaises, mesas et cheminées rondes à larges strates, cactus, buissons ronds et touffes d'herbe sèche.
// Moins d'éléments que l'ancien (`canyon.ts`), mais plus beaux ; mêmes règles de pose (lot 37 : `construireDecor` les pose sur le sol ou les refuse).
import { mix } from "../../meshKit";
import { boule, rocheRonde, touffe, type STRATES_DOUCES } from "../douxFormes";
import { repereSol } from "../outils";
import { cactus, moduleDecor, panneauPub, versRoute } from "./commun";

const OCRE = 0xc9794a;
const ROUGE = 0xb4603e;
const BUISSON = [0x7f9250, 0x9aab62] as const;
const HERBE = 0xd2ad62;
/** La silhouette d'une cheminée : un fût qui s'amincit et un chapeau rond. */
const CHEMINEE: typeof STRATES_DOUCES = [[0, 1.2, 0.92], [0.12, 1, 1], [0.6, 0.78, 1], [0.66, 0.68, 1.16], [0.72, 0.74, 1.08], [0.8, 1, 1.06], [0.93, 0.92, 1.18], [1, 0.55, 1.18]];

export const DECOR = moduleDecor({
  densite: [1.0, 1.1, 0.75, 0],
  recette(c, x, p, rnd) {
    const r = repereSol(p.x, p.y, p.z, versRoute(p));
    const k = rnd();
    if (k < 0.34) {
      // Falaise le long de la route : ce qu'on voit défiler.
      const roche = mix(ROUGE, OCRE, rnd());
      rocheRonde(c.decor, r, 8 + rnd() * 8, 3.5 + rnd() * 2, 6 + rnd() * 7, roche, rnd, 12);
    } else if (p.anneau === 2 && k < 0.56) {
      // Mesa : un socle large et un chapeau en retrait.
      const w = 9 + rnd() * 6;
      const h = 8 + rnd() * 8;
      const roche = mix(ROUGE, OCRE, rnd());
      rocheRonde(c.decor, r, w, w * 0.85, h, roche, rnd, 10);
      rocheRonde(c.decor, repereSol(p.x, p.y + h * 0.98, p.z, rnd() * 3), w * 0.55, w * 0.45, h * 0.55, mix(roche, 0xdc9a68, 0.4), rnd, 10);
    } else if (k < 0.74) {
      cactus(c.decor, p.x, p.y, p.z, 3 + rnd() * 3, rnd);
      rocheRonde(c.decor, repereSol(p.x + 2.2, p.y, p.z + 1, rnd() * 3), 2.4 + rnd(), 2 + rnd(), 1.1 + rnd(), mix(OCRE, 0xdc9a68, rnd()), rnd, 8, CHEMINEE.slice(0, 1).concat([[0.55, 1.02, 1.04], [0.85, 0.85, 1.14], [1, 0.45, 1.14]]));
    } else if (k < 0.93) {
      // Un bouquet : un buisson rond et deux touffes.
      boule(c.decor, p.x, p.y + 0.5, p.z, 1.1 + rnd() * 0.6, 0.9 + rnd() * 0.4, 7, BUISSON[0], BUISSON[1]);
      for (let i = 0; i < 2; i++) touffe(c.decor, p.x + (rnd() - 0.5) * 4, p.y, p.z + (rnd() - 0.5) * 4, 0.8 + rnd() * 0.5, HERBE, rnd);
    } else panneauPub(c, x, r, 2.6, 1.3, rnd, 1.4);
  },
  remplissage(g, _x, p, rnd) {
    if (rnd() < 0.5) {
      const d = 3.6 + rnd() * 3;
      rocheRonde(g, repereSol(p.x, p.y, p.z, rnd() * 3), d, d * 0.9, 8 + rnd() * 10, mix(ROUGE, OCRE, rnd()), rnd, 9, CHEMINEE);
    } else rocheRonde(g, repereSol(p.x, p.y, p.z, rnd() * 3), 2.5 + rnd() * 3, 2 + rnd() * 2.5, 1.4 + rnd() * 2, mix(OCRE, 0xdc9a68, rnd()), rnd, 8, CHEMINEE.slice(0, 2).concat([[0.7, 0.95, 1.1], [1, 0.5, 1.16]]));
  },
  // À la place des éboulis et des buissons serrés d'avant : un buisson rond ou des touffes, pas partout.
  petits(g, p, rnd) {
    if (rnd() < 0.3) boule(g, p.x, p.y + 0.35, p.z, 0.7 + rnd() * 0.5, 0.65 + rnd() * 0.3, 6, BUISSON[0], BUISSON[1]);
    else if (rnd() < 0.55) for (let i = 0; i < 3; i++) touffe(g, p.x + (rnd() - 0.5) * 3, p.y, p.z + (rnd() - 0.5) * 3, 0.5 + rnd() * 0.5, HERBE, rnd);
  },
});
