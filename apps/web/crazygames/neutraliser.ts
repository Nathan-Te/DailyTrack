import type { Plugin } from "vite";
import { AJOUTS, ECRASEMENTS } from "./textes";

// Lot TCG7 (plateforme) — le build CrazyGames de Daily Track ne porte aucune trace de Du Jour (même mécanique que celui de Daily Jump : `apps/jump/crazygames/neutraliser.ts`, **recopiée** : les jeux ne
// s'importent jamais l'un l'autre). Ce plugin neutralise, **à la construction de ce build seulement**, les valeurs de catalogue qui nomment Du Jour, son portail, sa communauté ou ses mentions légales :
// la source des catalogues (celle de Du Jour) ne bouge pas. Les catalogues sont écrits à une clé par ligne (`"clé": "valeur",`). `SURCOUCHE` donne le texte de Daily Track aux clés qui s'affichent
// encore ; toute autre valeur qui porte une trace devient une chaîne vide (l'écran qui la montrait est retiré ou remplacé du même build : `crazygames/modules.ts`).
/** Le nom du site (sensible à la casse : « du jour » en minuscules est du français ordinaire, « Du Jour » est la marque) et ses adresses, services et pages (sans égard à la casse). */
const NOM_DU_SITE = /Du Jour|DU JOUR/;
const AUTRES_TRACES = /playdujour|discord|ko-?fi|mentions-legales|\/legal\/|mentions légales|legal notice|portail|portal/i;
/** Ce que le test « aucune trace » cherche (`test/crazygamesAucuneTrace.test.ts`, la même liste). */
export const TRACES = { test: (texte: string): boolean => NOM_DU_SITE.test(texte) || AUTRES_TRACES.test(texte) };

export const SURCOUCHE: Record<string, string> = {
  "marque.logo": "DAILY TRACK",
  "marque.nom": "Daily Track",
  "page.titre": "Daily Track",
  "apercu.titre": "Daily Track",
  "lignePartage.titre": "Daily Track #{numero}",
  "lignePartage.titreSansNumero": "Daily Track {date}",
};

/**
 * Le nom affiché dans le jeu est celui de la page CrazyGames, « Daily Track » (exigence du formulaire), dans les deux langues. **Les clés dont la valeur nomme le jeu** : « Track » devient
 * « Daily Track » et « TRACK » « DAILY TRACK » dans ces valeurs seulement. **« Track » est aussi le mot du circuit** (« Track of the Day », « Track 1-2 », « Track done! ») : ces clés-là ne nomment
 * pas le jeu, elles restent telles quelles (`CLES_MOT_CIRCUIT`, que le test du zip lit). Une clé de plus qui nomme le jeu s'ajoute ici ; une clé de plus qui dit « circuit » s'ajoute à l'autre liste.
 */
export const CLES_NOM_DU_JEU: ReadonlySet<string> = new Set([
  "jeu.track.nom",
  "jeu.track.titre",
  "accueil.aria",
  "pause.accueil",
  "arrivee.accueil",
  "salon.arrivee.accueil",
  "cadre.retourTrack",
  "page.description",
  "page.sansJs",
  "page.sansWebgl",
  "garage.aria",
  "apercu.image",
  "retours.page.track",
  "tactile.gyro.carte.attente",
  "commun.versionDebug",
]);

/** Les clés où « Track » est le mot du **circuit** (autorisé, comme « jump » l'est comme action dans Daily Jump). */
export const CLES_MOT_CIRCUIT: ReadonlySet<string> = new Set([
  "accueil.circuitDuJour",
  "accueil.medailles",
  "archives.themes",
  "campagne.circuit.aria",
  "campagne.arrivee.premier",
  "course.meta.jour",
  "course.meta.sansNumero",
  "course.sol.sled",
  "pause.info.circuit",
  "arrivee.circuit",
  "salon.circuit.indisponible",
  "couleur.orange", // « Orange Track » : le nom de la couleur de livrée
  "menu.titre.bas", // « DAILY » / « Track » : les deux lignes du titre du menu (`menu.titre.haut`)
]);

export function nommerLeJeu(valeur: string): string {
  return valeur.replace(/(?<!DAILY )\bTRACK\b/g, "DAILY TRACK").replace(/(?<!Daily )\bTrack\b/g, "Daily Track");
}

const LIGNE = /^(\s*"([^"]+)":\s*)(["'`])((?:\\.|(?!\3).)*)\3(,?\s*)$/;

export function neutraliserCatalogue(source: string, langue: "fr" | "en" = "fr"): string {
  const ecrase: Readonly<Record<string, string>> = ECRASEMENTS[langue];
  return source
    .split("\n")
    .map((l) => {
      const m = LIGNE.exec(l);
      if (!m) return l;
      // Un texte que CrazyGames dit autrement (un classement vide invite à faire le premier temps) : la valeur de `ECRASEMENTS`, quelle que soit celle de Du Jour.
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
      if (!/\/(packages\/ui\/src|apps\/web\/src)\/catalogue[^/]*\.ts$/.test(chemin)) return null;
      let sortie = neutraliserCatalogue(code, /\.en\.ts$/.test(chemin) ? "en" : "fr");
      // Les textes de Daily Track (connexion, confidentialité, sauvegarde) : ajoutés au catalogue de base du jeu, une ligne par clé, en tête de l'objet.
      const langue = /\/apps\/web\/src\/catalogue\.base\.(fr|en)\.ts$/.exec(chemin)?.[1] as "fr" | "en" | undefined;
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
  return Object.fromEntries(Object.entries(catalogue).map(([k, v]) => [k, TRACES.test(v) ? (SURCOUCHE[k] ?? "") : CLES_NOM_DU_JEU.has(k) ? nommerLeJeu(v) : v]));
}

/**
 * Les noms de Du Jour qui restent **dans le code** (identifiants, classes CSS, adresses d'API, listes de zones) : réécrits à la construction de ce build seulement, partout et de la même façon.
 * Les textes affichés, eux, passent par `neutraliserCatalogue`. Une réécriture n'est jamais ajoutée à un fichier de Du Jour : elle n'existe que dans cette construction.
 */
export const RENOMMAGES: readonly (readonly [RegExp, string])[] = [
  [/Circuit du Jour/g, "Daily Track"],
  [/DU JOUR/g, "DAILY TRACK"],
  [/Du Jour/g, "Daily Track"],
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
      if (!/\/(apps\/web|packages\/(ui|kit|profile|core|musique|visuels|sim|clock))\//.test(chemin)) return null;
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
