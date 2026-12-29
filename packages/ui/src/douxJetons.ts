// Lot UI1 (charte rév. 23) — la variante douce des jeux : **la seule source** de ses couleurs, ombres, coins et tailles. `douxJetons.css` en est **généré** (`cssDesJetonsDoux`) ;
// `test/doux.test.ts` le vérifie (`MAJ_JETONS=1` le réécrit) et contrôle les contrastes. Les valeurs sont celles des maquettes validées du lot MQ3 (`docs/<jeu>/maquettes/interface-moderne.html`).
//
// Un jeu l'active par `<body data-dj-doux="<id>">` (mode d'emploi : docs/plateforme/variante-douce.md). L'ambiance (`data-ambiance` sur <html>, posé par `ambianceJeu.js`)
// ne change que les jetons des **panneaux** et l'aplat derrière eux ; les plaques de course, les boutons tactiles et le décor ne bougent pas. Sans `data-ambiance` : claire.

import { AMBIANCES, COMMUNS, ILOT } from "./ambiances";

const C = AMBIANCES.claire;

/** Les jetons d'un panneau en clair : ceux du portail, plus l'accent et le choix actif. */
const CLAIRE = {
  "dj-carte": C["dj-carte"],
  "dj-creux": C["dj-creux"],
  "dj-texte": C["dj-texte"],
  "dj-doux": C["dj-doux"],
  "dj-bord": C["dj-bord"],
  "dj-ombre-douce": "0 10px 30px rgba(0, 0, 0, 0.3)",
  "doux-accent": "#A5381A",
  "dj-onglet": C["dj-onglet"],
  "dj-onglet-texte": C["dj-onglet-texte"],
} as const;

export type JetonPanneau = keyof typeof CLAIRE;

/** L'aplat uni derrière un panneau qui arrête le jeu (décision de Nathan : 34 % en clair, 55 % la nuit). Aucun sur le menu ni le Garage. */
export const APLATS = { claire: "rgba(16, 20, 30, 0.34)", nuit: "rgba(8, 10, 16, 0.55)" } as const;

export interface JeuDoux {
  /** Jetons d'un jeu, les mêmes dans les deux ambiances : police de la voix et couleur de l'action forte. */
  propres: Readonly<Record<string, string>>;
  claire: Readonly<Record<JetonPanneau, string>>;
  nuit: Readonly<Record<JetonPanneau, string>>;
}

