// Assemble les deux maquettes du lot MQ3 en un fichier autonome chacune (images, polices, styles et script embarqués : elles s'ouvrent d'un double-clic, sans réseau).
//   node docs/plateforme/maquettes/outil-interface/assembler.mjs
// Sources : `socle.css`, `socle.js` (ici) et `docs/<jeu>/maquettes/outil/interface.ecrans.js`. Sortie : `docs/<jeu>/maquettes/interface-moderne.html`.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ICI = import.meta.dirname;
const RACINE = join(ICI, "../../../..");
const b64 = (chemin) => readFileSync(chemin).toString("base64");
const police = (famille, fichier, graisse, style = "normal") => `@font-face{font-family:"${famille}";font-weight:${graisse};font-style:${style};src:url(data:font/woff2;base64,${b64(join(RACINE, "packages/ui/polices", `${fichier}.woff2`))}) format("woff2")}`;
const COMMUNES = [
  police("Archivo", "archivo-latin-400-normal", 400),
  police("Archivo", "archivo-latin-600-normal", 600),
  police("Archivo", "archivo-latin-700-normal", 700),
  police("Archivo Black", "archivo-black-latin-400-normal", 400),
  police("JetBrains Mono", "jetbrains-mono-latin-700-normal", 700),
];
const PROPRES = {
  track: [police("Barlow Condensed", "barlow-condensed-latin-600-normal", 600), police("Barlow Condensed", "barlow-condensed-latin-700-italic", 700, "italic"), police("Barlow Condensed", "barlow-condensed-latin-800-italic", 800, "italic")],
  jump: [police("Lilita One", "lilita-one-latin-400-normal", 400)],
};
const TITRES = { track: "Daily Track — l'interface dans le nouveau style (MQ3)", jump: "Daily Jump — l'interface dans le nouveau style (MQ3)" };

for (const jeu of ["track", "jump"]) {
  const dossier = join(RACINE, "docs", jeu, "maquettes");
  const images = {};
  for (const f of readdirSync(join(dossier, "captures/interface")).sort()) if (f.endsWith(".webp")) images[f.slice(0, -5)] = `data:image/webp;base64,${b64(join(dossier, "captures/interface", f))}`;
  const html = `<!doctype html>
<html lang="fr">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${TITRES[jeu]}</title>
<style>
${[...COMMUNES, ...PROPRES[jeu]].join("\n")}
${readFileSync(join(ICI, "socle.css"), "utf8")}
</style>
<body></body>
<script>
const IMG = ${JSON.stringify(images)};
${readFileSync(join(ICI, "socle.js"), "utf8")}
${readFileSync(join(dossier, "outil/interface.ecrans.js"), "utf8")}
</script>
`;
  const sortie = join(dossier, "interface-moderne.html");
  writeFileSync(sortie, html);
  console.log(`écrit ${sortie} (${(Buffer.byteLength(html) / 1024 / 1024).toFixed(2)} Mo)`);
}
