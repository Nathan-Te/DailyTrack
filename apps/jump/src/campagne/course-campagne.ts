import { ETOILES_PAR_NIVEAU, nombreEtoiles, type NiveauOuvert } from "@cdj/jump-sim/src/campagne";
import type { JumpMedal, JumpMedals, JumpReplay, Level } from "@cdj/jump-sim";
import { bouton, el, suivreDialogue } from "@cdj/ui";
import type { Object3D } from "three";
import { GhostMesh } from "../actors";
import { echelle, encore, passerAuToucher, pastille } from "../arriveePieces";
import { Ghost, checkpointTimes } from "../ghost";
import { en as TEXTES_EN } from "../catalogue.campagne.en";
import { fr as TEXTES_FR } from "../catalogue.campagne.fr";
import { ajouterTextes, onLangue, t } from "../i18n";
import {
  ORDRE_MEDAILLES,
  accorderEtoiles,
  avecArrivee,
  chargerProgression,
  depasses,
  fantomesMontres,
  garderProgression,
  medailleDeIndice,
  noterArrivee,
  placeId,
  placeSuivante,
  type CleMedaille,
  type PlaceCampagne,
  type Progression,
  type Reperes,
  type StockageCampagne,
  type ResultatEssai,
} from "./campagneLogique";
import { RENOMMES } from "../menu/menuLogique";
import type { ServeurNiveaux } from "./course-campagneClassement";
import "./campagne.css";

// Lot JCG6 — **un niveau de la campagne en partie** (`?campagne=2-4`) : ce que le jeu ajoute à la partie, chargé à la demande (`import()` de `main.ts`, seulement avec cette adresse ; le nom `course-…`
// compte comme « à la demande » dans `mesureJump`). Règles : `docs/jump/campagne-lot-jcg6.md`.
//   - **Les fantômes des médailles** : quatre rediffusions rejouées **par la simulation** (`Ghost` : `ReplayRunner`, au même pas que le joueur, calées sur son chrono) — Diamant (la preuve de l'auteur) puis Or,
//     Argent et Bronze (de vraies parties du joueur fictif, avec leurs fautes et leurs reprises) ; teintés (les couleurs des médailles) et nommés. **Le fantôme d'une médaille déjà gagnée s'efface** (il ne reste que
//     les cibles). **« Dépassé ! »** quand on franchit un point de passage (ou l'arrivée) avant lui. Le choix « fantôme » de la partie (touche G, bouton) les montre ou les coupe, et c'est gardé avec la progression.
//   - **La progression** (`campagneLogique.ts`) : gardée sur l'appareil sous `jump:campagne` ; **ni journée, ni cumul, ni série**. Lot PJ1 : l'arrivée **envoie la partie au serveur** quand il y en a un (le classement de chaque
//     niveau : `course-campagneClassement.ts`, chargé à la demande), affiche ta place (« #87 / 4 102 ») et propose « Leaderboard » ; hors ligne, rien ne casse.
//   - **L'arrivée** : la médaille, « Nouveau record ! », « Recommencer », « Suivant » et « Menu » ; jamais Échap.

export const TEXTES_CAMPAGNE = { fr: TEXTES_FR, en: TEXTES_EN };
ajouterTextes(TEXTES_CAMPAGNE);
ajouterTextes(RENOMMES); // la pause et l'arrivée disent « Menu » (le menu principal est là : Du Jour en recette, CrazyGames), comme le tutoriel
// dès le chargement du module : le titre et l'arrivée les lisent à leur montage

/** Les couleurs des fantômes : celles des médailles du socle (`--dj-diamant`, `--dj-or`, `--dj-argent`, `--dj-bronze` : `packages/ui/src/jetons.css`), en nombre pour les matériaux de la scène. */
export const COULEUR_FANTOME: Record<CleMedaille, number> = { author: 0x4fc3dc, gold: 0xd9a21b, silver: 0xa7a9ac, bronze: 0xc07a42 };
const CLE_CSS: Record<CleMedaille, string> = { author: "diamant", gold: "or", silver: "argent", bronze: "bronze" };

