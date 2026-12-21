# Lot TM3 (Track, lot d'essai) — Les loopings et les murs : est-ce faisable, et est-ce bon ?

Troisième mécanique demandée (après TM1 et TM2). **Un essai, pas une fonction** : rien ne change pour les circuits du jour, le générateur, les jours figés, les golden ni les rediffusions. Constats détaillés : `docs/regles/web/essai-loopings-murs-lot-tm3.md` (sans règle nouvelle).

## Pour les joueurs
- [Track] L'accueil n'annonce plus de mécanique du jour les jours où le circuit n'en a pas. // The home screen no longer announces a daily mechanic on days when the track doesn't have one.

## Pour jouer en deux clics (aperçu de la PR)
0. **Retour de Nathan, pris en compte** : `/track/?scenario=looping&seed=2026-12-24` — un circuit long (≈ 40 s, 2 000 m) tiré de la graine : 2 à 3 loopings, 2 à 3 murs, des virages, une plaque avant chaque looping ; une autre date = un autre circuit. Ce n'est **pas** le générateur du jour (le ruban n'est lu par aucun circuit de Track).
1. `/track/?scenario=looping` : un court circuit (≈ 18 s au pilote). Boutons **Départ**, **Looping vite** (58 m/s : il passe), **Looping lent** (40 m/s pied levé : il décroche et retombe), **Mur vite / lent**, **Pilote automatique**, **Caméra** (touche C : mixte, liée, horizon). Une jauge montre la vitesse requise ; les panneaux disent « entrée 48 m/s mini » et « tenue 23 m/s mini ».
2. Au clavier : ← → (ou Q D) volant, ↑ gaz, ↓ frein, R reprise. À vous de juger le ressenti : c'est la question 2 du lot, et elle n'a pas de chiffre.

