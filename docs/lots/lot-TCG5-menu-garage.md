# Lot TCG5 (Track) — Le menu principal et le Garage de Daily Track (CrazyGames)

Le parcours de CrazyGames est assemblé : **tutoriel → menu → campagne, Défi du jour ou Garage**. Le menu n'existe qu'avec l'option `menuPrincipal` (`VITE_MENU_PRINCIPAL=1`, que le build CrazyGames posera) ou l'adresse d'essai `?menu` : **Du Jour ne change pas**. Règle : `docs/track/menu-lot-tcg5.md`. Golden et `SIM_VERSION` inchangés.

## Essayer (2 clics)
Sur l'aperçu de la PR : **`/track/?menu&tutoriel`** › passer le tutoriel › « Aller au menu » › Garage (les voitures à gagner dans la campagne) › Campagne › finir le 1-1. Puis **`/track/?menu&campagne=1-5&debug&ouverte`** › finir le 1-5 : « Nouvelle voiture : Badger ! », « L'essayer » l'équipe, et « Suivant : coupe 2 ».

## Ce qui a changé
- **Le menu** (`src/menu/menu.ts`, `menu.css`, chargés à la demande) remplace l'accueil quand l'option est là. Il porte le titre « DAILY TRACK » et six tuiles :
  - **Campagne** : coupe en cours, prochain circuit, barre ; c'est l'action principale de la manette (`manette.ts`) ;
  - **Défi du jour** : thème et compte à rebours ;
  - **Salon en direct** : grisée, « Bientôt » ;
  - **Garage** ;
  - **Réglages** ;
  - **Éditeur** : grisée, « Bientôt disponible ».

  Au centre, la voiture choisie tourne, posée sur la route, et le doigt la fait tourner. Les plaques de la course s'effacent ; le plein écran reste, en haut à droite. Il y a les marges de l'iPhone, une mise en page pour le téléphone en paysage et en portrait, et les textes en français et en anglais (`catalogue.accueil.menu.*.ts`). **Pas d'Échap** : dans la pause, « Accueil de Track » devient **« Menu »**. La fin du tutoriel dit « Aller au menu » et y mène.
- **Les déblocages de CrazyGames** : la table `DEBLOCAGES_CRAZYGAMES` (`packages/sim/src/garageCrazyGames.ts`) est à côté de `DEBLOCAGES`, qui ne change pas.
  - La GT (« Moray ») et la civile sont offertes ; **la GT est choisie au premier lancement**.
  - Les autres voitures se gagnent en finissant les coupes 1 à 6 et 8, plus 10 Diamants pour la proto.
  - La règle se pose dans le jeu par `regle.r` (`voiture/choix.ts`, deux lignes au premier chargement ; `menu/regleCrazyGames.ts`). Le Garage montre « Finir la coupe 3 · 2/5 » et la condition en toutes lettres.
  - Sous cette règle, **rien n'est envoyé au serveur** (ni le choix de voiture, ni l'état des déblocages de Du Jour).
  - La progression est celle de la campagne, sur l'appareil ; **aucune clé de stockage nouvelle**.
- **L'arrivée de la campagne** : une voiture débloquée s'annonce avec « L'essayer » (`#campagne-essayer`). « Suivant » propose la coupe suivante après le 5ᵉ circuit.
- **Retouches de TCG4b** :
  - les étiquettes des fantômes proches s'empilent (`etagesEtiquettes`, à moins de 6 m) ;
  - rien de la campagne ni du menu ne se charge sur Du Jour, ce que vérifie le 3ᵉ test de `menu.spec.ts`.
- **Page d'outils** : case et raccourci « Menu de CrazyGames » (`?menu`).

## Décisions prises dans le lot
- **Une coupe compte finie quand son 5ᵉ circuit l'est.** C'est la même chose en jeu normal, puisqu'on ouvre les circuits dans l'ordre ; avec `&debug&ouverte`, finir le 1-5 débloque la rallye, comme le scénario le demande.
- **Les vignettes du Garage étaient déjà distinctes** : un rendu de chaque modèle, en silhouette si la voiture est verrouillée (`garageVignettes.ts`). L'e2e vérifie que les 10 images sont différentes ; la maquette, elle, répétait la même.
- **L'identifiant `#menu` était pris** par la rangée d'outils de la course : le menu s'appelle `#menu-principal`.

