// Lot TCG7 — **la sauvegarde du compte** : pour un joueur connecté, la progression d'un jeu publié sur CrazyGames passe par le module `data` du SDK (celui qui suit le compte d'un appareil à l'autre) ;
// pour un invité, elle reste sur l'appareil (le stockage du jeu). **Règle pour tout jeu suivant** : le jeu n'est pas modifié, l'entrée du build (`apps/<jeu>/crazygames/entree.ts`) installe ce module.
//
// Un seul objet est écrit dans `data` : `{ v: 1, cles: { <clé du jeu>: <texte> } }` (au plus 1 Mo en tout, limite de CrazyGames : au-delà ses sauvegardes s'arrêtent, on retire d'abord ce qui peut l'être).
//   - **Au démarrage** (`reprendre`) : la sauvegarde du compte est fusionnée avec ce que l'appareil a (la progression d'un invité rejoint son compte) : le compte gagne, sauf pour les clés que le jeu sait
//     fusionner (`fusion` : un record se garde s'il est meilleur). Un autre compte que celui qui a rempli l'appareil le **vide d'abord** (la progression de A ne passe jamais chez B).
//   - **Ensuite** (`suivre`) : toute écriture d'une clé retenue dans le stockage du navigateur planifie une sauvegarde (1,5 s après la dernière, tout de suite quand la page se cache).
// Le module `data` peut être désactivé pour un jeu (« Progress Save » non coché à la soumission) et lève alors `dataModuleDisabled` : tout reste sur l'appareil, rien ne casse.

/** Ce que le module `data` du SDK sait faire (la même interface que `localStorage`, texte seulement). */
export interface DonneesSdk {
  getItem(cle: string): string | null;
  setItem(cle: string, valeur: string): void;
  removeItem(cle: string): void;
}

type Stockage = Pick<Storage, "getItem" | "setItem" | "removeItem" | "key" | "length">;

export interface OptionsSauvegarde {
  /** Le module `data` (`sdk.data`). */
  donnees: DonneesSdk;
  /** Le stockage du jeu, clés logiques (celui que le jeu lit : `gameStorage()`). */
  stockage: () => Stockage;
  /** Les clés qui font partie de la progression (le reste d'un appareil — qualité, tactile, caméra — ne suit pas le compte). */
  retenue: (cle: string) => boolean;
  /** Une clé présente des deux côtés : le texte à garder (par défaut, celui du compte). */
  fusion?: (cle: string, local: string, compte: string) => string;
  /** Retire ce qui est facultatif d'une clé quand la sauvegarde est trop grosse (un record sans sa rediffusion) ; par défaut rien. */
  alleger?: (cle: string, texte: string) => string;
  /** La clé de la sauvegarde dans `data`. */
  cle?: string;
  /** Le compte pour lequel l'appareil est rempli : `null` tant qu'aucun. */
  compteDeLAppareil: { lire(): string | null; ecrire(id: string): void };
  /** Le plafond en octets de la sauvegarde sérialisée (défaut : 900 000, la limite est 1 048 576). */
  max?: number;
  /** Délai de regroupement des écritures (ms, défaut 1500). */
  delaiMs?: number;
}

export const CLE_SAUVEGARDE = "cdj-sauvegarde";
export const SAUVEGARDE_MAX = 900_000;

interface Forme {
  v: 1;
  cles: Record<string, string>;
}

/** L'objet de la sauvegarde (jamais d'exception : illisible = vide). */
export function lireSauvegarde(donnees: DonneesSdk, cle = CLE_SAUVEGARDE): Forme {
  try {
    const brut = donnees.getItem(cle);
    if (!brut) return { v: 1, cles: {} };
    const o = JSON.parse(brut) as Partial<Forme>;
    if (o.v !== 1 || typeof o.cles !== "object" || o.cles === null) return { v: 1, cles: {} };
    const cles: Record<string, string> = {};
    for (const [k, v] of Object.entries(o.cles)) if (typeof v === "string") cles[k] = v;
    return { v: 1, cles };
  } catch {
    return { v: 1, cles: {} };
  }
}

