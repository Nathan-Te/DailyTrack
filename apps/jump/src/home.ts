import type { MecaniqueDuJour } from "@cdj/jump-sim";
import { lireNouveauDepart } from "@cdj/profile";
import { astuceIphone, avisNouveauDepart, bouton, el, icone, majuscule, suivreDialogue, type TypeMedaille } from "@cdj/ui";
import { petiteMedaille } from "@cdj/ui/src/doux";
import { barreDuJour, onJour } from "./cadre";
import { MEDAL_TYPE } from "./dailyInfo";
import type { EtatDuJour } from "./homeLogic";
import { fNombre, langueCourante, lier, onLangue, t, traducteurDuSocle } from "./i18n";
import { ligneMecanique } from "./mecaniqueUi";
import type { RankRowView } from "./rankView";

// L'accueil (lot 10, **refait au lot I5** : maquettes `jump-accueil.html` — ordinateur, deux colonnes — et `jump.html` — téléphone, une colonne ; charte
// rév. 6 et 7, § 9). Il est **posé sur la scène du niveau du jour**, derrière un **voile à rayures** (motif net, ni flou ni transparence), avec la barre des
// jeux dans une plaque crème (« ‹ DU JOUR », date et numéro) et **l'étiquette jaune dans sa coque moutarde** (stries de préhension) : « JUMP », le niveau
// et son thème, la réplique du thème, ton record (ou « Pas encore ») et la médaille à viser, ta série Jump, **JOUER** / **CONTINUER** / **REJOUER** selon
// l'état du jour (qui est aussi le geste qui réveille le son), Archives, Comment jouer, Réglages ; à côté (ou dessous sur téléphone) : le carnage du jour
// (les morts de tout le monde), les cinq premiers du classement, le compte à rebours et « Mon profil Du Jour › ». Ouvert, la partie est en pause (aucun pas
// de simulation). DOM seulement : les textes et les données viennent de `homeLogic.ts`, `rankView.ts` et main.ts. Cibles de 44 px au moins.

export interface HomeView {
  title: string;
  subtitle: string;
  replique: string;
  /** Lot JM4 : la mécanique à l'honneur du niveau chargé (`null` : un jour de repli, rien n'est annoncé). */
  mecanique: MecaniqueDuJour | null;
  /** La tuile « Ton record » : le temps (ou « Pas encore ») et la médaille à viser. */
  record: { valeur: string; sous: string };
  /** La tuile « Série Jump » : « 3 jours », « 5 médailles ». Lot JCG5 : `jours`, la série en nombre (le menu n'en montre la pastille qu'au-delà de zéro). */
  serie: { valeur: string; sous: string; jours?: number };
  etat: EtatDuJour;
  /** L'état en une ligne (lecteurs d'écran, `__jump.home`). */
  status: string;
  finished: boolean;
  countdown: string;
  /** Lot P1 : « Ton rang du jour : 3e sur 128 » (un temps classé aujourd'hui), sinon "". */
  rank: string;
  /** Le carnage du jour : les morts de tout le monde (carte des morts du serveur), et si l'on peut le voir (ton meilleur essai du jour en héros). */
  carnage: { morts: number; peut: boolean } | null;
  /** Les cinq premiers du classement du jour (et le nombre de classés), ou `null` : pas de classement ici (sans serveur). */
  board: { rows: RankRowView[]; participants: number; course: boolean } | null;
  /** Lot P2 : le code de cet appareil a été remplacé ailleurs (le profil commun le dit). */
  revoked: boolean;
  /** Lot G1 : le fantôme choisi (son nom). */
  fantome: { nom: string };
}

export interface HomeOptions {
  onPlay(): void;
  onSettings(): void;
  onHelp(): void;
  onArchives(): void;
  onBoard(): void;
  /** Lot 31 : « Voir la course du n° 1 » (à côté de « Tout le classement ») ; on revient à l'accueil. */
  onCourse(): void;
  onCarnage(): void;
  /** Lot G1 : un toucher sur le fantôme choisi passe au suivant (Aucun compris). */
  onGhost(): void;
  /** `../profil/?retour=/jump/` : le profil commun. */
  profilHref: string;
  /** Lot I7 : le stockage où se souvenir que l'astuce de l'iPhone (plein écran) a été fermée. */
  store?: Pick<Storage, "getItem" | "setItem" | "removeItem"> | null;
  onChange?(): void;
  /** Lot JCG5 : partager le résultat du jour depuis le menu (Du Jour) : rend le message à montrer, ou `null`. L'accueil n'en a pas. */
  onShare?(): Promise<string | null>;
}

