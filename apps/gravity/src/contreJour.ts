// Lot DA8 — **le contre-jour** : un ciel coloré, des blocs presque noirs aux bords lumineux. Ce fichier est la description, pure (aucun moteur de rendu) : les couleurs des cinq thèmes, le style de leurs blocs, leur lumière, et le
// fondu d'un ciel à l'autre. Règles, seuils et marche à suivre pour un thème ou un danger de plus : `docs/regles/gravity/contre-jour.md` ; les seuils sont vérifiés sur toutes ces couleurs par `test/contreJour.test.ts`.
import type { ThemeGravity } from "@cdj/gravity-sim";
import { THEMES, mix, type TileStyle } from "@cdj/visuels/plateformes";

/** Le fond ne dépasse jamais cette luminance : c'est lui qui cède, jamais les pièces. */
export const LUMINANCE_MAX = 0.15;
/** Les luminances des quatre crans d'une rampe, de l'ombre à la lumière. */
export const CRANS = [0.01, 0.045, 0.09, LUMINANCE_MAX] as const;

export interface ContreJour {
  /** Les quatre teintes du paysage, de l'ombre à la lumière : chacune est ramenée à la luminance de son cran (`rampe`). */
  rampe: readonly [number, number, number, number];
  /** La clarté du paysage, à l'œil contre la référence (1 : sa couleur la plus claire est en haut de la rampe). */
  clarte: number;
  /** Le ciel du haut au bas de l'écran (cinq hauteurs) : la couleur moyenne du paysage à cette hauteur, ce dans quoi il se fond. */
  ciel: readonly [number, number, number, number, number];
  /** Le corps des blocs, presque noir. */
  corps: number;
  /** La lumière qui part d'une surface où l'on court, et celle du bord des blocs. */
  lumiere: number;
  bord: number;
  /** Les détails posés sur le sol et sous le plafond : la teinte sourde et la claire. */
  detail: readonly [number, number];
}

export const CONTRE_JOUR: Readonly<Record<ThemeGravity, ContreJour>> = {
  foret: { rampe: [0x04252c, 0x0b5458, 0x158a78, 0x3fb396], clarte: 0.72, ciel: [0x052e33, 0x073d3f, 0x084949, 0x063c40, 0x053337], corps: 0x04161a, lumiere: 0x8cd973, bord: 0x529e73, detail: [0x3f7a35, 0x8fc46a] },
  usine: { rampe: [0x12252f, 0x275465, 0x3f8190, 0x68aab0], clarte: 1, ciel: [0x15303b, 0x1d424f, 0x234c58, 0x224b57, 0x1a3a47], corps: 0x0a141b, lumiere: 0x80a8b3, bord: 0x4d6b7a, detail: [0x4a5661, 0xaab4c0] },
  glace: { rampe: [0x0a2a5c, 0x1a5aa0, 0x2f8cc8, 0x56b4e4], clarte: 1.05, ciel: [0x0b325f, 0x154a78, 0x18527d, 0x19557f, 0x0f3e70], corps: 0x06183a, lumiere: 0x73ccf2, bord: 0x4d9ecc, detail: [0x9fd2ea, 0xdff4ff] },
  nuit: { rampe: [0x0c0f3a, 0x2a2d86, 0x5449bc, 0x8874de], clarte: 1.3, ciel: [0x222674, 0x373695, 0x3f3ba1, 0x353495, 0x282b81], corps: 0x080a26, lumiere: 0x738cff, bord: 0x5261d9, detail: [0x4a55a0, 0x9fb0ff] },
  neon: { rampe: [0x1d0a4a, 0x5a1c8c, 0xb0329f, 0xf07ac0], clarte: 1.05, ciel: [0x31105f, 0x421571, 0x681f85, 0x712783, 0x461675], corps: 0x12062e, lumiere: 0x59d9f2, bord: 0x9e4dd9, detail: [0x3a6fa0, 0x5ff3ff] },
};

export type Rvb = readonly [number, number, number];
const lin = (c: number): number => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const srgb = (c: number): number => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
/** Une couleur `0xRRGGBB` en sRGB, de 0 à 1. */
export const rvb = (c: number): Rvb => [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255];
export const luminanceDe = (c: Rvb): number => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
const vers = (a: Rvb, b: Rvb, t: number): Rvb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** Les quatre crans d'un thème, en sRGB : la teinte de la description, à la luminance du cran. */
export const rampe = (t: ThemeGravity): Rvb[] =>
  CONTRE_JOUR[t].rampe.map((c, i) => {
    const k = CRANS[i]! / luminanceDe(rvb(c));
    return rvb(c).map((v) => Math.min(1, srgb(lin(v) * k))) as unknown as Rvb;
  });

/** Le style des tuiles à contre-jour : la forme et la garniture du thème de `@cdj/visuels`, un corps presque noir, **le même liseré dessous que dessus** (on court autant au plafond qu'au sol). */
export const styleContreJour = (t: ThemeGravity): TileStyle => {
  const s = THEMES[t].tiles;
  const { corps } = CONTRE_JOUR[t];
  return { ...s, face: mix(s.face, corps, 0.8), fill: mix(s.fill, corps, 0.85), deep: mix(s.deep, corps, 0.9), speck: mix(s.speck, corps, t === "nuit" ? 0.4 : 0.65), rimBottom: s.rimTop, rimSide: mix(s.rimSide, corps, 0.2) };
};

/** La couleur du ciel à la hauteur `y` (0 : le haut de l'écran, 1 : le bas). */
const cinq = (t: ThemeGravity): Rvb[] => CONTRE_JOUR[t].ciel.map(rvb);
const doux = (u: number): number => {
  const v = Math.min(1, Math.max(0, u));
  return v * v * (3 - 2 * v);
};

/** L'avancement (0 à 1) du passage d'un thème au suivant : la frontière (colonne) entre par la droite de l'écran (0) et sort par la gauche (1). Il ne dépend que de la caméra : la pause le fige. */
export const passage = (frontiere: number, cam: number, largeur: number): number => Math.min(1, Math.max(0, (cam + largeur - frontiere) / largeur));
/** Les cinq couleurs du ciel pendant le passage `s` de `a` à `b`. */
export const cielFondu = (a: ThemeGravity, b: ThemeGravity, s: number): Rvb[] => {
  const [ca, cb] = [cinq(a), cinq(b)];
  return ca.map((c, i) => vers(c, cb[i]!, doux(s)));
};
/** De combien un paysage est fondu dans le ciel (0 : entier, 1 : invisible) : celui qui part s'efface dans la première moitié du passage, celui qui arrive paraît dans la seconde. Jamais deux paysages à la fois. */
export const fonduDuPaysage = (s: number, arrive: boolean): number => (arrive ? 1 - doux(2 * s - 1) : doux(2 * s));
