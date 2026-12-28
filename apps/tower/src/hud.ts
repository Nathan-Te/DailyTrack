import { DUREE_EFFET, type Effet, estBonus, medailleVisee, type PieceKind, type VuePartie } from "@cdj/tower-sim";
import { boutonFantome, boutonPleinEcran, el, nomMedaille, svg } from "@cdj/ui";
import { petiteMedaille } from "@cdj/ui/src/doux";
import { coeurs, majCoeurs } from "./composants";
import { type Entrees, type Touche } from "./entrees";
import { formatHauteur, formatPalier } from "./formatHauteur";
import { iconeEffet } from "./iconesEffet";
import { t, traducteurDuSocle } from "./i18n";
import { type EtatMedailles, TYPE_MEDAILLE } from "./medailles";
import { suivanteJouet } from "./suivanteJouet";
import { plaqueDe, tamponDe } from "./tampon";

// Le HUD de la partie (lot T1) — maquettes `tower-hud-paysage.html` et `tower-hud-portrait.html`, charte rév. 13 § 9. Une bande de 30 px en haut au centre (hauteur · pièce n/40 ·
// vies en cœurs) ; pause, plein écran et fantôme en vue ; à droite la plaque « Suivante » et, au-dessus, l'objectif de médaille (lot T3 : la prochaine médaille et son seuil, ou « Médailles en calcul… ») ; les commandes tactiles
// (boutons) aux bords du bas. **Le centre reste libre.** La disposition (paysage ou portrait) est celle du rapport largeur / hauteur de l'écran, décidée par la feuille `jeu.css`
// (`max-aspect-ratio: 1/1`) : rien ici ne la calcule. Le HUD ne contient aucun texte écrit en dur : tout vient du catalogue.

export interface OptionsHud {
  racine: HTMLElement;
  entrees: Entrees;
  /** Interface tactile : les boutons de commande sont montrés. */
  tactile: boolean;
  vies: number;
  /** La couleur d'une pièce comme la scène la dessine (jouets ou palette du thème). */
  couleurDe(kind: PieceKind): string;
  onPause(): void;
  onFantome(): void;
}

export { formatHauteur, formatPalier };

/** Combien de temps l'annonce d'un palier reste à l'écran (ms) : une ligne courte, qui disparaît (charte § 9). */
const ANNONCE_MS = 3600;
/** Lot T9 : le tampon d'un palier reste à peu près une seconde et demie. */
export const TAMPON_MS = 1500;