export const JEUX_DOUX: Readonly<Record<"track" | "jump" | "blocks" | "tower" | "gravity", JeuDoux>> = {
  track: {
    propres: {
      "doux-police": "var(--track-police)",
      "doux-style": "italic",
      "doux-graisse": "800",
      "doux-casse": "uppercase",
      "dj-action": "#E8552D",
      "dj-action-texte": "#1E1B19",
      "dj-action-bas": "#8E2E14",
    },
    claire: CLAIRE,
    nuit: {
      "dj-carte": "#221F1D",
      "dj-creux": "#332E2A",
      "dj-texte": "#F4EFE6",
      "dj-doux": "#CFC6BA",
      "dj-bord": "#4A433D",
      "dj-ombre-douce": "0 10px 30px rgba(0, 0, 0, 0.3)",
      "doux-accent": "#FF8A5C",
      "dj-onglet": "#F4EFE6",
      "dj-onglet-texte": "#1E1B19",
    },
  },
  jump: {
    propres: {
      "doux-police": "var(--jump-police)",
      "doux-style": "normal",
      "doux-graisse": "400",
      "doux-casse": "none",
      "dj-action": "#FFD23F",
      "dj-action-texte": "#2A1E16",
      "dj-action-bas": "#C2401F",
    },
    claire: { ...CLAIRE, "dj-onglet-texte": "#FFD23F" },
    nuit: {
      "dj-carte": "#221C3B",
      "dj-creux": "#312A52",
      "dj-texte": "#FFF4E0",
      "dj-doux": "#C8C1E0",
      "dj-bord": "#453D6E",
      "dj-ombre-douce": "0 10px 30px rgba(0, 0, 0, 0.3)",
      "doux-accent": "#FFD23F",
      "dj-onglet": "#FFD23F",
      "dj-onglet-texte": "#2A1E16",
    },
  },
  // Lot UI4-B : un jeu du kit. L'action forte est le bleu de son étiquette (entre sa teinte et sa coque), sa police ne sert qu'aux titres et aux chiffres.
  blocks: {
    propres: {
      "doux-police": "\"Rubik Mono One\", \"Archivo\", sans-serif",
      "doux-style": "normal",
      "doux-graisse": "400",
      "doux-casse": "none",
      "dj-action": "#2A6FB0",
      "dj-action-texte": "#FFFFFF",
      "dj-action-bas": "#1F4E79",
    },
    claire: { ...CLAIRE, "doux-accent": "#1F4E79", "dj-onglet": "#1F4E79", "dj-onglet-texte": "#FFFFFF" },
    nuit: {
      "dj-carte": "#1B2433",
      "dj-creux": "#2A3547",
      "dj-texte": "#EEF4FB",
      "dj-doux": "#C0CDDD",
      "dj-bord": "#3E4C63",
      "dj-ombre-douce": "0 10px 30px rgba(0, 0, 0, 0.3)",
      "doux-accent": "#9CCBF2",
      "dj-onglet": "#B8D8F4",
      "dj-onglet-texte": "#14233B",
    },
  },
  // Lot UI4-T : menthe pour l'action forte, Rubik Mono One pour les titres et les chiffres ; les cœurs des vies (décoratifs, le nombre est lu) ont leur corail.
  tower: {
    propres: {
      "doux-police": "var(--tower-police)",
      "doux-style": "normal",
      "doux-graisse": "400",
      "doux-casse": "uppercase",
      "dj-action": "#9ED9BE",
      "dj-action-texte": "#123027",
      "dj-action-bas": "#2F7D62",
      "tower-coeur": "#FF6B6B",
    },
    claire: { ...CLAIRE, "doux-accent": "#1F6B50", "dj-onglet": "#123027", "dj-onglet-texte": "#9ED9BE" },
    nuit: {
      "dj-carte": "#162A2C",
      "dj-creux": "#213B3D",
      "dj-texte": "#EFF8F3",
      "dj-doux": "#BCD3CA",
      "dj-bord": "#34524F",
      "dj-ombre-douce": "0 10px 30px rgba(0, 0, 0, 0.3)",
      "doux-accent": "#9ED9BE",
      "dj-onglet": "#9ED9BE",
      "dj-onglet-texte": "#123027",
    },
  },
  // Lot DA8 : un jeu du kit. L'action forte est l'orangé de son étiquette, avivé entre sa teinte et sa coque ; Lilita One pour les titres et les chiffres.
  gravity: {
    propres: {
      "doux-police": "var(--jump-police)",
      "doux-style": "normal",
      "doux-graisse": "400",
      "doux-casse": "none",
      "dj-action": "#F08A4B",
      "dj-action-texte": "#2A1608",
      "dj-action-bas": "#A34A1C",
    },
    claire: { ...CLAIRE, "doux-accent": "#8F3F14", "dj-onglet": "#8F3F14", "dj-onglet-texte": "#FFFFFF" },
    nuit: {
      "dj-carte": "#261D1C",
      "dj-creux": "#3A2C29",
      "dj-texte": "#FBF1EA",
      "dj-doux": "#D8C4BA",
      "dj-bord": "#54413B",
      "dj-ombre-douce": "0 10px 30px rgba(0, 0, 0, 0.3)",
      "doux-accent": "#FFB892",
      "dj-onglet": "#FFB892",
      "dj-onglet-texte": "#2A1608",
    },
  },
};

/** Ce qui ne dépend ni du jeu ni de l'ambiance : coins, plaques de course (foncées, opaques), boutons tactiles (translucides), médailles de la charte. */
export const FIXES = {
  "dj-rayon-carte": COMMUNS["dj-rayon-carte"],
  "dj-rayon-bloc": COMMUNS["dj-rayon-bloc"],
  "dj-rayon-doux": COMMUNS["dj-rayon-doux"],
  "dj-rayon-pastille": COMMUNS["dj-rayon-pastille"],
  "doux-plaque": "#1C1A19",
  "doux-plaque-texte": "#FFF6E8",
  "doux-plaque-trait": "#4A4440",
  "doux-plaque-ombre": "0 3px 10px rgba(0, 0, 0, 0.3)",
  "doux-doigt": "rgba(20, 18, 17, 0.74)",
  "doux-doigt-texte": "#FFFFFF",
  "doux-doigt-bord": "rgba(255, 255, 255, 0.55)",
  "dj-pastille-texte": COMMUNS["dj-pastille-texte"],
  // Les fonds clairs de la marque, pour les îlots (initiales d'un avatar) dans un panneau qui les renvoie à ses propres fonds.
  "doux-creme": ILOT["dj-creme-2"],
  "doux-papier": ILOT["dj-papier"],
  "doux-moi": "#F2B544",
  "doux-moi-texte": "#1A1A1A",
} as const;

