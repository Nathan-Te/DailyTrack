// Lot JCG7 — **le look de Jumpy** : les objets (6 de départ ; lot JCG9 : 50 en tout, 44 à gagner, dont 6 paliers d'étoiles et 4 objets du Désert), la table des déblocages et le calcul de ce qui est gagné. **Pur** (aucune lecture de l'heure, aucun hasard,
// aucun import hors de ce paquet) : le serveur s'en sert pour vérifier un look (`apps/api/src/jumpLook.ts`), le jeu pour l'afficher. **Le look n'est qu'un affichage** : il n'entre ni dans la simulation,
// ni dans une rediffusion, ni dans un niveau figé ; aucune version ne change avec lui. Maquette : `docs/jump/maquettes/look.html` ; règles : `docs/jump/look-lot-jcg7.md`.

/** Les six catégories, dans l'ordre de l'écran Look. */
export const CATEGORIES_LOOK = ["corps", "yeux", "chapeau", "trainee", "mort", "arrivee"] as const;
export type CategorieLook = (typeof CATEGORIES_LOOK)[number];

/** Ce qui gagne un objet. `premierNiveau` : finir le niveau 1-1 de la campagne (la maquette disait « finir le tutoriel », que le serveur ne voit pas). */
export type ConditionLook =
  | { t: "depart" }
  | { t: "premierNiveau" }
  | { t: "niveaux"; n: number }
  | { t: "monde"; n: number }
  | { t: "or"; n: number }
  | { t: "diamant"; n: number }
  | { t: "premiere" }
  | { t: "serie"; n: number }
  | { t: "jours"; n: number }
  | { t: "chutes"; n: number }
  | { t: "etoiles"; n: number };

export interface ObjetLook {
  id: string;
  cat: CategorieLook;
  cond: ConditionLook;
}

const O = (id: string, cat: CategorieLook, cond: ConditionLook): ObjetLook => ({ id, cat, cond });

/**
 * La table des objets (maquette MQ2, écran 6), dans l'ordre de l'écran. **Décisions de Nathan (lot JCG7)** : les séries valent **7, 14, 21 et 30 jours** (la maquette disait 3, 7, 14, 30) ;
 * le jaune reste la couleur de départ, sept autres à gagner, **aucun rouge**. Un objet ajouté ou retiré ici change ce que le serveur accepte : c'est une décision.
 */
