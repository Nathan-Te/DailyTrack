import { el, icone, suivreDialogue, svg } from "@cdj/ui";
import { fNombre, lier, onLangue, t } from "../i18n";
import type { Home, HomeOptions, HomeView } from "../home";
import { ligneMecanique } from "../mecaniqueUi";
import "./menu.css";
import { SautDuHeros, etatDesTuiles, type VarianteMenu } from "./menuLogique";
import { NIVEAUX_CAMPAGNE, chargerProgression, niveauCourant, totalMedailles, type PlaceCampagne } from "../campagne/campagneLogique";
import type { ServeurNiveaux } from "../campagne/course-campagneClassement";
import { LOOK_DEFAUT, type Look } from "@cdj/jump-sim/src/look";
import { etatLocal, lireGarde, nouveaux, type HoteLook } from "../apparence/course-lookDonnees";
import { jumpySvg } from "../apparence/course-lookDessin";
import { Acteur } from "../apparence/course-lookActeur";
import "../apparence/course-lookTextes";

export { RENOMMES, TEXTES_MENU, type VarianteMenu } from "./menuLogique";

// Lot JCG5 — **le menu principal de Daily Jump** (maquette `docs/jump/maquettes/menu-et-campagne.html`, écran 1) : le titre, les tuiles Campagne (lot JCG6 : ouverte ; son panneau est `campagne/course-campagneMenu.ts`, à la demande), Défi du jour (le niveau, le compte à rebours,
// la série), Carnage (ouvert après l'arrivée du jour, comme l'accueil), Look (lot JCG7 : le compte des objets gagnés, l'écran `apparence/course-lookEcran.ts` à la demande) et Réglages, et, au centre, le
// personnage sur son socle néon (lot JCG7 : **le personnage du jeu**, avec son look), **qu'un toucher fait sauter**. Il prend la place de l'accueil (`Home` : le jeu l'ouvre et le ferme comme lui — `homeOpen`, `goHome`, « Menu » de la pause et de l'arrivée, fin du tutoriel). Le décor est fixe
// (`menu.css`) : jamais le thème du jour. **Chargé à la demande** (`import()` de `main.ts`, seulement sous l'option `menuPrincipal` : `menuOption.ts`) ; il s'appelle `course-…` pour que son morceau soit dans la
// liste « à la demande » de `mesureJump` (préfixe `course-`, `scripts/budgets.mjs`, comme `course-tutoriel`). Jamais Échap (CrazyGames la réserve au plein écran) : on revient au menu par « Menu » de la
// pause et de l'arrivée. Les extras de Du Jour (la barre « ‹ DU JOUR », le profil, les jours passés, le classement, le partage, la communauté) sont dans `course-menuDuJour.ts`, **absent du build CrazyGames**.
// Les icônes sont celles du socle, sauf deux dessinées ici (réglages, aide) ; aucun texte en dur (catalogues `catalogue.menu.*.ts`).

/** Ce que le jeu prête au menu en plus de ce que l'accueil recevait : le saut (son) et, sur Du Jour, les extras. */
export interface OptionsMenu extends HomeOptions {
  variante: VarianteMenu;
  /** Un toucher sur le personnage : le jeu joue le son du saut (sans toucher à rien d'autre). */
  onSaut?(): void;
  /** Sur Du Jour : monte les extras dans le menu (`course-menuDuJour.ts`) ; absent au build CrazyGames. */
  extras?: ((hotes: HotesExtras) => ExtrasMenu) | null;
  /** Lot JCG6 : la campagne ; absent : la tuile reste (sans panneau) et n'ouvre rien. */
  campagne?: OptionsCampagneMenu;
  /** Lot JCG7 : le look ; absent (production) : pas de tuile Look. */
  look?: OptionsLookMenu;
}

/** Lot JCG7 : ce que le jeu prête à la tuile et à l'écran Look. */
export interface OptionsLookMenu {
  hote: HoteLook;
  /** « Réduire les effets ». */
  reduit: () => boolean;
  /** Le look a changé : le personnage en course le porte. */
  onEquipe?: (look: Look) => void;
}

