// Lot TCG5 — **le menu principal de Daily Track pour CrazyGames** (maquette `docs/crazygames/track/maquettes/`, écran 2) : de grandes tuiles (Campagne, Défi du jour, Salon
// en direct, Garage, Réglages, Éditeur grisé), le titre « DAILY TRACK » et, au centre, ta voiture (la GT au départ) qui tourne, posée sur la route
// sous le soleil de la scène (aucune lumière de plus : elle recompilerait tous les shaders). **Il n'existe que pour CrazyGames** : l'option `menuPrincipal` (`VITE_MENU_PRINCIPAL=1`, le futur build) ou l'adresse d'essai `?menu` ; Du Jour garde son
// accueil. Il prend la place de l'accueil (`HomeUi`) : le jeu l'ouvre et le ferme comme lui (`homeOpen`, « Menu » de la pause, fin du tutoriel). **Chargé à la demande**
// (`import()` de `main.ts`), avec sa feuille et ses textes ; il pose en arrivant la règle des déblocages de CrazyGames (`regleCrazyGames.ts` : la campagne, sur l'appareil).
// Les outils du jeu lui sont prêtés (comme au Garage) : importés ici, ils changeraient le découpage du premier chargement.
import { CIRCUITS_PAR_COUPE, COUPES, REGISTRE_CAMPAGNE } from "@cdj/sim";
import type { Catalogue, Langue, Parametres, el as El } from "@cdj/ui";
import type { PerspectiveCamera } from "three";
import type { Online } from "../online";
import { cle, lireProgression, placeCourante } from "../campagne/campagneLogique";
import { en as TEXTES_EN } from "../catalogue.accueil.menu.en";
import { fr as TEXTES_FR } from "../catalogue.accueil.menu.fr";
import type { HomeHost, HomeUi } from "../homeUi";
import { iconeMecanique, texteMecanique } from "../mecaniqueUi";
import { gameStorage } from "../storage";
import { VOITURES } from "../voiture/catalogue";
import { regle, voitureChoisie, voituresDebloquees } from "../voiture/choix";
import type { VoitureEnJeu } from "../voiture/enJeu";
import "./menu.css";
import "./panneauCampagne.css"; // la feuille du panneau part avec celle du menu (un morceau à la demande avec sa feuille ajoute au menu sa liste de dépendances : mesuré)
import type { piloter } from "./panneauCampagne";
import { poserRegle, type RegleDeblocages } from "./regleCrazyGames";
import { creerRegleDuJour } from "./regleDuJour";

/** Lot PDJ1 : le menu a deux variantes — celui de CrazyGames (`crazygames`, le build et `?menu`) et celui de Track sur Du Jour (`dujour`, l'option `parcoursDailyTrack`, `parcours.ts`). */
export type VarianteMenu = "crazygames" | "dujour";
let variante: VarianteMenu = "crazygames";
let regleMenu: RegleDeblocages & { relire: () => void };

/**
 * La règle des déblocages se pose **avant** que le jeu ne construise sa voiture, par `main.ts`, dès le chargement du module. CrazyGames : la campagne remplace le serveur et la GT est la voiture de
 * départ. Du Jour (lot PDJ1) : la règle s'**ajoute** à celle du Garage (`fusion`), la civile reste la voiture de départ.
 */
/** Du Jour : relit la progression de la campagne au serveur (vrai si elle a changé) ; donné par `parcoursDuJour.ts` (le build CrazyGames n'en sait rien). */
let relireCampagne: (() => Promise<boolean>) | undefined;
export function preparerMenu(v: VarianteMenu, relire?: () => Promise<boolean>): void {
  variante = v;
  relireCampagne = relire;
  if (v === "dujour") regle.r = regleMenu = creerRegleDuJour();
  else regleMenu = poserRegle(gameStorage());
}

