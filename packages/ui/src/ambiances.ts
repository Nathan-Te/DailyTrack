// Lot U7 (charte rév. 21) — les deux ambiances du portail, claire et nuit : **la seule source** de leurs couleurs, ombres et coins. `ambiances.css` en est **généré** (`cssDesAmbiances`) ;
// `packages/ui/test/ambiances.test.ts` le vérifie (`MAJ_JETONS=1` le réécrit) et contrôle les contrastes des deux ambiances.
//
// Fichier à part de `jetons.ts`, exprès : **seul le portail l'importe**. Les jeux gardent `jetons.css` tel quel (mêmes valeurs, pas un octet de plus) et l'administration reste claire.
//
// Comment l'ambiance est choisie : `<html data-ambiance="claire|nuit">`, posé avant le premier affichage par le script `apps/portail/src/ambiance.js` (le choix gardé sur l'appareil, sinon le
// réglage de l'appareil). Sans JavaScript, la requête `prefers-color-scheme` décide.

/** Les jetons propres à l'accueil et à la barre, dans les deux ambiances (mêmes noms, deux valeurs). */
export const AMBIANCES = {
  claire: {
    "dj-fond": "#FBF3E4",
    "dj-bande": "#2A1E16",
    "dj-bande-texte": "#FFF4E0",
    "dj-bande-trait": "#7B6F66",
    "dj-carte": "#FFFAF0",
    "dj-creux": "#F3E7D0",
    "dj-texte": "#2A1E16",
    "dj-doux": "#6B5847",
    "dj-bord": "#E4D5B9",
    "dj-onglet": "#2A1E16",
    "dj-onglet-texte": "#FFF4E0",
    "dj-arcade": "transparent",
    "dj-logo-fond": "#2A1E16",
    "dj-logo-texte": "#FFF4E0",
    "dj-ombre-douce": "0 6px 18px rgba(74, 48, 20, 0.13)",
  },
  nuit: {
    "dj-fond": "#14233B",
    "dj-bande": "#0D1829",
    "dj-bande-texte": "#FFF4E0",
    "dj-bande-trait": "#53688A",
    "dj-carte": "#1C2E4A",
    "dj-creux": "#263B5B",
    "dj-texte": "#FFF4E0",
    "dj-doux": "#B4C1D6",
    "dj-bord": "#304666",
    "dj-onglet": "#F2B544",
    "dj-onglet-texte": "#1A1A1A",
    "dj-arcade": "#0F1C31",
    "dj-logo-fond": "#FFF4E0",
    "dj-logo-texte": "#14233B",
    "dj-ombre-douce": "0 6px 18px rgba(0, 0, 0, 0.28)",
  },
} as const;

export type NomAmbiance = keyof typeof AMBIANCES;
export type JetonAmbiance = keyof (typeof AMBIANCES)["claire"];

/** Les jetons qui ne changent pas d'une ambiance à l'autre : le bouton rouge, les surimpressions sur une illustration, les coins. */
export const COMMUNS = {
  "dj-action": "#C2401F",
  "dj-action-survol": "#B0391B",
  "dj-action-bas": "#8F2B12",
  "dj-action-texte": "#FFF4E0",
  "dj-pastille-fond": "#F2B544",
  "dj-pastille-texte": "#2A1E16",
  "dj-alerte": "#E0452A",
  // Sur une illustration : un voile sombre sous le texte blanc, une plaque sombre sous le résultat et l'étoile.
  "dj-sur-image": "#FFFFFF",
  "dj-image-fond": "#1B2333",
  "dj-image-voile": "linear-gradient(180deg, rgba(10, 14, 24, 0.82) 0, rgba(10, 14, 24, 0.62) 30%, rgba(10, 14, 24, 0.1) 62%, rgba(10, 14, 24, 0.5) 100%)",
  "dj-image-plaque": "rgba(12, 18, 30, 0.84)",
  "dj-image-ombre-texte": "0 1px 4px rgba(0, 0, 0, 0.75)",
  // Les cartes d'arcade : texte sombre, dans les deux ambiances (leurs illustrations sont claires), sur un voile clair.
  "dj-clair-texte": "#1A1F2B",
  "dj-clair-voile": "linear-gradient(90deg, rgba(255, 250, 240, 0.92) 0, rgba(255, 250, 240, 0.78) 45%, rgba(255, 250, 240, 0) 78%)",
  "dj-clair-bouton": "#FFFAF0",
  "dj-clair-bouton-ombre": "0 2px 0 rgba(0, 0, 0, 0.22)",
  "dj-rejouer-ombre": "#C9B690",
  "dj-rayon-carte": "18px",
  "dj-rayon-bloc": "16px",
  "dj-rayon-doux": "12px",
  "dj-rayon-pastille": "10px",
} as const;

/**
 * Sous la nuit, les pages qui n'ont pas changé de mise en page (classements, amis, profil…) lisent toujours les jetons de la marque : ils renvoient alors vers ceux de l'ambiance.
 * Les deux d'une paire changent ensemble (un aplat encre à texte crème devient un aplat clair à texte sombre) : les contrastes restent ceux de la charte.
 */
export const RENVOIS_DE_NUIT = {
  "dj-creme": "var(--dj-fond)",
  "dj-creme-2": "var(--dj-creux)",
  "dj-papier": "var(--dj-carte)",
  "dj-encre": "var(--dj-texte)",
  "dj-encre-douce": "var(--dj-doux)",
} as const;

/**
 * Les « îlots de lumière » : ce qui garde les couleurs claires en pleine nuit (l'étiquette d'un jeu, une médaille, un aplat moutarde ou diamant dont le texte est en encre).
 * Une page qui ajoute un tel aplat ajoute son sélecteur ici (la relecture et axe le trouvent : texte clair sur fond clair).
 */
