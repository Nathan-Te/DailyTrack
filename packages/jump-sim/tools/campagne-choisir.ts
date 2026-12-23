import { CHECKPOINT_ZONE_VERSION, JUMP_GENERATOR_VERSION, JUMP_SIM_VERSION, TICK_RATE } from "../src/constants";
import { campagneProuver, type NiveauCampagne } from "../src/daily";
import { MONDES_CAMPAGNE, NIVEAUX_PAR_MONDE, figerNiveauCampagne, idCampagne, indiceCampagne, parsePlace, placeId, type EntreeRegistre, type PlaceCampagne } from "../src/campagne";
import { composer, exigenceDeProgramme, type Programme } from "./campagne-composer";
import { PROGRAMMES } from "./campagne-programme";
import { chargerNiveaux, chargerRegistre, difficulteDe, ecrireNiveaux, ecrireRegistre } from "./campagne-fichiers";
import { exigenceMoyenne, mortsDuBot, parcourir, reprises, sautsAveugles, surgissements } from "./relecture-mesures";

// `npm run campagne:choisir -w @cdj/jump-sim -- --places 1-1,1-3,6-1` (lot JCG8, **hors CI**) — **choisit et fige les niveaux d'une liste de places de la campagne** (sans `--places` : toutes celles de `campagne-programme.ts`,
// les 47 niveaux après le 1-1, lot JCG12). Les autres places ne sont jamais retouchées. Une place se tire **à la simulation courante** (`JUMP_SIM_VERSION` : toutes les mécaniques au catalogue) selon
// son **programme** (difficulté visée, durée, nouveauté qu'on y découvre, plafonds : `campagne-programme.ts`).
//
// Pour chaque place : `--candidats` compositions (`campagne-composer.ts`), **assemblées et prouvées par le générateur** (`campagneProuver` : solutions mises bout à bout, rejouées, horloge unique, voies lentes), classées
// par ce que la relecture mesure sans joueur fictif (écart au but, sauts à l'aveugle, dangers qui surgissent hors de l'écran, point de reprise avant un piège, morceaux déjà vus ailleurs), puis les `--finalistes`
// meilleurs sont **mesurés avec le joueur fictif** (morts, concentration des morts dans un morceau) : on garde le meilleur total. Écrit le registre, les niveaux figés du monde et le rapport.
// **Les seuils des médailles sont provisoires** (115, 137 et 170 % de l'auteur) : `npm run campagne:fantomes -- --niveaux …` les remplace par les temps de vraies parties.
// Options : `--places a,b`, `--depart N` (premier tirage), `--candidats N` (160), `--finalistes N` (5), `--sans-ecrire`.

const args = process.argv.slice(2);
const option = (nom: string): string | null => {
  const i = args.indexOf(`--${nom}`);
  return i >= 0 ? (args[i + 1] ?? "") : null;
};
const sansEcrire = args.includes("--sans-ecrire");
const candidats = Number(option("candidats") ?? 160);
const finalistes = Number(option("finalistes") ?? 5);
/** Le premier tirage essayé (`--depart 500` : d'autres candidats que ceux d'un premier choix qui a donné des médailles mal réparties). */
const depart = Number(option("depart") ?? 0);
/** Lot JCG9 : les places où **aucun saut à l'aveugle** n'est toléré (`--zero-aveugle 6-2,6-4`, ou `tout`) : chaque saut à l'aveugle d'un candidat coûte assez pour que seul un candidat sans saut à l'aveugle l'emporte s'il en existe un. */
const zeroAveugle = (option("zero-aveugle") ?? "").split(",").filter(Boolean);
const voulues = (option("places") ?? Object.keys(PROGRAMMES).join(",")).split(",").filter(Boolean);

const GRAINE_MESURE = 0x6a636d;
const ESSAIS_MESURE = 40;

export interface Mesure {
  duree: number;
  exigence: number;
  morts: number;
  essais: number;
  difficulte: number;
}

interface Candidat {
  tirage: number;
  picks: { id: string; variant: number }[];
  niveau: NiveauCampagne;
  /** L'écart de difficulté estimée au but + les pénalités de lisibilité et de reprise de morceaux (plus petit = meilleur). */
  cout: number;
  detail: string;
}

/** Des seuils provisoires, strictement croissants (les temps des fantômes les remplacent). */
const provisoires = (auteur: number) => ({ author: auteur, gold: Math.max(auteur + 1, Math.ceil((auteur * 115) / 100)), silver: Math.ceil((auteur * 137) / 100), bronze: Math.ceil((auteur * 170) / 100) });

