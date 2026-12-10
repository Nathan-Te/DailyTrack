// Lot TCG4 (Track) : **l'outil de choix de la campagne**. `npm run campagne:choisir -w @cdj/sim` (hors CI, quelques minutes) mesure des centaines de graines de la
// campagne (`CAMPAGNE_SEED_BASE`, hors des jours et du Salon), propose l'ordre des thèmes et les 40 circuits, et écrit le registre figé
// (`packages/sim/src/campagne-track.json`) et le rapport (`docs/track/campagne-rapport.md`), **puis il faut lancer `npm run campagne:fantomes -w @cdj/sim`** (lot TCG4b) :
// il cherche les fantômes des médailles de ces circuits, dont les temps sont les seuils des médailles (il les refait seuls, sans changer les circuits). Options : `--candidats 48` (graines par coupe), `--themes 40` (graines par thème
// pour l'ordre des thèmes), `--ordre stade,ville,…` (imposer l'ordre des thèmes), `--sans-ecrire` (la console seule).
//
// **Un registre écrit est figé** : relancer l'outil propose une autre campagne seulement si le générateur a changé ; ne le réécrire que dans un lot qui le décide (les records
// des joueurs sont rangés par l'identifiant du circuit, `campagne-<coupe>-<circuit>-g<G>`).
//
// La mesure (une par circuit, `difficulte`) : la **technicité** des figures (`technicite.ts` : les gestes que demandent ses sauts et ses transitions), les **figures**
// exigeantes (technique, saut, cuve, combinaison, blocs à effet, grammaire), ce que le **pilote** fait (freinages, coups de frein en l'air, adhérence qu'il a dû baisser) et son
// **temps** (une coupe plus longue est plus dure). Le détail des poids est dans `difficulte()` ci-dessous et dans le rapport.
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  CAMPAGNE_SEED_BASE,
  GENERATOR_VERSION,
  PILOT_GRIPS,
  SIM_VERSION,
  THEME_NAMES,
  bestPilotRun,
  empreinteTexte,
  figureByName,
  generateCircuit,
  isCurve,
  isWide,
  technicite,
  themeByName,
  type FormatCircuit,
  type RegistreCampagne,
  type ThemeName,
} from "../src/index";

const argv = process.argv.slice(2);
const opt = (nom: string): string | undefined => {
  const i = argv.findIndex((a) => a === `--${nom}` || a.startsWith(`--${nom}=`));
  if (i < 0) return undefined;
  return argv[i]!.includes("=") ? argv[i]!.slice(argv[i]!.indexOf("=") + 1) : argv[i + 1];
};
const CANDIDATS = Number(opt("candidats") ?? 48);
const PAR_THEME = Number(opt("themes") ?? 40);
const ECRIRE = !argv.includes("--sans-ecrire");
const RACINE = join(import.meta.dirname ?? ".", "../../..");

/**
 * Les formats des huit coupes : la longueur monte d'une coupe à l'autre (coupe 1 : le pilote en 24 à 34 s, le premier circuit vers 28 s ; coupe 8 : 52 à 70 s). L'échelle
 * multiplie le nombre de figures et les plafonds du générateur (`limites`, generator.ts).
 */
export const FORMATS_COUPES: readonly FormatCircuit[] = [
  { echelle: 0.8, piloteMin: 24_000, piloteMax: 34_000 },
  { echelle: 0.95, piloteMin: 28_000, piloteMax: 38_000 },
  { echelle: 1.1, piloteMin: 32_000, piloteMax: 43_000 },
  { echelle: 1.25, piloteMin: 36_000, piloteMax: 48_000 },
  { echelle: 1.4, piloteMin: 40_000, piloteMax: 53_000 },
  { echelle: 1.55, piloteMin: 44_000, piloteMax: 58_000 },
  { echelle: 1.7, piloteMin: 48_000, piloteMax: 63_000 },
  { echelle: 1.85, piloteMin: 52_000, piloteMax: 70_000 },
];
/** Graines : la coupe c tire `CAMPAGNE_SEED_BASE + c × 100 000 + k` ; l'ordre des thèmes, `CAMPAGNE_SEED_BASE + 900 000 + t × 1 000 + k`. */
const graineCoupe = (c: number, k: number) => CAMPAGNE_SEED_BASE + c * 100_000 + k;
const graineTheme = (t: number, k: number) => CAMPAGNE_SEED_BASE + 900_000 + t * 1_000 + k;

interface Mesure {
  graine: number;
  spec: string;
  pilote: number;
  technicite: number;
  figures: number;
  exigeantes: number;
  freinages: number;
  figes: number;
  serres: number;
  exposes: number;
  glisse: number;
  grip: number;
  difficulte: number;
  noms: string[];
}

