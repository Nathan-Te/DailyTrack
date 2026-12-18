// Lot TCG11b — **les pièces sur la voiture du jeu** (le pilote de `VoitureEnJeu`, chargé à la demande dès qu'une pièce est montrée) : jantes, autocollants (uniformes du nuancier de
// livrée) et accessoires (flammes, traînée, plaque posées sur la voiture qu'on voit). Tout ce que `enJeu.ts` (premier chargement) n'a pas à porter : il ne garde qu'un chargement
// et trois appels. `piecesAspect.ts` dit à quoi ressemble chaque pièce, `accessoires.ts` les dessine.
import type { PaletteName, PiecesEquipees } from "@cdj/sim";
import type { Object3D, Vector3, WebGLRenderer } from "three";
import { creerAccessoires, type Accessoires } from "./accessoires";
import { PALETTE } from "./livree";
import type { OptionsVoiture, Voiture } from "./modele";
import { refletsSurVoiture } from "./persoEnv";
import { cleHabillage, habillage, peintureDe } from "./persoHabillage";
import { bandeAutocollants, dessinerAutocollant, jantesFini, rangAutocollant } from "./piecesAspect";

export interface EffetsPermis {
  traine: boolean;
  actif: boolean;
  /** « Réduire les effets » : flammes et traînée atténuées, pas de pétarades (les néons restent). Lot TCG11d. */
  attenue?: boolean;
  /** Niveau de qualité le plus bas : une traînée plus courte. Lot TCG11d. */
  legere?: boolean;
}

/** L'état de la voiture à chaque image ; `reflets` : la voiture se regarde sans que la scène lui donne des reflets (lot TCG11c). */
export interface EtatAnimation {
  vitesse: number;
  boost: boolean;
  turbo: boolean;
  echelle: number;
  force: boolean;
  /** La position de la caméra : les rubans de la traînée se tournent vers elle. */
  camera?: Vector3;
  /** Lot TCG11d : le Garage montre le super turbo ; l'accélérateur (0 à 1) ; la nuit de la scène (0 à 1) ; le niveau sonore du jeu (pétarades). */
  forceSuper?: boolean;
  gaz?: number;
  regime?: number;
  nuit?: number;
  volume?: number;
  reflets?: false | [WebGLRenderer, PaletteName, string];
}

export class PiecesEnJeu {
  private readonly accessoires: Accessoires = creerAccessoires();
  private sur: object | null = null;
  private accessoiresRegles = "";
  private stickers = "";

  /** La part des pièces qui change la construction de la voiture (`persoHabillage.ts`). */
  cle = cleHabillage;

  /** La couleur de la peinture choisie ; `null` : celle de la voiture. */
  couleur = peintureDe;

  /** Ce que les pièces ajoutent à la construction : la couleur des jantes, le kit, la forme des jantes, le nuanceur. */
  habiller(p: PiecesEquipees, couleur: number, rang: number): Pick<OptionsVoiture, "jantes" | "habillage"> {
    const id = p.peinture === "voiture" ? (PALETTE[rang] ?? PALETTE[0]!).id : p.peinture;
    return { jantes: jantesFini(p.jantes, couleur), habillage: habillage({ pieces: p, couleur, idCouleur: id, dessiner: dessinerAutocollant }) };
  }

  /** Les autocollants de la voiture (uniformes du nuancier) ; `force` : repeindre même si rien n'a changé (la voiture vient d'être repeinte). */
  peindre(v: Voiture, p: PiecesEquipees | null, force = false) {
    const rangP = p ? rangAutocollant(p.stickerP) : -1;
    const rangM = p ? rangAutocollant(p.stickerM) : -1;
    const cle = `${rangP}|${rangM}`;
    if (!force && cle === this.stickers) return;
    this.stickers = cle;
    v.autocollants(rangP, rangM, rangP >= 0 || rangM >= 0 ? (bandeAutocollants() ?? undefined) : undefined);
  }

  /** Suit les pièces : autocollants, puis les accessoires posés sur la voiture qu'on voit (`null` : aucune pièce, tout est retiré). */
  suivre(v: Voiture, p: PiecesEquipees | null, pseudo: string, e: EffetsPermis) {
    this.peindre(v, p);
    if (!p) {
      if (this.sur) {
        this.accessoires.detacher();
        this.sur = null;
      }
      return;
    }
    if (this.sur !== v.group) {
      this.accessoires.attacher(v.group);
      this.sur = v.group;
      this.accessoiresRegles = "";
    }
    const attenue = !!e.attenue;
    const legere = !!e.legere;
    const cle = `${p.flammes}|${p.plaque}|${p.trainee}|${pseudo}|${e.traine}|${e.actif}|${p.flammeStyle}|${p.neon}|${p.neonMode}|${attenue}|${legere}`;
    if (cle !== this.accessoiresRegles) {
      this.accessoiresRegles = cle;
      this.accessoires.regler({ flammes: p.flammes, plaque: p.plaque, trainee: p.trainee, pseudo, traineePermise: e.traine, actif: e.actif, style: p.flammeStyle, neon: p.neon, neonMode: p.neonMode, attenue, legere });
    }
  }

  animer(dt: number, etat: EtatAnimation) {
    this.accessoires.frame(dt, etat);
    /* Aux niveaux 2 et 3, la scène donne déjà ses reflets à la voiture. */
    if (etat.reflets && this.sur && !/^P[23]$/.test(etat.reflets[2])) refletsSurVoiture(etat.reflets[0], this.sur as Object3D, etat.reflets[1]);
  }
}
