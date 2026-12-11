// Lot PCG2 — **mesure du seuil de copie des fantômes de la campagne** (hors CI, ≈ 1 min) : `npm run measure:copie-fantomes -w @cdj/api` (`-- --circuits 1-1,3-2` : seulement ceux-là).
//
// Pour chacun des 40 circuits du registre, cinq références publiques : les quatre fantômes des médailles et la course du pilote (que la page calcule). On mesure :
//   1. **des courses indépendantes** : chaque référence contre chacune des quatre autres (20 couples par circuit). Ce sont des courses du même pilote automatique, réglé autrement : les plus
//      ressemblantes qu'on trouve sans copier (un joueur, lui, ne commande pas à 60 Hz sur 17 crans) ; leur maximum est le plancher du seuil ;
//   2. **des copies déguisées** de chaque référence : exacte, départ retardé de 45 pas, une pause de 4 pas au quart et à la moitié de la course, et 2 / 5 / 10 / 20 / 30 % des pas
//      retouchés (volant changé) — leur ressemblance, et si la course retouchée finit encore et à quel temps (une retouche qui ne finit plus n'a rien à gagner).
// Rien n'est écrit : la sortie est le tableau du README du lot et de `docs/track/campagne-lot-tcg4.md`.
import { REGISTRE_CAMPAGNE, SIM_VERSION, campagneCircuit, decodeReplay, nomCircuitCampagne, replayRace, type Medal, type Replay, type ReplayRun } from "@cdj/sim";
import { fantomesDuCircuit } from "@cdj/sim/src/campagneFantomes";
import { SEUIL_COPIE_FANTOME, pasDeCommandes, ressemblanceCommandes } from "../src/copieFantome";

const arg = (nom: string) => {
  const i = process.argv.indexOf(nom);
  return i >= 0 ? process.argv[i + 1] : undefined;
};
const seulement = arg("--circuits")?.split(",");

