import "@cdj/ui/src/avatar.css";
import "@cdj/ui/src/avatar-liste.css";
import "@cdj/ui/src/avatar-grand.css";
import "@cdj/ui/src/classement.css";
import { DELAI_ENVOI_MS, call, isValidName, normalizeName, type ApiResult } from "@cdj/profile";
import type { JumpMedal } from "@cdj/jump-sim";
import { avatar, el } from "@cdj/ui";
import { ligne, podium, type PlaceClassement, type TraducteurClassement } from "@cdj/ui/src/classement";
import { CATALOGUE_CLASSEMENT } from "@cdj/ui/src/catalogue.classement";
import { creerCadre } from "../cadre";
import { ajouterTextes, fEcart, fNombre, fRang, fTicks, messageErreur, onLangue, t, traducteurDuSocle } from "../i18n";
import "./campagneClassement.css";

// Lot PJ1 (plateforme et Jump) — **le classement de chaque niveau de la campagne, côté jeu** (modèle : `apps/web/src/campagne/classementCircuit.ts`, PCG2) : les trois appels au serveur
// (`POST /api/jump/campagne/submit`, `GET /api/jump/campagne/<niveau>/leaderboard`, `GET /api/jump/campagne/me`), la place de l'arrivée (« #87 / 4 102 »), et le panneau « Leaderboard » (les dix premiers
// et ta ligne, au format des classements de la plateforme : le podium et la liste de `@cdj/ui/src/classement`, lot U6). **Chargé à la demande** (le nom `course-…` le compte parmi les morceaux à la
// demande de `mesureJump`), par l'arrivée et par le panneau de la campagne ; rien au premier chargement. Hors ligne, refusé ou en aperçu, rien ne casse : le temps reste celui de l'appareil.
// Tout texte venu du serveur (un pseudo) se pose en `textContent` (`el` de `@cdj/ui`), jamais en HTML ; l'identifiant secret voyage en `X-Player-Id`, jamais dans l'adresse.

/** Une ligne du classement d'un niveau : le temps en pas de simulation (120 par seconde), comme partout dans Jump. */
export interface LigneNiveau {
  rank: number;
  name: string;
  ticks: number;
  deaths: number;
  medal: JumpMedal | null;
  /** La référence publique du joueur (la couleur de ses initiales) ; jamais son identifiant secret. */
  ref?: string;
}
export interface ClassementNiveau {
  niveau: string;
  participants: number;
  top: LigneNiveau[];
  me: LigneNiveau | null;
}
export interface EnvoiNiveau {
  accepted: true;
  improved: boolean;
  niveau: string;
  ticks: number;
  deaths: number;
  bestTicks: number;
  bestDeaths: number;
  rank: number;
  participants: number;
  medal: JumpMedal | null;
  bestMedal: JumpMedal | null;
  /** Lot JCG9 : ce que le serveur a vu en rejouant la partie (masques 0 à 7) : les étoiles de cette partie, **toutes celles du joueur** pour ce niveau, et celles que cette partie vient d'ajouter. Absents d'un serveur d'avant les étoiles. */
  etoiles?: number;
  acquises?: number;
  nouvelles?: number;
}
export interface MesTemps {
  /** `etoiles` : le masque des étoiles acquises (bit n − 1 = étoile n, 0 à 7), absent d'un serveur d'avant le lot JCG9. */
  niveaux: { niveau: string; ticks: number; deaths: number; medal: JumpMedal | null; etoiles?: number }[];
}

const enTete = (playerId: string): Record<string, string> => ({ "X-Player-Id": playerId });

/** Envoie une partie : le serveur la rejoue et répond avec SON temps, ta place et le nombre de classés. `name` : le pseudo, la première fois (il est réservé à son premier propriétaire). */
export const envoyerPartie = (base: string, playerId: string, niveau: string, replay: string, name: string | null): Promise<ApiResult<EnvoiNiveau>> =>
  call<EnvoiNiveau>(base, "POST", "/api/jump/campagne/submit", { niveau, replay, ...(name ? { name } : {}) }, DELAI_ENVOI_MS, enTete(playerId));

/** Les premiers d'un niveau, ta ligne (si tu as un identifiant) et le nombre de classés. */
export const lireClassement = (base: string, playerId: string | null, niveau: string, limit = 10): Promise<ApiResult<ClassementNiveau>> =>
  call<ClassementNiveau>(base, "GET", `/api/jump/campagne/${encodeURIComponent(niveau)}/leaderboard?limit=${limit}`, undefined, undefined, playerId ? enTete(playerId) : undefined);

