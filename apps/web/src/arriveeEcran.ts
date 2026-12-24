// L'arrivée, chargée à la demande (lot UI2-T) : sa feuille, l'échelle des médailles et le chrono qui défile. Rien d'ici ne sert au premier écran.
import type { Medal } from "@cdj/sim";
import { el, nomMedaille } from "@cdj/ui";
import { echelleMedailles } from "@cdj/ui/src/doux";
import { typeDeMedaille } from "./arriveeUi";
import { fTemps, t, traducteurDuSocle } from "./i18n";
import "./arriveeEcran.css";

/**
 * L'échelle des quatre seuils (bronze → Diamant) : les médailles obtenues par le meilleur temps cochées, la suivante « à viser » ; et la puce « Encore … pour
 * l'Or », calculée entre la course et ce prochain seuil (absente quand tout est obtenu).
 */
export function echelleEtEncore(o: { seuils: Record<Medal, number>; meilleurMs: number | null; ms: number }): { echelle: HTMLElement; encore: HTMLElement | null } {
  const sdc = traducteurDuSocle();
  const ordre: Medal[] = ["bronze", "silver", "gold", "author"];
  const eue = (m: Medal) => o.meilleurMs !== null && o.meilleurMs <= o.seuils[m];
  const visee = ordre.find((m) => !eue(m));
  const echelle = echelleMedailles(
    t("arrivee.echelle"),
    ordre.map((m) => ({ type: typeDeMedaille(m), nom: nomMedaille(sdc, typeDeMedaille(m)), valeur: fTemps(o.seuils[m]), ...(eue(m) ? { etat: "eue" as const, mention: t("arrivee.obtenue") } : m === visee ? { etat: "viser" as const, mention: t("arrivee.aViser") } : {}) })),
  );
  ordre.forEach((m, i) => echelle.children[i]!.setAttribute("data-medaille", m));
  const encore = visee && o.ms > o.seuils[visee] ? el("span", { classe: "doux-puce doux-puce--visee arrivee__encore", texte: t(`arrivee.encore.${typeDeMedaille(visee)}`, { ecart: fTemps(o.ms - o.seuils[visee]) }) }) : null;
  return { echelle, encore };
}

/**
 * Le chrono qui défile jusqu'au temps : il attend la fin du ralenti, et toute touche ou tout toucher le pose sur la valeur. Appelé seulement quand les effets
 * de fête sont permis (jamais avec « Réduire les effets »).
 */
export function faireDefiler(temps: HTMLElement, ms: number): void {
  const nombre = temps.querySelector<HTMLElement>(".temps")?.firstChild;
  if (!nombre) return;
  const final = nombre.textContent ?? "";
  const ecrire = (v: number) => (nombre.textContent = fTemps(v).replace(/ s$/, ""));
  let debut = 0;
  let fini = false;
  const finir = () => {
    fini = true;
    nombre.textContent = final;
    removeEventListener("keydown", finir, true);
    removeEventListener("pointerdown", finir, true);
  };
  addEventListener("keydown", finir, true);
  addEventListener("pointerdown", finir, true);
  const image = (maintenant: number) => {
    if (fini || !nombre.isConnected) return finir();
    if (!document.body.classList.contains("ralenti")) debut ||= maintenant;
    const part = debut ? (maintenant - debut) / 800 : 0;
    if (part >= 1) return finir();
    ecrire(Math.round(ms * (1 - (1 - part) ** 3)));
    requestAnimationFrame(image);
  };
  ecrire(0);
  requestAnimationFrame(image);
}
