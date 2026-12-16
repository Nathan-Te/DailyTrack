# Lot JC1 (Jump) — Des canons et des ennemis

Simulation **v15**, générateur **g27**, bascule du calendrier au **18/12/2026**. Règles : `docs/jump/canons-et-ennemis-lot-jc1.md`, `packages/jump-sim/CLAUDE.md` et `apps/jump/CLAUDE.md` (sections « Canons et ennemis »).

## Pour les joueurs
- [Jump] Des canons et des ennemis à écraser apparaissent dans les niveaux. // Cannons and stompable enemies now show up in levels.

## Scénario pour Nathan (2 clics)
1. Sur le lien d'aperçu de la PR : **`/jump/?bac=canons`** (+ `&theme=usine|glace|nuit|neon|foret` pour voir chaque habillage).
   Onze morceaux enchaînés, du plus simple au plus retors : esquiver les boulets (éclat et recul du tube avant le tir), écraser un patrouilleur, mourir de côté contre un autre (Carnage : cause « boulet » / « ennemi »).
2. Puis un jour de la nouvelle version : à partir du **18/12** (`/jump/`).

## Les 11 morceaux (exigence mesurée : mini–maxi des 4 variantes ; attente = pire phase ; jours = sur les 365 jours g27 depuis le 18/12)
| morceau | étiquettes | exigence | attente | jours |
|---|---|---|---|---|
| canon-gouttiere | canon | 1 | 2,3 s | 20 |
| canon-sol | canon | 1 | 4,8 s | 5 |
| ennemi-pont | ennemi, précision | 1–2 | 2,3 s | 24 |
| canon-ennemi-ilot | canon, ennemi, précision | 1–2 | 6,6 s | 19 |
| ennemi-promenade | ennemi | 1–3 | 4,4 s | 28 |
| canon-barrage | canon, ennemi, précision | 1–3 | 4,4 s | 24 |
| canon-pluie | canon | 1–4 | 4,8 s | 28 |
| ennemi-ilots | ennemi | 2–4 | 4,4 s | 34 |
| canon-couloir | canon, précision | 1–4 | 2,0 s | 35 |
| canon-fosses | canon, précision | 1–5 | 3,1 s | 21 |
| canon-croises | canon, précision | 2–5 | 4,8 s | 28 |

Les 4 variantes de chaque morceau sont prouvées jouables par le solveur (aucune dans `PHASE_REFUSED`, 8 phases essayées). `canon-barrage` v3 est une voie fermée.

## Part des jours qui en contiennent (365 jours g27 depuis le 18/12)
**180 jours sur 365 (49 %)** ont au moins un morceau à canon ou à ennemi ; 146 (40 %) un canon, 114 (31 %) un patrouilleur ; 266 morceaux au total. Par thème (jours / avec) : nuit 73/44, néon 73/38, glace 73/33, usine 73/34, forêt 73/31. `CANNON_DAY_PERMILLE` 500, au plus 2 morceaux par jour.

## Captures
![canon et son avertissement](img/lot-jc1-a-canon-avertissement.png) ![boulets en vol](img/lot-jc1-b-boulet-couloir.png)
![patrouilleur écrasé](img/lot-jc1-c-ennemi-ecrase.png) ![mort de côté contre un patrouilleur](img/lot-jc1-d-mort-contre-ennemi.png)

