// Lots TCG4 et TCG11 (Track) : **l'outil de choix de la campagne**. `npm run campagne:choisir -w @cdj/sim` (hors CI, une demi-heure) mesure des centaines de graines de la
// campagne (`CAMPAGNE_SEED_BASE`, hors des jours et du Salon), propose l'ordre des thèmes et les 50 circuits (10 coupes, les mécaniques présentées une à une, les loopings posés),
// et écrit le registre figé (`packages/sim/src/campagne-track.json`) et le rapport (`docs/track/campagne-rapport.md`), **puis il faut lancer `npm run campagne:fantomes -w @cdj/sim`**
// (les fantômes des médailles, dont les temps sont les seuils). Options : `--candidats 16` (graines par place), `--themes 24` (graines par thème pour l'ordre), `--ordre a,b,…`,
// `--sans-ecrire`.
//
// **Un registre écrit est figé, et depuis la publication de la campagne il ne change plus** (`docs/track/campagne-lot-tcg4.md`).
//
// La mesure (une par circuit, `difficulte`) : la **technicité** des figures (`technicite.ts`), les **figures** exigeantes, ce que le **pilote** fait (freinages, coups de frein
// en l'air, adhérence qu'il a dû baisser), son **temps**, et les **mécaniques** du circuit (obstacles, murs, plaques, loopings). Le détail des poids est dans `difficulte()`.
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  CAMPAGNE_SEED_BASE,
  GENERATOR_VERSION,
  PILOT_GRIPS,
  SIM_VERSION,
  THEME_NAMES,
  bestPilotRun,
  ReplayPlayer,
  parseTrack,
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
  type Track,
} from "../src/index";
import { installerMurs } from "../src/murs";
import { defautsDeLisibilite, mecaniquesDe, type Mecaniques } from "../src/campagneRelecture";
import { choisirMedailles, coursesValides } from "./fantomesCampagne";
import { cheminAuDepart, pleinGaz, premierExces } from "../src/pleinGaz";
import type { Mecanique } from "../src/mecaniques";

const argv = process.argv.slice(2);
const opt = (nom: string): string | undefined => {
  const i = argv.findIndex((a) => a === `--${nom}` || a.startsWith(`--${nom}=`));
  if (i < 0) return undefined;
  return argv[i]!.includes("=") ? argv[i]!.slice(argv[i]!.indexOf("=") + 1) : argv[i + 1];
};
const CANDIDATS = Number(opt("candidats") ?? 16);
const PAR_THEME = Number(opt("themes") ?? 24);
const ECRIRE = !argv.includes("--sans-ecrire");
const RACINE = join(import.meta.dirname ?? ".", "../../..");

/**
 * Les formats des dix coupes : la longueur monte d'une coupe à l'autre (coupe 1 : le pilote en 24 à 34 s ; coupe 10 : 52 à 70 s). L'échelle multiplie le nombre de figures et les
 * plafonds du générateur (`limites`, generator.ts) ; une mécanique exigée ajoute quelques secondes à la fenêtre (`limitesMecanique`).
 */
export const FORMATS_COUPES: readonly FormatCircuit[] = [
  { echelle: 0.8, piloteMin: 24_000, piloteMax: 34_000 },
  { echelle: 0.9, piloteMin: 27_000, piloteMax: 37_000 },
  { echelle: 1.0, piloteMin: 30_000, piloteMax: 40_000 },
  { echelle: 1.1, piloteMin: 33_000, piloteMax: 44_000 },
  { echelle: 1.25, piloteMin: 36_000, piloteMax: 48_000 },
  { echelle: 1.35, piloteMin: 39_000, piloteMax: 52_000 },
  { echelle: 1.5, piloteMin: 42_000, piloteMax: 56_000 },
  { echelle: 1.6, piloteMin: 45_000, piloteMax: 60_000 },
  { echelle: 1.7, piloteMin: 48_000, piloteMax: 65_000 },
  { echelle: 1.85, piloteMin: 52_000, piloteMax: 70_000 },
];

