import "./generationInit";
import "./interrupteurInit";
import { activerManette } from "@cdj/ui/src/manetteLien"; // lot M1 : les menus à la manette (chargés à la première manette)
// Lot I4 : le socle `@cdj/ui` (jetons, base, composants), les 7 faces de polices de Track (hébergées, mêmes fichiers que le portail), puis les feuilles du jeu.
import "@cdj/ui/src/styles.css";
import "@cdj/ui/src/cadre.css";
import "@cdj/ui/src/polices/archivo-black-400.css";
import "@cdj/ui/src/polices/archivo-400.css";
import "@cdj/ui/src/polices/archivo-700.css";
import "@cdj/ui/src/polices/jetbrains-mono-700.css";
import "@cdj/ui/src/polices/barlow-condensed-600.css";
import "@cdj/ui/src/polices/barlow-condensed-700-italique.css";
import "@cdj/ui/src/polices/barlow-condensed-800-italique.css";
import "./interface.css";
import "./hud.css";
import "./accueil.css";
import "./arrivee.css";
import "./reglages.css";
import "./tactile.css";
import "./salon.css";
import "@cdj/ui/src/doux.css";
import { aCle, appliquerTextes, chargerLangue, demarrerLangue, fDateCourte, fEcart, fNombre, fNumero, fRang, fTemps, ajouterTextes, langueCourante, messageErreur, nomTheme, onLangue, t, traducteurDuSocle } from "./i18n";
import { boutonFantome, boutonPleinEcran, iconeFantome, el as elDuSocle, icone, majPleinEcran, modeApplication, nomMedaille, pleinEcranBoutonVisible, reglerAideIphone, suivreDialogue } from "@cdj/ui";
import { iconeDeTraces, iconeTrack } from "./icones";
import { creerCadre, definirJour } from "./cadre";
import { actionArrivee, autocollantMedaille, chargerEcranArrivee, badgeEtEcart, creerArrivee, ligneNouvelleVoiture, ligneRang, tempsEnGrand, typeDeMedaille, type Arrivee } from "./arriveeUi";
import { buzzAllowed, buzzAmplitude, flatRatio, speedCamera, speedLevel, speedLinesOpacity } from "./speedFeel";
import { SPEED_FEEL_FACTOR, formatSpeed, loadSettings, qualityPlan, saveSettings, type GameSettings } from "./settings";
import { campagneHref, dailyTitle, homeHref, jourHref, lookupSalon, medalWord, tutorielHref, wantsHome, wantsTutoriel, withoutHome } from "./homeLogic";
import { mountHome, type HomeHost, type HomeUi } from "./homeUi";
import { mountBoardScreen } from "./boardScreen";
import { mountSettings, type SettingsTab } from "./settingsUi";
import { profilHref } from "./profilLien";
import { mountHowto } from "./howtoUi";
import { howtoSeen, markHowtoSeen } from "./howto";
import { mountBoardPanel } from "./boardPanel";
import { boardErrorEl, boardTitle, dayLines, linesEls, watchLinkEl } from "./boardView";
import { loadRanks, rememberRank } from "./profile";
import { button, el as makeEl } from "./dom";
import { NeutralToneMapping, PerspectiveCamera, Quaternion, Vector3, WebGLRenderer } from "three";
import {
  AXLE_FRONT,
  AXLE_REAR,
  HALF_TRACK,
  DEFAULT_CAR_PARAMS,
  AXIS_MAX,
  DT,
  FLAT_WORLD,
  SIM_VERSION,
  NO_GROUND,
  carSpeed,
  copyCar,
  forwardSpeed,
  steerLimit,
  createCar,
  THEMES,
  createSurface,
  FX_BOUNCE,
  FX_BROKEN,
  FX_SLIPPERY,
  FX_CRUISE,
  FX_NO_BRAKE,
  TICK_RATE,
  FALL_TICKS,
  themeByName,
  dailyTrackId,
  formatDay,
  isDefaultParams,
  parseTrack,
  ReplayPlayer,
  replayTicks,
  decodeReplay,
  encodeReplay,
  medalFor,
  parseDay,
  isVariant,
  themeForDay,
  raceElapsedMs,
  obstaclesOf,
  mecaniqueAnnoncee,
  stepCar,
  wrapAngle,
  type CarInput,
  type CarParams,
  type Medal,
  type PilotRun,
  type CarState,
  type PaletteName,
  type RaceState,
  type Track,
} from "@cdj/sim";
import { isRestricted, judgeAddress, sceneDemandee, trialKeysAllowed, withoutRefused } from "./access";
import { parcoursDailyTrack } from "./parcours";
import { msUntilNextParisDay, parisDay } from "@cdj/clock";
import { sharedCircuitEngine, type DailyCircuit } from "./circuitEngine";
import { archiveDays, disposeArchive, mountArchive, nextTheme, randomSeedHref, themeHref, type ArchiveArgs, type ThumbSource } from "./archive";
import { loadArchiveExtras } from "./archiveExtras";
import { DEMO_BASE, apiBase, apiCall, type GhostData } from "./api";
import { appliquerGeneration, lireSuite } from "@cdj/profile";
import { elementsDeSuite } from "./jeuSuivant";
import { annonceAutorisee, ecranAnnonce, type EcranAnnonce } from "./annonceEcran";
import type { PiloteAnnonce } from "./annonceTrack";
import { DEMO_TODAY } from "./demoJour";
import { NO_PLAN, fetchDayPlan, fetchPlanning, loadDemoPlan, type PlanEntry } from "./planning";
import { buildFlatArena } from "./arena";
import { createThumbnailService, type ThumbJob } from "./thumbnails";
import { releaseThumbnailRenderer, renderThumbnail, sharedRenderer, type ThumbnailOptions } from "./thumbnail";
import { canNativeShare, copyShare, nativeShare } from "./clipboard";
import { GameAudio } from "./audio";
import { engineSound, landingQuality, volumeIcon } from "./audioLogic";
import { CAMERAS, HOOD_GHOST_CLEARANCE, HOOD_MAX_TILT, cameraIndexOf, nextCameraIndex } from "./cameras";
import { createShadow, placeShadow, type CarModel, type WheelPose } from "./carMesh";
import { VoitureEnJeu } from "./voiture/enJeu";
import type { PiecesEquipees } from "@cdj/sim";
import { CHOIX_DEFAUT, choixDeLAdresse, lireChoix, voitureChoisie, voituresNouvelles, type ChoixVoiture } from "./voiture/choix";
import type { GarageUi } from "./garage";
import type { ControleCampagne } from "./campagne/modeCampagne";
import { chargerMateriaux2 } from "./voiture/modeles";
import { construireFantome } from "./voiture/modele";
import { PLAN_CIVILE } from "./voiture/modeleCivile";
import { CAMERA_ROLL_FOLLOW_MUR, CarPose } from "./carPose";
import { predictLanding } from "./landing";
import { DetecteurBridage } from "@cdj/core/bridage";
import { Effects, QualityGovernor, type Quality } from "./fx";
import type { Sensations } from "./sensations";
import { FOV_MAX, FX_COUPES, FX_DEFAUT, demiTonsCarillon, dosageJoueur, type ReglagesFx } from "./sensationsLogique";
import { createTelemetry, readTelemetry } from "./telemetry";
import { formatDelta, formatTime } from "./format";
import type { Leaderboard } from "./api";
import { isValidName, normalizeName, setName, getName, getPlayerId } from "./identity";
import { commandes } from "./commandes";
import { Controls, isTyping } from "./input";
import { IMPACT_COOLDOWN_MS, TouchPad, impactFelt, loadTouchSettings, vibrate, wantsTouch, type SteerMode } from "./touch";
import { hintText, mountTouchUi } from "./touchUi";
import { Online, type GhostMode } from "./online";
import type { GhostEntry, GhostField, NameLabel } from "./salonGhosts";
import type { Fantomes, HoteFantomes } from "./fantomesJeu";
import { ORBIT_MIN_DIST, clampOrbit, nextWatchCamera, orbitOffset, progressOf, seekTick, tickAt, unwatchHref, wantsWatch, watchHref, watchTitle, REWIND_TICKS, WATCH_SPEEDS, type WatchEntry, type WatchSpeed } from "./watch";
import type { WatchUi } from "./watchUi";
import type { CompteurImages } from "./compteurImages";
import type { SalonController, SalonHost, SalonRunResult } from "./salonMode";
import { modeHref, sessionMsFromParams } from "./salonLien";
import type { LoadedSalonCircuit } from "./salonEngine";
import { chargerMurs, moduleMurs } from "./murs/charge";
import { listDayBests, loadBest, saveBest, type BestRun } from "./records";
import { MEDAL_ICON, shareLine, shareUrl, type ShareResult } from "./share";
import { RunSession } from "./session";
import { LOOKS, PALETTE_DEFS, type TrackScene } from "./trackMesh";
import { paletteP1 } from "./scene/palier1";
import type { EtatBord } from "./scene/types";
import { GROUPE_VIE_CIEL, PALIER_DEFAUT, PAS_DU_JEU, PAS_DU_PALIER, brancherComposeur, buildTrackScene, chargerPas, composer, creerReconstructeur, palierBranche, pasVoulus, type Palier } from "./scene/socle";
import { NIVEAU_DU_CHOIX, QUALITE_KEY, chaineAuChargement, lireMemoire, niveauALAccueil, niveauDeScene, palierAuChargement, passesPermises, postVoulu, type Appareil, type ChoixGraphismes, type MemoireQualite, type NiveauQualite } from "./qualite";
import type { SerieMesures } from "./qualiteMesure";
import type { PostJeu, RaisonCoupure } from "./scene/postJeu";
import { chargerDecor, decorPret, instantsDecor, DECORS } from "./scene/decor";
import { etatFeux } from "./feux";
import { brancherMusique } from "@cdj/musique/branche";
import { gameStorage } from "./storage";
import { ouvrirRetours } from "./retoursLien";
import { followIdentityRevision } from "./transfer";

// Lot P4 (plateforme) : un code chargé dans un autre jeu de la plateforme (DailyJump) depuis la dernière visite : le cache des records de
// l'ancienne identité est vidé, comme quand le code est chargé ici (`applyIdentity`). Avant toute lecture des records. Sinon, rien ne change.
followIdentityRevision(gameStorage(), formatDay(parisDay(Date.now())));
activerManette(() => import("./manette"));
// Lot I4 : la langue de la plateforme (`cdj:langue`) pour `<html lang>`, le titre et les textes du HTML. L'anglais est un fichier à part, chargé ici s'il est la
// langue du joueur (les joueurs en français ne le téléchargent pas : budget de chargement).
await chargerLangue();
demarrerLangue();
// Lot 53 : iPhone — le plein écran passe par l'écran d'accueil. L'aide du bouton « Plein écran » sait où est le profil (son code se copie) ; l'application ajoutée à l'écran
// d'accueil a son propre stockage : au premier lancement sans profil, « Retrouver mon profil ». Tout est à la demande (rien dans le premier chargement).
reglerAideIphone({ lienCode: () => profilHref(location.origin, location.pathname), code: () => import("./retrouverJeu").then((m) => m.codeDeTransfert(gameStorage())) });
{
  const base = apiBase();
  if (modeApplication() && base && base !== DEMO_BASE) void import("./retrouverJeu").then((m) => m.proposerRetrouver(base, gameStorage(), (code) => (aCle(`erreur.${code}`) ? t(`erreur.${code}`) : null)));
}

const params = new URLSearchParams(location.search);
// Lot 50 : le banc d'essai du rendu (`?banc`, `?banc=court` pour les essais) — recette et aperçus seulement, jamais en production. Un module à la demande qui prend
// la page : le jeu ne démarre pas (aucune course, rien d'enregistré).
// Lot V2 : la galerie des circuits à venir (`?debug&galerie=30`) prend la page de la même façon (recette et aperçus seulement).
// Lot TM3 : la page d'essai des loopings et des murs (`?scenario=looping`), recette et aperçus seulement ; elle prend la page de la même façon (rien de la course du jour ne démarre).
/** La voiture des pages d'essai (looping, banc) : la civile, au palier 1. */
const voitureCivile = () => new VoitureEnJeu({ choix: () => ({ ...CHOIX_DEFAUT }), numero: () => "50", palier: () => 1, nuit: () => false, peutChanger: () => false, adopter: () => undefined, materiaux2: chargerMateriaux2 }).voiture.group;
if (params.get("scenario") === "looping" && !isRestricted(location.search)) {
  await import("./looping/page").then((m) => m.lancerLooping(document.body, params, { voiture: voitureCivile }));
  await new Promise(() => undefined);
}
if ((params.has("banc") || params.has("galerie")) && !isRestricted(location.search)) {
  // Le banc reçoit les modules du premier chargement d'ici : les importer de son côté les ferait sortir du morceau principal (+1,3 ko mesuré pour tous les joueurs).
  // La galerie passe par le morceau du banc (`banc.ts` la réexporte) : le premier chargement ne connaît qu'un morceau de plus, pas deux.
  await import("./banc/banc").then((m) =>
    params.has("galerie") ? m.lancerGalerie(params, parisDay) : m.lancerBanc(document.body, params.get("banc") === "court" ? "court" : "normal", {
      cameras: CAMERAS,
      t,
      lireQualite: () => gameStorage().getItem(QUALITE_KEY),
      flatRatio,
      qualite: { lireMemoire, palierAuChargement, passesPermises },
      socle: { PAS_DU_JEU, chargerPas, composer, pasVoulus },
      decor: { chargerDecor, decorPret },
      voiture: voitureCivile,
    }),
  );
  await new Promise(() => undefined); // le reste de la page (le jeu) ne s'exécute pas
}
// Scénarios : `jour` (par défaut : le circuit du jour, `?seed=AAAA-MM-JJ` pour une autre date),
// `essai` (le circuit écrit à la main des lots 2-3), `pilotage` (le circuit de mise au point de la conduite, lot 7),
// `surfaces` (lot 8), `largeurs` (lot 12 : les trois largeurs de route et leurs transitions), `vitesse` (lot 15 : portions à plus de 80 m/s), `glace` (lot 16 : ligne droite de glace, virages en roue libre, slalom), `relief` (lot 17 : montées, descentes, deux sauts au-dessus du vide, section surélevée sans rebords), `cuves` (lot 18 : cuve droite, mur latéral, virage en cuve à pleine vitesse puis abordé trop lentement), `air` (lot 19 : dos d'âne, tremplin, long saut, saut vers un virage relevé, chute de trois niveaux, mur latéral quitté en l'air), `figures` (lot 20 : onze figures marquantes de la bibliothèque), `figure` (lot 20 : une seule figure, `&f=<nom>` avec `&v=<variante>` et `&m=1` pour le miroir) et `plat` (le terrain d'essai du lot 1).
const requested = params.get("scenario");
// Lot TCG3 : le tutoriel d'arrivée (`?tutoriel`, ou au lancement quand l'option `tutorielAuLancement` est active — le futur build CrazyGames — et qu'il n'a jamais été fait).
// Un petit circuit fixe, jamais classé, envoyé ni enregistré ; son module (consignes, textes, feuille) est chargé à la demande. Du Jour garde son accueil : l'option y est éteinte.
// Lot PDJ1 : l'option `parcoursDailyTrack` (`parcours.ts` : recette et aperçus, jamais la production) allume aussi le tutoriel au premier passage d'un joueur nouveau, le menu et la campagne sur Du Jour.
// (`VITE_PRODUCTION` écrit ici, en clair : l'empaqueteur le remplace par sa valeur et **supprime tout ce que `PARCOURS` commande** — sur le site de production, rien du parcours n'est même présent dans les fichiers.)
const PARCOURS = (import.meta.env.VITE_PRODUCTION as string | undefined) !== "1" && (import.meta.env.VITE_MENU_PRINCIPAL as string | undefined) !== "1" && parcoursDailyTrack(location.search); // (le build CrazyGames a son menu : rien de celui de Du Jour n'y entre)
const TUTORIEL_AU_LANCEMENT = (import.meta.env.VITE_TUTORIEL_AU_LANCEMENT as string | undefined) === "1" || PARCOURS;
// Lot PDJ1 : sur Du Jour (`PARCOURS`) le tutoriel est pour un joueur nouveau seulement (aucune course de Track sur l'appareil) ; sur CrazyGames, comme avant, tant qu'il n'a pas été fait.
const parcoursMod = PARCOURS ? await import("./menu/parcoursDuJour") : null; // (les textes, le joueur nouveau, la copie de la campagne : un module à part, jamais chargé hors de l'option)
const tutorielMod = wantsTutoriel(params, TUTORIEL_AU_LANCEMENT, loadSettings().tutoriel || (!!parcoursMod && !parcoursMod.joueurNouveau(gameStorage()))) ? await import("./tutoriel/tutoriel") : null;
if (tutorielMod) ajouterTextes(tutorielMod.TEXTES_TUTORIEL);
// Lot TCG4 : la campagne (`?campagne` : son écran ; `?campagne=1-2` : un circuit ; `&debug&ouverte` hors production : tout ouvert). Ses 50 circuits figés, ses fantômes des
// médailles et ses écrans sont chargés à la demande ; le circuit se calcule dans le fil de travail. Rien n'est envoyé au serveur. L'option `campagne` (le futur build
// CrazyGames) montre son entrée à l'accueil ; sur Du Jour elle est éteinte et seule l'adresse y mène.
const CAMPAGNE_OPTION = (import.meta.env.VITE_CAMPAGNE as string | undefined) === "1";
// Lot TCG10 : le module de la campagne ne porte plus que **la course et l'arrivée** ; `?campagne=1-2` (un circuit) le charge, `?campagne` (sans circuit) ouvre le menu sur le panneau de la campagne.
const campagneMod = !tutorielMod && /^(10|[1-9])-[1-5]$/.test(params.get("campagne") ?? "") ? await import("./campagne/modeCampagne") : null;
if (campagneMod) ajouterTextes(campagneMod.TEXTES_CAMPAGNE);
const campagneOuverte = params.has("debug") && params.has("ouverte") && !isRestricted(location.search);
// Lot PDJ1 : avec le parcours, la progression de la campagne suit le joueur (copie du serveur sur l'appareil) : relue avant de charger l'écran (court : 1,5 s au plus, hors ligne on garde les records).
const outilsParcours = { ajouterTextes, base: apiBase, playerId: getPlayerId, stockage: gameStorage() }; // (ce que le module du parcours reçoit : il n'importe rien du premier chargement)
if (parcoursMod && params.has("campagne")) await parcoursMod.relireCampagne(outilsParcours, 1500).catch(() => false);
const campagne = campagneMod ? await campagneMod.chargerCampagne(params.get("campagne"), campagneOuverte, gameStorage(), sharedCircuitEngine()).catch(() => null) : null;
let campagneCtl: ControleCampagne | null = null; // monté plus bas, quand la scène et la pause sont là
// Lot TCG5 : le menu principal de CrazyGames (option `menuPrincipal`, `VITE_MENU_PRINCIPAL=1`, ou adresse d'essai `?menu`) prend la place de l'accueil ; chargé à la demande, il pose
// en arrivant la règle des déblocages de CrazyGames (la campagne), avant que la voiture ne soit construite. Du Jour n'en charge rien.
const menuMod = (import.meta.env.VITE_MENU_PRINCIPAL as string | undefined) === "1" || params.has("menu") || PARCOURS || (params.has("campagne") && !campagne) ? await import("./menu/menu") : null;
// Lot PDJ1 : sur Du Jour (`PARCOURS`), le menu est celui de Track (textes « Track », Garage qui ajoute la campagne à ses règles) ; `?menu` et le build CrazyGames gardent celui de CrazyGames.
if (menuMod) {
  ajouterTextes(menuMod.TEXTES_MENU);
  if (parcoursMod) parcoursMod.preparer(menuMod, outilsParcours);
  else menuMod.preparerMenu("crazygames");
}
// Revoir le meilleur tour (lot 27b) : `?watch=best` (avec `?day=` ou `?mode=salon`). Mode spectateur, voir plus bas.
const watchWanted = wantsWatch(params);
// `?debug&spec=<blocs>` : un circuit écrit à la main (notation de `parseTrack`), pour les tests de navigateur.
let customTrack: ReturnType<typeof parseTrack> | null = null;
if (params.has("debug") && params.has("spec") && !tutorielMod && !campagne) {
  try {
    customTrack = parseTrack("test", params.get("spec")!);
  } catch (e) {
    console.error("spec invalide", e);
  }
}
// Le Salon (lot 26) : `?mode=salon`. Un circuit qui change toutes les 10 minutes ; il a besoin du serveur (ou de la démonstration
// `?api=demo`). Sans lui, un message clair et le circuit du jour. Un scénario demandé explicitement l'emporte (outils de test).
let salon: SalonController | null = null;
let salonNotice = "";
const wantsSalon = params.get("mode") === "salon" && !customTrack && requested === null && !tutorielMod && !campagne;
// Le Salon et le spectateur ne sont pas dans le premier chargement (lot 36) : chargés ici seulement si l'adresse les demande.
const salonMod = wantsSalon || watchWanted ? await import("./salonBundle") : null;
if (wantsSalon) {
  // Lot R9 : `?salonAt=` (la session du Salon à une autre heure : un circuit à venir) est fermé en production. Lot T-SR : sans serveur (`base` nulle) `bootSalon` répond lui-même « a besoin du
  // serveur », sauf à l'essai court (`?salonMinutes=`, hors production : la démonstration).
  const booted = await salonMod!.bootSalon({ search: location.search, base: apiBase(), startAt: params.has("debug") && !isRestricted(location.search) ? Number(params.get("salonAt")) || null : null, spectator: watchWanted });
  if (salonMod!.isBootError(booted)) salonNotice = t("salon.boot.repli", { raison: booted.error });
  else salon = booted;
}
// Les circuits des scénarios d'essai (lot 36) : chargés seulement quand l'adresse en demande un (`?scenario=…`), pas dans le premier chargement.
const scenarios = !customTrack && !salon && !tutorielMod && !campagne && requested !== null ? await import("./scenarios") : null;
// `?scenario=figure&f=<nom>` : une seule figure (lot 20) ; lot 49 : `?scenario=figure-<nom>`. Un nom inconnu, ou une variante impossible, ramène au circuit d'essai.
const figureName = scenarios ? scenarios.figureDemandee(requested, params) : null;
const figureTrack = scenarios && figureName !== null ? scenarios.scenarioTrack(requested!, params) : null;
if (scenarios) ajouterTextes(scenarios.TEXTES_FIGURES); // lot 49 : la page des nouvelles figures et leurs titres (fr + en)
const scenario: string = tutorielMod ? "tutoriel" : campagne ? "campagne" : salon ? "salon" : customTrack ? "essai" : figureName !== null ? (figureTrack ? "figure" : "essai") : scenarios && (scenarios.SCENARIOS as readonly string[]).includes(requested!) ? requested! : "jour";
// `?today=AAAA-MM-JJ` (avec `?debug`) simule une autre date du jour : pour tester les archives.
// Production (lot 31) : outils d'essai coupés, aucun circuit à venir (voir `access.ts`).
const restricted = isRestricted(location.search);
const fakeToday = params.has("debug") && !restricted ? parseDay(params.get("today") ?? "") : null;
// `?api=demo` : jeu de données statique d'archives (lot 11) ; « aujourd'hui » y est figé au lendemain de l'historique.
const demoApiMode = apiBase() === DEMO_BASE;
// « Aujourd'hui » = la date à Paris (lot 31), la même pour tout le monde au même instant. La démonstration fige le sien au lendemain de
// son historique ; en production ce lendemain ne dépasse jamais la vraie date (pas de circuit à venir, même par la démonstration).
const realToday = parisDay(Date.now());
const todayParis = fakeToday ?? (demoApiMode ? (restricted ? Math.min(DEMO_TODAY, realToday) : DEMO_TODAY) : realToday);
// `?day=AAAA-MM-JJ` : accès direct à un jour (même chose que `?seed=`). En production, un jour à venir est refusé : circuit du jour.
const seedParam = params.get("seed") ?? params.get("day");
const requestedSeedDay = seedParam === null ? null : parseDay(seedParam);
// `?theme=<nom>` force le thème du jour (essais) : autre circuit, jamais classé.
const themeParam = params.get("theme");
const requestedTheme = themeByName(themeParam);
// `?variant=N` (avec `?seed=`) : une variante du planning pour l'essayer (l'admin l'ouvre ainsi) ; comme un thème forcé, jamais classée.
const variantParam = params.get("variant") === null ? null : Number(params.get("variant"));
const requestedVariant = variantParam !== null && isVariant(variantParam) ? variantParam : null;
const verdict = judgeAddress({ seedDay: requestedSeedDay, trial: !!requestedTheme || requestedVariant !== null, today: todayParis, restricted });
const seedDay = verdict.seedDay;
const forcedTheme = verdict.dropTrial ? null : requestedTheme;
const trialVariant = verdict.dropTrial ? null : requestedVariant;
const addressNotice = verdict.notice;
if (addressNotice) {
  try {
    history.replaceState(null, "", location.pathname + withoutRefused(location.search, verdict, requestedSeedDay !== null && seedDay === null) + location.hash);
  } catch {
    /* tant pis : l'adresse garde les paramètres refusés (le jeu les ignore de toute façon) */
  }
}
// Lot TR3 : installé **avant le premier `chargerDecor`** (sinon l'ancien module du décor reste en mémoire et le décor doux ne s'affiche jamais).
// Lot TR2 : le rendu doux (`docs/regles/web/rendu-doux.md`). **La bascule** : tant que tous les thèmes ne sont pas refaits, la production garde l'ancien rendu
// (`VITE_PRODUCTION` écrit en clair : l'empaqueteur y supprime l'import) ; ailleurs il est en place, `?rendu=ancien` l'écarte.
const DOUX_EN_PRODUCTION = false;
const rendu = (DOUX_EN_PRODUCTION || ((import.meta.env.VITE_PRODUCTION as string | undefined) !== "1" && !restricted)) && params.get("rendu") !== "ancien" ? await import("./scene/douxJeu") : null;
rendu?.installer(DECORS);
let daily: DailyCircuit | null = null;
const trial = !!forcedTheme || trialVariant !== null; // circuit d'essai : choisi par l'adresse, jamais classé
// Planning (lot 14) : le circuit en vigueur ce jour-là peut avoir été remplacé par l'admin. On le demande à l'API (délai court) ;
// sans API, ou si elle ne répond pas, c'est le circuit d'origine, course jouable mais non classée.
const planDay = seedDay ?? todayParis;
let plan: PlanEntry = NO_PLAN;
let planKnown = false;
// Le circuit du jour se calcule dans un fil de travail (lot 36) : pendant qu'on interroge le planning, il fait déjà le circuit d'origine (le cas de presque tous les
// jours) ; si le planning en choisit un autre, c'est celui-là qu'on lui demande. Le résultat ne dépend que de la date, de la variante et du thème : rien n'est perdu.
const engine = sharedCircuitEngine();
const originDaily = scenario === "jour" && !trial ? engine.daily(planDay, null, 0) : null;
// Lot 44 : le décor du thème du jour (à la demande) se charge dès maintenant, en même temps que le circuit : le plus souvent il est là avant la scène.
if (scenario === "jour") void chargerDecor((forcedTheme ?? themeForDay(planDay)).palette).catch(() => undefined);
originDaily?.catch(() => undefined); // si le planning en choisit un autre, ce résultat-ci ne sera jamais lu : pas d'erreur non rattrapée
if (scenario === "jour" && !trial) {
  const base = apiBase();
  if (base === DEMO_BASE) {
    plan = loadDemoPlan().get(formatDay(planDay)) ?? NO_PLAN; // mode démo : remplacements gardés dans ce navigateur
    planKnown = true;
  } else if (base) {
    const r = await fetchDayPlan(base, formatDay(planDay));
    // Lot R8 : une génération de données plus récente que celle de ce navigateur (remise à zéro du lancement) : ses données de jeu sont effacées
    // (ses réglages gardés) et la page recharge ; il est un joueur neuf. Rien n'est lu ni envoyé avec les anciennes données.
    if (r.ok && appliquerGeneration(gameStorage(), r.data.generation) === "efface") {
      location.reload();
      await new Promise<never>(() => undefined);
    }
    if (r.ok && r.data.trackId === dailyTrackId(planDay, r.data.theme, r.data.variant)) {
      plan = { variant: r.data.variant, theme: r.data.theme };
      planKnown = true;
    }
  }
}
if (scenario === "jour") {
  daily = trial ? await engine.daily(planDay, forcedTheme?.name ?? null, trialVariant ?? 0) : plan.variant === 0 && !plan.theme ? await originDaily! : await engine.daily(planDay, plan.theme, plan.variant);
}
definirJour(daily?.day ?? todayParis, daily?.number); // la date et le numéro de la barre des jeux (cadre.ts)
// Accueil (lot 29) : au chargement, sauf lien direct (`?seed=`, `?day=`, `?scenario=`, `?mode=`, `?watch=`, `?demo`, `?debug`…) ; `?home=1` le force.
// Il ne s'affiche que sur le circuit d'aujourd'hui, jamais sur un scénario, un essai, le Salon ou une rediffusion.
const homeAllowed = !!daily && daily.day === todayParis && (seedParam === null || seedDay === null) && !trial && !salon && !watchWanted && !customTrack && !params.has("demo");
let homeOpen = homeAllowed && (wantsHome(params) || (!!menuMod && params.has("campagne") && !campagne)); // lot TCG10 : `?campagne` sans circuit (ou fermé) : le menu, ouvert sur le panneau de la campagne
if (params.has("home")) {
  try {
    history.replaceState(null, "", withoutHome(location.search)); // l'accueil forcé une fois ne doit pas coller aux liens suivants
  } catch {
    /* tant pis : l'adresse garde home= */
  }
}
let track: Track | null = tutorielMod ? tutorielMod.createTutorielTrack() : campagne ? campagne.track : salon ? salon.circuit.track : scenario === "plat" ? null : daily ? daily.track : customTrack ?? (scenario === "figure" ? figureTrack! : scenarios!.scenarioTrack(scenario, params)!);
// Lot TM4 : un circuit à murs charge à la demande le moteur du ruban et le dessin de la route couchée (`murs/rendu.ts`) ; un circuit sans mur n'y touche pas (budget du premier chargement).
await chargerMurs(track);
// Réglages de la voiture : ceux du classement, sauf avec le panneau `?debug&tune` (courses alors jamais classées).
const tuning = params.has("debug") && params.has("tune");
// L'outil de réglage (`?debug&tune`, interne) n'est chargé que s'il est demandé : il ne pèse pas sur le premier chargement (lot I4, budget).
const tune = tuning ? await import("./tune") : null;
// Lot 43 : le compteur d'images par seconde de `?debug` (outil interne, chargé à la demande : rien dans le premier chargement d'un joueur). Sans attente :
// `__cdj` doit être prêt aussi tôt qu'avant (les essais le lisent dès le chargement) ; le compteur arrive une image plus tard.
let compteurImages: CompteurImages | null = null;
if (params.has("debug") && params.get("fps") !== "0") void import("./compteurImages").then((m) => (compteurImages = new m.CompteurImages(document.body)));
const carParams: CarParams = tune ? tune.loadTunedParams() : { ...DEFAULT_CAR_PARAMS };
const COUNTDOWN_S = 3;

