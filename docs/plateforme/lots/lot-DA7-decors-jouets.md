# Lot DA7 (plateforme) — les quatre décors qui manquent, en style jouet

Branche `claude/fervent-tesla-czne3e` (le prompt demande `plateforme` dans le nom ; la session n'imposait que celui-là). PR brouillon.

## Essayer (aperçu de la PR)
| thème | Tower | Blocks |
|---|---|---|
| Chantier | [Tower](https://playdujour-recette--pr-474-w37x548k.web.app/tower/?debug&scenario=essai&theme=chantier) | [Blocks](https://playdujour-recette--pr-474-w37x548k.web.app/blocks/?debug&theme=chantier) |
| Canyon | [Tower](https://playdujour-recette--pr-474-w37x548k.web.app/tower/?debug&scenario=essai&theme=canyon) | [Blocks](https://playdujour-recette--pr-474-w37x548k.web.app/blocks/?debug&theme=canyon) |
| Banquise | [Tower](https://playdujour-recette--pr-474-w37x548k.web.app/tower/?debug&scenario=essai&theme=banquise) | [Blocks](https://playdujour-recette--pr-474-w37x548k.web.app/blocks/?debug&theme=banquise) |
| Jungle | [Tower](https://playdujour-recette--pr-474-w37x548k.web.app/tower/?debug&scenario=essai&theme=jungle) | [Blocks](https://playdujour-recette--pr-474-w37x548k.web.app/blocks/?debug&theme=jungle) |
| Port | [Tower](https://playdujour-recette--pr-474-w37x548k.web.app/tower/?debug&scenario=essai&theme=port) | [Blocks](https://playdujour-recette--pr-474-w37x548k.web.app/blocks/?debug&theme=port) |
| Nuit | [Tower](https://playdujour-recette--pr-474-w37x548k.web.app/tower/?debug&scenario=essai&theme=nuit) | [Blocks](https://playdujour-recette--pr-474-w37x548k.web.app/blocks/?debug&theme=nuit) |

- Sur chaque page : **« Avant / Après »** (l'ancien style et le nouveau) et **« Copier »** (images par seconde, palier).
- Tour haute : https://playdujour-recette--pr-474-w37x548k.web.app/tower/?debug&scenario=mat&theme=canyon
- Pièces endormies : https://playdujour-recette--pr-474-w37x548k.web.app/blocks/?debug&scenario=blocage&theme=jungle
- Ces liens n'ont pas été ouverts par l'agent (hôte refusé par son réseau). Un jeu qui dit « Bientôt » s'ouvre par `/admin/` › Jeux de la recette.

## Ce qui est fait
- **Formes communes** (`@cdj/visuels/jouets/decor`) : pavé arrondi, boule, galet, montagne, arbre, soleil et halo, trait. Motifs par thème dans `jouets/motifs/`.
- **Tower** : les six thèmes en plans avec parallaxe, sol ou eau devant et derrière les pièces, ciel qui change avec l'altitude (étoiles au-delà de 30 m), nuages. Vie : bateau, crochet de la grue, vautour, manchots, toucan et cascade, barque éclairée.
- **Blocks** : les six thèmes, composés pour le portrait (entre la grille et les pièces) et pour le paysage (sur les côtés).
- **Pièces qui n'entrent plus** : grises, hachurées, yeux mi-clos et bouche inquiète.
- **Aurore** : peinte en petit puis agrandie, sans `ctx.filter` (Safari).
- **Port et Nuit** : repris avec les nouvelles formes. Le haut du ciel du Port est assombri : au sommet d'une grande tour, le rouge tombait sous le seuil de contraste (1,41).
- **Production inchangée** : `JOUETS_EN_PRODUCTION = false`. Un test de chaque jeu construit la production avec la valeur à `true` et vérifie que le style se charge : l'allumer est une ligne.
- Simulations, golden, rediffusions, jours figés, scores : aucun fichier touché.

## Voulu (à gauche de chaque paire) et obtenu
![Tower](lot-DA7/tower-voulu-obtenu.jpg)
![Tower, tours d'environ 32 m](lot-DA7/tower-tours-hautes.jpg)
![Blocks, portrait](lot-DA7/blocks-voulu-obtenu.jpg)
![Blocks, paysage](lot-DA7/blocks-paysage.jpg)

Écarts voulus avec les références de Blocks (poids) : la barrière du Chantier, et quelques cônes, cactus, cailloux, glaçons, lianes et fleurs en moins ; cascade sans filets animés. Le toucan est placé sous le bandeau d'aide, ou à droite du plateau en paysage.

## Contrastes (le pire cas ; ΔE CIE76)
| thème | Tower : ciel ΔE · contraste | Blocks : case · plateau · plaque (ΔE) |
|---|---|---|
| port | 17,1 · 1,75 | 25,9 · 33,6 · 44,2 |
| chantier | 34,5 · 2,09 | 28,5 · 34,5 · 52,1 |
| canyon | 17,5 · 1,52 | 35,9 · 40,8 · 44,9 |
| banquise | 30,1 · 1,75 | 25,7 · 30,5 · 51,9 |
| jungle | 25,4 · 1,58 | 23,8 · 32,2 · 43,6 |
| nuit | 33,5 · 2,24 | 37,8 · 48,8 · 34,8 |

Seuils de DA3 inchangés (Tower : ΔE ≥ 15, contraste ≥ 1,5), mesurés sur le ciel du sol, les grands fonds et le voile d'altitude à son maximum. Le ΔE est aussi vérifié à chaque pas du voile. **Le contraste, non** : sur le Canyon, à une altitude intermédiaire, une pièce orange ou rose peut descendre vers 1,46 (le ciel traverse sa clarté) ; elle reste distincte par sa couleur.

## Poids (o, gzip)
| ligne | avant → après | plafond |
|---|---|---|
| `blocks.jsCss` | 45 396 → 45 861 | 47 Ko |
| `blocks.demande` | 66 173 → **71 865** | **72 Ko** (relèvement accepté d'avance) |
| `tower.jsCss` | 41 300 → 41 301 | 42 Ko |
| `tower.jeu` | 184 179 → 184 893 | 193 000 |
| `tower.decors` | → 4 131 | 6 Ko |

Seul le décor du jour est chargé. **Marge de `blocks.demande` : 135 o** (71 o dans la copie du job « Kit de bout en bout », qui ajoute deux jeux). Si UI4-B ajoute à ces morceaux en parallèle, le budget rougira à la fusion.

## Retirer l'ancien style (pas fait : la production s'en sert)
Après `JOUETS_EN_PRODUCTION = true` et une mise en production sans retour arrière souhaité :
- Tower : `src/decor{Port,Chantier,Canyon,Banquise,Jungle,Nuit}.ts`, `decorLogique.ts`, `decorScene.ts`, `decors.ts`, `test/decors.test.ts`, la ligne des décors de `tools/mesure.mjs` ; puis le dessin `blocs/three` des pièces dans `scene.ts`.
- Blocks : `src/decors/` (9 fichiers), `test/decors.test.ts`, `decor-` de la fiche ; puis le dessin à contour noir dans `scene.ts`.
- À garder : `@cdj/visuels/blocs` (palettes, yeux, `/ui/`, d'autres jeux s'en servent).

## Vérifié, non vérifié
- Vérifié : Vitest des deux jeux et des visuels, budgets, captures en 1280 × 720 et 390 × 844.
- **Fluidité de Tower** : en rendu logiciel, la première version coûtait 93 à 108 ms par image (ancien style : 15 à 25) et deux e2e dépassaient leur délai en CI. Ciel et aplats opaques, voile masqué au sol, aurore et neige fondues dans le ciel, plans rognés : **46 à 72 ms**. Encore 2 à 4 fois l'ancien style : à juger sur un téléphone avant d'allumer.
- **Non vérifié : 60 images par seconde sur un téléphone**, iPhone, Firefox, WebKit. « Réduire les animations » est câblé (vie, nuages, filets arrêtés) sans capture dédiée.

## Pour les joueurs
rien
