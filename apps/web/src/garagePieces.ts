// Lots TCG11b et TCG11c — **la personnalisation dans le Garage** (chaque choix se voit aussitôt sur la voiture choisie, qui tourne). Une section, qui reçoit de `garage.ts` la couleur (onglet « Peinture »), le motif et sa teinte (onglet « Livrées ») : le compteur
// « 34 / 80 gagnées », « Au hasard », trois configurations gardées, neuf onglets (Peinture, Livrées, Décor, Jantes, Kits, Flammes, Plaque, Traînée, Klaxon), leurs choix, le détail de celui qu'on
// regarde (sa condition et ta progression, avec « Ou : la campagne » comme les voitures de PDJ1), et un bouton « Turbo » qui allume les flammes sur la voiture. **Rien ne s'achète** : tout se gagne
// en jouant ; une pièce verrouillée se regarde, elle ne s'équipe pas. Les règles sont dans `@cdj/sim` (`pieces.ts`, `piecesCampagne.ts`), le serveur les vérifie. Chargé **à la demande** par
// `garage.ts` (jamais au premier chargement), seulement quand le parcours est actif (`GarageHost.pieces`).
import {
  DEBLOCAGES_PIECES,
  DEBLOCAGES_PIECES_CAMPAGNE,
  EMPLACEMENTS_PIECES,
  PIECES,
  PIECES_PAR_DEFAUT,
  TOTAL_PIECES,
  avancementPiece,
  avancementPieceCampagne,
  clePiece,
  estDeDepart,
  pieceDeCle,
  piecesDuJour,
  type CategoriePiece,
  type PiecesEquipees,
  type ProgresGarage,
} from "@cdj/sim";
import type { el as El } from "@cdj/ui";
import type { Parametres } from "@cdj/ui";
import { FLAMMES, FUMEES, NEONS, PLAQUES, dessinerAutocollant, jantesApercu } from "./voiture/piecesAspect";
import { PALETTE } from "./voiture/livree";
import { regle, voitureChoisie } from "./voiture/choix";
import { compatibiliteDe, hexPeinture, lisereDe, secondeAuto, teintesAuto, type Compatibilite } from "./voiture/persoDonnees";
import { en as textesEn } from "./catalogue.base.pieces.en";
import { fr as textesFr } from "./catalogue.base.pieces.fr";
import { NB_CONFIGURATIONS, auHasard, champDe, configurations, equiperPieces, garderConfiguration, marquerPiecesVues, noterPiecesGagnees, piecesEquipees, piecesGagnees, reprendreConfiguration } from "./voiture/piecesChoix";

export interface HotePieces {
  el: typeof El;
  t(cle: string, params?: Parametres): string;
  icone(nom: string, traces: readonly string[], taille?: number): SVGSVGElement;
  /** La progression de Du Jour lue du serveur (`null` : hors connexion, on ne l'invente pas). */
  progres(): ProgresGarage | null;
  /** Une pièce vient d'être équipée (ou le numéro, ou une configuration reprise) : enregistré localement, à envoyer, la voiture repeinte. */
  equipe(): void;
  /** Redessine le Garage (le focus y est gardé). */
  redessiner(): void;
  /** Tourne la caméra vers ce qu'on choisit (et la monte pour voir le dessus). */
  orienter(lacet: number, hauteur?: number): void;
  /** Le turbo est montré sur la voiture à l'arrêt (flammes, et la traînée comme en roulant) ; `superTurbo` : la forme à part du super turbo (lot TCG11d). */
  turbo(on: boolean, superTurbo?: boolean): void;
  /** Lot TCG11d : la fumée de pneus est montrée au dérapage (bouton « Drift »). */
  drift(on: boolean): void;
  /** Lot TCG11d : l'effet d'arrivée choisi joue une fois, sur la voiture (`id` : `confettis`, `feu`, `eclair`…). */
  arrivee(id: string): void;
  /** L'aperçu d'une pièce pas encore gagnée : la voiture la porte le temps du regard, rien n'est enregistré ni envoyé (`null` : fin de l'aperçu). */
  essayer(pieces: PiecesEquipees | null): void;
  /** Le niveau sonore du jeu (volume général × effets) pour « Écouter ». */
  volume(): number;
}

