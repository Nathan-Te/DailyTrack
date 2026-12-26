// Les paramètres d'adresse de Tower (lots T1 et T2) — règle R9 : **fermés en production** (`restreint`), où la page ne sert d'ailleurs à rien (Tower est `off`, scripts/site.mjs ne la
// publie pas). Un nouveau paramètre d'adresse rejoint cette fonction.
//   (rien)                    le contenu d'AUJOURD'HUI (lot T2 : `dailyTower`, ou le jour figé s'il existe) — le jeu
//   ?seed=AAAA-MM-JJ          le contenu de ce jour. R9 (même règle que `?seed=` de Jump) : sur la production une date FUTURE est refusée (le contenu d'aujourd'hui s'ouvre) ; sur un aperçu de
//                             branche ou en local toutes les dates sont ouvertes. Une date illisible ouvre le contenu d'aujourd'hui.
//   ?scenario=essai           la suite fixe d'essai du lot T1 : 40 pièces, une plateforme de 7 m, aucun palier — fermé en production
//   ?scenario=emboitement     (lot T8) une tour de départ avec une niche latérale et un trou du dessus rétréci de 1 cm, pour essayer le taquet et la tolérance d'emboîtement — fermé en production
//   ?scenario=alignement      la suite fixe pour essayer de poser juste (lot T6) : O, O, I, J, L, T, T, S, Z, O, I, T sur une plateforme de 7 m, sans palier — fermé en production
//   ?scenario=mat             (lot T10) un mât d'une colonne de 30 m déjà monté, la rafale se lève après la première pièce posée — fermé en production
//   ?scenario=large           (lot T10) une tour large de même masse, la même rafale — fermé en production
//   ?scenario=paliers         une tour prête juste sous 10 m (lot T2) ; `&effet=lierre|figee|petite|geante|vent|glissante` force l'effet du premier palier (lierre par défaut) — fermé en production
//   ?scenario=banc            la démonstration de la physique du lot T0 (`&engine=a|b`, `&libre`) ; son panneau est `&debug&tune` — fermé en production
//   ?bot                      (lot T3, avec le contenu d'un jour) REGARDER le bot de l'auteur jouer : il rejoue la preuve du fichier du jour si elle existe, sinon il la calcule dans un Web Worker et joue chaque
//                             pièce dès qu'elle est décidée — fermé en production (la preuve de l'auteur n'y est pas publiée)
//   ?tirage=0..3              (lot T3b) le tirage du contenu d'un jour SANS fichier (0 par défaut) : la préparation retient parfois un autre tirage que le 0 (voir `dailyTower`), qu'un jour sans fichier
//                             ne connaît pas — fermé en production. Un fichier de jour, s'il existe, porte son propre tirage et l'emporte.
//   ?theme=<nom>              (lot T3) force le thème (port, chantier, canyon, banquise, jungle, nuit), pour les essayer — fermé en production
//   ?debug                    une ligne d'état (tick, phase, empreinte) et la porte `window.__tower` pour les tests
//   ?debug&tune               + le panneau des réglages de sensation (curseurs)
//   ?debug&simuler=lent|perime lot D2 : une réponse d'envoi retardée de 12 s / un serveur d'une autre version (pour voir les messages sans vrai incident)
//   ?tactile=1 | 0            force l'interface tactile (boutons aux bords) ou la coupe ; sans lui, l'appareil décide (pointeur grossier)
//   ?apercu=<clé>             (lot TP) le lien d'aperçu d'un jeu pas encore ouvert : la page range la clé sur l'appareil (`cdj:apercu:tower`), la retire aussitôt de l'adresse et l'envoie dans l'en-tête
//                             `X-Preview-Key` (jamais dans l'adresse d'une requête). Sans effet si le jeu est ouvert à tous ; ne désigne ni serveur ni jour. Ouvert aussi en production.
//   ?api=<adresse>            (lot T4) le serveur du classement, pour les essais : `https://…`, `/` (la même origine) ou la machine locale. R7 : sur la production il ne vise que `/`, la page
//                             elle-même ou la machine locale (`apiFromAddress` de `@cdj/profile`) ; l'identifiant secret ne part jamais vers un serveur étranger. Sans lui : `VITE_API_URL`.
import { parseDay } from "@cdj/core";
import { EFFETS, type Effet, THEMES_TOWER, type ThemeTower, TIRAGES_MAX } from "@cdj/tower-sim";

