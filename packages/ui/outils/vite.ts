import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { Plugin } from "vite";
import { valeurJeton, type NomJeton } from "../src/jetons";
import type { Catalogue } from "../src/i18n";

// Outils de construction (Vite) pour les applications qui passent au socle (lot I1 : le portail ; lots I4, I5 : les jeux). Côté Node seulement.
//
// `pagesDuSocle({ catalogue, prechargees })` :
//   - **pré-remplit les textes du HTML** depuis le catalogue français (langue par défaut, avant tout script) : un élément `data-t="cle"` reçoit
//     le texte de la clé, un attribut `data-t-<attr>="cle"` (ex. `data-t-content`) remplit l'attribut `<attr>`. Le HTML source ne contient donc
//     aucune chaîne d'interface (test des chaînes en dur), et la page reste lisible sans JavaScript ;
//   - **pose les couleurs des jetons** dans le HTML (`data-jeton-<attr>="dj-creme"` → `<attr>="#EDE3CF"` : `theme-color`) et l'icône de
//     l'onglet (`<link rel="icon" data-icone-du-jour>`), sans couleur écrite en dur ;
//   - **précharge les polices** demandées (`prechargees` : noms de fichiers woff2 sans extension, ex. `archivo-black-latin-400-normal`) dans
//     les pages qui les déclarent (`data-precharge-polices` sur `<html>`), avec leur nom à empreinte.
// Une clé ou un jeton inconnu arrête la construction.
//
// Lot UI1 : une page dont le `<body>` active la variante douce (`data-dj-doux`) reçoit en plus, dans <head>, le script d'ambiance (`src/ambianceJeu.js`, émis comme fichier du site) ; sauf dans la
// construction CrazyGames (`vite.crazygames.config.ts`), toujours claire. Une page sans l'attribut ne change pas d'un octet.