/**
 * **Le plan des mécaniques** (lot TCG11), place par place : la mécanique exigée à la génération (`null` : aucune) ou `boucle` (un looping posé à la main sur un circuit sans
 * mécanique exigée ; `boucles` : deux). Ordre de présentation : sauts et séquences techniques dès la coupe 1, plaques coupe 3, obstacles coupe 4, murs coupe 5, loopings coupe 8 ;
 * la première apparition ouvre sa coupe (le circuit le plus facile), seule.
 */
type Place = Mecanique | "boucle" | "boucles" | null;
const PLAN: readonly (readonly Place[])[] = [
  [null, "sauts", null, "techniques", "sauts"],
  ["techniques", "sauts", null, "techniques", "sauts"],
  ["plaques", "sauts", "plaques", "techniques", "plaques"],
  ["obstacles", "plaques", "obstacles", "techniques", "obstacles"],
  ["murs", "plaques", "murs", "obstacles", "murs"],
  ["plaques", "obstacles", "murs", "techniques", "sauts"],
  ["murs", "sauts", "obstacles", "plaques", "murs"],
  ["boucle", "murs", "obstacles", "techniques", "boucle"],
  ["plaques", "obstacles", "boucle", "murs", "sauts"],
  ["murs", "boucle", "techniques", "obstacles", "boucles"],
];
/** La première coupe (0 à 9) où une mécanique peut se trouver sur un circuit : avant, un candidat qui en a une est écarté. */
const COUPE_PLAQUES = 2;
const COUPE_OBSTACLES = 3;
const COUPE_MURS = 4;

/** Vrai si le circuit d'une place peut contenir ces mécaniques : rien avant sa coupe ; la première apparition d'une mécanique est **seule**. */
function permis(c: number, i: number, place: Place, m: Mecaniques): boolean {
  if (c < COUPE_PLAQUES && m.plaques > 0) return false;
  if (c < COUPE_OBSTACLES && m.obstacles > 0) return false;
  if (c < COUPE_MURS && m.murs > 0) return false;
  if (c === COUPE_PLAQUES && i === 0) return m.plaques > 0;
  if (c === COUPE_OBSTACLES && i === 0) return m.obstacles > 0 && m.plaques === 0;
  if (c === COUPE_MURS && i === 0) return m.murs > 0 && m.plaques === 0 && m.obstacles === 0;
  if (place === "plaques") return m.plaques > 0;
  if (place === "obstacles") return m.obstacles > 0;
  if (place === "murs") return m.murs > 0;
  return true;
}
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
  mecaniques: Mecaniques;
  mecanique?: Mecanique;
  /** Posé à la main (loopings) : le texte du circuit. */
  pose?: true;
  difficulte: number;
  noms: string[];
}

/** La mesure d'un circuit généré (ou `null` si la graine n'en donne aucun, s'il a un défaut de lisibilité ou si le pilote ne le finit pas). */
function mesurer(graine: number, theme: ThemeName, format: FormatCircuit): Mesure | null {
  const c = generateCircuit(graine, themeByName(theme)!, 0, "choix", GENERATOR_VERSION, format);
  if (!c) return null;
  const figs = c.figures.map((p) => figureByName(p.name)!);
  const m = mesurerPiste(c.track, c.spec, graine, figs);
  return m && format.mecanique ? { ...m, mecanique: format.mecanique } : m;
}

