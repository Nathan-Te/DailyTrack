import type { Object3D } from "three";
import { CIRCUITS_PAR_COUPE, COUPES, REGISTRE_CAMPAGNE, campagneTrackId, circuitCampagne, lirePlace, medalFor, nomCircuitCampagne, parseTrack, placeSuivante, themeByName, type CircuitCampagne, type Medal, type PaletteName, type PlaceCampagne, type ThemeName, type Track } from "@cdj/sim";
import type { Cadre } from "../cadre";
import type { CampagneData } from "../circuitCalc";
import type { CircuitEngine } from "../circuitEngine";
import type { ZonesArrivee } from "../arriveeUi";
import { fantomesDuCircuit } from "@cdj/sim/src/campagneFantomes";
import { en as TEXTES_EN } from "../catalogue.course.campagne.en";
import { fr as TEXTES_FR } from "../catalogue.course.campagne.fr";
import { FantomesMedailles, type Oeil, type OutilsFantomes } from "./fantomesMedailles";
import type { NameLabel } from "../salonGhosts";
import {
  MEDAILLES,
  avanceeSurPilote,
  circuitOuvert,
  cle,
  compteMedailles,
  coupeFinie,
  coupeOuverte,
  gagnees,
  lireProgression,
  nouveauSuivi,
  placeCourante,
  plusHaute,
  suivreDepassement,
  type Progression,
  type SuiviDepassement,
} from "./campagneLogique";
import type { Online } from "../online";
import { isValidName, normalizeName } from "../identity";
import type { EnvoiCircuit, OutilsClassement } from "./classementCircuit";
import "./modeCampagne.css";
import { regle } from "../voiture/choix";

// Lot TCG4 — **la campagne** (`?campagne`, l'option `campagne` du futur build CrazyGames) : 8 coupes de 5 circuits figés (`campagne-track.json`, `@cdj/sim`), l'écran des
// coupes (médailles, verrous, temps des médailles), la course avec les **fantômes des médailles** (« Dépassé ! » / “Overtake!”, la liste des cibles), et l'arrivée (la
// médaille qui tombe, « Nouveau record ! », Rejouer / Suivant / Menu). Chargé à la demande (`import()` de `main.ts`) : rien au premier écran de Du Jour. **Lot PCG2 : l'arrivée envoie
// la course au serveur quand le joueur a un compte (un pseudo) et que le serveur répond** — le classement du circuit (« #87 / 4 102 ») et le bouton « Classement » (`classementCircuit.ts`,
// à la demande) ; sans serveur, hors ligne ou refusé, le temps reste celui de l'appareil. La progression, elle, est lue dans les records du navigateur (`cdj:best:campagne-…`, données
// de jeu : le « Nouveau départ » les efface). Les outils du jeu sont prêtés par `main.ts` (comme au tutoriel) pour ne pas changer le découpage du premier chargement.

export const TEXTES_CAMPAGNE = { fr: TEXTES_FR, en: TEXTES_EN };

/** Ce que le jeu court : la place, le circuit figé, refait par le fil de travail, le tracé de son pilote (l'avancée) et les courses des fantômes des médailles. */
export interface CourseCampagne {
  place: PlaceCampagne;
  nom: string;
  entree: CircuitCampagne;
  theme: ThemeName;
  palette: PaletteName;
  track: Track;
  data: CampagneData;
  /** L'écran de la campagne s'ouvre au chargement (`?campagne` sans circuit, ou un circuit encore fermé). */
  ecranAuDepart: boolean;
  /** Lot TCG4b : les rediffusions des fantômes des médailles (vraies courses figées, `campagne-fantomes/` de `@cdj/sim`, chargées à la demande) ; `null` si elles manquent. */
  fantomes: Partial<Record<Medal, string>> | null;
  /** L'étiquette au nom des fantômes : celle des fantômes du Salon, prise dans son morceau (à la demande). */
  etiquette: () => NameLabel;
  /** Le temps du pilote recalculé n'est pas celui du registre (le générateur a changé sans que le test le voie) : les seuils figés restent, on le signale. */
  ecart: boolean;
}

/**
 * Prépare la course : la place demandée (`?campagne=1-2`) si elle est ouverte, sinon celle où reprendre, avec l'écran ouvert. `null` si le circuit n'a pas pu se refaire
 * (le jeu revient alors au circuit du jour).
 */
