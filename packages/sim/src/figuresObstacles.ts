import type { Figure } from "./figures";
import { GENERATOR_MECANIQUES } from "./rythmes";

// Lot TM2 (générateur v26) — **les obstacles animés** (`obstacles.ts`), en figures. Chaque figure est une famille de blocs nouveaux (`bloc: true` : protégée des retouches du circuit fini — ni
// bosses, ni bas-côtés, ni revêtement, ni pente —, jamais tirée au poids : elle vient de la mécanique du jour ou du tour du thème) et **commence par trois droites** : jamais d'obstacle caché
// après un virage ni après un point de passage, le rythme se lit sur 100 m au moins (les lumières et le panneau, côté jeu). Un obstacle est toujours suivi de deux droites avant un virage large
// (jamais un serré : la voiture le quitte à pleine vitesse). **Le rythme est écrit ici** (`Ob/2`, 1 vif, 2 moyen, 3 lent) **et le décalage par le générateur** (un chiffre de plus, tiré à la pose) :
// le pilote attend son créneau (`autopilot.ts`), la fenêtre de passage ne dépend jamais de lui.
// Règle entière : `docs/regles/web/obstacles-et-mecanique-du-jour-lot-tm2.md`.

const obstacle = (f: Omit<Figure, "since" | "bloc">): Figure => ({ ...f, since: GENERATOR_MECANIQUES, bloc: true });

/** Le rythme (1 vif, 2 moyen, 3 lent) de la variante `v` : la variante 0 est la moyenne, les autres la vive et la lente. */
const rythme = (v: number) => [2, 1, 3][v % 3]!;
const ob = (lettre: string, v: number) => `${lettre}/${rythme(v)}`;

export const FIGURES_OBSTACLES: readonly Figure[] = [
  obstacle({
    name: "obstacle-barriere",
    label: "Barrière",
    category: "technique",
    off: 1.2,
    variants: 3,
    build: (c) => ["S", "S", "S", ob("Ob", c.variant), "S", "S", `${c.L}2`, "S"],
  }),
  obstacle({
    name: "obstacle-pistons",
    label: "Pistons",
    category: "technique",
    off: 1.1,
    variants: 3,
    build: (c) => ["S", "S", "S", ob("Op", c.variant), "S", "S", `${c.L}2`, "S"],
  }),
  obstacle({
    name: "obstacle-portes",
    label: "Portes coulissantes",
    category: "technique",
    off: 1.2,
    variants: 3,
    // Les portes ne laissent passer que la largeur de la voiture avec sa marge : sur la route étroite la fenêtre est plus courte (voir `seuilDe`).
    build: (c) => ["S", "S", "S", ob("Oc", c.variant), "S", "S", `${c.L}2`, "S"],
  }),
  obstacle({
    name: "obstacle-levis",
    label: "Pont-levis",
    category: "technique",
    off: 1.6,
    variants: 3,
    build: (c) => ["S", "S", "S", ob("Ol", c.variant), "S", "S", `${c.L}2`, "S"],
  }),
  // Deux obstacles différents à trois droites d'écart : deux moments de la mécanique dans une seule figure (le second se lit pendant qu'on passe le premier).
  obstacle({
    name: "obstacle-double",
    label: "Deux obstacles",
    category: "technique",
    off: 2.4,
    variants: 3,
    build: (c) => {
      const [a, b] = [["Ob", "Oc"], ["Op", "Ob"], ["Oc", "Op"]][c.variant % 3]!;
      return ["S", "S", "S", ob(a!, 0), "S", "S", "S", ob(b!, 1), "S", "S", `${c.L}2`, "S"];
    },
  }),
  // Un virage large juste avant : on sort du virage, on lit l'obstacle sur les trois droites, puis le virage large part dans l'autre sens.
  obstacle({
    name: "obstacle-virage",
    label: "Obstacle entre deux virages",
    category: "technique",
    off: 2.2,
    variants: 4,
    build: (c) => ["S", `${c.L}2`, "S", "S", "S", ob(["Ob", "Op", "Oc", "Ol"][c.variant % 4]!, c.variant), "S", "S", `${c.R}2`, "S"],
  }),
  // La descente donne de l'élan : on arrive à l'obstacle plus vite, et il faut lever le pied plus tôt.
  obstacle({
    name: "obstacle-descente",
    label: "Obstacle au bas d'une descente",
    category: "technique",
    off: 1.8,
    variants: 2,
    build: (c) => ["S", "S", "D", "D", "S", "S", "S", ob(c.variant === 0 ? "Ob" : "Oc", c.variant), "S", "S", `${c.L}2`, "S"],
  }),
];
