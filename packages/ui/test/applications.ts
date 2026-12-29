import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Catalogue } from "../src/i18n";

// Les applications passées au socle (lot I1 : le portail et sa vitrine ; lots I4, I5 : ajouter Track et Jump ici, rien d'autre à changer).
// Les modules sont chargés par chemin calculé : ils n'entrent pas dans le projet TypeScript de packages/ui.
const ROOT = join(__dirname, "../../..");

/**
 * Lot K4e — **les jeux neufs sont lus des fiches** : tout jeu de `config/jeux/projections/jeu.json` autre que Track, Jump et Tower (qui ont leurs catalogues par zone, listés plus bas) a, par convention, un
 * catalogue `apps/<id>/src/catalogue.ts` qui exporte `CATALOGUE_<ID>` (fr + en), comme Tower. S'il existe, il est vérifié comme les autres (parité, chaînes en dur, clés jamais lues) ; avant que le jeu
 * n'ait son application, il n'y a rien à vérifier.
 */
const JEUX_LIVRES = ["track", "jump", "tower"];
const jeuxNeufs = (JSON.parse(readFileSync(join(ROOT, "config/jeux/projections/jeu.json"), "utf8")) as { jeux: { id: string }[] }).jeux
  .map((j) => j.id)
  .filter((id) => !JEUX_LIVRES.includes(id) && existsSync(join(ROOT, "apps", id, "src/catalogue.ts")));

