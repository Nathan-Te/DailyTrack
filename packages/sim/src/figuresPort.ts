import type { Figure } from "./figures";
import { reach } from "./figuresOutils";
import { GENERATOR_TECHNIQUES } from "./rythmes";

// Lot TT2 — **les figures du Port-Plage** (thème hors rotation tant que Nathan ne l'a pas validé : `THEMES_HORS_ROTATION`, themes.ts). La mer est le vide : aucune physique
// nouvelle, seulement des blocs d'avant (rampe, vide, virages, routes étroites, bords ouverts `/o`, sable). Chaque figure suit les règles d'écriture de `figures.ts` (une droite
// d'amorce, une droite de sortie, un virage serré seulement sur une route étroite ou normale, jamais deux de suite) ; le pilote les finit toutes (`test/port.test.ts`, chaque
// variante, deux sens, trois largeurs). `only: ["port"]` : aucun autre thème ne les voit ; `since: 24` : les versions d'avant ne les connaissent pas.

const SINCE = GENERATOR_TECHNIQUES;
const port = (f: Omit<Figure, "since" | "only">): Figure => ({ ...f, since: SINCE, only: ["port"] });

export const FIGURES_PORT: readonly Figure[] = [
  port({
    name: "saut-de-quai",
    label: "Saut d'un quai à l'autre",
    category: "saut",
    off: 0.8,
    variants: 2,
    jump: true,
    // La signature du Port-Plage : le quai s'arrête, l'eau passe entre deux quais ; une plaque avant la rampe, le vide au-dessus de l'eau, le quai d'en face plus bas (variante 0), ou
    // un saut court sans plaque (variante 1) ; trois droites pour se poser sur le quai, puis un virage large qui oblige à freiner (comme `saut-simple`).
    build: (c) => [...(c.variant === 0 ? ["S", "P", "K", "G", "D"] : ["S", "S", "K", "GD"]), "S", "S", "S", `${c.L}2`, "S"],
  }),
  port({
    name: "chicane-conteneurs",
    label: "Chicane entre les conteneurs",
    category: "technique",
    off: 1.3,
    variants: 2,
    // Deux piles de conteneurs se font face : la route se resserre (14 m) et zigzague entre elles, trois virages larges (variante 0) ou quatre (variante 1) ; les rebords restent
    // (les conteneurs sont le décor) ; une droite de sortie, la route reprend sa largeur.
    build: (c) => [...reach(c.width, "e"), "S", ...(c.variant === 0 ? [`${c.L}2`, `${c.R}2`, `${c.L}2`] : [`${c.L}2`, `${c.R}2`, `${c.L}2`, `${c.R}2`]), "S", "S"],
  }),
  port({
    name: "virages-promenade",
    label: "Virages sur la promenade",
    category: "technique",
    off: 1.0,
    variants: 2,
    // La promenade en planches longe la mer : de larges virages qui se suivent, la route sans rebords au-dessus de l'eau sur les virages (variante 1), avec ses rebords sinon.
    build: (c) =>
      c.variant === 0
        ? ["S", `${c.L}2`, "S", `${c.R}2`, "S", `${c.L}2`, "S"]
        : ["S", "S/o", `${c.L}2/o`, `${c.R}2/o`, "S/o", "S"],
  }),
  port({
    name: "sous-la-grue",
    label: "Sous la grue",
    category: "technique",
    off: 0.9,
    variants: 2,
    // Le passage sous une grue du port : la route se resserre sur trois blocs, la grue enjambe le milieu (le décor la pose sur ces trois blocs étroits, `portiqueGrue`) ; on la traverse
    // à pleine vitesse (une plaque avant, variante 1), puis la route s'élargit et un virage large oblige à freiner.
    build: (c) => [...reach(c.width, "e"), "S", "S", ...(c.variant === 1 ? ["P"] : ["S"]), ...reach("e", "n"), "S", `${c.L}2`, "S"],
  }),
];
