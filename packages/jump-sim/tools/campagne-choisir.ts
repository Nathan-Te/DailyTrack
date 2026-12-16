import { demoAttempts } from "../src/demo";
import { repriseParPhase } from "../src/demoPhases";
import { CHECKPOINT_ZONE_VERSION, JUMP_GENERATOR_VERSION, JUMP_SIM_VERSION, TICK_RATE } from "../src/constants";
import { campagneProuver, type NiveauCampagne } from "../src/daily";
import { replayAttempt } from "../src/replay";
import { MONDES_CAMPAGNE, NIVEAUX_PAR_MONDE, figerNiveauCampagne, idCampagne, placeId, type EntreeRegistre, type NiveauFigeCampagne, type PlaceCampagne } from "../src/campagne";
import { composer, dureeVisee, exigenceVisee } from "./campagne-composer";
import { chargerRegistre, difficulteDe, ecrireNiveaux, ecrireRegistre } from "./campagne-fichiers";

// `npm run campagne:choisir -w @cdj/jump-sim` (lot JCG6, **hors CI**) — **choisit et fige les 40 niveaux de la campagne** : 5 mondes (Forêt, Glace, Usine, Nuit, Néon) de 8 niveaux.
//
// Pour chaque niveau : `--candidats` compositions de morceaux tirées sous la durée et l'exigence visées (`campagne-composer.ts`), **assemblées et prouvées par le générateur** (`campagneProuver` : les solutions
// des morceaux mises bout à bout puis rejouées — le niveau se finit —, horloge unique, voies lentes), puis **mesurées** : durée de l'auteur, exigence, et les morts d'un joueur fictif (`demoAttempts`, avec
// reprise). On garde le candidat le plus proche du but (un morceau déjà posé dans le monde coûte de l'écart), et les huit niveaux d'un monde sont rangés par difficulté croissante.
//
// Écrit **le registre** (`src/campagne-jump.json`), **les niveaux figés** du monde (`src/campagne-niveaux/monde-<n>.json`) et `docs/jump/campagne-rapport.md`. **Les seuils des médailles sont provisoires**
// (115, 137 et 170 % de l'auteur) : `npm run campagne:fantomes` cherche les parties du joueur fictif et les remplace par leurs temps. Options : `--monde 1,3` (ces mondes seulement ; les autres restent
// tels quels), `--candidats N` (200), `--sans-ecrire`.


const args = process.argv.slice(2);
const option = (nom: string): string | null => {
  const i = args.indexOf(`--${nom}`);
  return i >= 0 ? (args[i + 1] ?? "") : null;
};
const sansEcrire = args.includes("--sans-ecrire");
const candidats = Number(option("candidats") ?? 200);
const mondesVoulus = (option("monde") ?? "1,2,3,4,5").split(",").map((x) => Number(x) - 1);

/** Les essais du joueur fictif pour mesurer les morts d'un niveau. */
const ESSAIS_MESURE = 40;
const GRAINE_MESURE = 0x6a636d;

export interface Mesure {
  duree: number;
  exigence: number;
  morts: number;
  essais: number;
  difficulte: number;
}

/** L'exigence moyenne (points, 1 à 5) pondérée par la durée de chaque morceau. */
function exigenceMoyenne(n: NiveauCampagne): number {
  let somme = 0;
  let total = 0;
  for (const p of n.pieces) {
    const d = p.end - p.start;
    somme += p.exigence * d;
    total += d;
  }
  return total === 0 ? 0 : somme / total;
}

/** Les morts moyennes par essai fini d'un joueur fictif (40 essais, graine fixe), et le nombre d'essais finis. */
export function mortsDuBot(n: NiveauCampagne, graine = GRAINE_MESURE): { morts: number; essais: number } {
  let morts = 0;
  let finis = 0;
  for (const a of demoAttempts(n.level, n.replay, graine, { attempts: ESSAIS_MESURE, reprise: repriseParPhase(n) })) {
    const r = replayAttempt(n.level, a.replay, n.id);
    if (!r.finished) continue;
    finis++;
    morts += r.deaths.length;
  }
  return { morts: finis === 0 ? 0 : morts / finis, essais: finis };
}

interface Candidat {
  tirage: number;
  picks: { id: string; variant: number }[];
  niveau: NiveauCampagne;
  ecart: number;
}

/** L'écart d'un niveau prouvé au but de sa place (durée en secondes, exigence en points). */
function ecartAuBut(p: PlaceCampagne, n: NiveauCampagne): number {
  const duree = n.authorTicks / TICK_RATE;
  return Math.abs(exigenceMoyenne(n) - exigenceVisee(p)) * 6 + Math.abs(duree - dureeVisee(p)) / 4;
}

/** Des seuils provisoires, strictement croissants (les temps des fantômes les remplacent). */
const provisoires = (auteur: number) => ({ author: auteur, gold: Math.max(auteur + 1, Math.ceil((auteur * 115) / 100)), silver: Math.ceil((auteur * 137) / 100), bronze: Math.ceil((auteur * 170) / 100) });