export const OBJETS_LOOK: readonly ObjetLook[] = [
  // Le look de départ (6).
  O("jaune", "corps", { t: "depart" }),
  O("classiques", "yeux", { t: "depart" }),
  O("aucun", "chapeau", { t: "depart" }),
  O("poussiere", "trainee", { t: "depart" }),
  O("pixels", "mort", { t: "depart" }),
  O("eclat", "arrivee", { t: "depart" }),
  // La campagne (15).
  O("casquette", "chapeau", { t: "premierNiveau" }),
  O("ronds", "yeux", { t: "niveaux", n: 3 }),
  O("menthe", "corps", { t: "niveaux", n: 5 }),
  O("pousse", "chapeau", { t: "monde", n: 1 }),
  O("etincelles", "trainee", { t: "niveaux", n: 10 }),
  O("ciel", "corps", { t: "niveaux", n: 13 }),
  O("bonnet", "chapeau", { t: "monde", n: 2 }),
  O("flocons", "trainee", { t: "niveaux", n: 19 }),
  O("nuage", "mort", { t: "niveaux", n: 22 }),
  O("antenne", "chapeau", { t: "monde", n: 3 }),
  O("notes", "trainee", { t: "niveaux", n: 27 }),
  O("lilas", "corps", { t: "niveaux", n: 30 }),
  O("chat", "chapeau", { t: "monde", n: 4 }),
  O("bulles", "mort", { t: "niveaux", n: 36 }),
  O("lunettes", "yeux", { t: "monde", n: 5 }),
  // Lot JCG9 : le Désert (monde 6) a ses objets (4) : ses niveaux sont les 41ᵉ à 48ᵉ finis.
  O("mirage", "trainee", { t: "niveaux", n: 42 }),
  O("scarabees", "arrivee", { t: "niveaux", n: 45 }),
  O("momie", "mort", { t: "niveaux", n: 47 }),
  O("turban", "chapeau", { t: "monde", n: 6 }),
  // Les médailles (8) : celles de la campagne et du défi du jour, ensemble.
  O("contents", "yeux", { t: "or", n: 3 }),
  O("fete", "chapeau", { t: "or", n: 8 }),
  O("rose", "corps", { t: "or", n: 15 }),
  O("fleurs", "arrivee", { t: "or", n: 24 }),
  O("aureole", "chapeau", { t: "diamant", n: 1 }),
  O("etoiles", "mort", { t: "diamant", n: 5 }),
  O("couronne", "chapeau", { t: "diamant", n: 12 }),
  O("aurore", "corps", { t: "diamant", n: 25 }),
  // Le défi du jour (10).
  O("confettis", "arrivee", { t: "premiere" }),
  O("feuilles", "trainee", { t: "jours", n: 5 }),
  O("os", "corps", { t: "serie", n: 7 }),
  O("citron", "corps", { t: "jours", n: 10 }),
  O("anneaux", "arrivee", { t: "serie", n: 14 }),
  O("etoilesY", "yeux", { t: "serie", n: 21 }),
  O("cyclope", "yeux", { t: "jours", n: 25 }),
  O("feux", "arrivee", { t: "serie", n: 30 }),
  O("haut", "chapeau", { t: "jours", n: 60 }),
  O("prisme", "trainee", { t: "jours", n: 100 }),
  // Les chutes (1).
  O("fantome", "mort", { t: "chutes", n: 250 }),
  // Lot JCG9 — les étoiles de la campagne (6) : 24, 48, 72, 96, 120 et 144 étoiles (sur 144, trois par niveau).
  O("scintille", "trainee", { t: "etoiles", n: 24 }),
  O("croissant", "chapeau", { t: "etoiles", n: 48 }),
  O("constellation", "arrivee", { t: "etoiles", n: 72 }),
  O("comete", "mort", { t: "etoiles", n: 96 }),
  O("diademe", "chapeau", { t: "etoiles", n: 120 }),
  O("galaxie", "yeux", { t: "etoiles", n: 144 }),
];

/** Lot JCG9 : les paliers d'étoiles du look (24, 48, 72, 96, 120, 144). */
export const PALIERS_ETOILES: readonly number[] = OBJETS_LOOK.flatMap((o) => (o.cond.t === "etoiles" ? [o.cond.n] : []));

/** Les objets à gagner (hors look de départ) : 34. */
export const OBJETS_A_GAGNER = OBJETS_LOOK.filter((o) => o.cond.t !== "depart").length;

const PAR_ID = new Map(OBJETS_LOOK.map((o) => [o.id, o]));
export const objetLook = (id: string): ObjetLook | undefined => PAR_ID.get(id);

/** D'où vient un objet (les rubriques de la table). */
export type SourceLook = "depart" | "campagne" | "medailles" | "jour" | "chutes" | "etoiles";
export function sourceLook(o: ObjetLook): SourceLook {
  switch (o.cond.t) {
    case "depart":
      return "depart";
    case "premierNiveau":
    case "niveaux":
    case "monde":
      return "campagne";
    case "or":
    case "diamant":
      return "medailles";
    case "premiere":
    case "serie":
    case "jours":
      return "jour";
    case "chutes":
      return "chutes";
    case "etoiles":
      return "etoiles";
  }
}

/**
 * Les couleurs du corps (0xRRGGBB). **Le jaune est celui du personnage** (`PLAYER` de `@cdj/visuels/plateformes`, vérifié par un test du jeu) ; aucune n'est rouge (le rouge est réservé aux dangers) ;
 * chacune contraste ≥ 3:1 avec le fond et les tuiles des cinq premiers thèmes ; **sur le Désert (lot JCG8), les corps qui ne sont pas jaunes y atteignent 3:1 par un cerne sombre fin** (`apps/jump/test/lisible.ts`, `corpsDesert.test.ts`). L'aurore passe d'une teinte à l'autre (`AURORE`).
 */
export const COULEURS_CORPS: Readonly<Record<string, number | "aurore">> = {
  jaune: 0xffd23f,
  menthe: 0x5ee2a0,
  ciel: 0x55bfff,
  lilas: 0xc3a0ff,
  rose: 0xff8ec8,
  os: 0xf1ece0,
  citron: 0xb5ec3a,
  aurore: "aurore",
};
/** Les teintes de l'aurore, dans l'ordre où elles passent. */
export const AURORE: readonly number[] = [0x5ee2a0, 0x55bfff, 0xc3a0ff, 0xff8ec8];

