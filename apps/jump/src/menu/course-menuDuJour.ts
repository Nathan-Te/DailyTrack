import { lireNouveauDepart } from "@cdj/profile";
import { astuceIphone, avisNouveauDepart, el, icone, svg } from "@cdj/ui";
import { barreDuJour, onJour } from "../cadre";
import { en as TEXTES_EN } from "../catalogue.menu.dujour.en";
import { fr as TEXTES_FR } from "../catalogue.menu.dujour.fr";
import type { HomeOptions, HomeView } from "../home";
import { lier, onLangue, t, traducteurDuSocle } from "../i18n";
import type { ExtrasMenu, HotesExtras } from "./course-menu";

// Lot JCG5 — **ce que le menu de Jump garde de l'accueil, sur Du Jour seulement** : la barre des jeux (« ‹ DU JOUR », la date et le numéro du niveau, le plein écran), le profil commun, les jours passés,
// « Comment jouer » (dans le menu même), le classement du jour, le partage du résultat du jour, « Nouveau départ… », l'astuce de l'iPhone, l'alerte d'un code remplacé ailleurs, les plaques de la communauté.
// Ces éléments nomment le site : **ce module n'est jamais dans le build CrazyGames** (`main.ts` ne l'importe que sous `VITE_MENU_PRINCIPAL` absent ; le test « aucune trace » du zip le garde).

/** Les textes qui ne servent qu'à Du Jour (le nom du site, le classement). */
export const TEXTES_DUJOUR = { fr: TEXTES_FR, en: TEXTES_EN };

/** Les signes de la barre que le socle n'a pas : un carton (les jours passés), une coupe (le classement), une flèche qui sort (le partage). */
const SIGNES = {
  archives: "M3 4h18v4H3z M5 8v12h14V8 M10 12h4",
  coupe: "M7 4h10v5a5 5 0 0 1-10 0z M7 6H4a3 3 0 0 0 3 4 M17 6h3a3 3 0 0 1-3 4 M12 14v4 M8 20h8",
  partage: "M12 15V4 M8 8l4-4 4 4 M5 12v8h14v-8",
};
const signe = (nom: keyof typeof SIGNES): SVGSVGElement =>
  svg("svg", { classe: "dj-icone", attrs: { viewBox: "0 0 24 24", width: 20, height: 20, fill: "none", stroke: "currentColor", "stroke-width": 2.25, "stroke-linecap": "square", "aria-hidden": "true", focusable: "false" } }, svg("path", { attrs: { d: SIGNES[nom] } }));

export interface OptionsExtras extends HomeOptions {
  /** Partager le résultat du jour : rend le message à montrer (« Copié dans le presse-papiers »…), ou `null` si rien à dire (annulé, rien à partager). */
  onShare?(): Promise<string | null>;
}

/** Les extras de Du Jour : `monterMenu` les monte dans ses emplacements. */
export function extrasDuJour(o: OptionsExtras): (h: HotesExtras) => ExtrasMenu {
  return (h) => {
    // La barre des jeux : le retour au site garde l'identifiant de l'accueil (`#home-portail`, e2e de la plateforme).
    const poserBarre = () => {
      h.barre.replaceChildren(barreDuJour({ pleinEcran: true }));
      h.barre.querySelector(".dj-barre-jeu__retour")?.setAttribute("id", "home-portail");
    };
    poserBarre();
    onJour(poserBarre);
    onLangue(poserBarre);

    // Les notes : « Nouveau départ… » (une fois, après la remise à zéro du lancement), l'astuce de l'iPhone (le plein écran), l'alerte d'un code remplacé ailleurs.
    const alerte = el("a", { classe: "menu__alerte", attrs: { id: "menu-revoked", href: o.profilHref, hidden: true } });
    const depart = o.store && lireNouveauDepart(o.store) ? avisNouveauDepart(traducteurDuSocle()) : null;
    const astuce = o.store ? astuceIphone({ textes: () => ({ astuce: t("pleinEcran.iphone"), fermer: t("pleinEcran.iphone.fermer") }), stockage: o.store }) : null;
    h.notes.prepend(...[depart, astuce, alerte].filter((e): e is HTMLElement => e !== null));

    // La barre du bas : jours passés, classement, partage, profil (après « Réglages » et « Comment jouer »).
    const archives = h.petit("menu-archives", "accueil.archives", () => o.onArchives(), signe("archives"));
    const classement = h.petit("menu-classement", "menu.dujour.classement", () => o.onBoard(), signe("coupe"));
    const partager = h.petit("menu-partager", "arrivee.partager", () => void o.onShare?.().then((m) => (retour.textContent = m ?? "")), signe("partage"));
    partager.hidden = true;
    const profil = el("a", { classe: "menu__petit", attrs: { id: "menu-profil", href: o.profilHref } }, icone("profil", { taille: 20 }));
    profil.append(lier(el("span"), "accueil.profil"));
    const retour = h.retour;
    h.pied.append(archives, classement, partager, profil);

    // Les plaques de la communauté (Discord, Ko-fi) : deux plaques de 44 px en bas à gauche de l'écran, à la demande.
    let plaques: HTMLElement | null = null;
    void import("@cdj/ui/src/liensCommunauteJeu").then((m) => {
      const poser = () => {
        plaques?.remove();
        plaques = m.liensCommunaute();
        h.racine.append(plaques);
      };
      poser();
      onLangue(poser);
    });

    return {
      maj(v: HomeView) {
        alerte.hidden = !v.revoked;
        if (v.revoked) alerte.textContent = t("erreur.code_revoked");
        classement.hidden = v.board === null;
        partager.hidden = !v.finished;
        // Le rang du jour (un temps classé aujourd'hui) s'ajoute à l'état du défi du jour.
        const statut = h.racine.querySelector("#menu-jour-statut");
        if (statut && v.rank) statut.textContent = `${v.status} · ${v.rank}`;
      },
      ouvrir() {
        retour.textContent = "";
      },
      fermer() {
        retour.textContent = "";
      },
      pret() {
        /* les jours passés, le classement et le profil répondent avant la fin du chargement, comme à l'accueil */
      },
    };
  };
}
