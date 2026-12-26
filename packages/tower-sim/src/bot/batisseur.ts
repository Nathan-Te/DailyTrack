// Lot T10 — le BÂTISSEUR : une partie bâtie dans un COULOIR (une largeur visée à chaque hauteur), chaque pose essayée pour de vrai avant d'être jouée, **la prochaine rafale comprise**. C'est la brique du bot de l'auteur
// (`bot.ts` : plusieurs couloirs, la meilleure partie gagne) et des joueurs automatiques qui règlent les rafales (`tools/rafales.ts` : le mât, la tour large, le mixte).
//
// À chaque pièce : la surface de la tour (`surface.ts`) donne les poses, de la meilleure à la moins bonne ; les `essais` premières sont jouées sur une COPIE de la partie (`Partie.cloner`, les vraies commandes), la tour se
// calme, puis une rafale d'épreuve souffle (`Partie.eprouver`), de la force et du sens de la prochaine, avec une marge. La pose qui coûte le moins (pièces perdues, penchées, glissement, note géométrique) est jouée.
// Si la vraie rafale se lève juste après cette pièce, c'est elle qu'on regarde passer. Rien n'est tiré au hasard, aucune horloge : deux passages donnent la même partie.
import type { PieceKind } from "../../lab/interface";
import { COMMANDE } from "../constantes";
import type { Partie } from "../partie";
import { forceDeRafale, PARAMS_RAFALES, type ParamsRafales, ticksDUnSens } from "../rafales";
import { CALME_MAX_TICKS, CALME_MIN_TICKS, CALME_VITESSE } from "./constantes";
import { type Couloir, POIDS_SURFACE, type PoidsSurface, poses, surfaceDe } from "./surface";

/** Les quarts de tour qui donnent des formes distinctes : 1 pour O, 2 pour I, S et Z, 4 pour les autres. */
export const ROTATIONS: Readonly<Record<PieceKind, number>> = { O: 1, I: 2, S: 2, Z: 2, T: 4, L: 4, J: 4 };

export interface OptionsBatisseur {
  couloir: Couloir;
  /** Les poses essayées pour de vrai, au plus, par pièce. */
  essais: number;
  /** La force de l'épreuve, en pour cent de celle qu'aurait la rafale maintenant ; et un plancher en ‰ de la pesanteur (0 et 0 : aucune épreuve). */
  margePct: number;
  epreuveMin: number;
  poids?: Partial<PoidsSurface>;
  rafales?: Readonly<ParamsRafales>;
}

/** Les chiffres d'un calcul (pour les mesures) : les poses essayées, les ticks simulés sur des copies. */
export interface Compteurs {
  essais: number;
  ticks: number;
}

/** Une pose visée : l'orientation et le bord gauche (huitièmes). */
export interface Cible {
  rot: number;
  g8: number;
}

/** La commande du tick qui mène la pièce en main vers sa cible : tourner, puis se décaler, puis descendre. */
export function commandeVers(p: Partie, cible: Readonly<Cible>): number {
  if (p.rotActive !== cible.rot) return COMMANDE.TOURNER | COMMANDE.DESCENDRE;
  const ecart = cible.g8 - p.bordGauche8();
  return (ecart > 0 ? COMMANDE.DROITE : ecart < 0 ? COMMANDE.GAUCHE : 0) | COMMANDE.DESCENDRE;
}

/** Le prix d'une pièce perdue, d'une pièce qui se met à pencher, d'un mètre de glissement. */
const PRIX_PERDUE = 10;
const PRIX_PENCHEE = 3;
const PRIX_GLISSEE = 2;
/** Le prix d'un point de note géométrique perdu (`Pose.note`) : on ne troque pas une pose qui remplit le mur contre un piquet pour un glissement de quelques centimètres. */
const PRIX_NOTE = 0.15;
/** Un glissement plus petit que cela (m) ne compte pas. */
const GLISSEE_MIN = 0.05;

/** La cible de la pièce en main (`partie.idActive` ≥ 0). */
export function choisirCible(partie: Partie, o: Readonly<OptionsBatisseur>, n: Compteurs): Cible {
  const p = o.rafales ?? PARAMS_RAFALES;
  const vue = partie.vue();
  const id = partie.idActive;
  const piece = vue.pieces[id]!;
  const liste = poses(surfaceDe(vue.pieces, partie.scenario.plateformeDemi8), piece.kind, piece.taille, ROTATIONS[piece.kind], piece.rot, o.couloir, o.poids ? { ...POIDS_SURFACE, ...o.poids } : POIDS_SURFACE);
  let meilleure: Cible = liste[0] ?? { rot: piece.rot, g8: partie.bordGauche8() };
  if (o.essais <= 0) return meilleure;
  const penchees = partie.penchees();
  const sens = vue.prochaineRafale?.sens ?? 1;
  let cout = Infinity;
  for (const pose of liste.slice(0, o.essais)) {
    const depart = PRIX_NOTE * (liste[0]!.note - pose.note);
    if (depart >= cout) break; // les suivantes partent de plus loin encore
    const c = partie.cloner();
    n.essais++;
    const avancer = (m: number): void => {
      c.avancer(m);
      n.ticks++;
    };
    const prix = (): number => depart + PRIX_PERDUE * (c.nbTombees - partie.nbTombees) + PRIX_PENCHEE * Math.max(0, c.penchees() - penchees);
    for (let k = 0; k < 900 && c.idActive === id; k++) avancer(commandeVers(c, pose));
    c.retenir(true);
    let x: number;
    if (c.rafaleEnCours) {
      // La vraie rafale se lève sur cette pièce : on la regarde passer.
      while (c.rafaleEnCours && prix() < cout) avancer(0);
      x = prix();
    } else {
      for (let t = 0; t < CALME_MAX_TICKS && (t < CALME_MIN_TICKS || c.agitees(CALME_VITESSE) > 0); t++) avancer(0);
      x = prix();
      const force = Math.max(o.epreuveMin, Math.floor((forceDeRafale(c.lecture().hauteurMm, p) * o.margePct) / 100));
      if (x < cout && force > 0 && c.etape === "jeu") {
        const avant = c.vue().pieces;
        c.eprouver(force, sens);
        for (let t = 0; t < 2 * ticksDUnSens(p) && prix() < cout; t++) avancer(0);
        x = prix();
        let glisse = 0;
        for (const q of c.vue().pieces) if (q.etat === "libre" && avant[q.id]) glisse = Math.max(glisse, Math.abs(q.x - avant[q.id]!.x));
        if (glisse > GLISSEE_MIN) x += PRIX_GLISSEE * glisse;
      }
    }
    c.dispose();
    if (x < cout) {
      cout = x;
      meilleure = pose;
    }
  }
  return { rot: meilleure.rot, g8: meilleure.g8 };
}
