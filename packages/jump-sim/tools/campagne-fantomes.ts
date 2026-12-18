import { demoAttempts } from "../src/demo";
import { repriseParPhase } from "../src/demoPhases";
import { TICK_RATE } from "../src/constants";
import { MEDAL_PERCENT_G1 } from "../src/jours";
import { encodeReplay, replayAttempt, type JumpReplay } from "../src/replay";
import { MONDES_CAMPAGNE, NIVEAUX_PAR_MONDE, degelerNiveauCampagne, fantomesDuNiveau, placeId, type FantomeMedaille, type FantomesNiveau, type PlaceCampagne } from "../src/campagne";
import { chargerFantomes, chargerNiveaux, chargerRegistre, difficulteDe, ecrireFantomes, ecrireRegistre } from "./campagne-fichiers";

// `npm run campagne:fantomes -w @cdj/jump-sim` (lot JCG6, **hors CI**) — **les fantômes des médailles** des 48 niveaux de la campagne (`campagne:choisir` d'abord).
//
// **Un fantôme de médaille est une vraie partie de la simulation** que le joueur pourrait jouer lui-même (la leçon de Track, lot TCG4 : un fantôme accéléré ou ralenti n'est pas réaliste) :
//   - **Diamant** = la preuve de l'auteur du niveau (déjà dans le niveau figé) ;
//   - **Or, Argent, Bronze** = des **parties du joueur fictif** (`demoAttempts` avec `reprise` : il suit la solution, fait des fautes de quelques dixièmes de seconde, meurt, attend sur le palier, reprend),
//     celles dont le temps est **le plus proche de 115, 137 et 170 % du temps de l'auteur** (`MEDAL_PERCENT_G1`, les facteurs des jours) — ou, quand les joueurs fictifs ne vont jamais si lentement, de la même échelle ramenée au haut de ce qu'ils font ; chacune strictement plus lente que la précédente.
// **Les seuils des médailles de la campagne sont les temps de ces parties, au pas près.** Rien n'est accéléré, ralenti ni découpé : la rediffusion est celle de la partie.
//
// Par niveau : `--graines` joueurs fictifs (150) × `--essais` parties (20) = 3 000 parties, dont celles qui arrivent forment le tirage. Réécrit les fantômes du monde, les seuils et les mesures du registre
// (morts moyennes du joueur fictif par partie finie) et le rapport. Options : `--monde 1,3`, `--niveaux 1-1,2-4`, `--graines N`, `--essais N`, `--sans-ecrire`.

const args = process.argv.slice(2);
const option = (nom: string): string | null => {
  const i = args.indexOf(`--${nom}`);
  return i >= 0 ? (args[i + 1] ?? "") : null;
};
const sansEcrire = args.includes("--sans-ecrire");
const graines = Number(option("graines") ?? 150);
const essais = Number(option("essais") ?? 20);
const mondesVoulus = (option("monde") ?? "1,2,3,4,5,6").split(",").map((x) => Number(x) - 1);
const niveauxVoulus = option("niveaux")?.split(",") ?? null;
/** Les vies permises au joueur fictif, tournant avec la graine : un joueur patient et un joueur qui abandonne. */
const VIES = [4, 6, 9, 14] as const;
const GRAINE_DE_BASE = 0x6a6700;

interface Partie {
  graine: number;
  essai: number;
  ticks: number;
  morts: number;
  replay: JumpReplay;
}

/** Toutes les parties finies des joueurs fictifs sur un niveau, et le nombre de parties jouées. */
function parties(niveau: Parameters<typeof repriseParPhase>[0] & { replay: JumpReplay; id: string }): { finies: Partie[]; jouees: number } {
  const reprise = repriseParPhase(niveau);
  const finies: Partie[] = [];
  let jouees = 0;
  for (let g = 0; g < graines; g++) {
    const graine = GRAINE_DE_BASE + g;
    const tirees = demoAttempts(niveau.level, niveau.replay, graine, { attempts: essais, maxLives: VIES[g % VIES.length]!, reprise });
    jouees += tirees.length;
    tirees.forEach((a, essai) => {
      if (a.end !== "arrivée") return;
      const r = replayAttempt(niveau.level, a.replay, niveau.id);
      if (r.finished) finies.push({ graine, essai, ticks: r.time, morts: r.deaths.length, replay: a.replay });
    });
  }
  return { finies, jouees };
}

/** La partie la plus proche de `cible` (pas) parmi celles qui sont plus lentes que `plancher` ; à égalité de distance, moins de morts, puis la graine. */
function plusProche(finies: readonly Partie[], cible: number, plancher: number): Partie | null {
  let meilleure: Partie | null = null;
  for (const p of finies) {
    if (p.ticks <= plancher) continue;
    if (!meilleure) {
      meilleure = p;
      continue;
    }
    const a = Math.abs(p.ticks - cible);
    const b = Math.abs(meilleure.ticks - cible);
    if (a < b || (a === b && (p.morts < meilleure.morts || (p.morts === meilleure.morts && (p.graine < meilleure.graine || (p.graine === meilleure.graine && p.essai < meilleure.essai)))))) meilleure = p;
  }
  return meilleure;
}

