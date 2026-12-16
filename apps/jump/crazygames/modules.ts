import { dirname, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { Plugin } from "vite";

// Lot CG0 — les modules de Du Jour que le build CrazyGames remplace (par un module neutre de `crazygames/remplacements/`, de même interface). Un module n'est remplacé que dans ce build ; le module
// est reconnu par son **chemin dans le dépôt** (deux modules peuvent porter le même nom).
const ICI = dirname(fileURLToPath(import.meta.url));
const DEPOT = resolve(ICI, "../../..");
/** chemin du module dans le dépôt → fichier de remplacement (dans `remplacements/`). */
export const REMPLACEMENTS: Record<string, string> = {
  "apps/jump/src/interrupteurInit.ts": "interrupteurInit.ts",
  "apps/jump/src/profilLien.ts": "profilLien.ts",
  "apps/jump/src/messageEnDirect.ts": "messageEnDirect.ts",
  "apps/jump/src/versionJeu.ts": "versionJeu.ts",
  "apps/jump/src/retrouverJeu.ts": "retrouverJeu.ts",
  "apps/jump/src/retoursJeu.ts": "retoursJeu.ts",
  "apps/jump/src/classementAmis.ts": "classementAmis.ts",
  "apps/jump/src/semaine.ts": "semaine.ts",
  "apps/jump/src/gallery.ts": "gallery.ts",
  "packages/ui/src/liensCommunauteJeu.ts": "liensCommunauteJeu.ts",
  "packages/ui/src/mentions.ts": "mentions.ts",
  "packages/profile/src/jeuSuivant.ts": "jeuSuivant.ts",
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
