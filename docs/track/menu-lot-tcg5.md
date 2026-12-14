# Le menu principal et le Garage de CrazyGames (lot TCG5)

> Fiche du lot TCG5 (Track, préparation de CrazyGames). Renvoi dans [`apps/web/CLAUDE.md`](../../apps/web/CLAUDE.md). README : `docs/lots/lot-TCG5-menu-garage.md`. Maquette : `docs/crazygames/track/maquettes/`, écrans 2 (menu) et 8 (Garage). Dans `docs/track/` pour la même raison que la campagne (`campagne-lot-tcg4.md`).

## L'option `menuPrincipal` (CrazyGames seulement)
- **Allumée par** `VITE_MENU_PRINCIPAL=1` (le build CrazyGames la posera) **ou** l'adresse d'essai `?menu` (raccourci et case « Menu de CrazyGames » de `/track/admin/`). **Éteinte sur Du Jour** : l'accueil, le Garage et les déblocages de Du Jour ne changent pas ; rien du menu ni de la campagne n'y est chargé (`e2e/menu.spec.ts`, 3ᵉ test : aucun des morceaux `menu-`, `modeCampagne-`, `campagne-`, `campagneLogique-`).
- **Chargé à la demande** : `main.ts` importe `src/menu/menu.ts` en tête de page si l'option est là (`menuMod`) ; le menu remplace l'accueil (`HomeUi`, même hôte `HomeHost` : `monterMenu(hoteAccueil, plateau)`). Ses textes (`catalogue.accueil.menu.*.ts`) passent par `ajouterTextes` ; ils surchargent `arrivee.accueil` (« Menu ») et `tutoriel.fin.jour` (« Aller au menu »).
- **Le menu** (`#menu-principal`) : titre « DAILY TRACK », tuiles **Campagne** (coupe en cours, prochain circuit, barre de progression ; action principale de la manette), **Défi du jour** (thème et compte à rebours jusqu'au circuit suivant ; `onNewDay` à zéro), **Salon en direct** (grisée, « Bientôt »), **Garage**, **Réglages**, **Éditeur** (grisée, « Bientôt disponible »). Au centre, **la voiture choisie qui tourne**, posée sur la route (30 images/s, pas 20 : l'accueil reste à 20) ; le doigt la fait tourner hors des tuiles. Il efface les plaques de la course (comme le voile, `menu.css`) **sauf le plein écran**, passé en haut à droite (lot I7). Marges `env(safe-area-inset-*)` ; paysage téléphone (`max-height: 520px`) et portrait.
- **Pas d'Échap pour revenir au menu** (CrazyGames s'en sert) : « Accueil de Track » de la pause devient **« Menu »** (`#pause-home`). La fin du tutoriel mène au menu (`homeHref`), « Menu » de l'arrivée de la campagne aussi (`leaveToHome`).

