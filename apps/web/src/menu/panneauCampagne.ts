import { CIRCUITS_PAR_COUPE, COUPES, REGISTRE_CAMPAGNE, circuitCampagne, lirePlace, type Medal, type PlaceCampagne } from "@cdj/sim";
import { call } from "@cdj/profile";
import { isRestricted } from "../access";
import type { Catalogue } from "@cdj/ui";
import { MEDAILLES, circuitOuvert, cle, compteMedailles, coupeFinie, coupeOuverte, gagnees, lireProgression, placeCourante, type Progression } from "../campagne/campagneLogique";
import { prechargerVignettes, vignette } from "../campagne/vignettes";
import { en as PANNEAU_EN } from "../catalogue.accueil.campagne.en";
import { fr as PANNEAU_FR } from "../catalogue.accueil.campagne.fr";
import { en as CAMPAGNE_EN } from "../catalogue.course.campagne.en";
import { fr as CAMPAGNE_FR } from "../catalogue.course.campagne.fr";
import type { Online } from "../online";
import { gameStorage } from "../storage";
import { VOITURES } from "../voiture/catalogue";
import { regle, voitureChoisie } from "../voiture/choix";
import type { OutilsMenu } from "./menu";

// Lot TCG10 — **la campagne dans le menu** (variante B de la maquette `docs/track/maquettes/campagne-dans-le-menu.html`, « les cartes ») : un panneau du menu, sans chargement. En haut, les huit
// coupes en bandeau ; en bas, les cinq circuits de la coupe choisie en cartes ; un panneau donne les quatre temps des médailles du circuit choisi, ton record, ta place au classement et « Jouer ».
// **Le décor est la vignette du circuit choisi** (`vignettes.ts` : une capture de sa ligne de départ, prise par `npm run campagne:vignettes`), en fondu quand on change de carte : ni thème 3D à
// charger ni écran de chargement ; la GT y est (la même pour tous les circuits). Chargé **à la demande** (`import()` de `menu.ts`, préchargé quand le menu est au repos) ; la **course** d'un
// circuit garde son chargement normal (une page, comme le circuit du jour : `modeCampagne.ts`). Retour d'un geste : « ‹ », glisser depuis le bord, B de la manette (`manette.ts`), Retour
// arrière, le retour du navigateur — **jamais Échap** (CrazyGames le réserve au plein écran).

export const TEXTES_PANNEAU: { fr: Catalogue; en: Catalogue } = { fr: { ...CAMPAGNE_FR, ...PANNEAU_FR }, en: { ...CAMPAGNE_EN, ...PANNEAU_EN } };

export interface OutilsPanneau extends OutilsMenu {
  ajouterTextes(textes: { fr: Catalogue; en: Catalogue }): void;
  /** Le client du serveur (le classement d'un circuit : ta place) ; absent sans serveur. */
  online?: Pick<Online, "base" | "demo" | "playerId">;
}

export interface OptionsPanneau {
  /** « Jouer » : la course du circuit — une autre page, avec son chargement normal (comme le circuit du jour). */
  jouer(place: string): void;
  /** Le panneau s'est fermé (« ‹ », le geste, Retour arrière, le retour du navigateur) : le menu revient. */
  ferme(): void;
}

export interface PanneauCampagne {
  /** Ouvre le panneau sur une carte (`"3-3"`) ; sans elle, sur le circuit où reprendre. */
  ouvrir(carte?: string | null): void;
  fermer(): void;
  ouvert(): boolean;
  /** Relit la progression (le jeu l'a changée : un record, une copie du serveur) et redessine. */
  relire(): void;
}

const TYPE: Record<Medal, string> = { bronze: "bronze", silver: "argent", gold: "or", author: "diamant" };
const CLE_MEDAILLE: Record<Medal, string> = { bronze: "medaille.bronze", silver: "medaille.argent", gold: "medaille.or", author: "medaille.diamant" };
/** L'ordre des quatre temps dans le panneau (comme la maquette) : Diamant, Or, Argent, Bronze. */
const ORDRE_TEMPS: readonly Medal[] = ["author", "gold", "silver", "bronze"];
const CADENAS = ["M7 11V8a5 5 0 0 1 10 0v3", "M5 11h14v9H5z"];
const CIRCUITS_TOTAL = COUPES * CIRCUITS_PAR_COUPE;

