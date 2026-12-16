// Lot TCG11b — **les pièces dans le Garage** (maquette `docs/track/maquettes/personnalisation.html`, rendue ici par le vrai Garage en 3D : chaque pièce se voit sur la voiture choisie). Une section sous la couleur, le
// motif et sa teinte : le compteur « 20 / 34 pièces gagnées », six catégories (Flammes, Plaque, Traînée, Autocollants, Jantes, Klaxon), la grille des pièces de la catégorie, le détail de celle qu'on regarde (sa condition
// et ta progression, avec « Ou : la campagne » comme les voitures de PDJ1), et un bouton « Turbo » qui allume les flammes sur la voiture. Les autocollants se posent sur la portière ou la malle ; le numéro (00 à 99)
// est libre. **Rien ne s'achète** : tout se gagne en jouant ; une pièce verrouillée se regarde, elle ne s'équipe pas. Les règles sont dans `@cdj/sim` (`garage.ts`, `garageCrazyGames.ts`), le serveur les vérifie.
// Chargé **à la demande** par `garage.ts` (jamais au premier chargement), seulement quand le parcours est actif (`GarageHost.pieces`).
import {
  CATEGORIES_PIECES,
  DEBLOCAGES_PIECES,
  DEBLOCAGES_PIECES_CAMPAGNE,
  PIECES,
  PIECES_PAR_DEFAUT,
  TOTAL_PIECES,
  avancementPiece,
  avancementPieceCampagne,
  clePiece,
  pieceDeCle,
  piecesDuJour,
  type CategoriePiece,
  type PiecesEquipees,
  type ProgresGarage,
} from "@cdj/sim";
import type { el as El } from "@cdj/ui";
import type { Parametres } from "@cdj/ui";
import { FLAMMES, PLAQUES, dessinerAutocollant, jantesApercu } from "./voiture/piecesAspect";
import { PALETTE } from "./voiture/livree";
import { regle, voitureChoisie } from "./voiture/choix";
import { en as textesEn } from "./catalogue.base.pieces.en";
import { fr as textesFr } from "./catalogue.base.pieces.fr";
import { equiperPieces, marquerPiecesVues, noterPiecesGagnees, piecesEquipees, piecesGagnees } from "./voiture/piecesChoix";

export interface HotePieces {
  el: typeof El;
  t(cle: string, params?: Parametres): string;
  icone(nom: string, traces: readonly string[], taille?: number): SVGSVGElement;
  /** La progression de Du Jour lue du serveur (`null` : hors connexion, on ne l'invente pas). */
  progres(): ProgresGarage | null;
  /** Une pièce vient d'être équipée (ou le numéro) : enregistré localement, à envoyer, la voiture repeinte. */
  equipe(): void;
  /** Redessine le Garage (le focus y est gardé). */
  redessiner(): void;
  /** Tourne la caméra vers l'arrière (flammes, plaque, traînée) ou le flanc (autocollants, jantes). */
  orienter(lacet: number): void;
  /** Le turbo est montré sur la voiture à l'arrêt (flammes, et la traînée comme en roulant). */
  turbo(on: boolean): void;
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
};

/** L'état de la section (gardé d'une ouverture à l'autre du Garage). */
const etat: { cat: CategoriePiece; vue: string | null; emplacement: "stickerP" | "stickerM"; turbo: boolean } = { cat: "flammes", vue: null, emplacement: "stickerP", turbo: false };

const hex = (n: number) => `#${n.toString(16).padStart(6, "0")}`;

/** Le champ de `PiecesEquipees` que cette catégorie remplit (l'autocollant : l'emplacement choisi). */
const champ = (cat: CategoriePiece): keyof Omit<PiecesEquipees, "numero"> => (cat === "sticker" ? etat.emplacement : (cat as Exclude<CategoriePiece, "sticker">));

/** Le numéro par défaut : aucun (la voiture porte le numéro du circuit). */
const NUMERO_MAX = 99;

/** Le Garage se ferme : le turbo montré s'éteint et les pièces gagnées sont « vues » (la pastille « Nouveau » s'éteint). */
export function reinitialiser(h?: Pick<HotePieces, "turbo" | "essayer">): void {
  etat.turbo = false;
  h?.turbo(false);
  h?.essayer(null);
  marquerPiecesVues([...piecesGagnees()]);
}