export class Hud {
  readonly element: HTMLElement;
  private readonly hauteur = el("span", { classe: "bande__hauteur doux-plaque__case" });
  private readonly pieces = el("span", { classe: "bande__pieces doux-plaque__case" });
  private readonly piecesTexte = el("span");
  private readonly viesBande: HTMLElement;
  // Lot T3 : l'objectif de médaille (la prochaine médaille à atteindre et son seuil), au-dessus de « Suivante ».
  private readonly objectif = el("div", { classe: "objectif doux-plaque", attrs: { role: "img", hidden: true } });
  private readonly objectifPastille = el("span", { classe: "objectif__pastille", attrs: { "aria-hidden": "true" } });
  private readonly objectifNom = el("span");
  private readonly objectifValeur = el("span", { classe: "objectif__valeur" });
  private readonly provisoire = el("span", { classe: "objectif__provisoire doux-plaque", attrs: { hidden: true } });
  private ligne: string | null = null;
  private readonly suivante = el("div", { classe: "suivante doux-plaque", attrs: { role: "img" } });
  private readonly suivanteApercu = el("span", { classe: "suivante__piece" });
  // Lot T5 : l'effet qui attend la prochaine pièce — un liseré (vert pour un bonus, encre pour un malus, comme la plaque du palier) et une petite icône au trait.
  private readonly suivanteEffet = el("span", { classe: "suivante__effet", attrs: { hidden: true } });
  private minuteurVies: ReturnType<typeof setTimeout> | null = null;
  // Lot T2 : la plaque du prochain palier, au bord gauche à la hauteur du trait pointillé (« 10 m » puis l'effet, vert pour un bonus, encre pour un malus), et l'annonce d'un effet qui se déclenche.
  private readonly palier = el("div", { classe: "palier doux-plaque", attrs: { role: "img", hidden: true } });
  private readonly palierMetres = el("span", { classe: "palier__metres" });
  private readonly palierSigne = el("span", { classe: "palier__signe", attrs: { "aria-hidden": "true" } });
  private readonly palierEffet = el("span", { classe: "palier__nom" });
  // Lot T7 : l'aide des commandes (une ligne sous la bande, `aideLigne.ts`), avant l'annonce : la feuille descend l'annonce d'un cran tant qu'elle est là.
  private readonly aide = el("div", { classe: "aide-ligne doux-plaque", attrs: { role: "note", hidden: true } });
  private readonly annonce = el("div", { classe: "annonce doux-plaque", attrs: { role: "status", "aria-live": "polite" } });
  // Lot T9 : l'annonce d'un palier est un TAMPON (« LIERRE ! » vert penché à gauche, « COUP DE VENT… » encre penché à droite) qui tombe sous la bande, rebondit et reste 1,5 s.
  private readonly tampon = el("div", { classe: "tampon doux-plaque", attrs: { role: "status", "aria-live": "polite" } });
  private readonly tamponMetres = el("span", { classe: "tampon__metres" });
  private readonly tamponNom = el("span", { classe: "tampon__nom" });
  private minuteurTampon: ReturnType<typeof setTimeout> | null = null;
  private clignement: Partial<Record<Touche, ReturnType<typeof setTimeout>>> = {};
  private readonly boutons: Partial<Record<Touche, HTMLButtonElement>> = {};
  private minuteurAnnonce: ReturnType<typeof setTimeout> | null = null;
  private palierY = NaN;
  // Lot T7 : « Archive » — une tour passée se joue hors classement ; la plaque le dit à côté des boutons du haut.
  private readonly archive = el("span", { classe: "plaque-mode doux-plaque__case", attrs: { hidden: true, id: "hud-archive" } });
  readonly pause: HTMLButtonElement;
  readonly fantome: HTMLButtonElement;
  readonly plein: HTMLButtonElement;
  private dernier = { hauteur: "", n: -1, vies: -1, suivante: "" as PieceKind | "" | null, nom: "", palier: "", objectif: "", effet: "" };

  constructor(private readonly o: OptionsHud) {
    this.pause = el("button", { classe: "plaque-bouton", attrs: { type: "button", id: "pause" } }, el("span", { classe: "pause-barres", attrs: { "aria-hidden": "true" } }, el("span"), el("span")));
    this.pause.addEventListener("click", () => {
      this.pause.blur();
      o.onPause();
    });
    this.plein = boutonPleinEcran({ t: (c) => traducteurDuSocle().t(c as never), id: "plein-ecran", classe: "plaque-bouton", avantAide: () => o.onPause() });
    this.fantome = boutonFantome({ id: "fantome", classe: "plaque-bouton", onClick: () => o.onFantome() });
    this.pieces.append(
      svg("svg", { classe: "bande__icone", attrs: { "aria-hidden": "true", viewBox: "0 0 14 14", width: 14, height: 14 } }, svg("path", { attrs: { d: "M1 1h12v6H9v6H5V7H1z" } })),
      this.piecesTexte,
    );
    this.viesBande = coeurs(o.vies, o.vies, "");
    this.viesBande.classList.add("bande__vies", "doux-plaque__case");
    const bande = el("div", { classe: "bande doux-plaque", attrs: { role: "group" } }, this.hauteur, this.pieces, this.viesBande);
    this.suivante.append(el("span", { classe: "suivante__legende" }), this.suivanteApercu, this.suivanteEffet);
    const gauche = el("div", { classe: "hud__gauche doux-plaque" }, this.pause, this.plein, this.fantome, this.archive);
    this.objectif.append(this.objectifPastille, this.objectifNom, this.objectifValeur);
    const droite = el("div", { classe: "hud__droite" }, this.objectif, this.provisoire, this.suivante);
    this.palier.append(this.palierMetres, el("span", { classe: "palier__pastille" }, this.palierSigne, this.palierEffet));
    this.tampon.append(this.tamponMetres, this.tamponNom);
    this.element = el("div", { classe: ["hud", o.tactile && "hud--tactile"], attrs: { role: "group" } }, gauche, bande, droite, this.palier, this.aide, this.annonce, this.tampon, this.commandes());
    o.racine.append(this.element);
    this.traduire();
  }