/** La mesure d'un circuit généré (ou `null` si la graine n'en donne aucun). */
function mesurer(graine: number, theme: ThemeName, format: FormatCircuit): Mesure | null {
  const c = generateCircuit(graine, themeByName(theme)!, 0, "choix", GENERATOR_VERSION, format);
  if (!c) return null;
  const run = bestPilotRun(c.track);
  if (!run) return null;
  const figs = c.figures.map((p) => figureByName(p.name)!);
  const tech = figs.reduce((n, f) => n + technicite(f), 0);
  const exigeantes = figs.filter((f) => f.category === "technique" || f.category === "saut" || f.category === "cuve" || f.category === "combo" || f.bloc || f.grammaire).length;
  const serres = c.track.blocks.filter((b) => isCurve(b.kind) && !isWide(b.kind)).length;
  // L'exposition à la chute (blocs sans rebords, vides, murs sans fond) et la glisse (glace, glace de piste) : ce que le pilote ne paie pas et qu'un joueur paie.
  const exposes = c.track.blocks.filter((b) => b.open || b.kind === "gap" || b.floorless).length;
  const glisse = c.track.blocks.filter((b) => b.surface === "ice" || b.surface === "sled").length;
  const m: Mesure = { graine, spec: c.spec, pilote: c.authorMs, technicite: tech, figures: figs.length, exigeantes, freinages: run.brakeEvents, figes: run.freezeEvents, serres, exposes, glisse, grip: run.grip, difficulte: 0, noms: figs.map((f) => f.name) };
  m.difficulte = difficulte(m);
  return m;
}

/**
 * La difficulté d'un circuit (sans unité, plus haut = plus dur) : technicité des figures + 1,5 par figure exigeante + 0,5 par freinage du pilote + 1 par coup de frein en
 * l'air + 0,5 par virage serré + 0,3 par bloc exposé à la chute (sans rebords, vide, mur sans fond) + 0,3 par bloc glissant (glace) + 4 par cran d'adhérence que le pilote a dû baisser (1,08 → 1 → 0,9 → 0,78 : il n'a pas tenu sa ligne) + 1 par tranche de 10 s du pilote.
 */
function difficulte(m: Omit<Mesure, "difficulte">): number {
  const crans = PILOT_GRIPS.indexOf(m.grip as (typeof PILOT_GRIPS)[number]);
  return Math.round((m.technicite + 1.5 * m.exigeantes + 0.5 * m.freinages + m.figes + 0.5 * m.serres + 0.3 * m.exposes + 0.3 * m.glisse + 4 * Math.max(0, crans) + m.pilote / 10_000) * 10) / 10;
}