/** Tes meilleurs temps classés, un par niveau (liste vide sans identifiant ou sans temps). */
export const lireMesTemps = (base: string, playerId: string): Promise<ApiResult<MesTemps>> => call<MesTemps>(base, "GET", "/api/jump/campagne/me", undefined, undefined, enTete(playerId));

/** Ce que le jeu prête au classement : le serveur et l'identité du joueur. `null` partout où il n'y a pas de serveur (ni adresse d'API, ni démonstration : la campagne reste locale). */
export interface ServeurNiveaux {
  base: string;
  /** L'identifiant secret s'il existe (jamais créé par une lecture). */
  playerId: () => string | null;
  /** Le pseudo de la plateforme s'il existe. Sans lui, pas de compte : le pseudo est demandé à la première partie envoyée. */
  name: () => string | null;
  /** Le premier pseudo : le serveur dit s'il est libre ; l'identifiant est créé ici, à la première partie envoyée seulement. */
  choisirPseudo: (raw: string) => Promise<{ ok: true; playerId: string } | { ok: false; code: string }>;
}

/** Le texte d'un code d'erreur du serveur (catalogue commun, ou celui de la campagne pour `campaign_ghost_copy`). */
const erreur = (code: string): string => messageErreur(code);

/** Les photos : de la taille du podium et de la liste de la plateforme. */
const PHOTOS = { premier: 112, suivant: 92, ligne: 48 } as const;

/** Le traducteur du composant commun (podium « Place à prendre »…) : celui du jeu, qui porte aussi `classement.*` une fois les textes ajoutés. */
const tc = (): TraducteurClassement => traducteurDuSocle() as unknown as TraducteurClassement;

/** « #87 / 4 102 » : la place, les nombres au format de la langue. */
export function dessinerPlace(boite: HTMLElement, r: { rank: number; participants: number }): void {
  boite.hidden = false;
  boite.replaceChildren(
    el(
      "div",
      { classe: "campagne-place", attrs: { id: "campagne-place", "data-rang": String(r.rank), "data-total": String(r.participants) } },
      el("span", { classe: "campagne-place__legende", texte: t("campagne.place.legende") }),
      el("span", { classe: "campagne-place__valeur", texte: t("campagne.place", { rang: fNombre(r.rank), total: fNombre(r.participants) }) }),
    ),
  );
}

/**
 * La place de l'arrivée : envoie la partie quand le joueur a un compte (un pseudo), sinon demande le pseudo. Rien ne casse : hors ligne, en aperçu (écriture refusée) ou refusé, le temps reste celui
 * de l'appareil. Rend la promesse de l'envoi (les tests l'attendent) ; jamais ne lève.
 */
export async function classerPartie(boite: HTMLElement, srv: ServeurNiveaux, niveau: string, replay: string, surReponse?: (r: EnvoiNiveau) => void): Promise<void> {
  const note = (texte: string, ton = "") => el("div", { classe: `status ${ton}`.trim(), texte });
  boite.hidden = false;
  const envoyer = async (id: string, pseudo: string | null): Promise<void> => {
    boite.replaceChildren(note(t("campagne.place.envoi")));
    const r = await envoyerPartie(srv.base, id, niveau, replay, pseudo).catch((): ApiResult<EnvoiNiveau> => ({ ok: false, status: 0, code: "network", message: "" }));
    if (r.ok) {
      surReponse?.(r.data); // lot JCG9 : le serveur a rejoué la partie ; ses étoiles font foi
      return dessinerPlace(boite, r.data);
    }
    if (r.code === "name_taken" || r.code === "invalid_name") return demanderPseudo(r.code);
    if (r.status === 0 || r.status >= 429 || r.code === "timeout") return void boite.replaceChildren(note(t("campagne.place.local")));
    boite.replaceChildren(note(t("campagne.place.refuse", { detail: erreur(r.code) }), "error"));
  };
  const demanderPseudo = (probleme?: string): void => {
    const champ = el("input", { classe: "champ", attrs: { type: "text", maxlength: "20", autocomplete: "off", id: "campagne-pseudo", "aria-label": t("campagne.place.pseudo.placeholder"), placeholder: t("campagne.place.pseudo.placeholder") } }) as HTMLInputElement;
    const ok = el("button", { classe: ["dj-bouton", "dj-bouton--jump"], attrs: { type: "submit" }, texte: t("campagne.place.pseudo.ok") });
    const message = el("div", { classe: "status error", texte: probleme ? erreur(probleme) : "" });
    const form = el("form", { classe: "campagne-pseudo" }, el("p", { classe: "note", texte: t("campagne.place.pseudo") }), champ, ok, message);
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const pseudo = normalizeName(champ.value);
      if (!isValidName(pseudo)) {
        message.textContent = erreur("invalid_name");
        return;
      }
      ok.disabled = true;
      const r = await srv.choisirPseudo(pseudo);
      if (r.ok) return void envoyer(r.playerId, pseudo);
      ok.disabled = false;
      message.textContent = erreur(r.code);
    });
    boite.replaceChildren(form);
  };
  const id = srv.playerId();
  const pseudo = srv.name();
  if (id && pseudo) await envoyer(id, pseudo);
  else demanderPseudo();
}

