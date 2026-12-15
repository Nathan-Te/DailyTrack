import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { construireTutoriel, texteDesDonnees } from "../src/tutorielBuild";
import { TUTORIEL_PIECES } from "../src/tutoriel";

// `npm run tutoriel:jump -w @cdj/jump-sim` (lot JCG4) — construit le niveau du tutoriel d'arrivée à partir des morceaux de `TUTORIEL_PIECES` (`src/tutoriel.ts`), le vérifie (géométrie, preuve rejouée sans
// mort, reprises, voie lente jouée) et écrit `src/tutorielDonnees.ts`. À relancer quand le catalogue des morceaux (`solve:modules`), la physique ou la liste des morceaux change : `test/tutoriel.test.ts`
// échoue tant que le fichier n'est pas à jour. `--verifier` : ne rien écrire, dire seulement s'il est à jour. Ne tourne jamais en production ni dans `npm test`.

const sortie = fileURLToPath(new URL("../src/tutorielDonnees.ts", import.meta.url));
const r = construireTutoriel();
if (typeof r === "string") {
  console.error(`Tutoriel : ${r}`);
  process.exit(1);
}
if (r.problemes.length > 0) {
  console.error(`Tutoriel : ${r.problemes.length} problème(s) :\n- ${r.problemes.join("\n- ")}`);
  process.exit(1);
}
const texte = texteDesDonnees(r.donnees);
if (process.argv.includes("--verifier")) {
  const { readFileSync } = await import("node:fs");
  const actuel = readFileSync(sortie, "utf8");
  console.log(actuel === texte ? "tutorielDonnees.ts est à jour" : "tutorielDonnees.ts n'est PAS à jour : npm run tutoriel:jump -w @cdj/jump-sim");
  process.exit(actuel === texte ? 0 : 1);
}
writeFileSync(sortie, texte);
const d = r.donnees;
console.log(`Tutoriel écrit : ${d.ascii.split("\n\n")[0]!.split("\n")[0]!.length} colonnes, ${d.ascii.split("\n\n")[0]!.split("\n").length} rangées, preuve ${(d.auteurTicks / 120).toFixed(1)} s, morceaux ${TUTORIEL_PIECES.map((p) => `${p.id}:${p.variant}`).join(" ")}`);
