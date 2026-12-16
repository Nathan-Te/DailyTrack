import { createTutorielTrack, type Track } from "@cdj/sim";
import { en as TEXTES_EN } from "../catalogue.course.tutoriel.en";
import { fr as TEXTES_FR } from "../catalogue.course.tutoriel.fr";
import { CONSIGNES, LogiqueTutoriel, blocSous, type EtatCourse, type IdConsigne } from "./tutorielLogique";
import "./tutoriel.css";

// Lot TCG3 — le tutoriel d'arrivée (`?tutoriel`, ou au lancement si l'option `tutorielAuLancement` est active et le tutoriel jamais fait) : un petit circuit fixe
// (`createTutorielTrack`, `@cdj/sim`), une consigne à la fois, déclenchée par la position de la voiture (`tutorielLogique.ts`), avec l'image de la commande — le bouton
// tactile qui pulse, la touche dessinée (celle du joueur : lot M2), le bouton de la manette — et validée par le geste (un « ding »). « Passer le tutoriel » est toujours
// en vue (bouton, touche `passer` — jamais Échap —, bouton de la manette). Rien n'est classé, envoyé ni enregistré : `main.ts` ne fait ni record ni envoi pour ce circuit.
// Chargé à la demande (`import()`) : les outils du jeu lui sont prêtés (comme au choix des fantômes) pour ne pas changer le découpage du premier chargement.

export const TEXTES_TUTORIEL = { fr: TEXTES_FR, en: TEXTES_EN };
export { createTutorielTrack };

type Appareil = "tactile" | "clavier" | "manette";

/** Les outils du jeu prêtés au module. */
export interface HoteTutoriel {
  el: typeof import("../dom")["el"];
  t: typeof import("../i18n")["t"];
  onLangue: typeof import("../i18n")["onLangue"];
  langue: () => "fr" | "en";
  commandes: Pick<typeof import("../commandes")["commandes"], "nomsTouches" | "nomLiaison" | "parametres" | "actionDeTouche" | "enfonceeManette" | "surChangement">;
  /** Une icône du socle (le drapeau du bouton « dernier point de contrôle »). */
  icone: (nom: "drapeau") => SVGSVGElement;
  /** L'appareil tactile (les boutons aux bords de l'écran). */
  tactile: boolean;
  /** Le « ding » d'une consigne réussie (une variante brillante du tic d'interface). */
  ding: () => void;
  /** « Passer le tutoriel ». */
  passer: () => void;
  /** Le jeu écoute (ni pause, ni fenêtre ouverte) : la touche et le bouton « passer » comptent. */
  actif: () => boolean;
}

export interface ControleTutoriel {
  /** À chaque image : l'état de la course (`dt` en secondes de temps réel). */
  image(e: EtatCourse, dt: number): void;
  /** L'arrivée : la plaque et la consigne s'effacent (l'écran de fin les remplace). */
  arrivee(): void;
  /** On rejoue le tutoriel : tout recommence. */
  recommencer(): void;
  /** L'état, pour les essais (`__cdj.tutoriel`). */
  etat(): { courante: IdConsigne | null; statuts: Record<IdConsigne, string>; appareil: Appareil };
}

/** Ce que chaque consigne allume : les actions dessinées (touches, boutons) et, sur un écran tactile, les boutons qui pulsent. */
const DESSINS: Record<IdConsigne, { actions: string[]; tactile: string; forme: "par-appareil" | "commun" }> = {
  accelerer: { actions: ["accelerer"], tactile: "#touch .pedal-gas", forme: "par-appareil" },
  tourner: { actions: ["gauche", "droite"], tactile: "#touch .steer-left, #touch .steer-right", forme: "par-appareil" },
  pointDePassage: { actions: [], tactile: "", forme: "commun" },
  turbo: { actions: [], tactile: "", forme: "commun" },
  freiner: { actions: ["freiner"], tactile: "#touch .pedal-brake", forme: "par-appareil" },
  revenir: { actions: ["point"], tactile: "#btn-respawn", forme: "par-appareil" },
  finir: { actions: [], tactile: "", forme: "commun" },
};

