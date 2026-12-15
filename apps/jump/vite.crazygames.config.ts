import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig, type Plugin } from "vite";
import { nomDeMorceauCampagne } from "./src/campagne/campagneChunks.ts";
import { pagesDuSocle } from "../../packages/ui/outils/vite";
import { musiqueDuBuild } from "./crazygames/musique";
import { CATALOGUE_APERCU } from "./src/catalogue.apercu";
import { CATALOGUE_COMMUN } from "../../packages/ui/src/catalogue";
import { en as accueilEn } from "./src/catalogue.accueil.en";
import { en as arriveeEn } from "./src/catalogue.arrivee.en";
import { en as baseEn } from "./src/catalogue.base.en";
import { en as partieEn } from "./src/catalogue.partie.en";
import { en as reglagesEn } from "./src/catalogue.reglages.en";
import { enPlages } from "./src/plagesJours";
import { JUMP_GENERATOR_SAC } from "../../packages/jump-sim/src/versionSac";
import { neutraliserLesCatalogues, neutraliserObjet, renommer, renommerLesTraces } from "./crazygames/neutraliser";
import { modulesCrazyGames } from "./crazygames/modules";
import { retouchesDeSource } from "./crazygames/retouches";
import { titreDeLAccueil } from "./crazygames/titre";

// Lot CG0 (plateforme) — la construction de Daily Jump pour CrazyGames : `npm run crazygames -- jump` (`scripts/crazygames.mjs`). **Une configuration à part : la configuration de Du Jour
// (`vite.config.ts`) et le code du jeu ne bougent pas, le build de Du Jour garde ses octets.** Ici : une seule page, des chemins relatifs, aucune des pages de Du Jour (`admin/`, `verify.html`, `outils/`,
// `demo/`), les catalogues et modules qui nomment Du Jour neutralisés ou remplacés (`crazygames/`), le code du SDK de CrazyGames (`crazygames/entree.ts`) en tête.
// Règles : docs/regles/racine/crazygames.md. L'adresse du serveur (`VITE_API_URL`) et `VITE_PRODUCTION=1` sont posées par `scripts/crazygames.mjs`.
const racine = fileURLToPath(new URL(".", import.meta.url));

function niveauxFiges(): string[] {
  try {
    return readdirSync(join(racine, "public/levels")).map((f) => /^(\d{4}-\d{2}-\d{2})\.json$/.exec(f)?.[1]).filter((d): d is string => d !== undefined).sort();
  } catch {
    return [];
  }
}
function niveauxFigesAnciens(): string[] {
  const out: string[] = [];
  for (const d of niveauxFiges()) {
    const g = (JSON.parse(readFileSync(join(racine, `public/levels/${d}.json`), "utf8")) as { generatorVersion?: unknown }).generatorVersion;
    if (typeof g === "number" && g < JUMP_GENERATOR_SAC) out.push(d);
  }
  return out;
}

/** Le fil du générateur est une entrée de la même construction (comme `vite.config.ts`). */
function filDuGenerateur(): Plugin {
  const VIRTUEL = "virtual:jump-fil-generateur";
  return {
    name: "jump-fil-generateur",
    resolveId: (id) => (id === VIRTUEL ? `\0${VIRTUEL}` : null),
    load(id) {
      if (id !== `\0${VIRTUEL}`) return null;
      const ref = this.emitFile({ type: "chunk", id: fileURLToPath(new URL("./src/dailyWorker.ts", import.meta.url)), name: "dailyWorker" });
      return `export default import.meta.ROLLUP_FILE_URL_${ref};`;
    },
  };
}