/** Catalogues des applications (fichier, export) : leur parité est vérifiée par catalogues.test.ts. */
export const CATALOGUES: [nom: string, fichier: string, exporte: string][] = [
  ["apps/portail", "apps/portail/src/catalogue.ts", "CATALOGUE_PORTAIL"],
  ["apps/portail (pages)", "apps/portail/src/cataloguePages.ts", "CATALOGUE_PAGES"],
  ["apps/portail (vitrine)", "apps/portail/src/catalogueVitrine.ts", "CATALOGUE_VITRINE"],
  ["apps/portail (démonstration)", "apps/portail/src/catalogueDemo.ts", "CATALOGUE_DEMO"],
  // Lot I6 : les textes des aperçus de partage (Open Graph), lus seulement à la construction (vite.config.ts de chaque application).
  ["apps/portail (aperçu)", "apps/portail/src/catalogueApercu.ts", "CATALOGUE_APERCU"],
  ["apps/web (aperçu)", "apps/web/src/catalogue.apercu.ts", "CATALOGUE_APERCU"],
  ["apps/jump (aperçu)", "apps/jump/src/catalogue.apercu.ts", "CATALOGUE_APERCU"],
  // Lot 53 : l'aide du plein écran sur iPhone et « Retrouver mon profil » (chargés à la demande avec leurs deux écrans : hors du catalogue commun).
  ["packages/ui (iPhone)", "packages/ui/src/catalogue.iphone.ts", "CATALOGUE_IPHONE"],
  // Lot M1 : la bande d'aide de la manette (chargée à la demande avec le module des menus à la manette).
  ["packages/ui (manette)", "packages/ui/src/catalogue.manette.ts", "CATALOGUE_MANETTE"],
  // Lot M2 : l'écran Réglages › Commandes (chargé à la demande avec l'écran).
  ["packages/ui (commandes)", "packages/ui/src/catalogue.commandes.ts", "CATALOGUE_COMMANDES"],
  // Lot P : « Bientôt » et le bandeau d'aperçu de l'interrupteur des jeux (chargés à la demande avec leurs deux écrans).
  ["packages/ui (interrupteur)", "packages/ui/src/catalogue.interrupteur.ts", "CATALOGUE_INTERRUPTEUR"],
  // Lot « musique » : les réglages de la musique, communs à Track, Jump et Tower (chargés à la demande avec leur panneau).
  ["packages/ui (musique)", "packages/ui/src/catalogue.musique.ts", "CATALOGUE_MUSIQUE"],
  // Lot S1 : les noms des boutons Discord et Ko-fi de l'accueil des jeux (à la demande avec leur groupe).
  ["packages/ui (communauté)", "packages/ui/src/catalogue.communaute.ts", "CATALOGUE_COMMUNAUTE"],
  // Lot F2 : le vocabulaire des amis (sélecteur, feuille d'un joueur, liste, invitation), commun au portail et aux trois jeux (chargé à la demande avec les composants).
  ["packages/ui (amis)", "packages/ui/src/catalogue.amis.ts", "CATALOGUE_AMIS"],
  // Lot U6 : le podium, la liste et « Ta course » des classements, communs au portail et (lot U7) aux jeux (chargés à la demande avec le composant).
  ["packages/ui (classement)", "packages/ui/src/catalogue.classement.ts", "CATALOGUE_CLASSEMENT"],
  // Lot U6 : « Ta course » (la barre des classements), chargée à la demande avec sa feuille.
  ["packages/ui (ta course)", "packages/ui/src/catalogue.tacourse.ts", "CATALOGUE_TACOURSE"],
  // Lot C1 : « Un bug ? Une idée ? » et « Mes messages » (dialogue d'envoi, page du portail), communs au portail et aux trois jeux (chargés à la demande avec le dialogue).
  ["packages/ui (retours)", "packages/ui/src/catalogue.retours.ts", "CATALOGUE_RETOURS"],
  ["packages/ui (version)", "packages/ui/src/catalogue.version.ts", "CATALOGUE_VERSION"],
  // Lot I4 : DailyTrack, un catalogue par zone (réunis par apps/web/src/catalogue.ts, qui n'est pas listé : ses clés seraient en double).
  ["apps/web (base)", "apps/web/src/catalogue.base.ts", "CATALOGUE_BASE"],
  ["apps/web (accueil)", "apps/web/src/catalogue.accueil.ts", "CATALOGUE_ACCUEIL"],
  ["apps/web (course)", "apps/web/src/catalogue.course.ts", "CATALOGUE_COURSE"],
  ["apps/web (réglages)", "apps/web/src/catalogue.reglages.ts", "CATALOGUE_REGLAGES"],
  ["apps/web (Salon)", "apps/web/src/catalogue.salon.ts", "CATALOGUE_SALON"],
  // Lot I5 : Jump, un catalogue par zone (réunis par apps/jump/src/catalogue.ts, qui n'est pas listé : ses clés seraient en double).
  ["apps/jump (base)", "apps/jump/src/catalogue.base.ts", "CATALOGUE_BASE"],
  ["apps/jump (partie)", "apps/jump/src/catalogue.partie.ts", "CATALOGUE_PARTIE"],
  ["apps/jump (accueil)", "apps/jump/src/catalogue.accueil.ts", "CATALOGUE_ACCUEIL"],
  ["apps/jump (arrivée)", "apps/jump/src/catalogue.arrivee.ts", "CATALOGUE_ARRIVEE"],
  ["apps/jump (réglages)", "apps/jump/src/catalogue.reglages.ts", "CATALOGUE_REGLAGES"],
  // Lot T1 : Tower, un seul catalogue (fr + en réunis par apps/tower/src/catalogue.ts ; le jeu charge le français puis l'anglais à la demande).
  ["apps/tower", "apps/tower/src/catalogue.ts", "CATALOGUE_TOWER"],
  // Lot K4e : un jeu neuf (sa fiche), un seul catalogue comme Tower.
  ...jeuxNeufs.map((id): [string, string, string] => [`apps/${id}`, `apps/${id}/src/catalogue.ts`, `CATALOGUE_${id.toUpperCase().replace(/-/g, "_")}`]),
];

export async function cataloguesApplications(): Promise<[string, { fr: Catalogue; en: Catalogue }][]> {
  return Promise.all(CATALOGUES.map(async ([nom, fichier, exporte]) => [nom, ((await import(/* @vite-ignore */ join(ROOT, fichier))) as Record<string, { fr: Catalogue; en: Catalogue }>)[exporte]!] as [string, { fr: Catalogue; en: Catalogue }]));
}

