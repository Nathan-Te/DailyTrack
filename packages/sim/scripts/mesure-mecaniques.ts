// Lot TM2 (Track) : la mécanique du jour mesurée (générateur v26). Hors CI :
//   npx esbuild packages/sim/scripts/mesure-mecaniques.ts --bundle --platform=node --format=esm --outfile=node_modules/.cache/cdj/mesure-mecaniques.mjs && node node_modules/.cache/cdj/mesure-mecaniques.mjs [--jours 270] [--depuis AAAA-MM-JJ] [--version 27]
// Par jour : la mécanique, le thème, la tentative retenue, la durée d'auteur, la technicité, les moments de chaque mécanique, les figures nouvelles (v25 et v26), les murs (v27), le temps de génération.
import {
  GENERATOR_VERSION, dailyCircuit, figureByName, formatDay, mecaniqueDuJour, mecaniquesDe, momentsDesBlocs, momentsDuCircuit, parseDay, techniciteCircuit,
  type Mecanique,
} from "../src/index";

const argv = process.argv.slice(2);
const opt = (nom: string): string | undefined => {
  const i = argv.indexOf(`--${nom}`);
  return i < 0 ? undefined : argv[i + 1];
};
const VERSION = Number(opt("version") ?? GENERATOR_VERSION);
const JOURS = Number(opt("jours") ?? 270);
const DEPUIS = parseDay(opt("depuis") ?? "2027-03-01")!;
const NOUVELLES = (nom: string) => (figureByName(nom)?.since ?? 0) >= 22;

const moyenne = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
const lignes: { mecanique: Mecanique | null; theme: string; attempt: number; s: number; tech: number; moments: Record<Mecanique, number>; nouvelles: number; ms: number; secours: boolean }[] = [];
let changements = 0;
let avant: Mecanique | null = null;
for (let d = DEPUIS; d < DEPUIS + JOURS; d++) {
  const mecanique = mecaniqueDuJour(d, VERSION);
  if (mecanique && avant === mecanique) changements--;
  avant = mecanique;
  const t0 = performance.now();
  const c = dailyCircuit(d, 0, null, VERSION);
  const ms = performance.now() - t0;
  const jetons = c.spec.split(" ");
  const noms = c.figures.map((f) => f.name);
  lignes.push({
    mecanique,
    theme: c.theme,
    attempt: c.attempt,
    s: c.authorMs / 1000,
    tech: techniciteCircuit(c.track),
    moments: { plaques: momentsDesBlocs(jetons, "plaques"), obstacles: momentsDesBlocs(jetons, "obstacles"), sauts: momentsDesBlocs(jetons, "sauts"), techniques: momentsDuCircuit(noms, "techniques"), murs: momentsDesBlocs(jetons, "murs") },
    nouvelles: noms.filter(NOUVELLES).length,
    ms,
    secours: c.figures.length === 0,
  });
  changements++;
  const l = lignes[lignes.length - 1]!;
  if (mecanique && l.moments[mecanique] < 2) console.log(`  sans ses 2 moments : ${formatDay(d)} ${mecanique} ${l.theme} tentative ${l.attempt}`);
  if (ms > 2500) console.log(`  lent : ${formatDay(d)} ${mecanique} ${l.theme} tentative ${l.attempt} ${ms.toFixed(0)} ms`);
}
const out: string[] = [`Générateur v${VERSION}, ${JOURS} jours depuis ${formatDay(DEPUIS)}`];
out.push(`mécanique différente de la veille : ${changements - 1} jours sur ${JOURS - 1}`);
out.push(`circuits de secours : ${lignes.filter((l) => l.secours).length} · tentative moyenne ${moyenne(lignes.map((l) => l.attempt)).toFixed(1)} (max ${Math.max(...lignes.map((l) => l.attempt))}) · génération moyenne ${moyenne(lignes.map((l) => l.ms)).toFixed(0)} ms (max ${Math.max(...lignes.map((l) => l.ms)).toFixed(0)})`);
out.push(`tentative retenue : médiane ${[...lignes.map((l) => l.attempt)].sort((a, b) => a - b)[Math.floor(lignes.length / 2)]} · plus de 60 : ${lignes.filter((l) => l.attempt > 60).length} · plus de 120 : ${lignes.filter((l) => l.attempt > 120).length} · plus de 220 : ${lignes.filter((l) => l.attempt > 220).length} jours · génération au-delà de 1 s : ${lignes.filter((l) => l.ms > 1000).length} jours`);
out.push(`durée d'auteur : ${moyenne(lignes.map((l) => l.s)).toFixed(1)} s (min ${Math.min(...lignes.map((l) => l.s)).toFixed(1)}, max ${Math.max(...lignes.map((l) => l.s)).toFixed(1)}) · technicité ${moyenne(lignes.map((l) => l.tech)).toFixed(1)} · figures nouvelles par circuit ${moyenne(lignes.map((l) => l.nouvelles)).toFixed(2)}`);
const part = (a: unknown[], b: unknown[]) => `${a.length}/${b.length} (${((100 * a.length) / Math.max(1, b.length)).toFixed(0)} %)`;
out.push(`circuits avec au moins un mur : ${part(lignes.filter((l) => l.moments.murs > 0), lignes)} · hors des jours « murs » : ${part(lignes.filter((l) => l.mecanique !== "murs" && l.moments.murs > 0), lignes.filter((l) => l.mecanique !== "murs"))}`);
out.push(`mécanique annoncée et présente (≥ 2 moments) : ${part(lignes.filter((l) => l.mecanique && l.moments[l.mecanique] >= 2), lignes)}`);
for (const m of mecaniquesDe(VERSION)) {
  const jours = lignes.filter((l) => l.mecanique === m);
  const avec = (l: (typeof lignes)[number]) => l.moments[m];
  out.push(`${m.padEnd(11)} jours ${String(jours.length).padStart(3)} · ≥2 moments le jour de la mécanique : ${jours.filter((l) => avec(l) >= 2).length}/${jours.length} · moments ${moyenne(jours.map(avec)).toFixed(1)} · durée ${moyenne(jours.map((l) => l.s)).toFixed(1)} s · tech ${moyenne(jours.map((l) => l.tech)).toFixed(1)} · tentative ${moyenne(jours.map((l) => l.attempt)).toFixed(1)} · nouvelles ${moyenne(jours.map((l) => l.nouvelles)).toFixed(2)} · présente (tous les jours) ${((100 * lignes.filter((l) => avec(l) > 0).length) / lignes.length).toFixed(0)} %`);
}
console.log(out.join("\n"));