  private bouton(touche: Touche, cle: string, icone: SVGElement, extra?: string): HTMLButtonElement {
    const b = el("button", { classe: ["commande", "doux-doigt", touche === "tourner" && "doux-doigt--action", `commande--${touche}`, touche.startsWith("taquet") && "commande--taquet"], attrs: { type: "button", "data-cle": cle } }, icone, extra ? el("span", { classe: "commande__texte", attrs: { "data-cle-texte": cle } }) : null);
    this.o.entrees.brancherBouton(b, touche);
    this.boutons[touche] = b;
    return b;
  }

  /** Les quatre boutons des maquettes : gauche et droite en bas à gauche, descendre et tourner en bas à droite ; lot T8 : les deux petits boutons du taquet au-dessus de gauche et de droite. Ni joystick ni zones. */
  private commandes(): HTMLElement {
    const trait = (d: string, largeur: number, taille = 30, vue = "0 0 30 30") => svg("svg", { classe: "commande__icone", attrs: { "aria-hidden": "true", viewBox: vue, width: taille, height: taille } }, svg("path", { attrs: { d, "stroke-width": largeur } }));
    const gauche = this.bouton("gauche", "commande.gauche", trait("M19 5 9 15l10 10", 4.5));
    const droite = this.bouton("droite", "commande.droite", trait("M11 5l10 10-10 10", 4.5));
    // Lot T8 : les deux petits boutons du taquet, au-dessus de gauche et de droite (une flèche contre une butée).
    const taquetG = this.bouton("taquetGauche", "commande.taquetGauche", trait("M19 7 11 15l8 8M6 6v18", 3.5, 22));
    const taquetD = this.bouton("taquetDroite", "commande.taquetDroite", trait("M11 7l8 8-8 8M24 6v18", 3.5, 22));
    const descendre = this.bouton("descendre", "commande.descendre", trait("M6 5l9 9 9-9M6 15l9 9 9-9", 4));
    const tourner = this.bouton("tourner", "commande.tourner", svg("svg", { classe: "commande__icone", attrs: { "aria-hidden": "true", viewBox: "0 0 32 32", width: 32, height: 32 } }, svg("path", { attrs: { d: "M25 16a9 9 0 1 1-3-6.7", "stroke-width": 4 } }), svg("path", { attrs: { d: "M17 4h7v7", "stroke-width": 4 } })), "texte");
    return el("div", { classe: "commandes", attrs: { role: "group", "data-cle-groupe": "hud.commandes" } }, el("div", { classe: "commandes__gauche" }, taquetG, taquetD, gauche, droite), el("div", { classe: "commandes__droite" }, descendre, tourner));
  }

  /** Relit tous les textes (au démarrage et au changement de langue). */
  traduire(): void {
    this.element.setAttribute("aria-label", t("hud.aria"));
    this.pause.setAttribute("aria-label", t("hud.pause"));
    this.element.querySelector(".suivante__legende")!.textContent = t("hud.suivante");
    for (const b of this.element.querySelectorAll<HTMLElement>("[data-cle]")) b.setAttribute("aria-label", t(b.dataset.cle!));
    for (const s of this.element.querySelectorAll<HTMLElement>("[data-cle-texte]")) s.textContent = t(s.dataset.cleTexte!);
    this.element.querySelector(".commandes")!.setAttribute("aria-label", t("hud.commandes"));
    this.dernier = { hauteur: "", n: -1, vies: -1, suivante: "", nom: "", palier: "", objectif: "", effet: "" };
    this.provisoire.textContent = t("medailles.provisoire");
    if (this.ligne !== null) this.annonce.textContent = this.ligne;
  }