/** Un look : un objet par catégorie. */
export type Look = Record<CategorieLook, string>;
export const LOOK_DEFAUT: Readonly<Look> = { corps: "jaune", yeux: "classiques", chapeau: "aucun", trainee: "poussiere", mort: "pixels", arrivee: "eclat" };
export const estLookDefaut = (l: Look): boolean => CATEGORIES_LOOK.every((c) => l[c] === LOOK_DEFAUT[c]);

/** Un look lu d'ailleurs (stockage, corps d'une requête) : chaque catégorie inconnue ou mal remplie reprend celle de départ. Jamais d'exception. */
export function lireLook(brut: unknown): Look {
  const out: Look = { ...LOOK_DEFAUT };
  if (typeof brut !== "object" || brut === null || Array.isArray(brut)) return out;
  const o = brut as Record<string, unknown>;
  for (const c of CATEGORIES_LOOK) {
    const v = o[c];
    if (typeof v === "string" && PAR_ID.get(v)?.cat === c) out[c] = v;
  }
  return out;
}

/** Un look envoyé est-il bien formé (chaque catégorie présente, chaque objet de sa catégorie, rien d'autre) ? */
export function lookBienForme(brut: unknown): brut is Look {
  if (typeof brut !== "object" || brut === null || Array.isArray(brut)) return false;
  const o = brut as Record<string, unknown>;
  if (Object.keys(o).length !== CATEGORIES_LOOK.length) return false;
  return CATEGORIES_LOOK.every((c) => typeof o[c] === "string" && PAR_ID.get(o[c] as string)?.cat === c);
}

/** Où en est un joueur : ce que la table lit. */
export interface ProgresLook {
  /** Le niveau 1-1 de la campagne est fini. */
  premierNiveau: boolean;
  /** Niveaux de la campagne finis (0 à 40). */
  niveaux: number;
  /** Les mondes finis en entier (numéros 1 à 6). */
  mondes: number[];
  /** Médailles d'or ou mieux (Diamant compris), campagne et défi du jour ensemble. */
  or: number;
  /** Diamants, campagne et défi du jour ensemble. */
  diamant: number;
  /** Défis du jour finis (un par jour). */
  jours: number;
  /** La plus longue série de jours finis d'affilée (jamais perdue : le record). */
  serie: number;
  /** Chutes comptées (morts du défi du jour et de la campagne). */
  chutes: number;
  /** Lot JCG9 : étoiles de la campagne acquises (0 à 144) : celles de chaque niveau, ramassées dans une partie arrivée, jamais perdues. */
  etoiles: number;
}
export const PROGRES_VIDE: Readonly<ProgresLook> = { premierNiveau: false, niveaux: 0, mondes: [], or: 0, diamant: 0, jours: 0, serie: 0, chutes: 0, etoiles: 0 };

/** La campagne : 6 mondes de 8 niveaux (`campagne-jump.json` ; un test compare). Lot JCG8 : le Désert est le sixième ; ses niveaux comptent dans « niveaux finis » et dans les médailles ; lot JCG9 : il a ses 4 objets. */
export const MONDES_LOOK = 6;
export const NIVEAUX_PAR_MONDE_LOOK = 8;
const PLACE = /^([1-9])-([1-9])$/;

/** Une médaille, telle que le classement la nomme (`author` : le Diamant). */
export type MedailleLook = "author" | "gold" | "silver" | "bronze" | null;

/** Lot JCG9 : le nombre d'étoiles d'un masque (les trois bits bas ; tout autre bit est ignoré). */
export function compterEtoiles(masque: number): number {
  const m = Number.isInteger(masque) ? masque & 7 : 0;
  return (m & 1) + ((m >> 1) & 1) + ((m >> 2) & 1);
}

/** La plus longue suite de jours consécutifs (numéros de jour) d'une liste, doublons ignorés. */
export function meilleureSerie(jours: Iterable<number>): number {
  const tries = [...new Set(jours)].filter((d) => Number.isInteger(d)).sort((a, b) => a - b);
  let best = 0;
  let cur = 0;
  for (let i = 0; i < tries.length; i++) {
    cur = i > 0 && tries[i] === tries[i - 1]! + 1 ? cur + 1 : 1;
    if (cur > best) best = cur;
  }
  return best;
}

