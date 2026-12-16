// Lot TCG9 (Track) : **les Bronze trop proches de l'Argent** (README de TCG4b : 4-2, 4-5, 5-4 et 7-3, Bronze à Diamant × 1,09 au lieu de × 1,13). `npm run campagne:bronzes -w @cdj/sim`
// (hors CI, une minute) refait, pour ces circuits seulement, la recherche des quatre courses (`fantomesCampagne.ts`), vérifie que **Diamant, Or et Argent sont ceux du registre**
// (jamais modifiés), cherche le Bronze parmi les courses du pilote à **gaz bridé** en plus (`AutopilotOptions.gaz`, outil hors ligne : la physique, le générateur et les
// rediffusions des joueurs n'en savent rien), puis réécrit le Bronze du registre, la rediffusion de sa coupe et sa ligne du rapport. Options : `--sans-ecrire`, `--circuits 4-2,5-4`.
//
// **Les fantômes sont figés** : cet outil n'a servi qu'avant la publication de la campagne (lot TCG9) ; ne pas le relancer sur une campagne publiée.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { campagneCircuit, nomCircuitCampagne, type RegistreCampagne } from "../src/index";
import type { FantomesCoupe } from "../src/campagneFantomes";
import { bronzeBride, choisirMedailles, coursesBridees, coursesValides, entreeFantomes, ECARTS } from "./fantomesCampagne";

const RACINE = join(import.meta.dirname ?? ".", "../../..");
const REGISTRE = join(RACINE, "packages/sim/src/campagne-track.json");
const RAPPORT = join(RACINE, "docs/track/campagne-fantomes-rapport.md");
const fichierCoupe = (c: number) => join(RACINE, `packages/sim/src/campagne-fantomes/coupe-${c + 1}.json`);
const CIBLES = ["4-2", "4-5", "5-4", "7-3"];

const argv = process.argv.slice(2);
const i = argv.indexOf("--circuits");
const cibles = i >= 0 ? argv[i + 1]!.split(",") : CIBLES;
const registre = JSON.parse(readFileSync(REGISTRE, "utf8")) as RegistreCampagne;
let rapport = readFileSync(RAPPORT, "utf8");
const fichiers = new Map<number, FantomesCoupe>();

for (const cible of cibles) {
  const [coupe, circuit] = cible.split("-").map((x) => Number(x) - 1) as [number, number];
  const place = { coupe: coupe!, circuit: circuit! };
  const nom = nomCircuitCampagne(place);
  const e = registre.coupes[coupe!]!.circuits[circuit!]!;
  const t = campagneCircuit(place)!.track;
  const m = choisirMedailles(coursesValides(t));
  if (!m) throw new Error(`${nom} : moins de quatre courses valides`);
  for (const k of ["author", "gold", "silver"] as const) if (m.seuils[k] !== e.medailles[k]) throw new Error(`${nom} : ${k} a changé (${e.medailles[k]} → ${m.seuils[k]}) : le registre n'est plus celui de l'outil`);
  const avant = e.medailles.bronze;
  const b = bronzeBride(m, coursesBridees(t));
  if (!b) throw new Error(`${nom} : aucun Bronze plus lent que l'Argent`);
  const r = (x: number) => (x / m.seuils.author).toFixed(3);
  console.log(`${nom} : Bronze ${avant} (× ${r(avant)}) → ${b.seuils.bronze} (× ${r(b.seuils.bronze)}), ${JSON.stringify(b.courses.bronze.reglages)}`);
  if (b.seuils.bronze === avant) continue;
  e.medailles.bronze = b.seuils.bronze;
  const f = fichiers.get(coupe!) ?? (JSON.parse(readFileSync(fichierCoupe(coupe!), "utf8")) as FantomesCoupe);
  fichiers.set(coupe!, f);
  const entree = f.circuits[circuit!] as unknown as { replays: Record<string, string>; reglages: Record<string, string> };
  const nouveau = entreeFantomes(b);
  entree.replays.bronze = nouveau.replays.bronze;
  entree.reglages.bronze = nouveau.reglages.bronze;
  // La ligne du rapport : `| nom | thème | pilote | Diamant | Or | Argent | Bronze | écart | Or / Argent / Bronze ÷ Diamant | valides |`.
  rapport = rapport
    .split("\n")
    .map((l) => {
      if (!l.startsWith(`| ${nom} |`)) return l;
      const c = l.split("|");
      c[7] = ` ${b.seuils.bronze} `;
      c[9] = ` ${r(m.seuils.gold)} / ${r(m.seuils.silver)} / ${r(b.seuils.bronze)} `;
      c[10] = ` ${b.valides} `;
      return c.join("|");
    })
    .join("\n");
}
void ECARTS;
if (argv.includes("--sans-ecrire")) console.log("(rien écrit)");
else {
  writeFileSync(REGISTRE, `${JSON.stringify(registre, null, 1)}\n`);
  for (const [c, f] of fichiers) writeFileSync(fichierCoupe(c), `${JSON.stringify(f)}\n`);
  writeFileSync(RAPPORT, rapport);
  console.log(`écrits : le registre, ${fichiers.size} fichiers de coupe, le rapport`);
}
