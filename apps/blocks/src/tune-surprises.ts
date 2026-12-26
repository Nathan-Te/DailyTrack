import { BONUS_PLATEAU_VIDE, COLONNES, type Contenu, LIGNES, NB_CASES, type Pose, TAILLE_SERIE } from "@cdj/blocks-sim";
import {
  type Annonce,
  COMBINAISONS,
  configSurprises,
  type ConfigSurprises,
  contenuDeChaine,
  type CoupDePouvoir,
  departDe,
  dureteConseillee,
  type Element,
  ELEMENTS,
  enregistrerSurprises,
  estSpecial,
  type Fusion,
  fusionDe,
  GRANDE_CHAINE,
  type Etape,
  MASQUE_A,
  MASQUE_B,
  NOM_CHAINE,
  NOM_FUSION,
  OCTET_DONNER,
  OCTET_POUVOIR,
  OCTET_REGLER,
  OCTET_TOUR,
  OPTIONS_PAR_DEFAUT,
  octetsDeConfig,
  PartieSurprises,
  type PoseSurprises,
  RESERVE_MAX,
  RYTHME_MAX,
  RYTHME_MIN,
  RYTHME_PAR_DEFAUT,
  type Special,
  specialDeCase,
  voisines,
} from "@cdj/blocks-sim/surprises";
import { dans, disposer, type Disposition, type Rect } from "./miseEnPage";
import type { Greffe, OutilsScene } from "./scene";
import { dessinerIcone } from "./surprisesIcones";
import "./tune-surprises.css";

// LES SURPRISES À L'ESSAI (lot B9) : la greffe posée sur la vraie scène de Blocks et le panneau `?debug&pouvoirs`. À la demande, **absent de la construction de production** (`corps.ts`, `test/horsProduction.test.ts`), jamais classé.
// Règles : `@cdj/blocks-sim/surprises` ; détail : `docs/regles/blocks/surprises.md`. La simulation donne toute la chaîne d'un coup ; ici on la MONTRE étape par étape, et la pose suivante la termine aussitôt : elle ne bloque jamais.
// Les textes de ce prototype sont ici, hors des catalogues (textes définitifs : lot B10).

const TEXTES = {
  fr: {
    bombe: "Bombe", eclair: "Éclair", etoile: "Étoile", peinture: "Peinture", aimant: "Aimant", tourner: "Tourner", echanger: "Échanger", marteau: "Marteau", case: "Case seule",
    dans: "dans {n} séries", prochaine: "à la prochaine série", remplace: "remplacera {x}", chaine: "Chaîne ×{n}", total: "Chaîne ×{n}  +{x}", quoi: { bombe: "Efface-la : elle détruit tout autour", eclair: "Efface-le : sa ligne et sa colonne partent", etoile: "Efface-la : tous les points doublent", peinture: "Efface-la : toute sa couleur part", aimant: "Efface-le : tout tombe vers le bas" }, fusions: { megabombe: "Mégabombe", supereclair: "Superéclair", superetoile: "Superétoile" }, quoiFusion: { megabombe: "Deux bombes collées : une explosion géante", supereclair: "Collés : trois lignes et trois colonnes partent", superetoile: "Étoile collée : les points triplent" }, grande: "Grande chaîne ×{n} !", meilleure: "Meilleure chaîne", chaineCourte: "×{n}", record: "{n}, ta plus longue ici !", scenarioFusion: "Pose le domino en bas : regarde les symboles collés", puis: " puis ", va: "{x}  +{n}", bloque: "Plus de place : joue un pouvoir !", vide: "Plateau vide ! +{n}",
    faire: { tourner: "Touche une pièce à tourner", echanger: "Touche tes pièces pour les changer", marteau: "Touche une case à retirer", case: "Touche une case vide" }, encore: "Touche encore la pièce pour la tourner", domino: "Pose le domino dans le trou, en bas",
  },
  en: {
    bombe: "Bomb", eclair: "Lightning", etoile: "Star", peinture: "Paint", aimant: "Magnet", tourner: "Rotate", echanger: "Swap", marteau: "Hammer", case: "Single cell",
    dans: "in {n} sets", prochaine: "next set", remplace: "will replace {x}", chaine: "Chain ×{n}", total: "Chain ×{n}  +{x}", quoi: { bombe: "Clear it: it blows up all around", eclair: "Clear it: its row and column go", etoile: "Clear it: all points double", peinture: "Clear it: its whole color goes", aimant: "Clear it: everything falls down" }, fusions: { megabombe: "Mega bomb", supereclair: "Super lightning", superetoile: "Super star" }, quoiFusion: { megabombe: "Two bombs side by side: a giant blast", supereclair: "Side by side: three rows and columns go", superetoile: "Star side by side: points triple" }, grande: "Big chain ×{n}!", meilleure: "Best chain", chaineCourte: "×{n}", record: "{n}, your longest here!", scenarioFusion: "Drop the domino at the bottom: watch the paired symbols", puis: " then ", va: "{x}  +{n}", bloque: "No room: play a power!", vide: "Board cleared! +{n}",
    faire: { tourner: "Tap a piece to rotate", echanger: "Tap your pieces to swap them", marteau: "Tap a cell to remove", case: "Tap an empty cell" }, encore: "Tap the piece again to rotate it", domino: "Drop the domino in the gap at the bottom",
  },
} as const;

/** Le panneau d'essai : un outil de Nathan, en français seulement, comme ceux des autres jeux. */
const PANNEAU = {
  nomPanneau: "Surprises à l'essai", ouvrir: "Essai", fermer: "Fermer", familleA: "Blocs spéciaux", familleB: "Pouvoirs", lesDeux: "Les deux",
  rythme: "Toutes les {n} pièces", nomRythme: "Rythme : pièces entre deux surprises", donner: "Donner maintenant", durete: "Pièces", duretes: ["Comme le jeu", "Un peu dures", "Dures", "Très dures"], options: ["De plus en plus fréquentes", "Symboles collés plus forts"], nomDonner: "Donner maintenant : {x}",
} as const;

const estScenarioDEssai = (nom: string | null | undefined): nom is string => nom === NOM_CHAINE || nom === NOM_FUSION;

/** `?debug&pouvoirs=A|B|AB`, `&options=0…3` (1 : accéléré, 2 : combinaisons), `&rythme=3…30`, `&durete=0…3` (sinon la conseillée), `&sans=bombe,marteau`. Sans valeur : les deux familles. `?scenario=chaine|fusion` seul : la famille A. */
export function configDeLAdresse(adresse: string): ConfigSurprises {
  const q = new URLSearchParams(adresse);
  const f = (q.get("pouvoirs") ?? (estScenarioDEssai(q.get("scenario")) ? "A" : "")).toUpperCase();
  const masque = f === "A" ? MASQUE_A : f === "B" ? MASQUE_B : MASQUE_A | MASQUE_B;
  const sans = (q.get("sans") ?? "").split(",");
  const elements = ELEMENTS.reduce((m, e, i) => (sans.includes(e) ? m & ~(1 << i) : m), masque);
  const durete = q.get("durete");
  return configSurprises(elements, Number(q.get("rythme")) || RYTHME_PAR_DEFAUT, durete ? Number(durete) : dureteConseillee(elements), q.has("options") ? Number(q.get("options")) : OPTIONS_PAR_DEFAUT);
}
/** Le contenu de `?scenario=chaine|fusion`, ou `null` : la partie du jour demandé. */
export function contenuEssaye(adresse: string): Contenu | null {
  const nom = new URLSearchParams(adresse).get("scenario");
  return estScenarioDEssai(nom) ? contenuDeChaine(nom) : null;
}
/** La plus longue chaîne depuis que la page est ouverte : rien n'est gardé dans le navigateur (l'essai n'a pas de record). */
let recordChaine = 0;

