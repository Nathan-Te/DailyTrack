import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig, type Plugin } from "vite";
import { CATALOGUE_COMMUN } from "../../packages/ui/src/catalogue";
import { AMBIANCES } from "../../packages/ui/src/ambiances";
import { pagesDuSocle } from "../../packages/ui/outils/vite";
import { CATALOGUE_PORTAIL } from "./src/catalogue";
import { CATALOGUE_PAGES } from "./src/cataloguePages";
import { CATALOGUE_APERCU } from "./src/catalogueApercu";
import { CATALOGUE_VITRINE } from "./src/catalogueVitrine";

// Lot R4 (plateforme) : le portail, construit sans `package.json` (le dossier n'est pas un espace de travail npm) par
// `vite build -c apps/portail/vite.config.ts` → `dist/` : la page d'accueil (racine de playdujour.com) et, depuis le lot R5, la page
// « Mentions légales et confidentialité » (`/mentions-legales/`). `scripts/site.mjs` le lance et assemble le site (portail, /track/, /jump/).
// Lot I1 : le portail passe au socle `@cdj/ui` (résolu par l'espace de travail npm de packages/ui, comme @cdj/core) ; textes du HTML
// pré-remplis depuis le catalogue français, Archivo Black et Archivo 400 préchargées ; la vitrine des composants (`/ui/`) est construite
// sauf quand `PORTAIL_VITRINE=0` (la production : `node scripts/site.mjs site --production`).
const vitrine = process.env.PORTAIL_VITRINE !== "0";
// Lot K4f : **un jeu témoin n'est jamais en production** : le portail de la production (`PORTAIL_TEMOINS=0`, `node scripts/site.mjs site --production`) et la mesure de son budget ne l'embarquent pas — ils lisent les variantes
// de production des fichiers générés (`npm run fiches` : `portail.production.json`, `fiches.production.generated.ts`, `jeux.production.generated.css`), écrites sans les témoins. La recette, les aperçus et le développement les gardent.
const sansTemoins = process.env.PORTAIL_TEMOINS === "0";
const ALIAS_PRODUCTION = sansTemoins
  ? [
      { find: /^(.*\/projections\/portail)\.json$/, replacement: "$1.production.json" },
      { find: /^(.*\/(?:fiches|jeux))\.generated(\.css)?$/, replacement: "$1.production.generated$2" },
    ]
  : [];

/**
 * Lot K4f : en production, les textes d'un jeu témoin (`jeu.<id>.nom`, `portail.<id>.accroche` ; lot K7 : les noms des thèmes sont dans la projection du portail, déjà écrite sans les témoins) quittent les catalogues du portail et du socle : une clé par ligne, retirée à la lecture
 * des fichiers (`config/jeux/projections/ci.json` dit quels jeux sont des témoins). Sans effet hors production (`sansTemoins`).
 */
function sansCataloguesDesTemoins(): Plugin {
  const ids = (JSON.parse(readFileSync(resolve(import.meta.dirname, "../../config/jeux/projections/ci.json"), "utf8")) as { jeux: { id: string; temoin?: boolean }[] }).jeux.filter((j) => j.temoin).map((j) => j.id);
  const ligne = new RegExp(String.raw`^[ \t]*"(?:jeu|portail)\.(?:theme\.)?(?:${ids.join("|")})\.[^"]*":.*\n`, "gm");
  return {
    name: "cdj-sans-catalogues-des-temoins",
    enforce: "pre",
    transform: (code, id) => (ids.length > 0 && /\/(?:apps\/portail\/src\/catalogue|packages\/ui\/src\/catalogue(?:\.en)?)\.ts$/.test(id) ? code.replace(ligne, "") : null),
  };
}

/**
 * Lot I6 : la page 404 est servie par Firebase Hosting à n'importe quelle profondeur (`/a/b/c`) : ses ressources sont demandées par un chemin
 * ABSOLU (`/assets/…`, la racine du site), jamais relatif à la page. Le reste du portail garde `base: "./"`.
 */
