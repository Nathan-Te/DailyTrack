import { MONDES_CAMPAGNE, chargerRegistre, masqueValide, nombreEtoiles, type RegistreCampagne } from "@cdj/jump-sim/src/campagne";
import type { JumpMedals } from "@cdj/jump-sim";
import { bouton, el, suivreDialogue, svg } from "@cdj/ui";
import { petiteMedaille } from "@cdj/ui/src/doux";
import { MEDAL_TYPE } from "../dailyInfo";
import { en as TEXTES_EN } from "../catalogue.campagne.en";
import { fr as TEXTES_FR } from "../catalogue.campagne.fr";
import { ajouterTextes, fNombre, fTicks, onLangue, t } from "../i18n";
import {
  ETOILES_CAMPAGNE,
  ETOILES_PAR_MONDE,
  ETOILES_PAR_NIVEAU,
  NIVEAUX_CAMPAGNE,
  NIVEAUX_PAR_MONDE,
  ORDRE_MEDAILLES,
  chargerProgression,
  etatCase,
  finisDuMonde,
  masqueDuNiveau,
  mondeOuvert,
  niveauCourant,
  placeId,
  placeOuverte,
  totalMedailles,
  type CleMedaille,
  type PlaceCampagne,
  type StockageCampagne,
} from "./campagneLogique";
import type { MesTemps, ServeurNiveaux } from "./course-campagneClassement";
import "./campagneMenu.css";

// Lot JCG6 — **le panneau de la campagne du menu** (maquette `docs/jump/maquettes/menu-et-campagne.html`, partie « campagne ») : l'en-tête (retour, titre, niveaux finis sur 48, médailles gagnées), les six mondes,
// le chemin du monde choisi (huit niveaux en zigzag, **chacun avec la capture de son propre niveau**), le détail du niveau choisi (les quatre médailles : leur temps, et de qui il est — la preuve de l'auteur
// ou une partie du bot —, ton record, tes morts), le grand « Jouer ». **S'ouvre dans le menu sans chargement de niveau** : seul le registre (≈ 15 Ko) est lu ; les captures viennent à la demande, un monde à
// la fois (`import.meta.glob`, images figées dans le dépôt par `npm run campagne:vignettes`) ; le grand décor est la capture du niveau choisi, en fondu. Chargé à la demande par `course-menu.ts` (son nom
// `course-…` le met dans la liste « à la demande » de `mesureJump`). **Lot JCG9 : les étoiles** — trois par carte de niveau (acquises allumées, les autres éteintes, même sur un niveau pas encore fini), « 2 / 3 » dans le détail,
// « 17 / 24 » par monde (le monde verrouillé : « 0 / 24 »), « 87 / 144 » dans l'en-tête ; l'acquis est l'union de l'appareil (`e` de `jump:campagne`) et de ce que le serveur dit (`etoiles` de `GET me`). Jamais Échap : « ‹ » et la touche de retour de la manette ferment ; la progression vient de `jump:campagne`.

ajouterTextes({ fr: TEXTES_FR, en: TEXTES_EN });
export const TEXTES_CAMPAGNE = { fr: TEXTES_FR, en: TEXTES_EN };

/** Les captures figées (`vignettes/<monde>-<niveau>.jpg`) : **l'adresse** de chacune seulement (une ligne de texte dans ce module) ; le navigateur ne charge une image que quand une carte la montre. */
const VIGNETTES = import.meta.glob("./vignettes/*.jpg", { query: "?url", import: "default", eager: true }) as Record<string, string>;
/** L'adresse de la capture d'un niveau, ou `null` si elle n'existe pas (le dégradé du thème la remplace). */
function vignette(id: string): Promise<string | null> {
  return Promise.resolve(VIGNETTES[`./vignettes/${id}.jpg`] ?? null);
}

/** Les huit places du chemin (x, y en pourcent) : il monte en zigzag, comme sur la maquette (deux voisines se tiennent à plus d'une carte et son nom d'écart : rien ne se recouvre). */
const CHEMIN: readonly (readonly [number, number])[] = [
  [8, 76],
  [20, 54],
  [32, 74],
  [44, 46],
  [56, 70],
  [68, 32],
  [80, 60],
  [92, 22],
];

export interface HotePanneau {
  store: StockageCampagne | null;
  /** `?debug&ouverte` : tout est ouvert. */
  toutOuvert: boolean;
  /** Joue le niveau choisi. */
  jouer(place: PlaceCampagne): void;
  /** Le panneau s'est fermé (le menu reprend le focus et relit la progression). */
  fermer(): void;
  /** Lot PJ1 : le serveur du classement des niveaux (adresse de l'API et identité), ou absent / `null` : la campagne reste locale, ni place ni « Leaderboard ». */
  serveur?: ServeurNiveaux | null;
}

