import type { JumpMedal, JumpMedals } from "@cdj/jump-sim";
import type { Suite } from "@cdj/profile";
import { bouton, el } from "@cdj/ui";
import { echelle, encore, passerAuToucher, pastille } from "./arriveePieces";
import { creerCadre } from "./cadre";
import { ligneClassement } from "./home";
import { lier, onLangue, t } from "./i18n";
import { elementsDeSuite } from "./jeuSuivant";
import type { RankView } from "./rankView";

// L'écran d'arrivée du niveau du jour (lot 10 ; les morceaux, les scénarios et les lectures gardent le bandeau du lot 2). **Lot UI2-J : maquette MQ3, variante A** :
// un panneau de la variante douce **sur le côté** (en bas en portrait), le niveau reste visible derrière un aplat. La médaille et le temps d'abord ; record, morts
// et place en étiquettes ; « Encore … pour l'Or » ; l'échelle ; la phrase ; **REJOUER seul en action forte**, puis Partager, le carnage, l'accueil ; dessous, à faire
// défiler, le classement (envoi, pseudo), le premier, le carnage de tout le monde, les chiffres du jour et le compte à rebours ; **sous le panneau**, le jeu
// suivant du jour (lot I3). Il s'ouvre **après** le carnage. DOM seulement : les textes viennent de `homeLogic.ts` et `rankView.ts`. Ses boutons ne répondent
// qu'à un appui commencé sur lui (le doigt qui passe le carnage ne déclenche rien).

export interface ArrivalView {
  /** « Jump n° 12 · Néon » : ce qu'on vient de finir. */
  context: string;
  /** Une archive ou un jour à venir : la ligne qui le dit (« Archive du … : ne compte pas dans ta série »), sinon "". */
  mode: string;
  time: string;
  medal: JumpMedal | null;
  medalText: string;
  /** Les pas de cet essai et du meilleur du jour, et les seuils : « Encore … pour l'Or » et l'échelle. */
  ticks: number;
  bestTicks: number;
  medals: JumpMedals;
  /** « Nouveau record du jour ! » ou « Meilleur du jour : … ». */
  best: string;
  newBest: boolean;
  /** Morts du jour (l'autocollant) et la phrase de leur palier. */
  deaths: number;
  phrase: string;
  /** « 12 morts aujourd'hui · 5 essais », les morts de cet essai, la série. */
  stats: string;
  run: string;
  streak: string;
  countdown: string;
  canCarnage: boolean;
  canShare: boolean;
}

export interface ArrivalOptions {
  onReplay(): void;
  onShare(): void;
  onCarnage(): void;
  onHome(): void;
  /** Lot I5 : « Tout le classement › » (l'écran du classement du jour). */
  onBoard?(): void;
  /** Lot P1 : le pseudo choisi dans le formulaire du classement. */
  onName?(name: string): void;
  /** Lot P1 : « Recharger » (une nouvelle version du jeu). */
  onReload?(): void;
  /** Lot P2 : « Regarder le premier » (la lecture de son essai). */
  onFirst?(): void;
  /** Lot P3 : « Le carnage de tout le monde » (l'échantillon du serveur, ton essai en héros). */
  onEveryone?(): void;
}

export interface Arrival {
  readonly shown: boolean;
  show(view: ArrivalView): void;
  hide(): void;
  setCountdown(text: string): void;
  /** Résultat du partage : un message (« Copié dans le presse-papiers »), et le texte à sélectionner si rien n'a marché. */
  shareResult(message: string, fallbackText: string | null): void;
  readonly message: string;
  /** Lot P1 : le classement (rang, top 10, état, pseudo). */
  setRank(view: RankView): void;
  /** Lot P1 : ce qui est affiché du classement (tests). */
  readonly rank: { shown: boolean; status: string; rows: number };
  /** Lot P2 : le nom du premier pour « Regarder le premier », ou `null` : caché (pas de premier, ou c'est toi). */
  setFirst(name: string | null): void;
  readonly first: string | null;
  /** Lot P3 : le compteur du carnage de tout le monde (« 142 vies de 37 joueurs »), ou `null` : caché (pas d'échantillon). */
  setEveryone(label: string | null): void;
  readonly everyone: string | null;
  /** Lot I3 (plateforme) : « Jeu suivant du jour : Track › » ou « Journée parfaite ! » + « ‹ DU JOUR » (`null` : rien, le serveur n'a pas répondu). */
  setSuite(suite: Suite | null): void;
  readonly suite: Suite | null;
  /** Lot N2 : l'emplacement du message en direct (en haut de l'arrivée) ; vide, il n'occupe aucune place. */
  readonly hoteMessage: HTMLElement;
}