/** Ce que le Garage dit de la voiture et des pièces : le serveur a recalculé les pièces gagnées ; la démonstration (`?api=demo`) les tire de son joueur fictif. */
export function noterStatut(s: { pieces?: { gagnees: string[] }; progres: ProgresGarage }, demo: boolean): void {
  if (s.pieces) noterPiecesGagnees(s.pieces.gagnees);
  else if (demo) noterPiecesGagnees(piecesDuJour(s.progres));
}

/** Les textes des pièces (le Garage les ajoute à son catalogue à l'ouverture). */
export const TEXTES = { fr: textesFr, en: textesEn };

/** Ouvre la section sur cette pièce (« Voir au Garage » de l'arrivée) : sa catégorie et sa fiche. */
export function voirPiece(cle: string): boolean {
  const p = pieceDeCle(cle);
  if (!p) return false;
  etat.cat = p.cat;
  etat.vue = p.id;
  return true;
}

export function sectionPieces(h: HotePieces): HTMLElement {
  const { el, t, icone } = h;
  const gagnees = piecesGagnees();
  const equipees = piecesEquipees();
  const caisse = PALETTE[voitureChoisie().couleur]?.hex ?? PALETTE[0]!.hex;
  const progres = h.progres();
  const cg = !!regle.r && !regle.r.fusion; // CrazyGames : la campagne seule
  const campagne = regle.r ? regle.r.progres() : null;
  const possede = (cat: CategoriePiece, id: string) => id === PIECES[cat][0] || gagnees.has(clePiece(cat, id));
  const porte = (cat: CategoriePiece, id: string) => (cat === "sticker" ? equipees.stickerP === id || equipees.stickerM === id : equipees[champ(cat)] === id);
  const portePourEmplacement = (cat: CategoriePiece, id: string) => (cat === "sticker" ? equipees[etat.emplacement] === id : equipees[champ(cat)] === id);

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
      const ligne = { texte: c.type === "coupe" ? t("garage.condition.coupe", { n }) : t(`garage.piece.condition.${c.type}`, { n }), progres: a ? t(`garage.piece.progres.${c.type}`, { fait: a.fait, n: a.nombre }) : null, campagne: true };
      lignes.push(ligne);
    }
    return lignes;
  }

  function echantillon(cat: CategoriePiece, id: string): HTMLElement {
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
    return el("span", { classe: `garage-echant garage-echant--trainee garage-echant--trainee-${id}` }, el("i"), el("i"), el("i"));
  }

  function ecouter(id: string) {
    void import("./voiture/klaxon").then((m) => m.jouerKlaxon(id, h.volume()));
  }

  const lacetDe = (c: CategoriePiece) => (c === "flammes" || c === "plaque" || c === "trainee" ? Math.PI + 0.4 : c === "sticker" || c === "jantes" ? Math.PI / 2 + 0.25 : 2.4);

  /** Une pièce pas encore gagnée : la voiture la porte pour le regard (flammes et traînée : le turbo s'allume ; klaxon : on l'entend), sans rien enregistrer. */
  function apercu(cat: CategoriePiece, id: string) {
    h.essayer({ ...equipees, [champ(cat)]: id });
    if (cat === "flammes" || cat === "trainee") {
      etat.turbo = true;
      h.turbo(true);
    }
    if (cat === "klaxon") ecouter(id);
    h.orienter(cat === "sticker" && etat.emplacement === "stickerM" ? Math.PI + 0.4 : lacetDe(cat));
    h.redessiner();
  }

  function equiper(cat: CategoriePiece, id: string) {
    h.essayer(null);
    if (equiperPieces({ [champ(cat)]: id })) h.equipe();
    else h.redessiner();
  }

  // --- La tête : le titre, le compteur, le bouton Turbo ----------------------------------------------------------------------------------
  const compteur = el("p", { classe: "garage-pieces__compteur chiffres", attrs: { id: "garage-pieces-compteur" }, texte: t("garage.pieces.compteur", { n: gagnees.size, total: TOTAL_PIECES }) });
  const turbo = el("button", { classe: ["garage-turbo", etat.turbo && "garage-turbo--actif"], attrs: { type: "button", "aria-pressed": String(etat.turbo), "aria-label": t("garage.turbo.aria"), id: "garage-turbo" } }, icone("flamme", ICONES.flamme, 18), el("span", { texte: t("garage.turbo") }));
  turbo.addEventListener("click", () => {
    etat.turbo = !etat.turbo;
    h.turbo(etat.turbo);
    h.orienter(Math.PI + 0.45);
    h.redessiner();
  });

  // --- Les catégories ------------------------------------------------------------------------------------------------------------------
  const onglets = CATEGORIES_PIECES.map((cat) => {
    const gagnes = PIECES[cat].slice(1).filter((id) => gagnees.has(clePiece(cat, id))).length;
    const b = el(
      "button",
      { classe: ["garage-onglet", cat === etat.cat && "garage-onglet--actif"], attrs: { type: "button", role: "tab", "aria-selected": String(cat === etat.cat), "data-cat": cat, id: `garage-onglet-${cat}` } },
      el("span", { texte: t(`garage.cat.${cat}`) }),
      el("small", { classe: "chiffres", texte: `${gagnes}/${PIECES[cat].length - 1}` }),
    );
    b.addEventListener("click", () => {
      etat.cat = cat;
      etat.vue = null;
      h.essayer(null);
      h.orienter(lacetDe(cat));
      h.redessiner();
    });
    return b;
  });

  // --- La grille de la catégorie ------------------------------------------------------------------------------------------------------
  const cat = etat.cat;
  const cases = PIECES[cat].map((id) => {
    const ok = possede(cat, id);
    const equipee = portePourEmplacement(cat, id);
    const b = el(
      "button",
      {
        classe: ["garage-piece", equipee && "garage-piece--equipee", !ok && "garage-piece--verrouillee", etat.vue === id && "garage-piece--vue"],
        attrs: { type: "button", "aria-pressed": String(equipee), "aria-disabled": ok ? null : "true", "data-piece": clePiece(cat, id), "data-cat": cat },
      },
      echantillon(cat, id),
      el("span", { classe: "garage-piece__nom", texte: t(`piece.${cat}.${id}`) }),
      equipee ? el("span", { classe: "garage-piece__etat" }, icone("coche", ICONES.coche, 14)) : !ok ? el("span", { classe: "garage-piece__etat" }, icone("cadenas", ICONES.cadenas, 14)) : null,
    );
    b.addEventListener("click", () => {
      etat.vue = id;
      if (ok) equiper(cat, id);
      else apercu(cat, id);
    });
    return el("li", {}, b);
  });

  // --- Le détail de la pièce regardée ----------------------------------------------------------------------------------------------
  const vue = etat.vue ?? (cat === "sticker" ? equipees[etat.emplacement] : equipees[champ(cat)]);
  const detail = el("div", { classe: "garage-pieces__detail", attrs: { "aria-live": "polite" } });
  const titrePiece = `${t(`garage.cat.${cat}`)} — ${t(`piece.${cat}.${vue}`)}`;
  detail.append(el("h3", { classe: "garage-pieces__nom", texte: titrePiece }));
  if (possede(cat, vue)) {
    detail.append(el("p", { classe: "note", texte: vue === PIECES[cat][0] ? t("garage.piece.depart") : porte(cat, vue) ? t("garage.piece.equipee") : "" }));
    if (cat === "klaxon") {
      const b = el("button", { classe: ["dj-bouton", "dj-bouton--secondaire"], attrs: { type: "button", "aria-label": t("garage.klaxon.ecouter.aria", { nom: t(`piece.klaxon.${vue}`) }), id: "garage-klaxon-ecouter" } }, icone("klaxon", ICONES.klaxon, 18), el("span", { texte: t("garage.klaxon.ecouter") }));
      b.addEventListener("click", () => ecouter(vue));
      detail.append(b, el("p", { classe: "note", texte: t("garage.klaxon.note") }));
    }
  } else {
    detail.append(el("p", { classe: "note garage-piece__apercu", texte: t("garage.piece.apercu") }));
    if (cat === "klaxon") {
      const b = el("button", { classe: ["dj-bouton", "dj-bouton--secondaire"], attrs: { type: "button", "aria-label": t("garage.klaxon.ecouter.aria", { nom: t(`piece.klaxon.${vue}`) }), id: "garage-klaxon-ecouter" } }, icone("klaxon", ICONES.klaxon, 18), el("span", { texte: t("garage.klaxon.ecouter") }));
      b.addEventListener("click", () => ecouter(vue));
      detail.append(b);
    }
    const lignes = conditions(cat, vue);
    lignes.forEach((l, i) => detail.append(el("p", { classe: ["garage-fiche__condition", l.campagne && i > 0 && "garage-fiche__condition--campagne"], texte: i > 0 ? t("garage.piece.ou", { condition: l.texte }) : l.texte }), ...(l.progres ? [el("p", { classe: "note chiffres", texte: l.progres })] : [])));
  }
  if (cat === "plaque") detail.append(el("p", { classe: "note", texte: t("garage.plaque.note") }));

  // --- Les autocollants : l'emplacement, le numéro ----------------------------------------------------------------------------------
  const extra: HTMLElement[] = [];
  if (cat === "sticker") {
    const bouton = (e: "stickerP" | "stickerM", cle: string) => {
      const b = el("button", { classe: ["garage-emplacement", etat.emplacement === e && "garage-emplacement--actif"], attrs: { type: "button", role: "radio", "aria-checked": String(etat.emplacement === e), "data-emplacement": e }, texte: t(cle) });
      b.addEventListener("click", () => {
        etat.emplacement = e;
        h.essayer(null);
        h.orienter(e === "stickerP" ? Math.PI / 2 + 0.25 : Math.PI + 0.4);
        h.redessiner();
      });
      return b;
    };
    extra.push(el("div", { classe: "garage-emplacements", attrs: { role: "radiogroup", "aria-label": t("garage.cat.sticker") } }, bouton("stickerP", "garage.sticker.portiere"), bouton("stickerM", "garage.sticker.malle")));
    const n = equipees.numero;
    const regler = (v: number | null) => {
      if (equiperPieces({ numero: v })) h.equipe();
    };
    const moins = el("button", { classe: "garage-numero__pas", attrs: { type: "button", "aria-label": t("garage.numero.moins"), id: "garage-numero-moins" }, texte: "−" });
    const plus = el("button", { classe: "garage-numero__pas", attrs: { type: "button", "aria-label": t("garage.numero.plus"), id: "garage-numero-plus" }, texte: "+" });
    moins.addEventListener("click", () => regler(n === null ? NUMERO_MAX : n <= 0 ? null : n - 1));
    plus.addEventListener("click", () => regler(n === null ? 0 : n >= NUMERO_MAX ? null : n + 1));
    extra.push(
      el(
        "div",
        { classe: "garage-numero" },
        el("span", { classe: "garage-numero__titre", texte: t("garage.numero") }),
        moins,
        el("output", { classe: "garage-numero__valeur chiffres", attrs: { id: "garage-numero-valeur" }, texte: n === null ? "—" : String(n).padStart(2, "0") }),
        plus,
        el("span", { classe: "note", texte: n === null ? t("garage.numero.note") : "" }),
      ),
    );
  }

  return el(
    "section",
    { classe: "garage-pieces", attrs: { "aria-labelledby": "garage-pieces-titre" } },
    el("div", { classe: "garage-perso__titre" }, el("h2", { classe: "home-section", attrs: { id: "garage-pieces-titre" }, texte: t("garage.pieces.titre") }), compteur, turbo),
    el("div", { classe: "garage-onglets", attrs: { role: "tablist", "aria-label": t("garage.pieces.aria") } }, ...onglets),
    ...extra,
    el("ul", { classe: "garage-pieces__grille", attrs: { "aria-label": t(`garage.cat.${cat}`) } }, ...cases),
    detail,
  );
}

/** Les catégories et leurs pièces par défaut (outil des tests). */
export const PIECES_DE_DEPART = PIECES_PAR_DEFAUT;
