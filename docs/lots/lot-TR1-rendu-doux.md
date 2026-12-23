# Lot TR1 (essai) — Rendu plus doux et lumière plus propre, sur le Canyon

L'essai vit derrière `?rendu=doux` (recette et aperçus, jamais la production), sur le Canyon seulement. Sans le paramètre, le jeu ne change pas (test `apps/web/test/doux.test.ts`). Réglages : `docs/regles/web/essai-rendu-doux-lot-tr1.md`.

**Essayer** : sur l'aperçu de la PR, ouvrir `/track/?theme=canyon&rendu=doux&debug`, rouler, toucher « Avant / Après » (au milieu à gauche) : la scène est refaite au même endroit. `&etape=1` à `4` arrête l'essai à une étape. La voiture est la GT (`?voiture=` la change) : la course n'est pas classée.

## Planche : avant / après, quatre points de vue
![avant et après](img/lot-tr1-planche.jpg)

## Ce que chaque étape apporte
![étape par étape](img/lot-tr1-etapes.jpg)

1. **Lumière** (ciel bleu, soleil chaud, ombres bleutées et douces, brume pêche, ombre de contact) : **l'essentiel de l'effet**.
2. **Matières** (route gris-bleu lisse, sol et parois en dégradés, plus de grain ni de strates) : le deuxième apport, net.
3. **Formes** (normales adoucies du décor, aucun triangle de plus) : **presque invisible** en course ; les mesas sont loin et dans la brume.
4. **GT** (reflets du ciel doux) : léger. Ses normales lisses et ses arêtes étaient déjà justes aux niveaux 2 et 3 : la géométrie n'a pas changé, livrées, kits et effets non plus.

Lisibilité : bords de piste, marquage, portiques et panneaux ressortent au moins autant sur ces vues (jugé à l'œil, sans mesure de contraste). Plaques et obstacles : **non capturés**.

**Hors de portée** : le trait peint des illustrations, des rochers sculptés (les silhouettes restent polygonales, les rochers des rebords restent à facettes), la végétation, les reflets du décor sur la voiture et la route, l'ombre portée du décor sous le niveau 3, le saut en gros plan.

## Mesures (844 × 390, départ)
| niveau | appels, avant = après | triangles, avant = après |
|---|---|---|
| 1, qualité la plus basse (ni ombres ni décor) | 17 | 27 548 |
| 1 | 29 | 120 479 |
| 2 | 32 | 165 209 |
| 3 | 36 | 217 801 |

**Images par seconde : non mesurées.** La machine d'essai dessine sans carte graphique ; le temps relevé (1 à 2 ms de soumission) ne dit rien d'un téléphone. Coût attendu nul à faible : mêmes appels, mêmes triangles, un nuanceur de décor plus simple, des reflets en plus sur la seule voiture. La lumière et les couleurs passent bien à la qualité la plus basse.

**Premier chargement** : +82 o (JS hors three.js 170 986 o, plafond 171 000 : **14 o de marge**). Module de l'essai à la demande : 3,0 Ko compressés. Sur la production, l'import est supprimé à la construction.

**À vérifier sur un vrai téléphone** (même adresse) : fluidité aux niveaux 1 à 3, lecture en plein soleil, dureté du ciel bleu, pâleur des mesas lointaines, position du bouton.

## Verdict
**Décision de Nathan (23/12) : on garde tout** (lumière, matières, formes, reflets). La généralisation est l'affaire de lots à venir ; rien n'est activé pour les joueurs par ce lot.

**Recommandation : la lumière et les couleurs (étapes 1 et 2), pas les formes, les reflets en option.** C'est là qu'est l'écart avec aujourd'hui, pour un coût de rendu nul.

Généraliser (estimation, non mesurée) : 1 lot pour passer les réglages dans les tables de la scène (l'enveloppe disparaît, le premier chargement retrouve ses octets), 2 à 3 lots pour les 9 autres thèmes réglés à l'œil (la nuit, le néon et le Volcan à part), 1 lot pour les 10 voitures, 1 lot pour les images : **5 à 6 lots**.

À refaire si généralisé : les 40 vignettes de campagne (`npm run campagne:vignettes -w @cdj/web`), les couvertures et les vidéos CrazyGames (`npm run crazygames:couvertures`, `npm run crazygames:video`). Les miniatures sont dessinées dans le jeu : rien à produire, mais à relire (l'essai ne les change pas).

## Écarts et non vérifié
- `urlOptions.ts` n'existe pas dans Track : le paramètre est dans la page d'admin (`adminLogic.ts`).
- Le post-traitement (`post.ts`) n'est pas changé. Le Salon, le spectateur et la campagne n'ont pas été essayés avec le paramètre.
- Les captures viennent d'un rendu logiciel, avec une caméra posée à la main pour « GT de près ».

## Pour les joueurs
rien
