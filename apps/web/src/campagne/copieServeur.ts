import { call, type ApiResult } from "@cdj/profile";
import { CLE_COPIE_SERVEUR, lireCopieServeur } from "./campagneLogique";

// Lot PDJ1 — **la progression de la campagne suit le joueur** (Du Jour, parcours) : au chargement du menu et de l'écran de la campagne, le jeu lit ses meilleurs temps par circuit au serveur
// (`GET /api/campagne/me`, lot PCG2 : un temps par circuit, rejoué par le serveur) et **en garde une copie sur l'appareil** (`cdj:campagne:serveur`), que `lireProgression` ajoute aux records de
// l'appareil. Hors ligne ou refusé : on garde la copie d'avant (et les records), rien ne casse. **La copie ne fait que s'améliorer** : par circuit, le meilleur temps connu l'emporte (une réponse plus
// pauvre ne fait jamais reculer la progression ni reverrouiller une voiture). Chargé à la demande avec le menu : rien au premier chargement. Aucun identifiant ne quitte l'en-tête.

interface Reponse {
  circuits: { circuit: string; ms: number }[];
}

/** Fusionne la réponse du serveur dans la copie : le meilleur temps par circuit. Pur (testé). */
export function fusionnerCopie(copie: readonly { coupe: number; circuit: number; ms: number }[], serveur: readonly { circuit: string; ms: number }[]): { circuit: string; ms: number }[] {
  const meilleurs = new Map<string, number>();
  const noter = (k: string, ms: number) => {
    if (!(meilleurs.get(k)! <= ms)) meilleurs.set(k, ms);
  };
  for (const t of copie) noter(`${t.coupe + 1}-${t.circuit + 1}`, t.ms);
  for (const t of serveur) if (typeof t.circuit === "string" && /^(10|[1-9])-[1-5]$/.test(t.circuit) && typeof t.ms === "number" && Number.isFinite(t.ms) && t.ms > 0) noter(t.circuit, t.ms);
  return [...meilleurs].sort(([a], [b]) => (a < b ? -1 : 1)).map(([circuit, ms]) => ({ circuit, ms }));
}

/** Lit la progression du serveur et met la copie à jour ; vrai si la copie a changé (l'écran se redessine). Jamais d'exception : hors ligne, faux. */
export async function synchroniserCampagne(base: string, playerId: string, stockage: Pick<Storage, "getItem" | "setItem">): Promise<boolean> {
  let r: ApiResult<Reponse>;
  try {
    r = await call<Reponse>(base, "GET", "/api/campagne/me", undefined, 4000, { "X-Player-Id": playerId }); // jamais dans l'adresse (lot 32)
  } catch {
    return false;
  }
  if (!r.ok || !Array.isArray(r.data.circuits)) return false;
  const avant = JSON.stringify(lireCopieServeur(stockage).map((t) => ({ circuit: `${t.coupe + 1}-${t.circuit + 1}`, ms: t.ms })));
  const apres = fusionnerCopie(lireCopieServeur(stockage), r.data.circuits);
  const texte = JSON.stringify(apres);
  if (texte === avant) return false;
  try {
    stockage.setItem(CLE_COPIE_SERVEUR, texte);
  } catch {
    return false; // stockage bloqué : la progression reste celle des records
  }
  return true;
}
