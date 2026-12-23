import { readFileSync, renameSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { JUMP_GENERATOR_VERSION, JUMP_SIM_VERSION, TICK_RATE } from "../src/constants";
import { MONDES_CAMPAGNE, type FantomesDuMonde, type NiveauxDuMonde, type RegistreCampagne } from "../src/campagne";

// Lot JCG6 — **les fichiers de la campagne** que lisent et écrivent les deux outils (`campagne:choisir`, `campagne:fantomes`) : le registre, les niveaux figés et les fantômes de chaque monde, et le
// rapport (`docs/jump/campagne-rapport.md`, produit : ne pas l'éditer). Chaque écriture relit le registre juste avant : les mondes peuvent se traiter en parallèle (`--monde 1`, `--monde 2`…).

export const SRC = fileURLToPath(new URL("../src/", import.meta.url));
const RAPPORT = fileURLToPath(new URL("../../../docs/jump/campagne-rapport.md", import.meta.url));

export function chargerRegistre(): RegistreCampagne {
  try {
    const r = JSON.parse(readFileSync(`${SRC}campagne-jump.json`, "utf8")) as RegistreCampagne;
    // Le registre d'avant le monde du Désert (lot JCG8) a cinq mondes : les mondes qui manquent sont vides.
    return { ...r, mondes: MONDES_CAMPAGNE.map((theme, i) => r.mondes[i] ?? { theme, niveaux: [] }) };
  } catch {
    /* pas encore de registre */
  }
  return { format: 1, mondes: MONDES_CAMPAGNE.map((theme) => ({ theme, niveaux: [] })) };
}

export function chargerNiveaux(monde: number): NiveauxDuMonde {
  return JSON.parse(readFileSync(`${SRC}campagne-niveaux/monde-${monde + 1}.json`, "utf8")) as NiveauxDuMonde;
}

export function chargerFantomes(monde: number): FantomesDuMonde {
  try {
    return JSON.parse(readFileSync(`${SRC}campagne-fantomes/monde-${monde + 1}.json`, "utf8")) as FantomesDuMonde;
  } catch {
    return { format: 1, niveaux: [] };
  }
}

export function ecrireNiveaux(monde: number, f: NiveauxDuMonde): void {
  writeFileSync(`${SRC}campagne-niveaux/monde-${monde + 1}.json`, `${JSON.stringify(f)}\n`);
}

export function ecrireFantomes(monde: number, f: FantomesDuMonde): void {
  writeFileSync(`${SRC}campagne-fantomes/monde-${monde + 1}.json`, `${JSON.stringify(f)}\n`);
}

/** Écrit le registre (une ligne par niveau : lisible dans une revue) et le rapport. */
export function ecrireRegistre(registre: RegistreCampagne): void {
  const lignes = registre.mondes.map((mo) => `  { "theme": "${mo.theme}", "niveaux": [\n${mo.niveaux.map((e) => `    ${JSON.stringify(e)}`).join(",\n")}\n  ] }`);
  // Écrit à côté puis renommé : les mondes se traitent en parallèle, un autre processus ne lit jamais un fichier à moitié écrit.
  writeFileSync(`${SRC}campagne-jump.json.tmp`, `{ "format": ${registre.format}, "mondes": [\n${lignes.join(",\n")}\n] }\n`);
  renameSync(`${SRC}campagne-jump.json.tmp`, `${SRC}campagne-jump.json`);
  const s = (v: number) => (v / TICK_RATE).toFixed(2);
  const l: string[] = [
    "# Daily Jump — la campagne : les 48 niveaux (lots JCG6 et JCG8)",
    "",
    `> Produit par \`npm run campagne:choisir\` puis \`npm run campagne:fantomes\` (\`-w @cdj/jump-sim\`) : **ne pas éditer**. Simulation v${JUMP_SIM_VERSION}, générateur g${JUMP_GENERATOR_VERSION}. Les seuils sont les temps des quatre fantômes, au pas près (120 pas = 1 s).`,
    "",
    "| niveau | thème | morceaux | exigence | difficulté | morts du bot | Diamant (s) | Or (s) | Argent (s) | Bronze (s) |",
    "|---|---|---|---|---|---|---|---|---|---|",
  ];
  registre.mondes.forEach((mo, mi) =>
    mo.niveaux.forEach((e, ni) => {
      l.push(`| ${mi + 1}-${ni + 1} | ${mo.theme} | ${e.mesure.morceaux} | ${(e.mesure.exigence / 10).toFixed(1)} | ${e.mesure.difficulte} | ${e.mesure.morts.toFixed(2)} | ${s(e.medailles.author)} | ${s(e.medailles.gold)} | ${s(e.medailles.silver)} | ${s(e.medailles.bronze)} |`);
    }),
  );
  writeFileSync(RAPPORT, `${l.join("\n")}\n`);
}

/** La difficulté composite : l'exigence moyenne (×10), les morts du joueur fictif (×3) et la durée (0,5 par seconde). Sert à ranger les niveaux d'un monde ; le rapport la montre. */
export function difficulteDe(exigence: number, morts: number, dureeSecondes: number): number {
  return Math.round(exigence * 10 + 3 * morts + 0.5 * dureeSecondes);
}