/** Les places d'une coupe (`"3-1"` à `"3-5"`). */
const placesDe = (coupe: number): string[] => Array.from({ length: CIRCUITS_PAR_COUPE }, (_, n) => `${coupe + 1}-${n + 1}`);

/** Le panneau de la campagne ; il se pose sur le corps de la page, au-dessus de la scène et du menu. */
export function monterPanneauCampagne(o: OutilsPanneau, opt: OptionsPanneau): PanneauCampagne {
  const { el, t, onLangue, fTemps, icone } = o;
  const q = new URLSearchParams(location.search);
  const tout = q.has("debug") && q.has("ouverte") && !isRestricted(location.search); // `&debug&ouverte` (hors production) : tout est ouvert
  o.ajouterTextes(TEXTES_PANNEAU);
  const nombre = new Intl.NumberFormat(document.documentElement.lang || undefined);

  let prog: Progression = lireProgression(gameStorage());
  let choisie: PlaceCampagne = placeCourante(prog, tout);
  let coupeVue = choisie.coupe;
  let ouvert = false;
  let empile = false; // une entrée d'historique est posée à l'ouverture : le retour du navigateur ferme le panneau au lieu de quitter la page
  let ignorerRetour = false;

  const nomCoupe = (c: number) => t(`campagne.coupe.nom.${c + 1}`);
  const nomCircuit = (p: PlaceCampagne) => t(`campagne.circuit.nom.${cle(p).replace("-", "_")}`);
  const nomTheme = (c: number) => t(`theme.${coupeTheme(c)}`);
  const nomMedaille = (m: Medal) => t(CLE_MEDAILLE[m]);
  const coupeTheme = (c: number): string => REGISTRE_CAMPAGNE.coupes[c]!.theme;
  const disque = (m: Medal | null, plein = true) => el("span", { classe: ["cp-med", m ? `cp-med--${TYPE[m]}` : "cp-med--vide", !plein && "cp-med--creux"], attrs: { "aria-hidden": "true" } });

  const racine = el("section", { classe: "cp", attrs: { id: "campagne-panneau", role: "dialog", "aria-label": t("cp.aria") } });
  racine.hidden = true;
  // Le décor : deux images empilées (la vignette du circuit choisi, en fondu de l'une à l'autre).
  const fonds = [0, 1].map(() => el("img", { classe: "cp-fond", attrs: { alt: "", decoding: "async", "aria-hidden": "true" } }) as HTMLImageElement);
  const decor = el("div", { classe: "cp-decor", attrs: { "aria-hidden": "true" } }, ...fonds);
  const contenu = el("div", { classe: "cp-contenu" });
  racine.append(decor, contenu);
  document.body.append(racine);
  let fondActif = -1;
  let fondVoulu = "";

  /** Pose le décor : la vignette du circuit, en fondu par-dessus la précédente (le mouvement réduit coupe le fondu : `panneauCampagne.css`). */
  function poserFond(place: string): void {
    const url = vignette(place);
    if (!url || place === fondVoulu) return;
    fondVoulu = place;
    const suivant = fondActif < 0 ? 0 : 1 - fondActif;
    const img = fonds[suivant]!;
    img.src = url;
    const montrer = () => {
      if (fondVoulu !== place) return; // une autre carte a été touchée entre-temps
      img.classList.add("cp-fond--visible");
      if (fondActif >= 0) fonds[fondActif]!.classList.remove("cp-fond--visible");
      fondActif = suivant;
    };
    img.decode().then(montrer, montrer); // l'image est décodée avant le fondu : jamais un cadre vide entre deux cartes
  }

  // --- Ta place au classement du circuit (le serveur, quand il y en a un) ------------------------------------------------------------------------------------
  const places = new Map<string, { rang: number; total: number } | null>();
  let casePlace: HTMLElement | null = null;
  function texteLaPlace(nom: string): string {
    const p = places.get(nom);
    return p ? `#${nombre.format(p.rang)} / ${nombre.format(p.total)}` : "—";
  }
  /** `GET /api/campagne/<circuit>/leaderboard?limit=1` : ta ligne et le nombre de classés (la route de `classementCircuit.ts`, qui n'est pas dans ce morceau : un appel de plus de deux lignes). */
  function lireLaPlace(nom: string): void {
    const srv = o.online;
    if (!srv?.base || srv.demo || places.has(nom)) return;
    places.set(nom, null);
    void call<{ participants: number; me: { rank: number } | null }>(srv.base, "GET", `/api/campagne/${encodeURIComponent(nom)}/leaderboard?limit=1`, undefined, undefined, { "X-Player-Id": srv.playerId }).then((r) => {
      places.set(nom, r.ok && r.data.me ? { rang: r.data.me.rank, total: r.data.participants } : null);
      if (casePlace && cle(choisie) === nom) casePlace.textContent = texteLaPlace(nom);
    }, () => undefined);
  }

  // --- Les morceaux du panneau -------------------------------------------------------------------------------------------------------------------------
  function entete(): HTMLElement {
    const c = compteMedailles(prog);
    const retour = el("button", { classe: "cp-retour", attrs: { type: "button", id: "campagne-retour", "aria-label": t("cp.retour") } }, icone("retour", ["M15 5l-7 7 7 7"], 22));
    retour.addEventListener("click", fermer);
    const barre = el("span", { classe: "cp-barre", attrs: { "aria-hidden": "true" } }, el("span", { style: { width: `${Math.round((prog.size / CIRCUITS_TOTAL) * 100)}%` } }));
    return el(
      "header",
      { classe: "cp-entete cp-plaque" },
      retour,
      el("h2", { classe: "cp-titre", texte: t("cp.titre") }),
      voitureSuivante(),
      el(
        "div",
        { classe: "cp-compte" },
        el("span", { classe: "cp-compte__n", texte: t("cp.compte", { n: prog.size, total: CIRCUITS_TOTAL }) }),
        barre,
        el("span", { classe: "cp-compte__meds" }, ...MEDAILLES.map((m) => el("span", {}, disque(m), String(c[m])))),
      ),
    );
  }

  /** La prochaine voiture à gagner : la plus proche (les coupes dans l'ordre, puis les Diamants) et ce qu'il en reste à faire. */
  function voitureSuivante(): HTMLElement {
    // (la règle du menu dit ce qu'il faut : `statut` et `condition`, sans importer la table des déblocages, que le menu partage : un morceau de plus au menu sinon)
    const restantes = (regle.r?.statut().voitures ?? []).filter((v) => !v.debloquee && v.progres).sort((a, b) => rangDeblocage(a.id) - rangDeblocage(b.id));
    const v = restantes[0];
    if (!v) return el("div", { classe: "cp-voiture cp-voiture--fini" }, el("small", { texte: t("cp.voiture") }), el("b", { texte: t("cp.voiture.fini") }));
    const d = regle.r!.condition(v.id);
    const p = v.progres!;
    const condition = d?.cle === "coupe" ? t("cp.voiture.coupe", { n: d.n, fait: p.fait, nombre: p.nombre }) : t("cp.voiture.diamants", { nombre: p.nombre, fait: p.fait });
    return el(
      "div",
      { classe: "cp-voiture", attrs: { "data-voiture": v.id } },
      el("small", { texte: t("cp.voiture") }),
      el("b", { texte: t(`voiture.${v.id}.nom`) }),
      el("span", { texte: condition }),
      el("span", { classe: "cp-voiture__barre", attrs: { "aria-hidden": "true" } }, el("span", { style: { width: `${Math.round((p.fait / p.nombre) * 100)}%` } })),
    );
  }
  const rangDeblocage = (id: string): number => {
    const d = regle.r?.condition(id);
    return d?.cle === "coupe" ? d.n : d?.cle === "diamants" ? 100 : 1000;
  };

  /** Les huit coupes, en cartes : la vignette de leur premier circuit, leur nom, leurs cinq médailles. */
  function bandeauCoupes(): HTMLElement {
    return el(
      "nav",
      { classe: "cp-coupes", attrs: { "aria-label": t("cp.coupes.aria") } },
      ...Array.from({ length: COUPES }, (_, c) => {
        const ouverte = coupeOuverte(c, prog, tout);
        const finie = coupeFinie(c, prog);
        const faits = placesDe(c).filter((p) => prog.has(p)).length;
        const url = vignette(`${c + 1}-1`);
        const b = el(
          "button",
          { classe: ["cp-coupe", c === coupeVue && "cp-coupe--vue", !ouverte && "cp-coupe--fermee", finie && "cp-coupe--finie"], attrs: { type: "button", "data-coupe": String(c + 1), "aria-pressed": String(c === coupeVue) } },
          url ? el("img", { classe: "cp-coupe__image", attrs: { src: url, alt: "", loading: "lazy", decoding: "async", "aria-hidden": "true" } }) : null,
          ouverte ? null : el("span", { classe: "cp-coupe__verrou" }, icone("verrou", CADENAS, 16)),
          el(
            "span",
            { classe: "cp-coupe__texte" },
            el("small", { texte: `${t("campagne.coupe", { n: c + 1 })} · ${nomTheme(c)}` }),
            el("b", { texte: nomCoupe(c) }),
            el("span", { classe: "cp-coupe__meds" }, ...placesDe(c).map((p) => disque(prog.get(p)?.medaille ?? null))),
          ),
        );
        b.setAttribute("aria-label", !ouverte ? t("campagne.coupe.verrou", { n: c }) : finie ? t("cp.coupe.finie.aria", { n: c + 1, nom: nomCoupe(c) }) : t("cp.coupe.encours.aria", { n: c + 1, nom: nomCoupe(c), faits }));
        if (!ouverte) b.setAttribute("aria-disabled", "true");
        b.addEventListener("click", () => {
          if (!ouverte) return;
          coupeVue = c;
          choisie = premiereAFaire(c);
          dessiner();
        });
        return b;
      }),
    );
  }

  /** Dans une coupe, le premier circuit ouvert et pas fini (sinon le premier). */
  function premiereAFaire(c: number): PlaceCampagne {
    for (let n = 0; n < CIRCUITS_PAR_COUPE; n++) {
      const p = { coupe: c, circuit: n };
      if (circuitOuvert(p, prog, tout) && !prog.has(cle(p))) return p;
    }
    return { coupe: c, circuit: 0 };
  }

  /** Les cinq circuits de la coupe choisie, en cartes : chacune montre la capture de son propre circuit. */
  function cartes(): HTMLElement {
    const courant = placeCourante(prog, tout);
    return el(
      "nav",
      { classe: "cp-cartes", attrs: { "aria-label": t("cp.circuits.aria", { n: coupeVue + 1 }) } },
      ...Array.from({ length: CIRCUITS_PAR_COUPE }, (_, n) => {
        const p = { coupe: coupeVue, circuit: n };
        const nom = cle(p);
        const ouvertP = circuitOuvert(p, prog, tout);
        const fini = prog.get(nom);
        const vue = nom === cle(choisie);
        const enCours = ouvertP && !fini && cle(courant) === nom;
        const url = vignette(nom);
        const etat = !ouvertP ? "verrouille" : enCours ? "en-cours" : fini ? "fini" : "ouvert";
        const b = el(
          "button",
          { classe: ["cp-carte", `cp-carte--${etat}`, vue && "cp-carte--vue"], attrs: { type: "button", "data-circuit": nom, "data-etat": etat, "aria-pressed": String(vue) } },
          url ? el("img", { classe: "cp-carte__image", attrs: { src: url, alt: "", loading: "lazy", decoding: "async", "aria-hidden": "true" } }) : null,
          el(
            "span",
            { classe: "cp-carte__texte" },
            el("b", { classe: "cp-carte__id", texte: nom }),
            !ouvertP ? el("span", { classe: "cp-carte__etat" }, icone("verrou", CADENAS, 20)) : fini?.medaille ? disque(fini.medaille) : el("span", { classe: ["cp-carte__etat", "cp-carte__etat--rond"], attrs: { "aria-hidden": "true" } }),
            el("small", { texte: nomCircuit(p) }),
          ),
        );
        b.setAttribute("aria-label", !ouvertP ? t("cp.circuit.verrou", { nom: `${nom} ${nomCircuit(p)}` }) : fini ? t("cp.circuit.fini", { nom: `${nom} ${nomCircuit(p)}`, medaille: fini.medaille ? nomMedaille(fini.medaille) : t("campagne.circuit.sansMedaille") }) : t("cp.circuit.afaire", { nom: `${nom} ${nomCircuit(p)}` }));
        b.addEventListener("click", () => choisir(p)); // un circuit verrouillé se choisit aussi : on voit ses temps et ce qu'il faut finir pour l'ouvrir (« Jouer » est éteint)
        return b;
      }),
    );
  }

  /** Le panneau du circuit choisi : ses quatre temps, ton record, ta place, « Jouer ». */
  function detail(): HTMLElement {
    const e = circuitCampagne(choisie)!;
    const nom = cle(choisie);
    const ouvertP = circuitOuvert(choisie, prog, tout);
    const fini = prog.get(nom);
    const tenues = gagnees(fini?.medaille ?? null);
    const visee = ouvertP ? ORDRE_TEMPS.slice().reverse().find((m) => !tenues.has(m)) : undefined; // la première médaille qu'il te manque (la plus facile)
    const temps = ORDRE_TEMPS.map((m) =>
      el("li", { classe: ["cp-temps__ligne", tenues.has(m) && "cp-temps__ligne--gagnee", m === visee && "cp-temps__ligne--visee"], attrs: { "data-medaille": m } }, disque(m), el("span", { texte: nomMedaille(m) }), el("span", { classe: "cp-chiffres", texte: fTemps(e.medailles[m]) }), m === visee ? el("em", { texte: t("cp.visee") }) : null),
    );
    const jouer = el("button", { classe: ["cp-jouer"], attrs: { type: "button", id: "campagne-courir", "data-circuit": nom } }, el("span", { texte: ouvertP ? t("cp.jouer") : t("cp.verrouille") }), ouvertP ? el("small", { texte: nom }) : null);
    if (ouvertP) jouer.addEventListener("click", () => opt.jouer(nom));
    else jouer.disabled = true;
    casePlace = el("b", { classe: "cp-chiffres", texte: fini ? texteLaPlace(nom) : "—" });
    if (fini) lireLaPlace(nom);
    return el(
      "section",
      { classe: "cp-detail cp-plaque", attrs: { "aria-live": "polite" } },
      el("p", { classe: "cp-detail__coupe", texte: `${t("campagne.coupe", { n: choisie.coupe + 1 })} · ${nomCoupe(choisie.coupe)} · ${nomTheme(choisie.coupe)}` }),
      el("h3", { classe: "cp-detail__titre" }, el("span", { classe: "cp-detail__id", texte: nom }), ` ${nomCircuit(choisie)}`),
      el("ul", { classe: "cp-temps" }, ...temps),
      ouvertP
        ? el(
            "div",
            { classe: "cp-moi" },
            el("span", {}, el("small", { texte: t("cp.record") }), el("b", { classe: "cp-chiffres", texte: fini ? fTemps(fini.ms) : "—" })),
            el("span", {}, el("small", { texte: t("cp.place") }), casePlace, fini ? null : el("i", { texte: t("cp.place.vide") })),
          )
        : el("p", { classe: "cp-verrou" }, icone("verrou", CADENAS, 18), t("cp.verrou", { nom: cle({ coupe: choisie.coupe, circuit: choisie.circuit - 1 }) })),
      jouer,
    );
  }

  /** Coupe finie, campagne finie : une annonce au-dessus de la coupe (la voiture gagnée et « L'essayer »). */
  function annonce(): HTMLElement | null {
    if (prog.size >= CIRCUITS_TOTAL) {
      return el("div", { classe: "cp-annonce cp-annonce--campagne", attrs: { "data-annonce": "campagne" } }, el("b", { texte: t("cp.finie.campagne") }), el("span", { texte: t("cp.finie.cap", { n: compteMedailles(prog).author }) }));
    }
    if (!coupeFinie(coupeVue, prog)) return null;
    const voiture = VOITURES.find((v) => {
      const d = regle.r?.condition(v.id);
      return d?.cle === "coupe" && d.n === coupeVue + 1;
    })?.id;
    const suite = coupeVue + 1 < COUPES && coupeOuverte(coupeVue + 1, prog, tout) ? t("cp.finie.suite", { n: coupeVue + 2 }) : "";
    const texte = [voiture ? t("cp.finie.voiture", { nom: t(`voiture.${voiture}.nom`) }) : "", suite].filter(Boolean).join(" · ");
    const a = el("div", { classe: "cp-annonce", attrs: { "data-annonce": "coupe" } }, el("b", { texte: t("cp.finie.coupe", { n: coupeVue + 1 }) }), texte ? el("span", { texte }) : null);
    const r = regle.r;
    if (voiture && r) {
      const deja = voitureChoisie().id === voiture;
      const essayer = el("button", { classe: "cp-annonce__bouton", attrs: { type: "button", id: "campagne-essayer", "data-voiture": voiture }, texte: deja ? t("menu.essayee") : t("menu.essayer") });
      essayer.disabled = deja;
      essayer.addEventListener("click", () => {
        r.essayer(voiture);
        essayer.textContent = t("menu.essayee");
        essayer.disabled = true;
      });
      a.append(essayer);
    }
    return a;
  }

  function dessiner(): void {
    contenu.replaceChildren(entete(), bandeauCoupes(), el("div", { classe: "cp-milieu" }, annonce()), el("div", { classe: "cp-bas" }, cartes(), detail()));
    contenu.dataset.coupeVue = String(coupeVue + 1);
    contenu.dataset.carteVue = cle(choisie);
    poserFond(cle(choisie));
  }

  function choisir(p: PlaceCampagne): void {
    const avant = contenu.querySelector<HTMLElement>(".cp-carte--vue");
    choisie = p;
    dessiner();
    if (avant) contenu.querySelector<HTMLElement>(".cp-carte--vue")?.focus({ preventScroll: true });
  }

  // --- Ouvrir, fermer, les gestes de retour ---------------------------------------------------------------------------------------------------------------
  function masquer(): void {
    if (!ouvert) return;
    ouvert = false;
    racine.hidden = true;
    opt.ferme();
  }

  function fermer(): void {
    if (!ouvert) return;
    masquer();
    if (empile) {
      empile = false;
      ignorerRetour = true; // le retour qu'on provoque ne rouvre ni ne referme rien
      history.back();
    }
  }

  window.addEventListener("popstate", () => {
    if (ignorerRetour) {
      ignorerRetour = false;
      return;
    }
    if (ouvert && empile) {
      empile = false;
      masquer();
    }
  });

  // Retour arrière ferme, les flèches passent d'un circuit à l'autre. **Jamais Échap.**
  document.addEventListener("keydown", (e) => {
    if (!ouvert || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    const cible = e.target as HTMLElement | null;
    if (cible && /^(input|textarea|select)$/i.test(cible.tagName)) return;
    if (e.key === "Backspace") {
      e.preventDefault();
      fermer();
    } else if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      const delta = e.key === "ArrowRight" ? 1 : -1;
      const n = choisie.circuit + delta;
      const p = { coupe: choisie.coupe, circuit: n };
      if (n >= 0 && n < CIRCUITS_PAR_COUPE && circuitOuvert(p, prog, tout)) {
        e.preventDefault();
        choisir(p);
      }
    }
  });

  // Glisser depuis le bord gauche vers la droite : le geste de retour des téléphones.
  let bord: { id: number; x: number; y: number } | null = null;
  racine.addEventListener("pointerdown", (e) => {
    bord = e.clientX <= 28 ? { id: e.pointerId, x: e.clientX, y: e.clientY } : null;
  });
  racine.addEventListener("pointermove", (e) => {
    if (!bord || bord.id !== e.pointerId) return;
    if (e.clientX - bord.x > 56 && Math.abs(e.clientY - bord.y) < e.clientX - bord.x) {
      bord = null;
      fermer();
    }
  });
  for (const type of ["pointerup", "pointercancel"] as const) racine.addEventListener(type, () => (bord = null));

  onLangue(() => {
    if (ouvert) dessiner();
  });

  return {
    ouvrir(carte) {
      prog = lireProgression(gameStorage());
      const voulue = lirePlace(carte ?? null);
      choisie = voulue && circuitOuvert(voulue, prog, tout) ? voulue : placeCourante(prog, tout);
      coupeVue = choisie.coupe;
      fondVoulu = "";
      dessiner();
      racine.hidden = false;
      racine.classList.add("cp--entree");
      window.setTimeout(() => racine.classList.remove("cp--entree"), 1000);
      ouvert = true;
      try {
        history.pushState({ cdjCampagne: 1 }, "");
        empile = true;
      } catch {
        empile = false;
      }
    },
    fermer,
    ouvert: () => ouvert,
    relire() {
      prog = lireProgression(gameStorage());
      if (ouvert) dessiner();
    },
  };
}

