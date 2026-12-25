// Lot UI3-J — les nuances des métaux (reflet et ombre) des médailles dessinées (`medailles.css`). **À part de `douxJetons.ts`** : `doux.css` est au premier
// chargement de Track, `medailles.css` n'arrive qu'avec `doux.ts`. `medaillesJetons.css` en est généré : `MAJ_JETONS=1 npx vitest run packages/ui/test/medailles.test.ts`.
export const METAUX = ["diamant", "or", "argent", "bronze"] as const;
export const NUANCES: Record<(typeof METAUX)[number], { clair: string; sombre: string }> = {
  diamant: { clair: "#D5F4FB", sombre: "#14687F" },
  or: { clair: "#FBE7A1", sombre: "#8A6208" },
  argent: { clair: "#F0F1F2", sombre: "#62656A" },
  bronze: { clair: "#EDBE92", sombre: "#74421C" },
};

export function cssDesJetonsMedailles(): string {
  const regles = METAUX.map((m) => `[data-dj-doux] .dj-medaille--${m} {\n  --medaille-clair: ${NUANCES[m].clair};\n  --medaille-sombre: ${NUANCES[m].sombre};\n}\n`);
  return `/* Généré depuis src/medaillesJetons.ts — ne pas modifier à la main : MAJ_JETONS=1 npx vitest run packages/ui/test/medailles.test.ts */\n${regles.join("")}`;
}