/** Le HTML : aucune balise de partage, d'application ou de manifeste (elles portent l'adresse et le nom du site de Du Jour), `lang` posé par le SDK au démarrage. */
function pageSansPartage(): Plugin {
  return {
    name: "cg-page-sans-partage",
    transformIndexHtml: {
      order: "pre",
      handler: (html) =>
        html
          .replace(/<meta property="og:[^>]*>\s*(<!--[^>]*-->)?\s*/g, "")
          .replace(/<meta name="twitter:[^>]*>\s*(<!--[^>]*-->)?\s*/g, "")
          .replace(/<link rel="(apple-touch-icon|manifest)"[^>]*>\s*/g, "")
          .replace(/<meta name="apple-mobile-web-app-title"[^>]*>\s*/g, "")
          .replace(/<meta name="(mobile-web-app-capable|apple-mobile-web-app-capable|apple-mobile-web-app-status-bar-style)"[^>]*>\s*(<!--[^>]*-->)?\s*/g, "")
          .replace(/<html lang="fr"/, '<html lang="en"')
          .replace(/<script type="module" src="\/src\/boot\.ts"><\/script>/, `<script src="https://sdk.crazygames.com/crazygames-sdk-v3.js"></script>\n    <script type="module" src="/crazygames/entree.ts"></script>`), // le SDK dans la page, comme la documentation de CrazyGames le demande (son outil de test le détecte ainsi) ; `ouvrirSdk` le trouve déjà là
    },
  };
}

/** Le HTML pré-rempli (après `pagesDuSocle`) : les mêmes renommages. */
function pageRenommee(): Plugin {
  return {
    name: "cg-page-renommee",
    transformIndexHtml: {
      order: "post",
      handler: (html) => renommer(html),
    },
  };
}

/** Les niveaux figés copiés dans le build **sans la preuve de l'auteur** (comme la production de Du Jour : `productionSansPreuve`) ; `outils/` et `demo/` ne sont pas copiés. */
function niveauxSansPreuve(): Plugin {
  let sortie = "";
  return {
    name: "cg-niveaux-sans-preuve",
    apply: "build",
    configResolved: (c) => void (sortie = resolve(c.root, c.build.outDir)),
    closeBundle() {
      const source = join(racine, "public/levels");
      if (!existsSync(source)) return;
      const dossier = join(sortie, "levels");
      mkdirSync(dossier, { recursive: true });
      for (const f of readdirSync(source).filter((n) => /^\d{4}-\d{2}-\d{2}\.json$/.test(n))) {
        const { preuve: _preuve, ...publie } = JSON.parse(readFileSync(join(source, f), "utf8")) as Record<string, unknown>;
        writeFileSync(join(dossier, f), `${JSON.stringify(publie)}\n`);
      }
    },
  };
}

export default defineConfig({
  root: racine,
  base: "./",
  publicDir: false,
  plugins: [
    retouchesDeSource(),
    neutraliserLesCatalogues(),
    renommerLesTraces(),
    titreDeLAccueil(),
    modulesCrazyGames(),
    filDuGenerateur(),
    ...musiqueDuBuild(),
    pageSansPartage(),
    pageRenommee(),
    niveauxSansPreuve(),
    pagesDuSocle({ catalogue: neutraliserObjet({ ...CATALOGUE_COMMUN.en, ...baseEn, ...partieEn, ...accueilEn, ...arriveeEn, ...reglagesEn, ...CATALOGUE_APERCU.en }), prechargees: ["lilita-one-latin-400-normal", "archivo-latin-400-normal"], absolues: false }),
  ],
  // Lot JCG4 : le build CrazyGames tombe directement dans le tutoriel d'arrivée (jusqu'à ce qu'il soit fait ou passé : `settings.tutoriel`) ; Du Jour ne pose pas cette option.
  define: { "import.meta.env.VITE_TUTORIEL_AU_LANCEMENT": JSON.stringify("1"), "import.meta.env.VITE_MENU_PRINCIPAL": JSON.stringify("1"), __JUMP_FROZEN_DAYS__: JSON.stringify(enPlages(niveauxFiges())), __JUMP_FROZEN_OLD_DAYS__: JSON.stringify(enPlages(niveauxFigesAnciens())) },
  build: {
    target: "es2022",
    outDir: "dist-crazygames",
    emptyOutDir: true,
    modulePreload: { polyfill: false },
    rollupOptions: {
      input: { main: "index.html" },
      output: {
        manualChunks: (id: string) => (id.includes("node_modules/three/") ? "three" : undefined),
        // Des noms de fichiers **en minuscules** et sans casse ambiguë (hachage hexadécimal) : le portail CrazyGames range les fichiers d'un zip sur son stockage, et un nom à majuscules est le premier suspect d'un « 404 ».
        hashCharacters: "hex",
        entryFileNames: (i: { name: string }) => `assets/${i.name.toLowerCase()}-[hash].js`,
        chunkFileNames: (i: { name: string; facadeModuleId?: string | null }) => `assets/${(nomDeMorceauCampagne(i) ?? i.name).toLowerCase()}-[hash].js`, // lot JCG6 : la campagne, à la demande, en morceaux `course-campagne-…`
        assetFileNames: (i: { names?: string[]; name?: string }) => {
          const nom = (i.names?.[0] ?? i.name ?? "fichier").toLowerCase();
          const m = /^(.*?)(\.[^.]+)?$/.exec(nom)!;
          return `assets/${m[1]}-[hash]${m[2] ?? ""}`;
        },
      },
    },
    chunkSizeWarningLimit: 600,
  },
});