const NS = "http://www.w3.org/2000/svg";
/** Un petit dessin au trait (SVG, `currentColor`) : jamais d'émoji ni de caractère que les polices n'ont pas. */
function trace(d: string, vue = "0 0 40 30"): SVGSVGElement {
  const s = document.createElementNS(NS, "svg");
  s.setAttribute("viewBox", vue);
  s.setAttribute("aria-hidden", "true");
  s.setAttribute("focusable", "false");
  s.classList.add("tuto__trace");
  const p = document.createElementNS(NS, "path");
  p.setAttribute("d", d);
  p.setAttribute("fill", "none");
  p.setAttribute("stroke", "currentColor");
  p.setAttribute("stroke-width", "4");
  p.setAttribute("stroke-linecap", "square");
  s.append(p);
  return s;
}
const TRACES = {
  gauche: "M26 5 14 15l12 10",
  droite: "M14 5l12 10-12 10",
  stick: "M20 7a8 8 0 1 0 0.1 0M3 15h6M31 15h6", // le stick gauche de la manette
  portique: "M7 28V6h26v22", // le point de passage
  plaque: "M6 22l8-8 8 8M18 22l8-8 8 8M6 12l8-8 8 8M18 12l8-8 8 8", // les chevrons de la plaque
  arrivee: "M8 28V4h24v14H8M8 11h24M15 4v14M23 4v14", // le damier
};

