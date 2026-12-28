import "./rafalesHud.css";
import type { VuePartie } from "@cdj/tower-sim";
import { el, svg } from "@cdj/ui";
import { t } from "./i18n";

// Lot T10 — la plaque de la manche à air (à la demande, seulement pour une partie qui a des rafales) : dans combien de pièces souffle la prochaine rafale, et de quel côté elle pousse d'abord. **Affichage seulement** : elle lit
// `VuePartie.rafale` et `VuePartie.prochaineRafale`. La couleur ne porte jamais seule le sens : la manche se lève, le chiffre descend, l'étiquette dit tout.

/** Ce que la plaque montre (pur, testé) : la pose de la manche, le côté où elle pointe, le chiffre ; `null` : rien à montrer. */
export interface EtatManche {
  pose: "loin" | "proche" | "souffle";
  sens: 1 | -1;
  /** Les pièces à poser avant la rafale (0 : elle est là). */
  dans: number;
  derniere: boolean;
}
export function etatManche(v: Pick<VuePartie, "rafale" | "prochaineRafale">): EtatManche | null {
  if (v.rafale) {
    const s = v.rafale.souffle;
    return { pose: v.rafale.etape === "souffle" ? "souffle" : "proche", sens: s === 0 ? v.rafale.sens : s > 0 ? 1 : -1, dans: 0, derniere: v.rafale.derniere };
  }
  const p = v.prochaineRafale;
  return p ? { pose: p.dans <= 1 ? "proche" : "loin", sens: p.sens, dans: p.dans, derniere: p.derniere } : null;
}

export class PlaqueRafale {
  private readonly chiffre = el("span");
  readonly element: HTMLElement;
  private cle = "?";

  constructor(hote: Element) {
    const bande = (d: string, claire = false): SVGElement => svg("path", { classe: ["rafale__bande", claire && "rafale__bande--claire"], attrs: { d } });
    this.element = el(
      "div",
      { classe: "rafale doux-plaque", attrs: { id: "rafale", role: "img", hidden: true } },
      svg(
        "svg",
        { classe: "rafale__manche", attrs: { viewBox: "0 0 34 28", "aria-hidden": "true" } },
        svg("path", { classe: "rafale__mat", attrs: { d: "M5 3v24" } }),
        svg("g", { classe: "rafale__toile" }, bande("M6 1l8 1v8l-8 1z"), bande("M14 2l8 1v6l-8 1z", true), bande("M22 3l8 1v4l-8 1z")),
      ),
      this.chiffre,
    );
    hote.append(this.element);
  }

  /** Relit la vue ; le DOM n'est touché que quand quelque chose change. */
  maj(v: VuePartie): void {
    const e = etatManche(v);
    const cle = e ? `${e.pose}${e.sens}${e.dans}${e.derniere}` : "";
    if (cle === this.cle) return;
    this.cle = cle;
    this.element.hidden = e === null;
    if (!e) return;
    this.element.className = `rafale doux-plaque rafale--${e.pose} rafale--${e.sens > 0 ? "droite" : "gauche"}`;
    this.chiffre.textContent = e.dans > 0 ? String(e.dans) : "!";
    const sens = t(e.sens > 0 ? "hud.rafale.droite" : "hud.rafale.gauche");
    this.element.setAttribute("aria-label", e.dans > 0 ? t(e.derniere ? "hud.rafale.derniere.aria" : "hud.rafale.aria", { n: e.dans, sens }) : t("hud.rafale.souffle.aria", { sens }));
  }
}
