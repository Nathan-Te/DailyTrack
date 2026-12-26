import { BONUS_PLATEAU_VIDE, COLONNES, type Contenu, LIGNES, NB_CASES, type Pose, TAILLE_SERIE } from "@cdj/blocks-sim";
import {
  type Annonce,
  configSurprises,
  type ConfigSurprises,
  contenuDeChaine,
  type CoupDePouvoir,
  DEPART_CHAINE,
  type Element,
  ELEMENTS,
  enregistrerSurprises,
  estSpecial,
  type Etape,
  MASQUE_A,
  MASQUE_B,
  NOM_CHAINE,
  OCTET_DONNER,
  OCTET_POUVOIR,
  OCTET_REGLER,
  OCTET_TOUR,
  octetsDeConfig,
  PartieSurprises,
  type PoseSurprises,
  RESERVE_MAX,
  RYTHME_MAX,
  RYTHME_MIN,
  RYTHME_PAR_DEFAUT,
  type Special,
  specialDeCase,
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
    dans: "dans {n} séries", prochaine: "à la prochaine série", remplace: "remplacera {x}", chaine: "Chaîne ×{n}", total: "Chaîne ×{n}  +{x}", bloque: "Plus de place : joue un pouvoir !", vide: "Plateau vide ! +{n}",
    faire: { tourner: "Touche une pièce à tourner", echanger: "Touche tes pièces pour les changer", marteau: "Touche une case à retirer", case: "Touche une case vide" }, encore: "Touche encore la pièce pour la tourner", domino: "Pose le domino dans le trou, en bas",
  },
  en: {
    bombe: "Bomb", eclair: "Lightning", etoile: "Star", peinture: "Paint", aimant: "Magnet", tourner: "Rotate", echanger: "Swap", marteau: "Hammer", case: "Single cell",
    dans: "in {n} sets", prochaine: "next set", remplace: "will replace {x}", chaine: "Chain ×{n}", total: "Chain ×{n}  +{x}", bloque: "No room: play a power!", vide: "Board cleared! +{n}",
    faire: { tourner: "Tap a piece to rotate", echanger: "Tap your pieces to swap them", marteau: "Tap a cell to remove", case: "Tap an empty cell" }, encore: "Tap the piece again to rotate it", domino: "Drop the domino in the gap at the bottom",
  },
} as const;

/** Le panneau d'essai : un outil de Nathan, en français seulement, comme ceux des autres jeux. */
const PANNEAU = {
  nomPanneau: "Surprises à l'essai", ouvrir: "Essai", fermer: "Fermer", familleA: "Blocs spéciaux", familleB: "Pouvoirs", lesDeux: "Les deux",
  rythme: "Toutes les {n} pièces", nomRythme: "Rythme : pièces entre deux surprises", donner: "Donner maintenant", nomDonner: "Donner maintenant : {x}",
} as const;

/** `?debug&pouvoirs=A|B|AB`, `&rythme=3…30`, `&sans=bombe,marteau`. Sans valeur : les deux familles. `?scenario=chaine` seul : la famille A. */
export function configDeLAdresse(adresse: string): ConfigSurprises {
  const q = new URLSearchParams(adresse);
  const f = (q.get("pouvoirs") ?? (q.get("scenario") === NOM_CHAINE ? "A" : "")).toUpperCase();
  const masque = f === "A" ? MASQUE_A : f === "B" ? MASQUE_B : MASQUE_A | MASQUE_B;
  const sans = (q.get("sans") ?? "").split(",");
  return configSurprises(ELEMENTS.reduce((m, e, i) => (sans.includes(e) ? m & ~(1 << i) : m), masque), Number(q.get("rythme")) || RYTHME_PAR_DEFAUT);
}
/** Le contenu de `?scenario=chaine`, ou `null` : la partie du jour demandé. */
export const contenuEssaye = (adresse: string): Contenu | null => (new URLSearchParams(adresse).get("scenario") === NOM_CHAINE ? contenuDeChaine() : null);

/** Le temps entre deux étapes de la chaîne (s) : il raccourcit quand elle s'allonge. */
export const delaiEtape = (k: number): number => Math.max(0.22, 0.4 - 0.03 * k);
const DUREE_CHUTE = 0.2;
const DUREE_ECLAT = 0.5;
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
  etat(): { reserve: string[]; portes: (string | null)[]; symboles: number; annonce: Annonce | null; sursis: boolean; arme: string | null; reste: number; rythme: number; elements: number };
  /** En coordonnées de la mise en page (celles de la scène). */
  reserve(): Rect[];
}