/** La pénalité de lisibilité d'un niveau prouvé (la relecture, sans joueur fictif) : sauts à l'aveugle, surgissements, points de reprise tendus. `strict` : le 1-1, aucun défaut toléré. */
function lisibilite(n: NiveauCampagne, strict: boolean, zero = false): { penalite: number; aveugles: number; surgis: number; tendues: number } {
  const c = parcourir(n.level, n.replay);
  const aveugles = sautsAveugles(n.level, c).length;
  const surgis = surgissements(n.level, c).length;
  const tendues = reprises(n.level, c).filter((r) => r.piege !== null && r.distance <= 3).length;
  const k = strict ? 6 : 1;
  return { penalite: k * (0.8 * Math.max(0, aveugles - 1) + (aveugles > 4 ? 4 : 0) + 1.5 * Math.max(0, surgis - 1) + (surgis > 2 ? 3 : 0) + 3 * tendues) + (zero ? 60 * aveugles + 25 * tendues + 15 * Math.max(0, surgis - 1) : 0), aveugles, surgis, tendues };
}

const registre = chargerRegistre();
/** Les morceaux déjà posés ailleurs dans la campagne (hors les places recomposées) : ils sont moins tirés, et coûtent de l'écart s'ils reviennent. */
function usages(sauf: Set<string>, extras: Map<string, number>): Map<string, number> {
  const m = new Map(extras);
  registre.mondes.forEach((mo, mi) =>
    mo.niveaux.forEach((e, ni) => {
      if (sauf.has(`${mi + 1}-${ni + 1}`)) return;
      for (const [id] of e.recette) m.set(id, (m.get(id) ?? 0) + 1);
    }),
  );
  return m;
}

const places = voulues.map((t) => {
  const p = parsePlace(t);
  if (!p || !PROGRAMMES[t]) throw new Error(`place inconnue ou sans programme : ${t}`);
  return p;
});
const aRecomposer = new Set(places.map(placeId));
const chosisDuRun = new Map<string, number>();
const resultats: { place: PlaceCampagne; niveau: NiveauCampagne; picks: { id: string; variant: number }[]; mesure: Mesure }[] = [];

/** Écrit les places choisies jusqu'ici (après chacune : un arrêt ne perd rien, `--places` reprend le reste). */
function ecrire(): void {
  if (!sansEcrire) {
    // Écriture : chaque monde touché relit son fichier de niveaux et son registre, remplace seulement ses places.
    const frais = chargerRegistre();
    for (const m of new Set(resultats.map((r) => r.place.monde))) {
      const fichier = chargerNiveaux(m);
      const niveaux = [...fichier.niveaux];
      const entrees: EntreeRegistre[] = [...(frais.mondes[m]?.niveaux ?? [])];
      for (const r of resultats.filter((x) => x.place.monde === m)) {
        const n = r.place.niveau;
        niveaux[n] = figerNiveauCampagne(r.niveau);
        entrees[n] = {
          simVersion: r.niveau.level.simVersion,
          generatorVersion: JUMP_GENERATOR_VERSION,
          recette: r.picks.map((p) => [p.id, p.variant] as [string, number]),
          hash: r.niveau.hash,
          auteur: r.niveau.authorTicks,
          medailles: provisoires(r.niveau.authorTicks),
          mesure: { morceaux: r.niveau.pieces.length, hauteur: r.niveau.level.height, exigence: Math.round(r.mesure.exigence * 10), difficulte: r.mesure.difficulte, morts: Math.round(r.mesure.morts * 100) / 100, essais: r.mesure.essais },
        };
      }
      if (entrees.length > NIVEAUX_PAR_MONDE || niveaux.length > NIVEAUX_PAR_MONDE) throw new Error(`monde ${m + 1} : trop de niveaux`);
      ecrireNiveaux(m, { format: 1, niveaux });
      frais.mondes[m] = { theme: MONDES_CAMPAGNE[m]!, niveaux: entrees };
    }
    ecrireRegistre(frais);
  }
}