// Lot 50 : **jamais deux multi-échantillonnages**. Quand la chaîne de post-traitement est voulue dès le chargement (« Maximale », `?palier=3`, sur un ordinateur),
// le moteur est créé **sans** multi-échantillonnage de l'écran — la chaîne a le sien, dans sa cible ; `antialias` ne se change plus ensuite. Un tel moteur sans la
// chaîne dessine en « mode copie » (`suivrePost`) : jamais une image crénelée.
const sceneVoulue = sceneDemandee(location.search, restricted);
const choixDepart = loadSettings().graphismes;
const appareilForce = restricted ? null : params.get("appareil");
const ecranSansMsaa = chaineAuChargement({
  adresse: sceneVoulue,
  choix: choixDepart,
  ordinateur: appareilForce ? appareilForce === "ordinateur" : !navigator.webdriver && matchMedia("(pointer: fine)").matches && Math.max(screen.width, screen.height) >= 1024,
  memoire: lireMemoireQualite(),
});
const renderer = new WebGLRenderer({ antialias: !ecranSansMsaa });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); // lot 51 : la résolution native de l'écran (plafonnée à 2, `densiteDeRendu`), à tous les paliers : jamais de scène plus petite
document.body.appendChild(renderer.domElement);

// La scène (lot 43) : le palier 1 par défaut. `?palier=existant` (recette et aperçus seulement : `sceneDemandee`) montre l'ancienne scène, chargée à la demande,
// pour comparer. Lot 46 : les pas du palier 3 (la vie, le ciel, les ombres fines), chacun un module à la demande ; lot 45 : le pas « finition » du palier 2.
// `?palier=1|2|3`, `?reglages=2+vie+ciel`, `?reglages=3-particules` (un pas ou une partie coupés) imposent la scène sans rien enregistrer.
PAS_DU_JEU.existant = () => import("./scene/existant");
PAS_DU_JEU.finition = () => import("./scene/finitionJeu");
PAS_DU_JEU.vie = () => import("./scene/vieJeu");
PAS_DU_JEU.ciel = () => import("./scene/cielJeu");
PAS_DU_JEU.ombres = () => import("./scene/ombres3");
PAS_DU_JEU.bord = () => import("./scene/bordJeu"); // lot TCG2 : le bord de route vivant (paliers 2 et 3)
// Lot 47 : le post-traitement du palier 3 (halo, étalonnage, FXAA ; ordinateur seulement, jamais sans demi-flottants) : un module à la demande, demandé avec le palier 3
// là où les passes plein écran sont permises (`passesPermises`) et nulle part ailleurs ; `?reglages=3-post` (recette et aperçus) le coupe.
let moduleCible: typeof import("./scene/postJeu") | null = null;
PAS_DU_JEU.post = () => import("./scene/postJeu").then((m) => (moduleCible = m));

// --- Lot 45 : la qualité graphique (la règle automatique de `qualite.ts`, le réglage du joueur) -------------------------------------------------------
// Le palier de la scène : `?palier=` l'impose (recette, aperçus) ; sinon le réglage « Qualité graphique » (Économie : 1, Équilibrée : 2 et la vie et le ciel,
// Maximale : 3) ; sinon (Auto) la mémoire `cdj:qualite` si elle vaut, ou le point de départ de l'appareil, que la mesure de l'accueil corrige. Essais (jamais en
// production) : `?appareil=telephone|ordinateur` (le point de départ, même en rendu logiciel) et `?intervalles=30,16` (les médianes des mesures successives).
const appareil = lireAppareil();
/** Lot 47 : la chaîne de post-traitement est permise ici (un ordinateur, des demi-flottants, 4 Go : jamais un téléphone) et pas coupée par l'adresse ; elle ne se donne qu'au palier 3. */
const postPermis = () => passesPermises(appareil) && !(sceneVoulue?.coupes ?? []).includes("post") && !postCoupe;
/** Lot 47 : une panne de la chaîne (perte du contexte, deux images ratées) la coupe pour toute la page ; le jeu redescend alors au palier 2 avec la vie et le ciel. */
let postCoupe: RaisonCoupure | null = null;
const intervallesImposes = restricted ? null : params.get("intervalles")?.split(",").map(Number).filter((n) => n > 0) || null;
const pixelsEcran = () => Math.round(innerWidth * innerHeight * renderer.getPixelRatio() ** 2);
let memoireQualite = lireMemoireQualite();
const autoDepart = palierAuChargement(appareil, memoireQualite, Date.now(), pixelsEcran());
/** La scène d'un palier de qualité : le palier 2 prend la vie et le ciel (décision du 22/10/2026 : sans passe plein écran). */
const sceneDuNiveau = (n: NiveauQualite, choix: ChoixGraphismes = settings.graphismes): { palier: Palier; plus: readonly string[] } => (n === 1 ? { palier: "P1", plus: [] } : n === 2 ? { palier: "P2", plus: GROUPE_VIE_CIEL } : { palier: "P3", plus: postPermis() && postVoulu(choix, appareil, memoireQualite) ? ["post"] : [] });
const sceneQualite = sceneDuNiveau(NIVEAU_DU_CHOIX[choixDepart] ?? autoDepart.palier, choixDepart);
/** La mesure de l'accueil est à faire (Auto, rien d'imposé par l'adresse) ; la série de mesures (`qualiteMesure.ts`, chargé à ce moment-là). */
let aMesurer = !sceneVoulue && choixDepart === "auto" && autoDepart.mesurer;
let serieQualite: SerieMesures | null | undefined = null;
/** Le réglage changé qui attend la fin de la course. */
let graphismesEnAttente = false;
/** Une mesure est en cours (l'accueil dessine alors la scène de la course, à chaque image). */
const mesureEnCours = () => !!serieQualite?.mesure;

const palierDepart: Palier = sceneVoulue?.palier ?? sceneQualite.palier;
// Lot 47 : `post` ne se donne qu'au palier 3, là où les passes sont permises (`?reglages=2+post` n'y fait rien) ; l'adresse `?palier=3` le prend d'elle-même.
const plusDepart = sceneVoulue ? [...sceneVoulue.plus.filter((id) => id in PAS_DU_JEU && id !== "post"), ...(sceneVoulue.palier === "P3" && postPermis() ? ["post"] : [])] : sceneQualite.plus;
/** Les pas ou parties coupés par l'adresse (`?reglages=3-particules`) : pour toute la page. */
const coupesScene = sceneVoulue?.coupes ?? [];
const modulesDepart = palierDepart === "existant" ? PAS_DU_PALIER.existant : pasVoulus(palierDepart, plusDepart, coupesScene);
let pasDepartCharges = true;
if (modulesDepart.length > 0) {
  const charges = chargerPas(modulesDepart).then(() => true, () => false);
  // L'adresse attend ses modules ; la qualité graphique, 1,5 s au plus (sinon le palier 1, puis le palier voulu à la prochaine occasion hors course).
  pasDepartCharges = await (sceneVoulue ? charges : Promise.race([charges, new Promise<boolean>((r) => setTimeout(() => r(false), 1500))]));
}

/** Lot 45 : ce que la règle de qualité sait de l'appareil (lu une fois). */
function lireAppareil(): Appareil {
  const gl = renderer.getContext();
  let nom = String(gl.getParameter(gl.RENDERER));
  // Chrome et Safari masquent le nom de la carte graphique (« WebKit WebGL ») ; Firefox le donne (et signale l'extension comme dépréciée).
  const info = nom === "WebKit WebGL" ? gl.getExtension("WEBGL_debug_renderer_info") : null;
  if (info) nom = String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
  const force = appareilForce;
  return {
    ordinateur: force ? force === "ordinateur" : matchMedia("(pointer: fine)").matches && Math.max(screen.width, screen.height) >= 1024,
    // Pas de carte graphique (rendu logiciel), ou un navigateur piloté par un test : le palier 1, sans mesure (les essais de la règle passent `?appareil=`).
    logiciel: !force && (navigator.webdriver || /swiftshader|llvmpipe|softpipe|lavapipe|software/i.test(nom)),
    demiFlottants: !!(gl.getExtension("EXT_color_buffer_half_float") || gl.getExtension("EXT_color_buffer_float")),
    memoire: (navigator as { deviceMemory?: number }).deviceMemory,
  };
}
function lireMemoireQualite(): MemoireQualite | null {
  try {
    return lireMemoire(gameStorage().getItem(QUALITE_KEY));
  } catch {
    return null;
  }
}
// Lot 44 : au Salon, le décompte part dès le chargement (il n'y a pas d'accueil où le décor arriverait) : le décor de la session est attendu un instant (un
// petit morceau, souvent déjà en cache), pour que la première scène l'ait ; trop lent, elle se construit sans lui et il s'ajoutera à la prochaine arrivée.
if (campagne) await Promise.race([chargerDecor(campagne.palette).catch(() => undefined), new Promise((r) => setTimeout(r, 1500))]);
if (salon) await Promise.race([chargerDecor(salon.circuit.palette).catch(() => undefined), new Promise((r) => setTimeout(r, 1500))]);
/** Les textes peints sur la scène (bandeaux des portiques), dans la langue du joueur ; les parties coupées par l'adresse. */
/** Lot 58 : les noms des blocs à effet (indice : le code `FX_…` de la simulation), sur leurs portiques et dans le HUD. */
const EFFETS = ["", "direction", "freins", "regulateur", "fragile", "remise", "", "glissante", "rebond"] as const;
/** Lot 58 : le frein agit (ni freins coupés, ni régulateur) — feux stop, crissement, « figer » en l'air n'en montrent que dans ce cas. */
/** Lot 58 : ce que le moteur « appuie » sous le régulateur (pour le son), sur l'échelle de l'accélérateur. */
const REGULATEUR_GAZ = 0.6;
const freinOuvert = (car: CarState) => car.fx !== FX_NO_BRAKE && car.fx !== FX_CRUISE;
const textesScene = () => ({ depart: t("course.portique.depart"), arrivee: t("course.portique.arrivee"), effets: EFFETS.map((e) => (e ? t(`course.portique.${e}`) : "")) });
const optionsScene = () => ({ textes: textesScene(), ...(coupesScene.length > 0 ? { coupes: coupesScene } : {}) });
const premierPalier: Palier = palierBranche(palierDepart) && pasDepartCharges ? palierDepart : PALIER_DEFAUT;
const premierPlus = premierPalier === palierDepart ? plusDepart : [];
let constructionMs = 0;
/** La palette d'un scénario d'essai : celle de la Campagne pour l'herbe de course (lot 48 : on la voit contre son décor), celle du thème d'une figure qui lui est propre (lot 49), le désert sinon. */
const paletteEssai: PaletteName = campagne ? campagne.palette : scenario === "tutoriel" ? "stade" : scenario === "herbe" ? "campagne" : (scenarios?.figurePalette(figureName) ?? forcedTheme?.palette ?? "desert"); // lot 49 : une figure propre à un thème, sur sa palette ; lot TR2 : `?theme=` aussi
// Lot TCG9 : le menu de CrazyGames est posé sur un décor fixe, clair et de jour (le stade en plein soleil, aucun phare : la nuit, l'écran était presque noir et le cône des phares débordait), quel que soit le thème du circuit du jour ; la course reprend le décor de son circuit (`sceneDe`).
const paletteDepart: PaletteName | null = menuMod && homeOpen && daily && track === daily.track ? "stade" : null;
let view = track ? composerOuDefaut(track, paletteDepart ?? salon?.circuit.palette ?? daily?.palette ?? paletteEssai, premierPalier, premierPlus) : buildFlatArena();
/** Compose la scène au palier voulu (et ses pas en plus) ; si ce palier ou un pas n'a pas pu se brancher (module pas chargé), au palier par défaut. */
function composerOuDefaut(t0: Track, palette: PaletteName, palier: Palier, plus: readonly string[] = []) {
  const debut = performance.now();
  // Lot 44 : le décor du thème, s'il est déjà chargé ; sinon la scène s'affiche sans lui (piste, rebords, éléments de course) et il s'ajoute hors course.
  void chargerDecor(palette).catch(() => undefined);
  const options = { ...optionsScene(), decor: decorPret(palette) };
  const avecMurs = <T extends { scene: Parameters<NonNullable<ReturnType<typeof moduleMurs>>["poserMurs"]>[0] }>(v: T): T => {
    moduleMurs()?.poserMurs(v.scene, t0, rendu ? rendu.palette(palette, paletteP1(palette, PALETTE_DEFS[palette])) : paletteP1(palette, PALETTE_DEFS[palette]), loadSettings().unit); // `settings` est déclaré plus bas : la première scène se construit avant lui // lot TM4 : la route couchée des murs, d'après le ruban
    return v;
  };
  try {
    return avecMurs(composer(t0, palette, palier, options, plus));
  } catch {
    return avecMurs(buildTrackScene(t0, palette, options));
  } finally {
    constructionMs = performance.now() - debut; // `?debug` : `__cdj.socle.constructionMs` (mesures du lot 43)
  }
}
// Rendu (lot 23) : tonalité douce (les hautes lumières ne brûlent pas, les couleurs de la palette restent), exposition propre au thème, ombres portées.
renderer.toneMapping = NeutralToneMapping;
renderer.toneMappingExposure = view.look.exposure;
renderer.shadowMap.enabled = true;
// Retouche 40b : la voiture choisie (`voitureChoisie()`, le Garage du lot 41), la civile à défaut ; `?voiture=<id>&couleur=<n>&motif=<m>` (recette et
// aperçus, ignoré en production) montre une voiture sans rien enregistrer ni vérifier, et la course n'est alors ni classée ni enregistrée (comme `?tune`).
// La civile est là tout de suite ; un autre modèle se charge à la demande et ne remplace la voiture qu'hors course (`peutChanger`).
const voitureEssai = restricted ? null : choixDeLAdresse(params);
// Lot TCG11b : les pièces du Garage (flammes, plaque, traînée, numéro, autocollants, jantes, klaxon) : **derrière le parcours** sur Du Jour (recette et aperçus, jamais la production : `VITE_PRODUCTION` écrit en clair,
// l'empaqueteur supprime tout ce que `PIECES_ACTIVES` commande) et dans le build CrazyGames. Le module des pièces (état local) est chargé à la demande ; `piecesCourantes` est relu quand quelque chose change (Garage,
// synchronisation, arrivée), jamais à chaque image. Ta voiture seule les porte : ni fantôme, ni rediffusion, ni Salon des autres (lot PE1).
const PIECES_ACTIVES = (import.meta.env.VITE_PRODUCTION as string | undefined) !== "1" && (PARCOURS || (import.meta.env.VITE_MENU_PRINCIPAL as string | undefined) === "1");
let piecesMod: typeof import("./voiture/piecesChoix") | null = null;
let piecesCourantes: PiecesEquipees | null = null;
/** L'aperçu d'une pièce pas encore gagnée, au Garage seulement : ta voiture la porte, rien n'est enregistré ni envoyé. */
let piecesEssai: PiecesEquipees | null = null;
const relirePieces = () => {
  piecesCourantes = piecesMod && !voitureEssai ? piecesMod.piecesEquipees() : null;
};
if (PIECES_ACTIVES)
  void import("./voiture/piecesChoix").then(
    (m) => {
      piecesMod = m;
      relirePieces();
    },
    () => undefined,
  );
/** Lot TCG11d : la fumée colorée, le départ et l'effet d'arrivée vivent dans les réserves de particules du jeu ; leur module est chargé à la demande avec les pièces. */
let effetsMod: typeof import("./voiture/effetsPieces") | null = null;
if (PIECES_ACTIVES) void import("./voiture/effetsPieces").then((m) => (effetsMod = m), () => undefined);
/** Les pièces que ta voiture porte à l'écran (au Salon : aucune ; au Garage : celle qu'on essaie). */
const piecesVues = (): PiecesEquipees | null => (salon ? null : (piecesEssai ?? piecesCourantes));
const envoyerChoixAuServeur = (): Promise<void> => import("./voiture/synchro").then((m) => m.envoyerChoix(online.profileApi, online.playerId)).then((change) => { if (change) { garage.relire(); relirePieces(); } }).catch(() => undefined);
/** Lot TCG11b : ce que l'arrivée (Du Jour, campagne) prête aux pièces gagnées : relire, équiper puis envoyer (« Essayer »), ouvrir le Garage sur la pièce. */
const hotePieces = PIECES_ACTIVES ? { relire: relirePieces, apres: () => { relirePieces(); garage.relire(); void envoyerChoixAuServeur(); }, voir: (cle: string) => void ouvrirGarage(cle) } : undefined;
/** Lot TCG11c : la voiture se regarde au Garage : matériaux soignés. Pas à l'arrivée : au niveau 1, la reconstruire au passage de la ligne fige l'image (mesuré). */
const voitureSoignee = () => PIECES_ACTIVES && !salon && garageOuvert();
const garage = new VoitureEnJeu({
  pieces: () => (salon ? null : (piecesEssai ?? piecesCourantes)), // lot TCG11b : au Salon, ta voiture n'a pas de pièces (ni plaque : le pseudo n'est jamais montré ; lot PE1 pour la suite)
  pseudo: () => online.name ?? "",
  // Lot TCG11b : au niveau de qualité le plus bas (P1) la traînée est coupée (mesure : README du lot) ; « Réduire les effets » coupe flammes et traînée.
  // Lot TCG11d : « Réduire les effets » atténue les flammes et la traînée, coupe les pétarades et garde les néons ; le niveau de qualité le plus bas raccourcit la traînée (mesure : README du lot).
  effets: () => ({ traine: true, actif: true, attenue: settings.reduire, legere: reconstructeur.palier() === "P1" }),
  choix: () => voitureEssai ?? voitureChoisie(),
  // Le numéro : celui du circuit du jour ; au Salon, celui de la session dans la journée (1 à 144 pour des sessions de 10 minutes).
  numero: () => (salon ? String((salon.session % Math.max(1, Math.round(86_400_000 / salon.sessionMs))) + 1) : daily && daily.number >= 1 ? String(daily.number) : ""),
  // Lot 45 : la peinture à deux couches suit le palier de la scène (2 et 3), que choisissent la règle de qualité et le réglage « Qualité graphique ».
  // Lot TCG11c : au Garage, la voiture ne roule pas : deux couches quel que soit le niveau (les reflets du niveau 1 : `persoEnv.ts`).
  palier: () => (/^P[23]$/.test(reconstructeur.palier()) || voitureSoignee() ? 2 : 1),
  nuit: () => LOOKS[scenePalette].headlights > 0,
  // Lot 51 : une rediffusion regardée peut aussi changer de voiture (celle de la course regardée), son pseudo la suit.
  peutChanger: () => isFrozen() || phase !== "racing" || !!watch,
  adopter: (voiture) => {
    const ancien = carMesh;
    voiture.group.position.copy(ancien.position);
    voiture.group.rotation.copy(ancien.rotation);
    voiture.group.visible = ancien.visible;
    if (nameLabel) voiture.group.add(nameLabel.sprite); // lot 51 : le pseudo reste au-dessus de la voiture regardée quand elle change
    view.scene.remove(ancien);
    view.scene.add(voiture.group);
    carModel = voiture;
    carMesh = voiture.group;
    gameAudio.setVoiture(garage.affichee.id); // lot 55 : le moteur qu'on entend est celui de la voiture qu'on voit
    castShadows(carMesh);
    (view as Partial<TrackScene>).reflets?.(renderer, carMesh); // lot 45 : les reflets ciblés du palier 2 (la voiture et le métal des portiques)
  },
  materiaux2: chargerMateriaux2,
});
let carModel: CarModel = garage.voiture;
let carMesh = carModel.group;
view.scene.add(carMesh);
(view as Partial<TrackScene>).reflets?.(renderer, carMesh);
const castShadows = (group: typeof carMesh) =>
  group.traverse((o) => {
    o.castShadow = true; // la voiture projette son ombre sur la route (qualité ≥ 1)
  });
castShadows(carMesh);
const carShadow = createShadow();
view.scene.add(carShadow);
// Le fantôme de ton meilleur temps : la version simple de ta voiture (translucide, sans livrée, teinte unie, liseré lumineux).
let ghostModel: CarModel = garage.fantome;
let ghostMesh = ghostModel.group;
ghostMesh.visible = false;
view.scene.add(ghostMesh);
// Lot 51 : le fantôme a la voiture de sa course (le modèle, en version simple), pas la tienne : la Sparrow en orange d'une course d'avant. Les autres modèles se chargent à la
// demande (`voiture/fantomes.ts`) ; le fantôme par défaut, lui, est déjà là (`garage.fantome`, la civile).
let fantomeId = CHOIX_DEFAUT.id;
let fantomeVoulu = CHOIX_DEFAUT.id;
const hoteFantome = {
  scene: () => view.scene,
  modele: () => ghostModel,
  defaut: garage.fantome,
  voulu: () => fantomeVoulu,
  poser: (m: CarModel, id: string) => {
    ghostModel = m;
    ghostMesh = m.group;
    fantomeId = id;
  },
};
function voitureDuFantome(c: ChoixVoiture | undefined) {
  fantomeVoulu = c?.id ?? CHOIX_DEFAUT.id;
  if (fantomeVoulu !== fantomeId) void import("./voiture/fantomes").then((f) => f.poserFantome(hoteFantome, fantomeVoulu)).catch(() => undefined); // hors ligne : le fantôme garde son modèle
}
// Fantômes du Salon (lot 26) : plusieurs voitures translucides colorées, avec leur pseudo.
// Lot 55 : au circuit du jour, le champ est créé à la demande par le choix des fantômes (`fantomesJeu.ts`, `installerChamp`) ; au Salon, c'est celui du Salon.
let ghostField: GhostField | null = salonMod && salon ? new salonMod.GhostField() : null;
if (ghostField) view.scene.add(ghostField.group);

// --- Rendu, effets et sons (lot 9) : présentation seule, lecture seule de la simulation --------------------
// `?fx=off` coupe les effets ; `?quality=0|1|2` fige la qualité (sinon : réglage automatique selon la fluidité) ;
// `?shake=0` coupe les secousses de caméra ; `?demo` : le pilote automatique boucle sur le circuit.
const effects = new Effects(view.scene);
effects.enabled = params.get("fx") !== "off";
// Réglages du joueur (lot 29) : qualité, effets, secousses, sensation de vitesse, ombres… `?quality=`, `?fx=off` et `?shake=0` les surpassent (essais).
const settings: GameSettings = loadSettings();
const qualityParam = params.get("quality");
const qualityStart = qualityPlan(qualityParam);
const governor = new QualityGovernor(undefined, undefined, qualityStart.fixed);
governor.level = qualityStart.level;
effects.quality = governor.level;
view.setQuality(niveauScene(), settings.shadows);
// Lot Q1 : un appareil bridé à 30 images/s (économie d'énergie) n'est pas un appareil lent : `@cdj/core/bridage` le détecte, le jeu le dit à l'accueil et dans les Réglages.
const bridage = new DetecteurBridage();
/** Travail de rendu de l'image qui vient d'être dessinée (ms), lu à l'image suivante par le régulateur et le détecteur ; `null` : aucune image dessinée (accueil, pas à pas). */
let travailImage: number | null = null;
effects.particlesOn = settings.particles;
effects.skidMarksOn = settings.skids;
let shakeScale = params.get("shake") === "0" || !settings.shake || settings.reduire ? 0 : 1;
/** Intensité de la sensation de vitesse (champ de vision, lignes, vibration) : 0 à 1,5. */
let feel = SPEED_FEEL_FACTOR[settings.speedFeel];
const demo = params.has("demo");
const tel = createTelemetry();
const gameAudio = new GameAudio(() => syncSoundButton());
// Lot « musique » : la musique commune de la plateforme, branchée en une ligne (le lecteur se charge au premier geste : `docs/plateforme/musique.md`). Pleine aux menus, un peu plus basse en course (0,7 : mesuré, la musique passe juste sous le moteur ; à décider par Nathan) ; le muet de Track la coupe aussi.
const musique = brancherMusique("track", gameStorage);
/** Niveau de la musique pendant une course (1 aux menus, à l'accueil, en pause) : la musique passe sous le moteur et les effets. */
const MUSIQUE_EN_COURSE = 0.7;
/** Le thème du circuit en cours (le Salon en change) ; un scénario d'essai n'en a pas. */
let themeMusique: string | null = salon?.circuit.theme ?? daily?.theme ?? null;
/** La scène de la musique : l'accueil (`menu`), sinon le thème du circuit (`theme:<code>`) ; un morceau est réservé à une scène dans `musique/musiques.json`. */
const syncMusique = () => musique.scene(homeOpen ? "menu" : themeMusique && `theme:${themeMusique}`);
syncMusique();
const wheelDroop: [number, number, number, number] = [0, 0, 0, 0];
const WHEEL_F = [AXLE_FRONT, AXLE_FRONT, -AXLE_REAR, -AXLE_REAR];
const WHEEL_L = [HALF_TRACK, -HALF_TRACK, HALF_TRACK, -HALF_TRACK];
const wheelPose: WheelPose = { forward: 0, steerAngle: 0, braking: false, droop: wheelDroop, dt: 0 };
const ghostPose: WheelPose = { forward: 0, steerAngle: 0, braking: false, droop: [0, 0, 0, 0], dt: 0 };
const hudLines = document.getElementById("lines")!;
const hudFlash = document.getElementById("flash")!;
const hudFall = document.getElementById("fall")!;
let demoClock = 0;
let shake = 0;
let lastKerbBuzz = 0;
let lastGround = 0;
let fovKick = 0;
/** Lot TCG1 : le ralenti de l'arrivée — son âge en secondes (temps réel), `-1` sans ralenti ; `ralentiCap` : le cap de la caméra quand il commence. */
let ralenti = -1;
let ralentiCap = 0;
/** Lot TCG1 : turbo (plaque ou super turbo) à l'image d'avant : un turbo qui commence donne un coup de champ de vision. */
let turboVu = 0;
/** Chute en cours (voile sombre qui monte, caméra qui ne suit plus la voiture vers le bas) et opacité du voile. */
let wasFalling = false;
let fallVeil = 0;
let lastCountdown = 0;
/** Aide « le chrono tourne » déjà montrée pour cette tentative. */
let idleHintShown = false;
let demoReplay: PilotRun | null = null;
let demoTimer = 0;

// Classement : seulement pour le circuit du jour, et si une adresse d'API est configurée (`?api=` ou VITE_API_URL).
// Sans le planning de l'API (hors ligne, serveur muet, version différente) on ne sait pas quel circuit le serveur rejouera : pas de classement.
const online = new Online(track ? track.id : null, daily && !trial && planKnown ? daily.date : null);
// On ne peut classer que le circuit d'aujourd'hui (un jour passé est figé : le serveur refuse).
const submitAllowed = !!daily && daily.day === todayParis && !trial && planKnown && !online.demo;
// Outils de test (`?debug`) : accélérer le temps et jouer une rediffusion à la place du clavier.
const timeScale = params.has("debug") ? Math.max(1, Number(params.get("timescale")) || 1) : 1;
let autoplay: ReplayPlayer | null = null;

const camera = new PerspectiveCamera(65, 1, 0.1, 700);
function resize() {
  renderer.setSize(window.innerWidth, window.innerHeight);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  effects.setViewport(window.innerHeight, camera.fov, renderer.getPixelRatio());
  view.setView(window.innerHeight * renderer.getPixelRatio(), camera.fov);
}
window.addEventListener("resize", resize);
resize();

