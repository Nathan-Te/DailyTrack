import type { JumpMedal, JumpMedals } from "@cdj/jump-sim";
import { el } from "@cdj/ui";
import { echelleMedailles, medailleDouce, type CibleDouce } from "@cdj/ui/src/doux";
import { MEDAL_TYPE, medalWord, nextMedal } from "./dailyInfo";
import { fTicks, t } from "./i18n";

// Lot UI2-J — ce que les deux arrivées (niveau du jour : `arrival.ts` ; campagne : `campagne/course-campagne.ts`) ont en commun (charte rév. 23, maquette MQ3,
// variante A) : la médaille et le temps en grand, « Encore 0,409 s pour l'Or », l'échelle des quatre seuils, et la fête qu'un toucher passe. DOM seulement.

/** « Encore 0,409 s pour l'Or » : de ce temps-ci à la prochaine médaille qu'il ne vaut pas ; vide quand le temps de l'auteur est battu. */
export function encore(time: number, medals: JumpMedals): string {
  const next = nextMedal(time, medals);
  return next ? t(`arrivee.encore.${next.medal}`, { ecart: fTicks(time - next.ticks) }) : "";
}

/** La grande pastille (ou un rond en pointillés sans médaille), qui arrive d'un petit rebond (`arrivee.css`). */
export function pastille(medal: JumpMedal | null): HTMLElement {
  return medal ? medailleDouce(MEDAL_TYPE[medal], medalWord(medal)) : el("span", { classe: "arrivee__sans", attrs: { "aria-hidden": "true" } });
}

/** L'échelle Bronze → Diamant : obtenue avec le meilleur temps connu (`best`), et celle qu'on vise. */
export function echelle(medals: JumpMedals, best: number): HTMLElement {
  const viser = nextMedal(best, medals)?.medal;
  const cibles: CibleDouce[] = (["bronze", "silver", "gold", "author"] as const).map((m) => {
    const eue = best <= medals[m];
    return { type: MEDAL_TYPE[m], nom: medalWord(m), valeur: fTicks(medals[m]), etat: eue ? "eue" : m === viser ? "viser" : undefined, mention: eue ? t("arrivee.echelle.eue") : m === viser ? t("arrivee.echelle.viser") : "" };
  });
  return echelleMedailles(t("arrivee.echelle"), cibles);
}

/** « Un toucher passe tout » : au premier appui (doigt, souris, clavier) sur l'écran, `finir` une fois ; rien n'est avalé, le bouton touché agit. */
export function passerAuToucher(racine: HTMLElement, finir: () => void): void {
  for (const type of ["pointerdown", "keydown"] as const)
    racine.addEventListener(
      type,
      () => {
        racine.classList.add("arrivee--vue");
        finir();
      },
      { capture: true },
    );
}
