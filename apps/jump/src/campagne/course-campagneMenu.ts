import { chargerRegistre, type RegistreCampagne } from "@cdj/jump-sim/src/campagne";
import type { JumpMedals } from "@cdj/jump-sim";
import { bouton, el, medaille, suivreDialogue } from "@cdj/ui";
import { MEDAL_TYPE } from "../dailyInfo";
import { en as TEXTES_EN } from "../catalogue.campagne.en";
import { fr as TEXTES_FR } from "../catalogue.campagne.fr";
import { ajouterTextes, fTicks, onLangue, t, traducteurDuSocle } from "../i18n";
import {
  NIVEAUX_CAMPAGNE,
  NIVEAUX_PAR_MONDE,
  ORDRE_MEDAILLES,
  chargerProgression,
  etatCase,
  finisDuMonde,
  mondeOuvert,
  niveauCourant,
  placeId,
  placeOuverte,
  totalMedailles,
  type CleMedaille,
  type PlaceCampagne,
  type StockageCampagne,
} from "./campagneLogique";
import "./campagneMenu.css";

// Lot JCG6 — **le panneau de la campagne du menu** (maquette `docs/jump/maquettes/menu-et-campagne.html`, partie « campagne ») : l'en-tête (retour, titre, niveaux finis sur 40, médailles gagnées), les cinq mondes,
// le chemin du monde choisi (huit niveaux en zigzag, **chacun avec la capture de son propre niveau**), le détail du niveau choisi (les quatre médailles : leur temps, et de qui il est — la preuve de l'auteur
// ou une partie du bot —, ton record, tes morts), le grand « Jouer ». **S'ouvre dans le menu sans chargement de niveau** : seul le registre (≈ 15 Ko) est lu ; les captures viennent à la demande, un monde à
// la fois (`import.meta.glob`, images figées dans le dépôt par `npm run campagne:vignettes`) ; le grand décor est la capture du niveau choisi, en fondu. Chargé à la demande par `course-menu.ts` (son nom
// `course-…` le met dans la liste « à la demande » de `mesureJump`). Jamais Échap : « ‹ » et la touche de retour de la manette ferment ; la progression vient de `jump:campagne`.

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
  const haut = el("header", { classe: "cp__haut" });
  const mondes = el("nav", { classe: "cp__mondes", attrs: { "aria-label": "" } });
  const chemin = el("div", { classe: "cp__chemin" });
  const detail = el("aside", { classe: "cp__detail", attrs: { "aria-live": "polite" } });
  const jouerBloc = el("div", { classe: "cp__jouer-bloc" });
  racine.append(decorA, decorB, haut, mondes, chemin, detail, jouerBloc);
  document.body.append(racine);
  let jouerBouton: HTMLElement | null = null;
  suivreDialogue(racine, { focusInitial: () => jouerBouton });

  let registre: RegistreCampagne | null = null;
  let progression = chargerProgression(h.store);
  let choisi: PlaceCampagne = niveauCourant(progression);
  let ouvert = false;
  let decorActif: "a" | "b" = "a";
  let decorId = "";

  const medalles = (m: JumpMedals): Record<CleMedaille, number> => ({ author: m.author, gold: m.gold, silver: m.silver, bronze: m.bronze });
  const pastille = (cle: CleMedaille, obtenue = true): HTMLElement => medaille(traducteurDuSocle(), { type: MEDAL_TYPE[cle], obtenue, jeu: "jump" });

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
    const barre = el("div", { classe: "cp__barre", attrs: { role: "progressbar", "aria-valuemin": 0, "aria-valuemax": NIVEAUX_CAMPAGNE, "aria-valuenow": finis } }, el("i", { attrs: { style: "" } }));
    (barre.firstElementChild as HTMLElement).style.width = `${(finis / NIVEAUX_CAMPAGNE) * 100}%`;
    haut.replaceChildren(
      retour,
      el("h2", { classe: "cp__titre", texte: t("campagne.titre") }),
      el(
        "div",
        { classe: "cp__compte" },
        el("div", { classe: "cp__chiffre", texte: t("campagne.progression", { n: finis }), attrs: { id: "campagne-progression" } }),
        barre,
        el("div", { classe: "cp__meds" }, ...ORDRE_MEDAILLES.map((c, i) => el("span", { classe: "cp__med", attrs: { "data-medaille": c } }, pastille(c), String(tot[i])))),
      ),
    );
  }

  function dessinerMondes(): void {
    mondes.setAttribute("aria-label", t("campagne.mondes.aria"));
    mondes.replaceChildren(
      ...Array.from({ length: 5 }, (_, m) => {
        const libre = mondeOuvert(progression, m, h.toutOuvert);
        const b = el(
          "button",
          { classe: ["cp__monde", `cp__monde--${m + 1}`, m === choisi.monde && "cp__monde--choisi", !libre && "cp__monde--ferme"], attrs: { type: "button", "data-monde": String(m + 1), "aria-pressed": m === choisi.monde ? "true" : "false" } },
          el("span", { classe: "cp__monde-n", texte: libre ? t("campagne.monde.compte", { n: finisDuMonde(progression, m) }) : "🔒" }),
          el("span", { classe: "cp__monde-noms" }, el("small", { texte: t("campagne.monde.sous", { n: m + 1, theme: t(`campagne.theme.${m + 1}`) }) }), el("b", { texte: t(`campagne.monde.${m + 1}`) })),
        ) as HTMLButtonElement;
        if (!libre) {
          b.setAttribute("aria-disabled", "true");
          b.setAttribute("aria-label", t("campagne.monde.verrouille", { nom: t(`campagne.monde.${m + 1}`) }));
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
          attrs: { type: "button", "data-place": id, "data-etat": etat, "aria-pressed": k === choisi.niveau ? "true" : "false", "aria-label": t("campagne.case.aria", { id, nom, etat: t(`campagne.etat.${etat}`) }) },
        },
        el("span", { classe: "cp__vignette", attrs: { "aria-hidden": "true" } }),
        el("span", { classe: "cp__bloc", texte: String(k + 1) }),
        etat === "verrouille" ? el("span", { classe: "cp__cadenas", texte: "🔒", attrs: { "aria-hidden": "true" } }) : rec && rec.m < 4 ? pastille(ORDRE_MEDAILLES[rec.m]!) : null,
        el("span", { classe: "cp__nom", texte: nom }),
      ) as HTMLButtonElement;
      b.style.setProperty("--x", `${x}%`);
      b.style.setProperty("--y", `${y - 22}%`);
      if (placeId(courant) === id) b.append(el("span", { classe: "cp__perso", attrs: { "aria-hidden": "true" } }));
      b.addEventListener("click", () => {
        if (placeId(choisi) === id && etat !== "verrouille") h.jouer(place);
        else choisir(place);
      });
      cases.push(b);
      void vignette(id).then((u) => {
        if (u) (b.firstElementChild as HTMLElement).style.backgroundImage = `url("${u}")`;
      });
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
      el("h4", { texte: t("campagne.monde.titre", { n: choisi.monde + 1, nom: t(`campagne.monde.${choisi.monde + 1}`), theme: t(`campagne.theme.${choisi.monde + 1}`) }) }),
      el("h3", {}, el("span", { classe: "cp__num", texte: id }), t(`campagne.niveau.${id}`)),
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
    },
    fermer,
    get ouvert() {
      return ouvert;
    },
  };
}