const $ = (id: string) => document.getElementById(id)!;
const hudSpeed = $("speed");
const hudTimerText = $("timer-texte");
const hudSpeedText = $("speed-texte");
/** Le chrono change à chaque image : on n'écrit dans le DOM que si le texte a changé. Seul le texte de la plaque change (`.plaque__chiffres`, largeur réservée, `contain` : hud.css) : la plaque et son liseré ne sont jamais repeints. */
let timerShown = "";
function setTimerText(text: string) {
  if (text === timerShown) return;
  timerShown = text;
  hudTimerText.textContent = text;
}
/** La vitesse de même : le texte seulement, et seulement s'il change. */
let speedShown = "";
function setSpeedText(text: string) {
  if (text === speedShown) return;
  speedShown = text;
  hudSpeedText.textContent = text;
}
/** La colonne du centre n'a son propre calque que pendant la course (hud.css : `body.en-course`) ; retiré dès que le jeu est gelé, en pause, à l'arrivée ou à l'accueil. */
let enCourse = false;
function syncCalqueHud(live: boolean) {
  if (live === enCourse) return;
  enCourse = live;
  document.body.classList.toggle("en-course", live);
}
const hudSplits = $("splits");
// Lot TCG1 — les sensations de course (sensations.ts) : grand décompte, portiques qui s'allument et éclatent, écart en grand, série, flash coloré, coup de champ de
// vision, flou du super turbo, ralenti de l'arrivée. Présentation seule. `?debug&fx` : le panneau de dosage (à la demande) ; `?fx=off` coupe les effets visibles.
// Le dosage (`fx`) est ici, au premier chargement ; les effets visibles (`sensations`) arrivent par un seul `import()` au démarrage (budget `track.horsThree`) :
// avant leur arrivée, rien ne se voit de plus (l'annonce du décompte reste l'ancienne), rien n'attend.
let sensations: Sensations | undefined;
let fxBase: ReglagesFx = params.get("fx") === "off" ? { ...FX_COUPES } : { ...FX_DEFAUT };
let fx = dosageJoueur(fxBase, settings.reduire);
const etatBord: EtatBord = { x: 0, y: 0, z: 0, auSol: true, intensite: 1, densite: 1, clignote: true };
function doserFx(base: ReglagesFx) {
  fxBase = base;
  fx = dosageJoueur(base, settings.reduire);
  sensations?.doser(base, settings.reduire);
}
void import("./sensations").then((m) => {
  sensations = new m.Sensations(view.scene, hudFlash, hudSplits);
  sensations.doser(fxBase, settings.reduire);
});
const panneauFx = params.has("debug") && params.has("fx") && params.get("fx") !== "off";
if (panneauFx) void import("./sensationsPanneau").then((m) => m.monterPanneauFx($("tune-fx"), doserFx));
/** Le ralenti de l'arrivée : jamais sous les outils de test (`?debug`, sauf avec le panneau), qui enchaînent les arrivées. */
const ralentiPermis = !params.has("debug") || panneauFx;
function finRalenti() {
  if (ralenti < 0) return;
  ralenti = -1;
  document.body.classList.remove("ralenti");
  // L'écran d'arrivée attendait, caché : son action principale reprend le focus (le clavier la retrouve).
  if (!hudFinish.hidden && !hudFinish.contains(document.activeElement)) hudFinish.querySelector<HTMLElement>("button.restart, button")?.focus({ preventScroll: true });
}
// Toute touche ou tout toucher coupe le ralenti (la touche garde son effet : « Recommencer » reste instantané).
for (const type of ["keydown", "pointerdown"]) window.addEventListener(type, finRalenti, { capture: true, passive: true });
/** Arrivée : confettis, fumigènes du portique, la foule (`medaille` : 0 sans médaille, 1 bronze … 4 diamant). */
function feuArrivee(medaille: number) {
  const r = fx;
  // La réserve de particules est un anneau de 420 (fx.ts) : au plus ≈ 360 ici (dosage par défaut), la gerbe de la voiture en dernier (elle ne se fait pas écraser).
  const g = track?.gates[track.gates.length - 1];
  if (g?.kind === "finish") {
    const w = g.halfWidth + 2.2;
    effects.fumigene(g.x - g.fz * w, g.y, g.z + g.fx * w, 0.91, 0.33, 0.18, r.fumigenes); // l'orange de la livrée d'un côté, l'ambre de l'autre
    effects.fumigene(g.x + g.fz * w, g.y, g.z - g.fx * w, 0.95, 0.71, 0.27, r.fumigenes);
    // Le portique crache : un jet de confettis du haut de chaque pilier.
    for (const s of [-1, 1]) effects.confetti(g.x - s * g.fz * (w - 1.5), g.y, g.z + s * g.fx * (w - 1.5), r.confettis * 0.25, 6, true);
  }
  effects.confetti(car.x, car.y, car.z, r.confettis * 0.5, 0.5, true, car.vx * 0.6, car.vz * 0.6); // une gerbe qui accompagne la voiture (vue de la caméra basse du ralenti)
  // Lot TCG11d : l'effet d'arrivée choisi au Garage (confettis aux couleurs de la voiture, feu d'artifice, éclair), à la ligne, avec le klaxon ; seulement pour toi (jamais au Salon).
  const choisi = salon ? null : piecesCourantes?.arrivee;
  if (choisi && choisi !== "classique") effetsMod?.arrivee(effects, choisi, car, garage.couleurVoiture, 0.6);
  gameAudio.play("foule", medaille);
}
const hudBanner = $("banner");
const hudFinish = $("finish");
/** L'écran d'arrivée du circuit du jour : posé sur la scène (lot I4b), l'étiquette Track (arriveeUi.ts). */
const arrivee: Arrivee = creerArrivee(hudFinish);
const hudBoard = $("board");
const hudIntro = $("intro");
const hudAide = $("aide");
const rangBtn = $("rang") as HTMLButtonElement;
/** Classement en course : un panneau compact, replié ou déplié (réglage `board`). Le Salon y écrit aussi. */
const boardPanel = mountBoardPanel(hudBoard, (folded) => applySettings({ board: !folded }));
const hudArchive = $("archive");
let splash: HTMLElement | null = document.getElementById("splash");

// Titre du circuit (#meta : une petite plaque sous le chronomètre) et objectif de médaille (#medals : en haut à droite) — surimpressions de course, lot I4.
/** Les messages qui accompagnent le titre : essai, hors ligne, démonstration (clés du catalogue). */
function metaNotices(): string[] {
  if (!daily) return [];
  const notices: string[] = [];
  if (trial) notices.push(trialVariant !== null ? t(forcedTheme ? "course.notice.essaiVarianteTheme" : "course.notice.essaiVariante", { variante: trialVariant }) : t("course.notice.essaiTheme"));
  else if (!planKnown && !demoApiMode) notices.push(t("course.notice.horsLigne"));
  if (demoApiMode) notices.push(t("course.notice.demo"));
  if (seedParam !== null && seedDay === null && !addressNotice) notices.push(t("course.notice.dateInvalide"));
  return notices;
}

/** Le titre de la plaque `#meta` : « Circuit n° 8 · mar. 20 oct. · Canyon (hors ligne, non classé) » ; les scénarios d'essai ont leur nom. */
function renderHudTitle() {
  if (salon) return; // le Salon écrit son propre titre (salonMode.ts)
  const meta = $("meta");
  let text = "";
  if (daily) {
    const notices = metaNotices();
    const base = daily.number >= 1 ? t("course.meta.jour", { numero: fNumero(daily.number), date: fDateCourte(daily.day), theme: nomTheme(daily.theme) }) : t("course.meta.sansNumero", { date: fDateCourte(daily.day), theme: nomTheme(daily.theme) });
    text = notices.length ? `${base} (${notices.join(", ")})` : base;
  } else if (campagne) {
    text = t("campagne.meta", { circuit: campagne.nom, theme: nomTheme(campagne.theme) });
  } else if (track) {
    text = scenario === "figure" ? t("course.scenario.figure", { nom: scenarios!.figureLabel(figureName, t) }) : t(`course.scenario.${scenario === "bas-cotes" ? "basCotes" : scenario}`);
  }
  const notice = salonNotice || (addressNotice ? t(addressNotice) : "");
  if (notice) text += ` · ${notice}`;
  if (meta.textContent !== text) meta.textContent = text;
  renderObjective();
}

/** L'objectif de médaille : la première médaille que tu n'as pas encore (la plus haute si tu les as toutes : l'auteur reste à battre). */
const MEDAL_ORDER = ["bronze", "silver", "gold", "author"] as const;
function renderObjective() {
  const box = $("medals");
  if (!daily || salon) return;
  const mine = best ? (best.medal ?? medalFor(best.ms, daily.medals)) : null;
  const target = mine === null ? "bronze" : mine === "author" ? "author" : MEDAL_ORDER[MEDAL_ORDER.indexOf(mine) + 1]!;
  const type = typeDeMedaille(target);
  const name = nomMedaille(traducteurDuSocle(), type);
  const time = fTemps(daily.medals[target]);
  const key = `${target}|${time}|${langueCourante()}`;
  if (box.dataset.key === key) return;
  box.dataset.key = key;
  // Charte rév. 7 : pastille et seuil, sans le mot « Objectif » ; le nom de la médaille est dans le libellé pour les lecteurs d'écran.
  const legend = makeEl("span", "objectif__legende");
  legend.append(Object.assign(makeEl("span", `pastille pastille--${type}`), { ariaHidden: "true" }));
  box.replaceChildren(legend, makeEl("span", "objectif__valeur", time));
  box.setAttribute("aria-label", t("course.objectif.aria", { medaille: name, temps: time }));
}

// --- Surimpressions compactes (charte rév. 7, § 9) ---------------------------------------------------------------------------------------------------------
// Pause, dernier point de contrôle et recommencer en haut à gauche (les deux derniers sur appareil tactile seulement : le clavier a ses touches) ; la barre du bas n'existe plus.
(function mountMenuActions() {
  const menu = $("menu");
  const bouton = (id: string, icon: SVGSVGElement, cle: string, onClick: () => void, tactile = true) => {
    const b = makeEl("button", tactile ? "plaque plaque--bouton plaque--action" : "plaque plaque--bouton");
    b.type = "button";
    b.id = id;
    b.setAttribute("data-t-aria-label", cle);
    b.append(icon);
    b.addEventListener("click", () => {
      b.blur();
      onClick();
    });
    menu.append(b);
  };
  bouton("btn-respawn", icone("drapeau", { taille: 20 }), "tactile.pointDeControle", () => {
    if (!watch && !paused) controls.requestRespawn();
  });
  bouton("btn-restart", iconeTrack("recommencer", 20), "tactile.depart", () => {
    if (!watch) controls.requestRestart();
  });
  // Lot I7 : la caméra (celle de la touche C et de la pause, même fonction) et le plein écran restent en vue, à droite de la pause.
  bouton("btn-camera", icone("camera", { taille: 20 }), "course.camera.proche", () => cycleCamera(), false);
  $("btn-camera").removeAttribute("data-t-aria-label"); // son nom lu porte la caméra courante : `syncCameraButton`
  menu.append(boutonPleinEcran({ t, id: "btn-fullscreen", classe: ["plaque", "plaque--bouton"], avantAide: () => setPaused(true), orientation: "paysage" })); // lot 53 : sur iPhone il ouvre l'aide : la course se met en pause
  appliquerTextes(menu);
})();
onLangue(majPleinEcran);

// Lot G1 (charte rév. 12) : le fantôme reste en vue en partie. Un bouton de 44 px **en tête du groupe de droite, devant l'objectif de médaille** (la rangée de gauche est pleine) :
// il passe au fantôme suivant comme la touche G et la pause (Aucun compris) ; son nom lu (« Fantôme : ton record ») suit le choix (`syncGhostButton`). La caméra, quand elle n'a
// plus de place à gauche, se range devant lui (`syncCameraButton` : `prepend`).
const ghostBtn = boutonFantome({ id: "btn-ghost", classe: ["plaque", "plaque--bouton"], onClick: () => ghostAction() });
$("hud-droite").prepend(ghostBtn);
let ghostShown = "";
function syncGhostButton() {
  const key = `${salon ? salon.ghostMode : `${ghostTag.mode}|${ghostTag.name ?? ""}|${ghostTag.custom ?? ""}`}|${langueCourante()}|${campagneCtl ? settings.fantomesCampagne : ""}`;
  if (key === ghostShown) return;
  ghostShown = key;
  if (campagneCtl) {
    ghostBtn.setAttribute("aria-label", t(settings.fantomesCampagne ? "campagne.fantomes.oui" : "campagne.fantomes.non"));
    return ghostBtn.setAttribute("aria-pressed", String(settings.fantomesCampagne));
  }
  ghostBtn.setAttribute("aria-label", t("fantome.bouton", { nom: salon ? t(`salon.fantomes.${salon.ghostMode}`) : ghostText(ghostTag) }));
  fantomes?.bouton(ghostBtn, ghostTag); // lot 55 : le mode en badge sur le bouton (le dessin et le code sont à la demande)
}

/**
 * Le bouton caméra (lot I7) : son nom lu suit la caméra courante (touche C, pause, réglages, démo : une seule vérité, `cameraIndex`) ; il tient dans la rangée du haut à gauche
 * tant que celle-ci laisse la place à la bande du centre (`BANDE_MAX_PX`), sinon il passe en tête du groupe de droite. Appelé à chaque image : ne touche au DOM que si la clé change.
 */
const BANDE_MAX_PX = 300;
const cameraBtn = $("btn-camera");
let cameraShown = "";
function syncCameraButton() {
  const rangee = 1 + (document.body.classList.contains("touch") ? 2 : 0) + (pleinEcranBoutonVisible() ? 1 : 0) + 1; // pause, [point de contrôle, recommencer], caméra, [plein écran]
  const dansLaRangee = 10 + rangee * 44 + (rangee - 1) * 6 <= innerWidth / 2 - BANDE_MAX_PX / 2 - 6;
  const key = `${cameraIndex}|${langueCourante()}|${dansLaRangee}`;
  if (key === cameraShown) return;
  cameraShown = key;
  cameraBtn.setAttribute("aria-label", t(`course.camera.${CAMERAS[cameraIndex]!.name}`));
  if (dansLaRangee) $("menu").insertBefore(cameraBtn, $("btn-fullscreen"));
  else $("hud-droite").prepend(cameraBtn);
}

/** Ta place dans le classement du jour (la dernière lue) : la pastille « 14e ˅ » du haut à droite l'affiche ; le Salon donne celle de la session (`salon.myRank`). */
let dayRank: number | null = null;
let rangShown = "";
function syncRang() {
  const rank = salon ? (salon.myRank?.rank ?? null) : dayRank;
  const key = `${rank}|${boardPanel.folded()}|${langueCourante()}|${hudBoard.hidden}`;
  if (key === rangShown) return;
  rangShown = key;
  const text = rank === null ? "" : fRang(rank);
  rangBtn.hidden = !text || hudBoard.hidden;
  rangBtn.setAttribute("aria-expanded", String(!boardPanel.folded()));
  rangBtn.setAttribute("aria-label", t(salon ? "course.rang.salon.aria" : "course.rang.aria", { rang: text }));
  const chevron = icone("chevron", { taille: 12 });
  chevron.classList.add("rang__chevron");
  rangBtn.replaceChildren(makeEl("span", "rang__rang", text), chevron);
}
rangBtn.addEventListener("click", () => {
  rangBtn.blur();
  setBoardVisible(boardPanel.folded());
});

/** Une ligne d'aide sous la bande, puis elle disparaît (au premier appui sur le gaz, ou après quelques secondes). */
let aideTimer = 0;
/** Le temps de l'image où l'aide apparaît ne compte pas (en pas à pas, une image porte tout le décompte). */
let aideFraiche = false;
function showAide(text: string, seconds: number) {
  hudAide.textContent = text;
  aideTimer = seconds;
  aideFraiche = true;
}
const clearAide = () => {
  aideTimer = 0;
  if (hudAide.textContent) hudAide.textContent = "";
};
/** Le titre du circuit et le fantôme ne s'affichent qu'au départ (décompte, puis une seconde et demie) : la plaque `#intro`. */
let introShown = false;
function syncIntro() {
  const on = !watch && !!race && (phase === "countdown" || (phase === "racing" && raceElapsedMs(race) < 1500));
  if (on === introShown) return;
  introShown = on;
  hudIntro.classList.toggle("on", on);
}

if (salon) {
  $("meta").textContent = salon.title();
  onLangue(() => ($("meta").textContent = salon!.title()));
  salon.dom = { countdown: $("medals"), finale: $("finale"), board: boardPanel, podium: $("podium") };
}
function updateInfo() {
  // La ligne d'aide minuscule des lots précédents est remplacée par « Comment jouer » (bouton en bas à gauche, page d'aide, pause).
  // Seul le spectateur (lot 27b) garde un rappel de ses touches : elles ne sont nulle part ailleurs.
  $("info").textContent = watch ? t("revoir.touches") : "";
}

// --- État de la partie ----------------------------------------------------------------------
type Phase = "countdown" | "racing" | "finished";
/** Lot 52 : le décompte a commencé de compter (le mode de direction est chargé) : `touchPad.begin()` a été appelé pour cette course. */
let touchBegun = false;

// Commandes tactiles : appareil tactile (`pointer: coarse`) ou `?touch=1`. Mêmes axes que le clavier et la manette.
const touchMode = wantsTouch(params, matchMedia("(pointer: coarse)").matches);
const touchPad = touchMode ? new TouchPad(loadTouchSettings()) : null;
// `?steer=boutons|glissiere|volant|gyro` force le mode de direction (essais et diagnostic ; `glisser` : l'ancien nom de la glissière) ; `?zones=1` dessine les zones actives.
const STEER_PARAMS: Record<string, SteerMode> = { boutons: "buttons", glissiere: "slider", glisser: "slider", volant: "wheel", gyro: "gyro" };
const steerParam = STEER_PARAMS[params.get("steer") ?? ""];
if (touchPad && steerParam) touchPad.settings.steerMode = steerParam;
const controls = new Controls(window, touchPad);
if (touchMode) document.body.classList.add("touch");
let paused = false;
// --- Revoir le meilleur tour (lot 27b) ---------------------------------------------------------------------------------------
// Le spectateur rejoue une rediffusion avec le même code que le fantôme et que le serveur : la voiture « du joueur » est celle du tour
// regardé, poussée par les commandes enregistrées (`autoplay`). Rien n'est envoyé au serveur ni enregistré ; `packages/sim` n'a pas bougé.
interface WatchState {
  entry: WatchEntry;
  replay: ReturnType<typeof decodeReplay>;
  /** Nombre de pas de la rediffusion (le dernier est celui de l'arrivée). */
  total: number;
  speed: WatchSpeed;
  paused: boolean;
}
let watch: WatchState | null = null;
/** Salon : aucun temps dans la session pour l'instant, la lecture commence dès qu'il y en a un. */
let watchWait = false;
let watchUi: WatchUi | null = null;
let nameLabel: NameLabel | null = null;
/** Caméra libre (autour de la voiture) : lacet, hauteur et distance, réglés au doigt ou à la souris. */
let freeCam = false;
const orbit = { yaw: 0, pitch: 0.4, dist: 12 };
/** Position de la barre de progression à rejouer à la prochaine image (déplacée à la souris : au plus un rejeu par image). */
let pendingSeek: number | null = null;
// En spectateur (lot 27b), pas de commandes de conduite : aucune zone tactile, donc aucune frontière entre zones à éviter ; elles sont
// montées si l'on repart courir (ou si la rediffusion est introuvable).
let touchUi: ReturnType<typeof mountTouchUi> | null = null;
function mountDrivingTouch() {
  if (touchUi || !touchPad) return;
  touchUi = mountTouchUi(touchPad, { showZones: params.get("zones") === "1", notice: (texte) => showAide(texte, 6), alerte: (texte) => showBanner(texte, 4, true) });
  touchUi.setPaused(paused);
}
if (!watchWanted) mountDrivingTouch();
// Outil de test (`?debug`) : « pas à pas ». La simulation n'avance plus avec l'horloge mais d'un nombre exact de pas
// à chaque `__cdj.advance(n)` ; les commandes sont lues comme d'habitude (clavier, doigts…). Un test ne dépend ainsi
// plus de la vitesse de la machine.
let manual = false;
let manualTicks = 0;
let manualWaiters: (() => void)[] = [];
/** Dernière commande appliquée à la simulation (outil de test : `__cdj.input`). */
let lastInput: CarInput = { steer: 0, throttle: 0, brake: 0, respawn: 0 };
let lastImpactAt = -1e9;
/** Dernière réception (force de chute et qualité d'alignement, ∈ [0, 1]) : outil de test `__cdj.air`. */
let lastLanding = { strength: 0, quality: 1 };
let lastImpactSoundAt = -1e9;

function setPaused(value: boolean) {
  if (watch) {
    watch.paused = value; // la pause du spectateur : pas de fenêtre, la barre de lecture reste là
    return;
  }
  if (value && (phase === "finished" || homeOpen || settingsPanel?.isOpen() || howto.isOpen())) return;
  paused = value;
  if (paused) touchPad?.releaseAll(); // les doigts posés (le volant, une flèche) ne restent pas « posés » sous la fenêtre de pause, où ils se lèveraient sans que le jeu le sache
  document.body.classList.toggle("paused", paused);
  touchUi?.setPaused(paused);
  if (!paused) showPauseConfirm(false);
  else renderPause();
}

/** Le contenu vivant du dialogue de pause : le circuit, ton record, le fantôme et le son (le reste est du HTML fixe, traduit par `data-t`). */
function renderPause() {
  const info = $("pause-info");
  const circuitJour = daily ? (daily.number >= 1 ? t("pause.info.circuit", { numero: fNumero(daily.number), theme: nomTheme(daily.theme) }) : t("pause.info.circuitSansNumero", { theme: nomTheme(daily.theme) })) : $("meta").textContent ?? "";
  // Lot TM2 : la mécanique à l'honneur du jour (« obstacles ») à la suite du circuit.
  // Un jour qui n'a pas trouvé son circuit avec la mécanique (le repli, qui reprend la v25 : `attempt` au-delà de `TENTATIVES_26`) ne l'annonce pas.
  const mecaniqueDuCircuit = daily ? mecaniqueAnnoncee(daily.day, daily.attempt, !!daily.forcedTheme) : null;
  const circuit = mecaniqueDuCircuit ? `${circuitJour} · ${t(`mecanique.${mecaniqueDuCircuit}`)}` : circuitJour;
  const record = best && !salon ? makeEl("span", "", `${t("pause.info.record")} `) : null;
  if (record) record.append(makeEl("b", "", fTemps(best!.ms)));
  info.replaceChildren(makeEl("span", "", circuit), ...(record ? [record] : []));
  const ghostBtn = $("pause-ghost");
  ghostBtn.textContent = t("pause.fantome", { nom: ghostText(ghostTag) });
  ghostBtn.hidden = !track || !!campagneCtl; // la campagne a son propre bouton dans la pause
  syncSoundButton();
}
let best: BestRun | null = track && !salon && !tutorielMod ? loadBest(track.id) : null; // le tutoriel n'a jamais de record
// Fantôme affiché : son record par défaut (`G` pour passer au premier, au joueur devant, ou à aucun).
let ghostMode: GhostMode = params.get("ghost") === "off" || settings.ghost === "none" ? "off" : "mine";
let ghostSource: BestRun | null = ghostMode === "mine" ? best : null;
/** Le fantôme choisi, sans texte : le nom s'écrit à l'affichage, dans la langue courante (`ghostText`). */
type GhostTag = { mode: GhostMode; name?: string; custom?: string; n?: number };
let ghostTag: GhostTag = { mode: "mine" };
const ghostText = (g: GhostTag): string => g.custom ?? (g.mode === "mine" ? t("course.fantome.tonRecord") : g.mode === "off" ? t("course.fantome.aucun") : t(g.mode === "first" ? "course.fantome.premier" : "course.fantome.devantToi", { nom: g.name ?? "" }));
let ghostBusy = false;
let session: RunSession | null = track ? new RunSession(track, ghostSource, carParams) : null;
voitureDuFantome(session?.ghost && ghostSource ? ghostSource.voiture : undefined); // lot 51 : le fantôme de ton record a la voiture de ce record (la Sparrow en orange d'un record d'avant)
// Vrai si cette tentative a roulé, ne serait-ce qu'un instant, avec des réglages modifiés : ni record, ni classement.
let tunedRun = !isDefaultParams(carParams);
// Le fantôme qui roule vraiment dans cette tentative, et celui choisi en cours de course (effectif au prochain départ).
type GhostLabel = { tag: GhostTag; ms: number | null };
let activeGhost: GhostLabel | null = session?.ghost && ghostSource ? { tag: ghostTag, ms: ghostSource.ms } : null;
let pendingGhost: GhostLabel | null = null;
let race: RaceState | null = session ? session.race : null;
let car: CarState = race ? race.car : createCar();
let previous: CarState = session ? session.previous : createCar();
copyCar(car, previous); // sinon la voiture s'afficherait à l'origine pendant le décompte
updateInfo();
renderHudTitle();
let phase: Phase = track ? "countdown" : "racing";
let countdown = COUNTDOWN_S;
let bannerTimer = 0;
let accumulator = 0;
let pendingRespawn = false;
let shownSplits = 0;
let lastRespawns = 0;
// Lot TM2 : les obstacles animés. Leur rendu (`scene/obstaclesJeu.ts`) est chargé à la demande, seulement pour un circuit qui en porte ; la simulation (arrêt net, `race.hits`) n'attend pas lui.
let lastHits = 0;
let obstaclesVue: import("./scene/obstaclesJeu").ObstaclesVue | null = null;
let obstaclesPour: Track | null = null;
let obstaclesDemandes: Track | null = null;
const obstaclesSignaux = new Map<number, number>();
let obstaclesFeuAt = 0;

// --- Écrans : accueil, réglages, aide, pause (lot 29) --------------------------------------------------------------------------
// Tout ce qui suit est de la présentation : rien ici ne touche à la simulation (les mêmes commandes, les mêmes rediffusions).
let settingsPanel: ReturnType<typeof mountSettings> | null = null;
/** Lot TCG3 : « Essayer le tutoriel » (« Comment jouer ») et « Rejouer le tutoriel » (Réglages) ouvrent `?tutoriel` ; ni dans le Salon ni en spectateur. */
const ouvrirTutoriel = !salon && !watchWanted ? () => location.assign(tutorielHref(location.search)) : undefined;
const howto = mountHowto(document.body, touchMode ? "touch" : "keyboard", { onSeen: () => markHowtoSeen(), essayerTutoriel: ouvrirTutoriel });
/** L'aide s'ouvre d'elle-même à la première visite ; pas pour les liens de test (`?debug`, sauf `?howto=1`). */
const autoHowto = !tutorielMod && !howtoSeen() && (!params.has("debug") || params.get("howto") === "1"); // lot PDJ1 : le tutoriel d'un joueur nouveau tient lieu d'aide : « Comment jouer » ne s'ouvre pas par-dessus
const needsHowto = () => autoHowto && !howtoSeen();

/** Applique un changement de réglage tout de suite (qualité, effets, secousses, sensation de vitesse, ombres, classement…), puis le mémorise. */
function applySettings(patch: Partial<GameSettings> = {}) {
  // Lot 45 : un autre choix de « Qualité graphique » s'applique à la prochaine occasion hors course (`suivreQualite`) ; l'adresse (`?palier=`) l'emporte.
  if (patch.graphismes && patch.graphismes !== settings.graphismes && !sceneVoulue) graphismesEnAttente = true;
  Object.assign(settings, patch);
  saveSettings(settings);
  const plan = qualityPlan(qualityParam);
  governor.locked = plan.fixed;
  if (plan.fixed) governor.level = plan.level; // `?quality=` (essais) ; sinon la fluidité décide seule
  effects.quality = governor.level;
  syncSceneQuality();
  effects.particlesOn = settings.particles;
  effects.skidMarksOn = settings.skids;
  shakeScale = params.get("shake") === "0" || !settings.shake || settings.reduire ? 0 : 1;
  doserFx(fxBase);
  feel = SPEED_FEEL_FACTOR[settings.speedFeel];
  document.body.classList.toggle("no-splits", !settings.splits);
  syncBoardFold();
  if ("ghost" in patch) applyGhostSetting();
  settingsPanel?.sync();
}

/**
 * Lot Q1 : **le choix du joueur fait foi.** Avec « Économie », « Équilibrée » ou « Maximale », le régulateur ne touche plus à la scène (décor, ombres, halos : niveau 2
 * du palier choisi) ; il n'allège que les particules (`effects.quality`). Il ne décide de la scène qu'en « Auto » — et pour les essais `?quality=`, qui la figent.
 */
function niveauScene(): Quality {
  return niveauDeScene(settings.graphismes, governor.level, qualityStart.fixed);
}

/** Qualité de la scène : celle du jeu, sauf derrière l'accueil, où elle ne dépasse pas « moyenne » (« basse » sur appareil tactile : la batterie d'abord) — **sauf en « Maximale »** (lot Q1 : la cadence réduite de l'accueil, 20 images/s, suffit à économiser). */
function syncSceneQuality() {
  // Lot 45 : pendant la mesure de la règle de qualité, la scène de l'accueil est celle de la course (on mesure ce que l'appareil aura à dessiner).
  const niveau = niveauScene();
  view.setQuality(homeOpen && !mesureEnCours() ? niveauALAccueil(niveau, settings.graphismes, touchMode, qualityStart.fixed) : niveau, settings.shadows);
}

function setCameraByName(name: string) {
  cameraIndex = cameraIndexOf(name);
  snapCamera = true;
  try {
    gameStorage().setItem("cdj:camera", CAMERAS[cameraIndex]!.name);
  } catch {
    /* tant pis */
  }
}