/** Les textes du menu, et ceux du jeu qu'il renomme : « Accueil de Track » devient « Menu », « Courir le circuit du jour » (fin du tutoriel) « Aller au menu ». */
export const TEXTES_MENU: { fr: Catalogue; en: Catalogue } = {
  fr: { ...TEXTES_FR, "arrivee.accueil": TEXTES_FR["menu.retour"], "tutoriel.fin.jour": TEXTES_FR["menu.pret"] },
  en: { ...TEXTES_EN, "arrivee.accueil": TEXTES_EN["menu.retour"], "tutoriel.fin.jour": TEXTES_EN["menu.pret"] },
};

export interface OutilsMenu {
  el: typeof El;
  t(cle: string, params?: Parametres): string;
  onLangue(cb: (l: Langue) => void): () => void;
  icone(nom: string, traces: readonly string[], taille?: number): SVGSVGElement;
  /** Un temps (« 31,42 s »), dans la langue courante. */
  fTemps(ms: number): string;
  /** Lot TCG10 : pour le panneau de la campagne (à la demande) : ses textes, et le client du serveur (ta place au classement du circuit). */
  ajouterTextes(textes: { fr: Catalogue; en: Catalogue }): void;
  online?: Pick<Online, "base" | "demo" | "playerId">;
}

/** Ce que le menu montre et fait tourner : la voiture du jeu, la caméra, la toile (le doigt), la scène (la lumière du Garage). */
export interface PlateauMenu {
  outils: OutilsMenu;
  voiture: VoitureEnJeu;
  camera: PerspectiveCamera;
  toile: HTMLElement;
}

export interface MenuUi extends HomeUi {
  /** Pose la caméra autour de la voiture (appelée par le jeu à chaque image, menu ouvert). */
  cadrer(x: number, y: number, z: number, ms: number): void;
}

const ICONES: Record<string, string[]> = {
  coupe: ["M7 4h10v5a5 5 0 0 1-10 0z", "M7 6H4a3 3 0 0 0 3 4", "M17 6h3a3 3 0 0 1-3 4", "M12 14v4", "M8 20h8"],
  jour: ["M4 6h16v14H4z", "M4 10h16", "M8 3v5", "M16 3v5"],
  salon: ["M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6", "M3 20c0-3 3-5 6-5s6 2 6 5", "M16 11a2.5 2.5 0 1 0 0-5", "M17 15c2.5 0 4 2 4 5"],
  garage: ["M4 15l2-6h12l2 6v4H4z", "M4 15h16", "M7 19v2", "M17 19v2"],
  reglages: ["M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6", "M12 2v4", "M12 18v4", "M2 12h4", "M18 12h4", "M5 5l3 3", "M16 16l3 3", "M19 5l-3 3", "M8 16l-3 3"],
  editeur: ["M4 20l4-1 11-11-3-3L5 16z", "M14 7l3 3"],
  suite: ["M9 6l6 6-6 6"],
  aide: ["M9 9a3 3 0 1 1 4 3c-1 .6-1 1.2-1 2", "M12 18h.01", "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20"],
  profil: ["M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8", "M4 21c0-4 4-6 8-6s8 2 8 6"],
};

/** Le temps jusqu'au prochain circuit : « 08:42:10 » (heures, minutes, secondes). */
export function compteARebours(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map((n) => String(n).padStart(2, "0")).join(":");
}

