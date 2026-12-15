import { creerSauvegarde, ecouterLeStockage, identifiantDuCompte, type CompteCG, type Sauvegarde, type SdkCG } from "@cdj/kit/crazygames";
import { NAMESPACE_PREFIX } from "@cdj/kit/stockage";
import { gameStorage } from "../src/storage";

// Lot JCG6 — **la sauvegarde du compte de Daily Jump** (le mécanisme est celui du kit, `@cdj/kit/crazygames` : `sauvegarde.ts`, comme Daily Track au lot TCG7). Ce qui suit le compte d'un appareil à l'autre :
// **la progression de la campagne** (`jump:campagne` : niveaux finis, meilleur temps, médaille, fantômes montrés ou non). Le reste reste sur l'appareil (le classement du jour est au serveur). Un invité n'a
// que l'appareil ; le jeu n'est pas modifié (la campagne écrit dans le stockage du jeu, ce module suit ses écritures).
const RETENUES = [/^jump:campagne$/];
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
const niveaux = (o: Enregistrement): Record<string, { t?: unknown }> => (typeof o.n === "object" && o.n !== null && !Array.isArray(o.n) ? (o.n as Record<string, { t?: unknown }>) : {});

/** Deux textes de la même clé : la campagne garde, pour chaque niveau, **le meilleur temps** des deux côtés (un niveau fini ici et pas là reste fini) ; le réglage des fantômes est celui du compte. */
export function fusion(cle: string, local: string, compte: string): string {
  if (cle !== "jump:campagne") return compte;
  const l = json(local);
  const c = json(compte);
  if (!l || !c) return compte;
  const n: Record<string, unknown> = { ...niveaux(l) };
  for (const [place, rc] of Object.entries(niveaux(c))) {
    const rl = n[place] as { t?: unknown } | undefined;
    n[place] = rl && typeof rl.t === "number" && (typeof rc?.t !== "number" || rl.t < rc.t) ? rl : rc;
  }
  return JSON.stringify({ ...c, n });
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