/** Les dossiers et fichiers soumis au refus des chaînes écrites en dur (chainesEnDur.test.ts). Lots I4, I5 : ajouter `apps/web/src`, `apps/jump/src`… */
export const DOSSIERS_SANS_CHAINES_EN_DUR: string[] = ["packages/ui/src", "packages/ui/outils", "apps/portail/src", "apps/portail/index.html", "apps/portail/ui", "apps/portail/profil", "apps/portail/classement", "apps/portail/nouveautes", "apps/portail/amis", "apps/portail/messages", "apps/web/src", "apps/web/index.html", "apps/jump/src", "apps/jump/index.html", "apps/tower/src", "apps/tower/index.html", ...jeuxNeufs.flatMap((id) => [`apps/${id}/src`, `apps/${id}/index.html`])]; // lot K4e : les jeux neufs des fiches

/** Ce qui n'est pas vérifié, chacun avec sa raison. */
export const EXCLUSIONS: Record<string, string> = {
  "apps/portail/mentions-legales": "page statique sans script, en français (elle fait foi) : son texte ne passe pas par un catalogue",
  "apps/portail/legal": "lot I6 : la même page en anglais, statique sans script (mentions.test.ts vérifie qu'elle suit la française)",
  "apps/portail/404.html": "lot I6 : la page 404, statique sans script, les deux langues sur la page (la langue du joueur n'y est pas lue)",
  // Lot N1 : le panneau d'administration de la plateforme (`/admin/`) est une page pour l'éditeur seul, en français, hors des catalogues des joueurs.
  "apps/portail/admin": "lot N1 : page du panneau d'administration (`/admin/`), outil interne de l'éditeur, en français seulement (hors des catalogues des joueurs)",
  "apps/portail/src/admin.ts": "lot N1 : le panneau d'administration, outil interne de l'éditeur, en français seulement",
  "apps/portail/src/adminDiffusion.ts": "lot N2 : les rubriques Nouveautés et Message en direct du panneau d'administration, outil interne de l'éditeur, en français seulement",
  "apps/portail/src/adminRetours.ts": "lot C1 : la rubrique Retours du panneau d'administration, outil interne de l'éditeur, en français seulement",
  "apps/portail/src/adminGroupes.ts": "lot C1 : la rubrique Groupes du panneau d'administration, outil interne de l'éditeur, en français seulement",
  "apps/portail/src/adminImages.ts": "lot C1 : la rubrique Images du panneau d'administration, outil interne de l'éditeur, en français seulement",
  "apps/portail/src/adminJeux.ts": "lot P : la rubrique Jeux (interrupteur et clé d'aperçu) du panneau d'administration, outil interne de l'éditeur, en français seulement",
  "apps/portail/src/adminRefus.ts": "lot D2 : la carte « Refus d'envoi par cause » du tableau de bord du panneau d'administration, outil interne de l'éditeur, en français seulement",
  "apps/portail/src/adminGithub.ts": "lot N2 : la lecture des PR par le panneau d'administration (messages d'erreur pour l'éditeur), en français seulement",
  "apps/portail/src/adminDonnees.ts": "lot N1 : les textes et formats du panneau d'administration, outil interne de l'éditeur, en français seulement",
  "apps/portail/partage": "lot I6 : la source des images de partage (outil de construction, jamais servie) : seulement les noms de la marque",
  // Lot I4 : les outils internes de Nathan restent en français (hors du périmètre de l'anglais, charte et lot I4 § 1).
  "apps/web/src/tune.ts": "outil de réglage de la conduite (`?debug&tune`) : outil interne, en français",
  "apps/web/src/sensationsPanneau.ts": "dosage des sensations de course (`?debug&fx`, lot TCG1) : outil interne de Nathan, en français",
  "apps/web/src/admin.ts": "page d'administration (`/admin/`) : outil interne, en français",
  "apps/web/src/adminAcces.ts": "porte de la page d'administration de Track (`/track/admin/`, connexion du panneau) : outil interne de l'éditeur, en français",
  "apps/web/src/adminBackend.ts": "page d'administration (`/admin/`) : outil interne, en français",
  "apps/web/src/adminLogic.ts": "page d'administration (`/admin/`) : outil interne, en français",
  "apps/web/src/adminPlan.ts": "planning de l'administration (lot 14) : outil interne, en français",
  "apps/web/src/adminPlanning.ts": "planning de l'administration (lot 14) : outil interne, en français",
  "apps/web/src/adminMedailles.ts": "calibrage des médailles de l'administration (lot 35) : outil interne, en français",
  "apps/web/src/circuitStats.ts": "statistiques de circuit de l'administration (lot 14) : outil interne, en français",
  "apps/web/src/verify.ts": "page de vérification des rediffusions (`verify.html`, tests de navigateur) : aucun texte d'interface",
  // Lot 38 : la vitrine de la scène (`/track/vitrine/`, recette et aperçus seulement, jamais construite en production) est un outil interne de Nathan.
  "apps/web/src/vitrine": "vitrine de la scène (`/track/vitrine/`, lot 38) : outil interne de Nathan pour choisir une direction, en français, jamais en production",
  // Lot 43 (Track) : le compteur d'images de `?debug` et les sponsors fictifs peints dans la scène.
  "apps/web/src/banc/banc.ts": "banc d'essai du rendu (`?banc`, lot 50) : outil interne de Nathan, en français, jamais en production ni montré à un joueur",
  "apps/web/src/banc/bancLogique.ts": "banc d'essai du rendu (`?banc`, lot 50) : libellés des mesures de l'outil interne, en français",
  "apps/web/src/looping": "page d'essai des loopings et des murs (`?scenario=looping`, lot TM3) : outil interne de Nathan, en français, jamais en production ni montré à un joueur",
  "apps/web/src/galerie": "galerie des circuits à venir (`?debug&galerie=30`, lot V2) : outil interne de Nathan, en français, jamais en production ni montré à un joueur",
  "apps/web/src/compteurImages.ts": "compteur d'images par seconde de `?debug` (lot 43) : outil interne de Nathan, des nombres et leurs unités, jamais montré à un joueur",
  "apps/web/src/scene/sponsors.ts": "sponsors fictifs de la scène (lot 43) : des noms propres inventés peints dans le décor 3D (une texture), pas du texte d'interface ; ils ne se traduisent pas",
  // Lot I5 : les outils internes de Jump restent en français (lot I5 § 2 : `?debug&tune` tel quel ; seul son habillage suit les jetons, outils.css).
  "apps/jump/src/tune.ts": "outil de réglage du personnage (`?debug&tune`) : outil interne de Nathan, en français",
  "apps/jump/src/sensationsPanneau.ts": "dosage des sensations de Jump (`?debug&fx`, lot JCG3) : outil interne de Nathan, en français",
  "apps/jump/src/course-decorsPanneau.ts": "« Avant / Après » et compteur d'images des décors de Jump (`?debug`, lot DA5) : outil interne de Nathan, en français",
  "apps/gravity/src/tune-debug.ts": "« Avant / Après » et compteur d'images du contre-jour de Gravity (`?debug`, lot DA8) : outil interne de Nathan, en français",
  "apps/jump/src/touchDebug.ts": "ligne de vérification des commandes tactiles (`?debug`, lot 29) : outil interne de Nathan, en français",
  "apps/jump/src/gallery.ts": "galerie des morceaux (`?modules`, lot 4) : outil interne de conception des niveaux, en français",
  "apps/jump/src/verify.ts": "page de vérification des rediffusions (`verify.html`, tests de navigateur) : aucun texte d'interface",
  "apps/jump/src/themes.ts": "noms internes des thèmes et des décors (`label` : outils `?debug`, galerie, tests) ; l'interface lit `theme.<code>` du catalogue",
  "apps/jump/src/audioLogic.ts": "noms internes des ambiances sonores (`__jump.theme.ambience` de `?debug`) : jamais affichés au joueur",
  // La page d'outils de Jump (`/jump/admin/`) : sœur de celle de Track, outil interne de l'éditeur, en français.
  "apps/jump/admin": "page d'outils de Jump (`/jump/admin/`) : outil interne de l'éditeur, en français seulement (hors des catalogues des joueurs)",
  "apps/jump/src/admin.ts": "page d'outils de Jump (`/jump/admin/`) : outil interne de l'éditeur, en français",
  "apps/jump/src/adminAcces.ts": "porte de la page d'outils de Jump (`/jump/admin/`, connexion du panneau) : outil interne de l'éditeur, en français",
  "apps/jump/src/adminLogic.ts": "page d'outils de Jump (`/jump/admin/`) : outil interne, en français",
  // Lot T1 : les outils de Nathan de Tower restent en français (`?debug&tune`, démonstration de la physique du lot T0).
  "apps/tower/src/tune.ts": "outil de réglage de la sensation (`?debug&tune`, lot T1) : outil interne de Nathan, en français",
  // Lot PB2 : le panneau d'essai de Pinball (`?debug&tune`) : outil interne de Nathan, fermé en production ; ses textes sont écrits en français et en anglais dans le panneau (à la demande, rien dans les catalogues).
  "apps/pinball/src/tune.ts": "outil de réglage de la sensation et de la vue (`?debug&tune`, lot PB2) : outil interne de Nathan, fermé en production, textes fr + en dans le panneau",
  "apps/pinball/src/tune-sons.ts": "table des sons (`?debug&sons`, lot PBS1) : outil interne de Nathan, fermé en production, textes fr + en dans le panneau ; déclarée au lot PBG1 (le lot PBS1 l'avait oubliée : le test échouait sur `main`)",
  "apps/tower/src/curseurs.ts": "les curseurs de `?debug&tune` (lot T5) : noms, unités et bloc JSON de l'outil de Nathan, en français, fermé en production",
  "apps/tower/src/debug.ts": "ligne d'état de `?debug` (lot T1) : outil interne de Nathan, en français, fermé en production",
  "apps/tower/src/verify.ts": "page de vérification des moteurs de physique (`verify.html`, tests de navigateur) : aucun texte d'interface",
  "apps/tower/src/banc": "démonstration de la physique (`?scenario=banc`, lot T0) : page d'essai interne, en français, jamais en production",
  // Lot 19 (Jump) : l'outil de la variété, en français comme la galerie.
  "apps/jump/src/semaine.ts": "outil de la variété (`?semaine=`, lot 19) : 7 niveaux du jour côte à côte et leurs morceaux de base, outil interne de Nathan, en français",
};

