import type { Plugin } from "vite";
import { AJOUTS, ECRASEMENTS } from "./textes";

// Lot CG0 (plateforme) — le build CrazyGames de Daily Jump ne porte aucune trace de Du Jour. Ce plugin neutralise, **à la construction de ce build seulement**,
// les valeurs de catalogue qui nomment Du Jour, son portail, sa communauté ou ses mentions légales : la source des catalogues (celle de Du Jour) ne bouge pas.
// Les catalogues sont écrits à une clé par ligne (`"clé": "valeur",`). `SURCOUCHE` donne le texte de Daily Jump aux clés qui s'affichent encore ; toute autre valeur
// qui porte une trace devient une chaîne vide (l'écran qui la montrait est retiré ou remplacé du même build : `crazygames/modules.ts`).
/** Ce que le test « aucune trace » cherche (`test/crazygamesAucuneTrace.test.ts`, la même liste). */
/** Le nom du site (sensible à la casse : « du jour » en minuscules est du français ordinaire, « Du Jour » est la marque) et ses adresses, services et pages (sans égard à la casse). */
const NOM_DU_SITE = /Du Jour|DU JOUR/;
const AUTRES_TRACES = /playdujour|discord|ko-?fi|mentions-legales|\/legal\/|mentions légales|legal notice|portail|portal/i;
export const TRACES = { test: (texte: string): boolean => NOM_DU_SITE.test(texte) || AUTRES_TRACES.test(texte) };

export const SURCOUCHE: Record<string, string> = {
  "marque.logo": "DAILY JUMP",
  "marque.nom": "Daily Jump",
  "page.titre": "Daily Jump",
  "apercu.titre": "Daily Jump",
  "lignePartage.titre": "Daily Jump #{numero}",
  "lignePartage.titreSansNumero": "Daily Jump {date}",
};

/**
 * Lot CG1b — les clés dont la valeur **nomme le jeu** : le nom affiché dans le jeu est celui de la page CrazyGames, « Daily Jump » (exigence du formulaire), dans les deux langues.
 * « Jump » devient « Daily Jump » et « JUMP » « DAILY JUMP » dans ces valeurs seulement. Les mots qui désignent l'action (`tactile.saut*`, `commandes.action.sauter`, `commandes.tactile.saut`)
 * n'y sont pas : le test du zip (`crazygamesAucuneTrace.test.ts`) refuse tout « Jump » seul qui n'est pas l'un d'eux, donc une clé de plus qui nomme le jeu s'ajoute ici.
 */
export const CLES_NOM_DU_JEU: ReadonlySet<string> = new Set([
  "jeu.jump.nom",
  "jeu.jump.titre",
  "accueil.aria",
  "accueil.serie.legende",
  "arrivee.accueil",
  "pause.accueil",
  "jour.titre",
  "hud.tourner",
  "cadre.retourJump",
  "page.description",
  "page.sansWebgl",
  "commun.versionDebug",
  "apercu.image",
  "retours.page.jump",
]);

export function nommerLeJeu(valeur: string): string {
  return valeur.replace(/\bJUMP\b/g, "DAILY JUMP").replace(/\bJump\b/g, "Daily Jump");
}

const LIGNE = /^(\s*"([^"]+)":\s*)(["'`])((?:\\.|(?!\3).)*)\3(,?\s*)$/;

export function neutraliserCatalogue(source: string, langue: "fr" | "en" | null = null): string {
  const ecrase: Readonly<Record<string, string>> = langue ? ECRASEMENTS[langue] : {};
  return source
    .split("\n")
    .map((l) => {
      const m = LIGNE.exec(l);
      if (!m) return l;
      // Un texte que CrazyGames dit autrement (classement vide, rappel des touches) : la valeur de `ECRASEMENTS`, quelle que soit celle de Du Jour.
      if (m[2]! in ecrase) return `${m[1]}${JSON.stringify(ecrase[m[2]!])}${m[5]}`;
      if (!TRACES.test(m[4]!)) return CLES_NOM_DU_JEU.has(m[2]!) ? `${m[1]}${m[3]}${nommerLeJeu(m[4]!)}${m[3]}${m[5]}` : l;
      const valeur = SURCOUCHE[m[2]!] ?? "";
      return `${m[1]}${m[3]}${valeur}${m[3]}${m[5]}`;
    })
    .join("\n");
}

