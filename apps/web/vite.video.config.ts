import { fileURLToPath } from "node:url";
import { defineConfig, type Plugin, type UserConfig } from "vite";
import base from "./vite.config";

// Lot TCG8 (plateforme et Track) — la construction des vidéos d'aperçu et des couvertures de Daily Track sur CrazyGames (`npm run crazygames:video -- track`, `scripts/crazygames-video.mjs`).
// **Hors production, jamais publiée** : la configuration du jeu (`vite.config.ts`) et son code ne bougent pas, aucun site (production, recette, aperçus) ni le zip CrazyGames ne contient le
// module de capture. Ici : la configuration du jeu telle quelle (sans `VITE_PRODUCTION`, donc `?voiture=` et `?campagne=` ouverts), la page du jeu seule, et le module de capture
// (`crazygames/video/capture.ts`, le paramètre `?capture`) chargé avant le jeu. Règles : docs/regles/racine/crazygames.md, « Les vidéos d'aperçu ».
if (process.env.VITE_PRODUCTION === "1") throw new Error("La construction vidéo est hors production : VITE_PRODUCTION=1 est refusé.");

function moduleDeCapture(): Plugin {
  return {
    name: "video-module-de-capture",
    transformIndexHtml: {
      order: "pre",
      handler(html) {
        const entree = '<script type="module" src="/src/main.ts"></script>';
        if (!html.includes(entree)) throw new Error("index.html : le point d'entrée du jeu (`/src/main.ts`) a changé, la construction vidéo ne sait plus où placer le module de capture.");
        return html.replace(entree, `<script type="module" src="/crazygames/video/capture.ts"></script>\n    ${entree}`);
      },
    },
  };
}

const b = base as UserConfig;
export default defineConfig({
  ...b,
  root: fileURLToPath(new URL(".", import.meta.url)),
  plugins: [moduleDeCapture(), ...(b.plugins ?? [])],
  build: {
    ...b.build,
    outDir: "dist-video",
    emptyOutDir: true,
    rollupOptions: { ...b.build?.rollupOptions, input: { main: "index.html" } },
  },
});