/** La mesure d'un circuit donné par son texte (et ses figures, s'il vient du générateur). */
function mesurerPiste(track: Track, spec: string, graine: number, figs: NonNullable<ReturnType<typeof figureByName>>[]): Mesure | null {
  if (defautsDeLisibilite(track).length > 0) return null;
  const run = bestPilotRun(track);
  if (!run) return null;
  const tech = figs.reduce((n, f) => n + technicite(f), 0);
  const exigeantes = figs.filter((f) => f.category === "technique" || f.category === "saut" || f.category === "cuve" || f.category === "combo" || f.bloc || f.grammaire).length;
  const serres = track.blocks.filter((b) => isCurve(b.kind) && !isWide(b.kind)).length;
  // L'exposition à la chute (blocs sans rebords, vides, murs sans fond) et la glisse (glace, glace de piste) : ce que le pilote ne paie pas et qu'un joueur paie.
  const exposes = track.blocks.filter((b) => b.open || b.kind === "gap" || b.floorless).length;
  const glisse = track.blocks.filter((b) => b.surface === "ice" || b.surface === "sled").length;
  const m: Mesure = { graine, spec, pilote: run.finishMs, technicite: tech, figures: figs.length, exigeantes, freinages: run.brakeEvents, figes: run.freezeEvents, serres, exposes, glisse, grip: run.grip, mecaniques: mecaniquesDe(track), difficulte: 0, noms: figs.map((f) => f.name) };
  m.difficulte = difficulte(m);
  return m;
}

/**
 * Un looping **posé à la main** sur un circuit du générateur : après un point de passage, une plaque puis la section (et la route qui revient à sa largeur), au premier endroit,
 * en remontant du dernier tiers, où le texte se lit sans se recouper et où le pilote finit. `combien` : 1 ou 2 loopings. `null` si aucun endroit ne convient.
 */
function poserBoucles(base: Mesure, combien: number, theme: ThemeName): Mesure | null {
  installerMurs();
  let spec = base.spec;
  for (let n = 0; n < combien; n++) {
    const tokens = spec.split(" ");
    const track = parseTrack("pose", spec);
    const places = track.blocks
      .map((b, i) => ({ b, i }))
      // à plat, hors dévers, bombé, mur et sauts ; loin du départ et de l'arrivée
      .filter(({ b, i }) => i > 3 && i < track.blocks.length - 4 && !b.mur && !b.cuve && !b.obstacle && !b.tilt && !b.tilt0 && !b.crown && !b.crown0 && b.kind === "straight" && !b.open && b.rise === 0)
      // un point de passage de préférence, puis n'importe quelle droite ; le milieu et la fin du circuit d'abord
      .sort((x, y) => Number(y.b.mark === "checkpoint") - Number(x.b.mark === "checkpoint") || Math.abs(x.i - track.blocks.length * (n === 0 ? 0.65 : 0.35)) - Math.abs(y.i - track.blocks.length * (n === 0 ? 0.65 : 0.35)));
    let trouve = false;
    for (const { b, i } of places) {
      const lettre = b.w1 === 14 ? "" : b.w1 === 20 ? "n" : "l";
      for (const cote of n === 0 ? ["QL", "QR"] : ["QR", "QL"]) {
        const entree = lettre ? [`S/${lettre}>e`] : ["S"];
        const sortie = lettre ? [`S/e>${lettre}`, "S"] : ["S", "S"];
        const essai = [...tokens.slice(0, i + 1), ...entree, "P", cote, cote, cote, cote, cote, ...sortie, ...tokens.slice(i + 1)].join(" ");
        let t: Track;
        try {
          t = parseTrack("pose", essai);
        } catch {
          continue;
        }
        if (defautsDeLisibilite(t).length > 0 || !bestPilotRun(t)) continue;
        spec = essai;
        trouve = true;
        break;
      }
      if (trouve) break;
    }
    if (!trouve) return null;
  }
  const figs = base.noms.map((f) => figureByName(f)!);
  const m = mesurerPiste(parseTrack("pose", spec), spec, base.graine, figs);
  return m ? { ...m, pose: true } : null;
}

/**
 * La difficulté d'un circuit (sans unité, plus haut = plus dur) : technicité des figures + 1,5 par figure exigeante + 0,5 par freinage du pilote + 1 par coup de frein en
 * l'air + 0,5 par virage serré + 0,3 par bloc exposé à la chute (sans rebords, vide, mur sans fond) + 0,3 par bloc glissant (glace) + 4 par cran d'adhérence que le pilote a dû baisser (1,08 → 1 → 0,9 → 0,78 : il n'a pas tenu sa ligne) + 1 par tranche de 10 s du pilote + 2 par obstacle + 2 par section de mur + 1 par plaque + 3 par looping.
 */
