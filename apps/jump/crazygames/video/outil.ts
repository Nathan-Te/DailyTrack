// Lot CG2 (plateforme) — la partie « simulation » de l'outil des vidéos (`scripts/crazygames-video.mjs`, qui la construit par esbuild et la lance avec Node) :
// lit les jours figés de `apps/jump/public/levels/`, garde les jours **passés** (le jour de Paris d'aujourd'hui exclu), et :
//   --choisir : écrit le choix automatique dans le fichier de montage ;
//   sans lui  : vérifie le fichier de montage (jours passés et figés, passages dans la rediffusion de l'auteur, durée totale).
// Rend sur la sortie standard le montage retenu (JSON). Rien ici ne lit une partie de joueur ni un pseudo : seulement les fichiers figés du dépôt et la rediffusion de l'auteur.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { formatDay } from "@cdj/core";
import { parisDay } from "@cdj/clock";
import { choisirLesPassages, dureeTotale, joursFiges, verifierMontage, type Montage } from "./choisir";

const args = process.argv.slice(2);
const val = (nom: string): string | undefined => {
  const i = args.indexOf(`--${nom}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const niveaux = val("niveaux");
const fichier = val("montage");
if (!niveaux || !fichier) {
  console.error("usage : outil --niveaux <dossier levels/> --montage <montage.json> [--choisir] [--aujourdhui AAAA-MM-JJ]");
  process.exit(2);
}
const aujourdhui = val("aujourdhui") ?? formatDay(parisDay(Date.now()));
const fichiers = new Map<string, unknown>();
for (const f of readdirSync(niveaux).sort()) {
  const d = /^(\d{4}-\d{2}-\d{2})\.json$/.exec(f)?.[1];
  if (d) fichiers.set(d, JSON.parse(readFileSync(join(niveaux, f), "utf8")));
}
const jours = joursFiges(fichiers, aujourdhui);
const pas = new Map(jours.map((j) => [j.date, j.pas]));

let montage: Montage;
if (args.includes("--choisir") || !existsSync(fichier)) {
  montage = choisirLesPassages(jours);
  mkdirSync(dirname(fichier), { recursive: true });
  writeFileSync(fichier, `${JSON.stringify(montage, null, 2)}\n`);
  console.error(`Choix automatique écrit dans ${fichier} (jours passés avant le ${aujourdhui}).`);
} else {
  montage = JSON.parse(readFileSync(fichier, "utf8")) as Montage;
}
const reproches = verifierMontage(montage, pas, aujourdhui);
if (reproches.length > 0) {
  console.error(`Le montage (${fichier}) ne convient pas :\n- ${reproches.join("\n- ")}`);
  process.exit(1);
}
console.log(JSON.stringify({ montage, duree: dureeTotale(montage), aujourdhui }));
