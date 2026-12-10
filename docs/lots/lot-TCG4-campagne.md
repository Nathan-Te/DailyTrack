# Lot TCG4 (Track) — La campagne et les fantômes des médailles

Une campagne fixe à la Trackmania : **8 coupes de 5 circuits**, tirés du générateur puis **figés** (`packages/sim/src/campagne-track.json`), avec les fantômes des médailles. **Rien n'est envoyé au serveur** ; golden et `SIM_VERSION` inchangés. Règle : `docs/track/campagne-lot-tcg4.md` (renvois dans `apps/web/CLAUDE.md` et `packages/sim/CLAUDE.md`). Maquettes : `docs/crazygames/track/maquettes/`, écrans 3, 4 et 5.

## Essayer (2 clics)
Sur l'aperçu de la PR : **`/track/?campagne`** › « Courir le 1-1 » ; à l'arrivée, « Suivant » ouvre le 1-2. Refaire le 1-1 (Menu › 1-1) pour dépasser un fantôme : « Dépassé ! ». Puis **`/track/?campagne&debug&ouverte`** › Coupe 8 › un circuit. Aussi : `/track/admin/` › « Campagne ».

## Captures
| écran de la campagne | course avec les fantômes |
|---|---|
| ![](img/lot-TCG4-campagne.jpg) | ![](img/lot-TCG4-course.jpg) |
| **« Dépassé ! »** | **arrivée** |
| ![](img/lot-TCG4-depasse.jpg) | ![](img/lot-TCG4-arrivee.jpg) |

Outil : `CAPTURES=1 npx playwright test captures-lot-tcg4 --project=chromium` (dans `apps/web`).