const fantome = (p: Partie): FantomeMedaille => ({ code: encodeReplay(p.replay), ticks: p.ticks, morts: p.morts, graine: p.graine, essai: p.essai });

for (const m of mondesVoulus) {
  const t0 = Date.now();
  const registre = chargerRegistre();
  const niveaux = chargerNiveaux(m);
  const fantomes = chargerFantomes(m);
  const entrees = registre.mondes[m]!.niveaux;
  const sorties: FantomesNiveau[] = [];
  for (let n = 0; n < NIVEAUX_PAR_MONDE; n++) {
    const place: PlaceCampagne = { monde: m, niveau: n };
    const id = placeId(place);
    if (niveauxVoulus && !niveauxVoulus.includes(id)) {
      if (fantomes.niveaux[n]) sorties[n] = fantomes.niveaux[n]!;
      continue;
    }
    const entree = entrees[n]!;
    const niveau = degelerNiveauCampagne(place, entree, niveaux.niveaux[n]!);
    if (typeof niveau === "string") throw new Error(`${id} : ${niveau}`);
    const { finies, jouees } = parties(niveau);
    const auteur = niveau.authorTicks;
    // Le Bronze vise 170 % du temps de l'auteur, ou, si les joueurs fictifs ne vont pas si lentement (un niveau facile : ils meurent peu), le haut de ce qu'ils font (99,5ᵉ centile) ; l'Or et l'Argent se
    // placent aux mêmes distances relatives (115 et 137 % pour 170 %).
    const triees = finies.map((p) => p.ticks).sort((a, b) => a - b);
    const haut = triees[Math.floor(0.995 * (triees.length - 1))] ?? auteur;
    const but = Math.min(Math.round((auteur * MEDAL_PERCENT_G1.bronze) / 100), haut);
    const part = (pourcent: number) => auteur + Math.round(((but - auteur) * (pourcent - 100)) / (MEDAL_PERCENT_G1.bronze - 100));
    const or = plusProche(finies, part(MEDAL_PERCENT_G1.gold), auteur);
    const argent = or && plusProche(finies, part(MEDAL_PERCENT_G1.silver), or.ticks);
    const bronze = argent && plusProche(finies, but, argent.ticks);
    if (!or || !argent || !bronze) throw new Error(`${id} : pas assez de parties finies (${finies.length} sur ${jouees}) pour trois médailles`);
    const pct = (p: Partie) => ((p.ticks * 100) / auteur).toFixed(0);
    const morts = finies.reduce((x, p) => x + p.morts, 0) / finies.length;
    sorties[n] = { or: fantome(or), argent: fantome(argent), bronze: fantome(bronze) };
    entree.medailles = { author: auteur, gold: or.ticks, silver: argent.ticks, bronze: bronze.ticks };
    entree.mesure.morts = Math.round(morts * 100) / 100;
    entree.mesure.essais = finies.length;
    entree.mesure.difficulte = difficulteDe(entree.mesure.exigence / 10, morts, auteur / TICK_RATE);
    console.log(`${id} ${MONDES_CAMPAGNE[m]}: ${finies.length}/${jouees} parties finies, morts ${morts.toFixed(2)} ; Or ${pct(or)} % (${or.morts} morts), Argent ${pct(argent)} % (${argent.morts}), Bronze ${pct(bronze)} % (${bronze.morts})`);
  }
  // Tout est revérifié : les fantômes rejouent au temps annoncé, les seuils croissent.
  for (let n = 0; n < NIVEAUX_PAR_MONDE; n++) {
    const place: PlaceCampagne = { monde: m, niveau: n };
    if (!sorties[n]) continue;
    const niveau = degelerNiveauCampagne(place, entrees[n]!, niveaux.niveaux[n]!);
    if (typeof niveau === "string") throw new Error(`${placeId(place)} : ${niveau}`);
    const v = fantomesDuNiveau(place, niveau, sorties[n]!);
    if (typeof v === "string") throw new Error(`${placeId(place)} : ${v}`);
  }
  if (!sansEcrire) {
    ecrireFantomes(m, { format: 1, niveaux: sorties });
    const frais = chargerRegistre();
    frais.mondes[m]!.niveaux = entrees;
    ecrireRegistre(frais);
  }
  console.log(`monde ${m + 1} : ${((Date.now() - t0) / 1000).toFixed(0)} s${sansEcrire ? " (rien écrit)" : ""}`);
}
