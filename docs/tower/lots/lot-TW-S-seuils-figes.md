# Lot TW-S (Tower) — Un jour figé de Tower garde ses seuils

*14 décembre 2026. Branche `claude/tower-frozen-day-thresholds-pxba02`, PR brouillon, étiquette `jeu:tower`. Tourne en parallèle de TCG9.*

## Pour les joueurs
rien

## Ce que j'ai trouvé
- **En production Tower lisait déjà les seuils de son fichier** : le serveur (`calculer`, option `frozen` de `server.ts`) et le jeu (`preparation.ts`) prennent `medailles` du fichier préparé. Le « 52 800 contre 46 997 » du lot PCG4 vient du **banc `makeApi`**, qui ne charge aucun fichier de jour de Tower (`towerFrozen` absent) : sans fichier, c'est bien l'estimation du jour (52 800). Avec le fichier, le serveur sert 46 997 (sondé).
- Ce qui manquait : une **seule fonction** (comme `seuilsDuJour` de Blocks), des tests qui tiennent la règle, et l'empreinte qui s'y appuie.

## Livré
- `seuilsDuJour` (`packages/tower-sim/src/medailles.ts`) : seuils du fichier, sinon l'estimation. Utilisée par `apps/api/src/tower.ts`, `apps/tower/src/preparation.ts`, `apps/api/scripts/tower-empreintes.ts`. **Aucun résultat ni empreinte ne change** (`jours-passes`, golden, bancs : inchangés).
- Tests : `apps/api/test/towerSeuilsFiges.test.ts` (10/11 = 46 997 ; serveur = fichier sur 12 jours ; `MEDAILLES_VERSION` monte + estimation interdite : même seuils, règle relue en `-m3-` ; l'empreinte couvre les seuils) et `apps/tower/test/seuilsDuJour.test.ts` (le jeu : 46 997 définitifs, trois autres jours).
- Consignes : `apps/tower/CLAUDE.md` « Les seuils d'un jour figé (lot TW-S) ».

## Seuils avant (recalcul, règles courantes) et après (fichier), Diamant en mm
| jour | avant | après |
|---|---|---|
| 10/11 | 52 800 | 46 997 |
| 13/11 | 33 000 | 48 396 |
| 03/12 | 52 800 | 47 245 |

## À savoir / décisions de Nathan
- **`classementSeuils.test.ts` (plateforme, hors zone)** dit que Tower recalcule : c'est le banc sans fichier. Le commentaire et l'attente de ce test sont à corriger par un lot de plateforme (donner `towerFrozen` au banc).
- **Fichier refusé** (preuve qui ne redonne plus le Diamant écrit) : le serveur génère le jour et sert l'estimation, par choix du lot T4 ; non changé. Les jours seulement figés (04/12, 05/12 : `medailles: null`) servent l'estimation courante (leur empreinte la couvre).
- Non lancé en local : les e2e (la CI de la PR les lance).