## Les 40 circuits
Outil : `npm run campagne:choisir -w @cdj/sim` (hors CI, ≈ 4 min). Il mesure 8 × 40 graines pour ordonner les thèmes, puis 48 graines par coupe (hors des jours et du Salon : `CAMPAGNE_SEED_BASE`, `salon.ts`). Il prend cinq circuits à des quantiles de difficulté qui montent et écrit le registre et `docs/track/campagne-rapport.md` (la mesure, les graines, les figures).
- **Difficulté** = technicité (`technicite.ts`) + figures exigeantes + freinages du pilote + virages serrés + exposition à la chute + glace + 1 par 10 s (formule au rapport).
- **Longueur** : une échelle par coupe (0,8 → 1,85, `FormatCircuit` du générateur ; `FORMAT_JOUR` inchangé pour les jours). Le pilote fait 31,8 s au 1-1 et 59 à 66 s en coupe 8.
- **Thèmes** (du plus doux au plus dur, d'après la mesure) : campagne, stade, rallye, nuit, ville, banquise, canyon, col.

| circuit | thème | pilote (s) | Diamant (s) | technicité | difficulté |
|---|---|---|---|---|---|
| 1-1 | campagne | 31.8 | 29.3 | 0 | 11.2 |
| 1-2 | campagne | 32.3 | 29.8 | 0 | 13.2 |
| 1-3 | campagne | 33.8 | 31.1 | 1 | 15.2 |
| 1-4 | campagne | 33.9 | 31.2 | 2 | 15.7 |
| 1-5 | campagne | 33.4 | 30.7 | 1 | 16.6 |
| 2-1 | stade | 37.1 | 34.1 | 0 | 15.3 |
| 2-2 | stade | 37.5 | 34.5 | 1 | 17.3 |
| 2-3 | stade | 35.5 | 32.7 | 3 | 19.1 |
| 2-4 | stade | 34.5 | 31.7 | 4 | 20.4 |
| 2-5 | stade | 37.8 | 34.8 | 5 | 24.8 |
| 3-1 | rallye | 42.7 | 39.3 | 1 | 18.4 |
| 3-2 | rallye | 42.4 | 39.0 | 2 | 20.5 |
| 3-3 | rallye | 42.0 | 38.6 | 3 | 21.3 |
| 3-4 | rallye | 42.9 | 39.5 | 3 | 22.9 |
| 3-5 | rallye | 40.7 | 37.4 | 5 | 24.7 |
| 4-1 | nuit | 46.9 | 43.1 | 2 | 20.8 |
| 4-2 | nuit | 45.6 | 41.9 | 4 | 23.5 |
| 4-3 | nuit | 46.5 | 42.8 | 4 | 24.9 |
| 4-4 | nuit | 42.5 | 39.1 | 4 | 25.8 |
| 4-5 | nuit | 47.9 | 44.1 | 5 | 29.2 |
| 5-1 | ville | 49.8 | 45.9 | 1 | 24.8 |
| 5-2 | ville | 51.3 | 47.2 | 3 | 26.9 |
| 5-3 | ville | 52.1 | 47.9 | 3 | 28 |
| 5-4 | ville | 50.6 | 46.5 | 4 | 29.4 |
| 5-5 | ville | 52.1 | 48.0 | 3 | 32 |
| 6-1 | banquise | 55.1 | 50.6 | 3 | 28.5 |
| 6-2 | banquise | 53.8 | 49.5 | 3 | 29.7 |
| 6-3 | banquise | 55.1 | 50.7 | 5 | 30.6 |
| 6-4 | banquise | 52.2 | 48.0 | 3 | 31.6 |
| 6-5 | banquise | 57.5 | 52.9 | 5 | 34.8 |
| 7-1 | canyon | 54.2 | 49.9 | 4 | 33.3 |
| 7-2 | canyon | 59.4 | 54.6 | 3 | 34.7 |
| 7-3 | canyon | 56.8 | 52.3 | 5 | 35.6 |
| 7-4 | canyon | 57.5 | 52.9 | 6 | 36.8 |
| 7-5 | canyon | 62.4 | 57.4 | 6 | 39.8 |
| 8-1 | col | 59.4 | 54.7 | 4 | 34 |
| 8-2 | col | 65.2 | 60.0 | 4 | 37.2 |
| 8-3 | col | 66.3 | 61.0 | 4 | 39.9 |
| 8-4 | col | 64.8 | 59.6 | 2 | 43.5 |
| 8-5 | col | 64.7 | 59.5 | 5 | 52.8 |

## Ce que fait le jeu
- **Déblocage** : finir un circuit, quel que soit le temps, ouvre le suivant ; finir les 5 d'une coupe ouvre la suivante. La progression se lit dans les records du navigateur (`cdj:best:campagne-<c>-<n>-g<G>`) : **aucune clé nouvelle**, effacée au « Nouveau départ ». Mentions légales inchangées.
- **Fantômes des médailles** : la course du pilote (calculée une fois par le fil de travail) rejouée au temps de chaque médaille. Ce sont quatre civiles teintées par les jetons de médaille et nommées. Aucune physique. Celui d'une médaille gagnée disparaît ; la pause les coupe (« Fantômes des médailles », réglage gardé).
- **« Dépassé ! »** : grande annonce, son, cible barrée en haut à droite. L'écart au point de passage reste celui du record personnel (TCG1).
- **Arrivée** : la médaille qui tombe, « Circuit fini ! » ou « Nouveau record ! », les quatre seuils, puis **Suivant** (circuit ou coupe suivante), **Rejouer** et **Menu** ; feu, ralenti et sons de TCG1.
- **Option `campagne`** (`VITE_CAMPAGNE=1`, le build CrazyGames) : une entrée « Campagne » à l'accueil. **Éteinte sur Du Jour** : seule l'adresse y mène.

## Vérifié
- En local :
  - typecheck ;
  - `packages/sim` : `campagne.test.ts` et `campagne-a` à `campagne-d` (les 40 circuits se reconstruisent à l'identique, le pilote les finit tous ; moins de 8 s chacun), golden, légèreté ;
  - `apps/web`, `packages/ui` : 1 507 tests, dont `test/campagne.test.ts` (déblocage, fantômes, dépassement, adresses), `admin`, `catalogue`, `ciZones` et `dureesE2e` ;
  - `npm run traductions`, `npm run consignes`, `npm run fiches`.
- **E2E `e2e/campagne.spec.ts`** (zone `track-campagne`, plus `track-coeur` ; 45 s dans `durees.json`, 18 s mesurées). Il vérifie : l'écran, le 1-1 couru, le bronze dépassé, la médaille, le 1-2 ouvert, « Suivant », **aucun envoi au serveur**. Les specs qui passent par la démo (`demo`, `accueil`, `hud-compact`, `watch`) repassent, construits avec la date de lancement de la CI. Seul `watch.spec.ts:52` (Régression) échoue en local, **et de même sur `main`** : c'est une question de lenteur de la machine.
- **Budgets** : la campagne coûte ≈ +0,8 Ko au premier chargement (`track.horsThree`). Pour tenir le plafond de 159 Ko, **le client de démonstration (`?api=demo`) est passé à la demande** (≈ −0,6 Ko) : 158,72 Ko, marge 0,28 Ko. Les outils du jeu sont prêtés au module : un import partagé redécoupait le premier chargement. Fil des circuits : 36,78 Ko (plafond 37).
- Non vérifié : sur un vrai téléphone ; tous les circuits joués à la main (seul le pilote les finit).

## Décisions laissées à Nathan
1. **Les 40 circuits et l'ordre des thèmes** : à rejouer, surtout les coupes 7 et 8. Pour en changer : relancer l'outil (ou changer ses quantiles), le test garde le registre.
2. **La fiche de règles est dans `docs/track/`**, pas dans `docs/regles/web/` (hors des zones de Track, comme au lot TCG3).
3. **Les noms** « Coupe 1 », « 1-1 » sont provisoires. Le script `campagne:choisir` est dans `packages/sim/package.json` : le `package.json` racine est partagé.
4. **Consignes** : le plafond de jetons d'une session Track (54 000) était presque atteint. Les rubriques du tutoriel et de la campagne sont fusionnées dans `apps/web/CLAUDE.md`, la ligne de `packages/sim/CLAUDE.md` est fondue dans la puce « Changer le générateur », et une phrase périmée de « Retour au portail » est ôtée (elle annonçait le lot I4). Résultat : 53 888 jetons, contre 53 900 sur `main`.
5. **Marges** : `track.horsThree` 0,28 Ko, `track.miniatures` 0,22 Ko. Le prochain lot de Track devra retirer ailleurs ou demander un relèvement.

## Pour les joueurs
rien (la campagne est cachée sur Du Jour).
