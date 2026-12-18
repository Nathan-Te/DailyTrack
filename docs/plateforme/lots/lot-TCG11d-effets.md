# Lot TCG11d (plateforme et Track) — Les effets de la voiture : néons, fumée, flammes, traînée

Branche `claude/gifted-turing-mj4fca` (le nom ne porte pas `plateforme` : le lot touche `scripts/budgets.mjs`, `docs/plateforme/budgets.md` et le serveur par ses tests). Règle : `docs/track/garage-pieces-lot-tcg11b.md`, section TCG11d. **Pour les joueurs : rien** (tout est derrière `parcoursDailyTrack` ; la production de Du Jour est identique).

## La planche (rendu logiciel, Chromium, `captures-tcg11d.spec.ts`, `CAPTURES=1`)
![Les effets](img/tcg11d-planche.jpg)
En haut : la GT de nuit, néons violets pulsés, flammes de super turbo en jet, traînée ruban · néons cyan, flammes torche, traînée en éclairs · néons et flammes arc-en-ciel, traînée arc-en-ciel. En bas : fumée rose au dérapage (bouton « Drift » du Garage) · feu d'artifice · éclair à la ligne (avec le klaxon).

## Ce qui est livré
- **101 pièces à gagner** (77 + 24) : néons (8 couleurs + `arc`, deux modes), fumée de pneus (9 + classique), flammes en 5 styles (× 6 couleurs), traînée en 7 (+ `eclairs`, `arcenciel`), 3 effets d'arrivée. Offerts d'office : néons violet et cyan, les deux modes, fumée rose, flammes en jet, confettis. Aucune table ni colonne : le JSON `garage_choices.pieces` accepte les nouveaux champs (`piecesAutorisees` est générique) ; **mentions légales, `TABLES_VIDEES`, effacement : rien à changer**.
- **Néons** : un halo additif au sol, sans lumière ; francs la nuit, discrets le jour ; **gardés par « Réduire les effets »**. **Flammes** : plus longues, jet qui grandit à l'entrée d'un turbo, forme de spirale au super turbo, **pétarades** (flammes et claquements) en levant le pied. **Traînée** : un ruban plus long et plus lumineux avec la vitesse. **Fumée** : teintes au dérapage, au départ et au Garage. **Arrivée** : feu d'artifice, confettis, éclair.
- **Garage** : boutons « Turbo » (éteint → turbo → super turbo) et « Drift » ; choisir une pièce la montre. **« Réduire les effets »** : flammes et traînée à moitié, pétarades et fumée du départ coupées. `ruban` reste une pièce gagnée (série de 7 jours) : au Garage, un clic sur la case verrouillée l'essaie (« Aperçu »).

## La mesure (profil téléphone 844 × 390 @2, processeur ×4, rendu logiciel ; `mesure-tcg11d.spec.ts`, `MESURE=1`)
| niveau de qualité | sans effet | tous les effets (néon arc pulsé, jet, éclairs, fumée arc) |
|---|---|---|
| 0 (le plus bas), en course | 6,6 / 6,3 images/s, 22–13 appels, 25 072 triangles | 6,7 / 6,5 images/s, 24 appels, 25 988 triangles |
| 2 (le plus haut), en course | 4,3 / 4,6 images/s, 26–27 appels, 82 230 triangles | 4,4 / 3,9 images/s, 28 appels, 82 372 triangles |
| Salon plein (5 robots), niveau 0 | 5,3 / 5,9 images/s | 5,9 / 6,0 images/s (aucune pièce au Salon : rien à payer) |
Écart : **+2 appels de rendu, ≈ +140 triangles**, dans le bruit du rendu logiciel (pas de lumière ajoutée) : **rien n'est coupé au niveau le plus bas** ; seule la traînée y est raccourcie (×0,6) et les particules suivent `QUALITY_RATE` (0,25). À vérifier sur un vrai téléphone.
- **Poids** (`scripts/budgets.mjs`) : `track.horsThree` **161 649 o pour 162 Ko** (+425 o ; deux morceaux partagés évités : `fx`, `audioLogic`, +1 Ko) ; `track.pieces` 39 898 o : **relèvement de 34 à 44 Ko proposé** (la ligne compte désormais `effetsPieces-` et `petarades-`) ; `track.garage` 11 070 o : **11 → 12 Ko proposé** ; raisons dans `budgets.md`, « Relèvements ».

## Le générateur (`variete365.test.ts`)
Le brief parlait d'un seuil de 800 ms ; **`main` l'a déjà à 1 000 ms** (retouche TCG11c, décision de Nathan, mesures de CI 815–870 ms). Essai d'accélération sans toucher un circuit : la grille des cellules de `trackWorld` en tableau dense au lieu d'une `Map` (empreinte des 60 circuits identique) : **aucun gain** (vitest, 60 jours : 483–504 ms avec, 485–499 sans), **retiré**. Profil du code empaqueté (359 ms/jour) : `sample` 17 %, `sampleWheels` 16 %, `substep` 10 %, `collideWalls`/`collide` 9 % : la physique du pilote d'auteur, déjà sans allocation ; un gain demanderait de toucher `car.ts`/`world.ts` (golden et `SIM_VERSION`) : hors périmètre. **Seuil inchangé (1 000 ms)**. **CI de la PR (run 50343937787)** : seul `unit (1/4)` est rouge, sur `variete365.test.ts` : la moyenne passe (< 1 000 ms) mais **le pire jour fait 5 363 ms pour une limite de 4 500 ms** ; `main` est aussi rouge sur `unit (1/3)` (runs 50320154204 et 50308622776, même étape ; message d'erreur non relu). Rien du générateur n'a changé dans ce lot : zone non touchée, noté ici, on ne corrige pas (règle d'arrêt) ; à trancher par Nathan (relever la limite du pire jour après mesure, ou alléger la part).

## À vérifier (Nathan)
Aperçu de la PR, `/track/?menu` › Garage : néons violets pulsés, flammes « jet », fumée rose (bouton « Drift »), traînée en éclairs (le ruban : « Aperçu » sur sa case) ; puis un circuit de nuit (`?theme=nuit`) : dérapage, turbo (super turbo), lever le pied à haut régime pour les pétarades ; l'effet d'arrivée (Garage : cliquer une case « Arrivée »). Décisions : les trois relèvements de budget ci-dessus.
