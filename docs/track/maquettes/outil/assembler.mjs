// Assemble la maquette autonome « La campagne dans le menu » (lot MQ1) : `node docs/track/maquettes/outil/assembler.mjs`.
// Source : `outil/campagne.src.html`. Sortie : `campagne-dans-le-menu.html`, un seul fichier (images, police, données et script embarqués : il s'ouvre d'un double-clic, sans réseau).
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

function donnees() {
  const cat = (l) => lire(`apps/web/src/catalogue.course.campagne.${l}.ts`);
  const nom = (texte, cle) => new RegExp(`"${cle.replace(/\./g, "\\.")}": "([^"]*)"`).exec(texte)?.[1] ?? "?";
  const en = cat("en"), fr = cat("fr");
  const fiche = JSON.parse(lire("config/jeux/track.json"));
  const temps = {};
  for (const l of lire("docs/track/campagne-fantomes-rapport.md").split("\n")) {
    const m = /^\| (\d-\d) \| (\w+) \| \d+ \| (\d+) \| (\d+) \| (\d+) \| (\d+) \|/.exec(l);
    if (m) temps[m[1]] = { theme: m[2], med: [m[3], m[4], m[5], m[6]].map(Number) };
  }
  return Array.from({ length: 8 }, (_, i) => {
    const c = i + 1, theme = temps[`${c}-1`].theme;
    return {
      n: c, theme,
      nom: { en: nom(en, `campagne.coupe.nom.${c}`), fr: nom(fr, `campagne.coupe.nom.${c}`) },
      themeNom: { en: fiche.nomsThemes.en[theme], fr: fiche.nomsThemes.fr[theme] },
      circuits: Array.from({ length: 5 }, (_, j) => ({ id: `${c}-${j + 1}`, nom: { en: nom(en, `campagne.circuit.nom.${c}_${j + 1}`), fr: nom(fr, `campagne.circuit.nom.${c}_${j + 1}`) }, med: temps[`${c}-${j + 1}`].med })),
    };
  });
}

let html = readFileSync(join(ICI, "campagne.src.html"), "utf8");
html = html.replace(/@@police:([a-z0-9-]+)@@/g, (_, f) => `data:font/woff2;base64,${b64(`packages/ui/polices/${f}.woff2`)}`);
html = html.replace(/@@img:([a-z0-9-]+)@@/g, (_, n) => `data:image/jpeg;base64,${b64(`docs/track/maquettes/captures/${n}.jpg`)}`);
html = html.replace(/@@tcg0:([a-z0-9-]+)@@/g, (_, n) => `data:image/jpeg;base64,${b64(`docs/crazygames/track/maquettes/captures/${n}.jpg`)}`);
html = html.replace("@@donnees@@", () => JSON.stringify(donnees()));
html = html.replace(/\{\{([^{}|]*)\|([^{}|]*)\}\}/g, (_, a, b) => `<span data-en="${echapper(a)}" data-fr="${echapper(b)}">${a}</span>`);
const reste = html.match(/@@[a-z]+(:[^@]*)?@@|\{\{[^}]*\}\}/);
if (reste) throw new Error(`notation non remplacée : ${reste[0]}`);
const sortie = join(ICI, "../campagne-dans-le-menu.html");
writeFileSync(sortie, html);
console.log(`écrit ${sortie} (${(Buffer.byteLength(html) / 1024 / 1024).toFixed(2)} Mo)`);
