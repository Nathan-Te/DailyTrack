// Assemble la maquette autonome « Le menu et la campagne de Daily Jump » (lot MQ1) : `node docs/jump/maquettes/outil/assembler.mjs`.
// Source : `outil/menu.src.html`. Sortie : `menu-et-campagne.html`, un seul fichier (images, polices et script embarqués : il s'ouvre d'un double-clic, sans réseau).
// Notations de la source (comme les maquettes de Track) :
//   @@police:<fichier>@@  → la police de `packages/ui/polices/<fichier>.woff2` ;
//   @@img:<nom>@@         → `captures/<nom>.jpg` (captures du jeu, `outil/captures.mjs`) ;
//   {{English|Français}}  → <span data-en="…" data-fr="…">English</span> (la bascule de langue de la maquette).
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ICI = import.meta.dirname;
const RACINE = join(ICI, "../../../..");
const echapper = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const b64 = (chemin) => readFileSync(join(RACINE, chemin)).toString("base64");

let html = readFileSync(join(ICI, "menu.src.html"), "utf8");
html = html.replace(/@@police:([a-z0-9-]+)@@/g, (_, f) => `data:font/woff2;base64,${b64(`packages/ui/polices/${f}.woff2`)}`);
html = html.replace(/@@img:([a-z0-9-]+)@@/g, (_, n) => `data:image/jpeg;base64,${b64(`docs/jump/maquettes/captures/${n}.jpg`)}`);
html = html.replace(/\{\{([^{}|]*)\|([^{}|]*)\}\}/g, (_, a, b) => `<span data-en="${echapper(a)}" data-fr="${echapper(b)}">${a}</span>`);
const reste = html.match(/@@[a-z]+(:[^@]*)?@@|\{\{[^}]*\}\}/);
if (reste) throw new Error(`notation non remplacée : ${reste[0]}`);
const sortie = join(ICI, "../menu-et-campagne.html");
writeFileSync(sortie, html);
console.log(`écrit ${sortie} (${(Buffer.byteLength(html) / 1024 / 1024).toFixed(2)} Mo)`);