export function monterMenu(accueil: HomeHost, p: PlateauMenu): MenuUi {
  const { el, t, onLangue, icone } = p.outils;
  regleMenu.relire = () => p.voiture.relire(); // « Essayer » (arrivée de la campagne) : la voiture se montre tout de suite
  let ouvert = false;
  let garageDessus = false;
  let minuterie = 0;
  // Lot TCG10 : la campagne est un panneau du menu (`panneauCampagne.ts`, à la demande, préchargé au repos), sans chargement : les tuiles sortent, la caméra glisse vers la GT.
  let panneau: ReturnType<typeof piloter> | null = null;
  const mouvementReduit = matchMedia("(prefers-reduced-motion: reduce)"); // lu une fois : pas une requête par image
  const reduit = () => mouvementReduit.matches;
  let zone: { cx: number; cy: number; part: number } | null = null; // la place libre, recalculée au redimensionnement et à l'ouverture
  window.addEventListener("resize", () => (zone = null));

  const duJour = variante === "dujour";
  const racine = el("section", { classe: ["menu", duJour && "menu--dujour"], attrs: { id: "menu-principal", "aria-labelledby": "menu-titre" } });
  racine.hidden = true;
  document.body.append(racine);

  // « Accueil de Track » de la pause devient « Menu » : il ramène ici (pas d'Échap pour revenir au menu : CrazyGames réserve Échap au plein écran).
  const pauseMenu = document.getElementById("pause-home");
  if (pauseMenu) {
    pauseMenu.dataset.t = "menu.retour";
    pauseMenu.textContent = t("menu.retour");
  }

  /** La barre du bas : les écrans rares, une icône et un mot (lot UI3-T). */
  const dock = (nom: string, ...entrees: HTMLElement[]) => el("div", { classe: "menu-colonne menu-colonne--bas doux-barre-bas", attrs: { role: "group", "aria-label": nom } }, ...entrees);
  function entree(id: string, texte: string, ic: string, o: { onClick?: () => void; href?: string; classe?: string; grisee?: string } = {}): HTMLElement {
    const n = el(o.href ? "a" : "button", { classe: o.classe ?? "menu-lien", attrs: { id, ...(o.href ? { href: o.href } : { type: "button", disabled: o.grisee ? "" : null }) } }, icone(ic, ICONES[ic]!, 20), el("span", { texte }), ...(o.grisee ? [el("small", { texte: o.grisee })] : []));
    if (o.onClick) n.addEventListener("click", o.onClick);
    return n;
  }

  function tuile(o: { id: string; nom: string; etat?: string | null; icone: string; principal?: boolean; grisee?: boolean; barre?: number; onClick?: () => void; classe?: string }): HTMLElement {
    const corps = el("span", { classe: "menu-tuile__texte" }, el("span", { classe: "menu-tuile__nom", texte: o.nom }));
    if (o.etat) corps.append(el("span", { classe: "menu-tuile__etat", texte: o.etat }));
    if (o.barre !== undefined) corps.append(el("span", { classe: "menu-tuile__barre", attrs: { "aria-hidden": "true" } }, el("span", { style: { width: `${Math.round(o.barre * 100)}%` } })));
    const b = el(
      "button",
      { classe: ["menu-tuile", "doux-tuile", o.principal && "menu-tuile--principale doux-tuile--action", o.grisee && "menu-tuile--grisee", o.classe], attrs: { type: "button", id: o.id, disabled: o.grisee ? "" : null } },
      el("span", { classe: "menu-tuile__icone" }, icone(o.icone, ICONES[o.icone]!, 24)),
      corps,
      ...(o.grisee ? [] : [el("span", { classe: "menu-tuile__suite" }, icone("suite", ICONES.suite!, 18))]),
    );
    if (o.onClick) b.addEventListener("click", o.onClick);
    return b;
  }

  /** La campagne : la coupe en cours et le prochain circuit, la part de la coupe déjà faite. */
  function etatCampagne(): { etat: string; barre: number } {
    const prog = lireProgression(gameStorage());
    if (prog.size >= COUPES * CIRCUITS_PAR_COUPE) return { etat: t("menu.campagne.fini"), barre: 1 };
    const place = placeCourante(prog);
    let faits = 0;
    for (let n = 0; n < CIRCUITS_PAR_COUPE; n++) if (prog.has(cle({ coupe: place.coupe, circuit: n }))) faits++;
    const theme = REGISTRE_CAMPAGNE.coupes[place.coupe]!.theme;
    return { etat: t("menu.campagne.etat", { coupe: place.coupe + 1, theme: t(`theme.${theme}`), circuit: place.circuit + 1 }), barre: faits / CIRCUITS_PAR_COUPE };
  }

  const etatJour = el("span", { classe: "menu-tuile__etat" });
  const etatMecanique = el("span", { classe: "menu-tuile__etat menu-tuile__etat--mecanique" }); // lot TM2 : « Aujourd'hui : obstacles »
  const etatTemps = el("span", { classe: "menu-tuile__etat menu-tuile__etat--temps" }); // lot PDJ1 : ton temps du jour (Du Jour seulement)
  function majJour(): void {
    const reste = accueil.msUntilNextDay();
    if (reste !== null && reste <= 0) return accueil.onNewDay();
    const theme = t(`theme.${accueil.daily.theme}`);
    etatJour.textContent = reste === null ? theme : t(duJour ? "parcours.jour.etat" : "menu.jour.etat", { theme, temps: compteARebours(reste) });
    const mecanique = accueil.daily.mecanique;
    etatMecanique.replaceChildren(...(mecanique ? [iconeMecanique(mecanique, 14), document.createTextNode(texteMecanique(mecanique))] : []));
    etatMecanique.hidden = !mecanique;
    if (duJour) {
      const b = accueil.best();
      etatTemps.textContent = b ? t("parcours.jour.temps", { temps: p.outils.fTemps(b.ms) }) : t("parcours.jour.pas");
    }
  }

  /** Lot TCG6 — l'état de la tuile « Live Lobby » : les pilotes en ligne (la session en cours), ou une invitation à la rejoindre ; sans serveur, la tuile est grisée. */
  function etatSalon(tuileSalon: HTMLElement): HTMLElement {
    const etat = el("span", { classe: "menu-tuile__etat", texte: t("menu.salon.vide") });
    void accueil.salon().then((r) => {
      if (r.ok) etat.textContent = r.status.players > 0 ? t("menu.salon.etat", { n: r.status.players }) : t("menu.salon.vide");
      else if (r.reason === "sans_serveur") {
        etat.textContent = t("menu.salon.horsligne");
        tuileSalon.setAttribute("disabled", "");
        tuileSalon.classList.add("menu-tuile--grisee");
      }
    });
    return etat;
  }

  const nomVoiture = el("p", { classe: "menu-voiture", attrs: { "aria-live": "polite" } });

  /**
   * Lot PDJ1 — **le menu de Track sur Du Jour** : la tuile « Circuit du jour » est la plus grande (le cœur de Du Jour), puis Campagne, Salon, Garage, Réglages ; pas d'Éditeur (pas d'annonce « bientôt »).
   * Tout ce que l'ancien accueil offrait reste là : « ‹ DU JOUR » (le portail), le classement, les jours passés, « Comment jouer », le profil (amis et groupes y sont), le message en direct (le bandeau
   * se pose sur ce menu : `annonceUi.ts`) ; le partage est sur l'arrivée, le plein écran en haut à droite.
   */
  function dessinerDuJour(): void {
    zone = null;
    const c = etatCampagne();
    const jour = tuile({ id: "menu-jour", nom: t("parcours.jour"), icone: "jour", principal: true, onClick: () => accueil.playDaily() });
    jour.querySelector(".menu-tuile__texte")!.append(etatJour, etatMecanique, etatTemps);
    majJour();
    const salon = tuile({ id: "menu-salon", nom: t("parcours.salon"), icone: "salon", onClick: () => accueil.playSalon() });
    salon.querySelector(".menu-tuile__texte")!.append(etatSalon(salon));
    const id = voitureChoisie().id;
    nomVoiture.replaceChildren(el("b", { texte: t(`voiture.${id}.nom`) }), el("span", { texte: t("menu.tourner") }));
    const retour = el("a", { classe: "menu-retour", attrs: { id: "home-portail", href: "../", "aria-label": t("barre.retour.aria") }, texte: `‹ ${t("barre.retour")}` });
    const bandeau = racine.querySelector(":scope > .annonce-track"); // le message en direct (`annonceUi.ts`) reste posé quand le menu se redessine
    racine.replaceChildren(
      retour,
      el("h1", { classe: "menu-titre", attrs: { id: "menu-titre", "aria-label": `${t("parcours.titre.haut")} ${t("parcours.titre.bas")}` } }, el("span", { texte: t("parcours.titre.haut") }), el("b", { texte: t("parcours.titre.bas") })),
      el(
        "nav",
        { classe: "menu-tuiles", attrs: { "aria-label": t("parcours.aria") } },
        el(
          "div",
          { classe: "menu-colonne menu-colonne--gauche" },
          jour,
          tuile({ id: "menu-campagne", nom: t("menu.campagne"), etat: c.etat, barre: c.barre, icone: "coupe", onClick: () => void ouvrirCampagne() }),
        ),
        el(
          "div",
          { classe: "menu-colonne menu-colonne--droite" },
          salon,
          tuile({ id: "menu-garage", nom: t("menu.garage"), etat: t("menu.garage.etat", { n: voituresDebloquees().size, total: VOITURES.length }), icone: "garage", onClick: ouvrirGarage }),
        ),
        dock(
          t("parcours.liens"),
          entree("menu-reglages", t("menu.reglages"), "reglages", { classe: "menu-tuile menu-tuile--petite", onClick: () => accueil.openSettings() }),
          entree("menu-classement", t("parcours.classement"), "coupe", { onClick: () => accueil.openBoard() }),
          entree("menu-archives", t("parcours.archives"), "jour", { onClick: () => accueil.openArchive() }),
          entree("menu-aide", t("parcours.aide"), "aide", { onClick: () => accueil.openHowto() }),
          entree("menu-profil", t("parcours.profil"), "profil", { href: accueil.profileHref() }),
        ),
      ),
      nomVoiture,
    );
    if (bandeau) retour.after(bandeau);
  }

  function dessiner(): void {
    if (duJour) return dessinerDuJour();
    zone = null; // les tuiles changent de taille (langue, progression)
    const c = etatCampagne();
    const jour = tuile({ id: "menu-jour", nom: t("menu.jour"), icone: "jour", onClick: () => accueil.playDaily() });
    jour.querySelector(".menu-tuile__texte")!.append(etatJour, etatMecanique);
    majJour();
    const salon = tuile({ id: "menu-salon", nom: t("menu.salon"), icone: "salon", onClick: () => accueil.playSalon() });
    salon.querySelector(".menu-tuile__texte")!.append(etatSalon(salon));
    const id = voitureChoisie().id;
    nomVoiture.replaceChildren(el("b", { texte: t(`voiture.${id}.nom`) }), el("span", { texte: t("menu.tourner") }));
    racine.replaceChildren(
      el("h1", { classe: "menu-titre", attrs: { id: "menu-titre", "aria-label": `${t("menu.titre.haut")} ${t("menu.titre.bas")}` } }, el("span", { texte: t("menu.titre.haut") }), el("b", { texte: t("menu.titre.bas") })),
      el(
        "nav",
        { classe: "menu-tuiles", attrs: { "aria-label": t("menu.aria") } },
        el(
          "div",
          { classe: "menu-colonne menu-colonne--gauche" },
          tuile({ id: "menu-campagne", nom: t("menu.campagne"), etat: c.etat, barre: c.barre, icone: "coupe", principal: true, onClick: () => void ouvrirCampagne() }),
          jour,
        ),
        el(
          "div",
          { classe: "menu-colonne menu-colonne--droite" },
          salon,
          tuile({ id: "menu-garage", nom: t("menu.garage"), etat: t("menu.garage.etat", { n: voituresDebloquees().size, total: VOITURES.length }), icone: "garage", onClick: ouvrirGarage }),
        ),
        dock(
          t("menu.aria"),
          entree("menu-reglages", t("menu.reglages"), "reglages", { classe: "menu-tuile menu-tuile--petite", onClick: () => accueil.openSettings() }),
          entree("menu-editeur", t("menu.editeur"), "editeur", { classe: "menu-tuile menu-tuile--petite menu-tuile--grisee", grisee: t("menu.editeur.etat") }),
        ),
      ),
      nomVoiture,
    );
  }
  onLangue(() => {
    if (ouvert) dessiner();
  });

  /** Le Garage se pose sur la scène, à la place du menu ; à sa fermeture, le jeu appelle `refresh` et le menu revient. */
  function ouvrirGarage(): void {
    garageDessus = true;
    racine.hidden = true;
    accueil.openGarage();
  }

  // --- La voiture qui tourne : au doigt, à la souris (comme au Garage), lentement sinon -------------------------------------------------------------
  const orbite = { lacet: 0.9, hauteur: 0.22 };
  let glisse: { id: number; x: number; y: number } | null = null;
  let toucheA = 0;
  const visible = () => ouvert && !racine.hidden;
  p.toile.addEventListener("pointerdown", (e) => {
    if (!visible()) return;
    glisse = { id: e.pointerId, x: e.clientX, y: e.clientY };
    toucheA = performance.now();
  });
  p.toile.addEventListener("pointermove", (e) => {
    if (!visible() || !glisse || glisse.id !== e.pointerId) return;
    orbite.lacet -= (e.clientX - glisse.x) * 0.01;
    orbite.hauteur = Math.min(0.8, Math.max(0.05, orbite.hauteur + (e.clientY - glisse.y) * 0.006));
    glisse = { id: e.pointerId, x: e.clientX, y: e.clientY };
    toucheA = performance.now();
  });
  for (const type of ["pointerup", "pointercancel"] as const) p.toile.addEventListener(type, () => (glisse = null));

  /** La place libre pour la voiture : entre les deux colonnes de tuiles (paysage), au-dessus d'elles (portrait). */
  function zoneLibre(): { cx: number; cy: number; part: number } {
    const W = window.innerWidth;
    const H = window.innerHeight;
    const titre = racine.querySelector(".menu-titre")?.getBoundingClientRect();
    const gauche = racine.querySelector(".menu-colonne--gauche")?.getBoundingClientRect();
    const droite = racine.querySelector(".menu-colonne--droite")?.getBoundingClientRect();
    if (!gauche || !droite || !titre) return { cx: W / 2, cy: H / 2, part: 1 };
    if (droite.left > gauche.right + 40) return { cx: (gauche.right + droite.left) / 2, cy: (Math.min(titre.bottom, H * 0.3) + H) / 2, part: Math.min((droite.left - gauche.right) / W, 0.6) };
    const haut = titre.bottom;
    // Lot PDJ1 : en portrait de Du Jour les colonnes se fondent dans la grille (`display: contents`, rectangle nul) : la place libre s'arrête au nom de la voiture, juste au-dessus des tuiles.
    const nom = duJour ? racine.querySelector(".menu-voiture")?.getBoundingClientRect() : undefined;
    const bas = nom && gauche.height === 0 ? nom.top : Math.min(gauche.top, droite.top);
    return { cx: W / 2, cy: (haut + bas) / 2, part: Math.max(0.2, (bas - haut) / H) };
  }

  const vue: import("./panneauCampagne").VueMenu = { ouvert: false, orbite, lisse: null, retour: false }; // lot TCG10 : la caméra et la place libre, que le panneau fait glisser (son module les anime)

  function cadrer(x: number, y: number, z: number, ms: number): void {
    if (!visible()) return;
    const W = window.innerWidth;
    const H = window.innerHeight;
    const menu = (zone ??= zoneLibre()); // pas de mise en page forcée à chaque image
    let libre = menu;
    if (vue.ouvert || vue.retour) libre = module?.glisserCamera(vue, vue.ouvert, ms, reduit(), menu, W, H) ?? menu;
    else if (!glisse && !reduit() && performance.now() - toucheA > 3000) orbite.lacet += (Math.min(ms, 100) / 1000) * 0.3;
    const d = Math.min(13, Math.max(5, 2.6 / Math.max(0.2, libre.part)));
    const ch = Math.cos(orbite.hauteur);
    const cam = p.camera;
    cam.position.set(x + Math.sin(orbite.lacet) * ch * d, y + 0.6 + Math.sin(orbite.hauteur) * d, z + Math.cos(orbite.lacet) * ch * d);
    cam.up.set(0, 1, 0);
    cam.lookAt(x, y + 0.6, z);
    cam.setViewOffset(W, H, W / 2 - libre.cx, H / 2 - libre.cy, W, H);
  }

  // --- La campagne : un panneau du menu ----------------------------------------------------------------------------------------------------------------
  let module: typeof import("./panneauCampagne") | null = null;
  let chargement: Promise<typeof import("./panneauCampagne")> | null = null;
  const chargerPanneau = () => (chargement ??= import("./panneauCampagne").then((m) => (module = m)));

  /** Ouvre le panneau de la campagne (sur une carte, ou sur le circuit où reprendre) : les tuiles sortent, la caméra glisse, le décor entre (le pilote du panneau : `panneauCampagne.ts`). */
  async function ouvrirCampagne(carte: string | null = null): Promise<void> {
    if (vue.ouvert) return;
    vue.ouvert = true; // tout de suite : un second toucher ne rouvre rien
    racine.classList.add("menu--campagne");
    racine.inert = true;
    try {
      const m = await chargerPanneau();
      panneau ??= m.piloter({
        racine,
        vue,
        outils: { ...p.outils },
        jouer: (place) => accueil.playCampagne?.(place),
        redessiner: () => {
          zone = null;
          if (!ouvert || racine.hidden) return false;
          dessiner(); // la progression a pu changer (un record, une copie du serveur)
          return true;
        },
      });
      panneau.ouvrir(carte);
    } catch {
      vue.ouvert = false; // le morceau n'est pas arrivé (hors ligne) : le menu reste tel qu'il était
      racine.classList.remove("menu--campagne");
      racine.inert = false;
    }
  }
  /** Au repos, le menu prépare la campagne (son code, puis les vignettes de la coupe en cours) ; rien si le joueur économise les données. */
  function preparerAuRepos(): void {
    if (!accueil.playCampagne || (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return;
    setTimeout(() => void chargerPanneau().then((m) => m.prechauffer(), () => undefined), 1500);
  }

  function montrer(): void {
    dessiner();
    racine.hidden = false;
    window.clearInterval(minuterie);
    minuterie = window.setInterval(majJour, 1000);
  }

  return {
    open() {
      ouvert = true;
      garageDessus = false;
      p.voiture.relire();
      montrer();
      preparerAuRepos();
      // Lot TCG10 : l'adresse `?campagne` (sans circuit ou sur un circuit fermé : « Suivant » et « Menu » de l'arrivée) ouvre le menu sur le panneau de la campagne, sur la carte voulue.
      if (accueil.playCampagne && /[?&]campagne\b/.test(location.search)) {
        void chargerPanneau().then((m) => {
          const carte = m.carteDeLAdresse();
          if (carte !== undefined) void ouvrirCampagne(carte);
        }, () => undefined);
      }
      // Lot PDJ1 : la progression de la campagne vient du serveur (copie sur l'appareil) : le menu se redessine quand elle change (une coupe finie ailleurs, une voiture gagnée).
      if (duJour && relireCampagne)
        void relireCampagne().then((change) => {
          if (!change || !ouvert || racine.hidden) return;
          p.voiture.relire();
          dessiner();
        });
    },
    close() {
      panneau?.fermer();
      ouvert = false;
      garageDessus = false;
      racine.hidden = true;
      window.clearInterval(minuterie);
      p.camera.clearViewOffset();
    },
    isOpen: () => ouvert,
    refresh() {
      if (!ouvert) return;
      if (vue.ouvert) return panneau?.relire();
      if (garageDessus) {
        if (document.getElementById("garage")?.hidden === false) return; // une synchronisation pendant que le Garage est ouvert : le menu attend sa fermeture
        garageDessus = false;
        montrer();
      } else dessiner();
    },
    bridage: () => undefined,
    cadrer,
  };
}