export const ILOTS_CLAIRS: readonly string[] = [
  ".dj-etiquette",
  ".dj-cartouche:not(.carte)",
  "[class*='jeu-etiquette--']:not(.carte)",
  // Médailles : la case pleine et la pastille seulement (ailleurs le nom suit le texte de la page).
  ".dj-medaille--case.dj-medaille--obtenue",
  ".dj-medaille__pastille",
  // Aplats moutarde, diamant ou jaune qui portent du texte.
  ".dj-badge-nouveau",
  ".dj-badge-brouillon",
  ".portail-pastille-fini",
  ".dj-communaute__lien--kofi",
  ".salle-rang--moi",
  ".salle-embleme",
  ".nouveautes-zone--jump",
  ".groupe-page .groupe-invitation",
  ".amis-ruban",
  ".amis-pastilles i.f",
  ".profil-crayon",
  ".groupes-ligne--moi",
  '.groupes-bascule button[aria-checked="true"]',
  ".messages-bulle--joueur",
  ".classement-badge",
  ".classement-marche",
  ".classement-ligne--moi:not(.classement-place)",
  ".classement-place.classement-ligne--moi .classement-pseudo",
];

/** Sous la nuit, le rouge de la marque écrit sur une carte sombre ne se lit pas : ces règles-là prennent un orange clair. */
export const ECART_DE_NUIT = { selecteur: ":is(.classement-podium, .classement-liste)", jeton: "cl-ecart", valeur: "#FF8A5C" } as const; // i18n-ok: une couleur

/** Des îlots dont seuls les jetons reviennent au clair : leur couleur de texte reste celle de leurs propres règles (une initiale crème ou encre selon la teinte de l'avatar). */
export const ILOTS_JETONS: readonly string[] = [".dj-avatar", ".classement-course", ".profil-tuile--encre"];

/** Les valeurs de la marque sur un îlot clair (celles de la charte, recopiées de `jetons.ts` par le test). */
export const ILOT = {
  "dj-creme": "#EDE3CF",
  "dj-creme-2": "#E3D6BC",
  "dj-papier": "#FFF6E0",
  "dj-encre": "#2A1E16",
  "dj-encre-douce": "#6B5847",
} as const;

/** Dans un îlot, les jetons d'ambiance qui décrivent du texte reviennent à l'encre (jamais sur `:root` : la nuit, l'encre y renvoie au texte). */
const RENVOIS_D_ILOT = { "dj-texte": "var(--dj-encre)", "dj-doux": "var(--dj-encre-douce)", "dj-bord": "var(--dj-encre)" } as const;

const bloc = (valeurs: Readonly<Record<string, string>>, retrait = "  "): string[] => Object.entries(valeurs).map(([n, v]) => `${retrait}--${n}: ${v};`);

/** Les jetons dérivés d'une encre, résolus sur `:root` : il faut les redéclarer là où l'encre change. */
const DERIVES = {
  "dj-medaille-texte": "var(--dj-encre)",
  "jump-papier": "var(--dj-papier)",
  "jump-encre": "var(--dj-encre)",
  "dj-ombre-cartouche": "4px 4px 0 var(--dj-encre)",
  "dj-ombre-cartouche-enfoncee": "2px 2px 0 var(--dj-encre)",
  "dj-ombre-bouton": "2px 2px 0 var(--dj-encre)",
} as const;

export function cssDesAmbiances(): string {
  const nuit = (selecteur: string, retrait: string): string[] => [`${retrait}${selecteur} {`, `${retrait}  color-scheme: dark;`, ...bloc(AMBIANCES.nuit, `${retrait}  `), ...bloc(RENVOIS_DE_NUIT, `${retrait}  `), ...bloc(DERIVES, `${retrait}  `), `${retrait}}`];
  const ilots = (prefixe: string, retrait: string): string[] => [`${retrait}${prefixe} :is(${ILOTS_CLAIRS.join(", ")}) {`, ...bloc(ILOT, `${retrait}  `), ...bloc(DERIVES, `${retrait}  `), ...bloc(RENVOIS_D_ILOT, `${retrait}  `), `${retrait}}`, `${retrait}:where(${prefixe} :is(${ILOTS_CLAIRS.join(", ")})) {`, `${retrait}  color: var(--dj-encre);`, `${retrait}}`, `${retrait}${prefixe} ${ECART_DE_NUIT.selecteur} {`, `${retrait}  --${ECART_DE_NUIT.jeton}: ${ECART_DE_NUIT.valeur};`, `${retrait}}`, `${retrait}${prefixe} :is(${ILOTS_JETONS.join(", ")}) {`, ...bloc(ILOT, `${retrait}  `), ...bloc(DERIVES, `${retrait}  `), ...bloc(RENVOIS_D_ILOT, `${retrait}  `), `${retrait}}`];
  return (
    [
      "/* Généré depuis packages/ui/src/ambiances.ts (lot U7) : ne pas modifier à la main.",
      "   MAJ_JETONS=1 npx vitest run packages/ui/test/ambiances.test.ts le réécrit. */",
      ":root {",
      "  color-scheme: light;",
      ...bloc(COMMUNS),
      ...bloc(AMBIANCES.claire),
      "}",
      "@media (prefers-color-scheme: dark) {",
      ...nuit(':root:not([data-ambiance="claire"])', "  "),
      ...ilots(':root:not([data-ambiance="claire"])', "  "),
      "}",
      ...nuit(':root[data-ambiance="nuit"]', ""),
      ...ilots(':root[data-ambiance="nuit"]', ""),
    ].join("\n") + "\n"
  );
}