function difficulte(m: Omit<Mesure, "difficulte">): number {
  const crans = PILOT_GRIPS.indexOf(m.grip as (typeof PILOT_GRIPS)[number]);
  const { obstacles, murs, plaques, boucles } = m.mecaniques;
  return Math.round((2 * obstacles + 2 * murs + plaques + 3 * boucles + m.technicite + 1.5 * m.exigeantes + 0.5 * m.freinages + m.figes + 0.5 * m.serres + 0.3 * m.exposes + 0.3 * m.glisse + 4 * Math.max(0, crans) + m.pilote / 10_000) * 10) / 10;
}

const moyenne = (xs: readonly number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const s1 = (ms: number) => (ms / 1000).toFixed(1);
const t0 = performance.now();
/** Part des figures communes à deux circuits (0 à 1). */
const ressemblance = (a: readonly string[], b: readonly string[]) => {
  const commun = a.filter((x) => b.includes(x)).length;
  return commun / Math.max(1, Math.max(a.length, b.length));
};

// 1. L'ordre des thèmes : chaque thème au même format (celui de la coupe du milieu), sa difficulté moyenne.
const formatMilieu = FORMATS_COUPES[4]!;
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
if (ordre.length !== THEME_NAMES.length || new Set(ordre).size !== ordre.length || ordre.some((t) => !THEME_NAMES.includes(t as (typeof THEME_NAMES)[number]))) throw new Error(`ordre des thèmes invalide : ${ordre.join(",")}`);
console.log(`ordre des thèmes : ${ordre.join(" → ")}`);

// 2. Chaque coupe : des candidats par mécanique du plan, à son format ; cinq circuits dont la difficulté monte, proches des quantiles 10, 30, 50, 70 et 90 % de la coupe.
const QUANTILES = [0.08, 0.3, 0.5, 0.7, 0.92];
const QUANTILES_PREMIERE = [0, 0.2, 0.4, 0.6, 0.8];
const vus = new Set<string>();
let avant: number[] = []; // les difficultés de la coupe précédente, place par place
let precedente = 0; // la difficulté du 2ᵉ circuit de la coupe précédente : la suivante ne redescend pas plus bas (sans à-coup)
const coupes = ordre.map((theme, c) => {
  const format = FORMATS_COUPES[c]!;
  const lots = new Map<string, Mesure[]>();
  const candidats = (mecanique: Mecanique | null, combien: number): Mesure[] => {
    const cle = mecanique ?? "libre";
    let ms = lots.get(cle);
    if (!ms) {
      ms = [];
      const base = lots.size * 10_000;
      for (let k = 0; k < combien * 10 && ms.length < combien; k++) {
        const m = mesurer(graineCoupe(c, base + k), theme, { ...format, ...(mecanique ? { mecanique } : {}) });
        if (m && !vus.has(m.spec)) ms.push(m);
      }
      lots.set(cle, ms);
    }
    return ms;
  };
  const places = PLAN[c]!.map((place, i) => {
    const boucles = place === "boucle" ? 1 : place === "boucles" ? 2 : 0;
    let ms = candidats(boucles ? null : (place as Mecanique | null), CANDIDATS).filter((m) => permis(c, i, place, m.mecaniques));
    // Une place qui ouvre une mécanique ne transige jamais ; ailleurs, un thème sans candidat pour la mécanique du plan prend un circuit libre (le rapport le montre).
    if (ms.length === 0 && !(i === 0 && (c === COUPE_PLAQUES || c === COUPE_OBSTACLES || c === COUPE_MURS))) {
      console.log(`  ! coupe ${c + 1} (${theme}), place ${i + 1} : aucun candidat « ${place} », circuit libre`);
      ms = candidats(null, CANDIDATS).filter((m) => permis(c, i, null, m.mecaniques));
    }
    if (c === 0 && i === 0) {
      // le premier contact : rien qui fasse tomber ni glisser, et aucun cran d'adhérence
      const doux = ms.filter((m) => m.exposes === 0 && m.glisse === 0 && m.grip === PILOT_GRIPS[0] && m.freinages <= 2);
      if (doux.length) ms = doux;
    }
    if (boucles) ms = [...ms].sort((a, b) => a.difficulte - b.difficulte).slice(0, 8).map((m) => poserBoucles(m, boucles, theme)).filter((m): m is Mesure => m !== null);
    if (ms.length === 0) throw new Error(`coupe ${c + 1} (${theme}), place ${i + 1} (${place ?? "libre"}) : aucun candidat`);
    return ms;
  });
  const toutes = places.flat().map((m) => m.difficulte).sort((a, b) => a - b);
  const pris: Mesure[] = [];
  places.forEach((ms, i) => {
    const q = (c === 0 ? QUANTILES_PREMIERE : QUANTILES)[i]!;
    const cible = toutes[Math.round(q * (toutes.length - 1))]!;
    const plancher = i === 0 ? (c === 0 ? 0 : precedente) : pris[i - 1]!.difficulte;
    const libres = ms.filter((m) => !vus.has(m.spec) && !pris.some((p) => p.spec === m.spec));
    // strictement plus difficile que le circuit d'avant de la coupe
    const hauts = libres.filter((m) => (i === 0 ? m.difficulte >= plancher : m.difficulte > plancher));
    // un doublon (mêmes figures à 80 % près) d'un circuit déjà pris passe après les autres
    const neufs = hauts.filter((m) => !pris.some((p) => ressemblance(p.noms, m.noms) >= 0.8));
    const choix = (neufs.length ? neufs : hauts.length ? hauts : libres.slice().sort((a, b) => b.difficulte - a.difficulte).slice(0, 1)) as Mesure[];
    // au moins aussi dur qu'à la même place de la coupe d'avant : la moyenne d'une coupe ne redescend pas
    const but = Math.max(cible, plancher, (avant[i] ?? 0) + 0.3);
    const ordre = i === 0 && c === 0 ? choix.slice().sort((a, b) => a.difficulte - b.difficulte) : choix.slice().sort((a, b) => Math.abs(a.difficulte - but) - Math.abs(b.difficulte - but) || a.pilote - b.pilote);
    // Quatre fantômes de médailles doivent exister (quatre courses valides de temps différents) : sinon le candidat suivant ; en dernier recours, un circuit libre aussi difficile.
    // …et aucun de ces fantômes ne va plus loin au départ que la voiture plein gaz (le contrôle des tests).
    const jouable = (x: Mesure) => {
      const track = parseTrack("choix", x.spec);
      const m4 = choisirMedailles(coursesValides(track));
      if (!m4) return false;
      return Object.values(m4.courses).every((course) => {
        const player = new ReplayPlayer(course.replay);
        return premierExces(cheminAuDepart(track, () => player.next()), pleinGaz(track, course.replay)) < 0;
      });
    };
    const m = ordre.find(jouable) ?? libres.slice().sort((a, b) => Math.abs(a.difficulte - but) - Math.abs(b.difficulte - but)).find(jouable);
    if (!m) throw new Error(`coupe ${c + 1} (${theme}), place ${i + 1} : aucun candidat jouable par quatre fantômes`);
    pris.push(m);
  });
  for (const m of pris) vus.add(m.spec);
  precedente = pris[1]!.difficulte;
  avant = pris.map((m) => m.difficulte);
  console.log(`coupe ${c + 1} ${theme} : ${pris.map((m) => `${m.difficulte} (${s1(m.pilote)} s${m.mecanique ? `, ${m.mecanique}` : ""}${m.pose ? ", posé" : ""})`).join(", ")}`);
  return { theme, format, pris };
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
      // un circuit posé à la main sort de la fenêtre du format (les loopings allongent la course) : la borne suit son temps
      piloteMax: m.pose ? Math.max(format.piloteMax, Math.ceil(m.pilote / 1000) * 1000) : format.piloteMax,
      pilote: m.pilote,
      medailles: { author: 0, gold: 0, silver: 0, bronze: 0 }, // les temps des fantômes (lot TCG4b) : écrits ensuite par `campagne:fantomes`
      empreinte: empreinteTexte(m.spec),
      ...(m.mecanique ? { mecanique: m.mecanique } : {}),
      ...(m.pose ? { spec: m.spec } : {}),
      mesure: { technicite: m.technicite, figures: m.figures, difficulte: m.difficulte },
    })),
  })),
};

