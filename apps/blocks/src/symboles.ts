import { BONUS_PLATEAU_VIDE, COLONNES, type Etape, type Fusion, fusionDe, GRANDE_CHAINE, LIGNES, NB_CASES, type Partie, type Pose, type Special, specialDeCase, voisines } from "@cdj/blocks-sim";
import { type Parametres, remplir } from "@cdj/ui";
import { CATALOGUE_SYMBOLES } from "./catalogue.symboles";
import type { Annonce, GainFlottant } from "./effets";
import { dans, disposer, type Disposition, type Rect } from "./miseEnPage";
import type { OptionsPartie } from "@cdj/kit/jeu/types";
import type { Piece } from "@cdj/blocks-sim";
import type { Palette } from "./scene";
import type { Evenement } from "./sonsLogique";
import { dessinerIcone } from "./symbolesIcones";

// LES SYMBOLES À L'ÉCRAN (lots B9 et B10) : les cases spéciales, la bande qui annonce la prochaine, ce que la pose va déclencher, la chaîne et sa fête. Dans le corps du jeu (à la demande). De l'affichage seulement : les règles sont dans
// `@cdj/blocks-sim` (`symboles.ts`, `resoudre.ts`) ; détail : `docs/regles/blocks/surprises.md`. La simulation donne toute la chaîne d'un coup ; ici on la MONTRE étape par étape, et la pose suivante la termine aussitôt : elle ne bloque jamais.
// La scène ne crée cette couche que pour un jour qui a des symboles (`partie.annonce()`) : un jour d'avant le lot B10 se joue comme avant.

/** Ce que la scène prête aux symboles. */
export interface OutilsScene {
  g: CanvasRenderingContext2D;
  o: OptionsPartie;
  couleurs: Palette;
  mep(): Disposition;
  maintenant(): number;
  police(px: number): string;
  policeTexte(px: number): string;
  poseDe: Int16Array;
  familles: (Piece["famille"] | null)[];
  gains: GainFlottant[];
  annonces: Annonce[];
  jouerSon(e: Evenement, retard?: number): void;
  /** Fait éclater ces cases (illumination, particules) et les retire du dessin ; rend leur centre. */
  effacerCases(indices: readonly number[]): { x: number; y: number };
  reconstruire(): void;
  /** Le « Plateau vide ! » : l'annonce, l'accord et les confettis. */
  feterPlateauVide(retard: number): void;
  /** L'ombre montrée (glissement ou clavier), et la couleur d'une famille dans le thème du jour (`null` : une case du départ). */
  ombre(): { emplacement: number; col: number; ligne: number; legale: boolean } | null;
  couleurDe(f: Piece["famille"] | null): string;
  jeton(nom: string): string;
  /** Peint une case de la famille `f` (`null` : une case du départ), coin haut-gauche en (x, y). */
  peindreCase(f: Piece["famille"] | null, x: number, y: number, cote: number): void;
  /** Lot DA3 : la tuile en style jouet ; `false` : l'ancien style, à dessiner ici. */
  /** Lot DA3 : le cadre rond d'une case qu'un effet emportera (même convention). */
  anneauJouet?(x: number, y: number, cote: number, couleur: string): boolean;
  tuileJouet?(special: Special, x: number, y: number, cote: number, famille: string | null): boolean;
}
/** La plus longue chaîne depuis que la page est ouverte : rien n'est gardé dans le navigateur. */
let recordChaine = 0;

/** Le temps entre deux étapes de la chaîne (s) : il raccourcit quand elle s'allonge. */
export const delaiEtape = (k: number): number => Math.max(0.22, 0.4 - 0.03 * k);
const DUREE_CHUTE = 0.2;
const DUREE_ECLAT = 0.62;
/** Le temps où un symbole touché sur la grille s'explique (s). */
const DUREE_EXPLICATION = 3;
/** La bande des surprises, au téléphone en portrait. */
const HAUTEUR_BANDE = 64;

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

