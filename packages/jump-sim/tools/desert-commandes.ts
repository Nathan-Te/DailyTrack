import { writeFileSync } from "node:fs";
import { ouvrirNiveauCampagne } from "../src/campagne";

// Lot JCG10 (outil, hors CI) : les commandes de la preuve de l'auteur, pas à pas, de quelques niveaux de la campagne (pour les captures de `apps/jump/e2e/captures-lot-jcg10.spec.ts`).
// `npm run desert:commandes -w @cdj/jump-sim -- --sortie=<fichier> 6-6 6-8`
const sortie = process.argv.find((a) => a.startsWith("--sortie="))?.slice(9) ?? "commandes.json";
const ids = process.argv.slice(2).filter((a) => /^\d-\d$/.test(a));
const res: Record<string, number[]> = {};
for (const id of ids) {
  const [m, n] = id.split("-").map((v) => Number(v) - 1) as [number, number];
  const ouvert = await ouvrirNiveauCampagne({ monde: m, niveau: n });
  if (typeof ouvert === "string") throw new Error(`${id} : ${ouvert}`);
  const cmd: number[] = [];
  for (const r of ouvert.niveau.replay.runs) for (let k = 0; k < r.count; k++) cmd.push(r.bits);
  res[id] = cmd;
}
writeFileSync(sortie, JSON.stringify(res));
