# Lot JCG5 (Jump) — le menu principal de Daily Jump, et la barre blanche retirée

Règles : [`docs/jump/menu-lot-jcg5.md`](../menu-lot-jcg5.md). **Simulation, golden, `JUMP_SIM_VERSION`, générateur et jours figés inchangés** (présentation seule). Campagne (JCG6), accessoires (Look), physique et niveaux : hors périmètre.

## Ce qui change
- **Le menu** (maquette MQ1) : Campaign grisée « Soon », Daily Challenge (niveau, compte à rebours, série, état), Carnage (après l'arrivée du jour), Settings, « Comment jouer » ; le personnage au centre saute au toucher ; **pas de tuile Look**. Titre « Daily Jump » sur CrazyGames, « Du Jour / Jump » sur Du Jour, qui garde « ‹ DU JOUR », profil, jours passés, classement, partage. Français + anglais, marges iPhone, action principale à la manette, jamais Échap.
- **Décor fixe** (CSS, nuit néon : une capture d'un niveau Neon floutée, comme la maquette, jamais le thème du jour ; retouche : couleurs et disposition resserrées sur la maquette, téléphone aéré). Après le tutoriel, la destination est le menu (le tutoriel remplace l'ouverture de « Comment jouer »).
- **Option `menuPrincipal`** : toujours au build CrazyGames ; **jamais en production** ; Du Jour hors production : page nue et `?menu`, `?menu=0` coupe.
- **Barre blanche retirée** (code, CSS, panneau `?debug&fx`, fiche des sensations) ; le tic et les étincelles restent.
- `/jump/admin/` : case « Menu principal » et préréglage.

## Captures
| Du Jour, ordinateur | Téléphone en paysage, au sommet du saut | CrazyGames |
|---|---|---|
| ![menu Du Jour](img/jcg5-1-menu-dujour.png) | ![saut](img/jcg5-2-menu-saut-telephone.png) | ![CrazyGames](img/jcg5-3-menu-crazygames.png) |

## Scénario de test pour Nathan (2 clics)
Sur le lien d'aperçu de la PR : **`/jump/?menu`** (en fenêtre privée : le tutoriel d'abord, puis le menu). Toucher le personnage ; **Défi du jour**, finir le niveau, « Menu » ; au passage d'un point de passage, plus de barre blanche. CrazyGames : artefact `daily-jump-zip`.

## Vérifié / non vérifié
- **Vérifié** : `npm run typecheck` ; Vitest `apps/jump` et `packages/ui` (dont le bloc menu de `manette.test.ts`, catalogues, traductions régénérées) ; e2e Jump complet sur Chromium (147 verts, construit comme la CI avec `VITE_LANCEMENT_PREMIER_JOUR`), dont **`menu.spec.ts` « tutoriel → menu → niveau du jour → menu »** ; e2e du build CrazyGames (15 tests) et `crazygamesAucuneTrace.test.ts` ; la production n'embarque aucun morceau du menu.
- **Non vérifié** : un vrai téléphone (le toucher et les marges iPhone sont émulés) ; une vraie manette ; le menu sur Firefox et WebKit (seul Chromium a tourné ici).

## À décider (Nathan)
- **Écart avec Track** : sur Du Jour hors production, le menu n'est le défaut que sur la page nue (plus `?menu`), pas partout avec `?menu=0` pour le couper : sinon une douzaine de specs qui ouvrent l'accueil avec `?debug` étaient à réécrire. À confirmer.
- Specs adaptés : `arrivee.spec.ts` (« Comment jouer » : `?menu=0`), `tutoriel.spec.ts` (la page nue mène au menu), `crazygames/e2e/build.spec.ts` (le menu remplace l'accueil ; le classement vide s'ouvre par `__jump.openBoard()`).

## Budgets (`docs/plateforme/budgets.md`)
`jump.jsCss` en production : **390 239 o sur `main`, 390 340 o avec le lot (+101 o)** ; recette 391 156 o ; plafond 402 000. Le menu est à la demande (`course-menu*`, ≈ 7,7 Ko gzip, hors mesure). La colonne « mesuré » du tableau (382 856) date d'avant JCG3 : à remesurer par un lot de la plateforme.

## Pour les joueurs
- [Jump] La barre blanche qui balayait l'écran au passage d'un point de passage a disparu. // The white bar that swept across the screen when passing a checkpoint is gone.