function introuvableAbsolue(): Plugin {
  return {
    name: "cdj-404-absolue",
    transformIndexHtml: {
      order: "post",
      handler: (html, ctx) => {
        if (ctx.path === "/404.html") return html.replace(/(href|src)="\.\/assets\//g, '$1="/assets/');
        // Lot C1, partie C : la page d'un groupe (`/groupe/<nom>`) est servie par Hosting à toute adresse de ce dossier (réécriture) : ses ressources aussi sont absolues.
        if (ctx.path === "/groupe/index.html") return html.replace(/(href|src)="\.\.\/assets\//g, '$1="/assets/');
        return html;
      },
    },
  };
}

/**
 * Lot U7 : les deux ambiances. Chaque page des joueurs (`<meta name="theme-color" data-ambiance-content>`) reçoit la couleur claire et, juste après, le script de `src/ambiance.js` émis comme fichier du site
 * (classique, dans <head>, bloquant : aucun éclair de la mauvaise ambiance ; ni script ni style en ligne). La page d'administration n'a pas la marque : elle reste claire.
 */
function ambiances(): Plugin {
  const source = resolve(import.meta.dirname, "src/ambiance.js");
  // Servi sans ses commentaires ni son retrait (le fichier n'a aucune chaîne qui les imite) : il compte dans `portail.premier`.
  const code = () => readFileSync(source, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*\n/gm, "").replace(/^\s+/gm, "");
  const nom = () => `assets/ambiance-${createHash("sha256").update(code()).digest("base64url").slice(0, 8)}.js`;
  let construction = true;
  return {
    name: "cdj-ambiances",
    configResolved: (c) => void (construction = c.command === "build"),
    buildStart() {
      if (construction) this.emitFile({ type: "asset", fileName: nom(), source: code() });
    },
    transformIndexHtml: {
      order: "post",
      handler: (html, ctx) => {
        if (!html.includes("data-ambiance-content")) return html;
        // La page 404 et celle d'un groupe sont servies à toute profondeur : chemin absolu (comme leurs autres ressources).
        const profondeur = ctx.path.split("/").length - 2;
        const racine = ctx.path === "/404.html" || ctx.path === "/groupe/index.html" ? "/" : profondeur > 0 ? "../".repeat(profondeur) : "./";
        const adresse = construction ? `${racine}${nom()}` : "/src/ambiance.js";
        return html.replace(/<meta name="theme-color" data-ambiance-content\s*\/>/, `<meta name="theme-color" content="${AMBIANCES.claire["dj-fond"]}" />\n    <script src="${adresse}"></script>`);
      },
    },
  };
}

export default defineConfig({
  root: import.meta.dirname,
  base: "./",
  resolve: { alias: ALIAS_PRODUCTION },
  // Lot I2 : le lien de démonstration `/?demo=joueur` n'existe que là où la vitrine existe (recette et aperçus) : la construction de production
  // ne contient ni le chemin, ni l'identifiant, ni ses textes (code mort retiré par la construction ; test construction.test.ts).
  define: { __PORTAIL_DEMO__: JSON.stringify(vitrine) },
  plugins: [
    ...(sansTemoins ? [sansCataloguesDesTemoins()] : []),
    pagesDuSocle({
      catalogue: { ...CATALOGUE_COMMUN.fr, ...CATALOGUE_PORTAIL.fr, ...CATALOGUE_PAGES.fr, ...CATALOGUE_VITRINE.fr, ...CATALOGUE_APERCU.fr },
      prechargees: ["archivo-black-latin-400-normal", "archivo-latin-400-normal"],
    }),
    introuvableAbsolue(),
    ambiances(),
  ],
  build: {
    target: "es2022",
    outDir: "dist",
    emptyOutDir: true,
    rollupOptions: {
      input: {
        index: resolve(import.meta.dirname, "index.html"),
        mentions: resolve(import.meta.dirname, "mentions-legales/index.html"),
        // Lot I6 : les mentions en anglais (la française fait foi).
        legal: resolve(import.meta.dirname, "legal/index.html"),
        // Lot I6 : la page 404 (`dist/404.html`, servie par Hosting pour toute adresse inconnue).
        introuvable: resolve(import.meta.dirname, "404.html"),
        profil: resolve(import.meta.dirname, "profil/index.html"),
        // Lot N1 : le panneau d'administration (`/admin/`), page privée en français, hors des catalogues des joueurs.
        admin: resolve(import.meta.dirname, "admin/index.html"),
        classement: resolve(import.meta.dirname, "classement/index.html"),
        // Lot N2 : les nouveautés (`/nouveautes/`), ce qui change dans Du Jour, Track et Jump.
        nouveautes: resolve(import.meta.dirname, "nouveautes/index.html"),
        // Lot F2 : « Mes amis » (`/amis/`) et l'accueil d'un lien d'invitation.
        amis: resolve(import.meta.dirname, "amis/index.html"),
        // Lot C1 : « Mes messages » (`/messages/`), les réponses de l'éditeur.
        messages: resolve(import.meta.dirname, "messages/index.html"),
        // Lot C1, partie C : la page d'un groupe (`/groupe/<nom>`).
        groupe: resolve(import.meta.dirname, "groupe/index.html"),
        ...(vitrine ? { vitrine: resolve(import.meta.dirname, "ui/index.html") } : {}),
      },
    },
  },
});
