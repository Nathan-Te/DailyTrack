import { call, type ApiResult } from "@cdj/profile";
import { parseDay } from "@cdj/core";
import {
  LOOK_DEFAUT,
  OBJETS_A_GAGNER,
  lireLook,
  lookRefuse,
  nombreGagnes,
  objetsGagnes,
  progresLook,
  type CategorieLook,
  type Look,
  type MedailleLook,
  type ProgresLook,
} from "@cdj/jump-sim/src/look";
import { storageKey } from "../storage";
import type { FabriquePerso } from "./course-lookPortrait";
import { chargerProgression, masqueDuNiveau, medailleDeIndice } from "../campagne/campagneLogique";

// Lot JCG7 — **ce que le jeu sait du look** : le look équipé, les objets gagnés, l'avancement. Règles : `docs/jump/look-lot-jcg7.md`.
//   - **Sur l'appareil** (`jump:look` : `{ v: 1, look, chutes, vus, attente }`) : le look équipé (le personnage en course le lit ici, sans réseau), les chutes comptées sur cet appareil, les objets déjà vus dans
//     l'écran Look (la pastille « Nouveau ! »), et un look choisi hors ligne qui attend d'être envoyé. Donnée de jeu : effacée au « Nouveau départ ».
//   - **Le serveur fait foi** quand le joueur a un compte (`GET /api/jump/look` répond `invite: false`) : les objets gagnés sont ceux qu'il recalcule depuis les parties qu'il a rejouées, et il refuse un objet
//     non gagné (`PUT`, 403 `look_locked`). Sans compte, sans serveur, hors ligne : le calcul local (campagne `jump:campagne`, historique des défis du jour, chutes de l'appareil), la même règle (`progresLook`).
//   - **Le look n'est qu'un affichage** : il n'entre dans aucune rediffusion.

export interface StockageLook {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
}

/** Ce qui est gardé sous `jump:look`. */
export interface LookGarde {
  look: Look;
  chutes: number;
  vus: string[];
  /** Un look choisi sans pouvoir l'envoyer (hors ligne) : renvoyé à la prochaine lecture. */
  attente: boolean;
}

export const CLE_LOOK = "look";

export function lireGarde(store: StockageLook | null): LookGarde {
  let brut: unknown = null;
  try {
    const t = store?.getItem(storageKey(CLE_LOOK));
    brut = t ? (JSON.parse(t) as unknown) : null;
  } catch {
    brut = null;
  }
  const o = (typeof brut === "object" && brut !== null ? brut : {}) as Partial<Record<keyof LookGarde, unknown>>;
  const chutes = typeof o.chutes === "number" && Number.isFinite(o.chutes) && o.chutes > 0 ? Math.floor(o.chutes) : 0;
  const vus = Array.isArray(o.vus) ? o.vus.filter((x): x is string => typeof x === "string").slice(0, 64) : [];
  return { look: lireLook(o.look), chutes, vus, attente: o.attente === true };
}

export function ecrireGarde(store: StockageLook | null, g: LookGarde): void {
  try {
    store?.setItem(storageKey(CLE_LOOK), JSON.stringify({ v: 1, look: g.look, chutes: g.chutes, vus: g.vus, attente: g.attente }));
  } catch {
    /* stockage plein ou refusé : le look vaut pour cette page */
  }
}

/** Une chute de plus sur cet appareil (une mort en partie). */
export function noterChute(store: StockageLook | null, n = 1): void {
  if (!store || n <= 0) return;
  const g = lireGarde(store);
  ecrireGarde(store, { ...g, chutes: g.chutes + n });
}

/** Les jours joués de l'historique (`jump:history`) : la date et la médaille de chaque niveau du jour fini. */
export interface JourJoue {
  date: string;
  medal: MedailleLook;
  best: number | null;
}

/** L'avancement calculé sur l'appareil : la campagne gardée (médailles et étoiles acquises, lot JCG9), les défis du jour finis, les chutes de l'appareil. */
export function progresLocal(store: StockageLook | null, jours: readonly JourJoue[], chutes: number): ProgresLook {
  const campagne = chargerProgression(store);
  return progresLook({
    niveaux: Object.entries(campagne.niveaux).map(([place, r]) => ({ place, medaille: medailleDeIndice(r.m), etoiles: masqueDuNiveau(campagne, place) })),
    jours: jours.filter((j) => j.best !== null).flatMap((j) => {
      const d = parseDay(j.date);
      return d === null ? [] : [{ jour: d, medaille: j.medal }];
    }),
    chutes,
  });
}

/** L'état que l'écran Look montre. */
export interface EtatLook {
  look: Look;
  gagnes: Set<string>;
  nombre: number;
  total: number;
  progres: ProgresLook;
  /** `serveur` : la réponse du serveur (le joueur a un compte) ; `local` : le calcul de l'appareil. */
  source: "serveur" | "local";
}

/** La réponse du serveur (`GET` et `PUT /api/jump/look`). */
interface ReponseLook {
  look: Look;
  gagnes: string[];
  nombre: number;
  total: number;
  progres: ProgresLook;
  invite: boolean;
}