const ICONES = {
  cadenas: ["M6 11h12v10H6z", "M8.5 11V8a3.5 3.5 0 0 1 7 0v3"],
  coche: ["M5 12.5 10 17l9-10"],
  klaxon: ["M4 9h4l5-4v14l-5-4H4z", "M16 8.5a5 5 0 0 1 0 7", "M18.5 6a8.5 8.5 0 0 1 0 12"],
  flamme: ["M12 3c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-6 1-10z"],
  derapage: ["M4 17c3-4 5 2 8-2s5 1 8-3", "M5 20h4", "M11 20h6"],
};

type Champ = keyof typeof EMPLACEMENTS_PIECES;
type Emplacement = "stickerP" | "stickerM" | "stickerC" | "stickerT" | "stickerA";

const GROUPES = ["peinture", "livree", "sticker", "jantes", "kit", "flammes", "neon", "trainee", "fumee", "plaque", "klaxon", "arrivee"] as const;
type Groupe = (typeof GROUPES)[number];

/** Les champs de chaque onglet ; « Décor » montre l'emplacement choisi des autocollants (`stickerP` y tient leur place). */
const CHAMPS: Readonly<Record<Groupe, readonly Champ[]>> = {
  peinture: ["peinture", "finition", "deuxTons", "couleur2"],
  livree: ["livree", "teinte1", "teinte2"],
  sticker: ["stickerP", "autocollantTaille", "numeroZone", "numeroTaille", "police"],
  jantes: ["roue", "jantes", "janteFini"],
  kit: ["aileron", "lame", "jupes", "capot", "echappement"],
  flammes: ["flammes", "flammeStyle"],
  neon: ["neon", "neonMode"],
  trainee: ["trainee"],
  fumee: ["fumee"],
  plaque: ["plaque"],
  klaxon: ["klaxon"],
  arrivee: ["arrivee"],
};

const EMPLACEMENTS: readonly (readonly [Emplacement, string])[] = [["stickerP", "portiere"], ["stickerM", "malle"], ["stickerC", "capot"], ["stickerT", "toit"], ["stickerA", "aileron"]];

/** L'état de la section (gardé d'une ouverture à l'autre du Garage). */
const etat: { groupe: Groupe; vue: { champ: Champ; id: string } | null; emplacement: Emplacement; turbo: 0 | 1 | 2; drift: boolean; gardee: number | null } = { groupe: "peinture", vue: null, emplacement: "stickerP", turbo: 0, drift: false, gardee: null };

const hex = (n: number) => `#${n.toString(16).padStart(6, "0")}`;
const NUMERO_MAX = 99;

/** Les couleurs de l'onglet « Peinture » en plus des huit de la voiture, qui viennent d'abord (`CommandesVoiture`) : la pièce « couleur de la voiture » n'y a plus de pastille. */
const COULEURS_GARAGE = PIECES.peinture.filter((id) => id !== "voiture" && !PALETTE.some((c) => c.id === id));
/** Les grandes livrées ; « aucune » n'a pas de case : on la quitte en choisissant un motif. */
const GRANDES_LIVREES = PIECES.livree.filter((id) => id !== "aucune");

/** La couleur, le motif et sa teinte, construits par `garage.ts` et rangés dans les onglets « Peinture » et « Livrées ». */
export interface CommandesVoiture {
  titreCouleurs: HTMLElement;
  couleurs: readonly HTMLElement[];
  motifs: readonly HTMLElement[];
}
const COULEURS: ReadonlySet<Champ> = new Set<Champ>(["peinture", "couleur2", "teinte1", "teinte2"]);

const lacets = { dos: Math.PI + 0.4, flanc: Math.PI / 2 + 0.25, face: 0.75 };
/** Où la caméra regarde pour ce choix : (lacet, hauteur). */
function vueDe(champ: Champ, id?: string): readonly [number, number?] {
  if (champ === "flammes" || champ === "flammeStyle" || champ === "fumee" || champ === "plaque" || champ === "trainee" || champ === "echappement" || champ === "stickerM") return [lacets.dos];
  if (champ === "neon" || champ === "neonMode") return [lacets.flanc + 0.5, 0.55];
  if (champ === "aileron") return [Math.PI - 0.75, 0.4];
  if (champ === "stickerP" || champ === "roue" || champ === "jantes" || champ === "janteFini" || champ === "jupes") return [lacets.flanc, 0.18];
  if (champ === "lame" || champ === "capot") return [0.5, 0.35];
  if (champ === "stickerC") return [0.35, 0.65];
  if (champ === "stickerT") return [lacets.flanc, 0.85];
  if (champ === "stickerA") return [Math.PI + 0.25, 0.6];
  if (champ === "numeroZone" || champ === "numeroTaille" || champ === "police") {
    const zone = champ === "numeroZone" && id ? id : piecesEquipees().numeroZone;
    return zone === "portieres" ? [lacets.flanc, 0.18] : zone === "capot" ? [0.35, 0.65] : zone === "toit" ? [lacets.flanc, 0.85] : zone === "aileron" ? [Math.PI + 0.25, 0.6] : [lacets.dos];
  }
  return [lacets.face, 0.35];
}

