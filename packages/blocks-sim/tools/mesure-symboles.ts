import { dailyBlocks, Partie, SPECIAUX, type Special } from "../src/index";
import { arg, jouerBot, nombre, type NomBot, premierJour } from "./aide";

// Lot B10 — ce que les symboles changent : `npm run mesure:symboles -w @cdj/blocks-sim -- [--graines=300] [--bots=faible,moyen,diamant] [--tirages=6,7] [--du=AAAA-MM-JJ]`. Pour chaque bot et chaque tirage (6 : le jeu d'avant), le score
// et le nombre de pièces (10 %, médiane, 90 %), la plus longue chaîne, puis, par symbole : combien une partie en joue, et ce que ses cases rapportent (étoiles comprises ; l'étoile et l'aimant, eux, paient par les autres étapes).
const N = nombre("graines", 300);
const q = (v: readonly number[], p: number): number => [...v].sort((a, b) => a - b)[Math.min(v.length - 1, Math.floor(p * v.length))]!;
const trois = (v: readonly number[]): string => [0.1, 0.5, 0.9].map((p) => q(v, p)).join(" / ");
for (const bot of (arg("bots") ?? "faible,moyen,diamant").split(",") as NomBot[]) {
  for (const g of (arg("tirages") ?? "6,7").split(",").map(Number)) {
    const scores: number[] = [], pieces: number[] = [], chaines: number[] = [];
    const par = Object.fromEntries(SPECIAUX.map((s) => [s, { joues: 0, points: 0 }])) as Record<Special, { joues: number; points: number }>;
    let fusions = 0;
    for (let i = 0; i < N; i++) {
      const c = dailyBlocks(premierJour() + i, g);
      const p = new Partie(c);
      for (const a of jouerBot(bot, c).actions) {
        const { etapes } = p.jouerAction(a)!;
        const multi = etapes.reduce((m, e) => (e.genre === "etoile" ? m * (e.fusion ? 3 : 2) : m), 1);
        for (const e of etapes) {
          if (e.fusion) fusions++;
          if (e.genre === "lignes") continue;
          par[e.genre].joues++;
          par[e.genre].points += e.points * multi;
        }
      }
      scores.push(p.score), pieces.push(p.poses), chaines.push(p.meilleureChaine);
    }
    console.log(`${bot} | tirage ${g} | score ${trois(scores)} | pièces ${trois(pieces)} | chaîne ${trois(chaines)} (max ${Math.max(...chaines)}) | symboles collés ${(fusions / N).toFixed(1)} par partie`);
    if (g > 6) console.log("   " + SPECIAUX.map((s) => `${s} ${(par[s].joues / N).toFixed(1)} × ${Math.round(par[s].points / Math.max(1, par[s].joues))} pts`).join(" · "));
  }
}
