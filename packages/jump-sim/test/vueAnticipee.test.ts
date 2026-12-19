import { describe, expect, it } from "vitest";
import { ROUTE_MARGE, ROUTE_PAS, ROUTE_PORTEE, ROUTE_ZOOM_MAX, placeSurRoute, vueRoute, type Route } from "../src/vueAnticipee";

// Lot JCG10 — la caméra qui regarde où l'on va retomber : la logique pure (le trajet de la preuve de l'auteur guide l'image). La mesure sur les 48 niveaux est dans `campagnePretAFiger.test.ts`.
const DEMI = 6.5;
const DEMI_L = (6.5 * 16) / 9;

/** Un trajet de `n` points : x avance de 0,5 tuile par point, y donné par `f`, `ax` donné par `g` (0 au sol). */
function route(n: number, f: (j: number) => number, g: (j: number) => number = () => 0): Route {
  return { x: Float32Array.from({ length: n }, (_, j) => j * 0.5), y: Float32Array.from({ length: n }, (_, j) => f(j)), ax: Float32Array.from({ length: n }, (_, j) => g(j)) };
}

describe("vueRoute : l'image s'élargit seulement quand le trajet sort de l'image (lot JCG10)", () => {
  it("un trajet plat tient dans l'image normale : rien à faire", () => {
    const r = route(100, () => -20);
    expect(vueRoute(r, 10, r.x[10]!, -20, DEMI, DEMI_L, r.x[10]! + 4)).toBeNull();
  });

  it("une chute de 19 tuiles : l'image s'élargit, garde les points du trajet et le personnage à l'intérieur, sans dépasser le facteur maximal", () => {
    const pas = Math.ceil(ROUTE_PORTEE / ROUTE_PAS);
    const r = route(100, (j) => (j < 10 ? -20 : -20 + (j - 10) * 0.9)); // y vers le haut : valeurs qui montent = chute en rangées… ici une montée de 0,9 tuile par point
    const v = vueRoute(r, 10, r.x[10]!, -20, DEMI, DEMI_L, r.x[10]! + 4);
    expect(v).not.toBeNull();
    expect(v!.demi).toBeGreaterThan(DEMI);
    expect(v!.demi).toBeLessThanOrEqual(DEMI * ROUTE_ZOOM_MAX + 1e-9);
    const haut = Math.max(...Array.from({ length: pas + 1 }, (_, k) => r.y[10 + k]!));
    const bas = -20;
    if (v!.demi < DEMI * ROUTE_ZOOM_MAX - 1e-9) {
      expect(v!.y + v!.demi).toBeGreaterThanOrEqual(haut + ROUTE_MARGE - 1e-6);
      expect(v!.y - v!.demi).toBeLessThanOrEqual(bas);
    }
  });

  it("un saut qui retombe plus loin que l'image à droite : l'image se décale d'abord, sans s'élargir", () => {
    const r = route(100, () => -20, (j) => (j >= 10 && j < 14 ? 10 * 0.5 + 16 : 0)); // retombée à 16 tuiles du décollage
    const cx = r.x[10]!;
    const v = vueRoute(r, 10, cx, -20, DEMI, DEMI_L, cx + 4);
    expect(v).not.toBeNull();
    expect(v!.x).toBeDefined();
    expect(v!.x! + DEMI_L).toBeGreaterThanOrEqual(r.ax[10]! + ROUTE_MARGE - 1e-6);
    expect(v!.demi).toBe(DEMI);
  });

  it("un trajet à venir loin dans le temps ne compte pas : seule la portée de la caméra est cadrée", () => {
    const r = route(200, (j) => (j > 100 ? -5 : -20));
    expect(vueRoute(r, 10, r.x[10]!, -20, DEMI, DEMI_L, r.x[10]! + 4)).toBeNull();
  });
});

describe("placeSurRoute : où l'on en est sur le trajet (lot JCG10)", () => {
  const r = route(100, () => -20);
  it("le point le plus proche près de l'ancien ; partout au départ ou à la reprise", () => {
    expect(placeSurRoute(r, 10, r.x[12]!, -20)).toBe(12);
    expect(placeSurRoute(r, -1, r.x[60]!, -20)).toBe(60);
  });
  it("parti trop loin du trajet : plus d'anticipation", () => {
    expect(placeSurRoute(r, 10, r.x[10]!, -40)).toBeNull();
  });
});
