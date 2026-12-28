import { bouton, creerCadre, barreJeu, el, type TraducteurCommun } from "@cdj/ui";
import { pointsDAide } from "./bilan";
import { commandesDuJeu, cleAction } from "./commandes";
import type { ContexteJeu } from "./types";

// « Comment jouer » (à la demande) : les points du jeu (`DefinitionJeu.aide`, clés de son catalogue) et le rappel des commandes choisies ; ouvert une fois au premier lancement (`<id>:aide:vu`), puis à la demande.
export const cleAideVue = (fiche: { prefixe: string }): string => `${fiche.prefixe}aide:vu`;
export function aideDejaVue(fiche: { prefixe: string }, stockage: Pick<Storage, "getItem"> | null): boolean {
  try {
    return stockage?.getItem(cleAideVue(fiche)) === "1";
  } catch {
    return true; // stockage refusé : on ne harcèle pas
  }
}

export function monterAide<C>(c: ContexteJeu<C>): { ouvrir(): void } {
  const { t } = c.i18n;
  const ok = bouton({ texte: t("kit.aide.ok"), variante: "marque" }) as HTMLButtonElement;
  ok.id = "jeu-aide-ok";
  ok.classList.add("jeu-jouer", "jeu-jouer--petit");
  // Variante douce (lot UI4-B) : le nom lu des retours de barre contient le texte vu (WCAG 2.5.3) ; les autres jeux du kit ne changent pas.
  const cadre = creerCadre({
    id: "jeu-aide",
    haut: true,
    etiquette: "jeu-ecran",
    barre: () => barreJeu(c.i18n.socle() as unknown as TraducteurCommun, { href: "../", jour: c.jour, retour: { texte: t(`jeu.${c.fiche.id}.nom`).toUpperCase(), ariaLabel: c.o.doux ? `${t(`jeu.${c.fiche.id}.nom`).toUpperCase()} : ${t("kit.aide.ok")}` : t("kit.aide.ok"), onClick: fermer } }),
    aria: () => t("kit.aide.aria"),
  });
  const touches = commandesDuJeu(c.fiche, c.def, c.i18n);
  function dessiner(): void {
    cadre.corps.replaceChildren(
      el("h2", { classe: "jeu-ecran__titre", texte: t("kit.aide.titre") }),
      // Lot PG2 : un pas peut avoir un petit dessin à côté (`DefinitionJeu.dessinsAide`, décoratif) ; sans dessin, c'est le `<li>` de texte d'avant.
      el("ul", { classe: "jeu-aide" }, ...pointsDAide(c.def.aide, c.def.dessinsAide).map((p) => (p.dessin ? el("li", { classe: "jeu-aide__pas" }, el("span", { classe: "jeu-aide__dessin", attrs: { "aria-hidden": "true" } }, p.dessin()), el("span", { texte: t(p.cle) })) : el("li", { texte: t(p.cle) })))),
      // Lot « écrans du kit » : le rappel des commandes en schéma, une ligne par action, ses touches en petites touches (comme « Comment jouer » de Tower).
      el(
        "ul",
        { classe: "jeu-aide__commandes" },
        ...[...c.def.actions, ...[{ id: "pause" }]].map((a) => el("li", { classe: "jeu-aide__commande" }, el("span", { texte: t(cleAction(a.id)) }), el("span", { classe: "jeu-aide__touches" }, ...touches.nomsTouches(a.id, c.i18n.langue).map((n) => el("kbd", { classe: "jeu-touche", texte: n }))))),
      ),
      ok,
    );
  }
  function fermer(): void {
    cadre.racine.hidden = true;
    try {
      c.donnees.stockage?.setItem(cleAideVue(c.fiche), "1");
    } catch {
      /* stockage refusé */
    }
  }
  ok.addEventListener("click", fermer);
  return {
    ouvrir() {
      dessiner();
      cadre.majBarre();
      cadre.racine.hidden = false;
      // Lot PG2 : « Comment jouer » s'ouvre **toujours en haut** : le focus va sur « C'est parti » sans faire défiler (avec douze pas la fenêtre s'ouvrait défilée jusqu'au bouton, le titre coupé).
      ok.focus({ preventScroll: true });
      cadre.defile.scrollTop = 0;
    },
  };
}
