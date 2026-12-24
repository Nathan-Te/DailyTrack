# Lot UI1 — le socle de la nouvelle interface des jeux

Les pièces communes des maquettes du lot [MQ3](lot-MQ3-interface-des-jeux.md), **sans changer l'apparence d'un jeu**. Seul changement visible : le podium des classements.

**Scénario de test** : sur l'aperçu de la PR, ouvrir `/ui/`, « Jeux : la nouvelle interface », basculer Track / Jump et claire / nuit ; puis ouvrir Jump : rien n'a changé (sauf les pastilles 1, 2, 3 du classement).

| Track, menu (claire) | Jump, arrivée (nuit) |
|---|---|
| ![](img/lot-UI1-1-track-claire-menu.jpg) | ![](img/lot-UI1-2-jump-nuit-arrivee.jpg) |
| **Track, course sur téléphone** | **Jump, classement sur téléphone** |
| ![](img/lot-UI1-3-track-nuit-course.jpg) | ![](img/lot-UI1-4-jump-claire-classement.jpg) |

## Fait
- Charte, révision 23 : § 9, § 11 et nouveau § 14.
- `@cdj/ui` : variante douce (`doux.css`, `doux.ts`, `douxJetons.ts`), activée par `<body data-dj-doux>` **et** l'import ; script d'ambiance écrit dans `<head>` à la construction (pas sur CrazyGames). Les règles de `composantsDoux.css` communes au portail et aux jeux sont dans `grammaireDouce.css`, importé par les deux.
- Podium : la pastille d'une place reprend le texte foncé (le gris d'une ligne la gagnait), dans tous les jeux.
- Vitrine `/ui/` : cinq écrans, Track / Jump, claire / nuit, ordinateur / téléphone couché.
- Mode d'emploi : [variante-douce.md](../variante-douce.md).

## Poids (gzip, construction locale)

**Sans activation** : seuls le classement et les fichiers qui le nomment changent, à Track et à Jump ; les autres jeux sont identiques à l'octet près à ceux de `main`. Podium : **+6 o**. Portail : +1 o au premier chargement, −7 o au classement.

**Activation, mesurée puis annulée** (feuille, script d'ambiance et toutes les pièces) :

| | coût | marge avant | verdict |
|---|---|---|---|
| `track.jsCss` | **+3 172 o** (CSS 2 296, JS 876) | 414 o | **dépasse** |
| `track.horsThree` | +876 o | 1 002 o | tient de justesse |
| `jump.jsCss` | **+3 289 o** (CSS 2 363, JS 926) | 9 769 o | tient |

C'est plus que les 1 à 2 Ko estimés par MQ3. **Ménage attendu : environ 0,5 Ko** par jeu (estimation mécanique : rayures, bordures de 2-3 px et ombres nettes retirées des feuilles construites ; un ménage à la main peut faire un peu mieux). Track demandera donc **environ 3 Ko de plus** sur `jsCss` (ou autant retiré ailleurs). Aucun plafond n'a été relevé.

## Vérifié / non vérifié
- Tests : `packages/ui/test/doux.test.ts` (contrastes AA dans les deux ambiances et sur fonds clair et sombre, 44 px, rien sans l'attribut, aucun jeu activé) ; `portail.spec` (axe, cibles, podium) sur `/ui/`.
- Ambiance posée avant le premier affichage : vérifié au navigateur sur Track et Jump activés localement, puis annulé.
- Non vérifié : un vrai téléphone ; les écrans réels des jeux avec la variante (lots suivants) ; la manette ; le portrait.

## Décisions à prendre
- Budget de Track avant son premier lot d'écran : +3 Ko sur `track.jsCss`, ou retirer ailleurs.
- L'aplat est à 34 % / 55 % pour les deux jeux (votre décision) ; la maquette de Jump montrait 42 % / 60 %.
- Le premier jeu activé devra ajouter aux mentions légales qu'il lit l'ambiance du portail.

**Pour les joueurs** : rien.