export async function chargerCampagne(valeur: string | null, toutOuvert: boolean, stockage: Pick<Storage, "getItem">, engine: Pick<CircuitEngine, "campagne">): Promise<CourseCampagne | null> {
  const prog = lireProgression(stockage);
  const voulue = lirePlace(valeur);
  const ouverte = voulue && circuitOuvert(voulue, prog, toutOuvert);
  const place = ouverte ? voulue : placeCourante(prog, toutOuvert);
  const entree = circuitCampagne(place)!;
  const theme = REGISTRE_CAMPAGNE.coupes[place.coupe]!.theme;
  const th = themeByName(theme)!;
  // Le circuit (fil de travail), le morceau du Salon (l'étiquette) et les fantômes de la coupe (un fichier par coupe, à la demande) : en même temps.
  const [data, salon, fantomes] = await Promise.all([
    engine.campagne({ id: campagneTrackId(place, entree.g), graine: entree.graine, g: entree.g, echelle: entree.echelle, piloteMin: entree.piloteMin, piloteMax: entree.piloteMax, theme }),
    import("../salonBundle"),
    fantomesDuCircuit(place).catch(() => null),
  ]);
  if (!data) return null;
  const ecart = data.authorMs !== entree.pilote;
  if (ecart) console.warn(`campagne ${nomCircuitCampagne(place)} : pilote ${data.authorMs} ms, registre ${entree.pilote} ms`);
  return { place, nom: nomCircuitCampagne(place), entree, theme, palette: th.palette, track: parseTrack(data.id, data.spec), data, fantomes: fantomes?.replays ?? null, ecranAuDepart: !ouverte, etiquette: salon.createNameLabel, ecart };
}

type ElSocle = typeof import("@cdj/ui")["el"];

/** Lot PCG2 : ce que le jeu sait du serveur et du joueur, prêté à l'arrivée (`null` sans serveur : la course reste locale). L'identifiant secret ne sort jamais d'ici que dans l'en-tête de l'appel. */
export interface ServeurCampagne {
  base: string;
  playerId(): string;
  /** Le pseudo du joueur ; `null` : pas encore de compte, l'arrivée le demande. */
  name(): string | null;
  /** Choisit le pseudo (vérifié par le serveur, gardé ; il part avec la course). */
  renommer(raw: string): Promise<{ ok: true } | { ok: false; code: string }>;
  /** Le texte d'un code d'erreur du serveur (`messageErreur`). */
  erreur(code: string): string;
}

/** Une réponse du serveur, comme `ApiResult` de `@cdj/profile`. */
type Reponse<T> = { ok: true; data: T } | { ok: false; status: number; code: string };
export type { EnvoiCircuit };

/** Les outils du jeu prêtés au module. */
export interface HoteCampagne {
  el: ElSocle;
  t: (cle: string, p?: Record<string, string | number>) => string;
  onLangue: (f: () => void) => void;
  creerCadre: (o: { id: string; titreAria: string; retour: "portail" | "jeu"; onRetour?: () => void }) => Cadre;
  fTemps: (ms: number) => string;
  fEcart: (ms: number) => string;
  /** Lot PCG2 : le client du classement (serveur, identité, pseudo) ; le module en fait le `ServeurCampagne` de l'arrivée. */
  online: Pick<Online, "base" | "demo" | "playerId" | "name" | "rename">;
  /** Les outils de langue du jeu, prêtés (importer `i18n` ici ferait un morceau de plus dans le premier chargement). */
  langue: Pick<OutilsClassement, "fRang" | "fNombre" | "erreur" | "ajouterTextes" | "traducteur">;
  nomTheme: (t: ThemeName) => string;
  nomMedaille: (m: Medal) => string;
  stockage: Pick<Storage, "getItem">;
  toutOuvert: boolean;
  /** Une autre place de la campagne (ou son écran, `null`) : une autre page (`campagneHref`). */
  aller: (place: string | null) => void;
  /** L'accueil de Track (« ‹ TRACK » de l'écran). */
  accueil: () => void;
  /** Courir le circuit chargé : l'écran se ferme, le départ est donné. */
  courir: () => void;
  /** Le son du dépassement. */
  son: () => void;
  /** Le réglage gardé « fantômes des médailles » (`GameSettings.fantomesMedailles`). */
  fantomesVoulus: () => boolean;
  basculerFantomes: () => void;
  /** La plaque de l'objectif (`#medals`, en haut à droite) : la liste des cibles s'y pose. */
  cibles: HTMLElement;
  /** Les actions de la pause (le bouton des fantômes s'y ajoute). */
  actionsPause: HTMLElement | null;
  avant: HTMLElement | null;
  /** La pose et le modèle des fantômes, prêtés par le jeu (voir `OutilsFantomes`). */
  outils: Omit<OutilsFantomes, "etiquette">;
}

