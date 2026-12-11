import "@cdj/ui/src/avatar.css";
import "@cdj/ui/src/avatar-liste.css";
import "@cdj/ui/src/avatar-grand.css";
import "@cdj/ui/src/classement.css";
import { DELAI_ENVOI_MS, call, type ApiResult } from "@cdj/profile";
import { avatar, el } from "@cdj/ui";
import { ligne, podium, type PlaceClassement, type TraducteurClassement } from "@cdj/ui/src/classement";
import type { Medal } from "@cdj/sim";
import type { Cadre } from "../cadre";
import { CATALOGUE_CLASSEMENT } from "@cdj/ui/src/catalogue.classement";

// Lot PCG2 (plateforme et Track) — **le classement d'un circuit de la campagne, côté jeu** : les deux appels au serveur (`POST /api/campagne/submit`, `GET /api/campagne/<circuit>/leaderboard`) et le
// panneau « Classement » / “Leaderboard” (les dix premiers et ta ligne, au format des classements de la plateforme : le podium et la liste de `@cdj/ui/src/classement`, lot U6). **Chargé à la demande**
// par l'arrivée de la campagne (`modeCampagne.ts`) : rien au premier chargement (budget `track.horsThree`). Hors ligne ou refusé, rien ne casse : le temps reste celui de l'appareil. Tout texte venu
// du serveur (un pseudo) se pose en `textContent` (`el` de `@cdj/ui`), jamais en HTML.

export interface LigneCircuit {
  rank: number;
  name: string;
  ms: number;
  medal: Medal | null;
  /** La référence publique du joueur (la couleur de ses initiales) ; jamais son identifiant secret. */
  ref?: string;
}
export interface ClassementCircuit {
  circuit: string;
  participants: number;
  top: LigneCircuit[];
  me: LigneCircuit | null;
}
export interface EnvoiCircuit {
  accepted: true;
  improved: boolean;
  circuit: string;
  ms: number;
  bestMs: number;
  rank: number;
  participants: number;
  medal: Medal | null;
  bestMedal: Medal | null;
}

const enTete = (playerId: string): Record<string, string> => ({ "X-Player-Id": playerId }); // jamais dans l'adresse (lot 32)

/** Envoie une course : le serveur la rejoue et répond avec SON temps, ta place et le nombre de classés. `name` : le pseudo, la première fois (il est réservé à son premier propriétaire). */
export const envoyerCourse = (base: string, playerId: string, circuit: string, replay: string, name: string | null): Promise<ApiResult<EnvoiCircuit>> =>
  call<EnvoiCircuit>(base, "POST", "/api/campagne/submit", { circuit, replay, ...(name ? { name } : {}) }, DELAI_ENVOI_MS, enTete(playerId));

/** Les premiers d'un circuit, ta ligne et le nombre de classés. */
export const lireClassement = (base: string, playerId: string, circuit: string, limit = 10): Promise<ApiResult<ClassementCircuit>> =>
  call<ClassementCircuit>(base, "GET", `/api/campagne/${encodeURIComponent(circuit)}/leaderboard?limit=${limit}`, undefined, undefined, enTete(playerId));

/** Les photos : de la taille du podium et de la liste de la plateforme (`PHOTOS` du portail). */
const PHOTOS = { premier: 112, suivant: 92, ligne: 48 } as const;

export interface OutilsClassement {
  t: (cle: string, p?: Record<string, string | number>) => string;
  fTemps: (ms: number) => string;
  fEcart: (ms: number) => string;
  fRang: (n: number) => string;
  fNombre: (n: number) => string;
  creerCadre: (o: { id: string; titreAria: string; retour: "portail" | "jeu"; onRetour?: () => void; haut?: boolean }) => Cadre;
  onLangue: (f: () => void) => void;
  /** Le nom du circuit (« 1-1 ») et la lecture du classement (le jeu sait l'adresse du serveur et l'identifiant). */
  nom: string;
  lire: () => Promise<ApiResult<ClassementCircuit>>;
  /** Le code d'erreur d'une lecture refusée, traduit (`messageErreur`). */
  erreur: (code: string) => string;
  ajouterTextes: (textes: never) => void;
  traducteur: () => unknown;
}

