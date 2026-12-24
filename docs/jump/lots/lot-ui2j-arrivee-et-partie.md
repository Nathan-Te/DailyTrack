# Lot UI2-J — Jump : la nouvelle interface, l'arrivée et la partie

## Fait
- Variante douce activée dans Jump (claire ou nuit, `cdj:ambiance` sinon l'appareil ; CrazyGames : claire).
- **Arrivée** (campagne et défi du jour) : panneau sur le côté (en bas en portrait), médaille et temps en grand, puces, « Encore … pour l'Or », échelle des quatre seuils, une seule action forte (« Suivant 1-2 » / « REJOUER ») qui reste en vue quand le panneau défile. Phrase, partage, carnage, étoiles, déblocage gardés ; un toucher pose les étoiles.
- **Partie** : plaques foncées (boutons groupés ; chrono, point de passage, écart, étoiles ; la prochaine médaille seule et les morts), flèches translucides et SAUT jaune, aux mêmes places et tailles.
- Ancien habillage de ces écrans retiré (arrivée d'`ecrans.css`, plaques crème, cibles à quatre lignes). Règle : `docs/regles/jump/variante-douce-arrivee-et-partie-lot-ui2j.md`.

## Captures (`img/ui2j/`, prises avec le décompte figé par l'outil)
| | clair | nuit |
|---|---|---|
| Partie, ordinateur | ![](img/ui2j/ordi-claire-partie.jpg) | ![](img/ui2j/ordi-nuit-partie.jpg) |
| Partie, téléphone | ![](img/ui2j/tel-claire-partie.jpg) | ![](img/ui2j/tel-nuit-partie.jpg) |
| Arrivée, ordinateur | ![](img/ui2j/ordi-claire-arrivee-campagne.jpg) | ![](img/ui2j/ordi-nuit-arrivee-jour.jpg) |
| Arrivée, téléphone | ![](img/ui2j/tel-claire-arrivee-jour.jpg) | ![](img/ui2j/tel-nuit-arrivee-campagne.jpg) |

Outil : `CAPTURES=1 npx playwright test captures-lot-ui2j --project=chromium` (dans `apps/jump`).

## Poids
`jump.jsCss` : 428 231 → **432 139 o** (+3 908), **il reste 5 861 o** sous 438 Ko. Aucun plafond relevé. Track inchangé, morceau de la campagne inchangé (111 Ko).

## Vérifié
- axe dans les deux ambiances : arrivée de campagne, pause, arrivée du jour (nouveau test de `accessibilite.spec.ts`).
- Contrastes sur les six thèmes (`test/themes.test.ts`) : plaques ≥ 7:1, flèches ≥ 4,5:1 sur tout fond, tuile et danger.
- CrazyGames : les 17 tests du zip passent.
- 1-6, 4-5 et 5-2 : trois instants de chacun, sur téléphone, le personnage et les dangers restent hors des plaques. **Contrôle à l'œil, pas exhaustif** ; le haut de l'écran est moins occupé qu'avant (une rangée au lieu de quatre lignes de cibles).

## Non vérifié
- Sur un vrai iPhone, à la manette, au lecteur d'écran réel ; l'allure du zip CrazyGames (testé, pas regardé).
- « Un toucher passe tout » et le son des étoiles : pas de test.
- En local, trois tests de la nuit (archives et les deux parcours « au doigt ») échouent aussi avec le jeu d'avant le lot : la liste des archives y est vide. Les parcours au doigt, rejoués sans cette étape, passent.

## Tests modifiés
- `packages/ui/test/doux.test.ts` : Jump ajouté aux jeux qui activent la variante.
- `apps/jump/test/interface.test.ts` : huit feuilles (`arrivee.css`).
- `e2e/arrivee.spec.ts`, `e2e/langue.spec.ts` : le titre et les morts de l'arrivée ne sont plus une étiquette et un autocollant (nouveaux sélecteurs, mêmes textes).

## Écarts avec la maquette
- Au défi du jour, la barre « ‹ DU JOUR » reste au-dessus du panneau, à droite ; la légende dit « Arrivée ! · Jump n° … · thème ».
- Téléphone couché, défi du jour : l'échelle des quatre seuils est masquée (l'écart reste écrit).
- « L'essayer » (objet débloqué) n'est plus jaune : une seule action forte.
- Le jeu suivant du jour, sous le panneau, est en contour.

## Ce qui jure en attendant la suite
Accueil, carte de la campagne, pause, réglages, classement, « Comment jouer », archives et Look gardent leur ancien style (étiquette jaune, plaques crème ou panneaux violets). Sur les réglages et les archives, la barre « ‹ JUMP » a déjà le nouveau style (foncée la nuit) au-dessus de l'étiquette jaune : c'est ce qui jure le plus. Aussi : l'autocollant de résultat et le titre du carnage, restés jaunes.

## Décisions à Nathan
- **Mentions légales** : Jump lit maintenant `cdj:ambiance` ; les pages disent « l'ambiance du portail ». C'est le lot UI2-T qui les tient : à faire dire aussi « des jeux ».

## Scénario (2 clics)
Sur l'aperçu de la PR : **Campagne › Jouer 1-1**, finir, regarder l'arrivée, **Suivant 1-2**. Puis sur téléphone, régler l'appareil en mode sombre et finir le **défi du jour**.

## Pour les joueurs
- [Jump] L'arrivée et l'écran de jeu changent de style : plus de place pour le niveau. // New look for the game screen and results: more room for the level.
