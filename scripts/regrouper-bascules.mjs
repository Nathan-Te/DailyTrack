// Lot VP1 : regrouper en UNE les bascules de générateur que la mise en production a manquées.
//   npm run regrouper-bascules -- AAAA-MM-JJ              écrit dans le dépôt (à committer, puis PR)
//   npm run regrouper-bascules -- AAAA-MM-JJ --verifier   dit ce qui changerait, n'écrit rien
// `AAAA-MM-JJ` : le premier jour (heure de Paris) où les joueurs verront le nouveau générateur ; au plus tôt demain, au plus le jour de bascule du clic + 14.
// Pour chaque jeu de la chaîne à fichiers par jour avec un `bascules.json` :
//   1. le calendrier garde les entrées que la production connaît, puis une seule entrée « date → générateur du code » ;
//   2. les jours d'avant la date sont figés avec le code de la dernière étiquette `prod-…` (ce que la production sert) ;
//   3. les fichiers de ces jours figés avec un autre code sont remplacés, ceux de la date et d'après sont retirés (aucun joueur ne les a vus).
// La chaîne « Mettre en production » n'est pas touchée : elle vérifie ensuite ce que ce script a écrit.
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { CHAINE } from "./fiches-lecture.mjs";
import { BASCULE_MAX_JOURS, ajouterJours, calendrierDesBascules, generateurDuDepot, installerOutilDeFigeage, jourDeParis, joursServis, latestProdTag } from "./mise-en-production.mjs";

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const JOUR_FICHIER = /^\d{4}-\d{2}-\d{2}\.json$/;

/** La date demandée est-elle permise aujourd'hui (jour de Paris) ? Rend la raison du refus, ou `null`. */
export function refusDeLaDate(date, aujourdhui) {
  if (!DATE.test(date ?? "") || new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10) !== date) return `date illisible « ${date ?? ""} » (attendu : AAAA-MM-JJ)`;
  if (date <= aujourdhui) return `${date} n'est pas dans le futur (aujourd'hui à Paris : ${aujourdhui}) : au plus tôt ${ajouterJours(aujourdhui, 1)}`;
  return null;
}

/** Le calendrier regroupé : les entrées des générateurs que la production connaît, puis une seule entrée pour le générateur du code. */
export function calendrierRegroupe(bascules, generateurProd, generateurCode, date) {
  const connues = bascules.filter((b) => b.generateur <= generateurProd);
  if (generateurCode === generateurProd) return connues;
  return [...connues, { depuis: date, generateur: generateurCode }];
}

/** Le texte de `bascules.json`, une entrée par ligne. */
export const texteDuCalendrier = (bascules) =>
  `{\n "format": 1,\n "bascules": [\n${bascules.map((b) => `  { "depuis": "${b.depuis}", "generateur": ${b.generateur} }`).join(",\n")}\n ]\n}\n`;

/**
 * Ce qui change dans le dossier des jours figés. `depot` et `prod` : `{ "AAAA-MM-JJ.json": contenu }` (le dépôt, et ce que le code en production sert jusqu'à la veille de `date`).
 */
export function planDesFichiers(depot, prod, date) {
  const ajoutes = [];
  const remplaces = [];
  const retires = [];
  for (const [nom, contenu] of Object.entries(prod)) {
    if (!JOUR_FICHIER.test(nom) || nom.slice(0, 10) >= date) continue;
    if (!(nom in depot)) ajoutes.push(nom);
    else if (depot[nom] !== contenu) remplaces.push(nom);
  }
  for (const nom of Object.keys(depot)) if (JOUR_FICHIER.test(nom) && nom.slice(0, 10) >= date) retires.push(nom);
  const orphelins = Object.keys(depot).filter((n) => JOUR_FICHIER.test(n) && n.slice(0, 10) < date && !(n in prod));
  return { ajoutes: ajoutes.sort(), remplaces: remplaces.sort(), retires: retires.sort(), orphelins: orphelins.sort() };
}

const git = (racine, ...args) => execFileSync("git", args, { cwd: racine, encoding: "utf8" });
const lire = (dossier) => (existsSync(dossier) ? Object.fromEntries(readdirSync(dossier).filter((f) => JOUR_FICHIER.test(f)).map((f) => [f, readFileSync(join(dossier, f), "utf8")])) : {});
const liste = (noms) => (noms.length ? `${noms.length} (${noms.map((n) => n.slice(0, 10)).join(", ")})` : "aucun");
const npm = (cwd, ...args) => execFileSync("npm", args, { cwd, stdio: ["ignore", "ignore", "inherit"] });