/** Le préchauffage du menu au repos : les cinq vignettes de la coupe en cours d'abord, puis le premier circuit de chacune des autres coupes (le bandeau). */
export function prechauffer(): void {
  const prog = lireProgression(gameStorage());
  const courante = placeCourante(prog);
  prechargerVignettes(placesDe(courante.coupe));
  const autres = Array.from({ length: COUPES }, (_, c) => `${c + 1}-1`).filter((p) => !p.startsWith(`${courante.coupe + 1}-`));
  setTimeout(() => prechargerVignettes(autres), 1500);
}

// --- Ce que le menu délègue au panneau (le code reste dans ce morceau à la demande : `track.menu` est serré) ---------------------------------------------

/** La caméra du menu : sa place d'orbite et la place libre de l'écran (adoucie pendant le glissement). */
export interface VueMenu {
  ouvert: boolean; // le panneau est ouvert (ou s'ouvre)
  orbite: { lacet: number; hauteur: number };
  lisse: { cx: number; cy: number; part: number } | null;
  retour: boolean; // la caméra revient vers sa place du menu (après la fermeture du panneau)
}

/** La vue du panneau : la caméra derrière la GT (comme sur la ligne de départ des vignettes), la voiture au centre, un peu bas. */
const VUE_CAMPAGNE = { lacet: Math.PI, hauteur: 0.12 };

