# Lot PJ1 (plateforme et Jump) — le classement de chaque niveau de la campagne de Jump

Branche `claude/jump-campaign-leaderboard-ymgrsp`. Modèle : PCG2 (Track). Règles écrites dans `docs/jump/campagne-lot-jcg6.md`, « Classement des niveaux (PJ1) » ; routes CrazyGames dans `docs/regles/racine/crazygames.md`.

## Ce qui est livré
- **Serveur** (`apps/api/src/jumpCampagne.ts`, branché par `jump.ts`) : `POST /api/jump/campagne/submit` (le niveau vient du registre, la partie est **rejouée** avec `spendReplays` ; meilleur temps par joueur et par niveau dans `jump_campaign_runs` ; médaille d'après les seuils du registre), `GET /api/jump/campagne/<niveau>/leaderboard` (10 premiers, ta place, classés), `GET /api/jump/campagne/me`.
- **Anti-copie** (`jumpCopie.ts`) : `409 campaign_ghost_copy` si la partie ressemble à **0,9** ou plus à l'un des quatre fantômes du niveau.
- **CrazyGames** : trois motifs dans `ROUTES_CRAZYGAMES.jump` (qui n'existait pas : **Jump ne sert plus que ses routes listées** sur le service, testé). Invité : lit, n'écrit pas (`401 cg_token_invalid`).
- **Jeu** : l'arrivée envoie la partie (compte = identifiant + pseudo ; sans pseudo, un champ le demande), affiche « #87 / 4 102 » et « Leaderboard » (podium de U6) ; le panneau de la campagne montre ta place sur le niveau choisi. Hors ligne : « ton temps reste sur cet appareil ». Tout dans `course-campagneClassement.ts` (à la demande).
- **Règles communes** : table dans `TABLES_VIDEES`, `GRANDES_TABLES` et l'effacement d'un joueur ; mentions légales FR et EN ; `campaign_ghost_copy` et `circuit_unavailable` documentés ; aucun identifiant ni pseudo dans les journaux.

## Le seuil de copie, mesuré (40 niveaux, 6 graines, `npm run measure:copie-fantomes-jump -w @cdj/api`)
- **Pourquoi pas la mesure de Track** : la course de Jump est automatique (`→` tenu presque tout le temps) ; la part des pas identiques vaut 65 à 90 % entre deux parties quelconques. La ressemblance de Jump ne compte que les **pas actifs** (saut, gauche, reprise), par fenêtres de 120 pas décalées de ±6.
- Les quatre fantômes entre eux : 0,087 à 0,990 (moyenne 0,425). Copies déguisées qui finissent encore : exacte 1,000 ; départ retardé 1,000 ; pause d'un pas 0,997 ; bords des sauts décalés de ±1 : min 0,944, de ±2 : 0,897, de ±4 : 0,900, de ±8 : 0,794. 2 % de pas retouchés : 0,923 mais 0 partie finie.
- **Seuil 0,9** : il attrape tout ce qui est exact, retardé ou en pause et presque toutes les copies retouchées qui finissent (1 sur 51 à ±2 et 2 sur 960 à ±8 passent).
- **Limite à connaître** : les parties du joueur fictif **suivent la preuve** de l'auteur (877 / 1 381 parties d'autres graines dépassent 0,9) : contrairement à Track, les fantômes ne sont pas un plancher indépendant, et la marge d'un vrai humain ne se mesure pas avec des bots. Le journal d'une partie acceptée garde sa ressemblance arrondie pour recalibrer sur de vraies données.

## Vérifié / pas vérifié
- Vérifié en local : `tsc -b` ; `apps/api/test/jumpCampagne.test.ts` (9 tests) SQLite **et** libSQL, `crazygamesJump.test.ts`, bancs Jump / Tower / Track **sans changer leurs références** (le décompte `tempsCampagneJump` de l'effacement n'apparaît que s'il y en a : pas de `UPDATE_BANC`) ; `campagneClassement.test.ts` ; e2e `campagne-classement.spec.ts` (Chromium : envoi, place, « Leaderboard », panneau, hors ligne), déclaré dans la fiche et `durees.json` (Essentiel, 14 s).
- `npm run verifier` : typecheck, unitaires SQLite (185 fichiers) et libSQL (100), constructions : verts. e2e Jump (49 tests, dont `campagne-classement`) : verts ; budgets : `jump.campagne` 92,77 / 95 Ko, `jump.jsCss` 395,64 / 402 Ko.
- **Échec hors zone, déjà rouge sur `main`** (run 49518498954, même test) : `apps/web/e2e/domaine.spec.ts:354` « lot I2 : portail → jeu → « ‹ Du Jour » … » (Jump s'ouvre sur le tutoriel, pas sur `#home-portail`). Rejoué une fois en local : même échec. Non corrigé (règle d'arrêt) : à trancher par Nathan.
- CI de la PR : voir le dernier commentaire de la PR (non vérifiée dans ce README).

## À décider / à savoir (Nathan)
- **Nom de la branche** : le brief la disait « plateforme » ; elle ne l'est pas. Le job `zones` classe donc la PR en PR de Jump et peut refuser les fichiers de la plateforme touchés (crazygames, mentions légales, `remiseAZero.ts`, `plans.ts`, `codesErreur.ts`, fiche). À trancher : renommer la branche avec `plateforme`, ou accepter.
- Fichiers partagés touchés, sans affaiblir un test : `packages/core/test/fiches.test.ts` (la liste des tables de la fiche de Jump gagne `jump_campaign_runs`) et `scripts/unit-durees.json` (durées des trois nouveaux fichiers de tests : sans elles le budget « PR de Jump < 65 s » de `ciZones.test.ts` voyait 67 s).
- Les écritures de l'aperçu (état `preview` d'un jeu) ne sont pas permises pour l'envoi de campagne (`ecrituresApercuPropres`) : la table n'a pas de colonne `apercu`.
- `circuit_unavailable` dit « circuit » pour un niveau (texte commun) ; la campagne n'est pas en production (menu hors production).
- Si des niveaux changent (relecture de la campagne), les temps de la recette sont effacés (`jump_campaign_runs`).

## Pour les joueurs
rien

## Scénario
Sur l'aperçu de la PR : `/jump/?menu` → Campaign → finir le 1-1 deux fois. La place s'affiche, « Leaderboard » montre ta ligne.
