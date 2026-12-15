import type { Figure, FigureContext } from "./figures";
import { reach } from "./figuresOutils";
import { GENERATOR_TECHNIQUES } from "./rythmes";
import type { WidthLetter } from "./track";

// Lot TC1 (générateur v24) — **les séquences techniques** : des enchaînements à vitesse moyenne, où l'on gagne du temps par le placement plutôt que par la pointe. Chaque figure
// suit les règles d'écriture de `figures.ts` (une droite d'amorce, une droite de sortie ; un virage serré seulement sur une route étroite ou normale, jamais deux de suite) ;
// le pilote les finit toutes (`figures.test.ts`, chaque variante, deux sens, trois largeurs). `since: 24` : la v23 et les versions publiées ne les connaissent pas (leurs
// circuits ne changent pas). `enchainement` : l'étiquette que les poids de la v24 regardent (`POIDS_RYTHME_V24`, themesVersion.ts). Règle entière : `docs/regles/web/sequences-techniques-lot-tc1.md`.

const SINCE = GENERATOR_TECHNIQUES;
/** Rétrécit si besoin pour qu'un virage serré tienne (la route large n'en porte pas). */
const toTight = (w: WidthLetter): string[] => (w === "l" ? reach("l", "n") : []);
/** Dévers vers un côté (`/i` : la route penche vers la gauche, `/j` : vers la droite). */
const vers = (token: string, cote: "L" | "R") => `${token}/${cote === "L" ? "i" : "j"}`;
/** Le revêtement d'un enchaînement, selon le thème : la terre (Rallye, Campagne), la glace (Banquise, Col alpin), le sable (Canyon). */
const REVETEMENT: Readonly<Record<string, string>> = { rallye: "t", campagne: "t", banquise: "g", col: "g", canyon: "s" };
const revetement = (c: FigureContext): string | null => (c.theme ? (REVETEMENT[c.theme] ?? null) : c.variant === 0 ? "t" : "g");

const tc1 = (f: Omit<Figure, "since" | "enchainement">): Figure => ({ ...f, since: SINCE, enchainement: true });

