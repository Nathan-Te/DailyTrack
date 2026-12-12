import { creerSauvegarde, ecouterLeStockage, identifiantDuCompte, type CompteCG, type Sauvegarde, type SdkCG } from "@cdj/kit/crazygames";
import { NAMESPACE_PREFIX } from "@cdj/kit/stockage";
import { gameStorage } from "../src/storage";

// Lot TCG7 — **la sauvegarde du compte de Daily Track** (le mécanisme est celui du kit, `@cdj/kit/crazygames` : `sauvegarde.ts`). Ce qui suit le compte d'un appareil à l'autre : **la campagne** (les records de
// ses circuits : temps, rediffusions, donc médailles et voitures débloquées), **la voiture et la couleur choisies**, **les réglages** (le jeu, le son, la musique, les commandes). Ce qui reste sur l'appareil :
// les réglages d'appareil (qualité, tactile, caméra), les records du Défi du jour (le serveur les garde et les rend), la langue (celle de CrazyGames). Un invité n'a que l'appareil.
const RETENUES = [/^cdj:best:campagne-/, /^cdj:settings$/, /^cdj:audio$/, /^cdj:musique$/, /^cdj:commandes:track$/, /^cdj:track:garage$/];
export const retenue = (cle: string): boolean => RETENUES.some((r) => r.test(cle));
const CLE_COMPTE = "cdj:cg:compte";

const json = (t: string): Record<string, unknown> | null => {
  try {
    const o = JSON.parse(t) as unknown;
    return typeof o === "object" && o !== null && !Array.isArray(o) ? (o as Record<string, unknown>) : null;
  } catch {
    return null;
  }
};

/** Deux textes de la même clé : un record se garde s'il est meilleur ; les réglages se complètent (ceux du compte gagnent, le tutoriel fait reste fait) ; sinon, le compte. */
export function fusion(cle: string, local: string, compte: string): string {
  const l = json(local);
  const c = json(compte);
  if (!l || !c) return compte;
  if (cle.startsWith("cdj:best:")) {
    const ml = typeof l.ms === "number" ? l.ms : Infinity;
    const mc = typeof c.ms === "number" ? c.ms : Infinity;
    return ml < mc ? local : compte;
  }
  if (cle === "cdj:settings") return JSON.stringify({ ...l, ...c, ...(l.tutoriel === true ? { tutoriel: true } : {}) });
  return compte;
}

/** Sans sa rediffusion (le plus gros d'un record) : quand la sauvegarde approche la limite de CrazyGames (1 Mo), les records la perdent d'abord (le temps et les médailles restent). */
export function alleger(cle: string, texte: string): string {
  if (!cle.startsWith("cdj:best:")) return texte;
  const o = json(texte);
  if (!o) return texte;
  delete o.replay;
  return JSON.stringify(o);
}

/**
 * Installe la sauvegarde pour un joueur connecté (un invité : rien, tout reste sur l'appareil) : fusionne celle du compte **avant** que le jeu ne lise son stockage, puis suit ses écritures. Rend le
 * `noter` des écritures du stockage (avec ce que la fête de `happytime` en fait), dans tous les cas.
 */
export async function installerLaSauvegarde(sdk: SdkCG | null, compte: CompteCG, ecoutes: ((cle: string) => void)[]): Promise<Sauvegarde | null> {
  let sauvegarde: Sauvegarde | null = null;
  const donnees = sdk?.data;
  const jeton = compte.utilisateur() ? await compte.jeton() : null;
  const id = identifiantDuCompte(jeton);
  if (donnees && id) {
    try {
      sauvegarde = creerSauvegarde({
        donnees,
        stockage: gameStorage,
        retenue,
        fusion,
        alleger,
        compteDeLAppareil: { lire: () => gameStorage().getItem(CLE_COMPTE), ecrire: (c) => gameStorage().setItem(CLE_COMPTE, c) },
      });
      sauvegarde.reprendre(id);
    } catch {
      sauvegarde = null;
    }
  }
  ecouterLeStockage((cle) => {
    sauvegarde?.noter(cle);
    for (const f of ecoutes) f(cle);
  }, NAMESPACE_PREFIX);
  // Une page qui se cache (onglet, fermeture) écrit tout de suite ce qui attendait.
  if (sauvegarde) {
    const ecrire = (): void => sauvegarde!.enregistrer();
    document.addEventListener("visibilitychange", () => document.visibilityState === "hidden" && ecrire());
    addEventListener("pagehide", ecrire);
  }
  return sauvegarde;
}
