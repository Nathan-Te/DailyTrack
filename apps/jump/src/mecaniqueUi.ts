// Lot JM4 : la mécanique à l'honneur, annoncée à l'accueil et à la pause (« Aujourd'hui : gravité », avec son icône). Elle vient du niveau
// lui-même (`level.mecanique`) : un jour de repli n'en a pas, et rien n'est alors annoncé. Les icônes sont ici et non dans le socle : le
// portail ne les paie pas. Trait de la charte (grille de 24, `currentColor`, décoratif : le texte est à côté).
import type { MecaniqueDuJour } from "@cdj/jump-sim";
import { el, svg } from "@cdj/ui";
import { t } from "./i18n";

const TRACES: Record<MecaniqueDuJour, readonly string[]> = {
  mobile: ["M4 13h16v4H4z", "M8 9l-4-3 4-3M4 6h16M16 3l4 3-4 3"],
  mural: ["M5 3v18", "M9 17l6-4-4-3 6-5", "M13 5h4v4"],
  gravite: ["M7 20V5M3 9l4-4 4 4", "M17 4v15M13 15l4 4 4-4"],
  canon: ["M3 15l11-7 3 4-11 7z", "M7 18a3 3 0 1 0 .1 0z", "M18 7h3M17 4l2-2"],
  ennemi: ["M5 20V11a7 7 0 0 1 14 0v9l-3-2-2 2-2-2-2 2-2-2z", "M8 10l3 2M16 10l-3 2"],
  danger: ["M12 3 2 20h20z", "M12 9v5M12 17v1"],
};

/** La ligne d'annonce (vide et cachée sans mécanique) ; `maj` la redessine, dans la langue en cours. */
export function ligneMecanique(classe: string): { element: HTMLElement; maj(m: MecaniqueDuJour | null): void } {
  const element = el("p", { classe: ["mecanique", classe], attrs: { hidden: true } });
  return {
    element,
    maj(m) {
      element.hidden = m === null;
      element.dataset.mecanique = m ?? "";
      if (m === null) return void element.replaceChildren();
      const icone = svg(
        "svg",
        { classe: "mecanique__icone", attrs: { viewBox: "0 0 24 24", width: 20, height: 20, fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "square", "aria-hidden": "true", focusable: "false" } },
        ...TRACES[m].map((d) => svg("path", { attrs: { d } })),
      );
      element.replaceChildren(icone, el("span", {}, t("accueil.mecanique", { mecanique: t(`mecanique.${m}`) })));
    },
  };
}
