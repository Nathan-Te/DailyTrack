// Lot TCG11 — les planches de relecture de la campagne : une image (SVG) par circuit du registre figé, et le tableau de synthèse.
//   npm run campagne:planches -w @cdj/sim      → écrit docs/track/relecture-campagne/<coupe>-<n>.svg et README.md
// À relancer après `campagne:choisir` puis `campagne:fantomes`. Lecture seule du registre ; aucune image n'est servie au joueur.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { CELL, CIRCUITS_PAR_COUPE, COUPES, FX_RESET, REGISTRE_CAMPAGNE, campagneCircuit, circuitCampagne, nomCircuitCampagne, trackCenterline, type CircuitCampagne, type Track } from "../src/index";
import { defautsDeLisibilite, mecaniquesDe } from "../src/campagneRelecture";

const SORTIE = join(process.cwd(), "../../docs/track/relecture-campagne");
const COULEURS: Record<string, string> = { road: "#555f6b", dirt: "#a8713d", ice: "#6fc6e8", grass: "#4f9a55", sand: "#d7b85a", turbo: "#e8762d", boost: "#e8762d" };
const f = (n: number) => Math.round(n * 10) / 10;
const s = (ms: number) => (ms / 1000).toFixed(2);

function planche(nom: string, theme: string, e: CircuitCampagne, track: Track, defauts: string[]): string {
  const ligne = trackCenterline(track);
  const xs = ligne.x, zs = ligne.z, ys = ligne.y;
  const minX = Math.min(...xs), maxX = Math.max(...xs), minZ = Math.min(...zs), maxZ = Math.max(...zs);
  const [W, H, HAUT] = [900, 620, 110];
  const k = Math.min((W - 60) / Math.max(1, maxX - minX), (H - 40) / Math.max(1, maxZ - minZ));
  const X = (x: number) => f(30 + (maxX - x) * k + (W - 60 - (maxX - minX) * k) / 2);
  const Z = (z: number) => f(HAUT + 20 + (maxZ - z) * k + (H - 40 - (maxZ - minZ) * k) / 2);
  const out: string[] = [];
  // Le tracé, segment par segment : la couleur dit le revêtement, les vides sont en pointillés.
  for (let i = 1; i < xs.length; i++) {
    const b = track.blocks[ligne.block[i]!]!;
    const vide = b.kind === "gap";
    out.push(`<line x1="${X(xs[i - 1]!)}" y1="${Z(zs[i - 1]!)}" x2="${X(xs[i]!)}" y2="${Z(zs[i]!)}" stroke="${vide ? "#c33" : (COULEURS[b.surface] ?? "#555f6b")}" stroke-width="${b.mur ? 9 : 6}" stroke-linecap="round"${vide ? ' stroke-dasharray="2 9"' : ""}/>`);
  }
  // Les repères : un par bloc, au premier point de la ligne médiane du bloc.
  const vus = new Set<number>();
  for (let i = 0; i < xs.length; i++) {
    const n = ligne.block[i]!;
    if (vus.has(n)) continue;
    vus.add(n);
    const b = track.blocks[n]!;
    const marques: [string, string][] = [];
    if (b.mark === "start") marques.push(["D", "#1a7f37"]);
    if (b.mark === "checkpoint") marques.push(["C", "#6639ba"]);
    if (b.mark === "finish") marques.push(["A", "#111"]);
    if (b.kind === "jump" || b.kind === "kick") marques.push(["S", "#0969da"]);
    if (b.obstacle) marques.push(["O", "#cf222e"]);
    if ((b.fx && b.fx !== FX_RESET) || b.kind === "cut") marques.push(["P", "#bc4c00"]);
    if (b.mur?.premier) marques.push([b.mur.boucle !== undefined ? "L" : "M", b.mur.boucle !== undefined ? "#d63384" : "#7a5c00"]);
    marques.forEach(([lettre, c], j) => out.push(`<circle cx="${X(xs[i]!) + j * 15}" cy="${Z(zs[i]!)}" r="8" fill="${c}"/><text x="${X(xs[i]!) + j * 15}" y="${Z(zs[i]!) + 4}" text-anchor="middle" font-size="11" fill="#fff">${lettre}</text>`));
  }
  // Le profil (hauteur de la route selon la distance).
  let d = 0;
  const dist = xs.map((x, i) => (d += i ? Math.hypot(x - xs[i - 1]!, zs[i]! - zs[i - 1]!) : 0));
  const minY = Math.min(...ys), maxY = Math.max(...ys);
  const pts = dist.map((v, i) => `${f(30 + (v / d) * (W - 60))},${f(H + HAUT + 90 - ((ys[i]! - minY) / Math.max(1, maxY - minY)) * 60)}`).join(" ");
  const m = e.medailles;
  const meca = mecaniquesDe(track);
  const faits = Object.entries(meca).filter(([, v]) => v > 0).map(([cle, v]) => `${cle} ${v}`).join(" · ") || "aucune";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H + HAUT + 110}" font-family="sans-serif">
