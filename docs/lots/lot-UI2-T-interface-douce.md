# Lot UI2-T (Track) — la nouvelle interface : l'arrivée et la course

Maquette A de `docs/track/maquettes/interface-moderne.html`. Règle : `docs/regles/web/interface-douce-lot-ui2-t.md`. `packages/sim`, golden, rediffusions et jours figés inchangés.

## Fait
- Variante douce activée dans Track, ambiance claire ou nuit.
- Arrivée (campagne et circuit du jour) : panneau de côté, médaille et temps d'abord, échelle des quatre médailles, « Encore … pour l'Or », une seule action forte.
- Course : plaques foncées, boutons groupés, une seule médaille visée, commandes tactiles translucides aux mêmes places.
- Ménage : liseré de livrée du chrono, rayures et cadres noirs des étiquettes et dialogues, ancien style de l'arrivée.
- Mentions légales (fr, en) : les jeux lisent aussi l'ambiance choisie.

## Captures (`docs/lots/lot-UI2-T/`)
| | ordinateur | téléphone |
|---|---|---|
| Course, claire | ![](lot-UI2-T/jour-ordinateur-claire-course.jpg) | ![](lot-UI2-T/jour-telephone-claire-course.jpg) |
| Arrivée campagne, claire | ![](lot-UI2-T/campagne-ordinateur-claire-arrivee.jpg) | ![](lot-UI2-T/campagne-telephone-claire-arrivee.jpg) |
| Arrivée du jour, nuit | ![](lot-UI2-T/jour-ordinateur-nuit-arrivee.jpg) | ![](lot-UI2-T/jour-telephone-nuit-arrivee.jpg) |

Portrait et autres croisements dans le même dossier. Outil : `CAPTURES=1 npx playwright test captures-lot-ui2`.

## Écarts avec la maquette
- **Le chrono qui défile n'existait pas** : ajouté (0,8 s après le ralenti, un toucher le pose, jamais avec « Réduire les effets »).
- L'écart à l'auteur (« Auteur à 0,8 ») est retiré : l'échelle et « Encore … » le remplacent.
- L'échelle est aussi au circuit du jour.
- Le rang est une ligne du panneau, pas une puce ; « Jeu suivant » est sous les actions.
- Bande du chrono : 34 px partout (maquette : 40 sur ordinateur). L'aide clavier reste une plaque en bas à gauche.
- Téléphone couché, au premier passage : la saisie du pseudo pousse l'échelle sous les actions (le panneau défile).

## Lisibilité sur les dix thèmes
Les plaques sont opaques : texte sur plaque 16,2:1 quel que soit le ciel. Boutons tactiles : blanc sur le voile à 74 %, au pire (fond blanc) 8,1:1. « GAZ » : 4,7:1. Contrastes des panneaux, clair et nuit : `packages/ui/test/doux.test.ts`. Pas de capture des dix thèmes un par un.

## Poids (gzip, octets)
| Ligne | Avant | Après | Plafond | Marge pour la suite |
|---|---:|---:|---:|---:|
| `track.jsCss` | 319 615 | 322 128 | 323 000 | 872 |
| `track.horsThree` | 172 027 | 172 903 | 174 000 | 1 097 |
| `track.js` (non relevé) | 306 995 | 307 871 | 308 000 | 129 |

La feuille de l'arrivée, l'échelle, ses textes, les puces, la médaille et le chrono qui défile se chargent au départ d'une course. La marge est courte : la refonte du menu devra retirer au moins autant qu'elle ajoute.

## Écrans qui jurent en attendant la suite
- Salon (arrivée, podium) et rediffusion : étiquette asphalte sous une barre claire.
- Menu, pause, réglages, classement, archives : étiquettes et dialogues foncés, maintenant sans rayures ni cadre.
- Fin du tutoriel : dans le panneau neuf, sans maquette.

## Tests modifiés
- `packages/ui/test/doux.test.ts` : Track est la première application active.
- `e2e/campagne.spec.ts` : une seule cible en course (au lieu de quatre lignes).
- `e2e/hud-compact.spec.ts`, `e2e/mobile.spec.ts` : bande de 34 px (seuil 31 → 35), maquette.
- `e2e/accessibilite.spec.ts` : axe de l'arrivée aussi en nuit (ajout).
- `e2e/scene.spec.ts` : l'aplat translucide et la barre claire remplacent le voile à rayures.
- `e2e/mobile.spec.ts` (arrivée) : plus de rayures ; le panneau remplace l'étiquette ; « Jeu suivant » sous les actions.
- `test/catalogue.test.ts` : les textes de l'échelle ne sont pas au premier chargement (ajout).
- `test/interface.test.ts` : la nouvelle feuille `arriveeEcran.css` dans la liste.

## Vérifié / non vérifié
- Typecheck, tests unitaires (web, `@cdj/ui`, portail), zip CrazyGames construit (10,35 Mo, habillage présent ; pas ouvert chez CrazyGames).
- Suite navigateur de Track en local : 340 réussis, 27 échecs. 21 échouent avec le même message sur `main` intact, et `salon-serveur` aussi, relancé seul : environnement de la session, pas le lot. Les cinq autres sont corrigés (aide clavier sur la vitesse, panneau `?tune` sur « Recourir », spec de la scène) et relancés verts.
- Non vérifié : vrai téléphone, iPhone, manette à la main. La CI de la PR fait foi.

## Essai (Nathan)
Aperçu de la PR → « Campagne » → finir le 1-1 → regarder l'arrivée → « Suivant ». Refaire sur téléphone, avec l'autre ambiance choisie sur l'accueil du portail.

## Pour les joueurs
- [Track] L'arrivée et l'écran de course changent de style : plus de place pour la piste. // New look for the race screen and results: more room for the track.
