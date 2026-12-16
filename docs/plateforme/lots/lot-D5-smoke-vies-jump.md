# Lot D5 — le smoke des vies de Jump

## La cause
Le smoke prenait les vies mortes de **six essais fictifs d'une seule graine** (`0x5e0e`) sur le niveau du jour. Sur certains niveaux, ces six essais ne meurent jamais : il n'y a alors aucune vie à envoyer, le serveur ne reçoit que la vie forgée (`0 acceptée(s) sur 1`).
**Ce n'est pas une régression de `demoAttempts`** : `jump-sim` n'a pas bougé depuis le 06/11 (lot 33), les niveaux sont ceux du générateur g26. Le smoke dépend du niveau tiré ce jour-là.

## Ce que disent les mesures
- Rejeu de la même sélection (code et jours figés de `main`) du 25/11 au 31/12/2026 (37 jours) : **3 jours sans aucune mort** — 2026-12-04, 12-10, 12-26 ; sur 60 jours (jusqu'au 23/01/2027), les mêmes trois. Les autres jours ont 2 à 30 morts.
- Les runs de `main` : `api-image` n'a échoué **que** sur la run de nuit du 04/12 (jour 2026-12-04, l'un des trois). Les runs du 25/11 au 03/12 et du 05/12 l'ont passé ; leurs échecs (`e2e`) sont d'une autre cause. Le « rouge depuis le 30/11 » n'est donc pas ce que montrent les journaux : c'est un rouge **les jours sans mort**, qui reviendra le 10/12 et le 26/12 sans ce lot.

## Le correctif (le smoke seulement ; `demoAttempts` et les golden de Jump ne bougent pas)
`apps/api/scripts/mortsFictives.ts` : essaie la graine `0x5e0e`, puis `+1`… (**20 au plus**) et rend les vies mortes de la première qui en a. Sur un jour qui meurt déjà, la graine et donc les vies sont celles d'avant. Le smoke échoue avec un message clair (niveau, nombre de graines) si aucune ne meurt. Aucun seuil relâché, aucune étape retirée.

## La preuve
`apps/api/test/smokeMortsJump.test.ts` (**Régression**, ≈ 46 s en local : `regressionUnitaires`, `unit-durees.json`, exclu du projet libSQL) rejoue ce choix sur 60 jours depuis le 25/11 : chaque jour donne au moins une vie qui finit par une mort au rejeu, et il vérifie qu'une autre graine a bien été nécessaire (sinon le test ne prouverait rien).
Règle ajoutée : `docs/regles/racine/tests-et-ci.md`, « Écrire un test stable ».

## Vérifié / non vérifié
- Vérifié : le test (vert, 46 s) ; `npm run typecheck` ; le smoke complet de bout en bout contre un serveur local (`api-image` en CI reste à voir sur la PR : l'étape des vies passe, 2 vies acceptées, la forgée écartée).
- Non vérifié : un smoke contre un jour sans mort réel (le serveur de test est au jour du jour) — le test des 60 jours le couvre à la place.
- Hors lot, constaté sur `main` en local (Windows, fins de ligne) : `apps/jump/CLAUDE.md` à 12 039 jetons (plafond 12 000) pour `npm run consignes`, et deux tests de `ciZones.test.ts` sur `ci.yml` en CRLF ; je n'y ai pas touché.

## Pour Nathan
Retour du README ; avec `api-image` vert sur la PR, « Mettre en production » peut repartir.