  /**
   * Pose la plaque du prochain palier à `px` pixels du haut de l'écran (la hauteur du trait pointillé), sans sortir de la zone libre entre les boutons du haut et les commandes du bas
   * (`min`, `max`). N'écrit que la variable CSS : la mise en page est dans `jeu.css`.
   */
  placerPalier(px: number, min: number, max: number): void {
    const y = Math.round(Math.min(Math.max(px, min), max));
    if (y === this.palierY) return;
    this.palierY = y;
    this.palier.style.setProperty("--palier-y", `${y}px`);
  }

  /**
   * L'annonce d'un palier qui se déclenche : un tampon sous la bande (lot T9) — vert, penché à gauche et avec un point d'exclamation pour un bonus ; encre, penché à droite, ombré terre cuite et avec des
   * points de suspension pour un malus. Il tombe avec un court rebond (la feuille de style), reste environ 1,5 s et ne passe jamais au centre. Son `aria-label` dit la phrase complète.
   */
  annoncerPalier(metres: number, effet: Effet): void {
    const def = tamponDe(effet);
    this.tamponner(t(def.cle), def.bonus, t(DUREE_EFFET[effet] > 1 ? "annonce.palier.trois" : "annonce.palier", { metres: formatPalier(metres), effet: t(`effet.${effet}`) }), formatPalier(metres));
  }

  /** Lot T10 : « RAFALE ! » (encre) et « OUF ! » (vert) sont des tampons aussi. */
  tamponner(texte: string, bonus: boolean, aria = texte, metres = ""): void {
    this.tampon.classList.toggle("tampon--bonus", bonus);
    this.tampon.classList.toggle("tampon--malus", !bonus);
    this.tamponMetres.textContent = metres;
    this.tamponNom.textContent = texte;
    this.tampon.setAttribute("aria-label", aria);
    // Relance l'animation d'une feuille de style déjà jouée.
    this.tampon.classList.remove("tampon--visible");
    void this.tampon.offsetWidth;
    this.tampon.classList.add("tampon--visible");
    if (this.minuteurTampon) clearTimeout(this.minuteurTampon);
    this.minuteurTampon = setTimeout(() => this.tampon.classList.remove("tampon--visible"), TAMPON_MS);
  }

  /** Lot T9 : le bouton tactile du taquet clignote (le coup part). Un clignement de couleur, sans mouvement. */
  clignerTaquet(sens: -1 | 1): void {
    const touche: Touche = sens < 0 ? "taquetGauche" : "taquetDroite";
    const b = this.boutons[touche];
    if (!b) return;
    b.classList.add("commande--clignote");
    if (this.clignement[touche]) clearTimeout(this.clignement[touche]);
    this.clignement[touche] = setTimeout(() => b.classList.remove("commande--clignote"), 160);
  }

  /** Lot T7 : la plaque « Archive » (une tour passée, hors classement). */
  majArchive(oui: boolean): void {
    this.archive.hidden = !oui;
    this.archive.textContent = oui ? t("hud.archive") : "";
  }

  /** L'aide des commandes (lot T7) : les nœuds de `noeudsAide`, ou `null` pour la cacher. */
  majAide(noeuds: readonly Node[] | null): void {
    this.aide.hidden = noeuds === null;
    this.aide.replaceChildren(...(noeuds ?? []));
  }