export interface ImageCampagne {
  /** Pas courus par la course du joueur (`race.car.tick` ; 0 sans course et au décompte) : les fantômes des médailles en sont au même pas. */
  pas: number;
  /** Fraction du pas suivant (interpolation de l'affichage, comme la voiture du joueur). */
  alpha: number;
  dt: number;
  x: number;
  y: number;
  z: number;
  enCourse: boolean;
  /** Les fantômes ne se voient pas (Garage, écran ouvert). */
  caches: boolean;
  oeil: Oeil;
}

export interface ControleCampagne {
  readonly course: CourseCampagne;
  readonly fantomes: Object3D;
  ecranOuvert(): boolean;
  ouvrirEcran(): void;
  fermerEcran(): void;
  /** Un nouveau départ : les fantômes des médailles déjà gagnées ne roulent plus, les dépassements repartent. */
  depart(meilleurMs: number | null): void;
  image(i: ImageCampagne): void;
  /** L'arrivée : remplit l'écran d'arrivée (le record est déjà enregistré par le jeu). Rend la médaille gagnée (pour le son et le feu d'arrivée). */
  arrivee(o: { zones: ZonesArrivee; ms: number; ancienMs: number | null; compte: boolean; rejouer: () => void; replay?: string | false }): Medal | null;
  titre(): string;
  etat(): Record<string, unknown>;
}

const TYPE: Record<Medal, string> = { bronze: "bronze", silver: "argent", gold: "or", author: "diamant" };