export function monterTutoriel(h: HoteTutoriel): ControleTutoriel {
  const { el, t } = h;
  let logique = new LogiqueTutoriel();
  let appareil: Appareil = h.tactile ? "tactile" : manette() ? "manette" : "clavier";
  let padPasser = true; // le bouton tenu au chargement ne compte pas : il faut un appui
  let allumes: Element[] = [];

  const racine = el("div", "tuto");
  racine.id = "tutoriel";
  const barre = el("div", "tuto__barre plaque");
  const titre = el("b", "tuto__titre");
  const pips = el("div", "tuto__pips");
  pips.setAttribute("role", "img");
  for (let i = 0; i < CONSIGNES.length; i++) pips.append(el("i"));
  barre.append(titre, pips);
  const passer = el("button", "tuto__passer plaque");
  passer.id = "tutoriel-passer";
  passer.type = "button";
  passer.addEventListener("click", () => {
    passer.blur();
    h.passer();
  });
  const consigne = el("div", "tuto__consigne plaque");
  consigne.id = "tutoriel-consigne";
  consigne.setAttribute("role", "status");
  consigne.hidden = true;
  racine.append(barre, passer, consigne);
  document.body.append(racine);
  document.body.classList.add("tutoriel");

  function manette(): boolean {
    try {
      return !!navigator.getGamepads?.().some((p) => !!p?.connected);
    } catch {
      return false;
    }
  }
  /** La touche (ou le bouton) d'une action, dessinée. */
  const touche = (texte: string) => el("kbd", "tuto__touche", texte);
  function dessin(id: IdConsigne): HTMLElement {
    const d = el("div", "tuto__dessin");
    const actions = DESSINS[id].actions;
    if (actions.length === 0) d.append(trace(id === "pointDePassage" ? TRACES.portique : id === "turbo" ? TRACES.plaque : TRACES.arrivee));
    else if (appareil === "clavier") for (const a of actions) d.append(touche(h.commandes.nomsTouches(a, h.langue())[0] ?? "—"));
    else if (appareil === "manette") d.append(id === "tourner" ? trace(TRACES.stick) : touche(h.commandes.nomLiaison(actions[0]!, h.langue())));
    else if (id === "tourner") d.append(bouton(trace(TRACES.gauche)), bouton(trace(TRACES.droite)));
    else if (id === "revenir") d.append(bouton(h.icone("drapeau")));
    else d.append(bouton(t(id === "accelerer" ? "tactile.gaz" : "tactile.frein"), id === "accelerer"));
    return d;
  }
  /** Un bouton tactile en petit (la même forme que ceux des bords de l'écran). */
  function bouton(contenu: Node | string, gaz = false): HTMLElement {
    const b = el("span", gaz ? "tuto__bouton tuto__bouton--gaz" : "tuto__bouton");
    b.append(contenu);
    return b;
  }

  function dessinerBarre(): void {
    titre.textContent = t("tutoriel.titre");
    const n = logique.faites();
    pips.setAttribute("aria-label", t("tutoriel.etapes.aria", { n: Math.min(CONSIGNES.length, n + (logique.courante ? 1 : 0)), total: CONSIGNES.length }));
    CONSIGNES.forEach((c, i) => {
      const s = logique.statuts[c];
      pips.children[i]!.className = s === "faite" ? "fait" : s === "montree" ? "ici" : s === "passee" ? "passe" : "";
    });
    passer.replaceChildren(el("span", "", t("tutoriel.passer")));
    if (appareil === "clavier") passer.append(touche(h.commandes.nomsTouches("passer", h.langue())[0] ?? "—"));
    else if (appareil === "manette") passer.append(touche(h.commandes.nomLiaison("passer", h.langue())));
  }
  function dessinerConsigne(): void {
    const id = logique.courante;
    for (const e of allumes) e.classList.remove("tuto-allume");
    allumes = [];
    if (!id) {
      consigne.hidden = true;
      consigne.removeAttribute("data-consigne");
      return;
    }
    const d = DESSINS[id];
    // Les touches et boutons CHOISIS par le joueur (lot M2) : `{gauche}`, `{m_freiner}`…
    const texte = d.forme === "commun" ? t(`tutoriel.${id}.texte`) : t(`tutoriel.${id}.${appareil}`, h.commandes.parametres(h.langue()));
    const corps = el("div", "tuto__texte");
    corps.append(el("h2", "tuto__consigne-titre", t(`tutoriel.${id}.titre`)), el("p", "", texte));
    consigne.replaceChildren(dessin(id), corps);
    consigne.dataset.consigne = id;
    consigne.hidden = false;
    // Une nouvelle consigne rejoue son entrée (la classe est retirée puis remise à l'image suivante).
    consigne.classList.remove("tuto__consigne--entre");
    requestAnimationFrame(() => consigne.classList.add("tuto__consigne--entre"));
    if (appareil === "tactile" && d.tactile) {
      allumes = [...document.querySelectorAll(d.tactile)];
      for (const e of allumes) e.classList.add("tuto-allume");
    }
  }
  const redessiner = () => {
    dessinerBarre();
    dessinerConsigne();
  };
  redessiner();
  h.onLangue(redessiner);
  h.commandes.surChangement(redessiner); // les touches choisies (lot M2)

  // Clavier : la touche « passer » (réglable, jamais Échap) ; un appui au clavier fait dessiner les touches, un appui sur la manette ses boutons.
  window.addEventListener("keydown", (e) => {
    if (e.repeat || racine.hidden) return;
    if (!h.tactile && appareil !== "clavier") {
      appareil = "clavier";
      redessiner();
    }
    const cible = e.target as HTMLElement | null;
    if (cible && (cible.tagName === "INPUT" || cible.tagName === "TEXTAREA")) return;
    if (h.commandes.actionDeTouche(e.code) === "passer" && h.actif()) {
      e.preventDefault();
      h.passer();
    }
  });

  return {
    image(e, dt) {
      if (racine.hidden) return;
      // La manette : le bouton « passer » (front montant), et ses boutons dessinés dès qu'elle sert.
      const pad = navigator.getGamepads?.().find((p): p is Gamepad => !!p && p.connected);
      if (pad) {
        const appui = h.commandes.enfonceeManette("passer", pad);
        if (appui && !padPasser && h.actif()) h.passer();
        padPasser = appui;
        if (!h.tactile && appareil !== "manette" && pad.buttons.some((b) => b.pressed)) {
          appareil = "manette";
          redessiner();
        }
      }
      const ev = logique.pas(e, dt);
      if (ev.faite) h.ding();
      if (ev.faite || ev.montree || ev.passee) redessiner();
    },
    arrivee() {
      racine.hidden = true;
      for (const e of allumes) e.classList.remove("tuto-allume");
      allumes = [];
    },
    recommencer() {
      logique = new LogiqueTutoriel();
      racine.hidden = false;
      redessiner();
    },
    etat: () => ({ courante: logique.courante, statuts: { ...logique.statuts }, appareil }),
  };
}

/** L'état de la course que lit le tutoriel, tiré de ce que le jeu a déjà (lecture seule). */
export function etatCourse(o: { track: Track; x: number; z: number; enCourse: boolean; points: number; reprises: number; chute: boolean; vitesse: number; gaz: boolean; volant: number; frein: boolean; turbo: boolean; fini: boolean }): EtatCourse {
  return { enCourse: o.enCourse, bloc: blocSous(o.track, o.x, o.z), points: o.points, reprises: o.reprises, chute: o.chute, vitesse: o.vitesse, gaz: o.gaz, volant: o.volant, frein: o.frein, turbo: o.turbo, fini: o.fini };
}