const rapports: string[] = [];

for (const m of mondesVoulus) {
  const theme = MONDES_CAMPAGNE[m]!;
  const dejaVus = new Map<string, number>();
  const choisis: { niveau: NiveauCampagne; picks: { id: string; variant: number }[]; mesure: Mesure }[] = [];
  for (let n = 0; n < NIVEAUX_PAR_MONDE; n++) {
    const place: PlaceCampagne = { monde: m, niveau: n };
    const t0 = Date.now();
    const valides: Candidat[] = [];
    let impasses = 0;
    for (let tirage = 0; tirage < candidats; tirage++) {
      const c = composer(place, tirage, dejaVus);
      if (!c) {
        impasses++;
        continue;
      }
      const niveau = campagneProuver(c.picks, idCampagne(place), theme, CHECKPOINT_ZONE_VERSION);
      if (typeof niveau === "string") continue;
      // La variété d'un monde : un morceau déjà posé dans un niveau choisi du monde coûte 0,6 d'écart, la même variante 1,2 (jamais exclue : 71 morceaux pour une soixantaine de places).
      const repetes = niveau.pieces.reduce((n, p) => n + (choisis.some((x) => x.picks.some((q) => q.id === p.id && q.variant === p.variant)) ? 1.2 : choisis.some((x) => x.picks.some((q) => q.id === p.id)) ? 0.6 : 0), 0);
      valides.push({ tirage, picks: c.picks, niveau, ecart: ecartAuBut(place, niveau) + repetes });
    }
    valides.sort((a, b) => a.ecart - b.ecart || a.tirage - b.tirage);
    const meilleur = valides[0];
    if (!meilleur) throw new Error(`${placeId(place)} : aucun candidat valide sur ${candidats} tirages (${impasses} impasses)`);
    const bot = mortsDuBot(meilleur.niveau);
    const duree = meilleur.niveau.authorTicks / TICK_RATE;
    const exigence = exigenceMoyenne(meilleur.niveau);
    const mesure: Mesure = { duree, exigence, morts: bot.morts, essais: bot.essais, difficulte: difficulteDe(exigence, bot.morts, duree) };
    choisis.push({ niveau: meilleur.niveau, picks: meilleur.picks, mesure });
    for (const p of meilleur.picks) dejaVus.set(p.id, (dejaVus.get(p.id) ?? 0) + 1);
    console.log(`${placeId(place)} ${theme}: ${valides.length}/${candidats} valides, retenu le tirage ${meilleur.tirage} (${meilleur.picks.length} morceaux, ${duree.toFixed(1)} s, exigence ${exigence.toFixed(2)}, morts du bot ${bot.morts.toFixed(2)}, difficulté ${mesure.difficulte}) en ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  }
  // Les huit niveaux d'un monde, du plus facile au plus dur : la difficulté monte à l'intérieur du monde.
  choisis.sort((a, b) => a.mesure.difficulte - b.mesure.difficulte || a.niveau.authorTicks - b.niveau.authorTicks);
  const niveaux: NiveauFigeCampagne[] = [];
  const entrees: EntreeRegistre[] = [];
  choisis.forEach((c, n) => {
    const place: PlaceCampagne = { monde: m, niveau: n };
    // L'identifiant de la preuve est celui de la place où le niveau est rangé : le rejeu l'exige.
    const fige = campagneProuver(c.picks, idCampagne(place), theme, CHECKPOINT_ZONE_VERSION);
    if (typeof fige === "string") throw new Error(`${placeId(place)} : ${fige}`);
    niveaux.push(figerNiveauCampagne(fige));
    entrees.push({
      simVersion: fige.level.simVersion,
      generatorVersion: JUMP_GENERATOR_VERSION,
      recette: c.picks.map((p) => [p.id, p.variant] as [string, number]),
      hash: fige.hash,
      auteur: fige.authorTicks,
      medailles: provisoires(fige.authorTicks),
      mesure: { morceaux: fige.pieces.length, hauteur: fige.level.height, exigence: Math.round(c.mesure.exigence * 10), difficulte: c.mesure.difficulte, morts: Math.round(c.mesure.morts * 100) / 100, essais: c.mesure.essais },
    });
  });
  // Écriture d'un seul bloc (le registre est relu juste avant : plusieurs mondes peuvent se choisir en parallèle, `--monde 1`, `--monde 2`…).
  if (!sansEcrire) {
    ecrireNiveaux(m, { format: 1, niveaux });
    const frais = chargerRegistre();
    frais.mondes[m] = { theme, niveaux: entrees };
    ecrireRegistre(frais);
  }
  rapports.push(`monde ${m + 1}`);
}
console.log(`terminé : ${rapports.join(", ")}${sansEcrire ? " (rien écrit)" : ""}`);