export const FIGURES_TC1: readonly Figure[] = [
  tc1({
    name: "chicane-serree",
    label: "Chicane serrée",
    category: "technique",
    off: 1.4,
    variants: 3,
    // Deux virages serrés séparés d'une droite (variante 0), serré, large, serré collés (variante 1), trois virages serrés qui alternent (variante 2).
    // Mesuré seul (pilote d'auteur, route normale) : 60 à 69 % du temps à plein gaz, deux ou trois freinages.
    build: (c) => [
      ...toTight(c.width),
      "S",
      ...(c.variant === 0 ? [c.L, "S", c.R] : c.variant === 1 ? [c.L, `${c.R}2`, c.L] : [c.L, "S", c.R, "S", c.L]),
      "S",
    ],
  }),
  tc1({
    name: "epingles-enchainees",
    label: "Épingles enchaînées",
    category: "technique",
    off: 1.6,
    variants: 3,
    // Deux demi-tours en sens contraires : deux épingles serrées (variante 0), un demi-tour large puis une épingle serrée (variante 1), une épingle serrée puis un demi-tour large
    // (variante 2). Une épingle serrée = deux virages serrés séparés d'une droite (jamais deux serrés de suite). Mesuré seul : 60 à 79 % à plein gaz.
    build: (c) => [
      ...toTight(c.width),
      "S",
      ...(c.variant === 0
        ? [c.L, "S", c.L, "S", c.R, "S", c.R]
        : c.variant === 1
          ? [`${c.L}2`, `${c.L}2`, c.R, "S", c.R]
          : [c.L, "S", c.L, "S", `${c.R}2`, `${c.R}2`]),
      "S",
    ],
  }),
  tc1({
    name: "devers-contre-virage",
    label: "Dévers, virage, contre-virage",
    category: "technique",
    off: 1.0,
    variants: 2,
    // La route penche vers l'intérieur du virage qui vient (variante 0) ou vers l'extérieur (variante 1), se redresse, puis un virage large et un contre-virage serré
    // (une droite après un dévers : un virage ne suit jamais un bloc penché).
    build: (c) => {
      const cote = c.variant === 0 ? c.L : c.R;
      return [...toTight(c.width), "S", vers("S", cote), vers("S", cote), "S", `${c.L}2`, "S", c.R, "S"];
    },
  }),
  tc1({
    name: "virages-en-pente",
    label: "Descente dans un virage, montée dans l'autre",
    category: "technique",
    off: 1.0,
    variants: 2,
    // Courte : elle tient presque toujours sur la grille, et sortait dans près de la moitié des circuits (mesuré sur 378 compositions) ; poids réduit.
    weight: 5,
    // Un virage serré qui descend d'un niveau, une droite, un serré qui remonte (variante 0) ; un large qui descend, un serré qui remonte (variante 1).
    // Toujours un creux, jamais une crête : montée puis descente faisait décoller les pilotes fictifs les plus rapides au sommet (mesuré : 8 courses
    // sur 96 à leur niveau 1, et une session du Salon sur route étroite) ; dans le creux, la voiture s'écrase et ne quitte jamais la route.
    build: (c) => [...toTight(c.width), "S", ...(c.variant === 0 ? [`${c.L}/-`, "S", `${c.R}/+`] : [`${c.L}2/-`, `${c.R}/+`]), "S"],
  }),
  tc1({
    name: "retrecissement-enchaine",
    label: "Rétrécissement entre deux virages",
    category: "technique",
    off: 1.3,
    variants: 2,
    // Un virage large, la route se resserre jusqu'à 14 m, puis une chicane serrée (variante 0) ou un large et un serré (variante 1) sur la route étroite.
    build: (c) =>
      c.width === "e" ? null : ["S", `${c.L}2`, ...reach(c.width, "e"), ...(c.variant === 0 ? [c.R, "S", c.L] : [`${c.R}2`, c.L]), "S"],
  }),
  tc1({
    name: "revetement-enchaine",
    label: "Changement de revêtement dans l'enchaînement",
    category: "technique",
    off: 1.5,
    variants: 2,
    only: ["rallye", "campagne", "banquise", "col", "canyon"],
    // Trois virages qui alternent ; le revêtement change au milieu (terre, glace ou sable selon le thème) et revient à la route pour le dernier, serré (variante 0) ;
    // ou un serré sur le revêtement, puis un large sur la route (variante 1).
    build: (c) => {
      const s = revetement(c);
      if (!s) return null;
      return c.variant === 0
        ? [...toTight(c.width), "S", `${c.L}2`, `${c.R}/${s}`, `S/${s}`, c.L, "S"]
        : [...toTight(c.width), `S/${s}`, `${c.L}/${s}`, "S", `${c.R}2`, "S"];
    },
  }),
  tc1({
    name: "saut-placement",
    label: "Petit saut de placement",
    category: "saut",
    jump: true,
    off: 1.2,
    variants: 2,
    technicite: 2,
    // Un petit saut (un vide d'une cellule, réception un niveau plus bas) deux droites après un virage large (variante 0) ou serré (variante 1) : il se prend à vitesse moyenne
    // (≈ 43 m/s), mais droit et au milieu, car un virage serré attend trois droites après la réception. Aucune plaque : c'est le placement qui compte, pas la vitesse.
    // (Mesuré : une seule droite avant la rampe, le pilote arrive sous la fenêtre ; deux droites seulement après la réception, il freine avant la rampe pour le virage.)
    build: (c) => [...toTight(c.width), "S", c.variant === 0 ? `${c.L}2` : c.L, "S", "S", "K", "GD", "S", "S", "S", c.R, "S"],
  }),
];