settingsPanel = mountSettings(document.body, {
  settings,
  apply: applySettings,
  audio: () => gameAudio.settings,
  setAudio: (a) => gameAudio.setSettings(a),
  musique: () => musique.lecteur(),
  camera: () => CAMERAS[cameraIndex]!.name,
  setCamera: setCameraByName,
  touch: touchPad ? { pad: touchPad, changed: () => touchUi?.refresh() } : null,
  graphismes: () => ({ bride: bridage.bride, enAttente: graphismesEnAttente, niveau: ({ P1: 1, P2: 2, P3: 3 } as Record<string, NiveauQualite>)[reconstructeur.palier()] ?? null, trop: !!memoireQualite?.trop }),
  openHowto: () => howto.open(),
  rejouerTutoriel: ouvrirTutoriel,
});
// Lot TCG3 : le tutoriel d'arrivée — ses consignes, posées sur la course (le module est déjà chargé : `tutorielMod`). Rien n'est classé ni enregistré ;
// seul le réglage gardé `tutoriel` (fini ou passé) est écrit, pour ne pas le relancer au lancement.
function tutorielFait(): void {
  if (settings.tutoriel) return;
  settings.tutoriel = true;
  saveSettings(settings);
}
const tuto = tutorielMod
  ? tutorielMod.monterTutoriel({
      el: makeEl,
      t,
      onLangue,
      langue: langueCourante,
      commandes,
      icone: (nom) => icone(nom),
      tactile: touchMode,
      ding: () => gameAudio.play("ding"),
      passer: () => {
        tutorielFait();
        location.assign(homeHref(location.search)); // « Passer le tutoriel » : l'accueil de Track (dans le build CrazyGames : son menu, plus tard)
      },
      actif: () => !isFrozen() && phase !== "finished",
    })
  : null;
// Lot TCG4 : la campagne — son écran, les fantômes des médailles, la liste des cibles, son arrivée (le module est déjà chargé : `campagneMod`).
if (campagne && campagneMod) {
  campagneCtl = campagneMod.monterCampagne(
    {
      el: elDuSocle,
      t,
      onLangue,
      creerCadre,
      fTemps,
      fEcart,
      // Lot PCG2 : le classement des circuits de la campagne passe par `online` (sans serveur ni démonstration, la course reste locale) ; le module en tire ce qu'il lui faut.
      online,
      langue: { fRang, fNombre, erreur: messageErreur, ajouterTextes, traducteur: traducteurDuSocle },
      nomTheme,
      nomMedaille: (m) => nomMedaille(traducteurDuSocle(), typeDeMedaille(m)),
      stockage: gameStorage(),
      toutOuvert: campagneOuverte,
      aller: (place, carte) => location.assign(campagneHref(location.search, place, carte)),
      son: () => gameAudio.play("depasse"),
      fantomesVoulus: () => settings.fantomesCampagne,
      basculerFantomes: () => applySettings({ fantomesCampagne: !settings.fantomesCampagne }),
      pieces: hotePieces,
      cibles: $("medals"),
      actionsPause: $("pause-sound").parentElement,
      avant: $("pause-sound"),
      outils: { pose: () => new CarPose(), modele: (c) => construireFantome(PLAN_CIVILE, c) },
    },
    campagne,
  );
  view.scene.add(campagneCtl.fantomes);
  campagneCtl.depart(best?.ms ?? null);
}
// Lot 49 : la page des nouvelles figures (`?scenario=figures`), posée sur le tour des figures ; ouverte au chargement, le jeu est gelé tant qu'elle l'est.
const pageFigures = (scenario === "figures" || scenario === "sauts" || scenario === "blocs") && scenarios ? scenarios.pageFigures({ el: elDuSocle, creerCadre, t, onLangue }, location.search, scenario) : null;
// Lot 41 : le Garage, chargé à la demande (`import()` : son code, sa feuille, ses textes) ; ouvert depuis l'accueil, la pause ou l'arrivée.
let garageUi: GarageUi | null = null;
/** Les outils du jeu prêtés au Garage et au menu (lot TCG5), et ce qu'ils montrent : la voiture, la caméra, la toile, la scène. */
const outilsJeu = { el: elDuSocle, creerCadre, t, onLangue, ajouterTextes, icone: iconeDeTraces, moteur: sharedRenderer, liberer: releaseThumbnailRenderer, fTemps, online };
const plateau = { voiture: garage, camera, toile: renderer.domElement };
const garageOuvert = () => !!garageUi?.estOuvert();
/** Lot TCG11b : le klaxon de ta voiture, à ton arrivée seulement (jamais au Salon ni en revoyant un autre ; le volume du jeu s'applique ; `muteAudio` de CrazyGames coupe la sortie). */
const klaxonDArrivee = () => void (piecesCourantes && !salon && import("./voiture/klaxon").then((m) => m.jouerKlaxon(piecesCourantes!.klaxon, gameAudio.settings.volume * gameAudio.settings.effects)));
async function ouvrirGarage(voir?: string) {
  try {
    garageUi ??= (await import("./garage")).monterGarage({
      outils: outilsJeu,
      ...plateau,
      demo: online.demo,
      // Lot 51 : le choix de voiture du serveur arrive avec les déblocages ; l'appareil s'y recale avant que le Garage ne relise sa voiture.
      statut: () => {
        const p = online.profileApi?.garage?.(online.playerId);
        return p
          ? p.then(async (r) => {
              if (r.ok && r.data.choix !== undefined) await synchroVoiture(r.data.choix);
              return r;
            })
          : null;
      },
      envoyer: () => void envoyerChoixAuServeur(),
      piecesChangees: relirePieces,
      essayerPieces: (p) => { piecesEssai = p; }, // lot TCG11b : une pièce équipée au Garage
      arriveeEssai: (id) => effetsMod?.arrivee(effects, id, car, garage.couleurVoiture), // lot TCG11d : l'effet d'arrivée choisi joue une fois sur la voiture du Garage
      pieces: PIECES_ACTIVES,
      volume: () => gameAudio.settings.volume * gameAudio.settings.effects,
      ferme: () => homeUi.refresh(),
    });
    garageUi.ouvrir(voir);
  } catch {
    /* hors ligne, morceau introuvable : le jeu continue sans Garage */
  }
}
function openSettings(tab?: SettingsTab) {
  showPauseConfirm(false);
  settingsPanel!.open(tab);
}

// Pause (allégée) : Reprendre, Recommencer, Dernier point de contrôle, Fantôme, Son, Réglages, Comment jouer, Plein écran, Accueil (avec confirmation si une course est en cours). La caméra est un bouton de la partie (et la touche C) ; le Garage et les archives sont à l'accueil.
function showPauseConfirm(show: boolean) {
  $("pause-menu").hidden = show;
  $("pause-confirm").hidden = !show;
}
$("pause-resume").addEventListener("click", () => setPaused(false));
// Lot I6 : la pause est un dialogue : le focus va sur « Reprendre » à l'ouverture et revient à la partie à la fermeture (`suivreDialogue`).
suivreDialogue($("pause"), { ouvert: () => paused, observer: [document.body], focusInitial: () => $("pause-resume") });
$("pause-restart").addEventListener("click", () => controls.requestRestart());
$("btn-pause").addEventListener("click", () => {
  ($("btn-pause") as HTMLButtonElement).blur();
  setPaused(!paused);
});
$("pause-ghost").addEventListener("click", () => {
  ghostAction();
  setTimeout(renderPause, 300); // le fantôme choisi s'écrit quand la réponse du serveur arrive
});
$("pause-sound").addEventListener("click", () => gameAudio.mute());
// Lot I7 : le plein écran de la pause est le bouton du socle, en texte (même logique que celui du HUD et de l'accueil).
$("pause-fullscreen").replaceWith(boutonPleinEcran({ t, id: "pause-fullscreen", classe: ["dj-bouton", "dj-bouton--secondaire"], texte: true, orientation: "paysage" }));
$("pause-respawn").addEventListener("click", () => {
  setPaused(false);
  controls.requestRespawn();
});
$("pause-settings").addEventListener("click", () => openSettings());
$("pause-howto").addEventListener("click", () => howto.open());
$("pause-home").addEventListener("click", () => goHome());
$("pause-retours").addEventListener("click", ouvrirRetours);
$("pause-stay").addEventListener("click", () => showPauseConfirm(false));
$("pause-leave").addEventListener("click", () => leaveToHome());
$("helpchip").addEventListener("click", () => howto.open());

/** Une course est en cours (décompte passé, arrivée pas franchie) : quitter la fait perdre ce tour. */
const raceInProgress = () => !watch && phase === "racing" && !!race && race.finishMs < 0;

/** « Accueil » (barre du haut, pause) : avec confirmation si une course est en cours. */
function goHome() {
  if (raceInProgress()) {
    setPaused(true);
    showPauseConfirm(true);
    return;
  }
  leaveToHome();
}

/** Revient à l'accueil : sur place pour le circuit du jour (rien à recharger), par la page sinon (Salon, archive, scénario, rediffusion). */
function leaveToHome() {
  if (!homeAllowed) {
    location.assign(homeHref(location.search));
    return;
  }
  settingsPanel?.close();
  howto.close();
  closeArchive();
  showPauseConfirm(false);
  startAttempt(); // la voiture revient au départ, le décompte attendra le bouton « Circuit du jour »
  homeOpen = true;
  sceneDe("stade");
  syncMusique();
  garage.relire(); // le choix de voiture (Garage) est relu à l'accueil
  relirePieces();
  syncSceneQuality();
  homeUi.open();
  void syncProfile(); // un temps battu sur un autre appareil apparaît ici
}

function playDaily() {
  homeOpen = false;
  sceneDe(daily?.palette);
  syncMusique();
  syncSceneQuality();
  homeUi.close();
  startAttempt();
  snapCamera = true;
  // Première fois : « Comment jouer » s'ouvre **dans le jeu**, sur la scène, le jeu gelé dessous ; « C'est parti » la ferme et le décompte démarre (charte rév. 7, § 9).
  if (needsHowto()) howto.open();
}

/** Le Salon est une autre page : l'aide s'y ouvre d'elle-même au chargement (même règle que pour un lien direct), pas ici sur l'accueil. */
function playSalon() {
  location.assign(modeHref(location.search, true));
}

/** Classement du jour (accueil, coin de la course) : en démonstration, « aujourd'hui » est vide, on montre alors la veille (figée). */
async function fetchBoard(limit: number) {
  const r = await online.leaderboard(limit);
  if (online.demo && r.ok && r.data.participants === 0 && online.api) {
    const yesterday = await online.api.leaderboard(formatDay(todayParis - 1), online.playerId, limit);
    if (yesterday.ok) return yesterday;
  }
  return r;
}
const homeLeaderboard = (limit: number) => fetchBoard(limit);
const noBoardReason = apiBase() === null ? "sans_serveur" : "hors_ligne";

const hoteAccueil: HomeHost = {
  daily: {
    get number() {
      return daily?.number ?? 0;
    },
    get date() {
      return daily?.date ?? "";
    },
    get theme() {
      return daily?.theme ?? "stade"; // sans circuit du jour (Salon, essai, rediffusion) l'accueil ne s'ouvre jamais : ses textes sont seulement montés
    },
    get mecanique() {
      return daily ? mecaniqueAnnoncee(daily.day, daily.attempt, !!daily.forcedTheme) : null; // lot TM2 : la mécanique à l'honneur ; lot TM3 : la même règle que la pause (rien un jour de repli)
    },
    get medals() {
      return daily!.medals;
    },
  },
  best: () => (best ? { ms: best.ms, medal: best.medal ?? (daily ? medalFor(best.ms, daily.medals) : null) } : null),
  leaderboard: online.enabled ? homeLeaderboard : null,
  noBoardReason,
  // Compte à rebours jusqu'à minuit de Paris : seulement pour le vrai « aujourd'hui » (pas en démonstration ni avec `?today=`).
  msUntilNextDay: () => {
    if (!daily || todayParis !== realToday || daily.day !== todayParis) return null;
    return parisDay(Date.now()) !== todayParis ? 0 : msUntilNextParisDay(Date.now()); // page restée ouverte après minuit : le nouveau circuit
  },
  onNewDay: () => location.reload(),
  salon: () => lookupSalon(apiBase(), sessionMsFromParams(location.search)),
  preview: () =>
    daily && thumbsParam !== "off"
      ? thumbService.request({ day: daily.day, theme: daily.forcedTheme ? daily.theme : null, variant: daily.variant, circuit: { track: daily.track, palette: daily.palette, theme: daily.theme } }, () => homeOpen)
      : Promise.resolve(null),
  profileHref: () => profilHref(location.origin, location.pathname),
  touch: touchMode,
  playDaily,
  playSalon,
  playCampagne: CAMPAGNE_OPTION || menuMod ? (place) => location.assign(campagneHref(location.search, place ?? null)) : undefined,
  watchBest: () => location.assign(watchHref(location.search)),
  openArchive: () => openArchive(),
  openSettings: () => openSettings(),
  openHowto: () => howto.open(),
  openBoard: () => boardScreen.open(),
  openGarage: () => void ouvrirGarage(),
  garageNouveau: () => voituresNouvelles().length > 0,
  ghost: () => (track && daily ? { nom: ghostText(ghostTag) } : null),
  cycleGhost: () => cycleGhost(),
};
const homeUi: HomeUi = menuMod ? menuMod.monterMenu(hoteAccueil, { outils: outilsJeu, ...plateau }) : mountHome($("home"), hoteAccueil);
// Le classement du jour en pleine page (lot I4) : ouvert depuis l'accueil, fermé par « ‹ TRACK » ou Échap.
const boardScreen = mountBoardScreen({
  daily: {
    get theme() {
      return daily?.theme ?? "stade";
    },
    get date() {
      return daily?.date ?? "";
    },
  },
  leaderboard: online.enabled ? homeLeaderboard : null,
  noBoardReason,
  watchBest: () => location.assign(watchHref(location.search)),
  amis: online.enabled && !online.demo ? online : null, // lot F2 : « Tous / Amis » (rien sans serveur ni en démonstration)
});

// --- Synchronisation du profil (lot 30) -------------------------------------------------------------------
// Le serveur fait foi, le stockage local n'est qu'un cache : au lancement et au retour sur l'accueil, le jeu fusionne le profil du serveur
// (pseudo, meilleur temps du jour et sa rediffusion, temps des jours passés, meilleure place) avec le cache — le meilleur gagne — puis envoie au
// serveur un record local qu'il n'a pas (fait hors ligne) : il le rejoue. Rien de tout cela ne touche à la simulation.

/** Le cache a reçu un record du serveur : fantôme « ton record », accueil et réglages le montrent. */
function applySyncedRecord() {
  if (!track || salon || watch) return;
  const fresh = loadBest(track.id);
  if (fresh && (!best || fresh.ms !== best.ms || fresh.replay !== best.replay || fresh.voiture?.id !== best.voiture?.id)) {
    best = fresh;
    if (ghostMode === "mine") {
      ghostSource = best;
      if (homeOpen || phase === "countdown") startAttempt(); // aucune course en cours : on repart avec le fantôme du serveur
    }
  }
  homeUi.refresh({ board: true }); // ton temps (et donc ta place) vient peut-être de changer
  settingsPanel?.sync();
}

/** Lot 51 : recale la voiture sur le choix du serveur (`voiture/synchro.ts`, chargé à la demande) ; remplacée hors course, comme au Garage (`garage.tick`). */
async function synchroVoiture(serveur: unknown): Promise<void> {
  try {
    const m = await import("./voiture/synchro");
    if (await m.synchroniserChoix(serveur, online.profileApi, online.playerId)) garage.relire();
    relirePieces(); // lot TCG11b : les pièces reçues du serveur
  } catch {
    /* hors ligne, morceau introuvable : le choix local sert, il repartira */
  }
}
addEventListener("online", () => void syncProfile(true)); // lot 51 : un choix fait hors connexion part dès que le réseau revient

async function syncProfile(force = false) {
  if (!track || !daily || trial || salon || watch || online.demo || !online.profileApi) return;
  const o = await online.sync.run({ force });
  if (!o.ran) return;
  if (o.merged && (o.merged.todayChanged || o.merged.pastChanged > 0 || o.merged.nameChanged)) applySyncedRecord();
  // Lot 51 : la voiture gardée par le serveur arrive avec ce profil (aucune requête de plus) ; le plus récent des choix gagne, l'autre est envoyé. Après le premier écran, à la demande.
  if (o.merged && o.merged.garage !== undefined) void synchroVoiture(o.merged.garage);
  // Un record local que le serveur n'a pas (fait hors ligne, ou avant que le serveur ne réponde) part maintenant : il le rejoue et le classe.
  if (o.status !== "revoked" && submitAllowed && best && online.name && online.needsSubmit(best)) {
    const r = await online.submit(best, online.name);
    if (r.ok) {
      online.sync.noteNameProblem(null);
      rememberRank(daily.date, { rank: r.data.rank, participants: r.data.participants });
      lastRank = { rank: r.data.rank, participants: r.data.participants };
      homeUi.refresh({ board: true });
    } else if (r.code === "name_taken") {
      online.sync.noteNameProblem({ message: r.message, suggestions: r.suggestions ?? [] }); // la carte du profil propose un autre pseudo ou le code
    }
  }
}

/** « Charger un code » (depuis un message d'erreur qui y mène) : lot I4, le code se charge dans le profil commun du portail (`/profil/`), qui ramène au jeu. */
function openLoadCode() {
  location.assign(profilHref(location.origin, location.pathname));
}

// --- Partage et archives --------------------------------------------------------------------
let lastRank: { rank: number; participants: number } | null = null;
let shareEl: HTMLElement | null = null;
/** Lot I3 de la plateforme : l'emplacement de « Jeu suivant du jour » de l'écran d'arrivée en cours (rempli une fois le classement connu). */
let finishNext: HTMLElement | null = null;
/** « Jeu suivant du jour » (lot I3) : une lecture de `GET /api/portail/jour` après l'envoi accepté, jamais d'une connaissance codée de l'autre jeu ; serveur injoignable : rien. */
async function showNextGame(): Promise<void> {
  const box = finishNext;
  const base = apiBase();
  if (!box || box.dataset.lu || !base || base === DEMO_BASE || online.demo) return;
  box.dataset.lu = "1";
  const suite = await lireSuite(base, online.playerId, "cdj");
  const vivant = (): boolean => finishNext === box && phase === "finished" && box.isConnected;
  if (!suite || !vivant()) return;
  const elements = await elementsDeSuite(suite); // lot K3 : le DOM de la suite vient du kit, à la demande
  if (!vivant()) return;
  box.replaceChildren(...elements);
  box.hidden = false;
}

/** Le résultat à partager : le meilleur temps du jour, avec sa médaille et son rang si le serveur l'a donné. */
function currentShare(): ShareResult | null {
  if (!daily || !best) return null;
  return { number: daily.number, date: daily.date, ms: best.ms, medal: medalFor(best.ms, daily.medals), rank: lastRank?.rank ?? null, participants: lastRank?.participants ?? null };
}

function updateShareLine() {
  const share = currentShare();
  if (shareEl && share) shareEl.textContent = shareLine(share);
}

const shareLink = () => shareUrl(location, daily!.date, daily!.day === todayParis);

// Miniatures (lot 13) : fabriquées à la demande, une par une, jamais pendant une course (sauf si tout est gelé : pause, ou
// fenêtre ouverte au toucher). `?thumbs=2d|top` : repli 2D / vue d'aplomb (essais) ; `?thumbs=off` les coupe.
const thumbsParam = params.get("thumbs");
const thumbService = createThumbnailService(() => phase !== "racing" || isFrozen(), window.devicePixelRatio, {
  webgl: thumbsParam !== "2d",
  view: thumbsParam === "top" ? "top" : "tilted",
});
// Les jours remplacés par l'admin ont une autre miniature : le planning public est demandé à l'ouverture des archives
// (les miniatures attendent son arrivée ; sans lui on ne montrerait que le circuit d'origine).
let archivePlan: Map<string, PlanEntry> = new Map();
let archivePlanReady = apiBase() === null;
let archivePlanLoad: Promise<void> | null = null;
function loadArchivePlan(): Promise<void> {
  const base = apiBase();
  if (!base) return Promise.resolve();
  return (archivePlanLoad ??= (async () => {
    archivePlan = base === DEMO_BASE ? loadDemoPlan() : ((await fetchPlanning(base)) ?? new Map());
    archivePlanReady = true;
  })());
}
const dayJob = (d: { day: number }): ThumbJob => {
  const p = archivePlan.get(formatDay(d.day));
  return { day: d.day, ...(p ? { variant: p.variant, theme: p.theme } : {}) };
};
const thumbSource: ThumbSource | null =
  thumbsParam === "off"
    ? null
    : {
        peek: (d) => (archivePlanReady ? thumbService.peek(dayJob(d)) : null),
        request: async (d, wanted) => {
          await loadArchivePlan();
          return wanted() ? thumbService.request(dayJob(d), wanted) : null;
        },
      };

// Ouvrir un jour passé (ou un circuit d'essai) : sa miniature s'affiche pendant le décompte, jamais une fois la course lancée.
const hudDayCard = $("daycard");
let dayCardShown = false;
if (daily && !daily.fallback && daily.day !== todayParis && thumbsParam !== "off") {
  const circuit = { track: daily.track, palette: daily.palette, theme: daily.theme };
  void thumbService.request({ day: daily.day, theme: daily.forcedTheme ? daily.theme : null, variant: daily.variant, circuit }, () => phase === "countdown").then((url) => {
    if (!url) return;
    const img = new Image();
    img.alt = t("miniature.alt", { date: daily!.date });
    img.src = url;
    hudDayCard.replaceChildren(img);
    dayCardShown = true;
  });
}

function openArchive() {
  const days = archiveDays(todayParis, listDayBests());
  let shownExtras: ArchiveArgs["extras"] = null;
  const draw = (extras: ArchiveArgs["extras"]) =>
    archiveView.render({ days, search: location.search, currentDate: daily?.date ?? null, currentTheme: forcedTheme?.name ?? null, extras: (shownExtras = extras ?? shownExtras), thumbs: thumbSource, trialTools: trialKeysAllowed(restricted) });
  draw(null);
  hudArchive.hidden = false;
  void loadArchivePlan().then(() => {
    if (!hudArchive.hidden) draw(null); // les miniatures des jours remplacés sont maintenant connues
  });
  // Seuils de médailles, nombre de pilotes et ta place figée : chargés après coup (jeu de données de démo ou API).
  void loadArchiveExtras(days).then((extras) => {
    if (extras && !hudArchive.hidden) draw(extras);
  });
}

function closeArchive() {
  hudArchive.hidden = true;
  disposeArchive(); // plus de miniature demandée ; ce qui n'a pas commencé est abandonné
  thumbService.clearQueue();
}
// Les archives (lot I4) : un sous-écran posé sur la scène (lot I4b), « ‹ TRACK » ou Échap les ferme.
const archiveView = mountArchive(hudArchive, closeArchive);

/** Finale du Salon (lot 31) : plus aucun départ dans les 15 dernières secondes (ni au clavier, ni à la manette, ni au doigt). */
let startLocked = false;

function startAttempt(force = false) {
  if (watch) return restartWatch(0); // spectateur : « recommencer » = la rediffusion repart du début
  if (!force && salon && salon.state !== "playing") return; // podium, bascule : pas de nouveau départ
  if (!force && startLocked) {
    showBanner("Dernière chance : plus de départ", 1.6, true);
    return;
  }
  void chargerEcranArrivee(); // l'écran d'arrivée se prépare au départ (lot UI2-T)
  if (track) {
    session = new RunSession(track, ghostSource, carParams);
    ghostField?.restart(track); // Salon : les fantômes des autres repartent avec toi
    campagneCtl?.depart(best?.ms ?? null); // lot TCG4 : les fantômes des médailles repartent (sans ceux des médailles déjà gagnées)
    voitureDuFantome(session.ghost && ghostSource ? ghostSource.voiture : undefined); // lot 51 : la voiture de sa course
    activeGhost = session.ghost && ghostSource ? { tag: ghostTag, ms: ghostSource.ms } : ghostMode === "selection" ? { tag: ghostTag, ms: null } : null; // lot 55 : « vs ma sélection · 3 »
    pendingGhost = null;
    race = session.race;
    car = race.car;
    previous = session.previous;
    phase = "countdown";
    countdown = COUNTDOWN_S;
    touchBegun = false;
    clearAide();
  } else {
    car = createCar();
    previous = createCar();
  }
  copyCar(car, previous);
  updateInfo();
  updateGhostInfo();
  setPaused(false);
  touchPad?.releaseAll();
  tunedRun = !isDefaultParams(carParams);
  updateTunedLabel();
  autoplay = null;
  lastRank = null;
  shareEl = null;
  finishNext = null;
  accumulator = 0;
  pendingRespawn = false;
  shownSplits = 0;
  lastRespawns = 0;
  lastHits = 0;
  obstaclesSignaux.clear();
  snapCamera = true;
  effects.reset();
  effetsMod?.reinitialiser();
  sensations?.reset();
  finRalenti(); // « Recommencer » coupe le ralenti : aucun ralenti quand on recommence
  turboVu = 0;
  lastCountdown = 0;
  idleHintShown = false;
  shake = 0;
  demoTimer = 0;
  if (demo && track && demoReplay) autoplay = new ReplayPlayer(demoReplay.replay); // la démo : le pilote reprend à chaque tour
  hudSplits.replaceChildren();
  hudFinish.hidden = true;
  document.body.classList.remove("finished");
  bannerTimer = 0;
}

/** Bandeau « réglages modifiés » : rappelle qu'une course réglée n'est ni classée ni enregistrée. */
function updateTunedLabel() {
  $("tuned").textContent = tunedRun ? t("course.notice.reglages") : voitureEssai ? t("course.notice.voitureEssai", { nom: t(`voiture.${voitureEssai.id}.nom`) }) : "";
}

if (tuning) {
  tune!.mountTunePanel($("tune"), carParams, () => {
    if (phase !== "finished") tunedRun = true; // la course en cours a roulé avec ces réglages
    updateTunedLabel();
  });
}
updateTunedLabel();

// Changer de langue (Réglages › Langue) met les surimpressions à jour sans recharger : titre, objectif, point de contrôle, fantôme, pause, effets.
onLangue(() => {
  renderHudTitle();
  renderSplits();
  updateGhostInfo();
  updateTunedLabel();
  renderPause();
  updateInfo();
  fxShown = "";
  timerShown = "";
});

function showBanner(text: string, seconds: number, small = false) {
  hudBanner.textContent = text;
  hudBanner.classList.toggle("small", small);
  bannerTimer = seconds;
}

/** La plaque « vs ton record · 31,402 s » : le fantôme qui roule, et — si on en a choisi un autre en pleine course — celui du prochain départ. */
function updateGhostInfo() {
  const el = $("ghostinfo");
  if (watch) return el.replaceChildren(watchTitle(watch.entry.name, watch.entry.ms));
  if ((!activeGhost && !pendingGhost) || (campagneCtl && !settings.fantomesCampagne)) return el.replaceChildren();
  const now = activeGhost ? `${ghostText(activeGhost.tag)}${activeGhost.ms !== null ? ` · ${fTemps(activeGhost.ms)}` : ""}` : t("course.fantome.aucun");
  const text = pendingGhost ? t("course.fantome.vsPuis", { nom: now, suivant: ghostText(pendingGhost.tag) }) : t("course.fantome.vs", { nom: now });
  if (el.textContent !== text) el.textContent = text;
}

/**
 * Choisit le fantôme : `tag` dit lequel (son texte est écrit à l'affichage) ; une chaîne vient d'un appelant qui a déjà son texte (Salon, rediffusion). Lot 55 : `note` précède l'annonce
 * (« Pas encore de record · … »), `quiet` la supprime (le mode gardé, remis au lancement), `sansDepart` ne relance pas la course (le fantôme rejoint celle en cours).
 */
function setGhost(mode: GhostMode, source: BestRun | null, tag: GhostTag | string, options: { note?: string; quiet?: boolean; sansDepart?: boolean } = {}) {
  const chosen: GhostTag = typeof tag === "string" ? { mode, custom: tag } : tag;
  ghostMode = mode;
  ghostSource = source;
  ghostTag = chosen;
  if (options.sansDepart) return;
  if (phase === "racing") {
    pendingGhost = { tag: chosen, ms: source ? source.ms : null };
    updateGhostInfo();
  } else startAttempt(); // pas de course en cours : on repart tout de suite avec le nouveau fantôme
  if (!options.quiet) showBanner((options.note ? `${options.note} · ` : "") + t(phase === "racing" ? "course.fantome.suivant" : "course.fantome.annonce", { nom: ghostText(chosen) }), phase === "racing" ? 2 : 1.6, true);
}

/**
 * `G` et le bouton fantôme (lot G1, refait au lot 55) : Rien → Le mien → Le premier → Ma sélection → Rien, en sautant ce qui n'existe pas. Le cycle est dans `fantomesJeu.ts` (à la demande :
 * le premier appui charge le morceau, qui reste ensuite).
 */
async function cycleGhost() {
  if (!track || ghostBusy) return;
  ghostBusy = true;
  try {
    await (await chargerFantomes()).cycler();
  } catch {
    /* morceau introuvable (hors ligne avant son premier chargement) : le jeu continue */
  }
  ghostBusy = false;
}