export function neutraliserLesCatalogues(): Plugin {
  return {
    name: "cg-neutraliser-les-catalogues",
    enforce: "pre",
    transform(code, id) {
      const chemin = id.split("?")[0]!.replace(/\\/g, "/");
      if (!/\/(packages\/ui\/src|apps\/jump\/src)\/catalogue[^/]*\.ts$/.test(chemin)) return null;
      // Les catalogues de Jump sont un fichier par langue (`.fr.ts`, `.en.ts`) : les `ECRASEMENTS` n'y touchent que là (les catalogues du socle mêlent les deux langues dans un fichier).
      const dejump = /\/apps\/jump\/src\/catalogue\.[^/]*\.(fr|en)\.ts$/.exec(chemin)?.[1] as "fr" | "en" | undefined;
      let sortie = neutraliserCatalogue(code, dejump ?? null);
      // Les textes de Daily Jump (connexion, confidentialité) : ajoutés au catalogue de base du jeu, une ligne par clé, en tête de l'objet.
      const langue = /\/apps\/jump\/src\/catalogue\.base\.(fr|en)\.ts$/.exec(chemin)?.[1] as "fr" | "en" | undefined;
      if (langue) {
        const lignes = Object.entries(AJOUTS[langue]).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)},`).join("\n");
        sortie = sortie.replace(/(export const (?:fr|en)[^=]*= \{\n)/, `$1${lignes}\n`);
      }
      return { code: sortie, map: null };
    },
  };
}

/** Le même traitement pour un catalogue déjà chargé (le HTML pré-rempli par `pagesDuSocle` le lit côté Node). */
export function neutraliserObjet(catalogue: Record<string, string>): Record<string, string> {
  return Object.fromEntries(Object.entries(catalogue).map(([k, v]) => [k, k in ECRASEMENTS.en ? ECRASEMENTS.en[k]! : TRACES.test(v) ? (SURCOUCHE[k] ?? "") : CLES_NOM_DU_JEU.has(k) ? nommerLeJeu(v) : v]));
}

/**
 * Les noms de Du Jour qui restent **dans le code** (identifiants, classes CSS, adresses d'API, listes de zones) : réécrits à la construction de ce build seulement, partout et de la même façon
 * (les sources de `apps/jump`, `packages/*` : le jeu construit se référence lui-même, rien ne vient de l'extérieur). Les textes affichés, eux, passent par `neutraliserCatalogue`.
 * Une réécriture n'est jamais ajoutée à un fichier de Du Jour : elle n'existe que dans cette construction.
 */
export const RENOMMAGES: readonly (readonly [RegExp, string])[] = [
  [/Circuit du Jour/g, "Daily Jump"],
  [/DU JOUR/g, "DAILY JUMP"],
  [/Du Jour/g, "Daily Jump"],
  [/playdujour/gi, "cg-host"],
  [/mentions-legales/g, "cg-legal"],
  [/kofi/gi, "soutien"],
  [/discord/gi, "chat"],
  [/Portail/g, "Hub"],
  [/portail/g, "hub"],
];

export function renommer(source: string): string {
  return RENOMMAGES.reduce((s, [de, vers]) => s.replace(de, vers), source);
}

export function renommerLesTraces(): Plugin {
  return {
    name: "cg-renommer-les-traces",
    enforce: "pre",
    transform(code, id) {
      const chemin = id.split("?")[0]!.replace(/\\/g, "/");
      if (chemin.includes("/node_modules/") || !/\.(ts|css)$/.test(chemin)) return null;
      if (!/\/(apps\/jump|packages\/(ui|kit|profile|core|musique|visuels|jump-sim|clock))\//.test(chemin)) return null;
      const sortie = renommer(code);
      return sortie === code ? null : { code: sortie, map: null };
    },
    // Les feuilles importent d'autres feuilles (`@import`) hors de ce hook : la sortie est renommée de la même façon (mêmes noms de classes que le code).
    generateBundle(_options, bundle) {
      for (const f of Object.values(bundle)) {
        if (f.type === "asset" && f.fileName.endsWith(".css") && typeof f.source === "string") f.source = renommer(f.source);
      }
    },
  };
}
