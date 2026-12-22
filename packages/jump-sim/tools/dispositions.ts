import { daysFromCivil, formatDay } from "@cdj/core";
import {
  FORMES,
  HAZARD_VERSION,
  LAYOUT_VERSION,
  MECANIQUES_DU_JOUR,
  TICK_RATE,
  aUnChoix,
  aUnFinal,
  aUneMontee,
  aUneRespiration,
  calendrierDuCodePartout,
  dailyLevel,
  estDeLaMecanique,
  forgetDailyLevels,
  generatorOfSim,
  formesDuJour,
  mecaniqueDuJour,
  type DailyLevel,
  type Forme,
} from "../src/index";

// `npm run measure:dispositions -w @cdj/jump-sim [-- <jours> <début>]` — lot JM4 : la mécanique à l'honneur, les formes, la ressemblance entre deux jours qui se suivent et la difficulté, avant (v20,
// g31) et après (v21, g32), avec **le même détecteur** des deux côtés.

const N = Number(process.argv[2] ?? 120);
const [y, m, d] = (process.argv[3] ?? "2026-12-29").split("-").map(Number) as [number, number, number];
const FROM = daysFromCivil(y, m, d);

/** La mécanique qui domine un niveau : la famille qui a le plus de morceaux (à égalité : la première de la liste). */
function dominante(l: DailyLevel): string {
  const n = MECANIQUES_DU_JOUR.map((f) => l.pieces.filter((p) => estDeLaMecanique(f, p.tags, p.mechanic)).length);
  return MECANIQUES_DU_JOUR[n.indexOf(Math.max(...n))]!;
}

function formes(l: DailyLevel): Forme[] {
  const dures = new Set(l.slowRoutes.map((r) => r.piece));
  const p = l.pieces.map((q, k) => ({ tags: q.tags, exigence: q.exigence, montee: q.entryRow - q.exitRow, dure: dures.has(k) }));
  const out: Record<Forme, boolean> = { montee: aUneMontee(p), choix: aUnChoix(p), respiration: aUneRespiration(p), final: aUnFinal(p, l.exigence.thirds) };
  return FORMES.filter((f) => out[f]);
}

const jaccard = (a: readonly string[], b: readonly string[]) => {
  const u = new Set([...a, ...b]);
  return u.size === 0 ? 0 : a.filter((x) => b.includes(x)).length / u.size;
};
const moyenne = (l: readonly number[]) => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length);
const pc = (x: number) => `${(100 * x).toFixed(1).replace(".", ",")} %`;
const n1 = (x: number) => x.toFixed(1).replace(".", ",");

const rapport: string[] = [];
for (const version of [HAZARD_VERSION, LAYOUT_VERSION]) {
  calendrierDuCodePartout(generatorOfSim(version));
  forgetDailyLevels();
  const debut = Date.now();
  const niveaux: DailyLevel[] = [];
  for (let k = 0; k < N; k++) niveaux.push(dailyLevel(FROM + k, null, version));
  const f = niveaux.map(formes);
  const dom = niveaux.map(dominante);
  const paires = niveaux.slice(1).map((b, i) => {
    const a = niveaux[i]!;
    return { meca: dom[i] === dom[i + 1] ? 1 : 0, forme: jaccard(f[i]!, f[i + 1]!), memesFormes: f[i]!.join() === f[i + 1]!.join() ? 1 : 0, morceaux: jaccard(a.pieces.map((p) => p.id), b.pieces.map((p) => p.id)) };
  });
  const meca = moyenne(paires.map((p) => p.meca));
  const forme = moyenne(paires.map((p) => p.forme));
  const morceaux = moyenne(paires.map((p) => p.morceaux));
  rapport.push(`## Version ${version} — ${N} jours à partir du ${formatDay(FROM)} (${((Date.now() - debut) / 1000).toFixed(0)} s)`);
  rapport.push(`- Ressemblance entre deux jours qui se suivent : **${pc((meca + forme + morceaux) / 3)}** (même mécanique dominante ${pc(meca)}, formes en commun ${pc(forme)}, formes identiques ${pc(moyenne(paires.map((p) => p.memesFormes)))}, morceaux en commun ${pc(morceaux)})`);
  rapport.push(`- Formes présentes : ${FORMES.map((x) => `${x} ${pc(moyenne(f.map((l) => (l.includes(x) ? 1 : 0))))}`).join(", ")} ; aucune ${pc(moyenne(f.map((l) => (l.length === 0 ? 1 : 0))))}`);
  rapport.push(`- Difficulté : exigence ${n1(moyenne(niveaux.map((l) => l.exigence.sum)))} (par minute ${n1(moyenne(niveaux.map((l) => l.exigence.rate / 10)))}), temps de l'auteur ${n1(moyenne(niveaux.map((l) => l.authorTicks / TICK_RATE)))} s, voies lentes ${n1(moyenne(niveaux.map((l) => l.slowRoutes.length)))}, hauteur ${n1(moyenne(niveaux.map((l) => l.level.height)))} (max ${Math.max(...niveaux.map((l) => l.level.height))}) ; secours ${niveaux.filter((l) => l.fallback).length}`);
  if (version === LAYOUT_VERSION) {
    const annonces = niveaux.filter((l) => l.mecanique !== null);
    rapport.push(`- **Mécanique du jour bien là : ${pc(annonces.length / N)}** (${MECANIQUES_DU_JOUR.map((x) => `${x} ${annonces.filter((l) => l.mecanique === x).length}/${niveaux.filter((l) => mecaniqueDuJour(l.day) === x).length}`).join(", ")})`);
    const voulues = niveaux.map((l) => formesDuJour(l.day));
    rapport.push(`- Forme voulue tenue : toute ${pc(moyenne(niveaux.map((l, i) => (voulues[i]!.every((x) => l.formes.includes(x)) ? 1 : 0))))} ; ${FORMES.map((x) => `${x} ${niveaux.filter((l) => l.formes.includes(x)).length}/${voulues.filter((v) => v.includes(x)).length}`).join(", ")}`);
    rapport.push("");
    rapport.push(niveaux.slice(0, 45).map((l) => `${l.date} ${l.theme} ${l.mecanique ?? "—"} [${l.formes.join("+") || "—"}] h${l.level.height} ${l.pieces.map((p) => p.id).join(" ")}`).join("\n"));
  }
}
console.log(rapport.join("\n"));