/** Le choix des fantômes (lot 55), chargé à la demande : au lancement (après le premier écran) et au premier appui sur G. */
let fantomes: Fantomes | null = null;
let fantomesChargement: Promise<Fantomes> | null = null;
function chargerFantomes(): Promise<Fantomes> {
  return (fantomesChargement ??= import("./fantomesJeu").then((m) => {
    const hote: HoteFantomes = {
      date: daily!.date,
      online,
      outils: { el: makeEl, button, t, fEcart, onLangue, ajouterTextes, iconeFantome, lireChoix, run: (date, ref) => (apiBase() ? apiCall<GhostData>(apiBase()!, "GET", `/api/day/${date}/run/${ref}`) : null), stockage: gameStorage() },
      installerChamp(champ) {
        ghostField = champ;
        view.scene.add(champ.group);
      },
      etat: () => ({ track, phase, ticks: race ? race.car.tick : 0, accueil: homeOpen, mode: ghostMode, best }),
      setGhost,
      banner: showBanner,
      ouvrirClassement: () => boardScreen.open(),
    };
    fantomes = m.monter(hote);
    return fantomes;
  }));
}

// --- Classement -----------------------------------------------------------------------------
// Affiché par défaut dans un coin (du jour, ou de la session dans le Salon), repliable (touche L, bouton de l'en-tête) ; le choix est mémorisé.
const boardAvailable = () => online.enabled || !!salon;
const boardOpen = () => !boardPanel.folded();
const compactScreen = () => matchMedia("(max-width: 900px), (max-height: 520px)").matches;
/** Combien de lignes en course (le coin est petit : 3 sur petit écran, 5 sinon) ; l'accueil en montre dix. */
const boardRows = () => (compactScreen() ? 3 : 5);
let boardLoadedAt = -1e9;

function renderBoard(lb: Leaderboard) {
  boardPanel.setTitle(boardTitle(lb, submitAllowed));
  if (lb.me) {
    dayRank = lb.me.rank;
    rememberRank(lb.date, { rank: lb.me.rank, participants: lb.participants }); // le profil garde ta meilleure place
  }
  boardPanel.body.replaceChildren(...linesEls(dayLines(lb), { compact: true }), ...(lb.participants > 0 && !watch ? [watchLinkEl(watchHref(location.search))] : []));
}

async function refreshBoard() {
  if (!online.enabled) return;
  boardLoadedAt = performance.now();
  const r = await fetchBoard(boardRows());
  if (r.ok) renderBoard(r.data);
  else boardPanel.body.replaceChildren(boardErrorEl(r.code));
}

/** Affiche ou masque le panneau (rien à montrer sans classement) et le plie selon le réglage ; le Salon est prévenu pour son rythme de mise à jour. */
function syncBoardFold() {
  hudBoard.hidden = !boardAvailable();
  boardPanel.setFolded(!settings.board);
  if (salon) salon.boardOpen = settings.board;
  if (hudBoard.hidden) return;
  if (!settings.board) {
    if (!salon && dayRank === null && performance.now() - boardLoadedAt > 1500) void refreshBoard(); // replié : on lit quand même le classement, pour la pastille du rang
    return;
  }
  if (salon) salon.renderBoard();
  else if (performance.now() - boardLoadedAt > 1500) void refreshBoard();
}

/** Plie ou déplie le classement (touche L, Tab dans le Salon) : le choix est mémorisé. */
function setBoardVisible(visible: boolean) {
  if (!boardAvailable()) return;
  applySettings({ board: visible });
}

/** Après un envoi ou une arrivée : le classement se remet à jour tout seul (il est déjà affiché, ou se déplie à la demande). */
function autoShowBoard() {
  void refreshBoard();
}

/** `G` / bouton Fantôme : dans le Salon, les fantômes de la session ; sinon, le fantôme suivant du circuit du jour. */
function ghostAction() {
  if (campagneCtl) {
    // Lot TCG11 : en campagne, le bouton montre ou masque les fantômes (médailles et record).
    campagneCtl.basculerFantomes();
    updateGhostInfo();
    return void showBanner(t(settings.fantomesCampagne ? "campagne.fantomes.oui" : "campagne.fantomes.non"), 1.6, true);
  }
  if (salon && ghostField) ghostField.setMode(salon.cycleGhostMode());
  else void cycleGhost();
}

/** Réglage « Fantôme affiché » : au prochain départ (ou tout de suite, avant la course). Le premier et le joueur devant demandent le classement. */
function applyGhostSetting() {
  if (!track || salon || watch) return;
  const wanted = settings.ghost;
  if (wanted === "none") return setGhost("off", null, { mode: "off" });
  if (wanted === "mine" || !online.enabled) return setGhost("mine", best, { mode: "mine" });
  void online.remoteGhost(wanted).then((choice) => {
    if (choice) setGhost(choice.mode, choice.source, { mode: choice.mode, name: choice.name });
    else setGhost("mine", best, { mode: "mine" }); // personne devant toi, ou pas de premier : ton record
  });
}

/** Échap : ferme la fenêtre du dessus ; sinon, pause (ou reprise). */
function onEscape() {
  if (howto.isOpen()) return howto.close();
  if (pageFigures?.ouvert()) return pageFigures.fermer();
  if (garageOuvert()) return garageUi!.fermer();
  if (settingsPanel?.isOpen()) return settingsPanel.close();
  if (!hudArchive.hidden) return closeArchive();
  if (boardScreen.isOpen()) return boardScreen.close();
  if (homeOpen || watch) return;
  if (paused) {
    if (!$("pause-confirm").hidden) showPauseConfirm(false);
    else setPaused(false);
    return;
  }
  if (phase !== "finished") setPaused(true);
}

window.addEventListener("keydown", (e) => {
  if (e.repeat || isTyping(e)) return;
  if (e.code === "Escape") {
    e.preventDefault();
    return onEscape();
  }
  if (homeOpen || howto.isOpen() || settingsPanel?.isOpen() || garageOuvert()) return; // une fenêtre est ouverte : les touches du jeu attendent
  if (watch) {
    if (e.code === "Space") {
      e.preventDefault();
      setPaused(!watch.paused);
    }
    if (e.code === "ArrowLeft") watchSkip(-REWIND_TICKS);
    if (e.code === "ArrowRight") watchSkip(REWIND_TICKS);
    const digit = ["Digit1", "Digit2", "Digit3", "Digit4"].indexOf(e.code);
    if (digit >= 0) watch.speed = WATCH_SPEEDS[digit]!;
  }
  const action = commandes.actionDeTouche(e.code); // lot M2 : les touches de G, M et L sont les actions « fantôme », « son » et « classement » (réglables)
  if (action === "fantome" && !watch) ghostAction();
  if (e.code === "Tab" && salon) {
    e.preventDefault();
    setBoardVisible(!boardOpen());
  }
  if (action === "son") gameAudio.mute();
  // N et T (circuit au hasard, thème suivant) sont des outils d'essai : aperçus et `?debug` seulement, jamais en production (lot 31).
  if (e.code === "KeyN" && track && scenario === "jour" && trialKeysAllowed(restricted)) location.assign(randomSeedHref(location.search)); // circuit au hasard (essai, jamais classé)
  if (e.code === "KeyT" && track && scenario === "jour" && trialKeysAllowed(restricted)) location.assign(themeHref(location.search, nextTheme(forcedTheme?.name ?? null))); // thème suivant
  if (action === "classement") setBoardVisible(!boardOpen());
  if (e.code === "KeyH" && !salon) (hudArchive.hidden ? openArchive : closeArchive)();
});

// Le bouton Son du dialogue de pause (Fantôme et Son ne sont plus dans la barre du haut : la variante A du HUD ne garde que la pause). Mêmes actions que les touches G et M.
function syncSoundButton() {
  const muted = gameAudio.settings.volume <= 0;
  const soundBtn = $("pause-sound");
  const label = t(muted ? "pause.son.coupe" : "pause.son.actif");
  if (soundBtn.textContent !== label) soundBtn.textContent = label;
  soundBtn.setAttribute("aria-pressed", String(muted));
  musique.sourdine(muted);
  if (settingsPanel?.isOpen()) settingsPanel.sync();
}
syncSoundButton();

/**
 * Envoi du meilleur temps au classement, et messages clairs dans la zone du classement de l'arrivée : envoi en cours, « 14e sur 212 », « Hors ligne : course
 * non classée », erreur avec « Réessayer ». Le serveur rejoue la course : seul son temps compte. Les erreurs du serveur s'écrivent par leur code
 * (`messageErreur`, catalogue commun) : le champ `message` n'est plus lu.
 */
function startOnlineFlow(box: HTMLElement) {
  const text = (msg: string, cls = "") => {
    const d = document.createElement("div");
    d.className = `status ${cls}`.trim();
    d.textContent = msg;
    return d;
  };
  const link = (label: string, onClick: () => void) => button(label, "link", onClick);

  const showRank = (rank: number, participants: number, extra = "") => {
    const before = loadRanks().get(daily!.date)?.rank; // ta place d'avant, pour « +9 places »
    lastRank = { rank, participants };
    rememberRank(daily!.date, { rank, participants });
    updateShareLine();
    void showNextGame();
    box.replaceChildren(ligneRang({ rang: fRang(rank), total: fNombre(participants), gain: before !== undefined ? before - rank : 0 }), ...(extra ? [text(extra)] : []), link(t("arrivee.changerPseudo"), () => nameForm()));
    autoShowBoard();
  };

  const send = async () => {
    const name = online.name;
    if (!best || !name) return nameForm();
    box.replaceChildren(text(t("arrivee.envoi")));
    // Lot D2 : 20 s pour répondre (`DELAI_ENVOI_MS`) ; après 3 s « Envoi en cours… » ; si le délai passe, la course reste « non envoyée » et repart (au retour sur l'accueil, au réseau revenu, ou « Réessayer »).
    const lent = setTimeout(() => box.replaceChildren(text(t("arrivee.envoiLent"))), 3e3);
    const r = await online.submit(best, name);
    clearTimeout(lent);
    if (r.ok) {
      online.sync.noteNameProblem(null);
      const gap = r.data.bestMs !== best.ms ? t("arrivee.tempsServeur", { temps: fTemps(r.data.bestMs) }) : "";
      showRank(r.data.rank, r.data.participants, gap);
      const nouvelles = r.data.garage?.nouvelles ?? []; // lot 41 : une voiture débloquée par cette course
      if (nouvelles.length) box.before(ligneNouvelleVoiture(nouvelles, (id) => void ouvrirGarage(id)));
      const piecesNouvelles = r.data.garage?.pieces?.nouvelles; // lot TCG11b : les pièces gagnées par cette course
      if (hotePieces && piecesNouvelles?.length) void import("./voiture/arriveePieces").then((m) => box.before(m.ligneArrivee(piecesNouvelles, hotePieces)));
    } else if (r.code === "name_taken") {
      nameForm({ code: r.code, suggestions: r.suggestions }); // pseudo pris entre-temps : on en choisit un autre, ou on retrouve son code dans le profil
    } else if (r.code === "code_revoked") {
      box.replaceChildren(text(messageErreur(r.code), "error"), profileLink());
    } else {
      // Lot D2 : jamais « indisponible » tant que la course est gardée (« Envoi en attente ») ; un refus de version allume « Nouvelle version en ligne — recharger ».
      void versionJeu.then((m) => m.noterRefus(r.code));
      box.replaceChildren(text(r.status ? r.status >= 429 ? t("arrivee.envoiAttente") : messageErreur(r.code) : r.code === "timeout" ? t("arrivee.envoiAttente") : t("arrivee.horsLigneDetail", { detail: messageErreur(r.code) }), "error"), link(t("commun.reessayer"), () => void send()));
    }
  };

  const nameForm = (problem?: { code: string; suggestions?: string[] }) => {
    const form = document.createElement("form");
    const input = document.createElement("input");
    input.type = "text";
    input.className = "champ";
    input.maxLength = 20;
    input.placeholder = t("arrivee.pseudo.placeholder");
    input.autocomplete = "off";
    input.setAttribute("aria-label", t("arrivee.pseudo.placeholder"));
    input.value = online.name ?? "";
    const ok = button(t("arrivee.pseudo.ok"), "primary");
    ok.type = "submit";
    const error = text("", "error");
    const extras = document.createElement("div");
    extras.className = "suggestions";
    /** Pseudo refusé : le motif (par son code), des pseudos libres à toucher, et le profil Du Jour (le pseudo est peut-être le tien, sur un autre appareil). */
    const showProblem = (code: string, suggestions: readonly string[] = [], offerProfile = false) => {
      error.textContent = code ? messageErreur(code) : "";
      extras.replaceChildren(
        ...suggestions.map((s) =>
          link(s, () => {
            input.value = s;
            form.requestSubmit();
          }),
        ),
        ...(offerProfile ? [profileLink()] : []),
      );
    };
    const label = text(online.name ? t("arrivee.nouveauPseudo") : t("arrivee.choisirPseudo"), "label");
    form.append(label, input, ok, error, extras);
    if (problem) showProblem(problem.code, problem.suggestions, true);
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const name = normalizeName(input.value);
      showProblem("");
      if (!isValidName(name)) {
        error.textContent = t("arrivee.pseudo.invalide");
        return;
      }
      ok.disabled = true;
      const pending = online.needsSubmit(best);
      const renamed = await online.rename(name, { viaSubmit: pending }); // pas encore classé : le pseudo part avec la course
      if (!renamed.ok) {
        ok.disabled = false;
        showProblem(renamed.code, renamed.suggestions, renamed.code === "name_taken");
        return;
      }
      settingsPanel?.sync();
      if (pending) await send();
      else {
        box.replaceChildren(text(t("arrivee.pseudo.enregistre", { nom: name })));
        autoShowBoard();
      }
    });
    box.replaceChildren(form);
    input.focus();
    input.select();
  };

  if (!submitAllowed) {
    box.replaceChildren(text(t("arrivee.jourPasse")));
    autoShowBoard();
  } else if (online.needsSubmit(best)) {
    void send();
  } else {
    // Ce temps n'améliore pas le record, déjà classé : on affiche simplement la place actuelle.
    box.replaceChildren(text(t("arrivee.chargement")));
    void online.leaderboard().then((r) => {
      if (r.ok && r.data.me) showRank(r.data.me.rank, r.data.participants);
      else if (r.ok) box.replaceChildren();
      else box.replaceChildren(text(r.status === 0 ? t("arrivee.horsLigneDetail", { detail: messageErreur(r.code) }) : messageErreur(r.code), "error"));
      if (r.ok) autoShowBoard();
    });
  }
}

/** « Mon profil Du Jour › » : le profil commun de la plateforme (charger un code, retrouver son pseudo), avec le retour vers ce jeu. */
function profileLink(): HTMLAnchorElement {
  const a = document.createElement("a");
  a.className = "lien";
  a.href = profilHref(location.origin, location.pathname);
  a.textContent = t("arrivee.monProfil");
  return a;
}

/** La plaque du dernier point de contrôle : « PC 3/5 » collé à l'écart (orange et « + » derrière, vert et « − » devant) ; sans référence, le temps intermédiaire. */
function renderSplits() {
  if (!race) return;
  const n = race.splits.length;
  if (n === 0) return hudSplits.replaceChildren();
  const total = track ? track.gates.filter((g) => g.kind !== "finish").length : n;
  const ms = race.splits[n - 1]!;
  const ref = watch ? undefined : (ghostSource ?? best)?.splits[n - 1];
  const label = makeEl("span", "pc", t("course.pc", { n, total }));
  const gap = makeEl("span", ref === undefined ? "ecart ecart--neutre" : ms <= ref ? "ecart ecart--devant" : "ecart ecart--derriere", ref === undefined ? fTemps(ms) : fEcart(ms - ref));
  hudSplits.replaceChildren(label, gap);
  hudSplits.setAttribute("aria-label", ref === undefined ? t("course.pc.sansReference", { n, total }) : t("course.pc.aria", { n, total, ecart: fEcart(ms - ref) }));
}

/** Salon (lot 26) : l'arrivée d'une course de session. Ni record local, ni classement du jour : seulement la session. */
function finishSalonRun() {
  if (!race || !track || !session || !salon) return;
  const sal = salon;
  phase = "finished";
  const ms = race.finishMs;
  const counted = !tunedRun && !demo && !voitureEssai; // réglages modifiés, démo du pilote ou voiture d'essai (`?voiture=`) : jamais classé
  const sessionNo = sal.session;
  const result: SalonRunResult = { session: sessionNo, ms, splits: [...race.splits], respawns: race.respawns, replay: encodeReplay(session.toReplay()), voiture: garage.affichee };
  const improved = counted && sal.recordRun(result);
  const prior = sal.best && !improved ? sal.best.ms : null;
  // Le cadre de l'arrivée (barre « ‹ DU JOUR », étiquette Track) et son contenu : salonArrivee.ts ; ici les décisions (record, envoi, pseudo, partage).
  salonMod!.showSalonArrival({
    racine: hudFinish,
    sousTitre: `${sal.label} · ${nomTheme(sal.circuit.theme)}`,
    ms,
    respawns: race.respawns,
    counted,
    improved,
    prior,
    shareLine: () => sal.shareLine(),
    myRank: () => sal.myRank,
    canSubmit: () => sal.canSubmit(sessionNo),
    submit: (name) => sal.submit(result, name),
    getName,
    rename: (name) => online.rename(name, { viaSubmit: true }), // le serveur dit si le pseudo est libre (réservé à son premier propriétaire)
    openLoadCode,
    onReplay: () => startAttempt(),
    onWatch: () => location.assign(watchHref(location.search)),
    lineNow: () => sal.shareLine() ?? salonMod!.salonShareLine(sal.label, ms),
    shareUrl: `${location.origin}${location.pathname}?mode=salon`,
    onHome: () => goHome(),
  });
  document.body.classList.add("finished");
  showBanner(t("salon.arrivee.titre"), 2.5);
  feuArrivee(0);
  view.arrivee?.(performance.now() / 1000); // lot 46 : les confettis du Stade (palier 3, pas « vie »), sur le temps d'affichage
  gameAudio.play("finish");
}

/** Le sous-titre de l'arrivée : « Circuit n° 8 · Canyon ». */
function arrivalSubtitle(): string {
  if (!daily) return $("meta").textContent ?? "";
  return daily.number >= 1 ? t("arrivee.circuit", { numero: fNumero(daily.number), theme: nomTheme(daily.theme) }) : t("arrivee.circuitSansNumero", { theme: nomTheme(daily.theme) });
}

function finishRun() {
  if (watch) return finishWatch();
  if (salon) return finishSalonRun();
  if (tuto) return finirTutoriel();
  if (!race || !track || !session) return;
  phase = "finished";
  const ms = race.finishMs;
  // Réglages modifiés : le temps s'affiche, mais n'est ni enregistré ni envoyé (ce n'est pas la voiture de tout le monde).
  const counted = !tunedRun && !demo && !voitureEssai; // la démo et la voiture d'essai (`?voiture=`) ne sont jamais enregistrées
  const isRecord = counted && (!best || ms < best.ms);
  const previousBest = best;
  const seuils = daily?.medals ?? campagne?.entree.medailles; // lot TCG4 : les médailles figées d'un circuit de la campagne
  if (isRecord) {
    // Lot 51 : la voiture avec laquelle ce temps est fait (celle qu'on voit) part avec le record : au fantôme « ton record », à l'envoi et sur les autres appareils.
    best = { ms, splits: [...race.splits], replay: encodeReplay(session.toReplay()), simVersion: SIM_VERSION, medal: seuils ? medalFor(ms, seuils) : null, voiture: garage.affichee };
    saveBest(track.id, best);
    if (ghostMode === "mine") ghostSource = best; // le prochain fantôme sera ce nouveau record
    renderObjective();
  }
  const zones = arrivee.ouvrir({ sousTitre: campagneCtl?.titre() ?? arrivalSubtitle() });
  document.body.classList.add("finished");
  // Le résultat : le temps en grand, puis le badge de record et l'écart (réglages modifiés : rien n'est enregistré).
  zones.temps.append(tempsEnGrand(ms));
  if (!counted) zones.puces.append(badgeEtEcart({ texte: t(voitureEssai && !tunedRun ? "arrivee.voitureEssai" : "arrivee.reglagesModifies") }));
  // Lot TCG4 : l'arrivée de la campagne (la médaille qui tombe, « Nouveau record ! », Suivant / Rejouer / Menu), sans partage. Lot PCG2 : la course part au classement du circuit quand le joueur a un compte.
  if (campagneCtl) {
    campagneCtl.arrivee({ zones, ms, ancienMs: previousBest?.ms ?? null, compte: counted, rejouer: () => startAttempt(), replay: counted && best?.replay });
  } else {
    if (isRecord) zones.puces.append(badgeEtEcart(previousBest ? { badge: t("arrivee.recordNouveau"), ton: "ok", ecartMs: ms - previousBest.ms } : { badge: t("arrivee.premierTemps"), ton: "ok" }));
    else if (counted) zones.puces.append(badgeEtEcart({ texte: t("arrivee.recordActuel", { temps: fTemps(best!.ms) }), ecartMs: ms - best!.ms }));
    zones.puces.append(makeEl("span", "doux-puce", race.respawns > 0 ? t("arrivee.reprises", { n: race.respawns }) : t("arrivee.sansReprise")));
    if (daily) {
      zones.medaille.append(autocollantMedaille({ medal: medalFor(ms, daily.medals), bronzeMs: daily.medals.bronze }));
      const course = { seuils: daily.medals, meilleurMs: counted ? best!.ms : ms, ms };
      void chargerEcranArrivee().then((m) => {
        const { echelle, encore } = m.echelleEtEncore(course);
        if (encore) zones.puces.append(encore);
        zones.resultat.prepend(echelle);
      });
    } else zones.medaille.hidden = true;
    const onlineBox = zones.classement;
    const showOnline = online.enabled && counted && scenario !== "murs"; // lot TM4 : le circuit d'essai des murs n'a pas de classement : le serveur le vérifie seulement (`verifierMurs`)
    // Sans classement, on le dit : la course n'est pas perdue, elle n'est simplement pas envoyée.
    if (scenario === "murs" && counted) moduleMurs()?.verifierArrivee(onlineBox, session ? encodeReplay(session.toReplay()) : null);
    else if (counted && !online.enabled) onlineBox.append(Object.assign(document.createElement("div"), { className: "status", textContent: apiBase() === null ? t("arrivee.sansServeur") : t("arrivee.horsLigne") }));
    else if (!counted) zones.classement.hidden = true;
    // Ligne à partager (circuits du jour) et boutons : tout est cliquable, pour le tactile.
    shareEl = daily ? zones.partage : null;
    updateShareLine();
    if (!(shareEl && best)) zones.partage.hidden = true;
    // Les actions : Recourir (livrée), Revoir le tour, Partager / Copier, Accueil de Track (les archives sont à l'accueil et dans la pause).
    actionArrivee(zones, { texte: t("arrivee.recourir"), principal: true, classe: "restart", onClick: () => startAttempt() });
    actionArrivee(zones, { texte: t("arrivee.revoir"), ariaLabel: t("arrivee.revoir.aria"), id: "finish-watch", onClick: () => location.assign(watchHref(location.search)) });
    if (daily) {
      // Lot 33 : « Copier » (le message et le lien) partout ; la feuille de partage du système seulement sur téléphone.
      if (canNativeShare()) actionArrivee(zones, { texte: t("partage.partager"), onClick: async () => void (currentShare() && (await nativeShare({ text: shareLine(currentShare()!), url: shareLink() }))) });
      actionArrivee(zones, { texte: t("partage.copier"), id: "finish-copy", onClick: async (b) => void (currentShare() && (await copyShare(b, shareLine(currentShare()!), shareLink()))) });
    }
    actionArrivee(zones, { texte: t("arrivee.accueil"), id: "finish-home", onClick: () => goHome() });
    // Lot I3 de la plateforme : « Jeu suivant du jour », sous l'étiquette (rempli quand le classement est connu).
    finishNext = zones.suite;
    if (showOnline) startOnlineFlow(onlineBox);
  }
  zones.indice.textContent = t("arrivee.indice");
  showBanner(t("course.arrivee"), 2.5);
  const medal = seuils && counted ? medalFor(ms, seuils) : null;
  feuArrivee(medal ? { bronze: 1, silver: 2, gold: 3, author: 4 }[medal] : 0);
  view.arrivee?.(performance.now() / 1000); // lot 46 : les confettis du Stade (palier 3, pas « vie »), sur le temps d'affichage
  gameAudio.play("finish");
  klaxonDArrivee();
  if (medal) gameAudio.play("medal", { bronze: 0, silver: 1, gold: 2, author: 3 }[medal]);
  // Lot TCG1 : un court ralenti, la caméra qui tourne autour de la voiture, puis l'écran d'arrivée (toute touche ou tout toucher le coupe).
  if (ralentiPermis && fx.ralenti > 0) {
    ralenti = 0;
    ralentiCap = camYaw;
    document.body.classList.add("ralenti");
    void chargerEcranArrivee().then((m) => m.faireDefiler(zones.temps, ms));
  }
  demoTimer = 6;
}

/** Lot TCG3 : une image des consignes, sur l'état de la course (lecture seule). */
function imageTutoriel(frozen: boolean, dt: number) {
  if (!tuto || !race || !track) return;
  tuto.image(
    tutorielMod!.etatCourse({ track, x: car.x, z: car.z, enCourse: phase === "racing" && !frozen, points: race.splits.length, reprises: race.respawns, chute: race.fallTicks > 0, vitesse: carSpeed(car), gaz: lastInput.throttle > 0, volant: lastInput.steer / AXIS_MAX, frein: lastInput.brake > 0, turbo: car.boost > 0 || car.turbo > 0, fini: race.finishMs >= 0 }),
    dt,
  );
}

/**
 * Lot TCG3 : la fin du tutoriel — « Prêt à courir ! », le temps, et les effets d'arrivée du lot TCG1 (feu d'arrivée, confettis, ralenti, son). Ni record, ni médaille,
 * ni envoi : le bouton principal mène au circuit du jour (course directe) ; « Rejouer le tutoriel » repart sur place.
 */
function finirTutoriel() {
  if (!race || !tuto) return;
  imageTutoriel(false, 0); // « Finir » est faite (son « ding ») avant que la plaque ne s'efface
  phase = "finished";
  tuto.arrivee();
  tutorielFait();
  const zones = arrivee.ouvrir({ sousTitre: t("course.scenario.tutoriel") });
  document.body.classList.add("finished");
  const titre = hudFinish.querySelector("h1");
  if (titre) titre.textContent = t("tutoriel.fin.titre");
  zones.cadre.corps.classList.add("arrivee--tuto");
  zones.temps.append(tempsEnGrand(race.finishMs));
  zones.resultat.append(makeEl("div", "note", t("tutoriel.fin.texte")));
  zones.medaille.hidden = true;
  zones.classement.hidden = true;
  zones.partage.hidden = true;
  actionArrivee(zones, { texte: t("tutoriel.fin.jour"), principal: true, id: "tutoriel-fin-jour", onClick: () => location.assign((menuMod ? homeHref : jourHref)(location.search)) }); // lot TCG5 : avec le menu, « Aller au menu »
  actionArrivee(zones, {
    texte: t("tutoriel.fin.rejouer"),
    id: "tutoriel-fin-rejouer",
    onClick: () => {
      startAttempt();
      tuto.recommencer();
    },
  });
  actionArrivee(zones, { texte: t("arrivee.accueil"), id: "finish-home", onClick: () => goHome() });
  showBanner(t("course.arrivee"), 2.5);
  feuArrivee(4); // le plus beau feu d'arrivée : le tutoriel fini est une fête
  view.arrivee?.(performance.now() / 1000);
  gameAudio.play("finish");
  if (ralentiPermis && fx.ralenti > 0) {
    ralenti = 0;
    ralentiCap = camYaw;
    document.body.classList.add("ralenti");
  }
}

// --- Revoir le meilleur tour : lecture (lot 27b) -------------------------------------------------------------------------------
/**
 * Retour en arrière, mesuré : on **rejoue depuis le départ** jusqu'au pas voulu (aucun instantané en mémoire). Un tour dure ≈ 5 000 pas
 * et se rejoue en ≈ 15–30 ms (voir `docs/lots/lot-27b-salon-oubli.md`) : un retour de 5 s, ou un saut sur la barre de progression, ne se
 * remarque pas, et l'on évite un état copié (donc un risque de dérive) en plus. Le temps final reste celui du même code de simulation.
 */
function restartWatch(tick: number) {
  if (!watch || !track) return;
  session = new RunSession(track, null); // aucune voiture fantôme, réglages par défaut : ceux de la rediffusion
  race = session.race;
  car = race.car;
  previous = session.previous;
  const player = new ReplayPlayer(watch.replay);
  for (let i = 0; i < tick && race.finishMs < 0; i++) session.step(player.next()); // silencieux : ni son ni effet pendant le rejeu
  autoplay = player;
  session.cutInterpolation();
  phase = "racing";
  countdown = 0;
  accumulator = 0;
  pendingRespawn = false;
  shownSplits = race.splits.length;
  lastRespawns = race.respawns;
  lastHits = race.hits;
  obstaclesSignaux.clear();
  wasFalling = false;
  fallVeil = 0;
  snapCamera = true;
  effects.reset();
  effetsMod?.reinitialiser();
  sensations?.reset();
  shake = 0;
  lastCountdown = 0;
  renderSplits();
  hudFinish.hidden = true;
  document.body.classList.remove("finished");
  hudBanner.textContent = "";
  bannerTimer = 0;
}

function setFreeCamera(on: boolean) {
  freeCam = on;
  renderer.domElement.style.touchAction = on ? "none" : "";
  if (on) {
    orbit.yaw = camYaw + Math.PI; // derrière la voiture, comme la caméra de poursuite
    orbit.pitch = 0.4;
    orbit.dist = 12;
  }
}