/** Ce qu'il faut pour calculer un avancement : les niveaux finis (« 2-4 »), leur médaille et leurs étoiles acquises (le masque : bit `n − 1` pour l'étoile `n`, absent : aucune), les jours finis (numéros) et leur médaille, les chutes. */
export interface EntreeProgres {
  niveaux: Iterable<{ place: string; medaille: MedailleLook; etoiles?: number }>;
  jours: Iterable<{ jour: number; medaille: MedailleLook }>;
  chutes: number;
}

/** L'avancement d'un joueur d'après ses parties : la seule règle, la même pour le serveur et le jeu. */
export function progresLook(e: EntreeProgres): ProgresLook {
  const places = new Set<string>();
  let or = 0;
  let diamant = 0;
  let etoiles = 0;
  for (const n of e.niveaux) {
    const m = PLACE.exec(n.place);
    if (!m || Number(m[1]) > MONDES_LOOK || Number(m[2]) > NIVEAUX_PAR_MONDE_LOOK || places.has(n.place)) continue;
    places.add(n.place);
    etoiles += compterEtoiles(n.etoiles ?? 0);
    if (n.medaille === "author" || n.medaille === "gold") or++;
    if (n.medaille === "author") diamant++;
  }
  const jours = new Set<number>();
  for (const j of e.jours) {
    if (!Number.isInteger(j.jour) || jours.has(j.jour)) continue;
    jours.add(j.jour);
    if (j.medaille === "author" || j.medaille === "gold") or++;
    if (j.medaille === "author") diamant++;
  }
  const mondes: number[] = [];
  for (let w = 1; w <= MONDES_LOOK; w++) {
    let tous = true;
    for (let n = 1; n <= NIVEAUX_PAR_MONDE_LOOK; n++) if (!places.has(`${w}-${n}`)) tous = false;
    if (tous) mondes.push(w);
  }
  return { premierNiveau: places.has("1-1"), niveaux: places.size, mondes, or, diamant, jours: jours.size, serie: meilleureSerie(jours), chutes: Math.max(0, Math.floor(e.chutes) || 0), etoiles };
}

/** L'avancement vers un objet (`fait` sur `n`) ; `null` pour un objet de départ. */
export function avancementLook(o: ObjetLook, p: ProgresLook): { fait: number; n: number } | null {
  const c = o.cond;
  switch (c.t) {
    case "depart":
      return null;
    case "premierNiveau":
      return { fait: p.premierNiveau ? 1 : 0, n: 1 };
    case "premiere":
      return { fait: Math.min(1, p.jours), n: 1 };
    case "monde": {
      // Les niveaux finis du monde : l'avancement se lit niveau par niveau.
      return { fait: p.mondes.includes(c.n) ? NIVEAUX_PAR_MONDE_LOOK : Math.min(NIVEAUX_PAR_MONDE_LOOK - 1, Math.max(0, p.niveaux - (c.n - 1) * NIVEAUX_PAR_MONDE_LOOK)), n: NIVEAUX_PAR_MONDE_LOOK };
    }
    default:
      return { fait: Math.min(c.n, p[c.t]), n: c.n };
  }
}

export const gagneLook = (o: ObjetLook, p: ProgresLook): boolean => {
  const a = avancementLook(o, p);
  return a === null || a.fait >= a.n;
};

/** Les objets gagnés (départ compris), dans l'ordre de la table. */
export const objetsGagnes = (p: ProgresLook): string[] => OBJETS_LOOK.filter((o) => gagneLook(o, p)).map((o) => o.id);

/** Le nombre d'objets gagnés hors départ (le « 12 / 34 » du menu). */
export const nombreGagnes = (gagnes: Iterable<string>): number => {
  let n = 0;
  for (const id of gagnes) if (PAR_ID.get(id) && PAR_ID.get(id)!.cond.t !== "depart") n++;
  return n;
};

/** La première catégorie d'un look qui porte un objet non gagné, ou `null` : le look est permis. */
export function lookRefuse(look: Look, gagnes: ReadonlySet<string>): CategorieLook | null {
  for (const c of CATEGORIES_LOOK) if (!gagnes.has(look[c])) return c;
  return null;
}
