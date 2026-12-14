# Lot PCG3 (plateforme) — Le ménage : budgets, zones de Track, budget des e2e

*13 décembre 2026. Branche `claude/plateforme-budgets-zones-dz9jih` (PR de plateforme). Il tourne en parallèle de TCG8 et ne touche ni `crazygames/`, ni `scripts/crazygames-video.mjs`, ni son workflow, ni `apps/web/vite.video.config.ts`.*

## Ce qui change, avant → après
| Décision de Nathan | Avant | Après |
|---|---|---|
| 1. Ligne `track.menu` (`menu-*.js` et ce qu'il importe hors du premier chargement) | aucune ligne | **8 Ko** (famille `demande`), mesure à la pose **6 874 o**, marge 1 126 o ; dans `budgets.md`, `scripts/budgets.mjs` (`ENTREES_TRACK_A_LA_DEMANDE`, `CLES_MESUREES`) et `budget.lignes` de la fiche de Track |
| 2. `portail.classement` | 57 Ko (56 636 o mesurés : marge 364 o) | **60 Ko** (relèvement écrit dans « Relèvements » ; marge ≈ 3,4 Ko) |
| 3. Zones de Track | `docs/track/**` déjà dans `zones.jeu` (règle `docs/<id>/`) ; `docs/regles/web/**` refusé | **`docs/regles/web/**`** : `CHEMINS_HERITES.track` (`packages/core/src/fiche.ts`, l'entrée `docs/regles/web/`) **et** `zones.jeu` de `config/jeux/track.json` (la validation des fiches n'accepte que ce qu'une des deux règles permet) ; projection `ci.json` régénérée. Rien n'est déplacé |
| 4. Budget e2e d'une PR (`BUDGET_E2E_S`) | 900 s | **1 000 s** ; `campagne-classement.spec.ts` et `lobby.spec.ts` quittent `e2e.regression` de la fiche et gagnent leur durée « essentiel » (40 s et 20 s, `durees.json`) |
| 5. Durée maximale des tests d'une PR de Jump (`ciZones.test.ts`) | 60 s | **65 s** (`main` ne l'avait pas : aucune trace du lot TCG7 dans le dépôt ; un conflit trivial est possible si TCG7 le change aussi) |

## Mesure du budget des e2e
PR large du test « le budget » (neuf fichiers : sim, rendu, Salon, Garage, `@cdj/ui`, profil, serveur, noyau), `specsPour(…, { budget: Infinity })`, durées de `durees.json` (celles de `npm run mesure-ci -- --specs`), hors fumée :
- **avant : 29 specs, 900 s** (marge nulle) ; **après : 31 specs, 960 s** (+40 s `campagne-classement`, +20 s `lobby`) ; plafond **1 000 s**, marge 40 s.
- **`campagne.spec.ts` (45 s) n'était pas en Régression** : il était déjà dans l'Essentiel et dans ces 900 s ; seuls les deux autres reviennent.
- Borne haute (tous les specs de zone, hors Régression et fumée, tous jeux) : 2 630 s — un PR de cette largeur reporte la suite à la CI de `main` et le nomme dans le résumé, comme avant.

## Vérifié (local)
`ciZones.test.ts`, `budgets.test.ts` (portail), `fiches.test.ts` (core) : 88 tests verts. `npm run fiches` à jour. `track.menu` et `portail.classement` mesurés par `mesuresParLigne` après `npm run build`.

## À savoir
- `track.menu` ne compte que le JS (comme les autres lignes de Track). **Sa feuille `menu-*.css` (1 575 o gzip) est comptée avec `track.jsCss`** : le filtre de `mesureTrack` n'exclut pas ce préfixe. Hors périmètre (« toute autre ligne de budget ») : à décider si Nathan veut la sortir du premier chargement.
- Passations de la plateforme et de Track : décisions TCG2, TCG5, TCG6, PCG2 et U6 retirées ; `docs/tableau.md` régénéré.

## Pour les joueurs
rien