const orbitPointers = new Map<number, { x: number; y: number }>();
renderer.domElement.addEventListener("pointerdown", (e) => {
  if (!(watch && freeCam)) return;
  renderer.domElement.setPointerCapture(e.pointerId);
  orbitPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
});
renderer.domElement.addEventListener("pointermove", (e) => {
  const p = orbitPointers.get(e.pointerId);
  if (!p || !(watch && freeCam)) return;
  if (orbitPointers.size === 1) {
    orbit.yaw -= (e.clientX - p.x) * 0.008;
    Object.assign(orbit, clampOrbit(orbit.pitch + (e.clientY - p.y) * 0.006, orbit.dist));
  } else if (orbitPointers.size === 2) {
    // Pincement : la distance entre les deux doigts règle le zoom.
    const other = [...orbitPointers.entries()].find(([id]) => id !== e.pointerId)![1];
    const before = Math.hypot(p.x - other.x, p.y - other.y);
    const after = Math.hypot(e.clientX - other.x, e.clientY - other.y);
    if (before > 8 && after > 8) Object.assign(orbit, clampOrbit(orbit.pitch, orbit.dist * (before / after)));
  }
  orbitPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
});
for (const type of ["pointerup", "pointercancel"] as const) renderer.domElement.addEventListener(type, (e) => orbitPointers.delete(e.pointerId));
renderer.domElement.addEventListener(
  "wheel",
  (e) => {
    if (!(watch && freeCam)) return;
    e.preventDefault();
    Object.assign(orbit, clampOrbit(orbit.pitch, orbit.dist * Math.exp(e.deltaY * 0.0012)));
  },
  { passive: false },
);

const watchSpeedTo = (speed: WatchSpeed) => {
  if (watch) watch.speed = speed;
};
const watchTick = () => (watch ? Math.min(car.tick, watch.total) : 0);
function watchSkip(deltaTicks: number) {
  if (watch) restartWatch(seekTick(watchTick(), watch.total, deltaTicks));
}

/** Passe en mode spectateur sur cette rediffusion. `false` si elle n'est pas rejouable ici (autre circuit, autre version, illisible). */
function beginWatch(entry: WatchEntry): boolean {
  if (!track || entry.simVersion !== SIM_VERSION) return false;
  let replay: ReturnType<typeof decodeReplay>;
  try {
    replay = decodeReplay(entry.replay);
  } catch {
    return false;
  }
  if (replay.trackId !== track.id || replay.simVersion !== SIM_VERSION) return false;
  watch = { entry, replay, total: replayTicks(replay), speed: 1, paused: false };
  document.body.classList.add("watch");
  // La voiture du tour regardé (lot 51 : celle de sa course, en version complète : modèle, couleur, motif et teinte), son pseudo au-dessus ; la Sparrow en orange d'une course d'avant.
  garage.regarder(entry.voiture ?? { ...CHOIX_DEFAUT });
  nameLabel = salonMod!.createNameLabel();
  nameLabel.set(entry.name, entry.color);
  carMesh.add(nameLabel.sprite);
  watchUi = salonMod!.mountWatchUi($("watchbar"), {
    onTogglePause: () => setPaused(!watch!.paused),
    onRewind: () => watchSkip(-REWIND_TICKS),
    onSpeed: watchSpeedTo,
    onCamera: () => cycleCamera(),
    onSeek: (fraction) => (pendingSeek = fraction),
  });
  watchUi.show(true);
  activeGhost = null;
  pendingGhost = null;
  ghostMesh.visible = false;
  updateInfo();
  updateGhostInfo();
  restartWatch(0);
  return true;
}

/** Quitte le mode spectateur (on repart courir) : voiture d'origine, commandes de conduite, adresse sans `watch`. */
function endWatch() {
  document.body.classList.remove("watch", "finished");
  hudFinish.hidden = true;
  watchUi?.show(false);
  watchUi = null;
  if (nameLabel) carMesh.remove(nameLabel.sprite);
  nameLabel = null;
  setFreeCamera(false);
  garage.regarder(null); // ta voiture revient
  watch = null;
  autoplay = null;
  pendingSeek = null;
  mountDrivingTouch();
  try {
    history.replaceState(null, "", unwatchHref(location.search));
  } catch {
    /* tant pis : l'adresse garde watch=best */
  }
  updateInfo();
  updateGhostInfo();
}

/** « Courir contre ce fantôme » : une course normale avec la rediffusion regardée en fantôme (dans le Salon : la session, qui les montre déjà). */
function raceAgainstWatched() {
  const w = watch;
  if (!w) return;
  if (salon) return location.assign(unwatchHref(location.search));
  const e = w.entry;
  endWatch();
  if (e.mode === "mine" && best) setGhost("mine", best, "ton record");
  else setGhost("first", { ms: e.ms, splits: e.splits, replay: e.replay, simVersion: e.simVersion, ...(e.voiture ? { voiture: e.voiture } : {}) }, e.label);
}

/** Fin de la rediffusion : le temps recalculé par la simulation, puis rejouer ou courir contre ce fantôme. */
function finishWatch() {
  if (!race || !watch) return;
  phase = "finished";
  const w = watch;
  w.paused = false; // « Rejouer » repart en lecture, même si l'on avait mis en pause avant de sauter à la fin
  salonMod!.showWatchArrival({ racine: hudFinish, titre: watchTitle(w.entry.name, w.entry.ms), ms: race.finishMs, onReplay: () => restartWatch(0), onRace: () => raceAgainstWatched() });
  document.body.classList.add("finished");
  showBanner(t("revoir.arrivee.titre"), 2.5);
  gameAudio.play("finish");
}

/** Le tour à revoir : le premier du classement (jour ou session), sinon ton propre record de ce circuit. */
async function loadWatchEntry(): Promise<WatchEntry | null> {
  if (salon) {
    const g = await salon.bestGhost();
    return g ? { name: g.name, ms: g.ms, splits: g.splits, replay: g.replay, simVersion: g.simVersion, mode: "salon", label: t("salon.premier", { nom: g.name }), color: salonMod!.GHOST_COLORS[0]!, voiture: lireChoix(g.voiture) ?? undefined } : null;
  }
  if (online.enabled) {
    const c = await online.remoteGhost("first");
    if (c?.source?.replay) return { name: c.name ?? t("revoir.premierNom"), ms: c.source.ms, splits: c.source.splits, replay: c.source.replay, simVersion: c.source.simVersion ?? 0, mode: "first", label: t("course.fantome.premier", { nom: c.name ?? "" }), color: salonMod!.MY_GHOST_COLOR, voiture: c.source.voiture };
  }
  if (best?.replay) return { name: getName() ?? t("commun.toi"), ms: best.ms, splits: best.splits, replay: best.replay, simVersion: best.simVersion ?? 0, mode: "mine", label: t("course.fantome.tonRecord"), color: salonMod!.MY_GHOST_COLOR, voiture: best.voiture };
  return null;
}

// --- Boucle : simulation à pas fixe, rendu interpolé ------------------------------------------
let last = performance.now();
/** Accueil ouvert : la caméra tourne lentement autour de la voiture au départ (temps écoulé, en secondes). */
let homeSpin = 0;
let lastHomeRender = 0;
let camYaw = 0;
/** Part « en vol » de la caméra ∈ [0, 1] (lissée) : 1 = elle suit la direction du déplacement. */
let airMix = 0;
/** En l'air depuis plus de ça (sous-pas), la voiture vole pour de bon (une bosse ou un frôlement de paroi ne compte pas). */
const AIR_HOP_SUBSTEPS = 12;
const hudFreeze = $("freeze");
/** Temps passé dans `renderer.render` (ms cumulées, images) : mesure du coût du rendu (`__cdj.render`). */
const renderCost = { ms: 0, frames: 0 };
/** Idem, seulement avec l'accueil ouvert (mesure du coût de la scène en fond : `__cdj.render.home`). */
const homeCost = { ms: 0, frames: 0 };
let camBaseY = 0;
let snapCamera = true;
const camPos = { x: 0, y: 0, z: 0 };
// Orientation de la voiture et du fantôme sur la paroi d'une cuve (lot 18) : normale lissée, caméra qui penche avec elle.
const carPose = new CarPose();
const ghostPose3d = new CarPose();
const camLift = new Vector3();
// Vue capot : l'œil dans le repère de la voiture, et le regard « rivé à la caisse » (axe +z de la voiture = −z de la caméra).
const hoodEye = new Vector3();
const hoodBody = new Quaternion();
const FACE_FORWARD = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.PI);
const lerp =(a: number, b: number, t: number) => a + (b - a) * t;

// Caméras (touche C / bouton Vue de la manette / bouton 🎥 du toucher) : proche, loin, capot (`cameras.ts`).
let cameraIndex = 0;
try {
  cameraIndex = cameraIndexOf(gameStorage().getItem("cdj:camera"));
} catch {
  /* stockage indisponible : caméra proche */
}
// `?camera=proche|loin|capot` (lot 23) : impose la caméra au chargement, sans toucher au choix mémorisé.
if (params.has("camera")) cameraIndex = cameraIndexOf(params.get("camera"));
syncCameraButton();
syncGhostButton();

function cycleCamera() {
  if (watch) {
    // Spectateur : proche, loin, capot, puis la caméra libre autour de la voiture.
    const next = nextWatchCamera(cameraIndex, freeCam, CAMERAS.length);
    cameraIndex = next.index;
    setFreeCamera(next.free);
    showBanner(freeCam ? t("course.camera.libre") : t(`course.camera.${CAMERAS[cameraIndex]!.name}`), freeCam ? 2.2 : 1, true);
    return;
  }
  cameraIndex = nextCameraIndex(cameraIndex);
  try {
    gameStorage().setItem("cdj:camera", CAMERAS[cameraIndex]!.name);
  } catch {
    /* tant pis */
  }
  showBanner(t(`course.camera.${CAMERAS[cameraIndex]!.name}`), 1, true);
}

// Indicateur d'effets (HUD) : super turbo, turbo, moteur coupé, et revêtement quand ce n'est pas la route.
const hudFx = $("fx");
const fxSample = createSurface();
const SURFACES_HUD = new Set(["dirt", "ice", "grass", "sand", "gravel", "snow", "turf", "sled"]);
let fxShown = "";
/** Lot 58 : l'effet vu à l'image d'avant — un effet qui commence s'annonce au milieu de l'écran (retour de Nathan du 08/11/2026). */
let fxVu = 0;
/** Lot TM1 : « Rebond ! » au milieu de l'écran (hors de la fonction du pas, où `t` est l'heure). */
const annoncerRebond = () => showBanner(t("course.annonce.rebond"), 1);
function updateEffects() {
  const parts: string[] = [];
  let cut = false;
  if (race && phase !== "countdown") {
    const c = race.car;
    if (c.fx !== fxVu) {
      if (c.fx === FX_BROKEN) showBanner(t("course.annonce.casse"), 1.4);
      else if (c.fx) {
        showBanner(t(`course.annonce.${EFFETS[c.fx]}`), 2);
        if (c.fx === FX_SLIPPERY) gameAudio.play("glisse"); // lot TM1
      }
      else if (fxVu !== FX_BROKEN) showBanner(t("course.annonce.finEffet"), 1, true);
      fxVu = c.fx;
    }
    if (c.cut) {
      parts.push(t("course.effet.moteurCoupe"));
      cut = true;
    }
    // Lot 58 : l'effet d'un bloc à effet et le temps qu'il lui reste (« Freins coupés 2,4 s ») ; une voiture fragile cassée le dit.
    if (c.fx) {
      // Lot TM1 : un effet sans durée (la plaque glissante) dure jusqu'au prochain point de passage ou à la plaque verte : le HUD le dit au lieu d'un compte à rebours.
      parts.push(c.fxTicks < 0 ? t(`course.effet.${EFFETS[c.fx]}Jusque`) : t(c.fx === FX_BROKEN ? "course.effet.casse" : `course.effet.${EFFETS[c.fx]}`, { s: fNombre(c.fxTicks / TICK_RATE, 1) }));
      cut = true;
    }
    if (c.turbo > 0) parts.push(t("course.effet.superTurbo"));
    else if (c.boost > 0) parts.push(t("course.effet.turbo"));
    if (c.grounded) {
      race.world.sample(c.x, c.z, fxSample);
      if (SURFACES_HUD.has(fxSample.kind)) parts.push(t(`course.sol.${fxSample.kind}`));
    }
  }
  const text = parts.join(" · ");
  if (text !== fxShown) {
    fxShown = text;
    hudFx.textContent = text;
    hudFx.dataset.cut = cut ? "1" : "0";
  }
}

function stepOnce(input: CarInput) {
  lastInput = input;
  const respawnsBefore = race ? race.respawns : 0;
  if (session) {
    session.step(input); // course + enregistrement des commandes + fantôme, ensemble
    ghostField?.step(); // Salon : les fantômes des autres, au même pas
  } else {
    copyCar(car, previous);
    stepCar(car, input, FLAT_WORLD, carParams);
  }
  // Choc et réception : lecture seule de la vitesse avant / après le pas (jamais d'effet sur la simulation).
  if (!race || race.respawns === respawnsBefore) {
    const t = performance.now();
    if (impactFelt(carSpeed(previous), carSpeed(car)) && t - lastImpactAt > IMPACT_COOLDOWN_MS) {
      lastImpactAt = t;
      if (touchPad) vibrate(touchPad.settings, 40);
      const strength = Math.min(1, (carSpeed(previous) - carSpeed(car)) / 8);
      shake = Math.max(shake, (0.35 + 0.5 * strength) * fx.secousseMur); // lot TCG1 : dosée
      if (t - lastImpactSoundAt > 120) {
        lastImpactSoundAt = t;
        gameAudio.play("impact", strength);
      }
    }
    // Lot TM1 : la plaque rebond — la voiture est lancée vers le haut sur la bande (lecture seule : l'impulsion est dans la simulation).
    if (race && car.vy - previous.vy > 4 && car.vy >= carParams.fxBounceSpeed - 0.01) {
      race.world.sample(car.x, car.z, fxSample);
      if (fxSample.fx === FX_BOUNCE) {
        effects.rebond(car.x, car.y, car.z);
        gameAudio.play("rebond");
        annoncerRebond();
        shake = Math.max(shake, 0.25 * fx.secousseSaut);
      }
    }
    if (previous.grounded === 0 && car.grounded === 1 && previous.vy < -3) {
      // Lot 19 : la qualité de la réception (part de la vitesse gardée au contact) règle le son et la secousse ; lecture seule.
      const strength = Math.min(1, -previous.vy / 14);
      const quality = landingQuality(carSpeed(previous), carSpeed(car));
      lastLanding = { strength, quality };
      effects.landing(car.x, car.y, car.z, strength);
      gameAudio.play("land", strength, quality);
      shake = Math.max(shake, (0.2 + 0.7 * strength) * (1 + 0.6 * (1 - quality)) * fx.secousseSaut); // lot TCG1 : dosée
    }
  }
}

/**
 * Gelé : pause, archives ouvertes, ou (au toucher) réglages ouverts. Avec l'accélérateur automatique, la voiture ne doit pas
 * rouler pendant qu'on lit une fenêtre ; et aux archives (lot 13) on ne dessine des miniatures que si la course ne tourne pas :
 * le chrono compte des pas de simulation, donc geler ne coûte rien au temps de course (exact).
 */
function isFrozen(): boolean {
  return paused || homeOpen || garageOuvert() || !!pageFigures?.ouvert() || !hudArchive.hidden || !!settingsPanel?.isOpen() || howto.isOpen() || salon?.state === "podium" || salon?.state === "switching" || watchWait || !!watch?.paused;
}

// Lot D2 : l'onglet périmé (`versionJeu.ts`, module à la demande qui se démarre seul : la version du jeu contre celle du serveur avant la course, jamais pendant).
const versionJeu = import("./versionJeu").then((m) => {
  m.demarrer({ base: apiBase(), restreint: isRestricted(location.search) });
  return m;
});

// Lot N2 : le message en direct (`annonceUi.ts`, chargé à la demande la première fois qu'il a le droit d'être là). Accueil, arrivée et pause seulement : pendant une course (décompte compris) et sur tout
// autre écran la surveillance est suspendue (plus de minuterie ni de lecture du réseau) ; sans serveur, en démonstration, dans le Salon, un scénario ou une rediffusion : jamais chargé.
const annonceBase = apiBase();
const annonceOk = annonceAutorisee(annonceBase, DEMO_BASE, scenario !== "jour", watchWanted);
let annonceVue: EcranAnnonce | null = null;
let annonceDemandee = false;
let annonce: PiloteAnnonce | null = null;
function suivreAnnonce(): void {
  const autre = garageOuvert() || !!pageFigures?.ouvert() || !hudArchive.hidden || !!settingsPanel?.isOpen() || howto.isOpen() || boardScreen.isOpen() || watchWait || !!watch;
  const e = ecranAnnonce(autre, homeOpen, paused, phase === "finished");
  if (e === annonceVue) return;
  annonceVue = e;
  if (annonce) annonce.ecran(e);
  else if (e && !annonceDemandee) {
    annonceDemandee = true;
    void import("./annonceUi").then((m) => (annonce = m.demarrerAnnonce({ base: annonceBase!, stockage: gameStorage(), langue: langueCourante, surLangue: onLangue, traducteur: traducteurDuSocle })).ecran(annonceVue), () => undefined);
  }
}

/**
 * Lot TM2 — les obstacles animés : leur rendu se charge à la demande (un circuit qui en porte), se rattache à la scène qui change (palier, qualité), s'anime sur l'horloge du circuit ;
 * un « tic » marque le changement de feu des obstacles proches (aucun texte à l'écran à l'approche : il cachait la route sur téléphone). Présentation seule.
 */
function suivreObstacles(tick: number) {
  if (!track) return;
  if (obstaclesPour !== track) {
    if (obstaclesVue) {
      obstaclesVue.liberer();
      obstaclesVue = null;
    }
    obstaclesPour = track;
    if (obstaclesOf(track).length === 0) return;
    const pour = track;
    obstaclesDemandes = pour;
    void import("./scene/obstaclesJeu").then((m) => {
      if (obstaclesDemandes !== pour || obstaclesPour !== pour) return;
      obstaclesVue = m.creerObstacles(pour);
    });
    return;
  }
  const vue = obstaclesVue;
  if (!vue) return;
  if (vue.groupe.parent !== view.scene) view.scene.add(vue.groupe);
  vue.animer(tick);
  if (!race || phase !== "racing" || isFrozen()) return;
  const now = performance.now();
  vue.obstacles.forEach((e, i) => {
    const d = Math.hypot(e.x - car.x, e.z - car.z);
    if (d < 80) {
      const avant = obstaclesSignaux.get(i);
      obstaclesSignaux.set(i, e.signal);
      if (avant !== undefined && avant !== e.signal && now - obstaclesFeuAt > 150) {
        obstaclesFeuAt = now;
        gameAudio.play("feu", e.signal);
      }
    }
  });
}

