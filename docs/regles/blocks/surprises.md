# Blocks — les surprises à l'essai (lot B9)

Un prototype pour que Nathan choisisse en jouant. **Hors production, jamais classé, sans effet sur le jeu du jour.** Le lot B10 fera la version finale. Mesures et recommandation : `docs/blocks/lots/lot-B9-surprises.md`.

## Où est quoi
- `packages/blocks-sim/src/surprises/` (export `@cdj/blocks-sim/surprises`, hors de l'index) : `regles.ts` (éléments, tirage), `resoudre.ts` (la chaîne), `partie.ts` (`PartieSurprises`, qui étend `Partie`), `rediffusion.ts`, `scenario.ts`.
- `apps/blocks/src/tune-surprises.ts` : la **greffe** posée sur la vraie scène (`Greffe` et `OutilsScene`, `scene.ts`), la bande, le panneau. `surprisesIcones.ts` : les dessins. Le préfixe `tune-` garde le morceau hors du premier chargement mesuré.
- **Production** : `corps.ts` et `definition.ts` testent `import.meta.env.VITE_PRODUCTION` **écrit en clair**, pour que la construction retire tout le code. `apps/blocks/test/horsProduction.test.ts` construit la vraie production et le vérifie.

## Adresses
- `?debug&pouvoirs=A|B|AB` (vide : les deux), `&rythme=3…30` (par séries entières, 9 par défaut), `&sans=bombe,marteau…`, `&durete=0…3`, plus `?seed=` et `?theme=`. Le panneau écrit ses réglages dans l'adresse : « Recommencer » et un rechargement les gardent.
- `&options=0…3` : 1 = accélération, 2 = symboles collés (3 par défaut).
- `?scenario=chaine` (la chaîne préparée) et `?scenario=fusion` (les symboles collés) ; seuls, avec la famille A et sans panneau.

## Règles
- **Tirage** : un sac par tour (chaque élément actif une fois ; l'aimant un tour sur deux), jamais deux fois de suite le même. Le type, l'emplacement et la case viennent de la graine et du rang de la surprise, jamais de la grille. (Les pièces, elles, restent tirées selon la grille : la case du symbole est un rang dans la pièce reçue.)
- **Un symbole part quand sa case disparaît**, quelle qu'en soit la cause : ligne, colonne, autre effet, marteau.
- **Ordre de la chaîne**, toujours le même : l'effacement, les étoiles, les autres effets dans l'ordre où ils se déclenchent, l'aimant en dernier.
- **Points d'un effet** : `20 × cases détruites × combo × rang dans la chaîne`. Grande chaîne (rang 3 ou plus) : `+100 × rang × combo`, sur la dernière étape qui marque. Une ligne remplie par l'aimant : `10 × n² × combo × rang`. Chaque étoile double tout l'effacement. Plateau vide : +300, une fois, à la fin.
- **Rythme** (`rythmeA`) : celui du réglage, puis trois pièces de moins à partir de la série 10. Une seule fois : à 3 pièces, les parties du bot fort devenaient interminables.
- **Symboles collés** (par un côté, `fusionDe`) : quand l'un part, il emporte l'autre. Bombe + bombe : 5 × 5. Éclair + éclair ou bombe : trois lignes et trois colonnes. Ces deux-là comptent pour deux rangs. Étoile + un autre symbole : ×3, et l'autre garde son effet. Les autres paires ne font rien.
- **Meilleure chaîne** : `meilleureChaine`, montrée par le bilan de l'écran de fin ; rien n'est gardé dans le navigateur.
- **Pouvoirs** (écartés par Nathan, gardés pour comparer) : réserve de deux ; le troisième chasse le plus ancien, et l'annonce le dit. *Tourner* libère une pièce, qui pivote à volonté jusqu'à sa pose. *Échanger* tire de nouvelles pièces dont une au moins rentre. *Marteau* n'use pas le combo. *Case seule* peut effacer et fait alors monter le combo ; sans effacement, elle ne l'use pas.
- **Fin** : `sursis` est vrai quand aucune pièce ne rentre mais qu'un pouvoir (ou deux, l'un après l'autre) peut débloquer. La bande le dit et la réserve bat.

- **Dureté du tirage** (`TIRAGES`, `regles.ts`) : 0 = le tirage du jeu, puis trois crans (rampe plus raide, série posable garantie moins longtemps, coup de pouce plus rare). Sans choix : `dureteConseillee` (blocs spéciaux seuls 1, avec un pouvoir 2, plusieurs 3). Elle s'applique à la série suivante et ne touche jamais `REGLAGE_PAR_DEFAUT`.

## Rediffusion
Version de règles **103** : le décodeur du jeu, donc le serveur, la refuse (`version_inconnue`). Charge : la configuration (5 octets : éléments sur 2, rythme, dureté, options), puis les actions. Pose : 0 à 191, comme dans le jeu. Pouvoir : `192 + rang`, puis la cible. Tourner encore : `196 + emplacement`. Essai seulement : « Donner maintenant » `200 + élément`, réglage changé `209` et 5 octets.

## À l'écran
La simulation rend toute la chaîne d'un coup (`etapes`) ; la greffe la montre étape par étape (0,37 s par effet, puis de plus en plus vite, 0,22 s au moins), un demi-ton plus haut à chaque étape. **La pose suivante termine la chaîne aussitôt** (`presser`) : elle n'attend jamais. 
**Avant de poser** : la pièce tenue au-dessus d'une place joue la pose sur une copie (`previsionCourante`, une fois par position) ; les cases que chaque effet emportera prennent sa couleur, l'aimant montre des flèches, la bande nomme la chaîne et les points. Après un aimant, rien n'est plus marqué : les cases auront bougé. Toucher un symbole montre sa zone 3 s et l'explique. Une couleur par effet (`teinte`), prise dans les jetons ; la goutte prend la couleur qu'elle effacera. « Mouvements réduits » : ni secousse, ni reflet, ni vol.
Clavier : 4 et 5 arment un pouvoir, les flèches et « poser » visent, 1 à 3 choisissent la pièce, T tourne encore.

## Mesurer
`npm run mesure:surprises -w @cdj/blocks-sim -- [--graines=300] [--bots=faible,moyen,fort] [--configs=sans,A,B,AB,bombe,A+tourner…] [--rythme=9] [--durete=0] [--options=3] [--jusqua=2000]`. Les images du README : `CAPTURES=<dossier> npx playwright test captures-b9` dans `apps/blocks`.