## La voiture de départ et les déblocages (`DEBLOCAGES_CRAZYGAMES`)
- **Table à part**, `packages/sim/src/garageCrazyGames.ts` (léger : n'importe que `campagne` et `garage`), à côté de `DEBLOCAGES` (`garage.ts`, inchangé, celle de Du Jour) ; test `packages/sim/test/garageCrazyGames.test.ts`.

| voiture | condition |
|---|---|
| gt (« Moray »), civile | de départ — **la GT est choisie** au premier lancement |
| rallye, fourgon, evolution, roadster, pickup, muscle | finir la coupe 1, 2, 3, 4, 5, 6 |
| proto | 10 Diamants dans la campagne |
| monoplace | finir la coupe 8 |

- **Une coupe compte finie quand son 5ᵉ circuit l'est** (`progresDe`, `src/menu/regleCrazyGames.ts`) : en jeu normal c'est la même chose (on ouvre les circuits dans l'ordre) ; avec `&debug&ouverte`, finir le 1-5 suffit (scénario de recette). Avant, la coupe en cours compte ses circuits finis (« Finir la coupe 3 · 2/5 »).
- **La règle se pose dans le jeu** par `regle.r` (`src/voiture/choix.ts`, premier chargement : un champ et deux lignes) : `voituresDebloquees` la lit ; `noterDeblocages` (l'état du serveur de Du Jour) l'ignore ; le Garage (`garage.ts`) lit ses conditions et son état (`regle.r.statut()`) au lieu du serveur et **n'envoie pas le choix au serveur**. La progression est **celle de la campagne, sur l'appareil** (records `cdj:best:*`, données de jeu) : aucune clé nouvelle. Le build CrazyGames la branchera sur la sauvegarde du compte.
- **L'arrivée d'un circuit qui débloque une voiture** l'annonce (« Nouvelle voiture : Badger ! ») avec **« L'essayer »** (`#campagne-essayer[data-voiture]`), qui l'équipe (`regle.r.essayer`). « Suivant » après le dernier circuit d'une coupe dit **« Suivant : coupe N »**.
- Le Garage montre ce qu'il faut pour gagner chaque voiture verrouillée (`garage.carte.coupe` / `garage.carte.diamants`, `garage.condition.*`), les 8 couleurs et les 8 motifs ; ses vignettes sont un rendu de chaque modèle (`garageVignettes.ts`, distinctes : vérifié par l'e2e).

## Plus de studio au Garage ni au menu (décision de Nathan, mesures)
- **La voiture est posée sur la route**, à sa place de départ, **sous le soleil de la scène** : le plateau miroir (lot 40c) et les deux lumières de présentation (`garageStudio.ts`) sont supprimés. **Règle : aucune lumière ajoutée à la scène hors course** — une lumière change la clé de tous les shaders : 9 programmes recompilés, écran figé 1,9 s à l'ouverture du Garage et 1,66 s au départ depuis le menu (mesuré ; 0,65 s et 0,19 s sans elle). `test/menu.test.ts` l'interdit au menu et au Garage. Les lignes « plateau qui reflète un peu » de `docs/regles/web/garage-lot-41.md` et `voiture-lots-40-40b-40c-et-42.md` (zone partagée) sont à mettre à jour par un lot de la plateforme.
- **Cadence** : le menu et le Garage sont rendus à 30 images/s sur téléphone (l'accueil de Du Jour, qui survole de loin, reste à 20) ; le menu garde sa place libre jusqu'au redimensionnement (pas de mise en page forcée par image).
## Retouches de TCG4b
- **Étiquettes des fantômes** : quand des fantômes roulent à moins de 6 m l'un de l'autre (au départ), leurs étiquettes s'empilent (`etagesEtiquettes`, `fantomesMedailles.ts` ; `__cdj.campagne.fantomes[].etage`) ; séparés, elles reviennent à leur place.
- **Rien de la campagne sur Du Jour hors `?campagne`** : vérifié dans le navigateur (3ᵉ test de `e2e/menu.spec.ts`) et dans le code (tout passe par `campagneMod` / `CAMPAGNE_OPTION` / `menuMod`).

## Budgets
Premier chargement `track.horsThree` : 158 815 o mesurés après le lot (plafond 159 000) — à remesurer par `node scripts/budgets.mjs`. Le menu est un morceau à la demande (`menu-*.js`, `menu-*.css`) ; une ligne `track.menu` est proposée au README (ligne de `scripts/budgets.mjs`, zone partagée).

## Essais
`apps/web/test/menu.test.ts` (règle, choix de départ, conditions, manette), `test/campagne.test.ts` (étages des étiquettes), `test/admin.test.ts` (`?menu`), `e2e/menu.spec.ts` (tutoriel → menu → Garage → campagne → 1-1 ; 1-5 → la rallye ; Du Jour sans menu). Captures : `CAPTURES=1 npx playwright test captures-lot-tcg5 --project=chromium`.

## Lot TCG9 : le décor du menu
Le menu n'est plus posé sur le thème du jour (nuit : presque noir, cône des phares) mais sur **un décor fixe et lumineux, de jour** (palette « stade », `paletteDepart` de `main.ts`) ; la scène du circuit revient quand on court et le décor fixe quand on revient au menu. Voir `docs/regles/racine/crazygames.md` (lot TCG9). Test : `apps/web/e2e/menu.spec.ts` (« le menu a un décor fixe, clair et sans phares »).