/** Le temps entre deux étapes de la chaîne (s) : il raccourcit quand elle s'allonge. */
export const delaiEtape = (k: number): number => Math.max(0.22, 0.4 - 0.03 * k);
const DUREE_CHUTE = 0.2;
const DUREE_ECLAT = 0.62;
/** Le temps où un symbole touché sur la grille s'explique (s). */
const DUREE_EXPLICATION = 3;
/** La bande des surprises, au téléphone en portrait. */
const HAUTEUR_BANDE = 64;
const BOUTON = 44;

/** La mise en page du jeu, avec toujours une place pour la bande (la zone de l'aide). Au petit téléphone, la grille cède un peu de hauteur. */
export function disposerAvecBande(largeur: number, hauteur: number): Disposition {
  const m = disposer(largeur, hauteur);
  if (!m.portrait || m.aide.h >= HAUTEUR_BANDE) return m;
  const p = disposer(largeur, hauteur - HAUTEUR_BANDE);
  if (!p.portrait) return m;
  const bas = (r: Rect): Rect => ({ ...r, y: r.y + HAUTEUR_BANDE });
  const centre = (c: { x: number; y: number }): { x: number; y: number } => ({ x: c.x, y: c.y + HAUTEUR_BANDE });
  return { ...p, plateau: bas(p.plateau), emplacements: [bas(p.emplacements[0]), bas(p.emplacements[1]), bas(p.emplacements[2])], centresMain: [centre(p.centresMain[0]), centre(p.centresMain[1]), centre(p.centresMain[2])], aide: { ...p.aide, h: p.aide.h + HAUTEUR_BANDE } };
}

export interface PorteSurprises {
  etat(): { reserve: string[]; portes: (string | null)[]; symboles: number; annonce: Annonce | null; sursis: boolean; bande: string; meilleure: number; prevision: string[]; arme: string | null; reste: number; rythme: number; elements: number; durete: number };
  /** En coordonnées de la mise en page (celles de la scène). */
  reserve(): Rect[];
}

