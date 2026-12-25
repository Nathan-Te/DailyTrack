# Lot UI3-J — Jump : tous les autres écrans, et de vraies médailles

## Ce qui a changé
- **Médailles dessinées** (`@cdj/ui`, `medailles.css`) : bronze (un chevron), argent (deux), or (étoile), Diamant taillé ; héros avec éclat, petite ailleurs. Même API `medailleDouce` + `petiteMedaille`. Charte rév. 24.
- **Menu, campagne, jour, archives, classement, pause, réglages, commandes, « Comment jouer », tutoriel, Look, carnage** en variante douce (maquette, variante A).
- **Arrivée** : objet débloqué entier sur téléphone (une ligne), carte claire, barre « ‹ DU JOUR » séparée du panneau.
- **Ménage** : plus de coque, stries, autocollants ni ombres décalées ; `test/interface.test.ts` l'interdit.
- Corrigés en passant, trouvés par axe : noms lus du menu et de la campagne, barre de progression sans nom, objets du Look mal annoncés ; la date de la barre était illisible sans bouton plein écran ; la tête de mort du compteur.

![Les quatre médailles, deux tailles](img/ui3j/medailles.png)

## Les écrans
| écran | | écran | |
|---|---|---|---|
| menu | ![](img/ui3j/menu-tel-claire.jpg) | campagne | ![](img/ui3j/campagne-tel-claire.jpg) |
| jour | ![](img/ui3j/jour-ordi-claire.jpg) | classement | ![](img/ui3j/classement-ordi-claire.jpg) |
| archives | ![](img/ui3j/archives-tel-nuit.jpg) | pause | ![](img/ui3j/pause-tel-claire.jpg) |
| réglages | ![](img/ui3j/reglages-ordi-claire.jpg) | commandes | ![](img/ui3j/commandes-ordi-nuit.jpg) |
| aide | ![](img/ui3j/aide-ordi-claire.jpg) | tutoriel | ![](img/ui3j/tutoriel-ordi-claire.jpg) |
| Look | ![](img/ui3j/look-tel-claire.jpg) | carnage | ![](img/ui3j/carnage-tel-claire.jpg) |

## Écarts avec la maquette et éléments déplacés
- **Réglages** du menu : la tuile devient un bouton de la **barre du bas**.
- Campagne : des **blocs numérotés** remplacent les vignettes des niveaux ; chaque monde porte la vignette de son premier niveau.
- Menu : la date reste en haut à droite.
- Look : les onglets n'ont plus d'icône (texte et compte).
- Objet débloqué sur téléphone : la raison et « Aussi débloqué » ne s'affichent pas (dessin, nom, deux boutons).

## Poids (gzip)
| ligne | avant | après | plafond |
|---|---|---|---|
| `jump.jsCss` | 432,1 Ko | 433,4 Ko | 438 (aucun relèvement) |
| `jump.campagne` | 111,1 Ko | 111,3 Ko | inchangé |
| `track.jsCss` (premier chargement) | 322,1 Ko | 322,1 Ko | inchangé : rien d'ajouté |
| `rush.jsCss` (feuille commune) | — | 45,95 Ko | 46 : inchangé par le lot |

## Tests modifiés
- `apps/jump/e2e/accessibilite.spec.ts` : **ajout** d'un test par ambiance (axe sur chaque écran).
- `apps/jump/test/interface.test.ts` : **ajout** de la garde contre l'ancien habillage.
- `apps/jump/test/interface.test.ts` : une neuvième feuille à l'inventaire (`commandes-doux.css`, à la demande : le style des commandes est propre à Jump, la feuille commune pèse sur le budget de Rush).
- `packages/ui/test/medailles.test.ts` : nouveau.
- `packages/ui/test/jetons.test.ts` : la feuille produite des médailles rejoint les exemptions des couleurs en dur (sa source est `medaillesJetons.ts`, comparée par le test des médailles).
- `apps/jump/e2e/captures-lot-ui3j.spec.ts` : outil de captures (`CAPTURES=1`, jamais en CI).
- Aucun test retiré ni affaibli ; golden, rediffusions, jours figés et `packages/jump-sim` inchangés.

## Ce qui reste faible
- **Rien n'a été vu sur un vrai téléphone ni sur iPhone** : captures Chromium seulement ; Firefox et WebKit tournent à la CI de nuit.
- Campagne : les vignettes de monde sont petites et sombres ; on reconnaît mal le thème.
- Look : les couleurs verrouillées sont grisées, on ne voit pas la teinte à gagner.
- Arrivée du jour sur téléphone couché : avec un objet débloqué, le classement est plus bas dans le panneau (il défile).
- Le zip CrazyGames reste à faire.

## Pour les joueurs
- [Jump] Menu, campagne, Look et classements prennent le nouveau style, avec de nouvelles médailles. // Menu, campaign, Look and leaderboards get the new look, with new medals.

## Scénario en 2 clics
Lien d'aperçu de la PR, `/jump/` : **Campagne**, puis **Jouer** (niveau 1-1). Finir, regarder la médaille ; revenir au menu et ouvrir **Look**. Refaire sur téléphone et dans l'autre ambiance.
