# Lot PCG2 (plateforme et Track) — Le classement de chaque circuit de la campagne

Branche `claude/wonderful-franklin-aqskka` (pas de jeu dans son nom : PR de plateforme). Règle complète : `docs/track/campagne-lot-tcg4.md`, « Classement des circuits (PCG2) ». Golden et `SIM_VERSION` inchangés.

## Livré
- **Envoi** `POST /api/campagne/submit { circuit: "1-1", replay, name? }` : circuit refait depuis le registre (fil de calcul, gardé en mémoire), `replayRace`, temps du serveur, médaille d'après les seuils figés. Table **`campaign_runs`** : le meilleur temps de chaque joueur par circuit (jamais la rediffusion).
- **Lecture** : `GET /api/campagne/<circuit>/leaderboard` (10 premiers, ta place, nombre de classés) et `GET /api/campagne/me` (ton meilleur temps par circuit ; vide pour un invité).
- **CrazyGames** : les trois motifs rejoignent `ROUTES_CRAZYGAMES.track` (règles de PCG1 : un invité lit, n'écrit pas ; joueur = empreinte du `userId`).
- **Jeu** : l'arrivée envoie la course (pseudo demandé si besoin), écrit « #87 / 4,102 » (nombres au format de la langue) et le bouton « Classement » / “Leaderboard” ouvre les dix premiers et ta ligne (podium U6). Hors ligne : « ton temps reste sur cet appareil ».
- **Règles communes** : `TABLES_VIDEES`, effacement (`tempsCampagne`), « Changer mon code », masquage ; mentions légales fr et en ; plans vérifiés (index, aucun `SCAN`) ; aucun identifiant ni pseudo en journal.

## Le seuil de copie (anti-triche `campaign_ghost_copy`)
Ressemblance = part des pas dont les quatre commandes sont celles d'un fantôme (ou du pilote), décalage ±6 pas par fenêtre de 60. **Seuil : 0,8.** Mesure (`npm run measure:copie-fantomes -w @cdj/api`, 40 circuits, 5 références, 56 s) :

| | min | moyenne | max |
|---|---|---|---|
| courses indépendantes (800 couples) | 0,021 | 0,261 | **0,573** (6-3) |
| copie exacte / départ retardé de 45 pas | 1,000 | 1,000 | 1,000 (finissent 200/200) |
| 2 % / 5 % / 10 % / 20 % des pas retouchés | 0,974 / 0,944 / 0,892 / 0,791 | | finissent 1 / 0 / 0 / 0 sur 200 |

0,8 = 1,4 × le maximum indépendant, sous la plus faible copie qui finit encore (0,974). Limites (dites dans la fiche) : mesure faite sur le pilote automatique ; une course réécrite n'est pas une copie ; la plausibilité des commandes reste L-ROB.

## Tests (SQLite et libSQL)
`apps/api/test/campagne.test.ts` : envoi rejoué et classé ; course fausse refusée (illisible, autre circuit, non finie, version, circuit inconnu) ; copie d'un fantôme et du pilote refusée ; meilleur temps gardé ; invité lit / écriture refusée ; CrazyGames : seules les routes listées répondent ; effacement ; journal sans pseudo ni identifiant. Un e2e, `campagne-classement.spec.ts` (passé en local, 8 s : pseudo, place, classement, second tour).

## Différences voulues et points pour Nathan
- **Bancs** : `banc-track.json`, `banc-jump.json`, `banc-tower.json` gagnent 2 lignes chacun, `tempsCampagne: 0` dans la réponse d'effacement (`UPDATE_BANC=1`, rien d'autre ne change) ; `effacement.test.ts` et `docs/plateforme/effacement.md` suivent.
- **L'e2e est en Régression** (nuit, `main`, bouton de mise en production) : environ 40 s en CI, et le budget de 900 s d'une PR large (`ciZones.test.ts`) n'a pas la marge ; pour l'Essentiel, il faut relever `BUDGET_E2E_S` (décision de Nathan).
- Premier chargement de Track : `track.horsThree` mesure 158 882 o pour 159 000 o (**marge de 118 o**, main : 158 828 o ; le catalogue de langue est prêté au module de la campagne, qui n'importe plus `i18n` : un morceau de plus sinon) ; pour y tenir, le texte de `campaign_ghost_copy` est dans le catalogue de la campagne (à la demande, `catalogues.test.ts` l'y compte) et le circuit inconnu répond `not_found` ; le plafond n'est pas relevé. `GET /api/campagne/me` n'est pas encore lu par l'écran de la campagne.
- La campagne n'est visible nulle part sur Du Jour (`?campagne` seulement). En aperçu (`preview`) d'un jeu, l'envoi est refusé comme les autres écritures : la course reste locale.

## Scénario pour Nathan
Lien d'aperçu de la PR, ouvrir `/track/?menu&campagne`, finir le 1-1 deux fois (un pseudo est demandé la première fois) : la place s'affiche (« #1 / 1 » si tu es seul), « Classement » montre ta ligne.

## Fin de lot
Passations de Track et de la plateforme, `npm run tableau`.