export function greffer(contenu: Contenu, adresse: string): Greffe {
  const depart = configDeLAdresse(adresse);
  const chaineDEssai = estScenarioDEssai(contenu.scenario);
  const partie = new PartieSurprises(contenu, depart, departDe(contenu));
  let s: OutilsScene;
  let T: (typeof TEXTES)["fr" | "en"] = TEXTES.fr;

  /** Les symboles que l'écran montre sur la grille : en retard sur la partie tant que la chaîne se déroule. */
  const symboles: (Special | null)[] = Array.from(partie.cases, specialDeCase);
  let file: Etape[] = [];
  let rangEtape = 0;
  let prochaine = 0;
  let attente = 0;
  let finChaine: { total: number; vide: boolean } | null = null;
  let chute: { t0: number; blocs: { de: number; vers: number; pose: number; special: Special | null }[] } | null = null;
  let eclats: { genre: Special; fusion: Fusion | null; avec: number; origine: number; cases: number[]; t0: number; teinte: string }[] = [];
  let compteur: { n: number; t0: number; genre: Etape["genre"]; fusion: Fusion | null } = { n: 0, t0: -9, genre: "lignes", fusion: null };
  /** Quand la dernière grande chaîne se fête. */
  let fete = -9;
  /** Le pouvoir choisi dans la réserve, en attente de sa cible ; -1 : aucun. */
  let arme = -1;
  let geste: { x: number; y: number; x0: number; y0: number; reserve: number; dejaArme: boolean } | null = null;
  let curseur = { col: 3, ligne: 3, visible: false };
  let recu = -9;
  let explique: { pos: number; t0: number } | null = null;
  let secousse = -9;
  let force = 1;
  let vue: { cle: string; pose: PoseSurprises | null } = { cle: "", pose: null };
  let avant: { portes: PartieSurprises["portes"]; annonce: Annonce | null } = { portes: [], annonce: null };

  // --- La chaîne, étape par étape ---
  const poserChute = (): void => {
    if (!chute) return;
    for (const b of chute.blocs) {
      s.poseDe[b.vers] = b.pose;
      symboles[b.vers] = b.special;
    }
    chute = null;
    s.reconstruire();
  };
  const tomber = (chutes: Etape["chutes"], t0: number): void => {
    if (chutes.length === 0) return;
    const blocs = chutes.map(([de, vers]) => ({ de, vers, pose: s.poseDe[de]!, special: symboles[de]! }));
    for (const b of blocs) {
      s.poseDe[b.de] = 0;
      symboles[b.de] = null;
    }
    chute = { t0, blocs };
    s.reconstruire();
  };
  const montrerEtape = (e: Etape): void => {
    poserChute();
    const t = s.maintenant();
    // La couleur de la goutte se lit avant que ses cases partent (la sienne est déjà partie : celle d'une case qu'elle emporte, sinon le rouge).
    const teintePeinte = e.genre === "peinture" && e.cases.length > 0 ? familleEn(e.cases[0]!) : s.couleurs.terre;
    if (e.cases.length > 0) {
      const c = s.effacerCases(e.cases);
      for (const i of e.cases) symboles[i] = null;
      // Un effet écrit son nom au-dessus de son symbole : son gain monte à côté.
      const col = e.origine % COLONNES;
      const lieu = e.genre === "lignes" ? c : { x: col + (col < 5 ? 2 : -1), y: (e.origine >> 3) + 1.3 };
      s.gains.push({ texte: `+${e.points}`, x: Math.max(1, Math.min(COLONNES - 1, lieu.x)), y: lieu.y, t0: t, grand: false });
      s.reconstruire();
    }
    if (e.genre !== "lignes") {
      eclats.push({ genre: e.genre, fusion: e.fusion, avec: e.avec, origine: e.origine, cases: e.cases, t0: t, teinte: teintePeinte });
      // Un gain encore affiché là où le nom de l'effet s'écrit monte d'un cran.
      const x = (e.origine % COLONNES) + 0.5;
      const y = (e.origine >> 3) - 0.45;
      for (const v of s.gains) if (v.t0 < t && Math.abs(v.x - x) < 2 && Math.abs(v.y - y) < 1.7) v.y = y - 0.6;
    }
    tomber(e.chutes, t + (e.genre === "lignes" ? 0.14 : 0));
    attente = Math.max(0, attente - e.points);
    compteur = { n: e.rang, t0: t, genre: e.genre, fusion: e.fusion };
    if (e.fusion) for (const i of [e.origine, e.avec]) if (e.fusion !== "superetoile" || i === e.origine) symboles[i] = null;
    // Le son monte d'un demi-ton à chaque étape, au-dessus de celui du combo ; la bombe ajoute un coup sourd.
    s.jouerSon({ son: "effacement", n: Math.min(4, 1 + Math.floor(e.cases.length / 4)), combo: Math.max(1, partie.combo) + e.rang });
    if (e.genre === "bombe" || e.fusion === "supereclair") {
      s.jouerSon({ son: "pose", cases: 9 });
      secousse = t;
      force = e.fusion ? 2 : 1;
    }
  };
  const finirChaine = (): void => {
    if (!finChaine) return;
    const t = s.maintenant();
    const { total, vide } = finChaine;
    finChaine = null;
    attente = 0;
    if (rangEtape >= GRANDE_CHAINE) {
      // La fête : des rayons, une annonce qui reste un peu, l'accord du plateau vide.
      fete = t;
      s.annonces.push({ texte: T.grande.replace("{n}", String(rangEtape)), t0: t, duree: 1.7, genre: "plateau" });
      s.gains.push({ texte: `+${total}`, x: COLONNES / 2, y: LIGNES / 2 + 1.6, t0: t + 0.15, grand: true });
      if (!vide) s.jouerSon({ son: "plateauVide" });
    } else if (rangEtape >= 2) {
      s.annonces.push({ texte: T.total.replace("{n}", String(rangEtape)).replace("{x}", String(total)), t0: t, duree: 1.3, genre: "plateau" });
      s.jouerSon({ son: "combo", combo: Math.min(12, partie.combo + rangEtape) });
    }
    if (vide) {
      s.annonces.push({ texte: T.vide.replace("{n}", String(BONUS_PLATEAU_VIDE)), t0: t + 0.3, duree: 1.6, genre: "plateau" });
      s.jouerSon({ son: "plateauVide" });
    }
  };
  /** Programme la suite d'une action : la première étape est déjà à l'écran. */
  const derouler = (coup: { etapes: Etape[]; chaine: number; grilleVide: boolean }): void => {
    const [, ...suite] = coup.etapes;
    if (suite.length === 0) return;
    file = suite;
    rangEtape = 0;
    prochaine = s.maintenant() + 0.34;
    attente = coup.chaine - coup.etapes[0]!.points + (coup.grilleVide ? BONUS_PLATEAU_VIDE : 0);
    finChaine = { total: coup.chaine, vide: coup.grilleVide };
  };
  const avancer = (): void => {
    const t = s.maintenant();
    if (chute && t - chute.t0 >= DUREE_CHUTE) poserChute();
    if (t < prochaine) return;
    const e = file.shift();
    if (e) {
      montrerEtape(e);
      rangEtape = e.rang;
      prochaine = t + delaiEtape(e.rang) + (e.chutes.length > 0 ? 0.1 : 0);
    } else finirChaine();
    eclats = eclats.filter((x) => t - x.t0 < DUREE_ECLAT);
    if (explique && t - explique.t0 > DUREE_EXPLICATION) explique = null;
  };
  const reste = (): number => (file.length === 0 && !finChaine ? 0 : Math.max(0, prochaine - s.maintenant()) + file.reduce((n, e) => n + delaiEtape(e.rang) + 0.1, 0) + 0.3);
  const presser = (): void => {
    while (file.length > 0) {
      const e = file.shift()!;
      rangEtape = e.rang;
      montrerEtape(e);
    }
    poserChute();
    finirChaine();
    avant = { portes: [...partie.portes], annonce: partie.annonce() };
  };

  // --- Les pouvoirs ---
  const refuser = (): void => s.jouerSon({ son: "refus" });
  const armer = (k: number): void => {
    arme = k >= 0 && k < partie.reserve.length && !partie.finie ? k : -1;
    curseur.visible = false;
    if (arme >= 0) s.jouerSon({ son: "prise" });
  };
  const jouer = (cible: number): void => {
    const k = arme;
    presser();
    const coup: CoupDePouvoir | null = k >= 0 ? partie.jouerPouvoir(k, cible) : null;
    if (!coup) return refuser();
    arme = -1;
    curseur.visible = false;
    s.actions.push(OCTET_POUVOIR + k, cible);
    s.jouerSon({ son: "pose", cases: coup.pouvoir === "marteau" ? 9 : 1 });
    if (coup.pouvoir === "case") {
      s.poseDe[cible] = s.actions.length;
      s.familles[s.actions.length - 1] = "petite";
      s.reconstruire();
    }
    const premiere = coup.etapes[0];
    if (premiere) {
      const c = s.effacerCases(premiere.cases);
      for (const i of premiere.cases) symboles[i] = null;
      if (premiere.points > 0) {
        s.gains.push({ texte: `+${premiere.points}`, x: c.x, y: c.y, t0: s.maintenant(), grand: false });
        s.jouerSon({ son: "effacement", n: 1, combo: partie.combo });
      }
      s.reconstruire();
      derouler(coup);
    }
    s.apresCoup(reste());
  };
  const tournerEncore = (e: number): void => {
    if (!partie.tournerEncore(e)) return;
    s.actions.push(OCTET_TOUR + e);
    s.jouerSon({ son: "prise" });
    s.apresCoup(0);
  };

  // --- La bande : ce qui arrive, la réserve, la consigne ---
  let bande: Rect = { x: 0, y: 0, w: 0, h: 0 };
  let cadres: Rect[] = [];
  let bouton: HTMLButtonElement | null = null;
  let panneau: HTMLElement | null = null;
  const placer = (m: Disposition): void => {
    const a = m.aide;
    const essai = adresse.includes("pouvoirs");
    if (m.portrait) {
      bande = { x: 0, y: a.y, w: a.w - (essai ? BOUTON + 6 : 0), h: Math.min(84, a.h) };
      const c = Math.min(bande.h - 12, 60);
      cadres = Array.from({ length: RESERVE_MAX }, (_, k) => ({ x: bande.x + bande.w - 6 - (RESERVE_MAX - k) * (c + 6) + 6, y: bande.y + (bande.h - c) / 2, w: c, h: c }));
    } else {
      bande = { x: a.x, y: a.y, w: a.w, h: Math.min(a.h - (essai ? BOUTON + 6 : 0), 230) };
      const c = Math.min((bande.w - 18) / 2, bande.h * 0.42, 84);
      cadres = Array.from({ length: RESERVE_MAX }, (_, k) => ({ x: bande.x + 6 + k * (c + 6), y: bande.y + bande.h - c - 6, w: c, h: c }));
    }
    if (bouton) {
      const r = m.portrait ? { x: bande.w + 6, y: bande.y + (bande.h - BOUTON) / 2 } : { x: a.x, y: bande.y + bande.h + 6 };
      bouton.style.left = `calc(max(8px, env(safe-area-inset-left)) + ${r.x}px)`;
      bouton.style.top = `calc(max(8px, env(safe-area-inset-top)) + ${r.y}px)`;
    }
  };
  /** Le texte de la bande : une consigne, la chaîne en cours, ou la prochaine surprise (son icône devant). */
  const dire = (): { texte: string; element: Element | null; fort: boolean } => {
    const a = partie.annonce();
    if (arme >= 0) return { texte: T.faire[partie.reserve[arme]!], element: partie.reserve[arme]!, fort: true };
    if (reste() > 0 && s.maintenant() - compteur.t0 < 1) {
      const element = compteur.genre === "lignes" ? null : compteur.genre;
      return { texte: (compteur.n < 2 || compteur.fusion) && element ? `${compteur.fusion ? T.fusions[compteur.fusion] : T[element]} !` : T.chaine.replace("{n}", String(compteur.n)), element, fort: true };
    }
    const p = previsionCourante();
    const effets = p?.etapes.filter((e) => e.genre !== "lignes") ?? [];
    if (effets.length > 0) {
      const noms = effets.slice(0, 3).map((e) => (e.fusion ? T.fusions[e.fusion] : T[e.genre as Special])).join(T.puis) + (effets.length > 3 ? "…" : "");
      return { texte: T.va.replace("{x}", noms).replace("{n}", String(p!.gain)), element: effets[0]!.genre as Special, fort: true };
    }
    const touche = explique && symboles[explique.pos];
    if (touche) return { texte: collage(explique!.pos) ? T.quoiFusion[collage(explique!.pos)!.fusion] : T.quoi[touche], element: touche, fort: false };
    if (partie.sursis) return { texte: T.bloque, element: null, fort: true };
    if (chaineDEssai && partie.poses === 0) return { texte: contenu.scenario === NOM_FUSION ? T.scenarioFusion : T.domino, element: null, fort: true };
    if (partie.tournantes.some((x, e) => x && partie.piece(e))) return { texte: T.encore, element: "tourner", fort: false };
    // Une pièce qui attend porte un symbole : on dit ce qu'il fait.
    const special = partie.portes.find((x, e) => x && partie.piece(e))?.special;
    if (special) return { texte: T.quoi[special], element: special, fort: false };
    if (!a) return { texte: "—", element: null, fort: false };
    const quand = a.dans <= 1 ? T.prochaine : T.dans.replace("{n}", String(a.dans));
    const texte = [`${T[a.element]} ${quand}`, ...(a.remplace ? [T.remplace.replace("{x}", T[a.remplace])] : [])].join(" · ");
    return { texte, element: a.element, fort: a.dans <= 1 };
  };
  const ecrire = (texte: string, r: Rect, taille: number): void => {
    const { g } = s;
    let px = taille;
    let lignes: string[] = [];
    for (; px >= 11; px--) {
      g.font = s.policeTexte(px);
      lignes = [];
      for (const m of texte.split(" ")) {
        const l = lignes.at(-1);
        if (l !== undefined && g.measureText(`${l} ${m}`).width <= r.w) lignes[lignes.length - 1] = `${l} ${m}`;
        else lignes.push(m);
      }
      if (lignes.length * px * 1.25 <= r.h && lignes.every((l) => g.measureText(l).width <= r.w)) break;
    }
    g.textAlign = "left";
    g.textBaseline = "middle";
    g.fillStyle = s.couleurs.encre;
    lignes.forEach((l, i) => g.fillText(l, r.x, r.y + r.h / 2 + (i - (lignes.length - 1) / 2) * px * 1.25));
  };
  const dessinerBande = (): void => {
    const { g, couleurs } = s;
    const t = s.maintenant();
    const m = s.mep();
    const avecReserve = (partie.config.elements & MASQUE_B) !== 0 || partie.reserve.length > 0;
    const d = dire();
    g.save();
    g.fillStyle = d.fort ? couleurs.surligne : couleurs.papier;
    g.fillRect(bande.x, bande.y, bande.w, bande.h);
    g.strokeStyle = couleurs.encre;
    g.lineWidth = 2;
    g.strokeRect(bande.x + 1, bande.y + 1, bande.w - 2, bande.h - 2);
    const finTexte = m.portrait ? (avecReserve ? cadres[0]!.x : bande.x + bande.w) - 8 : bande.x + bande.w - 8;
    const hTexte = m.portrait || !avecReserve ? bande.h : cadres[0]!.y - bande.y;
    const ic = Math.min(40, hTexte - 12);
    if (d.element && estSpecial(d.element)) tuile(d.element, bande.x + 8 + ic / 2, bande.y + hTexte / 2, ic, null);
    else if (d.element) dessinerIcone(g, d.element, bande.x + 8 + ic / 2, bande.y + hTexte / 2, ic, couleurs.encre, couleurs.terre);
    const x = bande.x + 8 + (d.element ? ic + 8 : 0);
    ecrire(d.texte, { x, y: bande.y + 4, w: finTexte - x, h: hTexte - 8 }, m.portrait ? 16 : Math.max(13, Math.min(22, m.cote * 0.22)));
    if (avecReserve) cadres.forEach((r, k) => {
      const pouvoir = partie.reserve[k];
      const part = k === 0 && partie.annonce()?.remplace;
      g.fillStyle = arme === k ? couleurs.papier : couleurs.zoneSuivante;
      g.fillRect(r.x, r.y, r.w, r.h);
      g.lineWidth = arme === k ? 4 : 2;
      g.strokeStyle = part ? couleurs.terre : couleurs.encre;
      g.setLineDash(pouvoir ? [] : [4, 3]);
      g.strokeRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2);
      g.setLineDash([]);
      if (!pouvoir) return;
      const neuf = k === partie.reserve.length - 1 ? Math.max(0, 1 - (t - recu) / 0.5) : 0;
      const appel = partie.sursis && !s.o.reduit ? 0.12 * Math.sin(t * 9) : 0;
      const taille = r.w * 0.8 * (1 + appel + (s.o.reduit ? 0 : 0.5 * neuf));
      dessinerIcone(g, pouvoir, r.x + r.w / 2, r.y + r.h / 2, taille, couleurs.encre, couleurs.surligne);
    });
    g.restore();
  };

  // --- Les symboles et les éclats ---
  /** La tuile d'un symbole : chaque effet a sa couleur, la même sur la grille, dans la bande, dans la prévision et dans l'éclat. La goutte prend la couleur de la famille qu'elle effacera. */
  const teinte = (x: Special): string => (x === "bombe" ? s.couleurs.terre : x === "aimant" ? couleur("diamant") : x === "peinture" ? s.couleurs.papier : x === "eclair" ? s.couleurs.surligne : s.couleurs.encre);
  const teintes = new Map<string, string>();
  const couleur = (nom: string): string => {
    if (!teintes.has(nom)) teintes.set(nom, s.jeton(nom));
    return teintes.get(nom)!;
  };
  const tuile = (special: Special, x: number, y: number, cote: number, famille: string | null, reflet = false): void => {
    const { g, couleurs } = s;
    const c = cote * 0.86;
    g.save();
    g.fillStyle = couleurs.encre;
    g.fillRect(x - c / 2, y - c / 2, c, c);
    const b = Math.max(1.5, cote * 0.05);
    g.fillStyle = teinte(special);
    g.fillRect(x - c / 2 + b, y - c / 2 + b, c - 2 * b, c - 2 * b);
    if (reflet && !s.o.reduit) {
      // Un reflet passe de temps en temps : la case se remarque sans clignoter.
      const k = ((s.maintenant() * 0.45 + x * 0.004) % 1) * 3 - 0.5;
      if (k < 1.5) {
        g.beginPath();
        g.rect(x - c / 2 + b, y - c / 2 + b, c - 2 * b, c - 2 * b);
        g.clip();
        g.globalAlpha = 0.45;
        g.fillStyle = couleurs.papier;
        g.beginPath();
        const d = x - c / 2 + k * c;
        g.moveTo(d, y - c / 2);
        g.lineTo(d + c * 0.22, y - c / 2);
        g.lineTo(d - c * 0.18, y + c / 2);
        g.lineTo(d - c * 0.4, y + c / 2);
        g.fill();
        g.globalAlpha = 1;
      }
    }
    const [encre, accent] = special === "etoile" ? [couleurs.papier, couleurs.surligne] : special === "eclair" ? [couleurs.encre, couleurs.papier] : special === "peinture" ? [famille ?? s.couleurs.terre, couleurs.papier] : [couleurs.encre, special === "bombe" ? couleurs.surligne : couleurs.papier];
    dessinerIcone(g, special, x, y, c * 0.92, encre, accent);
    g.restore();
  };
  const familleEn = (i: number): string => {
    const p = s.poseDe[i]!;
    return s.couleurDe(p > 0 ? (s.familles[p - 1] ?? null) : null);
  };
  /** Ce que la pose sous l'ombre déclencherait : calculé une fois par position, sur une copie. */
  const previsionCourante = (): PoseSurprises | null => {
    const o = reste() > 0 ? null : s.ombre();
    if (!o?.legale) return null;
    const cle = [partie.poses, partie.reserve.length, o.emplacement, o.col, o.ligne, partie.piece(o.emplacement)?.id, partie.portes[o.emplacement]?.special].join();
    if (vue.cle !== cle) vue = { cle, pose: partie.copie().poser(o.emplacement, o.col, o.ligne) };
    return vue.pose;
  };
  /** Les cases qu'un effet emportera, dans sa couleur : un voile et un cadre ; l'aimant : des flèches vers le bas. */
  const marquer = (cases: readonly number[], fond: string): void => {
    const { g, couleurs } = s;
    const { grille, cote } = s.mep();
    const pouls = s.o.reduit ? 0.45 : 0.4 + 0.12 * Math.sin(s.maintenant() * 6);
    for (const i of cases) {
      const x = grille.x + (i % COLONNES) * cote;
      const y = grille.y + (i >> 3) * cote;
      g.globalAlpha = pouls;
      g.fillStyle = fond;
      g.fillRect(x + 1, y + 1, cote - 2, cote - 2);
      g.globalAlpha = 1;
      g.lineWidth = Math.max(4, cote * 0.12);
      g.strokeStyle = couleurs.encre;
      g.strokeRect(x + 4, y + 4, cote - 8, cote - 8);
      g.lineWidth = Math.max(2, cote * 0.06);
      g.strokeStyle = fond;
      g.strokeRect(x + 4, y + 4, cote - 8, cote - 8);
    }
  };
  const flechesBas = (k: number, alpha: number): void => {
    const { g, couleurs } = s;
    const { grille, cote } = s.mep();
    g.globalAlpha = alpha;
    g.lineCap = "round";
    for (let c = 0; c < COLONNES; c++) for (let l = 0; l < 3; l++) {
      const x = grille.x + (c + 0.5) * cote;
      const y = grille.y + ((((l + k) / 3 + (c % 2) * 0.12) % 1) * (LIGNES - 0.6) + 0.1) * cote;
      for (const [epais, teint] of [[0.2, couleurs.encre], [0.1, couleur("diamant")]] as const) {
        g.lineWidth = cote * epais;
        g.strokeStyle = teint;
        g.beginPath();
        g.moveTo(x - cote * 0.2, y);
        g.lineTo(x, y + cote * 0.2);
        g.lineTo(x + cote * 0.2, y);
        g.stroke();
      }
    }
    g.globalAlpha = 1;
  };
  /** Le symbole collé à celui de `pos` qui l'amplifie, sur la grille montrée. */
  const collage = (pos: number): { fusion: Fusion; avec: number } | null => {
    if (!(partie.config.options & COMBINAISONS)) return null;
    for (const avec of voisines(pos)) {
      const [a, b] = [symboles[pos], symboles[avec]];
      const fusion = a && b ? fusionDe(a, b) : null;
      if (fusion === "superetoile" && a !== "etoile") continue; // c'est l'étoile qui triple
      if (fusion) return { fusion, avec };
    }
    return null;
  };
  /** Un trait relie deux symboles collés qui s'amplifient : on voit la paire avant qu'elle parte. */
  const dessinerCollages = (): void => {
    if (!(partie.config.options & COMBINAISONS)) return;
    const { g, couleurs } = s;
    const { grille, cote } = s.mep();
    const large = cote * (s.o.reduit ? 0.16 : 0.16 + 0.05 * Math.sin(s.maintenant() * 5));
    g.save();
    for (let i = 0; i < NB_CASES; i++) for (const v of voisines(i)) {
      const [a, b] = [symboles[i], symboles[v]];
      if (v < i || !a || !b || !fusionDe(a, b)) continue;
      const [ax, ay] = [grille.x + ((i & 7) + 0.5) * cote, grille.y + ((i >> 3) + 0.5) * cote];
      const [mx, my] = [grille.x + (((i & 7) + (v & 7)) / 2 + 0.5) * cote, grille.y + (((i >> 3) + (v >> 3)) / 2 + 0.5) * cote];
      const bord = cote * 0.05;
      g.lineWidth = cote * 0.07;
      g.strokeStyle = couleurs.surligne;
      g.strokeRect(ax - cote / 2 + bord, ay - cote / 2 + bord, (v === i + 1 ? 2 : 1) * cote - 2 * bord, (v === i + 1 ? 1 : 2) * cote - 2 * bord);
      // Un « + » sur la jointure.
      for (const [t, teint] of [[1.5, couleurs.encre], [1, couleurs.papier]] as const) {
        g.fillStyle = teint;
        const b = large * t;
        const e = large * 0.34 * (t > 1 ? 2.4 : 1);
        g.fillRect(mx - b, my - e, 2 * b, 2 * e);
        g.fillRect(mx - e, my - b, 2 * e, 2 * b);
      }
    }
    g.restore();
  };
  /** La zone d'un symbole seul, sans tenir compte de la chaîne : montrée quand on le touche. */
  const zoneDe = (special: Special, pos: number): number[] => Array.from({ length: NB_CASES }, (_, i) => i).filter((i) => {
    const [dl, dc] = [Math.abs((i >> 3) - (pos >> 3)), Math.abs((i & 7) - (pos & 7))];
    const fusion = collage(pos)?.fusion;
    if (fusion === "supereclair") return dl <= 1 || dc <= 1;
    if (special === "bombe") return fusion === "megabombe" ? dl <= 2 && dc <= 2 : dl <= 1 && dc <= 1;
    if (special === "eclair") return dl === 0 || dc === 0;
    return special === "peinture" ? s.poseDe[i] !== 0 && familleEn(i) === familleEn(pos) : i === pos;
  });
  const dessinerPrevision = (): void => {
    const { g } = s;
    const p = previsionCourante();
    const { grille } = s.mep();
    g.save();
    g.beginPath();
    g.rect(grille.x, grille.y, grille.w, grille.h);
    g.clip();
    if (p) {
      let aimant = false;
      for (const e of p.etapes) {
        if (e.genre === "aimant") aimant = true;
        // Après l'aimant, les cases ont bougé : on ne montre que ce qui est vrai avant la chute.
        if (!aimant && e.genre !== "lignes") marquer(e.cases, e.genre === "peinture" ? couleurPeinte(p, e.origine) : teinte(e.genre));
      }
      if (aimant) flechesBas(s.o.reduit ? 0 : s.maintenant() * 1.2, 0.9);
    } else if (explique && symboles[explique.pos] && !s.ombre()) {
      const x = symboles[explique.pos]!;
      if (x === "aimant") flechesBas(s.o.reduit ? 0 : s.maintenant() * 1.2, 0.9);
      else marquer(zoneDe(x, explique.pos), x === "peinture" ? familleEn(explique.pos) : teinte(x));
    }
    g.restore();
  };
  /** La couleur que la goutte en `pos` effacera : celle de la pièce tenue si la goutte est dessus. */
  const couleurPeinte = (p: PoseSurprises, pos: number): string => {
    const porte = partie.portes[p.emplacement];
    const dessus = porte && (p.ligne + (porte.case >> 3)) * COLONNES + p.col + (porte.case & 7) === pos;
    return dessus ? s.couleurDe(p.piece.famille) : familleEn(pos);
  };
  /** Un éclair brisé de `a` à `b`, déterministe : ses angles viennent de `graine`. */
  const zigzag = (ax: number, ay: number, bx: number, by: number, graine: number, largeur: number): void => {
    const { g, couleurs } = s;
    const n = 9;
    const pas = (i: number): number => (i === 0 || i === n ? 0 : (((graine * 37 + i * 53) % 17) / 8 - 1) * largeur);
    for (const [epais, teint] of [[1, couleurs.encre], [0.62, couleurs.surligne], [0.26, couleurs.papier]] as const) {
      g.lineWidth = largeur * epais;
      g.strokeStyle = teint;
      g.beginPath();
      for (let i = 0; i <= n; i++) {
        const [x, y] = [ax + ((bx - ax) * i) / n, ay + ((by - ay) * i) / n];
        const [dx, dy] = ay === by ? [0, pas(i)] : [pas(i), 0];
        if (i === 0) g.moveTo(x, y);
        else g.lineTo(x + dx, y + dy);
      }
      g.stroke();
    }
  };
  const dessinerEclat = (e: (typeof eclats)[number], t: number): void => {
    const { g, couleurs } = s;
    const { grille, cote } = s.mep();
    const k = Math.max(0, Math.min(1, (t - e.t0) / DUREE_ECLAT));
    const x = grille.x + ((e.origine % COLONNES) + 0.5) * cote;
    const y = grille.y + ((e.origine >> 3) + 0.5) * cote;
    const sortie = 1 - Math.max(0, (k - 0.55) / 0.45);
    g.save();
    g.beginPath();
    g.rect(grille.x, grille.y, grille.w, grille.h);
    g.clip();
    g.lineJoin = "round";
    g.globalAlpha = sortie;
    if (e.genre === "bombe" && e.fusion !== "supereclair") {
      // Une boule de feu en étoile, puis une onde.
      const grand = e.fusion ? 1.7 : 1;
      const r = cote * grand * (0.5 + 1.35 * Math.sqrt(Math.min(1, k * 2)));
      for (const [part, teint] of [[1.08, couleurs.encre], [1, s.couleurs.terre], [0.72, couleurs.surligne], [0.4, couleurs.papier]] as const) {
        g.beginPath();
        for (let i = 0; i < 24; i++) {
          const a = (i * Math.PI) / 12 + k * 0.3;
          const q = r * part * (i % 2 ? 0.74 : 1);
          if (i === 0) g.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
          else g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
        }
        g.closePath();
        g.fillStyle = teint;
        g.fill();
      }
      g.lineWidth = cote * 0.16 * (1 - k) + 1;
      g.strokeStyle = couleurs.papier;
      g.beginPath();
      g.arc(x, y, cote * grand * (0.6 + 2.4 * k), 0, 2 * Math.PI);
      g.stroke();
    } else if (e.genre === "eclair" || e.fusion === "supereclair") {
      const long = cote * COLONNES * Math.min(1, k * 5 + 0.15);
      const graine = s.o.reduit ? 1 : Math.floor((t - e.t0) * 18);
      for (const v of e.fusion ? [-cote, 0, cote] : [0]) for (const d of [-1, 1]) {
        zigzag(x, y + v, x + d * long, y + v, graine + d + v, cote * 0.3);
        zigzag(x + v, y, x + v, y + d * long, graine + 3 * d + v, cote * 0.3);
      }
    } else if (e.genre === "peinture") {
      // Une goutte part vers chaque case de la couleur, puis s'y écrase.
      const vol = s.o.reduit ? 1 : Math.min(1, k / 0.45);
      for (const i of e.cases) {
        const cx = grille.x + ((i % COLONNES) + 0.5) * cote;
        const cy = grille.y + ((i >> 3) + 0.5) * cote;
        const px = x + (cx - x) * vol;
        const py = y + (cy - y) * vol - Math.sin(vol * Math.PI) * cote * 0.8;
        const rayon = cote * (vol < 1 ? 0.2 : 0.46);
        g.fillStyle = couleurs.encre;
        g.beginPath();
        g.arc(px, py, rayon + 2, 0, 2 * Math.PI);
        g.fill();
        g.fillStyle = e.teinte;
        g.beginPath();
        g.arc(px, py, rayon, 0, 2 * Math.PI);
        g.fill();
      }
    } else if (e.genre === "aimant") flechesBas(s.o.reduit ? 0 : k * 3, sortie);
    else {
      // L'étoile : des rayons tournent sur toute la grille.
      g.globalAlpha = 0.55 * sortie;
      g.fillStyle = couleurs.surligne;
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5 + (s.o.reduit ? 0 : k * 0.7);
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + Math.cos(a) * cote * 12, y + Math.sin(a) * cote * 12);
        g.lineTo(x + Math.cos(a + 0.26) * cote * 12, y + Math.sin(a + 0.26) * cote * 12);
        g.fill();
      }
    }
    g.restore();
    g.save();
    g.globalAlpha = sortie;
    const rebond = e.fusion ? 1.6 : s.o.reduit ? 1.2 : 1.15 + 0.45 * Math.sin(Math.min(1, k * 2.2) * Math.PI);
    tuile(e.genre, x, y, cote * rebond, e.teinte);
    g.font = s.police(cote * (e.genre === "etoile" ? 0.6 : e.fusion ? 0.46 : 0.36));
    g.textAlign = "center";
    g.textBaseline = "middle";
    const nom = e.genre === "etoile" ? (e.fusion ? "×3" : "×2") : `${e.fusion ? T.fusions[e.fusion] : T[e.genre]} !`;
    const h = cote * (e.genre === "etoile" ? 0.85 : 0.56);
    const w = g.measureText(nom).width + cote * 0.35;
    const cx = Math.max(grille.x + w / 2, Math.min(grille.x + grille.w - w / 2, x));
    const cy = y - cote * 1.05 < grille.y ? y + cote * 1.05 : y - cote * 1.05;
    g.fillStyle = couleurs.encre;
    g.fillRect(cx - w / 2, cy - h / 2, w, h);
    g.fillStyle = e.genre === "etoile" ? couleurs.surligne : couleurs.papier;
    g.fillText(nom, cx, cy + 1);
    g.restore();
  };
  /** La fête d'une grande chaîne : des rayons tournent derrière l'annonce, un peu plus d'une seconde. */
  const dessinerFete = (t: number): void => {
    const k = (t - fete) / 1.3;
    if (k < 0 || k >= 1) return;
    const { g, couleurs } = s;
    const { grille } = s.mep();
    const [x, y] = [grille.x + grille.w / 2, grille.y + grille.h / 2];
    g.save();
    g.beginPath();
    g.rect(grille.x, grille.y, grille.w, grille.h);
    g.clip();
    g.globalAlpha = 0.6 * Math.min(1, (1 - k) * 2.5);
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8 + (s.o.reduit ? 0 : k * 0.8);
      g.fillStyle = i % 2 ? couleurs.surligne : couleurs.papier;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + Math.cos(a) * grille.w, y + Math.sin(a) * grille.w);
      g.lineTo(x + Math.cos(a + 0.2) * grille.w, y + Math.sin(a + 0.2) * grille.w);
      g.fill();
    }
    g.restore();
  };
  /** Une bombe secoue le canevas, un instant (jamais avec « mouvements réduits »). */
  const secouer = (t: number): void => {
    const k = (t - secousse) / 0.28;
    const vif = k >= 0 && k < 1 && !s.o.reduit;
    s.g.canvas.style.transform = vif ? `translate(${(Math.sin(k * 31) * 5 * force * (1 - k)).toFixed(1)}px, ${(Math.cos(k * 27) * 4 * force * (1 - k)).toFixed(1)}px)` : "";
  };
  const caseSous = (x: number, y: number): number => {
    const { grille, cote } = s.mep();
    return dans(grille, x, y) ? Math.floor((y - grille.y) / cote) * COLONNES + Math.floor((x - grille.x) / cote) : -1;
  };
  const surCase = (): boolean => partie.reserve[arme] === "marteau" || partie.reserve[arme] === "case";
  const dessinerCible = (): void => {
    if (arme < 0) return;
    const { g, couleurs } = s;
    const { grille, cote, emplacements } = s.mep();
    g.save();
    g.strokeStyle = couleurs.surligne;
    g.lineWidth = 4;
    if (!surCase()) for (const e of partie.reserve[arme] === "tourner" ? partie.cibles(arme) : [0, 1, 2].filter((k) => partie.piece(k))) {
      const r = emplacements[e]!;
      g.strokeRect(r.x + 2, r.y + 2, r.w - 4, r.h - 4);
    }
    const i = geste ? caseSous(geste.x, geste.y) : curseur.visible ? curseur.ligne * COLONNES + curseur.col : -1;
    if (surCase() && i >= 0) {
      const x = grille.x + (i % COLONNES) * cote;
      const y = grille.y + (i >> 3) * cote;
      g.strokeStyle = partie.cibles(arme).includes(i) ? couleurs.surligne : couleurs.terre;
      g.lineWidth = 5;
      g.strokeRect(x + 2, y + 2, cote - 4, cote - 4);
      dessinerIcone(g, partie.reserve[arme]!, x + cote / 2, y + cote / 2 - (geste ? cote * 1.1 : 0), cote, couleurs.encre, couleurs.surligne);
    }
    g.restore();
  };

  const touches = (e: KeyboardEvent): void => {
    if (e.repeat || (e.target as HTMLElement | null)?.closest?.(".surprises-panneau")) return;
    if (e.code === "Digit4" || e.code === "Digit5") armer(arme === Number(e.code.slice(5)) - 4 ? -1 : Number(e.code.slice(5)) - 4);
    else if (e.code === "KeyT") tournerEncore(partie.tournantes.findIndex((x, k) => x && partie.piece(k) !== null));
  };

  // --- Le panneau d'essai (en français, comme les outils des autres jeux) ---
  const monterPanneau = (): void => {
    const el = <K extends keyof HTMLElementTagNameMap>(nom: K, texte = "", classe = ""): HTMLElementTagNameMap[K] => {
      const e = document.createElement(nom);
      e.textContent = texte;
      if (classe) e.className = classe;
      return e;
    };
    const p = (panneau = el("section", "", "surprises-panneau"));
    p.hidden = true;
    p.setAttribute("aria-label", PANNEAU.nomPanneau);
    const rangee = (...n: Node[]): void => {
      const r = el("div", "", "surprises-rangee");
      r.append(...n);
      p.append(r);
    };
    /** `durete` : un choix du panneau ; sans lui, celui de l'adresse, sinon la dureté conseillée pour ces éléments. */
    const appliquer = (elements: number, rythme: number, durete?: number, options = partie.config.options): void => {
      const choisie = durete ?? (new URL(location.href).searchParams.has("durete") ? partie.config.durete : undefined);
      const c = configSurprises(elements, rythme, choisie ?? dureteConseillee(elements), options);
      partie.regler(c);
      s.actions.push(OCTET_REGLER, ...octetsDeConfig(c));
      // L'adresse suit : « Recommencer » et un rechargement gardent le réglage.
      const url = new URL(location.href);
      const familles = `${elements & MASQUE_A ? "A" : ""}${elements & MASQUE_B ? "B" : ""}` || "AB";
      url.searchParams.set("pouvoirs", familles);
      url.searchParams.set("rythme", String(c.rythme));
      url.searchParams.set("options", String(c.options));
      if (choisie !== undefined) url.searchParams.set("durete", String(c.durete));
      const masque = (familles.includes("A") ? MASQUE_A : 0) | (familles.includes("B") ? MASQUE_B : 0);
      url.searchParams.set("sans", ELEMENTS.filter((_, i) => masque & (1 << i) && !(c.elements & (1 << i))).join(","));
      history.replaceState(null, "", url);
      montrer();
    };
    const fermer = el("button", PANNEAU.fermer);
    fermer.type = "button";
    fermer.onclick = () => (p.hidden = true);
    rangee(el("strong", PANNEAU.nomPanneau), fermer);
    const familles = ([[PANNEAU.familleA, MASQUE_A], [PANNEAU.familleB, MASQUE_B], [PANNEAU.lesDeux, MASQUE_A | MASQUE_B]] as const).map(([nom, masque]) => {
      const b = el("button", nom);
      b.type = "button";
      b.onclick = () => appliquer(masque, partie.config.rythme);
      return { b, masque };
    });
    rangee(...familles.map((f) => f.b));
    const curseurRythme = el("input");
    Object.assign(curseurRythme, { type: "range", min: String(RYTHME_MIN), max: String(RYTHME_MAX), step: String(TAILLE_SERIE) });
    const texteRythme = el("span");
    curseurRythme.setAttribute("aria-label", PANNEAU.nomRythme);
    curseurRythme.oninput = () => (texteRythme.textContent = PANNEAU.rythme.replace("{n}", curseurRythme.value));
    curseurRythme.onchange = () => appliquer(partie.config.elements, Number(curseurRythme.value));
    rangee(texteRythme, curseurRythme);
    const duretes = PANNEAU.duretes.map((nom, d) => {
      const b = el("button", nom);
      b.type = "button";
      b.onclick = () => appliquer(partie.config.elements, partie.config.rythme, d);
      return b;
    });
    rangee(el("span", PANNEAU.durete), ...duretes);
    const options = PANNEAU.options.map((nom, i) => {
      const c = el("input");
      c.type = "checkbox";
      c.onchange = () => appliquer(partie.config.elements, partie.config.rythme, undefined, partie.config.options ^ (1 << i));
      const l = el("label");
      l.append(c, nom);
      return { c, l };
    });
    rangee(...options.map((x) => x.l));
    const coches = ELEMENTS.map((e, i) => {
      const c = el("input");
      c.type = "checkbox";
      c.onchange = () => appliquer(c.checked ? partie.config.elements | (1 << i) : partie.config.elements & ~(1 << i), partie.config.rythme);
      const l = el("label");
      l.append(c, TEXTES.fr[e]);
      const b = el("button", PANNEAU.donner);
      b.type = "button";
      b.setAttribute("aria-label", PANNEAU.nomDonner.replace("{x}", TEXTES.fr[e]));
      b.onclick = () => {
        presser();
        arme = -1;
        if (!partie.donner(e)) return refuser();
        s.actions.push(OCTET_DONNER + i);
        recu = s.maintenant();
        s.apresCoup(0);
        p.hidden = true;
      };
      rangee(l, b);
      return c;
    });
    const montrer = (): void => {
      const { elements, rythme } = partie.config;
      for (const f of familles) f.b.setAttribute("aria-pressed", String((elements & MASQUE_A ? MASQUE_A : 0) + (elements & MASQUE_B ? MASQUE_B : 0) === f.masque));
      curseurRythme.value = String(rythme);
      texteRythme.textContent = PANNEAU.rythme.replace("{n}", String(rythme));
      duretes.forEach((b, d) => b.setAttribute("aria-pressed", String(d === partie.config.durete)));
      options.forEach(({ c }, i) => (c.checked = (partie.config.options & (1 << i)) !== 0));
      coches.forEach((c, i) => (c.checked = (elements & (1 << i)) !== 0));
    };
    montrer();
    bouton = el("button", PANNEAU.ouvrir, "surprises-ouvrir");
    bouton.type = "button";
    bouton.onclick = () => (p.hidden = !p.hidden);
    s.hote.append(bouton, p);
  };

  return {
    partie,
    brancher(o) {
      s = o;
      T = TEXTES[o.o.langue];
      addEventListener("keydown", touches);
      if (adresse.includes("pouvoirs")) monterPanneau();
      placer(o.mep());
      const porte: PorteSurprises = {
        etat: () => ({ reserve: [...partie.reserve], portes: partie.portes.map((x) => x?.special ?? null), symboles: symboles.filter(Boolean).length + (chute?.blocs.filter((b) => b.special).length ?? 0), annonce: partie.annonce(), sursis: partie.sursis, bande: dire().texte, meilleure: partie.meilleureChaine, prevision: previsionCourante()?.etapes.map((e) => e.genre) ?? [], arme: arme < 0 ? null : partie.reserve[arme]!, reste: reste(), ...partie.config }),
        reserve: () => cadres,
      };
      (window as unknown as { __surprises?: PorteSurprises }).__surprises = porte;
    },
    disposer(l, h) {
      const m = disposerAvecBande(l, h);
      placer(m);
      return m;
    },
    presser,
    apresPose(p: Pose) {
      const pose = p as PoseSurprises;
      const porte = avant.portes[pose.emplacement];
      if (porte) symboles[(pose.ligne + (porte.case >> 3)) * COLONNES + pose.col + (porte.case & 7)] = porte.special;
      for (const i of pose.etapes[0]?.cases ?? []) symboles[i] = null;
      arme = -1;
      derouler(pose);
      if (pose.serieNouvelle && avant.annonce?.dans === 1 && !partie.finie) {
        const quand = s.maintenant() + reste() + 0.15;
        recu = quand;
        s.annonces.push({ texte: `${T[avant.annonce.element]} !`, t0: quand, duree: 1, genre: "combo" });
      }
    },
    gainDe: (p) => ((p as PoseSurprises).etapes.length > 1 ? p.cases + p.effacement : p.gain),
    enAttente: () => attente,
    reste,
    appui(x, y) {
      if (partie.finie) return false;
      const k = cadres.findIndex((r) => dans(r, x, y));
      if (k >= 0 && partie.reserve[k]) {
        geste = { x, y, x0: x, y0: y, reserve: k, dejaArme: arme === k };
        if (arme !== k) armer(k);
        return true;
      }
      const e = s.mep().emplacements.findIndex((r) => dans(r, x, y));
      if (arme >= 0) {
        if (surCase() && caseSous(x, y) >= 0) {
          geste = { x, y, x0: x, y0: y, reserve: -1, dejaArme: false };
          return true;
        }
        if (!surCase() && e >= 0 && partie.piece(e)) {
          jouer(partie.reserve[arme] === "tourner" ? e : 0);
          return true;
        }
        arme = -1;
      }
      const i = caseSous(x, y);
      if (i >= 0 && symboles[i]) {
        explique = { pos: i, t0: s.maintenant() };
        return true;
      }
      explique = null;
      // Une pièce libérée par « Tourner » qui ne rentre pas dans ce sens : on ne la saisit pas, mais on la tourne.
      if (e >= 0 && partie.tournantes[e] && partie.grisee(e)) {
        tournerEncore(e);
        return true;
      }
      return false;
    },
    glisse(x, y) {
      if (!geste) return false;
      geste.x = x;
      geste.y = y;
      return true;
    },
    relache(x, y, annule) {
      if (!geste) return false;
      const { reserve, dejaArme, x0, y0 } = geste;
      geste = null;
      if (annule) return true;
      if (reserve >= 0 && Math.hypot(x - x0, y - y0) < s.mep().cote * 0.4) {
        if (dejaArme) arme = -1; // un second appui range le pouvoir
        return true;
      }
      const i = caseSous(x, y);
      const e = s.mep().emplacements.findIndex((r) => dans(r, x, y));
      if (surCase()) {
        if (i >= 0) jouer(i);
      } else if (e >= 0 && partie.piece(e)) jouer(partie.reserve[arme] === "tourner" ? e : 0);
      return true;
    },
    toucherPiece: tournerEncore,
    action(id) {
      if (arme < 0) return false;
      const n = ["piece1", "piece2", "piece3"].indexOf(id);
      if (!surCase()) {
        if (partie.reserve[arme] === "echanger" && id === "poser") jouer(0);
        else if (n >= 0 && partie.piece(n)) jouer(partie.reserve[arme] === "tourner" ? n : 0);
        else return false;
        return true;
      }
      if (id === "poser") {
        if (curseur.visible) jouer(curseur.ligne * COLONNES + curseur.col);
        return true;
      }
      const d = { gauche: [-1, 0], droite: [1, 0], haut: [0, -1], bas: [0, 1] }[id];
      if (!d) return false;
      curseur = { col: Math.max(0, Math.min(COLONNES - 1, curseur.col + d[0]!)), ligne: Math.max(0, Math.min(LIGNES - 1, curseur.ligne + d[1]!)), visible: true };
      return true;
    },
    avancer,
    dessiner() {
      const { g } = s;
      const t = s.maintenant();
      const { grille, cote } = s.mep();
      if (chute) {
        const k = s.o.reduit ? 1 : Math.max(0, Math.min(1, (t - chute.t0) / DUREE_CHUTE)) ** 2;
        for (const b of chute.blocs) {
          const l = (b.de >> 3) + ((b.vers >> 3) - (b.de >> 3)) * k;
          const x = grille.x + (b.de % COLONNES) * cote;
          const y = grille.y + l * cote;
          const f = b.pose > 0 ? s.familles[b.pose - 1] : null;
          s.peindreCase(f ?? null, x, y, cote);
          if (b.special) tuile(b.special, x + cote / 2, y + cote / 2, cote, s.couleurDe(f ?? null));
        }
      }
      for (let i = 0; i < NB_CASES; i++) if (symboles[i]) tuile(symboles[i]!, grille.x + ((i % COLONNES) + 0.5) * cote, grille.y + ((i >> 3) + 0.5) * cote, cote, familleEn(i), true);
      dessinerCollages();
      dessinerPrevision();
      secouer(t);
      dessinerFete(t);
      for (const e of eclats) dessinerEclat(e, t);
      dessinerCible();
      dessinerBande();
    },
    surPiece(e, x, y, cote) {
      const porte = partie.portes[e];
      if (porte) tuile(porte.special, x + ((porte.case & 7) + 0.5) * cote, y + ((porte.case >> 3) + 0.5) * cote, cote, s.couleurDe(partie.piece(e)?.famille ?? null), true);
      if (partie.tournantes[e]) dessinerIcone(s.g, "tourner", x - cote * 0.6, y - cote * 0.6, cote * 1.1, s.couleurs.encre, s.couleurs.surligne);
    },
    bilan() {
      const n = partie.meilleureChaine;
      const record = n > recordChaine && recordChaine > 0;
      recordChaine = Math.max(recordChaine, n);
      const valeur = T.chaineCourte.replace("{n}", String(n));
      // Le libellé est le texte lui-même : le catalogue ne le connaît pas et le rend tel quel (textes définitifs, avec leur clé : lot B10).
      return n > 0 ? { lignes: [{ cle: T.meilleure, valeur: record ? T.record.replace("{n}", valeur) : valeur }] } : null;
    },
    rediffusion: (actions) => enregistrerSurprises(contenu, depart, actions),
    detruire() {
      removeEventListener("keydown", touches);
      bouton?.remove();
      panneau?.remove();
      s.g.canvas.style.transform = "";
      delete (window as unknown as { __surprises?: PorteSurprises }).__surprises;
    },
  };
}