<rect width="100%" height="100%" fill="#fbfaf7"/>
<text x="30" y="34" font-size="22" font-weight="bold">${nom} · ${theme}</text>
<text x="30" y="58" font-size="14">difficulté ${e.mesure.difficulte} · ${track.blocks.length} blocs (${Math.round(d)} m, cellule ${CELL} m) · dénivelé ${Math.round(maxY - minY)} m · mécaniques : ${faits}</text>
<text x="30" y="78" font-size="14">pilote ${s(e.pilote)} s · Diamant ${s(m.author)} · Or ${s(m.gold)} · Argent ${s(m.silver)} · Bronze ${s(m.bronze)}</text>
<text x="30" y="98" font-size="12" fill="${defauts.length ? "#cf222e" : "#1a7f37"}">${defauts.length ? defauts.join(" ; ") : "lisibilité : aucun défaut"} — D départ, C point de passage, A arrivée, S saut, O obstacle, P plaque, M mur, L looping</text>
${out.join("\n")}
<text x="30" y="${H + HAUT + 24}" font-size="12">profil (hauteur selon la distance)</text>
<polyline points="${pts}" fill="none" stroke="#333" stroke-width="2"/>
</svg>
`;
}

mkdirSync(SORTIE, { recursive: true });
const lignes: string[] = [];
let precedente = 0;
for (let coupe = 0; coupe < COUPES; coupe++) {
  const theme = REGISTRE_CAMPAGNE.coupes[coupe]!.theme;
  for (let circuit = 0; circuit < CIRCUITS_PAR_COUPE; circuit++) {
    const place = { coupe, circuit };
    const e = circuitCampagne(place)!;
    const c = campagneCircuit(place);
    const nom = nomCircuitCampagne(place);
    const defauts = defautsDeLisibilite(c.track);
    writeFileSync(join(SORTIE, `${nom}.svg`), planche(nom, theme, e, c.track, defauts));
    const meca = mecaniquesDe(c.track);
    const faits = Object.entries(meca).filter(([, v]) => v > 0).map(([cle, v]) => (v > 1 ? `${cle} ×${v}` : cle)).join(", ");
    const { author, gold, silver, bronze } = e.medailles;
    const pas = (a: number, b: number) => `${(((b - a) / a) * 100).toFixed(1)}`;
    const delta = circuit === 0 ? "" : ` (+${(e.mesure.difficulte - precedente).toFixed(1)})`;
    precedente = e.mesure.difficulte;
    lignes.push(`| [${nom}](${nom}.svg) | ${theme} | ${e.mesure.difficulte}${delta} | ${s(e.pilote)} | ${s(author)} | ${pas(author, gold)} / ${pas(gold, silver)} / ${pas(silver, bronze)} | ${faits || "—"} | ${defauts.join(" ; ") || "—"} |`);
  }
}
writeFileSync(
  join(SORTIE, "README.md"),
  `# Relecture de la campagne : les 50 circuits (lot TCG11)

> Produit par \`npm run campagne:planches -w @cdj/sim\` : ne pas modifier à la main. Une planche par circuit (tracé vu de dessus, profil, médailles). Règles : \`docs/track/campagne-lot-tcg4.md\`.

Écarts : Diamant → Or / Or → Argent / Argent → Bronze, en % du temps.

| circuit | thème | difficulté | pilote (s) | Diamant (s) | écarts (%) | mécaniques | lisibilité |
|---|---|---|---|---|---|---|---|
${lignes.join("\n")}
`,
);
console.log(`50 planches et la synthèse écrites dans docs/track/relecture-campagne/`);
