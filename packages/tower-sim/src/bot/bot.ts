// Le bot de l'auteur (lot T3 ; **lot T10 : il bâtit large et anticipe la rafale**). Il joue une vraie partie (celle d'un jour), dont la rediffusion est la preuve de l'auteur et dont la hauteur est le Diamant.
//
// À chaque pièce il choisit une pose dans un COULOIR (large en bas, étroit en haut) et l'essaie sur une copie de la partie, la prochaine rafale comprise (`batisseur.ts`), puis joue les vraies commandes (tourner, déplacer,
// descendre). Rien n'est tiré au hasard : deux passages donnent la même preuve. Les paliers et leurs effets s'appliquent au bot comme au joueur (les copies les portent).
//
// **Le bot joue comme un joueur : il ne pose une pièce que là où un joueur la voit** (`PROFONDEUR_VISIBLE_MM` sous le sommet, vérifié par `poses`), et **jeter une pièce à la mer n'existe pas** : le Diamant est la hauteur où
// finit une vraie partie, effondrements compris.
import { Partie, type Resultat, type Scenario } from "../partie";
import type { Rapier } from "../rapier";
import { enregistrer, type Rediffusion } from "../rediffusion";
import { choisirCible, commandeVers, type Compteurs } from "./batisseur";
import { BUDGET_TICKS, EPREUVE_MARGE_PCT, EPREUVE_MIN, ESSAIS_PAR_PIECE, SATISFAIT_MM } from "./constantes";
import { couloirPar } from "./surface";

export { type Compteurs, ROTATIONS } from "./batisseur";

export interface OptionsBot {
  /** Le couloir, par points [hauteur, largeur] en mètres ; une largeur de 0 : celle de la plateforme. */
  profil: readonly (readonly [number, number])[];
  essais: number;
  /**
   * Pour les MESURES seulement (un joueur imparfait, `tools/mesures-t3.ts`) : le décalage, en demi-cases, appliqué au coup retenu de la pièce `numero` (0 : aucun). Le bot de l'auteur n'en a jamais.
   */
  decalage?: (numero: number) => number;
  /** Le plafond de ticks de calcul de cette partie (voir `BUDGET_TICKS`) : au-delà, le calcul est abandonné (`bot` rend `null`) — réservé aux reprises. Absent : aucun plafond. */
  plafondTicks?: number;
}

/** Les réglages essayés l'un après l'autre quand le résultat est médiocre : trois façons de se resserrer en montant. Le premier est le réglage ordinaire. */
export const VARIANTES_BOT: readonly Readonly<OptionsBot>[] = [
  { profil: [[0, 0], [8, 0], [22, 3], [30, 2]], essais: ESSAIS_PAR_PIECE },
  { profil: [[0, 0], [12, 0], [26, 3], [34, 2]], essais: ESSAIS_PAR_PIECE },
  { profil: [[0, 0]], essais: ESSAIS_PAR_PIECE },
];
export const OPTIONS_BOT: Readonly<OptionsBot> = VARIANTES_BOT[0]!;

export interface ResultatBot {
  rediffusion: Rediffusion;
  resultat: Resultat;
  compteurs: Compteurs;
}

/**
 * Joue le jour (ou le scénario) `contenu`. Un générateur : il rend la main à chaque pièce lâchée en rendant ses masques de commandes (un par tick, jusqu'au lâcher de la pièce, l'attente d'une rafale comprise), de quoi la jouer
 * à l'écran ; la valeur finale est la preuve, le résultat et les compteurs — **`null` si le plafond de ticks (`options.plafondTicks`) a coupé le calcul** : une partie non finie n'est pas une preuve. La partie est jouée
 * jusqu'au bout, comme celle d'un joueur. `R` est le module Rapier chargé.
 */