/** Ce que le jeu prête au module. */
export interface HoteCampagne {
  place: PlaceCampagne;
  ouvert: NiveauOuvert;
  /** Le stockage de la progression (`jump:campagne`), ou `null` (rien n'est gardé : la campagne se joue quand même). */
  store: StockageCampagne | null;
  /** Le monde de la scène (les fantômes y sont posés), ou `null` sans WebGL. */
  monde: Object3D | null;
  /** `?debug&ouverte`. */
  toutOuvert: boolean;
  /** Le chrono (pas) écrit comme dans le jeu (`1:02,350`). */
  temps: (ticks: number) => string;
  /** Dessine un fantôme : la pose interpolée, ou l'anneau de sa mort (`drawGhost` de `main.ts`). */
  dessiner: (mesh: GhostMesh, ghost: Ghost | null, visible: boolean, alpha: number) => void;
  recommencer: () => void;
  /** Un autre niveau de la campagne (« Suivant »). */
  aller: (place: PlaceCampagne) => void;
  /** Le menu, sur le panneau de la campagne. */
  versMenu: () => void;
  /** Le « ding » d'une cible dépassée. */
  ding: () => void;
  /** Le son de la médaille gagnée. */
  medaille: (m: JumpMedal) => void;
  /** Le niveau écoute : les fantômes se montrent seulement alors (pas de fantôme sur une pause ni pendant l'arrivée). */
  actif: () => boolean;
  /** Lot PJ1 : le serveur du classement du niveau (adresse de l'API et identité), ou `null` (ni serveur ni démonstration : la campagne reste locale, rien n'est envoyé). */
  serveur: ServeurNiveaux | null;
  /** Lot JCG7 : à l'arrivée, le jeu pose dans cette zone la carte d'un objet du look gagné (rien sinon). */
  objetsGagnes?: (zone: HTMLElement) => void;
  /** Lot JCG9 : les effets animés sont permis (faux avec « Réduire les effets » ou `?fx=off` : les étoiles de l'arrivée s'allument sans tomber). Absent : permis. */
  animer?: () => boolean;
  /** Lot JCG9 : le son d'une étoile qui tombe à l'écran d'arrivée (`rang` 1 à 3 : le carillon monte). Absent : muet. */
  sonEtoile?: (rang: number) => void;
}

interface Cible {
  cle: CleMedaille;
  ticks: number;
  ghost: Ghost;
  mesh: GhostMesh | null;
  reperes: Reperes;
  ligne: HTMLElement;
  /** Vrai quand la médaille est déjà gagnée : le fantôme n'est pas montré et la ligne est barrée. */
  gagnee: boolean;
}

export interface ControleCampagne {
  readonly progression: Progression;
  voulus: boolean;
  /** Le chrono du joueur a avancé (chaque pas) : cale les fantômes. Lot JCG9 : `etoiles` = les étoiles prises dans l'essai (masque 0 à 7), pour les trois places du compteur de la partie. */
  sync(time: number, etoiles?: number): void;
  /** Un nouvel essai : les fantômes repartent, les cibles se rouvrent (celles des médailles pas encore gagnées). */
  recommencer(): void;
  /** Un point de passage franchi. */
  pointDePassage(index: number, time: number): void;
  /** L'arrivée : garde le résultat (progression, médaille) et le rend ; l'écran se montre ensuite (`montrer`), après les sensations. */
  arrivee(time: number, morts: number, replay?: string | null, etoiles?: number): ResultatEssai;
  /** Montre l'écran d'arrivée (la médaille sonne). */
  montrer(): void;
  /** Chaque image : pose les fantômes. */
  dessiner(alpha: number): void;
  /**
   * Lot JCG10 : ce que la caméra doit montrer pour qu'on voie où l'on va retomber : le trajet de la preuve de l'auteur sur la seconde et demie qui vient (`vueRoute`), ou `null` s'il tient dans l'image normale (ou si le
   * joueur est parti loin du trajet). `depart` : le personnage vient d'être posé (départ, reprise) : on cherche sa place sur tout le trajet.
   */
  masquer(): void;
  /** `?debug` : l'état lu par les tests. */
  etat(): {
    fantomes: { cle: CleMedaille; ticks: number; tick: number; montre: boolean; gagnee: boolean; depasse: boolean }[];
    arrivee: boolean;
    meilleure: number | null;
    record: number | null;
    /** Lot JCG9 : les étoiles du niveau : celles prises dans l'essai en cours (masque), celles acquises (masque) et celles que la dernière arrivée a ajoutées (masque). */
    etoiles: { niveau: number; essai: number; acquises: number; nouvelles: number };
  };
}

