// Lot TT1 — le décor du Volcan (palier 1, chargé à la demande) : orgues de basalte (colonnes hexagonales serrées), blocs de roche noire, fissures de lave
// lumineuses posées au sol (calque lumineux : elles brillent sans lumière), cônes fumants, panneaux « danger » ; sur la pente, orgues et cônes de scories.
// Lot TT1b : **trois valeurs nettes** — le basalte noir, la route anthracite, la lave jaune et orange très lumineuse. La lave est le spectacle : des **rivières**
// sinueuses et des fissures à cœur jaune dans la roche le long de la route, des cônes à vrais flancs (`volcanBati`, comme l'horizon) au cratère qui rougeoie
// (le calque lumineux brille plus que sa couleur : `ThemeC.eclatDecor`, et le halo l'attrape au palier 3). **Jamais de lave sur la piste ni contre elle** : la
// lave du décor est au sol, loin du bord (règles de pose du lot 37) ; la route reste plus claire que la roche et bordée de clair (`trackMesh.ts`, `piste.ts`).
// Rendu seul : la simulation ne voit rien de tout cela.
import { mix, shade, type Builder } from "../../meshKit";
import { boite, face, pt, repereSol } from "../outils";
import { volcanBati } from "../ciel";
import { moduleDecor, rocher, versRoute } from "./commun";

/** Les teintes du Volcan : basalte, roche noire, scories, lave (lumineuse) et sa croûte. */
export const BASALTE = 0x222126;
export const ROCHE_NOIRE = 0x15141a;
export const SCORIES = 0x3a2420;
export const LAVE = 0xff5a14;
export const LAVE_CLAIRE = 0xffb347;
export const LAVE_COEUR = 0xffe9a0;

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

/** Un cône de scories à vrais flancs (`volcanBati`), son cratère qui rougeoie (calque lumineux) et, dessus, un halo de braise. */
function cone(c: Parameters<Parameters<typeof moduleDecor>[0]["recette"]>[0], x: number, y: number, z: number, r: number, h: number, rnd: () => number) {
  const roche = mix(SCORIES, ROCHE_NOIRE, 0.35 + rnd() * 0.5);
  const [tx, ty, tz, tr] = volcanBati(c.decor, c.decorLumineux, x, y, z, r, h, rnd, roche, shade(roche, 1.3), 0, false);
  c.decorLumineux.halo(tx, ty + 0.8, tz, LAVE, tr * 2.6);
}

/**
 * Une rivière de lave : des tronçons de 3 à 5,5 m qui tournent peu (elle suit la route, comme une rivière le ferait au pied d'un talus), la lave claire au cœur,
 * orange au milieu, rouge sombre au bord (trois boîtes plates superposées dans le calque lumineux) ; un halo tous les trois tronçons. À plat, à hauteur du point le
 * plus bas sous elle (la pose décide si elle tient).
 */
function riviere(l: Builder, x: number, y: number, z: number, a0: number, n: number, rnd: () => number) {
  let [px, pz, a] = [x, z, a0];
  for (let i = 0; i < n; i++) {
    const len = 3 + rnd() * 2.5;
    const w = 0.5 + rnd() * 0.55;
    const r = repereSol(px, y, pz, a);
    boite(l, r, -w, w, 0.02, 0.07, 0, len + 0.5, 0xc42a08);
    boite(l, r, -w * 0.66, w * 0.66, 0.07, 0.1, 0.15, len + 0.3, LAVE);
    boite(l, r, -w * 0.3, w * 0.3, 0.1, 0.13, 0.35, len, i % 2 ? LAVE_COEUR : LAVE_CLAIRE);
    if (i % 3 === 1) l.halo(px, y + 0.6, pz, LAVE, 8);
    px += Math.sin(a) * len;
    pz += Math.cos(a) * len;
    a += (rnd() - 0.5) * 0.7;
  }
}

