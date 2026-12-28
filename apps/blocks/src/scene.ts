import { actionDe, BONUS_PLATEAU_VIDE, COLONNES, LIGNES, NB_CASES, Partie, PIECES, PIECES_DU_DIAMANT, POSES_SANS_EFFACEMENT_MAX, TAILLE_SERIE, VARIANTE, caseOccupee, enregistrer, type Contenu, type Piece } from "@cdj/blocks-sim";
import type { OptionsPartie, PartieDuJeu } from "@cdj/kit/jeu/types";
import { centreDesYeux, Clignotement, decrirePiece, disposerYeux, ENCRE, expressionDe, regardVers, type CoucheRelief, type Niveau, type PoseOeil } from "@cdj/visuels/blocs";
import { dessinerPiece, placer } from "@cdj/visuels/blocs/canvas";
import { boitesDeCases, boitesDePiece, casesDe, type Case } from "./boites";
import "./partie.css"; // la feuille de la partie : à la demande, avec le corps du jeu (hors du premier chargement)
import { type CouleursTheme, couleursDeTheme, paletteCourante } from "./couleurs";
import { decorCourant } from "./decors/index";
import { type Annonce, bosse, type CaseEffacee, DUREE_GAIN, eclater, etatAnnonce, etatGain, etatParticule, type GainFlottant, hasardAffichage, illumination, illuminationFinie, type Particule } from "./effets";
import { suivreCouche } from "./coucheLogique";
import { musiqueDuKit } from "./kitSon";
import { dans, disposer, type Disposition, type Rect, ETIQUETTE, metriquesPlaque, VALEUR_MIN } from "./miseEnPage";
import { Sons, type SonJoue } from "./sons";
import { styleCourant } from "./styleCourant";
import { type Evenement, niveauEffets } from "./sonsLogique";
import { ecrireScore, formaterNombre } from "./textes";
import { creerSymboles, type Symboles } from "./symboles";
import { caseDesYeux, morceaux } from "./yeuxBlocks";

// Le rendu et les entrées de « Blocks » (lots B1 et B2, refait au lot B8) : la grille de 8 × 8 et le plateau des TROIS pièces de la série (trois emplacements, à une même échelle fixe ; on saisit n'importe laquelle des pièces restantes, une pièce qui ne rentre
// nulle part est grisée et ne se saisit pas ; aucune pièce suivante n'est montrée), en Canvas 2D avec les blocs communs
// (`@cdj/visuels/blocs`, la direction artistique de Tower), le HUD de la maquette A de B0 (plaques du score et du combo ; le fantôme et la pause sont les boutons du kit, `blocks.css`) et les sensations du seed § 7.
// **De l'affichage seulement** : la partie est `Partie` de `@cdj/blocks-sim` ; une pose est une action `emplacement × 64 + ligne × 8 + colonne`, et cette suite d'actions est la rediffusion. Aucun effet, aucun son, aucun regard ne change un
// octet d'une partie.
// Le geste (seed § 6, B2) : la pièce saisie grossit à la taille des cases et **reste sous le doigt, au point exact où on l'a touchée** (aucun décalage, souris comme doigt) ; une ombre hachurée est aimantée à la case la plus
// proche ; les lignes et colonnes qui seraient effacées s'allument ; relâcher hors d'un endroit valide renvoie la pièce. Clavier et manette (M1, M2) : déplacer l'ombre case par case (`gauche` … `bas`), `poser`.
// Les effets ne bloquent jamais la pose suivante : ils sont de l'affichage pur, animé à l'horloge de l'écran (60 images par seconde), jamais aux pas de la simulation.
// Lot B3 : les couleurs viennent de la palette du thème du jour (module commun, `couleurs.ts`) et le bot Diamant peut jouer à la place du joueur (`&bot`, essai local). Lot B5 : la mise en page est refaite à l'échelle du PC et du téléphone (`miseEnPage.ts`), les décors des thèmes sont dessinés derrière la grille (`decors/`), le fantôme est retiré (seed § 5). Aucune couleur écrite ici : le thème, ou les jetons de `@cdj/ui`.

/** Les actions de « Blocks » : choisir l'emplacement (`piece1` à `piece3`, ou `pieceAvant` / `pieceApres` : les boutons d'épaule), l'ombre au clavier et à la manette, et `poser` ; `pose:<emplacement>:<colonne>:<ligne>` pose directement (tests, outils). */
export const ACTIONS_SCENE = ["gauche", "droite", "haut", "bas", "poser", "piece1", "piece2", "piece3", "pieceAvant", "pieceApres"] as const;

/** Combien de ticks (30 Hz) « Plus de place ! » reste affiché avant l'écran de fin (environ 1 s). */
export const TICKS_PLUS_DE_PLACE = 30;
/** Le glissement : une case d'ombre est choisie si la pièce est à moins d'une case d'une position légale. */
const PORTEE_AIMANT = 1;
/** Le doigt doit avoir bougé de cette fraction de case pour qu'un relâcher hors d'une position valide soit une « pose refusée » (un simple appui n'en est pas une). */
const SEUIL_GLISSE = 0.4;
const DUREE_RETOUR = 0.16;
/** L'arrivée d'une nouvelle série : chaque pièce entre en 0,3 s, la suivante 0,08 s après la précédente. Elle ne bloque rien : on saisit une pièce pendant qu'elle arrive. */
const DUREE_ARRIVEE = 0.3;
const DECALAGE_ARRIVEE = 0.08;
const DUREE_PERTE_COMBO = 0.7;
/** Le niveau des effets tant que le lecteur du kit n'est pas chargé. */
const VOLUME_AVANT_LECTEUR = 0.8;

const jeton = (nom: string): string => getComputedStyle(document.documentElement).getPropertyValue(`--dj-${nom}`).trim() || "currentColor";
export interface Palette {
  /** Le fond de toute la scène (le ciel du thème). */
  ciel: string;
  /** Le fond de la grille, entre les cases (le sol du thème). */
  fond: string;
  case: string;
  trait: string;
  zone: string;
  zoneSuivante: string;
  surligne: string;
  texte: string;
  texteDouce: string;
  papier: string;
  encre: string;
  terre: string;
  plaque: string;
  famille: string;
  texteFamille: string;
}
/** Les couleurs de la scène : celles du thème du jour (la palette commune, `couleurs.ts`) et, pour l'encre, le papier et les textes, les jetons de la charte. */
function palette(th: CouleursTheme): Palette {
  const base = { surligne: jeton("moutarde"), papier: jeton("papier"), encre: jeton("encre"), terre: jeton("terre"), plaque: jeton("papier"), famille: jeton("police-chiffres") || "monospace", texteFamille: jeton("police-texte") || "sans-serif" };
  return {
    ...base,
    ciel: th.fond,
    fond: th.grille,
    case: th.caseVide,
    trait: th.cadre,
    zone: th.zone,
    zoneSuivante: th.zoneSuivante,
    texte: th.sombre ? jeton("creme") : jeton("encre"),
    texteDouce: th.sombre ? jeton("creme-2") : jeton("encre-douce"),
  };
}

/** La porte des tests de navigateur (`window.__blocks`, `?debug` seulement) : positions en coordonnées de la page. */
export interface PorteBlocks {
  disposition(): {
    portrait: boolean;
    cote: number;
    grille: Rect;
    plateau: Rect;
    /** Les trois emplacements (page). */
    emplacements: Rect[];
    score: Rect;
    combo: Rect;
    boutons: Rect;
    coteMain: number;
    centresMain: { x: number; y: number }[];
  };
  /** Les noms des pièces des trois emplacements (`null` : emplacement vide, la pièce est posée). */
  pieces(): (string | null)[];
  /** Pour chaque emplacement : la pièce est-elle grisée (elle ne rentre nulle part, on ne la saisit pas) ? */
  grisees(): boolean[];
  /** Le rang de la série en cours (0 pour la première). */
  serie(): number;
  /** L'emplacement choisi au clavier ou à la manette (celui dont l'ombre est montrée), ou `null` tant qu'on n'a rien touché. */
  selection(): number | null;
  ombre(): { emplacement: number; col: number; ligne: number; legale: boolean } | null;
  surlignage(): { lignes: number; colonnes: number } | null;
  /** Une pièce au repos dans son emplacement : son rectangle (page) et le côté de ses cases (le même pour toutes). `null` si l'emplacement est vide. */
  repos(emplacement: number): { rect: Rect; cote: number } | null;
  /** La pièce saisie : l'emplacement d'où elle vient, le point touché, son rectangle (page), le côté de ses cases et la case touchée (`u`, `v`, en cases depuis son coin haut-gauche). */
  saisie(): { dessinee: boolean; emplacement: number; doigt: { x: number; y: number }; piece: Rect; cote: number; u: number; v: number } | null;
  grille(): string[];
  etat(): { score: number; combo: number; comboMax: number; poses: number; serie: number; sansEffacement: number; fin: string | null };
  /** Ce que le HUD dessine : le score écrit, le combo écrit (ou `null`), les carrés pleins (poses sans effacement encore permises), la couleur de la plaque du combo. */
  hud(): { score: string; combo: string | null; carres: number; moutarde: boolean };
  /** Lot B5 — les plus petites polices (px CSS) dessinées à la dernière image : les valeurs du HUD (jamais sous 18) et les étiquettes (plaques et zones, jamais sous 12). */
  polices(): { valeur: number; etiquette: number };
  /** Lot B5 — le décor du thème est-il posé derrière la grille ? */
  decor(): boolean;
  /** Les effets vivants : cases en cours d'illumination, particules, annonces et gains affichés. */
  effets(): { effacees: number; fermees: number; particules: number; annonces: string[]; gains: string[] };
  /** Les yeux : le nombre de paires dessinées et où elles regardent (le premier œil : vecteur de norme ≤ 1). */
  yeux(): { paires: number; regard: { x: number; y: number } | null };
  /** Les sons demandés (le dernier en dernier) : leur nom et la hauteur de leur première note (Hz). */
  sons(): SonJoue[];
  /** Lot B6 — la couche de la musique (arpège ou nappe) est-elle demandée ? Vrai du combo ×3 à la perte du combo ou à la fin de la partie. */
  couche(): boolean;
  /** Lot B8 — l'arrivée d'une série : 0 quand elle commence, 1 une fois les trois pièces en place (toujours 1 avec « mouvements réduits »). */
  arrivee(): number;
}

