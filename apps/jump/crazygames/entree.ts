import { appareilSelonLeSdk, estTelephone, fetchCrazyGames, installerLeSilence, langueDuSdk, ouvrirCompte, ouvrirSdk, reprendreLeSon, suivreLeSilence } from "@cdj/kit/crazygames";
import { LANGUE_KEY, NAME_KEY, PLAYER_KEY } from "@cdj/profile";
import { BUILD_API_URL, gameStorage } from "../src/storage";
import "./habillage.css";
import { ecarterEchap } from "./echap";
import { celebrerLesRecords, suivreLaPartie } from "./partie";
import { installerLaSauvegarde } from "./sauvegarde";

// Lot CG0 (plateforme) — le point d'entrée du build CrazyGames de Daily Jump (`vite.crazygames.config.ts`) : il prépare ce que le jeu lit (SDK, compte, langue, identité, appareil, son) **avant** de
// charger le jeu lui-même, qui n'a pas été modifié. Rien ici ne s'ajoute au jeu de Du Jour. Règles : docs/regles/racine/crazygames.md.
const sdk = await ouvrirSdk();
sdk?.game.loadingStart();
const compte = await ouvrirCompte(sdk);

// 0. Échap n'est jamais une touche du jeu (CrazyGames la réserve au plein écran) : retirée des événements avant que le jeu ne les lise. La pause : P et le bouton ⏸.
ecarterEchap();

// 1. Le serveur : chaque appel au serveur du jeu porte le jeton du compte ; un invité n'écrit pas.
if (BUILD_API_URL) window.fetch = fetchCrazyGames(BUILD_API_URL, compte, window.fetch.bind(window));

// 2. La langue (lue par le SDK : anglais par défaut, français si le joueur est en français) et l'appareil (téléphone ou non, selon le SDK).
const stockage = gameStorage();
try {
  stockage?.setItem(LANGUE_KEY, langueDuSdk(sdk));
} catch {
  /* stockage refusé : la langue du navigateur */
}
appareilSelonLeSdk(estTelephone(sdk));

// 3. L'identité que le jeu lit : un identifiant local (le serveur ne le lit pas : il reconnaît le compte par le jeton) et le pseudo du compte (« Guest » pour un invité : il n'entre pas au classement).
const hex = (n: number): string => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => b.toString(16).padStart(2, "0")).join("");
try {
  if (!stockage?.getItem(PLAYER_KEY)) stockage?.setItem(PLAYER_KEY, hex(16));
  const u = compte.utilisateur();
  stockage?.setItem(NAME_KEY, (u?.username ?? "Guest").slice(0, 20));
} catch {
  /* stockage refusé : le jeu se joue sans mémoire */
}

// 3b. La sauvegarde du compte (lot JCG6 : la progression de la campagne) — un joueur connecté : celle de CrazyGames, fusionnée avec l'appareil **avant** que le jeu ne lise son stockage ; un invité : l'appareil.
await installerLaSauvegarde(sdk, compte);

// 4. Le son reprend au premier geste (le jeu ouvre son contexte audio lui-même ; les navigateurs le suspendent jusque-là).
reprendreLeSon();
// Le réglage « son coupé » de CrazyGames passe avant ceux du jeu (Full Launch) : un gain maître sur la sortie de chaque contexte, installé avant que le jeu n'en ouvre un.
suivreLeSilence(sdk, installerLeSilence());

// 4b. On joue d'un seul toucher depuis le lancement : « Comment jouer » ne s'ouvre pas de lui-même au premier lancement (il reste à la demande, dans l'accueil et la pause).
try {
  const { markHelpSeen } = await import("../src/homeLogic");
  if (stockage) markHelpSeen(stockage);
} catch {
  /* stockage refusé : l'aide s'ouvre */
}

// 5. Le jeu. **Tout ce qui lit la langue (`../src/i18n`) s'importe après les points 2 et 3** : un import statique s'évaluerait avant, avec la langue du navigateur.
await import("../src/boot");
const { monterConnexion } = await import("./connexion");
const { monterMention, monterVie } = await import("./vie");
monterConnexion(compte);
monterMention(monterVie());
suivreLaPartie(sdk);
celebrerLesRecords(sdk);