const ECHAPPE: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
const echappe = (s: string) => s.replace(/[&<>"]/g, (c) => ECHAPPE[c]!);

function texteDe(catalogue: Catalogue, cle: string): string {
  const v = catalogue[cle];
  if (v === undefined) throw new Error(`clé de traduction inconnue dans le HTML : ${cle}`);
  return typeof v === "string" ? v : v.other;
}

/** L'icône de l'onglet : une cartouche encre à l'étiquette terre cuite (couleurs des jetons). */
export function iconeDuJour(): string {
  const svg =
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'><rect width='16' height='16' rx='3' fill='${valeurJeton("dj-encre")}'/>` +
    `<rect x='3' y='5' width='10' height='8' rx='1' fill='${valeurJeton("dj-terre")}'/><rect x='5' y='2' width='6' height='2' fill='${valeurJeton("dj-creme")}'/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

/** Remplit les `data-t`, `data-t-<attr>`, `data-jeton-<attr>` et l'icône d'une page HTML (pur, testé). */
export function remplirHtml(html: string, catalogue: Catalogue): string {
  return html
    .replace(/(<([a-z][a-z0-9-]*)\b[^>]*\sdata-t="([^"]+)"[^>]*>)\s*(<\/\2>)/g, (_, ouvre: string, _tag, cle: string, ferme: string) => `${ouvre}${echappe(texteDe(catalogue, cle))}${ferme}`)
    .replace(/\sdata-t-([a-z-]+)="([^"]+)"/g, (_, attr: string, cle: string) => ` ${attr}="${echappe(texteDe(catalogue, cle))}"`)
    .replace(/\sdata-jeton-([a-z-]+)="([^"]+)"/g, (_, attr: string, nom: string) => ` ${attr}="${valeurJeton(nom as NomJeton)}"`)
    .replace(/<link rel="icon" data-icone-du-jour\s*\/?>/g, `<link rel="icon" href="${iconeDuJour()}" />`);
}

/**
 * `absolues` (lot I4) : les polices sont servies par un chemin absolu (`/assets/<nom>.woff2`, le même pour toutes les applications du site : un joueur qui
 * vient du portail les a déjà en cache) ; le préchargement doit alors viser ce même chemin.
 */
const ACTIVATION = /<body\b[^>]*\sdata-dj-doux="[^"]+"/;
const SOURCE_AMBIANCE = fileURLToPath(new URL("../src/ambianceJeu.js", import.meta.url));

/** Le script d'ambiance servi : sans commentaires ni retrait, comme celui du portail. */
export function scriptAmbiance(): string {
  return readFileSync(SOURCE_AMBIANCE, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*\n/gm, "").replace(/^\s+/gm, "");
}

/** Pose la balise du script au début de <head> (avant les feuilles et le module du jeu) si la page active la variante (pur, testé). `adresse` : celle du fichier émis. */
export function ajouterAmbiance(html: string, adresse: string): string {
  if (!ACTIVATION.test(html)) return html;
  return html.replace(/<meta charset="UTF-8"\s*\/?>/i, (m) => `${m}\n    <script src="${adresse}"></script>`);
}

export function pagesDuSocle(o: { catalogue: Catalogue; prechargees?: readonly string[]; absolues?: boolean }): Plugin {
  let construction = true;
  let claireSeulement = false;
  let racineDuJeu = "";
  const fichierAmbiance = () => `assets/ambiance-${createHash("sha256").update(scriptAmbiance()).digest("base64url").slice(0, 8)}.js`;
  return {
    name: "cdj-pages-du-socle",
    configResolved(c) {
      construction = c.command === "build";
      claireSeulement = /crazygames/.test(c.configFile ?? "");
      racineDuJeu = c.root;
    },
    buildStart() {
      const index = join(racineDuJeu, "index.html");
      if (construction && !claireSeulement && existsSync(index) && ACTIVATION.test(readFileSync(index, "utf8"))) this.emitFile({ type: "asset", fileName: fichierAmbiance(), source: scriptAmbiance() });
    },
    // Lot K5 : **la peau d'identité du jeu construit** — `@cdj/ui/identite-du-jeu.css` (importée par l'accueil du kit) désigne `packages/ui/src/identites/<dossier de l'application>.generated.css` (la face de sa police et le motif de son
    // étiquette, tirés de sa fiche par `npm run fiches`), ou `aucune.css` pour une application qui n'en a pas : chaque jeu ne charge que la sienne. Un alias, pas un `resolveId` : l'`@import` d'une feuille ne passe que par les alias.
    config(c) {
      const racine = resolve(c.root ?? process.cwd());
      const identites = join(dirname(fileURLToPath(import.meta.url)), "../src/identites");
      const fichier = join(identites, `${basename(racine)}.generated.css`);
      return { resolve: { alias: [{ find: /^@cdj\/ui\/identite-du-jeu\.css$/, replacement: existsSync(fichier) ? fichier : join(identites, "aucune.css") }] } };
    },
    transformIndexHtml: {
      order: "post",
      handler(html, ctx) {
        let out = remplirHtml(html, o.catalogue);
        if (!claireSeulement) out = ajouterAmbiance(out, construction ? `${"../".repeat(ctx.path.split("/").length - 2) || "./"}${fichierAmbiance()}` : `/@fs/${SOURCE_AMBIANCE.replace(/^\//, "")}`);
        if (/<html[^>]*\sdata-precharge-polices/.test(out)) {
          const liens: string[] = [];
          for (const nom of o.prechargees ?? []) {
            const asset = Object.values(ctx.bundle ?? {}).find((f) => f.type === "asset" && f.names.some((n) => n === `${nom}.woff2`));
            if (!ctx.bundle) continue; // serveur de développement : rien à précharger
            if (!asset) throw new Error(`police à précharger absente de la construction : ${nom}`);
            // Chemin relatif à la page (base « ./ ») : la profondeur de la page dans dist/.
            const profondeur = ctx.path.split("/").length - 2;
            const prefixe = o.absolues ? "/" : "../".repeat(profondeur) || "./";
            liens.push(`<link rel="preload" as="font" type="font/woff2" crossorigin href="${prefixe}${asset.fileName}" />`);
          }
          out = out.replace(/\sdata-precharge-polices/, "").replace("</title>", `</title>\n    ${liens.join("\n    ")}`);
        }
        return out;
      },
    },
  };
}