## Vérifié
- Références v3 à v14, jours figés et rediffusions **inchangés** (un jour g26 se génère à l'identique par la version 14) ; nouvelles références v15 (jour du 19/12 : un néon avec `ennemi-ilots` et `canon-ennemi-ilot`, morts par ennemi, aucune mort par boulet dans les essais fictifs).
- `packages/core`, `packages/jump-sim`, `apps/jump` : 111 fichiers de tests verts ; `typecheck`, `fiches`, `traductions`, `consignes` à jour ; budget Jump : **403 588 o ; plafond `jump.jsCss` relevé de 402 à 406 Ko — proposé par le lot, à confirmer par Nathan** (refusé : retirer la ligne de `budgets.md`, et le lot retire ~1,6 Ko). Le dessin des canons (`course-canons`, 9,4 Ko) est à la demande.
- Mesures (120 jours) : 0 secours, auteur 28–32 s, course à vide max 1,98 s ; variété sur 365 jours : 0 secours, W = 4 tenu. Sur 1 095 jours, 3 secours contre 4 en g26 (sel `CANNON_SALT` choisi parmi 12 pour cela).
- e2e Chromium des specs Jump listés (dont le nouveau `canons.spec.ts`).

- CI : `apps/api/test/jump.test.ts` ne lit que les jours figés d'avant « aujourd'hui » (l'image porte aussi ceux du lendemain) ; `smoke.ts` refuse la version `+ 1` (avec `- 1`, c'était la version du jour figé en g26) ; `banc-jump.ts` : 120 essais pour garder ≥ 45 morts.

## Non vérifié / à trancher par Nathan
- **Zone partagée (à décider)** : outre `scripts/unit-durees.json` (une ligne par nouveau test), la bascule g27 casse des tests d'`apps/api` qui servent des jours passés. Corrigés ici, **hors des zones de Jump** (le job `zones` le dit) : `apps/api/test/calendrier.ts` + son import dans `helpers.ts`, `niveauxFil.test.ts` (dates en décembre ; l'assertion « sans la déclaration, un autre niveau » n'est plus observable pour un jour g27), `jumpJourServiImmuable.test.ts` (dans la zone : compare maintenant aux niveaux g26 de la version 14). Commit à part : à garder en renvoyant la PR à la plateforme, ou à reprendre dans un lot de plateforme.
- **Trois bancs de réponses régénérés** (`UPDATE_BANC=1`, accord de Nathan ; différence voulue : un jour d'octobre est g27 dans les bancs, qui ne servent pas les fichiers figés). Track : 3 entrées (seuils de médailles d'octobre dans `/api/portail/jour`) ; Tower : 1 (même réponse) ; Jump : 96 sur 242, toutes issues du niveau (versions de `/info`, identifiant, empreinte, temps, médailles, morts, lignes de `jump_levels`), **sauf une** : « le joueur 1 améliore son essai » passe de 200 à 409 `replay_copy` (l'essai choisi est devenu une copie de la preuve de l'auteur sur le niveau g27 ; le chemin « améliore » reste couvert par `jump.test.ts`). Vérifié par comparaison JSON avec les anciennes références.
- `chargement.spec.ts` (« le fichier figé n'arrive pas ») : sans jour figé du générateur en vigueur (avant le 18/12), il vérifie qu'aucun niveau d'un autre générateur n'est servi (le jeu reste hors « prêt ») ; la version d'origine reprend dès qu'un jour g27 est figé.
- **Bascule `2026-12-18` à décaler** si la mise en production a lieu après le 17/12 (« Mettre en production » refuse une bascule à aujourd'hui ou avant). **Jours g26 du 07 au 17/12 figés ici** (`freeze:days` lancé sur le code de `main`, générateur 26) : sans eux, le code g27 refuse de générer un jour g26 et l'aperçu répondait 503 (`level_unavailable`) ; `servi-verifier` les compare à ce que sert la production.
- `npm audit --omit=dev` : 1 avis `ws` (sévérité haute) apparu dans le registre, aucune dépendance ajoutée par ce lot.
- Firefox, WebKit et quelques specs hors liste (variété, voie lente…) non lancés.
- Fin de lot : passation de Jump (`docs/jump/passation.md`) mise à jour et `npm run tableau` lancé (le script est arrivé avec `main` ; il manquait avant la fusion).
- Choix proposés : les cinq thèmes ont canons et ennemis (peaux : bois, fonte, givre, lune, néon ; coccinelle, robot, givre, ombre, cube ; le Désert devra compléter les `Record<ThemeName,…>`) ; rouge réservé au danger, annonce neutre ; aucune secousse.