/**
 * Lot I6 : où chaque application lit ses clés (pour le refus d'une clé jamais lue, clesUtilisees.test.ts) : ses sources et ses pages HTML, hors
 * catalogues et hors tests. Le catalogue commun est lu par toutes les applications et par le socle (`packages/ui/src`, `packages/profile/src`).
 */
export const SOURCES_DES_CLES: Record<string, string[]> = {
  "packages/ui": ["packages/ui/src"],
  // Lot K1 : la projection `portail` des fiches nomme les clés d'accroche des jeux à fiche (lues à la construction, `jeuxFiches.ts`) : elle compte comme source.
  "apps/portail": ["apps/portail/src", "apps/portail/index.html", "apps/portail/profil", "apps/portail/classement", "apps/portail/nouveautes", "apps/portail/amis", "apps/portail/messages", "apps/portail/groupe", "apps/portail/ui", "config/jeux/projections/portail.json"],
  "apps/web": ["apps/web/src", "apps/web/index.html", "packages/kit/src"], // lot K3 : le kit lit des clés du catalogue pour le jeu (`arrivee.legendeSuite`…)
  "apps/jump": ["apps/jump/src", "apps/jump/index.html", "packages/kit/src"], // lot K3 : le kit lit des clés du catalogue pour le jeu (`arrivee.legendeSuite`…)
  "apps/tower": ["apps/tower/src", "apps/tower/index.html", "packages/kit/src"], // lot K3 : le kit lit des clés du catalogue pour le jeu (`arrivee.legendeSuite`…)
  // Lot K4e : chaque jeu neuf des fiches lit ses clés dans son application et dans le kit.
  ...Object.fromEntries(jeuxNeufs.map((id) => [`apps/${id}`, [`apps/${id}/src`, `apps/${id}/index.html`, "packages/kit/src"]])),
  commun: ["packages/ui/src", "packages/ui/outils", "packages/profile/src", "apps/portail/src", "apps/portail/index.html", "apps/portail/profil", "apps/portail/classement", "apps/portail/nouveautes", "apps/portail/amis", "apps/portail/messages", "apps/portail/groupe", "apps/portail/ui", "apps/web/src", "apps/web/index.html", "apps/jump/src", "apps/jump/index.html", "apps/tower/src", "apps/tower/index.html", ...jeuxNeufs.flatMap((id) => [`apps/${id}/src`, `apps/${id}/index.html`])], // lot K4e: les jeux neufs lisent le catalogue commun
};
