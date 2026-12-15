// Lot TCG11b — **les pièces sur la voiture du jeu** (le pilote de `VoitureEnJeu`, chargé à la demande dès qu'une pièce est montrée) : jantes, autocollants (uniformes du nuancier de
// livrée) et accessoires (flammes, traînée, plaque posées sur la voiture qu'on voit). Tout ce que `enJeu.ts` (premier chargement) n'a pas à porter : il ne garde qu'un chargement
// et trois appels. `piecesAspect.ts` dit à quoi ressemble chaque pièce, `accessoires.ts` les dessine.
import type { PiecesEquipees } from "@cdj/sim";
import { creerAccessoires, type Accessoires } from "./accessoires";
import type { Voiture } from "./modele";
import { bandeAutocollants, jantesFini, rangAutocollant } from "./piecesAspect";

export interface EffetsPermis {
  traine: boolean;
  actif: boolean;
}

export class PiecesEnJeu {
  private readonly accessoires: Accessoires = creerAccessoires();
  private sur: object | null = null;
  private cle = "";
  private stickers = "";

  /** La finition de jantes de cette pièce, sur cette couleur de caisse (`undefined` : l'argent d'origine). */
  jantes = jantesFini;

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
      this.cle = "";
    }
    const cle = `${p.flammes}|${p.plaque}|${p.trainee}|${pseudo}|${e.traine}|${e.actif}`;
    if (cle !== this.cle) {
      this.cle = cle;
      this.accessoires.regler({ flammes: p.flammes, plaque: p.plaque, trainee: p.trainee, pseudo, traineePermise: e.traine, actif: e.actif });
    }
  }

  animer(dt: number, etat: { vitesse: number; boost: boolean; turbo: boolean; echelle: number; force: boolean }) {
    this.accessoires.frame(dt, etat);
  }
}