/** Les tailles : grand écran, puis téléphone couché (moins de 500 px de haut, ou `data-format="tel"` : la vitrine). */
export const TAILLES = {
  grand: { "doux-marge": "20px", "doux-ecart": "12px", "doux-titre": "44px", "doux-voix": "26px", "doux-action": "60px", "doux-medaille": "72px", "doux-doigt-cote": "88px", "doux-marche-1": "84px", "doux-marche-2": "58px", "doux-marche-3": "40px", "doux-rang": "36px", "doux-rang-texte": "var(--dj-taille-16)" },
  tel: { "doux-marge": "10px", "doux-ecart": "7px", "doux-titre": "28px", "doux-voix": "20px", "doux-action": "48px", "doux-medaille": "48px", "doux-doigt-cote": "76px", "doux-marche-1": "34px", "doux-marche-2": "24px", "doux-marche-3": "18px", "doux-rang": "22px", "doux-rang-texte": "var(--dj-taille-12)" },
} as const;

/** Les panneaux : ce qui suit l'ambiance. Les fenêtres communes, la barre et le pied d'un écran de jeu, et les pièces de la variante. */
export const PANNEAUX: readonly string[] = [".doux-panneau", ".doux-tuile", ".doux-barre-bas", ".dj-feuille", ".dj-retour", ".dj-modale__dialogue", ".dj-bandeau", ".cadre > .dj-barre-jeu", ".cadre__pied", ".jeu-ecran"];

const bloc = (selecteur: string, valeurs: Readonly<Record<string, string>>): string[] => [`${selecteur} {`, ...Object.entries(valeurs).map(([n, v]) => `  --${n}: ${v};`), "}"];

/** `seulement` : la feuille d'un seul jeu (les valeurs communes et les siennes), pour un premier chargement compté à l'octet (`douxJetons.blocks.css`, lot UI4-B). */
export function cssDesJetonsDoux(seulement?: keyof typeof JEUX_DOUX): string {
  const p = `:is(${PANNEAUX.join(", ")})`;
  const jeux = Object.entries(JEUX_DOUX).filter(([id]) => !seulement || id === seulement);
  const aplat = (a: keyof typeof APLATS): Record<string, string> => ({ "dj-voile": APLATS[a] });
  return (
    [
      "/* Généré depuis packages/ui/src/douxJetons.ts (lot UI1) : ne pas modifier à la main.",
      "   MAJ_JETONS=1 npx vitest run packages/ui/test/doux.test.ts le réécrit. */",
      ...bloc("[data-dj-doux]", { ...FIXES, ...TAILLES.grand, ...aplat("claire") }),
      "@media (max-height: 500px) {",
      ...bloc("[data-dj-doux]", TAILLES.tel),
      "}",
      ...bloc('[data-dj-doux][data-format="tel"]', TAILLES.tel),
      ...jeux.flatMap(([id, j]) => [...bloc(`[data-dj-doux="${id}"]`, j.propres), ...bloc(`[data-dj-doux="${id}"] ${p}`, j.claire)]),
      // La nuit : posée sur <html> (le jeu), ou sur le bloc lui-même (la vitrine, qui montre les deux côte à côte : son choix passe devant celui de la page).
      ...bloc(':where(:root[data-ambiance="nuit"]) [data-dj-doux]', aplat("nuit")),
      ...jeux.flatMap(([id, j]) => bloc(`:where(:root[data-ambiance="nuit"]) [data-dj-doux="${id}"] ${p}`, j.nuit)),
      ...bloc('[data-dj-doux][data-ambiance="claire"]', aplat("claire")),
      ...bloc('[data-dj-doux][data-ambiance="nuit"]', aplat("nuit")),
      ...jeux.flatMap(([id, j]) => [...bloc(`[data-dj-doux="${id}"][data-ambiance="claire"] ${p}`, j.claire), ...bloc(`[data-dj-doux="${id}"][data-ambiance="nuit"] ${p}`, j.nuit)]),
    ].join("\n") + "\n"
  );
}