/** Ce que la scène prête à la porte des tests (`porte.ts`) ; `lire` rend l'état du moment. */
export interface AccesScene {
  canvas: HTMLCanvasElement;
  partie: Partie;
  symboles: Symboles | null;
  sons: Sons;
  annonces: Annonce[];
  gains: GainFlottant[];
  ombreCourante(): { emplacement: number; col: number; ligne: number; legale: boolean } | null;
  reposDe(emplacement: number, p: Piece): { x: number; y: number; cote: number };
  coteSaisie(): number;
  coinSaisi(cote: number): { x: number; y: number } | null;
  ecrireNombre(n: number): string;
  lire(): {
    maintenant: number;
    mep: Disposition;
    decalageBord: { x: number; y: number };
    saisie: { emplacement: number; x: number; y: number; u: number; v: number } | null;
    tenueDessinee: boolean;
    policesVues: { valeur: number; etiquette: number };
    effacees: CaseEffacee[];
    particules: Particule[];
    nbPaires: number;
    dernierRegard: { x: number; y: number } | null;
    selection: number | null;
    decor: boolean;
    couche: boolean;
    arrivee: number;
  };
}

/** Ce que la scène reçoit en plus du kit : le bot Diamant qui joue à la place du joueur (`&bot`, essai local, jamais classé) à `vitesse` poses par seconde. */
export interface OptionsScene {
  /** `?debug` : ouvre `window.__blocks` ; rend de quoi le fermer. */
  porte?: ((a: AccesScene) => () => void) | null;
  bot?: { vitesse: number; coup(p: Partie): { emplacement: number; col: number; ligne: number } | null } | null;
  /** Lot B4 — `?scenario=partage` : les poses du résultat d'exemple, appliquées d'emblée ; la partie est donnée pour finie une seconde après (l'écran de fin du kit s'ouvre tout de suite). Essai local, jamais classé. */
  exemple?: ((a: { partie: Partie; actions: number[]; familles: (Piece["famille"] | null)[]; poseDe: Int16Array }) => void) | null;
}