/** L'identifiant du compte dans un jeton CrazyGames (`userId`, lu sans vérifier la signature : le serveur la vérifie), `null` si illisible. */
export function identifiantDuCompte(jeton: string | null): string | null {
  if (!jeton) return null;
  try {
    const corps = jeton.split(".")[1] ?? "";
    const json = atob(corps.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(corps.length / 4) * 4, "="));
    const id = (JSON.parse(json) as { userId?: unknown }).userId;
    return typeof id === "string" && id !== "" ? id : null;
  } catch {
    return null;
  }
}

export interface Sauvegarde {
  /** Fusionne la sauvegarde du compte avec l'appareil, puis écrit la somme dans les deux. À appeler **avant** que le jeu ne lise son stockage. */
  reprendre(compte: string): void;
  /** Écrit tout de suite (page cachée, avant un rechargement). */
  enregistrer(): void;
  /** Une clé du stockage vient de changer : planifie l'écriture. */
  noter(cle: string): void;
}

export function creerSauvegarde(o: OptionsSauvegarde): Sauvegarde {
  const cle = o.cle ?? CLE_SAUVEGARDE;
  const max = o.max ?? SAUVEGARDE_MAX;
  let minuteur: ReturnType<typeof setTimeout> | null = null;
  let actif = false;
  const clesRetenues = (): string[] => {
    const s = o.stockage();
    const out: string[] = [];
    for (let i = 0; i < s.length; i++) {
      const k = s.key(i);
      if (k !== null && o.retenue(k)) out.push(k);
    }
    return out;
  };
  const construire = (alleger: boolean): string => {
    const s = o.stockage();
    const cles: Record<string, string> = {};
    for (const k of clesRetenues()) {
      const v = s.getItem(k);
      if (v !== null) cles[k] = alleger && o.alleger ? o.alleger(k, v) : v;
    }
    return JSON.stringify({ v: 1, cles } satisfies Forme);
  };
  const enregistrer = (): void => {
    if (!actif) return;
    if (minuteur !== null) clearTimeout(minuteur);
    minuteur = null;
    try {
      let texte = construire(false);
      if (texte.length > max) texte = construire(true);
      if (texte.length > max) return; // trop gros même allégé : on ne touche pas à la sauvegarde (elle serait refusée)
      o.donnees.setItem(cle, texte);
    } catch {
      /* module désactivé ou refusé : la progression reste sur l'appareil */
    }
  };
  return {
    enregistrer,
    reprendre(compte) {
      try {
        const s = o.stockage();
        if (o.compteDeLAppareil.lire() !== null && o.compteDeLAppareil.lire() !== compte) for (const k of clesRetenues()) s.removeItem(k); // l'appareil était celui d'un autre compte
        const distant = lireSauvegarde(o.donnees, cle);
        for (const [k, v] of Object.entries(distant.cles)) {
          if (!o.retenue(k)) continue;
          const local = s.getItem(k);
          s.setItem(k, local === null ? v : (o.fusion?.(k, local, v) ?? v));
        }
        o.compteDeLAppareil.ecrire(compte);
      } catch {
        /* stockage refusé : on joue sans mémoire */
      }
      actif = true;
      enregistrer();
    },
    noter(k) {
      if (!actif || !o.retenue(k) || minuteur !== null) return;
      minuteur = setTimeout(enregistrer, o.delaiMs ?? 1500);
    },
  };
}

/**
 * Écoute les écritures du stockage du navigateur (`setItem` / `removeItem` de `localStorage`) et les remonte à `noter` : le jeu n'est pas modifié, il écrit comme avant. `prefixe` : le préfixe
 * physique du jeu (`NAMESPACE_PREFIX`, vide en production), retiré avant de nommer la clé.
 */
export function ecouterLeStockage(noter: (cle: string) => void, prefixe = "", fenetre: Pick<Window, "localStorage"> & { Storage?: { prototype: Storage } } = window): void {
  const proto = fenetre.Storage?.prototype;
  if (!proto) return;
  const local = fenetre.localStorage;
  for (const nom of ["setItem", "removeItem"] as const) {
    const origine = proto[nom];
    proto[nom] = function (this: Storage, k: string, v?: string): void {
      (origine as (a: string, b?: string) => void).call(this, k, v);
      if (this === local && typeof k === "string" && k.startsWith(prefixe)) noter(k.slice(prefixe.length));
    } as Storage["setItem"];
  }
}
