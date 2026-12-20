import type { Figure } from "./figures";
import { GENERATOR_PLAQUES } from "./rythmes";

// Lot TM1 (générateur v25) — **les plaques spéciales** : la glissante (`Eg`), le rebond (`Eb`), et les anciennes plaques mises dans des situations nouvelles — le moteur coupé (`C`)
// avant une descente, la direction bloquée (`Ed`) sur la droite qui mène à un saut. Chaque figure est une famille de blocs nouveaux du lot 58 (`bloc: true` : protégée des retouches du
// circuit fini, tirée par son tour — `BLOCS_V25`, themesVersion.ts —, jamais au poids) ; **un effet vit dans sa figure** : la bande, ce qu'on fait dessous, puis la plaque verte (`E0`)
// avant ce qui demanderait l'adhérence, le volant ou une réception douce (règles d'équité : `fauteEffets`, generator.ts). `since: 25` : les versions publiées ne les connaissent pas.
// Règle entière : `docs/regles/web/plaques-speciales-lot-tm1.md`.

const plaque = (f: Omit<Figure, "since" | "bloc">): Figure => ({ ...f, since: GENERATOR_PLAQUES, bloc: true });

export const FIGURES_PLAQUES: readonly Figure[] = [
  plaque({
    name: "plaque-glissante",
    label: "Glissante",
    category: "technique",
    off: 0.9,
    variants: 3,
    only: ["stade", "nuit", "ville", "col"],
    // L'adhérence tombe comme sur une glace extrême, même sur la route, jusqu'à la plaque verte : un virage large (jamais un serré) pris plus lentement, le frein qui mord moins
    // (levé tôt) ; variante 2 : en descente.
    build: (c) =>
      c.variant === 0
        ? ["S", "S", "Eg", "S", `${c.L}2`, "S", "E0", "S"]
        : c.variant === 1
          ? ["S", "Eg", "S", `${c.L}3`, "S", "S", "E0", "S"]
          : ["S", "Eg", "D", "S", `${c.L}2`, `${c.R}2`, "S", "E0", "S"],
  }),
  plaque({
    name: "plaque-rebond",
    label: "Rebond",
    // Ni `relief` (une marche d'un niveau ne fait pas le dénivelé que le circuit exige : `MIN_RELIEF`, le générateur refusait la figure chaque fois qu'elle était la première), ni la catégorie
    // « relief » (plafonnée à deux avec les collines) : le rebond est une technique.
    category: "technique",
    off: 0.3,
    variants: 2,
    only: ["stade", "nuit", "ville", "rallye", "canyon", "col", "campagne"],
    // Une impulsion vers le haut (≈ 2 m, 0,8 s de vol) sans rien commander : la voiture passe d'un niveau à l'autre en l'air — sur une marche d'un niveau (variante 0), dans
    // une descente (variante 1). Aucun virage ni saut dans les trois blocs qui suivent (règle d'équité).
    build: (c) => (c.variant === 0 ? ["S", "S", "Eb", "U", "S", "D", "S", "S"] : ["S", "S", "Eb", "D", "S", "S", "S", `${c.L}2`, "S"]),
  }),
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
