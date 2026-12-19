import type { Figure } from "./figures";
import { reach } from "./figuresOutils";
import { GENERATOR_TECHNIQUES } from "./rythmes";

// Lots TT2 et TT2b — **les figures du Lagon** (thème hors rotation tant que Nathan ne l'a pas validé : `THEMES_HORS_ROTATION`, themes.ts ; c'était le Port-Plage au lot TT2). La mer est
// le vide : aucune physique nouvelle, seulement des blocs d'avant (rampe, vide, virages, routes étroites, bords ouverts `/o`, sable). Chaque figure suit les règles d'écriture de
// `figures.ts` (une droite d'amorce, une droite de sortie, un virage serré seulement sur une route étroite ou normale, jamais deux de suite) ; le pilote les finit toutes
// (`test/lagon.test.ts`, chaque variante, deux sens, trois largeurs). `only: ["lagon"]` : aucun autre thème ne les voit ; `since: 24` : les versions d'avant ne les connaissent pas.
// Les quatre figures de la demande de Nathan : sauts d'un îlot à l'autre, virages sur des ponts, passage sous l'arche, enchaînement sur une jetée étroite.

const SINCE = GENERATOR_TECHNIQUES;
const lagon = (f: Omit<Figure, "since" | "only">): Figure => ({ ...f, since: SINCE, only: ["lagon"] });

export const FIGURES_LAGON: readonly Figure[] = [
  lagon({
    name: "saut-d-ilot",
    label: "Saut d'un îlot à l'autre",
    category: "saut",
    off: 0.8,
    variants: 2,
    jump: true,
    // La signature du Lagon : la chaussée s'arrête, le lagon passe entre deux îlots ; une plaque avant la rampe, le vide au-dessus de l'eau, l'îlot d'en face plus bas (variante 0), ou
    // un saut court sans plaque (variante 1) ; trois droites pour se poser, puis un virage large qui oblige à freiner (comme `saut-simple`).
    build: (c) => [...(c.variant === 0 ? ["S", "P", "K", "G", "D"] : ["S", "S", "K", "GD"]), "S", "S", "S", `${c.L}2`, "S"],
  }),
  lagon({
    name: "jetee-etroite",
    label: "Enchaînement sur la jetée",
    category: "technique",
    off: 1.3,
    variants: 2,
    // Une jetée de bois s'avance dans le lagon : la route se resserre (14 m) et zigzague entre ses pilotis, trois virages larges (variante 0) ou quatre (variante 1) ; les rebords restent
    // (la jetée a ses garde-corps) ; une droite de sortie, la route reprend sa largeur.
    build: (c) => [...reach(c.width, "e"), "S", ...(c.variant === 0 ? [`${c.L}2`, `${c.R}2`, `${c.L}2`] : [`${c.L}2`, `${c.R}2`, `${c.L}2`, `${c.R}2`]), "S", "S"],
  }),
  lagon({
    name: "virages-pont",
    label: "Virages sur le pont",
    category: "technique",
    off: 1.0,
    variants: 2,
    // Le pont court d'un îlot à l'autre au-dessus du lagon : de larges virages qui se suivent, la route sans rebords au-dessus de l'eau sur les virages (variante 1), avec ses parapets sinon.
    build: (c) =>
      c.variant === 0
        ? ["S", `${c.L}2`, "S", `${c.R}2`, "S", `${c.L}2`, "S"]
        : ["S", "S/o", `${c.L}2/o`, `${c.R}2/o`, "S/o", "S"],
  }),
  lagon({
    name: "sous-l-arche",
    label: "Sous l'arche",
    category: "technique",
    off: 0.9,
    variants: 2,
    // Le passage sous l'arche de roche : la route se resserre sur trois blocs, l'arche enjambe le milieu (le décor la pose sur ces trois blocs étroits, `arche` de decor/lagon.ts) ; on la traverse
    // à pleine vitesse (une plaque avant, variante 1), puis la route s'élargit et un virage large oblige à freiner.
    build: (c) => [...reach(c.width, "e"), "S", "S", ...(c.variant === 1 ? ["P"] : ["S"]), ...reach("e", "n"), "S", `${c.L}2`, "S"],
  }),
];