## Retours de Nathan sur l'essai (pris en compte)
- **Caméra plus stable dans le looping** : rampe de courbure lissée et plus longue (2 R au lieu de R, la voiture n'est plus « jetée » dans la boucle), point visé lissé, suivi de la normale plus souple, caméra mixte qui ne tourne plus que comme la liée (233 → 189°/s sur le haut de l'image) ; **à-coup du regard 659 → 336°/s²** (mesuré, `cameraRuban.test.ts`). Essayée et écartée : la caméra « sur rails » (poser le regard sur la route devant) : la voiture sortait du cadre de 47° (17° sans).
- **La voiture suit mieux le sol à la sortie** : des **rebords** là où la route est à peu près horizontale (retenue, un peu de vitesse perdue, cap ramené vers l'axe) au lieu du vide ; pas sur un mur ni en haut d'un looping (le bas du mur reste le vide : c'est la vitesse minimale). Joueur imparfait : looping ± 20 de bruit 38 → 46/60, mur 32 → 41/60.
- **Entrée mini du looping : 47,1 m/s à plein gaz** (la rampe plus longue l'a monté d'un m/s) ; 63,5 en roue libre.

## État des lieux (chiffré, détail dans la fiche)
- Le monde est un **champ de hauteurs** (une hauteur par point) et la voiture est 2,5 D (cap, tangage et roulis par quatre ressorts) : pas de surface au-dessus d'une autre, donc ni looping ni mur qui bascule. Les cuves (`substepShell`) sont la seule surface à normale, sans inversion ; le mur roulable (58b) est latéral, la route reste à plat.
- La boucle du lot 58b (table de 193 points) avait été écartée par Nathan ; ici, un **modèle de ruban** complet.

## Ce qui a été construit
- **Un second modèle de voiture** (`packages/sim/src/ruban.ts`, `rubanCourse.ts`, non exportés) : la route est une table de repères (0,5 m), la voiture est `(s, w, psi, v)` dessus, une force normale décide du **décrochage** (trop lent en haut), appui aérodynamique sur les pièces « collantes ». En l'air : balistique, puis retrouvaille du ruban. Entiers, `+ − × ÷ √`, `sin`/`cos` de `math.ts` (les tests de pureté et de légèreté passent).
- Le **circuit d'essai** : plaque, looping (R 18 m, décalé de 22 m), mur à 90° (40 / 70 / 40 m), arrivée ; une page de rendu (`apps/web/src/looping/`, à la demande : ≈ 10 Ko gzip, aucun octet de plus au premier chargement hors un `import()`).
- **Caméra** : trois modes mesurés ; **mixte par défaut** (suit le looping sans à-coup, couche le mur de moitié : 51° au lieu de 90°) ; l'horizon fixe est écarté (le haut de l'image bascule à 753°/s au sommet).

## Mesures
- **Looping R 18 m** : entrée minimale **47,1 m/s à plein gaz**, **63,5 m/s en roue libre** (au-dessus de la pointe du plat, 48) : **une plaque ou un long élan est obligatoire**. Plus lent : décroche dans la moitié haute (juste, lisible) ; très lent : cale et redescend.
- **Mur à 90°** : tenu à partir de **22 m/s**. Sans braquer, le looping sort par le bord (décalage latéral : il faut conduire).
- **Garanties** : course du pilote identique sous Node et Chromium (circuit de graine du 24/12 : 38,7 s des deux côtés, 0 reprise ; circuit d'essai : 18 458 ms) ; rediffusion de 682 caractères, rejeu identique, rediffusion truquée refusée ; **rejeu 0,35 µs/pas** (course du jour : 2,40 µs : modèle plus simple, pas un coût à fidélité égale).
- **Pilote** : celui du jeu (planificateur 2D) ne sait ni lire un ruban ni tenir une vitesse *minimale* ; un pilote de ruban (≈ 20 lignes) passe looping et mur. **Joueur imparfait** (60 essais) : looping 60/60 sans bruit, 46/60 à ± 20 de bruit ; mur 60/60 puis 41/60 au pire (ce « joueur » suit le pilote : ce n'est pas un humain).
- **Budgets** : premier chargement + ≈ 1,0 Ko (le bloc `?scenario=looping` de `main.ts`) : `track.jsCss` 316,40 pour un plafond de 318 Ko (marge 1,60 Ko). **Aucun relèvement demandé** ; la marge est serrée (voir recommandation).

## Captures
![Au sommet du looping, caméra mixte](img/lot-TM3-1-looping-sommet.jpg)
![Couché sur le mur](img/lot-TM3-2-mur.jpg)
![L'approche du looping : portique, vitesse requise](img/lot-TM3-3-approche-looping.jpg)

## Verdict (inchangé par les retouches)
- **Faisable : oui**, mais **pas comme une extension de `stepCar`** : il faut un second modèle (le ruban), à côté. Déterminisme, rediffusion et rejeu serveur tiennent sur le prototype.
- **Coût estimé : 4 à 5 lots** — (1) le ruban comme modèle de roulage en production (rediffusion portant son modèle, rejeu de `cdj.ts`, `SIM_VERSION` ou marqueur par circuit : à trancher, un test refuse aujourd'hui toute autre version) ; (2) rendu et décor d'une route qui passe à l'envers (le décor des lots 37 suppose un sol) ; (3) pilote d'auteur de ruban, médailles, vitesse minimale ; (4) générateur (v27) : une grammaire de pièces 3D, blocs hors de la grille de 32 m, décalage latéral, collisions entre couches ; (5) tactile, budgets, e2e.
- **Risques** : le ressenti et le mal de mer (non mesurés) ; l'équité (vitesse minimale à annoncer, plaque obligatoire) ; un pilote qui doit prouver que le circuit se finit ; le générateur, dont chaque circuit tient aujourd'hui sur une grille (le sac de mécaniques passerait de 4 à 5, donc tous les jours à venir changent) ; le premier chargement (marge de 1,6 Ko).
- **Ce que ça change** : *générateur* (grammaire, v27, sac à 5), *figures* (des pièces à 3 dimensions, pas des blocs de grille), *décors* (une règle de pose pour un ruban), *budgets* (le ruban est à la demande : ≈ 10 Ko gzip, mais un relèvement de `track.jsCss` ou un `import()` de moins ailleurs sera nécessaire pour le moindre branchement).
- **Recommandation : simplifier, ne pas renoncer.** (a) **Les murs seuls d'abord** : tenus dès 22 m/s, sans plaque, caméra à 50° ; (b) **les loopings posés à la main dans la campagne** seulement (une plaque obligatoire avant, la vitesse requise affichée), **pas dans le générateur du jour**, tant que Nathan n'a pas joué l'essai ; (c) renoncer ne coûte rien : le prototype se retire sans trace (liste dans la fiche).

## Vérifié / non vérifié
- **Vérifié** : tests du ruban, des circuits de graine (30 graines : le pilote finit, 0 reprise, 35–44 s) et de la caméra (≈ 30), annonce de l'accueil (3), pureté, légèreté, `npm run build`, budgets, `npm run verifier` ; page jouée dans Chromium (captures prises avec SwiftShader).
- **Non vérifié** : le ressenti (la stabilité de la caméra et le suivi du sol sont chiffrés, pas ressentis), un recoupement du ruban avec lui-même sur un circuit de graine (pas de collision entre couches : la route peut en croiser une autre), le mal de mer, un téléphone réel (commandes tactiles posées, jamais touchées), la fluidité sur appareil modeste. La CI de la PR est à lire en bas de page.
