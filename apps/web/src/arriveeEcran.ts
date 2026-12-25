// L'arrivée, chargée à la demande (lot UI2-T) : sa feuille, l'échelle des médailles et le chrono qui défile. Rien d'ici ne sert au premier écran.
import type { PerspectiveCamera } from "three";
import { medalFor, type Medal } from "@cdj/sim";
import { el, nomMedaille, type TypeMedaille } from "@cdj/ui";
import { echelleMedailles } from "@cdj/ui/src/doux";
import { typeDeMedaille, type ZonesArrivee } from "./arriveeUi";
import { fr } from "./catalogue.course.arrivee.fr";
import { en } from "./catalogue.course.arrivee.en";
import { ajouterTextes, fEcart, fTemps, t, traducteurDuSocle } from "./i18n";
import "./arriveeEcran.css";

ajouterTextes({ fr, en });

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
  const encore = visee && o.ms > o.seuils[visee] ? el("span", { classe: "doux-puce arrivee__encore", texte: t(`arrivee.encore.${typeDeMedaille(visee)}`, { ecart: fTemps(o.ms - o.seuils[visee]) }) }) : null;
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

/** La pastille de la médaille (décorative : le nom est toujours écrit à côté). Sans médaille : un rond en pointillé. */
export function disqueMedaille(type: TypeMedaille | null, classe = ""): HTMLElement {
  return el("span", { classe: ["arrivee__disque", classe, type ? `doux-medaille dj-medaille dj-medaille--${type}` : "arrivee__disque--aucune"], attrs: { "aria-hidden": "true" } });
}

/** La pastille et le nom de la médaille obtenue ; sans médaille, ce qu'il manque pour le bronze. */
export function autocollantMedaille(o: { medal: Medal | null; bronzeMs: number }): Node {
  const sdc = traducteurDuSocle();
  const type = o.medal ? typeDeMedaille(o.medal) : null;
  const nom = !o.medal ? t("arrivee.sansMedaille", { temps: fTemps(o.bronzeMs) }) : o.medal === "author" ? t("arrivee.medaille.auteur") : t("arrivee.medaille", { medaille: nomMedaille(sdc, type!) });
  const bloc = document.createDocumentFragment();
  bloc.append(disqueMedaille(type), el("p", { classe: ["medal", "arrivee__medaille", !type && "arrivee__medaille--aucune"], texte: nom }));
  return bloc;
}

/** Le résultat du circuit du jour : les puces (record, écart, reprises), la médaille, l'échelle et « Encore … ». `previous` : l'ancien record ; `bestMs` : `null` si la course ne compte pas. */
export function resultatDuJour(zones: ZonesArrivee, o: { ms: number; record: boolean; previousMs?: number; bestMs: number | null; reprises: number; medals?: Record<Medal, number> }): void {
  const { ms, bestMs } = o;
  if (o.record) zones.puces.append(badgeEtEcart(o.previousMs !== undefined ? { badge: t("arrivee.recordNouveau"), ton: "ok", ecartMs: ms - o.previousMs } : { badge: t("arrivee.premierTemps"), ton: "ok" }));
  else if (bestMs !== null) zones.puces.append(badgeEtEcart({ texte: t("arrivee.recordActuel", { temps: fTemps(bestMs) }), ecartMs: ms - bestMs }));
  zones.puces.append(el("span", { classe: "doux-puce", texte: o.reprises > 0 ? t("arrivee.reprises", { n: o.reprises }) : t("arrivee.sansReprise") }));
  if (!o.medals) return;
  zones.medaille.append(autocollantMedaille({ medal: medalFor(ms, o.medals), bronzeMs: o.medals.bronze }));
  const { echelle, encore } = echelleEtEncore({ seuils: o.medals, meilleurMs: bestMs ?? ms, ms });
  if (encore) zones.puces.append(encore);
  zones.resultat.prepend(echelle);
}

/** Une puce « Nouveau record » et, à côté, un écart signé ou une note : posées dans `zones.puces`. `ton` : forte (record) ou neutre. */
export function badgeEtEcart(o: { badge?: string; ton?: "ok" | "neutre" | "livree"; ecartMs?: number | null; texte?: string; classe?: string }): HTMLElement {
  const ligne = el("div", { classe: ["record", "arrivee__badges"] });
  if (o.badge) ligne.append(el("span", { classe: ["arrivee__badge", "doux-puce", o.ton === "ok" && "doux-puce--forte", o.classe], texte: o.badge }));
  if (o.ecartMs !== undefined && o.ecartMs !== null) ligne.append(el("span", { classe: ["arrivee__ecart", "doux-puce", o.ecartMs <= 0 ? "arrivee__ecart--devant" : "arrivee__ecart--derriere"], texte: fEcart(o.ecartMs) }));
  if (o.texte) ligne.append(el("span", { classe: "arrivee__note doux-puce", texte: o.texte }));
  return ligne;
}

let decale = false;
/** Lot UI3-T : le panneau d'arrivée cachait la moitié de la voiture. La vue glisse pour la centrer dans la place libre : à gauche du panneau, ou au-dessus en portrait. */
export function cadrer(camera: PerspectiveCamera): void {
  const panneau = document.querySelector("#finish:not([hidden]) .doux-panneau")?.getBoundingClientRect();
  const W = innerWidth;
  const H = innerHeight;
  let dx = 0;
  let dy = 0;
  if (panneau && panneau.width) {
    if (panneau.left > W * 0.25) dx = (W - panneau.left) / 2;
    // En portrait la voiture est vers les deux tiers de la hauteur : on la remonte au milieu de ce qui reste au-dessus du panneau.
    else if (panneau.top > H * 0.2) dy = Math.max(0, H * 0.68 - panneau.top * 0.6);
  }
  if (dx || dy) camera.setViewOffset(W, H, dx, dy, W, H);
  else if (decale) camera.clearViewOffset();
  decale = dx > 0 || dy > 0;
}