/** Le Garage se ferme : le turbo montré s'éteint et les pièces gagnées sont « vues » (la pastille « Nouveau » s'éteint). */
export function reinitialiser(h?: Pick<HotePieces, "turbo" | "essayer" | "drift">): void {
  etat.turbo = 0;
  etat.drift = false;
  h?.drift(false);
  etat.gardee = null;
  h?.turbo(false);
  h?.essayer(null);
  marquerPiecesVues([...piecesGagnees()]);
}

/** Ce que le Garage dit de la voiture et des pièces : le serveur a recalculé les pièces gagnées ; la démonstration (`?api=demo`) les tire de son joueur fictif. */
export function noterStatut(s: { pieces?: { gagnees: string[] }; progres: ProgresGarage }, demo: boolean): void {
  if (s.pieces) noterPiecesGagnees(s.pieces.gagnees);
  else if (demo) noterPiecesGagnees(piecesDuJour(s.progres));
}

/** La peinture choisie ici qui remplace la couleur de la voiture (`null` : la couleur de la voiture). */
export const peintureDuGarage = (): string | null => {
  const p = piecesEquipees().peinture;
  return p === PIECES_PAR_DEFAUT.peinture ? null : p;
};
/** Une couleur de la voiture vient d'être choisie : la peinture du Garage la lui rend. */
export const reprendrePeintureVoiture = (): boolean => equiperPieces({ peinture: PIECES_PAR_DEFAUT.peinture });
/** La grande livrée qui cache le motif de la voiture (`null` : aucune) ; choisir un motif la retire. */
export const grandeLivreeDuGarage = (): string | null => {
  const l = piecesEquipees().livree;
  return l === PIECES_PAR_DEFAUT.livree ? null : l;
};
export const quitterGrandeLivree = (): boolean => equiperPieces({ livree: PIECES_PAR_DEFAUT.livree });

/** Les textes des pièces (le Garage les ajoute à son catalogue à l'ouverture). */
export const TEXTES = { fr: textesFr, en: textesEn };

const groupeDe = (champ: Champ): Groupe => (champ.startsWith("sticker") ? "sticker" : GROUPES.find((g) => CHAMPS[g].includes(champ))!);

/** Ouvre la section sur cette pièce (« Voir au Garage » de l'arrivée) : son onglet et sa fiche. */
export function voirPiece(cle: string): boolean {
  const p = pieceDeCle(cle);
  if (!p) return false;
  const champ = champDe(p.cat);
  etat.groupe = groupeDe(champ);
  etat.vue = { champ, id: p.id };
  return true;
}