/** Un pas du glissement de la caméra vers la vue de la campagne (`ouvert`) ou, à la fermeture, vers celle du menu : 0,6 s environ, immédiat si le mouvement est réduit. Rend la place libre. */
export function glisserCamera(v: VueMenu, ouvert: boolean, ms: number, reduit: boolean, menu: { cx: number; cy: number; part: number }, W: number, H: number): { cx: number; cy: number; part: number } {
  const k = reduit ? 1 : 1 - Math.exp(-Math.min(ms, 100) / 1000 / 0.18);
  if (ouvert) {
    const e = Math.atan2(Math.sin(VUE_CAMPAGNE.lacet - v.orbite.lacet), Math.cos(VUE_CAMPAGNE.lacet - v.orbite.lacet));
    v.orbite.lacet += e * k;
    v.orbite.hauteur += (VUE_CAMPAGNE.hauteur - v.orbite.hauteur) * k;
  }
  const cible = ouvert ? { cx: W / 2, cy: H * 0.6, part: 0.5 } : menu;
  const l = v.lisse ?? cible;
  v.lisse = { cx: l.cx + (cible.cx - l.cx) * k, cy: l.cy + (cible.cy - l.cy) * k, part: l.part + (cible.part - l.part) * k };
  if (!ouvert && Math.abs(cible.cx - v.lisse.cx) + Math.abs(cible.cy - v.lisse.cy) < 2) v.retour = false;
  return v.lisse;
}