/** Un lac de lave : un disque plat de neuf pans, claire au centre, ses îlots de croûte noire, un grand halo. */
function lac(c: Parameters<Parameters<typeof moduleDecor>[0]["recette"]>[0], x: number, y: number, z: number, r: number, rnd: () => number) {
  const l = c.decorLumineux;
  l.prism(x, y, z, r, r * 0.97, 0.12, 9, 0xc42a08, LAVE, rnd() * 3);
  l.prism(x, y + 0.12, z, r * 0.8, r * 0.76, 0.05, 9, LAVE, LAVE_CLAIRE, rnd() * 3);
  l.prism(x, y + 0.17, z, r * 0.45, r * 0.4, 0.04, 8, LAVE_CLAIRE, LAVE_COEUR, rnd() * 3);
  for (let i = 0; i < 3; i++) c.decor.prism(x + (rnd() - 0.5) * r * 1.1, y + 0.1, z + (rnd() - 0.5) * r * 1.1, 0.9 + rnd(), 0.6, 0.35, 6, ROCHE_NOIRE, BASALTE, rnd() * 3);
  l.halo(x, y + 0.8, z, LAVE, r * 2.2);
}

export const DECOR = moduleDecor({
  densite: [1.4, 1.6, 1.3, 0.4],
  recette(c, _x, p, rnd) {
    const y = p.y;
    const r = repereSol(p.x, y, p.z, versRoute(p));
    const k = rnd();
    if (k < 0.26) {
      // Orgue de basalte : ce qu'on voit défiler au bord de la route.
      orgue(c.decor, p.x, y, p.z, 5 + Math.floor(rnd() * 4), 3 + rnd() * 4, rnd);
    } else if (p.anneau === 2 && k < 0.36) {
      // Un cône fumant, plus loin : de vrais flancs, un cratère qui rougeoie.
      cone(c, p.x, y, p.z, 5 + rnd() * 3, 6 + rnd() * 6, rnd);
    } else if (p.anneau === 2 && k < 0.5) {
      // Un lac de lave, au loin sur le replat : le sol qui brille jusqu'à l'horizon.
      lac(c, p.x, y, p.z, 5 + rnd() * 5, rnd);
    } else if (k < 0.66) {
      // Une rivière de lave dans la roche, le long de la route (elle ne la touche jamais : la pose la refuse sinon), entre deux blocs de roche noire.
      riviere(c.decorLumineux, p.x, y, p.z, versRoute(p) + (rnd() < 0.5 ? 1 : -1) * (Math.PI / 2) + (rnd() - 0.5) * 0.4, 6 + Math.floor(rnd() * 4), rnd);
      rocher(c.decor, p.x - 2, y, p.z + 1.5, 0.9 + rnd(), ROCHE_NOIRE, rnd);
    } else if (k < 0.76) {
      // Une fissure de lave au sol, entre deux blocs de roche noire : à plat, lumineuse, loin du bord (pose : anneau 1 ou 2, jamais sur la piste).
      const l = 5 + rnd() * 5;
      for (let i = 0; i < 3; i++) {
        const g0 = -l / 2 + (i * l) / 3;
        const a0 = (rnd() - 0.5) * 0.8;
        boite(c.decorLumineux, r, g0, g0 + l / 3 + 0.2, 0.02, 0.08, a0 - 0.45, a0 + 0.45, i === 1 ? LAVE_CLAIRE : LAVE);
        boite(c.decorLumineux, r, g0 + 0.2, g0 + l / 3, 0.08, 0.11, a0 - 0.15, a0 + 0.15, LAVE_COEUR);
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
      // Cône de scories, éteint (le remplissage n'a pas de calque lumineux), à flancs irréguliers.
      const roche = mix(SCORIES, ROCHE_NOIRE, rnd());
      volcanBati(g, undefined, p.x, p.y, p.z, 3 + rnd() * 4, 4 + rnd() * 6, rnd, roche, shade(roche, 1.2), 0);
    }
  },
});
