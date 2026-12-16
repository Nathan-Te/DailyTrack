// Lot TCG4b (Track) : **les fantômes des médailles de la campagne**. `npm run campagne:fantomes -w @cdj/sim` (hors CI, quelques minutes) refait chaque circuit du registre
// figé (`campagneCircuit`), cherche ses quatre courses (`fantomesCampagne.ts` : Diamant = la plus rapide, Or / Argent / Bronze au plus près de Diamant × 1,045 / 1,07 / 1,13),
// écrit leurs temps comme seuils des médailles dans `src/campagne-track.json`, leurs rediffusions dans `src/campagne-fantomes/coupe-<n>.json`, et le rapport
// `docs/track/campagne-fantomes-rapport.md`. Options : `--sans-ecrire` (la console seule), `--coupes 1,8` (seulement ces coupes, comptées depuis 1).
//
// **Les fantômes écrits sont figés** comme les circuits : ne les réécrire que dans un lot qui le décide (les médailles des joueurs se recalculent sur ces seuils).
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { campagneCircuit, nomCircuitCampagne, type RegistreCampagne } from "../src/index";
import type { FantomesCoupe } from "../src/campagneFantomes";
import { choisirMedailles, coursesValides, entreeFantomes, ECARTS } from "./fantomesCampagne";

const RACINE = join(import.meta.dirname ?? ".", "../../..");
const REGISTRE = join(RACINE, "packages/sim/src/campagne-track.json");
const fichierCoupe = (c: number) => join(RACINE, `packages/sim/src/campagne-fantomes/coupe-${c + 1}.json`);

/** Les fantômes de toutes les coupes du registre (ou de `seules`) : le registre est mis à jour sur place (seuils), les fichiers des coupes et le rapport sont rendus. */
export function chercherFantomes(registre: RegistreCampagne, seules?: ReadonlySet<number>): { coupes: Map<number, FantomesCoupe>; rapport: string } {
  const t0 = performance.now();
  const coupes = new Map<number, FantomesCoupe>();
  const lignes: string[] = [
    "# La campagne de Track : les fantômes des médailles (lot TCG4b)",
    "",
    "> Produit par `npm run campagne:fantomes -w @cdj/sim` (`packages/sim/scripts/fantomesCampagne.ts`). Seuils : `packages/sim/src/campagne-track.json` ; rediffusions : `packages/sim/src/campagne-fantomes/`. Règles : `docs/track/campagne-lot-tcg4.md`.",
    "",
    `Chaque fantôme est une vraie course du pilote automatique (volant à 60 Hz, 17 crans), rejouée par la simulation. Diamant = la course valide la plus rapide trouvée ; Or, Argent, Bronze = la course la plus proche de Diamant × ${ECARTS.gold}, × ${ECARTS.silver}, × ${ECARTS.bronze}, chacune plus lente que la précédente. Les seuils sont les temps de ces courses (ms).`,
    "",
    "| circuit | thème | pilote | Diamant | Or | Argent | Bronze | Diamant − pilote | Or / Argent / Bronze ÷ Diamant | courses valides |",
    "|---|---|---|---|---|---|---|---|---|---|",
  ];
  registre.coupes.forEach((coupe, c) => {
    if (seules && !seules.has(c)) return;
    const fichier: FantomesCoupe = { format: 1, circuits: [] };
    coupe.circuits.forEach((e, n) => {
      const place = { coupe: c, circuit: n };
      const nom = nomCircuitCampagne(place);
      const circuit = campagneCircuit(place);
      if (!circuit) throw new Error(`${nom} : le circuit ne se refait plus`);
      const t1 = performance.now();
      const m = choisirMedailles(coursesValides(circuit.track));
      if (!m) throw new Error(`${nom} : moins de quatre courses valides de temps différents`);
      e.medailles = m.seuils;
      fichier.circuits.push(entreeFantomes(m));
      const r = (x: number) => (x / m.seuils.author).toFixed(3);
      const ecart = m.seuils.author - e.pilote;
      lignes.push(`| ${nom} | ${coupe.theme} | ${e.pilote} | ${m.seuils.author} | ${m.seuils.gold} | ${m.seuils.silver} | ${m.seuils.bronze} | ${ecart > 0 ? "+" : ""}${ecart} | ${r(m.seuils.gold)} / ${r(m.seuils.silver)} / ${r(m.seuils.bronze)} | ${m.valides} |`);
      console.log(`${nom} ${coupe.theme} : pilote ${e.pilote}, Diamant ${m.seuils.author} (${m.courses.author.reglages.grip}/${m.courses.author.reglages.look}), Or ${m.seuils.gold}, Argent ${m.seuils.silver}, Bronze ${m.seuils.bronze} ; ${m.valides} courses valides, ${Math.round(performance.now() - t1)} ms`);
    });
    coupes.set(c, fichier);
  });
  lignes.push("", `Durée de l'outil : ${Math.round((performance.now() - t0) / 1000)} s.`, "");
  return { coupes, rapport: lignes.join("\n") };
}

export function ecrireFantomes(registre: RegistreCampagne, res: ReturnType<typeof chercherFantomes>): void {
  writeFileSync(REGISTRE, `${JSON.stringify(registre, null, 1)}\n`);
  for (const [c, f] of res.coupes) writeFileSync(fichierCoupe(c), `${JSON.stringify(f)}\n`);
  writeFileSync(join(RACINE, "docs/track/campagne-fantomes-rapport.md"), res.rapport);
  console.log(`écrits : packages/sim/src/campagne-track.json, ${res.coupes.size} fichiers de packages/sim/src/campagne-fantomes/, docs/track/campagne-fantomes-rapport.md`);
}

// Lancé directement (pas importé par `campagne-choisir.ts`).
if (process.argv[1]?.includes("campagne-fantomes")) {
  const argv = process.argv.slice(2);
  const i = argv.indexOf("--coupes");
  const seules = i >= 0 ? new Set(argv[i + 1]!.split(",").map((x) => Number(x) - 1)) : undefined;
  const registre = JSON.parse(readFileSync(REGISTRE, "utf8")) as RegistreCampagne;
  const res = chercherFantomes(registre, seules);
  if (argv.includes("--sans-ecrire")) console.log(res.rapport);
  else ecrireFantomes(registre, res);
}
