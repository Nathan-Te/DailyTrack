import "@cdj/ui/src/doux.css"; // lot UI1 : la variante douce des jeux (la vitrine la charge à la demande avec cette section)
import { avatar, barreJeu, bouton, el, icone, medaille, traducteur, formatDate, formatNumeroJour, formatRang, formatTemps, type Langue, type NomIcone } from "@cdj/ui";
import { CATALOGUE_COMMUN } from "@cdj/ui";
import { parisDay } from "@cdj/clock";
import { barreDuBas, boutonTactile, echelleMedailles, medailleDouce, petiteMedaille, plaqueCourse } from "@cdj/ui/src/doux";
import { CATALOGUE_VITRINE } from "./catalogueVitrine";

// Lot UI1 (charte rév. 23, § 14) : la section « Nouvelle interface des jeux » de la vitrine `/ui/` — les pièces de la variante douce posées comme dans les maquettes du lot MQ3, aux couleurs de Track ou de Jump,
// en clair ou de nuit, à la taille d'un ordinateur ou d'un téléphone couché. Valeurs de démonstration, aucun appel au serveur.

const CHOIX = {
  jeu: ["track", "jump"],
  ambiance: ["claire", "nuit"],
  format: ["ordinateur", "tel"],
} as const;
type Axe = keyof typeof CHOIX;
type Etat = { [A in Axe]: (typeof CHOIX)[A][number] };

const SEUILS = [
  { type: "bronze", ms: 37_387 },
  { type: "argent", ms: 35_344 },
  { type: "or", ms: 34_519 },
  { type: "diamant", ms: 33_041 },
] as const;
const TEMPS = 34_928;

