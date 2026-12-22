import type { Figure } from "./figures";
import { GENERATOR_MURS } from "./rythmes";
import { parseTrack } from "./track";

// Lot TM4 — **les figures « mur »** (`WL`/`WR`, `L2/w`…, `track.murs`). Lot TM5 : elles sont dans `FIGURES` depuis la v27 (`since`), les murs sont la cinquième mécanique du tirage du jour ; elles se
// valident par le pilote (`test/murs.test.ts`, `test/murs-circuit.test.ts`) et s'essaient par `?scenario=murs` (qui les enchaîne) ou `?scenario=figure-<nom>`. Règle entière : `docs/regles/web/murs-lot-tm4.md`.
// Un mur demande trois cellules de suite au moins (`WL`/`WR`) et ne touche ni un vide, ni un saut, ni une bosse, ni un effet : une droite des deux côtés, au moins. Chaque figure commence par **trois
// droites** : on voit venir le mur, et son panneau.

const rep = (token: string, n: number) => Array<string>(n).fill(token);
/** Le mur du côté du premier virage de la figure (le miroir l'échange). */
const mur = (c: { L: "L" | "R" }) => (c.L === "L" ? "WL" : "WR");

/** Poids de tirage hors des jours « murs » (10 par défaut) : un mur de temps en temps, jamais garanti. Mesuré : voir `docs/regles/web/murs-lot-tm4.md`. */
const POIDS_MUR = 3;
const mursSeuls = (f: Omit<Figure, "since" | "mur" | "weight">): Figure => ({ ...f, since: GENERATOR_MURS, mur: true, weight: POIDS_MUR });

export const FIGURES_MURS: readonly Figure[] = [
  mursSeuls({
    // Un virage relevé en mur : la route bascule à 90° dans l'arc, le mur est côté extérieur ; plus on va vite, mieux il tient.
    name: "mur-virage",
    label: "Virage relevé en mur",
    category: "rapide",
    variants: 2,
    off: 0,
    build: (c) => ["S", "S", "S", c.variant === 0 ? `${c.L}2/w` : `${c.L}3/w`, "S", "S"],
  }),
  mursSeuls({
    // Le mur pour contourner un vide : la route longe une empreinte de vide sur le mur (4 ou 6 cellules) ; trop lent, on retombe dedans.
    name: "mur-vide",
    label: "Mur pour contourner un vide",
    category: "rapide",
    variants: 2,
    off: 0,
    build: (c) => ["S", "S", "S", ...rep(mur(c), c.variant === 0 ? 4 : 6), "S", "S"],
  }),
  mursSeuls({
    // Un mur entre deux sauts : on se réceptionne, on monte au mur, on en redescend, on décolle de nouveau. Les deux sauts diffèrent (une rampe, puis un appel sur une crête) : la variété des sauts
    // (`fauteSauts`) refuse deux sauts de même combinaison et plus d'un saut « droite → tremplin → axe ».
    name: "mur-entre-sauts",
    label: "Mur entre deux sauts",
    category: "combo",
    variants: 1,
    jump: true,
    off: 0,
    build: (c) => ["S", "S", "K", "GD", ...rep("S", 3), ...rep(mur(c), 3), "S", "S", "U2", "GD", "D", ...rep("S", 3)],
  }),
];

export const FIGURES_MURS_NOMS: readonly string[] = FIGURES_MURS.map((f) => f.name);

/**
 * Le circuit de `?scenario=murs` (id `essai-murs`) : un mur droit à gauche, un virage-mur à gauche, un mur long, un virage-mur à droite, un mur entre deux sauts. Un point de passage entre deux. **Un circuit d'essai, pas un
 * circuit du jour** : le serveur le rejoue (`POST /api/essai-murs`, rien n'est stocké), son classement viendra avec le lot suivant.
 */
export const MURS_ID = "essai-murs";
export const MURS_TRACK_SPEC =
  "S/n@start S S S WL WL WL S S S@cp S S L2/w S S S S@cp S S S WR WR WR WR WR S S S@cp S S R3/w S S S S@cp S S K GD S S S WL WL WL S S K GD S S S S@finish";

export function createMursTrack() {
  return parseTrack(MURS_ID, MURS_TRACK_SPEC);
}