/** Ce que le jeu prête : le stockage, l'historique, le serveur (ou `null`). */
export interface HoteLook {
  store: StockageLook | null;
  jours: () => readonly JourJoue[];
  serveur: { base: string; playerId: () => string | null } | null;
  /** Le personnage du jeu, pour le montrer hors de la course (menu, écran Look, déblocage) : `course-lookPortrait.ts`. */
  perso?: FabriquePerso;
}

const enTete = (id: string | null): Record<string, string> | undefined => (id ? { "X-Player-Id": id } : undefined);

/** L'état local (sans réseau). */
export function etatLocal(h: HoteLook): EtatLook {
  const g = lireGarde(h.store);
  const progres = progresLocal(h.store, h.jours(), g.chutes);
  const gagnes = new Set(objetsGagnes(progres));
  const look = { ...g.look };
  for (const c of Object.keys(look) as CategorieLook[]) if (!gagnes.has(look[c])) look[c] = LOOK_DEFAUT[c];
  return { look, gagnes, nombre: nombreGagnes([...gagnes]), total: OBJETS_A_GAGNER, progres, source: "local" };
}

const depuisServeur = (r: ReponseLook): EtatLook => ({ look: lireLook(r.look), gagnes: new Set(r.gagnes), nombre: r.nombre, total: r.total, progres: r.progres, source: "serveur" });

/** L'état à montrer : celui du serveur quand le joueur a un compte et que le serveur répond ; sinon le calcul local. Le look du serveur est recopié sur l'appareil (le personnage en course le lit là). */
export async function lireEtat(h: HoteLook): Promise<EtatLook> {
  const local = etatLocal(h);
  const srv = h.serveur;
  const id = srv?.playerId() ?? null;
  if (!srv || !id) return local;
  const g = lireGarde(h.store);
  // Un look choisi hors ligne part d'abord (le serveur le vérifie comme les autres).
  if (g.attente) {
    const r = await call<ReponseLook>(srv.base, "PUT", "/api/jump/look", { look: g.look }, undefined, enTete(id));
    if (r.ok || r.status !== 0) ecrireGarde(h.store, { ...lireGarde(h.store), attente: false });
  }
  const r = await call<ReponseLook>(srv.base, "GET", "/api/jump/look", undefined, undefined, enTete(id));
  if (!r.ok || r.data.invite) return local;
  const e = depuisServeur(r.data);
  ecrireGarde(h.store, { ...lireGarde(h.store), look: e.look });
  return e;
}

/** Le résultat d'un équipement. */
export type ResultatEquiper = { ok: true; etat: EtatLook } | { ok: false; code: string; etat: EtatLook };

/**
 * Équipe un look : refusé tout de suite s'il porte un objet que l'état ne dit pas gagné ; sinon gardé sur l'appareil et, avec un compte, envoyé au serveur (qui le vérifie). Hors ligne : gardé, renvoyé
 * plus tard (`attente`). Un refus du serveur remet le look qu'il garde.
 */
export async function equiper(h: HoteLook, etat: EtatLook, look: Look): Promise<ResultatEquiper> {
  if (lookRefuse(look, etat.gagnes)) return { ok: false, code: "look_locked", etat };
  const g = lireGarde(h.store);
  ecrireGarde(h.store, { ...g, look, attente: false });
  const srv = h.serveur;
  const id = srv?.playerId() ?? null;
  if (etat.source !== "serveur" || !srv || !id) return { ok: true, etat: { ...etat, look } };
  const r: ApiResult<ReponseLook> = await call<ReponseLook>(srv.base, "PUT", "/api/jump/look", { look }, undefined, enTete(id));
  if (r.ok) return { ok: true, etat: depuisServeur(r.data) };
  if (r.status === 0 || r.status >= 500 || r.status === 429) {
    ecrireGarde(h.store, { ...lireGarde(h.store), attente: true });
    return { ok: true, etat: { ...etat, look } };
  }
  ecrireGarde(h.store, { ...lireGarde(h.store), look: etat.look });
  return { ok: false, code: r.code, etat };
}

/** Les objets gagnés que l'écran Look n'a pas encore montrés (la pastille « Nouveau ! »). */
export function nouveaux(h: HoteLook, gagnes: Iterable<string>): string[] {
  const vus = new Set(lireGarde(h.store).vus);
  return [...gagnes].filter((id) => !vus.has(id) && OBJETS_GAGNABLES.has(id));
}
const OBJETS_GAGNABLES = new Set(objetsGagnes({ premierNiveau: true, niveaux: 99, mondes: [1, 2, 3, 4, 5, 6], or: 99, diamant: 99, jours: 999, serie: 99, chutes: 9999, etoiles: 144 }).filter((id) => !(Object.values(LOOK_DEFAUT) as string[]).includes(id)));

/** Note les objets gagnés comme vus. */
export function marquerVus(h: HoteLook, gagnes: Iterable<string>): void {
  const g = lireGarde(h.store);
  const vus = new Set(g.vus);
  for (const id of gagnes) if (OBJETS_GAGNABLES.has(id)) vus.add(id);
  ecrireGarde(h.store, { ...g, vus: [...vus] });
}

/** Les objets gagnés entre deux calculs (le déblocage de l'arrivée), dans l'ordre de la table. */
export function debloques(avant: Iterable<string>, apres: Iterable<string>): string[] {
  const a = new Set(avant);
  return [...apres].filter((id) => !a.has(id) && OBJETS_GAGNABLES.has(id));
}