export function regrouper({ racine, date, verifier = false, maintenant = Date.now(), journal = console.log }) {
  const refus = refusDeLaDate(date, jourDeParis(maintenant));
  if (refus) throw new Error(refus);
  const etiquette = latestProdTag(git(racine, "tag", "--list", "prod-*").split("\n"));
  if (!etiquette) throw new Error("aucune étiquette prod-… : `git fetch --tags origin` d'abord");
  journal(`Code en production : ${etiquette}. Nouvelle bascule : ${date}.`);
  const temp = mkdtempSync(join(tmpdir(), "bascules-"));
  const prod = join(temp, "prod");
  git(racine, "worktree", "add", "--detach", "--quiet", prod, etiquette);
  const ici = process.cwd();
  try {
    process.chdir(racine); // `joursServis` lit git dans le dossier courant
    let installe = false;
    for (const jeu of CHAINE.filter((j) => j.mode === "fichier-par-jour" && j.figer.forme === "jusqu-a-la-veille")) {
      const calendrier = calendrierDesBascules(jeu, racine);
      if (!calendrier) continue;
      const generateurProd = generateurDuDepot(jeu, prod);
      const generateurCode = generateurDuDepot(jeu, racine);
      const bascules = calendrierRegroupe(calendrier.bascules, generateurProd, generateurCode, date);
      const manquees = calendrier.bascules.filter((b) => b.generateur > generateurProd);
      journal(`\n${jeu.nom} : production g${generateurProd}, code g${generateurCode} ; bascules regroupées : ${manquees.map((b) => `g${b.generateur} (${b.depuis})`).join(", ") || "aucune"} → g${generateurCode} le ${date}.`);
      if (generateurCode === generateurProd) continue;
      if (!installe) {
        journal("Installation du code en production (quelques minutes)…");
        npm(prod, "ci", "--ignore-scripts");
        installe = true;
      }
      const dossierProd = join(prod, jeu.dossier);
      joursServis(jeu, etiquette, dossierProd, "origin/main");
      installerOutilDeFigeage(jeu, prod);
      npm(prod, "run", jeu.figer.script, "-w", jeu.figer.paquet, "--", ajouterJours(date, -1));
      const dossier = join(racine, jeu.dossier);
      const plan = planDesFichiers(lire(dossier), lire(dossierProd), date);
      journal(`  jours ajoutés (figés par le code en production) : ${liste(plan.ajoutes)}`);
      journal(`  jours remplacés (le dépôt les avait figés avec un autre code) : ${liste(plan.remplaces)}`);
      journal(`  jours retirés (le ${date} et après : personne ne les a vus) : ${liste(plan.retires)}`);
      if (plan.orphelins.length) throw new Error(`jour(s) du dépôt que le code en production ne produit pas : ${liste(plan.orphelins)} — rien n'est écrit, demander un lot`);
      if (verifier) continue;
      mkdirSync(dossier, { recursive: true });
      for (const nom of [...plan.ajoutes, ...plan.remplaces]) cpSync(join(dossierProd, nom), join(dossier, nom));
      for (const nom of plan.retires) rmSync(join(dossier, nom));
      writeFileSync(join(racine, dirname(jeu.versions.generateur.split(":")[0]), "bascules.json"), texteDuCalendrier(bascules));
      // Ce que le dépôt déduit des fichiers figés (`figes.ts`), puis la démonstration du jeu.
      const figes = `figes:${jeu.id}`;
      if (JSON.parse(readFileSync(join(racine, "packages", jeu.sim, "package.json"), "utf8")).scripts?.[figes]) npm(racine, "run", figes, "-w", `@cdj/${jeu.sim}`);
      if (jeu.apresPose) npm(racine, "run", jeu.apresPose.script, "-w", jeu.apresPose.paquet);
    }
  } finally {
    process.chdir(ici);
    rmSync(temp, { recursive: true, force: true });
    git(racine, "worktree", "prune");
  }
  const bouton = date > ajouterJours(jourDeParis(maintenant), 1 + BASCULE_MAX_JOURS) ? " (date lointaine : le bouton la refuse tant qu'elle est à plus de 14 jours de la bascule du clic)" : "";
  journal(
    verifier
      ? "\n--verifier : rien n'a été écrit."
      : `\nFini. Committer, ouvrir la PR, CI verte, fusionner, puis « Mettre en production » AVANT le ${date} à 22 h la veille (heure de Paris)${bouton}.`,
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const date = args.find((a) => !a.startsWith("--"));
  try {
    regrouper({ racine: fileURLToPath(new URL("../", import.meta.url)), date, verifier: args.includes("--verifier") });
  } catch (e) {
    console.error(`⛔ ${e instanceof Error ? e.message : e}`);
    process.exit(1);
  }
}
