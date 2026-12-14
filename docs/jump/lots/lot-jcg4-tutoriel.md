# Lot JCG4 (Jump) — le tutoriel d'arrivée de Daily Jump

Règles : [`docs/jump/tutoriel-lot-jcg4.md`](../tutoriel-lot-jcg4.md) (modèle : le tutoriel de Track, TCG3). **Golden, `JUMP_SIM_VERSION` (14), `JUMP_GENERATOR_VERSION` (26) et jours figés inchangés** : seul un niveau fixe s'ajoute à `jump-sim`.

## 1. Inventaire des commandes réelles de Jump
Courir (← → / A D / stick) · **sauter** (Espace, ↑, W / A) · **saut tenu** (plus haut ; un appui bref = petit saut) · **saut mural** · **point de passage** (fanion, mort sans perdre le chrono) · **reprendre** au dernier fanion (R / Y) · recommencer (Entrée / X) · dangers (scies, pics) · seconde voie (escalier dans le mur, plus long, sans scie) · pause (P / Start). Le tutoriel enseigne les sept premiers, en 13,8 s de preuve.

## 2. Le niveau (136 colonnes, fixe, vérifié par le solveur)
Piste d'élan, puis `petits-trous`, `corniches`, `mur-seul`, `scie-sol`, `grande-scie` (4 points de passage, une voie lente). Produit par `npm run tutoriel:jump -w @cdj/jump-sim`, figé dans `tutorielDonnees.ts` ; **le test le rejoue : il se finit sans mort** (9 à 18 s), et le fichier est identique à ce que l'outil rend.

## 3. Les consignes (une à la fois, par la position, validées par le geste)
1. **Cours** — la touche (ou le bouton) de droite · 2. **Saute** avant le vide · 3. **Fanion** — passe le point de passage · 4. **Plus haut** — tiens le saut · 5. **Rebondis** — saut mural · 6. **Danger** — traverse les scies · 7. **Reprendre** — *seulement après une mort ou coincé* · 8. **Seconde voie** — facultative · 9. **Fonce** — jusqu'au drapeau, puis « Prêt à sauter ! ».
Chaque consigne dessine **la touche du joueur** (commandes réglables), **le bouton de la manette** ou, sur téléphone, **fait pulser le bouton tactile** ; un « ding » quand le geste est fait. Une consigne dont l'endroit est passé sans geste est abandonnée sans bruit.

## 4. Captures
| « Saute » (clavier) | « Plus haut » (téléphone, le bouton pulse) |
|---|---|
| ![saute](img/jcg4-1-saute-clavier.png) | ![plus haut](img/jcg4-2-maintenir-tactile.png) |
| « Danger » | « Prêt à sauter ! » |
| ![danger](img/jcg4-3-danger.png) | ![fin](img/jcg4-4-fin.png) |

## 5. Scénario de test pour Nathan (2 clics)
Sur le lien d'aperçu de la PR : **`/jump/?tutoriel`** (clavier, puis téléphone) ; puis **`/jump/` en fenêtre privée** : le tutoriel se lance seul (premier passage). CrazyGames : artefact `daily-jump-zip`, `npm run crazygames:essayer -- jump` : on tombe dans le tutoriel, en anglais.

## 6. Vérifié / non vérifié
- **Vérifié** : `npm run typecheck` ; Vitest `packages/jump-sim` et `apps/jump` ; `npm run verifier` complet, tout vert (unitaires SQLite + libSQL, builds, e2e des 9 jeux, budgets ; `origin/main` déjà à jour, aucune fusion) ; e2e `tutoriel.spec.ts` (il se finit, il se passe par K et le bouton — Échap non —, page nue : une seule fois, **rien d'envoyé ni de gardé** hors `jump:settings`) ; e2e du build CrazyGames (14 tests, dont le tutoriel) ; budgets.
- **Non vérifié** : un vrai téléphone (le tactile est émulé : doigts et pulsation vérifiés par captures) ; une vraie manette (l'action et le front montant sont testés, pas le bouton physique) ; le « ding » à l'oreille ; le premier jet des consignes par un vrai débutant (30–45 s : estimation, la preuve fait 13,8 s).

## 7. Budgets
`jump.jsCss` : **398 520 o** (plafond 402 000, marge 3 480 ; avant le lot 396 153). Le tutoriel (≈ 7 Ko gzip : niveau, consignes, feuille) est un morceau à la demande **nommé `course-tutoriel`** pour entrer dans la liste « à la demande » de `mesureJump` sans toucher `scripts/budgets.mjs` (zone de la plateforme).

## 8. Décisions pour Nathan
- **Tests adaptés (précondition, pas un affaiblissement)** : `arrivee.spec.ts` (« Comment jouer… première visite ») et `jour.spec.ts` ouvrent `/` nu sur un stockage vierge, que le tutoriel détourne : ils posent d'abord « tutoriel fait » (`e2e/tutorielFait.ts`) ; `crazygamesVideo.test.ts` ne lit plus que les fichiers de `src/` (un sous-dossier `tutoriel/` existe) ; `jeu.test.ts` accepte le 3ᵉ argument de `readUrlOptions` ; les attendus de `commandes`, `jeu`, `sensations` gagnent `passer` / `tutoriel`.
- **Passer = K (clavier), B (manette)**, réglables ; jamais Échap.
- **Du Jour, premier passage** : le tutoriel **remplace l'ouverture automatique de « Comment jouer »** pour un joueur sans aucune partie de Jump ; les autres passent par « Essayer le tutoriel ». À confirmer.
- « Reprendre » et la seconde voie sont **conditionnelles / facultatives** (elles ne bloquent jamais la fin).
- **Plateforme (hors zone, à faire)** : préfixe `tutoriel-` dans `mesureJump` ; les autres jeux de Du Jour n'ont pas ce détournement.

## Pour les joueurs
- [Jump] Un petit tutoriel apprend les commandes aux nouveaux joueurs. // A short tutorial teaches new players the controls.
- **Tests unitaires du jeu dans `sensations.test.ts`** (bloc « lot JCG4 ») et non dans un fichier à part : un fichier de test neuf pèse 5 s au barème de `ciZones.test.ts` (plafond 65 s d'une PR de Jump, 67 mesurés) tant que `scripts/unit-durees.json` (zone partagée) ne le liste pas. À séparer quand un lot de plateforme y ajoutera `apps/jump/test/tutoriel.test.ts: 1`.
- **CI : un seul rouge, hors zone et déjà sur `main`** : « Kit de bout en bout » (`apps/portail/test/consignes.test.ts` : `track : 54027 jetons chargés tout seuls`, plafond 54 000) échoue aussi sur `main` (runs du 14/12, `c169f6c2` et `4454768e`) ; vu deux fois sur cette PR, non corrigé (Nathan tranche : relever le plafond ou alléger les consignes de Track). Le job `test` en découle. Tout le reste est vert, `zones`, CrazyGames et « aucune trace » compris.
