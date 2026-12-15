import type { Catalogue } from "@cdj/ui";
import { en as TEXTES_EN } from "../catalogue.menu.en";
import { fr as TEXTES_FR } from "../catalogue.menu.fr";
import type { HomeView } from "../home";

// Lot JCG5 — **ce que le menu principal de Jump dit et décide**, logique pure et testée (sans DOM) : l'état de chaque tuile d'après ce que l'accueil lisait déjà (`HomeView`), les textes du jeu que le menu
// renomme, la cadence du saut du personnage. `course-menu.ts` ne fait que le dessiner. Maquette : `docs/jump/maquettes/menu-et-campagne.html`, écran 1.

/** Le menu a deux variantes : CrazyGames (le build ; le titre « Daily Jump ») et Du Jour (hors production ; « Du Jour » au-dessus de « Jump », la barre des jeux, le profil, les jours passés, le classement, le partage). */
export type VarianteMenu = "crazygames" | "dujour";

/** Les tuiles du menu, dans l'ordre de la page : à gauche la campagne et le défi du jour, à droite le carnage ; les réglages en bas à droite. **Pas de tuile « Look »** : les accessoires viendront dans un lot à eux, rien n'est annoncé d'ici là. */
export const TUILES = ["campagne", "jour", "carnage", "reglages"] as const;
export type Tuile = (typeof TUILES)[number];

export interface EtatTuiles {
  /** La campagne (lot JCG6) : ouverte (elle était grisée, « Bientôt », avant ce lot) ; son état (« Monde 2 · niveau 4/8 ») se lit dans la progression gardée (`campagneLogique.ts`), pas dans la vue de l'accueil. */
  campagne: { ouverte: true };
  /** Le défi du jour : « Niveau n° 60 · Nuit », le compte à rebours jusqu'au suivant, la série (jours d'affilée ; la pastille n'est montrée qu'au-delà de zéro) et l'état du jour (« Pas encore joué », « Fini en… »). */
  jour: { niveau: string; compte: string; serie: { valeur: string; visible: boolean }; statut: string; etat: HomeView["etat"] };
  /** Le carnage : ouvert après l'arrivée du jour (`peut`, comme à l'accueil : ton meilleur essai du jour en héros), sinon verrouillé et dit pourquoi. */
  carnage: { ouvert: boolean; morts: number | null };
}

/** L'état de chaque tuile d'après la vue de l'accueil (rien de neuf à calculer : les chiffres sont ceux de l'accueil). */
export function etatDesTuiles(v: HomeView): EtatTuiles {
  return {
    campagne: { ouverte: true },
    jour: { niveau: v.subtitle, compte: v.countdown, serie: { valeur: v.serie.valeur, visible: (v.serie.jours ?? 0) > 0 }, statut: v.status, etat: v.etat },
    carnage: { ouvert: v.carnage?.peut === true, morts: v.carnage?.morts ?? null },
  };
}

/**
 * Les textes du jeu que le menu dit autrement : « Accueil de Jump » de la pause et de l'arrivée devient « Menu » (on n'y revient jamais par Échap : CrazyGames la réserve au plein écran), et la fin du
 * tutoriel mène au menu (« Menu », « Direction le menu ! » à la place de « Niveau du jour »). Ajoutés par `main.ts` **après** le chargement du tutoriel (ses propres textes ont les mêmes clés : le dernier gagne).
 */
export const RENOMMES: { fr: Catalogue; en: Catalogue } = {
  fr: { "pause.accueil": TEXTES_FR["menu.retour"], "arrivee.accueil": TEXTES_FR["menu.retour"], "tutoriel.fin.jour": TEXTES_FR["menu.retour"], "tutoriel.fin.texte": TEXTES_FR["menu.pret"] },
  en: { "pause.accueil": TEXTES_EN["menu.retour"], "arrivee.accueil": TEXTES_EN["menu.retour"], "tutoriel.fin.jour": TEXTES_EN["menu.retour"], "tutoriel.fin.texte": TEXTES_EN["menu.pret"] },
};

/** Les textes du menu (communs) et ce qu'il renomme : posés par `main.ts` avant de monter le menu. */
export const TEXTES_MENU: { fr: Catalogue; en: Catalogue } = { fr: { ...TEXTES_FR, ...RENOMMES.fr }, en: { ...TEXTES_EN, ...RENOMMES.en } };

/** La durée du saut du personnage au toucher (ms) : un seul saut à la fois, un toucher pendant le saut ne le relance pas (mais l'élan est gardé : voir `SautDuHeros`). */
export const DUREE_SAUT_MS = 780;

/**
 * Le saut du personnage au toucher : un toucher le lance ; pendant qu'il saute, un autre toucher est **gardé** (un seul, comme un saut tamponné du jeu) et se joue dès l'atterrissage — un doigt
 * pressé enchaîne les sauts sans les superposer. Pur : l'horloge est celle du dessinateur (`maintenant`, ms).
 */
export class SautDuHeros {
  /** Le début du saut en cours (ms), ou `null`. */
  private debut: number | null = null;
  private garde = false;
  /** Nombre de sauts lancés depuis l'ouverture (lu par les tests : `data-sauts`). */
  sauts = 0;

  /** Un toucher : vrai si un saut part tout de suite. */
  toucher(maintenant: number): boolean {
    this.avancer(maintenant);
    if (this.debut !== null) {
      this.garde = true;
      return false;
    }
    this.debut = maintenant;
    this.sauts++;
    return true;
  }

  /** Le temps passe : à l'atterrissage, le toucher gardé relance un saut ; rend vrai si un nouveau saut part. */
  avancer(maintenant: number): boolean {
    if (this.debut === null || maintenant - this.debut < DUREE_SAUT_MS) return false;
    this.debut = null;
    if (!this.garde) return false;
    this.garde = false;
    this.debut = maintenant;
    this.sauts++;
    return true;
  }

  get enSaut(): boolean {
    return this.debut !== null;
  }

  /** Remet tout à zéro (à l'ouverture du menu : un saut commencé avant un départ en partie ne reprend pas). */
  reset(): void {
    this.debut = null;
    this.garde = false;
  }
}
