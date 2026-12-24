import type { Medal } from "@cdj/sim";
import { bouton, el, nomMedaille, type TypeMedaille } from "@cdj/ui";
import { creerCadre, type Cadre } from "./cadre";
import { fEcart, fTemps, t, traducteurDuSocle } from "./i18n";
import { iconeTrack } from "./icones";

// L'écran d'arrivée (lot UI2-T, variante douce, maquette interface-moderne.html A) : un panneau de côté (en bas en portrait), la piste reste visible — la médaille et
// le temps d'abord, les puces, l'échelle des quatre médailles, le rang au classement du jour, les actions, « Jeu suivant du jour ».
// Le DOM seulement : main.ts calcule (médaille, record, envoi au classement) et remplit les zones. Les classes d'avant (`big`, `medal`, `record`, `online`,
// `rank`, `share`, `actions`, `restart`, `#finish-next`) sont gardées : les tests et les outils les visent encore.

const MEDAILLE_TYPE: Record<Medal, TypeMedaille> = { author: "diamant", gold: "or", silver: "argent", bronze: "bronze" };
export const typeDeMedaille = (m: Medal): TypeMedaille => MEDAILLE_TYPE[m];

export interface ZonesArrivee {
  cadre: Cadre;
  /** Le temps, en grand (à côté de la médaille). */
  temps: HTMLElement;
  /** La pastille et le nom de la médaille. */
  medaille: HTMLElement;
  /** Les puces (record, écart, « Encore … pour l'Or »). */
  puces: HTMLElement;
  /** Sous les puces : l'échelle des médailles, puis ce qui se débloque. */
  resultat: HTMLElement;
  /** Le rang au classement du jour, l'envoi et le pseudo (`startOnlineFlow`). */
  classement: HTMLElement;
  /** La ligne à partager. */
  partage: HTMLElement;
  /** Les actions : Recourir, Revoir, Partager, Accueil. */
  actions: HTMLElement;
  /** Sous les actions : « Jeu suivant du jour » (lot I3), rempli quand le classement est connu. */
  suite: HTMLElement;
  /** Une indication de touche (« Entrée : rejouer »). */
  indice: HTMLElement;
}

export interface Arrivee {
  /** Efface les zones et montre l'écran. */
  ouvrir(o: { sousTitre: string }): ZonesArrivee;
  fermer(): void;
  estOuverte(): boolean;
  zones(): ZonesArrivee;
}

/** Sépare « 31,402 s » en nombre et unité : l'unité s'écrit plus petit, en gris (maquette). */
export function tempsEnGrand(ms: number, classe = "big"): HTMLElement {
  const texte = fTemps(ms);
  const m = /^(.*?)( s)$/.exec(texte);
  const e = el("div", { classe: [classe, "temps", "arrivee__temps"] });
  if (m) e.append(m[1]!, el("span", { classe: "arrivee__unite", texte: m[2]! }));
  else e.textContent = texte;
  return e;
}

/** Une puce « Nouveau record » et, à côté, un écart signé ou une note : posées dans `zones.puces`. `ton` : forte (record) ou neutre. */
export function badgeEtEcart(o: { badge?: string; ton?: "ok" | "neutre" | "livree"; ecartMs?: number | null; texte?: string; classe?: string }): HTMLElement {
  const ligne = el("div", { classe: ["record", "arrivee__badges"] });
  if (o.badge) ligne.append(el("span", { classe: ["arrivee__badge", "doux-puce", o.ton === "ok" && "doux-puce--forte", o.classe], texte: o.badge }));
  if (o.ecartMs !== undefined && o.ecartMs !== null) ligne.append(el("span", { classe: ["arrivee__ecart", "doux-puce", o.ecartMs <= 0 ? "arrivee__ecart--devant" : "arrivee__ecart--derriere"], texte: fEcart(o.ecartMs) }));
  if (o.texte) ligne.append(el("span", { classe: "arrivee__note doux-puce", texte: o.texte }));
  return ligne;
}

/** La pastille de la médaille (décorative : le nom est toujours écrit à côté). Sans médaille : un rond en pointillé. */
export function disqueMedaille(type: TypeMedaille | null, classe = ""): HTMLElement {
  return el("span", { classe: ["arrivee__disque", classe, type ? `doux-medaille dj-medaille dj-medaille--${type}` : "arrivee__disque--aucune"], attrs: { "aria-hidden": "true" } });
}

/** La pastille et le nom de la médaille obtenue ; sans médaille, ce qu'il manque pour le bronze. */
export function autocollantMedaille(o: { medal: Medal | null; bronzeMs: number }): Node {
  const sdc = traducteurDuSocle();
  const type = o.medal ? MEDAILLE_TYPE[o.medal] : null;
  const nom = !o.medal ? t("arrivee.sansMedaille", { temps: fTemps(o.bronzeMs) }) : o.medal === "author" ? t("arrivee.medaille.auteur") : t("arrivee.medaille", { medaille: nomMedaille(sdc, type!) });
  const bloc = document.createDocumentFragment();
  bloc.append(disqueMedaille(type), el("p", { classe: ["medal", "arrivee__medaille", !type && "arrivee__medaille--aucune"], texte: nom }));
  return bloc;
}