/** Le texte « Fantôme Or » d'une médaille. */
const nomFantome = (c: CleMedaille): string => t(`campagne.fantome.${c}`);
const nomMedaille = (c: CleMedaille): string => t(`campagne.med.${c}`);

export function monterCampagne(h: HoteCampagne): ControleCampagne {
  const { place, ouvert } = h;
  const niveau = ouvert.niveau;
  const level: Level = niveau.level;
  const id = placeId(place);
  const progression = chargerProgression(h.store);
  const suivante = placeSuivante(place);
  const meilleureIndice = (): number | null => {
    const r = progression.niveaux[id];
    return r ? r.m : null;
  };

  // ——— Le titre du niveau (en haut, au centre) ———
  const titre = el("div", { classe: "campagne-titre plaque", attrs: { id: "campagne-titre" } });
  const monde = place.monde + 1;
  const poserTitre = () => {
    titre.textContent = t("campagne.niveau.titre", { monde, nomMonde: t(`campagne.monde.${monde}`), id, nom: t(`campagne.niveau.${id}`) });
  };
  poserTitre();

  // ——— Lot JCG9 : le compteur d'étoiles de la partie (en haut à gauche) : trois places « ☆☆☆ » qui se remplissent « ★ » quand l'étoile est prise (seulement pour un niveau qui en a) ———
  const bitEtoile = (k: number): number => 1 << (level.stars[k]!.id - 1);
  const hud = level.stars.length > 0 ? el("div", { classe: "campagne-etoiles", attrs: { id: "campagne-etoiles", role: "img" } }) : null;
  const puces = level.stars.map((_, k) => el("span", { classe: "campagne-etoiles__etoile", texte: "☆", attrs: { "data-prise": "0", "data-etoile": String(k + 1) } }));
  hud?.append(...puces);
  let masqueEssai = 0;
  function poserHud(masque: number): void {
    if (!hud) return;
    const avant = masqueEssai;
    masqueEssai = masque;
    puces.forEach((p, k) => {
      const prise = (masque & bitEtoile(k)) !== 0;
      p.textContent = prise ? "★" : "☆";
      p.setAttribute("data-prise", prise ? "1" : "0");
      if (prise && (avant & bitEtoile(k)) === 0) {
        p.classList.remove("campagne-etoiles__etoile--vient");
        void p.offsetWidth; // relance l'animation d'une étoile à l'autre
        if (h.animer?.() ?? true) p.classList.add("campagne-etoiles__etoile--vient");
      }
    });
    hud.setAttribute("aria-label", t("campagne.etoile.hud.aria", { n: nombreEtoiles(masque), max: ETOILES_PAR_NIVEAU }));
  }
  poserHud(0);

  // ——— Les cibles (en haut à droite) : une ligne par fantôme, barrée quand il est dépassé ou la médaille gagnée ———
  const liste = el("ul", { classe: "campagne-cibles plaque", attrs: { id: "campagne-cibles", "aria-label": t("campagne.cibles.aria") } });
  const banniere = el("div", { classe: "campagne-depasse", attrs: { id: "campagne-depasse", role: "status", "aria-live": "polite" } });

  const cibles: Cible[] = ORDRE_MEDAILLES.map((cle) => {
    const f = ouvert.fantomes.find((x) => x.medaille === cle)!;
    const replay: JumpReplay = f.replay;
    const ghost = new Ghost(level, replay);
    const mesh = h.monde ? new GhostMesh(h.monde, COULEUR_FANTOME[cle]) : null;
    const ligne = el("li", { classe: ["campagne-cible", `campagne-cible--${CLE_CSS[cle]}`], attrs: { "data-medaille": cle } });
    return { cle, ticks: f.ticks, ghost, mesh, reperes: avecArrivee(checkpointTimes(level, replay), f.ticks), ligne, gagnee: false };
  });
  liste.append(...cibles.map((c) => c.ligne));

  const dejaDepasses = new Set<CleMedaille>();
  let voulus = progression.fantomes;
  let montrerArrivee = false;
  let dernierEssai: ResultatEssai | null = null;

  /** Les cibles à battre : celles des médailles que le meilleur temps du niveau ne vaut pas encore. */
  function rafraichir(): void {
    const aMontrer = new Set(fantomesMontres(meilleureIndice()));
    for (const c of cibles) {
      c.gagnee = !aMontrer.has(c.cle);
      c.mesh?.setLabel(c.gagnee ? null : nomFantome(c.cle), COULEUR_FANTOME[c.cle]);
    }
    ecrireCibles();
  }
  function ecrireCibles(): void {
    for (const c of cibles) {
      c.ligne.textContent = `${nomMedaille(c.cle)} ${h.temps(c.ticks)}`;
      c.ligne.setAttribute("data-etat", c.gagnee ? "gagnee" : dejaDepasses.has(c.cle) ? "depasse" : "a-battre");
    }
    // Lot UI2-J : une seule cible à l'écran, la prochaine médaille qui reste à aller chercher (la plus facile d'abord).
    const visee = [...cibles].reverse().find((c) => !c.gagnee && !dejaDepasses.has(c.cle));
    for (const c of cibles) c.ligne.classList.toggle("campagne-cible--visee", c === visee);
  }

  let minuterieBanniere = 0;
  function annoncer(cles: CleMedaille[]): void {
    for (const k of cles) dejaDepasses.add(k);
    ecrireCibles();
    const k = cles[cles.length - 1]!;
    banniere.textContent = t("campagne.depasse");
    banniere.setAttribute("data-medaille", k);
    banniere.setAttribute("aria-label", t("campagne.depasse.aria", { nom: nomMedaille(k) }));
    banniere.classList.remove("campagne-depasse--vue");
    void banniere.offsetWidth; // relance l'animation d'un dépassement à l'autre
    banniere.classList.add("campagne-depasse--vue");
    window.clearTimeout(minuterieBanniere);
    minuterieBanniere = window.setTimeout(() => banniere.classList.remove("campagne-depasse--vue"), 1400);
    h.ding();
  }

  // ——— L'arrivée ———
  const racine = el("div", { classe: "campagne-arrivee", attrs: { id: "campagne-arrivee", hidden: true } });
  const carte = el("section", { classe: "campagne-arrivee__carte doux-panneau", attrs: { role: "dialog", "aria-modal": "true" } });
  racine.append(carte);
  let principal: HTMLElement | null = null;
  /** Lot JCG9 : l'animation de chute des étoiles nouvelles n'est jouée qu'une fois par arrivée (un changement de langue, ou la réponse du serveur, redessine la carte sans la rejouer). */
  let chuteJouee = false;
  let minuteriesEtoiles: number[] = [];
  const arreterEtoiles = (): void => {
    for (const m of minuteriesEtoiles) window.clearTimeout(m);
    minuteriesEtoiles = [];
  };
  /** Durée d'une chute (ms) et pause entre deux étoiles qui tombent : les mêmes que `campagne.css`. */
  const CHUTE_MS = 520;
  const ENTRE_MS = 480;
  /** Lot JCG9 : les trois étoiles de l'arrivée et leur compteur « 2 / 3 » : chaque étoile **nouvelle** tombe à son tour (éclat, carillon qui monte), celles déjà acquises sont allumées, les autres vides ; avec « Réduire les effets », rien ne tombe. */
  function rangeeEtoiles(r: ResultatEssai): HTMLElement | null {
    if (level.stars.length === 0) return null;
    const anime = !chuteJouee && (h.animer?.() ?? true);
    const acquises = r.etoilesAcquises;
    const rangee = el("div", { classe: "campagne-arrivee__etoiles", attrs: { id: "campagne-arrivee-etoiles", role: "img", "aria-label": t("campagne.etoile.arrivee.aria", { n: nombreEtoiles(acquises), max: ETOILES_PAR_NIVEAU }) } });
    let rang = 0;
    const nouvelles: number[] = [];
    level.stars.forEach((_, k) => {
      const bit = bitEtoile(k);
      const etat = r.etoilesNouvelles & bit ? "nouvelle" : acquises & bit ? "acquise" : "vide";
      const e = el("span", { classe: ["campagne-arrivee__etoile", `campagne-arrivee__etoile--${etat}`], texte: etat === "vide" ? "☆" : "★", attrs: { "data-etat": etat, "data-etoile": String(k + 1) } });
      if (etat === "nouvelle") {
        const j = rang++;
        nouvelles.push(j);
        if (anime) {
          e.classList.add("campagne-arrivee__etoile--tombe");
          e.style.animationDelay = `${j * ENTRE_MS}ms`;
          // L'éclat et le son à l'impact, pas au départ de la chute.
          minuteriesEtoiles.push(
            window.setTimeout(() => {
              e.classList.add("campagne-arrivee__etoile--eclat");
              h.sonEtoile?.(Math.min(3, j + 1));
            }, j * ENTRE_MS + CHUTE_MS),
          );
        }
      }
      rangee.append(e);
    });
    // Sans chute (effets réduits, ou la carte redessinée), un seul carillon : celui de la dernière étoile allumée, à l'ouverture.
    if (!anime && !chuteJouee && nouvelles.length > 0) h.sonEtoile?.(Math.min(3, nouvelles.length));
    chuteJouee = true;
    return el("div", { classe: "campagne-arrivee__etoiles-bloc" }, rangee, el("p", { classe: "campagne-arrivee__etoiles-compte", texte: t("campagne.etoile.compteur", { n: nombreEtoiles(acquises), max: ETOILES_PAR_NIVEAU }), attrs: { "data-ligne": "etoiles" } }));
  }
  function dessinerArrivee(): void {
    const r = dernierEssai;
    if (!r) return;
    const fin = suivante === null;
    const m = medailleDeIndice(r.medaille);
    const ligne = (cle: string, texte: string, classe?: string) => el("span", { classe: ["doux-puce", classe], texte, attrs: { "data-ligne": cle } });
    const temps = dernierTemps ?? 0;
    const titreFin = fin ? t("campagne.arrivee.fin") : t("campagne.arrivee.titre");
    // Lot UI2-J : la médaille et le temps d'abord ; le reste en étiquettes, puis l'écart à la prochaine médaille, l'échelle des quatre et les étoiles.
    const tete = el(
      "div",
      { classe: "arrivee__medaille", attrs: { id: "campagne-arrivee-medaille", "data-medal": m ?? "" } },
      el("span", { classe: "arrivee__pastille" }, pastille(m)),
      el(
        "div",
        { classe: "arrivee__resultat" },
        el("p", { classe: "arrivee__temps", texte: h.temps(temps), attrs: { id: "campagne-arrivee-temps" } }),
        el("h2", { classe: "arrivee__medaille-texte", texte: titreFin }),
      ),
    );
    const puces: HTMLElement[] = [];
    if (r.record) puces.push(ligne("record", t("campagne.arrivee.record"), "doux-puce--forte"));
    if (r.nouvelleMedaille && m) puces.push(ligne("nouvelle", t("campagne.arrivee.nouvelle", { nom: nomMedaille(m) })));
    const nouvelles = nombreEtoiles(r.etoilesNouvelles);
    if (nouvelles > 0 && level.stars.length > 0) puces.push(ligne("etoilesNouvelles", nouvelles === 1 ? t("campagne.etoile.nouvelle") : t("campagne.etoile.nouvelles", { n: nouvelles })));
    puces.push(ligne("morts", dernieresMorts === 0 ? t("campagne.arrivee.sansFaute") : t("campagne.arrivee.morts", { n: dernieresMorts })));
    if (suivante && suivante.monde !== place.monde) puces.push(ligne("monde", t("campagne.arrivee.mondeOuvert", { n: suivante.monde + 1, nom: t(`campagne.monde.${suivante.monde + 1}`) }), "doux-puce--longue"));
    const manque = encore(temps, niveau.medals);
    const etoiles = rangeeEtoiles(r);
    const lignes: HTMLElement[] = [
      el("p", { classe: "doux-legende", texte: t("campagne.niveau.titre", { monde, nomMonde: t(`campagne.monde.${monde}`), id, nom: t(`campagne.niveau.${id}`) }) }),
      tete,
      el("div", { classe: "doux-puces arrivee__puces" }, ...puces),
      ...(manque ? [el("p", { classe: "arrivee__prochaine", texte: manque })] : []),
      el("div", { classe: "arrivee__echelle" }, echelle(niveau.medals, progression.niveaux[id]?.t ?? temps)),
      ...(etoiles ? [etoiles] : []),
    ];
    principal = bouton({ texte: suivante ? `${t("campagne.arrivee.next")} ${placeId(suivante)}` : t("campagne.arrivee.menu"), variante: "jump", pleineLargeur: true, onClick: () => (suivante ? h.aller(suivante) : h.versMenu()) });
    principal.id = "campagne-next";
    const retry = bouton({ texte: t("campagne.arrivee.retry"), variante: "secondaire", pleineLargeur: true, onClick: () => h.recommencer() });
    retry.id = "campagne-retry";
    const rangee = el("div", { classe: "arrivee__rangee" }, retry);
    const actions = el("div", { classe: "campagne-arrivee__actions" }, principal, rangee);
    if (!fin) {
      const menu = bouton({ texte: t("campagne.arrivee.menu"), variante: "secondaire", pleineLargeur: true, onClick: () => h.versMenu() });
      menu.id = "campagne-menu";
      menu.classList.add("doux-bouton--plat");
      rangee.append(menu);
    }
    if (h.serveur) {
      const srv = h.serveur;
      const classement = bouton({ texte: t("campagne.classement"), variante: "secondaire", pleineLargeur: true, onClick: () => void ouvrirClassement(srv) });
      classement.id = "campagne-classement-bouton";
      rangee.append(classement);
    }
    carte.setAttribute("aria-label", titreFin);
    carte.replaceChildren(...lignes, zoneLook, zonePlace, actions);
  }
  let dernierTemps: number | null = null;
  let dernieresMorts = 0;
  /** Lot PJ1 : la place au classement du niveau, dans la carte d'arrivée (le même élément d'un dessin à l'autre : l'envoi écrit dedans). */
  const zonePlace = el("div", { classe: "campagne-arrivee__place", attrs: { id: "campagne-arrivee-place", "aria-live": "polite", hidden: true } });
  let dernierReplay: string | null = null;
  /** Lot JCG7 : la carte d'un objet du look gagné (le même élément d'un dessin à l'autre). */
  const zoneLook = el("div", { classe: "campagne-arrivee__look", attrs: { id: "campagne-arrivee-look" } });
  let panneauClassement: Promise<ReturnType<typeof import("./course-campagneClassement")["monterClassement"]>> | null = null;
  /** Le panneau « Leaderboard » du niveau (les dix premiers, ta ligne, le podium), monté à la première ouverture. */
  async function ouvrirClassement(srv: ServeurNiveaux): Promise<void> {
    panneauClassement ??= import("./course-campagneClassement").then((m) =>
      m.monterClassement({ niveau: () => id, nom: () => `${id} ${t(`campagne.niveau.${id}`)}`, lire: () => m.lireClassement(srv.base, srv.playerId(), id) }),
    );
    (await panneauClassement).ouvrir();
  }

  /** Lot JCG9 : le serveur a rejoué la partie : ses étoiles font foi (jamais moins que l'appareil) ; une étoile de plus qu'il accorde s'allume, sans chute. */
  function surReponse(r: { acquises?: number }): void {
    if (level.stars.length === 0 || !dernierEssai) return;
    const ajout = accorderEtoiles(progression, place, r.acquises);
    if (ajout === 0) return;
    garderProgression(h.store, progression);
    dernierEssai = { ...dernierEssai, etoilesAcquises: dernierEssai.etoilesAcquises | ajout, etoilesNouvelles: dernierEssai.etoilesNouvelles | ajout };
    if (montrerArrivee) {
      const avait = principal !== null && document.activeElement === principal;
      dessinerArrivee();
      (avait ? principal : null)?.focus({ preventScroll: true });
    }
  }

  // « Un toucher passe tout » : les étoiles qui restent à tomber se posent d'un coup (un seul carillon), la pastille aussi ; le bouton touché agit.
  passerAuToucher(racine, () => {
    const attendues = minuteriesEtoiles.length;
    if (attendues === 0) return;
    arreterEtoiles();
    const tombantes = [...carte.querySelectorAll<HTMLElement>(".campagne-arrivee__etoile--tombe")];
    const enAttente = tombantes.some((e) => !e.classList.contains("campagne-arrivee__etoile--eclat"));
    for (const e of tombantes) e.classList.remove("campagne-arrivee__etoile--tombe");
    if (enAttente) h.sonEtoile?.(Math.min(3, attendues));
  });
  // Lot UI2-J : les étoiles dans la bande du chrono, la cible à gauche des morts : rien de plus sous le haut de l'écran.
  if (hud) document.getElementById("chrono")?.append(hud);
  document.getElementById("morts")?.before(liste);
  document.body.append(titre, banniere, racine);
  suivreDialogue(racine, { focusInitial: () => principal });
  rafraichir();
  onLangue(() => {
    poserTitre();
    poserHud(masqueEssai);
    liste.setAttribute("aria-label", t("campagne.cibles.aria"));
    rafraichir();
    if (montrerArrivee) {
      const avait = principal !== null && document.activeElement === principal;
      dessinerArrivee();
      (avait ? principal : null)?.focus({ preventScroll: true });
    }
  });

  return {
    progression,
    get voulus() {
      return voulus;
    },
    set voulus(v: boolean) {
      voulus = v;
      progression.fantomes = v;
      garderProgression(h.store, progression);
      if (!v) for (const c of cibles) c.mesh?.hide();
    },
    sync(time, etoiles = 0) {
      for (const c of cibles) c.ghost.sync(time);
      if (etoiles !== masqueEssai) poserHud(etoiles);
    },
    recommencer() {
      dejaDepasses.clear();
      arreterEtoiles();
      chuteJouee = false;
      poserHud(0);
      montrerArrivee = false;
      racine.hidden = true;
      banniere.classList.remove("campagne-depasse--vue");
      for (const c of cibles) c.ghost.sync(0);
      rafraichir();
    },
    pointDePassage(index, time) {
      const r: Partial<Record<CleMedaille, Reperes>> = {};
      for (const c of cibles) if (!c.gagnee) r[c.cle] = c.reperes;
      const nouveaux = depasses(r, dejaDepasses, index, time);
      if (nouveaux.length > 0) annoncer(nouveaux);
    },
    arrivee(time, morts, replay = null, etoiles = 0) {
      // Les cibles encore à battre : l'arrivée compte comme un dernier point de passage (sans bannière : l'écran d'arrivée la remplace).
      const r: Partial<Record<CleMedaille, Reperes>> = {};
      for (const c of cibles) if (!c.gagnee) r[c.cle] = c.reperes;
      for (const k of depasses(r, dejaDepasses, level.checkpoints.length, time)) dejaDepasses.add(k);
      const medals: JumpMedals = niveau.medals;
      const res = noterArrivee(progression, place, time, morts, medals, level.stars.length > 0 ? etoiles : 0);
      garderProgression(h.store, progression);
      dernierEssai = res;
      dernierTemps = time;
      dernieresMorts = morts;
      dernierReplay = replay;
      arreterEtoiles();
      chuteJouee = false;
      zonePlace.hidden = true;
      zonePlace.replaceChildren();
      ecrireCibles();
      return res;
    },
    montrer() {
      if (!dernierEssai) return;
      const m = medailleDeIndice(dernierEssai.medaille);
      if (m) h.medaille(m);
      zoneLook.replaceChildren();
      dessinerArrivee();
      montrerArrivee = true;
      racine.classList.remove("arrivee--vue");
      racine.hidden = false;
      principal?.focus({ preventScroll: true });
      h.objetsGagnes?.(zoneLook);
      // Lot PJ1 : la partie part au serveur (qui la rejoue) quand le joueur a un compte ; le module du classement ne se charge que s'il y a un serveur et une partie à envoyer.
      const srv = h.serveur;
      const code = dernierReplay;
      if (srv && code) void import("./course-campagneClassement").then((c) => c.classerPartie(zonePlace, srv, id, code, surReponse)).catch(() => zonePlace.replaceChildren());
    },
    dessiner(alpha) {
      const visible = voulus && h.actif();
      for (const c of cibles) if (c.mesh) h.dessiner(c.mesh, c.ghost, visible && !c.gagnee, alpha);
    },
    masquer() {
      arreterEtoiles();
      for (const c of cibles) c.mesh?.hide();
    },
    etat: () => ({
      fantomes: cibles.map((c) => ({ cle: c.cle, ticks: c.ticks, tick: c.ghost.tick, montre: voulus && !c.gagnee, gagnee: c.gagnee, depasse: dejaDepasses.has(c.cle) })),
      arrivee: montrerArrivee,
      meilleure: meilleureIndice(),
      record: progression.niveaux[id]?.t ?? null,
      etoiles: { niveau: level.stars.length, essai: masqueEssai, acquises: progression.niveaux[id]?.e ?? 0, nouvelles: dernierEssai?.etoilesNouvelles ?? 0 },
    }),
  };
}

