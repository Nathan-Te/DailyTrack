import { writeFileSync } from "node:fs";
import { daysFromCivil, formatDay } from "@cdj/core";
import { calendrierDuCodePartout } from "../src/bascules";
import { dailyLevel } from "../src/daily";
import { parcourir, sautsAveugles } from "./relecture-mesures";

// Lot JCG11 (outil, hors CI) : les sauts qui étaient à l'aveugle d'un niveau du jour avec l'ancienne caméra, et les commandes de la preuve de l'auteur, pour les captures de `apps/jump/e2e/captures-lot-jcg11.spec.ts`.
// `npm run jour:commandes -w @cdj/jump-sim -- --theme foret --decalage 0 [--sortie <fichier>]` (le jour = 05/01/2027 + décalage ; thème forcé, comme `jour:aveugles`).
calendrierDuCodePartout();
const args = process.argv.slice(2);
const opt = (n: string, d: string) => {
  const i = args.indexOf(`--${n}`);
  return i >= 0 ? (args[i + 1] ?? d) : d;
};
const jour = daysFromCivil(2027, 1, 5) + Number(opt("decalage", "0"));
const d = dailyLevel(jour, opt("theme", "foret") as never);
const c = parcourir(d.level, d.replay, "ancienne");
console.log(`${formatDay(jour)} ${d.id}`);
for (const a of sautsAveugles(d.level, c)) console.log(`  pas ${a.pas} ${a.ou} dy ${a.dy.toFixed(0)} manque ${a.manque.toFixed(1)} atterrit (${a.atterrit.col}, ${a.atterrit.row})`);
const sortie = opt("sortie", "");
if (sortie) {
  const cmd: number[] = [];
  for (const r of d.replay.runs) for (let k = 0; k < r.count; k++) cmd.push(r.bits);
  writeFileSync(sortie, JSON.stringify({ date: formatDay(jour), commandes: cmd }));
}