export interface Home {
  readonly isOpen: boolean;
  /** Le niveau est prêt : Jouer et Réglages répondent (avant : « Préparation du niveau… »). */
  readonly ready: boolean;
  open(view: HomeView): void;
  close(): void;
  update(view: HomeView): void;
  setReady(ready: boolean): void;
  setCountdown(text: string): void;
  /** Remet le focus sur Jouer (fermeture d'un écran ouvert depuis l'accueil). */
  focus(): void;
  /** Lot Q1 : l'appareil est (ou n'est plus) bridé à 30 images/s ; la ligne n'est montrée qu'**une fois par session**, à l'accueil ouvert. */
  bridage(bride: boolean): void;
  /** Lot N2 : l'emplacement du message en direct (sous la barre des jeux) ; vide, il n'occupe aucune place. */
  readonly hoteMessage: HTMLElement;
}

const BOUTON_JOUER: Record<EtatDuJour, string> = { pas_joue: "accueil.jouer", en_cours: "accueil.continuer", fini: "accueil.rejouer" };

/** La médaille d'une ligne : le dessin en petit, et son nom à côté (la couleur ne porte pas l'information). */
export function medailleLigne(type: TypeMedaille): HTMLElement {
  const nom = majuscule(t(`medaille.${type}`), langueCourante());
  return el("span", { classe: "ligne__med" }, petiteMedaille(type), el("span", { classe: "ligne__med-nom", texte: nom }));
}

/** Une ligne de classement (accueil, écran du classement) : rang, pseudo et ses morts, médaille en pastille, temps ; ta ligne en encre (charte § 9). */
export function ligneClassement(r: RankRowView, avecMedaille: boolean): HTMLElement {
  const podium = /^[123](?!\d)/.exec(r.rank.trim())?.[0];
  const nom = el("span", { classe: "ligne__qui" }, el("span", { classe: "ligne__nom", texte: r.name }), el("span", { classe: "ligne__morts", texte: r.deaths }));
  if (r.mine) nom.append(lier(el("span", { classe: "dj-cache" }), "classement.toi"));
  const md = avecMedaille
    ? el("span", { classe: "ligne__medaille" }, r.medal ? medailleLigne(MEDAL_TYPE[r.medal]) : lier(el("span", { classe: "ligne__sans" }), "classement.sansMedaille"))
    : null;
  return el("li", { classe: ["ligne", r.mine && "ligne--moi"] }, el("span", { classe: ["ligne__rang", podium && `ligne__rang--${podium}`], texte: r.rank }), nom, md, el("span", { classe: "ligne__temps", texte: r.time }));
}

