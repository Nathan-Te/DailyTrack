import { JUMP_SIM_VERSION, TICK_RATE } from "../src/constants";
import { campagneProuver } from "../src/daily";
import { MONDES_CAMPAGNE, idCampagne, parsePlace } from "../src/campagne";
import { composer } from "./campagne-composer";
import { PROGRAMMES } from "./campagne-programme";
import { parcourir, sautsAveugles } from "./relecture-mesures";

// Lot JCG10 — `npm run desert:aveugles -w @cdj/jump-sim -- --places 6-1,…,6-8 --candidats 150` (**hors CI**) : le diagnostic des sauts à l'aveugle. Tire des compositions (comme `campagne:choisir`), les prouve,
// mesure leurs sauts à l'aveugle avec la caméra de la relecture et les **attribue au morceau** où ils décollent. Sortie : par morceau (et variante), combien de fois il est posé, dans combien de niveaux il porte un saut à
// l'aveugle, de quel côté (bas / haut / devant) et de combien de tuiles l'atterrissage sort de l'image. Aucune écriture.

const args = process.argv.slice(2);
const option = (nom: string, defaut: string): string => {
  const i = args.indexOf(`--${nom}`);
  return i >= 0 ? (args[i + 1] ?? defaut) : defaut;
};
const places = option("places", "6-1,6-2,6-3,6-4,6-5,6-6,6-7,6-8").split(",");
const candidats = Number(option("candidats", "150"));
const json = option("json", "");

interface Ligne {
  poses: number;
  aveugles: number;
  bas: number;
  haut: number;
  devant: number;
  manque: number[];
  dy: number[];
}
const table = new Map<string, Ligne>();
const ligne = (k: string): Ligne => {
  let l = table.get(k);
  if (!l) table.set(k, (l = { poses: 0, aveugles: 0, bas: 0, haut: 0, devant: 0, manque: [], dy: [] }));
  return l;
};
let niveaux = 0;
let avecAveugle = 0;
let sautsTotal = 0;
for (const t of places) {
  const place = parsePlace(t)!;
  const programme = PROGRAMMES[t]!;
  const theme = MONDES_CAMPAGNE[place.monde]!;
  let valides = 0;
  let sauts = 0;
  for (let tirage = 0; tirage < candidats; tirage++) {
    const c = composer(place, tirage, new Map(), programme);
    if (!c) continue;
    const niveau = campagneProuver(c.picks, idCampagne(place), theme, JUMP_SIM_VERSION);
    if (typeof niveau === "string") continue;
    valides++;
    niveaux++;
    const course = parcourir(niveau.level, niveau.replay);
    const av = sautsAveugles(niveau.level, course);
    if (av.length) avecAveugle++;
    sautsTotal += av.length;
    sauts += av.length;
    for (const p of niveau.pieces) ligne(`${p.id}/${p.variant}`).poses++;
    for (const a of av) {
      const p = niveau.pieces.find((q) => a.pas >= q.start && a.pas < q.end);
      if (!p) continue;
      const l = ligne(`${p.id}/${p.variant}`);
      l.aveugles++;
      l[a.ou]++;
      l.manque.push(a.manque);
      l.dy.push(a.dy);
    }
  }
  console.log(`${t} (${theme}) : ${valides} niveaux prouvés, ${sauts} sauts à l'aveugle (${(sauts / Math.max(1, valides)).toFixed(2)} par niveau)`);
}
const moy = (a: number[]) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0);
const rows = [...table.entries()].filter(([, l]) => l.aveugles > 0).sort((a, b) => b[1].aveugles - a[1].aveugles);
console.log(`\n${niveaux} niveaux, ${avecAveugle} avec au moins un saut à l'aveugle (${((100 * avecAveugle) / niveaux).toFixed(0)} %), ${sautsTotal} sauts au total`);
console.log("morceau/variante : posé · sauts à l'aveugle (taux par pose) · bas/haut/devant · manque moyen (tuiles hors image) · hauteur moyenne du saut");
for (const [k, l] of rows) console.log(`${k.padEnd(28)} ${String(l.poses).padStart(4)} · ${String(l.aveugles).padStart(3)} (${(l.aveugles / l.poses).toFixed(2)}) · ${l.bas}/${l.haut}/${l.devant} · ${moy(l.manque).toFixed(1)} · ${moy(l.dy).toFixed(1)}`);
if (json) (await import("node:fs")).writeFileSync(json, JSON.stringify([...table.entries()]));
void TICK_RATE;
