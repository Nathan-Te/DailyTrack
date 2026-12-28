import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { defineConfig, type Plugin } from "vite";
import { ajouterAmbiance, pagesDuSocle, scriptAmbiance } from "../../packages/ui/outils/vite";
import { CATALOGUE_COMMUN } from "../../packages/ui/src/catalogue";
import { glslResserre } from "./outils/glsl";
import { CATALOGUE_APERCU } from "./src/catalogue.apercu";
import { en as accueilEn } from "./src/catalogue.accueil.en";
import { en as baseEn } from "./src/catalogue.base.en";
import { en as courseEn } from "./src/catalogue.course.en";
import { en as reglagesEn } from "./src/catalogue.reglages.en";
import { en as salonEn } from "./src/catalogue.salon.en";
import { modulesCrazyGames } from "./crazygames/modules";
import { musiqueDuBuild } from "./crazygames/musique";
import { retouchesDeSource } from "./crazygames/retouches";
import { neutraliserLesCatalogues, neutraliserObjet, renommer, renommerLesTraces } from "./crazygames/neutraliser";

// Lot TCG7 (plateforme) — la construction de Daily Track pour CrazyGames : `npm run crazygames -- track` (`scripts/crazygames.mjs`). **Une configuration à part : la configuration de Du Jour (`vite.config.ts`) et
// le code du jeu ne bougent pas, le build de Du Jour garde ses octets.** Ici : une seule page, des chemins relatifs, aucune des pages de Du Jour (`admin/`, `verify.html`, `demo/`), les catalogues et modules
// qui nomment Du Jour neutralisés ou remplacés (`crazygames/`), le code du SDK de CrazyGames (`crazygames/entree.ts`) en tête, et **les options que les lots TCG3 à TCG6 ont préparées, allumées** :
// le tutoriel au lancement, la campagne, le menu principal et le Live Lobby avec ses robots. Règles : docs/regles/racine/crazygames.md. L'adresse du serveur (`VITE_API_URL`) et `VITE_PRODUCTION=1` sont posées
// par `scripts/crazygames.mjs`.
const racine = fileURLToPath(new URL(".", import.meta.url));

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
          .replace(/<script type="module" src="\/src\/main\.ts"><\/script>/, `<script src="https://sdk.crazygames.com/crazygames-sdk-v3.js"></script>\n    <script type="module" src="/crazygames/entree.ts"></script>`), // le SDK dans la page, comme la documentation de CrazyGames le demande (son outil de test le détecte ainsi) ; `ouvrirSdk` le trouve déjà là
    },
  };
}

/** Lot TR7 — l'ambiance claire ou nuit, **comme sur Du Jour** (le réglage de l'appareil) : `pagesDuSocle` ne la pose pas dans une construction CrazyGames ; Track la pose ici, avec son script (Jump n'est pas touché). */
function ambianceCommeDuJour(): Plugin {
  const fichier = `assets/ambiance-${createHash("sha256").update(scriptAmbiance()).digest("hex").slice(0, 8)}.js`;
  return {
    name: "cg-ambiance",
    buildStart() {
      this.emitFile({ type: "asset", fileName: fichier, source: scriptAmbiance() });
    },
    transformIndexHtml: { order: "post", handler: (html) => ajouterAmbiance(html, `./${fichier}`) },
  };
}

/** Le HTML pré-rempli (après `pagesDuSocle`) : les mêmes renommages. */
function pageRenommee(): Plugin {
  return {
    name: "cg-page-renommee",
    transformIndexHtml: {
      order: "post",
      handler: (html) => renommer(html.replace(/<!--[\s\S]*?-->/g, "")),
    },
  };
}

const OPTIONS = { VITE_TUTORIEL_AU_LANCEMENT: "1", VITE_CAMPAGNE: "1", VITE_MENU_PRINCIPAL: "1", VITE_SALON_ROBOTS: "1" } as const;

export default defineConfig({
  root: racine,
  base: "./",
  publicDir: false,
  plugins: [
    retouchesDeSource(),
    neutraliserLesCatalogues(),
    renommerLesTraces(),
    modulesCrazyGames(),
    glslResserre(),
    ...musiqueDuBuild(),
    pageSansPartage(),
    ambianceCommeDuJour(),
    pageRenommee(),
    pagesDuSocle({ catalogue: neutraliserObjet({ ...CATALOGUE_COMMUN.en, ...baseEn, ...accueilEn, ...courseEn, ...reglagesEn, ...salonEn, ...CATALOGUE_APERCU.en }), prechargees: ["barlow-condensed-latin-800-italic", "archivo-latin-400-normal"], absolues: false }),
  ],
  define: Object.fromEntries(Object.entries(OPTIONS).map(([k, v]) => [`import.meta.env.${k}`, JSON.stringify(v)])),
  // Les fils de travail (le circuit du jour, le Salon) ont leur propre sortie : mêmes noms en minuscules, même hachage hexadécimal.
  worker: {
    format: "es",
    rollupOptions: {
      output: {
        hashCharacters: "hex",
        entryFileNames: (i: { name: string }) => `assets/${i.name.toLowerCase()}-[hash].js`,
        chunkFileNames: (i: { name: string }) => `assets/${i.name.toLowerCase()}-[hash].js`,
      },
    },
  },
  build: {
    target: "es2022",
    outDir: "dist-crazygames",
    emptyOutDir: true,
    modulePreload: { polyfill: false },
    rollupOptions: {
      input: { main: "index.html" },
      output: {
        // Les mêmes morceaux que `vite.config.ts` (Three.js à part ; la voiture en un fichier, ses modèles à la demande).
        manualChunks(id: string) {
          if (id.includes("node_modules/three/examples/jsm/objects/Reflector")) return undefined;
          if (/node_modules\/three\/examples\/jsm\/(postprocessing|shaders)\//.test(id)) return undefined;
          if (id.includes("node_modules/three/")) return "three";
          if (/\/src\/(carMesh|voiture\/(?!modele[A-I]\b|modelesLot42\b|materiaux2\b|atelier\b|fantomes\b|synchro\b))/.test(id)) return "voiture";
          return undefined;
        },
        // Des noms de fichiers **en minuscules** et sans casse ambiguë (hachage hexadécimal) : le portail CrazyGames range les fichiers d'un zip sur son stockage, et un nom à majuscules est le premier suspect d'un « 404 ».
        hashCharacters: "hex",
        entryFileNames: (i: { name: string }) => `assets/${i.name.toLowerCase()}-[hash].js`,
        chunkFileNames: (i: { name: string }) => `assets/${i.name.toLowerCase()}-[hash].js`,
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