const moyenne = (xs: readonly number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const s1 = (ms: number) => (ms / 1000).toFixed(1);
const t0 = performance.now();

// 1. L'ordre des thèmes : chaque thème au même format (celui de la coupe du milieu), sa difficulté moyenne.
const formatMilieu = FORMATS_COUPES[3]!;
const parTheme = THEME_NAMES.map((theme, t) => {
  const ms: Mesure[] = [];
  for (let k = 0; k < PAR_THEME; k++) {
    const m = mesurer(graineTheme(t, k), theme, formatMilieu);
    if (m) ms.push(m);
  }
  const d = moyenne(ms.map((m) => m.difficulte));
  console.log(`thème ${theme} : ${ms.length}/${PAR_THEME} circuits, difficulté moyenne ${d.toFixed(1)}, technicité ${moyenne(ms.map((m) => m.technicite)).toFixed(1)}, pilote ${s1(moyenne(ms.map((m) => m.pilote)))} s`);
  return { theme, n: ms.length, difficulte: d, technicite: moyenne(ms.map((m) => m.technicite)), exigeantes: moyenne(ms.map((m) => m.exigeantes)), freinages: moyenne(ms.map((m) => m.freinages)), pilote: moyenne(ms.map((m) => m.pilote)) };
});
const imposé = opt("ordre")?.split(",") as ThemeName[] | undefined;
const ordre: ThemeName[] = imposé ?? [...parTheme].sort((a, b) => a.difficulte - b.difficulte).map((x) => x.theme);
if (ordre.length !== 8 || new Set(ordre).size !== 8 || ordre.some((t) => !THEME_NAMES.includes(t))) throw new Error(`ordre des thèmes invalide : ${ordre.join(",")}`);
console.log(`ordre des thèmes : ${ordre.join(" → ")}`);

// 2. Chaque coupe : des candidats à son format, rangés par difficulté ; cinq circuits pris à des quantiles qui montent (le premier de la coupe 1 parmi les plus doux).
const QUANTILES = [0.08, 0.3, 0.5, 0.7, 0.92];
const QUANTILES_PREMIERE = [0, 0.2, 0.4, 0.6, 0.8];
const coupes = ordre.map((theme, c) => {
  const format = FORMATS_COUPES[c]!;
  const ms: Mesure[] = [];
  for (let k = 0; k < CANDIDATS; k++) {
    const m = mesurer(graineCoupe(c, k), theme, format);
    if (m) ms.push(m);
  }
  if (ms.length < 5) throw new Error(`coupe ${c + 1} (${theme}) : ${ms.length} candidats seulement`);
  ms.sort((a, b) => a.difficulte - b.difficulte || a.pilote - b.pilote);
  const pris: Mesure[] = [];
  for (const q of c === 0 ? QUANTILES_PREMIERE : QUANTILES) {
    let i = Math.min(ms.length - 1, Math.round(q * (ms.length - 1)));
    while (pris.includes(ms[i]!) && i < ms.length - 1) i++;
    pris.push(ms[i]!);
  }
  console.log(`coupe ${c + 1} ${theme} : ${ms.length}/${CANDIDATS} candidats, difficulté ${ms[0]!.difficulte}–${ms[ms.length - 1]!.difficulte} ; pris ${pris.map((m) => `${m.difficulte} (${s1(m.pilote)} s)`).join(", ")}`);
  return { theme, format, candidats: ms.length, pris };
});

const registre: RegistreCampagne = {
  format: 1,
  coupes: coupes.map(({ theme, format, pris }) => ({
    theme,
    circuits: pris.map((m) => ({
      graine: m.graine,
      g: GENERATOR_VERSION,
      sim: SIM_VERSION,
      echelle: format.echelle,
      piloteMin: format.piloteMin,
      piloteMax: format.piloteMax,
      pilote: m.pilote,
      medailles: { author: 0, gold: 0, silver: 0, bronze: 0 }, // les temps des fantômes (lot TCG4b) : écrits ensuite par `campagne:fantomes`
      empreinte: empreinteTexte(m.spec),
      mesure: { technicite: m.technicite, figures: m.figures, difficulte: m.difficulte },
    })),
  })),
};

// 3. Le rapport.
const lignes: string[] = [
  "# La campagne de Track : le choix des 40 circuits (lot TCG4)",
  "",
  `> Produit par \`npm run campagne:choisir -w @cdj/sim\` (générateur v${GENERATOR_VERSION}, simulation v${SIM_VERSION}). Registre : \`packages/sim/src/campagne-track.json\`. Règles : \`docs/track/campagne-lot-tcg4.md\`.`,
  "",
  "## La mesure",
  "Difficulté = technicité des figures (`technicite.ts`) + 1,5 × figures exigeantes (technique, saut, cuve, combinaison, blocs à effet, grammaire) + 0,5 × freinages du pilote + 1 × coups de frein en l'air + 0,5 × virages serrés + 0,3 × blocs exposés à la chute (sans rebords, vide, mur sans fond) + 0,3 × blocs glissants (glace) + 4 × crans d'adhérence que le pilote a dû baisser + 1 par 10 s du pilote.",
  "",
  `## L'ordre des thèmes (${PAR_THEME} graines par thème, au format de la coupe 4)`,
  "",
  "| thème | circuits | difficulté | technicité | figures exigeantes | freinages | pilote (s) |",
  "|---|---|---|---|---|---|---|",
  ...[...parTheme].sort((a, b) => a.difficulte - b.difficulte).map((x) => `| ${x.theme} | ${x.n} | ${x.difficulte.toFixed(1)} | ${x.technicite.toFixed(1)} | ${x.exigeantes.toFixed(1)} | ${x.freinages.toFixed(1)} | ${s1(x.pilote)} |`),
  "",
  `Ordre retenu : ${ordre.join(" → ")}${imposé ? " (imposé par `--ordre`)" : " (du plus doux au plus dur)"}.`,
  "",
  `## Les 40 circuits (${CANDIDATS} graines par coupe ; cinq pris à des quantiles de difficulté qui montent)`,
  "",
  "| circuit | thème | échelle | pilote (s) | technicité | figures | difficulté | graine |",
  "|---|---|---|---|---|---|---|---|",
];
coupes.forEach(({ theme, format, pris }, c) =>
  pris.forEach((m, i) => lignes.push(`| ${c + 1}-${i + 1} | ${theme} | ${format.echelle} | ${s1(m.pilote)} | ${m.technicite} | ${m.figures} | ${m.difficulte} | ${m.graine - CAMPAGNE_SEED_BASE} |`)),
);
lignes.push("", "Les seuils des médailles sont les temps des fantômes : `campagne-fantomes-rapport.md`.", "", `Durée de l'outil : ${Math.round((performance.now() - t0) / 1000)} s.`, "");

// Les fantômes des médailles se cherchent ensuite (`campagne:fantomes`) : ils refont chaque circuit par `campagneCircuit`, qui lit le registre écrit ici.
if (ECRIRE) {
  writeFileSync(join(RACINE, "packages/sim/src/campagne-track.json"), `${JSON.stringify(registre, null, 1)}\n`);
  writeFileSync(join(RACINE, "docs/track/campagne-rapport.md"), lignes.join("\n"));
  console.log("écrits : packages/sim/src/campagne-track.json, docs/track/campagne-rapport.md — lancer maintenant `npm run campagne:fantomes -w @cdj/sim` (les seuils des médailles)");
} else console.log(lignes.join("\n"));