  /** Une ligne d'aide sous la bande (même emplacement, même disparition). */
  annoncerTexte(texte: string): void {
    this.annonce.textContent = texte;
    this.annonce.classList.add("annonce--visible");
    if (this.minuteurAnnonce) clearTimeout(this.minuteurAnnonce);
    this.minuteurAnnonce = setTimeout(() => this.cacherAnnonce(), ANNONCE_MS);
  }

  cacherAnnonce(): void {
    this.tampon.classList.remove("tampon--visible");
    if (this.minuteurAnnonce) clearTimeout(this.minuteurAnnonce);
    this.minuteurAnnonce = null;
    if (this.ligne !== null) {
      this.annonce.textContent = this.ligne; // la ligne fixe (« Le bot réfléchit… ») reprend la place
      this.annonce.classList.add("annonce--visible");
      return;
    }
    this.annonce.classList.remove("annonce--visible");
  }

  /** Une ligne qui reste sous la bande tant qu'on ne la retire pas (`null`) : « Le bot réfléchit… » (`?bot`). */
  fixerLigne(texte: string | null): void {
    this.ligne = texte;
    if (texte === null) {
      this.cacherAnnonce();
      return;
    }
    if (this.minuteurAnnonce) clearTimeout(this.minuteurAnnonce);
    this.minuteurAnnonce = null;
    this.annonce.textContent = texte;
    this.annonce.classList.add("annonce--visible");
  }

  /**
   * L'objectif de médaille : la prochaine médaille que la hauteur n'atteint pas encore et son seuil ; « Médailles en calcul… » tant que le bot calcule ; rien sans médailles (la suite d'essai,
   * les paliers). Les médailles estimées sont marquées « provisoires ». N'écrit dans le DOM que ce qui change.
   */
  majObjectif(e: EtatMedailles, hauteurMm: number): void {
    const visee = e.medailles ? medailleVisee(hauteurMm, e.medailles) : null;
    const cle = e.enCalcul ? "calcul" : !e.medailles ? "" : visee ? `${visee.nom}${visee.seuil}${e.provisoire}` : `diamant${e.provisoire}`;
    if (cle === this.dernier.objectif) return;
    this.dernier.objectif = cle;
    this.objectif.hidden = cle === "";
    this.provisoire.hidden = cle === "" || cle === "calcul" || !e.provisoire;
    if (cle === "") return;
    const type = visee ? TYPE_MEDAILLE[visee.nom] : "diamant";
        this.objectifPastille.hidden = cle === "calcul";
    if (cle === "calcul") {
      this.objectifNom.textContent = t("hud.objectif.calcul");
      this.objectifValeur.textContent = "";
      this.objectif.setAttribute("aria-label", t("hud.objectif.calcul"));
      return;
    }
    this.objectifPastille.replaceChildren(petiteMedaille(type));
    const nom = nomMedaille(traducteurDuSocle(), type);
    if (visee) {
      this.objectifNom.textContent = nom;
      this.objectifValeur.textContent = formatHauteur(visee.seuil);
      this.objectif.setAttribute("aria-label", t("hud.objectif.aria", { medaille: nom, hauteur: formatHauteur(visee.seuil) }));
    } else {
      this.objectifNom.textContent = t("hud.objectif.diamant");
      this.objectifValeur.textContent = "";
      this.objectif.setAttribute("aria-label", t("hud.objectif.diamant"));
    }
  }

