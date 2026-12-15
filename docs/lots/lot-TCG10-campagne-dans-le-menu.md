# Lot TCG10 (Track) — La campagne s'ouvre dans le menu, variante B « les cartes »

La tuile Campaign du menu ouvre un **panneau dans le menu**, sans écran de chargement. Maquette : `docs/track/maquettes/campagne-dans-le-menu.html`, variante B. Règle : `docs/track/campagne-lot-tcg4.md`.

## Essayer (2 clics)
Sur l'aperçu de la PR : **`/track/?menu`** › Campaign. Puis : changer de carte (le décor change), faire le 1-1, « Suivant » ramène au panneau, sur le 1-2. Toutes les coupes : `/track/?menu&campagne&debug&ouverte`.

## Ce qui a changé
- **Le panneau** (`menu/panneauCampagne.ts` et `.css`, à la demande) : en haut les 8 coupes, en bas les 5 circuits de la coupe vue en cartes, à droite le détail du circuit choisi (les quatre temps, le temps à viser, ton record, ta place au classement, « Play »). États : circuit verrouillé, en cours, fini, coupe finie (« L'essayer »), campagne finie, prochaine voiture à gagner (en-tête).
- **Il s'ouvre, se ferme sans chargement** : la caméra du menu glisse derrière la GT, le menu se retire ; « ‹ », Retour arrière, B de la manette, glisser depuis le bord gauche et le retour du navigateur ferment (jamais Échap). Le menu précharge au repos (`requestIdleCallback`, pas avec `saveData`) le code du panneau et les vignettes de la coupe en cours.
- **Les 40 vignettes** : `npm run campagne:vignettes -w @cdj/web` (`outils/vignettes-campagne.mjs`, hors CI, Playwright et le registre figé, même point de vue pour tous). **40 fichiers WebP, 624 Ko au total** (15,6 Ko en moyenne, 768 × 432), dans `src/campagne/vignettes/`, **chargés à l'affichage** (`import.meta.glob` : adresses hachées, rien dans le premier chargement). Test : `test/vignettesCampagne.test.ts` (une par circuit du registre, aucune orpheline, vrais WebP).
- **Le décor est la vignette du circuit choisi**, en fondu quand la carte change (deux images) : aucun thème 3D à charger, la GT y est toujours (même point de vue). La caméra 3D a glissé juste avant, la GT reste en vue.
- **`modeCampagne.ts`** ne garde que la course et l'arrivée : « Suivant » et « Menu » ramènent au panneau, sur la carte suivante (`?campagne&carte=1-2`). L'ancien écran `#campagne`, son CSS et 11 clés de catalogue sont supprimés. La course d'un circuit garde son chargement normal.
- Textes `cp.*` en français et en anglais ; marges `env(safe-area-inset-*)` ; manette : `#campagne-panneau` → « Play » (`#campagne-courir`), B → `#campagne-retour` (`manette.ts`).
- Build CrazyGames : la barre « ‹ MENU » ne cible plus `#campagne` (`crazygames/barre.ts`) ; les vignettes y sont hachées en minuscules comme les autres images.

## Vérifié
- `npm run verifier -- --sans-e2e` : vert (typecheck, unitaires SQLite et libSQL, construction, budgets) ; e2e Chromium locaux de Track (campagne, menu, parcours, accueil, classement) : 20 verts. Le spec CrazyGames (`build.spec.ts`) n'a tourné qu'en CI.
- `npx vitest run --project sqlite apps/web packages/ui` : vert (dont `vignettesCampagne`, `campagne`, `menu`, clés de catalogue, traductions).
- e2e : **`campagne-menu.spec.ts`** (menu → campagne sans écran de chargement → 1-1 → retour au panneau, déclaré dans la fiche et `durees.json`) ; réécrits : `campagne.spec.ts`, `menu.spec.ts`, `parcours.spec.ts`, `campagne-classement.spec.ts`, `crazygames/e2e/build.spec.ts`.

## Budgets
- `track.horsThree` : **160 Ko** (relèvement de PDJ1, accepté par Nathan, ligne de `budgets.md` mise à jour) ; mesuré 159 382 o.
- **`track.menu` : 8 → 9 Ko, relèvement proposé, à confirmer par Nathan** (7 820 o sur `main`, 8 408 o après le lot, +588 o : l'import dynamique, l'ouverture et le préchargement). Le glissement de la caméra, le pilote et la lecture de l'adresse sont déjà dans le panneau. Refusé : on retire la ligne de relèvement et le lot cherche 410 o dans `menu.ts`.
- **Le panneau est à part et à la demande** : ≈ 5,4 Ko de JS et 2,8 Ko de CSS gzip. **Proposé à la plateforme : une ligne `track.campagne`** (`panneauCampagne-*`) ; la mesure est dans `scripts/budgets.mjs`, zone partagée.

## Captures
![Ordinateur, coupe 1](img/lot-TCG10-ordinateur-coupe1.jpg) ![Ordinateur, coupe 4](img/lot-TCG10-ordinateur-coupe4.jpg)
![Téléphone, coupe 1](img/lot-TCG10-telephone-coupe1.jpg) ![Téléphone, coupe 4](img/lot-TCG10-telephone-coupe4.jpg)

## Décisions laissées à Nathan
- Le décor est une capture (la GT, pas la voiture choisie) plutôt qu'une scène 3D : la voiture du joueur ne s'y voit pas.
- Les vignettes se refont à la main quand un circuit change (`npm run campagne:vignettes`).
- Ligne de budget `track.campagne` à poser par la plateforme ; relèvement `track.menu` à 9 Ko à confirmer.

## Pour les joueurs
rien
