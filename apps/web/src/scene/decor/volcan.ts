// Lot TT1 — le décor du Volcan (palier 1, chargé à la demande) : orgues de basalte (colonnes hexagonales serrées), blocs de roche noire, fissures de lave
// lumineuses posées au sol (calque lumineux : elles brillent sans lumière), petits cônes fumants, panneaux « danger » ; sur la pente, orgues et cônes de
// scories. **Jamais de lave sur la piste ni contre elle** : la lave du décor est au sol, loin du bord (règles de pose du lot 37) ; la route d'obsidienne
// reste plus claire que la roche et bordée de clair (`trackMesh.ts`, `piste.ts`). Rendu seul : la simulation ne voit rien de tout cela.
import { mix, shade } from "../../meshKit";
import { boite, face, pt, repereSol } from "../outils";
import { moduleDecor, rocher, versRoute } from "./commun";

/** Les teintes du Volcan : basalte, roche noire, scories, lave (lumineuse) et sa croûte. */
export const BASALTE = 0x2b2a2e;
export const ROCHE_NOIRE = 0x1c1b1f;
export const SCORIES = 0x4a2e26;
export const LAVE = 0xff6a1a;
export const LAVE_CLAIRE = 0xffb347;

/** Un orgue de basalte : des colonnes hexagonales serrées, de hauteurs voisines (le haut un ton plus clair, comme usé). */
function orgue(g: Parameters<typeof rocher>[0], x: number, y: number, z: number, n: number, haut: number, rnd: () => number) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rnd();
    const d = i === 0 ? 0 : 0.9 + rnd() * 1.2;
    const h = haut * (0.7 + rnd() * 0.4);
    const c = mix(BASALTE, 0x3a3940, rnd());
    g.prism(x + Math.cos(a) * d, y, z + Math.sin(a) * d, 0.62, 0.62, h, 6, c, shade(c, 1.35), 0);
  }
}

/** Un petit cône de scories, son cratère rougeoyant (calque lumineux) et, dedans, un halo de braise. */
function cone(c: Parameters<Parameters<typeof moduleDecor>[0]["recette"]>[0], x: number, y: number, z: number, r: number, h: number, rnd: () => number) {
  const roche = mix(SCORIES, ROCHE_NOIRE, rnd() * 0.6);
  c.decor.prism(x, y, z, r, r * 0.32, h, 9, roche, shade(roche, 0.8), rnd() * 3);
  c.decorLumineux.prism(x, y + h - 0.05, z, r * 0.3, r * 0.22, 0.12, 9, LAVE, LAVE_CLAIRE);
  c.decorLumineux.halo(x, y + h + 0.6, z, LAVE, r * 1.6);
}

export const DECOR = moduleDecor({
  densite: [1.4, 1.6, 1.3, 0.4],
  recette(c, _x, p, rnd) {
    const y = p.y;
    const r = repereSol(p.x, y, p.z, versRoute(p));
    const k = rnd();
    if (k < 0.32) {
      // Orgue de basalte : ce qu'on voit défiler au bord de la route.
      orgue(c.decor, p.x, y, p.z, 5 + Math.floor(rnd() * 4), 3 + rnd() * 4, rnd);
    } else if (p.anneau === 2 && k < 0.55) {
      // Un petit cône fumant, plus loin.
      cone(c, p.x, y, p.z, 4 + rnd() * 3, 4 + rnd() * 4, rnd);
    } else if (k < 0.72) {
      // Une fissure de lave au sol, entre deux blocs de roche noire : à plat, lumineuse, loin du bord (pose : anneau 1 ou 2, jamais sur la piste).
      const l = 4 + rnd() * 5;
      for (let i = 0; i < 3; i++) {
        const g0 = -l / 2 + (i * l) / 3;
        const a0 = (rnd() - 0.5) * 0.8;
        boite(c.decorLumineux, r, g0, g0 + l / 3 + 0.2, 0.02, 0.08, a0 - 0.35, a0 + 0.35, i === 1 ? LAVE_CLAIRE : LAVE);
      }
      rocher(c.decor, ...pt(r, -l / 2 - 1, 0, 0.6), 1.2 + rnd(), ROCHE_NOIRE, rnd);
      rocher(c.decor, ...pt(r, l / 2 + 1, 0, -0.6), 0.9 + rnd(), shade(ROCHE_NOIRE, 1.2), rnd);
    } else if (k < 0.88) {
      // Un bloc de roche noire et des scories.
      rocher(c.decor, p.x, y, p.z, 1.4 + rnd() * 1.6, mix(ROCHE_NOIRE, BASALTE, rnd()), rnd);
      rocher(c.decor, p.x + 2, y, p.z - 1, 0.6 + rnd() * 0.6, SCORIES, rnd);
    } else {
      // Un panneau « danger » fixe (le bord vivant a les siens, qui clignotent) : un triangle jaune sur un mât sombre.
      boite(c.decor, r, -0.08, 0.08, 0, 2.4, -0.08, 0.08, 0x2a2a2e);
      face(c.decor, r, -0.7, 0.7, 2.2, 3.4, -0.1, 0x1a1a1a);
      face(c.decorLumineux, r, -0.55, 0.55, 2.35, 3.25, -0.12, 0xffc21a);
    }
  },
  remplissage(g, _x, p, rnd) {
    if (rnd() < 0.5) orgue(g, p.x, p.y, p.z, 4 + Math.floor(rnd() * 3), 5 + rnd() * 6, rnd);
    else {
      // Cône de scories, éteint (le remplissage n'a pas de calque lumineux).
      const rr = 3 + rnd() * 4;
      const roche = mix(SCORIES, ROCHE_NOIRE, rnd());
      g.prism(p.x, p.y, p.z, rr, rr * 0.35, 3 + rnd() * 5, 8, roche, shade(roche, 0.75), rnd() * 3);
    }
  },
});