export type Symboles = ReturnType<typeof creerSymboles>;
export function creerSymboles(partie: Partie) {
  let s: OutilsScene;
  /** L'anglais vient du catalogue anglais du jeu, que le kit a chargé ; le français, d'ici. */
  const t_ = (cle: keyof typeof CATALOGUE_SYMBOLES, params?: Parametres): string => (s.o.langue === "en" ? s.o.t(cle, params) : remplir(CATALOGUE_SYMBOLES[cle], params, "fr"));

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
  let explique: { pos: number; t0: number } | null = null;
  let secousse = -9;
  let force = 1;
  let vue: { cle: string; pose: ReturnType<Partie["essayer"]> } = { cle: "", pose: null };
  let avant: { portes: Partie["portes"]; annonce: ReturnType<Partie["annonce"]> } = { portes: [], annonce: null };
  let policeBande = 0;

  const nomDe = (x: Special): string => t_(`symbole.${x}`);
  const nomDEffet = (e: { genre: Etape["genre"]; fusion: Fusion | null }): string => (e.fusion ? t_(`symbole.${e.fusion}`) : nomDe(e.genre as Special));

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
      s.annonces.push({ texte: t_("symbole.grandeChaine", { n: rangEtape }), t0: t, duree: 1.7, genre: "plateau" });
      s.gains.push({ texte: `+${total}`, x: COLONNES / 2, y: LIGNES / 2 + 1.6, t0: t + 0.15, grand: true });
      if (!vide) s.jouerSon({ son: "plateauVide" });
    } else if (rangEtape >= 2) {
      s.annonces.push({ texte: t_("symbole.totalChaine", { n: rangEtape, x: total }), t0: t, duree: 1.3, genre: "plateau" });
      s.jouerSon({ son: "combo", combo: Math.min(12, partie.combo + rangEtape) });
    }
    if (vide) {
      s.feterPlateauVide(rangEtape >= 2 ? 1.2 : 0.3);
    }
  };
  /** Programme la suite d'une action : la première étape est déjà à l'écran. */
  const derouler = (coup: Pose): void => {
    const [, ...suite] = coup.etapes;
    if (suite.length === 0) return;
    file = suite;
    rangEtape = 0;
    prochaine = s.maintenant() + 0.34;
    attente = coup.chaine - coup.etapes[0]!.points + (coup.plateauVide ? BONUS_PLATEAU_VIDE : 0);
    finChaine = { total: coup.chaine, vide: coup.plateauVide };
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

  // --- La bande : ce qui arrive, ce que la pose va déclencher, la consigne ---
  let bande: Rect = { x: 0, y: 0, w: 0, h: 0 };
  const placer = (m: Disposition): void => {
    const a = m.aide;
    bande = m.portrait ? { x: 0, y: a.y, w: a.w, h: Math.min(84, a.h) } : { x: a.x, y: a.y, w: a.w, h: Math.min(a.h, 230) };
  };
  /** Le texte de la bande : une consigne, la chaîne en cours, ou la prochaine surprise (son icône devant). */
  const dire = (): { texte: string; special: Special | null; fort: boolean } => {
    if (reste() > 0 && s.maintenant() - compteur.t0 < 1) {
      const special = compteur.genre === "lignes" ? null : compteur.genre;
      return { texte: (compteur.n < 2 || compteur.fusion) && special ? t_("symbole.eclat", { x: nomDEffet(compteur) }) : t_("symbole.chaine", { n: compteur.n }), special, fort: true };
    }
    const p = previsionCourante();
    const effets = p?.etapes.filter((e) => e.genre !== "lignes") ?? [];
    if (effets.length > 0) return { texte: t_("symbole.prevision", { x: effets.slice(0, 3).map(nomDEffet).join(t_("symbole.puis")) + (effets.length > 3 ? "…" : ""), n: p!.gain }), special: effets[0]!.genre as Special, fort: true };
    const touche = explique && symboles[explique.pos];
    if (touche) return { texte: t_(`symbole.${collage(explique!.pos)?.fusion ?? touche}.aide`), special: touche, fort: false };
    if (partie.poses === 0) return { texte: s.o.t(s.o.tactile ? "hud.aide.glisser" : "hud.aide.bureau"), special: null, fort: false };
    // Une pièce qui attend porte un symbole : on dit ce qu'il fait.
    const special = partie.portes.find((x, e) => x && partie.piece(e))?.special;
    if (special) return { texte: t_(`symbole.${special}.aide`), special, fort: false };
    const a = partie.annonce()!;
    return { texte: a.dans <= 1 ? t_("symbole.bientot", { x: nomDe(a.special) }) : t_("symbole.dans", { x: nomDe(a.special), n: a.dans }), special: a.special, fort: a.dans <= 1 };
  };
  const ecrire = (texte: string, r: Rect, taille: number): void => {
    const { g } = s;
    let px = taille;
    let lignes: string[] = [];
    policeBande = 0;
    for (; px >= 12; px--) {
      g.font = s.policeTexte(px);
      lignes = [];
      for (const m of texte.split(" ")) {
        const l = lignes.at(-1);
        if (l !== undefined && g.measureText(`${l} ${m}`).width <= r.w) lignes[lignes.length - 1] = `${l} ${m}`;
        else lignes.push(m);
      }
      if (lignes.length * px * 1.25 <= r.h && lignes.every((l) => g.measureText(l).width <= r.w)) {
        policeBande = px;
        break;
      }
    }
    g.textAlign = "left";
    g.textBaseline = "middle";
    g.fillStyle = s.couleurs.encre;
    lignes.forEach((l, i) => g.fillText(l, r.x, r.y + r.h / 2 + (i - (lignes.length - 1) / 2) * px * 1.25));
  };
  const dessinerBande = (): void => {
    const { g, couleurs } = s;
    const m = s.mep();
    const d = dire();
    g.save();
    g.fillStyle = d.fort ? couleurs.surligne : couleurs.papier;
    g.fillRect(bande.x, bande.y, bande.w, bande.h);
    g.strokeStyle = couleurs.encre;
    g.lineWidth = 2;
    g.strokeRect(bande.x + 1, bande.y + 1, bande.w - 2, bande.h - 2);
    const ic = Math.min(40, bande.h - 12);
    if (d.special) tuile(d.special, bande.x + 8 + ic / 2, bande.y + bande.h / 2, ic, null);
    const x = bande.x + 8 + (d.special ? ic + 8 : 0);
    ecrire(d.texte, { x, y: bande.y + 4, w: bande.x + bande.w - 8 - x, h: bande.h - 8 }, m.portrait ? 16 : Math.max(13, Math.min(22, m.cote * 0.22)));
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
    if (s.tuileJouet?.(special, x, y, cote, famille)) return;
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
  /** Ce que la pose sous l'ombre déclencherait : calculé une fois par position. */
  const previsionCourante = (): ReturnType<Partie["essayer"]> => {
    const o = reste() > 0 ? null : s.ombre();
    if (!o?.legale) return null;
    const cle = [partie.poses, o.emplacement, o.col, o.ligne].join();
    if (vue.cle !== cle) vue = { cle, pose: partie.essayer(o.emplacement, o.col, o.ligne) };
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
      if (s.anneauJouet?.(x, y, cote, fond)) continue;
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
        if (!aimant && e.genre !== "lignes") marquer(e.cases, e.genre === "peinture" ? couleurPeinte(e.origine) : teinte(e.genre));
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
  const couleurPeinte = (pos: number): string => {
    const o = s.ombre()!;
    const porte = partie.portes[o.emplacement];
    const dessus = porte && (o.ligne + (porte.case >> 3)) * COLONNES + o.col + (porte.case & 7) === pos;
    return dessus ? s.couleurDe(partie.piece(o.emplacement)!.famille) : familleEn(pos);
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
  /** `n` rayons partent de (x, y), chacun large de `ouvert` radians ; `teintes` alternent. */
  const rayons = (x: number, y: number, n: number, long: number, ouvert: number, tour: number, teintes: readonly string[] = [s.couleurs.surligne]): void => {
    const { g } = s;
    for (let i = 0; i < n; i++) {
      g.fillStyle = teintes[i % teintes.length]!;
      g.beginPath();
      g.moveTo(x, y);
      for (const a of [0, ouvert]) g.lineTo(x + Math.cos((i * 2 * Math.PI) / n + tour + a) * long, y + Math.sin((i * 2 * Math.PI) / n + tour + a) * long);
      g.fill();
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
      rayons(x, y, 10, cote * 12, 0.26, s.o.reduit ? 0 : k * 0.7);
    }
    g.restore();
    g.save();
    g.globalAlpha = sortie;
    const rebond = e.fusion ? 1.6 : s.o.reduit ? 1.2 : 1.15 + 0.45 * Math.sin(Math.min(1, k * 2.2) * Math.PI);
    tuile(e.genre, x, y, cote * rebond, e.teinte);
    g.font = s.police(cote * (e.genre === "etoile" ? 0.6 : e.fusion ? 0.46 : 0.36));
    g.textAlign = "center";
    g.textBaseline = "middle";
    const nom = e.genre === "etoile" ? (e.fusion ? "×3" : "×2") : t_("symbole.eclat", { x: nomDEffet(e) });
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
    rayons(x, y, 16, grille.w, 0.2, s.o.reduit ? 0 : k * 0.8, [couleurs.papier, couleurs.surligne]);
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
  return {
    brancher(o: OutilsScene): void {
      s = o;
      placer(o.mep());
    },
    /** Ce que l'écran montre, pour la porte des tests (`porte.ts`). `police` : la taille du texte de la bande à la dernière image (0 : il ne tient pas). */
    vue: () => ({ symboles, chute, bande: dire().texte, police: policeBande, prevision: previsionCourante()?.etapes, reste: reste() }),
    /** La mise en page, avec la place de la bande. */
    disposer(l: number, h: number): Disposition {
      const m = disposerAvecBande(l, h);
      placer(m);
      return m;
    },
    /** Une pose va être jouée : la chaîne encore à l'écran finit tout de suite. */
    presser,
    /** Un exemple a joué des poses sans les montrer : les symboles de la grille se relisent. */
    relire(): void {
      partie.cases.forEach((v, i) => (symboles[i] = specialDeCase(v)));
    },
    /** La pose vient d'être jouée : programme la chaîne. */
    apresPose(pose: Pose): void {
      const porte = avant.portes[pose.emplacement];
      if (porte) symboles[(pose.ligne + (porte.case >> 3)) * COLONNES + pose.col + (porte.case & 7)] = porte.special;
      for (const i of pose.etapes[0]?.cases ?? []) symboles[i] = null;
      derouler(pose);
      if (pose.serieNouvelle && avant.annonce?.dans === 1 && !partie.finie) {
        const quand = s.maintenant() + reste() + 0.15;
        s.annonces.push({ texte: t_("symbole.eclat", { x: nomDe(avant.annonce.special) }), t0: quand, duree: 1, genre: "combo" });
      }
    },
    /** Les points que l'écran n'a pas encore montrés, et combien de secondes la chaîne reste à l'écran. */
    enAttente: () => attente,
    reste,
    /** Un appui sur un symbole posé l'explique : vrai s'il est pris. */
    appui(x: number, y: number): boolean {
      if (partie.finie) return false;
      const i = caseSous(x, y);
      if (i >= 0 && symboles[i]) {
        explique = { pos: i, t0: s.maintenant() };
        return true;
      }
      explique = null;
      return false;
    },
    avancer,
    dessiner(): void {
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
      dessinerBande();
    },
    /** Le symbole que porte la pièce d'un emplacement, dessinée coin haut-gauche en (x, y). */
    surPiece(e: number, x: number, y: number, cote: number): void {
      const porte = partie.portes[e];
      if (porte) tuile(porte.special, x + ((porte.case & 7) + 0.5) * cote, y + ((porte.case >> 3) + 0.5) * cote, cote, s.couleurDe(partie.piece(e)?.famille ?? null), true);
    },
    /** La meilleure chaîne, dans le bilan de l'écran de fin du kit (un libellé que son catalogue ne connaît pas s'affiche tel quel). */
    bilan(): { lignes: { cle: string; valeur: string }[] } | null {
      const n = partie.meilleureChaine;
      const record = n > recordChaine && recordChaine > 0;
      recordChaine = Math.max(recordChaine, n);
      return n > 0 ? { lignes: [{ cle: t_("symbole.meilleure"), valeur: t_(record ? "symbole.record" : "symbole.valeur", { n }) }] } : null;
    },
    detruire(): void {
      s.g.canvas.style.transform = "";
    },
  };
}
