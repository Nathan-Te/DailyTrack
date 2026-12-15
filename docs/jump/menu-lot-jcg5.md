# Le menu principal de Daily Jump (lot JCG5)

Maquette : `docs/jump/maquettes/menu-et-campagne.html`, écran « menu » (README MQ1). Famille du menu de Track (TCG5, `apps/web/src/menu/`), identité de Jump : Lilita One, néon violet, le personnage au centre. **Présentation seule : la simulation, les niveaux, les rediffusions et les jours figés ne changent pas.**

## Quand le menu existe (`menuPrincipalJump`, `apps/jump/src/menuOption.ts`, testé dans `test/manette.test.ts`)
- **Build CrazyGames** : toujours (`VITE_MENU_PRINCIPAL=1`, posé par `vite.crazygames.config.ts`). Titre « Daily Jump », aucun extra de Du Jour (le module `course-menuDuJour` n'entre pas dans le zip : `crazygamesAucuneTrace.test.ts`).
- **Production de Du Jour** : jamais, quoi que dise l'adresse (`VITE_PRODUCTION=1` : le menu et ses extras sont retirés à la construction ; premier chargement +101 o seulement).
- **Du Jour hors production** (recette, aperçus, local) : sur **la page nue du niveau du jour** (même définition que le tutoriel : ni `?debug`, `?seed`, `?api`, `?theme`, `?archives`, `?accueil=0`…), et partout où `?menu` est écrit ; **`?menu=0` l'ancien accueil**. *Écart assumé avec Track* (menu par défaut, `?parcours=0` pour le couper) : un menu par défaut aurait réécrit une douzaine de specs e2e qui ouvrent l'accueil avec `?debug`.
- Une seule décision, un module minuscule du premier chargement ; tout le reste est à la demande (`import()`).

## Modules (noms `course-*` : hors de la mesure `jump.jsCss`, comme `course-tutoriel`)
- `menu/menuLogique.ts` (pur, testé) : `etatDesTuiles(HomeView)`, `SautDuHeros` (un toucher pendant un saut est gardé, un seul), `RENOMMES` (la pause et l'arrivée disent « Menu », la fin du tutoriel « Direction le menu ! »).
- `menu/course-menu.ts` + `menu.css` : le menu, qui **implémente la même interface `Home` que l'ancien accueil** (`main.ts` ne change pas : musique « menu », pause, message en direct, manette). `menu/course-menuDuJour.ts` : « ‹ DU JOUR », profil, jours passés, classement, partage, communauté (Du Jour seulement).
- Textes : `catalogue.menu.{fr,en}.ts` (communs), `catalogue.menu.dujour.{fr,en}.ts` (Du Jour). Après le tutoriel (et « Passer ») la destination est `?menu` (`menuHref`).

## Ce que le menu contient
Tuiles : **Campaign** (grisée « Soon » à JCG5 ; **active depuis JCG6**, voir `campagne-lot-jcg6.md`), **Daily Challenge** (niveau, compte à rebours, série, état du jour), **Carnage** (ouvert après l'arrivée du jour), **Settings**, « Comment jouer ». **Look** (lot JCG7 : `#menu-look`, « 12 / 34 objets », voir `look-lot-jcg7.md`). Le personnage saute au toucher (`#menu-heros`, `data-sauts`) ; **depuis JCG7 c'est le personnage du jeu** (`Acteur` de `apparence/course-lookActeur.ts` : `creerPersonnage`, avec le look équipé), plus un dessin à part. Identifiants : `#menu-principal` (dialogue), `#menu-jour`, `#menu-campagne`, `#menu-carnage`, `#menu-reglages`, `#menu-aide`.
- **Décor fixe** (`.menu__decor`, une nuit néon comme la maquette : `src/menu/fond-neon.jpg`, une capture d'un niveau du thème Neon (25 Ko, personnage effacé) floutée et assombrie par la feuille, sous des bandes en biais et des lueurs jaune et mauve ; absente du build de production avec le reste du menu) : **jamais le thème du jour** (leçon de TCG9) ; textes sur tuiles pleines, contraste indépendant du décor.
- **Jamais Échap** ; **manette** : action principale `#menu-jour` (`ECRANS_MANETTE`) ; **iPhone** : `env(safe-area-inset-*)` ; paysage de téléphone (≤ 520 px de haut) : titre sur une ligne, Réglages sous Carnage, le pied sur toute la largeur ; portrait : une colonne qui défile, intervalles et tuiles élargis. Campagne est la grande tuile jaune « endormie » (la seule jaune), Défi du jour a le trait cyan, Carnage le trait rouge. CrazyGames : `habillage.css` garde la place du bouton « Privacy ».

## Tests
`test/manette.test.ts` (option, tuiles, saut, textes) · `e2e/menu.spec.ts` (**tutoriel → menu → niveau du jour → menu**, fiche `config/jeux/jump.json` et `durees.json`) · `crazygames/e2e/build.spec.ts` (le zip ouvre le menu, tailles 1920 × 1080, 844 × 390, 390 × 844, sans blocs superposés) · `test/admin.test.ts` (`?menu` dans `/jump/admin/`).

## La barre blanche retirée
Le trait de lumière qui balayait l'écran au passage d'un morceau (`#fx-trait`, JCG3) n'existe plus (code, CSS, panneau `?debug&fx`, `sensations-lot-jcg3.md`). Restent le tic et les étincelles ; le curseur `morceau` du panneau les règle.