function frame(now: number) {
  if (annonceOk) suivreAnnonce();
  salon?.tick(); // Salon : compte à rebours, fin de session, podium, bascule
  if (reconstructeur.enAttente()) void reconstructeur.essayer(); // un autre palier demandé : reconstruit à l'accueil, à la pause, à l'arrivée, au podium (jamais en course)
  suivrePost(); // lot 47 : la chaîne de post-traitement suit la scène (allumée ou éteinte à l'arrêt seulement)
  poserDecorArrive(); // lot 44 : le décor du thème arrivé, posé à l'arrêt seulement
  garage.tick(); // la voiture choisie, chargée à la demande, remplace la civile hors course ; son palier suit la qualité ; la Nuit
  const frozen = isFrozen();
  if (dayCardShown) hudDayCard.hidden = phase !== "countdown";
  const manualTicksNow = manual ? manualTicks : 0;
  manualTicks = 0;
  const brut = manual ? manualTicksNow * DT : frozen ? 0 : Math.min((now - last) / 1000, 0.5) * timeScale * (watch ? watch.speed : 1); // borne : pas de spirale après un onglet en pause ; 0,5 s : la course reste à l'heure jusqu'à 2 images/s (téléphone lent, rendu logiciel)
  const frameMs = now - last;
  last = now;
  // Lot TCG1 : le ralenti de l'arrivée ralentit tout ce qui bouge (la voiture qui freine après la ligne, les particules) ; il dure `ralenti` secondes de temps réel.
  if (ralenti >= 0 && (ralenti += brut) >= fx.ralenti) finRalenti();
  const elapsed = ralenti >= 0 ? brut * fx.ralentiVitesse : brut;
  if (homeOpen) homeSpin += Math.min(frameMs, 100) / 1000;
  suivreQualite(frameMs); // lot 45 : la mesure de l'accueil (règle automatique) et le réglage « Qualité graphique », hors course
  surveillerCourse(frameMs, frozen); // lot 50 : la règle surveille la course (rien n'y change : la descente attend l'arrêt)
  const travail = travailImage;
  travailImage = null;
  // Lot Q1 : le régulateur décide sur le travail de rendu par image, non sur l'intervalle seul (un appareil bridé à 30 images/s n'est pas lent) ; la scène, elle, ne suit qu'en Auto.
  if (!frozen && !manual && governor.observe(frameMs, travail)) {
    effects.quality = governor.level;
    syncSceneQuality(); // qualité basse : décor, ombres et halos allégés (Auto, téléphone lent)
    if (settingsPanel?.isOpen()) settingsPanel.sync();
  }
  if (!manual && !document.hidden && bridage.observe(frameMs, travail ?? 0)) {
    homeUi.bridage(bridage.bride);
    if (settingsPanel?.isOpen()) settingsPanel.sync();
  }

  if (pendingSeek !== null && watch) {
    const target = tickAt(pendingSeek, watch.total);
    pendingSeek = null;
    restartWatch(target);
  }
  const { input, restart, camera: nextCamera, pause: togglePause } = controls.poll();
  if (togglePause) setPaused(watch ? !watch.paused : !paused);
  if (nextCamera) cycleCamera();
  if (restart) startAttempt();
  else if (watch) {
    /* spectateur : aucune commande de conduite (la voiture suit la rediffusion) */
  } else if (input.respawn && frozen) {
    /* pas de reprise pendant la pause : elle s'appliquerait en reprenant */
  } else if (input.respawn) {
    if (race) pendingRespawn = true;
    else startAttempt(); // sol plat : « reprise » = retour au départ
  }

  if (watchWait) {
    /* Salon, spectateur : on attend le premier temps de la session */
  } else if (phase === "countdown" && touchUi?.loading()) {
    /* lot 52 : le mode de direction choisi (glissière, volant, gyroscope) se charge, ou le joueur répond à l'autorisation du capteur : le décompte attend */
  } else if (phase === "countdown") {
    if (!touchBegun) {
      touchBegun = true;
      touchPad?.begin(); // le gyroscope prend son neutre pendant le décompte
    }
    countdown -= elapsed;
    if (countdown <= 0) {
      phase = "racing";
      accumulator = 0;
      if (effetsMod && !salon && piecesCourantes && !settings.reduire) effetsMod.departFumee(effects); // lot TCG11d : la fumée du départ
      const hadNotice = !!salonNoticePending;
      touchPad?.go();
      const grand = sensations?.go(t("course.depart")); // lot TCG1 : « GO! » en très grand
      if (salonNoticePending || !grand) showBanner(salonNoticePending || t("course.depart"), salonNoticePending ? 5 : 0.9, hadNotice);
      salonNoticePending = "";
      if (touchPad && !watch && !hadNotice) showAide(hintText(touchPad.settings), 6); // l'aide de départ : une ligne sous la bande, jusqu'au premier appui sur le gaz
      gameAudio.play("go");
    } else {
      if (!sensations?.decompte(countdown)) showBanner(String(Math.ceil(countdown)), 0.2); // lot TCG1 : le grand décompte
      if (Math.ceil(countdown) !== lastCountdown) {
        lastCountdown = Math.ceil(countdown);
        if (!frozen) gameAudio.play("countdown", lastCountdown);
      }
    }
  } else if (manual) {
    for (let i = 0; i < manualTicksNow && !frozen; i++) {
      stepOnce(autoplay ? autoplay.next() : pendingRespawn ? input : { ...input, respawn: 0 });
      pendingRespawn = false;
    }
    accumulator = 0;
  } else {
    accumulator += elapsed;
    while (accumulator >= DT) {
      stepOnce(autoplay ? autoplay.next() : pendingRespawn ? input : { ...input, respawn: 0 });
      pendingRespawn = false;
      accumulator -= DT;
    }
  }
  const alpha = phase === "countdown" ? 0 : accumulator / DT;
  // Feux de départ (lot 43) : l'affichage lit l'état du décompte, rien de plus (le départ ne dépend que de `countdown`).
  view.feux?.(etatFeux(phase, countdown, COUNTDOWN_S));
  // Lot 51 : le chronomètre du portique montre le temps de la course en cours (lecture seule, comme les feux) : 0 au décompte, au « recommencer » et sans course.
  view.chrono?.(race && phase !== "countdown" ? raceElapsedMs(race) / 1000 : 0);
  if (compteurImages) {
    // Lot 45 : le palier choisi (et s'il est en train d'être mesuré), pour Nathan sur son téléphone.
    compteurImages.etiquette = `${[reconstructeur.palier(), ...reconstructeur.plus()].join("+")} · ${settings.graphismes}${mesureEnCours() ? " · mesure" : ""}`;
    compteurImages.image(now, frozen ? "pause" : phase);
  }

  if (race) {
    if (race.splits.length > shownSplits) {
      shownSplits = race.splits.length;
      renderSplits(); // la plaque du point de contrôle porte l'écart : plus d'annonce par-dessus la route
      const proche = !watch && fantomes ? fantomes.ecart(shownSplits, race.splits[shownSplits - 1]!) : null; // lot 55 : l'écart avec le fantôme choisi le plus proche, une ligne de 3 s
      if (proche) showBanner(proche, 3, true);
      if (touchPad) vibrate(touchPad.settings, 25);
      // Lot TCG1 : vert en avance sur la référence (le fantôme suivi, sinon le record), rouge en retard ; l'écart en grand, la série, le carillon qui monte.
      const pcMs = race.splits[shownSplits - 1]!;
      const pcRef = watch ? undefined : (ghostSource ?? best)?.splits[shownSplits - 1];
      const devant = pcRef === undefined ? null : pcMs <= pcRef;
      const serie = sensations?.pointDeControle(track?.gates[shownSplits - 1], devant, watch ? null : pcRef === undefined ? fTemps(pcMs) : fEcart(pcMs - pcRef), (n) => t("course.serie", { n })) ?? 0;
      effects.checkpoint(car.x, car.y, car.z, devant === null ? undefined : devant ? [0.35, 1, 0.45] : [1, 0.3, 0.25]);
      gameAudio.play("checkpoint", devant ? demiTonsCarillon(serie, fx.carillonPas) : 0);
    }
    if (race.fallTicks > 0 && !wasFalling) {
      // Chute (lot 17) : la voiture a quitté la route par le bas ; la reprise suit après FALL_TICKS pas.
      showBanner(t("course.chute"), 1.1, true);
      gameAudio.play(scenePalette === "volcan" ? "lave" : scenePalette === "lagon" ? "eau" : "fall"); // lot TT1 : au Volcan, le grésillement de la lave
      if (touchPad) vibrate(touchPad.settings, 60);
    }
    wasFalling = race.fallTicks > 0;
    if (race.hits !== lastHits) {
      // Lot TM2 : la voiture a touché un obstacle : arrêtée net, replacée devant lui (lecture seule : tout est dans la simulation).
      lastHits = race.hits;
      session?.cutInterpolation();
      snapCamera = true;
      shake = Math.max(shake, 0.9 * fx.secousseMur);
      effects.landing(car.x, car.y, car.z, 0.9);
      gameAudio.play("obstacle");
      if (touchPad) vibrate(touchPad.settings, 80);
      showBanner(t("course.obstacle.touche"), 1.6, true);
    }
    if (race.respawns !== lastRespawns) {
      lastRespawns = race.respawns;
      session?.cutInterpolation(); // pas d'interpolation à travers une téléportation
      snapCamera = true;
      gameAudio.play("respawn");
    }
    if (race.finishMs >= 0 && phase === "racing") finishRun();
    setTimerText(phase === "countdown" ? fTemps(0) : fTemps(raceElapsedMs(race)));
    syncCalqueHud((phase === "racing" || phase === "countdown") && !frozen);
    // Le chrono part au « PARTEZ ! », voiture immobile ou non (comme sur Trackmania) : si le joueur n'a pas bougé, on lui dit quoi faire.
    if (phase === "racing" && !frozen && !idleHintShown && !watch && race.splits.length === 0 && carSpeed(car) < 0.5 && raceElapsedMs(race) > 2500) {
      idleHintShown = true;
      showAide(t(touchMode ? "course.chronoTourne.tactile" : "course.chronoTourne.clavier"), 4);
    }
  } else {
    setTimerText("");
    syncCalqueHud(false);
  }
  // Lot TCG3 : les consignes du tutoriel lisent la course (lecture seule) ; gelé, rien n'avance.
  if (tuto && phase !== "finished") imageTutoriel(frozen, frozen ? 0 : elapsed);

  if (bannerTimer > 0) {
    bannerTimer -= elapsed;
    if (bannerTimer <= 0) hudBanner.textContent = "";
  }
  if (aideTimer > 0) {
    if (aideFraiche) aideFraiche = false;
    else aideTimer -= elapsed;
    if (aideTimer <= 0 || (!frozen && !watch && phase === "racing" && input.throttle > 0)) clearAide();
  }
  syncIntro();
  syncRang();
  suivreObstacles(race ? previous.tick + (car.tick - previous.tick) * alpha : 0);

  const x = lerp(previous.x, car.x, alpha);
  const y = lerp(previous.y, car.y, alpha);
  const z = lerp(previous.z, car.z, alpha);
  const yaw = previous.yaw + wrapAngle(car.yaw - previous.yaw) * alpha;
  const speed = carSpeed(car);
  // Lot 19 : en l'air la caisse garde sa rotation ; le frein la fige. Petit indicateur discret tant que le frein agit (présentation seule).
  const freezing = phase === "racing" && !frozen && !car.grounded && car.air > AIR_HOP_SUBSTEPS && lastInput.brake > 0 && freinOuvert(car);
  if (freezing !== hudFreeze.classList.contains("on")) hudFreeze.classList.toggle("on", freezing);

  // Voiture : tangage et roulis de la caisse calculés par la simulation (suspension), en pentes → angles ;
  // roues : chacune suit le sol sous elle (lecture seule du monde), tourne avec la vitesse et braque.
  readTelemetry(car, race ? race.world : FLAT_WORLD, tel);
  if (race?.murs && race.murs.section >= 0) moduleMurs()?.telemetrie(car, tel, race.murs.car);
  // Vibreur (lot 21) : petite vibration (téléphone) et frémissement de la caméra tant qu'une roue roule dessus ; présentation seule.
  if (tel.kerb > 0 && tel.speed > 8 && phase === "racing" && !frozen) {
    shake = Math.max(shake, 0.08 + 0.03 * tel.kerb);
    if (touchPad && now - lastKerbBuzz > 160) {
      lastKerbBuzz = now;
      vibrate(touchPad.settings, 12);
    }
  }
  const pitchS = lerp(previous.pitch, car.pitch, alpha);
  const rollS = lerp(previous.roll, car.roll, alpha);
  carMesh.position.set(x, y, z);
  carPose.follow(car.nx, car.ny, car.nz, elapsed, snapCamera, race?.murs && race.murs.section >= 0 ? CAMERA_ROLL_FOLLOW_MUR : undefined);
  carPose.apply(carMesh, pitchS, yaw, rollS);
  if (race?.murs) moduleMurs()?.orienterDansLaBoucle(race.track, carMesh, car, carPose); // lot TCG11 : la caisse à l'envers dans un looping
  const wheelFollow = 1 - Math.exp(-30 * elapsed);
  for (let i = 0; i < 4; i++) {
    const ground = tel.wheels[i]!.ground;
    // Sur une paroi, les roues sont dans le plan de la caisse : pas de débattement à rendre.
    const target = tel.tilt > 0 ? 0 : ground < NO_GROUND / 2 ? 1 : y + WHEEL_F[i]! * pitchS + WHEEL_L[i]! * rollS - ground;
    wheelDroop[i] = wheelDroop[i]! + (target - wheelDroop[i]!) * wheelFollow;
  }
  wheelPose.forward = tel.forward;
  wheelPose.steerAngle = -car.steer * steerLimit(tel.forward, carParams);
  wheelPose.braking = phase !== "countdown" && lastInput.brake > 0 && freinOuvert(car);
  wheelPose.dt = elapsed;
  carModel.update(wheelPose);
  let groundSum = 0;
  let groundN = 0;
  for (const w of tel.wheels) {
    if (w.ground > NO_GROUND / 2) {
      groundSum += w.ground;
      groundN++;
    }
  }
  const groundY = groundN ? groundSum / groundN : lastGround;
  lastGround = groundY;
  // Ombre : sous la voiture ; en l'air au-dessus d'un vide, à son point de réception prévu (lot 17) — pas d'ombre du tout si elle ne
  // retombe sur rien : c'est la chute.
  carShadow.visible = car.ny > 0.95; // sur une paroi, une tache posée à plat ne dirait rien
  if (race && !car.grounded && groundN < 4 && race.fallTicks === 0 && y - groundY > 1.5) {
    const landing = predictLanding(race.world, car, carParams);
    if (landing) placeShadow(carShadow, landing.x, landing.z, yaw, landing.y, Math.min(6, 1 + landing.t * 4));
    else carShadow.visible = false;
  } else {
    placeShadow(carShadow, x, z, yaw, groundY, y - groundY);
  }

  // Fantôme : la rediffusion du meilleur temps, interpolée comme la voiture.
  const ghost = session?.ghost;
  ghostMesh.visible = !!ghost && (!campagneCtl || settings.fantomesCampagne);
  if (ghost) {
    const gc = ghost.race.car;
    const gp = ghost.previous;
    ghostMesh.position.set(lerp(gp.x, gc.x, alpha), lerp(gp.y, gc.y, alpha), lerp(gp.z, gc.z, alpha));
    ghostPose3d.follow(gc.nx, gc.ny, gc.nz, elapsed);
    ghostPose3d.apply(ghostMesh, lerp(gp.pitch, gc.pitch, alpha), gp.yaw + wrapAngle(gc.yaw - gp.yaw) * alpha, lerp(gp.roll, gc.roll, alpha));
    if (ghost.race.murs) moduleMurs()?.orienterDansLaBoucle(ghost.race.track, ghostMesh, gc, ghostPose3d);
    ghostPose.forward = forwardSpeed(gc);
    ghostPose.steerAngle = -gc.steer * steerLimit(ghostPose.forward, carParams);
    ghostPose.dt = elapsed;
    ghostModel.update(ghostPose);
  }

  // Étiquettes des fantômes du Salon : taille constante à l'écran (la caméra de l'image précédente suffit).
  const oeilFantomes = { x: camera.position.x, y: camera.position.y, z: camera.position.z, pixelAtOneMeter: Math.tan((camera.fov * Math.PI) / 360) / window.innerHeight, clearance: CAMERAS[cameraIndex]!.mount ? HOOD_GHOST_CLEARANCE : 0 };
  ghostField?.place(alpha, elapsed, oeilFantomes);
  // Lot TCG4 : les fantômes des médailles et le dépassement ; présentation seule. Lot TCG4b : de vraies courses, rejouées au même pas que la tienne et interpolées comme ta voiture.
  campagneCtl?.image({
    pas: race ? race.car.tick : 0,
    alpha,
    dt: elapsed,
    x: car.x,
    y: car.y,
    z: car.z,
    enCourse: phase === "racing" && !frozen,
    caches: garageOuvert() || homeOpen,
    oeil: oeilFantomes,
  });

  // Démo : on change de caméra de temps en temps, et on repart après l'arrivée.
  if (demo) {
    demoClock += elapsed;
    if (demoClock > 7) {
      demoClock = 0;
      cameraIndex = nextCameraIndex(cameraIndex);
    }
    if (phase === "finished" && demoTimer > 0 && (demoTimer -= elapsed) <= 0) startAttempt();
  }

  // Caméra poursuite : cap, hauteur et position suivent la voiture avec un léger retard ; le champ de vision
  // s'ouvre avec la vitesse (sensation de vitesse).
  syncCameraButton();
  syncGhostButton();
  const rig = CAMERAS[cameraIndex]!;
  // Au-delà de la pointe du plat (lot 15) : champ de vision plus ouvert, caméra plus basse et plus en retard, petite vibration.
  const speedRatio = flatRatio(speed);
  const fastCam = speedCamera(speed);
  // Caméra stable en l'air (lot 19) : la caisse peut tourner sur elle-même, la caméra suit alors la direction du déplacement, pas le cap.
  airMix += ((!car.grounded && car.air > AIR_HOP_SUBSTEPS ? 1 : 0) - airMix) * (1 - Math.exp(-6 * elapsed));
  const heading = speed > 8 ? Math.atan2(car.vx, car.vz) : yaw;
  const viewYaw = yaw + wrapAngle(heading - yaw) * airMix;
  if (snapCamera) {
    camYaw = viewYaw;
    camBaseY = y;
  }
  camYaw += wrapAngle(viewYaw - camYaw) * (1 - Math.exp(-rig.yawLag * elapsed));
  // En chute, la caméra reste où elle est : la voiture s'enfonce dans le vide sous le regard, sans que l'écran plonge avec elle.
  if (!(race && race.fallTicks > 0)) camBaseY += (y - camBaseY) * (1 - Math.exp(-8 * elapsed));
  const freeActive = !!watch && freeCam; // spectateur : caméra libre autour de la voiture
  const mount = freeActive ? undefined : rig.mount; // capot : la caméra est fixée à la carrosserie ; la vitesse ne la recule ni ne l'abaisse
  const hood = mount !== undefined;
  document.body.classList.toggle("cam-hood", hood);
  const back = rig.back + speedRatio * rig.backAtSpeed + (hood ? 0 : fastCam.back);
  // Sur la paroi d'une cuve, la caméra penche avec la voiture (en partie) : son « haut » est entre la verticale et la normale.
  const camUp = carPose.cameraUp;
  camLift.copy(camUp).multiplyScalar(rig.height - (hood ? 0 : fastCam.lower));
  const tx = x - Math.sin(camYaw) * back + camLift.x;
  const ty = camBaseY + camLift.y;
  const tz = z - Math.cos(camYaw) * back + camLift.z;
  const follow = snapCamera ? 1 : 1 - Math.exp(-(rig.posLag - (hood ? 0 : fastCam.lag)) * elapsed);
  camPos.x += (tx - camPos.x) * follow;
  camPos.y += (ty - camPos.y) * follow;
  camPos.z += (tz - camPos.z) * follow;
  snapCamera = false;
  // Secousse (chocs, réceptions) : décalage de la caméra qui s'éteint vite ; coupée avec `?shake=0`.
  shake *= Math.max(0, 1 - 7 * elapsed);
  // Vue capot : la secousse reste bien en deçà du jeu entre l'œil et la carrosserie (`HOOD_CLEARANCE`).
  const sh = (shakeScale * shake * 0.22 + (buzzAllowed(governor.level) ? shakeScale * feel * buzzAmplitude(speed) * 2 : 0)) * (hood ? 0.3 : 1);
  if (mount) {
    // L'œil est un point de la carrosserie : même position que la caisse (pas de retard, tangage et roulis compris), donc jamais à travers.
    carMesh.updateMatrixWorld();
    // Lot 40c : l'œil de la vue capot est propre à chaque voiture (un capot haut et plat demande un œil plus haut).
    const oeil = (carModel as { oeil?: { dy: number; dz: number } }).oeil;
    hoodEye.set(mount.x, mount.y + (oeil?.dy ?? 0), mount.z + (oeil?.dz ?? 0)).applyMatrix4(carMesh.matrixWorld);
    camPos.x = hoodEye.x;
    camPos.y = hoodEye.y;
    camPos.z = hoodEye.z;
  }
  camera.position.set(camPos.x + (Math.random() - 0.5) * sh, camPos.y + (Math.random() - 0.5) * sh, camPos.z + (Math.random() - 0.5) * sh);
  camera.up.copy(camUp);
  if (mount) {
    // Regard : le cap lissé de la caméra (horizon stable, en l'air le déplacement), mêlé à l'axe de la caisse (la route monte et descend
    // avec le capot) puis borné : la caisse peut tourner en l'air, le regard reste à moins de `HOOD_MAX_TILT` de son axe.
    camera.lookAt(hoodEye.x + Math.sin(camYaw) * rig.ahead, hoodEye.y - 0.35,hoodEye.z + Math.cos(camYaw) * rig.ahead);
    hoodBody.copy(carMesh.quaternion).multiply(FACE_FORWARD);
    camera.quaternion.slerp(hoodBody, (rig.bodyFollow ?? 0.6) * (1 - airMix * 0.75));
    const excess = camera.quaternion.angleTo(hoodBody) - HOOD_MAX_TILT;
    if (excess > 0) camera.quaternion.rotateTowards(hoodBody, excess);
  } else {
    camera.lookAt(x + Math.sin(camYaw) * rig.ahead + camUp.x * rig.lookHeight, camBaseY + camUp.y * rig.lookHeight, z + Math.cos(camYaw) * rig.ahead + camUp.z * rig.lookHeight);
  }

  if (race?.murs && !freeActive) moduleMurs()?.cameraBoucle(race.track, camera, car, x, y, z, elapsed, !!mount); // lot TCG11

  if (ralenti >= 0) {
    // Lot TCG1 : le ralenti de l'arrivée — la caméra part de derrière la voiture et tourne autour d'elle en s'éloignant un peu.
    const a = ralentiCap + ralenti * fx.orbite;
    const d = 8 + 1.5 * ralenti;
    camera.position.set(x - Math.sin(a) * d, y + 2.4 + 0.5 * ralenti, z - Math.cos(a) * d);
    camera.up.set(0, 1, 0);
    camera.lookAt(x, y + 1.6, z); // un peu au-dessus de la voiture : la gerbe de confettis est dans l'image
  }
  if (freeActive) {
    // Caméra libre : sur une sphère autour de la voiture (lacet et hauteur au doigt, distance à la molette), le regard sur elle.
    const o = orbitOffset(orbit.yaw, orbit.pitch, orbit.dist);
    camera.position.set(x + o.x, y + 1 + o.y, z + o.z);
    camera.up.set(0, 1, 0);
    camera.lookAt(x, y + 1, z);
  }
  if (homeOpen && homeUi.cadrer) homeUi.cadrer(x, y, z, frameMs); // lot TCG5 : le menu de CrazyGames tourne autour de la voiture
  else if (homeOpen) {
    // Accueil : la scène du jour est survolée lentement, la voiture au départ au centre. Présentation seule (la course est gelée).
    const o = orbitOffset(0.9 + homeSpin * (matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 0.14), 0.3, 15);
    camera.position.set(x + o.x, y + 1 + o.y, z + o.z);
    camera.up.set(0, 1, 0);
    camera.lookAt(x, y + 1.3, z);
  }
  if (garageOuvert()) {
    garageUi!.cadrer(x, y, z, elapsed * 1000); // lot 41 : le Garage tourne autour de la voiture
    ghostMesh.visible = false; // le fantôme du record attend au départ, dans la voiture : jamais au Garage (recalculé à chaque image)
  }
  if (ghostField) ghostField.group.visible = !garageOuvert(); // Salon : les fantômes des autres non plus
  // Étiquette au pseudo du tour regardé : masquée tout près de la caméra (vue capot).
  if (nameLabel) nameLabel.place(camera.position.distanceTo(carMesh.position), Math.tan((camera.fov * Math.PI) / 360) / window.innerHeight, 3.5);
  if (watch) watchUi?.update({ paused: watch.paused, speed: watch.speed, progress: progressOf(Math.min(car.tick, watch.total), watch.total), camera: freeCam ? "libre" : CAMERAS[cameraIndex]!.name });
  // Vue capot : un fantôme tout près de l'œil (départ côte à côte, dépassement) n'est pas dessiné, la caméra serait dans sa caisse.
  if (hood && ghostMesh.visible && ghostMesh.position.distanceToSquared(camera.position) < HOOD_GHOST_CLEARANCE * HOOD_GHOST_CLEARANCE) ghostMesh.visible = false;
  // Turbo : le champ de vision s'ouvre encore (coup de zoom arrière), puis revient.
  fovKick += ((car.turbo > 0 ? 7 : car.boost > 0 ? 4 : 0) - fovKick) * (1 - Math.exp(-5 * elapsed));
  // Lot TCG1 : un turbo qui commence (plaque, ou super turbo qui prend le relais) donne un coup de champ de vision, qui retombe en ≈ 0,5 s.
  const turboNow = car.turbo > 0 ? 2 : car.boost > 0 ? 1 : 0;
  if (turboNow > turboVu && phase === "racing") sensations?.turbo();
  turboVu = turboNow;
  const fov = Math.min(FOV_MAX, rig.fov + feel * (speedRatio * rig.fovAtSpeed + (hood ? fastCam.fov * 0.5 : fastCam.fov) + fovKick) + Math.min(1, feel) * (sensations?.coup ?? 0));
  if (Math.abs(camera.fov - fov) > 0.01) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }

  view.followGround(x, z);
  view.followCar(x, y, z, yaw, hood, (carModel as { phare?: { y: number; z: number } }).phare);
  view.setView(window.innerHeight * renderer.getPixelRatio(), camera.fov);
  effects.setViewport(window.innerHeight, camera.fov, renderer.getPixelRatio());
  effects.update({ dt: garageOuvert() ? Math.min(frameMs, 100) / 1000 : elapsed, x, y, z, yaw, tel, braking: wheelPose.braking, boost: car.boost > 0, turbo: car.turbo > 0, glisse: car.fx === FX_SLIPPERY, coupe: car.cut > 0, racing: phase !== "countdown" });
  // Lot TCG11b : flammes du turbo, traînée (rien sans pièces ; jamais pendant le décompte).
  // Au Garage, la course est figée (`elapsed` = 0) mais les flammes du bouton « Turbo » doivent vivre : le temps réel de l'image.
  if (piecesCourantes) {
    // Lot TCG11d : la fumée colorée, le départ, l'effet d'arrivée (réserves de particules du jeu) puis les accessoires de la voiture (néons, flammes, traînée, pétarades).
    const dtReel = Math.min(frameMs, 100) / 1000;
    effetsMod?.chaqueImage(effects, piecesVues()?.fumee ?? null, now / 1000, { x, y, z, yaw }, elapsed, dtReel, garageOuvert(), garage.driftMontre);
    const vitessePieces = phase === "countdown" ? 0 : carSpeed(car);
    const gaz = phase === "racing" ? Math.max(0, lastInput.throttle) / AXIS_MAX : 0;
    garage.animerPieces(garageOuvert() ? dtReel : elapsed, { vitesse: vitessePieces, boost: car.boost > 0, turbo: car.turbo > 0, gaz, regime: engineSound(vitessePieces, gaz).rpm, nuit: LOOKS[scenePalette].headlights > 0 ? 1 : 0.35, volume: settings.reduire ? 0 : gameAudio.settings.volume * gameAudio.settings.effects, echelle: (window.innerHeight * renderer.getPixelRatio()) / (2 * Math.tan((camera.fov * Math.PI) / 360)), camera: camera.position, reflets: voitureSoignee() && [renderer, scenePalette, reconstructeur.palier()] });
  }
  sensations?.frame(elapsed, x, z, race ? track?.gates[race.nextGate] : undefined, car.turbo > 0, phase === "racing" && !homeOpen);
  // Lot TCG2 : le bord de route vivant lit la voiture (position, au sol ou non) et son dosage ; lecture seule, un objet réutilisé.
  etatBord.x = x;
  etatBord.y = y;
  etatBord.z = z;
  etatBord.auSol = tel.grounded;
  etatBord.intensite = fx.bord;
  etatBord.densite = fx.bordDensite;
  etatBord.clignote = fx.clignotants > 0;
  view.bord?.(etatBord);
  gameAudio.ext?.doser(fx); // lot TCG1 : le dosage des bruitages (panneau `?debug&fx`)
  gameAudio.update({
    speed,
    // Lot 58 : sous le régulateur, le moteur tient la vitesse tout seul (on l'entend appuyer, quoi que fasse le pied).
    throttle: car.fx === FX_CRUISE ? REGULATEUR_GAZ : lastInput.throttle / AXIS_MAX,
    brake: lastInput.brake > 0 && freinOuvert(car),
    slide: tel.slide,
    grounded: tel.grounded,
    surface: tel.surface,
    kerb: tel.kerb,
    boost: car.boost > 0,
    turbo: car.turbo > 0,
    cut: car.cut > 0,
    active: phase === "racing" && !frozen && !manual,
  });
  musique.baisser(phase === "racing" && !frozen && !manual ? MUSIQUE_EN_COURSE : 1);
  // Lignes de vitesse au-delà de 75 % de la pointe, éclair du point de contrôle.
  const lines = Math.min(0.6, speedLinesOpacity(speed, car.turbo > 0) * feel);
  hudLines.style.opacity = phase === "countdown" ? "0" : lines.toFixed(2);
  // Voile de la chute : il monte pendant les FALL_TICKS pas de la chute, et s'efface vite à la reprise.
  const veilTarget = race && race.fallTicks > 0 ? Math.min(1, (race.fallTicks / FALL_TICKS) * 1.25) : 0;
  fallVeil += (veilTarget - fallVeil) * (1 - Math.exp(-(veilTarget > fallVeil ? 14 : 7) * elapsed));
  hudFall.style.opacity = fallVeil < 0.01 ? "0" : fallVeil.toFixed(2);
  setSpeedText(formatSpeed(speed, settings.unit));
  const speedLevelNow = String(speedLevel(speed));
  if (hudSpeed.dataset.level !== speedLevelNow) hudSpeed.dataset.level = speedLevelNow; // jaune, orange puis rouge au-delà de la pointe
  updateEffects();
  // Accueil ouvert : la scène tourne derrière, mais à 30 images par seconde (20 sur téléphone) : c'est un décor, pas une course.
  // Lot TCG5 : le menu et le Garage tournent autour de la voiture, de près : 20 images par seconde s'y voient saccader, ils restent à 30.
  const homeSkip = homeOpen && !mesureEnCours() && lastHomeRender > 0 && now - lastHomeRender < (touchMode && !homeUi.cadrer && !garageOuvert() ? 48 : 31); // lot 45 : pas pendant la mesure
  if (!manual && !homeSkip) {
    // pas à pas (outil de test) : pas de rendu, seulement la simulation et l'interface
    const t0 = performance.now();
    // Lot 46 : la vie et le ciel (drapeaux, foule, écrans, particules, nuages) bougent sur le temps d'affichage de l'image, jamais sur l'état de la course.
    view.animer?.(now / 1000, camera, window.innerHeight * renderer.getPixelRatio());
    // Lot 47 : la chaîne dessine l'image (halo, étalonnage, FXAA) ; elle rend faux si elle n'a pas pu, ou n'existe plus : on dessine alors directement.
    if (!post?.dessiner(view.scene, camera, scenePalette, view.look.exposure)) renderer.render(view.scene, camera);
    travailImage = performance.now() - t0;
    renderCost.ms += travailImage;
    renderCost.frames++;
    if (homeOpen) {
      lastHomeRender = now;
      homeCost.ms += performance.now() - t0;
      homeCost.frames++;
    }
  }
  splash?.remove(); // premier rendu fait : on retire l'écran de chargement
  splash = null;
  if (manualWaiters.length) {
    const waiters = manualWaiters;
    manualWaiters = [];
    for (const done of waiters) done();
  }
}

// Un jour passé, avec un classement (API ou mode démo) : on l'ouvre comme une archive — le fantôme du premier au départ, le
// classement figé affiché. `G` change de fantôme comme d'habitude.
if (online.enabled && daily && !submitAllowed && params.get("ghost") !== "off") {
  void online.remoteGhost("first").then((choice) => {
    if (choice && phase !== "finished" && !tuning) setGhost(choice.mode, choice.source, { mode: choice.mode, name: choice.name });
    autoShowBoard();
  });
}
if (demo && track) {
  // La démo (`?demo`, le pilote boucle sur le circuit) : le pilote automatique est chargé à la demande (lot 36), pas dans le premier chargement.
  void import("./demoPilot").then(({ bestPilotRun }) => {
    demoReplay = bestPilotRun(track!);
    if (demoReplay) startAttempt();
  });
}

// --- Le socle par paliers (lot 39) ---------------------------------------------------------------------------------------------
// La scène se construit par `composer` (scene/socle.ts), au palier courant (aujourd'hui « existant », le seul branché). Un autre palier se demande
// (`reconstructeur.demander`) : ses modules se chargent à la demande, puis la scène est reconstruite **hors course seulement** (accueil, pause, arrivée,
// podium du Salon : `peutReconstruire`) ; la voiture, les fantômes et les effets passent dans la nouvelle (`adopterScene`), l'ancienne est libérée.
let scenePalette = paletteDepart ?? salon?.circuit.palette ?? daily?.palette ?? paletteEssai;

/** La scène du circuit affiché, refaite telle qu'elle est (autre langue ; lot TR1 : « Avant / Après »). */
const recomposer = () => track && adopterScene(composerOuDefaut(track, scenePalette, reconstructeur.palier(), reconstructeur.plus()));
rendu?.apres(carShadow, recomposer, params.has("debug"));

/** Lot TCG9 : avec le menu de CrazyGames, la scène suit l'écran — le décor fixe du menu à l'accueil, celui du circuit en course (refaite à l'arrêt, comme celle du Salon). */
function sceneDe(palette: PaletteName | undefined) {
  if (!menuMod || !daily || track !== daily.track || !palette || palette === scenePalette) return;
  scenePalette = palette;
  recomposer();
  suivreDecor(palette);
}

function adopterScene(next: TrackScene) {
  const old = view;
  next.scene.add(carMesh, carShadow, ghostMesh);
  if (ghostField) next.scene.add(ghostField.group);
  if (campagneCtl) next.scene.add(campagneCtl.fantomes);
  effects.attach(next.scene);
  sensations?.attach(next.scene);
  next.setQuality(niveauScene(), settings.shadows);
  next.reflets?.(renderer, carMesh); // lot 45 : la carte d'environnement de la nouvelle scène sur la voiture (ou retirée, au palier 1), avant que l'ancienne soit libérée
  view = next;
  if (post) void post.preparer(view.scene, camera, scenePalette); // lot 50 : les programmes de la nouvelle scène dans la cible, compilés à l'arrêt
  renderer.toneMappingExposure = view.look.exposure;
  view.setView(window.innerHeight * renderer.getPixelRatio(), camera.fov);
  (old as Partial<TrackScene>).dispose?.();
  decorDansVue = !poseurDe(view) || !!view.stats().decor;
}

// --- Le décor du palier 1, à la demande (lot 44) ------------------------------------------------------------------------------
// Le décor du thème est demandé dès que le thème est connu (`chargerDecor`) ; la scène se construit avec lui s'il est déjà là, sinon sans lui. Il s'ajoute
// ensuite à la scène (`poserDecor`) **seulement à l'arrêt** — accueil, pause, arrivée, podium du Salon (`peutReconstruire`, comme les paliers) : **jamais
// pendant une course ni pendant le décompte**. La scène suivante du Salon, construite d'avance pendant le podium, le reçoit de même.
/** Ce qui pose le décor dans une scène (l'arène plate et l'existant n'en ont pas). */
function poseurDe(v: typeof view) {
  return (v as Partial<TrackScene>).poserDecor?.bind(v);
}
let decorDansVue = !poseurDe(view) || !!view.stats().decor;
const etatDecor = { palette: scenePalette as PaletteName, poseMs: null as number | null, posePhase: null as string | null, poseDureeMs: 0, poseEnCourse: 0 };
const suivreDecor = (palette: PaletteName) => {
  if (etatDecor.palette === palette) return;
  Object.assign(etatDecor, { palette, poseMs: null, posePhase: null, poseDureeMs: 0 });
};
if (decorDansVue && poseurDe(view)) Object.assign(etatDecor, { poseMs: performance.now(), posePhase: "construction" });
/** À chaque image (une lecture de booléen la plupart du temps) : pose le décor arrivé, si le jeu est à l'arrêt. */
function poserDecorArrive() {
  const arret = isFrozen() || phase === "finished";
  // Au classement final du Salon, la scène affichée sera remplacée dans quelques secondes par la suivante : on ne lui ajoute rien (une saccade pour rien).
  const remplacee = salon?.state === "podium" || salon?.state === "switching";
  if (!decorDansVue && !remplacee) {
    const m = decorPret(scenePalette);
    if (m && arret) {
      if (phase === "racing" || phase === "countdown") etatDecor.poseEnCourse += isFrozen() ? 0 : 1;
      const debut = performance.now();
      poseurDe(view)!(m);
      if (post) void post.preparer(view.scene, camera, scenePalette); // lot 50 : le décor compilé à l'arrêt, pas à sa première apparition en course
      decorDansVue = true;
      view.setQuality(niveauScene(), settings.shadows);
      etatDecor.poseMs = performance.now();
      etatDecor.poseDureeMs = etatDecor.poseMs - debut;
      etatDecor.posePhase = homeOpen ? "accueil" : paused ? "pause" : phase === "finished" ? "arrivee" : "arret";
    }
  }
  if (prebuilt && arret && !prebuilt.decor) {
    const m = decorPret(prebuilt.palette);
    if (m) {
      prebuilt.scene.poserDecor?.(m);
      prebuilt.decor = true;
    }
  }
}

const reconstructeur = creerReconstructeur({
  palier: premierPalier,
  plus: premierPlus,
  // Lot 47 : pas pendant qu'un contexte WebGL perdu n'est pas revenu (la scène du palier 2 demande le moteur : carte d'environnement de la voiture).
  peutReconstruire: () => (isFrozen() || phase === "finished") && !contexteHS,
  construire: (palier, plus) => (track ? composer(track, scenePalette, palier, { ...optionsScene(), decor: decorPret(scenePalette) }, plus) : null),
  adopter: (scene, palier, plus) => {
    adopterScene(scene);
    postDemande = palier === "P3" && plus.includes("post"); // lot 47 : la chaîne suit la scène, allumée ou éteinte à l'arrêt par `suivrePost`
  },
});
// --- Lot 47 : le post-traitement du palier 3 (ordinateur) : halo, étalonnage, FXAA ---------------------------------------------------------------------------
// Il suit la scène : le palier 3 là où les passes sont permises (`postDemande`). **Il ne s'allume ni ne s'éteint en course** (`arretPost` : le moment où la scène peut
// se reconstruire) ; seule une panne ne peut pas attendre — la perte du contexte WebGL ou deux images où la chaîne n'a pas pu dessiner la coupent à l'instant (le jeu
// dessine alors directement, la course ne dépend pas de l'image) et le jeu redescend au palier 2 avec la vie et le ciel à la prochaine pause, en s'en souvenant.
let post: PostJeu | null = null;
/** Lot 50 : ce que dessine `post` — la chaîne, ou le mode copie (un moteur sans multi-échantillonnage de l'écran et sans la chaîne : la scène multi-échantillonnée dans
 * la cible de la chaîne, puis la tonalité seule). */