export function* bot(R: Rapier, contenu: Scenario, options: Readonly<OptionsBot> = OPTIONS_BOT): Generator<number[], ResultatBot | null> {
  const partie = new Partie(R, contenu);
  const compteurs: Compteurs = { essais: 0, ticks: 0 };
  const large = contenu.plateformeDemi8 / 4;
  const couloir = couloirPar(options.profil.map(([h, l]) => [h, l === 0 ? large : l] as const));
  try {
    for (let numero = 0; partie.etape === "jeu"; numero++) {
      if (options.plafondTicks !== undefined && compteurs.ticks > options.plafondTicks) return null;
      const masques: number[] = [];
      const jouer = (m: number): void => {
        masques.push(m);
        partie.avancer(m);
      };
      // Une rafale souffle, ou la pièce n'est pas encore née : le bot attend, comme un joueur.
      while (partie.idActive < 0 && partie.etape === "jeu") jouer(0);
      const id = partie.idActive;
      if (id >= 0) {
        const cible = choisirCible(partie, { couloir, essais: options.essais, margePct: EPREUVE_MARGE_PCT, epreuveMin: EPREUVE_MIN }, compteurs);
        cible.g8 += 4 * (options.decalage?.(numero) ?? 0);
        while (partie.idActive === id && partie.etape === "jeu") jouer(commandeVers(partie, cible));
      }
      yield masques;
    }
    while (partie.etape !== "fini") partie.avancer(0);
    return { rediffusion: enregistrer(partie), resultat: partie.resultat()!, compteurs };
  } finally {
    partie.dispose();
  }
}

/** Le jour d'un trait, avec ou sans plafond : `null` seulement si le plafond a coupé le calcul. */
export function essayerBot(R: Rapier, contenu: Scenario, options: Readonly<OptionsBot> = OPTIONS_BOT): ResultatBot | null {
  const g = bot(R, contenu, options);
  for (;;) {
    const n = g.next();
    if (n.done) return n.value;
  }
}

/** Le jour d'un trait, sans plafond : les commandes de chaque pièce sont jetées, on garde la preuve et le résultat. */
export function jouerBot(R: Rapier, contenu: Scenario, options: Readonly<OptionsBot> = OPTIONS_BOT): ResultatBot {
  const r = essayerBot(R, contenu, { ...options, plafondTicks: undefined });
  return r!;
}

export interface ResultatRobuste extends ResultatBot {
  /** Le rang de la variante qui a donné la preuve (0 : le réglage ordinaire). */
  variante: number;
  /** Le total de ticks de calcul de toutes les variantes essayées. */
  ticksTotal: number;
}

/**
 * Le Diamant d'un jour : si le réglage ordinaire donne moins de `SATISFAIT_MM` (une tour qui s'effondre dès les premières pièces), on essaie les variantes suivantes et on garde la meilleure
 * preuve (la première à égalité). **Le total est plafonné en ticks de calcul** (`BUDGET_TICKS`, pas en secondes : aucune horloge) pour rester sous les 90 s d'une journée sur un cœur.
 * `premier` : le résultat du réglage ordinaire s'il a déjà été calculé (le Web Worker le calcule en le montrant pièce par pièce).
 */
export function jouerBotRobuste(
  R: Rapier,
  contenu: Scenario,
  premier: ResultatBot = jouerBot(R, contenu, VARIANTES_BOT[0]!),
  /** Pour les tests seulement : un autre seuil de satisfaction et un autre budget de ticks. */
  limites: { satisfaitMm: number; budgetTicks: number } = { satisfaitMm: SATISFAIT_MM, budgetTicks: BUDGET_TICKS },
): ResultatRobuste {
  let meilleur: ResultatRobuste = { ...premier, variante: 0, ticksTotal: premier.compteurs.ticks };
  for (let v = 1; v < VARIANTES_BOT.length && meilleur.resultat.hauteurMm < limites.satisfaitMm; v++) {
    const reste = limites.budgetTicks - meilleur.ticksTotal;
    if (reste <= 0) break;
    const r = essayerBot(R, contenu, { ...VARIANTES_BOT[v]!, plafondTicks: reste });
    if (r === null) return { ...meilleur, ticksTotal: limites.budgetTicks }; // le budget est épuisé au milieu de cette variante : abandonnée, elle n'a pas de preuve
    const total = meilleur.ticksTotal + r.compteurs.ticks;
    meilleur = r.resultat.hauteurMm > meilleur.resultat.hauteurMm ? { ...r, variante: v, ticksTotal: total } : { ...meilleur, ticksTotal: total };
  }
  return meilleur;
}
