// Ce que les morceaux de Jump permettent pour une campagne (lot MQ1) — un outil, hors de la CI, qui ne modifie rien.
// Usage : npx esbuild docs/jump/maquettes/outil/mesure-morceaux.ts --bundle --platform=node --format=esm --target=node22 --outfile=/tmp/mesure-morceaux.mjs && node /tmp/mesure-morceaux.mjs
// Pour chaque thème (et les morceaux communs) : morceaux de base, variantes jouables (exigence 1 à 5 : celle du catalogue résolu, `MODULE_PACKED`),
// répartition des exigences, exigence moyenne et durée moyenne d'une variante (solution de l'auteur, entrée à l'arrêt).
import { MODULES, variantTheme } from "../../../../packages/jump-sim/src/modules";
import { MODULE_PACKED } from "../../../../packages/jump-sim/src/catalog";

const lignes: Record<string, { morceaux: Set<string>; ex: number[]; pas: number[] }> = {};
for (const t of ["commun", "foret", "usine", "glace", "nuit", "neon"]) lignes[t] = { morceaux: new Set(), ex: [0, 0, 0, 0, 0, 0], pas: [] };
let total = 0, jouables = 0;
for (const d of MODULES) {
  (MODULE_PACKED.m[d.id] ?? []).forEach((paire, v) => {
    total++;
    const s = paire[0] || paire[1];
    if (!s || s[3] === 0) return;
    jouables++;
    const l = lignes[variantTheme(d, v) ?? "commun"]!;
    l.morceaux.add(d.id);
    l.ex[s[3]]!++;
    l.pas.push(s[2] - s[1]);
  });
}
console.log(`morceaux ${MODULES.length} · variantes ${total} · jouables ${jouables}`);
console.log("| thème | morceaux | variantes | exigence 1/2/3/4/5 | exigence moyenne | durée moyenne |");
for (const [t, l] of Object.entries(lignes)) {
  const n = l.pas.length;
  const moy = l.ex.reduce((a, c, i) => a + c * i, 0) / n;
  console.log(`| ${t} | ${l.morceaux.size} | ${n} | ${l.ex.slice(1).join("/")} | ${moy.toFixed(2)} | ${(l.pas.reduce((a, b) => a + b, 0) / n / 120).toFixed(2)} s |`);
}
