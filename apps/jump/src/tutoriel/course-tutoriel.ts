import { TUTORIEL_DONNEES, TUTORIEL_ID, tutorielLevel } from "@cdj/jump-sim";
import { bouton, el, icone, suivreDialogue, svg } from "@cdj/ui";
import { commandes } from "../commandes";
import { ajouterTextes, langueCourante, onLangue, t } from "../i18n";
import { dansOuverture } from "../sensationsLogique";
import { en as TEXTES_EN } from "../catalogue.tutoriel.en";
import { fr as TEXTES_FR } from "../catalogue.tutoriel.fr";
import { CONSIGNES, LogiqueTutoriel, type EtatCourse, type IdConsigne } from "./tutorielLogique";
import "./tutoriel.css";

// Lot JCG4 — le tutoriel d'arrivée de Jump (`?tutoriel`, ou au lancement : le build CrazyGames, ou le premier passage d'un joueur qui n'a encore joué à rien) : un petit niveau fixe (`tutorielLevel`,
// `@cdj/jump-sim` : des morceaux du catalogue assemblés à la main, preuve rejouée par `packages/jump-sim/test/tutoriel.test.ts`), une consigne à la fois, déclenchée par la position (`tutorielLogique.ts`), avec l'image de
// la commande — le bouton tactile qui pulse, la touche dessinée (celle du joueur : lot M2), le bouton de la manette — et validée par le geste (un « ding »). « Passer le tutoriel » est toujours en vue
// (bouton, touche `passer` — jamais Échap —, bouton de la manette). Rien n'est classé, envoyé ni enregistré : `main.ts` ne fait ni record, ni envoi, ni historique pour ce niveau.
// Chargé à la demande (`import()`) : ni le niveau (7 ko de texte), ni les consignes, ni leurs textes n'alourdissent le premier chargement.

export const TEXTES_TUTORIEL = { fr: TEXTES_FR, en: TEXTES_EN };
ajouterTextes(TEXTES_TUTORIEL); // dès le chargement du module : la barre et l'écran de fin les lisent à leur montage
export { TUTORIEL_DONNEES, TUTORIEL_ID, tutorielLevel };

type Appareil = "tactile" | "clavier" | "manette";

/** Ce que le jeu prête au module. */
export interface HoteTutoriel {
  /** L'appareil tactile (les boutons aux bords de l'écran). */
  tactile: boolean;
  /** Le « ding » d'une consigne réussie. */
  ding: () => void;
  /** « Passer le tutoriel ». */
  passer: () => void;
  /** Le jeu écoute (ni pause, ni fenêtre ouverte) : la touche et le bouton « passer » comptent. */
  actif: () => boolean;
}

export interface ControleTutoriel {
  /** À chaque image : l'état de la partie (`dt` en secondes de temps réel). */
  image(e: EtatCourse, dt: number): void;
  /** L'arrivée : la plaque et la consigne s'effacent (l'écran de fin les remplace). */
  arrivee(): void;
  /** On recommence tout (rejouer le tutoriel sans recharger). */
  recommencer(): void;
  /** L'état, pour les essais (`__jump.tutoriel`). */
  etat(): { courante: IdConsigne | null; statuts: Record<IdConsigne, string>; appareil: Appareil; faites: number };
}

/** Ce que chaque consigne dessine (les actions : touches, bouton de manette) et, sur un écran tactile, les boutons qui pulsent. */
const DESSINS: Record<IdConsigne, { actions: readonly string[]; tactile: string; forme: "par-appareil" | "commun" }> = {
  courir: { actions: ["droite"], tactile: "#tbuttons .tbtn--right", forme: "par-appareil" },
  sauter: { actions: ["sauter"], tactile: "#tbuttons .tbtn--jump", forme: "par-appareil" },
  pointDePassage: { actions: [], tactile: "", forme: "commun" },
  maintenir: { actions: ["sauter"], tactile: "#tbuttons .tbtn--jump", forme: "par-appareil" },
  mur: { actions: ["sauter"], tactile: "#tbuttons .tbtn--jump", forme: "par-appareil" },
  accroche: { actions: [], tactile: "", forme: "commun" },
  gravite: { actions: [], tactile: "", forme: "commun" },
  danger: { actions: [], tactile: "", forme: "commun" },
  reprendre: { actions: ["reprendre"], tactile: "#btn-respawn", forme: "par-appareil" },
  voieLente: { actions: [], tactile: "", forme: "commun" },
  finir: { actions: [], tactile: "", forme: "commun" },
};