/** Un petit générateur déterministe (la mesure se refait à l'identique). */
function hasard(graine: number): () => number {
  let s = graine >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

const aplatir = (r: Replay): ReplayRun[] => {
  const pas: ReplayRun[] = [];
  for (const run of r.runs) for (let i = 0; i < run.count; i++) pas.push({ ...run, count: 1 });
  return pas;
};
const regrouper = (pas: readonly ReplayRun[]): ReplayRun[] => {
  const out: ReplayRun[] = [];
  for (const p of pas) {
    const l = out[out.length - 1];
    if (l && l.steer === p.steer && l.throttle === p.throttle && l.brake === p.brake && l.respawn === p.respawn) l.count++;
    else out.push({ ...p, count: 1 });
  }
  return out;
};
const avec = (r: Replay, pas: readonly ReplayRun[]): Replay => ({ ...r, runs: regrouper(pas) });

const retarde = (r: Replay, n: number): Replay => avec(r, [...Array.from({ length: n }, () => ({ count: 1, steer: 0, throttle: 0, brake: 0, respawn: 0 })), ...aplatir(r)]);
const pause = (r: Replay, ticks: number, part: number[]): Replay => {
  const pas = aplatir(r);
  for (const p of part.slice().sort((a, b) => b - a)) pas.splice(Math.floor(pas.length * p), 0, ...Array.from({ length: ticks }, () => ({ count: 1, steer: 0, throttle: 0, brake: 0, respawn: 0 })));
  return avec(r, pas);
};
const retouche = (r: Replay, part: number, alea: () => number): Replay => {
  const pas = aplatir(r);
  for (let i = 0; i < pas.length; i++) if (alea() < part) pas[i] = { ...pas[i]!, steer: Math.max(-64, Math.min(64, pas[i]!.steer + (alea() < 0.5 ? -1 : 1) * (4 + Math.floor(alea() * 20)))) };
  return avec(r, pas);
};

interface Mesure {
  min: number;
  max: number;
  somme: number;
  n: number;
}
const vide = (): Mesure => ({ min: Infinity, max: -Infinity, somme: 0, n: 0 });
const noter = (m: Mesure, x: number) => {
  m.min = Math.min(m.min, x);
  m.max = Math.max(m.max, x);
  m.somme += x;
  m.n++;
};
const f = (x: number) => x.toFixed(3);

const independantes = vide();
const independantesSansDecalage = vide();
const pireIndependante = { circuit: "", a: "", b: "", ressemblance: 0 };
const variantes = new Map<string, Mesure>();
const finissent = new Map<string, { fini: number; n: number; rapport: Mesure }>();
const parCircuit: string[] = [];
const alea = hasard(20261211);

const places = REGISTRE_CAMPAGNE.coupes.flatMap((coupe, c) => coupe.circuits.map((_, n) => ({ coupe: c, circuit: n })));
for (const place of places) {
  const nom = nomCircuitCampagne(place);
  if (seulement && !seulement.includes(nom)) continue;
  const circuit = campagneCircuit(place);
  const fantomes = await fantomesDuCircuit(place);
  if (!circuit || !fantomes) throw new Error(`${nom} : circuit ou fantômes introuvables`);
  const refs = new Map<string, Replay>([["pilote", circuit.authorReplay]]);
  for (const m of ["author", "gold", "silver", "bronze"] as Medal[]) refs.set(m, decodeReplay(fantomes.replays[m]));
  const jusqua = new Map<string, number>();
  const pas = new Map<string, Float64Array>();
  for (const [k, r] of refs) {
    if (r.simVersion !== SIM_VERSION) throw new Error(`${nom} ${k} : version ${r.simVersion}`);
    const res = replayRace(circuit.track, r);
    if (!res.finished) throw new Error(`${nom} ${k} : ne finit pas`);
    jusqua.set(k, res.ticks);
    pas.set(k, pasDeCommandes(r.runs, res.ticks));
  }
  // 1. Courses indépendantes.
  let pire = 0;
  for (const [a] of refs)
    for (const [b] of refs) {
      if (a === b) continue;
      const r = ressemblanceCommandes(pas.get(a)!, pas.get(b)!);
      noter(independantes, r);
      noter(independantesSansDecalage, ressemblanceCommandes(pas.get(a)!, pas.get(b)!, 0));
      pire = Math.max(pire, r);
      if (r > pireIndependante.ressemblance) Object.assign(pireIndependante, { circuit: nom, a, b, ressemblance: r });
    }
  parCircuit.push(`| ${nom} | ${theme(place.coupe)} | ${f(pire)} |`);
  // 2. Copies déguisées, de chaque référence.
  const essais: [string, (r: Replay) => Replay][] = [
    ["exacte", (r) => r],
    ["départ retardé de 45 pas", (r) => retarde(r, 45)],
    ["pause de 4 pas à ¼ et ½", (r) => pause(r, 4, [0.25, 0.5])],
    ["2 % des pas retouchés", (r) => retouche(r, 0.02, alea)],
    ["5 % retouchés", (r) => retouche(r, 0.05, alea)],
    ["10 % retouchés", (r) => retouche(r, 0.1, alea)],
    ["20 % retouchés", (r) => retouche(r, 0.2, alea)],
    ["30 % retouchés", (r) => retouche(r, 0.3, alea)],
  ];
  for (const [k, r] of refs) {
    for (const [titre, fabrique] of essais) {
      const copie = fabrique(r);
      const res = replayRace(circuit.track, copie);
      const cmd = pasDeCommandes(copie.runs, res.finished ? res.ticks : undefined);
      noter((variantes.get(titre) ?? variantes.set(titre, vide()).get(titre))!, ressemblanceCommandes(cmd, pas.get(k)!));
      const fin = finissent.get(titre) ?? finissent.set(titre, { fini: 0, n: 0, rapport: vide() }).get(titre)!;
      fin.n++;
      if (res.finished) {
        fin.fini++;
        noter(fin.rapport, res.finishMs / replayRace(circuit.track, r).finishMs);
      }
    }
  }
  console.error(`${nom} ${circuit.theme} : plus forte ressemblance entre courses indépendantes ${f(pire)}`);
}

function theme(i: number): string {
  return REGISTRE_CAMPAGNE.coupes[i]!.theme;
}

console.log(`# Mesure du seuil de copie des fantômes (lot PCG2) — ${parCircuit.length} circuits, décalage ±6 pas par fenêtre de 60 pas, seuil retenu ${SEUIL_COPIE_FANTOME}\n`);
console.log("## Courses indépendantes (une référence contre une autre du même circuit)\n");
console.log(`| ressemblance | avec décalage (retenu) | sans décalage |\n|---|---|---|`);
console.log(`| minimum | ${f(independantes.min)} | ${f(independantesSansDecalage.min)} |`);
console.log(`| moyenne | ${f(independantes.somme / independantes.n)} | ${f(independantesSansDecalage.somme / independantesSansDecalage.n)} |`);
console.log(`| **maximum** | **${f(independantes.max)}** | ${f(independantesSansDecalage.max)} |`);
console.log(`\n${independantes.n} couples ; le plus ressemblant : ${pireIndependante.circuit}, ${pireIndependante.a} contre ${pireIndependante.b} (${f(pireIndependante.ressemblance)}).\n`);
console.log("## Copies déguisées (chacune des cinq références de chaque circuit)\n");
console.log("| déguisement | ressemblance min | moyenne | finit encore | temps ÷ temps de la référence (min – moyenne – max) | refusée au seuil |\n|---|---|---|---|---|---|");
for (const [titre, m] of variantes) {
  const fin = finissent.get(titre)!;
  const r = fin.rapport;
  console.log(`| ${titre} | ${f(m.min)} | ${f(m.somme / m.n)} | ${fin.fini} / ${fin.n} | ${r.n ? `${f(r.min)} – ${f(r.somme / r.n)} – ${f(r.max)}` : "—"} | ${m.min >= SEUIL_COPIE_FANTOME ? "toutes" : "pas toutes (min " + f(m.min) + ")"} |`);
}
console.log("\n## Plus forte ressemblance indépendante par circuit\n");
console.log("| circuit | thème | max |\n|---|---|---|");
for (const l of parCircuit) console.log(l);