/** Lot JCG6 : ce que le jeu prête au panneau de la campagne. */
export interface OptionsCampagneMenu {
  /** `?menu&campagne` : le panneau s'ouvre dès l'ouverture du menu. */
  ouvrirAuDepart: boolean;
  /** `?debug&ouverte`. */
  toutOuvert: boolean;
  /** Joue un niveau (le jeu change d'adresse : `?campagne=2-4`). */
  jouer(place: PlaceCampagne): void;
  /** Lot PJ1 : le serveur du classement des niveaux, ou `null` (campagne locale). */
  serveur?: ServeurNiveaux | null;
}

/** Les emplacements que le menu offre aux extras de Du Jour. */
export interface HotesExtras {
  racine: HTMLElement;
  barre: HTMLElement;
  notes: HTMLElement;
  pied: HTMLElement;
  /** Ce que dit le partage (« Copié… »), au-dessus de la barre. */
  retour: HTMLElement;
  /** Les boutons du pied, de la même famille que « Comment jouer ». */
  petit(id: string, cle: string, onClick: () => void, icone?: SVGSVGElement): HTMLButtonElement;
}

/** Ce que les extras font suivre au menu. */
export interface ExtrasMenu {
  maj(v: HomeView): void;
  ouvrir(): void;
  fermer(): void;
  /** Le niveau est prêt (ou non) : les boutons des extras qui en dépendent. */
  pret(on: boolean): void;
}

const ICONES: Record<"reglages" | "aide" | "suite", string[]> = {
  reglages: ["M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6", "M12 2v4", "M12 18v4", "M2 12h4", "M18 12h4", "M5 5l3 3", "M16 16l3 3", "M19 5l-3 3", "M8 16l-3 3"],
  aide: ["M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z", "M9.5 9.5a2.5 2.5 0 1 1 3.6 2.2c-.7.4-1.1.9-1.1 1.8", "M12 17v.5"],
  suite: ["M9 6l6 6-6 6"],
};
function dessin(nom: keyof typeof ICONES, taille = 24): SVGSVGElement {
  return svg("svg", { classe: "dj-icone", attrs: { viewBox: "0 0 24 24", width: taille, height: taille, fill: "none", stroke: "currentColor", "stroke-width": 2.25, "stroke-linecap": "square", "stroke-linejoin": "miter", "aria-hidden": "true", focusable: "false" } }, ...ICONES[nom].map((d) => svg("path", { attrs: { d } })));
}

/** Le décor fixe (voir `menu.css`) : un seul élément vide, l'image et les lueurs sont dans la feuille. */
function dessinerDecor(): HTMLElement {
  return el("div", { classe: "menu__decor", attrs: { "aria-hidden": "true" } }); // tout le décor est dans la feuille : la capture d'un niveau Neon, floutée et assombrie, sous des bandes et des lueurs
}