/** Un petit dessin au trait (SVG, `currentColor`) : jamais d'émoji ni de caractère que les polices n'ont pas. */
function trace(d: string, vue = "0 0 40 30"): SVGSVGElement {
  return svg("svg", { classe: "tuto__trace", attrs: { viewBox: vue, "aria-hidden": "true", focusable: "false" } }, svg("path", { attrs: { d, fill: "none", stroke: "currentColor", "stroke-width": 4, "stroke-linecap": "square" } }));
}
const TRACES = {
  droite: "M14 5l12 10-12 10",
  stick: "M20 7a8 8 0 1 0 0.1 0M3 15h6M31 15h6", // le stick gauche de la manette
  fanion: "M9 28V4M9 5h20l-5 6 5 6H9", // le point de passage
  scie: "M20 8a7 7 0 1 0 0.1 0M20 1v4M20 25v4M5 15h4M31 15h4M9 4l3 3M28 23l3 3M31 4l-3 3M12 23l-3 3", // la scie
  accroche: "M12 3v24M12 8l8 5M12 15l8 5M12 22l8 5", // le mur accrocheur : les hachures du ruban
  portique: "M8 28V6h24v22M20 12v13M14 19l6-7 6 7", // le portique de gravité : deux montants, un arc, une flèche
  voie: "M8 27h8V15h8V4", // la seconde voie : l'escalier qui monte dans le mur
  damier: "M8 28V4h24v14H8M8 11h24M15 4v14M23 4v14", // l'arrivée
};

