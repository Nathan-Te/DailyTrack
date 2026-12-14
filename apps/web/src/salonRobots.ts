import { mixSeed } from "@cdj/sim";
import type { SalonBoard, SalonRow } from "./salonApi";

// Lot TCG6 — **les robots du Live Lobby** (option `salonRobots`, active sur Du Jour et au Live Lobby) : quand il y a peu de monde, de bons fantômes remplissent le Salon jusqu'à 5 voitures en piste. Ce sont de
// vraies courses du pilote automatique (`runFictional`, `salonJobs.ts`) sur le circuit de la session, à plusieurs réglages, **calculées par le jeu** (le fil de travail du Salon) : tout vient
// du seul numéro de session, donc deux joueurs voient les mêmes robots, et le serveur n'en sait rien (**aucun robot n'est jamais envoyé ni demandé au serveur**). Un robot est
// toujours marqué (nom de robot, icône) : on ne le fait jamais passer pour un joueur. Logique pure et testée (`test/salonRobots.test.ts`) ; aucun import du pilote : ce fichier est léger.

export interface DefRobot {
  /** Place du robot (0 à 4) : elle fixe son nom et sa graine. */
  slot: number;
  /** Son prénom de robot (« Apex » : le catalogue en fait « Robot Apex » / “Bot Apex”). */
  nom: string;
  /** Niveau du pilote automatique (0 à 1 : `styleFor`). */
  niveau: number;
}

/**
 * Les cinq robots, **dans l'ordre où ils remplissent le Salon** : le premier robot est bon, le deuxième plus prudent, le troisième presque l'auteur… un éventail de niveaux dès les
 * premiers (avec un seul robot, il a déjà un niveau moyen à battre ; avec cinq, du plus prudent au plus rapide).
 */
export const ROBOTS: readonly DefRobot[] = [
  { slot: 0, nom: "Apex", niveau: 0.88 },
  { slot: 1, nom: "Gizmo", niveau: 0.62 },
  { slot: 2, nom: "Turbo", niveau: 0.97 },
  { slot: 3, nom: "Drift", niveau: 0.45 },
  { slot: 4, nom: "Nitro", niveau: 0.76 },
];

/**
 * Lot T-SR — **les robots roulent aussi sur Du Jour** : l'option `salonRobots` est active partout, sauf pour un spectateur (`?watch=`, jamais de robots) et quand l'adresse d'essai
 * `?sansRobots` les coupe (les e2e qui comptent les vrais joueurs ; hors production seulement, comme tout outil d'essai (`isRestricted`) : en production le paramètre est ignoré). Le Live Lobby de
 * CrazyGames (`lobby`) a toujours ses robots. Pur et testé.
 */
export function robotsActifs(search: string, spectateur: boolean, lobby: boolean, restreint: boolean): boolean {
  if (spectateur) return false;
  return lobby || restreint || !new URLSearchParams(search).has("sansRobots");
}

/** Voitures en piste, fantômes des autres joueurs et robots ensemble (`MAX_GHOSTS`, `salon.ts`). */
export const VOITURES_EN_PISTE = 5;

/** Graine de la course d'un robot dans une session. */
export const graineRobot = (session: number, slot: number): number => mixSeed(session, 0x8000 + slot);

/** Référence d'un robot dans une session : jamais de la forme de celle d'un joueur (hexadécimale), donc jamais confondue avec elle. */
export const refRobot = (slot: number): string => `robot-${slot}`;

export const estRef = (ref: string): boolean => ref.startsWith("robot-");

/** Combien de robots complètent la piste quand `fantomesDesJoueurs` autres joueurs y roulent déjà ? */
export const robotsAMontrer = (fantomesDesJoueurs: number): number => Math.max(0, Math.min(ROBOTS.length, VOITURES_EN_PISTE - fantomesDesJoueurs));

/** Une course de robot, prête à être montrée (le temps est celui d'un rejeu de la rediffusion, jamais une annonce). */
export interface CourseRobot {
  slot: number;
  ms: number;
  splits: number[];
  replay: string;
}

/**
 * Le classement montré : les joueurs (celui du serveur) et les robots `montres` (les premiers de `ROBOTS` dont la course est prête), tous classés par temps — à égalité, le joueur
 * d'abord. Les robots portent `robot: true`. `participants` compte tout ce qui est classé à l'écran ; `players` (les présents) ne compte que de vrais joueurs.
 */
export function avecRobots(board: SalonBoard, courses: ReadonlyMap<number, CourseRobot>, montres: number, nom: (r: DefRobot) => string): SalonBoard {
  const robots: SalonRow[] = ROBOTS.slice(0, montres)
    .filter((r) => courses.has(r.slot))
    .map((r) => ({ rank: 0, ref: refRobot(r.slot), name: nom(r), ms: courses.get(r.slot)!.ms, gap: 0, robot: true }));
  if (robots.length === 0) return board;
  const tous = [...board.rows.map((r) => ({ ...r, robot: undefined })), ...robots].sort((a, b) => a.ms - b.ms || Number(!!a.robot) - Number(!!b.robot) || (a.ref < b.ref ? -1 : 1));
  const premier = tous[0]!.ms;
  const rows = tous.map((r, i): SalonRow => {
    const { robot, ...ligne } = r;
    return { ...ligne, rank: i + 1, gap: r.ms - premier, ...(robot ? { robot: true as const } : {}) };
  });
  const me = rows.find((r) => r.mine) ?? null;
  return { ...board, rows, me, participants: board.participants + robots.length };
}