export function monterCampagne(h: HoteCampagne, course: CourseCampagne): ControleCampagne {
  const { el, t } = h;
  const nomDe = (p: PlaceCampagne) => nomCircuitCampagne(p);
  /** Lot TCG9 : les vrais noms (catalogue) ; l'identifiant « 1-1 » reste celui des adresses, des classements et des essais. */
  const nomCoupe = (c: number) => t(`campagne.coupe.nom.${c + 1}`);
  const titreCircuit = (p: PlaceCampagne) => t(`campagne.circuit.nom.${nomDe(p).replace("-", "_")}`);
  let prog: Progression = lireProgression(h.stockage);
  const relire = () => (prog = lireProgression(h.stockage));
  const pastille = (m: Medal, pleine: boolean) => el("span", { classe: ["pastille", `pastille--${TYPE[m]}`, !pleine && "campagne__vide"], attrs: { "aria-hidden": "true" } });

  // --- L'écran de la campagne ------------------------------------------------------------------------------------------------------------------------------
  let coupeVue = course.place.coupe;
  let choisie: PlaceCampagne = course.place;
  let ouvert = false;
  const cadre = h.creerCadre({ id: "campagne", titreAria: "campagne.aria", retour: "jeu", onRetour: () => h.accueil() });

  function ligneCompte(): HTMLElement {
    const c = compteMedailles(prog);
    return el(
      "div",
      { classe: "campagne__compte" },
      ...MEDAILLES.map((m) => el("span", { classe: "campagne__compte-med chiffres" }, pastille(m, true), String(c[m]))),
      el("span", { classe: "campagne__compte-total", texte: t("campagne.compte", { n: c.total, total: c.possible }) }),
    );
  }

  function boutonCoupe(c: number): HTMLElement {
    const ouverte = coupeOuverte(c, prog, h.toutOuvert);
    const finie = coupeFinie(c, prog);
    const theme = REGISTRE_CAMPAGNE.coupes[c]!.theme;
    const b = el(
      "button",
      { classe: ["campagne__coupe", `campagne__coupe--${theme}`, c === coupeVue && "campagne__coupe--vue", !ouverte && "campagne__coupe--fermee", finie && "campagne__coupe--finie"], attrs: { type: "button", "data-coupe": String(c + 1), "aria-pressed": String(c === coupeVue) } },
      el("small", { texte: t("campagne.coupe", { n: c + 1 }) }),
      el("span", { texte: h.nomTheme(theme) }),
    );
    b.title = nomCoupe(c);
    b.setAttribute("aria-label", ouverte ? t("campagne.coupe.aria", { n: c + 1, theme: `${nomCoupe(c)}, ${h.nomTheme(theme)}` }) : t("campagne.coupe.verrou", { n: c }));
    if (!ouverte) b.setAttribute("aria-disabled", "true");
    b.addEventListener("click", () => {
      if (!ouverte) return;
      coupeVue = c;
      choisie = premiereAFaire(c);
      dessiner();
    });
    return b;
  }

  /** Dans une coupe, le premier circuit ouvert et pas fini (sinon le premier). */
  function premiereAFaire(c: number): PlaceCampagne {
    for (let n = 0; n < CIRCUITS_PAR_COUPE; n++) {
      const p = { coupe: c, circuit: n };
      if (circuitOuvert(p, prog, h.toutOuvert) && !prog.has(cle(p))) return p;
    }
    return { coupe: c, circuit: 0 };
  }

  function ligneCircuit(p: PlaceCampagne): HTMLElement {
    const ouvertP = circuitOuvert(p, prog, h.toutOuvert);
    const fini = prog.get(cle(p));
    const nom = nomDe(p);
    const vue = p.coupe === choisie.coupe && p.circuit === choisie.circuit;
    const etat = !ouvertP ? t("campagne.circuit.verrou", { nom: nomDe({ coupe: p.coupe, circuit: p.circuit - 1 }) }) : !fini ? t("campagne.circuit.afaire") : fini.medaille ? h.nomMedaille(fini.medaille) : t("campagne.circuit.sansMedaille");
    const b = el(
      "button",
      { classe: ["campagne__circuit", vue && "campagne__circuit--vu", !ouvertP && "campagne__circuit--ferme", fini && "campagne__circuit--fini"], attrs: { type: "button", "data-circuit": nom, "aria-pressed": String(vue) } },
      el("span", { classe: "campagne__circuit-nom chiffres", texte: nom }),
      el("span", { classe: "campagne__circuit-etat" }, el("b", { classe: "campagne__circuit-titre", texte: titreCircuit(p) }), el("small", { texte: ouvertP && !fini ? t("campagne.circuit.afaire") : !ouvertP ? etat : "" })),
      el("span", { classe: "campagne__circuit-temps chiffres", texte: fini ? h.fTemps(fini.ms) : "—" }),
      el("span", { classe: "campagne__circuit-meds" }, ...MEDAILLES.map((m) => pastille(m, !!fini?.medaille && gagnees(fini.medaille).has(m)))),
    );
    b.setAttribute("aria-label", t("campagne.circuit.aria", { nom: `${nom} ${titreCircuit(p)}`, etat }));
    if (!ouvertP) b.setAttribute("aria-disabled", "true");
    b.addEventListener("click", () => {
      if (!ouvertP) return;
      choisie = p;
      dessiner();
    });
    return b;
  }

  function panneauChoisi(): HTMLElement {
    const e = circuitCampagne(choisie)!;
    const nom = nomDe(choisie);
    const lignes = MEDAILLES.slice()
      .reverse()
      .map((m) => el("li", { classe: "campagne__seuil", attrs: { "data-medaille": m } }, pastille(m, true), el("span", { texte: h.nomMedaille(m) }), el("span", { classe: "chiffres", texte: h.fTemps(e.medailles[m]) })));
    const courir = el("button", { classe: ["dj-bouton", "dj-bouton--track"], attrs: { type: "button", id: "campagne-courir" }, texte: t("campagne.courir", { nom }) });
    courir.addEventListener("click", () => {
      if (choisie.coupe === course.place.coupe && choisie.circuit === course.place.circuit) h.courir();
      else h.aller(nom);
    });
    return el("div", { classe: "campagne__choisi" }, el("h3", { classe: "etiquette__sous-titre", texte: t("campagne.medailles", { nom }) }, el("span", { classe: "campagne__theme", texte: ` · ${titreCircuit(choisie)}` })), el("ul", { classe: "campagne__seuils" }, ...lignes), courir);
  }

  function dessiner(): void {
    const theme = REGISTRE_CAMPAGNE.coupes[coupeVue]!.theme;
    const circuits: HTMLElement[] = [];
    for (let n = 0; n < CIRCUITS_PAR_COUPE; n++) circuits.push(ligneCircuit({ coupe: coupeVue, circuit: n }));
    cadre.corps.className = "etiquette__corps campagne";
    cadre.corps.replaceChildren(
      el("div", { classe: "etiquette__tete" }, el("h1", { classe: "etiquette__titre", texte: t("campagne.titre") }), ligneCompte()),
      el("div", { classe: "campagne__coupes", attrs: { role: "group" } }, ...Array.from({ length: COUPES }, (_, c) => boutonCoupe(c))),
      el(
        "div",
        { classe: "campagne__grille" },
        el(
          "section",
          { classe: "campagne__detail" },
          el("h2", { classe: "etiquette__sous-titre", texte: `${t("campagne.coupe", { n: coupeVue + 1 })} · ${nomCoupe(coupeVue)}` }, el("span", { classe: "campagne__theme", texte: ` · ${h.nomTheme(theme)}` })),
          el("p", { classe: "note", texte: t("campagne.regle") }),
          ...(h.toutOuvert ? [el("p", { classe: "legende", texte: t("campagne.ouverte") })] : []),
          el("div", { classe: "campagne__circuits" }, ...circuits),
        ),
        panneauChoisi(),
      ),
    );
  }

  // --- La course : les fantômes, les cibles, le dépassement ---------------------------------------------------------------------------------------------
  const fantomes = new FantomesMedailles(course.track, course.fantomes ?? {}, (m) => t("campagne.fantome", { medaille: h.nomMedaille(m) }), { ...h.outils, etiquette: course.etiquette });
  let suivis = new Map<Medal, SuiviDepassement>();
  let avancee = 0;
  /** L'avancée de chaque fantôme sur le tracé du pilote (comme celle du joueur). */
  let avanceesFantomes = new Map<Medal, number>();
  let avant: Set<Medal> = new Set();
  let depasses: Medal[] = [];
  let meilleurAvant: Medal | null = null;

  // « Dépassé ! » : une grande annonce au milieu (pas la bannière du jeu, qui est petite), puis « Fantôme argent dépassé ».
  const annonce = el("div", { classe: "campagne-depasse", attrs: { id: "campagne-depasse", "aria-live": "polite" } });
  annonce.hidden = true;
  document.body.append(annonce);
  let annonceFin = 0;
  function depasser(m: Medal): void {
    depasses.push(m);
    annonce.replaceChildren(el("b", { texte: t("campagne.depasse") }), el("span", { texte: t("campagne.depasse.detail", { medaille: h.nomMedaille(m) }) }));
    annonce.hidden = false;
    annonce.classList.remove("campagne-depasse--joue");
    void annonce.offsetWidth; // l'animation repart
    annonce.classList.add("campagne-depasse--joue");
    annonceFin = performance.now() + 1600;
    h.son();
    dessinerCibles();
  }

  function dessinerCibles(): void {
    const e = course.entree;
    h.cibles.classList.add("campagne-cibles");
    h.cibles.setAttribute("aria-label", t("campagne.cibles.aria"));
    h.cibles.dataset.key = "campagne";
    h.cibles.replaceChildren(
      ...MEDAILLES.map((m) =>
        el(
          "div",
          { classe: ["campagne-cibles__ligne", (avant.has(m) || depasses.includes(m)) && "campagne-cibles__ligne--battue"], attrs: { "data-medaille": m } },
          el("span", { classe: "campagne-cibles__nom" }, pastille(m, true), el("span", { texte: h.nomMedaille(m) })),
          el("span", { classe: "chiffres", texte: h.fTemps(e.medailles[m]) }),
        ),
      ),
    );
  }

  function depart(meilleurMs: number | null): void {
    meilleurAvant = meilleurMs === null ? null : medalFor(meilleurMs, course.entree.medailles);
    avant = gagnees(meilleurAvant);
    depasses = [];
    avancee = 0;
    avanceesFantomes = new Map(MEDAILLES.map((m) => [m, 0]));
    suivis = new Map(MEDAILLES.map((m) => [m, nouveauSuivi()]));
    fantomes.activer(new Set(h.fantomesVoulus() ? MEDAILLES.filter((m) => !avant.has(m)) : []));
    annonce.hidden = true;
    dessinerCibles();
  }

  // Le bouton de la pause : « Fantômes des médailles : oui / non » (réglage gardé).
  const boutonPause = el("button", { classe: ["dj-bouton", "dj-bouton--secondaire"], attrs: { type: "button", id: "pause-medailles" } });
  const majBouton = () => (boutonPause.textContent = t(h.fantomesVoulus() ? "campagne.fantomes.oui" : "campagne.fantomes.non"));
  boutonPause.addEventListener("click", () => {
    h.basculerFantomes();
    majBouton();
    // Le choix vaut tout de suite : les fantômes des médailles pas encore gagnées reviennent (ou partent) sans relancer la course.
    fantomes.activer(new Set(h.fantomesVoulus() ? MEDAILLES.filter((m) => !avant.has(m) && !depasses.includes(m)) : []));
  });
  majBouton();
  if (h.actionsPause) h.actionsPause.insertBefore(boutonPause, h.avant);

  // --- Lot PCG2 : le classement du circuit ---------------------------------------------------------------------------------------------------------------
  /** Le classement des circuits quand un serveur répond (ni adresse d'API, ni démonstration : `null`, la course reste locale). */
  function serveur(): ServeurCampagne | null {
    const o = h.online;
    if (!o.base || o.demo) return null;
    return {
      base: o.base,
      playerId: () => o.playerId,
      name: () => o.name,
      erreur: h.langue.erreur,
      renommer: async (raw) => {
        const name = normalizeName(raw);
        if (!isValidName(name)) return { ok: false, code: "invalid_name" };
        const r = await o.rename(name, { viaSubmit: true }); // le pseudo part avec la course
        if (!r.ok) return { ok: false, code: r.code };
        return { ok: true };
      },
    };
  }
  let panneau: Promise<ReturnType<typeof import("./classementCircuit")["monterPanneau"]>> | null = null;
  /** Le panneau « Classement » (les dix premiers et ta ligne), monté à la première ouverture : le module n'est pas dans le premier chargement. */
  async function ouvrirClassement(srv: ServeurCampagne): Promise<void> {
    panneau ??= import("./classementCircuit").then((m) =>
      m.monterPanneau({
        t,
        fTemps: h.fTemps,
        fEcart: h.fEcart,
        ...h.langue,
        creerCadre: h.creerCadre,
        onLangue: h.onLangue,
        nom: course.nom,
        lire: () => m.lireClassement(srv.base, srv.playerId(), course.nom),
        erreur: srv.erreur,
      }),
    );
    (await panneau).ouvrir();
  }

  /** La place affichée à l'arrivée : « #87 / 4 102 » (les nombres au format de la langue). */
  function dessinerPlace(box: HTMLElement, r: EnvoiCircuit): void {
    box.hidden = false;
    box.replaceChildren(
      el(
        "div",
        { classe: "campagne-place", attrs: { id: "campagne-place", "data-rang": String(r.rank), "data-total": String(r.participants) } },
        el("span", { classe: "campagne-place__legende", texte: t("campagne.place.legende") }),
        el("span", { classe: ["campagne-place__valeur", "chiffres"], texte: t("campagne.place", { rang: h.langue.fNombre(r.rank), total: h.langue.fNombre(r.participants) }) }),
      ),
    );
  }

  /** Envoie la course quand le joueur a un compte (un pseudo) ; sinon le pseudo est demandé. Rien ne casse : hors ligne ou refusé, le temps reste celui de l'appareil. */
  async function classer(box: HTMLElement, srv: ServeurCampagne, replay: string): Promise<void> {
    const note = (texte: string, ton = "") => el("div", { classe: `status ${ton}`.trim(), texte });
    box.hidden = false;
    const envoyer = async (): Promise<void> => {
      box.replaceChildren(note(t("campagne.place.envoi")));
      let r: Reponse<EnvoiCircuit>;
      try {
        const m = await import("./classementCircuit");
        r = await m.envoyerCourse(srv.base, srv.playerId(), course.nom, replay, srv.name());
      } catch {
        r = { ok: false, status: 0, code: "network" };
      }
      if (r.ok) return dessinerPlace(box, r.data);
      if (r.code === "name_taken") return demanderPseudo(r.code);
      if (r.status === 0 || r.status >= 429 || r.code === "timeout") return void box.replaceChildren(note(t("campagne.place.local")));
      box.replaceChildren(note(t("campagne.place.refuse", { detail: srv.erreur(r.code) }), "error"));
    };
    const demanderPseudo = (probleme?: string): void => {
      const champ = el("input", { classe: "champ", attrs: { type: "text", maxlength: "20", autocomplete: "off", id: "campagne-pseudo", "aria-label": t("arrivee.pseudo.placeholder"), placeholder: t("arrivee.pseudo.placeholder") } }) as HTMLInputElement;
      const ok = el("button", { classe: ["dj-bouton", "dj-bouton--track"], attrs: { type: "submit" }, texte: t("campagne.place.pseudo.ok") });
      const erreur = el("div", { classe: "status error", texte: probleme ? srv.erreur(probleme) : "" });
      const form = el("form", { classe: "campagne-pseudo" }, el("p", { classe: "note", texte: t("campagne.place.pseudo") }), champ, ok, erreur);
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        ok.disabled = true;
        const r = await srv.renommer(champ.value);
        if (r.ok) return void envoyer();
        ok.disabled = false;
        erreur.textContent = srv.erreur(r.code);
      });
      box.replaceChildren(form);
    };
    if (srv.name()) await envoyer();
    else demanderPseudo();
  }

  h.onLangue(() => {
    majBouton();
    dessinerCibles();
    if (ouvert) dessiner();
  });

  return {
    course,
    fantomes: fantomes.group,
    ecranOuvert: () => ouvert,
    ouvrirEcran() {
      relire();
      coupeVue = course.place.coupe;
      choisie = course.place;
      dessiner();
      cadre.racine.hidden = false;
      cadre.corps.scrollTop = 0;
      ouvert = true;
      fantomes.cacher();
    },
    fermerEcran() {
      cadre.racine.hidden = true;
      ouvert = false;
    },
    depart,
    image(i) {
      if (!annonce.hidden && performance.now() > annonceFin) annonce.hidden = true;
      if (i.caches || ouvert) return fantomes.cacher();
      fantomes.place(i.pas, i.alpha, i.dt, i.oeil);
      if (!i.enCourse) return;
      // L'avancée du joueur et celle de chaque fantôme : le pas le plus proche sur le tracé du pilote (la même règle pour tous).
      const tr = course.data.trajectoire;
      avancee = avanceeSurPilote(tr, course.data.pas, i.x, i.y, i.z, avancee);
      for (const m of fantomes.actifs()) {
        const q = fantomes.position(m)!;
        const a = avanceeSurPilote(tr, course.data.pas, q.x, q.y, q.z, avanceesFantomes.get(m) ?? 0);
        avanceesFantomes.set(m, a);
        if (suivreDepassement(suivis.get(m)!, avancee, a)) depasser(m);
      }
    },
    arrivee({ zones, ms, ancienMs, compte, rejouer, replay }) {
      zones.partage.hidden = true; // pas de ligne à partager pour la campagne
      const avantCourse = prog;
      relire();
      const e = course.entree;
      const medaille = medalFor(ms, e.medailles);
      // La médaille qui tombe (puis rebondit) et son nom ; sans médaille, ce qu'il manque pour le bronze.
      const disque = el("div", { classe: ["campagne-med", medaille ? `campagne-med--${TYPE[medaille]}` : "campagne-med--aucune"], attrs: { "aria-hidden": "true" } }, el("div", { classe: "campagne-med__ruban" }), el("div", { classe: "campagne-med__disque" }));
      const titreMed = el("p", { classe: "campagne-med__nom", texte: medaille ? (medaille === "author" ? t("campagne.arrivee.diamant") : t("campagne.arrivee.medaille", { medaille: h.nomMedaille(medaille) })) : t("campagne.arrivee.aucune") });
      zones.medaille.replaceChildren(el("div", { classe: "campagne-arrivee__med" }, disque, titreMed));
      const record = compte && (ancienMs === null || ms < ancienMs);
      zones.resultat.append(
        el(
          "div",
          { classe: ["record", "arrivee__badges"] },
          record ? el("span", { classe: ["arrivee__badge", "arrivee__badge--ok", "campagne-record"], texte: ancienMs === null ? t("campagne.arrivee.premier") : t("campagne.arrivee.record") }) : null,
          ancienMs !== null ? el("span", { classe: ["arrivee__ecart", ms <= ancienMs ? "arrivee__ecart--devant" : "arrivee__ecart--derriere"], texte: h.fEcart(ms - ancienMs) }) : null,
          !record && ancienMs !== null ? el("span", { classe: "arrivee__note", texte: t("campagne.arrivee.recordActuel", { temps: h.fTemps(ancienMs) }) }) : null,
        ),
      );
      // La ligne des médailles : les quatre temps, celles gagnées pleines, la suivante à viser soulignée.
      const meilleure = plusHaute(medaille, meilleurAvant);
      const tenues = gagnees(meilleure);
      const visee = MEDAILLES.find((m) => !tenues.has(m)) ?? null;
      zones.resultat.append(
        el(
          "div",
          { classe: "campagne-arrivee__seuils" },
          ...MEDAILLES.map((m) => el("span", { classe: ["campagne-arrivee__seuil", m === visee && "campagne-arrivee__seuil--visee"], attrs: { "data-medaille": m } }, pastille(m, tenues.has(m)), el("span", { classe: "chiffres", texte: h.fTemps(e.medailles[m]) }))),
        ),
      );
      // Ce qui s'ouvre : le circuit suivant, ou la coupe suivante.
      const suivante = placeSuivante(course.place);
      if (compte) {
        if (!suivante) zones.resultat.append(el("p", { classe: "campagne-arrivee__ouvert", texte: t("campagne.arrivee.fin") }));
        else if (circuitOuvert(suivante, prog, false)) {
          zones.resultat.append(el("p", { classe: "campagne-arrivee__ouvert", texte: suivante.coupe !== course.place.coupe ? t("campagne.arrivee.coupeOuverte", { n: suivante.coupe + 1 }) : t("campagne.arrivee.ouvert", { nom: nomDe(suivante) }) }));
        }
      }
      // Lot TCG5 : avec le menu de CrazyGames, les voitures se gagnent ici (`regle.r`) : la voiture que ce circuit débloque, et « Essayer » qui l'équipe.
      const r = regle.r;
      const neuves = r && compte ? r.nouvelles(r.depuis(avantCourse), r.depuis(prog)) : [];
      for (const id of neuves) {
        const essayer = el("button", { classe: ["dj-bouton", "dj-bouton--secondaire"], attrs: { type: "button", id: "campagne-essayer", "data-voiture": id }, texte: t("menu.essayer") });
        essayer.addEventListener("click", () => {
          r!.essayer(id);
          essayer.textContent = t("menu.essayee");
          essayer.disabled = true;
        });
        zones.resultat.append(el("div", { classe: "campagne-arrivee__voiture" }, el("p", { texte: t("menu.nouvelle", { nom: t(`voiture.${id}.nom`) }) }), essayer));
      }
      // Rejouer, Suivant (le circuit d'après, ou la première de la coupe suivante : s'il est ouvert ; lot TCG5 : « Coupe 2 » quand c'est une autre coupe), Menu.
      const ajouter = (o: { texte: string; id: string; principal?: boolean; classe?: string; onClick: () => void }) => {
        const b = el("button", { classe: ["dj-bouton", o.principal ? "dj-bouton--track" : "dj-bouton--secondaire", "dj-bouton--large", !o.principal && "arrivee__secondaire", o.classe], attrs: { type: "button", id: o.id }, texte: o.texte });
        b.addEventListener("click", () => {
          b.blur();
          o.onClick();
        });
        zones.actions.append(b);
        return b;
      };
      // Lot PCG2 : ta place au classement du circuit (course envoyée si tu as un compte) et le bouton « Classement ».
      const srv = serveur();
      if (srv && replay) void classer(zones.classement, srv, replay); // la rediffusion du meilleur temps de l'appareil (le serveur rejoue et garde le meilleur)
      else zones.classement.hidden = true;
      const peutSuivre = !!suivante && circuitOuvert(suivante, prog, h.toutOuvert);
      if (peutSuivre) ajouter({ texte: suivante.coupe !== course.place.coupe ? t("campagne.arrivee.coupeSuivante", { n: suivante.coupe + 1 }) : t("campagne.arrivee.suivant"), id: "campagne-suivant", principal: true, onClick: () => h.aller(nomDe(suivante)) });
      ajouter({ texte: t("campagne.arrivee.rejouer"), id: "campagne-rejouer", principal: !peutSuivre, classe: "restart", onClick: rejouer });
      if (srv) ajouter({ texte: t("campagne.classement"), id: "campagne-classement-bouton", onClick: () => void ouvrirClassement(srv) });
      ajouter({ texte: t("campagne.arrivee.menu"), id: "finish-home", onClick: () => h.aller(null) });
      return medaille;
    },
    titre: () => t("campagne.meta", { circuit: `${course.nom} ${titreCircuit(course.place)}`, theme: h.nomTheme(course.theme) }),
    etat: () => ({
      place: course.nom,
      ecran: ouvert,
      ecart: course.ecart,
      finis: [...prog.keys()],
      ouverts: REGISTRE_CAMPAGNE.coupes.flatMap((c, ci) => c.circuits.map((_, n) => ({ coupe: ci, circuit: n }))).filter((p) => circuitOuvert(p, prog, h.toutOuvert)).map(nomDe),
      fantomes: fantomes.etat(),
      depasses: [...depasses],
      avancee,
      avanceesFantomes: Object.fromEntries(avanceesFantomes),
    }),
  };
}
