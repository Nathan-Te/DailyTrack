// Lot TM3 (Track) : les mesures du ruban (looping et mur). Hors CI :
//   npx esbuild packages/sim/scripts/mesure-ruban.ts --bundle --platform=node --format=esm --outfile=node_modules/.cache/cdj/mesure-ruban.mjs && node node_modules/.cache/cdj/mesure-ruban.mjs
import { bestPilotRun, dailyCircuit, parseDay, replayRace } from "../src/index";
import { decodeReplay, encodeReplay } from "../src/replay";
import { construireRuban } from "../src/ruban";
import { PIECES_ESSAI, circuitEssai, courseDuPilote, creerCourse, pasCourse, piloteRuban, rejouerRuban, repereNomme, vitesseMinimale, vitesseMinimaleMur } from "../src/rubanCourse";
import { creerCourse as _c } from "../src/rubanCourse";
void _c;

const ms = (f: () => void, n = 1) => {
  const t0 = performance.now();
  for (let i = 0; i < n; i++) f();
  return (performance.now() - t0) / n;
};

// 1. Construction de la table
const tConstruit = ms(() => circuitEssai(), 20);
const circuit = circuitEssai();
console.log(`table : ${circuit.ruban.n + 1} points (${((circuit.ruban.n + 1) * 12 * 8) / 1024} Ko), construite en ${tConstruit.toFixed(2)} ms, ruban de ${circuit.ruban.longueur} m`);
void construireRuban;
void PIECES_ESSAI;

// 2. Vitesses minimales
const vl = vitesseMinimale(circuit, "looping");
const vll = vitesseMinimale(circuit, "looping", false);
console.log(`looping R=18 : entrée minimale ${vl.toFixed(1)} m/s à plein gaz, ${vll.toFixed(1)} m/s en roue libre`);
console.log(`mur 90° : tenu à ${vitesseMinimaleMur(circuit).toFixed(1)} m/s au moins`);

// 3. Le pilote
const run = courseDuPilote(circuit)!;
console.log(`pilote : ${run.finishMs} ms, ${run.respawns} reprise, vitesse max ${run.vmax.toFixed(1)} m/s, ${run.ticks} pas`);
const texte = encodeReplay(run.replay);
console.log(`rediffusion : ${texte.length} caractères base64url, ${run.replay.runs.length} séries`);
const rej = rejouerRuban(circuit, decodeReplay(texte));
console.log(`rejeu : ${rej.finishMs} ms, empreinte ${rej.empreinte} (identique : ${rej.empreinte === run.empreinte && rej.finishMs === run.finishMs})`);

// 4. Coût d'un rejeu, face à une course normale (circuit du jour v26, pilote d'auteur)
const jour = parseDay("2027-03-10")!;
const c = dailyCircuit(jour);
const pr = bestPilotRun(c.track, { cut: false })!;
const tNormal = ms(() => replayRace(c.track, pr.replay), 30);
const ticksNormal = pr.replay.runs.reduce((a, r) => a + r.count, 0);
const tRuban = ms(() => rejouerRuban(circuit, run.replay), 200);
console.log(`coût d'un rejeu : course normale ${tNormal.toFixed(2)} ms pour ${ticksNormal} pas (${((tNormal * 1000) / ticksNormal).toFixed(2)} µs/pas) ; ruban ${tRuban.toFixed(2)} ms pour ${run.ticks} pas (${((tRuban * 1000) / run.ticks).toFixed(2)} µs/pas)`);

// 5. Un joueur imparfait : volant bruité (marche aléatoire à graine fixe), et clavier (tout ou rien)
function lcg(seed: number) {
  let x = seed >>> 0;
  return () => ((x = (Math.imul(x, 1664525) + 1013904223) >>> 0) / 4294967296);
}
function essai(bruit: number, clavier: boolean, depart: "looping" | "mur", seed: number): boolean {
  const rp = repereNomme(circuit.ruban, depart);
  const k = creerCourse(circuit);
  k.car.s = rp.s - 60;
  // on pose la voiture à 60 m avant, à 60 m/s (looping) ou 40 m/s (mur)
  const v0 = depart === "looping" ? 60 : 40;
  Object.assign(k.car, { s: rp.s - 60, v: v0, w: 0, psi: 0 });
  const alea = lcg(seed);
  let derive = 0;
  for (let i = 0; i < 120 * 12; i++) {
    const input = piloteRuban(k.car, circuit.ruban);
    derive = derive * 0.97 + (alea() - 0.5) * bruit;
    let steer = input.steer + derive;
    if (clavier) steer = Math.abs(steer) < 6 ? 0 : steer > 0 ? 64 : -64;
    pasCourse(k, { ...input, steer: Math.round(Math.max(-64, Math.min(64, steer))) });
    if (k.car.mode === 1) return false;
    if (k.car.s >= rp.fin + 15) return true;
  }
  return false;
}
for (const depart of ["looping", "mur"] as const) {
  for (const [nom, bruit, clavier] of [["volant sans bruit", 0, false], ["volant bruité ±10 (sur 64)", 20, false], ["volant bruité ±20", 40, false], ["clavier (tout ou rien, suit la consigne)", 0, true]] as const) {
    let ok = 0;
    for (let s = 1; s <= 60; s++) if (essai(bruit, clavier, depart, s)) ok++;
    console.log(`${depart} — ${nom} : ${ok}/60 passent`);
  }
}