let modePost: "chaine" | "copie" | null = null;
let postDemande = premierPlus.includes("post");
/** Un contexte WebGL perdu n'est pas encore revenu. */
let contexteHS = false;
const arretPost = () => isFrozen() || phase === "finished";
const partiesPost = () => ({ halo: !coupesScene.includes("halo"), etalonnage: !coupesScene.includes("etalonnage"), anticrenelage: !coupesScene.includes("fxaa") });
/** Ce que la scène demande : la chaîne (palier 3, passes permises), sinon le mode copie si l'écran n'a pas de multi-échantillonnage (et des demi-flottants), sinon rien. */
const postVoulue = (): "chaine" | "copie" | null => (postDemande && postPermis() ? "chaine" : ecranSansMsaa && appareil.demiFlottants && !postCoupe && !contexteHS ? "copie" : null);
function creerPost(mode: "chaine" | "copie") {
  if (post || !moduleCible) return;
  const m = moduleCible;
  // Lot 50 : un moteur créé avec le multi-échantillonnage de l'écran (la chaîne demandée en cours de page) : la scène de la chaîne n'en fait pas (jamais deux).
  const forme = m.formeDuJeu(!ecranSansMsaa);
  post = new m.PostJeu(renderer, mode === "copie" ? m.COPIE : partiesPost(), couperPost, (r) => new m.ChainePost(r, forme));
  modePost = mode;
  void post.preparer(view.scene, camera, scenePalette); // les programmes compilés hors course (compileAsync)
}
function couperPost(raison: RaisonCoupure) {
  postCoupe = raison;
  post = null;
  modePost = null;
  if (raison === "contexte") {
    contexteHS = true;
    renderer.domElement.addEventListener("webglcontextrestored", () => (contexteHS = false), { once: true });
  }
  reconstructeur.demander("P2", GROUPE_VIE_CIEL);
  void import("./qualiteMesure").then((m) => {
    memoireQualite = m.apresCoupure(memoireQualite, Date.now(), pixelsEcran());
    garderQualite(memoireQualite);
  });
}
/** À chaque image : la chaîne (ou le mode copie) suit la scène, allumée ou éteinte à l'arrêt seulement. */
function suivrePost() {
  const voulu = postVoulue();
  if (voulu === modePost || !arretPost()) return;
  if (voulu && !moduleCible) {
    void PAS_DU_JEU.post!(); // le module, à la demande (le mode copie le demande aussi) : on reprend à l'image suivante
    return;
  }
  post?.lacher();
  post = null;
  modePost = null;
  if (voulu) creerPost(voulu);
}
// La page vient de se charger : pas de course, la scène du départ est déjà au palier 3 (ou le mode copie, dès que son module est là).
if (postVoulue() && moduleCible) creerPost(postVoulue()!);

// Lot 45 : la qualité graphique voulue au chargement, si ses modules n'étaient pas là à temps (1,5 s) : à la prochaine occasion hors course.
if (!sceneVoulue && premierPalier !== palierDepart) reconstructeur.demander(palierDepart, plusDepart);

// --- Lot 45 : la mesure de l'accueil et le réglage « Qualité graphique » ---------------------------------------------------------------------------------
/** Hors course : l'accueil, l'arrivée, le podium du Salon (jamais la pause d'une course en cours : le choix du joueur attend la fin de la course). */
const horsCourse = () => !track || homeOpen || phase === "finished" || salon?.state === "podium" || salon?.state === "switching";
function demanderNiveau(n: NiveauQualite) {
  const v = sceneDuNiveau(n);
  reconstructeur.demander(v.palier, v.plus);
}
function garderQualite(m: MemoireQualite) {
  try {
    gameStorage().setItem(QUALITE_KEY, JSON.stringify(m));
  } catch {
    /* stockage indisponible : on remesurera */
  }
}
// --- Lot 50 : la règle surveille aussi la course ----------------------------------------------------------------------------------------------------------------
// La médiane des images sur 5 s de course (`SurveillanceCourse`, à la demande) : au-delà du seuil, le jeu descend d'un cran — d'abord la chaîne, puis le palier — **à la
// prochaine occasion hors course** (accueil, arrivée, podium), et s'en souvient (`cdj:qualite`). En Auto seulement ; un autre choix garde sa scène, et les Réglages disent
// « Trop lourd pour cet appareil ». Essais (`?debug`) : `__cdj.qualite.ralentir(ms)` impose la durée des images vue par la surveillance.
let surveillance: import("./qualiteMesure").SurveillanceCourse | null | undefined = null;
let descenteProposee = false;
let imageCourseImposee: number | null = null;
function surveillerCourse(frameMs: number, frozen: boolean) {
  const enCourse = phase === "racing" && !frozen && !manual && !!track && !watch && !document.hidden;
  if (!enCourse) return surveillance?.interrompre();
  if (surveillance) {
    if (surveillance.image(imageCourseImposee ?? frameMs)) descenteProposee = true;
  } else if (surveillance === null) {
    surveillance = undefined; // en chargement
    void import("./qualiteMesure").then(
      (m) => (surveillance = new m.SurveillanceCourse()),
      () => (surveillance = null),
    );
  }
}
const NIVEAU_DU_PALIER: Partial<Record<Palier, NiveauQualite>> = { P1: 1, P2: 2, P3: 3 };
function appliquerDescente() {
  descenteProposee = false;
  const niveau = NIVEAU_DU_PALIER[reconstructeur.palier()];
  if (!niveau) return;
  const post = modePost === "chaine";
  void import("./qualiteMesure").then((m) => {
    memoireQualite = m.descenteCourse(memoireQualite, { niveau, post }, Date.now(), pixelsEcran());
    garderQualite(memoireQualite);
    if (settings.graphismes === "auto" && !sceneVoulue) demanderNiveau(memoireQualite.palier);
    settingsPanel?.sync();
  });
}

/** À chaque image : le réglage changé, appliqué hors course ; la mesure de l'accueil (Auto), qui monte ou descend d'un palier puis remesure. */
function suivreQualite(frameMs: number) {
  if (descenteProposee && horsCourse()) appliquerDescente();
  if (graphismesEnAttente && horsCourse()) {
    graphismesEnAttente = false;
    const fixe = NIVEAU_DU_CHOIX[settings.graphismes];
    const auto = palierAuChargement(appareil, memoireQualite, Date.now(), pixelsEcran());
    aMesurer = !fixe && auto.mesurer;
    if (serieQualite) serieQualite = null; // une nouvelle série
    demanderNiveau(fixe ?? auto.palier);
    settingsPanel?.sync();
  }
  const avant = mesureEnCours();
  if (aMesurer && settings.graphismes === "auto" && homeOpen && !garageOuvert() && !settingsPanel?.isOpen() && !reconstructeur.enAttente() && !document.hidden) {
    if (serieQualite) aMesurer = serieQualite.image(frameMs);
    else if (serieQualite === null) {
      serieQualite = undefined; // en chargement
      void import("./qualiteMesure").then(
        (m) =>
          (serieQualite = new m.SerieMesures({
            depart: () => palierAuChargement(appareil, memoireQualite, Date.now(), pixelsEcran()).palier,
            memoire: () => memoireQualite,
            pixels: pixelsEcran,
            imposes: intervallesImposes,
            decider(mem) {
              memoireQualite = mem;
              garderQualite(mem);
              demanderNiveau(mem.palier);
            },
            post: () => modePost === "chaine", // lot 50 : une mesure ratée avec le post-traitement le retire d'abord
          })),
        () => (serieQualite = null),
      );
    }
  } else serieQualite?.interrompre(); // l'accueil fermé, l'onglet caché : la mesure en cours ne compte pas, on la refera
  if (avant !== mesureEnCours()) syncSceneQuality();
}
// Lot 43 : les bandeaux des portiques sont peints dans la langue du joueur ; une autre langue choisie (Réglages : le jeu est à l'arrêt) repeint la scène.
onLangue(() => {
  if (isFrozen() || phase === "finished") recomposer();
});

// --- Le Salon : changement de circuit sans recharger la page (lot 26) ---------------------------------------------------------
// Une nouvelle scène par session : la voiture, son ombre, les fantômes et les effets passent de l'ancienne à la nouvelle, puis l'ancienne
// est libérée (rien ne s'accumule côté carte graphique en une soirée de sessions). Le circuit vient du fil de travail, déjà préparé.
// `prebuilds` : scènes construites d'avance (outil de test : une scène se construit sur le fil principal, les mesures d'images l'attendent).
const salonStats = { buildMs: 0, swapMs: 0, swapAt: 0, prebuilt: 0, builtInSwap: 0, prebuilds: 0 };
let prebuilt: { id: string; palette: PaletteName; decor: boolean; scene: ReturnType<typeof buildTrackScene> } | null = null;

function buildSalonScene(c: LoadedSalonCircuit) {
  const t0 = performance.now();
  const next = composerOuDefaut(c.track, c.palette, reconstructeur.palier(), reconstructeur.plus());
  salonStats.buildMs = performance.now() - t0;
  return next;
}

function swapSalonCircuit(c: LoadedSalonCircuit) {
  if (watch || watchWait) {
    // Spectateur : la session regardée est finie. On retourne au Salon normal (la nouvelle session, sans rediffusion).
    location.assign(unwatchHref(location.search));
    return;
  }
  const t0 = performance.now();
  salonStats.swapAt = t0;
  let next: ReturnType<typeof buildTrackScene>;
  if (prebuilt && prebuilt.id === c.id) {
    next = prebuilt.scene; // construite pendant le podium
    salonStats.prebuilt++;
  } else {
    prebuilt?.scene.dispose();
    next = buildSalonScene(c);
    salonStats.builtInSwap++;
  }
  prebuilt = null;
  scenePalette = c.palette;
  adopterScene(next);
  suivreDecor(c.palette);
  track = c.track;
  themeMusique = c.theme;
  syncMusique();
  $("meta").textContent = salon!.title();
  best = null;
  ghostSource = null;
  ghostField?.clear();
  startAttempt(true); // décompte neuf sur le nouveau circuit (gelé tant que le podium est affiché)
  salonStats.swapMs = performance.now() - t0;
}

const salonHost: SalonHost = {
  swapCircuit: swapSalonCircuit,
  prebuild(c) {
    if (prebuilt?.id === c.id) return;
    // Lot 44 : la scène suivante se construit avec son décor ; s'il n'est pas encore chargé, on l'attend (la construction se fait de toute façon d'avance).
    const construire = () => {
      if (prebuilt?.id === c.id || salon?.circuit.id === c.id) return; // déjà faite, ou le circuit a déjà changé
      prebuilt?.scene.dispose();
      const scene = buildSalonScene(c);
      prebuilt = { id: c.id, palette: c.palette, decor: !scene.poserDecor || !!scene.stats().decor, scene };
      renderer.compile(prebuilt.scene.scene, camera); // shaders compilés derrière le classement final : pas de saccade quand le décompte repart (lot 33)
      salonStats.prebuilds++;
    };
    // Attendue, elle ne se fait pas en pleine course (elle prend le fil principal) : sinon elle se fera à l'heure pile, derrière le classement final.
    const plusTard = () => {
      if (!salonHost.isRacing()) construire();
    };
    if (decorPret(c.palette)) construire();
    else void chargerDecor(c.palette).then(plusTard, plusTard);
  },
  // « Une course est en cours » : elle roule vraiment (une voiture immobile sur la ligne n'a rien commencé : le podium n'attend pas).
  isRacing: () => !watch && !watchWait && phase === "racing" && !!race && (carSpeed(car) > 2 || race.splits.length > 0),
  abortRun() {
    if (phase === "racing") {
      phase = "finished";
      salonMod!.showSessionOver(hudFinish);
    }
  },
  finale(on) {
    startLocked = on;
    document.body.classList.toggle("start-locked", on);
    for (const b of document.querySelectorAll<HTMLElement>("#pause-restart, #btn-restart, #finish .restart")) b.setAttribute("aria-disabled", String(on));
    if (on) {
      boardPanel.setFolded(false); // classement affiché d'office pendant la finale
      hudBoard.hidden = false;
    } else syncBoardFold(); // rendu au réglage du joueur
  },
  banner: showBanner,
  flash() {
    sensations?.eclair("neutre", fx.flash);
  },
  ghostsChanged(entries: GhostEntry[]) {
    if (watch || watchWait) return; // un spectateur ne court pas : pas de fantômes autour de la voiture regardée
    ghostField?.setEntries(entries);
    // Décompte : les fantômes partent avec ce départ. Course déjà commencée : les premiers fantômes rattrapent ta course tout de suite (le
    // classement peut arriver après le départ) ; ensuite, un changement de classement attend le prochain départ.
    if (!track || !ghostField) return;
    if (phase === "countdown") ghostField.restart(track);
    else if (phase === "racing" && ghostField.count === 0 && race) ghostField.restart(track, race.car.tick);
  },
};
if (salon) {
  document.body.classList.add("salon"); // le compte à rebours du Salon est plus large que l'objectif (hud.css)
  salon.attachHost(salonHost);
  syncBoardFold();
}
// Salon injoignable (lot 26) : dit dans l'en-tête (`renderHudTitle`), et rappelé au départ (le décompte écrase le bandeau jusque-là).
let salonNoticePending = salonNotice || (addressNotice ? t(addressNotice) : "");

// Revoir le meilleur tour (lot 27b) : `?watch=best`. Le tour vient du classement (jour ou session), sinon de ton record local ; s'il n'y
// en a pas, une course normale (dans le Salon : on attend le premier temps de la session).
if (watchWanted && track) {
  const entry = await Promise.race([loadWatchEntry(), new Promise<null>((r) => setTimeout(() => r(null), 4000))]);
  if (entry && beginWatch(entry)) {
    /* en lecture */
  } else if (salon && !entry) {
    watchWait = true;
    document.body.classList.add("watch");
    showBanner(t("salon.attente"), 3600, true);
    const waiting = setInterval(() => {
      void salon!.bestGhost().then((g) => {
        if (!g || !watchWait) return;
        clearInterval(waiting);
        watchWait = false;
        hudBanner.textContent = "";
        bannerTimer = 0;
        const e: WatchEntry = { name: g.name, ms: g.ms, splits: g.splits, replay: g.replay, simVersion: g.simVersion, mode: "salon", label: t("salon.premier", { nom: g.name }), color: salonMod!.GHOST_COLORS[0]!, voiture: lireChoix(g.voiture) ?? undefined };
        if (!beginWatch(e)) location.replace(unwatchHref(location.search));
      });
    }, 2500);
  } else if (salon) {
    location.replace(unwatchHref(location.search)); // tour illisible ici : le Salon normal
  } else {
    salonNoticePending = t(entry ? "revoir.illisible" : "revoir.aucune");
    mountDrivingTouch();
  }
}
document.body.classList.toggle("no-splits", !settings.splits);
syncBoardFold();
if (!watchWanted && !salon && (settings.ghost === "first" || settings.ghost === "ahead") && params.get("ghost") !== "off" && online.enabled && !(daily && !submitAllowed)) applyGhostSetting();
if (homeOpen) {
  syncSceneQuality();
  homeUi.open();
} else if (needsHowto() && !watchWanted) howto.open();
void syncProfile(); // au lancement // première visite sans passer par l'accueil (lien direct) : l'aide d'abord
renderer.setAnimationLoop(frame);
// Lot 55 : le choix des fantômes se charge juste après le premier écran (jamais dans le premier chargement), puis remet le mode gardé d'une course à l'autre (`?ghost=` l'emporte).
if (track && daily && !salon && !watch && online.enabled) {
  setTimeout(() => void chargerFantomes().then((f) => void (params.has("ghost") || f.restaurer())).catch(() => 0), 1500);
}

// Accès de débogage pour les tests de navigateur (`?debug`) : état de la course, sans effet sur le jeu.
if (params.has("debug")) {
  Object.defineProperty(window, "__cdj", {
    value: {
      get race() {
        return race;
      },
      get car() {
        return car;
      },
      get phase() {
        return phase;
      },
      /** Dernière commande appliquée à la simulation. */
      get input() {
        return lastInput;
      },
      get paused() {
        return paused;
      },
      /** Pas à pas : la simulation n'avance plus qu'avec `advance`. */
      manual(on: boolean) {
        manual = on;
      },
      /** Lot TCG11b (outil de mesure) : allume les flammes du turbo sur la voiture, quoi que fasse la course. */
      turbo(on: boolean, superTurbo = false) {
        garage.forcerTurbo(on, superTurbo); // lot TCG11d : `superTurbo` montre la forme à part du super turbo
      },
      /** Lot TCG11d (outil de capture) : l'effet d'arrivée `id` joue une fois sur la voiture. */
      arrivee(id: string) {
        effetsMod?.arrivee(effects, id, car, garage.couleurVoiture);
      },
      /** Avance de `n` pas de simulation (mode pas à pas) ; rendu une fois fait, la promesse se résout. */
      advance(n: number) {
        manualTicks += n;
        return new Promise<void>((resolve) => manualWaiters.push(resolve));
      },
      /** Lot TCG4 : la campagne (place, écran ouvert, circuits finis et ouverts, fantômes des médailles, dépassements) ; `null` hors de la campagne. */
      get campagne() {
        return campagneCtl ? campagneCtl.etat() : null;
      },
      /** Lot TCG3 : le tutoriel d'arrivée (consigne en cours, état de chacune, appareil dessiné) ; `null` hors du tutoriel. */
      get tutoriel() {
        return tuto?.etat() ?? null;
      },
      /** Lot TCG1 : les sensations de course (série, coup de champ de vision, flou, portiques, dosage). */
      get sensations() {
        return { ...sensations?.etat(), ralenti };
      },
      /** Effets : particules émises, qualité, particules vivantes (tests de navigateur). */
      get fx() {
        return { emitted: effects.emitted, marks: effects.marks, quality: effects.quality, particles: effects.particles, enabled: effects.enabled, shake, fovKick, fov: camera.fov, wheelDroop: [...wheelDroop], tel };
      },
      /** Rendu (lot 23) : qualité, ombres, phares, halos, décor dense, panneaux, brume. */
      /** Les feux de départ du portique (lot 43) : ce que la scène montre, lu dans l'état du décompte. */
      get feux() {
        return etatFeux(phase, countdown, COUNTDOWN_S);
      },
      /**
       * Lot 44 : le décor du thème (à la demande) — demandé, arrivé, posé (ms depuis l'ouverture de la page), à quel moment (accueil, pause, arrivée, arrêt ou
       * « construction » : il était là quand la scène s'est construite), s'il est dans la scène ; `poseEnCourse` doit rester 0 (`e2e/decor.spec.ts`).
       */
      get decor() {
        const instants = instantsDecor.get(scenePalette);
        return { ...etatDecor, demandeMs: instants?.demande ?? null, pretMs: instants?.pret ?? null, dansScene: !!view.stats().decor, pret: !!decorPret(scenePalette) };
      },
      /** Le socle par paliers (lot 39) : essais seulement (`e2e/socle.spec.ts` : un pas factice, un palier demandé en course puis à la pause). */
      /** La voiture (retouche 40b) : le choix en vigueur, la voiture d'essai, ce qui est construit, et si la voiture vue est celle voulue. */
      get voiture() {
        return { choix: { ...garage.choix }, essai: voitureEssai, aJour: garage.aJour, stats: { ...garage.stats }, maillages: carMesh.children.length, triangles: (carModel as { triangles?: number }).triangles ?? 0, counted: !tunedRun && !demo && !voitureEssai, garage: garageUi?.etat() ?? null, pieces: piecesCourantes ? { ...piecesCourantes } : null, piecesEssai: piecesEssai ? { ...piecesEssai } : null, piecesChargees: garage.piecesChargees, fantome: ghostMesh.visible, fantomeVoiture: fantomeId, affichee: garage.affichee };
      },
      /**
       * Lot 51 : la résolution — le tampon du canevas, la densité (celle de l’appareil, plafonnée à 2), la taille des cibles de la chaîne (la scène est à la
       * taille du tampon, jamais plus petite ; le halo est plus petit) et le FXAA (coupé à partir de la densité 1,75).
       */
      get resolution() {
        const t = post?.tailles() ?? null;
        return {
          tampon: [renderer.domElement.width, renderer.domElement.height] as [number, number],
          densite: renderer.getPixelRatio(),
          sceneCible: t?.scene ?? null,
          haloCibles: t?.halo ?? [],
          fxaa: post?.fxaaActif ?? false,
        };
      },
      /**
       * Lot 47 : le post-traitement — voulu par la scène, permis par l'appareil, allumé, ce qui l'a coupé ; ses parties, les échantillons de la cible, sa mémoire (octets,
       * calculée), les appels et triangles de la scène seule ; `echouer(n)` fait échouer les n prochaines images (essai des garde-fous), `chaine` : la chaîne (lecture).
       */
      get post() {
        const c = post?.chaine;
        return {
          demande: postDemande,
          permis: passesPermises(appareil),
          actif: modePost === "chaine",
          /** Lot 50 : « chaine », « copie » (moteur sans multi-échantillonnage de l'écran, sans la chaîne) ou rien ; l'écran du moteur est-il multi-échantillonné. */
          mode: modePost,
          ecranMsaa: !!renderer.getContextAttributes()?.antialias,
          halo: post?.halo ?? false,
          coupe: postCoupe,
          contexteHS,
          parties: post?.parties ?? null,
          echantillons: c?.scene?.samples ?? null,
          octets: post?.octets() ?? 0,
          appels: c?.appels ?? 0,
          triangles: c?.triangles ?? 0,
          echecs: post?.garde.echecs ?? 0,
          echouer: (n: number) => void (post && (post.forcerEchec = n)),
          chaine: c ?? null,
        };
      },
      /** Lot 45 : la qualité graphique — le réglage, l'appareil, la mémoire `cdj:qualite`, la mesure en cours (intervalles gardés), la dernière, l'attente. */
      get qualite() {
        return {
          choix: settings.graphismes,
          appareil,
          passes: passesPermises(appareil),
          memoire: memoireQualite,
          aMesurer,
          mesure: serieQualite?.mesure?.intervalles.length ?? null,
          derniere: serieQualite?.derniere ?? null,
          enAttente: graphismesEnAttente,
          /** Lot 50 : la surveillance de la course (sa dernière fenêtre), la descente proposée qui attend l'arrêt ; `ralentir(ms)` impose la durée des images vue par elle. */
          course: surveillance?.derniere ?? null,
          descente: descenteProposee,
          ralentir: (ms: number | null) => void (imageCourseImposee = ms),
        };
      },
      socle: {
        composer,
        brancherComposeur,
        PAS_DU_JEU,
        PAS_DU_PALIER,
        demander: (p: Palier, plus?: string[]) => reconstructeur.demander(p, plus),
        palier: () => reconstructeur.palier(),
        /** Lot 46 : les pas que la scène prend en plus de ceux de son palier (`?reglages=2+vie+ciel`). */
        plus: () => [...reconstructeur.plus()],
        scene: () => view.scene.uuid,
        /** Lot 43 : durée de construction de la scène du premier circuit (ms), au palier de départ. */
        get constructionMs() {
          return constructionMs;
        },
        /** Lot 43 : le compteur d'images de `?debug` (moyenne et pire image de la dernière seconde). */
        get images() {
          return compteurImages?.mesure ?? null;
        },
      },
      get render() {
        return { ...view.stats(), programs: renderer.info.programs?.length ?? 0, textures: renderer.info.memory.textures, calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, renderMs: renderCost.ms, renderFrames: renderCost.frames, moteurImages: renderer.info.render.frame, home: { ...homeCost } };
      },
      /** Caméra active (lot 23) : nom, carrosserie visible ; `camera` change de caméra comme la touche C. */
      get camera() {
        return { name: CAMERAS[cameraIndex]!.name, carVisible: carMesh.visible, fov: camera.fov };
      },
      cycleCamera() {
        cycleCamera();
      },
      /** Air (lot 19) : indicateur « figé » allumé, dernière réception (force, qualité), part « en vol » de la caméra. */
      get air() {
        return { frozen: hudFreeze.classList.contains("on"), lastLanding, cameraMix: airMix };
      },
      /** Sons : derniers sons joués, contexte démarré, réglages. */
      get audio() {
        return { log: gameAudio.log, running: gameAudio.running, settings: gameAudio.settings, ext: gameAudio.ext?.etat() ?? null };
      },
      /** Dessine tout de suite la miniature d'un jour (outil de test : cadrage, vues, repli 2D) ; adresse de l'image. */
      async thumbnail(date: string, options: ThumbnailOptions & { theme?: string } = {}) {
        const c = await engine.daily(parseDay(date)!, themeByName(options.theme ?? null)?.name ?? null, 0);
        const timing = { build: 0, draw: 0 };
        const decor = options.webgl === false ? null : await chargerDecor(c.palette).catch(() => null);
        await chargerMurs(c.track);
        const url = renderThumbnail({ track: c.track, palette: c.palette, theme: c.theme }, { ...options, timing, decor }).toDataURL("image/png");
        return { url, timing };
      },
      /** Miniatures (lot 13) : compteurs, durées de fabrication, file d'attente. */
      get thumbs() {
        return { stats: thumbService.stats, pending: thumbService.pending };
      },
      /** Scène 3D (mesures de performance). */
      get scene() {
        return view.scene;
      },
      get touch() {
        return touchMode;
      },
      /** Identifiant du circuit joué, variante du planning en vigueur et classement permis (lot 14). */
      get trackId() {
        return track ? track.id : null;
      },
      get plan() {
        return { variant: daily?.variant ?? 0, theme: plan.theme, known: planKnown, trial, ranked: submitAllowed };
      },
      /** Le circuit du jour tel que le fil de travail l'a rendu (lot 36) : texte, temps d'auteur, thème… ; `null` hors du circuit du jour. */
      get circuit() {
        return daily ? { number: daily.number, attempt: daily.attempt, spec: daily.spec, authorMs: daily.authorMs, palette: daily.palette, theme: daily.theme, trackId: daily.track.id, medals: daily.medals, fallback: daily.fallback } : null;
      },
      get ghost() {
        return session?.ghost?.race.car ?? null;
      },
      /** Salon (lot 26) : état du déroulé, classement, fantômes, horloge pilotable (essais). */
      get salon() {
        if (!salon) return null;
        const sal = salon;
        return {
          state: sal.state,
          finaleOn: sal.finaleOn,
          startLocked,
          session: sal.session,
          trackId: sal.circuit.id,
          theme: sal.circuit.theme,
          sessionMs: sal.sessionMs,
          demo: sal.demo,
          board: sal.board,
          best: sal.best?.ms ?? null,
          players: sal.players,
          lastError: sal.lastError,
          ghostMode: sal.ghostMode,
          ghosts: ghostField ? { names: ghostField.names, count: ghostField.count, ...ghostField.stats, cost: { ...ghostField.cost } } : null,
          podiumVisible: !$("podium").hidden,
          now: sal.clock.now(),
          endMs: sal.endMs,
          stats: { ...sal.stats, ...salonStats },
          /** Fait valoir `ms` comme heure du Salon (l'horloge continue ensuite à avancer). */
          setNow: (ms: number) => {
            if (!restricted) sal.clock.set(ms); // lot R9 : jamais en production (une session du Salon à une autre heure montre un circuit à venir)
          },
          /** Fantômes affichés : `all`, `top` ou `off` (comme la touche G, sans passer par les autres). */
          setGhostMode(mode: "all" | "top" | "off") {
            sal.ghostMode = mode;
            ghostField?.setMode(mode);
          },
          refresh: () => sal.refreshBoard(),
        };
      },
      /** Spectateur (lot 27b) : tour regardé, vitesse, pause, pas courant et total, caméra ; `seek(pas)` y saute. */
      get watch() {
        if (!watch && !watchWait) return null;
        return {
          waiting: watchWait,
          name: watch?.entry.name ?? null,
          announcedMs: watch?.entry.ms ?? null,
          mode: watch?.entry.mode ?? null,
          speed: watch?.speed ?? 1,
          paused: watch?.paused ?? false,
          tick: watch ? watchTick() : 0,
          total: watch?.total ?? 0,
          finishMs: race ? race.finishMs : -1,
          phase,
          free: freeCam,
          label: nameLabel ? nameLabel.sprite.visible : false,
          carVisible: carMesh.visible,
          orbit: { ...orbit },
          seek: (tick: number) => watch && restartWatch(tick),
        };
      },
      /** Interface (lot 29) : accueil ouvert, réglages, aide, classement replié, réglages courants. */
      get ui() {
        return { home: homeOpen, settings: !!settingsPanel?.isOpen(), howto: howto.isOpen(), boardFolded: boardPanel.folded(), boardHidden: hudBoard.hidden, settingsValues: { ...settings }, paused, quality: governor.level, qualityLocked: governor.locked, homeAllowed };
      },
      /** Synchronisation du profil (lot 30) : état (`ok`, `offline`, `revoked`, `unknown`…) et record du jour tel qu'il est gardé ici. */
      get sync() {
        return { ...online.sync.state, best: best ? { ms: best.ms, replay: !!best.replay } : null, playerId: online.playerId, name: online.name };
      },
      /** Joue une rediffusion à la place du clavier (tests de navigateur). */
      autoplay(code: string) {
        const player = new ReplayPlayer(decodeReplay(code));
        startAttempt(); // repart d'un décompte neuf : la rediffusion commence au pas 0
        autoplay = player;
      },
    },
  });
}