export function remplirDoux(l: Langue): HTMLElement {
  const t = traducteur(l, CATALOGUE_VITRINE, CATALOGUE_COMMUN);
  const etat: Etat = { jeu: "track", ambiance: "claire", format: "ordinateur" };
  const temps = (ms: number): string => formatTemps(ms, l);
  const jour = parisDay(Date.now());
  const nomMedaille = (m: (typeof SEUILS)[number]["type"]): string => t.t(`medaille.${m}`);
  const nomJeu = (): string => t.t(etat.jeu === "track" ? "jeu.track.titre" : "jeu.jump.titre");
  const pictogramme = (n: NomIcone): Node => icone(n, { taille: 20 });
  const plaque = (nom: string, n: NomIcone): HTMLElement => plaqueCourse(el("button", { attrs: { type: "button", "aria-label": nom } }, pictogramme(n)));
  const poser = (classe: string, ...enfants: (Node | null)[]): HTMLElement => el("div", { classe: `vitrine-doux__pose vitrine-doux__pose--${classe}` }, ...enfants);
  const aplat = (): HTMLElement => el("div", { classe: "doux-aplat" });
  const titre = (texte: string): HTMLElement => el("p", { classe: "doux-titre", texte });
  const legende = (texte: string): HTMLElement => el("p", { classe: "doux-legende", texte });
  const puce = (texte: string, sorte = ""): HTMLElement => el("li", { classe: `doux-puce${sorte ? ` doux-puce--${sorte}` : ""}`, texte });
  const action = (texte: string): HTMLElement => bouton({ texte, variante: etat.jeu, pleineLargeur: true });
  const secondaire = (texte: string): HTMLElement => bouton({ texte, variante: "secondaire" });

  const tuile = (n: NomIcone, titreTuile: string, detail: string, forte = false): HTMLElement =>
    el(
      "button",
      { classe: `doux-tuile${forte ? " doux-tuile--action" : ""}`, attrs: { type: "button" } },
      pictogramme(n),
      el("span", { classe: "doux-tuile__textes" }, el("span", { classe: "doux-tuile__titre", texte: titreTuile }), el("span", { classe: "doux-tuile__detail", texte: detail })),
    );

  const menu = (): Node[] => [
    poser("haut-gauche", plaqueCourse(el("span", { texte: "‹ DU JOUR" }))), // i18n-ok: le logo
    poser("haut-droite", plaque(t.t("pleinEcran.entrer"), "pleinEcran")),
    poser("bas-gauche", tuile("horloge", t.t(etat.jeu === "track" ? "vitrine.doux.jour.track" : "vitrine.doux.jour.jump"), t.t("vitrine.doux.jour.detail"), true), tuile("drapeau", t.t("vitrine.doux.campagne"), t.t("vitrine.doux.campagne.detail"))),
    poser(
      "bas-droite",
      tuile(etat.jeu === "track" ? "profil" : "crane", t.t(etat.jeu === "track" ? "vitrine.doux.salon" : "vitrine.doux.carnage"), t.t("vitrine.doux.salon.detail")),
      tuile("camera", t.t(etat.jeu === "track" ? "vitrine.doux.garage" : "vitrine.doux.look"), t.t("vitrine.doux.garage.detail")),
    ),
    poser(
      "bas-centre",
      barreDuBas(t.t("vitrine.doux.menu"), [
        { texte: t.t("vitrine.doux.reglages"), icone: pictogramme("camera") },
        { texte: t.t("vitrine.doux.classement"), icone: pictogramme("drapeau") },
        { texte: t.t("vitrine.doux.jours"), icone: pictogramme("horloge") },
        { texte: t.t("vitrine.doux.aide"), icone: pictogramme("chevron") },
        { texte: t.t("vitrine.doux.profil"), icone: pictogramme("profil") },
      ]),
    ),
  ];

  const course = (): Node[] => [
    poser("haut-gauche", plaqueCourse(el("button", { attrs: { type: "button", "aria-label": t.t("vitrine.doux.pause") }, texte: "Ⅱ" }), el("button", { attrs: { type: "button", "aria-label": t.t("pleinEcran.entrer") } }, pictogramme("pleinEcran")))),
    poser("haut-centre", plaqueCourse(temps(7_992), "2/5")),
    poser("haut-droite", plaqueCourse(el("span", {}, medaille(t, { type: "or", obtenue: true }), ` ${temps(34_519)}`))),
    poser("bas-gauche", el("div", { classe: "vitrine-doux__rang" }, boutonTactile({ texte: "‹", nom: t.t("vitrine.doux.gauche") }), boutonTactile({ texte: "›", nom: t.t("vitrine.doux.droite") }))),
    poser(
      "bas-droite",
      el(
        "div",
        { classe: "vitrine-doux__rang" },
        etat.jeu === "track" ? boutonTactile({ texte: t.t("vitrine.doux.frein"), nom: t.t("vitrine.doux.frein") }) : null,
        boutonTactile({ texte: t.t(etat.jeu === "track" ? "vitrine.doux.gaz" : "vitrine.doux.saut"), nom: t.t(etat.jeu === "track" ? "vitrine.doux.gaz" : "vitrine.doux.saut"), action: true }),
      ),
    ),
  ];

  const arrivee = (): Node[] => [
    aplat(),
    poser(
      "panneau-droite",
      el(
        "div",
        { classe: "doux-panneau" },
        legende(`${nomJeu()} · ${formatNumeroJour(15, l)}`),
        el("div", { classe: "vitrine-doux__rang" }, ...(["bronze", "argent", "or", "diamant"] as const).map((m) => petiteMedaille(m, nomMedaille(m)))),
        el("div", { classe: "vitrine-doux__rang" }, medailleDouce("argent", nomMedaille("argent")), el("div", {}, el("p", { classe: "doux-titre dj-chiffres", texte: temps(TEMPS) }), el("p", { texte: t.t("vitrine.doux.argent") }))),
        el("ul", { classe: "doux-puces" }, puce(t.t("vitrine.doux.record"), "forte"), puce(formatRang(3, l)), puce(t.t("vitrine.doux.ecart", { ecart: temps(TEMPS - SEUILS[2].ms) }), "visee")),
        echelleMedailles(
          t.t("vitrine.doux.echelle"),
          SEUILS.map((s) => {
            const eue = TEMPS <= s.ms;
            const viser = s.type === "or";
            return { type: s.type, nom: nomMedaille(s.type), valeur: temps(s.ms), etat: eue ? ("eue" as const) : viser ? ("viser" as const) : undefined, mention: eue ? `✓ ${t.t("vitrine.doux.obtenue")}` : viser ? t.t("vitrine.doux.viser") : undefined };
          }),
        ),
        action(t.t("vitrine.doux.suivant")),
        el("div", { classe: "vitrine-doux__rang" }, secondaire(t.t("vitrine.doux.rejouer")), secondaire(t.t("vitrine.doux.partager")), el("button", { classe: "dj-bouton dj-bouton--secondaire doux-bouton--plat", attrs: { type: "button" }, texte: "Menu" })), // i18n-ok: même mot dans les deux langues
      ),
    ),
  ];

  const classement = (): Node[] => {
    const corps = el("div", { classe: "vitrine-doux__classement" });
    void Promise.all([import("@cdj/ui/src/classement"), import("@cdj/ui/src/catalogue.classement")]).then(([c, cat]) => {
      const tc = traducteur(l, CATALOGUE_COMMUN, cat.CATALOGUE_CLASSEMENT);
      const places = ["Orage", "Crabe", "Mulot", "Kiwi", "Delta"].map((nom, i) => ({
        rang: i + 1,
        rangLu: formatRang(i + 1, l),
        nom,
        visuel: (taille: string) => avatar(tc, { pseudo: nom, ref: `aaaaaaaaaaa${i}`, taille: taille === "premier" ? (etat.format === "tel" ? 48 : 84) : taille === "suivant" ? (etat.format === "tel" ? 44 : 68) : 32, decoratif: true }),
        valeur: temps(36_219 + i * 640),
        ecart: i === 0 ? null : `+${temps(i * 640)}`,
        moi: nom === "Delta",
        toi: nom === "Delta" ? t.t("vitrine.classement.toi") : null,
        ouvrir: null,
        repere: nom,
      }));
      corps.replaceChildren(c.podium(tc, places.slice(0, 3), { avance: temps(640) }), el("ol", { classe: "classement-liste" }, ...places.slice(3).map((p) => c.ligne(tc, p, { absent: t.t("vitrine.classement.pasFini") }))));
    });
    const rail = el(
      "div",
      { classe: "doux-rail", attrs: { role: "radiogroup", "aria-label": t.t("vitrine.doux.filtre") } },
      ...(["vitrine.doux.tous", "vitrine.doux.amis", "vitrine.doux.groupe"] as const).map((k, i) => el("button", { attrs: { type: "button", role: "radio", "aria-checked": String(i === 0) }, texte: t.t(k) })),
    );
    return [aplat(), poser("panneau-centre", el("div", { classe: "doux-panneau", attrs: { tabindex: 0, role: "group", "aria-label": t.t("vitrine.doux.classement") } }, titre(t.t("vitrine.doux.classement")), rail, corps))];
  };

  // Un écran à cadre (`.cadre`) : la barre, le panneau, le pied. Construit à la main : pas un dialogue, la vitrine ne prend pas le focus.
  const pause = (): Node[] => [
    el(
      "div",
      { classe: "cadre" },
      barreJeu(t, { href: "#", jour, numero: 15 }),
      el(
        "div",
        { classe: "cadre__defile" },
        el(
          "div",
          { classe: "doux-panneau" },
          titre(t.t("vitrine.doux.pause")),
          action(t.t("vitrine.doux.reprendre")),
          el("div", { classe: "vitrine-doux__rang" }, secondaire(t.t("vitrine.doux.rejouer")), secondaire(t.t("vitrine.doux.reglages")), secondaire(t.t("vitrine.doux.aide"))),
          el("div", { classe: "vitrine-grille vitrine-grille--4" }, ...SEUILS.map((s) => medaille(t, { type: s.type, obtenue: TEMPS <= s.ms, forme: "case", jeu: etat.jeu, valeur: temps(s.ms) }))),
          el("p", { classe: "doux-bloc", texte: t.t("vitrine.doux.info", { date: formatDate(jour, l) }) }),
        ),
        el("div", { classe: "cadre__pied" }, secondaire(t.t("arrivee.jeuSuivant", { jeu: t.t(etat.jeu === "track" ? "jeu.jump.nom" : "jeu.track.nom") }))),
      ),
    ),
  ];

  const ECRANS = [
    ["menu", menu],
    ["course", course],
    ["arrivee", arrivee],
    ["classement", classement],
    ["pause", pause],
  ] as const;

  const scenes = el("div", { classe: "vitrine-doux__scenes" });
  const rendre = (): void => {
    scenes.replaceChildren(
      ...ECRANS.map(([nom, contenu]) =>
        el(
          "figure",
          { classe: "vitrine-doux__figure" },
          el("figcaption", { classe: "vitrine-sous-titre", texte: t.t(`vitrine.doux.ecran.${nom}`) }),
          el(
            "div",
            { classe: "vitrine-doux__defile", attrs: { tabindex: 0, role: "group", "aria-label": t.t(`vitrine.doux.ecran.${nom}`) } },
            el("div", { classe: `vitrine-doux__cadre vitrine-doux__cadre--${etat.format}`, attrs: { "data-ecran": nom, "data-dj-doux": etat.jeu, "data-ambiance": etat.ambiance, "data-format": etat.format === "tel" ? "tel" : null } }, ...contenu()),
          ),
        ),
      ),
    );
  };

  const bascules = (Object.keys(CHOIX) as Axe[]).map((axe) => {
    const groupe = el("div", { classe: "vitrine-doux__bascule", attrs: { role: "group", "aria-label": t.t(`vitrine.doux.axe.${axe}`), "data-axe": axe } });
    groupe.append(
      ...CHOIX[axe].map((valeur) => {
        const b = bouton({ texte: t.t(`vitrine.doux.choix.${valeur}`), variante: "secondaire" });
        b.setAttribute("aria-pressed", String(etat[axe] === valeur));
        b.dataset.valeur = valeur;
        b.addEventListener("click", () => {
          (etat as Record<Axe, string>)[axe] = valeur;
          for (const x of groupe.querySelectorAll("button")) x.setAttribute("aria-pressed", String(x.dataset.valeur === valeur));
          rendre();
        });
        return b;
      }),
    );
    return groupe;
  });
  rendre();
  return el("div", { classe: "vitrine-doux", attrs: { lang: l } }, el("p", { classe: "vitrine-intro", texte: t.t("vitrine.doux.intro") }), el("div", { classe: "vitrine-ligne" }, ...bascules), scenes);
}