export type Scenario = "jour" | "essai" | "paliers" | "banc" | "alignement" | "emboitement" | "mat" | "large";
const SCENARIOS: readonly Scenario[] = ["banc", "essai", "paliers", "alignement", "emboitement", "mat", "large"];
export interface OptionsUrl {
  scenario: Scenario;
  /** `?seed=` lu (numéro de jour civil), null s'il est absent, illisible ou fermé (production sans date passée : voir `choisirJour`). */
  seed: number | null;
  /** `?effet=` du scénario des paliers. */
  effet: Effet;
  debug: boolean;
  tune: boolean;
  /** `?bot` : regarder le bot jouer (contenu d'un jour seulement ; fermé en production). */
  bot: boolean;
  /** `?tirage=` : le tirage d'un jour sans fichier (0 à TIRAGES_MAX − 1), 0 sinon. Fermé en production. */
  tirage: number;
  /** `?theme=` : le thème forcé, ou null (celui du jour). Fermé en production. */
  theme: ThemeTower | null;
  tactile: "1" | "0" | null;
  /** Lot T6 : la visée (deux traits et le contour de l'arrivée de la pièce en main) ; allumée par défaut, `?visee=0` l'éteint (lot T7 : le réglage « Visée » de Réglages › Affichage agit aussi, les deux doivent être allumés). Affichage seul. */
  visee: boolean;
  /** Lot D2 : `?debug&simuler=lent|perime` (la réponse d'un envoi retardée de 12 s ; un serveur qui annonce une autre version). Fermé en production. */
  simuler: "lent" | "perime" | null;
  /** `?apercu=` présent (un lien d'aperçu) : l'interrupteur des jeux attend la clé avant de laisser le jeu appeler le serveur. */
  apercu: boolean;
  /** `?api=` lu tel quel (la règle R7 s'applique à `baseApi`, pas ici), ou null. */
  api: string | null;
}

export const PRODUCTION = import.meta.env.VITE_PRODUCTION === "1";

export function lireOptions(search: string, restreint: boolean): OptionsUrl {
  const q = new URLSearchParams(search);
  const tactile = q.get("tactile");
  const demande = q.get("scenario");
  const effet = q.get("effet");
  const theme = q.get("theme");
  const tirage = Number(q.get("tirage"));
  const scenario = !restreint && (SCENARIOS as readonly (string | null)[]).includes(demande) ? (demande as Scenario) : "jour";
  return {
    scenario,
    seed: parseDay(q.get("seed") ?? ""),
    effet: !restreint && (EFFETS as readonly string[]).includes(effet ?? "") ? (effet as Effet) : "lierre",
    debug: !restreint && q.has("debug"),
    tune: !restreint && q.has("debug") && q.has("tune"),
    bot: !restreint && scenario === "jour" && q.has("bot"),
    tirage: !restreint && tirage > 0 && tirage < TIRAGES_MAX ? Math.floor(tirage) : 0,
    theme: !restreint && (THEMES_TOWER as readonly string[]).includes(theme ?? "") ? (theme as ThemeTower) : null,
    simuler: !restreint && q.has("debug") && (q.get("simuler") === "lent" || q.get("simuler") === "perime") ? (q.get("simuler") as "lent" | "perime") : null,
    tactile: tactile === "1" || tactile === "0" ? tactile : null,
    visee: q.get("visee") !== "0",
    apercu: q.has("apercu"),
    api: q.get("api"),
  };
}

/** Le jour à jouer : `seed` s'il est lisible, sinon aujourd'hui ; sur la production, une date future est refusée (`refuse` : le jeu le dit) et c'est aujourd'hui qui s'ouvre. */
export function choisirJour(seed: number | null, aujourdhui: number, restreint: boolean): { jour: number; refuse: boolean } {
  if (seed === null) return { jour: aujourdhui, refuse: false };
  if (restreint && seed > aujourdhui) return { jour: aujourdhui, refuse: true };
  return { jour: seed, refuse: false };
}
