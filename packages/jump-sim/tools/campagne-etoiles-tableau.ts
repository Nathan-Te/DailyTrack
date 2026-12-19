import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { TICK_RATE, decodeReplay, replayAttempt } from "../src";
import { MONDES_CAMPAGNE, NIVEAUX_PAR_MONDE, idCampagne, ouvrirNiveauCampagne, placeId } from "../src/campagne";

// Lot JCG9 — `npm run campagne:etoiles-tableau -w @cdj/jump-sim` (**hors CI**) : le tableau des étoiles par monde (README du lot, `docs/jump/campagne-lot-jcg6.md`), relu **sur les fichiers figés et les preuves rejouées** :
// pour chaque niveau, la durée de l'auteur, celle de la partie aux trois étoiles et le détour qu'elle coûte, et la distance de chaque étoile au chemin le plus rapide.
const preuves = JSON.parse(readFileSync(fileURLToPath(new URL("../test/fixtures/campagne-etoiles-preuves.json", import.meta.url)), "utf8")) as Record<string, { toutes: string; seules: string[] }>;
const s = (v: number) => (v / TICK_RATE).toFixed(1);
console.log("| monde | niveaux | détour moyen pour les 3 étoiles | détour le plus long | étoiles prouvées seules |");
console.log("|---|---|---|---|---|");
let tousLesDetours: number[] = [];
for (let m = 0; m < MONDES_CAMPAGNE.length; m++) {
  const detours: number[] = [];
  let seules = 0;
  for (let n = 0; n < NIVEAUX_PAR_MONDE; n++) {
    const place = { monde: m, niveau: n };
    const ouvert = await ouvrirNiveauCampagne(place);
    if (typeof ouvert === "string") throw new Error(`${placeId(place)} : ${ouvert}`);
    const p = preuves[placeId(place)]!;
    const r = replayAttempt(ouvert.niveau.level, decodeReplay(p.toutes), idCampagne(place));
    detours.push(r.time - ouvert.niveau.authorTicks);
    seules += p.seules.length;
  }
  tousLesDetours = tousLesDetours.concat(detours);
  console.log(`| ${m + 1} ${MONDES_CAMPAGNE[m]} | ${NIVEAUX_PAR_MONDE} | ${s(detours.reduce((a, b) => a + b, 0) / detours.length)} s | ${s(Math.max(...detours))} s | ${seules} / ${NIVEAUX_PAR_MONDE * 3} |`);
}
console.log(`\nDétour moyen de la campagne : ${s(tousLesDetours.reduce((a, b) => a + b, 0) / tousLesDetours.length)} s ; plus long : ${s(Math.max(...tousLesDetours))} s ; plus court : ${s(Math.min(...tousLesDetours))} s.`);