export function sectionPieces(h: HotePieces, voitureCommandes: CommandesVoiture): HTMLElement {
  const { el, t, icone } = h;
  const gagnees = piecesGagnees();
  const equipees = piecesEquipees();
  const voiture = voitureChoisie();
  const compat: Compatibilite = compatibiliteDe(voiture.id);
  const laVoiture = PALETTE[voiture.couleur]?.hex ?? PALETTE[0]!.hex;
  const caisse = hexPeinture(equipees.peinture, laVoiture);
  const progres = h.progres();
  const cg = !!regle.r && !regle.r.fusion; // CrazyGames : la campagne seule
  const campagne = regle.r ? regle.r.progres() : null;
  const possede = (cat: CategoriePiece, id: string) => estDeDepart(cat, id) || gagnees.has(clePiece(cat, id));
  const titreChamp = (champ: Champ) => t(champ === EMPLACEMENTS_PIECES[champ] || champ.startsWith("sticker") ? `garage.cat.${EMPLACEMENTS_PIECES[champ]}` : `garage.champ.${champ}`);
  const nomPiece = (champ: Champ, id: string) => (id === "voiture" && champ !== "peinture" ? t("garage.peinture.auto") : t(`piece.${EMPLACEMENTS_PIECES[champ]}.${id}`));

  /** La couleur montrée pour une couleur `voiture` (celle de la voiture, ou celle que l'automatique choisit). */
  const hexDe = (champ: Champ, id: string): number => {
    if (champ === "peinture") return hexPeinture(id, laVoiture);
    if (champ === "couleur2") return hexPeinture(id, secondeAuto(caisse));
    return hexPeinture(id, teintesAuto(caisse)[champ === "teinte1" ? 0 : 1]);
  };

  /** Les conditions d'une pièce verrouillée : celle de Du Jour (sauf sur CrazyGames) et celle de la campagne (là où une campagne existe). */
  function conditions(cat: CategoriePiece, id: string): { texte: string; progres: string | null; campagne?: boolean }[] {
    const lignes: { texte: string; progres: string | null; campagne?: boolean }[] = [];
    const dj = DEBLOCAGES_PIECES[cat][id]!;
    if (!cg && dj.type !== "defaut") {
      const a = progres ? avancementPiece(dj, progres) : null;
      lignes.push({ texte: t(`garage.piece.condition.${dj.type}`, { n: dj.nombre }), progres: a ? t(`garage.piece.progres.${dj.type}`, { fait: a.fait, n: a.nombre }) : null });
    }
    const c = DEBLOCAGES_PIECES_CAMPAGNE[cat][id]!;
    if (campagne && c.type !== "defaut") {
      const a = avancementPieceCampagne(c, campagne);
      const n = c.type === "coupe" ? c.coupe : c.nombre;
      lignes.push({ texte: c.type === "coupe" ? t("garage.condition.coupe", { n }) : t(`garage.piece.condition.${c.type}`, { n }), progres: a ? t(`garage.piece.progres.${c.type}`, { fait: a.fait, n: a.nombre }) : null, campagne: true });
    }
    return lignes;
  }

  function echantillon(champ: Champ, id: string): HTMLElement | null {
    const cat = EMPLACEMENTS_PIECES[champ];
    if (COULEURS.has(champ)) return el("span", { classe: "garage-echant garage-echant--couleur", style: { "--c": hex(hexDe(champ, id)) } });
    if (cat === "finition") return el("span", { classe: `garage-echant garage-echant--couleur garage-echant--fini-${id}`, style: { "--c": hex(caisse) } });
    if (cat === "sticker") {
      if (id === "aucun") return el("span", { classe: "garage-echant garage-echant--vide" });
      const toile = el("canvas", { classe: "garage-echant garage-echant--sticker", attrs: { width: 64, height: 64, "aria-hidden": "true" } }) as HTMLCanvasElement;
      const x = toile.getContext("2d");
      if (x) dessinerAutocollant(x, id);
      return toile;
    }
    if (cat === "klaxon") return el("span", { classe: "garage-echant garage-echant--klaxon" }, icone("klaxon", ICONES.klaxon, 22));
    if (cat === "flammes") {
      const f = FLAMMES[id];
      return el("span", { classe: ["garage-echant garage-echant--flamme", id === "arc" && "garage-echant--arc"], style: f ? { "--c": hex(f.bord), "--c2": hex(f.coeur) } : {} }, icone("flamme", ICONES.flamme, 22));
    }
    if (cat === "jantes") return el("span", { classe: "garage-echant garage-echant--jante", style: { "--c": hex(jantesApercu(id, caisse)) } });
    if (cat === "plaque") {
      const p = PLAQUES[id]!;
      const fond = Array.isArray(p.fond) ? `linear-gradient(90deg, ${hex(p.fond[0])}, ${hex(p.fond[1])})` : hex(p.fond);
      return el("span", { classe: ["garage-echant garage-echant--plaque", p.damier && "garage-echant--damier"], style: { "--fond": fond, "--texte": p.encre } }, el("span", { texte: "AB" }) /* i18n-ok: lettres d'exemple de plaque */);
    }
    if (cat === "trainee") return el("span", { classe: `garage-echant garage-echant--trainee garage-echant--trainee-${id}` }, el("i"), el("i"), el("i"));
    if (cat === "neon" || cat === "fumee") {
      const c = cat === "neon" ? NEONS[id] : FUMEES[id];
      if (id === "aucun") return el("span", { classe: "garage-echant garage-echant--vide" });
      if (id === "classique") return el("span", { classe: "garage-echant garage-echant--couleur", style: { "--c": "#b9bcc4" } });
      return el("span", { classe: ["garage-echant garage-echant--couleur", id === "arc" && "garage-echant--arcenciel"], style: c ? { "--c": hex(c) } : {} });
    }
    if (cat === "flammeStyle") return el("span", { classe: `garage-echant garage-echant--flamme garage-echant--forme-${id}` }, icone("flamme", ICONES.flamme, 22));
    return null; // livrées, kits, jantes (forme), tailles : la voiture elle-même les montre
  }

  function ecouter(id: string) {
    void import("./voiture/klaxon").then((m) => m.jouerKlaxon(id, h.volume()));
  }

  const orienter = (champ: Champ, id?: string) => h.orienter(...vueDe(champ, id));

  function choisir(champ: Champ, id: string) {
    const cat = EMPLACEMENTS_PIECES[champ];
    etat.vue = { champ, id };
    etat.gardee = null;
    if (cat === "flammes" || cat === "flammeStyle" || cat === "trainee") {
      if (!etat.turbo) etat.turbo = 1;
      h.turbo(true, etat.turbo === 2);
    }
    if (cat === "fumee") {
      etat.drift = true;
      h.drift(true);
    }
    if (cat === "arrivee") h.arrivee(id);
    orienter(champ, id);
    if (possede(cat, id)) {
      h.essayer(null);
      if (equiperPieces({ [champ]: id })) h.equipe();
      else h.redessiner();
      return;
    }
    // Pas encore gagnée : la voiture la porte pour le regard (klaxon : on l'entend), sans rien enregistrer.
    h.essayer({ ...equipees, [champ]: id });
    if (cat === "klaxon") ecouter(id);
    h.redessiner();
  }

  // --- La tête : le titre, le compteur, le bouton Turbo ----------------------------------------------------------------------------------
  const compteur = el("p", { classe: "garage-pieces__compteur chiffres", attrs: { id: "garage-pieces-compteur" }, texte: t("garage.pieces.compteur", { n: gagnees.size, total: TOTAL_PIECES }) });
  const turbo = el("button", { classe: ["garage-turbo", etat.turbo > 0 && "garage-turbo--actif"], attrs: { type: "button", "aria-pressed": String(etat.turbo > 0), "aria-label": t(etat.turbo === 2 ? "garage.turbo.super.aria" : "garage.turbo.aria"), id: "garage-turbo" } }, icone("flamme", ICONES.flamme, 18), el("span", { texte: t(etat.turbo === 2 ? "garage.turbo.super" : "garage.turbo") }));
  // Lot TCG11d : le bouton fait le tour : éteint, turbo, super turbo (la forme à part), éteint.
  turbo.addEventListener("click", () => {
    etat.turbo = ((etat.turbo + 1) % 3) as 0 | 1 | 2;
    h.turbo(etat.turbo > 0, etat.turbo === 2);
    h.orienter(Math.PI + 0.45);
    h.redessiner();
  });
  const drift = el("button", { classe: ["garage-turbo", etat.drift && "garage-turbo--actif"], attrs: { type: "button", "aria-pressed": String(etat.drift), "aria-label": t("garage.drift.aria"), id: "garage-drift" } }, icone("flamme", ICONES.derapage, 18), el("span", { texte: t("garage.drift") }));
  drift.addEventListener("click", () => {
    etat.drift = !etat.drift;
    h.drift(etat.drift);
    h.orienter(Math.PI + 0.45);
    h.redessiner();
  });

  // --- « Au hasard » et les configurations gardées ------------------------------------------------------------------------------------------
  const bouton = (id: string, texte: string, aria: string | null, action: () => void, inactif = false) => {
    const b = el("button", { classe: "garage-config__bouton", attrs: { type: "button", id, "aria-label": aria, disabled: inactif ? "" : null }, texte });
    b.addEventListener("click", action);
    return b;
  };
  const gardees = configurations();
  const configs = el(
    "div",
    { classe: "garage-configs" },
    bouton("garage-hasard", t("garage.hasard"), null, () => {
      etat.vue = null;
      h.essayer(null);
      auHasard();
      h.equipe();
    }),
    ...Array.from({ length: NB_CONFIGURATIONS }, (_, i) =>
      el(
        "div",
        { classe: "garage-config", attrs: { role: "group", "aria-label": t("garage.config", { n: i + 1 }) } },
        el("span", { classe: "chiffres", texte: String(i + 1) }),
        bouton(`garage-config-garder-${i}`, t(etat.gardee === i ? "garage.config.gardee" : "garage.config.garder"), t("garage.config.garder.aria", { n: i + 1 }), () => {
          if (garderConfiguration(i)) etat.gardee = i;
          h.redessiner();
        }),
        bouton(`garage-config-reprendre-${i}`, t("garage.config.reprendre"), t("garage.config.reprendre.aria", { n: i + 1 }), () => {
          etat.vue = null;
          h.essayer(null);
          if (reprendreConfiguration(i)) h.equipe();
        }, !gardees[i]),
      ),
    ),
  );

  // --- Les onglets ---------------------------------------------------------------------------------------------------------------------
  const onglets = GROUPES.map((g) => {
    const cats = [...new Set(CHAMPS[g].map((c) => EMPLACEMENTS_PIECES[c]))];
    const aGagner = cats.flatMap((c) => PIECES[c].filter((id) => !estDeDepart(c, id)).map((id) => clePiece(c, id)));
    const b = el(
      "button",
      { classe: ["garage-onglet", g === etat.groupe && "garage-onglet--actif"], attrs: { type: "button", role: "tab", "aria-selected": String(g === etat.groupe), "data-cat": g, id: `garage-onglet-${g}` } },
      el("span", { texte: t(`garage.groupe.${g}`) }),
      aGagner.length ? el("small", { classe: "chiffres", texte: `${aGagner.filter((c) => gagnees.has(c)).length}/${aGagner.length}` }) : null,
    );
    b.addEventListener("click", () => {
      etat.groupe = g;
      etat.vue = null;
      h.essayer(null);
      orienter(g === "sticker" ? etat.emplacement : CHAMPS[g][0]!);
      h.redessiner();
    });
    return b;
  });

  // --- Les choix de l'onglet ------------------------------------------------------------------------------------------------------------
  /** `enTete` : des cases posées avant les pièces (les couleurs de la voiture, dans la grille des peintures). */
  function grille(champ: Champ, ids: readonly string[], enTete: readonly HTMLElement[] = []): HTMLElement {
    const cat = EMPLACEMENTS_PIECES[champ];
    const pastilles = COULEURS.has(champ);
    const textes = !pastilles && echantillon(champ, ids[0]!) === null;
    const cases = ids.map((id) => {
      const ok = possede(cat, id);
      const equipee = equipees[champ] === id;
      const nom = nomPiece(champ, id);
      const b = el(
        "button",
        {
          classe: ["garage-piece", pastilles && "garage-piece--couleur", textes && "garage-piece--texte", equipee && "garage-piece--equipee", !ok && "garage-piece--verrouillee", etat.vue?.champ === champ && etat.vue.id === id && "garage-piece--vue"],
          attrs: { type: "button", "aria-pressed": String(equipee), "aria-disabled": ok ? null : "true", "aria-label": pastilles ? nom : null, title: pastilles ? nom : null, "data-champ": champ, "data-piece": clePiece(cat, id), "data-cat": cat },
        },
        echantillon(champ, id),
        pastilles ? null : el("span", { classe: "garage-piece__nom", texte: nom }),
        equipee ? el("span", { classe: "garage-piece__etat" }, icone("coche", ICONES.coche, 14)) : !ok ? el("span", { classe: "garage-piece__etat" }, icone("cadenas", ICONES.cadenas, 14)) : null,
      );
      b.addEventListener("click", () => choisir(champ, id));
      return el("li", {}, b);
    });
    return el("ul", { classe: ["garage-pieces__grille", pastilles && "garage-pieces__grille--couleurs", textes && "garage-pieces__grille--textes"], attrs: { "aria-label": titreChamp(champ) } }, ...enTete.map((c) => el("li", {}, c)), ...cases);
  }
  const bloc = (champ: Champ, ids: readonly string[] = PIECES[EMPLACEMENTS_PIECES[champ]]) => [el("h3", { classe: "garage-pieces__sous", texte: titreChamp(champ) }), grille(champ, ids)];

  function numero(): HTMLElement {
    const n = equipees.numero;
    const regler = (v: number | null) => {
      if (equiperPieces({ numero: v })) h.equipe();
    };
    const moins = el("button", { classe: "garage-numero__pas", attrs: { type: "button", "aria-label": t("garage.numero.moins"), id: "garage-numero-moins" }, texte: "−" });
    const plus = el("button", { classe: "garage-numero__pas", attrs: { type: "button", "aria-label": t("garage.numero.plus"), id: "garage-numero-plus" }, texte: "+" });
    const dizaine = el("button", { classe: "garage-numero__pas garage-numero__dizaine", attrs: { type: "button", "aria-label": t("garage.numero.dizaine"), id: "garage-numero-dizaine" }, texte: "+10" });
    moins.addEventListener("click", () => regler(n === null ? NUMERO_MAX : n <= 0 ? null : n - 1));
    plus.addEventListener("click", () => regler(n === null ? 0 : n >= NUMERO_MAX ? null : n + 1));
    dizaine.addEventListener("click", () => regler(n === null ? 10 : (n + 10) % 100));
    return el(
      "div",
      { classe: "garage-numero" },
      el("span", { classe: "garage-numero__titre", texte: t("garage.numero") }),
      moins,
      el("output", { classe: "garage-numero__valeur chiffres", attrs: { id: "garage-numero-valeur" }, texte: n === null ? "—" : String(n).padStart(2, "0") }),
      plus,
      dizaine,
      el("span", { classe: "note", texte: n === null ? t("garage.numero.note") : "" }),
    );
  }

  function contenu(): HTMLElement[] {
    const g = etat.groupe;
    if (g === "peinture") return [voitureCommandes.titreCouleurs, grille("peinture", COULEURS_GARAGE, voitureCommandes.couleurs), ...bloc("finition"), ...bloc("deuxTons"), ...(equipees.deuxTons !== "aucun" ? bloc("couleur2") : [])];
    if (g === "livree") return [...voitureCommandes.motifs, ...bloc("livree", GRANDES_LIVREES), ...(equipees.livree !== "aucune" ? [...bloc("teinte1"), ...bloc("teinte2")] : [])];
    if (g === "sticker") {
      const places = EMPLACEMENTS.filter(([e]) => (e !== "stickerT" || compat.toit) && (e !== "stickerA" || compat.aileron));
      if (!places.some(([e]) => e === etat.emplacement)) etat.emplacement = "stickerP";
      const radios = places.map(([e, cle]) => {
        const b = el("button", { classe: ["garage-emplacement", etat.emplacement === e && "garage-emplacement--actif"], attrs: { type: "button", role: "radio", "aria-checked": String(etat.emplacement === e), "data-emplacement": e }, texte: t(`garage.sticker.${cle}`) });
        b.addEventListener("click", () => {
          etat.emplacement = e;
          etat.vue = null;
          h.essayer(null);
          orienter(e);
          h.redessiner();
        });
        return b;
      });
      const zones = PIECES.zone.filter((z) => (z !== "toit" || compat.toit) && (z !== "aileron" || compat.aileron));
      return [
        el("h3", { classe: "garage-pieces__sous", texte: titreChamp(etat.emplacement) }),
        el("div", { classe: "garage-emplacements", attrs: { role: "radiogroup", "aria-label": t("garage.cat.sticker") } }, ...radios),
        grille(etat.emplacement, PIECES.sticker),
        ...bloc("autocollantTaille"),
        numero(),
        ...bloc("numeroZone", zones),
        ...(equipees.numeroZone !== "plaques" ? [...bloc("numeroTaille"), ...bloc("police")] : []),
      ];
    }
    if (g === "jantes") return [...bloc("roue"), ...bloc("jantes"), ...bloc("janteFini")];
    if (g === "kit") {
      const possibles = (CHAMPS.kit as readonly ("aileron" | "lame" | "jupes" | "capot" | "echappement")[]).filter((c) => compat[c]);
      return possibles.length ? possibles.flatMap((c) => bloc(c)) : [el("p", { classe: "note", texte: t("garage.kit.aucun") })];
    }
    if (g === "flammes") return [...bloc("flammes"), ...bloc("flammeStyle"), el("p", { classe: "note", texte: t("garage.flammes.note") })];
    if (g === "neon") return [...bloc("neon"), ...bloc("neonMode"), el("p", { classe: "note", texte: t("garage.neon.note") })];
    if (g === "fumee") return [grille(g, PIECES.fumee), el("p", { classe: "note", texte: t("garage.fumee.note") })];
    if (g === "arrivee") return [grille(g, PIECES.arrivee), el("p", { classe: "note", texte: t("garage.arrivee.note") })];
    return [grille(g, PIECES[g])];
  }
  const blocs = contenu();

  // --- Le détail du choix regardé --------------------------------------------------------------------------------------------------------
  const defaut: Champ = etat.groupe === "sticker" ? etat.emplacement : CHAMPS[etat.groupe][0]!;
  const vue = etat.vue && groupeDe(etat.vue.champ) === etat.groupe ? etat.vue : { champ: defaut, id: equipees[defaut] };
  const catVue = EMPLACEMENTS_PIECES[vue.champ];
  const detail = el("div", { classe: "garage-pieces__detail", attrs: { "aria-live": "polite" } });
  /* Rien à décrire quand le choix est celui de la voiture (sa couleur, son motif) : ces cases-là sont au-dessus. */
  const sansDetail = (vue.champ === "peinture" && vue.id === "voiture") || (vue.champ === "livree" && vue.id === "aucune");
  detail.append(el("h3", { classe: "garage-pieces__nom", texte: `${titreChamp(vue.champ)} — ${nomPiece(vue.champ, vue.id)}` }));
  const ecoute = () => {
    const b = el("button", { classe: ["dj-bouton", "dj-bouton--secondaire"], attrs: { type: "button", "aria-label": t("garage.klaxon.ecouter.aria", { nom: nomPiece(vue.champ, vue.id) }), id: "garage-klaxon-ecouter" } }, icone("klaxon", ICONES.klaxon, 18), el("span", { texte: t("garage.klaxon.ecouter") }));
    b.addEventListener("click", () => ecouter(vue.id));
    return b;
  };
  if (possede(catVue, vue.id)) {
    detail.append(el("p", { classe: "note", texte: estDeDepart(catVue, vue.id) ? t("garage.piece.depart") : equipees[vue.champ] === vue.id ? t("garage.piece.equipee") : "" }));
    if (catVue === "klaxon") detail.append(ecoute(), el("p", { classe: "note", texte: t("garage.klaxon.note") }));
  } else {
    detail.append(el("p", { classe: "note garage-piece__apercu", texte: t("garage.piece.apercu") }));
    if (catVue === "klaxon") detail.append(ecoute());
    conditions(catVue, vue.id).forEach((l, i) => detail.append(el("p", { classe: ["garage-fiche__condition", l.campagne && i > 0 && "garage-fiche__condition--campagne"], texte: i > 0 ? t("garage.piece.ou", { condition: l.texte }) : l.texte }), ...(l.progres ? [el("p", { classe: "note chiffres", texte: l.progres })] : [])));
  }
  if (etat.groupe === "plaque") detail.append(el("p", { classe: "note", texte: t("garage.plaque.note") }));
  if (etat.groupe === "sticker" && (equipees.numeroZone === "aileron" || etat.emplacement === "stickerA") && !["becquet", "gt", "haut"].includes(equipees.aileron)) detail.append(el("p", { classe: "note", texte: t("garage.zone.aileron.note") }));
  if (etat.groupe === "peinture" && lisereDe(equipees.peinture === "voiture" ? PALETTE[voiture.couleur]!.id : equipees.peinture, equipees.finition) !== null) detail.append(el("p", { classe: "note", texte: t("garage.lisere.note") }));

  return el(
    "section",
    { classe: "garage-pieces", attrs: { "aria-labelledby": "garage-pieces-titre" } },
    el("div", { classe: "garage-perso__titre" }, el("h2", { classe: "home-section", attrs: { id: "garage-pieces-titre" }, texte: t("garage.pieces.titre") }), compteur, turbo, drift),
    configs,
    el("div", { classe: "garage-onglets", attrs: { role: "tablist", "aria-label": t("garage.pieces.aria") } }, ...onglets),
    ...blocs,
    ...(sansDetail ? [] : [detail]),
  );
}