/** Le panneau du classement du circuit ; `ouvrir` le (re)charge, `fermer` le cache. */
export function monterPanneau(o: OutilsClassement): { ouvrir(): void; fermer(): void; ouvert(): boolean } {
  const { t } = o;
  o.ajouterTextes(CATALOGUE_CLASSEMENT as never); // les textes du composant commun (podium « Place à prendre »…), avec ceux du catalogue du jeu
  /** Le traducteur du composant commun : le catalogue du jeu et du socle, qui porte aussi `classement.*` une fois les textes ajoutés. */
  const tc = (): TraducteurClassement => o.traducteur() as unknown as TraducteurClassement;
  let ouvert = false;
  let donnees: ClassementCircuit | "erreur" | "chargement" = "chargement";
  let derniereErreur = "";
  const cadre = o.creerCadre({ id: "campagne-classement", titreAria: "campagne.classement.aria", retour: "jeu", onRetour: () => fermer(), haut: true });

  const place = (l: LigneCircuit, premier: number, moi: boolean): PlaceClassement => ({
    rang: l.rank,
    rangLu: o.fRang(l.rank),
    nom: l.name,
    visuel: (taille) => avatar(tc() as never, { pseudo: l.name, ref: l.ref, taille: taille === "premier" ? PHOTOS.premier : taille === "suivant" ? PHOTOS.suivant : PHOTOS.ligne, decoratif: true }),
    valeur: o.fTemps(l.ms),
    ecart: l.rank === 1 ? null : o.fEcart(l.ms - premier),
    moi,
    toi: moi ? t("campagne.classement.toi") : null,
    repere: String(l.rank),
  });

  function dessiner(): void {
    cadre.corps.className = "etiquette__corps campagne-classement";
    const titre = el("h1", { classe: "etiquette__titre", texte: t("campagne.classement.titre", { nom: o.nom }) });
    if (donnees === "chargement") return void cadre.corps.replaceChildren(titre, el("p", { classe: "note", texte: t("arrivee.chargement") }));
    if (donnees === "erreur") return void cadre.corps.replaceChildren(titre, el("p", { classe: "status error", texte: derniereErreur || t("campagne.classement.erreur") }));
    const d = donnees;
    if (d.top.length === 0) return void cadre.corps.replaceChildren(titre, el("p", { classe: "note", texte: t("campagne.classement.vide") }));
    const tcl = tc();
    const premier = d.top[0]!.ms;
    const moiRang = d.me?.rank ?? null;
    const places = d.top.map((l) => place(l, premier, l.rank === moiRang));
    const absent = t("campagne.classement.absent");
    const reste = places.slice(3);
    const hors = d.me && d.me.rank > d.top.length ? place(d.me, premier, true) : null; // ta place, quand elle n'est pas parmi les premiers
    const avance = d.top.length > 1 ? o.fEcart(d.top[1]!.ms - premier).replace(/^[+−-]\s*/, "") : null;
    const enfants: HTMLElement[] = [titre, podium(tcl, places.slice(0, 3), { avance })];
    if (reste.length > 0) enfants.push(el("ol", { classe: "classement-liste", attrs: { start: String(reste[0]!.rang) } }, ...reste.map((p) => ligne(tcl, p, { absent }))));
    if (hors) enfants.push(el("ol", { classe: "classement-liste", attrs: { start: String(hors.rang) } }, ligne(tcl, hors, { absent })));
    enfants.push(el("p", { classe: "note", attrs: { "data-cle": "campagne-total" }, texte: t("campagne.classement.total", { total: o.fNombre(d.participants) }) }));
    cadre.corps.replaceChildren(...enfants);
  }

  function ouvrir(): void {
    ouvert = true;
    donnees = "chargement";
    dessiner();
    cadre.racine.hidden = false;
    cadre.corps.scrollTop = 0;
    void o.lire().then((r) => {
      if (!ouvert) return;
      if (r.ok) donnees = r.data;
      else {
        donnees = "erreur";
        derniereErreur = o.erreur(r.code);
      }
      dessiner();
    });
  }
  function fermer(): void {
    ouvert = false;
    cadre.racine.hidden = true;
  }
  o.onLangue(() => ouvert && dessiner());
  return { ouvrir, fermer, ouvert: () => ouvert };
}
