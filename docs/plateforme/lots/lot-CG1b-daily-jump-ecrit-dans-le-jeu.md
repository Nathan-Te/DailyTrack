# Lot CG1b — « Daily Jump » écrit dans le jeu (CrazyGames)

Règles : `docs/regles/racine/crazygames.md`, « Le nom affiché dans le jeu est celui de la page CrazyGames (lot CG1b) » (nouvelle règle : exigence du formulaire).

## Ce qui est fait
- **Accueil** : « DAILY » plus petit au-dessus de « JUMP », même police et même ombre que l'étiquette (`crazygames/titre.ts` + `habillage.css` : le build réécrit l'unique ligne de `home.ts` qui pose le titre ; **la construction s'arrête si cette ligne change**). Vérifié en 1920 × 1080, 844 × 390 et 390 × 844 : rien de coupé, `JOUER` atteignable (à 844 × 390 l'accueil défile, comme avant : l'étiquette est un peu plus haute).
- **Partout où le jeu se nomme** : 14 clés de catalogue (`CLES_NOM_DU_JEU`, `neutraliser.ts`) écrivent « Daily Jump » dans les deux langues : onglet, accueil, comment jouer, pause, arrivée, réglages, série (« Daily Jump streak » / « Série Daily Jump »), ligne à partager (déjà), message « tourne ton téléphone ». Aucune chaîne en dur. Les mots d'action (bouton de saut, « jump ») restent.
- **Tests** : « aucune trace » sur le zip (titre et nom dans le code, aucun « Jump » seul hors action) ; `crazygamesNom.test.ts` ; e2e du zip : accueil en trois tailles et texte de chaque écran en anglais et en français. Essai de mutation : une clé retirée fait échouer le test.
- **Le jeu de Du Jour ne change pas** : aucun fichier hors `apps/jump/crazygames/`, `apps/jump/vite.crazygames.config.ts` et des tests ; preuve : construire avec et sans les fichiers du lot (`git stash -u`, `npm run build`) donne les mêmes empreintes pour les 3 046 fichiers de tous les `dist` (hors `tsconfig.tsbuildinfo`).

## Vérifié / non vérifié
- Vérifié : `npm run verifier` (vert) ; durées des deux tests CrazyGames ajoutées à `scripts/unit-durees.json` (le plafond « PR de DailyJump < 60 s » était à 63 s sur `main` : `crazygamesVideo.test.ts` n'avait pas de durée, 5 s par défaut ; plafond inchangé) ; `npm run typecheck` ; les tests de `apps/jump` liés à CrazyGames ; `npm run e2e:crazygames` (11 tests) ; captures regardées (3). Non vérifié : le workflow « Zip CrazyGames » (lançable sur `main` seulement) ; la CI de la PR est l'arbitre.

## Pour les joueurs
rien

## Scénario pour Nathan (2 clics)
1. Actions → « Zip CrazyGames », cible `production`, puis l'artefact `daily-jump-fichiers` : l'accueil affiche « DAILY JUMP ».
2. Téléverser les fichiers dans la soumission de CrazyGames, à la place des précédents.
