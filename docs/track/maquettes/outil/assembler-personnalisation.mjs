// Assemble la maquette autonome « Du nouveau pour les voitures » (lot MQ2) : `node docs/track/maquettes/outil/assembler.mjs`.
// Source : `outil/personnalisation.src.html`. Sortie : `personnalisation.html`, un seul fichier (images, police, données et script embarqués : il s'ouvre d'un double-clic, sans réseau).
// Notations de la source (comme la maquette du lot TCG0) :
//   @@police:<fichier>@@  → la police de `packages/ui/polices/<fichier>.woff2` ;
//   @@img:<nom>@@         → `captures/<nom>.jpg` (captures du jeu, `outil/captures.mjs`) ; @@tcg0:<nom>@@ → `docs/crazygames/track/maquettes/captures/<nom>.jpg` (les vignettes des voitures) ;
//   @@donnees@@           → les vraies données de la campagne : noms des coupes et des circuits (catalogues du jeu), thèmes (fiche), temps des quatre fantômes (rapport du lot TCG4b) ;
//   {{English|Français}}  → <span data-en="…" data-fr="…">English</span> (la bascule de langue de la maquette).
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ICI = import.meta.dirname;
const RACINE = join(ICI, "../../../..");
const lire = (chemin) => readFileSync(join(RACINE, chemin), "utf8");
const echapper = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const b64 = (chemin) => readFileSync(join(RACINE, chemin)).toString("base64");

let html = readFileSync(join(ICI, "personnalisation.src.html"), "utf8");
html = html.replace(/@@police:([a-z0-9-]+)@@/g, (_, f) => `data:font/woff2;base64,${b64(`packages/ui/polices/${f}.woff2`)}`);
html = html.replace(/@@img:([a-z0-9-]+)@@/g, (_, n) => `data:image/jpeg;base64,${b64(`docs/track/maquettes/captures/${n}.jpg`)}`);
html = html.replace(/@@tcg0:([a-z0-9-]+)@@/g, (_, n) => `data:image/jpeg;base64,${b64(`docs/crazygames/track/maquettes/captures/${n}.jpg`)}`);
html = html.replace(/\{\{([^{}|]*)\|([^{}|]*)\}\}/g, (_, a, b) => `<span data-en="${echapper(a)}" data-fr="${echapper(b)}">${a}</span>`);
const reste = html.match(/@@[a-z]+(:[^@]*)?@@|\{\{[^}]*\}\}/);
if (reste) throw new Error(`notation non remplacée : ${reste[0]}`);
const sortie = join(ICI, "../personnalisation.html");
writeFileSync(sortie, html);
console.log(`écrit ${sortie} (${(Buffer.byteLength(html) / 1024 / 1024).toFixed(2)} Mo)`);