/** Monte le menu (caché) et rend de quoi le piloter comme l'accueil. */
export function monterMenu(opts: OptionsMenu): Home {
  const duJour = opts.variante === "dujour";
  const racine = el("div", { classe: ["menu", duJour && "menu--dujour"], attrs: { id: "menu-principal", role: "dialog", hidden: true } });
  const ariaCle = duJour ? "menu.dujour.aria" : "menu.aria";
  const barre = el("div", { classe: "menu__barre" });
  const notes = el("div", { classe: "menu__notes" });
  const pied = el("nav", { classe: ["menu__pied", "doux-barre-bas"] });
  const retour = el("p", { classe: "menu__retour", attrs: { id: "menu-partage-retour", "aria-live": "polite" } });
  let ouvert = false;
  let pret = false;
  let campagneDejaOuverte = false;
  let vue: HomeView | null = null;
  const changed = () => opts.onChange?.();

  // ——— Le titre : « Daily » au-dessus de « Jump » (CrazyGames), « Du Jour » au-dessus de « Jump » (Du Jour : le nom vient du catalogue de Du Jour, chargé avec ses extras) ———
  const titreHaut = el("span", { classe: "menu__titre-serie" });
  const titreNom = el("span", { classe: "menu__titre-nom" });
  const titre = el("h1", { classe: "menu__titre", attrs: { id: "menu-titre" } }, titreHaut, " ", titreNom);
  const poserTitre = () => {
    if (duJour) {
      titreHaut.textContent = t("menu.dujour.titre.haut");
      titreNom.textContent = t("menu.dujour.titre.nom");
    } else {
      const nom = t("menu.titre");
      const m = nom.indexOf(" ");
      titreHaut.textContent = m < 0 ? "" : nom.slice(0, m);
      titreNom.textContent = m < 0 ? nom : nom.slice(m + 1);
    }
  };

  // ——— Les tuiles ———
  type OptTuile = { id: string; classe: string; icone: SVGSVGElement; nom: string; onClick?: () => void; suite?: boolean };
  const tuile = (o: OptTuile, ...corps: (Node | null)[]): HTMLButtonElement => {
    const classes = o.classe.split(" ");
    const texte = el("span", { classe: ["menu-tuile__texte", "doux-tuile__textes"] }, lier(el("span", { classe: ["menu-tuile__nom", "doux-tuile__titre"] }), o.nom), ...corps);
    const b = el("button", { classe: ["menu-tuile", "doux-tuile", ...classes], attrs: { type: "button", id: o.id } }, el("span", { classe: "menu-tuile__icone" }, o.icone), texte) as HTMLButtonElement;
    if (o.suite) b.append(el("span", { classe: "menu-tuile__suite" }, dessin("suite", 18)));
    if (o.onClick) b.addEventListener("click", () => o.onClick!());
    return b;
  };
  const ligne = (id: string) => el("span", { classe: ["menu-tuile__etat", "doux-tuile__detail"], attrs: { id } });

  // Campagne (lot JCG6) : 48 niveaux en 6 mondes ; la tuile dit où l'on en est (lu dans la progression gardée) et ouvre le panneau, chargé à la demande (`campagne/course-campagneMenu.ts` : le niveau, les cartes, les vignettes).
  const campagneEtat = ligne("menu-campagne-etat");
  const campagne = tuile({ id: "menu-campagne", classe: duJour ? "menu-tuile--principale" : "menu-tuile--principale doux-tuile--action", icone: icone("drapeau", { taille: 24 }), nom: "menu.campagne", onClick: () => void ouvrirCampagne(), suite: true }, campagneEtat);
  const campagneOpts = opts.campagne;
  let panneau: import("../campagne/course-campagneMenu").Panneau | null = null;
  async function ouvrirCampagne(): Promise<void> {
    if (!campagneOpts) return;
    const m = await import("../campagne/course-campagneMenu");
    panneau ??= m.monterPanneau({
      store: opts.store ?? null,
      toutOuvert: campagneOpts.toutOuvert,
      jouer: (place) => campagneOpts.jouer(place),
      serveur: campagneOpts.serveur ?? null,
      fermer: () => {
        majCampagne();
        if (ouvert) (pret ? jour : campagne).focus({ preventScroll: true });
      },
    });
    await panneau.ouvrir();
  }
  const majCampagne = (): void => {
    const p = chargerProgression(opts.store ?? null);
    const finis = Object.keys(p.niveaux).length;
    const c = niveauCourant(p);
    campagneEtat.textContent = finis === 0 ? t("menu.campagne.debut") : finis >= NIVEAUX_CAMPAGNE ? t("menu.campagne.fini", { n: finis }) : t("menu.campagne.etat", { monde: c.monde + 1, niveau: c.niveau + 1 });
    campagne.dataset.medailles = totalMedailles(p).join(",");
  };

  // Défi du jour : le niveau, le compte à rebours, la série ; l'action principale (la manette).
  const jourNiveau = ligne("menu-jour-niveau");
  const jourCompte = ligne("menu-jour-compte");
  const jourStatut = ligne("menu-jour-statut");
  const jourSerie = el("span", { classe: "menu-tuile__serie", attrs: { id: "menu-jour-serie", hidden: true } }, icone("flamme", { taille: 16 }), el("span", { attrs: { id: "menu-jour-serie-valeur" } }));
  const jourMecanique = ligneMecanique("menu-tuile__mecanique"); // lot JM4 : la mécanique du jour, cachée les jours de repli
  const jour = tuile({ id: "menu-jour", classe: duJour ? "menu-tuile--jour doux-tuile--action" : "menu-tuile--jour", icone: icone("horloge", { taille: 24 }), nom: "menu.jour", onClick: () => pret && opts.onPlay(), suite: true }, jourNiveau, jourMecanique.element, jourCompte, jourStatut, jourSerie);
  jour.disabled = true;

  // Carnage : les morts de tout le monde ; ouvert après l'arrivée du jour (ton meilleur essai du jour en héros).
  const carnageEtat = ligne("menu-carnage-etat");
  const carnage = tuile({ id: "menu-carnage", classe: "menu-tuile--carnage", icone: icone("crane", { taille: 24 }), nom: "menu.carnage", onClick: () => opts.onCarnage(), suite: true }, carnageEtat);

  // Look (lot JCG7) : « 12 / 34 objets », « Nouveau ! » quand un objet gagné n'a pas encore été vu ; l'écran est chargé à la demande.
  const lookOpts = opts.look;
  const lookEtat = ligne("menu-look-etat");
  const lookNeuf = el("span", { classe: "menu-tuile__neuf", attrs: { id: "menu-look-neuf", hidden: true } });
  const lookTuile = lookOpts
    ? tuile({ id: "menu-look", classe: "menu-tuile--look", icone: jumpySvg({ ...LOOK_DEFAUT, chapeau: "haut" }), nom: "look.menu", onClick: () => void ouvrirLook(), suite: true }, lookEtat, lookNeuf)
    : null;
  let ecranLook: import("../apparence/course-lookEcran").EcranLook | null = null;
  async function ouvrirLook(): Promise<void> {
    if (!lookOpts) return;
    const m = await import("../apparence/course-lookEcran");
    ecranLook ??= m.monterEcranLook({
      hote: lookOpts.hote,
      reduit: lookOpts.reduit,
      onSaut: opts.onSaut,
      fermer: () => {
        majLook();
        lookOpts.onEquipe?.(lireGarde(lookOpts.hote.store).look);
        if (ouvert) lookTuile?.focus({ preventScroll: true });
      },
    });
    await ecranLook.ouvrir();
  }
  const majLook = (): void => {
    if (!lookOpts || !lookTuile) return;
    const e = etatLocal(lookOpts.hote);
    lookEtat.textContent = t("look.menu.etat", { n: e.nombre, total: e.total });
    lookTuile.dataset.nombre = String(e.nombre);
    lookNeuf.textContent = t("look.menu.nouveau");
    lookNeuf.hidden = nouveaux(lookOpts.hote, e.gagnes).length === 0;
    poserPerso(e.look);
  };

  // La seule action forte vient en premier : le défi du jour sur Du Jour, la campagne sur CrazyGames.
  const gauche = el("div", { classe: "menu__gauche" }, ...(duJour ? [jour, campagne] : [campagne, jour]));
  const droite = el("div", { classe: "menu__droite" }, carnage, ...(lookTuile ? [lookTuile] : []));

  // ——— Le personnage au centre : **le personnage du jeu** (lot JCG7 : `Acteur`, avec le look équipé), qu'un toucher fait sauter (et jouer le son du saut) ———
  const saut = new SautDuHeros();
  const socle = el("span", { classe: "menu__socle", attrs: { "aria-hidden": "true" } });
  const hoteActeur = el("span", { classe: "menu__acteur", attrs: { "aria-hidden": "true" } });
  const sceneHeros = el("span", { classe: "menu__heros-scene" }, socle, hoteActeur);
  /** Les pieds sur le dessus du socle. */
  const sol = (): number | null => {
    const h = hoteActeur.getBoundingClientRect();
    const so = socle.getBoundingClientRect();
    return h.height > 0 && so.height > 0 ? so.top - h.top + so.height * 0.12 : null;
  };
  const acteur = new Acteur(hoteActeur, lookOpts ? lireGarde(lookOpts.hote.store).look : { ...LOOK_DEFAUT }, { corps: 100, reduit: () => true, perso: lookOpts?.hote.perso, sol });
  const corpsDuHeros = (): number => Math.max(32, sceneHeros.clientWidth * 0.7);
  const caler = (): void => acteur.redimensionner(corpsDuHeros());
  const ro = typeof ResizeObserver === "function" ? new ResizeObserver(() => ouvert && caler()) : null;
  ro?.observe(sceneHeros);
  let lookDuPerso = "";
  /** Lot JCG7 : le personnage du menu porte le look équipé. */
  function poserPerso(look: Look): void {
    const cle = JSON.stringify(look);
    if (cle === lookDuPerso) return;
    lookDuPerso = cle;
    acteur.porter(look);
  }
  const heros = el(
    "button",
    { classe: "menu__heros", attrs: { type: "button", id: "menu-heros", "data-sauts": "0" } },
    sceneHeros,
    lier(el("span", { classe: "menu__heros-nom" }), "menu.heros.nom"),
    lier(el("span", { classe: "menu__heros-aide" }), "menu.heros.aide"),
  ) as HTMLButtonElement;
  lier(heros, "menu.heros.aria", undefined, "aria-label");
  const mouvementReduit = (): boolean => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const lancerSaut = (): void => {
    heros.classList.add("menu__heros--saute");
    heros.dataset.sauts = String(saut.sauts);
    const c = corpsDuHeros();
    acteur.sauter(mouvementReduit() ? 0 : c * 0.8, 0.78, () => heros.classList.remove("menu__heros--saute"));
    opts.onSaut?.();
  };
  let minuterie = 0;
  const surSaut = (): void => {
    if (saut.toucher(performance.now())) lancerSaut();
    else if (!minuterie) {
      // Un toucher pendant le saut est gardé : il se joue à l'atterrissage (pas de saut superposé).
      minuterie = window.setTimeout(() => {
        minuterie = 0;
        if (ouvert && saut.avancer(performance.now())) lancerSaut();
      }, 800);
    }
  };
  heros.addEventListener("click", () => surSaut());
  const centre = el("div", { classe: "menu__centre" }, heros);

  // ——— La barre du bas : Réglages et « Comment jouer » (les deux variantes), puis les extras de Du Jour ———
  const petit = (id: string, cle: string, onClick: () => void, ic?: SVGSVGElement): HTMLButtonElement => {
    const b = el("button", { classe: "menu__petit", attrs: { type: "button", id } }, ...(ic ? [ic] : [])) as HTMLButtonElement;
    b.append(lier(el("span"), cle));
    b.addEventListener("click", () => onClick());
    return b;
  };
  const reglages = petit("menu-reglages", "accueil.reglages", () => pret && opts.onSettings(), dessin("reglages", 20));
  reglages.disabled = true;
  const aide = petit("menu-aide", "accueil.aide", () => opts.onHelp(), dessin("aide", 20));
  pied.append(reglages, aide);

  // Le rappel du bridage à 30 images par seconde (une fois par session) et le message en direct (Du Jour : le serveur ; CrazyGames : rien).
  const bridageNote = el("p", { classe: "menu__bridage", attrs: { id: "menu-bridage", hidden: true } });
  const hoteMessage = el("div", { classe: ["message-direct", "message-direct--accueil"] });
  notes.append(hoteMessage, bridageNote);

  racine.append(dessinerDecor(), barre, titre, notes, gauche, centre, droite, retour, pied);
  document.body.append(racine);
  suivreDialogue(racine); // focus mis dedans à l'ouverture, rendu à la fermeture

  const extras = opts.extras ? opts.extras({ racine, barre, notes, pied, retour, petit }) : null;

  // ——— L'état affiché ———
  let bride = false;
  let bridageDit = false;
  let bridageMontre = false;
  const majBridage = () => {
    if (!ouvert || !bride) bridageMontre = false;
    else if (!bridageDit) bridageDit = bridageMontre = true;
    bridageNote.textContent = bridageMontre ? t("reglages.bridage") : "";
    bridageNote.hidden = !bridageMontre;
  };
  const afficher = (v: HomeView): void => {
    vue = v;
    const e = etatDesTuiles(v);
    racine.setAttribute("aria-label", t(ariaCle));
    poserTitre();
    jourNiveau.textContent = e.jour.niveau;
    jourCompte.textContent = pret ? e.jour.compte : t("page.preparation");
    jourStatut.textContent = e.jour.statut;
    jourMecanique.maj(v.mecanique);
    majCampagne();
    majLook();
    jour.dataset.etat = e.jour.etat;
    jourSerie.hidden = !e.jour.serie.visible;
    jourSerie.querySelector("#menu-jour-serie-valeur")!.textContent = e.jour.serie.valeur;
    carnage.disabled = !e.carnage.ouvert;
    carnage.classList.toggle("menu-tuile--grisee", !e.carnage.ouvert);
    carnageEtat.textContent = e.carnage.ouvert ? (e.carnage.morts === null ? "" : t("menu.carnage.etat", { n: e.carnage.morts, total: fNombre(e.carnage.morts) })) : t("menu.carnage.verrou");
    extras?.maj(v);
  };
  onLangue(() => changed()); // main.ts redessine la vue dans la nouvelle langue (`update`)
  poserTitre();

  const menu: Home = {
    hoteMessage,
    get isOpen() {
      return ouvert;
    },
    get ready() {
      return pret;
    },
    bridage(v) {
      bride = v;
      majBridage();
    },
    open(v) {
      afficher(v);
      ouvert = true;
      saut.reset();
      heros.classList.remove("menu__heros--saute");
      majBridage();
      racine.hidden = false;
      requestAnimationFrame(() => {
        if (!ouvert) return;
        caler();
        acteur.demarrer();
      });
      document.body.classList.add("home-open", "menu-open"); // `home-open` cache le HUD (hud.css), comme pour l'accueil
      extras?.ouvrir();
      if (pret) jour.focus({ preventScroll: true });
      if (campagneOpts?.ouvrirAuDepart && !campagneDejaOuverte) {
        campagneDejaOuverte = true; // une fois : `?menu&campagne` ouvre le panneau au premier passage, « Retour » ramène ensuite au menu
        void ouvrirCampagne();
      }
      changed();
    },
    close() {
      ouvert = false;
      acteur.arreter();
      window.clearTimeout(minuterie);
      minuterie = 0;
      majBridage();
      racine.hidden = true;
      document.body.classList.remove("home-open", "menu-open");
      extras?.fermer();
      (document.activeElement as HTMLElement | null)?.blur?.();
      changed();
    },
    update: afficher,
    setReady(on) {
      pret = on;
      jour.disabled = !on;
      reglages.disabled = !on;
      extras?.pret(on);
      if (vue) afficher(vue);
      else jourCompte.textContent = on ? "" : t("page.preparation");
      if (on && ouvert) jour.focus({ preventScroll: true });
    },
    setCountdown(texte) {
      if (pret && jourCompte.textContent !== texte) jourCompte.textContent = texte;
    },
    focus() {
      if (ouvert && pret) jour.focus({ preventScroll: true });
    },
  };
  return menu;
}
