import type { Figure } from "./figures";
import { GENERATOR_MECANIQUES, GENERATOR_PLAQUES } from "./rythmes";

// Lot TM1 (générateur v25) — **les plaques spéciales** : les anciennes plaques mises dans des situations nouvelles — le moteur coupé (`C`)
// avant une descente, la direction bloquée (`Ed`) sur la droite qui mène à un saut. Chaque figure est une famille de blocs nouveaux du lot 58 (`bloc: true` : protégée des retouches du
// circuit fini, tirée par son tour — `BLOCS_V25`, themesVersion.ts —, jamais au poids) ; **un effet vit dans sa figure** : la bande, ce qu'on fait dessous, puis la plaque verte (`E0`)
// avant ce qui demanderait l'adhérence, le volant ou une réception douce (règles d'équité : `fauteEffets`, generator.ts). `since: 25` : les versions publiées ne les connaissent pas.
// **La glissante (`Eg`) et le rebond (`Eb`) sont désactivés** (décision de Nathan : peu d'intérêt en l'état — la glace existe déjà, le rebond n'a rien à franchir avant les obstacles animés) : leurs
// blocs restent dans la simulation, mais aucune figure ni aucun scénario ne les pose ; les réactiver = redonner une figure ici et son tour dans `BLOCS_V25`.
// Règle entière : `docs/regles/web/plaques-speciales-lot-tm1.md`.

const plaque = (f: Omit<Figure, "since" | "bloc">): Figure => ({ ...f, since: GENERATOR_PLAQUES, bloc: true });

export const FIGURES_PLAQUES: readonly Figure[] = [
  plaque({
    name: "plaque-moteur-descente",
    label: "Moteur coupé",
    category: "technique",
    off: 1.6,
    variants: 2,
    only: ["stade", "canyon", "rallye", "col", "campagne", "volcan"],
    cut: true,
    // Le moteur coupé (`C`) dure ici jusqu'à la plaque verte, plus loin que le point de contrôle de la figure d'avant : on vit sur son élan dans la descente (la pesanteur pousse, le
    // frein reste), la plaque verte rend le moteur avant le virage large.
    build: (c) => (c.variant === 0 ? ["S", "S", "C", "S", "D2", "S", "S", "E0", "S", `${c.L}2`, "S"] : ["S", "S", "C", "S", "D", "D", "S", "S", "E0", `${c.L}2`, "S"]),
  }),
  plaque({
    name: "plaque-direction-saut",
    label: "Direction bloquée",
    category: "saut",
    off: 0.8,
    variants: 1,
    jump: true,
    only: ["stade", "rallye", "canyon", "campagne", "nuit"],
    // La direction bloquée (`Ed`, 1,5 s) sur la ligne droite qui mène à la rampe : on doit arriver aligné, le volant ne répond plus ; la plaque verte vient après la réception.
    build: () => ["S", "S", "Ed", "S", "K", "GD", "S", "S", "S", "E0", "S"],
  }),
];

const duo = (f: Omit<Figure, "since" | "bloc" | "category">): Figure => ({ ...f, category: "technique", since: GENERATOR_MECANIQUES, bloc: true });

/**
 * Lot TM2 (v26) : les figures du jour des plaques — **deux plaques dans une seule figure** (la mécanique du jour en demande deux ; deux figures de plaques seules dépassaient la durée). Chacune
 * est la suite de deux figures du lot TM1 et du lot 58, dans l'ordre qui tient les règles d'équité (une remise à zéro entre les deux, `fauteEffets`). Tirées par la mécanique du jour seulement
 * (`PLAQUES_V26`, themesVersion.ts), propres à aucun thème (`only` absent : un jour des plaques, chaque thème les connaît par sa liste).
 */
export const FIGURES_PLAQUES_DUO: readonly Figure[] = [
  duo({
    name: "plaques-direction-freins",
    label: "Direction bloquée, freins coupés",
    off: 0.9,
    variants: 2,
    build: (c) => (c.variant === 0 ? ["S", "S", "Ed", "S", "S", "E0", "S", "Ef", "S", "S", `${c.L}2`, "S", "E0", "S"] : ["S", "S", "Ed", "S", "S", "E0", "S", "Ef", "S", "D", `${c.L}2`, "S", "E0", "S"]),
  }),
  duo({
    name: "plaques-direction-regulateur",
    label: "Direction bloquée, régulateur",
    off: 0.4,
    variants: 2,
    build: (c) => (c.variant === 0 ? ["S", "S", "Ed", "S", "S", "E0", `${c.L}2`, "Er", "S", `${c.R}2`, "S", "E0", "S"] : ["S", "S", "Ed", "S", "S", "E0", `${c.L}3`, "Er", "S", `${c.R}3`, "S", "E0", "S"]),
  }),
  duo({
    name: "plaque-moteur-direction",
    label: "Moteur coupé, direction bloquée",
    off: 1.4,
    cut: true,
    variants: 2,
    build: (c) => (c.variant === 0 ? ["S", "S", "C", "S", "D2", "S", "S", "E0", "S", "Ed", "S", "S", "E0", `${c.L}2`, "S"] : ["S", "S", "C", "S", "D", "D", "S", "S", "E0", "S", "Ed", "S", "S", "E0", `${c.L}2`, "S"]),
  }),
];
