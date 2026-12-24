# Lot TR4 (Track) — le rendu doux sur Lagon, Col et Banquise, et deux retouches

Recette et aperçus : huit thèmes doux. Production : inchangée. Règle : [`docs/regles/web/rendu-doux.md`](../regles/web/rendu-doux.md).

## Essayer (aperçu de la PR : rouler, puis « Avant / Après »)
[Lagon](https://playdujour-recette--pr-451-sn9z5ow4.web.app/track/?theme=lagon&debug) · [Col](https://playdujour-recette--pr-451-sn9z5ow4.web.app/track/?theme=col&debug) · [Banquise](https://playdujour-recette--pr-451-sn9z5ow4.web.app/track/?theme=banquise&debug) · [Ville](https://playdujour-recette--pr-451-sn9z5ow4.web.app/track/?theme=ville&debug) · [Rallye](https://playdujour-recette--pr-451-sn9z5ow4.web.app/track/?theme=rallye&debug)

## Planches avant / après (départ, virage, obstacle)
![Lagon](img/tr4-lagon.jpg)
![Col](img/tr4-col.jpg)
![Banquise](img/tr4-banquise.jpg)
![Ville](img/tr4-ville.jpg)
![Rallye](img/tr4-rallye.jpg)

## Ce qui a changé
- **Trois thèmes** : une ligne (`themesDoux.ts`) et un module `decor/<thème>Doux.ts` chacun. Le Lagon garde son eau et son sable ; le Col et la Banquise recolorent la neige et la glace de la piste.
- **Ville** : route gris-bleu (comme au Canyon) et ombres moins denses ; fenêtres séparées par un trumeau, étages plus espacés (trois fenêtres par étage dépassaient le budget).
- **Rallye** : une lisière de sapins au bord de la piste (54 à 97 par circuit), aucune à l'intérieur des virages ni juste avant ; route neutre.
- **Stade** : tribunes pleines gardées (votre décision), inscrite dans la règle.
- **Consignes** : une session Track charge 50 625 jetons (56 005 avant, plafond 56 000 inchangé). Détail déplacé mot pour mot vers `docs/regles/web/` (liste : `docs/regles/deplacements.md`).

## Triangles (ancien → doux simple / doux fin ; plafonds : piste 30 000 / 55 000, décor et `dense` 40 000)
| thème | piste | décor | lot `dense` |
|---|---|---|---|
| Lagon | 10 604 → 15 766 / 34 700 | 63 881 → 31 920 | 78 560 → 31 342 |
| Col | 14 390 → 22 410 / 46 588 | 52 708 → 36 726 | 22 670 → 27 171 |
| Banquise | 9 458 → 16 162 / 30 036 | 47 785 → 23 577 | 31 272 → 16 668 |
| Ville | 19 894 → 28 252 / 48 086 | 74 872 → 39 649 | 7 992 → 14 688 |
| Rallye | 16 358 → 24 164 / 42 720 | 50 861 → 35 208 | 10 238 → 35 385 |

## Lisibilité face à la route (ΔE 2000 · contraste, ancien → doux ; seuil ΔE > 12, tout passe)
| élément | Lagon | Col | Banquise | Ville | Rallye |
|---|---|---|---|---|---|
| rebords, murs | 15·1,16 → 29·2,35 | 31·1,14 → 34·2,04 | 15·1,19 → 16·1,43 | 44·4,75 → **27·2,54** | 24·2,69 → 32·**2,08** |
| marquage | 52·7,24 → **50·6,70** | 49·7,05 → 49·**6,99** | 44·5,82 → 44·**5,67** | 61·9,45 → **39·4,59** | 44·5,36 → 45·5,74 |
| plaque de boost | 58·5,56 → 59·**5,14** | 54·4,87 → 57·**4,83** | 51·3,65 → **50·3,55** | 65·7,39 → **47·3,59** | 52·4,19 → 52·4,48 |
| super turbo | 33·1,30 → 35·**1,20** | 31·1,14 → 35·**1,13** | 35·1,01 → 36·1,01 | 33·1,72 → 38·**1,09** | 35·1,02 → **32**·1,05 |
| obstacles jaunes | 56·4,90 → 57·**4,53** | 52·4,29 → 56·**4,25** | 50·3,54 → 53·**3,45** | 63·6,50 → **45·3,16** | 51·3,69 → **50**·3,95 |
| obstacles acier | 27·2,67 → **25·2,47** | 24·2,34 → 24·**2,32** | 19·1,93 → **18·1,88** | 33·3,55 → **17·1,72** | 20·2,02 → 22·2,16 |
| points de passage | 29·2,11 → **24·1,95** | 27·1,84 → **23·1,83** | 33·2,30 → **32·2,24** | 35·2,80 → **23·1,36** | 22·1,59 → 26·1,70 |

En gras : les valeurs qui baissent. **La Ville baisse partout** : c'est le prix de la route éclaircie. La glace (Col, Banquise) se distingue de la route, de la neige et de la luge (ΔE > 12, testé). Ces chiffres comparent les couleurs des matières, pas les pixels éclairés.

## Poids
Premier chargement de production : **318 844 o JS + CSS, identique à `main`**. `track.decor` : 21 795 o pour 22 Ko (63 o de moins).
- `track.decor` : la ligne compte les **anciens** décors, encore servis en production ; les modules doux sont à la demande, hors ligne de budget. On ne peut donc y regagner de la place qu'en retirant un ancien décor, à la bascule. Seul l'ancien code touché (`eau.ts`, couleurs lues dans la table) rend 63 o.

## Vérifié / non vérifié
- Tests : `doux.test.ts` (budgets, lisibilité, pose sur 6 circuits par thème ; Nuit, Volcan et palette de base inchangés ; bascule de production à `false`).
- À l'écran : campagne (1-1), Salon (session Lagon) et spectateur montrent le rendu doux.
- Plus de 5 captures regardées pendant la mise au point (route de la Ville, lumière de la Banquise).
- **Fluidité non mesurée sur un vrai téléphone** (aucun relevé joint, rien d'allégé).

## Ce qui reste faible
- **Ville** : la route éclaircie réduit l'écart avec les obstacles d'acier (ΔE 17) et les points de passage (contraste 1,36) ; les fenêtres sont de grands carrés, deux par étage.
- **Lagon** : l'eau se voit de la voiture, mais les rebords en cachent une partie ; îlots et palmiers petits de loin.
- **Banquise** : icebergs discrets, lointain pâle ; rebords à peine plus lisibles qu'avant (contraste 1,43).
- **Rallye** : pas d'arbres à l'intérieur des virages (voulu), la lisière est donc irrégulière.

## Pour les joueurs
rien
