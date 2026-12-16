import "./lobby.css";
import { en as TEXTES_EN } from "./catalogue.salon.lobby.en";
import { fr as TEXTES_FR } from "./catalogue.salon.lobby.fr";
import { el } from "./dom";
import { ajouterTextes, fRang, fTemps, langueCourante, t } from "./i18n";
import { countdownText } from "./salon";
import type { CountdownView, PeauLobby, PodiumView, iconeRobot as IconeRobot } from "./salonUi"; // des types seulement : l'icône est passée à `monterLobby` (le module du Salon n'est pas coupé en deux)

// Lot TCG6 — **le Live Lobby de Daily Track** (CrazyGames : option `salonRobots`, adresse d'essai `?robots`) : le Salon unique, habillé d'après la maquette (`docs/crazygames/track/maquettes/`,
// écran 7) — la plaque du chrono de la session (« LIVE · fin de session dans 04:12 · 18 pilotes »), le classement en direct (celui du Salon, en livrée et crème), les fantômes nommés
// (les robots portent une icône), le podium en marches. **Chargé à la demande** (`bootSalon`), seulement avec l'option : Du Jour garde son Salon, pas un octet de plus. Il renomme le Salon en
// « Live Lobby » (les textes de `catalogue.salon.lobby.*` prennent la place de ceux du Salon, comme le menu renomme « Accueil de Track »). Présentation seule : rien ici ne touche à la course.

/** L'icône de robot du Salon (`salonUi.ts`), donnée par `monterLobby`. */
let icone: typeof IconeRobot;

/** Les textes du Salon que le Live Lobby remplace : clé du Salon → clé du Live Lobby. */
const RENOMMES: Record<string, string> = {
  "salon.titre": "lobby.nom",
  "salon.circuit": "lobby.circuit",
  "salon.boot.sansServeur": "lobby.boot.sansServeur",
  "salon.boot.sansSalon": "lobby.boot.sansSalon",
  "salon.boot.injoignable": "lobby.boot.injoignable",
  "salon.classement.chargement": "lobby.classement.chargement",
  "salon.classement.vide": "lobby.classement.vide",
  "salon.classement.titre": "lobby.classement.titre",
  "salon.partage.titre": "lobby.partage.titre",
  "salon.arrivee.pseudo": "lobby.arrivee.pseudo",
  "salon.arrivee.accueil": "lobby.arrivee.accueil",
  "podium.titre": "lobby.podium.fin",
  "podium.aria": "lobby.podium.aria",
};

type Texte = string | Record<string, string>;
const renommer = (c: Record<string, Texte>): Record<string, Texte> => ({ ...c, ...Object.fromEntries(Object.entries(RENOMMES).map(([salon, lobby]) => [salon, c[lobby]!])) });

/** La plaque du chrono (`#medals`) : LIVE, « fin de session dans », le temps restant, les pilotes présents. Rend la clé de ce qui est affiché. */
function compte(box: HTMLElement, v: CountdownView): string {
  const cle = `${langueCourante()}|${countdownText(v.remainingMs)}|${v.finale}|${v.players}`;
  if (box.dataset.salon === cle) return cle;
  box.dataset.salon = cle;
  let temps = box.querySelector<HTMLElement>(".lobby-temps");
  if (!temps) {
    box.replaceChildren(
      el("span", "lobby-live"),
      el("span", "objectif__legende lobby-legende"),
      el("span", "objectif__valeur chiffres lobby-temps"),
      el("span", "lobby-joueurs"),
    );
    box.querySelector(".lobby-live")!.append(el("i", "lobby-vivant"), el("b", "", t("lobby.live")));
    temps = box.querySelector<HTMLElement>(".lobby-temps")!;
  }
  box.querySelector(".lobby-legende")!.textContent = t(v.finale ? "salon.compte.derniere" : "lobby.compte");
  temps.textContent = countdownText(v.remainingMs);
  box.querySelector(".lobby-live b")!.textContent = t("lobby.live");
  box.querySelector(".lobby-joueurs")!.textContent = t("lobby.joueurs", { n: v.players });
  box.classList.toggle("last", v.finale);
  return cle;
}

/** Le haut du podium : le titre, puis les marches (la 2ᵉ à gauche, la 1ʳᵉ au milieu, la 3ᵉ à droite) qui montent. Un robot garde son icône et son nom de robot. */
function podium(v: PodiumView, top: { name: string; ms: number; mine?: boolean; robot?: true }[]): HTMLElement[] {
  const tete = el("div", "etiquette__tete");
  tete.append(el("h1", "etiquette__titre", t("lobby.podium.titre")), el("p", "etiquette__sous-titre", t("podium.titre", { heure: v.label })));
  if (top.length === 0) return [tete];
  const marche = (i: number): HTMLElement => {
    const r = top[i]!;
    const nom = el("div", "nom");
    if (r.robot) nom.append(icone(20));
    nom.append(el("span", "", r.name));
    const m = el("div", `marche p${i + 1}${r.mine ? " moi" : ""}`);
    m.append(nom, el("div", "tps chiffres", fTemps(r.ms)), el("div", "bloc", fRang(i + 1)));
    return m;
  };
  const marches = el("div", "marches");
  for (const i of [1, 0, 2]) if (top[i]) marches.append(marche(i));
  return [tete, marches];
}

/** Charge les textes du Live Lobby, pose l'habillage (`body.lobby`) et rend ce que le Salon lui emprunte. */
export function monterLobby(iconeRobot: typeof IconeRobot): PeauLobby {
  icone = iconeRobot;
  ajouterTextes({ fr: renommer(TEXTES_FR) as typeof TEXTES_FR, en: renommer(TEXTES_EN) as typeof TEXTES_EN });
  document.body.classList.add("lobby");
  return { compte, podium };
}