export interface Panneau {
  ouvrir(): Promise<void>;
  fermer(): void;
  readonly ouvert: boolean;
}

export function monterPanneau(h: HotePanneau): Panneau {
  const racine = el("div", { classe: "cp", attrs: { id: "campagne-panneau", role: "dialog", "aria-modal": "true", hidden: true } });
  const decorA = el("div", { classe: "cp__decor", attrs: { "aria-hidden": "true" } });
  const decorB = el("div", { classe: "cp__decor cp__decor--b", attrs: { "aria-hidden": "true" } });
  const haut = el("div", { classe: "cp__haut" });
  const mondes = el("nav", { classe: "cp__mondes", attrs: { "aria-label": "" } });
  const chemin = el("div", { classe: "cp__chemin" });
  const detail = el("aside", { classe: "cp__detail", attrs: { "aria-live": "polite" } });
  const jouerBloc = el("div", { classe: "cp__jouer-bloc" });
  // Lot UI3-J : deux panneaux posés sur le décor, l'en-tête avec les six mondes, et la fiche du niveau avec « Jouer » ; le chemin reste sur la scène.
  const entete = el("div", { classe: ["cp__entete", "doux-panneau"] }, haut, mondes);
  const fiche = el("div", { classe: ["cp__fiche", "doux-panneau"] }, detail, jouerBloc);
  racine.append(decorA, decorB, entete, chemin, fiche);
  document.body.append(racine);
  let jouerBouton: HTMLElement | null = null;
  suivreDialogue(racine, { focusInitial: () => jouerBouton });

  let registre: RegistreCampagne | null = null;
  let progression = chargerProgression(h.store);
  let choisi: PlaceCampagne = niveauCourant(progression);
  let ouvert = false;
  let decorActif: "a" | "b" = "a";
  let decorId = "";
  // ——— Lot PJ1 : ta place sur chaque niveau et le panneau « Leaderboard » (module à la demande, jamais chargé sans serveur) ———
  /** Tes temps classés (lus une fois à l'ouverture) ; `null` : pas lus (hors ligne, sans identifiant). */
  let tempsServeur: Map<string, MesTemps["niveaux"][number]> | null = null;
  /** Ta place par niveau, gardée tant que le panneau est ouvert (une partie jouée ferme le panneau : la page se recharge). */
  const places = new Map<string, { rank: number; participants: number } | "aucune">();
  let panneauClassement: Promise<ReturnType<typeof import("./course-campagneClassement")["monterClassement"]>> | null = null;
  let niveauClasse = "";
  async function ouvrirClassement(srv: ServeurNiveaux, id: string): Promise<void> {
    niveauClasse = id;
    panneauClassement ??= import("./course-campagneClassement").then((m) =>
      m.monterClassement({ niveau: () => niveauClasse, nom: () => `${niveauClasse} ${t(`campagne.niveau.${niveauClasse}`)}`, lire: () => m.lireClassement(srv.base, srv.playerId(), niveauClasse) }),
    );
    (await panneauClassement).ouvrir();
  }
  /** Lit tes temps classés (un seul appel) : c'est ce qui dit quels niveaux ont une place à demander. Hors ligne ou sans identifiant, rien ne casse. */
  async function lireTempsServeur(): Promise<void> {
    const srv = h.serveur;
    const id = srv?.playerId();
    if (!srv || !id) return;
    const m = await import("./course-campagneClassement");
    const r = await m.lireMesTemps(srv.base, id);
    if (!r.ok) return;
    tempsServeur = new Map(r.data.niveaux.map((n) => [n.niveau, n]));
    rafraichirEtoiles();
    const cible = racine.querySelector<HTMLElement>("#campagne-place-niveau"); // seule la ligne de la place se met à jour : le focus reste où il est
    if (cible && ouvert) poserPlace(cible, placeId(choisi));
  }
  /** Ta place sur le niveau choisi : « #87 / 4 102 » ; un niveau que tu n'as pas fini (ni ici, ni au classement) n'a pas de place. */
  function poserPlace(boite: HTMLElement, id: string): void {
    const srv = h.serveur;
    const connue = places.get(id);
    const fini = progression.niveaux[id] !== undefined || tempsServeur?.has(id) === true;
    if (!srv || !fini || connue === "aucune") return void (boite.textContent = t("campagne.panneau.placeAucune"));
    if (connue) return void boite.replaceChildren(t("campagne.panneau.place") + " ", el("b", { texte: t("campagne.place", { rang: fNombre(connue.rank), total: fNombre(connue.participants) }), attrs: { id: "campagne-place-niveau-valeur" } }));
    boite.textContent = t("campagne.panneau.place") + " …";
    const joueur = srv.playerId();
    if (!joueur) return void (boite.textContent = t("campagne.panneau.placeAucune"));
    void import("./course-campagneClassement")
      .then((m) => m.lireClassement(srv.base, joueur, id, 1))
      .then((r) => {
        if (!r.ok) return places.delete(id); // hors ligne ou refusé : rien n'est affiché de plus
        places.set(id, r.data.me ? { rank: r.data.me.rank, participants: r.data.participants } : "aucune");
        const cible = racine.querySelector<HTMLElement>("#campagne-place-niveau");
        if (cible && placeId(choisi) === id) poserPlace(cible, id);
      })
      .catch(() => places.delete(id));
  }

  // ——— Lot JCG9 : les étoiles acquises (l'appareil et le serveur, réunis : une étoile acquise ne se perd jamais) ———
  const masque = (id: string): number => masqueDuNiveau(progression, id) | masqueValide(tempsServeur?.get(id)?.etoiles);
  const etoilesNiveau = (id: string): number => nombreEtoiles(masque(id));
  const etoilesMonde = (m: number): number => Array.from({ length: NIVEAUX_PAR_MONDE }, (_, k) => etoilesNiveau(placeId({ monde: m, niveau: k }))).reduce((a, b) => a + b, 0);
  const etoilesTotal = (): number => Array.from({ length: MONDES_CAMPAGNE.length }, (_, m) => etoilesMonde(m)).reduce((a, b) => a + b, 0);
  /** Les trois étoiles d'un niveau (le bit `n − 1` : l'étoile `n`) : allumées pour celles qu'on a. Décoratives : le compte est dit en texte à côté. */
  function rangee(id: string, classe = ""): HTMLElement {
    const m = masque(id);
    return el("span", { classe: ["cp__etoiles", classe], attrs: { "aria-hidden": "true", "data-etoiles": id } }, ...Array.from({ length: ETOILES_PAR_NIVEAU }, (_, i) => el("span", { classe: ["cp__etoile", ((m >> i) & 1) === 1 && "cp__etoile--on"], texte: "★" })));
  }
  /** Relit les étoiles sans refaire les cartes (le serveur a répondu : ni le focus ni les captures ne bougent). */
  function rafraichirEtoiles(): void {
    for (const r of racine.querySelectorAll<HTMLElement>("[data-etoiles]")) {
      const m = masque(r.dataset.etoiles!);
      [...r.children].forEach((c, i) => c.classList.toggle("cp__etoile--on", ((m >> i) & 1) === 1));
    }
    const tot = racine.querySelector<HTMLElement>("#campagne-etoiles-total");
    if (tot) {
      tot.textContent = t("campagne.etoiles.total", { n: etoilesTotal(), max: ETOILES_CAMPAGNE });
      tot.setAttribute("aria-label", t("campagne.etoiles.aria", { n: etoilesTotal(), max: ETOILES_CAMPAGNE }));
    }
    racine.querySelectorAll<HTMLElement>("[data-monde-etoiles]").forEach((c) => (c.textContent = t("campagne.etoiles.monde", { n: etoilesMonde(Number(c.dataset.mondeEtoiles) - 1), max: ETOILES_PAR_MONDE })));
    const nd = racine.querySelector<HTMLElement>("#campagne-etoiles-niveau-compte");
    if (nd) nd.textContent = t("campagne.etoiles.niveau", { n: etoilesNiveau(placeId(choisi)), max: ETOILES_PAR_NIVEAU });
  }

  const medalles = (m: JumpMedals): Record<CleMedaille, number> => ({ author: m.author, gold: m.gold, silver: m.silver, bronze: m.bronze });
  const pastille = (cle: CleMedaille, obtenue = true): HTMLElement => petiteMedaille(MEDAL_TYPE[cle], t(obtenue ? "medaille.obtenue" : "medaille.pasEncore", { medaille: t(`campagne.med.${cle}`) }));
  /** Le cadenas d'un niveau ou d'un monde fermé (un dessin au trait, jamais un émoji). */
  const cadenas = (classe: string): SVGSVGElement => svg("svg", { classe, attrs: { viewBox: "0 0 24 24", width: 18, height: 18, fill: "none", stroke: "currentColor", "stroke-width": 2.5, "aria-hidden": "true", focusable: "false" } }, svg("path", { attrs: { d: "M5 11h14v10H5z M8 11V7a4 4 0 0 1 8 0v4" } }));

  /** Le grand décor : la capture du niveau choisi, en fondu (deux couches qui se relaient). */
  async function poserDecor(place: PlaceCampagne): Promise<void> {
    const id = placeId(place);
    if (id === decorId) return;
    decorId = id;
    const u = await vignette(id);
    if (decorId !== id) return; // un autre niveau a été choisi entre-temps
    const entrant = decorActif === "a" ? decorB : decorA;
    const sortant = decorActif === "a" ? decorA : decorB;
    entrant.style.backgroundImage = u ? `url("${u}")` : "";
    entrant.dataset.monde = String(place.monde + 1);
    entrant.classList.add("cp__decor--vu");
    sortant.classList.remove("cp__decor--vu");
    decorActif = decorActif === "a" ? "b" : "a";
  }

  function dessinerHaut(): void {
    const finis = Object.keys(progression.niveaux).length;
    const tot = totalMedailles(progression);
    const retour = bouton({ texte: "‹", variante: "secondaire", onClick: () => fermer() });
    retour.id = "campagne-retour";
    retour.setAttribute("aria-label", t("campagne.retour"));
    retour.classList.add("cp__retour");
    const barre = el("div", { classe: "cp__barre", attrs: { role: "progressbar", "aria-valuemin": 0, "aria-valuemax": NIVEAUX_CAMPAGNE, "aria-valuenow": finis, "aria-label": t("campagne.progression", { n: finis }) } }, el("i", { attrs: { style: "" } }));
    (barre.firstElementChild as HTMLElement).style.width = `${(finis / NIVEAUX_CAMPAGNE) * 100}%`;
    haut.replaceChildren(
      retour,
      el("h2", { classe: "cp__titre", texte: t("campagne.titre") }),
      el(
        "div",
        { classe: "cp__compte" },
        el("div", { classe: "cp__chiffre", texte: t("campagne.progression", { n: finis }), attrs: { id: "campagne-progression" } }),
        el("div", { classe: "cp__etoiles-total", texte: t("campagne.etoiles.total", { n: etoilesTotal(), max: ETOILES_CAMPAGNE }), attrs: { id: "campagne-etoiles-total", "aria-label": t("campagne.etoiles.aria", { n: etoilesTotal(), max: ETOILES_CAMPAGNE }) } }),
        barre,
        el("div", { classe: "cp__meds" }, ...ORDRE_MEDAILLES.map((c, i) => el("span", { classe: "cp__med", attrs: { "data-medaille": c } }, pastille(c), String(tot[i])))),
      ),
    );
  }

  function dessinerMondes(): void {
    racine.setAttribute("aria-label", t("campagne.titre"));
    mondes.setAttribute("aria-label", t("campagne.mondes.aria"));
    mondes.replaceChildren(
      ...Array.from({ length: MONDES_CAMPAGNE.length }, (_, m) => {
        const libre = mondeOuvert(progression, m, h.toutOuvert);
        const b = el(
          "button",
          { classe: ["cp__monde", `cp__monde--${m + 1}`, m === choisi.monde && "cp__monde--choisi", !libre && "cp__monde--ferme"], attrs: { type: "button", "data-monde": String(m + 1), "aria-pressed": m === choisi.monde ? "true" : "false" } },
          el("span", { classe: "cp__monde-image", attrs: { "aria-hidden": "true" } }, libre ? null : cadenas("cp__monde-cadenas")),
          el("span", { classe: "cp__monde-n" }, libre ? t("campagne.monde.compte", { n: finisDuMonde(progression, m) }) : ""),
          el(
            "span",
            { classe: "cp__monde-noms" },
            el("small", { texte: t("campagne.monde.sous", { n: m + 1, theme: t(`campagne.theme.${m + 1}`) }) }),
            el("b", { texte: t(`campagne.monde.${m + 1}`) }),
            el("span", { classe: "cp__monde-etoiles", texte: t("campagne.etoiles.monde", { n: etoilesMonde(m), max: ETOILES_PAR_MONDE }), attrs: { "data-monde-etoiles": String(m + 1) } }),
          ),
        ) as HTMLButtonElement;
        // Chaque monde garde l'image de son thème (la capture de son premier niveau).
        void vignette(`${m + 1}-1`).then((u) => {
          if (u) (b.firstElementChild as HTMLElement).style.backgroundImage = `url("${u}")`;
        });
        if (!libre) {
          b.setAttribute("aria-disabled", "true");
          // Le nom lu reste le texte visible (axe) : « verrouillé » s'ajoute, caché à l'œil.
          b.append(el("span", { classe: "dj-cache", texte: t("campagne.monde.verrouille", { nom: "" }).trim() }));
        }
        b.addEventListener("click", () => {
          if (!libre) return;
          choisir({ monde: m, niveau: m === niveauCourant(progression).monde ? niveauCourant(progression).niveau : 0 });
        });
        return b;
      }),
    );
  }

  async function dessinerChemin(): Promise<void> {
    const monde = choisi.monde;
    chemin.setAttribute("aria-label", t("campagne.chemin.aria", { n: monde + 1 }));
    chemin.dataset.monde = String(monde + 1);
    const courant = niveauCourant(progression);
    const cases: HTMLElement[] = [];
    for (let k = 0; k < NIVEAUX_PAR_MONDE; k++) {
      const place = { monde, niveau: k };
      const id = placeId(place);
      const etat = etatCase(progression, place, h.toutOuvert);
      const rec = progression.niveaux[id];
      const [x, y] = CHEMIN[k]!;
      const nom = t(`campagne.niveau.${id}`);
      const b = el(
        "button",
        {
          classe: ["cp__niv", `cp__niv--${etat}`, k === choisi.niveau && "cp__niv--choisi"],
          attrs: { type: "button", "data-place": id, "data-etat": etat, "aria-pressed": k === choisi.niveau ? "true" : "false", "aria-label": t("campagne.case.aria", { id, nom, etat: t(`campagne.etat.${etat}`), n: etoilesNiveau(id), max: ETOILES_PAR_NIVEAU }) },
        },
        el(
          "span",
          { classe: ["cp__bloc", "doux-tuile"] },
          etat === "verrouille" ? cadenas("cp__cadenas") : String(k + 1),
          etat !== "verrouille" && rec && rec.m < 4 ? pastille(ORDRE_MEDAILLES[rec.m]!) : null,
        ),
        rangee(id),
        el("span", { classe: "cp__nom", texte: `${k + 1} · ${nom}` }),
      ) as HTMLButtonElement;
      b.style.setProperty("--x", `${x}%`);
      b.style.setProperty("--y", `${y - 22}%`);
      if (placeId(courant) === id) b.append(el("span", { classe: "cp__perso", attrs: { "aria-hidden": "true" } }));
      b.addEventListener("click", () => {
        if (placeId(choisi) === id && etat !== "verrouille") h.jouer(place);
        else choisir(place);
      });
      cases.push(b);
    }
    chemin.replaceChildren(...cases);
  }

  function dessinerDetail(): void {
    const id = placeId(choisi);
    const entree = registre?.mondes[choisi.monde]?.niveaux[choisi.niveau];
    const libre = placeOuverte(progression, choisi, h.toutOuvert);
    const rec = progression.niveaux[id];
    const rows: HTMLElement[] = [];
    if (entree) {
      const temps = medalles(entree.medailles);
      // La médaille visée : la première que ton record ne vaut pas encore.
      const meilleure = rec ? rec.m : 4;
      const visee = meilleure > 0 ? ORDRE_MEDAILLES[meilleure - 1] : undefined; // la médaille la plus facile que tu n'as pas encore
      ORDRE_MEDAILLES.forEach((c, i) => {
        const gagnee = i >= meilleure;
        rows.push(
          el(
            "div",
            { classe: ["cp__ligne", c === visee && "cp__ligne--visee", gagnee && "cp__ligne--gagnee"], attrs: { "data-medaille": c } },
            pastille(c, gagnee),
            el("span", { classe: "cp__ligne-nom", texte: t(`campagne.med.${c}`) }),
            el("span", { classe: "cp__qui", texte: c === "author" ? t("campagne.med.preuve") : t("campagne.med.bot") }),
            el("span", { classe: "cp__t", texte: fTicks(temps[c]) }),
          ),
        );
      });
    }
    const precedent = choisi.niveau === 0 ? { monde: choisi.monde - 1, niveau: NIVEAUX_PAR_MONDE - 1 } : { monde: choisi.monde, niveau: choisi.niveau - 1 };
    detail.replaceChildren(
      el("p", { classe: "cp__detail-monde", texte: t("campagne.monde.titre", { n: choisi.monde + 1, nom: t(`campagne.monde.${choisi.monde + 1}`), theme: t(`campagne.theme.${choisi.monde + 1}`) }) }),
      el("h3", {}, el("span", { classe: "cp__num", texte: id }), t(`campagne.niveau.${id}`)),
      el(
        "div",
        { classe: "cp__etoiles-niveau" },
        rangee(id, "cp__etoiles--grandes"),
        el("b", { texte: t("campagne.etoiles.niveau", { n: etoilesNiveau(id), max: ETOILES_PAR_NIVEAU }), attrs: { id: "campagne-etoiles-niveau-compte" } }),
        el("small", { texte: t("campagne.etoiles.aide") }),
      ),
      el("div", { classe: "cp__lignes" }, ...rows),
      libre
        ? el(
            "div",
            { classe: "cp__moi" },
            el("div", {}, el("small", { texte: t("campagne.record") }), el("b", { texte: rec ? fTicks(rec.t) : t("campagne.jamais") })),
            el("div", {}, el("small", { texte: t("campagne.morts") }), el("b", { texte: rec ? `${rec.d} 💀` : t("campagne.jamais") })),
          )
        : el("p", { classe: "cp__verrou", texte: choisi.niveau === 0 ? t("campagne.verrou.monde", { n: choisi.monde }) : t("campagne.verrou", { id: placeId(precedent) }) }),
      el("p", { classe: "cp__note", texte: t("campagne.fantomes.note") }),
    );
    if (h.serveur && libre) {
      const srv = h.serveur;
      const boite = el("p", { classe: "cp__place", attrs: { id: "campagne-place-niveau", "aria-live": "polite" } });
      const bouton_ = bouton({ texte: t("campagne.classement"), variante: "secondaire", onClick: () => void ouvrirClassement(srv, id) });
      bouton_.id = "campagne-panneau-classement";
      detail.append(boite, bouton_);
      poserPlace(boite, id);
    }
    jouerBouton = bouton({ texte: libre ? (rec ? t("campagne.rejouer") : t("campagne.jouer")) : t("campagne.etat.verrouille"), variante: "jump", pleineLargeur: true, onClick: () => libre && h.jouer(choisi) });
    jouerBouton.id = "campagne-jouer";
    jouerBouton.classList.add("cp__jouer");
    if (!libre) jouerBouton.setAttribute("aria-disabled", "true");
    jouerBouton.append(el("small", { texte: id }));
    jouerBloc.replaceChildren(jouerBouton);
  }

  function choisir(place: PlaceCampagne): void {
    const memeMonde = place.monde === choisi.monde;
    choisi = place;
    dessinerMondes();
    if (memeMonde) marquerChoix();
    else void dessinerChemin();
    dessinerDetail();
    void poserDecor(choisi);
    // Le focus reste sur l'élément touché (il vient d'être recréé : on le retrouve).
    const id = placeId(place);
    (racine.querySelector(memeMonde ? `[data-place="${id}"]` : `[data-monde="${place.monde + 1}"]`) as HTMLElement | null)?.focus({ preventScroll: true });
  }
  /** Le même monde : seul le niveau choisi change (les cartes ne sont pas refaites, leurs captures restent). */
  function marquerChoix(): void {
    for (const b of chemin.querySelectorAll<HTMLElement>(".cp__niv")) {
      const sel = b.dataset.place === placeId(choisi);
      b.classList.toggle("cp__niv--choisi", sel);
      b.setAttribute("aria-pressed", sel ? "true" : "false");
    }
  }

  async function dessiner(): Promise<void> {
    progression = chargerProgression(h.store);
    dessinerHaut();
    dessinerMondes();
    await dessinerChemin();
    dessinerDetail();
    void poserDecor(choisi);
  }

  function fermer(): void {
    if (!ouvert) return;
    ouvert = false;
    racine.hidden = true;
    h.fermer();
  }
  onLangue(() => {
    if (ouvert) void dessiner();
  });

  return {
    async ouvrir() {
      registre ??= await chargerRegistre();
      progression = chargerProgression(h.store);
      choisi = niveauCourant(progression);
      decorId = "";
      await dessiner();
      ouvert = true;
      racine.hidden = false;
      jouerBouton?.focus({ preventScroll: true });
      places.clear();
      void lireTempsServeur(); // lot PJ1 : tes temps classés (une requête, jamais bloquante)
    },
    fermer,
    get ouvert() {
      return ouvert;
    },
  };
}