/** L'adresse `?campagne` (sans circuit ou sur un circuit fermé : « Suivant » et « Menu » de l'arrivée) : la carte voulue (`""` : le circuit où reprendre), et l'adresse nettoyée pour qu'un rechargement ne rouvre rien. `undefined` : pas de campagne dans l'adresse. */
export function carteDeLAdresse(): string | null | undefined {
  const adresse = new URLSearchParams(location.search);
  if (!adresse.has("campagne")) return undefined;
  const carte = adresse.get("campagne") || adresse.get("carte");
  adresse.delete("campagne");
  adresse.delete("carte");
  const q = adresse.toString().replace(/=(?=&|$)/g, "");
  try {
    history.replaceState(null, "", `${location.pathname}${q ? `?${q}` : ""}${location.hash}`);
  } catch {
    /* tant pis */
  }
  return carte;
}

/** Ce que le menu prête au pilote du panneau. */
export interface HoteMenu {
  racine: HTMLElement;
  vue: VueMenu;
  outils: OutilsPanneau;
  jouer(place?: string): void;
  /** Le menu se redessine (la progression a pu changer) ; vrai s'il est à l'écran. */
  redessiner(): boolean;
}

/** Le pilote du panneau pour le menu : le montage, l'ouverture, le retour (les tuiles reviennent, la caméra reprend sa place, le focus revient à la tuile). */
export function piloter(h: HoteMenu): { ouvrir(carte: string | null): void; fermer(): void; relire(): void } {
  const retour = (): void => {
    if (!h.vue.ouvert) return;
    h.vue.ouvert = false;
    h.vue.retour = true;
    h.racine.classList.remove("menu--campagne");
    h.racine.inert = false;
    if (h.redessiner()) h.racine.querySelector<HTMLElement>("#menu-campagne")?.focus({ preventScroll: true });
  };
  const panneau = monterPanneauCampagne(h.outils, { jouer: h.jouer, ferme: retour });
  return { ouvrir: (carte) => h.vue.ouvert && panneau.ouvrir(carte), fermer: () => panneau.fermer(), relire: () => panneau.relire() };
}