export function nouvellePartieBlocks(contenu: Contenu, hote: HTMLElement, o: OptionsPartie, extra: OptionsScene = {}): PartieDuJeu {
  const partie = new Partie(contenu);
  // Lot B10 : la couche des symboles (`symboles.ts`) ; absente pour un jour d'avant (règles v3), qui se joue et s'affiche comme alors.
  const symboles = partie.annonce() ? creerSymboles(partie) : null;
  const actions: number[] = [];
  const theme = couleursDeTheme(paletteCourante()); // la palette du jour, posée par `corps.ts` avant la scène
  const couleurs = palette(theme);
  const decor = decorCourant(); // le décor du thème (derrière la grille), posé par `corps.ts` ; absent : le ciel en aplat
  // Lot DA3 : le style « jouets » (absent sur la production) ; `?debug` permet de repasser à l'ancien (« Avant / Après »).
  const style = styleCourant();
  let jouet = style !== null;
  const J = () => (jouet ? style : null);
  const couleurDeFamille = (f: Piece["famille"]): string => J()?.famille(f) ?? theme.familles[f];
  const couleurDepart = (): string => J()?.depart ?? theme.depart;
  const canvas = document.createElement("canvas");
  canvas.className = "blocks-plateau";
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", o.libelle);
  hote.append(canvas);
  const g = canvas.getContext("2d")!;
  void document.fonts?.load?.(`700 20px ${couleurs.famille}`).catch(() => undefined);

  const bot = extra.bot ?? null;
  const cadence = bot ? Math.max(1, Math.round(30 / bot.vitesse)) : 0;

  // --- Le son : le volume et le « couper » du kit (le lecteur de la musique commune) ---
  let lecteur: { reglages(): { volume: number; coupee: boolean } } | null = null;
  void musiqueDuKit()?.lecteur().then((l) => (lecteur = l), () => undefined);
  const sons = new Sons({ niveau: () => (lecteur ? niveauEffets(lecteur.reglages().volume, lecteur.reglages().coupee) : niveauEffets(VOLUME_AVANT_LECTEUR, false)) });
  const jouerSon = (e: Evenement, retard = 0): void => sons.jouer(e, retard);
  // La couche de la musique (lot B6) : elle entre au combo ×3 et sort à la perte du combo ou à la fin de la partie (`coucheLogique.ts`).
  const couche = suivreCouche(musiqueDuKit());
  const geste = (): void => sons.deverrouiller();
  addEventListener("keydown", geste, { passive: true });

  // --- L'horloge d'AFFICHAGE : les secondes, à l'image (jamais aux pas de la simulation) ---
  const t0 = performance.now();
  let maintenant = 0;
  const hasard = hasardAffichage(contenu.jour * 31 + 7);

  // --- L'état d'AFFICHAGE : la pose d'origine de chaque case occupée (pour sa couleur), les yeux, les effets ---
  const poseDe = new Int16Array(NB_CASES); // 0 : vide ; sinon l'index de la pose + 1 (les cases de départ d'un scénario : -1)
  const familles: (Piece["famille"] | null)[] = [];
  for (let l = 0; l < LIGNES; l++) for (let c = 0; c < COLONNES; c++) if (caseOccupee(partie.grille, c, l)) poseDe[l * COLONNES + c] = -1;
  const couleurDeCase = (i: number): string => (poseDe[i]! < 0 ? couleurDepart() : couleurDeFamille(familles[poseDe[i]! - 1]!));
  let groupes: { couches: CoucheRelief[]; yeux: Case[]; cases: Case[]; couleur: string }[] = [];
  let casesYeux = new Set<number>();
  const reconstruire = (): void => {
    const parPose = new Map<number, Case[]>();
    poseDe.forEach((p, i) => {
      if (p !== 0) parPose.set(p, [...(parPose.get(p) ?? []), { col: i % COLONNES, ligne: Math.floor(i / COLONNES) }]);
    });
    groupes = [...parPose].map(([p, cases]) => ({
      couches: decrirePiece(boitesDeCases(cases, 0, 0), { couleur: p < 0 ? couleurDepart() : couleurDeFamille(familles[p - 1]!), encre: ENCRE }),
      cases,
      couleur: p < 0 ? couleurDepart() : couleurDeFamille(familles[p - 1]!),
      // Une paire par morceau (une pièce coupée par un effacement en a plusieurs), sur sa case la plus centrale.
      yeux: p < 0 ? [] : morceaux(cases).map(caseDesYeux),
    }));
    casesYeux = new Set(groupes.flatMap((grp) => grp.yeux.map((c) => c.ligne * COLONNES + c.col)));
  };
  reconstruire();
  const gains: GainFlottant[] = [];
  const annonces: Annonce[] = [];
  let particules: Particule[] = [];
  let effacees: CaseEffacee[] = [];
  const blocsEffaces = new Map<string, CoucheRelief[]>(); // le dessin d'une case effacée, gardé le temps de l'illumination
  const clignotements = new Map<number, Clignotement>();
  let bosseCombo = -1;
  let perteCombo = -1;
  let bosseScore = -1;
  let tArretBot = -1; // lot B8b : le tick où le bot Diamant (`&bot`) s'est arrêté, ses `PIECES_DU_DIAMANT` pièces posées
  let tFin = partie.finie ? 0 : -1; // les ticks de la scène (30 Hz) : seulement la durée de « Plus de place ! »
  let t = 0;
  let retour: { depart: { x: number; y: number }; cote: number; piece: Piece; emplacement: number; t0: number } | null = null;
  /** L'instant (horloge d'affichage) où la série en cours est arrivée : les pièces entrent l'une après l'autre (`DUREE_ARRIVEE`). */
  let debutSerie = 0;
  /** La pièce saisie a-t-elle été dessinée à la dernière image ? (`__blocks.saisie().dessinee` : elle ne doit jamais disparaître pendant qu'on la tient.) */
  let tenueDessinee = false;
  let dernierRegard: { x: number; y: number } | null = null;
  let nbPaires = 0;

  // --- La mise en page ---
  let mep: Disposition = disposer(1, 1);
  let largeur = 1;
  let hauteur = 1;
  let decalageBord = { x: 0, y: 0 };
  let densite = 1;
  const redimensionner = (): void => {
    const r = hote.getBoundingClientRect();
    const s = getComputedStyle(hote);
    const px = (v: string): number => Number.parseFloat(v) || 0;
    const gauche = px(s.paddingLeft);
    const haut = px(s.paddingTop);
    const w = Math.max(1, Math.floor(r.width - gauche - px(s.paddingRight)));
    const h = Math.max(1, Math.floor(r.height - haut - px(s.paddingBottom)));
    const dpr = Math.min(2, devicePixelRatio || 1);
    largeur = Math.max(1, Math.floor(r.width));
    hauteur = Math.max(1, Math.floor(r.height));
    canvas.width = Math.round(largeur * dpr);
    canvas.height = Math.round(hauteur * dpr);
    canvas.style.width = `${largeur}px`;
    canvas.style.height = `${hauteur}px`;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    decalageBord = { x: gauche, y: haut };
    mep = symboles ? symboles.disposer(w, h) : disposer(w, h);
    decor?.dimensionner(largeur, hauteur, dpr);
    style?.decor?.dimensionner(largeur, hauteur, dpr, mep.portrait ? { grilleBas: decalageBord.y + mep.grille.y + mep.grille.h, plateauHaut: decalageBord.y + mep.plateau.y } : null);
    style?.dimensionner(mep.cote, dpr);
    densite = dpr;
  };
  const observateur = new ResizeObserver(redimensionner);
  observateur.observe(hote);
  redimensionner();

  // --- Le glisser-déposer, le clavier et la manette ---
  // `x`, `y` : le point touché, en coordonnées de la mise en page ; `u`, `v` : la case touchée, en cases depuis le coin haut-gauche de la boîte de la pièce (elle reste sous le doigt pendant tout le glisser).
  // `emplacement` : d'où vient la pièce saisie (n'importe laquelle des pièces restantes de la série, sauf une grisée).
  let saisie: { emplacement: number; x: number; y: number; souris: boolean; depuis: number; u: number; v: number; x0: number; y0: number; bouge: boolean } | null = null;
  let clavier = false;
  /** L'emplacement choisi au clavier ou à la manette (touches 1 à 3, boutons d'épaule) : c'est sa pièce que l'ombre déplace. */
  let selection = 0;
  const curseur = { col: 0, ligne: 0 };
  /** L'emplacement saisissable (une pièce, non grisée) à partir de `depart`, en avançant de `pas` ; -1 s'il n'y en a aucun. */
  const emplacementSaisissable = (depart: number, pas = 1): number => {
    for (let i = 0; i < TAILLE_SERIE; i++) {
      const e = (((depart + i * pas) % TAILLE_SERIE) + TAILLE_SERIE) % TAILLE_SERIE;
      if (partie.piece(e) && !partie.grisee(e)) return e;
    }
    return -1;
  };
  const premiereLegale = (): void => {
    const p = partie.piece(selection);
    if (!p) return;
    for (let l = 0; l + p.hauteur <= LIGNES; l++) for (let c = 0; c + p.largeur <= COLONNES; c++) if (partie.legale(selection, c, l)) return void Object.assign(curseur, { col: c, ligne: l });
  };
  const bornes = (): void => {
    const p = partie.piece(selection);
    if (!p) return;
    curseur.col = Math.max(0, Math.min(COLONNES - p.largeur, curseur.col));
    curseur.ligne = Math.max(0, Math.min(LIGNES - p.hauteur, curseur.ligne));
  };
  /** Choisit un emplacement (au clavier) : le curseur reste où il est tant que la pièce y tient, sinon il va à sa première position légale. */
  const choisir = (e: number): void => {
    selection = e;
    bornes();
    if (!partie.legale(selection, curseur.col, curseur.ligne)) premiereLegale();
  };
  /** Après une pose : si l'emplacement choisi est vide ou grisé, on passe au suivant qui se saisit. */
  const normaliserSelection = (): void => {
    if (partie.piece(selection) && !partie.grisee(selection)) return;
    const e = emplacementSaisissable(selection + 1);
    if (e >= 0) choisir(e);
  };
  {
    const e = emplacementSaisissable(0);
    if (e >= 0) choisir(e);
  }

  /** Le côté d'une case de la pièce saisie : de sa taille au repos à celle des cases de la grille, en un instant (tout de suite avec « mouvements réduits »). */
  const coteSaisie = (): number => {
    const repos = mep.coteMain;
    const age = o.reduit || !saisie ? 1 : Math.min(1, (performance.now() - saisie.depuis) / 90);
    return repos + (mep.cote - repos) * age;
  };
  /** Le coin haut-gauche de la pièce saisie, en pixels de la mise en page : la case touchée est sous le doigt. */
  const coinSaisi = (cote = coteSaisie()): { x: number; y: number } | null => (saisie ? { x: saisie.x - saisie.u * cote, y: saisie.y - saisie.v * cote } : null);
  /** Le coin haut-gauche de la pièce saisie, en cases de la grille (fractionnaire), à la taille finale des cases. */
  const positionSaisie = (): { cx: number; cy: number } | null => {
    if (!saisie) return null;
    const coin = coinSaisi(mep.cote)!;
    return { cx: (coin.x - mep.grille.x) / mep.cote, cy: (coin.y - mep.grille.y) / mep.cote };
  };
  /** L'ombre aimantée : la position légale la plus proche, à moins d'une case. */
  const aimante = (): { col: number; ligne: number } | null => {
    const pos = positionSaisie();
    if (!pos || !saisie) return null;
    let meilleur: { col: number; ligne: number } | null = null;
    let dist = Infinity;
    for (const col of [Math.floor(pos.cx), Math.ceil(pos.cx)]) {
      for (const ligne of [Math.floor(pos.cy), Math.ceil(pos.cy)]) {
        if (!partie.legale(saisie.emplacement, col, ligne)) continue;
        const d = Math.hypot(col - pos.cx, ligne - pos.cy);
        if (d <= PORTEE_AIMANT && d < dist) {
          dist = d;
          meilleur = { col: col + 0, ligne: ligne + 0 }; // « + 0 » : Math.ceil(−0,2) vaut −0
        }
      }
    }
    return meilleur;
  };

  /** Ces cases s'illuminent puis éclatent ensemble ; elles quittent le dessin. Les yeux sont ceux du dernier `reconstruire`. Rend leur centre, en cases. */
  function effacerCases(indices: readonly number[]): { x: number; y: number } {
    let sx = 0;
    let sy = 0;
    for (const i of indices) {
      const couleur = couleurDeCase(i);
      effacees.push({ col: i % COLONNES, ligne: Math.floor(i / COLONNES), couleur, yeux: casesYeux.has(i), t0: maintenant });
      if (!blocsEffaces.has(couleur)) blocsEffaces.set(couleur, decrirePiece(boitesDeCases([{ col: 0, ligne: 0 }], 0, 0), { couleur, encre: ENCRE }));
      sx += i % COLONNES;
      sy += Math.floor(i / COLONNES);
      poseDe[i] = 0;
    }
    return { x: sx / indices.length + 0.5, y: sy / indices.length + 0.5 };
  }
  /** Ce qui suit toute action qui a changé la partie : la couche de la musique, la fin (`retardFin` : la durée d'une chaîne encore à l'écran), la pièce choisie au clavier. */
  function apresCoup(retardFin: number, retardSon = 0.1): void {
    couche.maj(partie.combo, partie.finie);
    if (partie.finie) {
      tFin = t + Math.ceil(retardFin * 30);
      jouerSon({ son: "fin" }, retardFin + retardSon);
    }
    normaliserSelection();
    bornes();
  }

  /** « Plateau vide ! » : l'accord, l'annonce et les confettis, dans `retard` secondes. */
  function feterPlateauVide(retard: number): void {
    jouerSon({ son: "plateauVide" }, retard > 0.2 ? retard : 0);
    annonces.push({ texte: o.t("hud.plateauVide", { n: BONUS_PLATEAU_VIDE }), t0: maintenant + retard, duree: 1.8, genre: "plateau" });
    if (o.reduit) return;
    const confettis = Array.from({ length: NB_CASES }, (_, i) => ({ col: i % COLONNES, ligne: Math.floor(i / COLONNES), couleur: couleurDeFamille(PIECES[Math.floor(hasard() * PIECES.length)]!.famille) }));
    particules.push(...eclater(confettis, maintenant + retard, hasard, particules.length));
  }

  function poser(emplacement: number, col: number, ligne: number): boolean {
    symboles?.presser();
    const p = partie.piece(emplacement);
    const avant = { combo: partie.combo };
    const pose = partie.poser(emplacement, col, ligne);
    if (!p || !pose) return false;
    actions.push(actionDe(emplacement, col, ligne));
    const index = actions.length; // l'index de la pose + 1
    familles[index - 1] = p.famille;
    for (const c of casesDe(p)) poseDe[(ligne + c.ligne) * COLONNES + col + c.col] = index;
    jouerSon({ son: "pose", cases: p.cases });
    // Une chaîne se montre étape par étape (`symboles.ts`) : ses gains et le plateau vide viennent à leur tour.
    const chaine = pose.etapes.length > 1;
    const vide = pose.plateauVide && !chaine;
    if (pose.n > 0) {
      // Les lignes et les colonnes d'une même pose s'illuminent ensemble, puis éclatent ensemble. Les yeux sont connus avec la nouvelle pièce posée (avant l'effacement).
      reconstruire();
      const lignesPleines: number[] = [];
      for (let i = 0; i < NB_CASES; i++) if ((pose.lignes >> Math.floor(i / COLONNES)) & 1 || (pose.colonnes >> i % COLONNES) & 1) lignesPleines.push(i);
      const centre = effacerCases(lignesPleines);
      gains.push({ texte: `+${chaine ? pose.cases + pose.effacement : pose.gain}`, x: centre.x, y: centre.y, t0: maintenant, grand: vide });
      jouerSon({ son: "effacement", n: pose.n, combo: pose.combo });
      if (pose.combo >= 2) {
        jouerSon({ son: "combo", combo: pose.combo });
        annonces.push({ texte: o.t("hud.combo.annonce", { n: pose.combo }), t0: maintenant, duree: 1.1, genre: "combo" });
      }
      if (pose.combo !== avant.combo) bosseCombo = maintenant;
      if (vide) feterPlateauVide(0.15);
    } else {
      if (pose.comboPerdu) perteCombo = maintenant;
    }
    reconstruire();
    bosseScore = maintenant;
    // La troisième pièce posée : la série suivante arrive (son entrée ne bloque rien).
    if (pose.serieNouvelle && !partie.finie) debutSerie = maintenant;
    symboles?.apresPose(pose);
    apresCoup(symboles?.reste() ?? 0, pose.n > 0 ? 0.45 : 0.1);
    return true;
  }

  const point = (e: PointerEvent): { x: number; y: number } => {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left - decalageBord.x, y: e.clientY - r.top - decalageBord.y };
  };
  /** Où une pièce est posée au repos dans son emplacement : son coin haut-gauche et le côté de ses cases (le même pour toutes les pièces). */
  const reposDe = (emplacement: number, p: Piece): { x: number; y: number; cote: number } => {
    const cote = mep.coteMain;
    const c = mep.centresMain[emplacement]!;
    return { x: c.x - (p.largeur * cote) / 2, y: c.y - (p.hauteur * cote) / 2, cote };
  };
  canvas.addEventListener("pointerdown", (e) => {
    geste();
    if (saisie) return;
    const { x, y } = point(e);
    if (symboles?.appui(x, y)) {
      e.preventDefault();
      canvas.setPointerCapture?.(e.pointerId);
      return;
    }
    const k = mep.emplacements.findIndex((r) => dans(r, x, y));
    const p = k >= 0 ? partie.piece(k) : null;
    if (k < 0 || !p) return; // hors des emplacements, ou un emplacement vide (sa pièce est posée)
    if (partie.grisee(k)) {
      // Une pièce grisée ne se saisit pas : elle ne rentre nulle part.
      jouerSon({ son: "refus" });
      return;
    }
    e.preventDefault();
    canvas.setPointerCapture?.(e.pointerId);
    // La case touchée : le point exact où on a saisi la pièce, ramené dans sa boîte si on a touché son emplacement à côté d'elle. Elle reste sous le doigt pendant tout le glisser.
    const r = reposDe(k, p);
    const u = Math.max(0, Math.min(p.largeur, (x - r.x) / r.cote));
    const v = Math.max(0, Math.min(p.hauteur, (y - r.y) / r.cote));
    saisie = { emplacement: k, x, y, souris: e.pointerType === "mouse", depuis: performance.now(), u, v, x0: x, y0: y, bouge: false };
    selection = k;
    clavier = false;
    retour = null;
    jouerSon({ son: "prise" });
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!saisie) return;
    const { x, y } = point(e);
    saisie.x = x;
    saisie.y = y;
    if (Math.hypot(x - saisie.x0, y - saisie.y0) > SEUIL_GLISSE * mep.cote) saisie.bouge = true;
  });
  const relacher = (pose: boolean): void => {
    if (!saisie) return;
    const s = saisie;
    const p = partie.piece(s.emplacement);
    const cible = pose ? aimante() : null;
    saisie = null;
    if (cible) {
      poser(s.emplacement, cible.col, cible.ligne);
      curseur.col = cible.col;
      curseur.ligne = cible.ligne;
      bornes();
    } else if (p && s.bouge) {
      // La pièce retourne à sa place, sans pénalité : un petit vol de retour et deux notes qui descendent.
      const cote = Math.max(1, mep.cote);
      retour = { depart: { x: s.x - s.u * cote, y: s.y - s.v * cote }, cote, piece: p, emplacement: s.emplacement, t0: maintenant };
      jouerSon({ son: "refus" });
    }
  };
  canvas.addEventListener("pointerup", () => relacher(true));
  canvas.addEventListener("pointercancel", () => relacher(false));

  // --- Le dessin ---
  let policesVues = { valeur: Infinity, etiquette: Infinity };
  const police = (px: number): string => `700 ${Math.round(px)}px ${couleurs.famille}`;
  const policeTexte = (px: number): string => `700 ${Math.round(px)}px ${couleurs.texteFamille}`;
  const hachures = (couleur: string, fond: string): CanvasPattern | null => {
    const c = document.createElement("canvas");
    c.width = c.height = 8;
    const x = c.getContext("2d");
    if (!x) return null;
    x.fillStyle = fond;
    x.fillRect(0, 0, 8, 8);
    x.strokeStyle = couleur;
    x.lineWidth = 2;
    x.beginPath();
    for (const d of [-8, 0, 8]) {
      x.moveTo(d, 8);
      x.lineTo(d + 8, 0);
    }
    x.stroke();
    return g.createPattern(c, "repeat");
  };
  const ombreLegale = hachures(jeton("encre-douce"), couleurs.case);
  const ombreIllegale = hachures(couleurs.terre, couleurs.case);

  const niveauDePanique = (): Niveau => (partie.finie ? 2 : 0);
  const clignement = (cle: number, niveau: Niveau): number => {
    if (o.reduit) return 0;
    let c = clignotements.get(cle);
    if (!c) {
      c = new Clignotement(hasard, maintenant);
      clignotements.set(cle, c);
    }
    return c.valeur(maintenant, niveau);
  };
  /** Les yeux d'une paire posée sur la case `(col, ligne)` de la grille (repère de la grille : cases, y vers le haut), qui regardent vers `cible` (en cases de la grille) si on en a une. */
  function yeuxSurCase(col: number, ligne: number, cible: { x: number; y: number } | null, niveau: Niveau): PoseOeil[] {
    const centre = { x: col + 0.5, y: -(ligne + 0.5) };
    const regard = cible && !o.reduit ? regardVers(centre, { x: cible.x, y: -cible.y }, 0) : { x: 0, y: 0 };
    const x = expressionDe({ niveau, genre: "normal", regard, clignement: clignement(ligne * COLONNES + col, niveau), t: maintenant });
    dernierRegard = { x: x.regardX, y: x.regardY };
    return disposerYeux(centre.x, centre.y, 1, x, maintenant, col * 1.3 + ligne * 2.1);
  }
  /** Une pièce entière (dans son emplacement ou saisie) : ses couches et ses yeux, posés au centre de sa plus grande boîte. `grise` : la pièce ne rentre nulle part (lot B8) — la couleur des cases de départ, des hachures dessus, les yeux inquiets ; elle ne se saisit pas. */
  function pieceEn(p: Piece, x: number, y: number, cote: number, opts: { e?: number; yeux?: boolean; regard?: { x: number; y: number } | null; niveau?: Niveau; grise?: boolean } = {}): void {
    const j = J();
    if (j) {
      const cases = casesDe(p);
      const x0 = x - (p.largeur * cote) / 2;
      const y0 = y - (p.hauteur * cote) / 2;
      j.ombre(g, cases, x0, y0, cote);
      j.corps(g, cases, x0, y0, cote, opts.grise ? j.gris : j.famille(p.famille));
      if (opts.grise) j.hachures(g, cases, x0, y0, cote);
      if (opts.yeux) {
        const c = caseDesYeux(cases);
        const centre = { x: c.col + 0.5 - p.largeur / 2, y: -(c.ligne + 0.5 - p.hauteur / 2) };
        const regard = opts.regard && !o.reduit ? regardVers(centre, opts.regard, 0) : { x: 0, y: 0 };
        const niveau = opts.niveau ?? 0;
        j.visage(g, c, x0, y0, cote, expressionDe({ niveau, genre: "normal", regard, clignement: clignement(-1 - p.id, niveau), t: maintenant }), "normal", niveau, maintenant, p.id * 1.7, opts.grise);
      }
      if (symboles && opts.e !== undefined) symboles.surPiece(opts.e, x0, y0, cote);
      return;
    }
    const boites = boitesDePiece(p);
    const couches = decrirePiece(boites, { couleur: opts.grise ? couleurDepart() : couleurDeFamille(p.famille), encre: ENCRE });
    let yeux: PoseOeil[] | undefined;
    if (opts.yeux) {
      const c = centreDesYeux(boites);
      const regard = opts.regard && !o.reduit ? regardVers(c, opts.regard, 0) : { x: 0, y: 0 };
      const niveau = opts.niveau ?? 0;
      yeux = disposerYeux(c.x, c.y, 1, expressionDe({ niveau, genre: "normal", regard, clignement: clignement(-1 - p.id, niveau), t: maintenant }), maintenant, p.id * 1.7);
    }
    dessinerPiece(g, { x, y, pxParMetre: cote }, couches, yeux);
    if (opts.grise && ombreLegale) {
      // Le grisé se lit à la forme, pas seulement à la couleur : des hachures sur chaque case.
      const x0 = x - (p.largeur * cote) / 2;
      const y0 = y - (p.hauteur * cote) / 2;
      g.save();
      g.globalAlpha = 0.55;
      g.fillStyle = ombreLegale;
      for (const c of casesDe(p)) g.fillRect(x0 + c.col * cote + 1, y0 + c.ligne * cote + 1, cote - 2, cote - 2);
      g.restore();
    }
    if (symboles && opts.e !== undefined) symboles.surPiece(opts.e, x - (p.largeur * cote) / 2, y - (p.hauteur * cote) / 2, cote);
  }
  /** L'ombre à montrer : celle du glisser-déposer (aimantée, toujours légale) ou celle du clavier (légale ou non). */
  function ombreCourante(): { emplacement: number; col: number; ligne: number; legale: boolean } | null {
    if (partie.finie) return null;
    if (saisie) {
      const a = aimante();
      return a ? { emplacement: saisie.emplacement, ...a, legale: true } : null;
    }
    return clavier && partie.piece(selection) ? { emplacement: selection, col: curseur.col, ligne: curseur.ligne, legale: partie.legale(selection, curseur.col, curseur.ligne) } : null;
  }

  /** Une plaque de la charte (bordure et ombre nette, à l'échelle de la plaque) : le score et le combo. Étiquette jamais sous 12 px, valeur jamais sous 18 px. */
  function plaque(r: Rect, fond: string, etiquette: string, valeur: string, opts: { echelle?: number; secousse?: number; carres?: { pleins: number; total: number } } = {}): void {
    const m = metriquesPlaque(r.h);
    g.save();
    g.translate(r.x + r.w / 2 + (opts.secousse ?? 0), r.y + r.h / 2);
    const e = opts.echelle ?? 1;
    g.scale(e, e);
    g.translate(-r.w / 2, -r.h / 2);
    g.fillStyle = couleurs.encre;
    g.fillRect(m.trait, m.trait, r.w, r.h);
    g.fillStyle = fond;
    g.fillRect(0, 0, r.w, r.h);
    g.strokeStyle = couleurs.encre;
    g.lineWidth = m.trait;
    g.strokeRect(m.trait / 2, m.trait / 2, r.w - m.trait, r.h - m.trait);
    g.textBaseline = "alphabetic";
    g.textAlign = "left";
    g.fillStyle = jeton("encre-douce");
    (g as unknown as { letterSpacing: string }).letterSpacing = "1px";
    g.font = policeTexte(m.etiquette);
    policesVues.etiquette = Math.min(policesVues.etiquette, m.etiquette);
    g.fillText(etiquette.toUpperCase(), m.pad, m.pad + m.etiquette * 0.8);
    (g as unknown as { letterSpacing: string }).letterSpacing = "0px";
    g.fillStyle = couleurs.encre;
    let taille = m.valeur;
    const place = r.w - 2 * m.pad - (opts.carres ? opts.carres.total * (m.carre + m.carre * 0.3) + m.pad : 0);
    g.font = police(taille);
    while (taille > VALEUR_MIN && g.measureText(valeur).width > place) g.font = police(--taille);
    policesVues.valeur = Math.min(policesVues.valeur, taille);
    g.fillText(valeur, m.pad, r.h - m.pad * 0.8);
    if (opts.carres) {
      const ecart = Math.round(m.carre * 0.3);
      for (let k = 0; k < opts.carres.total; k++) {
        const x = r.w - m.pad - (m.carre + ecart) * (opts.carres.total - k) + ecart;
        const y = r.h - m.pad - m.carre;
        g.strokeStyle = couleurs.encre;
        g.lineWidth = Math.max(2, Math.round(m.carre / 6));
        g.strokeRect(x + g.lineWidth / 2, y + g.lineWidth / 2, m.carre - g.lineWidth, m.carre - g.lineWidth);
        if (k < opts.carres.pleins) {
          g.fillStyle = couleurs.encre;
          g.fillRect(x + g.lineWidth / 2, y + g.lineWidth / 2, m.carre - g.lineWidth, m.carre - g.lineWidth);
        }
      }
    }
    g.restore();
  }
  /** Une pastille d'annonce (« Combo ×3 ! », « Plus de place ! ») : posée de travers, encre et papier ; plus grande pour un plateau vide (moutarde). */
  function pastille(txt: string, cx: number, cy: number, echelle: number, alpha: number, genre: Annonce["genre"]): void {
    const taille = mep.cote * (genre === "plateau" ? 0.8 : 0.66);
    g.save();
    g.globalAlpha = alpha;
    g.translate(cx, cy);
    g.rotate(genre === "plateau" ? 0.04 : -0.05);
    g.scale(echelle, echelle);
    g.font = police(taille);
    const w = Math.min(mep.grille.w - 8, g.measureText(txt).width + taille * 1.2);
    const h = taille * 1.9;
    const fond = genre === "plateau" ? couleurs.surligne : couleurs.encre;
    g.fillStyle = genre === "plateau" ? couleurs.encre : couleurs.encre;
    g.fillRect(-w / 2 + 4, -h / 2 + 4, w, h);
    g.fillStyle = fond;
    g.fillRect(-w / 2, -h / 2, w, h);
    g.strokeStyle = genre === "plateau" ? couleurs.encre : couleurs.papier;
    g.lineWidth = 2;
    g.strokeRect(-w / 2 + 4, -h / 2 + 4, w - 8, h - 8);
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = genre === "plateau" ? couleurs.encre : couleurs.papier;
    let t2 = taille;
    while (t2 > 10 && g.measureText(txt).width > w - 16) g.font = police((t2 -= 1));
    g.fillText(txt, 0, 2);
    g.restore();
  }
  function carte(r: Rect, fond: string, etiquette: string, actif: boolean): void {
    g.save();
    const j = J();
    if (j) j.carte(g, r);
    else {
    if (actif) {
      g.fillStyle = couleurs.encre;
      g.fillRect(r.x + 2, r.y + 2, r.w, r.h);
    }
    g.fillStyle = fond;
    g.fillRect(r.x, r.y, r.w, r.h);
    g.strokeStyle = couleurs.encre;
    g.lineWidth = 2;
    if (!actif) g.setLineDash([6, 4]);
    g.strokeRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2);
    g.setLineDash([]);
    }
    g.textAlign = "left";
    g.textBaseline = "alphabetic";
    g.fillStyle = jeton("encre-douce");
    const px = Math.max(12, Math.min(18, Math.round(mep.cote * 0.17))); // l'étiquette d'une zone : jamais sous 12 px
    policesVues.etiquette = Math.min(policesVues.etiquette, px);
    g.font = policeTexte(px);
    (g as unknown as { letterSpacing: string }).letterSpacing = "1px";
    g.fillText(etiquette.toUpperCase(), r.x + 12, r.y + ETIQUETTE - 7);
    (g as unknown as { letterSpacing: string }).letterSpacing = "0px";
    g.restore();
  }
  /** Une pièce entre dans son emplacement (lot B8) : 0 → 1 en `DUREE_ARRIVEE`, la suivante `DECALAGE_ARRIVEE` après la précédente ; toujours 1 avec « mouvements réduits ». */
  const arriveeDe = (k: number): number => (o.reduit ? 1 : Math.max(0, Math.min(1, (maintenant - debutSerie - k * DECALAGE_ARRIVEE) / DUREE_ARRIVEE)));
  /** Le plateau des trois pièces : la carte, les trois emplacements (cibles larges), et dans chacun sa pièce — au repos, grisée, saisie (sa place reste en pointillés), qui revient, ou qui arrive. */
  function plateau(): void {
    carte(mep.plateau, couleurs.zone, o.t("hud.pieces"), true);
    const fini = partie.finie;
    mep.emplacements.forEach((r, k) => {
      const p = partie.dernieresPieces[k] ?? null;
      const grise = p !== null && (fini || partie.grisee(k));
      const choisi = clavier && !saisie && !fini && k === selection && p !== null && !grise;
      const j = J();
      if (j) j.emplacement(g, r, p === null, choisi, couleurs.encre, couleurs.surligne);
      else {
      g.save();
      g.fillStyle = couleurs.zoneSuivante;
      g.fillRect(r.x, r.y, r.w, r.h);
      g.strokeStyle = jeton("encre-douce");
      g.globalAlpha = p === null ? 0.35 : 0.7;
      g.lineWidth = 1.5;
      g.setLineDash([5, 4]);
      g.strokeRect(r.x + 0.75, r.y + 0.75, r.w - 1.5, r.h - 1.5);
      g.restore();
      // L'emplacement choisi au clavier ou à la manette : un anneau, plus épais que le pointillé.
      if (choisi) {
        g.save();
        g.strokeStyle = couleurs.surligne;
        g.lineWidth = 4;
        g.strokeRect(r.x + 2, r.y + 2, r.w - 4, r.h - 4);
        g.strokeStyle = couleurs.encre;
        g.lineWidth = 1.5;
        g.strokeRect(r.x - 0.5, r.y - 0.5, r.w + 1, r.h + 1);
        g.restore();
      }
      }
      if (p === null) return;
      const centre = mep.centresMain[k]!;
      const repos = reposDe(k, p);
      if (saisie && saisie.emplacement === k && j) {
        g.save();
        g.globalAlpha = 0.25;
        j.corps(g, casesDe(p), repos.x, repos.y, repos.cote, j.gris);
        g.restore();
      } else if (saisie && saisie.emplacement === k) {
        // Sa place reste en pointillés dans son emplacement pendant qu'on la tient.
        g.save();
        g.strokeStyle = couleurs.texteDouce === couleurs.texte ? couleurs.encre : jeton("encre-douce");
        g.lineWidth = 2;
        g.setLineDash([4, 3]);
        for (const c of casesDe(p)) g.strokeRect(repos.x + c.col * repos.cote + 2, repos.y + c.ligne * repos.cote + 2, repos.cote - 4, repos.cote - 4);
        g.restore();
      } else if (retour && retour.emplacement === k && !o.reduit && maintenant - retour.t0 < DUREE_RETOUR) {
        // Elle est en plein vol de retour : on la dessine plus tard, par-dessus la grille (`volDeRetour`).
      } else {
        // L'arrivée : la pièce monte et grossit en place (elle se saisit déjà, à son emplacement fixe).
        const a = arriveeDe(k);
        const e = 1 - (1 - a) * (1 - a) * (1 - a);
        g.save();
        g.globalAlpha = a < 1 ? Math.min(1, e * 1.4) : 1;
        if (a < 1) {
          g.translate(centre.x, centre.y + (1 - e) * mep.cote * 0.9);
          g.scale(0.55 + 0.45 * e, 0.55 + 0.45 * e);
          g.translate(-centre.x, -centre.y);
        }
        pieceEn(p, centre.x, centre.y, repos.cote, grise ? { e: k, yeux: true, niveau: fini ? 3 : 2, grise: true } : { e: k, yeux: true });
        g.restore();
      }
    });
  }
  /** Du texte sur plusieurs lignes, centré dans un rectangle (la ligne d'aide d'avant la première pose). */
  function texteEnLignes(txt: string, r: Rect, taille: number): void {
    g.font = policeTexte(taille);
    g.textAlign = "center";
    g.textBaseline = "middle";
    const mots = txt.split(" ");
    const lignes: string[] = [];
    let courante = "";
    for (const m of mots) {
      const essai = courante ? `${courante} ${m}` : m;
      if (courante && g.measureText(essai).width > r.w - 16) {
        lignes.push(courante);
        courante = m;
      } else courante = essai;
    }
    lignes.push(courante);
    const hl = taille * 1.35;
    const haut = r.y + r.h / 2 - ((lignes.length - 1) * hl) / 2;
    // Une plaque de papier sous le texte : l'aide reste lisible sur n'importe quel décor.
    const large = Math.max(...lignes.map((l) => g.measureText(l).width)) + taille * 1.6;
    const hauteurPlaque = lignes.length * hl + taille * 0.9;
    g.save();
    g.globalAlpha = 0.9;
    g.fillStyle = couleurs.papier;
    g.fillRect(r.x + r.w / 2 - large / 2, haut - hl / 2 - taille * 0.2, large, hauteurPlaque);
    g.restore();
    g.fillStyle = jeton("encre-douce");
    lignes.forEach((l, i) => g.fillText(l, r.x + r.w / 2, haut + i * hl));
  }

  function dessiner(): void {
    const instant = performance.now();
    maintenant = (instant - t0) / 1000;
    policesVues = { valeur: Infinity, etiquette: Infinity };
    symboles?.avancer();
    const finVisible = partie.finie && !symboles?.reste(); // la chaîne se montre jusqu'au bout avant « Plus de place ! »
    // Les effets finis disparaissent : les cases illuminées éclatent en particules de leur couleur.
    if (effacees.some((c) => illuminationFinie(maintenant - c.t0))) {
      const finies = effacees.filter((c) => illuminationFinie(maintenant - c.t0));
      effacees = effacees.filter((c) => !illuminationFinie(maintenant - c.t0));
      if (!o.reduit) particules.push(...eclater(finies, maintenant, hasard, particules.length));
    }
    particules = particules.filter((p) => maintenant - p.t0 < p.vie);
    while (gains.length > 0 && maintenant - gains[0]!.t0 > DUREE_GAIN) gains.shift();
    while (annonces.length > 0 && maintenant - annonces[0]!.t0 > annonces[0]!.duree) annonces.shift();

    g.clearRect(0, 0, largeur, hauteur);
    compteur?.image();
    const j = J();
    if (j?.decor) j.decor.dessiner(g, maintenant, !!o.reduit);
    else if (decor) decor.dessiner(g, maintenant, !!o.reduit); // le décor du thème, sous tout (lot B5)
    else {
      g.fillStyle = couleurs.ciel; // le ciel du thème, sous tout
      g.fillRect(0, 0, largeur, hauteur);
    }
    g.save();
    g.translate(decalageBord.x, decalageBord.y);
    const { grille, cote } = mep;
    const ombre = ombreCourante();
    // La pièce que la main tient (saisie : toujours dessinée, même quand aucune position légale n'est proche et que l'ombre n'existe pas) ou que l'ombre du clavier déplace.
    const p = saisie ? partie.piece(saisie.emplacement) : ombre ? partie.piece(ombre.emplacement) : null;
    const apercu = p && ombre?.legale ? partie.apercu(ombre.emplacement, ombre.col, ombre.ligne) : null;

    // Le HUD : les plaques du score et du combo (la maquette A).
    const sansEff = Math.min(partie.sansEffacement, POSES_SANS_EFFACEMENT_MAX - 1);
    const carres = partie.combo > 0 ? POSES_SANS_EFFACEMENT_MAX - 1 - sansEff : 0;
    const perdu = perteCombo >= 0 && maintenant - perteCombo < DUREE_PERTE_COMBO;
    const moutarde = partie.combo >= 2;
    plaque(mep.score, couleurs.plaque, o.t("hud.score"), ecrireNombre(partie.score - (symboles?.enAttente() ?? 0)), { echelle: o.reduit ? 1 : 1 + 0.05 * bosse(maintenant - bosseScore) });
    plaque(mep.combo, moutarde || perdu ? couleurs.surligne : couleurs.plaque, o.t("hud.combo"), partie.combo > 0 ? `×${partie.combo}` : "—", {
      echelle: o.reduit ? 1 : 1 + 0.1 * bosse(maintenant - bosseCombo),
      // Un combo perdu se voit sans punir : la plaque se vide en douceur (un léger tremblement qui s'éteint), sans son ni message.
      secousse: perdu && !o.reduit ? Math.sin((maintenant - perteCombo) * 38) * 3 * (1 - (maintenant - perteCombo) / DUREE_PERTE_COMBO) : 0,
      carres: { pleins: carres, total: POSES_SANS_EFFACEMENT_MAX - 1 },
    });
    if (perdu) {
      // Le moutarde s'éclaircit vers le papier pendant que le compteur retombe.
      g.globalAlpha = Math.min(1, (maintenant - perteCombo) / DUREE_PERTE_COMBO);
      g.fillStyle = couleurs.plaque;
      const mc = metriquesPlaque(mep.combo.h);
      g.fillRect(mep.combo.x + mc.trait + 1, mep.combo.y + mc.trait + 1, mep.combo.w - 2 * mc.trait - 2, mep.combo.h - 2 * mc.trait - 2);
      g.globalAlpha = 1;
      g.fillStyle = couleurs.encre;
      g.font = police(mc.valeur);
      g.textAlign = "left";
      g.textBaseline = "alphabetic";
      g.fillText("—", mep.combo.x + mc.pad, mep.combo.y + mep.combo.h - mc.pad * 0.8);
    }

    // L'aide d'avant la première pose.
    if (!symboles && partie.poses === 0 && !partie.finie && mep.aide.h >= 24) {
      g.fillStyle = couleurs.texteDouce;
      texteEnLignes(o.t(o.tactile ? "hud.aide.glisser" : "hud.aide.bureau"), mep.aide, mep.portrait ? (mep.aide.h >= 40 ? 14 : 12) : Math.max(13, Math.min(24, Math.round(mep.cote * 0.2))));
    }

    // Le plateau des trois pièces (lot B8) : trois emplacements, chacun une cible large ; aucune pièce suivante n'est montrée.
    plateau();

    // La grille : les cases vides ; celles que le survol ferait effacer s'éclaircissent.
    if (j) {
      const eclairees: Case[] = [];
      if (apercu) for (let i = 0; i < NB_CASES; i++) if ((apercu.lignes >> Math.floor(i / COLONNES)) & 1 || (apercu.colonnes >> i % COLONNES) & 1) eclairees.push({ col: i % COLONNES, ligne: Math.floor(i / COLONNES) });
      j.grille(g, grille, cote, eclairees, densite);
    } else {
    g.fillStyle = couleurs.fond;
    g.fillRect(grille.x, grille.y, grille.w, grille.h);
    for (let l = 0; l < LIGNES; l++) {
      for (let c = 0; c < COLONNES; c++) {
        const allumee = apercu !== null && ((apercu.lignes >> l) & 1 || (apercu.colonnes >> c) & 1);
        g.fillStyle = allumee ? couleurs.papier : couleurs.case;
        g.fillRect(grille.x + c * cote + 1, grille.y + l * cote + 1, cote - 2, cote - 2);
      }
    }
    }
    // « Plus de place ! » : les rares cases vides clignotent en pointillés.
    if (finVisible && !o.reduit && Math.floor(maintenant * 4) % 2 === 0) {
      g.save();
      g.strokeStyle = couleurs.encre;
      g.lineWidth = 2;
      g.setLineDash([4, 3]);
      for (let l = 0; l < LIGNES; l++) for (let c = 0; c < COLONNES; c++) if (!caseOccupee(partie.grille, c, l)) g.strokeRect(grille.x + c * cote + 3, grille.y + l * cote + 3, cote - 6, cote - 6);
      g.restore();
    }

    // Les cases qui s'effacent : elles s'illuminent (le papier monte sur leur bloc), les yeux de leur pièce se ferment, contents ; puis elles éclatent.
    for (const c of effacees) {
      const age = maintenant - c.t0;
      const x = grille.x + c.col * cote;
      const y = grille.y + c.ligne * cote;
      const couches = blocsEffaces.get(c.couleur);
      if (j) {
        j.corps(g, [{ col: 0, ligne: 0 }], x, y, cote, c.couleur);
        j.lumiere(g, x, y, cote, illumination(age));
        if (c.yeux) j.visage(g, { col: 0, ligne: 0 }, x, y, cote, expressionDe({ niveau: 0, genre: "figee", regard: { x: 0, y: 0 }, clignement: 0, t: maintenant }), "figee", 0, maintenant, 0);
        continue;
      }
      if (couches) dessinerPiece(g, { x, y, pxParMetre: cote }, couches); // la boîte de la case (0, 0) a son centre à (0,5 ; −0,5) : l'origine est le coin haut-gauche de la case
      g.globalAlpha = illumination(age);
      g.fillStyle = couleurs.papier;
      g.fillRect(x + 2, y + 2, cote - 4, cote - 4);
      g.globalAlpha = 1;
      if (c.yeux) {
        g.save();
        placer(g, { x: x + cote / 2, y: y + cote / 2, pxParMetre: cote });
        const poses = disposerYeux(0, 0, 1, expressionDe({ niveau: 0, genre: "figee", regard: { x: 0, y: 0 }, clignement: 0, t: maintenant }), maintenant, 0);
        for (const oeil of poses) {
          g.fillStyle = ENCRE;
          g.fillRect(oeil.x - oeil.rEncre, oeil.y - 0.03, oeil.rEncre * 2, 0.06); // un trait d'encre : l'œil fermé, content
        }
        g.restore();
      }
    }

    // Les blocs posés (les groupes de cases d'une même pose, réunis sans joint), avec leurs yeux : ils regardent la pièce qu'on déplace.
    let cible: { x: number; y: number } | null = null;
    if (p && saisie) {
      const pos = positionSaisie()!;
      cible = { x: pos.cx + p.largeur / 2, y: pos.cy + p.hauteur / 2 };
    } else if (p && ombre) cible = { x: ombre.col + p.largeur / 2, y: ombre.ligne + p.hauteur / 2 };
    dernierRegard = null;
    let paires = 0;
    const niveau = niveauDePanique();
    // En jouets, les cases de départ d'un scénario ne sont pas une pièce : chacune est son propre bloc.
    const blocsDe = (grp: (typeof groupes)[number]): Case[][] => (grp.yeux.length === 0 ? grp.cases.map((c) => [c]) : [grp.cases]);
    if (j) for (const grp of groupes) for (const b of blocsDe(grp)) j.ombre(g, b, grille.x, grille.y, cote);
    for (const grp of groupes) {
      if (j) {
        for (const b of blocsDe(grp)) j.corps(g, b, grille.x, grille.y, cote, grp.couleur);
        for (const c of grp.yeux) {
          const centre = { x: c.col + 0.5, y: -(c.ligne + 0.5) };
          const regard = cible && !o.reduit ? regardVers(centre, { x: cible.x, y: -cible.y }, 0) : { x: 0, y: 0 };
          const x = expressionDe({ niveau, genre: "normal", regard, clignement: clignement(c.ligne * COLONNES + c.col, niveau), t: maintenant });
          dernierRegard = { x: x.regardX, y: x.regardY };
          j.visage(g, c, grille.x, grille.y, cote, x, "normal", niveau, maintenant, c.col * 1.3 + c.ligne * 2.1);
        }
        paires += grp.yeux.length;
        continue;
      }
      const yeux = grp.yeux.flatMap((c) => yeuxSurCase(c.col, c.ligne, cible, niveau));
      paires += grp.yeux.length;
      dessinerPiece(g, { x: grille.x, y: grille.y, pxParMetre: cote }, grp.couches, yeux);
    }
    nbPaires = paires;

    // Les lignes et colonnes qui seraient effacées : un anneau moutarde doublé de papier (la forme, pas seulement la couleur).
    if (apercu) {
      for (let l = 0; l < LIGNES; l++) {
        for (let c = 0; c < COLONNES; c++) {
          if (!((apercu.lignes >> l) & 1 || (apercu.colonnes >> c) & 1)) continue;
          const x = grille.x + c * cote;
          const y = grille.y + l * cote;
          if (j) {
            j.anneau(g, x, y, cote, couleurs.surligne);
            continue;
          }
          g.strokeStyle = couleurs.surligne;
          g.lineWidth = 3;
          g.strokeRect(x + 2.5, y + 2.5, cote - 5, cote - 5);
          g.strokeStyle = couleurs.papier;
          g.lineWidth = 1;
          g.strokeRect(x + 4.5, y + 4.5, cote - 9, cote - 9);
        }
      }
    }
    // L'ombre : hachurée (un motif, ni transparence ni dégradé), aimantée à la case.
    if (p && ombre && j) j.fantome(g, casesDe(p), grille.x + ombre.col * cote, grille.y + ombre.ligne * cote, cote, j.famille(p.famille), ombre.legale, couleurs.terre);
    else if (p && ombre) {
      g.fillStyle = (ombre.legale ? ombreLegale : ombreIllegale) ?? couleurs.case;
      for (const c of casesDe(p)) g.fillRect(grille.x + (ombre.col + c.col) * cote + 2, grille.y + (ombre.ligne + c.ligne) * cote + 2, cote - 4, cote - 4);
    }
    if (!j) {
      g.strokeStyle = couleurs.trait;
      g.lineWidth = 3;
      g.strokeRect(grille.x - 1.5, grille.y - 1.5, grille.w + 3, grille.h + 3);
    }

    // Les particules : de petits carrés de la couleur de la ligne qui s'est effacée.
    for (const part of particules) {
      const e = etatParticule(part, maintenant);
      if (!e) continue;
      const px = grille.x + e.x * cote;
      const py = grille.y + e.y * cote;
      const s = e.taille * cote;
      g.save();
      g.globalAlpha = e.alpha;
      g.translate(px, py);
      g.rotate(e.rot);
      if (j) {
        j.eclat(g, s, part.couleur, Math.floor(part.vie * 100));
        g.restore();
        continue;
      }
      g.fillStyle = part.couleur;
      g.fillRect(-s / 2, -s / 2, s, s);
      g.strokeStyle = ENCRE;
      g.lineWidth = 1;
      g.strokeRect(-s / 2, -s / 2, s, s);
      g.restore();
    }

    symboles?.dessiner();

    // La pièce qui revient à son emplacement (relâchée hors d'un endroit valide) : un petit vol, par-dessus la grille.
    if (retour && !o.reduit && maintenant - retour.t0 < DUREE_RETOUR && partie.piece(retour.emplacement) === retour.piece) {
      const repos = reposDe(retour.emplacement, retour.piece);
      const q = (maintenant - retour.t0) / DUREE_RETOUR;
      const e = 1 - (1 - q) * (1 - q);
      const cote2 = retour.cote + (repos.cote - retour.cote) * e;
      pieceEn(retour.piece, retour.depart.x + (repos.x - retour.depart.x) * e + (retour.piece.largeur * cote2) / 2, retour.depart.y + (repos.y - retour.depart.y) * e + (retour.piece.hauteur * cote2) / 2, cote2, { e: retour.emplacement, yeux: true });
    }
    // La pièce saisie : à la taille des cases, SOUS le doigt, au point exact où on l'a touchée ; ses yeux regardent l'ombre.
    tenueDessinee = !!(p && saisie);
    if (p && saisie) {
      const cotePiece = coteSaisie();
      const coin = coinSaisi(cotePiece)!;
      const regard = ombre ? { x: ombre.col + p.largeur / 2, y: ombre.ligne + p.hauteur / 2 } : null;
      const centre = { x: coin.x + (p.largeur * cotePiece) / 2, y: coin.y + (p.hauteur * cotePiece) / 2 };
      const versOmbre = regard ? { x: regard.x - (centre.x - grille.x) / cote, y: -(regard.y - (centre.y - grille.y) / cote) } : null;
      pieceEn(p, centre.x, centre.y, cotePiece, { e: saisie.emplacement, yeux: true, regard: versOmbre });
    }

    // Les gains à l'endroit de l'effacement (autocollant moutarde), les annonces.
    for (const gain of gains) {
      const e = etatGain(gain, maintenant);
      if (!e) continue;
      const taille = cote * (gain.grand ? 0.62 : 0.5);
      g.save();
      g.globalAlpha = e.alpha;
      g.translate(grille.x + e.x * cote, grille.y + (o.reduit ? gain.y : e.y) * cote);
      g.rotate(-0.06);
      g.scale(o.reduit ? 1 : e.echelle, o.reduit ? 1 : e.echelle);
      g.font = police(taille);
      g.textAlign = "center";
      g.textBaseline = "middle";
      const w = g.measureText(gain.texte).width + taille * 0.9;
      const h = taille * 1.5;
      g.fillStyle = couleurs.encre;
      g.fillRect(-w / 2 + 2, -h / 2 + 2, w, h);
      g.fillStyle = couleurs.surligne;
      g.fillRect(-w / 2, -h / 2, w, h);
      g.strokeStyle = couleurs.encre;
      g.lineWidth = 2;
      g.strokeRect(-w / 2 + 1, -h / 2 + 1, w - 2, h - 2);
      g.fillStyle = couleurs.encre;
      g.fillText(gain.texte, 0, 1);
      g.restore();
    }
    const centreGrille = { x: grille.x + grille.w / 2, y: grille.y + grille.h / 2 };
    for (const a of annonces) {
      const e = etatAnnonce(a, maintenant);
      if (e) pastille(a.texte, centreGrille.x, centreGrille.y + (a.genre === "combo" ? -cote * 1.6 : a.genre === "plateau" ? -cote * 0.4 : 0), o.reduit ? 1 : e.echelle, e.alpha, a.genre);
    }
    // « Plus de place ! » : environ 1 s avant l'écran de fin.
    if (finVisible) pastille(o.t("fin.plusDePlace"), centreGrille.x, centreGrille.y, 1, 1, "fin");
    g.restore();
  }
  symboles?.brancher({ g, o, couleurs, mep: () => mep, maintenant: () => maintenant, police, policeTexte, poseDe, familles, gains, annonces, jouerSon, effacerCases, reconstruire, feterPlateauVide, ombre: () => ombreCourante(), couleurDe: (f) => (f ? couleurDeFamille(f) : couleurDepart()), jeton, peindreCase: (f, x, y, cote) => { const couleur = f ? couleurDeFamille(f) : couleurDepart(); const j = J(); if (j) j.corps(g, [{ col: 0, ligne: 0 }], x, y, cote, couleur); else dessinerPiece(g, { x, y, pxParMetre: cote }, decrirePiece(boitesDeCases([{ col: 0, ligne: 0 }], 0, 0), { couleur, encre: ENCRE })); }, tuileJouet: (special, x, y, cote, famille) => { const j = J(); j?.tuile(g, special, x, y, cote, famille); return !!j; }, anneauJouet: (x, y, cote, couleur) => { const j = J(); j?.anneau(g, x, y, cote, couleur); return !!j; } });
  // `?debug` (hors production, avec le style jouet) : « Avant / Après » et les images par seconde.
  const compteur = style && new URLSearchParams(location.search).has("debug")
    ? style.debug(hote, () => {
        jouet = !jouet;
        blocsEffaces.clear();
        effacees = [];
        particules = [];
        reconstruire();
        return jouet;
      })
    : null;
  const ecrireNombre = (n: number): string => formaterNombre(n, o.langue);

  // `?scenario=partage` (lot B4) : les poses du résultat d'exemple, appliquées d'emblée et sans effets (l'écran de fin s'ouvre dessus) ; la partie est alors donnée pour finie.
  const exempleFin = !!extra.exemple;
  extra.exemple?.({ partie, actions, familles, poseDe });
  if (exempleFin) {
    symboles?.relire();
    reconstruire();
  }

  // La porte des tests de navigateur (`?debug`, jamais en production) : son code est dans `porte.ts`, avec les essais (un joueur ne le charge pas) ; la scène ne lui prête que de quoi lire.
  const fermerPorte = extra.porte?.({
    canvas, partie, symboles, sons, annonces, gains, ombreCourante, reposDe, coteSaisie, coinSaisi, ecrireNombre,
    lire: () => ({ maintenant, mep, decalageBord, saisie, tenueDessinee, policesVues, effacees, particules, nbPaires, dernierRegard, selection: clavier ? selection : null, decor: decor !== null, couche: couche.actif(), arrivee: o.reduit ? 1 : Math.max(0, Math.min(1, (maintenant - debutSerie) / (DUREE_ARRIVEE + 2 * DECALAGE_ARRIVEE))) }),
  });

  return {
    avancer() {
      t++;
      // Le bot Diamant (`&bot`) : une pose toutes les `cadence` ticks, tant qu'on ne tient pas une pièce. Les poses passent par `poser`, comme celles d'un joueur : mêmes effets, mêmes sons, même rediffusion.
      // Lot B8b : il s'arrête après `PIECES_DU_DIAMANT` pièces (le nombre de pièces du seuil du Diamant) : la partie est alors donnée pour finie, une seconde après, sur le score du moment.
      if (bot && !partie.finie && !saisie && partie.poses < PIECES_DU_DIAMANT && t % cadence === 0) {
        const coup = bot.coup(partie);
        if (coup) poser(coup.emplacement, coup.col, coup.ligne);
      }
      if (bot && !partie.finie && partie.poses >= PIECES_DU_DIAMANT && tArretBot < 0) tArretBot = t;
    },
    // La partie est finie pour le kit une seconde après la dernière pose possible : « Plus de place ! » reste à l'écran.
    finie: () => (partie.finie && tFin >= 0 && t - tFin >= TICKS_PLUS_DE_PLACE) || (exempleFin && t >= 1) || (tArretBot >= 0 && t - tArretBot >= TICKS_PLUS_DE_PLACE),
    // Lot B6 : la partie est jouée, « Plus de place ! » est encore à l'écran : le kit fait retomber la musique avant l'écran de fin.
    finEnCours: () => partie.finie && tFin >= 0,
    action(id) {
      if (id.startsWith("pose:")) {
        const [e, c, l] = id.slice(5).split(":").map(Number);
        poser(e!, c!, l!);
        return;
      }
      if (partie.finie) return;
      geste();
      // Choisir l'emplacement : les touches 1 à 3, ou les boutons d'épaule (de pièce en pièce, en sautant les emplacements vides et les pièces grisées).
      if (id === "piece1" || id === "piece2" || id === "piece3") {
        const e = Number(id.slice(5)) - 1;
        if (partie.piece(e) && !partie.grisee(e)) {
          clavier = true;
          choisir(e);
        }
        return;
      }
      if (id === "pieceAvant" || id === "pieceApres") {
        const pas = id === "pieceApres" ? 1 : -1;
        const e = emplacementSaisissable(selection + pas, pas);
        clavier = true;
        if (e >= 0) choisir(e);
        return;
      }
      if (!partie.piece(selection) || partie.grisee(selection)) normaliserSelection();
      if (!partie.piece(selection) || partie.grisee(selection)) return;
      if (id === "poser") {
        clavier = true;
        poser(selection, curseur.col, curseur.ligne);
        return;
      }
      clavier = true;
      if (id === "gauche") curseur.col--;
      else if (id === "droite") curseur.col++;
      else if (id === "haut") curseur.ligne--;
      else if (id === "bas") curseur.ligne++;
      bornes();
    },
    // Ce que lit un lecteur d'écran (la plaque du kit, cachée à la vue : le HUD est dessiné par la scène) : le score et le combo.
    hud: () => ({ principal: ecrireScore(partie.score, o.t, o.langue), secondaire: partie.combo > 0 ? o.t("hud.combo.lecteur", { n: partie.combo }) : "" }),
    resultat: () => {
      const r = partie.resultat() ?? { score: partie.score, combo: partie.comboMax, poses: partie.poses, raison: "bloquee" as const };
      return { score: VARIANTE.score(r), rediffusion: enregistrer(contenu, actions) };
    },
    // Lot B5 : plus de fantôme (seed § 5). Le kit appelle encore cette méthode (son bouton est caché par `blocks.css`, la touche G et le réglage « Fantôme » existent) : elle ne fait rien.
    fantome() {},
    ...(symboles ? { bilan: () => symboles.bilan() } : {}),
    dessiner,
    detruire() {
      symboles?.detruire();
      compteur?.retirer();
      couche.arreter();
      removeEventListener("keydown", geste);
      observateur.disconnect();
      canvas.remove();
      fermerPorte?.();
    },
  };
}
