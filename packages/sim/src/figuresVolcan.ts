import type { Figure } from "./figures";
import { reach } from "./figuresOutils";
import { GENERATOR_TECHNIQUES } from "./rythmes";

// Lot TT1 — **les figures du Volcan** (thème hors rotation tant que Nathan ne l'a pas validé : `THEMES_HORS_ROTATION`, themes.ts). La lave est le vide : aucune physique
// nouvelle, seulement des blocs d'avant (rampe, vide, relief, virages, bords ouverts `/o`). Chaque figure suit les règles d'écriture de `figures.ts` (une droite d'amorce,
// une droite de sortie, un virage serré seulement sur une route étroite ou normale, jamais deux de suite) ; le pilote les finit toutes (`test/volcan.test.ts`, chaque
// variante, deux sens, trois largeurs). `only: ["volcan"]` : aucun autre thème ne les voit (le générateur filtre `ownedBy` avant tout tirage : les circuits des autres
// thèmes ne changent pas au bit près) ; `since: 24` : les versions d'avant ne les connaissent pas.

const SINCE = GENERATOR_TECHNIQUES;
const volcan = (f: Omit<Figure, "since" | "only">): Figure => ({ ...f, since: SINCE, only: ["volcan"] });

export const FIGURES_VOLCAN: readonly Figure[] = [
  volcan({
    name: "saut-coulee",
    label: "Saut au-dessus d'une coulée",
    category: "saut",
    off: 0.8,
    variants: 2,
    jump: true,
    // La signature du Volcan : une coulée de lave barre la route ; une plaque juste avant la rampe, le vide au-dessus de la lave, la réception plus bas (variante 0), ou un saut
    // court vers le bas sans plaque (variante 1) ; trois droites pour se poser, puis un virage large qui oblige à freiner (comme `saut-simple`). Le saut est dans l'axe : les sauts de la
    // grammaire du thème (`GRAMMAIRE_V23.volcan`) n'en sont pas.
    build: (c) => [...(c.variant === 0 ? ["S", "P", "K", "G", "D"] : ["S", "S", "K", "GD"]), "S", "S", "S", `${c.L}2`, "S"],
  }),
  volcan({
    name: "epingle-cratere",
    label: "Épingle au bord du cratère",
    category: "technique",
    off: 1.4,
    variants: 2,
    // Pas une figure de relief (elle ne monte que d'un niveau : le premier relief d'un circuit en demande trois, `MIN_RELIEF`) : une technique.
    // On monte sur la lèvre du cratère et l'on fait demi-tour au-dessus de la lave : deux virages larges sans rebords (variante 1), ou deux virages serrés séparés d'une
    // droite (variante 0), qui gardent leurs rebords (sans eux, le pilote ou les pilotes fictifs tombaient dans l'épingle serrée — mesuré) ; puis on redescend. Toujours sur la
    // route normale (20 m) : sur l'étroite, le pilote tombait aussi. Un rebord manqué = la lave (une chute ordinaire, retour au dernier point de passage).
    build: (c) => [
      ...reach(c.width, "n"),
      "S",
      "U",
      ...(c.variant === 0 ? ["S", c.L, "S", c.L, "S"] : ["S/o", `${c.L}2/o`, `${c.L}2/o`, "S/o"]),
      "D",
      "S",
    ],
  }),
  volcan({
    name: "crete-cratere",
    label: "Crête du cratère",
    category: "technique",
    off: 0.9,
    variants: 2,
    relief: true,
    // La route grimpe de trois niveaux jusqu'à la crête (12 m : de quoi être le premier relief du circuit, `MIN_RELIEF`), tourne sans rebords sur l'arête (virage large) et
    // redescend ; variante 1 : la crête tourne deux fois (un S sur l'arête). Deux droites derrière la descente.
    build: (c) =>
      c.variant === 0
        ? ["S", "U", "U2", "S/o", `${c.L}2/o`, "D2", "D", "S", "S"]
        : ["S", "U2", "U", `${c.L}2/o`, `${c.R}2/o`, "D", "D2", "S", "S"],
  }),
];