export function mountHome(opts: HomeOptions): Home {
  const root = el("div", { classe: "accueil", attrs: { id: "home", role: "dialog", hidden: true } });
  const plaque = el("div", { classe: "accueil__barre" });
  // Le retour au portail garde l'identifiant du lot I2 (`#home-portail`, e2e de apps/web), comme Track au lot I4.
  const majBarre = () => {
    plaque.replaceChildren(barreDuJour({ pleinEcran: true })); // lot I7 : le plein écran à côté de la date, avant de jouer
    plaque.querySelector(".dj-barre-jeu__retour")?.setAttribute("id", "home-portail");
  };
  majBarre();
  onJour(majBarre);
  onLangue(majBarre);

  // ——— Colonne de gauche : le niveau, ton record, ta série, JOUER ———
  const title = el("h1", { classe: "accueil__titre" });
  const subtitle = el("p", { classe: "accueil__niveau" });
  const replique = el("p", { classe: "accueil__replique" });
  const mecanique = ligneMecanique("accueil__mecanique");
  const recordValeur = el("span", { classe: "tuile__valeur" });
  const recordSous = el("span", { classe: "tuile__sous" });
  const serieValeur = el("span", { classe: "tuile__valeur" });
  const serieSous = el("span", { classe: "tuile__sous" });
  const tuiles = el(
    "div",
    { classe: "accueil__tuiles" },
    el("div", { classe: "tuile", attrs: { id: "home-record" } }, lier(el("span", { classe: "tuile__legende" }), "accueil.record.legende"), recordValeur, recordSous),
    el("div", { classe: "tuile tuile--encre", attrs: { id: "home-streak" } }, lier(el("span", { classe: "tuile__legende" }), "accueil.serie.legende"), serieValeur, serieSous),
  );
  // Lot G1 : le fantôme choisi, comme un bouton (un toucher passe au suivant : le tien, le premier, aucun).
  const fantome = bouton({ texte: t("fantome.bouton", { nom: "" }), variante: "secondaire", onClick: () => opts.onGhost() }) as HTMLButtonElement;
  fantome.id = "home-ghost";
  fantome.classList.add("accueil__fantome");
  const status = el("p", { classe: "dj-cache", attrs: { id: "home-status", "aria-live": "off" } });
  const play = bouton({ texte: t("page.preparation"), variante: "jump", pleineLargeur: true, desactive: true }) as HTMLButtonElement;
  play.id = "home-play";
  play.classList.add("accueil__jouer");
  const second = (id: string, cle: string, f: () => void) => {
    const b = bouton({ texte: t(cle), variante: "secondaire", onClick: () => f() }) as HTMLButtonElement;
    b.id = id;
    lier(b, cle);
    return b;
  };
  const archives = second("home-archives", "accueil.archives", () => opts.onArchives());
  const help = second("home-help", "accueil.aide", () => opts.onHelp());
  const settings = second("home-settings", "accueil.reglages", () => {
    if (ready) opts.onSettings();
  });
  settings.disabled = true;
  const revoked = el("a", { classe: "accueil__alerte", attrs: { id: "home-revoked", href: opts.profilHref, hidden: true } });
  // Lot I7 : sur iPhone (pas de plein écran de page), une ligne qui dit comment jouer en plein écran ; fermée, elle ne revient pas.
  const astuce = opts.store ? astuceIphone({ textes: () => ({ astuce: t("pleinEcran.iphone"), fermer: t("pleinEcran.iphone.fermer") }), stockage: opts.store }) : null;
  // Lot R8 : « Nouveau départ… », une fois, après la remise à zéro du lancement (le drapeau est retiré à la lecture).
  const depart = opts.store && lireNouveauDepart(opts.store) ? avisNouveauDepart(traducteurDuSocle()) : null;
  // Lot Q1 : « Ton appareil limite l'affichage à 30 images par seconde… » — une ligne discrète, une fois par session, jamais en partie.
  const bridageNote = el("p", { classe: "accueil__bridage", attrs: { id: "home-bridage", hidden: true } });
  const gauche = el("div", { classe: "accueil__gauche" }, el("div", { classe: "accueil__tete" }, title, subtitle, mecanique.element), depart, astuce, bridageNote, replique, tuiles, status, play, el("div", { classe: "accueil__actions" }, archives, help, settings), revoked);

  // ——— Colonne de droite : le carnage du jour, le classement, le compte à rebours, le profil ———
  const carnageMorts = el("span", { classe: "carnage-jour__morts" });
  const carnageVoir = second("home-carnage", "accueil.carnage.voir", () => opts.onCarnage());
  carnageVoir.classList.add("carnage-jour__voir");
  const carnageTexte = el("span", { classe: "carnage-jour__texte" });
  const carnage = el("div", { classe: "carnage-jour", attrs: { id: "home-deaths", hidden: true } }, icone("crane", { taille: 40 }), el("div", { classe: "carnage-jour__corps" }, carnageMorts, carnageTexte), carnageVoir);
  const boardTitre = el("span", { classe: "classement-jour__titre" });
  const boardList = el("ol", { classe: "lignes lignes--courtes" });
  const boardVide = lier(el("p", { classe: "classement-jour__vide" }), "accueil.classement.vide");
  const rank = el("p", { classe: "classement-jour__rang", attrs: { id: "home-rank" } });
  const boardAll = el("button", { classe: "lien", attrs: { type: "button", id: "home-board" } });
  lier(boardAll, "accueil.classement.tout");
  boardAll.addEventListener("click", () => opts.onBoard());
  // Lot 31 : « Voir la course du n° 1 », à côté de « Tout le classement » ; absent sans classé.
  const boardCourse = el("button", { classe: "lien", attrs: { type: "button", id: "home-board-course", hidden: true } });
  lier(boardCourse, "classement.course");
  boardCourse.addEventListener("click", () => opts.onCourse());
  const boardActions = el("div", { classe: "actions" }, boardAll, boardCourse);
  const board = el("div", { classe: "classement-jour", attrs: { id: "home-leaderboard", hidden: true } }, boardTitre, boardList, boardVide, rank, boardActions);
  const countdown = el("span", { classe: "accueil__decompte", attrs: { id: "home-countdown", "aria-live": "off" } });
  const profil = el("a", { classe: "lien", attrs: { id: "home-profil", href: opts.profilHref } });
  lier(profil, "accueil.profil");
  const droite = el("div", { classe: "accueil__droite" }, el("div", { classe: "accueil__fantomes" }, fantome), carnage, board, el("div", { classe: "accueil__pied" }, countdown, profil));

  const etiquette = el("main", { classe: "etiquette etiquette--accueil doux-panneau" }, el("div", { classe: "accueil__grille" }, gauche, droite));
  const hoteMessage = el("div", { classe: ["message-direct", "message-direct--accueil"] });
  root.append(plaque, hoteMessage, el("div", { classe: "accueil__defile" }, etiquette));
  // Lot S1 : Discord et Ko-fi, deux plaques discrètes en bas à gauche de l'accueil (à la demande ; jamais en partie : elles sont dans l'écran d'accueil).
  void import("@cdj/ui/src/liensCommunauteJeu").then((m) => {
    const poser = () => {
      root.querySelector("#communaute")?.remove();
      root.append(m.liensCommunaute());
    };
    poser();
    onLangue(poser);
  });
  document.body.append(root);
  suivreDialogue(root); // lot I6 : focus mis dedans à l'ouverture, rendu à la fermeture
  // Lot I6 : « JOUER » prend le focus, sauf si un dialogue posé au-dessus de l'accueil l'a (« Comment jouer » à la première visite).
  const focusJouer = () => {
    const dessus = document.activeElement?.closest('[role="dialog"]');
    if (!dessus || dessus === root) play.focus({ preventScroll: true });
  };

  let open = false;
  let ready = false;
  let view: HomeView | null = null;
  let bride = false;
  let bridageDit = false;
  let bridageMontree = false;
  const majBridage = () => {
    if (!open || !bride) bridageMontree = false;
    else if (!bridageDit) bridageDit = bridageMontree = true;
    bridageNote.textContent = bridageMontree ? t("reglages.bridage") : "";
    bridageNote.hidden = !bridageMontree;
  };
  const changed = () => opts.onChange?.();

  const show = (v: HomeView) => {
    view = v;
    root.setAttribute("aria-label", t("accueil.aria"));
    title.textContent = v.title;
    subtitle.textContent = v.subtitle;
    mecanique.maj(v.mecanique);
    replique.textContent = v.replique ? t("commun.citation", { texte: v.replique }) : "";
    recordValeur.textContent = v.record.valeur;
    recordSous.textContent = v.record.sous;
    serieValeur.textContent = v.serie.valeur;
    serieSous.textContent = v.serie.sous;
    status.textContent = v.status;
    fantome.textContent = t("fantome.bouton", { nom: v.fantome.nom });
    if (ready) lier(play, BOUTON_JOUER[v.etat]);
    play.dataset.etat = v.etat;
    rank.textContent = v.rank;
    rank.hidden = v.rank === "";
    countdown.textContent = v.countdown;
    if (bridageMontree) bridageNote.textContent = t("reglages.bridage");
    revoked.hidden = !v.revoked;
    if (v.revoked) revoked.textContent = t("erreur.code_revoked");
    carnage.hidden = v.carnage === null;
    if (v.carnage) {
      carnageMorts.textContent = t("accueil.carnage.morts", { n: v.carnage.morts, total: fNombre(v.carnage.morts) });
      carnageTexte.textContent = t(v.carnage.morts > 0 ? "accueil.carnage.tous" : "accueil.carnage.aucun");
      carnageVoir.hidden = !v.carnage.peut;
    }
    board.hidden = v.board === null;
    if (v.board) {
      boardTitre.textContent = `${t("accueil.classement.titre")} · ${t("rang.classes", { n: v.board.participants, total: fNombre(v.board.participants) })}`;
      boardList.replaceChildren(...v.board.rows.slice(0, 5).map((r) => ligneClassement(r, false)));
      boardVide.hidden = v.board.rows.length > 0;
      boardAll.hidden = v.board.rows.length === 0;
      boardCourse.hidden = !v.board.course;
    }
  };
  onLangue(() => changed()); // main.ts redessine la vue dans la nouvelle langue (`home.update`)

  play.addEventListener("click", () => {
    if (ready) opts.onPlay();
  });
  const self: Home = {
    hoteMessage,
    get isOpen() {
      return open;
    },
    get ready() {
      return ready;
    },
    bridage(v) {
      bride = v;
      majBridage();
    },
    open(v) {
      show(v);
      open = true;
      majBridage();
      root.hidden = false;
      document.body.classList.add("home-open");
      if (ready) focusJouer();
      changed();
    },
    close() {
      open = false;
      majBridage();
      root.hidden = true;
      document.body.classList.remove("home-open");
      (document.activeElement as HTMLElement | null)?.blur?.();
      changed();
    },
    update: show,
    setReady(on) {
      ready = on;
      play.disabled = !on;
      settings.disabled = !on;
      if (on && view) lier(play, BOUTON_JOUER[view.etat]);
      else lier(play, "page.preparation");
      if (on && open) focusJouer();
    },
    setCountdown(text) {
      if (countdown.textContent !== text) countdown.textContent = text;
    },
    focus() {
      if (open && ready) focusJouer();
    },
  };
  return self;
}