## Retour de Nathan sur l'aperçu (Garage sur téléphone)
- **Cartes écrasées** : sous la règle de CrazyGames, la condition (« Finir la coupe 2 · 0/5 ») passe sur sa ligne, au-dessus du cadenas et des cases (`garage-progres--condition`). Du Jour garde « 2/10 » à droite des cases.
- **Garage lent, qualité au plus bas** (décision de Nathan : « poser la voiture sur la route, pas besoin de ce plateau ») : le plateau miroir est **retiré** (`Reflector`, voile, liseré ; lot 40c), il redessinait la scène. Les deux lignes de `docs/regles/web/` qui le décrivent (`garage-lot-41.md`, `voiture-lots-40-40b-40c-et-42.md`) sont en zone partagée : à mettre à jour par un lot de la plateforme.
- **« L'accueil et le Garage rament » — mesures** (Chromium sans tête, 890 × 400, rendu logiciel) : par image, menu, Garage, accueil et course coûtent pareil (≈ 220 k triangles, 36 à 38 appels). Le vrai coût venait des **deux lumières du studio** (`garageStudio.ts`, lot 40c) : une lumière de plus change la clé de **tous** les shaders, donc 9 programmes recompilés à l'ouverture du Garage (écran figé **1,9 s → 0,65 s** sans elles) et au départ en course depuis le menu (**1,66 s → 0,19 s**) ; elles alourdissaient aussi chaque pixel de la scène pendant la mesure de la qualité automatique, faite sur le menu. **Studio supprimé** : la voiture est éclairée par le soleil de la scène, comme en course (Du Jour aussi). Un test unitaire interdit toute lumière au menu et au Garage.
- **Cadence** : l'accueil est rendu à 20 images/s sur téléphone ; le menu et le Garage, qui tournent de près autour de la voiture, saccadaient. Ils passent à **30 images/s** régulières (une image sur deux à 60 Hz). Le menu ne relit plus la mise en page à chaque image (place libre gardée jusqu'au redimensionnement), ni `matchMedia`.
- **Non mesurable ici** : le processeur graphique d'un téléphone (le rendu logiciel n'en dit rien) ; à confirmer sur l'appareil de Nathan.

## Tests
- **Unitaires** :
  - `packages/sim/test/garageCrazyGames.test.ts` : la table exacte, celle de Du Jour inchangée, la coupe 1 qui donne la rallye, les 10 Diamants qui donnent la proto ;
  - `apps/web/test/menu.test.ts` : la progression, la GT de départ sans envoi au serveur, un choix existant gardé, les conditions, la manette ;
  - `test/campagne.test.ts` : les étages des étiquettes ;
  - `test/admin.test.ts` : `?menu`.
- **e2e `menu.spec.ts`** (Essentiel ; fiche `track-menu`, `durees.json`) :
  1. tutoriel → « Aller au menu » → menu (tuiles, GT, « Menu » dans la pause) → Garage (« Finir la coupe 1 · 0/5 », 8 couleurs, 8 motifs, 10 vignettes distinctes) → campagne (étiquettes empilées au départ) → finir le 1-1 ;
  2. le 1-5 → la rallye → « L'essayer » l'équipe → le menu affiche « 3 / 10 voitures » et « Badger » ;
  3. Du Jour sans `?menu` ;
  4. la mise en page en 844 × 390 et 390 × 844 (tuiles et titre dans l’écran, sans chevauchement).

## Captures (`CAPTURES=1 npx playwright test captures-lot-tcg5 --project=chromium`, dans `apps/web`)
| menu, ordinateur | menu, téléphone (844 × 390) |
|---|---|
| ![](img/lot-TCG5-menu.jpg) | ![](img/lot-TCG5-menu-telephone.jpg) |
| **Garage** (les voitures à gagner) | **arrivée du 1-5** (la rallye débloquée) |
| ![](img/lot-TCG5-garage.jpg) | ![](img/lot-TCG5-arrivee.jpg) |

## Budgets
Mesures de `node scripts/budgets.mjs` après le lot. Le premier chargement `track.horsThree` est à **158 815 o** : +105 o par rapport à `main` (158 710), pour un plafond de 159 000, soit une marge de 185 o. Ce surcoût vient de la règle `regle.r` de `choix.ts`, de `cadrer` dans la boucle d'image et de l'import du menu. Autres lignes du premier chargement : `track.jsCss` 305 031, `track.admin` 12 853, `track.anglais` 8 394.

Le menu est un morceau à la demande, qui n'entre jamais dans le premier chargement : `menu-*.js` pèse 3 652 o et `menu-*.css` 1 581 o, une fois compressés. Le studio du Garage (`garageStudio.ts`) est supprimé.

## Laissé à Nathan
- **La ligne de budget `track.menu`** : morceau `menu-*.js` + `menu-*.css`, 5 248 o compressés, plafond proposé de 8 Ko. `scripts/budgets.mjs` est partagé : c'est à un lot de la plateforme de l'ajouter.
- **L'arrivée et l'écran de la campagne** gardent la barre « ‹ DU JOUR » (lot TCG4). Sur CrazyGames, faut-il une barre « ‹ MENU » ? C'est au build CrazyGames de décider.
- **Le compte à rebours du Défi du jour** ne s'affiche pas en démonstration (`api=demo`, jour figé) : la tuile montre alors le thème seul.
- **Les textes** : « Défi du jour », « Salon en direct » et « Aller au menu » sont à relire.

## Pour les joueurs
rien