export function greffer(contenu: Contenu, adresse: string): Greffe {
  const depart = configDeLAdresse(adresse);
  const chaineDEssai = contenu.scenario === NOM_CHAINE;
  const partie = new PartieSurprises(contenu, depart, chaineDEssai ? { cases: DEPART_CHAINE } : {});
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
  let eclats: { genre: Special; origine: number; cases: number[]; t0: number }[] = [];
  let compteur: { n: number; t0: number; genre: Etape["genre"] } = { n: 0, t0: -9, genre: "lignes" };
  /** Le pouvoir choisi dans la réserve, en attente de sa cible ; -1 : aucun. */
  let arme = -1;
  let geste: { x: number; y: number; x0: number; y0: number; reserve: number; dejaArme: boolean } | null = null;
  let curseur = { col: 3, ligne: 3, visible: false };
  let recu = -9;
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
    if (e.cases.length > 0) {
      const c = s.effacerCases(e.cases);
      for (const i of e.cases) symboles[i] = null;
      // Un effet écrit son nom au-dessus de son symbole : son gain va dessous (au bas de la grille : au-dessus du nom).
      const l = e.origine >> 3;
      const lieu = e.genre === "lignes" ? c : { x: (e.origine % COLONNES) + 0.5, y: l + 0.5 + (l >= LIGNES - 1 ? -1.6 : 1) };
      s.gains.push({ texte: `+${e.points}`, x: Math.max(1, Math.min(COLONNES - 1, lieu.x)), y: lieu.y, t0: t, grand: false });
      s.reconstruire();
    }
    if (e.genre !== "lignes") {
      eclats.push({ genre: e.genre, origine: e.origine, cases: e.cases, t0: t });
      // Un gain encore affiché là où le nom de l'effet s'écrit monte d'un cran.
      const x = (e.origine % COLONNES) + 0.5;
      const y = (e.origine >> 3) - 0.45;
      for (const v of s.gains) if (v.t0 < t && Math.abs(v.x - x) < 2 && Math.abs(v.y - y) < 1.7) v.y = y - 0.6;
    }
    tomber(e.chutes, t + (e.genre === "lignes" ? 0.14 : 0));
    attente = Math.max(0, attente - e.points);
    compteur = { n: e.rang, t0: t, genre: e.genre };
    // Le son monte d'un demi-ton à chaque étape, au-dessus de celui du combo ; la bombe ajoute un coup sourd.
    s.jouerSon({ son: "effacement", n: Math.min(4, 1 + Math.floor(e.cases.length / 4)), combo: Math.max(1, partie.combo) + e.rang });
    if (e.genre === "bombe") s.jouerSon({ son: "pose", cases: 9 });
  };
  const finirChaine = (): void => {
    if (!finChaine) return;
    const t = s.maintenant();
    const { total, vide } = finChaine;
    finChaine = null;
    attente = 0;
    if (rangEtape >= 2) {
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
      return { texte: compteur.n < 2 && element ? `${T[element]} !` : T.chaine.replace("{n}", String(compteur.n)), element, fort: true };
    }
    if (partie.sursis) return { texte: T.bloque, element: null, fort: true };
    if (chaineDEssai && partie.poses === 0) return { texte: T.domino, element: null, fort: true };
    if (partie.tournantes.some((x, e) => x && partie.piece(e))) return { texte: T.encore, element: "tourner", fort: false };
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
    if (d.element) dessinerIcone(g, d.element, bande.x + 8 + ic / 2, bande.y + hTexte / 2, ic, couleurs.encre, !d.fort && (d.element === "etoile" || d.element === "eclair") ? couleurs.surligne : couleurs.terre);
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
  const badge = (special: Special, x: number, y: number, cote: number, echelle = 1): void => {
    const { g, couleurs } = s;
    g.beginPath();
    g.arc(x, y, cote * 0.43 * echelle, 0, 2 * Math.PI);
    g.fillStyle = couleurs.papier;
    g.fill();
    g.lineWidth = Math.max(1.5, cote * 0.05);
    g.strokeStyle = couleurs.encre;
    g.stroke();
    dessinerIcone(g, special, x, y, cote * 0.72 * echelle, couleurs.encre, special === "etoile" || special === "eclair" ? couleurs.surligne : couleurs.terre);
  };
  const dessinerEclat = (e: (typeof eclats)[number], t: number): void => {
    const { g, couleurs } = s;
    const { grille, cote } = s.mep();
    const k = Math.max(0, Math.min(1, (t - e.t0) / DUREE_ECLAT));
    const x = grille.x + ((e.origine % COLONNES) + 0.5) * cote;
    const y = grille.y + ((e.origine >> 3) + 0.5) * cote;
    g.save();
    g.beginPath();
    g.rect(grille.x, grille.y, grille.w, grille.h);
    g.clip();
    g.globalAlpha = 1 - k;
    g.strokeStyle = couleurs.surligne;
    g.fillStyle = couleurs.surligne;
    if (e.genre === "bombe") {
      g.lineWidth = cote * 0.5 * (1 - k) + 2;
      g.beginPath();
      g.arc(x, y, cote * (0.4 + 1.6 * Math.sqrt(k)), 0, 2 * Math.PI);
      g.stroke();
    } else if (e.genre === "eclair") {
      const l = cote * (0.7 * (1 - k) + 0.06);
      const long = cote * COLONNES * Math.min(1, k * 4 + 0.2);
      g.fillRect(x - long, y - l / 2, 2 * long, l);
      g.fillRect(x - l / 2, y - long, l, 2 * long);
    } else if (e.genre === "peinture") {
      g.lineWidth = 4;
      for (const i of e.cases) g.strokeRect(grille.x + (i % COLONNES) * cote + 3, grille.y + (i >> 3) * cote + 3, cote - 6, cote - 6);
    }
    g.restore();
    g.save();
    g.globalAlpha = Math.min(1, 2 - 2 * k);
    badge(e.genre, x, y, cote, s.o.reduit ? 1.2 : 1.1 + 0.7 * Math.sqrt(k));
    g.font = s.police(cote * 0.3);
    g.textAlign = "center";
    g.textBaseline = "middle";
    const nom = e.genre === "etoile" ? "×2" : `${T[e.genre]} !`;
    const w = g.measureText(nom).width + cote * 0.3;
    const cx = Math.max(grille.x + w / 2, Math.min(grille.x + grille.w - w / 2, x));
    const cy = y - cote * 0.95 < grille.y ? y + cote * 0.95 : y - cote * 0.95;
    g.fillStyle = couleurs.encre;
    g.fillRect(cx - w / 2, cy - cote * 0.25, w, cote * 0.5);
    g.fillStyle = couleurs.papier;
    g.fillText(nom, cx, cy + 1);
    g.restore();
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
    const appliquer = (elements: number, rythme: number): void => {
      const c = configSurprises(elements, rythme);
      partie.regler(c);
      s.actions.push(OCTET_REGLER, ...octetsDeConfig(c));
      // L'adresse suit : « Recommencer » et un rechargement gardent le réglage.
      const url = new URL(location.href);
      const familles = `${elements & MASQUE_A ? "A" : ""}${elements & MASQUE_B ? "B" : ""}` || "AB";
      url.searchParams.set("pouvoirs", familles);
      url.searchParams.set("rythme", String(c.rythme));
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
        etat: () => ({ reserve: [...partie.reserve], portes: partie.portes.map((x) => x?.special ?? null), symboles: symboles.filter(Boolean).length + (chute?.blocs.filter((b) => b.special).length ?? 0), annonce: partie.annonce(), sursis: partie.sursis, arme: arme < 0 ? null : partie.reserve[arme]!, reste: reste(), ...partie.config }),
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
      const pouls = s.o.reduit ? 1 : 1 + 0.05 * Math.sin(t * 4);
      if (chute) {
        const k = s.o.reduit ? 1 : Math.max(0, Math.min(1, (t - chute.t0) / DUREE_CHUTE)) ** 2;
        for (const b of chute.blocs) {
          const l = (b.de >> 3) + ((b.vers >> 3) - (b.de >> 3)) * k;
          const x = grille.x + (b.de % COLONNES) * cote;
          const y = grille.y + l * cote;
          const f = b.pose > 0 ? s.familles[b.pose - 1] : null;
          s.peindreCase(f ?? null, x, y, cote);
          if (b.special) badge(b.special, x + cote / 2, y + cote / 2, cote);
        }
      }
      for (let i = 0; i < NB_CASES; i++) if (symboles[i]) badge(symboles[i]!, grille.x + ((i % COLONNES) + 0.5) * cote, grille.y + ((i >> 3) + 0.5) * cote, cote, pouls);
      for (const e of eclats) dessinerEclat(e, t);
      dessinerCible();
      dessinerBande();
    },
    surPiece(e, x, y, cote) {
      const porte = partie.portes[e];
      if (porte) badge(porte.special, x + ((porte.case & 7) + 0.5) * cote, y + ((porte.case >> 3) + 0.5) * cote, cote);
      if (partie.tournantes[e]) dessinerIcone(s.g, "tourner", x - cote * 0.6, y - cote * 0.6, cote * 1.1, s.couleurs.encre, s.couleurs.surligne);
    },
    rediffusion: (actions) => enregistrerSurprises(contenu, depart, actions),
    detruire() {
      removeEventListener("keydown", touches);
      bouton?.remove();
      panneau?.remove();
      delete (window as unknown as { __surprises?: PorteSurprises }).__surprises;
    },
  };
}
