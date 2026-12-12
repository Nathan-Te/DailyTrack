import { dirname, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { Plugin } from "vite";

// Lot TCG7 — les modules de Du Jour que le build CrazyGames de Daily Track remplace (par un module neutre de `crazygames/remplacements/`, de même interface). Un module n'est remplacé que dans ce build ; il est
// reconnu par son **chemin dans le dépôt** (deux modules peuvent porter le même nom).
const ICI = dirname(fileURLToPath(import.meta.url));
const DEPOT = resolve(ICI, "../../..");
/** chemin du module dans le dépôt → fichier de remplacement (dans `remplacements/`). */
export const REMPLACEMENTS: Record<string, string> = {
  "apps/web/src/interrupteurInit.ts": "interrupteurInit.ts",
  "apps/web/src/profilLien.ts": "profilLien.ts",
  "apps/web/src/profileSync.ts": "profileSync.ts",
  "apps/web/src/versionJeu.ts": "versionJeu.ts",
  "apps/web/src/retrouverJeu.ts": "retrouverJeu.ts",
  "apps/web/src/retoursLien.ts": "retoursLien.ts",
  "apps/web/src/amisClassement.ts": "amisClassement.ts",
  "apps/web/src/annonceUi.ts": "annonceUi.ts",
  "apps/web/src/jeuSuivant.ts": "jeuSuivant.ts",
  "packages/ui/src/liensCommunauteJeu.ts": "liensCommunauteJeu.ts",
  "packages/ui/src/mentions.ts": "mentions.ts",
  "packages/profile/src/jeuSuivant.ts": "jeuSuivantProfil.ts",
};

export function modulesCrazyGames(): Plugin {
  return {
    name: "cg-modules",
    enforce: "pre",
    async resolveId(source, importer, options) {
      if (!importer || importer.includes("/crazygames/") || !(source.startsWith(".") || source.startsWith("@cdj/"))) return null;
      const r = await this.resolve(source, importer, { ...options, skipSelf: true });
      if (!r) return null;
      const fichier = REMPLACEMENTS[relative(DEPOT, r.id.split("?")[0]!).replace(/\\/g, "/")];
      return fichier ? resolve(ICI, "remplacements", fichier) : null;
    },
  };
}
