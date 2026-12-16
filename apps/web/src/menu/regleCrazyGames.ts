import { COUPES, CIRCUITS_PAR_COUPE, DEBLOCAGES_CRAZYGAMES, VOITURE_DEPART_CRAZYGAMES, etatGarageCrazyGames, nouvellesVoituresCrazyGames, voituresCrazyGames, type IdVoiture, type ProgresCampagne } from "@cdj/sim";
import type { GarageStatut } from "../api";
import { gameStorage } from "../storage";
import { compteMedailles, lireProgression, type Progression } from "../campagne/campagneLogique";
import { CHOIX_DEFAUT, choisirVoiture, lire, regle, voitureChoisie } from "../voiture/choix";

// Lot TCG5 — **la règle des déblocages du menu de CrazyGames** : les voitures se gagnent dans la campagne (`DEBLOCAGES_CRAZYGAMES`, `@cdj/sim`), calculées sur l'appareil à
// partir des records de la campagne (`cdj:best:campagne-…`, données de jeu : aucune clé nouvelle ; le build CrazyGames les branchera sur la sauvegarde du compte). Posée dans
// `choix.ts` (`regle.r`) par le module du menu, **avant** que le jeu ne construise sa voiture : `voituresDebloquees`, le Garage et l'arrivée de la campagne la lisent ; le
// serveur n'en décide plus (rien n'est noté de sa réponse, aucun choix ne lui est envoyé). Sur Du Jour (sans le menu), rien de tout cela n'est chargé.

type Lecture = Pick<Storage, "getItem">;

export interface RegleDeblocages {
  /** Lot PDJ1 : sur Du Jour, la règle s'**ajoute** à celle du Garage (le serveur) au lieu de la remplacer : `debloquees` n'est alors que ce que la campagne gagne, et le choix part toujours au serveur. */
  fusion?: boolean;
  /** Les voitures gagnées (la civile en plus, toujours là). */
  debloquees(stockage: Lecture): readonly string[];
  /** L'état du Garage, comme la réponse du serveur (déblocages et progression vers chacun). */
  statut(): GarageStatut;
  /** Ce qu'il faut pour gagner une voiture : la fin des clés `garage.condition.*`, `garage.progres.*` et `garage.carte.*`, et son nombre ; `null` : offerte. */
  condition(id: string): { cle: "coupe" | "diamants"; n: number } | null;
  /** La progression de la campagne lue dans les records. */
  progres(stockage?: Lecture): ProgresCampagne;
  /** La même, tirée d'une progression déjà lue (`lireProgression`). */
  depuis(prog: Progression): ProgresCampagne;
  /** Les voitures qu'une progression gagne de plus qu'une autre (l'arrivée de la campagne). */
  nouvelles(avant: ProgresCampagne, apres: ProgresCampagne): IdVoiture[];
  /** « Essayer » : la voiture devient la tienne et se montre (le menu branche ce qui la relit). */
  essayer(id: string): void;
}

/**
 * La progression de la campagne pour les déblocages : circuits finis par coupe, et Diamants. **Une coupe compte finie quand son dernier circuit l'est** : en jeu, c'est la
 * même chose (le 5ᵉ circuit ne s'ouvre qu'après les quatre autres) ; avec `&debug&ouverte` (tout ouvert, recette), finir le 1-5 suffit à essayer un déblocage.
 */
export function progresDe(prog: Progression): ProgresCampagne {
  const finis = Array.from({ length: COUPES }, (_, c) =>
    prog.has(`${c + 1}-${CIRCUITS_PAR_COUPE}`) ? CIRCUITS_PAR_COUPE : Math.min(CIRCUITS_PAR_COUPE - 1, Array.from({ length: CIRCUITS_PAR_COUPE }, (_, n) => prog.has(`${c + 1}-${n + 1}`)).filter(Boolean).length),
  );
  return { finis, diamants: compteMedailles(prog).author };
}

export function creerRegle(relire: () => void = () => undefined): RegleDeblocages & { relire: () => void } {
  const r = {
    relire,
    progres: (s: Lecture = gameStorage()) => progresDe(lireProgression(s)),
    depuis: progresDe,
    debloquees: (s: Lecture) => voituresCrazyGames(r.progres(s)),
    statut: (): GarageStatut => {
      const p = r.progres();
      return { progres: { jours: 0, or: 0, auteur: p.diamants }, voitures: etatGarageCrazyGames(p) };
    },
    condition: (id: string): { cle: "coupe" | "diamants"; n: number } | null => {
      const d = DEBLOCAGES_CRAZYGAMES[id as IdVoiture];
      return !d || d.type === "defaut" ? null : d.type === "coupe" ? { cle: "coupe", n: d.coupe } : { cle: "diamants", n: d.nombre };
    },
    nouvelles: nouvellesVoituresCrazyGames,
    essayer: (id: string) => {
      if (choisirVoiture({ ...voitureChoisie(), id })) r.relire();
    },
  };
  return r;
}

/**
 * Pose la règle (une seule fois) et, si aucune voiture n'a jamais été choisie, **la GT** : c'est la voiture de départ sur CrazyGames (la civile est aussi offerte).
 * Le choix écrit n'a pas de minute : il n'est jamais envoyé au serveur (lot 51).
 */
export function poserRegle(stockage: Pick<Storage, "getItem" | "setItem">): RegleDeblocages & { relire: () => void } {
  const r = (regle.r as (RegleDeblocages & { relire: () => void }) | null) ?? creerRegle();
  regle.r = r;
  if (lire(() => stockage).id === undefined) choisirVoiture({ ...CHOIX_DEFAUT, id: VOITURE_DEPART_CRAZYGAMES }, () => stockage);
  return r;
}