export interface OutilsClassementNiveau {
  /** Le niveau (« 1-1 ») dont le classement s'ouvre. */
  niveau: () => string;
  /** Le nom du niveau écrit dans le titre (« 1-1 Premiers pas »). */
  nom: () => string;
  lire: () => Promise<ApiResult<ClassementNiveau>>;
}

/** Le panneau « Leaderboard » d'un niveau ; `ouvrir` le (re)charge, `fermer` le cache. */
export function monterClassement(o: OutilsClassementNiveau): { ouvrir(): void; fermer(): void; ouvert(): boolean } {
  ajouterTextes(CATALOGUE_CLASSEMENT as never); // les textes du composant commun (podium « Place à prendre »…)
  let ouvert = false;
  let donnees: ClassementNiveau | "erreur" | "chargement" = "chargement";
  let derniereErreur = "";
  const cadre = creerCadre({ id: "campagne-classement", titreAria: "campagne.classement.aria", retour: "jeu", onRetour: () => fermer(), haut: true });

  const place = (l: LigneNiveau, premier: number, moi: boolean): PlaceClassement => ({
    rang: l.rank,
    rangLu: fRang(l.rank),
    nom: l.name,
    visuel: (taille) => avatar(tc() as never, { pseudo: l.name, ref: l.ref, taille: taille === "premier" ? PHOTOS.premier : taille === "suivant" ? PHOTOS.suivant : PHOTOS.ligne, decoratif: true }),
    valeur: fTicks(l.ticks),
    ecart: l.rank === 1 ? null : fEcart(l.ticks - premier),
    moi,
    toi: moi ? t("campagne.classement.toi") : null,
    repere: String(l.rank),
  });

  function dessiner(): void {
    cadre.corps.className = "etiquette__corps campagne-classement";
    const titre = el("h1", { classe: "etiquette__titre", texte: t("campagne.classement.titre", { nom: o.nom() }) });
    if (donnees === "chargement") return void cadre.corps.replaceChildren(titre, el("p", { classe: "note", texte: t("campagne.classement.chargement") }));
    if (donnees === "erreur") return void cadre.corps.replaceChildren(titre, el("p", { classe: "status error", texte: derniereErreur || t("campagne.classement.erreur") }));
    const d = donnees;
    if (d.top.length === 0) return void cadre.corps.replaceChildren(titre, el("p", { classe: "note", texte: t("campagne.classement.vide") }));
    const tcl = tc();
    const premier = d.top[0]!.ticks;
    const moiRang = d.me?.rank ?? null;
    const places = d.top.map((l) => place(l, premier, l.rank === moiRang));
    const absent = t("campagne.classement.absent");
    const reste = places.slice(3);
    const hors = d.me && d.me.rank > d.top.length ? place(d.me, premier, true) : null; // ta place, quand elle n'est pas parmi les premiers
    const avance = d.top.length > 1 ? fEcart(d.top[1]!.ticks - premier).replace(/^[+−-]\s*/, "") : null;
    const enfants: HTMLElement[] = [titre, podium(tcl, places.slice(0, 3), { avance })];
    if (reste.length > 0) enfants.push(el("ol", { classe: "classement-liste", attrs: { start: String(reste[0]!.rang) } }, ...reste.map((p) => ligne(tcl, p, { absent }))));
    if (hors) enfants.push(el("ol", { classe: "classement-liste", attrs: { start: String(hors.rang) } }, ligne(tcl, hors, { absent })));
    enfants.push(el("p", { classe: "note", attrs: { "data-cle": "campagne-total" }, texte: t("campagne.classement.total", { total: fNombre(d.participants) }) }));
    cadre.corps.replaceChildren(...enfants);
  }

  function ouvrir(): void {
    ouvert = true;
    donnees = "chargement";
    dessiner();
    cadre.racine.hidden = false;
    cadre.corps.scrollTop = 0;
    const demande = o.niveau();
    void o.lire().then((r) => {
      if (!ouvert || demande !== o.niveau()) return;
      if (r.ok) donnees = r.data;
      else {
        donnees = "erreur";
        derniereErreur = erreur(r.code);
      }
      dessiner();
    });
  }
  function fermer(): void {
    ouvert = false;
    cadre.racine.hidden = true;
  }
  onLangue(() => ouvert && dessiner());
  return { ouvrir, fermer, ouvert: () => ouvert };
}