  /** Met à jour ce qui a changé depuis l'image précédente (le DOM n'est touché que pour une valeur nouvelle). */
  maj(vue: VuePartie, nomFantome: string): void {
    const d = this.dernier;
    const h = formatHauteur(vue.hauteurMm);
    if (h !== d.hauteur) {
      d.hauteur = h;
      this.hauteur.textContent = h;
      this.hauteur.setAttribute("aria-label", t("hud.hauteur.aria", { hauteur: h }));
    }
    const n = Math.min(vue.numero, vue.total);
    if (n !== d.n) {
      d.n = n;
      this.piecesTexte.textContent = `${n}/${vue.total}`;
      this.pieces.setAttribute("aria-label", t("hud.pieces.aria", { n, total: vue.total }));
    }
    if (vue.vies !== d.vies) {
      d.vies = vue.vies;
      majCoeurs(this.viesBande, this.o.vies, vue.vies);
      this.viesBande.setAttribute("aria-label", t("hud.vies.aria", { n: vue.vies, total: this.o.vies }));
    }
    if (vue.suivante !== d.suivante) {
      d.suivante = vue.suivante;
      this.suivante.hidden = vue.suivante === null;
      d.effet = "?"; // la pièce de la plaque et son étiquette dépendent aussi de l'effet : relues ci-dessous
    }
    const cleEffet = vue.effetSuivant ?? "";
    if (cleEffet !== d.effet) {
      d.effet = cleEffet;
      this.majEffetSuivant(vue);
    }
    const p = vue.palier;
    const clePalier = p ? `${p.metres}${p.effet}` : "";
    if (clePalier !== d.palier) {
      d.palier = clePalier;
      this.palier.hidden = !p;
      if (p) {
        this.palier.classList.toggle("palier--bonus", p.bonus);
        this.palier.classList.toggle("palier--malus", !p.bonus);
        this.palierMetres.textContent = formatPalier(p.metres);
        this.palierSigne.textContent = p.bonus ? "+" : "−";
        this.palierEffet.textContent = t(`effet.${p.effet}`);
        this.palier.setAttribute("aria-label", t("hud.palier.aria", { metres: formatPalier(p.metres), effet: t(`effet.${p.effet}`), type: t(p.bonus ? "palier.bonus" : "palier.malus") }));
      }
    }
    if (nomFantome !== d.nom) {
      d.nom = nomFantome;
      this.fantome.setAttribute("aria-label", t("fantome.bouton", { nom: nomFantome }));
    }
  }

  /** La plaque « Suivante » : la forme qui vient, et l'effet qui l'attend (liseré et icône au trait ; un bonus se lit « bonus », un malus « malus », jamais la couleur seule). */
  private majEffetSuivant(vue: VuePartie): void {
    const effet = vue.effetSuivant;
    const plaque = plaqueDe(effet);
    // Lot T9 : la pièce dessinée dans la plaque prend la couleur ou la taille de l'effet (petite : moitié ; géante : trait épais ; glissante : givrée ; figée : bande rayée ; lierre : liane).
    this.suivanteApercu.replaceChildren(...(vue.suivante ? [suivanteJouet(vue.suivante, this.o.couleurDe(vue.suivante), plaque.piece)] : []));
    this.suivante.classList.toggle("suivante--bonus", plaque.cadre === "vert");
    this.suivante.classList.toggle("suivante--malus", plaque.cadre === "encre");
    this.suivanteEffet.hidden = effet === null;
    this.suivanteEffet.replaceChildren(...(effet ? [iconeEffet(effet)] : []));
    if (!vue.suivante) return;
    const forme = t("hud.suivante.aria", { forme: vue.suivante });
    this.suivante.setAttribute("aria-label", effet ? `${forme} · ${t(`effet.${effet}`)} (${t(estBonus(effet) ? "palier.bonus" : "palier.malus")})` : forme);
  }

  /** Les vies clignotent une fois (une pièce vient d'être perdue). Aucun mouvement : un clignement de couleur, et la feuille le retire avec `prefers-reduced-motion`. */
  clignerVies(): void {
    this.viesBande.classList.remove("bande__vies--clignote");
    void this.viesBande.offsetWidth; // relance l'animation d'une feuille de style déjà jouée
    this.viesBande.classList.add("bande__vies--clignote");
    if (this.minuteurVies) clearTimeout(this.minuteurVies);
    this.minuteurVies = setTimeout(() => this.viesBande.classList.remove("bande__vies--clignote"), 900);
  }

  /** Caché pendant l'écran de fin (la partie n'est plus à l'écran). */
  set cache(c: boolean) {
    this.element.hidden = c;
  }
}
