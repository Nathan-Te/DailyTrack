import { creerSauvegarde, ecouterLeStockage, identifiantDuCompte, type CompteCG, type Sauvegarde, type SdkCG } from "@cdj/kit/crazygames";
import { NAMESPACE_PREFIX } from "@cdj/kit/stockage";
import { gameStorage } from "../src/storage";

// Lot JCG6 — **la sauvegarde du compte de Daily Jump** (le mécanisme est celui du kit, `@cdj/kit/crazygames` : `sauvegarde.ts`, comme Daily Track au lot TCG7). Ce qui suit le compte d'un appareil à l'autre :
// **la progression de la campagne** (`jump:campagne` : niveaux finis, meilleur temps, médaille, fantômes montrés ou non). Le reste reste sur l'appareil (le classement du jour est au serveur). Un invité n'a
// que l'appareil ; le jeu n'est pas modifié (la campagne écrit dans le stockage du jeu, ce module suit ses écritures). Lot JCG7 : **le look** (`jump:look` : le look équipé, les chutes de l'appareil, les objets
// déjà vus) suit aussi le compte ; le serveur du service le garde et le vérifie comme sur Du Jour (`/api/jump/look`).
const RETENUES = [/^jump:campagne$/, /^jump:look$/];
export const retenue = (cle: string): boolean => RETENUES.some((r) => r.test(cle));
const CLE_COMPTE = "jump:cg:compte";

interface Enregistrement {
  v?: unknown;
  n?: unknown;
  f?: unknown;
}
const json = (t: string): Enregistrement | null => {
  try {
    const o = JSON.parse(t) as unknown;
    return typeof o === "object" && o !== null && !Array.isArray(o) ? (o as Enregistrement) : null;
  } catch {
    return null;
  }
};
interface NiveauEnregistre {
  t?: unknown;
  e?: unknown;
}
const niveaux = (o: Enregistrement): Record<string, NiveauEnregistre> => (typeof o.n === "object" && o.n !== null && !Array.isArray(o.n) ? (o.n as Record<string, NiveauEnregistre>) : {});
/** Lot JCG9 : un masque d'étoiles lisible (entier de 0 à 7), sinon 0. */
const masque = (m: unknown): number => (typeof m === "number" && Number.isInteger(m) && m >= 0 && m <= 7 ? m : 0);

/** Deux textes de la même clé : la campagne garde, pour chaque niveau, **le meilleur temps** des deux côtés (un niveau fini ici et pas là reste fini) et **l'union des étoiles** des deux côtés (lot JCG9 : une étoile acquise ne se perd jamais) ; le réglage des fantômes est celui du compte. */
export function fusion(cle: string, local: string, compte: string): string {
  if (cle === "jump:look") return fusionLook(local, compte);
  if (cle !== "jump:campagne") return compte;
  const l = json(local);
  const c = json(compte);
  if (!l || !c) return compte;
  const n: Record<string, unknown> = { ...niveaux(l) };
  for (const [place, rc] of Object.entries(niveaux(c))) {
    const rl = n[place] as NiveauEnregistre | undefined;
    const gagnant = rl && typeof rl.t === "number" && (typeof rc?.t !== "number" || rl.t < rc.t) ? rl : rc;
    const e = masque(rl?.e) | masque(rc?.e);
    n[place] = e > 0 && gagnant && typeof gagnant === "object" ? { ...gagnant, e } : gagnant;
  }
  return JSON.stringify({ ...c, n });
}

interface LookEnregistre {
  chutes?: unknown;
  vus?: unknown;
  attente?: unknown;
}
/** Lot JCG7 : le look est celui du compte (sauf un choix de l'appareil qui attend d'être envoyé), les chutes le plus grand des deux, les objets vus ceux des deux côtés. */
function fusionLook(local: string, compte: string): string {
  const l = json(local) as LookEnregistre | null;
  const c = json(compte) as LookEnregistre | null;
  if (!l || !c) return compte;
  const nombre = (x: unknown): number => (typeof x === "number" && Number.isFinite(x) && x > 0 ? Math.floor(x) : 0);
  const liste = (x: unknown): string[] => (Array.isArray(x) ? x.filter((v): v is string => typeof v === "string") : []);
  const base = l.attente === true ? l : c;
  return JSON.stringify({ ...base, chutes: Math.max(nombre(l.chutes), nombre(c.chutes)), vus: [...new Set([...liste(c.vus), ...liste(l.vus)])].slice(0, 64) });
}

/**
 * Installe la sauvegarde pour un joueur connecté (un invité : rien, tout reste sur l'appareil) : fusionne celle du compte **avant** que le jeu ne lise son stockage, puis suit ses écritures. La campagne est
 * petite (quarante places au plus, quelques dizaines d'octets chacune) : rien à alléger.
 */
export async function installerLaSauvegarde(sdk: SdkCG | null, compte: CompteCG): Promise<Sauvegarde | null> {
  let sauvegarde: Sauvegarde | null = null;
  const donnees = sdk?.data;
  const stockage = gameStorage();
  const jeton = compte.utilisateur() ? await compte.jeton() : null;
  const id = identifiantDuCompte(jeton);
  if (donnees && id && stockage) {
    try {
      sauvegarde = creerSauvegarde({
        donnees,
        stockage: () => stockage,
        retenue,
        fusion,
        compteDeLAppareil: { lire: () => stockage.getItem(CLE_COMPTE), ecrire: (c) => stockage.setItem(CLE_COMPTE, c) },
      });
      sauvegarde.reprendre(id);
    } catch {
      sauvegarde = null;
    }
  }
  if (sauvegarde) {
    const s = sauvegarde;
    ecouterLeStockage((cle) => s.noter(cle), NAMESPACE_PREFIX);
    // Une page qui se cache (onglet, fermeture) écrit tout de suite ce qui attendait.
    const ecrire = (): void => s.enregistrer();
    document.addEventListener("visibilitychange", () => document.visibilityState === "hidden" && ecrire());
    addEventListener("pagehide", ecrire);
  }
  return sauvegarde;
}
