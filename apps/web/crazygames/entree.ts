import { appareilSelonLeSdk, estTelephone, fetchCrazyGames, installerLeSilence, langueDuSdk, ouvrirCompte, ouvrirSdk, reprendreLeSon, suivreLeSilence } from "@cdj/kit/crazygames";
import { BUILD_API_URL } from "@cdj/kit/stockage";
import { LANGUE_KEY, NAME_KEY, PLAYER_KEY } from "@cdj/profile";
import { gameStorage } from "../src/storage";
import "./habillage.css";
import { ecarterEchap } from "./echap";
import { celebrerLaCampagne, progresDe } from "./fete";
import { suivreLaPartie } from "./partie";
import { installerLaSauvegarde } from "./sauvegarde";

// Lot TCG7 (plateforme) — le point d'entrée du build CrazyGames de Daily Track (`vite.crazygames.config.ts`) : il prépare ce que le jeu lit (SDK, compte, sauvegarde, langue, identité, appareil, son) **avant** de
// charger le jeu lui-même, qui n'a pas été modifié. Rien ici ne s'ajoute au jeu de Du Jour. Règles : docs/regles/racine/crazygames.md. Même ordre que `apps/jump/crazygames/entree.ts`.
const sdk = await ouvrirSdk();
sdk?.game.loadingStart();
const compte = await ouvrirCompte(sdk);

// 0. Échap n'est jamais une touche du jeu (CrazyGames la réserve au plein écran) : retirée des événements avant que le jeu ne les lise.
ecarterEchap();

// 1. Le serveur : chaque appel au serveur du jeu porte le jeton du compte ; un invité n'écrit pas.
if (BUILD_API_URL) window.fetch = fetchCrazyGames(BUILD_API_URL, compte, window.fetch.bind(window));

// 2. La langue (lue par le SDK : anglais par défaut, français si le joueur est en français) et l'appareil (téléphone ou non, selon le SDK).
const stockage = gameStorage();
try {
  stockage.setItem(LANGUE_KEY, langueDuSdk(sdk));
} catch {
  /* stockage refusé : la langue du navigateur */
}
appareilSelonLeSdk(estTelephone(sdk));

// 3. La sauvegarde du compte (un joueur connecté : celle de CrazyGames, fusionnée avec l'appareil ; un invité : l'appareil) — **avant** que le jeu ne lise son stockage — et ce qui suit ses écritures.
const ecoutes: ((cle: string) => void)[] = [];
const sauvegarde = await installerLaSauvegarde(sdk, compte, ecoutes);
// La fête (`happytime`) : un premier Diamant ou une coupe finie ; l'état d'avant est lu maintenant, celui d'après à chaque record écrit.
{
  const { lireProgression } = await import("../src/campagne/campagneLogique");
  const { COUPES, CIRCUITS_PAR_COUPE } = await import("@cdj/sim");
  const lire = () => progresDe(lireProgression(gameStorage()), COUPES, CIRCUITS_PAR_COUPE);
  ecoutes.push(celebrerLaCampagne(sdk, lire(), lire));
}

// 4. L'identité que le jeu lit : un identifiant local (le serveur ne le lit pas : il reconnaît le compte par le jeton) et le pseudo du compte (« Guest » pour un invité : il n'entre pas au classement).
const hex = (n: number): string => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => b.toString(16).padStart(2, "0")).join("");
try {
  if (!stockage.getItem(PLAYER_KEY)) stockage.setItem(PLAYER_KEY, hex(16));
  const u = compte.utilisateur();
  stockage.setItem(NAME_KEY, (u?.username ?? "Guest").slice(0, 20));
} catch {
  /* stockage refusé : le jeu se joue sans mémoire */
}

// 5. Le son reprend au premier geste (le jeu ouvre son contexte audio lui-même ; les navigateurs le suspendent jusque-là), et le réglage « son coupé » de CrazyGames passe avant ceux du jeu.
reprendreLeSon();
suivreLeSilence(sdk, installerLeSilence());

// 5b. Le tutoriel est l'aide du premier lancement : l'écran « Comment jouer » ne s'ouvre pas par-dessus lui (il reste à la demande, dans la pause, les réglages et le menu).
{
  const { markHowtoSeen } = await import("../src/howto");
  markHowtoSeen(stockage);
}

// 6. Le jeu. **Tout ce qui lit la langue (`../src/i18n`) s'importe après les points 2 et 4** : un import statique s'évaluerait avant, avec la langue du navigateur.
await import("../src/main");
const { monterConnexion } = await import("./connexion");
const { monterMention, monterVie } = await import("./vie");
const { monterLaBarreMenu } = await import("./barre");
monterConnexion(compte, document, () => {
  sauvegarde?.enregistrer();
  location.reload();
});
monterMention(monterVie());
suivreLaPartie(sdk);
monterLaBarreMenu(); // lot TCG9 : « ‹ MENU » sur l'écran de la campagne et sur l'arrivée