for (const place of places) {
  const id = placeId(place);
  const programme: Programme = PROGRAMMES[id]!;
  const theme = MONDES_CAMPAGNE[place.monde]!;
  const t0 = Date.now();
  const dejaVus = usages(aRecomposer, chosisDuRun);
  const valides: Candidat[] = [];
  let impasses = 0;
  const exigenceBut = exigenceDeProgramme(programme);
  const nTirages = id === "1-1" ? Math.max(candidats, 600) : candidats;
  for (let tirage = depart; tirage < depart + nTirages; tirage++) {
    const c = composer(place, tirage, dejaVus, programme);
    if (!c) {
      impasses++;
      continue;
    }
    const niveau = campagneProuver(c.picks, idCampagne(place), theme, JUMP_SIM_VERSION);
    if (typeof niveau === "string") {
      if (process.env.JCG12_REFUS) console.log(`refus ${id} : ${niveau}`);
      continue;
    }
    const duree = niveau.authorTicks / TICK_RATE;
    const ecart = Math.abs(exigenceMoyenne(niveau) - exigenceBut) * 6 + Math.abs(duree - programme.duree) / 3;
    // Les morceaux revus : un morceau déjà dans la campagne coûte 0,5 par emploi (plafonné à 3), la même variante autant de plus.
    const repetes = niveau.pieces.reduce((s, p) => s + Math.min(3, (dejaVus.get(p.id) ?? 0)) * 0.5, 0);
    // Lot JCG12 : la mesure de la caméra est chère et ne fait qu'ajouter au coût : inutile pour un candidat qui ne peut plus entrer parmi les finalistes.
    if (id !== "1-1" && valides.length >= finalistes) {
      valides.sort((x, y) => x.cout - y.cout || x.tirage - y.tirage);
      if (ecart + repetes >= valides[finalistes - 1]!.cout) continue;
    }
    const lis = lisibilite(niveau, id === "1-1", zeroAveugle.includes(id) || zeroAveugle.includes("tout"));
    valides.push({ tirage, picks: c.picks, niveau, cout: ecart + repetes + lis.penalite, detail: `aveugles ${lis.aveugles} surgis ${lis.surgis} tendues ${lis.tendues}` });
  }
  valides.sort((a, b) => a.cout - b.cout || a.tirage - b.tirage);
  if (valides.length === 0) throw new Error(`${id} : aucun candidat valide sur ${candidats} tirages (${impasses} impasses)`);
  // Les finalistes : mesurés avec le joueur fictif (morts, concentration) ; le total ajoute l'écart de difficulté mesurée.
  let meilleur: { c: Candidat; mesure: Mesure; total: number } | null = null;
  for (const c of valides.slice(0, id === "1-1" ? Math.max(finalistes, 40) : finalistes)) {
    const bot = mortsDuBot(c.niveau, ESSAIS_MESURE, GRAINE_MESURE);
    const morts = bot.finis === 0 ? 0 : bot.morts / bot.finis;
    const duree = c.niveau.authorTicks / TICK_RATE;
    const exigence = exigenceMoyenne(c.niveau);
    const mesure: Mesure = { duree, exigence, morts, essais: bot.finis, difficulte: difficulteDe(exigence, morts, duree) };
    // Un point chaud (la moitié des morts dans un morceau), un joueur fictif qui ne finit pas ou qui meurt juste après une reprise : pénalisés (le 1-1 : sévèrement).
    const chaud = bot.concentration >= 0.5 && bot.morts >= 4 ? (id === "1-1" ? 10 : 4) : 0;
    if (process.env.JCG8_DEBUG) console.log(`  ${id} #${c.tirage} cout ${c.cout.toFixed(1)} morts ${morts.toFixed(2)} conc ${bot.concentration.toFixed(2)} [${c.picks.map((p) => p.id).join(" ")}]`);
    const total = c.cout + Math.abs(mesure.difficulte - programme.difficulte) * 1.5 + chaud + (id === "1-1" ? Math.max(0, morts - 0.35) * 50 : 0) + (id !== "1-1" && morts < 0.45 ? (0.45 - morts) * 25 : 0) + (bot.finis < ESSAIS_MESURE / 2 ? 6 : 0) + bot.apresReprise * 2;
    if (!meilleur || total < meilleur.total) meilleur = { c, mesure, total };
  }
  const m = meilleur!;
  chosisDuRun.set("", 0);
  for (const p of m.c.picks) chosisDuRun.set(p.id, (chosisDuRun.get(p.id) ?? 0) + 1);
  resultats.push({ place, niveau: m.c.niveau, picks: m.c.picks, mesure: m.mesure });
  console.log(
    `${id} ${theme}: ${valides.length}/${candidats} valides, retenu le tirage ${m.c.tirage} (${m.c.picks.length} morceaux, ${m.mesure.duree.toFixed(1)} s, exigence ${m.mesure.exigence.toFixed(2)}, morts ${m.mesure.morts.toFixed(2)}, difficulté ${m.mesure.difficulte} pour ${programme.difficulte} ; ${m.c.detail}) [${m.c.picks.map((p) => p.id).join(" ")}] en ${((Date.now() - t0) / 1000).toFixed(1)} s`,
  );
  ecrire();
}

void CHECKPOINT_ZONE_VERSION;
void indiceCampagne;
console.log(`terminé : ${resultats.map((r) => placeId(r.place)).join(", ")}${sansEcrire ? " (rien écrit)" : ""}`);