// 3. Le rapport.
const nomsMecaniques = (m: Mecaniques) => Object.entries(m).filter(([, n]) => n > 0).map(([k, n]) => `${k} ${n}`).join(", ");
const lignes: string[] = [
  "# La campagne de Track : le choix des 50 circuits (lots TCG4 et TCG11)",
  "",
  `> Produit par \`npm run campagne:choisir -w @cdj/sim\` (générateur v${GENERATOR_VERSION}, simulation v${SIM_VERSION}). Registre : \`packages/sim/src/campagne-track.json\`. Règles : \`docs/track/campagne-lot-tcg4.md\`.`,
  "",
  "## La mesure",
  "Difficulté = technicité des figures (`technicite.ts`) + 1,5 × figures exigeantes + 0,5 × freinages du pilote + 1 × coups de frein en l'air + 0,5 × virages serrés + 0,3 × blocs exposés à la chute + 0,3 × blocs glissants + 4 × crans d'adhérence + 1 par 10 s du pilote + 2 × obstacles + 2 × sections de mur + 1 × plaques + 3 × loopings.",
  "",
  `## L'ordre des thèmes (${PAR_THEME} graines par thème, au format de la coupe 5)`,
  "",
  "| thème | circuits | difficulté | technicité | figures exigeantes | freinages | pilote (s) |",
  "|---|---|---|---|---|---|---|",
  ...[...parTheme].sort((a, b) => a.difficulte - b.difficulte).map((x) => `| ${x.theme} | ${x.n} | ${x.difficulte.toFixed(1)} | ${x.technicite.toFixed(1)} | ${x.exigeantes.toFixed(1)} | ${x.freinages.toFixed(1)} | ${s1(x.pilote)} |`),
  "",
  `Ordre retenu : ${ordre.join(" → ")}${imposé ? " (imposé par `--ordre`)" : " (du plus doux au plus dur)"}.`,
  "",
  "## Les 50 circuits",
  "",
  "| circuit | thème | pilote (s) | difficulté | exigée | mécaniques du circuit | posé | graine |",
  "|---|---|---|---|---|---|---|---|",
];
coupes.forEach(({ theme, pris }, c) =>
  pris.forEach((m, i) => lignes.push(`| ${c + 1}-${i + 1} | ${theme} | ${s1(m.pilote)} | ${m.difficulte} | ${m.mecanique ?? ""} | ${nomsMecaniques(m.mecaniques)} | ${m.pose ? "main" : ""} | ${m.graine - CAMPAGNE_SEED_BASE} |`)),
);
lignes.push("", "Les seuils des médailles sont les temps des fantômes : `campagne-fantomes-rapport.md`.", "", `Durée de l'outil : ${Math.round((performance.now() - t0) / 1000)} s.`, "");

// Les fantômes des médailles se cherchent ensuite (`campagne:fantomes`) : ils refont chaque circuit par `campagneCircuit`, qui lit le registre écrit ici.
if (ECRIRE) {
  writeFileSync(join(RACINE, "packages/sim/src/campagne-track.json"), `${JSON.stringify(registre, null, 1)}\n`);
  writeFileSync(join(RACINE, "docs/track/campagne-rapport.md"), lignes.join("\n"));
  console.log("écrits : packages/sim/src/campagne-track.json, docs/track/campagne-rapport.md — lancer maintenant `npm run campagne:fantomes -w @cdj/sim` (les seuils des médailles)");
} else console.log(lignes.join("\n"));