/** La feuille de l'arrivée, le chrono qui défile et l'échelle des médailles sont chargés au départ d'une course (arriveeEcran.ts). */
export const chargerEcranArrivee = () => import("./arriveeEcran");

/** « Classement du jour | 14e sur 212 +9 places » : le rang connu, dans la zone du classement (`.rank` porte « 14e sur 212 » : les tests et les lecteurs d'écran le lisent d'un bloc). */
export function ligneRang(o: { rang: string; total: string; gain?: number }): HTMLElement {
  const ligne = el("div", { classe: "arrivee__rang" });
  ligne.append(
    el("span", { classe: "arrivee__rang-legende", texte: t("arrivee.classement") }),
    el(
      "span",
      { classe: "arrivee__rang-valeur" },
      el("span", { classe: "rank" }, el("span", { classe: "arrivee__rang-ordre", texte: o.rang }), " ", el("span", { classe: "arrivee__rang-total", texte: t("arrivee.sur", { total: o.total }) })),
      o.gain && o.gain > 0 ? el("span", { classe: "arrivee__rang-gain chiffres", texte: t("arrivee.places", { n: o.gain }) }) : null,
    ),
  );
  return ligne;
}

/** Lot 41 : « Nouvelle voiture : Weasel — Voir au Garage » : une ligne discrète, quand l'envoi du temps débloque une voiture (`ids`). */
export function ligneNouvelleVoiture(ids: readonly string[], voir: (id: string) => void): HTMLElement {
  const lien = el("button", { classe: "lien", attrs: { type: "button", id: "finish-garage" }, texte: t("garage.arrivee.voir") });
  lien.addEventListener("click", () => voir(ids[0]!));
  return el(
    "p",
    { classe: "arrivee__garage", attrs: { role: "status" } },
    iconeTrack("voiture", 18),
    el("span", { texte: t("garage.arrivee.nouvelle", { n: ids.length }) }),
    el("b", { texte: ids.map((id) => t(`voiture.${id}.nom`)).join(", ") }),
    lien,
  );
}

export function creerArrivee(racine: HTMLElement): Arrivee {
  const cadre = creerCadre({ racine, titreAria: "arrivee.titre", retour: "portail" });
  let zones: ZonesArrivee | null = null;
  let ouverte = false;
  return {
    ouvrir({ sousTitre: texte }) {
      // Tout est refait à chaque arrivée : l'arrivée du Salon et celle de la rediffusion partagent le même cadre (`#finish`) et le vident à leur façon.
      void chargerEcranArrivee();
      cadre.etiquette.className = "doux-panneau";
      cadre.corps.className = "etiquette__corps arrivee";
      const titre = el("h1", { classe: "etiquette__titre arrivee__titre", texte: t("arrivee.titre") });
      const sousTitre = el("p", { classe: "doux-legende arrivee__circuit", texte });
      const temps = el("div", { classe: "arrivee__chrono" });
      const medaille = el("div", { classe: "arrivee__bloc" });
      const puces = el("div", { classe: "doux-puces arrivee__puces" });
      const resultat = el("div", { classe: "arrivee__resultat" });
      const classement = el("div", { classe: ["online", "arrivee__classement"] });
      const partage = el("div", { classe: ["share", "arrivee__partage"] });
      const actions = el("div", { classe: ["actions", "arrivee__actions"] });
      const indice = el("div", { classe: ["hint", "note", "arrivee__indice"] });
      const suite = el("div", { classe: "next arrivee__suite", attrs: { id: "finish-next" } });
      suite.hidden = true;
      cadre.corps.replaceChildren(titre, sousTitre, el("div", { classe: "arrivee__heros" }, medaille, temps), puces, classement, resultat, partage, actions, suite, indice);
      cadre.pied.replaceChildren();
      cadre.corps.scrollTop = 0;
      cadre.defile.scrollTop = 0;
      racine.hidden = false;
      ouverte = true;
      zones = { cadre, temps, medaille, puces, resultat, classement, partage, actions, suite, indice };
      return zones;
    },
    fermer() {
      racine.hidden = true;
      ouverte = false;
    },
    estOuverte: () => ouverte,
    zones: () => zones!,
  };
}

/** Un bouton d'action de l'arrivée (ids et classes d'avant gardés). `principal` : « Recourir » (livrée) ; sinon secondaire sur asphalte. */
export function actionArrivee(zones: ZonesArrivee, o: { texte: string; ariaLabel?: string; principal?: boolean; id?: string; classe?: string; onClick: (b: HTMLButtonElement) => void | Promise<void> }): HTMLButtonElement {
  const b = bouton({ texte: o.texte, variante: o.principal ? "track" : "secondaire", ariaLabel: o.ariaLabel }) as HTMLButtonElement;
  if (o.id) b.id = o.id;
  if (o.classe) b.classList.add(...o.classe.split(" "));
  b.addEventListener("click", async () => {
    b.blur(); // sinon la touche Entrée (rejouer) déclencherait aussi ce bouton
    await o.onClick(b);
  });
  if (!o.principal) b.classList.add("arrivee__secondaire");
  if (o.id === "finish-home") b.classList.add("doux-bouton--plat");
  zones.actions.append(b);
  return b;
}
