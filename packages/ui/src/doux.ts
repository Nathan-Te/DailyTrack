// Lot UI1 (charte rév. 23) — les pièces neuves de la variante douce des jeux (les habillages des composants existants sont dans `doux.css`, aucun code). **Module à part, jamais dans `index.ts`** :
// un jeu qui ne l'importe pas ne paie rien. Les textes sont donnés par l'appelant (aucune clé au catalogue commun) et posés en `textContent`.
import { el } from "./dom";
import "./medailles.css";

export type MedailleDouce = "diamant" | "or" | "argent" | "bronze";

export interface CibleDouce {
  type: MedailleDouce;
  nom: string;
  valeur: string;
  /** `eue` : obtenue ; `viser` : la prochaine, entourée. */
  etat?: "eue" | "viser";
  /** La ligne sous le seuil (« ✓ obtenue », « à viser ») : l'état ne tient pas à la couleur seule. */
  mention?: string;
}

/** La grande médaille d'une arrivée (dessin : `medailles.css`), avec son éclat. `nom` : lu (la couleur ne porte pas l'information). */
export function medailleDouce(type: MedailleDouce, nom: string): HTMLElement {
  return el("span", { classe: `doux-medaille doux-medaille--heros dj-medaille--${type} dj-medaille`, attrs: { role: "img", "aria-label": nom } });
}

/** La même en petit (listes, course, tuiles) : sans éclat. Sans `nom`, elle est décorative (le texte à côté dit le métal). */
export function petiteMedaille(type: MedailleDouce, nom?: string): HTMLElement {
  return el("span", { classe: `doux-medaille doux-medaille--petite dj-medaille--${type} dj-medaille`, attrs: nom ? { role: "img", "aria-label": nom } : { "aria-hidden": "true" } });
}

/** L'échelle des seuils, dans l'ordre donné. */
export function echelleMedailles(nom: string, cibles: readonly CibleDouce[]): HTMLElement {
  return el(
    "ol",
    { classe: "doux-echelle", attrs: { "aria-label": nom } },
    ...cibles.map((c) =>
      el(
        "li",
        { classe: `doux-cible dj-medaille dj-medaille--${c.type}${c.etat ? ` doux-cible--${c.etat}` : ""}` },
        el("span", { classe: "doux-cible__pastille", attrs: { "aria-hidden": "true" } }),
        el("span", { classe: "doux-cible__nom", texte: c.nom }),
        el("span", { classe: "doux-cible__valeur", texte: c.valeur }),
        el("span", { classe: "doux-cible__mention", texte: c.mention ?? "" }),
      ),
    ),
  );
}

/** Une plaque de course : chaque élément est une case, séparée par un trait ; un `button` reste un bouton de 44 px. */
export function plaqueCourse(...cases: (string | Node)[]): HTMLElement {
  return el("div", { classe: "doux-plaque" }, ...cases.map((c) => (c instanceof HTMLButtonElement ? c : el("span", { classe: "doux-plaque__case" }, c))));
}

/** Un bouton tactile. `nom` : lu (« Gauche » derrière « ‹ »). */
export function boutonTactile(o: { texte: string; nom: string; action?: boolean }): HTMLButtonElement {
  const b = el("button", { classe: `doux-doigt${o.action ? " doux-doigt--action" : ""}`, attrs: { type: "button", "aria-label": o.nom }, texte: o.texte });
  return b as HTMLButtonElement;
}

/** La barre du bas du menu : des boutons (`onClick`) ou des liens (`href`), icône décorative et mot. */
export function barreDuBas(nom: string, entrees: readonly { texte: string; icone?: Node; href?: string; onClick?: () => void }[]): HTMLElement {
  return el(
    "nav",
    { classe: "doux-barre-bas", attrs: { "aria-label": nom } },
    ...entrees.map((e) => {
      const n = el(e.href ? "a" : "button", { attrs: e.href ? { href: e.href } : { type: "button" } }, ...(e.icone ? [e.icone] : []), el("span", { texte: e.texte }));
      if (e.onClick) n.addEventListener("click", e.onClick);
      return n;
    }),
  );
}