export function mountArrival(opts: ArrivalOptions): Arrival {
  // Règle de Nathan (lot I5) : on reste dans le jeu tant qu'on ne choisit pas d'en sortir — l'arrivée est posée sur la scène, comme les autres écrans.
  const cadre = creerCadre({ id: "arrival", titreAria: "arrivee.aria", retour: "portail", panneau: true });
  const root = cadre.racine;
  root.classList.add("cadre--arrivee");

  const titre = lier(el("h1", { classe: "arrivee__titre doux-legende" }), "arrivee.titre");
  const context = el("p", { classe: "doux-legende" });
  const mode = el("p", { classe: "arrivee__mode" });
  const time = el("span", { classe: "arrivee__temps", attrs: { id: "arrival-time" } });
  const medalSlot = el("span", { classe: "arrivee__pastille" });
  const medalText = el("span", { classe: "arrivee__medaille-texte" });
  const medalRow = el("div", { classe: "arrivee__medaille", attrs: { id: "arrival-medal" } }, medalSlot, el("div", { classe: "arrivee__resultat" }, time, medalText));
  const best = el("span", { classe: "arrivee__meilleur doux-puce" });
  const deathsN = el("span", { classe: "arrivee__morts-nombre" });
  const deathsW = el("span");
  const deaths = el("span", { classe: "arrivee__morts doux-puce", attrs: { id: "arrival-deaths" } }, deathsN, deathsW);
  const rankLine = el("span", { classe: "arrivee__rang doux-puce", attrs: { hidden: true } });
  const rankTitle = lier(el("span", { classe: "dj-cache" }), "arrivee.classement");
  const rankStatus = el("span", { classe: "arrivee__rang-valeur", attrs: { id: "arrival-rank", role: "status" } });
  rankLine.append(rankTitle, rankStatus);
  const puces = el("div", { classe: "doux-puces arrivee__puces" }, best, deaths, rankLine);
  const next = el("p", { classe: "arrivee__prochaine" });
  const ladder = el("div", { classe: "arrivee__echelle" });
  const phrase = el("p", { classe: "arrivee__phrase doux-bloc", attrs: { id: "arrival-phrase" } });

  const replay = bouton({ texte: t("arrivee.rejouer"), variante: "jump", pleineLargeur: true }) as HTMLButtonElement;
  replay.id = "arrival-replay";
  lier(replay, "arrivee.rejouer");
  const second = (id: string, cle: string) => {
    const b = bouton({ texte: t(cle), variante: "secondaire" }) as HTMLButtonElement;
    b.id = id;
    lier(b, cle);
    return b;
  };
  const carnage = second("arrival-carnage", "arrivee.carnage");
  const share = second("arrival-share", "arrivee.partager");
  const message = el("div", { classe: "arrivee__message", attrs: { role: "status" } });
  const fallback = el("textarea", { classe: "champ arrivee__secours", attrs: { readonly: true, rows: 3, hidden: true } });

  // Lot P1 : le classement du jour (titre, état de l'envoi, Recharger, formulaire du pseudo, le haut et ta ligne).
  const rankBox = el("section", { classe: "arrivee__classement", attrs: { hidden: true } });
  const rankHead = el("span", { classe: "legende" });
  const reload = second("arrival-reload", "commun.recharger");
  reload.hidden = true;
  const nameInput = el("input", { classe: "champ", attrs: { id: "arrival-name", type: "text", maxlength: 20, autocomplete: "off" } });
  lier(nameInput, "arrivee.pseudo", undefined, "placeholder");
  lier(nameInput, "arrivee.pseudo", undefined, "aria-label");
  const nameOk = bouton({ texte: t("arrivee.pseudo.ok"), variante: "secondaire" }) as HTMLButtonElement;
  nameOk.type = "submit";
  nameOk.id = "arrival-name-ok";
  lier(nameOk, "arrivee.pseudo.ok");
  const nameError = el("div", { classe: "arrivee__erreur" });
  const suggestions = el("div", { classe: "arrivee__suggestions" });
  const nameForm = el("form", { classe: "arrivee__pseudo", attrs: { hidden: true } }, nameInput, nameOk, nameError, suggestions);
  const rankList = el("ol", { classe: "lignes" });
  const boardAll = el("button", { classe: "lien", attrs: { type: "button", id: "arrival-board" } });
  lier(boardAll, "arrivee.classementTout");
  rankBox.append(rankHead, reload, nameForm, rankList, boardAll);
  // Taper son pseudo ne commande pas le personnage (R recommence, Espace saute…) : les touches restent dans le champ.
  for (const type of ["keydown", "keyup"] as const) nameInput.addEventListener(type, (e) => e.stopPropagation());
  nameForm.addEventListener("submit", (e) => {
    e.preventDefault();
    opts.onName?.(nameInput.value);
  });

  const first = second("arrival-first", "arrivee.premier");
  first.hidden = true;
  const everyone = second("arrival-everyone", "arrivee.toutLeMonde");
  everyone.hidden = true;
  const home = second("arrival-home", "arrivee.accueil");
  const rangee = el("div", { classe: "arrivee__rangee" }, share, carnage, home);
  const autres = el("div", { classe: "arrivee__rangee" }, everyone, first);
  const stats = el("p", { classe: "arrivee__stats" });
  const countdown = el("p", { classe: "arrivee__decompte" });
  const hint = lier(el("p", { classe: "arrivee__clavier" }), "arrivee.aideClavier");

  cadre.corps.append(el("div", { classe: "arrivee__tete" }, titre, context), mode, medalRow, puces, next, ladder, phrase, el("div", { classe: "arrivee__actions" }, replay, rangee), message, fallback, rankBox, autres, stats, countdown, hint);
  passerAuToucher(root, () => {});
  // Lot I3 : la suite de la journée, **sous le panneau** (rempli une fois l'envoi accepté : `setSuite`).
  const suiteBox = el("div", { classe: "arrivee__suite", attrs: { id: "arrival-next", hidden: true } });
  cadre.pied.append(suiteBox);
  // Lot N2 : le message en direct, tout en haut de ce qui défile (avant l'étiquette) ; vide, il n'occupe aucune place.
  const hoteMessage = el("div", { classe: ["message-direct", "message-direct--arrivee"] });
  cadre.defile.prepend(hoteMessage);

  // Le doigt qui passe le carnage peut se lever sur l'écran qui vient de s'ouvrir : son « clic » ne doit pas toucher un bouton. Un bouton ne
  // répond qu'à un appui commencé sur l'écran d'arrivée (ou au clavier, `detail` 0).
  let armed = false;
  for (const type of ["pointerdown", "touchstart", "mousedown"] as const) root.addEventListener(type, () => (armed = true), { capture: true, passive: true });
  const on = (b: HTMLButtonElement, f: () => void, blur = true) =>
    b.addEventListener("click", (e) => {
      if (!armed && e.detail !== 0) return;
      if (blur) b.blur();
      f();
    });
  on(replay, () => opts.onReplay());
  on(share, () => opts.onShare(), false);
  on(carnage, () => opts.onCarnage());
  on(home, () => opts.onHome());
  on(reload, () => opts.onReload?.());
  on(first, () => opts.onFirst?.());
  on(everyone, () => opts.onEveryone?.());
  on(boardAll, () => opts.onBoard?.());

  let shown = false;
  let note = "";
  let rankShown = { shown: false, status: "", rows: 0 };
  let suggestionKey = "";
  let firstName: string | null = null;
  let everyoneLabel: string | null = null;
  let suiteShown: Suite | null = null;
  /** Dessine la suite (le DOM vient du kit, à la demande) ; une suite remplacée entre-temps n'est pas dessinée. */
  const poserSuite = (suite: Suite): void => void elementsDeSuite(suite).then((els) => suiteShown === suite && suiteBox.replaceChildren(...els));
  let view: ArrivalView | null = null;

  const render = (v: ArrivalView) => {
    view = v;
    mode.textContent = v.mode;
    mode.hidden = v.mode === "";
    context.textContent = v.context;
    time.textContent = v.time;
    deathsN.textContent = String(v.deaths);
    deathsW.textContent = t("arrivee.morts", { n: v.deaths });
    medalSlot.replaceChildren(pastille(v.medal));
    medalRow.dataset.medal = v.medal ?? "";
    medalText.textContent = v.medalText;
    next.textContent = encore(v.ticks, v.medals);
    next.hidden = next.textContent === "";
    ladder.replaceChildren(echelle(v.medals, v.bestTicks));
    best.textContent = v.best;
    best.hidden = v.best === "";
    best.classList.toggle("arrivee__meilleur--record", v.newBest);
    best.classList.toggle("doux-puce--forte", v.newBest);
    phrase.textContent = t("commun.citation", { texte: v.phrase });
    stats.textContent = [v.stats, v.run, v.streak].filter(Boolean).join(" · ");
    countdown.textContent = v.countdown;
    carnage.hidden = !v.canCarnage;
    share.hidden = !v.canShare;
  };
  onLangue(() => {
    if (view && shown) render(view);
    if (firstName !== null) lier(first, "arrivee.premier", { nom: firstName });
    if (suiteShown) poserSuite(suiteShown);
  });

  return {
    hoteMessage,
    get suite() {
      return suiteShown;
    },
    setSuite(suite) {
      suiteShown = suite;
      suiteBox.hidden = suite === null;
      if (suite) poserSuite(suite);
      else suiteBox.replaceChildren();
    },
    get everyone() {
      return everyoneLabel;
    },
    setEveryone(label) {
      everyoneLabel = label;
      everyone.hidden = label === null;
      if (label !== null) everyone.setAttribute("aria-description", label);
    },
    get rank() {
      return rankShown;
    },
    get first() {
      return firstName;
    },
    setFirst(name) {
      firstName = name;
      first.hidden = name === null;
      if (name !== null) lier(first, "arrivee.premier", { nom: name });
    },
    setRank(v) {
      rankShown = { shown: v.shown, status: v.status, rows: v.rows.length };
      rankBox.hidden = !v.shown;
      rankLine.hidden = !v.shown;
      if (!v.shown) return;
      rankHead.textContent = v.title;
      rankStatus.textContent = v.status;
      rankStatus.dataset.tone = v.tone;
      reload.hidden = !v.reload;
      const wasHidden = nameForm.hidden;
      nameForm.hidden = !v.askName;
      nameError.textContent = v.nameMessage;
      nameOk.disabled = false;
      // Les pseudos libres proposés : un bouton chacun (le toucher le choisit) ; reconstruits seulement s'ils changent.
      const key = v.suggestions.join("|");
      if (key !== suggestionKey) {
        suggestionKey = key;
        suggestions.replaceChildren(
          ...v.suggestions.map((name) => {
            const b = bouton({ texte: name, variante: "secondaire" }) as HTMLButtonElement;
            b.classList.add("arrivee__suggestion");
            b.addEventListener("click", () => {
              nameInput.value = name;
              opts.onName?.(name);
            });
            return b;
          }),
        );
      }
      if (v.askName && wasHidden) nameInput.focus({ preventScroll: true });
      const lignes = v.rows.map((r) => ligneClassement(r, false));
      if (v.gap && lignes.length > 1) lignes.splice(lignes.length - 1, 0, el("li", { classe: "ligne ligne--trou", attrs: { "aria-hidden": "true" }, texte: "…" }));
      rankList.replaceChildren(...lignes);
      boardAll.hidden = v.rows.length === 0 || !opts.onBoard;
    },
    get shown() {
      return shown;
    },
    get message() {
      return note;
    },
    show(v) {
      render(v);
      note = "";
      message.textContent = "";
      fallback.hidden = true;
      root.hidden = false;
      armed = false;
      cadre.defile.scrollTop = 0;
      root.classList.remove("arrivee--vue");
      shown = true;
    },
    hide() {
      root.hidden = true;
      shown = false;
    },
    setCountdown(text) {
      if (countdown.textContent !== text) countdown.textContent = text;
    },
    shareResult(text, fallbackText) {
      note = text;
      message.textContent = text;
      fallback.hidden = fallbackText === null;
      if (fallbackText !== null) {
        fallback.value = fallbackText;
        fallback.focus({ preventScroll: true });
        fallback.select();
      }
    },
  };
}
