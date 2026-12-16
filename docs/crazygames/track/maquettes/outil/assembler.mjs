// Assemble la maquette autonome de Daily Track (lot TCG0) : `node docs/crazygames/track/maquettes/outil/assembler.mjs`.
// Source : `outil/parcours.src.html`. Sortie : `daily-track-parcours.html`, un seul fichier (images, police et script embarqués : il s'ouvre
// d'un double-clic, sans réseau). Deux notations dans la source :
//   @@img:<nom>@@        → l'image `captures/<nom>.jpg` en `data:` (base64) ;
//   {{English|Français}} → <span data-en="…" data-fr="…">English</span> (la bascule de langue de la maquette).
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ICI = import.meta.dirname;
const RACINE = join(ICI, "../../../../..");
const echapper = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const police = (fichier) => readFileSync(join(RACINE, "packages/ui/polices", fichier)).toString("base64");

let html = readFileSync(join(ICI, "parcours.src.html"), "utf8");
html = html.replace(/@@police:([a-z0-9-]+)@@/g, (_, f) => `data:font/woff2;base64,${police(`${f}.woff2`)}`);
html = html.replace(/@@img:([a-z0-9-]+)@@/g, (_, nom) => `data:image/jpeg;base64,${readFileSync(join(ICI, "../captures", `${nom}.jpg`)).toString("base64")}`);
html = html.replace(/\{\{([^{}|]*)\|([^{}|]*)\}\}/g, (_, en, fr) => `<span data-en="${echapper(en)}" data-fr="${echapper(fr)}">${en}</span>`);
const reste = html.match(/@@[a-z]+:[^@]*@@|\{\{[^}]*\}\}/);
if (reste) throw new Error(`notation non remplacée : ${reste[0]}`);
const sortie = join(ICI, "../daily-track-parcours.html");
writeFileSync(sortie, html);
console.log(`écrit ${sortie} (${(Buffer.byteLength(html) / 1024 / 1024).toFixed(2)} Mo)`);