export function monterTutoriel(h: HoteTutoriel): ControleTutoriel {
  const route = TUTORIEL_DONNEES.voiesLentes[0]!;
  let logique = new LogiqueTutoriel((cx, cy) => dansOuverture(route, cx, cy));
  let appareil: Appareil = h.tactile ? "tactile" : manette() ? "manette" : "clavier";
  let padPasser = true; // le bouton tenu au chargement ne compte pas : il faut un appui
  let allumes: Element[] = [];

  const racine = el("div", { classe: "tuto", attrs: { id: "tutoriel" } });
  const barre = el("div", { classe: "tuto__barre plaque" });
  const titre = el("b", { classe: "tuto__titre" });
  const pips = el("div", { classe: "tuto__pips", attrs: { role: "img" } }, ...CONSIGNES.map(() => el("i")));
  barre.append(titre, pips);
  const passer = el("button", { classe: "tuto__passer plaque", attrs: { id: "tutoriel-passer", type: "button" } });
  passer.addEventListener("click", () => {
    passer.blur();
    h.passer();
  });
  const consigne = el("div", { classe: "tuto__consigne plaque", attrs: { id: "tutoriel-consigne", role: "status", hidden: true } });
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
  const touche = (texte: string) => el("kbd", { classe: "tuto__touche", texte });
  function bouton3(contenu: Node | string, saut = false): HTMLElement {
    return el("span", { classe: ["tuto__bouton", saut && "tuto__bouton--saut"] }, contenu);
  }
  function dessin(id: IdConsigne): HTMLElement {
    const d = el("div", { classe: "tuto__dessin" });
    const actions = DESSINS[id].actions;
    const langue = langueCourante();
    if (actions.length === 0) d.append(trace(id === "pointDePassage" ? TRACES.fanion : id === "danger" ? TRACES.scie : id === "voieLente" ? TRACES.voie : id === "accroche" ? TRACES.accroche : id === "gravite" ? TRACES.portique : TRACES.damier));
    else if (appareil === "clavier") for (const a of actions) d.append(touche(commandes.nomsTouches(a, langue)[0] ?? "—"));
    else if (appareil === "manette") d.append(id === "courir" ? trace(TRACES.stick) : touche(commandes.nomLiaison(actions[0]!, langue)));
    else if (id === "courir") d.append(bouton3(trace(TRACES.droite)));
    else if (id === "reprendre") d.append(bouton3(icone("drapeau", { taille: 20 })));
    else d.append(bouton3(t("tactile.saut"), true));
    return d;
  }

  function dessinerBarre(): void {
    titre.textContent = t("tutoriel.titre");
    const n = logique.faites();
    pips.setAttribute("aria-label", t("tutoriel.etapes.aria", { n: Math.min(CONSIGNES.length, n + (logique.courante ? 1 : 0)), total: CONSIGNES.length }));
    CONSIGNES.forEach((c, i) => {
      const s = logique.statuts[c];
      pips.children[i]!.className = s === "faite" ? "fait" : s === "montree" ? "ici" : s === "passee" ? "passe" : "";
    });
    passer.replaceChildren(el("span", { texte: t("tutoriel.passer") }));
    if (appareil === "clavier") passer.append(touche(commandes.nomsTouches("passer", langueCourante())[0] ?? "—"));
    else if (appareil === "manette") passer.append(touche(commandes.nomLiaison("passer", langueCourante())));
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
    // Les touches et boutons CHOISIS par le joueur (lot M2) : `{sauter}`, `{m_sauter}`… (`t` les remplace : `definirParametresCommuns`, `commandes.ts`).
    const texte = d.forme === "commun" ? t(`tutoriel.${id}.texte`) : t(`tutoriel.${id}.${appareil}`);
    consigne.replaceChildren(dessin(id), el("div", { classe: "tuto__texte" }, el("h2", { classe: "tuto__consigne-titre", texte: t(`tutoriel.${id}.titre`) }), el("p", { texte })));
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
  onLangue(redessiner);
  commandes.surChangement(redessiner); // les touches choisies (lot M2)

  // Clavier : la touche « passer » (réglable, jamais Échap) ; un appui au clavier fait dessiner les touches, un appui sur la manette ses boutons.
  window.addEventListener("keydown", (e) => {
    if (e.repeat || racine.hidden) return;
    if (!h.tactile && appareil !== "clavier") {
      appareil = "clavier";
      redessiner();
    }
    const cible = e.target as HTMLElement | null;
    if (cible && (cible.tagName === "INPUT" || cible.tagName === "TEXTAREA")) return;
    if (commandes.actionDeTouche(e.code) === "passer" && h.actif()) {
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
        const appui = commandes.enfonceeManette("passer", pad);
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
      logique = new LogiqueTutoriel((cx, cy) => dansOuverture(route, cx, cy));
      racine.hidden = false;
      redessiner();
    },
    etat: () => ({ courante: logique.courante, statuts: { ...logique.statuts }, appareil, faites: logique.faites() }),
  };
}

export interface FinTutoriel {
  montrer(): void;
  cacher(): void;
  readonly visible: boolean;
}

/** L'écran de fin : « Prêt à sauter ! », le bouton principal mène au niveau du jour, « Rejouer le tutoriel » à côté. */
export function monterFinTutoriel(h: { jour: () => void; rejouer: () => void }): FinTutoriel {
  const racine = el("div", { classe: "tuto-fin", attrs: { id: "tutoriel-fin", hidden: true } });
  const carte = el("section", { classe: "tuto-fin__carte doux-panneau", attrs: { role: "dialog", "aria-modal": "true" } });
  racine.append(carte);
  let principal: HTMLElement | null = null;
  function dessiner(): void {
    principal = bouton({ texte: t("tutoriel.fin.jour"), variante: "jump", pleineLargeur: true, onClick: h.jour });
    principal.id = "tutoriel-fin-jour";
    const rejouer = bouton({ texte: t("tutoriel.fin.rejouer"), variante: "secondaire", pleineLargeur: true, onClick: h.rejouer });
    rejouer.id = "tutoriel-fin-rejouer";
    carte.setAttribute("aria-label", t("tutoriel.fin.titre"));
    carte.replaceChildren(el("h2", { classe: "tuto-fin__titre", texte: t("tutoriel.fin.titre") }), el("p", { classe: "tuto-fin__texte", texte: t("tutoriel.fin.texte") }), el("div", { classe: "tuto-fin__actions" }, principal, rejouer));
  }
  dessiner();
  document.body.append(racine);
  suivreDialogue(racine, { focusInitial: () => principal });
  onLangue(() => {
    const avait = principal !== null && document.activeElement === principal;
    dessiner();
    if (avait) principal?.focus({ preventScroll: true });
  });
  return {
    montrer() {
      racine.hidden = false;
      principal?.focus({ preventScroll: true });
    },
    cacher() {
      racine.hidden = true;
    },
    get visible() {
      return !racine.hidden;
    },
  };
}
