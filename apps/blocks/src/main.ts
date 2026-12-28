// Lot UI4-B : la variante douce — `jeu-doux.css` à la place de `jeu.css`, et `doux:` ci-dessous (avec `data-dj-doux` dans index.html).
import "@cdj/ui/src/styles.css";
import "@cdj/ui/src/cadre.css";
import "@cdj/ui/src/polices/rubik-mono-one-400.css";
import "@cdj/ui/src/polices/archivo-400.css";
import "@cdj/ui/src/polices/archivo-600.css";
import "@cdj/ui/src/polices/archivo-700.css";
import "@cdj/ui/src/polices/jetbrains-mono-700.css";
import "@cdj/ui/src/douxJetons.blocks.css"; // les jetons doux de Blocks seuls (premier chargement compté à l'octet)
import "@cdj/kit/jeu-doux.css";
import { brancherJeu } from "@cdj/kit/jeu";
import { gameStorage } from "@cdj/kit/stockage";
import { brancherMusique } from "@cdj/musique/branche";
import { CATALOGUE_FR } from "./catalogue.fr";
import { DEFINITION } from "./definition";
import { FICHE } from "./fiche";
import { fournirMusique } from "./kitSon";

// « Blocks » : tout le jeu tient dans `brancherJeu` — la fiche, la définition (simulation, rendu, aide) et les catalogues. Les écrans, l'interrupteur, le serveur, les records, les amis… sont le kit.
// Une partie d'essai (scénario, tirage réglé, `&bot`) n'est jamais classée ni envoyée : `classable` de la définition le dit au kit (`essai.ts`). Le traducteur, le thème forcé (`?theme=`) viennent du kit.
const musique = brancherMusique("blocks", gameStorage);
fournirMusique(musique);
// Les écrans doux : demandés tout de suite (à part du premier chargement), pour que « Comment jouer » et les Réglages de l'accueil les trouvent prêts — le kit n'ajoute rien pour les autres jeux.
const doux = import("@cdj/kit/jeu/doux");
doux.catch(() => undefined);
void brancherJeu(FICHE, DEFINITION, {
  catalogues: { fr: CATALOGUE_FR, chargerEn: () => import("./catalogue.en").then((m) => ({ jeu: m.CATALOGUE_EN, commun: m.CATALOGUE_COMMUN_EN })) },
  musique,
  doux: () => doux,
  racine: document.getElementById("app")!,
});
